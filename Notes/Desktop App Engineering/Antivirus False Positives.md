---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, antivirus]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Why legit Windows utilities get flagged by Defender and other antivirus engines (packers, hooks, WinRing0, injection, PUA tweaks), how to remove the triggers, a release-day scan workflow, where to submit false positives, and how winget and Smart App Control react."
use-when: ["Defender or another engine quarantines your installer or exe", "choosing a packaging route that won't look like a dropper", "preparing release-day antivirus checks", "a winget PR fails with Binary-Validation-Error or Validation-Defender-Error", "writing a public antivirus FAQ page"]
stack: [windows, defender, dotnet, python, tauri, electron, velopack]
level: intermediate
verified: 2026-11-27
---

# Antivirus False Positives

> [!summary] TL;DR
> - **SmartScreen and antivirus are different systems.** SmartScreen judges reputation (fix: signing + time, or the Store). Antivirus judges content and behaviour (fix: remove the trigger, then submit a false positive).
> - **Top triggers:** single-file self-extractors (PyInstaller `--onefile`, UPX), unsigned new hashes, global hooks, memory reading/injection, bundled vulnerable drivers (**WinRing0 is detected on purpose — not a false positive**), silent system tweaks, "download and run" updaters, hidden PowerShell.
> - **Safest stack:** signed .NET folder publish inside a signed Velopack `Setup.exe`, documented APIs only, `RegisterHotKey` instead of hooks, opt-in persistence.
> - **Release-day routine:** clean-VM Defender scan → VirusTotal web upload → submit FPs (WDSI as *Software developer*) → publish hashes in a public FAQ → re-scan after 24–48 h.
> - **winget runs several AV engines** on every submission; a `Binary-Validation-Error` that the vendor won't clear means the package is rejected until you change the code.

Gaming utilities, system tweakers and Python-packaged tools are the most likely apps to get flagged by Defender or other engines. A detection costs refunds and reviews, and can get the app delisted. Signing helps with both SmartScreen and antivirus but fixes neither on its own. See [[Code Signing and SmartScreen]].

## Use this note when
- A user, a store or winget reports your file as malware.
- You are choosing how to package a Python, .NET, Tauri or Electron app.
- You are about to release and want the AV checks in order.
- You are designing a gaming utility that touches drivers, other processes or input.

Read something else when:
- The problem is the "Windows protected your PC" prompt with *Run anyway*: that is SmartScreen → [[Code Signing and SmartScreen]].
- A game's anti-cheat blocks or bans your tool → [[Anti-Cheat Compatibility Checklist]] and [[Overlays, FPS Counters and Anti-Cheat Safety]].
- You need the whole release routine → [[Desktop App Release Checklist]].

## Two systems, two different fixes

| | SmartScreen | Antivirus (Defender and others) |
|---|---|---|
| What the user sees | "Windows protected your PC" with *More info → Run anyway* | File quarantined or deleted, "Threat found", installer fails half-way |
| What it judges | Reputation of the publisher and the file hash | Content and behaviour: signatures, heuristics, machine learning, cloud lookups |
| What fixes it | Signing plus time (clean installs), or the Microsoft Store | Removing the trigger, then a false-positive submission to each vendor |
| Can you submit? | No manual consumer reputation submission | Yes: WDSI for Microsoft, plus each vendor's own portal |

**Smart App Control** (Windows 11) sits in between: it blocks **unsigned** executables unless they already have positive reputation, and it checks every executable, not only downloads. It isn't an AV detection, but users describe it the same way ("Windows blocked my app"). The fix is the SmartScreen fix: sign every PE file and let reputation build. Smart App Control can only be turned on during a clean Windows install, and once a user turns it off it stays off (**unverified** for 2026 builds), so many machines won't have it — but the strictest test VM should.

## Why legit utilities get flagged

| Trigger | Typical in | Why it looks bad |
|---|---|---|
| **Self-extracting single-file packers** (PyInstaller `--onefile`, Nuitka `--onefile`, UPX) | Python tools | Unpacks a runtime to `%TEMP%` and runs it, which is the same pattern as droppers. PyInstaller's stock bootloader is shared with lots of malware |
| **Unsigned, brand-new hash, low prevalence** | Every first release | No reputation at all |
| **Low-level keyboard/mouse hooks** (`SetWindowsHookEx`) | Hotkey/macro tools | Keylogger behaviour |
| **Reading/writing other processes' memory, DLL injection** | Overlays, trainers, FPS tools | Cheat/malware behaviour. Also trips game anti-cheat |
| **Bundled kernel drivers**, especially **WinRing0** | Fan control, RGB, hardware monitors, display tweakers | Defender flags WinRing0 as `VulnerableDriver:WinNT/Winring0` / `HackTool:Win32/Winring0` (CVE-2020-14979). Microsoft says the detection is **valid**. The vulnerable-driver blocklist ships through Windows Update |
| **System tweaks** (disabling services, Defender settings, telemetry, registry policy edits) | "Debloat" / optimiser tools | PUA heuristics |
| **Downloading and running executables** | Updaters, "installer stubs" | Downloader-trojan pattern |
| **Persistence** (Run key, scheduled task, service) without user consent | Tray apps | Persistence heuristics |
| **Obfuscation / encrypted resources** | Licence protection | Hides intent from scanners |
| **Screen capture, clipboard reading, input simulation** (`SendInput`) | Macro tools, clipboard managers, screenshot tools, overlays | Spyware-like capabilities, especially combined with network access |
| **Blank or inconsistent metadata** | Hobby builds | No CompanyName, FileDescription or version resource. No icon. Random exe names |
| **Scripts that launch hidden PowerShell / cmd** | "Helper" actions | Living-off-the-land patterns (`powershell -enc`, `-WindowStyle Hidden`) are heavily scored |
| **Self-modifying or runtime-compiled code** (dynamic assembly loading from downloaded bytes) | Plugin systems, licence checks | Looks like a loader. Load plugins from signed files on disk instead |
| **Writing into other apps' folders or `System32`** | "Fix" tools, mod installers | Tampering pattern; ask for consent and stay in your own folders |
| **Network beacon on first run before any UI** | Telemetry, licence activation | Command-and-control pattern; show UI first and make telemetry opt-in |

## How the stack choices in this section score

| Choice from this section | AV risk | Why |
|---|---|---|
| .NET folder publish inside Velopack `Setup.exe`, signed | Low | Normal installer, normal folder of signed PE files, per-user location. Velopack's Setup and Update.exe are signed with your identity when you sign at pack time |
| .NET single-file publish | Low to medium (unverified) | A plain single-file app is fine in most reports. Settings that extract native libraries to a temp folder at run time (`IncludeNativeLibrariesForSelfExtract`) bring back the dropper pattern, so test before shipping |
| .NET Native AOT exe, signed | Low (unverified) | A normal native PE with no extraction. Small and fast to scan |
| MSIX (Store-signed) | Very low | Microsoft-signed, installed into a protected location |
| Tauri 2 NSIS installer, signed | Low | Small native exe plus WebView2 |
| Electron, signed | Low to medium | Big, but common and well known to engines |
| C++ helper with documented APIs | Low | As long as it doesn't hook, inject or load drivers |
| Python + PyInstaller `--onefile` | **High** | See the packer row above |
| Python + PyInstaller `--onedir` inside a signed installer, rebuilt bootloader | Medium | Much better; some engines still flag the embedded interpreter |
| Commercial .NET obfuscator / packer | Medium to high | Obfuscation is itself a heuristic signal |
| Anything with WinRing0 or another blocklisted driver | **Detected by design** | Don't ship it |

## How to reduce them

**Packaging**
- **Don't ship single-file self-extractors.** Prefer folder builds inside a normal installer:
  - PyInstaller: `--onedir` (default) instead of `--onefile`. Avoid UPX.
  - Nuitka: `--standalone` (folder) instead of `--onefile`. Reports suggest Nuitka standalone gets far fewer hits than PyInstaller onefile, but the evidence is anecdotal and some engines still flag the embedded Python.
  - .NET: framework-dependent or self-contained **folder** publish. Single-file .NET publish is generally fine, but test it (unverified).
- **Rebuild the PyInstaller bootloader from source** so your exe doesn't share bytes with known-bad samples. Maintainers and users report this clears most detections. It is not permanent, because heuristics adapt. (The exact build steps change between PyInstaller versions. Follow the PyInstaller docs for your version; not re-checked here.)
- Install to a normal location (`%LOCALAPPDATA%\Programs`, the Velopack default `%LOCALAPPDATA%\{packId}`, or Program Files), not `%TEMP%`. Path conventions are in [[Windows Paths Registry and Protocol Handlers Reference]].
- Don't rename or re-zip binaries after signing. Every changed byte is a new hash with no reputation, and it may break the signature.

**Signing and identity**
- Sign every PE file and timestamp it. Use one stable publisher identity.
- Consistent metadata: version info resource (CompanyName, ProductName, FileDescription, version), an app manifest, and an icon. Files with blank metadata look suspicious. In .NET these come from `Directory.Build.props` ([[Desktop Starter Template]]).
- Ship a **VERSIONINFO that matches the installer and the Add/Remove Programs entry**. Mismatched names across files look like repackaging.

Not run — check before use.
```xml
<!-- Directory.Build.props: metadata every shipped PE file should carry -->
<PropertyGroup>
  <Company>YourCompany</Company>
  <Product>My Utility</Product>
  <AssemblyTitle>My Utility</AssemblyTitle>
  <Description>Tray utility that switches display profiles</Description>
  <Copyright>© 2026 YourCompany</Copyright>
  <ApplicationIcon>Assets\app.ico</ApplicationIcon>
  <ApplicationManifest>app.manifest</ApplicationManifest>
</PropertyGroup>
```

**Behaviour**
- Use `RegisterHotKey`, not global hooks ([[Tray Startup Single Instance and Hotkeys]]).
- Use **documented APIs** for display work: `ChangeDisplaySettingsEx`, the DisplayConfig APIs, and monitor DDC/CI through the Monitor Configuration API (`dxva2` `SetVCPFeature`). Avoid undocumented driver hacks. See [[Display Colour and Vibrance APIs]].
- **Do not bundle WinRing0.** If you need hardware access, use a maintained, signed driver or vendor SDK (the PawnIO replacement mentioned in community discussions is unverified), or drop the feature. Never tell users to disable the vulnerable-driver blocklist.
- Don't inject into games. Overlays should be separate topmost windows. For anything in-game, use official APIs (game bar widgets, vendor SDKs).
- Make persistence (startup, services) explicit and opt-in, and remove it cleanly on uninstall. Velopack's `OnBeforeUninstallFastCallback` is the place to delete your Run value ([[Packaging and Installers]]).
- Updaters: download over HTTPS, verify the signature/hash before running, and only from your own domain or GitHub Releases. Velopack and the Tauri updater do this for you. Don't write your own "download exe to temp and run it" code.
- Admin work goes through a small signed helper with a narrow, validated command set ([[IPC and Background Workers]]), not through PowerShell one-liners built from strings.
- Clipboard managers, secret-handling apps and macro tools: use clipboard and `SendInput` only in response to a user action, and say so in your docs.

**Process**
1. Before every release, scan the installer **and** the main exe on VirusTotal (via the web UI; don't automate uploads of customer data).
2. If Defender flags it: submit to **Microsoft Security Intelligence (WDSI)** as a software developer false positive. Also submit to other vendors' false-positive portals.
3. Keep a public "Antivirus false positives" FAQ with the SHA256 of each release, the publisher name and a submission status.
4. Track detections per release in your release checklist ([[Desktop App Release Checklist]]).

## Release-day AV workflow

```mermaid
flowchart TD
    A[Signed release candidate<br/>from CI] --> B[Local Defender scan<br/>on clean VM]
    B --> C[VirusTotal web upload:<br/>Setup.exe + main exe]
    C --> D{Any detections?}
    D -- No --> E[Publish, record hashes<br/>in AV FAQ]
    D -- "Yes: 1-2 minor engines" --> F[Submit FP to those vendors<br/>publish, note in FAQ]
    D -- "Yes: Defender or many engines" --> G[Stop. Find the trigger:<br/>packer? hook? driver? script?]
    G --> H{Trigger removable?}
    H -- Yes --> I[Fix, rebuild, re-sign] --> B
    H -- No, it's a false positive --> J[WDSI submission as developer<br/>wait for verdict] --> B
```

### Step 1: scan locally on the clean VM
On the test VM from [[Desktop Testing Crash Reporting and CI]] (Defender on, cloud protection on, Smart App Control on if possible), download the installer **through Edge**, install as a standard user, and run a custom scan of the install folder. From an admin prompt (command from memory, so check `MpCmdRun -?` on your machine):

Not run — check before use.
```powershell
& "$env:ProgramFiles\Windows Defender\MpCmdRun.exe" -Scan -ScanType 3 -File "$env:LOCALAPPDATA\YourCompany.MyUtility" -DisableRemediation
Get-MpThreatDetection | Select-Object -First 5      # recent detections, if any
```
Cloud-delivered protection can verdict a file differently over the first hours or days after release. A clean scan at minute five doesn't guarantee a clean scan on day two. Re-scan the published files after 24 to 48 hours.

Other useful Defender commands on the VM (all standard Defender PowerShell cmdlets; check parameters with `Get-Help`):

Not run — check before use.
```powershell
Update-MpSignature                                   # get the newest definitions before scanning
Get-MpComputerStatus | Select AntivirusSignatureVersion, AMProductVersion, IsTamperProtected
Start-MpScan -ScanType CustomScan -ScanPath "$env:LOCALAPPDATA\YourCompany.MyUtility"
Get-MpThreat | Select ThreatName, Resources          # names to paste into the WDSI form
```

### Step 2: VirusTotal
- Upload `Setup.exe` and the main exe through the web UI. Don't upload builds that contain customer data or secrets. Remember uploads are shared with security vendors and are effectively public.
- Detections from one or two small engines with generic names (`Generic.ML`, `Suspicious.AI`, `Unsafe`) are common for new files. Detections from Defender, or from many engines with the same family name, mean something real is triggering it.
- Note the result per release. A sudden jump from 0 to 8 detections after a dependency update tells you where to look.

### Step 3: submit to Microsoft (WDSI)
The form's exact fields were not re-checked this session (unverified), but the flow is:
1. Go to the Microsoft Security Intelligence file submission page and choose the **Software developer** role. Sign in with a Microsoft account so you can track it.
2. Upload the exact file (a zip with a password is normally accepted for large files; check the form's current rules).
3. Pick "Incorrectly detected as malware/malicious" and paste the detection name exactly as Defender shows it.
4. In the notes, say what the app does, why it needs any sensitive behaviour, the publisher name on the signature, and the download URL.
5. When you get a "no longer detected" verdict, users may still need newer definitions. Tell them to run Windows Update or **Update definitions** in Windows Security.

The same WDSI portal is where Microsoft points developers whose **signed** files keep getting SmartScreen prompts, and where winget tells you to send `Validation-Defender-Error` and `URL-Validation-Error` cases.

### Step 4: other vendors
Most vendors have a false-positive form or email address on their support site. Submit the same file and the same explanation. Keep a table of submissions:

| Release | Engine | Detection name | Submitted | Ticket | Status |
|---|---|---|---|---|---|
| 1.2.0 | Defender | Trojan:Win32/Wacatac.B!ml | 2026-11-27 | WDSI-xxxx | Cleared 2026-11-28 |

### Step 5: the public FAQ page
A short page linked from your download page and from the app's Help menu:
- What the app does, and which sensitive things it does on purpose (hotkeys, startup, clipboard), with how to turn them off.
- The expected **publisher name** on the digital signature, and how to check it (right-click > Properties > Digital Signatures).
- SHA256 for every file in every release. CI already writes `SHA256SUMS.txt` ([[Desktop Testing Crash Reporting and CI]]):

  Not run — check before use.
  ```powershell
  Get-FileHash .\YourCompany.MyUtility-win-Setup.exe -Algorithm SHA256
  ```
- Current known detections and their submission status.
- Never tell users to turn Defender off or add a blanket exclusion. Tell them how to restore a quarantined file only after you've confirmed the file hash matches.

## winget and antivirus
Every winget-pkgs pull request runs the installer through **several antivirus engines** and a dynamic install test. Labels you may see:

| Label | Meaning | What to do |
|---|---|---|
| `Binary-Validation-Error` | The installer failed the **Installers Scan** across AV configurations. Microsoft first asks the vendor whether it's a false positive | If the vendor can't clear it, the PR is rejected. Remove the code flagged as PUA and resubmit. Legit low-level debugging tools can be refused outright |
| `Validation-Defender-Error` | Defender reported a problem during dynamic testing | Install, run a Defender full scan to reproduce. Fix the binary or submit to WDSI. If you can't reproduce, comment on the PR |
| `URL-Validation-Error` | Installer URL returned 403/404 **or failed URL reputation** | Fix the URL, or submit the URL to WDSI for review |
| `Validation-Unattended-Failed` | Install timed out — usually not silent | Make sure the silent switch works with no UI |
| `Validation-Uninstall-Error` | Uninstall left things behind | Clean up Run keys, folders, protocol handlers on uninstall |
| `Error-Analysis-Timeout` | The binary test timed out | A Microsoft engineer investigates; wait |

A rejected winget package is a strong signal that a lot of real users' AV will complain too. Treat it as a blocker, not paperwork.

## Special notes by app type
- **Gaming utilities**: the biggest risks are drivers (WinRing0), memory reading and injection. Anti-cheat systems (EAC, BattlEye, Vanguard) may also block or ban for tools that touch game processes, even benign ones. Stay outside the game process. See [[Anti-Cheat Compatibility Checklist]].
- **Display/driver tools**: changing refresh rate or resolution through documented APIs is fine. Patching EDID, overriding drivers or installing kernel components will be flagged and can brick setups, so think hard before you do it. Colour changes via vendor SDKs (NVAPI, ADL) are documented and fine; see [[GPU Vendor Wrapper Design]].
- **Security apps** (authenticators, file encryptors, credential tools): avoid packers and obfuscation. Security reviewers and AV both distrust them. Clipboard monitoring and browser-extension native messaging hosts are legitimate but should be documented. Clipboard history exclusion and capture protection are covered in [[Notifications Settings Logging and System Integration]] and [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- **Python tools you sell**: either accept onedir + installer + signing + bootloader rebuild, or port the shipped product to C#/Rust.
- **Licence protection**: commercial obfuscators and packers for .NET often trigger detections on their own. If you must protect licence code, prefer server-side checks and plain, signed binaries over packing ([[Monetisation and Payments]], [[Licensing and Anti-Piracy]]).

## Stack-specific notes

| Stack | Known AV friction | What helps |
|---|---|---|
| **Velopack (.NET)** | `Setup.exe` is a small bootstrapper that extracts and runs `Update.exe`; unsigned, it looks like a dropper | Sign at pack time so Setup.exe, Update.exe and the app are all signed with the same identity |
| **Tauri 2 (NSIS)** | NSIS installers and their plugins are common in malware too; the WebView2 bootstrapper downloads and runs an installer | Sign the installer and the app exe (`bundle.windows.signCommand`); prefer `embedBootstrapper` or `offlineInstaller` WebView2 modes for offline/enterprise users |
| **Electron (NSIS / Squirrel)** | Very large unpacked folder; Squirrel.Windows installs into `%LOCALAPPDATA%` and runs `Update.exe` | Sign every exe and `.node` native module; avoid shipping unused native modules |
| **Go binaries** | Go is widely used for malware; static Go exes get more `!ml` verdicts than C# or C++ of the same size (anecdotal) | Sign, add version resources (`goversioninfo` or similar), avoid `-ldflags="-H windowsgui"` hiding the console unless the tool is truly GUI |
| **Rust binaries** | Usually fine; stripped binaries with no metadata draw generic ML hits | Version resource via `winres`/`embed-resource`, sign |
| **AutoHotkey / AutoIt compiled scripts** | The compiled interpreter is heavily abused | Don't ship as a commercial product; port to C# or Rust |
| **Python** | See packer rows above | `--onedir`, rebuilt bootloader, installer, signing |

### Enterprise: Attack Surface Reduction (ASR)
Organisations running Microsoft Defender for Endpoint can enable the ASR rule "Block executable files from running unless they meet a prevalence, age, or trusted list criterion". A brand-new release hash can be blocked on those machines until it gains prevalence, even with no detection. For business customers:
- Offer an MSI or MSIX they can deploy and allow-list by publisher (certificate) rather than by hash.
- Publish your signing publisher name and certificate thumbprint so IT can add an indicator.
- Release on a predictable cadence and keep the previous version downloadable.
(Rule name as known from Defender docs; **unverified** against the 2026 rule list.)

## Diff what you ship, every release

Many surprise detections come from a dependency update that brought a new native DLL, a helper exe or a packer. Compare the published folders automatically.

Not run — check before use.
```powershell
# tools/Compare-ShippedFiles.ps1 -Old .\publish-1.2.0 -New .\publish-1.3.0
param([Parameter(Mandatory)][string]$Old, [Parameter(Mandatory)][string]$New)

function Get-Inventory($root) {
    Get-ChildItem $root -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring((Resolve-Path $root).Path.Length).TrimStart('\')
        $sig = Get-AuthenticodeSignature $_.FullName
        [pscustomobject]@{
            Path    = $rel
            Size    = $_.Length
            IsPE    = $_.Extension -in '.exe', '.dll', '.node', '.sys'
            Signed  = $sig.Status -eq 'Valid'
            Signer  = $sig.SignerCertificate.Subject
        }
    }
}
$a = Get-Inventory $Old | Group-Object Path -AsHashTable -AsString
$b = Get-Inventory $New
foreach ($f in $b) {
    if (-not $a.ContainsKey($f.Path)) { "NEW      $($f.Path)  PE=$($f.IsPE) Signed=$($f.Signed)" }
    elseif ([math]::Abs($f.Size - $a[$f.Path].Size) -gt 0.5 * [math]::Max(1, $a[$f.Path].Size)) { "RESIZED  $($f.Path)" }
}
$b | Where-Object { $_.IsPE -and -not $_.Signed } | ForEach-Object { "UNSIGNED $($_.Path)" }
```
Any `NEW` PE file or `UNSIGNED` line goes in the release issue with a reason before the release continues. Third-party DLLs signed by their vendor are fine; unsigned third-party DLLs should be signed by you (they ship under your name).

## AV FAQ page template

Not run — check before use. (Markdown for the website; fill the placeholders.)
```markdown
# Antivirus and Windows security warnings

**Publisher:** YourCompany Ltd (shown under Properties > Digital Signatures on every file).

## Why might my antivirus warn about My Utility?
My Utility is new software. Security products are cautious with files they haven't seen many times.
My Utility registers one global hotkey and, only if you turn it on, starts with Windows. It does not
install drivers, read other programs' memory or send your data anywhere.

## How do I check my download is genuine?
1. Right-click the file > Properties > Digital Signatures: the signer must be "YourCompany Ltd".
2. Compare the SHA-256 hash (PowerShell: `Get-FileHash .\MyUtility-Setup.exe`) with the table below.

| Version | File | SHA-256 |
|---|---|---|
| 1.3.0 | MyUtility-win-Setup.exe | `PASTE_HASH` |

## Current known detections
| Version | Product | Status |
|---|---|---|
| 1.3.0 | none known | — |

Please don't disable your antivirus. If a file is flagged, email support@example.com with the product name and detection name.
```

## Errors and fixes

| Symptom | Likely cause | Fix |
|---|---|---|
| Setup.exe deleted on download, before running | Cloud verdict on a new hash, or a packer pattern | Check that it is signed, scan on VirusTotal, submit to WDSI with the exact detection name |
| Installer runs, then the app exe is quarantined | The app exe itself triggers (hooks, injection, embedded scripts) | Find the behaviour: remove hooks, scripts, drivers. Then re-sign and resubmit |
| Detected only after an update to a dependency | A new library brought a packer, native helper or obfuscated code | Diff the published folder between releases; scan the new DLLs alone |
| `HackTool` / `VulnerableDriver` detection | A bundled driver on the blocklist (WinRing0 and similar) | Remove the driver. This is not a false positive |
| `PUA` / `PUP` detection | Tweaks without consent, bundled offers, aggressive persistence | Make every system change opt-in with a clear explanation and an undo |
| `Trojan:Win32/Wacatac.*!ml` or other `!ml` names | Machine-learning verdict on a new, low-prevalence file | Usually a genuine FP: sign, submit to WDSI, keep the metadata consistent |
| Only some customers see detections | Different engines, or old Defender definitions | Ask which product and version; tell them to update definitions |
| Smart App Control blocks the app | Unsigned or unknown file | Sign every PE file. Smart App Control relies on signatures and reputation |
| Detection returns after every release | New hash each time, and the trigger is still there | Fix the trigger, not just the submission. Release less often while reputation builds |
| Update succeeds, then the new version is quarantined | Update payload is a new hash, or the delta process looks like self-patching | Scan the update packages too; submit them; keep Update.exe signed |
| Enterprise customer's EDR blocks it | Their policy, not a vendor verdict | Give their IT your publisher name and hashes. MSI or winget packages help them allow-list it |
| winget PR: `Binary-Validation-Error` | One or more AV engines in the winget scan flagged it | See the winget table above; fix the code if the vendor won't clear it |
| winget PR: `Validation-Defender-Error` | Defender flagged during dynamic install | Reproduce with a full scan; fix or WDSI |

## Checklist
- [ ] No single-file self-extractor, no UPX, no obfuscator/packer.
- [ ] No WinRing0 or other blocklisted driver; no injection; no global hooks.
- [ ] Every shipped PE file signed, timestamped and carrying consistent version metadata.
- [ ] Persistence and system tweaks opt-in with undo; removed on uninstall.
- [ ] Clean-VM Defender scan with fresh definitions passed.
- [ ] VirusTotal count recorded for Setup.exe and main exe.
- [ ] FPs submitted (WDSI + vendors) and logged.
- [ ] Public AV FAQ updated with hashes and publisher name.
- [ ] Re-scan scheduled for 24–48 h after release.

## Quick reference

| Need | Where / command |
|---|---|
| Microsoft false-positive submission | `https://www.microsoft.com/en-us/wdsi/filesubmission` (choose *Software developer*) |
| Microsoft guidance on FPs for Defender for Endpoint | Defender false positives/negatives docs (Part 4: submit a file) |
| Multi-engine scan | VirusTotal web UI |
| Scan a folder | `MpCmdRun.exe -Scan -ScanType 3 -File <path>` or `Start-MpScan -ScanType CustomScan -ScanPath <path>` |
| Update definitions | `Update-MpSignature` |
| Recent detections | `Get-MpThreatDetection`, `Get-MpThreat` |
| Hash for the FAQ | `Get-FileHash <file> -Algorithm SHA256` |
| WinRing0 detection names | `VulnerableDriver:WinNT/Winring0`, `HackTool:Win32/Winring0` |

## Worked example
**Goal:** release a screenshot tray tool v1.3.0 without a Defender or winget AV rejection. Screen capture is one of the listed spyware-like triggers, so this is a realistic case. The app captures through the documented `Windows.Graphics.Capture` API, registers one global hotkey and starts at logon only when the user opts in.

**Step 1 — remove triggers before you build.** Check the code against the list above: no `SetWindowsHookEx` (use `RegisterHotKey`), no WinRing0 or other bundled driver, no `ReadProcessMemory` on other processes, no silent background captures or uploads, no hidden PowerShell, startup entry only after the user ticks the box. Publish as a signed folder (not a self-extracting single file), then pack with Velopack.

**Step 2 — hash and scan on the clean VM** (Windows 11 Home, Defender on, cloud protection on).

Not run — check before use.
```powershell
# Run as the standard user on the clean VM
$rel = "C:\drop\v1.3.0"
Get-ChildItem $rel -File | Get-FileHash -Algorithm SHA256 |
  ForEach-Object { "{0}  {1}" -f $_.Hash.ToLower(), (Split-Path $_.Path -Leaf) } |
  Set-Content "$rel\SHA256SUMS.txt" -Encoding utf8

& "$env:ProgramFiles\Windows Defender\MpCmdRun.exe" -SignatureUpdate
& "$env:ProgramFiles\Windows Defender\MpCmdRun.exe" -Scan -ScanType 3 -File $rel -DisableRemediation
Get-MpThreatDetection | Select-Object InitialDetectionTime, ThreatID, Resources
```
(`MpCmdRun` switches are from memory; see **Unverified** below.)

**Step 3 — install and run it.** Run `Setup.exe`, start the app, trigger the hotkey, take and save a capture, let an update check run. Behaviour detections often fire only at run time, so a clean static scan is not enough.

**Step 4 — VirusTotal (public build only).** Upload `Setup.exe` and the main exe through the web UI. If one or two minor engines flag it with a generic name, submit to them; if Microsoft flags it, stop and go to Step 5.

**Step 5 — submit to Microsoft as a software developer** at the WDSI portal with the signed file, the version and a one-line description ("screenshot utility; captures only on a user hotkey via Windows.Graphics.Capture; no drivers, no uploads"). Note the submission ID in the release issue.

**Step 6 — publish and re-scan.** Put the hashes on the download/FAQ page, ship, and re-scan the same files 24–48 hours later because cloud verdicts change. Track any detection in [[Desktop App Release Checklist]].

**Clipboard-history tool variant:** the extra triggers are a clipboard listener (`AddClipboardFormatListener`), `SendInput` to paste the chosen item and a local history database. Keep them in the signed main binary (no extra unsigned helper), never pack or obfuscate it, and say in the docs that history never leaves the PC.

## Worked example 2: a paid Python CLI tool flagged on every release

**Goal:** a command-line log-analysis tool written in Python, sold to small teams, built with `pyinstaller --onefile` and flagged by Defender (`Trojan:Win32/Wacatac.B!ml`) and five other engines on each release.

1. **Change the build shape.** `pyinstaller --onedir --noupx`, with the bootloader rebuilt from source for the PyInstaller version in use. The folder goes into a signed per-user installer (Inno Setup or a Velopack package), and the installer adds the folder to the user `PATH`.
2. **Add metadata.** A version file (`--version-file version.txt`) with CompanyName, FileDescription and ProductVersion matching the installer.
3. **Sign everything** in the folder: `loganalyzer.exe`, the bundled `python3x.dll`, `.pyd` extension modules. Unsigned `.pyd` files are a common leftover.
4. **Re-scan.** VirusTotal count drops from 6 to 1 generic ML engine (illustrative numbers); submit to that vendor and WDSI if Defender still flags.
5. **Plan B if detections stay:** port the hot path to a compiled language. Many teams eventually ship Python CLIs as a Rust or Go rewrite or as Nuitka `--standalone` builds; measure on VirusTotal before deciding.
6. **Distribution:** winget manifest with `InstallerType: inno` and `Commands: [loganalyzer]`, so `winget install` puts it on PATH; a winget `Binary-Validation-Error` is the signal the build is still not clean enough.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Clean at release | Defender (fresh definitions, cloud on) finds nothing statically **and** during a scripted run of the main features on the clean VM |
| Multi-engine | VirusTotal: zero detections from Defender and major consumer engines; any remaining generic ML hit has a submitted FP ticket |
| Build hygiene | Every PE file signed and timestamped with one identity, version resources consistent, no packers, no obfuscators, no blocklisted drivers |
| Change control | Shipped-file diff reviewed each release; any new native binary has a reason |
| Behaviour | No hooks, injection, hidden scripts or silent persistence; every sensitive capability is user-triggered and documented |
| Transparency | Public AV FAQ with publisher name, hashes and current detection status, linked from the download page and Help menu |
| Follow-up | Re-scan after 24–48 h recorded in the release issue; winget validation passed |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Suggesting `pyinstaller --onefile` (or UPX) for a distributed app | `--onedir` inside a signed installer, no UPX |
| Recommending users add a Defender exclusion | Never; fix the trigger or get the verdict reversed |
| Calling the WinRing0 detection a false positive | It is deliberate; remove the driver |
| Using `SetWindowsHookEx(WH_KEYBOARD_LL)` for a single hotkey | `RegisterHotKey` |
| Writing a "download exe to %TEMP% and run it" updater | Use Velopack, Tauri updater or electron-updater, which verify signatures |
| Running admin actions via `powershell -WindowStyle Hidden -EncodedCommand` | A signed helper with a narrow, validated command set |
| Adding an obfuscator to "protect" licence code | Plain signed binaries; server-side licence checks |
| Treating SmartScreen and Defender as one problem | SmartScreen = reputation (signing + time); Defender = content (remove trigger, submit FP) |
| Assuming signing alone clears detections | Signing helps reputation; behaviour still decides |

## Pitfalls
- **Arguing with vendors instead of removing the trigger.** Submissions only help for genuine FPs; heuristics re-flag the next build.
- **Treating WinRing0 detections as false.** They are deliberate. Remove the driver.
- **Scanning once at minute five.** Cloud verdicts change; re-scan after a day or two.
- **Forgetting update payloads.** The update packages and Update.exe are new files too.
- **Telling users to disable Defender or add exclusions.** It destroys trust and is bad security advice.
- **Uploading builds with customer data to VirusTotal.** Uploads are shared.
- **Obfuscating licence code.** Often triggers AV on its own.
- **Unsigned `.pyd`, `.node` or vendor DLLs in the folder.** One unsigned file can drag down the whole package; sign or replace it.
- **Releasing daily while reputation is low.** Each build is a new hash. Batch fixes into fewer releases in the first months.
- **Forgetting enterprise ASR rules.** Business customers can be blocked by prevalence rules with no detection at all; give them MSI/MSIX and your publisher details.

## FAQ
**Does signing stop antivirus detections?** It helps reputation and some engines weigh it, but a signed file that behaves like malware is still flagged. Remove the trigger first; see [[Code Signing and SmartScreen]] for the reputation side.

**Is a Defender detection the same as a SmartScreen warning?** No. SmartScreen is a reputation prompt the user can click through; Defender quarantines the file. Different causes, different fixes (table at the top of this note).

**Should I tell users to add an exclusion?** No. Fix the build or get the verdict reversed; asking for exclusions teaches users bad security habits and looks like malware advice.

**Why does every new release get flagged when the old one was fine?** New hashes have no history, and heuristics re-run on every build. Keep the build shape stable, sign every file, and re-submit if needed.

**Can I use WinRing0 if I explain it on my site?** No. The detection is deliberate because the driver is exploitable. Use vendor APIs or a maintained, signed alternative (PawnIO is **unverified** here).

**What happens on winget?** The validation pipeline scans the installer with several engines; a `Binary-Validation-Error` blocks the PR until the detection is cleared or the code changes. See [[Packaging and Installers]].

**Is Native AOT or single-file safer?** Anecdotally, a plain signed folder publish is detected least; single-file self-extractors and packers most. Treat AOT results as **unverified** and measure your own builds on VirusTotal.

**How fast does Microsoft clear a false positive?** Often within a day or two, sometimes longer; there is no published SLA. Plan the release so a delay doesn't hurt (staged rollout, not launch day).

**Does an EV certificate prevent AV detections?** No. Since 2024 EV certificates no longer give instant SmartScreen reputation either; they are just a more expensive, more validated identity. Content decides AV verdicts.

**Can CI upload to VirusTotal automatically?** Possible through its API, but the public API's terms restrict commercial use and uploads are shared with vendors. Many teams upload by hand for public builds only; check VirusTotal's current terms before automating (**unverified** current limits).

**Do Tauri and Electron apps get flagged less than Python ones?** Usually, when signed: their installers and runtimes are widespread and well known to engines. Unsigned, any stack gets flagged.

## Unverified / changes fast
- **Nuitka's licence changed (checked on PyPI 2026-12-01):** Nuitka 4.x is listed as AGPL-3.0-or-later; older releases were Apache-2.0. Read the current LICENSE (and any exception covering compiled output) before shipping a commercial build made with it, or use PyInstaller instead.
- ASR rule name and behaviour for low-prevalence executables in 2026 Defender for Endpoint.
- Go vs C# detection rates (anecdotal); VirusTotal public API terms.
- Detection behaviour of .NET single-file and Native AOT builds (anecdotal).
- Nuitka vs PyInstaller detection rates (anecdotal).
- Exact PyInstaller bootloader rebuild steps per version.
- WDSI form fields and archive rules.
- PawnIO as a WinRing0 replacement.
- Smart App Control re-enable rules on 2026 Windows 11 builds.
- `MpCmdRun` switches (from memory).

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — fan, monitor and overclock tools that hit the WinRing0 problem, and how they moved off it.
- [[Postmortems - Supply Chain and Update Failures]] — updater compromises (such as the Notepad++ updater case) that explain why AV treats "download and run" code harshly.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — process splits that keep risky code out of the main binary.
- [[Errors and Fixes - Git, CI and Windows Packaging]] and [[Release Readiness Checklist - Any App]] — Build Kit pages for the release-day routine.
- [[Platform Policies and Guidelines Directory]] — winget and Store policy pages.
- Microsoft file submission portal (choose "Software developer"): https://www.microsoft.com/en-us/wdsi/filesubmission
- SmartScreen reputation and Smart App Control: https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation
- winget repository validation: https://learn.microsoft.com/en-us/windows/package-manager/package/repository

## Sources
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation — SmartScreen vs signing, Smart App Control, WDSI for signed-file review (checked 2026-11)
- https://www.microsoft.com/en-us/wdsi/filesubmission — Microsoft submission portal
- https://learn.microsoft.com/en-us/windows/package-manager/package/repository — winget AV scan, `Binary-Validation-Error`, `Validation-Defender-Error`, URL reputation (checked 2026-11)
- https://support.microsoft.com/en-us/windows/security/threat-malware-protection/microsoft-defender-antivirus-alert-vulnerabledriver-winnt-winring0 — WinRing0 detection is valid
- https://www.neowin.net/news/windows-1110-is-flagging-winring0-on-your-pc-monitoring-fan-control-apps-heres-why/
- https://it.slashdot.org/story/25/03/14/1351225/windows-defender-now-flags-winring0-driver-as-security-threat-breaking-multiple-pc-monitoring-tools
- https://discuss.python.org/t/pyinstaller-false-positive/43171
- https://groups.google.com/g/pyinstaller/c/wRz00GKw4cA/m/V2cZLBAZAwAJ
- https://kdeldycke.github.io/meta-package-manager/releasing.html
- https://dev.to/weisshufer/from-pyinstaller-to-nuitka-convert-python-to-exe-without-false-positives-19jf
- https://docs.velopack.io/packaging/operating-systems/windows
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey
- https://learn.microsoft.com/en-us/defender-endpoint/attack-surface-reduction-rules-reference — ASR rules incl. the prevalence/age rule (general knowledge; not re-fetched 2026-12)
- https://pyinstaller.org/en/stable/bootloader-building.html — rebuilding the bootloader (not re-fetched 2026-12)

## Related
- [[Windows on ARM64 for Desktop Apps]] — Arm64 files are new hashes too
- [[Sleek Desktop App UI References]] — trustworthy-looking installers and first-run screens
- [[Code Signing and SmartScreen]] — the reputation half of the problem
- [[Desktop App Release Checklist]] — where these checks live each release
- [[Packaging and Installers]] — folder builds, Velopack, winget
- [[Desktop Testing Crash Reporting and CI]] — the clean VM and SHA256SUMS
- [[Anti-Cheat Compatibility Checklist]] — staying safe around games
- [[Overlays, FPS Counters and Anti-Cheat Safety]]
- [[Windows Paths Registry and Protocol Handlers Reference]] — normal install and data locations
- [[Secure Auto-Update and Supply-Chain Safety]] — safe updater design
