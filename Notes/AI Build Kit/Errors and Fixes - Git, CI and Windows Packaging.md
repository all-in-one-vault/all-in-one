---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, errors, git, github-actions, signing, msix, installers, winget, troubleshooting]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "Searchable catalogue of ~115 errors across git (merge, rebase, detached HEAD, line endings, large files, LFS, credentials), GitHub Actions (permissions, caching, Windows runner shells and paths, secrets), signtool, SmartScreen, Defender false positives, MSIX deployment HRESULTs (0x80073CF3 and others), Velopack/Inno/installer errors and winget-pkgs validation failures."
use-when: ["git refuses a push, pull, merge or rebase", "a GitHub Actions workflow fails on permissions, caching, secrets or Windows paths", "signtool fails or SmartScreen/Defender blocks your app", "an MSIX install fails with an 0x8007... or 0x800B... code", "a Velopack, Inno Setup or winget submission fails"]
stack: [git, github-actions, powershell, signtool, msix, velopack, inno-setup, winget]
level: intermediate
---

# Errors and Fixes - Git, CI and Windows Packaging

> [!summary] TL;DR: the five you will hit most
> - **`! [rejected] main -> main (fetch first)` / non-fast-forward**: the remote has commits you don't. `git pull --rebase`, fix conflicts, push. Never `--force` on a shared branch; use `--force-with-lease` on your own branches only.
> - **GitHub Actions "Resource not accessible by integration" (403)**: the `GITHUB_TOKEN` lacks a permission. Add a `permissions:` block (e.g. `contents: write`) to the workflow or job.
> - **"Windows protected your PC" (SmartScreen)**: unsigned or new binaries have no reputation. Sign with a trusted certificate (Azure Artifact/Trusted Signing or an OV/EV cert), keep the same publisher, and reputation builds over time. See [[Code Signing and SmartScreen]].
> - **Defender `Trojan:Win32/Wacatac…!ml` on your own build**: a machine-learning false positive. Sign the file, avoid packers and self-extract tricks, and submit it at the Microsoft file submission portal. See [[Antivirus False Positives]].
> - **MSIX 0x80073CF3 / 0x800B0109 / 0x80073CFB**: dependency or conflict failure / untrusted certificate root / same version already installed with different bits. Check the AppXDeployment-Server event log; trust the cert or bump the version.

## Use this note when
- Git, GitHub Actions, signing, SmartScreen, Defender, MSIX, installers or winget fail.
- For workflow habits read [[Git and GitHub Workflow for a Solo Dev]]. For choosing installers read [[Packaging and Installers]] and [[Auto-Update Options]]. For the release run-through read [[Desktop App Release Checklist]].
- .NET build errors inside CI are in [[Errors and Fixes - .NET Build and Runtime]]; Node/npm errors in [[Errors and Fixes - TypeScript, Node and Web Builds]].

## Contents
1. [Git: push, pull, merge and rebase](#1-git-push-pull-merge-and-rebase)
2. [Git: line endings, paths, large files and LFS](#2-git-line-endings-paths-large-files-and-lfs)
3. [Git: credentials and SSH](#3-git-credentials-and-ssh)
4. [GitHub Actions](#4-github-actions)
5. [signtool and code signing](#5-signtool-and-code-signing)
6. [SmartScreen, Smart App Control and Defender](#6-smartscreen-smart-app-control-and-defender)
7. [MSIX and App Installer error codes](#7-msix-and-app-installer-error-codes)
8. [Velopack, Inno Setup and other installers](#8-velopack-inno-setup-and-other-installers)
9. [winget-pkgs validation](#9-winget-pkgs-validation)
10. [More errors (added 2026-11-28)](#10-more-errors-added-2026-11-28): empty-repo and upstream push errors, embedded repos, corporate TLS, GH006/GH007, pack size, private submodules in CI, `set-output`, required checks stuck "Waiting", missing artifacts, PFX password, MakeAppx/APPX1101, winget "No applicable installer", `GITHUB_TOKEN` not triggering workflows

---

## 1. Git: push, pull, merge and rebase

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"! [rejected] main -> main (fetch first)" / "error: failed to push some refs to '…' hint: Updates were rejected because the remote contains work that you do not have locally."** | Remote has commits you haven't pulled. | 1. You edited on another PC or on GitHub (README edit, Dependabot merge). 2. A CI bot pushed. | `git pull --rebase` then `git push`. | Pull before starting work; `git config --global pull.rebase true`. |
| **"! [rejected] … (non-fast-forward)" / "Updates were rejected because the tip of your current branch is behind its remote counterpart."** | Your branch history differs from the remote's. | 1. You rebased/amended a commit you'd already pushed. 2. Same as above. | If it's your own feature branch and you meant to rewrite it: `git push --force-with-lease`. Otherwise `git pull --rebase`. | Don't rewrite pushed commits on `main`. |
| **"fatal: Need to specify how to reconcile divergent branches." / "hint: You have divergent branches and need to specify how to reconcile them."** | Git 2.27+ wants you to choose merge or rebase on pull. | No `pull.rebase`/`pull.ff` config. | `git config --global pull.rebase true` (or `false` for merge). Then pull again. | Set once on every machine. |
| **"CONFLICT (content): Merge conflict in src/App.cs. Automatic merge failed; fix conflicts and then commit the result."** | Both sides changed the same lines. | Parallel edits; formatter reflowed a file on one branch. | Open the file, resolve the `<<<<<<<`/`=======`/`>>>>>>>` blocks (or use the VS Code merge editor), `git add`, then `git commit` (merge) or `git rebase --continue`. To back out: `git merge --abort` / `git rebase --abort`. | Small, frequent merges; formatter run on both branches. |
| **"error: could not apply 1a2b3c4… message"** then "Resolve all conflicts manually, mark them as resolved with "git add/rm <conflicted_files>", then run "git rebase --continue"." | A rebase step conflicted. | Same as above. | Resolve, `git add`, `git rebase --continue`; `git rebase --skip` drops that commit (careful); `git rebase --abort` returns to before. | Rebase often so steps are small. |
| **"fatal: It seems that there is already a rebase-merge directory, and I wonder if you are in the middle of another rebase."** | An old rebase never finished. | Terminal closed mid-rebase. | `git rebase --continue` or `git rebase --abort`. If truly stale: `git rebase --quit`. | Finish or abort rebases before switching tasks. |
| **"error: Your local changes to the following files would be overwritten by merge: … Please commit your changes or stash them before you merge."** (also "by checkout") | Uncommitted edits clash with incoming changes. | Working-tree changes when pulling/switching. | `git stash` → pull/switch → `git stash pop`; or commit first. | Commit small and often. |
| **"You are in 'detached HEAD' state. You can look around, make experimental changes and commit them…"** | HEAD points at a commit, not a branch. New commits belong to no branch. | 1. `git checkout <tag or sha>`. 2. Submodules. 3. Rebase in progress. 4. CI checkout of a PR merge ref. | Keep work: `git switch -c my-fix`. Just looking: `git switch main`. Lost commits: `git reflog` and `git branch rescue <sha>`. | Use `git switch` for branches, `git switch --detach` only on purpose. |
| **"fatal: refusing to merge unrelated histories"** | The two branches share no common commit. | New GitHub repo created with a README, plus a local repo with its own first commit. | `git pull origin main --allow-unrelated-histories`, resolve, commit. | Create empty GitHub repos (no README/licence) when pushing an existing project. |
| **"fatal: not a git repository (or any of the parent directories): .git"** | Not inside a repo. | Wrong folder; `.git` deleted. | `cd` to the repo; `git init` if new. | None. |
| **"fatal: Unable to create 'C:/repo/.git/index.lock': File exists. Another git process seems to be running in this repository…"** | A lock file was left behind. | 1. Git process crashed. 2. IDE running git in the background. | Make sure no git process runs (close VS/VS Code git panels), then delete `.git/index.lock`. | Don't kill git mid-operation. |
| **"error: cannot lock ref 'refs/remotes/origin/feature/x': 'refs/remotes/origin/feature' exists; cannot create 'refs/remotes/origin/feature/x'"** / "unable to update local ref" | Ref name conflict or stale ref. | A remote branch `feature` was deleted and `feature/x` created; case-only branch renames on Windows. | `git remote prune origin` (or `git fetch --prune`). | `git config --global fetch.prune true`. |
| **"error: pathspec 'feature-x' did not match any file(s) known to git"** | Branch doesn't exist locally (or typo). | Remote branch not fetched. | `git fetch` then `git switch feature-x`. | None. |
| **"fatal: detected dubious ownership in repository at 'D:/repo'"** | Git 2.35.2+ safety check: folder owned by another user (common on external drives, WSL paths, or after copying). | Repo created by another account/admin. | `git config --global --add safe.directory D:/repo` (only for folders you trust). | Keep repos in your own user folders. |
| **"GH013: Repository rule violations found for refs/heads/main. … Push cannot contain secrets."** | GitHub push protection found a secret in your commits. | API key or token committed. | Remove it from history (amend, or `git rebase -i` locally then re-commit without it), **rotate the key** (it's compromised once pushed anywhere), then push. | `.env` in `.gitignore`; pre-commit secret scanner. See [[Secure Coding Quick Checks by Stack]]. |
| **"error: gpg failed to sign the data" / "fatal: failed to write commit object"** | Commit signing configured but the signer failed. | GPG agent not running; SSH signing key path wrong; passphrase prompt can't show. | Test `echo test \| gpg --clearsign`; for SSH signing check `user.signingkey` and `gpg.format ssh`. | Use SSH signing; it's simpler on Windows. |

---

## 2. Git: line endings, paths, large files and LFS

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"warning: in the working copy of 'src/x.lua', LF will be replaced by CRLF the next time Git touches it"** | Git will convert endings because of `core.autocrlf`. | `core.autocrlf=true` (Git for Windows default) with LF files. | Add a `.gitattributes` (below) and renormalise once: `git add --renormalize .` then commit. | `.gitattributes` in every repo from day one. |
| **Every line shows as changed in a diff** | Line endings or whitespace changed. | Editor/formatter switched CRLF↔LF; StyLua/Prettier `endOfLine` differs from git config. | Same renormalise; set formatters to LF; `.editorconfig` with `end_of_line = lf`. | Same. |
| **Shell scripts fail in CI with `/usr/bin/env: 'bash\r': No such file or directory`** | Script checked out with CRLF on Linux. | Committed with CRLF. | `*.sh text eol=lf` in `.gitattributes`; renormalise. | Same. |
| **"error: unable to create file …: Filename too long"** | Windows 260-char path limit. | Deep `node_modules`, long repo path. | `git config --system core.longpaths true` (admin) or `--global`; move repo to `C:\dev\`. Also enable Windows long paths (`LongPathsEnabled` registry/policy). | Short repo paths. |
| **File renamed by case only doesn't change on GitHub** (`Readme.md` → `README.md`) | Windows is case-insensitive; git ignores case-only renames by default. | `core.ignorecase=true`. | `git mv Readme.md README.tmp` then `git mv README.tmp README.md`. | Get names right first time; Linux CI catches import case bugs. |
| **"remote: error: File Assets/big.fbx is 134.50 MB; this exceeds GitHub's file size limit of 100.00 MB" / "remote: error: GH001: Large files detected. You may want to try Git Large File Storage"** | GitHub rejects files over 100 MB (warns over 50 MB). | Committed builds, videos, `.rbxl`, models, `bin/`/`publish/` output. | If in the last commit: `git rm --cached big.fbx`, amend, push. If older: rewrite history with `git filter-repo --path big.fbx --invert-paths` (backup first), or move to LFS with `git lfs migrate import --include="*.fbx"`. | `.gitignore` build output; LFS for binary assets up front. |
| **"Encountered 1 file(s) that should have been pointers, but weren't: …"** | A file matching an LFS pattern was committed as a normal blob. | `.gitattributes` LFS rule added after the file was committed; LFS not installed on one machine. | `git lfs install`; `git add --renormalize .`; commit. | Install LFS on every machine before cloning. |
| **Files contain text "version https://git-lfs.github.com/spec/v1 oid sha256:…"** instead of content | You have LFS pointers, not the files. | LFS not installed when cloning; CI checkout without LFS. | `git lfs install` then `git lfs pull`; in Actions `actions/checkout` with `lfs: true`. | Same. |
| **"batch response: This repository is over its data quota. Account responsible for LFS bandwidth should purchase more data packs to restore access."** | LFS storage/bandwidth quota used up. | CI pulling LFS on every run; big assets. | Buy data packs, or cache LFS in CI, or move big assets elsewhere (releases, R2/S3). | Don't pull LFS in jobs that don't need it. |
| **"error: RPC failed; HTTP 400 curl 22 The requested URL returned error: 400" / "send-pack: unexpected disconnect while reading sideband packet" / "fatal: the remote end hung up unexpectedly"** | Push too large or network dropped. | Huge first push of a big repo; proxy/AV interference. | Push in smaller chunks (push older commits first: `git push origin <sha>:refs/heads/main`); remove large files; try SSH instead of HTTPS. `http.postBuffer` rarely helps. | Keep binaries out of git. |

Not run — check before use.
```gitattributes
# .gitattributes: normalise line endings, keep Windows-only files CRLF, LFS for big binaries
* text=auto eol=lf
*.sln text eol=crlf
*.bat text eol=crlf
*.cmd text eol=crlf
*.ps1 text eol=crlf
*.png binary
*.ico binary
*.fbx filter=lfs diff=lfs merge=lfs -text
*.rbxm filter=lfs diff=lfs merge=lfs -text
*.psd filter=lfs diff=lfs merge=lfs -text
```

---

## 3. Git: credentials and SSH

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"remote: Support for password authentication was removed on August 13, 2021." / "fatal: Authentication failed for 'https://github.com/…'"** | GitHub doesn't accept account passwords over HTTPS. | Old cached password; typed password at the prompt. | Use Git Credential Manager (bundled with Git for Windows): `git credential-manager configure`, or `gh auth login` and `gh auth setup-git`. Remove stale entries in Windows Credential Manager (`git:https://github.com`). | GCM or SSH keys only. |
| **"remote: Permission to user/repo.git denied to other-user." (403)** | Signed in as the wrong account. | Two GitHub accounts; cached credential for the other. | Delete the cached credential in Windows Credential Manager; re-auth as the right user. For two accounts, use SSH host aliases. | `credential.useHttpPath true` or per-account SSH keys. |
| **"remote: Repository not found. fatal: repository 'https://github.com/user/repo.git/' not found"** | Repo doesn't exist *or* you can't see it (private). | Wrong account, typo, or a fine-grained token without access to that repo. | Check the URL with `git remote -v`; re-auth; give the token repo access. | Same. |
| **"git@github.com: Permission denied (publickey). fatal: Could not read from remote repository."** | SSH key not accepted. | 1. No key loaded in the agent. 2. Key not added to GitHub. 3. Wrong key used (multiple keys). | `ssh -T git@github.com` to test; `ssh-add ~/.ssh/id_ed25519` (start the `ssh-agent` Windows service); add the public key in GitHub settings; `~/.ssh/config` with `IdentityFile`. | One ed25519 key per machine, documented in your setup notes. |
| **"Host key verification failed."** | SSH doesn't trust github.com's host key. | First connection in a non-interactive shell; changed host key. | `ssh-keyscan github.com >> ~/.ssh/known_hosts` after checking the fingerprint against GitHub's published ones. | None. |
| **Token expired / "remote: Invalid username or token. Password authentication is not supported for Git operations."** | PAT expired or revoked. | Fine-grained PAT with an expiry. | Create a new token with only the scopes needed; update GCM. | Calendar reminder for token expiry, or use GCM's OAuth flow. |

---

## 4. GitHub Actions

See [[Desktop Testing Crash Reporting and CI]] and [[Git and GitHub Workflow for a Solo Dev]].

| Error text / symptom | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"Resource not accessible by integration"** (HTTP 403 from the API, e.g. creating a release or commenting) | `GITHUB_TOKEN` lacks a permission. Repos/orgs created since 2023 default to read-only token permissions. | 1. No `permissions:` block. 2. Workflow triggered by a fork PR (always read-only). 3. Org policy limits the token. | Add `permissions: contents: write` (releases/tags), `pull-requests: write`, `packages: write`, `id-token: write` (OIDC/signing) at job level. | Least-privilege `permissions:` in every workflow. |
| **Secret is empty in the workflow** (`${{ secrets.X }}` → "") | Secret not available in this context. | 1. Typo or secret defined in a different environment. 2. `pull_request` from a fork (secrets aren't passed). 3. Secret set at org level but repo not allowed. 4. Reusable workflow without `secrets: inherit`. | Check name and scope; for environments add `environment: production` to the job; reusable workflows: `secrets: inherit`. Don't use `pull_request_target` to get secrets for fork code unless you understand the risk. | Fail fast: `if: env.X == ''` → `exit 1`. |
| **"Error: Input required and not supplied: token"** | An action needs a token input that resolved empty. | Secret missing (above). | Same. | Same. |
| **"Error: Process completed with exit code 1."** | A step's command failed. This line is never the cause. | The real error is above it in the log. | Scroll up; expand the step. | Make scripts print clear errors. |
| **PowerShell step "succeeds" even though a command failed** | On Windows runners the default shell is `pwsh`; a failing native exe (e.g. `dotnet`, `signtool`) doesn't stop the script unless it's the last command. | Multi-line `run:` with native commands. | Add `$ErrorActionPreference = 'Stop'` and `$PSNativeCommandUseErrorActionPreference = $true` (PowerShell 7.4+), or check `$LASTEXITCODE` after each command. | A shared `defaults: run: shell: pwsh` plus those two lines at the top of scripts. |
| **Bash syntax fails on `windows-latest`** (`$VAR` empty, `export` not recognised) | Default shell on Windows is PowerShell. | Copied Linux steps. | Use `$env:VAR` in pwsh, or set `shell: bash` (Git Bash) for that step. | Write steps for the runner's shell. |
| **Paths fail on Windows runners** (`D:\a\repo\repo\…`, backslashes, spaces) | The workspace is on `D:` and paths need quoting. | Hard-coded `/home/runner` or unquoted paths. | Use `${{ github.workspace }}` and `$env:RUNNER_TEMP`; quote paths; use `Join-Path`. | Never hard-code runner paths. |
| **"No such file or directory" only on Linux runners** | Case-sensitive file system. | `import "./Button"` with file `button.tsx`; `Assets/Logo.png` vs `logo.png`. | Match case exactly. | Run at least one job on Linux to catch it. |
| **"Cache not found for input keys: …"** | Info, not an error: first run or key changed. | Expected on new keys. | Use `restore-keys` for partial matches; key on lockfiles: `hashFiles('**/packages.lock.json')`. | Use built-in caching (`actions/setup-node` `cache: npm`, `actions/setup-dotnet` `cache: true` with lock files). |
| **"Unable to reserve cache with key …, another job may be creating this cache."** | Two jobs tried to save the same key. | Matrix jobs sharing a key. | Include `matrix.os`/`runner.os` in the key. | Same. |
| **"This request has been automatically failed because it uses a deprecated version of `actions/cache: v2`"** / upload-artifact v3 failures | Old action versions were retired (cache service v2 in 2025, artifact v3 removed 2025-01-30, from memory). | Old workflow pins. | Update to current majors (`actions/cache@v4`, `actions/upload-artifact@v4`). Pin by SHA for third-party actions. | Dependabot for `github-actions` ecosystem. |
| **upload-artifact v4: "Conflict: an artifact with this name already exists on the workflow run"** (**unverified** exact text) | v4 artifacts are immutable and names must be unique per run. | Matrix jobs uploading the same name. | Name per matrix leg: `name: build-${{ matrix.rid }}`; merge with `actions/upload-artifact/merge`. | Same. |
| **Node.js 16/20 deprecation warnings on actions** ("Node.js 20 actions are deprecated…") | The action's runtime is being retired on runners. | Old action versions. | Update the actions. Exact dates for Node 20 removal are **unverified**. | Dependabot. |
| **Tool missing or different version on `windows-latest`** | The image label moved to a newer Windows Server image with a different toolset. | Relying on preinstalled SDKs/VS components. | Pin `runs-on: windows-2022`/`windows-2025` and install what you need (`actions/setup-dotnet`, `microsoft/setup-msbuild`). | Install tools explicitly; don't rely on image contents. |
| **"The job was not started because recent account payments have failed or your spending limit needs to be increased."** | Billing block (private repo minutes). | Out of free minutes (Windows minutes count 2×, macOS 10×). | Check billing; use Linux runners where possible. | Run Windows jobs only for Windows-specific steps. |
| **"The operation was canceled." after hours** / job killed | Hit `timeout-minutes` (default 360) or a newer run cancelled it via `concurrency`. | Hanging test (UI test waiting for a window), deadlock. | Set `timeout-minutes: 20`; add test-level timeouts (`dotnet test --blame-hang-timeout 5m`). | Same. |
| **`dotnet test` hangs on Windows runner** | A test opened a window or waits for input. | UI tests without a desktop session; `MessageBox` in code under test. | Abstract dialogs; run UI tests separately. See [[UI Automation for Desktop and Web]]. | Same. |
| **Release step creates duplicates or "already_exists" (422)** | Tag/release exists. | Re-running a tagged workflow. | Make the step idempotent (`gh release upload --clobber` for assets) or skip if exists. | Release only from tag pushes. |

Not run — check before use.
```yaml
# .github/workflows/release.yml (sketch)
name: release
on:
  push:
    tags: ["v*"]
permissions:
  contents: write        # create release + upload assets
  id-token: write        # OIDC for cloud signing (if used)
jobs:
  build:
    runs-on: windows-2025
    timeout-minutes: 30
    strategy:
      matrix:
        rid: [win-x64, win-arm64]
    steps:
      - uses: actions/checkout@v7
        with:
          lfs: false
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
      - name: Publish
        shell: pwsh
        run: |
          $ErrorActionPreference = 'Stop'
          $PSNativeCommandUseErrorActionPreference = $true
          dotnet publish src/MyApp/MyApp.csproj -c Release -r ${{ matrix.rid }} --self-contained -o "$env:RUNNER_TEMP/out-${{ matrix.rid }}"
      - uses: actions/upload-artifact@v4
        with:
          name: build-${{ matrix.rid }}
          path: ${{ runner.temp }}/out-${{ matrix.rid }}
```

---

## 5. signtool and code signing

See [[Code Signing and SmartScreen]] and [[Secure Auto-Update and Supply-Chain Safety]]. Since 2023 new OV/EV code-signing keys must live on hardware (HSM, token or a cloud signing service), so "export a .pfx and sign in CI" no longer works for new public certs.

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"'signtool' is not recognized as an internal or external command"** | signtool not on PATH. | Windows SDK not installed or not in PATH. | Use the full path: `C:\Program Files (x86)\Windows Kits\10\bin\<version>\x64\signtool.exe`, or the Developer PowerShell. On GitHub runners the SDK is installed but not on PATH. | Find it with a script (`Get-ChildItem "C:\Program Files (x86)\Windows Kits\10\bin\*\x64\signtool.exe" \| Sort-Object FullName -Descending \| Select-Object -First 1`). |
| **"SignTool Error: No file digest algorithm specified. Please specify the digest algorithm with the /fd flag. Using /fd SHA256 is recommended and more secure than SHA1. Calling signtool with /fd sha1 is equivalent to the previous behavior."** | Newer signtool requires `/fd`. | Old scripts. | Add `/fd SHA256` (and `/td SHA256` with `/tr`). | Use the command below. |
| **"SignTool Error: No certificates were found that met all the given criteria."** | Selection flags matched no certificate. | 1. Wrong `/n` subject or `/sha1` thumbprint. 2. Cert in LocalMachine store but you didn't pass `/sm`. 3. Token not plugged in / driver missing. 4. Cert lacks the code-signing EKU or private key. | List certs: `Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert`; use `/sha1 <thumbprint>`; `/sm` for machine store. | Select by thumbprint, not name. |
| **"SignTool Error: The specified timestamp server either could not be reached or returned an invalid response."** | Timestamp request failed. | 1. Network/proxy. 2. Old `/t` (Authenticode) with an RFC 3161 URL or vice versa. 3. Server down/rate-limited. | Use RFC 3161: `/tr http://timestamp.digicert.com /td SHA256` (or your CA's URL); retry with a second server. | Retry loop across two timestamp servers. Always timestamp, or signatures expire with the cert. |
| **"SignTool Error: An unexpected internal error has occurred. Error information: "Error: SignerSign() failed." (-2147024885/0x8007000b)"** | Signing failed with `ERROR_BAD_FORMAT`. | 1. **MSIX**: the manifest `Publisher` doesn't exactly match the certificate subject. 2. File isn't a signable PE. 3. Corrupt file. | For MSIX make `Identity Publisher="CN=…, O=…, C=GB"` match the cert subject string exactly (same order). | Read the subject from the cert and generate the manifest from it. |
| **"SignTool Error: This file format cannot be signed because it is not recognized."** | Not a signable type. | Signing `.zip`, `.json`, or a renamed file. | Sign the exe/dll/msi/msix inside, then zip. | Sign before packaging. |
| **"SignTool Error: The signer's certificate is not valid for signing."** | Wrong cert type or expired. | TLS/SSL cert, not code-signing; expired cert. | Use a code-signing cert (EKU 1.3.6.1.5.5.7.3.3) that's in date. | Track expiry dates. |
| **"SignTool Error: WinVerifyTrust returned error: 0x800B0109"** (on `signtool verify /pa`) | Chain ends in an untrusted root. | Self-signed test cert. | Fine for dev only; for users you need a publicly trusted cert. Use `/pa` for Authenticode policy when verifying. | Self-signed only for local MSIX testing. |
| **"SignTool Error: … 0x80090016 Keyset does not exist"** / "The private key is not present" | Can't reach the private key. | Token/HSM not accessible to that user/session; cert imported without the key. | Run under the user with token access; reinstall the cert with its key. | Cloud signing service in CI. |
| **Azure Artifact Signing / Trusted Signing errors** ("403 Forbidden", "The user does not have permission", "Certificate profile not found") | The identity lacks the signer role or wrong endpoint/account/profile names. | Role not assigned (Certificate Profile Signer role, **unverified** exact name); region endpoint mismatch; identity validation incomplete. | Assign the signer role to the CI identity; match endpoint region, account and profile names in the metadata JSON. Service naming and eligibility (UK individuals) are **unverified** for 2026. | Keep the metadata file in the repo (no secrets in it). |

Not run — check before use.
```powershell
$signtool = Get-ChildItem "C:\Program Files (x86)\Windows Kits\10\bin\*\x64\signtool.exe" |
    Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName

& $signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 `
    /sha1 YOUR_CERT_THUMBPRINT `
    /d "MyApp" /du "https://example.com" `
    ".\publish\MyApp.exe"
if ($LASTEXITCODE -ne 0) { throw "signtool failed with $LASTEXITCODE" }

& $signtool verify /pa /v ".\publish\MyApp.exe"
```

---

## 6. SmartScreen, Smart App Control and Defender

See [[Code Signing and SmartScreen]] and [[Antivirus False Positives]].

| Message / symptom | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"Windows protected your PC. Microsoft Defender SmartScreen prevented an unrecognized app from starting. Running this app might put your PC at risk." (Publisher: Unknown publisher)** | File has no reputation; unsigned shows "Unknown publisher". | 1. Unsigned. 2. Signed but new cert/new file with few downloads. 3. Downloaded (Mark of the Web) from a new domain. | Sign every release with the same certificate; reputation grows with clean downloads. EV certificates no longer skip this (Microsoft changed it in 2024, from memory). Microsoft Store/MSIX via Store avoids it. | Sign from the first public build; don't rotate certs needlessly. Tell users "More info → Run anyway" in the meantime. |
| **"Smart App Control blocked an app that may be unsafe"** | Smart App Control (Windows 11 clean installs) blocks unsigned/unknown apps with no override per app. | Unsigned binary or DLL; script files. | Sign all binaries *including DLLs* with a trusted cert; users can't whitelist one app, only turn SAC off. | Sign everything you ship. |
| **Defender: "Threat found: Trojan:Win32/Wacatac.B!ml"** / "Trojan:Win32/Bearfoos.A!ml" / "Program:Win32/Wacapew.C!ml" / "Trojan:Script/Wacatac.H!ml" | Machine-learning heuristic flag (`!ml`), usually a false positive for new indie binaries. | 1. Unsigned new exe. 2. Packed/compressed (UPX, single-file compression, self-extracting). 3. Behaviours like keyboard hooks, process injection, writing to Run keys, downloading and running files (updaters). 4. PyInstaller/AutoHotkey-style bootloaders. | Submit at https://www.microsoft.com/en-us/wdsi/filesubmission as "incorrectly detected" (software developer option); sign; remove packers; avoid unnecessary suspicious APIs. Update definitions after the verdict: `Update-MpSignature`. | Sign, don't pack, keep behaviour transparent. Check VirusTotal before release (it shares files with vendors; don't upload private builds you can't share). |
| **Build fails: "Operation did not complete successfully because the file contains a virus or potentially unwanted software." (0x800700E1)** | Defender quarantined your build output while compiling. | Same as above on your own machine. | Restore from Protection history; submit FP; add a folder exclusion for your own repo/build folder only (dev machine only). | Don't exclude whole drives. |
| **Downloaded zip: app runs but DLLs fail / "This file came from another computer and might be blocked"** | Mark of the Web propagated to extracted files. | Zip downloaded from the browser. | Users: Properties → Unblock, or `Unblock-File`. Better: ship a signed installer or MSIX. | Signed installer. |
| **Chrome/Edge: "X isn't commonly downloaded. Make sure you trust X before you open it."** | Browser download reputation. | New file/domain. | Sign; host on your own stable domain or GitHub Releases; reputation builds. | Same file names/URLs pattern each release. |
| **Third-party AV (Avast, AVG, Bitdefender…) flags** | Vendor heuristic. | Same as Defender. | Submit to each vendor's FP portal; links in [[Antivirus False Positives]]. | Same. |
| **Anti-cheat kicks users running your tool** | Not a Windows error: anti-cheat flags overlays/hooks. | Injection, input simulation, reading game memory. | Use no-injection designs. See [[Anti-Cheat Compatibility Checklist]]. | Same. |

---

## 7. MSIX and App Installer error codes

Codes and names from Microsoft's troubleshooting page (fetched 2026-11-28). **Always** check Event Viewer → Applications and Services Logs → Microsoft → Windows → **AppXDeployment-Server** → Microsoft-Windows-AppXDeploymentServer/Operational, or run `Get-AppxLog | Out-GridView` (PowerShell) right after the failure. For 0x80073CF0 also check **AppxPackagingOM**.

| Code | Name | Means / usual causes | Fix | Prevent |
|---|---|---|---|---|
| **0x80073CF3** | ERROR_INSTALL_RESOLVE_DEPENDENCY_FAILED | Failed update, dependency or conflict validation: 1. a dependency (Windows App Runtime, VCLibs, .NET runtime framework package) isn't installed or can't be found; 2. conflicts with an installed package; 3. wrong processor architecture. | Read the event log line naming the missing dependency; install it (or ship an `.appinstaller`/bundle that lists dependencies); install the right arch package. | Self-contained Windows App SDK, or include dependencies in the App Installer file. |
| **0x80073CFB** | ERROR_PACKAGE_ALREADY_EXISTS | Same version already installed but not bitwise identical (rebuilt or re-signed). | Bump the version (4-part, e.g. `1.4.2.0`), rebuild, re-sign; or remove the old package for every user first. | Auto-increment the build number in CI. |
| **0x80073CF0** | ERROR_INSTALL_OPEN_PACKAGE_FAILED | Package couldn't be opened: unsigned, publisher name doesn't match the cert subject, or path wrong (missing `file://`, moved). | Sign it; match the manifest Publisher to the cert subject; check the path. | Generate Publisher from the cert. |
| **0x800B0100** | TRUST_E_NOSIGNATURE | No signature or invalid signature. | Sign the package. | Sign in the pipeline. |
| **0x800B0109** | CERT_E_UNTRUSTEDROOT | Chain ends in an untrusted root (self-signed test cert). | Dev: install the cert into **Local Machine → Trusted People** (not Personal). Users: use a publicly trusted cert or the Store. | Self-signed only for your own machines. |
| **0x800B010A** | CERT_E_CHAINING | Chain couldn't be built to a trusted root. | Install intermediate certs; use a publicly trusted cert. | Same. |
| **0x8007000B** | ERROR_BAD_FORMAT | Package malformed, or cert subject ≠ manifest publisher. | Rebuild and re-sign with matching publisher. | Same. |
| **0x80073CFF** | ERROR_INSTALL_POLICY_FAILURE | Needs a developer licence or sideloading-enabled system: package not signed with a trusted cert, or sideloading policy off. | Sign with a trusted cert; on locked-down machines enable sideloading/Developer Mode (user's choice). | Store or trusted cert. |
| **0x80073D02** | ERROR_PACKAGES_IN_USE | Resources the package modifies are in use (the app is running). | Close the app (tray apps too) and retry; for updates, have the app exit cleanly. | Updater closes the app first. |
| **0x80073D06** | ERROR_INSTALL_PACKAGE_DOWNGRADE | A higher version is already installed. | Uninstall the newer one, or raise your version above it. | Never reuse or lower versions. |
| **0x80073D10** | ERROR_INSTALL_WRONG_PROCESSOR_ARCHITECTURE | Package targets the wrong architecture. | Ship x64 and ARM64 (or a bundle). | Bundle per arch. See [[Windows on ARM64 for Desktop Apps]]. |
| **0x80073CF6** | ERROR_INSTALL_REGISTRATION_FAILURE | Package couldn't be registered: manifest extension error, invalid characters, etc. | Read the AppXDeployment-Server event for the exact extension/element. | Validate manifests in CI. |
| **0x80073CF9** | ERROR_INSTALL_FAILED | Generic install failure. | Event log has the real reason. | Same. |
| **0x80073D05** | ERROR_DELETING_EXISTING_APPLICATIONDATA_STORE_FAILED | Couldn't delete existing app data: files open in app data (a log open in an editor). | Close anything using the app's data folder. | None. |
| **0x80073CFE** | ERROR_PACKAGE_REPOSITORY_CORRUPTED | Package repository is corrupted. | Machine-level repair; Microsoft suggests refreshing the PC. | Rare. |
| **0x80070057** | E_INVALIDARG | Often `DisplayName`/`Description` contain characters Windows Firewall disallows (such as a pipe), so the AppContainer profile fails. | Remove odd characters from manifest strings. | Plain text in manifest fields. |
| **0x80073D1B / 0x80073D1C** | ERROR_PACKAGES_REPUTATION_CHECK_FAILED / …TIMEDOUT | SmartScreen reputation check failed or timed out. | Sign with a reputable cert; retry online. | Same as §6. |
| **0x80073D54** | (APPMODEL_ERROR_NO_PACKAGE, "The process has no package identity.") | Not an install error: an unpackaged app called an identity-only API. | See [[Errors and Fixes - WPF and WinUI]] §6. | Same. |
| **"ms-appinstaller" links do nothing / "The ms-appinstaller protocol has been disabled"** (**unverified** exact text) | Microsoft disabled the `ms-appinstaller:` URI scheme by default in late 2023 after malware abuse. | Website "Install" button using `ms-appinstaller:?source=…`. | Link to the `.msix`/`.appinstaller` file directly (downloads then opens App Installer). | Don't depend on the protocol. |
| **App Installer: "Ask the developer for a new app package. This package isn't signed with a trusted certificate (0x800B0109)"** | Same as CERT_E_UNTRUSTEDROOT in the UI. | Self-signed. | Trusted cert. | Same. |

Not run — check before use.
```powershell
# Right after a failed MSIX install: show recent deployment events
Get-AppxLog | Select-Object -First 30 | Format-List TimeCreated, Id, Message

# Remove an old dev build that blocks a reinstall (0x80073CFB / 0x80073D06)
Get-AppxPackage -Name "*MyApp*" | Remove-AppxPackage

# Dev only: trust your self-signed test cert for MSIX (0x800B0109). Run as admin.
Import-Certificate -FilePath .\MyAppTest.cer -CertStoreLocation Cert:\LocalMachine\TrustedPeople
```

---

## 8. Velopack, Inno Setup and other installers

See [[Packaging and Installers]] and [[Auto-Update Options]]. Velopack messages below are paraphrased; exact wording is **unverified** and changes between versions.

| Error / symptom | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **Velopack: hooks/updates don't work, or install/uninstall shortcuts misbehave** | `VelopackApp.Build().Run()` wasn't the first thing in `Main`. | Called after WPF `App` startup, or not at all (WPF auto-generated `Main`). | Write your own `Main` (`[STAThread] static void Main(string[] args) { VelopackApp.Build().Run(); var app = new App(); app.InitializeComponent(); app.Run(); }`) and set `App.xaml` build action to `Page`. | Template `Program.cs` for all apps. |
| **Velopack `UpdateManager` throws "not installed" / `IsInstalled == false`** | Running from `bin/Debug` or a portable copy, not an installed copy. | Testing updates from Visual Studio. | Check `mgr.IsInstalled` before calling update APIs; test with the installed build. | Guard update code. |
| **Velopack: "could not find main executable" / vpk pack fails on main exe** | `--mainExe` name wrong or missing from `--packDir`. | Exe renamed; wrong publish folder. | `vpk pack -u MyApp -v 1.2.3 -p .\publish -e MyApp.exe`. | Script it in CI. |
| **Velopack update check 404 / "releases.win.json not found"** | Update feed URL doesn't have the release files. | Uploaded only the Setup.exe, not the `.nupkg` + `releases.<channel>.json`; wrong channel; GitHub source with draft/prerelease. | Upload all `vpk` output files (or use `vpk upload github`); match channel names. | Automate upload. |
| **Velopack: version rejected** | Versions must be SemVer2 and increase. | `1.2` or reused version. | `1.2.3`, increment each release. | Version from git tag. See [[Versioning, Changelogs and Release Notes]]. |
| **Installer/updater flagged by AV** | Updaters download and run executables, which looks like a dropper. | Unsigned Setup.exe/Update.exe. | Sign the app *and* the installer/update stub (vpk has signing options: `--signParams` or Azure signing; **unverified** flag names). | Sign everything. |
| **Inno Setup: "DeleteFile failed; code 5. Access is denied." / "RestartReplace failed" / files in use during upgrade** | The app (or tray process) is still running. | No close-app logic. | `CloseApplications=yes`, `AppMutex=MyAppMutex` in `[Setup]` (match the mutex your app creates), or kill the process in `[Code]`. | Single-instance mutex in the app. |
| **Inno Setup: "The setup files are corrupted. Please obtain a new copy of the program."** | Download truncated or file modified after build. | Partial download; signing *after* building changes the file in a way Inno detects (**unverified** for signed setups). | Re-download; sign via Inno's `SignTool=` directive so it signs during compile. | Publish checksums (SHA256) with releases. |
| **Inno Setup compile: "Unknown identifier" / "Required function or procedure 'X' not found"** | Pascal script error in `[Code]`. | Typo; function from a newer Inno version. | Fix the script; check the Inno version. | Keep `[Code]` minimal. |
| **WiX: "ICE…" validation errors / "error WIX0094: The identifier 'X' could not be found"** | MSI validation or reference error. | Missing component reference; duplicate GUIDs. | Read the ICE number in WiX docs; use auto-GUIDs. | Prefer simpler installers unless you need MSI. |
| **"This app can't run on your PC. To find a version for your PC, check with the software publisher."** | Architecture or OS mismatch. | ARM64 binary on x64; 64-bit on 32-bit Windows; broken/truncated exe. | Ship the right build per arch; check file integrity. | Per-arch downloads. |
| **Installer needs admin unexpectedly (UAC prompt)** | Per-machine install or writing to Program Files/HKLM. | Default installer settings. | Per-user install to `%LocalAppData%\Programs\MyApp` (`PrivilegesRequired=lowest` in Inno; Velopack is per-user by default). | Per-user by default for utilities. |

---

## 9. winget-pkgs validation

Submitting to the `microsoft/winget-pkgs` repo: a bot validates your manifest and installer. Failures show as PR labels and bot comments. Label names below are from memory (**unverified** current set); the bot comment links to logs.

| Label / message | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **Manifest-Validation-Error** / `winget validate` errors ("Field 'X' is required", schema errors) | YAML doesn't match the manifest schema. | Missing `PackageIdentifier`, `PackageVersion`, wrong `ManifestVersion`, bad indentation. | Run `winget validate --manifest .\manifests\…` locally; generate with `wingetcreate new` / `update`. | Use wingetcreate in CI. |
| **Error-Hash-Mismatch** / client error "Installer hash does not match; this cannot be overridden when running as admin" | The SHA256 in the manifest doesn't match the downloaded file. | 1. You re-uploaded a different file to the same URL. 2. Hash computed on a different build. 3. URL redirects to "latest". | `winget hash <file>` (or `Get-FileHash`); use versioned, immutable URLs. | Never replace release assets; one URL per version. |
| **URL-Validation-Error / Validation-Domain** | Installer URL unreachable, not HTTPS, or on a disallowed/redirecting domain. | Expiring signed URLs; private repo; URL shorteners. | Use a stable public HTTPS URL (GitHub Releases is fine). | Same. |
| **Validation-Installation-Error** | The installer failed in the validation VM. | 1. Silent switches wrong for the `InstallerType`. 2. Needs a prerequisite (runtime) not declared. 3. Needs admin but `Scope`/elevation not declared. | Set correct `InstallerType` (`inno`, `nullsoft`, `wix`, `burn`, `msix`, `exe`, `portable`, `zip`); for `exe` add `InstallerSwitches: Silent:` and `SilentWithProgress:`; declare `Dependencies`. | Test `winget install --manifest <folder>` in Windows Sandbox. |
| **Validation-Unattended-Failed** | Installer showed UI or waited for input during silent install. | Silent switch ignored; EULA dialog; app auto-launches at the end. | Fix silent mode; don't auto-launch when silent. | Same. |
| **Validation-Executable-Error / Validation-Shell-Execute** | Installed app failed to run or a shell-execute check failed. | Crashes on first run without network, missing runtime. | Make first run robust; declare dependencies. | Same. |
| **Validation-Defender-Error / Binary-Validation-Error** | Defender or other scanners flagged the installer. | Same causes as §6. | Submit FP to Microsoft; sign; resubmit after the verdict. | Sign before submitting. |
| **Needs-Author-Feedback** | A moderator needs a change or answer. | Missing info, licence, publisher mismatch. | Reply in the PR. | Complete metadata (Publisher, License, ShortDescription). |
| **"A manifest for this version already exists"** / duplicate PR closed | Someone (or you) already submitted it. | Automation and manual PR both. | Close the duplicate. | One submission path. |

Not run — check before use.
```powershell
# Update an existing winget package after a release (wingetcreate needs a GitHub token; use a secret, never paste it in scripts)
winget install Microsoft.WingetCreate
wingetcreate update YourName.MyApp `
  --version 1.4.2 `
  --urls "https://github.com/you/myapp/releases/download/v1.4.2/MyApp-win-x64-Setup.exe|x64" `
         "https://github.com/you/myapp/releases/download/v1.4.2/MyApp-win-arm64-Setup.exe|arm64" `
  --submit --token $env:WINGET_CREATE_GITHUB_TOKEN
```

## 10. More errors (added 2026-11-28)

Same format as above. Written from knowledge on 2026-11-28, not reproduced; match by the distinctive words.

### Git

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"error: src refspec main does not match any" / "error: failed to push some refs to …"** | The branch you're pushing doesn't exist locally. | 1. No commits yet in a new repo. 2. Local branch is `master`, you pushed `main`. | Make the first commit; or `git branch -M main` then `git push -u origin main`. | `git config --global init.defaultBranch main`. |
| **"fatal: The current branch feature-x has no upstream branch."** | Git doesn't know which remote branch to push to. | 1. First push of a new branch. | `git push -u origin feature-x` (once). | `git config --global push.autoSetupRemote true` (Git 2.37+). |
| **"warning: adding embedded git repository: tools/sdk"** | You added a folder that has its own `.git`. | 1. Cloned a dependency inside your repo. 2. Copied a project with its `.git`. | If it should be a submodule: `git rm --cached tools/sdk` then `git submodule add URL tools/sdk`. Otherwise delete the inner `.git` (or ignore the folder). | Keep third-party repos outside your repo or as packages. |
| **"error: The following untracked working tree files would be overwritten by checkout:"** | Switching branches would clobber files Git doesn't track. | 1. Build output or a generated file that's tracked on the other branch. | Move or delete the listed files (or `git stash -u`), then switch. | Ignore generated files on every branch. |
| **"fatal: unable to access 'https://github.com/…': SSL certificate problem: unable to get local issuer certificate"** | Git can't verify GitHub's TLS chain. | 1. Corporate proxy/antivirus doing HTTPS inspection. 2. Old Git for Windows CA bundle. | `git config --global http.sslBackend schannel` on Windows (uses the Windows certificate store), or add the corporate root to Git's CA bundle. Never `http.sslVerify false`. | Use Git for Windows with the schannel backend on managed PCs. |
| **"remote: error: GH007: Your push would publish a private email address."** | Commit author email is set to private on GitHub. | 1. Real email in `user.email` with "Block command line pushes that expose my email" on. | `git config --global user.email ID+USERNAME@users.noreply.github.com`, then `git commit --amend --reset-author` (or rebase to fix several). | Set the noreply address before the first commit. |
| **"remote: error: GH006: Protected branch update failed for refs/heads/main."** | Classic branch protection blocked a direct push. | 1. Pushing to `main` when PRs are required. 2. Missing required status checks. | Push to a branch and open a PR. | Same as GH013 for rulesets; see [[Git Conventions and Templates]]. |
| **"remote: fatal: pack exceeds maximum allowed size (2.00 GiB)"** | A single push is larger than GitHub accepts. | 1. Huge first push of a game project with assets. 2. Build output in history. | Push in chunks (`git push origin <older-commit>:main`, then later commits); move big binaries to LFS. | LFS for assets from day one; `.gitignore` builds. |

### GitHub Actions

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"fatal: could not read Username for 'https://github.com': terminal prompts disabled"** | Git in CI needs credentials it doesn't have. | 1. Private submodule. 2. Cloning a second private repo. | `actions/checkout` with `submodules: recursive` and `token: ${{ secrets.SUBMODULE_PAT }}` (fine-grained, read-only), or a deploy key via `ssh-key`. | Avoid private submodules; publish shared code as a package. |
| **"The `set-output` command is deprecated and will be disabled soon."** (also `save-state`) | Old workflow syntax for step outputs. | 1. Copied pre-2022 workflow. 2. Old third-party action. | `echo "version=$v" >> "$GITHUB_OUTPUT"` (bash) or `"version=$v" >> $env:GITHUB_OUTPUT` (pwsh); update the action. | Pin current major versions of actions. |
| **"Invalid workflow file: .github/workflows/release.yml#L12 — You have an error in your yaml syntax"** | YAML or schema error; the workflow never starts. | 1. Tabs instead of spaces. 2. Unquoted `:` or `${{ }}` at the start of a value. 3. Wrong key (`run-on`). | Fix the line shown; quote expressions that start a value. | Lint with `actionlint` locally or in a pre-commit hook. |
| PR shows **"Expected — Waiting for status to be reported"** forever | A required status check never ran. | 1. The workflow has `paths:` filters and the PR didn't touch those paths. 2. Job renamed, ruleset still requires the old name. | Make the required job always run (move path logic into a step that exits early), or update the ruleset's check name. | Don't put `paths:` filters on workflows whose jobs are required checks. |
| **"Warning: No files were found with the provided path: dist/. No artifacts will be uploaded."** | `upload-artifact` found nothing. | 1. Build wrote somewhere else (`bin/Release/net10.0/win-x64/publish`). 2. Wrong `working-directory` assumption (paths are relative to the workspace). | Print the tree (`Get-ChildItem -Recurse` / `ls -R`) and fix the path; add `if-no-files-found: error`. | Always set `if-no-files-found: error` for release artefacts. |
| **"The term 'signtool' is not recognized as the name of a cmdlet, function, script file, or operable program."** (any tool, pwsh) | The executable isn't on `PATH` in that shell. | 1. Tool in the Windows SDK folder, not on PATH. 2. Installed in an earlier step but PATH not refreshed. | Use the full path or add it: `"$sdkBin" >> $env:GITHUB_PATH` so later steps see it. | Resolve tool paths in one setup step. |
| Workflow that should run **on `release` or `push` from another workflow never starts** | Events created with the default `GITHUB_TOKEN` don't trigger new workflow runs (to prevent loops). | 1. Workflow A creates a tag/release with `GITHUB_TOKEN`; workflow B listens for it. | Use a GitHub App token or fine-grained PAT for the step that creates the event, or chain with `workflow_call`/`workflow_run`. | Prefer one release workflow with reusable jobs. |

### Signing, MSIX and winget

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"SignTool Error: The specified PFX password is not correct."** | The `.pfx` couldn't be opened. | 1. Secret not passed (empty variable). 2. Wrong password. 3. PFX exported without the private key. | Check the secret is mapped into `env:` for that step; re-export the PFX with the private key. | Prefer cloud signing (Artifact Signing, HSM-backed certs); a PFX in CI secrets is the weakest option. |
| **"MakeAppx : error: 0x80080204 - The specified package format is not valid: The package manifest is not valid."** | `AppxManifest.xml` fails schema validation. | 1. Version not four-part (`1.4.2` instead of `1.4.2.0`). 2. Invalid `Publisher` string (must match the cert subject exactly). 3. Missing required asset. | Read the line number MakeAppx prints; fix the manifest. | Generate the manifest from the project (WAP/single-project MSIX) instead of by hand. |
| **"error APPX1101: Payload contains two or more files with the same destination path 'x.dll'."** | Two project outputs copy different files to the same place in the package. | 1. Two packages bring the same native DLL. 2. Content file and reference both included. | Exclude one (`<Content Remove>` / `ExcludeAssets`), or make the versions match. | Watch for duplicate native dependencies when adding packages. |
| winget client: **"No applicable installer found; see logs for more details."** | No installer in the manifest matches the user's architecture, scope or installer type. | 1. Only `x64` listed, user on ARM64 without emulation fallback configured. 2. `Scope: user` requested but only machine installer listed. | Add the missing architecture/scope entries in the manifest and submit an update. | Ship x64 and ARM64 installers and list both ([[Windows on ARM64 for Desktop Apps]]). |

---

## Worked example

**Situation:** the first tagged release of an example open-source CLI tool (a .NET or Go single-exe tool distributed on GitHub Releases and winget) fails in several places. Fix them in order.

1. **Push the tag:** `git push origin v1.0.0` works, but the release workflow (triggered `on: release`) never runs. Cause: an earlier "create release" workflow made the release with `GITHUB_TOKEN`, which doesn't trigger other workflows. Fix: one workflow `on: push: tags: ["v*"]` that builds, signs and creates the release itself.
2. **Build job:** `Warning: No files were found with the provided path: dist/`. The publish output is under `src/Tool/bin/Release/net10.0/win-x64/publish/`. Fix the path and add `if-no-files-found: error`.
3. **Sign step:** `The term 'signtool' is not recognized…`. Resolve the Windows SDK path once and append it to `$GITHUB_PATH`:
   Not run — check before use.
   ```powershell
   $sdkBin = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\signtool.exe" |
     Sort-Object FullName -Descending | Select-Object -First 1 | Split-Path
   "$sdkBin" >> $env:GITHUB_PATH
   ```
4. **Then:** `SignTool Error: The specified PFX password is not correct.` The password secret was set at org level but not exposed to this repo. Add it to the repo (or, better, move to cloud signing per [[Code Signing and SmartScreen]]).
5. **Release published.** A winget update via `wingetcreate update … --submit` fails validation later with `Validation-Installation-Error`. Cause: the installer needed a silent switch. Add `InstallerSwitches` (`Silent: /S` for NSIS, `/VERYSILENT` for Inno) — see §9.
6. **A user on ARM64** reports `No applicable installer found`. Add an `arm64` build and installer entry; resubmit.
7. **Record** every new message here with [[#How to add a new error]], and add `actionlint` to the repo's pre-commit hook.

## What great looks like
Added 2026-12-01.

- [ ] The failing step's full log was read and the first real error (not the last line) matched to an entry here.
- [ ] Fixes keep security intact: no `--no-verify`, no disabled signing, no `permissions: write-all` to make CI green.
- [ ] Every workflow pins actions to a major (`actions/checkout@v7`) or a SHA, sets minimal `permissions`, and caches dependencies.
- [ ] Packaging fixes are verified on a clean VM or Windows Sandbox: install, run, update, uninstall.
- [ ] Signing fixes checked with `signtool verify /pa /v` and a SmartScreen download test.
- [ ] winget manifests validated with `winget validate` before submitting.
- [ ] A new error found in CI gets an entry here with the exact message and the fix.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `git push --force` to shared branches to "fix" history | Destroys others' work | `--force-with-lease` on your own branch only |
| Committing secrets then "removing" them in a new commit | Still in history | Rotate the secret; then rewrite history if needed |
| Giving the workflow broad `permissions` | Supply-chain blast radius | Least privilege per job |
| Using outdated action majors from old examples | Node runtime deprecation failures | Current majors (the kit uses `actions/checkout@v7`) |
| `continue-on-error: true` on failing tests | Broken builds ship | Fix or quarantine with an issue |
| Packaging fixes tested only on the dev machine | Missing runtimes on user PCs | Clean VM / Sandbox test |
| Line-ending churn fixed by reformatting everything | Huge diffs | `.gitattributes` (see [[Git Conventions and Templates]]) then renormalise once |

## Pitfalls
- **`git push --force` on `main`.** It can delete commits from other machines or bots. Use `--force-with-lease`, and only on your own branches.
- **Fixing secrets by deleting the file in a new commit.** The secret stays in history and is already exposed. Rotate it, then rewrite history.
- **Committing build output and assets without LFS.** You hit the 100 MB limit, and history rewrites get painful later.
- **No `.gitattributes`.** Windows + Luau/TypeScript tooling leads to endless CRLF/LF diffs.
- **Trusting "exit code 0" from PowerShell steps.** Native command failures don't stop pwsh scripts unless you set the preferences or check `$LASTEXITCODE`.
- **Re-uploading a release asset to the same URL.** Breaks winget hashes, Velopack deltas and user trust. Always cut a new version.
- **Self-signed certs for public MSIX.** Users get 0x800B0109 and can't install without admin steps you shouldn't ask for.
- **Blanket Defender exclusions.** Exclude only your own build folder on your dev machine. Never tell users to disable AV; fix and submit the false positive.
- **Signing only the main exe.** Smart App Control and AVs look at DLLs and installers too.
- **Path filters on required checks.** PRs wait forever for a check that never runs.
- **Chaining workflows through `GITHUB_TOKEN` events.** They don't trigger; use one workflow or an App token.

## How to add a new error

Add an entry only **after the fix worked** (the push succeeded, the workflow went green, the package installed). Use the matching section's row format:

```text
| **"exact message as printed, with names, paths and IDs replaced"** | What it means. | 1. Most common cause. 2. Next. | The exact fix (command, YAML, setting). | How to stop it recurring. |
```

- **Where:** git push/merge → §1, line endings/LFS → §2, auth → §3, Actions → §4, signtool → §5, SmartScreen/AV → §6, MSIX codes → §7, installers → §8, winget → §9, anything else → §10.
- Search for the code first (`0x8007…`, `GH0…`) and extend an existing row instead of duplicating.
- Never paste real tokens, certificate thumbprints or private repo names; use placeholders.
- Unconfirmed fixes go under [[#Unverified / changes fast]]. Bump the count in `summary` and in [[AI Build Kit MOC]].

## FAQ

**Merge or rebase?** For your own feature branch, `git pull --rebase` keeps history clean. For shared branches, merge. Never rebase commits someone else already pulled.

**How do I undo the last commit?** Not pushed: `git reset --soft HEAD~1` keeps the changes staged. Pushed: `git revert <sha>` makes a new commit that undoes it.

**I committed a secret — what now?** Rotate it first (it's already exposed), then remove it from history with `git filter-repo` and force-push; GitHub push protection blocks most new ones. See [[Dependency and Supply-Chain Hygiene]].

**Why does CI pass on Linux but fail on `windows-latest`?** Different default shell (pwsh), path separators, case-insensitive files, CRLF, and tools on PATH. Set `shell:` explicitly and use `${{ github.workspace }}` paths.

**Do I need a paid certificate to ship on Windows?** Not to ship, but unsigned apps get SmartScreen warnings and more AV false positives. Cloud signing services are the cheapest trusted option; see [[Code Signing and SmartScreen]].

**MSIX or a classic installer?** MSIX for clean install/uninstall and Store distribution; a classic installer (Inno, Velopack) when you need drivers, services, shell extensions or very simple side-loading. See [[Packaging and Installers]].

**How long does a winget submission take?** Automated validation usually runs within an hour; human review can take days. Keep the installer URL stable and never replace a released file (hash mismatch).

**How do I debug a failing Actions job locally?** Re-run with debug logging (`ACTIONS_STEP_DEBUG` secret = `true`), or run the same commands in a clean Windows VM. `act` runs Linux jobs locally but can't emulate Windows runners.

## Unverified / changes fast
- GitHub Actions deprecation dates (Node 20 actions, cache/artifact versions) and runner image contents change often (**unverified** for 2026).
- EV no longer gives instant SmartScreen reputation (confirmed in [[Code Signing and SmartScreen]], checked 2026-11-27). Smart App Control rules are from memory (**unverified**).
- Azure Artifact Signing / Trusted Signing name, role names and which countries individual developers can sign up from are **unverified** for 2026.
- winget-pkgs label names are from memory (**unverified**).
- Velopack CLI flags and messages are **unverified**; check `vpk --help` for your version.
- The `ms-appinstaller` disabled message wording is **unverified**; the protocol being disabled by default is well documented by Microsoft (Dec 2023).
- MSIX codes and names in §7 were confirmed on 2026-11-28.
- §10 entries were written from knowledge on 2026-11-28 and not reproduced; exact winget client and MakeAppx wording, and the `push.autoSetupRemote` minimum Git version, are **unverified**.

## Real-world references
- [[Postmortems - Supply Chain and Update Failures]] — signing-key leaks, hijacked releases and broken updaters.
- [[Reference Repos - Windows Desktop Apps]] — open-source apps with working release workflows to copy.
- [[Platform Policies and Guidelines Directory]] — winget, Microsoft Store and signing policies.
- GitHub Actions workflow syntax — https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions
- actionlint (workflow linter) — https://github.com/rhysd/actionlint
- winget-pkgs repository and validation docs — https://github.com/microsoft/winget-pkgs
- Pro Git book (free) — https://git-scm.com/book/en/v2

## Sources
- Microsoft, "Troubleshooting packaging, deployment, and query of Windows apps": https://learn.microsoft.com/en-us/windows/win32/appxpkg/troubleshooting (fetched 2026-11-28; confirmed every MSIX code, name and cause in §7, plus Get-AppxLog and event log locations).
- SignTool reference: https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool (reference; not fetched, 2026-11).
- Microsoft Defender file submission: https://www.microsoft.com/en-us/wdsi/filesubmission (reference; not fetched, 2026-11).
- GitHub Actions `GITHUB_TOKEN` permissions: https://docs.github.com/en/actions/security-for-github-actions/security-guides/automatic-token-authentication (reference; not fetched, 2026-11).
- GitHub large files: https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github (reference; not fetched, 2026-11).
- Git docs (`gitattributes`, `pull.rebase`): https://git-scm.com/docs (reference; not fetched, 2026-11).
- winget manifest and submission docs: https://learn.microsoft.com/en-us/windows/package-manager/package/ (reference; not fetched, 2026-11).
- Velopack docs: https://docs.velopack.io/ (reference; not fetched, 2026-11).

## Related
- [[Errors and Fixes - .NET Build and Runtime]] · [[Errors and Fixes - WPF and WinUI]] · [[Errors and Fixes - TypeScript, Node and Web Builds]] · [[Errors and Fixes - Roblox and Luau]]
- [[Git and GitHub Workflow for a Solo Dev]] · [[Desktop Testing Crash Reporting and CI]]
- [[Code Signing and SmartScreen]] · [[Antivirus False Positives]] · [[Secure Auto-Update and Supply-Chain Safety]]
- [[Packaging and Installers]] · [[Auto-Update Options]] · [[Desktop App Release Checklist]] · [[From Zero to Shipped Walkthrough]]
- [[Versioning, Changelogs and Release Notes]] · [[Windows on ARM64 for Desktop Apps]] · [[Anti-Cheat Compatibility Checklist]]
