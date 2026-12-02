---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, git]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "A complete solo-developer Git and GitHub setup for Windows: config, .gitattributes for code and game assets, trunk branching with self-PRs, signed commits, rulesets, CI and release workflows, LFS, worktrees for AI agents, and an undo and conflict cheat sheet."
use-when: ["setting up Git and GitHub on a new PC or repo", "writing CI and release workflows for a .NET app", "cutting a tagged release with checksums", "recovering from a Git mistake or merge conflict", "running several AI agents on one repo with worktrees"]
stack: [git, github, github-actions, gh-cli, git-lfs, dotnet]
level: intermediate
verified: 2026-11-28
---

# Git and GitHub Workflow for a Solo Dev

A lightweight process for working alone that still gives you history you can trust, releases you can rebuild, and a CI safety net. Test strategy and crash reporting are in [[Desktop Testing Crash Reporting and CI]]. The pre-release checklist is in [[Desktop App Release Checklist]]. Signing secrets are covered in [[Code Signing and SmartScreen]].

> [!summary] TL;DR
> - `main` is always releasable. Work on short `feat/` and `fix/` branches, open a PR **to yourself**, let CI pass, squash-merge.
> - Conventional Commits + SemVer tags (`v1.4.0`) + `gh release create --generate-notes` with checksums. Keep PDBs privately.
> - Two workflows cover most needs: **CI on PRs** and **release on `v*` tags** (`permissions: contents: write`). Pin actions, cache by lockfile, use OIDC instead of stored cloud keys.
> - Protect `main` with a **ruleset** (PR required, CI required, no force push), sign commits with your **SSH key**, turn on Dependabot and secret scanning.
> - Use `git worktree` to run several AI agents or branches side by side; LFS for art sources; `.gitattributes` for line endings and binary assets.
> - Git versions: 2.55 shipped 2026-06-29; the release after 2.56 is planned as **2.98** (December 2026) on the way to 3.0 (**plan may change**).

## Use this note when

- You set up Git on a new Windows PC or start a new repo.
- You need CI or release YAML for a .NET (or Rust/TS) desktop app.
- Something went wrong: lost commit, bad merge, pushed secret, conflict.
- You want several Claude Code sessions working on different branches at once.

Read instead: [[Desktop App Release Checklist]] for what to test before tagging; [[Versioning, Changelogs and Release Notes]] for version policy and changelog wording; [[Package Managers and Build Tools]] for the restore/cache commands inside CI; [[Code Review for a Solo Developer]] for how to review your own PRs.

## Versions (checked 2026-11)

| Tool | State | Notes |
|---|---|---|
| Git | **2.55** released 2026-06-29; **2.56** rc0 on 2026-09-11 (final expected end of September 2026) | 2.55 enables the Rust parts of the build by default, adds `git history` (for fixup-style history rewriting) and parallel hooks, per press coverage |
| Next Git | LWN reported the December 2026 release will be numbered **2.98**, then **2.99 LTS** in April 2027, signalling the move to 3.0 | **Unverified** plan; 3.0 is expected to default new repos to SHA-256 and `main` (**unverified**) |
| Git LFS | **v3.8.1**; its site asks everyone to update for a security fix | |
| Git 2.56 (final) | Released at the end of September 2026; still the newest release found on 2026-11-28 (no 2.57 seen) | Adds `git add --resolved` (stage only files whose conflicts are resolved), `git branch --delete-merged` (bulk-delete merged branches) and a `drop` subcommand for the experimental `git history`, per GitHub's and GitLab's write-ups |
| Git for Windows | Tracks Git releases | `winget install --id Git.Git` |
| gh CLI | Current | `winget install --id GitHub.cli` |

## One-time setup (Windows)

Not run — check before use.

```powershell
winget install --id Git.Git
git config --global user.name  "Your Name"
git config --global user.email "you@example.com"        # or your GitHub noreply address
git config --global init.defaultBranch main
git config --global pull.rebase true                     # linear history when syncing
git config --global rebase.autoStash true
git config --global rerere.enabled true                  # remembers conflict resolutions
git config --global core.autocrlf false                  # let .gitattributes decide (below)
git config --global fetch.prune true
git config --global push.autoSetupRemote true            # first push sets upstream
git config --global diff.algorithm histogram             # nicer diffs
git config --global merge.conflictStyle zdiff3           # shows the common ancestor in conflicts
git config --global core.longpaths true                  # Windows: paths over 260 chars (node_modules)
git config --global core.fsmonitor true                  # faster status in big repos (Windows/macOS)
winget install --id GitHub.cli                           # gh. Then: gh auth login
```

### Sign commits with your SSH key

GitHub shows a "Verified" badge on signed commits, and a ruleset can require it. SSH signing is simpler than GPG on Windows.

Not run — check before use.

```powershell
ssh-keygen -t ed25519 -C "you@example.com"               # if you don't have a key; use a passphrase
git config --global gpg.format ssh
git config --global user.signingkey "$HOME/.ssh/id_ed25519.pub"
git config --global commit.gpgsign true
git config --global tag.gpgsign true
gh ssh-key add "$HOME/.ssh/id_ed25519.pub" --type signing   # upload as a signing key
```

### `.gitattributes`

`.gitattributes` at the repo root gives consistent line endings for everyone (including CI):

Not run — check before use.

```gitattributes
* text=auto
*.cs   text eol=crlf
*.xaml text eol=crlf
*.sh   text eol=lf
*.png  binary
*.ico  binary
```

For game and asset repos, add LFS and merge rules:

Not run — check before use.

```gitattributes
# Art sources and audio via LFS
*.psd   filter=lfs diff=lfs merge=lfs -text
*.blend filter=lfs diff=lfs merge=lfs -text
*.fbx   filter=lfs diff=lfs merge=lfs -text
*.wav   filter=lfs diff=lfs merge=lfs -text
# Roblox: binary places stay out of git; Rojo projects are text (.luau, .json, .model.json)
*.rbxl  binary
*.rbxm  binary
# Unity: YAML scenes merge with UnityYAMLMerge (set mergetool.unityyamlmerge in git config)
*.unity  merge=unityyamlmerge eol=lf
*.prefab merge=unityyamlmerge eol=lf
*.asset  merge=unityyamlmerge eol=lf
# Godot: text scenes and resources
*.tscn text eol=lf
*.tres text eol=lf
*.gd   text eol=lf
```

Unity must be set to **Force Text** serialisation and **Visible Meta Files** for this to work. Godot's `.godot/` folder is a cache and goes in `.gitignore`.

## Repo layout and .gitignore

Not run — check before use.

```text
/src/MyApp/            app project
/src/MyApp.Core/       logic (testable, no UI)
/tests/MyApp.Tests/
/build/                scripts (build.ps1, sign.ps1)
/docs/                 changelog, privacy policy
Directory.Build.props  Directory.Packages.props  global.json  .editorconfig
```

Start the .gitignore from `dotnet new gitignore` (the standard Visual Studio ignore file), then add:

Not run — check before use.

```gitignore
# secrets and local config
.env
*.pfx
*.snk
appsettings.Development.json
CMakeUserPresets.json
.claude/settings.local.json
CLAUDE.local.md
# other ecosystems
node_modules/
target/
.venv/
__pycache__/
dist/
publish/
# engines
.godot/
Library/
Temp/
```

If a secret ever lands in a commit, **rotate it**. Rewriting history doesn't make a pushed secret safe again. Turn on **secret scanning and push protection** (repo Settings → Code security) so GitHub blocks known token formats before they land.

## Branching: trunk + short feature branches

| Branch | Purpose | Lifetime |
|---|---|---|
| `main` | Always releasable. Protected (CI must pass) | Forever |
| `feat/snippet-import`, `fix/tray-icon-dpi` | One change each | Hours to days |
| `release/1.4` | Only if you need to hotfix an old version while `main` moves on | Until that version dies |

No `develop` branch. Git-flow is overhead for one person.

Not run — check before use.

```powershell
git switch -c feat/snippet-import
# …work, commit…
git push -u origin HEAD
gh pr create --fill              # title/body from commits
gh pr checks --watch             # wait for CI
gh pr merge --squash --delete-branch
git switch main; git pull
```

**Why open PRs to yourself?** CI runs before the merge, the PR page is a natural place for a final self-review (or an AI review, see [[AI Coding Assistant Workflow]]), and the squash merge gives one clean commit per feature on `main`.

### Protect `main` with a ruleset

Settings → Rules → Rulesets → New branch ruleset, target `main`:

| Rule | Setting |
|---|---|
| Restrict deletions | On |
| Block force pushes | On |
| Require a pull request before merging | On, 0 approvals (you're solo), "dismiss stale" off |
| Require status checks to pass | Add the `build` job from `ci.yml` |
| Require signed commits | On, once SSH signing works |
| Require linear history | On (squash or rebase merges only) |
| Bypass list | Yourself as admin, for emergencies only |

The CLI equivalent goes through `gh api repos/OWNER/REPO/rulesets` with a JSON body (**unverified** exact schema; easier in the web UI).

## Worktrees: several branches, several agents

A worktree is a second checkout of the same repo in another folder, sharing one `.git`. Perfect for running a Claude Code session on `feat/a` while you test `main`, without stashing.

Not run — check before use.

```powershell
git worktree add ..\MyApp-feat-a -b feat/a        # new branch in a sibling folder
git worktree add ..\MyApp-hotfix release/1.4       # existing branch
git worktree list
git worktree remove ..\MyApp-feat-a                # after merging
git worktree prune
```

Each worktree needs its own `dotnet restore` / `pnpm install`. A branch can be checked out in only one worktree at a time. Agent habits are in [[AI Coding Assistant Workflow]].

### Sparse and partial clones (big repos)

Not run — check before use.

```powershell
git clone --filter=blob:none https://github.com/OWNER/big-repo   # fetch file contents lazily
git sparse-checkout set src/MyApp docs                          # only these folders on disk
git sparse-checkout disable
```

Useful when studying huge projects (PowerToys, dotnet/runtime). See [[Reading Other People's Code]].

## Commits

Use the Conventional Commits style, which makes changelogs easy:

Not run — check before use.

```text
feat(snippets): import snippets from JSON
fix(tray): icon blurry at 150% DPI
perf(scan): cache game directory lookups
chore(deps): bump Serilog
docs: update privacy policy
feat!: drop Windows 10 1809 support      # ! = breaking change
```

Habits: commit small and often on branches. Write messages that say *why*. Run tests before you push. Use `git add -p` to stage hunks, and `git commit --fixup <sha>` + `git rebase --autosquash main` to tidy a branch before the PR.

### Local hooks

Hooks live in `.git/hooks` (not committed). To share them, commit a folder and point Git at it: `git config core.hooksPath .githooks`. Git 2.55 can run hooks in parallel (per release coverage, **unverified** config name).

Not run — check before use.

```powershell
# .githooks/pre-commit  (Git for Windows runs it with its bundled sh; this calls pwsh)
#!/bin/sh
pwsh -NoProfile -Command "dotnet format --verify-no-changes; if ($LASTEXITCODE) { exit 1 }"
```

The Python `pre-commit` framework (`uvx pre-commit install`) or Husky (JS) manage hooks across ecosystems. Keep hooks fast (seconds); slow checks belong in CI.

## Tags, versions, releases

Use SemVer: `MAJOR.MINOR.PATCH`. Tag the exact commit you ship:

Not run — check before use.

```powershell
git tag -a v1.4.0 -m "v1.4.0"        # signed automatically if tag.gpgsign=true
git push origin v1.4.0
```

GitHub Release from the CLI (flags verified in the `gh` manual):

Not run — check before use.

```powershell
gh release create v1.4.0 --generate-notes `
  "./artifacts/MyApp-1.4.0-setup.exe#Windows installer" `
  "./artifacts/MyApp-1.4.0-win-x64.zip#Portable zip" `
  "./artifacts/SHA256SUMS.txt"
# --draft to review first · --prerelease for betas · --verify-tag to fail if the tag isn't pushed · --latest=false for old-branch hotfixes
```

Generate the checksums with `Get-FileHash` (see [[Terminal and PowerShell Productivity]]). Keep **PDBs** for every release in a private place so you can read crash dumps later.

**Release automation:** tools such as release-please (Google) or semantic-release read Conventional Commits, open a "release PR" that bumps the version and changelog, and tag on merge (**unverified** current setup details). For a solo app, a manual `git tag` + the release workflow below is usually enough. Configure `.github/release.yml` to group generated notes by label:

Not run — check before use.

```yaml
# .github/release.yml
changelog:
  categories:
    - title: New features
      labels: [feature]
    - title: Fixes
      labels: [bug]
    - title: Other changes
      labels: ["*"]
```

## GitHub Actions basics

The setup-dotnet README currently shows `actions/checkout@v7` and `actions/setup-dotnet@v6`. It also supports `global-json-file` and `cache: true` (NuGet caching; from general knowledge this needs a `packages.lock.json`, unverified).

### CI on every PR

Not run — check before use.

```yaml
# .github/workflows/ci.yml
name: ci
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read             # least privilege by default
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true   # a new push cancels the old run
jobs:
  build:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
          cache: true
      - run: dotnet restore --locked-mode
      - run: dotnet build -c Release --no-restore
      - run: dotnet test -c Release --no-build
```

### Matrix and reusable workflows

Not run — check before use.

```yaml
jobs:
  test:
    strategy:
      fail-fast: false
      matrix:
        os: [windows-latest, ubuntu-latest]
        include:
          - os: windows-latest
            rid: win-x64
          - os: ubuntu-latest
            rid: linux-x64
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - run: dotnet test -c Release
  shared:
    uses: OWNER/ci-templates/.github/workflows/dotnet.yml@main   # reusable workflow (on: workflow_call)
    with:
      project: src/MyApp
```

### Release on tag push

Not run — check before use.

```yaml
# .github/workflows/release.yml
name: release
on:
  push:
    tags: ['v*']
permissions:
  contents: write            # needed to create the release
  id-token: write            # OIDC: for attestations or cloud login
  attestations: write        # for build provenance attestations (unverified exact permission set)
jobs:
  release:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
      - run: dotnet publish src/MyApp -c Release -r win-x64 -p:Version=${{ github.ref_name }} -o out
        # strip the leading "v" from the tag in a real script
      - shell: pwsh
        run: |
          Compress-Archive out/* "MyApp-${{ github.ref_name }}-win-x64.zip"
          Get-FileHash *.zip -Algorithm SHA256 | ForEach-Object { "$($_.Hash.ToLower())  $(Split-Path $_.Path -Leaf)" } | Set-Content SHA256SUMS.txt
      - uses: actions/attest-build-provenance@v2   # signed provenance for the zip (check current major)
        with:
          subject-path: "*.zip"
      - run: gh release create ${{ github.ref_name }} *.zip SHA256SUMS.txt --generate-notes --draft
        env:
          GH_TOKEN: ${{ github.token }}
```

Users can then check a download with `gh attestation verify MyApp-v1.4.0-win-x64.zip --repo OWNER/REPO` (**unverified** exact flags). This does not replace Authenticode signing; it proves which workflow built the file.

Things to know:

- **Secrets** (signing certificate passwords, store API keys) go in repo *Settings → Secrets and variables → Actions*, and you read them as `${{ secrets.NAME }}`. They never belong in the YAML. Use **environments** (`environment: release`) with a required reviewer (you) so a signing secret is only exposed after you click approve.
- **OIDC** (`id-token: write`) lets a workflow log in to Azure (Trusted Signing / Artifact Signing), AWS or a package registry without a stored key. Prefer it wherever supported.
- Pin third-party actions to a full commit SHA if you're paranoid, which is sensible for a security product. Dependabot can update SHA pins.
- Use `runs-on: windows-latest` for WPF/WinUI builds. Linux runners are cheaper for pure libraries and docs.
- Use a matrix (`strategy.matrix`) to test several SDKs or OSes.
- `pull_request_target` runs with secrets on fork PRs; avoid it unless you understand the risk.
- Cache: `setup-dotnet` `cache: true`, `setup-node` `cache: pnpm`, `Swatinem/rust-cache`, `setup-uv` `enable-cache`. See [[Package Managers and Build Tools]].

### Dependabot and security features to turn on

| Feature | Where | Why |
|---|---|---|
| Dependabot alerts + security updates | Settings → Code security | PRs for vulnerable deps |
| Dependabot version updates | `.github/dependabot.yml` | Weekly grouped updates, including `github-actions` |
| Secret scanning + push protection | Settings → Code security | Blocks committed tokens |
| Code scanning (CodeQL) | Default setup | Free for public repos; private repos need GitHub Advanced Security (**unverified** current pricing) |
| Private vulnerability reporting | Settings → Code security | Researchers can report privately |

## Binary assets: Git LFS

Git LFS is currently **v3.8.1**, and its site asks everyone to update to that version for a security fix.

Not run — check before use.

```powershell
git lfs install                    # once per user account
git lfs track "*.psd" "*.blend" "*.fbx" "*.wav"
git add .gitattributes
git commit -m "chore: track art files with LFS"
git lfs migrate import --include="*.psd"   # converts files already in history (rewrites history!)
git lfs ls-files                    # what's in LFS
git lfs lock Assets/Hero.psd        # file locking (if the server supports it) for unmergeable art
```

Use LFS for art sources, audio and large test data, but not for build outputs (those go in releases). GitHub LFS storage and bandwidth quotas exist but weren't checked here (**unverified**). Roblox places can live in git as text files through Rojo, see [[Roblox Dev Tooling]] and [[Studio Workflow, Tooling and Testing]].

## Resolving merge conflicts

1. `git status` lists conflicted files. With `merge.conflictStyle zdiff3`, each conflict shows **ours**, the **common ancestor**, and **theirs**.
2. Decide per hunk. Keep both when both changes are needed; the ancestor tells you what each side changed.
3. For a whole file: `git checkout --ours path` or `git checkout --theirs path` (during a rebase, "ours" is the branch you're rebasing **onto**, which is confusing).
4. Lockfiles: don't hand-merge. Take one side, then regenerate (`dotnet restore --force-evaluate`, `pnpm install`, `cargo update -w`, `uv lock`).
5. `.csproj` / `.slnx` conflicts: usually both sides added items; keep both lines.
6. Build and test, then `git add` and `git rebase --continue` (or `git commit` for a merge).
7. Gave up? `git rebase --abort` / `git merge --abort`.

`rerere` (enabled above) replays your resolution next time the same conflict appears. VS Code and Visual Studio both have three-way merge editors.

## Undo cheat sheet

| Situation | Command |
|---|---|
| Discard local changes to a file | `git restore path/file.cs` |
| Unstage | `git restore --staged path/file.cs` |
| Fix the last commit (not pushed) | `git commit --amend` |
| Undo a pushed commit safely | `git revert <sha>` |
| Park work | `git stash push -m "wip"` → `git stash pop` |
| "I lost a commit" | `git reflog` → `git switch -c rescue <sha>` |
| Find which commit broke it | `git bisect start; git bisect bad; git bisect good v1.3.0` → test → `git bisect good/bad` → `git bisect reset` |
| Automate bisect | `git bisect run pwsh -File build/repro.ps1` (exit 0 = good, 1 = bad) |
| Who changed this line and why | `git blame -w -C file.cs` · `git log -p --follow file.cs` |
| Undo the last local commit but keep changes | `git reset --soft HEAD~1` |
| Throw away all local changes (careful) | `git reset --hard origin/main` |
| Remove untracked files (preview first) | `git clean -nd` then `git clean -fd` |
| Wrong branch: move last commit | `git switch -c right-branch; git switch -; git reset --hard HEAD~1` |
| Push rejected after rebase | `git push --force-with-lease` (never plain `--force` on shared branches) |

## gh CLI cheat sheet

| Task | Command |
|---|---|
| New repo from current folder | `gh repo create MyApp --private --source . --push` |
| Clone | `gh repo clone OWNER/REPO` |
| Create / view / check out a PR | `gh pr create --fill` · `gh pr view --web` · `gh pr checkout 42` |
| Review your own diff | `gh pr diff` |
| Watch CI | `gh pr checks --watch` · `gh run watch` |
| Re-run failed jobs | `gh run rerun <id> --failed` |
| Download CI artifacts | `gh run download <id>` |
| Issues | `gh issue create -t "Tray icon blurry" -l bug` · `gh issue list -l bug` |
| Set a secret | `gh secret set SIGNING_CERT_PASSWORD` (prompts; never paste into history) |
| Releases | `gh release create` · `gh release list` · `gh release download v1.4.0` |
| Call any API | `gh api repos/OWNER/REPO/releases/latest --jq .tag_name` |

## Decision guide

| If... | Then... |
|---|---|
| You work alone on one product | Trunk + short branches + squash PRs; no develop branch |
| You must patch an old version | `release/X.Y` branch from the tag, cherry-pick the fix, tag `vX.Y.Z+1`, `--latest=false` |
| Repo has big binary art | LFS from day one; Unity/Godot text serialisation |
| You run 2+ agents at once | One worktree per agent, one branch each |
| A secret was pushed | Rotate it first, then clean history if you want; tell users if it affected them |
| CI needs a cloud credential | OIDC + environment approval, not a long-lived secret |

## Checklist

- [ ] Global config set (name, noreply email, rebase pull, rerere, zdiff3, longpaths).
- [ ] Commits and tags signed; signing key uploaded to GitHub.
- [ ] `.gitattributes` and `.gitignore` committed; secrets paths ignored.
- [ ] `main` ruleset: PR + status checks + no force push.
- [ ] `ci.yml` with locked restore and caching; `release.yml` on `v*` tags.
- [ ] Dependabot (including `github-actions`), secret scanning and push protection on.
- [ ] Every release: tag, checksums, private PDB archive, draft reviewed before publishing.

## Worked example

**Goal:** ship v1.5.0 of a Windows clipboard-history tray app. The change is "import saved snippets from JSON". It goes from a branch to a signed, checksummed GitHub Release, and the version number comes from the tag in one place only.

### Step 1: branch, commit, self-PR

Not run — check before use.

```powershell
git switch main; git pull
git switch -c feat/snippet-import
# ...edit src/ClipboardHistory.Core/Snippets/SnippetImporter.cs, add tests...
git add -p                                   # stage hunks, not whole files
git commit -m "feat(snippets): import saved snippets from JSON"
git commit -m "test(snippets): reject files over 1 MB and unknown schema versions"
git push                                     # push.autoSetupRemote sets upstream
gh pr create --fill --label feature          # the label feeds .github/release.yml categories
gh pr checks --watch                         # wait for the ci.yml build job
gh pr diff | Out-Host -Paging                # read your own diff once, top to bottom
gh pr merge --squash --delete-branch
git switch main; git pull
```

If you ran an agent in a worktree for the tests, merge its branch first, then clean up with `git worktree remove ..\ClipboardHistory-tests` and, on Git 2.56+, `git branch --delete-merged` to bulk-delete the local branches that already landed (flag name per the 2.56 release coverage; run `git branch --help` to confirm on your build).

### Step 2: one version source, read from the tag

Keep `<Version>` out of the `.csproj` and let CI pass it in. Locally the build falls back to `0.0.0-dev`, so a hand-built exe can never pass as a real release.

Not run — check before use.

```xml
<!-- Directory.Build.props -->
<Project>
  <PropertyGroup>
    <Version Condition="'$(Version)' == ''">0.0.0-dev</Version>
    <SourceRevisionId Condition="'$(GITHUB_SHA)' != ''">$(GITHUB_SHA)</SourceRevisionId>
  </PropertyGroup>
</Project>
```

The release workflow above passes `-p:Version=${{ github.ref_name }}`, which would give `v1.5.0`. That isn't a valid assembly version, so strip the `v` in a step before you publish:

Not run — check before use.

```yaml
      - name: Version from tag
        shell: pwsh
        run: |
          $v = "${{ github.ref_name }}".TrimStart('v')
          if ($v -notmatch '^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$') { throw "Tag '$v' is not SemVer" }
          "VERSION=$v" | Out-File -FilePath $env:GITHUB_ENV -Append -Encoding utf8
      - run: dotnet publish src/ClipboardHistory.App -c Release -r win-x64 -p:Version=${{ env.VERSION }} -o out
```

### Step 3: a pre-tag guard script

Tagging a commit that never passed CI is the most common solo-release mistake. This script refuses to tag unless the tree is clean, you are on an up-to-date `main`, and the last CI run on that exact commit succeeded.

Not run — check before use.

```powershell
# build/tag-release.ps1   usage: pwsh build/tag-release.ps1 -Version 1.5.0
[CmdletBinding()]
param([Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$')][string]$Version)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true

if (git status --porcelain) { throw 'Working tree is not clean.' }
if ((git branch --show-current) -ne 'main') { throw 'Tag from main only.' }
git fetch origin main --quiet
$head = git rev-parse HEAD
if ($head -ne (git rev-parse origin/main)) { throw 'Local main differs from origin/main. Pull or push first.' }

$run = gh run list --workflow ci.yml --commit $head --limit 1 --json conclusion,status | ConvertFrom-Json
if (-not $run -or $run[0].conclusion -ne 'success') { throw "CI has not passed on $head." }

$tag = "v$Version"
if (git tag --list $tag) { throw "$tag already exists." }
git tag -a $tag -m $tag          # signed if tag.gpgsign=true
git push origin $tag
Write-Host "Pushed $tag. Watch it: gh run watch" -ForegroundColor Green
```

### Step 4: review the draft, then publish

The release workflow creates a **draft**. Download the zip from the draft, check the hash, run the app once, then publish:

Not run — check before use.

```powershell
gh release download v1.5.0 --pattern "*.zip" --pattern SHA256SUMS.txt --dir $env:TEMP\rel
Get-FileHash $env:TEMP\rel\*.zip -Algorithm SHA256
Get-Content $env:TEMP\rel\SHA256SUMS.txt
gh release edit v1.5.0 --draft=false --latest
```

Copy the PDBs from the workflow artifact into your private symbol archive (see [[Bug Triage Repro and Crash Dumps]]) before you delete the run.

### Step 5: a hotfix for the old line

A user on 1.4.x hits a crash, and `main` already holds 1.5 work you don't want to ship to them:

Not run — check before use.

```powershell
git switch -c release/1.4 v1.4.0            # only the first time
git cherry-pick -x <sha-of-fix-on-main>     # -x records the original sha in the message
git push -u origin release/1.4
git tag -a v1.4.1 -m v1.4.1; git push origin v1.4.1
# after the workflow runs:
gh release edit v1.4.1 --draft=false --latest=false   # keep v1.5.0 marked as latest
```

The same five steps work for any repo you ship from, such as a Discord bot or a Godot game. For anything signed, add a required reviewer on the `release` environment so the signing secret only unlocks after you approve the run, and pin every action to a SHA (see [[Secure Auto-Update and Supply-Chain Safety]]).

## What great looks like

A repo's Git setup is solid when:

- [ ] `main` is protected by a ruleset (PR + required checks + linear history + no force push), and CI is green on every merge.
- [ ] Every commit on `main` builds; messages follow Conventional Commits and say **why**, not just what.
- [ ] `.gitignore` and `.gitattributes` exist from the first commit; no build output, `.env`, keys, IDE caches or large binaries outside LFS are tracked.
- [ ] Releases are reproducible from a **signed tag** alone (version read from the tag, lockfiles committed, CI builds the artefacts, checksums and provenance attached).
- [ ] Secret scanning and push protection are on; Dependabot/Renovate PRs arrive grouped and with a cool-down.
- [ ] Actions are pinned (full SHA for third-party actions), workflows declare minimal `permissions:`, and nothing uses `pull_request_target` with untrusted checkout.
- [ ] Recovery is rehearsed: you know `reflog`, `revert` and `--force-with-lease`, and you have run `git bisect` at least once.

## Idiomatic vs AI-typical Git usage

| AI-typical | Idiomatic | Why |
|---|---|---|
| `git add .` then `git commit -m "update"` | `git add -p` (or review `git status`/`git diff --staged`), then a Conventional Commit: `fix(tray): keep icon after Explorer restart` | Stops secrets and junk landing; history explains itself |
| `git checkout -b x` / `git checkout -- file` | `git switch -c x` / `git restore file` | Clearer commands with fewer foot-guns |
| `git pull` creating merge bubbles on a feature branch | `git pull --rebase` (or `pull.rebase=true`) | Linear history |
| `git push --force` | `git push --force-with-lease` (and only on your own branch) | Won't overwrite commits you haven't seen |
| `git reset --hard` to "start over" | `git stash push -u -m "before reset"` first, or `git restore .` for tracked files only | Recoverable |
| One giant commit "implement feature" from an agent session | Several small commits (or one squash with a good body) after reviewing the diff | Reviewable, bisectable |
| Token in the remote URL (`https://TOKEN@github.com/...`) | Git Credential Manager, `gh auth login`, or SSH | Tokens in `.git/config` leak via backups and screenshots |
| `master` as the default branch in new instructions | `main` (set `init.defaultBranch main`) | Current default on GitHub |
| `actions/checkout@master` or `@v1` in workflows | Current major or a full commit SHA | Supply-chain safety and current features |

## Common AI mistakes with Git

| Mistake | Consequence | Avoid by |
|---|---|---|
| Rewriting history on `main` (rebase, amend, force push) to "clean up" | Breaks every other clone and open PR | Only rewrite unpublished or personal branches |
| Committing generated files (`bin/`, `obj/`, `node_modules/`, `.venv/`, `dist/`) | Huge diffs, merge conflicts | Language `.gitignore` templates from day one |
| Adding `.env` or a `secrets.json` "temporarily" | Secret leak (history keeps it) | Push protection; `.env.example` only; rotate if it happens |
| Resolving lockfile conflicts by hand | Corrupt lockfile | Take one side and regenerate |
| `git clean -fdx` without preview | Deletes untracked work and ignored local config | `git clean -ndx` first |
| Running destructive commands in the wrong worktree | Lost work in another branch | `git worktree list` and check `pwd` before `reset`/`clean` |
| Creating a tag on an un-pushed or un-tested commit | Release built from code CI never saw | Tag only after CI passes on `main` |

## Second worked example - a two-person indie game repo with LFS and file locking

**Goal:** a Godot game made by a programmer and an artist. Code and text scenes merge normally; art sources (`.psd`, `.blend`, `.wav`) are large and unmergeable, so they go in LFS with **locking** so two people never edit the same file. This rotates away from the solo desktop-app release flow above. Engine context: [[Game Engine Picker]].

Not run — check before use.

```gitattributes
# .gitattributes
* text=auto eol=lf

# Godot text resources: merge as text, but never let Git rewrite line endings
*.gd     text eol=lf
*.tscn   text eol=lf
*.tres   text eol=lf
*.godot  text eol=lf

# Large, unmergeable sources: LFS + lockable (read-only until locked)
*.psd    filter=lfs diff=lfs merge=lfs -text lockable
*.blend  filter=lfs diff=lfs merge=lfs -text lockable
*.wav    filter=lfs diff=lfs merge=lfs -text lockable
*.png    filter=lfs diff=lfs merge=lfs -text
*.ogg    filter=lfs diff=lfs merge=lfs -text
```

Never set `merge=union` on `.tscn`/`.tres` files (a suggestion AI assistants sometimes make): the union driver keeps both sides' lines and silently duplicates nodes. Merge them as normal text and resolve conflicts by hand.

```gitignore
# .gitignore (Godot 4)
.godot/
*.translation
export_presets.cfg      # may contain signing paths/passwords; commit a sanitised copy instead
/builds/
```

Daily flow for the artist (Git GUI or CLI):

```powershell
git pull --rebase
git lfs lock art/characters/hero.psd        # file becomes writable locally; teammates see the lock
# ...edit in the art app, export hero.png into the project...
git add art/characters/hero.psd assets/characters/hero.png
git commit -m "art(hero): new idle pose"
git push                                    # push before unlocking
git lfs unlock art/characters/hero.psd
git lfs locks                               # who holds what
```

Rules that keep it working:

- `lockable` makes LFS files read-only in the working copy until locked, so editing without a lock fails loudly instead of creating an unmergeable conflict.
- The programmer never edits art; the artist never edits `.gd` files. Shared `.tscn` scenes are split so each person mostly owns their own sub-scenes (instance them into a main scene) — fewer conflicts than locking text.
- CI checks `git lfs fsck` and that no file over 5 MB is outside LFS (a small script over `git ls-files -s`).
- GitHub LFS storage and bandwidth quotas apply to the account that owns the repo (**unverified** current numbers); large teams often move art to a separate repo or asset server.
- Locks need a server that supports the LFS locking API (GitHub does). Forced unlocks (`git lfs unlock --force`) are for when someone is away; message them first.

## Pitfalls

| Pitfall | Fix |
|---|---|
| CRLF/LF churn in diffs | `.gitattributes` + `core.autocrlf false`; run `git add --renormalize .` once |
| `filename too long` on Windows | `git config --global core.longpaths true` |
| Release workflow fails "Resource not accessible by integration" | Add `permissions: contents: write` |
| Tag pushed before CI passed | Tag only commits on `main` that passed CI; use `--verify-tag` |
| `git lfs migrate` rewrote history and broke clones | Coordinate; everyone re-clones; do it early |
| Force-pushed over your own work | `git reflog` on the machine that had it; next time use `--force-with-lease` |
| Hook works in Git Bash but not in VS | VS runs hooks with Git for Windows' sh; use absolute tool paths or call `pwsh` |
| Secret in a PR from a fork | Never use `pull_request_target` with checkout of untrusted code |
| `-p:Version=v1.5.0` fails with "error CS7034: The specified version string does not conform" or gives odd file versions | Strip the leading `v` from the tag before passing it (see the worked example) |
| `fatal: detected dubious ownership in repository` after copying a repo from another drive or user | Fix ownership, or trust that one path with `git config --global --add safe.directory D:/src/MyApp` (never `*`) |
| `error: cannot lock ref` / `unable to update local ref` after a branch was renamed upstream | `git fetch --prune` (or `git remote prune origin`), then retry |
| `Updates were rejected because the tip of your current branch is behind` | `git pull --rebase`, fix conflicts, push again; only use `--force-with-lease` on your own branch |
| Art files edited by two people at once | LFS with `lockable` and `git lfs lock` before editing |
| `git add .` sweeping in `.env` or build output | Review `git status`, use `add -p`, keep `.gitignore` current, enable push protection |
| Plain `--force` from AI-suggested commands | `--force-with-lease`, own branches only |

## FAQ

**Do I need pull requests when I'm the only developer?**
Yes, but only as a gate: CI runs before the merge, you read the whole diff once, and the squash merge leaves one commit per feature on `main`. Zero required approvals keeps it fast. See [[Code Review for a Solo Developer]].

**Squash, rebase or merge commits?**
Squash for feature branches, so `main` reads like a changelog. Use rebase-merge only when each commit on the branch is meaningful on its own (for example a series of refactors). Turn on "Require linear history" so nobody, including an agent, makes merge commits by accident.

**Should the version number live in the `.csproj`?**
No. Keep one source of truth, the Git tag, and pass it in at publish time with `-p:Version=`. A local fallback such as `0.0.0-dev` makes unofficial builds obvious in crash reports.

**How do I undo a commit I already pushed to `main`?**
Use `git revert <sha>` and push. It adds a new commit that cancels the old one, so nobody's history breaks. Only rewrite `main` if a secret leaked, and rotate the secret first anyway.

**I committed an API key. Is `git filter-repo` enough?**
No. Anyone who fetched (and GitHub's caches) may still have it. Rotate the key at the provider first, then clean history if you want, then check that push protection is on so it can't happen again. See [[Postmortems - Supply Chain and Update Failures]] for how leaked tokens get abused.

**Worktree or a second clone for an AI agent?**
A worktree: it shares one object store, takes seconds to create, and Git stops you checking out the same branch twice. Use a separate clone only when the agent needs different Git config or hooks. See [[AI Coding Assistant Workflow]].

**Does a Roblox game belong in Git?**
The code and model files do, through Rojo as text (`.luau`, `.model.json`). Binary `.rbxl` places do not belong in normal Git; if you must keep them, mark them binary or put them in LFS. See [[Template - Roblox Rojo Project]].

**Which Git version should I be on?**
The newest Git for Windows build, which tracked Git 2.56 on 2026-11-28. Update with `winget upgrade --id Git.Git`. The reported 2.98 / 2.99 numbering before 3.0 is still **unverified**.

**How do I find which commit broke dark mode?**
`git bisect start`, mark a bad and a good commit, then let `git bisect run pwsh -File build/repro.ps1` test each step. The repro script must exit 0 for good and 1 for bad, and 125 to skip a commit that doesn't build.
**How do two people avoid conflicts on binary game assets?**
Track them in LFS with the `lockable` attribute and lock before editing (`git lfs lock path`). Split scenes so each person owns separate files. See the second worked example.

**What should I tell an AI agent about Git in `CLAUDE.md`?**
Branch naming, "never commit to `main` directly", "never force-push or rewrite pushed history", "run the test command before committing", the Conventional Commits format, and the files it must never stage (`.env`, keys, `export_presets.cfg`). Agents follow written rules more reliably than implied ones ([[AI Coding Assistant Workflow]]).

## Unverified / changes fast

- Git 2.98 / 2.99 LTS numbering plan and Git 3.0 defaults (LWN, September 2026).
- Git 2.55 parallel hooks config name and `git history` details (secondary coverage).
- Action major versions (`checkout@v7`, `setup-dotnet@v6` per README; `attest-build-provenance` major).
- `gh attestation verify` flags, ruleset API schema, CodeQL pricing for private repos, LFS quotas.
- release-please / semantic-release setup details.
- Git 2.56 flag names (`git add --resolved`, `git branch --delete-merged`) come from release write-ups, not from checking `git help` on a 2.56 build. No 2.57 was found on 2026-11-28.
- `gh run list --commit` and `gh release edit --latest` flags are used in the worked example from memory of the `gh` manual (**unverified** on the current gh release).
- Added 2026-12-01: GitHub LFS quota numbers and the behaviour of `lockable` with every Git GUI are **unverified**; `lockable`, `git lfs lock/unlock/locks` are long-standing LFS features.

## Real-world references

- [[Git Conventions and Templates]]: commit message, PR template and branch naming templates to copy into a repo.
- [[Errors and Fixes - Git, CI and Windows Packaging]]: exact error text → fix, for Git, Actions and packaging failures.
- [[Template - GitHub Actions Release Pipeline for a Windows App]]: a fuller release workflow (signing, installer, checksums) built on the YAML in this note.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: the GitHub CLI (`cli/cli`) repo, a good example of release automation and changelog discipline.
- [[Standards, RFCs and Specs Every App Developer Meets]]: SemVer and Conventional Commits, the specs this workflow leans on.
- [[Postmortems - Outages, Data Loss and Bad Deploys]]: why "tag only what passed CI" and draft releases matter.
- Git reference manual: https://git-scm.com/docs
- GitHub Docs (Actions, rulesets, releases): https://docs.github.com

## Sources

- https://cli.github.com/manual/gh_release_create — `gh release create` flags (checked 2026-11)
- https://github.com/actions/setup-dotnet — action versions, `global-json-file`, `cache` (checked 2026-11)
- https://docs.github.com/en/actions/tutorials/build-and-test-code/net — .NET CI on Actions (checked 2026-11)
- https://git-lfs.com/ — LFS 3.8.1 and security update notice (checked 2026-11)
- https://lkml.iu.edu/2606.3/09511.html — Git v2.55.0 announcement (checked 2026-11)
- https://phoronix.com/news/Git-2.55-Released — Rust by default, `git history` (checked 2026-11)
- https://gcn.com/git-2-55-adds-parallel-hooks/21027/ — parallel hooks (checked 2026-11)
- https://www.phoronix.com/news/Git-2.56-rc0 — Git 2.56-rc0 on 2026-09-11 (checked 2026-11)
- https://lwn.net/SubscriberLink/1094575/2385e98583715c2b/ — 2.98 / 2.99 LTS numbering plan (checked 2026-11)
- https://github.blog/2026/04/23/highlights-from-git-2-54 — Git 2.54 highlights (checked 2026-11)
- https://github.blog/open-source/git/highlights-from-git-2-56/ — Git 2.56 highlights: `git add --resolved`, `git branch --delete-merged`, `git history drop` (search result, checked 2026-11-28)
- https://about.gitlab.com/blog/whats-new-in-git-2-56-0/ — GitLab's 2.56 write-up, dated 2026-09-28 (search result, checked 2026-11-28)
- https://github.com/git-lfs/git-lfs/wiki/File-Locking — LFS file locking and `lockable` (not re-fetched 2026-12-01)
- https://git-scm.com/docs/gitattributes — attributes, merge drivers (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Desktop Testing Crash Reporting and CI]]
- [[Desktop App Release Checklist]]
- [[Versioning, Changelogs and Release Notes]]
- [[Code Signing and SmartScreen]]
- [[Package Managers and Build Tools]]
- [[Terminal and PowerShell Productivity]]
- [[AI Coding Assistant Workflow]]
- [[Code Review for a Solo Developer]]
- [[Roblox Dev Tooling]]
- [[Secure Auto-Update and Supply-Chain Safety]]
- [[Game Engine Picker]]
