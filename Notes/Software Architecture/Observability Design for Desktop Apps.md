---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, observability, logging, dotnet, desktop]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "The design layer of desktop observability in .NET 10: a structured log schema every process shares, stable event ID ranges with source-generated LoggerMessage methods, run IDs and W3C trace context carried across UI, helper and worker processes, a runtime verbosity switch, local counters, crash breadcrumbs, and a multi-process diagnostics bundle with a manifest, without sending anything off the machine by default."
use-when: ["setting up logging for a new desktop app before the first release", "a support case spans the UI, an elevated helper and a worker and the logs don't line up", "choosing event IDs and log fields so logs can be searched and filtered", "building a 'Report a problem' bundle that covers every process", "deciding what to log at each level without leaking personal data"]
stack: [csharp, dotnet, wpf, winui, serilog, opentelemetry, typescript, python]
level: intermediate
---

# Observability Design for Desktop Apps

> [!summary] TL;DR
> - Desktop observability is **local first**: the goal is that a user's diagnostics bundle answers "what happened" without any telemetry. Remote telemetry and crash reporting stay **opt-in**.
> - **One schema for every process:** UTC timestamp, level, **event ID + name**, category, message template, `Role`, `RunId`, `TraceId`/`SpanId`, `AppVersion`. Machine-readable files (CLEF JSON), one file per process role.
> - **Event IDs are an API.** Reserve ranges per area (1000s start-up, 3000s devices, 4000s IPC...), declare them once with `[LoggerMessage]` source-generated methods, and never reuse a number.
> - **Correlation:** a `RunId` per app launch passed to every child process, and **W3C trace context** (`Activity`) per user operation, carried in every IPC message so the helper's log lines share the UI's `TraceId`. `ActivitySource.StartActivity` returns `null` unless something listens, so register an `ActivityListener`.
> - Default level **Information** with a **temporary Debug switch** ("detailed logging for 30 minutes"), size-capped files, scrubbing before write, and a crash breadcrumb ring buffer.

## Use this note when

- You are designing logging and diagnostics for an app with more than one process or more than one major feature.
- Logs exist but are useless in support cases: free text, no IDs, no way to follow one action.
- **Read instead (don't duplicate):** [[Notifications Settings Logging and System Integration]] for the Serilog bootstrap, file sizes, PII scrubber code, global exception handlers and the "Copy diagnostics" button; [[Bug Triage Repro and Crash Dumps]] for the bug intake form, the `DiagnosticsBundle` class and dump analysis; [[Desktop Testing Crash Reporting and CI]] for Sentry and WER LocalDumps; [[Observability Logs Metrics Traces and Uptime]] for backend OpenTelemetry, collectors and alerting; [[Analytics Crash Reporting and Experiments]] for product analytics.

## The problem

Typical desktop logs after a year:

- `"Error applying profile"` with no profile, no app, no device, no exception.
- The UI log says "helper failed"; the helper log (if it exists) has different timestamps, no shared ID and a different format.
- Event IDs are `0` everywhere, so nobody can filter "all IPC failures".
- A loop logs the same warning 40,000 times a day and rotates the useful lines away.
- Full user paths (`C:\Users\RealName\...`) and window titles end up in bundles.

Backend observability advice (central collectors, dashboards, alerts) doesn't fit: there is no server, the user is offline, and you only see data when someone sends it.

## When not to go further

- **A small single-process tool** needs only: Serilog to a capped file, a global exception handler and "Open log folder". Skip event ID ranges and tracing until you add a second process or a support load.
- **Don't add OpenTelemetry exporters** to a desktop app by default. They need an endpoint, consent and a privacy policy. The `Activity`/`Meter` APIs are still worth using locally; exporting is a separate, opt-in decision.

## Design layer 1: the log schema

Every process writes the same fields, so one tool (Seq, a script, or a viewer in your app) reads all of them.

| Field | Example | Set by | Why |
|---|---|---|---|
| `@t` timestamp | `2026-11-28T14:03:22.418Z` | Logger, UTC | Merge files from several processes |
| `@l` level | `Warning` | Logger | Filter |
| `EventId` | `{ "Id": 3002, "Name": "DeviceApplyFailed" }` | `[LoggerMessage]` | Stable filter and docs anchor |
| `SourceContext` | `MyApp.Windows.Audio.CoreAudioEndpoints` | `ILogger<T>` | Which component |
| `@mt` message template | `Applying {Volume} to {DeviceId} failed` | Code | Same template = same event; values stay structured |
| `Role` | `ui`, `elevated`, `worker`, `service` | Enricher | Which process |
| `RunId` | `r-7f3c2a` (short random) | UI at launch, passed to children | Group one session across processes |
| `TraceId` / `SpanId` | W3C hex IDs | `Activity.Current` | Follow one user action across processes |
| `OperationName` | `ApplyProfile` | Activity or log scope | Human-readable action |
| `AppVersion`, `OsBuild` | `2.4.1`, `26200` | Enricher (once per file is enough) | Correlate with releases |
| `@x` exception | Type, message, stack | Logger | Root cause |

Rules:
- **Message templates, never interpolation.** `log.LogWarning("Failed for {Game}", game)`, not `$"Failed for {game}"` (analyzer CA2254 flags it).
- **Property names are PascalCase and stable**; renaming one breaks saved searches. Treat them like a public API ([[Designing APIs and SDKs]]).
- **Values are IDs, not personal data**: profile ID, device index, adapter key, exe file name (not full path).

## Design layer 2: event IDs

| Range | Area | Examples |
|---|---|---|
| 1000–1999 | Start-up, shutdown, host | 1001 `AppStarted`, 1002 `AppStopping`, 1010 `ConfigInvalid` |
| 2000–2999 | Settings, profiles, storage | 2001 `SettingsMigrated`, 2010 `ProfileSaveFailed` |
| 3000–3999 | Devices and hardware (audio, displays, input) | 3001 `DeviceDetected`, 3002 `DeviceApplyFailed`, 3020 `DefaultDeviceChanged` |
| 4000–4999 | IPC and child processes | 4001 `HelperStarted`, 4002 `HelperHandshakeFailed`, 4010 `WorkerCrashed`, 4011 `WorkerDisabled` |
| 5000–5999 | Updates, licensing, network | 5001 `UpdateAvailable`, 5010 `RemoteFetchFailed` |
| 6000–6999 | Game detection, overlays | 6001 `GameDetected`, 6002 `GameExited` |
| 9000–9999 | Unhandled errors, crashes, watchdog | 9001 `UnhandledException`, 9002 `UiThreadHang` |

- Declare them in **one file per area** with `[LoggerMessage]` partial methods. The source generator gives you allocation-free logging, compile-time template checking and the ID in one place.
- Keep a short table of IDs in the repo docs; support replies can then say "look for 4010".
- **Never reuse** a retired ID for a different meaning.

## Design layer 3: correlation across processes

Three levels of "what belongs together":

| Level | ID | Lifetime | Carried how |
|---|---|---|---|
| **Run** | `RunId` | One launch of the UI and every child it starts | `--run-id` argument to children; enricher in every process |
| **Operation** | `TraceId` | One user action ("Apply profile", "Check for updates") | `Activity` in-process; `traceparent` string in every IPC request |
| **Step** | `SpanId` | One part of the operation (OS/vendor API call, helper verb) | Child `Activity` per step |

`System.Diagnostics.Activity` uses W3C trace context by default, so `Activity.Current.Id` is a `traceparent` string (`00-<trace-id>-<span-id>-01`) that you can put in a message and parse on the other side with `ActivityContext.TryParse`. Logging picks up the IDs:
- Microsoft.Extensions.Logging: set `ActivityTrackingOptions` (TraceId, SpanId, ParentId) on `LoggerFactoryOptions`.
- Serilog: recent versions capture `TraceId`/`SpanId` from `Activity.Current` on each event (**unverified** which minimum version; check the Serilog release notes for 3.1+).

Without an `ActivityListener` (or OpenTelemetry), `ActivitySource.StartActivity` returns `null` and nothing is correlated. Register a local listener in every process.

## Design layer 4: volume, levels and switches

| Level | Use for | Default on? |
|---|---|---|
| `Trace` | Per-frame or per-poll details | Never in Release |
| `Debug` | Values and decisions needed to debug one feature | Only with the temporary switch |
| `Information` | Lifecycle and user actions: started, profile applied, update installed | Yes |
| `Warning` | Recovered problems: retry succeeded, fallback used, worker restarted | Yes |
| `Error` | A user-visible failure | Yes |
| `Critical` | The app or a feature can't continue (circuit open, crash) | Yes |

- **Budget:** a steady-state tray app should write well under 1 MB per day at Information (**rule of thumb, unverified**). Watch file growth during long soak tests.
- **De-duplicate repeated errors:** log the first, then a summary ("3002 repeated 412 times in 10 min") instead of every occurrence.
- **Runtime switch:** Help → "Detailed logging for 30 minutes" sets a `LoggingLevelSwitch` to Debug and reverts automatically, in every process (send the change over IPC).

## Design layer 5: local metrics, breadcrumbs, crash data

- **Counters with `System.Diagnostics.Metrics`** (`Meter`, `Counter<T>`, `Histogram<T>`): apply duration, device failures, worker restarts. Show them on a hidden diagnostics page and include a snapshot in the bundle. `dotnet-counters monitor` reads them live during development.
- **Breadcrumbs:** keep the last ~200 log events in a memory ring buffer, and write them in the crash handler. They survive even when file logging is broken.
- **Hangs:** a UI-thread watchdog posts a no-op to the dispatcher every second and logs `9002 UiThreadHang` with how long it took if it exceeds, for example, 2 s.
- **Crash dumps** stay off by default; see [[Bug Triage Repro and Crash Dumps]].

## Design layer 6: the multi-process diagnostics bundle

The single-process bundle is in [[Bug Triage Repro and Crash Dumps]]. For several processes, add:

| Part | Content |
|---|---|
| `manifest.json` | Bundle schema version, app version, created time (UTC), `RunId`s included, list of files with sizes and SHA-256, which redactions ran |
| `logs/ui-*.clef`, `logs/elevated-*.clef`, `logs/worker-*.clef` | Last N days per role, capped (for example 10 MB total) |
| `logs/service-*.clef` | From `%ProgramData%\MyApp\logs` if a service exists (readable by users by ACL) |
| `metrics.json` | Counter snapshot from each running process (asked over IPC; missing processes are listed as "not running") |
| `environment.json` | OS build, DPI, audio devices and driver versions, displays, install type; no user name, no machine name |
| `settings.redacted.json` | Settings with secrets and paths removed |
| `breadcrumbs.json` | Last crash's ring buffer, if any |

Rules: the user sees a preview before anything is copied or sent; the bundle never contains user documents, licence keys, tokens or window titles; paths are rewritten to `%USERPROFILE%\...`.

## Before and after

**Before:**

Not run — check before use.
```csharp
_log.LogError($"Error applying profile {profile.Name} on {path}");   // interpolated, no ID, personal data, no exception
```

**After:**

Not run — check before use.
```csharp
DeviceLog.DeviceApplyFailed(_log, ex, adapter.Key, deviceIndex, profile.Id);   // EventId 3002, structured, no PII
```

## Code

### Event IDs with source-generated logging

Not run — check before use.
```csharp
namespace MyApp.Windows.Audio;

internal static partial class DeviceLog
{
    [LoggerMessage(EventId = 3001, EventName = "DeviceDetected", Level = LogLevel.Information,
        Message = "Audio device {DeviceKey} detected, driver {DriverVersion}")]
    public static partial void DeviceDetected(ILogger logger, string deviceKey, string driverVersion);

    [LoggerMessage(EventId = 3002, EventName = "DeviceApplyFailed", Level = LogLevel.Warning,
        Message = "Applying settings via {AdapterKey} to device {DeviceIndex} failed for profile {ProfileId}")]
    public static partial void DeviceApplyFailed(ILogger logger, Exception ex, string adapterKey, int deviceIndex, Guid profileId);
}

namespace MyApp.App.Ipc;

internal static partial class IpcLog
{
    [LoggerMessage(EventId = 4002, EventName = "HelperHandshakeFailed", Level = LogLevel.Error,
        Message = "Helper handshake failed: expected protocol {Expected}, got {Actual}")]
    public static partial void HelperHandshakeFailed(ILogger logger, int expected, int actual);

    [LoggerMessage(EventId = 4010, EventName = "WorkerCrashed", Level = LogLevel.Warning,
        Message = "Worker {Role} exited with code {ExitCode}, restart {Attempt}")]
    public static partial void WorkerCrashed(ILogger logger, string role, int exitCode, int attempt);
}
```

### Shared logging setup for every process

Not run — check before use.
```csharp
// MyApp.Diagnostics (shared by UI, helper, worker)
public static class ProcessLogging
{
    public static readonly LoggingLevelSwitch Level = new(LogEventLevel.Information);

    public static void Configure(HostApplicationBuilder builder, string role, string runId, string logDir)
    {
        Directory.CreateDirectory(logDir);

        Log.Logger = new LoggerConfiguration()
            .MinimumLevel.ControlledBy(Level)
            .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
            .Enrich.FromLogContext()
            .Enrich.WithProperty("Role", role)
            .Enrich.WithProperty("RunId", runId)
            .Enrich.WithProperty("AppVersion", AppInfo.Version)
            .Enrich.With<ScrubbingEnricher>()                       // from "Notifications Settings Logging and System Integration"
            .WriteTo.File(new CompactJsonFormatter(),               // Serilog.Formatting.Compact (CLEF)
                Path.Combine(logDir, $"{role}-.clef"),
                rollingInterval: RollingInterval.Day,
                fileSizeLimitBytes: 10 * 1024 * 1024,
                rollOnFileSizeLimit: true,
                retainedFileCountLimit: 14)
            .WriteTo.Sink(Breadcrumbs.Instance)                     // ring buffer, last 200 events
            .CreateLogger();

        builder.Logging.ClearProviders();
        builder.Logging.Configure(o => o.ActivityTrackingOptions =
            ActivityTrackingOptions.TraceId | ActivityTrackingOptions.SpanId | ActivityTrackingOptions.ParentId);
        builder.Services.AddSerilog(dispose: true);                 // Serilog.Extensions.Hosting

        Tracing.EnsureListener();
    }
}
```

### Activities: local listener, operation spans, propagation over IPC

Not run — check before use.
```csharp
public static class Tracing
{
    public static readonly ActivitySource Source = new("MyApp", AppInfo.Version);
    private static ActivityListener? _listener;

    // Without a listener, StartActivity returns null and nothing correlates.
    public static void EnsureListener()
    {
        if (_listener is not null) return;
        _listener = new ActivityListener
        {
            ShouldListenTo = s => s.Name == "MyApp",
            Sample = (ref ActivityCreationOptions<ActivityContext> _) => ActivitySamplingResult.AllData
        };
        ActivitySource.AddActivityListener(_listener);
    }

    public static Activity? StartOperation(string name) =>
        Source.StartActivity(name, ActivityKind.Internal);

    // Receiving side: continue the caller's trace.
    public static Activity? StartFromRemote(string name, string? traceParent) =>
        traceParent is not null && ActivityContext.TryParse(traceParent, null, out var parent)
            ? Source.StartActivity(name, ActivityKind.Server, parent)
            : Source.StartActivity(name, ActivityKind.Server);
}

// UI: one operation per user action, traceparent in the request
public async Task ApplyProfileAsync(Profile profile, CancellationToken ct)
{
    using var op = Tracing.StartOperation("ApplyProfile");
    op?.SetTag("profile.id", profile.Id);

    var request = new VerbRequest(ElevatedVerb.SetPowerPlan, (int)profile.PowerPlan,
        TraceParent: Activity.Current?.Id ?? "");
    var result = await _helper.SendAsync(request, ct);
    if (!result.Ok) op?.SetStatus(ActivityStatusCode.Error, result.ErrorCode);
}

// Helper: same TraceId in its log lines
public VerbResult Handle(VerbRequest req)
{
    using var act = Tracing.StartFromRemote($"Verb.{req.Verb}", req.TraceParent);
    _log.LogInformation("Handling {Verb} with {Value}", req.Verb, req.Value);
    // ...
    return new VerbResult(true, null);
}
```

Pass `RunId` to children the same way as the parent PID in [[Multi-Process Desktop Architecture]] (`--run-id r-7f3c2a`).

### Temporary verbose logging across processes

Not run — check before use.
```csharp
public sealed class VerboseLoggingWindow(TimeProvider time, IEnumerable<IChildProcessChannel> children, ILogger<VerboseLoggingWindow> log)
{
    private CancellationTokenSource? _revert;

    public async Task EnableAsync(TimeSpan duration)
    {
        ProcessLogging.Level.MinimumLevel = LogEventLevel.Debug;
        foreach (var c in children) await c.TrySendAsync(new SetLogLevel("Debug"));
        log.LogInformation("Detailed logging enabled for {Minutes} minutes", duration.TotalMinutes);

        _revert?.Cancel();
        _revert = new CancellationTokenSource();
        _ = RevertLaterAsync(duration, _revert.Token);
    }

    private async Task RevertLaterAsync(TimeSpan duration, CancellationToken ct)
    {
        try { await Task.Delay(duration, time, ct); } catch (OperationCanceledException) { return; }
        ProcessLogging.Level.MinimumLevel = LogEventLevel.Information;
        foreach (var c in children) await c.TrySendAsync(new SetLogLevel("Information"));
    }
}
```

### De-duplicating a noisy event

Not run — check before use.
```csharp
public sealed class RepeatSuppressor(TimeProvider time, TimeSpan window)
{
    private readonly ConcurrentDictionary<int, (DateTimeOffset First, int Count)> _seen = new();

    // Returns true if the caller should log now; otherwise counts silently.
    public bool ShouldLog(int eventId, out int suppressed)
    {
        var now = time.GetUtcNow();
        suppressed = 0;
        var entry = _seen.GetOrAdd(eventId, _ => (now, 0));
        if (now - entry.First > window)
        {
            suppressed = Math.Max(0, entry.Count - 1);   // Count includes the one we logged
            _seen[eventId] = (now, 1);                   // this occurrence is logged now
            return true;
        }
        _seen[eventId] = (entry.First, entry.Count + 1);
        return entry.Count == 0;
    }
}
// if (_repeat.ShouldLog(3002, out var n)) { DeviceLog.DeviceApplyFailed(...); if (n > 0) _log.LogWarning("3002 repeated {Count} times", n); }
```

### Manifest for a multi-process bundle

Not run — check before use.
```csharp
public sealed record BundleFile(string Path, long Bytes, string Sha256);
public sealed record BundleManifest(
    int SchemaVersion, string AppVersion, DateTimeOffset CreatedUtc,
    IReadOnlyList<string> RunIds, IReadOnlyList<string> RolesIncluded, IReadOnlyList<string> RolesNotRunning,
    IReadOnlyList<string> RedactionsApplied, IReadOnlyList<BundleFile> Files);

// Collect: own logs + service logs (ProgramData) + live metrics from running children over IPC,
// redact, write manifest last, then show the preview dialog before zipping.
```

## Decision guide

| If | Then |
|---|---|
| Single process, few users | Serilog capped file + exception handler + "Open log folder" |
| Second process or support load grows | Shared schema, event ID ranges, `RunId` |
| Actions cross processes | `Activity` + `traceparent` in every IPC message |
| A support case needs more detail | Temporary verbose switch, not a permanently higher level |
| Need numbers (failures, durations) | `System.Diagnostics.Metrics` counters, snapshot in the bundle |
| Want remote crash data | Opt-in Sentry or similar ([[Desktop Testing Crash Reporting and CI]]) |
| Want aggregate usage data | Opt-in analytics, separate from logs ([[Analytics Crash Reporting and Experiments]]) |
| Service failures that admins must see | Also write to the Windows Event Log (source registered by the installer) |

## Checklist

- [ ] Every process uses the same schema and CLEF file format, one file family per role.
- [ ] Event ID ranges documented; all Warning+ events have IDs via `[LoggerMessage]`.
- [ ] No interpolated log messages (CA2254 enabled as a warning or error).
- [ ] `RunId` generated by the UI and passed to every child.
- [ ] `ActivityListener` registered in every process; IPC requests carry `traceparent`.
- [ ] Default level Information; temporary Debug switch reverts automatically in all processes.
- [ ] Files capped by size and count; repeated errors de-duplicated.
- [ ] Scrubbing runs before writing; paths rewritten; no secrets, titles or user names.
- [ ] Crash breadcrumbs written by the crash handler.
- [ ] Bundle includes all roles, a manifest and a preview step.
- [ ] Remote telemetry is opt-in and documented in the privacy policy ([[GDPR and Data Protection for Small Apps]]).

## Worked example

### Example audio-switcher tray tool: solving "my speakers stay muted after I quit the game" from a bundle alone

The app switches output to a Bluetooth headset at a set volume while a chosen game runs, then restores the previous device.

**The ticket.** "Sometimes after I close Apex my speakers stay muted and sound keeps going to the headset. Happens maybe once a week." No repro on the developer's machine. The user pressed **Report a problem**, which produced the bundle from layer 6.

**Before this design**, the log for the same situation read:

```
2026-10-02 21:14:07 INFO Game started
2026-10-02 21:14:07 INFO Applied
2026-10-02 22:41:55 INFO Restored
```

No process names, no device, no correlation with the worker, no event IDs to filter on, local time with no offset. Nothing to go on.

**With the schema and event IDs**, the same evening reads (CLEF, trimmed):

```json
{"@t":"2026-11-26T21:14:07.120Z","@l":"Information","EventId":{"Id":3101,"Name":"GameDetected"},"Role":"ui","RunId":"r-7f3c","TraceId":"4bf9…","Process":"r5apex","Device":"BT-HS-9F2E-#1"}
{"@t":"2026-11-26T21:14:07.164Z","@l":"Information","EventId":{"Id":3201,"Name":"ProfileApplied"},"Role":"worker","RunId":"r-7f3c","TraceId":"4bf9…","Device":"BT-HS-9F2E-#1","Level":80}
{"@t":"2026-11-26T21:52:31.004Z","@l":"Warning","EventId":{"Id":3302,"Name":"DeviceTopologyChanged"},"Role":"ui","RunId":"r-7f3c","Added":["BT-HS-9F2E-#2"],"Removed":["BT-HS-9F2E-#1"]}
{"@t":"2026-11-26T22:41:55.880Z","@l":"Information","EventId":{"Id":3102,"Name":"GameExited"},"Role":"ui","RunId":"r-7f3c","TraceId":"9a01…","Process":"r5apex"}
{"@t":"2026-11-26T22:41:55.912Z","@l":"Warning","EventId":{"Id":3210,"Name":"RestoreTargetMissing"},"Role":"worker","RunId":"r-7f3c","TraceId":"9a01…","Device":"BT-HS-9F2E-#1"}
```

Reading by event ID tells the story in five lines: the headset **re-enumerated** mid-session (3302, after it reconnected from sleep with a new instance suffix), so at game exit the restore targeted an ID that no longer existed (3210) and the new instance stayed the default output. The `TraceId` ties the UI's exit event to the worker's failed restore across processes.

**Finding it fast.** Because event IDs are stable, the triage script is a filter, not a read-through:

```powershell
# Show only device warnings across every process log in the bundle
Get-ChildItem .\bundle\logs\*.clef | Get-Content |
  ConvertFrom-Json |
  Where-Object { $_.'@l' -eq 'Warning' -and $_.EventId.Id -ge 3000 -and $_.EventId.Id -lt 4000 } |
  Select-Object '@t', Role, @{n='Event';e={$_.EventId.Name}}, Device
```

**The fix and the new event.** Restore now matches devices by a stable key (the Bluetooth address / container ID) rather than the instance suffix, and a new event documents the fallback:

Not run — check before use.
```csharp
internal static partial class DeviceLog
{
    // 3200–3299: profile apply/restore. Never reuse a number.
    [LoggerMessage(EventId = 3211, EventName = "RestoreMatchedByContainer", Level = LogLevel.Information,
        Message = "Restore target {OldDevice} matched {NewDevice} by container ID")]
    public static partial void RestoreMatchedByContainer(ILogger logger, string oldDevice, string newDevice);
}
```

A test feeds the recorded sequence (apply → topology change → exit) into the controller with fake adapters and asserts both the restore and the 3211 event. The bundle that solved it had **no personal data**: process names are game executables, device IDs are hardware identifiers that the scrubber hashes before writing (the hashes here are shortened for reading). Event range planning and the scrubber rules are in the layers above and in [[Notifications Settings Logging and System Integration]].

### Roblox game: server error aggregation without spamming yourself

Roblox servers are short-lived and there's no bundle to ask for, so the equivalent is **aggregating** errors on the server and sending a compact summary to your own endpoint or analytics, never every error line.

Not run — check before use.
```lua
--!strict
local ScriptContext = game:GetService("ScriptContext")
local HttpService = game:GetService("HttpService")

local counts: { [string]: { n: number, sample: string } } = {}

ScriptContext.Error:Connect(function(message: string, trace: string, scriptInstance: Instance?)
	local where = scriptInstance and scriptInstance:GetFullName() or "?"
	local key = where .. "|" .. (message:gsub("%d+", "N"))         -- group "index 17" and "index 42"
	local entry = counts[key]
	if entry then entry.n += 1 else counts[key] = { n = 1, sample = trace } end
end)

task.spawn(function()
	while true do
		task.wait(300)                                             -- flush every 5 minutes
		if next(counts) then
			local batch = counts
			counts = {}
			pcall(HttpService.PostAsync, HttpService, "https://YOUR_ENDPOINT/errors",
				HttpService:JSONEncode({ placeVersion = game.PlaceVersion, jobId = game.JobId, errors = batch }))
		end
	end
end)
```

The fields mirror the desktop schema: version (`PlaceVersion` ≈ `AppVersion`), run (`JobId` ≈ `RunId`), a stable grouping key (≈ event ID). Don't include player names or chat in payloads. For gameplay funnels use Roblox's built-in analytics events rather than your own endpoint where they fit ([[Analytics, Live Ops and Events]]).

## The same schema in Node and Python

Electron main processes, Node CLIs, Discord bots and Python tools need exactly the same design: structured JSON lines, stable event names, a run ID, an operation ID carried through async code, and scrubbing before write.

### Node / TypeScript: pino with an operation context

Not run — check before use. (pino 9.x API from memory.)
```ts
// infra/log.ts — one logger per process; operation IDs flow through async code via AsyncLocalStorage
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import pino from "pino";

type OpContext = { opId: string; op: string; guildId?: string; userIdHash?: string };
const opStore = new AsyncLocalStorage<OpContext>();

export const runId = `r-${randomUUID().slice(0, 8)}`;

export const log = pino({
  level: process.env.LOG_LEVEL ?? "info",
  base: { role: process.env.APP_ROLE ?? "main", runId, appVersion: process.env.APP_VERSION ?? "dev" },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: { paths: ["*.token", "*.password", "*.authorization", "req.headers.cookie"], censor: "[redacted]" },
  mixin: () => opStore.getStore() ?? {},            // every line inside an operation carries its IDs
});

/** Run `fn` as one traceable operation (a command, a request, a job run). */
export function withOperation<T>(op: string, extra: Omit<OpContext, "opId" | "op">, fn: () => Promise<T>): Promise<T> {
  return opStore.run({ opId: randomUUID(), op, ...extra }, fn);
}

/** Stable event names, declared once: the TypeScript equivalent of [LoggerMessage] event IDs. */
export const LogEvents = {                 // named LogEvents so it does not clash with discord.js `Events`
  CommandFailed: "cmd.failed",          // 4xxx-style grouping by prefix
  CommandSlow: "cmd.slow",
  DbRetry: "db.retry",
  GatewayReconnect: "gateway.reconnect",
} as const;
```

Not run — check before use.
```ts
// entry/bot.ts (excerpt) — every interaction is one operation
client.on(Events.InteractionCreate, (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  void withOperation(`cmd:${interaction.commandName}`, { guildId: interaction.guildId ?? undefined }, async () => {
    const started = performance.now();
    try {
      await commands.get(interaction.commandName)?.execute(interaction);
    } catch (err) {
      log.error({ event: LogEvents.CommandFailed, err }, "command failed");
    } finally {
      const ms = Math.round(performance.now() - started);
      if (ms > 2_000) log.warn({ event: LogEvents.CommandSlow, ms }, "slow command");
    }
  });
});
```

Hash or omit user IDs when logs leave the machine; guild and channel IDs are usually enough to debug and are less personal ([[GDPR and Data Protection for Small Apps]]). In Electron, pass `runId` to the renderer through the preload bridge and send renderer errors to the main process logger over IPC, so one file holds both sides.

### Python: stdlib logging as JSON with contextvars

Not run — check before use. (Standard library only.)
```python
# infra/logging_setup.py
import contextvars
import json
import logging
import re
import sys
import uuid
from datetime import datetime, timezone

RUN_ID = f"r-{uuid.uuid4().hex[:8]}"
op_id: contextvars.ContextVar[str | None] = contextvars.ContextVar("op_id", default=None)
op_name: contextvars.ContextVar[str | None] = contextvars.ContextVar("op_name", default=None)

SECRET = re.compile(r"(?i)(token|password|secret|authorization)=([^\s&]+)")

class JsonFormatter(logging.Formatter):
    def __init__(self, role: str, version: str) -> None:
        super().__init__()
        self.role, self.version = role, version

    def format(self, record: logging.LogRecord) -> str:
        entry = {
            "t": datetime.fromtimestamp(record.created, timezone.utc).isoformat(timespec="milliseconds"),
            "level": record.levelname,
            "logger": record.name,
            "event": getattr(record, "event", None),        # pass extra={"event": "db.retry"}
            "msg": SECRET.sub(r"\1=[redacted]", record.getMessage()),
            "role": self.role, "runId": RUN_ID, "version": self.version,
            "opId": op_id.get(), "op": op_name.get(),
        }
        if record.exc_info:
            entry["exc"] = self.formatException(record.exc_info)
        return json.dumps({k: v for k, v in entry.items() if v is not None}, ensure_ascii=False)

def configure(role: str, version: str, level: str = "INFO", path: str | None = None) -> None:
    handler = logging.FileHandler(path, encoding="utf-8") if path else logging.StreamHandler(sys.stderr)
    handler.setFormatter(JsonFormatter(role, version))
    root = logging.getLogger()
    root.handlers[:] = [handler]
    root.setLevel(level)

class operation:
    """`async with operation("cmd:rank"):` or `with operation(...)` — sets IDs for every log line inside."""
    def __init__(self, name: str) -> None:
        self.name = name
    def __enter__(self):
        self._t = (op_id.set(uuid.uuid4().hex[:12]), op_name.set(self.name))
        return self
    def __exit__(self, *exc):
        op_id.reset(self._t[0]); op_name.reset(self._t[1])
    async def __aenter__(self):
        return self.__enter__()
    async def __aexit__(self, *exc):
        self.__exit__(*exc)
```

`contextvars` follow asyncio tasks, so every log line written while handling one interaction carries its `opId`, even across `await`s and in tasks created inside it. Use a `RotatingFileHandler` with a size cap for desktop and CLI tools.

## What great looks like

- [ ] Any single user action can be followed across every process and async hop by one ID.
- [ ] Log lines are structured JSON with stable field names and event names/IDs; nothing important exists only as free text.
- [ ] Secrets and personal data are removed **before** writing, by code, not by people reading bundles.
- [ ] Default verbosity is low; a time-limited verbose switch exists for support.
- [ ] A user can produce a diagnostics bundle in two clicks (or one command), and support can answer "what happened" from it without remote telemetry.
- [ ] Remote telemetry and crash upload are opt-in with a clear description (UK/EU GDPR and ePrivacy; sensible default in the US too).
- [ ] Repeated errors are de-duplicated or rate-limited so they cannot rotate useful lines away.

## Telling an AI agent to keep logging useful

```markdown
## Logging rules
- Use the project logger (infra/log.*), never console.log/print in app code.
- Structured logging only: a stable event name/ID plus fields. No string interpolation of values into messages.
- Wrap each command/request/job in an operation (withOperation / `with operation(...)` / Activity) so lines share an ID.
- Never log tokens, passwords, keys, full request/response bodies, clipboard or document contents, or full paths
  containing user names. Log IDs and outcomes.
- Errors: pass the error object, not just its message. Log at the boundary once; do not log-and-rethrow at every layer.
- New event names go in the Events table with a one-line meaning.
```

### Common AI mistakes with logging

| Mistake | Effect | Fix |
|---|---|---|
| `console.log(JSON.stringify(user))` while debugging, left in | Personal data in logs | Project logger with redaction; lint rule against `console.log` |
| Logs and rethrows at every layer | Same error five times, noisy and misleading | Log once at the boundary |
| Interpolated messages (`f"failed for {user}"`) | Cannot group or search by event | Event name + fields |
| Logs inside hot loops at info level | Disk filled, useful lines rotated away | Debug level, sampling, counters |
| Adds a telemetry SDK on by default | Privacy and consent problems | Opt-in, documented |

## Pitfalls

- **`StartActivity` returning `null`** because nothing listens, so `TraceId` is always empty. Fix: register an `ActivityListener` (or OpenTelemetry) at start-up.
- **Clock-based merging only.** Timestamps across processes are close but not exact; merge by `RunId` and `TraceId`, then time.
- **Event ID 0 everywhere.** Fix: `[LoggerMessage]` for anything Warning and above.
- **Logging inside tight loops** at Information. Fix: Debug level plus de-duplication; metrics for rates.
- **Elevated helper logs in a folder the UI can't read**, or a service logging into a user's profile. Fix: helper logs in the user's log folder (same user account, elevated token; check the file ACL in testing, **unverified** for every setup), service logs in `%ProgramData%\MyApp\logs` with read access for users.
- **Exceptions logged as `ex.Message` only.** Fix: pass the exception object as the first argument.
- **Scrubbing after the fact in the bundle only.** Secrets already sat in files on disk. Fix: scrub in an enricher before writing.
- **Verbose logging left on** after a support case. Fix: time-limited switch only.

## FAQ

**Serilog, NLog or plain `Microsoft.Extensions.Logging`?**
Log through `ILogger<T>` with `[LoggerMessage]` everywhere, and pick a provider at the root. Serilog with the compact JSON formatter is the common choice for CLEF files; the code never depends on it directly.

**Do I need OpenTelemetry in a desktop app?**
Not for local logs. Use `Activity`/`ActivitySource` for trace IDs (they're in the BCL) and add the OpenTelemetry exporter only if you run an opt-in remote backend.

**How do I pick event ID ranges?**
One block of 1,000 per area (start-up, settings, devices, IPC, licensing, updates), written in one file with a comment "never reuse". IDs are searched by support scripts, so treat them as a public contract.

**What must never be logged?**
Passwords, keys, user document contents, licence keys in full, tokens, clipboard contents, and personal paths without scrubbing. In any app that stores secrets or private notes, log item IDs and outcomes, never titles or URLs.

**How big should log files get?**
Cap each process's files by size and count (for example a few MB each, a handful of files) and keep the verbose switch time-limited. The 1 MB/day budget in this note is a rule of thumb (**unverified**).

**Should telemetry be on by default?**
No for a desktop app sold in the UK or EU (GDPR and ePrivacy), and it's the safer default in the US too: make remote telemetry and crash upload opt-in and explain what's sent. Local logs are fine by default ([[Analytics and Metrics for a Paid Desktop App]]).

**How do I correlate logs across the UI and an elevated helper?**
Pass the `RunId` on the command line and `traceparent` in every IPC message, and log both in every line, as in the worked example.

**What's the Roblox equivalent of a diagnostics bundle?**
There isn't one; aggregate errors per server with `ScriptContext.Error`, group them by a stable key, and flush summaries periodically, as shown above.

## Unverified / changes fast

- Minimum Serilog version that captures `TraceId`/`SpanId` from `Activity.Current` automatically (**unverified**; 3.1+ from memory).
- Whether `CompactJsonFormatter` writes trace and span IDs as `@tr`/`@sp` in current Serilog.Formatting.Compact (**unverified**).
- Default file ACLs for files created by an elevated process in the user's `%LOCALAPPDATA%` (**unverified**; test it).
- Log volume budget of 1 MB per day is a rule of thumb (**unverified**).
- *(Added 2026-12-01, not run)* pino `mixin`, `redact` and `stdTimeFunctions.isoTime` options are from memory of pino 8/9.

## Real-world references

- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Roblox's 2021 outage and Cloudflare's incidents show how missing or misleading telemetry slows recovery.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys' per-module logs and bug-report bundle tool.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — PresentMon and CapFrameX: ETW-based frame telemetry for the overlay.
- [[Standards, RFCs and Specs Every App Developer Meets]] — W3C Trace Context and ISO 8601 timestamps.
- W3C, "Trace Context" — https://www.w3.org/TR/trace-context/
- Microsoft Learn, "Compile-time logging source generation" — https://learn.microsoft.com/en-us/dotnet/core/extensions/logger-message-generator
- CLEF format — https://clef-json.org/

## Sources

- https://learn.microsoft.com/en-us/dotnet/core/extensions/logger-message-generator — `[LoggerMessage]` attributes, `EventId`, `EventName` (from knowledge; not re-fetched 2026-11-28).
- https://learn.microsoft.com/en-us/dotnet/core/diagnostics/distributed-tracing-instrumentation-walkthroughs — `ActivitySource`, `ActivityListener`, W3C IDs (from knowledge; not re-fetched 2026-11-28).
- https://learn.microsoft.com/en-us/dotnet/core/diagnostics/metrics-instrumentation — `Meter`, `Counter<T>`, `Histogram<T>`, `dotnet-counters` (from knowledge; not re-fetched 2026-11-28).
- https://clef-json.org/ — CLEF field names `@t`, `@mt`, `@l`, `@x` (from knowledge; not re-fetched 2026-11-28).

## Related

- [[Notifications Settings Logging and System Integration]] — Serilog bootstrap, scrubber, exception handlers, "Copy diagnostics"
- [[Bug Triage Repro and Crash Dumps]] — bundle code, intake, dumps
- [[Desktop Testing Crash Reporting and CI]] — Sentry, WER, soak tests
- [[Observability Logs Metrics Traces and Uptime]] — backend side
- [[Multi-Process Desktop Architecture]] — the processes being correlated
- [[IPC and Background Workers]] — where `traceparent` travels
- [[Error Handling Result Types and Resilience]] — which failures become which log levels
- [[Debugging Techniques]] · [[Profiling CPU and Memory]]
- [[Logging and Telemetry for Desktop Apps]] · [[Discord Bot Architecture and Scaling]] — logging in other app types
- [[Software Architecture MOC]]
