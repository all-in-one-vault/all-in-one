---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, gaming, peripherals]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of the hardware companion apps gamers install with mice, keyboards and GPUs — Razer Synapse 4, Logitech G HUB, Corsair iCUE, SteelSeries GG, ASUS Armoury Crate, MSI Afterburner + RTSS and SignalRGB/OpenRGB — mostly as lessons in what makes users love or hate a background gaming app — plus the lighter challengers (Wooting, VIA/Vial web configurators, Keychron Launcher, 8BitDo, Wave Link), a 10-point quality bar for hardware companions, WebHID, foreground-watcher and idle-measurement recipes, and Roblox/Discord adaptations."
use-when: ["building a gaming utility that runs in the background", "designing per-game profiles, macros or RGB sync", "deciding whether to require an account", "avoiding the bloat and startup complaints vendor suites get", "planning a lightweight alternative to a hated vendor app"]
level: intermediate
stack: [windows, hid, rgb, rtss, wmi]
---

# Peripheral and Hardware Suite Teardowns

> [!summary] TL;DR
> - Vendor suites exist to sell hardware, so their software is **free** — and often **bloated**: many services, big installs, logins, ads for other products. That is the opening for a lightweight indie tool.
> - What users *love*: **per-game profiles that switch automatically**, **onboard memory** (settings live on the device, no app needed), **one app for all devices**, and **web/no-install control** (Razer Synapse Web — v).
> - What users *hate* (gk, widely reported): forced accounts, slow startup, background CPU, updates that reset settings, uninstallers that leave services behind.
> - **MSI Afterburner + RTSS** is the counter-example: tiny, free, no account, decades of trust — and the overlay standard other tools integrate with.
> - **Open alternatives** (OpenRGB, SignalRGB) win users purely by being "one app instead of five".
> - For any background gaming utility (audio switcher, RGB, display, macros): copy **auto-switching profiles, a tray-first UI and onboard-style "it keeps working when closed"**; avoid every bloat pattern below.

## Use this note when
- You are building a background gaming utility (display colour, performance, RGB, macros, audio).
- You need a list of the complaints to design against.
- You want to integrate with RGB or overlay ecosystems.
- **Read instead:** [[Gaming Utility Teardowns]] for vibranceGUI, AMD Adrenalin, Process Lasso, Razer Cortex and Playnite; [[Hotkeys, Audio, Input and RGB]] for the code; [[Gaming Companion and Creator Economy Teardowns]] for NVIDIA App and Xbox Game Bar.

**Block order:** What it is · Who uses it · Business model & price (2026-11) · Core loop · Hook features (with psychology) · Onboarding · UI look · Tech stack · What to steal · What to avoid. Marks: (v) verified on the vendor page on 2026-11-27, (gk) general knowledge, (3p) third-party, **unverified**. Search budget ran out during research, so many review-based claims here are (gk).

---

## Comparison table

| App | Vendor | Price | Account | Top hook | Main complaint (gk) | Lesson |
|---|---|---|---|---|---|---|
| Razer Synapse 4 | Razer | Free with hardware | Razer ID (requirement **unverified**) | Macros, Hypershift, Rapid Trigger, Snap Tap (v) | Bloat, login, modules | Profile migration in one click (v) |
| Logitech G HUB | Logitech | Free with hardware | Optional (gk) | Game library + LIGHTSYNC (v) | Stuck updates, lost profiles | Onboard memory |
| Corsair iCUE | Corsair | Free with hardware | Optional (gk) | Whole-rig RGB + fan control | Heavy, many services | Murals / screen-reactive RGB |
| SteelSeries GG | SteelSeries | Free; Sonar features | Account for some features (gk) | Sonar audio mixer, Moments clips | Bundled modules | Ship one killer module |
| ASUS Armoury Crate | ASUS | Free with hardware | Optional (gk) | Board RGB/fan/BIOS updates | Bloat, auto-install, hard uninstall | Ship a removal tool |
| MSI Afterburner + RTSS | MSI / Unwinder | Free (gk) | None | OC, fan curves, OSD overlay | Dated UI | Trust through restraint |
| SignalRGB / OpenRGB | Indie / open source | SignalRGB freemium; OpenRGB free (gk) | Optional | One app for all brands | Device support gaps | Aggregator beats silos |

---

## Razer Synapse 4

**What it is.** Razer's configuration hub for mice, keyboards, headsets and lighting (Chroma), replacing Synapse 3 (v).

**Who uses it.** Owners of Razer peripherals; competitive players who want macros and rapid-trigger keyboards.

**Business model & price (2026-11).** Free; sells hardware and cross-promotes Razer software (Cortex, Chroma apps — gk).

**Core loop.** *Trigger:* new device, new game, or a mis-bound button → *Action:* open Synapse, remap or pick a profile → *Reward:* the device feels "yours" and the game feels easier → *Investment:* profiles, macros, Chroma effects tied to a Razer ID.

**Hook features (v unless marked)**

| Feature | Why it works | Psychology |
|---|---|---|
| Advanced **macros** — complex sequences on one button | "Game-winning combinations with a single click" | Competence; perceived advantage |
| **Hypershift** — one button unlocks a second layer of bindings | Doubles a device's value | Hidden depth; mastery |
| **Rapid Trigger** and **Snap Tap** | Competitive edge features (some games ban Snap Tap-style input — gk) | Status; competence |
| **Profile Migration** from Synapse 3 in one click or selectively | Upgrade without loss | Loss aversion addressed |
| **Synapse Web** — change settings, switch onboard profiles and Chroma quick effects from a browser, no install | Zero-install control | Reduced effort; trust |
| Multi-threaded architecture "up to 30% faster than Synapse 3" (vendor claim); updating one device doesn't interrupt others | Speed messaging | Doherty threshold |
| Redesigned UI with simpler navigation and floating tips | Easier discovery | Progressive disclosure |

**Platforms (v).** Windows 10 and 11 (x86-64), with a beta; **Synapse for Mac preview** on Apple silicon, macOS 15+; backwards compatible with Synapse 3 devices.

**Onboarding (gk).** Install → sign in or create Razer ID (guest mode in some versions — **unverified**) → devices detected → optional modules (Chroma Studio, Macro, audio) offered.

**UI look (gk).** Black UI with Razer green accent (`#44D62C` — brand, gk); device-image-centred pages; tabs per device (Customise, Performance, Lighting).

**Tech stack (gk).** Web-tech UI over native Windows services and HID drivers.

**What to steal.** **One-click migration from the old version** (and from competitors). **A browser/no-install control path** for quick changes. **Hidden-depth features** (Hypershift-style layers) for power users.

**What to avoid.** Bundling optional modules users didn't ask for; any login for local device settings.

---

## Logitech G HUB

**What it is.** Logitech's gaming software for G-series mice, keyboards, headsets, wheels and lighting (v).

**Who uses it.** Owners of Logitech G hardware; sim racers; streamers (Logitech owns Streamlabs — gk).

**Business model & price (2026-11).** Free; promotes Logitech's **Mixline** (audio routing/mixing/streaming) and **Streamlabs** (v, G HUB page).

**Core loop.** *Trigger:* launching a game → *Action:* nothing — the game's profile applies → *Reward:* right DPI, binds and lighting automatically → *Investment:* game library profiles, LIGHTSYNC animations.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Games library** — launch, organise and customise games from one app (v) | Profiles feel tied to the game | Context automation |
| **LIGHTSYNC RGB** — custom animations, sync across all G devices (v) | Your setup looks unified | Identity; aesthetics |
| **Windows Dynamic Lighting** support to match the desktop (v) | Works with the OS standard | Default effect |
| Onboard memory profiles (gk) | Settings survive on any PC without the app | Trust; portability |
| Community profiles (FAQ mentions "G HUB Community" — v; sharing details **unverified**) | Others' setups to start from | Social proof |

**Onboarding (gk).** Install → devices appear as images → scan for games → automatic profiles created per detected game.

**UI look (gk).** Dark UI, large device renders on a stage, side panels for assignments; Logitech G blue/cyan accents.

**Tech stack (gk).** Qt/QML-based desktop app with background agent services.

**What to steal.** **Auto-create a profile for every detected game** (see [[Game Detection and Per-Game Profiles]]). **Support the OS standard** (Dynamic Lighting / HDR APIs) so your app cooperates with Windows.

**What to avoid.** Updates that get stuck or reset profiles (common forum complaint — gk); keep profiles in a versioned file the user can back up.

---

## Corsair iCUE

**What it is.** Corsair's control centre for RGB, fans, pumps, keyboards, mice and headsets (gk).

**Who uses it.** PC builders with Corsair components; RGB enthusiasts.

**Business model & price (2026-11).** Free with hardware (gk).

**Core loop.** *Trigger:* building or showing off a rig → *Action:* set lighting and fan curves → *Reward:* the rig looks and sounds right → *Investment:* lighting layers, fan curves, dashboards.

**Hook features (gk)**

| Feature | Why it works | Psychology |
|---|---|---|
| Layered lighting effects across every device | A unified look | Aesthetics; identity |
| Fan/pump curves with temperature sensors | Quiet and cool PC | Competence; control |
| "Murals"-style screen-reactive lighting (gk) | Room reacts to the game | Delight; immersion |
| Dashboard of temps and speeds | Gamers love numbers | Self-monitoring |
| Game integrations (lighting reacts to health/ammo — gk) | Immersion | Novelty |

**UI look (gk).** Dark with yellow Corsair accents; device tree on the left, effect layers and sliders on the right.

**What to steal.** **Sensor-driven curves** (temperature → behaviour) are the same pattern as context triggers — useful for a performance tool.

**What to avoid.** Many background services and high idle CPU (common complaint — gk); measure your own idle CPU and publish it.

---

## SteelSeries GG

**What it is.** SteelSeries' hub with **Engine** (device settings), **Sonar** (audio mixer with per-app channels and EQ) and **Moments** (game clipping) (gk).

**Who uses it.** SteelSeries owners; Sonar is popular even with non-SteelSeries headsets (gk).

**Business model & price (2026-11).** Free; some Sonar features tied to SteelSeries hardware or account (gk — **unverified**).

**Core loop.** *Trigger:* voice chat too quiet / game too loud → *Action:* adjust Sonar's Game vs Chat mix → *Reward:* hear teammates clearly → *Investment:* EQ presets, per-game audio profiles.

**Hook features (gk)**

| Feature | Why it works | Psychology |
|---|---|---|
| Sonar virtual audio channels (Game, Chat, Media, Aux, Mic) | Solves a real daily pain | One painful job |
| Per-game EQ presets, some from pros | Borrowed expertise | Authority |
| Moments clips (Medal-style replay) | Capture without another app | Convenience |

**What to steal.** **One killer module can carry a suite** — Sonar is the reason many install GG. For an indie: find your single "Sonar" and ship that alone.

**What to avoid.** Installing virtual audio devices without clear explanation; uninstall must remove them.

---

## ASUS Armoury Crate

**What it is.** ASUS's control app for motherboard RGB (Aura), fans, laptop modes, drivers and BIOS/firmware updates (gk).

**Who uses it.** ASUS motherboard, laptop (ROG/TUF) and ROG Ally owners.

**Business model & price (2026-11).** Free with hardware; can be auto-installed from the BIOS via a firmware setting (gk).

**Hook features (gk).** Performance modes (Silent/Performance/Turbo) on laptops and the ROG Ally; RGB sync; driver updates in one place.

**What users say (gk, widely reported).** Among the most criticised vendor apps: large install, many services, slow, and hard to remove — ASUS publishes a dedicated uninstall tool (gk). Security researchers reported vulnerabilities in its driver/updater components in past years (gk — check current advisories).

**What to steal.** If your app installs services or drivers, **ship a documented removal tool** and say exactly what you install.

**What to avoid.** Auto-install from firmware, drivers with broad kernel access, and an updater without signature checks — see [[Secure Auto-Update and Supply-Chain Safety]].

---

## MSI Afterburner + RivaTuner Statistics Server (RTSS)

**What it is.** Afterburner is the long-standing free GPU overclocking, fan-curve and monitoring tool (works with any vendor's GPU — gk); **RTSS** by Unwinder provides the on-screen display (OSD), frame limiter and the overlay many other tools hook into (gk).

**Who uses it.** Overclockers, benchmarkers, YouTubers showing FPS, anyone who wants an FPS counter.

**Business model & price (2026-11).** Free, no account; distributed via MSI and Guru3D (gk). Its development has had funding uncertainty in the past (gk — **unverified** current status).

**Core loop.** *Trigger:* want more FPS or lower temps, or need proof of performance → *Action:* adjust sliders / toggle OSD → *Reward:* numbers on screen, a stable overclock → *Investment:* fan curves, OSD layout, profiles 1–5.

**Hook features (gk)**

| Feature | Why it works | Psychology |
|---|---|---|
| OSD with FPS, frame time, temps, usage — fully configurable | The standard proof-of-performance overlay | Self-monitoring; social proof (videos) |
| Frame limiter (RTSS) and Scanline Sync | Smoother games without new hardware | Competence |
| Custom fan curves | Quieter PC | Control |
| Five profile slots with hotkeys | Switch OC presets instantly | Reduced effort |
| Skins | Identity | Personalisation |
| No account, tiny footprint | Trust built over many years | Trust |

**UI look (gk).** Skinned, compact, "car dashboard" style windows with dials; dated but iconic.

**Tech stack (gk).** Native C++; RTSS uses hooking for the OSD — which is why some anti-cheat systems are cautious with overlays (see [[Overlays, FPS Counters and Anti-Cheat Safety]]).

**What to steal.** **Restraint as a feature** — no account, no ads, small install. **Integrate with RTSS** rather than drawing your own OSD if your users already run it. **Five profile slots with hotkeys** is a simple, proven model.

**What to avoid.** Hook-based overlays near anti-cheat games for a new indie app; you don't have RTSS's whitelist history.

---

## SignalRGB and OpenRGB (aggregators)

**What it is.** Apps that control RGB across brands from one place: **OpenRGB** is open source; **SignalRGB** is freemium with game integrations and a Pro tier (gk — price **unverified**).

**Who uses it.** Owners of mixed-brand setups who are tired of running three vendor suites.

**Hook (gk).** "Uninstall Synapse, G HUB and iCUE; use one app." Lighting effects marketplace (SignalRGB) and game-reactive effects.

**What to steal.** **Aggregation is a product** — if vendors each ship a heavy app, a light app that controls them all wins. The same opportunity exists for display colour across NVIDIA, AMD and Intel (see [[GPU Vendor Wrapper Design]]).

**What to avoid.** Writing directly to device firmware without safeguards — RGB controllers have been bricked by bad writes (gk).

**SignalRGB Free vs Pro (signalrgb.com/pro, checked 2026-11-28 — v; price did not render on the page, so it stays **unverified**; the trial needs a payment method):**

| Area | Free | Pro adds |
|---|---|---|
| Content | Standard effect library, effect customisation | 45+ game integrations, 250+ effects, 20+ audio visualisers, 20+ LCD themes, camera-reactive effects, unlimited local effects |
| Cooling | 5 preset fan curves | Custom multi-point curves, unlimited cooling profiles, more sensors |
| Monitoring | Basic, one style | Custom widgets, unlimited profiles, 24-hour lookback |
| Macros | 2 macros | Unlimited macros and profiles |
| LCD | Limited blocks | Unlimited blocks and profiles |
| Other | Ads shown | No ads, mini player, **local API**, LED colour tuning |

**Gating lesson.** SignalRGB gates **quantity** (2 macros, 5 curves) and **content breadth** (game integrations), and puts ads in the free tier — the ad removal alone is a reason to pay. The *local API* is Pro-only, which tells you power users will pay for automation hooks. A paid trial behind a card is a conversion tactic indie buyers often dislike; prefer a no-card trial (see [[Paywalls and Upgrade Prompts in Desktop Apps]]).

**Why aggregators win (mechanics).** Each vendor suite runs 2–6 background services (gk); an aggregator replaces several with one process, so users feel the change immediately in boot time and tray clutter. The pitch is measurable ("one process instead of five"), which is the best kind of marketing claim for a utility.

---

## Design rules distilled for an indie gaming utility

| Rule | Evidence | Build note |
|---|---|---|
| No account for local features | Login walls are the top vendor-app complaint (gk); NVIDIA App made login optional (v) | Guest mode default |
| Idle CPU near zero, RAM under ~100 MB | Bloat complaints (gk) | Event-driven, not polling; publish your numbers |
| Auto-switch per-game profiles | G HUB games library (v) | `SetWinEventHook` foreground + exe match |
| Settings survive without the app running | Onboard memory (gk) | Apply once, persist via driver/registry where possible; revert on exit if needed |
| One-click import from the incumbent | Synapse profile migration (v) | Read competitor config files where legal |
| Clean uninstall + list of what you install | Armoury Crate removal tool (gk) | Uninstaller removes services, tasks, Run keys |
| No-install quick path | Synapse Web (v) | A web page or portable build for quick changes |
| Hotkeys for 5 profiles | Afterburner (gk) | Ctrl+Alt+1…5 default, rebindable |

## Worked example

### Steal-and-adapt: applying 3 hooks from this note to an example audio-switcher tray tool

An example per-game audio-switcher tray utility (C#/.NET: headset for games and voice chat, speakers for everything else) should feel like the *anti*-vendor-suite. Three hooks, each with a build spec. Device-switching code lives in [[Hotkeys, Audio, Input and RGB]].

**Hook 1 — G HUB "Games library" → auto-profile on first detection.**
- Trigger: `SetWinEventHook(EVENT_SYSTEM_FOREGROUND)` sees an exe that matches the known-games list (Steam `appmanifest_*.acf`, Epic manifests, or a bundled list of ~300 exe names) and has no profile yet.
- Action: create a profile silently with the default "Gaming" preset (output = headset, mic = headset, others unchanged) and show one toast (non-focus-stealing, 4 s): "New profile for Counter-Strike 2 — audio to Headset. Change / Keep". `Change` opens the editor at that profile.
- Data: `GameProfile { Exe, DisplayName, Source: "steam"|"epic"|"manual"|"auto", OutputDeviceId, InputDeviceId, CreatedUtc, AutoCreated: bool }`. Auto-created profiles get a small "auto" chip in the list (10 px, muted grey) until the user edits them.
- Setting: Settings → Games → `Create profiles automatically` toggle, default **on**.

**Hook 2 — Afterburner's five slots with hotkeys → "Quick slots".**
- Tray menu shows `Quick slots` with five rows `1 Speakers · 2 Headset · 3 Headset + noise gate · 4 Stream mix · 5 Custom`, each with its shortcut chip `Ctrl+Alt+1`…`5` right-aligned.
- Hotkeys registered with `RegisterHotKey`; if one fails (already taken), the row shows a red outline and "Shortcut in use — rebind" link. Never steal another app's hotkey.
- Pressing a slot during a game: apply in under 50 ms, no window, optional 80 ms gamepad rumble if XInput controller active (see [[Delight and Polish Details]]). Tray icon tints to the slot colour for 1.5 s.

**Hook 3 — Synapse profile migration + Armoury Crate removal tool → "Trust pack".**
- First run: read Windows' existing per-app device preferences and, if an earlier switcher is installed, its settings file (read-only; formats unverified per tool); offer "Import 8 app rules" as a single primary button. Import never writes to the source.
- About page shows a "What this app installs" list: one exe, one Run key (`HKCU\...\Run\AudioSwitch`), one settings folder (`%APPDATA%\AudioSwitch`), **no services, no drivers**. Uninstaller deletes exactly these and restores the default devices the user had before install.
- Publish the measured idle numbers on the About page and store listing: "Idle: 0.0–0.1% CPU, ~40 MB RAM (measured on 2026-11-28, Windows 11 24H2)" — update when the build changes.

**For a security tool** (a 2FA authenticator or file encryptor): the same "what we install" list and one-click import from the incumbent's export file are the trust equivalents; never auto-create anything silently in a security tool.

## The challengers: browser configurators and enthusiast brands (new, 2026-12-01)

The suites above are what users tolerate; a newer group of brands earns praise by doing less, faster. Details are general knowledge (gk) as of 2026-12-01 — check vendor pages before quoting.

| Product | Model (gk) | What users praise (gk) | Steal |
|---|---|---|---|
| **Wooting (Wootility)** | analog keyboards configured in a web/desktop app; frequent firmware updates; public roadmap and changelogs | fast updates, visible developer communication, features shipped to old boards | **ship improvements to existing owners** and say so in a changelog |
| **VIA / Vial and web-based keyboard configurators** | open keymap formats; configure in a browser over WebHID; settings stored on the keyboard | no install, no account, works on any OS | **configure from a web page, store on the device** |
| **Keychron Launcher (web)** | browser configurator for the brand's boards | no bloat; one page | a single-purpose web tool instead of a suite |
| **8BitDo Ultimate Software** | small app for remapping and profiles, profiles stored on the controller | light, focused | **profiles on the device** so they work everywhere |
| **Elgato Wave Link** | audio mixer with per-app channels for creators | solves one painful creator job (separate stream and headphone mixes) | one deep feature beats ten shallow ones |

**The pattern.** Loved hardware software is **small, optional and portable**: it configures the device and gets out of the way. Suites become hated when they add accounts, ads, always-on services and features unrelated to the device.

## What great looks like for a hardware companion app (quality bar)

| # | Check | Pass looks like |
|---|---|---|
| 1 | No account for local control | every device setting works offline and signed-out |
| 2 | Idle cost published | e.g. "0.0–0.2% CPU, ~40 MB RAM idle" measured on a named machine, shown on the site and About page |
| 3 | Settings live on the device where possible | unplug and use on another PC with the same profile |
| 4 | Firmware updates are safe | battery/connection check, progress with time left, never interrupted by sleep, recovery mode documented |
| 5 | Auto profiles are explainable | tooltip "Switched to CS2 profile because cs2.exe is in front" |
| 6 | Clean uninstall | services, scheduled tasks, drivers and Run keys removed; list published |
| 7 | Starts fast or not at all | tray-only start under 1 s; the full window loads on demand |
| 8 | No surprise network traffic | update checks documented; telemetry opt-in |
| 9 | Accessible | keyboard-navigable UI, colour not the only signal for RGB states |
| 10 | Import from the incumbent | profiles from the big suite imported where legal and technically possible |

## Build recipes (new)

### Configure a device from a web page (WebHID)

Not run — check before use. WebHID works in Chromium-based browsers over HTTPS (gk); it does not work in Safari or Firefox (gk — check current support). The report IDs and layout below are placeholders; use your device's documented protocol.

```js
// Ask the user to pick the device (must be called from a click handler).
const VENDOR_ID = 0x1234;   // placeholder: your device's vendor id
async function connect() {
  const [device] = await navigator.hid.requestDevice({ filters: [{ vendorId: VENDOR_ID }] });
  if (!device) return null;
  if (!device.opened) await device.open();
  device.addEventListener('inputreport', e => {
    const bytes = new Uint8Array(e.data.buffer);
    console.log('report', e.reportId, bytes);          // parse per your protocol
  });
  return device;
}

// Write a setting (e.g. DPI stage) with a feature report, then read it back to confirm.
async function setDpi(device, stage, dpi) {
  const REPORT_ID = 0x05;                              // placeholder
  const data = new Uint8Array([stage, dpi & 0xff, (dpi >> 8) & 0xff]);
  await device.sendFeatureReport(REPORT_ID, data);
  const back = new Uint8Array((await device.receiveFeatureReport(REPORT_ID)).buffer);
  return back;                                         // compare with what you wrote; show "Saved to device"
}
```

UX details: a big "Connect device" button with a one-line explanation of the browser permission prompt; "Saved to device" confirmation only after reading the value back; a fallback link to a small desktop app for browsers without WebHID.

### Auto-switch profiles on foreground change (C#, event-driven)

Not run — check before use. Uses `SetWinEventHook` instead of polling, as the design rules above recommend.

```csharp
using System.Diagnostics;
using System.Runtime.InteropServices;

public sealed class ForegroundWatcher : IDisposable
{
    private const uint EVENT_SYSTEM_FOREGROUND = 0x0003;
    private const uint WINEVENT_OUTOFCONTEXT = 0x0000;
    private delegate void WinEventProc(IntPtr hook, uint evt, IntPtr hwnd, int idObj, int idChild, uint thread, uint time);

    [DllImport("user32.dll")] private static extern IntPtr SetWinEventHook(uint min, uint max, IntPtr hmod, WinEventProc proc, uint pid, uint tid, uint flags);
    [DllImport("user32.dll")] private static extern bool UnhookWinEvent(IntPtr hook);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);

    private readonly WinEventProc _proc;   // keep a reference so the GC doesn't collect the delegate
    private readonly IntPtr _hook;
    public event Action<string>? ForegroundExeChanged;
    private string? _last;

    public ForegroundWatcher()
    {
        _proc = OnEvent;
        // Must be created on a thread with a message loop (the WPF/WinForms UI thread is fine).
        _hook = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, IntPtr.Zero, _proc, 0, 0, WINEVENT_OUTOFCONTEXT);
    }

    private void OnEvent(IntPtr hook, uint evt, IntPtr hwnd, int idObj, int idChild, uint thread, uint time)
    {
        GetWindowThreadProcessId(hwnd, out var pid);
        try
        {
            var exe = Process.GetProcessById((int)pid).ProcessName.ToLowerInvariant();
            if (exe == _last) return;                 // ignore repeats
            _last = exe;
            ForegroundExeChanged?.Invoke(exe);        // map exe -> profile; debounce ~300 ms before applying
        }
        catch (ArgumentException) { /* process exited */ }
    }

    public void Dispose() => UnhookWinEvent(_hook);
}
```

Pair it with the "why" tooltip and a 1.5 s profile toast ([[Delight and Polish Details]] worked example A). Never read memory of game processes — matching the executable name is enough and stays clear of anti-cheat ([[Anti-Cheat Compatibility Checklist]]).

### Publish idle numbers honestly (PowerShell)

Not run — check before use. Samples the app's CPU and memory for 60 s while idle.

```powershell
$name = 'YourApp'            # process name without .exe
$cores = [Environment]::ProcessorCount
$samples = 1..60 | ForEach-Object {
  $p1 = Get-Process $name; Start-Sleep -Seconds 1; $p2 = Get-Process $name
  [pscustomobject]@{
    CpuPct = [math]::Round((($p2.TotalProcessorTime - $p1.TotalProcessorTime).TotalMilliseconds / 10 / $cores), 2)
    RamMB  = [math]::Round($p2.WorkingSet64 / 1MB, 1)
  }
}
$samples | Measure-Object CpuPct, RamMB -Average -Maximum | Format-Table Property, Average, Maximum
```

## Worked example 2 — applying the challengers' lessons to a Roblox controller-settings menu and a game-night Discord bot (new)

**Roblox game: "device-quality" settings.** Players treat input settings like a peripheral app: they want them fast, remembered and portable.
- Settings save to the player's data (not just the session), so they follow the player to any device — the "profile on the device" idea applied to an account ([[DataStores, Session Locking and ProfileStore]]).
- Per-input presets: Keyboard, Controller and Touch each keep their own sensitivity and layout; the game detects the last input type and switches with a small toast "Controller layout" (same rule as auto profiles).
- A **"Test" area** in the settings panel (a target that reacts to aim) — the equivalent of a hardware app's live preview.
- See [[Game Input and Readability]] and [[Sleek Game and Roblox UI References]].

**Discord bot: game-night loadouts.** A `/loadout` command stores each member's preferred roles/characters per game; `/lobby` builds balanced teams from those loadouts. Steal from hardware suites: **profiles per game** and **auto-detect** (Discord's activity status shows the game, where users share it — respect privacy and only read presence with the needed intent). Patterns: [[Discord Bot Features That Make a Great Bot]].

## Common AI mistakes when building hardware or background utilities

| Mistake | Fix |
|---|---|
| Polling the foreground window every 100 ms | `SetWinEventHook` (above) or WMI process-start events |
| Requiring admin rights for everything | split a small elevated helper from the normal-user UI, or avoid elevation entirely |
| Starting the full UI at login | tray-only start; load the window on demand |
| Writing to device memory without reading back | confirm writes; show "Saved to device" only after verification |
| Treating telemetry as default-on | opt-in, documented, with a "what we send" page |
| Claiming performance gains without measurement | measure and publish; see [[Performance Tweaks - Real vs Placebo]] |

## Pitfalls
- **Forced login** for device or display settings.
- **Service sprawl** — each background service is a complaint and an attack surface.
- **Updates that reset profiles** — version and migrate your settings file.
- **Kernel drivers without need** — avoid; use documented vendor APIs.
- **Hook-based overlays** near anti-cheat games.
- **Auto-installing companion apps** — users treat it as malware.
- **No idle-performance numbers** — users assume the worst; measure and publish.

## FAQ

**Why are vendor suites so heavy if they're free?** They exist to sell hardware and cross-promote other products, so each team adds a module and a service; nobody owns idle cost. That gap is the indie opening.

**Should my utility need an account?** No for anything local. NVIDIA App made login optional (v); forced logins are the most repeated vendor-app complaint (gk). Make cloud sync the only account-gated feature.

**Can my app coexist with G HUB, Synapse or iCUE?** Yes if you don't fight over the same devices or hotkeys. Detect them, avoid their default shortcuts, and never write to their config files — only read for import.

**Should I draw my own FPS overlay?** Usually not. Integrate with RTSS shared memory if users already run it, or use a non-injecting window overlay; see [[Overlays, FPS Counters and Anti-Cheat Safety]] and [[Crosshair Overlay Without Injection]].

**What does "onboard memory" mean for a software-only tool?** Settings that keep working when the app is closed. An audio switcher leaves the last default device set and can write Windows' own per-app device preference; a display or RGB tool applies via the driver's or device's persistent setting where the vendor API allows it, or documents that changes reset when the app exits.

**What's a reasonable idle budget?** Under 0.1% CPU and ~100 MB RAM at most for a tray utility, event-driven rather than polling. Measure with Task Manager details plus PerfView and publish the numbers.

**How do I copy SignalRGB's free/pro split without ads?** Gate quantities (rules, macros, slots) and automation (local API, scheduler), not the core feature. See [[Free vs Pro Feature Splits]].

**What do I put in the uninstaller?** Remove the Run key, scheduled tasks, settings folder (ask), and reset any display changes. Test on a clean VM; see [[Desktop App Release Checklist]].

## FAQ (additions, 2026-12-01)

**Should a new hardware brand ship a desktop app or a web configurator?** A web configurator (WebHID) for settings that live on the device, plus a small optional desktop app only for things the browser can't do (per-game auto profiles, system-wide macros).

**What makes a background utility feel premium rather than bloated?** Published idle numbers, tray-only start, no account, explainable automation and a clean uninstall — the quality bar above.

**Can these lessons apply outside hardware?** Yes: Roblox games can treat input settings like device profiles, and Discord bots can keep per-game "loadouts" per member (worked example 2).

## Unverified / changes fast
- Challenger brand details (Wooting, VIA/Vial, Keychron Launcher, 8BitDo Ultimate Software, Elgato Wave Link) and WebHID browser support are general knowledge as of 2026-12-01 — check vendor pages and caniuse before quoting.
- Recipe code in the "Build recipes" section was not run.
- Almost all user-complaint themes in this note are general knowledge (the research search budget ran out); verify with recent reviews before quoting.
- Razer ID requirement for Synapse 4; SteelSeries Sonar hardware lock; SignalRGB Pro price.
- Afterburner/RTSS development status and current versions.
- Armoury Crate security advisories — check current CVEs.
- Brand hexes (Razer `#44D62C`, NVIDIA `#76B900`) are commonly cited, not fetched.
- SignalRGB Pro price (did not render on 2026-11-28); vendor service counts (gk).

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — OpenRGB, display and audio tools and other open projects to study.
- [[Reference Repos - Windows Desktop Apps]] — tray-first WPF/WinUI apps with clean installers.
- [[Postmortems - Supply Chain and Update Failures]] — why signed, minimal updaters matter for always-on tools.
- OpenRGB source: https://gitlab.com/CalcProgrammer1/OpenRGB — cross-vendor RGB protocol implementations.
- SignalRGB Pro: https://signalrgb.com/pro/ — free vs Pro feature split.
- Razer Synapse 4: https://www.razer.com/synapse-4 · Logitech G HUB: https://www.logitechg.com/en-us/innovation/g-hub.html

## Sources
- https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API — WebHID API (not re-checked 2026-12-01)
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook — SetWinEventHook
- https://www.razer.com/synapse-4 — macros, Hypershift, Rapid Trigger, Snap Tap, migration, Synapse Web, platforms, "30% faster" claim (checked 2026-11-27)
- https://www.logitechg.com/en-us/innovation/g-hub.html — Games library, LIGHTSYNC, Dynamic Lighting, Mixline, Streamlabs (checked 2026-11-27)
- https://learn.microsoft.com/en-us/windows/powertoys/fancyzones — RTSS conflict note (v)
- https://nvidia.com/en-us/geforce/news/nvidia-app-download-and-features — optional login comparison (v)
- https://signalrgb.com/pro/ — Free vs Pro features; price not shown (checked 2026-11-28)

## Related
- [[App Teardowns MOC]]
- [[Gaming Utility Teardowns]] · [[GPU Vendor Wrapper Design]]
- [[Hotkeys, Audio, Input and RGB]] · [[Game Detection and Per-Game Profiles]] · [[Per-Game Profile Data Model and UI]]
- [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Anti-Cheat Compatibility Checklist]]
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Tray Utilities and Background Helpers Build Guide]]
- [[Gaming Companion and Creator Economy Teardowns]] · [[Feature Ideas Bank]]
- [[Sleek Desktop App UI References]] · [[Delight and Polish Details]] · [[Game Input and Readability]]
