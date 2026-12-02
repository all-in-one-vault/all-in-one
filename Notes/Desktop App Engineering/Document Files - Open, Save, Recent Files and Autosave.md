---
created: 2026-12-01
updated: 2026-12-01
tags: [desktop, files, documents, autosave, recovery, drag-and-drop, wpf, winui3, tauri, electron]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Everything a document-based desktop app (editor, designer, level editor, notes, project files) needs around files: open/save dialogs in WPF and WinUI 3, dirty tracking and the Save / Don't Save / Cancel close flow, atomic saves that never corrupt a file, versioned file formats and migrations, autosave and crash recovery, detecting external changes, recent files and jump lists, opening files from Explorer and drag and drop, cloud-sync folders, plus Tauri and Electron equivalents."
use-when: ["building an app that opens and saves user documents or project files", "a crash or power cut corrupted a user's file", "adding autosave, crash recovery or 'restore unsaved work'", "implementing Save As, recent files, unsaved-changes prompts or a jump list", "supporting drag and drop of files onto the window or double-click from Explorer", "designing a file format that can change across app versions"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, win32, tauri, electron, typescript, rust]
level: intermediate
verified: 2026-12-01
---

# Document Files - Open, Save, Recent Files and Autosave

> [!summary] TL;DR
> - **Save atomically, always:** write to a temp file in the *same folder*, flush to disk, then `File.Replace` (or `File.Move(..., overwrite: true)`) over the original, keeping a `.bak`. A crash mid-save then leaves either the old file or the new one, never half of each.
> - **Track dirty state in one place** (a document object with a revision counter compared to the "saved revision"), show it in the title (`• Name — App` or `Name*`), and use a three-way close prompt: **Save / Don't Save / Cancel**, with Save defaulting and Cancel on Esc.
> - **Autosave ≠ save:** autosave writes recovery copies to `%LOCALAPPDATA%\App\Recovery` every 30–60 s when dirty; on next start after a crash, offer "Restore unsaved changes". Only explicit Save (or an opt-in "autosave to file" mode) touches the user's file.
> - **Version your format** from day one: a `formatVersion` field, migrations from every older version, refuse files from the future with a clear message. JSON in a ZIP container or a SQLite file are both solid choices.
> - **Open from anywhere:** command-line path (file association), single-instance hand-off, drag and drop, recent files list and the Windows jump list all go through one `OpenDocumentAsync(path)` method.

## Use this note when
- Your app has a File menu: notes, diagram/design tools, level or map editors, project files, configuration editors, budgeting files, image/audio editors.
- Users lost data, saw "file is corrupt", or overwrote each other's changes via OneDrive/Dropbox.
- **Read instead:**
  - Undo/redo and command history → [[Undo Redo and Command History]].
  - App settings and internal databases (not user documents) → [[Local Data Storage and Encryption]] and [[Notifications Settings Logging and System Integration]].
  - Registering file associations and protocol handlers → [[Windows Paths Registry and Protocol Handlers Reference]].
  - Single-instance argument forwarding → [[Tray Startup Single Instance and Hotkeys]].
  - Batch file tools (renamers, organisers) → [[File Utilities Build Guide]].
  - Path, encoding and time pitfalls → [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]].

## The document model

One class owns a document's identity, content, dirty state and file path. UI binds to it; commands call it.

Not run — check before use.
```csharp
// Document.cs — revision-based dirty tracking that plays well with undo
using CommunityToolkit.Mvvm.ComponentModel;

public sealed partial class Document : ObservableObject
{
    private long _revision;        // increments on every change (including undo/redo)
    private long _savedRevision;   // revision at last successful save/open

    [ObservableProperty] [NotifyPropertyChangedFor(nameof(DisplayName))] private string? _filePath;
    public DocumentContent Content { get; private set; }
    public Guid SessionId { get; } = Guid.NewGuid();   // names the recovery file

    public bool IsDirty => _revision != _savedRevision;
    public string DisplayName => FilePath is null ? "Untitled" : Path.GetFileNameWithoutExtension(FilePath);

    public Document(DocumentContent content, string? path)
    {
        Content = content;
        _filePath = path;
    }

    public void MarkChanged()
    {
        _revision++;
        OnPropertyChanged(nameof(IsDirty));
        Changed?.Invoke();
    }

    public void MarkSaved(string path, long revisionThatWasSaved)
    {
        FilePath = path;
        _savedRevision = revisionThatWasSaved; // a change made during an async save keeps the doc dirty
        OnPropertyChanged(nameof(IsDirty));
    }

    public long Revision => _revision;
    public event Action? Changed;
}
```

Why revisions instead of a bool: undoing back to the saved state could set `_revision` back to the saved number (if your undo stack tracks revisions), so "undo all changes" correctly clears the dirty marker. And edits made while an async save is running keep the document dirty.

**Title bar:** `"{DisplayName}{(IsDirty ? " •" : "")} — AppName"`. Also set the window's "modified" state for accessibility if your framework exposes it, and in WPF/WinUI the taskbar shows the title.

## Open and Save dialogs

### WPF (.NET 8+)

Not run — check before use.
```csharp
using Microsoft.Win32;

public static class FileDialogs
{
    public const string Filter = "Diagram files (*.diag)|*.diag|All files (*.*)|*.*";

    public static string? PickOpen(Window owner, string? initialDir)
    {
        var dlg = new OpenFileDialog
        {
            Filter = Filter,
            InitialDirectory = initialDir ?? Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments),
            Multiselect = false,
            CheckFileExists = true,
            ClientGuid = new Guid("6C8E4D7A-0000-4000-8000-000000000001"), // remembers last folder per app (pick your own GUID)
        };
        return dlg.ShowDialog(owner) == true ? dlg.FileName : null;
    }

    public static string? PickSave(Window owner, string? currentPath, string suggestedName)
    {
        var dlg = new SaveFileDialog
        {
            Filter = Filter,
            DefaultExt = ".diag",
            AddExtension = true,
            OverwritePrompt = true,
            FileName = currentPath is null ? suggestedName : Path.GetFileName(currentPath),
            InitialDirectory = currentPath is null ? null : Path.GetDirectoryName(currentPath),
            ClientGuid = new Guid("6C8E4D7A-0000-4000-8000-000000000001"),
        };
        return dlg.ShowDialog(owner) == true ? dlg.FileName : null;
    }

    public static string? PickFolder(Window owner)
    {
        var dlg = new OpenFolderDialog { Multiselect = false }; // added in .NET 8
        return dlg.ShowDialog(owner) == true ? dlg.FolderName : null;
    }
}
```

`ClientGuid` on WPF dialogs was added alongside `OpenFolderDialog` in .NET 8 (**verify** property availability on your target). Dialogs need an owner window so they're modal to the right window and appear on the same monitor.

### WinUI 3

The UWP-era pickers (`Windows.Storage.Pickers.FileOpenPicker`) work in desktop apps only after you associate them with your window handle, and they don't work when the app runs elevated.

Not run — check before use.
```csharp
using Windows.Storage.Pickers;
using WinRT.Interop;

public static async Task<string?> PickOpenAsync(Microsoft.UI.Xaml.Window window)
{
    var picker = new FileOpenPicker { SuggestedStartLocation = PickerLocationId.DocumentsLibrary };
    picker.FileTypeFilter.Add(".diag");
    InitializeWithWindow.Initialize(picker, WindowNative.GetWindowHandle(window)); // required in desktop apps
    var file = await picker.PickSingleFileAsync();
    return file?.Path;
}
```

Newer Windows App SDK releases add `Microsoft.Windows.Storage.Pickers` (window-ID based pickers designed for desktop apps, including elevated scenarios). Prefer them if your Windows App SDK 2.x version includes them (**verify** namespace and availability). Alternatively call the Win32 `IFileOpenDialog` through CsWin32 ([[Cookbook - Win32 and P-Invoke for Desktop Apps]]).

## The close and replace flows

Every action that would discard the current document goes through one guard: closing the window, File → New, File → Open (single-document apps), and app exit (including Windows shutdown).

Not run — check before use.
```csharp
// DocumentController.cs — one place for "may I discard this?"
public enum SaveChoice { Save, DontSave, Cancel }

public sealed class DocumentController(IDialogService dialogs, IDocumentStore store, IRecentFiles recent)
{
    public Document Current { get; private set; } = Document.CreateNew();

    public async Task<bool> ConfirmDiscardAsync()
    {
        if (!Current.IsDirty) return true;
        var choice = await dialogs.AskSaveChangesAsync(Current.DisplayName); // Save (default) / Don't Save / Cancel (Esc)
        return choice switch
        {
            SaveChoice.Save => await SaveAsync(),          // false if the user cancels Save As or save fails
            SaveChoice.DontSave => true,
            _ => false,
        };
    }

    public async Task<bool> SaveAsync() =>
        Current.FilePath is null ? await SaveAsAsync() : await SaveToAsync(Current.FilePath);

    public async Task<bool> SaveAsAsync()
    {
        var path = dialogs.PickSavePath(Current.FilePath, Current.DisplayName + ".diag");
        return path is not null && await SaveToAsync(path);
    }

    private async Task<bool> SaveToAsync(string path)
    {
        var revision = Current.Revision;
        var snapshot = Current.Content.Snapshot();          // immutable copy taken on the UI thread
        try
        {
            await Task.Run(() => store.SaveAtomic(path, snapshot));
            Current.MarkSaved(path, revision);
            recent.Add(path);
            RecoveryStore.Delete(Current.SessionId);
            return true;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            await dialogs.ShowErrorAsync($"Couldn't save \"{Path.GetFileName(path)}\".", Explain(ex));
            return false;                                     // document stays dirty; nothing lost
        }
    }

    public async Task OpenAsync(string path)
    {
        if (!await ConfirmDiscardAsync()) return;
        var content = await Task.Run(() => store.Load(path)); // throws FormatException with a friendly message
        Current = new Document(content, path);
        recent.Add(path);
    }

    private static string Explain(Exception ex) => ex switch
    {
        UnauthorizedAccessException => "You don't have permission to write there. Try Save As to a different folder.",
        IOException io when io.HResult == unchecked((int)0x80070070) => "The disk is full.",
        IOException io when io.HResult == unchecked((int)0x80070020) => "Another program is using the file. Close it and try again.",
        _ => ex.Message,
    };
}
```

Wire the window's `Closing` event: cancel the close, `await ConfirmDiscardAsync()`, then close again if allowed (async in `Closing` needs this cancel-then-reclose pattern because the event can't await).

Not run — check before use.
```csharp
// MainWindow.xaml.cs (WPF)
private bool _closeConfirmed;
protected override async void OnClosing(CancelEventArgs e)
{
    if (_closeConfirmed) { base.OnClosing(e); return; }
    e.Cancel = true;
    if (await _controller.ConfirmDiscardAsync())
    {
        _closeConfirmed = true;
        Dispatcher.BeginInvoke(Close); // re-enter after this handler returns
    }
}
```

**Windows shutdown/restart:** WPF raises `Application.SessionEnding`; you can't show a long dialog. Write a recovery snapshot synchronously and let Windows continue; on next start, offer restore. Register with **Restart Manager** (`RegisterApplicationRestart`) so Windows can relaunch the app after updates with a `--restore` argument.

### Dialog wording

| Element | Good | Avoid |
|---|---|---|
| Title / message | "Save changes to "Floor plan"?" | "Warning!" |
| Detail | "Your changes will be lost if you don't save them." | Technical details |
| Buttons | **Save** (default) · **Don't Save** · **Cancel** | Yes / No / Cancel (ambiguous) |
| Keys | Enter = Save, Esc = Cancel, Alt+N = Don't Save (Windows convention) | Esc = Don't Save |

WPF-UI and WinUI `ContentDialog` support primary/secondary/close buttons that map to this ([[Cookbook - WPF and WinUI UI Recipes]]).

## Atomic saves

What can go wrong when you `File.WriteAllText(path, json)` directly:
- Crash/power loss mid-write → truncated or zero-length file.
- Disk full mid-write → truncated file *and* the old version gone.
- Antivirus or sync client holding the file → partial writes or sharing violations.

Not run — check before use.
```csharp
// AtomicFile.cs
public static class AtomicFile
{
    public static void Write(string path, Action<Stream> writeContent, bool keepBackup = true)
    {
        var dir = Path.GetDirectoryName(Path.GetFullPath(path))!;
        var temp = Path.Combine(dir, $".{Path.GetFileName(path)}.{Guid.NewGuid():N}.tmp"); // same volume → rename is atomic

        try
        {
            using (var fs = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None,
                                           bufferSize: 64 * 1024, FileOptions.WriteThrough))
            {
                writeContent(fs);
                fs.Flush(flushToDisk: true); // force OS buffers to disk before the rename
            }

            if (File.Exists(path))
            {
                var backup = keepBackup ? path + ".bak" : null;
                // ReplaceFile keeps the original's attributes, ACLs and identity where possible
                File.Replace(temp, path, backup, ignoreMetadataErrors: true);
            }
            else
            {
                File.Move(temp, path);
            }
        }
        catch
        {
            TryDelete(temp);
            throw;
        }
    }

    private static void TryDelete(string p) { try { File.Delete(p); } catch { /* best effort */ } }
}
```

Notes:
- **Same folder** for the temp file: renames across volumes are copies, not atomic.
- `File.Replace` can fail on some network shares and FAT32 USB sticks; fall back to `File.Move(temp, path, overwrite: true)` (with the backup copied first) when it throws `PlatformNotSupportedException` or `IOException` on such volumes.
- **Hidden temp names** (leading dot) avoid confusing sync clients and users; delete stale `*.tmp` left from crashes on next save.
- Keep **one `.bak`** next to the file, or keep N versions in the recovery folder instead if users dislike extra files.
- Validate the snapshot **before** writing (serialise to memory first if small) so a serialisation bug never replaces a good file.

## File format design

| Format | Pros | Cons | Good for |
|---|---|---|---|
| **JSON** (single file) | Human-readable, diffable, easy migrations | Large for binary data; slow for huge docs | Notes, configs, small projects |
| **ZIP container** (`manifest.json` + `content.json` + `assets/`) | Holds images/audio; still inspectable; partial reads | Whole-file rewrite on save | Designs, level files, slide-like documents (like .docx/.sketch-style) |
| **SQLite as file format** | Incremental saves, huge docs, transactions, crash-safe with WAL | Not diffable; must close cleanly; locking on network shares | Big projects, media libraries, databases-as-documents |
| **Custom binary** | Fast, compact | Hard to evolve and debug | Only with a strong reason |

Rules for any format:
1. **Header with identity and version:** `{"format": "com.example.diagram", "formatVersion": 3, "appVersion": "2.1.0"}` or a magic number + version in binary.
2. **Migrations:** `Load()` reads `formatVersion` and applies `V1→V2→V3` steps in memory. Save always writes the latest version.
3. **From the future:** if `formatVersion` > supported, refuse to open ("This file was made with a newer version. Update the app to open it.") — never "best effort" load and then save over it.
4. **Unknown fields:** preserve them (round-trip) where feasible so a newer app's data isn't stripped by an older app.
5. **Relative asset paths** inside the document; resolve against the document's folder.
6. **Encoding:** UTF-8 without BOM for text formats; normalise line endings on read.
7. **Size limits and validation:** treat files as untrusted input (users download files from strangers). Cap sizes, validate numbers, and guard ZIP extraction against path traversal (`../`) and zip bombs ([[Secure Coding Quick Checks by Stack]]).

Not run — check before use.
```csharp
// Versioned JSON load with migrations (System.Text.Json + JsonNode)
using System.Text.Json;
using System.Text.Json.Nodes;

public static class DiagramFormat
{
    public const int CurrentVersion = 3;
    private static readonly JsonSerializerOptions Opts = new(JsonSerializerDefaults.Web) { WriteIndented = true };

    public static DiagramContent Load(Stream s)
    {
        var root = JsonNode.Parse(s) as JsonObject ?? throw new FormatException("Not a diagram file.");
        if ((string?)root["format"] != "com.example.diagram") throw new FormatException("Not a diagram file.");
        var v = (int?)root["formatVersion"] ?? 1;
        if (v > CurrentVersion) throw new FormatException("This file was saved by a newer version of the app. Please update to open it.");
        if (v < 2) MigrateV1ToV2(root);
        if (v < 3) MigrateV2ToV3(root);
        return root["content"]!.Deserialize<DiagramContent>(Opts) ?? throw new FormatException("The file is empty or damaged.");
    }

    public static void Save(Stream s, DiagramContent content)
    {
        var root = new JsonObject
        {
            ["format"] = "com.example.diagram",
            ["formatVersion"] = CurrentVersion,
            ["appVersion"] = typeof(DiagramFormat).Assembly.GetName().Version?.ToString(),
            ["content"] = JsonSerializer.SerializeToNode(content, Opts),
        };
        using var w = new Utf8JsonWriter(s, new JsonWriterOptions { Indented = true });
        root.WriteTo(w);
    }

    private static void MigrateV1ToV2(JsonObject r) { /* e.g. rename "nodes" → "shapes" */ r["formatVersion"] = 2; }
    private static void MigrateV2ToV3(JsonObject r) { /* e.g. colours from "#RRGGBB" to {r,g,b} */ r["formatVersion"] = 3; }
}
```

Keep a folder of **sample files from every released version** in the test project and load them in a test on every build ([[Snapshot Testing with Verify]] works well for "loads to the same model").

## Autosave and crash recovery

| Mode | What autosave writes | When | User expectation |
|---|---|---|---|
| **Recovery autosave** (default for desktop editors) | A copy in `%LOCALAPPDATA%\App\Recovery\{sessionId}.recovery` + a small JSON with original path and time | Every 30–60 s while dirty, and on deactivation | "If it crashes, I get my work back." Save is still explicit |
| **Autosave to file** (opt-in, like modern Office with cloud files) | The user's actual file | After a short idle (2–5 s) | "It's always saved." Needs version history to undo mistakes |
| **Continuous (SQLite/WAL)** | Transactions into the document DB | On every change | Same as above; good for big docs |

Not run — check before use.
```csharp
// RecoveryStore.cs
public static class RecoveryStore
{
    private static readonly string Dir = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MyCompany", "MyApp", "Recovery");

    public sealed record Entry(Guid SessionId, string? OriginalPath, DateTimeOffset SavedAt, string DisplayName);

    public static void Write(Document doc)
    {
        Directory.CreateDirectory(Dir);
        var dataPath = Path.Combine(Dir, $"{doc.SessionId:N}.recovery");
        AtomicFile.Write(dataPath, s => DiagramFormat.Save(s, doc.Content.Snapshot()), keepBackup: false);
        var meta = new Entry(doc.SessionId, doc.FilePath, DateTimeOffset.Now, doc.DisplayName);
        AtomicFile.Write(dataPath + ".json", s => JsonSerializer.Serialize(s, meta), keepBackup: false);
    }

    public static IReadOnlyList<Entry> FindOrphans() =>
        Directory.Exists(Dir)
            ? Directory.EnumerateFiles(Dir, "*.recovery.json")
                .Select(f => { try { return JsonSerializer.Deserialize<Entry>(File.ReadAllText(f)); } catch { return null; } })
                .Where(e => e is not null).Cast<Entry>()
                .OrderByDescending(e => e.SavedAt).ToList()
            : [];

    public static void Delete(Guid sessionId)
    {
        foreach (var f in Directory.EnumerateFiles(Dir, $"{sessionId:N}.recovery*")) File.Delete(f);
    }
}
```

**Detecting a crash:** write a `session.lock` file with the process ID at startup and delete it on clean exit. If it exists on startup and the PID isn't running, the last session ended abnormally → show recovery. With multiple instances, keep one lock per process.

**Recovery UI:** a panel on start: "MyApp closed unexpectedly. Recovered documents: Floor plan (2 minutes before the crash) [Open] [Discard]". Opening a recovered document marks it dirty with its original path, so the user decides whether to save over the original. Keep recovery files for 7 days, then clean up.

**Autosave timer:** run on a background thread with a snapshot taken on the UI thread; skip if a save is in progress; skip if not dirty since the last recovery write.

## External changes and file locking

- **Lock or not?** Most editors **don't** hold the file open after loading (so other tools, sync clients and backups can read it). Load into memory, close the file.
- **Detect external modification:** keep the file's `LastWriteTimeUtc` and size (or a hash) from load/save. On window activation and before saving, compare. If changed: "‘Floor plan’ was changed by another program. [Reload] [Keep mine]". On "Keep mine", the next save overwrites (after a second confirmation).
- **FileSystemWatcher** gives live notifications but is noisy (multiple events per save, buffer overflows, no events on some network shares). Debounce (500 ms), then re-check timestamps; treat it as a hint ([[Cookbook - CSharp Everyday Tasks]] has a debounced watcher).
- **Our own saves** trigger the watcher too; ignore events within a short window after our save, or compare against the timestamp we just wrote.
- **Sharing violations** (`0x80070020`) from antivirus or sync clients right after a save: retry with backoff a few times (100 ms, 250 ms, 500 ms) before showing an error.

## Cloud-sync folders (OneDrive, Dropbox, Google Drive, iCloud for Windows)

| Issue | What happens | Mitigation |
|---|---|---|
| Placeholder (online-only) files | Opening triggers a download; can be slow or fail offline | Show progress/"Downloading from OneDrive…"; handle `IOException` with a clear message |
| Conflicted copies | Two devices edit; sync creates "file (conflicted copy).diag" | Detect sibling conflict files on open and offer to compare |
| Temp files synced | Your `.tmp` files appear on other devices briefly | Hidden, same-folder temps; delete quickly; some clients ignore dot-files |
| Rename-based atomic save | Some clients treat replace as delete+create, losing version history | `File.Replace` preserves file identity better than delete+move (behaviour varies by client: **test**) |
| SQLite documents in synced folders | Corruption risk if synced mid-transaction or opened on two machines | Prefer single-file formats for synced documents, or copy SQLite docs to local temp while open and write back atomically on save |

## Recent files and jump lists

Not run — check before use.
```csharp
// RecentFiles.cs — own MRU list (settings) + Windows jump list
using System.Windows.Shell;

public sealed class RecentFiles(ISettingsStore settings) : IRecentFiles
{
    private const int Max = 10;

    public IReadOnlyList<string> Items => settings.Current.RecentFiles;

    public void Add(string path)
    {
        var list = settings.Current.RecentFiles
            .Where(p => !string.Equals(p, path, StringComparison.OrdinalIgnoreCase))
            .Prepend(Path.GetFullPath(path)).Take(Max).ToList();
        settings.Update(s => s with { RecentFiles = list });

        // Adds to the taskbar jump list "Recent" category for apps with a registered file type
        JumpList.AddToRecentCategory(path);
    }

    public void Prune() => settings.Update(s => s with { RecentFiles = s.RecentFiles.Where(File.Exists).ToList() });
}
```

- `JumpList.AddToRecentCategory` (WPF `System.Windows.Shell`) calls `SHAddToRecentDocs` under the hood; the Recent category only shows if your app is registered to handle the file type ([[Windows Paths Registry and Protocol Handlers Reference]]). Packaged (MSIX) apps get this from their manifest file type associations.
- Show missing files greyed out with "Remove from list" rather than silently dropping them (a USB drive may be unplugged).
- Offer "Clear recent files" (privacy) and respect a setting to not track recents.
- Display paths compactly: file name bold, folder in secondary text, middle-ellipsis for long paths.

## Opening files from Explorer, the command line and drag and drop

All entry points call `OpenAsync(path)`:

| Entry | How it arrives |
|---|---|
| Double-click in Explorer | Command-line argument (`MyApp.exe "C:\…\plan.diag"`) via file association |
| App already running | Single-instance: second process forwards args to the first over a named pipe, then exits ([[Tray Startup Single Instance and Hotkeys]]) |
| Drag onto window | `Drop` event with `DataFormats.FileDrop` (WPF) / `StorageItems` (WinUI) |
| Drag onto taskbar/exe icon | Arrives as a command-line argument |
| Recent / jump list | Your list, or command-line argument from the jump list |
| Protocol link (`myapp://open?path=…`) | Validate strictly; never open arbitrary paths from web links without confirmation |

### WPF drag and drop

Not run — check before use.
```csharp
// MainWindow.xaml: <Window AllowDrop="True" DragOver="OnDragOver" Drop="OnDrop">
private static readonly string[] Supported = [".diag"];

private void OnDragOver(object sender, DragEventArgs e)
{
    e.Effects = TryGetFiles(e, out _) ? DragDropEffects.Copy : DragDropEffects.None;
    e.Handled = true;
}

private async void OnDrop(object sender, DragEventArgs e)
{
    if (!TryGetFiles(e, out var files)) return;
    // Single-document app: open the first; multi-document: open each in a tab
    await _controller.OpenAsync(files[0]);
}

private static bool TryGetFiles(DragEventArgs e, out string[] files)
{
    files = (e.Data.GetData(DataFormats.FileDrop) as string[] ?? [])
        .Where(f => Supported.Contains(Path.GetExtension(f), StringComparer.OrdinalIgnoreCase)).ToArray();
    return files.Length > 0;
}
```

Show a drop overlay ("Drop to open") while dragging over the window for a polished feel. **Elevated apps can't receive drops from Explorer** (UIPI blocks drag messages from lower integrity processes). Don't run your editor as admin; if a helper needs admin, split it out ([[IPC and Background Workers]]).

### WinUI 3 drag and drop

Not run — check before use.
```csharp
// <Grid AllowDrop="True" DragOver="OnDragOver" Drop="OnDrop">
private void OnDragOver(object sender, Microsoft.UI.Xaml.DragEventArgs e)
{
    if (e.DataView.Contains(Windows.ApplicationModel.DataTransfer.StandardDataFormats.StorageItems))
    {
        e.AcceptedOperation = Windows.ApplicationModel.DataTransfer.DataPackageOperation.Copy;
        e.DragUIOverride.Caption = "Open";
    }
}

private async void OnDrop(object sender, Microsoft.UI.Xaml.DragEventArgs e)
{
    var items = await e.DataView.GetStorageItemsAsync();
    var file = items.OfType<Windows.Storage.StorageFile>().FirstOrDefault(f => f.FileType.Equals(".diag", StringComparison.OrdinalIgnoreCase));
    if (file is not null) await _controller.OpenAsync(file.Path);
}
```

## Tauri 2 and Electron equivalents

| Need | Tauri 2 | Electron |
|---|---|---|
| Open/save dialogs | `@tauri-apps/plugin-dialog` `open()` / `save()` | `dialog.showOpenDialog` / `showSaveDialog` in main |
| File access | `@tauri-apps/plugin-fs` with scoped permissions, or Rust commands | `fs` in main/preload, exposed via `contextBridge` |
| Atomic write | Rust: write temp in same dir, `sync_all()`, `std::fs::rename` (atomic replace on Windows since Rust uses `MoveFileExW` with replace) or the `tempfile` crate's `persist` | Node: write temp, `fsync` via `fs.promises.open` + `handle.sync()`, `fs.promises.rename` |
| Close prompt | `onCloseRequested` on the window: `event.preventDefault()` then ask | `win.on('close', e => { e.preventDefault(); … })` |
| Recent files | Your settings + `app.addRecentDocument` has no Tauri equivalent built in (**verify** plugins) | `app.addRecentDocument(path)` (Windows jump list, macOS Dock) |
| Open from Explorer | CLI args + single-instance plugin | `process.argv` + `requestSingleInstanceLock` + `second-instance` |
| macOS open-file | `RunEvent::Opened` (Tauri, **verify**) | `app.on('open-file')` |
| Drag and drop | Window `onDragDropEvent` gives paths | `drop` event in renderer + `webUtils.getPathForFile(file)` |

Not run — check before use.
```rust
// src-tauri/src/files.rs — atomic save command (Tauri 2)
use std::{fs, io::Write, path::PathBuf};

#[tauri::command]
pub fn save_document(path: PathBuf, contents: String) -> Result<(), String> {
    let dir = path.parent().ok_or("invalid path")?;
    let mut tmp = tempfile::NamedTempFile::new_in(dir).map_err(|e| e.to_string())?; // same folder
    tmp.write_all(contents.as_bytes()).map_err(|e| e.to_string())?;
    tmp.as_file().sync_all().map_err(|e| e.to_string())?;
    if path.exists() {
        let _ = fs::copy(&path, path.with_extension("bak")); // simple backup
    }
    tmp.persist(&path).map_err(|e| e.error.to_string())?; // atomic rename-over
    Ok(())
}
```

Validate `path` against what the user picked in a dialog (keep an allowlist of paths granted this session) so a compromised web UI can't write anywhere ([[Cross-Platform Desktop Frameworks Compared]] covers Tauri capabilities).

## Checklist
- [ ] One document model with revision-based dirty tracking; title shows dirty state.
- [ ] Save / Save As / close / New / Open / exit all go through one discard guard.
- [ ] Three-button prompt with correct defaults and keys.
- [ ] Atomic save (same-folder temp, flush, replace, `.bak`); stale temps cleaned.
- [ ] Format has identity + version; migrations tested with sample files from every version; future versions refused.
- [ ] Files treated as untrusted input (size caps, ZIP traversal guard).
- [ ] Recovery autosave every 30–60 s when dirty; crash detection; restore UI; cleanup after 7 days.
- [ ] External modification detected on activation and before save.
- [ ] Sharing-violation retries; friendly errors for permission, disk full, locked file.
- [ ] Recent files with missing-file handling and clear option; jump list for registered types.
- [ ] Open via args, single-instance forwarding, drag and drop, recents — one code path.
- [ ] Not running elevated (drag and drop works).
- [ ] Tested on OneDrive placeholder files and a USB stick (FAT32/exFAT).

## What great looks like

| Area | Great | Not good enough |
|---|---|---|
| Data safety | No corrupted files after kill -9 or power loss during save; recovery after crash | "File is corrupt" support tickets |
| Prompts | Only when there are real unsaved changes; clear three choices | Prompts after undoing back to saved state, or never prompts |
| Speed | Saves large documents in the background without freezing; save indicator | UI freezes during save |
| Compatibility | Opens every older version; explains newer ones | Silently drops fields from newer files |
| Integration | Double-click, drag, recents, jump list all work | Only File → Open works |
| Errors | Human messages with a next step ("Save As to another folder") | Raw exception text |

## Worked example: a diagram editor (WPF, single document per window)

**App:** a WPF diagram tool (shapes, connectors, embedded images) for small teams.

1. **Format:** `.diag` = ZIP with `manifest.json` (`format`, `formatVersion: 3`), `content.json`, and `assets/` for images (deduplicated by SHA-256 file name). Load validates entries (no `..`, max 200 MB uncompressed, max 5,000 entries).
2. **Model:** `Document` with revisions; the undo stack ([[Undo Redo and Command History]]) records the revision before each command so undoing to the saved revision clears the dirty dot.
3. **Save:** snapshot on UI thread (immutable records make this cheap), serialise + zip on a background thread into the atomic writer; status bar shows "Saving…" then "Saved". Edits during save keep the document dirty.
4. **Recovery:** autosave every 45 s while dirty, plus on app deactivation; `session.lock` crash detection; recovery panel on start.
5. **External change:** compare timestamp + size on activation; reload prompt.
6. **Entry points:** file association registered by the installer; single-instance forwarding opens each file in a new window of the running process; drag-and-drop overlay; jump list recents.
7. **Tests:** load sample files v1–v3; round-trip a document with unknown future fields preserved in an `ExtensionData` dictionary; kill the process during save in an integration test (write a large doc, kill after 50 ms, verify original intact).

## Worked example 2: an indie game level editor (Tauri 2)

**App:** a cross-platform level editor for a 2D indie game, saving `.level` files the game loads at runtime ([[Game Engines & Gamedev MOC]]).

1. **Format:** JSON with `formatVersion` and the game's level schema version, because the game and editor evolve together. A shared JSON Schema validates files in both the editor (TypeScript) and the game's build step (CI fails on invalid levels).
2. **Atomic save:** the Rust `save_document` command above; the game's hot-reload watcher sees one rename event, not a half-written file — this alone fixed "game crashes while I save" bugs.
3. **Dirty tracking:** a Zustand store holds `revision` and `savedRevision`; the window title shows `•`; `onCloseRequested` runs the three-button prompt.
4. **Autosave:** every 60 s to the app data dir (`appDataDir()/recovery/`); restore on next start.
5. **Git-friendly output:** stable key order and 2-space indentation so level diffs in pull requests are readable; tile layers stored as run-length encoded strings to keep files small but still diffable.
6. **Drag and drop:** dropping `.png` files onto the canvas imports them as tile sets (copied into the project's `assets/` with path-traversal checks); dropping a `.level` opens it.
7. **Recent projects:** stored in the app's settings with "Remove missing" handling.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `File.WriteAllText(path, …)` straight over the user's file | Atomic write: temp in same folder, flush, replace |
| Temp file in `%TEMP%` then `File.Move` across volumes | Same-folder temp |
| A single `bool IsDirty` set false after undo-to-saved is impossible | Revision counters |
| Yes/No/Cancel close dialog | Save / Don't Save / Cancel with Esc = Cancel |
| `async void` close handler that awaits and lets the window close anyway | Cancel, await, then re-close |
| Autosave overwriting the user's file every few seconds by default | Recovery autosave to LocalAppData; opt-in autosave-to-file |
| No format version | `formatVersion` + migrations + refuse future versions |
| Holding the document file open with `FileShare.None` while editing | Load into memory; close the file |
| Trusting ZIP entry names | Reject absolute paths and `..` segments; cap sizes |
| Using WinUI `FileOpenPicker` without `InitializeWithWindow` | Initialise with the window handle |
| Running the app elevated and wondering why drag-and-drop fails | Don't elevate the UI process |

## FAQ

**Should I save on every change like mobile apps?** Desktop users expect explicit Save for files they manage in folders, plus crash recovery. "Always saved" works for library-style apps (notes in an app database) or cloud documents with version history.

**How often should recovery autosave run?** 30–60 seconds while dirty, plus on window deactivation and before risky operations (big imports, plugin runs).

**Is SQLite a good document format?** Yes for large documents (SQLite's own site promotes it as an application file format), with care for cloud-sync folders and network shares.

**How do I handle very large saves?** Serialise from an immutable snapshot on a background thread, write in chunks, and show progress for anything over ~1 s.

**What about multiple documents (tabs)?** Same model per document; the close-window guard iterates dirty documents and offers "Save all / Review / Cancel".

**How do I support "Revert to saved"?** Reload from disk after a confirmation; keep the current state in recovery for a while in case they change their mind.

## Pitfalls
- **Saving into Program Files or protected folders** fails for standard users; default to Documents and handle `UnauthorizedAccessException`.
- **Long paths** (> 260 chars) fail unless the app manifest has `longPathAware` and the system policy is enabled; test with deep folders ([[Window Management for Desktop Apps]] shows the manifest entry).
- **Case-insensitive comparisons** for paths on Windows; normalise with `Path.GetFullPath`.
- **Line endings and BOMs** change when a text-based format round-trips through different editors; be liberal in reading.
- **Time stamps** on FAT32 have 2-second resolution; compare with tolerance for external-change detection.
- **Network shares** may not support `File.Replace` or file watchers; fall back gracefully.

## Unverified / changes fast
- WPF `ClientGuid` on file dialogs and `OpenFolderDialog` (added in .NET 8): property name **verify** for your target framework.
- `Microsoft.Windows.Storage.Pickers` in Windows App SDK 2.x: availability and namespace **unverified**.
- Tauri 2 recent-documents support and `RunEvent::Opened` naming: **unverified**.
- Cloud sync clients' handling of `ReplaceFile`-based saves varies by client and version: **test**.
- `fs.rename` replace semantics on Windows in Node (uses `MoveFileEx` with replace): believed correct, **verify** for network drives.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — editors with mature save and recovery code (Notepad++, VS Code, Obsidian-like apps).
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — document models and persistence in editors.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — data-loss lessons.
- [[Reusable Feature Blueprints]] — autosave and recent-files blueprints.
- SQLite as an application file format: https://www.sqlite.org/appfileformat.html
- `ReplaceFile` (Win32): https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-replacefilew
- Restart Manager `RegisterApplicationRestart`: https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-registerapplicationrestart

## Sources
- https://learn.microsoft.com/en-us/dotnet/api/system.io.file.replace — `File.Replace` semantics and backup file (general knowledge; not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/dotnet/api/microsoft.win32.openfolderdialog — `OpenFolderDialog` in .NET 8 (general knowledge)
- https://learn.microsoft.com/en-us/windows/apps/develop/ui-input/display-ui-objects — `InitializeWithWindow` for pickers in desktop apps (general knowledge)
- https://learn.microsoft.com/en-us/windows/win32/shell/fa-intro — file associations and jump list Recent category requirements (general knowledge)
- https://www.sqlite.org/appfileformat.html — SQLite as a document format (general knowledge)
- https://learn.microsoft.com/en-us/windows/win32/winauto/uipi — UIPI blocking drag and drop into elevated apps (general knowledge)

## Related
- [[Desktop App Engineering MOC]]
- [[Undo Redo and Command History]] · [[Local Data Storage and Encryption]] · [[Notifications Settings Logging and System Integration]]
- [[Windows Paths Registry and Protocol Handlers Reference]] · [[Tray Startup Single Instance and Hotkeys]] · [[Window Management for Desktop Apps]]
- [[File Utilities Build Guide]] · [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] · [[Cookbook - CSharp Everyday Tasks]]
- [[WebView2 in WPF and WinUI 3 Apps]] · [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] · [[Python Desktop Apps with PySide6]]
- [[Desktop Testing Crash Reporting and CI]] · [[Snapshot Testing with Verify]]
- [[Printing and PDF Export in Desktop Apps]] · [[Clipboard and Drag-and-Drop Data Exchange in Desktop Apps]] · [[Tabs, Multiple Windows and Docking Layouts in Desktop Apps]] — print/export, copy-paste formats and multi-document layouts
