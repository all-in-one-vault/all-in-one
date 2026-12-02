---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, csharp]
source: claude-chat
cssclasses: [sec-languages]
type: reference
summary: "C# 14 / .NET 10 LTS language and SDK cheat sheet for Windows apps: features with examples, C# 15 (STS) preview, project setup, packages, compiler errors and fixes, async rules, testing and publishing."
use-when: ["writing or reviewing C# for a WPF, WinUI or console app", "setting up a new .NET 10 solution", "fixing a C# compiler error or nullable warning", "choosing test, logging and MVVM packages", "deciding how to publish (framework-dependent, self-contained, single-file, native AOT)"]
stack: [csharp, dotnet, wpf, winui, msbuild]
level: intermediate
verified: 2026-11-28
---

# Modern CSharp Cheat Sheet

> [!summary] TL;DR
> - Target **`net10.0-windows` (LTS)** with `Nullable` on and warnings as errors. C# 14 comes with it automatically; never set `<LangVersion>latest</LangVersion>` in a shipping app.
> - The most useful C# 14 features day to day: the **`field` keyword**, **extension members** (extension properties) and **null-conditional assignment** (`a?.B = x`).
> - **.NET 11 / C# 15 shipped on 2026-11-10 as STS** (union types, closed hierarchies). Try it on side projects; keep paid apps on .NET 10 LTS. .NET 8 and 9 are now out of support.
> - Async: `async void` only for event handlers, never `.Result` on the UI thread, pass `CancellationToken` everywhere.
> - File-based apps (`dotnet run tool.cs`) and `dnx <tool>` replace many small scripts.

## Use this note when

- You are writing C# and need the syntax or idiom quickly.
- A build fails with a `CS`, `NETSDK`, `NU` or `IL` error code.
- You are setting up a solution, test project or publish profile.

This note covers the **language and SDK** only. Read instead: [[Windows Desktop Stack Picks]] for the UI framework, [[MVVM and Dependency Injection]] for app structure, [[Concurrency Models - .NET, TypeScript, Python and Luau]] for threading in depth, [[Unit Testing in .NET]] for test strategy, [[Static Analysis and Nullable Reference Types]] for analyzers, [[Native Interop - P-Invoke, C++ and Native AOT]] for Win32 calls.

## Versions in one place

| Item | State on 2026-11-27 |
|---|---|
| **.NET 10** | LTS, ships **C# 14**. Use with Visual Studio 2026 or the .NET 10 SDK |
| **.NET 11** | **GA 2026-11-10**, STS (24 months, to about 2028-11), ships **C# 15**, F# 11, ASP.NET Core 11, EF Core 11 |
| .NET 8, .NET 9 | **End of support 2026-11-10**. Upgrade to .NET 10 |
| Default language version | Each target framework has one (net10.0 means C# 14, net11.0 means C# 15). Don't set `<LangVersion>` to `latest` or `preview` in a shipping app |

## Project file baseline (WPF example)

Not run — check before use.

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows</TargetFramework>
    <UseWPF>true</UseWPF>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <AnalysisLevel>latest-recommended</AnalysisLevel>
  </PropertyGroup>
</Project>
```

Put shared settings in `Directory.Build.props`, and pin package versions centrally in `Directory.Packages.props`. See [[Package Managers and Build Tools]].

## Setting up a solution (commands)

Not run — check before use.

```powershell
dotnet new globaljson --sdk-version 10.0.100 --roll-forward latestFeature   # pin the SDK (use your installed version)
dotnet new sln -n AudioSwitcher                     # .NET 10 can also create .slnx (XML solution format)
dotnet new wpf      -n AudioSwitcher      -o src/AudioSwitcher
dotnet new classlib -n AudioSwitcher.Core -o src/AudioSwitcher.Core
dotnet new xunit    -n AudioSwitcher.Core.Tests -o tests/AudioSwitcher.Core.Tests   # or mstest / tunit templates
dotnet sln add src/AudioSwitcher src/AudioSwitcher.Core tests/AudioSwitcher.Core.Tests
dotnet reference add src/AudioSwitcher.Core --project src/AudioSwitcher          # noun-first form (.NET 10)
dotnet package add CommunityToolkit.Mvvm --project src/AudioSwitcher
dotnet new editorconfig                          # starter .editorconfig
dotnet new gitignore
dotnet build -c Release ; dotnet test
```

## C# 14 features (verified on Microsoft Learn)

| Feature | What it gives you | Example |
|---|---|---|
| **Extension members** | Extension *properties*, static extension members and operators, all inside `extension(...)` blocks | see below |
| **`field` keyword** | Write property accessor logic without declaring a backing field yourself | `set => field = value?.Trim() ?? "";` |
| **Null-conditional assignment** | `?.` and `?[]` can be on the left of `=` and of compound assignments. The right side only runs if the target isn't null. `++`/`--` aren't allowed | `settings?.LastOpened = DateTime.Now;` |
| **`nameof` with unbound generics** | `nameof(List<>)` evaluates to `"List"` | logging and diagnostics |
| **Implicit span conversions** | More implicit conversions between `T[]`, `Span<T>` and `ReadOnlySpan<T>`. Spans work as extension receivers and with type inference | pass arrays straight to span APIs |
| **Modifiers on simple lambda parameters** | `ref`, `in`, `out`, `scoped`, `ref readonly` without writing the types (`params` still needs explicit types) | `(text, out result) => int.TryParse(text, out result)` |
| **Partial constructors and events** | One defining and one implementing declaration. Useful with source generators | generator-friendly classes |
| **User-defined compound assignment** | Overload `+=` and the other compound operators directly | value types in hot paths |
| **File-based app directives** | `#:` directives for `dotnet run app.cs` | see the SDK section |

### Extension block

Not run — check before use.

```csharp
public static class StringExtensions
{
    extension(string s)                       // instance-style members
    {
        public bool IsBlank => string.IsNullOrWhiteSpace(s);
        public string Truncate(int max) => s.Length <= max ? s : s[..max] + "…";
    }

    extension(string)                         // static-style members on string
    {
        public static string NewId() => Guid.NewGuid().ToString("N");
    }
}

// usage
if (title.IsBlank) title = string.NewId();
```

### `field` for INotifyPropertyChanged without boilerplate

Not run — check before use.

```csharp
public string DisplayName
{
    get;
    set
    {
        if (field == value) return;
        field = value;
        OnPropertyChanged();
    }
}
```

If the type already has a member called `field`, use `@field` or `this.field` for the member, or rename it.

## C# 15 on .NET 11 (STS, GA 2026-11-10)

| Feature | What it is | Status of detail here |
|---|---|---|
| **Union types** | A value that is exactly one of several case types, declared with the `union` keyword. The compiler checks `switch` expressions over a union for exhaustiveness. `System.Text.Json` in .NET 11 can serialize them | Confirmed by devblogs/InfoQ. Exact syntax below is **unverified** |
| **Closed hierarchies** | A base class whose derived types are all known to the compiler, so switches over it can be exhaustive | Confirmed as a feature; syntax **unverified** |
| Extension indexers | `this[...]` inside `extension(...)` blocks | Confirmed |
| Collection expression arguments | Pass constructor arguments (capacity, comparer) to a collection expression | Confirmed; syntax **unverified** |
| Labelled `break` / `continue` | Exit an outer loop directly | Confirmed |
| Updated unsafe model | First preview | Preview only |

Union sketch (check the C# 15 what's-new page before using; syntax is from the preview posts):

Not run — check before use.

```csharp
public record Ok(string Value);
public record NotFound(string Key);
public record Failed(Exception Error);

public union LookupResult(Ok, NotFound, Failed);      // syntax unverified

string Describe(LookupResult r) => r switch
{
    Ok ok        => ok.Value,
    NotFound nf  => $"missing {nf.Key}",
    Failed f     => f.Error.Message,
};                                                    // no discard arm needed: exhaustive
```

Until you move to .NET 11, model the same thing with a `sealed` record hierarchy plus a `_ => throw new UnreachableException()` arm, or a small `Result<T>` type (see [[Error Handling Result Types and Resilience]]).

## Syntax and idiom cheat sheet (C# 9 to 13)

These came in C# 9 to 13. They are listed from general knowledge, not re-checked for this note.

| Feature | Snippet |
|---|---|
| File-scoped namespace | `namespace MyApp.Core;` |
| Global usings | `global using System.Text.Json;` (in one `GlobalUsings.cs`) |
| Records (immutable DTOs) | `public record Habit(string Name, int Streak);` and `with` expressions: `h with { Streak = 60 }` |
| Record structs | `public readonly record struct Hz(int Value);` |
| `required` + `init` | `public required string Path { get; init; }` |
| Primary constructors | `public sealed class Scanner(ILogger<Scanner> log) { … }` |
| Collection expressions | `int[] ids = [1, 2, 3]; List<string> all = [..a, ..b];` |
| Raw string literals | `var json = """{ "a": 1 }""";` |
| Interpolated raw strings | `var s = $$"""{ "name": "{{name}}" }""";` |
| UTF-8 literals | `ReadOnlySpan<byte> hdr = "RIFF"u8;` |
| Pattern matching | `if (obj is Habit { Streak: > 50 } h) …` |
| Relational / logical patterns | `level is >= 0 and <= 100` · `c is not null` |
| Switch expressions | `var label = state switch { State.On => "On", State.Off => "Off", _ => "?" };` |
| Tuple patterns | `(a, b) switch { (true, _) => 1, (_, true) => 2, _ => 0 }` |
| List patterns | `if (args is ["--profile", var name, ..]) …` |
| `params` collections | `void Log(params ReadOnlySpan<string> parts)` |
| `System.Threading.Lock` | `private readonly Lock _gate = new(); lock (_gate) { … }` |
| Target-typed `new` | `Dictionary<string, int> map = new();` |
| Static lambdas | `list.Select(static x => x * 2)` (no captures, no closure allocation) |
| Default interface methods | `interface ILog { void Info(string m) => Write("INFO " + m); }` |
| Static abstract interface members | Generic math: `T Sum<T>(T[] xs) where T : INumber<T>` |
| `ArgumentNullException.ThrowIfNull` | `ArgumentNullException.ThrowIfNull(path);` · `ArgumentOutOfRangeException.ThrowIfNegative(n);` |
| Index / range | `s[^1]` last char · `arr[1..^1]` middle |
| Null-coalescing assignment | `_cache ??= Load();` |
| `using` declaration | `using var file = File.OpenRead(p);` (disposed at end of scope) |
| Local functions | `static int Square(int x) => x * x;` inside a method |
| Generic attributes | `[TypeConverter<MyConverter>]` |
| `nameof` in attributes | `[NotNullIfNotNull(nameof(input))]` |

### Everyday BCL idioms

| Need | Use |
|---|---|
| Parse without allocations | `int.TryParse(span, out var n)`, `ReadOnlySpan<char>.Split(...)` |
| Join paths | `Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MyApp")` |
| JSON | `JsonSerializer.Serialize(obj, AppJson.Default.Profile)` with a source-generated context |
| Time in tests | Inject `TimeProvider` (`TimeProvider.System` in prod, `FakeTimeProvider` in tests) |
| Retry / backoff | `Microsoft.Extensions.Resilience` (Polly v8 underneath) |
| Fire-every-N-seconds | `PeriodicTimer` |
| Background work in a host | `BackgroundService` |
| Pool buffers | `ArrayPool<byte>.Shared.Rent(n)` and return in `finally` |
| Frozen lookups | `FrozenDictionary` via `.ToFrozenDictionary()` for read-mostly maps |
| Random secrets | `RandomNumberGenerator.GetBytes(32)`, `RandomNumberGenerator.GetString(...)`, never `Random` |
| Constant-time compare | `CryptographicOperations.FixedTimeEquals(a, b)` |

## Async rules for desktop apps

| Rule | Why |
|---|---|
| `async void` only for event handlers | Exceptions from `async void` crash the process |
| Never call `.Result` or `.Wait()` on the UI thread | Classic deadlock |
| Pass a `CancellationToken` through every long operation | Lets close/cancel buttons work |
| Library code: `ConfigureAwait(false)`. UI code: leave it out | UI code must resume on the dispatcher |
| `await using` for `IAsyncDisposable` (files, DB connections) | Cleanup happens deterministically |
| Background loops: `PeriodicTimer` | `while (await timer.WaitForNextTickAsync(ct)) { … }` with no re-entrancy |
| `Task.Run` only for CPU-bound work, not around async I/O | Avoids wasting thread-pool threads |
| `ValueTask` only when profiling shows `Task` allocations matter | `ValueTask` must be awaited exactly once |
| `IAsyncEnumerable<T>` + `await foreach` for streams | Results arrive as they are produced |
| `Task.WhenAll` for independent work, `Parallel.ForEachAsync` for bounded parallelism | Don't start 1,000 tasks unthrottled |

Not run — check before use.

```csharp
private readonly CancellationTokenSource _cts = new();

private async void ScanButton_Click(object sender, RoutedEventArgs e)
{
    try
    {
        ScanButton.IsEnabled = false;
        var result = await _scanner.ScanAsync(_cts.Token);   // stays on UI thread after await
        StatusText.Text = $"Found {result.Count} audio devices";
    }
    catch (OperationCanceledException) { }
    catch (Exception ex) { _log.LogError(ex, "Scan failed"); ShowError(ex); }
    finally { ScanButton.IsEnabled = true; }
}
```

A background loop that won't overlap itself:

Not run — check before use.

```csharp
public sealed class ForegroundWatcher(ILogger<ForegroundWatcher> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(2));
        while (await timer.WaitForNextTickAsync(ct))
        {
            try { await CheckForegroundAppAsync(ct); }
            catch (Exception ex) when (ex is not OperationCanceledException)
            { log.LogWarning(ex, "Foreground check failed"); }
        }
    }
}
```

Prefer an event hook (`SetWinEventHook`) over polling for a tray app that reacts to the focused window (for example an audio switcher that changes device per app), see [[Profiling CPU and Memory]] and [[Tray Startup Single Instance and Hotkeys]].

## .NET 10 SDK features worth knowing (verified)

| Feature | Command / syntax |
|---|---|
| **File-based apps**: run one `.cs` file with no project | `dotnet run hello.cs` |
| Publish a file-based app to a native executable (they **target native AOT by default**) | `dotnet publish hello.cs`. Opt out with `#:property PublishAot=false` |
| Reference a project from a script | `#:project ../ClassLib/ClassLib.csproj` |
| Shebang scripts (mostly useful on Linux/macOS/WSL) | `#!/usr/bin/env dotnet` as the first line |
| **Run a .NET tool once without installing it** | `dotnet tool exec <tool>` or `dnx <tool>`, for example `dnx dotnet-counters monitor -p 1234` |
| Noun-first CLI aliases | `dotnet package add Serilog`, `dotnet package list`, `dotnet reference add ../Core` |
| Shell tab completion | `dotnet completions script pwsh \| Out-String \| Invoke-Expression` in `$PROFILE` |
| Machine-readable CLI description | `dotnet build --cli-schema` |
| Microsoft.Testing.Platform in `dotnet test` | `global.json`: `{ "test": { "runner": "Microsoft.Testing.Platform" } }` |
| Unused framework-provided packages are pruned automatically | Fewer NuGet Audit false positives. Turn off with `RestoreEnablePackagePruning=false` |
| Console apps can build container images without the extra property | `dotnet publish /t:PublishContainer` |

Heise reports that .NET 11 previews extended file-based apps further (details **unverified**).

A file-based script for quick automation:

Not run — check before use.

```csharp
#:package Spectre.Console@*
using Spectre.Console;
// #:package Name@Version is the directive form as remembered (unverified). Pin a real version instead of * for anything you keep.

var dir = args.Length > 0 ? args[0] : ".";
var big = Directory.EnumerateFiles(dir, "*", SearchOption.AllDirectories)
                   .Select(f => new FileInfo(f))
                   .OrderByDescending(f => f.Length).Take(10);
foreach (var f in big) AnsiConsole.MarkupLine($"[yellow]{f.Length / 1024,8} KB[/] {f.FullName}");
```

## Recommended packages (versions not pinned here; let `dotnet package add` pick)

| Job | Package | Notes |
|---|---|---|
| MVVM | `CommunityToolkit.Mvvm` | `[ObservableProperty]`, `[RelayCommand]` source generators. See [[MVVM and Dependency Injection]] |
| DI, config, logging, hosting | `Microsoft.Extensions.Hosting` (pulls in DI, Configuration, Logging, Options) | Generic Host works in WPF too |
| Structured logging sink | `Serilog.Extensions.Hosting` + `Serilog.Sinks.File` | Rolling files in `%LOCALAPPDATA%\MyApp\logs` |
| Resilience | `Microsoft.Extensions.Http.Resilience` / `Microsoft.Extensions.Resilience` | Retries, timeouts, circuit breakers |
| Tests | **xUnit v3**, **MSTest**, or **TUnit** | All run on Microsoft.Testing.Platform; TUnit is source-generated and AOT-friendly |
| Assertions | `Shouldly`, or `AwesomeAssertions` (community fork) | **FluentAssertions v8+ needs a paid commercial licence** (Xceed, since January 2025) for commercial use; v7 stays Apache-2.0 |
| Snapshot tests | `Verify` (`Verify.Xunit`, etc.) | See [[Snapshot Testing with Verify]] |
| Mocks | `NSubstitute` | Moq had a 2023 telemetry controversy (SponsorLink), so many people switched |
| Benchmarks | `BenchmarkDotNet` | See [[Benchmarks and Performance Tests]] |
| CLI parsing | `System.CommandLine` or `Spectre.Console.Cli` | |
| Win32 bindings | `Microsoft.Windows.CsWin32` | See [[Native Interop - P-Invoke, C++ and Native AOT]] |
| SQLite | `Microsoft.Data.Sqlite` (+ Dapper or EF Core) | See [[Local Data Storage and Encryption]] |
| Tray icon (WPF) | `H.NotifyIcon.Wpf` | See [[Tray Startup Single Instance and Hotkeys]] |
| Fluent UI for WPF | `WPF-UI` (lepoco) | See [[Modern Windows Look and Fluent Design]] |

Check each licence before adding (see [[Open Source, Closed Source and Licences]]).

## Testing setup (xUnit v3 example)

Not run — check before use.

```csharp
public class ProfileParserTests
{
    [Theory]
    [InlineData("volume=65;app=spotify.exe", 65)]
    [InlineData("volume=0;app=x.exe", 0)]
    public void Parses_volume(string line, int expected)
    {
        var p = ProfileParser.Parse(line);
        Assert.Equal(expected, p.Volume);
    }

    [Fact]
    public async Task Scan_honours_cancellation()
    {
        using var cts = new CancellationTokenSource();
        await cts.CancelAsync();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => new Scanner(NullLogger<Scanner>.Instance).ScanAsync(cts.Token));
    }
}
```

`dotnet test --filter "FullyQualifiedName~ProfileParser"` runs a subset. Coverage: `dotnet test --collect:"XPlat Code Coverage"` (Coverlet) or the Microsoft code coverage extension on MTP (flag names **unverified**, check the docs). More in [[Unit Testing in .NET]] and [[Testing MVVM View Models]].

## Common compiler and build errors

| Code | Message (short) | Usual fix |
|---|---|---|
| **CS8618** | Non-nullable property must contain a non-null value when exiting constructor | Initialise it, mark it `required`, make it nullable (`string?`), or set it in the constructor |
| **CS8602** | Dereference of a possibly null reference | Check for null (`if (x is null) return;`), use `?.`, or fix the source of the null. Don't spray `!` |
| CS8600 / CS8604 | Converting null to non-nullable / possible null argument | Same as above; annotate APIs with `[NotNullWhen(true)]` etc. |
| **CS0246** | Type or namespace not found | Missing `using`, missing package or project reference, or wrong target framework (`-windows` for WPF types) |
| **CS1998** | Async method lacks `await` | Remove `async` and return `Task.CompletedTask` / `Task.FromResult(x)`, or add the missing `await` |
| **CS4014** | Call is not awaited | `await` it. If fire-and-forget is intended, `_ = DoAsync();` and handle exceptions inside |
| **CS0029** / CS0266 | Cannot implicitly convert type | Cast explicitly, fix the declared type, or `await` a `Task<T>` you forgot to await |
| **CS0120** | Object reference required for non-static member | Call it on an instance, or make the member `static` |
| CS0103 | Name does not exist in the current context | Typo, scope, or missing `using static` |
| CS1061 | Type has no member X | Wrong type (often a `Task<T>` not awaited), missing extension `using` |
| CS0161 | Not all code paths return a value | Add the missing `return` or `throw` |
| CS0165 | Use of unassigned local variable | Initialise it on every path |
| CS8509 | Switch expression not exhaustive | Add the missing cases or a `_ =>` arm |
| CS0108 / CS0114 | Member hides inherited member | Add `new` or `override` deliberately |
| CS9035 | Required member must be set | Set it in the object initialiser |
| **NETSDK1045** | SDK does not support target framework | Install the right SDK or fix `global.json` |
| NETSDK1100 | Windows targeting on non-Windows OS | Set `EnableWindowsTargeting=true` or build on a Windows runner |
| **NU1605** / NU1608 | Package downgrade / version conflict | Align versions in `Directory.Packages.props` |
| NU1902–NU1904 | Package has a known vulnerability | Update the package (NuGet Audit) |
| **IL2026** / IL2104 | Trimming may break code using reflection | Use source generators, or annotate with `[DynamicallyAccessedMembers]` |
| **IL3050** | `RequiresDynamicCode` under native AOT | Replace the API (e.g. source-generated JSON) |
| CA2007 | Consider calling `ConfigureAwait` | Turn off for app code in `.editorconfig`, keep it for libraries |
| XDG0062 / XAML errors | Binding or resource errors in WPF designer | Rebuild; check `x:Class` and namespaces |
| CS9113 | Primary constructor parameter is unread | Use it, or remove it from the parameter list |
| CS9124 | Primary constructor parameter is captured and also used to initialise a member | Pick one: either assign it to a field/property or use the parameter directly, not both |
| NETSDK1004 | Assets file `project.assets.json` not found | Run `dotnet restore` (often after switching branches or cleaning `obj/`) |
| NU1301 | Unable to load the service index for a source | Offline, proxy or a dead private feed in `nuget.config`; check `dotnet nuget list source` |
| CS8805 / CS8803 | Program using top-level statements must be an executable / top-level statements must precede type declarations | Set `<OutputType>Exe</OutputType>`, or move types below the top-level code (as in a file-based app) |

## Performance-friendly habits

- `ReadOnlySpan<char>` / `AsSpan()` for parsing, with no substring allocations.
- `[GeneratedRegex]` instead of `new Regex(...)`. See [[Regex and Text Processing Cheat Sheet]].
- `System.Text.Json` with a source-generated `JsonSerializerContext`. This is needed for trimming and AOT.
- `LibraryImport` instead of `DllImport`. See [[Native Interop - P-Invoke, C++ and Native AOT]].
- `sealed` classes by default (devirtualisation, clearer intent).
- `static` lambdas and avoid captures in hot paths.
- `StringBuilder` or `string.Create` for building strings in loops; interpolated strings are already efficient for one-offs.
- `CollectionsMarshal.AsSpan(list)` for tight loops over a `List<T>`.
- Avoid LINQ in per-frame or per-tick code; fine everywhere else.
- `stackalloc` small buffers (`Span<byte> buf = stackalloc byte[256];`).
- Measure before optimising. See [[Profiling CPU and Memory]] and [[Benchmarks and Performance Tests]].

## Publishing options

| Mode | Command | Size / needs | Use for |
|---|---|---|---|
| Framework-dependent | `dotnet publish -c Release -r win-x64 --self-contained false` | Smallest; user needs the .NET 10 Desktop Runtime | Internal tools, installers that chain the runtime |
| Self-contained | `dotnet publish -c Release -r win-x64 --self-contained` | Large (runtime bundled) | Paid WPF/WinUI apps with no runtime prerequisite |
| Single-file | add `-p:PublishSingleFile=true` (+ `-p:IncludeNativeLibrariesForSelfExtract=true`) | One exe | Portable zips |
| ReadyToRun | add `-p:PublishReadyToRun=true` | Bigger, faster startup | Tray apps where cold start matters |
| Trimmed | `-p:PublishTrimmed=true` | Smaller | Console/services only. **Trimming is disabled for WPF and WinForms in the SDK** |
| **Native AOT** | `<PublishAot>true</PublishAot>` then `dotnet publish -c Release -r win-x64` | Small, instant start, no JIT | CLIs, helpers, native DLLs. **Not WPF/WinForms** |
| MSIX | Windows Application Packaging Project or `dotnet publish` with MSIX props | Store-ready | See [[Packaging and Installers]] and [[Shipping to the App Stores]] |

## Quick reference

| Task | Command |
|---|---|
| List installed SDKs / runtimes | `dotnet --list-sdks` · `dotnet --list-runtimes` |
| Outdated / vulnerable packages | `dotnet package list --outdated` · `--vulnerable` |
| Format check in CI | `dotnet format --verify-no-changes` |
| Build log for "why did MSBuild do that?" | `dotnet build -bl` then MSBuild Structured Log Viewer |
| Watch and rebuild | `dotnet watch run` |
| User secrets (dev only) | `dotnet user-secrets set "Api:Key" "YOUR_API_KEY"` |
| Run a tool once | `dnx dotnet-dump ps` |

## Worked example

**Goal:** the per-app profile store for a Windows tray audio switcher (each app remembers its volume), written with the C# 14 features from this note. It shows a `record` with a `field`-backed clamped property, an extension property, source-generated JSON (trim- and AOT-safe), an injected `TimeProvider`, and a save that writes a temp file and then swaps it in, so a crash mid-write can't corrupt the user's profiles.

Steps:

1. Write the model as a `sealed record`. `with` expressions give cheap copies, and value equality makes tests simple.
2. Put validation in the `init` accessor using `field`. A bad value from an old or hand-edited JSON file gets clamped instead of throwing.
3. Declare a `JsonSerializerContext` for every type you serialise. Reflection JSON produces IL2026/IL3050 warnings under trimming or AOT.
4. Inject `TimeProvider`, so tests can use `FakeTimeProvider` (package `Microsoft.Extensions.TimeProvider.Testing`) to check `LastApplied`.
5. Save to `profiles.json.tmp`, then `File.Move(..., overwrite: true)`.
6. Use a case-insensitive dictionary. Windows exe names arrive as `SPOTIFY.EXE` from some APIs and `spotify.exe` from others.

Ran with .NET SDK 10.0.404 as a file-based app (`dotnet run profiles.cs`) on 2026-11-28 with earlier example names; only names changed since, so re-run before use. Expected output: `discord.exe 100 True` (150 clamped to 100), `spotify.exe 80 True`, then `80` for the case-insensitive lookup.

```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

// 1. Immutable per-app profile record with validation via the C# 14 `field` keyword
var store = new ProfileStore(Path.Combine(Path.GetTempPath(), "AudioSwitcherDemo", "profiles.json"), TimeProvider.System);
store.Upsert(new AppProfile("spotify.exe") { Volume = 80 });
store.Upsert(new AppProfile("discord.exe") { Volume = 150 });   // clamped to 100
await store.SaveAsync(CancellationToken.None);

var reloaded = await ProfileStore.LoadAsync(store.FilePath, TimeProvider.System, CancellationToken.None);
foreach (var p in reloaded.All) Console.WriteLine($"{p.Exe,-14} {p.Volume,3}  {p.Exe.IsExe}");
Console.WriteLine(reloaded.Find("SPOTIFY.EXE")?.Volume ?? -1);

public sealed record AppProfile(string Exe)
{
    public int Volume
    {
        get;
        init => field = Math.Clamp(value, 0, 100);
    } = 50;
    public DateTimeOffset? LastApplied { get; init; }
}

public static class ExeExtensions
{
    extension(string exe)
    {
        public bool IsExe => exe.EndsWith(".exe", StringComparison.OrdinalIgnoreCase);
    }
}

[JsonSourceGenerationOptions(WriteIndented = true)]
[JsonSerializable(typeof(List<AppProfile>))]
internal partial class AppJson : JsonSerializerContext;

public sealed class ProfileStore(string filePath, TimeProvider clock)
{
    private readonly Dictionary<string, AppProfile> _byExe = new(StringComparer.OrdinalIgnoreCase);
    public string FilePath => filePath;
    public IEnumerable<AppProfile> All => _byExe.Values.OrderBy(p => p.Exe, StringComparer.OrdinalIgnoreCase);
    public AppProfile? Find(string exe) => _byExe.GetValueOrDefault(exe);
    public void Upsert(AppProfile p) => _byExe[p.Exe] = p with { LastApplied = clock.GetUtcNow() };

    public async Task SaveAsync(CancellationToken ct)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(filePath)!);
        var tmp = filePath + ".tmp";
        await using (var fs = File.Create(tmp))
            await JsonSerializer.SerializeAsync(fs, All.ToList(), AppJson.Default.ListAppProfile, ct);
        File.Move(tmp, filePath, overwrite: true);            // atomic-ish replace on NTFS
    }

    public static async Task<ProfileStore> LoadAsync(string path, TimeProvider clock, CancellationToken ct)
    {
        var store = new ProfileStore(path, clock);
        if (!File.Exists(path)) return store;
        await using var fs = File.OpenRead(path);
        var list = await JsonSerializer.DeserializeAsync(fs, AppJson.Default.ListAppProfile, ct) ?? [];
        foreach (var p in list) store._byExe[p.Exe] = p;
        return store;
    }
}
```

What to change when it moves into the real app:

- Put `ProfileStore` in `AudioSwitcher.Core` (a class library). The file-based form is only for trying it out quickly.
- Register it with DI as a singleton: `services.AddSingleton(TimeProvider.System); services.AddSingleton<ProfileStore>(...)`.
- Store the file under `%LOCALAPPDATA%\AudioSwitcher\profiles.json` (`Environment.SpecialFolder.LocalApplicationData`), not the temp folder.
- Wrap `SaveAsync` in a `SemaphoreSlim(1, 1)` if the hotkey handler and the settings window can both save at the same time.
- A unit test with `FakeTimeProvider`:

Not run — check before use.

```csharp
[Fact]
public void Upsert_stamps_last_applied_from_clock()
{
    var clock = new FakeTimeProvider(new DateTimeOffset(2026, 11, 28, 12, 0, 0, TimeSpan.Zero));
    var store = new ProfileStore(Path.GetTempFileName(), clock);
    store.Upsert(new AppProfile("spotify.exe") { Volume = 70 });
    Assert.Equal(clock.GetUtcNow(), store.Find("spotify.exe")!.LastApplied);
}
```

## What great looks like

A C# codebase meets the bar when:

- [ ] `Directory.Build.props` sets `Nullable=enable`, `TreatWarningsAsErrors=true`, `AnalysisLevel=latest-recommended` (or stricter) and `ImplicitUsings`; there are **zero warnings** and no blanket `#pragma warning disable`.
- [ ] Target is `net10.0` (or `net10.0-windows`) with no `LangVersion` override; packages come from `Directory.Packages.props` with a locked restore in CI.
- [ ] Async is end to end: no `.Result`/`.Wait()`, no `async void` outside event handlers, every I/O method takes a `CancellationToken`.
- [ ] Dependencies arrive through constructors (primary constructors are fine); `HttpClient` comes from `IHttpClientFactory` or a long-lived instance; time comes from `TimeProvider`.
- [ ] Data shapes are `record`/`record struct` with `required`/`init` members; invalid states are hard to construct.
- [ ] JSON uses System.Text.Json with a source-generated context in trimmed/AOT apps.
- [ ] Errors: exceptions for the exceptional, result types or `TryX` patterns for expected failures; nothing swallowed.
- [ ] `dotnet format --verify-no-changes` and the test suite pass in CI.

## Idiomatic vs AI-typical C#

Models trained on a decade of Stack Overflow write .NET Framework-flavoured C#. Compare:

Not run — check before use.

```csharp
// AI-typical
public class UserService
{
    private readonly ILogger<UserService> _logger;
    private readonly IUserRepository _repo;

    public UserService(ILogger<UserService> logger, IUserRepository repo)
    {
        _logger = logger;
        _repo = repo;
    }

    public async Task<UserDto> GetUser(int id)
    {
        try
        {
            var client = new HttpClient();                       // socket exhaustion under load
            var json = await client.GetStringAsync("https://api.example.com/users/" + id);
            var user = JsonConvert.DeserializeObject<UserDto>(json);  // Newtonsoft by habit
            if (user == null) throw new Exception("not found");
            return user;
        }
        catch (Exception ex)
        {
            _logger.LogError("Error: " + ex.Message);            // string concat, stack trace lost
            return null;                                         // nullable lie
        }
    }
}
```

```csharp
// Idiomatic C# 14 / .NET 10
public sealed class UserService(HttpClient http, ILogger<UserService> logger)
{
    public async Task<UserDto?> GetUserAsync(int id, CancellationToken ct = default)
    {
        using var response = await http.GetAsync($"users/{id}", ct);   // BaseAddress set at registration
        if (response.StatusCode == HttpStatusCode.NotFound)
        {
            logger.LogInformation("User {UserId} not found", id);      // structured logging
            return null;
        }
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync(AppJson.Default.UserDto, ct);
    }
}

public sealed record UserDto(int Id, string DisplayName, DateTimeOffset CreatedAt);

[JsonSerializable(typeof(UserDto))]
internal sealed partial class AppJson : JsonSerializerContext;

// Registration: builder.Services.AddHttpClient<UserService>(c => c.BaseAddress = new("https://api.example.com/"));
```

| AI-typical | Idiomatic | Why |
|---|---|---|
| Constructor + private readonly fields boilerplate | Primary constructor (C# 12+) | Less code; capture is fine for DI services |
| `new HttpClient()` per call | `IHttpClientFactory` / typed client | Socket and DNS issues |
| Newtonsoft.Json by default | System.Text.Json (+ source generation) | Built in, faster, AOT-safe |
| `catch (Exception) { return null; }` | Let unexpected exceptions propagate; handle expected cases explicitly | Hidden failures |
| `_logger.LogError("x " + y)` | `logger.LogError(ex, "Failed for {UserId}", id)` or `[LoggerMessage]` source-generated methods | Structured, no allocation when disabled |
| `List<string> names = new List<string>();` | `List<string> names = [];` (collection expressions) | Shorter, works for arrays/spans too |
| `if (x == null) throw new ArgumentNullException(nameof(x));` | `ArgumentNullException.ThrowIfNull(x);` (and `ThrowIfNullOrEmpty`, `ArgumentOutOfRangeException.ThrowIfNegative`) | Standard helpers |
| `DateTime.Now` | `TimeProvider.GetUtcNow()` (injected) | Testable, time-zone safe |
| `switch` statements returning values | `switch` expressions with patterns | Exhaustive, concise |
| Mutable DTO classes with setters | `record` with positional or `required init` properties | Immutability, value equality |
| `.ConfigureAwait(false)` sprinkled in app code | Only in libraries; not needed in ASP.NET Core; avoid in UI code that touches controls after `await` | Noise or bugs |
| `lock (this)` / `lock (typeof(X))` | `private readonly Lock _gate = new();` (.NET 9+ `System.Threading.Lock`) | Private, faster lock type |
| `string.Format("{0} items", n)` | `$"{n} items"` | Interpolated handlers avoid boxing |
| Returning `IEnumerable<T>` from a LINQ query then enumerating twice | Materialise once (`ToList()`, `ToArray()`) where results are reused | Double execution, double DB queries |
| `Task.Run` wrapping async I/O in ASP.NET Core | Just `await` the async API | Wastes thread-pool threads |

## Common AI mistakes with modern C#

| Mistake | Fix |
|---|---|
| Suggesting `Startup.cs` + `ConfigureServices` for a new ASP.NET Core app | Minimal hosting: `WebApplication.CreateBuilder(args)` in `Program.cs` |
| `services.AddSwaggerGen()` as the default OpenAPI setup | .NET 9+: `builder.Services.AddOpenApi(); app.MapOpenApi();` (Swashbuckle is optional; UI via Scalar or Swagger UI) |
| `<LangVersion>latest</LangVersion>` "to get new features" | Upgrade the target framework instead |
| C# 15 union syntax in a `net10.0` project | Unions need `net11.0`; use sealed record hierarchies on .NET 10 |
| `IOptions<T>` reading values without validation | `AddOptions<T>().BindConfiguration("X").ValidateDataAnnotations().ValidateOnStart()` |
| EF Core queries without `AsNoTracking()` for read-only lists | Add it, or set the default tracking behaviour |
| `Thread.Sleep` in async code | `await Task.Delay(..., ct)` |
| Using `BinaryFormatter` | Removed in .NET 9; use System.Text.Json or a typed format |
| `.sln` files generated by assumption | .NET 10 SDK defaults to `.slnx` for `dotnet new sln` (**unverified** default; both work) |

## Second worked example - a minimal API endpoint for a SaaS backend

**Goal:** an ASP.NET Core (.NET 10) endpoint for a small SaaS: `POST /api/projects` creates a project for the signed-in workspace, validates input, rate-limits per user, returns RFC 9457 problem details on errors and appears in the OpenAPI document. This rotates away from the WPF settings example above; the backend side is covered in [[Template - ASP.NET Core API]].

Not run — check before use. `AddValidation()` for minimal APIs is a .NET 10 feature as remembered (**unverified** exact API); the rest is long-standing.

```csharp
// Program.cs
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Http.HttpResults;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();                 // consistent error bodies
builder.Services.AddOpenApi();                        // /openapi/v1.json
builder.Services.AddValidation();                     // DataAnnotations on minimal API parameters (.NET 10)
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<IProjectStore, InMemoryProjectStore>();
builder.Services.AddAuthentication().AddJwtBearer();  // configured from appsettings "Authentication" section
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("per-user", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? ctx.Connection.RemoteIpAddress?.ToString() ?? "anon",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapOpenApi();

var api = app.MapGroup("/api").RequireAuthorization().RequireRateLimiting("per-user");

api.MapPost("/projects", async Task<Results<Created<ProjectDto>, Conflict<ProblemDetails>>> (
    CreateProject request, ClaimsPrincipal user, IProjectStore store, TimeProvider clock, CancellationToken ct) =>
{
    var workspaceId = user.FindFirstValue("workspace_id")!;   // guaranteed by the auth policy in real code
    var project = new ProjectDto(Guid.CreateVersion7(), workspaceId, request.Name.Trim(), clock.GetUtcNow());

    if (!await store.TryAddAsync(project, ct))
        return TypedResults.Conflict(new ProblemDetails
        {
            Title = "Project name already used",
            Detail = $"A project called '{project.Name}' already exists in this workspace.",
        });

    return TypedResults.Created($"/api/projects/{project.Id}", project);
})
.WithName("CreateProject");

app.Run();

public sealed record CreateProject(
    [property: Required, StringLength(80, MinimumLength = 2)] string Name);

public sealed record ProjectDto(Guid Id, string WorkspaceId, string Name, DateTimeOffset CreatedAt);

public interface IProjectStore
{
    Task<bool> TryAddAsync(ProjectDto project, CancellationToken ct);
}

public sealed class InMemoryProjectStore : IProjectStore
{
    private readonly Lock _gate = new();
    private readonly Dictionary<(string Workspace, string Name), ProjectDto> _byName = [];

    public Task<bool> TryAddAsync(ProjectDto p, CancellationToken ct)
    {
        lock (_gate)
            return Task.FromResult(_byName.TryAdd((p.WorkspaceId, p.Name.ToUpperInvariant()), p));
    }
}
```

What makes it idiomatic: `TypedResults` with a `Results<…>` union gives compile-time-checked responses and accurate OpenAPI; `ProblemDetails` everywhere (validation failures become 400 problem responses automatically); `Guid.CreateVersion7()` (.NET 9+) gives time-ordered IDs that index well; `TimeProvider` makes `CreatedAt` testable with `FakeTimeProvider`; the new `Lock` type; the rate limiter partitions by user, falling back to IP. Test it with `WebApplicationFactory<Program>` and a fake auth handler ([[Unit Testing in .NET]]). For production storage replace the in-memory store with EF Core and a unique index on `(WorkspaceId, NormalizedName)` — the database constraint, not the `TryAdd`, is the real guarantee across instances.

## Pitfalls

| Mistake | Fix |
|---|---|
| `async void` in a service or view model | Return `Task`; only event handlers are `async void` |
| `.Result` / `.Wait()` on the UI thread | `await` all the way up |
| `!` (null-forgiving) everywhere to silence CS8602 | Fix the nullability at the source |
| `<LangVersion>preview</LangVersion>` in a shipped app | Use the framework default |
| Using `Random` for passwords or tokens | `RandomNumberGenerator` |
| Upgrading FluentAssertions to v8 in a commercial repo | Pin v7, or switch to Shouldly / AwesomeAssertions |
| Reflection-based JSON in an AOT or trimmed app | Source-generated `JsonSerializerContext` |
| `DateTime.Now` in logic you want to test | Inject `TimeProvider` |
| Catching `Exception` and swallowing it | Log it, and let `OperationCanceledException` pass |
| Staying on .NET 8 because "it's LTS" | It ended on 2026-11-10; .NET 10 is the LTS now |
| A member called `field` in a class using C# 14 properties | Rename or use `@field` |
| `File.WriteAllText` straight over the settings file | Write to a temp file, then `File.Move(tmp, path, overwrite: true)` (see the worked example) |
| Comparing exe names or paths with `==` | `StringComparer.OrdinalIgnoreCase` on Windows; never culture-sensitive comparisons for identifiers |
| `global.json` pinned to an SDK you no longer have | Use `rollForward: latestFeature` so 10.0.1xx → 10.0.4xx still works |
| `new HttpClient()` inside methods | Typed client via `AddHttpClient<T>()` |
| Swashbuckle/`AddSwaggerGen` added by habit on .NET 9+ | `AddOpenApi()` + `MapOpenApi()`; add a UI package only if needed |
| String-concatenated log messages | Message templates with named placeholders, or `[LoggerMessage]` |
| `lock (this)` | A private `Lock` field |

## FAQ

**Should a new paid Windows app target .NET 10 or .NET 11?**
.NET 10. It is LTS (supported to about 2028-11), and .NET 11 is STS with a similar end date, so 11 gives you no extra time, only newer features. Move to .NET 12 LTS when it ships (expected 2027-11, **unverified**).

**Can I use C# 15 union types while targeting .NET 10?**
Not in a shipping app. Each target framework pins a language version, and forcing `LangVersion` past it is unsupported. Use a sealed record hierarchy plus `UnreachableException` until you move to `net11.0` or later.

**Is the `field` keyword safe in a WPF view model?**
Yes. It compiles to an ordinary backing field. If you already use `CommunityToolkit.Mvvm`'s `[ObservableProperty]`, keep that, because the generator also raises `PropertyChanging`/`PropertyChanged` for you. Use `field` for hand-written properties.

**When should I use a file-based app instead of a project?**
For one-off tools: asset renamers, a release-notes generator, a quick check against the licence API. When it needs tests, more than one file, or CI packaging, run `dotnet project convert app.cs` to turn it into a project (command from .NET 10 SDK docs as remembered, **unverified**).

**Why does my WPF app refuse `PublishTrimmed` and `PublishAot`?**
WPF depends on reflection and the SDK blocks trimming for it. Ship self-contained plus ReadyToRun instead. Native AOT fits a helper process or CLI next to the WPF app. See [[Native Interop - P-Invoke, C++ and Native AOT]].

**xUnit v3, MSTest or TUnit?**
Pick xUnit v3 if you already know xUnit. Pick TUnit for an AOT-published tool you want to test in AOT mode. All three run on Microsoft.Testing.Platform. See [[Test Runners per Language Compared]].

**How do I stop CS8618 on view models filled by DI or XAML?**
Make the members `required`, initialise them in a primary constructor, or (only for designer-created members) use `= null!` with a comment. Don't turn `Nullable` off project-wide.

**Where do secrets like the licence server's signing key go during development?**
`dotnet user-secrets` for local development, and environment variables or a vault in production. Never put them in `appsettings.json` or the repo. See [[Secure Coding Quick Checks by Stack]].
**How do I stop an AI assistant writing .NET Framework-style C#?**
Put the rules in `CLAUDE.md`/`AGENTS.md` (target `net10.0`, primary constructors for services, System.Text.Json, `TimeProvider` injection, `TypedResults`, no Newtonsoft, no `Startup.cs`) and keep analyzers at `latest-recommended` with warnings as errors so slips fail the build. The idiomatic-vs-AI-typical table above is a ready checklist.

**`Results<…>` with `TypedResults`, or `IResult`?**
`TypedResults` with an explicit `Results<Ok<T>, NotFound, …>` return type: the compiler checks every branch and the OpenAPI document lists each response without extra attributes.

**Which ID type for new tables?**
`Guid.CreateVersion7()` (UUIDv7, .NET 9+) for distributed or client-generated IDs that still sort by time; `long` identity columns when one database generates IDs. Avoid random `Guid.NewGuid()` as a clustered key.

## Unverified / changes fast

- Exact C# 15 syntax for `union`, closed hierarchies and collection expression arguments (features confirmed, syntax from preview posts).
- `#:package Name@Version` directive form; pin a real version.
- Code coverage flag names on Microsoft.Testing.Platform.
- C# 9 to 13 table and the packages table are from general knowledge, not re-checked.
- .NET 11 file-based app improvements.
- `dotnet project convert` command name and .NET 12 LTS timing (expected November 2027 on the usual cadence).
- Visual Studio 2026 18.12.0 was reported released on 2026-11-10 (secondary source, Elevenforum summary). Not checked on Microsoft's release-notes page.
- .NET SDK 10.0.404 was installed on this machine on 2026-11-28. Newer 10.0.x feature bands may exist.
- Added 2026-12-01: the exact .NET 10 minimal-API validation API (`AddValidation()`), the `.slnx` default for `dotnet new sln`, and whether `TypedResults.Conflict` accepts `ProblemDetails` directly in this form are from memory (**unverified**). `System.Threading.Lock` (.NET 9), `Guid.CreateVersion7` (.NET 9), `AddOpenApi`/`MapOpenApi` (.NET 9) are long-standing.

## Real-world references

- [[Official Documentation Directory]]: where the .NET, C# and Microsoft Learn docs live, plus the Microsoft Learn MCP server for giving an agent the docs.
- [[Cookbook - CSharp Everyday Tasks]]: ready recipes (JSON, files, HTTP, DI, logging) in the same style as this note.
- [[Errors and Fixes - .NET Build and Runtime]]: longer error-by-error fixes than the table above.
- [[Template - .NET Solution Conventions]] and [[Template - WPF Tray Utility]]: solution layout, `Directory.Build.props` and a tray app skeleton.
- [[Reference Repos - Windows Desktop Apps]]: PowerToys, EarTrumpet and WPF UI as real C# codebases to read.
- [[Reading List - Books for App and Game Developers]]: the C# and .NET book shelf.
- C# language reference: https://learn.microsoft.com/en-us/dotnet/csharp/
- .NET runtime source: https://github.com/dotnet/runtime

## Sources

- https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-14 — C# 14 features (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-15 — C# 15 what's new (checked 2026-11; some localised copies are stale)
- https://devblogs.microsoft.com/dotnet/csharp-15-union-types/ — union types (checked 2026-11)
- https://devblogs.microsoft.com/dotnet/explore-csharp-15 — C# 15 overview (checked 2026-11)
- https://infoq.com/news/2026/11/dotnet-11-release — .NET 11 GA 2026-11-10, STS, .NET 8/9 EOL, feature list (checked 2026-11)
- https://heise.de/-11259654 — .NET 11 Preview 3, union types and file-based apps (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-10/sdk — .NET 10 SDK features (checked 2026-11)
- https://learn.microsoft.com/dotnet/core/deploying/trimming/incompatibilities — WPF/WinForms trimming disabled (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/standard/base-types/regular-expression-source-generators — GeneratedRegex (checked 2026-11)
- https://www.elevenforum.com/t/visual-studio-2026-version-18-12-0-released.50763/ — VS 2026 18.12.0 on 2026-11-10 (secondary, checked 2026-11-28)
- Local run: `dotnet --list-sdks` showed 10.0.404; the worked example ran with `dotnet run profiles.cs` (checked 2026-11-28)
- https://learn.microsoft.com/aspnet/core/fundamentals/minimal-apis — minimal APIs, `TypedResults`, validation (doc home, not re-fetched 2026-12-01)
- https://learn.microsoft.com/aspnet/core/performance/rate-limit — rate limiter middleware (doc home, not re-fetched 2026-12-01)
- https://learn.microsoft.com/dotnet/fundamentals/networking/http/httpclient-guidelines — `HttpClient` lifetime guidance (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Language Picker for App Makers]] · [[Native Interop - P-Invoke, C++ and Native AOT]] · [[Package Managers and Build Tools]]
- [[MVVM and Dependency Injection]] · [[Concurrency Models - .NET, TypeScript, Python and Luau]] · [[SOLID and Clean Code in CSharp]]
- [[Unit Testing in .NET]] · [[Static Analysis and Nullable Reference Types]] · [[Snapshot Testing with Verify]]
- [[Profiling CPU and Memory]] · [[Debugging Techniques]] · [[Regex and Text Processing Cheat Sheet]]
- [[Windows Desktop Stack Picks]] · [[Desktop Starter Template]]
- [[Template - ASP.NET Core API]]
- [[Unit Testing in .NET]]
