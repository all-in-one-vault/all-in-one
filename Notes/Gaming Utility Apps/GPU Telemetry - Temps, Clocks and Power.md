---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, gaming-utility, gpu-telemetry, hardware-monitoring]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Where a Windows gaming utility gets GPU temperature, clocks, power, fan and utilisation without kernel drivers (NVML, NVAPI, AMD ADLX, Intel IGCL, D3DKMT adapter perf data, PDH GPU Engine counters, PresentMon service), with one C# ITelemetrySource/TelemetryHub design, per-field fallback, units and code; plus driver-free CPU/RAM/VRAM telemetry, the PawnIO change in LibreHardwareMonitor, and a paired mobile companion."
use-when: ["adding GPU temp, clock or power readouts to a tray app or overlay", "choosing between NVML, ADLX, IGCL, PresentMon and LibreHardwareMonitor", "designing one telemetry wrapper across NVIDIA, AMD and Intel", "explaining why a hardware-monitoring dependency could upset anti-cheat or Defender", "matching a telemetry reading to the right adapter on hybrid laptops"]
stack: [csharp, dotnet, win32, nvml, adlx, igcl, presentmon, d3dkmt]
level: advanced
---

# GPU Telemetry - Temps, Clocks and Power

> [!summary] TL;DR
> - **Vendor user-mode SDKs first:** NVIDIA **NVML** (`nvml.dll`, documented, ships with the driver), AMD **ADLX** `IADLXPerformanceMonitoringServices`, Intel **IGCL** `ctlPowerTelemetryGet`. None needs a kernel driver of yours.
> - **Vendor-neutral fallbacks are built into Windows:** `D3DKMTQueryAdapterInfo(ADAPTERPERFDATA)` gives temperature, fan RPM, power % and memory clock on WDDM 2.4+ drivers (it's where Task Manager's GPU temperature comes from). The PDH **"GPU Engine"** counters give utilisation per engine.
> - **PresentMon service API** (`PresentMonAPI.dll`) adds cross-vendor GPU *and* CPU telemetry (`PM_METRIC_GPU_TEMPERATURE`, `PM_METRIC_GPU_POWER`, `PM_METRIC_CPU_TEMPERATURE` …), and it's the natural choice if you already use it for frame times.
> - **Avoid LibreHardwareMonitor's CPU/motherboard paths in a product.** They rely on a ring-0 driver. Defender has flagged WinRing0 (CVE-2020-14979) since 2025-03, and anti-cheats block vulnerable drivers. Its GPU sensors are fine but duplicate what's above.
> - One `ITelemetrySource` per API, a `TelemetryHub` that polls at **1 Hz** on a background thread, and **per-field fallback** (vendor → D3DKMT → PDH). Units are always °C, MHz, W, %, RPM, and `null` means "not available".

## Use this note when
- You're adding a "GPU 64 °C · 1950 MHz · 180 W" line to a tray flyout, overlay or log.
- A user asks why your temperature differs from HWiNFO or Afterburner (edge vs hotspot vs memory junction).
- You're vetting a hardware-monitoring NuGet package for anti-cheat or AV risk.

Read instead: [[FPS Counter and Frametime Capture with PresentMon]] for frame-time metrics; [[GPU Vendor Wrapper Design]] for the colour-side backends and shim conventions this note reuses; [[Performance Tweaks - Real vs Placebo]] for using telemetry as evidence.

## The sources, side by side

| Source | Vendors | Temp | Hotspot / mem temp | Core / mem clock | Power | Fan | Util | Needs | Notes |
|---|---|---|---|---|---|---|---|---|---|
| **NVML** (`nvml.dll`) | NVIDIA | ✔ core | mem: some datacentre parts only (**unverified** on GeForce) | ✔ / ✔ | ✔ board mW | % | ✔ | Driver only | Documented C API; easiest NVIDIA route |
| **NVAPI** (`nvapi64.dll`) | NVIDIA | ✔ (`NvAPI_GPU_GetThermalSettings`) | hotspot via undocumented calls | ✔ (`GetAllClockFrequencies`) | partial/undocumented | ✔ | ✔ (`GetDynamicPstatesInfoEx`) | Driver only | You may already load it for DVC; telemetry IDs from memory, **unverified** |
| **ADLX** | AMD | ✔ edge | ✔ hotspot, memory (v1.x `IADLXGPUMetrics1`) | ✔ / ✔ | ✔ GPU and total board | RPM | ✔ | Adrenalin driver | C++ interfaces, so use a shim |
| **IGCL** (`ControlLib.dll`) | Intel Arc / Xe | ✔ | VRAM temp on Arc | ✔ / ✔ | derived from energy counter | ✔ | activity counters | Arc driver | Telemetry items carry `bSupported` flags |
| **D3DKMT adapter perf data** | Any WDDM 2.4+ | ✔ (deci-°C) | — | mem only | % of TDP | RPM | — | Nothing extra | Struct from `d3dkmthk.h`; layout from memory |
| **PDH "GPU Engine"** | Any | — | — | — | — | — | ✔ per engine | Nothing extra | Same counters as Task Manager |
| **PresentMon service API** | NVIDIA, AMD, Intel + CPU | ✔ | ✔ mem temp | ✔ / ✔ | ✔ | ✔ | ✔ | PresentMon service installed | Version-sensitive; 2.x API |
| **LibreHardwareMonitorLib** | All + CPU, board, fans | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | **Kernel driver** for CPU/board | MPL-2.0; see the anti-cheat section |

The PresentMon metric names were confirmed from `PresentMonAPI.h` on GitHub (2026-11-28): temperature, power, voltage, frequency, fan, utilisation and memory families for GPU, plus `PM_METRIC_CPU_UTILIZATION`, `_CPU_POWER`, `_CPU_TEMPERATURE`, `_CPU_FREQUENCY`.

## What the numbers mean (so support tickets are short)

| Reading | NVIDIA | AMD | Intel | Gotcha |
|---|---|---|---|---|
| "GPU temperature" | Core sensor | **Edge** (ADLX docs: die edge) | GPU sensor | AMD hotspot runs 10–25 °C above edge (community range, **unverified**) |
| Hotspot / junction | Not in public NVML (**unverified**) | `GPUHotspotTemperature` | — | Show it as a separate line, never as "the" temperature |
| Memory temp | Rarely on GeForce | `GPUMemoryTemperature` (`IADLXGPUMetrics1`) | `vramCurrentTemperature` | GDDR6X runs hot; that's normal |
| Power | Board power, mW | `GPUPower` (chip/TGP) vs `GPUTotalBoardPower` | ΔEnergy / Δtime | AMD naming differs between SDK sample and reference, so check your header |
| Core clock | Graphics clock, MHz | `GPUClockSpeed` MHz | Current frequency | Idle clocks jump around; average over 1 s |
| Utilisation | `nvmlUtilization_t.gpu` | `GPUUsage` % | Activity counter delta | PDH 3D engine % ≈ Task Manager |

Rule for the UI: label every value with its source and kind ("Edge 61 °C · Hotspot 78 °C · ADLX"). Users compare against HWiNFO, and the label prevents "your app is wrong" reviews.

## Anti-cheat and AV: why "no drivers" matters here

- Most hardware monitors that read CPU temps, voltages or fan headers need ring-0 access. The classic shared driver, **WinRing0**, is flagged by Microsoft Defender as `VulnerableDriver:WinNT/Winring0`, and Microsoft's support page cites CVE-2020-14979. Reports from 2025-03 named FanControl, OpenRGB, MSI Afterburner and LibreHardwareMonitor as affected.
- **BattlEye's FAQ** says it blocks some kernel drivers with known security issues (SpeedFan's is named) and tells users to contact the vendor. Riot Vanguard blocked FanControl's `inpoutx64.sys`. See [[Anti-Cheat Compatibility Checklist]].
- GPU telemetry needs **none of this**. All the vendor SDKs and the D3DKMT/PDH routes are user-mode calls into the graphics driver you already depend on.
- If you add CPU telemetry, take it from the **PresentMon service** (Intel-maintained, MIT), which already runs as a service the user installs. Don't bundle a driver. LibreHardwareMonitor has moved off WinRing0 to the **PawnIO** driver (its changelog lists "Swap WinRing0 to PawnIO" and "Use PawnIO driver directly in LibreHardwareMonitorLib"; downstream projects tie the switch to LibreHardwareMonitorLib 0.9.6, checked 2026-12-01). PawnIO is installed separately, and without it motherboard/CPU sensors are missing. It is more restrictive than WinRing0 (signed Pawn modules behind ioctls), but it is still a kernel driver and its standing with each anti-cheat is unknown.

## Beyond the GPU: CPU, memory and system telemetry without a driver

Users want one line with GPU **and** CPU numbers. Most CPU numbers are available from Windows without any driver; temperature is the exception.

| Metric | Source (no driver) | Notes |
|---|---|---|
| CPU utilisation (total, per core) | PDH `\Processor Information(_Total)\% Processor Utility` | "Utility" matches Task Manager on modern Windows better than `% Processor Time` (which ignores frequency); per core with `(0,0)`, `(0,1)`… instances |
| Effective CPU clock | PDH `\Processor Information(_Total)\% Processor Performance` × base frequency from `\Processor Information(_Total)\Processor Frequency` | Approximation of the average effective clock; label it "effective" |
| CPU temperature | **No good driver-free source.** PresentMon service `PM_METRIC_CPU_TEMPERATURE` (2.6.0 adds optional CPU temperature via Intel's UCI socwatch, coverage per CPU **unverified**); WMI `MSAcpi_ThermalZoneTemperature` (admin, often a motherboard zone, not the CPU) | Show "CPU temp: not available" rather than a wrong number |
| CPU power | PresentMon `PM_METRIC_CPU_POWER` where supported | Otherwise omit |
| System RAM | `GlobalMemoryStatusEx` (`ullTotalPhys`, `ullAvailPhys`, `dwMemoryLoad`) | Cheap; poll at 1 Hz |
| Game RAM (working set) | `Process.GetProcessById(pid).WorkingSet64` | Uses query-limited access; avoid `PrivateMemorySize64` reads in a loop on protected games, as they may fail — catch and show N/A |
| VRAM per process | PDH `\GPU Process Memory(pid_<pid>*)\Dedicated Usage` | Same instance naming as "GPU Engine"; sum per pid |
| VRAM total/used | DXGI `IDXGIAdapter3::QueryVideoMemoryInfo` gives **your own process's** budget only; for system-wide use PDH `\GPU Adapter Memory(*)\Dedicated Usage` | Don't present your own process budget as the GPU's usage |
| Battery / AC | `GetSystemPowerStatus`, `RegisterPowerSettingNotification(GUID_ACDC_POWER_SOURCE)` | Drives "on battery" warnings and laptop presets |
| Disk activity | PDH `\PhysicalDisk(*)\% Idle Time`, `Disk Bytes/sec` | Useful for "stutter while a launcher updates" hints |
| Network | `GetIfTable2` byte counters (delta per second) | Shows download activity; real game ping needs the game or its server |

Third-party sources and their trade-offs:

| Library / tool | What it adds | Cost |
|---|---|---|
| LibreHardwareMonitorLib + PawnIO (MPL-2.0 library; PawnIO separate install) | CPU temps, voltages, fans, motherboard sensors | Kernel driver on the user's PC; opt-in only; never in anti-cheat-safe default builds |
| HWiNFO shared memory | Everything HWiNFO reads, if the user runs HWiNFO with shared memory enabled | User installs and runs HWiNFO; check HWiNFO's licence terms for commercial integrations (**unverified** current terms) |
| Vendor CPU tools (AMD Ryzen Master SDK, Intel tools) | Vendor-specific CPU telemetry | SDK licences and drivers vary; **unverified** availability for third parties |

The honest default for an anti-cheat-safe gaming tool: GPU from vendor SDKs, CPU load/clock/RAM from PDH and Win32, CPU temperature only via PresentMon or an opt-in add-on, clearly labelled.

Not run — check before use.
```csharp
// Driver-free CPU line: utility %, effective clock, RAM load. Poll at 1 Hz on the hub thread.
using System.Diagnostics;
using System.Runtime.InteropServices;

public sealed class CpuSource : IDisposable
{
    readonly PerformanceCounter _util = new("Processor Information", "% Processor Utility", "_Total", true);
    readonly PerformanceCounter _perf = new("Processor Information", "% Processor Performance", "_Total", true);
    readonly PerformanceCounter _freq = new("Processor Information", "Processor Frequency", "_Total", true);

    [StructLayout(LayoutKind.Sequential)]
    struct MEMORYSTATUSEX { public uint dwLength, dwMemoryLoad; public ulong ullTotalPhys, ullAvailPhys, ullTotalPageFile,
                            ullAvailPageFile, ullTotalVirtual, ullAvailVirtual, ullAvailExtendedVirtual; }
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool GlobalMemoryStatusEx(ref MEMORYSTATUSEX m);

    public CpuSource() { _util.NextValue(); _perf.NextValue(); }   // prime rate counters

    public (float UtilPct, float EffectiveMHz, uint RamLoadPct) Sample()
    {
        float util = Math.Min(_util.NextValue(), 100f);              // "Utility" can exceed 100 % with turbo; clamp for display
        float mhz = _freq.NextValue() * _perf.NextValue() / 100f;
        var m = new MEMORYSTATUSEX { dwLength = (uint)Marshal.SizeOf<MEMORYSTATUSEX>() };
        GlobalMemoryStatusEx(ref m);
        return (util, mhz, m.dwMemoryLoad);
    }

    public void Dispose() { _util.Dispose(); _perf.Dispose(); _freq.Dispose(); }
}
```

PDH counter names are localised on non-English Windows when created by name in some APIs; `System.Diagnostics.PerformanceCounter` uses the English names on most systems, but **verify** on a non-English install (the fallback is PDH's `PdhAddEnglishCounter`).

## What great looks like

- [ ] Every value has a unit, a source label and a kind (edge/hotspot/memory; board/chip power); missing values show "—", never 0.
- [ ] Polling: 1 Hz for tray/log, up to 4 Hz while an overlay is visible, zero while nothing is shown; a sleeping dGPU on a laptop is never woken just to read its temperature.
- [ ] Numbers agree with HWiNFO or the vendor's own app within ±2 °C, ±2 % utilisation and ±5 % power on the test machines, with differences explained in a FAQ.
- [ ] No kernel driver in the default install; any driver-based sensor pack is a separate, opt-in download, disabled in anti-cheat titles mode.
- [ ] Hub survives driver updates, GPU removal (eGPU unplug), and adapter LUID changes after resume.
- [ ] Logs and session summaries (max temp, average power, throttling flags) can be exported as CSV for support.
- [ ] CPU cost of the whole hub under 0.3 % of one core at 1 Hz.

## Second worked example: a mobile companion that shows PC stats

Context: a phone app (Android/iOS, built with Flutter or React Native) shows the PC's FPS, GPU temperature and active profile on a second screen, like several commercial "PC monitor on your phone" apps. The PC side is the existing tray app with its `TelemetryHub`.

Design choices:

| Decision | Choice | Why |
|---|---|---|
| Transport | WebSocket from phone to PC on the LAN | Low latency, no cloud cost, works offline |
| Discovery | mDNS/DNS-SD (`_myapp._tcp`) advertised by the tray, plus manual IP entry | Routers and corporate Wi-Fi often block multicast |
| Pairing | Tray shows a QR code containing host, port and a one-time pairing secret; the phone exchanges it for a long-lived device token | No passwords; revocable per device |
| Binding | The tray listens on the LAN interface only after the user enables "Phone companion"; Windows Firewall will prompt — explain it before it appears | Off by default: a listening port is attack surface |
| Encryption | TLS with a self-signed certificate pinned during pairing (fingerprint in the QR code) | Plain `ws://` on shared Wi-Fi leaks game and hardware data |
| Rate | 1 snapshot per second; phone shows "stale" after 3 s without data | Battery on both ends |
| Commands | Read-only by default; "switch profile" and "panic reset" behind a per-device permission | A stolen phone shouldn't control the PC |
| Remote (outside the home) | Not in v1; if added, use a relay with end-to-end encryption rather than port forwarding | Port forwarding a desktop tool is a common security mistake |

Snapshot message (versioned, small):
```json
{ "v": 1, "t": 1764590400, "game": "Example Game", "fps": 142.6, "p1": 98.0,
  "gpu": { "tempC": 64, "hotspotC": 78, "powerW": 182, "util": 97, "src": "ADLX" },
  "cpu": { "util": 41, "mhz": 4650, "tempC": null }, "profile": "Competitive" }
```

`null` means "not available", exactly as in the hub. Mobile UI patterns for glanceable stats are in [[Sleek Mobile App UI References]]; pairing and selling the companion with a desktop licence are in [[Mobile Companion App Selling Tied to a Desktop Licence]].

## Common AI mistakes with hardware telemetry

| Mistake | Fix |
|---|---|
| Adding LibreHardwareMonitorLib "for everything" by default | Vendor SDKs + PDH; driver-based sensors opt-in only |
| Reading `MSAcpi_ThermalZoneTemperature` and calling it CPU temperature | It needs admin and is usually a board zone; show "not available" |
| Showing AMD edge temperature as "GPU hotspot" (or vice versa) | Label the kind |
| Polling every 100 ms "for accuracy" | 1 Hz; sensors update slower than that anyway |
| Calling `nvmlInit` per sample | Init once; shut down on exit |
| Using `% Processor Time` and wondering why it disagrees with Task Manager | `% Processor Utility` |
| Treating IGCL energy counters as instantaneous watts | Delta energy / delta time |
| Waking a laptop dGPU by polling it while idle | Check the adapter's power state; poll only when a game uses it |
| Exposing the telemetry server on `0.0.0.0` without pairing | Off by default, pairing token, TLS |

## Decision guide

| Situation | Do this |
|---|---|
| Tray flyout with GPU temp/clock/power, NVIDIA | `NvmlSource` + D3DKMT fallback |
| Same, AMD | ADLX shim (`adlxshim_gpu_metrics`) + D3DKMT fallback |
| Same, Intel Arc | IGCL shim (`igclshim_telemetry`) + D3DKMT fallback |
| Any GPU, you only need temp and utilisation | D3DKMT perf data + PDH GPU Engine, zero SDKs |
| You already ship PresentMon for FPS | Add telemetry queries to the same session; vendor SDKs become fallbacks |
| You want CPU temp too | PresentMon service CPU metrics; otherwise don't offer it |
| Somebody suggests LibreHardwareMonitorLib "because it does everything" | Only with `IsGpuEnabled` alone, after checking no driver gets installed; never in anti-cheat-titles mode |
| Hybrid laptop with the dGPU asleep | Don't poll the dGPU while it's idle (see Pitfalls); show "dGPU idle" |

## Code

### Shared contract and hub

Not run — check before use.
```csharp
public enum GpuVendor { Unknown, Nvidia, Amd, Intel, Microsoft }

/// One physical adapter. Luid ties every source together (DXGI, D3DKMT, PDH instance names all carry it).
public sealed record GpuAdapterRef(long Luid, GpuVendor Vendor, string Name, int? PciBus);

public sealed record TelemetrySample(
    DateTimeOffset At,
    double? TempC = null, double? HotspotC = null, double? MemTempC = null,
    double? CoreMHz = null, double? MemMHz = null,
    double? PowerW = null, double? PowerPctTdp = null,
    double? UtilPct = null, double? FanRpm = null, double? FanPct = null,
    string Sources = "")
{
    /// Per-field fallback: keep this sample's value, fill gaps from `other`.
    public TelemetrySample FillFrom(TelemetrySample other) => this with
    {
        TempC = TempC ?? other.TempC, HotspotC = HotspotC ?? other.HotspotC, MemTempC = MemTempC ?? other.MemTempC,
        CoreMHz = CoreMHz ?? other.CoreMHz, MemMHz = MemMHz ?? other.MemMHz,
        PowerW = PowerW ?? other.PowerW, PowerPctTdp = PowerPctTdp ?? other.PowerPctTdp,
        UtilPct = UtilPct ?? other.UtilPct, FanRpm = FanRpm ?? other.FanRpm, FanPct = FanPct ?? other.FanPct,
        Sources = string.IsNullOrEmpty(other.Sources) ? Sources : $"{Sources}+{other.Sources}"
    };
}

public interface ITelemetrySource : IDisposable
{
    string Name { get; }
    /// Fast, never throws: false + reason when the DLL/driver/adapter isn't there.
    bool TryAttach(GpuAdapterRef adapter, out string reason);
    /// Returns null when the read failed this tick (driver reset, adapter asleep).
    TelemetrySample? Sample(GpuAdapterRef adapter);
}

public sealed class TelemetryHub : IAsyncDisposable
{
    private readonly Dictionary<long, List<ITelemetrySource>> _routes = new();
    private readonly CancellationTokenSource _cts = new();
    private Task? _loop;
    public event Action<GpuAdapterRef, TelemetrySample>? SampleReady;   // raised on a worker thread: marshal to UI yourself
    public TimeSpan Interval { get; set; } = TimeSpan.FromSeconds(1);

    public void Configure(IEnumerable<GpuAdapterRef> adapters, params ITelemetrySource[] preferenceOrder)
    {
        foreach (var a in adapters)
            _routes[a.Luid] = preferenceOrder.Where(s => s.TryAttach(a, out _)).ToList();
    }

    public void Start(IReadOnlyList<GpuAdapterRef> adapters) => _loop = Task.Run(async () =>
    {
        using var timer = new PeriodicTimer(Interval);
        while (await timer.WaitForNextTickAsync(_cts.Token))
        {
            foreach (var a in adapters)
            {
                if (!_routes.TryGetValue(a.Luid, out var sources) || sources.Count == 0) continue;
                TelemetrySample merged = new(DateTimeOffset.UtcNow);
                foreach (var s in sources)
                {
                    try { var x = s.Sample(a); if (x is not null) merged = merged.FillFrom(x); }
                    catch (Exception) { /* log once per source per minute; never let one SDK stop the loop */ }
                }
                SampleReady?.Invoke(a, merged);
            }
        }
    });

    public async ValueTask DisposeAsync()
    {
        _cts.Cancel();
        if (_loop is not null) { try { await _loop; } catch (OperationCanceledException) { } }
        foreach (var s in _routes.Values.SelectMany(x => x).Distinct()) s.Dispose();
    }
}
```

Preference order: `Nvml/Adlx/Igcl → PresentMon (if installed) → D3dkmt → PdhUtil`. Because `FillFrom` keeps the first non-null value per field, a vendor SDK that lacks fan RPM still gets it from D3DKMT.

### NVIDIA: NVML source

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

public sealed partial class NvmlSource : ITelemetrySource
{
    private const string Dll = "nvml.dll";   // System32 on current drivers; older: Program Files\NVIDIA Corporation\NVSMI (unverified cut-over)
    private const int NVML_SUCCESS = 0, NVML_TEMPERATURE_GPU = 0, NVML_CLOCK_GRAPHICS = 0, NVML_CLOCK_MEM = 2;

    [StructLayout(LayoutKind.Sequential)] private struct NvmlUtilization { public uint Gpu, Memory; }

    [LibraryImport(Dll, EntryPoint = "nvmlInit_v2")] private static partial int Init();
    [LibraryImport(Dll)] private static partial int nvmlShutdown();
    [LibraryImport(Dll, EntryPoint = "nvmlDeviceGetCount_v2")] private static partial int GetCount(out uint n);
    [LibraryImport(Dll, EntryPoint = "nvmlDeviceGetHandleByIndex_v2")] private static partial int GetHandle(uint i, out IntPtr dev);
    [LibraryImport(Dll)] private static partial int nvmlDeviceGetTemperature(IntPtr dev, int sensor, out uint c);   // newer NVML adds ...TemperatureV (unverified)
    [LibraryImport(Dll)] private static partial int nvmlDeviceGetClockInfo(IntPtr dev, int type, out uint mhz);
    [LibraryImport(Dll)] private static partial int nvmlDeviceGetPowerUsage(IntPtr dev, out uint milliwatts);
    [LibraryImport(Dll)] private static partial int nvmlDeviceGetFanSpeed(IntPtr dev, out uint percent);
    [LibraryImport(Dll)] private static partial int nvmlDeviceGetUtilizationRates(IntPtr dev, out NvmlUtilization u);

    private bool _inited;
    private IntPtr _device;
    public string Name => "NVML";

    public bool TryAttach(GpuAdapterRef a, out string reason)
    {
        if (a.Vendor != GpuVendor.Nvidia) { reason = "not NVIDIA"; return false; }
        try
        {
            if (!_inited) { if (Init() != NVML_SUCCESS) { reason = "nvmlInit failed"; return false; } _inited = true; }
            if (GetCount(out var n) != NVML_SUCCESS || n == 0) { reason = "no NVML devices"; return false; }
            // Single-NVIDIA-GPU machines: index 0. Multi-GPU: match a.PciBus against nvmlDeviceGetPciInfo_v3 (see Pitfalls).
            if (GetHandle(0, out _device) != NVML_SUCCESS) { reason = "no handle"; return false; }
            reason = "ok"; return true;
        }
        catch (DllNotFoundException) { reason = "nvml.dll not found (old driver?)"; return false; }
        catch (EntryPointNotFoundException e) { reason = $"NVML too old: {e.Message}"; return false; }
    }

    public TelemetrySample? Sample(GpuAdapterRef a)
    {
        double? T(int rc, uint v) => rc == NVML_SUCCESS ? v : null;   // NVML_ERROR_NOT_SUPPORTED (3) -> null
        var s = new TelemetrySample(DateTimeOffset.UtcNow, Sources: Name);
        s = s with
        {
            TempC   = T(nvmlDeviceGetTemperature(_device, NVML_TEMPERATURE_GPU, out var t), t),
            CoreMHz = T(nvmlDeviceGetClockInfo(_device, NVML_CLOCK_GRAPHICS, out var c), c),
            MemMHz  = T(nvmlDeviceGetClockInfo(_device, NVML_CLOCK_MEM, out var m), m),
            PowerW  = nvmlDeviceGetPowerUsage(_device, out var mw) == NVML_SUCCESS ? mw / 1000.0 : null,
            FanPct  = T(nvmlDeviceGetFanSpeed(_device, out var f), f),
            UtilPct = nvmlDeviceGetUtilizationRates(_device, out var u) == NVML_SUCCESS ? u.Gpu : null
        };
        return s;
    }

    public void Dispose() { if (_inited) { nvmlShutdown(); _inited = false; } }
}
```

### Any vendor: D3DKMT adapter performance data

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

/// Task Manager's source for GPU temperature. Struct and enum value from memory of d3dkmthk.h (WDDM 2.4+) - verify in your SDK.
public sealed partial class D3dkmtSource : ITelemetrySource
{
    private const int KMTQAITYPE_ADAPTERPERFDATA = 62;   // UNVERIFIED value: check KMTQUERYADAPTERINFOTYPE in d3dkmthk.h

    [StructLayout(LayoutKind.Sequential)] private struct OpenFromLuid { public long AdapterLuid; public uint hAdapter; }
    [StructLayout(LayoutKind.Sequential)] private struct CloseAdapter { public uint hAdapter; }
    [StructLayout(LayoutKind.Sequential)] private unsafe struct QueryAdapterInfo { public uint hAdapter; public int Type; public void* pData; public uint DataSize; }
    [StructLayout(LayoutKind.Sequential)] private struct AdapterPerfData
    {
        public uint PhysicalAdapterIndex;
        public ulong MemoryFrequency, MaxMemoryFrequency, MaxMemoryFrequencyOC, MemoryBandwidth, PCIEBandwidth;
        public uint FanRPM;
        public uint Power;          // tenths of a percent of TDP (as remembered)
        public uint Temperature;    // deci-degrees Celsius
        public byte PowerStateOverride;
    }

    [LibraryImport("gdi32.dll")] private static partial int D3DKMTOpenAdapterFromLuid(ref OpenFromLuid p);
    [LibraryImport("gdi32.dll")] private static partial int D3DKMTCloseAdapter(ref CloseAdapter p);
    [LibraryImport("gdi32.dll")] private static unsafe partial int D3DKMTQueryAdapterInfo(QueryAdapterInfo* p);

    private readonly Dictionary<long, uint> _handles = new();
    public string Name => "D3DKMT";

    public bool TryAttach(GpuAdapterRef a, out string reason)
    {
        var o = new OpenFromLuid { AdapterLuid = a.Luid };
        if (D3DKMTOpenAdapterFromLuid(ref o) != 0) { reason = "open adapter failed"; return false; }
        _handles[a.Luid] = o.hAdapter;
        if (Read(o.hAdapter) is null) { reason = "driver doesn't report perf data (pre-WDDM 2.4?)"; return false; }
        reason = "ok"; return true;
    }

    private static unsafe AdapterPerfData? Read(uint h)
    {
        AdapterPerfData d = default;
        var q = new QueryAdapterInfo { hAdapter = h, Type = KMTQAITYPE_ADAPTERPERFDATA, pData = &d, DataSize = (uint)sizeof(AdapterPerfData) };
        return D3DKMTQueryAdapterInfo(&q) == 0 ? d : null;          // STATUS_SUCCESS == 0
    }

    public TelemetrySample? Sample(GpuAdapterRef a)
    {
        if (!_handles.TryGetValue(a.Luid, out var h) || Read(h) is not { } d) return null;
        return new TelemetrySample(DateTimeOffset.UtcNow,
            TempC: d.Temperature > 0 ? d.Temperature / 10.0 : null,
            MemMHz: d.MemoryFrequency > 0 ? d.MemoryFrequency / 1e6 : null,  // Hz -> MHz (unit unverified)
            PowerPctTdp: d.Power > 0 ? d.Power / 10.0 : null,
            FanRpm: d.FanRPM > 0 ? d.FanRPM : null,
            Sources: Name);
    }

    public void Dispose()
    {
        foreach (var h in _handles.Values) { var c = new CloseAdapter { hAdapter = h }; D3DKMTCloseAdapter(ref c); }
        _handles.Clear();
    }
}
```

### Any vendor: utilisation from PDH "GPU Engine" counters

Not run — check before use.
```csharp
using System.Diagnostics;   // NuGet: System.Diagnostics.PerformanceCounter (Windows only)

public sealed class PdhUtilSource : ITelemetrySource
{
    private readonly Dictionary<long, List<PerformanceCounter>> _byLuid = new();
    public string Name => "PDH";

    public bool TryAttach(GpuAdapterRef a, out string reason)
    {
        // Instance names look like: pid_1234_luid_0x00000000_0x0000C2E1_phys_0_eng_0_engtype_3D
        string luidTag = $"luid_0x{(uint)(a.Luid >> 32):X8}_0x{(uint)a.Luid:X8}";
        var cat = new PerformanceCounterCategory("GPU Engine");
        var counters = cat.GetInstanceNames()
            .Where(n => n.Contains(luidTag, StringComparison.OrdinalIgnoreCase) && n.EndsWith("engtype_3D", StringComparison.OrdinalIgnoreCase))
            .Select(n => new PerformanceCounter("GPU Engine", "Utilization Percentage", n, readOnly: true))
            .ToList();
        foreach (var c in counters) c.NextValue();                  // first read primes the counter
        _byLuid[a.Luid] = counters;
        reason = counters.Count > 0 ? "ok" : "no 3D engine instances yet";
        return true;                                                // instances appear per process; refresh every ~10 s in real code
    }

    public TelemetrySample? Sample(GpuAdapterRef a)
    {
        if (!_byLuid.TryGetValue(a.Luid, out var list) || list.Count == 0) return null;
        double sum = 0;
        foreach (var c in list) { try { sum += c.NextValue(); } catch (InvalidOperationException) { /* process exited */ } }
        return new TelemetrySample(DateTimeOffset.UtcNow, UtilPct: Math.Min(100, sum), Sources: Name);
    }

    public void Dispose() { foreach (var c in _byLuid.Values.SelectMany(x => x)) c.Dispose(); }
}
```

### AMD and Intel: shim exports (same style as the colour shims)

Not run — check before use.
```cpp
// AdlxShim.cpp addition - follows the adlxshim_* conventions in the colour wrapper.
// Interface/method names from ADLX docs (IADLXPerformanceMonitoringServices, IADLXGPUMetrics); check your SDK headers.
struct AdlxMetrics { double tempC, hotspotC, coreMHz, memMHz, powerW, boardPowerW, utilPct, fanRpm; int valid; };

SHIM adlxshim_gpu_metrics(int gpuIndex, AdlxMetrics* out) {
    try {
        *out = {};
        IADLXPerformanceMonitoringServicesPtr perf;
        if (ADLX_FAILED(g_ADLXHelp.GetSystemServices()->GetPerformanceMonitoringServices(&perf))) return -1;
        IADLXGPUListPtr gpus; g_ADLXHelp.GetSystemServices()->GetGPUs(&gpus);
        IADLXGPUPtr gpu; if (ADLX_FAILED(gpus->At(gpuIndex, &gpu))) return -2;
        IADLXGPUMetricsSupportPtr sup; perf->GetSupportedGPUMetrics(gpu, &sup);
        IADLXGPUMetricsPtr m;        if (ADLX_FAILED(perf->GetCurrentGPUMetrics(gpu, &m))) return -3;
        adlx_bool ok = false; adlx_int iv = 0;
        if (ADLX_SUCCEEDED(sup->IsSupportedGPUTemperature(&ok)) && ok)        { m->GPUTemperature(&out->tempC);        out->valid |= 1; }
        if (ADLX_SUCCEEDED(sup->IsSupportedGPUHotspotTemperature(&ok)) && ok) { m->GPUHotspotTemperature(&out->hotspotC); out->valid |= 2; }
        if (ADLX_SUCCEEDED(sup->IsSupportedGPUClockSpeed(&ok)) && ok)         { m->GPUClockSpeed(&iv); out->coreMHz = iv; out->valid |= 4; }
        if (ADLX_SUCCEEDED(sup->IsSupportedGPUVRAMClockSpeed(&ok)) && ok)     { m->GPUVRAMClockSpeed(&iv); out->memMHz = iv; out->valid |= 8; }
        if (ADLX_SUCCEEDED(sup->IsSupportedGPUPower(&ok)) && ok)              { m->GPUPower(&out->powerW);          out->valid |= 16; }
        if (ADLX_SUCCEEDED(sup->IsSupportedGPUTotalBoardPower(&ok)) && ok)    { m->GPUTotalBoardPower(&out->boardPowerW); out->valid |= 32; }
        if (ADLX_SUCCEEDED(sup->IsSupportedGPUUsage(&ok)) && ok)              { m->GPUUsage(&out->utilPct);         out->valid |= 64; }
        if (ADLX_SUCCEEDED(sup->IsSupportedGPUFanSpeed(&ok)) && ok)           { m->GPUFanSpeed(&iv); out->fanRpm = iv; out->valid |= 128; }
        return 0;
    } catch (...) { return -99; }   // never let a C++ exception cross the C ABI
}

// IgclShim.cpp addition - ctlPowerTelemetryGet; field names from igcl_api.h telemetry sample (verify).
struct IgclTelemetry { double tempC, coreMHz, memMHz, energyJ, timestampS, vramTempC; int valid; };

SHIM igclshim_telemetry(int deviceIndex, IgclTelemetry* out) {
    try {
        *out = {};
        ctl_power_telemetry_t pt = {}; pt.Size = sizeof(pt);
        if (ctlPowerTelemetryGet(g_devices[deviceIndex], &pt) != CTL_RESULT_SUCCESS) return -1;
        if (pt.gpuCurrentTemperature.bSupported)    { out->tempC = pt.gpuCurrentTemperature.value.datadouble; out->valid |= 1; }
        if (pt.gpuCurrentClockFrequency.bSupported) { out->coreMHz = pt.gpuCurrentClockFrequency.value.datadouble; out->valid |= 2; }
        if (pt.vramCurrentClockFrequency.bSupported){ out->memMHz = pt.vramCurrentClockFrequency.value.datadouble; out->valid |= 4; }
        if (pt.gpuEnergyCounter.bSupported)         { out->energyJ = pt.gpuEnergyCounter.value.datadouble; out->valid |= 8; }
        if (pt.timeStamp.bSupported)                { out->timestampS = pt.timeStamp.value.datadouble; out->valid |= 16; }
        if (pt.vramCurrentTemperature.bSupported)   { out->vramTempC = pt.vramCurrentTemperature.value.datadouble; out->valid |= 32; }
        return 0;
    } catch (...) { return -99; }
}
```

On the C# side, IGCL power is `(energyJ - lastEnergyJ) / (timestampS - lastTimestampS)`. Keep the previous reading per adapter, and drop the first sample and any sample where the counter went backwards (driver reset).

### PresentMon service telemetry (when it's installed)

Signatures confirmed from `PresentMonAPI.h` (2026-11-28): `pmOpenSession(PM_SESSION_HANDLE*)`, `pmSetTelemetryPollingPeriod(session, reserved, timeMs)`, `pmRegisterDynamicQuery(session, &query, PM_QUERY_ELEMENT*, count, windowSizeMs, metricOffsetMs)`, `pmPollDynamicQuery(query, processId, blob, &numSwapChains)`, `pmFreeDynamicQuery`, `pmCloseSession`.

Flow for a `PresentMonSource`:
1. Open a session. If the service isn't installed, `TryAttach` returns false with "PresentMon service not installed".
2. Read the introspection root (`pmGetIntrospectionRoot`) to get adapter device IDs and the numeric values of `PM_METRIC_GPU_TEMPERATURE`, `_GPU_POWER`, `_GPU_FREQUENCY` and `_GPU_UTILIZATION`. Don't hard-code enum numbers.
3. Register one dynamic query for those metrics on the adapter's device ID. The `PM_QUERY_ELEMENT` field order (metric, stat, device ID, array index, data offset, data size) is from memory, so check the header you ship.
4. Poll at 1 Hz and read each double at its element's data offset.
5. Free the query and close the session on dispose.

The P/Invoke follows the same `LibraryImport` pattern as `NvmlSource`. The DLL name differs between releases (`PresentMonAPI2.dll` vs `PresentMonAPI.dll`, **unverified**), so resolve it from the service's install folder.

### D3DKMT perf data: confirmed layout (learn.microsoft.com, re-checked 2026-11-28)

The WDK reference for `D3DKMT_ADAPTER_PERFDATA` matches the struct in `D3dkmtSource`, and settles the units the code comments had as "from memory":

| Member | Type | Unit (per Microsoft) |
|---|---|---|
| `PhysicalAdapterIndex` | `UINT32` | Index in the linked-adapter chain (0 on normal PCs) |
| `MemoryFrequency` | `ULONGLONG` (64-bit aligned) | **Hertz** — so `/ 1e6` → MHz is right |
| `MaxMemoryFrequency` / `MaxMemoryFrequencyOC` | `ULONGLONG` | Hertz, not overclocked / overclocked |
| `MemoryBandwidth` / `PCIEBandwidth` | `ULONGLONG` | Total **bytes** transferred (a counter: diff two samples for a rate) |
| `FanRPM` | `ULONG` | RPM of the main fan |
| `Power` | `ULONG` | Tenths of a percent, `1 = 0.1 %` (of the adapter's power budget) |
| `Temperature` | `ULONG` | Tenths of a degree, `1 = 0.1 °C` |
| `PowerStateOverride` | `UCHAR` | `1` if the GPU is powered on, otherwise `0` |

The `D3DKMT_ALIGN64` on the 64-bit members matches C#'s default sequential layout (a `ulong` after a `uint` is padded to an 8-byte boundary), so no explicit `FieldOffset` is needed. `PowerStateOverride` is a cheap way to tell whether a hybrid laptop's dGPU is powered (whether reading it can itself wake the GPU is **unverified**). The numeric value of `KMTQAITYPE_ADAPTERPERFDATA` (62) still needs checking against your `d3dkmthk.h`.

## Worked example

Goal: a hardware-monitor tray app (here called `GpuStats`) shows "RTX 4070 · 64 °C · 1950 MHz · 182 W · 97 %" in its tray tooltip and flyout, logs a per-game summary (peak temp, average power) when a game profile ends, and warns once if the GPU stays above 85 °C for 30 s. No driver, no extra install, nothing touches the game.

### Step 1 — enumerate adapters with DXGI and build `GpuAdapterRef`s

DXGI gives each adapter's LUID and PCI vendor ID: `0x10DE` NVIDIA, `0x1002` AMD, `0x8086` Intel, `0x1414` Microsoft (Basic Render Driver: skip it). The sketch uses the Vortice.DXGI NuGet (MIT); member names are from memory of Vortice 3.x (**unverified**), and raw COM interop works the same way.

Not run — check before use.
```csharp
// src/GpuStats.Telemetry/AdapterList.cs
using Vortice.DXGI;

public static class AdapterList
{
    public static List<GpuAdapterRef> Enumerate()
    {
        var list = new List<GpuAdapterRef>();
        using IDXGIFactory1 f = DXGI.CreateDXGIFactory1<IDXGIFactory1>();
        for (uint i = 0; f.EnumAdapters1(i, out IDXGIAdapter1? a).Success; i++)
        {
            using (a)
            {
                var d = a!.Description1;
                if ((d.Flags & AdapterFlags.Software) != 0 || d.VendorId == 0x1414) continue;
                long luid = ((long)d.Luid.HighPart << 32) | d.Luid.LowPart;
                var vendor = d.VendorId switch
                {
                    0x10DE => GpuVendor.Nvidia, 0x1002 => GpuVendor.Amd, 0x8086 => GpuVendor.Intel, _ => GpuVendor.Unknown
                };
                list.Add(new GpuAdapterRef(luid, vendor, d.Description.Trim(), PciBus: null));
            }
        }
        return list;
    }
}
```

Pick the **adapter driving the game's monitor** as the one to display: map the game window's monitor to its adapter LUID (the per-display router in [[GPU Vendor Wrapper Design]] shows how) instead of guessing "the biggest GPU".

### Step 2 — configure the hub with per-vendor preference

Not run — check before use.
```csharp
var adapters = AdapterList.Enumerate();
var hub = new TelemetryHub { Interval = TimeSpan.FromSeconds(1) };
hub.Configure(adapters,
    new NvmlSource(),          // attaches only to NVIDIA
    new AdlxTelemetrySource(), // wraps adlxshim_gpu_metrics, AMD only
    new IgclTelemetrySource(), // wraps igclshim_telemetry, Intel only
    new D3dkmtSource(),        // any WDDM 2.4+ adapter: temp, fan, power %, mem clock
    new PdhUtilSource());      // any adapter: 3D utilisation
```

`Configure` calls `TryAttach` on each source in order, so an NVIDIA card ends up with `[NVML, D3DKMT, PDH]` and an Intel iGPU with `[IGCL, D3DKMT, PDH]`. Log the `reason` strings once at startup; they are the first thing to ask for in a support ticket.

### Step 3 — only poll when someone is looking

A tray tooltip is shown on hover, so there is no point sampling every second all day. Poll when (a) the flyout is open, (b) the overlay shows telemetry, (c) a game profile is active and session logging is on, or (d) the tray icon was hovered in the last 10 s (`NotifyIcon.MouseMove`).

Not run — check before use.
```csharp
public sealed class TelemetryDemand
{
    private DateTime _hoverUntil;
    public bool FlyoutOpen, OverlayShowsTelemetry, GameSessionActive;
    public void Hovered() => _hoverUntil = DateTime.UtcNow.AddSeconds(10);
    public bool Wanted => FlyoutOpen || OverlayShowsTelemetry || GameSessionActive || DateTime.UtcNow < _hoverUntil;
}
// In TelemetryHub's loop: `if (!demand.Wanted) continue;` before sampling.
```

### Step 4 — tooltip text within the limit

WinForms `NotifyIcon.Text` is limited to 127 characters on .NET 5 and later (63 on .NET Framework); longer text throws `ArgumentException`. Build a compact line and clip it.

Not run — check before use.
```csharp
static string Tooltip(GpuAdapterRef a, TelemetrySample s, string profile)
{
    static string F(double? v, string fmt, string unit) => v is double d ? d.ToString(fmt) + unit : "—";
    string name = a.Name.Replace("NVIDIA GeForce ", "").Replace("AMD Radeon ", "").Replace("Intel(R) ", "");
    string line = $"GpuStats · {profile}\n{name} · {F(s.TempC, "0", " °C")} · {F(s.CoreMHz, "0", " MHz")} · " +
                  $"{(s.PowerW is not null ? F(s.PowerW, "0", " W") : F(s.PowerPctTdp, "0", " % TDP"))} · {F(s.UtilPct, "0", " %")}";
    return line.Length <= 127 ? line : line[..126] + "…";
}
```

Show "—" for `null`, never `0`, and fall back from watts to "% TDP" when only D3DKMT reported power.

### Step 5 — thermal warning with hysteresis

Not run — check before use.
```csharp
public sealed class ThermalWatch(double warnC = 85, double clearC = 80, int sustainSeconds = 30)
{
    private int _hotTicks; private bool _warned;
    public event Action<double>? Warn;

    public void OnSample(TelemetrySample s)
    {
        if (s.TempC is not double t) return;            // never warn on missing data
        if (t >= warnC) _hotTicks++; else if (t <= clearC) { _hotTicks = 0; _warned = false; }
        if (!_warned && _hotTicks >= sustainSeconds) { _warned = true; Warn?.Invoke(t); }
    }
}
```

Use the **core/edge** temperature for the warning, not AMD hotspot (which normally runs much hotter). One toast per session; never nag during a match. The wording should be informational ("GPU at 86 °C for 30 s. Check airflow or fan curve.") — the app doesn't change fans or clocks.

### Step 6 — per-game session summary

When the profile engine reports "game started" (foreground watcher + exit watcher), start a `SessionStats` accumulator; on exit, write one CSV line: game, start, minutes, peak temp, average power, average utilisation, sources. Users like seeing "Cyberpunk 2077 · 92 min · peak 71 °C · avg 186 W"; it also gives you evidence when someone claims another tool or setting "makes the GPU run hotter" (the log shows their own before/after numbers).

### Step 7 — hybrid laptop handling

Before sampling the dGPU through a vendor SDK, check `PowerStateOverride` from D3DKMT (or a non-zero PDH 3D engine instance for that LUID). If it's off, show "dGPU idle" and skip NVML/ADLX for that tick. This keeps the battery-saving promise of a tray app that runs all day.

## Checklist
- [ ] No kernel driver is installed by the app or any dependency (check `sc query type= driver` before and after install on a clean VM).
- [ ] Every value shown says what it is (edge, hotspot, board power) and which source produced it.
- [ ] Polling runs off the UI thread at ≤1 Hz, and pauses when nothing is displayed or logged.
- [ ] The dGPU on hybrid laptops isn't polled while asleep.
- [ ] `null` values render as "—", never as 0.
- [ ] Shims catch all C++ exceptions; `DllNotFoundException` and `EntryPointNotFoundException` map to a reason string.
- [ ] Re-attach all sources after `WM_DISPLAYCHANGE`, driver update or TDR (device removed).

## Quick reference

| API | Call | Unit |
|---|---|---|
| NVML temp | `nvmlDeviceGetTemperature(dev, NVML_TEMPERATURE_GPU=0, &c)` | °C |
| NVML clock | `nvmlDeviceGetClockInfo(dev, GRAPHICS=0 / SM=1 / MEM=2 / VIDEO=3, &mhz)` | MHz |
| NVML power | `nvmlDeviceGetPowerUsage(dev, &mw)` | mW |
| NVML util | `nvmlDeviceGetUtilizationRates(dev, &u)` → `u.gpu` | % |
| ADLX | `GetPerformanceMonitoringServices` → `GetCurrentGPUMetrics(gpu, &m)` → `GPUTemperature`, `GPUHotspotTemperature`, `GPUClockSpeed`, `GPUPower`, `GPUTotalBoardPower`, `GPUUsage`, `GPUFanSpeed` | °C, MHz, W, %, RPM |
| IGCL | `ctlPowerTelemetryGet(hDevice, &pt)`; items have `bSupported` + `value.datadouble` | °C, MHz, J (energy) |
| D3DKMT | `D3DKMTOpenAdapterFromLuid` → `D3DKMTQueryAdapterInfo(ADAPTERPERFDATA)` | deci-°C, RPM, ‰ TDP |
| PDH | `GPU Engine` / `Utilization Percentage`, instance `…luid_0x…_engtype_3D` | % |
| PresentMon | `pmOpenSession` → `pmRegisterDynamicQuery` → `pmPollDynamicQuery`; `PM_METRIC_GPU_TEMPERATURE`, `_GPU_POWER`, `_GPU_FREQUENCY`, `_CPU_TEMPERATURE` | per introspection |

## Pitfalls
- **Waking a sleeping laptop dGPU.** Querying an idle Optimus/hybrid dGPU through vendor APIs can bring it out of its low-power state and cost battery (community-reported, **unverified** per driver). Fix: check the dGPU is active (for example, it has a 3D engine instance in PDH with non-zero use) before polling it; otherwise show "idle".
- **Matching the wrong GPU.** NVML index 0 isn't necessarily DXGI adapter 0 on multi-GPU systems. Fix: compare PCI bus numbers (`nvmlDeviceGetPciInfo_v3` vs the adapter's bus from SetupAPI or D3DKMT `ADAPTERADDRESS`, **unverified** query type) and key everything by LUID.
- **Reporting AMD edge as "the" temperature.** Users with HWiNFO see hotspot. Fix: show both, labelled.
- **Treating `0` as a reading.** Many APIs return 0 for "unsupported". Fix: use the support flags and map to `null`.
- **Polling at 10 Hz for a tray icon.** Wasted CPU, and some driver calls take milliseconds. Fix: 1 Hz; 2–4 Hz only while an overlay graph is visible.
- **Bundling a "does everything" monitor library.** Brings a ring-0 driver, Defender alerts and anti-cheat blocks. Fix: GPU-only user-mode sources; CPU via the PresentMon service or not at all.
- **Hard-coding PresentMon metric numbers.** Enum values move between releases. Fix: resolve names through the introspection API at startup.
- **Holding SDK handles across a TDR.** Reads fail forever. Fix: on repeated failure, dispose and re-attach the source.
- **Tooltip over 127 characters.** `NotifyIcon.Text` throws. Fix: compact format and clip.
- **Polling while nobody looks.** A tray app running all day wastes power. Fix: demand-driven polling (worked example, step 3).
- **Treating D3DKMT `MemoryBandwidth` as a rate.** It's a running byte total. Fix: diff two samples and divide by elapsed time.

## FAQ

**Will reading GPU temperature upset anti-cheat?**
Not through these routes: NVML, ADLX, IGCL, D3DKMT and PDH are user-mode calls into the graphics driver and never open the game. The risk is dependencies that install a ring-0 driver; see [[Anti-Cheat Compatibility Checklist]].

**Why does my temperature differ from HWiNFO?**
Usually because HWiNFO shows several sensors (edge, hotspot, memory junction) and you show one. Label the sensor and the source on every value.

**Can I show CPU temperature too?**
Only through a source that doesn't make you ship a driver, in practice the PresentMon service's CPU metrics if the user has it installed. Otherwise leave CPU temperature out.

**Which GPU do I show on a laptop with Intel iGPU and NVIDIA dGPU?**
The one driving the monitor the game is on, matched by LUID; on most laptops the internal panel is wired to the iGPU even when the dGPU renders. Show "dGPU idle" when it's powered down. See [[HDR, Monitors and Multi-Monitor]].

**Does a display colour or overlay tool change GPU temperature or power?**
A driver colour setting (vibrance/saturation) is applied in the display hardware, so no measurable change is expected; an overlay adds a small composition cost. The per-game session log lets you show users their own data either way.

**How often should I poll?**
1 Hz for text, 2–4 Hz only while a graph is visible, and not at all when nothing is displayed or logged.

**Is LibreHardwareMonitorLib OK to bundle in a paid app?**
Its licence (MPL-2.0) allows it, but its CPU and motherboard paths load a kernel driver. For a gaming utility, use the GPU-only user-mode sources in this note instead. See [[Reference Repos - Gaming Utilities and Hardware Tools]].

**Do these APIs work in HDR or with multiple monitors?**
Yes; telemetry is per adapter, not per display, so HDR and monitor count don't matter. Two monitors on one GPU give one set of readings.

**Can I show CPU temperature without a driver?**
Only through sources that already have the access: the PresentMon service (2.6.0 adds optional CPU temperature via Intel's UCI socwatch) or a tool the user runs, like HWiNFO with shared memory. Otherwise show "not available"; don't guess from ACPI thermal zones.

**Is LibreHardwareMonitor safe now that it uses PawnIO instead of WinRing0?**
Safer, not driver-free. PawnIO is a separate kernel driver install, and how each anti-cheat treats it is unknown. Keep it opt-in and outside anti-cheat titles.

**How do I show VRAM used by the game?**
PDH `GPU Process Memory` counters per pid (dedicated usage). `QueryVideoMemoryInfo` only describes your own process.

## Unverified / changes fast
- `KMTQAITYPE_ADAPTERPERFDATA` numeric value and the exact `D3DKMT_ADAPTER_PERFDATA` layout and units (from memory of `d3dkmthk.h`). *Update 2026-11-28: layout and units now confirmed from the WDK reference (see "D3DKMT perf data: confirmed layout"); only the enum value remains unverified.*
- Vortice.DXGI member names in the worked example (`Description1`, `Luid.HighPart/LowPart`, `AdapterFlags.Software`).
- NVML DLL location cut-over, `nvmlDeviceGetTemperatureV` replacing the deprecated call, and GeForce support for memory temperature.
- NVAPI telemetry function IDs and hotspot availability (undocumented).
- ADLX `GPUPower` vs `GPUTotalBoardPower` naming across SDK versions; `IADLXGPUMetrics1` additions.
- IGCL telemetry field names; check `igcl_api.h` for your SDK.
- PresentMon API DLL name and `PM_QUERY_ELEMENT` field order per release.
- Whether LibreHardwareMonitorLib in GPU-only mode touches PawnIO at all, and how each anti-cheat treats PawnIO.
- Whether polling wakes hybrid dGPUs on current drivers.

- PresentMon 2.6.0 CPU temperature coverage (which CPUs UCI socwatch supports).
- HWiNFO shared-memory licence terms for commercial integrations.
- Localised PDH counter names on non-English Windows with `PerformanceCounter`.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — LibreHardwareMonitor (sensor coverage, and the driver caveat), FanControl's driver story, PresentMon's service API.
- [[Reference Repos - Windows Desktop Apps]] — Twinkle Tray and EarTrumpet for tray flyouts that show live values.
- [[Template - WPF Tray Utility]] — tray icon, flyout and background-worker layout the hub plugs into.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `LibraryImport`, unsafe structs and LUID handling.
- [[Performance Budgets and Measurement Recipes]] — keeping a 1 Hz poller cheap and measuring its CPU cost.
- NVML API reference: https://docs.nvidia.com/deploy/nvml-api/
- D3DKMT_ADAPTER_PERFDATA: https://learn.microsoft.com/en-us/windows-hardware/drivers/ddi/d3dkmthk/ns-d3dkmthk-_d3dkmt_adapter_perfdata
- ADLX performance monitoring: https://gpuopen.com/manuals/adlx/adlx-sdk-references/adlx-interfaces/performance-monitoring/iadlxperformancemonitoringservices

- [[Sleek Mobile App UI References]] — glanceable stat layouts for a phone companion.
- [[Mobile Companion App Selling Tied to a Desktop Licence]] — pairing and licensing a companion app.
- [[System Monitors and Hardware Tools Build Guide]] — broader system-monitor design.

## Sources
Checked 2026-11-28:
- https://learn.microsoft.com/en-us/windows-hardware/drivers/ddi/d3dkmthk/ns-d3dkmthk-_d3dkmt_adapter_perfdata — struct layout and units (Hz, 0.1 %, 0.1 °C, `PowerStateOverride`)
- https://raw.githubusercontent.com/GameTechDev/PresentMon/main/IntelPresentMon/PresentMonAPI2/PresentMonAPI.h — `PM_METRIC_GPU_*` / `PM_METRIC_CPU_*` names, `pmOpenSession`, `pmRegisterDynamicQuery`, `pmPollDynamicQuery`, `pmSetTelemetryPollingPeriod` signatures
- https://gpuopen.com/manuals/adlx/adlx-sdk-references/adlx-interfaces/performance-monitoring/iadlxperformancemonitoringservices — `GetCurrentGPUMetrics`, support interface (via search summary)
- https://gpuopen.com/manuals/adlx/programming-with-adlx/adlx-samples/cplus-samples/performance-monitoring/perfallmetrics/ — sample uses `GPUHotspotTemperature`, `IsSupportedGPUPower` (via search summary)
- https://support.microsoft.com/windows/security/threat-malware-protection/microsoft-defender-antivirus-alert-vulnerabledriver-winnt-winring0 — Defender WinRing0 detection, CVE-2020-14979
- https://www.neowin.net/news/windows-1110-is-flagging-winring0-on-your-pc-monitoring-fan-control-apps-heres-why/ — affected tools list (2025-03)
- https://www.battleye.com/support/faq/ — BattlEye blocks vulnerable kernel drivers (SpeedFan example)
From knowledge, not re-checked: NVML function names and enum values (NVIDIA NVML API reference), IGCL `ctlPowerTelemetryGet`, D3DKMT perf-data struct, PDH "GPU Engine" counter naming.

- https://www.nuget.org/packages/LibreHardwareMonitorLib — LibreHardwareMonitorLib 0.9.6 (search, 2026-12-01)
- https://github.com/irusanov/ZenTimings/discussions/90 — "WinRing0 cleanup, after move to PawnIO" (search, 2026-12-01)
- https://github.com/GameTechDev/PresentMon/releases — 2.6.0 optional CPU temperature via UCI socwatch (checked 2026-12-01)

## Related
- [[FPS Counter and Frametime Capture with PresentMon]] — the same service also gives frame times
- [[GPU Vendor Wrapper Design]] — shim conventions, `NativeWorker`, vendor routing by adapter
- [[Intel Arc Colour Control with IGCL]] — IGCL init and device enumeration
- [[Overlays, FPS Counters and Anti-Cheat Safety]] — showing telemetry in an external overlay
- [[Anti-Cheat Compatibility Checklist]] — the no-driver rule
- [[Performance Tweaks - Real vs Placebo]] — telemetry as before/after evidence
- [[Native Interop - P-Invoke, C++ and Native AOT]] — `LibraryImport`, unsafe structs
- [[GPU Driver Version Detection and Update Notifier]] — which driver each adapter runs, update notices
