---
created: 2026-12-01
updated: 2026-12-01
tags: [gaming-utility, gpu, drivers, nvidia, amd, intel, csharp, windows]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Detect every GPU and its driver on Windows without vendor SDKs (display class registry, DXGI, WMI), convert Windows driver versions to the names users know (NVIDIA 32.0.15.7323 → 573.23, AMD RadeonSoftwareVersion, Intel 101.xxxx), notify about updates from a curated feed instead of scraping vendor sites, gate your own features by driver version, and group crash reports by driver in an indie game's backend."
use-when: ["showing the GPU model and driver version in a gaming utility or support report", "telling users a newer or fixed GPU driver exists", "turning on or off a feature that needs a minimum driver version", "triaging crash reports by GPU vendor and driver", "deciding whether to recommend a clean driver reinstall"]
stack: [csharp, dotnet, win32, dxgi, wmi, registry, aspnet-core]
level: intermediate
verified: 2026-12-01
---

# GPU Driver Version Detection and Update Notifier

> [!summary] TL;DR
> - Read adapters and drivers from the **display adapter class key** `HKLM\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\00NN` (`DriverDesc`, `DriverVersion`, `DriverDate`, `ProviderName`, `MatchingDeviceId`) — fast, no admin, no vendor SDK. Cross-check with **DXGI** (vendor ID, dedicated VRAM, LUID for hybrid laptops) and fall back to WMI `Win32_VideoController`.
> - Users know marketing versions, not Windows ones. **NVIDIA:** take the last five digits of the Windows version → `573.23` (32.0.15.7323; pattern confirmed from paired release examples, not an NVIDIA document). **AMD:** read `RadeonSoftwareVersion` from the same class key (Adrenalin version; **verify**). **Intel Arc/iGPU:** Intel uses the full `32.0.101.xxxx` number; show it as is.
> - There is **no official public "latest driver" API** for NVIDIA, AMD or Intel consumer drivers. Don't scrape vendor sites or call undocumented endpoints from every client: run a **small curated JSON feed** on your backend (updated by you or a CI job), and deep-link users to the **NVIDIA App, AMD Software: Adrenalin Edition or Intel Driver & Support Assistant** to install.
> - Never download or install drivers yourself, never bundle DDU, never trigger safe-mode boots. A utility **informs**; the vendor tool **installs**.
> - The most valuable use inside your own product is **driver gating**: "feature X needs NVIDIA ≥ 555.85" or "overlay mode B breaks on AMD 25.3.1, use mode A" — data-driven, shown to users, and logged with crash reports.

## Use this note when
- You need the GPU model/driver in a support report, a diagnostic page, or a crash report.
- You want a "new driver available" notice or a "this driver has a known issue with game X" warning.
- Wrong note? Live temps/clocks are in [[GPU Telemetry - Temps, Clocks and Power]]; vendor SDK wrappers (NVAPI, ADLX, IGCL) are in [[GPU Vendor Wrapper Design]]; display settings are in [[Windows Display Settings Cookbook]].

Part of [[Gaming Utility Apps MOC]].

---

## Sources of truth compared

| Source | Gives | Speed | Admin | Notes |
|---|---|---|---|---|
| Display class registry key (`{4d36e968-…}\00NN`) | Driver description, Windows driver version, date, provider, INF, `MatchingDeviceId` (PCI VEN/DEV), vendor extras (AMD `RadeonSoftwareVersion`) | Instant | No | Includes inactive/old entries: filter to present devices |
| DXGI (`IDXGIFactory1::EnumAdapters1`) | Vendor/device IDs, dedicated VRAM, **LUID**, software adapter flag, UMD driver version via `CheckInterfaceSupport` | Fast | No | Matches what games see; LUID links to D3DKMT telemetry |
| WMI `Win32_VideoController` | Name, `DriverVersion`, `DriverDate`, `PNPDeviceID`, `AdapterRAM` (capped at 4 GB, a known limitation) | Slow (100 ms–2 s) | No | Easy for scripts; don't use `AdapterRAM` |
| SetupAPI / CfgMgr32 | Device status (problem codes), present devices only | Fast | No | Use to filter "present" devices |
| NVAPI `NvAPI_SYS_GetDriverAndBranchVersion` | NVIDIA version as `57323` and branch string `r570_…` | Fast | No | Needs nvapi64.dll; see [[GPU Vendor Wrapper Design]] |
| ADLX / IGCL | AMD/Intel driver and software versions | Fast | No | Vendor SDKs; heavier |
| `dxdiag /t file.txt` | Everything, human-readable | 5–20 s | No | Good attachment for support tickets |

**PCI vendor IDs:** `0x10DE` NVIDIA, `0x1002` AMD (ATI), `0x8086` Intel, `0x1414` Microsoft (Basic Render Driver / WARP — means no real driver is in use), `0x5143` Qualcomm (Snapdragon X; from memory).

---

## Code: enumerate adapters from the registry (C#)

Not run — check before use. .NET 10, no dependencies.

```csharp
// GpuInventory.cs
using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.Win32;

public enum GpuVendor { Unknown, Nvidia, Amd, Intel, Microsoft, Qualcomm }

public sealed record GpuDriverInfo(
    string Name, GpuVendor Vendor, string PciVendor, string PciDevice,
    string WindowsDriverVersion, DateOnly? DriverDate, string Provider,
    string MarketingVersion, string RegistryKey);

public static partial class GpuInventory
{
    private const string DisplayClass =
        @"SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}";

    [GeneratedRegex(@"VEN_([0-9A-F]{4})&DEV_([0-9A-F]{4})", RegexOptions.IgnoreCase)]
    private static partial Regex PciIds();

    public static List<GpuDriverInfo> Read()
    {
        var list = new List<GpuDriverInfo>();
        using var cls = Registry.LocalMachine.OpenSubKey(DisplayClass);
        if (cls is null) return list;

        foreach (string sub in cls.GetSubKeyNames())
        {
            if (!int.TryParse(sub, out _)) continue; // skip "Properties" and other non-instance keys
            using var k = cls.OpenSubKey(sub);
            if (k is null) continue;

            string? desc = k.GetValue("DriverDesc") as string;
            string? ver = k.GetValue("DriverVersion") as string;
            string matching = k.GetValue("MatchingDeviceId") as string ?? "";
            if (desc is null || ver is null) continue;

            var m = PciIds().Match(matching);
            string ven = m.Success ? m.Groups[1].Value.ToUpperInvariant() : "";
            string dev = m.Success ? m.Groups[2].Value.ToUpperInvariant() : "";
            GpuVendor vendor = ven switch
            {
                "10DE" => GpuVendor.Nvidia, "1002" => GpuVendor.Amd, "8086" => GpuVendor.Intel,
                "1414" => GpuVendor.Microsoft, "5143" => GpuVendor.Qualcomm, _ => GpuVendor.Unknown,
            };

            DateOnly? date = DateOnly.TryParseExact(k.GetValue("DriverDate") as string, "M-d-yyyy",
                CultureInfo.InvariantCulture, DateTimeStyles.None, out var d) ? d : null;

            string marketing = vendor switch
            {
                GpuVendor.Nvidia => DriverVersions.NvidiaMarketing(ver) ?? ver,
                GpuVendor.Amd => k.GetValue("RadeonSoftwareVersion") as string ?? ver, // Adrenalin version if present
                _ => ver,
            };

            list.Add(new GpuDriverInfo(desc, vendor, ven, dev, ver, date,
                k.GetValue("ProviderName") as string ?? "", marketing, $@"{DisplayClass}\{sub}"));
        }
        return list;
    }
}

public static class DriverVersions
{
    /// 32.0.15.7323 -> "573.23". Pattern from paired release examples (not an NVIDIA spec): last 5 digits of the
    /// last two fields, dot before the final two digits.
    public static string? NvidiaMarketing(string windowsVersion)
    {
        string[] parts = windowsVersion.Split('.');
        if (parts.Length != 4) return null;
        string digits = parts[2] + parts[3].PadLeft(4, '0');
        if (digits.Length < 5 || !digits.All(char.IsDigit)) return null;
        string last5 = digits[^5..];
        return $"{int.Parse(last5[..3], CultureInfo.InvariantCulture)}.{last5[3..]}";
    }

    /// Compare NVIDIA marketing versions like "573.23" numerically.
    public static int CompareNvidia(string a, string b) =>
        decimal.Parse(a, CultureInfo.InvariantCulture).CompareTo(decimal.Parse(b, CultureInfo.InvariantCulture));
}
```

**Filtering stale entries:** the class key keeps instances for GPUs that were removed or replaced. Keep only instances whose device is present: match `MatchingDeviceId`/`DriverDesc` against DXGI adapters, or query present devices with CfgMgr32 (`CM_Get_Device_ID_List` with `CM_GETIDLIST_FILTER_PRESENT`). Simplest robust rule: **show registry entries that match a DXGI adapter's vendor+device ID**.

Check `PadLeft(4)` correctness: in `32.0.15.7323` the last field already has 4 digits; versions like `31.0.15.1694` map to `516.94`. Test the mapper against a list of known pairs you collect from release notes before shipping.

### Cross-check with DXGI (vendor, VRAM, LUID, UMD version)

Not run — check before use. Uses the Vortice.DXGI NuGet package (MIT); method names follow Vortice 3.x as remembered (**verify**).

```csharp
// DxgiAdapters.cs
using Vortice.DXGI;

public sealed record DxgiAdapterInfo(string Description, uint VendorId, uint DeviceId, ulong DedicatedVideoMemory,
    long Luid, bool IsSoftware, string? UmdVersion);

public static class DxgiAdapters
{
    public static List<DxgiAdapterInfo> Read()
    {
        var result = new List<DxgiAdapterInfo>();
        using IDXGIFactory1 factory = DXGI.CreateDXGIFactory1<IDXGIFactory1>();
        for (uint i = 0; factory.EnumAdapters1(i, out IDXGIAdapter1? adapter).Success; i++)
        {
            using (adapter)
            {
                AdapterDescription1 d = adapter!.Description1;
                string? umd = null;
                if (adapter.CheckInterfaceSupport<IDXGIDevice>(out long v))
                {
                    // UMD version packed as 4 x 16-bit: product.version.subversion.build
                    umd = $"{(v >> 48) & 0xFFFF}.{(v >> 32) & 0xFFFF}.{(v >> 16) & 0xFFFF}.{v & 0xFFFF}";
                }
                result.Add(new DxgiAdapterInfo(d.Description, d.VendorId, d.DeviceId, (ulong)d.DedicatedVideoMemory,
                    ((long)d.Luid.HighPart << 32) | d.Luid.LowPart, (d.Flags & AdapterFlags.Software) != 0, umd));
            }
        }
        return result;
    }
}
```

A Microsoft Basic Render Driver (`VendorId 0x1414`, software flag) as the only adapter means **no vendor driver is installed** or the driver crashed (Code 43). Show a clear message: "Windows is using a basic display driver. Install your GPU driver from the vendor."

---

## Version names users recognise

| Vendor | Windows `DriverVersion` example | What users call it | How to get it |
|---|---|---|---|
| NVIDIA | `32.0.15.7323` | 573.23 | Last 5 digits (rule above) or NVAPI |
| AMD | `32.0.21xxx.xxxx` (from memory) | Adrenalin 25.x.y | `RadeonSoftwareVersion` (also `RadeonSoftwareEdition`) in the class key (**verify** value names on current drivers), or ADLX |
| Intel Arc / Iris Xe | `32.0.101.6xxx` | Same number (Intel publishes "32.0.101.xxxx") | Show as is |
| Qualcomm Adreno (Windows on ARM) | Vendor-specific | Same | Show as is; updates via Windows Update / OEM |

Also show **driver date** (stale drivers on laptops are common: OEM-locked drivers from the laptop maker), and **provider** (an "NVIDIA" provider vs an OEM name tells you whether it is a vendor or OEM package).

---

## Knowing what is "latest": the curated feed

Why not scrape?
- Vendor download pages change layout often; undocumented JSON endpoints used by some community tools can change or be blocked without notice, and calling them from every client at start-up is impolite and can break terms of use.
- "Latest" is not always "best": hotfix drivers, beta drivers, studio vs game-ready branches, OEM-locked laptop drivers.

Do this instead: host a small JSON file (a static file on your site or a CDN) that you update when vendors release drivers. A scheduled CI job can propose updates from vendors' **public release notes or RSS/news feeds** for a human to approve.

```json
{
  "schema": 1,
  "updated": "2026-11-28T09:00:00Z",
  "vendors": {
    "nvidia": {
      "latest": { "version": "581.80", "date": "2026-11-18", "notes": "https://www.nvidia.com/en-us/geforce/drivers/" },
      "security": [{ "fixedIn": "580.88", "bulletin": "https://www.nvidia.com/en-us/security/", "severity": "high" }],
      "knownIssues": [
        { "range": ">=581.15 <581.42", "product": "GameTray overlay", "issue": "Overlay flickers in borderless mode", "workaround": "Use compatibility overlay mode" }
      ]
    },
    "amd": {
      "latest": { "version": "25.11.1", "date": "2026-11-12", "notes": "https://www.amd.com/en/support" }
    },
    "intel": {
      "latest": { "version": "32.0.101.8250", "date": "2026-11-20", "notes": "https://www.intel.com/content/www/us/en/download-center/home.html" }
    }
  }
}
```

The version numbers above are **placeholders** to show the shape; fill in real values from vendors when you publish.

Not run — check before use. Client check with ETag caching and polite timing:

```csharp
// DriverFeedClient.cs
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

public sealed record FeedRelease(string Version, string Date, string Notes);
public sealed record FeedVendor(FeedRelease Latest, JsonElement? Security, JsonElement? KnownIssues);
public sealed record DriverFeed(int Schema, DateTimeOffset Updated, Dictionary<string, FeedVendor> Vendors);

public sealed class DriverFeedClient(HttpClient http, string cachePath)
{
    private const string FeedUrl = "https://example.com/gametray/driver-feed.json";

    public async Task<DriverFeed?> GetAsync(CancellationToken ct)
    {
        string? etag = File.Exists(cachePath + ".etag") ? await File.ReadAllTextAsync(cachePath + ".etag", ct) : null;
        using var req = new HttpRequestMessage(HttpMethod.Get, FeedUrl);
        if (etag is not null) req.Headers.IfNoneMatch.ParseAdd(etag);
        try
        {
            using var resp = await http.SendAsync(req, ct);
            if (resp.StatusCode == HttpStatusCode.NotModified && File.Exists(cachePath))
                return JsonSerializer.Deserialize<DriverFeed>(await File.ReadAllTextAsync(cachePath, ct), JsonOpts);
            resp.EnsureSuccessStatusCode();
            string body = await resp.Content.ReadAsStringAsync(ct);
            var feed = JsonSerializer.Deserialize<DriverFeed>(body, JsonOpts);
            if (feed?.Schema != 1) return null;               // unknown schema: ignore safely
            await File.WriteAllTextAsync(cachePath, body, ct);
            if (resp.Headers.ETag is { } newTag) await File.WriteAllTextAsync(cachePath + ".etag", newTag.ToString(), ct);
            return feed;
        }
        catch (HttpRequestException) when (File.Exists(cachePath))
        {
            return JsonSerializer.Deserialize<DriverFeed>(await File.ReadAllTextAsync(cachePath, ct), JsonOpts);
        }
    }

    private static readonly JsonSerializerOptions JsonOpts = new() { PropertyNameCaseInsensitive = true };
}
```

Check at most **once a day**, with a random delay of a few minutes after start-up so a popular app does not stampede the feed at 9 a.m. Respect an "Update checks: off" setting and say what is sent (only the request; no hardware IDs needed for this design).

### Notification rules
- Notify only when **newer than installed AND** at least 24 hours old (hotfixes and pulled drivers happen).
- **Security fixes** get a stronger notice ("Security update available") — link to the vendor bulletin.
- **Laptops with OEM drivers:** if the provider is an OEM, say "Your laptop maker supplies this driver. Check the manufacturer's support page or the vendor tool; some laptops need OEM drivers for switchable graphics."
- **Snooze** per version; never nag more than once a week for non-security updates.
- Toast actions: "Open NVIDIA App" / "Open AMD Software" / "Open Intel Driver & Support Assistant" (launch the installed app if found, else open the vendor's download page in the browser).

---

## Driver gating for your own features

Many gaming-utility features depend on driver behaviour: NVAPI functions appearing in a branch, HDR APIs, overlay presentation modes, Intel IGCL capabilities. Make the rules **data**, not scattered `if` statements.

Not run — check before use.

```csharp
// FeatureGates.cs
public sealed record GateRule(string Feature, GpuVendor Vendor, string? MinVersion, string? MaxVersionExclusive, string Reason);

public static class FeatureGates
{
    // Ship defaults in the app; let the curated feed override/add rules remotely.
    public static readonly List<GateRule> Rules =
    [
        new("DigitalVibrance", GpuVendor.Nvidia, MinVersion: "470.00", MaxVersionExclusive: null,
            Reason: "Needs an NVAPI DVC function present in this branch and later (example threshold)"),
        new("OverlayDirectComposition", GpuVendor.Amd, MinVersion: null, MaxVersionExclusive: null,
            Reason: "Example: disable here if a known AMD driver range flickers"),
    ];

    public static (bool Enabled, string? Why) Check(string feature, GpuDriverInfo gpu)
    {
        foreach (var r in Rules.Where(r => r.Feature == feature && r.Vendor == gpu.Vendor))
        {
            if (gpu.Vendor == GpuVendor.Nvidia)
            {
                if (r.MinVersion is { } min && DriverVersions.CompareNvidia(gpu.MarketingVersion, min) < 0)
                    return (false, $"{r.Reason}. Your driver: {gpu.MarketingVersion}; needs {min}+.");
                if (r.MaxVersionExclusive is { } max && DriverVersions.CompareNvidia(gpu.MarketingVersion, max) >= 0)
                    return (false, $"{r.Reason}. Disabled on {gpu.MarketingVersion}.");
            }
        }
        return (true, null);
    }
}
```

Rules:
- Show **why** a feature is disabled, with the driver needed. Silent disabling generates support tickets.
- Prefer **capability probing** (call the API, check the status code) over version gates; use version gates only for known bugs where the API "works" but misbehaves.
- Log `(feature, vendor, marketing version, enabled, reason)` in diagnostics ([[Logging and Telemetry for Desktop Apps]]).

---

## Testing the version logic

Version mapping and comparison are the parts most likely to be silently wrong, and they are pure functions, so test them hard.

Not run — check before use. xUnit:

```csharp
public class DriverVersionTests
{
    [Theory]
    [InlineData("32.0.15.7323", "573.23")]
    [InlineData("31.0.15.1694", "516.94")]
    [InlineData("32.0.15.6094", "560.94")]
    [InlineData("32.0.15.612", "506.12")]   // short last field is padded: 15 + 0612 -> 150612
    public void Nvidia_mapping_matches_known_pairs(string windows, string expected) =>
        Assert.Equal(expected, DriverVersions.NvidiaMarketing(windows));

    [Theory]
    [InlineData("32.0.15")]          // not four fields
    [InlineData("32.0.ab.7323")]     // not digits
    public void Nvidia_mapping_rejects_garbage(string windows) =>
        Assert.Null(DriverVersions.NvidiaMarketing(windows));

    [Theory]
    [InlineData("573.23", "573.3", -1)]   // 573.23 < 573.30
    [InlineData("99.10", "573.23", -1)]   // numeric, not string compare
    [InlineData("581.42", "581.42", 0)]
    public void Nvidia_compare_is_numeric(string a, string b, int sign) =>
        Assert.Equal(sign, Math.Sign(DriverVersions.CompareNvidia(a, b)));
}
```

Caution with the second compare case: NVIDIA's `573.3` would be written `573.30` by NVIDIA; decimal comparison treats `.3` as `.30`, which is what you want, but only because NVIDIA always uses two decimals. Keep a fixture file of real pairs (collected from release notes and the Microsoft Update Catalog) and grow it whenever a user reports a mismatch. Extra pairs (`31.0.15.1694`, `32.0.15.6094`) in this test are examples of the pattern — **verify** them against real releases before relying on them.

For AMD, compare Adrenalin versions as `year.month.patch` integer tuples (`25.11.1`), never as strings. For Intel, compare the last field numerically within the same `32.0.101` prefix.

## UI copy templates

| Situation | Text |
|---|---|
| Up to date | "Driver 573.23 — latest known release. Nothing to do." |
| Update available | "NVIDIA driver 581.42 is available (you have 573.23). Updating is optional unless you have problems." |
| Security update | "Security update available for your NVIDIA driver. Update with the NVIDIA App." |
| Known issue with our feature | "Overlay flicker is known on AMD 25.3.x. We switched to compatibility mode. Updating to 25.4.1 or later fixes it." |
| OEM driver | "Your laptop maker supplies this graphics driver. Check their support page first." |
| Basic display driver | "Windows is using a basic display driver, so games will run very slowly. Install the driver for your GPU." |
| Feed unreachable | Say nothing; keep the last known state, show "Last checked 3 days ago" in the details only. |

Version numbers in these templates are examples. Keep the tone calm: driver notices are the classic "nag" users turn off ([[UI Patterns That Keep Users]]).

## Clean reinstall advice (what to say, what not to do)
- For crashes right after a driver update: first **roll back** via Device Manager → Display adapters → Driver → Roll Back Driver, or reinstall with the vendor's **clean/factory reset** install option (NVIDIA App and AMD Software offer one, from memory).
- **Display Driver Uninstaller (DDU)** is a popular third-party tool for stubborn cases. Mention it as an option for experienced users, link to its official site, and do **not** bundle or automate it (it boots into Safe Mode and removes drivers system-wide).
- **Windows Update replacing drivers:** Windows may install an older OEM/WHQL driver over a newer vendor one. Point users to "Device installation settings" (Control Panel → System → Advanced system settings → Hardware) if this keeps happening; do not change it for them.

---

## Linux, Steam Deck and macOS equivalents

| Platform | GPU + driver | Updates come from |
|---|---|---|
| Linux, NVIDIA proprietary | `/sys/module/nvidia/version` (e.g. `580.xx.yy`), `nvidia-smi --query-gpu=name,driver_version --format=csv` | Distro packages or NVIDIA's `.run` installer |
| Linux, AMD/Intel (Mesa) | `glxinfo -B` or `vulkaninfo --summary` ("Mesa 25.x"), kernel version for the `amdgpu`/`xe`/`i915` kernel driver | Distro updates; the kernel + Mesa pair matters more than one "driver version" |
| Steam Deck (SteamOS) | Same Mesa/kernel info | SteamOS updates only; never suggest manual driver installs |
| macOS | `system_profiler SPDisplaysDataType` (GPU name, Metal support) | macOS updates; there are no separate GPU drivers to update |

Not run — check before use. A C# fallback for Linux builds of a cross-platform tool:

```csharp
static string? LinuxNvidiaVersion() =>
    File.Exists("/sys/module/nvidia/version") ? File.ReadAllText("/sys/module/nvidia/version").Trim() : null;

static async Task<string?> MesaVersionAsync()
{
    var psi = new ProcessStartInfo("vulkaninfo", "--summary") { RedirectStandardOutput = true, UseShellExecute = false };
    try
    {
        using var p = Process.Start(psi)!;
        string text = await p.StandardOutput.ReadToEndAsync();
        await p.WaitForExitAsync();
        var m = Regex.Match(text, @"Mesa (\d+\.\d+(\.\d+)?)");
        return m.Success ? m.Groups[1].Value : null;
    }
    catch (System.ComponentModel.Win32Exception) { return null; } // vulkaninfo not installed
}
```

On Linux the useful notice is rarely "update your driver" and more often "your Mesa is older than the version that fixed this game" — keep the same curated-feed idea with distro-neutral wording. Deck-specific advice lives in [[Linux and Steam Deck Display and Colour Control]].

## What great looks like (acceptance bar)
- [ ] Lists every present GPU (including iGPU + dGPU on laptops) with name, vendor, VRAM, Windows and marketing driver version, date, provider.
- [ ] Detects "basic display driver" and "OEM driver" cases with clear advice.
- [ ] Update notices come from a curated feed, are snoozable, security-aware, and open the vendor's own tool.
- [ ] No driver downloads or installs, no scraping from every client, no hardware IDs sent for update checks.
- [ ] Driver-gated features explain themselves; rules can be updated without an app release.
- [ ] Support report includes the GPU/driver block and `dxdiag` optional attachment.

---

## Worked example: "Drivers" card in a gaming tray utility

1. **On start-up** (and on `WM_DEVICECHANGE` for display adapters), call `GpuInventory.Read()` and `DxgiAdapters.Read()`, join on vendor+device ID, keep present devices.
2. **Card UI:** one row per GPU: "NVIDIA GeForce RTX 4070 Laptop GPU · driver 573.23 (2026-05-xx) · NVIDIA" with a status dot: green "up to date", blue "update available", orange "security update", grey "OEM driver — check laptop maker".
3. **Feed check** once a day with `DriverFeedClient`; compare with `CompareNvidia` (NVIDIA), string/semver compare for AMD Adrenalin (`25.11.1`), and numeric compare of the last field for Intel.
4. **Hybrid laptops:** the iGPU (Intel/AMD) and dGPU (NVIDIA/AMD) each get a row; the profile engine notes which GPU a game uses (Windows Graphics settings per-app preference, see [[Performance Tweaks - Real vs Placebo]]).
5. **Feature gates:** colour controls ([[Display Colour and Vibrance APIs]]) and overlay modes check `FeatureGates` and show reasons.
6. **Support report:** "Copy system info" produces a compact block:

```text
GPU 0: NVIDIA GeForce RTX 4070 Laptop GPU | VEN 10DE DEV 2820 | 8 GB | driver 32.0.15.7323 (573.23) | 2026-05-xx | NVIDIA
GPU 1: Intel(R) Iris(R) Xe Graphics | VEN 8086 DEV A7A0 | shared | driver 32.0.101.xxxx | 2025-xx-xx | Intel Corporation
Basic display driver: no | OEM driver: no
```

(IDs and dates are illustrative.)

## Second worked example: crash triage by GPU driver for an indie game (web/SaaS backend)

Different project: a small studio ships a PC game and receives crash reports. Half the crashes come from one driver range; they need to see that quickly and tell players what to do.

1. **Client side (in the game):** on crash, the crash handler collects the GPU block using the same registry/DXGI code (C# for Unity/.NET games, or the C++ equivalent) — vendor ID, device ID, marketing driver version, OS build — plus the stack hash. Ask for consent on first launch; send nothing else identifying ([[GDPR and Data Protection for Small Apps]]: UK/EU need a lawful basis and a clear notice; US state laws such as CCPA need disclosure).
2. **Backend:** an ASP.NET Core endpoint stores reports; a nightly job groups them.

Not run — check before use. SQL for the dashboard (PostgreSQL):

```sql
-- Crash rate per vendor + driver for the last 14 days, against sessions from the same drivers
SELECT c.gpu_vendor,
       c.driver_marketing,
       count(*)                                   AS crashes,
       s.sessions,
       round(1000.0 * count(*) / NULLIF(s.sessions, 0), 2) AS crashes_per_1000_sessions
FROM crash_reports c
JOIN (
  SELECT gpu_vendor, driver_marketing, count(*) AS sessions
  FROM sessions
  WHERE started_at > now() - interval '14 days'
  GROUP BY 1, 2
) s USING (gpu_vendor, driver_marketing)
WHERE c.created_at > now() - interval '14 days'
GROUP BY c.gpu_vendor, c.driver_marketing, s.sessions
HAVING s.sessions >= 200
ORDER BY crashes_per_1000_sessions DESC
LIMIT 20;
```

3. **Normalise rates by sessions** — popular drivers will always have the most crashes in absolute terms.
4. **Act:** when one driver range stands out with one stack hash, add a **known-issue entry** to the game's own remote config: the launcher/game shows "Your GPU driver 581.xx has a known crash with this game. Update to 581.yy or later." Report the issue to the GPU vendor's developer relations with a minimal repro.
5. **Display in the store/forum** a pinned "Known issues by driver" post; update it from the same data. Observability patterns: [[Observability Logs Metrics Traces and Uptime]]; crash reporting setup: [[Desktop Testing Crash Reporting and CI]].

---

## Common AI mistakes on driver tools

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Using `Win32_VideoController.AdapterRAM` for VRAM | 32-bit field, caps at 4 GB | DXGI `DedicatedVideoMemory` |
| Showing `32.0.15.7323` to NVIDIA users | They know "573.23" | Convert (and keep the raw value in reports) |
| Treating the first registry instance as "the GPU" | Removed GPUs and iGPU/dGPU pairs | Filter to present devices; list all |
| Scraping vendor download pages from every client | Fragile, impolite, may break terms | Curated feed on your backend |
| Auto-downloading and running driver installers | Huge trust/security risk; signing and reboot issues | Open the vendor tool |
| Bundling DDU or automating Safe Mode | Dangerous system-wide changes | Mention, link, let experts choose |
| Version compare as strings ("99.0" > "573.23") | Wrong order | Numeric compare per vendor scheme |
| Gating features on driver version when the API can be probed | Breaks on unusual branches | Probe capability first |
| Sending hardware serials or device instance paths to the update server | Unnecessary personal-ish data | Send nothing; the feed is static |

## Pitfalls
- **Remote Desktop sessions** show the "Microsoft Remote Display Adapter"; DXGI enumerates differently. Fix: detect RDP (`GetSystemMetrics(SM_REMOTESESSION)`) and explain.
- **eGPUs and docking** add and remove adapters. Fix: refresh on device change; key by LUID during a session, by vendor+device+subsystem across sessions.
- **Windows on ARM**: Qualcomm drivers come through Windows Update/OEM; no consumer vendor tool to deep-link. Fix: say "Windows Update".
- **AMD value names** differ across driver generations. Fix: try several (`RadeonSoftwareVersion`, `DriverVersion`), and fall back to ADLX if present.
- **Driver dates** are often placeholders (`6-21-2006` was a known Microsoft placeholder date for some inbox drivers, from memory). Fix: treat dates before 2015 as unknown.
- **Pulled drivers**: vendors occasionally withdraw a release. Fix: the feed supports a `withdrawn` flag and the client stops recommending it.

## Checklist
- [ ] Registry + DXGI joined; present devices only; basic-driver case handled.
- [ ] Marketing version mapping tested against a list of known pairs.
- [ ] Curated feed with ETag, daily check, opt-out, no hardware data sent.
- [ ] Notices: delay 24 h, security priority, snooze, OEM advice.
- [ ] Feature gates data-driven with user-visible reasons.
- [ ] Support report block; optional `dxdiag` attachment with consent.

## Quick reference

| Task | Code / path |
|---|---|
| Display adapter class key | `HKLM\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}` |
| Values | `DriverDesc`, `DriverVersion`, `DriverDate`, `ProviderName`, `MatchingDeviceId`, AMD `RadeonSoftwareVersion` |
| Adapters as games see them | `CreateDXGIFactory1` → `EnumAdapters1` → `GetDesc1` |
| UMD version | `IDXGIAdapter::CheckInterfaceSupport(__uuidof(IDXGIDevice), &ver)` |
| WMI | `SELECT Name, DriverVersion, DriverDate, PNPDeviceID FROM Win32_VideoController` |
| Full report | `dxdiag /t %TEMP%\dxdiag.txt` |
| Vendor IDs | NVIDIA `10DE`, AMD `1002`, Intel `8086`, Microsoft `1414`, Qualcomm `5143` |
| NVIDIA mapping | last 5 digits of fields 3+4 → `xxx.yy` |

## FAQ
**Can I read the "Game Ready vs Studio" branch?** NVAPI's branch string tells you the release branch; the Game Ready vs Studio label is not reliably exposed (**unverified**). Don't guess.

**Is the NVIDIA mapping guaranteed?** It holds for every pair seen in release examples, but it is not documented by NVIDIA. Keep a test list and fall back to NVAPI when available.

**Should I tell users to always update?** No. Recommend updates for security fixes, for known issues with their games, or when your feature needs it. "If it works, no rush" is honest advice.

**How do I know a laptop uses OEM drivers?** `ProviderName` naming the OEM, or a vendor driver that refuses to install. Show the OEM advice.

**Can a utility fix Code 43?** No. Show the Device Manager status and point to reinstalling the driver or hardware checks.

**What about Linux?** `lspci -k`, `/sys/module/nvidia/version`, `glxinfo`/`vulkaninfo`; Mesa versions for AMD/Intel. See [[Linux and Steam Deck Display and Colour Control]].

## Unverified / changes fast
- NVIDIA Windows-to-marketing mapping (inferred from release examples: 32.0.15.7323 ↔ 573.23; 32.0.15.7628 ↔ 576.28 from a less clear listing).
- AMD registry value names for the Adrenalin version; AMD Windows version prefix.
- Qualcomm PCI vendor ID; Intel driver naming going forward.
- Vortice.DXGI API names; NVIDIA App/AMD Software clean-install options.
- Placeholder dates in inbox drivers.
- Version numbers inside the example feed are placeholders.

## Real-world references
- Docs: Microsoft Learn DXGI `IDXGIAdapter1::GetDesc1`, `CheckInterfaceSupport`, device installation class GUIDs, `Win32_VideoController`. NVIDIA NVAPI reference (`NvAPI_SYS_GetDriverAndBranchVersion`).
- Repos: Vortice.Windows (MIT), LibreHardwareMonitor (MPL-2.0) for adapter enumeration patterns. See [[Reference Repos - Gaming Utilities and Hardware Tools]].

## Sources
- Driver version pairs (e.g. 573.23 ↔ 32.0.15.7323) from driver catalogue listings and the Microsoft Update Catalog search results, checked 2026-12-01 via search summary — https://www.catalog.update.microsoft.com/Search.aspx?q=NVIDIA and https://www.driverscloud.com/en/services/GetInformationDriver/76647-203645/nvidia-57323-geforce-win11-win10-dch-64bit-internationalexe
- Microsoft Learn DXGI and device class documentation (from memory; not re-fetched this session).

## Related
- [[Gaming Utility Apps MOC]] · [[GPU Vendor Wrapper Design]] · [[GPU Telemetry - Temps, Clocks and Power]]
- [[Display Colour and Vibrance APIs]] · [[Performance Tweaks - Real vs Placebo]] · [[Anti-Cheat Compatibility Checklist]]
- [[Logging and Telemetry for Desktop Apps]] · [[Desktop Testing Crash Reporting and CI]] · [[Notifications Settings Logging and System Integration]]
- [[Game Storage Manager - Install Sizes, Moving Games and Shader Caches]]
- [[Game Crash and Stutter Diagnostics for Players - Event Logs, TDRs and WHEA]] — TDR/WHEA event evidence and crash buckets that pair with driver inventory (added 2026-12-01)
