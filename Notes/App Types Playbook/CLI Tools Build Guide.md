---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, cli]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build and ship a command-line tool in C# (System.CommandLine 2.0 + Native AOT), Rust (clap) or Node (util.parseArgs), with subcommands, JSON output, tests, a release workflow, and winget, Scoop, npm, dotnet tool and cargo publishing."
use-when: ["building a command-line tool", "turning an app's engine into a CLI first", "publishing a tool to winget, Scoop or npm", "choosing between C#, Rust and Node for a CLI", "adding --json output and proper exit codes"]
stack: [csharp, dotnet, rust, clap, nodejs, typescript, winget, scoop]
level: beginner
---

# CLI Tools Build Guide

> [!summary] TL;DR
> - Build the **engine as a library + CLI first**; a GUI, tray app or plugin becomes a thin shell over it.
> - C#: **System.CommandLine 2.0** (stable since about 2025-11; NuGet showed 2.0.13/2.0.14) with `SetAction(parseResult => ...)`, published with **Native AOT** to one fast exe.
> - Rust: **clap 4 derive** for tiny static binaries. Node: built-in `util.parseArgs`, shipped with `npm i -g`.
> - Rules: exit code 0 = success, results to **stdout**, diagnostics to **stderr**, add `--json` for machines, respect `NO_COLOR`.
> - Ship a zip + SHA256 on **GitHub Releases**, then point **winget**, **Scoop**, npm, `dotnet tool` or cargo at it. Sign the exe anyway.

## Use this note when
- You want a tool you run from a terminal, a script, CI, or another app.
- You want to prove an engine (renamer, duplicate finder, profile switcher) before building UI.
- Wrong note? Quick personal glue scripts are [[Automation Scripts and When to Graduate]]. Terminal setup tips are [[Terminal and PowerShell Productivity]].

Part of [[App Types Playbook MOC]]. For GUI packaging, see [[Packaging and Installers]].

---

## What it is
A command-line tool is one executable that takes arguments, does one job well and exits with a code. It is the cheapest app type to build and test, it suits power users, and it is often the engine that a GUI, tray app or plugin wraps later.

## Decision guide

| Language | Library | Pick it when |
|---|---|---|
| **C# (.NET 10)** | **System.CommandLine 2.0** | The CLI shares code with your WPF/WinUI app. Native AOT gives one fast exe. Can also ship as a `dotnet tool` |
| **C#, rich output** | **Spectre.Console** (+ `Spectre.Console.Cli`) | You want tables, progress bars, prompts and colour (works alongside or instead of System.CommandLine) |
| **Rust** | **clap** (derive API) | "Runs on 1M files", tiny static exe, no runtime |
| **Node / TypeScript** | `util.parseArgs`, or commander / yargs | Users are web devs who already have Node; fastest to write |
| **Python** | argparse / Typer | Personal tools; see [[Python for Tools and Automation]] |

---

## Scaffold and folder layout

```text
bigfiles/
  src/
    BigFiles.Core/        # engine: no Console calls, returns data
    BigFiles.Cli/         # argument parsing, output formatting, exit codes
  tests/
    BigFiles.Core.Tests/
  .github/workflows/release.yml
  README.md  LICENSE  CHANGELOG.md
```
```powershell
dotnet new sln -n BigFiles
dotnet new classlib -n BigFiles.Core -o src/BigFiles.Core
dotnet new console  -n BigFiles.Cli  -o src/BigFiles.Cli
dotnet new xunit    -n BigFiles.Core.Tests -o tests/BigFiles.Core.Tests
dotnet sln add src/BigFiles.Core src/BigFiles.Cli tests/BigFiles.Core.Tests
dotnet add src/BigFiles.Cli reference src/BigFiles.Core
dotnet add tests/BigFiles.Core.Tests reference src/BigFiles.Core
dotnet add src/BigFiles.Cli package System.CommandLine
```

---

## Minimal working example: `bigfiles` (find large files)

### C#: System.CommandLine 2.0 (single file)
```powershell
dotnet new console -n BigFiles
cd BigFiles
dotnet add package System.CommandLine
```
Not run — check before use.
```csharp
using System.CommandLine;

var pathArg = new Argument<DirectoryInfo>("path") { Description = "Folder to scan" };
var minOpt = new Option<long>("--min-mb") { Description = "Minimum size in MB", DefaultValueFactory = _ => 100 };

var root = new RootCommand("bigfiles - list files over a size limit");
root.Arguments.Add(pathArg);
root.Options.Add(minOpt);

root.SetAction(parseResult =>
{
    var dir = parseResult.GetValue(pathArg)!;
    long min = parseResult.GetValue(minOpt) * 1024 * 1024;
    var opts = new EnumerationOptions { RecurseSubdirectories = true, IgnoreInaccessible = true };

    foreach (var f in dir.EnumerateFiles("*", opts).Where(f => f.Length >= min).OrderByDescending(f => f.Length))
        Console.WriteLine($"{f.Length / 1048576,8} MB  {f.FullName}");
    return 0;
});

return root.Parse(args).Invoke();
```
2.0 notes: use `SetAction` (the beta-era `SetHandler`/`InvocationContext` are gone). There is an async overload taking `(ParseResult, CancellationToken)` and returning `Task<int>`. The old Hosting, NamingConventionBinder and Rendering packages are discontinued (secondary source). Some Microsoft Learn pages still say "beta 5", so trust the NuGet version.

### C#: subcommands, `--json`, cancellation (the shape real tools grow into)
Not run — check before use.
```csharp
using System.CommandLine;
using System.Text.Json;

var pathArg = new Argument<DirectoryInfo>("path") { Description = "Folder to scan" };
var minOpt  = new Option<long>("--min-mb") { Description = "Minimum size in MB", DefaultValueFactory = _ => 100 };
var jsonOpt = new Option<bool>("--json") { Description = "Machine-readable output" };

var scan = new Command("scan", "List large files");
scan.Arguments.Add(pathArg);
scan.Options.Add(minOpt);
scan.Options.Add(jsonOpt);

scan.SetAction(async (parseResult, ct) =>
{
    var dir = parseResult.GetValue(pathArg)!;
    if (!dir.Exists) { Console.Error.WriteLine($"Not found: {dir.FullName}"); return 2; }
    long min = parseResult.GetValue(minOpt) * 1024 * 1024;

    var hits = new List<object>();
    var opts = new EnumerationOptions { RecurseSubdirectories = true, IgnoreInaccessible = true };
    foreach (var f in dir.EnumerateFiles("*", opts))
    {
        ct.ThrowIfCancellationRequested();            // Ctrl+C cancels cleanly
        if (f.Length >= min) hits.Add(new { path = f.FullName, bytes = f.Length });
    }

    if (parseResult.GetValue(jsonOpt))
        await JsonSerializer.SerializeAsync(Console.OpenStandardOutput(), hits, cancellationToken: ct);
    else
        foreach (dynamic h in hits) Console.WriteLine($"{h.bytes / 1048576,8} MB  {h.path}");
    return hits.Count > 0 ? 0 : 1;                    // 1 = nothing found (document it)
});

var root = new RootCommand("bigfiles - find what's eating your disk");
root.Subcommands.Add(scan);
return await root.Parse(args).InvokeAsync();
```
Note: `dynamic` and anonymous-type JSON need reflection, which **Native AOT trims**. For an AOT build, use a `record Hit(string Path, long Bytes)` with a `JsonSerializerContext` source generator instead.

Publish a single native exe:
```powershell
dotnet publish -c Release -r win-x64 -p:PublishAot=true
dotnet publish -c Release -r win-arm64 -p:PublishAot=true   # Snapdragon laptops
```

### Rust: clap derive
```toml
# Cargo.toml
[dependencies]
clap = { version = "4", features = ["derive"] }
walkdir = "2"
```
Not run — check before use.
```rust
use clap::Parser;
use walkdir::WalkDir;

/// List files over a size limit
#[derive(Parser)]
#[command(version, about)]
struct Args {
    /// Folder to scan
    path: std::path::PathBuf,
    /// Minimum size in MB
    #[arg(long, default_value_t = 100)]
    min_mb: u64,
}

fn main() {
    let args = Args::parse();
    let min = args.min_mb * 1024 * 1024;
    let mut hits: Vec<(u64, String)> = WalkDir::new(&args.path)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter_map(|e| e.metadata().ok().map(|m| (m.len(), e.path().display().to_string())))
        .filter(|(len, _)| *len >= min)
        .collect();
    hits.sort_by(|a, b| b.0.cmp(&a.0));
    for (len, path) in hits {
        println!("{:>8} MB  {}", len / 1_048_576, path);
    }
}
```
Build with `cargo build --release`. See [[Rust for App Developers]].

### Node: no dependencies
Not run — check before use.
```js
#!/usr/bin/env node
// bin/bigfiles.js
import { parseArgs } from "node:util";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { "min-mb": { type: "string", default: "100" } },
});
const min = Number(values["min-mb"]) * 1024 * 1024;

for (const entry of await readdir(positionals[0] ?? ".", { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const full = join(entry.parentPath ?? entry.path, entry.name);
  const { size } = await stat(full).catch(() => ({ size: 0 }));
  if (size >= min) console.log(`${String(Math.floor(size / 1048576)).padStart(8)} MB  ${full}`);
}
```
```json
{ "name": "bigfiles", "version": "1.0.0", "type": "module", "bin": { "bigfiles": "bin/bigfiles.js" } }
```

---

## CLI design rules (what users and scripts expect)

| Rule | Detail |
|---|---|
| Exit codes | 0 success, 1 "ran fine but nothing found / check failed", 2 bad usage, other non-zero = errors. Document them |
| Streams | Results to stdout, progress and errors to stderr, so `bigfiles C:\ > list.txt` stays clean |
| Machine output | `--json` (or `--format json`) with a stable schema; never mix log lines into it |
| Colour | Only when stdout is a terminal (`Console.IsOutputRedirected`), and off when `NO_COLOR` is set |
| Dangerous actions | Dry run by default, `--apply` or `--yes` to act (see [[File Utilities Build Guide]]) |
| Help | `--help` on every command, examples in the help text, `--version` |
| Config | Flags > environment variables > config file in `%APPDATA%\YourTool\config.json` |
| Completion | System.CommandLine supports tab completion through `dotnet-suggest` (from memory); clap has `clap_complete` |
| Speed | Startup matters if run in loops: AOT or Rust; avoid JIT .NET and Node for hot paths |

## Testing
- Test the **core library** with unit tests ([[Unit Testing in .NET]]).
- Test the CLI end to end by calling `root.Parse(new[] { "scan", tempDir, "--json" }).Invoke()` with redirected `Console.Out`, or by running the built exe and checking exit code and stdout. Snapshot the JSON with [[Snapshot Testing with Verify]].
- Test paths with spaces, Unicode names, long paths (`\\?\`) and an unreadable folder.

---

## Package and publish

| Channel | How | Notes |
|---|---|---|
| **GitHub Releases** | Attach `bigfiles-win-x64.zip` with a SHA256 | Every other channel points at these files |
| **winget** | `winget install wingetcreate`, `wingetcreate new <installer-url>`, `winget validate <manifest-dir>`, then `wingetcreate submit <manifest-dir>` | Search `winget search bigfiles` first. A PR goes to `microsoft/winget-pkgs`, gets automated validation and safety checks, and may get a manual review. For updates use `wingetcreate update` in CI |
| **Scoop** | Host your own bucket: any git repo of JSON manifests. Users run `scoop bucket add you <repo-url>` | Add `checkver` and `autoupdate` so `checkver.ps1 -u` rewrites the manifest for new releases. Template repos auto-update via GitHub Actions, and the `scoop-bucket` topic lists you on scoop.sh |
| **npm** | `npm publish` | Node CLIs. `npm i -g bigfiles` or `npx bigfiles` |
| **dotnet tool** | `<PackAsTool>true</PackAsTool>` + `<ToolCommandName>bigfiles</ToolCommandName>`, then `dotnet pack` and `dotnet nuget push` | `dotnet tool install -g BigFiles` |
| **cargo** | `cargo publish` | `cargo install bigfiles`. Rust devs only |

Example Scoop manifest (`bucket/bigfiles.json`, placeholder URLs):
```json
{
  "version": "1.2.0",
  "description": "List files over a size limit",
  "homepage": "https://github.com/you/bigfiles",
  "license": "MIT",
  "url": "https://github.com/you/bigfiles/releases/download/v1.2.0/bigfiles-win-x64.zip",
  "hash": "<sha256 of the zip>",
  "bin": "bigfiles.exe",
  "checkver": "github",
  "autoupdate": {
    "url": "https://github.com/you/bigfiles/releases/download/v$version/bigfiles-win-x64.zip"
  }
}
```

Release workflow sketch (tag `v1.2.0` to build and attach the zip):

Not run — check before use.
```yaml
# .github/workflows/release.yml
name: release
on:
  push:
    tags: ["v*"]
jobs:
  build:
    runs-on: windows-latest
    permissions: { contents: write }
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with: { dotnet-version: "10.0.x" }
      - run: dotnet publish src/BigFiles.Cli -c Release -r win-x64 -p:PublishAot=true -o out
      - run: Compress-Archive -Path out/bigfiles.exe -DestinationPath bigfiles-win-x64.zip
        shell: pwsh
      - run: (Get-FileHash bigfiles-win-x64.zip -Algorithm SHA256).Hash > bigfiles-win-x64.zip.sha256
        shell: pwsh
      - uses: softprops/action-gh-release@v2
        with:
          files: |
            bigfiles-win-x64.zip
            bigfiles-win-x64.zip.sha256
```
Add a signing step before zipping ([[Code Signing and SmartScreen]]). Unsigned CLIs from package managers still trip SmartScreen and AV ([[Antivirus False Positives]]).

## Updates
- Package managers handle updates: `winget upgrade bigfiles`, `scoop update bigfiles`, `npm update -g`, `dotnet tool update -g`.
- Optional: a `bigfiles --check-update` that calls the GitHub Releases API (`/repos/you/bigfiles/releases/latest`) and prints a hint. Don't self-replace the exe if it was installed by a package manager. See [[Auto-Update Options]].
- Version with SemVer and keep a `CHANGELOG.md` ([[Versioning, Changelogs and Release Notes]]).

---

## Monetise
CLIs are hard to sell alone, because the audience expects open source. Working models:
- **Open-core.** The CLI is free and the GUI or tray app on top is paid ([[Free vs Pro Feature Splits]]).
- **Paid licence for commercial use.** Free for personal use, key required at companies.
- **Sponsorships** (GitHub Sponsors) once people depend on it.
- **SaaS-backed CLI.** Free CLI, paid hosted feature (sync, reports).

---

## Feature ideas for this type
1. **`dupes`**: hash-based duplicate finder with safe "move to Recycle Bin". Shares an engine with [[File Utilities Build Guide]].
2. **`imgfit`**: batch-resize and convert images (WebP/AVIF) for store screenshots and web pages, with a `--dry-run` preview.
3. **`totp`**: a CLI 2FA code generator that copies the current code to the clipboard with auto-clear ([[TOTP Authenticator Build Guide]], [[Secure Clipboard and Auto-Clear]]).
4. **`steamtop`**: most-played Steam games and install sizes ([[Steam Tools Build Guide]]).
5. **`shot`**: screenshot a window or region to file or clipboard ([[Screen Capture and Recording Tools Build Guide]]).
6. **`clipwatch`**: prints clipboard changes as JSON lines for piping into other tools ([[Clipboard Managers Build Guide]]).
7. **`relnotes`**: drafts release notes from git commits since the last tag.
8. **`winver-check`**: reports Windows build, GPU driver versions and HDR state for support tickets.
9. **`obsctl`**: switch OBS scenes or start recording over obs-websocket from scripts ([[Stream Deck and OBS Plugins Build Guide]]).
10. **`appicon`**: generates every icon size (ico, png, store assets) from one SVG.

## Good existing examples to study
- **ripgrep** and **fd** (Rust): speed, sane defaults, `.gitignore` awareness.
- **GitHub CLI (`gh`)**: subcommand design, `--json` with field selection.
- **winget** itself: Windows-native argument style and output.
- **bat** and **zoxide**: polish and shell integration.
- **Spectre.Console** samples: rich .NET terminal UI.

## Worked example
**Build a small real one end to end: `relnotes`, a Native AOT CLI that drafts release notes from git commits since the last tag.** You will use it on every release of your own apps, it has a clean engine/CLI split, and it shows the AOT-safe JSON pattern.

1. Scaffold `Relnotes.Core` (engine), `Relnotes.Cli` and `Relnotes.Core.Tests` exactly as in the folder layout above.
2. The engine takes commit lines in and returns grouped sections out. It never touches the console or runs git, so it is trivially testable.
3. The CLI runs `git`, calls the engine, prints Markdown by default or JSON with `--json`.
4. Publish with `PublishAot=true`, check for trim warnings, zip, hash, release, then `wingetcreate new`.

Not run — check before use.
```csharp
// src/Relnotes.Core/Notes.cs
namespace Relnotes.Core;

public sealed record Entry(string Type, string? Scope, string Text, string Sha);
public sealed record Section(string Title, IReadOnlyList<Entry> Entries);

public static class Notes
{
    static readonly (string Type, string Title)[] Order =
        [("feat", "New"), ("fix", "Fixed"), ("perf", "Faster"), ("other", "Other changes")];

    // Input lines look like "<sha>\t<subject>" (from git log --format=%h%x09%s)
    public static IReadOnlyList<Section> Build(IEnumerable<string> lines, bool includeChores = false)
    {
        var entries = new List<Entry>();
        foreach (var line in lines)
        {
            var tab = line.IndexOf('\t');
            if (tab <= 0) continue;
            var sha = line[..tab];
            var subject = line[(tab + 1)..].Trim();
            var m = System.Text.RegularExpressions.Regex.Match(subject, @"^(\w+)(?:\(([^)]+)\))?!?:\s*(.+)$");
            var type = m.Success ? m.Groups[1].Value.ToLowerInvariant() : "other";
            if (!includeChores && type is "chore" or "ci" or "docs" or "test" or "build") continue;
            if (type is not ("feat" or "fix" or "perf")) type = "other";
            entries.Add(new Entry(type, m.Success && m.Groups[2].Success ? m.Groups[2].Value : null,
                                  m.Success ? m.Groups[3].Value : subject, sha));
        }
        return Order.Select(o => new Section(o.Title, entries.Where(e => e.Type == o.Type).ToList()))
                    .Where(s => s.Entries.Count > 0).ToList();
    }

    public static string ToMarkdown(string version, IReadOnlyList<Section> sections)
    {
        var sb = new System.Text.StringBuilder($"## {version}\n");
        foreach (var s in sections)
        {
            sb.Append($"\n### {s.Title}\n");
            foreach (var e in s.Entries)
                sb.Append($"- {(e.Scope is null ? "" : $"**{e.Scope}:** ")}{e.Text} ({e.Sha})\n");
        }
        return sb.ToString();
    }
}
```

Not run — check before use.
```csharp
// src/Relnotes.Cli/Program.cs
using System.CommandLine;
using System.Diagnostics;
using System.Text.Json;
using System.Text.Json.Serialization;
using Relnotes.Core;

var fromOpt = new Option<string?>("--from") { Description = "Start ref (default: latest tag)" };
var versionOpt = new Option<string>("--version-label") { Description = "Heading", DefaultValueFactory = _ => "Unreleased" };
var jsonOpt = new Option<bool>("--json") { Description = "Machine-readable output" };
var choresOpt = new Option<bool>("--include-chores") { Description = "Keep chore/ci/docs commits" };

var root = new RootCommand("relnotes - draft release notes from git history");
root.Options.Add(fromOpt); root.Options.Add(versionOpt); root.Options.Add(jsonOpt); root.Options.Add(choresOpt);

root.SetAction(async (pr, ct) =>
{
    var from = pr.GetValue(fromOpt) ?? (await Git("describe --tags --abbrev=0", ct)).Trim();
    var range = string.IsNullOrEmpty(from) ? "HEAD" : $"{from}..HEAD";
    var log = await Git($"log {range} --no-merges --format=%h%x09%s", ct);
    var sections = Notes.Build(log.Split('\n', StringSplitOptions.RemoveEmptyEntries), pr.GetValue(choresOpt));
    if (sections.Count == 0) { Console.Error.WriteLine($"No commits in {range}"); return 1; }

    if (pr.GetValue(jsonOpt))
        Console.WriteLine(JsonSerializer.Serialize(sections, CliJson.Default.IReadOnlyListSection));
    else
        Console.Write(Notes.ToMarkdown(pr.GetValue(versionOpt)!, sections));
    return 0;
});

return await root.Parse(args).InvokeAsync();

static async Task<string> Git(string arguments, CancellationToken ct)
{
    var psi = new ProcessStartInfo("git", arguments)
        { RedirectStandardOutput = true, RedirectStandardError = true, UseShellExecute = false,
          StandardOutputEncoding = System.Text.Encoding.UTF8 };
    using var p = Process.Start(psi) ?? throw new InvalidOperationException("git not found on PATH");
    var outTask = p.StandardOutput.ReadToEndAsync(ct);
    var errTask = p.StandardError.ReadToEndAsync(ct);   // drain stderr so git never blocks
    await p.WaitForExitAsync(ct);
    return p.ExitCode == 0 ? await outTask : "";        // "no tags yet" is not fatal
}

[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(IReadOnlyList<Section>))]
partial class CliJson : JsonSerializerContext { }
```

Not run — check before use.
```csharp
// tests/Relnotes.Core.Tests/NotesTests.cs
using Relnotes.Core;
using Xunit;

public class NotesTests
{
    [Fact]
    public void Groups_conventional_commits_and_drops_chores()
    {
        var s = Notes.Build(["a1\tfeat(tray): add profile hotkeys", "b2\tfix: crash on resume",
                             "c3\tchore: bump deps", "d4\tTweak wording"]);
        Assert.Equal(["New", "Fixed", "Other changes"], s.Select(x => x.Title));
        Assert.Equal("tray", s[0].Entries[0].Scope);
    }
}
```

Ship it:

Not run — check before use.
```powershell
dotnet test
dotnet publish src/Relnotes.Cli -c Release -r win-x64 -p:PublishAot=true -p:AssemblyName=relnotes -o out
# any IL2026/IL3050 warning in that output means something will break at runtime under AOT - fix it, don't suppress it
relnotes --version-label v1.4.0 > notes.md      # paste into the GitHub release
git tag v1.0.0; git push --tags                  # the release workflow above builds and attaches the zip
wingetcreate new https://github.com/you/relnotes/releases/download/v1.0.0/relnotes-win-x64.zip
```
Exit codes: 0 notes written, 1 no commits in range, 2 bad usage (System.CommandLine's default for parse errors). The engine split means a WPF "release helper" window or a GitHub Action can reuse `Relnotes.Core` unchanged.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Start-up | `--help` and `--version` under 50 ms (AOT/Rust/Go) or under 200 ms (Node); no network on start |
| Help | Every command has a one-line description, an **Examples** section, and grouped flags; `tool help <cmd>` and `tool <cmd> --help` both work |
| Errors | Say what failed, why, and the fix: `error: config file not found at ~/.config/tool/config.toml (run 'tool init')`; no stack traces unless `--verbose`/`DEBUG=1` |
| Output | Human output aligned and coloured only on a TTY; `--json` (stable schema, documented) and `--quiet`; progress bars only on stderr and only on a TTY |
| Exit codes | Documented; Ctrl+C exits 130 after cleaning temp files; partial failure distinguishable from total failure |
| Config | Flags > env vars (`TOOL_*`) > project config > user config; config paths follow the OS (`%APPDATA%`, `~/Library/Application Support`, `$XDG_CONFIG_HOME`) |
| Safety | Destructive commands dry-run by default or prompt; `--yes` for scripts; never prompt when stdin is not a TTY (fail with a clear message instead) |
| Shell integration | Completions for PowerShell, bash, zsh and fish (`tool completions <shell>`); works in Windows Terminal, cmd, PowerShell 5.1 and 7 |
| Distribution | One-line install per OS (winget, Scoop, Homebrew, npm/cargo, curl script with checksum); signed Windows binaries; ARM64 builds |
| Updates | Polite update notice at most once a day, suppressible (`TOOL_NO_UPDATE_CHECK=1`), never self-replaces a package-manager install |
| Telemetry | Off by default or clearly announced on first run with a one-command opt-out; never sends paths or arguments |

## What the best CLIs do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Instant, correct defaults (respects `.gitignore`, smart case) | ripgrep, fd | Most users never read flags; defaults are the UX |
| `--json` plus field selection / templating | gh (`--json name,url --jq`), kubectl `-o jsonpath` | Scriptability turns users into integrators |
| Browser/device-code login with tokens in the OS keychain | gh, Stripe CLI, Vercel CLI | No secrets pasted into terminals or dotfiles |
| Interactive prompts when a TTY, flags when scripted | Vercel, create-* scaffolders, gh | Same command, both audiences |
| Typo suggestions ("did you mean 'status'?") | git, cargo | Small kindness, big perceived quality |
| Rich but quiet output (spinners, tables) that degrades in CI | uv, pnpm, Docker | Detect `CI=true` and no-TTY |
| Extremely fast installs/updates | uv, Bun | Speed becomes the marketing |
| Plugin/extension commands (`tool-foo` on PATH → `tool foo`) | git, gh extensions, cargo | Ecosystem without core bloat |
| Self-documenting man pages and completions | ripgrep (`--generate`), clap_mangen | Polished packaging for Linux distros |
| Local webhook forwarding / dev servers | Stripe CLI (`stripe listen`), ngrok | CLIs that unlock a developer workflow get adopted fast |

## Error messages, typos and Ctrl+C (C#)
Not run — check before use.
```csharp
// Typo suggestion with Levenshtein distance — call when a subcommand is unknown
static string? Suggest(string input, IEnumerable<string> commands) =>
    commands.Select(c => (c, d: Distance(input, c))).Where(x => x.d <= 2).OrderBy(x => x.d).Select(x => x.c).FirstOrDefault();

static int Distance(string a, string b)
{
    var d = new int[a.Length + 1, b.Length + 1];
    for (int i = 0; i <= a.Length; i++) d[i, 0] = i;
    for (int j = 0; j <= b.Length; j++) d[0, j] = j;
    for (int i = 1; i <= a.Length; i++)
    for (int j = 1; j <= b.Length; j++)
        d[i, j] = Math.Min(Math.Min(d[i - 1, j] + 1, d[i, j - 1] + 1), d[i - 1, j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1));
    return d[a.Length, b.Length];
}

// Ctrl+C: cancel cooperatively, clean up, exit 130
using var cts = new CancellationTokenSource();
Console.CancelKeyPress += (_, e) => { e.Cancel = true; cts.Cancel(); };   // keep the process alive to clean up
try { return await RunAsync(args, cts.Token); }
catch (OperationCanceledException) { Console.Error.WriteLine("Cancelled."); return 130; }
catch (UserFacingException ex) { Console.Error.WriteLine($"error: {ex.Message}"); if (ex.Hint is not null) Console.Error.WriteLine($"hint: {ex.Hint}"); return ex.ExitCode; }

sealed class UserFacingException(string message, string? hint = null, int exitCode = 1) : Exception(message)
{ public string? Hint { get; } = hint; public int ExitCode { get; } = exitCode; }
static Task<int> RunAsync(string[] a, CancellationToken ct) => Task.FromResult(0); // your command dispatch
```
Rule of thumb: every `catch` that reaches the user either becomes a `UserFacingException` with a hint, or is a bug that prints "unexpected error, please report" plus a log path.

## Prompts that are script-safe
Not run — check before use.
```csharp
// NuGet: Spectre.Console (works with AOT for prompts and tables, check trimming warnings)
using Spectre.Console;

static string ResolveName(string? flagValue)
{
    if (flagValue is not null) return flagValue;
    if (Console.IsInputRedirected || Environment.GetEnvironmentVariable("CI") is "true" or "1")
        throw new UserFacingException("--name is required in non-interactive mode", "pass --name <value>", 2);
    return AnsiConsole.Prompt(new TextPrompt<string>("Project [green]name[/]?").Validate(n =>
        n.Length is > 0 and < 64 ? ValidationResult.Success() : ValidationResult.Error("1-63 characters")));
}
```

## Cross-platform release matrix
A store-ready CLI ships for Windows x64/ARM64, macOS ARM64/x64, Linux x64/ARM64 (glibc and musl if Rust). Tools that generate the whole pipeline: **cargo-dist** (Rust: builds, installers, Homebrew formula, shell/PowerShell install scripts), **GoReleaser** (Go and others), and for .NET a matrix like the one below.

Not run — check before use.
```yaml
# .github/workflows/release.yml (.NET Native AOT; AOT cannot cross-compile OS, so build on each OS)
jobs:
  build:
    strategy:
      matrix:
        include:
          - { os: windows-latest, rid: win-x64,     ext: .exe }
          - { os: windows-latest, rid: win-arm64,   ext: .exe }
          - { os: macos-latest,   rid: osx-arm64,   ext: "" }
          - { os: ubuntu-latest,  rid: linux-x64,   ext: "" }
          - { os: ubuntu-24.04-arm, rid: linux-arm64, ext: "" }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with: { dotnet-version: "10.0.x" }
      - run: dotnet publish src/Tool.Cli -c Release -r ${{ matrix.rid }} -p:PublishAot=true -o out
      - uses: actions/upload-artifact@v4
        with: { name: tool-${{ matrix.rid }}, path: out/tool${{ matrix.ext }} }
```
Runner labels (`ubuntu-24.04-arm`, `macos-latest` being ARM64) are as remembered for 2025–2026 (**unverified**). macOS binaries need signing and notarisation to avoid Gatekeeper warnings when downloaded by browser (Homebrew installs avoid the quarantine flag for formulae, from memory). See [[Mac and Linux Versions of Desktop Tools]].

## Homebrew tap (macOS/Linux)
Not run — check before use.
```ruby
# homebrew-tap/Formula/bigfiles.rb  (repo name must start with "homebrew-")
class Bigfiles < Formula
  desc "List files over a size limit"
  homepage "https://github.com/you/bigfiles"
  version "1.2.0"
  on_macos do
    on_arm do
      url "https://github.com/you/bigfiles/releases/download/v1.2.0/bigfiles-osx-arm64.tar.gz"
      sha256 "<sha256>"
    end
  end
  on_linux do
    on_intel do
      url "https://github.com/you/bigfiles/releases/download/v1.2.0/bigfiles-linux-x64.tar.gz"
      sha256 "<sha256>"
    end
  end
  def install
    bin.install "bigfiles"
    generate_completions_from_executable(bin/"bigfiles", "completions")  # if your CLI prints completions (from memory)
  end
  test do
    assert_match version.to_s, shell_output("#{bin}/bigfiles --version")
  end
end
```
Users run `brew install you/tap/bigfiles`. Update the formula from CI on each release.

## Second worked example: a SaaS CLI with browser login (TypeScript, Node 22)
A different kind of project: the companion CLI for a web/SaaS product (deploys, logs, API calls), like the Stripe or Vercel CLIs. Key parts: OAuth **device authorization** login, token in the OS keychain, `--json` everywhere, and a single-file binary build.

Not run — check before use.
```ts
// src/cli.ts — npm i @napi-rs/keyring ; run with: npx tsx src/cli.ts <command>
import { parseArgs } from "node:util";
import { Entry } from "@napi-rs/keyring";            // OS keychain: Windows Credential Manager, macOS Keychain, libsecret
import { setTimeout as sleep } from "node:timers/promises";

const API = process.env.ACME_API ?? "https://api.acme.example";
const CLIENT_ID = "acme-cli";                        // public client: no secret in the binary
const keyring = new Entry("acme-cli", "default");
const isTTY = process.stdout.isTTY;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { json: { type: "boolean" }, help: { type: "boolean", short: "h" } },
});

async function login() {
  // RFC 8628 device authorization grant
  const start = await (await fetch(`${API}/oauth/device/code`, { method: "POST", body: new URLSearchParams({ client_id: CLIENT_ID, scope: "deploy logs" }) })).json();
  console.error(`Open ${start.verification_uri_complete ?? start.verification_uri} and confirm code ${start.user_code}`);
  if (isTTY) { const { default: open } = await import("open").catch(() => ({ default: null as any })); open?.(start.verification_uri_complete ?? start.verification_uri); }
  let interval = (start.interval ?? 5) * 1000;
  const deadline = Date.now() + start.expires_in * 1000;
  while (Date.now() < deadline) {
    await sleep(interval);
    const r = await fetch(`${API}/oauth/token`, { method: "POST", body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:device_code", device_code: start.device_code, client_id: CLIENT_ID }) });
    const body = await r.json();
    if (r.ok) { keyring.setPassword(JSON.stringify(body)); console.error("Logged in."); return 0; }
    if (body.error === "authorization_pending") continue;
    if (body.error === "slow_down") { interval += 5000; continue; }
    console.error(`error: login failed (${body.error})`); return 1;
  }
  console.error("error: login timed out"); return 1;
}

async function api(path: string) {
  const raw = keyring.getPassword();
  if (!raw) { console.error("error: not logged in\nhint: run 'acme login'"); process.exit(4); }
  const r = await fetch(`${API}${path}`, { headers: { authorization: `Bearer ${JSON.parse(raw).access_token}`, "user-agent": "acme-cli/1.0" } });
  if (r.status === 401) { console.error("error: session expired\nhint: run 'acme login'"); process.exit(4); }
  if (!r.ok) { console.error(`error: API returned ${r.status}`); process.exit(1); }
  return r.json();
}

async function projects() {
  const list = (await api("/v1/projects")) as { id: string; name: string; updatedAt: string }[];
  if (values.json) { process.stdout.write(JSON.stringify(list) + "\n"); return 0; }
  const w = Math.max(4, ...list.map((p) => p.name.length));
  for (const p of list) console.log(`${p.name.padEnd(w)}  ${p.id}  ${new Date(p.updatedAt).toLocaleString()}`);
  return 0;
}

const commands: Record<string, () => Promise<number>> = { login, projects, logout: async () => { keyring.deletePassword(); return 0; } };
const cmd = positionals[0];
if (!cmd || values.help) { console.log("Usage: acme <login|logout|projects> [--json]\n\nExamples:\n  acme login\n  acme projects --json | jq '.[].name'"); process.exit(cmd ? 0 : 2); }
if (!commands[cmd]) { console.error(`error: unknown command '${cmd}'`); process.exit(2); }
process.exit(await commands[cmd]());
```
Packaging options for a Node CLI: npm (`"bin": { "acme": "dist/cli.js" }`, needs Node installed), or a single executable with **Node SEA**, **`bun build --compile`** or **`deno compile`** for winget/Homebrew/Scoop (native addons such as the keyring module need per-platform handling). Never print the token; `acme whoami` should show the account, not the secret. Backend side of the device flow: [[Auth Protocols OAuth OIDC JWT and Passkeys]].

## Common AI mistakes on CLIs
1. **Printing progress or logs to stdout**, breaking `--json` and pipes.
2. **Colour codes when piped** or when `NO_COLOR` is set.
3. **Interactive prompts in CI**, hanging the pipeline forever.
4. **Secrets as flags** (`--token abc`), which land in shell history and process lists. Use env vars, stdin, or the keychain.
5. **Exit code 0 on failure**, so scripts carry on after errors.
6. **Hard-coded `\` paths or `%APPDATA%`** in a tool that also ships for macOS/Linux.
7. **Reflection-heavy JSON with Native AOT** (trim warnings ignored), crashing at runtime. Use source-generated `JsonSerializerContext`.
8. **Self-updating a binary installed by winget/Homebrew/Scoop.**
9. **Unbounded parallelism** on file scans (thousands of concurrent tasks), thrashing HDDs.
10. **No `--version`**, making bug reports useless.

---

## Pitfalls
- **Exit codes ignored.** Scripts and CI rely on them. Never return 0 on failure.
- **Mixing logs into stdout** breaks piping and `--json`.
- **Windows quoting and paths.** Test spaces, Unicode and long paths. Don't assume a UTF-8 console on older setups; set `Console.OutputEncoding = Encoding.UTF8` if you print non-ASCII.
- **Native AOT trims reflection.** JSON, DI and `dynamic` need source generators.
- **winget installs need a real installer or a portable zip.** A bare exe works as "portable", but `InstallerType` must match.
- **Slow startup.** Node and JIT .NET add hundreds of milliseconds; use AOT or Rust for tools run in loops.
- **Self-updaters fighting package managers.** Detect how you were installed.
- **Prompts without TTY checks** hang CI; fail fast with a "use --flag" hint.
- **Secrets in argv** are visible to other processes and history.
- **AOT cross-OS builds** are not supported; build each OS on its own runner.
- **macOS quarantine** on browser-downloaded binaries; sign and notarise or distribute via Homebrew.

## Checklist
- [ ] `--help`, `--version`, examples in help
- [ ] Exit codes documented; stdout/stderr separated; `--json` stable
- [ ] Dry run by default for anything destructive
- [ ] Tests for core and for the CLI surface
- [ ] AOT build trims cleanly (no warnings ignored)
- [ ] Signed exe, zip, SHA256 on GitHub Releases
- [ ] winget/Scoop manifests updated from CI
- [ ] Helpful errors with hints; typo suggestions for commands
- [ ] Ctrl+C exits 130 and cleans up
- [ ] Completions for PowerShell, bash, zsh, fish
- [ ] Builds for win-x64, win-arm64, osx-arm64, linux-x64 (and linux-arm64)
- [ ] Credentials in the OS keychain, never in argv or plain config

## Quick reference
| Task | Command |
|---|---|
| New .NET CLI | `dotnet new console -n Tool && dotnet add package System.CommandLine` |
| AOT publish | `dotnet publish -c Release -r win-x64 -p:PublishAot=true` |
| Rust release | `cargo build --release` |
| winget new / update | `wingetcreate new <url>` / `wingetcreate update <id> -u <url> -v <ver> --submit` |
| Validate winget | `winget validate <dir>` |
| Pack dotnet tool | `dotnet pack -c Release` then `dotnet nuget push *.nupkg -k $env:NUGET_KEY -s https://api.nuget.org/v3/index.json` |

## FAQ
**System.CommandLine, Spectre.Console.Cli or hand-rolled parsing?**
System.CommandLine 2.0 for standard tools (help, completion, AOT-friendly). Spectre.Console.Cli when the output is rich tables and prompts. Hand-rolled only for a two-flag personal script.

**Does Native AOT work with everything?**
No. Reflection-heavy code (`dynamic`, reflection-based JSON, some DI and ORMs) breaks or warns. Use source-generated JSON as in the worked example and treat every trim warning as a bug. Cross-OS AOT builds need the target OS (build win-x64 on Windows, linux-x64 on Linux).

**How big is an AOT exe?**
Roughly 1–5 MB for a small tool, versus about 70 MB for a self-contained JIT build (**unverified** exact sizes; check your own `out` folder).

**What does winget cost and how long does review take?**
Free. A PR to `microsoft/winget-pkgs` runs automated validation and usually merges in hours to a couple of days; unsigned or AV-flagged binaries get held up.

**Should my CLI update itself?**
Only if installed from a zip by hand. If winget, Scoop, npm or `dotnet tool` installed it, print an update hint and let the package manager do it ([[Auto-Update Options]]).

**How do I handle secrets like API tokens?**
Read from an environment variable (`Environment.GetEnvironmentVariable("RELNOTES_TOKEN")`) or the Windows Credential Manager. Never accept a token as a plain flag that lands in shell history, and never log it.

**Can I sell a CLI?**
Rarely on its own. Open-core (free CLI, paid GUI), a commercial-use licence or a paid hosted feature work better; see Monetise above.

**How do I support ARM64 Windows?**
Publish `-r win-arm64` as a second artefact and list both in the winget manifest; AOT supports it.
**How should a CLI log in to a web service?**
The OAuth device authorization grant (RFC 8628) or a localhost redirect, with the token stored in the OS keychain. Never ask users to paste passwords into the terminal.

**Node, Go, Rust or .NET for a new CLI?**
Rust or Go for tiny, fast, cross-platform binaries; .NET Native AOT if the engine is already C#; Node/Bun when the audience is web developers who already have Node, or when sharing code with a web app.

**How do I add shell completions?**
clap: `clap_complete`; System.CommandLine: its completion support (`dotnet-suggest`, from memory); Node: a `completions` command that prints a script for each shell. Ship them in Homebrew/Scoop manifests where possible.

---

## Unverified / changes fast
- System.CommandLine latest patch version and exact GA date (NuGet showed 2.0.13/2.0.14; a secondary source dates GA to 2025-11).
- `dotnet-suggest` completion status with 2.0. `wingetcreate update` flag names (check `wingetcreate update --help`).
- GitHub Action versions in the workflow (`@v4`, `@v2`) — check for newer majors.
- GitHub Actions runner labels for ARM64 Linux/macOS; Homebrew `generate_completions_from_executable` helper.
- `@napi-rs/keyring` API; Node SEA maturity; Spectre.Console AOT compatibility.

## Real-world references
- [[Template - .NET CLI Tool]] — the AI Build Kit starter this guide maps to.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — signing and release steps to bolt on.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — ripgrep, gh and other CLIs worth reading.
- [[Cookbook - CSharp Everyday Tasks]] — process, file and JSON snippets used by most CLIs.
- System.CommandLine docs: https://learn.microsoft.com/dotnet/standard/commandline/
- Native AOT deployment: https://learn.microsoft.com/dotnet/core/deploying/native-aot/
- Command Line Interface Guidelines: https://clig.dev/

## Sources
- https://nuget.org/packages/System.CommandLine — 2.0 stable package versions (checked 2026-11).
- https://learn.microsoft.com/dotnet/api/system.commandline.command.setaction — `SetAction` API.
- https://learn.microsoft.com/en-us/dotNET/standard/commandline/how-to-parse-and-invoke — parse/invoke model.
- https://skills.sh/wshaddix/dotnet-skills/dotnet-system-commandline — secondary: GA date, discontinued packages.
- https://learn.microsoft.com/windows/package-manager/package/repository — winget submission and validation.
- https://www.github.com/microsoft/winget-create — wingetcreate commands.
- https://github.com:443/ScoopInstaller/Scoop/wiki/Creating-an-app-manifest — Scoop manifest format.
- https://raw.githubusercontent.com/wiki/ScoopInstaller/Scoop/App-Manifest-Autoupdate.md — `checkver` / `autoupdate`.
- https://github.com:443/ScoopInstaller/Scoop/wiki/Buckets — custom buckets and the `scoop-bucket` topic.
- https://clig.dev/ — Command Line Interface Guidelines (output, errors, interactivity; from memory, not re-fetched 2026-12-01).
- https://www.rfc-editor.org/rfc/rfc8628 — OAuth 2.0 Device Authorization Grant.
- https://docs.brew.sh/Formula-Cookbook — Homebrew formulae and taps (from memory).
- https://opensource.axo.dev/cargo-dist/ — cargo-dist release automation (from memory).

## Related
- [[File Utilities Build Guide]] — an engine that ships as CLI + GUI
- [[Automation Scripts and When to Graduate]] — when a script becomes a CLI
- [[Packaging and Installers]] · [[Code Signing and SmartScreen]] · [[Antivirus False Positives]] · [[Auto-Update Options]]
- [[Native Interop - P-Invoke, C++ and Native AOT]] · [[Rust for App Developers]] · [[Terminal and PowerShell Productivity]]
- [[App Types Playbook MOC]]
