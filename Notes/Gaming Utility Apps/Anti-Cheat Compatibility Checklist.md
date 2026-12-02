---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, anti-cheat]
source: claude-chat
cssclasses: [sec-gaming]
type: checklist
summary: "Release checklist, code gate, CI forbidden-API scan and test protocol that keep a Windows gaming utility compatible with Vanguard, Easy Anti-Cheat, BattlEye and VAC by never touching game processes beyond what Windows gives every app; plus FACEIT's TPM/Secure Boot/VBS requirements, behaviour patterns that get tools flagged, signing and a release evidence pack, and a Roblox player-tool example under the Fast Flag allowlist."
use-when: ["shipping any utility that runs while people play online games", "reviewing code or a new dependency for anti-cheat risk", "answering a user who got an anti-cheat warning", "writing the 'what we touch' trust page", "planning the pre-release game test matrix"]
stack: [csharp, dotnet, win32, powershell]
level: intermediate
verified: 2026-11-28
---

# Anti-Cheat Compatibility Checklist

> [!summary] TL;DR
> - The only rights your app may request on another process: `PROCESS_QUERY_LIMITED_INFORMATION` (`0x1000`) and `SYNCHRONIZE` (`0x00100000`). Enforce it with one wrapper and a CI scan.
> - Never: memory read/write, DLL injection, API hooks in other processes, input synthesis into games, kernel drivers, packers.
> - Overlays are separate windows; capture is WGC/DXGI; frame data is ETW (PresentMon).
> - You cannot prove "ban-safe". Publish a dated, honest compatibility table and never say "undetectable".
> - If a user reports a warning: get the exact message, reproduce with the app closed, remove the trigger, contact the anti-cheat vendor's support.

## Use this note when
- You're about to release, or you added a dependency that might call native APIs.
- A feature idea involves another process (priority, affinity, audio, overlay, capture).
- You need wording for the website or support replies.

Read instead: [[Overlays, FPS Counters and Anti-Cheat Safety]] for how overlays and PresentMon work; [[Antivirus False Positives]] and [[Code Signing and SmartScreen]] for AV/SmartScreen trust.

A pre-release checklist for keeping a gaming utility **compatible with** anti-cheat systems by never doing anything that looks like cheating. This note is about staying clearly on the legitimate side: it contains no bypass, evasion, memory-access or injection techniques, and none should ever be added. Background and overlay specifics are in [[Overlays, FPS Counters and Anti-Cheat Safety]].

## Allowed vs forbidden at a glance

| Area | Allowed (OS / driver level) | Forbidden (game process level) |
|---|---|---|
| Knowing what runs | `Process.GetProcesses()`, WinEvent foreground hook out-of-context, WMI/ETW process events | `Process.Modules`, `MainModule`, thread enumeration of the game |
| Process handles | `OpenProcess(0x1000)` for the exe path, `OpenProcess(SYNCHRONIZE)` to wait | `PROCESS_VM_READ/WRITE/OPERATION`, `PROCESS_CREATE_THREAD`, `PROCESS_ALL_ACCESS`, `PROCESS_DUP_HANDLE` |
| Colour / display | NVAPI, ADLX, IGCL, DisplayConfig, DDC/CI | Hooking the game's swap chain or gamma calls |
| Frame data | ETW via PresentMon | Reading frame counters from game memory |
| Drawing | Your own topmost window | Hooking `Present`, proxy `dxgi.dll` |
| Input | `RegisterHotKey` consumed by your app | `SendInput`/`PostMessage` into the game, macros, turbo |
| Hardware | Vendor user-mode SDKs | Bundled kernel drivers (`.sys`), especially known-vulnerable ones |
| Files | Read Steam/Epic manifests, exe icons | Writing into game folders, editing game configs without consent |

## The principle
Anti-cheat vendors don't publish allow-lists, and their behaviour changes without notice. You can't prove "ban-safe". What you *can* do is design so that your app has **no interaction with the game process beyond what Windows gives every desktop app**, use only public OS and GPU-driver APIs, and be honest in marketing.

```mermaid
flowchart LR
  subgraph safe["Safe zone: OS and driver level"]
    A[Foreground hook out-of-context]
    B[Process list / exe path query]
    C[Driver colour APIs: NVAPI, ADLX, IGCL]
    D[Display config APIs]
    E[ETW frame timing via PresentMon]
    F[Separate topmost overlay window]
  end
  subgraph never["Never: game process level"]
    X1[Open game with write/VM/thread rights]
    X2[Read or write game memory]
    X3[Inject DLLs / hook its APIs]
    X4[Synthesize input into the game]
    X5[Load kernel drivers]
  end
  App((Your app)) --> A & B & C & D & E & F
  App -. forbidden .-> X1 & X2 & X3 & X4 & X5
```

## Release checklist

### 1. Process access
- [ ] The only access rights the app ever requests on another process are `PROCESS_QUERY_LIMITED_INFORMATION` (0x1000), used for `QueryFullProcessImageName`, and `SYNCHRONIZE` (0x00100000), used only to wait for the game to exit (see `ProcessExitWatcher` in [[Project Walkthrough - Gaming Tray Utility]]).
- [ ] No `Process.Modules`, `Process.MainModule` or `Process.Threads` on game processes (these open the process with broader rights or enumerate its modules). Use `QueryFullProcessImageName` instead.
- [ ] No changing a game's priority, affinity or working set by default. If offered (see [[Performance Tweaks - Real vs Placebo]]), it is opt-in, per game, and failures (`Win32Exception` access denied) are shown, not retried.
- [ ] Every `OpenProcess` call goes through one wrapper that rejects any other access mask (code below).

### 2. No code or memory interaction
- [ ] No `ReadProcessMemory`, `WriteProcessMemory`, `VirtualAllocEx`, `CreateRemoteThread`, `NtCreateThreadEx`, `QueueUserAPC` on other processes.
- [ ] No global `SetWindowsHookEx` hooks that load a DLL into other processes (`WH_GETMESSAGE`, `WH_CALLWNDPROC`, `WH_CBT`...). `SetWinEventHook` is used **only** with `WINEVENT_OUTOFCONTEXT`.
- [ ] No DLLs placed in game folders (no "proxy" `dxgi.dll`/`d3d11.dll`, no ReShade-style installs by your app).
- [ ] No reading game files beyond metadata (exe path, icon, Steam/Epic manifests).

### 3. No input automation
- [ ] No `SendInput`, `keybd_event`, `mouse_event` or `PostMessage` key/mouse events aimed at game windows.
- [ ] No macros, turbo, rapid-fire, recoil or "auto" features. Hotkeys are consumed by your app only (`RegisterHotKey`).
- [ ] No `WH_KEYBOARD_LL`/`WH_MOUSE_LL` low-level hooks unless a feature truly needs them, and then never to modify input.

### 4. No drivers
- [ ] The app installs **no kernel driver**. Hardware access goes through vendor user-mode SDKs and Windows APIs.
- [ ] No bundled third-party helper drivers. Real-world case: FanControl's optional `inpoutx64.sys` sensor driver was blocked by Riot Vanguard, and a security researcher in that GitHub thread noted it appears on vulnerable-driver block lists; the maintainer made it opt-in/off by default. One bundled driver can get your whole app flagged.
- [ ] If you ever need low-level hardware data, read it from a vendor SDK or an existing user-mode service rather than shipping a driver.

### 5. Overlays and capture
- [ ] Overlay is a separate window (layered, transparent, topmost, no-activate), not a hook in the game's renderer.
- [ ] Capture uses Windows.Graphics.Capture or DXGI duplication, never hooking `Present`.
- [ ] Crosshair overlays carry a fairness warning; see [[Overlays, FPS Counters and Anti-Cheat Safety]].

### 6. Binary hygiene and trust
- [ ] Every exe/dll is code-signed with the same certificate (see [[Choosing an App Stack]]).
- [ ] No packers, obfuscators or self-modifying code (they look like malware to AV and anti-cheat heuristics; unverified as a ban factor, but no benefit to you).
- [ ] Helper processes have clear names and version info (`PlayKit.Watchdog.exe`, not `svc32.exe`).
- [ ] The app works without admin. Elevation, if any, is a separate opt-in helper.

### 7. Communication
- [ ] A public "What we touch / what we never touch" page, written from this checklist.
- [ ] Marketing never says "undetectable", "ban-proof" or "bypass". Use wording like "uses only Windows and GPU-driver settings; it doesn't read, modify or inject into games". Lossless Scaling's Steam page models the right tone: community-reported compatibility, explicitly not guaranteed.
- [ ] Support macro for "Anti-cheat warned me": collect game, anti-cheat, app version, exact message; ask the user to quit the app and retest; report to the anti-cheat vendor's support if the app is clean.

## Enforce it in code

### A single gate for opening processes

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Text;

/// The ONLY place in the codebase that opens other processes. Anything except query-limited is refused.
public static class SafeProcessQuery
{
    private const uint PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool QueryFullProcessImageName(IntPtr h, uint flags, StringBuilder buf, ref uint size);
    [DllImport("kernel32.dll")] private static extern bool CloseHandle(IntPtr h);

    public static string? TryGetExePath(uint pid)
    {
        IntPtr h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
        if (h == IntPtr.Zero) return null;           // protected process or already exited: that's fine
        try
        {
            var sb = new StringBuilder(1024); uint len = (uint)sb.Capacity;
            return QueryFullProcessImageName(h, 0, sb, ref len) ? sb.ToString(0, (int)len) : null;
        }
        finally { CloseHandle(h); }
    }
}
```

### A CI guard that fails the build on forbidden APIs

Not run — check before use.
```powershell
# tools/check-forbidden-apis.ps1  - run in CI and as a pre-commit hook.
$forbidden = @(
  'WriteProcessMemory','ReadProcessMemory','VirtualAllocEx','CreateRemoteThread','NtCreateThreadEx',
  'QueueUserAPC','SetWindowsHookEx','SendInput','keybd_event','mouse_event','NtWriteVirtualMemory',
  'PROCESS_ALL_ACCESS','PROCESS_VM_WRITE','PROCESS_VM_READ','PROCESS_CREATE_THREAD','\.MainModule','\.Modules\b'
)
$pattern = ($forbidden -join '|')
$hits = Get-ChildItem -Recurse -Include *.cs,*.cpp,*.h,*.rs -Path src |
        Select-String -Pattern $pattern -CaseSensitive
if ($hits) { $hits | ForEach-Object { Write-Host "FORBIDDEN: $($_.Path):$($_.LineNumber): $($_.Line.Trim())" }; exit 1 }
Write-Host "No forbidden APIs found."
```

Also scan third-party NuGet packages you add: if a dependency imports these, either drop it or document exactly why it can't reach games.

### Checking shipped binaries, not just source

Not run — check before use.
```powershell
# tools/check-imports.ps1 - needs the VS Developer PowerShell (dumpbin on PATH). Fails on forbidden native imports.
$bad = 'WriteProcessMemory|ReadProcessMemory|VirtualAllocEx|CreateRemoteThread|NtCreateThreadEx|QueueUserAPC|SetWindowsHookEx|SendInput|keybd_event|mouse_event'
$failed = $false
Get-ChildItem -Recurse -Include *.exe,*.dll -Path publish | ForEach-Object {
  $imports = & dumpbin /imports $_.FullName 2>$null
  $hits = $imports | Select-String -Pattern $bad
  if ($hits) { $failed = $true; Write-Host "FORBIDDEN import in $($_.Name):"; $hits | ForEach-Object { "  $($_.Line.Trim())" } }
}
if ($failed) { exit 1 } else { Write-Host 'Binary import scan clean.' }
```

Managed code calls P/Invoke at runtime, so `dumpbin` only covers native DLLs (your shims, bundled native libraries). The source scan above covers C#. For third-party managed packages, search their decompiled code (ILSpy) for `DllImport`/`LibraryImport` of the forbidden names.

### Handle audit with Sysinternals

1. Start the game (offline/practice mode), then your app.
2. Run `handle.exe -p PlayKit` (Sysinternals Handle) or open Process Explorer → your process → Handles.
3. Look for `Process` handles naming the game. Allowed: none, or short-lived ones (opened and closed in the same call). A long-lived process handle should be the `SYNCHRONIZE`-only exit watcher.
4. Record the result in the release notes.

## Test protocol before each release

| Step | How | Pass criteria |
|---|---|---|
| 1. Clean install | Fresh Windows user, install from your real installer | No admin prompt for core features |
| 2. API audit | Run the CI script; check imports of every shipped binary (e.g. `dumpbin /imports`) | No forbidden imports |
| 3. Handle audit | With a game running, use Process Explorer's handle view on *your* app | No handles to the game process, or only short-lived query-limited ones |
| 4. Game matrix | Launch 1–2 titles per anti-cheat family your users play (EAC, BattlEye, Vanguard, VAC, others), in offline/practice modes where possible | Game starts, no anti-cheat warning, profile applies on alt-tab in and out |
| 5. Overlay check | Toggle your overlay over a borderless game | Click-through works; no focus steal |
| 6. Kill test | End your app via Task Manager mid-game | Watchdog restores colours; game unaffected |
| 7. Record | Keep a dated compatibility table (game, anti-cheat, app version, result) | Published on the website, marked "tested by the developer/community, not guaranteed" |

Never test by "seeing if it gets banned" on a real ranked account; if a title warns or blocks, stop, remove the triggering behaviour, and contact that vendor's support.

## Known public data points
- **AMD Anti-Lag+ in CS2 (October 2023):** VAC bans resulted from a GPU driver feature detouring engine DLL functions; Valve reversed them. Lesson: touching game code is the line, regardless of intent.
- **Riot Vanguard:** Riot's support page says Vanguard can block things from loading and tells you via a tray/Windows notification; it publishes no list. FanControl's `inpoutx64.sys` is a public example of a blocked driver.
- **Easy Anti-Cheat "Untrusted system file":** Epic's help pages describe it as usually system-file corruption; community threads tie some cases to GPU-vendor overlay DLLs and ReShade. Overlay DLLs inside the game process are the risky part; an external window isn't.

- **Riot Vanguard (rechecked 2026-11):** kernel-mode driver plus client, usually on-boot; can block files from loading and notifies via Windows and the VGTray icon; enables Secure-Boot-like standards while on; no public block list.
- **Vulnerable drivers in general:** Windows ships a Microsoft vulnerable driver blocklist (enforced with memory integrity/HVCI and on by default on many Windows 11 systems; **unverified** current default). Anti-cheats use similar lists. Any `.sys` you bundle is a liability.

- **FACEIT Anti-Cheat (checked 2026-12-01 via FACEIT support pages in search):** TPM 2.0 and Secure Boot are mandatory for all players from **2025-11-25**. IOMMU and VBS were rolled out partially from 2025-04 and made mandatory for players above 3,000 Elo in 2025-08, with further waves. FACEIT says the aim is to shut down vulnerable drivers, EFI-based cheats and DMA devices. Consequences for utilities: a bundled driver that isn't HVCI-compatible won't even load on many FACEIT players' PCs, and any advice to turn off VBS, Secure Boot or TPM breaks their anti-cheat.
- **WinRing0 and hardware monitors (2025):** Microsoft Defender detects the WinRing0 driver as `VulnerableDriver:WinNT/Winring0` (CVE-2020-14979). LibreHardwareMonitor moved to the **PawnIO** driver (changelog: "Swap WinRing0 to PawnIO"; downstream projects tie it to LibreHardwareMonitorLib 0.9.6), and PawnIO is a separate install. A safer driver is still a driver: anti-cheat stance unknown, so keep CPU/motherboard sensors out of anti-cheat-safe products or make them an opt-in, separately installed add-on. Details in [[GPU Telemetry - Temps, Clocks and Power]].
- **Roblox Fast Flag allowlist (2025):** Roblox announced on its DevForum that locally set Fast Flags in `ClientAppSettings.json` are limited to an allowlist; flags not on it are ignored, not penalised. Community reports say FPS-uncap flags stopped working. A tool that edits client flags must stick to the allowlist (see the second worked example).
- **Direction of travel (unverified for games):** Microsoft's Windows Resiliency Initiative (announced 2024–2025) is moving security products out of the kernel; press coverage says Microsoft is also talking to game anti-cheat makers about non-kernel designs. No anti-cheat has announced a move. Design as if kernel anti-cheats with strict boot-integrity requirements are here for years.

## First-party statements from BattlEye, Easy Anti-Cheat and Ricochet (checked 2026-11-28)

None of the three publishes an allow-list. Here is what each one's own pages actually say, and what it means for a utility.

| Vendor | Source | What it says | What it means for us |
|---|---|---|---|
| **BattlEye** | BattlEye FAQ (battleye.com/support/faq) | Non-cheat overlays and visual enhancement tools like ReShade or SweetFX are "generally supported" unless the game developer decides otherwise. ReShade/SweetFX are currently blocked in PUBG, Fortnite and Islands of Nyne | Games can opt out. Visual tools that load into the game (ReShade) are the ones that get blocked; driver-level colour isn't mentioned |
| BattlEye | Same FAQ | It bans only for real cheats or components built to bypass its protection. Some programs, such as macro tools, may cause a **kick**, which "won't automatically flag you as a cheater" | Kick ≠ ban. Still: no macro or input features, ever |
| BattlEye | Same FAQ ("Blocked loading of file") | Blocked-file messages concern files **the game process tried to load**; there's no ban risk from the message itself, and blocked files can be malware/adware | Our app should never appear there, because nothing of ours loads into the game. If it does, that's a bug to fix |
| BattlEye | Same FAQ (driver sections) | It blocks some kernel drivers with known security issues (SpeedFan's named) and tells users to contact that vendor. Windows 11 Hardware-enforced Stack Protection can stop `BEDaisy.sys` loading (temporary fix: turn the feature off). Test-signing mode is not supported "in any way" | Never bundle a driver. Never tell users to enable test-signing or change Core Isolation for your app |
| BattlEye | Same FAQ | False positives: contact BattlEye support directly via the support page | The route for step 5 of the support playbook |
| **Easy Anti-Cheat** | Epic help, "Game Security Violation Detected" (via search summary; page refused automated fetch) | Usually caused by outdated or insecure background software; fix by ending the offending process and relaunching | If a user sees this with our app running, reproduce with it closed. A clean signed build, current version, no driver |
| EAC | Epic help, "Untrusted system file" (checked 2026-11) | Typically indicates system-file corruption; community reports tie some cases to GPU-vendor overlay DLLs (`amdihk64.dll` and NVIDIA DLLs) | Overlay DLLs *inside the game* trigger it; an external window doesn't |
| EAC | Epic Online Services anti-cheat developer docs, "Using the Anti-Cheat Interfaces" (via search summary; page body didn't load) | Running other third-party anti-cheat tools alongside EAC isn't supported, and tools relying on undocumented OS behaviour or patching system libraries are likely to conflict | Use only documented Windows and driver APIs; no hooks, no system-library patching |
| EAC | EOS release notes (via search) | Overlay-related fixes target the Steam overlay on the EAC bootstrapper window | Overlays are a known compatibility surface, which is why ours stays a separate window |
| **Ricochet** (Activision) | support.activision.com/articles/ricochet-overview (page dated 2026-10-20) | Kernel-level driver that monitors and reports **applications that attempt to interact with protected Call of Duty titles**. It loads with the game, shuts down on exit, is required on PC with no opt-out, and is removed when the game is uninstalled | "Interact with the game" is the trigger. Our query-only design is exactly what keeps us out of scope |
| Ricochet | Same page | No list of allowed or blocked software, no mention of overlays, no false-positive process (only player-reporting guides and a general support form) | Our support playbook goes through Activision's general support; we don't promise CoD compatibility beyond our own test table |
| **Riot Vanguard** | support.riotgames.com (rechecked 2026-11) | Kernel driver from boot; may block files from loading and notifies the user; no public list | Already covered above |

Takeaways for the checklist:
- Every vendor draws the line at **interaction with the game process** (loading into it, reading it, patching what it uses). Nothing they say targets external windows or GPU-driver colour settings, but none of them promises those are safe either.
- **Game developers can override vendor defaults** (BattlEye says so outright, and Epic's own titles ban "visual enhancement or shader modification tools" per Epic's Fortnite disallowed-program list, seen via search). Keep the "anti-cheat titles" mode and a per-game test table.
- **Drivers are the fastest way to get blocked.** BattlEye, Vanguard and Microsoft's own blocklist all act on vulnerable drivers.

## What gets tools flagged (behaviour patterns)

Anti-cheats and AV engines look at combinations of behaviour, not just single API calls. These are the patterns to stay away from, with the legitimate alternative.

| Pattern | Why it looks like cheating | Legitimate alternative |
|---|---|---|
| Screen capture at frame rate **plus** synthetic input | That is a "pixel bot" / colour triggerbot or aim assist | Capture for clips/screenshots only; never send input to the game |
| Reading any memory of the game, even read-only | Basis of ESP/radar cheats | ETW, OS APIs, the game's official API (if any) |
| Handles with `PROCESS_VM_READ`, `PROCESS_VM_OPERATION`, `PROCESS_DUP_HANDLE` | Prerequisite for memory access and handle hijacking | Query-limited + synchronize only |
| Low-level keyboard/mouse hooks running during games | Input monitoring for macros | `RegisterHotKey` |
| Virtual HID or controller-emulation drivers | Used for input injection and anti-recoil | None in an anti-cheat-safe product |
| Bundled kernel drivers, especially old or vulnerable ones | Ring-0 access; known exploit vectors | User-mode vendor SDKs; PresentMon service |
| Packed or heavily obfuscated binaries (UPX, commercial protectors) | Cheat loaders are packed; AV heuristics too | Plain, signed binaries; obfuscate licence checks lightly if at all |
| Unsigned binaries, random names, writing executables to `%TEMP%` and running them | Malware/loader behaviour | Signed, stable install path, no self-extracting payloads |
| Window titles or exe names with "aim", "esp", "inject", "trainer", "bypass", "spoofer" | Some anti-cheats scan window titles and process names (public reports; **unverified** per vendor) | Plain product names |
| Hiding your own windows from capture or screenshots | Cheat overlays hide from anti-cheat screenshots | Leave capture visibility at the default; if offered, make it opt-in and off in anti-cheat titles |
| HWID "spoofing", changing disk/network IDs | Ban evasion | Never |
| Running the game inside a VM or under a hypervisor tool | Several anti-cheats refuse VMs | Not your feature |
| DMA hardware or firmware tools | Hardware cheats; FACEIT now enforces IOMMU to stop them | Not your feature |

## Distribution, signing and trust (part of compatibility)

Anti-cheat support teams, AV engines and users all judge your binary before they judge your behaviour.

- **Sign everything you ship** (exe, DLLs, installer, updater) with a code-signing certificate, timestamped. Since 2024 an EV certificate no longer gives instant SmartScreen reputation; reputation builds with downloads either way. Cloud signing services (Microsoft's Azure-hosted signing service, renamed over time — **verify** the current product name and eligibility for individuals and companies in the UK, EU and US) are the cheapest route for many developers. See [[Code Signing and SmartScreen]].
- **Submit new releases to AV vendors** before launch if heuristics flag them; see [[Antivirus False Positives]].
- **Stable install location** (`%LOCALAPPDATA%\Programs\<App>` or Program Files), stable file names, no runtime-downloaded executables. An updater must verify signatures before running anything ([[Secure Auto-Update and Supply-Chain Safety]]).
- **Publish an SBOM or at least a third-party list** so a support agent can see what's inside.
- **Keep a public compatibility page** with dated tests and a contact address for anti-cheat vendors and game studios.

## Release evidence pack (what "done" looks like)

Ship each release with an internal folder that would let you answer any vendor or store question in five minutes:

- [ ] `forbidden-apis.txt` — output of the source scan (empty).
- [ ] `imports.txt` — `dumpbin /imports` of every shipped binary, diffed against the last release; new native imports explained.
- [ ] `signatures.txt` — `signtool verify /pa /v` output for every binary and the installer.
- [ ] `handles-<game>.png` — Process Explorer view of your app's handles while each tested game runs (no handle to the game beyond query/synchronize).
- [ ] `drivers.txt` — `driverquery /v` before and after install: no new drivers.
- [ ] `compat-table.md` — game, anti-cheat, app version, date, result, tester.
- [ ] `third-party.txt` — dependencies with versions and licences, flagging any that contain `.sys` files or install services.

## Second worked example: a Roblox player utility

Context: a popular category of Roblox tools are **bootstrappers/launchers** (Bloxstrap is the best-known open-source one) that add Discord presence, custom launch options, per-user settings and client configuration. Roblox's Windows client is protected by Hyperion (Byfron) anti-tamper, and Roblox's terms forbid exploiting. The same line applies as for any other anti-cheat game.

| Feature | Verdict | Notes |
|---|---|---|
| Launch Roblox via the official protocol / launcher flow, show a splash, manage versions | OK | What bootstrappers do; no game-process access |
| Discord Rich Presence with the current experience name | OK, opt-in | Use the public Roblox web APIs for place names; respect rate limits |
| Edit `ClientAppSettings.json` Fast Flags | Only allowlisted flags | Since Roblox's 2025 allowlist, non-listed flags are ignored. Ship the allowlist from Roblox's announcement, refuse others, and say so in the UI |
| FPS unlock by writing to process memory or patching the client | **Never** | Memory access under Hyperion; also against Roblox's terms |
| FPS cap/unlock via Roblox's own in-game setting | Point users to it | Roblox added a maximum frame-rate option in its in-game settings (date and range **unverified**) |
| Auto-clickers, macro "AFK farming" | Never | Input automation; against Roblox's terms |
| Multi-instance ("run two Roblox clients") | Avoid | Typically relies on mutex tricks; Roblox's stance changes (**unverified**) |
| Per-experience audio/overlay/profile switching | OK | Detect `RobloxPlayerBeta.exe` in front; the experience name comes from the web API or presence, not memory |

Design notes:
- The game is one exe for every experience, so "per-game profiles" become **per-experience** profiles keyed by place ID, which the tool learns from the launch URI or the Roblox log files the client writes (log location and format **unverified**, read-only, never required).
- Fast Flag editing UI: list only allowlisted flags with human labels, a "reset to Roblox defaults" button, and a note that Roblox may change the list at any time.
- Players are often under 18. Keep the tool free of chat, trading or account features, never ask for Roblox credentials or `.ROBLOSECURITY` cookies, and treat any feature that reads cookies as a red line: cookie-stealing is the most common Roblox malware pattern, and AV engines flag tools that touch them.
- Related: [[Reference Repos - Roblox and Luau]] for the platform side.

## Common AI mistakes with anti-cheat compatibility

| Mistake | Fix |
|---|---|
| Suggesting `Process.MainModule.FileName` to get a game's path | `QueryFullProcessImageName` with `PROCESS_QUERY_LIMITED_INFORMATION` |
| Adding LibreHardwareMonitor for "complete sensors" without checking its driver | GPU via vendor SDKs; CPU/motherboard sensors opt-in, separately installed, outside anti-cheat titles |
| Writing "anti-cheat safe" or "undetected" in copy | "Doesn't interact with games; tested with these titles on these dates" |
| Packing the exe to "protect the licence" | Signed, unpacked binaries |
| Proposing a kernel driver "for accuracy" | User-mode SDKs only |
| Recommending users disable Secure Boot, VBS, HVCI or test-signing | Never; FACEIT and others require them |
| Testing compatibility on a ranked account | Offline/practice modes; stop at the first warning |
| Treating a BattlEye kick as a ban (or the reverse) | Read the exact message; follow the support playbook |

## Support playbook: "anti-cheat warned me / I got kicked"

| Step | Ask / do | Why |
|---|---|---|
| 1 | Exact message (screenshot), game, anti-cheat, app version, time | Different messages mean different things |
| 2 | Quit your app completely (tray → Quit; check the watchdog is gone), restart PC, launch the game | Rules your app in or out |
| 3 | If it only happens with your app: which features were on (overlay, priority tweak, RGB, OpenRGB running?) | Narrow to one feature |
| 4 | Disable that feature for that game via the "anti-cheat titles" mode; ship a fix | Fast mitigation |
| 5 | If the app is clean (checklist passes), report to the anti-cheat vendor's support with your signed binary hashes | False-positive channel |
| 6 | Never tell users to disable or work around the anti-cheat | That is the line |

Template reply: "PlayKit only uses Windows and GPU-driver settings and never opens, reads or injects into games. Please quit PlayKit from the tray and try the game again; if the warning stays, it isn't from us. If it goes away, send us the message text and we'll investigate with the anti-cheat vendor."

## Worked example

Goal: make a gaming companion tray app (here `PlayKit`: per-game audio-device switching plus an optional FPS overlay, crosshair, priority tweaks and OpenRGB sync) prove its own compatibility rules on every build, and switch off optional features automatically when a known anti-cheat title is in the foreground. Audio switching itself keeps working, because it is a Windows Core Audio setting and never touches the game.

### Step 1 — a test that fails the build if any P/Invoke names a forbidden API

The PowerShell scan above catches source text. This test catches what actually got compiled, including P/Invoke stubs that `[LibraryImport]` source-generates (they appear as hidden `static extern` methods with a `DllImportAttribute`). `DllImportAttribute` is a pseudo-custom attribute, but reflection rebuilds it, so `GetCustomAttribute<DllImportAttribute>()` returns it with `EntryPoint` filled in.

Not run — check before use.
```csharp
// tests/PlayKit.Tests/ForbiddenPInvokeTests.cs  (xUnit)
using System.Reflection;
using System.Runtime.InteropServices;
using Xunit;

public class ForbiddenPInvokeTests
{
    private static readonly HashSet<string> Forbidden = new(StringComparer.OrdinalIgnoreCase)
    {
        "ReadProcessMemory", "WriteProcessMemory", "VirtualAllocEx", "VirtualProtectEx",
        "CreateRemoteThread", "CreateRemoteThreadEx", "NtCreateThreadEx", "QueueUserAPC",
        "SetWindowsHookEx", "SetWindowsHookExW", "SetWindowsHookExA",
        "SendInput", "keybd_event", "mouse_event", "NtWriteVirtualMemory", "NtReadVirtualMemory",
        "DebugActiveProcess", "SetThreadContext", "DuplicateHandle"
    };

    // Every assembly we ship. Add new projects here.
    private static readonly Assembly[] Shipped =
    {
        typeof(PlayKit.App).Assembly,
        typeof(PlayKit.Core.ProfileEngine).Assembly,
        typeof(PlayKit.Audio.AudioEndpointSwitcher).Assembly,
    };

    [Fact]
    public void No_shipped_assembly_imports_a_forbidden_native_function()
    {
        var hits = new List<string>();
        const BindingFlags all = BindingFlags.Public | BindingFlags.NonPublic |
                                 BindingFlags.Static | BindingFlags.Instance | BindingFlags.DeclaredOnly;
        foreach (var asm in Shipped)
        foreach (var type in asm.GetTypes())
        foreach (var m in type.GetMethods(all))
        {
            if (!m.Attributes.HasFlag(MethodAttributes.PinvokeImpl)) continue;
            var dll = m.GetCustomAttribute<DllImportAttribute>();
            string entry = dll?.EntryPoint ?? m.Name;
            // LibraryImport-generated locals are named like "<OpenProcess>g____PInvoke|0_0"
            if (Forbidden.Contains(entry) || Forbidden.Any(f => m.Name.Contains($"<{f}>")))
                hits.Add($"{asm.GetName().Name}: {type.FullName}.{m.Name} -> {dll?.Value}!{entry}");
        }
        Assert.True(hits.Count == 0, "Forbidden P/Invokes:\n" + string.Join("\n", hits));
    }
}
```

`DuplicateHandle` is in the list because duplicating a handle *out of* another process needs `PROCESS_DUP_HANDLE` on it. If you ever genuinely need it for your own processes, give it its own reviewed allow entry rather than deleting it from the list.

### Step 2 — make the access-mask gate impossible to bypass by accident

`SafeProcessQuery` above hard-codes `0x1000`. The exit watcher needs `SYNCHRONIZE` (`0x00100000`) too. Put both in one enum-guarded gate and make every other `OpenProcess` declaration in the codebase a test failure.

Not run — check before use.
```csharp
// src/PlayKit.Core/Interop/ProcessGate.cs
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;

public enum AllowedAccess : uint
{
    QueryLimited = 0x00001000,  // PROCESS_QUERY_LIMITED_INFORMATION
    Synchronize  = 0x00100000,  // SYNCHRONIZE
}

public static partial class ProcessGate
{
    [LibraryImport("kernel32.dll", SetLastError = true)]
    private static partial SafeProcessHandle OpenProcess(uint access, [MarshalAs(UnmanagedType.Bool)] bool inherit, uint pid);

    /// Opens another process with exactly one allowed right. Returns null if denied or gone.
    public static SafeProcessHandle? Open(uint pid, AllowedAccess access)
    {
        if (access is not (AllowedAccess.QueryLimited or AllowedAccess.Synchronize))
            throw new InvalidOperationException($"Access 0x{(uint)access:X} is not allowed by policy.");
        var h = OpenProcess((uint)access, false, pid);
        if (h.IsInvalid) { h.Dispose(); return null; }   // ERROR_ACCESS_DENIED (5) is normal for protected games
        return h;
    }
}
```

Add a second reflection test: the only type allowed to declare a P/Invoke whose entry point is `OpenProcess` is `ProcessGate`. That turns "one wrapper" from a convention into a rule.

### Step 3 — "anti-cheat titles" mode

Keep a small, editable list of executables (lower-case file names) that ship with kernel anti-cheat. When the foreground exe matches, PlayKit switches the audio device as normal but turns off everything optional: overlay, crosshair, priority tweaks, OpenRGB sync. The list below is an example only; exe names change between game versions (**unverified** for each title on 2026-11-28), so ship it as a JSON file you can update without a new build.

Not run — check before use.
```csharp
// src/PlayKit.Core/Compat/AntiCheatTitles.cs
using System.Text.Json;

public sealed record AntiCheatTitle(string Exe, string Game, string AntiCheat);

public sealed class AntiCheatTitles
{
    private readonly Dictionary<string, AntiCheatTitle> _byExe;

    public AntiCheatTitles(IEnumerable<AntiCheatTitle> titles) =>
        _byExe = titles.ToDictionary(t => t.Exe.ToLowerInvariant());

    public static AntiCheatTitles Load(string path) =>
        new(JsonSerializer.Deserialize<List<AntiCheatTitle>>(File.ReadAllText(path)) ?? new());

    public AntiCheatTitle? Match(string exePath) =>
        _byExe.TryGetValue(Path.GetFileName(exePath).ToLowerInvariant(), out var t) ? t : null;
}

public sealed class FeaturePolicy(AntiCheatTitles titles, Settings settings)
{
    /// Called by the foreground watcher (WINEVENT_OUTOFCONTEXT) with the exe path from ProcessGate.
    public FeatureSet For(string exePath)
    {
        var match = titles.Match(exePath);
        bool strict = match is not null && settings.AntiCheatTitlesMode; // default: on
        return new FeatureSet(
            AudioSwitch:     true,              // Windows Core Audio, never touches the game
            Overlay:         !strict && settings.OverlayEnabled,
            Crosshair:       !strict && settings.CrosshairEnabled,
            PriorityTweaks:  !strict && settings.PriorityTweaksEnabled,
            RgbSync:         !strict && settings.RgbSyncEnabled,
            Reason:          strict ? $"{match!.Game} uses {match.AntiCheat}: optional features paused" : null);
    }
}

public sealed record FeatureSet(bool AudioSwitch, bool Overlay, bool Crosshair,
                                bool PriorityTweaks, bool RgbSync, string? Reason);
```

Example `anticheat-titles.json` (example names, check each before shipping):

```json
[
  { "Exe": "VALORANT-Win64-Shipping.exe", "Game": "VALORANT", "AntiCheat": "Riot Vanguard" },
  { "Exe": "cs2.exe", "Game": "Counter-Strike 2", "AntiCheat": "VAC" },
  { "Exe": "FortniteClient-Win64-Shipping.exe", "Game": "Fortnite", "AntiCheat": "EAC / BattlEye" }
]
```

Show `Reason` as a one-line tray tooltip so the user knows why the overlay vanished. Never present this as "making the app safe"; it is a belt-and-braces mode on top of a design that already avoids the game process.

### Step 4 — record each release's test run as data

Keep the compatibility table as a JSON file in the repo and render it to the website. One row per (game, anti-cheat, app version):

Not run — check before use.
```csharp
public sealed record CompatResult(
    string Game, string AntiCheat, string AppVersion, DateOnly Tested,
    string Mode,          // "offline", "practice", "casual"
    bool LaunchedClean, bool ProfileApplied, bool OverlayTested,
    string Notes);        // e.g. "overlay paused by anti-cheat titles mode"
```

Release gate: the build fails if `CompatResult` rows for the current `AppVersion` are missing for any anti-cheat family that had rows for the previous version. That forces the game matrix in the test protocol to actually run.

### Step 5 — the handle audit, scripted

Run Sysinternals Handle against your own process with a game open and save the output next to the release notes: `handle.exe -a -p PlayKit.exe > handle-audit-1.4.0.txt`. Search it for the game's exe name. Expected result: no `Process` handle to the game, or only the `SYNCHRONIZE` exit-watcher handle (Process Explorer shows the granted access mask in the handle's properties as `0x00100000`).

## Pitfalls
- **"It's read-only, so it's fine."** Reading game memory is still cheating behaviour. Fix: no `PROCESS_VM_READ`, ever.
- **A helpful dependency.** A hardware-monitoring NuGet that bundles a ring-0 driver (WinRing0-style). Fix: audit dependencies for `.sys` files and driver install calls.
- **Priority changes on the game.** `PROCESS_SET_INFORMATION` on a protected game fails and can be logged. Fix: never target game processes; only user-picked background apps.
- **Unsigned helper with a vague name.** Looks like malware. Fix: sign everything; descriptive names and version info.
- **Testing on a ranked main account.** Fix: offline/practice modes, then a dedicated account if the game allows it.
- **Shipping an "anti-cheat compatible" claim from one test.** Fix: dated table, "tested by the developer/community, not guaranteed".
- **`Process.GetProcessesByName("game")[0].MainWindowHandle`.** Looks harmless but `MainWindowHandle` and `HasExited` can open the process with more rights than query-limited on some .NET versions (**unverified** for .NET 10). Fix: get the window from the foreground hook (`hwnd` in the WinEvent callback) and the pid from `GetWindowThreadProcessId`.
- **A crash reporter that walks all processes.** Some crash/telemetry SDKs collect "running modules". Fix: turn that collection off or drop the SDK.

## FAQ

**Are Windows or driver settings (default audio device, power plan, NVAPI/ADLX colour) an anti-cheat risk?**
No public anti-cheat statement targets them: the calls go to Windows or the GPU driver, not the game, the same path as the Sound settings, Control Panel and NVIDIA/AMD sliders. Still say "not guaranteed"; for colour specifically see [[Display Colour and Vibrance APIs]].

**Can I read the game's exe path to pick a profile?**
Yes, with `PROCESS_QUERY_LIMITED_INFORMATION` (`0x1000`) and `QueryFullProcessImageName`. That right is granted even for many protected processes because it reveals nothing inside them. See [[Game Detection and Per-Game Profiles]].

**Does `SetWinEventHook` inject a DLL?**
Only if you pass `WINEVENT_INCONTEXT`. With `WINEVENT_OUTOFCONTEXT` (`0x0000`) the callback runs in your own process via your message loop, which is what the foreground watcher in [[Game Detection and Per-Game Profiles]] uses.

**Is a transparent topmost overlay window OK with Vanguard or EAC?**
It is outside the game process, which is the line every vendor draws, but no vendor promises it is safe and exclusive-fullscreen games may hide it. Keep overlays optional and paused in anti-cheat titles mode; see [[Overlays, FPS Counters and Anti-Cheat Safety]].

**Can I read GPU temperature while a game runs?**
Yes, through NVML, ADLX or IGCL in user mode; none of them opens the game. Avoid libraries that install a ring-0 driver (WinRing0 and similar). See [[GPU Telemetry - Temps, Clocks and Power]].

**What about multi-monitor: does changing a setting on monitor 2 (refresh rate, brightness, colour) while the game is on monitor 1 matter?**
Not for anti-cheat; it is still a per-display Windows or driver setting. It matters for users (they may want it only on the game monitor), so profiles should store a display target; see [[HDR, Monitors and Multi-Monitor]].

**A user says they were banned and blames the app. What now?**
Follow the support playbook: collect the exact message, ask them to retest with the app fully closed, check your handle audit for that version, and contact the vendor's support with your signed hashes. Never claim you can get a ban reversed.

**Can I put "works with Valorant" on the store page?**
Only as a dated, tested statement ("tested by us on 2026-11-28 with PlayKit 1.4, not guaranteed"), and never "ban-safe" or "undetectable". See [[Store Listing and Screenshots for a Gaming Utility]].

**Should I ship a kernel driver for better hardware access?**
No. Drivers are the most common thing anti-cheats block, a vulnerable driver can sink your whole app, and Windows' vulnerable driver blocklist may refuse it anyway.

**Does FACEIT's TPM/Secure Boot/VBS requirement affect my utility?**
Only if your app ships a driver or tells users to change those settings. An app that uses user-mode APIs is unaffected; a driver that isn't HVCI-compatible may not load with VBS on, and advice to disable VBS or Secure Boot breaks FACEIT for that user.

**Can my Roblox tool unlock FPS?**
Not by editing memory or non-allowlisted Fast Flags. Use Roblox's own frame-rate setting and only the flags on Roblox's published allowlist.

**Is screen capture alone a risk?**
Capture for screenshots, clips or a stream is normal (Game Bar and OBS do it). Capture combined with synthetic input is the pixel-bot pattern; never combine them.

## Unverified / changes fast
- All anti-cheat behaviour (no vendor publishes allow-lists; policies change silently).
- Whether unsigned binaries or packers raise ban risk (no public statement).
- Default state of the Microsoft vulnerable driver blocklist on current Windows 11 builds.
- BattlEye/EAC/Ricochet behaviour beyond the statements quoted above. EAC's own site (easy.ac) and the Epic help/EOS pages refused automated fetches on 2026-11-28, so the EAC rows come from search summaries of those pages; re-read them in a browser before quoting them publicly.
- Per-game overrides (for example, which BattlEye titles currently block ReShade) change without notice.

- Current name and eligibility rules of Microsoft's cloud code-signing service.
- Roblox in-game maximum frame-rate setting (date, range) and multi-instance stance.
- Whether any anti-cheat scans window titles/process names for keywords (public reports only).
- Any anti-cheat moving out of the kernel under Microsoft's Windows Resiliency Initiative.

## Key takeaways
- Compatibility comes from design: query-only process access, OS/driver APIs, external overlays, no drivers, no input automation.
- Enforce it with a single process-access gate and a CI forbidden-API scan.
- Test a small game matrix every release, publish the results honestly, and never promise "ban-proof".

## Feature ideas to reuse
- A built-in "Compatibility report" page listing exactly which Windows APIs the app uses.
- An "anti-cheat titles" mode that disables optional features (overlay, priority tweaks) automatically for listed games.
- An in-app link to the public compatibility table, filtered to the user's installed games.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Group 5 lists the injection-based tools (Special K, ReShade, OptiScaler) as what *not* to copy for a paid utility; FanControl's driver story is in Group 1.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and Twinkle Tray show external-window, no-injection designs at scale.
- [[Template - WPF Tray Utility]] — where `ProcessGate` and the forbidden-API test slot into the project layout.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `LibraryImport`, `SafeHandle` and `SetLastError` patterns used in the worked example.
- [[Postmortems - Supply Chain and Update Failures]] — why one bad bundled component (or driver) can taint a trusted app.
- OpenProcess and process access rights: https://learn.microsoft.com/en-us/windows/win32/procthread/process-security-and-access-rights
- QueryFullProcessImageNameW: https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-queryfullprocessimagenamew
- BattlEye FAQ (the most explicit first-party statement): https://www.battleye.com/support/faq/

- Bloxstrap (open-source Roblox bootstrapper; check its licence before reusing code): https://github.com/bloxstraplabs/bloxstrap
- [[Reference Repos - Roblox and Luau]] — Roblox-side reference code.
- [[Secure Auto-Update and Supply-Chain Safety]] — updater signature checks.

## Sources
- https://www.battleye.com/support/faq/ — fetched 2026-11-28 (overlays/visual tools, kicks vs bans, blocked files, vulnerable drivers, HW stack protection, test-signing, false-positive contact)
- https://support.activision.com/articles/ricochet-overview — fetched 2026-11-28, page dated 2026-10-20 (driver scope, lifecycle, no opt-out)
- https://www.epicgames.com/help/c-32735058/c-37477814/easy-anti-cheat-error-game-security-violation-detected-a19193670 — via search 2026-11-28 (background software cause)
- https://dev.epicgames.com/docs/epic-online-services/trust-and-safety/anti-cheat-interfaces/using-anti-cheat — via search 2026-11-28 (conflicts with other anti-cheats and system-library patching)
- https://dev.epicgames.com/docs/epic-online-services/release-notes — via search 2026-11-28 (Steam overlay fixes)
- https://www.epicgames.com/help/technical-support-c-36624475/third-party-support-c-40714782/disallowed-program-kick-battleye-a20061018 — via search 2026-11-28 (Fortnite disallowed-program categories; fetch refused)
- https://support.riotgames.com/riot/performance/what-is-vanguard — rechecked 2026-11 (kernel driver, boot start, block notifications, Secure-Boot-like standards)
- https://learn.microsoft.com/en-us/sysinternals/downloads/handle — Sysinternals Handle (not re-checked 2026-11)
- https://learn.microsoft.com/en-us/windows/security/application-security/application-control/app-control-for-business/design/microsoft-recommended-driver-block-rules — vulnerable driver blocklist (not re-checked 2026-11)
- https://github.com/Rem0o/FanControl.Releases/issues/1694
- https://www.epicgames.com/help/en-US/c-202300000001639/c-202300000001736/a202300000013813
- https://www.pcgamer.com/valve-warns-counter-strike-2-players-use-amds-anti-lag-feature-get-banned
- https://www.tomshardware.com/news/counter-strike-2-check-amd-drivers-anti-lag-plus-prevent-bans
- https://store.steampowered.com/app/993090/Lossless_Scaling/
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook

- https://support.faceit.com/hc/en-us/articles/23117181142556 — FACEIT Windows Security Requirements FAQ: TPM 2.0 and Secure Boot from 2025-11-25 (search, 2026-12-01)
- https://support.faceit.com/hc/en-us/articles/22851956652956-Known-issues-with-Anti-Cheat-Requirements — IOMMU/VBS rollout (search, 2026-12-01)
- https://devforum.roblox.com/t/allowlist-for-local-client-configuration-via-fast-flags/3966569 — Roblox Fast Flag allowlist announcement (search, 2026-12-01)
- https://support.microsoft.com/windows/microsoft-defender-antivirus-alert-vulnerabledriver-winnt-winring0-eb057830-d77b-41a2-9a34-015a5d203c42 — Defender WinRing0 detection, CVE-2020-14979 (search, 2026-12-01)
- https://blogs.windows.com/windowsexperience/2025/06/26/the-windows-resiliency-initiative-building-resilience-for-a-future-ready-enterprise — Windows Resiliency Initiative (search result, 2026-12-01; anti-cheat link from press coverage only)

## Related
- [[Overlays, FPS Counters and Anti-Cheat Safety]] — anti-cheat families, overlay design
- [[Game Detection and Per-Game Profiles]] — the query-limited path in practice
- [[Project Walkthrough - Gaming Tray Utility]] — `ProcessExitWatcher`, `SafeProcessQuery` in context
- [[Crosshair Overlay Without Injection]] — fairness rules for crosshairs
- [[Code Signing and SmartScreen]] — signing every binary
- [[Antivirus False Positives]] — AV heuristics overlap with anti-cheat heuristics
- [[Customer Support and Refunds Playbook]] — support tone and macros
- [[Desktop App Release Checklist]] — the general release checklist this plugs into
