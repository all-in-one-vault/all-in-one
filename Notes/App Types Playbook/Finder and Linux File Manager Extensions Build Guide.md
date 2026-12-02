---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, macos, linux, finder, nautilus, dolphin, shell-extensions]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Add right-click actions, badges, previews and thumbnails to macOS Finder and Linux file managers: Finder Sync extensions (and where macOS 15/26 hid their switch), Quick Actions and Services, Quick Look preview and thumbnail extensions, nautilus-python MenuProviders, Dolphin service menus, Nemo actions, Thunar custom actions and freedesktop thumbnailers, with complete code and install scripts."
use-when: ["porting a Windows Explorer context-menu feature to Mac or Linux", "adding a 'Send to my app' or 'Convert' right-click action in Finder, Files (Nautilus), Dolphin or Nemo", "showing sync-status badges on files in Finder", "generating previews and thumbnails for a custom file format", "packaging file-manager integrations alongside a Flatpak, deb or macOS app"]
stack: [swift, macos, python, nautilus-python, kde, freedesktop, bash]
level: intermediate
verified: 2026-12-01
---

# Finder and Linux File Manager Extensions Build Guide

> [!summary] TL;DR
> - **macOS:** for a right-click action on any file, ship a **Quick Action / Service** (simple, no daemon) or a **Finder Sync extension** (context menu, toolbar button and **badges**, but only for folders you register). For your own file type, add **Quick Look preview** and **thumbnail extensions**. For cloud sync, Apple steers you to **File Provider** instead of Finder Sync.
> - **macOS 15 Sequoia removed the Finder Sync switch** from System Settings; 15.2 brought it back under **Extensions → File Providers**, and on **macOS 26 Tahoe** it lives under **Login Items & Extensions** (developer reports). Tell users exactly where, and use `pluginkit -m -i <bundle id>` to diagnose.
> - **Linux has no single shell:** GNOME Files uses **nautilus-python** (`Nautilus.MenuProvider`, API 4.0 on Nautilus 43+), KDE Dolphin uses **service menus** (`.desktop` files in `~/.local/share/kio/servicemenus/`, must be **executable**), Cinnamon Nemo uses **`.nemo_action`** files, Xfce Thunar uses **custom actions** (`uca.xml`). Thumbnails everywhere use **freedesktop `.thumbnailer`** files.
> - Keep each extension **a thin shell** that hands paths to your main app or CLI (URL scheme, XPC, D-Bus, or a command). Heavy work inside a file manager process freezes or crashes the file manager.
> - **Flatpak and Snap apps cannot install host file-manager extensions** from inside the sandbox. Ship an optional "integration" package, or document a one-line installer.

## Use this note when
- A Windows tool already has an Explorer menu ([[Windows Shell Extensions and Context Menus Build Guide]]) and you are making the Mac or Linux version ([[Mac and Linux Versions of Desktop Tools]]).
- You own a file format (game levels, project files, design assets) and want proper icons, previews and thumbnails.
- Wrong note? The Windows side is [[Windows Shell Extensions and Context Menus Build Guide]]. Keyboard launchers (Raycast, which also exists on Mac) are in [[Raycast and PowerToys Command Palette Extensions]]. The file-processing engine itself belongs in [[File Utilities Build Guide]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| You want... | macOS | GNOME Files (Nautilus) | KDE Dolphin | Cinnamon Nemo | Xfce Thunar |
|---|---|---|---|---|---|
| Right-click action on selected files | Quick Action (Shortcuts/Automator) or Service in your app; Finder Sync for registered folders | nautilus-python `MenuProvider` (or a Nautilus **script** for zero code) | Service menu `.desktop` | `.nemo_action` | Custom action |
| Submenu with several actions | Finder Sync `NSMenu`; Services appear in a flat list | `Nautilus.Menu` submenu | `X-KDE-Submenu=` key | Separate actions (submenus via layout file, from memory) | Flat list |
| Sync badges / emblems on files | Finder Sync badges (registered folders only) or File Provider decorations | `InfoProvider.update_file_info` → `add_emblem` (emblems are limited in Nautilus 43+, **verify**) | Overlay icons via KIO plugin (C++) | Emblems via Nemo python extension | Emblems (Thunar emblem support is basic) |
| Toolbar button | Finder Sync `toolbarItemImage` | No | No | No | No |
| Preview of your file type | Quick Look preview extension | GNOME Sushi (uses mime handlers; limited) | Dolphin info panel uses thumbnails | — | — |
| Thumbnails | Quick Look thumbnail extension | `.thumbnailer` file | KIO ThumbCreator plugin (C++) or `.thumbnailer` (KF6 support, **verify**) | `.thumbnailer` | `.thumbnailer` via tumbler |
| Cloud placeholder files | **File Provider** (replicated) | No standard; FUSE | KIO slave/worker | — | — |

**Rule:** the least powerful route that works. A Nautilus script or a Dolphin service menu is a text file; a Finder Sync extension is a signed, sandboxed app extension with its own lifecycle.

---

## macOS

### Option A: Quick Action / Service in your app (simplest native route)

A Service is declared in your **app's `Info.plist`** under `NSServices`; macOS shows it in Finder's right-click **Quick Actions/Services** menu for matching file types. No extension target needed.

Not run — check before use. `Info.plist` fragment:

```xml
<key>NSServices</key>
<array>
  <dict>
    <key>NSMenuItem</key>
    <dict><key>default</key><string>Upload to Dropzone</string></dict>
    <key>NSMessage</key>
    <string>uploadFiles</string>
    <key>NSPortName</key>
    <string>Dropzone</string>
    <key>NSRequiredContext</key>
    <dict/>
    <key>NSSendFileTypes</key>
    <array>
      <string>public.item</string>
    </array>
  </dict>
</array>
```

Not run — check before use. Swift handler registered at launch:

```swift
import AppKit

final class ServiceProvider: NSObject {
    @objc func uploadFiles(_ pboard: NSPasteboard, userData: String?, error: AutoreleasingUnsafeMutablePointer<NSString?>) {
        guard let urls = pboard.readObjects(forClasses: [NSURL.self],
                                            options: [.urlReadingFileURLsOnly: true]) as? [URL],
              !urls.isEmpty else {
            error.pointee = "No files were selected." as NSString
            return
        }
        UploadQueue.shared.enqueue(urls) // your app's own engine
    }
}

@main
final class AppDelegate: NSObject, NSApplicationDelegate {
    private let provider = ServiceProvider()
    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.servicesProvider = provider
        NSUpdateDynamicServices() // refresh the services cache after install/update
    }
}
```

Users enable or reorder Services in **System Settings → Keyboard → Keyboard Shortcuts → Services** (location from memory; it moves between macOS versions). A sandboxed app receives security-scoped access to the files passed through the pasteboard.

**Shortcuts route (no code):** a Shortcut with "Receive Files from Quick Actions" and "Show in Finder" ticked appears under right-click → Quick Actions. Good for prototypes and for power users; your app can expose **App Intents** so users build their own Shortcuts with your actions.

### Option B: Finder Sync extension (menus, toolbar, badges)

Create a **Finder Sync Extension** target in Xcode (File → New → Target → macOS → Finder Sync Extension). It runs as a separate sandboxed process that Finder talks to.

Not run — check before use. Swift 6, macOS 13+:

```swift
import Cocoa
import FinderSync

final class FinderSync: FIFinderSync {
    private let syncedBadge = "synced"
    private let pendingBadge = "pending"
    private let groupDefaults = UserDefaults(suiteName: "group.example.dropzone")! // App Group shared with the app

    override init() {
        super.init()
        // Only folders listed here get menus and badges. Read them from the main app's settings.
        let paths = groupDefaults.stringArray(forKey: "watchedFolders") ?? []
        FIFinderSyncController.default().directoryURLs = Set(paths.map { URL(fileURLWithPath: $0) })

        FIFinderSyncController.default().setBadgeImage(
            NSImage(systemSymbolName: "checkmark.circle.fill", accessibilityDescription: "Synced")!,
            label: "Synced", forBadgeIdentifier: syncedBadge)
        FIFinderSyncController.default().setBadgeImage(
            NSImage(systemSymbolName: "arrow.triangle.2.circlepath", accessibilityDescription: "Pending")!,
            label: "Pending", forBadgeIdentifier: pendingBadge)
    }

    // Finder asks for badges as items become visible.
    override func requestBadgeIdentifier(for url: URL) {
        let state = groupDefaults.dictionary(forKey: "syncState")?[url.path] as? String
        FIFinderSyncController.default().setBadgeIdentifier(state == "synced" ? syncedBadge : pendingBadge, for: url)
    }

    // MARK: Menus
    override func menu(for menuKind: FIMenuKind) -> NSMenu {
        let menu = NSMenu(title: "")
        switch menuKind {
        case .contextualMenuForItems:
            menu.addItem(withTitle: "Upload to Dropzone", action: #selector(upload(_:)), keyEquivalent: "")
            menu.addItem(withTitle: "Copy Share Link", action: #selector(copyLink(_:)), keyEquivalent: "")
        case .contextualMenuForContainer:
            menu.addItem(withTitle: "Open Dropzone Folder Settings", action: #selector(openSettings(_:)), keyEquivalent: "")
        default:
            break
        }
        return menu
    }

    @objc private func upload(_ sender: AnyObject?) {
        guard let items = FIFinderSyncController.default().selectedItemURLs(), !items.isEmpty else { return }
        handOff(action: "upload", urls: items)
    }

    @objc private func copyLink(_ sender: AnyObject?) {
        guard let item = FIFinderSyncController.default().selectedItemURLs()?.first else { return }
        handOff(action: "copy-link", urls: [item])
    }

    @objc private func openSettings(_ sender: AnyObject?) {
        handOff(action: "settings", urls: [])
    }

    // MARK: Toolbar
    override var toolbarItemName: String { "Dropzone" }
    override var toolbarItemToolTip: String { "Dropzone actions" }
    override var toolbarItemImage: NSImage { NSImage(systemSymbolName: "tray.and.arrow.up", accessibilityDescription: "Dropzone")! }

    /// The extension is sandboxed and short-lived: never do the upload here.
    /// Hand the paths to the main app through a custom URL scheme (simple) or XPC (robust).
    private func handOff(action: String, urls: [URL]) {
        var comps = URLComponents()
        comps.scheme = "dropzone"
        comps.host = action
        comps.queryItems = urls.map { URLQueryItem(name: "path", value: $0.path) }
        if let url = comps.url { NSWorkspace.shared.open(url) }
    }
}
```

Facts to design around:
- **`directoryURLs` scope.** Menus and badges only appear inside registered folders. Registering `/` makes the menu appear everywhere and is used by some tools, but badges for every file cost Finder performance; prefer specific folders.
- **Sandbox.** The extension cannot read arbitrary file contents. It passes paths; the main app (with user-granted access or a security-scoped bookmark) does the work.
- **Enabling it.** macOS 15.0 had no UI; 15.2+ lists it under **System Settings → General → Login Items & Extensions → Extensions → File Providers** (wording varies), and macOS 26 under **Login Items & Extensions**. Your app should detect "not enabled" (the extension pings the app on launch via the App Group) and show a screenshot of where to click. `FIFinderSyncController.showExtensionManagementInterface()` opens the right pane on supported versions (**verify** behaviour on 15/26).
- **Diagnose:** `pluginkit -m -v -i com.example.dropzone.FinderSync` lists registration (`+` enabled, `-` disabled, `!` problem, from developer forum reports); `pluginkit -e use -i <id>` enables it from Terminal.

### Option C: Quick Look preview and thumbnail extensions (your own file type)

1. **Declare the type** in the host app's `Info.plist` under `UTExportedTypeDeclarations` (identifier like `com.example.levelpack`, conforms to `public.data`, extension `levelpack`). Without a declared UTI nothing below runs.
2. Add a **Quick Look Preview Extension** target and a **Thumbnail Extension** target; list `com.example.levelpack` under `QLSupportedContentTypes` in each extension's `Info.plist`.

Not run — check before use. Data-based preview (macOS 12+), returning HTML so no view code is needed:

```swift
import QuickLookUI
import UniformTypeIdentifiers

final class PreviewProvider: QLPreviewProvider, QLPreviewingController {
    func providePreview(for request: QLFilePreviewRequest) async throws -> QLPreviewReply {
        let pack = try LevelPack(contentsOf: request.fileURL) // your parser; must be fast and defensive
        let rows = pack.levels.prefix(50).map { "<tr><td>\(escape($0.name))</td><td>\($0.par)</td></tr>" }.joined()
        let html = """
        <html><body style="font: 13px -apple-system; padding: 16px">
        <h2>\(escape(pack.title))</h2><p>\(pack.levels.count) levels · by \(escape(pack.author))</p>
        <table>\(rows)</table></body></html>
        """
        return QLPreviewReply(dataOfContentType: .html, contentSize: CGSize(width: 600, height: 800)) { _ in
            Data(html.utf8)
        }
    }

    private func escape(_ s: String) -> String {
        s.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;")
         .replacingOccurrences(of: ">", with: "&gt;").replacingOccurrences(of: "\"", with: "&quot;")
    }
}
```

Not run — check before use. Thumbnail extension:

```swift
import QuickLookThumbnailing
import AppKit

final class ThumbnailProvider: QLThumbnailProvider {
    override func provideThumbnail(for request: QLFileThumbnailRequest,
                                   _ handler: @escaping (QLThumbnailReply?, Error?) -> Void) {
        do {
            let pack = try LevelPack(contentsOf: request.fileURL)
            guard let cover = pack.coverImage else { handler(nil, nil); return } // nil = system default icon
            let size = request.maximumSize
            handler(QLThumbnailReply(contextSize: size, currentContextDrawing: { () -> Bool in
                cover.draw(in: CGRect(origin: .zero, size: size))
                return true
            }), nil)
        } catch {
            handler(nil, error)
        }
    }
}
```

Test with `qlmanage -p file.levelpack` (preview) and `qlmanage -t -s 512 file.levelpack` (thumbnail); reset caches with `qlmanage -r` and `qlmanage -r cache`.

### Option D: File Provider (sync products)
If the goal is "Dropbox-like" placeholders, on-demand download and status decorations, use `NSFileProviderReplicatedExtension` (macOS 11+). It is a much larger project (an item database, enumerators, conflict handling) and is the route Apple supports for sync clients. Finder Sync remains supported for menus and badges in ordinary folders.

---

## Linux

### GNOME Files (Nautilus): zero-code scripts
Any executable in `~/.local/share/nautilus/scripts/` appears under right-click → **Scripts**. Nautilus passes selected paths in `NAUTILUS_SCRIPT_SELECTED_FILE_PATHS` (newline-separated) and as arguments.

Not run — check before use.

```bash
#!/usr/bin/env bash
# ~/.local/share/nautilus/scripts/Upload to Dropzone   (chmod +x)
set -euo pipefail
mapfile -t files < <(printf '%s' "${NAUTILUS_SCRIPT_SELECTED_FILE_PATHS:-}" | sed '/^$/d')
[ "${#files[@]}" -eq 0 ] && files=("$@")
exec dropzone upload -- "${files[@]}"   # your CLI does the work
```

### GNOME Files: nautilus-python extension (real menu items)
Requires the `nautilus-python` package (`python3-nautilus` on Debian/Ubuntu, `nautilus-python` on Fedora/Arch). Extensions live in `~/.local/share/nautilus-python/extensions/` (user) or `/usr/share/nautilus-python/extensions/` (system). Nautilus 43+ uses **API 4.0** (GTK 4): `get_file_items(self, files)` lost its `window` argument compared with API 3.0.

Not run — check before use.

```python
# ~/.local/share/nautilus-python/extensions/dropzone_menu.py
import shutil
import subprocess
from urllib.parse import unquote, urlparse

import gi
gi.require_version("Nautilus", "4.0")
from gi.repository import GObject, Nautilus  # noqa: E402

CLI = shutil.which("dropzone")
SUPPORTED_MIME_PREFIXES = ("image/", "video/", "application/pdf")


def _local_path(file_info: Nautilus.FileInfo) -> str | None:
    uri = file_info.get_uri()
    if not uri.startswith("file://"):
        return None  # skip remote (sftp://, smb://) locations
    return unquote(urlparse(uri).path)


class DropzoneMenuProvider(GObject.GObject, Nautilus.MenuProvider):
    def get_file_items(self, files: list[Nautilus.FileInfo]) -> list[Nautilus.MenuItem]:
        if CLI is None or not files:
            return []
        paths = [p for f in files if not f.is_directory() and (p := _local_path(f))]
        if len(paths) != len(files):
            return []  # mixed or unsupported selection: show nothing rather than a broken item
        if not all(f.get_mime_type().startswith(SUPPORTED_MIME_PREFIXES) for f in files):
            return []

        top = Nautilus.MenuItem(name="Dropzone::Top", label="Dropzone")
        sub = Nautilus.Menu()
        top.set_submenu(sub)

        upload = Nautilus.MenuItem(name="Dropzone::Upload", label=f"Upload {len(paths)} file(s)")
        upload.connect("activate", self._run, ["upload", "--", *paths])
        sub.append_item(upload)

        link = Nautilus.MenuItem(name="Dropzone::Link", label="Upload and copy link")
        link.connect("activate", self._run, ["upload", "--copy-link", "--", *paths])
        sub.append_item(link)
        return [top]

    def get_background_items(self, folder: Nautilus.FileInfo) -> list[Nautilus.MenuItem]:
        item = Nautilus.MenuItem(name="Dropzone::Watch", label="Watch this folder with Dropzone")
        path = _local_path(folder)
        if path and CLI:
            item.connect("activate", self._run, ["watch", "--", path])
            return [item]
        return []

    @staticmethod
    def _run(_menu_item: Nautilus.MenuItem, args: list[str]) -> None:
        # Never block Nautilus: start the CLI detached and return immediately.
        subprocess.Popen([CLI, *args], start_new_session=True,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
```

Reload with `nautilus -q` (quits Nautilus; it restarts on next open). Errors appear in `journalctl --user -f` or when running `nautilus` from a terminal.

### KDE Dolphin: service menus

A `.desktop` file in `~/.local/share/kio/servicemenus/` (user) or `/usr/share/kio/servicemenus/` (system). Since KDE Frameworks 5.85 a user service menu must be **executable** (`chmod +x`) or Dolphin ignores it (from KDE docs, from memory).

Not run — check before use.

```ini
# ~/.local/share/kio/servicemenus/dropzone.desktop
[Desktop Entry]
Type=Service
MimeType=image/*;video/*;application/pdf;
Actions=upload;uploadLink;
X-KDE-Submenu=Dropzone
X-KDE-Priority=TopLevel
X-KDE-ServiceTypes=KonqPopupMenu/Plugin

[Desktop Action upload]
Name=Upload
Icon=cloud-upload
Exec=dropzone upload -- %F

[Desktop Action uploadLink]
Name=Upload and copy link
Icon=edit-link
Exec=dropzone upload --copy-link -- %F
```

`%F` = list of local files, `%U` = list of URLs, `%f` = one file (the command runs once per file). KDE 6 also accepts `ServiceTypes=KonqPopupMenu/Plugin` (**verify** which key your target Plasma version reads; including both is harmless). `X-KDE-RequiredNumberOfUrls=1` limits an action to single selections; `X-KDE-Protocols=file` keeps it off remote locations.

### Cinnamon Nemo: actions

Not run — check before use.

```ini
# ~/.local/share/nemo/actions/dropzone-upload.nemo_action
[Nemo Action]
Name=Upload to Dropzone
Comment=Upload %N selected file(s)
Exec=dropzone upload -- %F
Icon-Name=cloud-upload
Selection=notnone
Extensions=any;
Mimetypes=image/*;video/*;application/pdf;
Quote=double
Dependencies=dropzone;
```

### Xfce Thunar: custom actions
Users add them in **Edit → Configure custom actions**; they are stored in `~/.config/Thunar/uca.xml`. An installer can append an `<action>` block (unique id, `<command>dropzone upload -- %F</command>`, `<patterns>*</patterns>`, `<image-files/>`, `<video-files/>`). Back up `uca.xml` before editing and only do it with consent.

### Thumbnails on Linux (freedesktop thumbnailer spec)

Not run — check before use. `/usr/share/thumbnailers/levelpack.thumbnailer` (system) or `~/.local/share/thumbnailers/` (user; support varies by file manager, **verify**):

```ini
[Thumbnailer Entry]
TryExec=levelpack-thumb
Exec=levelpack-thumb --size %s --input %i --output %o
MimeType=application/x-levelpack;
```

`%i` input path, `%o` output PNG path, `%s` requested size. Also install a **shared-mime-info** definition so the type exists:

```xml
<!-- /usr/share/mime/packages/levelpack.xml, then run: update-mime-database /usr/share/mime -->
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="application/x-levelpack">
    <comment>Level pack</comment>
    <glob pattern="*.levelpack"/>
    <magic priority="60"><match type="string" offset="0" value="LVLPACK1"/></magic>
  </mime-type>
</mime-info>
```

GNOME runs thumbnailers inside a **bubblewrap sandbox** with limited file access (from memory): the thumbnailer binary must not need network, home-directory config or other files beside the input.

---

## Install and packaging

| Package format | What to do |
|---|---|
| macOS `.app` (Developer ID or App Store) | Extensions ship **inside** the app bundle (`Contents/PlugIns/`). Sign each extension with the same team, enable App Sandbox, notarise. Extensions register when the app is first launched from `/Applications`. |
| `.deb` / `.rpm` | Install system-wide files: `/usr/share/nautilus-python/extensions/`, `/usr/share/kio/servicemenus/` (mode 755), `/usr/share/nemo/actions/`, `/usr/share/thumbnailers/`, `/usr/share/mime/packages/` + `update-mime-database` in the post-install script. Declare `Recommends: python3-nautilus`. |
| Flatpak | The app cannot write into the host's file-manager folders. Offer a separate "integration" deb/rpm, or a documented user-level script that installs the shims and calls `flatpak run com.example.Dropzone` |
| Snap | Same limitation; use `snap run` in the `Exec=` lines of host-installed shims |
| AppImage | Offer "Install file manager integration" in the app's settings that writes **user-level** files and can remove them again |

Not run — check before use. User-level installer that detects the desktop and installs only what fits:

```bash
#!/usr/bin/env bash
# install-integration.sh — installs Dropzone file-manager integration for the current user
set -euo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)/integration"
installed=()

if command -v nautilus >/dev/null; then
  if python3 -c 'import gi; gi.require_version("Nautilus","4.0")' 2>/dev/null; then
    install -Dm644 "$SRC/dropzone_menu.py" "$HOME/.local/share/nautilus-python/extensions/dropzone_menu.py"
    installed+=("Files (Nautilus) extension — restart Files with: nautilus -q")
  else
    install -Dm755 "$SRC/upload-script.sh" "$HOME/.local/share/nautilus/scripts/Upload to Dropzone"
    installed+=("Files (Nautilus) script — install nautilus-python for full menus")
  fi
fi
if command -v dolphin >/dev/null; then
  install -Dm755 "$SRC/dropzone.desktop" "$HOME/.local/share/kio/servicemenus/dropzone.desktop"
  installed+=("Dolphin service menu")
fi
if command -v nemo >/dev/null; then
  install -Dm644 "$SRC/dropzone-upload.nemo_action" "$HOME/.local/share/nemo/actions/dropzone-upload.nemo_action"
  installed+=("Nemo action")
fi

if [ "${#installed[@]}" -eq 0 ]; then
  echo "No supported file manager found (Files, Dolphin, Nemo)."; exit 1
fi
printf 'Installed:\n'; printf '  - %s\n' "${installed[@]}"
echo "Remove later with: $0 --uninstall (removes only these files)"
```

Ship the matching `--uninstall` path that deletes **only** the files it created.

---

## Worked example: "Copy share link" for a web/SaaS file-sharing product on Mac and Linux

Goal: a SaaS that hosts files wants the same right-click action the Windows client has: **Upload and copy link**.

1. **Engine:** a CLI `dropzone` (Rust or Go, single static binary per OS) that reads a token from the OS keychain (macOS Keychain, Secret Service on Linux), uploads with resumable chunks, prints the link, and copies it to the clipboard. All four shells call it. Pattern from [[CLI Tools Build Guide]].
2. **macOS:** a **Service** (`Upload to Dropzone` and `Upload and copy link`) in the menu-bar app for any file; a **Finder Sync** extension only for the optional "Dropzone folder" with sync badges. The Service avoids the Sequoia/Tahoe enablement confusion for the main action.
3. **Linux:** nautilus-python extension, Dolphin service menu, Nemo action, all calling `dropzone upload --copy-link -- %F`. Clipboard on Wayland needs `wl-copy` (from `wl-clipboard`); X11 uses `xclip`. The CLI picks based on `WAYLAND_DISPLAY`.
4. **Feedback:** the CLI sends a desktop notification (`notify-send` on Linux, `UNUserNotificationCenter` from the Mac app) with the link and a "Copied" message, because a file manager menu has no progress UI.
5. **Privacy:** the menu only appears for local files (not network shares), and the first use shows a one-time confirmation naming the destination account.
6. **Tests:** Ubuntu LTS (GNOME), Fedora KDE, Linux Mint Cinnamon, macOS 15 and 26; check menus with 1, 50 and 500 selected files (the 500 case needs the CLI to accept a file list on stdin to avoid argument-length limits).

## Second worked example: previews and thumbnails for an indie game's level files

Goal: an indie puzzle game ships a level editor that saves `.levelpack` files. Players share them on forums and Discord, and want to see the cover and level list without opening the game.

1. **Format first:** put a small fixed header (`LVLPACK1`), then a JSON manifest (title, author, level names), then a 512×512 PNG cover, then level data. Previews only read the header, manifest and cover: fast and safe. Cap sizes (manifest ≤ 64 KB, cover ≤ 2 MB) and reject anything else.
2. **Shared parser:** a tiny C library or Rust crate used by the game, the macOS extensions (via a Swift wrapper) and the Linux thumbnailer. Fuzz it ([[Fuzzing the Vault Parser]] shows the approach) because previews run automatically on files from the internet.
3. **macOS:** exported UTI in the game's `.app`, Quick Look preview (HTML list above), thumbnail extension (cover image). Distribute the game outside the App Store with Developer ID signing and notarisation, or inside it; extensions work in both.
4. **Linux:** `levelpack-thumb` binary (reads header + cover, writes PNG at `%s` size), `.thumbnailer` file, shared-mime-info XML with the magic bytes. Steam's Linux runtime does not install host files, so the game offers "Install file previews" in its settings (writes user-level files), with a remove button.
5. **Windows:** the same parser behind a thumbnail provider ([[Windows Shell Extensions and Context Menus Build Guide]] has the thumbnail-provider section).
6. **Result:** a shared `.levelpack` shows its cover art in Finder, Files, Dolphin and Explorer, and spacebar in Finder shows the level list.

---

## Feature ideas for this type
1. **Copy path in formats** (POSIX, quoted, `file://` URL, Markdown link, relative to repo root).
2. **Convert image/video** via ffmpeg or libvips presets (WebP, HEIC to JPEG, GIF to MP4).
3. **Open in terminal / editor here** for file managers that lack it.
4. **Compute checksums** (SHA-256) and verify against a `.sha256` file.
5. **Send to phone** through your companion app ([[Mobile Companion Apps Build Guide]]).
6. **Git status badges** in Finder for registered repos.
7. **Strip metadata** (EXIF location) before sharing.
8. **Thumbnails and previews** for your app's documents.
9. **"Compress for Discord"** — re-encode a video under the upload limit (check the current Discord limit before hard-coding it).
10. **Batch rename** that opens your GUI with the selection preloaded ([[File Utilities Build Guide]]).

## What great looks like (acceptance bar)
- [ ] The action appears only for selections it can handle, and never for remote locations it cannot handle.
- [ ] The file manager never freezes: work happens in a separate process; the menu returns in under 50 ms.
- [ ] Clear feedback (notification or app window) for success, failure and progress.
- [ ] One-click install **and** uninstall of the integration; nothing left behind.
- [ ] On macOS, the app detects a disabled extension and shows the exact Settings path for the user's macOS version.
- [ ] Previews and thumbnails parse defensively, with size caps, and fall back to the default icon on any error.
- [ ] Paths with spaces, quotes, newlines and non-ASCII characters work (tested).

## Common AI mistakes on file-manager extensions

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Doing the upload/conversion inside the Finder Sync extension or the Python extension | Blocks or crashes the file manager; sandbox blocks file reads on Mac | Hand off to your app/CLI and return |
| Nautilus API 3.0 signatures (`get_file_items(self, window, files)`) on Nautilus 43+ | Extension silently fails to load | `gi.require_version("Nautilus", "4.0")` and the two-argument signature |
| Non-executable Dolphin service menu in the user folder | Dolphin ignores it | `chmod +x` |
| Telling macOS 15/26 users to look in "Extensions → Finder" | That pane no longer exists in that form | Login Items & Extensions / File Providers; give screenshots per version |
| `Exec=dropzone upload %f` when several files are selected | Runs once per file, many windows | `%F` and a CLI that takes many paths |
| Building the command line with string concatenation in Python | Breaks on spaces, allows injection through file names | `subprocess.Popen([cli, *args])` list form |
| Installing into `/usr/share` from a user-level script with sudo | Surprising and hard to uninstall | User-level paths by default; system paths only in distro packages |
| Thumbnailer that reads config from `$HOME` or the network | GNOME's sandbox blocks it; it fails silently | Self-contained binary that reads only `%i` |
| Assuming a Flatpak app can drop in a Nautilus extension | Sandbox cannot write host paths | Separate integration package or user script |

## Pitfalls
- **Finder caches.** Menus or badges do not update after an update. Fix: `killall Finder` in development; bump the extension version; re-register with `pluginkit -a <path to .appex>` if needed.
- **Duplicate extensions.** An old copy of the app in `~/Downloads` registers a second Finder Sync extension. Fix: tell users to delete old copies; `pluginkit -m -v` shows paths.
- **Argument length.** Selecting thousands of files overflows `ARG_MAX`. Fix: CLI accepts `--from-stdin` or a temp file list.
- **Desktop differences.** Ubuntu's GNOME, Pop!_OS COSMIC (its own file manager, extension story still young, **unverified**), and Fedora vanilla GNOME behave differently. Fix: test on each target distro.
- **Thumbnail caches** (`~/.cache/thumbnails/`) keep failures in `fail/`. Fix: during development clear that folder.

## Checklist
- [ ] Engine is a CLI/app; extensions only pass paths.
- [ ] macOS: extensions signed, sandboxed, notarised; disabled-state detection and help.
- [ ] Linux: Nautilus (API 4.0), Dolphin, Nemo covered or consciously skipped; Thunar documented.
- [ ] MIME/UTI types declared for your formats.
- [ ] Install and uninstall scripts tested; distro packages run `update-mime-database`.
- [ ] Odd file names tested (spaces, quotes, emoji, newline).
- [ ] Remote locations excluded or handled.

## Quick reference

| Item | Path / command |
|---|---|
| Nautilus scripts | `~/.local/share/nautilus/scripts/` |
| nautilus-python extensions | `~/.local/share/nautilus-python/extensions/` |
| Restart Nautilus | `nautilus -q` |
| Dolphin service menus | `~/.local/share/kio/servicemenus/` (executable) |
| Nemo actions | `~/.local/share/nemo/actions/*.nemo_action` |
| Thunar actions | `~/.config/Thunar/uca.xml` |
| Thumbnailers | `/usr/share/thumbnailers/*.thumbnailer` |
| MIME database | `/usr/share/mime/packages/*.xml` + `update-mime-database /usr/share/mime` |
| macOS extension status | `pluginkit -m -v -i <bundle id>` |
| Enable from Terminal | `pluginkit -e use -i <bundle id>` |
| Quick Look test | `qlmanage -p FILE`, `qlmanage -t -s 512 FILE`, `qlmanage -r cache` |
| Refresh Services | `NSUpdateDynamicServices()` or log out/in |

## FAQ
**Is Finder Sync deprecated?** No — Apple DTS stated on the developer forums that it is supported on macOS 15; the settings UI moved. For sync products Apple recommends File Provider.

**Can a Mac App Store app add Finder menus?** Yes, through a sandboxed Finder Sync extension or Services.

**Can I add an item to the top level of the Finder context menu for every file without Finder Sync?** Services and Quick Actions appear in their own submenu (or at the bottom when few are enabled). Top-level placement everywhere needs Finder Sync with broad `directoryURLs`.

**Which Linux file manager should I support first?** GNOME Files (most common default), then Dolphin (KDE), then Nemo (Linux Mint). Thunar users are comfortable adding a custom action from your docs.

**Does Electron/Tauri help here?** No. They build the main app; file-manager integration is native per platform. Tauri apps can bundle the Linux files in their deb/rpm.

**Do I need root to install Linux integrations?** No; user-level paths work for all the managers above.

## Unverified / changes fast
- Exact System Settings location for Finder Sync on macOS 15.x and 26.x (from developer forum reports, 2024–2026), and `showExtensionManagementInterface()` behaviour.
- `pluginkit` status symbols meaning.
- KDE service-menu key (`X-KDE-ServiceTypes` vs `ServiceTypes`) on Plasma 6, and the executable-bit rule's exact version.
- Nautilus emblem support in API 4.0; GNOME thumbnailer sandbox details; user-level thumbnailer path support.
- Nemo submenu layout support; COSMIC file manager extension support.

## Real-world references
- Apple sample code "Finder Sync" and Quick Look extension templates in Xcode; open-source Finder Sync users such as Nextcloud and ownCloud desktop clients (GPL — study, do not copy into closed code).
- GNOME nautilus-python repository examples (`examples/` folder); KDE "Creating Dolphin service menus" developer page; Linux Mint Nemo `sample.nemo_action`.
- More repos: [[Reference Repos - Windows Desktop Apps]] and [[Reference Repos - Developer Tools, Editors and AI Apps]].

## Sources
- Apple Developer Forums thread 756711 "FinderSync extensions gone in macOS settings" (2024–2025): removal in 15.0, DTS statement, File Providers subsection in 15.1/15.2 — https://developer.apple.com/forums/thread/756711 (checked 2026-12-01 via search summary).
- Apple Developer Forums thread 806607 "macOS 26.1 Tahoe on ARM: FinderSync extension does not work": Login Items & Extensions location, pluginkit diagnostics — https://developer.apple.com/forums/thread/806607 (2026-12, via search).
- Michael Tsai, "Finder Sync Extensions Removed From System Settings in Sequoia" (2024-10-03) — https://mjtsai.com/blog/2024/10/03/finder-sync-extensions-removed-from-system-settings-in-sequoia (via search).
- freedesktop.org Thumbnail Managing Standard and shared-mime-info spec (from memory; not re-fetched).
- KDE developer docs on service menus; GNOME nautilus-python docs (from memory; not re-fetched this session).

## Related
- [[App Types Playbook MOC]] · [[Windows Shell Extensions and Context Menus Build Guide]] · [[Mac and Linux Versions of Desktop Tools]]
- [[File Utilities Build Guide]] · [[CLI Tools Build Guide]] · [[Raycast and PowerToys Command Palette Extensions]]
- [[macOS and Linux Packaging Basics]] · [[Cross-Platform Desktop Frameworks Compared]] · [[Plugin and Extension Architectures]]
