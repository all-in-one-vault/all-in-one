---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, gpu-wrappers]
source: claude-chat
cssclasses: [sec-gaming]
type: reference
summary: "One C# IColorBackend interface over NVAPI (pure C# via nvapi_QueryInterface function IDs), AMD ADLX and Intel IGCL (small C++ shims with flat C exports), with a per-display router, a single-thread native worker, struct layouts, status-code mapping and hardware-free tests."
use-when: ["writing the GPU colour backend layer of a display utility", "calling NVAPI DVC from C# without a native helper DLL", "wrapping ADLX or IGCL for P/Invoke", "routing each monitor to the right vendor on hybrid laptops", "mapping vendor error codes to user-facing reasons"]
stack: [csharp, dotnet, cpp, nvapi, adlx, igcl]
level: advanced
verified: 2026-11-27
---

# GPU Vendor Wrapper Design (NVAPI, ADLX, IGCL)

> [!summary] TL;DR
> - Interface = **capabilities + reasons**: `TryAttach(display, out reason)`, `GetCaps`, `Read`, `Write` (idempotent). The UI never asks "is this NVIDIA?".
> - **Route per display** (`BackendRouter`, order NVAPI → ADLX → IGCL → Gamma → Null), cache by device path, invalidate on display change.
> - **NVAPI:** load `nvapi64.dll`, get `nvapi_QueryInterface`, resolve functions by ID (`0x0150E828` init, `0x0E45002D` GetDVCInfoEx, `0x4A82C2B1` SetDVCLevelEx…). Version word = `sizeof | (1 << 16)`.
> - **ADLX and IGCL:** 60–150-line C++ shims with `extern "C"` exports are easier than SWIG bindings.
> - **One thread per SDK**, calls with a 500 ms timeout; every failure becomes "unsupported: reason", never a crash.

## Use this note when
- You're implementing or reviewing `Backends/` in a colour utility.
- You need exact IDs, struct layouts or shim exports.

Read instead: [[Display Colour and Vibrance APIs]] for what each API can do; [[Intel Arc Colour Control with IGCL]] for the full IGCL shim; [[Native Interop - P-Invoke, C++ and Native AOT]] for P/Invoke basics.

How to wrap three very different vendor SDKs behind one small C# interface so the rest of the app never knows which GPU it is talking to. API facts are in [[Display Colour and Vibrance APIs]]; the app that consumes this layer is [[Project Walkthrough - Gaming Tray Utility]].

## Design goals
1. **One interface, many backends**, chosen *per display* (hybrid laptops and mixed desktops exist).
2. **Capabilities, not vendors**: the UI asks "does this display support saturation, and what range?", never "is this NVIDIA?".
3. **Fail soft**: a missing DLL, an old driver or an unsupported laptop becomes "unsupported" with a reason string, never an exception that kills the tray app.
4. **One thread owns each native SDK**: vendor libraries are not guaranteed thread-safe, so marshal every call onto a dedicated worker.
5. **Normalised values**: the UI works in a 0–100 % "vibrance" scale plus the native value for power users.

```mermaid
classDiagram
  class IColorBackend {
    +string Name
    +bool TryAttach(DisplayIdentity d, out string reason)
    +ColorCaps GetCaps(DisplayIdentity d)
    +ColorState Read(DisplayIdentity d)
    +void Write(DisplayIdentity d, ColorState s)
    +event OverwrittenExternally
  }
  IColorBackend <|.. NvapiBackend
  IColorBackend <|.. AdlxBackend
  IColorBackend <|.. IgclBackend
  IColorBackend <|.. GammaBackend
  IColorBackend <|.. NullBackend
  class BackendRouter {
    +IColorBackend For(DisplayIdentity d)
  }
  BackendRouter --> IColorBackend
  NvapiBackend ..> nvapi64.dll : nvapi_QueryInterface
  AdlxBackend ..> AdlxShim.dll : flat C exports
  IgclBackend ..> IgclShim.dll : flat C exports
```

## The shared contract (C#)

Not run — check before use.
```csharp
public enum ColorFeature { Saturation, Hue, Brightness, Contrast, Temperature, Gamma }

public readonly record struct IntRange(int Min, int Max, int Default, int Step = 1)
{
    public int Clamp(int v) => Math.Clamp(v, Min, Max);
    /// 0..100 % where 0 = Default ("Windows level") and 100 = Max. Below default is allowed for desaturation.
    public int FromPercent(double pct) => Clamp((int)Math.Round(Default + (Max - Default) * pct / 100.0));
    public double ToPercent(int v) => Max == Default ? 0 : (v - Default) * 100.0 / (Max - Default);
}

public sealed record ColorCaps(IReadOnlyDictionary<ColorFeature, IntRange> Ranges, string BackendName, string? Note)
{
    public bool Supports(ColorFeature f) => Ranges.ContainsKey(f);
    public static readonly ColorCaps None = new(new Dictionary<ColorFeature, IntRange>(), "none", "Unsupported");
}

public sealed record ColorState(int? Saturation = null, int? Hue = null, double? Gamma = null);

public interface IColorBackend : IDisposable
{
    string Name { get; }
    /// Returns false with a human-readable reason ("Laptop NVIDIA GPU: driver has no DVC") instead of throwing.
    bool TryAttach(DisplayIdentity display, out string reason);
    ColorCaps GetCaps(DisplayIdentity display);
    ColorState Read(DisplayIdentity display);
    /// Idempotent: implementations must skip the native call when the current value already matches.
    void Write(DisplayIdentity display, ColorState target);
}
```

`DisplayIdentity` comes from the [[Windows Display Settings Cookbook]] (Recipe 5): GDI name, device path, EDID IDs, adapter LUID.

### Routing per display

Not run — check before use.
```csharp
public sealed class BackendRouter : IDisposable
{
    private readonly IColorBackend[] _ordered;           // preference order
    private readonly Dictionary<string, IColorBackend> _byDevicePath = new();
    public BackendRouter(params IColorBackend[] ordered) => _ordered = ordered;

    public (IColorBackend Backend, string Why) Resolve(DisplayIdentity d)
    {
        if (_byDevicePath.TryGetValue(d.DevicePath, out var cached)) return (cached, "cached");
        var reasons = new List<string>();
        foreach (var b in _ordered)
        {
            if (b.TryAttach(d, out var reason)) { _byDevicePath[d.DevicePath] = b; return (b, reason); }
            reasons.Add($"{b.Name}: {reason}");
        }
        return (NullBackend.Instance, string.Join("; ", reasons));   // shown in the UI's "Why unsupported?" link
    }

    public void Invalidate() => _byDevicePath.Clear();            // call on WM_DISPLAYCHANGE / driver update
    public void Dispose() { foreach (var b in _ordered) b.Dispose(); }
}
```

Order: `Nvapi → Adlx → Igcl → Gamma`. Each vendor backend's `TryAttach` returns false quickly when its DLL isn't present, so the order costs nothing on single-vendor machines.

### Pre-routing by adapter vendor ID (cheaper and clearer reasons)

Before trying every backend, read which adapter drives the display: `DisplayConfigGetDeviceInfo(GET_ADAPTER_NAME = 4)` with the path's `targetInfo.adapterId` returns `adapterDevicePath`, which contains the PCI vendor ID. Then try the matching backend first and produce a precise reason if it fails.

Not run — check before use.
```csharp
public enum GpuVendor { Unknown, Nvidia, Amd, Intel, Microsoft /* Basic Display / RDP */ }

public static GpuVendor VendorFromAdapterPath(string adapterDevicePath)
{
    // e.g. \\?\PCI#VEN_10DE&DEV_2684&SUBSYS_...  (format is a PnP device interface path)
    var p = adapterDevicePath.ToUpperInvariant();
    if (p.Contains("VEN_10DE")) return GpuVendor.Nvidia;
    if (p.Contains("VEN_1002") || p.Contains("VEN_1022")) return GpuVendor.Amd;
    if (p.Contains("VEN_8086")) return GpuVendor.Intel;
    if (p.Contains("VEN_1414")) return GpuVendor.Microsoft;       // Microsoft Basic Display / Hyper-V / RDP (unverified for all cases)
    return GpuVendor.Unknown;
}
```

The `DISPLAYCONFIG_ADAPTER_NAME` struct is the header plus `WCHAR adapterDevicePath[128]` (P/Invoke in [[Windows Display Settings Cookbook]] Recipe 8). On a hybrid laptop the internal panel's adapter is usually Intel/AMD iGPU even when games render on NVIDIA, which is exactly why routing is per display.

### Owning thread

Not run — check before use.
```csharp
/// Runs all calls for one native SDK on a single dedicated thread (STA not required).
public sealed class NativeWorker : IDisposable
{
    private readonly System.Collections.Concurrent.BlockingCollection<Action> _q = new();
    private readonly Thread _t;
    public NativeWorker(string name) { _t = new Thread(() => { foreach (var a in _q.GetConsumingEnumerable()) a(); })
        { IsBackground = true, Name = name }; _t.Start(); }

    public Task<T> Run<T>(Func<T> f)
    {
        var tcs = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
        _q.Add(() => { try { tcs.SetResult(f()); } catch (Exception e) { tcs.SetException(e); } });
        return tcs.Task;
    }
    public void Dispose() { _q.CompleteAdding(); _t.Join(TimeSpan.FromSeconds(2)); }
}
```

Use `Run(...).Wait(500)` with a timeout from the UI thread so a hung driver call can't freeze the tray menu.

## Backend 1: NVAPI via `nvapi_QueryInterface` (no native helper DLL)

vibranceGUI ships a C++ helper DLL; NvAPIWrapper.Net (LGPL-3.0) resolves function pointers from `nvapi64.dll` by ID. You can do the same in ~120 lines of C# with .NET function pointers, which avoids an LGPL dependency and a native build.

**What is verified:**
- Function IDs below are copied from NvAPIWrapper's `FunctionId.cs`.
- Struct layouts come from NvAPIWrapper's `PrivateDisplayDVCInfo` (version 1: version, current, min, max) and `PrivateDisplayDVCInfoEx` (version 1: version, current, min, max, default). The "Private" prefix and their absence from NVIDIA's public R590 reference index mean **DVC is not part of the documented public NVAPI**. It works because the driver exports it, and it could change.
- vibranceGUI treats the legacy range as 0–63 with 0 as the default ("50 %" in the NVIDIA Control Panel).
- Version word = `sizeof(struct) | (version << 16)`, the `MAKE_NVAPI_VERSION` convention from `nvapi.h`.

**Unverified / inference:** the export name `nvapi_QueryInterface` (used by every known community wrapper, but not documented by NVIDIA) and the status code numbers (from memory of `nvapi_lite_common.h`).

Not run — check before use.
```csharp
// Untested sketch. Requires <AllowUnsafeBlocks>true</AllowUnsafeBlocks>. x64 process -> nvapi64.dll.
using System.Runtime.InteropServices;
using System.Text;

public enum NvStatus
{
    Ok = 0, Error = -1, LibraryNotFound = -2, ApiNotInitialized = -4, InvalidArgument = -5,
    NvidiaDeviceNotFound = -6, EndEnumeration = -7, InvalidHandle = -8, IncompatibleStructVersion = -9,
    NotSupported = -104
}

[StructLayout(LayoutKind.Sequential, Pack = 8)]
public struct NvDvcInfo   { public uint Version; public int Current, Min, Max; }

[StructLayout(LayoutKind.Sequential, Pack = 8)]
public struct NvDvcInfoEx { public uint Version; public int Current, Min, Max, Default; }

public sealed unsafe class NvapiDvc : IDisposable
{
    private const uint Id_Initialize = 0x0150E828, Id_Unload = 0xD22BDD7E,
        Id_EnumNvidiaDisplayHandle = 0x9ABDD40D, Id_GetAssociatedNvidiaDisplayHandle = 0x35C29134,
        Id_GetDVCInfo = 0x4085DE45, Id_GetDVCInfoEx = 0x0E45002D,
        Id_SetDVCLevel = 0x172409B4, Id_SetDVCLevelEx = 0x4A82C2B1;

    private readonly IntPtr _lib;
    private readonly delegate* unmanaged[Cdecl]<int> _unload;
    private readonly delegate* unmanaged[Cdecl]<uint, IntPtr*, int> _enumDisplay;
    private readonly delegate* unmanaged[Cdecl]<byte*, IntPtr*, int> _assocDisplay;
    private readonly delegate* unmanaged[Cdecl]<IntPtr, uint, NvDvcInfo*, int> _getDvc;
    private readonly delegate* unmanaged[Cdecl]<IntPtr, uint, NvDvcInfoEx*, int> _getDvcEx;
    private readonly delegate* unmanaged[Cdecl]<IntPtr, uint, int, int> _setDvc;
    private readonly delegate* unmanaged[Cdecl]<IntPtr, uint, NvDvcInfoEx*, int> _setDvcEx;
    private bool _useEx = true;

    private NvapiDvc(IntPtr lib, delegate* unmanaged[Cdecl]<uint, IntPtr> qi)
    {
        _lib = lib;
        _unload       = (delegate* unmanaged[Cdecl]<int>)Need(qi, Id_Unload);
        _enumDisplay  = (delegate* unmanaged[Cdecl]<uint, IntPtr*, int>)Need(qi, Id_EnumNvidiaDisplayHandle);
        _assocDisplay = (delegate* unmanaged[Cdecl]<byte*, IntPtr*, int>)Need(qi, Id_GetAssociatedNvidiaDisplayHandle);
        _getDvc       = (delegate* unmanaged[Cdecl]<IntPtr, uint, NvDvcInfo*, int>)qi(Id_GetDVCInfo);
        _getDvcEx     = (delegate* unmanaged[Cdecl]<IntPtr, uint, NvDvcInfoEx*, int>)qi(Id_GetDVCInfoEx);
        _setDvc       = (delegate* unmanaged[Cdecl]<IntPtr, uint, int, int>)qi(Id_SetDVCLevel);
        _setDvcEx     = (delegate* unmanaged[Cdecl]<IntPtr, uint, NvDvcInfoEx*, int>)qi(Id_SetDVCLevelEx);
        if (_getDvcEx == null || _setDvcEx == null) _useEx = false;
        if (!_useEx && (_getDvc == null || _setDvc == null)) throw new NotSupportedException("Driver exposes no DVC functions");
    }

    private static IntPtr Need(delegate* unmanaged[Cdecl]<uint, IntPtr> qi, uint id)
    {
        var p = qi(id);
        return p != IntPtr.Zero ? p : throw new EntryPointNotFoundException($"NVAPI function 0x{id:X8} missing");
    }

    public static NvapiDvc? TryCreate(out string reason)
    {
        string dll = Environment.Is64BitProcess ? "nvapi64.dll" : "nvapi.dll";
        if (!NativeLibrary.TryLoad(dll, out var lib)) { reason = "No NVIDIA driver (nvapi not found)"; return null; }
        if (!NativeLibrary.TryGetExport(lib, "nvapi_QueryInterface", out var qiPtr))
        { NativeLibrary.Free(lib); reason = "nvapi_QueryInterface export missing"; return null; }

        var qi = (delegate* unmanaged[Cdecl]<uint, IntPtr>)qiPtr;
        var init = (delegate* unmanaged[Cdecl]<int>)qi(Id_Initialize);
        if (init == null) { NativeLibrary.Free(lib); reason = "NvAPI_Initialize missing"; return null; }
        var st = (NvStatus)init();
        if (st != NvStatus.Ok) { NativeLibrary.Free(lib); reason = $"NvAPI_Initialize: {st}"; return null; }
        try { reason = "ok"; return new NvapiDvc(lib, qi); }
        catch (Exception e) { NativeLibrary.Free(lib); reason = e.Message; return null; }
    }

    /// "\\.\DISPLAY1" -> NVIDIA display handle (ANSI string, as NvAPIWrapper marshals it).
    public bool TryGetHandle(string gdiName, out IntPtr handle)
    {
        var bytes = Encoding.ASCII.GetBytes(gdiName + "\0");
        IntPtr h = IntPtr.Zero; int st;
        fixed (byte* p = bytes) st = _assocDisplay(p, &h);
        handle = h;
        return (NvStatus)st == NvStatus.Ok && h != IntPtr.Zero;
    }

    // Not an iterator: iterator methods can't take addresses of locals (unsafe code in iterators).
    public List<IntPtr> EnumerateHandles()
    {
        var result = new List<IntPtr>();
        for (uint i = 0; i < 64; i++)                              // 64 = safety cap
        {
            IntPtr h; var st = (NvStatus)_enumDisplay(i, &h);
            if (st != NvStatus.Ok) break;                          // EndEnumeration (-7) is the normal end
            result.Add(h);
        }
        return result;
    }

    public IntRange GetRange(IntPtr handle, out int current)
    {
        if (_useEx)
        {
            var info = new NvDvcInfoEx { Version = (uint)(sizeof(NvDvcInfoEx) | (1 << 16)) };
            var st = (NvStatus)_getDvcEx(handle, 0, &info);
            if (st == NvStatus.Ok) { current = info.Current; return new IntRange(info.Min, info.Max, info.Default); }
            if (st is NvStatus.NotSupported or NvStatus.IncompatibleStructVersion && _getDvc != null) _useEx = false;
            else throw new InvalidOperationException($"GetDVCInfoEx: {st}");
        }
        var legacy = new NvDvcInfo { Version = (uint)(sizeof(NvDvcInfo) | (1 << 16)) };
        var st2 = (NvStatus)_getDvc(handle, 0, &legacy);
        if (st2 != NvStatus.Ok) throw new InvalidOperationException($"GetDVCInfo: {st2}");
        current = legacy.Current;
        return new IntRange(legacy.Min, legacy.Max, Default: 0);   // legacy struct has no default; vibranceGUI uses 0
    }

    public void SetLevel(IntPtr handle, int level)
    {
        int cur; var range = GetRange(handle, out cur);
        level = range.Clamp(level);
        if (cur == level) return;                                   // idempotent, as vibranceGUI's equalsDVCLevel
        NvStatus st;
        if (_useEx)
        {
            var info = new NvDvcInfoEx { Version = (uint)(sizeof(NvDvcInfoEx) | (1 << 16)), Current = level };
            st = (NvStatus)_setDvcEx(handle, 0, &info);
        }
        else st = (NvStatus)_setDvc(handle, 0, level);
        if (st != NvStatus.Ok) throw new InvalidOperationException($"SetDVCLevel: {st}");
    }

    public void Dispose() { if (_unload != null) _unload(); NativeLibrary.Free(_lib); }
}
```

**Driver version for diagnostics (optional).** `NvAPI_SYS_GetDriverAndBranchVersion` (ID `0x2926AAAD`, from memory of NvAPIWrapper's `FunctionId.cs` — **verify**) returns the driver version as an integer (e.g. 59186 for 591.86) and a branch string (`NvAPI_ShortString`, 64 chars). `NvAPI_GetErrorMessage` (ID `0x6C2D048C`, **verify**) turns a status into text. Both are in the public NVAPI header, so they are safer than DVC; log them in the diagnostics export.

Not run — check before use.
```csharp
// Add to NvapiDvc. ANSI 64-byte buffer for NvAPI_ShortString.
private const uint Id_SYS_GetDriverAndBranchVersion = 0x2926AAAD;   // verify against FunctionId.cs
public unsafe (uint Version, string Branch)? TryGetDriverVersion(delegate* unmanaged[Cdecl]<uint, IntPtr> qi)
{
    var fn = (delegate* unmanaged[Cdecl]<uint*, byte*, int>)qi(Id_SYS_GetDriverAndBranchVersion);
    if (fn == null) return null;
    uint ver; byte* buf = stackalloc byte[64];
    if (fn(&ver, buf) != 0) return null;
    return (ver, new string((sbyte*)buf));      // e.g. (59186, "r590_00")
}
```

**Gotchas specific to NVAPI**
- `outputId = 0` means "the default output of this handle". That matches how NvAPIWrapper's `DVCInformation(DisplayHandle)` constructor behaves.
- **Laptops (Optimus/Advanced Optimus):** the internal panel is usually wired to the iGPU, so `GetAssociatedNvidiaDisplayHandle("\\.\DISPLAY1")` fails or DVC returns `NotSupported`. Report "panel is driven by the integrated GPU" and let the router fall through to IGCL/ADLX.
- `NvAPI_Unload` must pair with `NvAPI_Initialize` (header comment). Don't unload while another thread is mid-call.
- Display handles go stale after a topology change. Re-resolve on `WM_DISPLAYCHANGE`.
- The NVIDIA App's *RTX Dynamic Vibrance* filter is a separate per-game AI filter and will stack with DVC. Say so in the UI.

## Backend 2: AMD ADLX via a tiny C++ shim

ADLX is COM-like C++ with smart pointers. The official C# binding (`ADLXCSharpBind`) is SWIG-generated, needs swigwin 4.0.2 and Visual Studio to build, and only exposes pointer helpers that someone added to the SWIG interface file (the shipped C# samples cover display info and display events, not custom colour). A 60-line C++ DLL with flat C exports is easier to maintain and P/Invoke.

Not run — check before use.
```cpp
// AdlxShim.cpp  - build as x64 DLL; add ADLX SDK/ADLXHelper/Windows/Cpp/ADLXHelper.cpp and SDK/Platform/Windows/WinAPIs.cpp.
// Untested sketch. Names follow the DisplayCustomColor sample (mainDisplayCustomColor.cpp).
#include "SDK/ADLXHelper/Windows/Cpp/ADLXHelper.h"
#include "SDK/Include/IDisplays.h"
#include "SDK/Include/IDisplaySettings.h"   // IADLXDisplayCustomColor - check the header name in your SDK version
#include <mutex>
using namespace adlx;

static ADLXHelper g_help;                    // global so interfaces stay valid until Terminate (as the sample does)
static std::mutex g_lock;
static IADLXDisplayServicesPtr g_ds;

#define SHIM extern "C" __declspec(dllexport) int __cdecl

SHIM adlxshim_init() {
    std::lock_guard<std::mutex> l(g_lock);
    ADLX_RESULT r = g_help.Initialize();
    if (ADLX_FAILED(r)) return (int)r;
    return (int)g_help.GetSystemServices()->GetDisplaysServices(&g_ds);
}

static ADLX_RESULT GetDisplay(int index, IADLXDisplayPtr& out) {
    IADLXDisplayListPtr list;
    ADLX_RESULT r = g_ds->GetDisplays(&list);
    if (ADLX_FAILED(r)) return r;
    if (index < 0 || (adlx_uint)index >= list->Size()) return ADLX_INVALID_ARGS;
    return list->At((adlx_uint)index, &out);
}

SHIM adlxshim_display_count(int* count) {
    std::lock_guard<std::mutex> l(g_lock);
    IADLXDisplayListPtr list;
    ADLX_RESULT r = g_ds->GetDisplays(&list);
    *count = ADLX_SUCCEEDED(r) ? (int)list->Size() : 0;
    return (int)r;
}

// Identity for matching against Windows' CCD list: EDID manufacturer id + native resolution + name.
SHIM adlxshim_display_info(int index, char* nameBuf, int nameLen, unsigned* manufacturerId, int* nativeW, int* nativeH) {
    std::lock_guard<std::mutex> l(g_lock);
    IADLXDisplayPtr d; ADLX_RESULT r = GetDisplay(index, d);
    if (ADLX_FAILED(r)) return (int)r;
    const char* name = nullptr; d->Name(&name);
    strncpy_s(nameBuf, nameLen, name ? name : "", _TRUNCATE);
    adlx_uint mid = 0; d->ManufacturerID(&mid); *manufacturerId = mid;
    d->NativeResolution(nativeW, nativeH);
    return 0;
}

SHIM adlxshim_get_saturation(int index, int* cur, int* minV, int* maxV, int* step) {
    std::lock_guard<std::mutex> l(g_lock);
    IADLXDisplayPtr d; ADLX_RESULT r = GetDisplay(index, d);
    if (ADLX_FAILED(r)) return (int)r;
    IADLXDisplayCustomColorPtr cc;
    if (ADLX_FAILED(r = g_ds->GetCustomColor(d, &cc))) return (int)r;
    adlx_bool ok = false; cc->IsSaturationSupported(&ok);
    if (!ok) return (int)ADLX_NOT_SUPPORTED;
    ADLX_IntRange range = {0};
    if (ADLX_FAILED(r = cc->GetSaturationRange(&range))) return (int)r;
    *minV = range.minValue; *maxV = range.maxValue; *step = range.step;
    return (int)cc->GetSaturation(cur);
}

SHIM adlxshim_set_saturation(int index, int value) {
    std::lock_guard<std::mutex> l(g_lock);
    IADLXDisplayPtr d; ADLX_RESULT r = GetDisplay(index, d);
    if (ADLX_FAILED(r)) return (int)r;
    IADLXDisplayCustomColorPtr cc;
    if (ADLX_FAILED(r = g_ds->GetCustomColor(d, &cc))) return (int)r;
    adlx_int current = 0; cc->GetSaturation(&current);
    if (current == value) return 0;                              // idempotent
    return (int)cc->SetSaturation(value);
}

SHIM adlxshim_shutdown() {
    std::lock_guard<std::mutex> l(g_lock);
    g_ds = nullptr;                                              // release before Terminate
    return (int)g_help.Terminate();
}
```

Not run — check before use.
```csharp
internal static partial class AdlxShim
{
    private const string Dll = "AdlxShim.dll";
    [LibraryImport(Dll)] internal static partial int adlxshim_init();
    [LibraryImport(Dll)] internal static partial int adlxshim_display_count(out int count);
    [LibraryImport(Dll)] internal static partial int adlxshim_get_saturation(int index, out int cur, out int min, out int max, out int step);
    [LibraryImport(Dll)] internal static partial int adlxshim_set_saturation(int index, int value);
    [LibraryImport(Dll)] internal static partial int adlxshim_shutdown();
    // adlxshim_display_info uses a char buffer: declare with byte* and decode UTF-8.
}
```

**Matching ADLX displays to Windows displays** (inference, verify on hardware): ADLX has its own display list. Match on EDID manufacturer ID + native resolution (+ name as a tie-breaker) against `TARGET_DEVICE_NAME.edidManufactureId` and the preferred mode from CCD. Two identical monitors on one Radeon are the hard case: fall back to list order and tell the user to check.

**Change events:** ADLX's `IADLXDisplayChangedHandling` can notify you when the user changes colour in Adrenalin. Expose it from the shim as a registered C callback (`typedef void(__cdecl*cb)(int index)`), and in C# keep the delegate alive in a static field (same rule as WinEvent hooks).

**Legacy ADL:** only if you must support pre-ADLX drivers. vibranceGUI's AMD path uses it. Don't ship both unless users ask.

## Backend 3: Intel IGCL via a C++ shim (resolved: saturation is exposed)

Intel's own `Color_Samples/Color_Sample_App.cpp` implements hue/saturation through `ctlPixelTransformationSetConfig` on the **3×3 matrix block** (`CTL_PIXTX_BLOCK_TYPE_3X3_MATRIX`), and partial (per-hue) saturation through the **3D LUT block**. The sample clamps saturation to 0.75–1.25 and hue to 0–359, and restores defaults with the `..._RESTORE_DEFAULT` operation. Note Intel's enum really is spelled `OPERTAION`.

Flow the shim should follow (names from the sample; field layouts: check `igcl_api.h`):
1. `ctlInit` → `ctlEnumerateDevices` (call twice: count, then array) → `ctlEnumerateDisplayOutputs` (twice).
2. `ctlGetDisplayProperties`; skip outputs without both `CTL_DISPLAY_CONFIG_FLAG_DISPLAY_ACTIVE` and `..._ATTACHED`.
3. `ctlPixelTransformationGetConfig` with `CTL_PIXTX_CONFIG_QUERY_TYPE_CAPABILITY` (twice: block count, then blocks). Find the 3×3 block's `BlockId`.
4. Build a saturation matrix and `ctlPixelTransformationSetConfig` with `CTL_PIXTX_CONFIG_OPERTAION_TYPE_SET_CUSTOM`.
5. On reset: `CTL_PIXTX_CONFIG_OPERTAION_TYPE_RESTORE_DEFAULT`.

Saturation matrix (derived here, not from a vendor doc; BT.709 luma weights; applied by the hardware, so check whether your block sits before or after de-gamma):

Not run — check before use.
```cpp
// s = 1.0 identity, >1 more saturated, <1 less. Keep s within 0.75..1.25 like Intel's sample.
void SaturationMatrix(double s, double m[3][3]) {
    const double r = 0.2126, g = 0.7152, b = 0.0722, k = 1.0 - s;
    m[0][0] = k*r + s; m[0][1] = k*g;     m[0][2] = k*b;
    m[1][0] = k*r;     m[1][1] = k*g + s; m[1][2] = k*b;
    m[2][0] = k*r;     m[2][1] = k*g;     m[2][2] = k*b + s;
}
```

Gotchas from reading the sample: it writes a contrast CSC and the hue/saturation matrix to the **same** first 3×3 block, so the second overwrites the first; and it can't read back a 3D LUT. Keep your own record of what you wrote, because you can't always query it.

The full shim (init, enumerate, find the 3×3 block, set/restore) and its C# side are in [[Intel Arc Colour Control with IGCL]]. Its exports mirror the ADLX shim so the two backends share one adapter class:

Not run — check before use.
```csharp
internal static partial class IgclShim
{
    private const string Dll = "IgclShim.dll";
    [LibraryImport(Dll)] internal static partial int igclshim_init();
    [LibraryImport(Dll)] internal static partial int igclshim_display_count(out int count);
    // saturation as a fixed-point percent: 100 = identity, 75..125 like Intel's sample
    [LibraryImport(Dll)] internal static partial int igclshim_set_saturation(int index, int percent);
    [LibraryImport(Dll)] internal static partial int igclshim_restore_default(int index);
    [LibraryImport(Dll)] internal static partial int igclshim_shutdown();
}
```

Because IGCL has no reliable read-back for what you wrote, the `IgclBackend.Read` returns the value from your own journal, and `TryAttach` reports `Note = "Intel experimental"`.

## Backend 4: gamma fallback and NullBackend
- `GammaBackend` implements only `ColorFeature.Gamma` (shadow boost) using `SetDeviceGammaRamp`; see [[Display Colour and Vibrance APIs]]. It reports `Note = "Not true vibrance; disabled in HDR"` and refuses to attach when HDR is on for that display.
- `NullBackend` always attaches, reports `ColorCaps.None`, and carries the combined "why" string.

## Error mapping

| Native | Example | Map to | UI text |
|---|---|---|---|
| DLL missing | nvapi64.dll / AdlxShim / ControlLib | `TryAttach=false` | "No NVIDIA driver found" |
| Not supported | `NotSupported` (-104), `ADLX_NOT_SUPPORTED` | `TryAttach=false` | "This display/GPU has no saturation control" |
| Stale handle | NVAPI invalid handle after hot-plug | Invalidate router, retry once | (silent) |
| Hung call | Driver update in progress | Worker timeout 500 ms | "GPU driver busy, will retry" |
| Anything else | | Log, mark display `Error` | "Couldn't apply. Details in log" |

### Status code reference

| Source | Code (value) | Meaning | Map to |
|---|---|---|---|
| NVAPI | `NVAPI_OK` (0) | Success | — |
| NVAPI | `NVAPI_ERROR` (-1) | Generic failure | Log, Error |
| NVAPI | `NVAPI_LIBRARY_NOT_FOUND` (-2) | No driver | Unsupported "No NVIDIA driver" |
| NVAPI | `NVAPI_API_NOT_INITIALIZED` (-4) | Forgot `NvAPI_Initialize` / unloaded | Re-init once |
| NVAPI | `NVAPI_INVALID_ARGUMENT` (-5) | Bad pointer/struct | Bug: log |
| NVAPI | `NVAPI_NVIDIA_DEVICE_NOT_FOUND` (-6) | Display not on NVIDIA | Route on |
| NVAPI | `NVAPI_END_ENUMERATION` (-7) | End of list | Normal |
| NVAPI | `NVAPI_INVALID_HANDLE` (-8) | Stale handle | Invalidate router, retry once |
| NVAPI | `NVAPI_INCOMPATIBLE_STRUCT_VERSION` (-9) | Wrong `Version` | Switch Ex → legacy |
| NVAPI | `NVAPI_NOT_SUPPORTED` (-104) | Feature missing | Unsupported with reason |
| ADLX | `ADLX_OK` | Success | — |
| ADLX | `ADLX_NOT_SUPPORTED` | Display/GPU lacks the feature | Unsupported |
| ADLX | `ADLX_INVALID_ARGS` | Bad index/value | Bug: log; clamp to range and `step` |
| ADLX | `ADLX_ADL_INIT_ERROR` / `ADLX_FAIL` | Driver not ready | Back off 5 s |
| ADLX | `ADLX_GPU_INACTIVE` | dGPU powered down (hybrid) | Retry later; don't spam |
| ADLX | `ADLX_ORPHAN_OBJECTS` (on Terminate) | Interfaces not released | Bug: release before `Terminate` |
| IGCL | `CTL_RESULT_SUCCESS` (0) | Success | — |
| IGCL | `CTL_RESULT_ERROR_UNSUPPORTED_FEATURE` / `..._NOT_INITIALIZED` / `..._INVALID_ARGUMENT` | As named | Unsupported / re-init / bug |

NVAPI numbers from memory of `nvapi_lite_common.h`; ADLX and IGCL names from their headers, numeric values **unverified** — map by name using the header constants in the shim, and pass the raw integer up only for logging.

## Testing the wrapper without the hardware
- Put a `FakeBackend : IColorBackend` in the test project with scripted ranges, failures and delays. Test the router order, idempotence (count native calls), clamping and the percent mapping.
- Contract tests: one shared xUnit test class run against every real backend on the developer's machine (`[Trait("hw","nvidia")]`), skipped in CI.
- Golden test: read → write +10 → read → write original → read equals the first read.
- Soak test: 10,000 alternating writes over 10 minutes; watch handle count and private bytes in Task Manager.

## Performance notes
- NVAPI DVC and ADLX saturation calls are fast (well under a frame in practice; not measured here). The expensive part is display enumeration: cache it and refresh only on display events.
- Never poll vendor state faster than 1 Hz. For "overwritten by another app" detection, 2–5 s polling is plenty on NVIDIA; ADLX has events.

## Worked example

**Goal:** finish the NVIDIA backend for an example display colour utility as a real `IColorBackend`: `NvapiDvc` from Backend 1 runs on its own `NativeWorker`, every call has a timeout, every failure turns into a reason string, and the router plus idempotence are proven by tests with no GPU in CI.

**Step 1 — the adapter class.** It owns the worker, creates `NvapiDvc` lazily on that worker (NVAPI must be initialised and used on the same thread here), and caches GDI name → handle per topology.

Not run — check before use.
```csharp
public sealed class NvapiBackend : IColorBackend
{
    public string Name => "NVIDIA (NVAPI DVC)";
    private static readonly TimeSpan CallTimeout = TimeSpan.FromMilliseconds(500);

    private readonly NativeWorker _worker = new("nvapi");
    private NvapiDvc? _dvc;                       // touched only on _worker
    private string? _initFailure;
    private readonly Dictionary<string, IntPtr> _handles = new();   // GdiName -> handle, only on _worker

    private T OnWorker<T>(Func<T> f)
    {
        var t = _worker.Run(f);
        if (!t.Wait(CallTimeout)) throw new TimeoutException("GPU driver busy");   // driver update in progress, etc.
        return t.Result;
    }

    private NvapiDvc? EnsureLoaded()                // runs on the worker
    {
        if (_dvc is not null || _initFailure is not null) return _dvc;
        _dvc = NvapiDvc.TryCreate(out var reason);
        if (_dvc is null) _initFailure = reason;
        return _dvc;
    }

    public bool TryAttach(DisplayIdentity d, out string reason)
    {
        if (VendorFromAdapterPath(d.AdapterPath) != GpuVendor.Nvidia) { reason = "Display not driven by an NVIDIA GPU"; return false; }
        try
        {
            (bool ok, string why) = OnWorker(() =>
            {
                var dvc = EnsureLoaded();
                if (dvc is null) return (false, _initFailure ?? "NVAPI unavailable");
                if (!dvc.TryGetHandle(d.GdiName, out var h))
                    return (false, "NVIDIA can't control this display (laptop panel on the integrated GPU?)");
                _handles[d.GdiName] = h;
                try { dvc.GetRange(h, out _); return (true, "ok"); }
                catch (InvalidOperationException e) { return (false, $"Digital vibrance not available: {e.Message}"); }
            });
            reason = why; return ok;
        }
        catch (TimeoutException) { reason = "GPU driver busy, will retry"; return false; }
    }

    public ColorCaps GetCaps(DisplayIdentity d) => OnWorker(() =>
    {
        var r = _dvc!.GetRange(_handles[d.GdiName], out _);
        return new ColorCaps(new Dictionary<ColorFeature, IntRange> { [ColorFeature.Saturation] = r }, Name, null);
    });

    public ColorState Read(DisplayIdentity d) => OnWorker(() =>
    {
        _dvc!.GetRange(_handles[d.GdiName], out int cur);
        return new ColorState(Saturation: cur);
    });

    public void Write(DisplayIdentity d, ColorState s)
    {
        if (s.Saturation is not { } level) return;
        OnWorker(() => { _dvc!.SetLevel(_handles[d.GdiName], level); return 0; });   // SetLevel is already idempotent
    }

    /// Call from BackendRouter.Invalidate(): handles go stale after hot-plug.
    public void ForgetHandles() => OnWorker(() => { _handles.Clear(); return 0; });

    public void Dispose()
    {
        try { OnWorker(() => { _dvc?.Dispose(); return 0; }); } catch (TimeoutException) { }   // unload on the owning thread
        _worker.Dispose();
    }
}
```

**Step 2 — retry once on a stale handle.** In `DisplayController`, catch `InvalidOperationException` whose message contains `InvalidHandle`, call `router.Invalidate()` (which calls `ForgetHandles`), re-resolve and retry **once**. A second failure becomes the display's status.

**Step 3 — hardware-free tests.** A fake backend counts native calls so idempotence and routing are testable in CI.

Not run — check before use.
```csharp
public sealed class FakeBackend(string name, bool attaches, IntRange range, string reason = "fake: no") : IColorBackend
{
    public string Name => name;
    public int NativeWrites { get; private set; }
    private int _current = range.Default;

    public bool TryAttach(DisplayIdentity d, out string why) { why = attaches ? "ok" : reason; return attaches; }
    public ColorCaps GetCaps(DisplayIdentity d) => new(new Dictionary<ColorFeature, IntRange> { [ColorFeature.Saturation] = range }, name, null);
    public ColorState Read(DisplayIdentity d) => new(Saturation: _current);
    public void Write(DisplayIdentity d, ColorState s)
    {
        if (s.Saturation is not { } v) return;
        v = range.Clamp(v);
        if (v == _current) return;           // the contract: skip the native call when equal
        _current = v; NativeWrites++;
    }
    public void Dispose() { }
}

public class RouterTests
{
    static DisplayIdentity D(string path) => TestDisplays.Make(devicePath: path);

    [Fact]
    public void Falls_through_in_order_and_explains_why()
    {
        var nv  = new FakeBackend("nvapi", false, new(0, 63, 0), "laptop panel");
        var amd = new FakeBackend("adlx",  false, new(0, 200, 100), "no AMD GPU");
        var igcl= new FakeBackend("igcl",  true,  new(75, 125, 100));
        using var router = new BackendRouter(nv, amd, igcl);

        var (b, _) = router.Resolve(D("p1"));
        Assert.Same(igcl, b);
    }

    [Fact]
    public void Write_is_idempotent()
    {
        var nv = new FakeBackend("nvapi", true, new(0, 63, 0));
        nv.Write(D("p1"), new ColorState(Saturation: 40));
        nv.Write(D("p1"), new ColorState(Saturation: 40));
        Assert.Equal(1, nv.NativeWrites);
    }

    [Theory]
    [InlineData(0, 0)] [InlineData(50, 32)] [InlineData(100, 63)]   // IntRange(0,63,0).FromPercent
    public void Percent_maps_to_native(double pct, int expected) =>
        Assert.Equal(expected, new IntRange(0, 63, 0).FromPercent(pct));
}
```

**Step 4 — hardware contract test (developer machine only).** Same shape as the golden test above, tagged `[Trait("hw","nvidia")]` and skipped in CI: read → write `max` → read equals `max` → write original → read equals original. Run it after every driver update before releasing; a failure here is the early warning that NVIDIA changed the private DVC functions.

**Step 5 — wire it.** `new BackendRouter(new NvapiBackend(), new AdlxBackend(), new IgclBackend(), new GammaBackend())`, with `Invalidate()` called from the display-change window in [[Windows Display Settings Cookbook]] Recipe 9.

## Pitfalls
- **Calling NVAPI from many threads.** Undefined behaviour and random `-1`s. Fix: one `NativeWorker` per SDK.
- **`NvAPI_Unload` while a call is in flight.** Crash on exit. Fix: dispose the worker first, then unload.
- **Wrong struct `Pack`/size.** `INCOMPATIBLE_STRUCT_VERSION` or garbage. Fix: unit-test `sizeof(NvDvcInfoEx) == 20` and the version word.
- **Holding ADLX objects across a driver restart.** Stale interfaces. Fix: on display change or `ADLX_FAIL`, shut down and re-init the shim.
- **Exceptions crossing the C ABI.** A C++ exception in a shim export terminates the process. Fix: catch everything in each export and return an int.
- **Delegates for native callbacks collected by the GC.** Fix: static field per callback.
- **Forgetting the x64-only rule.** IGCL telemetry is 64-bit only; ship x64 (and arm64 later, if vendors ship arm64 runtimes — **unverified**).
- **Matching ADLX displays by list index.** Order can change. Fix: EDID manufacturer ID + native resolution + name.

## Quick reference

| Backend | Load | Init | Enumerate | Read | Write | Shutdown |
|---|---|---|---|---|---|---|
| NVAPI | `NativeLibrary.TryLoad("nvapi64.dll")` + `nvapi_QueryInterface` | `0x0150E828` | `0x9ABDD40D` / `0x35C29134` | `0x0E45002D` (Ex) / `0x4085DE45` | `0x4A82C2B1` (Ex) / `0x172409B4` | `0xD22BDD7E` |
| ADLX shim | `AdlxShim.dll` | `adlxshim_init` | `adlxshim_display_count`, `_display_info` | `adlxshim_get_saturation` | `adlxshim_set_saturation` | `adlxshim_shutdown` |
| IGCL shim | `IgclShim.dll` (→ `ControlLib.dll`) | `igclshim_init` | `igclshim_display_count` | journal | `igclshim_set_saturation` | `igclshim_restore_default`, `_shutdown` |
| Gamma | `gdi32.dll` | — | `QueryDisplayConfig` | `GetDeviceGammaRamp` | `SetDeviceGammaRamp` + read-back | restore journaled ramp |

| Struct | Fields | Size (bytes) |
|---|---|---|
| `NvDvcInfo` v1 | `uint Version; int Current, Min, Max` | 16 |
| `NvDvcInfoEx` v1 | `uint Version; int Current, Min, Max, Default` | 20 |
| `ADLX_IntRange` | `int minValue, maxValue, step` | 12 |

## FAQ

**Do these vendor calls risk anti-cheat bans?** They talk to the GPU driver's user-mode libraries (`nvapi64.dll`, ADLX, `ControlLib.dll`), not to the game; vendor control panels make the same calls. Keep the backend layer free of any process access so it passes the scans in [[Anti-Cheat Compatibility Checklist]].

**Why not just use NvAPIWrapper.Net?** You can (LGPL-3.0, credit it, link dynamically). The pure C# function-ID route avoids the dependency and its licence obligations and is about 120 lines; either way DVC stays undocumented.

**What happens on a laptop with NVIDIA + Intel?** The router sends the internal panel (adapter `VEN_8086`) to IGCL and external monitors on the NVIDIA adapter to NVAPI. Each display gets its own backend and its own reason if unsupported.

**How do I support two AMD monitors that are identical?** ADLX's display list has no CCD device path, so matching falls back to list order. Ask the user once with a "flash this screen" test and store the answer against the device path.

**Why one thread per SDK?** None of the three SDKs promise thread safety, and a hung driver call must not freeze the tray UI. A dedicated worker plus a 500 ms timeout handles both.

**Should HDR use a different backend?** No, the same vendor backend; the profile supplies a separate HDR value and the gamma backend refuses to attach in HDR ([[HDR, Monitors and Multi-Monitor]]).

**How do I know NVIDIA broke DVC in a new driver?** The hardware contract test fails, or users report `NotSupported`. Ship the fix fast and keep failure soft: the app shows "Digital vibrance not available on driver X" rather than crashing.

**Can the backend layer be reused in a Linux build?** The interface can; the implementations can't. See [[Linux and Steam Deck Display and Colour Control]] for the Linux backends behind the same contract.

## Unverified / changes fast
- NVAPI private DVC IDs and structs (works in current drivers; undocumented).
- `nvapi_QueryInterface` export name; driver-version and error-message function IDs listed above.
- Numeric ADLX/IGCL result values; ADLX runtime DLL name.
- `VEN_1414` covering every Microsoft virtual adapter.
- Matching ADLX displays to CCD targets (inference; verify on hardware).

## Key takeaways
- Route per display, not per machine. Capabilities and reasons, not vendor checks, drive the UI.
- NVAPI DVC is reachable from pure C# via `nvapi_QueryInterface`, but it is undocumented: treat it as "works today".
- ADLX and IGCL are simplest through small C++ shims with flat C exports; IGCL saturation is a 3×3 matrix block.
- Keep every SDK on its own thread with timeouts.

## Feature ideas to reuse
- "Why unsupported?" link that shows the router's reasons per display.
- Diagnostic export: backend chosen, ranges, driver versions, last 50 native calls (no personal data).
- An "Intel experimental" badge driven purely by `ColorCaps.Note`.
- A hue slider for free on NVAPI (`GetHUEInfo`/`SetHUEAngle` IDs are in NvAPIWrapper) and ADLX.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — NVIDIA/nvapi (public headers), nvidiaProfileInspector (NVAPI DRS usage), LibreHardwareMonitor (multi-vendor GPU detection), vibranceGUI (no licence: study only).
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — plugin/backends-behind-an-interface patterns in shipping desktop apps.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `NativeLibrary`, function pointers, `LibraryImport`.
- [[Template - WPF Tray Utility]] — the app shell that owns the router.
- NvAPIWrapper (LGPL-3.0; source of the function IDs): https://github.com/falahati/NvAPIWrapper
- AMD ADLX SDK: https://github.com/GPUOpen-LibrariesAndSDKs/ADLX
- Intel IGCL: https://github.com/intel/drivers.gpu.control-library

## Sources
- https://raw.githubusercontent.com/falahati/NvAPIWrapper/master/NvAPIWrapper/Native/Helpers/FunctionId.cs
- https://raw.githubusercontent.com/falahati/NvAPIWrapper/master/NvAPIWrapper/Native/Display/Structures/PrivateDisplayDVCInfo.cs
- https://raw.githubusercontent.com/falahati/NvAPIWrapper/master/NvAPIWrapper/Native/Display/Structures/PrivateDisplayDVCInfoEx.cs
- https://raw.githubusercontent.com/falahati/NvAPIWrapper/master/NvAPIWrapper/Native/Delegates/Display.cs
- https://raw.githubusercontent.com/falahati/NvAPIWrapper/master/NvAPIWrapper/Display/DVCInformation.cs
- https://raw.githubusercontent.com/NVIDIA/nvapi/main/nvapi.h
- https://docs.nvidia.com/nvapi/nvapi_8h.html
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/NVIDIA/NvidiaDynamicVibranceProxy.cs
- https://raw.githubusercontent.com/GPUOpen-LibrariesAndSDKs/ADLX/main/Samples/CPP/Display/DisplayCustomColor/mainDisplayCustomColor.cpp
- https://github.com/GPUOpen-LibrariesAndSDKs/ADLX/tree/main/Samples/csharp
- https://raw.githubusercontent.com/GPUOpen-LibrariesAndSDKs/ADLX/main/Samples/csharp/DisplayInfo/DisplayInfo/mainDisplayInfo.cs
- https://github.com/intel/drivers.gpu.control-library/tree/master/Samples
- https://raw.githubusercontent.com/intel/drivers.gpu.control-library/master/Samples/Color_Samples/Color_Sample_App.cpp
- https://github.com/GPUOpen-LibrariesAndSDKs/ADLX — rechecked 2026-11: C, C++, C#, Java, Python bindings; MCP servers; Windows 10+
- https://github.com/intel/drivers.gpu.control-library — rechecked 2026-11: IGCL 1.0 headers; perf/telemetry APIs 64-bit only

## Related
- [[Display Colour and Vibrance APIs]] — what each backend can do
- [[Intel Arc Colour Control with IGCL]] — IGCL shim in full
- [[Windows Display Settings Cookbook]] — `DisplayIdentity`, adapter name (vendor ID)
- [[Project Walkthrough - Gaming Tray Utility]] — how DisplayController consumes the router
- [[Native Interop - P-Invoke, C++ and Native AOT]] — function pointers, `LibraryImport`
- [[Error Handling Result Types and Resilience]] — reason strings instead of exceptions
- [[Test Doubles Mocking and OS Seams]] — `FakeBackend` pattern
- [[Designing APIs and SDKs]] — keeping the interface small
- [[GPU Driver Version Detection and Update Notifier]] — adapter/driver inventory without SDKs, version mapping and driver gating
