---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, dotnet, cli, native-aot, winget]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "File-by-file .NET 10 command-line tool: System.CommandLine 2.0.15 subcommands, Spectre.Console output, --json mode, config file + env vars + flags precedence, documented exit codes, Ctrl+C handling, tests, Native AOT or single-file publish, dotnet tool packaging, a release workflow and a winget portable manifest."
use-when: ["building a command-line tool in C#", "an AI needs every file of a working .NET CLI to copy", "adding subcommands, --json output and exit codes with System.CommandLine 2.0", "publishing a CLI as Native AOT, a dotnet tool or a winget package", "fixing System.CommandLine beta-era code (SetHandler, InvocationContext)"]
stack: [csharp, dotnet, system-commandline, spectre-console, native-aot, winget, github-actions]
level: intermediate
---

# Template - .NET CLI Tool

A complete CLI called **mytool** with two commands: `scan` (find the largest files under a folder, as a table or JSON) and `config` (show, locate and change settings). It builds as a fast Native AOT exe for GitHub Releases and winget, and as a `dotnet tool` for NuGet, from one project.

> [!summary] TL;DR
> - **Packages (checked 2026-11-28):** System.CommandLine **2.0.15** (the .NET 10 line; 3.0.0 shipped 2026-11-10 alongside .NET 11), Spectre.Console **0.57.2**. No other runtime dependencies.
> - **API shape (2.0):** `new Option<T>("--name", "-n") { Description = ... }`, `command.Options.Add`, `command.SetAction(async (parseResult, ct) => ...)`, `parseResult.GetValue(option)`, `root.Parse(args).InvokeAsync()`. Beta-era `SetHandler`/`InvocationContext` are gone.
> - **Precedence:** command-line flag > environment variable (`MYTOOL_*`) > config file (`%APPDATA%\mytool\config.json`) > built-in default.
> - **Exit codes:** 0 ok, 1 error, 2 usage, 3 not found, 130 cancelled. **stdout = data, stderr = messages**, so `--json` output pipes cleanly.
> - **AOT-safe by design:** source-generated JSON, no reflection, `IsAotCompatible=true` so the analyzers warn at build time. Publish with `-p:PublishAot=true`.
> - Ship a zip + SHA256 per RID on GitHub Releases, then winget (`zip` + `NestedInstallerType: portable`, manifest schema 1.12.0) and optionally NuGet as a dotnet tool.

## Use this note when
- You're building a C# CLI, or giving an app's engine a CLI first.
- An AI is about to write System.CommandLine code: older examples online use the beta API and won't compile on 2.0.

Read instead:
- Choosing C# vs Rust vs Node for a CLI, Scoop and npm publishing → [[CLI Tools Build Guide]].
- Native AOT rules, P/Invoke from a CLI → [[Native Interop - P-Invoke, C++ and Native AOT]].
- Root build files → [[Template - .NET Solution Conventions]].

## What's different from [[CLI Tools Build Guide]]
- That note compares stacks and shows a single-file sketch. This one is a full project: multiple files, injected console for testing, config precedence, exit-code contract, tests, csproj that supports both AOT exe and dotnet tool, a release workflow and the three winget manifest files.
- It pins **System.CommandLine 2.0.15**, not "latest": `dotnet list package --outdated` will offer 3.0.0, which targets the .NET 11 release train. Stay on 2.0.x while you target `net10.0` unless you've read 3.0's changes.

## File tree

Not run — check before use.
```text
MyTool/
├─ global.json, Directory.Build.props, .editorconfig, nuget.config, .gitignore   # from Solution Conventions
├─ Directory.Packages.props
├─ MyTool.slnx
├─ README.md
├─ src/MyTool/
│  ├─ MyTool.csproj
│  ├─ Program.cs
│  ├─ Cli/CliContext.cs, CliRoot.cs, ScanCommand.cs, ConfigCommand.cs
│  ├─ Config/ToolConfig.cs, ConfigLoader.cs
│  ├─ Core/ExitCodes.cs, FileScanner.cs
│  └─ Json/ToolJsonContext.cs
├─ tests/MyTool.Tests/
│  ├─ MyTool.Tests.csproj
│  ├─ CliTests.cs
│  └─ ConfigLoaderTests.cs
├─ winget/
│  ├─ YourCompany.MyTool.yaml
│  ├─ YourCompany.MyTool.installer.yaml
│  └─ YourCompany.MyTool.locale.en-GB.yaml
└─ .github/workflows/release-cli.yml
```

## Commands to create and run

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```powershell
mkdir MyTool; cd MyTool
# root files from [[Template - .NET Solution Conventions]]
dotnet new sln -n MyTool --format slnx
dotnet new console -n MyTool -o src/MyTool
dotnet new xunit3 -n MyTool.Tests -o tests/MyTool.Tests   # not built into the SDK; or just create the folder and paste the test csproj below
dotnet sln add src/MyTool tests/MyTool.Tests
dotnet add tests/MyTool.Tests reference src/MyTool
# paste the files below, then:
dotnet build
dotnet run --project src/MyTool -- scan . --top 5
dotnet run --project src/MyTool -- scan C:\Windows --min-size 50MB --json | ConvertFrom-Json
dotnet run --project src/MyTool -- config show
dotnet run --project src/MyTool -- --help
dotnet test --solution MyTool.slnx

# Native AOT single exe (needs the "Desktop development with C++" workload / MSVC build tools)
# VS 2026 (18) Build Tools: if the link step says "'vswhere.exe' is not recognized", put the installer folder on PATH first:
$env:PATH += ";${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer"
dotnet publish src/MyTool -c Release -r win-x64 -p:PublishAot=true -p:Version=1.2.0 -o artifacts/win-x64
.\artifacts\win-x64\mytool.exe scan . --top 3

# Single-file (no C++ toolchain needed; bigger, slower start than AOT)
dotnet publish src/MyTool -c Release -r win-x64 --self-contained -p:PublishSingleFile=true -p:Version=1.2.0 -o artifacts/sf-win-x64

# dotnet tool (framework-dependent, any OS with the .NET 10 runtime)
dotnet pack src/MyTool -c Release -p:Version=1.2.0
# --add-source is refused under package source mapping, so use a separate config (below) with --configfile:
dotnet new tool-manifest
dotnet tool install --local YourCompany.MyTool --version 1.2.0 --configfile artifacts/nuget.tooltest.config
dotnet mytool --version
```

`artifacts/nuget.tooltest.config` (only for trying the packed tool; `artifacts/` is git-ignored):

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
    <add key="local" value="nupkg" />
  </packageSources>
</configuration>
```

## Root: `Directory.Packages.props` additions

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<ItemGroup Label="CLI">
  <PackageVersion Include="System.CommandLine" Version="2.0.15" />   <!-- 3.0.x is the .NET 11 line -->
  <PackageVersion Include="Spectre.Console" Version="0.57.2" />
</ItemGroup>
```

## `src/MyTool/MyTool.csproj`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <AssemblyName>mytool</AssemblyName>               <!-- exe name = command name -->
    <RootNamespace>MyTool</RootNamespace>
    <IsAotCompatible>true</IsAotCompatible>           <!-- trim/AOT analyzers on every build -->
    <InvariantGlobalization>true</InvariantGlobalization>
    <OptimizationPreference>Size</OptimizationPreference>  <!-- AOT only -->

    <!-- dotnet tool packaging (skipped for AOT publishes: tools are framework-dependent here) -->
    <PackAsTool Condition="'$(PublishAot)' != 'true'">true</PackAsTool>
    <ToolCommandName>mytool</ToolCommandName>
    <IsPackable>true</IsPackable>
    <PackageId>YourCompany.MyTool</PackageId>
    <Description>Find the biggest files under a folder, fast.</Description>
    <PackageLicenseExpression>MIT</PackageLicenseExpression>
    <PackageReadmeFile>README.md</PackageReadmeFile>
    <PackageTags>cli;disk;files</PackageTags>
    <PackageOutputPath>$(MSBuildThisFileDirectory)..\..\artifacts\nupkg</PackageOutputPath>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="System.CommandLine" />
    <PackageReference Include="Spectre.Console" />
  </ItemGroup>

  <ItemGroup>
    <None Include="..\..\README.md" Pack="true" PackagePath="\" />
    <InternalsVisibleTo Include="MyTool.Tests" />   <!-- explicit: Directory.Build.targets would add "mytool.Tests" from AssemblyName -->
  </ItemGroup>
</Project>
```

## `src/MyTool/Core/ExitCodes.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
namespace MyTool.Core;

/// <summary>The exit-code contract. Document it in README; scripts depend on it.</summary>
public static class ExitCodes
{
    public const int Ok = 0;
    public const int Error = 1;        // unexpected failure (bug, IO error)
    public const int Usage = 2;        // bad arguments; help was printed
    public const int NotFound = 3;     // the thing asked for doesn't exist
    public const int Cancelled = 130;  // Ctrl+C (128 + SIGINT), shell convention
}
```

## `src/MyTool/Config/ToolConfig.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
namespace MyTool.Config;

public sealed class ToolConfig
{
    public int DefaultTop { get; set; } = 10;
    public long DefaultMinSizeBytes { get; set; } = 1024 * 1024;   // 1 MB
    public bool Color { get; set; } = true;
}
```

## `src/MyTool/Json/ToolJsonContext.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Text.Json.Serialization;
using MyTool.Config;
using MyTool.Core;

namespace MyTool.Json;

// Source-generated: the only JSON path that works under Native AOT.
[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(ToolConfig))]
[JsonSerializable(typeof(ScanReport))]
internal sealed partial class ToolJsonContext : JsonSerializerContext
{
}
```

## `src/MyTool/Config/ConfigLoader.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Globalization;
using System.Text.Json;
using MyTool.Json;

namespace MyTool.Config;

/// <summary>Defaults → config file → environment. Flags are applied later by each command.</summary>
public sealed class ConfigLoader(string? pathOverride = null, Func<string, string?>? env = null)
{
    private readonly Func<string, string?> _env = env ?? Environment.GetEnvironmentVariable;

    public string ConfigPath => pathOverride ?? _env("MYTOOL_CONFIG") ?? DefaultPath();

    /// <summary>The effective config: file plus environment overrides.</summary>
    public ToolConfig Load()
    {
        ToolConfig config = LoadFile();
        if (int.TryParse(_env("MYTOOL_TOP"), NumberStyles.Integer, CultureInfo.InvariantCulture, out int top)) config.DefaultTop = top;
        if (SizeParser.TryParse(_env("MYTOOL_MIN_SIZE"), out long min)) config.DefaultMinSizeBytes = min;
        if (_env("NO_COLOR") is { Length: > 0 }) config.Color = false;   // https://no-color.org
        return config;
    }

    /// <summary>The file only (or defaults). `config set` edits this, so env overrides never get saved.</summary>
    public ToolConfig LoadFile()
    {
        if (!File.Exists(ConfigPath)) return new ToolConfig();
        try
        {
            using FileStream s = File.OpenRead(ConfigPath);
            return JsonSerializer.Deserialize(s, ToolJsonContext.Default.ToolConfig) ?? new ToolConfig();
        }
        catch (JsonException ex)
        {
            throw new ConfigException($"Config file '{ConfigPath}' is not valid JSON: {ex.Message}", ex);
        }
    }

    public void Save(ToolConfig config)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(ConfigPath)!);
        string temp = ConfigPath + ".tmp";
        using (FileStream s = File.Create(temp))
        {
            JsonSerializer.Serialize(s, config, ToolJsonContext.Default.ToolConfig);
        }
        File.Move(temp, ConfigPath, overwrite: true);
    }

    private static string DefaultPath()
    {
        // Windows: %APPDATA%\mytool\config.json   Linux/macOS: $XDG_CONFIG_HOME or ~/.config/mytool/config.json
        string baseDir = OperatingSystem.IsWindows()
            ? Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData)
            : Environment.GetEnvironmentVariable("XDG_CONFIG_HOME")
              ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".config");
        return Path.Combine(baseDir, "mytool", "config.json");
    }
}

public sealed class ConfigException(string message, Exception? inner = null) : Exception(message, inner);

public static class SizeParser
{
    /// <summary>Parses "500", "200KB", "50MB", "2GB" (binary units).</summary>
    public static bool TryParse(string? text, out long bytes)
    {
        bytes = 0;
        if (string.IsNullOrWhiteSpace(text)) return false;
        string t = text.Trim().ToUpperInvariant();
        long multiplier = 1;
        foreach ((string suffix, long mult) in new[] { ("GB", 1L << 30), ("MB", 1L << 20), ("KB", 1L << 10), ("B", 1L) })
        {
            if (t.EndsWith(suffix, StringComparison.Ordinal))
            {
                multiplier = mult;
                t = t[..^suffix.Length].Trim();
                break;
            }
        }
        if (!double.TryParse(t, NumberStyles.Float, CultureInfo.InvariantCulture, out double value) || value < 0) return false;
        bytes = (long)(value * multiplier);
        return true;
    }
}
```

## `src/MyTool/Core/FileScanner.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
namespace MyTool.Core;

public sealed record FileHit(string Path, long Bytes);

public sealed record ScanReport(string Root, long MinSizeBytes, int FilesSeen, IReadOnlyList<FileHit> Largest);

public static class FileScanner
{
    public static ScanReport Scan(DirectoryInfo root, long minSize, int top, CancellationToken ct)
    {
        var options = new EnumerationOptions
        {
            RecurseSubdirectories = true,
            IgnoreInaccessible = true,                                  // skip folders we can't read
            AttributesToSkip = FileAttributes.ReparsePoint | FileAttributes.System,   // no junction loops
        };

        var heap = new PriorityQueue<FileHit, long>();                 // min-heap of the current top N
        int seen = 0;
        foreach (FileInfo file in root.EnumerateFiles("*", options))
        {
            ct.ThrowIfCancellationRequested();
            seen++;
            long length;
            try { length = file.Length; }
            catch (IOException) { continue; }                           // vanished mid-scan
            if (length < minSize) continue;

            heap.Enqueue(new FileHit(file.FullName, length), length);
            if (heap.Count > top) heap.Dequeue();
        }

        var largest = new List<FileHit>(heap.Count);
        while (heap.TryDequeue(out FileHit? hit, out _)) largest.Add(hit);
        largest.Reverse();                                              // biggest first
        return new ScanReport(root.FullName, minSize, seen, largest);
    }
}
```

## `src/MyTool/Cli/CliContext.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using MyTool.Config;
using Spectre.Console;

namespace MyTool.Cli;

/// <summary>Everything a command needs from the outside world. Tests swap in StringWriters.</summary>
public sealed record CliContext(TextWriter Out, TextWriter Error, IAnsiConsole Console, ConfigLoader Config)
{
    /// <summary>A Spectre console bound to any writer. Pass Console.Error instead of Console.Out
    /// if you want tables on stderr and stdout reserved for data only.</summary>
    public static IAnsiConsole ConsoleFor(TextWriter writer, bool color, bool interactive = true) =>
        AnsiConsole.Create(new AnsiConsoleSettings
        {
            Out = new AnsiConsoleOutput(writer),
            ColorSystem = color ? ColorSystemSupport.Detect : ColorSystemSupport.NoColors,
            Ansi = color ? AnsiSupport.Detect : AnsiSupport.No,
            Interactive = interactive ? InteractionSupport.Detect : InteractionSupport.No,
        });
}
```

## `src/MyTool/Cli/ScanCommand.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.CommandLine;
using System.Text.Json;
using MyTool.Config;
using MyTool.Core;
using MyTool.Json;
using Spectre.Console;

namespace MyTool.Cli;

public static class ScanCommand
{
    public static Command Create(CliContext ctx)
    {
        var pathArgument = new Argument<DirectoryInfo>("path")
        {
            Description = "Folder to scan (default: current folder)",
            DefaultValueFactory = _ => new DirectoryInfo(Environment.CurrentDirectory),
        };

        var topOption = new Option<int?>("--top", "-n") { Description = "How many files to list" };
        topOption.Validators.Add(r =>
        {
            if (r.GetValueOrDefault<int?>() is < 1 or > 10_000) r.AddError("--top must be between 1 and 10000.");
        });

        var minSizeOption = new Option<string?>("--min-size", "-m") { Description = "Ignore files smaller than this (e.g. 500KB, 50MB, 2GB)" };
        minSizeOption.Validators.Add(r =>
        {
            string? v = r.GetValueOrDefault<string?>();
            if (v is not null && !SizeParser.TryParse(v, out _)) r.AddError($"Can't read size '{v}'. Use e.g. 500KB, 50MB.");
        });

        var jsonOption = new Option<bool>("--json") { Description = "Write machine-readable JSON to stdout" };

        var command = new Command("scan", "List the largest files under a folder")
        {
            pathArgument, topOption, minSizeOption, jsonOption,
        };

        command.SetAction(async (parseResult, ct) =>
        {
            DirectoryInfo root = parseResult.GetValue(pathArgument)!;
            if (!root.Exists)
            {
                await ctx.Error.WriteLineAsync($"Folder not found: {root.FullName}");
                return ExitCodes.NotFound;
            }

            ToolConfig config = ctx.Config.Load();
            int top = parseResult.GetValue(topOption) ?? config.DefaultTop;                 // flag > env/file > default
            long min = SizeParser.TryParse(parseResult.GetValue(minSizeOption), out long m) ? m : config.DefaultMinSizeBytes;
            bool json = parseResult.GetValue(jsonOption);

            ScanReport report = json
                ? await Task.Run(() => FileScanner.Scan(root, min, top, ct), ct)
                : await ctx.Console.Status().StartAsync("Scanning…",                        // spinner on interactive terminals
                    _ => Task.Run(() => FileScanner.Scan(root, min, top, ct), ct));

            if (json)
            {
                await ctx.Out.WriteLineAsync(JsonSerializer.Serialize(report, ToolJsonContext.Default.ScanReport));
                return ExitCodes.Ok;
            }

            WriteTable(ctx.Console, report);
            return ExitCodes.Ok;
        });

        return command;
    }

    // Separate method keeps Create under Meziantou's 60-line limit (MA0051).
    private static void WriteTable(IAnsiConsole console, ScanReport report)
    {
        var table = new Table().RoundedBorder()
            .AddColumn(new TableColumn("Size").RightAligned())
            .AddColumn("Path");
        foreach (FileHit hit in report.Largest)
        {
            table.AddRow(Markup.Escape(Format(hit.Bytes)), Markup.Escape(hit.Path));   // paths can contain [ ]
        }
        console.Write(table);
        console.MarkupLine($"[grey]{report.FilesSeen:N0} files checked, {report.Largest.Count} at or above {Markup.Escape(Format(report.MinSizeBytes))}.[/]");
    }

    internal static string Format(long bytes) => bytes switch
    {
        >= 1L << 30 => $"{bytes / (double)(1L << 30):0.0} GB",
        >= 1L << 20 => $"{bytes / (double)(1L << 20):0.0} MB",
        >= 1L << 10 => $"{bytes / (double)(1L << 10):0.0} KB",
        _ => $"{bytes} B",
    };
}
```

## `src/MyTool/Cli/ConfigCommand.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.CommandLine;
using System.Globalization;
using System.Text.Json;
using MyTool.Config;
using MyTool.Core;
using MyTool.Json;

namespace MyTool.Cli;

public static class ConfigCommand
{
    private static readonly string[] Keys = ["top", "min-size", "color"];

    public static Command Create(CliContext ctx)
    {
        var show = new Command("show", "Print the effective config as JSON");
        show.SetAction(async (_, _) =>
        {
            await ctx.Out.WriteLineAsync(JsonSerializer.Serialize(ctx.Config.Load(), ToolJsonContext.Default.ToolConfig));
            return ExitCodes.Ok;
        });

        var path = new Command("path", "Print the config file location");
        path.SetAction(async (_, _) =>
        {
            await ctx.Out.WriteLineAsync(ctx.Config.ConfigPath);
            return ExitCodes.Ok;
        });

        var keyArg = new Argument<string>("key") { Description = "top | min-size | color" };
        keyArg.AcceptOnlyFromAmong(Keys);
        var valueArg = new Argument<string>("value") { Description = "New value" };
        var set = new Command("set", "Change a setting in the config file") { keyArg, valueArg };
        set.SetAction(async (parseResult, _) =>
        {
            string key = parseResult.GetValue(keyArg)!;
            string value = parseResult.GetValue(valueArg)!;
            ToolConfig config = ctx.Config.LoadFile();   // not Load(): don't save env overrides into the file
            bool ok = key switch
            {
                "top" => int.TryParse(value, NumberStyles.Integer, CultureInfo.InvariantCulture, out int t) && t > 0 && Set(() => config.DefaultTop = t),
                "min-size" => SizeParser.TryParse(value, out long b) && Set(() => config.DefaultMinSizeBytes = b),
                "color" => bool.TryParse(value, out bool c) && Set(() => config.Color = c),
                _ => false,
            };
            if (!ok)
            {
                await ctx.Error.WriteLineAsync($"Invalid value '{value}' for {key}.");
                return ExitCodes.Usage;
            }
            ctx.Config.Save(config);
            await ctx.Error.WriteLineAsync($"Saved {key} = {value} to {ctx.Config.ConfigPath}");
            return ExitCodes.Ok;
        });

        return new Command("config", "Show or change settings") { show, path, set };
    }

    private static bool Set(Action apply)
    {
        apply();
        return true;
    }
}
```

## `src/MyTool/Cli/CliRoot.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.CommandLine;
using MyTool.Config;
using MyTool.Core;

namespace MyTool.Cli;

public static class CliRoot
{
    public static RootCommand Build(CliContext ctx)
    {
        // Recursive = available on every subcommand. Parsed early in Program for colour.
        var noColor = new Option<bool>("--no-color") { Description = "Disable colours", Recursive = true };

        var root = new RootCommand("mytool — find the biggest files, fast")
        {
            ScanCommand.Create(ctx),
            ConfigCommand.Create(ctx),
        };
        root.Options.Add(noColor);
        return root;
    }

    /// <summary>Parse, map parse errors to exit code 2, run, map exceptions to codes.</summary>
    public static async Task<int> RunAsync(string[] args, CliContext ctx, CancellationToken ct = default)
    {
        RootCommand root = Build(ctx);
        ParseResult parseResult = root.Parse(args);
        // EnableDefaultExceptionHandler = false: otherwise System.CommandLine catches every exception
        // inside InvokeAsync (prints a stack trace, returns 1) and the catch blocks below never run.
        var invocation = new InvocationConfiguration { Output = ctx.Out, Error = ctx.Error, EnableDefaultExceptionHandler = false };

        if (parseResult.Errors.Count > 0)
        {
            await parseResult.InvokeAsync(invocation, ct);   // prints errors + help
            return ExitCodes.Usage;
        }

        try
        {
            return await parseResult.InvokeAsync(invocation, ct);
        }
        catch (OperationCanceledException)
        {
            await ctx.Error.WriteLineAsync("Cancelled.");
            return ExitCodes.Cancelled;
        }
        catch (ConfigException ex)
        {
            await ctx.Error.WriteLineAsync(ex.Message);
            return ExitCodes.Usage;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            await ctx.Error.WriteLineAsync($"Error: {ex.Message}");
            return ExitCodes.Error;
        }
        catch (Exception ex)
        {
            await ctx.Error.WriteLineAsync($"Unexpected error: {ex}");   // a bug: keep the stack trace
            return ExitCodes.Error;
        }
    }
}
```
System.CommandLine's default exception handler is **on** by default (its XML docs say so). It catches everything thrown by an action, prints the full stack trace and returns 1. It also turns `OperationCanceledException` into a silent 1, not 130. With the handler on, a bad config file printed a stack trace and exited 1 in the build check. So the template turns it off and maps exceptions itself; the last `catch` keeps the "anything else = 1" contract.

## `src/MyTool/Program.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using MyTool.Cli;
using MyTool.Config;

// Colour decision needs to happen before Spectre's console exists.
var loader = new ConfigLoader();
bool color = !args.Contains("--no-color") && SafeLoadColor(loader);

var ctx = new CliContext(Console.Out, Console.Error, CliContext.ConsoleFor(Console.Out, color), loader);
return await CliRoot.RunAsync(args, ctx);
// Ctrl+C: System.CommandLine cancels the action's CancellationToken (ProcessTerminationTimeout, default 2 s),
// FileScanner throws OperationCanceledException, RunAsync returns 130.

static bool SafeLoadColor(ConfigLoader loader)
{
    try { return loader.Load().Color; }
    catch (ConfigException) { return true; }   // the command itself will report the bad file
}
```

## Tests

### `tests/MyTool.Tests/MyTool.Tests.csproj`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <ItemGroup>
    <ProjectReference Include="..\..\src\MyTool\MyTool.csproj" />
  </ItemGroup>
</Project>
```

### `tests/MyTool.Tests/CliTests.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
using System.Text.Json;
using MyTool.Cli;
using MyTool.Config;
using MyTool.Core;

namespace MyTool.Tests;

public sealed class CliTests : IDisposable
{
    private static readonly string[] ExpectedBiggest = ["big.bin", "mid.bin"];   // CA1861: no constant array arguments
    private readonly string _dir = Directory.CreateTempSubdirectory("mytool-tests-").FullName;
    private readonly StringWriter _out = new();
    private readonly StringWriter _err = new();

    private static CancellationToken Ct => TestContext.Current.CancellationToken;   // xUnit1051

    private CliContext Context(Dictionary<string, string>? env = null)
    {
        var loader = new ConfigLoader(Path.Combine(_dir, "config.json"), k => env?.GetValueOrDefault(k));
        return new CliContext(_out, _err, CliContext.ConsoleFor(_out, color: false, interactive: false), loader);
    }

    private void MakeFile(string name, int bytes) => File.WriteAllBytes(Path.Combine(_dir, name), new byte[bytes]);

    [Fact]
    public async Task Scan_Json_ListsBiggestFirst()
    {
        MakeFile("small.bin", 10);
        MakeFile("big.bin", 5000);
        MakeFile("mid.bin", 2000);

        int code = await CliRoot.RunAsync(["scan", _dir, "--top", "2", "--min-size", "100B", "--json"], Context(), Ct);

        Assert.Equal(ExitCodes.Ok, code);
        using JsonDocument doc = JsonDocument.Parse(_out.ToString());
        string[] names = doc.RootElement.GetProperty("largest").EnumerateArray()
            .Select(e => Path.GetFileName(e.GetProperty("path").GetString()!)).ToArray();
        Assert.Equal(ExpectedBiggest, names);
    }

    [Fact]
    public async Task Scan_MissingFolder_Returns3()
    {
        int code = await CliRoot.RunAsync(["scan", Path.Combine(_dir, "nope")], Context(), Ct);
        Assert.Equal(ExitCodes.NotFound, code);
        Assert.Contains("not found", _err.ToString(), StringComparison.OrdinalIgnoreCase);
    }

    [Theory]
    [InlineData("scan", "--top", "0")]
    [InlineData("scan", "--min-size", "lots")]
    [InlineData("frobnicate")]
    public async Task BadArguments_Return2(params string[] args)
    {
        Assert.Equal(ExitCodes.Usage, await CliRoot.RunAsync(args, Context(), Ct));
    }

    [Fact]
    public async Task EnvironmentVariable_SetsDefaultTop_FlagStillWins()
    {
        for (int i = 0; i < 5; i++) MakeFile($"f{i}.bin", 1000 + i);
        var env = new Dictionary<string, string>(StringComparer.Ordinal) { ["MYTOOL_TOP"] = "3", ["MYTOOL_MIN_SIZE"] = "1B" };

        await CliRoot.RunAsync(["scan", _dir, "--json"], Context(env), Ct);
        Assert.Equal(3, JsonDocument.Parse(_out.ToString()).RootElement.GetProperty("largest").GetArrayLength());

        _out.GetStringBuilder().Clear();
        await CliRoot.RunAsync(["scan", _dir, "--json", "--top", "1"], Context(env), Ct);
        Assert.Equal(1, JsonDocument.Parse(_out.ToString()).RootElement.GetProperty("largest").GetArrayLength());
    }

    [Fact]
    public async Task ConfigSet_ThenShow_RoundTrips()
    {
        Assert.Equal(ExitCodes.Ok, await CliRoot.RunAsync(["config", "set", "top", "7"], Context(), Ct));
        _out.GetStringBuilder().Clear();
        await CliRoot.RunAsync(["config", "show"], Context(), Ct);
        Assert.Equal(7, JsonDocument.Parse(_out.ToString()).RootElement.GetProperty("defaultTop").GetInt32());
    }

    [Fact]
    public async Task ConfigSet_DoesNotSaveEnvironmentOverrides()
    {
        var env = new Dictionary<string, string>(StringComparer.Ordinal) { ["NO_COLOR"] = "1", ["MYTOOL_TOP"] = "3" };
        await CliRoot.RunAsync(["config", "set", "min-size", "2MB"], Context(env), Ct);
        string saved = await File.ReadAllTextAsync(Path.Combine(_dir, "config.json"), Ct);
        using JsonDocument doc = JsonDocument.Parse(saved);
        Assert.True(doc.RootElement.GetProperty("color").GetBoolean());
        Assert.Equal(10, doc.RootElement.GetProperty("defaultTop").GetInt32());
    }

    [Fact]
    public async Task BadConfigFile_Returns2_WithoutStackTrace()
    {
        await File.WriteAllTextAsync(Path.Combine(_dir, "config.json"), "{ not json", Ct);
        Assert.Equal(ExitCodes.Usage, await CliRoot.RunAsync(["config", "show"], Context(), Ct));
        Assert.DoesNotContain("   at ", _err.ToString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Cancelled_Returns130()
    {
        using var cts = new CancellationTokenSource();
        await cts.CancelAsync();
        Assert.Equal(ExitCodes.Cancelled, await CliRoot.RunAsync(["scan", _dir, "--json"], Context(), cts.Token));
    }

    public void Dispose()
    {
        _out.Dispose();
        _err.Dispose();
        Directory.Delete(_dir, recursive: true);
    }
}
```

### `tests/MyTool.Tests/ConfigLoaderTests.cs`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
using MyTool.Config;

namespace MyTool.Tests;

public sealed class ConfigLoaderTests
{
    [Theory]
    [InlineData("500", 500)]
    [InlineData("1KB", 1024)]
    [InlineData("1.5mb", 1572864)]
    [InlineData("2GB", 2147483648)]
    public void SizeParser_Parses(string text, long expected)
    {
        Assert.True(SizeParser.TryParse(text, out long bytes));
        Assert.Equal(expected, bytes);
    }

    [Theory]
    [InlineData("")]
    [InlineData("-5MB")]
    [InlineData("lots")]
    public void SizeParser_Rejects(string text) => Assert.False(SizeParser.TryParse(text, out _));

    [Fact]
    public void NoColorEnv_TurnsColourOff()
    {
        string path = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"), "config.json");
        var loader = new ConfigLoader(path, k => string.Equals(k, "NO_COLOR", StringComparison.Ordinal) ? "1" : null);   // MA0006
        Assert.False(loader.Load().Color);
    }
}
```

## winget manifests (portable zip)

Create the first submission with `wingetcreate new <zip-url>` or by hand from these three files, check with `winget validate --manifest winget\`, and test with `winget install --manifest winget\`. Later versions are updated from CI with `wingetcreate update`.

`winget validate` (v1.29.380, 2026-11-28) passes these three files. Its only warning is for the placeholder `InstallerSha256` values, which you replace with real hashes. The first comment line in each file is the schema header; without it, validate warns "Schema header not found".

### `winget/YourCompany.MyTool.yaml`

Not run — check before use.
```yaml
# yaml-language-server: $schema=https://aka.ms/winget-manifest.version.1.12.0.schema.json
PackageIdentifier: YourCompany.MyTool
PackageVersion: 1.2.0
DefaultLocale: en-GB
ManifestType: version
ManifestVersion: 1.12.0
```

### `winget/YourCompany.MyTool.installer.yaml`

Not run — check before use.
```yaml
# yaml-language-server: $schema=https://aka.ms/winget-manifest.installer.1.12.0.schema.json
PackageIdentifier: YourCompany.MyTool
PackageVersion: 1.2.0
InstallerType: zip
NestedInstallerType: portable
NestedInstallerFiles:
  - RelativeFilePath: mytool.exe
    PortableCommandAlias: mytool
Commands:
  - mytool
ReleaseDate: 2026-11-28
Installers:
  - Architecture: x64
    InstallerUrl: https://github.com/YOUR_GITHUB_USER/MyTool/releases/download/v1.2.0/mytool-1.2.0-win-x64.zip
    InstallerSha256: 0000000000000000000000000000000000000000000000000000000000000000
  - Architecture: arm64
    InstallerUrl: https://github.com/YOUR_GITHUB_USER/MyTool/releases/download/v1.2.0/mytool-1.2.0-win-arm64.zip
    InstallerSha256: 0000000000000000000000000000000000000000000000000000000000000000
ManifestType: installer
ManifestVersion: 1.12.0
```

### `winget/YourCompany.MyTool.locale.en-GB.yaml`

Not run — check before use.
```yaml
# yaml-language-server: $schema=https://aka.ms/winget-manifest.defaultLocale.1.12.0.schema.json
PackageIdentifier: YourCompany.MyTool
PackageVersion: 1.2.0
PackageLocale: en-GB
Publisher: YourCompany
PublisherUrl: https://example.com
PackageName: MyTool
PackageUrl: https://github.com/YOUR_GITHUB_USER/MyTool
License: MIT
LicenseUrl: https://github.com/YOUR_GITHUB_USER/MyTool/blob/main/LICENSE
ShortDescription: Find the biggest files under a folder, fast.
Moniker: mytool
Tags:
  - cli
  - disk
  - files
ManifestType: defaultLocale
ManifestVersion: 1.12.0
```

## `.github/workflows/release-cli.yml`

Signing details and SHA pinning are in [[Template - GitHub Actions Release Pipeline for a Windows App]]; this is the CLI-specific shape.

Not run — check before use.
```yaml
name: release-cli
on:
  push:
    tags: ['v*.*.*']
permissions:
  contents: write
jobs:
  build:
    strategy:
      fail-fast: false
      matrix:
        include:
          - { os: windows-latest,  rid: win-x64,   exe: mytool.exe }
          - { os: windows-11-arm,  rid: win-arm64, exe: mytool.exe }   # native Arm64 runner for AOT
          - { os: ubuntu-latest,   rid: linux-x64, exe: mytool }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
      - name: Version from tag
        id: ver
        shell: pwsh
        run: |
          $v = '${{ github.ref_name }}'.TrimStart('v')
          if ($v -notmatch '^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$') { throw "Bad tag $v" }
          "version=$v" >> $env:GITHUB_OUTPUT
      - run: dotnet test --solution MyTool.slnx -c Release
      - name: Publish AOT
        run: dotnet publish src/MyTool -c Release -r ${{ matrix.rid }} -p:PublishAot=true -p:Version=${{ steps.ver.outputs.version }} -o out
      - name: Smoke test
        shell: pwsh
        run: |
          ./out/${{ matrix.exe }} --version
          ./out/${{ matrix.exe }} scan . --top 1 --json | ConvertFrom-Json | Out-Null
          if ($LASTEXITCODE -ne 0) { throw "smoke test failed" }
      # Windows: sign out/mytool.exe here (Artifact Signing action) before zipping.
      - name: Zip + hash
        shell: pwsh
        run: |
          $name = "mytool-${{ steps.ver.outputs.version }}-${{ matrix.rid }}.zip"
          Compress-Archive -Path out/${{ matrix.exe }} -DestinationPath $name
          (Get-FileHash $name -Algorithm SHA256).Hash.ToLower() + "  $name" | Out-File "$name.sha256" -Encoding ascii
      - uses: actions/upload-artifact@v7
        with:
          name: ${{ matrix.rid }}
          path: mytool-*.zip*

  release:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/download-artifact@v7
        with:
          path: dist
          merge-multiple: true
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
      - name: GitHub release
        env:
          GH_TOKEN: ${{ github.token }}
        run: gh release create "${{ github.ref_name }}" dist/* --verify-tag --generate-notes
      - name: Pack + push dotnet tool
        env:
          NUGET_API_KEY: ${{ secrets.NUGET_API_KEY }}
        run: |
          v="${GITHUB_REF_NAME#v}"
          dotnet pack src/MyTool -c Release -p:Version=$v
          dotnet nuget push "artifacts/nupkg/*.nupkg" --api-key "$NUGET_API_KEY" --source https://api.nuget.org/v3/index.json --skip-duplicate

  winget:
    needs: release
    if: ${{ !contains(github.ref_name, '-') }}      # skip prereleases
    runs-on: windows-latest
    steps:
      - name: Update winget manifest
        shell: pwsh
        env:
          WINGET_PAT: ${{ secrets.WINGET_PAT }}
        run: |
          $v = '${{ github.ref_name }}'.TrimStart('v')
          $base = "https://github.com/${{ github.repository }}/releases/download/v$v"
          Invoke-WebRequest https://aka.ms/wingetcreate/latest -OutFile wingetcreate.exe
          .\wingetcreate.exe update YourCompany.MyTool --version $v `
            --urls "$base/mytool-$v-win-x64.zip|x64" "$base/mytool-$v-win-arm64.zip|arm64" `
            --submit --token $env:WINGET_PAT
```

## How to extend
1. **New command:** add `Cli/XCommand.cs` with a static `Create(CliContext ctx)`, add it to `CliRoot.Build`. Put the real work in `Core/` so it's testable without parsing.
2. **New JSON type:** add `[JsonSerializable(typeof(T))]` to `ToolJsonContext`. Never call `JsonSerializer.Serialize(obj)` without a context; it breaks under AOT.
3. **Prompts:** `ctx.Console.Prompt(new SelectionPrompt<string>()...)`, but only when `ctx.Console.Profile.Capabilities.Interactive` is true and `--json` isn't set. Scripts must never block on a prompt.
4. **Progress bars for long jobs:** `ctx.Console.Progress().StartAsync(...)`; keep it off in `--json` mode.
5. **Shell completion:** System.CommandLine supports `dotnet-suggest`; document it rather than writing your own (details **unverified** for 2.0).
6. **Share code with your WPF app:** move `Core/` into a `net10.0` class library that both reference.
7. **Scoop/npm/cargo**: see [[CLI Tools Build Guide]].

## Checklist
- [ ] `mytool --help` and `mytool <cmd> --help` read well; every option has a `Description`.
- [ ] Exit codes documented in README and covered by tests.
- [ ] `--json` writes only JSON to stdout; messages go to stderr.
- [ ] `NO_COLOR` and `--no-color` both disable colour; output is readable when piped.
- [ ] `dotnet publish -p:PublishAot=true` gives **zero** trim/AOT warnings.
- [ ] Ctrl+C during a scan exits with 130 and no stack trace.
- [ ] Windows exe signed before zipping ([[Code Signing and SmartScreen]]).
- [ ] winget manifest validated; zip names stable across releases.

## Common errors and fixes

| Error | Cause | Fix |
|---|---|---|
| `'Command' does not contain a definition for 'SetHandler'` | Beta-era sample | Use `SetAction(parseResult => ...)` and `parseResult.GetValue(opt)` |
| `InvocationContext` not found | Beta API | Async actions take `(ParseResult, CancellationToken)` |
| `IsRequired` not found | Renamed in 2.0 | `Required = true` |
| `AddOption`/`AddCommand` not found | 2.0 uses collections | `command.Options.Add(...)`, `Subcommands.Add`, or collection initialisers |
| `IL2026`/`IL3050` warnings on publish | Reflection JSON or other trim-unsafe code | Source-generated `JsonSerializerContext`; fix every warning, don't suppress |
| AOT publish fails: `Platform linker not found` | No MSVC build tools | Install VS "Desktop development with C++" (or Build Tools); or use single-file instead |
| AOT for win-arm64 fails on x64 machine | Missing ARM64 C++ tools | Install the ARM64 MSVC component or build on `windows-11-arm` |
| `NETSDK1146` PackAsTool does not support self-contained | Packing an AOT/self-contained build | Pack without `PublishAot` (the csproj condition does this) |
| Spectre markup exception `Could not find color or style 'x'` | Unescaped `[` `]` in user data | `Markup.Escape(text)` for paths and user input |
| Garbled colour codes in CI logs | ANSI forced on a non-terminal | Let Spectre detect, or `NO_COLOR=1` in CI |
| Tool installs but `mytool` not found | `~/.dotnet/tools` not on PATH | Add it to PATH (the SDK prints the hint on first install) |
| winget `Validation-Executable-Error` / alias missing | `RelativeFilePath` doesn't match the zip content | Zip contains `mytool.exe` at the root; match the path exactly |
| AOT link fails: `'vswhere.exe' is not recognized` … `link.exe … exited with code 123` | VS 2026 (18) Build Tools' `vcvarsall.bat` calls `vswhere.exe` from PATH | Add `%ProgramFiles(x86)%\Microsoft Visual Studio\Installer` to PATH for the publish |
| `The --add-source option cannot be combined with package source mapping` | Repo `nuget.config` uses source mapping | `dotnet tool install … --configfile artifacts/nuget.tooltest.config` |
| Bad config file prints a stack trace and exits 1; Ctrl+C exits 1 | System.CommandLine's default exception handler catches before your `catch` blocks | `EnableDefaultExceptionHandler = false` in `InvocationConfiguration` (as in `CliRoot`) |
| `MA0051` Method is too long on a command's `Create` | Meziantou 60-line limit | Move rendering or the action body into a helper (`WriteTable`) |
| `xUnit1051` in tests | xunit.v3 wants the test's cancellation token | Pass `TestContext.Current.CancellationToken` (the `Ct` helper in `CliTests`) |

## Build check (2026-11-28)

**Commands** (SDK 10.0.404, Windows 11 x64, VS 2026 Build Tools, scratch folder, root files from [[Template - .NET Solution Conventions]]): `dotnet restore`, `dotnet build -c Release`, `dotnet build -c Release -p:CI=true`, `dotnet restore --locked-mode`, `dotnet test --solution MyTool.slnx -c Release`. Then `mytool --help`, `--version`, `scan --help`, `scan . --top 5`, `scan C:\Windows --min-size 50MB --json | ConvertFrom-Json`, `config path|show|set`, plus bad-argument, missing-folder and bad-config cases. Then the AOT and single-file publishes, `dotnet pack`, and a local tool install.

**Results:**
- Builds: 0 warnings, 0 errors. Tests: **18/18 passed** (the 15 original cases plus 3 new tests).
- Exit codes seen: 0 ok, 2 for `--top 0` / `--min-size lots` / unknown command / bad key / bad config, 3 for a missing folder. `--json` output parsed with `ConvertFrom-Json` (C:\Windows: 191,910 files in ~27 s).
- Native AOT win-x64: **0 trim/AOT warnings**, `mytool.exe` 4.05 MB, all commands work. Single-file self-contained: 71 MB, works. `dotnet pack` → `YourCompany.MyTool.1.2.0.nupkg`; local tool install runs `dotnet mytool --version` → `1.2.0`.
- Package versions: System.CommandLine 2.0.15 and Spectre.Console 0.57.2 exist and restore; no version changes.

**What changed and why:**
- `CliRoot`: `EnableDefaultExceptionHandler = false` plus a final `catch`. Before this, the default handler swallowed `ConfigException`, so a bad config printed a stack trace and exited 1. A cancelled token also gave 1, not 130. Two new tests (`BadConfigFile_Returns2_WithoutStackTrace`, `Cancelled_Returns130`) fail without the fix and pass with it.
- `ConfigLoader`/`ConfigCommand`: new `LoadFile()`. `config set` had saved env overrides into the file (`NO_COLOR=1` wrote `"color": false`). New test `ConfigSet_DoesNotSaveEnvironmentOverrides`.
- `ScanCommand`: table output moved into `WriteTable` (MA0051, method 65 lines > 60).
- Tests: `TestContext.Current.CancellationToken` (xUnit1051), static array (CA1861), `StringComparer.Ordinal` (MA0002), `string.Equals` (MA0006).
- Commands: `--add-source` → `--configfile` (source mapping refuses it); PATH hint for AOT; `xunit3` template isn't built in.
- winget: schema header lines added. `MyTool.csproj`: comment only.

**Still unverified:** a real Ctrl+C in a terminal (only the cancelled-token path is tested), `dotnet tool install -g`, win-arm64/linux-x64 AOT, the release workflow and `wingetcreate update`, and an actual `winget install`.

## Worked example
**Extend this template with a real feature: a `hash` command that writes and checks `SHA256SUMS.txt`.** An example release pipeline ([[Template - GitHub Actions Release Pipeline for a Windows App]]) publishes a `SHA256SUMS.txt`; this command lets a buyer (or a CI job) verify a download on Windows without remembering `Get-FileHash` syntax, and lets you create the file locally. It follows every rule above: work in `Core/`, a thin command in `Cli/`, source-generated JSON, the exit-code contract, stdout for data and stderr for messages.

Usage it will support:

Not run — check before use.
```text
mytool hash Setup.exe Portable.zip            # prints "<hex>  <name>" lines (sha256sum format)
mytool hash *.exe *.zip > SHA256SUMS.txt      # mytool expands the wildcards itself (Step 3)
mytool hash --check SHA256SUMS.txt            # exit 0 all OK, 4 any mismatch, 3 a listed file is missing
mytool hash --check SHA256SUMS.txt --json     # machine-readable result
```

**Step 1 — exit code and JSON types.** Add one code to the contract (and to the README): `public const int Mismatch = 4;` in `ExitCodes`. Then the report types, registered in `ToolJsonContext` with `[JsonSerializable(typeof(HashCheckReport))]`.

Not run — check before use.
```csharp
namespace MyTool.Core;

public enum HashStatus { Ok, Mismatch, Missing }

public sealed record HashLine(string Hex, string FileName);
public sealed record HashCheckResult(string FileName, HashStatus Status, string? Expected, string? Actual);
public sealed record HashCheckReport(string SumsFile, int Ok, int Mismatched, int Missing, IReadOnlyList<HashCheckResult> Results);
```
Add `UseStringEnumConverter = true` to `ToolJsonContext`'s `[JsonSourceGenerationOptions]` if you want `"status": "Mismatch"` instead of `1` in JSON (it changes no existing output, since no enum was serialised before).

**Step 2 — the core logic (pure, testable).** Streams files in 1 MiB chunks via `SHA256.HashDataAsync(Stream)`, so a 2 GB installer doesn't load into memory, and supports cancellation.

Not run — check before use.
```csharp
using System.Globalization;
using System.Security.Cryptography;

namespace MyTool.Core;

public static class Hasher
{
    public static async Task<string> Sha256HexAsync(string path, CancellationToken ct)
    {
        await using FileStream stream = new(path, new FileStreamOptions
        {
            Mode = FileMode.Open, Access = FileAccess.Read, Share = FileShare.Read,
            BufferSize = 1 << 20, Options = FileOptions.SequentialScan | FileOptions.Asynchronous,
        });
        byte[] hash = await SHA256.HashDataAsync(stream, ct);
        return Convert.ToHexStringLower(hash);   // .NET 9+
    }

    /// <summary>Parses sha256sum format: "&lt;64 hex&gt;  name" or "&lt;64 hex&gt; *name" (binary marker). Skips blanks and # comments.</summary>
    public static IReadOnlyList<HashLine> ParseSums(IEnumerable<string> lines)
    {
        var result = new List<HashLine>();
        int lineNo = 0;
        foreach (string raw in lines)
        {
            lineNo++;
            string line = raw.Trim();
            if (line.Length == 0 || line.StartsWith('#')) continue;
            if (line.Length < 66 || line[64] != ' ' || !IsHex(line.AsSpan(0, 64)))
                throw new FormatException(string.Create(CultureInfo.InvariantCulture, $"Line {lineNo} is not '<sha256>  <file>'."));
            string name = line[65..].TrimStart(' ', '*');
            if (name.Length == 0 || Path.IsPathRooted(name) || name.Contains("..", StringComparison.Ordinal))
                throw new FormatException(string.Create(CultureInfo.InvariantCulture, $"Line {lineNo} has an unsafe file name."));
            result.Add(new HashLine(line[..64].ToLowerInvariant(), name));
        }
        return result;
    }

    public static async Task<HashCheckReport> CheckAsync(string sumsFile, CancellationToken ct)
    {
        string baseDir = Path.GetDirectoryName(Path.GetFullPath(sumsFile))!;
        IReadOnlyList<HashLine> expected = ParseSums(await File.ReadAllLinesAsync(sumsFile, ct));
        var results = new List<HashCheckResult>(expected.Count);
        foreach (HashLine e in expected)
        {
            string path = Path.Combine(baseDir, e.FileName);   // names are relative to the sums file
            if (!File.Exists(path)) { results.Add(new(e.FileName, HashStatus.Missing, e.Hex, null)); continue; }
            string actual = await Sha256HexAsync(path, ct);
            bool same = CryptographicOperations.FixedTimeEquals(Convert.FromHexString(actual), Convert.FromHexString(e.Hex));
            results.Add(new(e.FileName, same ? HashStatus.Ok : HashStatus.Mismatch, e.Hex, actual));
        }
        return new HashCheckReport(sumsFile,
            results.Count(r => r.Status == HashStatus.Ok),
            results.Count(r => r.Status == HashStatus.Mismatch),
            results.Count(r => r.Status == HashStatus.Missing),
            results);
    }

    private static bool IsHex(ReadOnlySpan<char> s)
    {
        foreach (char c in s) if (!char.IsAsciiHexDigit(c)) return false;
        return true;
    }
}
```
Rejecting rooted paths and `..` matters: a tampered sums file must not make the tool read `C:\Windows\...` or files outside the download folder.

**Step 3 — the command.** `cmd.exe` and PowerShell don't expand `*.exe` for native exes the way bash does, so the command expands simple wildcards itself.

Not run — check before use.
```csharp
using System.CommandLine;
using System.Text.Json;
using MyTool.Core;
using MyTool.Json;

namespace MyTool.Cli;

public static class HashCommand
{
    public static Command Create(CliContext ctx)
    {
        var filesArg = new Argument<string[]>("files") { Description = "Files or wildcards (e.g. *.zip)", Arity = ArgumentArity.ZeroOrMore };
        var checkOption = new Option<FileInfo?>("--check", "-c") { Description = "Verify files listed in a SHA256SUMS file" };
        var jsonOption = new Option<bool>("--json") { Description = "Write machine-readable JSON to stdout" };
        var command = new Command("hash", "Print or verify SHA-256 checksums") { filesArg, checkOption, jsonOption };

        command.Validators.Add(r =>
        {
            bool hasFiles = r.GetValue(filesArg) is { Length: > 0 };
            bool hasCheck = r.GetValue(checkOption) is not null;
            if (hasFiles == hasCheck) r.AddError("Give either files to hash or --check <file>, not both.");
        });

        command.SetAction(async (parseResult, ct) =>
        {
            FileInfo? sums = parseResult.GetValue(checkOption);
            return sums is not null
                ? await CheckAsync(ctx, sums, parseResult.GetValue(jsonOption), ct)
                : await PrintAsync(ctx, parseResult.GetValue(filesArg)!, ct);
        });
        return command;
    }

    private static async Task<int> PrintAsync(CliContext ctx, string[] patterns, CancellationToken ct)
    {
        List<string> files = [.. patterns.SelectMany(Expand).Distinct(StringComparer.OrdinalIgnoreCase).Order(StringComparer.Ordinal)];
        if (files.Count == 0) { await ctx.Error.WriteLineAsync("No files matched."); return ExitCodes.NotFound; }
        foreach (string f in files)
        {
            await ctx.Out.WriteLineAsync($"{await Hasher.Sha256HexAsync(f, ct)}  {Path.GetFileName(f)}");
        }
        return ExitCodes.Ok;
    }

    private static async Task<int> CheckAsync(CliContext ctx, FileInfo sums, bool json, CancellationToken ct)
    {
        if (!sums.Exists) { await ctx.Error.WriteLineAsync($"Not found: {sums.FullName}"); return ExitCodes.NotFound; }
        HashCheckReport report;
        try { report = await Hasher.CheckAsync(sums.FullName, ct); }
        catch (FormatException ex) { await ctx.Error.WriteLineAsync(ex.Message); return ExitCodes.Usage; }

        if (json) await ctx.Out.WriteLineAsync(JsonSerializer.Serialize(report, ToolJsonContext.Default.HashCheckReport));
        else
        {
            foreach (HashCheckResult r in report.Results) await ctx.Out.WriteLineAsync($"{r.FileName}: {r.Status.ToString().ToUpperInvariant()}");
            await ctx.Error.WriteLineAsync($"{report.Ok} OK, {report.Mismatched} mismatched, {report.Missing} missing.");
        }
        return report.Mismatched > 0 ? ExitCodes.Mismatch : report.Missing > 0 ? ExitCodes.NotFound : ExitCodes.Ok;
    }

    private static IEnumerable<string> Expand(string pattern)
    {
        if (!pattern.Contains('*') && !pattern.Contains('?')) return File.Exists(pattern) ? [Path.GetFullPath(pattern)] : [];
        string dir = Path.GetDirectoryName(pattern) is { Length: > 0 } d ? d : ".";
        return Directory.Exists(dir) ? Directory.EnumerateFiles(dir, Path.GetFileName(pattern)) : [];
    }
}
```
Register it in `CliRoot.Build` next to the others: `HashCommand.Create(ctx),`. If `Create` grows past 60 lines, Meziantou `MA0051` fires in Release — that's why the actions are separate methods.

**Step 4 — tests.**

Not run — check before use.
```csharp
using System.Text.Json;
using MyTool.Cli;
using MyTool.Config;
using MyTool.Core;

namespace MyTool.Tests;

public sealed class HashCommandTests : IDisposable
{
    private readonly string _dir = Directory.CreateTempSubdirectory("mytool-hash-").FullName;
    private readonly StringWriter _out = new();
    private readonly StringWriter _err = new();
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private CliContext Context() => new(_out, _err, CliContext.ConsoleFor(_out, color: false, interactive: false),
        new ConfigLoader(Path.Combine(_dir, "config.json"), _ => null));

    [Fact]
    public async Task Hash_KnownInput_MatchesSha256OfAbc()
    {
        string file = Path.Combine(_dir, "abc.txt");
        await File.WriteAllTextAsync(file, "abc", Ct);   // FIPS 180-2 test vector
        Assert.Equal(ExitCodes.Ok, await CliRoot.RunAsync(["hash", file], Context(), Ct));
        Assert.StartsWith("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  abc.txt", _out.ToString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Check_TamperedFile_Returns4()
    {
        string file = Path.Combine(_dir, "app.zip");
        await File.WriteAllTextAsync(file, "original", Ct);
        await CliRoot.RunAsync(["hash", file], Context(), Ct);
        await File.WriteAllTextAsync(Path.Combine(_dir, "SHA256SUMS.txt"), _out.ToString(), Ct);
        await File.WriteAllTextAsync(file, "tampered", Ct);

        _out.GetStringBuilder().Clear();
        int code = await CliRoot.RunAsync(["hash", "--check", Path.Combine(_dir, "SHA256SUMS.txt"), "--json"], Context(), Ct);

        Assert.Equal(ExitCodes.Mismatch, code);
        Assert.Equal(1, JsonDocument.Parse(_out.ToString()).RootElement.GetProperty("mismatched").GetInt32());
    }

    [Theory]
    [InlineData("not a hash line")]
    [InlineData("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  ..\\..\\secret.txt")]
    public async Task Check_BadOrUnsafeSumsFile_Returns2(string line)
    {
        string sums = Path.Combine(_dir, "SHA256SUMS.txt");
        await File.WriteAllTextAsync(sums, line, Ct);
        Assert.Equal(ExitCodes.Usage, await CliRoot.RunAsync(["hash", "--check", sums], Context(), Ct));
    }

    [Fact]
    public async Task FilesAndCheckTogether_IsUsageError() =>
        Assert.Equal(ExitCodes.Usage, await CliRoot.RunAsync(["hash", "a.txt", "--check", "s.txt"], Context(), Ct));

    public void Dispose() { _out.Dispose(); _err.Dispose(); Directory.Delete(_dir, recursive: true); }
}
```

**Step 5 — prove it's still AOT-clean.** `dotnet publish src/MyTool -c Release -r win-x64 -p:PublishAot=true` must still give zero `IL2026`/`IL3050` warnings: the new types go through `ToolJsonContext`, and `SHA256`/`Convert` are AOT-safe. Then `mytool hash --check SHA256SUMS.txt` against a real release folder.

## What great looks like
Added 2026-12-01; not part of the 2026-11-28 build check.

- [ ] `--help` for the root and every subcommand shows a one-line description, arguments, options with defaults, and at least one example.
- [ ] Exit codes are documented and stable (0 success, 1 failure, 2 usage error, 130 cancelled) and tested.
- [ ] `--json` output is stable, machine-readable, and contains no colour codes or progress text; human output goes to stdout, diagnostics to stderr.
- [ ] Colour and spinners only when attached to a terminal and `NO_COLOR` is unset.
- [ ] Ctrl+C cancels cleanly within a second, leaving no half-written files (write to temp then move).
- [ ] Config precedence (flags > env > config file > defaults) documented and tested.
- [ ] Startup under ~100 ms for Native AOT builds (measure with `hyperfine`); trimming warnings are zero.
- [ ] Shipped as a dotnet tool and/or signed single file with a winget manifest; `--version` prints the informational version.
- [ ] Polish pass done ([[Premium UI Polish Pass - Checklist per Platform]], CLI section).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| System.CommandLine beta APIs (`SetHandler`, `InvocationContext`, `CommandLineBuilder`) | Do not compile on 2.0 stable | `SetAction`, `ParseResult.GetValue`, as in this template |
| `Console.WriteLine` for errors | Breaks piping and `--json` | `Console.Error` / Spectre's error console |
| Ignoring the `CancellationToken` passed to the action | Ctrl+C leaves work running | Pass it to every async call |
| Reflection-based JSON in an AOT tool | Trim warnings, runtime failures | Source-generated `JsonSerializerContext` |
| Returning 0 after printing an error | Scripts think it worked | Non-zero exit codes per failure type |
| Prompting interactively when stdin is redirected | Hangs in CI | Check `Console.IsInputRedirected`; require flags |
| Writing config into the install folder | Fails under Program Files | `%APPDATA%` / XDG config dirs |

## Pitfalls
- **Printing human text to stdout in `--json` mode.** Anything other than JSON breaks `| jq`/`ConvertFrom-Json`.
- **Reading config in option default factories.** Defaults run during parsing (even for `--help`); load config inside the action as shown.
- **Throwing for expected failures.** "Folder not found" is an exit code, not an exception with a stack trace.
- **Upgrading to System.CommandLine 3.0 by accident** via `--outdated`. Read its notes first.
- **Unbounded recursion into junctions.** `AttributesToSkip = ReparsePoint` prevents loops on Windows profile folders.
- **Huge AOT binaries.** `InvariantGlobalization` and `OptimizationPreference=Size` keep a simple tool around a few MB; Spectre adds some size.

## FAQ
**Why System.CommandLine and not Spectre.Console.Cli or Cocona?**
System.CommandLine 2.0 is Microsoft's, trims and AOT-compiles cleanly, and is what `dotnet` itself uses. `Spectre.Console.Cli` relies on reflection (bad for AOT); Cocona is unmaintained **(unverified current status)**.

**Should I upgrade to System.CommandLine 3.0?**
Not while you target `net10.0`, unless you've read its change notes: it ships on the .NET 11 train and the break list isn't clear yet (see Unverified).

**AOT exe, single-file or dotnet tool — which do I ship?**
AOT exe (~4 MB, instant start) on GitHub Releases and winget for most users; a `dotnet tool` on NuGet for developers who already have the SDK. Single-file self-contained (~71 MB) only if AOT breaks on a dependency.

**Why do my messages go to stderr?**
So `--json` output can be piped into `jq` or `ConvertFrom-Json` without junk. Tables count as data and go to stdout; progress, warnings and "Saved …" lines go to stderr.

**How do I add a new exit code?**
Add a constant to `ExitCodes`, document it in the README, and add a test — the [[#Worked example]] adds `Mismatch = 4`. Never reuse a number for a different meaning; scripts depend on them.

**Where does the config file live on Linux/macOS?**
`Environment.SpecialFolder.ApplicationData` maps to `~/.config` on Linux and macOS, so the file is `~/.config/mytool/config.json`. Check with `mytool config path`.

**How do I test a command without a real console?**
Build a `CliContext` with `StringWriter`s and a non-interactive Spectre console, then call `CliRoot.RunAsync(args, ctx, ct)` — exactly as `CliTests` does.

**Do I need to sign a CLI?**
Yes for Windows downloads: unsigned exes from the internet trigger SmartScreen and some AV heuristics. Sign `mytool.exe` before zipping ([[Code Signing and SmartScreen]]).

## Unverified / changes fast
- What changed in System.CommandLine 3.0.0 (2026-11-10): NuGet notes mention a re-added `ProcessTerminationTimeout` default and reflection removal, but no clear 2.0 → 3.0 break list. **Unverified**.
- A real Ctrl+C: the 2 s `ProcessTerminationTimeout` default is confirmed by the 2.0.15 XML docs, and a pre-cancelled token returns 130 in tests, but pressing Ctrl+C mid-scan in a terminal wasn't tried.
- Spectre.Console 0.57.2: the AOT publish here gave zero warnings for the parts this template uses (`Table`, `Status`, `Markup`). Other widgets aren't covered. `Spectre.Console.Cli` relies on reflection, which is why this template doesn't use it.
- .NET 10 SDK RID-specific/AOT tool packages (`ToolPackageRuntimeIdentifiers`, `dnx`): from knowledge, **unverified**; this template keeps the tool framework-dependent.
- `dotnet tool install -g` with `--configfile` (only the `--local` form was run), and AOT for win-arm64 / linux-x64.
- `wingetcreate update --urls "url|arch"` override syntax is confirmed in its `doc/update.md` (checked 2026-11-28); quote each URL because `|` is a pipe in shells.
- Runner label `windows-11-arm` and action majors: **unverified**.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — well-built CLIs and dev tools to copy help text, exit codes and output conventions from.
- [[Algorithms for App Developers - Search, Text and Diff]] — top-N heaps, globbing and text matching used by `scan` and `hash`.
- [[Postmortems - Supply Chain and Update Failures]] — why checksums plus signatures (not checksums alone) protect downloads.
- [[Standards, RFCs and Specs Every App Developer Meets]] — exit-code and stdout/stderr conventions, SHA-2 (FIPS 180-4).
- https://clig.dev/ — Command Line Interface Guidelines: help, output, errors and exit codes.
- https://github.com/dotnet/command-line-api — System.CommandLine source and issues (the place to read about 3.0 changes).
- https://github.com/spectreconsole/spectre.console — Spectre.Console widgets and AOT notes.
- https://no-color.org/ — the `NO_COLOR` convention.

## Sources
- https://www.nuget.org/packages/System.CommandLine — 2.0.15 and 3.0.0 both 2026-11-10; 3.0.0 targets net10.0 + netstandard2.0 (checked 2026-11-28)
- https://learn.microsoft.com/en-us/dotnet/standard/commandline/get-started-tutorial — 2.0 API (`SetAction`, `GetValue`, `Options.Add`, `Required`, `DefaultValueFactory`, `CustomParser`, `Recursive`) (checked 2026-11-28)
- https://www.nuget.org/packages/Spectre.Console — 0.57.2, net8/9/10 + netstandard2.0, depends on Spectre.Console.Ansi (checked 2026-11-28)
- https://learn.microsoft.com/en-us/dotnet/core/tools/global-tools-how-to-create — `PackAsTool`, `ToolCommandName`, `PackageOutputPath` (checked 2026-11-28)
- https://learn.microsoft.com/en-us/windows/package-manager/package/manifest — manifest schema 1.12.0, multi-file layout (checked 2026-11-28)
- https://no-color.org — `NO_COLOR` convention (from knowledge)

## Related
- [[Template - .NET Solution Conventions]] · [[Template - GitHub Actions Release Pipeline for a Windows App]]
- [[CLI Tools Build Guide]] · [[Native Interop - P-Invoke, C++ and Native AOT]] · [[Automation Scripts and When to Graduate]]
- [[Unit Testing in .NET]] · [[Snapshot Testing with Verify]] · [[Code Signing and SmartScreen]] · [[Packaging and Installers]]
- [[Go for Tools and CLIs]] · [[Python for Tools and Automation]] — when C# isn't the right tool
- [[Template - Python CLI Package]] — the Python equivalent (Typer, uv, PyPI trusted publishing)
- [[Template - Rust CLI Tool]] — the Rust equivalent (clap, single static binary; not compiled yet)
