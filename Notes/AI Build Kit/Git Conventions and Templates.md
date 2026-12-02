---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, git, github, conventions, templates]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "Copy-ready Git conventions for a solo developer or small team: branch names, Conventional Commits with examples, a commit message template, PR template, bug and feature issue forms, solo CODEOWNERS, tag and release rules, .gitattributes with LFS, and .gitignore blocks for .NET, Node, Unity, Godot and Roblox."
use-when: ["starting a new repo and need every Git/GitHub template file", "writing a commit message or naming a branch", "setting up line endings and LFS for code plus game assets", "building a .gitignore for a mixed .NET/Node/Unity/Godot/Roblox repo", "cutting a tagged release"]
stack: [git, github, git-lfs, dotnet, node, unity, godot, roblox, rojo]
level: beginner
---

# Git Conventions and Templates

The files and rules a new repo can start with. The day-to-day workflow (setup, CI YAML, worktrees, undo cheat sheet) is in [[Git and GitHub Workflow for a Solo Dev]]; this note is the **template pack**. Version policy and changelog wording live in [[Versioning, Changelogs and Release Notes]].

> [!summary] TL;DR
> - Branches: `type/short-kebab-description` (`feat/profile-export`, `fix/tray-icon-dpi`). `main` is always releasable; branches live for days, not weeks.
> - Commits: **Conventional Commits** - `type(scope): imperative summary` under ~72 characters, body says why, footer has `BREAKING CHANGE:` and issue refs.
> - Squash-merge PRs so `main` has one clean Conventional Commit per change; the PR title becomes the commit message.
> - Tags: annotated `vMAJOR.MINOR.PATCH` (SemVer), pre-releases `v1.4.0-beta.1`; a GitHub Release per tag with generated notes and checksums.
> - `.gitattributes`: `* text=auto eol=lf`, CRLF only for Windows scripts and `.sln`, LFS for art/audio/video sources. `.gitignore`: combine the blocks below for the stacks in the repo.
> - Templates go in `.github/`: `pull_request_template.md`, `ISSUE_TEMPLATE/*.yml`, `CODEOWNERS`.

## Use this note when

- You create a repo and want all the boilerplate files at once.
- You are writing a commit, naming a branch or tagging a release and want the house format.
- A repo mixes code and binary assets and line endings or LFS need sorting.

Read instead: [[Git and GitHub Workflow for a Solo Dev]] for CI/release workflows, rulesets, signing and recovery; [[Coding Conventions - CSharp, TypeScript and Luau]] for code style; [[Desktop App Release Checklist]] before tagging a desktop release.

## Branch naming

| Prefix | For | Example |
|---|---|---|
| `feat/` | New user-visible feature | `feat/per-game-profiles` |
| `fix/` | Bug fix | `fix/timer-reset-on-sleep` |
| `chore/` | Tooling, deps, config, no product change | `chore/bump-dotnet-10` |
| `refactor/` | Code change with no behaviour change | `refactor/split-profile-store` |
| `docs/` | Docs only | `docs/readme-install-steps` |
| `test/` | Tests only | `test/coupon-expiry-cases` |
| `perf/` | Performance | `perf/lazy-load-icons` |
| `spike/` | Throwaway experiment, never merged | `spike/webview2-overlay` |
| `release/` | Only if you need a stabilisation branch | `release/1.4` |
| `hotfix/` | Urgent fix off a release tag | `hotfix/1.4.1-crash-on-start` |

Rules: lowercase, hyphens, no spaces, under ~50 characters; add an issue number if you track issues (`fix/123-tray-dpi`). AI agent branches get their own prefix so you can spot and clean them: `agent/claude-profile-export`.

## Conventional Commits

Format (spec v1.0.0):

Not run — check before use.
```text
<type>[optional scope][!]: <description>

[optional body]

[optional footer(s)]
```

| Type | SemVer effect | Use for |
|---|---|---|
| `feat` | MINOR | A new feature for users |
| `fix` | PATCH | A bug fix for users |
| `perf` | PATCH | Faster or smaller, same behaviour |
| `refactor` | none | Restructure without behaviour change |
| `docs` | none | Documentation only |
| `test` | none | Adding or fixing tests |
| `build` | none | Build system, packaging, dependencies |
| `ci` | none | CI configuration |
| `chore` | none | Anything else that doesn't touch src or tests |
| `style` | none | Formatting only (rare if a formatter runs on save) |
| `revert` | depends | Reverting an earlier commit |
| any type + `!` or `BREAKING CHANGE:` footer | MAJOR | Breaking public API, file format, settings or save data |

Rules for the description: imperative mood ("add", not "added"/"adds"), lowercase start, no full stop, under ~72 characters including the prefix. Scope is a short noun for the area: `tray`, `profiles`, `datastore`, `ui`, `api`, `installer`, `deps`.

### Examples

Not run — check before use.
```text
feat(profiles): export per-game profiles to JSON

fix(tray): keep icon sharp after DPI change

perf(startup): defer GPU enumeration until the window is shown

refactor(datastore): move retry logic into SafeStore module

build(deps): bump Microsoft.Extensions.Hosting to 10.0.1

ci: cache NuGet packages by lockfile hash

docs(readme): add winget install command

test(coupons): cover expired and future-dated coupons

revert: feat(overlay): draw crosshair with DirectComposition

This reverts commit 1a2b3c4. The overlay flickered on
multi-monitor setups with mixed refresh rates.
```

Breaking change with body and footers:

Not run — check before use.
```text
feat(settings)!: store settings as JSON instead of the registry

Registry storage made portable mode impossible and broke
roaming profiles. Settings now live in %APPDATA%\MyApp\settings.json.
The first launch after upgrade migrates old values and deletes
the registry key.

BREAKING CHANGE: settings written by 1.x are migrated once; 1.x
cannot read settings written by 2.0.
Closes #42
Refs #37
```

Roblox example:

Not run — check before use.
```text
fix(trading): reject trades when either player's profile is not loaded

A trade could complete while ProfileStore was still loading the
target profile, so items were added to a session that later got
overwritten. Both profiles must be Active before the offer opens.

Fixes #88
```

GitHub closes an issue when a commit or PR body on the default branch has `Closes #N`, `Fixes #N` or `Resolves #N`.

### Commit message template

Save as `.gitmessage` in the repo (or `~/.gitmessage` for all repos), then run `git config commit.template .gitmessage`. Lines starting with `#` are stripped by Git.

Not run — check before use.
```text
# <type>(<scope>): <imperative summary, max ~72 chars>
# types: feat fix perf refactor docs test build ci chore style revert
# add ! after the scope for breaking changes, e.g. feat(api)!: ...


# Why is this change needed? What was wrong before?


# How does it work? Anything surprising for a reviewer?


# Footers (one per line):
# BREAKING CHANGE: <what breaks and how to migrate>
# Closes #<issue>
# Co-authored-by: Name <email>
```

Optional enforcement: `commitlint` with `@commitlint/config-conventional` in a `commit-msg` hook (Husky or Lefthook), or a CI check on the PR title only (enough when you squash-merge).

## Templates in `.github/`

Not run — check before use.
```text
.github/
├─ CODEOWNERS
├─ pull_request_template.md
├─ ISSUE_TEMPLATE/
│  ├─ bug_report.yml
│  ├─ feature_request.yml
│  └─ config.yml
└─ dependabot.yml
```

### `pull_request_template.md`

Not run — check before use.
```markdown
## What

<!-- One or two sentences. The PR title must be a Conventional Commit: feat(scope): summary -->

## Why

<!-- The problem, link the issue: Closes #123 -->

## How

<!-- Key decisions, anything a reviewer (or future me) would ask about -->

## Testing

- [ ] Unit tests added or updated
- [ ] Ran the app and checked the change by hand
- [ ] Checked at 100 % and 150 % display scaling (desktop UI)
- [ ] Checked on a phone-sized viewport (web / Roblox UI)

## Risk

- [ ] Changes save data, settings or a file format (needs migration + version bump)
- [ ] Changes a public API or remote (breaking?)
- [ ] Touches security, payments, auth or DataStores
- [ ] Adds a dependency (licence checked, maintained, pinned)

## Screenshots

<!-- Before / after for UI changes -->
```

### `ISSUE_TEMPLATE/bug_report.yml`

Not run — check before use.
```yaml
name: Bug report
description: Something is broken or behaves wrongly
title: "bug: "
labels: ["bug", "triage"]
body:
  - type: markdown
    attributes:
      value: "Thanks for reporting. Please do not paste passwords, licence keys or personal data."
  - type: textarea
    id: what-happened
    attributes:
      label: What happened?
      description: What did you see, and what did you expect instead?
    validations:
      required: true
  - type: textarea
    id: steps
    attributes:
      label: Steps to reproduce
      placeholder: |
        1. Open ...
        2. Click ...
        3. See error
    validations:
      required: true
  - type: input
    id: version
    attributes:
      label: App version
      description: Shown in Settings > About
      placeholder: "1.4.0"
    validations:
      required: true
  - type: dropdown
    id: platform
    attributes:
      label: Platform
      options:
        - Windows 11 x64
        - Windows 11 ARM64
        - Windows 10
        - macOS
        - Linux
        - Web browser
        - Roblox (PC)
        - Roblox (mobile)
        - Roblox (console)
    validations:
      required: true
  - type: dropdown
    id: frequency
    attributes:
      label: How often?
      options:
        - Every time
        - Sometimes
        - Once
  - type: textarea
    id: logs
    attributes:
      label: Logs
      description: Paste the end of the log file (Help > Open log folder). It will be formatted as code.
      render: text
  - type: checkboxes
    id: checks
    attributes:
      label: Checks
      options:
        - label: I am on the latest version
        - label: I searched existing issues
```

### `ISSUE_TEMPLATE/feature_request.yml`

Not run — check before use.
```yaml
name: Feature request
description: Suggest an idea or improvement
title: "feat: "
labels: ["enhancement"]
body:
  - type: textarea
    id: problem
    attributes:
      label: What problem would this solve?
      description: Describe the situation, not the solution. "When I ... I have to ..."
    validations:
      required: true
  - type: textarea
    id: solution
    attributes:
      label: What would you like to happen?
    validations:
      required: true
  - type: textarea
    id: alternatives
    attributes:
      label: What do you do today instead?
  - type: dropdown
    id: importance
    attributes:
      label: How important is this to you?
      options:
        - Nice to have
        - Important
        - I would pay for it / switch apps for it
  - type: textarea
    id: extra
    attributes:
      label: Screenshots, mock-ups or examples from other apps
```

### `ISSUE_TEMPLATE/config.yml`

Not run — check before use.
```yaml
blank_issues_enabled: false
contact_links:
  - name: Questions and help
    url: https://github.com/YOUR_USER/YOUR_REPO/discussions
    about: Ask questions in Discussions instead of opening an issue.
  - name: Security problem
    url: https://github.com/YOUR_USER/YOUR_REPO/security/advisories/new
    about: Report security issues privately, not in public issues.
```

### `CODEOWNERS` (solo)

For a solo repo this mostly makes you an auto-reviewer and documents who owns what if a collaborator joins. It only blocks merges if a ruleset requires code-owner review, which you should **not** turn on alone (you can't approve your own PR).

Not run — check before use.
```text
# Default owner for everything
*                         @YOUR_GITHUB_USERNAME

# Sensitive areas: list them so a future collaborator's PR pings you
/src/**/Licensing/        @YOUR_GITHUB_USERNAME
/src/server/Services/     @YOUR_GITHUB_USERNAME
/.github/workflows/       @YOUR_GITHUB_USERNAME
```

### `dependabot.yml`

Not run — check before use.
```yaml
version: 2
updates:
  - package-ecosystem: "nuget"
    directory: "/"
    schedule: { interval: "weekly" }
    groups:
      minor-and-patch:
        update-types: ["minor", "patch"]
  - package-ecosystem: "npm"
    directory: "/"
    schedule: { interval: "weekly" }
    groups:
      minor-and-patch:
        update-types: ["minor", "patch"]
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule: { interval: "monthly" }
```

## Tags and releases

| Rule | Detail |
|---|---|
| Format | `vMAJOR.MINOR.PATCH` - `v1.4.0`. SemVer 2.0.0 rules: breaking = MAJOR, feature = MINOR, fix = PATCH |
| Pre-release | `v1.4.0-alpha.1`, `v1.4.0-beta.2`, `v1.4.0-rc.1` (sorts correctly: alpha < beta < rc < release) |
| Annotated | `git tag -a v1.4.0 -m "v1.4.0"` - lightweight tags have no author/date; `git describe` and many tools skip them |
| Signed | `git tag -s` with your SSH signing key if commits are signed |
| Never move a tag | A published tag is permanent. Broken release? Ship `v1.4.1` |
| Version source | The tag is the truth; derive the assembly/package version from it in CI (MinVer, Nerdbank.GitVersioning, or a `-p:Version=` parameter) |
| Release notes | `gh release create v1.4.0 --generate-notes --verify-tag` plus your hand-written highlights; attach installers and a `SHA256SUMS.txt` |
| Roblox | Places have no tags; tag the Rojo repo on each publish (`v2026.11.28` date-style is fine for games) and note the place version number in the release |
| Automation | `release-please` or `semantic-release` can bump versions and write `CHANGELOG.md` from Conventional Commits; worth it once you release more than monthly |

Not run — check before use.
```powershell
git switch main
git pull --ff-only
git tag -a v1.4.0 -m "v1.4.0"
git push origin v1.4.0
gh release create v1.4.0 --verify-tag --generate-notes --title "v1.4.0" .\artifacts\MyApp-1.4.0-setup.exe .\artifacts\SHA256SUMS.txt
```

## `.gitattributes`

Not run — check before use.
```gitattributes
# Normalise all text to LF in the repo; check out as LF
* text=auto eol=lf

# Windows-only files need CRLF on disk
*.sln       text eol=crlf
*.bat       text eol=crlf
*.cmd       text eol=crlf
*.ps1       text eol=crlf
*.psm1      text eol=crlf
*.vcxproj   text eol=crlf

# Diff helpers
*.cs        text diff=csharp
*.md        text diff=markdown
*.lock      text -diff linguist-generated
pnpm-lock.yaml  text -diff linguist-generated
package-lock.json text -diff linguist-generated
packages.lock.json text -diff linguist-generated

# Unity YAML: merge with UnityYAMLMerge (configure in .git/config), never treat as binary
*.unity     text merge=unityyamlmerge eol=lf
*.prefab    text merge=unityyamlmerge eol=lf
*.asset     text merge=unityyamlmerge eol=lf
*.meta      text eol=lf

# Godot text scenes and resources
*.tscn      text eol=lf
*.tres      text eol=lf
*.gd        text eol=lf
*.gdshader  text eol=lf

# Binary - never touch line endings
*.png  binary
*.jpg  binary
*.ico  binary
*.exe  binary
*.dll  binary
*.pdb  binary
*.zip  binary

# Git LFS: big or frequently changed binary sources
*.psd    filter=lfs diff=lfs merge=lfs -text
*.kra    filter=lfs diff=lfs merge=lfs -text
*.blend  filter=lfs diff=lfs merge=lfs -text
*.fbx    filter=lfs diff=lfs merge=lfs -text
*.glb    filter=lfs diff=lfs merge=lfs -text
*.obj    filter=lfs diff=lfs merge=lfs -text
*.wav    filter=lfs diff=lfs merge=lfs -text
*.ogg    filter=lfs diff=lfs merge=lfs -text
*.mp3    filter=lfs diff=lfs merge=lfs -text
*.mp4    filter=lfs diff=lfs merge=lfs -text
*.mov    filter=lfs diff=lfs merge=lfs -text
*.ttf    filter=lfs diff=lfs merge=lfs -text
*.otf    filter=lfs diff=lfs merge=lfs -text
*.tga    filter=lfs diff=lfs merge=lfs -text
*.exr    filter=lfs diff=lfs merge=lfs -text
*.rbxm   filter=lfs diff=lfs merge=lfs -text
*.rbxl   filter=lfs diff=lfs merge=lfs -text
```

Notes:
- Run `git lfs install` once per machine, then commit `.gitattributes` **before** adding the binary files. Converting history later needs `git lfs migrate import`.
- GitHub Free includes a limited LFS storage and bandwidth quota (**unverified** current figure - check GitHub billing docs); game repos with lots of art can hit it quickly.
- Small PNG icons in an app repo do not need LFS. Use LFS for source art and anything over ~1 MB that changes often.
- After adding `.gitattributes` to an existing repo, run `git add --renormalize .` and commit.

## `.gitignore` set

Combine the blocks you need into one root `.gitignore`. GitHub's `github/gitignore` repo has the long canonical versions; these are trimmed to what matters.

### Common (always)

Not run — check before use.
```gitignore
# OS and editors
.DS_Store
Thumbs.db
desktop.ini
*.swp
.idea/
.vs/
.vscode/*
!.vscode/extensions.json
!.vscode/settings.json
!.vscode/launch.json
!.vscode/tasks.json

# Secrets and local config - never commit
.env
.env.*
!.env.example
*.pfx
*.p12
*.snk
*.pem
*.key
appsettings.*.local.json
secrets.json
.claude/settings.local.json

# Logs and temp
*.log
logs/
tmp/
*.tmp
```

### .NET

Not run — check before use.
```gitignore
[Bb]in/
[Oo]bj/
[Dd]ebug/
[Rr]elease/
x64/
x86/
[Aa][Rr][Mm]64/
artifacts/
publish/
*.user
*.suo
*.userprefs
*.rsuser
TestResults/
coverage/
*.coverage
*.coveragexml
.fake/
*.nupkg
*.snupkg
# NuGet: restored packages folder (packages.config era)
packages/
!**/packages/build/
# MSIX / packaging outputs
AppPackages/
BundleArtifacts/
*.msix
*.msixbundle
*.appx
```

### Node / TypeScript

Not run — check before use.
```gitignore
node_modules/
dist/
build/
out/
.next/
.nuxt/
.svelte-kit/
.astro/
.vercel/
.netlify/
.wrangler/
.turbo/
.cache/
.parcel-cache/
coverage/
*.tsbuildinfo
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
.pnpm-store/
playwright-report/
test-results/
blob-report/
```

### Unity

Not run — check before use.
```gitignore
/[Ll]ibrary/
/[Tt]emp/
/[Oo]bj/
/[Bb]uild/
/[Bb]uilds/
/[Ll]ogs/
/[Uu]ser[Ss]ettings/
/[Mm]emoryCaptures/
/[Rr]ecordings/
/Assets/Plugins/Editor/JetBrains*
/Assets/AssetStoreTools*
# Generated by Unity / IDE
*.csproj
*.unityproj
*.sln
*.slnx
*.pidb
*.booproj
*.svd
*.pdb
*.mdb
*.opendb
*.VC.db
*.apk
*.aab
*.unitypackage
*.app
crashlytics-build.properties
sysinfo.txt
# Keep .meta files: they hold asset GUIDs
!*.meta
```

Unity: set **Edit > Project Settings > Editor > Asset Serialization** to *Force Text* and **Version Control** to *Visible Meta Files*. See [[Unity 6 Crash Course]].

### Godot 4

Not run — check before use.
```gitignore
.godot/
.import/
/android/
*.translation
export.cfg
# export_presets.cfg can contain signing passwords; commit a sanitised copy if you need it
export_presets.cfg
# Mono / C# builds
.mono/
data_*/
mono_crash.*.json
```

See [[Godot 4 Crash Course]].

### Roblox (Rojo + Wally + Rokit)

Not run — check before use.
```gitignore
# Built place and model files: build them from source instead
*.rbxl
*.rbxlx
*.rbxm
*.rbxmx
*.rbxl.lock
*.rbxlx.lock
# Wally packages (restored with `wally install`)
/Packages/
/ServerPackages/
/DevPackages/
# Generated by `rojo sourcemap` for luau-lsp
sourcemap.json
# Generated type definitions
globalTypes.d.luau
roblox.d.luau
```

If you keep a hand-made place (terrain, lighting, meshes) as the source of truth, remove the `*.rbxl` lines for that file and track it with LFS instead (`.gitattributes` above). See [[Studio Workflow, Tooling and Testing]] and [[Roblox Dev Tooling]].

### Python (uv, FastAPI, discord.py, scripts)

Not run — check before use.
```gitignore
__pycache__/
*.py[cod]
.venv/
.python-version.local
.pytest_cache/
.mypy_cache/
.ruff_cache/
.coverage
htmlcov/
dist/
*.egg-info/
# local databases and bot data
data/
*.db
*.db-wal
*.db-shm
# keep uv.lock committed: it is the reproducible dependency set
```

Commit `uv.lock` and `.python-version`; ignore the virtual environment. Templates: [[Template - Python FastAPI Service]], [[Template - discord.py Bot]].

### Flutter / Dart and Expo / React Native

Not run — check before use.
```gitignore
# Flutter
.dart_tool/
.flutter-plugins
.flutter-plugins-dependencies
build/
*.iml
/android/key.properties
/android/app/upload-keystore.jks
/ios/Pods/
/ios/Flutter/Generated.xcconfig
coverage/
# Expo / React Native
.expo/
expo-env.d.ts
/ios/          # only for managed (CNG) projects that regenerate native folders
/android/      # same; remove these two lines for bare projects
*.keystore
*.jks
*.p8
*.mobileprovision
google-services.json   # commit only if your team decides it is not sensitive
GoogleService-Info.plist
```

Signing keys and store credentials never go in Git; keep them in the CI secret store or EAS credentials.

## Enforcing the conventions

Conventions that are not checked drift within weeks, especially when an AI agent writes many commits. Enforce on the **PR title** (squash-merge makes it the commit) and keep local hooks light.

### PR title check in CI

Not run — check before use. The action and its major version are **unverified** for 2026-12; pin to a SHA after checking its releases page.

```yaml
# .github/workflows/pr-title.yml
name: pr-title
on:
  pull_request_target:
    types: [opened, edited, synchronize, reopened]
permissions:
  pull-requests: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: amannn/action-semantic-pull-request@v6
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          types: |
            feat
            fix
            perf
            refactor
            docs
            test
            build
            ci
            chore
            revert
          requireScope: false
```

`pull_request_target` runs with the base repo's token; this job does not check out PR code, which keeps it safe. Never add `actions/checkout` of the PR head to a `pull_request_target` job.

### Local hooks with Lefthook

Not run — check before use.

```yaml
# lefthook.yml
commit-msg:
  commands:
    conventional:
      run: npx --no -- commitlint --edit {1}
pre-commit:
  parallel: true
  commands:
    secrets:
      run: gitleaks protect --staged --redact
    format:
      glob: "*.{ts,tsx,js,json,css}"
      run: npx biome check --write {staged_files} && git add {staged_files}
```

```js
// commitlint.config.js
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 72],
    "scope-case": [2, "always", "kebab-case"],
  },
};
```

Non-Node repos can skip commitlint and rely on the PR title check; keep the gitleaks hook in every repo.

### Rulesets for a solo or two-person repo

| Setting on `main` | Solo | Two or more people |
|---|---|---|
| Require a pull request | Yes (keeps CI in the loop, even for yourself) | Yes |
| Required approvals | 0 | 1 |
| Require status checks (CI, PR title) | Yes | Yes |
| Require linear history | Yes, with squash-merge only | Yes |
| Block force pushes and deletion | Yes | Yes |
| Require signed commits | Optional | Recommended for shipped apps |
| Code-owner review | No (cannot approve yourself) | Yes for sensitive paths |
| Bypass list | You, for emergencies only | Admins only |

### release-please (automatic versions and changelog)

Not run — check before use. Verify the action's current major before pinning.

```yaml
# .github/workflows/release-please.yml
name: release-please
on:
  push:
    branches: [main]
permissions:
  contents: write
  pull-requests: write
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: googleapis/release-please-action@v4
        with:
          release-type: simple   # or node, python, dotnet-yoshi; see the docs
```

It opens a "release PR" that bumps the version and edits `CHANGELOG.md` from Conventional Commits; merging it creates the tag and GitHub Release. Your build-and-publish workflow then triggers on the tag ([[Template - GitHub Actions Release Pipeline for a Windows App]]).

## Conventions for AI coding agents

| Rule | Why |
|---|---|
| Agent work on `agent/<tool>-<topic>` branches, or in a separate worktree per task | Easy to spot, review and delete; no collisions with your own work |
| One task per branch, small commits, Conventional Commit messages | Reviewable diffs; easy revert |
| Agent commits carry a trailer (`Co-Authored-By:` or `Assisted-by:`) when your team wants the provenance | Honest history; audit of AI-written code |
| Agents never force-push, rewrite published history, or push tags | Irreversible damage |
| Agents never commit `.env`, keys, `*.pfx`, local settings (`.claude/settings.local.json`) | Secret leaks; the common `.gitignore` above covers them |
| The PR description lists commands run and their results | Reviewer can trust or re-run them ([[Reviewing AI-Generated Code Checklist]]) |
| Merge only after CI passes on the PR | Agent "it works" is not evidence |

Worktree per agent task (not run — check before use):

```powershell
git worktree add ..\myapp-agent-export -b agent/claude-profile-export
# run the agent inside ..\myapp-agent-export, review, then:
git worktree remove ..\myapp-agent-export
git branch -d agent/claude-profile-export   # after the squash-merge
```

## Worked example

**Situation:** an example Unity 6 indie game is moving from a zip-on-Google-Drive workflow to Git on GitHub, with one programmer and one artist. Set it up so assets, line endings and history don't become a mess.

1. **Create the repo** with the Unity `.gitignore` from the set above (ignores `Library/`, `Temp/`, `Logs/`, `UserSettings/`, `Build*/`) and **commit every `.meta` file**.
2. **Unity settings first:** Project Settings → Editor → Version Control *Visible Meta Files*, Asset Serialization *Force Text*. Then add `.gitattributes` with Unity YAML merge settings and LFS for binaries:
   Not run — check before use.
   ```gitattributes
   * text=auto eol=lf
   *.cs text diff=csharp
   *.unity text merge=unityyamlmerge eol=lf
   *.prefab text merge=unityyamlmerge eol=lf
   *.asset text merge=unityyamlmerge eol=lf
   *.psd filter=lfs diff=lfs merge=lfs -text
   *.fbx filter=lfs diff=lfs merge=lfs -text
   *.png filter=lfs diff=lfs merge=lfs -text
   *.wav filter=lfs diff=lfs merge=lfs -text
   ```
   Run `git lfs install` on both machines before the first commit. (`unityyamlmerge` needs Smart Merge configured in each person's `.gitconfig` — see the Unity docs.)
3. **Branches:** `feat/double-jump`, `fix/123-camera-clip`, `art/forest-tileset` (add `art/` as an extra prefix for asset-only work). The artist works on `art/` branches to avoid scene conflicts.
4. **Commits:** Conventional Commits with a `scope` per area — `feat(player): add double jump`, `fix(ui): pause menu ignores gamepad B`, `chore(deps): update Input System to 1.11`.
5. **Scenes:** agree who "owns" each `.unity` scene for a sprint; prefabs instead of editing shared scenes reduces conflicts more than any merge tool.
6. **Tags:** `v0.3.0` per playtest build, release notes from `gh release create --generate-notes`, the build zip and `SHA256SUMS.txt` attached.
7. **Check the LFS quota** (GitHub's free LFS storage and bandwidth are limited) before adding the full art library; consider keeping source `.psd` files outside the repo.

## Second worked example: a Discord bot repo (Python) with a dashboard (SvelteKit)

**Situation:** a two-person team builds a discord.py bot and a SvelteKit dashboard in one repo, with an AI agent doing much of the coding.

1. **Layout:** `bot/` from [[Template - discord.py Bot]], `web/` from [[Template - SvelteKit 3 App]], `.github/` at the root. One `.gitignore` combining Common + Python + Node blocks; `data/` and `*.db` ignored so the bot's SQLite file never lands in Git.
2. **Scopes** match folders and features: `feat(bot-tags): add autocomplete`, `fix(web-auth): redirect after login`, `ci: run bot and web checks in parallel`.
3. **CI:** two jobs with `paths` filters (`bot/**`, `web/**`) so a web-only change does not run the Python suite; both jobs required in the ruleset. Use `actions/checkout@v7` in both.
4. **Secrets:** bot token and session secret only in GitHub Environments; gitleaks pre-commit hook on both machines; push protection on.
5. **Agent branches:** `agent/claude-tag-modal`; the PR template's Testing section must show `uv run pytest -q` and `npm run check` output.
6. **Releases:** date tags for the bot (`bot-v2026.12.01`) and SemVer for the web app (`web-v1.2.0`) — prefixes keep two release streams in one repo. release-please supports this with a manifest config (unverified details; check its monorepo docs).
7. **Done when:** a PR with a bad title fails, a staged `.env` is blocked locally and by push protection, and every merged commit on `main` is one Conventional Commit.

## What great looks like
- [ ] `main` is protected by a ruleset: PR required, CI and PR-title checks required, force push blocked.
- [ ] Every commit on `main` is a Conventional Commit with a meaningful scope; `git log --oneline` reads like a changelog.
- [ ] `.gitattributes` committed before any binary; `git lfs ls-files` lists the art; no CRLF churn in diffs.
- [ ] `.gitignore` covers every stack in the repo plus secrets; `git status` is clean after a full build and test run.
- [ ] Secret scanning: push protection on and a local gitleaks hook.
- [ ] Tags are annotated SemVer (or date tags for live games), never moved; each has a GitHub Release with notes and checksums.
- [ ] Issue forms and the PR template exist and are used; the PR template asks for test evidence.
- [ ] AI agent work is on its own branches/worktrees and goes through the same checks as human work.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Commit messages like "Update files" or "Fix stuff" | Useless history and changelogs | `type(scope): imperative summary` + a why in the body |
| Past tense or capitalised descriptions ("Added X.") | Breaks the convention and tooling | Imperative, lowercase start, no full stop |
| `chore:` for user-visible fixes | Wrong version bump, missing changelog entry | `fix:`; let SemVer follow |
| Giant commits mixing refactor, feature and formatting | Impossible to review or revert | One concern per commit; formatting in its own commit |
| `git add .` with build outputs or `.env` | Leaks and noise | Check `git status`; rely on the `.gitignore` set |
| `git push --force` to fix a rejected push | Overwrites others' commits | `git pull --rebase`, or `--force-with-lease` on your own branch |
| Moving or deleting a published tag | Breaks updaters and users' trust | Ship a new patch version |
| Adding LFS rules after binaries are committed | Files stay in normal Git history | Rules first, or `git lfs migrate import` with a coordinated force push |
| Generating `.gitignore` that ignores lockfiles | Unreproducible installs | Commit `pnpm-lock.yaml`, `package-lock.json`, `uv.lock`, `packages.lock.json` |
| `pull_request_target` jobs that check out PR code | Lets forks run code with write tokens | Only `pull_request` for builds; `pull_request_target` without checkout |

## Pitfalls

| Mistake | Fix |
|---|---|
| Ignoring a file that is already committed does nothing | `git rm --cached path` then commit |
| Secret committed and then deleted | It is still in history. **Rotate the secret first**, then clean history (`git filter-repo`), then force-push. See [[Git and GitHub Workflow for a Solo Dev]] |
| `core.autocrlf=true` on Windows fights `.gitattributes` | Let `.gitattributes` decide; set `git config --global core.autocrlf false` (or `input`) |
| LFS pointers committed instead of files (other machine shows tiny text files) | `git lfs install` then `git lfs pull`; check `git lfs ls-files` |
| Issue numbers in commit subjects get mangled by tools or look like tags in notes | Put refs in the footer (`Closes #42`) and in code formatting in docs |
| Conventional Commit type chosen to avoid a version bump (`chore` for a real fix) | Type describes the change for users; let the version follow |
| Squash-merge with a sloppy PR title | The title becomes the commit; check it matches `type(scope): summary` before merging |
| Unity `.meta` files ignored | Assets lose their GUIDs and every reference breaks. Always commit `.meta` |
| Godot `export_presets.cfg` committed with keystore passwords | Ignore it or strip credentials; Godot 4.x can keep credentials in `.godot/export_credentials.cfg` (**unverified** for your version) |
| CODEOWNERS + "require code owner review" ruleset on a solo repo | You can't approve your own PR - leave that rule off |
| Adding LFS rules after binaries are already committed | New rules only affect new commits; use `git lfs migrate import --include="*.png"` (rewrites history) |

## FAQ

**Do I need Conventional Commits as a solo developer?** Not strictly, but they make changelogs and version bumps automatic (`release-please`, `semantic-release`) and make history searchable. The cost is a few characters per commit.

**Squash, merge or rebase PRs?** Squash-merge for most repos: one clean commit per PR on `main`, titled in Conventional Commit format. Rebase-merge if you want every small commit kept.

**Should I sign commits?** It's cheap with an SSH key (`git config gpg.format ssh`) and shows "Verified" on GitHub; worth it for anything people download and run.

**How do I name a branch an AI agent creates?** Give agents their own prefix (`agent/…`) so their branches are easy to spot and delete.

**What goes in `.gitattributes` for a mixed C#/TS/Luau repo?** `* text=auto eol=lf`, CRLF only for Windows-only files (`.bat`, `.cmd`, `.sln` if you like), and LFS for binaries. See the `.gitattributes` section above.

**When should I start using tags?** From the first build anyone else runs. Tags are what CI, release notes, winget and auto-updaters key off.

**Can I rename `master` to `main` later?** Yes: `git branch -m master main`, push, change the default branch on GitHub, then delete the old remote branch. Update CI files that name the branch.

**How do I keep secrets out of Git from the start?** `.gitignore` for `.env*`, `*.pfx`, `*.pem` and credentials files from the set above, plus GitHub push protection and a local scanner (gitleaks) in a pre-commit hook.
**Should agent commits say they were AI-assisted?** Many teams add a trailer (`Co-Authored-By:` naming the tool, or `Assisted-by:`). It costs nothing and helps reviews and audits; follow your team's or employer's policy.

**Monorepo with several apps: one version or many?** Many, with tag prefixes (`web-v1.2.0`, `bot-v2026.12.01`). release-please's manifest mode or Changesets ([[Template - TypeScript Monorepo]]) handle this.

**How do I stop CRLF noise on Windows right now?** Commit the `.gitattributes` above, set `core.autocrlf false`, run `git add --renormalize .` once and commit that alone as `chore: normalise line endings`.

**Is `pull_request_target` safe?** Only for jobs that do not run PR code (labels, title checks). Builds and tests use `pull_request`.

## Unverified / changes fast

- Conventional Commits spec is 1.0.0 and has been stable since 2019; SemVer is 2.0.0.
- GitHub issue forms syntax (`body`, `type: dropdown`, `render`) - stable for years, but check the docs for new field types.
- GitHub LFS free quota figures change; check before committing large asset libraries.
- Godot credentials file location and Unity generated-file names vary by version.
- The web lookup limit was reached while writing this note; facts are from knowledge up to mid-2026.
- `amannn/action-semantic-pull-request` and `googleapis/release-please-action` major versions (v6 and v4 used above) were not re-checked on 2026-12-01; pin to a reviewed SHA.
- release-please monorepo (manifest) configuration details.
- Expo `/ios` and `/android` ignore rules depend on whether the project uses Continuous Native Generation.

## Real-world references

- [[Reference Repos - Godot, Unity and Indie Games]] — game repos with working LFS and `.gitattributes` setups.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — repos using Conventional Commits and release-please.
- [[Postmortems - Supply Chain and Update Failures]] — leaked secrets and hijacked tags.
- Unity Smart Merge (UnityYAMLMerge) — https://docs.unity3d.com/Manual/SmartMerge.html
- release-please — https://github.com/googleapis/release-please
- GitHub push protection — https://docs.github.com/en/code-security/secret-scanning/push-protection-for-repositories-and-organizations

## Sources

- https://www.conventionalcommits.org/en/v1.0.0/ - commit format, types, `!` and `BREAKING CHANGE` (knowledge, not fetched 2026-11).
- https://semver.org/spec/v2.0.0.html - version and pre-release ordering.
- https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms - issue form YAML.
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners - CODEOWNERS syntax.
- https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue - closing keywords.
- https://git-scm.com/docs/gitattributes - `text`, `eol`, `merge`, `diff`.
- https://github.com/github/gitignore - canonical .gitignore templates (VisualStudio, Node, Unity, Godot).
- https://git-lfs.com/ - LFS install and migrate.
- https://rojo.space/docs/ and https://wally.run/ - Rojo sourcemap and Wally package folders.
- https://github.com/amannn/action-semantic-pull-request - PR title linting (knowledge; version unverified 2026-12).
- https://lefthook.dev and https://commitlint.js.org - hooks and commit linting (knowledge, not fetched 2026-12).
- https://github.com/gitleaks/gitleaks - local secret scanning.
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets - rulesets.
- https://securitylab.github.com/resources/github-actions-preventing-pwn-requests/ - why `pull_request_target` must not check out PR code.

## Related

- [[Git and GitHub Workflow for a Solo Dev]] - setup, CI, releases, recovery
- [[Versioning, Changelogs and Release Notes]] - version policy and changelog style
- [[Coding Conventions - CSharp, TypeScript and Luau]] - code style and formatter configs
- [[Software Development Glossary]] - Git terms in plain English
- [[Desktop App Release Checklist]] · [[Code Review for a Solo Developer]] · [[Secure Auto-Update and Supply-Chain Safety]]
- [[Unity 6 Crash Course]] · [[Godot 4 Crash Course]] · [[Studio Workflow, Tooling and Testing]]
