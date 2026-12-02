---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, desktop, ipc, security, windows]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Design rules for splitting a Windows desktop app into processes (UI, elevated helper, Windows service, updater, worker or plugin host): when each role is worth it, which IPC fits each pair, the security boundary rule that every elevated verb is a privilege grant to any local process, lifecycle (start on demand, readiness, parent watch, idle exit), a crash supervisor with backoff and degraded mode, and versioning across processes during updates."
use-when: ["a feature needs admin rights but the rest of the app should not", "deciding between an elevated helper, a scheduled task and a Windows service", "a crashing native library or plugin keeps taking down the UI", "designing how the UI, helper, service and updater start, talk, update and shut down", "reviewing an elevated component for privilege-escalation risks"]
stack: [csharp, dotnet, wpf, winui, windows, electron, typescript, python]
level: advanced
---

# Multi-Process Desktop Architecture

> [!summary] TL;DR
> - **Default: one process.** Add a process only for one of three reasons: **privilege** (admin-only work), **isolation** (crash-prone native code, untrusted plugins), or **lifetime** (work that must run when no user is logged in, or while the app updates itself).
> - **Prefer short-lived over long-lived** elevated code: a one-shot `runas` verb per action beats a resident elevated helper, which beats a Windows service. Each step up costs more security review.
> - **The boundary rule:** every verb an elevated helper or service exposes can be called by *any* process running as that user (or any user, for a service) without a UAC prompt. Design verbs so that is harmless: fixed choices, validated values, no paths, commands, DLLs or scripts from the caller.
> - **Lifecycle:** the UI starts helpers on demand, waits for a readiness handshake with a protocol version, and the helper exits when its parent dies or after an idle timeout. A supervisor restarts crashed workers with backoff and shows a **degraded mode** instead of crashing.
> - **Versioning:** every process checks a protocol version at connect time, and the updater stops helpers and services before replacing files.

## Use this note when

- You are about to add a second `.exe` to a project, or a service, or an elevation prompt.
- A crash in a GPU SDK, capture library or plugin brings down the whole app.
- You need to review an elevated component before shipping it.
- **Read instead:** [[IPC and Background Workers]] for the actual named-pipe code, ACLs, HMAC challenge and Job Object P/Invoke; [[Notifications Settings Logging and System Integration]] for UAC helpers and service basics; [[Secure Auto-Update and Supply-Chain Safety]] and [[Auto-Update Options]] for the updater itself; [[Plugin and Extension Architectures]] for out-of-process plugin hosts; [[Observability Design for Desktop Apps]] for logs and correlation across these processes.

## The problem

Single-process apps hit three walls:

1. **Privilege.** Changing power plans, writing to `HKLM`, installing a driver or a scheduled task needs admin rights. Running the whole WPF app elevated means every bug in the UI, every plugin and every file dialog runs as admin, drag and drop from Explorer stops working (UIPI blocks it between integrity levels), and the app can't start silently with Windows.
2. **Isolation.** A native crash (access violation in a vendor SDK, a capture hook, a plugin) can't be caught by .NET and kills the process.
3. **Lifetime.** Work that must survive the UI closing, run before login, or replace the app's own files can't live inside the app.

The answer is more processes, but each new process adds an attack surface, a protocol to version, a lifecycle to manage and a place for logs to go missing.

## When not to split

- **Elevation needed rarely** (once at install, or once per settings change): do it in the installer or as a one-shot verb, not a resident helper.
- **"For performance."** Threads, channels and `Task.Run` are cheaper than processes ([[Concurrency Models - .NET, TypeScript, Python and Luau]]).
- **To hide code from users.** A separate process is not protection against a user who owns the machine.
- **Anti-cheat contexts.** Extra resident processes that open game process handles look suspicious. Keep game-facing work read-only and in-process where possible ([[Overlays, FPS Counters and Anti-Cheat Safety]], [[Anti-Cheat Compatibility Checklist]]).

## Process roles

| Role | Runs as | Lifetime | Typical jobs | Started by |
|---|---|---|---|---|
| **UI process** | User, medium integrity | While the user wants it (tray apps: from login) | Windows, tray, settings, orchestration | User, Startup entry |
| **One-shot elevated verb** | User's admin token, high integrity | One action, seconds | Set a power plan, write one `HKLM` value, register a task | UI via `runas` (one UAC prompt per action) |
| **Resident elevated helper** | User's admin token, high integrity | Session, with idle exit | Frequent admin actions without repeated prompts | UI via `runas` once per session |
| **Windows service** | `LocalSystem`, `LocalService` or a virtual account; session 0 | Machine boot to shutdown | Work without a logged-in user; per-machine drivers or hardware access | Service Control Manager |
| **Updater** | User (per-user installs) or admin (per-machine) | Minutes | Download, verify, replace files, restart the app | UI, or a scheduled task |
| **Worker / sandbox** | User, optionally restricted token or lower integrity | As long as the job | Crash-prone native SDKs, untrusted plugins, heavy decoding | UI, attached to a kill-on-close Job Object |
| **Overlay / companion window** | User | While a game runs | A separate topmost window process so the main UI can stay closed | UI |

## IPC per pair

| Pair | Best fit | Why | Avoid |
|---|---|---|---|
| UI → one-shot verb | **Command-line arguments + exit code** | No listener, nothing to attack between runs | Passing secrets on the command line (other same-user processes can read it) |
| UI ↔ resident helper | **Named pipe** with an explicit ACL + authenticated handshake | Works across integrity levels; message framing is simple | `CurrentUserOnly` (fails across elevation); TCP on localhost |
| UI ↔ service | **Named pipe** with an ACL for interactive users, or a narrow gRPC-over-named-pipe API | Service can't show UI; pipes are local only | Shared files as a message bus |
| UI ↔ worker (non-elevated child) | **Anonymous pipes** or stdin/stdout JSON-RPC (StreamJsonRpc) | Handles are inherited; nobody else can connect | Named pipes with guessable names |
| UI ↔ overlay (frames, big data) | **Memory-mapped file** + a pipe or event for signalling | Zero-copy for bitmaps | Serializing frames as JSON |
| Second UI instance → first | Named pipe in the user's session (single-instance hand-off) | Already needed for deep links | Window messages for structured data |
| Updater → UI | Exit code, then restart with arguments | Updater outlives the UI | A long-lived channel |

Wire formats, framing, ACL code and the HMAC challenge are in [[IPC and Background Workers]]. This note is about choosing and governing them.

## Security boundaries

The core rule: **a higher-privilege process must treat everything from a lower-privilege process as hostile input**, because malware running as the same user can connect to the same pipe or start the same helper.

| Rule | Why | How |
|---|---|---|
| Verbs, not commands | A generic "run this" verb is a UAC bypass for every process of that user | `SetPowerPlan(PowerPlan.HighPerformance)` with an enum, never `Run(string path)` |
| Validate every value in the elevated process | The UI's validation doesn't count | Re-parse GUIDs, clamp numbers, look up IDs in your own list |
| No paths from the caller | Path arguments enable file overwrite and DLL planting | The helper computes paths itself from known folders |
| Binaries in an admin-only folder if anything elevates without a prompt | A per-user install folder (`%LOCALAPPDATA%`) is writable by the user and by malware | Services and scheduled-task helpers need a per-machine install under `Program Files` |
| Don't load DLLs or plugins in elevated processes | A writable plugin folder becomes code execution as admin | Plugins only in the UI or a sandboxed worker |
| ACL the pipe explicitly | Default pipe ACLs may let other users or low-integrity processes connect | Allow the interactive user's SID and the service account only; deny network logons |
| Authenticate the connection | Any same-user process can open an ACL'd pipe | Handshake with a per-session secret delivered through a channel the attacker can't read, then verify the client PID's image path (best effort, racy) |
| Don't trust user-writable state | Cache, settings and log files in `%LOCALAPPDATA%` can be edited by malware | The helper reads only its own admin-written config |
| Small and boring | Every line in an elevated process is attack surface | Keep it a separate tiny exe with few dependencies and no UI framework |

For any app that holds secrets (2FA seeds, encryption keys, saved credentials), decrypted data never crosses into an elevated or service process; see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

## Lifecycle

| Phase | Design |
|---|---|
| **Start** | On demand, on first use of a feature, not at UI start-up (keeps start fast and the attack window short) |
| **Readiness** | The child connects back (or answers a `Hello`) with its protocol version and capabilities; the UI waits with a timeout (for example 5 s) and treats a timeout as a failed start |
| **Parent watch** | The child receives the parent's PID **and start time**, opens the parent process and exits when it exits. Checking the start time avoids PID reuse |
| **Kill on close** | Non-elevated children go into a Job Object with `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`, so they die even if the UI is killed in Task Manager |
| **Idle exit** | Resident helpers exit after N seconds without requests (for example 120 s) |
| **Graceful stop** | The UI sends `Shutdown`, waits (for example 3 s), then kills. Services handle `StopAsync` within the SCM timeout |
| **Restart** | A supervisor restarts crashed workers with exponential backoff and stops trying after K crashes in a window (circuit open) |
| **Update** | The updater asks running helpers to stop, stops the service (per-machine installs only), replaces files, restarts in the right order |

## Crash isolation and degraded mode

When a worker or helper fails, the UI should **lose a feature, not crash**:

| Failure | User sees | App does |
|---|---|---|
| Capture/vendor SDK worker crashes once | Nothing, or a brief "Reconnecting to screen capture…" | Restart after 1 s |
| Crashes 3 times in 5 minutes | "Screen capture is unavailable. Restart the app or send a diagnostics bundle." | Circuit open; feature greyed out; event logged with crash count |
| Elevated helper refused (user clicked No) | "Needs admin rights for this change" with a retry button | No retry loop; remember the refusal for this session |
| Service not installed or stopped | Feature marked "requires the background service" with a repair link | Don't start it from the UI (that needs admin anyway) |
| Protocol version mismatch | "Update in progress, restart the app" | Refuse to talk; log both versions |

## Before and after

**Before:** the whole WPF app has `requireAdministrator` in its manifest. It can't start silently at login (UAC prompt every boot), drag-and-drop from Explorer fails, plugins run as admin, and a crash in the screen-capture library kills the tray icon.

**After:**
- `MyApp.exe`: medium integrity UI and tray, `asInvoker` manifest.
- `MyApp.Elevated.exe`: tiny, `requireAdministrator`, five enum-based verbs, exits after each action.
- `MyApp.CaptureWorker.exe`: hosts the capture library / vendor SDK, supervised, in a kill-on-close job.
- Velopack's updater handles updates; nothing else is resident.

## Code

### Solution layout

Not run — check before use.
```text
src/
  MyApp.Contracts/        // DTOs, verb enums, protocol version; referenced by every exe; no dependencies
  MyApp.Core/             // domain, no Windows APIs
  MyApp.App/              // WPF UI, tray, supervisor        (asInvoker)
  MyApp.Elevated/         // one-shot verbs                   (requireAdministrator, no UI framework)
  MyApp.CaptureWorker/    // capture library / vendor SDK host (asInvoker, console subsystem, hidden)
  MyApp.Service/          // optional; per-machine installs only
```

Separate small executables are easier to manifest, sign and audit than one exe with `--role` switches, and antivirus engines are less suspicious of a tiny signed helper than of the main app relaunching itself elevated (**unverified** as a general rule; see [[Antivirus False Positives]]).

### Contracts with a protocol version

Not run — check before use.
```csharp
namespace MyApp.Contracts;

public static class Protocol
{
    public const int Version = 3;            // bump on any breaking change to messages
    public const int MinSupported = 3;
}

public sealed record Hello(int ProtocolVersion, string AppVersion, int ProcessId, string Role);

public enum ElevatedVerb { SetPowerPlan = 1, SetGpuScheduling = 2, RegisterStartupTask = 3 }

public enum PowerPlan { Balanced = 1, HighPerformance = 2, Ultimate = 3 }   // fixed choices, no GUIDs from the caller

public sealed record VerbRequest(ElevatedVerb Verb, int Value, string TraceParent);
public sealed record VerbResult(bool Ok, string? ErrorCode);
```

### Supervisor with backoff and a circuit

Not run — check before use.
```csharp
public enum WorkerState { Stopped, Starting, Running, Restarting, Disabled }

public sealed class ProcessSupervisor(
    string exePath, Func<ProcessStartInfo, ProcessStartInfo> configure,
    TimeProvider time, ILogger<ProcessSupervisor> log) : IAsyncDisposable
{
    private readonly Queue<DateTimeOffset> _recentCrashes = new();
    private readonly CancellationTokenSource _stop = new();
    private Process? _process;

    public WorkerState State { get; private set; } = WorkerState.Stopped;
    public event Action<WorkerState>? StateChanged;

    private static readonly TimeSpan CrashWindow = TimeSpan.FromMinutes(5);
    private const int MaxCrashesInWindow = 3;

    public Task StartAsync() => RunLoopAsync(_stop.Token);

    private async Task RunLoopAsync(CancellationToken ct)
    {
        var delay = TimeSpan.FromSeconds(1);
        while (!ct.IsCancellationRequested)
        {
            SetState(WorkerState.Starting);
            var psi = configure(new ProcessStartInfo(exePath) { UseShellExecute = false, CreateNoWindow = true });
            psi.ArgumentList.Add("--parent-pid");   psi.ArgumentList.Add(Environment.ProcessId.ToString());
            psi.ArgumentList.Add("--parent-start"); psi.ArgumentList.Add(Process.GetCurrentProcess().StartTime.ToUniversalTime().Ticks.ToString());

            _process = Process.Start(psi) ?? throw new InvalidOperationException("Worker failed to start");
            JobObject.AssignKillOnClose(_process);   // P/Invoke sketch in "IPC and Background Workers"
            SetState(WorkerState.Running);

            await _process.WaitForExitAsync(CancellationToken.None);
            if (ct.IsCancellationRequested) break;

            var code = _process.ExitCode;
            log.LogWarning("Worker {Exe} exited with {ExitCode}", Path.GetFileName(exePath), code);

            if (code == 0) { SetState(WorkerState.Stopped); break; }   // clean exit (idle timeout)

            var now = time.GetUtcNow();
            _recentCrashes.Enqueue(now);
            while (_recentCrashes.Count > 0 && now - _recentCrashes.Peek() > CrashWindow) _recentCrashes.Dequeue();

            if (_recentCrashes.Count >= MaxCrashesInWindow)
            {
                log.LogError("Worker {Exe} disabled after {Count} crashes in {Window}", Path.GetFileName(exePath), _recentCrashes.Count, CrashWindow);
                SetState(WorkerState.Disabled);                       // UI shows degraded mode
                break;
            }

            SetState(WorkerState.Restarting);
            await Task.Delay(delay, time, ct);
            delay = TimeSpan.FromSeconds(Math.Min(delay.TotalSeconds * 2, 30));
        }
    }

    private void SetState(WorkerState s) { State = s; StateChanged?.Invoke(s); }

    public async ValueTask DisposeAsync()
    {
        _stop.Cancel();
        if (_process is { HasExited: false })
        {
            // Ask nicely over the pipe first (not shown), then:
            try { _process.Kill(entireProcessTree: true); } catch (InvalidOperationException) { }
            await _process.WaitForExitAsync();
        }
        _process?.Dispose();
    }
}
```

Marshal `StateChanged` to the UI thread in the view model; the supervisor itself is UI-agnostic.

### Child side: parent watch and idle exit

Not run — check before use.
```csharp
// MyApp.CaptureWorker/Program.cs
var parentPid = int.Parse(GetArg(args, "--parent-pid"));
var parentStartTicks = long.Parse(GetArg(args, "--parent-start"));

using var shutdown = new CancellationTokenSource();

// 1. Exit when the parent exits. Check start time so a reused PID doesn't fool us.
try
{
    var parent = Process.GetProcessById(parentPid);
    if (parent.StartTime.ToUniversalTime().Ticks != parentStartTicks) return 3;   // not our parent
    _ = parent.WaitForExitAsync().ContinueWith(_ => shutdown.Cancel());
}
catch (ArgumentException) { return 3; }                                           // parent already gone

// 2. Exit after 120 s without requests.
var idle = new IdleTimer(TimeSpan.FromSeconds(120), shutdown);

await using var server = new WorkerPipeServer(onRequest: idle.Touch);             // anonymous or ACL'd pipe
try
{
    await server.RunAsync(shutdown.Token);
    return 0;                                                                     // clean exit, supervisor won't restart
}
catch (OperationCanceledException) { return 0; }

static string GetArg(string[] a, string name) =>
    a.SkipWhile(x => x != name).Skip(1).FirstOrDefault() ?? throw new ArgumentException($"Missing {name}");

sealed class IdleTimer
{
    private readonly TimeSpan _timeout;
    private long _lastTicks = Environment.TickCount64;

    public IdleTimer(TimeSpan timeout, CancellationTokenSource cts)
    {
        _timeout = timeout;
        _ = Task.Run(async () =>
        {
            using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
            while (await timer.WaitForNextTickAsync(cts.Token))
                if (Environment.TickCount64 - Interlocked.Read(ref _lastTicks) > _timeout.TotalMilliseconds)
                    cts.Cancel();
        });
    }

    public void Touch() => Interlocked.Exchange(ref _lastTicks, Environment.TickCount64);
}
```

For an **elevated** child, opening the parent works the same way (a high-integrity process can open a medium-integrity one for `SYNCHRONIZE`). The reverse (UI putting an elevated child into its Job Object) may fail for access reasons (**unverified**), which is another reason to keep elevated work one-shot.

### Elevated verb handler: whitelist and re-validate

Not run — check before use.
```csharp
// MyApp.Elevated/Program.cs — one verb per run, exit code is the result
static int Main(string[] args)
{
    if (args.Length != 2 || !Enum.TryParse<ElevatedVerb>(args[0], out var verb) || !int.TryParse(args[1], out var value))
        return 2;   // BadArgs

    return verb switch
    {
        ElevatedVerb.SetPowerPlan when Enum.IsDefined((PowerPlan)value) => PowerPlans.Apply((PowerPlan)value),
        ElevatedVerb.SetGpuScheduling when value is 0 or 1             => GpuScheduling.Set(value == 1),
        _ => 2
    };
}
// PowerPlans.Apply maps the enum to a GUID held *here*, never one supplied by the caller.
```

### Optional Windows service host

Not run — check before use.
```csharp
// MyApp.Service/Program.cs — needs Microsoft.Extensions.Hosting.WindowsServices
var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddWindowsService(o => o.ServiceName = "MyAppService");
builder.Services.AddHostedService<ServicePipeServer>();   // ACL: interactive users + SYSTEM; verbs as above
builder.Build().Run();
```

Install and configure recovery from the per-machine installer, for example `sc.exe failure MyAppService reset= 86400 actions= restart/5000/restart/30000//` (restart after 5 s, then 30 s, then stop; reset counters daily).

## Decision guide

| Need | Choose |
|---|---|
| Admin action a few times per session | One-shot elevated verb (UAC prompt each time) |
| Admin action many times per session, user present | Resident elevated helper with idle exit, one UAC prompt per session |
| Admin action at login without a prompt | Scheduled task "Run with highest privileges" pointing at an exe in `Program Files`, per-machine install only |
| Work with no user logged in, or shared by all users | Windows service, per-machine install |
| Crash-prone native code | Non-elevated worker in a kill-on-close job, supervised |
| Untrusted plugins | Out-of-process plugin host, restricted token if you can ([[Plugin and Extension Architectures]]) |
| Updating the app | The update framework's own updater ([[Auto-Update Options]]) |
| Showing an overlay while the main window is closed | Separate overlay process, or keep it in the tray process if it is light |
| None of the above | One process |

## Checklist

- [ ] Each extra process has a written reason: privilege, isolation or lifetime.
- [ ] UI manifest is `asInvoker`; only the elevated exe has `requireAdministrator`.
- [ ] Elevated verbs take enums or validated numbers, never paths, commands or code.
- [ ] Anything that elevates without a prompt lives under `Program Files` (per-machine install).
- [ ] Elevated and service processes load no plugins and read no user-writable config.
- [ ] Pipes have explicit ACLs and an authenticated handshake with a protocol version.
- [ ] Children watch the parent (PID + start time) and exit when it dies; non-elevated children are in a kill-on-close job.
- [ ] Resident helpers exit when idle.
- [ ] Supervisor restarts with backoff and opens a circuit; the UI shows degraded mode.
- [ ] Updater stops helpers and services before replacing files; versions checked on reconnect.
- [ ] Every process logs with its role and a shared session ID ([[Observability Design for Desktop Apps]]).
- [ ] A security review of the elevated exe is done before each release that changes it ([[Security Code Review Checklist - Apps That Hold Secrets]] has a reusable format).

## Worked example

### Example desktop notes app: the web-clipper's native messaging host as its own process

The screen-capture before/after above covers privilege and crash isolation. A desktop notes app with a web-clipper browser extension adds the third reason, **lifetime and trust**: the extension needs a desktop process to talk to, and the **browser** decides when that process starts.

**Before (prototype).** The extension talked to the main app over `http://localhost:9123` with no authentication. Any web page could probe the port, any local process could read the user's notes, and if the app wasn't running clips were silently lost.

**Process roles after the redesign.**

| Process | Started by | Integrity | Lifetime | Holds user data? |
|---|---|---|---|---|
| `Notes.App.exe` (UI, tray, note library) | User / login | Medium | Long | Yes |
| `Notes.NativeHost.exe` (native messaging host) | The browser, per extension connection | Medium | As long as the extension port is open | **No** |
| Browser extension | The browser | Sandboxed | Browser's choice | Only what it's given, per request |

The native host is deliberately **dumb**: it translates the browser's stdin/stdout framing to a named-pipe request to the app, and back. It holds no notes and keeps no cache, so compromising it gives an attacker nothing the pipe doesn't already guard.

**The boundary rules applied.**
- The browser launches the host only for extension IDs listed in the host manifest's `allowed_origins`; the host still re-checks the origin argument the browser passes it.
- The app's pipe has an ACL for the **current user only** and checks the connecting client's executable path against the installed host (`GetNamedPipeClientProcessId` → image path), so a random local process can't pretend to be the host. This raises the bar; it doesn't stop malware already running as the user, which is out of scope for a desktop app's threat model ([[Security Mistakes, Incidents and Threat Model]]).
- Verbs are fixed and narrow: `ClipPage(origin, title, selection)`, `FindClipsForOrigin(origin)`. There is no "export", "list all" or "read note by title" verb. `FindClipsForOrigin` returns titles only, and only for notes clipped from that same origin.
- Clips land in an Inbox notebook for the user to review; the host can't edit or delete existing notes, so a hostile page can at worst add junk to the Inbox.

**Host side: framing and relay.**

Not run — check before use.
```csharp
// Notes.NativeHost — Program.cs. Chrome/Edge native messaging: 4-byte little-endian length + UTF-8 JSON on stdin/stdout.
using System.Buffers.Binary;
using System.IO.Pipes;
using System.Text.Json;

const int MaxFromBrowser = 1 * 1024 * 1024;     // our own cap; the browser allows more (limit **unverified**)
const int MaxToBrowser = 1 * 1024 * 1024;       // browsers reject host messages over 1 MB

var origin = args.FirstOrDefault() ?? "";        // chrome-extension://<id>/ passed by the browser
if (!AllowedOrigins.Contains(origin)) return 2;

using var stdin = Console.OpenStandardInput();
using var stdout = Console.OpenStandardOutput();
await using var pipe = new NamedPipeClientStream(".", PipeNames.ForCurrentUser(), PipeDirection.InOut, PipeOptions.Asynchronous);
await pipe.ConnectAsync(TimeSpan.FromSeconds(2));
await Handshake.SendAsync(pipe, protocolVersion: 3);          // app refuses unknown versions

var header = new byte[4];
while (await ReadExactAsync(stdin, header))
{
    var len = BinaryPrimitives.ReadInt32LittleEndian(header);
    if (len <= 0 || len > MaxFromBrowser) return 3;            // malformed: exit, the browser reconnects
    var body = new byte[len];
    if (!await ReadExactAsync(stdin, body)) return 4;

    var request = JsonSerializer.Deserialize(body, HostJson.Default.BrowserRequest);
    if (request is null || !Verbs.IsKnown(request.Verb)) { await WriteAsync(stdout, Errors.UnknownVerb); continue; }

    var reply = await PipeRpc.CallAsync(pipe, request with { Origin = origin });   // origin from args, not the message
    var bytes = JsonSerializer.SerializeToUtf8Bytes(reply, HostJson.Default.HostReply);
    if (bytes.Length > MaxToBrowser) bytes = JsonSerializer.SerializeToUtf8Bytes(Errors.ReplyTooLarge, HostJson.Default.HostReply);
    await WriteAsync(stdout, bytes);
}
return 0;   // stdin closed = the extension disconnected = we exit

static async Task<bool> ReadExactAsync(Stream s, byte[] buffer)
{
    var read = 0;
    while (read < buffer.Length)
    {
        var n = await s.ReadAsync(buffer.AsMemory(read));
        if (n == 0) return false;
        read += n;
    }
    return true;
}

static async Task WriteAsync(Stream s, byte[] body)
{
    var header = new byte[4];
    BinaryPrimitives.WriteInt32LittleEndian(header, body.Length);
    await s.WriteAsync(header);
    await s.WriteAsync(body);
    await s.FlushAsync();
}
```

Key choices visible in the code: the **origin comes from the browser's launch argument, not the message**, so a compromised extension page can't claim to be another origin; the host **exits when stdin closes**, matching the lifecycle rule; **protocol version** is checked at connect; JSON uses a **source-generated context** (`HostJson`) so the host can be trimmed or AOT-compiled for fast start.

**App side** (not shown): a pipe server per connection, verb whitelist, `ClipPage` size and content validation, and an audit log entry with origin and note ID but never the clipped text ([[Observability Design for Desktop Apps]]). Registration of the host manifest (per-user `HKCU\Software\Google\Chrome\NativeMessagingHosts\…` and the Edge equivalent) belongs to the installer ([[Packaging and Installers]]). For the browser side see [[Browser Extensions Build Guide]]; for mature open-source native hosts study keepassxc-browser and Bitwarden's desktop native messaging ([[Reference Repos - Security and Password Apps]]).

### Roblox game: the platform already made the split

A Roblox experience is multi-process by design: the **server** (trusted, authoritative) and each **client** (untrusted). The same rules apply: verbs (remotes) are narrow and validated, the trusted side holds the state, and every message carries only what the other side is allowed to know ([[Client-Server Architecture and Remote Security]]).

## Electron: the same rules, built in

An Electron app is always multi-process: one **main** process (Node, full OS access), one **renderer** per window (web content), and a **preload** script that bridges them. The renderer is the lower-privilege side and must be treated exactly like the "medium integrity UI talking to an elevated helper" case: it may be running content from the web, so every IPC verb the main process exposes is reachable by any script that gets into the page.

| Setting | Value | Why |
|---|---|---|
| `contextIsolation` | `true` (default since Electron 12) | Page scripts cannot reach the preload's Node-capable world |
| `nodeIntegration` | `false` (default) | No `require("fs")` in the renderer |
| `sandbox` | `true` (default for renderers since Electron 20) | OS sandbox for the renderer process |
| IPC surface | A few named verbs via `contextBridge`, never `ipcRenderer` itself | Same "verbs, not commands" rule as elevated helpers |

Not run — check before use. (Electron 30+ API names from memory.)
```ts
// src/shared/ipc.ts — the IPC contract, shared by main and preload. Verbs only, typed arguments.
export type IpcContract = {
  "notes:list": { args: [folderId: string]; result: { id: string; title: string }[] };
  "notes:save": { args: [noteId: string, body: string]; result: { ok: true } | { ok: false; code: string } };
  "app:version": { args: []; result: string };
};
export type Verb = keyof IpcContract;
export const VERBS: readonly Verb[] = ["notes:list", "notes:save", "app:version"];
```

Not run — check before use.
```ts
// src/preload.ts — expose named functions, never the raw ipcRenderer
import { contextBridge, ipcRenderer } from "electron";
import type { IpcContract, Verb } from "./shared/ipc";

function call<V extends Verb>(verb: V, ...args: IpcContract[V]["args"]): Promise<IpcContract[V]["result"]> {
  return ipcRenderer.invoke(verb, ...args);
}

contextBridge.exposeInMainWorld("api", {
  listNotes: (folderId: string) => call("notes:list", folderId),
  saveNote: (noteId: string, body: string) => call("notes:save", noteId, body),
  appVersion: () => call("app:version"),
});
```

Not run — check before use.
```ts
// src/main/ipc.ts — the main process validates EVERY argument; the renderer's checks do not count
import { ipcMain, type IpcMainInvokeEvent } from "electron";
import { z } from "zod";

const Id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const Body = z.string().max(1_000_000);

function trustedSender(e: IpcMainInvokeEvent): boolean {
  // Only our own bundled pages may call privileged verbs (not remote URLs loaded in a webview)
  const url = e.senderFrame?.url ?? "";
  return url.startsWith("app://") || url.startsWith("file://");
}

export function registerIpc(notes: NotesService) {
  ipcMain.handle("notes:list", async (e, folderId: unknown) => {
    if (!trustedSender(e)) throw new Error("forbidden");
    return notes.list(Id.parse(folderId));
  });
  ipcMain.handle("notes:save", async (e, noteId: unknown, body: unknown) => {
    if (!trustedSender(e)) throw new Error("forbidden");
    const r = await notes.save(Id.parse(noteId), Body.parse(body));
    return r.ok ? { ok: true } : { ok: false, code: r.code };
  });
  ipcMain.handle("app:version", () => process.env.APP_VERSION ?? "dev");
}
```

There is no `fs:readFile(path)` or `shell:run(command)` verb, for the same reason an elevated helper has no "execute" verb: one XSS in the renderer would turn it into full file system or code-execution access ([[Template - Electron App]], [[Web Security - OWASP Top 10 2025, CSP and Headers]]). Tauri follows the same model with a Rust core and **capabilities** files that allow-list which commands each window may call ([[Template - Tauri 2 Desktop App]]).

## A worker supervisor in TypeScript and Python

The C# supervisor earlier in this note restarts crashed workers with backoff and opens a circuit after repeated crashes. The same shape for Node and Python, with a **readiness handshake** over stdout JSON lines:

Not run — check before use.
```ts
// main/supervisor.ts — Node: spawn a worker, wait for {"type":"ready","protocol":N}, restart with backoff
import { spawn, type ChildProcess } from "node:child_process";
import readline from "node:readline";

const PROTOCOL = 3;

export class Supervisor {
  private child: ChildProcess | null = null;
  private crashes: number[] = [];
  state: "stopped" | "starting" | "ready" | "degraded" = "stopped";

  constructor(private readonly cmd: string, private readonly args: string[], private readonly log: (m: string) => void) {}

  async start(): Promise<void> {
    this.state = "starting";
    const child = spawn(this.cmd, [...this.args, `--parent-pid=${process.pid}`], { stdio: ["pipe", "pipe", "inherit"] });
    this.child = child;
    const lines = readline.createInterface({ input: child.stdout! });

    const ready = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("worker did not become ready in 5 s")), 5_000);
      lines.on("line", (line) => {
        let msg: { type?: string; protocol?: number };
        try { msg = JSON.parse(line); } catch { return; }
        if (msg.type === "ready") {
          clearTimeout(timer);
          if (msg.protocol !== PROTOCOL) reject(new Error(`protocol ${msg.protocol} != ${PROTOCOL}`));
          else resolve();
        }
      });
    });

    child.once("exit", (code, signal) => this.onExit(code, signal));
    try {
      await ready;
      this.state = "ready";
    } catch (e) {
      this.log(`worker start failed: ${(e as Error).message}`);
      child.kill();
    }
  }

  private onExit(code: number | null, signal: NodeJS.Signals | null) {
    if (this.state === "stopped") return;                     // we asked it to stop
    const now = Date.now();
    this.crashes = [...this.crashes.filter((t) => now - t < 5 * 60_000), now];
    this.log(`worker exited code=${code} signal=${signal} crashes(5m)=${this.crashes.length}`);
    if (this.crashes.length >= 3) {                           // circuit open: degrade, don't loop
      this.state = "degraded";
      return;
    }
    const delay = Math.min(30_000, 1_000 * 2 ** (this.crashes.length - 1));
    setTimeout(() => void this.start(), delay);
  }

  async stop(): Promise<void> {
    this.state = "stopped";
    const c = this.child;
    if (!c || c.exitCode !== null) return;
    c.stdin?.end();                                           // worker exits when stdin closes
    await new Promise<void>((resolve) => {
      const t = setTimeout(() => { c.kill(); resolve(); }, 3_000);
      c.once("exit", () => { clearTimeout(t); resolve(); });
    });
  }
}
```

Not run — check before use.
```python
# worker.py — the child side (Python): announce readiness, exit when the parent or stdin goes away
import json
import os
import sys
import threading
import time

PROTOCOL = 3

def watch_parent(parent_pid: int) -> None:
    while True:
        time.sleep(2)
        try:
            os.kill(parent_pid, 0)          # POSIX: signal 0 checks existence. On Windows os.kill(pid, 0)
        except OSError:                     # behaves differently; use psutil.pid_exists or a handle wait there
            os._exit(0)

def main() -> None:
    parent = next((int(a.split("=", 1)[1]) for a in sys.argv if a.startswith("--parent-pid=")), None)
    if parent:
        threading.Thread(target=watch_parent, args=(parent,), daemon=True).start()
    print(json.dumps({"type": "ready", "protocol": PROTOCOL}), flush=True)
    for line in sys.stdin:                  # requests as JSON lines; loop ends when stdin closes
        request = json.loads(line)
        result = {"id": request.get("id"), "ok": True}      # do the risky native work here
        print(json.dumps(result), flush=True)

if __name__ == "__main__":
    main()
```

Exiting when stdin closes is the most portable "parent died" signal; the PID watch is a backstop. On Windows, prefer the Job Object approach from earlier in this note for anything the C# host starts.

## Worked example: a Discord bot that outgrew one process

**Before.** A community bot ran as one Node process: gateway connection, slash commands, an image-generation feature (CPU-heavy, sometimes crashing on bad input in a native library) and a small web dashboard. One malformed image crashed the process, which dropped the gateway connection for every server; the dashboard went down with it.

**After, by the same three reasons (privilege, isolation, lifetime):**

| Process | Why separate | Talks to | Restarted by |
|---|---|---|---|
| `bot` (gateway + commands) | Core service; must stay up | DB, Redis queue | Host process manager (systemd, Docker restart policy, PaaS) |
| `render-worker` (image generation) | **Isolation**: native crashes must not drop the gateway; CPU-heavy | Pulls jobs from the queue, writes results to storage | Supervisor with backoff; circuit opens after repeated crashes |
| `dashboard` (web) | **Lifetime and exposure**: deployed and scaled separately; internet-facing | DB (read mostly), queue for actions | Host |
| Shards (only past the shard threshold) | Discord requires sharding for large bots | Shard manager IPC | Shard manager |

Rules carried over from the desktop design: the dashboard can only **enqueue verbs** (`"reroll-image"`, `"update-settings"`), never call bot internals; every job and message has a `protocol`/`v` field; a degraded mode tells users "Image generation is temporarily unavailable" instead of the bot going silent; and all three processes log with a shared run/trace ID ([[Discord Bot Architecture and Scaling]], [[Background Jobs and Queues]], [[Observability Design for Desktop Apps]]).

## What great looks like

- [ ] Every extra process is justified by privilege, isolation or lifetime, written in an ADR.
- [ ] Every verb a higher-privilege process exposes is listed, takes validated values only (no paths, commands, scripts or URLs from the caller), and is safe if malware calls it.
- [ ] Children announce readiness with a protocol version, exit when the parent or channel goes away, and are restarted with backoff and a circuit.
- [ ] The user sees a degraded feature, never a crash, when a helper or worker fails.
- [ ] The updater stops, replaces and restarts every process in order; version skew fails loudly.
- [ ] Every process logs with its role and a shared run ID.

## Telling an AI agent to respect process boundaries

```markdown
## Process boundaries (main/renderer/preload, UI/helper/worker, bot/worker/dashboard)
- Never add a generic IPC verb (readFile(path), exec(cmd), eval, fetch(url) for the renderer). Add one named verb
  per action with validated, typed arguments, in shared/ipc.* and in the handler.
- Validate every IPC/remote/queue argument in the receiving (more privileged) process with a schema.
- Do not enable nodeIntegration, disable contextIsolation/sandbox, or expose ipcRenderer to the page.
- Do not run the whole app elevated. Admin-only work goes into a one-shot verb or the existing helper.
- New child process: readiness handshake with protocol version, parent/stdin watch, supervisor with backoff.
- Secrets never go on a command line or into a lower-privilege process.
```

### Common AI mistakes with multi-process apps

| Mistake | Risk | Fix |
|---|---|---|
| `contextBridge.exposeInMainWorld("ipc", ipcRenderer)` | Any page script can call every channel | Expose named functions only |
| `ipcMain.handle("read-file", (_, p) => fs.readFile(p))` | XSS becomes arbitrary file read | Specific verbs, no paths from the renderer |
| Restarts a crashing worker in a tight loop | CPU burn, log flood | Backoff + circuit + degraded mode |
| Spawns a child without a readiness check | Requests sent before it listens are lost | Handshake with timeout |
| Passes an API token as a command-line argument | Readable by other processes of the user | Environment of the child, inherited pipe, or the authenticated channel |
| Puts the internet-facing dashboard in the bot process | A dashboard bug or load spike takes the bot down | Separate process, queue between them |

## Pitfalls

- **Running the whole app elevated** "because one feature needs it." Fix: split out a one-shot verb.
- **A generic elevated "execute" or "write file" verb.** It is a UAC bypass for any malware on the machine. Fix: specific verbs with fixed choices.
- **Auto-elevating a helper from a user-writable folder** (scheduled task pointing into `%LOCALAPPDATA%`). Malware replaces the exe and gets admin at next login. Fix: per-machine install, or prompt every time.
- **Secrets on the command line.** Other processes of the same user can read command lines. Fix: deliver secrets through an inherited handle or the authenticated pipe.
- **Orphaned workers** after the UI is killed. Fix: Job Object plus parent watch.
- **Restart loops** that spin a crashing worker 100 times a minute and fill the log. Fix: backoff and a circuit.
- **Version skew during updates**: new UI talks to an old resident helper. Fix: protocol version in the handshake; refuse and restart the helper.
- **Services that try to show UI.** Session 0 has no desktop for the user. Fix: the service notifies the UI process, which shows the toast.
- **Losing logs from child processes.** Fix: each process writes its own log file with its role in the name, and the diagnostics bundle collects all of them.
- **Electron renderer with Node access or a raw `ipcRenderer` exposed.** Fix: defaults on (`contextIsolation`, `sandbox`, no `nodeIntegration`), named verbs through `contextBridge`.
- **Trusting `event.senderFrame` URLs from remote content.** Fix: privileged verbs only for your bundled pages; remote content in a separate, unprivileged window or `<webview>`.

## FAQ

**Can I just mark the whole app `requireAdministrator`?**
You can, but it costs a UAC prompt every start, breaks silent start at login, blocks drag-and-drop from Explorer, and runs everything (including plugins) as admin. Use one-shot elevated verbs instead.

**Elevated helper, scheduled task or Windows service?**
One-shot `runas` helper for occasional admin actions; a scheduled task with highest privileges only when something must run elevated at login without a prompt; a service only for work that must run with no user logged in. Each step needs more review.

**Which IPC should two of my processes use?**
Named pipes with a current-user ACL for UI ↔ helper or worker on Windows, plus length-prefixed JSON or MessagePack framing and a protocol version. See [[IPC and Background Workers]].

**How do I stop a child process outliving the UI?**
Put workers in a Job Object with kill-on-close, and have every child watch its parent's process handle and exit when it ends, plus an idle timeout.

**How do updates work with several executables?**
The updater stops helpers, workers and services before replacing files, then restarts them, and each process checks the protocol version on connect so a half-updated set fails loudly. Check how your updater handles extra executables (**unverified** for Velopack here).

**Is a separate process a security boundary against malware?**
Only partly. Processes at the same integrity level as the same user can usually interfere with each other. The split protects against your own bugs and narrows what a single flaw exposes; it doesn't defeat malware already running as the user.

**Does a native messaging host need to be signed?**
Browsers don't require it, but sign it like the rest of the app so SmartScreen and antivirus treat it consistently ([[Code Signing and SmartScreen]]).

**How do I debug across processes?**
Share a `RunId` and `traceparent` across all processes and write one diagnostics bundle ([[Observability Design for Desktop Apps]]).

## Unverified / changes fast

- Whether a medium-integrity process can assign an elevated child (started via `runas`) to its Job Object (**unverified**).
- Antivirus heuristics around self-relaunch elevation vs separate helper exes (**unverified**).
- Velopack's handling of extra executables and services during updates: check the current Velopack docs (**unverified** here).
- `sc.exe failure` syntax is from memory (**unverified**; run `sc.exe failure /?`).
- *(Added 2026-12-01, not run)* Electron defaults (`contextIsolation` since 12, renderer `sandbox` since 20) and `senderFrame` usage are from memory; Python `os.kill(pid, 0)` semantics differ on Windows (noted in the code).

## Real-world references

- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — VS Code's process sandboxing and extension host; Slack desktop's process model; 1Password and Bitwarden desktop architecture.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys (runner + module processes + elevated helpers) and the IPC group.
- [[Reference Repos - Security and Password Apps]] — keepassxc-browser and Bitwarden's desktop native layer for native messaging hosts.
- [[Postmortems - Supply Chain and Update Failures]] — CCleaner, ASUS Live Update and Notepad++: what happens when an updater or privileged component is compromised.
- Chrome for Developers, "Native messaging" — https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging
- Microsoft Learn, "How User Account Control works" — https://learn.microsoft.com/en-us/windows/security/application-security/application-control/user-account-control/how-it-works
- Microsoft Learn, "Job Objects" — https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects

## Sources

- https://learn.microsoft.com/en-us/windows/security/application-security/application-control/user-account-control/how-it-works — integrity levels, UIPI, elevation model (from knowledge; not re-fetched 2026-11-28).
- https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects — Job Objects and `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE` (from knowledge; not re-fetched 2026-11-28).
- https://learn.microsoft.com/en-us/dotnet/core/extensions/windows-service — `AddWindowsService` with the Generic Host (from knowledge; not re-fetched 2026-11-28).
- https://learn.microsoft.com/en-us/windows/win32/ipc/named-pipe-security-and-access-rights — pipe ACLs (from knowledge; not re-fetched 2026-11-28).

## Related

- [[IPC and Background Workers]] — pipe framing, ACLs, HMAC handshake, Job Object code
- [[Notifications Settings Logging and System Integration]] — UAC helpers, services
- [[Tray Startup Single Instance and Hotkeys]] — single-instance hand-off between UI processes
- [[Plugin and Extension Architectures]] — out-of-process plugin hosts
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Auto-Update Options]] · [[Packaging and Installers]]
- [[Observability Design for Desktop Apps]] — correlation IDs across these processes
- [[Composition Roots and Dependency Injection Design]] — one composition root per process
- [[Error Handling Result Types and Resilience]] — degraded mode and failure taxonomy
- [[Security Mistakes, Incidents and Threat Model]] — threat modelling the elevated parts
- [[Template - Electron App]] · [[Template - Tauri 2 Desktop App]] — process models of web-tech desktop apps
- [[Discord Bot Architecture and Scaling]] · [[Background Jobs and Queues]] — splitting bots and services
- [[Software Architecture MOC]]
