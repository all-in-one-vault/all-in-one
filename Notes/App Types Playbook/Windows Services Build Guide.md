---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, windows-service, dotnet, security]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build, install, secure and update a Windows Service in .NET: when a service is the right shape, the Worker Service template with AddWindowsService, sc.exe and New-Service install scripts, failure recovery that actually triggers, least-privilege accounts (virtual accounts, LocalService), the tray + service pattern over an ACL'd named pipe, installers (WiX, MSIX limits) and the security mistakes that become privilege-escalation bugs."
use-when: ["deciding whether an app needs a Windows Service", "turning a .NET Worker into an installed service", "setting up service recovery, logging and start type", "connecting a tray app to an elevated service safely", "packaging and updating a service"]
stack: [csharp, dotnet, worker-service, windows, powershell, wix]
level: intermediate
---

# Windows Services Build Guide

> [!summary] TL;DR
> - **Most apps don't need a service.** Use one only for work **before login**, work **for all users**, or work that **needs admin/SYSTEM** (hardware sensors, system-wide settings, backups). Otherwise a per-user tray app is simpler ([[Tray Utilities and Background Helpers Build Guide]]).
> - Build it with `dotnet new worker` + **`Microsoft.Extensions.Hosting.WindowsServices`** + `builder.Services.AddWindowsService(...)`. Log to the **Event Log** and a file.
> - Install with **`sc.exe create`** or **`New-Service`**, start type **delayed-auto**, and set **recovery** with `sc.exe failure` **plus** `sc.exe failureflag <name> 1`; exit with a **non-zero code** on fatal errors so recovery actually fires.
> - **Least privilege:** run as a **virtual account** (`NT SERVICE\<Name>`) or `LocalService`; `LocalSystem` only if truly needed. Quote the binary path, install under `Program Files`, lock the pipe ACL.
> - **Tray + service:** the service has no UI (Session 0). A per-user tray app talks to it over a **named pipe** that only accepts local, authenticated users and offers a **small, validated command set**.

## Use this note when
- You're building a background agent, sensor service, backup engine, sync engine, or the elevated half of a tray tool.
- Wrong note? Tray-only apps: [[Tray Utilities and Background Helpers Build Guide]]. IPC protocol details: [[IPC and Background Workers]]. Scheduled scripts: [[Automation Scripts and When to Graduate]] (Task Scheduler is often enough). Hardware services: [[System Monitors and Hardware Tools Build Guide]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| Need | Use |
|---|---|
| Runs while the user is logged in, user's own settings | Per-user tray app at login (Run key / StartupTask) |
| Runs on a schedule (daily backup, cleanup) | **Task Scheduler** task (can run as SYSTEM, at boot, on idle) |
| Runs before login or for every user on the machine | **Windows Service** |
| Needs admin rights continuously (LHM sensors, system settings) | **Service** + non-elevated tray UI |
| Needs admin once (install a driver, write HKLM) | Elevated installer or a one-shot elevated helper, no service |
| Web API on a server | Service or IIS / Kestrel behind a reverse proxy |
| Has to show UI | **Not** a service; services can't show windows (Session 0 isolation) |

Signals you're over-engineering: the service only runs while one user is logged in, and nothing needs admin.

---

## Scaffold

Not run — check before use.
```powershell
dotnet new worker -n BackupAgent.Service
cd BackupAgent.Service
dotnet add package Microsoft.Extensions.Hosting.WindowsServices
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -o ..\publish\service
```

## Folder layout

Not run — check before use.
```text
BackupAgent/
  src/BackupAgent.Core/       # the engine (no hosting, no UI) - testable
  src/BackupAgent.Service/    # Program.cs, Worker.cs, PipeServer.cs
  src/BackupAgent.Tray/       # WPF/WinForms tray, per user, talks to the pipe
  src/BackupAgent.Contracts/  # pipe message records shared by both
  installer/                  # WiX project or install.ps1 / uninstall.ps1
  C:\Program Files\BackupAgent\          # service + tray binaries (admin-only write)
  C:\ProgramData\BackupAgent\            # service state, logs (ACL: service + admins)
```

---

## Minimal working example: the service

Not run — check before use.
```csharp
// Program.cs
using BackupAgent.Service;
using Microsoft.Extensions.Logging.EventLog;

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddWindowsService(o => o.ServiceName = "BackupAgent");
builder.Services.Configure<HostOptions>(o =>
{
    o.ShutdownTimeout = TimeSpan.FromSeconds(20);
    o.BackgroundServiceExceptionBehavior = BackgroundServiceExceptionBehavior.StopHost;
});

if (OperatingSystem.IsWindows())
    LoggerProviderOptions.RegisterProviderOptions<EventLogSettings, EventLogLoggerProvider>(builder.Services);
builder.Logging.AddEventLog(s => s.SourceName = "BackupAgent");   // source must exist (installer creates it)

builder.Services.AddSingleton<BackupEngine>();
builder.Services.AddHostedService<Worker>();
builder.Services.AddHostedService<PipeServer>();

var host = builder.Build();
host.Run();
```

Not run — check before use.
```csharp
// Worker.cs
namespace BackupAgent.Service;

public sealed class Worker(ILogger<Worker> log, BackupEngine engine) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try
        {
            log.LogInformation("BackupAgent started as {User}", Environment.UserName);
            using var timer = new PeriodicTimer(TimeSpan.FromMinutes(15));
            do
            {
                await engine.RunOnceAsync(ct);
            } while (await timer.WaitForNextTickAsync(ct));
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            // normal stop
        }
        catch (Exception ex)
        {
            log.LogCritical(ex, "Fatal error, exiting so SCM recovery restarts the service");
            // A graceful stop reports SERVICE_STOPPED and recovery would NOT run.
            // A non-zero exit (with failureflag=1) makes the SCM treat it as a failure.
            Environment.Exit(1);
        }
    }
}

public sealed class BackupEngine(ILogger<BackupEngine> log)
{
    public DateTimeOffset? LastRun { get; private set; }
    public Task RunOnceAsync(CancellationToken ct)
    {
        log.LogInformation("Backup pass");   // real work here: snapshot, copy, prune
        LastRun = DateTimeOffset.UtcNow;
        return Task.CompletedTask;
    }
}
```
`AddWindowsService` is a no-op when you run the exe from a console, so `dotnet run` still works for debugging.

## Minimal working example: a locked-down pipe for the tray app

Not run — check before use.
```csharp
// PipeServer.cs  (net8.0-windows; uses System.IO.Pipes.AccessControl APIs)
using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Text.Json;

namespace BackupAgent.Service;

public sealed record PipeRequest(string Command, string? Arg);
public sealed record PipeResponse(bool Ok, string Message);

public sealed class PipeServer(ILogger<PipeServer> log, BackupEngine engine) : BackgroundService
{
    private const string PipeName = "BackupAgent.v1";

    private static PipeSecurity BuildAcl()
    {
        var sec = new PipeSecurity();
        // Local interactive users may connect and talk
        sec.AddAccessRule(new PipeAccessRule(new SecurityIdentifier(WellKnownSidType.InteractiveSid, null),
            PipeAccessRights.ReadWrite, AccessControlType.Allow));
        // Admins and SYSTEM full control
        sec.AddAccessRule(new PipeAccessRule(new SecurityIdentifier(WellKnownSidType.BuiltinAdministratorsSid, null),
            PipeAccessRights.FullControl, AccessControlType.Allow));
        sec.AddAccessRule(new PipeAccessRule(new SecurityIdentifier(WellKnownSidType.LocalSystemSid, null),
            PipeAccessRights.FullControl, AccessControlType.Allow));
        // Never from the network
        sec.AddAccessRule(new PipeAccessRule(new SecurityIdentifier(WellKnownSidType.NetworkSid, null),
            PipeAccessRights.FullControl, AccessControlType.Deny));
        return sec;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            await using var pipe = NamedPipeServerStreamAcl.Create(PipeName, PipeDirection.InOut,
                NamedPipeServerStream.MaxAllowedServerInstances, PipeTransmissionMode.Byte,
                PipeOptions.Asynchronous, 4096, 4096, BuildAcl());
            // One client at a time keeps the example short; accept in a loop of tasks for concurrency.
            await pipe.WaitForConnectionAsync(ct);

            using var reader = new StreamReader(pipe, leaveOpen: true);
            await using var writer = new StreamWriter(pipe, leaveOpen: true) { AutoFlush = true };

            var line = await reader.ReadLineAsync(ct);
            if (line is null || line.Length > 4096) continue;          // size limit

            PipeResponse resp;
            try
            {
                var req = JsonSerializer.Deserialize<PipeRequest>(line);
                resp = req?.Command switch                               // allow-list only
                {
                    "status" => new(true, $"Last run: {engine.LastRun?.ToString("u") ?? "never"}"),
                    "run-now" => await RunNow(ct),
                    _ => new(false, "Unknown command"),
                };
            }
            catch (JsonException) { resp = new(false, "Bad request"); }

            log.LogInformation("Pipe command from {User}: {Line}", pipe.GetImpersonationUserName(), line);
            await writer.WriteLineAsync(JsonSerializer.Serialize(resp));
        }
    }

    private async Task<PipeResponse> RunNow(CancellationToken ct)
    {
        await engine.RunOnceAsync(ct);
        return new(true, "Done");
    }
}
```
Never accept commands like "run this path" or "write this file" from the pipe: an elevated service that does whatever a normal user asks is a **privilege-escalation bug**. If a command needs an argument (a folder to back up), validate it against an allow-list the admin set. For a richer protocol (length-prefixed JSON, versioning) see [[IPC and Background Workers]]. `GetImpersonationUserName()` needs the client to allow identification (default for local pipes, **unverified** for every client setting).

---

## Install, recovery and uninstall scripts

Not run — check before use. Run in an **elevated** PowerShell.
```powershell
$Name = "BackupAgent"
$Exe  = "C:\Program Files\BackupAgent\BackupAgent.Service.exe"

# Event Log source (needs admin, once)
if (-not [System.Diagnostics.EventLog]::SourceExists($Name)) {
    New-EventLog -LogName Application -Source $Name
}

# Create: note the quoted path and the space after each "=" for sc.exe
sc.exe create $Name binPath= "`"$Exe`"" start= delayed-auto obj= "NT SERVICE\$Name" DisplayName= "Backup Agent"
sc.exe description $Name "Backs up your chosen folders every 15 minutes."

# Recovery: restart after 5 s, 5 s, then 60 s; reset the failure count after 1 day
sc.exe failure $Name reset= 86400 actions= restart/5000/restart/5000/restart/60000
sc.exe failureflag $Name 1          # also treat non-zero exits (not just crashes) as failures

# Least privilege extras
sc.exe sidtype $Name unrestricted   # per-service SID, lets you ACL files to "NT SERVICE\BackupAgent"
sc.exe privs $Name SeChangeNotifyPrivilege/SeBackupPrivilege   # only what you need (backup example)

icacls "C:\ProgramData\BackupAgent" /grant "NT SERVICE\$($Name):(OI)(CI)M" /T

Start-Service $Name
Get-Service $Name | Format-List Name, Status, StartType
```

PowerShell-native alternative (PowerShell 7; `AutomaticDelayedStart` isn't in Windows PowerShell 5.1, **unverified**):

Not run — check before use.
```powershell
New-Service -Name "BackupAgent" -BinaryPathName '"C:\Program Files\BackupAgent\BackupAgent.Service.exe"' `
  -DisplayName "Backup Agent" -StartupType AutomaticDelayedStart -Description "Backs up your folders."
```
`New-Service` doesn't set recovery or virtual accounts directly; still call `sc.exe failure`/`failureflag` and `sc.exe config BackupAgent obj= "NT SERVICE\BackupAgent"`.

Uninstall:

Not run — check before use.
```powershell
Stop-Service BackupAgent -ErrorAction SilentlyContinue
sc.exe delete BackupAgent
Remove-EventLog -Source BackupAgent -ErrorAction SilentlyContinue
```

---

## Service accounts

| Account | Rights | Use |
|---|---|---|
| **Virtual account** `NT SERVICE\<Name>` | Like a low-privilege user; own SID; machine account on the network | **Default choice** for your own services |
| `NT AUTHORITY\LocalService` | Minimal local rights, anonymous on the network | Simple services, shared SID |
| `NT AUTHORITY\NetworkService` | Minimal local, machine identity on the network | Needs to reach network shares as the machine |
| `LocalSystem` | Full control of the machine | Only when unavoidable (hardware drivers like LHM/PawnIO need admin-level access) |
| gMSA / domain account | Domain rights | Business/server deployments |

Running as `LocalSystem` makes every bug a SYSTEM-level bug. If one feature needs SYSTEM, consider **two services** or a scheduled task for just that piece.

## Security rules (the ones that become CVEs)
- **Quote the binary path.** Unquoted paths with spaces (`C:\Program Files\My App\svc.exe`) let an attacker drop `C:\Program.exe`.
- **Install under `Program Files`** (admin-only write). A service exe in a user-writable folder (AppData, `C:\Tools`) = anyone can replace it and get SYSTEM.
- **Lock `ProgramData` folders** with explicit ACLs; the default lets users create files.
- **No DLL search-order holes:** load native DLLs by full path; don't put user-writable folders on `PATH`.
- **Pipe/HTTP endpoints:** local only, authenticated, allow-listed commands, size limits, no path or command strings from clients.
- **Don't spawn processes as the user from the service** (`CreateProcessAsUser`) unless you really know the session/token rules; start the tray app from the HKLM/HKCU **Run** key instead.
- **Secrets:** DPAPI with `DataProtectionScope.LocalMachine` only if every local admin may read them; otherwise per-user secrets stay in the tray app ([[Local Data Storage and Encryption]]).
- **Updates:** the updater that replaces service binaries runs elevated — verify signatures before swapping files ([[Secure Auto-Update and Supply-Chain Safety]]).

---

## Packaging and updates

| Installer | Services? | Notes |
|---|---|---|
| **WiX Toolset** (v5/v6) MSI | Yes: `ServiceInstall` + `ServiceControl` elements | Best fit; handles stop/start on upgrade and recovery settings via `util:ServiceConfig` (from memory) |
| Inno Setup | Yes via `sc.exe` in `[Run]` | Simple, scriptable |
| **MSIX** | Limited: packaged services need the restricted `packagedServices` capability and machine-wide install (**unverified**) | Usually not worth it for indie apps |
| Velopack / Squirrel | Per-user installs; **no service support** (from memory, **unverified**) | Ship the tray via Velopack and a small elevated service installer separately |

Update flow for a service: elevated updater → verify signature → `Stop-Service` → wait for the process to exit → swap files → `Start-Service` → health check over the pipe → roll back on failure. See [[Packaging and Installers]] and [[Auto-Update Options]].

## Debugging
- Run the exe from a console first (`AddWindowsService` does nothing there).
- Event Viewer → Windows Logs → Application → your source; also **System** log for SCM errors (7000, 7031, 7034).
- `sc.exe qc BackupAgent` (config), `sc.exe qfailure BackupAgent` (recovery), `sc.exe query BackupAgent` (state).
- Attach Visual Studio to the running service process (needs admin).
- "Error 1053: did not respond in a timely fashion": your startup blocks. Do slow work inside `ExecuteAsync` after the first `await`, not in constructors.

---

## Feature ideas for this type
1. **Status page in the tray** ("last run, next run, errors") over the pipe — like Backblaze's tray UI.
2. **Pause until** (1 h, until restart) from the tray, enforced by the service (OneDrive pause).
3. **Health check command** the installer and updater call before declaring success.
4. **Self-repair button** that re-applies ACLs and recovery settings (Windows "Repair" pattern).
5. **Event Log + rolling file log** with a "copy diagnostics" button for support ([[Observability Logs Metrics Traces and Uptime]]).
6. **Metered-connection and battery rules** (skip heavy work on battery) like Windows Update.
7. **Per-user policies** set by an admin, read-only for users (enterprise friendliness).
8. **Graceful shutdown hooks** that finish the current file before stopping (`ShutdownTimeout`).
9. **Service + Stream Deck / phone controls** going through the tray app, never directly to the service.
10. **Telemetry-free mode** clearly documented (trust for a SYSTEM component).

## Good existing examples to study
- **Syncthing** (service + web UI), **Backblaze**, **Veeam Agent** (service + tray), **FanControl** (service mode), the .NET docs' **Windows Service with BackgroundService** sample, and **PowerToys** for what *not* to make a service.

## Worked example
**Build a small real one end to end: finish BackupAgent as a shippable product** — the tray client that talks to the service above, a WiX MSI that installs both, and a test routine that proves recovery, upgrade and uninstall work. The service and pipe code above stay as they are.

1. `BackupAgent.Contracts`: move `PipeRequest` / `PipeResponse` there and reference it from service and tray.
2. `BackupAgent.Tray` (WinForms, per user): tray icon with **Status**, **Back up now**, **Open logs**, **Exit**; polls `status` every 30 s and shows a warning icon if the service is unreachable.
3. Publish both as self-contained **folders** (not single-file) into `publish\service` and `publish\tray`.
4. WiX v5 MSI: per-machine install to `Program Files\BackupAgent`, `ServiceInstall` with the virtual account, recovery via `util:ServiceConfig`, Event Log source, tray started at login through the HKLM Run key.
5. Test script: install, kill the service process (recovery must restart it), install a higher version over it (service stops, files swap, starts), uninstall (service gone, Run key gone).

Not run — check before use.
```csharp
// BackupAgent.Tray/AgentClient.cs
using System.IO.Pipes;
using System.Text.Json;
using BackupAgent.Contracts;

public static class AgentClient
{
    public static async Task<PipeResponse> SendAsync(string command, string? arg = null, int timeoutMs = 2000)
    {
        try
        {
            await using var pipe = new NamedPipeClientStream(".", "BackupAgent.v1", PipeDirection.InOut,
                PipeOptions.Asynchronous, System.Security.Principal.TokenImpersonationLevel.Identification);
            using var cts = new CancellationTokenSource(timeoutMs);
            await pipe.ConnectAsync(cts.Token);
            await using var writer = new StreamWriter(pipe, leaveOpen: true) { AutoFlush = true };
            using var reader = new StreamReader(pipe, leaveOpen: true);
            await writer.WriteLineAsync(JsonSerializer.Serialize(new PipeRequest(command, arg)));
            var line = await reader.ReadLineAsync(cts.Token);
            return line is null ? new(false, "No reply") : JsonSerializer.Deserialize<PipeResponse>(line) ?? new(false, "Bad reply");
        }
        catch (OperationCanceledException) { return new(false, "Backup Agent service is not responding."); }
        catch (IOException e) { return new(false, $"Pipe error: {e.Message}"); }
    }
}
```
`TokenImpersonationLevel.Identification` lets the service read the caller's name (`GetImpersonationUserName`) without being able to act as them, which answers the open question in the pipe section.

Not run — check before use.
```csharp
// BackupAgent.Tray/Program.cs (core wiring)
ApplicationConfiguration.Initialize();
var tray = new NotifyIcon { Icon = SystemIcons.Shield, Text = "Backup Agent", Visible = true };
var menu = new ContextMenuStrip();
menu.Items.Add("Status", null, async (_, _) => { var r = await AgentClient.SendAsync("status"); tray.ShowBalloonTip(4000, "Backup Agent", r.Message, r.Ok ? ToolTipIcon.Info : ToolTipIcon.Warning); });
menu.Items.Add("Back up now", null, async (_, _) => { var r = await AgentClient.SendAsync("run-now", timeoutMs: 120_000); tray.ShowBalloonTip(4000, "Backup Agent", r.Message, r.Ok ? ToolTipIcon.Info : ToolTipIcon.Error); });
menu.Items.Add("Open logs", null, (_, _) => Process.Start(new ProcessStartInfo(@"C:\ProgramData\BackupAgent\logs") { UseShellExecute = true }));
menu.Items.Add("Exit", null, (_, _) => { tray.Visible = false; Application.Exit(); });   // exits the tray only; the service keeps running
tray.ContextMenuStrip = menu;

var poll = new System.Windows.Forms.Timer { Interval = 30_000 };
poll.Tick += async (_, _) =>
{
    var r = await AgentClient.SendAsync("status");
    tray.Icon = r.Ok ? SystemIcons.Shield : SystemIcons.Warning;
    tray.Text = (r.Ok ? r.Message : "Service not running")[..Math.Min(63, (r.Ok ? r.Message : "Service not running").Length)];  // tooltip max 63 chars
};
poll.Start();
Application.Run();
```

Not run — check before use.
```xml
<!-- installer/Package.wxs (WiX v5; dotnet build with WixToolset.Sdk and WixToolset.Util.wixext) -->
<Wix xmlns="http://wixtoolset.org/schemas/v4/wxs" xmlns:util="http://wixtoolset.org/schemas/v4/wxs/util">
  <Package Name="Backup Agent" Manufacturer="YourName" Version="1.0.0" UpgradeCode="PUT-YOUR-OWN-GUID-HERE" Scope="perMachine">
    <MajorUpgrade DowngradeErrorMessage="A newer Backup Agent is already installed." />
    <MediaTemplate EmbedCab="yes" />

    <StandardDirectory Id="ProgramFiles64Folder">
      <Directory Id="INSTALLFOLDER" Name="BackupAgent">
        <Directory Id="SVCDIR" Name="service" />
        <Directory Id="TRAYDIR" Name="tray" />
      </Directory>
    </StandardDirectory>

    <Feature Id="Main">
      <!-- harvest the publish folders; the service exe gets its own component for ServiceInstall -->
      <Files Directory="SVCDIR" Include="..\publish\service\**"><Exclude Files="..\publish\service\BackupAgent.Service.exe" /></Files>
      <Files Directory="TRAYDIR" Include="..\publish\tray\**" />

      <Component Directory="SVCDIR">
        <File Source="..\publish\service\BackupAgent.Service.exe" KeyPath="yes" />
        <ServiceInstall Name="BackupAgent" DisplayName="Backup Agent" Description="Backs up your chosen folders every 15 minutes."
                        Type="ownProcess" Start="auto" ErrorControl="normal" Account="NT SERVICE\BackupAgent" Vital="yes">
          <ServiceConfig DelayedAutoStart="yes" OnInstall="yes" OnReinstall="yes" />
          <util:ServiceConfig FirstFailureActionType="restart" SecondFailureActionType="restart" ThirdFailureActionType="restart"
                              RestartServiceDelayInSeconds="5" ResetPeriodInDays="1" />
        </ServiceInstall>
        <ServiceControl Name="BackupAgent" Start="install" Stop="both" Remove="uninstall" Wait="yes" />
        <util:EventSource Log="Application" Name="BackupAgent" EventMessageFile="[NETFRAMEWORK40FULLINSTALLROOTDIR64]EventLogMessages.dll" />
      </Component>

      <Component Directory="TRAYDIR">
        <RegistryValue Root="HKLM" Key="Software\Microsoft\Windows\CurrentVersion\Run" Name="BackupAgentTray"
                       Type="string" Value="&quot;[TRAYDIR]BackupAgent.Tray.exe&quot;" KeyPath="yes" />
      </Component>
    </Feature>
  </Package>
</Wix>
```
Element and attribute names are from WiX v4/v5 docs as remembered (**unverified**; build errors will name the right ones). `util:ServiceConfig` does not set `failureflag`; add a tiny custom action or run `sc.exe failureflag BackupAgent 1` from a deferred, elevated custom action. The `EventMessageFile` path is the usual .NET message DLL; any registered source works for `AddEventLog`. The `ProgramData\BackupAgent` ACL from the install script also needs an MSI step (`util:PermissionEx` on a `CreateFolder`).

Test routine (elevated PowerShell on a clean VM):

Not run — check before use.
```powershell
# Not run - check before use.
msiexec /i BackupAgent-1.0.0.msi /qn /l*v install.log
sc.exe qc BackupAgent; sc.exe qfailure BackupAgent             # account NT SERVICE\BackupAgent, restart actions
Stop-Process -Name BackupAgent.Service -Force; Start-Sleep 8; Get-Service BackupAgent   # must be Running again
msiexec /i BackupAgent-1.1.0.msi /qn /l*v upgrade.log           # MajorUpgrade: stop, swap, start
msiexec /x BackupAgent-1.1.0.msi /qn /l*v uninstall.log
Get-Service BackupAgent -ErrorAction SilentlyContinue            # must return nothing
```

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Start | Reports "Running" to the SCM within 1–2 s; slow initialisation happens after start, with status available over the pipe ("warming up") |
| Stop | Stops within the SCM timeout (about 20–30 s by default, **unverified** per build): honours `CancellationToken`, flushes state, sets `HostOptions.ShutdownTimeout` explicitly |
| Crash | Fatal errors log an Event Log entry with an event ID, exit non-zero, and recovery restarts it; a crash loop backs off (restart delays 5 s, 30 s, 5 min) |
| Resources | Idle CPU ~0%, steady memory (no growth over 72 h soak test), no handle leaks (check with Task Manager handle column or `Get-Process -Id … | Select Handles`) |
| Security | Virtual account or `LocalService`; quoted path in `Program Files`; pipe ACL'd to interactive users; allow-listed commands; signed binaries |
| Observability | Event Log source registered at install; rolling file logs in `%ProgramData%\Vendor\App\logs` with locked-down ACL; a `status` command over the pipe |
| Power and sessions | Handles sleep/resume, user logon/logoff and fast-user-switching if relevant; pre-shutdown handling if it must save work |
| Lifecycle | Install, upgrade (stop → swap → start → health check → rollback) and uninstall leave no orphan service, files, ACLs or firewall rules |
| Tray companion | Tray app shows service state (running/stopped/error) and offers "Restart service" via an elevated helper, not by running elevated itself |

## What the best service-backed apps do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Service + per-user tray split | Tailscale, Docker Desktop, Backblaze | The service does privileged work; the tray owns UI and user settings |
| Web UI on localhost with auth | Syncthing, Plex Media Server, AdGuard Home | A local web UI avoids a separate desktop UI framework |
| Self-diagnostics ("bug report" bundle) | Tailscale (`tailscale bugreport`), Docker diagnose | Support costs drop when users can send a bundle |
| Health check and auto-repair | Windows Update Medic-style watchdogs, enterprise agents | Services should detect and fix their own broken state |
| Staged, signed updates with rollback | Chrome/Edge update services, enterprise agents | Update failures are the #1 cause of bricked agents |
| Minimal privilege with a small elevated helper | Many VPN clients (privileged helper only for network config) | Keep the SYSTEM-level surface tiny |
| Cross-platform daemon from one codebase | Syncthing, Tailscale, Netdata | systemd/launchd/SCM wrappers around one core |

## Power, session and pre-shutdown events in .NET
The generic host's `AddWindowsService` lifetime does not expose session or power events directly. Subclass `WindowsServiceLifetime` (which derives from `ServiceBase`) and register it.

Not run — check before use.
```csharp
using System.ServiceProcess;
using Microsoft.Extensions.Hosting.WindowsServices;
using Microsoft.Extensions.Options;

public sealed class AgentLifetime : WindowsServiceLifetime
{
    private readonly ILogger<AgentLifetime> _log;
    private readonly AgentState _state;

    public AgentLifetime(IHostEnvironment env, IHostApplicationLifetime life, ILoggerFactory lf,
                         IOptions<HostOptions> opts, IOptions<WindowsServiceLifetimeOptions> svcOpts, AgentState state)
        : base(env, life, lf, opts, svcOpts)
    {
        _log = lf.CreateLogger<AgentLifetime>();
        _state = state;
        CanHandlePowerEvent = true;
        CanHandleSessionChangeEvent = true;
        CanShutdown = true;
    }

    protected override bool OnPowerEvent(PowerBroadcastStatus s)
    {
        if (s == PowerBroadcastStatus.Suspend) _state.Pause("sleep");
        if (s is PowerBroadcastStatus.ResumeSuspend or PowerBroadcastStatus.ResumeAutomatic) _state.Resume();
        return true;
    }

    protected override void OnSessionChange(SessionChangeDescription d)
    {
        _log.LogInformation("Session {Id}: {Reason}", d.SessionId, d.Reason);   // Logon, Logoff, SessionLock, ...
        base.OnSessionChange(d);
    }

    protected override void OnShutdown() { _state.Flush(); base.OnShutdown(); }
}

// Program.cs
// builder.Services.AddWindowsService(o => o.ServiceName = "BackupAgent");
// builder.Services.AddSingleton<IHostLifetime, AgentLifetime>();      // replace the default lifetime
// builder.Services.Configure<HostOptions>(o => o.ShutdownTimeout = TimeSpan.FromSeconds(15));
public sealed class AgentState { public void Pause(string why) { } public void Resume() { } public void Flush() { } }
```
Constructor signature of `WindowsServiceLifetime` varies between .NET versions (**unverified** for .NET 10); match the base constructor your version exposes.

## Registering the Event Log source and a firewall rule at install
Not run — check before use.
```powershell
# Run elevated from the installer
$svc = "BackupAgent"
if (-not [System.Diagnostics.EventLog]::SourceExists($svc)) {
    New-EventLog -LogName Application -Source $svc        # Windows PowerShell 5.1; in PS 7 use [System.Diagnostics.EventLog]::CreateEventSource
}

# Per-service firewall rule (only if the service listens on the LAN, e.g. a sync port)
New-NetFirewallRule -DisplayName "BackupAgent sync" -Direction Inbound -Protocol TCP -LocalPort 22000 `
    -Program "C:\Program Files\Vendor\BackupAgent\BackupAgent.exe" -Service $svc -Profile Private -Action Allow

# Lock the data folder: SYSTEM + Administrators + the virtual account full; Users read-only (or nothing)
$data = "C:\ProgramData\Vendor\BackupAgent"
New-Item -ItemType Directory -Force $data | Out-Null
icacls $data /inheritance:r /grant:r "SYSTEM:(OI)(CI)F" "Administrators:(OI)(CI)F" "NT SERVICE\${svc}:(OI)(CI)M" | Out-Null
```
Remove the rule (`Remove-NetFirewallRule -DisplayName "BackupAgent sync"`) and the source on uninstall. Default to the Private profile only; never open Public networks silently.

## WiX v5 service install (MSI)
Not run — check before use.
```xml
<Wix xmlns="http://wixtoolset.org/schemas/v4/wxs" xmlns:util="http://wixtoolset.org/schemas/v4/wxs/util">
  <Package Name="Backup Agent" Manufacturer="Vendor" Version="1.4.0" UpgradeCode="PUT-GUID-HERE">
    <MajorUpgrade DowngradeErrorMessage="A newer version is already installed." />
    <StandardDirectory Id="ProgramFiles64Folder">
      <Directory Id="INSTALLFOLDER" Name="Vendor\BackupAgent">
        <Component Id="ServiceExe" Guid="*">
          <File Id="AgentExe" Source="publish\BackupAgent.exe" KeyPath="yes" />
          <ServiceInstall Id="Svc" Name="BackupAgent" DisplayName="Backup Agent" Description="Backs up selected folders."
                          Type="ownProcess" Start="auto" ErrorControl="normal" Account="NT SERVICE\BackupAgent" Vital="yes">
            <util:ServiceConfig FirstFailureActionType="restart" SecondFailureActionType="restart"
                                ThirdFailureActionType="restart" RestartServiceDelayInSeconds="30" ResetPeriodInDays="1" />
            <ServiceConfig DelayedAutoStart="yes" OnInstall="yes" OnReinstall="yes" />
          </ServiceInstall>
          <ServiceControl Id="SvcCtl" Name="BackupAgent" Start="install" Stop="both" Remove="uninstall" Wait="yes" />
        </Component>
      </Directory>
    </StandardDirectory>
    <Feature Id="Main"><ComponentRef Id="ServiceExe" /></Feature>
  </Package>
</Wix>
```
Element and attribute names are from WiX v4/v5 as remembered (**unverified**; `ServiceConfig` for delayed start may need the util extension in some versions). `sc.exe failureflag` (recovery on non-crash failures) is not set by these elements; run it in a custom action or in the service's first start.

## Second worked example: the same agent as a Linux systemd and macOS launchd daemon
A different deployment shape: a sync or monitoring agent that must also run on a Linux server or a Mac. The .NET generic host supports systemd directly; launchd only needs a plist.

Not run — check before use.
```csharp
// Program.cs — one host, three service managers
var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddWindowsService(o => o.ServiceName = "BackupAgent");   // no-op off Windows / when not run by SCM
builder.Services.AddSystemd();                                             // NuGet: Microsoft.Extensions.Hosting.Systemd; sd_notify + journald format
builder.Services.AddHostedService<Worker>();
builder.Build().Run();
```
```ini
# /etc/systemd/system/backupagent.service
[Unit]
Description=Backup Agent
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/opt/backupagent/BackupAgent
User=backupagent
Group=backupagent
Restart=on-failure
RestartSec=10
StateDirectory=backupagent           # creates /var/lib/backupagent owned by the user
LogsDirectory=backupagent
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
PrivateTmp=true
ReadWritePaths=/var/lib/backupagent /var/log/backupagent

[Install]
WantedBy=multi-user.target
```
```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin backupagent
sudo systemctl daemon-reload && sudo systemctl enable --now backupagent
journalctl -u backupagent -f
```
```xml
<!-- /Library/LaunchDaemons/com.vendor.backupagent.plist  (root-owned, 644) -->
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.vendor.backupagent</string>
  <key>ProgramArguments</key><array><string>/Library/Application Support/Vendor/BackupAgent/BackupAgent</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>UserName</key><string>_backupagent</string>
  <key>StandardErrorPath</key><string>/Library/Logs/Vendor/backupagent.log</string>
</dict></plist>
```
Load with `sudo launchctl bootstrap system /Library/LaunchDaemons/com.vendor.backupagent.plist`. Modern macOS apps can register daemons from the app bundle with `SMAppService.daemon(plistName:)` (macOS 13+), which shows in Login Items settings and needs user approval (from memory). The `systemd` hardening options (`ProtectSystem`, `NoNewPrivileges`) are the Linux equivalent of the least-privilege rules above. See [[Mac and Linux Versions of Desktop Tools]] and [[Deploying Backends Docker PaaS and VPS]].

## Common AI mistakes on Windows services
1. **Making it a service when a tray app or scheduled task would do.**
2. **Running as `LocalSystem` by default.**
3. **Unquoted `binPath`** in `sc.exe create`, or installing into a user-writable folder.
4. **Blocking in `StartAsync`/constructors**, causing error 1053.
5. **Swallowing exceptions and exiting 0**, so recovery never fires.
6. **Showing UI or message boxes from the service** (Session 0 isolation).
7. **A pipe with the default ACL** or accepting arbitrary paths/commands from clients.
8. **Using `Environment.SpecialFolder.ApplicationData`** in the service (that is the service account's profile, not the user's).
9. **Mapped drive letters** (`Z:\`) in a service; they belong to user sessions. Use UNC paths.
10. **Updating by overwriting the exe while running** instead of stop → swap → start → verify.

---

## Pitfalls
- **Recovery never fires** because the host stopped gracefully. Use `Environment.Exit(1)` on fatal errors and set `failureflag 1`.
- **Event Log source missing** → logging throws or silently drops. Create it in the installer.
- **Working directory is `C:\Windows\System32`** → relative paths break. Use `AppContext.BaseDirectory`.
- **Mapped drives and the user profile** don't exist for the service account. Use UNC paths and `ProgramData`.
- **Single-file publish + native DLLs** extracting into a temp folder the service account can't read. Prefer self-contained folder publish for services.
- **Running as LocalSystem "to be safe"** → the opposite of safe.
- **Too-broad pipe commands** → local privilege escalation. Allow-list.
- **Startup blocking** → error 1053. Keep `StartAsync` fast.
- **Uninstall leaves the service** registered pointing to a deleted exe. Always `sc.exe delete` in uninstall.
- **User profile paths in a service** resolve to the service account profile; use `%ProgramData%` for shared data.
- **Mapped network drives** are invisible to services; use UNC paths and a suitable account.
- **Firewall rules on Public profile** opened silently; default to Private and ask.
- **systemd `Type=notify` without `AddSystemd()`** makes systemd time out the start.

## Checklist
- [ ] A service is actually needed (before login / all users / admin)
- [ ] Worker uses `AddWindowsService`; Event Log source created by installer
- [ ] Quoted binary path under `Program Files`; `ProgramData` ACLs set
- [ ] Virtual account or LocalService; only required privileges
- [ ] Recovery set (`failure` + `failureflag 1`), tested by killing the process and by a fatal exception
- [ ] Pipe ACL: interactive users + admins, network denied; allow-listed commands; size limit
- [ ] Clean install, upgrade and uninstall tested; signed binaries
- [ ] Startup under 30 s; graceful stop within `ShutdownTimeout`
- [ ] Stop completes within the SCM timeout; `ShutdownTimeout` set
- [ ] Power/session events handled if the service cares about sleep or users
- [ ] Event Log source registered; logs ACL'd in `%ProgramData%`
- [ ] 72-hour soak test: memory and handles flat
- [ ] Linux/macOS builds (if any): systemd unit hardened, launchd plist root-owned

## Quick reference
| Task | Command |
|---|---|
| Create | `sc.exe create Name binPath= "\"C:\Program Files\X\x.exe\"" start= delayed-auto` |
| Recovery | `sc.exe failure Name reset= 86400 actions= restart/5000/restart/5000/restart/60000` |
| Recovery on non-zero exit | `sc.exe failureflag Name 1` |
| Virtual account | `sc.exe config Name obj= "NT SERVICE\Name"` |
| Query config / recovery | `sc.exe qc Name` / `sc.exe qfailure Name` |
| Delete | `sc.exe delete Name` |
| .NET hosting | `builder.Services.AddWindowsService(o => o.ServiceName = "Name")` |
| Control from C# | `System.ServiceProcess.ServiceController` (NuGet `System.ServiceProcess.ServiceController`) |

## FAQ
**Do I really need a service?**
Only for work before login, for all users, or needing admin continuously. A per-user tray app or a Task Scheduler task covers most solo-dev tools with far less risk.

**Which account should it run as?**
A virtual account (`NT SERVICE\<Name>`) by default; `LocalService` for simple cases; `LocalSystem` only when hardware or system settings truly need it.

**Why does recovery not restart my crashed service?**
A graceful host stop reports success. Exit with a non-zero code on fatal errors and set `sc.exe failureflag <name> 1`.

**Can a service show a window or notification?**
No: services run in Session 0. Put UI in a per-user tray app that talks to the service over a locked-down pipe.

**What installer should I use?**
WiX MSI (`ServiceInstall`/`ServiceControl`) is the best fit; Inno Setup with `sc.exe` is simpler. Velopack and MSIX are poor fits for services.

**How do I update the service safely?**
Elevated updater: verify the signature, stop the service, wait for exit, swap files, start, health-check over the pipe, roll back on failure ([[Secure Auto-Update and Supply-Chain Safety]]).

**Will antivirus or SmartScreen object?**
An unsigned service installer looks hostile. Sign the MSI and every exe ([[Code Signing and SmartScreen]]).

**What is error 1053?**
The service did not report "running" in time, usually because startup blocks. Keep constructors and `StartAsync` fast; do slow work after the first `await`.
**How do I show notifications from a service?**
You don't: send an event over the pipe to the per-user tray app, which shows the toast in the user's session.

**Can one codebase run as a Windows service, systemd unit and launchd daemon?**
Yes: the .NET generic host with `AddWindowsService()` and `AddSystemd()`, plus a launchd plist on macOS. Keep OS-specific bits (paths, accounts) in small adapters.

**How do I restart my own service from the tray app without making the tray app elevated?**
Grant interactive users start/stop rights on that one service with a service security descriptor (`sc.exe sdset`), or ship a tiny elevated helper that only restarts it. Never run the whole tray app elevated.

---

## Unverified / changes fast
- `New-Service -StartupType AutomaticDelayedStart` availability per PowerShell version.
- MSIX packaged-service capability details; Velopack service support; WiX `util:ServiceConfig` element names in v5/v6.
- `GetImpersonationUserName` behaviour with all client impersonation levels.
- Squatting risk: if another process creates `BackupAgent.v1` first, your service fails to start the pipe. Treat "pipe already exists" as an error and log it (behaviour not tested here).
- `WindowsServiceLifetime` constructor signature in .NET 10; SCM default stop timeout per Windows build.
- WiX v5 `ServiceConfig`/`util:ServiceConfig` attribute names; `SMAppService` approval behaviour.

## Real-world references
- [[Template - .NET Solution Conventions]] — project split (Core, Service, Tray, Contracts).
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — signing and MSI build in CI.
- [[Reference Repos - Windows Desktop Apps]] — service + tray products to study.
- [[Postmortems - Supply Chain and Update Failures]] — why the elevated updater must verify signatures.
- Create Windows Service using BackgroundService: https://learn.microsoft.com/dotnet/core/extensions/windows-service
- WiX Toolset docs: https://wixtoolset.org/docs/
- `sc.exe` reference: https://learn.microsoft.com/windows-server/administration/windows-commands/sc-create

## Sources
- https://learn.microsoft.com/en-us/dotnet/core/extensions/windows-service — Worker + `AddWindowsService`, Event Log provider registration, `Environment.Exit(1)` so recovery runs (from memory of the page; not fetched this session).
- https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/sc-create — `sc.exe create` syntax (not fetched this session).
- https://learn.microsoft.com/en-us/windows/win32/services/service-security-and-access-rights — service accounts and rights (not fetched this session).
- https://learn.microsoft.com/dotnet/core/extensions/windows-service — Worker Service as Windows service (from memory, not re-fetched 2026-12-01).
- https://learn.microsoft.com/dotnet/api/microsoft.extensions.hosting.windowsservices.windowsservicelifetime — lifetime class (from memory).
- https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html — systemd sandboxing options.
- https://wixtoolset.org/docs/schema/wxs/serviceinstall/ — WiX ServiceInstall (from memory).
- https://developer.apple.com/documentation/servicemanagement/smappservice — SMAppService (from memory).

## Related
- [[Tray Utilities and Background Helpers Build Guide]] · [[IPC and Background Workers]] · [[Tray Startup Single Instance and Hotkeys]]
- [[System Monitors and Hardware Tools Build Guide]] · [[Automation Scripts and When to Graduate]] · [[Background Jobs and Queues]]
- [[Packaging and Installers]] · [[Auto-Update Options]] · [[Secure Auto-Update and Supply-Chain Safety]]
- [[Local Data Storage and Encryption]] · [[Observability Logs Metrics Traces and Uptime]] · [[Code Signing and SmartScreen]]
- [[App Types Playbook MOC]]
