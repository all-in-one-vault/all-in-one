---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, windows, registry, deep-links, oauth, file-associations]
source: claude-chat
cssclasses: [sec-desktop]
type: reference
summary: "Quick reference for where a Windows desktop app should put files and registry entries (Known Folders, Run keys, App Paths, Uninstall, file associations, URL protocol handlers, AppUserModelID), how MSIX virtualises them, how to register and safely parse deep links in .NET, Tauri 2 and Electron, and the macOS/Linux equivalents."
use-when: ["deciding where to store settings, caches, logs or user files", "registering a myapp:// protocol or a file association", "adding or removing a start-with-Windows entry", "writing an Uninstall registry entry or cleaning up on uninstall", "debugging why a deep link or file association doesn't open your app"]
stack: [windows, dotnet, csharp, registry, msix, velopack, tauri, electron]
level: intermediate
verified: 2026-11-27
---

# Windows Paths Registry and Protocol Handlers Reference

> [!summary] TL;DR
> - **Per-user data goes in `%LOCALAPPDATA%\YourCompany\MyUtility`** (settings, databases, logs, caches). Use `%APPDATA%` (Roaming) only for small settings you actually want to follow the user between domain PCs. Never write next to the exe or into Program Files.
> - **Per-user registration goes under `HKCU\Software\Classes`** (protocols, file types) and `HKCU\Software\Microsoft\Windows\CurrentVersion\...` (Run, App Paths, Uninstall). No admin needed. Use HKLM only for per-machine installs.
> - **A URL protocol** = `HKCU\Software\Classes\myapp` with an empty `URL Protocol` value and `shell\open\command` = `"C:\path\app.exe" "%1"`. Route the URL to the running instance (single-instance hand-off) and **validate it like untrusted input** — any web page can launch it.
> - **You cannot set yourself as the default** for http, `.pdf` and so on programmatically on Windows 10/11. The `UserChoice` key is hash-protected. Register as a *candidate*, then send the user to `ms-settings:defaultapps`.
> - **MSIX virtualises** AppData and HKCU writes into the package's private store and deletes them on uninstall; protocols and file types are declared in the manifest instead of the registry.

## Use this note when
- You are choosing folders for settings, logs, caches, downloads or saves.
- You are adding a `myapp://` link (from a website, OAuth redirect, licence activation email) or a file type.
- You are writing installer or Velopack hook code that touches the registry.
- A link or file association opens the wrong app, a second instance, or nothing at all.

Read something else when:
- You want the settings file format, migrations and encryption → [[Local Data Storage and Encryption]] and [[Notifications Settings Logging and System Integration]].
- You want the single-instance mutex + pipe hand-off code → [[Tray Startup Single Instance and Hotkeys]].
- You want installer tooling (Velopack, Inno, MSIX, WiX) → [[Packaging and Installers]].
- You want macOS/Linux packaging in general → [[macOS and Linux Packaging Basics]].

## Known Folders

Get paths from the API, never by string-building `C:\Users\...`. Folders can be redirected (OneDrive Known Folder Move redirects Documents, Desktop and Pictures) and usernames can contain spaces and non-ASCII characters.

| Known Folder (`FOLDERID_`) | .NET `Environment.SpecialFolder` | Env var / typical path | Scope | Roams? | Store here |
|---|---|---|---|---|---|
| `LocalAppData` | `LocalApplicationData` | `%LOCALAPPDATA%` = `C:\Users\<u>\AppData\Local` | User | No | **Default for everything**: settings, SQLite, logs, caches, crash dumps |
| `RoamingAppData` | `ApplicationData` | `%APPDATA%` = `C:\Users\<u>\AppData\Roaming` | User | Yes (domain roaming profiles) | Small settings that should follow the user. Not big files, not machine-specific paths |
| `LocalAppDataLow` | (none; use `SHGetKnownFolderPath`) | `C:\Users\<u>\AppData\LocalLow` | User | No | Only for low-integrity processes (browser plugins, sandboxes) |
| `UserProgramFiles` | (none) | `%LOCALAPPDATA%\Programs` | User | No | Per-user **install** location (Inno `{userpf}`, many per-user installers) |
| — | — | `%LOCALAPPDATA%\{packId}` | User | No | Velopack's default install root (`current\` holds the app) |
| `ProgramFiles` | `ProgramFiles` | `%ProgramFiles%` = `C:\Program Files` | Machine | — | Per-machine install. Read-only for the app at run time |
| `ProgramFilesX86` | `ProgramFilesX86` | `%ProgramFiles(x86)%` | Machine | — | 32-bit per-machine installs |
| `ProgramData` | `CommonApplicationData` | `%ProgramData%` = `C:\ProgramData` | Machine | — | Machine-wide config written by an elevated installer or service. Set ACLs deliberately |
| `Documents` | `MyDocuments` / `Personal` | Often `C:\Users\<u>\OneDrive\Documents` | User | Via OneDrive | **User-visible** files the user would back up (exports, projects). Never hidden app state |
| `Downloads` | (none; use `SHGetKnownFolderPath`) | `C:\Users\<u>\Downloads` | User | No | Default target for "Save as" of downloaded files |
| `SavedGames` | (none) | `C:\Users\<u>\Saved Games` | User | No | Game saves (some games use Documents\My Games instead) |
| `Pictures` / `Screenshots` | `MyPictures` / (none) | `...\Pictures`, `...\Pictures\Screenshots` | User | Via OneDrive | Capture tools' output |
| `Videos` | `MyVideos` | `...\Videos` | User | Via OneDrive | Recording tools' output |
| `Desktop` | `DesktopDirectory` | `...\Desktop` | User | Via OneDrive | Only if the user asks for a shortcut |
| `Startup` | `Startup` | `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup` | User | Yes | Alternative to the Run key (a shortcut) |
| `CommonStartup` | `CommonStartup` | `%ProgramData%\Microsoft\Windows\Start Menu\Programs\StartUp` | Machine | — | Avoid; affects all users |
| `Programs` | `Programs` | `%APPDATA%\Microsoft\Windows\Start Menu\Programs` | User | Yes | Start-menu shortcuts (also carries the AUMID for toasts) |
| — | `Path.GetTempPath()` | `%TEMP%` = `%LOCALAPPDATA%\Temp` | User | No | Truly temporary files you delete yourself. Never run executables from here |
| `Fonts` (per-user install) | — | `%LOCALAPPDATA%\Microsoft\Windows\Fonts` | User | No | Per-user fonts (**unverified** that installers should use this rather than registering via API) |

Recommended layout for one app:

Not run — check before use.
```text
%LOCALAPPDATA%\YourCompany\MyUtility\
  settings.json          (versioned, migrated — see Local Data Storage and Encryption)
  data.db                (SQLite)
  logs\myutility-20261127.log
  cache\                 (safe to delete)
  backups\               (settings/data backups before migrations)
  crashes\
```

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

public static class AppPaths
{
    public static string Root { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData,
                                  Environment.SpecialFolderOption.Create),
        "YourCompany", "MyUtility");

    public static string Settings => Path.Combine(Root, "settings.json");
    public static string Logs     => Directory.CreateDirectory(Path.Combine(Root, "logs")).FullName;
    public static string Cache    => Directory.CreateDirectory(Path.Combine(Root, "cache")).FullName;

    // Folders with no SpecialFolder value (Downloads, SavedGames, UserProgramFiles)
    static readonly Guid FOLDERID_Downloads = new("374DE290-123F-4565-9164-39C4925E467B");

    [DllImport("shell32.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    static extern int SHGetKnownFolderPath([MarshalAs(UnmanagedType.LPStruct)] Guid rfid,
                                           uint dwFlags, IntPtr hToken, out IntPtr ppszPath);

    public static string Downloads()
    {
        int hr = SHGetKnownFolderPath(FOLDERID_Downloads, 0, IntPtr.Zero, out var p);
        try
        {
            if (hr != 0) Marshal.ThrowExceptionForHR(hr);
            return Marshal.PtrToStringUni(p)!;
        }
        finally { Marshal.FreeCoTaskMem(p); }
    }
}
```

## Registry keys apps actually use

`HKCU\Software\Classes` is merged with `HKLM\Software\Classes` into `HKEY_CLASSES_ROOT`; for the current user, **HKCU wins**. Write per-user registrations to HKCU so you never need admin. 32-bit processes writing to `HKLM\Software` on 64-bit Windows land in `HKLM\Software\WOW6432Node` (HKCU\Software\Classes is shared, not redirected, on modern Windows — **unverified** for every subkey; use `RegistryView.Registry64` to be explicit).

| Purpose | Key | Values | Notes |
|---|---|---|---|
| Start with Windows | `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | `MyUtility` = `"C:\...\MyUtility.exe" --minimized` | Quote the path. Opt-in only. Remove on uninstall |
| Run once at next logon | `HKCU\...\CurrentVersion\RunOnce` | Same format | Deleted after it runs. Good for "finish update" tasks |
| User's startup toggle (Settings / Task Manager) | `HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run` | Binary value named like your Run value; first byte `02` = enabled, `03` = disabled (**unverified** exact encoding) | **Respect it.** If the user disabled you in Task Manager, show "disabled in Windows settings" instead of re-enabling |
| Win+R / `start myutility` | `HKCU\Software\Microsoft\Windows\CurrentVersion\App Paths\MyUtility.exe` | `(Default)` = full exe path; optional `Path` = folder | Per-user App Paths is honoured by ShellExecute (**unverified** on all builds) |
| Add/Remove Programs entry | `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\<AppId>` | `DisplayName`, `DisplayVersion`, `Publisher`, `UninstallString`, `QuietUninstallString`, `DisplayIcon`, `InstallLocation`, `EstimatedSize` (DWORD, KB), `NoModify`=1, `NoRepair`=1, `URLInfoAbout`, `HelpLink` | Velopack, Inno and MSI write this for you. `Publisher` should match the certificate subject. winget uses these values to detect installs |
| URL protocol | `HKCU\Software\Classes\myapp` | `(Default)` = `URL:My Utility`, `URL Protocol` = `""`; `DefaultIcon\(Default)`; `shell\open\command\(Default)` = `"C:\...\MyUtility.exe" "%1"` | See code below |
| File type → ProgID | `HKCU\Software\Classes\.myext` | `(Default)` = `YourCompany.MyUtility.myext`; `OpenWithProgids\YourCompany.MyUtility.myext` = `""` | Use `OpenWithProgids` to be a candidate without stealing the default |
| ProgID | `HKCU\Software\Classes\YourCompany.MyUtility.myext` | `(Default)` / `FriendlyTypeName`; `DefaultIcon`; `shell\open\command` = `"...exe" "%1"` | One ProgID per file type |
| App's supported types | `HKCU\Software\Classes\Applications\MyUtility.exe\SupportedTypes` | `.myext` = `""` | Shows the app in "Open with" |
| Default Apps listing | `HKCU\Software\RegisteredApplications` → `MyUtility` = `Software\YourCompany\MyUtility\Capabilities`; under that `FileAssociations`, `URLAssociations`, `ApplicationName`, `ApplicationDescription` | Needed to appear in Settings > Apps > Default apps |
| Toast identity (classic) | Start-menu shortcut with `System.AppUserModel.ID` (and `ToastActivatorCLSID` for COM activation) | Windows App SDK `AppNotificationManager` registers unpackaged apps itself (writes under `HKCU\Software\Classes\AppUserModelId\...` — **unverified** path) | See [[Notifications Settings Logging and System Integration]] |
| Per-app settings (only if you must) | `HKCU\Software\YourCompany\MyUtility` | Your values | Prefer a JSON file; registry settings don't travel with backups |

After changing file associations, tell the shell or icons won't refresh:

Not run — check before use.
```csharp
[DllImport("shell32.dll")]
static extern void SHChangeNotify(int wEventId, uint uFlags, IntPtr dwItem1, IntPtr dwItem2);
const int SHCNE_ASSOCCHANGED = 0x08000000;
const uint SHCNF_IDLIST = 0x0000;

SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, IntPtr.Zero, IntPtr.Zero);
```

### Process-level AppUserModelID
If the app has no MSIX identity, set an explicit AUMID early in `Main` so taskbar grouping, jump lists and toasts line up with your shortcut. It must match the shortcut's `System.AppUserModel.ID` and must never change after v1.

Not run — check before use.
```csharp
[DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
static extern void SetCurrentProcessExplicitAppUserModelID(string appId);

SetCurrentProcessExplicitAppUserModelID("YourCompany.MyUtility");
```

## Registering a URL protocol (.NET, per-user)

Register from the installer or from Velopack hooks (`OnAfterInstallFastCallback` / `OnAfterUpdateFastCallback`), pointing at a **stable** exe path. With Velopack the stable path is the stub `%LOCALAPPDATA%\{packId}\MyUtility.exe` or `current\MyUtility.exe` — check which your version creates (**unverified**), and never point at a versioned folder.

Not run — check before use.
```csharp
using Microsoft.Win32;

public static class ProtocolRegistration
{
    const string Scheme = "myutility";   // lower-case, unique, never changes after v1

    public static void Register(string exePath)
    {
        using var root = Registry.CurrentUser.CreateSubKey($@"Software\Classes\{Scheme}");
        root.SetValue("", "URL:My Utility");
        root.SetValue("URL Protocol", "");
        using (var icon = root.CreateSubKey("DefaultIcon"))
            icon.SetValue("", $"\"{exePath}\",0");
        using (var cmd = root.CreateSubKey(@"shell\open\command"))
            cmd.SetValue("", $"\"{exePath}\" \"%1\"");
    }

    public static void Unregister()
    {
        Registry.CurrentUser.DeleteSubKeyTree($@"Software\Classes\{Scheme}", throwOnMissingSubKey: false);
    }
}
```

Velopack wiring (hooks run fast and without UI; keep them short):

Not run — check before use.
```csharp
VelopackApp.Build()
    .OnAfterInstallFastCallback(v => ProtocolRegistration.Register(Environment.ProcessPath!))
    .OnAfterUpdateFastCallback(v => ProtocolRegistration.Register(Environment.ProcessPath!))
    .OnBeforeUninstallFastCallback(v =>
    {
        ProtocolRegistration.Unregister();
        StartupEntry.Remove();          // your Run-key helper
    })
    .Run();
```

Inno Setup equivalent:

Not run — check before use.
```ini
[Registry]
Root: HKCU; Subkey: "Software\Classes\myutility"; ValueType: string; ValueName: ""; ValueData: "URL:My Utility"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\myutility"; ValueType: string; ValueName: "URL Protocol"; ValueData: ""
Root: HKCU; Subkey: "Software\Classes\myutility\DefaultIcon"; ValueType: string; ValueName: ""; ValueData: """{app}\MyUtility.exe"",0"
Root: HKCU; Subkey: "Software\Classes\myutility\shell\open\command"; ValueType: string; ValueName: ""; ValueData: """{app}\MyUtility.exe"" ""%1"""
```

MSIX: declare it in the manifest instead (`uap:Extension Category="windows.protocol"` with `uap:Protocol Name="myutility"`); registry writes from a packaged app don't register anything globally.

## Receiving and parsing deep links safely

A protocol link can be fired by **any web page, email or document**. Treat the URL as hostile input:

1. Parse with `Uri.TryCreate`; reject anything that isn't your scheme.
2. Allow-list the **host/action** (`myutility://open-profile`, `myutility://activate`) and the parameter names. Ignore everything else.
3. Validate each value (length, character set, GUID format). Never treat a value as a file path, a command line, a URL to download and run, or a script.
4. Anything with side effects (activate a licence, delete data, change system settings) asks the user to confirm in your UI.
5. Hand the URL to the **already-running** instance through the single-instance pipe ([[Tray Startup Single Instance and Hotkeys]]) and exit the new process.
6. Log the action, not the full URL if it can carry tokens. OAuth/activation tokens in links should be short-lived and single-use.

Not run — check before use.
```csharp
public sealed record DeepLink(string Action, IReadOnlyDictionary<string, string> Args);

public static class DeepLinkParser
{
    static readonly HashSet<string> Actions = new(StringComparer.OrdinalIgnoreCase)
        { "open-profile", "activate" };

    public static DeepLink? TryParse(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw) || raw.Length > 2048) return null;
        if (!Uri.TryCreate(raw, UriKind.Absolute, out var uri)) return null;
        if (!uri.Scheme.Equals("myutility", StringComparison.OrdinalIgnoreCase)) return null;

        var action = uri.Host;                       // myutility://open-profile?id=...
        if (!Actions.Contains(action)) return null;

        var args = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var query = System.Web.HttpUtility.ParseQueryString(uri.Query);
        foreach (string? key in query.AllKeys)
        {
            if (key is null) continue;
            var value = query[key] ?? "";
            if (value.Length > 256) return null;
            args[key] = value;
        }

        return action switch
        {
            "open-profile" when args.TryGetValue("id", out var id) && Guid.TryParse(id, out _)
                => new DeepLink(action, args),
            "activate" when args.TryGetValue("code", out var code)
                            && code.All(c => char.IsAsciiLetterOrDigit(c) || c == '-')
                => new DeepLink(action, args),
            _ => null
        };
    }
}
```

## Tauri 2 and Electron

**Tauri 2** — use the official `tauri-plugin-deep-link` together with `tauri-plugin-single-instance` (with its `deep-link` feature) so a second launch forwards the URL to the first instance.

Not run — check before use.
```json
{
  "plugins": {
    "deep-link": {
      "desktop": { "schemes": ["myutility"] }
    }
  }
}
```

Not run — check before use.
```rust
// src-tauri/src/lib.rs
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|_app, argv, _cwd| {
            // argv contains the myutility:// URL on Windows/Linux; with the deep-link
            // feature enabled the plugin also re-emits it to on_open_url (unverified detail)
            println!("second instance: {argv:?}");
        }))
        .plugin(tauri_plugin_deep_link::init())
        .setup(|app| {
            #[cfg(any(windows, target_os = "linux"))]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                // Installers register the scheme; register at runtime too for dev builds.
                app.deep_link().register_all()?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

Not run — check before use.
```ts
import { onOpenUrl, getCurrent } from '@tauri-apps/plugin-deep-link';

const start = await getCurrent();          // URL that launched the app, if any
if (start) handle(start);
await onOpenUrl((urls) => urls.forEach(handle));
// handle() must validate exactly like DeepLinkParser above, and the Rust command it
// calls must validate again — never trust the webview.
```
Add the plugin's permission (`deep-link:default`) to your capability file. The single-instance plugin must be registered **first** (**unverified** ordering requirement — check the plugin docs).

**Electron**

Not run — check before use.
```js
const { app } = require('electron');
const path = require('node:path');

if (process.defaultApp && process.argv.length >= 2) {
  // dev: register electron.exe + script path
  app.setAsDefaultProtocolClient('myutility', process.execPath, [path.resolve(process.argv[1])]);
} else {
  app.setAsDefaultProtocolClient('myutility');
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    const url = commandLine.find((a) => a.startsWith('myutility://'));
    if (url) handleDeepLink(url);          // validate!
  });
  app.on('open-url', (event, url) => {     // macOS
    event.preventDefault();
    handleDeepLink(url);
  });
}
```
With electron-builder, prefer declaring `protocols: [{ name: "My Utility", schemes: ["myutility"] }]` so the installer registers it and the uninstaller removes it. Despite its name, `setAsDefaultProtocolClient` only registers the scheme; it can't override a user's choice for a scheme another app owns.

## Registering a file type completely (.NET, per-user)

A complete per-user registration has four parts: the extension, a ProgID, the "Open with" listing and the Default Apps capabilities. This makes the app a **candidate** for `.mdnote` files, and the default automatically when no other app claims the extension.

Not run — check before use.
```csharp
using Microsoft.Win32;

public static class FileTypeRegistration
{
    const string Ext = ".mdnote";
    const string ProgId = "YourCompany.MdNotes.mdnote";       // never changes after v1
    const string AppKey = @"Software\YourCompany\MdNotes\Capabilities";

    public static void Register(string exePath)
    {
        var cu = Registry.CurrentUser;
        using (var ext = cu.CreateSubKey($@"Software\Classes\{Ext}"))
        {
            if (ext.GetValue("") is null) ext.SetValue("", ProgId);  // default only if unclaimed
            ext.SetValue("Content Type", "text/markdown");
            using var owp = ext.CreateSubKey("OpenWithProgids");
            owp.SetValue(ProgId, Array.Empty<byte>(), RegistryValueKind.None);
        }
        using (var prog = cu.CreateSubKey($@"Software\Classes\{ProgId}"))
        {
            prog.SetValue("", "MdNotes note");
            prog.SetValue("FriendlyTypeName", "MdNotes note");
            using (var icon = prog.CreateSubKey("DefaultIcon")) icon.SetValue("", $"\"{exePath}\",1");
            using var cmd = prog.CreateSubKey(@"shell\open\command");
            cmd.SetValue("", $"\"{exePath}\" \"%1\"");
        }
        using (var apps = cu.CreateSubKey($@"Software\Classes\Applications\{Path.GetFileName(exePath)}\SupportedTypes"))
            apps.SetValue(Ext, "");
        using (var caps = cu.CreateSubKey(AppKey))
        {
            caps.SetValue("ApplicationName", "MdNotes");
            caps.SetValue("ApplicationDescription", "Markdown notes");
            using var fa = caps.CreateSubKey("FileAssociations");
            fa.SetValue(Ext, ProgId);
        }
        using (var reg = cu.CreateSubKey(@"Software\RegisteredApplications"))
            reg.SetValue("MdNotes", AppKey);

        Shell.NotifyAssociationsChanged();   // wraps SHChangeNotify(SHCNE_ASSOCCHANGED, ...)
    }

    public static void Unregister(string exeName)
    {
        var cu = Registry.CurrentUser;
        cu.DeleteSubKeyTree($@"Software\Classes\{ProgId}", false);
        using (var owp = cu.OpenSubKey($@"Software\Classes\{Ext}\OpenWithProgids", writable: true))
            owp?.DeleteValue(ProgId, false);
        using (var ext = cu.OpenSubKey($@"Software\Classes\{Ext}", writable: true))
            if (ext?.GetValue("") as string == ProgId) ext.DeleteValue("", false);
        cu.DeleteSubKeyTree($@"Software\Classes\Applications\{exeName}", false);
        cu.DeleteSubKeyTree(@"Software\YourCompany\MdNotes", false);
        using (var reg = cu.OpenSubKey(@"Software\RegisteredApplications", writable: true))
            reg?.DeleteValue("MdNotes", false);
        Shell.NotifyAssociationsChanged();
    }
}
```

### Multiple files from Explorer
- Selecting 10 files and pressing Enter runs the `shell\open\command` once **per file** by default, so 10 processes start. With single-instance hand-off (each forwards its path to the first instance) this is fine; batch the incoming paths for ~100 ms before opening them.
- `%1` is one path; `%*` passes all remaining arguments. Explorer's `MultiSelectModel` value on the verb (`Single`, `Document`, `Player`) changes how many items a verb accepts (**unverified** exact limits; Microsoft documents a cap of 15 items for some models).
- Always quote `"%1"`: paths with spaces otherwise split into several arguments.

### Long paths
- Windows still defaults to a 260-character `MAX_PATH` for many APIs. .NET on Windows handles long paths when the OS policy `LongPathsEnabled` is on and the app manifest declares `longPathAware`; .NET apps are long-path aware by default (**unverified** whether the manifest entry is still needed for WPF/WinUI 3 on .NET 10).
- Don't rely on long paths for your own data: keep app folders short (`%LOCALAPPDATA%\YourCompany\App`), and show a clear error when a user's file path is too long for a tool you call.

## Deep link or loopback redirect for sign-in?

Desktop sign-in with OAuth/OIDC (RFC 8252, "OAuth 2.0 for Native Apps") has two redirect options. Both need **PKCE** and the system browser, never an embedded webview for the login page.

| Option | How | Good | Watch out |
|---|---|---|---|
| **Loopback** (`http://127.0.0.1:<random port>/callback`) | App starts a temporary local HTTP listener, opens the browser, receives the code | No registry entry; works in portable apps and on locked-down PCs; no single-instance hand-off needed | Firewall prompts if you bind `0.0.0.0` (always bind `127.0.0.1`); provider must allow any port on loopback |
| **Private-use scheme** (`com.yourcompany.app:/callback` or `myutility://auth`) | Browser hands the URL to the registered protocol | Clean UX, browser tab can close itself | Any app can register the same scheme on Windows, so PKCE is mandatory; needs the registry entry and single-instance routing |

Not run — check before use.
```csharp
// Loopback OAuth sign-in with PKCE. Provider URLs and client ID are placeholders.
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;

public static class LoopbackSignIn
{
    public static async Task<(string Code, string Verifier, string RedirectUri)> GetCodeAsync(
        string authorizeUrl, string clientId, string scope, CancellationToken ct)
    {
        var verifier = Base64Url(RandomNumberGenerator.GetBytes(32));
        var challenge = Base64Url(SHA256.HashData(Encoding.ASCII.GetBytes(verifier)));
        var state = Base64Url(RandomNumberGenerator.GetBytes(16));

        int port = GetFreePort();
        var redirect = $"http://127.0.0.1:{port}/callback/";
        using var listener = new HttpListener();
        listener.Prefixes.Add(redirect);
        listener.Start();

        var url = $"{authorizeUrl}?response_type=code&client_id={Uri.EscapeDataString(clientId)}" +
                  $"&redirect_uri={Uri.EscapeDataString(redirect)}&scope={Uri.EscapeDataString(scope)}" +
                  $"&state={state}&code_challenge={challenge}&code_challenge_method=S256";
        Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });

        using var reg = ct.Register(listener.Stop);
        var ctx = await listener.GetContextAsync();
        var q = System.Web.HttpUtility.ParseQueryString(ctx.Request.Url!.Query);

        var html = Encoding.UTF8.GetBytes("<html><body>Signed in. You can close this tab.</body></html>");
        ctx.Response.ContentType = "text/html; charset=utf-8";
        await ctx.Response.OutputStream.WriteAsync(html, ct);
        ctx.Response.Close();

        if (q["state"] != state) throw new InvalidOperationException("State mismatch");
        if (q["error"] is { } err) throw new InvalidOperationException($"Sign-in failed: {err}");
        return (q["code"] ?? throw new InvalidOperationException("No code"), verifier, redirect);
        // Next: POST code + verifier + redirect_uri to the token endpoint, store the refresh token with DPAPI.
    }

    static int GetFreePort()
    {
        var l = new TcpListener(IPAddress.Loopback, 0);
        l.Start();
        try { return ((IPEndPoint)l.LocalEndpoint).Port; } finally { l.Stop(); }
    }

    static string Base64Url(byte[] b) => Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
```
- `HttpListener` on `http://127.0.0.1:<port>/` works without admin for loopback prefixes (**unverified** on every Windows configuration; if it fails with access denied, use a raw `TcpListener` and parse the request line).
- Prefer a maintained library (MSAL for Microsoft Entra ID, `Duende.IdentityModel.OidcClient` for generic OIDC) over hand-rolled code when the provider is supported; the code above shows the moving parts.
- Store tokens with DPAPI / Windows Credential Manager, never in plain settings ([[Local Data Storage and Encryption]]).

## MSIX manifest snippets (protocol, file type, startup)

Not run — check before use.
```xml
<!-- Package.appxmanifest, inside <Application><Extensions> -->
<uap:Extension Category="windows.protocol">
  <uap:Protocol Name="myutility">
    <uap:DisplayName>My Utility</uap:DisplayName>
  </uap:Protocol>
</uap:Extension>
<uap:Extension Category="windows.fileTypeAssociation">
  <uap:FileTypeAssociation Name="mdnote">
    <uap:SupportedFileTypes><uap:FileType>.mdnote</uap:FileType></uap:SupportedFileTypes>
    <uap:DisplayName>MdNotes note</uap:DisplayName>
  </uap:FileTypeAssociation>
</uap:Extension>
<uap5:Extension Category="windows.startupTask">
  <uap5:StartupTask TaskId="MyUtilityStartup" Enabled="false" DisplayName="My Utility" />
</uap5:Extension>
```
Namespaces (`uap`, `uap5`) must be declared on the `<Package>` root and listed in `IgnorableNamespaces`.

## MSIX virtualisation (packaged desktop apps)

| Your code does | What really happens in an MSIX-packaged Win32/.NET app |
|---|---|
| Writes `%APPDATA%\YourCompany\...` or `%LOCALAPPDATA%\YourCompany\...` | Redirected (copy-on-write) into `%LOCALAPPDATA%\Packages\<PackageFamilyName>\LocalCache\Roaming` / `...\Local`. Other apps and tools looking at the real path don't see it |
| Uses `ApplicationData.Current.LocalFolder` | `%LOCALAPPDATA%\Packages\<PackageFamilyName>\LocalState` |
| Writes `HKCU\Software\...` | Goes into the package's private registry hive; invisible to other processes |
| Writes `HKLM\Software\...` | Fails or is virtualised; the package's own `HKLM` is read-only (**unverified** exact behaviour) |
| Writes into its install folder (`C:\Program Files\WindowsApps\...`) | Denied. Install folder is read-only |
| Registers a protocol or file type in the registry | Has no global effect. Declare `windows.protocol` / `windows.fileTypeAssociation` in `Package.appxmanifest` |
| Adds a Run key | Not honoured. Use the `windows.startupTask` extension and the `StartupTask` API |
| App is uninstalled | All virtualised AppData and registry data is **deleted** |

Manifest options exist to turn write virtualisation off for specific paths (`desktop6:FileSystemWriteVirtualization`, `desktop6:RegistryWriteVirtualization`, needing the restricted `unvirtualizedResources` capability — **unverified** names for current SDKs). Use them only if another process must read your files.

Windows App SDK 2.0 added `ApplicationData` support for **unpackaged** apps (from Microsoft's 2.0 "What's new"); details of its storage location are **unverified** — check before relying on it.

## Windows 11 default-app rules
- Apps **can't programmatically set** themselves as the default for a file type or a protocol already owned by another app. The per-user choice lives in `HKCU\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\<scheme>\UserChoice` and `...\Explorer\FileExts\.<ext>\UserChoice`, protected by a hash. Writing it directly triggers "An app default was reset". Newer builds add a kernel-level protection for these keys (the "UserChoice Protection Driver" — **unverified** current scope).
- For a **new, unique scheme** (`myutility://`) or extension nobody else claims, your Classes registration simply works; there's no choice to make.
- For contested types (`.json`, `http`, `.png`), register as a candidate (`OpenWithProgids`, `Capabilities`, `RegisteredApplications`) and give the user a button that opens `ms-settings:defaultapps` (or `ms-settings:defaultapps?registeredAppUser=MyUtility` — **unverified** parameter). Windows 11 shows a "Set default" button for your app on that page.
- Don't fight the choice on every launch. Ask once, respect "no".

## Cleanup on uninstall
- Remove: Run / RunOnce values, `StartupApproved` value (**unverified** whether Windows removes it), App Paths key, protocol and ProgID keys, `RegisteredApplications` value and `Capabilities` key, scheduled tasks, firewall rules you added, Start-menu and desktop shortcuts.
- Ask before deleting user data in `%LOCALAPPDATA%\YourCompany\MyUtility`; default to keeping it (reinstall restores settings) unless the user ticks "remove my data".
- Call `SHChangeNotify(SHCNE_ASSOCCHANGED, ...)` after removing associations.
- winget's validation fails (`Validation-Uninstall-Error`) if uninstall leaves things behind.

## Cross-platform equivalents

| Concept | Windows | macOS | Linux (freedesktop/XDG) |
|---|---|---|---|
| Per-user app data | `%LOCALAPPDATA%\YourCompany\MyUtility` | `~/Library/Application Support/<bundle-id>` | `$XDG_DATA_HOME` (default `~/.local/share/myutility`) |
| Config | same folder (`settings.json`) | `~/Library/Application Support/...` or `~/Library/Preferences/<bundle-id>.plist` | `$XDG_CONFIG_HOME` (default `~/.config/myutility`) |
| Cache | `...\cache` | `~/Library/Caches/<bundle-id>` | `$XDG_CACHE_HOME` (default `~/.cache/myutility`) |
| Logs / state | `...\logs` | `~/Library/Logs/<app>` | `$XDG_STATE_HOME` (default `~/.local/state/myutility`) |
| URL scheme | `HKCU\Software\Classes\<scheme>` | `Info.plist` → `CFBundleURLTypes` / `CFBundleURLSchemes`; event arrives as Apple Event (`open-url` in Electron) | `.desktop` file with `MimeType=x-scheme-handler/myutility;` and `Exec=myutility %u`, then `xdg-mime default myutility.desktop x-scheme-handler/myutility` and `update-desktop-database ~/.local/share/applications` |
| File types | ProgID + `OpenWithProgids` | `CFBundleDocumentTypes` with `LSHandlerRank` (`Owner`, `Default`, `Alternate`, `None`) and UTI declarations | `.desktop` `MimeType=` + shared-mime-info XML |
| Start at login | Run key / StartupTask | `SMAppService` (macOS 13+) login item | `~/.config/autostart/myutility.desktop` |
| Install location | `%LOCALAPPDATA%\Programs` / Program Files | `/Applications` (drag from DMG) | AppImage anywhere, Flatpak `/var/lib/flatpak` or `~/.local/share/flatpak` |

.NET's `Environment.SpecialFolder` maps to XDG paths on Linux; on macOS the mapping of `ApplicationData`/`LocalApplicationData` changed between .NET versions (**unverified** — test on .NET 10 and prefer an explicit `~/Library/Application Support` path on macOS). Flatpak sandboxes remap XDG folders to `~/.var/app/<app-id>/`.

## Errors and fixes

| Symptom | Likely cause | Fix |
|---|---|---|
| Clicking `myutility://...` does nothing | Missing `URL Protocol` value, or command path unquoted | Add `URL Protocol` = `""`; quote both the exe and `"%1"` |
| Link opens a **second** copy of the app | No single-instance hand-off | Mutex + named pipe (or Tauri/Electron single-instance) and forward the URL |
| Link worked, then broke after an update | Command points at a versioned folder that was removed | Point at a stable stub path; re-register in the after-update hook |
| Browser shows "Open My Utility?" every time | Normal browser prompt for external protocols | Users can tick "Always allow"; you can't suppress it |
| URL arrives with `%20` and odd encoding, or truncated | Browser encoding; `%1` split on spaces | Always quote `"%1"`; decode with `Uri`/`HttpUtility` |
| File type icon doesn't update | Shell cache | `SHChangeNotify(SHCNE_ASSOCCHANGED, ...)`; sign out/in if still stale |
| "An app default was reset" notification | Something wrote `UserChoice` directly | Never write `UserChoice`; register as candidate and open `ms-settings:defaultapps` |
| App not listed in Default apps | No `RegisteredApplications` + `Capabilities` | Add both under HKCU |
| Start-with-Windows toggle "won't stick" | User disabled it in Task Manager (`StartupApproved`) | Read the approval state and tell the user; don't overwrite it |
| Settings vanish after reinstall (MSIX) | Virtualised AppData is deleted on uninstall | Expected; offer export/backup, or store in a user-visible folder on request |
| Another tool can't find your MSIX app's files | Write virtualisation | Read via the package path, or disable virtualisation for that path deliberately |
| `UnauthorizedAccessException` writing settings | Writing next to the exe / into Program Files | Use `%LOCALAPPDATA%\YourCompany\MyUtility` |
| Path breaks for some users | Hard-coded `C:\Users\<name>`, or OneDrive-redirected Documents | Use Known Folder APIs only |
| Toast shows wrong app name/icon, or clicks don't activate | AUMID mismatch between process and shortcut | Same AUMID in `SetCurrentProcessExplicitAppUserModelID` and the shortcut; never change it |
| Protocol works for you, not for other users on the PC | Registered under HKCU of one user | Per-user is right for per-user installs; register per machine (HKLM) only for per-machine installs |

## Worked example
**Goal:** let a Stream Deck button or a link on a game-launcher app's website start a game from the user's library with `gamelauncher://launch?game=Celeste`, safely, and make sure uninstall leaves nothing behind.

**Step 1 — register the scheme** with `ProtocolRegistration.Register` from the Velopack hooks above (scheme `gamelauncher`, fixed forever).

**Step 2 — parse with an allow-list.** One action, one parameter, a strict character set, and the game must already be in the user's library. Nothing in the URL is ever a path or command.

Not run — check before use.
```csharp
public sealed record DeepLink(string Action, string GameName);

public static class DeepLinkParser
{
    static readonly System.Text.RegularExpressions.Regex SafeName = new(@"^[\p{L}\p{N} _\-]{1,40}$");

    public static DeepLink? TryParse(string? raw, IReadOnlySet<string> knownGames)
    {
        if (raw is null || raw.Length > 200) return null;
        if (!Uri.TryCreate(raw, UriKind.Absolute, out var uri) || uri.Scheme != "gamelauncher") return null;

        var action = uri.Host.ToLowerInvariant();               // gamelauncher://launch?...
        if (action != "launch") return null;

        var query = System.Web.HttpUtility.ParseQueryString(uri.Query);
        if (query.Count != 1 || query.AllKeys[0] != "game") return null;
        var name = query["game"];
        if (name is null || !SafeName.IsMatch(name) || !knownGames.Contains(name)) return null;

        return new DeepLink(action, name);
    }
}
```
(`HttpUtility` lives in `System.Web` and is available on .NET 10; any query parser that decodes `%20` works.)

**Step 3 — route it through the running instance.** Windows starts a new process with the URL as `args[0]`; the single-instance code forwards it over the pipe ([[Tray Startup Single Instance and Hotkeys]]), the first instance parses it, and launches the game through the same code path as the Play button. The first time a link launches a game, show a small confirmation ("Allow links to start games?") and remember the answer, because any web page can fire the link.

**Step 4 — test hostile input:** `gamelauncher://launch?game=..%5C..%5Cwindows`, a 10,000-character URL, two `game` parameters, an unknown action, `GAMELAUNCHER://LAUNCH?game=Celeste` (scheme case is normalised by `Uri`), and a name that isn't in the library. All must be ignored and logged at Debug.

**Step 5 — check uninstall cleanup** on the clean VM after uninstalling:

Not run — check before use.
```powershell
$checks = @(
  'HKCU:\Software\Classes\gamelauncher',
  'HKCU:\Software\Microsoft\Windows\CurrentVersion\App Paths\GameLauncher.exe'
)
foreach ($k in $checks) { if (Test-Path $k) { "LEFTOVER: $k" } }
$run = Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -ErrorAction SilentlyContinue
if ($run.PSObject.Properties.Name -contains 'GameLauncher') { "LEFTOVER: Run value 'GameLauncher'" }
if (Test-Path "$env:LOCALAPPDATA\YourCompany\GameLauncher") { "Data folder kept (expected unless the user chose to delete data)" }
```

**Notes app variant:** an `mdnotes://open?note=<id>` scheme is useful for links between notes and from other apps (a task manager, an email), but never for anything that deletes, exports or overwrites notes; those stay inside the app's own UI. Data coming from a browser extension goes over native messaging with the extension ID allow-listed instead ([[IPC and Background Workers]]).

## Worked example 2: desktop sign-in for a SaaS client (web/SaaS)

**Goal:** a desktop companion for a web SaaS (time tracking) signs the user in through the browser, keeps them signed in, and opens `timetrack://timer/start?project=<id>` links from the web dashboard.

1. **Sign-in by loopback, not by scheme.** `LoopbackSignIn.GetCodeAsync` opens the system browser (where the user already has a session and a password manager), receives the code on `127.0.0.1`, exchanges it with PKCE. No registry entry needed for sign-in.
2. **Store the refresh token** with DPAPI (`ProtectedData.Protect`, `DataProtectionScope.CurrentUser`) in `%LOCALAPPDATA%\YourCompany\TimeTrack\auth.bin`; never in `settings.json` or logs.
3. **Register `timetrack://` for actions only** (start/stop timer, open project). The parser allows two actions, a GUID project ID, nothing else. Starting a timer is low-risk, so no confirmation; anything that deletes or bills asks first.
4. **Handle "not signed in":** a link that arrives before sign-in is queued, sign-in runs, then the action runs, so the user never loses the click.
5. **Uninstall:** remove `timetrack` from Classes, delete `auth.bin` only if the user ticks "remove my data", and revoke the refresh token at the provider on explicit sign-out.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Paths | Every path comes from Known Folder APIs; nothing written next to the exe, in Program Files, or under a hard-coded `C:\Users\...`; works for a user named `Zoë O'Brien` with OneDrive-redirected Documents |
| Registration | Per-user installs need no admin; all keys under HKCU; the command line points at a stable exe path that survives updates |
| Deep links | Allow-listed actions and parameters, strict value validation, confirmation for side effects, routed to the running instance, hostile-input tests in the test suite |
| Defaults | Never writes `UserChoice`; offers a "Set as default" button that opens `ms-settings:defaultapps` once and respects "no" |
| Sign-in | System browser + PKCE (loopback or scheme), tokens in DPAPI/Credential Manager, no embedded login webview |
| Cleanup | Uninstall leaves no Run value, protocol, ProgID, App Paths or RegisteredApplications entry; the leftover script prints nothing; user data kept unless the user chooses otherwise |
| Cross-platform | The same scheme and file type work on macOS (`CFBundleURLTypes`, `open-url`) and Linux (`x-scheme-handler`) if the app ships there |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `Path.Combine("C:\\Users", Environment.UserName, "Documents")` | `Environment.GetFolderPath(SpecialFolder.MyDocuments)` or `SHGetKnownFolderPath` |
| Writing protocols under `HKEY_CLASSES_ROOT` or HKLM from a per-user app | `HKCU\Software\Classes`; HKCR writes go to HKLM and need admin |
| Unquoted `%1` in the command | `"C:\path\app.exe" "%1"` |
| Treating a deep-link parameter as a file path or URL to open | Allow-list actions; values are IDs, never paths or commands |
| Writing `UserChoice` to force the default app | Not allowed; register as a candidate and open Settings |
| Embedded WebView2 for an OAuth login page | System browser with loopback or a private-use scheme, plus PKCE |
| Binding the loopback listener to `0.0.0.0` or `localhost` with admin URL ACLs | Bind `127.0.0.1` on a random free port |
| Storing settings in the registry "because it's Windows" | JSON in `%LOCALAPPDATA%`; registry only for shell integration |
| Pointing the protocol command at `app-1.2.3\MyUtility.exe` | Stable path; re-register after every update |

## Pitfalls
- **Writing next to the exe.** Breaks under Program Files, under Velopack updates (the app folder is replaced) and under MSIX.
- **Big files in Roaming AppData.** Slows domain logons and syncs machine-specific junk.
- **Executing data from a deep link.** Any web page can call your protocol; validate and confirm.
- **Changing the scheme, ProgID or AUMID after v1.** Old links, associations and toasts stop working.
- **Fighting default-app choices.** It's blocked, and it looks like malware to users and AV.
- **Forgetting cleanup.** Leftover Run keys and protocol handlers pointing at deleted exes are a common support and winget-validation problem.
- **Stealing an extension's default.** Setting `.md`'s `(Default)` to your ProgID when another editor owns it confuses users; only set the default when the value is empty.
- **One process per file from Explorer.** Without single-instance hand-off, selecting 20 files opens 20 windows.
- **Logging full deep-link or redirect URLs.** They can carry authorization codes; log the action only.

## FAQ
**Local or Roaming AppData?** Local for almost everything (settings, databases, logs, caches). Roaming only for small settings you want to follow the user between domain-joined PCs.

**Can my installer make my app the default for a file type or `http`?** No, not programmatically on Windows 10/11. Register as a candidate and send the user to `ms-settings:defaultapps`.

**Do I need admin rights to register a protocol or file type?** No: per-user registration under `HKCU\Software\Classes` needs no elevation. HKLM is only for per-machine installs.

**Which exe path should the registry point at with Velopack?** A stable path that survives updates (the stub or `current\` exe, depending on version, see **Unverified**), never a versioned folder. Re-register in the after-update hook.

**How does MSIX change this?** AppData and HKCU writes are virtualised into the package store and removed on uninstall; protocols and file types are declared in the manifest instead of the registry.

**What is an AppUserModelID for?** It ties the process, taskbar button, Start-menu shortcut and toasts together. Pick one per app and never change it after v1.

**How do I clean up on uninstall?** Remove Run, protocol, file-type and App Paths entries in the uninstall hook or installer; ask before deleting user data. The worked example's script checks for leftovers.

**What are the macOS and Linux equivalents?** `~/Library/Application Support` and URL types in `Info.plist` on macOS; XDG directories and `x-scheme-handler` in a `.desktop` file on Linux. See [[macOS and Linux Packaging Basics]].

**Loopback or custom scheme for OAuth?** Loopback by default: no registration, no hand-off, works in portable builds. Use a private-use scheme when the provider doesn't allow loopback redirects.

**Where do I put a portable build's data?** Next to the exe *only* for an explicit portable mode (a `portable.txt` marker file), and only if the folder is writable; otherwise the normal `%LOCALAPPDATA%` folder.

## Unverified / changes fast
- `MultiSelectModel` limits, `longPathAware` need on .NET 10, `HttpListener` loopback without URL ACLs on every configuration.
- Windows App SDK 2.x current patch: 2.7.0 is the newest stable `Microsoft.WindowsAppSDK` package on NuGet (checked 2026-12-01); re-check before pinning.
- `StartupApproved\Run` binary encoding and whether uninstall clears it.
- Per-user `App Paths` support on all Windows 11 builds.
- Windows App SDK unpackaged toast registration path and unpackaged `ApplicationData` location.
- MSIX flexible virtualisation element names; HKLM write behaviour inside packages.
- UserChoice Protection Driver scope; `ms-settings:defaultapps` query parameters.
- Tauri deep-link + single-instance plugin ordering and argv re-emit behaviour.
- Velopack stable exe path (stub vs `current\`) for registrations.
- .NET `SpecialFolder` mapping on macOS for .NET 10.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — how PowerToys, ShareX and Files register protocols, file types and startup entries.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — URL-handler and deep-link bugs used as attack paths.
- [[Secure Coding Quick Checks by Stack]] — Build Kit input-validation checks for deep links and file arguments.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — Known Folder and registry recipes.
- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 3986 (URI syntax) and RFC 8252 (loopback redirects for native apps).
- Known Folder IDs: https://learn.microsoft.com/en-us/windows/win32/shell/knownfolderid
- Registering an application to a URI scheme: https://learn.microsoft.com/en-us/previous-versions/windows/internet-explorer/ie-developer/platform-apis/aa767914(v=vs.85)
- Desktop app identity and MSIX behind the scenes: https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-behind-the-scenes

## Sources
- https://learn.microsoft.com/en-us/windows/win32/shell/knownfolderid — Known Folder IDs (not re-fetched 2026-11; from prior knowledge)
- https://learn.microsoft.com/en-us/windows/win32/search/-search-3x-wds-extidx-prot-implementing — registering an application to a URI scheme (not re-fetched 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/shell/fa-progids — ProgIDs and `OpenWithProgids` (not re-fetched 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/shell/default-programs — Default Programs / `RegisteredApplications` (not re-fetched 2026-11)
- https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-behind-the-scenes — MSIX file system and registry virtualisation (not re-fetched 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.x current stable 2.7.0 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/package-manager/package/repository — winget `Validation-Uninstall-Error`, silent install requirement (checked 2026-11)
- https://v2.tauri.app/plugin/deep-linking/ — Tauri deep-link plugin (not re-fetched 2026-11)
- https://v2.tauri.app/plugin/single-instance/ — Tauri single-instance plugin (not re-fetched 2026-11)
- https://www.electronjs.org/docs/latest/tutorial/launch-app-from-url-in-another-app — Electron protocol handling (not re-fetched 2026-11)
- https://specifications.freedesktop.org/basedir-spec/latest/ — XDG base directories
- https://developer.apple.com/documentation/bundleresources/information_property_list/cfbundleurltypes — macOS URL types
- https://www.rfc-editor.org/rfc/rfc8252 — OAuth 2.0 for Native Apps: loopback and private-use scheme redirects, PKCE, no embedded user agents (general knowledge)
- https://learn.microsoft.com/en-us/windows/win32/shell/how-to-register-a-file-type-for-a-new-application — file type registration (not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/windows/win32/fileio/maximum-file-path-limitation — long paths (not re-fetched 2026-12)

## Related
- [[Sleek Desktop App UI References]] — how polished apps present "Set as default" and sign-in flows
- [[Tray Startup Single Instance and Hotkeys]] — Run key helper, single-instance hand-off
- [[Notifications Settings Logging and System Integration]] — toasts/AUMID, file associations in context
- [[Local Data Storage and Encryption]] — what goes inside the data folder
- [[Packaging and Installers]] — Velopack hooks, Inno `[Registry]`, MSIX manifest
- [[IPC and Background Workers]] — validating input that crosses process boundaries
- [[Desktop App Release Checklist]] — uninstall and deep-link checks
- [[macOS and Linux Packaging Basics]] — Info.plist, `.desktop` files, AppImage/Flatpak
- [[Cross-Platform Desktop Frameworks Compared]] — Tauri/Electron/Avalonia path handling
- [[Antivirus False Positives]] — why install location and persistence matter to AV
