---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, file-utilities]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build safe Windows file utilities (bulk renamers, organisers, duplicate finders, disk-usage and search tools): the plan-check-preview-undo-apply design, a complete regex renamer with undo, reserved-name checks, a hash-based duplicate finder, a debounced Downloads watcher, Recycle Bin deletes, and packaging."
use-when: ["building a bulk renamer, organiser or duplicate finder", "designing preview and undo for file operations", "watching a folder and sorting new files", "deleting files safely to the Recycle Bin", "handling long paths, reserved names and OneDrive placeholders"]
stack: [csharp, dotnet, wpf, winui3, rust, filesystemwatcher, sqlite]
level: intermediate
---

# File Utilities Build Guide

> [!summary] TL;DR
> - File tools act on many files at once, so **safety is the product**: scan → **plan** (old → new) → **check** conflicts → **preview** → write **undo log** → **apply** → undo button.
> - **Delete to the Recycle Bin** by default; never permanently unless the user explicitly chooses it.
> - Handle explicitly: collisions inside the plan, existing targets, **reserved names** (`CON`, `NUL`, `COM1`, trailing dot/space), **case-only renames** (two-phase via a temp name), long paths, files in use, junctions/symlinks, OneDrive placeholders.
> - Engine as a UI-free **library + CLI**, GUI (WPF/WinUI with a virtualised list) on top.
> - **Sign it.** "Unknown exe renaming thousands of files" looks like ransomware to behavioural AV.

## Use this note when
- You're building a renamer, Downloads/screenshot/clip organiser, duplicate finder, disk visualiser or fast search.
- Wrong note? Script-sized versions are in [[Automation Scripts and When to Graduate]]; CLI packaging is in [[CLI Tools Build Guide]]; adding a right-click menu entry is [[Windows Shell Extensions and Context Menus Build Guide]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| Tool type | Core technique |
|---|---|
| Bulk renamer | Regex/token templates → plan → preview → two-phase apply |
| Organiser | `FileSystemWatcher` + rules + debounce + periodic rescan |
| Duplicate finder | Group by size → hash (full or partial then full) → choose keeper |
| Similar images | Perceptual hash (aHash/dHash/pHash), Hamming distance |
| Disk usage | Parallel enumeration, treemap; MFT reading is fastest but admin-only |
| Search at scale | Own index (SQLite FTS5), NTFS USN journal, or integrate voidtools Everything (SDK/IPC, from memory, **unverified**) |
| Explorer integration | Windows 11 context menu needs `IExplorerCommand` + package identity ([[Windows Shell Extensions and Context Menus Build Guide]]) |

## Stack
- **Engine:** C# (.NET 10) or Rust library with no UI, also exposed as a CLI.
- **UI:** WPF or WinUI 3 with a **virtualised** list; tens of thousands of rows must scroll smoothly ([[Performance and App Size]]).
- **State:** undo logs as JSON next to the operation, or SQLite for history ([[Local Data Storage and Encryption]]).

## Folder layout
```text
Renamer/
  src/Renamer.Core/     # Planner, Checks, Applier, UndoLog, NameRules
  src/Renamer.Cli/      # the example below
  src/Renamer.App/      # WPF: preview grid, presets, undo history
  tests/Renamer.Core.Tests/   # temp-folder tests for every edge case
```

---

## The safety design (do this before any feature)

```mermaid
flowchart LR
    Scan[Scan files] --> Plan[Build a plan:<br/>old path to new path]
    Plan --> Check{Conflicts?<br/>duplicates, exists,<br/>invalid names, too long}
    Check -- yes --> Show[Show them, block apply]
    Check -- no --> Preview[Preview table]
    Preview --> Apply[Apply, writing an undo log first]
    Apply --> Undo[Undo button reads the log]
```
1. **Plan, then apply.** Never rename inside the scan loop.
2. **Detect collisions** inside the plan (two files getting the same name) and against existing files.
3. **Write the undo log before touching anything.** Undo replays it in reverse.
4. **Delete to the Recycle Bin** by default.
5. **Two-phase renames for cycles and case changes** (`a → b`, `b → a`, `photo.JPG → photo.jpg`): rename to a temporary name first.
6. **Per-file errors don't abort silently**: continue, collect, report at the end, and make the undo log reflect only what actually happened.

---

## Minimal working example: regex renamer with preview and undo (C#)

Not run — check before use.
```csharp
// Usage: renamer <folder> <regex> <replacement> [--apply]
//        renamer --undo <folder>
using System.Text.Json;
using System.Text.RegularExpressions;

if (args is ["--undo", var undoDir]) return Undo(undoDir);
if (args.Length < 3) { Console.Error.WriteLine("renamer <folder> <regex> <replacement> [--apply]"); return 2; }

string dir = args[0];
var rx = new Regex(args[1], RegexOptions.IgnoreCase);
string replacement = args[2];
bool apply = args.Contains("--apply");

var plan = Directory.EnumerateFiles(dir)
    .Select(p => (Old: p, New: Path.Combine(dir, rx.Replace(Path.GetFileName(p), replacement))))
    .Where(x => !string.Equals(x.Old, x.New, StringComparison.Ordinal))
    .ToList();

var cmp = StringComparer.OrdinalIgnoreCase;
var problems = new List<string>();
problems.AddRange(plan.GroupBy(x => x.New, cmp).Where(g => g.Count() > 1).Select(g => $"Duplicate target: {g.Key}"));
problems.AddRange(plan.Where(x => File.Exists(x.New) && !plan.Any(y => cmp.Equals(y.Old, x.New)) && !cmp.Equals(x.Old, x.New))
                      .Select(x => $"Already exists: {x.New}"));
problems.AddRange(plan.Select(x => (x.New, Why: NameRules.Problem(Path.GetFileName(x.New))))
                      .Where(x => x.Why is not null)
                      .Select(x => $"Invalid name ({x.Why}): {x.New}"));

foreach (var (o, n) in plan) Console.WriteLine($"{Path.GetFileName(o)}  ->  {Path.GetFileName(n)}");
if (problems.Count > 0) { problems.ForEach(Console.Error.WriteLine); return 1; }
if (!apply) { Console.WriteLine($"{plan.Count} change(s). Re-run with --apply."); return 0; }

// 1) Undo log first. 2) Rename to temp names (handles swaps and case-only changes). 3) Rename to final names.
string logPath = Path.Combine(dir, ".renamer-undo.json");
File.WriteAllText(logPath, JsonSerializer.Serialize(plan.Select(x => new[] { x.Old, x.New })));
var temps = plan.Select(x => (x.Old, Temp: x.Old + ".renaming-" + Guid.NewGuid().ToString("N")[..8], x.New)).ToList();
foreach (var t in temps) File.Move(t.Old, t.Temp);
foreach (var t in temps) File.Move(t.Temp, t.New);
Console.WriteLine($"Renamed {plan.Count} file(s). Undo with: renamer --undo \"{dir}\"");
return 0;

static int Undo(string dir)
{
    string logPath = Path.Combine(dir, ".renamer-undo.json");
    var pairs = JsonSerializer.Deserialize<string[][]>(File.ReadAllText(logPath))!;
    var temps = pairs.Select(p => (Cur: p[1], Temp: p[1] + ".undo-" + Guid.NewGuid().ToString("N")[..8], Orig: p[0])).ToList();
    foreach (var t in temps) File.Move(t.Cur, t.Temp);
    foreach (var t in temps) File.Move(t.Temp, t.Orig);
    File.Delete(logPath);
    Console.WriteLine($"Restored {pairs.Length} file(s).");
    return 0;
}

static class NameRules
{
    private static readonly HashSet<string> Reserved = new(
        new[] { "CON", "PRN", "AUX", "NUL" }
            .Concat(Enumerable.Range(1, 9).Select(i => $"COM{i}"))
            .Concat(Enumerable.Range(1, 9).Select(i => $"LPT{i}")),
        StringComparer.OrdinalIgnoreCase);

    public static string? Problem(string name)
    {
        if (name.Length == 0) return "empty";
        if (name.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0) return "invalid character";
        if (name.EndsWith('.') || name.EndsWith(' ')) return "ends with a dot or space";
        if (Reserved.Contains(name.Split('.')[0])) return "reserved device name";
        if (name.Length > 255) return "longer than 255 characters";
        return null;
    }
}
```
Try `renamer C:\Clips "^Replay_(\d+)" "Valorant_$1"`, check the preview, then add `--apply`. Hardening for a real product: the apply loop should catch per-file `IOException`, roll back the temp renames already done, and write which moves completed. The undo here assumes nothing else changed the folder in between; check each file exists before moving.

**Sending to the Recycle Bin from .NET:**

Not run — check before use.
```csharp
Microsoft.VisualBasic.FileIO.FileSystem.DeleteFile(path,
    Microsoft.VisualBasic.FileIO.UIOption.OnlyErrorDialogs,
    Microsoft.VisualBasic.FileIO.RecycleOption.SendToRecycleBin);
```
For batches with progress and proper undo in Explorer, the shell's `IFileOperation` COM interface is the full-featured route (more interop work).

---

## Duplicate finder engine (size, then hash)

Not run — check before use.
```csharp
using System.Runtime.CompilerServices;
using System.Security.Cryptography;

public static class Dupes
{
    public static async IAsyncEnumerable<List<FileInfo>> FindAsync(string root,
        [EnumeratorCancellation] CancellationToken ct = default)
    {
        var opts = new EnumerationOptions
        {
            RecurseSubdirectories = true,
            IgnoreInaccessible = true,
            // Don't follow junctions/symlinks; skip offline (cloud) and system files.
            AttributesToSkip = FileAttributes.ReparsePoint | FileAttributes.Offline | FileAttributes.System,
        };

        var bySize = new DirectoryInfo(root).EnumerateFiles("*", opts)
            .Where(f => f.Length > 0)
            .GroupBy(f => f.Length)
            .Where(g => g.Count() > 1);

        foreach (var group in bySize)
        {
            var byHash = new Dictionary<string, List<FileInfo>>();
            foreach (var f in group)
            {
                ct.ThrowIfCancellationRequested();
                string hash;
                try
                {
                    await using var s = f.OpenRead();
                    hash = Convert.ToHexString(await SHA256.HashDataAsync(s, ct));
                }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException) { continue; }

                if (!byHash.TryGetValue(hash, out var list)) byHash[hash] = list = new List<FileInfo>();
                list.Add(f);
            }
            foreach (var dupes in byHash.Values.Where(l => l.Count > 1)) yield return dupes;
        }
    }
}
```
Speed-ups: hash the first 64 KB first and only full-hash files that still match; use a faster non-crypto hash (xxHash via `System.IO.Hashing`) for grouping and SHA-256 to confirm. Let the user pick the keeper (newest, oldest, shortest path, in a chosen folder), then Recycle Bin the rest. OneDrive placeholders may not carry the `Offline` attribute (they use recall-on-access attributes not named in the .NET enum, from memory), so test with a OneDrive folder.

## Folder organiser: debounced watcher

Not run — check before use.
```csharp
using System.Collections.Concurrent;

var downloads = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
var pending = new ConcurrentDictionary<string, DateTime>(StringComparer.OrdinalIgnoreCase);
string[] partial = [".crdownload", ".part", ".tmp", ".download"];

using var watcher = new FileSystemWatcher(downloads)
{
    NotifyFilter = NotifyFilters.FileName | NotifyFilters.Size | NotifyFilters.LastWrite,
    InternalBufferSize = 64 * 1024,
};
void Touch(string p) { if (!partial.Contains(Path.GetExtension(p), StringComparer.OrdinalIgnoreCase)) pending[p] = DateTime.UtcNow; }
watcher.Created += (_, e) => Touch(e.FullPath);
watcher.Changed += (_, e) => Touch(e.FullPath);
watcher.Renamed += (_, e) => { pending.TryRemove(e.OldFullPath, out _); Touch(e.FullPath); };
watcher.Error += (_, _) => { foreach (var f in Directory.EnumerateFiles(downloads)) Touch(f); }; // buffer overflow: rescan
watcher.EnableRaisingEvents = true;

using var timer = new PeriodicTimer(TimeSpan.FromSeconds(2));
while (await timer.WaitForNextTickAsync())
{
    foreach (var (path, last) in pending)
    {
        if (DateTime.UtcNow - last < TimeSpan.FromSeconds(5) || !IsUnlocked(path)) continue;
        if (pending.TryRemove(path, out _)) ApplyRules(path); // your rule engine: plan + log, same as the renamer
    }
}

static bool IsUnlocked(string p)
{
    try { using var _ = File.Open(p, FileMode.Open, FileAccess.Read, FileShare.None); return true; }
    catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return false; }
}

static void ApplyRules(string path) => Console.WriteLine($"Would organise {path}");
```
Add a full rescan every few minutes as a safety net, because `FileSystemWatcher` drops events under load.

---

## More edge cases (one test each)

These are the cases that turn a "works on my machine" renamer into a support ticket. Each deserves a temp-folder test in `Renamer.Core.Tests`.

| Case | What goes wrong | Fix |
|---|---|---|
| **Cross-volume move** (`C:` → `D:`) | `File.Move` silently becomes copy + delete; slow, and a crash in the middle leaves both copies or a half file | Detect with `Path.GetPathRoot` comparison; copy to a temp name on the target, verify size/hash, then delete the source; log both steps |
| **Timestamps** | Copying resets creation time; some users sort by it | After a copy, set `File.SetCreationTimeUtc` / `SetLastWriteTimeUtc` from the source |
| **Mark of the Web** (`Zone.Identifier` alternate data stream) | Moving within NTFS keeps it; copying to FAT32/exFAT drops it, and zipping may or may not carry it | Don't strip it unless the user asks; it is a security feature for downloaded files |
| **Hard links** | Two paths, one file: the duplicate finder reports them as dupes and "deleting one to save space" saves nothing | Compare file IDs (`GetFileInformationByHandle` → volume serial + file index) before calling something a duplicate |
| **Unicode normalisation** | `café` typed as NFC and NFD looks the same but is two different names on NTFS (macOS normalises; Windows doesn't) | Normalise names with `string.Normalize(NormalizationForm.FormC)` before comparing in the plan; see [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| **Case-sensitive folders** | WSL can mark a folder case-sensitive (`fsutil file setCaseSensitiveInfo`); your case-insensitive collision check is now wrong | Read the flag (from memory, **unverified** API route) or treat collisions conservatively |
| **Read-only / hidden / system files** | `File.Move` works but deletes may fail; system files should never be touched by an organiser | Skip `System` by default, clear `ReadOnly` only with consent |
| **Path inside a sync client** (OneDrive, Dropbox, Google Drive) | Mass renames trigger a mass re-upload, sometimes a "you deleted many files" warning from the provider | Warn above ~500 operations in a synced folder; batch slowly |
| **Network shares / NAS** | `FileSystemWatcher` on SMB is unreliable; latency makes per-file `Exists` checks slow | Poll-and-diff instead of watching; parallelise checks carefully |
| **Antivirus scanning new files** | A file that just landed is locked for a second or two | The `IsUnlocked` + 5-second quiet window above; retry with backoff |

### Explorer-friendly deletes and undo
`Microsoft.VisualBasic.FileIO.FileSystem.DeleteFile` sends one file at a time. For a batch of 5,000 files you want one Recycle Bin operation the user can undo with Ctrl+Z in Explorer: that is `IFileOperation` with `FOFX_RECYCLEONDELETE` (from memory, flag name **unverified**), created through COM (`CLSID_FileOperation`). Vanara (`Vanara.Windows.Shell`) wraps it if you'd rather not write the interop yourself ([[Cookbook - Win32 and P-Invoke for Desktop Apps]]). Whatever route you pick, your own undo log stays the source of truth: Explorer's undo history is lost when Explorer restarts.

### Large-folder performance numbers to aim for
- Enumerating 100,000 files on a local NVMe SSD with `EnumerateFiles` should take a few seconds, not minutes. If it doesn't, you are probably calling `new FileInfo(path)` per file instead of using the `FileInfo` from `DirectoryInfo.EnumerateFiles` (which already carries size and times from the directory listing).
- Hashing is disk-bound: plan for roughly the drive's sequential read speed. Show bytes hashed / total bytes, not file counts.
- Preview grids: bind to a virtualised `ListView`/`DataGrid` with `VirtualizingPanel.IsVirtualizing="True"` and recycling mode; never build 100,000 `ListViewItem`s ([[Performance Budgets and Measurement Recipes]]).

---

## Key APIs
| Need | API |
|---|---|
| Enumerate fast | `Directory.EnumerateFiles` + `EnumerationOptions`, or `FileSystemEnumerable<T>` for custom filters |
| Move/rename | `File.Move(src, dst, overwrite: false)` |
| Recycle Bin | `Microsoft.VisualBasic.FileIO.FileSystem.DeleteFile(..., RecycleOption.SendToRecycleBin)`, or `IFileOperation` |
| Watch | `FileSystemWatcher` (+ debounce + rescan) |
| Hash | `SHA256.HashDataAsync(stream)`, `System.IO.Hashing.XxHash3` |
| Metadata | EXIF via MetadataExtractor (from memory), media length via Windows property system (`System.Media.Duration`) or ffprobe |
| Long paths | .NET handles them; Explorer and some apps may not. `\\?\` prefix for Win32 calls |
| Change journal | `FSCTL_QUERY_USN_JOURNAL` / `FSCTL_READ_USN_JOURNAL` via `DeviceIoControl` (admin for volume handle, from memory) |
| Index search | SQLite FTS5 table of paths and names |

---

## Package and publish
- CLI to winget or Scoop ([[CLI Tools Build Guide]]); GUI as an installer or MSIX ([[Packaging and Installers]]).
- **Sign it** ([[Antivirus False Positives]], [[Code Signing and SmartScreen]]).
- The Microsoft Store suits file tools if you can live with MSIX file-system virtualisation quirks (writes to some locations are redirected). Test carefully; broad file access may need the `broadFileSystemAccess` restricted capability (from memory).

## Updates
Velopack/MSIX auto-update ([[Auto-Update Options]]). Undo-log and preset formats are user data: version them and migrate on load.

---

## Monetise
- **One-time Pro** is the norm: free basic rename and sort, with Pro presets, metadata tokens (EXIF date, video length), scheduled organiser rules, and an Explorer context menu ([[Pricing Models for Desktop Utilities]]).
- **Niche packs** sell well: "for photographers", "for gamers' clip folders", "for music libraries".
- **Never paywall undo or Recycle Bin safety.**

---

## Feature ideas for this type
1. **Clip-folder organiser**: sorts game recordings into `Game\YYYY-MM` using game detection ([[Game Detection and Per-Game Profiles]]).
2. **Duplicate screenshot finder** with perceptual hashes, keeping the highest resolution.
3. **"Where did my disk go?"** treemap with one-click Recycle Bin and a reclaim history.
4. **Rename by metadata**: photos by EXIF date, videos by duration, music by tags. Preview first, always.
5. **Downloads autopilot**: "installers older than 7 days → Recycle Bin", "PDFs → Docs", weekly toast summary.
6. **Vault attachments tidy-up** for Obsidian: find unlinked files in `Attachments/` and move them to `.trash/`.
7. **Project cleaner**: finds `bin/`, `obj/`, `node_modules/`, `target/` folders and their sizes.
8. **Empty-folder sweeper** with preview.
9. **Archive-on-a-schedule**: zip folders untouched for 90 days into `Archive/`.
10. **Roblox asset organiser**: sort exported meshes/textures by asset type for import ([[Roblox Dev Tooling]]).

## Good existing examples to study
- **PowerToys PowerRename**: regex rename with preview, Explorer integration (open source).
- **Bulk Rename Utility**, **Advanced Renamer**: token systems.
- **WizTree** (MFT reading) and **WinDirStat**: disk usage.
- **Everything** (voidtools): instant search via the NTFS journal.
- **Czkawka** (Rust) and **dupeGuru**: duplicate finding strategies.
- **DropIt**, **File Juggler**: rule-based organisers.

---

## Worked example

**Build a small real one end to end: "ClipSort", a CLI that files game clips into `Game\YYYY-MM` folders with preview and undo.** Game recorders (NVIDIA app, Xbox Game Bar, OBS replay buffer, Medal) dump clips into one folder with names like `Valorant 2026.11.27 - 21.14.03.02.mp4` or `Replay 2026-11-27 21-14-03.mkv`. ClipSort reads each name (and falls back to the file's last-write time), plans a move to `<Root>\<Game>\2026-11\`, previews it, writes an undo log and applies. It reuses the safety design above, so it doubles as the template for any organiser.

### Steps
1. `dotnet new console -n ClipSort` (.NET 10), `cd ClipSort`. No packages needed.
2. Paste the code below into `Program.cs`.
3. Dry run: `dotnet run -- "D:\Videos\Captures"`. It prints `old -> new` lines and any problems. Nothing moves.
4. Apply: `dotnet run -- "D:\Videos\Captures" --apply`. An undo log `.clipsort-undo-<timestamp>.json` is written first.
5. Undo: `dotnet run -- --undo "D:\Videos\Captures\.clipsort-undo-<timestamp>.json"`. It checks each file is still where ClipSort put it before moving it back.
6. Publish a single file: `dotnet publish -c Release -r win-x64 -p:PublishSingleFile=true --self-contained false`. Sign the exe before sharing ([[Code Signing and SmartScreen]]).
7. Next steps for a product: put `Plan`/`Apply`/`Undo` in `ClipSort.Core`, add a WPF preview grid, wire the debounced watcher above to run the planner on new clips, and add a tray icon ([[Tray Utilities and Background Helpers Build Guide]]).

Not run — check before use.
```csharp
// ClipSort: file game clips into <root>\<Game>\<yyyy-MM>\ with preview, undo log and safe moves.
// Usage: clipsort <folder> [--apply]      clipsort --undo <logfile>
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;

if (args is ["--undo", var log]) return Undo(log);
if (args.Length < 1) { Console.Error.WriteLine("clipsort <folder> [--apply] | --undo <log>"); return 2; }

string root = Path.GetFullPath(args[0]);
bool apply = args.Contains("--apply");
string[] exts = [".mp4", ".mkv", ".mov", ".webm"];

// "Valorant 2026.11.27 - 21.14.03.02.mp4" (NVIDIA style) or "Replay 2026-11-27 21-14-03.mkv" (OBS style)
var nameRx = new Regex(@"^(?<game>.+?)[ _-]+(?<date>\d{4}[.-]\d{2}[.-]\d{2})", RegexOptions.Compiled);

var plan = new List<(string Old, string New)>();
foreach (var f in new DirectoryInfo(root).EnumerateFiles("*", new EnumerationOptions
         { AttributesToSkip = FileAttributes.ReparsePoint | FileAttributes.System | FileAttributes.Offline }))
{
    if (!exts.Contains(f.Extension, StringComparer.OrdinalIgnoreCase)) continue;

    string game = "Unsorted";
    DateTime when = f.LastWriteTime;
    var m = nameRx.Match(Path.GetFileNameWithoutExtension(f.Name));
    if (m.Success)
    {
        game = Sanitise(m.Groups["game"].Value);
        if (DateTime.TryParseExact(m.Groups["date"].Value.Replace('.', '-'), "yyyy-MM-dd",
                CultureInfo.InvariantCulture, DateTimeStyles.None, out var d)) when = d;
    }
    string target = Path.Combine(root, game, when.ToString("yyyy-MM", CultureInfo.InvariantCulture), f.Name);
    plan.Add((f.FullName, target));
}

// Checks: duplicate targets inside the plan, existing files, path length.
var cmp = StringComparer.OrdinalIgnoreCase;
var problems = plan.GroupBy(p => p.New, cmp).Where(g => g.Count() > 1).Select(g => $"Duplicate target: {g.Key}")
    .Concat(plan.Where(p => File.Exists(p.New)).Select(p => $"Already exists: {p.New}"))
    .Concat(plan.Where(p => p.New.Length >= 260).Select(p => $"Path over 260 chars (Explorer may choke): {p.New}"))
    .ToList();

foreach (var (o, n) in plan) Console.WriteLine($"{Path.GetRelativePath(root, o)}  ->  {Path.GetRelativePath(root, n)}");
if (problems.Count > 0) { problems.ForEach(Console.Error.WriteLine); return 1; }
if (plan.Count == 0) { Console.WriteLine("Nothing to do."); return 0; }
if (!apply) { Console.WriteLine($"{plan.Count} move(s) planned. Re-run with --apply."); return 0; }

// Undo log FIRST, then move; record only what actually happened.
string logPath = Path.Combine(root, $".clipsort-undo-{DateTime.Now:yyyyMMdd-HHmmss}.json");
var done = new List<string[]>();
File.WriteAllText(logPath, "[]");
int failed = 0;
foreach (var (o, n) in plan)
{
    try
    {
        Directory.CreateDirectory(Path.GetDirectoryName(n)!);
        File.Move(o, n, overwrite: false);          // same volume here, so this is a rename
        done.Add([o, n]);
        File.WriteAllText(logPath, JsonSerializer.Serialize(done)); // keep the log true after every move
    }
    catch (Exception e) when (e is IOException or UnauthorizedAccessException)
    {
        failed++;
        Console.Error.WriteLine($"Skipped (in use or no access): {o}: {e.Message}");
    }
}
Console.WriteLine($"Moved {done.Count}, skipped {failed}. Undo: clipsort --undo \"{logPath}\"");
return failed == 0 ? 0 : 3;

static int Undo(string logPath)
{
    var pairs = JsonSerializer.Deserialize<string[][]>(File.ReadAllText(logPath)) ?? [];
    int restored = 0;
    foreach (var p in pairs.Reverse())
    {
        string orig = p[0], cur = p[1];
        if (!File.Exists(cur) || File.Exists(orig)) { Console.Error.WriteLine($"Changed since, left alone: {cur}"); continue; }
        File.Move(cur, orig);
        restored++;
        var dir = Path.GetDirectoryName(cur)!;            // tidy now-empty month/game folders
        if (!Directory.EnumerateFileSystemEntries(dir).Any()) Directory.Delete(dir);
    }
    Console.WriteLine($"Restored {restored} of {pairs.Length}.");
    return 0;
}

static string Sanitise(string name)
{
    foreach (var c in Path.GetInvalidFileNameChars()) name = name.Replace(c, '_');
    name = name.Trim().TrimEnd('.');
    string[] reserved = ["CON", "PRN", "AUX", "NUL", .. Enumerable.Range(1, 9).SelectMany(i => new[] { $"COM{i}", $"LPT{i}" })];
    return name.Length == 0 || reserved.Contains(name, StringComparer.OrdinalIgnoreCase) ? "Unsorted" : name;
}
```

### What to test before calling it done
- A clip currently being written by OBS (locked): must be skipped and reported, not half-moved.
- Two clips with the same name from different days: planner should flag it (only if both land in the same month folder).
- A game title with a colon or trailing dot (`Halo: Infinite.`): `Sanitise` turns it into a valid folder.
- Undo after you've manually moved one clip: that one is left alone, the rest come back.
- 10,000 dummy files (`fsutil file createnew` in a loop): planning should stay under a few seconds.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Safety | Plan → check → preview → undo log → apply on every bulk action; Recycle Bin by default; undo works after an app restart |
| Preview | Shows old → new side by side with highlighted differences, conflict rows in red with the reason, counts ("312 renames, 2 conflicts, 5 skipped") |
| Performance | 100,000-file scan in seconds on SSD; UI responsive during scans (progress, cancel, ETA by bytes); hashing near the drive's sequential speed |
| Correctness | Edge-case test suite (reserved names, case-only renames, collisions, long paths, Unicode NFC/NFD, hard links, OneDrive placeholders, read-only, locked files) passes |
| Transparency | A log file per operation (timestamp, action, source, target, result) users can open; "Show in Explorer" on any row |
| Respect | Skips system/hidden files by default; never touches `C:\Windows`, `Program Files` or other apps' data folders without explicit confirmation; warns in synced folders |
| Speed tricks | Uses the size from enumeration (no extra `FileInfo` per file), partial hashes before full hashes, parallelism tuned for SSD vs HDD |
| Polish | Drag-and-drop folders in, saved presets, keyboard shortcuts, dark mode, Explorer context-menu entry ([[Windows Shell Extensions and Context Menus Build Guide]]) |

## What the best file utilities do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Instant search across all drives | Everything (voidtools) | Index once, update from the NTFS change journal; speed is the whole product |
| Treemap of disk usage in seconds | WizTree (reads the MFT directly) | Admin-level MFT reading is the speed trick; a normal enumerator is the safe fallback |
| Live regex preview with token help | PowerRename, Bulk Rename Utility | Preview removes fear |
| Verified copy with pause/resume and queueing | TeraCopy | Verification and recovery are what users pay for |
| Two-way folder sync with conflict UI | FreeFileSync, SyncToy (historic) | Show the plan before any write; detect moves |
| Similar-image detection, not just identical files | Czkawka, dupeGuru (picture mode), VisiPics | Perceptual hashes find resized/re-saved copies |
| Rule-based automatic organisation | Hazel (macOS), DropIt, File Juggler | "Set and forget" rules with a history log |
| Undo history across sessions | Few tools do this well | A real differentiator for a new product |

## Fast hashing with partial-hash pre-filter
Not run — check before use.
```csharp
// NuGet: System.IO.Hashing  (XxHash3 is non-cryptographic: fine for duplicate detection, not for security)
using System.IO.Hashing;

static async Task<ulong> PartialHashAsync(string path, CancellationToken ct)
{
    // First and last 64 KB: cheap filter that removes most non-duplicates of equal size
    const int chunk = 64 * 1024;
    await using var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete, 1, FileOptions.Asynchronous);
    var h = new XxHash3();
    var buf = new byte[chunk];
    int n = await fs.ReadAsync(buf.AsMemory(0, chunk), ct); h.Append(buf.AsSpan(0, n));
    if (fs.Length > 2 * chunk) { fs.Seek(-chunk, SeekOrigin.End); n = await fs.ReadAsync(buf.AsMemory(0, chunk), ct); h.Append(buf.AsSpan(0, n)); }
    return h.GetCurrentHashAsUInt64();
}

static async Task<UInt128> FullHashAsync(string path, CancellationToken ct)
{
    await using var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete, 1 << 20, FileOptions.Asynchronous | FileOptions.SequentialScan);
    var h = new XxHash128();
    await h.AppendAsync(fs, ct);
    return h.GetCurrentHashAsUInt128();
}
// Pipeline: group by size -> groups of 2+ -> partial hash -> groups of 2+ -> full hash -> confirmed duplicates.
// Optional final byte-by-byte compare before deleting anything when the user asks for "paranoid mode".
```
On HDDs, hash one file at a time per physical disk (parallel reads thrash the heads); on SSDs, 2–4 concurrent readers help.

## Verified copy with progress (TeraCopy-style core)
Not run — check before use.
```csharp
static async Task CopyVerifiedAsync(string src, string dst, IProgress<long> progress, CancellationToken ct)
{
    var tmp = dst + ".partial";
    var hSrc = new System.IO.Hashing.XxHash128();
    await using (var input = new FileStream(src, FileMode.Open, FileAccess.Read, FileShare.Read, 1 << 20, FileOptions.Asynchronous | FileOptions.SequentialScan))
    await using (var output = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None, 1 << 20, FileOptions.Asynchronous))
    {
        output.SetLength(input.Length);                       // pre-allocate: less fragmentation, early "disk full"
        var buf = new byte[1 << 20]; long total = 0; int n;
        while ((n = await input.ReadAsync(buf, ct)) > 0)
        {
            hSrc.Append(buf.AsSpan(0, n));
            await output.WriteAsync(buf.AsMemory(0, n), ct);
            progress.Report(total += n);
        }
        await output.FlushAsync(ct);
        output.Flush(flushToDisk: true);
    }
    var hDst = new System.IO.Hashing.XxHash128();
    await using (var check = File.OpenRead(tmp)) await hDst.AppendAsync(check, ct);   // reads back (may hit cache; use unbuffered I/O for true verification)
    if (!hSrc.GetCurrentHash().AsSpan().SequenceEqual(hDst.GetCurrentHash())) { File.Delete(tmp); throw new IOException($"Verification failed: {src}"); }
    File.SetLastWriteTimeUtc(tmp, File.GetLastWriteTimeUtc(src));
    File.SetCreationTimeUtc(tmp, File.GetCreationTimeUtc(src));
    File.Move(tmp, dst, overwrite: false);                     // atomic on the same volume
}
```
The read-back may come from the OS cache, so it proves the write path, not the disk surface. True media verification needs unbuffered reads (`FILE_FLAG_NO_BUFFERING`), which add alignment rules; offer it as an option.

## Second worked example: private duplicate-photo finder in the browser (web app, files never uploaded)
A different kind of project: a web app (installable PWA) that finds near-duplicate photos in a folder the user picks, entirely on-device, using the **File System Access API** (Chromium) with a `<input webkitdirectory>` fallback, and a **difference hash (dHash)** so resized or re-compressed copies match.

Not run — check before use.
```ts
// dhash.ts — 64-bit difference hash: shrink to 9x8 grey, compare horizontal neighbours
export async function dHash(file: File): Promise<bigint> {
  const bmp = await createImageBitmap(file, { resizeWidth: 9, resizeHeight: 8, resizeQuality: "medium" });
  const canvas = new OffscreenCanvas(9, 8);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const px = ctx.getImageData(0, 0, 9, 8).data;
  let hash = 0n;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const i = (y * 9 + x) * 4, j = i + 4;
      const a = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
      const b = px[j] * 0.299 + px[j + 1] * 0.587 + px[j + 2] * 0.114;
      hash = (hash << 1n) | (a > b ? 1n : 0n);
    }
  return hash;
}

export function hamming(a: bigint, b: bigint): number {
  let x = a ^ b, n = 0;
  while (x) { n += Number(x & 1n); x >>= 1n; }
  return n;
}
```
```ts
// scan.ts — pick a folder, hash images in a worker pool, group by Hamming distance <= 6
export async function* walk(dir: FileSystemDirectoryHandle, path = ""): AsyncGenerator<{ file: File; path: string; handle: FileSystemFileHandle }> {
  for await (const [name, h] of (dir as any).entries() as AsyncIterable<[string, FileSystemHandle]>) {
    if (h.kind === "directory") yield* walk(h as FileSystemDirectoryHandle, `${path}${name}/`);
    else if (/\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(name)) {
      const fh = h as FileSystemFileHandle;
      yield { file: await fh.getFile(), path: path + name, handle: fh };
    }
  }
}

export async function findSimilar(root: FileSystemDirectoryHandle, onProgress: (n: number) => void) {
  const items: { path: string; size: number; hash: bigint; handle: FileSystemFileHandle }[] = [];
  for await (const { file, path, handle } of walk(root)) {
    try { items.push({ path, size: file.size, hash: await dHash(file), handle }); } catch { /* unreadable image: skip */ }
    onProgress(items.length);
  }
  // O(n^2) is fine for a few thousand photos; use a BK-tree or bucket by hash prefix beyond ~20k.
  const groups: typeof items[] = []; const used = new Set<number>();
  for (let i = 0; i < items.length; i++) {
    if (used.has(i)) continue;
    const g = [items[i]];
    for (let j = i + 1; j < items.length; j++)
      if (!used.has(j) && hamming(items[i].hash, items[j].hash) <= 6) { g.push(items[j]); used.add(j); }
    if (g.length > 1) groups.push(g.sort((a, b) => b.size - a.size));   // suggest keeping the largest
  }
  return groups;
}
// Entry: const root = await (window as any).showDirectoryPicker({ mode: "readwrite" });
```
UI rules from the safety design still apply: show each group with thumbnails, pre-select all but the largest, require a confirm, and **move to a `_duplicates` folder** (via `FileSystemDirectoryHandle.getDirectoryHandle("_duplicates", { create: true })` and copy-then-remove) rather than deleting, because browsers have no Recycle Bin API. Move hashing into a Web Worker pool for large folders. Firefox and Safari lack `showDirectoryPicker`; fall back to read-only scanning via `<input type="file" webkitdirectory>` and a report the user acts on manually. Packaging and install: [[Web Apps and PWAs Build Guide]].

## Common AI mistakes on file utilities
1. **Renaming in place without a plan/preview**, so collisions overwrite files mid-run.
2. **Case-only renames with one `File.Move`**, which fails or does nothing on Windows; use a temp name.
3. **`File.Delete` instead of Recycle Bin** for user files.
4. **SHA-256 on every file** before grouping by size, wasting minutes.
5. **Treating hard links as duplicates** and "saving space" by deleting one.
6. **`FileSystemWatcher` without debounce or rescan**, missing events on buffer overflow.
7. **Parallel hashing on HDDs**, making scans slower.
8. **Ignoring OneDrive placeholders**, triggering downloads of every cloud-only file during a scan (check `FileAttributes.RecallOnDataAccess`/`Offline`).
9. **Building 100,000 UI items** instead of a virtualised list.
10. **Assuming the browser can delete to a Recycle Bin**; it cannot.

---

## Pitfalls
- **Long paths** (over 260): .NET is fine on modern Windows, Explorer and other tools may not be. Warn before creating them.
- **Reserved names** pass `GetInvalidFileNameChars`. Check them (code above).
- **Case-only renames** need the temp-name step (NTFS is case-insensitive).
- **Files in use:** catch `IOException` per file, continue, report.
- **FileSystemWatcher drops events** under load; rescan and debounce.
- **Cloud folders** (OneDrive placeholders): enumerating or hashing can trigger downloads. Respect offline/recall attributes.
- **Junctions and symlinks**: never follow blindly in recursive operations.
- **Undo after external changes**: verify before reversing.
- **Hashing on the UI thread** freezes the app; run it on a background task with progress.
- **Cloud placeholders**: reading content hydrates files; skip or ask for files with recall-on-access attributes.
- **Cache-backed verification** only proves the write path; offer unbuffered verification for archival copies.
- **Perceptual hash thresholds** too loose group different photos; let users tune and always preview.
- **Browser file tools** cannot use a Recycle Bin; move to a review folder instead.

## Checklist
- [ ] Every destructive feature has preview, undo log and Recycle Bin default
- [ ] Tests for swaps, case-only renames, reserved names, long paths, locked files, junction loops
- [ ] Progress and cancel for long scans
- [ ] Virtualised list handles 100,000 rows
- [ ] OneDrive folder tested
- [ ] Signed build; "what this app touches" page
- [ ] Size → partial hash → full hash pipeline; hard links excluded
- [ ] Verified copy option with timestamps preserved
- [ ] Cloud placeholder files detected and skipped or confirmed
- [ ] Per-operation log file users can open

## Quick reference
| Thing | Value |
|---|---|
| Reserved names | `CON PRN AUX NUL COM1-9 LPT1-9` |
| Max name length | 255 characters per component |
| Classic path limit | 260 (MAX_PATH) unless long paths enabled |
| Skip reparse points | `EnumerationOptions.AttributesToSkip = FileAttributes.ReparsePoint` |
| Recycle | `RecycleOption.SendToRecycleBin` |

## FAQ

**Does a file tool need admin rights?**
No, not for renaming, sorting or hashing the user's own folders. Reading the MFT or USN journal directly (WizTree/Everything-style speed) needs a volume handle, which needs elevation or a helper service ([[Windows Services Build Guide]]); keep the main app unelevated.

**Can I ship it on the Microsoft Store?**
Yes, as MSIX or as a Win32 installer listing. Packaged apps get file-system virtualisation for some locations and need `broadFileSystemAccess` (a restricted capability the Store reviews) to touch arbitrary folders without a picker (from memory, **unverified** for 2026-11). See [[Platform Policies and Guidelines Directory]].

**Why does Defender flag my renamer?**
Many fast renames plus an unsigned, low-reputation exe resembles ransomware behaviour. Sign the build, avoid packers, and submit false positives ([[Antivirus False Positives]]).

**How do I make undo survive a crash?**
Write the log before the first change and rewrite it after every completed operation (the worked example does this), so the log always describes what actually happened.

**SHA-256 or xxHash for duplicates?**
Group with xxHash3 (fast, non-cryptographic), confirm with SHA-256 or a byte-for-byte compare before deleting anything. Size grouping first removes most work.

**What about OneDrive "Files On-Demand"?**
Reading a placeholder downloads it. Skip cloud-only files by default and say so in the UI; test against a real OneDrive folder because the attributes aren't all named in .NET.

**How do I price it?**
Free core with a one-time Pro (presets, metadata tokens, scheduled rules, context menu) is the norm; never paywall undo or the Recycle Bin default ([[Pricing Models for Desktop Utilities]]).

**How do I add "Rename with…" to the right-click menu?**
On Windows 11 the top-level menu needs `IExplorerCommand` plus package identity (sparse package or MSIX); the legacy menu only needs registry verbs. Full detail in [[Windows Shell Extensions and Context Menus Build Guide]].
**How do I find similar (not identical) images?**
Perceptual hashes such as dHash or pHash, grouped by Hamming distance (around 5–10 of 64 bits). Always show thumbnails before acting.

**Can a web app do this safely?**
Yes for Chromium browsers with the File System Access API: files stay on the device. Use moves into a review folder instead of deletes, because there is no Recycle Bin API.

**How does Everything search so fast?**
It reads the NTFS Master File Table once and follows the USN change journal, which needs admin rights (it installs a service for this). A normal-user tool can build its own SQLite FTS index with `FileSystemWatcher` updates and periodic rescans.

---

## Unverified / changes fast
- Everything SDK integration details; USN journal access rights; OneDrive placeholder attribute names in .NET.
- `broadFileSystemAccess` for Store file tools; MetadataExtractor package name.
- `IFileOperation` flag names (`FOFX_RECYCLEONDELETE`) and the API route for reading per-folder case sensitivity.
- `XxHash3`/`XxHash128` API surface in `System.IO.Hashing`; OneDrive placeholder attribute names.
- File System Access API support outside Chromium; `createImageBitmap` resize options support.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]]: PowerToys (PowerRename) and other Windows tools to read for preview grids and Explorer integration.
- [[Reference Repos - Gaming Utilities and Hardware Tools]]: clip and capture tools whose folder layouts an organiser has to understand.
- [[Template - .NET CLI Tool]]: starting layout for the engine-plus-CLI half; pair with [[Template - WPF Tray Utility]] for a watcher in the tray.
- [[Official Documentation Directory]] and [[Platform Policies and Guidelines Directory]]: Microsoft Learn file-system docs and Store policies.
- .NET file and directory I/O overview: https://learn.microsoft.com/dotnet/standard/io/
- Windows naming rules (reserved names, trailing dots, path limits): https://learn.microsoft.com/windows/win32/fileio/naming-a-file
- PowerToys source (PowerRename lives in `src/modules/powerrename`): https://github.com/microsoft/PowerToys
- Czkawka, a Rust duplicate/similar-file finder worth reading: https://github.com/qarmin/czkawka

## Sources
- No new web pages were read specifically for this note; it's built on .NET file APIs and the vault's desktop notes.
- https://github.com:443/ScoopInstaller/Scoop/wiki/Creating-an-app-manifest — distribution, shared with [[CLI Tools Build Guide]].
- https://learn.microsoft.com/windows/package-manager/package/repository — winget submission.
- https://learn.microsoft.com/dotnet/api/system.io.hashing — xxHash classes (from memory, not re-fetched 2026-12-01).
- https://developer.mozilla.org/docs/Web/API/File_System_API — File System Access API (from memory).
- https://www.hackerfactor.com/blog/index.php?/archives/529-Kind-of-Like-That.html — dHash explanation (from memory).
- https://github.com/qarmin/czkawka — duplicate and similar-image finder to study.

## Related
- [[CLI Tools Build Guide]] · [[Automation Scripts and When to Graduate]] · [[Windows Shell Extensions and Context Menus Build Guide]]
- [[Local Data Storage and Encryption]] · [[Performance and App Size]] · [[Property-Based Testing and Fuzzing]]
- [[Pricing Models for Desktop Utilities]] · [[Antivirus False Positives]]
- [[App Types Playbook MOC]]
