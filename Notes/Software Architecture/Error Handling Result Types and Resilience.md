---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, error-handling]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "A failure taxonomy and rules for C#/.NET 10 apps: when to throw vs return Result<T>, global handlers for WPF/WinUI, a 60-line Result type, C# 15 unions on .NET 11, Polly v8 pipelines, the standard HTTP resilience handler and its defaults, user-facing error messages, and TypeScript/Luau equivalents."
use-when: ["deciding whether a failure should be an exception or a result", "adding retries, timeouts or a circuit breaker to file or HTTP calls", "setting up global crash handling in a WPF or WinUI app", "writing user-facing error messages", "reviewing code full of catch blocks or null returns"]
stack: [csharp, dotnet, wpf, winui, typescript, luau, python]
level: intermediate
---

# Error Handling, Result Types and Resilience

> [!summary] TL;DR
> - Classify every failure first: **bugs throw**, **expected outcomes return a result**, **transient failures retry** (only if idempotent), **persistent failures map to a clear message**, **cancellation is not an error**.
> - Catch narrowly with `when` filters. `catch (Exception)` only at **boundaries** (global handler, background loop, plugin call), and always log.
> - A dependency-free `Result<T>` (below) covers most needs. On .NET 11, C# 15 `union` types give compiler-checked outcomes. On .NET 10 LTS keep `Result<T>`.
> - IO resilience = Polly v8 pipelines. `HttpClient` = **one** `AddStandardResilienceHandler`, with `DisableForUnsafeHttpMethods()`. The default circuit breaker (min throughput 100) never trips at desktop volumes.
> - User messages say **what happened, what it means, what to do**. No stack traces, no secrets.

## Use this note when

- You are writing a use case that can fail in several ways and need a consistent shape.
- Network or file IO occasionally fails and you want retries without making things worse.
- The app crashes silently, or shows a stack trace to users.
- **Read instead:** [[Desktop Testing Crash Reporting and CI]] for crash reporting setup, [[Notifications Settings Logging and System Integration]] for logging, [[Concurrency Models - .NET, TypeScript, Python and Luau]] for cancellation plumbing, [[Observability Logs Metrics Traces and Uptime]] for server-side error tracking.

An error strategy answers three questions for every failure: **who can do something about it, how is it carried there, and what does the user see?** Most messy codebases mix exceptions, `null`, `bool TryX` and error codes at random. Pick a rule per *kind* of failure and stick to it.

## Classify the failure first

| Kind | Examples | Carry it as | Who handles it |
|---|---|---|---|
| **Bug** (programmer error) | Null deref, bad index, broken invariant | Exception, never caught locally | Global handler: log, crash report, tell the user politely, maybe restart |
| **Expected business outcome** | File saved by a newer version, profile not found, licence expired, unsupported import file | `Result<T>` / union / `TryX` | The caller or UI, as part of normal flow |
| **Transient environment** | Network blip, HTTP 503/429, file briefly locked by antivirus | Exception or result, plus **retry policy** | Resilience pipeline (Polly) at the IO edge |
| **Persistent environment** | Disk full, permission denied, required runtime or driver missing | Exception at the edge, mapped to a result with a user-facing message | Use case maps it to an `Error`, and the UI explains what to fix |
| **Cancellation** | User closed the dialog, app shutting down | `OperationCanceledException` | Swallowed at the top of the operation, not shown as an error |

```mermaid
flowchart TD
    F[Something failed] --> B{Is it a bug?}
    B -- yes --> T[Throw / let it propagate → global handler → crash report]
    B -- no --> E{Expected outcome the caller must decide on?}
    E -- yes --> R["Return Result.Fail(error)"]
    E -- no --> X{Transient?}
    X -- yes --> P[Retry with backoff + jitter via Polly, only if idempotent]
    X -- no --> M[Catch at the edge, map to Error with a user message]
    P -->|still failing| M
```

### Where each kind is handled, by layer

| Layer | Bugs | Expected outcomes | Transient | Persistent |
|---|---|---|---|---|
| Adapters (file, HTTP, Win32) | Let throw | Translate vendor codes into `Error` | Polly pipeline here | Catch specific exceptions, return `Error` |
| Core use cases | Let throw | Return `Result` | Never retry here (no IO knowledge) | Pass the adapter's `Error` up |
| View models | Let throw to the global handler | Show `Error.Message`, branch on `Error.Code` | Show "retrying…" if the adapter reports it | Show message plus "what to do" |
| Global handler | Log, report, friendly dialog | – | – | – |

## Exceptions done right

- **Throw for bugs and broken contracts.** `ArgumentNullException.ThrowIfNull`, `ObjectDisposedException.ThrowIf`, `UnreachableException`.
- **Catch only what you can handle, where you can handle it.** `catch (IOException ex) when (ex.HResult == unchecked((int)0x80070020))` catches a sharing violation and leaves everything else alone.
- **Never `catch (Exception) { }`.** The only legitimate `catch (Exception)` is at a **boundary** (global handler, plugin call, background loop), and it always logs.
- **Preserve the stack.** Use `throw;`, not `throw ex;`. Wrap with `new XException("context", inner)` only when you add meaning. `ExceptionDispatchInfo.Capture(ex).Throw()` rethrows from another place with the original stack.
- **Custom exception types:** create one only if someone will `catch` it specifically.
- **Don't use exceptions for control flow** in hot paths: throwing costs microseconds plus a stack walk; in a 60 fps overlay that adds up.

Common Windows `HResult` values worth naming as constants:

| HResult | Win32 error | Meaning | Usual handling |
|---|---|---|---|
| `0x80070020` | `ERROR_SHARING_VIOLATION` (32) | File in use (AV, backup, sync client) | Retry briefly |
| `0x80070021` | `ERROR_LOCK_VIOLATION` (33) | Region locked | Retry briefly |
| `0x80070005` | `ERROR_ACCESS_DENIED` (5) | Permission or Controlled Folder Access | Persistent: explain |
| `0x80070070` | `ERROR_DISK_FULL` (112) | Disk full | Persistent: explain, keep data in memory |
| `0x80070002` | `ERROR_FILE_NOT_FOUND` (2) | Missing file | Usually `FileNotFoundException` already |

### Global handlers for a WPF app

Not run — check before use.
```csharp
public partial class App : Application
{
    protected override void OnStartup(StartupEventArgs e)
    {
        DispatcherUnhandledException += (_, args) =>
        {
            Log.Fatal(args.Exception, "UI thread exception");
            CrashReporter.Capture(args.Exception);
            ShowFriendlyErrorDialog(args.Exception);
            args.Handled = true;        // keep running only if you know state is still sane; otherwise restart
        };

        AppDomain.CurrentDomain.UnhandledException += (_, args) =>
        {
            Log.Fatal(args.ExceptionObject as Exception, "Non-UI thread exception (terminating={T})", args.IsTerminating);
            Log.CloseAndFlush();        // process is going down: flush now
        };

        TaskScheduler.UnobservedTaskException += (_, args) =>
        {
            Log.Error(args.Exception, "Unobserved task exception");
            args.SetObserved();
        };

        base.OnStartup(e);
    }
}
```

**WinUI 3** has `Application.UnhandledException` (set `e.Handled = true` to keep running). It doesn't catch everything — exceptions on background threads still go to `AppDomain.CurrentDomain.UnhandledException` — so register both. Crash reporting setup lives in [[Desktop Testing Crash Reporting and CI]], and logging in [[Notifications Settings Logging and System Integration]].

**Should the app keep running after an unhandled UI exception?** Only if the failure is clearly local (one view's rendering). For anything touching user documents or settings, show the dialog and offer "Restart" — a corrupted in-memory state that later gets saved is worse than a crash.

## Result types for expected outcomes

A minimal, dependency-free `Result` is enough for most apps. The other notes in this section use this one.

Not run — check before use.
```csharp
public sealed record Error(string Code, string Message, Exception? Cause = null)
{
    public static Error From(Exception ex, string code, string userMessage) => new(code, userMessage, ex);
}

public readonly struct Result
{
    public Error? Error { get; }
    public bool IsSuccess => Error is null;
    private Result(Error? e) => Error = e;
    public static Result Ok() => new(null);
    public static Result Fail(Error e) => new(e);
    public static implicit operator Result(Error e) => Fail(e);
}

public readonly struct Result<T>
{
    private readonly T? _value;
    public Error? Error { get; }
    public bool IsSuccess => Error is null;

    public T Value => IsSuccess ? _value! : throw new InvalidOperationException($"No value: {Error!.Code}");

    private Result(T? value, Error? error) { _value = value; Error = error; }
    public static Result<T> Ok(T value) => new(value, null);
    public static Result<T> Fail(Error e) => new(default, e);

    public static implicit operator Result<T>(T value) => Ok(value);
    public static implicit operator Result<T>(Error e) => Fail(e);

    public Result<TOut> Map<TOut>(Func<T, TOut> f) => IsSuccess ? f(_value!) : Result<TOut>.Fail(Error!);
    public Result<TOut> Bind<TOut>(Func<T, Result<TOut>> f) => IsSuccess ? f(_value!) : Result<TOut>.Fail(Error!);
    public async Task<Result<TOut>> BindAsync<TOut>(Func<T, Task<Result<TOut>>> f) =>
        IsSuccess ? await f(_value!) : Result<TOut>.Fail(Error!);

    public TOut Match<TOut>(Func<T, TOut> ok, Func<Error, TOut> fail) => IsSuccess ? ok(_value!) : fail(Error!);
}
```

Two traps in this design, both deliberate trade-offs:
- `default(Result<T>)` has `Error == null`, so it reads as **success with a default value**. Never return `default`; always call `Ok` or `Fail`. An analyzer rule or code review catches it.
- The implicit conversion from `T` means `Result<Error>` would be ambiguous; don't make results of `Error`.

Using it in a use case and in a view model:

Not run — check before use.
```csharp
// A level editor for an indie game opens a level file
public async Task<Result<Level>> OpenLevelAsync(string path, CancellationToken ct)
{
    byte[] file;
    try { file = await File.ReadAllBytesAsync(path, ct); }
    catch (FileNotFoundException ex) { return Error.From(ex, "level.missing", "The level file was moved or deleted."); }
    catch (UnauthorizedAccessException ex) { return Error.From(ex, "level.denied", "Windows blocked access to the level file."); }

    var header = LevelHeader.TryParse(file);
    if (header is null) return new Error("level.corrupt", "This file isn't a level, or it's damaged.");

    return header.FormatVersion <= LevelFormat.Current
        ? _serializer.Read(file, header)
        : new Error("level.too_new", "This level was saved by a newer version of the editor.");   // expected, NOT an exception
}

// ViewModel
var result = await _loader.OpenLevelAsync(Path, ct);
result.Match(
    ok:   l  => { _editor.Open(l); Navigate<LevelView>(); return 0; },
    fail: e  => { ErrorText = e.Message; ShowUpdateButton = e.Code == "level.too_new"; return 0; });
```

The ternary `cond ? _serializer.Read(...) : new Error(...)` relies on C# 9 target-typed conditionals converting both branches to `Result<Level>`. If your compiler complains, write `Result<Level>.Ok(...)` explicitly.

**Chaining** keeps the happy path flat:

Not run — check before use.
```csharp
public Task<Result<string>> ImportAndSaveAsync(string csvPath, CancellationToken ct) =>
    ReadFile(csvPath)                                   // Result<string>
        .Bind(CsvImporter.Parse)                        // Result<IReadOnlyList<Recipe>>
        .Map(items => items.Where(i => !i.IsEmpty).ToList())
        .BindAsync(items => _store.AddRangeAsync(items, ct)); // Task<Result<string>>
```

**Guidelines:**
- `Error.Code` is a stable, machine-readable string for analytics and tests. `Message` is for the user, and should be localised in a real app ([[Localisation for Desktop Apps]]). A good pattern: `Code` is the resource key.
- Don't wrap *everything* in `Result`. Bugs still throw. A `Result` that's never checked is worse than an exception.
- Libraries exist (FluentResults, ErrorOr, OneOf). They're fine, but the 60 lines above avoid one more dependency ([[Modularity and Dependency Management]]).
- **`TryX(out T)`** is still right for cheap, single-reason failures (`int.TryParse`, `TryGetValue`). Use `Result` when the caller needs to know *why*.

### Testing results

Not run — check before use.
```csharp
[Fact]
public async Task Newer_file_version_is_an_expected_result_not_an_exception()
{
    var sut = LevelLoaderFactory.With(TestLevels.SavedByFormatVersion(99));
    var r = await sut.OpenLevelAsync(TestLevels.Path, CancellationToken.None);
    Assert.False(r.IsSuccess);
    Assert.Equal("level.too_new", r.Error!.Code);
}
```

Assert on **codes**, never on messages (messages get reworded and localised).

### C# 15 unions (on .NET 11)

C# 15 is the default language version for `net11.0` (.NET 11, STS, released 2026-11-10). It adds `union` types with implicit conversions from each case type and compile-time exhaustive `switch`. A result becomes a union of existing types:

Not run — check before use.
```csharp
public sealed record LevelMissing(string Path);
public sealed record TooNew(int FormatVersion);
public sealed record Corrupt(string Detail);

public union OpenOutcome(Level, LevelMissing, TooNew, Corrupt);

string Describe(OpenOutcome o) => o switch
{
    Level l        => $"Opened {l.Entities.Count} entities",
    LevelMissing m => $"Can't find {m.Path}",
    TooNew t       => $"Saved by a newer editor (format v{t.FormatVersion})",
    Corrupt c      => $"Level damaged: {c.Detail}",
};
```

Based on the Learn "What's new in C# 15" examples. The C# team describes these as unions of independently usable types rather than F#-style discriminated unions. Early previews boxed value-type cases (*unverified whether that changed for GA*). Unions need runtime support types that ship with .NET 11, so **on .NET 10 LTS, keep `Result<T>`** or an `abstract record` hierarchy with a throwing default arm.

| Option | Exhaustive? | Carries "why"? | Available |
|---|---|---|---|
| `bool TryX(out T)` | – | No | Always |
| `Result<T>` + `Error` code | No (codes are strings) | Yes | Always |
| `abstract record` + `_ => throw new UnreachableException()` | Runtime only | Yes, typed | Always |
| C# 15 `closed` record hierarchy | Compile time | Yes, typed | .NET 11 |
| C# 15 `union` | Compile time | Yes, typed, cases can be unrelated types | .NET 11 |

## Resilience with Polly v8

Polly v8 builds **resilience pipelines**:
- **reactive** strategies: retry, circuit breaker, fallback, hedging,
- **proactive** strategies: timeout, rate limiter.

The **first strategy added is the outermost.**

Not run — check before use.
```csharp
using Polly;
using Polly.Retry;
using Polly.Timeout;

// File writes that occasionally hit "file in use" from antivirus/backup tools
ResiliencePipeline fileWrite = new ResiliencePipelineBuilder()
    .AddTimeout(TimeSpan.FromSeconds(10))                       // outermost: total time budget
    .AddRetry(new RetryStrategyOptions
    {
        ShouldHandle = new PredicateBuilder()
            .Handle<IOException>(ex => ex.HResult == unchecked((int)0x80070020)), // ERROR_SHARING_VIOLATION
        MaxRetryAttempts = 4,                                   // 1 try + 4 retries = 5 executions
        Delay = TimeSpan.FromMilliseconds(100),
        BackoffType = DelayBackoffType.Exponential,
        UseJitter = true,
        OnRetry = args => { Log.Warning("File write retry {N}: {Ex}", args.AttemptNumber, args.Outcome.Exception?.Message); return default; }
    })
    .Build();

await fileWrite.ExecuteAsync(async ct => await AtomicFile.WriteAsync(path, bytes, ct), cancellationToken);
```

Register pipelines once and reuse them (they're thread-safe). With DI: `services.AddResiliencePipeline("file-write", b => { ... })` from `Polly.Extensions`, then resolve via `ResiliencePipelineProvider<string>.GetPipeline("file-write")` (*API names from memory; check the Polly docs*).

A **fallback** for "use the cached licence when the server is down":

Not run — check before use.
```csharp
ResiliencePipeline<LicenseStatus> licenseCheck = new ResiliencePipelineBuilder<LicenseStatus>()
    .AddFallback(new Polly.Fallback.FallbackStrategyOptions<LicenseStatus>
    {
        ShouldHandle = new PredicateBuilder<LicenseStatus>().Handle<HttpRequestException>().Handle<TimeoutRejectedException>(),
        FallbackAction = _ => Outcome.FromResultAsValueTask(LicenseCache.LastKnownGood()), // grace period logic lives in LicenseCache
    })
    .AddTimeout(TimeSpan.FromSeconds(8))
    .Build();
```

### HTTP: use the standard handler

For `HttpClient` (licence checks, update feeds, sync API), use **Microsoft.Extensions.Http.Resilience**. The older Polly-based HTTP package is deprecated.

Not run — check before use.
```csharp
services.AddHttpClient<LicenseApiClient>(c => c.BaseAddress = new Uri("https://api.example.com/"))
    .AddStandardResilienceHandler(o =>
    {
        o.Retry.DisableForUnsafeHttpMethods();      // never auto-retry POST/PUT/PATCH/DELETE/CONNECT
        o.AttemptTimeout.Timeout = TimeSpan.FromSeconds(5);
        o.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(20);
    });
```

The standard handler's defaults, per Microsoft Learn, from outermost to innermost:

| # | Strategy | Default |
|---|---|---|
| 1 | Rate limiter | 1,000 permits, queue 0 |
| 2 | Total timeout | 30 s |
| 3 | Retry | 3 retries, exponential, jitter, 2 s base delay |
| 4 | Circuit breaker | 10% failure ratio, min throughput 100, 30 s sampling, 5 s break |
| 5 | Attempt timeout | 10 s |

Retry and the circuit breaker handle HTTP 5xx, 408 and 429, plus `HttpRequestException` and Polly's `TimeoutRejectedException`. Polly's timeout throws **`TimeoutRejectedException`, not `TimeoutException`**, so check your own `ShouldHandle` predicates. Add **one** resilience handler per client and don't stack them; use `RemoveAllResilienceHandlers()` when a client must replace a default set by `ConfigureHttpClientDefaults`. Hedging (`AddStandardHedgingHandler`) sends parallel attempts and is rarely needed in a desktop client.

The default circuit breaker's minimum throughput of 100 requests means it will **never trip** for a desktop app making a few calls a minute. If you want a breaker, for example "stop calling the licence server for 5 minutes after it's down", configure one yourself with a small `MinimumThroughput`:

Not run — check before use.
```csharp
services.AddHttpClient<LicenseApiClient>()
    .AddResilienceHandler("license", b =>
    {
        b.AddTimeout(TimeSpan.FromSeconds(20));                        // total
        b.AddRetry(new HttpRetryStrategyOptions { MaxRetryAttempts = 2, UseJitter = true, BackoffType = DelayBackoffType.Exponential });
        b.AddCircuitBreaker(new HttpCircuitBreakerStrategyOptions
        {
            MinimumThroughput = 3, FailureRatio = 0.5,
            SamplingDuration = TimeSpan.FromMinutes(2), BreakDuration = TimeSpan.FromMinutes(5),
        });
        b.AddTimeout(TimeSpan.FromSeconds(5));                         // per attempt
    });
```

### Resilience rules

1. **Only retry idempotent operations.** Activating a licence twice or posting a crash report twice can duplicate side effects, so send an idempotency key ([[Designing APIs and SDKs]]).
2. **Put the retry inside the total timeout.** The user shouldn't wait forever.
3. **Add jitter** so a thousand clients waking from sleep don't hit your server in sync.
4. **Respect `Retry-After`** on 429 and 503. The standard handler's retry options have a setting for this (*unverified detail: check `ShouldRetryAfterHeader` on `HttpRetryStrategyOptions`*).
5. **Degrade gracefully** when retries run out. Use a cached licence and grace period ([[State Machines for Apps and Games]]), or say cloud sync is unavailable. Don't block the app.
6. **Never retry on the UI thread synchronously.** All of this is async; show progress.
7. **Don't retry `400`/`401`/`403`/`404`.** They won't get better; the standard handler already skips them.

## What the user sees

- Say **what happened, what it means, and what to do**: "Couldn't save your project because another program has the file open. We'll keep trying. Your changes are safe in memory."
- Don't show stack traces in dialogs. Offer "Copy details" for support ([[Customer Support and Refunds Playbook]]).
- Never put secrets or full file contents in error messages or logs.
- Match severity to UI: inline text for validation, a non-blocking banner for degraded features ("Cloud sync offline"), a modal only when the user must decide.

| Error code | Bad message | Good message |
|---|---|---|
| `level.denied` | "Access to the path is denied." | "Windows blocked access to your level file. If Controlled Folder Access is on, allow MyApp in Windows Security." |
| `audio.bad_device` | "Index out of range" | "That output device is no longer connected. Pick another one." |
| `license.offline` | "HttpRequestException: No such host" | "Can't reach the licence server. Pro features keep working for 14 more days." |

## Other stacks

Not run — check before use.
```typescript
// TypeScript: discriminated-union results; exceptions only for bugs
export type Result<T, E extends { code: string } = { code: string; message: string }> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export async function loadProfile(id: string): Promise<Result<Profile>> {
  const res = await fetch(`/profiles/${encodeURIComponent(id)}`);
  if (res.status === 404) return { ok: false, error: { code: "profile.not_found", message: "Profile not found." } };
  if (!res.ok) throw new Error(`Unexpected ${res.status}`);   // bug or outage: let the boundary handle it
  return { ok: true, value: (await res.json()) as Profile };
}
```

Not run — check before use.
```lua
-- Luau: pcall at the IO edge (DataStore), retry with backoff, return ok/err to the caller
local function getWithRetry(store: DataStore, key: string, attempts: number): (boolean, any)
    local delay = 1
    for i = 1, attempts do
        local ok, result = pcall(function() return store:GetAsync(key) end)
        if ok then return true, result end
        if i < attempts then task.wait(delay + math.random()) ; delay *= 2 end
    end
    return false, "datastore.unavailable"
end
```

Roblox DataStore specifics (budgets, session locking) are in [[DataStores, Session Locking and ProfileStore]].

## Worked example

### Example paid screenshot tool: licence refresh that never locks out a paying user

**Before.** The Pro licence was re-checked against the licence server at startup. Every failure looked the same:

Not run — check before use.
```csharp
// BEFORE: every failure = "unlicensed"; one exception type swallowed for all cases
public async Task<bool> IsProAsync()
{
    try
    {
        var resp = await _http.GetStringAsync($"https://licence.example.invalid/check?key={_key}"); // key in the URL (logged by proxies)
        return resp == "valid";
    }
    catch { return false; }        // DNS down, server 503, timeout, bug in parsing → user loses Pro
}
```

Support tickets: "I paid and the app says Free" whenever the user was offline, on a captive-portal Wi-Fi, or the server was being redeployed.

**Classify the failures first** (the table at the top of this note, applied):

| Failure | Kind | Handling |
|---|---|---|
| 200 + signed token, valid | Success | Store token, update `lastVerified` |
| 200 + token says revoked/refunded | Expected outcome | `Result` → downgrade to Free, explain why |
| 404 key unknown | Expected outcome | `Result` → "Licence key not recognised" with a link to support |
| Timeout, DNS, 5xx, 429 | Transient | Retry (GET is idempotent) via the standard handler, then fall back to the cached signed token |
| Cached token valid and within 14-day grace | Persistent offline | Stay Pro; show "last checked 3 days ago" in About |
| Grace exceeded | Persistent | Downgrade with a clear message and a "Check now" button |
| JSON parse error, null reference | Bug | Throw; global handler logs it; licence state unchanged |

**After.**

Not run — check before use.
```csharp
public sealed record LicenceStatus(LicenceTier Tier, DateTimeOffset? LastVerified, string? Notice);

public sealed class LicenceRefresher(
    HttpClient http,                                    // has AddStandardResilienceHandler()
    ILicenceTokenStore store,                           // DPAPI-protected file with the last signed token
    ILicenceTokenVerifier verifier,                     // Ed25519 public key compiled in
    TimeProvider clock,
    ILogger<LicenceRefresher> log)
{
    private static readonly TimeSpan Grace = TimeSpan.FromDays(14);

    public async Task<LicenceStatus> RefreshAsync(string key, CancellationToken ct)
    {
        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, "v1/licences/current");
            req.Headers.Authorization = new("Licence", key);                // not in the URL
            using var resp = await http.SendAsync(req, ct);

            if (resp.StatusCode == HttpStatusCode.NotFound)
                return new(LicenceTier.Free, null, "Licence key not recognised.");

            resp.EnsureSuccessStatusCode();                                   // remaining non-2xx → HttpRequestException
            var token = await resp.Content.ReadAsStringAsync(ct);
            var verified = verifier.Verify(token);                            // Result<LicenceClaims>
            if (verified.IsFailure)
            {
                log.LogWarning("Licence token failed verification: {Code}", verified.Error.Code);
                return FromCache("Couldn't verify the licence server's reply.");
            }

            await store.SaveAsync(token, ct);
            return verified.Value.Revoked
                ? new(LicenceTier.Free, clock.GetUtcNow(), "This licence was refunded or revoked.")
                : new(LicenceTier.Pro, clock.GetUtcNow(), null);
        }
        catch (Exception e) when (e is HttpRequestException or TimeoutRejectedException
                                   || (e is OperationCanceledException && !ct.IsCancellationRequested))
        {
            log.LogInformation(e, "Licence server unreachable; using cached token");  // transient after retries
            return FromCache(null);
        }
        // Cancellation by the caller propagates. Bugs propagate to the global handler.
    }

    private LicenceStatus FromCache(string? notice)
    {
        var cached = store.TryLoad() is { } t ? verifier.Verify(t) : null;
        if (cached is not { IsSuccess: true } c) return new(LicenceTier.Free, null, notice ?? "Connect once to activate Pro.");
        var age = clock.GetUtcNow() - c.Value.VerifiedAt;
        return age <= Grace
            ? new(LicenceTier.Pro, c.Value.VerifiedAt, notice)
            : new(LicenceTier.Free, c.Value.VerifiedAt, "Pro needs a licence check at least every 14 days. Connect and press Check now.");
    }
}
```

The HTTP client registration is the one-liner from earlier in this note (`AddStandardResilienceHandler()`, unsafe methods excluded). The important parts are **the classification**, **the cached signed token** (so offline ≠ unlicensed) and **the message per outcome**. Grace-period states fit a small state machine if they grow ([[State Machines for Apps and Games]], [[Licensing and Anti-Piracy]]).

### Roblox game: DataStore calls with the right retry policy

DataStore calls fail transiently (throttling, service hiccups). Retrying is right for reads and for `UpdateAsync` (it re-runs your transform on the latest value), but a blind retry of a non-idempotent side effect, such as granting an item in a `ProcessReceipt` handler without checking whether it was already granted, duplicates rewards.

Not run — check before use.
```lua
--!strict
local function withRetry<T>(label: string, attempts: number, fn: () -> T): (boolean, T | string)
	local delay = 1
	for i = 1, attempts do
		local ok, result = pcall(fn)
		if ok then return true, result end
		warn(`[{label}] attempt {i} failed: {result}`)
		if i < attempts then
			task.wait(delay + math.random() * 0.5)   -- backoff with jitter
			delay = math.min(delay * 2, 8)
		end
	end
	return false, `{label} failed after {attempts} attempts`
end

-- Safe to retry: UpdateAsync re-reads and re-applies the transform
local ok, err = withRetry("SaveCoins", 4, function()
	return store:UpdateAsync(key, function(old)
		old = old or { coins = 0, version = 0 }
		old.coins = currentCoins
		old.version += 1
		return old
	end)
end)
if not ok then
	-- Persistent: keep the session data in memory, flag the profile, retry on the next autosave; tell no one "saved"
end
```

For player data, ProfileStore already handles retries and session locks; use this pattern for your own stores ([[DataStores, Session Locking and ProfileStore]]). In `ProcessReceipt`, record the `PurchaseId` as granted inside the same save before returning `PurchaseGranted`, so a retried receipt can't grant twice ([[Monetisation and Payments]]).

### Also applies to: a Discord bot

A Discord bot hits every failure class in one command: rate limits (transient), a user without a linked account (expected outcome), the database being down (transient, then persistent), and bugs. Two platform facts shape the handling: an interaction must be **acknowledged within 3 seconds**, and discord.js already queues REST requests to respect rate limits, so don't add a blind retry loop on top.

Not run — check before use.
```typescript
// discord.js v14 slash command: acknowledge, classify, answer once
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "rank") return;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral }); // acknowledged; now there's time to work

  try {
    const result = await ranks.lookup(interaction.user.id);      // { ok: true, value } | { ok: false, code }
    if (!result.ok) {
      const msg = result.code === "not_registered"
        ? "You haven't linked an account yet. Use /link first."   // expected outcome: clear next step
        : "Ranks are unavailable right now. Try again in a minute."; // transient, after the DB call's own retry
      await interaction.editReply(msg);
      return;
    }
    await interaction.editReply(`You're rank ${result.value.rank}.`);
  } catch (err) {
    log.error({ err, command: "rank", guild: interaction.guildId }, "rank command failed"); // bug: full detail in logs
    await interaction.editReply("Something went wrong on our side. It's been logged.").catch(() => {});
  }
});
```

The database call inside `ranks.lookup` has a timeout and one short retry with jitter; the bot never shows stack traces in a channel ([[Discord Bots Build Guide]], [[Template - Discord Bot]]).

*Correction 2026-12-01:* the snippet previously used `deferReply({ ephemeral: true })`. discord.js 14.x (docs for 14.17 onwards) marks the `ephemeral` option on `InteractionDeferReplyOptions` as deprecated in favour of `flags: MessageFlags.Ephemeral` (import `MessageFlags` from `discord.js`); old code logs a deprecation warning. `fetchReply` is likewise deprecated in favour of `withResponse`. Checked 2026-12-01 against discord.js.org docs and the discordjs.guide "response methods" page.

## A complete error toolkit in TypeScript

The discriminated-union `Result` above is the core. Production code also needs: a typed application error with a stable code and a "retryable" hint, helpers so results do not turn into nested `if` pyramids, a retry helper that respects idempotency and `Retry-After`, and one boundary that turns errors into HTTP responses or user messages.

Not run — check before use.
```ts
// core/errors.ts
export type ErrorCode =
  | "validation.failed"
  | "auth.required"
  | "auth.forbidden"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "upstream.unavailable"
  | "upstream.timeout"
  | "internal";

/** Expected or environment failures, carried as values or thrown at IO edges. Bugs stay plain Error. */
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,                                     // safe to show users
    readonly options: { retryable?: boolean; retryAfterMs?: number; cause?: unknown; details?: Record<string, unknown> } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "AppError";
  }
  get retryable() { return this.options.retryable ?? false; }
}

export type Result<T, E = AppError> = { ok: true; value: T } | { ok: false; error: E };
export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

/** Convert a throwing call at an IO edge into a Result; bugs (non-AppError) are re-thrown. */
export async function attempt<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return ok(await fn());
  } catch (e) {
    if (e instanceof AppError) return err(e);
    throw e;
  }
}
```

Not run — check before use.
```ts
// core/retry.ts — retry only retryable errors, with full jitter, a cap and an overall deadline
import { AppError } from "./errors.js";

export type RetryOptions = {
  attempts?: number;          // total attempts including the first
  baseMs?: number;
  maxDelayMs?: number;
  deadlineMs?: number;        // overall budget: never keep a user waiting longer than this
  idempotent: boolean;        // required on purpose: non-idempotent calls are never retried
  signal?: AbortSignal;
};

export async function withRetry<T>(fn: (signal: AbortSignal) => Promise<T>, o: RetryOptions): Promise<T> {
  const attempts = o.idempotent ? (o.attempts ?? 3) : 1;
  const base = o.baseMs ?? 200;
  const cap = o.maxDelayMs ?? 5_000;
  const deadline = AbortSignal.timeout(o.deadlineMs ?? 15_000);
  const signal = o.signal ? AbortSignal.any([o.signal, deadline]) : deadline;

  for (let i = 1; ; i++) {
    try {
      return await fn(signal);
    } catch (e) {
      const retryable = e instanceof AppError && e.retryable;
      if (!retryable || i >= attempts || signal.aborted) throw e;
      const backoff = Math.random() * Math.min(cap, base * 2 ** (i - 1));        // full jitter
      const wait = Math.max(backoff, (e as AppError).options.retryAfterMs ?? 0);  // honour Retry-After
      await new Promise<void>((resolve, reject) => {
        const t = setTimeout(resolve, wait);
        signal.addEventListener("abort", () => { clearTimeout(t); reject(signal.reason); }, { once: true });
      });
    }
  }
}

/** Map an HTTP response to AppError at the edge. */
export function httpError(res: Response): AppError {
  const retryAfter = Number(res.headers.get("retry-after"));
  const retryAfterMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : undefined;
  if (res.status === 404) return new AppError("not_found", "Not found.");
  if (res.status === 409) return new AppError("conflict", "That was changed by someone else. Reload and try again.");
  if (res.status === 429) return new AppError("rate_limited", "Too many requests. Trying again shortly.", { retryable: true, retryAfterMs });
  if (res.status >= 500) return new AppError("upstream.unavailable", "The service is having trouble. Try again in a minute.", { retryable: true, retryAfterMs });
  return new AppError("internal", `Unexpected response ${res.status}.`);
}
```

The **boundary** turns everything into one response shape. For an HTTP API that shape is RFC 9457 problem details ([[Designing APIs and SDKs]]):

Not run — check before use.
```ts
// app/api/_lib/handle.ts — wrap every route handler (Next.js App Router style; same idea for Hono/Fastify)
import { AppError, type ErrorCode } from "@/core/errors";
import { ZodError } from "zod";
import { log } from "@/lib/log";

const STATUS: Record<ErrorCode, number> = {
  "validation.failed": 400, "auth.required": 401, "auth.forbidden": 403, not_found: 404,
  conflict: 409, rate_limited: 429, "upstream.unavailable": 503, "upstream.timeout": 504, internal: 500,
};

export function handle(fn: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    const requestId = req.headers.get("x-request-id") ?? crypto.randomUUID();
    try {
      return await fn(req);
    } catch (e) {
      const appError =
        e instanceof AppError ? e
        : e instanceof ZodError ? new AppError("validation.failed", "Some fields are invalid.", { details: { issues: e.issues } })
        : null;
      if (!appError) {
        log.error({ err: e, requestId, url: req.url }, "unhandled error");          // bug: full detail in logs only
      }
      const problem = appError ?? new AppError("internal", "Something went wrong on our side.");
      return Response.json(
        { type: `https://example.com/problems/${problem.code}`, title: problem.message,
          status: STATUS[problem.code], code: problem.code, requestId, ...problem.options.details },
        { status: STATUS[problem.code], headers: { "content-type": "application/problem+json" } },
      );
    }
  };
}
```

In React, an **error boundary** per route or panel (`react-error-boundary` or the framework's `error.tsx`) catches render bugs so one broken widget does not blank the page; it shows a retry button and reports the error. Expected failures (`not_found`, `validation.failed`) are rendered as normal UI states, not thrown to the boundary.

## Python: exception hierarchy, boundaries and retries

Python is exception-first by culture, so the idiomatic shape is a **small exception hierarchy for expected failures** plus **one boundary per entry point** that maps them to exit codes, HTTP responses or bot replies. Bugs stay as ordinary exceptions and are logged with tracebacks at the boundary.

Not run — check before use.
```python
# core/errors.py
from __future__ import annotations

class AppError(Exception):
    """Expected or environment failure. `message` is safe to show users; `code` is stable for support."""
    code = "internal"
    retryable = False
    exit_code = 1

    def __init__(self, message: str, *, retry_after: float | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.retry_after = retry_after

class NotFound(AppError):
    code, exit_code = "not_found", 3

class ValidationFailed(AppError):
    code, exit_code = "validation.failed", 2

class Unavailable(AppError):
    code, retryable, exit_code = "upstream.unavailable", True, 4

class RateLimited(AppError):
    code, retryable, exit_code = "rate_limited", True, 4
```

Not run — check before use.
```python
# core/retry.py — async retry decorator: retryable AppErrors only, full jitter, overall deadline
import asyncio
import functools
import random
from typing import Awaitable, Callable, ParamSpec, TypeVar

from core.errors import AppError

P = ParamSpec("P")
T = TypeVar("T")

def retry(*, attempts: int = 3, base: float = 0.2, cap: float = 5.0, deadline: float = 15.0):
    def decorate(fn: Callable[P, Awaitable[T]]) -> Callable[P, Awaitable[T]]:
        @functools.wraps(fn)
        async def wrapper(*args: P.args, **kwargs: P.kwargs) -> T:
            async with asyncio.timeout(deadline):
                for i in range(1, attempts + 1):
                    try:
                        return await fn(*args, **kwargs)
                    except AppError as e:
                        if not e.retryable or i == attempts:
                            raise
                        delay = max(random.uniform(0, min(cap, base * 2 ** (i - 1))), e.retry_after or 0)
                        await asyncio.sleep(delay)
            raise AssertionError("unreachable")
        return wrapper
    return decorate

# Only decorate idempotent operations (GET, PUT with full replacement, reads).
```

Not run — check before use.
```python
# cli.py — the boundary for a CLI: expected errors -> message + exit code; bugs -> traceback in a log file
import logging
import sys

from core.errors import AppError

log = logging.getLogger("mytool")

def run(main) -> int:
    try:
        return main() or 0
    except AppError as e:
        print(f"error [{e.code}]: {e.message}", file=sys.stderr)
        return e.exit_code
    except KeyboardInterrupt:
        print("cancelled", file=sys.stderr)
        return 130                                   # conventional exit code for Ctrl+C
    except Exception:
        log.exception("unexpected error")            # full traceback to the log file
        print("error [internal]: something went wrong; details are in the log file", file=sys.stderr)
        return 70                                    # EX_SOFTWARE from sysexits.h
```

For a discord.py bot, the equivalent boundary is a global `tree.on_error` / `app_commands` error handler that replies with `e.message` for `AppError`, logs bugs with the interaction ID, and always answers the interaction (ephemeral) so the user is not left with "The application did not respond".

## Luau: a Result module and remote boundaries

Not run — check before use.
```lua
--!strict
-- shared/Result.luau — explicit outcomes for module APIs; error() stays for bugs
export type Result<T> = { ok: true, value: T } | { ok: false, code: string, message: string? }

local Result = {}

function Result.ok<T>(value: T): Result<T>
	return { ok = true, value = value }
end

function Result.err<T>(code: string, message: string?): Result<T>
	return { ok = false, code = code, message = message }
end

-- Run a yielding engine call (DataStore, MarketplaceService, HttpService) at the IO edge
function Result.try<T>(code: string, fn: () -> T): Result<T>
	local ok, valueOrErr = pcall(fn)
	if ok then
		return Result.ok(valueOrErr)
	end
	warn(`[{code}] {valueOrErr}`)                  -- engine error text goes to the server log, not the player
	return Result.err(code)
end

return Result
```

Not run — check before use.
```lua
--!strict
-- server/Services/TradeService.luau — every remote handler is a boundary: validate, pcall, reply with a code
local Result = require(game:GetService("ReplicatedStorage").Shared.Result)

local MESSAGES = {
	["trade.not_found"] = "That trade has expired.",
	["trade.not_yours"] = "You can't accept this trade.",
	["data.unavailable"] = "Saving is busy right now. Try again in a moment.",
	internal = "Something went wrong. Try again.",
}

local function acceptTrade(player: Player, tradeId: string): Result.Result<nil>
	local trade = TradeStore.get(tradeId)
	if not trade then return Result.err("trade.not_found") end
	if trade.recipient ~= player.UserId then return Result.err("trade.not_yours") end
	local saved = Result.try("data.unavailable", function()
		return TradeStore.commit(trade)            -- yields; may throw on DataStore errors
	end)
	if not saved.ok then return saved end
	return Result.ok(nil)
end

Net.AcceptTrade.OnServerInvoke = function(player: Player, tradeId: unknown)
	if typeof(tradeId) ~= "string" or #tradeId > 64 then
		return { ok = false, message = MESSAGES.internal }     -- malformed input: no detail for exploiters
	end
	local ok, result = pcall(acceptTrade, player, tradeId)
	if not ok then
		warn(`[TradeService] bug in acceptTrade: {result}`)     -- bug: log on the server
		return { ok = false, message = MESSAGES.internal }
	end
	if result.ok then return { ok = true } end
	return { ok = false, message = MESSAGES[result.code] or MESSAGES.internal }
end
```

`RemoteFunction`s that the **server** invokes on a client (`InvokeClient`) can hang forever or error if the client leaves or misbehaves; avoid them, or wrap them with a timeout. Client-to-server `RemoteFunction`s like the one above are fine as long as the server never yields indefinitely inside them ([[Remotes and Networking Patterns]], [[Trading System Walkthrough]]).

## What great looks like

- [ ] Every failure in the codebase can be placed in one row of the taxonomy (bug, expected, transient, persistent, cancellation), and the code handles it the way that row says.
- [ ] Each entry point (UI event, HTTP route, bot command, CLI `main`, remote handler, background loop) has exactly one boundary that logs bugs with context and returns a safe message.
- [ ] Expected failures have stable codes that appear in logs, API responses and support tickets.
- [ ] Retries exist only on idempotent operations, with jitter, a cap and an overall deadline; rate-limit responses are honoured.
- [ ] Every network call has a timeout.
- [ ] No empty catch blocks; no silent fallbacks that turn errors into wrong data.
- [ ] User-facing messages say what happened and what to do; no stack traces, paths with user names or secrets.
- [ ] Tests cover each expected failure code and at least one "dependency down" path.

## Telling an AI agent to handle errors consistently

```markdown
## Error handling rules
- Bugs: let them throw to the entry-point boundary. Do not wrap code in try/catch "to be safe".
- Expected failures: return Result (TS/C#/Luau) or raise an AppError subclass (Python) with a code from core/errors.
  Add new codes to that file; never invent ad-hoc strings.
- IO edges translate library/HTTP/engine errors into AppError/Result codes. Nothing above the edge sees raw
  library exceptions or status codes.
- Retries: only idempotent calls, via core/retry (jitter, cap, deadline). Never retry payments, POSTs without an
  idempotency key, or DataStore writes outside UpdateAsync/ProfileStore.
- Every network call has a timeout.
- Never: empty catch, `catch { return [] }`, `?? 0` / `or {}` to hide a failure, logging secrets or full request bodies.
- User-facing text: what happened + what to do, from the message table. Technical detail goes to logs with the request/interaction ID.
```

### Common AI mistakes with errors

| Mistake | Why it is harmful | Fix |
|---|---|---|
| Wraps every function body in `try { ... } catch (e) { console.log(e) }` | Swallows bugs; code continues with broken state | Boundaries only |
| Returns `null` / `[]` / `0` on failure | Callers cannot tell "empty" from "failed"; wrong data shown or saved | Result or typed error |
| Retries everything three times | Duplicate charges, duplicate messages, retry storms | Idempotent-only retry helper |
| Shows `error.message` from a library to users | Leaks internals, confuses users | Map to codes and the message table |
| `except Exception: pass` in Python handlers | Silent failures, impossible to debug | Specific exceptions; boundary logs the rest |
| `pcall` around a whole Roblox script, ignoring the result | Errors vanish; state half-updated | `pcall` at IO edges; check the result |
| Throws for "not found" in hot paths | Slow and noisy logs | Result |

## Pitfalls

- **`catch (Exception) { }`** anywhere but a logged boundary.
- **Exceptions for expected outcomes** (wrong password) — slow, noisy in logs, and callers forget to catch.
- **Results that are never checked.** Treat an ignored `Result` like an ignored `Task`.
- **Retrying non-idempotent calls.** `DisableForUnsafeHttpMethods()` plus idempotency keys.
- **Stacking resilience handlers** on one `HttpClient`, multiplying retries (3 × 3 = 9 attempts).
- **No overall timeout**, so retries keep the user waiting.
- **Catching `TimeoutException`** when Polly throws `TimeoutRejectedException`.
- **Logging the exception message of a crypto failure** that includes key material or file content.
- **`Handled = true` on every UI exception**, then saving corrupt state.
- **Retrying inside a retry** across layers (SDK retries, your helper retries, the job queue retries): attempts multiply. Decide which layer owns retries.
- **No timeout on outgoing calls** in Node/Python (`fetch` and many clients wait indefinitely by default). Add one per call.
- **Not answering a Discord interaction on error**, leaving "The application did not respond". The boundary must always reply.

## Checklist

- [ ] Global handlers registered for UI thread, other threads and unobserved tasks.
- [ ] Every use case returns `Result`/`Result<T>` for expected failures with stable codes.
- [ ] Adapters translate OS/vendor errors into `Error` codes.
- [ ] Every `HttpClient` has exactly one resilience handler, unsafe methods not retried.
- [ ] Timeouts: total outside, retry inside, per-attempt innermost.
- [ ] User messages say what to do next; "Copy details" available.
- [ ] Logs scrubbed of secrets.

## Quick reference

| Need | API |
|---|---|
| Guard clauses | `ArgumentNullException.ThrowIfNull`, `ArgumentOutOfRangeException.ThrowIfNegative`, `ObjectDisposedException.ThrowIf` |
| Rethrow keeping stack | `throw;`, `ExceptionDispatchInfo.Capture(ex).Throw()` |
| Filter | `catch (IOException ex) when (ex.HResult == ...)` |
| Pipeline | `new ResiliencePipelineBuilder().AddTimeout().AddRetry().Build()` |
| HTTP default | `.AddStandardResilienceHandler(o => o.Retry.DisableForUnsafeHttpMethods())` |
| Custom HTTP pipeline | `.AddResilienceHandler("name", b => ...)` |
| Replace defaults | `.RemoveAllResilienceHandlers()` |
| Polly timeout exception | `TimeoutRejectedException` |

## FAQ

**Exception or `Result<T>`?**
Throw for bugs and broken invariants; return a result for outcomes the caller should handle (wrong password, file not found, licence revoked). If the caller would always catch it, it's a result.

**Should I use a library like FluentResults, ErrorOr or OneOf?**
Any is fine, but the small `Result<T>` in this note avoids a dependency and is easy to read. On .NET 11, C# 15 `union` types give exhaustive matching without a library.

**Which Polly packages do I need?**
`Microsoft.Extensions.Http.Resilience` (11.0.1 on NuGet, 2026-11-28) for `HttpClient`, and `Polly.Core` (8.9.1) for non-HTTP pipelines. Don't use the old `Microsoft.Extensions.Http.Polly` package in new code.

**Why doesn't the circuit breaker ever open in my desktop app?**
The standard handler's breaker needs a minimum throughput of 100 requests in the sampling window, which a desktop app rarely reaches. Lower it in options if you need it, or rely on retries plus timeouts.

**Can I retry POST requests?**
Only with an idempotency key the server honours. Otherwise call `DisableForUnsafeHttpMethods()` so the standard handler skips POST, PUT, PATCH and DELETE ([[Designing APIs and SDKs]]).

**What should a global exception handler do?**
Log with full detail, write a crash report without secrets, show a short message, and decide whether to keep running (background loop failure) or exit (corrupt state). See [[Desktop Testing Crash Reporting and CI]].

**Is `OperationCanceledException` an error?**
No, when the cancellation came from your own token. Let it propagate or end quietly, and don't log it as a failure. A timeout surfaced as cancellation is a different case; check `ct.IsCancellationRequested`.

**How do I write good error messages?**
What happened, what it means, what to do, in plain words, plus a short error code for support. Never show stack traces, file paths with user names, or secrets.

**How does Luau handle errors?**
`pcall`/`xpcall` around anything that can fail (DataStores, HTTP, `MarketplaceService`), return `(ok, value_or_code)` from your own modules, and keep `error()` for bugs.

**Results in Python too?**
Possible, but against the grain of the language and its libraries. A small `AppError` hierarchy with stable codes plus one boundary per entry point gets the same clarity. Use explicit result objects only for batch operations where partial failure is normal (return per-item outcomes).

**Which exit codes should a CLI use?**
0 for success, 1 for a general failure, 2 for usage errors (the argparse default), 130 after Ctrl+C, and documented codes for specific outcomes scripts may branch on. Document them in `--help` ([[CLI Tools Build Guide]]).

**What error format should an HTTP API return?**
RFC 9457 problem details (`application/problem+json`) with a stable `code` extension and a request ID, as in the TypeScript boundary above ([[Designing APIs and SDKs]]).

## Unverified / changes fast

- `ShouldRetryAfterHeader` property name and default.
- Union boxing behaviour at .NET 11 GA.
- `AddResiliencePipeline` / `ResiliencePipelineProvider<string>` names in `Polly.Extensions`.
- Windows `HResult` table is from memory of WinError.h; verify codes you depend on.
- *(Added 2026-12-01)* `Error` `cause` option (ES2022) support in the target runtime; Python `ParamSpec` decorator typing (3.10+); exit code 70 as EX_SOFTWARE follows BSD `sysexits.h` convention.

## Real-world references

- [[Postmortems - Outages, Data Loss and Bad Deploys]] — retry storms, missing timeouts and fail-closed config files in real outages (Cloudflare 2025, AWS 2025, Roblox 2021).
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — exponential backoff with jitter, circuit breakers and token buckets explained with papers.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe idempotency keys: how retries stay safe for payments.
- [[Reading List - Books for App and Game Developers]] — *A Philosophy of Software Design* on "define errors out of existence".
- Polly (v8, resilience pipelines) — https://github.com/App-vNext/Polly
- Microsoft Learn, "Build resilient HTTP apps" — https://learn.microsoft.com/dotnet/core/resilience/http-resilience
- AWS Builders' Library, "Timeouts, retries, and backoff with jitter" — https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
- Scott Wlaschin, "Railway Oriented Programming" — https://fsharpforfunandprofit.com/rop/

## Sources

- https://learn.microsoft.com/dotnet/core/resilience/http-resilience — standard handler defaults table, handled status codes, `DisableForUnsafeHttpMethods`, `RemoveAllResilienceHandlers`, `AddResilienceHandler`, `TimeoutRejectedException` warning, checked 2026-11 (doc dated 2026-02-24).
- https://learn.microsoft.com/en-us/dotnet/core/resilience/ — resilience overview.
- https://github.com/App-vNext/Polly — Polly v8.
- https://api.nuget.org/v3-flatcontainer/polly.core/index.json and .../microsoft.extensions.http.resilience/index.json — latest stable Polly.Core 8.9.1 and Microsoft.Extensions.Http.Resilience 11.0.1, checked 2026-11-28.
- https://devblogs.microsoft.com/dotnet/building-resilient-cloud-services-with-dotnet-8/ — deprecation of the older HTTP Polly package.
- https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-15 — union syntax and exhaustiveness, C# 15 default for `net11.0`, checked 2026-11.
- https://devblogs.microsoft.com/dotnet/csharp-15-union-types/ — listed in search results, not opened.
- https://discord.js.org/docs/packages/discord.js/14.24.2/InteractionDeferReplyOptions:Interface and https://discordjs.guide/legacy/slash-commands/response-methods — `ephemeral` deprecated in favour of `flags: MessageFlags.Ephemeral`, checked 2026-12-01 (search results).

## Related

- [[Desktop Testing Crash Reporting and CI]] — crash capture
- [[Observability Design for Desktop Apps]] — event IDs, log schema and correlation for the failures handled here
- [[Concurrency Models - .NET, TypeScript, Python and Luau]] — cancellation and fire-and-forget
- [[State Machines for Apps and Games]] — licence grace periods, reconnect logic
- [[Designing APIs and SDKs]] — problem+json, idempotency keys
- [[Domain Modelling for Apps]] — invariants that should throw vs outcomes that return results
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — replying to interactions on failure
- [[Remotes and Networking Patterns]] · [[Trading System Walkthrough]] — Roblox remote boundaries
- [[Software Architecture MOC]]
