---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [build-kit, security, supply-chain, dependencies, ci]
source: claude-chat
cssclasses: [sec-buildkit]
type: checklist
summary: "How to pick, pin, audit and update NuGet and npm packages and GitHub Actions: lockfiles, NuGetAudit, dotnet package list --vulnerable, npm audit and audit signatures, Dependabot and Renovate config files, CycloneDX SBOMs, build attestations, SHA-pinned actions, and catching typosquats and AI-hallucinated package names."
use-when: ["adding a new NuGet or npm package", "an AI assistant suggested a package you've never heard of", "setting up Dependabot or Renovate on a repo", "making CI fail on vulnerable dependencies", "producing an SBOM or build provenance for a release", "hardening GitHub Actions workflows"]
stack: [csharp, dotnet, nuget, nodejs, npm, pnpm, github-actions, luau]
level: intermediate
---

# Dependency and Supply-Chain Hygiene

Every package you add is code written by a stranger that runs with your app's permissions, and every CI action is code that runs with your signing keys. This note is the working routine: how to choose, lock, audit, update and prove what went into a build.

> [!summary] TL;DR
> - **Before adding a package:** does it exist on the real registry, is the name spelled right, who publishes it, when was it last released, how many dependents, does it pull in 200 transitive packages? AI assistants invent plausible package names ("slopsquatting"); check every new name on nuget.org / npmjs.com first.
> - **Lock everything:** `packages.lock.json` + `RestoreLockedMode` in CI for .NET; committed `package-lock.json`/`pnpm-lock.yaml` + `npm ci` / `pnpm install --frozen-lockfile` for Node.
> - **Audit in CI:** NuGetAudit with `NuGetAuditMode=all` (warnings as errors for high/critical), `dotnet package list --vulnerable --include-transitive` (.NET 10 form; `dotnet list package` on 9 and earlier), `npm audit --audit-level=high --omit=dev`, `npm audit signatures`.
> - **Update on a schedule with a cooldown:** Dependabot or Renovate, grouped minor/patch PRs weekly, a few days' cooldown so you don't install a hijacked release in its first hours.
> - **GitHub Actions pinned by full commit SHA**, `permissions: {}` at the top, secrets only in the release job behind a protected environment.
> - **Ship proof:** CycloneDX SBOM per release, build provenance attestation, checksums file. Deep version: [[Secure Auto-Update and Supply-Chain Safety]].

## Use this note when

- You're about to `dotnet add package` or `npm install` something new.
- You're setting up a new repo's CI and update bot.
- A release needs an SBOM, checksums or provenance.
- A vulnerability alert lands and you need to know what to do.

Read something else when:
- You need the full update-channel threat model and signed-manifest code: [[Secure Auto-Update and Supply-Chain Safety]].
- You want architecture-level dependency rules (layers, internal packages): [[Modularity and Dependency Management]].
- You want the Git/GitHub workflow basics: [[Git and GitHub Workflow for a Solo Dev]].

## 1. Choosing a package (the 2-minute check)

Do this for every new direct dependency. Paste the checklist into your AI assistant's instructions so it does it too.

- [ ] **It exists and the name is exact.** Open `https://www.nuget.org/packages/<Name>` or `https://www.npmjs.com/package/<name>`. AI tools hallucinate names roughly in the single-digit-to-20% range in published studies (2024–2025); attackers register those names. If the assistant can't link the registry page and repo, don't install.
- [ ] **Publisher is who you think.** NuGet: "Owners" and the reserved-prefix tick (e.g. `Microsoft.*`). npm: maintainers list and the linked GitHub repo; check the repo's `package.json` `name` matches.
- [ ] **Not a typosquat.** Compare to the popular name: `newtonsoft.json` vs `Newtonsoft.Json` is fine (NuGet IDs are case-insensitive) but `Newtonsof.Json`, `Newtonsoft.Jsons`, `reqeusts`, `cross-env.js`, `@types-node` are classic traps. Scoped npm packages (`@org/name`) are harder to squat.
- [ ] **Alive.** Release in the last 12 months, issues answered, more than one maintainer for anything security-critical.
- [ ] **Small.** Check the transitive tree: `npm view <pkg> dependencies`, or install in a scratch folder and run `npm ls --all | wc -l`; for NuGet look at the "Dependencies" tab. Prefer the package that pulls in nothing.
- [ ] **Licence fits selling closed-source.** MIT, BSD, Apache-2.0, MS-PL fine. GPL/AGPL is a problem for a closed paid app; LGPL needs dynamic linking care. See [[Open Source, Closed Source and Licences]].
- [ ] **No install scripts you didn't expect** (npm `preinstall`/`postinstall`). `npm view <pkg> scripts`.
- [ ] **Do you need it at all?** A 20-line helper you own beats a package for left-pad-sized jobs. In .NET the BCL covers JSON, HTTP, crypto, compression and DI.

Decision guide:

| Situation | Choice |
|---|---|
| BCL / Node built-in can do it | Use the built-in |
| Security-critical (crypto, auth, parsing untrusted formats) | Only well-known, audited, multi-maintainer packages; pin exact versions; read diffs on update |
| UI kit, charting, dev tooling | Popular package, normal update flow |
| Tiny helper, single maintainer, last release 4 years ago | Copy the logic (respect licence) or write it |
| Name suggested by an AI and you can't find it on the registry | Stop. It may not exist yet, or worse, it exists because an attacker registered it |

## 2. Lockfiles and reproducible restores

### .NET (NuGet)

Not run — check before use.
```xml
<!-- Directory.Build.props at the repo root -->
<Project>
  <PropertyGroup>
    <!-- Write packages.lock.json for every project; commit them -->
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
    <!-- In CI, fail if the lock file would change -->
    <RestoreLockedMode Condition="'$(CI)' == 'true'">true</RestoreLockedMode>

    <!-- NuGet audit: check direct AND transitive packages on restore -->
    <NuGetAudit>true</NuGetAudit>
    <NuGetAuditMode>all</NuGetAuditMode>
    <NuGetAuditLevel>low</NuGetAuditLevel>
    <!-- Make high/critical advisories break the build (NU1903 high, NU1904 critical) -->
    <WarningsAsErrors>$(WarningsAsErrors);NU1903;NU1904</WarningsAsErrors>
  </PropertyGroup>
</Project>
```

Not run — check before use.
```xml
<!-- Directory.Packages.props: central package management, one version per package for the whole repo -->
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <CentralPackageTransitivePinningEnabled>true</CentralPackageTransitivePinningEnabled>
  </PropertyGroup>
  <ItemGroup>
    <PackageVersion Include="CommunityToolkit.Mvvm" Version="8.4.0" />
    <PackageVersion Include="Microsoft.Data.Sqlite" Version="9.0.0" />
  </ItemGroup>
</Project>
```

Not run — check before use.
```xml
<!-- nuget.config: one source, plus package source mapping so a package can only come from where you expect -->
<configuration>
  <packageSources>
    <clear />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="nuget.org">
      <package pattern="*" />
    </packageSource>
  </packageSourceMapping>
</configuration>
```

Why source mapping matters: if you ever add a private feed, mapping stops "dependency confusion" (a public package with your private package's name winning the restore).

Version numbers above are placeholders; set your own.

### Node (npm / pnpm)

- Commit `package-lock.json` (or `pnpm-lock.yaml`). Never `.gitignore` it for apps.
- CI uses `npm ci` (fails if lockfile and `package.json` disagree) or `pnpm install --frozen-lockfile`.
- Consider `ignore-scripts=true` in `.npmrc` for CI and dev machines, then allow-list the few packages that genuinely need build scripts (pnpm 10+ blocks dependency lifecycle scripts by default. pnpm 11/12 use `allowBuilds: { esbuild: true }` in `pnpm-workspace.yaml` and stop with `ERR_PNPM_IGNORED_BUILDS` otherwise; pnpm 10 used `onlyBuiltDependencies`. `pnpm approve-builds <pkg>` writes the right key. Confirmed with pnpm 12.23.0 in the AI Build Kit build checks, 2026-11-28).
- Pin exact versions for security-critical deps (`"save-exact": true` in `.npmrc` or `npm i -E`).
- Use `overrides` (npm) / `pnpm.overrides` to force a patched transitive version when upstream is slow.

Not run — check before use.
```ini
# .npmrc (project)
save-exact=true
ignore-scripts=true
audit-level=high
fund=false
```

Not run — check before use.
```json
{
  "overrides": {
    "some-transitive-lib": "2.3.5"
  }
}
```

### Roblox / Luau

- Wally (`wally.toml` + `wally.lock`) or pesde for packages; commit the lockfile.
- Rokit/Aftman pin tool versions (`rokit.toml`). See [[Roblox Dev Tooling]].
- Free models from the Toolbox are unreviewed dependencies: scan for `require(<number>)`, `getfenv`, `loadstring`, `MarketplaceService` calls you didn't write, and hidden `Script` objects inside meshes or folders.

## 3. Auditing: commands that fail the build

### .NET

Not run — check before use.
```powershell
# .NET 10 SDK (noun-first form)
dotnet package list --vulnerable --include-transitive
dotnet package list --deprecated
dotnet package list --outdated --highest-minor
dotnet package list --include-transitive --vulnerable --format json > deps-vuln.json

# .NET 9 SDK and earlier (verb-first form)
dotnet list package --vulnerable --include-transitive
```

Confirmed 2026-11-28 on Microsoft Learn: the noun-first `dotnet package list` arrived in .NET 10; `--vulnerable` can't be combined with `--deprecated` or `--outdated`; `--format json` exists from SDK 7.0.200; from .NET 10 the command restores automatically (use `--no-restore` to skip).

`dotnet package list --vulnerable` exits 0 even when it finds issues (**unverified** for .NET 10; it did in earlier SDKs). So the real gate is NuGetAudit + `WarningsAsErrors` during `dotnet restore`/`build`. Use the JSON report as an artefact, or parse it:

Not run — check before use.
```powershell
$report = dotnet package list --vulnerable --include-transitive --format json | ConvertFrom-Json
$hits = $report.projects.frameworks.topLevelPackages + $report.projects.frameworks.transitivePackages |
        Where-Object { $_.vulnerabilities }
if ($hits) { $hits | Format-Table id, resolvedVersion; exit 1 }
```

### Node

Not run — check before use.
```bash
npm ci
npm audit --audit-level=high --omit=dev      # non-zero exit at high or critical, production deps only
npm audit signatures                         # registry signatures AND provenance attestations
npm outdated                                 # informational
npx --yes lockfile-lint --path package-lock.json --type npm --allowed-hosts npm --validate-https
```

Confirmed 2026-11-28 on docs.npmjs.com: `--audit-level` accepts `info|low|moderate|high|critical|none` and only changes the exit threshold; `npm audit signatures` verifies registry signatures and provenance attestations. `lockfile-lint` flags are **unverified**.

pnpm equivalent: `pnpm audit --audit-level high --prod`.

### What to do with an alert

| Alert | Action |
|---|---|
| Direct dep, fix version exists | Bump, run tests, ship in next patch |
| Transitive, parent has a fixed release | Bump the parent |
| Transitive, no parent fix | `overrides` / central transitive pin to the patched version; test |
| Dev-only dep (build tool) | Lower urgency unless it runs on CI with secrets |
| Not reachable in your code | Document why in the PR, set a reminder, still bump when possible |
| No fix at all, reachable | Replace the package, or wrap and validate its inputs; consider a hotfix release |

## 4. Update bots

### Dependabot (built into GitHub)

Confirmed 2026-11-28 on GitHub Docs: `schedule.interval` accepts `daily`, `weekly`, `monthly`, `quarterly`, `semiannually`, `yearly` or `cron`; `groups` support `dependency-type`, `patterns`, `exclude-patterns`, `update-types`; `cooldown` supports `default-days` and `semver-major-days`/`semver-minor-days`/`semver-patch-days`, applies to version updates only (security updates are not delayed), and is supported for NuGet, npm and GitHub Actions.

Not run — check before use.
```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "nuget"
    directory: "/"
    schedule:
      interval: "weekly"
      day: "monday"
    open-pull-requests-limit: 5
    cooldown:
      default-days: 3
      semver-major-days: 14
    groups:
      nuget-minor-patch:
        update-types: ["minor", "patch"]

  - package-ecosystem: "npm"
    directory: "/web"
    schedule:
      interval: "weekly"
    cooldown:
      default-days: 5
      semver-major-days: 30
    groups:
      dev-tooling:
        dependency-type: "development"
        update-types: ["minor", "patch"]
      prod-minor-patch:
        dependency-type: "production"
        update-types: ["minor", "patch"]

  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "monthly"
    groups:
      actions:
        patterns: ["*"]
```

Dependabot updates SHA-pinned actions and keeps the `# vX.Y.Z` comment in sync (**unverified** that the comment is always updated; check a PR).

### Renovate (more control, auto-merge)

Not run — check before use.
```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["config:recommended", "helpers:pinGitHubActionDigests"],
  "timezone": "Europe/London",
  "schedule": ["before 6am on monday"],
  "minimumReleaseAge": "3 days",
  "lockFileMaintenance": { "enabled": true, "schedule": ["before 6am on the first day of the month"] },
  "packageRules": [
    {
      "matchUpdateTypes": ["minor", "patch", "pin", "digest"],
      "matchDepTypes": ["devDependencies"],
      "automerge": true
    },
    {
      "matchPackageNames": ["System.Security.Cryptography.*", "libsodium*", "NSec*"],
      "automerge": false,
      "labels": ["security-review"]
    },
    { "matchUpdateTypes": ["major"], "dependencyDashboardApproval": true }
  ]
}
```

Confirmed 2026-11-28: the `packageRules` + `matchUpdateTypes` + `automerge` shape appears in Renovate docs; `minimumReleaseAge` and `lockFileMaintenance` option names exist; `helpers:pinGitHubActionDigests` ("Pin `github-action` digests") is a listed helper preset. **unverified:** `config:recommended` preset name (widely used as of 2025) and `matchPackageNames` glob behaviour in your Renovate version.

Which one?

| Need | Pick |
|---|---|
| Zero setup, GitHub only, security PRs | Dependabot |
| Auto-merge dev deps, schedules, dashboards, monorepo rules | Renovate |
| Both | Don't. Two bots fight over the same PRs |

Auto-merge rule of thumb for a solo dev: auto-merge dev-tooling minor/patch when tests pass; review by hand anything in crypto, auth, serialisation, updater, licensing and anything that runs at install time.

## 5. GitHub Actions hardening

- [ ] **Pin third-party actions to a full 40-character commit SHA** with a version comment. Tags can be moved; the `tj-actions/changed-files` incident (March 2025) rewrote tags to leak secrets from thousands of repos.
- [ ] `permissions: {}` at workflow level; grant per job (`contents: read`, `id-token: write`, `attestations: write` only where needed).
- [ ] No `pull_request_target` that checks out PR code with secrets available.
- [ ] Don't interpolate untrusted values (`${{ github.event.issue.title }}`, branch names) straight into `run:`; pass them via `env:` and quote.
- [ ] Release job runs on tags only, in a protected `environment` with required reviewers (you) so a pushed tag from a stolen token still waits.
- [ ] Prefer OIDC to cloud signing (Azure Artifact Signing, npm trusted publishing) over long-lived secrets.
- [ ] Turn on the repo/org setting that requires actions to be pinned to SHAs if available (**unverified**: GitHub announced SHA-pinning enforcement in policy settings in 2025).
- [ ] Use `step-security/harden-runner` or similar egress auditing on release jobs (optional).
- [ ] `persist-credentials: false` on `actions/checkout` when later steps don't push.

Not run — check before use.
```yaml
# .github/workflows/release.yml (shape only; replace SHAs with real ones from each action's releases page)
name: release
on:
  push:
    tags: ["v*.*.*"]

permissions: {}

jobs:
  build:
    runs-on: windows-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@<FULL_40_CHAR_SHA> # v4.x.x
        with:
          persist-credentials: false
      - uses: actions/setup-dotnet@<FULL_40_CHAR_SHA> # v4.x.x
        with:
          global-json-file: global.json
      - run: dotnet restore --locked-mode
      - run: dotnet build -c Release --no-restore
      - run: dotnet test -c Release --no-build
      - run: dotnet publish src/MyApp -c Release -r win-x64 --self-contained -o out
      - name: SBOM
        run: |
          dotnet tool install --global CycloneDX
          dotnet-CycloneDX MyApp.sln -o out -fn bom.json -F Json
      - uses: actions/upload-artifact@<FULL_40_CHAR_SHA> # v4.x.x
        with: { name: app, path: out }

  publish:
    needs: build
    runs-on: ubuntu-latest
    environment: production          # protected: required reviewer
    permissions:
      contents: write                # create the GitHub release
      id-token: write                # OIDC for attestations / signing
      attestations: write
    steps:
      - uses: actions/download-artifact@<FULL_40_CHAR_SHA> # v4.x.x
        with: { name: app, path: out }
      - run: cd out && sha256sum * > SHA256SUMS.txt
      # attest-build-provenance v4 is a wrapper over actions/attest; new workflows should use actions/attest
      - uses: actions/attest@<FULL_40_CHAR_SHA> # vX.x.x
        with:
          subject-path: "out/*"
      # signing step (Azure Artifact Signing / signtool) goes in the Windows job; see Secure Auto-Update note
```

How to get a SHA: open the action's GitHub Releases page, click the tag, copy the full commit hash. Or `git ls-remote https://github.com/actions/checkout refs/tags/v4.2.2`. Note annotated tags return a tag object; use the `^{}` dereferenced line.

## 6. SBOM, checksums and provenance

| Artefact | Tool | Command |
|---|---|---|
| .NET SBOM (CycloneDX JSON) | `CycloneDX` dotnet tool | `dotnet tool install --global CycloneDX` then `dotnet-CycloneDX MyApp.sln -o out -fn bom.json -F Json` |
| Node SBOM | npm built-in | `npm sbom --sbom-format=cyclonedx --sbom-type=application --omit=dev > bom.json` |
| Alternative multi-ecosystem SBOM | Syft | `syft dir:. -o cyclonedx-json=bom.json` (**unverified** flags) |
| Scan an SBOM for vulns | Grype / OSV-Scanner | `grype sbom:bom.json`, `osv-scanner --sbom=bom.json` (**unverified** flags; osv-scanner v2 changed CLI) |
| Checksums | coreutils / PowerShell | `sha256sum * > SHA256SUMS.txt` / `Get-FileHash -Algorithm SHA256` |
| Build provenance | GitHub attestations | `actions/attest` in CI (`attest-build-provenance` v4 now wraps it); users run `gh attestation verify MyApp-Setup.exe --repo OWNER/REPO` |
| npm package provenance | npm | `npm publish --provenance` from GitHub Actions with `id-token: write`, or trusted publishing (OIDC, no npm token) |

Confirmed 2026-11-28: CycloneDX .NET install (`dotnet tool install --global CycloneDX`), invocation `dotnet-CycloneDX <path> -o <dir> -fn <file> -F Json`, accepts `.sln`/`.slnx`/`.csproj`; default spec version 1.7. `npm sbom` supports `--sbom-format cyclonedx|spdx`, `--sbom-type library|application|framework`, `--omit`.

What to publish with each release: installer, `SHA256SUMS.txt`, `bom.json`, and a line in the release notes on how to verify (`gh attestation verify ...`). For a security tool (a 2FA authenticator, a file encryptor), this is a selling point; see [[Selling a Security App]].

## 7. Typosquatting and AI-hallucinated packages

The 2025-era threat: an AI assistant writes `npm install fast-json-sanitizer` or `dotnet add package Microsoft.Extensions.SecureConfig` (invented names). Attackers watch for commonly hallucinated names and publish malware under them.

Rules to put in your AI instructions / `CLAUDE.md`:

Not run — check before use.
```markdown
## 7b. Other ecosystems: Python, Dart/Flutter, containers, game engines

### Python (uv)

| Step | Command / setting |
|---|---|
| Lock | `uv lock` writes `uv.lock`; commit it |
| Reproducible install in CI and Docker | `uv sync --locked` (fails if the lock is out of date) |
| Upper-bound fast-moving 0.x packages | `fastapi>=0.165,<0.166`, `discord.py>=2.7,<2.8` |
| Audit | `uvx pip-audit` against an exported requirements file, or a scanner that reads `uv.lock` (check current tool support) |
| Cooldown for new releases | uv's `exclude-newer` setting resolves as if it were an earlier date (useful for "no release younger than N days"; check the current setting format) |
| Never | `pip install` into a global interpreter in CI; `--extra-index-url` mixing a private index with PyPI (dependency confusion) |

Not run — check before use.

```bash
uv lock --check                       # CI: lockfile matches pyproject
uv sync --locked
uv export --format requirements-txt --no-hashes > /tmp/req.txt
uvx pip-audit -r /tmp/req.txt --strict
```

### Dart / Flutter
- Commit `pubspec.lock` for apps (not for published packages).
- `flutter pub outdated` monthly; `dart pub deps` to see why a transitive package is there.
- Check the publisher (verified publisher badge on pub.dev), likes and "pub points" before adding.

### Containers
- Pin base images by digest in release builds: `FROM python:3.12-slim@sha256:<digest>`; let Dependabot's `docker` ecosystem bump the digest.
- Copy tools from official images by version (`COPY --from=ghcr.io/astral-sh/uv:0.13.2 ...`), never `curl | sh` in a Dockerfile.
- Scan images in CI (Trivy, Grype or Docker Scout) and fail on critical issues with a fix available.

### Unity, Godot and Roblox assets
- Asset Store / Asset Library packages are code too: read editor scripts before importing; prefer packages with source and a known publisher.
- Roblox Toolbox models can contain hidden scripts (backdoors that `require` remote modules). Search every inserted model for `Script`, `require(` with numeric ids, and `getfenv`; delete what you did not expect.
- Pin Wally package versions exactly for anything that touches data or purchases.

## 7c. Licence hygiene

| Licence family | Safe for a closed-source paid app? | Notes |
|---|---|---|
| MIT, BSD, Apache-2.0, ISC, Zlib | Yes | Keep the notices; Apache-2.0 also has a patent clause and NOTICE file |
| MPL-2.0 | Usually | File-level copyleft: changes to those files must be shared |
| LGPL | With care | Dynamic linking and allowing relinking; check obligations per platform (hard on iOS) |
| GPL, AGPL | No, unless your app is also GPL/AGPL | AGPL covers network use, which matters for SaaS |
| "Source available" (BSL, SSPL, Elastic, Commons Clause) | Read the terms | Often bans competing hosted offerings |
| No licence | No | Default copyright: you may not use it |

Not run — check before use. Generate a licence report in CI:

```bash
# Node
npx license-checker-rseidelsohn --production --onlyAllow "MIT;BSD-2-Clause;BSD-3-Clause;Apache-2.0;ISC;0BSD;MPL-2.0"
# .NET (dotnet-project-licenses tool; check current name and flags)
dotnet tool run dotnet-project-licenses --input MySolution.slnx
# Python
uvx pip-licenses --from=mixed --fail-on="GPL;AGPL"
```

Ship a "Third-party notices" screen or file built from the report ([[Open Source, Closed Source and Licences]]).

## 7d. Dependency review on pull requests

Not run — check before use.

```yaml
# .github/workflows/dependency-review.yml
name: dependency-review
on: [pull_request]
permissions:
  contents: read
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: high
          deny-licenses: GPL-3.0-only, AGPL-3.0-only
          comment-summary-in-pr: on-failure
```

It diffs the manifests and lockfiles in the PR and fails when a new dependency has a known high-severity advisory or a denied licence. The action major (`v4`) is **unverified** for 2026-12; pin to a SHA.

## Dependency rules for AI assistants
- Do not add a new package without telling me: name, registry URL, publisher, latest version, weekly downloads, licence.
- Prefer the .NET BCL / Node built-ins. Justify any new package in one sentence.
- Never add a package whose registry page you have not seen in this session.
- Never run install scripts or `npx` on unknown packages.
- Exact versions only for security-critical packages (crypto, auth, parsing, updater).
```

Red flags on a registry page:
- Published days ago, one version, no repo link, or a repo link to an unrelated project.
- README copied from a popular package.
- Name is a popular name plus `-js`, `.net`, `-cli`, `-utils`, or a letter swap.
- npm `postinstall` that downloads or runs something.
- NuGet package with a `.targets`/`.props` file or `tools/install.ps1` that executes during build (build-time code runs on your machine with your keys).

Defensive extras:
- Socket.dev, Snyk or GitHub's dependency review action on PRs flag new risky packages (**unverified**: current free tiers).
- `actions/dependency-review-action` fails a PR that adds a vulnerable or disallowed-licence package.

## 8. Routine (put it in your weekly/monthly review)

| Cadence | Task |
|---|---|
| Every PR | CI: locked restore, NuGetAudit, `npm audit --audit-level=high --omit=dev`, dependency review |
| Weekly | Merge grouped bot PRs after tests; read changelogs for majors |
| Monthly | Lockfile maintenance; `dotnet package list --deprecated`; `npm outdated`; remove unused packages |
| Each release | SBOM, checksums, attestation, signed binaries; note dependency changes in changelog |
| Quarterly | Review who has access to package registries, GitHub, signing; rotate tokens; check 2FA/passkeys on npm, NuGet, GitHub, Microsoft Partner Center, Roblox |

Ties into [[Solo Dev Weekly Operating System]] and [[Release Readiness Checklist - Any App]].

## Checklist

- [ ] Lockfiles committed; CI restores in locked/frozen mode.
- [ ] NuGetAudit `all` with high/critical as errors; `npm audit` gate at `high`.
- [ ] Package source mapping (NuGet) / single registry (npm) configured.
- [ ] Dependabot or Renovate configured with grouping and a cooldown.
- [ ] Every third-party action pinned to a full SHA; `permissions: {}`.
- [ ] Release job in a protected environment; OIDC instead of stored secrets where possible.
- [ ] SBOM + checksums + provenance attached to releases.
- [ ] 2FA (preferably passkeys/security keys) on every registry and store account.
- [ ] AI-assistant dependency rules written into the project's instructions.

## Worked example

**Situation:** an example TypeScript Discord bot (pnpm, Node 26, deployed with Docker). An AI agent proposes adding `discord-cooldown-manager` for command cooldowns, and the same week Dependabot opens a patch bump for a transitive dependency published 6 hours ago.

1. **The new package — 2-minute check ([[#1. Choosing a package (the 2-minute check)]]).**
   Not run — check before use.
   ```bash
   npm view discord-cooldown-manager name version time.created maintainers repository scripts --json
   ```
   Result: created 3 weeks ago, one version, no repository, a `postinstall` script. All red flags from [[#7. Typosquatting and AI-hallucinated packages]]. Decision: don't install; a cooldown map is 15 lines:
   ```ts
   const lastUse = new Map<string, number>();   // key: `${userId}:${command}`
   export function onCooldown(key: string, ms: number, now = Date.now()): boolean {
     const last = lastUse.get(key) ?? 0;
     if (now - last < ms) return true;
     lastUse.set(key, now);
     return false;
   }
   ```
2. **The Dependabot PR.** A cooldown should have held it back: set `cooldown` in `dependabot.yml` (and/or Renovate `minimumReleaseAge`) so new versions wait a few days ([[#4. Update bots]]). Close the PR; it comes back after the cooldown if the release is still up.
3. **Install scripts.** pnpm 12 blocks dependency build scripts unless listed in `allowBuilds` in `pnpm-workspace.yaml`; keep the list to what the bot actually needs (e.g. nothing, or `better-sqlite3`).
4. **CI gates.** `pnpm install --frozen-lockfile`, `pnpm audit --audit-level high --prod`, `actions/dependency-review-action` on PRs, every action pinned to a full SHA ([[#5. GitHub Actions hardening]]).
5. **Docker image.** Build from the lockfile (`pnpm fetch` + `pnpm install --offline --frozen-lockfile --prod`), use a slim, version-pinned base image, and rebuild monthly so OS patches land.
6. **Write the rule down.** Add the "Dependency rules for AI assistants" block to the bot's `CLAUDE.md` so the next suggestion comes with registry evidence.

## Second worked example: discord.py bot going public

**Situation:** a Python bot ([[Template - discord.py Bot]]) is about to be listed publicly; it will hold a token with access to thousands of servers, so a compromised dependency means a hijacked bot.

1. **Inventory:** `uv tree` shows ~25 packages, mostly from `discord.py` (aiohttp and its helpers). Every direct dependency passes the 2-minute check; `aiosqlite` and `pydantic-settings` have active maintainers.
2. **Lock and pin:** `uv.lock` committed; CI runs `uv lock --check` and `uv sync --locked`. `discord.py` capped at `<2.8` so a new minor is a deliberate upgrade.
3. **Audit:** weekly scheduled CI job runs `pip-audit` on the exported requirements; high findings open an issue automatically.
4. **Container:** base image pinned by digest; Dependabot `docker` and `pip`/`uv` ecosystems weekly with a 3-day cooldown; image scanned with Trivy before deploy.
5. **Actions:** all pinned to SHAs; `permissions: {}` at the top; the deploy job is the only one with the registry token, in a protected environment.
6. **Token blast radius:** token in the host's secret store; default intents only; `AllowedMentions.none()`; a documented rotation runbook ([[Discord Bot Security, Permissions and Abuse Prevention]]).
7. **Done when:** a PR adding an unknown package fails dependency review, a typo'd package name is caught in review because the checklist asks for the registry link, and the SBOM for each release is attached.

## What great looks like
- [ ] Every direct dependency has a one-line reason in the PR that added it and passed the 2-minute check (real registry page, maintainer, recent release, sane transitive count).
- [ ] Lockfiles committed for every ecosystem; CI installs in locked/frozen mode only.
- [ ] Audit gates in CI for production dependencies at high/critical; scheduled weekly audit so new advisories on old code surface.
- [ ] One update bot with grouped PRs and a cooldown; security updates allowed through immediately.
- [ ] GitHub Actions pinned to SHAs, least-privilege `permissions`, secrets only in protected release environments.
- [ ] Dependency review on PRs blocks known-vulnerable and disallowed-licence additions.
- [ ] Each release ships checksums, an SBOM and provenance; container images pinned by digest and scanned.
- [ ] A licence report exists and third-party notices ship with the app.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Suggesting a package that does not exist (or a near-miss name) | Slopsquatting: attackers register those names | Open the registry page; check publisher, downloads, repo link |
| Adding a dependency for a few lines of code (`left-pad` style) | More attack surface than value | Write the 10 lines, with a test |
| `npm install` instead of `npm ci` in CI; `pip install` without a lock | Unreviewed versions in builds | Frozen/locked installs |
| `npm audit fix --force` | Silent major upgrades and breakage | Upgrade the specific package; test |
| Pinning actions to `@main` or `@master` | Any push to that branch runs in your CI | Full SHA with a version comment |
| Piping `curl` output straight into `bash` in Dockerfiles and CI | Unverified code with your secrets | Versioned images or checksummed downloads |
| Copying code from a GPL project into a closed app | Licence violation | Check the licence first; prefer permissive alternatives |
| Ignoring transitive vulnerabilities because "we don't call that" | Often wrong, and scanners will keep flagging it | Upgrade, or document the non-exploitability with a dated note |
| Mixing private and public indexes without scoping | Dependency confusion | Scoped registries (`@org:registry`), single index per package |

## Pitfalls

- **Lockfile committed but CI runs `npm install`.** It silently updates. Fix: `npm ci`.
- **Auditing only top-level NuGet packages.** The old default (`direct`) missed transitive issues. Fix: `NuGetAuditMode=all` (default became `all` for .NET 10 projects; **unverified**).
- **Auto-merging everything.** A hijacked patch release ships in hours. Fix: cooldown/minimumReleaseAge of a few days, and no auto-merge for runtime security-critical deps.
- **Pinning actions by tag "v4".** Tags move. Fix: full SHA + comment, let Dependabot bump.
- **`pull_request_target` + checkout of PR head.** Gives fork code your secrets. Fix: use `pull_request`, or never check out untrusted code in that job.
- **SBOM generated from the source tree, not what shipped.** Fix: generate in the same job as the publish output, from the locked restore.
- **Trusting download counts alone.** They can be inflated. Fix: look at publisher, repo, history and dependents too.
- **Leaving an unused package in.** Still an attack surface and still gets alerts. Fix: monthly prune.
- **Private package names that exist publicly.** Dependency confusion. Fix: scopes (`@yourorg/`) on npm, reserved prefix + source mapping on NuGet.
- **Installing a package just to look at it.** Install scripts run on install. Fix: `npm view` / the registry page first, or inspect in a throwaway container.

## FAQ

**How many dependencies is too many?** There's no fixed number; what matters is that each one passes the 2-minute check and you can name why it's there. A small app with hundreds of transitive packages usually has one heavy dependency worth replacing.

**Should I pin exact versions?** Lockfiles pin everything already. In the manifest, use exact versions for security-critical packages (crypto, auth, updater) and normal ranges elsewhere.

**Dependabot or Renovate?** Dependabot is built into GitHub and enough for most repos; Renovate has richer grouping, scheduling and `minimumReleaseAge`. Pick one, not both.

**Is `npm audit` noise worth fixing?** Gate on high/critical in production dependencies (`--omit=dev`); triage the rest monthly. Many dev-only advisories don't affect shipped code.

**What about Roblox and Wally packages?** Same rules: check the author and repo on https://wally.run, pin versions in `wally.toml`, read the code of small packages (Luau packages run with full server access in your game).

**What's the minimum for GitHub Actions?** Pin third-party actions to a full commit SHA, set `permissions:` to the least needed (start from `{}`), and never expose secrets to `pull_request_target` jobs that run fork code.

**Do I need an SBOM for a small app?** Not legally for most consumer apps today, but it's one CI step and makes "are we affected by CVE-X?" a search instead of a guess.
**What about Python?** Same routine with uv: `uv.lock` committed, `uv sync --locked` in CI, cap 0.x packages, `pip-audit` on a schedule. See section 7b.

**Do Roblox Toolbox models count as dependencies?** Yes, and they are the most common source of backdoors in Roblox games. Inspect every script inside an inserted model.

**How long should the update cooldown be?** A few days (3–7) for normal updates catches most hijacked releases, which are usually spotted within hours to days. Security fixes skip the cooldown.

## Unverified / changes fast

- Dependabot option details were confirmed 2026-11-28; GitHub adds options often.
- `dotnet package list` syntax confirmed 2026-11-28 for .NET 10; exit-code behaviour of `--vulnerable` **unverified**.
- Renovate preset names and `minimumReleaseAge` value format **unverified** (research tools hit a limit mid-session).
- `actions/attest-build-provenance` is at v4 and is a wrapper over `actions/attest`; its README says new implementations should use `actions/attest` (confirmed 2026-11-28). Required permissions (`id-token: write`, `attestations: write`) and `gh attestation verify` flags are from knowledge, **unverified**.
- npm trusted publishing (OIDC, no long-lived token) became generally available in 2025; exact setup steps **unverified**.
- pnpm script allow-list key: confirmed `allowBuilds` on pnpm 12.23.0 (2026-11-28); `onlyBuiltDependencies` applies to pnpm 10 only.
- AI package-hallucination rates vary by model and study; treat the "single digits to ~20%" range as indicative only.
- `actions/dependency-review-action` major (v4 above), its input names, and Dependabot's uv support status on 2026-12-01.
- uv's `exclude-newer` value format and whether `pip-audit` reads `uv.lock` directly.
- Licence-report tool names and flags (`license-checker-rseidelsohn`, `dotnet-project-licenses`, `pip-licenses`).

## Real-world references

- [[Postmortems - Supply Chain and Update Failures]] — event-stream, ua-parser-js, xz-utils, tj-actions/changed-files and similar incidents.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — projects with mature Dependabot/Renovate setups.
- [[Standards, RFCs and Specs Every App Developer Meets]] — SPDX, CycloneDX and SemVer.
- OpenSSF Scorecard — https://github.com/ossf/scorecard
- SLSA framework — https://slsa.dev/
- GitHub Dependabot options reference — https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference
- NuGet Audit — https://learn.microsoft.com/en-us/nuget/concepts/auditing-packages

## Sources

- GitHub Docs, Dependabot options reference (intervals, groups, cooldown): https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference (checked 2026-11)
- Microsoft Learn, `dotnet package list`: https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-package-list (checked 2026-11)
- npm Docs, `npm audit`: https://docs.npmjs.com/cli/v11/commands/npm-audit (checked 2026-11)
- npm Docs, `npm sbom`: https://docs.npmjs.com/cli/v11/commands/npm-sbom (checked 2026-11)
- CycloneDX .NET tool: https://github.com/CycloneDX/cyclonedx-dotnet (checked 2026-11)
- Renovate configuration options: https://docs.renovatebot.com/configuration-options/ (partially checked 2026-11)
- Microsoft Learn, NuGet auditing: https://learn.microsoft.com/nuget/concepts/auditing-packages (from knowledge)
- actions/attest-build-provenance README (v4 wraps actions/attest): https://github.com/actions/attest-build-provenance (checked 2026-11)
- Renovate helper presets (`helpers:pinGitHubActionDigests`): https://docs.renovatebot.com/presets-helpers/ (checked 2026-11)
- GitHub Docs, artifact attestations: https://docs.github.com/actions/security-for-github-actions/using-artifact-attestations (from knowledge)
- GitHub Docs, security hardening for Actions: https://docs.github.com/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions (from knowledge)
- https://docs.astral.sh/uv/ - `uv lock`, `uv sync --locked`, `uv export` (knowledge; behaviour also seen in the 2026-12-01 template build checks).
- https://github.com/pypa/pip-audit - Python vulnerability audit.
- https://github.com/actions/dependency-review-action - PR dependency diff and licence policy (knowledge, not fetched 2026-12).
- https://choosealicense.com and https://spdx.org/licenses/ - licence identifiers and obligations.

## Related

- [[Secure Coding Quick Checks by Stack]] · [[Release Readiness Checklist - Any App]] · [[Performance Budgets and Measurement Recipes]] · [[Reusable Feature Blueprints]]
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Code Signing and SmartScreen]] · [[Modularity and Dependency Management]]
- [[Git and GitHub Workflow for a Solo Dev]] · [[Open Source, Closed Source and Licences]] · [[Roblox Dev Tooling]] · [[Security Mistakes, Incidents and Threat Model]]
