---
created: 2026-12-01
updated: 2026-12-01
tags: [gaming-utility, storage, launchers, shader-cache, nvme, csharp]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Build a game storage manager in C#: scan Steam, Epic, GOG, Xbox and other libraries, measure real size on disk (compression, sparse files), detect NVMe vs SATA vs HDD for DirectStorage-aware placement, move games safely through each launcher's own mover (junctions only as an advanced, journaled option), clean shader and launcher caches from an allowlist with honest stutter warnings, and protect saves before uninstalling."
use-when: ["building a 'what is eating my disk' view for games", "helping users move games between drives without breaking launchers", "deciding which games belong on the NVMe drive", "adding a shader cache or launcher cache cleaner", "managing optional content and shader caches in your own game"]
stack: [csharp, dotnet, win32, wmi, steam, vdf, json]
level: intermediate
verified: 2026-12-01
---

# Game Storage Manager - Install Sizes, Moving Games and Shader Caches

> [!summary] TL;DR
> - Read each launcher's **own manifests** to list installed games and sizes: Steam `libraryfolders.vdf` + `appmanifest_*.acf` (`SizeOnDisk`), Epic `%ProgramData%\Epic\EpicGamesLauncher\Data\Manifests\*.item` (JSON), GOG Galaxy registry keys, Xbox app `XboxGames` folders. Never guess from folder names alone.
> - Show **size on disk** (`GetCompressedFileSizeW` rounded to clusters), not logical size, so NTFS-compressed (CompactOS/LZX) and sparse files are counted correctly.
> - **Move games with the launcher's own mover** (Steam Storage Manager, Xbox app "Move", Battle.net/EA as supported). A **directory junction** is an advanced fallback with a journal and one-click undo, and is off by default for titles with kernel anti-cheat.
> - Put **DirectStorage** and big open-world titles on the **NVMe** drive; detect media and bus type through `MSFT_PhysicalDisk` (WMI, `root\Microsoft\Windows\Storage`).
> - Shader caches are **regenerable but costly**: clearing them frees space and can fix corruption after a driver update, but the next sessions **stutter while shaders compile**. Clean only from an **allowlist** of known cache folders, only with games and launchers closed, and say what will happen.

## Use this note when
- You are adding a storage view, a mover or a cleaner to a gaming utility, or building a standalone "game disk manager".
- Wrong note? Library scanning for launching and profiles is in [[Launchers, Capture and Integrations]] and [[Steam Tools Build Guide]] (full VDF parser). Generic duplicate finders and safe file operations are in [[File Utilities Build Guide]]. Save backups and mod deployment are in [[Game-Adjacent Tools Build Guide]].

Part of [[Gaming Utility Apps MOC]].

---

## Where the data lives (Windows, as of 2026-12)

| Launcher | Installed games list | Size info | Notes |
|---|---|---|---|
| Steam | `<Steam>\steamapps\libraryfolders.vdf` → each library's `steamapps\appmanifest_<appid>.acf` | `SizeOnDisk` in the ACF (bytes) | Steam path from `HKCU\Software\Valve\Steam\SteamPath`; workshop content in `steamapps\workshop\content\<appid>` |
| Epic Games | `%ProgramData%\Epic\EpicGamesLauncher\Data\Manifests\*.item` (JSON) | `InstallSize` (bytes, from memory) | `DisplayName`, `InstallLocation`, `AppName`, `CatalogNamespace` |
| GOG Galaxy / GOG installers | `HKLM\SOFTWARE\WOW6432Node\GOG.com\Games\<gameId>` (`gameName`, `path`) | Measure the folder | Galaxy also keeps a SQLite DB (`%ProgramData%\GOG.com\Galaxy\storage\galaxy-2.0.db`, schema undocumented) |
| Xbox app / Microsoft Store (PC Game Pass) | `<drive>:\XboxGames\<Game>\Content` (default since 2021-ish, from memory); packages via `Get-AppxPackage` | Measure `Content`; `WindowsApps` folders are ACL-protected | Moving: Xbox app → Manage → Files → Move |
| EA app | Registry/`installerdata.xml` per game (details vary, **unverified**) | Measure the folder | Has its own "move" in newer versions (**verify**) |
| Ubisoft Connect | `HKLM\SOFTWARE\WOW6432Node\Ubisoft\Launcher\Installs\<id>` (`InstallDir`) | Measure | "Locate installed game" after manual moves |
| Battle.net | `%ProgramData%\Battle.net\Agent\product.db` (protobuf, undocumented) | Measure | Use the app's own "Install location" change; prefer folder scanning + known exe names |
| Riot Client | `%ProgramData%\Riot Games\RiotClientInstalls.json` and per-product settings (from memory) | Measure | Vanguard: never junction or modify |

Rules: read-only parsing, tolerate missing keys, never write to another launcher's databases or manifests.

---

## Scanning code (C#)

### Steam libraries and app manifests

Not run — check before use. A tolerant minimal reader for the two fields needed here; for full VDF use the parser in [[Steam Tools Build Guide]].

```csharp
// SteamScanner.cs
using System.Text.RegularExpressions;
using Microsoft.Win32;

public sealed record InstalledGame(string Launcher, string Id, string Name, string InstallDir, long? ReportedBytes);

public static partial class SteamScanner
{
    [GeneratedRegex("\"path\"\\s+\"(?<p>[^\"]+)\"", RegexOptions.IgnoreCase)]
    private static partial Regex LibraryPath();
    [GeneratedRegex("\"(?<k>appid|name|installdir|SizeOnDisk)\"\\s+\"(?<v>[^\"]*)\"", RegexOptions.IgnoreCase)]
    private static partial Regex AcfField();

    public static IEnumerable<InstalledGame> Scan()
    {
        string? steam = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string;
        if (steam is null) yield break;
        steam = steam.Replace('/', '\\');
        string vdf = Path.Combine(steam, "steamapps", "libraryfolders.vdf");
        if (!File.Exists(vdf)) yield break;

        var libraries = LibraryPath().Matches(File.ReadAllText(vdf))
            .Select(m => m.Groups["p"].Value.Replace(@"\\", @"\"))
            .Append(steam)
            .Distinct(StringComparer.OrdinalIgnoreCase);

        foreach (string lib in libraries)
        {
            string apps = Path.Combine(lib, "steamapps");
            if (!Directory.Exists(apps)) continue;
            foreach (string acf in Directory.EnumerateFiles(apps, "appmanifest_*.acf"))
            {
                var fields = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                foreach (Match m in AcfField().Matches(File.ReadAllText(acf)))
                    fields.TryAdd(m.Groups["k"].Value, m.Groups["v"].Value);
                if (!fields.TryGetValue("appid", out var id) || !fields.TryGetValue("installdir", out var dir)) continue;
                long? size = fields.TryGetValue("SizeOnDisk", out var s) && long.TryParse(s, out var n) ? n : null;
                yield return new InstalledGame("Steam", id, fields.GetValueOrDefault("name", id),
                    Path.Combine(apps, "common", dir), size);
            }
        }
    }
}
```

The regex reader takes the **first** occurrence of each key, which is the top-level one in ACF files; nested blocks (`InstalledDepots`) come later. Escaped quotes in names are rare but possible; the full parser handles them.

### Epic manifests

Not run — check before use.

```csharp
// EpicScanner.cs
using System.Text.Json;

public static class EpicScanner
{
    public static IEnumerable<InstalledGame> Scan()
    {
        string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),
            "Epic", "EpicGamesLauncher", "Data", "Manifests");
        if (!Directory.Exists(dir)) yield break;
        foreach (string file in Directory.EnumerateFiles(dir, "*.item"))
        {
            JsonElement root;
            try { root = JsonDocument.Parse(File.ReadAllText(file)).RootElement; }
            catch (JsonException) { continue; }

            string? name = root.TryGetProperty("DisplayName", out var dn) ? dn.GetString() : null;
            string? loc = root.TryGetProperty("InstallLocation", out var il) ? il.GetString() : null;
            string? app = root.TryGetProperty("AppName", out var an) ? an.GetString() : null;
            long? size = root.TryGetProperty("InstallSize", out var sz) && sz.TryGetInt64(out var n) ? n : null;
            if (name is null || loc is null || app is null) continue;
            // Skip DLC/addon manifests that share the base game's folder
            if (root.TryGetProperty("bIsIncompleteInstall", out var inc) && inc.ValueKind == JsonValueKind.True) continue;
            yield return new InstalledGame("Epic", app, name, loc, size);
        }
    }
}
```

### GOG and Ubisoft (registry)

Not run — check before use.

```csharp
public static IEnumerable<InstalledGame> ScanRegistry(string launcher, string keyPath, string nameValue, string pathValue)
{
    using var root = Registry.LocalMachine.OpenSubKey(keyPath);
    if (root is null) yield break;
    foreach (string id in root.GetSubKeyNames())
    {
        using var k = root.OpenSubKey(id);
        if (k?.GetValue(pathValue) is not string path || !Directory.Exists(path)) continue;
        string name = k.GetValue(nameValue) as string ?? Path.GetFileName(path.TrimEnd('\\'));
        yield return new InstalledGame(launcher, id, name, path, null);
    }
}

// Usage:
// ScanRegistry("GOG", @"SOFTWARE\WOW6432Node\GOG.com\Games", "gameName", "path");
// ScanRegistry("Ubisoft", @"SOFTWARE\WOW6432Node\Ubisoft\Launcher\Installs", "InstallDir", "InstallDir");
```

---

## Measuring size on disk

Logical size (`FileInfo.Length`) lies for compressed and sparse files. Use `GetCompressedFileSizeW` (returns allocated bytes for compressed/sparse files) and round up to the cluster size.

Not run — check before use.

```csharp
// DiskUsage.cs
using System.Runtime.InteropServices;

public static class DiskUsage
{
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern uint GetCompressedFileSizeW(string lpFileName, out uint lpFileSizeHigh);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool GetDiskFreeSpaceW(string root, out uint sectorsPerCluster, out uint bytesPerSector,
        out uint freeClusters, out uint totalClusters);

    public sealed record Usage(long LogicalBytes, long OnDiskBytes, int Files, int Skipped);

    public static Usage Measure(string folder, CancellationToken ct = default)
    {
        string root = Path.GetPathRoot(Path.GetFullPath(folder))!;
        GetDiskFreeSpaceW(root, out uint spc, out uint bps, out _, out _);
        long cluster = Math.Max(4096, (long)spc * bps);

        long logical = 0, onDisk = 0; int files = 0, skipped = 0;
        var opts = new EnumerationOptions
        {
            RecurseSubdirectories = true,
            IgnoreInaccessible = true,
            AttributesToSkip = FileAttributes.ReparsePoint, // do not follow junctions/symlinks: no double counting
        };
        foreach (var fi in new DirectoryInfo(folder).EnumerateFiles("*", opts))
        {
            ct.ThrowIfCancellationRequested();
            try
            {
                logical += fi.Length;
                uint low = GetCompressedFileSizeW(fi.FullName, out uint high);
                if (low == 0xFFFFFFFF && Marshal.GetLastWin32Error() != 0) { skipped++; continue; }
                long alloc = ((long)high << 32) | low;
                onDisk += (alloc + cluster - 1) / cluster * cluster;
                files++;
            }
            catch (IOException) { skipped++; }
            catch (UnauthorizedAccessException) { skipped++; }
        }
        return new Usage(logical, onDisk, files, skipped);
    }
}
```

Notes:
- A large game has 10,000–200,000 files; measuring takes seconds to minutes on HDDs. Run on a background thread, cache results keyed by folder + last-write time of the launcher manifest, and show the launcher's reported size immediately.
- Files with multiple **hard links** are counted once per link here; a perfect tool tracks file IDs (`GetFileInformationByHandle`), rarely needed for game folders.
- **Small files** under ~700 bytes may live inside the MFT record and use no clusters; the rounding over-counts them slightly. Fine for a dashboard.

### NTFS compression for games (optional feature)
`compact /c /s /exe:lzx "D:\Games\Some Game\*"` (CompactOS) often saves 20–50 % on games with uncompressed assets, with small CPU cost on load; it does nothing for already-compressed assets. Caveats: launcher updates rewrite files uncompressed; some anti-cheat or integrity checks may dislike it (rare, **unverified**); DirectStorage GPU decompression titles gain nothing. Offer it as a per-game opt-in with "Estimate first" (compress a 1 GB sample to a temp folder and extrapolate) and an "Uncompress" button (`compact /u /s /exe`).

---

## Drive type detection (placement advice)

Not run — check before use. `MSFT_PhysicalDisk` gives `MediaType` (3 = HDD, 4 = SSD) and `BusType` (17 = NVMe, 11 = SATA, 7 = USB; values from memory, **verify** in the CIM class docs). Map game folders to physical disks through `MSFT_Partition` → `MSFT_Disk` → `MSFT_PhysicalDisk`, or simplify by drive letter.

```csharp
// DriveKinds.cs  (NuGet: Microsoft.Management.Infrastructure)
using Microsoft.Management.Infrastructure;

public enum DriveKind { Unknown, Hdd, SataSsd, Nvme, Usb }

public static class DriveKinds
{
    public static Dictionary<char, DriveKind> ByLetter()
    {
        var result = new Dictionary<char, DriveKind>();
        using var session = CimSession.Create(null);
        const string ns = @"root\Microsoft\Windows\Storage";

        var physical = session.QueryInstances(ns, "WQL", "SELECT DeviceId, MediaType, BusType FROM MSFT_PhysicalDisk")
            .ToDictionary(p => p.CimInstanceProperties["DeviceId"].Value?.ToString() ?? "",
                          p => Classify(Convert.ToInt32(p.CimInstanceProperties["MediaType"].Value ?? 0),
                                        Convert.ToInt32(p.CimInstanceProperties["BusType"].Value ?? 0)));

        foreach (var part in session.QueryInstances(ns, "WQL", "SELECT DiskNumber, DriveLetter FROM MSFT_Partition"))
        {
            object? letterObj = part.CimInstanceProperties["DriveLetter"].Value;
            char letter = letterObj is char c ? c : Convert.ToChar(letterObj ?? '\0');
            if (letter == '\0') continue;
            string disk = part.CimInstanceProperties["DiskNumber"].Value?.ToString() ?? "";
            // On simple systems MSFT_PhysicalDisk.DeviceId equals the disk number; Storage Spaces break this mapping.
            result[char.ToUpperInvariant(letter)] = physical.GetValueOrDefault(disk, DriveKind.Unknown);
        }
        return result;
    }

    private static DriveKind Classify(int mediaType, int busType) => busType switch
    {
        17 => DriveKind.Nvme,
        7 => DriveKind.Usb,
        _ => mediaType switch { 4 => DriveKind.SataSsd, 3 => DriveKind.Hdd, _ => DriveKind.Unknown },
    };
}
```

**Placement advice rules (keep them simple and explained):**

| Game trait | Suggest |
|---|---|
| Uses DirectStorage (known list, or `dstorage.dll`/`dstoragecore.dll` in the folder) | NVMe |
| Large open world, frequent streaming, long load screens | NVMe or SATA SSD |
| Played this week (playtime from launcher data) | SSD |
| Not played in 90 days and > 30 GB | HDD or uninstall (with save protection) |
| On USB drive | Fine for storage; warn about sleep/eject and anti-cheat titles that dislike removable drives (**unverified**) |

Never claim FPS gains from drive moves; claim **load time and stutter** improvements, and only where the game streams assets.

---

## Moving games

### Decision table

| Launcher | Supported move | Your tool should |
|---|---|---|
| Steam | Settings → Storage → select game → Move (built-in) | Recommend and deep-link: open `steam://open/storage` (from memory; **verify**) or show steps |
| Xbox app | Game → Manage → Files → Move | Show steps; never touch `WindowsApps`/`XboxGames` ACLs |
| Epic | No mover (from memory); workaround: move folder → in Epic start install to the parent of the moved folder → Epic verifies and adopts | Guide the user through it; or offer the journaled junction |
| GOG Galaxy | "Import folder" after manual move | Copy, verify, then let the user import |
| Ubisoft Connect / EA app / Battle.net | Change location / locate installed game (varies) | Show steps per launcher |
| Anything with kernel anti-cheat (Vanguard, EAC, BattlEye, Ricochet) | Launcher's own move only | **Disable** the junction option |

### Advanced: journaled move with a directory junction

A junction (`mklink /J old new`) makes the old path point to the new folder, so the launcher keeps working. Risks: launcher updates may replace the junction, some anti-cheat and DRM refuse reparse points, and uninstallers may delete the **target**. So: off by default, opt-in per game, with a journal and undo.

Not run — check before use.

```csharp
// JunctionMover.cs
using System.Diagnostics;
using System.Text.Json;

public sealed record MoveJournal(string GameName, string OriginalPath, string NewPath, DateTimeOffset At, string State);

public static class JunctionMover
{
    private static readonly string JournalPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GameTray", "moves.json");

    public static async Task MoveAsync(InstalledGame game, string destinationRoot, IProgress<double> progress, CancellationToken ct)
    {
        string src = Path.GetFullPath(game.InstallDir);
        string dst = Path.Combine(destinationRoot, Path.GetFileName(src.TrimEnd('\\')));
        if (Directory.Exists(dst)) throw new IOException($"{dst} already exists.");
        if (GameIsRunning(src)) throw new InvalidOperationException("Close the game and its launcher first.");

        var free = new DriveInfo(Path.GetPathRoot(dst)!).AvailableFreeSpace;
        var need = DiskUsage.Measure(src, ct).LogicalBytes;
        if (free < need * 1.05) throw new IOException("Not enough free space on the destination drive.");

        await AppendJournal(new MoveJournal(game.Name, src, dst, DateTimeOffset.UtcNow, "copying"));
        await CopyTreeVerifiedAsync(src, dst, progress, ct);              // copy + size/hash check per file

        string backup = src + ".gametray-old";
        Directory.Move(src, backup);                                       // atomic rename on the same volume
        try
        {
            RunMklinkJunction(src, dst);
        }
        catch
        {
            Directory.Move(backup, src);                                   // roll back
            throw;
        }
        await AppendJournal(new MoveJournal(game.Name, src, dst, DateTimeOffset.UtcNow, "linked"));
        // Only delete the old copy after the user has launched the game once from the new location.
    }

    private static void RunMklinkJunction(string link, string target)
    {
        var psi = new ProcessStartInfo("cmd.exe") { UseShellExecute = false, CreateNoWindow = true };
        psi.ArgumentList.Add("/c");
        psi.ArgumentList.Add("mklink");
        psi.ArgumentList.Add("/J");
        psi.ArgumentList.Add(link);
        psi.ArgumentList.Add(target);
        using var p = Process.Start(psi)!;
        p.WaitForExit();
        if (p.ExitCode != 0) throw new IOException("mklink /J failed.");
    }

    private static bool GameIsRunning(string folder) =>
        Process.GetProcesses().Any(p =>
        {
            try { return p.MainModule?.FileName?.StartsWith(folder, StringComparison.OrdinalIgnoreCase) == true; }
            catch { return false; } // access denied for protected processes: fine, we only need our own user's
        });

    private static async Task CopyTreeVerifiedAsync(string src, string dst, IProgress<double> progress, CancellationToken ct)
    {
        var files = Directory.EnumerateFiles(src, "*", new EnumerationOptions { RecurseSubdirectories = true, AttributesToSkip = FileAttributes.ReparsePoint }).ToList();
        long total = files.Sum(f => new FileInfo(f).Length), done = 0;
        foreach (string file in files)
        {
            ct.ThrowIfCancellationRequested();
            string rel = Path.GetRelativePath(src, file);
            string target = Path.Combine(dst, rel);
            Directory.CreateDirectory(Path.GetDirectoryName(target)!);
            await using (var input = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.Read, 1 << 20, useAsync: true))
            await using (var output = new FileStream(target, FileMode.CreateNew, FileAccess.Write, FileShare.None, 1 << 20, useAsync: true))
                await input.CopyToAsync(output, ct);
            if (new FileInfo(target).Length != new FileInfo(file).Length) throw new IOException($"Size mismatch: {rel}");
            File.SetLastWriteTimeUtc(target, File.GetLastWriteTimeUtc(file));
            done += new FileInfo(file).Length;
            progress.Report((double)done / Math.Max(1, total));
        }
    }

    private static async Task AppendJournal(MoveJournal entry)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(JournalPath)!);
        var list = File.Exists(JournalPath)
            ? JsonSerializer.Deserialize<List<MoveJournal>>(await File.ReadAllTextAsync(JournalPath)) ?? []
            : [];
        list.Add(entry);
        string tmp = JournalPath + ".tmp";
        await File.WriteAllTextAsync(tmp, JsonSerializer.Serialize(list, new JsonSerializerOptions { WriteIndented = true }));
        File.Move(tmp, JournalPath, overwrite: true);
    }
}
```

`GameIsRunning` uses `MainModule`, which opens processes with broader rights; in a real gaming utility use the **process-access gate** with `PROCESS_QUERY_LIMITED_INFORMATION` + `QueryFullProcessImageName` from [[Anti-Cheat Compatibility Checklist]] instead. Undo = delete the junction (`Directory.Delete(link)` on a junction removes only the link), move the folder back with the same verified copy, and clear the journal entry. Use a hash check (xxHash, see [[File Utilities Build Guide]]) instead of the size check for a stricter copy.

---

## Shader caches and launcher caches

### What they are
Games compile shaders for your exact GPU and driver. Drivers and games keep the results so later sessions do not stutter. A **driver update** usually invalidates them automatically. Clearing caches:
- **Frees space** (often 1–10 GB in total; the NVIDIA cache has a configurable size limit in the NVIDIA Control Panel/App, from memory).
- **Can fix** rare corruption (crashes or graphical glitches right after a driver change).
- **Causes stutter** in the next sessions of every affected game while shaders recompile. Many modern games precompile on the first launch after a clear (a long "compiling shaders" screen).

### Allowlist (Windows, from memory; **verify each path on current drivers**)

| Cache | Path | Owner |
|---|---|---|
| DirectX shader cache (Windows) | `%LOCALAPPDATA%\D3DSCache` | Windows; also cleaned by Disk Cleanup "DirectX Shader Cache" |
| NVIDIA DX cache | `%LOCALAPPDATA%\NVIDIA\DXCache` | NVIDIA driver |
| NVIDIA GL/Vulkan cache | `%LOCALAPPDATA%\NVIDIA\GLCache` | NVIDIA driver |
| NVIDIA per-user (older) | `%LOCALAPPDATA%Low\NVIDIA\PerDriverVersion\DXCache` | NVIDIA driver (older versions) |
| AMD DX caches | `%LOCALAPPDATA%\AMD\DxCache`, `%LOCALAPPDATA%\AMD\DxcCache` | AMD driver |
| AMD Vulkan / GL caches | `%LOCALAPPDATA%\AMD\VkCache`, `%LOCALAPPDATA%\AMD\GLCache` | AMD driver |
| Intel caches | `%LOCALAPPDATA%Low\Intel\ShaderCache` (**unverified**) | Intel driver |
| Steam shader pre-caching | `<library>\steamapps\shadercache\<appid>` | Steam (mostly Vulkan/OpenGL; Steam may re-download) |
| Steam download leftovers | `<library>\steamapps\downloading\<appid>` (only when no download is active) | Steam |
| Crash dumps | `%LOCALAPPDATA%\CrashDumps` | Windows Error Reporting |

**Never** delete outside the allowlist, never delete a game's own data folders, and never touch `steamapps\common`, save folders, or anything under `Program Files` except through the launcher.

Not run — check before use. Cleaner with dry run, locked-file tolerance and a size report:

```csharp
// CacheCleaner.cs
public sealed record CacheTarget(string Label, string Path, string Warning);
public sealed record CleanResult(string Label, long BytesFreed, int FilesDeleted, int FilesLocked);

public static class CacheCleaner
{
    public static IReadOnlyList<CacheTarget> KnownTargets()
    {
        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string localLow = Path.Combine(Path.GetDirectoryName(local)!, "LocalLow");
        const string stutter = "Games may stutter or show a 'compiling shaders' screen next time they start.";
        return
        [
            new("DirectX shader cache", Path.Combine(local, "D3DSCache"), stutter),
            new("NVIDIA DirectX cache", Path.Combine(local, "NVIDIA", "DXCache"), stutter),
            new("NVIDIA OpenGL/Vulkan cache", Path.Combine(local, "NVIDIA", "GLCache"), stutter),
            new("AMD DirectX cache", Path.Combine(local, "AMD", "DxCache"), stutter),
            new("AMD DXC cache", Path.Combine(local, "AMD", "DxcCache"), stutter),
            new("AMD Vulkan cache", Path.Combine(local, "AMD", "VkCache"), stutter),
            new("Crash dumps", Path.Combine(local, "CrashDumps"), "Removes crash reports you might need for support."),
        ];
    }

    public static CleanResult Clean(CacheTarget target, bool dryRun)
    {
        if (!Directory.Exists(target.Path)) return new(target.Label, 0, 0, 0);
        long freed = 0; int deleted = 0, locked = 0;
        var opts = new EnumerationOptions { RecurseSubdirectories = true, IgnoreInaccessible = true, AttributesToSkip = FileAttributes.ReparsePoint };
        foreach (var file in new DirectoryInfo(target.Path).EnumerateFiles("*", opts))
        {
            try
            {
                long len = file.Length;
                if (!dryRun) file.Delete();
                freed += len; deleted++;
            }
            catch (IOException) { locked++; }              // in use by a running game or the driver: skip
            catch (UnauthorizedAccessException) { locked++; }
        }
        if (!dryRun)
        {
            foreach (var dir in new DirectoryInfo(target.Path).EnumerateDirectories("*", opts).OrderByDescending(d => d.FullName.Length))
            {
                try { if (!dir.EnumerateFileSystemInfos().Any()) dir.Delete(); } catch { /* ignore */ }
            }
        }
        return new(target.Label, freed, deleted, locked);
    }
}
```

UX: show each cache with its size (dry run), a tick box per row, the warning text, and a single "Clean selected" button disabled while any profiled game or launcher is running. After cleaning, show "Freed 4.2 GB. 37 files were in use and were skipped."

---

## Protect saves before uninstalling
- Many games keep saves outside the install folder (`Documents\My Games`, `%APPDATA%`, `%LOCALAPPDATA%`, `Saved Games`), some inside it, some only in cloud sync.
- Before suggesting "uninstall to free space", check cloud sync status where known (Steam Cloud flag in the app's data is not reliably local, so say "check Steam Cloud") and offer a **save snapshot** using a save-location database. The open-source **Ludusavi manifest** (derived from PCGamingWiki, from memory) lists save paths for thousands of games; check its licence before bundling.
- Snapshot design, restore and journaling: [[Game-Adjacent Tools Build Guide]].

---

## What great looks like (acceptance bar)
- [ ] Lists games from every installed launcher with name, launcher, drive, drive type, size on disk, last played (where known).
- [ ] Sizes are on-disk sizes; scanning is incremental and cancellable; UI stays responsive.
- [ ] Moves use the launcher's own route first; any junction move is journaled, verified and undoable, and disabled for kernel anti-cheat titles.
- [ ] Placement advice is explained ("DirectStorage title on HDD: long loads") and never promises FPS.
- [ ] Cache cleaner uses an allowlist, dry-run sizes, warnings, and skips locked files.
- [ ] Never deletes saves; offers snapshots before uninstall suggestions.
- [ ] Works without admin for scanning and cache cleaning (admin only if a launcher requires it to move).

## What the best tools do (feature benchmark)

| Tool | Worth copying |
|---|---|
| Steam Storage Manager | Per-drive bar chart, per-game sizes, move/uninstall in one place |
| Xbox app storage view | Clear drive list and "Move" with progress |
| WizTree / WinDirStat-style analysers | Fast MFT-based scanning, treemaps (WizTree reads the MFT directly with admin) |
| Playnite (open source library manager) | Unified library across launchers, extensible metadata |
| Windows Storage Sense / Disk Cleanup | Trusted cache categories with plain descriptions |

---

## Worked example: storage tab in a gaming tray utility

1. **Scan on demand** (and weekly when idle): Steam, Epic, GOG, Ubisoft, Xbox folders. Show launcher-reported sizes instantly, then fill in measured on-disk sizes in the background, newest-played first.
2. **Drive panel:** one bar per drive (used by games / other / free) with drive type labels (NVMe, SATA SSD, HDD, USB) from `DriveKinds`.
3. **Suggestions list** (max 5, dismissible): "A DirectStorage title on the HDD → move to NVMe (Steam: Storage → Move)"; "Three games not played for 6 months use 212 GB → review"; "Shader caches use 6.1 GB → clean (games may stutter next launch)".
4. **Actions:** "Open in launcher's storage manager" (primary), "Advanced: move with junction" (hidden behind an Advanced toggle, blocked for anti-cheat titles in the profile's `AntiCheat` field from [[Anti-Cheat Compatibility Checklist]]), "Snapshot saves", "Clean caches".
5. **Safety:** every action is logged in the utility's journal; the watchdog checks for half-finished moves on start-up and offers "Finish" or "Undo" ([[Project Walkthrough - Gaming Tray Utility]] journal pattern).

## Second worked example: shader cache and optional content in your own indie game

Different project: an indie game developer (Unity, Godot or a custom engine) wants fewer "my game stutters" reports and a smaller base download.

1. **Precompile/warm shaders** at first launch or in a loading screen: Unity's `ShaderVariantCollection.WarmUp` / PSO tracing (Unity 6 PSO cache features, **verify** current API names), Godot 4's ubershader approach plus pipeline cache, or your own engine's PSO cache. Show a progress bar labelled "Preparing shaders (first launch only)".
2. **Version the cache** by driver version + GPU + game build: store it under `%LOCALAPPDATA%\<Studio>\<Game>\ShaderCache\<hash>`; when the hash changes, delete old folders automatically. This avoids corrupt-cache bugs after driver updates.
3. **Settings → "Clear shader cache" button** with the honest stutter warning — the same message as the utility above, so players learn one vocabulary.
4. **Optional HD texture pack** as Steam DLC (separate depot) or an in-game download; the game checks for the pack's presence and falls back to standard textures. Show sizes in the settings menu so players on small SSDs can choose.
5. **DirectStorage** (if used): detect NVMe through the DirectStorage runtime's own reporting and keep a fallback path for SATA/HDD; tell players on HDD that loads will be longer instead of crashing or stalling.
6. Ship notes in the store page's system requirements: "SSD required" or "SSD recommended" based on measured load times ([[Store Listing and Screenshots for a Gaming Utility]] has the listing conventions; the same honesty applies to games).

---

## Common AI mistakes on game storage tools

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Moving a game by copying its folder and deleting the original | Launcher loses track; reinstall/redownload | Launcher's mover, or journaled junction with verification |
| Summing `FileInfo.Length` and calling it disk usage | Wrong for compressed/sparse files and clusters | `GetCompressedFileSizeW` + cluster rounding |
| Following junctions while measuring | Double counts moved games | Skip reparse points |
| Deleting everything named "cache" under AppData | Destroys settings, saves, logins | Explicit allowlist |
| Clearing shader caches as a "performance boost" | Causes stutter next sessions | Offer for space or corruption fixes, with warning |
| Junctioning anti-cheat titles | Launch failures, potential flags | Disable for kernel anti-cheat titles |
| Writing to launcher databases (Epic manifests, Galaxy DB) | Corrupts launcher state | Read-only; guide the user through the launcher |
| Claiming NVMe raises FPS | Usually untrue | Load times and streaming stutter only |
| Opening every game process with full access to check if it runs | Anti-cheat risk | Limited query gate only |

## Pitfalls
- **Steam library on a removed drive.** `libraryfolders.vdf` lists it; the folder is missing. Fix: show "offline library" instead of an error.
- **Duplicate installs** (same game in Steam and Epic, or two Steam libraries after a failed move). Fix: flag same `installdir` names on different drives.
- **Long paths** (> 260 chars) in some games. Fix: .NET handles long paths when the app manifest opts in and Windows long paths are enabled; test.
- **OneDrive-redirected Documents** saves are "online-only" placeholders; copying triggers downloads. Fix: detect cloud placeholders (`FILE_ATTRIBUTE_RECALL_ON_DATA_ACCESS`) and warn.
- **Antivirus slowdowns** while scanning 100k files. Fix: cache results; scan incrementally.
- **Xbox/Game Pass folders** deny listing in places. Fix: use the Xbox app's own storage view for those; show the size you can measure.

## Checklist
- [ ] All supported launchers scanned read-only; offline libraries handled.
- [ ] On-disk sizes with cancellation and caching.
- [ ] Drive kinds detected; placement advice explained.
- [ ] Launcher-native move first; junction path journaled, verified, undoable, anti-cheat-aware.
- [ ] Cache cleaner allowlist, dry run, warnings, locked-file handling, games closed.
- [ ] Save snapshot offered before uninstall suggestions.
- [ ] No writes to launcher databases or game folders.

## Quick reference

| Task | API / path |
|---|---|
| Steam path | `HKCU\Software\Valve\Steam\SteamPath` |
| Steam libraries | `steamapps\libraryfolders.vdf` |
| Steam game size | `appmanifest_<id>.acf` → `SizeOnDisk` |
| Epic manifests | `%ProgramData%\Epic\EpicGamesLauncher\Data\Manifests\*.item` |
| GOG | `HKLM\SOFTWARE\WOW6432Node\GOG.com\Games\<id>` |
| On-disk size | `GetCompressedFileSizeW` |
| Drive kind | CIM `MSFT_PhysicalDisk` (`MediaType`, `BusType`) |
| Junction | `mklink /J <link> <target>` |
| Compression | `compact /c /s /exe:lzx <files>`; undo `compact /u /s /exe` |
| Windows cache cleanup UI | `cleanmgr` (Disk Cleanup) or Settings → Storage |

## FAQ
**Is it safe to delete the DirectX shader cache?** Yes in the sense that Windows and drivers rebuild it; expect stutter or shader compilation on the next launches.

**Do junctions break Steam?** Steam itself usually follows junctions, but updates, verification and some games can misbehave; Steam's built-in mover is the right tool.

**Should games go on the system drive?** Only if it is the fastest drive and has space; keep 15–20 % free on SSDs for performance and wear levelling.

**Can I move Game Pass games with file copy?** No. Use the Xbox app's Move; the folders are protected and registered as packages.

**How do I detect DirectStorage games?** Look for `dstorage.dll`/`dstoragecore.dll` in the game folder, plus a curated list; label it "likely" when only the DLL is found.

**Does NTFS compression hurt FPS?** Rarely measurable for games with compressed assets; measure with the A/B harness in [[Performance Tweaks - Real vs Placebo]] before advertising anything.

## Unverified / changes fast
- Launcher file locations and formats (Epic `InstallSize` field, EA app, Battle.net, Riot), Steam storage deep link.
- Exact shader cache paths for current NVIDIA, AMD and Intel drivers; NVIDIA cache size setting location in the NVIDIA App.
- `MSFT_PhysicalDisk` `BusType`/`MediaType` numeric values.
- Anti-cheat behaviour with junctions, compression and USB drives.
- Ludusavi manifest licence and source.
- Unity PSO cache API names in Unity 6.

## Real-world references
- Repos: Playnite (library scanning across launchers, MIT, from memory), Ludusavi (save backup + manifest), WinDirStat (GPL). See [[Reference Repos - Gaming Utilities and Hardware Tools]] and [[Reference Repos - Windows Desktop Apps]].
- Docs: Microsoft Learn `GetCompressedFileSizeW`, `MSFT_PhysicalDisk` class, `compact` command, DirectStorage overview. See [[Official Documentation Directory]].

## Sources
- Microsoft Learn: `GetCompressedFileSizeW`, `MSFT_PhysicalDisk`, `compact` (from memory; not re-fetched this session).
- Steam library and manifest formats: as documented in [[Steam Tools Build Guide]] (vault note, checked 2026-11).
- No web pages were fetched specifically for this note on 2026-12-01; all fast-changing facts are listed under "Unverified / changes fast".

## Related
- [[Gaming Utility Apps MOC]] · [[Launchers, Capture and Integrations]] · [[Steam Tools Build Guide]]
- [[Game-Adjacent Tools Build Guide]] · [[File Utilities Build Guide]] · [[Performance Tweaks - Real vs Placebo]]
- [[Anti-Cheat Compatibility Checklist]] · [[Project Walkthrough - Gaming Tray Utility]] · [[Per-Game Profile Data Model and UI]]
