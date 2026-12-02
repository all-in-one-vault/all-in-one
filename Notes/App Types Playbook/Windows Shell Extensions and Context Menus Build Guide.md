---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, shell-extensions, windows11]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Add your app to Windows Explorer: static registry verbs (classic menu), Windows 11 top-level context-menu entries via IExplorerCommand plus package identity (MSIX or a sparse package for unpackaged apps), Send To, file associations, thumbnail and preview handlers, with a C++ WRL command, manifest and install steps."
use-when: ["adding a right-click menu entry for files or folders", "getting into the Windows 11 top-level context menu", "giving an unpackaged Win32 app package identity with a sparse package", "registering file associations or Send To", "writing thumbnail or preview handlers"]
stack: [csharp, cpp, wrl, com, msix, sparse-package, win32, registry]
level: advanced
---

# Windows Shell Extensions and Context Menus Build Guide

> [!summary] TL;DR
> - **Easiest:** a **static verb** in the registry (`HKCU\Software\Classes\*\shell\<Verb>\command`). No COM, works for any app — but on Windows 11 it appears only under **"Show more options"** (Shift+F10 / Shift+right-click).
> - **Windows 11 top-level menu:** implement **`IExplorerCommand`** in a COM server and register it through a **package manifest** (`windows.fileExplorerContextMenus` + `windows.comServer`). That needs **package identity**: ship as MSIX, or add a **sparse package** (manifest-only, `uap10:AllowExternalContent`) that points at your normal install folder.
> - Write the in-proc handler in **C++ (WRL/C++/WinRT) or Rust**, not .NET: Explorer loads it, so it must be tiny, stable and match Explorer's architecture (x64 or ARM64).
> - The handler should only **forward selected paths** to your app (args, temp file or named pipe). Do the real work in your exe.
> - Even **Send To** shortcuts and file associations cover many needs with zero COM.

## Use this note when
- You want "Rename with MyApp", "Scan with MyApp", "Send to phone" or "Open in MyApp" in Explorer.
- Wrong note? The file-processing engine itself is [[File Utilities Build Guide]]. Packaging in general is [[Packaging and Installers]]. Building a plugin system for your own app is [[Plugin and Extension Architectures]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| Need | Mechanism | Identity needed? | Shows in Win 11 top menu? |
|---|---|---|---|
| Quick right-click action | Static verb (registry) | No | No ("Show more options") |
| Polished right-click entry | `IExplorerCommand` + package manifest | **Yes** (MSIX or sparse) | **Yes** |
| Dynamic submenu (e.g. list profiles) | `IExplorerCommand` with `EnumSubCommands` (`ECF_HASSUBCOMMANDS`) | Yes | Yes |
| "Send to MyApp" | Shortcut in `shell:sendto` | No | Under "Send to" (classic menu) |
| Double-click opens in your app | File association (ProgID) | No (MSIX uses `fileTypeAssociation`) | n/a |
| Thumbnails for your file type | `IThumbnailProvider` | No (COM registration) | n/a |
| Preview pane | `IPreviewHandler` | No | n/a |
| Custom columns/properties | Property handler (`IPropertyStore`) | No | n/a |
| Icon overlays (sync status) | `IShellIconOverlayIdentifier` | No | Limited slots, avoid |

---

## Option 1: static verb (registry, no COM)

Not run — check before use.
```csharp
using Microsoft.Win32;

static class ShellVerbs
{
    // Per-user registration: no admin needed. Remove on uninstall.
    public static void Register(string exePath)
    {
        // Any file
        using (var key = Registry.CurrentUser.CreateSubKey(@"Software\Classes\*\shell\RenameWithMyApp"))
        {
            key.SetValue("MUIVerb", "Rename with MyApp");
            key.SetValue("Icon", $"\"{exePath}\",0");
            using var cmd = key.CreateSubKey("command");
            cmd.SetValue("", $"\"{exePath}\" rename \"%1\"");
        }
        // Right-click on a folder's background
        using (var key = Registry.CurrentUser.CreateSubKey(@"Software\Classes\Directory\Background\shell\OrganiseWithMyApp"))
        {
            key.SetValue("MUIVerb", "Organise this folder with MyApp");
            key.SetValue("Icon", $"\"{exePath}\",0");
            using var cmd = key.CreateSubKey("command");
            cmd.SetValue("", $"\"{exePath}\" organise \"%V\"");
        }
    }

    public static void Unregister()
    {
        Registry.CurrentUser.DeleteSubKeyTree(@"Software\Classes\*\shell\RenameWithMyApp", throwOnMissingSubKey: false);
        Registry.CurrentUser.DeleteSubKeyTree(@"Software\Classes\Directory\Background\shell\OrganiseWithMyApp", throwOnMissingSubKey: false);
    }
}
```
- `%1` = the clicked item, `%V` = the folder for background verbs.
- **Multi-select launches one process per file** (and Explorer limits static verbs on big selections, 15 items by default per the `MultiSelectModel` behaviour, from memory). Make your exe **single-instance**: the first instance collects paths from the others over a named pipe for ~300 ms, then shows one window ([[Tray Startup Single Instance and Hotkeys]]).
- Limit to file types with `HKCU\Software\Classes\SystemFileAssociations\.jpg\shell\...`, or use an `AppliesTo` value with an Advanced Query Syntax filter (from memory).
- Add `"Extended"=""` (empty string value) to show the verb only on Shift+right-click.

## Option 2: Send To (zero code)
Put a shortcut to `MyApp.exe` (with arguments like `send`) in `shell:sendto` (`%APPDATA%\Microsoft\Windows\SendTo`). Explorer passes all selected paths as arguments in one call (subject to command-line length).

---

## Option 3: Windows 11 top-level entry (IExplorerCommand + identity)

### How it fits together
```mermaid
flowchart LR
    Explorer[Explorer right-click] --> Manifest[Package manifest<br/>fileExplorerContextMenus]
    Manifest --> Dll[MyAppShell.dll<br/>IExplorerCommand]
    Dll -- "paths via args / pipe" --> Exe[MyApp.exe<br/>does the work]
    Sparse[Sparse package<br/>ExternalLocation = install dir] --> Manifest
```
- **Packaged app (MSIX):** put the extensions in your normal `Package.appxmanifest`.
- **Unpackaged app (Velopack, Inno, MSI):** build a **sparse package**: an MSIX that contains only the manifest (+ logos), declares `uap10:AllowExternalContent`, and is registered with an **external location** that points to your existing install folder. Sparse identity exists from Windows 10 version 2004.

### The handler (C++ with WRL)
Not run — check before use.
```cpp
// MyAppShell.dll - build as x64 (and a separate ARM64 build); link runtimeobject.lib, shlwapi.lib
#include <windows.h>
#include <shellapi.h>
#include <shobjidl_core.h>
#include <shlwapi.h>
#include <wrl/module.h>
#include <wrl/implements.h>
#include <string>

using namespace Microsoft::WRL;

class __declspec(uuid("00000000-0000-0000-0000-000000000000")) // YOUR CLSID, same as the manifest
RenameCommand : public RuntimeClass<RuntimeClassFlags<ClassicCom>, IExplorerCommand>
{
public:
    IFACEMETHODIMP GetTitle(IShellItemArray*, PWSTR* name) override { return SHStrDupW(L"Rename with MyApp", name); }
    IFACEMETHODIMP GetIcon(IShellItemArray*, PWSTR* icon) override { *icon = nullptr; return E_NOTIMPL; }
    IFACEMETHODIMP GetToolTip(IShellItemArray*, PWSTR* tip) override { *tip = nullptr; return E_NOTIMPL; }
    IFACEMETHODIMP GetCanonicalName(GUID* guid) override { *guid = GUID_NULL; return S_OK; }
    IFACEMETHODIMP GetState(IShellItemArray*, BOOL, EXPCMDSTATE* state) override { *state = ECS_ENABLED; return S_OK; }
    IFACEMETHODIMP GetFlags(EXPCMDFLAGS* flags) override { *flags = ECF_DEFAULT; return S_OK; }
    IFACEMETHODIMP EnumSubCommands(IEnumExplorerCommand** e) override { *e = nullptr; return E_NOTIMPL; }

    IFACEMETHODIMP Invoke(IShellItemArray* items, IBindCtx*) override
    {
        DWORD count = 0;
        if (!items || FAILED(items->GetCount(&count))) return S_OK;

        std::wstring args = L"rename";
        for (DWORD i = 0; i < count; ++i)
        {
            ComPtr<IShellItem> item;
            PWSTR path = nullptr;
            if (SUCCEEDED(items->GetItemAt(i, &item)) && SUCCEEDED(item->GetDisplayName(SIGDN_FILESYSPATH, &path)))
            {
                args += L" \"";
                args += path;
                args += L"\"";
                CoTaskMemFree(path);
            }
        }
        // Placeholder path: in real code, locate MyApp.exe next to this DLL (GetModuleFileNameW on the module).
        // Very large selections can exceed the 32K command-line limit: write paths to a temp file and pass that instead.
        ShellExecuteW(nullptr, L"open", L"C:\\Program Files\\MyApp\\MyApp.exe", args.c_str(), nullptr, SW_SHOWNORMAL);
        return S_OK;
    }
};

CoCreatableClass(RenameCommand)

STDAPI DllGetClassObject(REFCLSID rclsid, REFIID riid, LPVOID* ppv)
{
    return Module<InProc>::GetModule().GetClassObject(rclsid, riid, ppv);
}

STDAPI DllCanUnloadNow()
{
    return Module<InProc>::GetModule().Terminate() ? S_OK : S_FALSE;
}
```
Export `DllGetClassObject` and `DllCanUnloadNow` with a `.def` file. Use `GetState` to hide the entry (`ECS_HIDDEN`) for unsupported file types. Rust alternative: the `windows` crate's `#[implement(IExplorerCommand)]` (from memory).

### Sparse package manifest (sketch)
Not run — check before use.
```xml
<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
         xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
         xmlns:uap10="http://schemas.microsoft.com/appx/manifest/uap/windows10/10"
         xmlns:desktop4="http://schemas.microsoft.com/appx/manifest/desktop/windows10/4"
         xmlns:desktop5="http://schemas.microsoft.com/appx/manifest/desktop/windows10/5"
         xmlns:com="http://schemas.microsoft.com/appx/manifest/com/windows10"
         xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
         IgnorableNamespaces="uap uap10 desktop4 desktop5 com rescap">
  <Identity Name="YourCompany.MyApp.Shell" Publisher="CN=Your Company" Version="1.0.0.0" ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName>MyApp Explorer integration</DisplayName>
    <PublisherDisplayName>Your Company</PublisherDisplayName>
    <Logo>Assets\StoreLogo.png</Logo>
    <uap10:AllowExternalContent>true</uap10:AllowExternalContent>
  </Properties>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Resources><Resource Language="en-us" /></Resources>
  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
    <rescap:Capability Name="unvirtualizedResources" />
  </Capabilities>
  <Applications>
    <Application Id="MyApp" Executable="MyApp.exe" uap10:TrustLevel="mediumIL" uap10:RuntimeBehavior="win32App">
      <uap:VisualElements AppListEntry="none" DisplayName="MyApp" Description="MyApp"
                          BackgroundColor="transparent"
                          Square150x150Logo="Assets\Square150x150Logo.png" Square44x44Logo="Assets\Square44x44Logo.png" />
      <Extensions>
        <desktop4:Extension Category="windows.fileExplorerContextMenus">
          <desktop4:FileExplorerContextMenus>
            <desktop5:ItemType Type="*">
              <desktop5:Verb Id="RenameWithMyApp" Clsid="00000000-0000-0000-0000-000000000000" />
            </desktop5:ItemType>
            <desktop5:ItemType Type="Directory">
              <desktop5:Verb Id="RenameFolderWithMyApp" Clsid="00000000-0000-0000-0000-000000000000" />
            </desktop5:ItemType>
          </desktop4:FileExplorerContextMenus>
        </desktop4:Extension>
        <com:Extension Category="windows.comServer">
          <com:ComServer>
            <com:SurrogateServer DisplayName="MyApp context menu">
              <com:Class Id="00000000-0000-0000-0000-000000000000" Path="MyAppShell.dll" ThreadingModel="STA" />
            </com:SurrogateServer>
          </com:ComServer>
        </com:Extension>
      </Extensions>
    </Application>
  </Applications>
</Package>
```
Element names are from Microsoft's docs as remembered; compare with the "Integrate a packaged desktop app with File Explorer" page before shipping. The `Publisher` must exactly match your code-signing certificate subject.

### Build, sign and register the sparse package
Not run — check before use.
```powershell
# From a folder containing AppxManifest.xml and Assets\ (Windows SDK tools on PATH)
makeappx pack /d .\sparse /p MyApp.Shell.msix /nv
signtool sign /fd SHA256 /a /f $env:SIGN_PFX /p $env:SIGN_PFX_PASSWORD MyApp.Shell.msix

# At install time (per user), pointing at the real install folder:
Add-AppxPackage -Path "C:\Program Files\MyApp\MyApp.Shell.msix" -ExternalLocation "C:\Program Files\MyApp"

# Uninstall:
Get-AppxPackage YourCompany.MyApp.Shell | Remove-AppxPackage
```
- If your exe itself needs identity (for toasts, share target), its embedded app manifest also needs an `msix` element naming the package (from memory).
- Microsoft's write-ups describe the same flow for existing Win32 installers: manifest-only package, external location, signed, registered at install. A 2026-03 blog adds: **DLL architecture must match the Explorer that loads it**.
- Known problems reported: entries showing only under "Show more options", and the AppModelSamples sparse sample not working on some Windows 11 builds (GitHub issue 25). Test on current Windows 11 builds.

---

## File associations (open with your app)
- Unpackaged: register a ProgID under `HKCU\Software\Classes\MyApp.Profile` with `shell\open\command`, then map `.myprofile` to it and add your app under `OpenWithProgids`. Windows 10/11 won't let apps silently take over defaults; users choose in Settings > Default apps.
- Packaged: `uap:FileTypeAssociation` in the manifest.
- Call `SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, IntPtr.Zero, IntPtr.Zero)` after changes.

## Thumbnail and preview handlers
- `IThumbnailProvider` (with `IInitializeWithStream`) gives Explorer thumbnails for your file type; `IPreviewHandler` powers the preview pane. PowerToys ships several (SVG, Markdown, PDF) — good open-source references.
- Out-of-process isolation (`DisableProcessIsolation` not set) is the default for thumbnail handlers on modern Windows (from memory); still keep them crash-proof.

---

## Packaging and publishing
- Ship the shell DLL and sparse package with your normal installer ([[Packaging and Installers]]); register on install, unregister on uninstall.
- **Sign everything** (exe, DLL, MSIX) with the same certificate ([[Code Signing and SmartScreen]]). Unsigned shell DLLs are AV bait.
- MSIX apps get all of this through the Store or sideloading.

## Updates
- Explorer keeps the DLL loaded; updating it while Explorer runs can fail. With the surrogate (`dllhost`) model, the process may still hold it. Install side-by-side versioned folders, or ask the user to restart Explorer.
- Bump the sparse package `Version` on every change and re-register.

---

## Feature ideas for this type
1. **"Rename with MyApp"** opening the preview renamer on the selection ([[File Utilities Build Guide]]).
2. **"Find duplicates here"** on folder backgrounds.
3. **"Copy as path (WSL / forward slashes / quoted)"** submenu.
4. **"Send to phone"** via your companion app ([[Mobile Companion Apps Build Guide]]).
5. **"Optimise image / convert to WebP"** with your CLI ([[CLI Tools Build Guide]]).
6. **"Apply as wallpaper on monitor 2"** ([[Wallpaper and Desktop Customisation Apps Build Guide]]).
7. **"Scan with MyApp"** for a security tool (hash lookup).
8. **"Open in VS Code / Terminal as project"** for folders.
9. **Thumbnails for your profile files** (`.vibprofile` shows a colour swatch).
10. **"Add to vault"**: copies a file into the Obsidian `Attachments/` folder and creates a note.

## Good existing examples to study
- **PowerToys** (PowerRename, Image Resizer, File Locksmith): C++ `IExplorerCommand` handlers with sparse packages, open source.
- **VS Code** "Open with Code" (Windows 11 menu via sparse package in recent versions, from memory).
- **7-Zip** and **NanaZip** (NanaZip is the Windows 11 modern-menu fork).
- **Microsoft AppModelSamples** sparse-package sample.

## Worked example
**Build a small real one end to end: "Copy path as...", a cascading right-click submenu (Quoted, Forward slashes, WSL) that copies every selected item's path in one go.** It uses only static verbs (Option 1), so it needs no COM, no identity and no admin, and it solves the multi-select problem with a single-instance collector. On Windows 11 it lives under "Show more options"; the IExplorerCommand route above is the upgrade path.

1. `dotnet new winforms -n CopyPathAs` (WinForms only for `Clipboard`; there is no window). Publish self-contained to `%LOCALAPPDATA%\Programs\CopyPathAs\`.
2. `CopyPathAs.exe --install` writes the cascading menu under `HKCU\Software\Classes`; `--uninstall` removes it.
3. Explorer starts one process per selected file. The first one becomes the **collector** (named mutex), listens on a pipe for 300 ms after the last path arrives, then copies everything as one block.
4. Others send their path to the collector and exit at once.
5. Test: select 1, 10 and 40 files; folders; a path with spaces and `[brackets]`; a file on a network share; Windows 10 and 11.

Not run — check before use.
```csharp
// Program.cs
using System.IO.Pipes;
using Microsoft.Win32;

static class Program
{
    const string Root = @"Software\Classes\*\shell\CopyPathAs";
    const string DirRoot = @"Software\Classes\Directory\shell\CopyPathAs";
    static readonly (string Id, string Title)[] Modes = [("quoted", "Quoted"), ("slashes", "Forward slashes"), ("wsl", "WSL path")];

    [STAThread]
    static int Main(string[] args)
    {
        if (args is ["--install"]) { Install(Environment.ProcessPath!); return 0; }
        if (args is ["--uninstall"]) { Uninstall(); return 0; }
        if (args.Length != 2) return 2;                       // expected: <mode> <path>
        var (mode, path) = (args[0], args[1]);

        using var mutex = new Mutex(initiallyOwned: true, $@"Local\CopyPathAs.{mode}", out bool first);
        if (!first) { SendToCollector(mode, path); return 0; }

        var paths = new List<string> { path };
        CollectFor(mode, paths, quietMs: 300);
        Clipboard.SetText(string.Join(Environment.NewLine, paths.Distinct().Order(StringComparer.OrdinalIgnoreCase).Select(p => Format(mode, p))));
        return 0;
    }

    static void CollectFor(string mode, List<string> paths, int quietMs)
    {
        var deadline = DateTime.UtcNow.AddMilliseconds(quietMs);
        while (DateTime.UtcNow < deadline)
        {
            using var server = new NamedPipeServerStream($"CopyPathAs.{mode}", PipeDirection.In, 1,
                PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
            var wait = server.WaitForConnectionAsync();
            if (!wait.Wait(Math.Max(1, (int)(deadline - DateTime.UtcNow).TotalMilliseconds))) break;
            using var reader = new StreamReader(server);
            var p = reader.ReadLine();
            if (!string.IsNullOrWhiteSpace(p)) { paths.Add(p); deadline = DateTime.UtcNow.AddMilliseconds(quietMs); }
        }
    }

    static void SendToCollector(string mode, string path)
    {
        for (int attempt = 0; attempt < 20; attempt++)        // the collector may be between connections
        {
            try
            {
                using var client = new NamedPipeClientStream(".", $"CopyPathAs.{mode}", PipeDirection.Out, PipeOptions.CurrentUserOnly);
                client.Connect(100);
                using var w = new StreamWriter(client) { AutoFlush = true };
                w.WriteLine(path);
                return;
            }
            catch (Exception e) when (e is TimeoutException or IOException) { Thread.Sleep(15); }
        }
    }

    static string Format(string mode, string p) => mode switch
    {
        "quoted" => $"\"{p}\"",
        "slashes" => p.Replace('\\', '/'),
        "wsl" when p.Length > 2 && p[1] == ':' => $"/mnt/{char.ToLowerInvariant(p[0])}{p[2..].Replace('\\', '/')}",
        "wsl" when p.StartsWith(@"\\") => p.Replace('\\', '/'),      // UNC: no /mnt mapping, leave as //server/share
        _ => p,
    };

    static void Install(string exe)
    {
        foreach (var root in new[] { Root, DirRoot })
        {
            using var parent = Registry.CurrentUser.CreateSubKey(root);
            parent.SetValue("MUIVerb", "Copy path as");
            parent.SetValue("Icon", "imageres.dll,-5302");
            parent.SetValue("SubCommands", "");                     // empty = read child verbs from the "shell" subkey
            foreach (var (id, title) in Modes)
            {
                using var verb = parent.CreateSubKey($@"shell\{id}");
                verb.SetValue("MUIVerb", title);
                using var cmd = verb.CreateSubKey("command");
                cmd.SetValue("", $"\"{exe}\" {id} \"%1\"");
            }
        }
    }

    static void Uninstall()
    {
        Registry.CurrentUser.DeleteSubKeyTree(Root, throwOnMissingSubKey: false);
        Registry.CurrentUser.DeleteSubKeyTree(DirRoot, throwOnMissingSubKey: false);
    }
}
```
How the cascade works: an empty `SubCommands` value on the parent verb tells Explorer to build the submenu from the parent's own `shell` subkey, which works under `HKCU\Software\Classes` without touching `HKLM` (behaviour as remembered, **unverified** on every build; the older alternative is `ExtendedSubCommandsKey` pointing at a separate key). `imageres.dll,-5302` is a stock copy-style icon index that may differ between Windows versions (**unverified**); ship your own `.ico` to be safe.

Limits to state honestly: selections above the static-verb limit (15 by default, from memory) show no verb at all unless you set `MultiSelectModel` to `Player` on the verb, which passes items differently (**unverified**); and the 300 ms quiet window means a very slow disk can split one selection into two clipboard writes. The IExplorerCommand version receives the whole `IShellItemArray` in one call and removes both problems, which is the strongest argument for doing the sparse-package work.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Placement | One top-level entry (or one cascading submenu) on Windows 11, not five separate verbs; classic fallback on Windows 10 |
| Relevance | Hidden (`ECS_HIDDEN`) for item types it cannot handle; never shown on drives, the Recycle Bin or virtual folders unless it works there |
| Speed | `GetTitle`, `GetIcon`, `GetState`, `GetFlags` return in under 1 ms with no disk, registry-heavy, network or process work. Right-click must feel exactly as fast with the extension installed |
| Multi-select | 1, 15, 100 and 1,000 selected items all work and produce one window or one operation |
| Icons | A 16×16 and 32×32 monochrome-friendly icon that matches the Windows 11 menu style, light and dark |
| Language | Title follows the Windows display language if the app is localised; verb text is a short action ("Resize images", not "MyApp Image Resizer Pro") |
| Safety | DLL only forwards paths; no unhandled C++ exceptions cross COM boundaries (wrap `Invoke` in `try/catch(...)` and return an `HRESULT`) |
| Lifecycle | Install, upgrade and uninstall leave no stale menu entries, ProgIDs, sparse packages or locked DLLs |
| Trust | Exe, DLL and MSIX signed with the same certificate; installer explains what is added to Explorer, with an option to turn it off |
| Settings | The app has a toggle "Show in Explorer context menu" that registers or removes the entries live |

## What the best Explorer integrations do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| One submenu with grouped actions | 7-Zip / NanaZip, TortoiseGit | Group under the app name only when there are 3+ actions |
| Context-aware entries (only on images, only in a repo) | PowerToys Image Resizer, TortoiseGit | `GetState` hides irrelevant entries; users trust a quiet menu |
| Preview before commit | PowerToys PowerRename | The shell entry opens a dialog with a live preview, never acts blindly |
| "Unlock this file" diagnostics | PowerToys File Locksmith | Shows which process holds a file: a real pain point solved in one click |
| Background (empty space) verbs | VS Code "Open with Code", Windows Terminal | Folder background is a prime spot for developer tools |
| Sync status overlays and columns | OneDrive, Dropbox | Uses cloud files API and property handlers rather than scarce overlay slots |
| Thumbnails for niche formats | PowerToys (SVG, STL, QOI, PDF), Paint.NET | Thumbnails make a format feel "native" |
| A settings toggle to remove the entries | PowerToys, NanaZip | Respecting the user's menu is a polish signal |

## Locating your exe from the DLL (no hard-coded paths)
Not run — check before use.
```cpp
// Put the DLL next to MyApp.exe; find it at runtime.
#include <windows.h>
#include <pathcch.h>   // link pathcch.lib
#include <string>
EXTERN_C IMAGE_DOS_HEADER __ImageBase;

static std::wstring ExePathNextToDll()
{
    wchar_t buf[MAX_PATH * 4]{};
    GetModuleFileNameW(reinterpret_cast<HMODULE>(&__ImageBase), buf, ARRAYSIZE(buf));
    PathCchRemoveFileSpec(buf, ARRAYSIZE(buf));
    PathCchAppend(buf, ARRAYSIZE(buf), L"MyApp.exe");
    return buf;
}
```

## Passing large selections safely
Over roughly 100 items, write the paths to a UTF-8 temp file and pass `--list "<file>"`. The exe deletes the file after reading.

Not run — check before use.
```cpp
#include <shlobj.h>
#include <fstream>

static HRESULT LaunchWithList(IShellItemArray* items, const std::wstring& exe)
{
    DWORD n = 0;
    if (FAILED(items->GetCount(&n))) return E_FAIL;
    wchar_t tmpDir[MAX_PATH]{}; GetTempPathW(MAX_PATH, tmpDir);
    wchar_t tmpFile[MAX_PATH]{}; GetTempFileNameW(tmpDir, L"mya", 0, tmpFile);
    {
        std::ofstream out(tmpFile, std::ios::binary);
        for (DWORD i = 0; i < n; ++i)
        {
            Microsoft::WRL::ComPtr<IShellItem> it; PWSTR p = nullptr;
            if (SUCCEEDED(items->GetItemAt(i, &it)) && SUCCEEDED(it->GetDisplayName(SIGDN_FILESYSPATH, &p)))
            {
                int len = WideCharToMultiByte(CP_UTF8, 0, p, -1, nullptr, 0, nullptr, nullptr);
                std::string utf8(len - 1, '\0');
                WideCharToMultiByte(CP_UTF8, 0, p, -1, utf8.data(), len, nullptr, nullptr);
                out << utf8 << '\n';
                CoTaskMemFree(p);
            }
        }
    }
    std::wstring args = L"--list \"" + std::wstring(tmpFile) + L"\"";
    auto r = ShellExecuteW(nullptr, L"open", exe.c_str(), args.c_str(), nullptr, SW_SHOWNORMAL);
    return reinterpret_cast<INT_PTR>(r) > 32 ? S_OK : HRESULT_FROM_WIN32(GetLastError());
}
```

## Hiding the entry for the wrong file types (`GetState`)
Not run — check before use.
```cpp
IFACEMETHODIMP GetState(IShellItemArray* items, BOOL /*okToBeSlow*/, EXPCMDSTATE* state) override
{
    *state = ECS_HIDDEN;
    if (!items) return S_OK;
    DWORD n = 0; items->GetCount(&n);
    if (n == 0) return S_OK;
    // Cheap check on the first item only: extension, no file I/O.
    Microsoft::WRL::ComPtr<IShellItem> first; PWSTR name = nullptr;
    if (SUCCEEDED(items->GetItemAt(0, &first)) && SUCCEEDED(first->GetDisplayName(SIGDN_PARENTRELATIVEPARSING, &name)))
    {
        const wchar_t* ext = PathFindExtensionW(name);
        static const wchar_t* ok[] = { L".png", L".jpg", L".jpeg", L".webp", L".gif", L".bmp" };
        for (auto e : ok) if (_wcsicmp(ext, e) == 0) { *state = ECS_ENABLED; break; }
        CoTaskMemFree(name);
    }
    return S_OK;
}
```
If `okToBeSlow` is `FALSE` and you would need I/O, return `E_PENDING` so Explorer calls again when slow work is allowed (documented `IExplorerCommand::GetState` behaviour, from memory).

## Dynamic submenu (`EnumSubCommands`)
For "Convert to ▸ PNG / WebP / AVIF", return `ECF_HASSUBCOMMANDS` from `GetFlags` and hand back an `IEnumExplorerCommand` over child commands. Each child is another small `IExplorerCommand` class (not separately registered in the manifest). Keep the list fixed or read it once from a small settings file cached in memory; never enumerate the disk inside the menu.

Not run — check before use.
```cpp
class SubCmd : public RuntimeClass<RuntimeClassFlags<ClassicCom>, IExplorerCommand>
{
    std::wstring title_, arg_;
public:
    HRESULT RuntimeClassInitialize(PCWSTR t, PCWSTR a) { title_ = t; arg_ = a; return S_OK; }
    IFACEMETHODIMP GetTitle(IShellItemArray*, PWSTR* s) override { return SHStrDupW(title_.c_str(), s); }
    IFACEMETHODIMP GetIcon(IShellItemArray*, PWSTR* s) override { *s = nullptr; return E_NOTIMPL; }
    IFACEMETHODIMP GetToolTip(IShellItemArray*, PWSTR* s) override { *s = nullptr; return E_NOTIMPL; }
    IFACEMETHODIMP GetCanonicalName(GUID* g) override { *g = GUID_NULL; return S_OK; }
    IFACEMETHODIMP GetState(IShellItemArray*, BOOL, EXPCMDSTATE* st) override { *st = ECS_ENABLED; return S_OK; }
    IFACEMETHODIMP GetFlags(EXPCMDFLAGS* f) override { *f = ECF_DEFAULT; return S_OK; }
    IFACEMETHODIMP EnumSubCommands(IEnumExplorerCommand** e) override { *e = nullptr; return E_NOTIMPL; }
    IFACEMETHODIMP Invoke(IShellItemArray* items, IBindCtx*) override
    {
        try { return LaunchWithList(items, ExePathNextToDll() /* add " --to " + arg_ in your arg builder */); }
        catch (...) { return E_UNEXPECTED; }
    }
};

class SubEnum : public RuntimeClass<RuntimeClassFlags<ClassicCom>, IEnumExplorerCommand>
{
    std::vector<ComPtr<IExplorerCommand>> cmds_; ULONG pos_ = 0;
public:
    HRESULT RuntimeClassInitialize()
    {
        for (auto [t, a] : { std::pair{L"PNG", L"png"}, {L"WebP", L"webp"}, {L"AVIF", L"avif"} })
        {
            ComPtr<SubCmd> c;
            if (FAILED(MakeAndInitialize<SubCmd>(&c, t, a))) return E_FAIL;
            cmds_.push_back(c);
        }
        return S_OK;
    }
    IFACEMETHODIMP Next(ULONG want, IExplorerCommand** out, ULONG* got) override
    {
        ULONG i = 0;
        for (; i < want && pos_ < cmds_.size(); ++i, ++pos_) cmds_[pos_].CopyTo(&out[i]);
        if (got) *got = i;
        return i == want ? S_OK : S_FALSE;
    }
    IFACEMETHODIMP Skip(ULONG n) override { pos_ = std::min<ULONG>(pos_ + n, (ULONG)cmds_.size()); return S_OK; }
    IFACEMETHODIMP Reset() override { pos_ = 0; return S_OK; }
    IFACEMETHODIMP Clone(IEnumExplorerCommand** e) override { *e = nullptr; return E_NOTIMPL; }
};
// In the parent command:
//   GetFlags -> *flags = ECF_HASSUBCOMMANDS;
//   EnumSubCommands -> return MakeAndInitialize<SubEnum>(e);
```

## Second worked example: Rust handler for a CLI image tool
A CLI project (for example an image optimiser from [[CLI Tools Build Guide]]) wants "Optimise images" in Explorer without a C++ toolchain. The `windows` crate can implement COM interfaces. Shape of the code (API names from memory of `windows` 0.5x; **unverified** for the current crate version, check its docs and the `implement` feature):

Not run — check before use.
```rust
// Cargo.toml
// [lib] crate-type = ["cdylib"]
// [dependencies] windows = { version = "0.58", features = ["implement", "Win32_UI_Shell", "Win32_System_Com", "Win32_Foundation", "Win32_UI_WindowsAndMessaging", "Win32_System_LibraryLoader"] }
// windows-core = "0.58"
use windows::{core::*, Win32::Foundation::*, Win32::System::Com::*, Win32::UI::Shell::*};

#[implement(IExplorerCommand)]
struct OptimiseCommand;

impl IExplorerCommand_Impl for OptimiseCommand_Impl {
    fn GetTitle(&self, _: Option<&IShellItemArray>) -> Result<PWSTR> { unsafe { SHStrDupW(w!("Optimise images")) } }
    fn GetIcon(&self, _: Option<&IShellItemArray>) -> Result<PWSTR> { Err(E_NOTIMPL.into()) }
    fn GetToolTip(&self, _: Option<&IShellItemArray>) -> Result<PWSTR> { Err(E_NOTIMPL.into()) }
    fn GetCanonicalName(&self) -> Result<GUID> { Ok(GUID::zeroed()) }
    fn GetState(&self, _: Option<&IShellItemArray>, _: BOOL) -> Result<u32> { Ok(ECS_ENABLED.0 as u32) }
    fn GetFlags(&self) -> Result<u32> { Ok(ECF_DEFAULT.0 as u32) }
    fn EnumSubCommands(&self) -> Result<IEnumExplorerCommand> { Err(E_NOTIMPL.into()) }
    fn Invoke(&self, items: Option<&IShellItemArray>, _: Option<&IBindCtx>) -> Result<()> {
        let Some(items) = items else { return Ok(()) };
        let mut paths = Vec::new();
        unsafe {
            for i in 0..items.GetCount()? {
                let p = items.GetItemAt(i)?.GetDisplayName(SIGDN_FILESYSPATH)?;
                paths.push(p.to_string().unwrap_or_default());
                CoTaskMemFree(Some(p.0 as _));
            }
        }
        // Spawn the CLI next to this DLL; never do the optimisation inside Explorer.
        let _ = std::process::Command::new(exe_next_to_dll()).arg("optimise").args(&paths).spawn();
        Ok(())
    }
}
// Plus: an IClassFactory implementation and exported DllGetClassObject / DllCanUnloadNow.
// fn exe_next_to_dll() -> std::path::PathBuf { /* GetModuleFileNameW on this module */ }
```
Register it with the same sparse-package manifest as the C++ version. Rust gives memory safety inside Explorer, which is the main reason PowerToys-style teams consider it.

## Thumbnail provider skeleton (C++)
Not run — check before use.
```cpp
// Implements IInitializeWithStream + IThumbnailProvider for ".myprofile" files (a JSON with a "color" field).
class ProfileThumb : public RuntimeClass<RuntimeClassFlags<ClassicCom>, IInitializeWithStream, IThumbnailProvider>
{
    ComPtr<IStream> stream_;
public:
    IFACEMETHODIMP Initialize(IStream* s, DWORD) override { stream_ = s; return S_OK; }
    IFACEMETHODIMP GetThumbnail(UINT cx, HBITMAP* bmp, WTS_ALPHATYPE* alpha) override
    {
        COLORREF colour = RGB(0x58, 0xCC, 0x02);       // parse from stream_ (bounded read, max 64 KB) in real code
        BITMAPINFO bi{ { sizeof(BITMAPINFOHEADER), (LONG)cx, -(LONG)cx, 1, 32, BI_RGB } };
        void* bits = nullptr;
        *bmp = CreateDIBSection(nullptr, &bi, DIB_RGB_COLORS, &bits, nullptr, 0);
        if (!*bmp) return E_OUTOFMEMORY;
        auto px = static_cast<DWORD*>(bits);
        DWORD bgra = 0xFF000000 | (GetRValue(colour) << 16) | (GetGValue(colour) << 8) | GetBValue(colour);
        for (UINT i = 0; i < cx * cx; ++i) px[i] = bgra;
        *alpha = WTSAT_ARGB;
        return S_OK;
    }
};
```
Register the CLSID under `HKCR\CLSID\{clsid}\InprocServer32` and map the extension with `HKCU\Software\Classes\.myprofile\ShellEx\{e357fccd-a995-4576-b01f-234630154e96}` = `{clsid}` (the IThumbnailProvider shell-extension key, from memory). Bound every read: a malicious file must not make Explorer allocate gigabytes.

## Installer wiring
| Installer | Register | Unregister |
|---|---|---|
| Inno Setup | `[Run] Filename: "powershell.exe"; Parameters: "-NoProfile -Command Add-AppxPackage -Path '{app}\MyApp.Shell.msix' -ExternalLocation '{app}'"; Flags: runhidden` | `[UninstallRun]` with `Get-AppxPackage YourCompany.MyApp.Shell \| Remove-AppxPackage` |
| WiX v5/v6 | Custom action calling the same PowerShell, or the `PackageManager` API from a C# custom action | Matching rollback and uninstall actions |
| Velopack | `OnAfterInstallFastCallback` / `OnAfterUpdateFastCallback` hooks call `PackageManager.AddPackageByUriAsync` with `ExternalLocationUri` (from memory) | `OnBeforeUninstallFastCallback` |
| Your app's own settings toggle | Same API at runtime, per user, no admin | Same |

Per-user registration must run **as the user**, not as SYSTEM or an elevated admin token of a different account. If the installer is elevated, run the registration step un-elevated on first app launch instead.

## Debugging shell extensions
- Restart Explorer cleanly: `taskkill /f /im explorer.exe & start explorer.exe` (or Task Manager > Windows Explorer > Restart).
- With the surrogate model the DLL loads in `dllhost.exe`; attach the Visual Studio debugger to the `dllhost` whose command line contains your CLSID.
- `OutputDebugStringW` plus Sysinternals **DebugView** shows logs without a debugger.
- **Process Monitor** filtered on your DLL name shows whether Explorer even tries to load it (missing = manifest or registration problem; load then exit = crash).
- `Get-AppxPackage *MyApp*` confirms the sparse package registered; `Get-AppxPackage ... | Select InstallLocation` shows the external location.
- ShellExView (NirSoft) lists all installed shell extensions and helps find conflicts.

## Common AI mistakes on shell extensions
1. **Writing a .NET COM in-proc handler** (`[ComVisible]`, `RegAsm`) because it is the C# path of least resistance. Explorer is native; use C++ or Rust.
2. **Inventing manifest namespaces** (`desktop9`, `uap18`) for the context menu. Copy them from the Microsoft Learn page; validate with `makeappx`.
3. **Hard-coding `C:\Program Files\MyApp\MyApp.exe`.** Resolve next to the DLL.
4. **Doing work in `GetState`**, such as opening files to sniff content. Every right-click on the system pays for it.
5. **Forgetting ARM64.** Snapdragon laptops are common; ship both DLLs and register per architecture.
6. **Registering under `HKLM` from a per-user app**, then failing without admin.
7. **Self-signed certificates in production.** Sparse packages need a certificate the machine trusts.
8. **No uninstall path**, leaving a dead entry that launches nothing.
9. **Letting C++ exceptions escape COM methods**, which crashes the host.
10. **Using icon overlays for status** when the slots (around 15 system-wide, shared with OneDrive and Dropbox) are already full.

---

## Pitfalls
- **Writing the in-proc handler in .NET**: loads a runtime into Explorer and can conflict or crash it. Use C++/Rust and forward to your exe.
- **Architecture mismatch**: an x64 DLL won't load in ARM64 Explorer.
- **Publisher mismatch** between manifest and certificate → install fails.
- **Static verbs and multi-select** spawn many processes; single-instance + pipe.
- **Command-line length** limits with big selections; use a temp file list.
- **Leftovers on uninstall** (registry verbs, sparse package) annoy users and reviewers.
- **Slow `GetState`/`GetTitle`** delays every right-click on the system. Return immediately; never touch the network.
- **Elevated installers registering the sparse package for the wrong user**; register on first normal launch.
- **Unbounded reads in thumbnail/preview handlers** let a crafted file hang or exhaust Explorer.
- **Exceptions escaping COM methods**; wrap every method body.
- **Too many entries**: users uninstall apps that clutter the menu. Offer one submenu and a settings toggle.

## Checklist
- [ ] Classic verb works as a fallback on Windows 10 and in "Show more options"
- [ ] Top-level entry tested on current Windows 11 builds (x64 and ARM64)
- [ ] DLL, exe and MSIX signed with the same certificate subject as the manifest `Publisher`
- [ ] Handler forwards paths only; heavy work in the exe
- [ ] Single-instance path collection for multi-select
- [ ] Uninstall removes verbs, ProgIDs and the sparse package
- [ ] `GetState` hides the entry for unsupported types without doing I/O
- [ ] 1,000-item selection tested (temp-file list path)
- [ ] Settings toggle adds/removes Explorer integration live
- [ ] Every COM method wrapped against exceptions
- [ ] Thumbnail/preview handlers bound all reads and survive malformed files

## Quick reference
| Thing | Value |
|---|---|
| Any-file verb | `HKCU\Software\Classes\*\shell\<Verb>\command` |
| Folder verb | `HKCU\Software\Classes\Directory\shell\<Verb>` |
| Folder background | `HKCU\Software\Classes\Directory\Background\shell\<Verb>` (`%V`) |
| Shift-only verb | `Extended` empty string value |
| Send To folder | `shell:sendto` |
| Register sparse | `Add-AppxPackage -Path x.msix -ExternalLocation <installdir>` |
| Classic menu on Win 11 | "Show more options" / Shift+F10 |

## FAQ
**Why is my menu entry hidden under "Show more options"?**
Windows 11 only shows `IExplorerCommand` handlers registered through a package manifest in the top-level menu. Static registry verbs always go to the classic menu.

**Do I need admin rights?**
No for `HKCU\Software\Classes` verbs, Send To shortcuts and per-user sparse package registration. Installing into `Program Files` needs an elevated installer, but registration itself is per-user.

**Can I write the handler in C#?**
Not as an in-process Explorer extension: loading .NET into Explorer is unsupported and fragile. Write a tiny C++ or Rust DLL that forwards paths to your C# exe.

**Does a sparse package need the Microsoft Store?**
No. It is a signed, manifest-only MSIX registered by your own installer with `Add-AppxPackage -ExternalLocation`. It does need a code-signing certificate whose subject matches the manifest `Publisher`.

**Why does nothing happen when users select many files?**
Static verbs disappear above the multi-select limit (15 by default, from memory), and each file starts a process. Use a single-instance collector, or move to `IExplorerCommand`.

**Will antivirus complain?**
Unsigned shell DLLs and exes that register context menus look suspicious. Sign the DLL, exe and MSIX with one certificate.

**How do I update a shell DLL that Explorer has loaded?**
Install side-by-side into a versioned folder and switch the registration, or ask the user to restart Explorer; overwriting in place often fails.

**Do thumbnail and preview handlers need identity?**
No; they are classic COM registrations, but they run for every folder view, so keep them fast and crash-proof.
**Can I ship this through the Microsoft Store?**
Yes, as a full MSIX app: the same `windows.fileExplorerContextMenus` and `windows.comServer` extensions go in your `Package.appxmanifest`, and the Store signs the package. No sparse package is needed.

**What about Windows 10?**
`IExplorerCommand` with a package manifest works on Windows 10 too (sparse packages from version 2004), but Windows 10 has one menu, so the entry simply appears there. Keep the static-verb fallback for older builds.

**How do I add an entry to the "New" menu?**
Add `HKCU\Software\Classes\.myext\ShellNew` with a `NullFile` or `FileName` value. Windows 11 still shows "New" at the top level.

**Is Rust ready for this?**
The `windows` crate supports implementing COM interfaces, and Microsoft's own samples use it for some shell work (from memory). Expect to read the crate docs carefully; the API shape changes between versions.

---

## Unverified / changes fast
- Exact manifest element names/namespaces (from memory; check the Microsoft Learn page).
- `MultiSelectModel` default limit; thumbnail handler isolation defaults; VS Code's use of sparse packages.
- Whether the "only under Show more options" sparse-package issue still occurs on 24H2/25H2.
- `windows` crate trait names and feature flags for `IExplorerCommand` (changes between 0.5x releases).
- Thumbnail handler shell-extension GUID and registration path; `E_PENDING` behaviour of `GetState`.
- Velopack hook names for running registration code.

## Real-world references
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — registry, COM and shell interop snippets.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys, NanaZip and other Explorer-integrated apps to study.
- [[Template - .NET CLI Tool]] — the exe side that a shell verb forwards to.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — why heavy work stays out of Explorer.
- Integrate a packaged desktop app with File Explorer: https://learn.microsoft.com/windows/apps/desktop/modernize/integrate-packaged-app-with-file-explorer
- PowerToys source (PowerRename, File Locksmith shell extensions): https://github.com/microsoft/PowerToys
- Creating shortcut menu handlers (classic verbs): https://learn.microsoft.com/windows/win32/shell/context-menu-handlers

## Sources
- https://learn.microsoft.com/en-my/WINDOWS/APPS/desktop/modernize/integrate-packaged-app-with-file-explorer — IExplorerCommand, `windows.fileExplorerContextMenus`, sparse packages for unpackaged apps (checked 2026-11).
- https://blogs.windows.com/windowsdeveloper/2021/07/19/extending-the-context-menu-and-share-dialog-in-windows-11/ — Windows 11 menu model, sparse manifests.
- https://learn.microsoft.com/windows/msix/packaging-tool/support-legacy-context-menus — legacy context menus with MSIX.
- https://learn.microsoft.com/en-us/answers/questions/832880/adding-an-item-to-windows-11-context-menu — Q&A: entries only under "Show more options".
- https://github.com/microsoft/AppModelSamples/issues/25 — sparse sample issue on Windows 11.
- https://www.zabkat.com/blog/win11-explorer-menu-package.htm — practical write-up: manifest-only package, external location, signing, DLL architecture (2026-03).
- https://techcommunity.microsoft.com/t5/msix/windows-11-context-menu/m-p/3666374 — community discussion.
- https://learn.microsoft.com/windows/win32/api/shobjidl_core/nn-shobjidl_core-iexplorercommand — `IExplorerCommand` members (from memory; re-check `GetState` semantics).
- https://learn.microsoft.com/windows/win32/shell/thumbnail-providers — thumbnail provider registration (from memory).
- https://github.com/microsoft/windows-rs — Rust `windows` crate, `implement` macro.

## Related
- [[File Utilities Build Guide]] · [[Packaging and Installers]] · [[Code Signing and SmartScreen]]
- [[Native Interop - P-Invoke, C++ and Native AOT]] · [[IPC and Background Workers]] · [[Tray Startup Single Instance and Hotkeys]]
- [[Plugin and Extension Architectures]]
- [[App Types Playbook MOC]]
- [[Finder and Linux File Manager Extensions Build Guide]] — the same menus, previews and thumbnails on macOS Finder, Nautilus, Dolphin and Nemo
