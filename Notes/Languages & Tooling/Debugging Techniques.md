---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, debugging]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "A debugging toolbox for Windows app makers from cheapest to heaviest: breakpoints in VS/VS Code/Rider, logging, dumps with dotnet-dump, WinDbg and Time Travel Debugging, ProcMon, plus how to debug Node/TS, Rust, Python and Luau."
use-when: ["a bug you can reproduce but don't understand", "a crash or hang on a user's machine", "an async deadlock or UI freeze in WPF/WinUI", "a native crash in your own or a vendor DLL", "debugging a TypeScript, Rust, Python or Luau project", "writing a minimal repro for a bug report"]
stack: [csharp, dotnet, wpf, cpp, rust, typescript, node, python, luau, windbg]
level: intermediate
verified: 2026-11-27
---

# Debugging Techniques

A toolbox from cheapest to heaviest: the debugger, logging, dumps, WinDbg. Crash *reporting* services are covered in [[Desktop Testing Crash Reporting and CI]] and [[Analytics Crash Reporting and Experiments]]. App logging setup is in [[Notifications Settings Logging and System Integration]]. Triage of incoming bug reports is in [[Bug Triage Repro and Crash Dumps]]. Performance problems go to [[Profiling CPU and Memory]].

> [!summary] TL;DR
> - Follow the loop: **reproduce → shrink → hypothesise → fix + guard → explain**. `git bisect` is the fastest way to shrink a regression.
> - Conditional breakpoints, tracepoints and **break when thrown** replace most `Console.WriteLine` debugging. Every IDE (VS, VS Code, Rider) has them.
> - On users' machines, **structured logs + a "copy diagnostics" button** are your debugger. Redact secrets, and test the redaction.
> - `dotnet-dump` (`clrstack -all`, `pe`, `dumpheap -stat`, `gcroot`, `syncblk`) handles most hangs, crashes and leaks without WinDbg. WinDbg (plus **Time Travel Debugging**) is for native crashes and injected DLLs.
> - **Archive the PDBs for every release**, or dumps from the field are close to useless.
> - Other languages: Node `--inspect` + Chrome DevTools, Rust with the MSVC debugger or CodeLLDB, Python `breakpoint()`/debugpy, Luau with the Studio debugger.

## Use this note when

- You have a bug and want a method, not guesses.
- An app hangs, crashes, or behaves differently on a user's PC.
- You need to read a crash dump or attach to a process.
- **Read instead:** [[Profiling CPU and Memory]] if it's slow rather than wrong; [[Native Interop - P-Invoke, C++ and Native AOT]] for interop-specific exceptions; [[Anti-Cheat Compatibility Checklist]] if it only fails with a game running; [[Studio Workflow, Tooling and Testing]] for Roblox Studio specifics.

## The loop

1. **Reproduce.** Write down exact steps, the build, the OS, the DPI, the monitors. No repro means collect more data (logs, dump) first.
2. **Shrink.** Find the smallest input or the fewest steps. `git bisect` finds the commit that introduced it.
3. **Hypothesise**, then pick the cheapest experiment that could prove it wrong.
4. **Fix + guard.** Add a test or an assertion that would have caught it.
5. **Explain.** If you can't explain *why* the fix works, you may only have hidden the bug.

Two rules that save hours: change **one** thing per experiment, and write down each hypothesis and result (a scratch note is enough). When you're stuck for 30 minutes, explain the problem out loud or to an AI assistant from the start; the gap in your story is usually the bug.

### Minimal repro template

Use this for your own notes, for GitHub issues on libraries, and as the prompt for an AI assistant.

Not run — check before use.
```text
Title: <one line: what breaks, where>
Version: MyApp 1.4.0 (commit abc1234), .NET 10.0.x, Windows 11 24H2 build <n>
Hardware/setup: 2 monitors (150% + 100% DPI), NVIDIA driver <x>
Steps:
  1. Fresh install, default settings
  2. Open Snippets, click Import, pick attached snippets.json
Expected: 3 snippets listed
Actual: app freezes; CPU 0%
Frequency: 10/10 on this PC, 0/10 on dev PC
Smallest input: attached snippets.json (2 KB)
Logs/dump: logs-2026-11-27.zip, hang.dmp (Heap)
Already tried: clean settings folder (still fails), older build 1.3.2 (works) -> regression
```

## Breakpoints beyond F9 (Visual Studio; VS Code and Rider have equivalents)

| Type | How | Use it for |
|---|---|---|
| **Conditional** | Right-click the breakpoint → Conditions → `snippet.Title == "Signature"` | A bug on the 500th iteration |
| **Hit count** | Conditions → Hit Count `>= 100` | Loops |
| **Tracepoint / logpoint** | Actions → log a message like `{snippetId} at {DateTime.Now:O}` and continue | "printf debugging" without recompiling |
| **Function breakpoint** | Debug → New Breakpoint → Function `MyApp.Core.Scanner.Scan` | Code you can't easily open |
| **Data breakpoint** | Break when a value changes (supported for .NET in VS, from general knowledge) | "Who set this to null?" |
| **Dependent breakpoint** | Only enabled after another breakpoint has been hit | Noisy shared code |
| **Break on exception thrown** | Exception Settings → tick the CLR exception type | Exceptions that are caught and swallowed somewhere |
| **Code** | `System.Diagnostics.Debugger.Break();` / `Debugger.Launch()` | Startup code, services, child processes |

### Same features in the other IDEs

| Feature | Visual Studio 2026 | VS Code | Rider |
|---|---|---|---|
| Conditional / hit count | Breakpoint → Conditions | Right-click gutter → Add Conditional Breakpoint (expression, hit count) | Right-click breakpoint → Condition / Pass count |
| Logpoint | Actions → log message | Add Logpoint (`{expr}` interpolation) | "Log evaluated expression", untick Suspend |
| Break on thrown | Exception Settings window | Run and Debug → Breakpoints → "All exceptions" / "Uncaught" (C# Dev Kit and most adapters) | Run → View Breakpoints → .NET Exception Breakpoints |
| Async view | Parallel Stacks (Tasks), Tasks window | Call stack shows async frames (limited) | Parallel Stacks tool window |
| Attach to process | Debug → Attach (`Ctrl+Alt+P`) | `"request": "attach"` in `launch.json` / "Attach to .NET process" | Run → Attach to Process |
| Edit and continue / Hot Reload | Yes | Yes for C# with Dev Kit (limits apply) | Yes |

Feature names in VS Code and Rider are from general knowledge (**unverified** wording).

Make objects readable in the debugger:

Not run — check before use.
```csharp
[DebuggerDisplay("{Title} ({Minutes} min) streak={Streak}")]
public sealed record Habit(string Title, int Minutes, int Streak);
```

Async: **Debug → Windows → Parallel Stacks** (Tasks view) shows which awaits are stuck. A UI freeze with the main thread blocked in `.Result`/`.Wait()` is the classic deadlock.

### First-chance vs second-chance exceptions

- A **first-chance** exception is raised the moment code throws, before any `catch` runs. The Output window prints "Exception thrown: …" for each. Lots of them during normal use means exceptions are used for control flow (slow, and they hide real errors).
- A **second-chance** (unhandled) exception means nothing caught it, and the process is about to die. This is where crash dumps come from.
- Turn on **break when thrown** for one exception type at a time (for example `System.IO.IOException`) to find the swallowed one without drowning in noise.

### Hot Reload limits

Hot Reload and Edit and Continue are great for XAML tweaks and method bodies. They usually **can't** apply: changing a method signature, adding fields to a struct, changing generic type parameters, edits inside lambdas in some cases, or anything in native code. When Hot Reload says "rude edit", restart instead of trusting the half-applied state. Exact limits change per release (**unverified** list).

## Logging-driven debugging

For bugs on users' machines, logs are your debugger.

| Practice | Detail |
|---|---|
| Structured logs | `log.LogInformation("Applied {Level} to {Display}", level, display)`, not string concatenation |
| Levels | `Debug` locally. `Information` for user-visible actions. `Warning` for recovered problems. `Error` with the exception |
| Context on startup | App version, OS build, .NET runtime, DPI, monitor count, GPU vendor. Never secrets, tokens or user content |
| Location | `%LOCALAPPDATA%\YourApp\logs\`, rolling daily, capped size |
| Correlation | One `operationId` per user action, so all the lines for one click can be found |
| "Copy diagnostics" button | Zips the logs + `settings.json` (redacted) for support emails |
| Global handlers | `AppDomain.CurrentDomain.UnhandledException`, `TaskScheduler.UnobservedTaskException`, WPF `DispatcherUnhandledException`. Log first, then show a friendly dialog |
| Verbose switch | A hidden setting or `--verbose` flag that raises the level to `Debug` for one run |

For an app that handles secrets (a 2FA authenticator, a file encryptor, a bot holding API tokens), add a **redaction test**: a unit test that runs a fake operation with canary values and asserts that no secret strings appear in the log output.

Not run — check before use.
```csharp
[Fact]
public void Logs_never_contain_secrets()
{
    var sink = new InMemorySink();                       // your test logger provider
    var app = TestAuthenticator.Create(sink, unlockPin: "CANARY-PIN-123");
    app.AddAccount("site", "user", "CANARY-SECRET-456");   // TOTP seed
    app.Lock();

    var all = string.Join("\n", sink.Messages);
    Assert.DoesNotContain("CANARY-PIN-123", all);
    Assert.DoesNotContain("CANARY-SECRET-456", all);
}
```

### Event Tracing for Windows (ETW) and EventSource

For timing-sensitive bugs where a log file would change the timing, emit events through an `EventSource` (or `System.Diagnostics.Metrics` / `Activity`) and record them with `dotnet-trace` or PerfView. They cost almost nothing when nobody is listening. See [[Profiling CPU and Memory]] for the collection commands.

## Dumps: a snapshot of a dead or hung process

### Capture

| Method | Command / steps | Notes |
|---|---|---|
| **dotnet-dump** (verified) | `dotnet tool install -g dotnet-dump` → `dotnet-dump ps` → `dotnet-dump collect -p <pid> --type Heap -o hang.dmp` | Types: `Full` (default, biggest), `Heap`, `Mini`, `Triage` (PII removed) |
| Without installing (.NET 10) | `dnx dotnet-dump collect -p <pid>` | See [[Modern CSharp Cheat Sheet]] |
| Task Manager | Details → right-click the process → Create dump file | Built in, full dump |
| ProcDump (Sysinternals) | `procdump -ma -e <pid>` (full dump on the first unhandled exception) | Flags from general knowledge |
| ProcDump on a hang | `procdump -ma -h <pid>` (dump when a window stops responding) | Flag from general knowledge (**unverified**) |
| Automatic dump on crash (.NET) | Set the `DOTNET_DbgEnableMiniDump=1` environment variable, plus the type and path variables (see Microsoft's "collect dumps on crash" page) | Variable names from general knowledge |
| Windows Error Reporting LocalDumps | Registry key `HKLM\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps\YourApp.exe` with `DumpType=2` (full) | From general knowledge. Useful on a tester's PC. Needs admin |

Privacy: a full or heap dump contains whatever was in memory, which for an app that handles secrets (an authenticator, a file encryptor, anything holding tokens) can mean decrypted data. Ask testers for `Triage` dumps or dumps taken with test data only, and never upload user dumps to third-party services. See [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

### Analyse with dotnet-dump (no WinDbg needed)

Not run — check before use.
```text
dotnet-dump analyze hang.dmp
> clrthreads             managed threads
> clrstack -all          all managed stacks (look for Monitor.Enter / .Result / Wait)
> pe -lines              the exception that killed the app, with line numbers
> dumpheap -stat         biggest types on the heap (memory leaks)
> dumpheap -type MyApp.Core.Habit
> gcroot <address>       WHY an object is still alive
> syncblk                lock owners and waiters (deadlocks)
> dumpasync              async state machines on the heap
> parallelstacks         merged stacks like the VS Parallel Stacks window
> analyzeoom             details of the last OutOfMemory
```

Memory leak workflow: dump at baseline, use the app, dump again, compare `dumpheap -stat`, then `gcroot` an instance of the type that grew.

Open dumps in **Visual Studio** too: File → Open → the `.dmp` → "Debug with Managed Only". You get the normal debugger UI on a frozen process. It needs the matching **PDBs**, so archive them for every release.

## WinDbg basics

Install: `winget install Microsoft.WinDbg` (update: `winget upgrade Microsoft.WinDbg`). For modern .NET, the SOS extension ships with WinDbg and dotnet-dump. The `dotnet-sos` tool installs it for older debuggers.

| Command | Does |
|---|---|
| `.symfix` then `.reload` | Use Microsoft's symbol server, reload symbols |
| `.sympath+ C:\symbols\MyApp\1.4.0` | Add your own PDBs |
| `!analyze -v` | Automatic crash triage (well-known command, not re-checked here) |
| `.ecxr` then `k` | Switch to the exception context, show the native stack |
| `~*k` | Native stacks of all threads |
| `lm` | Loaded modules (spot a third-party DLL injected by an overlay or antivirus) |
| `!clrstack`, `!pe`, `!dumpheap -stat`, `!gcroot` | SOS commands, same as in dotnet-dump |
| `g`, `bp module!func`, `q` | Go, breakpoint, quit (live debugging) |
| `sxe ld:vendor.dll` | Break when a module loads (from general knowledge) |
| `dx @$curprocess.Threads` | Data-model view of threads (from general knowledge) |

When WinDbg beats Visual Studio: native crashes in your C++/Rust DLL, an access violation inside a vendor GPU SDK, a crash caused by injected DLLs, or analysing dumps from users.

### Time Travel Debugging (TTD)

TTD records a process's execution so you can step **backwards** in WinDbg. It's the best tool for "memory got corrupted somewhere before the crash" and for heisenbugs you can reproduce only occasionally.

- In WinDbg: File → Launch executable (advanced) → tick **Record with Time Travel Debugging**, or attach to a running process with recording on. It needs admin rights.
- In the trace: `g-` runs backwards to the previous breakpoint, `t-`/`p-` step back, `!tt 50` jumps to 50% of the trace, and a data breakpoint (`ba w4 <address>`) plus `g-` finds the last write to a corrupted value.
- Traces are large (gigabytes for a few seconds) and slow the app down a lot. Record the shortest window possible.
- Command details are from general knowledge (**unverified**); check Microsoft's TTD docs.

## Watching the process from outside

| Tool | Shows | Use it for |
|---|---|---|
| **Process Monitor** (Sysinternals) | Every file, registry, process and thread event | "File not found" that only happens on some PCs, settings written to the wrong place, antivirus locking your file. Filter by process name, then look for `NAME NOT FOUND`, `ACCESS DENIED`, `SHARING VIOLATION` |
| **Process Explorer** | Handles, loaded DLLs, threads with stacks, GPU use | Which DLLs got injected into your app, who holds a handle to your file |
| **DebugView** | `OutputDebugString` output from any process | Logs from a release build without a debugger |
| **Event Viewer** → Windows Logs → Application | .NET Runtime and Application Error entries | First look at a crash a user reports (faulting module, exception code) |
| `Get-WinEvent` | Same, scriptable | `Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='.NET Runtime'} -MaxEvents 5` |

## Debugging in other languages

### TypeScript / Node

- `node --inspect-brk dist/cli.js` (or `--inspect`) then open `chrome://inspect` in Chrome/Edge, or use VS Code's built-in JavaScript debugger ("JavaScript Debug Terminal" debugs anything you run in it).
- Source maps: emit them (`"sourceMap": true`, or the bundler's equivalent) so breakpoints land on `.ts` lines.
- Running `.ts` directly with Node's type stripping works with the debugger too. See [[JavaScript Runtimes - Node, Bun and Deno]].
- Browser extensions: inspect the service worker from `chrome://extensions` → "Inspect views"; content scripts debug in the page's DevTools under the extension's context. See [[Browser Extensions Build Guide]].
- `debugger;` in code acts like `Debugger.Break()` when DevTools is open.

### Rust

- On Windows MSVC targets, Visual Studio or the VS Code `cppvsdbg` debugger (C/C++ extension) reads the PDBs Rust emits. **CodeLLDB** is the other common VS Code option and has nicer Rust pretty-printing.
- `RUST_BACKTRACE=1` (or `full`) prints a stack trace on panic. Set `$env:RUST_BACKTRACE = '1'` in PowerShell.
- `dbg!(expr)` prints the file, line and value and returns the value, so it can wrap any expression.
- Release builds with `debug = true` (or `debug = "line-tables-only"`) in `[profile.release]` give readable stacks without losing optimisation. Keep `strip = true` only for the shipped copy and archive the PDB.
- Panics across an FFI boundary into C# are undefined behaviour; catch them with `std::panic::catch_unwind` in exported functions. See [[Rust for App Developers]].

### Python

- `breakpoint()` drops into `pdb` (commands: `n` next, `s` step, `c` continue, `p expr`, `l` list, `w` where, `q` quit). `python -m pdb script.py` starts under the debugger.
- VS Code's Python extension uses **debugpy**. To attach to a script started elsewhere: `python -m debugpy --listen 5678 --wait-for-client script.py`, then attach from VS Code.
- `python -X faulthandler script.py` prints the Python stack on a hard crash (segfault in a native extension).
- `py-spy dump --pid <pid>` shows what a hung Python process is doing without stopping it (see [[Profiling CPU and Memory]]).

### Luau / Roblox

- Studio has a script debugger: breakpoints (including conditional and logpoints), Watch, Call Stack, and stepping, for both server and client in Play Solo. Details in [[Studio Workflow, Tooling and Testing]].
- `print`/`warn` with structured prefixes (`[Shop] buy denied`, player id, item id) are still the main tool for live servers. Use the Developer Console (`F9`) in a live game for server logs.
- Errors in callbacks lose context; wrap risky code with `xpcall(fn, debug.traceback)` to keep the traceback.
- Logic that doesn't need the engine can be tested outside Studio with Lune ([[Luau Beyond Roblox - Lune and Standalone Tooling]]).

### Go

- **Delve**: `dlv debug ./cmd/tool -- --flag` to start, `dlv test ./pkg -- -test.run TestX` for a test, `dlv attach <pid>` for a running process. VS Code's Go extension drives Delve for breakpoints.
- Goroutine dump of a hung process: send `SIGQUIT` (Linux/macOS) or call `runtime/pprof`'s goroutine profile at `/debug/pprof/goroutine?debug=2` on a loopback-only debug port.
- Data races: `go test -race` / `go run -race` reproduces most "random" corruption.

### Kotlin (Android) and Swift (iOS)

- Android Studio: attach the debugger to a running app (*Attach Debugger to Android Process*), **Logcat** filtered by package (`package:mine level:warn`), Layout Inspector for Compose recomposition counts.
- Xcode / LLDB: `po value` prints a description, `p value` the typed value, `v` (`frame variable`) reads without running code; symbolic breakpoints on `UIViewAlertForUnsatisfiableConstraints` or Swift error throws; Thread Sanitizer and the Main Thread Checker catch concurrency bugs.
- Crashes from the field arrive as symbolicated reports only if dSYMs (iOS) / R8 mapping files (Android) are uploaded for each release — the mobile equivalent of archiving PDBs.

### GDScript (Godot)

- Click the line gutter for breakpoints or write the `breakpoint` keyword in code; **Debugger → Stack Frames / Inspector** while paused.
- **Remote** scene tree (top of the Scene dock while the game runs) shows live nodes and properties.
- `print_debug()` includes the file and line; `push_error()`/`push_warning()` show in the Debugger's Errors tab with a stack.
- Use `assert(condition, "message")` for invariants; asserts are stripped from release exports.

### Browser extensions (Manifest V3)

- Service worker: `chrome://extensions` → the extension's *Inspect views: service worker* link opens DevTools for the background context. Popup: right-click the popup → Inspect. Content scripts: the page's DevTools, choosing the extension's context in the console dropdown.
- The MV3 service worker **stops after about 30 seconds idle**; any state kept in global variables disappears. See the second worked example.

## Special cases

| Case | How to debug it |
|---|---|
| **Startup crash before logging is set up** | `Debugger.Launch()` behind an env var check; or start the exe under the debugger (`F5` with "Start external program"); or a crash dump via LocalDumps |
| **Native AOT build only** | AOT apps have no JIT and different trimming; debug the AOT exe directly in VS (it's native code with a PDB). Fix every trim/AOT warning first. See [[Native Interop - P-Invoke, C++ and Native AOT]] |
| **Windows Service / background helper** | Run it as a console app in development with a `--console` switch; attach to the service process for live issues; logs to a file the service account can write |
| **Installer problems** | MSI: `msiexec /i MyApp.msi /l*v install.log` and search the log for `Return value 3`. Inno/NSIS have their own `/LOG` switches (flags from general knowledge). See [[Packaging and Installers]] |
| **Elevated or child processes** | VS: attach to the child after it starts, or use `Debugger.Launch()` in the child. Run VS elevated only when needed |
| **Remote machine / VM** | Visual Studio Remote Tools (`msvsmon.exe`) on the target, then Debug → Attach → connection target. Keep it on a private network (from general knowledge) |
| **Only with a game running** | Anti-cheat or overlay injection. See [[Anti-Cheat Compatibility Checklist]] and [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| **Binaries you don't have source for** | Vendor DLLs you're allowed to inspect: the installed toolkits **REA** (live debugging, rizin/gdb/Frida sessions, call paths) and **Craft Anything** (quick native triage, exports, decompile) can list exports and native call boundaries. Neither bypasses DRM, logins or anti-cheat |

## Common Windows desktop bugs

| Symptom | Usual cause | Fix |
|---|---|---|
| `InvalidOperationException`: the calling thread can't access this object | Touching the UI from a background thread | `await` on the UI thread, or `Dispatcher.InvokeAsync` |
| UI freezes, CPU at 0% | Deadlock (`.Result`, a lock held while awaiting) | Async all the way. Dump + `syncblk` |
| UI freezes, CPU at 100% | Busy loop or a huge layout pass | Profile (dotnet-trace) |
| Blurry or wrongly sized UI on some monitors | DPI awareness / per-monitor DPI | Manifest PerMonitorV2. Test at 100/150/200% |
| "File in use" | Antivirus, OneDrive, or your own unclosed stream | `using`, a retry with backoff, avoid synced folders |
| Works for you, fails for users | Different locale (decimal comma), path with spaces or Unicode, non-admin rights, Windows 10 | Test with an `InvariantCulture` audit, a non-admin account, a VM |
| Crash only with a game running | Anti-cheat, overlay injection | See [[Anti-Cheat Compatibility Checklist]] |
| Crash only in Release / AOT | Trimming or reflection | Fix trim warnings. See [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Event handler fires twice | Subscribed twice (constructor + `Loaded`) | Subscribe in one place; unsubscribe in `Unloaded`/`Dispose` |
| Settings lost after update | Path includes the version folder, or MSIX virtualisation | Store under `%LOCALAPPDATA%\YourApp\` with a schema version |
| Hotkey stops working | Another app registered it, or the window handle changed | Check `RegisterHotKey` return + `GetLastPInvokeError`; see [[Tray Startup Single Instance and Hotkeys]] |

## Decision guide

| Situation | Reach for |
|---|---|
| Reproducible on your PC | IDE debugger with conditional breakpoints / break when thrown |
| Regression between two versions | `git bisect` |
| Only on a user's PC | Logs + "copy diagnostics"; then a `Triage`/`Heap` dump |
| Hang | Dump → `clrstack -all`, `syncblk`, `parallelstacks` |
| Memory grows | Two heap dumps → `dumpheap -stat` diff → `gcroot` |
| Native crash / access violation | WinDbg with symbols; TTD if it's corruption |
| File/registry "not found" on some PCs | Process Monitor |
| Timing-sensitive bug that logging hides | ETW/EventSource + dotnet-trace, or TTD |

## Quick reference

| Shortcut / command | Does |
|---|---|
| `F5` / `Shift+F5` / `Ctrl+Shift+F5` | Start / stop / restart debugging (VS, VS Code) |
| `F9`, `F10`, `F11`, `Shift+F11` | Breakpoint, step over, step into, step out |
| `Ctrl+Alt+E` (VS) | Exception Settings |
| `Ctrl+Alt+P` (VS) | Attach to process |
| `git bisect run dotnet test tests/X` | Automatic bisect with a test as the oracle |
| `dotnet-dump collect -p <pid> --type Heap` | Heap dump |
| `node --inspect-brk app.js` | Node debugger, paused on the first line |
| `python -m debugpy --listen 5678 --wait-for-client x.py` | Python remote attach |
| `$env:RUST_BACKTRACE='full'` | Full Rust panic traces |
| `dotnet-dump analyze x.dmp -c "clrstack -all" -c "exit"` | Run analyze commands non-interactively (flag from general knowledge, **unverified**) |
| `procdump -accepteula -ma <pid> C:\dumps\` | Full dump from a script (Sysinternals) |
| `Get-Process MyApp \| Select Id, Responding, CPU, WS` | Quick "is it hung or busy?" check in PowerShell |

## Worked example

**Bug report** (a clipboard-history tray app): "ClipboardHistory freezes when I click Import on the Snippets page. Task Manager says Not responding. CPU is 0%." It doesn't happen on the dev PC. This walks the loop from the top of the note through to a fix and a regression test.

**1. Reproduce and collect.** CPU at 0% with a frozen UI means the UI thread is waiting on something. It isn't busy. Ask the tester to leave the app frozen and run:

Not run — check before use.

```powershell
# On the tester's PC (no SDK needed if you ship a tiny helper; with the SDK:)
$p = Get-Process ClipboardHistory
$p | Select-Object Id, Responding, CPU      # Responding = False, CPU not climbing -> wait, not a loop
dnx dotnet-dump collect -p $p.Id --type Heap -o "$env:USERPROFILE\Desktop\clipboard-hang.dmp"
# Fallback without .NET tools: Task Manager -> Details -> right-click -> Create dump file
```

**2. Read the dump.** Use the PDBs archived for the exact build. If they aren't in the release zip, add the symbol folder with `setsymbolserver -directory C:\symbols\ClipboardHistory\1.4.0` inside `dotnet-dump analyze` (command as remembered, **unverified**).

Not run — check before use.

```text
dotnet-dump analyze clipboard-hang.dmp
> clrstack -all
  OS Thread Id: 0x3a1c (1)                        <- the UI thread
    System.Threading.Monitor.Wait(...)
    System.Threading.Tasks.Task.InternalWaitCore(...)
    System.Threading.Tasks.Task`1.get_Result()
    ClipboardHistory.Snippets.ImportViewModel.Import()  ImportViewModel.cs:41
> dumpasync
    ... SnippetImporter+<ReadAsync>d__3  awaiting  -> continuation needs the WPF dispatcher
```

The UI thread is blocked in `.Result`, and the awaited task's continuation is queued back onto that same UI thread. That's the classic sync-over-async deadlock. The dev PC got away with it because the snippets file was in the OS file cache, so `ReadAsync` finished synchronously. On the tester's PC the file lived in a OneDrive folder, the read really was asynchronous, and the deadlock appeared.

**3. Fix the cause, not the symptom.** Make it async all the way up. Don't sprinkle `ConfigureAwait(false)` in the view model.

Not run — check before use.

```csharp
// Before (deadlocks when ReadAsync doesn't complete synchronously)
[RelayCommand]
private void Import()
{
    var snippets = _importer.ReadAsync(_path, CancellationToken.None).Result;
    Snippets.ReplaceWith(snippets);
}

// After
[RelayCommand(IncludeCancelCommand = true)]
private async Task ImportAsync(CancellationToken ct)
{
    var snippets = await _importer.ReadAsync(_path, ct);   // resumes on the UI thread
    Snippets.ReplaceWith(snippets);
}
```

The library side (`SnippetImporter`) can still use `ConfigureAwait(false)`, because it never touches UI objects.

**4. Guard it.** Add a test that fails if the code ever blocks again. Run it against a fake importer that *always* completes asynchronously, so the dev machine's "lucky" fast path can't hide the bug. Add a Roslyn analyzer too: `Microsoft.VisualStudio.Threading.Analyzers` flags `.Result`/`.Wait()` (VSTHRD002) and `async void` (VSTHRD100).

Not run — check before use.

```csharp
[Fact(Timeout = 5000)]                       // xUnit v3: async tests honour Timeout
public async Task Import_does_not_block_when_read_is_truly_async()
{
    var importer = new SlowImporter(delay: TimeSpan.FromMilliseconds(200)); // always yields
    var vm = new ImportViewModel(importer, NullLogger<ImportViewModel>.Instance);
    await vm.ImportCommand.ExecuteAsync(null);
    Assert.Equal(3, vm.Snippets.Count);
}
```

**5. Explain and log.** Write one line in the changelog ("Fixed a freeze when importing snippets stored in OneDrive folders"). Also add a `Warning` log line whenever an import takes longer than 2 s, so the next slow-storage case shows up in "copy diagnostics" before anyone reports a freeze.

**Regression hunt variant.** If 1.3.2 worked and 1.4.0 freezes, let `git bisect` find the commit, with the test as the oracle:

Not run — check before use.

```powershell
git bisect start v1.4.0 v1.3.2
git bisect run dotnet test tests/ClipboardHistory.Tests --filter "FullyQualifiedName~Import_does_not_block"
git bisect reset
```

`git bisect run` treats exit code 0 as good, 1–124 as bad and 125 as "skip this commit" (for commits that don't build), which is standard Git behaviour.

**Global handlers for the next crash.** Wire these once in `App.xaml.cs` so the next field crash comes with a log line and a dump hint:

Not run — check before use.

```csharp
protected override void OnStartup(StartupEventArgs e)
{
    DispatcherUnhandledException += (_, args) =>
    {
        _log.LogCritical(args.Exception, "UI thread crash");
        args.Handled = ShowCrashDialog(args.Exception);       // false -> let it die and produce a dump
    };
    AppDomain.CurrentDomain.UnhandledException += (_, args) =>
        _log.LogCritical(args.ExceptionObject as Exception, "Fatal (terminating={T})", args.IsTerminating);
    TaskScheduler.UnobservedTaskException += (_, args) =>
    {
        _log.LogError(args.Exception, "Unobserved task exception");
        args.SetObserved();
    };
    base.OnStartup(e);
}
```

## What great looks like

A bug is "fixed properly" when:

- [ ] There's a **minimal reproduction** written down (steps or a failing test) and it failed before the change.
- [ ] The **root cause** is stated in one or two sentences ("the cache key ignored the user's culture", not "fixed the crash").
- [ ] A **regression test** or guard (assertion, analyzer rule, log + metric) now covers it.
- [ ] Only the code needed for the fix changed; unrelated clean-ups are in a separate commit.
- [ ] Logs added during the hunt are either removed or kept at the right level with no secrets.
- [ ] For field crashes: the release's symbols (PDBs, dSYMs, R8 mappings, source maps) were used to read the stack, and the crash rate is watched after release.
- [ ] Similar code elsewhere was searched for the same mistake.

## Common AI mistakes when debugging

| Mistake | Why it's harmful | Do instead |
|---|---|---|
| Proposing a fix before reading the full stack trace and error message | Fixes a guess | Quote the first frame in your code and the exact exception type before changing anything |
| Wrapping the failing call in `try/catch` and logging | Hides the bug; state may now be corrupt | Find why it throws; catch only expected, recoverable exceptions |
| Changing several things at once | Can't tell which change mattered; may add new bugs | One hypothesis, one change, re-run the repro |
| "Fixing" a flaky test with retries or longer sleeps | The race is still there in production | Find the shared state or timing dependency; make the test deterministic |
| Adding null checks everywhere to silence a `NullReferenceException` | The null comes from somewhere specific | Trace where the null originates and fix the contract (nullable annotations help) |
| Upgrading or downgrading packages as a first move | Large, risky change | Reproduce, then read the package's changelog for the specific symptom |
| Declaring "fixed" without re-running the original repro | Often isn't | Re-run the exact steps, plus the test suite |
| Debugging Release-only bugs in Debug | Different code (optimisations, `#if DEBUG`, trimming) | Reproduce in Release with symbols |

## Second worked example - a browser extension that "randomly forgets" its settings

**Goal:** a reading-list browser extension (Manifest V3) sometimes shows the default settings and an empty "last synced" time, but only after the browser has been idle for a while. This rotates away from the desktop-app example above; extension architecture is in [[Browser Extensions Build Guide]].

1. **Reproduce.** Open `chrome://extensions`, enable developer mode, click *Inspect views: service worker*. Note that DevTools being open keeps the worker alive — close it, wait 60 seconds, then use the extension. The bug appears. Reopen DevTools: the console shows a fresh start (top-level `console.log("worker start")` printed again).
2. **Shrink.** The background script held settings in a module-level variable loaded once at install:

Not run — check before use.

```ts
// background.ts — the bug
let settings: Settings = DEFAULTS;
chrome.runtime.onInstalled.addListener(async () => {
  settings = (await chrome.storage.sync.get("settings")).settings ?? DEFAULTS;
});
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type === "getSettings") reply(settings);   // DEFAULTS after the worker restarts
});
```

3. **Hypothesise.** MV3 service workers are terminated when idle (about 30 seconds) and restarted on the next event; `onInstalled` doesn't fire on a restart, so `settings` falls back to `DEFAULTS`. Test the hypothesis by forcing a restart: `chrome://serviceworker-internals` → *Stop*, then send a message — reproduces every time.
4. **Fix + guard.** Treat storage as the source of truth and read it per event (it's fast and cached by the browser), and return `true` from the listener to keep the message channel open for the async reply:

```ts
// background.ts — fixed
async function loadSettings(): Promise<Settings> {
  const { settings } = await chrome.storage.sync.get("settings");
  return { ...DEFAULTS, ...(settings ?? {}) };
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type === "getSettings") {
    loadSettings().then(reply);
    return true;                     // keep the channel open for the async response
  }
});
```

   Guard: a unit test with a fake `chrome.storage` that simulates a restart (re-import the module, then send `getSettings`) and expects stored values; plus a lint note in the repo's agent rules: "no module-level state in the service worker except caches that can be rebuilt".
5. **Explain.** Commit message: "Read settings from storage per message; MV3 workers restart when idle so module state is lost (repro: stop worker in serviceworker-internals)". Search for other module-level state (`lastSyncedAt` had the same bug) and fix it the same way, using `chrome.storage.session` for per-session values.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Debugging a Release build and variables show "optimised away" | Debug build for stepping, or disable "Suppress JIT optimization" settings selectively; for profiling use Release |
| No PDBs for the shipped build | Archive PDBs per version (private symbol folder) as part of the release script |
| Catch-all `catch (Exception) { }` hiding the real error | Break when thrown; remove empty catches |
| Fixing the symptom (null check) instead of the cause (who set it null) | Data breakpoint or TTD to find the writer |
| Sharing full dumps of an app that holds secrets | Use test data and `Triage` dumps |
| Changing several things at once | One variable per experiment, write results down |
| Trusting Hot Reload after a "rude edit" | Restart the app |
| A bug that "only happens on their PC" tested only on your fast SSD | Reproduce with slow or synced storage (OneDrive folder, network share), a non-admin account and a different locale |
| Reading a dump with PDBs from a different build | Symbols must match the exact build; stamp the commit hash into the version and archive PDBs by version |
| Leaving `Debugger.Launch()` in a release build | Guard it with an environment variable check or `#if DEBUG` |
| Keeping state in globals of an MV3 extension service worker | It's terminated when idle; persist in `chrome.storage` and read per event |
| Mobile crash reports without dSYMs/R8 mappings | Upload symbols for every release build, as with PDBs |
| Wrapping a crash in `try/catch` to "fix" it | Find the cause; catch only expected exceptions |

## FAQ

**Hung or busy? How do I tell fast?**
Look at CPU in Task Manager or `Get-Process`. Near 0% with "Not responding" means a wait: deadlock, a lock, or I/O. One core pegged (for example 12.5% on an 8-core CPU) means a loop or a huge layout pass. Take a dump for the first case and a trace ([[Profiling CPU and Memory]]) for the second.

**Which dump type should I ask a user for?**
`Triage` first, because it has PII removed and is small. Then ask for `Heap` if you need object contents. For anything that holds secrets (2FA seeds, encryption keys, tokens), only ever ask for dumps taken with test data loaded.

**Do I need WinDbg for .NET crashes?**
Usually not. `dotnet-dump analyze` or opening the `.dmp` in Visual Studio covers managed hangs, exceptions and leaks. Use WinDbg for native access violations, injected DLLs and Time Travel Debugging.

**How do I debug a crash that happens before my logger exists?**
Set up the WER LocalDumps key or `DOTNET_DbgEnableMiniDump`, so the crash writes a dump. Or call `Debugger.Launch()` behind an environment-variable check at the top of `Main`.

**Why do breakpoints not hit in my TypeScript or Rust code?**
Source maps (TS) or debug info (Rust `debug = true`/PDBs) are missing, or the debugger attached to the wrong process. Check that the built file next to the map is the one actually running.

**What is the fastest way to find which commit broke something?**
`git bisect run` with a test or script that exits 0 for good and 1 for bad. It finds the commit in about log2(n) builds.

**How should I use an AI assistant while debugging?**
Give it the minimal repro template from this note plus the relevant stack (`clrstack` output or the exception with line numbers). Ask it for hypotheses and cheap experiments, not a fix. Verify each step yourself. See [[AI Coding Assistant Workflow]].

**How do I debug Luau that only fails on live servers?**
Use structured `warn` lines with player and item ids, and `xpcall(fn, debug.traceback)` around risky callbacks. Read them in the Developer Console (`F9`), then reproduce the logic outside Studio with Lune tests.
**How do I debug a Go program?**
Delve (`dlv debug`, `dlv test`, `dlv attach`), usually through the VS Code Go extension. For hangs, dump goroutines; for corruption, run with `-race`.

**How do I debug GDScript?**
Breakpoints in the Godot script editor (or the `breakpoint` keyword), the Debugger panel's stack and inspector, and the Remote scene tree while the game runs. VS Code can attach via `godot-tools` ([[Editors and IDE Setup]]).

**Why does my extension's background script lose its variables?**
Manifest V3 service workers stop when idle and restart on the next event. Persist state in `chrome.storage` (or `storage.session`) and reload it in each handler. See the second worked example.

## Unverified / changes fast

- Data breakpoints for .NET, ProcDump flags, the `DOTNET_DbgEnableMiniDump` family of variables and the LocalDumps registry values are from general knowledge.
- TTD command details (`g-`, `!tt`) and how it's launched in the current WinDbg are **unverified**.
- VS Code and Rider menu names in the comparison table are **unverified** wording.
- Hot Reload limits change each Visual Studio release.
- Installer logging switches for Inno Setup and NSIS are **unverified**.
- `dotnet-dump analyze -c` and `setsymbolserver -directory` usage in the worked example are from general knowledge.
- Visual Studio 2026 18.12.0 was reported released on 2026-11-10 (secondary source). Debugger menu names can move between monthly updates.
- Added 2026-12-01: the ~30-second MV3 idle timeout, `chrome://serviceworker-internals` stop control, Logcat filter syntax, and the Godot `breakpoint` keyword/Remote tree locations are from memory of current versions (**unverified**).

## Real-world references

- [[Bug Triage Repro and Crash Dumps]]: turning user reports into repros and dumps.
- [[Errors and Fixes - .NET Build and Runtime]] and [[Errors and Fixes - WPF and WinUI]]: symptom → fix tables that pair with this note.
- [[Errors and Fixes - Roblox and Luau]]: the Luau side.
- [[Postmortems - Outages, Data Loss and Bad Deploys]]: real incidents, and how they were debugged and explained.
- [[Reference Repos - Windows Desktop Apps]]: PowerToys' and Files' crash-handling and logging code is worth reading.
- [[Talks, Courses and Channels Worth Your Time]]: .NET channels with debugging deep dives.
- dotnet diagnostics docs: https://learn.microsoft.com/en-us/dotnet/core/diagnostics/
- Sysinternals (ProcMon, ProcDump, Process Explorer): https://learn.microsoft.com/en-us/sysinternals/

## Sources

- https://learn.microsoft.com/en-us/dotnet/core/diagnostics/dotnet-dump — dump types and analyze commands (checked 2026-11)
- https://learn.microsoft.com/windows-hardware/drivers/debugger/ — WinDbg install and commands (checked 2026-11)
- https://learn.microsoft.com/windows-hardware/drivers/debugger/debugging-managed-code — SOS with WinDbg (checked 2026-11)
- https://learn.microsoft.com/dotnet/core/diagnostics/dotnet-sos — installing SOS for older debuggers (checked 2026-11)
- https://learn.microsoft.com/dotnet/core/diagnostics/debugger-extensions — SOS command list (checked 2026-11)
- https://learn.microsoft.com/windows-hardware/drivers/debuggercmds/time-travel-debugging-overview — TTD overview (linked from the WinDbg docs; not re-read 2026-11)
- https://git-scm.com/docs/git-bisect — `bisect run` exit codes 0 / 1–124 / 125 (from the Git docs as known; checked 2026-11-28 against general knowledge only)
- https://www.elevenforum.com/t/visual-studio-2026-version-18-12-0-released.50763/ — VS 2026 18.12.0 on 2026-11-10 (secondary, checked 2026-11-28)
- https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle — MV3 service worker lifecycle (doc home, not re-fetched 2026-12-01)
- https://github.com/go-delve/delve/tree/master/Documentation — Delve usage (not re-fetched 2026-12-01)
- https://docs.godotengine.org/en/stable/tutorials/scripting/debug/overview_of_debugging_tools.html — Godot debugging tools (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Profiling CPU and Memory]]
- [[Bug Triage Repro and Crash Dumps]]
- [[Desktop Testing Crash Reporting and CI]]
- [[Native Interop - P-Invoke, C++ and Native AOT]]
- [[Git and GitHub Workflow for a Solo Dev]]
- [[Rust for App Developers]]
- [[Python for Tools and Automation]]
- [[TypeScript Essentials for Apps]]
- [[Studio Workflow, Tooling and Testing]]
- [[AI Coding Assistant Workflow]]
- [[Browser Extensions Build Guide]]
- [[Editors and IDE Setup]]
