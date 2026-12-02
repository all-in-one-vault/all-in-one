---
created: 2026-11-27
updated: 2026-11-30
tags: [app-building, gaming-utility, display-settings]
source: claude-chat
cssclasses: [sec-gaming]
type: reference
summary: "Copy-paste C# P/Invoke recipes for EnumDisplaySettingsEx/ChangeDisplaySettingsEx and the CCD DisplayConfig API: list modes, switch resolution and exact refresh rates, revert safely, stable monitor identity, adapter vendor, HDR state/toggle, SDR white level and display-change listening."
use-when: ["switching resolution or refresh rate per game and restoring it", "getting a monitor's friendly name and a stable ID for saved settings", "reading or toggling HDR / Advanced Color from a desktop app", "finding which GPU vendor drives each display", "debugging DISP_CHANGE or SetDisplayConfig error codes"]
stack: [csharp, dotnet, win32, displayconfig, gdi]
level: advanced
verified: 2026-11-27
---

# Windows Display Settings Cookbook

> [!summary] TL;DR
> - **Integer refresh + resolution:** `EnumDisplaySettingsEx` → `CDS_TEST` → `ChangeDisplaySettingsEx` with `CDS_FULLSCREEN` (dynamic, not saved). Revert with `ChangeDisplaySettingsEx(name, NULL, 0)`.
> - **Exact refresh (119.88), HDR, names, identity:** CCD — `QueryDisplayConfig`, `SetDisplayConfig`, `DisplayConfigGet/SetDeviceInfo`. Revert everything with `SetDisplayConfig(0, null, 0, null, SDC_APPLY | SDC_USE_DATABASE_CURRENT)`.
> - **Never save game modes** (`CDS_UPDATEREGISTRY`, `SDC_SAVE_TO_DATABASE`) — then the documented revert calls always restore the user's setup.
> - **Identity:** persist `monitorDevicePath` + EDID IDs; resolve `\\.\DISPLAYn` at apply time. Vendor: `GET_ADAPTER_NAME` → `VEN_10DE/1002/8086`.
> - Assert struct sizes in CI: DEVMODE 220, PATH_INFO 72, MODE_INFO 64, TARGET_DEVICE_NAME 420, SOURCE_DEVICE_NAME 84, ADAPTER_NAME 276.

## Use this note when
- You need working P/Invoke for any display-configuration change.
- A mode switch fails, blacks the screen, or doesn't revert.

Read instead: [[HDR, Monitors and Multi-Monitor]] for HDR/ACM concepts; [[Display Colour and Vibrance APIs]] for colour; [[DDC-CI Monitor Control from CSharp]] for monitor-side controls.

Copy-paste recipes for the display changes a gaming utility makes: list modes, switch resolution and refresh rate per game, put things back, read monitor names, toggle HDR and read SDR white level. Colour (vibrance/gamma) is in [[Display Colour and Vibrance APIs]]; HDR background and DDC/CI are in [[HDR, Monitors and Multi-Monitor]]. The finished app that uses these is [[Project Walkthrough - Gaming Tray Utility]].

All code is C# for .NET 10 (also fine on .NET 8/9) with `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` not required unless noted. Constants and struct layouts were checked against Microsoft Learn where the page loaded (see Sources); layouts marked *from wingdi.h* come from the Windows SDK header from memory because the Learn struct pages returned 404 when fetched.

## Which API for which job

| Job | Old API (GDI) | New API (CCD / DisplayConfig) | Pick |
|---|---|---|---|
| List supported modes | `EnumDisplaySettingsEx` | None (CCD has no mode list) | GDI |
| Change resolution / refresh on one display | `ChangeDisplaySettingsEx` | `SetDisplayConfig` with a supplied path | GDI for simple cases; CCD for fractional rates (59.94) |
| Change several displays at once | `ChangeDisplaySettingsEx` with `CDS_UPDATEREGISTRY \| CDS_NORESET`, then one apply call | One `SetDisplayConfig` call | Either |
| Revert to the user's saved setup | `ChangeDisplaySettingsEx(name, NULL, 0)` | `SDC_APPLY \| SDC_USE_DATABASE_CURRENT` | Both documented |
| Monitor friendly name / stable ID | `EnumDisplayDevices` (weak) | `DisplayConfigGetDeviceInfo(GET_TARGET_NAME)` | CCD |
| HDR state / toggle, SDR white level | None | `DisplayConfigGet/SetDeviceInfo` types 9, 10, 11 (+ newer 15–17) | CCD |
| Topology (clone/extend) | `ChangeDisplaySettingsEx` with `DM_POSITION` | `SetDisplayConfig(SDC_TOPOLOGY_*)` | CCD |

```mermaid
flowchart TD
  A[Need to change display?] --> B{What?}
  B -->|Resolution / integer Hz| C[EnumDisplaySettingsEx -> pick DEVMODE -> CDS_TEST -> ChangeDisplaySettingsEx]
  B -->|Fractional Hz e.g. 59.94 / 119.88| D[QueryDisplayConfig -> edit path refreshRate -> SDC_VALIDATE -> SDC_APPLY]
  B -->|HDR on/off| E[DisplayConfigSetDeviceInfo SET_ADVANCED_COLOR_STATE]
  B -->|Revert everything| F[SetDisplayConfig SDC_APPLY or SDC_USE_DATABASE_CURRENT]
  C --> G[Journal original mode first]
  D --> G
  E --> G
```

## Recipe 1: P/Invoke block (GDI side)

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

internal static class Gdi
{
    // DEVMODEW, display variant of the union. Must marshal to 220 bytes.
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct DEVMODE
    {
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmDeviceName;
        public ushort dmSpecVersion, dmDriverVersion, dmSize, dmDriverExtra;
        public uint dmFields;
        public int dmPositionX, dmPositionY;          // POINTL dmPosition
        public uint dmDisplayOrientation, dmDisplayFixedOutput;
        public short dmColor, dmDuplex, dmYResolution, dmTTOption, dmCollate;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmFormName;
        public ushort dmLogPixels;
        public uint dmBitsPerPel, dmPelsWidth, dmPelsHeight, dmDisplayFlags, dmDisplayFrequency;
        public uint dmICMMethod, dmICMIntent, dmMediaType, dmDitherType,
                    dmReserved1, dmReserved2, dmPanningWidth, dmPanningHeight;

        public static DEVMODE Create() => new()
        {
            dmDeviceName = "", dmFormName = "",
            dmSize = (ushort)Marshal.SizeOf<DEVMODE>()   // 220
        };
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct DISPLAY_DEVICE
    {
        public int cb;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]  public string DeviceName;   // \\.\DISPLAY1
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceString; // "NVIDIA GeForce ..."
        public uint StateFlags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceID;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceKey;
    }

    public const int ENUM_CURRENT_SETTINGS = -1, ENUM_REGISTRY_SETTINGS = -2;
    public const uint DM_POSITION = 0x20, DM_BITSPERPEL = 0x40000, DM_PELSWIDTH = 0x80000,
                      DM_PELSHEIGHT = 0x100000, DM_DISPLAYFLAGS = 0x200000, DM_DISPLAYFREQUENCY = 0x400000;
    public const uint CDS_UPDATEREGISTRY = 0x1, CDS_TEST = 0x2, CDS_FULLSCREEN = 0x4, CDS_GLOBAL = 0x8,
                      CDS_NORESET = 0x10000000, CDS_RESET = 0x40000000;
    public const uint DISPLAY_DEVICE_ATTACHED_TO_DESKTOP = 0x1, DISPLAY_DEVICE_PRIMARY_DEVICE = 0x4;

    public enum DispChange { Successful = 0, Restart = 1, Failed = -1, BadMode = -2, NotUpdated = -3,
                             BadFlags = -4, BadParam = -5, BadDualView = -6 }

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern bool EnumDisplayDevices(string? device, uint devNum, ref DISPLAY_DEVICE dd, uint flags);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern bool EnumDisplaySettingsEx(string device, int modeNum, ref DEVMODE dm, uint flags);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern DispChange ChangeDisplaySettingsEx(string? device, ref DEVMODE dm, IntPtr hwnd, uint flags, IntPtr lParam);

    // Overload for "lpDevMode = NULL" (restore registry settings).
    [DllImport("user32.dll", CharSet = CharSet.Unicode, EntryPoint = "ChangeDisplaySettingsExW")]
    public static extern DispChange ChangeDisplaySettingsExNull(string? device, IntPtr nullDevMode, IntPtr hwnd, uint flags, IntPtr lParam);
}
```

**Self-check you should run once:** `Debug.Assert(Marshal.SizeOf<Gdi.DEVMODE>() == 220);`. If it fails, a field is wrong and every call will misbehave.

## Recipe 2: list displays and their modes

Not run — check before use.
```csharp
public sealed record DisplayMode(int Width, int Height, int Hz, int Bpp, uint Flags)
{
    public override string ToString() => $"{Width}x{Height} @ {Hz} Hz";
}

public static IEnumerable<(string Name, string Adapter, bool Primary)> ListDesktopDisplays()
{
    var dd = new Gdi.DISPLAY_DEVICE { cb = Marshal.SizeOf<Gdi.DISPLAY_DEVICE>() };
    for (uint i = 0; Gdi.EnumDisplayDevices(null, i, ref dd, 0); i++)
    {
        if ((dd.StateFlags & Gdi.DISPLAY_DEVICE_ATTACHED_TO_DESKTOP) != 0)
            yield return (dd.DeviceName, dd.DeviceString, (dd.StateFlags & Gdi.DISPLAY_DEVICE_PRIMARY_DEVICE) != 0);
        dd.cb = Marshal.SizeOf<Gdi.DISPLAY_DEVICE>();  // re-init each loop
    }
}

public static List<DisplayMode> ListModes(string device)
{
    var set = new HashSet<DisplayMode>();
    var dm = Gdi.DEVMODE.Create();
    for (int i = 0; Gdi.EnumDisplaySettingsEx(device, i, ref dm, 0); i++)
    {
        if (dm.dmBitsPerPel < 32) continue;                       // Windows 8+ apps can't use <32 bpp
        set.Add(new DisplayMode((int)dm.dmPelsWidth, (int)dm.dmPelsHeight,
                                (int)dm.dmDisplayFrequency, (int)dm.dmBitsPerPel, dm.dmDisplayFlags));
    }
    return set.OrderByDescending(m => m.Width * m.Height).ThenByDescending(m => m.Hz).ToList();
}

public static Gdi.DEVMODE GetCurrent(string device)
{
    var dm = Gdi.DEVMODE.Create();
    if (!Gdi.EnumDisplaySettingsEx(device, Gdi.ENUM_CURRENT_SETTINGS, ref dm, 0))
        throw new InvalidOperationException($"Cannot read current mode of {device}");
    return dm;
}
```

Notes:
- The mode list often has duplicates (different `dmDisplayFlags`, scaling or stereo variants). De-duplicate before showing it.
- `dmDisplayFrequency` is an **integer**. 59.94 Hz shows as 59 and 60 Hz as 60, and some drivers list both. Use Recipe 5 when the exact rational matters.
- `EDS_RAWMODE` (flag 2) also returns modes the monitor didn't advertise. Don't offer those to normal users.

## Recipe 3: switch resolution / refresh rate safely

Microsoft's guidance is to start from a `DEVMODE` that `EnumDisplaySettings` returned, set `dmFields` for only what you change, and test with `CDS_TEST` first.

Not run — check before use.
```csharp
public static Gdi.DispChange ApplyMode(string device, DisplayMode target, bool temporary = true)
{
    var dm = GetCurrent(device);                 // start from the real current DEVMODE
    dm.dmPelsWidth = (uint)target.Width;
    dm.dmPelsHeight = (uint)target.Height;
    dm.dmDisplayFrequency = (uint)target.Hz;
    dm.dmFields = Gdi.DM_PELSWIDTH | Gdi.DM_PELSHEIGHT | Gdi.DM_DISPLAYFREQUENCY;

    var test = Gdi.ChangeDisplaySettingsEx(device, ref dm, IntPtr.Zero, Gdi.CDS_TEST, IntPtr.Zero);
    if (test != Gdi.DispChange.Successful) return test;   // BadMode etc. -> tell the user, don't apply

    // temporary: flags 0 = dynamic change, not written to the registry, so "restore" = registry values.
    // CDS_FULLSCREEN marks the mode as temporary too (see gotchas).
    uint flags = temporary ? Gdi.CDS_FULLSCREEN : Gdi.CDS_UPDATEREGISTRY;
    return Gdi.ChangeDisplaySettingsEx(device, ref dm, IntPtr.Zero, flags, IntPtr.Zero);
}

// Revert one display to what is stored in the registry (the user's chosen mode).
public static Gdi.DispChange RestoreRegistryMode(string device) =>
    Gdi.ChangeDisplaySettingsExNull(device, IntPtr.Zero, IntPtr.Zero, 0, IntPtr.Zero);
```

**Revert rules that make this crash-safe:**
1. Never use `CDS_UPDATEREGISTRY` for per-game changes. If you only make dynamic changes, the registry still holds the user's real mode, so `RestoreRegistryMode` (or a reboot) always gets them back.
2. Still journal the original `DisplayMode` before the change (journal pattern: `StateJournal` in [[Project Walkthrough - Gaming Tray Utility]]), because the user may have used a *temporary* mode of their own.
3. Apply on game start, revert on game exit (not on every alt-tab: a mode change takes 1–3 s of black screen on many monitors).

### Changing two displays at once (documented pattern)

Not run — check before use.
```csharp
Gdi.ChangeDisplaySettingsEx(@"\\.\DISPLAY1", ref dm1, IntPtr.Zero, Gdi.CDS_UPDATEREGISTRY | Gdi.CDS_NORESET, IntPtr.Zero);
Gdi.ChangeDisplaySettingsEx(@"\\.\DISPLAY2", ref dm2, IntPtr.Zero, Gdi.CDS_UPDATEREGISTRY | Gdi.CDS_NORESET, IntPtr.Zero);
Gdi.ChangeDisplaySettingsExNull(null, IntPtr.Zero, IntPtr.Zero, 0, IntPtr.Zero);   // apply both
```

This one *does* write the registry, so journal both originals first. For temporary multi-display changes use Recipe 5 instead.

## Recipe 4: CCD (DisplayConfig) P/Invoke block

Layouts *from wingdi.h*. Sizes to assert: `PATH_INFO` = 72, `MODE_INFO` = 64, `TARGET_DEVICE_NAME` = 420, `SOURCE_DEVICE_NAME` = 84.

Not run — check before use.
```csharp
internal static class Ccd
{
    [StructLayout(LayoutKind.Sequential)] public struct LUID { public uint LowPart; public int HighPart; }
    [StructLayout(LayoutKind.Sequential)] public struct RATIONAL { public uint Numerator, Denominator;
        public double Hz => Denominator == 0 ? 0 : (double)Numerator / Denominator; }
    [StructLayout(LayoutKind.Sequential)] public struct REGION2D { public uint cx, cy; }

    [StructLayout(LayoutKind.Sequential)]
    public struct PATH_SOURCE_INFO { public LUID adapterId; public uint id; public uint modeInfoIdx; public uint statusFlags; }

    [StructLayout(LayoutKind.Sequential)]
    public struct PATH_TARGET_INFO
    {
        public LUID adapterId; public uint id; public uint modeInfoIdx;
        public uint outputTechnology, rotation, scaling;
        public RATIONAL refreshRate;
        public uint scanLineOrdering;
        public int targetAvailable;     // BOOL
        public uint statusFlags;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct PATH_INFO { public PATH_SOURCE_INFO sourceInfo; public PATH_TARGET_INFO targetInfo; public uint flags; }

    [StructLayout(LayoutKind.Sequential)]
    public struct VIDEO_SIGNAL_INFO
    {
        public ulong pixelRate; public RATIONAL hSyncFreq, vSyncFreq;
        public REGION2D activeSize, totalSize;
        public uint videoStandard;      // union with AdditionalSignalInfo bitfield
        public uint scanLineOrdering;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct SOURCE_MODE { public uint width, height, pixelFormat; public int x, y; }

    [StructLayout(LayoutKind.Explicit)]
    public struct MODE_INFO
    {
        [FieldOffset(0)]  public uint infoType;   // 1 = source, 2 = target, 3 = desktop image
        [FieldOffset(4)]  public uint id;
        [FieldOffset(8)]  public LUID adapterId;
        [FieldOffset(16)] public VIDEO_SIGNAL_INFO targetMode;
        [FieldOffset(16)] public SOURCE_MODE sourceMode;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct DEVICE_INFO_HEADER { public uint type; public uint size; public LUID adapterId; public uint id; }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct SOURCE_DEVICE_NAME
    {
        public DEVICE_INFO_HEADER header;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string viewGdiDeviceName;  // \\.\DISPLAY1
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct TARGET_DEVICE_NAME
    {
        public DEVICE_INFO_HEADER header;
        public uint flags;                 // bit0 friendlyNameFromEdid, bit1 friendlyNameForced, bit2 edidIdsValid
        public uint outputTechnology;
        public ushort edidManufactureId, edidProductCodeId;
        public uint connectorInstance;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 64)]  public string monitorFriendlyDeviceName;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string monitorDevicePath;  // stable-ish ID
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct GET_ADVANCED_COLOR_INFO
    {
        public DEVICE_INFO_HEADER header;
        public uint value;   // bit0 supported, bit1 enabled, bit2 wideColorEnforced, bit3 forceDisabled
        public uint colorEncoding, bitsPerColorChannel;
        public bool Supported => (value & 1) != 0;
        public bool Enabled   => (value & 2) != 0;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct SET_ADVANCED_COLOR_STATE { public DEVICE_INFO_HEADER header; public uint value; } // bit0 enable

    [StructLayout(LayoutKind.Sequential)]
    public struct SDR_WHITE_LEVEL { public DEVICE_INFO_HEADER header; public uint SDRWhiteLevel; }

    public const uint QDC_ALL_PATHS = 0x1, QDC_ONLY_ACTIVE_PATHS = 0x2, QDC_DATABASE_CURRENT = 0x4;
    public const uint SDC_TOPOLOGY_INTERNAL = 0x1, SDC_TOPOLOGY_CLONE = 0x2, SDC_TOPOLOGY_EXTEND = 0x4,
                      SDC_TOPOLOGY_EXTERNAL = 0x8, SDC_USE_DATABASE_CURRENT = 0xF,
                      SDC_USE_SUPPLIED_DISPLAY_CONFIG = 0x20, SDC_VALIDATE = 0x40, SDC_APPLY = 0x80,
                      SDC_NO_OPTIMIZATION = 0x100, SDC_SAVE_TO_DATABASE = 0x200, SDC_ALLOW_CHANGES = 0x400;
    public const uint MODE_IDX_INVALID = 0xFFFFFFFF;
    public const uint GET_SOURCE_NAME = 1, GET_TARGET_NAME = 2, GET_ADAPTER_NAME = 4,
                      GET_ADVANCED_COLOR_INFO = 9, SET_ADVANCED_COLOR_STATE = 10, GET_SDR_WHITE_LEVEL = 11;
    public const int ERROR_SUCCESS = 0, ERROR_INSUFFICIENT_BUFFER = 122;

    [DllImport("user32.dll")] public static extern int GetDisplayConfigBufferSizes(uint flags, out uint numPaths, out uint numModes);
    [DllImport("user32.dll")] public static extern int QueryDisplayConfig(uint flags, ref uint numPaths, [Out] PATH_INFO[] paths,
                                                                          ref uint numModes, [Out] MODE_INFO[] modes, IntPtr topologyId);
    [DllImport("user32.dll")] public static extern int SetDisplayConfig(uint numPaths, [In] PATH_INFO[]? paths,
                                                                        uint numModes, [In] MODE_INFO[]? modes, uint flags);
    [DllImport("user32.dll")] public static extern int DisplayConfigGetDeviceInfo(ref SOURCE_DEVICE_NAME req);
    [DllImport("user32.dll")] public static extern int DisplayConfigGetDeviceInfo(ref TARGET_DEVICE_NAME req);
    [DllImport("user32.dll")] public static extern int DisplayConfigGetDeviceInfo(ref GET_ADVANCED_COLOR_INFO req);
    [DllImport("user32.dll")] public static extern int DisplayConfigGetDeviceInfo(ref SDR_WHITE_LEVEL req);
    [DllImport("user32.dll")] public static extern int DisplayConfigSetDeviceInfo(ref SET_ADVANCED_COLOR_STATE req);
}
```

Do **not** OR in `QDC_VIRTUAL_MODE_AWARE` with these structs: in virtual-mode-aware mode, `modeInfoIdx` becomes a union of two 16-bit fields and the code above would read it wrongly.

## Recipe 5: query paths and build a stable display list

Not run — check before use.
```csharp
public sealed record DisplayIdentity(
    string GdiName,          // \\.\DISPLAY1 - for vendor APIs and ChangeDisplaySettingsEx (can renumber!)
    string FriendlyName,     // "DELL S2721DGF"
    string DevicePath,       // \\?\DISPLAY#DELA0B7#... - use as the persistent key
    ushort EdidVendor, ushort EdidProduct,
    Ccd.LUID AdapterId, uint TargetId, uint SourceId, double Hz);

public static (Ccd.PATH_INFO[] Paths, Ccd.MODE_INFO[] Modes) QueryActive()
{
    while (true)
    {
        int r = Ccd.GetDisplayConfigBufferSizes(Ccd.QDC_ONLY_ACTIVE_PATHS, out var np, out var nm);
        if (r != Ccd.ERROR_SUCCESS) throw new System.ComponentModel.Win32Exception(r);
        var paths = new Ccd.PATH_INFO[np]; var modes = new Ccd.MODE_INFO[nm];
        r = Ccd.QueryDisplayConfig(Ccd.QDC_ONLY_ACTIVE_PATHS, ref np, paths, ref nm, modes, IntPtr.Zero);
        if (r == Ccd.ERROR_INSUFFICIENT_BUFFER) continue;      // topology changed between calls: retry (per docs)
        if (r != Ccd.ERROR_SUCCESS) throw new System.ComponentModel.Win32Exception(r);
        Array.Resize(ref paths, (int)np); Array.Resize(ref modes, (int)nm);
        return (paths, modes);
    }
}

public static List<DisplayIdentity> ListIdentities()
{
    var (paths, _) = QueryActive();
    var list = new List<DisplayIdentity>();
    foreach (var p in paths)
    {
        var src = new Ccd.SOURCE_DEVICE_NAME { header = new() {
            type = Ccd.GET_SOURCE_NAME, size = (uint)Marshal.SizeOf<Ccd.SOURCE_DEVICE_NAME>(),
            adapterId = p.sourceInfo.adapterId, id = p.sourceInfo.id } };
        var tgt = new Ccd.TARGET_DEVICE_NAME { header = new() {
            type = Ccd.GET_TARGET_NAME, size = (uint)Marshal.SizeOf<Ccd.TARGET_DEVICE_NAME>(),
            adapterId = p.targetInfo.adapterId, id = p.targetInfo.id } };
        if (Ccd.DisplayConfigGetDeviceInfo(ref src) != 0 || Ccd.DisplayConfigGetDeviceInfo(ref tgt) != 0) continue;
        list.Add(new DisplayIdentity(src.viewGdiDeviceName,
            string.IsNullOrEmpty(tgt.monitorFriendlyDeviceName) ? "Unknown monitor" : tgt.monitorFriendlyDeviceName,
            tgt.monitorDevicePath, tgt.edidManufactureId, tgt.edidProductCodeId,
            p.targetInfo.adapterId, p.targetInfo.id, p.sourceInfo.id, p.targetInfo.refreshRate.Hz));
    }
    return list;
}
```

**Identity rule:** persist `DevicePath` (plus EDID vendor/product as a fallback match) in profiles; resolve to `GdiName` at runtime every time you apply. Two identical monitors share EDID IDs, so `DevicePath` (which includes the connector instance) is what tells them apart. This is the model used in [[Per-Game Profile Data Model and UI]].

## Recipe 6: exact refresh rate with SetDisplayConfig (untested sketch)

Not run — check before use.
```csharp
// Set e.g. 119.88 Hz as 120000/1001 on one display, temporarily (not saved to the CCD database).
public static int SetRefreshRate(string gdiName, uint num, uint den)
{
    var (paths, modes) = QueryActive();
    for (int i = 0; i < paths.Length; i++)
    {
        var src = new Ccd.SOURCE_DEVICE_NAME { header = new() { type = Ccd.GET_SOURCE_NAME,
            size = (uint)Marshal.SizeOf<Ccd.SOURCE_DEVICE_NAME>(),
            adapterId = paths[i].sourceInfo.adapterId, id = paths[i].sourceInfo.id } };
        if (Ccd.DisplayConfigGetDeviceInfo(ref src) != 0 || src.viewGdiDeviceName != gdiName) continue;

        paths[i].targetInfo.refreshRate = new Ccd.RATIONAL { Numerator = num, Denominator = den };
        paths[i].targetInfo.modeInfoIdx = Ccd.MODE_IDX_INVALID;   // let "best mode" logic pick a target mode
        // Keep the source mode (desktop resolution) as is.

        const uint baseFlags = Ccd.SDC_USE_SUPPLIED_DISPLAY_CONFIG | Ccd.SDC_ALLOW_CHANGES;
        int r = Ccd.SetDisplayConfig((uint)paths.Length, paths, (uint)modes.Length, modes, baseFlags | Ccd.SDC_VALIDATE);
        if (r != Ccd.ERROR_SUCCESS) return r;                          // e.g. ERROR_BAD_CONFIGURATION (1610)
        return Ccd.SetDisplayConfig((uint)paths.Length, paths, (uint)modes.Length, modes, baseFlags | Ccd.SDC_APPLY);
    }
    return 1168; // ERROR_NOT_FOUND
}

// Documented "return from a temporary mode to the last saved configuration":
public static int RevertToSaved() =>
    Ccd.SetDisplayConfig(0, null, 0, null, Ccd.SDC_APPLY | Ccd.SDC_USE_DATABASE_CURRENT);
```

`RevertToSaved` is the single most useful line in this note: as long as you never pass `SDC_SAVE_TO_DATABASE`, it puts every display back to what the user last saved in Settings.

## Recipe 7: HDR state, toggle and SDR white level

Not run — check before use.
```csharp
public static (bool Supported, bool Enabled, uint Bpc) GetHdr(Ccd.LUID adapter, uint targetId)
{
    var q = new Ccd.GET_ADVANCED_COLOR_INFO { header = new() { type = Ccd.GET_ADVANCED_COLOR_INFO,
        size = (uint)Marshal.SizeOf<Ccd.GET_ADVANCED_COLOR_INFO>(), adapterId = adapter, id = targetId } };
    int r = Ccd.DisplayConfigGetDeviceInfo(ref q);
    return r == 0 ? (q.Supported, q.Enabled, q.bitsPerColorChannel) : (false, false, 0);
}

public static int SetHdr(Ccd.LUID adapter, uint targetId, bool on)
{
    var s = new Ccd.SET_ADVANCED_COLOR_STATE { header = new() { type = Ccd.SET_ADVANCED_COLOR_STATE,
        size = (uint)Marshal.SizeOf<Ccd.SET_ADVANCED_COLOR_STATE>(), adapterId = adapter, id = targetId },
        value = on ? 1u : 0u };
    return Ccd.DisplayConfigSetDeviceInfo(ref s);
}

public static double GetSdrWhiteNits(Ccd.LUID adapter, uint targetId)
{
    var w = new Ccd.SDR_WHITE_LEVEL { header = new() { type = Ccd.GET_SDR_WHITE_LEVEL,
        size = (uint)Marshal.SizeOf<Ccd.SDR_WHITE_LEVEL>(), adapterId = adapter, id = targetId } };
    // Value is a multiplier of 80 nits, scaled by 1000 (1000 = 80 nits).
    return Ccd.DisplayConfigGetDeviceInfo(ref w) == 0 ? w.SDRWhiteLevel / 1000.0 * 80.0 : double.NaN;
}
```

- Type 10 (`SET_ADVANCED_COLOR_STATE`) and 9 are in the documented enum. The newer types follow 11 in the Learn enum listing without explicit values, so by C enum rules they are **12** `GET_MONITOR_SPECIALIZATION`, **13** `SET_MONITOR_SPECIALIZATION`, **14** `SET_RESERVED1`, **15** `GET_ADVANCED_COLOR_INFO_2`, **16** `SET_HDR_STATE`, **17** `SET_WCG_STATE` (order confirmed on Learn, 2026-11). **Still unverified:** the struct layouts and the first build that honours them (the `_2` struct page returned 404 again in 2026-11); check the current SDK `wingdi.h`. On 24H2+ with "Auto colour management" displays, toggling via type 10 may switch WCG/ACM rather than HDR, so read state back after setting it.
- Toggling HDR blanks the screen for about a second and resets gamma ramps. Do it at game start/exit, never per alt-tab.

Constants to add to the `Ccd` class for the newer types (structs deliberately omitted until verified):

Not run — check before use.
```csharp
public const uint GET_MONITOR_SPECIALIZATION = 12, SET_MONITOR_SPECIALIZATION = 13,
                  GET_ADVANCED_COLOR_INFO_2 = 15, SET_HDR_STATE = 16, SET_WCG_STATE = 17;
// Feature-detect: call type 15 with your best-guess struct; ERROR_INVALID_PARAMETER (87) or ERROR_NOT_SUPPORTED (50)
// means "older build or wrong size" -> fall back to type 9 / 10.
```

## Recipe 8: adapter name and preferred (native) mode

Not run — check before use.
```csharp
internal static partial class CcdExtra
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct ADAPTER_NAME
    {
        public Ccd.DEVICE_INFO_HEADER header;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string adapterDevicePath;   // \\?\PCI#VEN_10DE&DEV_...
    }   // size 20 + 256 = 276

    [StructLayout(LayoutKind.Sequential)]
    public struct TARGET_MODE { public Ccd.VIDEO_SIGNAL_INFO targetVideoSignalInfo; }

    [StructLayout(LayoutKind.Sequential)]
    public struct TARGET_PREFERRED_MODE
    {
        public Ccd.DEVICE_INFO_HEADER header;
        public uint width, height;                    // native resolution
        public TARGET_MODE targetMode;                // includes vSyncFreq (exact native refresh)
    }

    public const uint GET_TARGET_PREFERRED_MODE = 3;

    [DllImport("user32.dll")] public static extern int DisplayConfigGetDeviceInfo(ref ADAPTER_NAME req);
    [DllImport("user32.dll")] public static extern int DisplayConfigGetDeviceInfo(ref TARGET_PREFERRED_MODE req);

    public static string? GetAdapterPath(Ccd.LUID adapter)
    {
        var a = new ADAPTER_NAME { header = new() { type = Ccd.GET_ADAPTER_NAME,
            size = (uint)Marshal.SizeOf<ADAPTER_NAME>(), adapterId = adapter } };
        return DisplayConfigGetDeviceInfo(ref a) == 0 ? a.adapterDevicePath : null;
    }

    /// Native resolution and exact native refresh for a target ("one-click native + max refresh" feature).
    public static (uint W, uint H, double Hz)? GetPreferredMode(Ccd.LUID adapter, uint targetId)
    {
        var m = new TARGET_PREFERRED_MODE { header = new() { type = GET_TARGET_PREFERRED_MODE,
            size = (uint)Marshal.SizeOf<TARGET_PREFERRED_MODE>(), adapterId = adapter, id = targetId } };
        if (DisplayConfigGetDeviceInfo(ref m) != 0) return null;
        return (m.width, m.height, m.targetMode.targetVideoSignalInfo.vSyncFreq.Hz);
    }
}
```

- The preferred mode is what the monitor's EDID advertises as native. It is usually the right "reset" target but not always the highest refresh (some monitors advertise 60 Hz as preferred and offer 144 Hz as an extra mode). Offer "native resolution + highest refresh at that resolution" from Recipe 2's list.
- Pair `GetAdapterPath` with the vendor-ID parsing in [[GPU Vendor Wrapper Design]].

## Recipe 9: listen for display changes in a tray app

`SystemEvents.DisplaySettingsChanged` works in WinForms/WPF. Without a UI framework, use a hidden top-level window (message-only windows do **not** receive broadcast messages like `WM_DISPLAYCHANGE`).

Not run — check before use.
```csharp
/// Hidden top-level window that receives WM_DISPLAYCHANGE, WM_SETTINGCHANGE and WM_POWERBROADCAST.
internal sealed class DisplayChangeWindow : System.Windows.Forms.NativeWindow, IDisposable
{
    private const int WM_DISPLAYCHANGE = 0x007E, WM_SETTINGCHANGE = 0x001A, WM_POWERBROADCAST = 0x0218,
                      WM_DEVICECHANGE = 0x0219, PBT_APMRESUMEAUTOMATIC = 0x12;
    public event Action<string>? Changed;

    public DisplayChangeWindow() => CreateHandle(new System.Windows.Forms.CreateParams { Caption = "GameProfiles.DisplayWatcher" });

    protected override void WndProc(ref System.Windows.Forms.Message m)
    {
        switch (m.Msg)
        {
            case WM_DISPLAYCHANGE: Changed?.Invoke($"display {(m.LParam.ToInt64() & 0xFFFF)}x{(m.LParam.ToInt64() >> 16) & 0xFFFF}"); break;
            case WM_POWERBROADCAST when m.WParam.ToInt64() == PBT_APMRESUMEAUTOMATIC: Changed?.Invoke("resume"); break;
            case WM_DEVICECHANGE: Changed?.Invoke("device"); break;            // monitor hot-plug often arrives here first
            case WM_SETTINGCHANGE: break;                                     // theme/DPI changes, not needed for colour
        }
        base.WndProc(ref m);
    }
    public void Dispose() => DestroyHandle();
}
// Debounce Changed by ~1 s and suppress for ~1-2 s after your own changes (see Gotchas).
```

## Edge cases and failure modes

| Symptom | Cause | Handling |
|---|---|---|
| `DISP_CHANGE_BADMODE` | Mode not in the driver's list (often after DSR/VSR or a different cable) | Re-enumerate modes per display each session; never cache them across reboots |
| Black screen for 2 s on every alt-tab | Changing mode on focus change | Change mode on process start/exit only |
| Display renumbered (`DISPLAY2` → `DISPLAY3`) | Replug, driver update, dock | Key profiles by `DevicePath`, resolve GDI name at apply time |
| Game resets to its own mode | Exclusive fullscreen games set their own mode | Prefer telling users to set it in-game; use the tool for borderless games |
| `ERROR_ACCESS_DENIED` from CCD | Running in a remote/RDP session or a non-interactive desktop | Detect `SystemInformation.TerminalServerSession` and disable display features |
| Laptop internal panel ignores Hz change | Panel only supports one rate, or a MUX/Advanced Optimus switch is pending | Show the supported list; don't guess |
| Mode changes but taskbar/icons jump | DPI or scaling changes with resolution | Warn; revert restores layout |
| `RevertToSaved` does nothing | You used `SDC_SAVE_TO_DATABASE` or `CDS_UPDATEREGISTRY` earlier | Never save game modes; journal originals |

## Error codes

| API | Code | Name | Usual cause | Fix |
|---|---|---|---|---|
| `ChangeDisplaySettingsEx` | 0 | `DISP_CHANGE_SUCCESSFUL` | — | — |
| | 1 | `DISP_CHANGE_RESTART` | Driver wants a reboot (rare on modern GPUs) | Don't apply; tell the user |
| | -1 | `DISP_CHANGE_FAILED` | Driver refused | Re-enumerate modes, retry once |
| | -2 | `DISP_CHANGE_BADMODE` | Mode not in list | Pick from `EnumDisplaySettingsEx` output |
| | -3 | `DISP_CHANGE_NOTUPDATED` | Registry write failed | You shouldn't be writing the registry |
| | -4 | `DISP_CHANGE_BADFLAGS` | Invalid flag combo | Check `CDS_*` |
| | -5 | `DISP_CHANGE_BADPARAM` | Bad `dmFields`/size | Assert `dmSize == 220` |
| | -6 | `DISP_CHANGE_BADDUALVIEW` | DualView system | Unsupported |
| CCD (`QueryDisplayConfig`, `SetDisplayConfig`, `DisplayConfig*DeviceInfo`) | 0 | `ERROR_SUCCESS` | — | — |
| | 5 | `ERROR_ACCESS_DENIED` | Non-interactive desktop, RDP, secure desktop | Disable display features in that session |
| | 31 | `ERROR_GEN_FAILURE` | Driver failure | Back off, retry |
| | 50 | `ERROR_NOT_SUPPORTED` | Old OS/driver for that info type | Feature-detect, fall back |
| | 87 | `ERROR_INVALID_PARAMETER` | Wrong struct `size`, bad IDs, conflicting flags | Assert sizes; refresh paths |
| | 122 | `ERROR_INSUFFICIENT_BUFFER` | Topology changed between size query and query | Loop (Recipe 5) |
| | 1610 | `ERROR_BAD_CONFIGURATION` | `SDC_VALIDATE` rejected the config | Don't apply; keep current |

## Quick reference

| Task | Call | Flags / type |
|---|---|---|
| List modes | `EnumDisplaySettingsEx(name, i, ref dm, 0)` | `ENUM_CURRENT_SETTINGS = -1` for current |
| Test a mode | `ChangeDisplaySettingsEx(name, ref dm, 0, CDS_TEST, 0)` | `CDS_TEST = 0x2` |
| Apply temporary | `ChangeDisplaySettingsEx(..., CDS_FULLSCREEN, ...)` | `0x4` |
| Revert one display | `ChangeDisplaySettingsEx(name, NULL, 0, 0, 0)` | — |
| Revert all (CCD) | `SetDisplayConfig(0, null, 0, null, SDC_APPLY \| SDC_USE_DATABASE_CURRENT)` | `0x80 \| 0xF` |
| Exact refresh | Edit `PATH_INFO.targetInfo.refreshRate`, `SDC_VALIDATE` then `SDC_APPLY` with `SDC_USE_SUPPLIED_DISPLAY_CONFIG \| SDC_ALLOW_CHANGES` | `0x40`, `0x80`, `0x20`, `0x400` |
| GDI name | `GET_SOURCE_NAME` | 1 |
| Monitor name, device path, EDID | `GET_TARGET_NAME` | 2 |
| Native mode | `GET_TARGET_PREFERRED_MODE` | 3 |
| Adapter path (vendor) | `GET_ADAPTER_NAME` | 4 |
| HDR info / toggle / SDR white | `GET_ADVANCED_COLOR_INFO` / `SET_ADVANCED_COLOR_STATE` / `GET_SDR_WHITE_LEVEL` | 9 / 10 / 11 |
| Newer HDR/WCG | `GET_ADVANCED_COLOR_INFO_2` / `SET_HDR_STATE` / `SET_WCG_STATE` | 15 / 16 / 17 |

## Worked example

**Goal:** a CS2 player uses 1280×960 stretched at 240 Hz in game, but 2560×1440 at 240 Hz on the desktop. Add "Resolution for this game" to a per-game profile tray utility: switch when `cs2.exe` **starts**, keep the profile's other modules (audio device, overlay, optional colour) working, switch back when it **exits**, and survive a crash. Plus a "Try it for 15 s" button in the profile editor.

**Step 1 — store the request, not a DEVMODE.** In the profile: `ModeOverride { Width, Height, RefreshNumerator, RefreshDenominator, ScopeDevicePath }` ([[Per-Game Profile Data Model and UI]]). Integer rates use denominator 1; 119.88 Hz is 120000/1001.

**Step 2 — pick the route.** Integer Hz and only one display → GDI (Recipes 2–3). Fractional Hz or more than one display → CCD (Recipe 6).

**Step 3 — apply on process start, journal first.**

Not run — check before use.
```csharp
public sealed record ModeOverride(int Width, int Height, uint RefreshNum, uint RefreshDen, string ScopeDevicePath)
{
    public bool IsInteger => RefreshDen == 1;
}

public sealed class GameModeSwitcher
{
    private readonly IStateJournal _journal;
    private readonly DisplayEventGate _gate;                      // shared with the HDR controller
    private readonly Func<string, DisplayIdentity?> _byPath;       // Recipe 5 list, resolved fresh each call

    public GameModeSwitcher(IStateJournal j, DisplayEventGate g, Func<string, DisplayIdentity?> byPath)
        => (_journal, _gate, _byPath) = (j, g, byPath);

    public string Apply(ModeOverride m)
    {
        if (_byPath(m.ScopeDevicePath) is not { } d) return "Monitor not connected";

        var current = GetCurrent(d.GdiName);                       // Recipe 2 helper (ENUM_CURRENT_SETTINGS)
        if (current.dmPelsWidth == m.Width && current.dmPelsHeight == m.Height &&
            m.IsInteger && current.dmDisplayFrequency == m.RefreshNum) return "Already in this mode";

        string key = $"mode:{d.DevicePath}";
        if (!_journal.Contains(key))
            _journal.RecordAndFlush(key, new { current.dmPelsWidth, current.dmPelsHeight, current.dmDisplayFrequency });

        using (_gate.Suppress(TimeSpan.FromSeconds(3)))           // our own WM_DISPLAYCHANGE must not re-trigger profiles
        {
            if (m.IsInteger)
            {
                var r = ApplyMode(d.GdiName, new DisplayMode(m.Width, m.Height, (int)m.RefreshNum), temporary: true);
                return r == Gdi.DispChange.Successful ? "Applied" : $"Windows refused the mode ({r})";
            }
            int rc = SetRefreshRate(d.GdiName, m.RefreshNum, m.RefreshDen);   // Recipe 6 (resolution via source mode not shown)
            return rc == Ccd.ERROR_SUCCESS ? "Applied" : $"Windows refused the mode (error {rc})";
        }
    }

    /// Game exited, app quitting, or a dirty journal at launch. Never saved anything, so the documented revert is enough.
    public void Revert()
    {
        bool any = false;
        foreach (var (key, _) in _journal.Entries("mode:")) { any = true; _journal.Remove(key); }
        if (!any) return;
        using (_gate.Suppress(TimeSpan.FromSeconds(3)))
            RevertToSaved();                                       // SDC_APPLY | SDC_USE_DATABASE_CURRENT
    }
}
```

`Revert` uses the one-line CCD revert instead of replaying the journalled DEVMODE: because the app never writes the registry or CCD database, "saved configuration" is exactly the user's own setup. The journal entry is still needed so a crash-recovery start knows a revert is due.

**Step 4 — "Try it for 15 s".** Apply, then show a small always-on-top dialog with a countdown: "Keep this mode? Reverting in 15 s." Revert on timeout, on Esc, and if the dialog can't be shown (the screen may be black on a mode the monitor can't display — exactly why the timeout matters).

Not run — check before use.
```csharp
public static async Task<bool> TryModeAsync(GameModeSwitcher s, ModeOverride m, Func<CancellationToken, Task<bool>> askKeep)
{
    if (s.Apply(m) != "Applied") return false;
    using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(15));
    bool keep = false;
    try { keep = await askKeep(cts.Token); } catch (OperationCanceledException) { }
    s.Revert();                         // trial never persists: the profile stores the request, the game start applies it
    return keep;
}
```

**Step 5 — order with the other features.** At game start: mode first, wait for the gate to expire (~3 s), then HDR (if the profile wants it), then colour last if the profile has a colour module, because both mode and HDR changes reset colour state. Audio and power-plan changes don't depend on the mode and can go first. At exit: reverse order.

**Step 6 — CI guard for struct sizes.** These sizes catch most marshalling mistakes before any hardware test:

Not run — check before use.
```csharp
public class StructSizeTests
{
    [Fact] public void Devmode()   => Assert.Equal(220, Marshal.SizeOf<Gdi.DEVMODE>());
    [Fact] public void PathInfo()  => Assert.Equal(72,  Marshal.SizeOf<Ccd.PATH_INFO>());
    [Fact] public void ModeInfo()  => Assert.Equal(64,  Marshal.SizeOf<Ccd.MODE_INFO>());
    [Fact] public void Target()    => Assert.Equal(420, Marshal.SizeOf<Ccd.TARGET_DEVICE_NAME>());
    [Fact] public void Source()    => Assert.Equal(84,  Marshal.SizeOf<Ccd.SOURCE_DEVICE_NAME>());
    [Fact] public void Adapter()   => Assert.Equal(276, Marshal.SizeOf<CcdExtra.ADAPTER_NAME>());
}
```

## Pitfalls
- `ChangeDisplaySettingsEx` takes physical pixels and ignores DPI virtualisation. Don't feed it values from a DPI-virtualised WinForms `Screen` object without making your process per-monitor DPI aware (`<ApplicationHighDpiMode>PerMonitorV2</ApplicationHighDpiMode>` in the csproj).
- Apps with a Windows 8+ manifest can't set modes below 32 bpp (Microsoft note on the API page). .NET 8 apps have that manifest.
- `CDS_FULLSCREEN` is documented only as "temporary in nature". Whether Windows auto-reverts it when your process exits is **unverified**; always revert yourself.
- Every successful dynamic change broadcasts `WM_DISPLAYCHANGE` to all windows. Your own DisplayWatcher will see it, so ignore events for ~1 s after your own change, or you'll loop.
- Some monitors take 3–5 s to resync after a refresh-rate change, and some TVs pop an "input changed" OSD. Batch changes into one call.
- **Message-only windows miss broadcasts.** `HWND_MESSAGE` windows don't get `WM_DISPLAYCHANGE`. Use a hidden top-level window (Recipe 9) or `SystemEvents`.
- **`QDC_VIRTUAL_MODE_AWARE`.** Changes `modeInfoIdx` into two 16-bit fields; don't mix it with the structs here.
- **Changing modes under VRR/G-Sync.** Some drivers re-enable or drop VRR after a mode change (**unverified**, driver-specific). Re-check with the user's monitor OSD during testing.
- **Fractional rates via GDI.** `dmDisplayFrequency = 59` may pick 59.94 or fail. Use Recipe 6.

## FAQ

**Can changing resolution while a game runs cause anti-cheat trouble?** The calls are ordinary Windows display configuration with no game access. The practical risk is the game itself: some titles minimise, crash or reset when the mode changes under them, so switch before the game window appears or after it exits ([[Anti-Cheat Compatibility Checklist]]).

**Why does my stretched resolution not stick in exclusive fullscreen?** Exclusive-fullscreen games set their own mode. Set the resolution in the game for those; the tool is for borderless games and for the desktop around them.

**GDI or CCD?** GDI for "pick a mode from the list" with integer Hz; CCD for exact fractional rates, multi-display changes, names, identity and HDR.

**How do I make sure the user is never stuck in a weird mode?** Never pass `CDS_UPDATEREGISTRY` or `SDC_SAVE_TO_DATABASE` for game modes, journal before the change, and keep `RevertToSaved` behind a "Fix my displays" tray item and the panic hotkey.

**Which display is `\\.\DISPLAY1` today?** Whatever Windows numbered it this session. Persist `monitorDevicePath` and resolve the GDI name every time you apply (Recipe 5).

**Does a mode change break colour settings or HDR?** It often resets gamma ramps and can reset vendor colour. Re-apply colour after every mode or HDR change, after the suppression window ([[Display Colour and Vibrance APIs]]).

**Can I change NVIDIA/AMD scaling (GPU vs display scaling) here?** `PATH_TARGET_INFO.scaling` exposes Windows' scaling mode, but vendor "GPU scaling" settings live in the vendor control panels and APIs; treat those as out of scope for v1 (**unverified** that CCD scaling matches what NVCP shows).

**Why does `QueryDisplayConfig` sometimes fail with 122?** The topology changed between the size query and the query. Loop, as Recipe 5 does.

## Unverified / changes fast
- Struct layouts and minimum builds for types 12–17.
- Whether `CDS_FULLSCREEN` changes auto-revert when the calling process exits.
- Sizes marked *from wingdi.h* (assert them; they're from memory of the header).
- `ADAPTER_NAME` size 276 (header 20 + 128 WCHARs).
- VRR behaviour after mode changes.

## Testing
- Unit-test struct sizes (`Marshal.SizeOf`) in CI: 220 / 72 / 64 / 420 / 84.
- Manual matrix: single 60 Hz, single 144/165 Hz, dual mixed refresh, laptop + external, HDR monitor, a TV over HDMI, and a dock/USB-C hub.
- "Pull the plug" test: unplug the target monitor while a game profile is active, then plug it back and exit the game. The revert must not throw.
- Kill the app (Task Manager → End task) with a resolution profile active; on the next launch the journal must call `RevertToSaved`.

## Key takeaways
- GDI (`EnumDisplaySettingsEx` + `ChangeDisplaySettingsEx`) is the simple path for resolution and integer refresh; CCD is for exact rates, HDR, names and stable identity.
- Make changes temporary (never save to registry/database) so the documented revert calls always restore the user's setup.
- Key displays by `monitorDevicePath`, not `\\.\DISPLAYn`.

## Feature ideas to reuse
- "Test this mode for 15 s" with auto-revert unless the user clicks Keep (like Windows' own dialog).
- Per-game "native resolution + max refresh" one-click button.
- A "Fix my displays" tray item that just calls `RevertToSaved`.
- Show exact rational refresh (119.88 vs 120) in an Advanced view.

## Real-world references
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — the general P/Invoke patterns (struct layout, `LibraryImport`, hidden message windows) these recipes build on.
- [[Reference Repos - Windows Desktop Apps]] — Twinkle Tray (CCD identity and monitor names), PowerToys (display-aware utilities), H.NotifyIcon.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Borderless-Gaming (read only) for window/mode interplay; vibranceGUI (no licence) for `\\.\DISPLAYn` mapping.
- [[Template - WPF Tray Utility]] — where the display watcher window lives.
- Microsoft Learn, Connecting and configuring displays (CCD overview): https://learn.microsoft.com/en-us/windows-hardware/drivers/display/ccd-apis
- Microsoft Learn, `SetDisplayConfig`: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setdisplayconfig
- Microsoft Learn, `ChangeDisplaySettingsExW`: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-changedisplaysettingsexw

## Sources
- https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ne-wingdi-displayconfig_device_info_type — rechecked 2026-11: enum order through `SET_WCG_STATE`; SDR white level from 1709
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-changedisplaysettingsexw
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setdisplayconfig
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-querydisplayconfig
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/NVIDIA/NvidiaDynamicVibranceProxy.cs

## Related
- [[HDR, Monitors and Multi-Monitor]] — HDR/ACM concepts and decision guide
- [[GPU Vendor Wrapper Design]] — vendor routing from the adapter path
- [[Display Colour and Vibrance APIs]] — colour backends; ICC association uses adapter LUID + source ID from here
- [[Per-Game Profile Data Model and UI]] — `ModeOverride` with rational Hz, `DisplayRef`
- [[Project Walkthrough - Gaming Tray Utility]] — DisplayInventory, SystemHooks
- [[Native Interop - P-Invoke, C++ and Native AOT]] — struct marshalling
