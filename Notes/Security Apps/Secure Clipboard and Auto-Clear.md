---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, clipboard, privacy]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to copy passwords, TOTP codes and keys to the clipboard without leaking them into clipboard history, cloud clipboard or clipboard managers, and clear them safely afterwards — Windows code plus the equivalent markers on macOS, Linux, Android, iOS and the web, UX rules and a test plan."
use-when: ["adding a copy button for passwords, codes or API keys", "stopping copied secrets from appearing in Win+V history or syncing via cloud clipboard", "building an auto-clear timer that doesn't wipe the user's own clipboard", "porting secret copy to macOS, Linux, Android or iOS", "building a clipboard manager that respects password-manager markers"]
stack: [csharp, dotnet, win32, wpf, macos, linux, android, ios, javascript]
level: intermediate
---

# Secure Clipboard and Auto-Clear

The clipboard is a shared, unauthenticated mailbox: every app running as the user can read it, Windows can store it in history and sync it to other devices, and clipboard managers keep copies forever. A security app can't make the clipboard safe, but it can mark secrets so well-behaved software ignores them and clear them quickly.

> [!summary] TL;DR
> - On Windows, put three extra formats next to `CF_UNICODETEXT`: `ExcludeClipboardContentFromMonitorProcessing` (any data), `CanIncludeInClipboardHistory` (DWORD 0) and `CanUploadToCloudClipboard` (DWORD 0). Code: [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
> - Clear after a configurable delay (KeePassXC default 10 s; 10-30 s is typical) **only if** `GetClipboardSequenceNumber()` still equals the value you recorded after copying. Also clear on lock and exit.
> - Other platforms have similar markers: macOS `org.nspasteboard.ConcealedType`, KDE `x-kde-passwordManagerHint: secret`, Android 13+ `ClipDescription.EXTRA_IS_SENSITIVE`, iOS `UIPasteboard` `localOnly` + `expirationDate` (names from general knowledge — verify per OS version).
> - Better than the clipboard: browser autofill, auto-type, or "type it" actions. Offer them first.
> - Show a countdown ("clears in 14 s") with "Clear now", and let users extend or disable the timer for accessibility.

## Use this note when

- Any app you build copies a secret (2FA authenticator code, file-encryption passphrase or recovery key, API-key vault, Wi-Fi sharing, crypto wallet address, password manager).
- You're porting the copy behaviour beyond Windows, or building a clipboard manager.

Read instead:
- The Windows P/Invoke implementation (`SecretClipboard`) and auto-lock: [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- Accessible timer design: [[Accessibility and UX of Security Apps]].
- TOTP copy specifics: [[TOTP Authenticator Build Guide]].

## 1. What actually reads the clipboard

| Reader | Sees your secret? | Can you stop it? |
|---|---|---|
| Windows Clipboard History (Win+V) | Yes, by default | Yes: `CanIncludeInClipboardHistory = 0` or the exclusion format |
| Windows Cloud Clipboard (sync across devices) | Yes, if the user enabled sync | Yes: `CanUploadToCloudClipboard = 0` or the exclusion format |
| Third-party clipboard managers (Ditto, etc.) | Usually | Only if they honour `ExcludeClipboardContentFromMonitorProcessing` (well-behaved ones do; general knowledge) |
| Remote desktop / VM clipboard redirection | Yes, copied to the other side | No; warn in docs |
| Any app running as the user | Yes | No |
| Browser pages | Only with clipboard-read permission or a paste event | Partly (browser permission prompts) |
| Phone link / continuity features | Possibly, via cloud clipboard | Same flags as cloud clipboard (**unverified** for every vendor feature) |

So the honest promise is: "Copied passwords are kept out of clipboard history and cloud sync and cleared after N seconds. Other programs on your PC can still read the clipboard while it holds the password."

## 2. Windows: formats and the safe-clear algorithm

Microsoft documents three registered clipboard formats for this purpose (see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] for the full P/Invoke code):

| Format name | Data | Effect |
|---|---|---|
| `ExcludeClipboardContentFromMonitorProcessing` | any (e.g. empty or a DWORD) | Excluded from history and cloud; monitors told to skip it |
| `CanIncludeInClipboardHistory` | DWORD 0 | Not stored in Win+V history |
| `CanUploadToCloudClipboard` | DWORD 0 | Not synced |

Safe-clear algorithm:

```mermaid
sequenceDiagram
    participant U as User
    participant App
    participant CB as Windows clipboard
    U->>App: click "Copy password"
    App->>CB: OpenClipboard, EmptyClipboard, set text + 3 exclusion formats, CloseClipboard
    App->>CB: GetClipboardSequenceNumber() -> seq
    App->>App: start timer (N s), show countdown toast
    Note over U,CB: user may copy something else meanwhile
    App->>CB: timer fires: GetClipboardSequenceNumber()
    alt still == seq
        App->>CB: OpenClipboard, EmptyClipboard, CloseClipboard
    else changed
        App->>App: do nothing (user's own content)
    end
```

Rules:
1. Record the sequence number **after** `CloseClipboard`.
2. One timer at a time; a new copy replaces the old timer.
3. Clear on lock, on app exit and on session end (`SessionEnding`), using the same sequence check.
4. If `OpenClipboard` fails (another app holds it), retry a few times with short sleeps; if the clear still fails, retry once more after a second and show "Couldn't clear the clipboard".
5. Never put secrets in other formats (HTML, RTF) that some apps render into history previews.

### WPF / WinForms shortcut that is NOT enough

`Clipboard.SetText(password)` sets only text formats. To add the exclusion formats from WPF without P/Invoke, you can use a `DataObject`:

Not run — check before use.
```csharp
using System.IO;
using System.Windows;

static void CopySecretWpf(string secret)
{
    var data = new DataObject();
    data.SetData(DataFormats.UnicodeText, secret);
    var zero = new MemoryStream(new byte[4]);                         // DWORD 0
    data.SetData("ExcludeClipboardContentFromMonitorProcessing", new MemoryStream(new byte[4]));
    data.SetData("CanIncludeInClipboardHistory", zero);
    data.SetData("CanUploadToCloudClipboard", new MemoryStream(new byte[4]));
    Clipboard.SetDataObject(data, copy: true);                        // copy: true keeps it after exit
    // Then read GetClipboardSequenceNumber via P/Invoke and start the clear timer.
}
```

Whether WPF writes a `MemoryStream` as a raw HGLOBAL for custom formats exactly as Windows expects is **unverified**; test with Win+V. The P/Invoke version in the hardening note is the reference.

The `string secret` here is an unavoidable immutable copy; keep its lifetime short ([[Crypto Libraries - Don't Roll Your Own]] on memory limits).

## 3. Other platforms

| Platform | Marker / API | Notes |
|---|---|---|
| macOS | Add the pasteboard type `org.nspasteboard.ConcealedType` (and `org.nspasteboard.TransientType` for short-lived data) alongside the string | Convention from nspasteboard.org honoured by clipboard managers; macOS itself has no history by default. Universal Clipboard (Handoff) may still sync — **unverified** whether concealed types block it |
| Linux (KDE Klipper) | MIME type `x-kde-passwordManagerHint` with value `secret` | KDE convention; GNOME extensions vary |
| Linux (Wayland, `wl-copy`) | `wl-copy --sensitive` / `--paste-once` options in some versions (**unverified**) | X11 and Wayland differ; selections owned by your process vanish when it exits |
| Android 13+ (API 33) | `ClipData` with `ClipDescription.EXTRA_IS_SENSITIVE = true` in the description extras | Hides the content preview in the system copy overlay; Android also auto-clears the clipboard after a while on newer versions (**unverified** timing) |
| iOS / iPadOS | `UIPasteboard.general.setItems(_, options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(60)])` | `localOnly` stops Universal Clipboard; expiration clears it |
| Web (in-browser apps) | `navigator.clipboard.writeText()` (user gesture, secure context) | No sensitivity marker; clearing requires another write and the page may lose focus permission |
| Electron | `clipboard.writeText` + platform-specific buffers via `clipboard.writeBuffer(format, buf)` | Can write the Windows/macOS markers as custom formats (**unverified** behaviour per OS) |

Android example:

Not run — check before use.
```kotlin
val clip = ClipData.newPlainText("password", secret)
if (Build.VERSION.SDK_INT >= 33) {
    clip.description.extras = PersistableBundle().apply {
        putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true)
    }
}
clipboardManager.setPrimaryClip(clip)
// Clear later: on API 28+ clipboardManager.clearPrimaryClip(), only if the clip is still ours.
```

## 4. UX rules

| Rule | Detail |
|---|---|
| Say what happens | Toast: "Password copied. Clears in 20 s." with **Clear now** |
| Make the timer adjustable | 10 s-5 min and "Never" (with a warning). Short timers hurt switch-access and screen-reader users ([[Accessibility and UX of Security Apps]]) |
| Don't destroy user content | Sequence-number check |
| Separate copy actions | Username, password, TOTP each have their own button and shortcut |
| Offer better options | "Auto-type" and browser fill shown before "Copy" for logins |
| Status bar | Persistent "Clipboard clears in 14 s" while a secret is on the clipboard |
| Remote sessions | Optional warning when running inside RDP: "The clipboard is shared with the remote computer" |

## 5. Building a clipboard manager that respects secrets

If you build a clipboard history tool (a popular utility category):
- On each `WM_CLIPBOARDUPDATE`, check for `ExcludeClipboardContentFromMonitorProcessing` (and the two DWORD formats) **before** reading the content; if present, skip without reading.
- Honour `org.nspasteboard.ConcealedType` on macOS ports.
- Encrypt history at rest with the vault-style key hierarchy, lock it with the same auto-lock module, and exclude it from cloud backup by default.
- Offer per-app ignore rules (e.g. never record from the user's authenticator or password manager process).

Not run — check before use.
```csharp
// Inside a WM_CLIPBOARDUPDATE handler (after AddClipboardFormatListener(hwnd)).
static bool ShouldSkip()
{
    uint exclude = RegisterClipboardFormat("ExcludeClipboardContentFromMonitorProcessing");
    uint noHistory = RegisterClipboardFormat("CanIncludeInClipboardHistory");
    if (IsClipboardFormatAvailable(exclude)) return true;
    // A DWORD 0 in CanIncludeInClipboardHistory also means "don't keep this".
    return IsClipboardFormatAvailable(noHistory) && ReadDword(noHistory) == 0;   // ReadDword: Open/GetClipboardData/GlobalLock
}
```

## 6. Win32 details and edge cases

### 6.1 How the pieces behave

| API / behaviour | Detail that matters for secrets |
|---|---|
| `OpenClipboard(hwnd)` | Pass your own window handle. `EmptyClipboard` makes the window given to `OpenClipboard` the **owner**; with `NULL`, `EmptyClipboard` sets no owner and `SetClipboardData` can fail. Only one process can have the clipboard open; others get `FALSE` (`ERROR_ACCESS_DENIED`), so retry 5-10 times with 10-50 ms sleeps |
| `SetClipboardData(format, hMem)` | `hMem` must come from `GlobalAlloc(GMEM_MOVEABLE, …)`. On success **the system owns it**: don't free it, don't keep writing to it. On failure you still own it: `GlobalFree` it |
| `CF_UNICODETEXT` (13) | UTF-16, null-terminated. Windows synthesises `CF_TEXT`/`CF_OEMTEXT` on request, so you don't need to set them (and shouldn't add extra copies) |
| `GetClipboardSequenceNumber()` | A per-window-station DWORD that increases on every change. Returns 0 if the window station has no access. Wrap-around is theoretical (2^32 changes) |
| `GetClipboardOwner()` | The window that last called `EmptyClipboard`. A second check alongside the sequence number: if it isn't your hwnd, it isn't your content |
| `EmptyClipboard()` | Frees the clipboard's copies. The freed memory is **not zeroed**, and Clipboard History (if it already took a copy despite the flags, e.g. a third-party tool) keeps its own copy. Clearing is about reducing exposure time, not secure erasure |
| `AddClipboardFormatListener(hwnd)` / `WM_CLIPBOARDUPDATE` (0x031D) | Use this, not the old `SetClipboardViewer` chain, for anything that watches changes |
| Process exit | Data you set with real handles stays on the clipboard after your process exits. Delayed-rendered formats get `WM_RENDERALLFORMATS` at exit; if you don't render, they disappear |

### 6.2 "Paste once" with delayed rendering (advanced, optional)

You can call `SetClipboardData(CF_UNICODETEXT, IntPtr.Zero)` to promise the format without supplying it. When a program actually pastes, Windows sends your window `WM_RENDERFORMAT` and you supply the text then. That gives you a signal that a paste happened, so you can clear a second or two later instead of waiting for the full timer. Caveats:
- Clipboard viewers, history and some apps request the data as soon as it appears, which counts as a "paste". With the exclusion formats set, Win+V shouldn't, but third-party tools may.
- Some apps request a format several times; render the same text each time until your timer clears.
- On exit you get `WM_RENDERALLFORMATS`; for secrets, simply don't render (the promise disappears), which doubles as "clear on exit".
- This is how some password managers implement a "clear after paste" option (general knowledge, **unverified** which ones). Ship the plain timer first; add this only with good tests.

### 6.3 Default timers in other managers (for comparison)

| App | Default clear | Notes |
|---|---|---|
| KeePassXC | 10 s | Confirmed in `Config.cpp` (see Sources) |
| KeePass 2.x | 12 s | General knowledge, **unverified** |
| 1Password | 90 s | General knowledge, **unverified** |
| Bitwarden desktop / extension | Off ("Never") by default, user-selectable 10 s-5 min | General knowledge, **unverified** |

A 20-30 s default with a visible countdown is a reasonable middle: long enough to switch windows and paste with assistive tech, short enough to beat most "copy and forget" exposure.

### 6.4 Edge cases to handle

- **Fast user switching / lock screen:** `SessionSwitch` with `SessionLock` should lock the vault and clear the clipboard (sequence check first).
- **Sleep / hibernate:** clear on `PowerModeChanged` with `Suspend`; the clipboard survives sleep, and a 20 s timer can "fire" hours later on resume.
- **Two instances:** with the single-instance rule, only one process ever owns secret copies. If you allow two, each guard only clears its own sequence number, which is still correct.
- **Clipboard locked by another app at timer time:** retry, then fall back to "Couldn't clear the clipboard" with a **Clear now** button that retries.
- **Long secrets:** recovery keys and SSH keys copy fine, but some targets truncate on paste. Show the length in the toast for long values ("Copied 52 characters").
- **Non-text formats:** never put the secret in `CF_HTML`, `Rich Text Format` or a file drop. Some history tools show HTML previews even when they skip text.

## Worked example

Goal: a 2FA authenticator built on the PMV vault format gets a **Copy code** button on each entry that copies the current one-time code with all three exclusion formats, starts a 20 s clear timer that only clears our own content, and clears immediately when the vault locks, the session locks or the PC sleeps.

**Step 1 - P/Invoke surface (self-contained).**

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

static partial class ClipNative
{
    public const uint CF_UNICODETEXT = 13, GMEM_MOVEABLE = 0x0002;

    [LibraryImport("user32.dll", SetLastError = true)] [return: MarshalAs(UnmanagedType.Bool)]
    public static partial bool OpenClipboard(nint hWndNewOwner);
    [LibraryImport("user32.dll", SetLastError = true)] [return: MarshalAs(UnmanagedType.Bool)]
    public static partial bool CloseClipboard();
    [LibraryImport("user32.dll", SetLastError = true)] [return: MarshalAs(UnmanagedType.Bool)]
    public static partial bool EmptyClipboard();
    [LibraryImport("user32.dll", SetLastError = true)]
    public static partial nint SetClipboardData(uint uFormat, nint hMem);
    [LibraryImport("user32.dll")]
    public static partial uint GetClipboardSequenceNumber();
    [LibraryImport("user32.dll")]
    public static partial nint GetClipboardOwner();
    [LibraryImport("user32.dll", EntryPoint = "RegisterClipboardFormatW", StringMarshalling = StringMarshalling.Utf16, SetLastError = true)]
    public static partial uint RegisterClipboardFormat(string lpszFormat);
    [LibraryImport("kernel32.dll", SetLastError = true)]
    public static partial nint GlobalAlloc(uint uFlags, nuint dwBytes);
    [LibraryImport("kernel32.dll", SetLastError = true)]
    public static partial nint GlobalLock(nint hMem);
    [LibraryImport("kernel32.dll")] [return: MarshalAs(UnmanagedType.Bool)]
    public static partial bool GlobalUnlock(nint hMem);
    [LibraryImport("kernel32.dll")]
    public static partial nint GlobalFree(nint hMem);
}
```

**Step 2 - write the secret plus the three markers in one open/close.**

Not run — check before use.
```csharp
public static class PmvClipboard
{
    static readonly uint FmtExclude = ClipNative.RegisterClipboardFormat("ExcludeClipboardContentFromMonitorProcessing");
    static readonly uint FmtHistory = ClipNative.RegisterClipboardFormat("CanIncludeInClipboardHistory");
    static readonly uint FmtCloud   = ClipNative.RegisterClipboardFormat("CanUploadToCloudClipboard");

    public static bool TryOpen(nint hwnd)
    {
        for (int i = 0; i < 10; i++) { if (ClipNative.OpenClipboard(hwnd)) return true; Thread.Sleep(20); }
        return false;
    }

    static unsafe nint Alloc(ReadOnlySpan<byte> data)
    {
        nint h = ClipNative.GlobalAlloc(ClipNative.GMEM_MOVEABLE, (nuint)data.Length);
        if (h == 0) throw new OutOfMemoryException();
        void* p = (void*)ClipNative.GlobalLock(h);
        data.CopyTo(new Span<byte>(p, data.Length));
        ClipNative.GlobalUnlock(h);
        return h;
    }

    static void Set(uint fmt, ReadOnlySpan<byte> data)
    {
        nint h = Alloc(data);
        if (ClipNative.SetClipboardData(fmt, h) == 0) { ClipNative.GlobalFree(h); throw new IOException("SetClipboardData failed"); }
        // success: the system owns h now
    }

    /// Copies UTF-16 text + exclusion markers. Returns the sequence number to watch.
    public static uint CopySecret(nint hwnd, ReadOnlySpan<char> secret)
    {
        if (!TryOpen(hwnd)) throw new IOException("The clipboard is in use by another program.");
        try
        {
            if (!ClipNative.EmptyClipboard()) throw new IOException("EmptyClipboard failed");
            // Null-terminated UTF-16 in a pinned scratch buffer, wiped after the copy into HGLOBAL.
            var tmp = GC.AllocateArray<byte>((secret.Length + 1) * 2, pinned: true);
            try
            {
                MemoryMarshal.AsBytes(secret).CopyTo(tmp);       // trailing 2 bytes stay 0 = terminator
                Set(ClipNative.CF_UNICODETEXT, tmp);
            }
            finally { CryptographicOperations.ZeroMemory(tmp); }
            Span<byte> dwordZero = stackalloc byte[4];          // DWORD 0
            Set(FmtExclude, dwordZero);
            Set(FmtHistory, dwordZero);
            Set(FmtCloud, dwordZero);
        }
        finally { ClipNative.CloseClipboard(); }
        return ClipNative.GetClipboardSequenceNumber();        // AFTER CloseClipboard (rule 1)
    }

    public static void ClearIfOurs(nint hwnd, uint seq)
    {
        if (seq == 0 || ClipNative.GetClipboardSequenceNumber() != seq) return;   // user copied something else
        if (ClipNative.GetClipboardOwner() != hwnd) return;
        if (!TryOpen(hwnd)) throw new IOException("Couldn't clear the clipboard.");
        try { ClipNative.EmptyClipboard(); } finally { ClipNative.CloseClipboard(); }
    }
}
```

(Add `using System.Security.Cryptography;` for `CryptographicOperations`, and `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` in the project.)

**Step 3 - hand the secret to the clipboard as chars, not a string.** Compute the code into a byte buffer ([[TOTP Authenticator Build Guide]]), or, for a stored field such as a recovery key or password, use the `Utf8JsonReader.CopyString` pattern from the worked example in [[Breach Checking with HIBP k-Anonymity]] to get its UTF-8 bytes into a `PmvCrypto.SecretBuffer`. Then decode to a pinned `char[]`:

Not run — check before use.
```csharp
static uint CopySecretUtf8(nint hwnd, byte[] secretUtf8)
{
    int n = Encoding.UTF8.GetCharCount(secretUtf8);
    var chars = GC.AllocateArray<char>(n, pinned: true);
    try
    {
        Encoding.UTF8.GetChars(secretUtf8, chars);
        return PmvClipboard.CopySecret(hwnd, chars);
    }
    finally
    {
        Array.Clear(chars);
        PmvCrypto.Wipe(secretUtf8);
    }
}
```

**Step 4 - one guard per app, wired to every "lock" event.**

Not run — check before use.
```csharp
using Microsoft.Win32;
using System.Windows.Threading;

public sealed class ClipboardGuard : IDisposable
{
    readonly nint _hwnd; readonly Dispatcher _ui; readonly System.Threading.Timer _timer;
    uint _seq; DateTime _clearAt;
    public event Action<int>? SecondsLeftChanged;     // for the "Clears in 14 s" status text

    public ClipboardGuard(nint hwnd, Dispatcher ui)
    {
        _hwnd = hwnd; _ui = ui;
        _timer = new System.Threading.Timer(_ => Tick(), null, Timeout.Infinite, Timeout.Infinite);
        SystemEvents.SessionSwitch += (_, e) => { if (e.Reason == SessionSwitchReason.SessionLock) ClearNow(); };
        SystemEvents.PowerModeChanged += (_, e) => { if (e.Mode == PowerModes.Suspend) ClearNow(); };
        SystemEvents.SessionEnding += (_, _) => ClearNow();
    }

    public void Copied(uint seq, int seconds)        // seconds = settings.clipboardClearSeconds from the PMV body
    {
        _seq = seq;
        if (seconds <= 0) return;                    // "Never" - user chose it, with a warning in settings
        _clearAt = DateTime.UtcNow.AddSeconds(seconds);
        _timer.Change(1000, 1000);                   // 1 Hz countdown; one timer replaces the old one (rule 2)
    }

    void Tick()
    {
        int left = (int)Math.Ceiling((_clearAt - DateTime.UtcNow).TotalSeconds);
        if (left > 0) { _ui.InvokeAsync(() => SecondsLeftChanged?.Invoke(left)); return; }
        ClearNow();
    }

    public void ClearNow()
    {
        _timer.Change(Timeout.Infinite, Timeout.Infinite);
        var seq = _seq; _seq = 0;
        _ui.Invoke(() =>
        {
            try { PmvClipboard.ClearIfOurs(_hwnd, seq); SecondsLeftChanged?.Invoke(0); }
            catch (IOException) { /* show "Couldn't clear the clipboard" with a Clear now button */ }
        });
    }

    public void Dispose() { ClearNow(); _timer.Dispose(); }
}
```

Wire-up: in the vault's lock path call `guard.ClearNow()` **before** `PmvVault.Lock()`, and in `App.OnExit` call `guard.Dispose()`. The timer length comes from `settings.clipboardClearSeconds` in the PMV body (default 20, section 3.4 of [[Encrypted Vault Build Walkthrough - Vault v1 Spec]]); clamp it to 10-300 or 0 for "Never". Note that `SystemEvents` handlers must be removed on dispose in a real app (static event, leaks otherwise).

**Step 5 - manual test script (do it once per Windows feature update).**
1. Settings > System > Clipboard: turn on Clipboard history and "Sync across devices".
2. Copy a test entry's code (test vault only). Press Win+V: the entry must not appear.
3. Paste into Notepad within 20 s: it works. After 20 s, paste again: nothing.
4. Copy the code, then copy a word in Notepad, wait 25 s: the word must still be on the clipboard.
5. Copy the code, press Win+L, log back in: clipboard empty.
6. Copy the code, put the PC to sleep for a minute, wake: clipboard empty.
7. Run Ditto (or your own manager from section 5) and repeat step 2: it should skip the item (record the result; third-party behaviour varies).

## 7. macOS native (Swift)

Not run — check before use.
```swift
import AppKit

enum SecretPasteboard {
    static let concealed = NSPasteboard.PasteboardType("org.nspasteboard.ConcealedType")
    static let transient = NSPasteboard.PasteboardType("org.nspasteboard.TransientType")

    /// Returns the change count to compare later (macOS equivalent of the Windows sequence number).
    @discardableResult
    static func copy(_ secret: String) -> Int {
        let pb = NSPasteboard.general
        pb.clearContents()
        pb.declareTypes([.string, concealed, transient], owner: nil)
        pb.setString(secret, forType: .string)
        pb.setData(Data(), forType: concealed)     // marker only, no payload
        pb.setData(Data(), forType: transient)
        return pb.changeCount
    }

    static func clearIfOurs(_ changeCount: Int) {
        let pb = NSPasteboard.general
        if pb.changeCount == changeCount { pb.clearContents() }
    }
}
```

`changeCount` plays the role of `GetClipboardSequenceNumber()`. From macOS 15.4/16 onward Apple has been adding pasteboard privacy prompts for apps that **read** the pasteboard programmatically (**unverified** exact version); writing is unaffected, but a clipboard manager port must expect prompts.

## 8. Worked example 2: Electron desktop app (TypeScript), cross-platform markers

A different stack: an Electron app (a secrets manager for developers holding API keys, or an authenticator) needs the same behaviour on Windows, macOS and Linux. Electron's `clipboard.writeBuffer(format, buffer)` writes raw custom formats; whether every platform accepts these exact format names through Electron is **unverified**, so the test script from step 5 above must run on each OS.

Not run — check before use (main process; Electron's `clipboard` module).
```ts
import { clipboard, powerMonitor } from "electron";

let ourText: string | null = null;
let timer: NodeJS.Timeout | null = null;

function writeMarkers() {
  const zeroDword = Buffer.alloc(4);                     // DWORD 0
  if (process.platform === "win32") {
    clipboard.writeBuffer("ExcludeClipboardContentFromMonitorProcessing", zeroDword);
    clipboard.writeBuffer("CanIncludeInClipboardHistory", zeroDword);
    clipboard.writeBuffer("CanUploadToCloudClipboard", zeroDword);
  } else if (process.platform === "darwin") {
    clipboard.writeBuffer("org.nspasteboard.ConcealedType", Buffer.alloc(0));
    clipboard.writeBuffer("org.nspasteboard.TransientType", Buffer.alloc(0));
  } else {
    clipboard.writeBuffer("x-kde-passwordManagerHint", Buffer.from("secret"));
  }
}

export function copySecret(secret: string, seconds = 20) {
  // Electron cannot write text and custom formats in one atomic call, and on some platforms each write
  // may replace the previous one. Write text, add markers, then verify the text is still there;
  // if a marker write replaced it, restore the text (markers lost, timer still applies).
  clipboard.clear();
  clipboard.writeText(secret);
  writeMarkers();                                         // may replace text on some platforms: verify below
  if (clipboard.readText() !== secret) clipboard.writeText(secret);   // fallback: markers lost, timer still applies
  ourText = secret;
  if (timer) clearTimeout(timer);
  if (seconds > 0) timer = setTimeout(clearIfOurs, seconds * 1000);
}

export function clearIfOurs() {
  if (timer) { clearTimeout(timer); timer = null; }
  // Electron has no sequence number API; comparing text means reading the clipboard (a tradeoff).
  if (ourText !== null && clipboard.readText() === ourText) clipboard.clear();
  ourText = null;
}

powerMonitor.on("lock-screen", clearIfOurs);
powerMonitor.on("suspend", clearIfOurs);
```

What this example teaches: Electron's clipboard API is coarser than Win32 (no atomic multi-format write with custom formats, no sequence number), so the safe behaviour degrades. For a security-critical Electron app, call a tiny native module (Node-API or a Rust `napi-rs` addon) that implements the Win32 `PmvClipboard` logic, and keep the Electron fallback only for platforms you have not tested. Tauri apps have the same gap with the stock clipboard plugin; write a small Rust command using `clipboard-win` on Windows (**unverified** crate API) or platform APIs directly.

## 9. Web apps and SaaS dashboards ("copy your API key")

- The Async Clipboard API (`navigator.clipboard.writeText`) needs a user gesture and a secure context. There is no sensitivity marker, so the copied key will enter OS clipboard history.
- Prefer **show once, then hash**: display a new API key once with a copy button and a note "We won't show this again", store only a hash server-side (as GitHub and Stripe-style dashboards do), and let users roll keys.
- Do not auto-clear by writing an empty string on a timer: it fails silently when the page lost focus and may overwrite the user's own clipboard.
- Mask keys by default (`sk_live_••••abcd`) and reveal on click, so screen sharing does not leak them.

Not run — check before use.
```ts
async function copyOnce(button: HTMLButtonElement, secret: string) {
  try {
    await navigator.clipboard.writeText(secret);
    button.textContent = "Copied. Store it in your password manager now.";
  } catch {
    button.textContent = "Copy failed. Select the key and press Ctrl+C.";
  }
}
```

## 10. Clipboard hijackers and pasted addresses

Malware that watches the clipboard and swaps cryptocurrency wallet addresses or payment details ("clippers") is a common commodity threat. For any app where a pasted value sends money or grants access:
- After paste, **show the value back** in a large monospace font and ask the user to compare the first and last 6 characters with the source.
- Validate format and checksum (Bech32 for Bitcoin, EIP-55 mixed-case checksums for Ethereum) before enabling "Send".
- Prefer QR scanning or an address book of verified entries for repeat recipients.
- For your own app copying an address *out*, use the same marker formats; it does not stop malware, but keeps addresses out of synced history.

## What great looks like (secret copy)

- [ ] Autofill, auto-type or "type it" offered before copy where the platform supports them.
- [ ] Every secret copy sets the platform's markers (Windows three formats, macOS concealed/transient, KDE hint, Android `EXTRA_IS_SENSITIVE`, iOS `localOnly` + expiry).
- [ ] Clear is conditional on a change counter (sequence number / `changeCount`), and runs on timer, lock, sleep and exit.
- [ ] The countdown is visible, announced politely once, adjustable (10 s-5 min and "never" with a warning).
- [ ] Manual test script passed on every OS you ship, with clipboard history and sync turned on.
- [ ] The security page states what the clipboard protection does and does not cover.

## Common AI mistakes with clipboard code

| Mistake | Fix |
|---|---|
| `Clipboard.SetText` (WPF) or `navigator.clipboard.writeText` presented as "secure copy" | Add markers where the platform has them; say what remains exposed |
| Clearing with `Clipboard.Clear()` unconditionally on a timer | Check the sequence number / change count first |
| Reading the clipboard every second to update a countdown | Use a timer and the change counter; reading copies the secret again |
| Freeing the HGLOBAL after a successful `SetClipboardData` | The system owns it after success |
| Forgetting sleep/resume and session lock | Hook `PowerModeChanged`, `SessionSwitch` (Windows), `powerMonitor` (Electron), `scenePhase` (iOS) |
| Copying secrets as HTML or rich text "for formatting" | Plain text only |
| Building a Discord bot that DMs secrets for users to copy | Discord keeps message history; deliver secrets through a one-time web page or not at all |

## Decision guide

| If… | Then… |
|---|---|
| The target is a browser login | Autofill first; copy as fallback |
| The target is a desktop app login | Auto-type with window-title match; copy as fallback |
| It's a TOTP code | Copy is fine (expires in ≤ 30 s), still use exclusion formats |
| It's a long-lived key (API key, recovery key) | Copy with a shorter timer and a stronger warning; prefer "save to file" for recovery kits |
| The user is in an RDP session | Warn once |
| You're on the web | `writeText` on click; tell the user to clear manually |

## Checklist

- [ ] Exclusion formats set on every secret copy (one-time codes, recovery keys, passphrases, passwords, notes fields marked secret)
- [ ] Win+V shows nothing after a copy (test with history and cloud sync on)
- [ ] Timer clears only our content (copy secret → copy other text → wait → other text still there)
- [ ] Clear on lock, exit, session end
- [ ] Countdown visible and announced politely; adjustable range including "never"
- [ ] No secrets in HTML/RTF formats
- [ ] Mobile/macOS ports set their platform markers

## Pitfalls

| Pitfall | Fix |
|---|---|
| `Clipboard.SetText` only | Add the three formats |
| Clearing unconditionally | Sequence-number check |
| Reading the clipboard to "check it's still ours" | Compare sequence numbers instead; reading copies the secret again |
| Timer on a UI thread that's frozen during a long KDF | Use a threading timer; marshal only for UI updates |
| Forgetting exit | Clear in the exit path and on `SessionEnding` |
| Claiming "secure clipboard" | Say "kept out of history and cleared after N s" |
| Ignoring RDP redirection | Document it; optional warning |
| `OpenClipboard(NULL)` before `EmptyClipboard` | Pass your hwnd, or `SetClipboardData` fails and you can't check ownership |
| Freeing the HGLOBAL after a successful `SetClipboardData` | The system owns it; free only on failure |
| Timer that ignores sleep/resume | Clear on `PowerModes.Suspend` and session lock |
| Assuming `EmptyClipboard` erases memory | It only frees; keep exposure time short instead |

## Quick reference

| Item | Value |
|---|---|
| Windows formats | `ExcludeClipboardContentFromMonitorProcessing`, `CanIncludeInClipboardHistory` (DWORD 0), `CanUploadToCloudClipboard` (DWORD 0) |
| Change counter | `GetClipboardSequenceNumber()` |
| Listener for managers | `AddClipboardFormatListener` → `WM_CLIPBOARDUPDATE` |
| KeePassXC default clear | 10 s |
| macOS marker | `org.nspasteboard.ConcealedType` |
| KDE marker | `x-kde-passwordManagerHint` = `secret` |
| Android marker | `ClipDescription.EXTRA_IS_SENSITIVE` (API 33+) |
| iOS options | `.localOnly`, `.expirationDate` |

## FAQ

**Can I stop other programs from reading a copied password?**
No. Any process running as the user can read the clipboard. You can keep it out of Win+V history and cloud sync, and shorten the time it sits there; see section 1.

**Do I need all three Windows formats, or is the exclusion format enough?**
`ExcludeClipboardContentFromMonitorProcessing` alone should keep it out of history and cloud, but set all three: they are cheap, and some tools only check one of them.

**Why compare sequence numbers instead of reading the clipboard to see if it's still my password?**
Reading copies the secret into your process again and races with the user. The sequence number tells you "nothing changed since my copy" without touching the data.

**What timer length should PMV default to?**
20 s with a visible countdown, adjustable 10 s-5 min plus "Never" with a warning. Short timers are an accessibility problem; see [[Accessibility and UX of Security Apps]].

**Should copying a username also use the exclusion formats?**
Yes if it costs nothing: usernames are often email addresses and help targeting. They don't need the auto-clear timer unless the user asks.

**Is a TOTP code worth protecting on the clipboard?**
Yes, lightly. It expires in 30 s, but it is still a live second factor during that time; use the same copy path. See [[TOTP Authenticator Build Guide]].

**Why is auto-type or autofill better than copy?**
They never touch the shared clipboard. See [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] for auto-type and [[Browser Extension Autofill and Pitfalls]] for autofill.

**What should the clipboard section of my security page say?**
"Copied passwords are kept out of Windows clipboard history and cloud sync, and cleared after 20 seconds (adjustable). Other programs on your PC can read the clipboard while it holds the password." See [[Selling a Security App]].

**How do I do the clipboard part in Electron or Tauri?**
The stock APIs can write custom formats in some cases but have no change counter; for security-critical apps call a small native module (worked example 2).

**What about a SaaS dashboard showing API keys?**
Show once, copy button, store only a hash, allow rolling keys; do not try to auto-clear from a web page (section 9).

**Can clipboard markers stop malware?**
No. They only stop well-behaved history and sync features. Against clipboard-swapping malware, validate and show back pasted values (section 10).

## Unverified / changes fast

- Electron `clipboard.writeBuffer` behaviour with custom formats on each OS and whether markers survive a following `writeText`.
- macOS pasteboard privacy prompt version.
- Platform marker names for macOS, KDE, Wayland, Android and iOS are from general knowledge, not re-checked on 2026-11-28; behaviour differs by OS version.
- Whether WPF `DataObject` writes custom formats exactly as Win32 expects for the DWORD flags.
- Which third-party clipboard managers honour the Windows exclusion format.
- Whether Windows "Phone Link" or other vendor sync features respect `CanUploadToCloudClipboard`.

## Real-world references

- [[Reference Repos - Security and Password Apps]] - KeePassXC (`src/gui/Clipboard.cpp` and `Config.cpp` for the 10 s default; path from general knowledge) and Bitwarden desktop's native layer for platform clipboard markers.
- [[Reference Repos - Windows Desktop Apps]] - Ditto (read-only GPL reference) for how a clipboard manager listens with `AddClipboardFormatListener`.
- [[Postmortems - Security Breaches in Password Managers and Auth]] - KeePass CVE-2023-32784: secrets left in process memory and dump files; the clipboard is another copy of the same secret, so keep its lifetime short.
- Microsoft, "Clipboard Formats" (cloud clipboard and history formats) - https://learn.microsoft.com/en-in/windows/win32/dataxchg/clipboard-formats
- Microsoft, `OpenClipboard` / `EmptyClipboard` / `SetClipboardData` reference - https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setclipboarddata (owner and HGLOBAL ownership rules; from general knowledge, not re-fetched 2026-11-28)
- nspasteboard.org - http://nspasteboard.org/ (macOS concealed/transient type convention; not re-fetched)

## Sources

- https://learn.microsoft.com/en-in/windows/win32/dataxchg/clipboard-formats — the three registered formats (checked 2026-11 for the hardening note)
- https://devblogs.microsoft.com/oldnewthing/20250508-00/?p=111162 — Raymond Chen on excluding content from clipboard history
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/core/Config.cpp — KeePassXC clipboard timeout default (10 s)
- https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html — adjustable time limits

## Related

- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — full Windows code
- [[Accessibility and UX of Security Apps]] — timer UX
- [[TOTP Authenticator Build Guide]] — copying codes
- [[Other Security and Privacy App Ideas]] — clipboard manager as a product
- [[Hotkeys, Audio, Input and RGB]] — global hotkeys for copy actions
- [[Template - Electron App]] — base for worked example 2
- [[Mobile and macOS Client Hardening]] — iOS and macOS screen and pasteboard hygiene
- [[Security Apps MOC]]
