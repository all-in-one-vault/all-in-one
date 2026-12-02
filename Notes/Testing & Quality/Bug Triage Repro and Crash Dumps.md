---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, debugging, crash-dumps, triage]
source: claude-chat
cssclasses: [sec-testing]
type: walkthrough
summary: "From a user's 'it's broken' to a fixed release with a regression test: bug intake form and redacted diagnostics bundle, severity triage, the reproduction ladder and git bisect, global exception handlers, WER LocalDumps, dotnet-dump/SOS and WinDbg analysis, plus Rust, web and Roblox crash data."
use-when: ["a user reports a bug you can't reproduce", "the app crashed or hung on someone else's PC", "setting up a 'Report a problem' flow and diagnostics bundle", "deciding how urgent a bug is", "reading a .dmp file from a .NET desktop app"]
stack: [csharp, dotnet, windows, wer, dotnet-dump, windbg, git]
level: intermediate
verified: 2026-11-27
---

# Bug Triage Repro and Crash Dumps

> [!summary] TL;DR
> - A **redacted diagnostics bundle** from the app's Help menu turns most reports into reproducible ones. Show users exactly what's in it. **Never user secrets or document contents.**
> - Triage by severity: **S1 = data loss, security, crash on launch, can't activate a paid licence.** Reply within 24–48 h and ask for **one** thing at a time.
> - Reproduce in order: **same version → same data → same environment → same timing → `git bisect`**. Write the failing test **before** the fix.
> - Get dumps with **WER LocalDumps** (admin, per exe, set `DumpType` explicitly) or **`dotnet-dump collect`** for hangs. Analyse with `dotnet-dump analyze` / SOS; use Visual Studio or WinDbg for native frames.
> - Dumps can contain secrets: **mini dumps by default**, consent for full dumps, throwaway test data, delete afterwards, never into AI chats.

## Use this note when

- A bug report arrives and you need to decide what to do.
- You need a crash or hang dump from a user's machine, or have one to read.
- You're building the in-app "Report a problem" feature.
- **Read instead:** automatic crash reporting (Sentry) and scrubbing → [[Desktop Testing Crash Reporting and CI]] and [[Analytics Crash Reporting and Experiments]]; tone and refunds → [[Customer Support and Refunds Playbook]]; general debugging technique → [[Debugging Techniques]].

When your apps are in users' hands, bug reports arrive by email, Store reviews, Discord and crash reports. A solo dev needs a **fast, repeatable path** from "it's broken" to "fixed, with a regression test".

## 1. Intake: get the right information the first time

Put a "Report a problem" item in the app's Help menu that opens a pre-filled form or email with:

Not run — check before use.
```text
App:        MyUtility 2.3.1 (Store / direct download, x64)
Windows:    11 24H2 (build 26100.xxxx), display scale 150%, 2 monitors
Locale:     de-DE
Since:      [ ] always  [ ] after updating to 2.3.x  [ ] sometimes
Steps:      1. ...  2. ...  3. ...
Expected:   ...
Actual:     ...
Attach:     [x] diagnostics bundle (logs + settings, secrets removed)   [ ] screenshot
```

If you take reports through GitHub issues, an issue form enforces the same fields:

Not run — check before use.
```yaml
# .github/ISSUE_TEMPLATE/bug.yml
name: Bug report
description: Something doesn't work
labels: [bug, needs-triage]
body:
  - type: input
    id: version
    attributes: { label: App version, placeholder: "2.3.1 (Help > About)" }
    validations: { required: true }
  - type: input
    id: windows
    attributes: { label: Windows version and build, placeholder: "11 24H2, 26100.xxxx" }
  - type: dropdown
    id: since
    attributes:
      label: Since when?
      options: [Always, After updating, Sometimes]
  - type: textarea
    id: steps
    attributes: { label: Steps to reproduce, value: "1.\n2.\n3." }
    validations: { required: true }
  - type: textarea
    id: expected-actual
    attributes: { label: Expected vs actual }
  - type: markdown
    attributes:
      value: "Please attach the diagnostics bundle from Help > Report a problem. Do not paste passwords, licence keys or private file contents."
```

The **diagnostics bundle** is the biggest time saver. It's a zip containing:
- the last N log files (already free of personal data, see [[Notifications Settings Logging and System Integration]])
- the settings file with secrets, licence keys and paths **redacted**
- app version, OS build, DPI and monitor layout, .NET runtime version, a list of installed overlays or hooks if relevant (gaming utilities)
- GPU vendor and driver version for tools that touch the GPU, display or overlays
- **for apps that store secrets (2FA authenticator, file encryptor): never stored secrets, and never memory dumps by default**

Show users exactly what's in the bundle before they send it.

### Building the bundle

Not run — check before use.
```csharp
public sealed class DiagnosticsBundle(AppPaths paths, IEnvironmentInfo env, TimeProvider time)
{
    private static readonly string[] SecretKeys = ["licenceKey", "apiKey", "token", "password", "email"];

    public async Task<string> CreateAsync(CancellationToken ct)
    {
        var stamp = time.GetUtcNow().ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture);
        var zipPath = Path.Combine(Path.GetTempPath(), $"MyUtility-diagnostics-{stamp}.zip");
        await using var zipStream = File.Create(zipPath);
        using var zip = new ZipArchive(zipStream, ZipArchiveMode.Create);

        // 1. Environment summary (no machine or user names)
        await WriteEntryAsync(zip, "environment.json", JsonSerializer.Serialize(env.Snapshot()), ct);

        // 2. Settings with secrets redacted
        if (File.Exists(paths.SettingsFile))
        {
            var node = JsonNode.Parse(await File.ReadAllTextAsync(paths.SettingsFile, ct))!;
            Redact(node);
            await WriteEntryAsync(zip, "settings.redacted.json", node.ToJsonString(), ct);
        }

        // 3. Last 5 log files, user profile path replaced
        foreach (var log in Directory.GetFiles(paths.LogDir, "*.log").OrderByDescending(File.GetLastWriteTimeUtc).Take(5))
        {
            var text = (await File.ReadAllTextAsync(log, ct))
                .Replace(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "%USERPROFILE%");
            await WriteEntryAsync(zip, $"logs/{Path.GetFileName(log)}", text, ct);
        }
        return zipPath;
    }

    private static void Redact(JsonNode node)
    {
        if (node is JsonObject obj)
        {
            foreach (var (key, child) in obj.ToList())
            {
                if (SecretKeys.Any(s => key.Contains(s, StringComparison.OrdinalIgnoreCase))) obj[key] = "[redacted]";
                else if (child is not null) Redact(child);
            }
        }
        else if (node is JsonArray arr)
        {
            foreach (var child in arr) { if (child is not null) Redact(child); }
        }
    }

    private static async Task WriteEntryAsync(ZipArchive zip, string name, string content, CancellationToken ct)
    {
        await using var w = new StreamWriter(zip.CreateEntry(name).Open());
        await w.WriteAsync(content.AsMemory(), ct);
    }
}
```

Unit-test `Redact` with a snapshot ([[Snapshot Testing with Verify]]) and a property test that no output ever contains a value whose key matched a secret pattern. Keep the braces in `Redact`: without them the `else if (node is JsonArray)` would bind to the inner `if`.

## 2. Triage: decide quickly

| Severity | Definition | Example | Response |
|---|---|---|---|
| **S1 Critical** | Data loss, security issue, crash on launch for many users, can't activate a paid licence, Roblox purchases not granted | Saved data won't open after update | Drop everything. Hotfix or roll back the update channel ([[Desktop App Release Checklist]]) |
| **S2 Major** | Core feature broken, no workaround; accessibility blocker | Hotkeys stop working after sleep | Fix in the next patch release |
| **S3 Minor** | Has a workaround, or is a cosmetic problem in a main flow | Overlay misplaced at 175% DPI | Schedule |
| **S4 Trivial** | Polish | Typo, 1 px misalignment | Batch with other work |

Then, for each report:
1. **Duplicate?** Search existing issues, and link and +1 instead of filing a new one.
2. **Label it**: area (`storage`, `overlay`, `updater`, `installer`), severity, platform specifics (`dpi`, `locale`, `non-admin`).
3. **Reply within 24–48 h**, even if it's just "I can reproduce this, fix planned for 2.3.2". Fast replies turn angry users into beta testers.
4. **Can't reproduce?** Ask for **one** specific extra piece of information, not a list of ten.

Suggested label set: `bug`, `needs-triage`, `needs-info`, `S1`–`S4`, `area:<name>`, `accessibility`, `regression`, `good-first-repro` (for things a beta tester could confirm).

## 3. Reproduce: the ladder

Climb only as far as you need:

1. **Same version.** Install the exact build the user has. Keep every released installer and its symbols archived ([[Packaging and Installers]]).
2. **Same data.** Import their redacted settings or diagnostics bundle into a clean profile using a `--data-dir` launch flag.
3. **Same environment.** Match DPI, locale (de-DE with comma decimals is a classic), non-admin account, OneDrive-redirected folders, GPU vendor. Use a VM snapshot (see the matrix in [[Desktop Testing Crash Reporting and CI]]).
4. **Same timing.** For "sometimes" bugs, add debug logging around the suspected area, ship a beta build to the reporter ([[Beta Testing and Manual QA]]), and look for races between sleep/resume, startup and network.
5. **Find the change.** If it worked in 2.2 and broke in 2.3, use `git bisect`:

Not run — check before use.
```powershell
git bisect start
git bisect bad v2.3.0
git bisect good v2.2.4
# build + test at each step, then:
git bisect good   # or: git bisect bad
# with an automated repro test:
git bisect run powershell -File .\scripts\repro-1234.ps1   # exit 0 = good, non-zero = bad
git bisect reset
```

A repro script for `bisect run`:

Not run — check before use.
```powershell
# scripts/repro-1234.ps1 — exit 0 = good, 1 = bad, 125 = can't test this commit (skip)
dotnet build src/MyApp.Core -c Release 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { exit 125 }
dotnet test --project tests/MyApp.Core.Tests -c Release -- --filter-method "*Hotkey_survives_resume*"   # filter flag unverified
if ($LASTEXITCODE -eq 0) { exit 0 } else { exit 1 }
```

6. **Make the smallest failing test** at the lowest level you can: a unit test if possible, then integration, then UI. **Commit the test before the fix.** It must fail first.

## 4. Catch crashes in the app first

Before dumps, make sure the app logs every unhandled exception with context. Hook all the entry points:

Not run — check before use.
```csharp
// WPF: App.xaml.cs
protected override void OnStartup(StartupEventArgs e)
{
    DispatcherUnhandledException += (_, args) =>
    {
        Log.Fatal(args.Exception, "UI thread exception");
        args.Handled = ShowRecoverableErrorDialog(args.Exception);   // decide: keep running or exit
    };
    AppDomain.CurrentDomain.UnhandledException += (_, args) =>
        Log.Fatal(args.ExceptionObject as Exception, "Unhandled (terminating={T})", args.IsTerminating);
    TaskScheduler.UnobservedTaskException += (_, args) =>
    {
        Log.Error(args.Exception, "Unobserved task exception");
        args.SetObserved();
    };
    base.OnStartup(e);
}

// WinUI 3: App.xaml.cs constructor
// this.UnhandledException += (_, args) => { Log.Fatal(args.Exception, "WinUI unhandled"); args.Handled = false; };
```

Flush logs before the process exits (`Log.CloseAndFlush()` for Serilog). Sentry and similar SDKs hook these for you; see [[Desktop Testing Crash Reporting and CI]].

## 5. Crash dumps on Windows

### Turn on local dumps (WER LocalDumps)

Windows Error Reporting can write a dump file when a specific app crashes. Facts from the Microsoft docs:
- It is **off by default**, and turning it on needs **admin rights**.
- Per-app settings go in a subkey named after the exe under `LocalDumps`.
- `DumpType`: 0 = custom, 1 = mini, 2 = full. `CustomDumpFlags` is used only with type 0. Sources disagree on the default type, so set it explicitly.
- `DumpFolder` defaults to `%LOCALAPPDATA%\CrashDumps`. `DumpCount` defaults to 10, and the oldest dump is replaced after that.
- Local dumps are collected even if WER reporting is disabled or the user cancels it.

`enable-myutility-dumps.reg` (send it to a user who agrees to help):

Not run — check before use.
```reg
Windows Registry Editor Version 5.00

[HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps\MyUtility.exe]
"DumpFolder"=hex(2):25,00,4c,00,4f,00,43,00,41,00,4c,00,41,00,50,00,50,00,44,00,41,00,54,00,41,00,25,00,5c,00,43,00,72,00,61,00,73,00,68,00,44,00,75,00,6d,00,70,00,73,00,00,00
"DumpCount"=dword:00000003
"DumpType"=dword:00000001
```

The `hex(2)` value is `%LOCALAPPDATA%\CrashDumps` written as REG_EXPAND_SZ. Provide a matching `disable-…reg` that deletes the key, and ask the user to run it afterwards:

Not run — check before use.
```reg
Windows Registry Editor Version 5.00

[-HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps\MyUtility.exe]
```

The same thing in PowerShell (run as admin), easier to read than `.reg` files:

Not run — check before use.
```powershell
$key = 'HKLM:\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps\MyUtility.exe'
New-Item -Path $key -Force | Out-Null
New-ItemProperty -Path $key -Name DumpFolder -PropertyType ExpandString -Value '%LOCALAPPDATA%\CrashDumps' -Force | Out-Null
New-ItemProperty -Path $key -Name DumpCount  -PropertyType DWord -Value 3 -Force | Out-Null
New-ItemProperty -Path $key -Name DumpType   -PropertyType DWord -Value 1 -Force | Out-Null
# later: Remove-Item -Path $key -Recurse
```

**Privacy:** a **full** dump contains the process memory, which can include personal data. For an app that stores secrets (a 2FA authenticator, a file encryptor) it could include decrypted secrets. Rules:
- Ask for **mini dumps** by default. Ask for a full dump only for a specific bug, with the user's informed consent, ideally reproduced with **throwaway test data**.
- Delete dumps once the bug is fixed. Never upload them to third-party tools or AI chats.

### .NET's own crash dumps

The .NET runtime can write a dump on crash through environment variables (`DOTNET_DbgEnableMiniDump=1`, `DOTNET_DbgMiniDumpType`, `DOTNET_DbgMiniDumpName`). This is documented mainly for Linux/macOS; behaviour on Windows is **unverified**, so prefer WER LocalDumps there.

### Dumps of hangs (app not responding)

Not run — check before use.
```powershell
dotnet tool install -g dotnet-dump
dotnet-dump ps                                   # find the PID
dotnet-dump collect -p 12345 --type Mini         # Full / Heap / Mini supported
```

Alternatively, Task Manager > right-click the process > **Create dump file** (writes a full dump), or Sysinternals ProcDump (`procdump -ma -h MyUtility.exe` writes a full dump when the window hangs; flags from memory, **unverified**).

### Analyse managed dumps

Not run — check before use.
```powershell
dotnet-dump analyze .\MyUtility.exe.12345.dmp
```

Useful SOS commands in the interactive shell:

Not run — check before use.
```text
> clrthreads          # managed threads; which one threw?
> pe                  # print the current exception (printexception)
> clrstack            # managed stack of the current thread
> clrstack -all       # every thread: find the UI thread blocked on .Result / a lock
> syncblk             # who holds which Monitor lock (deadlocks)
> dumpheap -stat      # what's filling memory (leaks in tray apps)
> gcroot <address>    # why is this object still alive?
> dumpasync           # async state machines and what they await (hangs in async code)
```

`dotnet-dump` sees **managed code only**. For native crashes (C++ helpers, GPU drivers, hooks), open the dump in **Visual Studio** (File > Open > the .dmp file, then "Debug with Mixed") or in **WinDbg**, with your symbol path pointing at the archived PDBs for that exact build.

WinDbg starter commands:

Not run — check before use.
```text
.sympath srv*C:\Symbols*https://msdl.microsoft.com/download/symbols;C:\Builds\MyUtility\2.3.1\pdb
.reload
!analyze -v           # automatic crash analysis: faulting module and stack
k                     # native stack of the current thread
~*k                   # all threads
lm                    # loaded modules — look for overlay DLLs, GPU drivers, injected hooks
```

For tray tools and gaming utilities, `lm` often shows the real culprit: an overlay, anti-cheat or RGB DLL injected into your process, or a GPU vendor driver crashing inside an NVAPI/ADL call. See [[GPU Vendor Wrapper Design]] for isolating vendor calls.

### Make dumps readable

- Archive **PDBs for every released build** (portable PDBs for .NET, and the native PDBs for any C++). Without them, native stacks are just addresses.
- Embed the commit SHA in the version (`InformationalVersion`, for example `2.3.1+a1b2c3d`) so a dump maps to exact source.
- Keep `Deterministic` builds and SourceLink on, so the debugger can fetch the right source files.

### Rust (Tauri) panics

Set `RUST_BACKTRACE=1` for local repros. Install a panic hook that writes the panic message and backtrace to your log file, scrubbed like other logs.

Not run — check before use.
```rust
pub fn install_panic_logger() {
    let default = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        let bt = std::backtrace::Backtrace::force_capture();
        log::error!("panic: {info}\n{bt}");
        default(info);
    }));
}
```

### Web apps and Roblox

- **Web:** capture errors with an error-tracking SDK and source maps uploaded per release; the browser console and Playwright traces are your "dumps" ([[End-to-End Web Testing with Playwright]]).
- **Roblox:** server errors show in the Developer Console (F9) and can be collected with `ScriptContext.Error` or `LogService.MessageOut` into your own analytics. Reproduce in Studio with multiple test clients ([[Testing Roblox Games]]).

## 6. Close the loop

1. Fix, with the regression test from step 3.6 now passing.
2. Note the root cause in the issue: one sentence on why it happened and why tests didn't catch it.
3. If a *class* of bug escaped, add a guard: an analyzer rule, a banned API, a property test or a checklist item ([[Code Review for a Solo Developer]]).
4. Reply to the reporter with the fixed version. Offer them a place in the beta group.

Root-cause note template:

Not run — check before use.
```text
Root cause: HotkeyService didn't re-register after WM_POWERBROADCAST resume; Windows drops RegisterHotKey on some drivers.
Why tests missed it: the fake registrar never "drops" registrations.
Guard added: FakeHotkeyRegistrar.SimulateResumeDrop(); contract test; manual QA line "sleep/resume".
```

## Crash and error reporting per product type

Users report a fraction of crashes. Automatic reporting turns "it's broken" into a stack trace with a version and a count. Turn it on before the first public build, with symbols uploaded per release.

| Product | Where crashes go | Symbols / readable stacks | Privacy note |
|---|---|---|---|
| Windows .NET app | Sentry (or similar) SDK + `AppDomain.UnhandledException`, `TaskScheduler.UnobservedTaskException`, dispatcher handlers (section 4) | Upload PDBs per release; keep the exact build | Scrub file paths with user names; opt-in where your privacy policy needs it |
| Web app / SaaS | Browser SDK + server SDK, same `release` string | Source maps uploaded, not served publicly | Don't send form contents or tokens in breadcrumbs |
| Electron / Tauri | JS SDK in renderer and main; native crashes via the framework's crash reporter | Source maps + native symbols | Same as desktop |
| Android | Play Console "Android vitals" (crashes and ANRs) and/or Firebase Crashlytics | Upload the R8/ProGuard `mapping.txt` per build, or stacks are obfuscated | Declare crash data in the Play data safety form |
| iOS | Xcode Organizer crash reports (from users who share analytics), and/or Crashlytics or Sentry | Upload dSYMs per build | Declare in App Store privacy labels |
| Discord bot | Server-side SDK or structured logs; global handlers for `unhandledRejection`, `uncaughtException`, the client's `error` event, and per-command try/catch | Source maps if bundled | Never log tokens; avoid logging message content you don't need |
| Roblox game | `ScriptContext.Error` on the server sent to your own analytics or an HTTP endpoint (rate-limited); Developer Console in sessions | Stacks are readable Luau | No personal data beyond the user ID you need |
| Unity / Godot game | Unity Cloud Diagnostics or a Sentry SDK; Godot: log files plus a crash handler that writes the log path for users to attach | IL2CPP / native symbols per build | Ask before uploading save files |

### Show users an error ID

When a command or request fails, show a short ID the user can quote, and log it with the full error. It joins a support message to the exact stack without asking the user for logs.

Not run — check before use.
```ts
// Discord bot (discord.js): one wrapper for every command handler
import { randomBytes } from "node:crypto";
import { MessageFlags, type ChatInputCommandInteraction } from "discord.js";
import * as Sentry from "@sentry/node";

export function safeCommand(run: (i: ChatInputCommandInteraction) => Promise<void>) {
  return async (i: ChatInputCommandInteraction) => {
    try {
      await run(i);
    } catch (err) {
      const errorId = randomBytes(4).toString("hex");            // e.g. "3fa9c21b"
      Sentry.captureException(err, { tags: { errorId, command: i.commandName } });
      console.error(JSON.stringify({ level: "error", errorId, command: i.commandName, guild: i.guildId, err: String(err) }));
      const msg = { content: `Something went wrong (error ${errorId}). It's been logged.`, flags: MessageFlags.Ephemeral };
      if (i.deferred || i.replied) await i.followUp(msg).catch(() => {});
      else await i.reply(msg).catch(() => {});
    }
  };
}
```

discord.js 14.x marks the `ephemeral` reply option as deprecated; use `flags: MessageFlags.Ephemeral` as above (checked against the discord.js docs on 2026-12-01). Test the wrapper itself: a handler that throws must produce exactly one reply, before and after `deferReply()`.

## Debugging rules for AI agents

An agent asked to "fix this bug" tends to change code that looks related and declare victory. Require this order, and the evidence for each step:

1. **Reproduce first.** A failing test, a script, or a recorded run that shows the bug. Paste the failure. If it can't reproduce, stop and report what was tried; don't guess-fix.
2. **Find the cause, in words.** One or two sentences naming the line or condition, and why it produces the symptom. "Might be a race" is a hypothesis, not a cause.
3. **Smallest fix.** No refactors in a bug-fix change.
4. **Show the failing test passes** and the full suite is still green.
5. **Check the neighbours.** Search for the same pattern elsewhere (`git grep`), and list other places with the same bug.
6. **Never paste user dumps, logs with personal data, or tokens into prompts** (section 5's privacy rules apply to agents too).

## Decision guide

| Situation | Do |
|---|---|
| Crash with a stack trace in the logs | Write the failing test from the stack; no dump needed |
| Crash with no managed stack | WER LocalDumps mini dump → WinDbg `!analyze -v` |
| App freezes | `dotnet-dump collect` while frozen → `clrstack -all`, `syncblk`, `dumpasync` |
| Memory grows over days | Two heap dumps hours apart → `dumpheap -stat` diff → `gcroot` |
| "Worked in the last version" | `git bisect run` with a repro script |
| Only on one user's machine | Diagnostics bundle → match environment in a VM → beta build with extra logging |

## Worked example

**Target: a .NET Discord bot that "stops responding every couple of days".** The bot runs in a Linux container on a small VPS. Server admins report it in the support channel: commands time out, then the bot comes back on its own. Nobody has a stack trace. This walks the ladder from intake to regression test — on a server, not a desktop.

**Step 1 — intake and triage.** Ask one question first: "Roughly what time did it stop, and which server?" Two reports line up with container restarts in `docker ps` (`Up 3 hours` when it should be days) and `docker inspect --format '{{.State.OOMKilled}}'` returns `true`. Severity **S2** (core feature broken, recovers on its own, no data loss). Label `area:gateway`, `regression?`.

**Step 2 — confirm with counters before guessing.** Run `dotnet-counters` inside the container (or attach from the host with the diagnostics port mounted):

Not run — check before use.
```bash
docker exec -it bot dotnet-counters monitor -p 1 --counters System.Runtime --refresh-interval 30
# watch: GC heap size, gen-2 GC count, working set, threadpool queue length
```

GC heap climbs ~40 MB an hour and never drops after gen-2 collections: a managed leak, not a native one. (Tools must be installed in the image or copied in; a `-diag` image tag or `dotnet tool install` in a debug stage are common approaches, **unverified** for your base image.)

**Step 3 — two heap snapshots hours apart.** Smaller than full dumps and they contain object graphs, not message contents — but still treat them as sensitive (they can hold user IDs and message text).

Not run — check before use.
```bash
docker exec bot dotnet-gcdump collect -p 1 -o /tmp/heap-1.gcdump
# ...3 hours later...
docker exec bot dotnet-gcdump collect -p 1 -o /tmp/heap-2.gcdump
docker cp bot:/tmp/heap-1.gcdump . ; docker cp bot:/tmp/heap-2.gcdump .
# open both in Visual Studio (or PerfView) and compare object counts
```

The diff shows `CooldownTracker` instances growing by thousands per hour, each holding a closure over a `SocketInteraction`. `gcroot` (in `dotnet-dump analyze` on a full dump, if needed) leads to a static `event Action<ulong> GuildLeft` on `GatewayEvents` that every command handler subscribes to and never unsubscribes.

**Step 4 — reproduce with the smallest test.** No Discord needed: the leak is in your code.

Not run — check before use.
```csharp
[Fact]
public void Command_handler_is_collectable_after_it_completes()
{
    var events = new GatewayEvents();
    var weak = RunOneCommand(events);
    GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect();
    Assert.False(weak.IsAlive, "a completed command is still referenced (event subscription not removed?)");
}

[MethodImpl(MethodImplOptions.NoInlining)]
private static WeakReference RunOneCommand(GatewayEvents events)
{
    var handler = new RankCommandHandler(events, new FakeLeaderboard());
    handler.HandleAsync(FakeInteraction.Slash("rank"), CancellationToken.None).GetAwaiter().GetResult();
    return new WeakReference(handler);
}
```

Run it in Release (Debug builds can extend lifetimes) and watch it **fail** before the fix. Commit the test first.

**Step 5 — fix and guard.** The handler unsubscribes in `Dispose`, and the DI registration becomes scoped per interaction so `Dispose` actually runs. Guard against the class of bug: an analyzer or review rule "no subscriptions to long-lived static events from scoped services" ([[Code Review for a Solo Developer]]), and a 6-hour soak in staging before releases ([[Load and Soak Testing for Backends]]).

**Step 6 — close the loop.** Root-cause note:

Not run — check before use.
```text
Root cause: RankCommandHandler subscribed to static GatewayEvents.GuildLeft and never unsubscribed; every /rank call leaked ~4 KB.
Why tests missed it: no lifetime/leak tests for handlers; soak test not run since the cooldown feature landed.
Guard added: collectability test per handler type; staging soak before each release; container memory alert at 70%.
```

Reply in the support channel with the fixed version and thank the admins who reported it. Delete the heap snapshots once the fix ships.

The ladder is the same for a CLI tool (ask for `--verbose` output and the exact command line), a web app (error tracker event + source maps + Playwright trace), or a desktop app (diagnostics bundle + WER mini dump) — only the evidence changes.

### Second worked example: an Android crash in a habit-tracker app

**Report:** Play Console's Android vitals shows a new crash cluster after release 3.2.0: `java.lang.IllegalStateException` in an obfuscated method `a.b.c.d`, 1.8% of users, all on Android 14 and 15. No user has written in.

1. **Make the stack readable.** The release build didn't upload its R8 `mapping.txt`, so the stack is obfuscated. Fetch the mapping from the CI artefact for the exact build (it was kept, per the release checklist), retrace with `retrace mapping.txt stacktrace.txt` (from the Android SDK command-line tools), and fix the pipeline so the mapping uploads automatically next time.
2. **Read the real stack.** `ReminderScheduler.schedule` → `AlarmManager.setExactAndAllowWhileIdle` → `SecurityException` wrapped as `IllegalStateException`. Android 14 stopped granting the exact-alarm permission by default for most new installs (**unverified** exact rule; check the Android 14 behaviour changes page).
3. **Severity.** S2: reminders silently fail and the app crashes when a reminder is saved, for a minority of users; no data loss. Fix in a patch release this week.
4. **Reproduce.** On an Android 14 emulator with a fresh install, revoke "Alarms & reminders" in app settings, save a reminder: crash. Write it down as a Maestro flow (`04_reminder_without_exact_alarm.yaml`) and as a unit test around a `canScheduleExactAlarms()` seam.
5. **Fix.** Check `canScheduleExactAlarms()` before scheduling; fall back to an inexact alarm and show a one-time explanation with a button to the permission screen.
6. **Close the loop.** The unit test and the Maestro flow join CI ([[Testing Mobile Companion Apps]]); the release checklist gets "mapping.txt uploaded" as a gate; after release 3.2.1, vitals shows the cluster dropping to zero within a week.

The same steps apply on iOS with dSYMs and the Organizer, and for a web app with source maps.

## Pitfalls

- **Asking for ten things at once.** Users go quiet. Fix: one question.
- **Full dumps from an app that holds secrets.** Secrets in a file on your disk. Fix: mini dumps, throwaway test data, consent, delete.
- **No archived PDBs.** Native stacks are useless. Fix: archive per release.
- **Fixing without a failing test.** The bug comes back. Fix: test first.
- **Leaving LocalDumps on** for users. Disk fills slowly. Fix: send the disable script too.
- **Pasting dumps or logs into AI chats.** Privacy breach. Fix: summarise the stack yourself; never upload the dump.

- **No symbols for a release build.** Obfuscated or address-only stacks. Fix: upload PDBs / dSYMs / `mapping.txt` / source maps in the release job, and keep the build artefacts.
- **Error IDs that aren't logged with the full error.** The user quotes an ID you can't find. Fix: one wrapper that logs and replies, with a test.
- **Agent fixes without a reproduction.** The symptom moves elsewhere. Fix: reproduce-first rule with evidence.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Wrapping the failing call in `try/catch` and logging | Find and fix the cause; catch only where you can recover |
| Changing several things at once "to be safe" | Smallest fix, one cause |
| Declaring a flaky failure fixed after one green run | Run it 20–50 times (`--repeat-each` in Playwright, a loop elsewhere) |
| Pasting a full crash dump or user log into a prompt | Summarise or redact first |
| Fixing the instance, not the pattern | `git grep` for the same pattern and list or fix the others |

## Checklist

- [ ] "Report a problem" with a redacted diagnostics bundle the user can preview
- [ ] Issue form or email template with version, OS, steps, expected/actual
- [ ] Global exception handlers log with context and flush
- [ ] PDBs and installers archived per release; SHA in `InformationalVersion`
- [ ] Enable/disable LocalDumps scripts ready to send
- [ ] Root cause and guard written on every closed S1/S2

- [ ] Crash reporting on in release builds with symbols/mappings/source maps uploaded per release
- [ ] Users see an error ID that maps to a logged error
- [ ] Bug-fix PRs show the reproduction failing before the fix

### What great looks like

- Every crash cluster has a readable stack, a severity, an owner and a linked regression test once fixed.
- S1 reports get a reply within 24 hours and a fix or rollback within days.
- Crash-free rate per release is tracked and compared with the previous release.
- No dump, log or bundle containing personal data leaves the machine it was collected on without consent.

## Quick reference

| Tool | Command |
|---|---|
| List .NET processes | `dotnet-dump ps` |
| Hang dump | `dotnet-dump collect -p PID --type Mini` |
| Analyse | `dotnet-dump analyze file.dmp` |
| Exception | `pe` |
| All stacks | `clrstack -all` |
| Locks | `syncblk` |
| Heap | `dumpheap -stat`, `gcroot ADDR` |
| WinDbg auto analysis | `!analyze -v` |
| Bisect | `git bisect start / bad / good / run / reset` |
| Heap snapshot (lighter than a dump) | `dotnet-gcdump collect -p PID -o heap.gcdump` |
| Was a container OOM-killed? | `docker inspect --format '{{.State.OOMKilled}}' NAME` |

## FAQ

**What should a bug report form ask for?** Version, OS/build (or browser), when it started, steps, expected vs actual, and a diagnostics bundle the user can preview. Nothing more up front.

**How fast should I reply?** Within 24–48 hours, even just "reproduced, fix planned". Ask for one extra thing at a time.

**What counts as S1?** Data loss, security issues, crash on launch for many users, paid features or purchases not working. Drop everything and hotfix or roll back.

**Do I need a crash dump for every crash?** No. If the logs have a managed stack, write the failing test from it. Dumps are for crashes with no managed stack, hangs and leaks.

**Mini dump or full dump?** Mini by default. Full only with informed consent for a specific bug, because process memory can contain personal data and secrets; delete it afterwards.

**How do I find a memory leak in a long-running service?** Counters to confirm growth, two heap snapshots hours apart, compare object counts, `gcroot` for the root, then a collectability test — as in the worked example.

**When is `git bisect` worth it?** Whenever "it worked in the last version" and you can script a repro: `git bisect run` finds the commit while you do something else.

**Can I paste a dump or log into an AI assistant?** Not if it might contain user data. Summarise the stack yourself, or redact first ([[Reviewing AI-Generated Code Checklist]]).

**How do I make an Android or iOS crash stack readable?** Upload R8 `mapping.txt` (Android) or dSYMs (iOS) for every build, and keep the build artefacts so you can retrace old stacks.

**How should a Discord bot report errors to users?** One wrapper around every command: log the error with a short random ID, reply ephemerally with that ID, and handle both the deferred and non-deferred cases.

**What should an AI agent do before fixing a bug?** Reproduce it with a failing test or script and paste the failure; state the cause in a sentence; then make the smallest fix.

## Unverified / changes fast

- `DOTNET_DbgEnableMiniDump` behaviour on Windows; ProcDump hang flags.
- MTP filter flag used in the bisect script.
- The WinUI 3 `UnhandledException` handling details (whether `Handled = true` keeps the app alive in all cases).
- Installing `dotnet-counters`/`dotnet-gcdump` in production container images; the worked example was not run on 2026-11-28.

- discord.js ephemeral reply syntax (`ephemeral` vs `flags`) in 14.28.x; Android 14 exact-alarm default behaviour; Play Console and Crashlytics feature names.

## Real-world references

- [[Errors and Fixes - .NET Build and Runtime]] — runtime exceptions and their usual causes.
- [[Template - Discord Bot]] and [[Template - .NET CLI Tool]] — service and CLI shapes used in the worked example and its variants.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — how others wrote up root causes and guards.
- [[Reference Repos - Windows Desktop Apps]] — issue templates and diagnostics features in open-source desktop apps.
- [[Release Readiness Checklist - Any App]] — archive PDBs and installers per release.
- `dotnet-gcdump` — https://learn.microsoft.com/dotnet/core/diagnostics/dotnet-gcdump
- WER LocalDumps — https://learn.microsoft.com/windows/win32/wer/collecting-user-mode-dumps

## Sources

- https://learn.microsoft.com/windows/win32/wer/collecting-user-mode-dumps — LocalDumps registry values
- https://learn.microsoft.com/et-ee/dotnet/core/diagnostics/dotnet-dump — collect/analyze, dump types
- https://learn.microsoft.com/en-US/dotnet/core/diagnostics/debug-windows-dumps — Visual Studio/WinDbg analysis
- https://techcommunity.microsoft.com/blog/askperf/ws2008-windows-error-reporting/372714
- https://learn.microsoft.com/dotnet/core/diagnostics/collect-dumps-crash — runtime dump env vars (from memory, not re-fetched 2026-11)
- https://docs.github.com/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms — issue forms (from memory)

- https://developer.android.com/build/shrink-code#decode-stack-trace — retrace with `mapping.txt` (from memory, not re-fetched 2026-12-01)
- https://developer.android.com/about/versions/14/changes/schedule-exact-alarms — exact alarms on Android 14 (from memory, not re-fetched 2026-12-01)
- https://docs.sentry.io/platforms/javascript/guides/node/ — Node SDK `captureException` and tags (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Desktop Testing Crash Reporting and CI]] · [[Debugging Techniques]]
- [[Customer Support and Refunds Playbook]] · [[Beta Testing and Manual QA]]
- [[Notifications Settings Logging and System Integration]] · [[Packaging and Installers]]
- [[Observability Logs Metrics Traces and Uptime]] · [[GPU Vendor Wrapper Design]]

- [[Analytics Crash Reporting and Experiments]] · [[Desktop Testing Crash Reporting and CI]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Mobile Testing in Depth]]
