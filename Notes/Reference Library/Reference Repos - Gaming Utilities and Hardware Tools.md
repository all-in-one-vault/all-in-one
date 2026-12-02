---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, open-source, gaming-utility, hardware, display]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Twenty-eight checked open-source gaming-utility and hardware repos (LibreHardwareMonitor, OpenRGB, nvidiaProfileInspector, PresentMon, CapFrameX, OBS, Playnite, Magpie, gamescope, MangoHud, Special K, ReShade and vibrance tools; added 2026-12-01: Moonlight, OpenTabletDriver, Heroic, AntiMicroX and the archived DS4Windows/ViGEmBus as lessons) with licence, 2026-11 activity, the folders that show each pattern, and which ones inject into games so you know what not to copy."
use-when: ["building a hardware monitor, FPS counter or display-colour utility and wanting real code that talks to NVAPI or the GPU", "reading sensors (temps, clocks, fans) from C#", "adding an FPS or frametime counter without injecting into games", "checking whether a gaming tool's approach is safe with anti-cheat", "deciding whether a hardware library can ship inside a paid closed-source app"]
stack: [csharp, dotnet, cpp, nvapi, etw, vulkan, directx, linux]
level: intermediate
---

# Reference Repos - Gaming Utilities and Hardware Tools

Real repos to study before building a gaming utility: a hardware monitor, an FPS counter, a display-colour tool, a per-game profile switcher or a launcher integration. Each block was checked on GitHub on 2026-11-28 (repo page, tree, commit and release feeds, LICENSE file).

The big split in this space is **outside the game vs inside the game**. Tools that work from outside (driver APIs, ETW, display settings) are safe with anti-cheat. Tools that inject a DLL into the game (Special K, ReShade, OptiScaler, OBS game capture) are powerful but get people banned or flagged unless the anti-cheat vendor allows them. A paid utility from a solo dev should stay outside.

> [!summary] TL;DR
> - **Sensors from C#:** LibreHardwareMonitor (MPL-2.0). You can use the `LibreHardwareMonitorLib` NuGet package in a closed app; publish only changes you make to its own files.
> - **NVIDIA driver settings:** `Orbmu2k/nvidiaProfileInspector` (MIT) is the best C# example of NVAPI P/Invoke and driver profiles. `NVIDIA/nvapi` (MIT) is the official header.
> - **FPS and frametimes without injection:** Intel's `GameTechDev/PresentMon` (MIT, ETW-based). CapFrameX (MIT) shows a full C# analysis app built on it.
> - **Read only (GPL):** OpenRGB, OBS Studio, Magpie, Special K, Sunshine, SteamTinkerLaunch, Borderless Gaming, vibrantLinux, OptiScaler. vibranceGUI has **no licence file**, so it is all rights reserved.
> - **What not to do:** Special K, ReShade and OptiScaler inject into games. Study them to understand *why* anti-cheat flags injection, then design your app so it never needs it. See [[Anti-Cheat Compatibility Checklist]].
> - **Stale:** vibranceGUI (last 2024-12), vibrantLinux (2024-04), SteamTinkerLaunch (last commit 2025-07). lsfg-vk moved off GitHub to its own host.

## Use this note when

- You are starting a gaming utility and want to see how others call NVAPI, ADL, ETW or DDC/CI.
- You want to know which open-source tools are safe to learn from for an anti-cheat-friendly product.
- You need a licence answer before pulling a hardware library into a paid app.

Read something else when:
- You want display-colour (saturation, gamma, digital vibrance) API calls: [[Display Colour and Vibrance APIs]].
- You want the FPS counter code: [[FPS Counter and Frametime Capture with PresentMon]].
- You want desktop patterns (tray, settings, updater): [[Reference Repos - Windows Desktop Apps]].

## How an AI should use this note

- **Open it before writing any code that talks to a GPU driver, sensor, monitor or game process** for any gaming or hardware utility.
- **Sort by risk first, then licence.** Anything that injects into a game (Special K, ReShade, OptiScaler) is a "what not to do" reference, whatever its licence. Then apply the licence line: MIT = copy with notice; MPL (LibreHardwareMonitor) = use the NuGet unmodified; GPL or no licence (vibranceGUI) = read only; vendor SDKs (ADLX, IGCL) = read their agreement.
- **Prefer the official vendor API** (NVAPI headers, ADLX, IGCL) over a community wrapper for anything you ship, and check the driver version support on the day.
- **Check staleness.** vibranceGUI, vibrantLinux and SteamTinkerLaunch are stale; their API calls may target old drivers. Dates were checked on 2026-11-28.
- **Check the anti-cheat angle** against [[Anti-Cheat Compatibility Checklist]] before suggesting any technique, even from an MIT repo.
- **Cite like this:** "NVAPI DRS usage after Orbmu2k/nvidiaProfileInspector (MIT, checked 2026-11-28)".

## Quick pick

| Repo | Best for | Licence | Stack |
|---|---|---|---|
| [LibreHardwareMonitor/LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor) | CPU/GPU/board/storage sensors from C# | MPL-2.0 | C#, .NET; WinForms + Avalonia UIs |
| [Orbmu2k/nvidiaProfileInspector](https://github.com/Orbmu2k/nvidiaProfileInspector) | NVAPI driver profiles (DRS) from C# | MIT | C#, WPF |
| [NVIDIA/nvapi](https://github.com/NVIDIA/nvapi) | Official NVAPI headers and libs | MIT (per `License.txt`) | C headers |
| [juv/vibranceGUI](https://github.com/juv/vibranceGUI) | Per-game vibrance switching (ideas only) | **No licence file** | C#, WinForms |
| [libvibrant/vibrantLinux](https://github.com/libvibrant/vibrantLinux) | Linux saturation per program (ideas only) | GPL-3.0 | C++, Qt |
| [ValveSoftware/gamescope](https://github.com/ValveSoftware/gamescope) | Compositor colour pipeline, HDR, scaling | BSD-2-Clause (LICENSE) | C++, Vulkan, Wayland |
| [GameTechDev/PresentMon](https://github.com/GameTechDev/PresentMon) | Frametime capture via ETW, service + API | MIT | C++ |
| [CXWorld/CapFrameX](https://github.com/CXWorld/CapFrameX) | Frametime analysis app, overlay templates | MIT (LICENSE) | C#, WPF |
| [flightlessmango/MangoHud](https://github.com/flightlessmango/MangoHud) | Linux in-game overlay, config format | MIT | C++, Vulkan/OpenGL layer |
| [obsproject/obs-studio](https://github.com/obsproject/obs-studio) | Capture, encoders, plugin API (ideas only) | GPL-2.0 | C, C++, Qt |
| [CalcProgrammer1/OpenRGB](https://github.com/CalcProgrammer1/OpenRGB) | RGB device protocols, network SDK (ideas only) | GPL-2.0 | C++, Qt |
| [JosefNemec/Playnite](https://github.com/JosefNemec/Playnite) | Game library detection, plugin SDK | MIT | C#, WPF |
| [Blinue/Magpie](https://github.com/Blinue/Magpie) | Window upscaling, Lossless Scaling-style (ideas only) | GPL-3.0 | C++, WinUI 3 |
| [SunshineStream/Sunshine](https://github.com/SunshineStream/Sunshine) | Game streaming host (ideas only) | GPL-3.0 | C++ |
| [SpecialKO/SpecialK](https://github.com/SpecialKO/SpecialK) | What injection-based tuning looks like | GPL-3.0 | C++ |
| [crosire/reshade](https://github.com/crosire/reshade) | Graphics API hooking, add-on API | BSD-3-Clause | C++ |
| [optiscaler/OptiScaler](https://github.com/optiscaler/OptiScaler) | Upscaler swapping by DLL proxy | GPL-3.0 | C++ |
| [andrewmd5/Borderless-Gaming](https://github.com/andrewmd5/Borderless-Gaming) | Borderless window forcing (ideas only) | GPL-2.0 | C# |
| [sonic2kk/steamtinkerlaunch](https://github.com/sonic2kk/steamtinkerlaunch) | Steam/Proton launch wrapper (stale) | GPL-3.0 | Bash |
| [Rem0o/FanControl.Releases](https://github.com/Rem0o/FanControl.Releases) | UX reference only; **not open source** | Proprietary | C#, WPF (binary only) |
| [GPUOpen-LibrariesAndSDKs/ADLX](https://github.com/GPUOpen-LibrariesAndSDKs/ADLX) | AMD display and GPU control SDK (added 2026-11-28) | ADLX SDK License Agreement (read it) | C/C++, samples incl. C# and Python |
| [intel/drivers.gpu.control-library](https://github.com/intel/drivers.gpu.control-library) | Intel IGCL display/3D control (added 2026-11-28) | LICENSE file, type not confirmed | C header + wrapper |

## Licence notes specific to this note

| Licence | Here | For a paid closed app |
|---|---|---|
| MIT / BSD | nvidiaProfileInspector, nvapi, PresentMon, CapFrameX, MangoHud, Playnite, gamescope, ReShade | Copy with notice. Still check anti-cheat implications of *what* the code does |
| MPL-2.0 | LibreHardwareMonitor | Use the library unmodified (NuGet) freely; publish any changes to MPL files |
| GPL-2.0 / GPL-3.0 | OpenRGB, OBS, Magpie, Special K, Sunshine, OptiScaler, Borderless Gaming, vibrantLinux, SteamTinkerLaunch | Ideas only. Talking to a GPL program over a network protocol (OpenRGB SDK, obs-websocket) is the usual clean way to integrate |
| None | vibranceGUI | All rights reserved. Read, don't copy |
| Proprietary | FanControl | Its licence forbids reverse engineering. Look at screenshots and docs only |

Background: [[Open Source, Closed Source and Licences]].

---

## Group 1 — Hardware sensors and control

Read with: [[GPU Telemetry - Temps, Clocks and Power]], [[System Monitors and Hardware Tools Build Guide]], [[GPU Vendor Wrapper Design]].

### LibreHardwareMonitor/LibreHardwareMonitor

- **URL:** https://github.com/LibreHardwareMonitor/LibreHardwareMonitor
- **Licence:** MPL-2.0. Library use in a closed app is fine; changes to its files must be published.
- **Stack:** C#, .NET. `LibreHardwareMonitorLib` (the library), `LibreHardwareMonitor.Windows.Forms` (classic UI), and a newer `LibreHardwareMonitor.Avalonia` UI project.
- **Activity (2026-11):** commits up to 2026-11-11; latest release v0.9.6 (2026-02-14). About 9.5k stars.
- **What to study:**
  - `LibreHardwareMonitorLib/Hardware/` — one folder per device class: `Cpu/`, `Gpu/`, `Motherboard/`, `Memory/`, `Storage/`, `Network/`, `Battery/`, `Psu/`, `Controller/`, `PowerMonitor/`.
  - `Hardware/Gpu/NvidiaGpu.cs`, `AmdGpu.cs`, `IntelDiscreteGpu.cs`, `IntelIntegratedGpu.cs` — the vendor-wrapper pattern: one interface (`IHardware`, `ISensor`), one class per vendor. The same shape the vault recommends in [[GPU Vendor Wrapper Design]].
  - `Hardware/Computer.cs` — opening only the hardware groups you enable (`IsGpuEnabled`, etc.) so the app starts fast.
  - `Hardware/Mutexes.cs` — global named mutexes for the ISA bus, SMBus and PCI config space, shared with other monitoring tools so two programs don't read the same chip at once. Copy this idea if you ever touch SMBus.
  - `Hardware/RyzenSMU.cs`, `SMBios.cs`, `FirmwareTable.cs` — low-level reads.
  - `ISensor` / `IVisitor` — a visitor pattern to walk the sensor tree each tick.
- **What NOT to copy:** do not ship a kernel driver you did not vet. Low-level reads (SMBus, MSR) need a ring-0 driver; the long-used WinRing0 driver was flagged by Microsoft Defender as vulnerable in 2025, and tools moved to alternatives such as PawnIO (OpenRGB's README links PawnIO). Check LHM's current README and releases for which driver it uses before shipping it. If your app only needs GPU temps and clocks, use vendor APIs (NVAPI, ADLX, IGCL) instead and avoid a driver entirely.

### Orbmu2k/nvidiaProfileInspector

- **URL:** https://github.com/Orbmu2k/nvidiaProfileInspector
- **Licence:** MIT.
- **Stack:** C#, WPF, .NET.
- **Activity (2026-11):** commits up to 2026-10-13; Release v3.0.2.3 (2026-10-13). About 7.7k stars.
- **What to study:**
  - `nvidiaProfileInspector/Native` — P/Invoke into `nvapi64.dll` using NVAPI's `nvapi_QueryInterface` function IDs, and the DRS (driver settings) structs. The cleanest public C# NVAPI binding.
  - `nvidiaProfileInspector/Services` — reading and writing driver profiles, per-application profile lookup by exe name, import/export of profiles.
  - `CustomSettingNames.xml` and `Reference.xml` — a data file that maps setting IDs to names. Copy the idea: keep vendor IDs in data, not code.
  - `UI/` — a dense power-user settings grid.
- **What NOT to copy:** undocumented setting IDs as product features (they can change per driver). Note that digital vibrance is not a DRS profile setting; it uses the NVAPI display (DVC) calls — see [[Display Colour and Vibrance APIs]].

### NVIDIA/nvapi

- **URL:** https://github.com/NVIDIA/nvapi
- **Licence:** `License.txt` states MIT (SPDX header) for the headers and `nvapi*.lib` files.
- **Stack:** C headers + static libs.
- **Activity (2026-11):** commits up to 2026-11-10; no GitHub releases (tracks driver SDK drops).
- **What to study:** `nvapi.h` — function prototypes for display, DVC (digital vibrance), GPU thermal and clock queries, DRS. Use as the reference when writing your own C# P/Invoke layer.
- **What NOT to copy:** private or "undocumented" interface IDs found in forums; stick to the public header.

### CalcProgrammer1/OpenRGB (read only)

- **URL:** https://github.com/CalcProgrammer1/OpenRGB (a mirror; the main project lives on GitLab at gitlab.com/CalcProgrammer1/OpenRGB, which the repo's `.gitlab-ci.yml` reflects)
- **Licence:** GPL-2.0. **Do not copy.**
- **Stack:** C++, Qt.
- **Activity (2026-11):** commits up to 2026-11-28; release feed shows "OpenRGB Release 1.1" dated 2026-10-16.
- **What to study (ideas only):** `RGBController/` (one abstract controller for every device type — zones, LEDs, modes), `Controllers/` (hundreds of reverse-engineered device protocols), `i2c_smbus/` and `hidapi_wrapper/` (bus access), `NetworkClient.cpp` / `NetworkServer` (the SDK protocol), `Documentation/SMBusAccess.md`.
- **Integration route for a closed app:** talk to a running OpenRGB over its network SDK protocol instead of linking its code. Your app stays closed; OpenRGB stays GPL. See [[Hotkeys, Audio, Input and RGB]].
- **What NOT to copy:** code; SMBus writes on RAM without the shared mutex (can corrupt SPD).

### Rem0o/FanControl.Releases (not open source)

- **URL:** https://github.com/Rem0o/FanControl.Releases
- **Licence:** proprietary "Fan Control License Agreement": personal, non-commercial use; no modifying or reverse engineering.
- **Activity (2026-11):** V287 released 2026-11-27. About 21.5k stars.
- **What to study:** the README, screenshots and plugin docs as a **UX reference** for a hardware control app (curve editor, card layout). Nothing else.
- **What NOT to copy:** anything from the binaries.

**MSI Afterburner alternatives:** no maintained open-source Windows GPU overclocking app was confirmed as of 2026-11. Overclocking and voltage control go through vendor APIs (NVAPI, AMD ADLX) and are risky to ship. Treat this as **unverified** and see [[Performance Tweaks - Real vs Placebo]].

---

## Group 2 — Display, colour and vibrance

Read with: [[Display Colour and Vibrance APIs]], [[Blueprint - Build a Display Colour Utility]], [[Windows Display Settings Cookbook]], [[HDR, Monitors and Multi-Monitor]], [[Linux and Steam Deck Display and Colour Control]], [[Intel Arc Colour Control with IGCL]].

### GPUOpen-LibrariesAndSDKs/ADLX (AMD's official SDK; own licence)

- **URL:** https://github.com/GPUOpen-LibrariesAndSDKs/ADLX
- **Licence:** **ADLX SDK License Agreement** (a PDF in the repo root), not a standard open-source licence. Read the agreement before shipping anything built from its headers or samples. Checked 2026-11-28.
- **Stack:** C/C++ SDK with samples in C, C++, C#, Java and Python; Python bindings via `ADLXPybind` (`amd-adlx` package). The runtime ships with the AMD driver.
- **Activity (2026-11):** not archived; about 93 stars, 27 open issues. No release tag or date showed on the fetched page; check the commit history.
- **What to study:** `SDK/` (headers and the interface pattern: get a system object, then display and GPU services), `Samples/` (the Display category lists resolution, colour depth, refresh rate, FreeSync and custom resolutions), `SDKDoc/`, and a new `MCPs/` folder (AMD's MCP servers over ADLX). **Unconfirmed:** the fetched page did not list a saturation/vibrance sample, so check the display colour APIs in `SDK/` and [[Display Colour and Vibrance APIs]] before promising AMD vibrance.
- **What NOT to copy:** do not paste sample code into a closed app until the licence agreement says you may; call the SDK through your own wrapper ([[GPU Vendor Wrapper Design]]).

### intel/drivers.gpu.control-library (IGCL)

- **URL:** https://github.com/intel/drivers.gpu.control-library
- **Licence:** `LICENSE` and `License.txt` files are present, but the fetched page did not name the licence type. **Read the file before copying**, and keep `third-party-software.txt` in mind. Checked 2026-11-28.
- **Stack:** C header (`include/`), a wrapper library (`Source/`) and `Samples/` for IGCL 1.0, which replaces Intel's legacy CUISDK. The runtime ships with the Intel graphics driver.
- **Activity (2026-11):** not archived; about 92 stars, 113 commits. No release date showed on the fetched page.
- **What to study:** `include/` for the API surface (display, media and 3D controls), `Samples/` for call order. Read alongside [[Intel Arc Colour Control with IGCL]], which covers the colour calls this vault uses.
- **What NOT to copy:** nothing until the licence is read; prefer P/Invoke from your own C# wrapper.

### juv/vibranceGUI (read only, stale)

- **URL:** https://github.com/juv/vibranceGUI
- **Licence:** **no licence file** in the repo. Legally all rights reserved. Read only.
- **Stack:** C#, WinForms, .NET Framework.
- **Activity:** last commit and release v2.5.0 on 2024-12-20. Treat as unmaintained.
- **What to study (ideas only):** `vibrance.GUI/NVIDIA` (NVAPI DVC calls), `vibrance.GUI/AMD` (AMD saturation path), `vibrance.GUI/common` (foreground-window watcher that switches vibrance when a listed game takes focus). This is the closest public example of a per-game colour switcher and a good map of the feature set users of that kind of tool expect.
- **What NOT to copy:** code (no licence); polling the foreground window on a fast timer (use `SetWinEventHook` with `EVENT_SYSTEM_FOREGROUND` — see [[Game Detection and Per-Game Profiles]]).

### libvibrant/vibrantLinux (read only, stale)

- **URL:** https://github.com/libvibrant/vibrantLinux
- **Licence:** GPL-3.0.
- **Stack:** C++, Qt; uses the libvibrant library (NVIDIA DVC on X11, CTM on other drivers).
- **Activity:** last commit and release v2.2.0 on 2024-04-15.
- **What to study (ideas only):** per-program saturation rules on Linux, and why X11 vs Wayland matters for colour control.
- **What NOT to copy:** code; assumptions that only hold on X11.

### ValveSoftware/gamescope

- **URL:** https://github.com/ValveSoftware/gamescope
- **Licence:** LICENSE file is BSD-2-Clause (Valve and NVIDIA copyright). GitHub shows NOASSERTION, probably because of bundled third-party parts; check headers of files you copy.
- **Stack:** C++, Vulkan, Wayland, DRM/KMS.
- **Activity (2026-11):** commits up to 2026-11-27; 3.16.30.2 (2026-11-11).
- **What to study:** `src/color_helpers.cpp` (colour pipeline maths: gamut, tone mapping, saturation-like adjustments the Steam Deck exposes), `src/edid.cpp` (parsing and patching EDID), `src/Backends/` (DRM, headless, nested), `src/mangoapp.cpp` (how MangoHud is shown without injection), `src/docs/`.
- **What NOT to copy:** Linux-specific DRM paths into a Windows app; use them for maths and ideas.

### Blinue/Magpie (read only)

- **URL:** https://github.com/Blinue/Magpie
- **Licence:** GPL-3.0. **Do not copy.**
- **Stack:** C++, WinUI 3 settings UI, Direct3D 11 effects.
- **Activity (2026-11):** commits up to 2026-11-28; v0.13.0 (2026-10-17). About 16.6k stars.
- **What to study (ideas only):** the open-source answer to Lossless Scaling — capture a window, scale it with shaders (`src/Effects`), and present it full screen without touching the game process. `src/Magpie.Core` (capture and scaling engine), `src/Magpie` (WinUI 3 app shell and settings), `src/Updater` (its own updater), `src/TouchHelper`. Proof that a big gaming utility can stay outside the game.
- **What NOT to copy:** code. Frame generation claims: capture-based frame generation adds latency; be honest in marketing.

**lsfg-vk** (a Linux Vulkan layer for Lossless Scaling's frame generation) **moved off GitHub**: the `PancakeTAS/lsfg-vk` repo now holds only a README pointing to lsfg-vk.dev and an archive host. Licence not confirmed from GitHub. **Unverified**; do not rely on it.

---

## Group 3 — Frame timing, FPS counters and overlays

Read with: [[FPS Counter and Frametime Capture with PresentMon]], [[Overlays, FPS Counters and Anti-Cheat Safety]], [[Crosshair Overlay Without Injection]], [[Overlays, Widgets and Desktop Skins Build Guide]].

### GameTechDev/PresentMon

- **URL:** https://github.com/GameTechDev/PresentMon
- **Licence:** MIT.
- **Stack:** C++; ETW (Event Tracing for Windows) consumer; a service, a C API and Intel's overlay app.
- **Activity (2026-11):** commits up to 2026-11-22; v2.6.1 (2026-11-03). About 2.7k stars.
- **What to study:**
  - `PresentData/` — the core: `PresentMonTraceSession.cpp` (starting an ETW session), `PresentMonTraceConsumer.cpp` (turning DXGI/D3D/DWM events into present records), `GpuTrace.cpp`, `NvidiaTraceConsumer.cpp`, `ETW/` event definitions. This is how you measure FPS **without injecting** into the game.
  - `PresentMon/` — the console capture tool (`README-ConsoleApplication.md`).
  - `IntelPresentMon/` — the service and API (`README-Service.md`) that lets several apps share one capture. For a C# app, calling the service API or running the console tool and parsing CSV is simpler than porting the ETW code.
  - `README-CaptureApplication.md` — metric definitions (frame time, displayed time, click-to-photon style latency).
- **What NOT to copy:** nothing to avoid licence-wise. Note that ETW sessions need admin or membership of the Performance Log Users group; design for that.

### CXWorld/CapFrameX

- **URL:** https://github.com/CXWorld/CapFrameX
- **Licence:** LICENSE file is MIT (2018–2026 DevTechProfile). GitHub shows NOASSERTION; check bundled third-party folders.
- **Stack:** C#, WPF, .NET; uses PresentMon for capture.
- **Activity (2026-11):** commits up to 2026-11-11; CapFrameX v1.9.2 (2026-11-11).
- **What to study:** `source/` (capture service wrapping PresentMon, statistics like 1% and 0.1% lows, charting), `overlay-templates/` (overlay layouts as data), `pmcreader-plugin/` (plugin for a power-measurement device), `PORTABLE_MODE.md` and `portable.json.sample` (a clean portable-mode switch), `AGENTS.md` / `CLAUDE.md` (agent instructions).
- **What NOT to copy:** its overlay route through a third-party overlay engine if you want a self-contained app; check how it renders before relying on it.

### flightlessmango/MangoHud

- **URL:** https://github.com/flightlessmango/MangoHud
- **Licence:** MIT.
- **Stack:** C++, Vulkan layer + OpenGL hooks, Dear ImGui; Linux first.
- **Activity (2026-11):** commits up to 2026-11-28; v0.8.5-rc1 (2026-11-25). About 9.3k stars.
- **What to study:** `src/config.cpp` (a simple `key=value` config with per-game files — a nice user-editable format), `src/hud_elements.cpp` (modular HUD rows), `src/fps_limiter.h`, `src/gpu_fdinfo.cpp` and `amdgpu.cpp` (Linux GPU stats), `src/win/` (partial Windows support).
- **What NOT to copy:** the in-process layer approach on Windows; on Windows that is injection and is the thing anti-cheat watches.

### obsproject/obs-studio (read only)

- **URL:** https://github.com/obsproject/obs-studio
- **Licence:** GPL-2.0. **Do not copy.**
- **Stack:** C core (`libobs`), C++/Qt frontend, many plugins.
- **Activity (2026-11):** commits up to 2026-11-28; OBS Studio 33.0.3 (2026-11-22). About 80k stars.
- **What to study (ideas only):** `libobs/` (sources, scenes, outputs), `plugins/win-capture` (window, display and game capture — game capture uses a graphics hook that anti-cheat vendors explicitly allow for OBS; your unknown app will not get that trust), `plugins/obs-nvenc` and `obs-qsv11` (hardware encoders), `plugins/win-wasapi` (audio capture), `docs/sphinx` (plugin API docs).
- **Integration route for a closed app:** obs-websocket (built into OBS) — control scenes or read stats over a WebSocket without linking GPL code. See [[Launchers, Capture and Integrations]].
- **What NOT to copy:** code; the graphics hook approach.

---

## Group 4 — Launchers, libraries and integrations

Read with: [[Game Detection and Per-Game Profiles]], [[Per-Game Profile Data Model and UI]], [[Launchers, Capture and Integrations]].

### JosefNemec/Playnite

- **URL:** https://github.com/JosefNemec/Playnite
- **Licence:** MIT.
- **Stack:** C#, WPF, .NET.
- **Activity (2026-11):** commits up to 2026-11-18; 10.65 (2026-11-19). About 14.6k stars.
- **What to study:**
  - `source/PlayniteSDK` — a clean plugin SDK: `IPlayniteAPI`, `LibraryClient`, `MetadataProvider`, `Plugins/`, `Events/`. Copy the shape for your own extension points.
  - Library plugins (Steam, Epic, GOG and others, found under the source tree and extension repos) — how to find installed games from launcher manifests and registry keys. This is exactly what per-game profiles need.
  - `source/Playnite.DesktopApp` and `source/Playnite.FullscreenApp` — two UIs (desktop and controller-friendly "big picture") over one core.
  - `source/Playnite/` — the core database and settings.
- **What NOT to copy:** scraping launcher web APIs with user tokens; stick to local manifests.

### SunshineStream/Sunshine (read only)

- **URL:** https://github.com/SunshineStream/Sunshine (old `LizardByte/Sunshine` redirects here)
- **Licence:** GPL-3.0.
- **Stack:** C++; DXGI desktop duplication, NVENC/AMF/QSV encoders, web config UI.
- **Activity (2026-11):** commits and a release on 2026-11-28. About 44k stars.
- **What to study (ideas only):** a tray-plus-local-web-UI design for configuring a background service; capture and encode pipeline; pairing flow with PINs.
- **What NOT to copy:** code.

### andrewmd5/Borderless-Gaming (read only)

- **URL:** https://github.com/andrewmd5/Borderless-Gaming (old `Codeusa/Borderless-Gaming` redirects here)
- **Licence:** GPL-2.0.
- **Stack:** C#.
- **Activity:** v9.6.0 and last commit on 2025-09-05.
- **What to study (ideas only):** forcing a window borderless and full-screen from outside the process with `SetWindowLong` and `SetWindowPos`, and a per-game list. See [[Window Management for Desktop Apps]].
- **What NOT to copy:** code.

### sonic2kk/steamtinkerlaunch (read only, stale)

- **URL:** https://github.com/sonic2kk/steamtinkerlaunch
- **Licence:** GPL-3.0.
- **Stack:** Bash.
- **Activity:** last commit 2025-07-14; last tagged release v12.12 on 2023-03-14. Treat as stale.
- **What to study:** how a Steam launch-option wrapper (`%command%`) chains tools like gamescope and MangoHud on Linux/Steam Deck.
- **What NOT to copy:** code; a 20k-line Bash script as an architecture.

---

## Group 5 — Injection-based tools: what NOT to do (for a paid utility)

Read with: [[Anti-Cheat Compatibility Checklist]], [[Overlays, FPS Counters and Anti-Cheat Safety]], [[Performance Tweaks - Real vs Placebo]].

These are excellent projects. They are listed so an AI understands the technique and **does not reproduce it** in a product meant to run next to competitive games.

### SpecialKO/SpecialK

- **URL:** https://github.com/SpecialKO/SpecialK
- **Licence:** GPL-3.0.
- **Stack:** C++, Dear ImGui.
- **Activity (2026-11):** commits up to 2026-11-26; "Special K v 26.10.10" (2026-10-16).
- **What it shows:** `src/injection/` (global and local injection), `src/render/` (D3D9/11/12, Vulkan, OpenGL hooks), `src/hooks.cpp`, `src/framerate.cpp` (frame pacing and limiter), `src/osd/` and `src/widgets/` (in-game overlay), `src/storefront/` (Steam/Epic integration), `src/update/`.
- **Why not for you:** it lives inside the game process. Kernel anti-cheats (Vanguard, EAC, BattlEye, Ricochet) treat unknown injected DLLs as cheats. Special K itself warns users about online games. A colour, overlay or FPS tool must never need this.

### crosire/reshade

- **URL:** https://github.com/crosire/reshade
- **Licence:** BSD-3-Clause (copy-friendly, but see below).
- **Stack:** C++; hooks D3D9/10/11/12, OpenGL, Vulkan, OpenXR/OpenVR.
- **Activity (2026-11):** commits up to 2026-11-27; v6.8.0 (2026-08-02).
- **What it shows:** `source/d3d11`, `source/d3d12`, `source/vulkan`, `source/dxgi` (per-API proxies), `source/addon_manager.cpp` and `addon.hpp` (an add-on API so others extend ReShade without forking), `source/effect_*` (its own shader language compiler).
- **Why not for you:** even though the licence allows copying, the *technique* (proxy DLL in the game folder, API hooking) is what anti-cheat detects. ReShade limits some features (such as depth access or add-ons) in online games for this reason — check its current docs for the exact rules. A colour filter for gamers is safer through the driver (NVAPI DVC, AMD, IGCL) or Windows colour management.

### optiscaler/OptiScaler

- **URL:** https://github.com/optiscaler/OptiScaler
- **Licence:** GPL-3.0.
- **Activity (2026-11):** commits up to 2026-11-27; v0.9.5 (2026-11-21). About 13.1k stars.
- **What it shows:** swapping DLSS/FSR/XeSS by placing proxy DLLs next to the game.
- **Why not for you:** DLL proxying in game folders is injection; online games may ban it.

**Lesson in one line:** if the feature needs code inside the game, it is not a feature for a solo dev's paid utility. Do it from outside (driver API, ETW, capture, window management) or not at all.

---

## Decision guide

| If you need… | Study | Licence route |
|---|---|---|
| GPU temps / clocks in C# | LHM `Hardware/Gpu`, nvapi header | LHM NuGet (MPL, unmodified) or your own NVAPI/ADLX P/Invoke |
| Per-game NVIDIA driver settings | nvidiaProfileInspector `Native/`, `Services/` | MIT, copy with notice |
| Digital vibrance | nvapi.h DVC functions; vibranceGUI for feature ideas | Write your own P/Invoke |
| FPS / frametimes | PresentMon `PresentData/`, `IntelPresentMon/` | MIT; or call the service |
| Frametime stats UI | CapFrameX `source/` | MIT |
| Installed games list | Playnite library plugins and `PlayniteSDK` | MIT |
| RGB control | OpenRGB network SDK | Talk over TCP, don't link |
| OBS control | obs-websocket | Talk over WebSocket, don't link |
| Window upscaling | Magpie (ideas) | Write your own |
| Steam Deck / Linux colour | gamescope `color_helpers.cpp` | BSD-2, copy with notice |

## Worked example

**Task:** build a hardware-monitor tray tool that shows GPU temperature, clocks and per-game FPS on NVIDIA, AMD and Intel cards without touching game processes, and decide what to read.

1. **Sensors first:** the `LibreHardwareMonitorLib` NuGet (MPL-2.0, used unmodified) and its `Hardware/Gpu` folder for how readings are grouped. Check which kernel driver the version you ship uses before release ([[GPU Telemetry - Temps, Clocks and Power]]).
2. **NVIDIA extras:** the `NVIDIA/nvapi` headers (MIT) for thermal and clock queries, and Orbmu2k/nvidiaProfileInspector (MIT) for how a C# app loads NVAPI and marshals structs. Copying its P/Invoke patterns is allowed with the notice.
3. **AMD:** ADLX `SDK/` and `Samples/` under the ADLX SDK License Agreement. Confirm the performance-monitoring interface works on the target driver before promising AMD support.
4. **Intel:** IGCL `include/`; read the licence file first.
5. **Wrap all three** behind one interface ([[GPU Vendor Wrapper Design]]) so the UI does not care about the vendor.
6. **FPS without injection:** PresentMon (MIT, ETW) through a small elevated helper or the PresentMon service; CapFrameX `source/` for how to present frametime stats ([[FPS Counter and Frametime Capture with PresentMon]]).
7. **Which game is running:** foreground detection with `SetWinEventHook` (`EVENT_SYSTEM_FOREGROUND`) plus the process name, from outside the game; Playnite's library plugins for mapping executables to game names ([[Game Detection and Per-Game Profiles]]). The Group 5 entries show why it must never inject ([[Anti-Cheat Compatibility Checklist]]).

---

## How to use these references (quality bar)

Gaming utilities run next to anti-cheat, kernel drivers and other people's games, so a bad copy can get users banned or blue-screened. Check each line:

- [ ] **No injection, hooking or game-memory access** comes from a reference into a utility meant for online games. Group 5 and AntiMicroX-style input remapping need a careful anti-cheat review ([[Anti-Cheat Compatibility Checklist]]).
- [ ] **Driver status checked.** A reference that depends on a kernel driver (ViGEmBus, WinRing0-era sensor drivers) must be checked for retirement, signing and vulnerable-driver block lists before you build on it. ViGEmBus was archived on 2023-11-02 and its README says the project is retired.
- [ ] **Repo health checked** (`repo_health.py` in [[Reference Repos - Backends and APIs]]). On 2026-12-01 the widely used `schmaldeo/DS4Windows` fork was archived (last push 2026-03-05).
- [ ] **Copyleft respected.** Most utilities in this space are GPL-3.0 (Sunshine, Moonlight, Heroic, AntiMicroX, DS4Windows); OpenTabletDriver is LGPL-3.0. Study, do not paste into a paid closed app.
- [ ] **Measured overhead.** A tray utility should idle under 1% CPU and ~100 MB RAM; polling loops must back off when nothing changes.
- [ ] **Vendor SDK terms read** (NVAPI, ADLX, IGCL) before shipping.

What great looks like: a utility that reads hardware through documented, signed vendor APIs or a maintained library, never touches game processes, survives driver updates, explains every permission it needs, and lists every third-party component in its notices.

## More references (added 2026-12-01)

Checked 2026-12-01 via the GitHub API (licence, archived flag, last push) and repo tree pages.

| Repo | Best for | Licence | Stack | Last push |
|---|---|---|---|---|
| `moonlight-stream/moonlight-qt` | Game-streaming client: decode, render, input, gamepad handling, latency | GPL-3.0 (read only) | C++, Qt, SDL | 2026-11-30 |
| `OpenTabletDriver/OpenTabletDriver` | Cross-platform user-mode device driver in C#: daemon + UI + plugins + per-OS native layers | LGPL-3.0 | C#/.NET | 2026-11-30 |
| `Heroic-Games-Launcher/HeroicGamesLauncher` | Sleek Electron game launcher (Epic, GOG, Amazon) | GPL-3.0 (read only) | Electron, React, TypeScript | 2026-11-30 |
| `AntiMicroX/antimicrox` | Map gamepad input to keyboard/mouse, auto-profiles per app | GPL-3.0 (read only) | C++, Qt, SDL | 2026-12-01 |
| `schmaldeo/DS4Windows` | DualShock/DualSense to XInput mapping | GPL-3.0 | C# | **Archived** (last push 2026-03-05) |
| `nefarius/ViGEmBus` | Virtual Xbox/DS4 controller kernel driver | BSD-3-Clause | C/C++ driver | **Archived 2023-11-02, retired** |

### Moonlight (read only)
- **Folders (`app/`):** `streaming/` (video decode and audio), `gui/` (QML UI), `settings/`, `backend/` (host discovery and pairing), `cli/`, `shaders/`; plus `AntiHooking/`.
- **Learn by reading:** how a latency-critical client separates decode, render and input threads; controller hot-plug through SDL; a QML UI that works with a gamepad as well as a mouse. Pair with Sunshine (the host side, Group 4).

### OpenTabletDriver
- **Folders:** `OpenTabletDriver.Daemon` (background service), `OpenTabletDriver.Desktop` (shared app logic), `OpenTabletDriver.UX` with `UX.Wpf`, `UX.Gtk`, `UX.MacOS` front-ends, `OpenTabletDriver.Native.Windows/Linux/MacOS`, `OpenTabletDriver.Configurations` (one JSON per supported device), `OpenTabletDriver.Analyzers` (Roslyn analyzers), `OpenTabletDriver.Tests`, `OpenTabletDriver.Benchmarks`.
- **Learn:** the daemon + UI split with IPC, device support as data files instead of code, a plugin API, and per-OS native layers behind one interface — the same shape a cross-platform peripheral utility needs ([[IPC and Background Workers]]).
- **Licence:** LGPL-3.0. Using its libraries as separate, replaceable assemblies is generally possible; copying its source into your app makes that code LGPL. Read the licence before relying on either.

### Heroic Games Launcher (read only)
- **Folders (`src/`):** `backend/` (main process: store integrations, downloads, Wine/Proton handling), `frontend/` (React UI), `preload/`, `common/` (shared types). Root has `AGENTS.md`, `e2e/`, `electron-builder.yml`, and `signatures/`.
- **Learn by reading:** a clean main/preload/renderer split with typed IPC, a polished library grid, download queues with progress, and how a launcher wraps external CLIs (legendary, gogdl) rather than reimplementing stores. A good sleek-UI reference for a game library app ([[Sleek Desktop App UI References]]).

### AntiMicroX (read only)
- **Folders (`src/`):** `gamecontroller/`, `joybuttontypes/`, `eventhandlers/` (per-OS input injection), `sensors/` (gyro), `xml/` (profile files), `autoprofilewatcher.cpp` (switch profiles when an app gains focus).
- **Learn:** profile files per game, auto-switching on focus — the same pattern as [[Game Detection and Per-Game Profiles]].
- **Warning:** synthetic keyboard/mouse input can be flagged by anti-cheat and is banned in some competitive games. Say so in the UI.

### DS4Windows and ViGEmBus (history lessons)
- Both show the risk of building a product on a single community-maintained kernel driver: ViGEmBus was retired (end-of-life statement linked from its README), and DS4Windows forks depending on it lost their base. For a new controller utility in 2026, prefer user-mode APIs (`Windows.Gaming.Input`, SDL, HID) and check whether a virtual-controller driver is really needed.

## Code: read controllers and battery level without a driver

Not run — check before use. C# on .NET with a Windows TFM (for example `net9.0-windows10.0.19041.0`) so the WinRT `Windows.Gaming.Input` API is available.

```csharp
using Windows.Gaming.Input;

// Gamepad.Gamepads fills asynchronously; subscribe before reading.
Gamepad.GamepadAdded += (_, pad) => Console.WriteLine("Gamepad connected");
Gamepad.GamepadRemoved += (_, pad) => Console.WriteLine("Gamepad removed");

using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5)); // a battery monitor does not need 60 Hz
while (await timer.WaitForNextTickAsync())
{
    foreach (var pad in Gamepad.Gamepads)
    {
        var report = pad.TryGetBatteryReport();
        string battery = "unknown";
        if (report?.RemainingCapacityInMilliwattHours is int now &&
            report.FullChargeCapacityInMilliwattHours is int full && full > 0)
        {
            battery = $"{100 * now / full}% ({report.Status})";
        }
        var reading = pad.GetCurrentReading();
        Console.WriteLine($"Battery {battery}; A pressed: {reading.Buttons.HasFlag(GamepadButtons.A)}");
    }
}
```

Quality notes: poll slowly for status, use events for connect/disconnect, and treat a missing battery report as "wired or unknown", not 0%. Reading input while another app has focus may not work with this API (unverified for current Windows builds) — fine for a battery monitor, not for a remapper.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Recommending ViGEmBus or an archived DS4Windows fork as a dependency for a new product | Both archived (2023-11-02 and 2026 respectively); design without a third-party kernel driver or find a maintained, signed alternative |
| Bundling a vulnerable signed driver (WinRing0-style) for sensor access | Use LibreHardwareMonitor's current approach and check Microsoft's vulnerable driver block list |
| Copying overlay or injection code (Special K, ReShade) into a utility for online games | Read-only reference; use out-of-process methods |
| Pasting GPL code (Moonlight, Heroic, AntiMicroX) into a paid closed utility | Study, then write your own |
| Treating LGPL as "free to copy" | Linking a separate library is one thing; copying source makes it LGPL |
| Polling sensors and controllers at 60 Hz in a tray app | Event-driven where possible; 1–5 s polling for status |
| Assuming one vendor's GPU API covers all cards | Wrap NVAPI, ADLX and IGCL behind one interface |
| Synthetic input in competitive games without a warning | Warn users and offer a per-game disable list |

## Second worked example: a controller battery and profile tray app

**Task:** a small paid Windows tray app that shows controller battery levels, warns at 15%, and switches a per-game "controller profile" (dead zones and vibration strength hints shown to the user) when a game starts.

1. **Controller access:** the `Windows.Gaming.Input` code above; no virtual driver. ViGEmBus and DS4Windows are history lessons, not dependencies.
2. **Tray shell:** EarTrumpet or Twinkle Tray patterns from [[Reference Repos - Windows Desktop Apps]] (tray flyout, startup task, single instance).
3. **Game detection:** foreground hook plus process name, mapped to profiles like AntiMicroX's `autoprofilewatcher` (read only, GPL) and Playnite's library data.
4. **Profiles as data:** one JSON per game, like OpenTabletDriver's `Configurations/` folder — easy to share and validate.
5. **Notifications:** a Windows toast at 15% and 5%, rate-limited to once per session per controller.
6. **Quality bar:** idle CPU under 1%, no admin rights, nothing injected into games, notices for every MIT/LGPL component, and an "anti-cheat safe" statement in the store listing backed by the design.

## Pitfalls

- **Copying from a repo with no licence.** vibranceGUI has none; that means no rights. Fix: read for ideas, write your own.
- **Using a GPL tool's code because "it's only the NVAPI struct".** OpenRGB, Magpie and Special K are GPL. Fix: take struct layouts from NVIDIA's MIT `nvapi.h` instead.
- **Shipping a vulnerable kernel driver.** Old WinRing0 copies trigger Defender and give attackers ring-0. Fix: prefer vendor user-mode APIs; if you must read SMBus/MSR, use a maintained, signed driver and read [[Antivirus False Positives]].
- **Learning anti-cheat safety from injection tools.** Special K, ReShade, OptiScaler and MangoHud-on-Windows all run inside the game. Fix: outside-only design; see [[Anti-Cheat Compatibility Checklist]].
- **Trusting stale repos.** vibranceGUI (2024-12), vibrantLinux (2024-04), SteamTinkerLaunch (2025-07). Driver APIs and Windows display behaviour changed since. Fix: re-test each API on current drivers.
- **Following moved projects by old names.** Sunshine moved to `SunshineStream`, Borderless Gaming to `andrewmd5`, lsfg-vk off GitHub entirely, OpenRGB's main home is GitLab. Fix: use the URLs here and confirm the canonical home before filing issues.
- **ETW needs rights.** PresentMon-style capture fails without admin or Performance Log Users. Fix: a small elevated helper or the PresentMon service, see [[IPC and Background Workers]].
- **Assuming FanControl is open source because it is on GitHub.** It is a releases-only repo with a restrictive licence. Fix: check for source and a licence before studying.

## FAQ

**Can a new controller utility depend on ViGEmBus?**
Not safely. It was archived on 2023-11-02 and its README says the project is retired. Design around user-mode APIs unless a virtual controller is essential.

**Which repo shows a daemon + UI split for a device tool in C#?**
OpenTabletDriver (LGPL-3.0): `Daemon`, `Desktop`, `UX.Wpf/Gtk/MacOS`, per-OS native layers, device configs as JSON.

**Is there a sleek open-source game launcher to study?**
Heroic Games Launcher (Electron, React; GPL-3.0, read only) and Playnite (Group 4).

**Can I reuse vibranceGUI's code?**
No. It has no licence file, so it is all rights reserved. Learn the approach and write your own.

**Can I ship LibreHardwareMonitor in a paid app?**
Yes, as the `LibreHardwareMonitorLib` NuGet under MPL-2.0. If you change its own files you must publish those changes; your code stays closed. Check which kernel driver it uses before shipping.

**Is ReShade safe to learn from for a colour filter?**
Learn from it, but do not use its technique. DLL proxying and API hooking are what anti-cheat detects. Use the driver APIs or Windows colour management instead.

**What is the cleanest way to read FPS without injecting?**
PresentMon (MIT), which reads ETW events from outside the game. CapFrameX shows a full C# app built on it.

**Are ADLX and IGCL open source?**
They are public on GitHub but come with their own licence terms (ADLX SDK License Agreement; IGCL's LICENSE file). Read them before copying sample code.

**Is there an open-source MSI Afterburner alternative?**
Not one confirmed as maintained in 2026-11. Overclocking goes through vendor APIs and is risky to ship.

**How do I avoid shipping a vulnerable kernel driver?**
Use vendor APIs for GPU data. If you need SMBus/MSR reads, check what LibreHardwareMonitor and OpenRGB currently use (WinRing0 was flagged in 2025; PawnIO is the replacement they point to).

## Unverified / changes fast

- Which ring-0 driver current LibreHardwareMonitor builds use (WinRing0 replacement status) was not confirmed from its README.
- OpenRGB "Release 1.1" date comes from the GitHub mirror's release feed; check GitLab for the canonical release.
- No maintained open-source Windows overclocking app (Afterburner alternative) was confirmed.
- lsfg-vk's new home, licence and status were not checked beyond the GitHub README pointer.
- ReShade's exact online-game restrictions change per version; check its site.
- Anti-cheat policies on OBS, ReShade and overlays change; check each vendor's current list.
- Whether `Windows.Gaming.Input` delivers input to a background (unfocused) desktop app on current Windows builds — **unverified**; battery reports are not affected.
- OpenTabletDriver's LGPL obligations for a closed app that loads its assemblies — summarised, not legal advice.
- Whether a maintained successor to ViGEmBus exists — not checked.

## Sources

All checked on 2026-11-28 (repo page, tree listing, `commits.atom`, `releases.atom`, raw LICENSE):

- https://github.com/GPUOpen-LibrariesAndSDKs/ADLX — repo page only (licence agreement PDF, folders, sample categories); added in the 2026-11-28 expansion.
- https://github.com/intel/drivers.gpu.control-library — repo page only (folders, licence files present); added in the 2026-11-28 expansion.

- https://github.com/LibreHardwareMonitor/LibreHardwareMonitor — MPL-2.0; `LibreHardwareMonitorLib/Hardware` and `Gpu/` listings; v0.9.6 2026-02-14.
- https://github.com/Orbmu2k/nvidiaProfileInspector — MIT; folder list; v3.0.2.3 2026-10-13.
- https://github.com/NVIDIA/nvapi — `License.txt` MIT; commits 2026-11-10.
- https://github.com/juv/vibranceGUI — no licence file; folders; v2.5.0 2024-12-20.
- https://github.com/libvibrant/vibrantLinux — GPL-3.0; v2.2.0 2024-04-15.
- https://github.com/ValveSoftware/gamescope — LICENSE BSD-2-Clause; `src/` list; 3.16.30.2.
- https://github.com/Blinue/Magpie — GPL-3.0; `src/` list; v0.13.0.
- https://github.com/PancakeTAS/lsfg-vk — README says the project moved to lsfg-vk.dev.
- https://github.com/GameTechDev/PresentMon — MIT; `PresentData/` list; v2.6.1.
- https://github.com/CXWorld/CapFrameX — LICENSE MIT; root list; v1.9.2.
- https://github.com/flightlessmango/MangoHud — MIT; `src/` list; v0.8.5-rc1.
- https://github.com/obsproject/obs-studio — GPL-2.0; `plugins/` list; 33.0.3.
- https://github.com/CalcProgrammer1/OpenRGB — GPL-2.0; root list; README links PawnIO.
- https://github.com/JosefNemec/Playnite — MIT; `source/PlayniteSDK` list; 10.65.
- https://github.com/SunshineStream/Sunshine — GPL-3.0; redirect from LizardByte.
- https://github.com/andrewmd5/Borderless-Gaming — GPL-2.0; v9.6.0 2025-09-05.
- https://github.com/sonic2kk/steamtinkerlaunch — GPL-3.0; last commit 2025-07-14.
- https://github.com/SpecialKO/SpecialK — GPL-3.0; `src/` list.
- https://github.com/crosire/reshade — BSD-3-Clause; `source/` list; v6.8.0.
- https://github.com/optiscaler/OptiScaler — GPL-3.0; v0.9.5.
- https://github.com/Rem0o/FanControl.Releases — proprietary licence text; V287.

Added 2026-12-01:
- GitHub API metadata for moonlight-qt, OpenTabletDriver, HeroicGamesLauncher, antimicrox, schmaldeo/DS4Windows (archived), nefarius/ViGEmBus (archived 2023-11-02); `LizardByte/Sunshine` confirmed to redirect to `SunshineStream/Sunshine`.
- ViGEmBus README — "this project has been retired" banner and link to the end-of-life statement.
- Tree pages: moonlight-qt `app/`, OpenTabletDriver root, Heroic `src/`, AntiMicroX `src/`.
- Microsoft Learn: `Windows.Gaming.Input.Gamepad` and `Windows.Devices.Power.BatteryReport` (API names used in the code; from the WinRT reference, not re-read on 2026-12-01).

## Related

- [[Reference Repos - Windows Desktop Apps]]
- [[Display Colour and Vibrance APIs]]
- [[Blueprint - Build a Display Colour Utility]]
- [[FPS Counter and Frametime Capture with PresentMon]]
- [[GPU Telemetry - Temps, Clocks and Power]]
- [[GPU Vendor Wrapper Design]]
- [[Game Detection and Per-Game Profiles]]
- [[Anti-Cheat Compatibility Checklist]]
- [[Overlays, FPS Counters and Anti-Cheat Safety]]
- [[IPC and Background Workers]] · [[Sleek Desktop App UI References]]
- [[Gaming Utility Teardowns]]
- [[Template - WPF Tray Utility]]
- [[Open Source, Closed Source and Licences]]
