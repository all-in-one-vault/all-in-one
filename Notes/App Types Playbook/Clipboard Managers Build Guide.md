---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, clipboard, privacy]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build a Windows clipboard manager in C#: AddClipboardFormatListener and WM_CLIPBOARDUPDATE, respecting the password-manager exclusion formats, encrypted SQLite history, a hotkey picker that pastes back, and, for apps that copy secrets (password managers, 2FA authenticators), copies that stay out of Win+V history and cloud sync with auto-clear."
use-when: ["building a clipboard history or snippet tool", "making a clipboard manager skip passwords", "copying a secret (password, 2FA code, API key) without it landing in Win+V history", "auto-clearing the clipboard safely", "pasting into the previously active window"]
stack: [csharp, dotnet, wpf, winforms, win32, winrt, sqlite, dpapi]
level: intermediate
---

# Clipboard Managers Build Guide

> [!summary] TL;DR
> - Listen with **`AddClipboardFormatListener`** on a message-only window and react to **`WM_CLIPBOARDUPDATE` (0x031D)**. Don't use the old clipboard-viewer chain.
> - **Respect privacy markers** before storing anything: skip content that carries `ExcludeClipboardContentFromMonitorProcessing`, `Clipboard Viewer Ignore`, or `CanIncludeInClipboardHistory` (set to 0). Password managers and Windows Credential Manager use these.
> - **Secret-copying side (password managers, 2FA apps):** copy secrets with WinRT `Clipboard.SetContentWithOptions(..., new ClipboardContentOptions { IsAllowedInHistory = false, IsRoamable = false })` (or set the Win32 formats), then **auto-clear** only if the clipboard still holds your item (`GetClipboardSequenceNumber`).
> - Store history in **SQLite**, encrypt entries with **DPAPI** (`ProtectedData`, CurrentUser), cap image sizes, and give users "pause", "exclude app" and "clear all".
> - Clipboard access fails when another app holds it open: **retry with small delays**, never spin.

## Use this note when
- You're building a clipboard history, snippet manager, paste-as-plain-text tool, or a "privacy filter" feature for a tray app.
- You're building a "copy secret" button in a 2FA authenticator, password manager or API-key tool ([[Secure Clipboard and Auto-Clear]], [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).
- Wrong note? Text expansion scripts are in [[Automation Scripts and When to Graduate]]; tray plumbing is in [[Tray Utilities and Background Helpers Build Guide]].

Part of [[App Types Playbook MOC]].

---

## How the Windows clipboard works (just enough)
- One clipboard per session. An app **opens** it (`OpenClipboard`), **empties** it, **sets** one or more **formats**, and closes it. Only one app can have it open at a time.
- Each copy can carry many formats at once: `CF_UNICODETEXT`, `HTML Format`, `Rich Text Format`, `CF_DIB`/`CF_DIBV5`/`PNG` for images, `CF_HDROP` for files, plus private formats.
- **Delayed rendering:** an app can promise a format and only produce it when someone asks (so reading every format of every copy can be slow or trigger work in the source app).
- `GetClipboardSequenceNumber()` increments on every change; use it to detect "is my item still there?".
- **Win+V** (Windows clipboard history) and **cloud clipboard** sync are Windows features that also respect the privacy markers.

## Decision guide
| If you're building... | Do |
|---|---|
| A clipboard history app | Listener + privacy checks + encrypted store + picker |
| A "copy code/secret" button (2FA app, password manager) | Set content with no-history/no-roam options + auto-clear |
| "Paste as plain text" | Read `CF_UNICODETEXT`, put it back alone, send Ctrl+V |
| Cross-device clipboard | Your own E2E-encrypted relay, never plain cloud storage ([[Mobile Companion Apps Build Guide]]) |

## Folder layout
```text
ClipKeep/
  src/ClipKeep.Core/      # ClipItem, HistoryStore (SQLite + DPAPI), Filters (privacy, excluded apps)
  src/ClipKeep.App/       # ClipboardWatcher (message window), Picker window, tray, hotkey
  tests/ClipKeep.Core.Tests/
```

---

## Minimal working example 1: privacy-respecting clipboard watcher (WinForms helper, usable from WPF)

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Windows.Forms;

public sealed class ClipboardWatcher : NativeWindow, IDisposable
{
    private const int WM_CLIPBOARDUPDATE = 0x031D;
    private static readonly IntPtr HWND_MESSAGE = new(-3);

    [DllImport("user32.dll", SetLastError = true)] private static extern bool AddClipboardFormatListener(IntPtr hwnd);
    [DllImport("user32.dll", SetLastError = true)] private static extern bool RemoveClipboardFormatListener(IntPtr hwnd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern uint RegisterClipboardFormat(string name);
    [DllImport("user32.dll")] private static extern bool IsClipboardFormatAvailable(uint format);
    [DllImport("user32.dll")] private static extern IntPtr GetClipboardOwner();
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

    private static readonly uint ExcludeFmt = RegisterClipboardFormat("ExcludeClipboardContentFromMonitorProcessing");
    private static readonly uint ViewerIgnoreFmt = RegisterClipboardFormat("Clipboard Viewer Ignore");
    private static readonly uint HistoryFmt = RegisterClipboardFormat("CanIncludeInClipboardHistory");

    public event Action<string, string?>? TextCopied; // text, source process name
    public bool Paused { get; set; }
    public HashSet<string> ExcludedApps { get; } = new(StringComparer.OrdinalIgnoreCase) { "KeePassXC", "1Password", "Bitwarden" };

    public ClipboardWatcher()
    {
        CreateHandle(new CreateParams { Parent = HWND_MESSAGE }); // message-only window, never visible
        if (!AddClipboardFormatListener(Handle))
            throw new InvalidOperationException($"AddClipboardFormatListener failed: {Marshal.GetLastWin32Error()}");
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WM_CLIPBOARDUPDATE && !Paused) OnUpdate();
        base.WndProc(ref m);
    }

    private void OnUpdate()
    {
        // 1) Privacy markers. Conservative: if the history marker exists at all, skip
        //    (password managers set it to 0; reading the value needs GetClipboardData).
        if (IsClipboardFormatAvailable(ExcludeFmt) ||
            IsClipboardFormatAvailable(ViewerIgnoreFmt) ||
            IsClipboardFormatAvailable(HistoryFmt))
            return;

        // 2) Excluded source apps (owner window's process; not always the real source).
        string? source = null;
        var owner = GetClipboardOwner();
        if (owner != IntPtr.Zero && GetWindowThreadProcessId(owner, out var pid) != 0)
        {
            try { source = System.Diagnostics.Process.GetProcessById((int)pid).ProcessName; } catch (ArgumentException) { }
        }
        if (source is not null && ExcludedApps.Contains(source)) return;

        // 3) Read text with retries: another app may still hold the clipboard open.
        for (int attempt = 0; attempt < 5; attempt++)
        {
            try
            {
                if (Clipboard.ContainsText()) TextCopied?.Invoke(Clipboard.GetText(), source);
                return;
            }
            catch (ExternalException) { Thread.Sleep(30); }
        }
    }

    public void Dispose()
    {
        RemoveClipboardFormatListener(Handle);
        DestroyHandle();
    }
}
```
- Create it on the **UI (STA) thread**; WinForms `Clipboard` requires STA. In WPF, create it after the app starts (WinForms assemblies can be referenced with `<UseWindowsForms>true</UseWindowsForms>`), or use `HwndSource` with the same message handling.
- `Thread.Sleep(30)` on the UI thread is short; for a polished app, retry with a `DispatcherTimer` instead.
- **Ignore your own pastes**: when your picker puts an item back on the clipboard, set a flag (or compare the sequence number) so it isn't re-recorded as new.

## Minimal working example 2: encrypted history store
Not run — check before use.
```csharp
// dotnet add package Microsoft.Data.Sqlite ; dotnet add package System.Security.Cryptography.ProtectedData
using System.Security.Cryptography;
using System.Text;
using Microsoft.Data.Sqlite;

public sealed class HistoryStore : IDisposable
{
    private readonly SqliteConnection _db;
    private static readonly byte[] Entropy = Encoding.UTF8.GetBytes("ClipKeep.v1"); // not a secret, just app-specific

    public HistoryStore(string path)
    {
        _db = new SqliteConnection($"Data Source={path}");
        _db.Open();
        using var cmd = _db.CreateCommand();
        cmd.CommandText = """
            CREATE TABLE IF NOT EXISTS clips(
              id INTEGER PRIMARY KEY, created_utc TEXT NOT NULL, source TEXT, hash TEXT NOT NULL UNIQUE,
              pinned INTEGER NOT NULL DEFAULT 0, data BLOB NOT NULL);
            """;
        cmd.ExecuteNonQuery();
    }

    public void Add(string text, string? source)
    {
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(text))); // de-duplicate
        var blob = ProtectedData.Protect(Encoding.UTF8.GetBytes(text), Entropy, DataProtectionScope.CurrentUser);
        using var cmd = _db.CreateCommand();
        cmd.CommandText = """
            INSERT INTO clips(created_utc, source, hash, data) VALUES ($t, $s, $h, $d)
            ON CONFLICT(hash) DO UPDATE SET created_utc = excluded.created_utc;
            """;
        cmd.Parameters.AddWithValue("$t", DateTime.UtcNow.ToString("O"));
        cmd.Parameters.AddWithValue("$s", (object?)source ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$h", hash);
        cmd.Parameters.AddWithValue("$d", blob);
        cmd.ExecuteNonQuery();
    }

    public IEnumerable<(long Id, string Text)> Recent(int take = 50)
    {
        using var cmd = _db.CreateCommand();
        cmd.CommandText = "SELECT id, data FROM clips ORDER BY pinned DESC, created_utc DESC LIMIT $n";
        cmd.Parameters.AddWithValue("$n", take);
        using var r = cmd.ExecuteReader();
        while (r.Read())
        {
            var text = Encoding.UTF8.GetString(
                ProtectedData.Unprotect((byte[])r["data"], Entropy, DataProtectionScope.CurrentUser));
            yield return (r.GetInt64(0), text);
        }
    }

    public void Dispose() => _db.Dispose();
}
```
- The SHA-256 hash column de-duplicates repeated copies. It does leak "same text copied twice" to anyone reading the DB file; use an HMAC with a DPAPI-protected key if that matters.
- Encrypted rows can't be searched with SQLite FTS. Options: decrypt the last N items into memory and filter there (fine for a few thousand items), or keep an unencrypted index only for non-sensitive items. See [[Local Data Storage and Encryption]].
- Add retention: delete unpinned items older than N days and cap the count.

## Minimal working example 3: paste an item back into the previous window
Not run — check before use.
```csharp
using System.Runtime.InteropServices;

static class PasteBack
{
    [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] private static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
    private const byte VK_CONTROL = 0x11, VK_V = 0x56;
    private const uint KEYEVENTF_KEYUP = 0x0002;

    public static IntPtr Remember() => GetForegroundWindow(); // call when the hotkey opens your picker

    public static async Task PasteAsync(IntPtr target, string text)
    {
        System.Windows.Forms.Clipboard.SetText(text);  // STA thread
        SetForegroundWindow(target);
        await Task.Delay(50);                          // let focus settle
        keybd_event(VK_CONTROL, 0, 0, UIntPtr.Zero);
        keybd_event(VK_V, 0, 0, UIntPtr.Zero);
        keybd_event(VK_V, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
        keybd_event(VK_CONTROL, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
    }
}
```
`keybd_event` is legacy but simple; `SendInput` is the modern equivalent. Synthetic input can't reach elevated windows from a non-elevated app (UIPI), and some games treat it as cheating, so don't offer paste-back into games ([[Anti-Cheat Compatibility Checklist]]). Optionally restore the user's previous clipboard after pasting.

---

## The secret-copying side: copy without leaking

### WinRT route (Windows 10 1809+)
Not run — check before use.
```csharp
// TFM: net10.0-windows10.0.19041.0 (CsWinRT projections)
using Windows.ApplicationModel.DataTransfer;

static class SecretClipboard
{
    [System.Runtime.InteropServices.DllImport("user32.dll")] private static extern uint GetClipboardSequenceNumber();

    public static async Task CopySecretAsync(string secret, TimeSpan clearAfter)
    {
        var package = new DataPackage();
        package.SetText(secret);
        Clipboard.SetContentWithOptions(package, new ClipboardContentOptions
        {
            IsAllowedInHistory = false, // keep out of Win+V history
            IsRoamable = false,         // keep out of cloud clipboard sync
        });
        Clipboard.Flush();              // content survives if your app exits (optional; trade-off)
        uint seq = GetClipboardSequenceNumber();

        await Task.Delay(clearAfter);
        if (GetClipboardSequenceNumber() == seq) // user hasn't copied something else since
            Clipboard.Clear();
    }
}
```
- **Only clear if the sequence number is unchanged**; otherwise you wipe something the user copied later.
- Common defaults: clear after 20–45 seconds; show a countdown in the UI.
- Whether `SetContentWithOptions` also adds the `ExcludeClipboardContentFromMonitorProcessing` marker that third-party managers check is **unverified**; for maximum coverage some password managers also set the Win32 formats directly.

### Win32 route (what many password managers do)
Register and set, in the same `OpenClipboard` session as the text: `ExcludeClipboardContentFromMonitorProcessing` (empty data), `CanIncludeInClipboardHistory` (DWORD 0), `CanUploadToCloudClipboard` (DWORD 0). Community docs (CopyQ) describe these as Microsoft-documented markers used by Windows Credential Manager and most password managers. Exact data conventions for the empty format vary between implementations (**unverified**); test with Win+V, Ditto and CopyQ.

### Limits to tell users honestly
- Browser-based copies (web vaults, extensions using the web Clipboard API) **can't set these markers**; Mozilla and Passbolt reports show passwords landing in Win+V history that way.
- Any app with clipboard access can still read the secret while it's there. Auto-clear shortens the window; it doesn't close it.
- Prefer autofill or auto-type over copy-paste where possible ([[Browser Extension Autofill and Pitfalls]]).

---

## Package and publish
- Tray app + global hotkey ([[Tray Utilities and Background Helpers Build Guide]], [[Tray Startup Single Instance and Hotkeys]]); signed installer ([[Code Signing and SmartScreen]]) — a clipboard reader + keyboard input looks like spyware to AV ([[Antivirus False Positives]]).
- Privacy policy: what's stored, where, encryption, retention, and that nothing leaves the PC ([[GDPR and Data Protection for Small Apps]]).
- winget, Microsoft Store (packaged apps can use the clipboard normally; history access APIs may need capabilities, from memory) and your site ([[Where to Sell Desktop Software]]).

## Updates
Auto-update with Velopack/MSIX ([[Auto-Update Options]]); migrate the SQLite schema with a `PRAGMA user_version` check ([[Schema Design Indexes and Migrations]]).

---

## Monetise
- **Free core history** (text, last 100 items), **Pro**: images and files, pinned snippets with folders, sync between your PCs (E2E-encrypted), regex search, paste transforms (plain text, trim, case), per-app rules ([[Free vs Pro Feature Splits]]).
- One-time licence fits ([[Pricing Models for Desktop Utilities]]).

---

## Feature ideas for this type
1. **Privacy filter** that skips password-manager copies and anything matching card/IBAN/API-key patterns (store nothing, show "1 item skipped").
2. **Paste as plain text** hotkey.
3. **URL cleaner**: strips tracking parameters (`utm_*`, `fbclid`) on copy.
4. **Snippets with fields**: `{date}`, `{clipboard}`, prompts for values ([[Automation Scripts and When to Graduate]]).
5. **Colour catcher**: detects `#RRGGBB` / `rgb()` copies and shows a swatch ([[Colour & Palette Tools]]).
6. **Image history** with OCR search ([[Screen Capture and Recording Tools Build Guide]]).
7. **Phone handoff**: send the latest clip to your phone over the LAN companion ([[Mobile Companion Apps Build Guide]]).
8. **Per-app paste profiles**: Markdown into Obsidian, plain text into games' chat (not into protected games).
9. **"Copy stack" mode**: copy several things, paste them in order.
10. **Developer transforms**: JSON pretty-print, Base64 decode, GUID generate.

## Good existing examples to study
- **Ditto** (open source): history, groups, network sync.
- **CopyQ** (open source): scripting, and documented respect for privacy markers.
- **Windows clipboard history (Win+V)**: the baseline users compare against.
- **Raycast Clipboard History**, **ClipboardFusion**, **Maccy** (macOS): UX ideas.
- **KeePassXC / Bitwarden desktop**: the password-manager side of the contract.

## Win32 secret copy with all three markers (code)
The Win32 route above in code, for an app that copies secrets and wants third-party clipboard managers (Ditto, CopyQ) to skip the copy too. All formats go in one `OpenClipboard` session.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

static class SecretCopyWin32
{
    [DllImport("user32.dll", SetLastError = true)] static extern bool OpenClipboard(IntPtr hWndNewOwner);
    [DllImport("user32.dll")] static extern bool CloseClipboard();
    [DllImport("user32.dll")] static extern bool EmptyClipboard();
    [DllImport("user32.dll")] static extern IntPtr SetClipboardData(uint uFormat, IntPtr hMem);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern uint RegisterClipboardFormat(string name);
    [DllImport("kernel32.dll")] static extern IntPtr GlobalAlloc(uint flags, UIntPtr bytes);
    [DllImport("kernel32.dll")] static extern IntPtr GlobalLock(IntPtr h);
    [DllImport("kernel32.dll")] static extern bool GlobalUnlock(IntPtr h);
    const uint GMEM_MOVEABLE = 0x0002, CF_UNICODETEXT = 13;

    static IntPtr Alloc(byte[] data)
    {
        var h = GlobalAlloc(GMEM_MOVEABLE, (UIntPtr)Math.Max(data.Length, 1));
        var p = GlobalLock(h);
        Marshal.Copy(data, 0, p, data.Length);
        GlobalUnlock(h);
        return h; // ownership passes to the system on a successful SetClipboardData
    }

    public static bool Copy(string secret, IntPtr ownerHwnd)
    {
        for (int i = 0; i < 10 && !OpenClipboard(ownerHwnd); i++) Thread.Sleep(20);
        try
        {
            if (!EmptyClipboard()) return false;
            SetClipboardData(CF_UNICODETEXT, Alloc(System.Text.Encoding.Unicode.GetBytes(secret + "\0")));
            SetClipboardData(RegisterClipboardFormat("ExcludeClipboardContentFromMonitorProcessing"), Alloc([0]));
            SetClipboardData(RegisterClipboardFormat("CanIncludeInClipboardHistory"), Alloc(BitConverter.GetBytes(0)));
            SetClipboardData(RegisterClipboardFormat("CanUploadToCloudClipboard"), Alloc(BitConverter.GetBytes(0)));
            return true;
        }
        finally { CloseClipboard(); }
    }
}
```
The managed `string secret` still sits in memory until GC; see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] for how far to go with that. Pair `Copy` with the sequence-number auto-clear shown above.

## Worked example
**Build a small real one end to end: "ClipKeep Lite", a tray clipboard history with a Ctrl+Shift+V picker, a URL cleaner and paste-as-plain-text.** It reuses the three examples above and adds the glue.

1. `dotnet new wpf -n ClipKeep.App` plus `<UseWindowsForms>true</UseWindowsForms>` (for `NotifyIcon` and `NativeWindow`) and the two packages from example 2.
2. On start: single-instance mutex, tray icon with **Pause**, **Clear history** and **Exit**, `ClipboardWatcher` and `HistoryStore` at `%LOCALAPPDATA%\ClipKeep\history.db`.
3. Register the global hotkey Ctrl+Shift+V with `RegisterHotKey` ([[Tray Startup Single Instance and Hotkeys]]). On press: remember the foreground window, show the picker at the cursor.
4. Picker: a borderless WPF window with a search box and a list of the last 50 items; Enter pastes the selected one as plain text, Esc closes.
5. Filters before storing: privacy markers (already in the watcher), excluded apps, a "looks like a secret" regex, and the URL cleaner.
6. Test with KeePassXC or Bitwarden desktop (their copies must not appear), a 20 MB image copy (ignored, text only in Lite), and an elevated Notepad (paste-back must fail quietly).

Not run — check before use.
```csharp
// ClipKeep.Core/Filters.cs
using System.Text.RegularExpressions;

public static partial class Filters
{
    [GeneratedRegex(@"^(sk|pk|ghp|gho|xox[abp])[-_][A-Za-z0-9_-]{16,}$")] private static partial Regex ApiKeyLike();
    [GeneratedRegex(@"^\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{1,7}$")] private static partial Regex CardLike();
    static readonly string[] TrackingParams = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid", "mc_eid", "si"];

    public static bool LooksSecret(string text) =>
        text.Length < 200 && !text.Contains(' ') && (ApiKeyLike().IsMatch(text) || CardLike().IsMatch(text));

    public static string CleanUrl(string text)
    {
        if (!Uri.TryCreate(text.Trim(), UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https") || uri.Query.Length < 2)
            return text;
        var kept = uri.Query.TrimStart('?').Split('&')
            .Where(kv => !TrackingParams.Contains(kv.Split('=')[0], StringComparer.OrdinalIgnoreCase));
        var q = string.Join('&', kept);
        return new UriBuilder(uri) { Query = q }.Uri.ToString();
    }
}
```

Not run — check before use.
```csharp
// ClipKeep.App/App.xaml.cs (core wiring only)
public partial class App : System.Windows.Application
{
    ClipboardWatcher? _watcher; HistoryStore? _store; System.Windows.Forms.NotifyIcon? _tray;
    bool _ignoreNext; IntPtr _target;

    protected override void OnStartup(System.Windows.StartupEventArgs e)
    {
        base.OnStartup(e);
        var dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ClipKeep");
        Directory.CreateDirectory(dir);
        _store = new HistoryStore(Path.Combine(dir, "history.db"));
        _watcher = new ClipboardWatcher();
        _watcher.TextCopied += (text, source) =>
        {
            if (_ignoreNext) { _ignoreNext = false; return; }    // our own paste-back
            if (string.IsNullOrWhiteSpace(text) || text.Length > 100_000 || Filters.LooksSecret(text)) return;
            _store.Add(text, source);
        };

        _tray = new System.Windows.Forms.NotifyIcon { Icon = System.Drawing.SystemIcons.Application, Text = "ClipKeep", Visible = true };
        var menu = new System.Windows.Forms.ContextMenuStrip();
        menu.Items.Add("Pause", null, (s, _) => { _watcher.Paused = !_watcher.Paused; ((System.Windows.Forms.ToolStripMenuItem)s!).Checked = _watcher.Paused; });
        menu.Items.Add("Clear history", null, (_, _) => _store.ClearUnpinned());
        menu.Items.Add("Exit", null, (_, _) => Shutdown());
        _tray.ContextMenuStrip = menu;

        HotkeyHost.Register(modifiers: 0x0002 | 0x0004 /* Ctrl+Shift */, vk: 0x56 /* V */, onPressed: ShowPicker);
    }

    void ShowPicker()
    {
        _target = PasteBack.Remember();
        var picker = new PickerWindow(_store!.Recent(50).ToList());
        picker.Chosen += async text =>
        {
            _ignoreNext = true;
            await PasteBack.PasteAsync(_target, Filters.CleanUrl(text));   // plain text only
        };
        picker.Show(); picker.Activate();
    }

    protected override void OnExit(System.Windows.ExitEventArgs e)
    { _watcher?.Dispose(); _store?.Dispose(); if (_tray is not null) _tray.Visible = false; base.OnExit(e); }
}
```
`HotkeyHost`, `PickerWindow` and `HistoryStore.ClearUnpinned()` (`DELETE FROM clips WHERE pinned = 0`) are small; the hotkey helper is in [[Tray Startup Single Instance and Hotkeys]] and the borderless list window pattern is in [[Cookbook - WPF and WinUI UI Recipes]]. Ctrl+Shift+V already means "paste plain" in Chrome and some editors, so make the hotkey configurable and check `RegisterHotKey`'s return value.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Speed | Picker visible under 100 ms after the hotkey; search results update per keystroke under 30 ms for 5,000 items; capture adds no lag to the copying app |
| Keyboard-first | Hotkey → type to search → arrows → Enter pastes, Shift+Enter pastes plain, Ctrl+1…9 quick picks, Esc closes; everything reachable without a mouse |
| Formats | Text, rich text/HTML (paste original or plain), images (thumbnail + full), file lists; each item shows type icon, source app and age |
| Privacy | Privacy markers honoured, password managers excluded by default, secret-pattern filter, pause, "forget last item", incognito toggle; history encrypted at rest |
| Limits | Max item size and count configurable; images downscaled for thumbnails; DB size shown in settings with a "compact" action |
| Reliability | Never loses the user's current clipboard; handles locked clipboard, delayed rendering and huge copies without freezing |
| Trust | Signed; no network access unless sync is enabled; privacy policy says exactly what is stored |
| Polish | Picker opens near the caret or mouse on the active monitor, follows light/dark theme, Mica/Acrylic backdrop on Windows 11 ([[Modern Windows Look and Fluent Design]]) |

## What the best clipboard managers do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Instant fuzzy search with preview pane | Raycast, Paste (macOS), Maccy | Search is the product |
| Pinboards / collections | Paste, Ditto groups | Snippets become a personal library |
| Paste stack / sequential paste | Paste, ClipboardFusion | Huge win for form-filling and data entry |
| Transform on paste (plain, case, trim, JSON pretty) | ClipboardFusion macros, PowerToys Advanced Paste | Paste is a moment to fix text |
| AI paste ("paste as Markdown/JSON/translate") | PowerToys Advanced Paste (with user's own API key or local model) | AI belongs at the paste moment, opt-in only |
| OCR search inside image clips | Raycast, Paste | Screenshots become searchable |
| Ignore lists and auto-expiry | Maccy, CopyQ | Privacy settings drive trust |
| Scripting | CopyQ (JavaScript-like commands) | Power users extend it themselves |
| Encrypted sync across devices | Paste (iCloud), Ditto (LAN) | Sync is the most-paid-for feature |

## Capturing images, HTML and files
Not run — check before use.
```csharp
using System.Windows.Forms;
using System.Drawing.Imaging;

public sealed record ClipPayload(string Kind, string? Text, string? Html, byte[]? Png, string[]? Files);

static ClipPayload? ReadClipboard(int maxImagePixels = 40_000_000)
{
    // Order matters: files > image > html > text. Read only the formats you need (delayed rendering cost).
    if (Clipboard.ContainsFileDropList())
        return new("files", null, null, null, Clipboard.GetFileDropList().Cast<string>().ToArray());

    if (Clipboard.ContainsImage())
    {
        using var img = Clipboard.GetImage();                 // from CF_DIB; loses alpha for some sources
        if (img is null || (long)img.Width * img.Height > maxImagePixels) return null;
        using var ms = new MemoryStream();
        img.Save(ms, ImageFormat.Png);
        return new("image", null, null, ms.ToArray(), null);
    }

    if (Clipboard.ContainsText(TextDataFormat.Html))
    {
        var cfHtml = Clipboard.GetText(TextDataFormat.Html);   // "Version:0.9 StartHTML:... <html>..."
        return new("html", Clipboard.GetText(TextDataFormat.UnicodeText), ExtractFragment(cfHtml), null, null);
    }

    return Clipboard.ContainsText() ? new("text", Clipboard.GetText(), null, null, null) : null;
}

// CF_HTML has a header with byte offsets; take the fragment between the markers.
static string ExtractFragment(string cfHtml)
{
    const string start = "<!--StartFragment-->", end = "<!--EndFragment-->";
    int s = cfHtml.IndexOf(start, StringComparison.Ordinal), e = cfHtml.IndexOf(end, StringComparison.Ordinal);
    return s >= 0 && e > s ? cfHtml[(s + start.Length)..e] : cfHtml;
}
```
- Browsers put a `PNG` registered format alongside `CF_DIB`; read it first when present to keep transparency (`Clipboard.GetData("PNG")` returns a `MemoryStream`, from memory).
- Store images as files in `%LOCALAPPDATA%\ClipKeep\images\<sha256>.png` (encrypted with DPAPI or a DPAPI-wrapped AES key) plus a 256 px thumbnail; keep only metadata in SQLite.
- For file lists, store paths only, never copy the files.

## Fuzzy search over decrypted items (in memory)
Not run — check before use.
```csharp
public static IEnumerable<(long Id, string Text, int Score)> Search(IEnumerable<(long Id, string Text)> items, string query)
{
    if (string.IsNullOrWhiteSpace(query)) return items.Select(i => (i.Id, i.Text, 0));
    var q = query.ToLowerInvariant();
    return items
        .Select(i => (i.Id, i.Text, Score: ScoreOf(i.Text, q)))
        .Where(x => x.Score > 0)
        .OrderByDescending(x => x.Score);

    static int ScoreOf(string text, string q)
    {
        var t = text.Length > 4000 ? text[..4000].ToLowerInvariant() : text.ToLowerInvariant();
        int idx = t.IndexOf(q, StringComparison.Ordinal);
        if (idx >= 0) return 1000 - Math.Min(idx, 900);          // substring: earlier match ranks higher
        int ti = 0, score = 0, streak = 0;                        // subsequence: "jsnf" matches "json formatter"
        foreach (var c in q)
        {
            int found = t.IndexOf(c, ti);
            if (found < 0) return 0;
            streak = found == ti ? streak + 1 : 0;
            score += 10 + streak * 5;
            ti = found + 1;
        }
        return score;
    }
}
```
Keep the last N (for example 5,000) decrypted texts in memory while the app runs; it is the same user's process, and DPAPI only protects the file at rest anyway.

## Second worked example: a macOS menu-bar clipboard manager (Swift)
A different platform with different rules: macOS has **no clipboard-change notification**, so managers poll `NSPasteboard.general.changeCount` (usually every 0.5 s). The privacy convention is the **nspasteboard.org** markers: `org.nspasteboard.ConcealedType` and `org.nspasteboard.TransientType` (and `org.nspasteboard.AutoGeneratedType`), set by password managers like 1Password and Bitwarden.

Not run — check before use.
```swift
// ClipWatcher.swift — menu-bar app (SwiftUI MenuBarExtra), macOS 13+
import AppKit
import Combine

final class ClipWatcher: ObservableObject {
    @Published private(set) var items: [String] = []
    private var lastCount = NSPasteboard.general.changeCount
    private var timer: Timer?
    private let skipTypes: Set<String> = ["org.nspasteboard.ConcealedType", "org.nspasteboard.TransientType", "org.nspasteboard.AutoGeneratedType"]
    private let excludedApps: Set<String> = ["com.1password.1password", "com.bitwarden.desktop"]
    var paused = false
    var ignoreNextChange = false

    init() { start() }

    func start() {
        timer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in self?.poll() }
        timer?.tolerance = 0.2                                     // lets macOS coalesce wake-ups (battery)
    }

    private func poll() {
        let pb = NSPasteboard.general
        guard pb.changeCount != lastCount else { return }
        lastCount = pb.changeCount
        if paused { return }
        if ignoreNextChange { ignoreNextChange = false; return }
        let types = Set((pb.types ?? []).map(\.rawValue))
        if !types.isDisjoint(with: skipTypes) { return }             // password managers mark secrets
        if let app = NSWorkspace.shared.frontmostApplication?.bundleIdentifier, excludedApps.contains(app) { return }
        guard let text = pb.string(forType: .string), !text.isEmpty, text.count < 100_000 else { return }
        items.removeAll { $0 == text }
        items.insert(text, at: 0)
        if items.count > 200 { items.removeLast(items.count - 200) }
    }

    func paste(_ text: String) {
        ignoreNextChange = true
        let pb = NSPasteboard.general
        pb.clearContents()
        pb.setString(text, forType: .string)
        // Synthesising Cmd+V needs Accessibility permission (System Settings > Privacy & Security > Accessibility).
        let src = CGEventSource(stateID: .combinedSessionState)
        let down = CGEvent(keyboardEventSource: src, virtualKey: 0x09, keyDown: true)   // 0x09 = V
        let up = CGEvent(keyboardEventSource: src, virtualKey: 0x09, keyDown: false)
        down?.flags = .maskCommand; up?.flags = .maskCommand
        down?.post(tap: .cghidEventTap); up?.post(tap: .cghidEventTap)
    }
}
```
```swift
// App.swift
import SwiftUI
@main struct ClipApp: App {
    @StateObject var watcher = ClipWatcher()
    var body: some Scene {
        MenuBarExtra("Clips", systemImage: "doc.on.clipboard") {
            ForEach(watcher.items.prefix(20), id: \.self) { item in
                Button(String(item.prefix(60))) { watcher.paste(item) }
            }
            Divider()
            Toggle("Pause", isOn: Binding(get: { watcher.paused }, set: { watcher.paused = $0 }))
            Button("Quit") { NSApp.terminate(nil) }
        }
    }
}
```
Notes for a store-ready macOS build: menu-bar apps set `LSUIElement` to hide the Dock icon; Accessibility permission is needed only for auto-paste (offer "copy only" without it); macOS 15.4+ began showing a privacy alert when apps read the pasteboard programmatically without user interaction (reported in 2025 betas, **unverified** final behaviour) — check Apple's current rules and test on the latest macOS. Mac App Store sandboxing blocks synthetic key events, so most clipboard managers with auto-paste sell outside the store or ship a separate helper (from memory). Maccy is the open-source reference. On Linux, use `wl-paste --watch` (Wayland) or XFixes selection events (X11); see [[Mac and Linux Versions of Desktop Tools]].

## Common AI mistakes on clipboard managers
1. **Polling the clipboard on Windows** with a timer instead of `AddClipboardFormatListener`.
2. **Reading every available format** on each change, triggering delayed rendering in Excel or Photoshop and freezing them.
3. **Storing password-manager copies** because privacy markers were not checked.
4. **Recording the app's own paste-backs** as new history items.
5. **Blocking the UI thread** with retries or big image encodes; move PNG encoding off the UI thread after copying the bitmap.
6. **Using a low-level keyboard hook** for the hotkey (keylogger-like, AV-flagged) instead of `RegisterHotKey`.
7. **Clearing the clipboard without checking the sequence number.**
8. **Saving full-size images in SQLite** rows, bloating the DB.
9. **Assuming macOS has a change event**; it does not, poll `changeCount` with timer tolerance.
10. **Adding AI transforms that send clips to a cloud model by default.** Opt-in, per action, with the destination shown.

---

## Pitfalls
- **Old viewer chain** (`SetClipboardViewer`): fragile; use `AddClipboardFormatListener`.
- **Storing secrets** because you skipped the privacy markers. Check them first.
- **Clearing the clipboard blindly** wipes the user's newer copy. Compare sequence numbers.
- **Clipboard locked** by another app → `ExternalException`. Retry briefly.
- **Recording your own paste-backs** as new items.
- **Huge images** bloating the DB; cap size and resolution, store thumbnails.
- **Reading every format** triggers delayed rendering in source apps and slows them; read only what you need.
- **UIPI**: no paste into elevated windows unless you're elevated (don't be).
- **macOS pasteboard privacy prompts** (newer macOS versions) can alarm users; explain why the app reads the clipboard.
- **Rich formats**: pasting original HTML into plain-text fields can bring hidden formatting or tracking images; default to plain text for unknown targets.
- **Images without alpha** when read via `CF_DIB`; prefer the `PNG` format when present.
- **AI transforms** send clipboard content to a third party; never on by default.

## Checklist
- [ ] Listener on a message-only window; removed on exit
- [ ] Privacy markers and excluded apps honoured; tested with KeePassXC/Bitwarden
- [ ] History encrypted with DPAPI; retention and "clear all" work
- [ ] Pause toggle in the tray
- [ ] Own pastes not re-recorded; previous-window paste works
- [ ] Secret copy (if your app has one): no history, no roaming, auto-clear with sequence check
- [ ] Picker opens under 100 ms; search keystroke latency under 30 ms at 5,000 items
- [ ] Images stored as files with thumbnails; size caps enforced
- [ ] macOS build (if any): honours `org.nspasteboard.ConcealedType`/`TransientType`; works without Accessibility in copy-only mode
- [ ] Any AI or sync feature is opt-in and shows where data goes

## Quick reference
| Thing | Value |
|---|---|
| Change message | `WM_CLIPBOARDUPDATE` = `0x031D` |
| Listener | `AddClipboardFormatListener(hwnd)` |
| Sequence | `GetClipboardSequenceNumber()` |
| Privacy formats | `ExcludeClipboardContentFromMonitorProcessing`, `CanIncludeInClipboardHistory` (0), `CanUploadToCloudClipboard` (0), `Clipboard Viewer Ignore` |
| WinRT no-history copy | `Clipboard.SetContentWithOptions(pkg, new ClipboardContentOptions { IsAllowedInHistory = false, IsRoamable = false })` |
| Encrypt at rest | `ProtectedData.Protect(..., DataProtectionScope.CurrentUser)` |

## FAQ
**Does a clipboard manager need any special permission on Windows?**
No for a normal Win32/WPF app. Packaged apps can read the clipboard while in the foreground; reading Win+V history items with `Clipboard.GetHistoryItemsAsync` may need extra capabilities (**unverified**).

**Will antivirus flag it?**
Possibly: clipboard reading plus a global hotkey plus synthetic Ctrl+V matches keylogger heuristics. Sign the exe, avoid low-level keyboard hooks, and submit false positives ([[Antivirus False Positives]]).

**How do I stop it storing passwords?**
Honour the three privacy formats, exclude password-manager processes, and add a secret-pattern filter. Tell users that browser web-vault copies cannot carry markers.

**Is DPAPI encryption enough?**
It protects the DB file from other users and from copying to another PC. It does not protect against malware running as the same user. For apps that hold secrets, never keep secrets in history at all.

**Can it sync between PCs?**
Only with end-to-end encryption under a key the user holds; never upload plain history to a cloud folder. This is a good Pro feature.

**Why does reading the clipboard sometimes throw?**
Another app has it open. Retry a few times with 20–50 ms gaps; never loop forever on the UI thread.

**Can I sell it on the Microsoft Store?**
Yes; a packaged WPF app with a tray icon is allowed. Store certification checks that the privacy policy matches what you collect ([[Where to Sell Desktop Software]]).

**What should auto-clear time be for a secret copy?**
20–45 seconds with a visible countdown; KeePassXC defaults to 10 seconds (**unverified**). Let users change it.
**How do macOS password managers hide secrets from clipboard managers?**
They add `org.nspasteboard.ConcealedType` (and often `TransientType`) to the pasteboard item, per the nspasteboard.org convention. Well-behaved managers skip those items.

**Should I add AI "paste as JSON/Markdown"?**
It is popular (PowerToys Advanced Paste does it), but make it opt-in, per paste, with the provider named, and offer a local model option where possible ([[AI Agents and MCP Servers as an App Type Build Guide]]).

**How many items should I keep?**
Default to a few hundred text items and a few dozen images, with pinned items kept forever. Let power users raise it.

---

## Unverified / changes fast
- Exact data conventions for the empty `ExcludeClipboardContentFromMonitorProcessing` format; whether `SetContentWithOptions` sets it.
- Store capability requirements for reading clipboard history (`GetHistoryItemsAsync`).
- Microsoft's own documentation page for the privacy formats wasn't found in this session's search; CopyQ's docs and forum code were the sources.
- macOS 15.4+ pasteboard privacy alert behaviour; Mac App Store rules on synthetic key events.
- `Clipboard.GetData("PNG")` return type in WinForms; nspasteboard.org type list.

## Real-world references
- [[Template - WPF Tray Utility]] — the starter the worked example fits into.
- [[Reference Repos - Windows Desktop Apps]] — Ditto, CopyQ and PowerToys code to study.
- [[Reference Repos - Security and Password Apps]] — KeePassXC and Bitwarden clipboard handling.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — clipboard, hotkey and SendInput signatures.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — why clipboard leaks matter.
- Clipboard API (Win32): https://learn.microsoft.com/windows/win32/dataxchg/clipboard
- `ClipboardContentOptions` (WinRT): https://learn.microsoft.com/uwp/api/windows.applicationmodel.datatransfer.clipboardcontentoptions
- CopyQ security notes: https://copyq.readthedocs.io/en/latest/security.html

## Sources
- https://copyq-de.readthedocs.io/de/stable/security.html — privacy formats used by password managers and Windows Credential Manager (checked 2026-11).
- https://www.autohotkey.com/boards/viewtopic.php?p=432095 — code registering `ExcludeClipboardContentFromMonitorProcessing`, `CanIncludeInClipboardHistory`, `CanUploadToCloudClipboard`.
- https://community.bitwarden.com/t/new-failure-with-acetext/71884 — effect of the exclusion flag on clipboard managers.
- https://bugzilla.mozilla.org/show_bug.cgi?id=1746388 — web Clipboard API has no sensitive-data type.
- https://community.passbolt.com/t/bug-report-and-request-for-solution-clipboard-behavior-issue-in-passbolt/14225 — browser copies landing in Win+V history.
- `AddClipboardFormatListener`, `WM_CLIPBOARDUPDATE` and `ClipboardContentOptions` are from Win32/WinRT API knowledge, not re-fetched this session (**check** Microsoft Learn).
- http://nspasteboard.org/ — macOS pasteboard marker conventions (from memory, not re-fetched 2026-12-01).
- https://github.com/p0deje/Maccy — open-source macOS clipboard manager to study.
- https://learn.microsoft.com/windows/powertoys/advanced-paste — PowerToys Advanced Paste (from memory).
- https://learn.microsoft.com/windows/win32/dataxchg/html-clipboard-format — CF_HTML header and fragment markers (from memory).

## Related
- [[Secure Clipboard and Auto-Clear]] · [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] · [[Password Manager Architecture]] · [[Browser Extension Autofill and Pitfalls]]
- [[Tray Utilities and Background Helpers Build Guide]] · [[Tray Startup Single Instance and Hotkeys]]
- [[Local Data Storage and Encryption]] · [[Schema Design Indexes and Migrations]]
- [[App Types Playbook MOC]]
