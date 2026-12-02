---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, packaging, macos, linux]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "The minimum a Windows-first developer needs to ship the same app on macOS (Developer ID signing, hardened runtime, notarytool, stapling, DMG/pkg, Gatekeeper fixes) and Linux (AppImage, Flatpak/Flathub, Snap, deb/rpm, .desktop files, Wayland caveats), plus what Tauri, Electron, Avalonia and Velopack produce per OS."
use-when: ["shipping a Tauri, Electron, Avalonia or Velopack app to macOS or Linux", "signing and notarizing a Mac build in CI", "choosing between AppImage, Flatpak, Snap and deb/rpm", "fixing 'app is damaged' or 'cannot be opened' Gatekeeper errors", "checking whether tray icons, global hotkeys or overlays will work on Wayland"]
stack: [macos, linux, notarization, dmg, appimage, flatpak, snap, tauri, electron, avalonia, velopack]
level: intermediate
verified: 2026-11-27
---

# macOS and Linux Packaging Basics

The Windows path is in [[Packaging and Installers]] and [[Code Signing and SmartScreen]]. This note is the brief, practical equivalent for macOS and Linux, for a developer whose main market is Windows but whose stack (Tauri, Electron, Avalonia, Velopack) can build for all three. Picking the stack itself is in [[Cross-Platform Desktop Frameworks Compared]].

> [!summary] TL;DR
> - **macOS outside the App Store = Developer ID + hardened runtime + notarization + stapling.** Without notarization, Gatekeeper blocks the app for most users. Join the Apple Developer Program (US$99/yr — **verify**), create **Developer ID Application** (apps/DMG) and **Developer ID Installer** (`.pkg`) certificates, sign with `codesign --options runtime --timestamp`, submit with `xcrun notarytool submit --wait`, then `xcrun stapler staple`.
> - Ship macOS as a **DMG** (drag-to-Applications) or a **.pkg**; build **universal** (arm64 + x86_64) or two separate builds. Velopack signs and notarizes with `--signAppIdentity`, `--signInstallIdentity`, `--notaryProfile`.
> - **Linux:** **Flatpak on Flathub** for desktop users (sandboxed, auto-updated by the software centre), **AppImage** for a single download-and-run file, **.deb/.rpm** only if you'll maintain a repo; Snap mainly for Ubuntu. Always ship a `.desktop` file and hicolor icons.
> - **Wayland breaks Windows-style tricks:** no global hotkeys via grabbing, no reading other windows, overlays and tray icons depend on the desktop (StatusNotifierItem). Gaming utilities that change display settings are largely Windows-only.
> - Build on the oldest glibc you support (or in a container) and test on Ubuntu LTS + Fedora; build Mac releases on `macos-latest` runners because notarization and `codesign` need macOS.

## Use this note when
- You are adding a Mac or Linux build to an app that already ships on Windows.
- A Mac user reports "can't be opened because Apple cannot check it for malicious software" or "is damaged".
- You must choose a Linux format, or a Linux user says the tray icon or hotkey does nothing.
- **Read instead:** Windows installers → [[Packaging and Installers]]; Windows signing → [[Code Signing and SmartScreen]]; updaters (Sparkle, AppImageUpdate, Tauri, electron-updater) → [[Auto-Update Options]]; iOS/Android stores → [[Shipping to the App Stores]]; framework choice → [[Cross-Platform Desktop Frameworks Compared]].

## What each stack produces

| Stack | macOS output | Linux output | Updater | Notes |
|---|---|---|---|---|
| **Tauri 2** (2.12.7, 18 Nov 2026) | `.app`, `.dmg`; updater `.app.tar.gz` | `.AppImage`, `.deb`, `.rpm`; Flatpak/Snap via separate manifests | Tauri updater (AppImage on Linux, `.app.tar.gz` on Mac) | Uses WKWebView on Mac, WebKitGTK on Linux — test rendering differences |
| **Electron** (45.5.0, 24 Nov 2026) | `.app`, `.dmg`, `.zip`, `.pkg`, MAS | `.AppImage`, `.deb`, `.rpm`, Snap, Flatpak | electron-updater (DMG/zip, AppImage) or Squirrel.Mac | electron-builder notarizes when `notarize` options and Apple credentials are set (**unverified** option name for current version) |
| **Avalonia 12** (.NET 10) | `dotnet publish -r osx-arm64` → you assemble the `.app` bundle (or use Velopack / a community packager) | `dotnet publish -r linux-x64` → folder; wrap as AppImage/Flatpak/deb | Velopack | Avalonia 12 added an AT-SPI2 Linux accessibility backend; Wayland support is in limited private preview (Apr 2026), so it runs via XWayland on most systems |
| **Velopack** (1.2.161 / 1.3 pre) | Signed + notarized `.pkg` installer and update packages | `.AppImage` and update packages | Built in | Mac flags below; `--azureTrustedSignFile` runs on Linux/macOS from 1.3 (Windows signing from any OS) |
| **.NET MAUI** (10 / 11) | Mac Catalyst `.app` / `.pkg` | **No Linux** | Store / own | MAUI 11 shipped 10 Nov 2026 |
| **Qt 6** (6.12 LTS, 6.12.1 on 24 Nov 2026) | `macdeployqt` → `.app`/`.dmg` | `linuxdeploy`/`linuxdeployqt` → AppImage; Flatpak KDE runtime | Own / Sparkle | LGPL/commercial licensing matters |
| **Flutter** (3.50 per release notes, 2026-11) | `flutter build macos` → `.app` | `flutter build linux` → bundle; package yourself | Own | Desktop support is stable; packaging is DIY |

## macOS

### Accounts and certificates

| Item | Purpose | Notes |
|---|---|---|
| Apple Developer Program | Needed for Developer ID certificates and notarization | US$99/year (**verify** current price and any fee waivers) |
| **Developer ID Application** certificate | Sign `.app` bundles, frameworks, dylibs, DMGs | Created in Xcode or the developer portal; export as `.p12` for CI |
| **Developer ID Installer** certificate | Sign `.pkg` installers (`productsign` / `productbuild --sign`) | Separate certificate |
| App-specific password **or** App Store Connect API key | Authenticate `notarytool` | API key (`.p8` + key ID + issuer ID) is better for CI |
| Team ID | Appears in signing identities | `"Developer ID Application: Your Name (TEAMID1234)"` |

Mac App Store distribution uses different certificates (Apple Distribution, sandbox entitlements mandatory) — out of scope here.

### Signing, notarizing, stapling (manual flow)
Not run — check before use.
```bash
# 0. One-time: store notary credentials in the keychain (API key route)
xcrun notarytool store-credentials "myutility-notary" \
  --key AuthKey_ABC123XYZ.p8 --key-id ABC123XYZ --issuer 00000000-0000-0000-0000-000000000000

# 1. Sign inner code first (dylibs, frameworks, helpers), then the app, with hardened runtime + timestamp
codesign --force --timestamp --options runtime \
  --entitlements entitlements.plist \
  --sign "Developer ID Application: Your Name (TEAMID1234)" \
  "My Utility.app"

# 2. Verify the signature
codesign --verify --deep --strict --verbose=2 "My Utility.app"

# 3. Package: zip for notarization (or build the DMG first and notarize the DMG)
ditto -c -k --keepParent "My Utility.app" MyUtility.zip

# 4. Notarize and wait (typically minutes)
xcrun notarytool submit MyUtility.zip --keychain-profile "myutility-notary" --wait

# 5. Staple the ticket so Gatekeeper works offline
xcrun stapler staple "My Utility.app"

# 6. Check what Gatekeeper will say
spctl -a -vv "My Utility.app"          # expect: accepted, source=Notarized Developer ID
```
- If notarization fails: `xcrun notarytool log <submission-id> --keychain-profile "myutility-notary"` shows each problem file.
- `--deep` for **signing** is discouraged; sign nested code inside-out. `--deep` for **verify** is fine.
- Staple the **outermost** thing you distribute (DMG or pkg) as well as, or instead of, the app.

### Entitlements (hardened runtime)
Not run — check before use.
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <!-- Needed by .NET and JS engines that JIT; remove what you don't need -->
  <key>com.apple.security.cs.allow-jit</key><true/>
  <!-- Only if a runtime needs writable+executable memory without MAP_JIT (some .NET/Electron setups) -->
  <key>com.apple.security.cs.allow-unsigned-executable-memory</key><true/>
  <!-- Only if you load unsigned plugins/dylibs (avoid) -->
  <!-- <key>com.apple.security.cs.disable-library-validation</key><true/> -->
</dict>
</plist>
```
Which entitlements .NET 10, Electron 45 and Tauri need changes between versions — start from the framework's documented defaults (Velopack ships a default entitlements file when `--signEntitlements` is omitted) and add only what crashes without it (**unverified** exact minimum per framework).

### DMG and pkg
Not run — check before use.
```bash
# DMG with drag-to-Applications (create-dmg: brew install create-dmg)
create-dmg --volname "My Utility" --app-drop-link 450 150 --window-size 600 300 \
  MyUtility-1.2.0.dmg "dist/My Utility.app"
codesign --timestamp --sign "Developer ID Application: Your Name (TEAMID1234)" MyUtility-1.2.0.dmg
xcrun notarytool submit MyUtility-1.2.0.dmg --keychain-profile "myutility-notary" --wait
xcrun stapler staple MyUtility-1.2.0.dmg

# Plain DMG without create-dmg
hdiutil create -volname "My Utility" -srcfolder "dist/My Utility.app" -ov -format UDZO MyUtility-1.2.0.dmg

# .pkg installer (installs into /Applications)
productbuild --component "dist/My Utility.app" /Applications \
  --sign "Developer ID Installer: Your Name (TEAMID1234)" MyUtility-1.2.0.pkg
```

| Format | Best for | Watch out |
|---|---|---|
| DMG | Normal consumer apps | Users run the app from the DMG without copying — detect and offer "Move to Applications" |
| pkg | Apps that install helpers, launch agents, or need a guided install | Needs the Installer certificate; feels heavier |
| zip | Updater payloads, simple downloads | Must still be notarized |

### Universal binaries
- Apple Silicon is the default Mac in 2026; Intel Macs are a shrinking minority. Build **arm64 + x86_64**.
- Native/Rust: `lipo -create -output out/app arm64/app x86_64/app`. Tauri: `tauri build --target universal-apple-darwin`. Electron: electron-builder `arch: universal`.
- .NET: publish `osx-arm64` and `osx-x64` separately; merge native host binaries with `lipo` or ship two downloads (**unverified** best practice for .NET 10 single-file).

### Velopack on macOS
| Flag | Purpose |
|---|---|
| `--signAppIdentity "<identity>"` | Developer ID Application certificate name, without the team name |
| `--signInstallIdentity "<identity>"` | Developer ID Installer certificate name, without the team name |
| `--notaryProfile "<profile>"` | Profile created with `xcrun notarytool store-credentials` |
| `--keychain <path>` | Non-default keychain containing the certificates and notary profile (CI) |
| `--signEntitlements <path>` | Custom hardened-runtime entitlements file (default used if omitted) |
| `--signDisableDeep` | Skip deep signing so you can pre-sign binaries yourself |

Not run — check before use.
```bash
dotnet publish src/MyUtility.App -c Release -r osx-arm64 --self-contained -o publish-osx
vpk pack -u YourCompany.MyUtility -v 1.2.0 -p publish-osx -e MyUtility \
  --signAppIdentity "Developer ID Application: Your Name" \
  --signInstallIdentity "Developer ID Installer: Your Name" \
  --notaryProfile "myutility-notary"
```
(The exact `vpk` verb/OS-selection syntax when packing for macOS from a Mac is **unverified** — run `vpk -h` on the runner.)

### Mac behaviour differences to plan for
- **Menu bar app** instead of tray: `LSUIElement` = true in `Info.plist` hides the Dock icon.
- **Login items:** `SMAppService` (macOS 13+) instead of a Run key.
- **Global hotkeys** need Accessibility or Input Monitoring permission prompts; screen capture needs Screen Recording permission.
- **Data paths:** `~/Library/Application Support/<bundle id>/`, caches in `~/Library/Caches/`, logs in `~/Library/Logs/`.
- **Keychain** replaces DPAPI for secrets (see [[Local Data Storage and Encryption]]).
- Display colour tweaks through GPU vendor APIs, as display tools use on Windows, do not exist publicly on macOS (see [[Display Colour and Vibrance APIs]]).

## Linux

### Format decision

| Format | What it is | Updates | Best for | Watch out |
|---|---|---|---|---|
| **Flatpak** (Flathub) | Sandboxed app with a shared runtime (GNOME/KDE/Freedesktop) | Software centre / `flatpak update` | **Default for desktop apps** reaching many distros | Sandbox needs portals for files, tray, screenshots; Flathub review |
| **AppImage** | One executable file bundling the app | AppImageUpdate (zsync) or app's own updater (Velopack, Tauri, electron-updater) | "Download and run", USB, no root | Needs FUSE on the host (FUSE 2 missing on some new distros — `--appimage-extract-and-run` fallback); no menu entry unless integrated |
| **Snap** (Snap Store) | Canonical's sandboxed format | Automatic | Ubuntu-heavy audiences | Slower start-up; store account; confinement rules |
| **.deb / .rpm** | Native packages | apt/dnf repository you host | Developers, servers, enterprise | You maintain repos and per-distro deps |
| **tar.gz** | Plain folder | Manual | Power users | No integration |

Recommendation: **Flathub + AppImage**. Add `.deb` only if users ask.

### Flathub submission basics
1. Write a manifest (`com.yourcompany.MyUtility.yml`) using an app ID in reverse-DNS form you control (domain or a verified code-hosting namespace such as `io.github.yourname.MyUtility`).
2. Pick a runtime (`org.freedesktop.Platform`, `org.gnome.Platform` or `org.kde.Platform`) and an SDK extension (e.g. .NET, Rust, Node) — runtime versions change yearly (**unverified** current numbers).
3. Declare minimal `finish-args` (e.g. `--share=network`, `--socket=wayland`, `--socket=fallback-x11`, `--device=dri`). Broad permissions like `--filesystem=home` draw review questions.
4. Provide a **MetaInfo/AppStream** file (`com.yourcompany.MyUtility.metainfo.xml`) with description, screenshots, releases and content rating, plus a `.desktop` file and icons named after the app ID.
5. Build locally: `flatpak-builder --user --install --force-clean build-dir com.yourcompany.MyUtility.yml`, run with `flatpak run com.yourcompany.MyUtility`, and lint with `flatpak run --command=flatpak-builder-lint org.flatpak.Builder manifest com.yourcompany.MyUtility.yml` (**unverified** exact lint invocation).
6. Open a PR against `flathub/flathub` (new-pr branch) per the Flathub submission docs; once accepted you get a repo under the Flathub org and updates are PRs to it.

Minimal Flatpak manifest (shape only). Not run — check before use.
```yaml
app-id: com.yourcompany.MyUtility
runtime: org.freedesktop.Platform
runtime-version: 'XX.08'          # placeholder: use the current runtime branch
sdk: org.freedesktop.Sdk
command: myutility
finish-args:
  - --share=ipc
  - --socket=wayland
  - --socket=fallback-x11
  - --device=dri
  - --share=network
modules:
  - name: myutility
    buildsystem: simple
    build-commands:
      - install -Dm755 myutility /app/bin/myutility
      - install -Dm644 com.yourcompany.MyUtility.desktop /app/share/applications/com.yourcompany.MyUtility.desktop
      - install -Dm644 icon-256.png /app/share/icons/hicolor/256x256/apps/com.yourcompany.MyUtility.png
      - install -Dm644 com.yourcompany.MyUtility.metainfo.xml /app/share/metainfo/com.yourcompany.MyUtility.metainfo.xml
    sources:
      - type: archive
        url: https://github.com/YourCompany/MyUtility/releases/download/v1.2.0/myutility-linux-x64.tar.gz
        sha256: <SHA256>
```
Flathub prefers building from source; binary-repack apps are accepted case by case (**unverified** current policy).

### .desktop file and icons
Not run — check before use.
```ini
[Desktop Entry]
Type=Application
Name=My Utility
Comment=Per-game display profiles
Exec=myutility %U
Icon=com.yourcompany.MyUtility
Terminal=false
Categories=Utility;Game;
MimeType=x-scheme-handler/myutility;
StartupWMClass=myutility
```
- Install to `~/.local/share/applications/` (user) or `/usr/share/applications/` (system); icons to `.../icons/hicolor/<size>x<size>/apps/`. Run `update-desktop-database` after registering MIME/scheme handlers.
- `x-scheme-handler/myutility` is the Linux equivalent of a Windows protocol handler (see [[Windows Paths Registry and Protocol Handlers Reference]]).
- `StartupWMClass` must match the window's class or the dock shows a generic icon.

### XDG paths (Linux equivalents of AppData)

| Purpose | Variable | Default |
|---|---|---|
| Settings | `$XDG_CONFIG_HOME` | `~/.config/myutility/` |
| User data | `$XDG_DATA_HOME` | `~/.local/share/myutility/` |
| Cache | `$XDG_CACHE_HOME` | `~/.cache/myutility/` |
| State/logs | `$XDG_STATE_HOME` | `~/.local/state/myutility/` |
| Autostart | — | `~/.config/autostart/myutility.desktop` (Flatpak: Background portal) |

In .NET, `Environment.SpecialFolder.ApplicationData` maps to `~/.config` and `LocalApplicationData` to `~/.local/share` on Linux (**unverified** for every distro configuration — honour `XDG_*` when set).

### Wayland vs X11 caveats

| Feature | X11 | Wayland (default on GNOME, KDE Plasma 6, Ubuntu) |
|---|---|---|
| Global hotkeys | `XGrabKey` works | No global grab; use the **GlobalShortcuts portal** (`org.freedesktop.portal.GlobalShortcuts`, support varies by desktop) |
| Tray icon | XEmbed tray / StatusNotifierItem | **StatusNotifierItem** only; GNOME needs the AppIndicator extension |
| Overlays / always-on-top over games | Possible | Compositor-controlled; layer-shell only on wlroots/KDE; not on GNOME |
| Screen capture | Direct | **ScreenCast portal** + PipeWire, with a user prompt |
| Window positioning / reading other windows | Allowed | Not allowed by design |
| Display colour/gamma per app | `xrandr` gamma | Compositor-specific (KDE/GNOME settings); no portable API |

Practical rule: a gaming overlay or display-colour tool is a **Windows product**; on Linux ship a reduced feature set or skip the platform.

### glibc and dependencies
- Binaries linked against a newer glibc fail on older distros with `version 'GLIBC_2.xx' not found`. Build on the **oldest** distro you support (e.g. an older Ubuntu LTS container) or use Flatpak runtimes.
- .NET self-contained apps still need `libicu` (or `InvariantGlobalization=true`), `libssl`, and for Avalonia `libfontconfig`, `libX11`/`libwayland`. Tauri needs `libwebkit2gtk-4.1` at runtime (the AppImage bundles it; `.deb` declares it).

## Framework configs for Mac and Linux

### Info.plist essentials (any stack that builds its own bundle)

Not run — check before use.
```xml
<key>CFBundleIdentifier</key><string>com.yourcompany.myutility</string>   <!-- never change after v1 -->
<key>CFBundleName</key><string>My Utility</string>
<key>CFBundleShortVersionString</key><string>1.2.0</string>               <!-- marketing version -->
<key>CFBundleVersion</key><string>1.2.0</string>                          <!-- build number; must increase -->
<key>LSMinimumSystemVersion</key><string>12.0</string>
<key>NSHighResolutionCapable</key><true/>
<key>LSApplicationCategoryType</key><string>public.app-category.productivity</string>
<!-- Only if you use them; each shows a permission prompt with this text -->
<key>NSAppleEventsUsageDescription</key><string>Used to open notes in your chosen editor.</string>
<!-- URL scheme (macOS equivalent of a protocol handler) -->
<key>CFBundleURLTypes</key>
<array><dict>
  <key>CFBundleURLName</key><string>com.yourcompany.myutility</string>
  <key>CFBundleURLSchemes</key><array><string>myutility</string></array>
</dict></array>
```
- The minimum macOS version supported by your framework changes; check Tauri, Electron and .NET docs (**unverified** current minimums: Electron and .NET 10 both list macOS 12 or later as of 2026, check before quoting).
- `PrivacyInfo.xcprivacy` (privacy manifest) is required for App Store submissions; Developer ID apps don't need it (**unverified** whether Apple extends it).

### Tauri 2 (`tauri.conf.json` fragment)

Not run — check before use.
```json
{
  "bundle": {
    "active": true,
    "targets": ["app", "dmg", "appimage", "deb", "rpm", "nsis"],
    "icon": ["icons/32x32.png", "icons/128x128.png", "icons/128x128@2x.png", "icons/icon.icns", "icons/icon.ico"],
    "macOS": {
      "minimumSystemVersion": "12.0",
      "hardenedRuntime": true,
      "entitlements": "entitlements.plist",
      "signingIdentity": null
    },
    "linux": {
      "appimage": { "bundleMediaFramework": false },
      "deb": { "depends": [] }
    },
    "createUpdaterArtifacts": true
  }
}
```
With `signingIdentity` left `null`, Tauri reads `APPLE_SIGNING_IDENTITY` (and notarizes when `APPLE_ID`/`APPLE_PASSWORD`/`APPLE_TEAM_ID` or the API-key variables are set) in CI, which keeps identities out of the repo. Key names as in the Tauri 2 docs; **unverified** against 2.12.

### Electron (electron-builder fragment)

Not run — check before use.
```yaml
# electron-builder.yml
appId: com.yourcompany.myutility
productName: My Utility
mac:
  category: public.app-category.productivity
  target:
    - target: dmg
      arch: [universal]
    - target: zip            # electron-updater on macOS needs the zip
      arch: [universal]
  hardenedRuntime: true
  gatekeeperAssess: false
  entitlements: build/entitlements.mac.plist
  entitlementsInherit: build/entitlements.mac.plist
  notarize: true             # reads APPLE_API_KEY / APPLE_API_KEY_ID / APPLE_API_ISSUER or APPLE_ID env vars (unverified per version)
linux:
  category: Utility
  target: [AppImage, deb, rpm]
  maintainer: "Your Company <support@example.com>"
  desktop:
    entry:
      MimeType: x-scheme-handler/myutility;
protocols:
  - name: My Utility
    schemes: [myutility]
```
Electron needs both entitlements files because helper processes (GPU, renderer, plugin) are signed separately; a missing `entitlementsInherit` is a classic cause of renderer crashes after notarization.

### AppStream MetaInfo (Flathub and software centres)

Not run — check before use.
```xml
<?xml version="1.0" encoding="UTF-8"?>
<component type="desktop-application">
  <id>com.yourcompany.MyUtility</id>
  <metadata_license>CC0-1.0</metadata_license>
  <project_license>MIT</project_license>
  <name>My Utility</name>
  <summary>Quick notes from anywhere</summary>
  <description><p>Capture notes with a shortcut and find them instantly.</p></description>
  <launchable type="desktop-id">com.yourcompany.MyUtility.desktop</launchable>
  <url type="homepage">https://example.com</url>
  <developer id="com.yourcompany"><name>Your Company</name></developer>
  <screenshots>
    <screenshot type="default"><image>https://example.com/screens/main.png</image></screenshot>
  </screenshots>
  <content_rating type="oars-1.1"/>
  <releases>
    <release version="1.2.0" date="2026-12-01"><description><p>Faster search.</p></description></release>
  </releases>
</component>
```
Validate with `appstreamcli validate com.yourcompany.MyUtility.metainfo.xml`.

### Snap (only if Ubuntu users ask)

Not run — check before use.
```yaml
# snap/snapcraft.yaml
name: myutility
base: core24
version: '1.2.0'
summary: Quick notes from anywhere
description: Capture notes with a shortcut and find them instantly.
grade: stable
confinement: strict
apps:
  myutility:
    command: myutility
    extensions: [gnome]
    plugs: [network, home]
parts:
  myutility:
    plugin: dump
    source: dist/linux-unpacked/
```
`core24` is the Ubuntu 24.04 base; check whether a newer base exists when you start.

## Platform conventions that make a port feel native

A port that only compiles feels foreign. These are the details Mac and Linux users notice first (more patterns in [[Sleek Desktop App UI References]] and [[What Makes a UI Feel Sleek - Patterns and Recipes]]):

| Area | Windows | macOS | Linux (GNOME/KDE) |
|---|---|---|---|
| App menu | In-window menu or none | Global menu bar with an app menu (About, Settings…, Quit) | In-window or header bar; KDE can use a global menu |
| Settings shortcut | Usually none | `Cmd+,` opens Settings | `Ctrl+,` common in GNOME apps |
| Quit | Close last window often quits | Closing the window keeps the app running; `Cmd+Q` quits | Close usually quits unless it is a tray app |
| Window controls | Right side | Left "traffic lights"; leave space when using a custom title bar | Right side by default; follow the desktop setting |
| Shortcuts | `Ctrl` | `Cmd` (and `Option` instead of `Alt`) | `Ctrl` |
| Dialog buttons | OK / Cancel | Cancel / OK (primary on the right) | GNOME: Cancel left, action right in a header bar |
| Fonts | Segoe UI Variable | SF Pro (system font) | Cantarell/Adwaita Sans on GNOME, Noto Sans on KDE |
| Tray | Notification area | Menu bar extra (`LSUIElement` for menu-bar-only apps) | StatusNotifierItem; may be hidden on GNOME |

Map shortcuts per platform in one table in code (`CmdOrCtrl` in Electron and Tauri menus does this for you) rather than sprinkling `if mac` checks.

## CI runners

| Job | Runner | Why |
|---|---|---|
| Windows build + sign | `windows-latest` | signtool, Artifact Signing dlib, Inno/WiX |
| macOS build + sign + notarize | `macos-latest` (Apple Silicon) | `codesign`, `notarytool`, `stapler`, `lipo` only exist on macOS |
| Linux build | `ubuntu-latest` (or an older container for glibc) | AppImage, deb/rpm, flatpak-builder |
| Velopack 1.3 Windows signing from Linux | `ubuntu-latest` + `--azureTrustedSignFile` | Cross-platform Artifact Signing (prerelease) |

Mac CI secrets: import the `.p12` into a temporary keychain (`security create-keychain`, `security import`, `security set-key-partition-list`), store the API key `.p8` as a secret file, and pass `--keychain` to Velopack. Never commit certificates; use placeholders like `MAC_CERT_P12_BASE64` and `APPLE_API_KEY_ID` as secret names.

Not run — check before use.
```bash
# ci/mac-keychain.sh — temporary keychain for a GitHub macOS runner. Secrets come from env vars.
set -euo pipefail
KEYCHAIN="$RUNNER_TEMP/build.keychain-db"
KEYCHAIN_PASSWORD="$(openssl rand -base64 24)"
echo "$MAC_CERT_P12_BASE64" | base64 --decode > "$RUNNER_TEMP/cert.p12"

security create-keychain -p "$KEYCHAIN_PASSWORD" "$KEYCHAIN"
security set-keychain-settings -lut 21600 "$KEYCHAIN"
security unlock-keychain -p "$KEYCHAIN_PASSWORD" "$KEYCHAIN"
security import "$RUNNER_TEMP/cert.p12" -k "$KEYCHAIN" -P "$MAC_CERT_PASSWORD" -T /usr/bin/codesign -T /usr/bin/productbuild
security set-key-partition-list -S apple-tool:,apple: -s -k "$KEYCHAIN_PASSWORD" "$KEYCHAIN"
security list-keychains -d user -s "$KEYCHAIN" $(security list-keychains -d user | tr -d '"')

echo "$APPLE_API_KEY_P8" > "$RUNNER_TEMP/AuthKey.p8"
xcrun notarytool store-credentials "ci-notary" --key "$RUNNER_TEMP/AuthKey.p8" \
  --key-id "$APPLE_API_KEY_ID" --issuer "$APPLE_API_ISSUER" --keychain "$KEYCHAIN"
rm "$RUNNER_TEMP/cert.p12"
```
Delete the keychain in an `always()` cleanup step (`security delete-keychain "$KEYCHAIN"`); hosted runners are discarded anyway, self-hosted runners are not.

## Checklist
- [ ] Apple Developer Program active; Developer ID Application (+ Installer if pkg) certificates exported for CI.
- [ ] All Mac code signed inside-out with `--options runtime --timestamp`; entitlements minimal.
- [ ] Notarized with `notarytool --wait`; ticket stapled to the DMG/pkg; `spctl -a -vv` says Notarized Developer ID.
- [ ] Universal (or two-arch) Mac build tested on Apple Silicon and, if supported, Intel.
- [ ] Downloaded via a browser on a clean Mac (quarantine attribute set) and opened without warnings.
- [ ] Linux: `.desktop` file, hicolor icons, MetaInfo; scheme handler registered.
- [ ] Linux build tested on Ubuntu LTS and Fedora, under both Wayland and X11 sessions.
- [ ] Tray/hotkey/overlay features degrade gracefully on Wayland with a clear message.
- [ ] glibc baseline documented; AppImage runs on the oldest target distro.
- [ ] Update path tested per OS (see [[Auto-Update Options]]).

## Errors → fixes

| Message / symptom | Cause | Fix |
|---|---|---|
| "“My Utility” can't be opened because Apple cannot check it for malicious software" | Not notarized, or ticket not stapled and Mac offline | Notarize and `stapler staple`; distribute the stapled DMG/pkg |
| "“My Utility” is damaged and can't be opened. You should move it to the Trash" | Signature broken after signing (files modified, bad zip), or unsigned app with quarantine | Re-sign after all changes; zip with `ditto -c -k --keepParent`; never edit the bundle after signing |
| `notarytool` status **Invalid** | Unsigned nested binary, missing hardened runtime, missing timestamp, or signed with a non-Developer-ID cert | Read `notarytool log <id>`; sign every Mach-O with `--options runtime --timestamp` |
| App crashes on launch only when notarized/hardened | Runtime needs JIT or unsigned executable memory | Add `allow-jit` (and only if needed `allow-unsigned-executable-memory`) entitlements |
| `spctl` says "rejected, source=Unnotarized Developer ID" | Notarization didn't complete or wasn't stapled | Check submission history; staple |
| `errSecInternalComponent` in CI codesign | Keychain locked or partition list not set | `security unlock-keychain` and `security set-key-partition-list -S apple-tool:,apple:` on the temp keychain |
| AppImage: "dlopen(): error loading libfuse.so.2" | Host lacks FUSE 2 | Install `libfuse2`/`fuse2`, or run with `--appimage-extract-and-run` |
| `version 'GLIBC_2.xx' not found` | Built on a newer distro than the user's | Build on an older base image or ship Flatpak |
| Tray icon invisible on GNOME | No StatusNotifierItem host | Ask users to enable the AppIndicator extension; provide a window fallback |
| Global hotkey does nothing on Wayland | No global key grab | GlobalShortcuts portal, or a user-configured desktop shortcut that runs `myutility --toggle` |
| Flatpak can't open user files | Sandbox | Use the FileChooser portal (most toolkits do this automatically) instead of `--filesystem=home` |
| Dock shows a generic icon on Linux | `StartupWMClass` / app ID mismatch | Match the window class to the `.desktop` file |

## Worked example
**Goal:** add a Mac build of a notes / markdown app (Tauri 2 or Avalonia, either way a `.app` bundle) and get it through Gatekeeper on a clean Mac, then add a Linux AppImage. A game-overlay tray app from the same developer stays Windows-only: it draws over games and reads frame times through Windows-only APIs (ETW/PresentMon) that have no macOS or Wayland equivalent.

**Step 1 — one-time Apple setup.** Join the Apple Developer Program, create a **Developer ID Application** certificate, install it in the build Mac's keychain, and store notarization credentials once:

Not run — check before use.
```bash
# Store an App Store Connect API key profile for notarytool (run once on the build Mac)
xcrun notarytool store-credentials "mdnotes-notary" \
  --key ~/private/AuthKey_YOURKEYID.p8 --key-id YOURKEYID --issuer YOUR-ISSUER-UUID
```

**Step 2 — sign inside-out, then the app, with the hardened runtime.**

Not run — check before use.
```bash
APP="build/MdNotes.app"
ID="Developer ID Application: YOUR NAME (TEAMID)"
# nested binaries first (dylibs, helpers), never --deep
find "$APP/Contents" -type f \( -name "*.dylib" -o -perm -111 \) ! -path "*/MacOS/MdNotes" -print0 |
  xargs -0 -I{} codesign --force --options runtime --timestamp --sign "$ID" "{}"
codesign --force --options runtime --timestamp --entitlements entitlements.plist --sign "$ID" "$APP"
codesign --verify --strict --verbose=2 "$APP"
```
For a .NET app the hardened runtime usually needs `com.apple.security.cs.allow-jit` in `entitlements.plist`; the exact minimum for .NET 10 is **unverified** (see the list below), so start there and test.

**Step 3 — package, notarize, staple, check.**

Not run — check before use.
```bash
hdiutil create -volname "MdNotes" -srcfolder "$APP" -ov -format UDZO build/MdNotes.dmg
codesign --sign "$ID" --timestamp build/MdNotes.dmg
xcrun notarytool submit build/MdNotes.dmg --keychain-profile "mdnotes-notary" --wait
xcrun stapler staple build/MdNotes.dmg
spctl --assess --type open --context context:primary-signature -vv build/MdNotes.dmg
```
If `notarytool` reports "Invalid", run `xcrun notarytool log <submission-id> --keychain-profile "mdnotes-notary"`; the usual causes are an unsigned nested binary or a missing timestamp.

**Step 4 — test like a customer:** upload the DMG to your site or a release, download it in Safari on a clean Mac (or a fresh user account), open it and drag to Applications. A stapled, notarized app opens with the normal "downloaded from the internet" prompt only.

**Step 5 — Linux AppImage for early users,** Flathub later. Build on the oldest distro you support (glibc), ship a `.desktop` file and icons, and keep the notes folder under `$XDG_DATA_HOME` (default `~/.local/share/mdnotes`). Don't build a self-updater into a future Flatpak; the software centre updates it.

**Step 6 — CI:** a `macos-latest` job for steps 2–3 with the certificate and API key as encrypted secrets (placeholder names only in the repo), and an `ubuntu` job for the AppImage. Matrix examples are in [[Desktop Testing Crash Reporting and CI]].

## Worked example 2: an Electron desktop client for a web SaaS (team chat) on Mac and Linux

**Goal:** the Windows client already ships; add a notarized universal Mac build and a Linux AppImage + `.deb`, with deep links (`teamchat://invite/...`) and notifications working on all three.

1. **One config, three targets.** The electron-builder YAML above with `appId`, `protocols`, Mac `dmg` + `zip` (universal), Linux `AppImage` + `deb`.
2. **Deep links per OS.** Windows and Linux deliver the URL in `process.argv` of a second instance (handle `second-instance` with `app.requestSingleInstanceLock()`); macOS delivers it through `app.on('open-url')`, which can fire **before** `ready`, so queue it.
3. **Notifications.** macOS asks for permission on first use and groups by bundle ID; Linux uses libnotify through the desktop's notification server (no server = silent failure, so log it). Windows needs the AppUserModelID set ([[Notifications Settings Logging and System Integration]]).
4. **Signing and notarization in CI:** `macos-latest` job runs `ci/mac-keychain.sh`, then `electron-builder --mac --publish never`; check `spctl -a -vvv` on the produced `.app` in the job.
5. **Linux checks:** AppImage launches on the oldest supported Ubuntu LTS, the `.deb` installs with `apt install ./teamchat_1.2.0_amd64.deb` (dependencies resolve), `xdg-open teamchat://invite/abc` opens the running app.
6. **Updates:** electron-updater uses the Mac zip and the AppImage; `.deb` users update through the download page (or an apt repo later). Say so on the download page.

**Result:** three platforms from one tag; the Mac-only code is the `open-url` handler and the menu template (`role: 'appMenu'`), everything else is shared.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Mac first launch | Downloaded in Safari on a clean Mac (or new user account), the app opens with only the standard "downloaded from the internet" prompt; `spctl` reports "Notarized Developer ID"; works offline because the ticket is stapled |
| Mac architecture | Native on Apple Silicon (Activity Monitor "Kind" = Apple), and on Intel if supported |
| Mac conventions | App menu with About/Settings…/Quit, `Cmd` shortcuts, `Cmd+,` for Settings, closing the window does not lose state |
| Linux reach | AppImage runs on the oldest distro you claim; Flatpak (if shipped) passes the Flathub linter; `.desktop` + icons + MetaInfo installed |
| Linux sessions | Tested under Wayland and X11; tray, hotkey and overlay features either work or explain why not |
| Paths | Settings and data in `~/Library/Application Support/<bundle id>` and XDG folders; nothing written next to the executable |
| Updates | Each OS's update path tested N-1 → N (Sparkle/Velopack/Tauri/electron-updater/Flatpak), and no self-updater inside Flatpak or Snap |
| Secrets | No certificate, `.p8` or password in the repo or logs; CI uses a temporary keychain |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `codesign --deep --sign` on the whole bundle | Sign nested code inside-out; `--deep` only for verification |
| Forgetting `--options runtime` or `--timestamp` | Notarization fails as Invalid; both are required for Developer ID notarization |
| Using `altool` for notarization | Apple retired `altool` for notarization in 2023; use `notarytool` |
| Telling users to run `xattr -cr` to "fix" the app | That bypasses Gatekeeper; fix signing and notarization instead |
| Zipping a `.app` with `zip -r` | Use `ditto -c -k --keepParent` so symlinks and metadata survive |
| Building Linux binaries on the newest Ubuntu | Build on the oldest supported base image (glibc) or use Flatpak |
| Assuming the tray and global hotkeys work on GNOME Wayland | Check for a StatusNotifierItem host and the GlobalShortcuts portal; provide fallbacks |
| Writing settings to `~/.myapp` | Use `$XDG_CONFIG_HOME`/`$XDG_DATA_HOME` (and `~/Library/Application Support` on macOS) |
| Hard-coding `Ctrl` shortcuts in a cross-platform app | Use `CmdOrCtrl` (Electron/Tauri) or a per-platform key map |
| Committing the `.p12` or API key "for CI" | Base64 secrets in CI, temporary keychain, placeholder names in docs |

## Pitfalls
- Signing the app, then editing `Info.plist` or adding a file — the signature breaks and Gatekeeper says "damaged".
- Using `codesign --deep` to sign everything at once — nested code ends up with the wrong entitlements; sign inside-out.
- Testing only from the build folder — no quarantine attribute, so you never see Gatekeeper's prompt. Download through a browser.
- Assuming Windows features port: tray, global hotkeys, overlays and display tweaks all behave differently or not at all on Wayland and macOS.
- Treating `.deb` as "the Linux build" — it only covers Debian/Ubuntu, and without a repo there are no updates.
- Self-updating inside a Flatpak or Snap — fight with the store's own updates; let the store update.
- Forgetting MetaInfo/screenshots — Flathub rejects or the software centre listing looks broken.
- Committing Apple API keys or `.p12` files — use CI secrets with placeholder names.
- Missing `entitlementsInherit` in Electron — helper processes crash only in the notarized build.
- Handling deep links only through `argv` — macOS uses `open-url`, which can arrive before the app is ready.
- Changing `CFBundleIdentifier` or the Flatpak app ID after release — users lose settings, permissions and updates.
- Shipping only an Intel Mac build — runs under Rosetta 2, slower, and Rosetta's future is uncertain; build arm64.

## FAQ
**Do I need a Mac to ship a Mac build?** Yes for signing and notarization in practice: `codesign`, `notarytool` and `stapler` run on macOS. A `macos-latest` GitHub runner counts; you still want a real Mac (or a friend's) for the final Gatekeeper test.

**Is notarization optional?** Not for a downloadable app. Without it Gatekeeper blocks the app for most users, and the workaround steps put people off.

**DMG or pkg?** DMG for a normal drag-to-Applications app; pkg when you must install something outside the app bundle (a helper, a browser native-messaging manifest).

**Universal binary or two builds?** Universal is simpler for users; two builds are smaller. Velopack and Tauri can do either; make sure the update feed matches what you ship.

**Which Linux format first?** AppImage for a quick single-file download, Flatpak on Flathub for real desktop users and updates. `.deb`/`.rpm` only if you'll run a repository.

**Do global hotkeys work on Linux?** On X11 yes; on Wayland only through the GlobalShortcuts portal where the desktop supports it (**unverified** per desktop), or by asking users to bind a system shortcut to a command such as `mdnotes --quick-capture`.

**Can a Windows game overlay ever run on macOS?** Not with the same feature: overlays above games and frame-time capture go through different (or no) system APIs there, and most of the target games and anti-cheat setups are Windows-only. Treat it as Windows-only and say so on the store page.

**Where do settings go on Mac and Linux?** `~/Library/Application Support/<App>` on macOS and XDG paths on Linux; table above and [[Local Data Storage and Encryption]].

**Does the Windows Artifact Signing certificate work on macOS?** No. Authenticode (Windows) and Apple Developer ID are separate systems; each platform needs its own identity. Velopack 1.3 can *run* Windows signing from a Mac or Linux runner, but the certificate still only signs Windows files.

**How do I make crash reports work on Mac and Linux?** Upload `.dSYM` bundles (macOS) and debug symbols (Linux, `.debug` files or unstripped binaries) to the crash service for each release; see [[Desktop Testing Crash Reporting and CI]].

**Is Rosetta 2 a safe fallback for Intel-only builds?** For now it works, but build native arm64: Apple has signalled that Rosetta's general availability will narrow in future macOS versions (**unverified** timeline).

## Unverified / changes fast
- Tauri `tauri.conf.json` macOS keys and env variable names, electron-builder `notarize` behaviour, Snap `core24` as the current base.
- Minimum macOS versions per framework; Rosetta 2 future availability.
- Apple Developer Program price (US$99/yr) and fee waivers; current notarization turnaround.
- Exact minimum entitlements for .NET 10, Electron 45 and Tauri 2.12 under the hardened runtime.
- electron-builder notarization option names; Velopack macOS pack verb syntax.
- Flathub policies (binary repacks, review requirements), current runtime branch numbers, lint command.
- GlobalShortcuts portal support per desktop; Avalonia native Wayland availability (limited private preview as of Apr 2026).
- .NET `SpecialFolder` → XDG mapping details.
- Flutter 3.50 and Qt 6.12.1 version numbers as read from release pages on 2026-11-27.

## Real-world references
- [[Reference Repos - Security and Password Apps]] — KeePassXC and Bitwarden ship signed, notarized Mac builds and Linux AppImage/Flatpak/Snap; their CI is worth reading.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — cross-platform Tauri and Electron apps with public release pipelines.
- [[Platform Policies and Guidelines Directory]] — Apple notarization, Mac App Store and Flathub policy pages.
- [[Template - Tauri 2 Desktop App]] and [[Template - Electron App]] — Build Kit starters with per-OS bundling.
- [[Official Documentation Directory]] — Apple, Flatpak and AppImage docs.
- Notarizing macOS software: https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution
- Flathub submission: https://docs.flathub.org/docs/for-app-authors/submission
- Tauri macOS code signing: https://v2.tauri.app/distribute/sign/macos/

## Sources
- https://docs.velopack.io/packaging/signing — macOS flags `--signAppIdentity`, `--signInstallIdentity`, `--notaryProfile`, `--keychain`, `--signEntitlements`, `--signDisableDeep`; `--azureTrustedSignFile` on Windows/Linux/macOS from 1.3 (checked 2026-11)
- https://github.com/velopack/velopack/releases — 1.3 prerelease cross-platform signing (checked 2026-11)
- https://avaloniaui.net/blog/avalonia-12 — Avalonia 12 (7 Apr 2026), AT-SPI2 Linux accessibility, Wayland limited private preview (checked 2026-11)
- https://v2.tauri.app/release/ — Tauri 2.12.7 (checked 2026-11)
- https://releases.electronjs.org/ — Electron 45.5.0 (checked 2026-11)
- https://dotnet.microsoft.com/en-us/platform/support/policy/maui — MAUI 11 released 10 Nov 2026, MAUI 10 to 11 May 2027 (checked 2026-11)
- https://www.qt.io/blog/tag/releases — Qt 6.12 LTS (30 Sep 2026), 6.12.1 (24 Nov 2026) (checked 2026-11)
- https://docs.flutter.dev/release/release-notes — Flutter 3.50.0 listed as latest stable (checked 2026-11)
- https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution — notarization workflow (not re-fetched this pass)
- https://developer.apple.com/documentation/security/hardened-runtime — hardened runtime entitlements (not re-fetched)
- https://docs.flathub.org/docs/for-app-authors/submission — Flathub submission (not re-fetched)
- https://docs.appimage.org/ — AppImage, FUSE, AppImageUpdate (not re-fetched)
- https://specifications.freedesktop.org/basedir-spec/latest/ — XDG base directories (not re-fetched)
- https://flatpak.github.io/xdg-desktop-portal/docs/ — portals incl. GlobalShortcuts, ScreenCast (not re-fetched)

- https://www.electron.build/code-signing-mac and https://www.electron.build/configuration/mac — mac targets, entitlements, notarize (general knowledge; not re-fetched 2026-12)
- https://v2.tauri.app/distribute/sign/macos/ — Tauri signing env variables (not re-fetched 2026-12)
- https://www.freedesktop.org/software/appstream/docs/ — MetaInfo format (general knowledge)
- https://snapcraft.io/docs/snapcraft-yaml-schema — snapcraft.yaml (general knowledge)

## Related
- [[Sleek Desktop App UI References]] — native-feeling desktop UI on each OS
- [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[Desktop App Release Checklist]] — the optional macOS/Linux release block
- [[Cross-Platform Desktop Frameworks Compared]] — choose the stack first
- [[Packaging and Installers]] — the Windows side
- [[Code Signing and SmartScreen]] — Windows signing and reputation
- [[Auto-Update Options]] — Velopack, Tauri, electron-updater, Sparkle, Flatpak updates
- [[Windows Paths Registry and Protocol Handlers Reference]] — Windows equivalents of XDG paths and scheme handlers
- [[Accessibility for Desktop Apps]]
- [[Desktop Testing Crash Reporting and CI]]
- [[Web and Desktop Frameworks]]
- [[Shipping to the App Stores]]
- [[Desktop App Engineering MOC]]
