---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, github-actions, ci, release, velopack, code-signing, winget]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete tag-triggered GitHub Actions release workflow for a .NET 10 Windows desktop app: version from tag, tests, x64 + Arm64 publish on native runners, smoke test, OIDC Azure login, Velopack delta packs per channel, signing by Azure Artifact Signing or a Key Vault cloud certificate (AzureSignTool) from one switch, signature verification, SHA256SUMS, build provenance, GitHub Release and a winget PR."
use-when: ["setting up releases for a WPF or WinUI app with Velopack", "signing Windows builds in CI with Artifact Signing or a cloud-HSM certificate", "shipping x64 and Arm64 builds from one tag", "automating winget updates from GitHub Releases", "debugging a failing release workflow (signing, deltas, channels, winget)"]
stack: [github-actions, dotnet, velopack, azure-artifact-signing, azuresigntool, winget, powershell]
level: advanced
---

# Template - GitHub Actions Release Pipeline for a Windows App

Push a tag like `v1.4.0` and this workflow tests, builds x64 and Arm64, signs, packs Velopack installers with delta updates, verifies the signatures, publishes a GitHub Release with checksums and provenance, and opens a winget PR. It's written for [[Template - WPF Tray Utility]] and the unpackaged build of [[Template - WinUI 3 App]], and works for any Velopack app.

> [!summary] TL;DR
> - **Trigger:** tag `vMAJOR.MINOR.PATCH[-pre]`. Version comes from the tag only; `-beta.1` style tags go to a `beta` channel as a GitHub prerelease and skip winget.
> - **Jobs:** `prepare` (version, notes) → `test` → `package` (matrix: x64 on `windows-latest`, Arm64 on `windows-11-arm`, so each can smoke-test its own exe) → `publish` (checksums, provenance, release) → `winget`.
> - **Signing switch:** repo variable `SIGN_MODE` = `artifact` (Azure Artifact Signing via `vpk --azureTrustedSignFile`), `keyvault` (OV/EV cert in Azure Key Vault via AzureSignTool 7.0.1 `--signTemplate`), or `none` (unsigned test builds). Both cloud modes log in with **OIDC**, no stored passwords.
> - **Velopack 1.2.161** with `vpk download github` before `pack` (deltas), one channel per arch: `win`, `win-arm64` (and `beta`, `beta-arm64`).
> - Artifact Signing **public trust is only open to individuals in the US and Canada**; a sole trader elsewhere (UK, EU, Australia…) needs either an organisation account (companies in the UK, EU and other listed countries are eligible) or the Key Vault route with an OV certificate.
> - Pin every action to a commit SHA in real repos; the `@vN` tags here are for readability.

## Use this note when
- Your app builds locally and you want one tag to produce a signed, auto-updating release.
- You're choosing between Artifact Signing and a cloud certificate and want both wired.

Read instead:
- Why signing matters, SmartScreen reputation, certificate types and prices → [[Code Signing and SmartScreen]].
- Velopack vs other updaters, channel strategy → [[Auto-Update Options]].
- The release checklist around the pipeline (store listing, AV submissions) → [[Desktop App Release Checklist]], [[Antivirus False Positives]].
- A CLI's release (zip + winget portable) → [[Template - .NET CLI Tool]].

## What's different from the release.yml in [[Desktop Testing Crash Reporting and CI]]
- **Two architectures on native runners** (that one is x64 only), with a channel per arch.
- **Signing is a switch**: Artifact Signing *or* Key Vault + AzureSignTool (with `-kvm`, which uses `DefaultAzureCredential`, so the OIDC `azure/login` session works). That note hard-codes the signtool + dlib template.
- **Separate test job** and a **publish job** that assembles both arches into one release with `SHA256SUMS.txt` and a build-provenance attestation.
- **Release notes come from `docs/CHANGELOG.md`** and feed both Velopack and the GitHub Release.
- **winget update is multi-arch** using wingetcreate's `"url|arch"` syntax (confirmed in its docs).
- If `--azureTrustedSignFile` misbehaves on Velopack 1.2.x, that note's signtool + dlib `--signTemplate` is the tested fallback; swap it into the `artifact` branch below.

## Pipeline at a glance

Not run — check before use.
```mermaid
flowchart LR
    T[tag v1.4.0] --> P[prepare: version, channel, notes]
    P --> TS[test: dotnet test]
    TS --> X[package x64<br/>windows-latest]
    TS --> A[package arm64<br/>windows-11-arm]
    X --> PUB[publish: SHA256SUMS,<br/>attest, GitHub Release]
    A --> PUB
    PUB --> W[winget PR<br/>stable tags only]
```

## Files this pipeline needs

Not run — check before use.
```text
repo/
├─ .github/workflows/release.yml      # below
├─ .github/workflows/ci.yml           # PR build + test, see Template - .NET Solution Conventions
├─ docs/CHANGELOG.md                  # "## [1.4.0] - 2026-11-28" sections
├─ signing/metadata.json              # Artifact Signing endpoint/account/profile (no secrets)
├─ src/MyTray/MyTray.csproj           # app; exe name MyTray.exe; supports --smoke-test
└─ winget/                            # first manifest, created once by hand (wingetcreate new)
```

### `signing/metadata.json` (only for `SIGN_MODE=artifact`)

Not run — check before use.
```json
{
  "Endpoint": "https://weu.codesigning.azure.net",
  "CodeSigningAccountName": "YOUR_ACCOUNT_NAME",
  "CertificateProfileName": "YOUR_PROFILE_NAME"
}
```
The endpoint must match the account's region (`weu` West Europe, `neu` North Europe, `eus` East US, …). Velopack also accepts optional `ExcludeCredentials`, `AccessToken` and `CorrelationId` fields.

### `docs/CHANGELOG.md` format the workflow reads

Not run — check before use.
```markdown
# Changelog

## [1.4.0] - 2026-11-28
### Added
- Global hotkey can now be rebound from Settings.
### Fixed
- Tray icon no longer stays behind after Quit.

## [1.3.2] - 2026-11-02
### Fixed
- Settings window opens on the right monitor.
```
Keep-a-Changelog style; the heading must be exactly `## [X.Y.Z]` (prerelease: `## [1.5.0-beta.1]`). Conventions: [[Versioning, Changelogs and Release Notes]].

### App hook: `--smoke-test`

The package job runs the published exe with `--smoke-test` and expects exit code 0. Add this to `Program.cs` right after `using IHost host = builder.Build();` (WPF template):

Not run — check before use.
```csharp
if (args.Contains("--smoke-test"))
{
    // Proves the published folder has every dependency and DI resolves. No window, no tray, no network.
    host.Start();
    _ = host.Services.GetRequiredService<MyTray.Shell.ShellService>();
    Task.Run(() => host.StopAsync(TimeSpan.FromSeconds(5))).GetAwaiter().GetResult();
    Log.Information("Smoke test OK");
    return 0;
}
```
Put the check **after** the single-instance block only if CI never has a copy running; on a clean runner it never does. For WinUI, do the same in `Program.Main` before `Application.Start` by building a throwaway host.

## One-time setup

| What | Where | Value |
|---|---|---|
| Environment `release` | Repo → Settings → Environments | Optional required reviewer = manual "go" before signing |
| `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` | Environment `release` secrets | From the Entra app registration below |
| `WINGET_PAT` | Repo secret | Classic PAT with `public_repo` for the account that forks `microsoft/winget-pkgs` |
| `SIGN_MODE` | Repo variable | `artifact`, `keyvault` or `none` |
| `KV_URL`, `KV_CERT` | Repo variables (keyvault mode) | `https://YOUR_VAULT.vault.azure.net/`, certificate name |

Azure side (once):
1. Entra ID → App registrations → New (e.g. `github-release-signing`).
2. Certificates & secrets → **Federated credentials** → GitHub Actions: organisation/user, repository, entity **Environment** = `release`. Subject becomes `repo:YOUR_GITHUB_USER/YOUR_REPO:environment:release`. Wildcards aren't supported, which is why the jobs use `environment: release`.
3. Give that app's service principal:
   - Artifact Signing: the **Artifact Signing Certificate Profile Signer** role on the certificate profile (role name per Velopack's signing docs, checked 2026-11-28).
   - Key Vault: **Key Vault Crypto User** + **Key Vault Certificate User** on the vault (RBAC mode). **Unverified** minimal role set; check AzureSignTool's README.
4. For Key Vault, the certificate must be an HSM-backed key (CA rules since 2023 require hardware key storage for code signing). Most CAs (DigiCert, Sectigo, SSL.com) can issue straight into Azure Key Vault Premium / Managed HSM.

winget side (once): create and merge the first manifest manually (`wingetcreate new <Setup.exe url>`), because `update` needs an existing package.

## `.github/workflows/release.yml`

Not run — check before use.
```yaml
name: release

on:
  push:
    tags: ['v*.*.*']

permissions:
  contents: read                    # raised per job where needed

concurrency:
  group: release-${{ github.ref }}
  cancel-in-progress: false

env:
  DOTNET_NOLOGO: true
  DOTNET_CLI_TELEMETRY_OPTOUT: true
  APP_PROJECT: src/MyTray/MyTray.csproj
  MAIN_EXE: MyTray.exe
  PACK_ID: YourCompany.MyTray       # never change after the first release
  PACK_TITLE: My Tray
  PACK_AUTHORS: YourCompany
  ICON: src/MyTray/Assets/app.ico
  VPK_VERSION: 1.2.161              # must equal the Velopack NuGet version in Directory.Packages.props
  AZURESIGNTOOL_VERSION: 7.0.1
  EXPECTED_SIGNER: CN=YourCompany*  # Get-AuthenticodeSignature subject pattern

jobs:
  # ------------------------------------------------------------------ prepare
  prepare:
    runs-on: ubuntu-latest
    outputs:
      version: ${{ steps.ver.outputs.version }}
      prerelease: ${{ steps.ver.outputs.prerelease }}
      channel: ${{ steps.ver.outputs.channel }}
    steps:
      - uses: actions/checkout@v7
      - name: Version and channel from tag
        id: ver
        shell: pwsh
        run: |
          $v = '${{ github.ref_name }}'.TrimStart('v')
          if ($v -notmatch '^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$') { throw "Tag '$v' is not SemVer (vX.Y.Z or vX.Y.Z-pre)" }
          $pre = $v.Contains('-')
          "version=$v"                                       >> $env:GITHUB_OUTPUT
          "prerelease=$($pre.ToString().ToLower())"         >> $env:GITHUB_OUTPUT
          "channel=$(if ($pre) { 'beta' } else { 'win' })"  >> $env:GITHUB_OUTPUT
      - name: Release notes from CHANGELOG
        shell: pwsh
        run: |
          $v = '${{ steps.ver.outputs.version }}'
          $lines = Get-Content docs/CHANGELOG.md
          $start = ($lines | Select-String -SimpleMatch "## [$v]" | Select-Object -First 1).LineNumber
          if (-not $start) { throw "docs/CHANGELOG.md has no '## [$v]' section" }
          $rest = $lines[$start..($lines.Count - 1)]
          $end = ($rest | Select-String -Pattern '^## \[' | Select-Object -First 1).LineNumber
          $body = if ($end) { $rest[0..($end - 2)] } else { $rest }
          ($body -join "`n").Trim() | Set-Content release-notes.md -Encoding utf8
      - uses: actions/upload-artifact@v7
        with:
          name: release-notes
          path: release-notes.md

  # --------------------------------------------------------------------- test
  test:
    needs: prepare
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
      - run: dotnet restore --locked-mode
      - run: dotnet build -c Release --no-restore -p:Version=${{ needs.prepare.outputs.version }}
      - run: dotnet test --solution MyTray.slnx -c Release --no-build   # MTP mode (global.json "test" runner)

  # ------------------------------------------------------------------ package
  package:
    needs: [prepare, test]
    strategy:
      fail-fast: true
      matrix:
        include:
          - arch: x64
            rid: win-x64
            runner: windows-latest
            suffix: ''
          - arch: arm64
            rid: win-arm64
            runner: windows-11-arm        # native Arm64 so the smoke test can run the exe
            suffix: '-arm64'
    runs-on: ${{ matrix.runner }}
    environment: release
    permissions:
      contents: read
      id-token: write                     # OIDC to Azure
    env:
      VERSION: ${{ needs.prepare.outputs.version }}
      CHANNEL: ${{ needs.prepare.outputs.channel }}${{ matrix.suffix }}
      PRERELEASE: ${{ needs.prepare.outputs.prerelease }}
      SIGN_MODE: ${{ vars.SIGN_MODE }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
      - uses: actions/download-artifact@v7
        with:
          name: release-notes

      - name: Publish ${{ matrix.rid }}
        run: >
          dotnet publish ${{ env.APP_PROJECT }} -c Release -r ${{ matrix.rid }} --self-contained
          -p:Version=${{ env.VERSION }} -o publish

      - name: Smoke test
        shell: pwsh
        run: |
          $p = Start-Process ".\publish\$env:MAIN_EXE" -ArgumentList '--smoke-test' -Wait -PassThru
          if ($p.ExitCode -ne 0) { throw "Smoke test failed with exit code $($p.ExitCode)" }

      - name: Azure login (OIDC)
        if: env.SIGN_MODE == 'artifact' || env.SIGN_MODE == 'keyvault'
        uses: azure/login@v3
        with:
          client-id: ${{ secrets.AZURE_CLIENT_ID }}
          tenant-id: ${{ secrets.AZURE_TENANT_ID }}
          subscription-id: ${{ secrets.AZURE_SUBSCRIPTION_ID }}

      - name: Install tools
        shell: pwsh
        run: |
          dotnet tool install -g vpk --version $env:VPK_VERSION
          if ($env:SIGN_MODE -eq 'keyvault') { dotnet tool install -g AzureSignTool --version $env:AZURESIGNTOOL_VERSION }

      - name: Download previous release (for delta packages)
        shell: pwsh
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          $pre = if ($env:PRERELEASE -eq 'true') { @('--pre') } else { @() }
          vpk download github --repoUrl "https://github.com/${{ github.repository }}" --token $env:GH_TOKEN `
            --channel $env:CHANNEL --outputDir Releases @pre
          if ($LASTEXITCODE -ne 0) { Write-Warning "No previous release on channel $env:CHANNEL (first release?)"; $global:LASTEXITCODE = 0 }

      - name: Pack (and sign)
        shell: pwsh
        run: |
          $sign = switch ($env:SIGN_MODE) {
            'artifact' { @('--azureTrustedSignFile', (Resolve-Path signing/metadata.json).Path) }
            'keyvault' {
              # -kvm = DefaultAzureCredential, which picks up the azure/login session.
              $t = "azuresigntool sign -kvu ${{ vars.KV_URL }} -kvc ${{ vars.KV_CERT }} -kvm " +
                   "-tr http://timestamp.digicert.com -td sha256 -fd sha256 -d `"$env:PACK_TITLE`" {{file...}}"
              @('--signTemplate', $t)
            }
            'none'     { Write-Warning 'SIGN_MODE=none: building UNSIGNED packages'; @() }
            default    { throw "Set repo variable SIGN_MODE to artifact, keyvault or none (got '$env:SIGN_MODE')" }
          }
          vpk pack `
            --packId $env:PACK_ID --packVersion $env:VERSION --packDir publish --mainExe $env:MAIN_EXE `
            --packTitle "$env:PACK_TITLE" --packAuthors "$env:PACK_AUTHORS" --icon $env:ICON `
            --releaseNotes release-notes.md --channel $env:CHANNEL --outputDir Releases `
            @sign
          if ($LASTEXITCODE -ne 0) { throw "vpk pack failed ($LASTEXITCODE)" }

      - name: Verify signatures (publisher + timestamp)
        if: env.SIGN_MODE != 'none'
        shell: pwsh
        run: |
          $setup = Get-ChildItem Releases -Filter "*-$env:CHANNEL-Setup.exe" | Select-Object -First 1
          $zip   = Get-ChildItem Releases -Filter "*-$env:CHANNEL-Portable.zip" | Select-Object -First 1
          if (-not $setup -or -not $zip) { throw "Setup.exe or Portable.zip for channel $env:CHANNEL not found" }
          Expand-Archive $zip.FullName -DestinationPath verify -Force
          $files = @($setup) + @(Get-ChildItem verify -Recurse -Include $env:MAIN_EXE, 'Update.exe')
          $bad = foreach ($f in $files) {
            $s = Get-AuthenticodeSignature $f.FullName
            if ($s.Status -ne 'Valid' -or $s.SignerCertificate.Subject -notlike $env:EXPECTED_SIGNER -or -not $s.TimeStamperCertificate) {
              "$($f.Name): $($s.Status) / $($s.SignerCertificate.Subject) / timestamp: $([bool]$s.TimeStamperCertificate)"
            }
          }
          if ($bad) { $bad; throw 'Unsigned, wrongly signed or untimestamped files' }
          Remove-Item verify -Recurse -Force

      - name: Keep only this release's files
        shell: pwsh
        run: |
          # vpk download brought older packages for delta generation; don't re-upload them.
          Get-ChildItem Releases -Filter '*.nupkg' | Where-Object { $_.Name -notlike "*-$env:VERSION-*" } | Remove-Item

      - uses: actions/upload-artifact@v7
        with:
          name: releases-${{ matrix.arch }}
          path: Releases/
          if-no-files-found: error

  # ------------------------------------------------------------------ publish
  publish:
    needs: [prepare, package]
    runs-on: ubuntu-latest
    permissions:
      contents: write                     # create the release
      id-token: write                     # provenance attestation
      attestations: write
    env:
      VERSION: ${{ needs.prepare.outputs.version }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/download-artifact@v7
        with:
          pattern: releases-*
          path: Releases
          merge-multiple: true
      - uses: actions/download-artifact@v7
        with:
          name: release-notes

      - name: SHA256SUMS
        run: |
          cd Releases
          sha256sum * > SHA256SUMS.txt
          cat SHA256SUMS.txt

      - name: Build provenance
        uses: actions/attest-build-provenance@v4     # v4 wraps actions/attest; inputs unverified
        with:
          subject-path: |
            Releases/*.exe
            Releases/*.zip
            Releases/*.nupkg

      - name: Create GitHub Release
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          pre=""
          if [ "${{ needs.prepare.outputs.prerelease }}" = "true" ]; then pre="--prerelease"; fi
          gh release create "v$VERSION" Releases/* \
            --title "${{ env.PACK_TITLE }} $VERSION" \
            --notes-file release-notes.md \
            --verify-tag $pre

  # ------------------------------------------------------------------- winget
  winget:
    needs: [prepare, publish]
    if: needs.prepare.outputs.prerelease == 'false'
    runs-on: windows-latest
    steps:
      - name: Submit winget update
        shell: pwsh
        env:
          WINGET_PAT: ${{ secrets.WINGET_PAT }}
        run: |
          $v = '${{ needs.prepare.outputs.version }}'
          $base = "https://github.com/${{ github.repository }}/releases/download/v$v"
          $x64  = "$base/$env:PACK_ID-win-Setup.exe|x64"
          $arm  = "$base/$env:PACK_ID-win-arm64-Setup.exe|arm64"
          Invoke-WebRequest https://aka.ms/wingetcreate/latest -OutFile wingetcreate.exe
          .\wingetcreate.exe update $env:PACK_ID --version $v --urls "$x64" "$arm" `
            --release-notes-url "https://github.com/${{ github.repository }}/releases/tag/v$v" `
            --submit --token $env:WINGET_PAT
```

Notes on the workflow:
- **Why the version only comes from the tag:** `-p:Version=` stamps every assembly, Velopack's `--packVersion` uses the same string, and the tag can't drift from either. With the conventions' `Directory.Build.targets`, the commit SHA lands in `InformationalVersion`.
- **Channels:** an app installed from the `win-arm64` Setup.exe updates from the `win-arm64` channel by default, so x64 and Arm64 never cross (Velopack remembers the channel it was packed with). Prereleases use `beta`/`beta-arm64` and `GithubSource(prerelease: true)` builds; stable users never see them.
- **Asset names** follow Velopack's `{packId}-{channel}-Setup.exe` / `-Portable.zip` pattern; confirm in your first `Releases/` folder and adjust the winget URLs if they differ.
- **Deltas:** `vpk download github` fetches the previous full package for that channel; `vpk pack` then makes a `-delta.nupkg`. The clean-up step removes the downloaded old package so it isn't uploaded twice.
- **Signing inside `vpk pack`** (not before it) matters: Velopack signs your exe and DLLs, its own `Update.exe`, and the `Setup.exe` it generates. Signing `publish/` with a separate action leaves `Setup.exe`/`Update.exe` unsigned.
- **Timestamp servers:** Artifact Signing uses its own (`http://timestamp.acs.microsoft.com` in [[Desktop Testing Crash Reporting and CI]]); for Key Vault certs use your CA's RFC 3161 URL (DigiCert shown).
- **`--signParallel`** (default 10 files per call) can be set to `1` if a signing tool chokes on batches.
- **Supply chain:** pin actions to full SHAs with a version comment, keep `permissions` per job, and keep the `release` environment's reviewer rule if others can push tags ([[Secure Auto-Update and Supply-Chain Safety]]).

## Dry-run workflow (build everything, publish nothing)

Not run — check before use. Run it from the Actions tab before tagging a big release; it catches signing, packing and smoke-test failures without creating a tag or Release.

```yaml
# .github/workflows/release-dry-run.yml
name: release-dry-run
on:
  workflow_dispatch:
    inputs:
      version:
        description: "Version to stamp (no tag is created)"
        required: true
        default: "0.0.0-dryrun.1"
permissions: {}
concurrency:
  group: release-dry-run
  cancel-in-progress: true
jobs:
  package:
    runs-on: windows-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
      - run: dotnet test -c Release
      - run: dotnet publish src/MyApp/MyApp.csproj -c Release -r win-x64 --self-contained -p:Version=${{ inputs.version }} -o publish
      - run: .\publish\MyApp.exe --smoke-test
      - uses: actions/upload-artifact@v7
        with:
          name: dryrun-win-x64
          path: publish/
          retention-days: 3
```

No signing secrets are available to this workflow (no environment), so it can never publish anything signed by mistake.

## Hardening the workflow itself

| Control | How | Why |
|---|---|---|
| Least privilege | `permissions: {}` at the top; grant per job (`contents: write` only in `publish`) | A compromised step cannot push or release |
| Protected environment | `environment: release` on signing and publish jobs, with required reviewers and "tags only" deployment rule | Secrets and OIDC trust only reachable from a reviewed tag run |
| OIDC trust scoped | Federated credential subject limited to `repo:OWNER/REPO:environment:release` | Other branches/workflows cannot get cloud tokens |
| Pin actions | Full commit SHA with a `# vN` comment; Dependabot `github-actions` updates | Moving tags cannot inject code |
| Lint workflows | `zizmor` (static analyser for Actions) in CI on `.github/workflows/**` (tool and flags **unverified** for 2026-12) | Catches template injection and risky triggers |
| No untrusted interpolation | Never `${{ github.event.* }}` inside `run:`; pass through `env:` | Script injection from PR titles or branch names |
| Concurrency | `concurrency: release-${{ github.ref }}` | Two runs for one tag cannot race |
| Artifact retention | Short `retention-days` on intermediate artifacts | Less exposure of unsigned binaries |

## Users verifying a release

Not run — check before use. Put this in the README so careful users (and corporate IT) can check what they download.

```powershell
# 1. Checksum
(Get-FileHash .\MyApp-win-Setup.exe -Algorithm SHA256).Hash
# compare with SHA256SUMS.txt from the same release

# 2. Authenticode signature
Get-AuthenticodeSignature .\MyApp-win-Setup.exe | Format-List Status, SignerCertificate

# 3. Build provenance (GitHub CLI)
gh attestation verify .\MyApp-win-Setup.exe --repo OWNER/REPO
```

## Variants for other app types

| App | Change |
|---|---|
| Tauri 2 desktop app | Replace the `package` job with `tauri-apps/tauri-action` on a Windows/macOS/Linux matrix; sign Windows with the same Key Vault or Artifact Signing step; use Tauri's updater signature key (secret) for update manifests ([[Template - Tauri 2 Desktop App]]) |
| Electron app | `electron-builder --publish always` with `win.signtoolOptions` / a custom sign hook calling AzureSignTool; electron-updater reads `latest.yml` from the Release ([[Template - Electron App]]) |
| MSIX / Microsoft Store | Build the packaged flavour, then submit with the Microsoft Store CLI (`msstore`) using a Partner Center app registration; the Store re-signs, so no cert needed for Store-only builds (details **unverified**) |
| .NET CLI tool | Use `release-cli.yml` from [[Template - .NET CLI Tool]]; same checksum, provenance and winget steps |
| Python service or bot | No installer: build and push a container image on tag, deploy the digest; see [[Template - Python FastAPI Service]] and [[Template - discord.py Bot]] |

## How to extend
1. **Microsoft Store (MSIX) build:** add a job that runs the WinUI template's packaged publish and uploads the `.msixupload` as an artifact; submit in Partner Center (API automation for MSIX is possible, not covered here).
2. **Sentry symbols:** after publish, upload PDBs with `sentry-cli debug-files upload` using a `SENTRY_AUTH_TOKEN` secret; Velopack excludes `*.pdb` from packages.
3. **VirusTotal / AV pre-check:** upload `Setup.exe` to your AV vendors' portals before announcing ([[Antivirus False Positives]]).
4. **Beta testers:** tag `v1.5.0-beta.1`; give testers the beta Setup.exe; their app tracks `beta`.
5. **Rollback:** Velopack doesn't downgrade automatically. Ship a higher version with the old code (`v1.4.1`), or delete the bad release so clients stop seeing it ([[Auto-Update Options]]).
6. **Portable-only apps (no Velopack):** sign `publish/` with `azure/artifact-signing-action@v2` (inputs: `endpoint`, `signing-account-name`, `certificate-profile-name`, `files-folder`, `files-folder-filter`, `file-digest`, `timestamp-rfc3161`, `timestamp-digest`; Windows runners only), then zip.

## Checklist
- [ ] `SIGN_MODE` set; Azure federated credential subject matches `environment:release`.
- [ ] `VPK_VERSION` equals the `Velopack` package version.
- [ ] `PACK_ID`, `MAIN_EXE`, channel names decided and frozen.
- [ ] `docs/CHANGELOG.md` has a `## [X.Y.Z]` section before tagging.
- [ ] App supports `--smoke-test` (exit 0).
- [ ] First release: `Setup.exe` installs on a clean VM as a standard user; SmartScreen shows your publisher name.
- [ ] Second release: installed app downloads a **delta** and restarts on the new version.
- [ ] Arm64 build installed on an Arm64 device (or the runner) and updated once ([[Windows on ARM64 for Desktop Apps]]).
- [ ] First winget manifest merged; later tags open update PRs automatically.
- [ ] Actions pinned to SHAs; workflow `permissions` minimal.

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `AADSTS70021: No matching federated identity record found` | OIDC subject mismatch | Federated credential entity = Environment `release`, and the job has `environment: release` |
| `AADSTS700016` application not found | Wrong `AZURE_CLIENT_ID`/tenant | Copy the app registration's client and tenant IDs again |
| `403` / `Forbidden` from Artifact Signing | Missing signer role or wrong endpoint region | Certificate Profile Signer role on the profile; endpoint matches the account region |
| AzureSignTool `Forbidden` / key not found | RBAC roles missing, or access-policy vault | Grant crypto + certificate user roles, or add an access policy with `sign` + `get` |
| vpk: `--azureTrustedSignFile` can't find signtool/dlib (1.2.x) | Older Velopack signs through signtool + Artifact Signing dlib | Use the `--signTemplate` + dlib route from [[Desktop Testing Crash Reporting and CI]], or move to Velopack 1.3 when stable |
| `Setup.exe` unsigned but app exe signed | Signed `publish/` separately | Sign through `vpk pack` options |
| No delta package produced | `vpk download github` found nothing (first release, wrong channel or `--pre` mismatch) | Expected on first release; otherwise check channel name and prerelease flag |
| Arm64 users get x64 updates | Both arches packed to the same channel | Distinct `--channel` per arch (as above) |
| `gh release create` fails: tag not found | Tag pushed to a fork or deleted | `--verify-tag` wants the tag on this repo; re-push the tag |
| Release has duplicate/old `.nupkg` files | Downloaded previous packages re-uploaded | Keep the "Keep only this release's files" step |
| Smoke test hangs | App shows UI or waits on single instance | `--smoke-test` must not create windows or the tray; return before `app.Run()` |
| winget PR labelled `Error-Hash-Mismatch` | Asset replaced after the PR was made | Never re-upload assets under the same version; tag a new patch |
| winget `Validation-Unattended-Failed` | Installer showed UI during silent install | Velopack Setup is silent with `--silent`; check the manifest `InstallerSwitches` |
| `wingetcreate` 404 for package | First manifest not merged yet | Create it with `wingetcreate new` and wait for merge |
| `NETSDK1100` or RID errors on Arm64 runner | Old SDK / missing workload | `setup-dotnet` with `global.json`; WinUI needs the Windows App SDK package restore for `win-arm64` |
| Release job runs on every tag including `v1` | Loose tag filter | Pattern `v*.*.*` plus the SemVer check in `prepare` |

## Worked example
**Extend this pipeline with a real feature: an automatic "does the update actually work?" job.** The [[#Pitfalls]] list warns that most update bugs only show on the first update. This job turns that manual check into a gate: on every stable tag it installs the **previous** public release on a clean runner, writes a user settings file, updates it to the **new** packages built in this run (before anything is published), and fails the release if the version didn't change or the settings were lost. Written for [[Template - WPF Tray Utility]]; the same hook works in the WinUI unpackaged build.

What changes:

| Where | Change |
|---|---|
| `src/MyTray/Program.cs` | new `--ci-update <folder>` and `--print-version <file>` hooks |
| `release.yml` | new `update-test` job; `publish.needs` gains `update-test` |

**Step 1 — app hooks.** Put them straight after `VelopackApp.Build()...Run();` and before the single-instance block, so they work even when nothing else in the app could start. `UpdateManager` accepts a local folder as well as a URL, which is what lets the job test packages that aren't published yet.

Not run — check before use.
```csharp
// Program.Main, right after VelopackApp.Build()...Run();
if (args is ["--print-version", string versionFile])
{
    // InformationalVersion is "1.4.0+abc1234" with the conventions' Directory.Build.targets
    string v = typeof(Program).Assembly
        .GetCustomAttribute<System.Reflection.AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "unknown";
    File.WriteAllText(versionFile, v.Split('+')[0]);
    return 0;
}
if (args is ["--ci-update", string feedFolder])
{
    // CI only: update this installed copy from a local Releases/ folder and exit.
    var manager = new Velopack.UpdateManager(feedFolder);
    if (!manager.IsInstalled) return 3;
    Velopack.UpdateInfo? info = manager.CheckForUpdatesAsync().GetAwaiter().GetResult();
    if (info is null) return 2;   // feed has nothing newer: the job treats this as a failure
    manager.DownloadUpdatesAsync(info).GetAwaiter().GetResult();
    manager.ApplyUpdatesAndExit(info);   // Update.exe swaps current\ after this process exits
    return 0;
}
```
These hooks are harmless in production: nobody passes those arguments, and `--ci-update` only reads the folder it is given. If you'd rather not ship them, wrap them in `#if CI_HOOKS` and pass `-p:DefineConstants=CI_HOOKS` only in this pipeline **(but then the tested build differs from the shipped one, which defeats the point)**.

**Step 2 — the job.** Add it after `package`, x64 only (one arch is enough to catch layout and data bugs), and make `publish` wait for it.

Not run — check before use.
```yaml
  # -------------------------------------------------------------- update-test
  update-test:
    needs: [prepare, package]
    if: needs.prepare.outputs.prerelease == 'false'
    runs-on: windows-latest
    env:
      VERSION: ${{ needs.prepare.outputs.version }}
    steps:
      - uses: actions/download-artifact@v7
        with:
          name: releases-x64
          path: NewReleases

      - name: Download previous stable Setup.exe
        id: prev
        shell: pwsh
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          # Latest *published* stable release = what real users have now.
          $tag = gh release view --repo ${{ github.repository }} --json tagName -q .tagName 2>$null
          if (-not $tag) { "skip=true" >> $env:GITHUB_OUTPUT; Write-Warning 'No previous release: first release, nothing to update from'; exit 0 }
          gh release download $tag --repo ${{ github.repository }} --pattern "$env:PACK_ID-win-Setup.exe" --dir prev
          "skip=false" >> $env:GITHUB_OUTPUT
          "tag=$tag"   >> $env:GITHUB_OUTPUT

      - name: Install previous version silently
        if: steps.prev.outputs.skip == 'false'
        shell: pwsh
        run: |
          $p = Start-Process "prev\$env:PACK_ID-win-Setup.exe" -ArgumentList '--silent' -Wait -PassThru
          if ($p.ExitCode -ne 0) { throw "Setup.exe exited $($p.ExitCode)" }
          $root = Join-Path $env:LOCALAPPDATA $env:PACK_ID
          if (-not (Test-Path "$root\current\$env:MAIN_EXE")) { throw "App not found under $root\current" }
          "APP_ROOT=$root" >> $env:GITHUB_ENV

      - name: Seed user data that must survive
        if: steps.prev.outputs.skip == 'false'
        shell: pwsh
        run: |
          $data = Join-Path $env:LOCALAPPDATA 'YourCompany\MyTray'
          New-Item -ItemType Directory -Force $data | Out-Null
          '{ "version": 1, "toggleHotkey": "Ctrl+Shift+K", "theme": "Dark" }' | Set-Content "$data\settings.json" -Encoding utf8
          (Get-FileHash "$data\settings.json").Hash | Set-Content seed.hash

      - name: Update to the new build from the local feed
        if: steps.prev.outputs.skip == 'false'
        shell: pwsh
        run: |
          $feed = (Resolve-Path NewReleases).Path
          $p = Start-Process "$env:APP_ROOT\current\$env:MAIN_EXE" -ArgumentList '--ci-update', $feed -Wait -PassThru
          if ($p.ExitCode -ne 0) { throw "--ci-update exited $($p.ExitCode) (2 = no newer version in feed, 3 = not installed)" }
          # Update.exe applies after the app exits; wait for it to finish
          $deadline = (Get-Date).AddMinutes(2)
          while ((Get-Process Update -ErrorAction SilentlyContinue) -and (Get-Date) -lt $deadline) { Start-Sleep -Seconds 2 }

      - name: Check version and user data
        if: steps.prev.outputs.skip == 'false'
        shell: pwsh
        run: |
          $out = Join-Path $env:RUNNER_TEMP 'version.txt'
          Start-Process "$env:APP_ROOT\current\$env:MAIN_EXE" -ArgumentList '--print-version', $out -Wait
          $got = (Get-Content $out -Raw).Trim()
          if ($got -ne $env:VERSION) { throw "Expected $env:VERSION after update from ${{ steps.prev.outputs.tag }}, got $got" }
          $data = Join-Path $env:LOCALAPPDATA 'YourCompany\MyTray\settings.json'
          if (-not (Test-Path $data)) { throw 'User settings were deleted by the update' }
          if ((Get-FileHash $data).Hash -ne (Get-Content seed.hash)) { Write-Warning 'settings.json changed (a migration ran?) - check it is still valid' }
          Write-Host "Update ${{ steps.prev.outputs.tag }} -> v$env:VERSION OK"
```
Then change the `publish` job's line to `needs: [prepare, package, update-test]`, and add `if: always() && needs.package.result == 'success' && (needs.update-test.result == 'success' || needs.update-test.result == 'skipped')` so prerelease tags (which skip `update-test`) still publish.

**Step 3 — prove it fails when it should.** On a throwaway branch, make the new build write settings next to the exe (inside `current\`), tag `v0.0.2` on a test repo, and confirm the job goes red on the second step that reads user data. Then revert. A gate you've never seen fail isn't a gate.

**What it catches:** data stored in `current\` (wiped by updates), a changed `PACK_ID` or channel name, a broken Velopack hook in `Main`, missing files in the new package, and migrations that crash on old settings. **What it doesn't:** Arm64-only problems, signing/SmartScreen behaviour on a real PC, and the Run key path (add a check on `HKCU\...\Run` if you rely on start-with-Windows).

Unverified: Velopack's `Setup.exe --silent` switch name, the `%LOCALAPPDATA%\<packId>\current\` layout on 1.2.161 and whether `UpdateManager(string)` treats a plain local folder as a file source on 1.2.x (if not, pass `new Velopack.Sources.SimpleFileSource(new DirectoryInfo(feedFolder))`) — check on your first run.

## Second worked example: Tauri 2 app for Windows and macOS

**Situation:** a cross-platform markdown notes app ([[Template - Tauri 2 Desktop App]]) wants the same "push a tag, get a signed release" experience on Windows and macOS.

1. **Trigger and version** stay identical: tag `v0.9.0`, version read from the tag and written into `tauri.conf.json` and `Cargo.toml` by a `prepare` job.
2. **Matrix:** `windows-latest` (x64), `windows-11-arm` (Arm64), `macos-latest` (universal or arm64 + x64). Each runs front-end tests and `cargo test` first.
3. **Windows signing:** Tauri's `bundle.windows.signCommand` calls AzureSignTool (Key Vault route) so the MSI/NSIS installer and the exe are both signed; OIDC login in the `release` environment.
4. **macOS:** Developer ID certificate and notarisation credentials as environment secrets; `tauri-action` signs and notarises; Gatekeeper check on a clean Mac in the smoke step (**unverified** exact env var names; check Tauri's signing docs).
5. **Updates:** Tauri updater key pair; the private key in the `release` environment, the public key in the app config; `latest.json` uploaded to the Release.
6. **Publish:** checksums for every artifact, provenance attestation, generated notes from the changelog section; winget only for stable Windows builds.
7. **Done when:** a v0.9.0 install on each OS updates itself to v0.9.1 from the Release without warnings; `gh attestation verify` passes on all assets.

## What great looks like
- [ ] One tag produces every artifact for every architecture, signed, with checksums, provenance and release notes, with no manual step except approving the protected environment.
- [ ] Version comes only from the tag; the app's About box, installer and update feed agree.
- [ ] Each architecture is smoke-tested on its own runner before publishing.
- [ ] Signing uses OIDC and a protected environment; no long-lived signing secrets in the repo.
- [ ] Actions pinned to SHAs; `permissions: {}` default; untrusted values never interpolated into scripts.
- [ ] A dry-run workflow exists and is used before major releases.
- [ ] Update from the previous version tested end to end (delta and full).
- [ ] README tells users how to verify downloads.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Storing the PFX and its password as repo secrets | Key theft = malware signed as you | Cloud signing (Artifact Signing / Key Vault) with OIDC |
| `permissions: write-all` or none set (defaults) | Any step can push, release or change settings | `permissions: {}` and per-job grants |
| Interpolating `${{ github.event.head_commit.message }}` in `run:` | Script injection | Pass via `env:` and quote |
| Building on `pull_request` with signing secrets available | Forks can exfiltrate secrets | Sign only in tag runs behind an environment |
| Using `@latest`/`@main` action refs | Unreviewed code runs with signing access | SHA pins |
| Version hard-coded in the csproj and the tag | Mismatched versions | `-p:Version=` from the tag only |
| Skipping the smoke test because signing "worked" | Signed but broken builds ship | Run the exe's `--smoke-test` on each arch |
| Recreating a tag to fix a failed release | Breaks updaters and caches | Re-run failed jobs, or ship the next patch |

## Pitfalls
- **Changing `PACK_ID` or channel names** after users have installed: they stop receiving updates.
- **Signing with a key stored as a repo secret (PFX).** Code-signing keys must live in an HSM now; use Artifact Signing or Key Vault.
- **Tagging before the changelog entry exists.** The `prepare` job fails on purpose; add the section and re-tag.
- **Letting forks trigger releases.** Tag pushes from forks don't run with your secrets, but `pull_request_target` workflows can; don't add one to this file.
- **One giant job.** If signing fails you'd redo the tests; separate jobs let you re-run just the failed one.
- **Skipping the second-release test.** Most update bugs (data in `current\`, Run key paths, channel mix-ups) only show on the first update.

## FAQ
**Do I need code signing for the first release?**
No: `SIGN_MODE=none` builds unsigned packages, fine for friends and testers. Anything you sell should be signed, or SmartScreen shows "Windows protected your PC" and many buyers stop there ([[Code Signing and SmartScreen]]).

**Which signing route should a sole trader outside the US and Canada pick?**
Artifact Signing public trust is limited to individuals in the US and Canada, so a sole trader elsewhere (in the UK, EU or Australia, for example) uses the Key Vault route with an OV certificate from a CA that issues into Azure Key Vault. A registered company in an eligible country (the UK and many EU countries among them) can use Artifact Signing as an organisation.

**How much do the runners cost?**
Public repos: standard GitHub-hosted runners are free. Private repos use the plan's minutes, and Windows minutes count at 2× Linux on GitHub's multiplier model **(unverified for 2026 pricing and for `windows-11-arm`)**. One release of this workflow is roughly 15–30 runner minutes.

**Can I re-run a failed release?**
Yes: re-run only the failed job from the Actions page; the tag and earlier artifacts are reused. If `publish` already created the GitHub Release, delete it (not the tag) before re-running, or `gh release create` fails.

**How do I ship a beta?**
Tag `v1.5.0-beta.1` with a `## [1.5.0-beta.1]` changelog section. It goes to the `beta`/`beta-arm64` channels as a GitHub prerelease and skips winget and the update test.

**Do I need the Arm64 build?**
If you sell to laptop users, yes: Snapdragon Windows PCs run x64 apps under emulation but slower and with more battery use, and some drivers/APIs differ ([[Windows on ARM64 for Desktop Apps]]). Delete the `arm64` matrix entry and the winget `|arm64` URL if you don't.

**Why does the winget job need a PAT?**
wingetcreate forks `microsoft/winget-pkgs` and opens a PR from your account; the built-in `GITHUB_TOKEN` can't act on another repo. Use a fine-grained or classic token with only `public_repo` and store it as `WINGET_PAT`.

**Can I use this for a CLI or a non-Velopack app?**
For a CLI use [[Template - .NET CLI Tool]]'s `release-cli.yml`. For a portable-only GUI app, see "How to extend" item 6.
**Can I test the pipeline without making a release?**
Yes: the dry-run workflow above builds, tests and smoke-tests on `workflow_dispatch` with no secrets and no publish step.

**How do users check a download is genuine?**
Checksum from `SHA256SUMS.txt`, Authenticode signature, and `gh attestation verify` (see "Users verifying a release").

## Unverified / changes fast
- Action majors (`checkout@v7`, `setup-dotnet@v6`, `upload-artifact@v7`, `download-artifact@v7`, `azure/login@v3`) follow [[Desktop Testing Crash Reporting and CI]] and weren't re-checked; `attest-build-provenance@v4` is current per its README but its inputs weren't shown there (**unverified** `subject-path`).
- Runner label `windows-11-arm` for public repos: **unverified** for private-repo availability and pricing.
- Velopack 1.2.161 `--azureTrustedSignFile` behaviour on hosted runners (does it fetch the dlib itself?): **unverified**; the docs say 1.3+ signs directly without signtool.
- Velopack asset file names per channel, and the claim that installed apps default to their packed channel: from knowledge, **unverified** today.
- Key Vault RBAC role names for AzureSignTool and the DigiCert timestamp URL: **unverified**.
- Artifact Signing eligibility (organisations in the UK and other listed countries; individuals US/Canada only) is from [[Desktop Starter Template]], checked 2026-11-27; it has changed before.
- `zizmor` availability and flags; Microsoft Store CLI (`msstore`) submission details; Tauri macOS signing environment variable names (all from knowledge, not re-checked 2026-12-01).

## Real-world references
- [[Postmortems - Supply Chain and Update Failures]] — real update and build-pipeline compromises; the reason for SHA-pinned actions, OIDC and provenance.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — bad releases and why the update-test gate and rollback plan exist.
- [[Platform Policies and Guidelines Directory]] — winget, Microsoft Store and SmartScreen policy pages.
- [[Reference Repos - Windows Desktop Apps]] — open-source Windows apps whose release workflows show signing and winget in practice.
- https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions — pinning actions, token permissions, `pull_request_target` risks.
- https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/configuring-openid-connect-in-azure — the OIDC federated credential setup used here.
- https://github.com/microsoft/winget-pkgs — manifest rules and the validation labels in the error table.
- https://slsa.dev/ — the provenance levels behind `attest-build-provenance`.

## Sources
- https://docs.velopack.io/packaging/signing — `--signParams`, `--signTemplate` with `{{file}}`/`{{file...}}`, `--azureTrustedSignFile` (cross-platform from 1.3), `--signParallel`, metadata.json fields, `DefaultAzureCredential`, Certificate Profile Signer role (checked 2026-11-28)
- https://www.nuget.org/packages/Velopack — 1.2.161 stable, 1.3.39 prerelease (checked 2026-11-28)
- https://github.com/vcsjones/AzureSignTool — `-kvu`, `-kvc`, `-kvm` (DefaultAzureCredential incl. Azure CLI), `-tr`, `-td`, `-fd`, version 7.0.1 needs the .NET 10 SDK (checked 2026-11-28)
- https://github.com/Azure/artifact-signing-action — `@v2`, inputs, Windows runners only, use the Artifact Signing timestamp server (checked 2026-11-28)
- https://github.com/actions/attest-build-provenance — v4 wraps `actions/attest` (checked 2026-11-28)
- https://github.com/microsoft/winget-create/blob/main/doc/update.md — `--urls` with `'<url>|<arch>'`, `--release-notes-url`, `--submit`, `--token` (checked 2026-11-28)
- https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-with-dotnet-test — `dotnet test --solution` in MTP mode (checked 2026-11-28)
- https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions - permissions, script injection, pinning (knowledge, not fetched 2026-12).
- https://cli.github.com/manual/gh_attestation_verify - attestation verification (knowledge).
- https://v2.tauri.app/distribute/ - Tauri signing and updater (knowledge; check before use).

## Related
- [[Template - .NET Solution Conventions]] · [[Template - WPF Tray Utility]] · [[Template - WinUI 3 App]] · [[Template - .NET CLI Tool]]
- [[Desktop Testing Crash Reporting and CI]] · [[Desktop App Release Checklist]] · [[From Zero to Shipped Walkthrough]]
- [[Code Signing and SmartScreen]] · [[Auto-Update Options]] · [[Packaging and Installers]] · [[Antivirus False Positives]]
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Versioning, Changelogs and Release Notes]] · [[Git and GitHub Workflow for a Solo Dev]]
