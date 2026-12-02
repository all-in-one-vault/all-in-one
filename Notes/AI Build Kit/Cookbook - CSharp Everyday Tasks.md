---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [build-kit, csharp, dotnet, cookbook]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "87 copy-paste C# 14 / .NET 10 recipes for everyday app code: files and atomic saves, source-generated JSON, resilient HttpClient, cancellation, async and Channels, PeriodicTimer loops, logging, hashing and tokens, compression, TimeProvider, spans, LINQ, records, collections, processes, resources, CSV, generated regex, culture-safe parsing, test seams, plus AES-GCM, rate limiting, options validation, locked-file retry and log tailing."
use-when: ["writing the boring-but-critical plumbing of a .NET desktop app or CLI", "saving settings without ever corrupting the file", "calling a web API with retries and timeouts", "running a background loop or producer/consumer queue", "making code testable without real time, files or network", "an AI assistant needs a known-good snippet instead of guessing an API"]
stack: [csharp, dotnet, dotnet-10, system-text-json, httpclient, polly]
level: intermediate
---

# Cookbook - CSharp Everyday Tasks

> [!summary] TL;DR
> - Every recipe targets **.NET 10 / C# 14 with `<Nullable>enable</Nullable>`**. All 82 compile with .NET SDK 10.0.404 and 79 were also run (2026-11-28); each block says which. See [[#Build check (2026-11-28)]].
> - **Saves are atomic**: write a temp file in the same folder, flush to disk, then `File.Move(temp, path, overwrite: true)`.
> - **JSON uses a source-generated `JsonSerializerContext`**: faster start-up, trim/AOT-safe, and mistakes show at compile time.
> - **HTTP goes through `IHttpClientFactory` + `AddStandardResilienceHandler()`** (retry, circuit breaker, per-attempt and total timeouts). Don't stack a second resilience handler.
> - **Time, files and HTTP sit behind seams** (`TimeProvider`, a small `IFileSystem`, a fake `HttpMessageHandler`) so tests run without the real world.
> - Parse and store with `CultureInfo.InvariantCulture`; show to the user with `CurrentCulture`.
> - **5 recipes added later on 2026-11-28 are not build-checked** (AES-GCM, rate limiting, options validation, locked-file retry, log tail): see [[#More recipes (added 2026-11-28, not build-checked)]].

## Use this note when

- You or an AI assistant are writing app plumbing and want a snippet that already handles the edge cases.
- You need the modern API (`TimeProvider`, `Task.WhenEach`, `Lock`, `SearchValues`, `CountBy`, `[GeneratedRegex]` on a property) instead of the 2015 Stack Overflow answer.

Read instead: [[Modern CSharp Cheat Sheet]] for language syntax, [[Concurrency Models - .NET, TypeScript, Python and Luau]] for choosing between tasks, channels, actors and threads, [[Error Handling Result Types and Resilience]] for error design, [[Logging and Telemetry for Desktop Apps]] for where logs go, [[Unit Testing in .NET]] and [[Test Doubles Mocking and OS Seams]] for test setup, [[Cookbook - Win32 and P-Invoke for Desktop Apps]] for OS calls, [[Cookbook - WPF and WinUI UI Recipes]] for UI.

## Recipes in this note

- **Files and paths:** [[#Build paths safely]] · [[#Per-user app data folder]] · [[#Read and write text as UTF-8]] · [[#Stream a large file line by line]] · [[#Atomic file write]] · [[#Enumerate files without crashing on access denied]] · [[#Watch a folder with debounce]] · [[#Make a safe file name]] · [[#Temporary folder that cleans up]]
- **JSON:** [[#Source-generated JSON context]] · [[#Strict JSON reading]] · [[#Polymorphic JSON]] · [[#Edit JSON without a model]]
- **HTTP:** [[#Typed HttpClient with resilience]] · [[#Tune or disable retries]] · [[#GET and POST JSON with error handling]] · [[#Download a file with progress]] · [[#HttpClient without DI]]
- **Cancellation and timeouts:** [[#Timeout plus caller cancellation]] · [[#Tell a timeout from a user cancel]] · [[#Put a timeout on any task]] · [[#Cancel on Ctrl+C or app exit]]
- **Async patterns:** [[#Run tasks together and collect results]] · [[#Process results as they finish]] · [[#Bounded parallel work]] · [[#Throttle with SemaphoreSlim]] · [[#Async lazy initialisation]] · [[#Fire and forget without losing errors]] · [[#Write an IAsyncEnumerable]] · [[#Lock with System.Threading.Lock]]
- **Channels:** [[#Bounded producer and consumer]] · [[#Several consumers and clean shutdown]]
- **Background loops:** [[#PeriodicTimer loop]] · [[#Hosted background service with TimeProvider]]
- **Settings:** [[#Settings load and save atomically]] · [[#Versioned settings migration]]
- **Logging:** [[#Logger without a host]] · [[#Source-generated log messages]] · [[#Log scopes and redaction]]
- **Hashing and secrets:** [[#SHA-256 of bytes, strings and files]] · [[#HMAC and constant-time compare]] · [[#Secure random tokens]] · [[#Password-derived key with PBKDF2]] · [[#Protect a secret with DPAPI]]
- **Compression:** [[#GZip or Brotli a stream]] · [[#Zip and unzip safely]]
- **Dates and times:** [[#Inject TimeProvider]] · [[#Measure elapsed time]] · [[#Time zone conversion across DST]] · [[#Round-trip dates as text]] · [[#DateOnly and TimeOnly]]
- **Strings and spans:** [[#Split without allocating]] · [[#Fast character search with SearchValues]] · [[#Dictionary lookup by span]] · [[#Build strings efficiently]] · [[#Compare strings correctly]] · [[#UTF-8 literals and TryFormat]]
- **LINQ:** [[#Chunk, DistinctBy, MaxBy]] · [[#CountBy, AggregateBy and Index]] · [[#LeftJoin in .NET 10]] · [[#Group into a dictionary or lookup]]
- **Records, patterns and C# 14:** [[#Records with validation]] · [[#Pattern matching essentials]] · [[#Result type with sealed records]] · [[#CSharp 14 field keyword and extension members]]
- **Collections:** [[#FrozenDictionary for read-mostly lookups]] · [[#PriorityQueue]] · [[#Count with CollectionsMarshal]] · [[#ConcurrentDictionary GetOrAdd once]] · [[#Collection expressions]]
- **Processes:** [[#Run a process and capture output]] · [[#Open a URL or file in the default app]]
- **Resources and data files:** [[#Read an embedded resource]] · [[#Write CSV]] · [[#Read CSV]]
- **Regex:** [[#Generated regex on a property]] · [[#Allocation-free regex matching]]
- **Globalisation:** [[#Culture-safe parsing and storing]] · [[#Show numbers and dates to the user]]
- **Testable seams:** [[#Small file-system seam]] · [[#Fake HttpMessageHandler]] · [[#FakeTimeProvider in tests]]
- **More (not build-checked):** [[#Encrypt and decrypt with AES-GCM]] · [[#Rate limit calls with System.Threading.RateLimiting]] · [[#Validate options at start-up]] · [[#Retry a locked file with a resilience pipeline]] · [[#Tail a file another process is writing]]

## Project baseline

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <LangVersion>14</LangVersion>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <InvariantGlobalization>false</InvariantGlobalization>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.Extensions.Hosting" Version="10.*" />
    <PackageReference Include="Microsoft.Extensions.Http.Resilience" Version="10.*" />
  </ItemGroup>
</Project>
```
- `ImplicitUsings` brings in `System`, `System.IO`, `System.Linq`, `System.Net.Http`, `System.Threading` and `System.Threading.Tasks`. Recipes still list other `using`s they need.
- Pin real versions in the lock file or Central Package Management before shipping; `10.*` is for scaffolding only.

## Files and paths

### Build paths safely
Use when joining user input or config values into a path and you must stay inside a root folder.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public static class SafePath
{
    // Returns a full path under root, or throws if the relative part escapes it ("..\..\Windows").
    public static string Under(string root, string relative)
    {
        string fullRoot = Path.GetFullPath(root);
        if (!Path.EndsInDirectorySeparator(fullRoot)) fullRoot += Path.DirectorySeparatorChar;

        string candidate = Path.GetFullPath(Path.Join(fullRoot, relative));
        if (!candidate.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase))
            throw new UnauthorizedAccessException($"Path escapes root: {relative}");
        return candidate;
    }
}
```
- `Path.Combine` throws away the root if the second argument is rooted (`C:\x`); `Path.Join` doesn't, but neither blocks `..`. The `GetFullPath` + prefix check does.
- Windows paths are case-insensitive, so compare with `OrdinalIgnoreCase`.

### Per-user app data folder
Use when you need somewhere to keep settings, logs and caches for an unpackaged desktop app.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
public static class AppPaths
{
    public static readonly string Root = Directory.CreateDirectory(Path.Join(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData,
                                  Environment.SpecialFolderOption.Create),
        "YourCompany", "YourApp")).FullName;

    public static string Settings => Path.Join(Root, "settings.json");
    public static string Logs     => Directory.CreateDirectory(Path.Join(Root, "logs")).FullName;
}
```
- `LocalApplicationData` doesn't roam; `ApplicationData` (Roaming) does. Put caches and logs in Local.
- MSIX-packaged apps get this path silently redirected into the package's private folder. See [[Windows Paths Registry and Protocol Handlers Reference]].

### Read and write text as UTF-8
Use when reading or writing small text files (under a few MB).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Text;

static readonly UTF8Encoding Utf8NoBom = new(encoderShouldEmitUTF8Identifier: false);

string text = await File.ReadAllTextAsync(path, Encoding.UTF8, ct);   // reads with or without a BOM
await File.WriteAllTextAsync(path, text, Utf8NoBom, ct);              // writes without a BOM
```
- `File.WriteAllText` without an encoding already writes UTF-8 with no BOM; passing it explicitly documents intent.
- These overwrite in place. For anything you can't lose, use [[#Atomic file write]].

### Stream a large file line by line
Use when the file is too big to load in one go (logs, exports).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
int errors = 0;
await foreach (string line in File.ReadLinesAsync(path, ct))
{
    if (line.Contains("ERROR", StringComparison.Ordinal)) errors++;
}
```
- `File.ReadLinesAsync` is .NET 7+. The sync `File.ReadLines` is also lazy; `File.ReadAllLines` is not.
- Open with `FileShare.ReadWrite` (via `new FileStream(...)` + `StreamReader`) if another process is still writing the log.

### Atomic file write
Use when a crash or power cut mid-save must leave either the old file or the new file, never half of one.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public static class AtomicFile
{
    public static async Task WriteAsync(string path, ReadOnlyMemory<byte> data, CancellationToken ct = default)
    {
        string dir = Path.GetDirectoryName(Path.GetFullPath(path))!;
        string temp = Path.Join(dir, $".{Path.GetFileName(path)}.{Guid.NewGuid():N}.tmp");
        try
        {
            await using (var fs = new FileStream(temp, new FileStreamOptions
            {
                Mode = FileMode.CreateNew, Access = FileAccess.Write, Share = FileShare.None,
                Options = FileOptions.Asynchronous | FileOptions.WriteThrough
            }))
            {
                await fs.WriteAsync(data, ct);
                fs.Flush(flushToDisk: true);
            }
            File.Move(temp, path, overwrite: true);   // same volume => atomic rename (MoveFileEx REPLACE_EXISTING)
        }
        catch
        {
            try { File.Delete(temp); } catch { /* best effort */ }
            throw;
        }
    }
}
```
- The temp file **must be in the same folder** (same volume) or the move becomes copy + delete and is no longer atomic.
- Antivirus or a sync client can briefly lock the target; wrap the `File.Move` in 3 retries with a 50–100 ms delay if you see `IOException` sharing violations.
- `File.Replace(temp, path, backupPath)` also keeps a `.bak`, but it throws if `path` doesn't exist yet.

### Enumerate files without crashing on access denied
Use when scanning folders such as a games library or Downloads.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
var options = new EnumerationOptions
{
    RecurseSubdirectories = true,
    IgnoreInaccessible = true,                       // skip folders you can't open instead of throwing
    AttributesToSkip = FileAttributes.System | FileAttributes.ReparsePoint, // avoid junction loops
    MatchCasing = MatchCasing.CaseInsensitive,
    MaxRecursionDepth = 8
};
foreach (string exe in Directory.EnumerateFiles(@"D:\Games", "*.exe", options))
    Console.WriteLine(exe);
```
- `Enumerate*` streams results; `Get*` builds the full array first.
- Skipping `ReparsePoint` avoids infinite loops through junctions and OneDrive placeholders being hydrated.

### Watch a folder with debounce
Use when you react to files changing (config hot-reload, drop folder) and editors fire several events per save.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public sealed class DebouncedWatcher : IDisposable
{
    private readonly FileSystemWatcher _watcher;
    private readonly Timer _timer;
    private readonly TimeSpan _delay;

    public DebouncedWatcher(string folder, string filter, TimeSpan delay, Action onChanged)
    {
        _delay = delay;
        _timer = new Timer(_ => onChanged(), null, Timeout.Infinite, Timeout.Infinite);
        _watcher = new FileSystemWatcher(folder, filter)
        {
            NotifyFilter = NotifyFilters.LastWrite | NotifyFilters.FileName | NotifyFilters.Size,
            InternalBufferSize = 64 * 1024
        };
        _watcher.Changed += (_, _) => Kick();
        _watcher.Created += (_, _) => Kick();
        _watcher.Renamed += (_, _) => Kick();
        _watcher.Error   += (_, _) => Kick();         // buffer overflow: rescan everything
        _watcher.EnableRaisingEvents = true;
    }

    private void Kick() => _timer.Change(_delay, Timeout.InfiniteTimeSpan);

    public void Dispose() { _watcher.Dispose(); _timer.Dispose(); }
}
```
- Events arrive on thread-pool threads. Marshal to the UI thread before touching controls.
- Atomic saves show up as `Renamed`, not `Changed`, so always subscribe to both.

### Make a safe file name
Use when turning a game title or user text into a file name.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Buffers;

public static class FileNames
{
    private static readonly SearchValues<char> Invalid = SearchValues.Create(Path.GetInvalidFileNameChars());
    private static readonly HashSet<string> Reserved = new(StringComparer.OrdinalIgnoreCase)
        { "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "LPT1", "LPT2", "LPT3" };

    public static string Sanitise(string name, char replacement = '_')
    {
        Span<char> buffer = name.Length <= 256 ? stackalloc char[name.Length] : new char[name.Length];
        name.AsSpan().CopyTo(buffer);
        int i;
        while ((i = ((ReadOnlySpan<char>)buffer).IndexOfAny(Invalid)) >= 0) buffer[i] = replacement;

        string result = buffer.ToString().Trim().TrimEnd('.');
        if (result.Length == 0 || Reserved.Contains(Path.GetFileNameWithoutExtension(result)))
            result = replacement + result;
        return result.Length > 120 ? result[..120] : result;
    }
}
```
- Windows also rejects names ending in a dot or space, and reserved device names even with an extension (`CON.txt`).
- The reserved list here is shortened; COM1–COM9 and LPT1–LPT9 are all reserved.

### Temporary folder that cleans up
Use when you unpack, convert or test something in scratch space.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public sealed class TempFolder : IDisposable
{
    public DirectoryInfo Dir { get; } = Directory.CreateTempSubdirectory("yourapp-");
    public string PathOf(string name) => Path.Join(Dir.FullName, name);
    public void Dispose() { try { Dir.Delete(recursive: true); } catch (IOException) { } catch (UnauthorizedAccessException) { } }
}
```
- `Directory.CreateTempSubdirectory` is .NET 7+ and creates a uniquely named folder under `%TEMP%`.
- Never use `Path.GetTempFileName()` in a loop without deleting: it fails once 65,535 files exist.

## JSON

### Source-generated JSON context
Use when serialising your own types; this should be the default in every new project.

Compiled and run with .NET SDK 10.0.404 on 2026-11-28 with earlier example names; only names changed since — re-run before use.
```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

public sealed record AppSettings
{
    public int SchemaVersion { get; init; } = 2;
    public string Theme { get; init; } = "System";
    public bool StartWithWindows { get; init; }
    public List<AppProfile> Profiles { get; init; } = [];
}

public sealed record AppProfile(string ExePath, int Volume, Hotkey? Hotkey);
public sealed record Hotkey(uint Modifiers, uint Key);

[JsonSourceGenerationOptions(
    WriteIndented = true,
    PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    UseStringEnumConverter = true,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull)]
[JsonSerializable(typeof(AppSettings))]
[JsonSerializable(typeof(List<AppProfile>))]
internal sealed partial class AppJson : JsonSerializerContext;

// Usage
string json = JsonSerializer.Serialize(settings, AppJson.Default.AppSettings);
AppSettings? loaded = JsonSerializer.Deserialize(json, AppJson.Default.AppSettings);
```
- Pass the generated `JsonTypeInfo<T>` (`AppJson.Default.AppSettings`), not `JsonSerializerOptions`, or you silently fall back to reflection.
- Every root type you serialise needs its own `[JsonSerializable]`. Nested types are picked up automatically.
- To make reflection impossible app-wide (catches mistakes), set `<JsonSerializerIsReflectionEnabledByDefault>false</JsonSerializerIsReflectionEnabledByDefault>`.

### Strict JSON reading
Use when a hand-edited or downloaded file should fail loudly rather than load nulls into non-nullable properties.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

[JsonSourceGenerationOptions(
    PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    RespectNullableAnnotations = true,               // .NET 9+: null into a non-nullable property throws
    RespectRequiredConstructorParameters = true,     // .NET 9+: missing ctor params throw
    AllowTrailingCommas = true,
    ReadCommentHandling = JsonCommentHandling.Skip,
    UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow)]   // unknown properties throw
[JsonSerializable(typeof(RemoteConfig))]
internal sealed partial class StrictJson : JsonSerializerContext;

public sealed record RemoteConfig(string Channel, Uri UpdateUrl, int MinVersion);

try
{
    var cfg = JsonSerializer.Deserialize(json, StrictJson.Default.RemoteConfig)
              ?? throw new JsonException("Document was the literal null.");
}
catch (JsonException ex)
{
    Console.WriteLine($"Bad config at {ex.Path}, line {ex.LineNumber}: {ex.Message}");
}
```
- `Disallow` breaks forward compatibility: an older app reading a newer file will throw. Use it for inbound data you control, not for your own settings file.
- `Deserialize` returns `null` for the JSON text `null`, even with the nullable options on.

### Polymorphic JSON
Use when one list holds several derived types (actions, effects, rules).

Compiled and run with .NET SDK 10.0.404 on 2026-11-28 with earlier example names; only names changed since — re-run before use.
```csharp
using System.Text.Json.Serialization;

[JsonPolymorphic(TypeDiscriminatorPropertyName = "kind")]
[JsonDerivedType(typeof(SetVolume), "volume")]
[JsonDerivedType(typeof(SetSampleRate), "samplerate")]
public abstract record ProfileAction;
public sealed record SetVolume(int Level) : ProfileAction;
public sealed record SetSampleRate(int Hertz) : ProfileAction;

[JsonSerializable(typeof(List<ProfileAction>))]
internal sealed partial class ActionJson : JsonSerializerContext;
// Output: [{"kind":"volume","Level":80},{"kind":"samplerate","Hertz":48000}]
```
- By default the discriminator must be the first property. Set `AllowOutOfOrderMetadataProperties = true` (.NET 9+) on the options if files are hand-edited.
- Discriminator values are part of your file format: never rename them.

### Edit JSON without a model
Use when you patch one value in a file whose schema you don't own (another app's config).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Text.Json;
using System.Text.Json.Nodes;

JsonNode root = JsonNode.Parse(await File.ReadAllTextAsync(path, ct))
                ?? throw new InvalidDataException("Empty JSON");
root["graphics"] ??= new JsonObject();
root["graphics"]!["vsync"] = false;
int fps = root["graphics"]?["fpsCap"]?.GetValue<int>() ?? 0;

await File.WriteAllTextAsync(path, root.ToJsonString(new JsonSerializerOptions { WriteIndented = true }), ct);
```
- `JsonNode` keeps unknown properties, which a typed round-trip would drop.
- Use `JsonDocument` (read-only, pooled) when you only read; dispose it.

## HTTP

### Typed HttpClient with resilience
Use when your app calls a web API (update check, licence server, Claude API proxy).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddHttpClient<UpdateClient>(client =>
    {
        client.BaseAddress = new Uri("https://api.example.com/");
        client.DefaultRequestHeaders.UserAgent.ParseAdd("YourApp/1.4");
        client.Timeout = Timeout.InfiniteTimeSpan;   // let the resilience pipeline own timeouts
    })
    .AddStandardResilienceHandler(o =>
    {
        o.Retry.MaxRetryAttempts = 3;
        o.AttemptTimeout.Timeout = TimeSpan.FromSeconds(10);
        o.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(30);
    });

public sealed class UpdateClient(HttpClient http)
{
    public Task<ReleaseInfo?> GetLatestAsync(CancellationToken ct) =>
        http.GetFromJsonAsync("v1/releases/latest", ApiJson.Default.ReleaseInfo, ct);
}

public sealed record ReleaseInfo(string Version, Uri DownloadUrl, string Sha256);
[System.Text.Json.Serialization.JsonSourceGenerationOptions(System.Text.Json.JsonSerializerDefaults.Web)]   // camelCase, case-insensitive
[System.Text.Json.Serialization.JsonSerializable(typeof(ReleaseInfo))]
internal sealed partial class ApiJson : System.Text.Json.Serialization.JsonSerializerContext;
```
- The standard handler chains, outer to inner: rate limiter, total timeout (30 s), retry (3, exponential + jitter, 2 s base), circuit breaker, attempt timeout (10 s). It retries 5xx, 408, 429, `HttpRequestException` and Polly's `TimeoutRejectedException`.
- Add **one** resilience handler per client. To replace a default set with `ConfigureHttpClientDefaults`, call `RemoveAllResilienceHandlers()` first.
- `HttpClient.Timeout` (default 100 s) still applies on top; set it to infinite or above the total timeout so it doesn't fire first.

### Tune or disable retries
Use when a POST isn't safe to repeat (payments, licence activation) or the server sends `Retry-After`.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using Microsoft.Extensions.Http.Resilience;   // DisableForUnsafeHttpMethods()

builder.Services.AddHttpClient<LicenceClient>()
    .AddStandardResilienceHandler(o =>
    {
        o.Retry.DisableForUnsafeHttpMethods();      // no retries for POST, PUT, PATCH, DELETE, CONNECT
        o.Retry.ShouldRetryAfterHeader = true;      // honour Retry-After on 429/503
        o.CircuitBreaker.SamplingDuration = TimeSpan.FromSeconds(30); // must be >= 2x attempt timeout
    });
```
- The options validator rejects a circuit-breaker sampling duration shorter than twice the attempt timeout; startup throws `OptionsValidationException`.
- Make server endpoints idempotent (send an `Idempotency-Key` header) and you can keep retries on.

### GET and POST JSON with error handling
Use when you need the response body even on failure (API error messages).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Net;
using System.Net.Http.Json;

public async Task<Result<Activation>> ActivateAsync(string key, CancellationToken ct)
{
    using HttpResponseMessage resp = await _http.PostAsJsonAsync(
        "v1/activate", new ActivateRequest(key, Environment.MachineName), ApiJson.Default.ActivateRequest, ct);

    if (resp.StatusCode == HttpStatusCode.Conflict)
        return new Result<Activation>.Fail("Key already used on another PC.");

    if (!resp.IsSuccessStatusCode)
    {
        string body = await resp.Content.ReadAsStringAsync(ct);
        return new Result<Activation>.Fail($"Server said {(int)resp.StatusCode}: {body[..Math.Min(body.Length, 300)]}");
    }

    Activation? a = await resp.Content.ReadFromJsonAsync(ApiJson.Default.Activation, ct);
    return a is null ? new Result<Activation>.Fail("Empty response") : new Result<Activation>.Ok(a);
}
```
- `ApiJson` must list `ActivateRequest` and `Activation` with `[JsonSerializable]`. `Result<T>` is in [[#Result type with sealed records]].
- Never log the full request when it carries a licence key or token. See [[#Log scopes and redaction]].

### Download a file with progress
Use when downloading an update or asset and showing a progress bar.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public static async Task DownloadAsync(HttpClient http, Uri url, string destination,
    IProgress<double>? progress, CancellationToken ct)
{
    using HttpResponseMessage resp = await http.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, ct);
    resp.EnsureSuccessStatusCode();
    long? total = resp.Content.Headers.ContentLength;

    string temp = destination + ".partial";
    await using (Stream source = await resp.Content.ReadAsStreamAsync(ct))
    await using (var target = new FileStream(temp, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true))
    {
        byte[] buffer = new byte[81920];
        long read = 0; int n;
        while ((n = await source.ReadAsync(buffer, ct)) > 0)
        {
            await target.WriteAsync(buffer.AsMemory(0, n), ct);
            read += n;
            if (total is > 0) progress?.Report((double)read / total.Value);
        }
    }
    File.Move(temp, destination, overwrite: true);
}
```
- `ResponseHeadersRead` is essential; without it the whole file is buffered in memory first.
- The standard resilience total timeout (30 s) will kill a big download. Use a separate named client for downloads with a longer total timeout.
- Verify the SHA-256 ([[#SHA-256 of bytes, strings and files]]) before running anything you downloaded.

### HttpClient without DI
Use when a small tool has no host and you just need one client.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Net;

internal static class Http
{
    public static readonly HttpClient Client = new(new SocketsHttpHandler
    {
        PooledConnectionLifetime = TimeSpan.FromMinutes(5),   // picks up DNS changes
        AutomaticDecompression = DecompressionMethods.All,
        ConnectTimeout = TimeSpan.FromSeconds(10)
    })
    { Timeout = TimeSpan.FromSeconds(30) };
}
```
- One static client for the app lifetime. `new HttpClient()` per request exhausts sockets.
- No resilience here. If you need it without DI, build a Polly `ResiliencePipeline` and wrap calls.

## Cancellation and timeouts

### Timeout plus caller cancellation
Use when an operation must stop either when the user cancels or after N seconds.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public static async Task<string> ReadWithTimeoutAsync(Func<CancellationToken, Task<string>> op,
    TimeSpan timeout, CancellationToken callerToken)
{
    using var cts = CancellationTokenSource.CreateLinkedTokenSource(callerToken);
    cts.CancelAfter(timeout);
    return await op(cts.Token);
}
```
- Always `using` the linked source; it registers callbacks on the parent token and leaks if not disposed.
- For testable timeouts use `new CancellationTokenSource(timeout, timeProvider)` (.NET 8+).

### Tell a timeout from a user cancel
Use when the UI should say "timed out" vs stay silent on cancel.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
try
{
    await ReadWithTimeoutAsync(DoWorkAsync, TimeSpan.FromSeconds(5), userToken);
}
catch (OperationCanceledException) when (userToken.IsCancellationRequested)
{
    // user cancelled: say nothing
}
catch (OperationCanceledException)
{
    ShowError("The device didn't answer within 5 seconds.");
}
```
- `TaskCanceledException` derives from `OperationCanceledException`; catch the base type.
- `HttpClient.Timeout` expiry throws `TaskCanceledException` whose `InnerException` is a `TimeoutException`.

### Put a timeout on any task
Use when you're awaiting something that doesn't accept a token (a third-party SDK call).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
try
{
    var result = await vendorSdk.QueryAsync().WaitAsync(TimeSpan.FromSeconds(3), ct);
}
catch (TimeoutException)
{
    // the vendor task is still running in the background; you just stopped waiting
}
```
- `WaitAsync` doesn't cancel the underlying work. Don't start unbounded numbers of these.

### Cancel on Ctrl+C or app exit
Use when a console tool should shut down cleanly.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
var cts = new CancellationTokenSource();   // not 'using': ProcessExit fires after Main returns and would hit a disposed source
Console.CancelKeyPress += (_, e) => { e.Cancel = true; cts.Cancel(); };   // keep process alive, cancel work
AppDomain.CurrentDomain.ProcessExit += (_, _) => cts.Cancel();

try { await RunAsync(cts.Token); return 0; }
catch (OperationCanceledException) { Console.Error.WriteLine("Cancelled."); return 130; }
```
- With the generic host, inject `IHostApplicationLifetime` and use `ApplicationStopping`; the host already wires Ctrl+C.
- In WPF, cancel your app-wide source in `Application.Exit` or `Window.Closing`.

## Async patterns

### Run tasks together and collect results
Use when several independent calls can run at once.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
Task<GpuInfo> gpu = gpuService.ReadAsync(ct);
Task<IReadOnlyList<Monitor>> monitors = displayService.ListAsync(ct);
Task<ReleaseInfo?> update = updateClient.GetLatestAsync(ct);

try
{
    await Task.WhenAll(gpu, monitors, update);
}
catch
{
    // await rethrows only the first exception; inspect each task for the rest
    foreach (var t in new Task[] { gpu, monitors, update }.Where(t => t.IsFaulted))
        logger.LogError(t.Exception, "Startup query failed");
}
var (g, m) = (await gpu, await monitors);   // already complete: no extra wait
```
- `await Task.WhenAll(...)` throws the first exception only; `whenAllTask.Exception` has them all.
- Start tasks before awaiting any of them, or they run one after another.

### Process results as they finish
Use when you want to show each result as soon as it lands (ping several servers).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
List<Task<PingResult>> tasks = servers.Select(s => PingAsync(s, ct)).ToList();
await foreach (Task<PingResult> done in Task.WhenEach(tasks))
{
    if (done.IsCompletedSuccessfully) Show(done.Result);
    else logger.LogWarning(done.Exception, "Ping failed");
}
```
- `Task.WhenEach` is .NET 9+. It yields tasks, not results, so faulted ones don't end the loop.

### Bounded parallel work
Use when processing many items with I/O (hash 500 files, query 50 endpoints) but not all at once.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
var results = new System.Collections.Concurrent.ConcurrentBag<(string Path, string Hash)>();
await Parallel.ForEachAsync(files, new ParallelOptions { MaxDegreeOfParallelism = 4, CancellationToken = ct },
    async (file, token) =>
    {
        string hash = await FileHash.Sha256HexAsync(file, token);
        results.Add((file, hash));
    });
```
- Default parallelism is `Environment.ProcessorCount`; for disk or network work 4–8 is usually better.
- The body must be thread-safe. Collect into concurrent collections or return values and aggregate after.

### Throttle with SemaphoreSlim
Use when you need an async-friendly "only N at a time" or an async mutex (N = 1).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public sealed class SaveGate
{
    private readonly SemaphoreSlim _gate = new(1, 1);

    public async Task SaveAsync(Func<CancellationToken, Task> save, CancellationToken ct)
    {
        await _gate.WaitAsync(ct);
        try { await save(ct); }
        finally { _gate.Release(); }
    }
}
```
- `lock` can't contain `await`. `SemaphoreSlim(1,1)` is the async lock, but it isn't re-entrant: calling `SaveAsync` from inside `save` deadlocks.

### Async lazy initialisation
Use when an expensive async resource (vendor SDK, database) should start once on first use.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public sealed class GpuSdk
{
    private Lazy<Task<SdkHandle>> _handle;
    public GpuSdk() => _handle = NewLazy();

    private Lazy<Task<SdkHandle>> NewLazy() =>
        new(() => SdkHandle.OpenAsync(), LazyThreadSafetyMode.ExecutionAndPublication);

    public async Task<SdkHandle> GetAsync()
    {
        try { return await _handle.Value; }
        catch { _handle = NewLazy(); throw; }   // don't cache a failure forever
    }
}
```
- A plain `Lazy<Task<T>>` caches a faulted task, so one transient failure breaks the feature until restart. The reset above fixes that.

### Fire and forget without losing errors
Use when you start work you don't await (telemetry ping, cache warm-up).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using Microsoft.Extensions.Logging;

public static class TaskExtensions
{
    public static void Forget(this Task task, ILogger logger, string what) =>
        _ = task.ContinueWith(t => logger.LogError(t.Exception, "Background task {What} failed", what),
                              CancellationToken.None, TaskContinuationOptions.OnlyOnFaulted, TaskScheduler.Default);
}

// Usage
WarmCacheAsync(appToken).Forget(logger, "cache warm-up");
```
- Never use `async void` except for UI event handlers; exceptions there crash the process.
- Also hook `TaskScheduler.UnobservedTaskException` and log, as a safety net.

### Write an IAsyncEnumerable
Use when you stream items from a slow source (paged API, log tail) to `await foreach`.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Net.Http.Json;
using System.Runtime.CompilerServices;

public async IAsyncEnumerable<Release> GetAllReleasesAsync([EnumeratorCancellation] CancellationToken ct = default)
{
    string? next = "v1/releases?page=1";
    while (next is not null)
    {
        Page<Release> page = await _http.GetFromJsonAsync(next, ApiJson.Default.PageRelease, ct)
                             ?? throw new InvalidDataException("Empty page");
        foreach (Release r in page.Items) yield return r;
        next = page.Next;
    }
}

// Caller can pass a token either way:
await foreach (var r in client.GetAllReleasesAsync().WithCancellation(ct)) { }
```
- Without `[EnumeratorCancellation]`, a token passed through `WithCancellation` never reaches your method.
- `ApiJson` must also list `[JsonSerializable(typeof(Page<Release>))]`. Put every `[JsonSerializable]` on the one `ApiJson` declaration: a second `partial` declaration with its own attributes makes the generator fail (duplicate hint name).

### Lock with System.Threading.Lock
Use when guarding shared in-memory state with no `await` inside.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public sealed class Stats
{
    private readonly Lock _gate = new();
    private long _frames, _drops;

    public void Record(bool dropped)
    {
        lock (_gate) { _frames++; if (dropped) _drops++; }
    }
    public (long Frames, long Drops) Snapshot() { lock (_gate) return (_frames, _drops); }
}
```
- `System.Threading.Lock` (.NET 9+) is faster than locking on `object`, and the compiler uses `Lock.EnterScope()` automatically.
- Casting a `Lock` to `object` and locking on that falls back to `Monitor`; the compiler warns. Don't.

## Channels

### Bounded producer and consumer
Use when one part of the app produces work (window events, log lines) and another processes it at its own pace.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Threading.Channels;

var channel = Channel.CreateBounded<ForegroundChange>(new BoundedChannelOptions(capacity: 256)
{
    FullMode = BoundedChannelFullMode.DropOldest,   // UI events: newest matters most
    SingleReader = true,
    SingleWriter = false
});

// Producer (any thread)
channel.Writer.TryWrite(new ForegroundChange(hwnd, DateTimeOffset.UtcNow));

// Consumer (one long-running task)
_ = Task.Run(async () =>
{
    await foreach (ForegroundChange change in channel.Reader.ReadAllAsync(ct))
        await profileService.ApplyForAsync(change, ct);
}, ct);

public sealed record ForegroundChange(nint Hwnd, DateTimeOffset At);
```
- Pick `FullMode` on purpose: `Wait` (back-pressure, `WriteAsync` waits), `DropOldest`, `DropNewest` or `DropWrite`.
- Unbounded channels hide bugs: a slow consumer becomes a memory leak.

### Several consumers and clean shutdown
Use when a pool of workers drains a queue and you must finish in-flight work on exit.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Threading.Channels;

public sealed class WorkQueue<T>(Func<T, CancellationToken, Task> handler, int workers = 3) : IAsyncDisposable
{
    private readonly Channel<T> _ch = Channel.CreateBounded<T>(new BoundedChannelOptions(1000) { FullMode = BoundedChannelFullMode.Wait });
    private readonly CancellationTokenSource _cts = new();
    private Task? _run;

    public void Start() => _run = Task.WhenAll(Enumerable.Range(0, workers).Select(_ => Task.Run(WorkerAsync)));
    public ValueTask EnqueueAsync(T item, CancellationToken ct = default) => _ch.Writer.WriteAsync(item, ct);

    private async Task WorkerAsync()
    {
        await foreach (T item in _ch.Reader.ReadAllAsync(_cts.Token))
        {
            try { await handler(item, _cts.Token); }
            catch (Exception ex) when (ex is not OperationCanceledException) { /* log and keep going */ }
        }
    }

    public async ValueTask DisposeAsync()
    {
        _ch.Writer.TryComplete();                     // no more items; workers drain what's left
        if (_run is not null && await Task.WhenAny(_run, Task.Delay(TimeSpan.FromSeconds(5))) != _run)
            await _cts.CancelAsync();                 // took too long: cancel in-flight work
        _cts.Dispose();
    }
}
```
- `ReadAllAsync` ends when the writer completes **and** the channel is empty.
- One failing item must not kill the worker; catch per item.

## Background loops

### PeriodicTimer loop
Use when polling something every N seconds (GPU temp, foreground game) without timer re-entrancy.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public static async Task PollAsync(Func<CancellationToken, Task> tick, TimeSpan period, CancellationToken ct)
{
    using var timer = new PeriodicTimer(period);
    try
    {
        do
        {
            try { await tick(ct); }
            catch (Exception ex) when (ex is not OperationCanceledException) { /* log; keep polling */ }
        }
        while (await timer.WaitForNextTickAsync(ct));
    }
    catch (OperationCanceledException) when (ct.IsCancellationRequested) { }
}
```
- Ticks never overlap: if `tick` takes longer than the period, missed ticks collapse into one.
- `timer.Period` can be changed while running (.NET 8+), handy for "poll faster while a game is running".

### Hosted background service with TimeProvider
Use when the app uses the generic host and the loop must be unit-testable.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

public sealed partial class TelemetryPoller(ITelemetrySource source, TimeProvider time, ILogger<TelemetryPoller> log)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(2), time);
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try { await source.SampleAsync(stoppingToken); }
            catch (Exception ex) when (ex is not OperationCanceledException) { LogSampleFailed(log, ex); }
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "Telemetry sample failed")]
    private static partial void LogSampleFailed(ILogger logger, Exception ex);
}

// Registration
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddHostedService<TelemetryPoller>();
```
- `WaitForNextTickAsync` throws `OperationCanceledException` on stop; `BackgroundService` treats that as a normal exit.
- An unhandled exception in `ExecuteAsync` stops the host by default (`BackgroundServiceExceptionBehavior.StopHost`). Catch per tick.

## Settings

### Settings load and save atomically
Use when your app has a settings or profiles JSON file that must survive crashes and bad edits.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Text.Json;

public sealed class SettingsStore(string path)
{
    private readonly SemaphoreSlim _gate = new(1, 1);
    private string Backup => path + ".bak";

    public async Task<AppSettings> LoadAsync(CancellationToken ct = default)
    {
        foreach (string candidate in new[] { path, Backup })
        {
            if (!File.Exists(candidate)) continue;
            try
            {
                await using var fs = File.OpenRead(candidate);
                return await JsonSerializer.DeserializeAsync(fs, AppJson.Default.AppSettings, ct) ?? new AppSettings();
            }
            catch (JsonException) { /* corrupt: try the backup */ }
        }
        return new AppSettings();
    }

    public async Task SaveAsync(AppSettings settings, CancellationToken ct = default)
    {
        byte[] bytes = JsonSerializer.SerializeToUtf8Bytes(settings, AppJson.Default.AppSettings);
        await _gate.WaitAsync(ct);
        try
        {
            if (File.Exists(path)) File.Copy(path, Backup, overwrite: true);
            await AtomicFile.WriteAsync(path, bytes, ct);
        }
        finally { _gate.Release(); }
    }
}
```
- If a corrupt file is found, keep it (rename to `settings.corrupt-20261128.json`) so the user's data can be recovered; this sample just skips it.
- Debounce saves from sliders (save 500 ms after the last change), or you rewrite the file 60 times a second.
- Uses [[#Atomic file write]] and [[#Source-generated JSON context]]. Deeper design: [[Configuration and Feature Flags]], [[Local Data Storage and Encryption]].

### Versioned settings migration
Use when a settings shape changes between releases.

Compiled and run with .NET SDK 10.0.404 on 2026-11-28 with earlier example names; only names changed since — re-run before use.
```csharp
using System.Text.Json.Nodes;

public static class SettingsMigrator
{
    public const int Current = 2;

    public static JsonNode Migrate(JsonNode root)
    {
        int v = root["schemaVersion"]?.GetValue<int>() ?? 1;
        if (v < 2)
        {
            // v1 stored volume as 0..1 double; v2 stores 0..100 int
            if (root["profiles"] is JsonArray profiles)
                foreach (JsonNode? p in profiles)
                    if (p?["volume"] is JsonValue val && val.TryGetValue(out double d))
                        p["volume"] = (int)Math.Round(d * 100);
            v = 2;
        }
        root["schemaVersion"] = v;
        return root;
    }
}
// Load: JsonNode.Parse(text) -> Migrate -> node.Deserialize(AppJson.Default.AppSettings)
```
- Migrate on `JsonNode` before binding to the typed model, so old shapes never need old C# types.
- If the file's version is **newer** than `Current`, open read-only and warn instead of overwriting the user's newer data.

## Logging

### Logger without a host
Use when a small tool or WPF app needs `ILogger` without the generic host.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using Microsoft.Extensions.Logging;
// packages: Microsoft.Extensions.Logging.Console, Microsoft.Extensions.Logging.Debug

using ILoggerFactory factory = LoggerFactory.Create(b => b
    .SetMinimumLevel(LogLevel.Information)
    .AddFilter("System.Net.Http", LogLevel.Warning)
    .AddSimpleConsole(o => { o.SingleLine = true; o.TimestampFormat = "HH:mm:ss "; })
    .AddDebug());

ILogger log = factory.CreateLogger("App");
log.LogInformation("Started {Version}", typeof(Program).Assembly.GetName().Version);
```
- Microsoft.Extensions.Logging has **no built-in file provider**. Use Serilog (`Serilog.Extensions.Logging` + `Serilog.Sinks.File` with `rollingInterval` and `retainedFileCountLimit`) for files. See [[Logging and Telemetry for Desktop Apps]].
- Dispose the factory on exit, or the last console lines may be lost.

### Source-generated log messages
Use when logging on hot paths or wanting compile-checked templates.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using Microsoft.Extensions.Logging;

internal static partial class Log
{
    [LoggerMessage(EventId = 100, Level = LogLevel.Information,
        Message = "Applied profile {Profile} to display {Display} in {ElapsedMs} ms")]
    public static partial void ProfileApplied(this ILogger logger, string profile, string display, double elapsedMs);

    [LoggerMessage(EventId = 101, Level = LogLevel.Error, Message = "Failed to apply profile {Profile}")]
    public static partial void ProfileFailed(this ILogger logger, Exception ex, string profile);
}

// Usage
logger.ProfileApplied("Valorant", @"\\.\DISPLAY1", 12.5);
```
- No boxing or string formatting happens when the level is disabled.
- Placeholder names must match parameter names (case-insensitive); the generator errors if not.

### Log scopes and redaction
Use when correlating log lines for one operation and keeping secrets out.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using (logger.BeginScope(new Dictionary<string, object> { ["Operation"] = "Activate", ["CorrelationId"] = Guid.NewGuid() }))
{
    logger.LogInformation("Activating key ending {KeyTail}", Mask(licenceKey));
}

static string Mask(string secret) => secret.Length <= 4 ? "****" : "****" + secret[^4..];
```
- Scopes only print if the provider has them on (`AddSimpleConsole(o => o.IncludeScopes = true)`; Serilog needs `Enrich.FromLogContext()`).
- Never log passwords, vault contents, tokens or full licence keys. See [[Security Mistakes, Incidents and Threat Model]].

## Hashing and secrets

### SHA-256 of bytes, strings and files
Use when verifying downloads, de-duplicating files or building cache keys.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Security.Cryptography;
using System.Text;

public static class FileHash
{
    public static string Sha256Hex(ReadOnlySpan<byte> data) => Convert.ToHexStringLower(SHA256.HashData(data));
    public static string Sha256Hex(string text) => Sha256Hex(Encoding.UTF8.GetBytes(text));

    public static async Task<string> Sha256HexAsync(string path, CancellationToken ct = default)
    {
        await using var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 1 << 16, useAsync: true);
        byte[] hash = await SHA256.HashDataAsync(fs, ct);
        return Convert.ToHexStringLower(hash);
    }

    public static bool Matches(string actualHex, string expectedHex) =>
        CryptographicOperations.FixedTimeEquals(Convert.FromHexString(actualHex), Convert.FromHexString(expectedHex));
}
```
- `Convert.ToHexStringLower` is .NET 9+; on older targets use `Convert.ToHexString(...).ToLowerInvariant()`.
- SHA-256 is for integrity, **not** for passwords. See [[#Password-derived key with PBKDF2]].

### HMAC and constant-time compare
Use when signing or verifying a message with a shared secret (webhook signatures, local tamper check).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Security.Cryptography;
using System.Text;

static bool VerifySignature(byte[] key, string payload, string signatureHex)
{
    byte[] expected = HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(payload));
    byte[] given;
    try { given = Convert.FromHexString(signatureHex); } catch (FormatException) { return false; }
    return CryptographicOperations.FixedTimeEquals(expected, given);
}
```
- `==` or `SequenceEqual` leak timing; always use `FixedTimeEquals` for secrets.
- A key compiled into a shipped app isn't secret. HMAC only proves something when the key is truly private (server-side).

### Secure random tokens
Use when generating IDs, API keys for your own service, reset codes or password-generator output.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Buffers.Text;
using System.Security.Cryptography;

string urlToken  = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32)); // .NET 9+: URL-safe, no padding
string hexToken  = RandomNumberGenerator.GetHexString(32, lowercase: true);      // .NET 8+
string pin       = RandomNumberGenerator.GetString("0123456789", 6);             // .NET 8+, unbiased
int    dieRoll   = RandomNumberGenerator.GetInt32(1, 7);                         // upper bound exclusive

const string Alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_";
string password  = RandomNumberGenerator.GetString(Alphabet, 20);
```
- Never use `System.Random` (or `Random.Shared`) for anything security-related.
- `GetString` picks without modulo bias; hand-rolled `bytes[i] % alphabet.Length` is biased. More in [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].

### Password-derived key with PBKDF2
Use when you must derive a key from a password with only the built-in library.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Security.Cryptography;
using System.Text;

public static class PasswordKey
{
    public const int Iterations = 600_000;   // OWASP figure for PBKDF2-HMAC-SHA256 (check yearly)

    public static (byte[] Salt, byte[] Key) Derive(string password)
    {
        byte[] salt = RandomNumberGenerator.GetBytes(16);
        return (salt, Derive(password, salt));
    }

    public static byte[] Derive(string password, byte[] salt) =>
        Rfc2898DeriveBytes.Pbkdf2(Encoding.UTF8.GetBytes(password), salt, Iterations, HashAlgorithmName.SHA256, 32);
}
```
- For anything unlocked by a user passphrase (an encrypted notes app, a file encryptor) prefer **Argon2id** (via a vetted library) over PBKDF2. See [[Crypto Libraries - Don't Roll Your Own]].
- Store salt, iteration count and algorithm next to the ciphertext so you can raise the cost later.

### Protect a secret with DPAPI
Use when caching a token or key on disk for the current Windows user only.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Security.Cryptography;   // package: System.Security.Cryptography.ProtectedData
using System.Text;

static readonly byte[] Entropy = "YourApp.TokenCache.v1"u8.ToArray();

byte[] sealedBytes = ProtectedData.Protect(Encoding.UTF8.GetBytes(token), Entropy, DataProtectionScope.CurrentUser);
await File.WriteAllBytesAsync(path, sealedBytes, ct);

string back = Encoding.UTF8.GetString(ProtectedData.Unprotect(await File.ReadAllBytesAsync(path, ct), Entropy, DataProtectionScope.CurrentUser));
```
- DPAPI protects against other users and offline copying, **not** against malware running as the same user.
- Windows-only; mark the method `[SupportedOSPlatform("windows")]` in cross-platform projects. Details: [[Local Data Storage and Encryption]].

## Compression

### GZip or Brotli a stream
Use when shrinking logs, exports or cached JSON.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.IO.Compression;

public static async Task CompressFileAsync(string source, string target, CancellationToken ct)
{
    await using FileStream input = File.OpenRead(source);
    await using FileStream output = File.Create(target);
    await using var brotli = new BrotliStream(output, CompressionLevel.SmallestSize);
    await input.CopyToAsync(brotli, ct);
}

public static byte[] Gunzip(byte[] gz)
{
    using var input = new GZipStream(new MemoryStream(gz), CompressionMode.Decompress);
    using var output = new MemoryStream();
    input.CopyTo(output);
    return output.ToArray();
}
```
- Dispose the compression stream before reading the output, or the last block is missing.
- Brotli compresses text better; GZip is understood everywhere (HTTP, 7-Zip, Linux).

### Zip and unzip safely
Use when exporting a support bundle or importing a profile pack.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.IO.Compression;

// Create a zip from a folder
ZipFile.CreateFromDirectory(sourceDir, zipPath, CompressionLevel.Optimal, includeBaseDirectory: false);

// Extract with guards against zip bombs and path traversal
public static void ExtractSafely(string zipPath, string destDir, long maxTotalBytes = 200 * 1024 * 1024)
{
    string root = Path.GetFullPath(destDir) + Path.DirectorySeparatorChar;
    using ZipArchive zip = ZipFile.OpenRead(zipPath);
    long total = 0;
    foreach (ZipArchiveEntry entry in zip.Entries)
    {
        total += entry.Length;
        if (total > maxTotalBytes) throw new InvalidDataException("Archive too large when extracted.");

        string target = Path.GetFullPath(Path.Join(root, entry.FullName));
        if (!target.StartsWith(root, StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException($"Blocked path traversal: {entry.FullName}");

        if (entry.FullName.EndsWith('/')) { Directory.CreateDirectory(target); continue; }
        Directory.CreateDirectory(Path.GetDirectoryName(target)!);
        entry.ExtractToFile(target, overwrite: true);
    }
}
```
- `ZipFile.ExtractToDirectory` already blocks traversal, but not zip bombs; check total size for untrusted files.
- `entry.Length` is what the archive claims; a hostile file can lie. For hostile input, also cap bytes while copying.

## Dates and times

### Inject TimeProvider
Use when any code depends on "now", delays or timers.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public sealed class TrialService(TimeProvider time, ISettingsStore store)
{
    public async Task<int> DaysLeftAsync(CancellationToken ct)
    {
        DateTimeOffset started = (await store.GetTrialStartAsync(ct)) ?? time.GetUtcNow();
        TimeSpan left = started.AddDays(14) - time.GetUtcNow();
        return Math.Max(0, (int)Math.Ceiling(left.TotalDays));
    }

    public Task RemindLaterAsync(CancellationToken ct) => Task.Delay(TimeSpan.FromHours(4), time, ct);
}
// Registration: services.AddSingleton(TimeProvider.System);
```
- Store and compare **UTC** (`GetUtcNow`). Use `GetLocalNow()` only for display.
- `Task.Delay(TimeSpan, TimeProvider, CancellationToken)` and `new PeriodicTimer(period, timeProvider)` are .NET 8+.

### Measure elapsed time
Use when timing an operation for logs or a benchmark-lite.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
long start = TimeProvider.System.GetTimestamp();
await ApplyProfileAsync(ct);
TimeSpan elapsed = TimeProvider.System.GetElapsedTime(start);
logger.ProfileApplied(name, display, elapsed.TotalMilliseconds);
```
- `Stopwatch.GetTimestamp()` + `Stopwatch.GetElapsedTime(start)` (.NET 7+) do the same without allocating a `Stopwatch`.
- Don't use `DateTime.Now` differences for timing: it jumps with clock changes.

### Time zone conversion across DST
Use when showing times in a fixed zone regardless of the PC's zone (server logs, scheduled events). The example uses London; `America/New_York`, `Europe/Berlin` or any other IANA id works the same way, with its own gap and overlap dates.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
TimeZoneInfo london = TimeZoneInfo.FindSystemTimeZoneById("Europe/London");  // IANA id works on Windows with ICU
DateTimeOffset utc = DateTimeOffset.UtcNow;
DateTimeOffset ukLocal = TimeZoneInfo.ConvertTime(utc, london);
bool isBst = london.IsDaylightSavingTime(ukLocal);

// Converting a UK wall-clock time to UTC: watch the gaps and overlaps
var wall = new DateTime(2026, 3, 29, 1, 30, 0, DateTimeKind.Unspecified);   // doesn't exist (clocks go forward)
if (london.IsInvalidTime(wall)) wall = wall.AddHours(1);
DateTime asUtc = TimeZoneInfo.ConvertTimeToUtc(wall, london);
```
- The Windows id for London is `"GMT Standard Time"` (New York: `"Eastern Standard Time"`); `TimeZoneInfo.TryConvertIanaIdToWindowsId` maps between them.
- IANA ids on Windows need ICU (Windows 10 1903+). With `InvariantGlobalization` on, use the Windows id.

### Round-trip dates as text
Use when storing dates in JSON, CSV or file names.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Globalization;

string stored = DateTimeOffset.UtcNow.ToString("O", CultureInfo.InvariantCulture);    // 2026-11-28T14:03:07.1234567+00:00
DateTimeOffset back = DateTimeOffset.Parse(stored, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind);

string fileStamp = DateTime.UtcNow.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture); // safe in file names
```
- Prefer `DateTimeOffset` over `DateTime`: the offset travels with the value.
- System.Text.Json already writes ISO 8601; no converter needed.

### DateOnly and TimeOnly
Use when a value is a calendar date (trial end, birthday) or a time of day (quiet hours) with no zone.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
DateOnly today = DateOnly.FromDateTime(TimeProvider.System.GetLocalNow().DateTime);
DateOnly renewal = today.AddMonths(1);
var quietStart = new TimeOnly(22, 0);
var quietEnd = new TimeOnly(7, 30);
bool isQuiet = TimeOnly.FromDateTime(DateTime.Now).IsBetween(quietStart, quietEnd);   // handles wrap past midnight
```
- `IsBetween` is start-inclusive, end-exclusive and handles ranges that cross midnight.
- System.Text.Json serialises `DateOnly` as `"2026-11-28"` and `TimeOnly` as `"22:00:00"`.

## Strings and spans

### Split without allocating
Use when parsing many lines (CSV-ish, key=value, PresentMon output) on a hot path.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Globalization;

static (string Key, int Value)? ParseLine(ReadOnlySpan<char> line)
{
    int eq = line.IndexOf('=');
    if (eq <= 0) return null;
    ReadOnlySpan<char> key = line[..eq].Trim();
    ReadOnlySpan<char> val = line[(eq + 1)..].Trim();
    return int.TryParse(val, NumberStyles.Integer, CultureInfo.InvariantCulture, out int v) ? (key.ToString(), v) : null;
}

// .NET 9+: enumerate ranges from a span split
double sum = 0;
ReadOnlySpan<char> row = "12.5,13.1,11.9";
foreach (Range r in row.Split(','))
    sum += double.Parse(row[r], CultureInfo.InvariantCulture);
```
- `string.Split` allocates an array and a string per field; span splitting allocates nothing.
- Spans can't live across `await` or in fields. Convert to `string` or `ReadOnlyMemory<char>` at that boundary.

### Fast character search with SearchValues
Use when checking text for any of a set of characters or words repeatedly.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Buffers;

internal static class Text
{
    private static readonly SearchValues<char> Symbols = SearchValues.Create("!@#$%^&*()-_=+[]{};:,.<>/?");
    private static readonly SearchValues<string> BannedWords =
        SearchValues.Create(["password", "qwerty", "letmein"], StringComparison.OrdinalIgnoreCase); // .NET 9+

    public static bool HasSymbol(ReadOnlySpan<char> s) => s.ContainsAny(Symbols);
    public static bool HasBannedWord(ReadOnlySpan<char> s) => s.ContainsAny(BannedWords);
}
```
- Create `SearchValues` once (static readonly); creation is the expensive part.

### Dictionary lookup by span
Use when you parsed a span and want to look it up without allocating a string.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run) with earlier example strings; only a string value changed since — re-run before use.
```csharp
var exeToProfile = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
{
    ["valorant.exe"] = "Competitive", ["cs2.exe"] = "Competitive", ["eldenring.exe"] = "Cinematic"
};
Dictionary<string, string>.AlternateLookup<ReadOnlySpan<char>> bySpan =
    exeToProfile.GetAlternateLookup<ReadOnlySpan<char>>();      // .NET 9+

ReadOnlySpan<char> fullPath = @"C:\Riot Games\VALORANT\live\VALORANT.exe";
if (bySpan.TryGetValue(Path.GetFileName(fullPath), out string? profile))
    Console.WriteLine(profile);
```
- Needs a comparer that supports alternate lookup; `StringComparer.Ordinal` and `OrdinalIgnoreCase` do in .NET 9+. Other comparers throw.

### Build strings efficiently
Use when building text in loops or formatting fixed-shape strings.

Compiled and run with .NET SDK 10.0.404 on 2026-11-28 with earlier example names; only names changed since — re-run before use.
```csharp
using System.Text;

// Many appends: StringBuilder with an interpolated handler (no intermediate strings)
var sb = new StringBuilder(256);
foreach (var p in profiles) sb.Append($"{p.ExePath,-40} {p.Volume,3}%").AppendLine();

// Known length: string.Create writes straight into the new string
string masked = string.Create(key.Length, key, static (span, k) =>
{
    span.Fill('*');
    k.AsSpan(^4).CopyTo(span[^4..]);
});

// Join with a separator
string csvLine = string.Join(',', values);
```
- `string.Concat`/`+` in a loop is O(n²). Interpolation into `StringBuilder.Append($"...")` doesn't allocate the interpolated string.
- The `masked` sample assumes `key.Length >= 4`.

### Compare strings correctly
Use when comparing identifiers, file names, exe names or keys.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
bool sameExe = string.Equals(a, b, StringComparison.OrdinalIgnoreCase);
bool isExe = path.EndsWith(".exe", StringComparison.OrdinalIgnoreCase);
var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
string upperId = id.ToUpperInvariant();       // never ToUpper() for identifiers
int userSort = string.Compare(x, y, StringComparison.CurrentCulture);   // only for sorting text shown to users
```
- Culture-aware comparisons break identifiers in some cultures (the Turkish dotless i: `"file".ToUpper()` in tr-TR is `"FİLE"`).
- `Contains(string)` without a comparison is ordinal; `StartsWith(string)`/`EndsWith(string)` without one are **culture-sensitive**. Always pass the comparison.

### UTF-8 literals and TryFormat
Use when writing protocol bytes, pipes or HTTP bodies without string round-trips.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Text.Unicode;   // Utf8.TryWrite

// Keep span code in a synchronous method: spans can't be used across an await.
static void WriteHello(Stream pipe, int sessionId)
{
    ReadOnlySpan<byte> header = "YAPP/1 "u8;             // compile-time UTF-8 bytes
    Span<byte> buffer = stackalloc byte[64];
    header.CopyTo(buffer);
    int written = header.Length;
    if (Utf8.TryWrite(buffer[written..], $"{DateTime.UtcNow:O} {sessionId}", out int n)) written += n;
    pipe.Write(buffer[..written]);
}
```
- `Utf8.TryWrite` (.NET 8+) formats straight into UTF-8 bytes.
- Keep `stackalloc` small (under ~1 KB) and never in a loop without bounds.

## LINQ

### Chunk, DistinctBy, MaxBy
Use when batching, de-duplicating by key or picking the best item.

Compiled and run with .NET SDK 10.0.404 on 2026-11-28 with earlier example names; only names changed since — re-run before use.
```csharp
foreach (AppProfile[] batch in profiles.Chunk(50)) await UploadAsync(batch, ct);
var uniqueExes = profiles.DistinctBy(p => p.ExePath, StringComparer.OrdinalIgnoreCase);
AppProfile? loudest = profiles.MaxBy(p => p.Volume);   // null if empty (reference types)
```
- `MaxBy`/`MinBy` return the element, `Max`/`Min` return the value.

### CountBy, AggregateBy and Index
Use when counting or summing per key without `GroupBy` allocations, or needing the item index.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
// .NET 9+
foreach (var (level, count) in logEntries.CountBy(e => e.Level)) Console.WriteLine($"{level}: {count}");
var bytesPerExt = files.AggregateBy(f => f.Extension.ToLowerInvariant(), seed: 0L, (sum, f) => sum + f.Length);
foreach (var (i, p) in profiles.Index()) Console.WriteLine($"{i + 1}. {p.ExePath}");
```
- Results are `KeyValuePair<TKey, TValue>`; deconstruction works as shown.

### LeftJoin in .NET 10
Use when matching items to optional partners (profiles to running processes).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
var rows = profiles.LeftJoin(
    running,
    p => Path.GetFileName(p.ExePath).ToLowerInvariant(),
    r => r.ProcessName.ToLowerInvariant() + ".exe",
    (p, r) => new { p.ExePath, IsRunning = r is not null, Pid = r?.Id });
```
- `LeftJoin` and `RightJoin` are new in .NET 10 (the `LeftJoin` call above compiled and ran on SDK 10.0.404; `RightJoin` wasn't checked). On older targets use `GroupJoin` + `SelectMany(... DefaultIfEmpty())`.

### Group into a dictionary or lookup
Use when indexing items by key for repeated access.

Compiled and run with .NET SDK 10.0.404 on 2026-11-28 with earlier example names; only names changed since — re-run before use.
```csharp
Dictionary<string, AppProfile> byExe = profiles.ToDictionary(p => p.ExePath, StringComparer.OrdinalIgnoreCase); // throws on duplicates
ILookup<int, AppProfile> byVolume = profiles.ToLookup(p => p.Volume);   // many per key; missing key = empty
Dictionary<string, List<string>> byFolder = files.GroupBy(f => Path.GetDirectoryName(f)!, StringComparer.OrdinalIgnoreCase)
                                                 .ToDictionary(g => g.Key, g => g.ToList(), StringComparer.OrdinalIgnoreCase);
```
- `ToDictionary` throws `ArgumentException` on duplicate keys; de-duplicate first (`DistinctBy`) for user data.
- Don't enumerate an `IEnumerable` from a query twice if it hits disk or network; materialise with `ToList()` once.

## Records, patterns and C# 14

### Records with validation
Use when modelling immutable values (profiles, settings, DTOs) that must stay valid.

Compiled and run with .NET SDK 10.0.404 on 2026-11-28 with earlier example names; only names changed since — re-run before use.
```csharp
public sealed record VolumeLevel
{
    public int Value { get; }
    public VolumeLevel(int value)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(value, 0);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(value, 100);
        Value = value;
    }
}

public sealed record AudioProfile(string Name, VolumeLevel Volume, int? SampleRateHz = null)
{
    public string Name { get; init; } = !string.IsNullOrWhiteSpace(Name) ? Name.Trim()
        : throw new ArgumentException("Name is required", nameof(Name));
}

var p2 = p1 with { SampleRateHz = 48000 };   // non-destructive copy; the Name initialiser does NOT re-run
```
- `with` copies and runs `init` accessors for the properties you set, but **not** the constructor. Validate in `init` accessors if `with` must stay valid.
- Records with `List<T>` properties compare the list by reference; use `ImmutableArray<T>` or override `Equals` for value equality.

### Pattern matching essentials
Use when branching on shape: args, messages, ranges.

Compiled and run with .NET SDK 10.0.404 on 2026-11-28 with earlier example names; only names changed since — re-run before use.
```csharp
string Describe(object? o) => o switch
{
    null => "nothing",
    int n and (< 0 or > 100) => "out of range",
    int n => $"{n}%",
    AppProfile { Volume: >= 80, Hotkey: not null } => "loud with hotkey",
    AppProfile { ExePath.Length: > 0 } p => Path.GetFileName(p.ExePath),
    string[] and [var first, .., var last] => $"{first}..{last}",
    _ => o.GetType().Name
};

if (args is ["--profile", var name, ..]) ApplyProfile(name);
```
- Order matters: the compiler errors on unreachable arms but not on overlapping ones you meant differently.
- Extended property patterns (`ExePath.Length`) handle null along the way.

### Result type with sealed records
Use when an operation has expected failures you want callers to handle without exceptions.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Diagnostics;

public abstract record Result<T>
{
    private Result() { }
    public sealed record Ok(T Value) : Result<T>;
    public sealed record Fail(string Error, Exception? Cause = null) : Result<T>;
}

// Caller
string message = await ActivateAsync(key, ct) switch
{
    Result<Activation>.Ok(var a) => $"Activated until {a.Expires:d}",
    Result<Activation>.Fail(var error, _) => error,
    _ => throw new UnreachableException()
};
```
- The private constructor stops other code adding cases, so the `_` arm really is unreachable.
- Keep exceptions for bugs and the truly unexpected. Design notes: [[Error Handling Result Types and Resilience]].

### CSharp 14 field keyword and extension members
Use when you want a validated auto-property without a backing field, or extension properties.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public sealed class ProfileViewModel
{
    public string Name
    {
        get;
        set => field = string.IsNullOrWhiteSpace(value) ? "Untitled" : value.Trim();   // C# 14 'field'
    } = "Untitled";   // initialises the backing field; without it CS9264 warns (Nullable on)
}

public static class PathExtensions
{
    extension(string path)                       // C# 14 extension block
    {
        public string ExeName => Path.GetFileName(path).ToLowerInvariant();
        public bool IsExe => path.EndsWith(".exe", StringComparison.OrdinalIgnoreCase);
    }
}
// "C:\\Games\\cs2.exe".ExeName == "cs2.exe"
```
- A member or local named `field` now clashes with the keyword inside accessors; use `@field` or `this.field`.
- Extension blocks can also hold static extension members (called on the type). Syntax may still be unfamiliar to tools; check analyser support. More in [[Modern CSharp Cheat Sheet]].

## Collections

### FrozenDictionary for read-mostly lookups
Use when a lookup table is built once at startup and read constantly (known game exes, error codes).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Collections.Frozen;

private static readonly FrozenDictionary<string, string> KnownAntiCheat =
    new Dictionary<string, string>
    {
        ["vgc.exe"] = "Riot Vanguard", ["EasyAntiCheat.exe"] = "Easy Anti-Cheat", ["BEService.exe"] = "BattlEye"
    }.ToFrozenDictionary(StringComparer.OrdinalIgnoreCase);

private static readonly FrozenSet<string> Launchers =
    new[] { "steam.exe", "EpicGamesLauncher.exe", "Battle.net.exe" }.ToFrozenSet(StringComparer.OrdinalIgnoreCase);
```
- Creation is slower than a `Dictionary`; reads are faster. Don't rebuild frozen collections often.

### PriorityQueue
Use when scheduling work by time or importance (next reminder, retry queue).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
var due = new PriorityQueue<string, DateTimeOffset>();
due.Enqueue("check-updates", now.AddHours(6));
due.Enqueue("rotate-logs", now.AddMinutes(30));

while (due.TryPeek(out string? job, out DateTimeOffset when) && when <= now)
{
    due.Dequeue();
    Run(job);
}
```
- It's a min-heap: smallest priority first. Not thread-safe; guard it with a `Lock`.
- No "update priority" operation; enqueue again and skip stale entries.

### Count with CollectionsMarshal
Use when counting or accumulating into a dictionary in a hot loop.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

var counts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
foreach (string word in words)
{
    ref int slot = ref CollectionsMarshal.GetValueRefOrAddDefault(counts, word, out _);
    slot++;   // one hash lookup instead of TryGetValue + set
}
```
- Don't add or remove other keys while holding the `ref`; it can point at freed storage.

### ConcurrentDictionary GetOrAdd once
Use when caching per-key results across threads and the factory must not run twice.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Collections.Concurrent;

private readonly ConcurrentDictionary<string, Lazy<Task<IconImage>>> _icons = new(StringComparer.OrdinalIgnoreCase);

public Task<IconImage> GetIconAsync(string exePath) =>
    _icons.GetOrAdd(exePath, p => new Lazy<Task<IconImage>>(() => IconLoader.LoadAsync(p))).Value;
```
- `GetOrAdd(key, factory)` can call the factory more than once under contention; wrapping in `Lazy` makes the expensive part run once.
- Remove faulted entries (`_icons.TryRemove(path, out _)`) so a failure isn't cached forever.

### Collection expressions
Use when creating lists, arrays and spans concisely.

Compiled and run with .NET SDK 10.0.404 on 2026-11-28 with earlier example names; only names changed since — re-run before use.
```csharp
int[] presets = [0, 25, 50, 75, 100];
List<string> exes = ["zoom.exe", .. userExes, "spotify.exe"];   // spread
ReadOnlySpan<int> hz = [60, 120, 144, 165, 240];                 // no heap allocation
IReadOnlyList<AppProfile> none = [];                             // empty, no allocation
static void Log(params ReadOnlySpan<string> parts) { }           // C# 13 params collections
```
- `[]` targets the declared type, so `var x = [1, 2];` doesn't compile; give it a type.

## Processes

### Run a process and capture output
Use when calling a CLI tool (git, powercfg, PresentMon, ffmpeg) and reading what it prints.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Diagnostics;
using System.Text;

public sealed record ProcessResult(int ExitCode, string StdOut, string StdErr);

public static async Task<ProcessResult> RunAsync(string exe, IEnumerable<string> args,
    TimeSpan timeout, CancellationToken ct = default)
{
    var psi = new ProcessStartInfo(exe)
    {
        RedirectStandardOutput = true, RedirectStandardError = true,
        UseShellExecute = false, CreateNoWindow = true,
        StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
    };
    foreach (string a in args) psi.ArgumentList.Add(a);   // quoted correctly, no injection

    using var p = Process.Start(psi) ?? throw new InvalidOperationException($"Could not start {exe}");
    using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
    cts.CancelAfter(timeout);

    Task<string> stdout = p.StandardOutput.ReadToEndAsync(cts.Token);  // read both streams at once
    Task<string> stderr = p.StandardError.ReadToEndAsync(cts.Token);   // or a full buffer deadlocks
    try
    {
        await p.WaitForExitAsync(cts.Token);
    }
    catch (OperationCanceledException)
    {
        try { p.Kill(entireProcessTree: true); } catch (InvalidOperationException) { }
        throw;
    }
    return new ProcessResult(p.ExitCode, await stdout, await stderr);
}

// var r = await RunAsync("powercfg", ["/getactivescheme"], TimeSpan.FromSeconds(5));
```
- Reading only stdout while the tool fills stderr's pipe buffer (4 KB) hangs both processes. Read both concurrently, as above.
- Use `ArgumentList`, never string-concatenated `Arguments`, when any part comes from users or file paths.
- Many Windows tools print in the OEM code page, not UTF-8. If text looks garbled, try `Encoding.GetEncoding(850)` (needs `System.Text.Encoding.CodePages` registration) or the tool's own UTF-8 flag.

### Open a URL or file in the default app
Use when opening a help page, the logs folder or an exported file.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Diagnostics;

public static void OpenWithShell(string target)
{
    if (Uri.TryCreate(target, UriKind.Absolute, out Uri? u) && u.Scheme is not ("http" or "https" or "file"))
        throw new ArgumentException("Refusing to open non-web URL scheme.");
    Process.Start(new ProcessStartInfo(target) { UseShellExecute = true })?.Dispose();
}

// Show a file selected in Explorer
Process.Start("explorer.exe", ["/select,", filePath])?.Dispose();
```
- `UseShellExecute` defaults to `false` in .NET Core, so `Process.Start("https://...")` fails without it.
- Never shell-execute a URL that came from untrusted input without checking the scheme (`ms-settings:`, custom protocols and `file:` to an `.exe` can run things).

## Resources and data files

### Read an embedded resource
Use when shipping default profiles, SQL scripts or templates inside the DLL.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```xml
<ItemGroup>
  <EmbeddedResource Include="Assets\default-profiles.json" LogicalName="YourApp.default-profiles.json" />
</ItemGroup>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public static async Task<string> ReadResourceAsync(string logicalName)
{
    using Stream stream = typeof(AppPaths).Assembly.GetManifestResourceStream(logicalName)
        ?? throw new FileNotFoundException($"Missing embedded resource '{logicalName}'. Found: " +
             string.Join(", ", typeof(AppPaths).Assembly.GetManifestResourceNames()));
    using var reader = new StreamReader(stream);
    return await reader.ReadToEndAsync();
}
```
- Without `LogicalName`, the name is `RootNamespace.Folder.File.ext` with path separators turned into dots, a common source of `null`.
- WPF images and XAML use `Resource` (pack URIs), not `EmbeddedResource`. See [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]].

### Write CSV
Use when exporting data for Excel or other tools.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Globalization;
using System.Text;

public static class Csv
{
    public static string Escape(string? field)
    {
        if (string.IsNullOrEmpty(field)) return "";
        // Block CSV/formula injection when the file will be opened in Excel
        if (field[0] is '=' or '+' or '-' or '@' or '\t' or '\r') field = "'" + field;
        return field.AsSpan().IndexOfAny(",\"\r\n") >= 0 ? "\"" + field.Replace("\"", "\"\"") + "\"" : field;
    }

    public static async Task WriteAsync<T>(string path, IEnumerable<T> rows, string[] headers,
        Func<T, IEnumerable<string?>> fields, CancellationToken ct = default)
    {
        await using var w = new StreamWriter(path, false, new UTF8Encoding(encoderShouldEmitUTF8Identifier: true)); // BOM helps Excel
        await w.WriteLineAsync(string.Join(',', headers.Select(Escape)));
        foreach (T row in rows)
        {
            ct.ThrowIfCancellationRequested();
            await w.WriteLineAsync(string.Join(',', fields(row).Select(Escape)));
        }
    }
}
// Numbers: v.ToString(CultureInfo.InvariantCulture) so 1.5 never becomes "1,5"
```
- Excel in some locales (German, French and others) expects `;` as the separator. For English-language locales `,` is fine.
- The formula-injection guard changes data (adds `'`). Skip it for machine-to-machine CSV.

### Read CSV
Use when importing simple CSV; for messy real-world files use a library (Sep or CsvHelper).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Text;

public static IEnumerable<string[]> ReadCsv(TextReader reader)
{
    var field = new StringBuilder();
    var row = new List<string>();
    bool inQuotes = false;
    int c;
    while ((c = reader.Read()) != -1)
    {
        char ch = (char)c;
        if (inQuotes)
        {
            if (ch == '"')
            {
                if (reader.Peek() == '"') { field.Append('"'); reader.Read(); }
                else inQuotes = false;
            }
            else field.Append(ch);
        }
        else if (ch == '"') inQuotes = true;
        else if (ch == ',') { row.Add(field.ToString()); field.Clear(); }
        else if (ch == '\n')
        {
            row.Add(field.ToString().TrimEnd('\r')); field.Clear();
            yield return row.ToArray(); row.Clear();
        }
        else field.Append(ch);
    }
    if (field.Length > 0 || row.Count > 0) { row.Add(field.ToString()); yield return row.ToArray(); }
}
```
- Handles quoted commas, escaped quotes and newlines inside quotes. Doesn't handle other separators or detect encoding.
- `Sep` (nietras) is the fastest .NET CSV library; `CsvHelper` maps to classes. Both are on NuGet (**unverified** current versions).

## Regex

### Generated regex on a property
Use when a pattern is fixed at compile time; this should replace `new Regex(...)`.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Text.RegularExpressions;

public static partial class Patterns
{
    [GeneratedRegex(@"^(?<maj>\d+)\.(?<min>\d+)\.(?<patch>\d+)(?:-(?<pre>[0-9A-Za-z.-]+))?$",
        RegexOptions.CultureInvariant | RegexOptions.ExplicitCapture, matchTimeoutMilliseconds: 250)]
    public static partial Regex SemVer { get; }      // partial property: C# 13 / .NET 9+

    [GeneratedRegex(@"\b[A-Z0-9]{5}(?:-[A-Z0-9]{5}){4}\b", RegexOptions.CultureInvariant)]
    public static partial Regex LicenceKey();        // partial method form works on .NET 7+
}

if (Patterns.SemVer.Match(tag) is { Success: true } m)
    Console.WriteLine($"{m.Groups["maj"].Value}.{m.Groups["min"].Value}");
```
- The generator emits readable C# you can step through; hover the property in Visual Studio to see it.
- Always set a timeout for patterns run on user or remote input (catastrophic backtracking). More: [[Regex and Text Processing Cheat Sheet]].

### Allocation-free regex matching
Use when scanning big text and you only need positions or counts.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Text.RegularExpressions;

int count = Patterns.LicenceKey().Count(logText);               // .NET 7+, no Match objects
foreach (ValueMatch vm in Patterns.LicenceKey().EnumerateMatches(logText))
{
    ReadOnlySpan<char> hit = logText.AsSpan(vm.Index, vm.Length);
    // redact, count, etc.
}
string redacted = Patterns.LicenceKey().Replace(logText, "[licence]");
```
- `ValueMatch` has no groups. Use `Match` when you need captures.

## Globalisation

### Culture-safe parsing and storing
Use when reading or writing numbers and dates in files, registry, command lines or network data.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Globalization;

var inv = CultureInfo.InvariantCulture;
bool ok = double.TryParse("1.25", NumberStyles.Float, inv, out double gamma);
string saved = gamma.ToString("R", inv);                         // round-trip, always "."
int hz = int.Parse("144", NumberStyles.Integer, inv);
decimal price = decimal.Parse("4.99", NumberStyles.Number, inv);
```
- A German or French PC parses `"1.25"` as 125 or fails with the current culture. Every file-format parse needs `InvariantCulture`.
- The CA1305 analyser warns when you forget an `IFormatProvider`; turn it on as an error.

### Show numbers and dates to the user
Use when formatting for display, which should follow the user's Windows settings.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Globalization;

CultureInfo ui = CultureInfo.CurrentCulture;                     // e.g. en-GB, en-US or de-DE
string when = DateTimeOffset.Now.ToString("g", ui);             // 28/11/2026 14:03
string money = 4.99m.ToString("C", CultureInfo.GetCultureInfo("en-GB"));   // £4.99, fixed currency
string pct = 0.8.ToString("P0", ui);                            // 80%
string size = $"{bytes / 1024.0 / 1024.0:N1} MB";              // interpolation uses CurrentCulture
```
- Show prices with an explicit culture for the currency; don't let a US PC show your GBP price as `$4.99`.
- WPF bindings default to en-US formatting unless you set `FrameworkElement.LanguageProperty`. See [[Cookbook - WPF and WinUI UI Recipes]] and [[Localisation for Desktop Apps]].

## Testable seams

### Small file-system seam
Use when logic reads or writes files and you want fast unit tests without touching disk.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public interface IFileStore
{
    bool Exists(string path);
    Task<string> ReadAllTextAsync(string path, CancellationToken ct);
    Task WriteAtomicAsync(string path, string contents, CancellationToken ct);
}

public sealed class DiskFileStore : IFileStore
{
    public bool Exists(string path) => File.Exists(path);
    public Task<string> ReadAllTextAsync(string path, CancellationToken ct) => File.ReadAllTextAsync(path, ct);
    public Task WriteAtomicAsync(string path, string contents, CancellationToken ct) =>
        AtomicFile.WriteAsync(path, System.Text.Encoding.UTF8.GetBytes(contents), ct);
}

public sealed class InMemoryFileStore : IFileStore
{
    public Dictionary<string, string> Files { get; } = new(StringComparer.OrdinalIgnoreCase);
    public bool Exists(string path) => Files.ContainsKey(path);
    public Task<string> ReadAllTextAsync(string path, CancellationToken ct) =>
        Files.TryGetValue(path, out var s) ? Task.FromResult(s) : Task.FromException<string>(new FileNotFoundException(path));
    public Task WriteAtomicAsync(string path, string contents, CancellationToken ct) { Files[path] = contents; return Task.CompletedTask; }
}
```
- Keep the interface tiny and shaped like your app's needs, not like `System.IO`. The `TestableIO.System.IO.Abstractions` package gives a full mirror if you'd rather.
- Still have a few integration tests against a real temp folder ([[#Temporary folder that cleans up]]); in-memory fakes don't show locking or path bugs.

### Fake HttpMessageHandler
Use when unit-testing code that takes an `HttpClient`.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Net;
using System.Text;

public sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
{
    public List<HttpRequestMessage> Requests { get; } = [];
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        Requests.Add(request);
        return Task.FromResult(respond(request));
    }
}

// In a test
var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
{
    Content = new StringContent("""{"version":"1.5.0","downloadUrl":"https://x/y.msix","sha256":"ab"}""", Encoding.UTF8, "application/json")
});
var client = new UpdateClient(new HttpClient(handler) { BaseAddress = new Uri("https://api.test/") });
ReleaseInfo? r = await client.GetLatestAsync(CancellationToken.None);
```
- The JSON property names must match your context's naming policy (camelCase here).
- To test the resilience pipeline itself, register the stub with `AddHttpClient<T>().ConfigurePrimaryHttpMessageHandler(() => handler)`.

### FakeTimeProvider in tests
Use when testing trials, timeouts, debouncing or polling loops without waiting.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using Microsoft.Extensions.Time.Testing;   // package: Microsoft.Extensions.TimeProvider.Testing
using Xunit;

public class TrialServiceTests
{
    [Fact]
    public async Task Trial_runs_out_after_14_days()
    {
        var time = new FakeTimeProvider(new DateTimeOffset(2026, 11, 1, 9, 0, 0, TimeSpan.Zero));
        var store = new InMemorySettingsStore { TrialStart = time.GetUtcNow() };
        var sut = new TrialService(time, store);

        time.Advance(TimeSpan.FromDays(13));
        Assert.Equal(1, await sut.DaysLeftAsync(CancellationToken.None));

        time.Advance(TimeSpan.FromDays(2));
        Assert.Equal(0, await sut.DaysLeftAsync(CancellationToken.None));
    }
}
```
- `Advance` fires due timers and `Task.Delay`s created with that provider, synchronously. Code that uses `DateTime.UtcNow` or `Task.Delay` without the provider ignores it.
- More patterns: [[Test Doubles Mocking and OS Seams]], [[Testing MVVM View Models]].

## More recipes (added 2026-11-28, not build-checked)

These five were added after the build check below. They follow the same style but have **not** been compiled or run.

### Encrypt and decrypt with AES-GCM
Use when an encrypted notes store or settings file must keep secrets that only your app (with the user's key) can read, and tampering must be detected.

Not run — check before use.
```csharp
using System.Security.Cryptography;

public static class AesGcmBox
{
    private const byte FormatVersion = 1;
    private const int NonceSize = 12;   // AesGcm.NonceByteSizes.MaxSize
    private const int TagSize = 16;     // AesGcm.TagByteSizes.MaxSize

    // Layout: [1 version][12 nonce][16 tag][ciphertext]
    public static byte[] Seal(ReadOnlySpan<byte> key, ReadOnlySpan<byte> plaintext, ReadOnlySpan<byte> associatedData)
    {
        if (key.Length != 32) throw new ArgumentException("Key must be 32 bytes (AES-256).", nameof(key));
        byte[] output = new byte[1 + NonceSize + TagSize + plaintext.Length];
        output[0] = FormatVersion;
        Span<byte> nonce = output.AsSpan(1, NonceSize);
        Span<byte> tag = output.AsSpan(1 + NonceSize, TagSize);
        Span<byte> cipher = output.AsSpan(1 + NonceSize + TagSize);

        RandomNumberGenerator.Fill(nonce);              // never reuse a nonce with the same key
        using var aes = new AesGcm(key, TagSize);
        aes.Encrypt(nonce, plaintext, cipher, tag, associatedData);
        return output;
    }

    public static byte[] Open(ReadOnlySpan<byte> key, ReadOnlySpan<byte> sealedData, ReadOnlySpan<byte> associatedData)
    {
        if (sealedData.Length < 1 + NonceSize + TagSize || sealedData[0] != FormatVersion)
            throw new CryptographicException("Unknown or truncated format.");

        ReadOnlySpan<byte> nonce = sealedData.Slice(1, NonceSize);
        ReadOnlySpan<byte> tag = sealedData.Slice(1 + NonceSize, TagSize);
        ReadOnlySpan<byte> cipher = sealedData.Slice(1 + NonceSize + TagSize);
        byte[] plain = new byte[cipher.Length];

        using var aes = new AesGcm(key, TagSize);
        aes.Decrypt(nonce, cipher, tag, plain, associatedData); // AuthenticationTagMismatchException if tampered
        return plain;
    }
}
```
- Pass the entry ID or store ID as `associatedData` so a ciphertext can't be swapped between records.
- Random 96-bit nonces are safe for roughly 2^32 messages per key; rotate the key long before that.
- Derive the key with [[#Password-derived key with PBKDF2]] (or Argon2id via a vetted package, see [[Crypto Libraries - Don't Roll Your Own]]) and clear it with `CryptographicOperations.ZeroMemory` when the app locks.
- The `AesGcm(key, tagSizeInBytes)` constructor is .NET 8+; the older one-argument constructor is obsolete (SYSLIB0053).

### Rate limit calls with System.Threading.RateLimiting
Use when your app calls an API with a published limit (e.g. 5 requests/second) or you want to stop a hotkey from spamming a slow driver call.

Not run — check before use.
```csharp
using System.Threading.RateLimiting;

public sealed class ApiThrottle : IAsyncDisposable
{
    private readonly TokenBucketRateLimiter _limiter = new(new TokenBucketRateLimiterOptions
    {
        TokenLimit = 10,                              // burst size
        TokensPerPeriod = 5,                          // sustained rate...
        ReplenishmentPeriod = TimeSpan.FromSeconds(1),// ...per second
        QueueLimit = 20,
        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
        AutoReplenishment = true,
    });

    public async Task<T> RunAsync<T>(Func<CancellationToken, Task<T>> call, CancellationToken ct)
    {
        using RateLimitLease lease = await _limiter.AcquireAsync(permitCount: 1, ct);
        if (!lease.IsAcquired)
        {
            lease.TryGetMetadata(MetadataName.RetryAfter, out TimeSpan retryAfter);
            throw new InvalidOperationException($"Rate limited locally; retry after {retryAfter}.");
        }
        return await call(ct);
    }

    public ValueTask DisposeAsync() => _limiter.DisposeAsync();
}
```
- Other limiters in the same namespace: `FixedWindowRateLimiter`, `SlidingWindowRateLimiter`, `ConcurrencyLimiter` (max N at once), and `PartitionedRateLimiter.Create` for per-user or per-key limits.
- `System.Threading.RateLimiting` ships in the .NET 7+ shared framework; for ASP.NET Core endpoints use `AddRateLimiter` + `RequireRateLimiting` instead (see [[Template - ASP.NET Core API]]).
- `QueueLimit = 0` makes it fail fast instead of waiting.

### Validate options at start-up
Use when a hosted app (licence server, worker, tray app with a generic host) reads settings from `appsettings.json` and should refuse to start with bad config instead of failing an hour later.

Not run — check before use.
```csharp
using System.ComponentModel.DataAnnotations;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

public sealed class UpdateOptions
{
    public const string Section = "Updates";

    [Required, Url] public string FeedUrl { get; set; } = "";
    [Range(1, 168)] public int CheckEveryHours { get; set; } = 24;
}

// Source-generated validator (.NET 8+): no reflection, AOT-safe.
[OptionsValidator]
public sealed partial class UpdateOptionsValidator : IValidateOptions<UpdateOptions>;

public static class UpdateOptionsSetup
{
    public static IServiceCollection AddUpdateOptions(this IServiceCollection services)
    {
        services.AddOptions<UpdateOptions>()
            .BindConfiguration(UpdateOptions.Section)
            .Validate(o => o.FeedUrl.StartsWith("https://", StringComparison.Ordinal), "Updates:FeedUrl must use https.")
            .ValidateOnStart();                       // throws OptionsValidationException when the host starts
        services.AddSingleton<IValidateOptions<UpdateOptions>, UpdateOptionsValidator>();
        return services;
    }
}
```
- Packages: `Microsoft.Extensions.Options.ConfigurationExtensions` (for `BindConfiguration`) and `Microsoft.Extensions.Options.DataAnnotations` if you use `.ValidateDataAnnotations()` (reflection-based) instead of the generator.
- Inject `IOptions<T>` for fixed values, `IOptionsMonitor<T>` when the file can change at run time (`reloadOnChange: true`).
- Validation only runs on start if something resolves the host; in a console tool without a host, call `validator.Validate(null, options)` yourself.

### Retry a locked file with a resilience pipeline
Use when antivirus, OneDrive or the game itself briefly holds a file open and a single `IOException` shouldn't fail the save or the read.

Not run — check before use.
```csharp
using Polly;
using Polly.Retry;

public static class FileRetry
{
    public static readonly ResiliencePipeline Pipeline = new ResiliencePipelineBuilder()
        .AddRetry(new RetryStrategyOptions
        {
            // Retry sharing/lock errors only; missing files won't appear by waiting.
            ShouldHandle = new PredicateBuilder().Handle<IOException>(ex =>
                ex is not FileNotFoundException and not DirectoryNotFoundException and not PathTooLongException),
            MaxRetryAttempts = 5,
            Delay = TimeSpan.FromMilliseconds(100),
            BackoffType = DelayBackoffType.Exponential,
            UseJitter = true,
        })
        .AddTimeout(TimeSpan.FromSeconds(5))
        .Build();

    public static ValueTask<string> ReadAllTextAsync(string path, CancellationToken ct) =>
        Pipeline.ExecuteAsync(async token => await File.ReadAllTextAsync(path, token), ct);
}
```
- Package: `Polly.Core` 8.x (already pulled in by `Microsoft.Extensions.Http.Resilience`). Polly 8 replaces the v7 `Policy.Handle<>().WaitAndRetryAsync` API — AI assistants often still write v7 code.
- Sharing violations show as `IOException` with `HResult` `0x80070020` (`ERROR_SHARING_VIOLATION`) or `0x80070021` (`ERROR_LOCK_VIOLATION`); filter on those if you want to be strict.
- Combine with [[#Atomic file write]]: retry the `File.Move`, not the whole write.

### Tail a file another process is writing
Use when reading a game's or driver's log file live (e.g. to detect which game launched) while that process keeps it open.

Not run — check before use.
```csharp
using System.Runtime.CompilerServices;
using System.Text;

public static class LogTail
{
    public static async IAsyncEnumerable<string> FollowAsync(string path, [EnumeratorCancellation] CancellationToken ct)
    {
        await using var fs = new FileStream(path, new FileStreamOptions
        {
            Mode = FileMode.Open,
            Access = FileAccess.Read,
            Share = FileShare.ReadWrite | FileShare.Delete,   // let the writer keep writing, rotating or deleting
            Options = FileOptions.Asynchronous | FileOptions.SequentialScan,
        });
        fs.Seek(0, SeekOrigin.End);                           // only new lines
        using var reader = new StreamReader(fs, Encoding.UTF8, detectEncodingFromByteOrderMarks: true);
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(250));

        while (true)
        {
            string? line;
            while ((line = await reader.ReadLineAsync(ct)) is not null)
                yield return line;

            if (fs.Length < fs.Position)                      // truncated or rotated in place
            {
                fs.Seek(0, SeekOrigin.Begin);
                reader.DiscardBufferedData();
            }

            if (!await timer.WaitForNextTickAsync(ct)) yield break;
        }
    }
}
```
- Without `FileShare.ReadWrite` you get `IOException: The process cannot access the file ... because it is being used by another process`.
- `ReadLineAsync` can return a half-written last line; if lines matter, buffer until the next read confirms a newline.
- For a folder of logs, pair with [[#Watch a folder with debounce]] to notice new files.

## Build check (2026-11-28)

- **How:** every code block was copied verbatim into its own file in a `net10.0` class library (`Nullable` on, `LangVersion` latest, `ImplicitUsings` on, the packages the recipes name at `10.*`, plus xunit 2.9.3) and built with .NET SDK 10.0.404 on Windows 11 x64. Fragments were wrapped in a static class or method, with stand-in types for the app code they assume (`logger`, `ct`, `profiles`, `vendorSdk`, `Activation`, `Release`…). The registration lines in [[#Tune or disable retries]] and [[#Hosted background service with TimeProvider]] use the `using`s from [[#Typed HttpClient with resilience]]. The [[#Project baseline]] block was used verbatim (with `LangVersion 14` and `TreatWarningsAsErrors`) as the `.csproj` of a console app that ran 57 behaviour checks.
- **Result:** 82 of 82 recipes compile (84 blocks, counting the two XML ones), with no warnings in recipe code. 79 were also run and behaved as described (all checks pass after the fixes below). Built only: [[#Per-user app data folder]] (creates a folder in your profile), [[#Enumerate files without crashing on access denied]] (hard-coded `D:\Games`) and [[#Open a URL or file in the default app]] (opens apps).
- **Fixes made:**

| Recipe | Change | Why |
|---|---|---|
| [[#Typed HttpClient with resilience]] | Added `[JsonSourceGenerationOptions(JsonSerializerDefaults.Web)]` to `ApiJson` | Running [[#Fake HttpMessageHandler]] left `ReleaseInfo.Version` empty: source-generated property matching is case-sensitive and the context had no naming policy, so camelCase API JSON didn't bind |
| [[#Tune or disable retries]] | Added `using Microsoft.Extensions.Http.Resilience;` | `DisableForUnsafeHttpMethods()` is an extension in that namespace (CS1061) |
| [[#Cancel on Ctrl+C or app exit]] | `using var cts` → `var cts` | `ProcessExit` fires after `Main` returns, so `cts.Cancel()` hit the disposed source: an unhandled `ObjectDisposedException` on every normal exit (reproduced in a console app) |
| [[#Write an IAsyncEnumerable]] | Added `using System.Net.Http.Json;`; noted `Page<Release>` must be in `ApiJson` | `GetFromJsonAsync` is an extension there (CS1061); `ApiJson.Default.PageRelease` needs the attribute |
| [[#UTF-8 literals and TryFormat]] | `using System.Text;` → `using System.Text.Unicode;` | `Utf8.TryWrite` lives in `System.Text.Unicode` (CS0103) |
| [[#CSharp 14 field keyword and extension members]] | Added `= "Untitled";` after the `Name` accessors | CS9264: a non-nullable `field`-backed property was never initialised, which fails the baseline's `TreatWarningsAsErrors` |
| [[#Allocation-free regex matching]] | Added `using System.Text.RegularExpressions;` | `ValueMatch` (CS0246) when the recipe sits in its own file, as the baseline says recipes list their usings |

- **Confirmed by running:** atomic save leaves no temp file; settings fall back to `.bak` when the main file is corrupt; strict JSON rejects unknown, null and missing members but accepts comments and trailing commas; the polymorphic output matches the comment exactly; the debounced watcher turned 5 writes into 1 callback; zip extraction blocks `../`; process capture reads stdout and stderr and kills on timeout; the FakeTimeProvider test passes; the hosted poller sampled once per fake 2 s tick.
- **Renamed after the check (2026-11-30):** the example identifiers in nine recipes ([[#Source-generated JSON context]], [[#Polymorphic JSON]], [[#Versioned settings migration]], [[#Build strings efficiently]], [[#Chunk, DistinctBy, MaxBy]], [[#Group into a dictionary or lookup]], [[#Records with validation]], [[#Pattern matching essentials]], [[#Collection expressions]]) were renamed from an earlier example domain (for example `GameProfile` → `AppProfile`, a level property → `Volume`). Logic is unchanged, but those blocks have not been re-compiled or re-run since; their labels say so.
- **Still unverified:** the three built-only recipes; resilience behaviour against a real server (retries, circuit breaker, `Retry-After`); any real network call; DPAPI across users or machines; timings and allocation claims (nothing was benchmarked).

## Worked example

**Goal:** an example desktop audio-switcher utility keeps per-app volume profiles in `%LOCALAPPDATA%\TrayApp\profiles.json`, checks a JSON update feed once a day, and must never corrupt the profile file — even if Windows shuts down mid-save. This is how the recipes combine.

1. **Paths.** Use [[#Per-user app data folder]] to get `...\TrayApp\`, then [[#Build paths safely]] for `profiles.json`. Never write next to the `.exe` (Program Files is read-only for standard users).
2. **Model and JSON.** Records for the data ([[#Records with validation]]), one `JsonSerializerContext` for every type that touches disk or the network ([[#Source-generated JSON context]]).
3. **Load and save.** [[#Settings load and save atomically]] with [[#Versioned settings migration]] (v1 stored volume as 0–100, v2 stores 0.0–1.0). If OneDrive or antivirus holds the file, wrap the read with [[#Retry a locked file with a resilience pipeline]].
4. **Update check.** A typed client from [[#Typed HttpClient with resilience]], driven by [[#Hosted background service with TimeProvider]] with a 24 h period, throttled with [[#Rate limit calls with System.Threading.RateLimiting]] if users can also click "Check now".
5. **Logging.** [[#Source-generated log messages]] to a rolling file; never log the profile contents verbatim if they include user paths you'd rather redact ([[#Log scopes and redaction]]).
6. **Tests.** [[#Small file-system seam]] for load/save, [[#Fake HttpMessageHandler]] for the feed, [[#FakeTimeProvider in tests]] to advance 24 h instantly.

Glue code for the profile store (Not run — check before use.):
```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

public sealed record AppProfile(string ExeName, double Volume, bool RestoreOnExit);
public sealed record ProfileFile(int Version, List<AppProfile> Profiles);

[JsonSourceGenerationOptions(JsonSerializerDefaults.Web, WriteIndented = true)]
[JsonSerializable(typeof(ProfileFile))]
internal sealed partial class ProfileJson : JsonSerializerContext;

public sealed class ProfileStore(IFileStore files, string path)
{
    public async Task<ProfileFile> LoadAsync(CancellationToken ct)
    {
        if (!files.Exists(path)) return new ProfileFile(2, []);
        string text = await files.ReadAllTextAsync(path, ct);
        var file = JsonSerializer.Deserialize(text, ProfileJson.Default.ProfileFile)
                   ?? throw new InvalidDataException("profiles.json was empty.");
        return file.Version switch
        {
            1 => file with { Version = 2, Profiles = file.Profiles.Select(p => p with { Volume = p.Volume / 100.0 }).ToList() },
            2 => file,
            _ => throw new InvalidDataException($"profiles.json version {file.Version} is newer than this app."),
        };
    }

    public Task SaveAsync(ProfileFile file, CancellationToken ct) =>
        files.WriteAtomicAsync(path, JsonSerializer.Serialize(file, ProfileJson.Default.ProfileFile), ct);
}
```
A unit test then loads a v1 file from `InMemoryFileStore`, checks `Volume == 0.5` for a stored `50`, saves, and checks the saved JSON says `"version": 2`. Throwing on a newer version stops an old build from silently overwriting a newer user's file after a downgrade.

## What great looks like
Added 2026-12-01. Code built from these recipes is ready when:

- [ ] Nullable reference types on, warnings as errors, analyzers at the recommended level; zero warnings.
- [ ] Async all the way with `CancellationToken` passed through; no `async void` outside event handlers.
- [ ] `HttpClient` from `IHttpClientFactory` with timeouts and resilience (retry, circuit breaker) for external calls.
- [ ] JSON via `System.Text.Json` source generation in AOT/trimmed apps; options shared, not recreated per call.
- [ ] File writes atomic; paths built with `Path` APIs; user data in known folders.
- [ ] Time via `TimeProvider` so it can be faked in tests; times stored in UTC.
- [ ] Secrets in user secrets / env / DPAPI, never in `appsettings.json` committed to git.
- [ ] Unit tests for logic with fakes at the seams ([[Test Doubles Mocking and OS Seams]]).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `new HttpClient()` per request | Socket exhaustion | `IHttpClientFactory` or one shared instance |
| `DateTime.Now` in logic | Time-zone bugs, untestable | `TimeProvider.GetUtcNow()` |
| `Newtonsoft.Json` by default in new code | Extra dependency, slower, not AOT-friendly | `System.Text.Json` (Newtonsoft only for features STJ lacks) |
| `catch (Exception) { }` | Hidden failures | Catch specific exceptions; log and rethrow with `throw;` |
| `.Result` / `.Wait()` | Deadlocks in UI apps | `await` |
| `Thread.Sleep` in async code | Blocks threads | `await Task.Delay(..., ct)` |
| Old patterns (`WebClient`, `BinaryFormatter`) | Obsolete or dangerous | `HttpClient`, typed serializers |
| `string +` in loops | Allocations | `StringBuilder` or interpolated string handlers |

## Pitfalls

| Mistake | Fix |
|---|---|
| Saving settings with `File.WriteAllText` directly | Temp file in the same folder + `File.Move(..., overwrite: true)` |
| `JsonSerializer.Serialize(obj)` with no context | Pass `AppJson.Default.T`; turn off reflection to catch misses |
| New `HttpClient` per call, or stacked resilience handlers | `IHttpClientFactory` with one `AddStandardResilienceHandler` |
| Download times out at 30 s | Separate named client with a longer total timeout |
| `async void` methods outside UI event handlers | Return `Task`; use a logged `Forget()` for fire-and-forget |
| Reading only stdout of a child process | Read stdout and stderr concurrently, then `WaitForExitAsync` |
| `double.Parse(text)` on file data | `InvariantCulture` for storage, `CurrentCulture` for display |
| `StartsWith("x")` without a comparison | Always pass `StringComparison.Ordinal` or `OrdinalIgnoreCase` |
| `System.Random` for tokens or passwords | `RandomNumberGenerator.GetString/GetBytes` |
| `DateTime.Now` in logic | Inject `TimeProvider`; store UTC |
| Unbounded `Channel` or `Task.Run` per event | Bounded channel with a chosen `FullMode` |
| Caching a failed `Lazy<Task<T>>` | Reset the lazy on failure |
| Reusing an AES-GCM nonce with the same key | Fresh `RandomNumberGenerator.Fill(nonce)` per encryption ([[#Encrypt and decrypt with AES-GCM]]) |
| Writing Polly v7 syntax (`Policy.Handle<>()`) in a v8 project | `ResiliencePipelineBuilder` ([[#Retry a locked file with a resilience pipeline]]) |
| Opening a live log with default `FileShare` | `FileShare.ReadWrite \| FileShare.Delete` ([[#Tail a file another process is writing]]) |

## FAQ

**Which recipes are safe to paste without checking?** The 82 with a "Compiled with .NET SDK 10.0.404" or "Compiled and run with .NET SDK 10.0.404" line compiled, and 79 ran. Nine of them had example names changed afterwards (their label says "only names changed since"), so re-run those before relying on them. The five under [[#More recipes (added 2026-11-28, not build-checked)]] did not — build them and add a test first.

**Do I need Newtonsoft.Json?** No for new code. `System.Text.Json` with a source-generated context covers settings, APIs and polymorphism; keep Newtonsoft only for an existing format that depends on its quirks (e.g. `$type` with `TypeNameHandling`, which you shouldn't use for untrusted data anyway).

**Why does my source-generated JSON leave properties empty?** Property matching is case-sensitive unless the context has `JsonSerializerDefaults.Web` or a naming policy — the exact bug fixed in the build check. Add `[JsonSourceGenerationOptions(JsonSerializerDefaults.Web)]`.

**`IHttpClientFactory` in a WPF app with no host — worth it?** Yes if you call more than one API or want retries; build a small `ServiceCollection` once at start-up. For a single call, [[#HttpClient without DI]] with one static `HttpClient` and `PooledConnectionLifetime` is fine.

**`Task.Run` or `Channel` for background work?** `Task.Run` for one-off CPU work off the UI thread; a bounded `Channel` when events arrive continuously (foreground-window changes, file events) and you need back-pressure. See [[Concurrency Models - .NET, TypeScript, Python and Luau]].

**PBKDF2 or Argon2id for a passphrase-protected app (an encrypted notes app, a file encryptor)?** Argon2id is the OWASP first choice but needs a third-party package (e.g. Konscious or libsodium bindings); PBKDF2-SHA256 at 600,000 iterations is in-box and acceptable. Whichever you pick, store the algorithm and parameters next to the salt so you can raise them later.

**Is DPAPI enough to protect an encryption key?** It protects against other users and offline disk theft, not against malware running as the same user. Use it to wrap a "remember me" key, never as the only protection of the main encrypted store.

**How do I stop `DateTime.Now` creeping back in?** Inject `TimeProvider` everywhere ([[#Inject TimeProvider]]) and add the banned-API analyser (`Microsoft.CodeAnalysis.BannedApiAnalyzers`) with `DateTime.Now`/`DateTime.UtcNow` in `BannedSymbols.txt`.

**What .NET version do these need?** .NET 10 / C# 14 for the newest ones (`field`, extension members, `LeftJoin`); most work on .NET 8 (LTS until 2026-11-10, now out of support) and .NET 9. Target .NET 10 (LTS, supported to 2028-11) for new apps.

## Unverified / changes fast

- Three recipes were built but not run ([[#Build check (2026-11-28)]]). A build proves names and signatures, not behaviour against real servers, editors, antivirus or other user accounts.
- `Enumerable.RightJoin` (.NET 10) wasn't exercised; `LeftJoin` compiled and ran.
- C# 14 `field` and extension blocks compile on SDK 10.0.404; support in older IDEs and third-party analysers is **unverified**.
- `AllowOutOfOrderMetadataProperties` (mentioned, not in a code block) wasn't compiled.
- Standard resilience defaults (30 s total, 3 retries, 2 s base delay, 10 s attempt) were confirmed 2026-11; Microsoft can change defaults between package versions.
- OWASP's PBKDF2 iteration figure (600,000 for SHA-256) changes over time; re-check yearly.
- CSV library names (Sep, CsvHelper) and their current versions **unverified**.
- The five recipes in [[#More recipes (added 2026-11-28, not build-checked)]] are **unverified** (not compiled). `[OptionsValidator]` partial-class syntax with a `;` body and `PredicateBuilder.Handle<T>(predicate)` should be checked on first build.
- .NET support dates (.NET 8 and 9 end 2026-11-10, .NET 10 LTS to 2028-11) are from Microsoft's lifecycle page as known in 2026-11; re-check at https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core.

## Real-world references

- [[Reference Repos - Windows Desktop Apps]] — open-source .NET desktop apps that use these patterns at scale.
- [[Reference Repos - Security and Password Apps]] — how real password managers store keys, salts and vault formats.
- [[Official Documentation Directory]] — where each Microsoft Learn area lives.
- dotnet/runtime source (the BCL itself) — https://github.com/dotnet/runtime
- Polly v8 docs and migration guide — https://www.pollydocs.org/
- `AesGcm` API reference — https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.aesgcm
- Options pattern and validation — https://learn.microsoft.com/en-us/dotnet/core/extensions/options
- .NET API browser (check any name an AI suggests) — https://learn.microsoft.com/en-us/dotnet/api/

## Sources

- Microsoft Learn, "Build resilient HTTP apps" — https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience — confirmed the package, `AddStandardResilienceHandler`, the five-strategy order and defaults, `DisableForUnsafeHttpMethods`, `RemoveAllResilienceHandlers`, `AddResilienceHandler` (checked 2026-11).
- System.Text.Json source generation — https://learn.microsoft.com/en-us/dotnet/standard/serialization/system-text-json/source-generation — context and `JsonSourceGenerationOptions` (from knowledge, 2026-11).
- `TimeProvider` overview — https://learn.microsoft.com/en-us/dotnet/standard/datetime/timeprovider-overview — `GetUtcNow`, `GetTimestamp`, `FakeTimeProvider` (from knowledge, 2026-11).
- Channels — https://learn.microsoft.com/en-us/dotnet/core/extensions/channels — bounded options and full modes (from knowledge, 2026-11).
- Compile-time logging source generation — https://learn.microsoft.com/en-us/dotnet/core/extensions/logger-message-generator (from knowledge, 2026-11).
- Regex source generators — https://learn.microsoft.com/en-us/dotnet/standard/base-types/regular-expression-source-generators (from knowledge, 2026-11).
- What's new in C# 14 — https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-14 — `field`, extension members (from knowledge, 2026-11).
- OWASP Password Storage Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — PBKDF2 iteration guidance (from knowledge, 2026-11).

## Related

- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — OS-level recipes for the same apps
- [[Cookbook - WPF and WinUI UI Recipes]] — UI recipes on top of this plumbing
- [[Modern CSharp Cheat Sheet]] — the language features these recipes use
- [[Concurrency Models - .NET, TypeScript, Python and Luau]] — when to use tasks, channels, actors or threads
- [[Error Handling Result Types and Resilience]] — Result types and retry design
- [[Configuration and Feature Flags]] — settings design beyond one JSON file
- [[Logging and Telemetry for Desktop Apps]] — file logs, crash reports, telemetry
- [[Unit Testing in .NET]] · [[Test Doubles Mocking and OS Seams]] — testing the seams above
- [[Local Data Storage and Encryption]] · [[Crypto Libraries - Don't Roll Your Own]] — secrets at rest
