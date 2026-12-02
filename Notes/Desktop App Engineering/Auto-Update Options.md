---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, auto-update]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Picking and wiring an auto-updater for a desktop app in late 2026: a complete Velopack C# update service (channels, kill switch, quiet mode, What's new), the Tauri 2 updater (signing keys, latest.json), electron-updater vs update.electronjs.org, Store/App Installer, Sparkle and Linux options, UX rules and error fixes."
use-when: ["adding auto-update to a .NET, Tauri or Electron desktop app", "writing a Velopack UpdateManager service with beta channel and kill switch", "setting up the Tauri updater signing key and latest.json", "debugging an update that never arrives, never applies or fails signature checks", "deciding when to apply updates in a game launcher or a notes app with unsaved edits"]
stack: [csharp, dotnet, velopack, tauri, electron, msix, sparkle]
level: intermediate
verified: 2026-11-27
---

# Auto-Update Options

A paid desktop app without auto-update means support tickets for bugs you fixed months ago. Pick the updater that matches your packaging ([[Packaging and Installers]]), and sign both the app and the update payloads ([[Code Signing and SmartScreen]]). The release pipeline that feeds the updater is in [[Desktop Testing Crash Reporting and CI]], and the whole flow is walked through in [[From Zero to Shipped Walkthrough]]. Threat-model the updater itself with [[Secure Auto-Update and Supply-Chain Safety]].

> [!summary] TL;DR
> - **.NET → Velopack** (stable 1.2.161; 1.3 prerelease). `UpdateManager` + `GithubSource` (or a CDN URL), `CheckForUpdatesAsync` → `DownloadUpdatesAsync` (0–100 progress) → `ApplyUpdatesAndRestart` or `WaitExitThenApplyUpdates` on quit. Guard with `IsInstalled`.
> - **Tauri 2 → built-in updater plugin**: mandatory minisign-style signature (separate from Authenticode), static `latest.json`, private key backed up offline — lose it and installs can never update.
> - **Electron → electron-updater** (electron-builder, NSIS) or **update-electron-app** (free update.electronjs.org for public GitHub repos). Changing the Authenticode publisher name can strand electron-updater users.
> - **Download quietly, apply politely:** check ~2 min after launch then every 4–12 h; never restart mid-game or mid-edit (`SHQueryUserNotificationState` + your own dirty flags); "What's new" after; a remote **kill switch** JSON that fails open; a manual "Download latest installer" link.
> - Percentage rollouts in Velopack need **Velopack Flow**; on GitHub use beta-channel-first + kill switch.

## Use this note when
- You are adding update checks to a desktop app or replacing Squirrel.
- An update is not found, downloads the full package every time, fails signature checks, or the app crashes after updating.
- You need beta channels, forced minimum versions, or rollouts.
- **Read instead:** building installers and the Velopack `vpk pack` command → [[Packaging and Installers]]; signing → [[Code Signing and SmartScreen]]; the CI that uploads releases → [[Desktop Testing Crash Reporting and CI]]; macOS Sparkle/notarization and Linux AppImage/Flatpak packaging → [[macOS and Linux Packaging Basics]]; deciding the stack → [[Cross-Platform Desktop Frameworks Compared]].

## Options at a glance

| Updater | Stack | Hosting | Delta updates | Update integrity | Status (late 2026) |
|---|---|---|---|---|---|
| **Velopack** | C#, Rust, JS, C++, Python (SDKs); Windows, macOS, Linux | Any static host, GitHub Releases, S3/Azure, Velopack Flow | Yes (zstd delta packages; bsdiff removed in 1.2.158) | Authenticode-signed binaries; SHA checks on packages; channel feeds | **Active, recommended.** Stable 1.2.161, 1.3 in prerelease |
| **Squirrel.Windows / Clowd.Squirrel** | .NET, Electron (Forge maker) | Static `RELEASES` file | Yes | Signed packages | Clowd.Squirrel **archived Jul 2024 and renamed Velopack**. Squirrel.Windows is described as in disrepair |
| **Tauri updater plugin** | Tauri 2 (2.12.7 on 18 Nov 2026) | Static JSON or a dynamic server | No (full bundle) | **Mandatory signature** (`.sig`, separate from Authenticode) + TLS | Active |
| **electron-updater** (electron-builder) | Electron (45.5.0 on 24 Nov 2026) | GitHub, S3, generic HTTP | Differential (NSIS blockmap) | Checks the Authenticode publisher name before installing | Active (v27 changed config) |
| **update-electron-app / update.electronjs.org** | Electron (open source on GitHub) | Free service for public GitHub repos | Squirrel | Squirrel | Active |
| **Microsoft Store** | MSIX (or MSI/EXE listings) | Microsoft | Yes (MSIX) | Store-signed | Automatic for MSIX. EXE/MSI updates go through Partner Center submissions |
| **App Installer file** (`.appinstaller`) | MSIX sideload | Your web server | Yes | MSIX signature | Works, but less common |
| **Sparkle 2** | macOS native (Swift/ObjC; also via Avalonia/Qt wrappers) | `appcast.xml` on any host | Yes (binary deltas) | EdDSA (ed25519) signature + Developer ID/notarization | Active (version **unverified**) |
| **AppImageUpdate / Flatpak / distro repos** | Linux | zsync file / Flathub / repo | zsync / OSTree deltas | GPG/OSTree | Flathub updates are handled by the user's software centre |

## Decision guide

| If… | Then… |
|---|---|
| .NET app installed with Velopack | Velopack `UpdateManager` (this note's `UpdateService`) |
| Tauri app | Tauri updater plugin + `tauri-action` generating `latest.json` |
| Electron app, public GitHub repo, simple needs | `update-electron-app` (update.electronjs.org) |
| Electron app, private repo / S3 / NSIS differential | electron-builder + electron-updater |
| Store MSIX | Let the Store update it; add an in-app "Check in Store" link |
| Sideloaded MSIX for IT | `.appinstaller` with `OnLaunch` + `AutomaticBackgroundTask` |
| Inno Setup / WiX installer with no updater | Add Velopack instead, or a minimal "new version available → download page" check against a JSON feed |
| macOS native or cross-platform with a Mac build | Velopack (it updates on macOS too) or Sparkle 2 |
| Linux | Ship Flatpak on Flathub (software centre updates it) or AppImage with zsync; avoid self-updating inside distro packages |
| You need a % rollout on Velopack | Velopack Flow tiered rollout, else beta first + kill switch |

## The update lifecycle

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Checking: startup + 2 min delay / every 6 h / "Check now"
    Checking --> Idle: up to date or offline
    Checking --> Blocked: kill switch says this version is blocked
    Checking --> Downloading: update found
    Downloading --> Idle: failed (retry next cycle)
    Downloading --> ReadyToApply: download complete
    ReadyToApply --> ReadyToApply: fullscreen game / unsaved document edit (defer)
    ReadyToApply --> Applying: user clicks "Restart to update"
    ReadyToApply --> AppliedOnExit: user quits (WaitExitThenApplyUpdates)
    ReadyToApply --> AppliedOnNextStart: app killed / PC restarts (auto-apply on startup)
    Applying --> WhatsNew
    AppliedOnExit --> WhatsNew: next launch
    AppliedOnNextStart --> WhatsNew
    WhatsNew --> Idle
    Blocked --> Applying: forced minimum version
```

Rules behind the diagram:
- **Check** after a short delay on launch, then every 4 to 12 hours for tray apps.
- **Download** quietly in the background.
- **Apply** only when the user chooses or when they quit. Never mid-game, and never mid-edit in a notes or document app.

## Velopack: the full C# update service

### Verified API surface (Velopack C# reference, checked 2026-11)
- **Constructors:** `UpdateManager(string urlOrPath, UpdateOptions? options = null, IVelopackLocator? locator = null)`, and the same shape taking an `IUpdateSource`.
- **GitHub source:** `GithubSource(string repoUrl, string? accessToken, bool prerelease, IFileDownloader? downloader = null)`. Unauthenticated GitHub API use is limited to **60 requests/hour per IP**.
- **Check:** `Task<UpdateInfo?> CheckForUpdatesAsync()` returns `null` when you are up to date.
- **`UpdateInfo`:** `TargetFullRelease` (`VelopackAsset`, the version being updated to), `IsDowngrade` (`bool`), `BaseRelease` (`VelopackAsset?`, base for deltas), `DeltasToTarget` (`VelopackAsset[]`, applied in order).
- **`VelopackAsset`:** `PackageId`, `Version` (`SemanticVersion`), `Type` (full/delta), `FileName`, `SHA1`, `SHA256`, `Size`, **`NotesMarkdown`**, **`NotesHTML`** (the `--releaseNotes` file you packed).
- **Download:** `Task DownloadUpdatesAsync(UpdateInfo updates, Action<int>? progress = null, CancellationToken cancelToken = default)`. Progress is reported as 0 to 100.
- **Apply:**
  - `ApplyUpdatesAndRestart(VelopackAsset? toApply, string[]? restartArgs = null)`
  - `ApplyUpdatesAndExit(VelopackAsset? toApply)`
  - `WaitExitThenApplyUpdates(VelopackAsset? toApply, bool silent = false, bool restart = true, string[]? restartArgs = null)`
- **Properties:** `IsInstalled`, `IsPortable`, `CurrentVersion` (`SemanticVersion?`), `UpdatePendingRestart` (`VelopackAsset?`), `AppId`.
- **`UpdateOptions`:** `ExplicitChannel`, `AllowVersionDowngrade`, `MaximumDeltasBeforeFallback` (default 10; negative disables deltas).
- `VelopackApp.Build().SetAutoApplyOnStartup(true)` is the default: a downloaded but unapplied update is installed on the next launch.

**Velopack 1.3 (prerelease, Oct 2026) changes that affect updating:** delta downloads report progress; a **failed Windows update restores the previous version**; release notes exposed on `UpdateManager` (property name **unverified** — `VelopackAsset.NotesMarkdown` works today); user data preserved on MSI upgrades; Artifact Signing works from Linux/macOS CI. Stay on 1.2.161 for paid releases until 1.3 is stable, and keep tool + NuGet versions equal.

### UpdateService.cs
Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Velopack;
using Velopack.Sources;

namespace MyUtility.App.Shell;

public enum UpdateState { Idle, Checking, Downloading, ReadyToApply, Blocked, Disabled }

/// Background service: checks periodically, downloads quietly, applies politely.
public sealed class UpdateService : BackgroundService
{
    const string RepoUrl = "https://github.com/YourCompany/MyUtility";
    static readonly TimeSpan FirstCheckDelay = TimeSpan.FromMinutes(2);
    static readonly TimeSpan CheckInterval   = TimeSpan.FromHours(6);

    readonly ILogger<UpdateService> _log;
    readonly ISettingsStore _settings;        // your settings service ([[Local Data Storage and Encryption]])
    readonly KillSwitchClient _killSwitch;
    UpdateManager _mgr;
    UpdateInfo? _ready;

    public UpdateState State { get; private set; } = UpdateState.Idle;
    public int Progress { get; private set; }
    public string? AvailableVersion => _ready?.TargetFullRelease.Version.ToString();   // TargetFullRelease verified 2026-11
    public string? AvailableNotesMarkdown => _ready?.TargetFullRelease.NotesMarkdown;  // from --releaseNotes
    public event Action? Changed;            // UI binds to this (marshal to the UI thread in the view model)

    public UpdateService(ILogger<UpdateService> log, ISettingsStore settings, KillSwitchClient killSwitch)
    {
        _log = log; _settings = settings; _killSwitch = killSwitch;
        _mgr = CreateManager(_settings.Current.UpdateChannel);
    }

    static UpdateManager CreateManager(string channel)
    {
        bool beta = channel == "beta";
        var source = new GithubSource(RepoUrl, accessToken: null, prerelease: beta);
        var options = new UpdateOptions
        {
            ExplicitChannel = beta ? "beta" : null,  // null = the channel the app was packed with ("win")
            AllowVersionDowngrade = !beta            // lets beta users drop back to stable cleanly
        };
        return new UpdateManager(source, options);
    }

    /// Called from Settings when the user flips "Get beta updates".
    public void SetChannel(string channel)
    {
        _settings.Update(s => s with { UpdateChannel = channel });
        _mgr = CreateManager(channel);
        _ready = null;
        SetState(UpdateState.Idle);
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (!_mgr.IsInstalled)            // dev build (F5) or plain zip: Velopack isn't managing us
        {
            _log.LogInformation("Not installed by Velopack; updates disabled");
            SetState(UpdateState.Disabled);
            return;
        }
        if (UpdatePolicy.DisabledByAdmin()) { SetState(UpdateState.Disabled); return; }

        try { await Task.Delay(FirstCheckDelay, ct); } catch (OperationCanceledException) { return; }

        using var timer = new PeriodicTimer(CheckInterval);
        do
        {
            await CheckAndDownloadAsync(ct);
        }
        while (await timer.WaitForNextTickAsync(ct).ConfigureAwait(false));
    }

    public async Task CheckAndDownloadAsync(CancellationToken ct = default)
    {
        if (State is UpdateState.Checking or UpdateState.Downloading or UpdateState.ReadyToApply) return;
        if (NetworkInfo.IsMetered() && !_settings.Current.UpdateOnMetered) return;

        try
        {
            SetState(UpdateState.Checking);

            var verdict = await _killSwitch.EvaluateAsync(_mgr.CurrentVersion?.ToString(), ct);
            if (verdict.Blocked) { SetState(UpdateState.Blocked); }   // still try to fetch the fix below

            var info = await _mgr.CheckForUpdatesAsync();
            if (info is null) { SetState(verdict.Blocked ? UpdateState.Blocked : UpdateState.Idle); return; }

            SetState(UpdateState.Downloading);
            await _mgr.DownloadUpdatesAsync(info, p => { Progress = p; Changed?.Invoke(); }, ct);

            _ready = info;
            SetState(UpdateState.ReadyToApply);
            _log.LogInformation("Update {Version} downloaded", AvailableVersion);

            if (verdict.Blocked) RestartToUpdate(force: true);     // security fix: don't wait
        }
        catch (OperationCanceledException) { SetState(UpdateState.Idle); }
        catch (Exception ex)
        {
            _log.LogWarning(ex, "Update check failed");             // offline, rate-limited, GitHub down...
            SetState(UpdateState.Idle);
        }
    }

    /// "Restart to update" button. Returns false if we deferred.
    public bool RestartToUpdate(bool force = false)
    {
        if (_ready is null) return false;
        if (!force && QuietMode.ShouldDefer()) return false;       // fullscreen game, presentation, etc.
        _mgr.ApplyUpdatesAndRestart(_ready.TargetFullRelease, restartArgs: ["--updated"]);
        return true;                                                // process exits inside the call
    }

    /// Call from App.OnExit: if an update is waiting, install it silently after we close.
    public void ApplyOnExitIfPending()
    {
        if (_mgr.UpdatePendingRestart is { } asset)
            _mgr.WaitExitThenApplyUpdates(asset, silent: true, restart: false);
    }

    void SetState(UpdateState s) { State = s; Changed?.Invoke(); }
}
```

### Hosting the feed somewhere other than GitHub
- Any static folder works: upload the contents of `Releases/` (including `releases.<channel>.json`) and point `new UpdateManager("https://cdn.example.com/myutility")` at it. `vpk upload s3|az|local` and `vpk download s3|az|http` handle the copy.
- A CDN avoids the 60 requests/hour GitHub limit behind shared NAT (schools, offices, internet cafés).
- Keep old full packages for at least the last few versions so users far behind can still jump; the delta chain falls back to full after `MaximumDeltasBeforeFallback`.

### Quiet mode: don't interrupt games or presentations
`SHQueryUserNotificationState` (shell32) reports the user's current state. The verified enum values are:

| Value | Name | Meaning |
|---|---|---|
| 1 | `QUNS_NOT_PRESENT` | Not present / screen saver / locked |
| 2 | `QUNS_BUSY` | Busy, e.g. a fullscreen app |
| 3 | `QUNS_RUNNING_D3D_FULL_SCREEN` | Direct3D fullscreen game |
| 4 | `QUNS_PRESENTATION_MODE` | Presentation settings on |
| 5 | `QUNS_ACCEPTS_NOTIFICATIONS` | Normal |
| 6 | `QUNS_QUIET_TIME` | First-hour quiet time (Windows 7+) |
| 7 | `QUNS_APP` | A Store app is running fullscreen (Windows 8+) |

Not run — check before use.
```csharp
static class QuietMode
{
    [DllImport("shell32.dll")]
    static extern int SHQueryUserNotificationState(out int state);   // returns HRESULT

    public static bool ShouldDefer()
    {
        if (SHQueryUserNotificationState(out var s) != 0) return false;   // unknown -> don't block
        return s is 1 or 2 or 3 or 4 or 7;
    }
}
```
Borderless-windowed games often report `QUNS_ACCEPTS_NOTIFICATIONS`, so a gaming utility should also check its own "game detected" signal, for example a foreground window that covers the whole monitor (see [[Game Detection and Per-Game Profiles]]). Toasts use the same check (see [[Notifications Settings Logging and System Integration]]).

### Wiring it up
Not run — check before use.
```csharp
// Host setup (see [[MVVM and Dependency Injection]])
builder.Services.AddSingleton<KillSwitchClient>();
builder.Services.AddSingleton<UpdateService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<UpdateService>());

// App.xaml.cs
protected override void OnExit(ExitEventArgs e)
{
    Services.GetRequiredService<UpdateService>().ApplyOnExitIfPending();
    base.OnExit(e);
}
```
UI states to build:
- A tray badge or menu item: "Update ready: restart to install 1.3.0".
- A Settings > Updates card containing the current version, "Check now", the beta toggle, "Update on metered connections", and a last-checked time.
- An About page link to "Download the latest installer", so users have a way out even if the updater breaks.

### "What's new" after an update
Store the last version the user has seen and compare it on startup. This is more robust than relying on a single hook, because updates can be applied on restart, on exit or on next start:

Not run — check before use.
```csharp
var current = updateManager.CurrentVersion?.ToString();
if (current is not null && settings.Current.LastSeenVersion != current)
{
    if (settings.Current.LastSeenVersion is not null)          // not first install
        dialogs.ShowWhatsNew(current, ReleaseNotes.Load(current));
    settings.Update(s => s with { LastSeenVersion = current });
}
```
`ReleaseNotes.Load` can read a Markdown file you ship inside the app (e.g. `docs/release-notes/<version>.md`, copied into the publish folder), or fetch the GitHub release body. Velopack also ships the `--releaseNotes` Markdown with the package, readable **before** applying as `UpdateInfo.TargetFullRelease.NotesMarkdown` / `NotesHTML` (verified 2026-11) — good for an "Update ready: here's what changes" card. After the update, the bundled-file approach is still the dependable one. Keep it short and human: three bullets and a "Full changelog" link.

### Kill switch and minimum version
Host a tiny JSON file on your own domain, separate from the update feed so you can change it in seconds:

Not run — check before use.
```json
{
  "schema": 1,
  "minimumVersion": "1.4.2",
  "blockedVersions": ["1.4.0", "1.4.1"],
  "message": "This version has a security issue. Updating now.",
  "updatedUtc": "2026-11-27T10:00:00Z"
}
```
Not run — check before use.
```csharp
public sealed record KillSwitchVerdict(bool Blocked, string? Message);

public sealed class KillSwitchClient(HttpClient http, ILogger<KillSwitchClient> log)
{
    const string Url = "https://example.com/myutility/killswitch.json";

    public async Task<KillSwitchVerdict> EvaluateAsync(string? currentVersion, CancellationToken ct)
    {
        if (currentVersion is null) return new(false, null);
        try
        {
            var doc = await http.GetFromJsonAsync<KillSwitchDoc>(Url, ct);
            if (doc is null) return new(false, null);
            var cur = NuGet.Versioning.SemanticVersion.Parse(currentVersion);      // Velopack uses NuGet-style SemVer (unverified dependency)
            bool tooOld = doc.MinimumVersion is not null && cur < NuGet.Versioning.SemanticVersion.Parse(doc.MinimumVersion);
            bool listed = doc.BlockedVersions?.Contains(currentVersion) == true;
            return new(tooOld || listed, doc.Message);
        }
        catch (Exception ex) { log.LogDebug(ex, "Kill switch unreachable"); return new(false, null); }  // fail open
    }

    sealed record KillSwitchDoc(int Schema, string? MinimumVersion, string[]? BlockedVersions, string? Message);
}
```
- **Fail open.** If the file is unreachable the app keeps working, so a CDN outage doesn't brick your users.
- For an app that syncs user data or handles secrets (a notes app with sync, an authenticator), a blocked version should also show a clear banner and stop risky features (sync, export) until updated.
- Sign or pin it if the stakes are high. HTTPS on your own domain is the minimum. A detached ed25519 signature checked with a public key baked into the app is the stronger option (see [[Secure Auto-Update and Supply-Chain Safety]]).
- If you'd rather not depend on `NuGet.Versioning`, Velopack's own `CurrentVersion` is a `SemanticVersion` you can compare against a parsed one (namespace **unverified**).

### Staged rollouts
Velopack offers percentage rollouts only as **"Tiered rollout" in Velopack Flow**, its hosted service. You set a percentage, and Flow buckets each install by a random per-install ID. There is no documented rollout support for GitHub Releases or a plain static host. With GitHub, the practical substitutes are:
1. Ship to the **beta channel** first (`-c beta` + `--pre`) for a few days.
2. Promote by packing the same version for `win` once crash rates look healthy.
3. Keep the kill switch ready to block a bad version.

## Tauri 2 updater

1. Add the plugins:

   Not run — check before use.
   ```bash
   npm run tauri add updater
   npm run tauri add process        # for relaunch()
   ```
2. Generate the update-signing key and **back it up offline**:

   Not run — check before use.
   ```bash
   npm run tauri signer generate -- -w ~/.tauri/myutility.key
   ```
   If you lose it, existing installs can never update again. This key is not your Authenticode certificate; both are needed. Store the private key and its password in a password manager and as CI secrets — never in the repo.
3. `src-tauri/tauri.conf.json`:

   Not run — check before use.
   ```json
   {
     "bundle": {
       "createUpdaterArtifacts": true,
       "windows": { "signCommand": "artifact-signing-cli -e https://eus.codesigning.azure.net -a myacct -c myprofile -d \"My Utility\" %1" }
     },
     "plugins": {
       "updater": {
         "pubkey": "<contents of myutility.key.pub>",
         "endpoints": [
           "https://github.com/YourCompany/MyUtility/releases/latest/download/latest.json"
         ],
         "windows": { "installMode": "passive" }
       }
     }
   }
   ```
   - The endpoint can be templated, e.g. `https://releases.example.com/{{target}}/{{arch}}/{{current_version}}`. A dynamic server returns **HTTP 204** when there's no update, or 200 with a JSON body for one platform.
   - `installMode` is `passive` (the default, a small progress window), `basicUi`, or `quiet`. Use `quiet` only for per-user installs or apps that are already admin.
   - Several `endpoints` are tried in order — add a CDN mirror as a fallback.
4. Capabilities (`src-tauri/capabilities/default.json`): add the updater and process permissions. The usual identifiers are `updater:default` and `process:allow-restart`, but these are **unverified** here; copy them from the plugin pages.
5. CI sets `TAURI_SIGNING_PRIVATE_KEY` (the key content or a path) and, optionally, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` as secrets. `.env` files are **not** read.

The static `latest.json` (what `tauri-action` uploads for you):

Not run — check before use.
```json
{
  "version": "1.2.0",
  "notes": "Faster profile switching. Fixed tray icon on dark taskbar.",
  "pub_date": "2026-11-27T12:00:00Z",
  "platforms": {
    "windows-x86_64": {
      "signature": "<the CONTENTS of MyUtility_1.2.0_x64-setup.exe.sig>",
      "url": "https://github.com/YourCompany/MyUtility/releases/download/v1.2.0/MyUtility_1.2.0_x64-setup.exe"
    }
  }
}
```
Tauri validates the **whole** file. One incomplete platform entry breaks updates on every platform. Other platform keys follow the `OS-ARCH` pattern, e.g. `darwin-aarch64`, `darwin-x86_64`, `linux-x86_64` (macOS updates use the `.app.tar.gz`, Linux the AppImage — see [[macOS and Linux Packaging Basics]]).

Front end (TypeScript). Not run — check before use.
```ts
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';

export async function checkForUpdate(ui: { progress(p: number): void; ready(v: string): Promise<boolean> }) {
  const update = await check();
  if (!update) return;
  let total = 0, done = 0;
  await update.download(ev => {               // download now, install on user's say-so
    if (ev.event === 'Started') total = ev.data.contentLength ?? 0;
    if (ev.event === 'Progress') { done += ev.data.chunkLength; ui.progress(total ? done / total : 0); }
  });
  if (await ui.ready(update.version)) {
    await update.install();                   // on Windows the installer takes over and the app exits
    await relaunch();
  }
}
```
The split `download()` / `install()` methods, alongside `downloadAndInstall()`, are from the plugin's JS API (unverified on this pass; `downloadAndInstall` with Started/Progress/Finished events is confirmed). In CI, `tauri-apps/tauri-action@v1` builds, signs and uploads `latest.json`. In v1 the input `includeUpdaterJson` was **renamed `uploadUpdaterJson`** (default `true`). See [[Desktop Testing Crash Reporting and CI]].

You can also check from Rust (`tauri_plugin_updater::UpdaterExt`, `app.updater()?.check().await?`) — useful for a background check in a tray app without a visible window (API shape **unverified** for 2.12).

## Electron
- **electron-updater** with an NSIS target: `autoUpdater.checkForUpdatesAndNotify()` (standard usage, not re-verified this session).
  - The update must pass `Get-AuthenticodeSignature`, and the expected publisher name is written into `app-update.yml`.
  - **Changing your signing identity (e.g. OV cert to Artifact Signing) can break updates** unless you plan the publisher name change and ship a bridging release.
  - Differential download uses the `.blockmap` files electron-builder uploads; keep them next to the installer.
  - Events to wire: `update-available`, `download-progress`, `update-downloaded` → show "Restart to update" and call `autoUpdater.quitAndInstall()` only when the user agrees.
- **update-electron-app**: `require('update-electron-app')()` checks at startup and every 10 minutes. It uses update.electronjs.org (a public GitHub repo plus GitHub Releases), or your own static storage via `UpdateSourceType.StaticStorage`. Under the hood it drives Electron's built-in `autoUpdater` (Squirrel.Windows on Windows, Squirrel.Mac on macOS), so the app must be packaged with Squirrel (Electron Forge's Squirrel maker) and, on macOS, code-signed.

| | electron-updater | update-electron-app |
|---|---|---|
| Installer | electron-builder NSIS (also AppImage, DMG/zip) | Electron Forge Squirrel.Windows / zip on Mac |
| Hosting | GitHub (public/private), S3, generic | update.electronjs.org (public repos) or static storage |
| Deltas | NSIS differential (blockmap) | Squirrel deltas |
| Linux | AppImage supported | No |
| Effort | Config in `electron-builder.yml` | One line |

Electron releases a new major roughly every 8 weeks and supports the latest three (43, 44, 45 as of 2026-11-24). An updater that can't reach users within a couple of majors leaves them on an unsupported Chromium — keep the update path healthy.

## macOS and Linux in brief
- **macOS:** Velopack updates macOS apps too (it packs `.pkg` installers and handles notarized bundles; see `--signAppIdentity` / `--notaryProfile` in [[macOS and Linux Packaging Basics]]). Native/other stacks use **Sparkle 2**: an `appcast.xml` feed, EdDSA keys from Sparkle's `generate_keys`, `SUPublicEDKey` in `Info.plist`, and every update notarized. Apps from the Mac App Store are updated by the store.
- **Linux:** Flathub apps are updated by GNOME Software/KDE Discover/`flatpak update` — don't self-update inside a Flatpak. AppImages can carry update information for **AppImageUpdate** (zsync), or use Velopack/Tauri/electron-updater's AppImage support. `.deb`/`.rpm` should update through a repository (apt/dnf), not an in-app updater.

## Update UX rules
- **Check** on launch (after a delay) and every 4 to 12 hours for tray apps. **Download** in the background. **Apply** on the next restart, on quit, or when the user clicks "Restart to update".
- **Never** restart a gaming utility mid-game or a notes app mid-edit. Defer with `SHQueryUserNotificationState` and your own "dirty" flags.
- Show "What's new" after an update: short, human, with a link to the full changelog.
- **Channels**: `stable` and `beta`. Let users opt into beta in Settings. Allow downgrade when they opt out.
- **Staged rollout**: with Velopack this means Flow's tiered rollout, otherwise beta-first plus a kill switch.
- **Kill switch**: a remote JSON flag that can block a bad version or force a minimum version.
- **Recovery path**: the "Download latest installer" link always works, even if the updater is broken.
- **No modal nags.** One badge, one menu item, one card. Don't ask more than once per version per day.
- **Tell the truth about size and time** for big updates ("42 MB, about a minute").
- **Never update silently into a paid tier change or new telemetry.** Changes to privacy or price need an explicit prompt (see [[Post-Launch Updates and Pricing Changes]]).
- **Respect** metered connections and enterprise policy. A registry value can disable auto-update:

  Not run — check before use.
  ```csharp
  static class UpdatePolicy
  {
      public static bool DisabledByAdmin()
      {
          using var k = Microsoft.Win32.Registry.LocalMachine.OpenSubKey(@"Software\Policies\YourCompany\MyUtility");
          return k?.GetValue("DisableAutoUpdate") is int v && v == 1;
      }
  }
  ```
- Offer a `--check-update` CLI flag for support and testing.

## Testing updates (do this before every release)
1. On a clean VM, install **N-1** from its real Setup.exe.
2. Publish N to a **test channel** (e.g. `-c test`) or a staging repo, and point a test build at it.
3. Check that the update is found, downloads with progress, applies on restart, and that settings, the Run key and associations survive.
4. Kill the process mid-download and relaunch. It should recover and re-download.
5. Disconnect the network and confirm there are no error dialogs and the app works offline.
6. Install **N-5** and update straight to N. The full package should be used when the delta chain is too long (`MaximumDeltasBeforeFallback`).
7. Flip the beta toggle on and off. The downgrade path should work.
8. Start a fullscreen game (or any D3D fullscreen app) with an update ready, click "Restart to update" from a hotkey: it must defer.
9. Tauri: tamper one byte of the installer on your test host — the updater must refuse it with a signature error.

## Quick reference

| Task | Velopack | Tauri | Electron (electron-updater) |
|---|---|---|---|
| Check | `await mgr.CheckForUpdatesAsync()` | `await check()` | `autoUpdater.checkForUpdates()` |
| Download | `await mgr.DownloadUpdatesAsync(info, p => …)` | `await update.download(ev => …)` | automatic (`autoDownload`) or `downloadUpdate()` |
| Apply now | `mgr.ApplyUpdatesAndRestart(info.TargetFullRelease)` | `await update.install(); await relaunch()` | `autoUpdater.quitAndInstall()` |
| Apply on quit | `mgr.WaitExitThenApplyUpdates(asset, silent: true, restart: false)` | — (install on next prompt) | `autoInstallOnAppQuit = true` |
| Channel | `UpdateOptions.ExplicitChannel = "beta"` + `vpk pack -c beta` | separate endpoint/JSON | `channel: beta` / `allowPrerelease` |
| Release notes | `info.TargetFullRelease.NotesMarkdown` | `update.body` (**unverified** name) | `info.releaseNotes` |
| Is managed? | `mgr.IsInstalled` | n/a | `app.isPackaged` |
| Logs | `%LocalAppData%\velopack\velopack_{appid}.log` | your app log | `electron-log` |

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `CheckForUpdatesAsync` always null in dev | Running from Visual Studio, not installed (`IsInstalled == false`) | Install via Setup.exe on a VM, or guard with `IsInstalled` as above |
| Always "up to date" when installed | Packed with a different channel than the app checks, or feed `releases.<channel>.json` missing | Match `-c` and `ExplicitChannel`; upload the json with the packages |
| Updates always download the full package | No delta was built, because the previous release wasn't in `Releases/` when you packed | `vpk download github` before `vpk pack` in CI |
| Delta built with an old `vpk` won't apply | bsdiff fallback removed in 1.2.158 (zstd only) | Pack all releases with ≥ 1.2.158; old users fall back to the full package |
| Check fails intermittently with HTTP 403/429 | GitHub's unauthenticated API limit (60/h per IP), common behind shared NAT | Check less often, host the feed on a CDN (`UpdateManager("https://cdn.example.com/myutility")`), or use Velopack Flow. Never embed a personal access token in the app |
| Beta users can't go back to stable | Stable version is "lower" than their beta | `AllowVersionDowngrade = true` when switching channel |
| Update applied but app didn't restart | `WaitExitThenApplyUpdates(..., restart: false)` on quit (intended) | Expected. The next launch runs the new version |
| Update installs but the app crashes on start | New build broken on clean machines (missing runtime, trimming) | Smoke-test the *installed* build in CI. Kill-switch the version and ship a fix. Velopack 1.3 restores the previous version if the update itself fails |
| Update fails because files are locked | A helper process, tray child or Explorer shell extension still holds a dll | Exit helpers before `ApplyUpdates…`; handle a `--quit` signal; avoid shell extensions in `current\` |
| Run key points to old version | Run value pointed into a versioned folder | Point it at the root stub (see [[Packaging and Installers]]) |
| Defender quarantines the update | New hash, unsigned helper, packer | Sign every file; submit the false positive — [[Antivirus False Positives]] |
| Tauri: "signature verification failed" | `latest.json` has the `.sig` *path* instead of its contents, or the pubkey doesn't match the private key | Paste the file contents. Regenerate only if the key was never shipped |
| Tauri: no platform updates at all | One malformed platform entry in `latest.json` | Validate the whole JSON. Let `tauri-action` generate it |
| Tauri: build has no `.sig` files | `createUpdaterArtifacts` false or `TAURI_SIGNING_PRIVATE_KEY` not set in CI | Set both; check the CI log for "Signing" |
| electron-updater refuses an update | Publisher name changed after a certificate change | Ship a bridging release that lists both names, then switch |
| electron-updater: "Cannot find latest.yml" | `latest.yml` not uploaded with the release, or private repo without token | Let electron-builder `--publish always` upload it; use a generic provider for private hosting |
| macOS update "is damaged and can't be opened" | Update bundle not notarized/stapled, or quarantine on an unsigned bundle | Notarize and staple every release — [[macOS and Linux Packaging Basics]] |

## Worked example
**Goal:** prove a game-launcher tray app updates from 1.4.0 to 1.4.1 on your own PC before any user sees 1.4.1, then ship it to the beta channel first. Uses the `UpdateService` above; only the feed changes.

**Step 1 — build two versions into a local feed folder.** Velopack can read a plain directory as a feed, so no GitHub release is needed for the test.

Not run — check before use.
```powershell
$feed = "C:\vpk-feed"
foreach ($v in "1.4.0", "1.4.1") {
  dotnet publish src\GameLauncher.App -c Release -r win-x64 --self-contained -o "publish\$v" -p:Version=$v
  vpk pack --packId GameLauncher --packVersion $v --packDir "publish\$v" `
           --mainExe GameLauncher.exe --outputDir $feed --channel beta `
           --releaseNotes "notes\$v.md"
}
```

**Step 2 — point a test build at the folder.** Read the feed location from an environment variable so release builds never ship with a test path.

Not run — check before use.
```csharp
// In UpdateService constructor
var feed = Environment.GetEnvironmentVariable("GAMELAUNCHER_UPDATE_FEED"); // e.g. C:\vpk-feed
_mgr = feed is { Length: > 0 }
    ? new UpdateManager(feed, new UpdateOptions { ExplicitChannel = "beta" })
    : new UpdateManager(new GithubSource(RepoUrl, accessToken: null, prerelease: false),
                        new UpdateOptions { ExplicitChannel = _settings.Current.BetaUpdates ? "beta" : "stable" });
```

**Step 3 — install 1.4.0 from `C:\vpk-feed\GameLauncher-beta-Setup.exe`,** set the variable, start the app, and watch the log: check after 2 minutes → download progress 0–100 → state `ReadyToApply`. Launch a fullscreen game from it: the tray badge appears but nothing restarts. Quit from the tray: `WaitExitThenApplyUpdates` runs, the app restarts on 1.4.1 and shows "What's new" from `notes\1.4.1.md`.

**Step 4 — confirm a delta was used.** The feed should contain a delta package for 1.4.1 next to the full one (exact file name pattern **unverified**; look for `-delta` in the name); Velopack's own log (see [[Packaging and Installers]]) shows whether it applied the delta or fell back to the full package.

**Step 5 — ship beta, then stable.** Publish 1.4.1 to the `beta` channel on GitHub Releases, wait 48–72 hours with the kill switch ready (`minimumVersion` unchanged, `blockedVersions: []`), then pack the same build for `stable`. If beta users report a regression, add `"1.4.1"` to `blockedVersions` so stable clients skip it.

**Notes / markdown app variant:** never apply while a note has unsaved edits. Add the dirty flag to the "can apply now" check and apply only after every open note is saved; after the restart, reopen the same notes and cursor positions. If the notes are encrypted, the restart must re-prompt for the passphrase, not reuse a cached key.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Invisible updates | Downloads in the background at low priority, applies on next launch or after the user agrees; never interrupts a fullscreen game, a recording or unsaved work |
| Integrity | Every update package is verified before it is applied (Velopack/Authenticode, Tauri minisign key, electron-updater signature/hash); no "download exe to %TEMP% and run it" code anywhere |
| Deltas | Delta packages are produced every release and used by N-1 installs; the full package is the fallback |
| Channels | Stable and beta (and per-architecture) channels never cross; switching channel is an explicit user action |
| Control | A hosted policy file gives a kill switch, a minimum version and a staged rollout percentage ([[Desktop App Release Checklist]]) |
| Recovery | A failed or interrupted update leaves the previous version runnable; the log says why; the manual installer URL always works |
| Honesty | "What's new" is shown once after an update, in human words; users can see the current version and channel in About |
| Testing | N-1 → N and oldest-supported → N updates are tested on a clean VM every release, per architecture and per OS |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Recommending Squirrel.Windows or ClickOnce for a new .NET 10 app | Velopack (actively maintained, deltas, cross-platform) or MSIX/Store |
| Writing a custom updater with `HttpClient` + `Process.Start` | Use a framework updater that verifies signatures; a custom one is a supply-chain risk and an AV trigger |
| Checking for updates synchronously at start-up | Check after first render, in the background, with jitter |
| Restarting the app to apply an update without asking | Apply on exit/next launch, or ask with "Restart now / Later" |
| Forgetting the Tauri updater private key backup | Without it no existing install can update; store it offline twice |
| Publishing one feed for x64 and Arm64 | Separate channels/feeds per architecture ([[Windows on ARM64 for Desktop Apps]]) |
| Building a self-updater into a Flatpak/Snap/Store build | Let the store update; disable the in-app updater for those channels |
| Treating "rollback" as pushing an older version | Ship forward with a higher version; downgrades only as a tested emergency path |

## Pitfalls
- Shipping without `IsInstalled` guard → dev builds and portable zips try to update and log errors.
- Embedding a GitHub token "to avoid rate limits" → it leaks. Use a CDN instead.
- Changing `packId`, Tauri identifier or the signing identity without a bridging release → users stranded on the old version.
- Losing the Tauri updater private key → no way to update existing installs, ever. Back it up twice, offline.
- Restarting to update from a timer → users lose game sessions or unsaved edits. Always defer and apply on quit.
- Kill switch that fails **closed** → a CDN outage locks every user out.
- Overwriting a release asset after publishing → hash mismatches for winget, Store EXE listings and the updater.
- Removing old full packages from the feed too early → users several versions behind can't update.
- Relying only on `OnRestarted` for "What's new" → missed when the update applied on exit or next start.

## Key takeaways
- C#/.NET: **Velopack** with the verified API (`GithubSource`, `UpdateOptions.ExplicitChannel`, `DownloadUpdatesAsync` with 0-100 progress, `TargetFullRelease`, `NotesMarkdown`, `WaitExitThenApplyUpdates` on quit). Tauri: the **built-in updater** (guard the private key). Electron: **electron-updater**.
- Guard with `IsInstalled` so dev builds don't try to update. Defer during fullscreen apps with `SHQueryUserNotificationState`.
- Squirrel is legacy, so migrate to Velopack (it migrates existing installs).
- The updater trusts a signing identity. Plan certificate changes, because they can strand users.
- Percentage rollouts in Velopack need Flow. Otherwise use beta-first plus a kill switch.
- Download quietly, apply politely, and always keep a manual escape hatch.

## Feature ideas to reuse
- An "Update ready" badge on the tray icon instead of a modal.
- A changelog rendered from bundled Markdown (or `NotesMarkdown`, or the GitHub release body) inside the app.
- A `--check-update` CLI flag for power users and testing.
- A "Get beta updates" toggle with an honest description and an automatic downgrade path.
- A remote kill-switch JSON that can also carry a one-line banner message, e.g. "Known issue with game X, fix coming".
- "Update on quit" as the default for tray apps, so users never see an update interrupt them.
- An admin policy key (`DisableAutoUpdate`) documented on your IT/enterprise page.

## FAQ
**Velopack, MSIX or Store updates for a new .NET utility?** Velopack for a direct-download app; Store updates if you also list there (the Store copy updates itself, don't run Velopack inside it). Detail in [[Packaging and Installers]].

**How often should the app check?** About 2 minutes after launch, then every 4–12 hours. Tray apps that run for days need the periodic check; on-demand apps can check once per start.

**Can I force users onto a new version?** Use the kill switch's minimum version for security fixes only, and still let users finish what they're doing. Forced restarts mid-game cost more goodwill than they save.

**Do I need a GitHub token to avoid rate limits?** No, and never embed one. Anonymous checks every few hours from each install are fine for a small app; move the feed to a CDN or static host if you outgrow it.

**What breaks updates most often?** Changing the pack ID, the Tauri identifier or the signing identity without a bridge release, and overwriting published assets. See the pitfalls above and [[Code Signing and SmartScreen]].

**How do I roll back a bad release?** Velopack has no automatic rollback on 1.2; publish a higher version with the old code (for example 1.4.2 = 1.4.0) and block the bad version in the kill switch. The 1.3 prerelease restores the previous version if an update fails to apply (**unverified** in production use).

**Should updates be signed separately from Authenticode?** Tauri requires its own updater signature; Velopack and electron-updater rely on HTTPS plus Authenticode checks. The wider trust model is in [[Secure Auto-Update and Supply-Chain Safety]].

**Does the app need admin rights to update?** Not with a per-user Velopack install in `%LocalAppData%`. Per-machine installs need elevation for every update, which is one reason this section defaults to per-user.

## Unverified / changes fast
- Velopack 1.3 is a prerelease; the name of the new release-notes member on `UpdateManager` is unverified. Stable is 1.2.161 as of 2026-11-27.
- Whether Velopack depends on `NuGet.Versioning` (used in the kill-switch sample).
- Tauri updater: capability identifiers (`updater:default`, `process:allow-restart`), split `download()`/`install()` JS methods, Rust `UpdaterExt` API shape, `update.body` field name.
- electron-updater config details for v27+; update.electronjs.org limits.
- Sparkle 2 current version and exact key-tool names; AppImageUpdate status.
- Velopack Flow pricing and tiered-rollout behaviour.
- Versions (Tauri 2.12.7, Electron 45.5.0 with 43–45 supported) change every few weeks.

## Real-world references
- [[Postmortems - Supply Chain and Update Failures]] — the CrowdStrike channel-file outage (2024-07-19) and hijacked updaters such as Notepad++'s: why staged rollouts, kill switches and signed feeds matter.
- [[Reference Repos - Windows Desktop Apps]] — how PowerToys, ShareX and others ship and check updates.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — update channels and rollout choices in shipped apps.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] and [[Template - WPF Tray Utility]] — Build Kit templates the `UpdateService` slots into.
- [[Errors and Fixes - Git, CI and Windows Packaging]] — feed, hash and release-asset errors.
- Velopack C# getting started: https://docs.velopack.io/getting-started/csharp
- Tauri 2 updater plugin: https://v2.tauri.app/plugin/updater/
- App Installer file updates (MSIX): https://learn.microsoft.com/en-us/windows/msix/app-installer/app-installer-file-overview

## Sources
- https://docs.velopack.io/getting-started/csharp
- https://docs.velopack.io/migrating/squirrel
- https://docs.velopack.io/reference/cs/Velopack/UpdateManager
- https://docs.velopack.io/reference/cs/Velopack/UpdateInfo — `TargetFullRelease`, `IsDowngrade`, `BaseRelease`, `DeltasToTarget` (checked 2026-11)
- https://docs.velopack.io/reference/cs/Velopack/VelopackAsset — `NotesMarkdown`, `NotesHTML`, `SHA256`, `Size` (checked 2026-11)
- https://docs.velopack.io/reference/cs/Velopack.Sources/GithubSource
- https://docs.velopack.io/reference/cs/Velopack/UpdateOptions
- https://docs.velopack.io/reference/cs/Velopack/VelopackApp
- https://docs.velopack.io/packaging/deltas
- https://docs.velopack.io/reference/cli/content/vpk-windows — `vpk download`/`upload` providers (checked 2026-11)
- https://docs.velopack.io/distributing/Flow/tiered-rollout
- https://docs.velopack.io/distributing/github-actions
- https://github.com/velopack/velopack/releases — 1.2.161 stable; 1.3.39 prerelease: delta progress, restore on failed update, release notes on UpdateManager; 1.2.158 bsdiff removed (checked 2026-11)
- https://www.GitHub.com/clowd/Clowd.Squirrel
- https://v2.tauri.app/plugin/updater/
- https://v2.tauri.app/distribute/sign/windows/
- https://v2.tauri.app/release/ — tauri 2.12.7 / CLI 2.12.6 on 18 Nov 2026 (checked 2026-11)
- https://github.com/tauri-apps/tauri-action
- https://github.com/tauri-apps/tauri-action/releases
- https://learn.microsoft.com/en-us/windows/win32/api/shellapi/ne-shellapi-query_user_notification_state
- https://www.electronjs.org/docs/latest/tutorial/updates
- https://www.electron.build/docs/features/code-signing/code-signing-win
- https://releases.electronjs.org/ — Electron 45.5.0 (24 Nov 2026); 43/44/45 stable lines (checked 2026-11)
- https://sparkle-project.org/documentation/ — Sparkle appcast and EdDSA signing (not re-fetched this pass)

## Related
- [[Packaging and Installers]] — `vpk pack`, channels, install layout
- [[Code Signing and SmartScreen]] — the identity the updater trusts
- [[Secure Auto-Update and Supply-Chain Safety]] — threat model for updaters
- [[Desktop Testing Crash Reporting and CI]] — release pipeline that feeds the feed
- [[macOS and Linux Packaging Basics]] — Sparkle, notarized updates, AppImage, Flatpak
- [[Cross-Platform Desktop Frameworks Compared]]
- [[Notifications Settings Logging and System Integration]] — toasts and quiet hours
- [[Antivirus False Positives]]
- [[Post-Launch Updates and Pricing Changes]]
- [[Desktop App Release Checklist]]
- [[Desktop App Engineering MOC]]
