---
created: 2026-11-27
updated: 2026-11-30
verified: 2026-11-27
tags: [app-building, security, windows, desktop]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "Windows-side hardening in C# for apps that hold secrets (authenticators, encrypted notes, file vaults, password managers): secret lifetimes in .NET memory, VirtualLock and wiping limits, screen-capture blocking, clipboard exclusion and auto-clear, auto-lock on idle/lock/sleep, and quick unlock with DPAPI, Windows Hello and TPM-backed CNG keys."
use-when: ["keeping decrypted secrets out of RAM, page file and crash dumps in a .NET app", "adding auto-lock on idle, Win+L, user switch and sleep", "copying codes, keys or passwords to the clipboard without leaking into Win+V history", "building Windows Hello or DPAPI quick unlock", "deciding what the desktop layer can and can't defend against"]
stack: [csharp, dotnet, wpf, winui, win32, windows-hello, dpapi, tpm]
level: advanced
---

# Desktop Hardening - Memory, Clipboard, Lock and Unlock

The parts of a secrets app (a 2FA authenticator, an encrypted journal, a file vault, a password manager) that live on the user's PC rather than in the crypto: how long secrets stay in RAM, what the clipboard leaks, when to lock, and how Windows Hello and DPAPI fit in.

> [!summary] TL;DR
> - Keep secrets in **pinned `byte[]`** and wipe them with `CryptographicOperations.ZeroMemory` in `finally`. `string` can't be wiped; `SecureString` is deprecated guidance-wise (DE0001); `ArrayPool` doesn't clear on return by default.
> - Mark clipboard copies with `ExcludeClipboardContentFromMonitorProcessing`, `CanIncludeInClipboardHistory = 0` and `CanUploadToCloudClipboard = 0`, then clear after 10-30 s **only if** the clipboard sequence number is unchanged.
> - Lock on idle (KeePassXC default 900 s), `SessionLock`, user switch, RDP disconnect, suspend, and on resume as a backstop.
> - **DPAPI** protects against offline disk theft only — any process running as the user can unprotect. **Windows Hello** adds user presence; a **TPM-backed CNG key** (Microsoft Platform Crypto Provider) adds hardware binding without presence. Quick unlock wraps the vault key, never the password, lives outside the synced file, and is invalidated on password or key change.
> - Hello signature determinism is still **unresolved**: self-test at enrolment and fall back cleanly.
> - Nothing here stops malware running as the user while the vault is unlocked. Say so.

## Use this note when

- You are writing the Windows client of a password manager, authenticator, encrypted notes or file vault.
- You need copy, lock, quick-unlock or screen-capture code in C#.

Read instead:
- Crypto core: [[Password Manager Architecture]]. Where these pieces plug in: [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
- Clipboard on every platform (macOS, Linux, Android, iOS) and auto-clear UX: [[Secure Clipboard and Auto-Clear]].
- UX and accessibility of timers: [[Accessibility and UX of Security Apps]].

## What this layer can and can't do

```mermaid
flowchart LR
    subgraph Defends
      A[Casual snooping: shoulder surfing, screen share, clipboard history]
      B[Stolen powered-off laptop: DPAPI/Hello blobs useless without login]
      C[Walk-up attack on unlocked PC: auto-lock]
      D[Leaks to disk: page file, crash dumps - reduced]
    end
    subgraph Does not defend
      E[Malware running as the user while unlocked]
      F[Admin/kernel malware, hardware keyloggers]
    end
```

Write this split into your security page. Users respect honesty more than "military-grade".

## 1. Secure memory handling

| Technique | How | Limits |
|---|---|---|
| Wipe after use | .NET `CryptographicOperations.ZeroMemory(span)`; libsodium `sodium_memzero` | Only works on buffers you own. **`string` in .NET is immutable** and can't be wiped |
| Pin buffers | `GC.AllocateArray<byte>(n, pinned: true)` (pinned object heap) | Stops the GC from copying secrets while it compacts; doesn't stop paging |
| Lock pages (no swap) | libsodium `sodium_mlock` / `sodium_malloc` (guard pages + canary, mlocked where possible). NSec's `Key` lives in libsodium-managed memory, and `Dispose()` securely erases it (NSec docs) | Stack and registers still hold copies; limited by OS lock limits |
| Restrict access | `sodium_mprotect_noaccess` between uses | Native code only |
| Short lifetimes | Decrypt one item at a time, on demand. Keep the vault key, not the whole plaintext vault | Design discipline |

### SecureString - verified guidance
Microsoft's docs say: **don't use `SecureString` for new development on .NET (Core)** (see "SecureString shouldn't be used", DE0001).
- On Windows its buffer is encrypted, but it still has to become plaintext to be used.
- There is no OS-level usage path for it.
- Microsoft's suggested alternative is an opaque handle to credentials stored outside the process.

So the previous "verify current guidance" mark is **resolved**: avoid `SecureString`, and use pinned `byte[]` you wipe.

Practical .NET rules:
- WPF `PasswordBox.Password` returns a `string`. Read it once, convert to UTF-8 bytes, call `passwordBox.Clear()`, and drop the reference. Accept that one immutable copy existed briefly.
- Don't bind `PasswordBox` to a view-model `string` property (MVVM habit); that keeps a long-lived copy.
- Avoid `string.Format`/interpolation, `ToString()` and C# `record` auto-printing with secrets (see [[Security Code Review Checklist - Apps That Hold Secrets]]).
- Wipe in `finally` blocks so exceptions don't skip the wipe.

### Crash dumps, page file, hibernation
- The libsodium docs call memory locking a defence-in-depth measure, not a complete solution. Hibernation writes RAM to `hiberfil.sys`, and the page file can hold swapped secrets.
- BitLocker on the system drive protects both at rest. Recommend it in onboarding.
- Crash reporting: if you add one, **never** upload full memory dumps. Collect stack traces only, and scrub messages. Windows Error Reporting can be configured by users to write local full dumps (`LocalDumps` registry key); you can't fully prevent that. `WerRegisterExcludedMemoryBlock` exists to exclude a memory block from WER dumps (name from general knowledge; verify before relying on it).

### Keep secret pages out of the page file (VirtualLock)

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

/// A pinned buffer whose pages are locked into RAM (best effort) and wiped on Dispose.
public sealed unsafe class LockedSecret : IDisposable
{
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool VirtualLock(void* addr, nuint size);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool VirtualUnlock(void* addr, nuint size);

    readonly byte[] _buf;
    readonly bool _locked;
    public Span<byte> Span => _buf;

    public LockedSecret(int length)
    {
        _buf = GC.AllocateArray<byte>(length, pinned: true);       // never moved by the GC
        fixed (byte* p = _buf) _locked = VirtualLock(p, (nuint)length);
        // false = working-set quota reached (ERROR_WORKING_SET_QUOTA). Still usable, just pageable.
        // Raise the quota with SetProcessWorkingSetSize only if you really need many locked pages.
    }

    public void Dispose()
    {
        System.Security.Cryptography.CryptographicOperations.ZeroMemory(_buf);
        if (_locked) fixed (byte* p = _buf) VirtualUnlock(p, (nuint)_buf.Length);
    }
}
```

Notes:
- `VirtualLock` works on whole pages; locking a small array locks the page(s) it sits on.
- Hibernation still writes locked pages to `hiberfil.sys`. BitLocker is the real fix.
- Use this for the vault key and the decrypted body; it's overkill for short-lived UI strings (which you can't lock anyway).

### Other places secrets leak in .NET

| Leak | Why | Fix |
|---|---|---|
| `ArrayPool<byte>.Shared` | `Return` keeps contents unless `clearArray: true` | Don't pool secrets, or always clear |
| `MemoryStream.ToArray()` / `GetBuffer()` | Makes copies; the internal buffer grows by copying | Pre-size the stream, wipe `GetBuffer()` after use |
| `Encoding.UTF8.GetBytes(string)` | New array per call | Use the span overload into a `SecretBuffer` |
| `StringBuilder` | Chunks can't be wiped reliably | Avoid for secrets |
| `System.Text.Json` | Deserialises to `string` | Lazy `Utf8JsonReader` parsing (walkthrough §4 note) |
| Exceptions | `ex.Message`/`Data` may carry values | Never put secret values in exceptions |
| Debugger display, `ToString`, records | Prints properties | `[DebuggerBrowsable(Never)]`, override `PrintMembers` |
| WPF `TextBox` undo stack | Keeps revealed text | `IsUndoEnabled="False"` on secret fields; clear on lock |
| Text Services / IME | Typing history, cloud suggestions | `PasswordBox` disables most input services; don't use a plain `TextBox` for "show password" without `InputScope` care (**unverified** per framework) |

### Block screen capture

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Windows.Interop;

static class CaptureGuard
{
    [DllImport("user32.dll", SetLastError = true)]
    static extern bool SetWindowDisplayAffinity(IntPtr hWnd, uint dwAffinity);
    const uint WDA_NONE = 0x0, WDA_MONITOR = 0x1, WDA_EXCLUDEFROMCAPTURE = 0x11;

    /// Call after the window has a handle (e.g. in SourceInitialized).
    public static void Protect(System.Windows.Window w, bool on)
    {
        var hwnd = new WindowInteropHelper(w).Handle;
        // Windows 10 2004+: window vanishes from captures. Older Windows treats 0x11 like WDA_MONITOR (black box).
        if (!SetWindowDisplayAffinity(hwnd, on ? WDA_EXCLUDEFROMCAPTURE : WDA_NONE))
            throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
    }
}
```

Microsoft documents this as **not** a security feature or DRM. It only works while DWM composes the desktop, and a phone camera defeats it. Use it as privacy protection during screen shares. KeePassXC blocks screen capture by default on Windows/macOS. Let users turn it off: some accessibility tools (magnifiers, OCR readers) rely on capture.

## 2. Clipboard

Cross-platform details, UX and tests are in [[Secure Clipboard and Auto-Clear]]; the Windows code stays here.

Windows-specific traps: **Clipboard History (Win+V)** and **Cloud Clipboard** sync copied secrets (one-time codes, recovery keys, passwords) into history and to other devices.

When you copy a secret, also place these registered clipboard formats (documented by Microsoft):
- `ExcludeClipboardContentFromMonitorProcessing`: any data. Excludes the copy from history *and* cloud sync, and well-behaved clipboard managers skip it.
- `CanIncludeInClipboardHistory`: DWORD 0, so it isn't stored in history.
- `CanUploadToCloudClipboard`: DWORD 0, so it isn't synced.

### Implementation (Win32 P/Invoke, works from WPF/WinForms/WinUI)

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

public static class SecretClipboard
{
    [DllImport("user32.dll", SetLastError = true)] static extern bool OpenClipboard(IntPtr hWndNewOwner);
    [DllImport("user32.dll", SetLastError = true)] static extern bool CloseClipboard();
    [DllImport("user32.dll", SetLastError = true)] static extern bool EmptyClipboard();
    [DllImport("user32.dll", SetLastError = true)] static extern IntPtr SetClipboardData(uint format, IntPtr hMem);
    [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Unicode)] static extern uint RegisterClipboardFormat(string name);
    [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
    [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr GlobalAlloc(uint flags, UIntPtr bytes);
    [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr GlobalLock(IntPtr hMem);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool GlobalUnlock(IntPtr hMem);
    [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr GlobalFree(IntPtr hMem);
    const uint CF_UNICODETEXT = 13, GMEM_MOVEABLE = 0x0002;

    static uint _ourSequence;
    static System.Threading.Timer? _timer;

    /// Copies text with history/cloud exclusion and schedules a safe clear.
    public static void CopySecret(ReadOnlySpan<char> text, TimeSpan clearAfter, IntPtr ownerHwnd)
    {
        if (!TryOpen(ownerHwnd)) throw new InvalidOperationException("Clipboard busy - try again");
        try
        {
            EmptyClipboard();
            SetBlob(CF_UNICODETEXT, MemoryMarshal.AsBytes(text), addNullTerminatorBytes: 2);
            Span<byte> zeroDword = stackalloc byte[4];   // DWORD 0
            SetBlob(RegisterClipboardFormat("ExcludeClipboardContentFromMonitorProcessing"), zeroDword, 0);
            SetBlob(RegisterClipboardFormat("CanIncludeInClipboardHistory"), zeroDword, 0);
            SetBlob(RegisterClipboardFormat("CanUploadToCloudClipboard"), zeroDword, 0);
        }
        finally { CloseClipboard(); }
        _ourSequence = GetClipboardSequenceNumber();     // read AFTER closing
        _timer?.Dispose();
        _timer = new System.Threading.Timer(_ => ClearIfOurs(ownerHwnd), null, clearAfter, Timeout.InfiniteTimeSpan);
    }

    /// Clears only if nobody copied something else since (don't destroy the user's own clipboard).
    public static void ClearIfOurs(IntPtr ownerHwnd)
    {
        if (GetClipboardSequenceNumber() != _ourSequence) return;
        if (!TryOpen(ownerHwnd)) return;
        try { EmptyClipboard(); } finally { CloseClipboard(); }
    }

    static bool TryOpen(IntPtr hwnd)
    {
        for (int i = 0; i < 10; i++) { if (OpenClipboard(hwnd)) return true; Thread.Sleep(20); }  // other apps hold it briefly
        return false;
    }

    static void SetBlob(uint format, ReadOnlySpan<byte> data, int addNullTerminatorBytes)
    {
        IntPtr h = GlobalAlloc(GMEM_MOVEABLE, (UIntPtr)(data.Length + addNullTerminatorBytes));
        if (h == IntPtr.Zero) throw new OutOfMemoryException();
        IntPtr p = GlobalLock(h);
        unsafe
        {
            var dst = new Span<byte>((void*)p, data.Length + addNullTerminatorBytes);
            data.CopyTo(dst); dst[data.Length..].Clear();
        }
        GlobalUnlock(h);
        if (SetClipboardData(format, h) == IntPtr.Zero) { GlobalFree(h); throw new InvalidOperationException("SetClipboardData failed"); }
        // On success the system owns h - do NOT free it.
    }
}
```

(Needs `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>`, or replace the span copy with `Marshal.Copy`. **Untested sketch** as a whole; every API is a documented Win32 function.)

Auto-clear rules:
1. Copy, and remember the `GetClipboardSequenceNumber()` value.
2. Start a timer. KeePassXC's default is **10 s** (`Security_ClearClipboardTimeout = 10` in its config source; the earlier "unverified" mark is resolved). Use 10-30 s and make it configurable (accessibility: [[Accessibility and UX of Security Apps]]).
3. On expiry, clear **only if** the sequence number hasn't changed.
4. Also clear on lock and on app exit (in `Application.Exit` and in the lock handler).
5. Show a countdown toast: "Clipboard clears in 12 s".

Limits: any app running as the user can read the clipboard during that window, and the memory the system copied can't be wiped by you. **Better than the clipboard:** auto-type (KeePassXC style) or browser autofill ([[Browser Extension Autofill and Pitfalls]]).

## 3. Auto-lock

Lock (wipe keys from memory, require unlock) on:
- an idle timeout,
- Windows session lock or user switch,
- sleep/hibernate,
- optionally, window minimise,
- a manual "Lock now" hotkey and tray action.

KeePassXC's defaults (from its config source): idle lock on, 900 s; lock on screen lock on; lock on user switch on; lock on minimise off.

Not run — check before use.
```csharp
using Microsoft.Win32;
using System.Runtime.InteropServices;

public sealed class AutoLock : IDisposable
{
    [StructLayout(LayoutKind.Sequential)] struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
    [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);

    readonly Action _lock; readonly TimeSpan _idle; readonly System.Threading.Timer _poll;

    public AutoLock(Action lockVault, TimeSpan idle)
    {
        _lock = lockVault; _idle = idle;
        SystemEvents.SessionSwitch += OnSessionSwitch;     // Windows lock, user switch, RDP disconnect
        SystemEvents.PowerModeChanged += OnPower;          // sleep / hibernate
        _poll = new System.Threading.Timer(_ => CheckIdle(), null, TimeSpan.FromSeconds(5), TimeSpan.FromSeconds(5));
    }

    void OnSessionSwitch(object? s, SessionSwitchEventArgs e)
    {
        if (e.Reason is SessionSwitchReason.SessionLock or SessionSwitchReason.ConsoleDisconnect
                     or SessionSwitchReason.RemoteDisconnect or SessionSwitchReason.SessionLogoff) _lock();
    }
    void OnPower(object? s, PowerModeChangedEventArgs e) { if (e.Mode == PowerModes.Suspend) _lock(); }

    void CheckIdle()
    {
        var info = new LASTINPUTINFO { cbSize = (uint)Marshal.SizeOf<LASTINPUTINFO>() };
        if (!GetLastInputInfo(ref info)) return;
        uint idleMs = unchecked((uint)Environment.TickCount - info.dwTime);   // handles 49.7-day wrap
        if (idleMs >= _idle.TotalMilliseconds) _lock();
    }

    public void Dispose()
    {
        SystemEvents.SessionSwitch -= OnSessionSwitch;   // static events: always unsubscribe or you leak
        SystemEvents.PowerModeChanged -= OnPower;
        _poll.Dispose();
    }
}
```

Gotchas:
- `SystemEvents` needs a message loop. It works in WPF/WinForms; in a console or service host it needs extra setup.
- `GetLastInputInfo` is system-wide (any app's input counts). That's what you want for "user away", but "app idle" needs your own timer.
- `_lock()` runs on a thread-pool thread. Marshal to the UI thread (`Dispatcher.Invoke`) before touching windows.
- Sleep events may arrive late or not at all on some Modern Standby laptops. Lock on resume (`PowerModes.Resume`) as a backstop.
- "Lock" ≠ "log out": keep the encrypted vault and KDF params; drop decrypted keys and plaintext.
- WCAG 2.2.1: give a warning with "stay unlocked", or make the timeout adjustable over a wide range.

## 4. Quick unlock: Windows Hello and DPAPI

| Approach | How it works | Security | Notes |
|---|---|---|---|
| **DPAPI** (`ProtectedData.Protect`, `DataProtectionScope.CurrentUser`, plus app-specific entropy) | Windows encrypts a blob with keys tied to the user's logon credentials | Any process running as that user can call `Unprotect`. It protects against offline disk theft, **not** against malware running as the user | Windows only (`PlatformNotSupportedException` elsewhere); NuGet `System.Security.Cryptography.ProtectedData` |
| **Windows Hello** via `KeyCredentialManager` | Create a per-app key (RSA-2048, per Microsoft docs) protected by Hello/TPM. Sign a stored random challenge, hash the signature into a key, and use it to wrap the vault key | Needs user presence (PIN/face/fingerprint) each time | See the determinism caveat below |
| Hello as a "gate" only (`UserConsentVerifier`) + DPAPI blob | Ask for Hello, then read the DPAPI blob | The gate is UI-only; malware can skip it and call DPAPI directly | Easy, but don't call it cryptographic |
| Unlock password in Credential Manager | Simple | Weakest; avoid | KeePassWinHello plugin instead encrypts with a Hello-signed key and caps validity (24 h default) |

### How KeePassXC does it (read from its source, Nov 2026)
`src/quickunlock/WindowsHello.cpp`:
1. Creates or opens a named key with `KeyCredentialManager::RequestCreateAsync(name, FailIfExists)` / `OpenAsync`.
2. Generates a random challenge (also used as the AES-GCM IV).
3. Calls `RequestSignAsync(challenge)`.
4. Uses **SHA-256(signature)** as an AES-256-GCM key to encrypt the database key, and stores challenge ‖ ciphertext.
5. In that file the blobs are kept in an **in-memory map** keyed by database UUID. Nothing there writes to disk, so quick unlock appears to last only while the app is running. That is my inference from that one file.

### The determinism caveat (important)
- Microsoft's `KeyCredentialManager` page lists the signature format as **PKCS #1 RSA-PSS with SHA-256**. RSA-PSS is normally *randomised* (random salt), which would give a different signature each time and break "derive a key from the signature".
- KeePassXC's design only works if the signature is repeatable. So either Windows uses a deterministic salt in practice, or there's something I couldn't confirm.
- **Status: unresolved.** Defend against it in code: at enrolment, sign the same challenge twice and compare. If the two signatures differ, disable Hello quick unlock on that machine and fall back to the DPAPI + Hello-gate approach (clearly labelled).
- Newer SDKs also list `KeyCredential.RequestDeriveSharedSecretAsync(WindowId, String, IBuffer)`, which could be a cleaner way to get a stable secret. It is undocumented on the page I read; check its docs and minimum Windows build.

Not run — check before use.
```csharp
// Requires TargetFramework like net9.0-windows10.0.19041.0 (C#/WinRT projection). Untested sketch.
using System.Runtime.InteropServices.WindowsRuntime;   // AsBuffer / ToArray
using System.Security.Cryptography;
using Windows.Security.Credentials;

public static class HelloQuickUnlock
{
    const string KeyName = "ExampleJournal-QuickUnlock";

    static async Task<byte[]?> SignAsync(byte[] challenge)
    {
        if (!await KeyCredentialManager.IsSupportedAsync()) return null;
        var open = await KeyCredentialManager.OpenAsync(KeyName);
        if (open.Status == KeyCredentialStatus.NotFound)
            open = await KeyCredentialManager.RequestCreateAsync(KeyName, KeyCredentialCreationOption.FailIfExists);
        if (open.Status != KeyCredentialStatus.Success) return null;
        var sig = await open.Credential.RequestSignAsync(challenge.AsBuffer());
        return sig.Status == KeyCredentialStatus.Success ? sig.Result.ToArray() : null;  // user cancel -> null
    }

    /// Enrol: returns a blob to store in %LOCALAPPDATA% (NOT in the synced vault), or null if unsupported.
    public static async Task<byte[]?> EnrolAsync(byte[] vaultKey, byte[] vaultId)
    {
        var challenge = RandomNumberGenerator.GetBytes(32);
        var s1 = await SignAsync(challenge); var s2 = await SignAsync(challenge);    // determinism self-test (2 prompts)
        if (s1 is null || s2 is null || !CryptographicOperations.FixedTimeEquals(s1, s2)) return null;

        var wrapKey = new byte[32];
        HKDF.DeriveKey(HashAlgorithmName.SHA256, s1, wrapKey, vaultId, "pmv-hello-v1"u8);
        var nonce = RandomNumberGenerator.GetBytes(12);
        var ct = new byte[vaultKey.Length]; var tag = new byte[16];
        using (var gcm = new AesGcm(wrapKey, 16)) gcm.Encrypt(nonce, vaultKey, ct, tag, vaultId);
        CryptographicOperations.ZeroMemory(wrapKey);

        // Extra layer: DPAPI-protect the blob so it is bound to this Windows user too.
        var blob = challenge.Concat(nonce).Concat(tag).Concat(ct).ToArray();
        return ProtectedData.Protect(blob, vaultId, DataProtectionScope.CurrentUser);
    }
}
```

### TPM-bound key without user presence (CNG Platform Crypto Provider)

If you want "this blob only opens on this PC's TPM" (no PIN/face prompt), use a CNG key in the **Microsoft Platform Crypto Provider** and wrap the vault key with RSA-OAEP. The private key never leaves the TPM, so copying `%LOCALAPPDATA%` to another PC doesn't help an attacker. Same-user malware on *this* PC can still ask the TPM to decrypt, exactly like DPAPI, so this is "DPAPI with hardware binding", not presence.

Not run — check before use.
```csharp
using System.Security.Cryptography;

static class TpmWrap
{
    // Provider name is the documented CNG KSP for TPM keys; key name is yours.
    static readonly CngProvider Tpm = new("Microsoft Platform Crypto Provider");
    const string KeyName = "ExampleJournal-QuickUnlock-TPM";

    public static CngKey OpenOrCreate()
    {
        if (CngKey.Exists(KeyName, Tpm)) return CngKey.Open(KeyName, Tpm);
        var p = new CngKeyCreationParameters
        {
            Provider = Tpm,
            KeyUsage = CngKeyUsages.Decryption,
            ExportPolicy = CngExportPolicies.None,          // TPM keys can't be exported anyway
            KeyCreationOptions = CngKeyCreationOptions.None // per-user key
        };
        p.Parameters.Add(new CngProperty("Length", BitConverter.GetBytes(2048), CngPropertyOptions.None));
        return CngKey.Create(CngAlgorithm.Rsa, KeyName, p);
    }

    public static byte[] Wrap(ReadOnlySpan<byte> vaultKey)
    {
        using var rsa = new RSACng(OpenOrCreate());
        return rsa.Encrypt(vaultKey.ToArray(), RSAEncryptionPadding.OaepSHA256);
    }

    public static byte[] Unwrap(byte[] blob)
    {
        using var rsa = new RSACng(OpenOrCreate());
        return rsa.Decrypt(blob, RSAEncryptionPadding.OaepSHA256);   // caller copies into a SecretBuffer and wipes
    }
}
```

Caveats (**unverified** on every TPM): some TPMs are slow (hundreds of ms per RSA operation), some firmware TPMs reject OAEP-SHA256 (fall back to OAEP-SHA1), and TPM clears or motherboard swaps destroy the key, so the unlock password must always remain a working path.

### Decision guide: which quick unlock?

| Need | Use | Protects against | Doesn't protect against |
|---|---|---|---|
| Simplest, no hardware | DPAPI `CurrentUser` + entropy | Disk theft, another Windows user | Same-user malware |
| Hardware binding, no prompt | TPM CNG key (above) | Disk theft, copying the blob to another PC | Same-user malware on this PC |
| User presence each time | Windows Hello `KeyCredentialManager` (if the determinism self-test passes) | The above + someone at the unlocked Windows session without your face/PIN | Malware that waits for you to unlock |
| Presence as UI only | `UserConsentVerifier` + DPAPI blob | Casual walk-up | Any malware (skips the gate) — label it honestly |
| Nothing stored | Unlock password every time | Everything above | Keyloggers |

Recommended policy:
- Quick unlock wraps the **vault key**, never the unlock password.
- Store the blob **outside** the synced vault (`%LOCALAPPDATA%`), bound to `vault_id` and the slot revision.
- Require the full unlock password after reboot (or after N days, e.g. 7-14), and after 3 failed or cancelled quick unlocks.
- Invalidate the blob when the unlock password, KDF or vault key changes.
- From a Win32 desktop app, the Hello prompt may appear behind your window. Newer SDKs have `RequestCreateForWindowAsync` / `RequestSignForWindowAsync(WindowId, …)` for parenting the prompt; check availability on your target builds.
- Bitwarden notes that biometric unlock also avoids re-running a memory-heavy KDF inside memory-limited contexts.

## 5. Recovery options

There's no "forgot password" in zero-knowledge. Offer honest options:
- An **Emergency Kit / recovery key** generated at setup: a random key in a second key slot. The user prints it or stores it offline ([[Encrypted Vault Build Walkthrough - Vault v1 Spec#9. Recovery key format|format]]).
- **Emergency access** to a trusted contact with a waiting period (Bitwarden, NordPass). This needs a server.
- **Encrypted backups** the user controls.
- Clear onboarding text: "If you lose both your password and recovery key, nobody, including us, can recover your data."

## 6. Other desktop surfaces

| Surface | Risk | Mitigation |
|---|---|---|
| Auto-type | Typing into the wrong window | Match the window title, abort on focus change, add a short delay (KeePassXC's default AutoTypeDelay is 25 ms between keystrokes) |
| Single-instance IPC (named pipe) | Other local process sends "unlock/export" commands | Pipe ACL to current user, verify client exe path + signature, never accept secrets-returning commands |
| Tray menu | Copy actions while "locked" | Tray actions require unlock |
| Jump lists / Recent files | Leaks vault/export paths | Don't register exports in Recent |
| Thumbnails / Alt-Tab preview | Shows secrets | Capture exclusion also hides previews (best effort) |
| Accessibility APIs (UIA) | Screen readers can read revealed passwords - by design | Mask by default; reveal is the user's explicit choice |

## Testing advice

- Lock tests: `Win+L`, sleep (`rundll32 powrprof.dll,SetSuspendState`), RDP disconnect, fast user switching. Each must lock.
- Clipboard: copy a secret, then check Win+V history (it should be absent). Copy, then copy something else manually; the timer must not wipe it.
- Memory: use Process Explorer / a debugger to dump your process after lock, and search for the test password's UTF-8 and UTF-16 forms. You'll likely still find string copies. Track the count release over release.
- Hello: enrol, reboot, cancel the prompt, remove the PIN in Settings (the key becomes unusable and must fall back cleanly).

## Quick reference: Windows APIs used here

| Purpose | API | Package / DLL | Notes |
|---|---|---|---|
| Wipe | `CryptographicOperations.ZeroMemory` | BCL | Not optimised away |
| Pin | `GC.AllocateArray<byte>(n, pinned: true)` | BCL (.NET 5+) | Pinned object heap |
| Lock pages | `VirtualLock` / `VirtualUnlock` | kernel32 | Working-set quota applies |
| Capture block | `SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE = 0x11)` | user32 | Win10 2004+; not a security boundary |
| Clipboard | `OpenClipboard`, `EmptyClipboard`, `SetClipboardData`, `RegisterClipboardFormat`, `GetClipboardSequenceNumber` | user32 | Exclusion formats above |
| Idle time | `GetLastInputInfo` | user32 | System-wide input |
| Lock/sleep events | `SystemEvents.SessionSwitch`, `PowerModeChanged` | Microsoft.Win32 | Needs a message loop |
| DPAPI | `ProtectedData.Protect/Unprotect` | System.Security.Cryptography.ProtectedData | Windows only |
| Hello key | `KeyCredentialManager.RequestCreateAsync/OpenAsync`, `KeyCredential.RequestSignAsync` | WinRT (`net9.0-windows10.0.19041.0`) | RSA-2048, TPM-protected |
| Hello window parenting | `RequestCreateForWindowAsync`, `RequestSignForWindowAsync` | WinRT (newer SDKs) | Check min build |
| TPM key | `CngKey.Create` with `Microsoft Platform Crypto Provider` + `RSACng` | BCL (Windows) | No presence |
| Pipe ACL | `NamedPipeServerStreamAcl.Create`, `PipeOptions.CurrentUserOnly` | BCL | For the browser host IPC |

## Worked example

Goal: wire the pieces of this note into an encrypted journal app built on the PMV vault format as one **session controller**: a single place that owns the unlocked `PmvVault`, locks it on every trigger in the right order, offers DPAPI quick unlock bound to the exact slot set, and proves with a memory-dump test that locking actually removes secrets. API names come from [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].

**Step 1 - two small additions inside `PmvVault`.** Quick unlock needs to hand the vault key out (to be wrapped) and to accept it back. Both are internal to your app; keep them `internal`.

Not run — check before use.
```csharp
// Inside PmvVault
internal byte[] CopyVaultKey()
{
    if (_vaultKey is null) throw new InvalidOperationException("Locked");
    var copy = PmvCrypto.SecretBuffer(32); _vaultKey.CopyTo(copy, 0); return copy;   // caller wipes
}

/// Accepts a vault key from quick unlock, but only if it really decrypts this file's body.
internal bool UnlockWithVaultKey(byte[] vk, byte[] ad, byte[] nonce, byte[] ct)
{
    _vaultKey = vk;
    if (DecryptBody(ad, nonce, ct)) return true;
    PmvCrypto.Wipe(vk); _vaultKey = null; return false;
}

/// Changes whenever any slot is rewritten (password change, KDF upgrade, rotation).
internal byte[] SlotSetHash()
{
    using var h = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
    foreach (var s in Header.Slots.OrderBy(s => s.Id)) { h.AppendData(s.Salt); h.AppendData(s.Wrapped); }
    return h.GetHashAndReset();
}
```

**Step 2 - a quick-unlock blob that knows what it was made for.** Layout: `version (1) ‖ vault_id (16) ‖ slot_set_hash (32) ‖ created_unix (8) ‖ DPAPI(vault key)`. The header part is passed as DPAPI entropy too, so editing it breaks `Unprotect`.

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Security.Cryptography;

public static class QuickUnlockStore
{
    static readonly TimeSpan MaxAge = TimeSpan.FromDays(7);
    static string PathFor(byte[] vaultId) => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "ExampleJournal", "quick", Convert.ToHexString(vaultId) + ".qu");

    public static void Save(PmvVault v)
    {
        var meta = new byte[1 + 16 + 32 + 8];
        meta[0] = 1;
        v.Header.VaultId.CopyTo(meta, 1);
        v.SlotSetHash().CopyTo(meta, 17);
        BinaryPrimitives.WriteInt64LittleEndian(meta.AsSpan(49), DateTimeOffset.UtcNow.ToUnixTimeSeconds());
        var vk = v.CopyVaultKey();
        try
        {
            var prot = ProtectedData.Protect(vk, optionalEntropy: meta, DataProtectionScope.CurrentUser);
            var path = PathFor(v.Header.VaultId);
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            File.WriteAllBytes(path, [.. meta, .. prot]);
        }
        finally { PmvCrypto.Wipe(vk); }
    }

    /// Returns the vault key, or null if missing, expired, made for another slot set, or tampered.
    public static byte[]? TryLoad(PmvVault parsed)
    {
        var path = PathFor(parsed.Header.VaultId);
        if (!File.Exists(path)) return null;
        var all = File.ReadAllBytes(path);
        if (all.Length < 57 || all[0] != 1) { Delete(parsed.Header.VaultId); return null; }
        var meta = all[..57];
        bool sameVault = meta.AsSpan(1, 16).SequenceEqual(parsed.Header.VaultId);
        bool sameSlots = meta.AsSpan(17, 32).SequenceEqual(parsed.SlotSetHash());
        var age = DateTimeOffset.UtcNow - DateTimeOffset.FromUnixTimeSeconds(BinaryPrimitives.ReadInt64LittleEndian(meta.AsSpan(49)));
        if (!sameVault || !sameSlots || age > MaxAge || age < TimeSpan.Zero) { Delete(parsed.Header.VaultId); return null; }
        try
        {
            var vk = ProtectedData.Unprotect(all[57..], meta, DataProtectionScope.CurrentUser);
            var pinned = PmvCrypto.SecretBuffer(vk.Length); vk.CopyTo(pinned, 0); PmvCrypto.Wipe(vk);
            return pinned;
        }
        catch (CryptographicException) { Delete(parsed.Header.VaultId); return null; }
    }

    public static void Delete(byte[] vaultId) { try { File.Delete(PathFor(vaultId)); } catch (IOException) { } }
}
```

`sameSlots` is what makes "invalidate on password change" automatic: `ChangePassword` and `UpgradeKdf` rewrite a slot with a fresh salt, so the hash changes and the old blob is refused (and deleted).

**Step 3 - one lock path, always in the same order.**

Not run — check before use.
```csharp
public sealed class VaultSession : IDisposable
{
    readonly System.Windows.Threading.Dispatcher _ui;
    readonly AutoLock _autoLock;
    readonly ClipboardGuard _clipboard;              // from the Secure Clipboard worked example
    PmvVault? _vault;
    public event Action? Locked;                     // view models drop item objects; secret windows close

    public VaultSession(System.Windows.Threading.Dispatcher ui, nint hwnd, TimeSpan idle)
    {
        _ui = ui;
        _clipboard = new ClipboardGuard(hwnd, ui);
        _autoLock = new AutoLock(() => _ui.InvokeAsync(Lock), idle);   // marshal to UI (Gotchas, section 3)
    }

    public void Opened(PmvVault v) => _vault = v;

    public void Lock()
    {
        if (_vault is null) return;
        _clipboard.ClearNow();          // 1. clipboard first: it may hold a copied secret
        Locked?.Invoke();               // 2. UI drops references (item view models, revealed fields, undo stacks)
        _vault.Lock();                  // 3. wipe vault key + body JSON
        _vault = null;
        GC.Collect(); GC.WaitForPendingFinalizers();   // 4. best effort: let dropped strings become collectable sooner
    }

    public void Dispose() { Lock(); _autoLock.Dispose(); _clipboard.Dispose(); }
}
```

The forced GC doesn't wipe anything; it only shortens the time unreachable strings sit in the heap before being reused. Leave it out if it causes UI stutter.

**Step 4 - unlock order with quick unlock.** Parse the file (`PmvVault.Parse`), try `QuickUnlockStore.TryLoad(parsed)` and `UnlockWithVaultKey`; on null or false, show the password box and run `UnlockWithPassword` on a background thread. After a successful password unlock, offer "Use quick unlock on this PC for 7 days" and call `QuickUnlockStore.Save`. After a reboot, require the password once: keep a marker in memory only (a static flag) so the first unlock of each app run after boot uses the password (compare `Environment.TickCount64` with the blob's age if you want "since boot").

**Step 5 - prove that Lock works (release check).**
1. Use a test vault with a journal entry containing a canary such as `test-only-canary-7Q4`.
2. Unlock, open the entry, copy the canary text, then press **Lock**.
3. Dump the process: `procdump -ma ExampleJournal.exe after-lock.dmp` (Sysinternals ProcDump).
4. Search the dump for the canary in UTF-8 and UTF-16LE with a tiny scanner:

Not run — check before use.
```csharp
static int CountHits(string dumpPath, string canary)
{
    byte[] dump = File.ReadAllBytes(dumpPath);
    int hits = 0;
    foreach (var needle in new[] { Encoding.UTF8.GetBytes(canary), Encoding.Unicode.GetBytes(canary) })
    {
        var span = dump.AsSpan();
        int i;
        while ((i = span.IndexOf(needle)) >= 0) { hits++; span = span[(i + needle.Length)..]; }
    }
    return hits;
}
```

5. Record the count per release. Expect a few hits from immutable strings (`PasswordBox.Password`, `TextBox` reveal); the goal is "fewer each release" and **zero hits in the vault key / body buffers** (check for the first 16 bytes of the test vault key too, which you can log only in a debug build). Delete the dump file afterwards; it is as sensitive as the vault.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Binding `PasswordBox` to a view-model `string` | Read once in code-behind, convert, `Clear()` |
| Clearing the clipboard after the user copied something else | Compare `GetClipboardSequenceNumber()` first |
| Forgetting `SystemEvents` unsubscription | Static events leak your object; unsubscribe in `Dispose` |
| Touching WPF windows from the lock timer thread | `Dispatcher.Invoke` |
| Relying on suspend events on Modern Standby laptops | Also lock on `PowerModes.Resume` |
| Storing the quick-unlock blob inside the synced vault | Store in `%LOCALAPPDATA%`, bound to `vault_id` + slot revision |
| Calling DPAPI "secure against malware" | It isn't; say "protects a stolen powered-off disk" |
| Windows Hello prompt hidden behind the app | Use the `...ForWindowAsync` overloads with your window id |
| Screen-capture blocking breaking magnifiers/OCR for users who need them | Make it a setting, on by default |
| Uploading full crash dumps | Stack traces only; scrub messages |
| Quick-unlock blob that survives a password change | Bind it to a hash of the slot set (worked example) and delete on mismatch |
| Locking the vault before clearing the clipboard | Clear the clipboard first, then drop UI references, then wipe keys |
| Leaving memory dumps from tests on disk | Delete them; a dump of an unlocked vault is the vault |

## Key takeaways

- Wipe what you can, pin buffers, avoid `SecureString` and long-lived `string`s, and block screen capture as a best effort.
- Mark clipboard copies as excluded from history and cloud, and auto-clear them safely (sequence-number check).
- Lock on idle, session lock, user switch and sleep, with an accessible warning.
- Windows Hello should unwrap a key with user presence. Self-test signature determinism. DPAPI alone only defends against disk theft; a TPM CNG key adds hardware binding.

## Feature ideas to reuse

- The `SecretClipboard` helper (exclusion formats + timed clear), for any app that copies tokens or keys.
- The `AutoLock` module, for any private-data app.
- A Windows Hello quick-unlock component for encrypted notes, journals and file vaults.
- A window-capture-blocking toggle for privacy-sensitive screens.

## FAQ

**Can a .NET app ever keep the user's password out of memory completely?**
No. `PasswordBox.Password` returns a `string`, which can't be wiped. Keep the window short, convert to bytes once, wipe the bytes, and lock aggressively; KeePass's CVE-2023-32784 shows what happens when typed characters leave many copies ([[Postmortems - Security Breaches in Password Managers and Auth]]).

**Is DPAPI quick unlock safe?**
Safe against a stolen powered-off disk and other Windows users; not against malware running as the same user. Label it that way, cap it at 7-14 days, and bind it to the slot set so a password change kills it.

**Should quick unlock use Windows Hello or the TPM key?**
Hello if the determinism self-test passes (adds user presence); the TPM CNG key if you want hardware binding without a prompt. Fall back to DPAPI with an honest label otherwise. Hardware keys are covered in [[Hardware Key Unlock]].

**What idle timeout should a secrets app default to?**
KeePassXC uses 900 s; 5-15 minutes is typical for a vault or journal, and authenticators often lock sooner (on minimise) because codes are needed only for seconds. Make it adjustable and warn before locking, per WCAG 2.2.1 ([[Accessibility and UX of Security Apps]]).

**Does `SetWindowDisplayAffinity` stop screenshots?**
It hides the window from most capture APIs on Windows 10 2004+, but Microsoft says it's not a security feature, and a phone camera defeats it. Treat it as screen-share privacy, with an off switch for assistive tools.

**Do I need `VirtualLock` if the user has BitLocker?**
BitLocker already protects the page file and hibernation file at rest, so `VirtualLock` is extra. It's cheap for the vault key and body buffers, so keep it for those.

**What exactly must happen on lock?**
Clear the clipboard (if ours), close secret windows and drop view models, wipe the vault key and body, cancel background work (breach scans, sync), and keep only the encrypted file and header in memory.

**How do I test that the clipboard isn't in Win+V history?**
Turn on history and cloud sync, copy a secret from your app, press Win+V. The full test script is in [[Secure Clipboard and Auto-Clear]].

## Unverified / changes fast

- Whether `KeyCredential.RequestSignAsync` signatures are repeatable for the same challenge (RSA-PSS is normally randomised): **unresolved**. A 2026-11 search found only the API reference (an RSA-2048 key protected by the TPM, Windows Hello does the signing); no source on determinism. Chromium's `user_verifying_key_win.cc` uses the same API for user-verifying signatures, not for key derivation.
- `KeyCredential.RequestDeriveSharedSecretAsync(WindowId, String, IBuffer)` is listed in the API reference but its semantics were not documented in what I could read: **unverified**.
- `WerRegisterExcludedMemoryBlock` behaviour and limits: from general knowledge.
- TPM RSA performance and OAEP-SHA256 support vary per TPM: **unverified**.
- IME / text-services behaviour of `PasswordBox` vs `TextBox` per UI framework: **unverified**.

## Real-world references

- [[Postmortems - Security Breaches in Password Managers and Auth]] - KeePass CVE-2023-32784 (master password rebuilt from memory dumps; fixed in 2.54), Bitwarden CVE-2023-27706 (biometric key readable from Credential Manager by same-user processes; fixed in desktop 2023.4.0), KeePass CVE-2023-24055 (config-triggered export).
- [[Reference Repos - Security and Password Apps]] - KeePassXC `src/quickunlock/WindowsHello.cpp` and hardening bits (Group 6), Bitwarden `desktop_native` layer.
- [[Reference Repos - Windows Desktop Apps]] - tray, single-instance and hotkey plumbing examples (PowerToys, H.NotifyIcon).
- KeePassXC Windows Hello source - https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/quickunlock/WindowsHello.cpp
- Microsoft, "SecureString shouldn't be used" (DE0001) - https://learn.microsoft.com/en-us/dotnet/fundamentals/runtime-libraries/system-security-securestring
- Sysinternals ProcDump (for the dump test) - https://learn.microsoft.com/en-us/sysinternals/downloads/procdump (from general knowledge, not re-fetched)

## Sources

Checked 2026-11 unless noted.
- https://learn.microsoft.com/en-us/uwp/api/Windows.Security.Credentials.KeyCredential — method list incl. `RequestDeriveSharedSecretAsync`; RSA-2048 key protected by the TPM
- https://learn.microsoft.com/en-us/uwp/api/windows.security.credentials.keycredentialmanager.requestcreateforwindowasync — window-parented prompt
- https://chromium.googlesource.com/chromium/src/+/a2fa993e901b58e36748540c21f3bad51187f87d/crypto/user_verifying_key_win.cc — real-world use of KeyCredentialManager
- https://doc.libsodium.org/memory_management
- https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.protecteddata
- https://learn.microsoft.com/en-us/dotnet/fundamentals/runtime-libraries/system-security-securestring
- https://learn.microsoft.com/en-in/windows/win32/dataxchg/clipboard-formats
- https://devblogs.microsoft.com/oldnewthing/20250508-00/?p=111162
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity
- https://learn.microsoft.com/en-us/uwp/api/windows.security.credentials.keycredentialmanager
- https://learn.microsoft.com/en-us/uwp/api/Windows.Security.Credentials.KeyCredential
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/quickunlock/WindowsHello.cpp
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/core/Config.cpp
- https://github.com/keepassxreboot/keepassxc/pull/7384
- https://www.Github.com/sirAndros/KeePassWinHello
- https://keepassxc.org/docs/KeePassXC_UserGuide
- https://nsec.rocks/docs/api/nsec.cryptography.key
- https://bitwarden.com/help/kdf-algorithms/

## Related

- [[Secure Clipboard and Auto-Clear]] — clipboard across platforms, UX and tests
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — where quick-unlock blobs and lock hooks plug in
- [[Accessibility and UX of Security Apps]] — accessible timers and lock warnings
- [[Browser Extension Autofill and Pitfalls]] — the named-pipe bridge to the extension
- [[Security Code Review Checklist - Apps That Hold Secrets]] — desktop-surface review items
- [[Tray Startup Single Instance and Hotkeys]] — tray, single instance and hotkey plumbing
- [[Mobile and macOS Client Hardening]] — Keychain, Secure Enclave and Android Keystore equivalents
- [[Hardware Key Unlock]] — security keys as a real second factor
- [[Security Apps MOC]]
