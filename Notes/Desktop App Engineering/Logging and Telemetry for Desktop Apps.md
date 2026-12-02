---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [desktop, logging, telemetry, opentelemetry, privacy, support, crash-reporting, tauri, electron]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "One place for desktop logging and telemetry in .NET 10: ILogger plus Serilog with a fixed event schema and EventIds, rolling file limits, session and crash correlation IDs, a scrubbed diagnostics bundle the user previews before sending, an opt-in counted-events telemetry queue, when OpenTelemetry is worth it on a client, and EU/UK GDPR rules."
use-when: ["setting up logging in a new WPF or WinUI 3 app", "designing what goes in a support diagnostics zip", "adding opt-in usage telemetry or OpenTelemetry metrics to a desktop app", "linking a crash report to the user's log and support email", "checking telemetry against EU/UK GDPR before release"]
stack: [csharp, dotnet, wpf, winui3, serilog, microsoft-extensions-logging, opentelemetry, sentry]
level: intermediate
---

# Logging and Telemetry for Desktop Apps

> [!summary] TL;DR
> - **Write code against `ILogger<T>`** (Microsoft.Extensions.Logging) and use **Serilog as the provider**. Declare hot or important messages with the `[LoggerMessage]` source generator, and give every one a fixed **EventId** from a per-area range.
> - **Four layers, each with its own consent rule:** local log (always on, never leaves the PC) → diagnostics bundle (the user makes it and previews it) → crash reports (opt-in) → usage telemetry (opt-in, off by default, counted events only).
> - **Correlate with three random IDs:** a `SessionId` per launch, a short `SupportCode` shown to the user, and a resettable `TelemetryId` used only when telemetry is on. Never use the machine hash or the licence ID for this.
> - **Cap everything:** 5–10 MB per file, 7–14 files, a hard total under about 100 MB, and a telemetry queue under 1 MB that is dropped when full.
> - **OpenTelemetry on the client** pays off only if you already run an OTLP backend. For most paid utilities, a tiny HTTPS endpoint that takes daily counted-event batches is simpler, cheaper and easier to explain in a privacy notice.

## Use this note when
- You are starting the logging layer of a new desktop app, or replacing ad-hoc `Debug.WriteLine` calls.
- Support keeps asking users for "the log" and you want a one-click, privacy-safe bundle.
- You want to know how many people use a feature without collecting personal data.
- Wrong note?
  - The Serilog file sink options, the privacy scrubber enricher and the global exception handlers are in [[Notifications Settings Logging and System Integration]]. This note builds on them.
  - Sentry setup and WER LocalDumps are in [[Desktop Testing Crash Reporting and CI]].
  - Server-side logs, metrics and traces are in [[Observability Logs Metrics Traces and Uptime]].
  - Which product metrics to track is in [[Analytics and Metrics for a Paid Desktop App]].

## The four layers

| Layer | Default | Leaves the PC? | Who triggers it | Contents |
|---|---|---|---|---|
| **Local log** | On | Never by itself | The app | Lifecycle, errors, warnings, timings. Scrubbed of paths and secrets |
| **Diagnostics bundle** | Off until clicked | Only if the user attaches it to an email or form | The user (Help > Create diagnostics file) | Last N log files, system info, redacted settings, a manifest. Previewed first |
| **Crash report** | Opt-in (asked once) | Yes, to Sentry or your endpoint | An unhandled exception | Stack trace, app version, OS build, SessionId. No PII |
| **Usage telemetry** | Off (opt-in) | Yes, batched daily | Counted events | "feature X used N times today", app version, OS major version, arch |

Keep the layers separate in code. Each one has its own consent flag, and turning one off must never break another.

## Logging API: ILogger in code, Serilog underneath

- **`ILogger<T>` everywhere.** View models, services and workers depend on `ILogger<T>` and never on Serilog types. That keeps tests simple: use `NullLogger<T>.Instance` or `FakeLogger` from `Microsoft.Extensions.Diagnostics.Testing` ([[Test Doubles Mocking and OS Seams]]).
- **Serilog as the provider.** Register it with `builder.Services.AddSerilog(...)` (Serilog.Extensions.Hosting). The two-stage bootstrap is in [[Notifications Settings Logging and System Integration]].
- **`[LoggerMessage]` source generator.** It skips work when the level is disabled, it fixes the template at compile time (which stops interpolation leaks), and it carries the EventId. Use it for anything logged often or anything support will search for.
- **Analyzer rules:** turn on CA2254 (the template should be a static expression) and CA1848 (use LoggerMessage delegates) as warnings in `Directory.Build.props`.

### Event schema (every event carries these)

| Property | Source | Example | Why |
|---|---|---|---|
| `@t` Timestamp | Serilog | `2026-11-28T09:14:03.112Z` (UTC in files) | Ordering across processes |
| `@l` Level | Serilog | `Warning` | Filtering |
| `EventId.Id` / `EventId.Name` | `[LoggerMessage]` | `2101` / `HotkeyRegisterFailed` | Stable search key across versions and languages |
| `SourceContext` | `ILogger<T>` | `MyUtility.Hotkeys.HotkeyService` | Which component |
| `AppVersion` | Enricher | `1.6.0+a1b2c3d` | Matches the release and Sentry |
| `Channel` | Enricher | `stable` / `beta` | Beta noise vs stable |
| `SessionId` | Enricher | `s_7KQ2M9` (random per launch) | Join log, crash and support ticket |
| `ProcessKind` | Enricher | `ui` / `helper` / `updater` | Multi-process apps |
| `Arch` | Enricher | `arm64` / `x64-emulated` | See [[Windows on ARM64 for Desktop Apps]] |
| `OsBuild` | Enricher (once, at start) | `26200.7171` | Driver and OS regressions |

**EventId ranges** (pick once, write them in `docs/logging.md`):

| Range | Area |
|---|---|
| 1000–1099 | Startup and shutdown, single instance |
| 1100–1199 | Settings load, save and migration |
| 2000–2099 | Tray and windows |
| 2100–2199 | Hotkeys |
| 3000–3999 | The app's core feature (profiles, sync, capture) |
| 4000–4099 | Updates |
| 4100–4199 | Licensing (never log the key, see [[In-App Licensing Engineering]]) |
| 5000–5099 | Telemetry and diagnostics themselves |
| 9000–9999 | Unhandled and fatal |

Never reuse a retired ID for a different meaning. Support macros and log searches depend on IDs staying stable.

### File format and rolling

| Choice | Pick this when | Package |
|---|---|---|
| **Plain text** (`{Timestamp} [{Level:u3}] ({EventId.Id}) {SourceContext}: {Message:lj}`) | Users and you read logs by eye. Most utilities | `Serilog.Sinks.File` |
| **CLEF JSON** (one JSON object per line) | You parse logs with a tool, Seq, or a "log viewer" page in the app | `Serilog.Formatting.Compact` (`new CompactJsonFormatter()`) |
| **Both** | Rarely worth it: doubled disk I/O | - |

Rolling rules that suit a tray app running for weeks:
- `rollingInterval: RollingInterval.Day`, `rollOnFileSizeLimit: true`, `fileSizeLimitBytes: 5–10 MB`, `retainedFileCountLimit: 7–14`.
- Wrap the file sink in `Serilog.Sinks.Async` so a slow or antivirus-scanned disk never stalls the UI thread. Always call `Log.CloseAndFlushAsync()` on exit, or the last events are lost.
- One file per process kind (`myutility-ui-.log`, `myutility-helper-.log`). An elevated helper writing to the user's file causes ACL trouble.
- Add a hard total cap. On start-up, delete the oldest files if the log folder is over about 100 MB. `retainedFileCountLimit` doesn't protect you from 14 files of 10 MB from each of three processes.

## Correlation IDs

| ID | Lifetime | Shown to user? | Sent where | Rule |
|---|---|---|---|---|
| `SessionId` | One launch | In the diagnostics file and About box | Log, crash report tag, telemetry batch (if on) | `RandomNumberGenerator`, 6–8 chars base32 |
| `SupportCode` | One diagnostics bundle | Yes: "Quote code K7Q2-M9XD in your email" | Only inside the bundle and the email | Lets you find the bundle in your inbox |
| `TelemetryId` | Until the user resets it, or 90 days | Settings > Privacy (with a Reset button) | Telemetry only | Random, **not derived from hardware**. Deleted when telemetry is turned off |
| Machine hash | Until Windows reinstall | No | Licence server only | Never in logs or telemetry ([[In-App Licensing Engineering]]) |

**Crash correlation flow:**
1. On launch, write `session.lock` containing the SessionId and start time.
2. On clean exit, delete it.
3. On the next launch, if `session.lock` still exists, the previous session ended badly (crash, kill or power loss). Log `PreviousSessionEndedUnexpectedly` with the old SessionId.
4. If crash reports are on, Sentry already has the event tagged with that SessionId. If they're off, offer "The app closed unexpectedly last time. Create a diagnostics file?"
5. Support searches Sentry and the bundle by the same SessionId.

## Code

Not run — check before use.
```csharp
// Logging/Log.cs: source-generated, stable EventIds. Never interpolate.
using Microsoft.Extensions.Logging;

namespace MyUtility.Logging;

public static partial class AppLog
{
    [LoggerMessage(EventId = 1000, EventName = "AppStarted", Level = LogLevel.Information,
        Message = "Started {Version} ({Channel}, {InstallKind}) in {StartupMs} ms")]
    public static partial void AppStarted(this ILogger log, string version, string channel, string installKind, long startupMs);

    [LoggerMessage(EventId = 1001, EventName = "PreviousSessionEndedUnexpectedly", Level = LogLevel.Warning,
        Message = "Previous session {PreviousSessionId} did not exit cleanly (started {StartedUtc:o})")]
    public static partial void PreviousSessionEndedUnexpectedly(this ILogger log, string previousSessionId, DateTimeOffset startedUtc);

    [LoggerMessage(EventId = 2101, EventName = "HotkeyRegisterFailed", Level = LogLevel.Warning,
        Message = "Hotkey {Gesture} could not be registered (Win32 error {Win32Error})")]
    public static partial void HotkeyRegisterFailed(this ILogger log, string gesture, int win32Error);

    [LoggerMessage(EventId = 5001, EventName = "DiagnosticsCreated", Level = LogLevel.Information,
        Message = "Diagnostics bundle {SupportCode} created ({SizeKb} KB, {FileCount} files)")]
    public static partial void DiagnosticsCreated(this ILogger log, string supportCode, long sizeKb, int fileCount);
}
```

Not run — check before use.
```csharp
// Logging/SessionContext.cs: per-launch IDs, the enricher and the unclean-exit marker.
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using Serilog.Core;
using Serilog.Events;

namespace MyUtility.Logging;

public sealed class SessionContext
{
    private const string Alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L
    public string SessionId { get; } = "s_" + RandomCode(6);
    public DateTimeOffset StartedUtc { get; } = DateTimeOffset.UtcNow;
    public string Arch { get; } = ArchInfo.Describe();      // "x64", "arm64", "x64-emulated"

    public static string RandomCode(int length)
    {
        Span<char> c = stackalloc char[length];
        for (int i = 0; i < length; i++) c[i] = Alphabet[RandomNumberGenerator.GetInt32(Alphabet.Length)];
        return new string(c);
    }
}

public sealed class SessionEnricher(SessionContext session, string processKind) : ILogEventEnricher
{
    public void Enrich(LogEvent e, ILogEventPropertyFactory f)
    {
        e.AddPropertyIfAbsent(f.CreateProperty("SessionId", session.SessionId));
        e.AddPropertyIfAbsent(f.CreateProperty("ProcessKind", processKind));
        e.AddPropertyIfAbsent(f.CreateProperty("Arch", session.Arch));
    }
}

public sealed class SessionMarker(string dataDir, SessionContext session)
{
    private readonly string _path = Path.Combine(dataDir, "session.lock");

    /// Returns the previous session's ID and start time if it did not exit cleanly.
    public (string Id, DateTimeOffset Started)? CheckAndWrite()
    {
        (string, DateTimeOffset)? previous = null;
        try
        {
            if (File.Exists(_path))
            {
                var parts = File.ReadAllText(_path).Split('|');
                if (parts.Length == 2 && DateTimeOffset.TryParse(parts[1], out var started))
                    previous = (parts[0], started);
            }
            File.WriteAllText(_path, $"{session.SessionId}|{session.StartedUtc:o}");
        }
        catch (IOException) { /* a second instance or a locked file: ignore */ }
        return previous;
    }

    public void MarkCleanExit()
    {
        try { File.Delete(_path); } catch (IOException) { }
    }
}

public static class ArchInfo
{
    public static string Describe()
    {
        var proc = RuntimeInformation.ProcessArchitecture;
        var os = NativeArch.GetOsArchitecture();            // IsWow64Process2-based, see the ARM64 note
        return proc == os ? proc.ToString().ToLowerInvariant()
                          : $"{proc.ToString().ToLowerInvariant()}-emulated";
    }
}
```

Not run — check before use.
```csharp
// Program.cs fragment: wire the enricher, a level switch and the marker.
var session = new SessionContext();
var levelSwitch = new LoggingLevelSwitch(LogEventLevel.Information);   // "Verbose logging" toggles this

builder.Services.AddSingleton(session);
builder.Services.AddSingleton(levelSwitch);
builder.Services.AddSerilog((sp, lc) => lc
    .MinimumLevel.ControlledBy(levelSwitch)
    .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
    .Enrich.FromLogContext()
    .Enrich.With(new SessionEnricher(session, "ui"))
    .Enrich.WithProperty("AppVersion", AppInfo.Version)
    .Enrich.WithProperty("Channel", AppInfo.Channel)
    .Enrich.With(new PrivacyScrubber())                     // from the Notifications/Logging note
    .WriteTo.Async(a => a.File(
        Path.Combine(paths.LogDir, "myutility-ui-.log"),
        rollingInterval: RollingInterval.Day,
        rollOnFileSizeLimit: true,
        fileSizeLimitBytes: 8 * 1024 * 1024,
        retainedFileCountLimit: 10,
        outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] ({EventId.Id}) {SourceContext}: {Message:lj} {SessionId}{NewLine}{Exception}")));

LogFolder.EnforceTotalCap(paths.LogDir, maxBytes: 100L * 1024 * 1024);
```

### Diagnostics bundle

What goes in, and what never does:

| Include | Never include |
|---|---|
| `manifest.json`: SupportCode, SessionIds, app version, channel, created time | Licence key, token, email, order ID |
| Last 3 log files per process kind, scrubbed again at export time | Stored secrets, document contents, clipboard contents, passwords |
| `system.json`: OS build, arch, .NET version, DPI and size per monitor, GPU name and driver version, theme, high contrast, installed vs portable | Machine name, user name, full paths, MAC or serials |
| `settings.json` with secret fields replaced by `"***"` | Other apps' window titles or process lists |
| Velopack log (install and update problems) | Crash dumps (too big and too sensitive: ask for those separately) |

Not run — check before use.
```csharp
// Diagnostics/DiagnosticsBundle.cs: build in a temp folder, show the preview, zip only on "Save".
using System.IO.Compression;
using System.Text.Json;
using Microsoft.Extensions.Logging;

namespace MyUtility.Diagnostics;

public sealed record BundlePreview(string SupportCode, string Folder, IReadOnlyList<string> Files, long TotalBytes);

public sealed class DiagnosticsBundle(IAppPaths paths, SessionContext session, ISystemInfo system,
                                      ISettingsStore settings, ILogger<DiagnosticsBundle> log)
{
    private static readonly JsonSerializerOptions Indented = new() { WriteIndented = true };

    public async Task<BundlePreview> PrepareAsync(CancellationToken ct)
    {
        var code = $"{SessionContext.RandomCode(4)}-{SessionContext.RandomCode(4)}";
        var dir = Directory.CreateTempSubdirectory("myutility-diag-").FullName;

        await File.WriteAllTextAsync(Path.Combine(dir, "manifest.json"), JsonSerializer.Serialize(new
        {
            supportCode = code, session = session.SessionId, app = AppInfo.Version, channel = AppInfo.Channel,
            createdUtc = DateTimeOffset.UtcNow, format = 1
        }, Indented), ct);
        await File.WriteAllTextAsync(Path.Combine(dir, "system.json"),
            JsonSerializer.Serialize(system.Snapshot(), Indented), ct);
        await File.WriteAllTextAsync(Path.Combine(dir, "settings.json"),
            JsonSerializer.Serialize(settings.RedactedCopy(), Indented), ct);

        foreach (var file in Directory.EnumerateFiles(paths.LogDir, "*.log")
                     .Select(f => new FileInfo(f)).OrderByDescending(f => f.LastWriteTimeUtc).Take(6))
        {
            // Open with FileShare.ReadWrite: the live log file is still being written.
            await using var src = new FileStream(file.FullName, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            using var reader = new StreamReader(src);
            var text = Scrub.Text(await reader.ReadToEndAsync(ct));   // second pass: paths, user name, e-mail-like strings
            await File.WriteAllTextAsync(Path.Combine(dir, file.Name), text, ct);
        }

        var files = Directory.GetFiles(dir).Select(Path.GetFileName).ToList()!;
        var total = files.Sum(f => new FileInfo(Path.Combine(dir, f!)).Length);
        return new BundlePreview(code, dir, files!, total);
    }

    /// Called after the user has looked at the preview and pressed Save.
    public string SaveZip(BundlePreview p, string targetFolder)
    {
        var zip = Path.Combine(targetFolder, $"MyUtility-diagnostics-{p.SupportCode}.zip");
        ZipFile.CreateFromDirectory(p.Folder, zip, CompressionLevel.Optimal, includeBaseDirectory: false);
        Directory.Delete(p.Folder, recursive: true);
        log.DiagnosticsCreated(p.SupportCode, new FileInfo(zip).Length / 1024, p.Files.Count);
        return zip;
    }
}
```
- Save the zip to the Desktop or Downloads with a clear name. Don't upload it automatically. The user attaches it to the email, which keeps you clear of most consent questions.
- The preview dialog lists the files, lets the user open each in Notepad, and shows the SupportCode in large type with a Copy button.
- For a security app (authenticator, file encryptor), the bundle uses an **allow-list**: only manifest, system and logs from components that never touch secrets ([[TOTP Authenticator Build Guide]]).

### Opt-in usage telemetry (counted events, no OpenTelemetry)

Design rules:
- Off until the user turns it on in onboarding or Settings > Privacy. Store `TelemetryConsent { Enabled, ConsentVersion, ChangedUtc }`.
- Count events in memory as `(eventName, day) → count`. Flush to a small JSON queue file every few minutes and on exit.
- Send once a day, in the background, with jitter, over HTTPS to your own endpoint. On failure, keep the queue and retry tomorrow. If the queue grows past 1 MB, drop the oldest days.
- An allow-listed set of event names lives in code. No free text, no paths, no game names unless the user agreed to share them.
- Turning telemetry off deletes the queue and the TelemetryId at once.

Not run — check before use.
```csharp
// Telemetry/UsageCounter.cs
using System.Collections.Concurrent;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Hosting;

namespace MyUtility.Telemetry;

public enum UsageEvent { ProfileApplied, HotkeyUsed, OverlayShown, UpdateInstalled, ProUpgradeViewed }

public interface IUsage { void Count(UsageEvent e); }

public sealed class UsageCounter(ITelemetryConsent consent, IAppPaths paths, SessionContext session,
                                 IHttpClientFactory http, TimeProvider clock) : BackgroundService, IUsage
{
    private readonly ConcurrentDictionary<(UsageEvent, DateOnly), int> _counts = new();
    private string QueuePath => Path.Combine(paths.DataDir, "telemetry-queue.json");
    private const long MaxQueueBytes = 1024 * 1024;

    public void Count(UsageEvent e)
    {
        if (!consent.Enabled) return;                           // cheap check, no allocation when off
        var day = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
        _counts.AddOrUpdate((e, day), 1, (_, n) => n + 1);
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(10), clock);
        while (await timer.WaitForNextTickAsync(ct))
        {
            if (!consent.Enabled) { TryDelete(QueuePath); _counts.Clear(); continue; }
            await FlushToDiskAsync(ct);
            if (consent.LastSentUtc.AddHours(24 + Random.Shared.Next(0, 6)) < clock.GetUtcNow())
                await TrySendAsync(ct);
        }
    }

    private async Task FlushToDiskAsync(CancellationToken ct)
    {
        var queued = await LoadAsync(ct);
        foreach (var ((e, day), n) in _counts) queued[$"{day:yyyy-MM-dd}|{e}"] = queued.GetValueOrDefault($"{day:yyyy-MM-dd}|{e}") + n;
        _counts.Clear();
        var json = JsonSerializer.SerializeToUtf8Bytes(queued);
        if (json.Length > MaxQueueBytes) { queued.Clear(); json = JsonSerializer.SerializeToUtf8Bytes(queued); } // drop, never grow
        await File.WriteAllBytesAsync(QueuePath, json, ct);
    }

    private async Task TrySendAsync(CancellationToken ct)
    {
        var queued = await LoadAsync(ct);
        if (queued.Count == 0) return;
        var batch = new
        {
            schema = 1, telemetryId = consent.TelemetryId, app = AppInfo.Version, channel = AppInfo.Channel,
            osMajor = Environment.OSVersion.Version.Build >= 22000 ? "win11" : "win10", arch = session.Arch,
            counts = queued
        };
        try
        {
            var res = await http.CreateClient("telemetry").PostAsJsonAsync("v1/usage", batch, ct);
            if (res.IsSuccessStatusCode) { TryDelete(QueuePath); consent.MarkSent(clock.GetUtcNow()); }
        }
        catch (HttpRequestException) { /* offline: try tomorrow */ }
        catch (TaskCanceledException) when (!ct.IsCancellationRequested) { /* timeout */ }
    }

    private async Task<Dictionary<string, int>> LoadAsync(CancellationToken ct)
    {
        try { return File.Exists(QueuePath) ? JsonSerializer.Deserialize<Dictionary<string, int>>(await File.ReadAllBytesAsync(QueuePath, ct)) ?? [] : []; }
        catch (JsonException) { return []; }                     // corrupt queue: start again
    }

    private static void TryDelete(string p) { try { File.Delete(p); } catch (IOException) { } }
}
```
Server side: an ASP.NET Core endpoint that validates the schema, **drops the IP address before storage**, and adds the counts to a daily table ([[ASP.NET Core Minimal API Zero to Deployed]]).

### When OpenTelemetry is worth it on a desktop client

| Situation | Use |
|---|---|
| You only want feature counts and crash reports | The counter above plus Sentry. No OTel |
| You already run Grafana, SigNoz or Seq with OTLP for your backend, and want client metrics in the same place | OTel **metrics** from a `Meter`, exported over OTLP/HTTP in batches, only when consented |
| You want to trace a slow licence activation from the client into the server | One `ActivitySource` span around the HTTP call. HttpClient propagates `traceparent` |
| You want client logs in a backend | Usually no. Logs carry the most personal data. Use the diagnostics bundle instead |

Not run — check before use.
```csharp
// Only registered when consent.Enabled is true at start-up. Packages: OpenTelemetry.Extensions.Hosting,
// OpenTelemetry.Exporter.OpenTelemetryProtocol (check current versions on NuGet).
using System.Diagnostics.Metrics;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;

public static class ClientMetrics
{
    public static readonly Meter Meter = new("MyUtility.Client", AppInfo.Version);
    public static readonly Counter<long> ProfilesApplied = Meter.CreateCounter<long>("myutility.profiles.applied");
    public static readonly Histogram<double> StartupMs = Meter.CreateHistogram<double>("myutility.startup.duration", unit: "ms");
}

if (consent.Enabled)
{
    builder.Services.AddOpenTelemetry()
        .ConfigureResource(r => r.AddService("myutility-client", serviceVersion: AppInfo.Version)
            .AddAttributes([new("app.channel", AppInfo.Channel)]))   // no host.name, no user attributes
        .WithMetrics(m => m
            .AddMeter(ClientMetrics.Meter.Name)
            .AddOtlpExporter((exp, reader) =>
            {
                exp.Endpoint = new Uri("https://telemetry.example.com/v1/metrics");
                exp.Protocol = OpenTelemetry.Exporter.OtlpExportProtocol.HttpProtobuf;
                reader.PeriodicExportingMetricReaderOptions.ExportIntervalMilliseconds = 60 * 60 * 1000; // hourly
            }));
}
```
- Don't add the default resource detectors that set `host.name` or process command lines. Check what the resource contains before shipping by pointing the exporter at a local Aspire dashboard ([[Observability Logs Metrics Traces and Uptime]]).
- OTel export failures are silent and in-memory. Nothing queues to disk, so offline users lose data. That is acceptable for metrics.
- Turning consent off at runtime should take effect on the next launch at the latest. Say that in the Settings text.

## Crash reporting wiring per stack (opt-in)

Full Sentry and WER setup lives in [[Desktop Testing Crash Reporting and CI]]; this is the minimum that keeps crash reports joined to logs (same `SessionId`, same release string) and scrubbed.

| Stack | Package | Catch | Symbols |
|---|---|---|---|
| WPF / WinUI 3 (.NET 10) | `Sentry` (+ `Sentry.Serilog` to attach breadcrumbs) | `DispatcherUnhandledException` (WPF) / `Application.UnhandledException` (WinUI 3), `AppDomain.UnhandledException`, `TaskScheduler.UnobservedTaskException` | Portable PDBs uploaded with `sentry-cli debug-files upload` in CI |
| Avalonia 12 | `Sentry` | `AppDomain.UnhandledException`, `Dispatcher.UIThread.UnhandledException` (**unverified** event name in v12) | Same |
| Tauri 2 | `sentry` crate in Rust (+ `@sentry/browser` in the webview if wanted) | Rust panics via the panic hook; JS errors in the webview | Rust debug info (`.pdb` on Windows, dSYM on macOS) uploaded per release |
| Electron | `@sentry/electron` | Main and renderer JS errors, native crashes via Crashpad minidumps | Source maps for bundled JS; Electron symbols resolved by the service (**unverified** per vendor) |

Not run — check before use.
```csharp
// WPF: initialise only after consent is loaded; tag with SessionId; scrub before sending.
if (consent.CrashReportsEnabled)
{
    SentrySdk.Init(o =>
    {
        o.Dsn = "https://YOUR_PUBLIC_DSN@o0.ingest.sentry.io/0";   // DSN is public-ish, still keep it in config
        o.Release = $"myutility@{AppInfo.Version}";
        o.Environment = AppInfo.Channel;                            // stable / beta
        o.IsGlobalModeEnabled = true;                               // desktop: one user, one scope
        o.SendDefaultPii = false;
        o.AutoSessionTracking = true;                               // crash-free sessions per release
        o.SetBeforeSend((evt, _) =>
        {
            evt.ServerName = null;                                  // machine name
            evt.User = new SentryUser();                            // drop any user info
            evt.SetTag("session", session.SessionId);
            return evt;
        });
    });
    Application.Current.DispatcherUnhandledException += (_, e) =>
    {
        SentrySdk.CaptureException(e.Exception);
        Log.Fatal(e.Exception, "Unhandled UI exception");
        // Decide: show a friendly dialog and keep running for recoverable errors, or exit.
    };
}
```
`IsGlobalModeEnabled`, `AutoSessionTracking` and `SetBeforeSend` are Sentry .NET option names as known in 2026 (**unverified** against the newest major).

## Tauri 2 and Electron logging

The same rules apply: one file per process, size caps, a fixed event vocabulary, no PII, and the same `SessionId` in logs and crash reports.

Not run — check before use.
```rust
// Tauri 2: tauri-plugin-log writes to the OS log folder (on Windows under %LOCALAPPDATA%\<identifier>\logs).
use tauri_plugin_log::{Target, TargetKind, RotationStrategy};

pub fn run() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_log::Builder::new()
                .targets([
                    Target::new(TargetKind::LogDir { file_name: Some("app".into()) }),
                    Target::new(TargetKind::Stdout),
                ])
                .max_file_size(8 * 1024 * 1024)
                .rotation_strategy(RotationStrategy::KeepSome(10))
                .level(log::LevelFilter::Info)
                .build(),
        )
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```
In the frontend, `import { info, warn, error } from '@tauri-apps/plugin-log'` sends webview logs into the same file (needs the `log:default` permission). Builder method names as in the plugin docs (**unverified** for 2.12; `KeepSome` may differ).

Not run — check before use.
```javascript
// Electron main process: electron-log with caps and a scrub hook.
const log = require('electron-log/main');
const os = require('node:os');

log.initialize();                                  // lets renderers log through IPC
log.transports.file.maxSize = 8 * 1024 * 1024;     // rotates to main.old.log when full
log.transports.file.level = 'info';
log.transports.console.level = process.env.NODE_ENV === 'development' ? 'debug' : false;

const home = os.homedir();
log.hooks.push((message) => {
  message.data = message.data.map((d) =>
    typeof d === 'string' ? d.split(home).join('~').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>') : d);
  return message;
});
log.info('AppStarted', { version: require('./package.json').version, session: global.sessionId });
```
electron-log keeps only one `.old.log`; if more history matters, rotate by date yourself with `log.transports.file.archiveLogFn` (**unverified** option name in the current major).

## Consent UI that people actually understand

Good consent screens are short, specific and reversible. Example copy for the first-run privacy step:

> **Help improve My Utility?**
> - **Crash reports:** when the app crashes, send the error details (no files, no names). *[Off / On]*
> - **Usage counts:** once a day, send how often each feature was used (counts only). *[Off / On]*
>
> You can change this any time in Settings > Privacy. [What exactly is sent?]

- Both toggles start **off**; buttons are "Continue" (not "Accept all").
- "What exactly is sent?" opens a page that shows a real example payload, the same JSON the app would send.
- Settings > Privacy repeats the toggles, shows the TelemetryId with "Reset and delete", and links the privacy notice.
- Visual patterns for calm, trustworthy settings screens: [[Sleek Desktop App UI References]], [[What Makes a UI Feel Sleek - Patterns and Recipes]].

## Privacy: EU/UK GDPR and similar laws (general guidance, not legal advice)

- **A random TelemetryId is still personal data** under the EU and UK GDPR if it can single out a device over time (it is pseudonymous, not anonymous). Treat it like personal data: lawful basis, notice and retention. US state laws such as California's CCPA also count persistent device identifiers as personal information.
- **Lawful basis:** consent is the simplest for usage telemetry. Crash reports can arguably rest on legitimate interests, but opt-in is safer and easier to explain. PECR in the UK and the ePrivacy Directive in the EU also cover storing and reading data on a user's device for non-essential purposes, which is another reason for opt-in (**unverified** how these rules apply to desktop software as opposed to websites).
- **Minimise:** counts, not event streams. OS major version, not full build. Day, not timestamp.
- **Retention:** keep raw batches for 90 days at most, and aggregates as long as you like once the TelemetryId is removed.
- **Rights:** a "Reset ID and delete my data" button that calls `DELETE /v1/usage/{telemetryId}`, plus an email address in the privacy notice.
- **Processors:** Sentry, Grafana Cloud and similar are processors. List them in the privacy notice, and check where they store data (EU or US region).
- **Store listing:** the Microsoft Store asks for a privacy policy URL if the app collects data.
- More: [[GDPR and Data Protection for Small Apps]].

## Decision guide

| If… | Then… |
|---|---|
| Small utility, under 5k users | Text log + diagnostics bundle + opt-in Sentry. No usage telemetry, or the counter above |
| You must know which features to cut | Opt-in counter with 5–15 event names. Review it each quarter and delete unused events |
| You run an OTLP backend already | OTel metrics only, hourly export, consented |
| Security app (authenticator, file encryptor) | Local log with an allow-list, a bundle with no secret-handling components, crash reports allow-listed. No usage telemetry |
| Gaming utility | Never log game names or other processes without explicit consent. Some anti-cheat-adjacent users treat process lists as sensitive ([[Anti-Cheat Compatibility Checklist]]) |
| Elevated helper or service | Its own log file in a folder the user can read. Pass the SessionId to it over IPC so logs line up ([[IPC and Background Workers]]) |

## Errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Last lines missing after a crash | Async sink buffer never flushed | `Log.CloseAndFlush()` in `AppDomain.UnhandledException` and on exit. Use `flushToDiskInterval` |
| `IOException: being used by another process` when zipping logs | Live log file is locked | Open with `FileShare.ReadWrite \| FileShare.Delete` and copy, as in the bundle code |
| Two instances write garbage into one file | Second instance started before single-instance check | Do the single-instance check before building the logger, or give the second process its own file |
| Log folder grows to gigabytes | Default `fileSizeLimitBytes` (1 GB) or a log loop | Set limits, add the total cap, and rate-limit repeated warnings |
| User name appears in logs | String interpolation in a log call | Templates only. CA2254 as an error, and a second scrub at bundle time |
| No events in Sentry from consenting users | `SentrySdk.Init` ran before consent loaded, or never ran | Load consent first. Log `CrashReportingEnabled` at start-up |
| OTel exporter sends nothing | Wrong protocol (gRPC vs HTTP) or path | Use `HttpProtobuf` with a full `/v1/metrics` URL. Test against the Aspire dashboard |
| Telemetry counts double | Both UI and helper count the same action | Count only in the process that owns the action |

## Checklist
- [ ] All code uses `ILogger<T>`. Important messages use `[LoggerMessage]` with EventIds from the table.
- [ ] CA2254 and CA1848 enabled. No interpolated log messages.
- [ ] File limits: size, count and total cap. Async sink with flush on exit.
- [ ] SessionId enricher and `session.lock` unclean-exit detection.
- [ ] Help > Create diagnostics file, with preview and SupportCode. Help > Open log folder.
- [ ] Verbose logging toggle that resets on restart.
- [ ] Crash reports opt-in, tagged with SessionId and release.
- [ ] Usage telemetry off by default, allow-listed events, queue cap, delete on opt-out, reset ID button.
- [ ] Privacy notice lists what is collected, processors, retention and contact.
- [ ] `--no-telemetry` flag and a policy registry value honoured.

## Quick reference

| Task | API or package |
|---|---|
| Source-generated logs | `[LoggerMessage(EventId = …, Level = …, Message = "…")]` on a `static partial` method |
| Change level at runtime | `LoggingLevelSwitch` + `MinimumLevel.ControlledBy(...)` |
| Add a property to a block of logs | `using (logger.BeginScope(new Dictionary<string, object> { ["ProfileId"] = id }))` |
| JSON lines | `Serilog.Formatting.Compact` → `new CompactJsonFormatter()` |
| Non-blocking file writes | `Serilog.Sinks.Async` → `.WriteTo.Async(a => a.File(...))` |
| Testing log output | `Microsoft.Extensions.Diagnostics.Testing` → `FakeLogger<T>` |
| Redaction helpers | `Microsoft.Extensions.Compliance.Redaction` (data classification attributes) |
| Metrics | `System.Diagnostics.Metrics.Meter`, `Counter<T>`, `Histogram<T>` |
| Spans | `System.Diagnostics.ActivitySource` |

## Worked example
**Goal:** instrument an audio-switcher tray app's core feature (switching the output device automatically when a chosen app starts) so a support email like "profiles stopped switching after the update" can be answered from one diagnostics file, without collecting anything the user didn't agree to.

**Step 1 — declare the events** in the 3000 range (core feature) with the source generator. Exe names are fine to log (they're app names such as `cs2.exe` or `zoom.exe`, not personal data), though they stay out of telemetry; window titles are not, because they can contain document names or chat text.

Not run — check before use.
```csharp
// Logging/ProfileLog.cs
using Microsoft.Extensions.Logging;

namespace AudioSwitch.Logging;

public static partial class ProfileLog
{
    [LoggerMessage(EventId = 3001, EventName = "AppDetected", Level = LogLevel.Information,
        Message = "App detected: {ExeName}")]
    public static partial void AppDetected(ILogger logger, string exeName);

    [LoggerMessage(EventId = 3002, EventName = "ProfileApplied", Level = LogLevel.Information,
        Message = "Profile {Profile} applied to {DeviceCount} device(s) in {ElapsedMs} ms")]
    public static partial void ProfileApplied(ILogger logger, string profile, int deviceCount, long elapsedMs);

    [LoggerMessage(EventId = 3003, EventName = "ProfileApplyFailed", Level = LogLevel.Warning,
        Message = "Profile {Profile} failed on {Device}: {Reason}")]
    public static partial void ProfileApplyFailed(ILogger logger, string profile, string device, string reason);

    [LoggerMessage(EventId = 3004, EventName = "AutoProfilesBlocked", Level = LogLevel.Information,
        Message = "Auto-profile skipped: {Reason}")]               // e.g. "licence:Free", "quiet-mode"
    public static partial void AutoProfilesBlocked(ILogger logger, string reason);
}
```

**Step 2 — call them at the decision points**, not in loops: once per detected app, once per apply, once per refusal. The 5-second process poll itself logs nothing unless `--verbose` is on.

Not run — check before use.
```csharp
var sw = Stopwatch.StartNew();
var result = _applier.Apply(profile);
if (result.Failures.Count == 0)
    ProfileLog.ProfileApplied(_log, profile.Name, result.Applied, sw.ElapsedMilliseconds);
else
    foreach (var f in result.Failures) ProfileLog.ProfileApplyFailed(_log, profile.Name, f.Device, f.Reason);
```

**Step 3 — the support round trip.** The user clicks *Help → Create diagnostics file*, previews the zip (log files, settings with paths reduced to `%LOCALAPPDATA%\…`, app version, OS build, licence *state*) and emails it quoting the support code. You open the log and filter by EventId: a run of `3004 AutoProfilesBlocked "licence:Free"` after the update shows the licence refresh failed and fell back, which points to [[In-App Licensing Engineering]] rather than the Core Audio code.

**Step 4 — count, don't track (only if telemetry is on).** Add one counted event per day: `profile_applied` with a count and the output device type (`headset`/`speakers`/`hdmi`/`bluetooth`), no app or device names. That answers "which device types do I need to test" without a per-user trail.

**Authenticator variant:** log *operations* (unlock succeeded/failed, code copied, auto-lock, export started) with EventIds, never issuer names, account names or search text. A failed unlock logs only "wrong password or modified file", never the attempt.

## Worked example 2: an Electron study-notes app with opt-in crash reports

**Goal:** a notes app built with Electron gets "it froze and lost my edit" reports. Make logs useful without ever capturing note content.

1. **Event vocabulary.** `NoteOpened {noteIdHash}`, `NoteSaved {bytes, ms}`, `SaveFailed {errno}`, `SyncConflict {count}`, `RendererUnresponsive {seconds}`. Note IDs are hashed (first 8 hex chars of SHA-256) so two log lines can be matched without revealing titles.
2. **Main-process watchdog.** `win.webContents.on('unresponsive', ...)` logs `RendererUnresponsive` and records the time; `'responsive'` logs the duration. This answers "froze" reports directly.
3. **Crash reports (opt-in).** `@sentry/electron` initialised in main and renderer only when consent is on; `beforeSend` removes breadcrumbs of type `ui.input` (they can contain typed text) and strips query strings from URLs.
4. **Diagnostics bundle.** Help > Create diagnostics file zips `main.log`, `renderer.log`, `system.json` (Electron, Chromium and OS versions, GPU feature status from `app.getGPUFeatureStatus()`) after a preview, exactly like the .NET bundle.
5. **Result:** a report showed `RendererUnresponsive 6s` after every `SyncConflict`, which pointed at a synchronous diff on the renderer thread; moving it to a worker fixed the freeze.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Local log | Every important decision has a stable EventId; one file per process kind; size, count and total caps; nothing interpolated; a 30-minute idle session writes fewer than ~50 lines at Information |
| Privacy | Grepping a week of logs finds no user name, full path, email, licence key, token, window title or document content |
| Support | One click creates a previewed diagnostics zip with a SupportCode; a support person can find the failing session in under five minutes |
| Crashes | Opt-in; events carry release, channel and SessionId; symbols resolve to file and line; crash-free sessions are tracked per release |
| Telemetry | Off by default; allow-listed counted events; a visible example payload; reset-and-delete works end to end; queue capped |
| Resilience | Logging never blocks the UI thread, never throws into app code, and keeps working with a full or read-only disk (it just stops) |
| Docs | `docs/logging.md` lists EventId ranges and every telemetry event with its purpose and retention |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `_logger.LogInformation($"Opened {path}")` | Message templates with named properties, or `[LoggerMessage]`; scrub paths |
| Logging full exception messages from file APIs without scrubbing | Exceptions include paths with the user name; run the scrubber over exceptions too |
| Initialising Sentry or analytics before reading consent | Load consent first; init only when enabled |
| Using a hardware ID (MAC, disk serial, machine GUID) as the telemetry ID | Random, resettable ID created on opt-in |
| Default `fileSizeLimitBytes` and no retention | Explicit size, count and total caps |
| Sending logs to the cloud "for debugging" | Diagnostics bundle the user previews and sends |
| `SendDefaultPii = true` in a desktop app | Keep it false; add only what you can justify |
| Synchronous file writes on the UI thread | Async sink; flush on exit |
| Adding OpenTelemetry with default resource detectors | No host name or command line attributes; check the payload against a local collector |

## Pitfalls
- **Logging the licence key, email or machine hash "just for support".** Log a 4-character hash prefix if you must correlate.
- **Telemetry that needs the network on the UI thread.** All sends are background, timed out and silent on failure.
- **A consent "Yes" that covers anything you add later.** Bump `ConsentVersion` when the payload changes and ask again.
- **Random IDs derived from hardware.** They can't be reset and become a fingerprint. Use `RandomNumberGenerator`.
- **Uploading the diagnostics zip automatically.** It moves you from "user sent us a file" to "app collects data". Let the user attach it.
- **Logging every hotkey press or timer tick at Information.** Logs fill in hours and hide the one warning that matters. Use Debug behind the verbose switch.
- **Treating the Windows Event Log as your app log.** Registering a source needs admin and users can't easily send entries.
- **Crash-report breadcrumbs that record keystrokes or clipboard text.** Turn off input breadcrumbs in editors and secret-handling apps.
- **Different release strings in logs, Sentry and the feed.** Derive all of them from the CI tag.
- **A `catch (Exception) { }` that swallows errors silently.** At least log a Warning with an EventId; silent failures are the hardest support cases.

## FAQ
**Serilog or plain `Microsoft.Extensions.Logging`?** Write code against `ILogger<T>` and plug Serilog in underneath for files, rolling and enrichers. That keeps the choice reversible.

**Where do logs go?** `%LOCALAPPDATA%\YourCompany\AppName\logs\`, one file per process kind, with size and count limits. See [[Windows Paths Registry and Protocol Handlers Reference]].

**Do I need consent for local logs?** Local logs that never leave the PC don't need an opt-in, but keep them free of personal data and say in the privacy notice that they exist. Anything sent off the machine needs a clear opt-in (general guidance, not legal advice).

**Is OpenTelemetry worth adding to a tray app?** Only if you already run an OTLP backend. Otherwise a tiny HTTPS endpoint taking daily counted-event batches is simpler and easier to explain.

**How do I tie a crash to a support email?** Use the per-launch `SessionId` in logs and crash reports and the `SupportCode` in the diagnostics bundle. Never use the machine hash or licence ID for correlation.

**What log level should normal operation use?** Information for decisions and state changes, Debug for per-tick detail behind a verbose switch, Warning for recoverable failures, Error for things the user will notice.

**Should I write to the Windows Event Log?** Not as your app log: registering a source needs admin and users can't easily send entries. A service can write a few critical events there in addition to its file log.

**How do I stop logs filling the disk?** 5–10 MB per file, 7–14 files, a hard total under about 100 MB enforced at start-up, and an async sink.

**Which crash service?** Sentry is the common choice for .NET, Rust and Electron in one account; alternatives include BugSplat, Backtrace and self-hosted GlitchTip (Sentry-compatible). Pick one with Windows minidump support if you ship native code.

**Do Tauri and Electron need different consent rules?** No. The stack changes the code, not the law or the user's expectations.

**Should the app show its own logs?** A "View log" button that opens the folder is enough for most apps; a built-in log viewer helps power-user tools (filter by level and EventId).

## Unverified / changes fast
- Sentry .NET option names (`IsGlobalModeEnabled`, `AutoSessionTracking`, `SetBeforeSend`), Avalonia 12 dispatcher exception event name.
- tauri-plugin-log builder methods (`max_file_size`, `RotationStrategy::KeepSome`) and electron-log `archiveLogFn`.
- Package versions: Serilog 4.4.0 and Serilog.Sinks.File 7.0.0 come from [[Notifications Settings Logging and System Integration]] (checked 2026-11). Current OpenTelemetry .NET package versions could not be confirmed: search results on 2026-11-28 showed conflicting NuGet mirror listings (1.15.x to 1.21.0). Check NuGet before pinning.
- `AddOtlpExporter((exporterOptions, readerOptions) => …)` overload and `PeriodicExportingMetricReaderOptions` names are from memory of OTel .NET 1.x (**unverified** for the current release).
- `Microsoft.Extensions.Compliance.Redaction` API shape is **unverified** here. Check the docs before relying on it.
- How PECR applies to desktop telemetry, as opposed to web cookies, is **unverified**. Take advice if telemetry is central to the product.

## Real-world references
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — incidents where missing or noisy logs slowed diagnosis.
- [[Reference Repos - Windows Desktop Apps]] — how PowerToys and ShareX structure logs and bug-report bundles.
- [[Analytics Crash Reporting and Experiments]] — the general analytics and crash-reporting note this one specialises for desktop.
- [[Secure Coding Quick Checks by Stack]] — Build Kit checks for secrets and PII in logs.
- [[Cookbook - CSharp Everyday Tasks]] — logging and hosting recipes in the Build Kit.
- Logging in .NET: https://learn.microsoft.com/en-us/dotnet/core/extensions/logging
- Compile-time logging source generation: https://learn.microsoft.com/en-us/dotnet/core/extensions/logger-message-generator
- ICO UK GDPR guidance: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/

## Sources
- https://learn.microsoft.com/en-us/dotnet/core/extensions/logger-message-generator — `[LoggerMessage]` source generator (from knowledge of the page; not re-fetched 2026-11)
- https://github.com/serilog/serilog-sinks-file and https://github.com/serilog/serilog-extensions-hosting — file sink options and two-stage bootstrap (checked via the existing vault note, 2026-11)
- https://www.nuget.org/packages/OpenTelemetry.Exporter.OpenTelemetryProtocol and https://github.com/open-telemetry/opentelemetry-dotnet/releases — OTLP exporter; latest version not settled by search on 2026-11-28
- https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/ — UK GDPR guidance (general knowledge; not re-fetched)
- https://docs.sentry.io/platforms/dotnet/ , https://docs.sentry.io/platforms/javascript/guides/electron/ , https://docs.sentry.io/platforms/rust/ — Sentry SDKs per stack (general knowledge; not re-fetched 2026-12)
- https://v2.tauri.app/plugin/logging/ — tauri-plugin-log (not re-fetched 2026-12)
- https://github.com/megahertz/electron-log — electron-log (not re-fetched 2026-12)

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — privacy and settings screens
- [[Cross-Platform Desktop Frameworks Compared]]
- [[Notifications Settings Logging and System Integration]] — Serilog bootstrap, scrubber, exception handlers
- [[Desktop Testing Crash Reporting and CI]] — Sentry, WER LocalDumps, opt-in ethics
- [[Observability Logs Metrics Traces and Uptime]] — the backend side and OTLP collectors
- [[Analytics and Metrics for a Paid Desktop App]] — which numbers matter
- [[GDPR and Data Protection for Small Apps]] · [[Bug Triage Repro and Crash Dumps]] · [[Customer Support and Refunds Playbook]]
- [[Performance and Startup Time for Desktop Apps]] — startup timings you log at EventId 1000
- [[Desktop App Engineering MOC]]
