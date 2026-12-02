---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, terminal]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "PowerShell 7.6 LTS and scripting for a Windows app developer: install, profile, modules with PSResourceGet, script structure with validation and -WhatIf, error handling, Pester tests, parallelism, JSON/CSV/XML/registry, dev-box setup with winget, a bash-to-PowerShell table and a release script that fails loudly."
use-when: ["writing a build, release or setup script on Windows", "translating a bash command into PowerShell", "setting up a new dev PC with winget", "testing a PowerShell script with Pester", "making a terminal profile that saves time"]
stack: [powershell, pwsh, windows-terminal, winget, pester, dotnet]
level: intermediate
verified: 2026-11-27
---

# Terminal and PowerShell Productivity

PowerShell is the glue for builds, releases and machine setup on Windows. This note covers the version situation, a good profile, modules, how to write scripts that are safe to run and fail loudly, testing them with Pester, and the one-liners you'll actually use.

> [!summary] TL;DR
> - Use **PowerShell 7.6 LTS** (`pwsh`, GA 2026-03-18, built on .NET 10, supported to 2028-11-14) in Windows Terminal. 7.4 support ended on 2026-11-10. Keep Windows PowerShell 5.1 only for legacy scripts.
> - Every script starts with `[CmdletBinding()]`, a typed `param()` block, `$ErrorActionPreference = 'Stop'`, `Set-StrictMode -Version Latest` and `$PSNativeCommandUseErrorActionPreference = $true`.
> - Destructive scripts support `-WhatIf` via `SupportsShouldProcess`. Test them with **Pester 5** and lint them with **PSScriptAnalyzer**.
> - Install modules with **PSResourceGet** (`Install-PSResource`), not the old `Install-Module` where possible.
> - Think in **objects**: `Where-Object`, `Sort-Object`, `Select-Object`, `ConvertFrom-Json`, `Import-Csv`. Use `ForEach-Object -Parallel` for I/O-bound batches.

## Use this note when

- You write or fix a build, release, signing or machine-setup script.
- You know the bash command and need the PowerShell one.
- You want a faster terminal (profile, predictions, completions).
- A script deleted or changed the wrong thing and you want guard rails.

Read instead: [[Git and GitHub Workflow for a Solo Dev]] for the CI side; [[Python for Tools and Automation]] when the job outgrows a script (heavy text processing, HTTP APIs, data); [[Modern CSharp Cheat Sheet]] for `dotnet run script.cs` file-based apps; [[Automation Scripts and When to Graduate]] for when a script should become a real tool.

## Which PowerShell

| | Windows PowerShell 5.1 | **PowerShell 7.6 LTS** (`pwsh`) |
|---|---|---|
| Ships with Windows | Yes | No (install it) |
| Runtime | .NET Framework | **.NET 10** |
| Status | Maintenance only | GA **18 Mar 2026**, supported until **14 Nov 2028** |
| `&&` / `\|\|`, ternary, `??` | No | Yes |
| `ForEach-Object -Parallel` | No | Yes |
| Default file encoding | Mixed (UTF-16/ANSI by cmdlet) | UTF-8 without BOM |
| Native command errors | Ignored | Can throw with `$PSNativeCommandUseErrorActionPreference` |

PowerShell 7.4 LTS support ended on 10 Nov 2026, so move scripts to 7.6. 7.6 also updates PSReadLine and PSResourceGet. A 7.7 preview line may exist (**unverified**); stay on the LTS for scripts you depend on.

Not run — check before use.

```powershell
winget install --id Microsoft.PowerShell --source winget
winget install --id Microsoft.WindowsTerminal --source winget   # if not already present
$PSVersionTable.PSVersion                                        # check what you're running
```

Set **Windows Terminal → Settings → Startup → Default profile = PowerShell** (7). Use Git Bash only for POSIX scripts.

### Windows Terminal tips

| Feature | How |
|---|---|
| Split pane | `Alt+Shift+-` / `Alt+Shift+=`; move with `Alt+Arrow` |
| New tab with a profile | `Ctrl+Shift+1..9` |
| Command palette | `Ctrl+Shift+P` |
| Quake mode (drop-down terminal) | `Win+backtick` (enable globalSummon in settings) |
| Open in a folder | Right-click in Explorer → Open in Terminal |
| Elevated tab | Profile setting "Run this profile as Administrator" |
| Font with icons | A Nerd Font (e.g. CaskaydiaCove Nerd Font), install via `oh-my-posh font install` or manually |
| Prompt theming | Oh My Posh or Starship (`winget install Starship.Starship`, then `Invoke-Expression (&starship init powershell)` in `$PROFILE`) |

## winget for machine setup

Not run — check before use.

```powershell
winget search ripgrep
winget install --id BurntSushi.ripgrep.MSVC        # IDs from memory, so confirm with winget search
winget upgrade --all
winget export -o dev-machine.json                  # snapshot your installed apps
winget import -i dev-machine.json                  # rebuild a new PC
winget pin add --id Microsoft.DotNet.SDK.10        # stop upgrade --all touching it
```

Useful CLI tools (install by searching for their names): **ripgrep** (`rg`), **fd**, **fzf**, **jq**, **bat**, **zoxide**, **gh**, **7zip**, **delta** (git diff pager), **hyperfine** (benchmark commands), **Sysinternals** (ProcDump, Process Monitor, Process Explorer).

### Declarative dev-box setup with `winget configure`

`winget configure` applies a YAML configuration file (built on PowerShell DSC v3 resources) that installs apps and sets options in one go (**unverified** current schema version and resource names; check the WinGet configuration docs).

Not run — check before use.

```yaml
# dev-box.winget  (run: winget configure -f dev-box.winget)
properties:
  configurationVersion: 0.2.0
  resources:
    - resource: Microsoft.WinGet.DSC/WinGetPackage
      id: pwsh
      directives: { description: Install PowerShell 7 }
      settings: { id: Microsoft.PowerShell, source: winget }
    - resource: Microsoft.WinGet.DSC/WinGetPackage
      id: git
      settings: { id: Git.Git, source: winget }
    - resource: Microsoft.WinGet.DSC/WinGetPackage
      id: dotnet
      settings: { id: Microsoft.DotNet.SDK.10, source: winget }
```

Keep it in a dotfiles repo next to your `$PROFILE` and `.vssettings`.

## A profile that pays off

`notepad $PROFILE` (create it with `New-Item -Type File -Force $PROFILE` if it's missing). `$PROFILE` for pwsh 7 is `Documents\PowerShell\Microsoft.PowerShell_profile.ps1`, separate from 5.1's `Documents\WindowsPowerShell\...`.

Not run — check before use.

```powershell
# History-based suggestions in a list (PSReadLine)
Set-PSReadLineOption -PredictionSource History -PredictionViewStyle ListView
Set-PSReadLineOption -EditMode Windows
Set-PSReadLineKeyHandler -Key Tab -Function MenuComplete
Set-PSReadLineKeyHandler -Key UpArrow -Function HistorySearchBackward     # type "git" then Up
Set-PSReadLineKeyHandler -Key DownArrow -Function HistorySearchForward
Set-PSReadLineOption -AddToHistoryHandler { param($line) $line -notmatch 'password|token|secret' }  # keep secrets out of history

# .NET 10 CLI tab completion (verified syntax)
dotnet completions script pwsh | Out-String | Invoke-Expression

# Other CLIs with completions
if (Get-Command gh -ErrorAction SilentlyContinue) { gh completion -s powershell | Out-String | Invoke-Expression }
if (Get-Command zoxide -ErrorAction SilentlyContinue) { Invoke-Expression (& { (zoxide init powershell | Out-String) }) }

# Shortcuts
function repo { Set-Location "$HOME\source\repos" }
function gs   { git status -sb }
function gl   { git log --oneline --graph -20 }
function which($name) { (Get-Command $name).Source }
Set-Alias ll Get-ChildItem
```

Measure profile cost with `Measure-Command { pwsh -NoProfile -Command exit }` vs a normal start. A profile over ~500 ms is worth trimming (lazy-load slow completions).

## Modules: PSResourceGet

| Task | PSResourceGet (7.4+) | Old PowerShellGet |
|---|---|---|
| Find | `Find-PSResource Pester` | `Find-Module Pester` |
| Install for you | `Install-PSResource Pester -Scope CurrentUser` | `Install-Module Pester -Scope CurrentUser` |
| Update | `Update-PSResource Pester` | `Update-Module` |
| List installed | `Get-InstalledPSResource` | `Get-InstalledModule` |
| Trust the gallery once | `Set-PSResourceRepository PSGallery -Trusted` | `Set-PSRepository` |

Modules worth having: **Pester** (tests), **PSScriptAnalyzer** (lint), **Microsoft.PowerShell.SecretManagement** + **SecretStore** (store secrets locally instead of in scripts), **PSReadLine** (ships with pwsh), **ImportExcel** (Excel without Office).

Not run — check before use.

```powershell
Install-PSResource Microsoft.PowerShell.SecretManagement, Microsoft.PowerShell.SecretStore -Scope CurrentUser
Register-SecretVault -Name Local -ModuleName Microsoft.PowerShell.SecretStore -DefaultVault
Set-Secret -Name SigningCertPassword            # prompts; never type secrets on the command line
$pw = Get-Secret -Name SigningCertPassword      # SecureString
```

## Thinking in objects

PowerShell pipes **objects**, not text. That's why `Sort-Object`, `Where-Object` and `Select-Object` work on properties:

Not run — check before use.

```powershell
Get-Process | Sort-Object CPU -Descending | Select-Object -First 5 Name, Id, CPU, WS
Get-ChildItem -Recurse -File | Sort-Object Length -Descending | Select-Object -First 10 FullName, @{n='MB';e={[math]::Round($_.Length/1MB,1)}}
Get-ChildItem *.log -Recurse | Where-Object LastWriteTime -lt (Get-Date).AddDays(-14) | Remove-Item -WhatIf   # drop -WhatIf when sure
Get-ChildItem -Recurse -File | Group-Object Extension | Sort-Object Count -Descending | Select-Object -First 10 Name, Count
```

`Get-Member` (`gm`) shows what properties an object has: `Get-Process | gm`.

## Script structure that is safe to run

Not run — check before use.

```powershell
#requires -Version 7.4
<#
.SYNOPSIS
  Removes old build output folders.
.EXAMPLE
  ./clean.ps1 -Root C:\src\MyApp -OlderThanDays 7 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'Medium')]
param(
    [Parameter(Mandatory)]
    [ValidateScript({ Test-Path $_ -PathType Container })]
    [string]$Root,

    [ValidateRange(1, 365)]
    [int]$OlderThanDays = 14,

    [ValidateSet('bin', 'obj', 'publish')]
    [string[]]$Folders = @('bin', 'obj')
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$cutoff = (Get-Date).AddDays(-$OlderThanDays)
Get-ChildItem $Root -Directory -Recurse -Include $Folders |
    Where-Object LastWriteTime -lt $cutoff |
    ForEach-Object {
        if ($PSCmdlet.ShouldProcess($_.FullName, 'Remove folder')) {
            Remove-Item $_.FullName -Recurse -Force
        }
    }
```

`-WhatIf` and `-Confirm` now work for free. Validation attributes reject bad input before any code runs. Put `#requires -Version 7.4` (or 7.6) at the top so the script refuses to run on 5.1.

## Error handling

| Situation | What to do |
|---|---|
| Cmdlet errors | Non-terminating by default. `$ErrorActionPreference = 'Stop'` (or `-ErrorAction Stop`) makes them catchable |
| Native tools (`dotnet`, `git`) | Check `$LASTEXITCODE`, or set `$PSNativeCommandUseErrorActionPreference = $true` (7.3+) so non-zero exits throw |
| Cleanup | `try { } catch { } finally { }`; `finally` always runs |
| Re-throw with context | `throw "Publish failed for ${Project}: $($_.Exception.Message)"` |
| Retry | Loop with `Start-Sleep` backoff for flaky network calls |
| Last error details | `$Error[0] | Format-List * -Force`, or `Get-Error` (7+) |

Not run — check before use.

```powershell
try {
    dotnet publish src/MyApp -c Release -o out
    if ($LASTEXITCODE -ne 0) { throw "dotnet publish exited with $LASTEXITCODE" }   # redundant if PSNative... is on
}
catch [System.IO.IOException] {
    Write-Warning "File locked, retrying once: $($_.Exception.Message)"
    Start-Sleep -Seconds 2
    dotnet publish src/MyApp -c Release -o out
}
finally {
    Pop-Location -ErrorAction SilentlyContinue
}
```

## Testing scripts with Pester 5

Not run — check before use.

```powershell
# tests/Get-Version.Tests.ps1
BeforeAll {
    . $PSScriptRoot/../build/Get-Version.ps1      # dot-source the function under test
}

Describe 'Get-VersionFromTag' {
    It 'strips the leading v' {
        Get-VersionFromTag -Tag 'v1.4.0' | Should -Be '1.4.0'
    }
    It 'rejects a bad tag' {
        { Get-VersionFromTag -Tag 'release-1' } | Should -Throw
    }
    It 'does not call git when given a tag' {
        Mock git { throw 'should not be called' }
        Get-VersionFromTag -Tag 'v2.0.0' | Should -Be '2.0.0'
        Should -Invoke git -Times 0
    }
}
```

Run with `Invoke-Pester ./tests -Output Detailed`. In CI: `Invoke-Pester -CI` writes a test result file and sets a failing exit code. Lint with `Invoke-ScriptAnalyzer -Path ./build -Recurse -Severity Warning`; the VS Code PowerShell extension shows the same warnings inline.

## Parallel and background work

Not run — check before use.

```powershell
# Hash many files in parallel (I/O bound) — 7.0+
Get-ChildItem .\artifacts -File |
    ForEach-Object -Parallel { Get-FileHash $_.FullName -Algorithm SHA256 } -ThrottleLimit 8

# Variables from outside need $using:
$algo = 'SHA256'
1..4 | ForEach-Object -Parallel { "job $_ uses $using:algo" }

# Background job (separate process) and thread job (cheaper)
$job = Start-ThreadJob { dotnet test -c Release }
Receive-Job $job -Wait -AutoRemoveJob
```

Parallel blocks run in separate runspaces: functions from your script aren't visible inside unless you redefine them. For CPU-heavy work, a small C# file-based app is often faster than PowerShell.

## Working with data formats and the system

| Format / area | Read | Write / change |
|---|---|---|
| JSON | `Get-Content f.json -Raw \| ConvertFrom-Json` (7: `-AsHashtable`) | `ConvertTo-Json -Depth 10 \| Set-Content f.json` |
| CSV | `Import-Csv sales.csv` | `Export-Csv out.csv -NoTypeInformation` (the flag is default in 7) |
| XML / csproj | `[xml]$x = Get-Content app.csproj`; `$x.Project.PropertyGroup.Version` | `$x.Save((Resolve-Path app.csproj))` |
| XPath | `Select-Xml -Path *.csproj -XPath '//PackageReference'` | - |
| Registry | `Get-ItemProperty 'HKCU:\Software\MyApp'` | `New-ItemProperty -Path 'HKCU:\Software\MyApp' -Name Theme -Value dark -Force` |
| Env vars (persistent, user) | `[Environment]::GetEnvironmentVariable('PATH','User')` | `[Environment]::SetEnvironmentVariable('MYAPP_HOME','C:\x','User')` |
| Services | `Get-Service *sql*` | `Restart-Service Name` (elevated) |
| Event log | `Get-WinEvent -LogName Application -MaxEvents 50 \| Where-Object ProviderName -eq '.NET Runtime'` | - |
| Scheduled tasks | `Get-ScheduledTask -TaskPath '\MyApp\'` | see below |

Not run — check before use.

```powershell
# Run a nightly backup script as the current user
$action  = New-ScheduledTaskAction -Execute 'pwsh.exe' -Argument '-NoProfile -File C:\tools\backup.ps1'
$trigger = New-ScheduledTaskTrigger -Daily -At 3am
Register-ScheduledTask -TaskName 'MyApp Backup' -TaskPath '\MyApp\' -Action $action -Trigger $trigger
```

Creating a scheduled task changes system configuration; do it deliberately.

## One-liners for an app developer

| Task | Command |
|---|---|
| SHA-256 of release files (for `SHA256SUMS.txt`) | `Get-FileHash .\artifacts\* -Algorithm SHA256 \| Format-Table Hash, Path` |
| Is my exe signed? | `Get-AuthenticodeSignature .\MyApp.exe \| Format-List Status, SignerCertificate` |
| What's using port 5000? | `Get-NetTCPConnection -LocalPort 5000 \| Select OwningProcess` → `Get-Process -Id <pid>` |
| Kill all instances of my app | `Get-Process MyApp -ErrorAction SilentlyContinue \| Stop-Process` |
| Search code (fast) | `rg "RegisterHotKey" -g "*.cs"`, or without ripgrep: `Get-ChildItem -Recurse -Filter *.cs \| Select-String RegisterHotKey` |
| Call a JSON API | `Invoke-RestMethod https://api.github.com/repos/OWNER/REPO/releases/latest \| Select tag_name, published_at` |
| Edit JSON | `$s = Get-Content settings.json -Raw \| ConvertFrom-Json; $s.theme = 'dark'; $s \| ConvertTo-Json -Depth 10 \| Set-Content settings.json` |
| Zip a folder | `Compress-Archive .\publish\* .\MyApp-1.4.0.zip -Force` |
| Unzip | `Expand-Archive .\MyApp.zip -DestinationPath .\out -Force` |
| Env var for one session | `$env:DOTNET_DbgEnableMiniDump = '1'` |
| Open the folder in Explorer | `ii .` (Invoke-Item) |
| Time a command | `Measure-Command { dotnet build -c Release }` |
| App data folder | `ii "$env:LOCALAPPDATA\MyApp"` |
| Elevated shell | `Start-Process pwsh -Verb RunAs` |
| Which DLLs does my process load? | `(Get-Process MyApp).Modules \| Select ModuleName, FileName` |
| Copy output to clipboard | `git log -1 --format=%H \| Set-Clipboard` |
| Tail a log | `Get-Content .\logs\app.log -Wait -Tail 50` |
| Download a file | `Invoke-WebRequest https://example.com/f.zip -OutFile f.zip` |
| Display modes | `Get-CimInstance Win32_VideoController \| Select Name, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate` |
| Free disk space | `Get-PSDrive -PSProvider FileSystem` |
| Find large node_modules | `Get-ChildItem -Recurse -Directory -Filter node_modules -ErrorAction SilentlyContinue \| Select FullName` |

## bash to PowerShell

| bash | PowerShell 7 |
|---|---|
| `ls -la` | `Get-ChildItem -Force` (`ls`, `gci`) |
| `cat f` | `Get-Content f` (`cat`, `gc`) |
| `grep -rn foo .` | `rg -n foo` or `Get-ChildItem -Recurse -File \| Select-String foo` |
| `find . -name "*.cs"` | `Get-ChildItem -Recurse -Filter *.cs` |
| `wc -l f` | `(Get-Content f).Count` or `Get-Content f \| Measure-Object -Line` |
| `head -n 20 f` / `tail -n 20 f` | `Get-Content f -TotalCount 20` / `Get-Content f -Tail 20` |
| `export X=1` | `$env:X = '1'` |
| `cmd1 && cmd2` | `cmd1 && cmd2` (7+) |
| `$(cmd)` | `$(cmd)` |
| `cmd > /dev/null 2>&1` | `cmd *> $null` |
| `which dotnet` | `Get-Command dotnet` |
| `rm -rf dir` | `Remove-Item dir -Recurse -Force` |
| `mkdir -p a/b` | `New-Item -ItemType Directory -Force a/b` |
| `touch f` | `if (-not (Test-Path f)) { New-Item f }` |
| `sed -i 's/a/b/g' f` | `(Get-Content f -Raw) -replace 'a','b' \| Set-Content f` |
| `xargs` | pipe into `ForEach-Object { ... }` |
| `curl -s url \| jq .x` | `(Invoke-RestMethod url).x` |
| `for f in *.txt; do ...; done` | `foreach ($f in Get-ChildItem *.txt) { ... }` |
| `if [ -f x ]` | `if (Test-Path x -PathType Leaf)` |
| `sleep 5` | `Start-Sleep 5` |

## Release script skeleton (fails loudly)

Not run — check before use.

```powershell
#requires -Version 7.4
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Version,          # e.g. 1.4.0
    [string]$Configuration = 'Release'
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$PSNativeCommandUseErrorActionPreference = $true     # non-zero exit codes from dotnet/git now throw (PS 7.3+)

$root = Split-Path $PSScriptRoot -Parent
$out  = Join-Path $root "artifacts/$Version"
New-Item -ItemType Directory -Force $out | Out-Null

if (git status --porcelain) { throw "Working tree not clean" }

dotnet test  "$root/MyApp.slnx" -c $Configuration      # .slnx or .sln, whichever you use
dotnet publish "$root/src/MyApp" -c $Configuration -r win-x64 -p:Version=$Version -o "$out/app"

# & "$root/build/sign.ps1" -Path "$out/app/MyApp.exe"   # see Code Signing note

Compress-Archive "$out/app/*" "$out/MyApp-$Version-win-x64.zip" -Force
Get-ChildItem $out -File | Get-FileHash -Algorithm SHA256 |
    ForEach-Object { "$($_.Hash.ToLower())  $(Split-Path $_.Path -Leaf)" } |
    Set-Content "$out/SHA256SUMS.txt"

Write-Host "Done: $out" -ForegroundColor Green
```

Signing is covered in [[Code Signing and SmartScreen]], and publishing the release in [[Git and GitHub Workflow for a Solo Dev]]. Add `[ValidatePattern('^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$')]` to `$Version` to reject typos (pattern from [[Regex and Text Processing Cheat Sheet]]).

## Decision guide

| If the job is... | Use |
|---|---|
| Glue between `dotnet`, `git`, `gh`, signing tools on Windows | PowerShell script |
| Heavy text or data processing, HTTP APIs with retries, cross-platform | Python + uv ([[Python for Tools and Automation]]) |
| Logic you want typed, tested and fast, using your app's own code | C# file-based app (`dotnet run tool.cs`) |
| POSIX scripts for Linux CI or WSL | bash |
| Something run by users of your product | Not a script: build it into the app or an installer action |

## Quick reference

| Need | Command |
|---|---|
| Help with examples | `Get-Help Get-ChildItem -Examples` (`Update-Help` once) |
| Find a command | `Get-Command *json*` |
| What can this object do? | `$x \| Get-Member` |
| Last error in detail | `Get-Error` |
| Run with no profile | `pwsh -NoProfile -File script.ps1` |
| Trace a script | `Set-PSDebug -Trace 1`, or the VS Code PowerShell debugger |
| Script's own folder | `$PSScriptRoot` |

## Checklist

- [ ] pwsh 7.6 installed; Windows Terminal default profile set.
- [ ] `$PROFILE` with PSReadLine predictions, completions, history filter for secrets.
- [ ] Scripts use `[CmdletBinding()]`, typed and validated params, Stop + StrictMode + native error preference.
- [ ] Destructive scripts support `-WhatIf`.
- [ ] Pester tests and PSScriptAnalyzer in CI for build scripts.
- [ ] Secrets come from SecretManagement or CI secrets, never the script.
- [ ] Dev-box setup captured in `winget export` or a `winget configure` file.

## Worked example

**Goal:** a support tool for a focus-timer tray app. Users sometimes break their timer presets by hand-editing them, so you want one script that (1) backs up `%LOCALAPPDATA%\FocusTimer\presets\*.json` into a dated zip, (2) checks every preset parses and has sane values, and (3) can restore a backup, with `-WhatIf` everywhere. The logic goes in a module so Pester can test it, and a thin script wraps it for humans.

### Step 1: layout

```text
build/
  FocusTools/
    FocusTools.psm1     functions (tested)
    FocusTools.psd1     manifest (New-ModuleManifest)
  focus-support.ps1     thin wrapper users or you run
tests/
  FocusTools.Tests.ps1
```

### Step 2: the module

Not run — check before use.

```powershell
# build/FocusTools/FocusTools.psm1
Set-StrictMode -Version Latest

function Get-FocusPresetRoot {
    [CmdletBinding()] param()
    Join-Path $env:LOCALAPPDATA 'FocusTimer\presets'
}

function Test-FocusPreset {
    <# Returns one result object per file; never throws for bad content. #>
    [CmdletBinding()]
    param([Parameter(Mandatory, ValueFromPipeline)][System.IO.FileInfo]$File)
    process {
        $problems = [System.Collections.Generic.List[string]]::new()
        try {
            $p = Get-Content $File.FullName -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable
            if (-not $p.ContainsKey('name'))       { $problems.Add('missing "name"') }
            if (-not $p.ContainsKey('minutes'))    { $problems.Add('missing "minutes"') }
            elseif ($p.minutes -lt 1 -or $p.minutes -gt 180) { $problems.Add("minutes $($p.minutes) outside 1-180") }
            if ($p.ContainsKey('schema') -and $p.schema -gt 2) { $problems.Add("schema $($p.schema) is newer than this tool") }
        }
        catch { $problems.Add("not valid JSON: $($_.Exception.Message)") }
        [pscustomobject]@{ Name = $File.Name; Ok = ($problems.Count -eq 0); Problems = @($problems) }
    }
}

function Backup-FocusPresets {
    [CmdletBinding(SupportsShouldProcess)]
    param(
        [string]$Root = (Get-FocusPresetRoot),
        [string]$Destination = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'FocusTimer backups')
    )
    if (-not (Test-Path $Root -PathType Container)) { throw "No presets folder at $Root" }
    $zip = Join-Path $Destination ("presets-{0:yyyyMMdd-HHmmss}.zip" -f (Get-Date))
    if ($PSCmdlet.ShouldProcess($zip, 'Create backup')) {
        New-Item -ItemType Directory -Force $Destination | Out-Null
        Compress-Archive -Path (Join-Path $Root '*.json') -DestinationPath $zip
        Get-Item $zip
    }
}

function Restore-FocusPresets {
    [CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'High')]
    param(
        [Parameter(Mandatory)][ValidateScript({ Test-Path $_ -PathType Leaf })][string]$Zip,
        [string]$Root = (Get-FocusPresetRoot)
    )
    if (Get-Process FocusTimer -ErrorAction SilentlyContinue) { throw 'Close FocusTimer first (it holds the files open).' }
    if ($PSCmdlet.ShouldProcess($Root, "Replace presets from $Zip")) {
        Backup-FocusPresets -Root $Root | Out-Null          # safety copy of the current state
        Expand-Archive -Path $Zip -DestinationPath $Root -Force
    }
}

Export-ModuleMember -Function Get-FocusPresetRoot, Test-FocusPreset, Backup-FocusPresets, Restore-FocusPresets
```

`ConfirmImpact = 'High'` means `Restore-FocusPresets` asks before acting even without `-Confirm`, because the default `$ConfirmPreference` is `High`.

### Step 3: the thin wrapper

Not run — check before use.

```powershell
# build/focus-support.ps1   usage: pwsh build/focus-support.ps1 -Check
#requires -Version 7.4
[CmdletBinding(SupportsShouldProcess)]
param([switch]$Check, [switch]$Backup, [string]$Restore)
$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'FocusTools') -Force

if ($Backup)  { Backup-FocusPresets -WhatIf:$WhatIfPreference }
if ($Restore) { Restore-FocusPresets -Zip $Restore -WhatIf:$WhatIfPreference }
if ($Check) {
    $results = Get-ChildItem (Get-FocusPresetRoot) -Filter *.json | Test-FocusPreset
    $results | Where-Object { -not $_.Ok } | Format-Table Name, @{ n = 'Problems'; e = { $_.Problems -join '; ' } } -AutoSize
    if ($results.Where({ -not $_.Ok }).Count) { exit 1 }
    Write-Host "$(@($results).Count) presets OK" -ForegroundColor Green
}
```

### Step 4: Pester 5 tests using `TestDrive:`

`TestDrive:` is a temporary folder Pester creates and deletes for each test file, so tests never touch your real presets.

Not run — check before use.

```powershell
# tests/FocusTools.Tests.ps1
BeforeAll {
    Import-Module "$PSScriptRoot/../build/FocusTools" -Force
}

Describe 'Test-FocusPreset' {
    It 'accepts a good preset' {
        Set-Content TestDrive:/good.json '{"name":"deep work","minutes":50,"schema":2}'
        (Get-Item TestDrive:/good.json | Test-FocusPreset).Ok | Should -BeTrue
    }
    It 'flags minutes out of range' {
        Set-Content TestDrive:/long.json '{"name":"marathon","minutes":400}'
        $r = Get-Item TestDrive:/long.json | Test-FocusPreset
        $r.Ok | Should -BeFalse
        $r.Problems | Should -Contain 'minutes 400 outside 1-180'
    }
    It 'reports broken JSON instead of throwing' {
        Set-Content TestDrive:/bad.json '{"name": '
        { Get-Item TestDrive:/bad.json | Test-FocusPreset } | Should -Not -Throw
    }
}

Describe 'Backup-FocusPresets' {
    It 'writes nothing with -WhatIf' {
        New-Item -ItemType Directory TestDrive:/p | Out-Null
        Set-Content TestDrive:/p/a.json '{}'
        Backup-FocusPresets -Root TestDrive:/p -Destination TestDrive:/out -WhatIf
        Test-Path TestDrive:/out | Should -BeFalse
    }
}
```

Run locally with `Invoke-Pester ./tests -Output Detailed`. In GitHub Actions on `windows-latest`, use `shell: pwsh` and run `Install-PSResource Pester -Scope CurrentUser -TrustRepository` then `Invoke-Pester ./tests -CI`. Windows ships an old **Pester 3.4** in Windows PowerShell 5.1, so check `Get-Module Pester -ListAvailable` and make sure 5.x loads first (`Import-Module Pester -MinimumVersion 5.0`).

### Step 5: lint and ship

Not run — check before use.

```powershell
Invoke-ScriptAnalyzer -Path ./build -Recurse -Severity Warning, Error   # fix PSAvoidUsingWriteHost only where output is for humans
New-ModuleManifest ./build/FocusTools/FocusTools.psd1 -RootModule FocusTools.psm1 -ModuleVersion 1.0.0 -PowerShellVersion 7.4
```

For end users, don't ship the script. Expose the same backup and restore as buttons in the app's settings page, and keep this module as your own support and test tool. Same pattern for any app with user data files, such as a habit tracker's export or a Discord bot's config: a module that checks and backs up the files, never one that prints tokens or secrets.

## What great looks like

A script is production-grade when an AI agent, a CI runner and a teammate can all run it safely:

- [ ] **Non-interactive:** every input is a parameter with validation; no `Read-Host`, `pause` or GUI prompts.
- [ ] **Fails loudly:** `$ErrorActionPreference = 'Stop'`, `Set-StrictMode -Version Latest`, `$PSNativeCommandUseErrorActionPreference = $true` (pwsh) or `set -euo pipefail` (bash); exit code `0` only on success.
- [ ] **Previewable:** destructive actions honour `-WhatIf` (pwsh) or a `--dry-run` flag (bash).
- [ ] **Idempotent:** running it twice gives the same result (create-if-missing, upserts, `New-Item -Force` for folders only).
- [ ] **Portable where it matters:** paths via `Join-Path`/`[IO.Path]` or `"$dir/file"` with forward slashes; no hard-coded `C:\Users\…`; runs on the CI OS.
- [ ] **Linted and tested:** PSScriptAnalyzer clean (or `shellcheck` for bash), Pester tests for the logic.
- [ ] **Readable output:** progress to the information/verbose stream, data to the success stream (pwsh) or stderr vs stdout (bash), so the output can be piped.
- [ ] **No secrets** in the script, its arguments as logged, or its output.

## Idiomatic vs AI-typical PowerShell

Assistants often write PowerShell like batch files or C#. The idiomatic column is what reviewers and PSScriptAnalyzer expect.

| AI-typical | Idiomatic | Why |
|---|---|---|
| `Write-Host "Found $n files"` for results | Output objects; `Write-Verbose`/`Write-Information` for chatter | `Write-Host` can't be piped or captured cleanly |
| `$list = @(); foreach (...) { $list += $x }` | `$list = foreach (...) { $x }` or `[System.Collections.Generic.List[object]]::new()` | `+=` copies the array every time (quadratic) |
| `gci | ? { $_.Length -gt 1mb } | % { ... }` in scripts | Full cmdlet names: `Get-ChildItem`, `Where-Object`, `ForEach-Object` | Aliases are for the console; analyzers flag them |
| `$path = $root + "\" + $name` | `Join-Path $root $name` | Correct separators on every OS |
| `Invoke-Expression "git $args"` | `& git @args` | `Invoke-Expression` is an injection risk |
| `if ($x -eq $null)` | `if ($null -eq $x)` | Arrays on the left filter instead of comparing |
| `try { ... } catch { Write-Host $_ }` and carry on | `catch { throw }` or handle a specific exception type | Swallowed errors hide failures |
| Function named `GetUsers` / `do-thing` | Approved verb + singular noun: `Get-User`, `Invoke-Thing` | Discoverable; analyzer warns otherwise |
| `return` used to "print" | Anything not captured is output; use `[void]` or `$null =` to discard | Surprise extra values in results |
| `Start-Sleep` loops polling for a process | `Wait-Process`, `Start-Process -Wait`, or check a readiness endpoint with a timeout | Fewer flaky waits |
| Positional parameters in scripts (`Copy-Item a b`) | Named: `Copy-Item -Path a -Destination b` | Clear and robust to parameter-set changes |
| `ConvertTo-Json $obj` | `ConvertTo-Json $obj -Depth 10` | Default depth is 2 |

## bash for CI and Linux/macOS hosts

Most CI runners and servers run bash. The same rules apply.

Not run — check before use.

```bash
#!/usr/bin/env bash
# deploy.sh — fail on errors, unset variables and failed pipes
set -euo pipefail
IFS=$'\n\t'

usage() { echo "usage: $0 <version> [--dry-run]" >&2; exit 2; }
[[ $# -ge 1 ]] || usage
version="$1"; dry_run="${2:-}"

run() {                       # print and optionally skip side effects
  echo "+ $*" >&2
  [[ "$dry_run" == "--dry-run" ]] || "$@"
}

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT     # always clean up

[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "bad version: $version" >&2; exit 2; }
run git tag -a "v$version" -m "Release $version"
run git push origin "v$version"
```

| AI-typical bash | Idiomatic |
|---|---|
| No `set -euo pipefail` | Always, at the top |
| Unquoted `$var` | `"$var"` everywhere (word splitting and globbing bite on spaces) |
| `` `cmd` `` backticks | `$(cmd)` |
| `[ $a == $b ]` | `[[ "$a" == "$b" ]]` in bash |
| `cd dir; do_stuff` | `cd dir || exit 1`, or `( cd dir && do_stuff )` in a subshell |
| Parsing `ls` output | Globs (`for f in ./*.log`) or `find -print0 | xargs -0` |
| `cat file | grep x` | `grep x file` |
| `rm -rf $DIR/` | `rm -rf -- "${DIR:?}/"` (refuses an empty variable) |

Run **`shellcheck`** on every `.sh` in CI; it catches most of the left column automatically.

## Common AI mistakes with terminals

| Mistake | Fix |
|---|---|
| Giving bash commands to a PowerShell user (or `export X=1` in pwsh) | Check the shell; use the bash-to-PowerShell table |
| Using PowerShell 7 syntax (`&&`, `??`, ternary) in a script that runs under 5.1 | `#requires -Version 7.4` or keep 5.1-compatible syntax |
| `Set-ExecutionPolicy Unrestricted` as a fix | `RemoteSigned` for `CurrentUser`, deliberately, or `Unblock-File` on one reviewed script |
| `curl` flags in pwsh 5.1 (where `curl` is `Invoke-WebRequest`) | `curl.exe` explicitly, or `Invoke-RestMethod` |
| Writing files with 5.1 `Out-File` and reading them in other tools | UTF-16 by default in 5.1; use pwsh 7 or `-Encoding utf8` |
| Piping secrets as arguments (`--token abc`) | Environment variables or SecretManagement; arguments show in process lists and logs |
| `sudo` advice on Windows | Windows 11 has `sudo` (Settings → System → For developers), but scripts should not depend on elevation unless they must |

## Second worked example - a Roblox game repo's one-command check script

**Goal:** a Roblox game managed with Rojo, where `./check.ps1` installs pinned tools, formats, lints, type-checks, runs Lune unit tests and builds the place file, identically on a Windows dev box and a Linux CI runner (pwsh is available on GitHub's Ubuntu runners). Toolchain details are in [[Luau Beyond Roblox - Lune and Standalone Tooling]] and [[Roblox Dev Tooling]].

Not run — check before use. Tool flags are from memory of Rokit, StyLua, Selene, luau-lsp and Rojo 7 — check each `--help`.

```powershell
#requires -Version 7.4
<#
.SYNOPSIS
  Format check, lint, type-check, test and build the Roblox place.
.EXAMPLE
  ./check.ps1            # CI mode: fail on unformatted code
  ./check.ps1 -Fix       # rewrite files with StyLua first
#>
[CmdletBinding()]
param(
    [switch]$Fix,
    [string]$Project = 'default.project.json',
    [string]$Output  = 'build/game.rbxl'
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$PSNativeCommandUseErrorActionPreference = $true

function Invoke-Step {
    param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][scriptblock]$Action)
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    Write-Information "==> $Name" -InformationAction Continue
    & $Action
    Write-Information ("    ok ({0:n1}s)" -f $sw.Elapsed.TotalSeconds) -InformationAction Continue
}

Push-Location $PSScriptRoot
try {
    Invoke-Step 'Install pinned tools (rokit.toml)' { rokit install --no-trust-check }
    Invoke-Step 'Install packages (wally.toml)'     { wally install }

    if ($Fix) { Invoke-Step 'Format (write)' { stylua src tests } }
    Invoke-Step 'Format (check)'   { stylua --check src tests }
    Invoke-Step 'Lint'             { selene src tests }

    Invoke-Step 'Sourcemap + types' {
        rojo sourcemap $Project --output sourcemap.json
        luau-lsp analyze --sourcemap=sourcemap.json --defs=globalTypes.d.luau src
    }

    Invoke-Step 'Unit tests (Lune)' { lune run tests }

    Invoke-Step 'Build place' {
        New-Item -ItemType Directory -Force -Path (Split-Path $Output) | Out-Null
        rojo build $Project --output $Output
    }
}
finally {
    Pop-Location
}
```

```yaml
# .github/workflows/check.yml (excerpt)
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: CompeyDev/setup-rokit@v0.1.2   # action name and version from memory — check the Marketplace
      - run: ./check.ps1
        shell: pwsh
```

Why it's built this way: `$PSNativeCommandUseErrorActionPreference` turns any failing tool into a terminating error, so CI can't go green after a Selene error; `Invoke-Step` gives timed, greppable output; `-Fix` is opt-in so CI never rewrites files; `Push-Location $PSScriptRoot` makes the script work from any folder; no step needs Roblox Studio, so it runs on Linux. `--no-trust-check` skips Rokit's interactive trust prompt for tools from new authors — only use it in CI after reviewing `rokit.toml` (flag name **unverified**). `globalTypes.d.luau` must be downloaded from the luau-lsp releases first (or committed).

## Pitfalls

| Gotcha | Fix |
|---|---|
| Scripts blocked by execution policy | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. This **changes a security setting** for your user, so understand it first. Signed scripts are the stricter option |
| Downloaded script still blocked | It has the "mark of the web": `Unblock-File .\script.ps1` after you've read it |
| `curl` / `wget` | In 5.1 these were aliases for `Invoke-WebRequest`. In 7 they aren't, and `curl` runs the real `curl.exe` |
| Quoting arguments with `-` or `@` for native tools | Use `--%` (stop-parsing), or pass an array: `& git @('log','--format=%H')` |
| `2>&1` on native commands in 5.1 | Wraps stderr lines as errors. Use pwsh 7 |
| `Set-Content` encoding in 5.1 | Pass `-Encoding utf8` explicitly |
| Paths with spaces | Quote them, or use `Join-Path` |
| `rm -rf` | `Remove-Item -Recurse -Force` (add `-WhatIf` first) |
| Native tool failed but script continued | `$PSNativeCommandUseErrorActionPreference = $true` or check `$LASTEXITCODE` |
| `ConvertTo-Json` flattens nested objects | Pass `-Depth 10` (default depth is 2) |
| A single result isn't an array | Wrap it: `@(Get-ChildItem *.zip).Count` |
| `$null` comparisons wrong | Put `$null` on the left: `if ($null -eq $x)` |
| Variables missing inside `-Parallel` | Use `$using:name` |
| Profile slows every shell | Lazy-load completions; measure with `-NoProfile` |
| `The term 'Invoke-Pester' ... Should -Be` fails with "A parameter cannot be found that matches parameter name 'Be'" | Pester 3.4 (bundled with Windows) loaded instead of 5. `Install-PSResource Pester`, then `Import-Module Pester -MinimumVersion 5.0` |
| `Cannot index into a null array` / `The property 'x' cannot be found` only on some machines | `Set-StrictMode -Version Latest` caught a missing property. Check with `$obj.PSObject.Properties.Name -contains 'x'` or use `-AsHashtable` and `.ContainsKey()` |
| `ConvertFrom-Json : Conversion from JSON failed` on a file that looks fine | The file has a UTF-8 BOM or UTF-16 from 5.1's `Out-File`. Read with `-Encoding utf8`, write with pwsh 7 |
| `Remove-Item : Access to the path is denied` on `bin`/`obj` | A running process (your app, `dotnet build-server`, VS) holds the file. `dotnet build-server shutdown`, close the app, retry |
| Function defined in the script "not recognised" inside `ForEach-Object -Parallel` | Runspaces don't share functions. Pass `${function:Name}` as a string via `$using:` and recreate it, or put the function in a module and `Import-Module` inside the block |
| `$array += $item` in a loop over thousands of items | Assign the loop's output, or use a `List[T]` |
| `Write-Host` for data a caller needs | Emit objects; reserve `Write-Host` for UI-only messages |
| bash script without `set -euo pipefail` | Add it; run `shellcheck` in CI |
| `rm -rf $DIR/` with an empty variable | `"${DIR:?}"` guard |

## FAQ

**pwsh or Windows PowerShell for a new script?**
pwsh 7.6 LTS, with `#requires -Version 7.4` at the top. Windows PowerShell 5.1 only for scripts that must run on a machine where you can't install anything, and then test them in 5.1 explicitly because encoding and `2>&1` behave differently.

**How do I stop a build script carrying on after `dotnet build` fails?**
Set `$PSNativeCommandUseErrorActionPreference = $true` together with `$ErrorActionPreference = 'Stop'`. Then any non-zero exit from a native tool throws. Without it, PowerShell only sets `$LASTEXITCODE` and keeps going.

**Is changing the execution policy safe?**
`RemoteSigned` for `CurrentUser` is the common developer setting: local scripts run, downloaded ones must be signed or unblocked. It's a security setting, so change it yourself deliberately; it isn't a security boundary against a determined attacker either way.

**Where should secrets for scripts live?**
In SecretManagement + SecretStore on your PC and in GitHub Actions secrets in CI. Never in the script, in `$PROFILE` or in a `.env` that gets committed. Use placeholders like `YOUR_API_KEY` in examples.

**Why does `ConvertTo-Json` lose my nested settings?**
Its default `-Depth` is 2, so deeper objects turn into type names. Always pass `-Depth 10` (or higher) when writing config files.

**PowerShell or Python for a build helper?**
PowerShell when the job is mostly calling `dotnet`, `git`, `gh` and `signtool` on Windows. Python with uv when it's data, HTTP with retries or text parsing. See [[Python for Tools and Automation]] and [[Automation Scripts and When to Graduate]].

**How do I make a script safe to try?**
Add `[CmdletBinding(SupportsShouldProcess)]`, wrap every change in `if ($PSCmdlet.ShouldProcess(...))`, and run it with `-WhatIf` first. Pass `-WhatIf:$WhatIfPreference` down to your own functions so the preview covers them too.

**Can an AI agent run my PowerShell scripts?**
Yes, if they're non-interactive: no `Read-Host`, no `pause`, parameters for everything, and a clear exit code. Destructive ones should need an explicit `-Force` or `-Confirm:$false`. See [[AI Coding Assistant Workflow]].
**What's the bash equivalent of `$ErrorActionPreference = 'Stop'`?**
`set -euo pipefail`: `-e` exits on a failing command, `-u` on an unset variable, `pipefail` makes a pipe fail if any part fails. Add `trap '...' EXIT` for cleanup.

**Should cross-platform repo scripts be pwsh or bash?**
pwsh 7 runs on Windows, macOS and Linux (and GitHub's hosted runners have it), so one `.ps1` can serve all three. Pick bash when the scripts run only on Linux servers or the team lives on macOS/Linux.

**Why does PSScriptAnalyzer complain about `Write-Host` and aliases?**
`PSAvoidUsingWriteHost` and `PSAvoidUsingCmdletAliases` exist because both make scripts harder to compose and read. Fix them rather than suppressing, except for genuinely interactive UI output.

## Unverified / changes fast

- PowerShell 7.7 preview status; exact PSReadLine and PSResourceGet versions bundled with 7.6.
- `winget configure` schema version and DSC resource names.
- winget package IDs listed from memory (confirm with `winget search`).
- Starship / Oh My Posh init commands change occasionally.
- `Install-PSResource -TrustRepository` flag name in the worked example is from memory of PSResourceGet 1.x (**unverified** on the version bundled with 7.6).
- Added 2026-12-01: Rokit's `--no-trust-check` flag, the `setup-rokit` action name/version, the luau-lsp `analyze` flags and the Windows 11 `sudo` settings path are from memory (**unverified**). bash `set -euo pipefail` and shellcheck guidance are long-standing.

## Real-world references

- [[Official Documentation Directory]]: the Microsoft stack section links the PowerShell and winget docs and the Microsoft Learn MCP server for agents.
- [[Cookbook - CSharp Everyday Tasks]]: when a script grows into typed logic, the C# file-based-app versions of the same jobs.
- [[Cookbook - Python Automation Recipes]]: the Python side of the "PowerShell or Python?" choice.
- [[Errors and Fixes - Git, CI and Windows Packaging]]: CI failures that show up inside PowerShell build steps.
- [[Template - GitHub Actions Release Pipeline for a Windows App]]: a release pipeline whose `shell: pwsh` steps follow the script rules in this note.
- [[Reference Repos - Windows Desktop Apps]]: `microsoft/terminal` and PowerToys, for real-world build scripts and Windows Terminal settings.
- PowerShell docs: https://learn.microsoft.com/powershell/
- Pester docs: https://pester.dev/docs/quick-start

## Sources

- https://devblogs.microsoft.com/powershell/announcing-powershell-7-6/ — 7.6 LTS GA, .NET 10, PSReadLine/PSResourceGet updates (checked 2026-11)
- https://learn.microsoft.com/en-us/powershell/scripting/install/powershell-support-lifecycle — 7.6 support to 2028-11-14, 7.4 end of support (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-10/sdk — `dotnet completions script pwsh` (checked 2026-11)
- https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.psresourceget/ — PSResourceGet cmdlets (general reference; **unverified** for 2026-11 changes)
- https://pester.dev/docs/quick-start — Pester 5 syntax (general reference)
- https://www.shellcheck.net/wiki/ — shellcheck rules for the bash table (not re-fetched 2026-12-01)
- https://learn.microsoft.com/powershell/utility-modules/psscriptanalyzer/rules/readme — PSScriptAnalyzer rule list (doc home, not re-fetched 2026-12-01)

## Related
- [[Bash and POSIX Shell Scripting for CI, Containers and Servers]]: the bash side for CI, containers and Linux servers
- [[Languages & Tooling MOC]]
- [[Git and GitHub Workflow for a Solo Dev]]
- [[Code Signing and SmartScreen]]
- [[Python for Tools and Automation]]
- [[Modern CSharp Cheat Sheet]]
- [[Automation Scripts and When to Graduate]]
- [[Regex and Text Processing Cheat Sheet]]
- [[Package Managers and Build Tools]]
- [[Editors and IDE Setup]]
- [[Debugging Techniques]]
- [[Luau Beyond Roblox - Lune and Standalone Tooling]]
- [[Roblox Dev Tooling]]
