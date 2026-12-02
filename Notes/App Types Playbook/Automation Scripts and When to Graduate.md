---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, automation]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Personal automation on Windows with AutoHotkey v2, PowerShell 7, Task Scheduler and Power Automate Desktop: working scripts (window layouts, hotstrings with a GUI, Downloads tidy-up, scheduled tasks), sharing them, and the signals for turning a script into a real app."
use-when: ["automating your own desktop or workflow", "writing an AutoHotkey v2 hotkey or hotstring", "running a PowerShell script on a schedule or at logon", "deciding whether a script should become an app", "porting an AHK script to C#"]
stack: [autohotkey, powershell, task-scheduler, power-automate, csharp]
level: beginner
---

# Automation Scripts and When to Graduate

> [!summary] TL;DR
> - **AutoHotkey v2** for hotkeys, hotstrings, window juggling and quick GUIs; **PowerShell 7** for files, registry, services and REST APIs; **Task Scheduler** to run either at logon, on a timer or on an event; **Power Automate Desktop** only for clicking through apps with no API.
> - Always start AHK scripts with `#Requires AutoHotkey v2.0`. v1 scripts don't run unchanged on v2.
> - Start PowerShell 7 scripts with `#Requires -Version 7`; Windows still ships 5.1.
> - **Graduate to an app** when two or more are true: others want it, it needs settings, state, a background presence, AV keeps flagging it, or you want to charge.
> - Graduate the **engine** to a C# library + CLI first, then add a tray shell. Keep the script alive until the app matches it.
> - Never automate gameplay or sites against their terms.

## Use this note when
- You want a fix for your own workflow tonight.
- You have a script other people keep asking for.
- Wrong note? A proper command-line tool is [[CLI Tools Build Guide]]. A background app with a tray icon is [[Tray Utilities and Background Helpers Build Guide]]. Python glue is in [[Python for Tools and Automation]].

Part of [[App Types Playbook MOC]].

> **Rule for this vault:** automation is for your own desktop and workflows. Never automate gameplay (macros, aim or recoil scripts, AFK farming) in games whose rules forbid it, and never automate sites against their terms. See [[Anti-Cheat Compatibility Checklist]].

---

## Decision guide

| Tool | Best at | Weak at |
|---|---|---|
| **AutoHotkey v2** | Global hotkeys, text expansion, window juggling, quick GUIs | Big apps, async I/O, teams, AV reputation of compiled exes |
| **PowerShell 7** | Files, registry, services, REST APIs, scheduled jobs | Hotkeys, GUIs (possible but clumsy) |
| **Task Scheduler** | Running anything at logon, on idle, on a schedule or on an event log entry | Nothing on its own |
| **Power Automate Desktop** | Click-through flows in apps with no API (recorded UI actions) | Speed and robustness; breaks when the UI changes |
| **PowerToys** (Keyboard Manager, FancyZones, Workspaces) | Remaps and window layouts with no code | Custom logic |
| **Python** | Data munging, scraping your own data, quick APIs | Global hotkeys and Windows UI |

AutoHotkey **v2 is the current language**. v1 scripts generally **don't run unchanged** on v2; the official "Changes from v1.1 to v2.0" page lists the differences. Current release line is 2.0.x with a 2.1 alpha (from memory, **unverified** for 2026-11).

---

## Folder layout for personal automation
```text
%USERPROFILE%\Scripts\
  ahk\
    main.ahk            # one always-running script that #Includes the rest
    windows.ahk
    hotstrings.ahk
  ps\
    Organize-Downloads.ps1
    Weekly-DiskReport.ps1
  logs\
  README.md             # what runs when, and how to turn it off
```
Put a shortcut to `main.ahk` in `shell:startup` so it starts at logon. Keep the folder in git.

---

## Minimal working examples

### AutoHotkey v2: window and text helpers
Not run — check before use.
```ahk
#Requires AutoHotkey v2.0
#SingleInstance Force

; Win+Alt+T: toggle always-on-top for the active window
#!t:: WinSetAlwaysOnTop(-1, "A")

; Win+Alt+C: centre the active window on its monitor
#!c:: {
    WinGetPos(, , &w, &h, "A")
    MonitorGetWorkArea(MonitorGetPrimary(), &l, &t, &r, &b)
    WinMove(l + (r - l - w) // 2, t + (b - t - h) // 2, , , "A")
}

; Type ;date and it becomes 2026-11-27
:*:;date::
{
    SendText(FormatTime(, "yyyy-MM-dd"))
}
```
(Centring uses the primary monitor's work area to keep it short. Use `MonitorGet` with the window's own monitor for multi-monitor setups.)

A script with hotkeys stays running. Without hotkeys, GUIs, timers or `Persistent()`, it exits after start-up.

### AutoHotkey v2: save and restore a window layout
Not run — check before use.
```ahk
#Requires AutoHotkey v2.0
layout := Map()

; Win+Alt+S: remember where every visible window is
#!s:: {
    global layout
    layout := Map()
    for hwnd in WinGetList() {
        if WinGetTitle(hwnd) = "" || WinGetMinMax(hwnd) = -1
            continue
        WinGetPos(&x, &y, &w, &h, hwnd)
        layout[hwnd] := [x, y, w, h]
    }
    ToolTip("Saved " layout.Count " windows")
    SetTimer(() => ToolTip(), -1500)
}

; Win+Alt+R: put them back
#!r:: {
    for hwnd, p in layout
        if WinExist(hwnd)
            WinMove(p[1], p[2], p[3], p[4], hwnd)
}
```
This only lasts until the windows close (HWNDs change). Saving by process name and title to a file is the step where it starts wanting to be an app.

### AutoHotkey v2: hotstring that asks for a field
Not run — check before use.
```ahk
#Requires AutoHotkey v2.0
prev := 0
bugGui := Gui("+AlwaysOnTop -MinimizeBox", "Bug report")
bugGui.Add("Text", , "App version:")
verEdit := bugGui.Add("Edit", "w220")
bugGui.Add("Button", "Default w80", "Insert").OnEvent("Click", InsertBug)

InsertBug(*) {
    global prev
    v := verEdit.Value
    bugGui.Hide()
    if prev
        WinActivate(prev)
    SendText("Version: " v "`nSteps:`n1. `nExpected:`nActual:`n")
}

:*:;bug:: {
    global prev
    prev := WinExist("A")
    verEdit.Value := ""
    bugGui.Show()
}
```

### PowerShell 7: tidy the Downloads folder
Not run — check before use.
```powershell
#Requires -Version 7
# Organize-Downloads.ps1 - move files older than 2 days into folders by type
param([string]$Path = "$env:USERPROFILE\Downloads", [switch]$WhatIf)

$map = @{
  Images   = '.png','.jpg','.jpeg','.gif','.webp'
  Video    = '.mp4','.mkv','.mov'
  Archives = '.zip','.7z','.rar'
  Installers = '.exe','.msi','.msix'
  Docs     = '.pdf','.docx','.txt','.md'
}

Get-ChildItem -LiteralPath $Path -File |
  Where-Object LastWriteTime -lt (Get-Date).AddDays(-2) |
  ForEach-Object {
    $file = $_
    $folder = $map.Keys | Where-Object { $map[$_] -contains $file.Extension.ToLower() } | Select-Object -First 1
    if ($folder) {
      $dest = Join-Path $Path $folder
      New-Item -ItemType Directory -Force -Path $dest | Out-Null
      Move-Item -LiteralPath $file.FullName -Destination $dest -WhatIf:$WhatIf
    }
  }
```
Run with `-WhatIf` first. For the GUI version with preview and undo, see [[File Utilities Build Guide]].

### PowerShell: register it as a scheduled task
Not run — check before use.
```powershell
$script  = "$env:USERPROFILE\Scripts\ps\Organize-Downloads.ps1"
$action  = New-ScheduledTaskAction -Execute "pwsh.exe" `
             -Argument "-NoProfile -WindowStyle Hidden -File `"$script`""
$trigger = New-ScheduledTaskTrigger -Daily -At 9am
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName "Organize Downloads" -Action $action -Trigger $trigger `
  -Settings $settings -Description "Sorts old downloads into folders"

# Check it:   Get-ScheduledTask "Organize Downloads" | Get-ScheduledTaskInfo
# Run now:    Start-ScheduledTask "Organize Downloads"
# Remove:     Unregister-ScheduledTask "Organize Downloads" -Confirm:$false
```
An `-AtLogOn` trigger may need an elevated prompt or a `-User` value (**unverified** for your setup). `-WindowStyle Hidden` still flashes a console briefly; launching through a tiny wrapper or `conhost --headless` avoids that (from memory).

### Task Scheduler triggers worth knowing
| Trigger | Use |
|---|---|
| At log on | Start your AHK script or tray app |
| Daily / weekly | Reports, cleanups |
| On idle | Heavy work (hashing, backups) when you're away |
| On an event (Event Log ID) | React to a specific Windows event, e.g. a USB drive arriving |
| At workstation unlock | Re-apply display settings after lock |

### Power Automate Desktop
Installed with Windows 11 (from memory). Record a flow that, for example, exports a report from an app with no API. Treat it as glue for **your** machine; it's not something you ship to customers.

---

## Package and share
- **AutoHotkey:** share the `.ahk` (the user installs AutoHotkey v2), or compile with **Ahk2Exe**, the official converter for v1.1 and v2 scripts. Compiled AHK exes are a classic **AV false-positive** magnet, so sign them and read [[Antivirus False Positives]].
- **PowerShell:** publish a module to the PowerShell Gallery with `Publish-Module` (or `Publish-PSResource` in PSResourceGet, from memory), or a script with a README. Execution policy and `Unblock-File` confuse users; document both.
- **Power Automate:** flows can be exported but are rarely worth sharing publicly.
- **Updates:** for scripts, a git repo and "pull to update" is honest and enough. Anything more is a sign to graduate.

---

## When to graduate to a real app

Graduate when **two or more** of these are true:
1. **Other people want it**, and you're explaining how to install AutoHotkey or PowerShell 7 in DMs.
2. **It needs settings.** You keep editing constants at the top of the script.
3. **It needs state or history** (a database, undo, logs).
4. **It needs a reliable background presence:** start-up, a tray icon, crash recovery.
5. **AV flags it** or SmartScreen scares users. A signed real app fixes the reputation problem.
6. **You want to charge for it.** Scripts can't be licensed meaningfully.

**How to graduate without a rewrite trap:**
- Write what the script does as a one-page spec: inputs, triggers, outputs ([[One-Page Spec Template]]).
- Rebuild the **engine** as a C# library and CLI ([[CLI Tools Build Guide]]), then add a tray shell ([[Tray Utilities and Background Helpers Build Guide]]).
- Keep the script working until the app does everything it did.

### AHK to .NET mapping
| AutoHotkey v2 | C# / Win32 equivalent |
|---|---|
| `#!t::` hotkey | `RegisterHotKey` + `WM_HOTKEY` ([[Tray Startup Single Instance and Hotkeys]]) |
| Hotstrings `:*:;date::` | Low-level keyboard hook `SetWindowsHookEx(WH_KEYBOARD_LL)` — AV-sensitive, be careful |
| `SendText` | `SendInput` with `KEYEVENTF_UNICODE` |
| `WinMove`, `WinSetAlwaysOnTop` | `SetWindowPos` (with `HWND_TOPMOST`) |
| `WinGetList`, `WinGetTitle` | `EnumWindows`, `GetWindowText` |
| `MonitorGetWorkArea` | `MonitorFromWindow` + `GetMonitorInfo` |
| `Gui()` | WPF window |
| `SetTimer` | `DispatcherTimer` / `PeriodicTimer` |
| `Run("https://...")` | `Process.Start(new ProcessStartInfo(url) { UseShellExecute = true })` |
| `A_Clipboard` | `Clipboard` class on an STA thread ([[Clipboard Managers Build Guide]]) |

---

## Monetise
Scripts themselves rarely sell. What works:
- Turn the script into a **paid utility** once it graduates ([[Pricing Models for Desktop Utilities]]).
- **Script packs for a niche**, such as video editors' shortcut packs. Small money, mostly audience building ([[Building an Audience Before Launch]]).
- **Free scripts as marketing** for the paid app that does it properly.

---

## Feature ideas for this type
1. **Window layouts**: a hotkey restores a saved "coding" or "gaming" arrangement. The classic script-to-app graduate.
2. **Game-launch prep**: before a game starts, close the browser, switch audio and apply a display profile. Public APIs only, no game input.
3. **Text snippets with fields**: `;bug` expands to a template and asks for the version (example above).
4. **Screenshot to OCR to clipboard** using Windows OCR on a hotkey ([[Screen Capture and Recording Tools Build Guide]]).
5. **Weekly disk report**: a scheduled task toasts you the biggest new folders ([[File Utilities Build Guide]]).
6. **Meeting mode**: one hotkey sets Do Not Disturb, mutes notifications, opens the notes app.
7. **Unlock routine**: on workstation unlock, re-apply the power plan and audio device.
8. **Clipboard cleaner**: strips tracking parameters from copied URLs.
9. **Repo backup**: nightly `git bundle` of every project to an external drive.
10. **Daily note opener**: at logon, opens today's Obsidian daily note via an `obsidian://` URI.

## Good existing examples to study
- **AutoHotkey v2 docs and forum "Scripts and Functions" section**.
- **PowerToys** (FancyZones, Keyboard Manager, Workspaces): what script ideas look like as polished features.
- **Espanso** (text expander) and **Ditto**: graduated versions of hotstring and clipboard scripts.

## Execution policy, signing and secrets (details)
- **Execution policy** is a safety belt, not security. Defaults: `Restricted` on Windows client for 5.1 and `RemoteSigned` for PowerShell 7 on Windows (**unverified** per edition). `RemoteSigned` blocks downloaded scripts that carry the Mark of the Web until you run `Unblock-File`. Check with `Get-ExecutionPolicy -List`; set only your own scope with `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`.
- **Signing your own scripts:** `Set-AuthenticodeSignature -FilePath .\x.ps1 -Certificate $cert -TimestampServer http://timestamp.digicert.com`. A self-signed cert only helps on your own machine; for others you need a real code-signing certificate ([[Code Signing and SmartScreen]]).
- **Secrets:** never paste a token into a script. Use an environment variable (`$env:MY_API_TOKEN`), or the `Microsoft.PowerShell.SecretManagement` + `SecretStore` modules (`Get-Secret -Name MyToken -AsPlainText`). In AHK, read `EnvGet("MY_API_TOKEN")`.
- **Logging in scheduled tasks:** `Start-Transcript -Path "$env:USERPROFILE\Scripts\logs\$(Get-Date -f yyyy-MM-dd).log" -Append` at the top gives you everything that was printed.
- **AHK running as a Store/packaged app?** No: AutoHotkey is a normal Win32 install (`winget install AutoHotkey.AutoHotkey`). PowerShell 7 installs with `winget install Microsoft.PowerShell`.

## Worked example
**Build a small real one end to end: a "game mode" script that becomes a tiny app.** One hotkey (or a game starting) switches to your headset, switches Windows to a performance power plan with the built-in `powercfg`, closes the browser and logs what it did. Then you graduate it.

1. **Make a config file** so you stop editing constants: `%USERPROFILE%\Scripts\gamemode.ini`.
2. **Write the PowerShell worker** that does the real work and can run on its own (`-WhatIf` supported).
3. **Write the AHK front end**: a hotkey, plus a timer that notices a listed game process and runs the worker once.
4. **Start it at logon** with a shortcut in `shell:startup`.
5. **Run for a week**, keep the log. If two graduation signals appear, port the worker to a C# CLI and the AHK part to a tray app.

Not run — check before use.
```ini
; gamemode.ini
[general]
games=eldenring.exe,cs2.exe,RobloxPlayerBeta.exe
closeApps=msedge.exe
audioDevice=Headset
; power plan GUIDs from `powercfg /list` (these two are the Windows defaults: High performance, Balanced)
gamePlan=8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c
normalPlan=381b4222-f694-41f0-9685-ff5bb260df2e
```

Not run — check before use.
```powershell
#Requires -Version 7
# Enter-GameMode.ps1 - the worker. Needs the AudioDeviceCmdlets module for audio switching:
#   Install-Module AudioDeviceCmdlets -Scope CurrentUser
param([switch]$WhatIf, [switch]$Exit)
$ErrorActionPreference = 'Stop'
$ini = @{}
Get-Content "$env:USERPROFILE\Scripts\gamemode.ini" | Where-Object { $_ -match '^\s*(\w+)\s*=\s*(.*)$' } |
  ForEach-Object { $ini[$Matches[1]] = $Matches[2].Trim() }
$log = "$env:USERPROFILE\Scripts\logs\gamemode.log"
function Log($m) { "$(Get-Date -f s) $m" | Add-Content $log }

try {
  if ($Exit) {
    if (-not $WhatIf) { powercfg /setactive $ini.normalPlan }
    Log "exit game mode"; return
  }
  $dev = Get-AudioDevice -List | Where-Object { $_.Type -eq 'Playback' -and $_.Name -like "*$($ini.audioDevice)*" } | Select-Object -First 1
  if ($dev -and -not $WhatIf) { Set-AudioDevice -ID $dev.ID | Out-Null }
  Log "audio -> $($dev.Name)"
  foreach ($p in $ini.closeApps -split ',') {
    Get-Process -Name ($p -replace '\.exe$','') -ErrorAction SilentlyContinue |
      ForEach-Object { if (-not $WhatIf) { $_.CloseMainWindow() | Out-Null }; Log "closed $($_.Name)" }
  }
  if ($ini.gamePlan) {
    if (-not $WhatIf) { powercfg /setactive $ini.gamePlan }
    Log "power plan -> $($ini.gamePlan)"
  }
} catch { Log "ERROR $_"; throw }
```

Not run — check before use.
```ahk
#Requires AutoHotkey v2.0
#SingleInstance Force
Persistent()
ini := EnvGet("USERPROFILE") "\Scripts\gamemode.ini"
games := StrSplit(IniRead(ini, "general", "games", ""), ",")
worker := EnvGet("USERPROFILE") "\Scripts\ps\Enter-GameMode.ps1"
active := false

RunWorker(args := "") {
    Run('pwsh.exe -NoProfile -WindowStyle Hidden -File "' worker '" ' args, , "Hide")
}

; Win+Alt+G toggles game mode by hand
#!g:: {
    global active
    active := !active
    RunWorker(active ? "" : "-Exit")
    TrayTip(active ? "Game mode on" : "Game mode off", "Game mode")
}

; Every 5 s, notice a listed game starting or stopping
SetTimer(CheckGames, 5000)
CheckGames() {
    global active
    running := false
    for g in games
        if ProcessExist(Trim(g))
            running := true
    if running && !active {
        active := true, RunWorker(), TrayTip("Game detected", "Game mode")
    } else if !running && active {
        active := false, RunWorker("-Exit")
    }
}
```
This only reads process names. It never touches the game's memory or input, so it stays on the safe side of [[Anti-Cheat Compatibility Checklist]].

**Graduating it.** When friends ask for it: port `Enter-GameMode.ps1` to a C# console app (`System.CommandLine`, audio via the Core Audio `IPolicyConfig` route or the `AudioSwitcher.AudioApi` package, **unverified** for .NET 10), replace polling with a WMI `__InstanceCreationEvent` watcher or keep the 5 s poll, and wrap it in the tray shell from [[Tray Utilities and Background Helpers Build Guide]]. The INI becomes a JSON settings file with a settings window.

## What great looks like (acceptance bar for a script others will use)
| Area | Bar |
|---|---|
| Header | Purpose, author, version, requirements (`#Requires AutoHotkey v2.0` / `#Requires -Version 7`), and a one-line "how to stop it" |
| Safety | Dry run by default for anything that moves, renames or deletes (`-WhatIf` / `SupportsShouldProcess` in PowerShell); Recycle Bin instead of delete |
| Config | Settings at the top or in a small JSON/INI file next to the script, with comments and defaults; no editing of logic needed |
| Errors | `$ErrorActionPreference = 'Stop'` plus `try/catch` with readable messages; AHK `try`/`catch` around file and window operations |
| Logging | A log file with timestamps for scheduled scripts (`Start-Transcript` or explicit logging); rotation so it never grows forever |
| Idempotent | Running twice does no harm (checks before acting) |
| Portable | No hard-coded user names or drive letters; uses `$env:USERPROFILE`, `[Environment]::GetFolderPath`, `A_MyDocuments` |
| Quality | PowerShell passes `PSScriptAnalyzer`; has a couple of Pester tests for the core function; AHK script loads without warnings with `#Warn` |
| Respectful | No keystroke logging, no automation of games or websites against their terms, hotkeys that do not clash with common ones |

## What the best automation tools do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Cross-platform text expansion with forms | Espanso, TextExpander | Snippets with fields are the most-used automation |
| Window layouts and snapping zones | PowerToys FancyZones, Rectangle (macOS) | Window management is the gateway automation |
| Key remapping without scripts | PowerToys Keyboard Manager, Karabiner-Elements | Many users want one remap, not a language |
| Trigger → action macros with a GUI | Keyboard Maestro, Power Automate Desktop | Visual builders reach non-programmers |
| Scriptable everything with Lua | Hammerspoon (macOS) | A programmable desktop for power users |
| Cloud workflow automation with hundreds of connectors | n8n (self-hostable), Zapier, Make | When the automation is between web services, run it in the cloud |
| Schedules in CI | GitHub Actions `schedule` | Free, logged, versioned cron for web tasks |

## Espanso: cross-platform snippets (YAML)
Not run — check before use.
```yaml
# %APPDATA%\espanso\match\base.yml  (macOS: ~/Library/Application Support/espanso/match/base.yml)
matches:
  - trigger: ";date"
    replace: "{{today}}"
    vars:
      - name: today
        type: date
        params: { format: "%Y-%m-%d" }

  - trigger: ";bug"
    replace: |
      **Steps:** {{form.steps}}
      **Expected:** {{form.expected}}
      **Actual:** {{form.actual}}
    vars:
      - name: form
        type: form
        params:
          layout: "Steps [[steps]]\nExpected [[expected]]\nActual [[actual]]"
```
Espanso works on Windows, macOS and Linux (X11 and Wayland with caveats), so it is the portable answer when an AHK hotstring script needs Mac/Linux users ([[Mac and Linux Versions of Desktop Tools]]). Syntax from Espanso 2.x as remembered (**unverified** form layout details).

## PowerShell quality: ShouldProcess, analyzer and Pester
Not run — check before use.
```powershell
#Requires -Version 7
function Move-OldDownloads {
    [CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'Medium')]
    param(
        [string]$Path = (Join-Path $env:USERPROFILE 'Downloads'),
        [int]$OlderThanDays = 30,
        [string]$Destination = (Join-Path $env:USERPROFILE 'Downloads\_old')
    )
    $cutoff = (Get-Date).AddDays(-$OlderThanDays)
    New-Item -ItemType Directory -Force -Path $Destination | Out-Null
    Get-ChildItem -LiteralPath $Path -File | Where-Object LastWriteTime -lt $cutoff | ForEach-Object {
        $target = Join-Path $Destination $_.Name
        if (Test-Path -LiteralPath $target) { $target = Join-Path $Destination ("{0}_{1:yyyyMMddHHmmss}{2}" -f $_.BaseName, $_.LastWriteTime, $_.Extension) }
        if ($PSCmdlet.ShouldProcess($_.FullName, "Move to $target")) {
            Move-Item -LiteralPath $_.FullName -Destination $target
        }
    }
}
# Move-OldDownloads -WhatIf      # preview
# Move-OldDownloads -Confirm:$false
```
```powershell
# Move-OldDownloads.Tests.ps1 — Install-Module Pester -Scope CurrentUser ; Invoke-Pester
BeforeAll { . $PSScriptRoot/Move-OldDownloads.ps1 }
Describe 'Move-OldDownloads' {
    It 'moves only old files' {
        $src = New-Item -ItemType Directory -Path (Join-Path $TestDrive 'dl')
        $old = New-Item -ItemType File -Path (Join-Path $src 'old.txt'); $old.LastWriteTime = (Get-Date).AddDays(-40)
        New-Item -ItemType File -Path (Join-Path $src 'new.txt') | Out-Null
        Move-OldDownloads -Path $src -Destination (Join-Path $TestDrive 'out') -Confirm:$false
        Test-Path (Join-Path $TestDrive 'out/old.txt') | Should -BeTrue
        Test-Path (Join-Path $src 'new.txt') | Should -BeTrue
    }
}
```
Run `Invoke-ScriptAnalyzer -Path . -Recurse` (module `PSScriptAnalyzer`) before sharing; it catches unapproved verbs, unused variables and `Write-Host` misuse.

## Second worked example: a scheduled cloud automation for a community (GitHub Actions + Discord webhook)
A different shape: automation that should not depend on anyone's PC being on. Example: every Monday at 09:00 UTC, post "this week's top 5 Roblox game updates we're tracking" or a release digest to a Discord channel. GitHub Actions gives free, logged, versioned cron; a Discord webhook URL (a secret) receives the post.

Not run — check before use.
```yaml
# .github/workflows/weekly-digest.yml
name: weekly-digest
on:
  schedule: [{ cron: "0 9 * * 1" }]      # Mondays 09:00 UTC (Actions cron is UTC and can run a few minutes late)
  workflow_dispatch: {}                   # manual run button for testing
permissions: { contents: read }
jobs:
  post:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22 }
      - run: node scripts/digest.mjs
        env:
          DISCORD_WEBHOOK_URL: ${{ secrets.DISCORD_WEBHOOK_URL }}
```
```js
// scripts/digest.mjs — collect data from public APIs, post one message; exits non-zero on failure so Actions emails you
const repos = ["owner/repo-a", "owner/repo-b"];          // whatever you track
const lines = [];
for (const r of repos) {
  const res = await fetch(`https://api.github.com/repos/${r}/releases/latest`, { headers: { "user-agent": "weekly-digest" } });
  if (!res.ok) { lines.push(`• ${r}: no release info (${res.status})`); continue; }
  const rel = await res.json();
  lines.push(`• **${r}** ${rel.tag_name} (${rel.published_at.slice(0, 10)}) <${rel.html_url}>`);
}
const body = { username: "Weekly Digest", content: `**This week's releases**\n${lines.join("\n")}`.slice(0, 1900), allowed_mentions: { parse: [] } };
const post = await fetch(process.env.DISCORD_WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
if (!post.ok) { console.error(`Discord webhook failed: ${post.status}`); process.exit(1); }
```
`allowed_mentions: { parse: [] }` stops accidental @everyone pings from fetched text. Keep the webhook URL in repository secrets and rotate it if it leaks. When the digest grows commands, roles or interactivity, graduate to a bot ([[Discord Bots Build Guide]], [[Discord Bot Security, Permissions and Abuse Prevention]]). For automations across many web services with a visual editor, self-hosted **n8n** is the next step.

## Common AI mistakes on automation scripts
1. **AutoHotkey v1 syntax** (`Send, ^c`, `MsgBox % var`, `::btw::by the way` with v1 rules) in a v2 script.
2. **PowerShell 5.1 vs 7 differences ignored** (`-Parallel`, `??`, default encodings).
3. **`Remove-Item` without `-WhatIf` support** or Recycle Bin for user files.
4. **`-Path` with wildcards in names** (`[1].txt`); use `-LiteralPath`.
5. **Scheduled tasks that run only when logged on** when the job needs to run regardless, or the reverse for UI scripts.
6. **Hard-coded paths with the author's user name.**
7. **Secrets in scripts** (tokens, webhook URLs) committed to git; use environment variables or `SecretManagement`.
8. **Keystroke-sending automation in games**, which can break terms and anti-cheat rules.
9. **No logging for scheduled jobs**, so failures are invisible.
10. **Using a PC script for a cloud job** that should run on GitHub Actions or a server.

---

## Pitfalls
- **AHK and elevated windows.** A non-elevated script can't send keys to an elevated window (UIPI). Don't "fix" it by running everything as admin.
- **Keyboard hooks and games.** Many anti-cheats treat injected input as cheating. Keep automation away from protected games.
- **PowerShell 5.1 vs 7.** Scripts using 7-only syntax (`??`, `&&`) break in 5.1. Declare `#Requires -Version 7`.
- **Paths with spaces and `[brackets]`.** Use `-LiteralPath`.
- **Scheduled tasks run in a different context** (no mapped drives, different env vars, maybe no desktop). Log to a file.
- **Silent failures.** Wrap work in `try { } catch { $_ | Out-File $log -Append }`.
- **Hotkey collisions** with apps and Windows itself (Win+Alt is fairly safe; Win+letter often isn't).
- **v1/v2 AutoHotkey mix-ups**: always `#Requires AutoHotkey v2.0` and v2 syntax.
- **Wildcard characters in file names**: use `-LiteralPath` in PowerShell.
- **Actions cron drift**: scheduled workflows can start late and are disabled after 60 days of repo inactivity (from memory); add `workflow_dispatch` and monitor.
- **Webhook URLs are secrets**: anyone with one can post as your integration.

## Checklist
- [ ] `#Requires` line at the top of every script
- [ ] README lists every hotkey, trigger and how to disable it
- [ ] Destructive scripts support `-WhatIf` / dry run
- [ ] Scheduled tasks log to `Scripts\logs\`
- [ ] Scripts in git; no secrets in them (use environment variables or the Windows Credential Manager)
- [ ] PowerShell: `SupportsShouldProcess`, `PSScriptAnalyzer` clean, a Pester test for the core function
- [ ] Shared scripts: config file, log file, no personal paths or secrets
- [ ] Cloud jobs: secrets in the CI secret store, manual trigger for testing, failure alerts

## Quick reference
| Task | Command |
|---|---|
| Startup folder | `shell:startup` in Run (Win+R) |
| Task Scheduler UI | `taskschd.msc` |
| List tasks | `Get-ScheduledTask \| Where-Object TaskPath -eq "\"` |
| Unblock downloaded script | `Unblock-File .\script.ps1` |
| Compile AHK | Ahk2Exe (ships with AutoHotkey) |
| Check PS version | `$PSVersionTable.PSVersion` |

## FAQ
**AutoHotkey v1 or v2?**
v2. v1 is in maintenance only and v1 scripts need porting; every example in this vault is v2 and starts with `#Requires AutoHotkey v2.0`.

**Why does my hotkey not work in some windows?**
UIPI: a normal-rights script cannot send input to an elevated window. Run that one tool elevated through a scheduled task with "Run with highest privileges" instead of running everything as admin.

**Can I use AutoHotkey in games?**
Only for things outside the game (audio, layouts, launching). Any input automation in a game with anti-cheat or rules against macros risks a ban. Roblox, Valorant and most online games forbid it.

**Why does Windows Defender flag my compiled script?**
Compiled AHK exes share a stub that malware also uses. Ship the `.ahk` plus install instructions, or sign the exe and submit it to Microsoft as a false positive ([[Antivirus False Positives]]).

**Can I sell a script?**
Not well. There is no licensing and the source is visible. Sell the graduated app; give the script away as marketing ([[Pricing Models for Desktop Utilities]]).

**How do I run a PowerShell script without the console flash?**
Use a Task Scheduler task set to "Run whether user is logged on or not", or launch through `conhost.exe --headless pwsh ...` (**unverified** on all builds), or call it from AHK with the `"Hide"` option as in the worked example.

**Where do I keep tokens for scripts that call APIs?**
Environment variables or SecretManagement, never in the file or the git repo. See [[Secure Coding Quick Checks by Stack]].

**When is Power Automate Desktop the right tool?**
Only for clicking through an app that has no API or CLI on your own machine. Flows break when the app's UI changes.
**What replaces AutoHotkey on macOS and Linux?**
Espanso for text expansion, Hammerspoon or Keyboard Maestro for hotkeys and window control on macOS, and desktop-specific tools (KDE shortcuts, `ydotool`/`xdotool`) on Linux. Wayland limits global input automation.

**When should an automation run in the cloud instead of on my PC?**
When it only talks to web services, must run on a schedule even when the PC is off, or several people depend on it. GitHub Actions, n8n or a small server job fit better.

**How do I make a PowerShell script safe to share?**
`SupportsShouldProcess` for `-WhatIf`/`-Confirm`, `-LiteralPath`, `$ErrorActionPreference = 'Stop'`, analyzer-clean code and a README with execution-policy steps.

---

## Unverified / changes fast
- Current AutoHotkey version (2.0.x stable, 2.1 alpha) — search budget ran out before this was checked.
- Power Automate Desktop being preinstalled on all Windows 11 editions.
- `Publish-PSResource` vs `Publish-Module` as the recommended command in 2026.
- AtLogOn trigger permissions; hidden-console tricks.
- Espanso form layout syntax; GitHub Actions inactivity auto-disable period.
- PowerShell `Publish-PSResource` naming in PSResourceGet.

## Real-world references
- [[Cookbook - Python Automation Recipes]] — the Python side of the same jobs.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and other graduated automation tools to study.
- [[Template - .NET CLI Tool]] and [[Template - WPF Tray Utility]] — the two starters a script graduates into.
- [[Official Documentation Directory]] — PowerShell and Windows docs entry points.
- AutoHotkey v2 documentation: https://www.autohotkey.com/docs/v2/
- PowerShell `about_Execution_Policies`: https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_execution_policies
- ScheduledTasks module reference: https://learn.microsoft.com/powershell/module/scheduledtasks/

## Sources
- https://www.autohotkey.com/docs/v2/v2-changes.htm — v1 to v2 changes.
- https://www.autohotkey.com/docs/v2/Scripts.htm — persistence, `#Requires`, script behaviour.
- https://www.autohotkey.com/docs/v2/FAQ.htm — UIPI and common questions.
- https://docsearch.algolia.com/mcp/docs/repo/autohotkey/ahk2exe — Ahk2Exe as the official compiler.
- https://www.autohotkey.com/docs/v1/misc/Ahk2ExeDirectives.htm — compiler directives.
- https://espanso.org/docs/ — Espanso matches and forms (from memory, not re-fetched 2026-12-01).
- https://pester.dev/docs/quick-start — Pester (from memory).
- https://learn.microsoft.com/powershell/utility-modules/psscriptanalyzer/overview — PSScriptAnalyzer (from memory).
- https://docs.github.com/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule — scheduled workflows (from memory).

## Related
- [[CLI Tools Build Guide]] · [[Tray Utilities and Background Helpers Build Guide]] · [[Tray Startup Single Instance and Hotkeys]]
- [[Python for Tools and Automation]] · [[Terminal and PowerShell Productivity]]
- [[Clipboard Managers Build Guide]] · [[File Utilities Build Guide]]
- [[Anti-Cheat Compatibility Checklist]] · [[Antivirus False Positives]]
- [[App Types Playbook MOC]]
