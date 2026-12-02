---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, release-checklist]
source: claude-chat
cssclasses: [sec-desktop]
type: checklist
summary: "Copy-paste release checklist for a signed, auto-updating Windows desktop app (Velopack/Tauri/Electron): one-time setup, every-release build/sign/scan/test/distribute steps, winget and Store items, optional macOS/Linux steps, and a bad-release runbook."
use-when: ["opening a release issue for a new version", "setting up identifiers and signing before v1.0", "checking a build before publishing to GitHub, winget or the Store", "a release went bad and you need the rollback steps"]
stack: [windows, dotnet, velopack, tauri, electron, github-actions, winget, msix]
level: intermediate
verified: 2026-12-01
---

# Desktop App Release Checklist

> [!summary] TL;DR
> - **Before v1:** fix identifiers forever (`packId`, AppId, winget `PackageIdentifier`, MSIX identity, protocol name, exe name, data folder) and the signing identity. Changing them later strands users or resets reputation.
> - **Every release:** version bump → CI green → tag → sign + verify → clean-VM install/upgrade/uninstall → AV scan → publish to GitHub, winget, Store, website → watch crashes for 48 h.
> - **Always test N-1 → N updates** and check a delta was produced.
> - **Keep a rollback route ready** (kill switch, unpublish release, permanent manual installer URL). Rolling back means shipping forward with a higher version.
> - **Diary renewals:** OV certs ≤ 460 days, Artifact Signing identity validation expiry, domain, Store/Apple accounts.

Copy this list into each release issue. Items link to the detailed notes. Business and marketing launch steps are in [[Indie Dev Playbook]], [[Launch Plan Template]] and [[Monetisation and Payments]]. The first time through, follow [[From Zero to Shipped Walkthrough]], which does every one-time item below in order.

## Use this note when
- You are cutting any release, including betas.
- You are preparing for v1.0 and want the one-time setup done right.
- A release has gone wrong and you need the runbook.

Read something else when:
- You need the *how* of signing → [[Code Signing and SmartScreen]]; of packaging → [[Packaging and Installers]]; of updates → [[Auto-Update Options]].
- You need versioning and changelog conventions → [[Versioning, Changelogs and Release Notes]].
- You need the CI workflow itself → [[Desktop Testing Crash Reporting and CI]].

## Release flow at a glance

```mermaid
flowchart LR
    A[Freeze + version bump] --> B[CI green on main]
    B --> C[Tag vX.Y.Z]
    C --> D[release.yml:<br/>test, publish, sign,<br/>verify, upload]
    D --> E[Clean-VM checks:<br/>install, upgrade N-1,<br/>uninstall]
    E --> F[AV scan +<br/>VirusTotal]
    F --> G{All good?}
    G -- yes --> H[Publish: winget PR,<br/>Store URL, website]
    G -- no --> I[Delete release /<br/>pull feed, fix, new patch tag]
    H --> J[Watch 48 h:<br/>crashes, support, AV]
```

GitHub releases made by `vpk upload github` without `--publish` stay as **drafts**. If you want a manual gate before customers can update, upload as a draft, run the clean-VM checks against the draft assets, then publish. Otherwise use the `release` environment's required reviewer in the workflow.

## One-time setup (before v1.0)

**Identity and signing**
- [ ] Signing identity chosen and working: Artifact Signing (US/CA individual, or an organisation in a supported country) **or** OV cert in a cloud HSM. → [[Code Signing and SmartScreen]]
- [ ] Artifact Signing: paid Azure subscription (not free/trial/sponsored), `Microsoft.CodeSigning` registered, identity validation **Completed**, Public Trust profile active.
- [ ] Certificate/identity renewal dates in your calendar, 60 days ahead (OV ≤ 460 days. Artifact Signing identity validation expiry — renewal and signing stop if it lapses).
- [ ] GitHub `release` environment created, the federated credential subject matches it, and the secrets are on the environment.
- [ ] `signing/metadata.json` committed, with the endpoint matching the account's region.
- [ ] Timestamp server reachable from CI (`curl http://timestamp.acs.microsoft.com` returns 200).

**Identifiers (never change after v1)**
- [ ] Stable app identifiers fixed forever: `packId`, `AppId` GUID, winget `PackageIdentifier`, MSIX identity, single-instance key, URL protocol name, AppUserModelID for toasts.
- [ ] Exe name and `AssemblyName` fixed. The Run key, shortcuts and `--mainExe` all depend on it.
- [ ] Data folder fixed: `%LOCALAPPDATA%\YourCompany\MyUtility` (never inside the Velopack install folder). → [[Local Data Storage and Encryption]], [[Windows Paths Registry and Protocol Handlers Reference]]
- [ ] Publisher name on the certificate decided and identical everywhere (installer, Add/Remove Programs, winget `Publisher`, MSIX `Publisher`).

**Updates and recovery**
- [ ] Updater configured, with a **backup of its signing key** (Tauri) stored offline. → [[Auto-Update Options]]
- [ ] Kill-switch / minimum-version JSON hosted, and the app reads it.
- [ ] A permanent "download the latest installer" URL that works even if the updater breaks.
- [ ] Update test procedure (N-1 snapshot on the VM) documented.
- [ ] Rollback drill done once on the VM (unpublish a test release, confirm the feed falls back).

**Legal, support and listings**
- [ ] Privacy policy + EULA URLs live. Store listing reserved (free registration). → [[Packaging and Installers]]
- [ ] Crash reporting project + symbol upload. Telemetry consent screen. → [[Desktop Testing Crash Reporting and CI]]
- [ ] Support email, "Copy diagnostics" button, log folder button.
- [ ] Public AV FAQ page with hashes and the publisher name. → [[Antivirus False Positives]]
- [ ] First winget manifest created by hand with `wingetcreate new`, validated with `winget validate`, and tested with `.\Tools\SandboxTest.ps1` from the winget-pkgs repo.
- [ ] Installer supports a **silent, non-interactive** install and uninstall for both admin and non-admin users (winget requirement).
- [ ] Installer URL is direct HTTPS from your own release location (no redirectors, no URL shorteners) — winget rejects indirect URLs.

**Test infrastructure**
- [ ] Test VM with snapshots "clean" and "N-1 installed", a standard user, and a unicode-named user. Windows 11 Home: VMware Workstation Pro or VirtualBox 7 with the evaluation ISO. → [[Desktop Testing Crash Reporting and CI]]
- [ ] One VM snapshot with **Smart App Control on** (only possible on a clean install).
- [ ] `--smoke-test` mode in the app, run by CI on the published exe.

## Every release

**Build & version**
- [ ] Version bumped (SemVer) in one place, and stamped into the exe version resource, installer, update feed and Sentry `Release`.
- [ ] Prerelease tags (`v1.3.0-beta.1`) go to the `beta` channel only.
- [ ] CHANGELOG / release notes written for humans (`docs/release-notes/<version>.md`, fed to `--releaseNotes`). → [[Versioning, Changelogs and Release Notes]]
- [ ] CI green: unit tests, smoke test (`--smoke-test`), install/upgrade/uninstall test.
- [ ] Settings/database migrations for this version have a unit test that loads a file from the previous version.
- [ ] `global.json` SDK and the `vpk` tool version are unchanged, or changed on purpose. `vpk` equals the Velopack NuGet version.
- [ ] Target runtime still supported (.NET 10 LTS until 2028-11-14; .NET 8 and 9 ended 2026-11-10). Windows App SDK on the current 2.x patch if you use it.

**Signing & security**
- [ ] Every shipped `.exe`/`.dll`, Setup.exe, the uninstaller and update packages are **signed and timestamped**. The CI signature check passed.
- [ ] Spot check by hand: Setup.exe > Properties > Digital Signatures shows the right publisher and a timestamp.
- [ ] Dependencies updated. No known-vulnerable packages (`dotnet list package --vulnerable`, `cargo audit`, `npm audit`).
- [ ] No secrets, test keys or debug endpoints in the build.
- [ ] Electron only: fuses set, context isolation on, no `nodeIntegration` in remote content.
- [ ] Tauri only: capabilities list only the permissions this version needs.
- [ ] IPC endpoints (pipes, helper commands, deep links) still validate input; nothing new accepts arbitrary paths or commands. → [[IPC and Background Workers]]

**Antivirus & reputation** → [[Antivirus False Positives]]
- [ ] Installer + main exe scanned on VirusTotal. Detections noted.
- [ ] Any Defender detection submitted to WDSI before announcing.
- [ ] No single-file self-extractor, no UPX, no WinRing0 or other blocklisted driver.
- [ ] Shipped-file list diffed against the last release (no surprise native DLLs).

**Behaviour checks** (standard user, clean VM)
- [ ] Fresh install works without admin (unless it is a per-machine product by design).
- [ ] Downloaded **through Edge**, so SmartScreen and Mark-of-the-Web behave as they do for customers.
- [ ] Upgrade from the previous version keeps settings. Migrations ran.
- [ ] Upgrade from N-5 (or the oldest supported version) still works, or the kill switch forces a full reinstall path.
- [ ] Uninstall removes the app, Run key, file associations and protocol handlers. It asks before deleting user data.
- [ ] Tray icon: correct on light/dark taskbar, 100–200% DPI. Quit really quits.
- [ ] Start-with-Windows toggle works both ways. Single instance forwards args. Hotkey conflict message shows.
- [ ] Deep link / protocol handler opens the running instance and ignores malformed input. → [[Windows Paths Registry and Protocol Handlers Reference]]
- [ ] Toasts appear (and you're not elevated). Clicking them routes correctly.
- [ ] Light/dark/high contrast. Mica fallback with transparency off. Mixed-DPI monitors.
- [ ] Gaming utility: no prompts or restarts while a fullscreen game runs.
- [ ] Apps with sensitive data (authenticator, encrypted notes): data backup created, auto-lock works, copied secrets clear from the clipboard, window hidden from capture if that feature is on.
- [ ] Keyboard-only navigation and screen-reader names on main flows. → [[Accessibility Checklist]], [[Accessibility for Desktop Apps]]
- [ ] Accessibility Insights for Windows FastPass run on the main window and Settings. No new failures.
- [ ] New strings translated, or deliberately shipped in English. Pseudo-localised build shows no clipped text. → [[Localisation for Desktop Apps]]
- [ ] Idle CPU near zero and memory flat after an hour in the tray. → [[Desktop Testing Crash Reporting and CI]]

**Distribution**
- [ ] GitHub/website release published with Setup.exe, portable zip, SHA256s, release notes.
- [ ] Update feed live. A test install on N-1 actually updates, and a **delta** package was produced (otherwise the previous release wasn't downloaded before packing).
- [ ] winget manifest PR (`wingetcreate update`) submitted: one package version per PR, `InstallerSha256` matches, path is `manifests/<letter>/<Publisher>/<App>/<version>`.
- [ ] winget PR labels watched until `Validation-Completed`. Respond to `Needs-Author-Feedback` within **10 days** or the bot closes the PR.
- [ ] Store submission updated (MSIX upload, or a **new versioned URL** for EXE/MSI. Never overwrite the old binary).
- [ ] Website download links and "What's new" page updated.
- [ ] AV FAQ page updated with the new hashes.

**After release (48 h)**
- [ ] Crash-free sessions/users at or above the previous release. No new top crash.
- [ ] Support inbox and reviews checked for SmartScreen/AV complaints.
- [ ] Published files re-scanned (cloud verdicts change in the first days).
- [ ] Ready to pull the release: revert the update feed to N-1 or flip the kill switch.
- [ ] Update adoption checked (how many users reached the new version).

## Optional: macOS and Linux builds
Only if you ship cross-platform (Tauri, Electron, Avalonia). Details in [[macOS and Linux Packaging Basics]] and [[Cross-Platform Desktop Frameworks Compared]].
- [ ] macOS: signed with **Developer ID Application** (and Developer ID Installer for `.pkg`), hardened runtime on, **notarized** with `notarytool`, ticket **stapled** to the DMG/app.
- [ ] macOS: first launch from a downloaded DMG on a clean Mac shows no Gatekeeper block.
- [ ] macOS: universal (arm64 + x64) or separate builds published, update feed lists both.
- [ ] Linux: AppImage runs on an older distro (glibc baseline), or Flatpak manifest builds on Flathub CI.
- [ ] Linux: `.desktop` file and icon installed; protocol handler registered via `x-scheme-handler` if used.
- [ ] Velopack cross-platform: `vpk pack` run per OS (`--azureTrustedSignFile` works off Windows from Velopack 1.3; MSI still needs Windows).
- [ ] Apple Developer Program renewal date in the calendar.

## Bad-release runbook

| Situation | Do this |
|---|---|
| Crash on start for many users | Flip the kill switch / raise the minimum version, or **unpublish the GitHub release** so the feed falls back to N-1 (an inference from how `GithubSource` reads published releases; test it once on the VM before you rely on it). Then ship a patch with a higher version. Never re-use a version number |
| Data-loss bug (settings or user data) | Same as above, plus tell users where the automatic backup is. This is why backups and migrations get tests |
| Defender detects the new build | Pause announcements, submit to WDSI, keep the previous version as the download link until it clears |
| Update loop or update fails | Check the Velopack log (`%LocalAppData%\velopack\velopack_{appid}.log`). Point users at the manual installer |
| Signing broke mid-release | Don't publish an unsigned build "just this once". Fix signing and re-run the tag workflow |
| Artifact Signing identity validation expired | Signing stops. Create a new validation, link it to the profile, re-run. Ship from the old build until then |
| OV certificate expired | Already-timestamped files stay valid; new builds can't be signed. Renew (same subject if possible) and re-run |
| SmartScreen warnings jumped after a cert change | Expected with a new identity. Point users at the Store and winget listings while reputation rebuilds |
| winget PR rejected (`Binary-Validation-Error`) | Treat as an AV problem: find and remove the trigger, resubmit with a new version |
| winget PR `Validation-Unattended-Failed` | The silent install shows UI or hangs. Fix the silent switch; test with SandboxTest.ps1 |
| Store certification failed | Read the report; common causes are a non-silent installer or an overwritten binary URL. Fix and resubmit |
| Wrong file uploaded / hash mismatch reported | Delete the asset, upload a **new** version. Never replace a binary under the same version |
| Security vulnerability reported | Fix privately, ship a patch, raise the minimum version so old builds are forced to update, then disclose |

Rolling back means **shipping forward**: users who already updated stay on the bad version until a newer one arrives. Velopack can allow downgrades (`AllowVersionDowngrade`), but treat that as an emergency tool, not a plan.

## Version numbering rules
- `MAJOR.MINOR.PATCH`, with prereleases as `-beta.N`. The tag is `v` plus the version, and CI rejects anything else.
- One source of truth. CI passes `-p:Version=` from the tag, so the exe resource, the Velopack package, Sentry and the winget manifest all agree.
- Never re-tag. A broken `v1.2.0` is followed by `v1.2.1`.
- MSIX needs a four-part version (`1.2.1.0`); map SemVer to it consistently (**unverified** whether the Store still rejects a non-zero fourth part for MSIX).

## Quick reference

| Task | Command / place |
|---|---|
| Verify signatures | `signtool verify /pa /all /tw /v <file>` |
| Vulnerable .NET packages | `dotnet list package --vulnerable` |
| Rust / npm audits | `cargo audit`, `npm audit` |
| Hashes | `Get-FileHash <file> -Algorithm SHA256` |
| New winget manifest | `wingetcreate new <installer-url>` |
| Update winget manifest | `wingetcreate update <PackageIdentifier> --version <v> --urls <url> --submit` (check flags with `wingetcreate update -h`) |
| Validate winget manifest | `winget validate <path>` |
| Sandbox test | `.\Tools\SandboxTest.ps1 <manifest folder>` in winget-pkgs |
| Velopack log | `%LocalAppData%\velopack\velopack_{appid}.log` |
| Draft vs published GitHub release | `vpk upload github` without / with `--publish` |

## Worked example
**Goal:** run this checklist for a focus-timer tray app 1.5.0 as a GitHub issue, with the mechanical parts checked by a script so the human pass is short.

**Step 1 — open the release issue from a template** so the list is identical every time.

Not run — check before use.
```markdown
<!-- .github/ISSUE_TEMPLATE/release.md -->
---
name: Release
about: Release checklist (copied from the vault's Desktop App Release Checklist)
title: "Release v"
labels: release
---
## Build & version
- [ ] Version bumped in Directory.Build.props only
- [ ] docs/release-notes/<version>.md written
- [ ] CI green on the tag commit
## Signing & AV
- [ ] verify-signatures.ps1 passed in the release job
- [ ] VirusTotal: Setup.exe + FocusTimer.exe (link: )
## Clean VM (standard user, downloaded through Edge)
- [ ] Fresh install · [ ] 1.4.x -> 1.5.0 update (delta used?) · [ ] Uninstall clean
- [ ] Hotkey, tray light/dark, break reminders stay quiet during a fullscreen game
## Distribute
- [ ] GitHub release · [ ] winget PR # · [ ] Store submission · [ ] website + hashes
## After 48 h
- [ ] Crash-free rate >= previous · [ ] re-scan · [ ] update adoption checked
```

**Step 2 — automate the checks a machine can do** and post the result as the first comment on the issue.

Not run — check before use.
```powershell
# scripts/release-precheck.ps1 -Version 1.5.0
param([Parameter(Mandatory)][string]$Version)
$fail = @()
if ((git tag --list "v$Version")) { $fail += "Tag v$Version already exists (never reuse a version)" }
if (-not (Test-Path "docs/release-notes/$Version.md")) { $fail += "Release notes missing" }
$props = Get-Content Directory.Build.props -Raw
if ($props -notmatch "<Version>$([regex]::Escape($Version))</Version>") { $fail += "Directory.Build.props version mismatch" }
$sdk = (Get-Content global.json | ConvertFrom-Json).sdk.version
if (-not $sdk.StartsWith("10.")) { $fail += "global.json SDK $sdk is not .NET 10 (8 and 9 left support on 2026-11-10)" }
$vuln = dotnet list package --vulnerable --include-transitive 2>&1 | Out-String
if ($vuln -match "has the following vulnerable packages") { $fail += "Vulnerable packages found" }
if ($fail) { $fail | ForEach-Object { "FAIL: $_" }; exit 1 } else { "Pre-checks passed for $Version" }
```

**Step 3 — tag and let CI sign, verify and publish** (workflow in [[Desktop Testing Crash Reporting and CI]]).

**Step 4 — do the clean-VM block by hand.** This is the part no script replaces: download through Edge, install as a standard user, update from 1.4.x, start a fullscreen game and confirm nothing prompts.

**Step 5 — close the issue only after the 48-hour block.** If a row of the bad-release runbook fires, link the incident from the issue and add the lesson to this note's pitfalls.

**Notes / markdown app differences:** add "notes database from the previous version opens and migrates", "backup file created before migration", "unsaved-edit guard still blocks the update restart" and "no note titles or contents in the logs of the test run". A security app such as an authenticator adds "auto-lock and clipboard clear work after update".

## What great looks like

A release is "great", not just "shipped", when every row below can be shown with evidence (a log line, a screenshot, a link), not a memory.

| Area | Acceptance bar |
|---|---|
| Identity | Publisher name is byte-identical on the certificate, Add/Remove Programs, winget `Publisher`, MSIX `Publisher`, the About box and the website. No row says "unknown publisher" anywhere |
| Signing | 100% of shipped PE files (exe, dll, Setup.exe, Update.exe, uninstaller, native helpers) are signed **and timestamped**; CI fails the build if one is not. Cert or identity expiry is more than 60 days away |
| First run | Downloaded through Edge on a clean standard-user VM: one SmartScreen prompt at most (none once reputation exists), no UAC prompt for a per-user app, first window visible in under 1.5 s on a mid-range laptop (see [[Performance and Startup Time for Desktop Apps]]) |
| Update | N-1 → N applies silently in the background, uses a delta where available, restarts only when the user agrees or at next launch, and keeps every setting. N-5 → N either works or is routed to the full installer by the minimum-version check |
| Rollback | A tested way to stop the bad version within 15 minutes (kill switch / rollout pause / unpublish), and a permanent manual-installer URL |
| Reputation | VirusTotal shows 0 detections from major engines (Defender, and the big consumer suites) on Setup.exe and the main exe, or each detection has a submitted false-positive ticket |
| Polish | Light, dark and high contrast all checked; Mica/Acrylic falls back cleanly with transparency off; nothing clips at 200% text size; tray icon crisp at 100–200% DPI. Spot-check against [[Sleek Desktop App UI References]] and [[What Makes a UI Feel Sleek - Patterns and Recipes]] |
| Accessibility | Keyboard-only run of the main flow passes; Narrator reads every control with a name and role; Accessibility Insights FastPass has no new failures |
| Observability | Crash reporting receives a test event tagged with the new release and symbols resolve to file and line; crash-free sessions are visible per version |
| Paper trail | Release notes for humans, SHA-256 hashes published, the issue closed only after the 48-hour block, lessons copied back into this note |

## Release-day timeline

| When | What | Owner check |
|---|---|---|
| T-7 days | Feature freeze on the release branch; translations sent; cert/identity expiry checked | `release-precheck.ps1` green |
| T-3 days | Beta channel build to opt-in users (or a 5% staged rollout) | Crash-free ≥ previous release on beta |
| T-1 day | Release notes final; store listing text and screenshots updated; AV pre-scan of the release candidate | VirusTotal link in the issue |
| T-0 morning | Tag, CI signs and publishes as **draft**; clean-VM block; then publish | Issue boxes ticked |
| T-0 + 1 h | Staged rollout 10% (or the whole feed, for a small user base) | No new top crash |
| T+24 h | Rollout 50%, winget PR merged, Store certification passed | Adoption curve normal |
| T+48 h | 100%, re-scan published files, close the issue | Crash-free and support volume normal |

Avoid releasing on a Friday or right before a holiday: the first 48 hours are when a bad release needs a person to respond.

## Staged rollout without a server

Velopack and the Tauri updater both deliver to everyone who checks the feed. A staged rollout can be added with a tiny JSON file hosted next to the releases (GitHub Pages, a storage bucket or the website) and a stable per-install random ID. The same JSON doubles as the kill switch.

Not run — check before use.
```json
{
  "latest": "1.5.0",
  "rolloutPercent": 10,
  "minimumVersion": "1.3.0",
  "paused": false,
  "message": null
}
```

Not run — check before use. (Velopack C# API names as documented at docs.velopack.io in 2026-11; check against the installed package.)
```csharp
using System.Net.Http.Json;
using System.Security.Cryptography;
using Velopack;
using Velopack.Sources;

public sealed record RolloutPolicy(string Latest, int RolloutPercent, string MinimumVersion, bool Paused, string? Message);

public sealed class StagedUpdater(HttpClient http, Guid installId)
{
    const string PolicyUrl = "https://example.com/myutility/rollout.json"; // your own host
    readonly UpdateManager _mgr = new(new GithubSource("https://github.com/YourOrg/MyUtility", null, false));

    // Same install always lands in the same bucket, so raising the percent only ever adds users.
    static bool InRollout(Guid id, int percent)
    {
        Span<byte> hash = stackalloc byte[32];
        SHA256.HashData(id.ToByteArray(), hash);
        return BitConverter.ToUInt32(hash) % 100 < (uint)Math.Clamp(percent, 0, 100);
    }

    public async Task<bool> TryUpdateAsync(CancellationToken ct)
    {
        if (!_mgr.IsInstalled) return false;                     // running from the IDE or a zip
        RolloutPolicy? policy;
        try { policy = await http.GetFromJsonAsync<RolloutPolicy>(PolicyUrl, ct); }
        catch (Exception) { policy = null; }                       // offline: fall back to normal behaviour

        var current = _mgr.CurrentVersion;                         // NuGet.Versioning SemanticVersion
        var forced = policy is not null && current is not null &&
                     NuGet.Versioning.SemanticVersion.Parse(policy.MinimumVersion) > current;

        if (policy is { Paused: true } && !forced) return false;
        if (policy is not null && !forced && !InRollout(installId, policy.RolloutPercent)) return false;

        var info = await _mgr.CheckForUpdatesAsync();
        if (info is null) return false;
        await _mgr.DownloadUpdatesAsync(info);
        _mgr.WaitExitThenApplyUpdates(info);                       // applies when the app next exits
        return true;
    }
}
```

Rules that make this safe:
- The install ID is a random GUID created on first run and stored in the settings folder; never a hardware ID or user name.
- A failed policy download means "behave normally", never "block updates forever".
- `minimumVersion` always wins over `paused` and `rolloutPercent`, so security fixes reach everyone.
- Pausing the rollout does not un-update anyone. To undo, ship N+1.

## Per-stack release blocks

Add the block for your stack to the release issue. The general checklist above still applies.

**WPF / WPF-UI (.NET 10)**
- [ ] `PublishReadyToRun=true` for startup; `PublishTrimmed` stays **off** (WPF is not trim-safe as of .NET 10, **unverified** whether .NET 11 changes this).
- [ ] Self-contained or framework-dependent decided on purpose; if framework-dependent, the installer checks for the .NET 10 Desktop Runtime.
- [ ] WPF-UI theme follows the system accent and light/dark at runtime (toggle Windows theme with the app open).
- [ ] `app.manifest` has PerMonitorV2 DPI awareness and the Windows 10/11 `supportedOS` GUID.

**WinUI 3 / Windows App SDK 2.x**
- [ ] Packaged (MSIX) or unpackaged decided; unpackaged builds either set `WindowsAppSDKSelfContained=true` or install the matching Windows App SDK runtime.
- [ ] Windows App SDK on a serviced 2.x patch (2.0 went stable on 2026-04-29; check the release-channels page for end-of-servicing dates).
- [ ] Mica/Acrylic backdrop falls back to a solid colour on Windows 10 and with transparency effects off.
- [ ] MSIX: four-part version, `Publisher` equals the certificate subject exactly, and the package installs on a machine without developer mode.

**Avalonia 12**
- [ ] Native AOT or ReadyToRun build tested on every target OS (trimming warnings reviewed, compiled bindings on).
- [ ] Fonts embedded; no reliance on a system font that Linux images lack.
- [ ] macOS bundle and Linux AppImage/Flatpak built from the same commit and version.

**Tauri 2**
- [ ] Updater public key in `tauri.conf.json` matches the private key in CI secrets; the **private key backup** is still readable.
- [ ] `latest.json` (or the GitHub release assets) lists every platform you ship; signatures (`.sig`) present for each.
- [ ] WebView2 install mode chosen (`downloadBootstrapper`, `embedBootstrapper`, `offlineInstaller` or `fixedRuntime`) and tested on a VM with no WebView2.
- [ ] Capabilities reviewed: no `fs` scope wider than needed, no `shell:allow-execute` with open arguments.

**Electron**
- [ ] On a supported major (Electron supports the latest three majors; 45.x was current in 2026-11).
- [ ] Fuses: `RunAsNode` off, `EnableNodeOptionsEnvironmentVariable` off, `EnableNodeCliInspectArguments` off, `EnableEmbeddedAsarIntegrityValidation` on, `OnlyLoadAppFromAsar` on.
- [ ] `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, a strict CSP, `will-navigate` and `setWindowOpenHandler` locked down.
- [ ] Installer size and cold start compared with the previous release (Electron upgrades regularly add 5–15 MB).

## Worked example 2: a Tauri 2 mod manager for an indie game (Windows, macOS, Linux)

**Goal:** release 2.3.0 of a cross-platform mod manager built with Tauri 2, from one tag, to three OSes, with signed updates.

**Step 1 — one workflow, three runners.** `tauri-action` builds, signs the update bundles with the Tauri key and drafts one GitHub release.

Not run — check before use. (Action inputs and env names as in the tauri-action README, 2026-11.)
```yaml
# .github/workflows/release.yml
name: release
on:
  push:
    tags: ['v*']
jobs:
  build:
    permissions: { contents: write }
    environment: release
    strategy:
      fail-fast: false
      matrix:
        include:
          - os: windows-latest
            args: ''
          - os: macos-latest
            args: '--target universal-apple-darwin'
          - os: ubuntu-22.04          # older glibc baseline = wider AppImage reach
            args: ''
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22, cache: npm }
      - uses: dtolnay/rust-toolchain@stable
        with:
          targets: ${{ matrix.os == 'macos-latest' && 'aarch64-apple-darwin,x86_64-apple-darwin' || '' }}
      - if: matrix.os == 'ubuntu-22.04'
        run: sudo apt-get update && sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf
      - run: npm ci
      - uses: tauri-apps/tauri-action@v0
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          TAURI_SIGNING_PRIVATE_KEY: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY }}
          TAURI_SIGNING_PRIVATE_KEY_PASSWORD: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY_PASSWORD }}
          APPLE_CERTIFICATE: ${{ secrets.APPLE_CERTIFICATE }}
          APPLE_CERTIFICATE_PASSWORD: ${{ secrets.APPLE_CERTIFICATE_PASSWORD }}
          APPLE_SIGNING_IDENTITY: ${{ secrets.APPLE_SIGNING_IDENTITY }}
          APPLE_ID: ${{ secrets.APPLE_ID }}
          APPLE_PASSWORD: ${{ secrets.APPLE_APP_SPECIFIC_PASSWORD }}
          APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}
        with:
          tagName: ${{ github.ref_name }}
          releaseName: 'Mod Manager ${{ github.ref_name }}'
          releaseDraft: true
          prerelease: false
          args: ${{ matrix.args }}
```

Windows Authenticode signing is not in this file: Tauri runs `bundle.windows.signCommand` from `tauri.conf.json`, which should call the Artifact Signing or cloud-HSM signer (see [[Code Signing and SmartScreen]]).

**Step 2 — per-OS clean checks on the draft.**
- Windows VM: Setup downloaded through Edge, WebView2 removed beforehand to test the bootstrapper, game folder on a second drive detected.
- macOS: DMG opened on a Mac that never ran the app; `spctl -a -vvv -t install` says "accepted, source=Notarized Developer ID".
- Linux: AppImage launched on the oldest distro you claim; `.desktop` entry and `x-scheme-handler` for `modmanager://` links registered.

**Step 3 — update test per OS.** Install 2.2.x, point it at the draft's `latest.json` via a staging endpoint, confirm the signature check passes and that a tampered `.sig` is rejected.

**Step 4 — publish the draft, then ship listings** (winget, Flathub PR, Homebrew cask if used). Watch crash reports split by OS: a WebKitGTK crash on one distro should not block the Windows rollout.

**What differs from the .NET tray-app example:** three signing systems (Authenticode, Apple Developer ID + notarization, Tauri update key), three clean environments, and a feed that must list every platform or the missing one silently stops updating.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Writing a release workflow that signs only the main exe | Sign every PE file, including Velopack's `Update.exe`/Setup and native DLLs; add a CI step that fails on any unsigned file |
| Claiming an EV certificate "removes SmartScreen warnings instantly" | Since 2024 EV no longer gives instant reputation; reputation builds per file hash and publisher over time |
| Suggesting a 3-year code-signing certificate | Certificates issued on or after 2026-03-01 are capped at 460 days (CA/B Forum CSC-31) |
| Targeting .NET 8 or 9 for a new release | Both left support on 2026-11-10; use .NET 10 LTS (or .NET 11 STS if you will move again within two years) |
| Re-uploading a fixed binary under the same version | Always bump the version; hashes are pinned by winget, the Store and users' AV |
| Treating "rollback" as downgrading users | Ship forward with N+1; downgrade only as an emergency, tested tool |
| Testing only fresh installs | Always test N-1 → N and the oldest supported version |
| Testing on the developer machine | Use a clean VM as a standard user, with the installer downloaded through a browser so Mark-of-the-Web applies |
| Forgetting the Tauri updater key backup | Losing it means no existing install can ever update again; store it offline in two places |
| Publishing straight away instead of as a draft | Draft first, clean-VM check against the real assets, then publish |
| Omitting the macOS notarization staple | Staple the ticket to the DMG so first launch works offline |

 (packId, protocol name, AppUserModelID, exe name). Breaks updates, startup entries and toasts.
- **Overwriting a released binary** at the same URL or version. Breaks winget hashes, Store certification and user trust.
- **Skipping the N-1 upgrade test.** Fresh installs hide migration and delta bugs.
- **Publishing before the AV scan.** A detection after announcement costs far more.
- **Letting renewals lapse.** An expired identity validation or certificate stops signing on release day.
- **Ignoring winget `Needs-Author-Feedback`.** The PR closes after 10 days.
- **A staged rollout that keys on something random per launch.** Users flip in and out of the rollout; key on a stored per-install GUID.
- **A kill switch that blocks the app when the policy URL is down.** Fail open for normal updates; only `minimumVersion` should force anything.
- **Different version numbers in different places.** The exe resource says 1.5.0, the feed says 1.5.0-rc and Sentry says 1.5. Derive all of them from the tag in CI.
- **Cross-platform feed missing one OS.** If `latest.json` lacks `darwin-aarch64`, Apple-silicon users silently stop updating. Validate the feed in CI.
- **Releasing a new Electron/Chromium major in a patch version.** Users see a bigger download and new bugs labelled as a "fix"; bump at least the minor version and say so in the notes.

## FAQ
**Do I really need the clean VM every release?** Yes for anything that changes install, update, startup or native code. A docs-only patch can skip it, but still run the N-1 update test.

**What's the minimum for a hotfix?** Version bump, CI green, signature check, AV scan, N-1 update test, publish. Skip nothing in the signing and AV block.

**How do I roll back?** Ship forward with a higher version and use the kill switch; see the runbook above and [[Auto-Update Options]].

**Should the checklist live in the repo or the vault?** Both: the vault note is the master, the repo's issue template is the working copy. Update the template when this note changes.

**When do I submit to winget?** After the GitHub release is public and the hashes are final. One version per PR, and answer `Needs-Author-Feedback` within 10 days. See [[Packaging and Installers]].

**What renewals need diary dates?** OV certificate (max 460 days), Artifact Signing identity validation, domain, Microsoft Store developer account and, if you ship on Mac, the Apple Developer Program.

**What do I watch in the first 48 hours?** Crash-free rate versus the previous release, new top crashes, SmartScreen/AV complaints in support and reviews, and update adoption.

**Is this enough for Store submission too?** Mostly; add the Store's own certification items from [[Platform Policies and Guidelines Directory]] and [[Shipping to the App Stores]].

**How big should the first rollout stage be?** For under 1,000 active installs, skip staging and watch closely. Above that, 10% → 50% → 100% over 48 hours catches most crash-on-start bugs before they reach everyone.

**Should betas use the same signing identity?** Yes. Reputation is shared across files signed by the same identity, and betas warm it up before the stable release.

**Can I release .NET 11 builds now?** Yes, .NET 11 shipped on 2026-11-10 as an STS release (two years of support). Choose it only if you plan to move to .NET 12 LTS within its support window; otherwise stay on .NET 10 LTS.

**Do I need a separate checklist for the Microsoft Store?** No, add the Store block: MSIX or versioned EXE/MSI URL, age rating, privacy URL and screenshots updated. The rest is the same.

## Unverified / changes fast
- Feed fall-back to N-1 after unpublishing a GitHub release (inference; test it).
- tauri-action input and env variable names (check the README at the version you pin).
- Velopack C# method names in the staged-rollout code (`CheckForUpdatesAsync`, `DownloadUpdatesAsync`, `WaitExitThenApplyUpdates`): confirm against the current API reference.
- Electron's current stable major (45.x in 2026-11; a new major ships about every 8 weeks).
- Whether WPF becomes trim-compatible in a later .NET release.
- `wingetcreate update` flag names (check `-h`).
- MSIX four-part version rule for Store submissions.
- Store EXE/MSI certification failure causes (from experience, not a policy page).

## Real-world references
- [[Release Readiness Checklist - Any App]] and [[Definition of Done Checklists per App Type]] — the Build Kit's general checklists this one specialises.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — the pipeline the "Signing & security" block assumes.
- [[Postmortems - Supply Chain and Update Failures]] — CrowdStrike's 2024-07-19 content update and updater hijacks: why staged rollouts and kill switches are on the list.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — bad-release patterns behind the runbook rows.
- [[Platform Policies and Guidelines Directory]] — winget, Store and Apple policy pages.
- winget manifest and submission: https://learn.microsoft.com/en-us/windows/package-manager/package/repository
- Publishing to the Microsoft Store (submission and certification): https://learn.microsoft.com/en-us/windows/apps/publish/

## Sources
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation — reputation behaviour after cert changes (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/package-manager/package/manifest
- https://learn.microsoft.com/en-us/windows/package-manager/package/repository — winget validate, SandboxTest.ps1, one package per PR, labels, 10-day author feedback, silent install and direct URL rules (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/upload-app-packages
- https://learn.microsoft.com/en-us/azure/artifact-signing/faq — identity validation expiry stops renewal; timestamp health check (checked 2026-11)
- https://cabforum.org/working-groups/code-signing/requirements/
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 to 2028-11-14, .NET 8/9 ended 2026-11-10 (checked 2026-11)
- https://docs.velopack.io/reference/cli/content/vpk-windows
- https://docs.velopack.io/packaging/deltas
- https://docs.velopack.io/packaging/signing — cross-platform signing from 1.3 (checked 2026-11)
- https://docs.velopack.io/reference/cs/Velopack/UpdateOptions
- https://docs.velopack.io/troubleshooting/debugging
- https://accessibilityinsights.io/docs/windows/overview/
- https://cabforum.org/2025/11/17/ballot-csc-31-maximum-validity-reduction — 460-day maximum for code-signing certs issued from 2026-03-01 (checked 2026-12)
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-11/overview — .NET 11 GA 2026-11-10, STS (checked 2026-12)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.x servicing dates (checked 2026-12)
- https://releases.electronjs.org/ — Electron 45.x stable in 2026-11 (checked 2026-12)
- https://github.com/tauri-apps/tauri-action — matrix release workflow inputs (not re-checked 2026-12)

## Related
- [[Sleek Desktop App UI References]] — polish bar for the visual checks
- [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[Performance and Startup Time for Desktop Apps]]
- [[Accessibility for Desktop Apps]]
- [[From Zero to Shipped Walkthrough]] — the first release, step by step
- [[Code Signing and SmartScreen]]
- [[Antivirus False Positives]]
- [[Packaging and Installers]]
- [[Auto-Update Options]]
- [[Desktop Testing Crash Reporting and CI]]
- [[Versioning, Changelogs and Release Notes]]
- [[Launch Plan Template]]
- [[macOS and Linux Packaging Basics]]
- [[Windows Paths Registry and Protocol Handlers Reference]]
