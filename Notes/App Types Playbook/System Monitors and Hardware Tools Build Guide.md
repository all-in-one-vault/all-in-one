---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, hardware, sensors, monitoring, rgb]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build a Windows system monitor or hardware tool in C#: which data source for what (PDH counters, WMI, Win32 calls, DXGI, vendor GPU SDKs, LibreHardwareMonitorLib), the WinRing0 vulnerable-driver warning and the PawnIO switch, an elevated sensor service + tray UI split, safe fan curves with fail-safes, RGB via OpenRGB or Dynamic Lighting, and packaging."
use-when: ["building a CPU/GPU temperature or usage monitor", "adding sensors to a gaming utility or overlay", "building fan-curve or RGB control software", "choosing between WMI, PDH and LibreHardwareMonitor", "checking a hardware tool against the WinRing0 driver problem"]
stack: [csharp, dotnet, wpf, librehardwaremonitor, wmi, pdh, win32]
level: intermediate
---

# System Monitors and Hardware Tools Build Guide

> [!summary] TL;DR
> - **Use the least-privileged source that answers the question.** Usage (CPU %, RAM, disk, network, GPU engine %) → **PDH counters / Win32 calls**, no admin. GPU details → **vendor SDKs** (NVML, ADLX, IGCL). Temperatures, fans, voltages → **LibreHardwareMonitorLib**, which needs **admin** and a kernel driver.
> - **Never ship WinRing0.** Defender flags it as `VulnerableDriver:WinNT/Winring0` (CVE-2020-14979) on purpose. LibreHardwareMonitor moved to **PawnIO** (a separately installed, signed driver running signed modules); FanControl and OpenRGB did too. Never write your own kernel driver for a small app.
> - **Split the app:** a small **elevated sensor service** reads hardware once a second; a **normal-user tray/overlay UI** reads it over a named pipe. The UI never runs as admin.
> - **Fan curves:** interpolate, add **hysteresis**, enforce a **minimum speed**, and **hand control back to BIOS/auto** on exit, crash, sensor loss or sleep. A bad fan tool can cook hardware.
> - **RGB:** use the **OpenRGB SDK** (TCP 6742) or Windows **Dynamic Lighting** (`LampArray`), not vendor-reversed SMBus pokes.

## Use this note when
- You're building a hardware monitor, a sensor panel for a gaming app, a fan controller, an RGB tool, or a "PC health" utility.
- Wrong note? Hotkeys, audio and RGB basics: [[Hotkeys, Audio, Input and RGB]]. FPS/frametime: [[FPS Counter and Frametime Capture with PresentMon]]. GPU vendor wrappers: [[GPU Vendor Wrapper Design]]. Overlay windows: [[Overlays, Widgets and Desktop Skins Build Guide]]. Running as a service: [[Windows Services Build Guide]].

Part of [[App Types Playbook MOC]].

---

## Data sources: which one for what

| Data | Best source | Admin? | Notes |
|---|---|---|---|
| CPU % total and per core | PDH `\Processor Information(_Total)\% Processor Utility` or `GetSystemTimes` | No | `% Processor Utility` matches Task Manager on modern Windows; `% Processor Time` reads lower on boosting CPUs |
| RAM used/free | `GlobalMemoryStatusEx` | No | Fast, no counters |
| Disk throughput, queue | PDH `\PhysicalDisk(*)\Disk Read Bytes/sec` | No | |
| Network | PDH `\Network Interface(*)\Bytes Total/sec` or `NetworkInterface.GetIPStatistics()` | No | |
| GPU engine % (any vendor) | PDH `\GPU Engine(*)\Utilization Percentage` (sum by `engtype_3D`) | No | Same source as Task Manager's GPU tab |
| GPU VRAM used | DXGI `IDXGIAdapter3::QueryVideoMemoryInfo` or PDH `\GPU Adapter Memory(*)\Dedicated Usage` | No | |
| GPU temp, clocks, power | **NVML** (NVIDIA), **ADLX** (AMD), **IGCL** (Intel) ([[Intel Arc Colour Control with IGCL]]) | No (mostly) | Vendor DLL ships with the driver |
| CPU temp, fan RPM, voltages, motherboard sensors | **LibreHardwareMonitorLib** | **Yes** + driver | Reads Super I/O chips, MSRs, SMBus |
| Disk health (SMART) | `Get-StorageReliabilityCounter` / WMI `MSFT_StorageReliabilityCounter` | Yes | NVMe wear, temperature, errors |
| Battery | `Windows.Devices.Power.Battery` or WMI `Win32_Battery` | No | |
| Static info (model, BIOS, RAM sticks) | WMI `Win32_Processor`, `Win32_BIOS`, `Win32_PhysicalMemory` | No | Slow (100 ms+); query once and cache |
| "Thermal zone" temp | WMI `MSAcpi_ThermalZoneTemperature` | Yes | Often wrong or a fixed value. Don't trust it as CPU temp |
| FPS / frametimes | PresentMon (ETW) | Depends | See [[FPS Counter and Frametime Capture with PresentMon]] |

Rule: **WMI for static info, PDH or Win32 for live numbers, LHM only for what nothing else gives you.** WMI polled every second is slow and can spike `WmiPrvSE.exe` CPU.

---

## The WinRing0 warning (read this before using any hardware library)

- **WinRing0** is an old open kernel driver that lets any user-mode program read/write physical memory, MSRs and I/O ports. It's tracked as **CVE-2020-14979** and has been used by attackers. Since 2025-03 Microsoft Defender detects it as **`VulnerableDriver:WinNT/Winring0`** and quarantines it. Microsoft says the detection is **valid**, not a false positive ([[Antivirus False Positives]]).
- It shipped inside many tools (older LibreHardwareMonitor/OpenHardwareMonitor, FanControl, OpenRGB, OmenMon, RGB suites).
- **LibreHardwareMonitor switched to PawnIO** (PR "Swap WinRing0 to PawnIO" by namazso, the PawnIO author). PawnIO runs small **signed modules** that expose narrow IOCTLs instead of raw hardware access. It is **installed separately** (LHM 0.9.6 ships a new installer and PawnIO modules 2.2). Some hardware IDs lost sensors in the transition, so expect gaps on some boards.
- **Your rules:**
  - Don't bundle WinRing0, InpOut32, RwDrv or any other driver on Microsoft's vulnerable-driver blocklist.
  - Don't tell users to disable **Memory Integrity (HVCI)** or the vulnerable-driver blocklist to make your tool work.
  - Use a current LibreHardwareMonitorLib build and let users install **PawnIO** from its official source with a clear prompt, or ship without low-level sensors.
  - Don't write your own kernel driver: it needs EV signing + Microsoft attestation, and one bug is a security hole on every user's PC.
  - Detect "no driver" and degrade gracefully: show usage numbers (PDH) and hide temperature tiles with a "Install PawnIO for temperatures" link.

---

## Architecture: elevated sensor service + user UI

Not run — check before use.
```text
SensorDeck/
  src/SensorDeck.Core/        # models: SensorReading(Id, Name, Type, Value, Unit, Utc), FanCurve, ring buffer
  src/SensorDeck.Sources/     # PdhSource, Win32Source, LhmSource (only this one needs admin), NvmlSource
  src/SensorDeck.Service/     # Worker Service, runs elevated (LocalSystem or admin), publishes over a named pipe
  src/SensorDeck.App/         # WPF tray + dashboard + overlay, normal user, reads the pipe
  tests/                      # curve maths, ring buffer, pipe protocol
```
- **Service** samples every 1000 ms (500 ms minimum for "fast" mode), keeps a 10-minute ring buffer, and serves `GET current`, `GET history`, `SET fanCurve` over a pipe with an ACL that lets the interactive user read and only admins write curves ([[IPC and Background Workers]], [[Windows Services Build Guide]]).
- **No-admin mode:** if the service isn't installed, the app runs PDH/Win32/vendor sources in-process and hides LHM-only sensors.
- **Overlay:** a separate click-through window outside games, never injected ([[Overlays, FPS Counters and Anti-Cheat Safety]]).

---

## Minimal working example 1: no-admin live usage (PDH + Win32)

Not run — check before use.
```csharp
// dotnet add package System.Diagnostics.PerformanceCounter
using System.Diagnostics;
using System.Runtime.InteropServices;

static class LiveUsage
{
    [StructLayout(LayoutKind.Sequential)]
    struct MEMORYSTATUSEX
    {
        public uint dwLength, dwMemoryLoad;
        public ulong ullTotalPhys, ullAvailPhys, ullTotalPageFile, ullAvailPageFile,
                     ullTotalVirtual, ullAvailVirtual, ullAvailExtendedVirtual;
    }
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool GlobalMemoryStatusEx(ref MEMORYSTATUSEX m);

    public static async Task RunAsync(CancellationToken ct)
    {
        using var cpu = new PerformanceCounter("Processor Information", "% Processor Utility", "_Total");
        var gpuCategory = new PerformanceCounterCategory("GPU Engine");
        cpu.NextValue(); // first read is always 0

        while (!ct.IsCancellationRequested)
        {
            await Task.Delay(1000, ct);

            var mem = new MEMORYSTATUSEX { dwLength = (uint)Marshal.SizeOf<MEMORYSTATUSEX>() };
            GlobalMemoryStatusEx(ref mem);

            // GPU 3D %: sum all engtype_3D instances (instances come and go with processes)
            float gpu3d = 0;
            foreach (var name in gpuCategory.GetInstanceNames().Where(n => n.EndsWith("engtype_3D")))
            {
                using var c = new PerformanceCounter("GPU Engine", "Utilization Percentage", name, readOnly: true);
                c.NextValue();
                gpu3d += c.NextValue(); // simplified; cache counters per instance in real code
            }

            Console.WriteLine($"CPU {Math.Min(cpu.NextValue(), 100):F0}%  " +
                              $"RAM {mem.dwMemoryLoad}% of {mem.ullTotalPhys / 1_073_741_824.0:F1} GB  " +
                              $"GPU3D {Math.Min(gpu3d, 100):F0}%");
        }
    }
}
```
Creating counters per tick is slow; in real code cache them in a dictionary and refresh the instance list every 5–10 seconds.

## Minimal working example 2: temperatures and fans with LibreHardwareMonitorLib (admin)

Not run — check before use.
```csharp
// dotnet add package LibreHardwareMonitorLib   (MPL-2.0; needs admin + PawnIO for low-level sensors)
using LibreHardwareMonitor.Hardware;

sealed class UpdateVisitor : IVisitor
{
    public void VisitComputer(IComputer computer) => computer.Traverse(this);
    public void VisitHardware(IHardware hardware)
    {
        hardware.Update();
        foreach (var sub in hardware.SubHardware) sub.Accept(this);
    }
    public void VisitSensor(ISensor sensor) { }
    public void VisitParameter(IParameter parameter) { }
}

static class LhmReader
{
    public static void Main()
    {
        var computer = new Computer
        {
            IsCpuEnabled = true, IsGpuEnabled = true, IsMotherboardEnabled = true,
            IsStorageEnabled = true, IsMemoryEnabled = true, IsControllerEnabled = true,
        };
        computer.Open();
        try
        {
            for (int i = 0; i < 5; i++)
            {
                computer.Accept(new UpdateVisitor());
                foreach (var hw in computer.Hardware)
                foreach (var s in hw.Sensors.Concat(hw.SubHardware.SelectMany(x => x.Sensors)))
                {
                    if (s.SensorType is SensorType.Temperature or SensorType.Fan or SensorType.Control && s.Value is not null)
                        Console.WriteLine($"{hw.Name,-30} {s.Name,-24} {s.SensorType,-12} {s.Value:F1}");
                }
                Console.WriteLine(new string('-', 70));
                Thread.Sleep(1000);
            }
        }
        finally { computer.Close(); }   // releases the driver; always close
    }
}
```
Sensor names differ per board and chip; let users **pick and rename** sensors instead of hardcoding "CPU Package". Use `s.Identifier.ToString()` as the stable ID in settings.

## Minimal working example 3: a safe fan curve with hysteresis and fail-safe

Not run — check before use.
```csharp
using LibreHardwareMonitor.Hardware;

public sealed record CurvePoint(float TempC, float Percent);

public sealed class FanCurveController : IDisposable
{
    private readonly ISensor _temp;
    private readonly ISensor _control;           // SensorType.Control with a non-null .Control
    private readonly CurvePoint[] _points;       // sorted by TempC
    private readonly float _minPercent, _hysteresisC;
    private float _lastTemp = float.NaN, _lastOut = 100;

    public FanCurveController(ISensor temp, ISensor control, IEnumerable<CurvePoint> points,
                              float minPercent = 30, float hysteresisC = 3)
    {
        if (control.Control is null) throw new ArgumentException("Sensor is not controllable.");
        _temp = temp; _control = control;
        _points = points.OrderBy(p => p.TempC).ToArray();
        _minPercent = minPercent; _hysteresisC = hysteresisC;
    }

    public void Tick()
    {
        var t = _temp.Value;
        if (t is null || float.IsNaN(t.Value) || t.Value <= 0 || t.Value > 110)
        {
            FailSafe(); // sensor lost or nonsense -> full speed, then let BIOS take over
            return;
        }
        // Hysteresis: only ramp DOWN when temp has dropped by more than the band
        if (!float.IsNaN(_lastTemp) && t.Value < _lastTemp && _lastTemp - t.Value < _hysteresisC) return;
        _lastTemp = t.Value;

        var target = Math.Clamp(Interpolate(t.Value), _minPercent, 100);
        if (Math.Abs(target - _lastOut) < 1) return;
        _control.Control!.SetSoftware(target);
        _lastOut = target;
    }

    private float Interpolate(float x)
    {
        if (x <= _points[0].TempC) return _points[0].Percent;
        for (int i = 1; i < _points.Length; i++)
            if (x <= _points[i].TempC)
            {
                var (a, b) = (_points[i - 1], _points[i]);
                return a.Percent + (b.Percent - a.Percent) * (x - a.TempC) / (b.TempC - a.TempC);
            }
        return _points[^1].Percent;
    }

    private void FailSafe() { _control.Control!.SetSoftware(100); _lastOut = 100; }

    public void Dispose() => _control.Control?.SetDefault(); // hand control back to BIOS/auto
}
```
Wire `Dispose` to service stop, `AppDomain.ProcessExit`, `SystemEvents.PowerModeChanged` (suspend) and unhandled exceptions. Test that killing the process leaves fans on **BIOS control**, not frozen at the last value (some chips keep the last software value — test on real boards).

## RGB

| Route | Use when | Notes |
|---|---|---|
| **OpenRGB SDK server** (TCP `6742`) | Users already run OpenRGB | Your app is a client; OpenRGB handles drivers (now PawnIO on Windows). Client libraries exist for C# (`OpenRGB.NET`, **unverified** name) |
| **Windows Dynamic Lighting** (`Windows.Devices.Lights.LampArray`) | HID LampArray devices on Windows 11 | No drivers; only works with supporting devices; ambient vs foreground app rules |
| Vendor SDKs (iCUE, Chroma, Aura, Mystic Light) | One brand, deep features | Each has its own licence and terms |
| Raw SMBus/USB pokes | Never in a product | Can brick RAM RGB controllers; needs low-level drivers |

See [[Hotkeys, Audio, Input and RGB]] for code.

---

## Permissions, signing, packaging
- **Admin is needed only for the sensor service.** Install it with an MSI/installer that runs elevated once; the UI stays per-user. Don't add `requireAdministrator` to the UI manifest.
- **Sign everything** ([[Code Signing and SmartScreen]]). Unsigned hardware tools that load drivers are treated as malware.
- **PawnIO:** link users to its official installer, check for it at startup, explain why it's needed. Don't silently install drivers.
- **Licences:** LibreHardwareMonitorLib is **MPL-2.0** (file-level copyleft: changes to its files must be shared; your app can stay closed). NVML/ADLX/IGCL have vendor licences — read them ([[Open Source, Closed Source and Licences]]).
- **Updates:** sensor support improves with new LHM builds; update the library each release and note it in the changelog ([[Auto-Update Options]]).

## Feature ideas for this type
1. **Sensor picker with rename and pin** — choose any sensor for tray icon text (HWiNFO's tray icons).
2. **Per-game sensor overlay profiles** (MSI Afterburner/RTSS style, outside the game window).
3. **Thermal history graph** with "what was hot when it crashed" export (HWiNFO logging).
4. **Fan curve editor** with draggable points, mix of sources (max of CPU/GPU), and a "test curve" button (FanControl by Rem0o).
5. **Health score**: SMART wear, battery capacity vs design, RAM errors from Windows logs (CrystalDiskInfo, BatteryInfoView).
6. **Alert rules**: "GPU over 85 °C for 30 s → toast + Discord webhook" (Open Hardware Monitor alerts).
7. **Stream Deck tiles** showing live temps ([[Stream Deck and OBS Plugins Build Guide]]).
8. **Phone dashboard** over LAN ([[Mobile Companion Apps Build Guide]]).
9. **Benchmark-run recorder**: start/stop logging with a hotkey, summary of averages and 1% lows (CapFrameX).
10. **"Driver-free mode"** that clearly shows which numbers need PawnIO — trust as a feature.

## Good existing examples to study
- **LibreHardwareMonitor** (source and sensor coverage), **FanControl** (curve UX, plugin system), **HWiNFO** (sensor depth, logging), **OpenRGB** (SDK protocol), **MSI Afterburner + RTSS** (overlay UX), **CrystalDiskInfo** (SMART presentation). See [[Peripheral and Hardware Suite Teardowns]].

## Worked example
**Build a small real one end to end: "TempTray", a tray icon that shows your NVIDIA GPU temperature as a number, with a hot-for-30-seconds alert.** No admin and no driver install: NVML (`nvml.dll`) ships with the NVIDIA driver. On other GPUs it falls back to GPU 3D % from PDH so the icon still means something.

1. `dotnet new winforms -n TempTray` (WinForms is the lightest host for a tray-only app).
2. P/Invoke four NVML functions; load lazily and catch `DllNotFoundException` for non-NVIDIA PCs.
3. Every 2 seconds, read the temperature, draw it onto a 16×16 bitmap, swap the tray icon, destroy the old handle.
4. Alert rule: over 85 °C for 30 seconds → balloon tip, once, until it drops below 80 °C (hysteresis).
5. Tray menu: threshold presets (80/85/90), Start with Windows (HKCU Run key), Exit.
6. Test: run a GPU stress test; unplug nothing; check the icon at 100%, 150% and 200% scaling (draw at `SystemInformation.SmallIconSize`).

Not run — check before use.
```csharp
// Nvml.cs - minimal NVML interop (C API from the NVIDIA driver)
using System.Runtime.InteropServices;

static partial class Nvml
{
    const string Dll = "nvml.dll";   // in C:\Windows\System32 on current drivers
    [LibraryImport(Dll, EntryPoint = "nvmlInit_v2")] private static partial int Init();
    [LibraryImport(Dll, EntryPoint = "nvmlShutdown")] private static partial int Shutdown();
    [LibraryImport(Dll, EntryPoint = "nvmlDeviceGetHandleByIndex_v2")] private static partial int GetHandle(uint index, out IntPtr device);
    [LibraryImport(Dll, EntryPoint = "nvmlDeviceGetTemperature")] private static partial int GetTemp(IntPtr device, int sensor, out uint tempC);
    const int NVML_SUCCESS = 0, NVML_TEMPERATURE_GPU = 0;

    static IntPtr _dev;
    public static bool Available { get; private set; }

    public static bool TryStart()
    {
        try { Available = Init() == NVML_SUCCESS && GetHandle(0, out _dev) == NVML_SUCCESS; }
        catch (DllNotFoundException) { Available = false; }     // not an NVIDIA system
        catch (EntryPointNotFoundException) { Available = false; }
        return Available;
    }

    public static uint? ReadTemp() => Available && GetTemp(_dev, NVML_TEMPERATURE_GPU, out var t) == NVML_SUCCESS ? t : null;
    public static void Stop() { if (Available) Shutdown(); Available = false; }
}
```

Not run — check before use.
```csharp
// Program.cs
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Text;
using System.Runtime.InteropServices;

ApplicationConfiguration.Initialize();
using var app = new TempTrayContext();
Application.Run(app);

sealed class TempTrayContext : ApplicationContext
{
    [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr h);
    readonly NotifyIcon _tray = new() { Visible = true, Text = "TempTray" };
    readonly System.Windows.Forms.Timer _timer = new() { Interval = 2000 };
    readonly PerformanceCounterCategory _gpuCat = new("GPU Engine");
    IntPtr _lastIcon;
    int _threshold = 85;
    DateTime? _hotSince;
    bool _alerted;

    public TempTrayContext()
    {
        Nvml.TryStart();
        var menu = new ContextMenuStrip();
        foreach (var t in new[] { 80, 85, 90 })
            menu.Items.Add($"Alert at {t} °C", null, (_, _) => { _threshold = t; _alerted = false; });
        menu.Items.Add("Exit", null, (_, _) => ExitThread());
        _tray.ContextMenuStrip = menu;
        _timer.Tick += (_, _) => Tick();
        _timer.Start();
        Tick();
    }

    void Tick()
    {
        var temp = Nvml.ReadTemp();
        string label = temp is { } t ? t.ToString() : $"{GpuBusyPercent():0}";
        _tray.Text = temp is { } tt ? $"GPU {tt} °C" : $"GPU busy {label}% (temperature needs an NVIDIA GPU)";
        SetIcon(label, temp is { } hot && hot >= _threshold ? Color.OrangeRed : Color.White);
        CheckAlert(temp);
    }

    void CheckAlert(uint? temp)
    {
        if (temp is null) return;
        if (temp >= _threshold) _hotSince ??= DateTime.UtcNow; else if (temp < _threshold - 5) { _hotSince = null; _alerted = false; }
        if (!_alerted && _hotSince is { } since && DateTime.UtcNow - since > TimeSpan.FromSeconds(30))
        {
            _tray.ShowBalloonTip(5000, "GPU running hot", $"{temp} °C for over 30 seconds.", ToolTipIcon.Warning);
            _alerted = true;
        }
    }

    float GpuBusyPercent()
    {
        float sum = 0;
        foreach (var n in _gpuCat.GetInstanceNames().Where(n => n.EndsWith("engtype_3D")))
            using (var c = new PerformanceCounter("GPU Engine", "Utilization Percentage", n, readOnly: true)) sum += c.NextValue();
        return Math.Min(sum, 99);   // first NextValue is 0; fine for a 2 s icon, cache counters in real code
    }

    void SetIcon(string text, Color colour)
    {
        var size = SystemInformation.SmallIconSize;            // 16 at 100%, 24 at 150%, 32 at 200%
        using var bmp = new Bitmap(size.Width, size.Height);
        using (var g = Graphics.FromImage(bmp))
        using (var font = new Font("Segoe UI", size.Height * (text.Length > 2 ? 0.45f : 0.6f), FontStyle.Bold, GraphicsUnit.Pixel))
        using (var brush = new SolidBrush(colour))
        {
            g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
            var sz = g.MeasureString(text, font);
            g.DrawString(text, font, brush, (size.Width - sz.Width) / 2, (size.Height - sz.Height) / 2);
        }
        var h = bmp.GetHicon();
        _tray.Icon = Icon.FromHandle(h);
        if (_lastIcon != IntPtr.Zero) DestroyIcon(_lastIcon);  // GetHicon leaks a GDI handle otherwise
        _lastIcon = h;
    }

    protected override void ExitThreadCore()
    {
        _timer.Stop(); _tray.Visible = false; Nvml.Stop();
        if (_lastIcon != IntPtr.Zero) DestroyIcon(_lastIcon);
        base.ExitThreadCore();
    }
}
```
White text (`#FFFFFF`) disappears on a light taskbar; read `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize\SystemUsesLightTheme` and switch to black when it is 1. AMD and Intel temperatures need ADLX or IGCL ([[GPU Vendor Wrapper Design]]); CPU temperature needs LibreHardwareMonitorLib with admin, which is where the service split above comes in.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Overhead | The monitor itself under 1% CPU at a 1 s sample rate and under ~80 MB RAM; sensor polling never stalls the UI thread; "observer effect" measured and stated |
| Accuracy | CPU % matches Task Manager within ~2 points over a 10 s average; temperatures labelled with the sensor source (Tctl/Tdie, Package, Hotspot); units always shown |
| History | Last 1 h at 1 s resolution in memory, longer history downsampled (min/avg/max per minute) on disk; graphs scale sensibly and show min/max markers |
| Naming | Human names ("GPU hotspot") with the raw sensor name on hover; stable IDs so user layouts survive driver updates |
| Alerts | Threshold + duration + hysteresis ("GPU over 85 °C for 30 s"), cooldowns, quiet hours; toast and optional sound |
| Export | CSV logging with ISO 8601 timestamps and one column per sensor; copy-to-clipboard summary for support threads |
| Safety | Read-only by default; anything that writes (fans, power limits, RGB) is opt-in, reversible and fails safe |
| Privacy | No telemetry of hardware IDs or serial numbers without consent |
| Layout | Customisable dashboard (drag sensors to tiles), compact tray tooltip, optional overlay ([[Overlays, Widgets and Desktop Skins Build Guide]]) |

## What the best monitoring tools do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Every sensor, with min/max/average columns | HWiNFO, HWMonitor | Enthusiasts want completeness and extremes |
| In-game OSD with frametimes | MSI Afterburner + RTSS, NVIDIA app | Gamers judge hardware in-game, not in a window |
| Fan curves on any sensor, with mixing | FanControl | Flexible rules beat vendor tools |
| Beautiful compact menu-bar stats | Stats, iStat Menus (macOS) | Ambient info, always one glance away |
| Terminal dashboards | btop, htop, bottom | Developers and server users live in terminals |
| Long-term history and anomaly charts | Netdata, Grafana + node exporter | History answers "when did it start?" |
| Per-process breakdown (CPU, GPU, disk, network) | Task Manager, Process Explorer, Resource Monitor | "What is using it?" is the real question |
| Shareable reports | HWiNFO summary, CPU-Z validation | Support forums run on screenshots and reports |
| Logging for benchmarks | CapFrameX, HWiNFO CSV | Reviewers and tuners need clean logs |

## History ring buffer with downsampling
Not run — check before use.
```csharp
public sealed class SensorHistory
{
    readonly float[] _buf; int _head, _count;
    public SensorHistory(int capacity = 3600) => _buf = new float[capacity];   // 1 h at 1 Hz

    public void Add(float v) { _buf[_head] = v; _head = (_head + 1) % _buf.Length; if (_count < _buf.Length) _count++; }

    public IEnumerable<float> Recent(int n)
    {
        n = Math.Min(n, _count);
        for (int i = n; i > 0; i--) yield return _buf[(_head - i + _buf.Length) % _buf.Length];
    }

    // Min/avg/max per bucket for graphs wider or narrower than the data
    public (float Min, float Avg, float Max)[] Downsample(int points, int window)
    {
        var data = Recent(window).ToArray();
        if (data.Length == 0) return [];
        int per = Math.Max(1, data.Length / points);
        var result = new List<(float, float, float)>();
        for (int i = 0; i < data.Length; i += per)
        {
            var slice = data.AsSpan(i, Math.Min(per, data.Length - i));
            float min = float.MaxValue, max = float.MinValue, sum = 0;
            foreach (var x in slice) { min = Math.Min(min, x); max = Math.Max(max, x); sum += x; }
            result.Add((min, sum / slice.Length, max));
        }
        return result.ToArray();
    }
}
```
Draw the min–max band as a light area and the average as a line: spikes stay visible after downsampling, which a plain average hides.

## Alerts with duration and hysteresis
Not run — check before use.
```csharp
public sealed class ThresholdAlert(string name, float on, float off, TimeSpan holdFor, TimeSpan cooldown)
{
    DateTime? _aboveSince; DateTime _lastFired = DateTime.MinValue; bool _active;
    public event Action<string, float>? Fired;
    public event Action<string, float>? Cleared;

    public void Update(float value, DateTime now)
    {
        if (!_active)
        {
            if (value >= on) { _aboveSince ??= now; if (now - _aboveSince >= holdFor && now - _lastFired >= cooldown) { _active = true; _lastFired = now; Fired?.Invoke(name, value); } }
            else _aboveSince = null;
        }
        else if (value <= off) { _active = false; _aboveSince = null; Cleared?.Invoke(name, value); }   // off < on = hysteresis
    }
}
// new ThresholdAlert("GPU hotspot", on: 95, off: 88, holdFor: TimeSpan.FromSeconds(30), cooldown: TimeSpan.FromMinutes(10))
```

## Disk health and battery without third-party drivers
Not run — check before use.
```powershell
# Disk reliability counters (Storage module; usually needs admin for full data)
Get-PhysicalDisk | ForEach-Object {
  $r = $_ | Get-StorageReliabilityCounter
  [pscustomobject]@{ Disk = $_.FriendlyName; Health = $_.HealthStatus; Wear = $r.Wear; TempC = $r.Temperature;
                     ReadErrors = $r.ReadErrorsUncorrected; PowerOnHours = $r.PowerOnHours }
}
# Battery: design vs full-charge capacity
powercfg /batteryreport /output "$env:TEMP\battery.html"
Get-CimInstance -Namespace root\wmi -ClassName BatteryFullChargedCapacity, BatteryStaticData -ErrorAction SilentlyContinue
```
From C#, the same data comes from `MSFT_PhysicalDisk` / `MSFT_StorageReliabilityCounter` in `root\Microsoft\Windows\Storage` via `System.Management` (class names from memory, **unverified**). Present wear as "about X% life used" with the raw value available, and never claim a precise remaining lifetime.

## Second worked example: cross-platform terminal monitor in Rust (TUI)
A different kind of project: a `btop`-style terminal dashboard for developers and servers, one binary for Windows, macOS and Linux, no admin, no drivers. Uses `sysinfo` for data and `ratatui` for the UI.

Not run — check before use.
```rust
// Cargo.toml: sysinfo = "0.3x", ratatui = "0.29", crossterm = "0.28"   (versions from memory; use cargo add)
use std::{collections::VecDeque, io, time::{Duration, Instant}};
use crossterm::{event::{self, Event, KeyCode}, execute, terminal::{disable_raw_mode, enable_raw_mode, EnterAlternateScreen, LeaveAlternateScreen}};
use ratatui::{prelude::*, widgets::*};
use sysinfo::{System, ProcessesToUpdate};

fn main() -> io::Result<()> {
    enable_raw_mode()?;
    execute!(io::stdout(), EnterAlternateScreen)?;
    let mut term = Terminal::new(CrosstermBackend::new(io::stdout()))?;
    let res = run(&mut term);
    disable_raw_mode()?;                                   // always restore the terminal, even on error
    execute!(io::stdout(), LeaveAlternateScreen)?;
    res
}

fn run(term: &mut Terminal<CrosstermBackend<io::Stdout>>) -> io::Result<()> {
    let mut sys = System::new_all();
    let mut cpu_hist: VecDeque<u64> = VecDeque::with_capacity(120);
    let tick = Duration::from_millis(1000);
    let mut last = Instant::now() - tick;
    loop {
        if last.elapsed() >= tick {
            sys.refresh_cpu_usage();
            sys.refresh_memory();
            sys.refresh_processes(ProcessesToUpdate::All, true);
            if cpu_hist.len() == 120 { cpu_hist.pop_front(); }
            cpu_hist.push_back(sys.global_cpu_usage() as u64);
            last = Instant::now();
        }
        term.draw(|f| {
            let rows = Layout::vertical([Constraint::Length(7), Constraint::Length(3), Constraint::Min(5)]).split(f.area());
            let data: Vec<u64> = cpu_hist.iter().copied().collect();
            f.render_widget(Sparkline::default().block(Block::bordered().title(format!(" CPU {:.0}% ", sys.global_cpu_usage())))
                .data(&data).max(100).style(Style::new().fg(Color::Cyan)), rows[0]);
            let used = sys.used_memory() as f64 / sys.total_memory().max(1) as f64;
            f.render_widget(Gauge::default().block(Block::bordered().title(" Memory "))
                .ratio(used.clamp(0.0, 1.0))
                .label(format!("{:.1} / {:.1} GiB", sys.used_memory() as f64 / 1_073_741_824.0, sys.total_memory() as f64 / 1_073_741_824.0)), rows[1]);
            let mut procs: Vec<_> = sys.processes().values().collect();
            procs.sort_by(|a, b| b.cpu_usage().total_cmp(&a.cpu_usage()));
            let items: Vec<Row> = procs.iter().take(rows[2].height as usize).map(|p| Row::new(vec![
                p.pid().to_string(), p.name().to_string_lossy().into_owned(), format!("{:.1}", p.cpu_usage()), format!("{} MiB", p.memory() / 1_048_576),
            ])).collect();
            f.render_widget(Table::new(items, [Constraint::Length(8), Constraint::Min(20), Constraint::Length(7), Constraint::Length(10)])
                .header(Row::new(vec!["PID", "Name", "CPU%", "Mem"]).style(Style::new().bold()))
                .block(Block::bordered().title(" Processes (q to quit) ")), rows[2]);
        })?;
        if event::poll(Duration::from_millis(200))? {
            if let Event::Key(k) = event::read()? { if k.code == KeyCode::Char('q') || k.code == KeyCode::Esc { return Ok(()); } }
        }
    }
}
```
API names (`global_cpu_usage`, `ProcessesToUpdate`, `f.area()`) change between `sysinfo`/`ratatui` releases (**unverified** for current versions; let the compiler guide you). Per-process CPU above 100% on multi-core systems is normal in `sysinfo` (sum of cores); divide by core count if you want Task Manager-style numbers. Ship with cargo-dist, Homebrew and winget ([[CLI Tools Build Guide]]).

## Common AI mistakes on system monitors
1. **Reading temperatures from WMI `MSAcpi_ThermalZoneTemperature`** and presenting it as CPU temperature (it is an ACPI zone, often static or wrong).
2. **Bundling WinRing0** or another vulnerable driver.
3. **Running the whole UI elevated** for one sensor.
4. **First-sample CPU % of 0 or 100** because PDH/`sysinfo` need two samples; discard the first.
5. **Sampling at 100 ms** and causing the load you are measuring.
6. **Fan control without a fail-safe** on crash, sleep or sensor loss.
7. **Comparing GPU "usage" from different engines** (3D vs video encode) as one number.
8. **Unstable sensor IDs** (index-based), breaking saved layouts after driver updates.
9. **No units or wrong units** (MB vs MiB, °C vs °F not configurable).
10. **Treating SMART wear as an exact lifetime prediction.**

---

## Pitfalls
- **Shipping WinRing0** (directly or via an old LHM/OHM DLL) → Defender quarantines your app and you get "virus" reviews. Update to a PawnIO-based LHM build.
- **Polling WMI every second** → high CPU in `WmiPrvSE.exe`. Use PDH/Win32 for live data.
- **Trusting `MSAcpi_ThermalZoneTemperature`** as CPU temp → wrong numbers. Use LHM or vendor SDKs.
- **Running the whole UI as admin** → UAC prompt at every login, no drag-drop from Explorer, bigger attack surface. Split service and UI.
- **Fan curve without fail-safe** → fans stuck low after a crash. Always `SetDefault()` on exit and test kill -9 behaviour.
- **Hardcoded sensor names** → breaks on other boards. Use identifiers and let users choose.
- **Sampling too fast** → the monitor becomes the load. 1 s is plenty; 250 ms only for short benchmark captures.
- **Reading GPU via injected overlays** → anti-cheat risk. Stay out-of-process.
- **Assuming PawnIO covers every board** → some sensors vanished in the switch; show "not available" rather than 0.
- **ACPI thermal zone** values are not CPU temperatures; label sources honestly.
- **Two-sample counters** (CPU %, disk rates) report nonsense on the first read.
- **Downsampling with averages only** hides spikes; keep min/max per bucket.
- **TUI apps that crash without restoring the terminal** leave users with a broken shell; restore in all paths.

## Checklist
- [ ] No WinRing0 or blocklisted driver anywhere in the install
- [ ] Works without admin (reduced sensors); admin only in the sensor service
- [ ] PawnIO detection with a clear, optional install prompt
- [ ] Fan control returns to BIOS on exit, crash, suspend and sensor loss; tested on real hardware
- [ ] Minimum fan percentage enforced; curve validated (monotonic, 0–100)
- [ ] Sampling ≤ 1 Hz by default; WMI only for static info
- [ ] Signed binaries; licences (MPL-2.0 for LHM) credited
- [ ] Pipe ACL: users read, admins write
- [ ] Monitor overhead measured and under 1% CPU
- [ ] History ring buffer with min/avg/max downsampling
- [ ] Alerts with duration, hysteresis and cooldown
- [ ] CSV logging with ISO timestamps; stable sensor IDs

## Quick reference
| Thing | Value |
|---|---|
| CPU % like Task Manager | `\Processor Information(_Total)\% Processor Utility` |
| GPU 3D % | sum `\GPU Engine(*engtype_3D)\Utilization Percentage` |
| RAM | `GlobalMemoryStatusEx` |
| LHM package | `LibreHardwareMonitorLib` (net8.0 target added in 0.9.4) |
| LHM controllable fan | `SensorType.Control`, `sensor.Control.SetSoftware(%)`, `SetDefault()` |
| Defender name | `VulnerableDriver:WinNT/Winring0` |
| OpenRGB SDK port | `6742` |
| SMART in PowerShell | `Get-PhysicalDisk \| Get-StorageReliabilityCounter` |

## FAQ
**Can I read CPU temperature without admin?**
Not reliably. CPU package temperature comes from MSRs or Super I/O chips, which need a kernel driver (LibreHardwareMonitorLib + PawnIO) and admin. GPU temperature via NVML/ADLX usually works without admin.

**Is it safe to bundle LibreHardwareMonitorLib?**
Yes in a current PawnIO-based build. Old builds that embed WinRing0 get quarantined by Defender, and users will call your app a virus.

**What licence is LibreHardwareMonitorLib?**
MPL-2.0: you can ship a closed-source app; changes to LHM's own files must be shared.

**How often should I sample?**
Once per second by default, 2 seconds for a tray icon, 250 ms only for short benchmark captures. Faster sampling makes the monitor itself the load.

**Will my overlay or monitor trigger anti-cheat?**
Reading sensors out-of-process and drawing a separate window is the safe pattern. Injected overlays (RTSS-style hooks) are what anti-cheat watches.

**Can I control fans safely?**
Only with a fail-safe curve: minimum speed, hysteresis, full speed on sensor loss, and `SetDefault()` on exit, crash and suspend. Test killing the process on real hardware.

**How do I sell a hardware monitor?**
Free core monitoring wins users; charge for logging, alert rules, overlay profiles, Stream Deck tiles and phone dashboards ([[Free vs Pro Feature Splits]]).

**Where do RGB tools fit?**
Use the OpenRGB SDK or Windows Dynamic Lighting; never poke SMBus directly in a product.
**Can I read CPU temperature without admin?**
Not reliably on Windows: accurate package/core temperatures need model-specific registers, which need a driver (LibreHardwareMonitor + PawnIO, admin). Without admin, show usage, clocks where available, and GPU temperature from vendor SDKs (NVML works without admin, from memory).

**How do I show per-process GPU usage?**
The `GPU Engine` PDH counters include per-process instances (`pid_1234_..._engtype_3D`); sum per PID and engine type. This is what Task Manager uses.

**Terminal or GUI?**
Terminal for developers and servers (one binary, SSH-friendly); GUI/tray/overlay for gamers and enthusiasts. A shared core library can feed both.

---

## Unverified / changes fast
- Exact LHM version where WinRing0 was removed (PR 1857 is the swap; 0.9.6 is the latest seen, dated 14 Feb with year not shown); PawnIO licence and installer source; which boards lost sensors.
- Whether some Super I/O chips keep the last software fan value after process exit (test per board).
- OpenRGB .NET client package name; Dynamic Lighting ambient-control rules on current Windows 11 builds.
- `% Processor Utility` behaviour on every CPU vendor.
- `sysinfo` and `ratatui` API names in current releases; NVML no-admin behaviour on all drivers.
- Storage reliability counter class names and admin requirements.

## Real-world references
- [[Template - WPF Tray Utility]] — the starter for a tray-based monitor UI.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — LibreHardwareMonitor, FanControl and OpenRGB to study.
- [[Peripheral and Hardware Suite Teardowns]] — what commercial suites do well and badly.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — interop patterns used above.
- NVML API reference: https://docs.nvidia.com/deploy/nvml-api/
- LibreHardwareMonitor: https://github.com/LibreHardwareMonitor/LibreHardwareMonitor
- Microsoft vulnerable driver blocklist: https://learn.microsoft.com/windows/security/application-security/application-control/app-control-for-business/design/microsoft-recommended-driver-block-rules

## Sources
- https://support.microsoft.com/en-us/windows/security/threat-malware-protection/microsoft-defender-antivirus-alert-vulnerabledriver-winnt-winring0 — Defender detection, CVE-2020-14979 (checked 2026-11).
- https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/releases — v0.9.6 latest; "Update PawnIO modules to 2.2", "Fix for new PawnIO release + new installer"; net8.0 added in 0.9.4 (checked 2026-11-28).
- https://gitlab.com/CalcProgrammer1/OpenRGB/-/merge_requests/2833 — OpenRGB moving to PawnIO; PawnIO runs signed modules exposing IOCTLs (search summary, checked 2026-11).
- https://github.com/irusanov/ZenTimings/discussions/90 — WinRing0 cleanup after moving to PawnIO (search result, checked 2026-11).
- https://tech.slashdot.org/story/25/03/14/1351225 — Defender started flagging WinRing0 in 2025-03, breaking monitoring tools (checked 2026-11).
- https://docs.rs/sysinfo/latest/sysinfo/ — sysinfo crate (from memory, not re-fetched 2026-12-01).
- https://ratatui.rs/ — ratatui TUI framework (from memory).
- https://learn.microsoft.com/powershell/module/storage/get-storagereliabilitycounter — disk reliability counters (from memory).
- https://github.com/aristocratos/btop — btop, terminal monitor to study.

## Related
- [[Hotkeys, Audio, Input and RGB]] · [[Antivirus False Positives]] · [[Peripheral and Hardware Suite Teardowns]]
- [[GPU Vendor Wrapper Design]] · [[Intel Arc Colour Control with IGCL]] · [[FPS Counter and Frametime Capture with PresentMon]]
- [[Windows Services Build Guide]] · [[IPC and Background Workers]] · [[Tray Utilities and Background Helpers Build Guide]]
- [[Overlays, Widgets and Desktop Skins Build Guide]] · [[Native Interop - P-Invoke, C++ and Native AOT]] · [[Code Signing and SmartScreen]]
- [[App Types Playbook MOC]]
- [[Home Assistant Integrations and Smart-Home Tools Build Guide]] — publishing sensors to Home Assistant over MQTT discovery
