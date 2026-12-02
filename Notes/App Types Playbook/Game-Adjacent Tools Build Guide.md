---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, game-adjacent]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build tools that sit next to games safely: the hard anti-cheat line, a mod deployer with clean undeploy (copy or hardlink), a save-game snapshot tool, launcher library reading (Steam, Epic, GOG), crosshair-overlay rules, legal modding routes, and trust-first packaging."
use-when: ["building a mod manager or save-backup tool", "building a game launcher or library hub", "deciding whether an overlay or crosshair tool is safe", "integrating with official modding (Workshop, mod.io, Nexus Mods)", "checking a gaming tool idea against anti-cheat and game rules"]
stack: [csharp, dotnet, wpf, winui3, win32]
level: intermediate
---

# Game-Adjacent Tools Build Guide

> [!summary] TL;DR
> - Build **next to** the game, never inside it: no DLL injection, memory reading/writing, render hooks, DRM/launcher bypass or gameplay automation.
> - **Safe by design:** separate topmost windows, documented config/save files, launcher manifests and official URLs, public APIs, mods for games that officially support them.
> - **Mod deploy** = staging folder → copy or hardlink into the game with a manifest + backups → undeploy restores the game exactly. Refuse to deploy while the game runs.
> - **Save backups** (snapshot on change, one-click restore) are universally safe and loved.
> - Crosshair overlays are a **grey zone**: opt-in, per-game blocklist, no auto-start over competitive games.
> - Trust is the product: sign it, publish "what this app touches", never paywall safety.

## Use this note when
- You're building a mod manager, launcher/library hub, overlay, config editor, save-backup tool or server browser.
- Read first: [[Overlays, FPS Counters and Anti-Cheat Safety]], [[Anti-Cheat Compatibility Checklist]], [[Launchers, Capture and Integrations]], [[Game Detection and Per-Game Profiles]].
- Wrong note? Steam-specific APIs are [[Steam Tools Build Guide]]. Making a game is [[Game Engines & Gamedev MOC]]. Roblox is [[Roblox Development MOC]].

Part of [[App Types Playbook MOC]].

---

## The safety line (non-negotiable)

| Safe by design | Never build |
|---|---|
| Separate topmost windows drawn **outside** the game ([[Overlays, Widgets and Desktop Skins Build Guide]]) | DLL injection, render hooks (D3D/Vulkan present hooks) in protected games |
| Reading **documented** files: config files, save folders, launcher manifests | Reading or writing game **memory** |
| Mods for games that **officially support** them (Workshop, official mod folders, modding tools) | Mods for competitive/online games that forbid them, or any "advantage" mod |
| Launching games via official launcher URLs and executables | Bypassing launchers, DRM, licence checks or anti-cheat |
| Public APIs ([[Steam Tools Build Guide]]) | Automating gameplay: macros, aim or recoil assistance, bots |
| Asking the user to do risky steps themselves with clear warnings | Hiding what the tool does |

**Crosshair overlays are a grey zone.** A plain topmost window doesn't touch the game, but some competitive games and tournament rules ban *any* crosshair overlay, and kernel anti-cheats may flag unknown topmost windows (specific game policies weren't checked, **unverified**). Ship crosshairs with:
- a clear warning and a **per-game blocklist** (off by default for competitive titles you can't confirm),
- no auto-start over detected competitive games,
- a link to each game's own rules.

## Decision guide
| Idea | Verdict |
|---|---|
| Save-game backup | Build it |
| Mod manager for a single-player game with official or community-accepted mod folders | Build it, clean undeploy |
| Mod manager for an online competitive game | Don't |
| Launcher hub reading manifests, launching via URLs | Build it |
| Config/keybind sync between PCs (files only) | Build it, with backups |
| Crosshair overlay | Opt-in, blocklist, warnings |
| FPS counter via injection | Don't; use PresentMon/ETW-based reading only where safe ([[Overlays, FPS Counters and Anti-Cheat Safety]]) |
| Anything reading game memory | Don't |

---

## Stack
- **C# WPF/WinUI 3** desktop app with a tray icon ([[Windows Desktop Stack Picks]]).
- **Game detection:** process watching (WMI/ETW process-start events, or low-frequency polling). See [[Game Detection and Per-Game Profiles]].
- **Library data:** Steam local files (`libraryfolders.vdf`, `appmanifest_*.acf`); Epic `.item` JSON manifests under `C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests\`; GOG under `HKLM\SOFTWARE\WOW6432Node\GOG.com\Games\` (paths from memory, **unverified**).
- **Mods:** staging folder + deploy step (copy or hardlink) + manifest for clean removal.

## Folder layout
```text
ModKit/
  src/ModKit.Core/        # ModDeployer, SaveSnapshots, LibraryScanners/(Steam, Epic, Gog)
  src/ModKit.App/         # WPF: game list, mod list with load order, conflicts view
  %LOCALAPPDATA%\ModKit\  # runtime: staging\<game>\<mod>\, state\<game>\deploy.json, backups\
```

---

## Minimal working example 1: a safe mod deployer with clean undeploy (C#)

Mods live in **staging**; "deploy" copies them into the game folder, recording every file touched and backing up anything overwritten. "Undeploy" restores the game exactly.

Not run — check before use.
```csharp
using System.Text.Json;

record DeployManifest(List<string> Added, Dictionary<string, string> Backups);

static class ModDeployer
{
    public static void Deploy(string modDir, string gameDir, string stateDir)
    {
        Directory.CreateDirectory(stateDir);
        var manifestPath = Path.Combine(stateDir, "deploy.json");
        if (File.Exists(manifestPath)) throw new InvalidOperationException("Already deployed. Undeploy first.");

        var manifest = new DeployManifest(new List<string>(), new Dictionary<string, string>());
        var backupRoot = Path.Combine(stateDir, "backup");
        var gameRoot = Path.TrimEndingDirectorySeparator(Path.GetFullPath(gameDir)) + Path.DirectorySeparatorChar;

        foreach (var src in Directory.EnumerateFiles(modDir, "*", SearchOption.AllDirectories))
        {
            var rel = Path.GetRelativePath(modDir, src);
            var dest = Path.GetFullPath(Path.Combine(gameDir, rel));
            if (!dest.StartsWith(gameRoot, StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException($"Mod file escapes the game folder: {rel}"); // zip-slip guard

            if (File.Exists(dest))
            {
                var backup = Path.Combine(backupRoot, rel);
                Directory.CreateDirectory(Path.GetDirectoryName(backup)!);
                File.Copy(dest, backup, overwrite: true);
                manifest.Backups[rel] = backup;
            }
            else manifest.Added.Add(rel);

            Directory.CreateDirectory(Path.GetDirectoryName(dest)!);
            File.Copy(src, dest, overwrite: true);
            File.WriteAllText(manifestPath, JsonSerializer.Serialize(manifest)); // keep it current so a crash is recoverable
        }
    }

    public static void Undeploy(string gameDir, string stateDir)
    {
        var manifestPath = Path.Combine(stateDir, "deploy.json");
        var m = JsonSerializer.Deserialize<DeployManifest>(File.ReadAllText(manifestPath))!;
        foreach (var rel in m.Added)
        {
            var p = Path.Combine(gameDir, rel);
            if (File.Exists(p)) File.Delete(p);
        }
        foreach (var (rel, backup) in m.Backups)
            File.Copy(backup, Path.Combine(gameDir, rel), overwrite: true);
        File.Delete(manifestPath);
        Directory.Delete(Path.Combine(stateDir, "backup"), recursive: true);
    }
}
```
Note: the manifest is saved after the copy, so a crash between copy and save can leave one untracked file; for full safety, record the intent before copying. Undeploy leaves any empty folders the mod created; clean those up (only if empty).

### Hardlinks instead of copies (same volume only)
Not run — check before use.
```csharp
using System.Runtime.InteropServices;

static class Links
{
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CreateHardLink(string lpFileName, string lpExistingFileName, IntPtr lpSecurityAttributes);

    public static void HardLink(string existing, string link)
    {
        if (!CreateHardLink(link, existing, IntPtr.Zero))
            throw new IOException($"CreateHardLink failed ({Marshal.GetLastWin32Error()}): {link}");
    }
}
```
Hardlinks are instant and use no space, but **if the game edits a linked file it edits your staging copy too**, and they fail across drives (fall back to copy). Use `Path.GetPathRoot` to decide.

### Before deploying
- Refuse while the game runs: `Process.GetProcessesByName("GameExeName").Length > 0`.
- Show **conflicts**: two mods writing the same relative path → later in load order wins; show it.
- Record the game **build ID** (Steam `buildid` in the app manifest) so you can warn after game updates.

---

## Minimal working example 2: save-game snapshots

Not run — check before use.
```csharp
using System.IO.Compression;

static class SaveSnapshots
{
    public static string Take(string saveDir, string backupRoot, string game, int keep = 50)
    {
        Directory.CreateDirectory(backupRoot);
        var zip = Path.Combine(backupRoot, $"{game}_{DateTime.Now:yyyy-MM-dd_HH-mm-ss}.zip");
        ZipFile.CreateFromDirectory(saveDir, zip, CompressionLevel.Optimal, includeBaseDirectory: false);

        foreach (var old in new DirectoryInfo(backupRoot).GetFiles($"{game}_*.zip")
                     .OrderByDescending(f => f.CreationTimeUtc).Skip(keep))
            old.Delete(); // these are your own backups; still consider Recycle Bin
        return zip;
    }

    public static void Restore(string zip, string saveDir, string backupRoot, string game, string gameExeName)
    {
        if (System.Diagnostics.Process.GetProcessesByName(gameExeName).Length > 0)
            throw new InvalidOperationException("Close the game before restoring a save.");
        Take(saveDir, backupRoot, game + "_pre-restore");   // never lose the current state
        ZipFile.ExtractToDirectory(zip, saveDir, overwriteFiles: true);
    }
}
```
Trigger `Take` from a debounced `FileSystemWatcher` on the save folder (see [[File Utilities Build Guide]]); games often write saves in bursts and hold locks, so wait until files are unlocked. Common save locations: `%USERPROFILE%\Documents\My Games\`, `%USERPROFILE%\Saved Games\`, `%APPDATA%`, `%LOCALAPPDATA%`, `<Steam>\userdata\<id>\<appid>\` (Steam Cloud — be careful not to fight cloud sync). The community **Ludusavi** project maintains a big save-location database (from memory).

---

## Legal modding routes
| Route | What it is | Notes |
|---|---|---|
| **Steam Workshop** | Valve-hosted mods for games that enable it | Users subscribe in Steam; your tool can list and open items ([[Steam Tools Build Guide]]) |
| **mod.io** | Cross-platform mod hosting with an SDK/REST API, used by many games | API key and terms per game (**unverified** details) |
| **Nexus Mods** | Largest PC mod site | Register your app for API access and follow its terms; premium-only download links for free users are restricted (from memory, **unverified**) |
| **Official tools** | Creation Kit, map editors, Unity/Unreal modkits | Follow the game's EULA |
| **Community loaders** for single-player games | BepInEx (Unity), Fabric/Forge (Minecraft Java), SKSE (Skyrim) | Single-player/offline only; respect each project's licence |

Never rehost other authors' mods without permission. Link to the source page instead.

## Launchers and library hubs
- Read installed games from each launcher's **own manifests** and launch through **official URLs** (`steam://rungameid/<appid>`; Epic uses `com.epicgames.launcher://apps/<id>?action=launch`, from memory). Never call the game exe directly when the launcher handles DRM and updates.
- Cache box art locally and respect each store's terms for artwork use (not checked).
- Per-game actions before and after launch (display profile, audio device, close the browser) are the "cool" part ([[Per-Game Profile Data Model and UI]]).

---

## Package and publish
- Signed installer with auto-update ([[Packaging and Installers]], [[Code Signing and SmartScreen]]). An unsigned "game tool" is assumed to be a cheat.
- Publish a **"What this app does and doesn't touch"** page. It builds trust and answers anti-cheat vendors' and studios' questions ([[Marketing a PC Utility]]).
- **Mod-site APIs:** register your app and follow their terms (not checked this session).
- Don't run elevated. Suggest game libraries outside `Program Files` so no admin is needed.

## Updates
Auto-update the app ([[Auto-Update Options]]); never while a game runs. Keep deploy-manifest and snapshot formats versioned and migrate them.

---

## Monetise
- **Free core, Pro convenience:** profiles, cloud backup of mod lists and saves, multiple installs, themes.
- **Never paywall safety** (backups, undeploy).
- **Don't sell mods you didn't make.** Paid mods are a minefield.
- See [[Free vs Pro Feature Splits]] and [[Selling Apps MOC]].

---

## Feature ideas for this type
1. **Save-game backup with snapshots**: watch, version every save, one-click restore (example above).
2. **Mod list sharing**: export a modlist with versions and source links; friends import it (links only, no rehosting).
3. **Settings sync for supported games**: back up and restore config files (sensitivity, keybinds) between PCs.
4. **"Competitive mode" kill switch**: one hotkey shuts down overlays, recorders and helpers before ranked.
5. **Crosshair designer outside games**: exports codes for games with official crosshair-code systems, so nothing overlays the game.
6. **Game-update watcher**: warns "Game X updated; your 12 mods may break" using build IDs.
7. **Server browser** for games with public server-list APIs or query protocols that the game documents.
8. **Shader cache cleaner** guide-tool that opens the vendor's own controls (no deleting unknown files).
9. **Playtime goals** across launchers with gentle reminders.
10. **Roblox experience launcher** for your own games and favourites via official `roblox://` links (from memory) ([[Roblox Development MOC]]).

## Good existing examples to study
- **Vortex** and **Mod Organizer 2**: staging/virtual deploy, load order, conflicts.
- **r2modman / Thunderstore Mod Manager**: profiles for BepInEx games.
- **Playnite**: open-source launcher hub reading many stores.
- **Ludusavi**: save-backup with a community location database.
- **Steam's own Workshop UI**: the gold standard of "safe by design".

## Library scanning for Epic and GOG (code)
Steam's VDF parsing is in [[Steam Tools Build Guide]]. Epic and GOG are simpler: Epic writes one JSON `.item` file per installed game, GOG writes a registry key per game. Paths below are from memory and must be tested on a real install (**unverified**).

Not run — check before use.
```csharp
using System.Text.Json;
using Microsoft.Win32;

public sealed record InstalledGame(string Store, string Id, string Name, string InstallDir, string LaunchUri);

public static class LibraryScanners
{
    public static IEnumerable<InstalledGame> Epic()
    {
        var dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),
                               @"Epic\EpicGamesLauncher\Data\Manifests");
        if (!Directory.Exists(dir)) yield break;
        foreach (var file in Directory.EnumerateFiles(dir, "*.item"))
        {
            JsonElement j;
            try { j = JsonDocument.Parse(File.ReadAllText(file)).RootElement; } catch (JsonException) { continue; }
            string Get(string k) => j.TryGetProperty(k, out var v) ? v.GetString() ?? "" : "";
            var appName = Get("AppName");
            yield return new InstalledGame("Epic", appName, Get("DisplayName"), Get("InstallLocation"),
                $"com.epicgames.launcher://apps/{Uri.EscapeDataString(appName)}?action=launch&silent=true");
        }
    }

    public static IEnumerable<InstalledGame> Gog()
    {
        using var root = Registry.LocalMachine.OpenSubKey(@"SOFTWARE\WOW6432Node\GOG.com\Games");
        if (root is null) yield break;
        foreach (var id in root.GetSubKeyNames())
        {
            using var k = root.OpenSubKey(id);
            if (k is null) continue;
            yield return new InstalledGame("GOG", id, k.GetValue("gameName") as string ?? id,
                k.GetValue("path") as string ?? "", $"goggalaxy://openGameView/{id}");
        }
    }
}
```
Read-only registry access under `HKLM` needs no admin rights. Launch through the URI with `Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true })` so the store handles DRM, updates and cloud saves. The GOG Galaxy URI form is **unverified**; launching the exe from `path` is acceptable for DRM-free GOG games.

## Worked example
**Build a small real one end to end: "SaveGuard", a tray tool that snapshots one game's saves automatically and restores them in two clicks.** Safe by design: it only reads and writes the save folder the user picks.

1. `dotnet new wpf -n SaveGuard` with `<UseWindowsForms>true</UseWindowsForms>` for the tray icon; reuse `SaveSnapshots` from example 2.
2. Settings JSON at `%LOCALAPPDATA%\SaveGuard\settings.json`: game name, exe name, save folder, keep count, and a "Steam Cloud game" flag.
3. A `FileSystemWatcher` on the save folder feeds a 10-second debounce. When it fires, wait until no file is locked, then snapshot.
4. Tray menu: **Snapshot now**, **Restore...** (submenu of the latest 10 snapshots with times), **Open backups folder**, **Pause**, **Exit**.
5. Restore refuses while the game runs and always takes a `pre-restore` snapshot first. For Steam Cloud games it warns: "Turn off Steam Cloud for this game or go offline first, or Steam may put the old save back."
6. Test: play, quit, check a snapshot appears; delete the save folder; restore; launch the game and load.

Not run — check before use.
```csharp
// SaveWatcher.cs - debounced, lock-aware snapshots
public sealed class SaveWatcher : IDisposable
{
    readonly FileSystemWatcher _fsw;
    readonly System.Threading.Timer _debounce;
    readonly Settings _s;
    public event Action<string>? Snapshotted;
    public bool Paused { get; set; }

    public SaveWatcher(Settings s)
    {
        _s = s;
        _debounce = new System.Threading.Timer(_ => TrySnapshot(), null, Timeout.Infinite, Timeout.Infinite);
        _fsw = new FileSystemWatcher(s.SaveDir) { IncludeSubdirectories = true, InternalBufferSize = 64 * 1024,
            NotifyFilter = NotifyFilters.LastWrite | NotifyFilters.FileName | NotifyFilters.Size };
        _fsw.Changed += Bump; _fsw.Created += Bump; _fsw.Renamed += (o, e) => Bump(o, e);
        _fsw.Error += (_, _) => Bump(null, null!);          // buffer overflow: just snapshot later
        _fsw.EnableRaisingEvents = true;
    }

    void Bump(object? _, FileSystemEventArgs __) { if (!Paused) _debounce.Change(TimeSpan.FromSeconds(10), Timeout.InfiniteTimeSpan); }

    void TrySnapshot()
    {
        if (AnyLocked(_s.SaveDir)) { _debounce.Change(TimeSpan.FromSeconds(5), Timeout.InfiniteTimeSpan); return; }
        try { Snapshotted?.Invoke(SaveSnapshots.Take(_s.SaveDir, _s.BackupDir, _s.GameKey, _s.Keep)); }
        catch (IOException) { _debounce.Change(TimeSpan.FromSeconds(15), Timeout.InfiniteTimeSpan); }
    }

    static bool AnyLocked(string dir)
    {
        foreach (var f in Directory.EnumerateFiles(dir, "*", SearchOption.AllDirectories))
        {
            try { using var _ = File.Open(f, FileMode.Open, FileAccess.Read, FileShare.Read); }
            catch (IOException) { return true; }              // game still writing
        }
        return false;
    }

    public void Dispose() { _fsw.Dispose(); _debounce.Dispose(); }
}

public sealed record Settings(string GameKey, string GameExe, string SaveDir, string BackupDir, int Keep, bool SteamCloud);
```

Not run — check before use.
```csharp
// Tray restore submenu (inside App.OnStartup)
var restore = new System.Windows.Forms.ToolStripMenuItem("Restore...");
restore.DropDownOpening += (_, _) =>
{
    restore.DropDownItems.Clear();
    foreach (var zip in new DirectoryInfo(s.BackupDir).GetFiles($"{s.GameKey}_*.zip")
                 .OrderByDescending(f => f.CreationTime).Take(10))
        restore.DropDownItems.Add(zip.CreationTime.ToString("ddd dd MMM HH:mm"), null, (_, _) =>
        {
            if (s.SteamCloud && System.Windows.MessageBox.Show(
                    "Steam Cloud may overwrite this restore. Turn off Steam Cloud for this game (Properties > General) first. Continue?",
                    "SaveGuard", System.Windows.MessageBoxButton.YesNo) != System.Windows.MessageBoxResult.Yes) return;
            try { watcher.Paused = true; SaveSnapshots.Restore(zip.FullName, s.SaveDir, s.BackupDir, s.GameKey, s.GameExe); }
            catch (InvalidOperationException ex) { System.Windows.MessageBox.Show(ex.Message, "SaveGuard"); }
            finally { watcher.Paused = false; }
        });
};
menu.Items.Add(restore);
```
`SaveSnapshots.Restore` extracts over the folder but leaves files that exist now and did not exist in the snapshot. For games that choke on extra files, clear the folder (after the pre-restore snapshot) before extracting. Grow it into multi-game support with the Ludusavi location list, then a Pro tier with cloud copies of the zips.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Safety | Every feature passes the safety-line table; a "What this app touches" page lists each folder, registry key, URL scheme and API |
| Reversibility | Any change to a game folder can be undone exactly, including after a crash mid-operation (journal written **before** each file operation) |
| Game running | Deploy, restore and config writes refuse while the game runs, with the game's name in the message |
| Updates | Detects game updates (build ID or exe hash) and tells the user which mods or saves may be affected |
| Speed | Library scan of Steam + Epic + GOG under 2 s; UI never blocks during copies (progress, cancel) |
| Conflicts | Shows which mod wins for each overlapping file, before deploying |
| Data | Settings, profiles and manifests are versioned JSON with migrations; backups are plain zips users can open without the app |
| Trust | Signed binaries, no admin, no telemetry without opt-in, no ads injected near game UI |
| Polish | Box art, search, keyboard navigation, controller-friendly big-picture view if it is a launcher, dark theme |

## What the best tools of this type do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Virtual file system: game folder never actually modified | Mod Organizer 2 (USVFS) | The gold standard for clean undeploy; hard to build, so copy/hardlink with a manifest is the realistic first step |
| Profiles (separate mod sets per playthrough) | MO2, r2modman, Prism Launcher | Users experiment without fear |
| One-click "Mod Manager Download" from the website | Vortex and MO2 via `nxm://`, r2modman via `ror2mm://` | Protocol handlers remove the download-unzip-copy chore |
| Load-order sorting with rules | LOOT (used by Vortex/MO2) | Turn community knowledge into automatic order |
| Shareable modpacks / collections | Nexus Collections, Thunderstore profile codes, Modrinth modpacks (`.mrpack`) | Sharing grows the user base |
| Save backup with a community location database | Ludusavi | Crowd-sourced data beats hand-coded paths |
| Unified library + metadata | Playnite, GOG Galaxy 2.0 | Extensions/plugins let the community add stores |
| Update checks per mod | CurseForge app, Modrinth app, r2modman | The #1 chore users want automated |
| Crash/log viewer with "which mod?" hints | MO2 log panel, Minecraft launchers | Turns support questions into self-service |

## Mod-site APIs (shapes, from memory, check each site's docs and terms)
| Site | Auth | Notes |
|---|---|---|
| **Modrinth** (Minecraft) | None for public reads; token for uploads | `https://api.modrinth.com/v2/...`; requires a descriptive `User-Agent` with contact info; documented rate limit around 300 requests/minute (**unverified**) |
| **CurseForge** | API key from the CurseForge for Studios console | Terms restrict some uses; distribution of files via third-party apps depends on the author's "allow third-party" setting (**unverified**) |
| **Nexus Mods** | Personal API key (`apikey` header) or SSO for registered apps | Direct download links for free users only via the `nxm://` link flow from the website; premium users can get links via API (**unverified**); register your app name with Nexus |
| **mod.io** | API key per game + OAuth for users | Cross-platform; many console-capable games use it |
| **Thunderstore** | None for public package lists | Per-community package index JSON; used by r2modman |
| **Steam Workshop** | Steam client or Web API | Let Steam download; your tool only lists/opens items |

## Registering an `nxm://`-style protocol handler (per user)
Not run — check before use.
```csharp
using Microsoft.Win32;

static void RegisterProtocol(string scheme, string exePath)
{
    using var k = Registry.CurrentUser.CreateSubKey($@"Software\Classes\{scheme}");
    k.SetValue("", $"URL:{scheme} Protocol");
    k.SetValue("URL Protocol", "");
    using var icon = k.CreateSubKey("DefaultIcon");
    icon.SetValue("", $"\"{exePath}\",0");
    using var cmd = k.CreateSubKey(@"shell\open\command");
    cmd.SetValue("", $"\"{exePath}\" --url \"%1\"");
}
// Ask before claiming a scheme another manager already owns (check the existing command first).
// In the app: parse with Uri, validate host/path strictly, and treat every field as untrusted input.
```
Single-instance forwarding matters here too: the browser launches a new process per click, which must hand the URL to the running app ([[Tray Startup Single Instance and Hotkeys]]).

## Conflict detection before deploy
Not run — check before use.
```csharp
public sealed record ModEntry(string Name, string StagingDir, int Priority); // higher priority wins

public static Dictionary<string, (string Winner, List<string> Losers)> FindConflicts(IEnumerable<ModEntry> mods)
{
    var owners = new Dictionary<string, List<ModEntry>>(StringComparer.OrdinalIgnoreCase);
    foreach (var m in mods)
        foreach (var f in Directory.EnumerateFiles(m.StagingDir, "*", SearchOption.AllDirectories))
        {
            var rel = Path.GetRelativePath(m.StagingDir, f);
            if (!owners.TryGetValue(rel, out var list)) owners[rel] = list = [];
            list.Add(m);
        }
    return owners.Where(kv => kv.Value.Count > 1)
        .ToDictionary(kv => kv.Key, kv =>
        {
            var ordered = kv.Value.OrderByDescending(m => m.Priority).ToList();
            return (ordered[0].Name, ordered.Skip(1).Select(m => m.Name).ToList());
        }, StringComparer.OrdinalIgnoreCase);
}
```
Show this as a table ("`textures/sword.dds`: **Better Swords** overrides **HD Pack**") with drag-to-reorder. Case-insensitive comparison matters on Windows; Linux/Proton paths may be case-sensitive.

## Crash-safe deploy journal (fixes the gap noted in example 1)
Write the intent first, then act, then mark done. On startup, any entry without `done` gets rolled back.

Not run — check before use.
```csharp
public sealed record JournalEntry(string Rel, string Kind /* add|replace */, string? Backup, bool Done);

static void AppendJournal(string path, JournalEntry e)
{
    using var fs = new FileStream(path, FileMode.Append, FileAccess.Write, FileShare.Read);
    using var w = new StreamWriter(fs);
    w.WriteLine(System.Text.Json.JsonSerializer.Serialize(e));
    w.Flush(); fs.Flush(flushToDisk: true);     // survive power loss
}
// Deploy loop: AppendJournal(intent) -> backup -> copy -> AppendJournal(intent with Done = true)
// Recovery: read all lines; for the last entry per Rel with Done = false, restore the backup or delete the added file.
```

## Second worked example: Modrinth modpack updater (cross-platform CLI, TypeScript)
A CLI that reads a Minecraft `mods/` folder, finds each jar on Modrinth by its SHA-1, and reports (or downloads) updates for a chosen game version and loader. Minecraft Java modding with Fabric/NeoForge is officially tolerated by Mojang for single-player and private servers; this tool only downloads files authors published on Modrinth.

Not run — check before use.
```ts
// mcup.ts — Node 22+, run with: npx tsx mcup.ts <modsDir> <gameVersion> <loader> [--apply]
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";

const UA = "example-dev/mcup/1.0 (contact: support@example.com)"; // Modrinth asks for an identifying UA
const API = "https://api.modrinth.com/v2";
const [dir, gameVersion, loader, flag] = process.argv.slice(2);
if (!dir || !gameVersion || !loader) { console.error("usage: mcup <modsDir> <gameVersion> <loader> [--apply]"); process.exit(2); }

const jars = (await readdir(dir)).filter((f) => f.endsWith(".jar"));
const hashes: Record<string, string> = {};
for (const f of jars) hashes[createHash("sha1").update(await readFile(join(dir, f))).digest("hex")] = f;

// One request for all hashes: latest compatible version for each file
const res = await fetch(`${API}/version_files/update`, {
  method: "POST",
  headers: { "content-type": "application/json", "user-agent": UA },
  body: JSON.stringify({ hashes: Object.keys(hashes), algorithm: "sha1", loaders: [loader], game_versions: [gameVersion] }),
});
if (!res.ok) { console.error(`Modrinth replied ${res.status}`); process.exit(3); }
const updates = (await res.json()) as Record<string, { name: string; files: { url: string; filename: string; primary: boolean; hashes: { sha1: string } }[] }>;

let changed = 0;
for (const [oldHash, v] of Object.entries(updates)) {
  const file = v.files.find((f) => f.primary) ?? v.files[0];
  if (!file || file.hashes.sha1 === oldHash) continue;           // already latest
  changed++;
  console.log(`${hashes[oldHash]}  ->  ${file.filename}`);
  if (flag === "--apply") {
    const bytes = Buffer.from(await (await fetch(file.url, { headers: { "user-agent": UA } })).arrayBuffer());
    if (createHash("sha1").update(bytes).digest("hex") !== file.hashes.sha1) throw new Error(`hash mismatch for ${file.filename}`);
    await rename(join(dir, hashes[oldHash]), join(dir, hashes[oldHash] + ".bak"));   // reversible
    await writeFile(join(dir, file.filename), bytes);
  }
}
const unknown = jars.length - Object.keys(updates).length;
console.log(`${changed} update(s); ${unknown} jar(s) not found on Modrinth or no compatible version.`);
```
Endpoint name and body shape (`/version_files/update`) are as remembered from the Modrinth v2 docs, **unverified**. Polish path: a TUI list with checkboxes, `--dry-run` default, a lockfile listing exact versions for sharing, and an `.mrpack` exporter. Distribute via npm (`npx mcup`) or as a single binary with `bun build --compile` ([[CLI Tools Build Guide]]).

## Detecting game start and stop without polling
Not run — check before use.
```csharp
// WMI process trace events (needs admin for Win32_ProcessStartTrace on some systems; fall back to 2 s polling)
using System.Management;   // NuGet: System.Management

var start = new ManagementEventWatcher(new WqlEventQuery("SELECT * FROM Win32_ProcessStartTrace"));
start.EventArrived += (_, e) =>
{
    var name = (string)e.NewEvent["ProcessName"];          // e.g. "eldenring.exe"
    if (KnownGames.TryGetValue(name, out var game)) OnGameStarted(game);
};
try { start.Start(); }
catch (ManagementException) { StartPollingFallback(TimeSpan.FromSeconds(2)); }  // non-admin: poll Process.GetProcesses()
```
Polling every 2–5 seconds with `Process.GetProcessesByName` is cheap and needs no admin; most tools use it. See [[Game Detection and Per-Game Profiles]].

## Common AI mistakes on game-adjacent tools
1. **Suggesting memory reading "just for stats"** (health, position). It is the same technique cheats use and gets accounts banned.
2. **Deploying into `Program Files` with elevation** instead of telling users to move the library.
3. **Non-atomic deploys** with no journal; a crash leaves the game half-modded.
4. **Rehosting mods** or bundling them in a modpack zip without permission. Link or download from the source per its API terms.
5. **Ignoring Steam Cloud** when restoring saves.
6. **Hard-coding save paths** instead of a data file users can extend (or Ludusavi's manifest).
7. **Case-sensitivity bugs** when the same tool runs under Proton/Linux.
8. **Running heavy scans while a game is in the foreground**, costing frames. Lower priority and pause during play.
9. **Using `FileSystemWatcher` without debounce**, snapshotting 40 times per save.
10. **Calling game exes directly** instead of the launcher URI, breaking DRM, updates and cloud saves.

---

## Pitfalls
- **Game updates overwrite modded files.** Detect version changes (hashes or the launcher's build ID) and offer to redeploy.
- **Antivirus:** writing into Program Files and using hardlinks looks odd. Sign the app and avoid admin.
- **Steam "Verify integrity"** restores originals and confuses your manifest. Handle "file changed underneath me".
- **Overlays in exclusive fullscreen** don't show; another reason never to hook rendering.
- **Kernel anti-cheat false flags** can happen for harmless tools. Provide a "competitive mode" that closes every overlay or helper ([[Anti-Cheat Compatibility Checklist]]).
- **Cloud saves:** restoring locally while Steam Cloud syncs can bring the old save back or create conflicts. Tell users to pause cloud sync or restore while offline.
- **Zip-slip** in mod archives: always check extracted paths stay inside the target.
- **Protocol-handler hijacking**: claiming `nxm://` silently when another manager owns it annoys users; ask first.
- **Untrusted URLs and archives**: parse `nxm://` and similar links strictly, and check every archive path (zip-slip).
- **Mod API terms**: some sites forbid bulk downloads or require an app registration and a real `User-Agent`.
- **Background scans during play** cost frame time; pause when a game is foreground.

## Checklist
- [ ] Passes the safety-line table above; no process memory access, no injection
- [ ] Deploy refuses while the game runs; undeploy tested after a crash mid-deploy
- [ ] Backups before every overwrite and before every save restore
- [ ] Competitive-mode kill switch; crosshair opt-in with blocklist
- [ ] "What this app touches" page; signed, non-elevated
- [ ] Mod-site API terms read and followed
- [ ] Deploy journal written before each file operation; recovery on startup tested by killing the app mid-deploy
- [ ] Conflict table shown before deploy
- [ ] Protocol handler registration asks before replacing another app's
- [ ] Mod-site API: registered app name, identifying `User-Agent`, rate limits respected

## Quick reference
| Thing | Value |
|---|---|
| Steam launch | `steam://rungameid/<appid>` |
| Steam build ID | `buildid` in `appmanifest_<appid>.acf` |
| Hardlink | `CreateHardLink(link, existing, IntPtr.Zero)` (same volume) |
| Game running? | `Process.GetProcessesByName("exe-without-.exe")` |
| Save folders | Documents\My Games, Saved Games, %APPDATA%, %LOCALAPPDATA% |

## FAQ
**Is a save backup tool ever risky with anti-cheat?**
No: it only copies files in the save folder while the game is closed or between writes. It never opens the game process. Still avoid restoring during play.

**Can I distribute a crosshair overlay?**
Yes as an opt-in tool with warnings and a per-game blocklist, but some competitive games and tournaments ban any overlay. Never start it automatically over a competitive game.

**Do I need admin rights?**
Not for saves, Steam/Epic/GOG manifests or launching via URIs. Mod deploys into `Program Files` might; recommend libraries outside it rather than elevating.

**Can my launcher show store artwork?**
Use the store's own CDN images only within their terms; caching for the user's own library view is common. Do not redistribute packs of artwork (**unverified** per store).

**How do I handle Steam Cloud?**
Detect it (`remotestorage` / the `userdata` folder for that app) and warn before restore. Snapshots themselves never conflict with Cloud.

**What should the free tier include?**
All safety features: snapshots, restore, undeploy. Charge for convenience: multiple games beyond a few, cloud copies, profiles and themes.

**How do I prove the tool is safe to worried users?**
Publish a "what this app touches" page, keep it open source or at least signed, and list the folders and registry keys it reads.
**Can I build a virtual file system like Mod Organizer 2?**
Possible but hard: MO2's USVFS hooks file APIs inside the game process, which is injection and conflicts with anti-cheat in online games. For a new tool, copy or hardlink with a journal; it is simpler and anti-cheat-neutral.

**Is Minecraft modding allowed?**
Mojang's usage guidelines allow mods for Java Edition (from memory); online servers set their own rules. Only download mods from their authors' pages or APIs.

**How do I add "Download with my manager" buttons to a mod site?**
Only the site can add the button; you register a protocol (like `nxm://`) the site already uses, or ask the site to support your app. Nexus requires app registration (**unverified** current process).

---

## Unverified / changes fast
- Epic and GOG manifest/registry paths and Epic launch URL format.
- Nexus Mods and mod.io API terms; Roblox URL scheme.
- Specific competitive games' rules on crosshair overlays.
- Modrinth `version_files/update` endpoint shape and rate limits; CurseForge third-party distribution rules; Nexus premium/free download-link rules and app registration.
- `Win32_ProcessStartTrace` admin requirement.

## Real-world references
- [[Template - WinUI 3 App]] and [[Template - WPF Tray Utility]] — starters for a launcher hub or tray tool.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Playnite, Ludusavi and mod managers to study.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how desktop tools structure core and shell.
- [[Platform Policies and Guidelines Directory]] — Steam, Epic and anti-cheat vendor policy links.
- Ludusavi (save backup, MIT): https://github.com/mtkennerly/ludusavi
- Playnite (launcher hub, MIT): https://github.com/JosefNemec/Playnite
- Steamworks Steam Cloud docs: https://partner.steamgames.com/doc/features/cloud

## Sources
- No new web pages were read specifically for this note; it builds on the vault's gaming-utility safety notes linked above. Steam launch and manifest facts are shared with [[Steam Tools Build Guide]].
- https://partner.steamgames.com/doc/webapi_overview — Steam Web API overview.
- https://docs.modrinth.com/api/ — Modrinth API v2 (from memory; re-check endpoints and User-Agent rule).
- https://github.com/ModOrganizer2/modorganizer — MO2 and USVFS design.
- https://github.com/ebkr/r2modmanPlus — r2modman profiles and protocol handling.
- https://loot.github.io/ — LOOT load-order sorting.

## Related
- [[Game Mods and Modding Tools Build Guide]] — writing mods and modding tools (loaders, Harmony, Workshop/mod.io uploads)
- [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Anti-Cheat Compatibility Checklist]] · [[Launchers, Capture and Integrations]]
- [[Game Detection and Per-Game Profiles]] · [[Per-Game Profile Data Model and UI]] · [[Gaming Utility Teardowns]]
- [[Steam Tools Build Guide]] · [[File Utilities Build Guide]] · [[Overlays, Widgets and Desktop Skins Build Guide]]
- [[App Types Playbook MOC]]
- [[Game Server Admin Panels and Dedicated Server Tools Build Guide]] — dedicated servers, RCON, backups and admin panels
