---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, ipc]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Pick an IPC transport, build a secure length-prefixed JSON named-pipe protocol (same-user and cross-elevation), and run background workers in a WPF/WinUI app with the Generic Host, plus Tauri 2, Electron and Avalonia equivalents."
use-when: ["a second instance must hand arguments to the running app", "the UI needs to talk to an elevated helper or a Windows service", "adding a periodic update check, game watcher or job queue to a desktop app", "a background worker touches the UI and crashes or the app won't quit", "choosing between named pipes, gRPC, localhost HTTP or memory-mapped files"]
stack: [csharp, dotnet, wpf, winui3, avalonia, tauri, rust, electron, windows]
level: advanced
verified: 2026-11-27
---

# IPC and Background Workers

> [!summary] TL;DR
> - **Default transport between your own processes: a named pipe with length-prefixed JSON** (4-byte little-endian length + UTF-8 JSON, capped at 64 KB). Use **args + exit code** for one-shot elevated actions. **Never use localhost HTTP for privileged operations.**
> - `PipeOptions.CurrentUserOnly` checks **same user and same elevation**. Perfect for UI ↔ second instance, unusable across UAC. Cross-privilege pipes need an explicit ACL (`CreateNewInstance` for the server only), `FirstPipeInstance`, and an HMAC challenge.
> - Host the desktop app with the **.NET Generic Host**: each background job is a `BackgroundService` using `PeriodicTimer` or a bounded `Channel<T>`, every await takes the `stoppingToken`, and `HostOptions.ShutdownTimeout` is 3–5 s.
> - Workers never touch UI objects. Marshal through an `IUiDispatcher` (WPF `Dispatcher`, WinUI `DispatcherQueue`, Avalonia `Dispatcher.UIThread`).
> - Tauri 2: async commands are spawned tasks, `emit` broadcasts, `ipc::Channel<T>` streams in order. Electron: `ipcMain.handle` + `contextBridge`, heavy work in `utilityProcess`. **Every command/handler is an attack surface: validate like a pipe.**
> - Baseline: .NET 10 LTS (supported to 2028-11-14). .NET 11 (STS) shipped 2026-11-10, but ship paid apps on .NET 10. .NET 8 and 9 left support on 2026-11-10.

Sooner or later a Windows utility runs more than one process or more than one thread of work:
- a second instance hands arguments to the first;
- the UI talks to an elevated helper or a service;
- a background loop checks for updates, watches for a game exe or syncs a notes folder.

This note covers choosing the transport, a complete, secure named-pipe protocol, and running background work inside a WPF/WinUI app with the .NET Generic Host. It ends with the Tauri 2, Electron and Avalonia equivalents.

> Target: `net10.0-windows10.0.19041.0` (.NET 10 LTS). .NET 8 and 9 left support on 2026-11-10. The code also compiles on 8/9, and should on .NET 11.

## Use this note when

- You need **single-instance hand-off** (the second `MyUtility.exe --profile gaming` passes its args to the first). The mutex part lives in [[Tray Startup Single Instance and Hotkeys]]; the pipe part is here.
- Your UI must call an **elevated helper** or a **service** (power plans, service start types, driver settings).
- You are adding **background loops**: update checks, game/process watchers, file watchers, a job queue, sync.
- The app **won't quit**, a worker **silently stopped**, or you get "The calling thread cannot access this object".

Read instead:
- Elevation (`runas`), services, logging setup: [[Notifications Settings Logging and System Integration]].
- Generic Host and DI wiring: [[MVVM and Dependency Injection]].
- Threading theory (tasks, locks, channels, actors): [[Concurrency Models - .NET, TypeScript, Python and Luau]].
- Events inside one process (messenger, event bus): [[Event-Driven Design Inside an App]].
- Background jobs on a server, not a desktop: [[Background Jobs and Queues]].
- The full app assembled: [[From Zero to Shipped Walkthrough]].

---

## 1. Which transport?

| Transport | Direction | Best for | Security model | Watch out |
|---|---|---|---|---|
| **Named pipe** (`System.IO.Pipes`) | Duplex, many clients | **Default**: single-instance hand-off, UI <-> helper/service, CLI <-> running app | Windows ACLs. `PipeOptions.CurrentUserOnly` gives same user **and same elevation** only | Pipe names are **machine-wide**. Squatting risk (section 3) |
| **Anonymous pipe** | Parent <-> child, one-way each | A non-elevated child worker you start yourself | Only processes holding the inherited handle | Needs handle inheritance, so **can't be used with `runas`** elevation (`UseShellExecute=true` doesn't inherit handles) |
| **Command-line args + exit code** | One-shot | Elevated helper doing one action | The helper validates args | Args are visible to other same-user processes. Never pass secrets |
| **WM_COPYDATA** | Window -> window | Legacy apps, tiny messages to a known HWND | None beyond UIPI | UIPI blocks lower-to-higher integrity unless you call `ChangeWindowMessageFilterEx` (don't). Needs a window. From memory |
| **Memory-mapped file** + `EventWaitHandle` | Shared buffer | Big or frequent data (overlay frames, sensor ring buffer) | Named objects get ACLs. Use `Local\` names | You build the synchronisation yourself. Easy to get wrong |
| **gRPC over named pipes** | RPC, streaming | Large typed APIs between your own processes | Pipe ACLs; `CurrentUserOnly` is on by default in Kestrel | Pulls in ASP.NET Core Kestrel on the server, which adds a lot of size to a small utility. .NET 8+ |
| **StreamJsonRpc** (JSON-RPC over any stream) | RPC | Typed RPC over your own pipe without ASP.NET | Whatever stream you give it | Not checked against current docs for this note (unverified) |
| **Localhost TCP/HTTP** | Any | Browser extension bridge, cross-language | **Weak**: any local process, *and web pages* via DNS rebinding, can reach it | Avoid for privileged ops. If you must, bind to 127.0.0.1, use a random port and require a token |
| **Native messaging** (browser) | Browser extension <-> app | Web clippers, reading lists, autofill | The browser launches your host exe with stdin/stdout | Separate topic (unverified details); see [[Browser Extension Autofill and Pitfalls]] |
| **Unix domain socket** (`AF_UNIX`) | Duplex | Cross-platform code that must also run on macOS/Linux; supported on Windows 10 1803+ | File-system permissions on the socket path | On Windows, path ACLs are less familiar than pipe ACLs. .NET `UnixDomainSocketEndPoint` works on all three OSes (general knowledge, unverified details) |
| **Windows message to your own hidden window** (`RegisterWindowMessage`) | Broadcast | Old-style "bring to front" for single instance | None | Superseded by a pipe + `AllowSetForegroundWindow`. Listed for recognition only |

**Rule of thumb:**
- Use a **named pipe with length-prefixed JSON** for everything between your own processes.
- Use **args + exit code** for one-shot elevated actions.
- Reach for **memory-mapped files** only when you've measured that a pipe is too slow (very rare below roughly 100 MB/s).

```mermaid
flowchart TB
    subgraph User session, medium integrity
        UI[MyUtility.exe<br/>WPF UI + tray + workers]
        CLI[MyUtility.exe --profile gaming<br/>second instance]
    end
    subgraph Elevated / SYSTEM
        H[MyUtility.Elevated.exe<br/>one-shot verbs]
        S[MyUtility Helper service<br/>Program Files]
    end
    CLI -- "named pipe, CurrentUserOnly<br/>activation message" --> UI
    UI -- "runas + whitelisted args<br/>exit code" --> H
    UI -- "named pipe, explicit ACL<br/>request/response JSON" --> S
```

## Decision guide

| If you need… | Do this | Section |
|---|---|---|
| Second instance → running instance (args, "show window") | Named pipe, `CurrentUserOnly`, per-user name | 2, 3 |
| One admin action (set power plan, write HKLM key) | `runas` elevated exe with whitelisted verbs, exit code back | 5A |
| Many admin actions over a session, or always-on privileged work | Windows service (or long-lived elevated helper) + pipe with explicit ACL + HMAC | 5B |
| Crash isolation for parsing untrusted files | Child process + anonymous pipes + kill-on-close Job Object | 4 |
| A large typed API between your own processes | gRPC over pipes (accept the size) or StreamJsonRpc (unverified) | 1 |
| 60 fps frames / sensor data to an overlay process | Memory-mapped file ring buffer + `EventWaitHandle` | 1 |
| Talk to a browser extension | Native messaging host (not localhost HTTP) | 1 |
| Periodic background job | `BackgroundService` + `PeriodicTimer` | 6 |
| Serialise jobs from UI, hotkeys and IPC | Bounded `Channel<T>` + single-reader worker | 6 |
| React to sleep, lock, display, file changes | `SystemEvents` / `FileSystemWatcher`, debounced through a Channel | 6 |
| Same code on Windows, macOS and Linux | .NET named pipes (Unix domain sockets underneath on Unix) or Tauri/Electron IPC | 7–9 |

---

## 2. Wire format: length-prefixed JSON

Pipes in byte mode are **streams**, with no message boundaries. Frame every message:

```
[4 bytes little-endian length N][N bytes UTF-8 JSON]
```

- Cap N (for example 64 KB for commands). Reject anything bigger **before** you allocate.
- One request gets one response. Include an `id` so you can pipeline later.
- Version the protocol: `{"v":1,"op":"applyProfile","id":7,"args":{...}}`. The server rejects unknown `v`.
- Use the **System.Text.Json source generator** (`JsonSerializerContext`) so the protocol survives trimming and Native AOT, and nobody can make you deserialise an arbitrary type. Never use `BinaryFormatter` (removed from .NET 9+ and from Avalonia 12) or polymorphic `$type` handling for IPC.

### Shared contract (in `MyUtility.Core`, referenced by both sides)
Not run — check before use.
```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

public sealed record IpcRequest(int V, int Id, string Op, JsonElement Args);
public sealed record IpcResponse(int Id, bool Ok, string? Error = null, JsonElement? Result = null);

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(IpcRequest))]
[JsonSerializable(typeof(IpcResponse))]
[JsonSerializable(typeof(ApplyProfileArgs))]
[JsonSerializable(typeof(SetPowerPlanArgs))]
public partial class IpcJson : JsonSerializerContext { }

public sealed record ApplyProfileArgs(string ProfileId);
public sealed record SetPowerPlanArgs(Guid PlanId);

public static class IpcProtocol
{
    public const int Version = 1;
    public const int MaxMessageBytes = 64 * 1024;
}

public static class PipeNames
{
    // Pipe names are machine-wide: scope them to user + session so two signed-in users never collide.
    public static string ForCurrentUser(string baseName)
    {
        var sid = System.Security.Principal.WindowsIdentity.GetCurrent().User!.Value;
        var session = System.Diagnostics.Process.GetCurrentProcess().SessionId;
        var hash = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(
                       System.Text.Encoding.UTF8.GetBytes($"{sid}|{session}")))[..16];
        return $"{baseName}-{hash}";
    }
}
```

### Framing helpers
Not run — check before use.
```csharp
using System.Buffers.Binary;

public static class PipeFraming
{
    public static async Task WriteAsync(Stream s, ReadOnlyMemory<byte> payload, CancellationToken ct)
    {
        if (payload.Length > IpcProtocol.MaxMessageBytes) throw new InvalidOperationException("Message too large");
        var header = new byte[4];
        BinaryPrimitives.WriteInt32LittleEndian(header, payload.Length);
        await s.WriteAsync(header, ct);
        await s.WriteAsync(payload, ct);
        await s.FlushAsync(ct);
    }

    /// Returns null on clean EOF (peer closed). Throws on protocol violation.
    public static async Task<byte[]?> ReadAsync(Stream s, CancellationToken ct)
    {
        var header = new byte[4];
        int read = 0;
        while (read < 4)
        {
            int n = await s.ReadAsync(header.AsMemory(read), ct);
            if (n == 0) return read == 0 ? null : throw new EndOfStreamException("Truncated header");
            read += n;
        }
        int len = BinaryPrimitives.ReadInt32LittleEndian(header);
        if (len < 0 || len > IpcProtocol.MaxMessageBytes) throw new InvalidDataException($"Bad length {len}");
        var buf = new byte[len];
        await s.ReadExactlyAsync(buf, ct);
        return buf;
    }
}
```

**Why not `PipeTransmissionMode.Message`?** Message mode gives you boundaries on Windows, but it is **Windows-only** (`PlatformNotSupportedException` on Unix) and still needs a size cap. Byte mode + framing works everywhere and is the same code for anonymous pipes, sockets and stdin/stdout.

---

## 3. Named-pipe server (multi-client, validated)

### Security points before the code
- **`PipeOptions.CurrentUserOnly`** means the server accepts only clients of the same user. On Windows it **also checks the elevation level**, so a medium-integrity client can't talk to an elevated server created this way, and vice versa. That is good for UI <-> second instance. It is wrong for UI <-> elevated helper/service (see section 5).
- **Pipe squatting.** Pipe names are global. Whoever creates the first instance of a name sets its security descriptor, and Windows spreads client connections across *all* instances. Microsoft's gRPC-over-pipes guidance draws two conclusions:
  - Grant `CreateNewInstance` **only to the server's own account**. A client that holds it could create an impostor instance and receive real connections.
  - **Checking the pipe owner from the client doesn't detect an impostor**, because all instances share the first instance's descriptor. Authenticate the channel instead, with a secret only the genuine server knows.
- Use an unguessable, per-user pipe name (user SID hash). It isn't security on its own, but it stops accidental collisions between users.
- **Validate every request:** a size cap, a known `op`, typed args, value ranges. Never pass a client string into a path, a command line or a registry key name.
- **Same-user malware is out of scope** for any same-user IPC: a process running as the user can already do whatever the user can. Design so that the pipe never grants *more* than the user already has (that is the job of the elevated path in section 5).

### Server as a `BackgroundService`
Not run — check before use.
```csharp
using System.IO.Pipes;
using System.Text.Json;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

public sealed class PipeServerOptions
{
    public required string PipeName { get; init; }
    public int MaxConcurrentClients { get; init; } = 4;
    public TimeSpan RequestTimeout { get; init; } = TimeSpan.FromSeconds(10);
}

public interface IIpcHandler
{
    /// Return a JSON result, or throw IpcRejectedException for a clean refusal.
    Task<JsonElement?> HandleAsync(IpcRequest req, CancellationToken ct);
}

public sealed class IpcRejectedException(string message) : Exception(message);

public sealed class PipeServer(PipeServerOptions opt, IIpcHandler handler, ILogger<PipeServer> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // N accept loops = up to N concurrent clients
        var loops = Enumerable.Range(0, opt.MaxConcurrentClients).Select(_ => AcceptLoopAsync(stoppingToken));
        await Task.WhenAll(loops);
    }

    private async Task AcceptLoopAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            NamedPipeServerStream? server = null;
            try
            {
                server = new NamedPipeServerStream(opt.PipeName, PipeDirection.InOut,
                    NamedPipeServerStream.MaxAllowedServerInstances, PipeTransmissionMode.Byte,
                    PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                await server.WaitForConnectionAsync(ct);
                await ServeClientAsync(server, ct);
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { break; }
            catch (Exception ex)
            {
                log.LogWarning(ex, "Pipe accept/serve failed");
                await Task.Delay(200, ct).ConfigureAwait(false);   // avoid hot loop if creation keeps failing
            }
            finally
            {
                if (server is not null) await server.DisposeAsync();
            }
        }
    }

    private async Task ServeClientAsync(NamedPipeServerStream pipe, CancellationToken ct)
    {
        while (pipe.IsConnected && !ct.IsCancellationRequested)
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(opt.RequestTimeout);

            byte[]? raw;
            try { raw = await PipeFraming.ReadAsync(pipe, timeout.Token); }
            catch (InvalidDataException ex) { log.LogWarning("Protocol violation: {Msg}", ex.Message); return; }
            if (raw is null) return;                                   // client closed

            IpcResponse resp;
            IpcRequest? req = null;
            try
            {
                req = JsonSerializer.Deserialize(raw, IpcJson.Default.IpcRequest)
                      ?? throw new IpcRejectedException("empty request");
                if (req.V != IpcProtocol.Version) throw new IpcRejectedException($"unsupported version {req.V}");
                var result = await handler.HandleAsync(req, timeout.Token);
                resp = new IpcResponse(req.Id, true, Result: result);
            }
            catch (IpcRejectedException ex) { resp = new IpcResponse(req?.Id ?? 0, false, ex.Message); }
            catch (JsonException) { resp = new IpcResponse(0, false, "malformed json"); }
            catch (OperationCanceledException) when (!ct.IsCancellationRequested) { resp = new IpcResponse(req?.Id ?? 0, false, "timeout"); }
            catch (Exception ex)
            {
                log.LogError(ex, "Handler failed for {Op}", req?.Op);
                resp = new IpcResponse(req?.Id ?? 0, false, "internal error");   // never leak exception text to the client
            }

            await PipeFraming.WriteAsync(pipe, JsonSerializer.SerializeToUtf8Bytes(resp, IpcJson.Default.IpcResponse), ct);
        }
    }
}
```

Notes on the server:
- A read that times out mid-frame throws `OperationCanceledException` **from `ReadAsync`**, which is outside the inner `try`, so it propagates to the accept loop's general `catch` and the connection is dropped. That is the intended behaviour (a client that stalls mid-frame is disconnected), but it logs a warning each time. If that is noisy, catch it next to the `InvalidDataException`.
- `MaxConcurrentClients` accept loops means a fifth simultaneous client waits in `ConnectAsync` until one loop is free. For a single-instance hand-off, 2–4 is plenty.

### A whitelisting handler
Not run — check before use.
```csharp
public sealed class AppIpcHandler(IProfileService profiles, IUiDispatcher ui) : IIpcHandler
{
    public async Task<JsonElement?> HandleAsync(IpcRequest req, CancellationToken ct)
    {
        switch (req.Op)
        {
            case "ping":
                return null;

            case "show":
                await ui.InvokeAsync(() => ((App)System.Windows.Application.Current).ShowMain());
                return null;

            case "applyProfile":
            {
                var a = req.Args.Deserialize(IpcJson.Default.ApplyProfileArgs)
                        ?? throw new IpcRejectedException("missing args");
                if (!profiles.Exists(a.ProfileId)) throw new IpcRejectedException("unknown profile");   // whitelist by lookup
                await profiles.ApplyAsync(a.ProfileId, ct);
                return null;
            }

            default:
                throw new IpcRejectedException("unknown op");
        }
    }
}
```

**Bringing the window to front from a second instance:** Windows only lets the foreground process give away focus. The *client* (second instance, which is in the foreground because the user just launched it) should call `AllowSetForegroundWindow(serverPid)` before sending `show`; otherwise the running instance just flashes in the taskbar. Get the server PID with `GetNamedPipeServerProcessId` on the client handle (Win32, from memory) or return it in the `ping` response.

### Client
Not run — check before use.
```csharp
public sealed class PipeClient(string pipeName) : IAsyncDisposable
{
    private NamedPipeClientStream? _pipe;
    private int _nextId;

    public async Task ConnectAsync(TimeSpan timeout, CancellationToken ct = default)
    {
        _pipe = new NamedPipeClientStream(".", pipeName, PipeDirection.InOut,
            PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
        await _pipe.ConnectAsync((int)timeout.TotalMilliseconds, ct);   // throws TimeoutException if no server
    }

    public async Task<IpcResponse> SendAsync<TArgs>(string op, TArgs args,
        System.Text.Json.Serialization.Metadata.JsonTypeInfo<TArgs> typeInfo, CancellationToken ct = default)
    {
        if (_pipe is not { IsConnected: true }) throw new InvalidOperationException("Not connected");
        var req = new IpcRequest(IpcProtocol.Version, Interlocked.Increment(ref _nextId), op,
                                 JsonSerializer.SerializeToElement(args, typeInfo));
        await PipeFraming.WriteAsync(_pipe, JsonSerializer.SerializeToUtf8Bytes(req, IpcJson.Default.IpcRequest), ct);
        var raw = await PipeFraming.ReadAsync(_pipe, ct) ?? throw new EndOfStreamException("Server closed");
        return JsonSerializer.Deserialize(raw, IpcJson.Default.IpcResponse)!;
    }

    public ValueTask DisposeAsync() => _pipe?.DisposeAsync() ?? ValueTask.CompletedTask;
}

// usage (e.g. from a CLI verb in the second instance):
await using var c = new PipeClient(PipeNames.ForCurrentUser("YourCompany.MyUtility.cmd"));
await c.ConnectAsync(TimeSpan.FromSeconds(2));
var r = await c.SendAsync("applyProfile", new ApplyProfileArgs("gaming"), IpcJson.Default.ApplyProfileArgs);
if (!r.Ok) Console.Error.WriteLine(r.Error);
```

```mermaid
sequenceDiagram
    participant C as Client (CLI / 2nd instance)
    participant S as PipeServer (accept loop k)
    participant H as AppIpcHandler
    C->>S: connect (CurrentUserOnly)
    S->>S: OS checks same user + same elevation
    C->>S: [len][{"v":1,"id":1,"op":"applyProfile","args":{"profileId":"gaming"}}]
    S->>S: len <= 64 KB? parse JSON? v == 1?
    S->>H: HandleAsync(req)
    H->>H: op whitelisted? profile exists?
    H-->>S: ok
    S-->>C: [len][{"id":1,"ok":true}]
    C->>S: close
    S->>S: dispose, start new instance
```

### Single-instance hand-off flow (how this plugs into the mutex)

1. On start, try to take the named mutex (see [[Tray Startup Single Instance and Hotkeys]]).
2. **Got it:** you are the primary. Start the host (which starts `PipeServer`), then the UI.
3. **Didn't get it:** you are secondary. Connect to the pipe with a 2 s timeout, send `show` or the CLI verb, print the result for CLI use, exit with code 0 (or non-zero on `Ok == false`).
4. **Mutex held but pipe connect times out:** the primary is hung or still starting. Retry once after 1 s, then show "My Utility is already running but not responding" and exit. Never start a second primary.

---

## 4. Anonymous pipes for a non-elevated child worker

Use these when you spawn a worker yourself, for example a crash-isolated parser for untrusted files or a native C++ helper that might crash.

Not run — check before use.
```csharp
using var toChild = new AnonymousPipeServerStream(PipeDirection.Out, HandleInheritability.Inheritable);
using var fromChild = new AnonymousPipeServerStream(PipeDirection.In, HandleInheritability.Inheritable);

var psi = new ProcessStartInfo("MyUtility.Worker.exe") { UseShellExecute = false, CreateNoWindow = true };
psi.ArgumentList.Add(toChild.GetClientHandleAsString());
psi.ArgumentList.Add(fromChild.GetClientHandleAsString());
using var p = Process.Start(psi)!;

toChild.DisposeLocalCopyOfClientHandle();      // otherwise EOF is never detected
fromChild.DisposeLocalCopyOfClientHandle();

await PipeFraming.WriteAsync(toChild, payload, ct);
var reply = await PipeFraming.ReadAsync(fromChild, ct);
```
In the child: `new AnonymousPipeClientStream(PipeDirection.In, args[0])` and so on. Only the child holds the handles, so there is no name to squat. Everything here is standard `System.IO.Pipes` API (from memory; signatures not re-checked for this note).

To make the child die with the parent, put it in a **Job Object** with `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE` (Win32 API, from memory). Otherwise a crashed UI leaves orphan workers.

### Kill-on-close Job Object (P/Invoke sketch)
Not run — check before use. Struct layouts are from memory of the Win32 headers; verify against `JOBOBJECT_EXTENDED_LIMIT_INFORMATION` docs or use CsWin32 to generate them.
```csharp
using System.Runtime.InteropServices;

internal static partial class Job
{
    private const int JobObjectExtendedLimitInformation = 9;
    private const uint JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x2000;

    [StructLayout(LayoutKind.Sequential)]
    private struct BASIC_LIMIT { public long PerProcessUserTimeLimit, PerJobUserTimeLimit; public uint LimitFlags;
        public nuint MinimumWorkingSetSize, MaximumWorkingSetSize; public uint ActiveProcessLimit; public nuint Affinity;
        public uint PriorityClass, SchedulingClass; }
    [StructLayout(LayoutKind.Sequential)]
    private struct IO_COUNTERS { public ulong R, W, O, RB, WB, OB; }
    [StructLayout(LayoutKind.Sequential)]
    private struct EXTENDED_LIMIT { public BASIC_LIMIT Basic; public IO_COUNTERS Io;
        public nuint ProcessMemoryLimit, JobMemoryLimit, PeakProcessMemoryUsed, PeakJobMemoryUsed; }

    [LibraryImport("kernel32", SetLastError = true, StringMarshalling = StringMarshalling.Utf16)]
    private static partial nint CreateJobObjectW(nint attrs, string? name);
    [LibraryImport("kernel32", SetLastError = true)] [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool SetInformationJobObject(nint job, int cls, ref EXTENDED_LIMIT info, int len);
    [LibraryImport("kernel32", SetLastError = true)] [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool AssignProcessToJobObject(nint job, nint process);

    /// Keep the returned handle alive for the life of the parent (store it in a static). Closing it kills the children.
    public static nint CreateKillOnClose()
    {
        nint job = CreateJobObjectW(0, null);
        if (job == 0) throw new System.ComponentModel.Win32Exception();
        var info = new EXTENDED_LIMIT { Basic = new BASIC_LIMIT { LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE } };
        if (!SetInformationJobObject(job, JobObjectExtendedLimitInformation, ref info, Marshal.SizeOf<EXTENDED_LIMIT>()))
            throw new System.ComponentModel.Win32Exception();
        return job;
    }

    public static void Add(nint job, System.Diagnostics.Process p)
    {
        if (!AssignProcessToJobObject(job, p.Handle)) throw new System.ComponentModel.Win32Exception();
    }
}
```
- There is a short window between `Process.Start` and `AssignProcessToJobObject` in which the child could spawn its own children outside the job. For a worker you wrote yourself that's fine. For a stricter setup, start the child suspended with `CreateProcess` + `CREATE_SUSPENDED` (more P/Invoke).
- More on P/Invoke and source-generated interop: [[Native Interop - P-Invoke, C++ and Native AOT]].

---

## 5. Talking to an elevated helper or a service

### Option A (preferred): one-shot verbs
`runas` + whitelisted args + exit code ([[Notifications Settings Logging and System Integration]] section 4). There is no IPC and no listener that lives on, so there's nothing to attack between runs.

Define exit codes as a contract:
Not run — check before use.
```csharp
public enum HelperExit { Ok = 0, BadArgs = 2, NotSupported = 3, Failed = 10 }
```

Launching it from the UI (the user sees one UAC prompt per action):
Not run — check before use.
```csharp
static async Task<HelperExit> RunElevatedAsync(string verb, string arg, CancellationToken ct)
{
    var psi = new ProcessStartInfo(Path.Combine(AppContext.BaseDirectory, "MyUtility.Elevated.exe"))
    {
        UseShellExecute = true,      // required for "runas"
        Verb = "runas",
        WindowStyle = ProcessWindowStyle.Hidden,
    };
    psi.ArgumentList.Add(verb);      // e.g. "set-power-plan"
    psi.ArgumentList.Add(arg);       // e.g. a GUID string; the helper re-validates it
    try
    {
        using var p = Process.Start(psi)!;
        await p.WaitForExitAsync(ct);
        return (HelperExit)p.ExitCode;
    }
    catch (System.ComponentModel.Win32Exception ex) when (ex.NativeErrorCode == 1223)   // ERROR_CANCELLED: user said No
    {
        return HelperExit.Failed;
    }
}
```
- The helper exe **must live in a folder standard users can't write** if it is ever started elevated without a prompt (for example by a scheduled task). A Velopack per-user install lives in `%LOCALAPPDATA%`, which the user *can* write, so a UAC-prompted helper is fine but an auto-elevated one is not. See [[Packaging and Installers]].

### Option B: long-lived elevated helper or service with a pipe
`CurrentUserOnly` won't work across the elevation boundary, so build the ACL explicitly and authenticate the channel.

```mermaid
sequenceDiagram
    participant UI as UI (medium)
    participant H as Helper (elevated / SYSTEM)
    UI->>UI: secret = RandomNumberGenerator.GetBytes(32)
    UI->>H: start via runas, pass pipe name only (no secret on cmd line)
    H->>H: create pipe with ACL: self = RW+CreateNewInstance,<br/>interactive user SID = RW only
    UI->>H: connect
    UI->>H: hello {nonce}
    H-->>UI: challenge {serverNonce}
    Note over UI,H: For a service installed once: the shared secret lives in a<br/>file under ProgramData with an ACL for SYSTEM + that user (design sketch)
    UI->>H: HMAC(secret, serverNonce) + request
    H->>H: verify HMAC, whitelist op, validate args
    H-->>UI: response
```

Server-side pipe with an explicit ACL (pattern from Microsoft's gRPC-over-pipes guidance, applied to a plain `NamedPipeServerStream`):
Not run — check before use.
```csharp
using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;

static NamedPipeServerStream CreateHelperPipe(string name, SecurityIdentifier allowedUser)
{
    using var self = WindowsIdentity.GetCurrent();
    var sec = new PipeSecurity();
    // Only the server account may create instances (blocks impostor instances).
    sec.AddAccessRule(new PipeAccessRule(self.User!, PipeAccessRights.ReadWrite | PipeAccessRights.CreateNewInstance, AccessControlType.Allow));
    // The one interactive user may read/write. NOT "Users", NOT "Everyone".
    sec.AddAccessRule(new PipeAccessRule(allowedUser, PipeAccessRights.ReadWrite, AccessControlType.Allow));

    return NamedPipeServerStreamAcl.Create(name, PipeDirection.InOut, NamedPipeServerStream.MaxAllowedServerInstances,
        PipeTransmissionMode.Byte, PipeOptions.Asynchronous, inBufferSize: 0, outBufferSize: 0, sec);
}
```
- Build the `SecurityIdentifier` from a SID, not a localised account name. Name lookup is locale-dependent and can fail.
- The helper should **create its pipe before** the UI connects, and fail fast if the name already exists. Use `PipeOptions.FirstPipeInstance`, which exists in the enum. That way a squatter that grabbed the name first is detected.
- Authenticate with a challenge-response HMAC (`HMACSHA256`) using a secret the UI generated. **Don't pass the secret on the command line** (other same-user processes can read it). For a launched helper, the UI can write it to a temp file created with an ACL for the user only, which the helper reads and deletes. That is a design sketch, not taken from Microsoft docs.
- Keep the elevated op list **tiny**: `setPowerPlan(guid)`, `setServiceStartType(knownServiceName, mode)`. Never offer "run this" or "write this registry path".

### HMAC challenge helpers
Not run — check before use. Design sketch, not audited.
```csharp
using System.Security.Cryptography;

static class ChannelAuth
{
    public static byte[] NewNonce() => RandomNumberGenerator.GetBytes(32);

    // Client proves it knows the secret: HMAC over a label + server nonce + client nonce.
    public static byte[] Prove(ReadOnlySpan<byte> secret, ReadOnlySpan<byte> serverNonce, ReadOnlySpan<byte> clientNonce)
    {
        Span<byte> msg = stackalloc byte[16 + 32 + 32];
        "MyUtility-auth-v1"u8[..16].CopyTo(msg);        // fixed 16-byte domain label
        serverNonce.CopyTo(msg[16..]);
        clientNonce.CopyTo(msg[48..]);
        return HMACSHA256.HashData(secret, msg);
    }

    // Constant-time compare on the server.
    public static bool Verify(ReadOnlySpan<byte> expected, ReadOnlySpan<byte> actual) =>
        CryptographicOperations.FixedTimeEquals(expected, actual);
}
```
- A new server nonce per connection stops replay of an old proof.
- Once authenticated, bind the session to that connection only. A new connection starts over.

### Service vs elevated helper

| | Elevated helper (`runas`, one-shot) | Elevated helper (long-lived) | Windows service (LocalSystem or a virtual account) |
|---|---|---|---|
| UAC prompt | Every action | Once per session | Once, at install |
| Attack surface between uses | None | Pipe while running | Pipe always |
| Needs per-machine install | No | No | **Yes** (Program Files, `sc create` / installer) |
| Survives logoff | No | No | Yes |
| Good for | Occasional admin tweaks | A "tuning session" with many changes | Always-on monitoring, hardware control, fan curves |
| Hosting in .NET | Plain console exe | Console exe with `PipeServer` | `Microsoft.Extensions.Hosting.WindowsServices` + `UseWindowsService()` |

---

## 6. Background work inside the app (Generic Host)

### Why host a WPF app?
`Microsoft.Extensions.Hosting` gives a desktop app the same things a server gets:
- DI
- config
- logging (Serilog)
- **`IHostedService` / `BackgroundService` lifetimes with coordinated, time-limited shutdown**

The UI is just one more service. Setup is in [[MVVM and Dependency Injection]].

```mermaid
flowchart LR
    M[Program.Main] --> HB[Host.CreateApplicationBuilder]
    HB --> REG[Register services:<br/>SettingsStore, TrayService, HotkeyService,<br/>PipeServer, UpdateWorker, GameWatcher, WorkQueue]
    REG --> B[Build host]
    B --> S[host.StartAsync]
    S --> W1[PipeServer.ExecuteAsync]
    S --> W2[UpdateWorker: PeriodicTimer 6 h]
    S --> W3[WorkQueueWorker: Channel reader]
    S --> UI[WPF App.Run on STA thread]
    UI -- Quit --> ST[host.StopAsync 5 s]
    ST --> C[cancel stoppingToken -> workers exit -> Log.CloseAndFlush]
```

### Registration
Not run — check before use.
```csharp
builder.Services.Configure<HostOptions>(o =>
{
    o.ShutdownTimeout = TimeSpan.FromSeconds(5);                 // a tray app must quit fast
    o.BackgroundServiceExceptionBehavior = BackgroundServiceExceptionBehavior.Ignore; // one worker crashing must not kill the UI
});
builder.Services.AddSingleton(new PipeServerOptions { PipeName = PipeNames.ForCurrentUser("YourCompany.MyUtility.cmd") });
builder.Services.AddSingleton<IIpcHandler, AppIpcHandler>();
builder.Services.AddHostedService<PipeServer>();

builder.Services.AddSingleton<WorkQueue>();
builder.Services.AddHostedService<WorkQueueWorker>();
builder.Services.AddHostedService<UpdateWorker>();
builder.Services.AddSingleton<IUiDispatcher, WpfUiDispatcher>();
```
With `BackgroundServiceExceptionBehavior.Ignore`, a worker that throws **stops silently** (the default `StopHost` would quit your app instead). So catch inside each loop and log, as below.

**Start-up ordering gotcha:** `BackgroundService.ExecuteAsync` runs synchronously until its first `await`. A worker that does slow synchronous work before awaiting blocks `host.StartAsync()` and delays the first window. Start every `ExecuteAsync` with `await Task.Yield();` or an initial `Task.Delay`, as `UpdateWorker` does.

### UI-thread marshalling
Workers run on the thread pool. **Never touch WPF/WinUI objects from them.**
Not run — check before use.
```csharp
public interface IUiDispatcher
{
    void Post(Action a);
    Task InvokeAsync(Action a);
    Task<T> InvokeAsync<T>(Func<T> f);
}

public sealed class WpfUiDispatcher : IUiDispatcher
{
    private System.Windows.Threading.Dispatcher D => System.Windows.Application.Current.Dispatcher;
    public void Post(Action a) => D.BeginInvoke(a);
    public Task InvokeAsync(Action a) => D.InvokeAsync(a).Task;
    public Task<T> InvokeAsync<T>(Func<T> f) => D.InvokeAsync(f).Task;
}

// WinUI 3: capture DispatcherQueue.GetForCurrentThread() on the UI thread at startup
public sealed class WinUiDispatcher(Microsoft.UI.Dispatching.DispatcherQueue q) : IUiDispatcher
{
    public void Post(Action a) => q.TryEnqueue(() => a());
    public Task InvokeAsync(Action a)
    {
        var tcs = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        if (!q.TryEnqueue(() => { try { a(); tcs.SetResult(); } catch (Exception ex) { tcs.SetException(ex); } }))
            tcs.SetException(new InvalidOperationException("Dispatcher shutting down"));
        return tcs.Task;
    }
    public Task<T> InvokeAsync<T>(Func<T> f)
    {
        var tcs = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
        if (!q.TryEnqueue(() => { try { tcs.SetResult(f()); } catch (Exception ex) { tcs.SetException(ex); } }))
            tcs.SetException(new InvalidOperationException("Dispatcher shutting down"));
        return tcs.Task;
    }
}

// Avalonia 11/12: one global UI dispatcher
public sealed class AvaloniaUiDispatcher : IUiDispatcher
{
    public void Post(Action a) => Avalonia.Threading.Dispatcher.UIThread.Post(a);
    public Task InvokeAsync(Action a) => Avalonia.Threading.Dispatcher.UIThread.InvokeAsync(a).GetTask();
    public Task<T> InvokeAsync<T>(Func<T> f) => Avalonia.Threading.Dispatcher.UIThread.InvokeAsync(f).GetTask();
}
```
- Avalonia 12 added new Dispatcher APIs (per the Avalonia 12 announcement); check whether `GetTask()` is still the way to get a `Task` from `DispatcherOperation` in your version (**unverified**).
- Prefer **view-model properties + data binding**. `[ObservableProperty]` setters must still run on the UI thread in WPF, though WPF tolerates `INotifyPropertyChanged` from other threads for simple bindings. Don't rely on that, especially for collections. WinUI 3 does **not** tolerate it: a `PropertyChanged` raised off-thread throws `RPC_E_WRONG_THREAD` (`0x8001010E`) (general knowledge).
- `Progress<T>` created on the UI thread captures the synchronisation context and calls back on the UI thread, which makes it the easy way to report progress from a worker.
- `ObservableCollection<T>` must be modified on the UI thread (or enable `BindingOperations.EnableCollectionSynchronization`).

### Pattern 1: periodic polling with `PeriodicTimer`
Not run — check before use.
```csharp
public sealed class UpdateWorker(IUpdateService updates, ISettingsStore settings, ILogger<UpdateWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try { await Task.Delay(TimeSpan.FromSeconds(45), ct); }          // let logon settle
        catch (OperationCanceledException) { return; }

        using var timer = new PeriodicTimer(TimeSpan.FromHours(6));
        do
        {
            if (settings.Current.AutoCheckUpdates && !QuietMode.ShouldStayQuiet())
            {
                try { await updates.CheckAndDownloadAsync(ct); }          // download only; apply on restart
                catch (OperationCanceledException) when (ct.IsCancellationRequested) { break; }
                catch (Exception ex) { log.LogWarning(ex, "Update check failed"); }   // offline is normal
            }
        }
        while (await SafeWaitAsync(timer, ct));
    }

    private static async Task<bool> SafeWaitAsync(PeriodicTimer t, CancellationToken ct)
    {
        try { return await t.WaitForNextTickAsync(ct); }
        catch (OperationCanceledException) { return false; }
    }
}
```
`PeriodicTimer` doesn't overlap ticks (one waiter at a time) and has no callback re-entrancy problems. The `UpdateManager` calls inside `IUpdateService` are in [[Auto-Update Options]].

- Add **jitter** (±10% of the period) if many installs check the same server, so they don't all hit it at the same second after a Windows Update reboot.
- A sleeping PC doesn't tick. After resume, the next tick can be hours late; that is fine for update checks. If something must run right after resume, listen to `PowerModeChanged` (Pattern 3).

### Pattern 2: a work queue with `System.Threading.Channels`
Use it to serialise jobs from the UI, hotkeys and IPC: apply a profile, export, re-index. Two "apply profile" calls then can't race.
Not run — check before use.
```csharp
using System.Threading.Channels;

public abstract record WorkItem(string Name) { public TaskCompletionSource Done { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously); }
public sealed record ApplyProfileWork(string ProfileId) : WorkItem("apply-profile");
public sealed record ExportWork(string TargetPath) : WorkItem("export");

public sealed class WorkQueue
{
    private readonly Channel<WorkItem> _ch = Channel.CreateBounded<WorkItem>(new BoundedChannelOptions(32)
    {
        SingleReader = true,
        FullMode = BoundedChannelFullMode.Wait,
    });

    public async Task EnqueueAsync(WorkItem item, CancellationToken ct = default)
    {
        await _ch.Writer.WriteAsync(item, ct);
        await item.Done.Task.WaitAsync(ct);                // caller can await completion
    }

    public ChannelReader<WorkItem> Reader => _ch.Reader;
    public void Complete() => _ch.Writer.TryComplete();
}

public sealed class WorkQueueWorker(WorkQueue q, IProfileService profiles, ILogger<WorkQueueWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try
        {
            await foreach (var item in q.Reader.ReadAllAsync(ct))
            {
                using var _ = log.BeginScope(new Dictionary<string, object> { ["Work"] = item.Name });
                try
                {
                    switch (item)
                    {
                        case ApplyProfileWork a: await profiles.ApplyAsync(a.ProfileId, ct); break;
                        case ExportWork e: await profiles.ExportAsync(e.TargetPath, ct); break;
                    }
                    item.Done.TrySetResult();
                }
                catch (OperationCanceledException) when (ct.IsCancellationRequested) { item.Done.TrySetCanceled(ct); throw; }
                catch (Exception ex) { log.LogError(ex, "Work failed"); item.Done.TrySetException(ex); }
            }
        }
        catch (OperationCanceledException) { /* shutting down */ }
    }

    public override Task StopAsync(CancellationToken ct) { q.Complete(); return base.StopAsync(ct); }
}
```
From a view model it is a single call: `await queue.EnqueueAsync(new ApplyProfileWork("gaming"));`. Combine it with `[RelayCommand]` so the button disables while running (CommunityToolkit.Mvvm 8.4.2's async commands do this by default; see [[MVVM and Dependency Injection]]).

- Items still sitting in the channel at shutdown never get `Done` completed. If callers await them, they wait until their own token cancels. Drain the reader in `StopAsync` and `TrySetCanceled()` leftovers if that matters.
- **Coalescing:** for "apply profile" pressed five times in a row, only the last one matters. Use `BoundedChannelFullMode.DropOldest` with capacity 1 for that specific job type, or check a "latest requested" field before running.

### Pattern 3: event-driven watchers instead of polling
- **Display changes:** `SystemEvents.DisplaySettingsChanged`.
- **Power:** `SystemEvents.PowerModeChanged` (sleep/resume). Pause timers on suspend and re-check state on resume.
- **Session lock:** `SystemEvents.SessionSwitch`. Lock sensitive data (an authenticator, an encrypted notes file) on `SessionLock`.
- **Process start/stop** (game auto-profiles): WMI `Win32_ProcessStartTrace` needs admin (from memory, unverified). A cheap alternative that doesn't need admin is to poll `Process.GetProcessesByName` every 5–10 s **only while the user has auto-profiles enabled**. Details: [[Game Detection and Per-Game Profiles]].
- **Files:** `FileSystemWatcher`. Its events fire in bursts, so debounce them through a Channel.
- **Network up/down:** `NetworkChange.NetworkAvailabilityChanged` (and `NetworkAddressChanged`). Re-run a failed sync when the network returns instead of retrying in a tight loop.
- **Theme / accent changes:** WPF `SystemParameters.StaticPropertyChanged` or `SystemEvents.UserPreferenceChanged`; see [[Modern Windows Look and Fluent Design]].

`SystemEvents` handlers are static events. **Unsubscribe in `StopAsync`/`Dispose`**, or they leak the subscriber for the life of the process. `SystemEvents` also needs a message-pumping thread; in a WPF/WinUI app the UI thread provides it, but in a console helper or a service many events never fire (general knowledge).

### Debounced file watcher
Not run — check before use.
```csharp
public sealed class ConfigWatcher(ILogger<ConfigWatcher> log, IProfileService profiles) : BackgroundService
{
    private readonly Channel<string> _changes = Channel.CreateBounded<string>(
        new BoundedChannelOptions(64) { FullMode = BoundedChannelFullMode.DropOldest });

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var fsw = new FileSystemWatcher(profiles.ProfilesFolder, "*.json")
        {
            NotifyFilter = NotifyFilters.LastWrite | NotifyFilters.FileName,
            InternalBufferSize = 64 * 1024,   // default 8 KB overflows on bursts
        };
        fsw.Changed += (_, e) => _changes.Writer.TryWrite(e.FullPath);
        fsw.Created += (_, e) => _changes.Writer.TryWrite(e.FullPath);
        fsw.Renamed += (_, e) => _changes.Writer.TryWrite(e.FullPath);
        fsw.Error   += (_, e) => log.LogWarning(e.GetException(), "Watcher overflow; doing a full rescan");
        fsw.EnableRaisingEvents = true;

        var pending = new HashSet<string>();
        while (!ct.IsCancellationRequested)
        {
            try
            {
                pending.Add(await _changes.Reader.ReadAsync(ct));
                // collect everything that arrives in the next 300 ms
                using var quiet = CancellationTokenSource.CreateLinkedTokenSource(ct);
                quiet.CancelAfter(300);
                try { while (true) pending.Add(await _changes.Reader.ReadAsync(quiet.Token)); }
                catch (OperationCanceledException) when (!ct.IsCancellationRequested) { }

                await profiles.ReloadAsync(pending, ct);
                pending.Clear();
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { break; }
            catch (Exception ex) { log.LogWarning(ex, "Reload failed"); pending.Clear(); }
        }
    }
}
```

### Cancellation and graceful shutdown checklist
- Every loop takes the `stoppingToken`, and every await inside passes it on.
- Catch `OperationCanceledException` only **when** the token was cancelled. Anything else is a real error.
- Set `HostOptions.ShutdownTimeout` short (3–5 s). Long work must checkpoint, not block quit.
- Quit order:
  1. Hide the UI.
  2. `host.StopAsync()`: workers stop and the pipe server closes.
  3. Flush settings.
  4. `Log.CloseAndFlush()`.
  5. `Application.Shutdown()`.
- Velopack's `WaitExitThenApplyUpdates` waits for your process to exit. If shutdown hangs, the update never applies, which is another reason to keep the timeout short.
- Before Windows shuts down or the user signs out, WPF raises `Application.SessionEnding`. Flush settings there, because you may not get a full `StopAsync`.
- Never call `host.StopAsync().Wait()` or `.Result` **on the UI thread** if any worker marshals back to the UI with `InvokeAsync`: that is a classic deadlock. Await it, or run the stop on a thread-pool thread and pump with `Dispatcher` until it completes.

---

## 7. Tauri 2 equivalents

Checked against Tauri **2.12.7** (crate) / CLI **2.12.6**, released 2026-11-18.

| .NET concept | Tauri 2 |
|---|---|
| UI calls a background method | **Command**. `async fn` commands run as a separate task on Tauri's async runtime (`async_runtime::spawn`). **Sync commands run on the main thread** unless declared `#[tauri::command(async)]` |
| `BackgroundService` loop | `tauri::async_runtime::spawn(async move { loop { ... } })` in `setup` |
| `IProgress<T>` / events to UI | `app.emit("event", payload)` / `emit_to("label", ...)`. For **ordered, fast streams** use an `ipc::Channel<T>` passed into the command |
| DI singletons | `.manage(State)` + `tauri::State<'_, T>` in commands |
| Named-pipe server | `tokio::net::windows::named_pipe` (tokio, from memory) or the single-instance plugin for activation |
| Single-instance hand-off | `tauri-plugin-single-instance`: callback receives the second instance's `argv` and `cwd` in the first instance |
| Command permissions | Capabilities files (`src-tauri/capabilities/*.json`) list which windows may call which commands/plugins |

Not run — check before use.
```rust
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri::ipc::Channel;
use tokio::sync::Mutex;

#[derive(Default)]
struct AppState { active_profile: Mutex<Option<String>> }

#[derive(Clone, serde::Serialize)]
#[serde(tag = "event", content = "data")]
enum ExportEvent { Progress { pct: u8 }, Done { path: String } }

// Async command: owned args (String not &str) or return Result, because borrowed args aren't allowed in async commands
#[tauri::command]
async fn apply_profile(id: String, state: State<'_, AppState>, app: AppHandle) -> Result<(), String> {
    if !["gaming", "desktop"].contains(&id.as_str()) { return Err("unknown profile".into()); }  // whitelist
    *state.active_profile.lock().await = Some(id.clone());
    app.emit("profile-changed", id).map_err(|e| e.to_string())?;
    Ok(())
}

// Streaming progress through a Channel (ordered delivery)
#[tauri::command]
async fn export(on_event: Channel<ExportEvent>) -> Result<(), String> {
    for pct in (0..=100).step_by(10) {
        tokio::time::sleep(Duration::from_millis(50)).await;
        on_event.send(ExportEvent::Progress { pct }).map_err(|e| e.to_string())?;
    }
    on_event.send(ExportEvent::Done { path: "export.json".into() }).map_err(|e| e.to_string())?;
    Ok(())
}

pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .setup(|app| {
            let handle = app.handle().clone();
            // Background worker: periodic check, emits to the UI
            tauri::async_runtime::spawn(async move {
                let mut tick = tokio::time::interval(Duration::from_secs(6 * 60 * 60));
                loop {
                    tick.tick().await;
                    let _ = handle.emit("update-check", ());
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![apply_profile, export])
        .run(tauri::generate_context!())
        .expect("error while running app");
}
```
Not run — check before use.
```ts
import { invoke, Channel } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

const unlisten = await listen<string>('profile-changed', e => setProfile(e.payload));
await invoke('apply_profile', { id: 'gaming' });

const onEvent = new Channel<{ event: 'progress' | 'done'; data: any }>();
onEvent.onmessage = m => (m.event === 'progress' ? setPct(m.data.pct) : showDone(m.data.path));
await invoke('export', { onEvent });
```
- Using `tokio::sync::Mutex` (not `std::sync::Mutex`) across `.await` points, and calling `tokio::time` directly, assume tokio is a dependency. Tauri uses tokio internally, but add it to `Cargo.toml` yourself. That pattern isn't on the fetched pages (unverified there).
- **Every command is an IPC endpoint** callable from your webview. With remote content or an XSS bug, that means callable by an attacker. Validate args exactly as you would for a pipe, and restrict commands with capabilities.
- Note the JS side passes `{ id }` and `{ onEvent }`: Tauri converts camelCase JS keys to snake_case Rust argument names by default (`on_event`). A mismatch gives "missing required key" at runtime (**unverified** exact error text).
- Call `unlisten()` when the component unmounts, or listeners pile up on hot reload.

## 8. Electron equivalents

Checked against Electron **45.5.0** (2026-11-24, Chromium 156, Node 24.22). Electron's own security checklist rules (context isolation on, Node integration off in renderers) apply to every pattern below (general knowledge; check the current Electron security docs).

| .NET concept | Electron |
|---|---|
| UI calls a background method | Renderer `ipcRenderer.invoke('channel', args)` → main `ipcMain.handle('channel', handler)`; returns a Promise |
| Expose only some methods to the UI | `contextBridge.exposeInMainWorld('api', { applyProfile: id => ipcRenderer.invoke('apply-profile', id) })` in the **preload** script. Never expose `ipcRenderer` itself |
| Events to UI | `win.webContents.send('profile-changed', id)` → preload forwards to a callback |
| `BackgroundService` / worker process | `utilityProcess.fork('worker.js')` (a Node child process managed by Electron) talking over `MessagePort` / `postMessage` |
| Fast ordered stream | `MessageChannelMain` ports transferred to the renderer |
| Single instance | `app.requestSingleInstanceLock()` + `app.on('second-instance', (e, argv) => ...)` |

Not run — check before use.
```js
// preload.js (contextIsolation: true, sandbox: true)
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  applyProfile: (id) => ipcRenderer.invoke('apply-profile', String(id)),
  onProfileChanged: (cb) => {
    const h = (_e, id) => cb(id);
    ipcRenderer.on('profile-changed', h);
    return () => ipcRenderer.removeListener('profile-changed', h);   // unsubscribe
  },
});

// main.js
const { app, ipcMain } = require('electron');
const ALLOWED = new Set(['gaming', 'desktop']);
ipcMain.handle('apply-profile', async (event, id) => {
  // Validate the sender: only your own bundled page may call this.
  const url = new URL(event.senderFrame.url);
  if (url.protocol !== 'file:' && url.origin !== 'app://local') throw new Error('forbidden');
  if (typeof id !== 'string' || !ALLOWED.has(id)) throw new Error('unknown profile');
  await profiles.apply(id);
  event.sender.send('profile-changed', id);
});
```
- `ipcMain.handle` errors reach the renderer as a rejected Promise with the message wrapped (Electron prefixes it); don't put secrets in error messages.
- Arguments go through the **structured clone algorithm**: functions, DOM nodes and class instances with prototypes fail with "An object could not be cloned".
- The custom `app://` scheme check above assumes you registered one with `protocol.handle`; adjust to however you load your UI.

## 9. Cross-platform notes (macOS, Linux)

- **.NET named pipes on macOS/Linux** are implemented over **Unix domain sockets** in the temp directory (general knowledge). Byte mode works; `PipeTransmissionMode.Message`, `PipeSecurity` and `NamedPipeServerStreamAcl` are Windows-only and throw `PlatformNotSupportedException`. `CurrentUserOnly` is supported on Unix and restricts the socket to the owner (**unverified** detail of how it is enforced).
- macOS sandboxed apps (Mac App Store) can only use sockets inside their container or an app-group container (general knowledge, unverified details).
- There is no UAC on macOS/Linux. Privileged helpers are `SMAppService` launch daemons on macOS and `polkit` / systemd units on Linux; both are large topics and out of scope here. See [[macOS and Linux Packaging Basics]].
- For a cross-platform app, compare frameworks first: [[Cross-Platform Desktop Frameworks Compared]].

---

## Quick reference

| Task | API / setting |
|---|---|
| Same-user pipe server | `new NamedPipeServerStream(name, InOut, MaxAllowedServerInstances, Byte, Asynchronous \| CurrentUserOnly)` |
| Cross-privilege pipe server | `NamedPipeServerStreamAcl.Create(..., PipeSecurity)` + `PipeOptions.FirstPipeInstance` |
| Client connect with timeout | `NamedPipeClientStream.ConnectAsync(ms, ct)` → `TimeoutException` |
| Read exactly N bytes | `Stream.ReadExactlyAsync(buffer, ct)` (.NET 7+) |
| Frame header | `BinaryPrimitives.WriteInt32LittleEndian` / `ReadInt32LittleEndian` |
| JSON without reflection | `[JsonSerializable]` + `JsonSerializerContext` |
| Constant-time compare | `CryptographicOperations.FixedTimeEquals` |
| HMAC one-shot | `HMACSHA256.HashData(key, data)` |
| Elevate one action | `ProcessStartInfo { UseShellExecute = true, Verb = "runas" }`; user "No" = `Win32Exception` 1223 |
| Periodic work | `PeriodicTimer.WaitForNextTickAsync(ct)` |
| Job queue | `Channel.CreateBounded<T>(new BoundedChannelOptions(n) { SingleReader = true })` |
| Host shutdown time | `HostOptions.ShutdownTimeout` |
| Worker crash policy | `HostOptions.BackgroundServiceExceptionBehavior` (`StopHost` default, `Ignore`) |
| WPF UI thread | `Application.Current.Dispatcher.InvokeAsync` |
| WinUI UI thread | `DispatcherQueue.TryEnqueue` |
| Avalonia UI thread | `Dispatcher.UIThread.InvokeAsync` / `Post` |
| Sleep/resume, lock, display | `SystemEvents.PowerModeChanged`, `SessionSwitch`, `DisplaySettingsChanged` |
| Kill children with parent | Job Object + `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE` |
| Tauri command / event / stream | `#[tauri::command]`, `app.emit`, `tauri::ipc::Channel<T>` |
| Electron command / worker | `ipcMain.handle` + `contextBridge`, `utilityProcess.fork` |

## 10. IPC security checklist

- [ ] Pipe created with `CurrentUserOnly` **or** an explicit ACL: the server account gets `CreateNewInstance`, clients get `ReadWrite` only. Never `Everyone` or `Users`.
- [ ] Server creates its pipe early. Use `FirstPipeInstance` where squatting matters (elevated/service servers).
- [ ] Cross-privilege channels are authenticated (HMAC challenge with a secret not passed on the command line).
- [ ] Size cap checked **before** allocating. Read timeouts on every connection. Concurrency limited.
- [ ] Ops whitelisted, args typed and range-checked. Profile/service IDs are looked up, never used as paths.
- [ ] No exception messages, stack traces or file paths returned to clients.
- [ ] Elevated surface minimal and one-shot where possible. Helper binaries signed and installed in a non-user-writable folder if they run as SYSTEM.
- [ ] No localhost HTTP for privileged operations. If you need a browser bridge, use native messaging.
- [ ] The protocol is versioned. Old clients get a clean "unsupported version" error.
- [ ] Every IPC request is logged at Debug (op + result, no args with secrets).
- [ ] Fuzz test: feed random bytes, giant lengths, truncated frames and deep JSON to the server. It must not crash or hang ([[Property-Based Testing and Fuzzing]]).
- [ ] Tauri: capabilities restrict each window to the commands it needs. Electron: `contextIsolation` on, sender URL checked in every `ipcMain.handle`.

## 11. Errors and fixes

| Symptom / error text | Likely cause | Fix |
|---|---|---|
| `UnauthorizedAccessException` connecting ("Access to the path is denied") | Elevation mismatch with `CurrentUserOnly`, or the ACL excludes the user | Same elevation for both, or an explicit ACL for cross-privilege |
| `UnauthorizedAccessException` **creating** the server | Another process (an old instance, or a squatter) already owns the name with a stricter ACL | Find it with Sysinternals `pipelist`/Process Explorer. Use per-user names; for helpers, `FirstPipeInstance` and refuse to run |
| `TimeoutException` on `Connect` | Server not running, a different pipe name (user SID/session in the name?), or all instances busy | Log both names. Raise `MaxConcurrentClients`. Show "app not responding" |
| `IOException: All pipe instances are busy` (`ERROR_PIPE_BUSY`, 231) | `maxNumberOfServerInstances` too low, or leaked server streams | Use `MaxAllowedServerInstances`. Dispose each stream in `finally` |
| `IOException: Pipe is broken` (`ERROR_BROKEN_PIPE`, 109) on write | The other side closed mid-conversation | Treat as disconnect: end the session cleanly, client reconnects |
| `InvalidOperationException: Pipe hasn't been connected yet` | Read/write before `WaitForConnectionAsync` / `ConnectAsync` completed | Await the connect; check `IsConnected` |
| `PlatformNotSupportedException` on macOS/Linux | `PipeSecurity`, `NamedPipeServerStreamAcl` or Message mode used | Byte mode + framing; ACL code behind `OperatingSystem.IsWindows()` |
| Server reads garbage lengths | Client wrote without framing, or mixed text writes | Use the framing helpers on both sides |
| Hangs forever on read | No timeout; client died mid-frame | Linked `CancellationTokenSource` with `CancelAfter` |
| App won't quit, stays in Task Manager | A worker ignores the token, or a foreground thread is alive | Pass tokens everywhere, `ShutdownTimeout`, `IsBackground = true` for raw threads |
| App freezes on Quit | `host.StopAsync().Wait()` on the UI thread while a worker awaits `InvokeAsync` | Await `StopAsync`; never block the UI thread on it |
| First window appears seconds late | A `BackgroundService` does sync work before its first await | `await Task.Yield()` at the top of `ExecuteAsync` |
| Worker silently stopped | It threw with `BackgroundServiceExceptionBehavior.Ignore` | Catch and log inside the loop |
| `InvalidOperationException: The calling thread cannot access this object because a different thread owns it` | A worker touched WPF UI | `IUiDispatcher.InvokeAsync` |
| `COMException 0x8001010E (RPC_E_WRONG_THREAD)` in WinUI 3 | Property change or UI call off the UI thread | `DispatcherQueue.TryEnqueue` |
| Second instance's "show" only flashes the taskbar | Foreground lock: the running instance isn't allowed to steal focus | Client calls `AllowSetForegroundWindow(serverPid)` before sending |
| `Win32Exception (1223)` launching helper | User clicked No on UAC | Tell the user the action needs admin; don't retry automatically |
| `SystemEvents` events never fire | No message pump (console helper, service) | Subscribe from the UI process, or use WMI/service control notifications |
| `FileSystemWatcher` misses changes | Internal buffer overflow (`Error` event) | Raise `InternalBufferSize` to 64 KB, rescan on `Error` |
| Memory grows over days | Static `SystemEvents` subscriptions, unbounded channel, growing log scopes | Unsubscribe, bounded channel, profile with `dotnet-counters` ([[Profiling CPU and Memory]]) |
| Orphan worker processes after a crash | No Job Object | `KILL_ON_JOB_CLOSE` job |
| Tauri: UI freezes during a command | Sync command doing slow work on the main thread | Make it `async` or `#[tauri::command(async)]` |
| Tauri: async command won't compile with `&str` / `State` | Borrowed args in async commands | Owned types, or return `Result<_, _>` |
| Tauri: command call rejected as not allowed | Command/plugin not granted in the window's capability file | Add the permission to `src-tauri/capabilities/*.json` (exact error text **unverified**) |
| Electron: "An object could not be cloned" | Non-cloneable value (function, class instance) sent over IPC | Send plain JSON-able objects |
| Electron: `window.api` undefined | Preload not loaded, or `contextIsolation` off and `exposeInMainWorld` not used | Set `webPreferences.preload`, keep isolation on |

## Worked example
**Goal:** let a reading-list browser extension send "save this page" to a desktop notes app, which files it in a Reading list note. The browser starts a small **native messaging host** process; that host relays each request to the running desktop app over the same-user named pipe from section 3. The host never touches the notes store itself.

```text
Browser extension ──stdin/stdout (Chrome native messaging)──> notes-host.exe ──named pipe (CurrentUserOnly)──> Notes desktop app (notes store)
```

**Step 1 — know the browser's framing.** Chrome-family native messaging uses a 32-bit length in native byte order (little-endian on Windows) followed by UTF-8 JSON. Messages from the host to the browser are limited to 1 MB.

**Step 2 — write the host as a tiny console app** that validates and relays, with no storage code in it.

Not run — check before use.
```csharp
// src/Notes.Host/Program.cs  (OutputType Exe, net10.0-windows)
using System.Buffers.Binary;
using System.IO.Pipes;
using System.Text.Json;

const int MaxFromBrowser = 64 * 1024;           // our own cap, far below the browser's limit
using var stdin = Console.OpenStandardInput();
using var stdout = Console.OpenStandardOutput();

while (await ReadFrameAsync(stdin, MaxFromBrowser) is { } json)
{
    var req = JsonSerializer.Deserialize<HostRequest>(json);
    HostResponse resp;
    if (req is null || req.Type is not ("save" or "status") || req.Url is null || !IsHttpsUrl(req.Url)
        || req.Url.Length > 2048 || req.Title is { Length: > 300 })
        resp = new HostResponse("error", "bad-request");
    else
        resp = await RelayToAppAsync(req);       // uses the section 3 client: pipe name + framing helpers
    await WriteFrameAsync(stdout, JsonSerializer.SerializeToUtf8Bytes(resp));
}

static bool IsHttpsUrl(string s) =>
    Uri.TryCreate(s, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps && string.IsNullOrEmpty(u.UserInfo);

static async Task<byte[]?> ReadFrameAsync(Stream s, int max)
{
    var len = new byte[4];
    if (await s.ReadAtLeastAsync(len, 4, throwOnEndOfStream: false) < 4) return null;   // browser closed
    int n = BinaryPrimitives.ReadInt32LittleEndian(len);
    if (n <= 0 || n > max) return null;          // refuse before allocating
    var buf = new byte[n];
    await s.ReadExactlyAsync(buf);
    return buf;
}

static async Task WriteFrameAsync(Stream s, byte[] body)
{
    var len = new byte[4];
    BinaryPrimitives.WriteInt32LittleEndian(len, body.Length);
    await s.WriteAsync(len); await s.WriteAsync(body); await s.FlushAsync();
}

record HostRequest(string Type, string? Url, string? Title);
record HostResponse(string Type, string? Detail);
```
(`RelayToAppAsync` is the pipe client from section 3 with a 2-second connect timeout; if the app isn't running it returns `{"type":"offline"}` so the extension can queue the page and retry.)

**Step 3 — the desktop app's pipe handler whitelists two verbs.** `status` returns ready/busy. `save` takes the URL and title, stores them as plain text in the Reading list note and returns only `ok` or an error code; it never opens, fetches or renders the URL, and it never returns note content to the extension. The first `save` from a new extension ID is confirmed in the app's own UI.

**Step 4 — register the host** under `HKCU\Software\Google\Chrome\NativeMessagingHosts\<name>` (and the Edge/Firefox equivalents) pointing at a manifest JSON with `allowed_origins` set to your extension ID only. Registration paths per browser are in the browser vendors' docs; see [[Browser Extensions Build Guide]].

**Step 5 — test the failure paths:** app not running, oversize frame, garbage JSON, an `http://` or `file://` URL, a 300+ character title with Markdown and HTML in it, and a second extension ID. Each must return an error frame or close, never crash or hang.

**Focus-timer tray app variant:** the same pattern without a browser: a `focustimer.exe --start 25` command line from a Stream Deck forwards over the single-instance pipe (section 3, "Single-instance hand-off flow").

## What great looks like

| Area | Acceptance bar |
|---|---|
| Boundaries | Each process has one job (UI, elevated helper, watcher); IPC contracts are versioned and documented |
| Security | Named pipes have explicit ACLs (current user only, or the specific service SID); the elevated side validates every message against an allow-list; no arbitrary paths or command lines accepted |
| Robustness | Clients reconnect with backoff; message size limits; timeouts on every call; a crashed helper is restarted or reported, never silently missing |
| Lifecycle | Background workers start after first render, stop cleanly on exit and session end, and pause when the machine sleeps or the session locks if appropriate |
| Observability | `SessionId` passed across processes so logs line up; each process logs to its own file |
| Cross-stack | Tauri sidecars and Electron utility processes follow the same rules (validated input, least privilege) |
| Resource use | Idle CPU 0%; no polling loops faster than needed; event-driven where the OS offers events |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| A named pipe with default security that any local process can connect to | `PipeSecurity` / `PipeOptions.CurrentUserOnly` and validate the client |
| Running the whole app elevated to do one admin task | A small signed helper with a narrow command set, or a service |
| Passing shell command strings from UI to an elevated helper | Typed messages with allow-listed operations and validated arguments |
| Using `Thread.Sleep` loops for background work | `BackgroundService` + `PeriodicTimer` + cancellation |
| WCF or .NET Remoting for new code | Named pipes with JSON/MessagePack, gRPC over named pipes, or StreamJsonRpc |
| Electron `nodeIntegration` in renderers to "simplify IPC" | `contextBridge` preload with minimal `ipcRenderer.invoke` calls |
| Forgetting to cancel workers on shutdown | Pass the host's stopping token; await completion with a timeout |

## Pitfalls

- **Using `CurrentUserOnly` for the elevated helper.** It silently refuses the medium-integrity UI. Use the explicit-ACL server in section 5.
- **Granting `Users` or `Everyone` on a pipe "to make it work".** Any process of any user can then talk to your SYSTEM service. Grant the one interactive user SID.
- **Passing the shared secret or a file path on the helper's command line.** Other same-user processes can read command lines. Pass a pipe name only.
- **Trusting the pipe owner check to spot an impostor.** All instances share the first instance's descriptor; authenticate the channel.
- **No size cap before allocation.** A 2 GB length header becomes a 2 GB allocation and an out-of-memory crash.
- **`BackgroundServiceExceptionBehavior.Ignore` without try/catch in the loop.** The worker dies silently on the first exception.
- **Touching UI from workers because "it worked in testing".** WPF tolerates some cross-thread property changes; collections and WinUI don't.
- **Long `ShutdownTimeout`.** Users see the tray icon linger, Velopack can't apply updates, and Windows may kill you at sign-out anyway.
- **Polling the process list every 500 ms** for game detection. Poll every 5–10 s and only while auto-profiles are on.
- **Localhost HTTP "because it's easy".** Web pages can reach it via DNS rebinding.
- **Electron/Tauri: exposing a generic "run command" or "read file" bridge** to the web UI. Expose specific, validated functions.

## Testing

- **Unit:**
  - `PipeFraming` round-trips at 0, 1, 64 KB and 64 KB+1 (rejected).
  - The handler rejects unknown ops and bad args.
  - The work queue serialises jobs and propagates exceptions.
- **Integration:** start `PipeServer` in-process on a random pipe name, connect a `PipeClient`, exercise every op, and kill the client mid-frame. The server must recover. ([[Integration Tests with SQLite and Testcontainers]] has the in-process host pattern.)
- **Cross-privilege:** on a clean VM as a standard user, approve UAC for the helper. Check that a medium-integrity client without the secret is refused.
- **Shutdown:** Quit while an export runs. The app must exit within `ShutdownTimeout`, and the export must checkpoint or cancel cleanly.
- **Soak:** run 72 h with the update worker on a 1-minute test interval and the game watcher on. Memory and handle count should stay flat (Task Manager > Details > Handles column).
- **Seams:** wrap `SystemEvents`, the clock and the process list behind interfaces so view models and workers are testable ([[Test Doubles Mocking and OS Seams]]).

## Key takeaways
- **Named pipes + length-prefixed JSON** for anything between your own processes. **Args + exit code** for one-shot elevated actions. Avoid localhost HTTP for anything privileged.
- `CurrentUserOnly` checks the user **and elevation**: perfect for same-level IPC, unusable across UAC. Cross-privilege needs an explicit ACL, `CreateNewInstance` for the server only, and channel authentication.
- Host the desktop app with the Generic Host. Background work is a `BackgroundService` using `PeriodicTimer` or a bounded `Channel`, with tokens everywhere and a short shutdown timeout.
- Marshal to the UI with an `IUiDispatcher` abstraction (Dispatcher for WPF, DispatcherQueue for WinUI, `Dispatcher.UIThread` for Avalonia). It keeps view models testable.
- Tauri: async commands are spawned tasks, `emit` handles broadcast, `Channel` handles ordered streams, and every command is an attack surface to validate. Electron: `ipcMain.handle` behind `contextBridge`, sender checked.

## Feature ideas to reuse
- **CLI verbs over the pipe** (`MyUtility.exe --profile gaming`, `--status --json`). This gives you Stream Deck, AutoHotkey and Task Scheduler integration for free (see [[Stream Deck and OBS Plugins Build Guide]]).
- A `--status --json` verb that prints the running instance's state, useful for support and for power users' scripts.
- A crash-isolated worker process for parsing untrusted files (game configs, imported archives), connected by anonymous pipes inside a kill-on-close job.
- A "Background activity" page in Settings listing each worker, its last run, last result and next run, with a "Run now" button.
- A work-queue history (last 20 jobs with duration and outcome) in Copy diagnostics.
- Pause all background work while a full-screen game runs (`QuietMode`) or on battery saver.
- Session-lock auto-lock for apps with sensitive data (authenticators, encrypted notes) via `SystemEvents.SessionSwitch`.

## FAQ
**Named pipe, gRPC or localhost HTTP between my own processes?** A named pipe with length-prefixed JSON. gRPC is heavy for two local processes, and localhost HTTP can be reached by web pages (DNS rebinding), so never use it for privileged actions.

**Why does `CurrentUserOnly` reject my elevated helper?** It requires the same user **and** the same elevation. Across UAC use the explicit-ACL server and HMAC challenge in section 5.

**Service or elevated helper?** A one-shot elevated helper with args + exit code for occasional admin actions; a service only for work that must run without the user or before logon. Table in section 5.

**How do background workers update the UI?** Through an `IUiDispatcher` that wraps the WPF `Dispatcher` or WinUI `DispatcherQueue`. Workers never touch UI objects directly.

**How do I stop a worker dying silently?** Wrap each loop iteration in try/catch with logging, and leave `BackgroundServiceExceptionBehavior` at `StopHost` while developing so bugs surface.

**How often should the game watcher poll?** Every 5–10 seconds, and only while auto-profiles are on; or use event-driven sources (section 6, pattern 3). Polling every 500 ms wastes battery for no benefit.

**What shutdown timeout should I use?** 3–5 seconds. Longer timeouts leave the tray icon lingering and block Velopack from applying updates.

**Is Tauri's command system safer than a pipe?** It is still an attack surface: anything the web UI can call must validate input, and capabilities should list only what each window needs.

## Unverified / changes fast

- StreamJsonRpc API and current maintenance status.
- WMI `Win32_ProcessStartTrace` requiring admin.
- Exact Job Object struct layouts (generate with CsWin32 to be safe).
- `GetNamedPipeServerProcessId` usage from .NET (Win32 function exists; wrapper not checked).
- How `CurrentUserOnly` is enforced on Unix domain sockets.
- Avalonia 12 Dispatcher API changes (`GetTask()` still present?).
- Tauri capability-denied and "missing required key" error texts; tokio named-pipe API names.
- Electron security defaults and error-message prefixing for `ipcMain.handle`; versions change every 8 weeks (45.5.0 checked 2026-11-24).
- Tauri 2.12.x is current as of 2026-11-18; plugin APIs can change between minors.

## Real-world references
- [[Reference Repos - Security and Password Apps]] — KeePassXC's browser proxy and Bitwarden's desktop native messaging are real native-messaging bridges worth reading before you ship one (same host-plus-pipe shape as the worked example, with stricter rules because they handle secrets).
- [[Reference Repos - Windows Desktop Apps]] — PowerToys' runner and module processes talk over named pipes.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — process splits between UI, helper and service.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — local IPC and extension-bridge bugs in shipped password managers.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] and [[Secure Coding Quick Checks by Stack]] — Build Kit recipes for ACLs, Job Objects and input validation.
- [[Concurrency Models - .NET, TypeScript, Python and Luau]] — channels, `PeriodicTimer` and cancellation in more depth.
- Named pipes in .NET: https://learn.microsoft.com/en-us/dotnet/standard/io/how-to-use-named-pipes-for-network-interprocess-communication
- Worker services and `BackgroundService`: https://learn.microsoft.com/en-us/dotnet/core/extensions/workers
- Chrome native messaging: https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging

## Sources
- https://learn.microsoft.com/en-us/dotnet/api/system.io.pipes.pipeoptions — `CurrentUserOnly`, `FirstPipeInstance` (checked before 2026-11)
- https://learn.microsoft.com/en-us/dotnet/api/system.io.pipes.namedpipeserverstream.maxallowedserverinstances — instance limit
- https://learn.microsoft.com/en-us/aspnet/core/grpc/interprocess-namedpipes — squatting guidance, `CreateNewInstance` only for server, `CurrentUserOnly` default in Kestrel
- https://learn.microsoft.com/en-us/dotnet/core/extensions/windows-service — hosting a .NET worker as a Windows service
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-allowsetforegroundwindow — foreground hand-off
- https://v2.tauri.app/develop/calling-rust/ — commands, async commands, owned args
- https://v2.tauri.app/develop/calling-frontend/ — events and `ipc::Channel`
- https://v2.tauri.app/plugin/single-instance/ — single-instance plugin
- https://v2.tauri.app/release/ — tauri 2.12.7 / CLI 2.12.6 on 2026-11-18 (checked 2026-11)
- https://releases.electronjs.org/ — Electron 45.5.0, 2026-11-24, Chromium 156 (checked 2026-11)
- https://avaloniaui.net/blog/avalonia-12 — Avalonia 12 (2026-04-07): new Dispatcher APIs, BinaryFormatter removed, targets .NET 10 (checked 2026-11)
- https://docs.velopack.io/reference/cs/Velopack/UpdateManager — `WaitExitThenApplyUpdates`
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 LTS to 2028-11-14, .NET 11 STS released 2026-11-10, .NET 8/9 ended 2026-11-10 (checked 2026-11)

## Related
- [[Tray Startup Single Instance and Hotkeys]] — the mutex half of single instance
- [[Notifications Settings Logging and System Integration]] — elevation, services, logging
- [[MVVM and Dependency Injection]] — Generic Host and view models
- [[Concurrency Models - .NET, TypeScript, Python and Luau]] — tasks, channels, actors in depth
- [[Event-Driven Design Inside an App]] — in-process messaging
- [[Local Data Storage and Encryption]] — what the workers read and write
- [[Auto-Update Options]] — the update worker's `UpdateManager` calls
- [[Game Detection and Per-Game Profiles]] — the game watcher use case
- [[Native Interop - P-Invoke, C++ and Native AOT]] — Job Object and Win32 interop
- [[Cross-Platform Desktop Frameworks Compared]] — Tauri vs Electron vs Avalonia
- [[Secure Auto-Update and Supply-Chain Safety]] — why helper binaries must be signed and protected
- [[From Zero to Shipped Walkthrough]]
