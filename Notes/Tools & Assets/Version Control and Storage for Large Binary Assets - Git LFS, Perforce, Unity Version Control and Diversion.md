---
created: 2026-12-01
updated: 2026-12-01
tags: [tools, version-control, git-lfs, perforce, unity-version-control, diversion, anchorpoint, lore, game-assets]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "Decision guide and set-up recipes for versioning big binary assets (art sources, audio, video, Unity/Unreal/Godot/Roblox projects): Git LFS on GitHub/GitLab/Azure, Perforce P4, Unity Version Control, Diversion, Anchorpoint and Epic's new Lore, with 2026 quotas and prices, file locking, merge settings per engine and scripts that stop oversized files reaching the repo."
use-when: ["setting up version control for a game or app that has large art, audio or video files", "choosing between Git LFS, Perforce, Unity Version Control, Diversion and Anchorpoint", "hitting GitHub's 100 MB limit or an LFS quota", "configuring file locking so two people don't edit the same binary file", "configuring Unity, Unreal, Godot or Roblox projects for clean merges"]
stack: [git, git-lfs, github, perforce, unity, unreal, godot, roblox, rojo, blender]
level: intermediate
verified: 2026-12-01
---

# Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion

Code merges; art does not. This note is about the files that can't be merged — `.psd`, `.blend`, `.fbx`, `.wav`, `.uasset`, `.rbxl`, trailer footage — and how to version them without blowing quotas, losing work or fighting over who edited the texture last. Day-to-day Git workflow is in [[Git and GitHub Workflow for a Solo Dev]]; ready-made `.gitattributes`/`.gitignore` files are in [[Git Conventions and Templates]]; LFS error messages and fixes are in [[Errors and Fixes - Git, CI and Windows Packaging]].

> [!summary] TL;DR
> - **Solo or small team, mostly code + some art: Git + Git LFS** on GitHub. Free/Pro accounts get **10 GiB LFS storage and 10 GiB bandwidth**; Team gets 250 GiB each; per-file LFS max **2 GB** (Free/Pro), 4 GB (Team), 5 GB (Enterprise Cloud). Regular Git files are blocked over **100 MB**. Use `lockable` attributes for binaries.
> - **Art-heavy team (Unreal, many GB of sources): Perforce P4** (formerly Helix Core) is free for **5 users / 20 workspaces**, or **Unity Version Control** (cloud, **no per-seat charges since 2026-03-01**, 25 GB storage and 100 GB egress free per organisation per month), or **Diversion** (Indie tier free for the first 5 users, 100 GB, then US$10 per extra 100 GB/month).
> - **Artists hate Git?** Put **Anchorpoint** (Git GUI with locking and selective checkout; Team €20/user/month annual, 50% off for indies under €100,000) on top of Git LFS.
> - **New in 2026: Epic's Lore** (MIT, Rust, announced June 2026, versions 0.8.x) is designed for huge binary projects. Promising, but storage formats may still change: don't make it your only copy yet.
> - **Whatever you pick:** commit **sources** (`.blend`, `.psd`, `.aseprite`, `.wav`) and generate exports in CI where possible; ignore build output; lock binaries before editing; keep an off-site backup that isn't the VCS host ([[Backups and Disaster Recovery]]).

## Use this note when
- A repo is about to receive art, audio, video, engine scenes or game builds.
- GitHub rejected a push ("exceeds GitHub's file size limit of 100.00 MB") or LFS quota warnings arrived.
- Two people overwrote each other's `.blend`, `.uasset`, prefab or Roblox place.
- You are choosing a VCS for a new game team and want prices and limits side by side.

Read something else when:
- Branch names, commit messages and PR templates → [[Git Conventions and Templates]].
- Roblox code with Rojo, Wally, CI → [[Roblox Dev Tooling]] and [[Template - Roblox Rojo Project]].
- Storing user uploads and game downloads (not source assets) → [[File Storage and CDNs]].
- Big-team collaboration on Roblox (Team Create, permissions) → [[Team Create, Collaboration and Hiring Roblox Devs]].

## Why binaries break normal Git

| Problem | What happens | Fix |
|---|---|---|
| Every version is stored forever | A 200 MB `.psd` edited 50 times = 10 GB history on every clone | Git LFS (stores pointers; downloads only the versions you check out) or a centralised VCS |
| No merge | Two edits to one `.blend` = one person's work lost | File locking (LFS locks, Perforce exclusive checkout, UVCS/Diversion locks) |
| Host limits | GitHub blocks files > 100 MB and warns > 50 MB; packs > 2 GiB per push rejected | LFS from day one; push big histories in chunks |
| Slow clones | New team members wait hours | Shallow/partial clones, LFS fetch include/exclude, selective checkout (Anchorpoint, Perforce workspaces) |
| Generated files committed | Builds, caches (`Library/`, `.godot/`, `Intermediate/`) churn | `.gitignore` per engine ([[Git Conventions and Templates]]) |

## The options (checked 2026-12-01)

| System | Model | Free tier | Paid | Locking | Best for | Watch out |
|---|---|---|---|---|---|---|
| **Git + Git LFS on GitHub** | Distributed + LFS server | Free/Pro: **10 GiB storage + 10 GiB bandwidth**; LFS file max **2 GB** | Team: 250 GiB each; overage billed per GiB downloaded and hourly for storage (rates in GitHub's calculator) | `git lfs lock` (needs `lockable` attribute) | Code-first projects with moderate art (< ~10 GB sources) | Bandwidth is consumed by **every** CI checkout and clone; forks don't get their own quota |
| **Git LFS on GitLab / Azure DevOps / Bitbucket** | Same | Varies by host (**unverified** 2026 numbers; Azure DevOps has historically not charged for LFS storage) | Varies | `git lfs lock` | Teams already on those hosts | Confirm quotas on the host's pricing page before migrating |
| **Self-hosted Git LFS** (Gitea/Forgejo, GitLab CE) | Same | Your disk | Your server costs | Gitea/Forgejo support LFS locks (**unverified** per version) | Lots of data, low budget, someone to run a server | Backups and uptime are now your job |
| **Perforce P4** (formerly Helix Core) | Centralised, file-level | **Free for up to 5 users and 20 workspaces**, cloud or on-prem | P4 Cloud reported at US$39/user/month (Perforce marketing page via search, **verify**); on-prem quotes | Exclusive checkout (`+l` filetype) | Unreal teams, TB-scale art, studios used to Perforce | Learning curve; server admin; per-user licensing past 5 |
| **Unity Version Control** (ex-Plastic SCM) | Centralised or distributed | Since **2026-03-01**: **no per-seat charge** for cloud; **25 GB storage** and **100 GB egress** free per organisation per month | Overage pricing per GB (**unverified** figures); on-prem seats priced separately (reported US$38/seat) | Yes (lock rules) | Unity teams, artists via Gluon client | Pricing changed in 2026; on-prem unaffected by the cloud changes |
| **Diversion** | Cloud-native VCS | **Indie** (game dev, eligibility required): free for first 5 users, up to 20 users, **100 GB**, then **US$10/month per 100 GB**, up to 5 repos. **Education** free up to 10 users | **Pro** US$25/user/month (≤ 50 seats), **Studio** US$35/user/month (hard locks, granular permissions), Enterprise custom | Yes (Studio: hard locks) | Small game teams wanting Perforce-like handling with a simple UI | Younger product; check export paths so you can leave |
| **Anchorpoint** | GUI + asset manager on top of Git (LFS) | **Personal** free, non-commercial, single user (Git with GitHub) | **Team** €20/user/month annual (€25 monthly); **Organization** custom; indies under €100,000 revenue/funding: 50% off | Yes (file locking on Git) | Artists who won't use Git CLI; selective checkout of big repos | Metadata lives in Anchorpoint's cloud (Germany); files stay in your Git host |
| **Lore** (Epic Games) | New VCS for code + huge binaries, Rust, **MIT** | Free, open source (`EpicGames/lore`, last commit 2026-12-01) | Managed hosting offered by third parties (e.g. Anchorpoint) | Locking for millions of files on the roadmap | Early adopters, Unreal/UEFN workflows (it began as UEFN's built-in "Unreal Revision Control") | Early (0.8.x reported June 2026); interfaces and storage formats may change |
| **SVN** | Centralised | Self-host free | Hosting varies | `svn lock` | Legacy art repos | Weak branching; few new tools |

## Decision guide

| If… | Then… |
|---|---|
| Solo dev, code + art under ~10 GB, on GitHub | Git LFS on GitHub Free/Pro; restrict CI LFS downloads (below) |
| 2–5 people, Godot or Unity, moderate art | Git LFS + locking; Anchorpoint for artists if Git is a barrier |
| 2–5 people, Unreal | Perforce P4 free tier (5 users) or Diversion Indie |
| Unity team, art-heavy, wants a Unity-native tool | Unity Version Control (cloud, no seat charges since 2026-03) |
| Over 100 GB of sources | Perforce, Diversion or UVCS; or self-hosted Gitea/Forgejo + LFS on cheap storage |
| Roblox game | Code in Git via Rojo; art **sources** (`.blend`, `.psd`, audio stems) in Git LFS; the place file is not the source of truth (see below) |
| Desktop/mobile app with design files and screenshots | Git LFS for `.fig` exports, `.psd`, store screenshots; Figma files stay in Figma |
| Open-source project | Git LFS costs land on the owner when forks/CI download; consider hosting big binaries as release assets or on a CDN instead |
| Experimenting with Lore | Run it alongside your current VCS on a copy, not as the only store |

## Rough cost comparison (2026-12-01 prices; check before buying)

Assumptions: sources grow to the size shown; each person does one fresh clone per month plus normal syncing; CI pulls only exported assets with caching.

| Team | Git LFS on GitHub | Perforce P4 | Unity Version Control (cloud) | Diversion | Anchorpoint on top of Git |
|---|---|---|---|---|---|
| Solo, 5 GB sources | Free (inside 10 GiB storage; watch bandwidth) | Free (self-host or cloud) | Free (inside 25 GB) | Free Indie (if eligible) | Personal free only if non-commercial; Team €20/month |
| 3 people, 40 GB | Over Free quota: data packs or GitHub Team (250 GiB each, per-seat price **unverified** here) | Free (≤ 5 users, ≤ 20 workspaces) + server costs | 25 GB free, then storage overage (**unverified** rate) | Free (≤ 5 users, 100 GB) | 3 × €20/month + Git host |
| 8 people, 300 GB | GitHub Team + overage, or self-hosted Gitea/Forgejo + LFS on a NAS/VPS | Paid (more than 5 users); quote or P4 Cloud | Storage overage on ~275 GB (**unverified** rate) | Indie: first 5 free, then per-user pricing (separate page) + 2 × US$10 storage blocks; or Pro US$25/user/month | 8 × €20/month + Git host |

The cheapest long-term option for big data is often **self-hosted Git LFS** on hardware you already own, *if* someone maintains and backs it up. The cheapest in time is usually a hosted VCS designed for binaries.

## Migration recipes

### Existing Git repo with big files in history → Git LFS
Not run — check before use. Rewrites history; everyone must re-clone afterwards.

```bash
git lfs install
# See which file types take the most space in history
git lfs migrate info --everything --top=20
# Move them into LFS across all branches and tags
git lfs migrate import --everything --include="*.psd,*.blend,*.fbx,*.wav,*.mp4"
git push --force --all && git push --force --tags
# Then: commit .gitattributes changes (migrate writes them), tell the team to re-clone
```

### Git repo → Perforce (Unreal team growing)
- Perforce's `git-p4` or P4's Git connector can import history; many teams start Perforce **fresh** with the current tree and archive the Git repo read-only.
- Set the typemap **before** the first submit, or every binary goes in without the `+l` lock.

### Leaving a hosted VCS
- Before committing to Diversion, UVCS or Lore, test **export**: full history to Git (or at least latest tree + tags) and confirm large files come out intact.
- Keep the last export in your backup rotation so leaving is always possible.

## What to commit, generate or ignore

| File type | Commit? | Where | Notes |
|---|---|---|---|
| Code, `.tscn`, `.tres`, Unity `.prefab`/`.unity` (Force Text), `.json`, `.yaml` | Yes | Git (normal) | Text, mergeable |
| `.blend`, `.psd`, `.kra`, `.aseprite`, `.spp`, `.fbx` sources | Yes | LFS / VCS with locking | Lock before editing |
| `.wav`/`.flac` masters, stems | Yes (or external archive) | LFS | Export `.ogg`/`.mp3` in CI or commit exports too if CI can't run the tools |
| Engine exports (`.png` atlases, `.glb`) | Depends | LFS or generated | Generate where possible; commit if the engine needs them and CI can't build them |
| Engine caches (`Library/`, `.godot/`, `Intermediate/`, `DerivedDataCache/`, `obj/`) | **No** | `.gitignore` | Regenerated |
| Game builds, installers | **No** | Release assets, Steam, store, CDN | Never in VCS |
| Trailer raw footage | Usually no | External archive (NAS, cloud bucket) | Huge, rarely revisited |
| `.rbxl` / `.rbxlx` place files | Optional snapshots | LFS | Rojo project is the source of truth for code |

## Set-up recipes

### 1. `.gitattributes` for a game repo with locking

Not run — check before use. Combine with the per-engine blocks in [[Git Conventions and Templates]].

```gitattributes
# Text normalisation
* text=auto eol=lf
*.bat text eol=crlf
*.ps1 text eol=crlf
*.sln text eol=crlf

# Art sources (LFS + lockable so `git lfs lock` is enforced read-only until locked)
*.psd     filter=lfs diff=lfs merge=lfs -text lockable
*.kra     filter=lfs diff=lfs merge=lfs -text lockable
*.blend   filter=lfs diff=lfs merge=lfs -text lockable
*.aseprite filter=lfs diff=lfs merge=lfs -text lockable
*.spp     filter=lfs diff=lfs merge=lfs -text lockable
*.fbx     filter=lfs diff=lfs merge=lfs -text lockable
*.glb     filter=lfs diff=lfs merge=lfs -text
*.png     filter=lfs diff=lfs merge=lfs -text
*.tga     filter=lfs diff=lfs merge=lfs -text
*.exr     filter=lfs diff=lfs merge=lfs -text

# Audio and video
*.wav  filter=lfs diff=lfs merge=lfs -text lockable
*.flac filter=lfs diff=lfs merge=lfs -text
*.ogg  filter=lfs diff=lfs merge=lfs -text
*.mp4  filter=lfs diff=lfs merge=lfs -text

# Engines
*.uasset filter=lfs diff=lfs merge=lfs -text lockable
*.umap   filter=lfs diff=lfs merge=lfs -text lockable
*.rbxl   filter=lfs diff=lfs merge=lfs -text lockable
*.rbxm   filter=lfs diff=lfs merge=lfs -text
*.unity  merge=unityyamlmerge eol=lf
*.prefab merge=unityyamlmerge eol=lf
*.asset  merge=unityyamlmerge eol=lf
```

Small PNG icons used by a desktop app can stay as normal Git blobs (under ~1 MB each); LFS is for large or frequently changed binaries. Decide per folder if needed (`Assets/Art/**/*.png filter=lfs ...`).

### 2. Locking workflow (Git LFS)

```bash
git lfs install                       # once per machine
git lfs lock Art/Hero/hero.blend      # before editing
git lfs locks                         # who holds what
# ...edit, commit, push...
git lfs unlock Art/Hero/hero.blend    # after pushing
git lfs unlock --force Art/x.psd      # admin only, when someone left a lock
```

With `lockable` set, Git LFS checks out those files **read-only** until you lock them, which reminds people. GitHub supports the LFS locking API (check your host).

### 3. Unity Smart Merge for scenes and prefabs

Not run — check before use. Requires **Asset Serialization = Force Text** and **Version Control mode = Visible Meta Files** in Project Settings → Editor.

```ini
# .git/config (or global ~/.gitconfig)
[merge]
    tool = unityyamlmerge
[merge "unityyamlmerge"]
    name = Unity SmartMerge
    driver = '<UNITY_EDITOR_PATH>/Data/Tools/UnityYAMLMerge.exe' merge -h -p --force %O %B %A %A
    recursive = binary
[mergetool "unityyamlmerge"]
    trustExitCode = false
    cmd = '<UNITY_EDITOR_PATH>/Data/Tools/UnityYAMLMerge.exe' merge -p "$BASE" "$REMOTE" "$LOCAL" "$MERGED"
```

Even with Smart Merge, split big scenes into prefabs or additive scenes so two people rarely touch the same file.

### 4. Block oversized non-LFS files before they're committed

Not run — check before use (Python 3.10+, pre-commit hook or CI step).

```python
#!/usr/bin/env python3
# tools/check_large_files.py — fail if a staged (or tracked) file > LIMIT isn't stored in LFS.
import subprocess, sys, os

LIMIT_MB = 10
mode = sys.argv[1] if len(sys.argv) > 1 else "staged"

def git(*args: str) -> str:
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout

files = git("diff", "--cached", "--name-only", "--diff-filter=AM").split() if mode == "staged" \
        else git("ls-files").split()
lfs = set(git("lfs", "ls-files", "--name-only").split())
# files staged as LFS pointers are tiny in the index; check the working copy size
bad = []
for f in files:
    if f in lfs or not os.path.isfile(f):
        continue
    attr = git("check-attr", "filter", "--", f)
    if "filter: lfs" in attr:
        continue
    size_mb = os.path.getsize(f) / (1024 * 1024)
    if size_mb > LIMIT_MB:
        bad.append((f, size_mb))

if bad:
    print("Large files not in LFS:")
    for f, s in bad:
        print(f"  {f}  {s:.1f} MB")
    print("Add a pattern to .gitattributes (git lfs track '*.ext') and re-add the file.")
    sys.exit(1)
print("ok: no large non-LFS files")
```

Hook it up: `.git/hooks/pre-commit` → `python tools/check_large_files.py staged`, and in CI `python tools/check_large_files.py all`.

### 5. Save LFS bandwidth in CI (GitHub Actions)

Not run — check before use.

```yaml
# .github/workflows/ci.yml (excerpt)
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          lfs: false                    # code-only jobs: no LFS download at all
      - run: dotnet test

  build-game:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          lfs: false
      - name: List LFS objects for cache key
        run: git lfs ls-files --long | cut -d ' ' -f1 | sort > .lfs-assets-id
      - name: Cache LFS objects
        uses: actions/cache@v4
        with:
          path: .git/lfs
          key: lfs-${{ hashFiles('.lfs-assets-id') }}
          restore-keys: lfs-
      - name: Pull only what the build needs
        run: git lfs pull --include="Assets/Art/Export/**,Assets/Audio/**" --exclude="Art/Source/**"
      - run: ./build.sh
```

Every uncached `git lfs pull` counts against the bandwidth quota. Code-only jobs should never download LFS objects.

### 6. Perforce P4 quick start (typeset for exclusive checkout)

Not run — check before use. `p4 typemap` makes binaries lock on checkout:

```text
# p4 typemap (edit with: p4 typemap)
TypeMap:
    binary+l //depot/....psd
    binary+l //depot/....blend
    binary+l //depot/....fbx
    binary+l //depot/....uasset
    binary+l //depot/....umap
    binary+S2w //depot/....exe
    text //depot/....cs
```

`+l` = exclusive lock, `+S2` = keep only the last two revisions of huge generated files, `w` = always writable. Unreal's editor has a built-in Perforce provider; P4V is the GUI.

## Engine-specific notes

| Engine | Text vs binary | Merge help | Locking need |
|---|---|---|---|
| **Godot 4** | `.tscn`, `.tres`, `.gd` text; imports cached in `.godot/` (ignore) | Normal Git merges on scenes are usually workable if people own separate scenes | Low (lock `.blend` and art sources) |
| **Unity 6** | Scenes/prefabs YAML with Force Text; `.meta` files must be committed | UnityYAMLMerge (Smart Merge) | Medium: scenes, prefabs, ScriptableObjects shared by many |
| **Unreal 5** | `.uasset`/`.umap` binary | None for assets (diff tool inside editor) | **High**: lock everything; One File Per Actor reduces level conflicts |
| **Roblox** | Place is binary/XML; Rojo syncs code from files | Code merges in Git via Rojo; Studio Team Create for building | Use Team Create drafts/collaborative editing for scripts not managed by Rojo; lock art sources in Git |
| **Blender** | `.blend` binary | No merge; link libraries split work across files | **High**: lock `.blend`; one asset per file and link into scenes |

## What great looks like (acceptance checklist)
- [ ] `.gitattributes` committed before the first binary; `git lfs ls-files` shows every big file.
- [ ] Pre-commit or CI check blocks large non-LFS files.
- [ ] Binaries that can't merge are `lockable` (or exclusive checkout); the team knows `lock → edit → push → unlock`.
- [ ] Engine caches and builds ignored; clone + open project works from a clean machine.
- [ ] CI doesn't download LFS for code-only jobs; LFS cache used for builds.
- [ ] Quota monitored (GitHub billing page or host equivalent) with an alert before limits.
- [ ] An off-site backup independent of the VCS host is tested (restore drill), per [[Backups and Disaster Recovery]].
- [ ] A written exit plan: how to export the full history and files if the host or price changes.

## Worked example: Godot indie team of three on GitHub
**Project:** a 2D roguelite (see [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]]): programmer, artist, sound designer.

1. **Host:** GitHub Free organisation. Expected sources: ~4 GB of `.aseprite`, `.kra`, `.wav` stems; exports ~400 MB.
2. **Day one:** `.gitattributes` above (minus Unity/Unreal rules); `git lfs install` on all machines; `.godot/` ignored.
3. **Locking:** artist locks `.kra` key art; composer locks `.wav` stems they're mixing.
4. **CI:** tests run without LFS; the export job pulls only `build/sprites/**` and `audio/export/**` via `--include`, cached.
5. **Quota math:** 4.4 GB stored (under 10 GiB). Bandwidth: 3 fresh clones (13 GB) would already exceed 10 GiB in one month, so new machines clone with `GIT_LFS_SKIP_SMUDGE=1` and pull only folders they work on; the team budgets one LFS data pack if a new member joins.
6. **Exit plan:** monthly `git clone --mirror` + `git lfs fetch --all` to a NAS.

## Second worked example: Roblox studio with Rojo, Blender sources and a contractor
**Project:** a Roblox tycoon by a group with two scripters, one modeller and a UI contractor.

1. **Code:** Rojo project in Git (normal), Wally packages, StyLua/Selene in CI ([[Roblox Dev Tooling]]).
2. **Art sources:** `.blend` and `.psd` in `art-src/` via LFS with `lockable`; exported `.fbx`/`.png` in `art-export/` (LFS, not lockable).
3. **Uploads:** Asphalt uploads `art-export/` images and audio to the group via Open Cloud; asset IDs land in a generated Luau module committed to Git.
4. **Place file:** weekly `.rbxl` snapshot committed to LFS as a backup of the built world (Team Create is the live source for map building, Rojo for code).
5. **Contractor:** given access to `ui-src/` only via a separate repo (Git submodule) so the main repo's LFS bandwidth isn't consumed by their clones; their deliverables arrive as PRs.
6. **Licence hygiene:** `CREDITS.md` and the asset-ID audit from [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] run in CI.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Adding `git lfs track` *after* committing large files and assuming history is fixed | Old commits still contain the blobs; use `git lfs migrate import --include="*.ext" --everything` (rewrites history; coordinate with the team) |
| Forgetting `git lfs install` on CI or a new machine | Files arrive as pointer text; enable LFS in checkout or run `git lfs pull` |
| Putting game builds or Unity `Library/` in LFS | Ignore them; they are regenerated |
| Assuming GitHub LFS is unlimited | 10 GiB storage and bandwidth on Free/Pro; plan for overage |
| Recommending Perforce for a solo Godot dev | Overkill; Git LFS is simpler |
| Using locks without `lockable` | Nobody notices files are locked; mark patterns `lockable` |
| Committing Unity projects in binary serialization | Force Text + Visible Meta Files |
| Treating Lore as production-ready because Epic made it | Early versions; formats may change |

## FAQ
**Does LFS bandwidth count when GitHub Actions checks out my repo?** Yes, LFS downloads count. Use `lfs: false` and cache LFS objects.

**Can I move an existing repo's big files into LFS?** Yes: `git lfs migrate import --include="*.psd,*.blend" --everything`, then force-push all branches. Everyone must re-clone.

**Is Perforce really free?** P4 is free for up to 5 users and 20 workspaces (Perforce's pages, 2026-12-01), on your own server or their cloud offering.

**What happened to Unity Version Control pricing?** From 2026-03-01 Unity removed per-seat charges for cloud-hosted UVCS and raised free storage to 25 GB per organisation per month, with 100 GB egress free. On-prem pricing did not change.

**Should artists learn Git?** They need four actions (pull, lock, commit, push). A GUI such as Anchorpoint, GitHub Desktop or the UVCS Gluon client makes that easy.

**Where should trailer footage and huge raw captures go?** An archive bucket or NAS with its own backup, referenced by path in the repo, not in LFS.

## Pitfalls
- **Locks left behind** by someone on holiday block the team. Admins can force-unlock; agree a rule (locks older than 48 h get pinged).
- **LFS pointers in releases**: GitHub's auto-generated source archives contain pointer files, not LFS content.
- **Renaming many LFS files** creates new objects only if content changes; renames are cheap, but moving folders in engines can re-save files and duplicate them.
- **Case-only renames on Windows/macOS** confuse Git; rename in two steps.
- **Line ending conversion on binaries** corrupts them; `-text` in `.gitattributes` prevents it.
- **Forks** of a public LFS repo use the upstream owner's bandwidth (GitHub behaviour; **verify** current policy).

## Unverified / changes fast
- GitHub LFS overage per-GiB rates: not on the fetched page; use GitHub's pricing calculator.
- P4 Cloud US$39/user/month: from a Perforce marketing page summary via search, not the pricing page.
- Unity Version Control overage and on-prem seat price: not confirmed on an official pricing page.
- GitLab, Azure DevOps, Bitbucket LFS quotas: **unverified** for 2026-12.
- Lore version and roadmap: from June 2026 news coverage (Phoronix, The Register, It's FOSS); check the repo's releases.
- Gitea/Forgejo LFS locking support per version: **unverified**.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — open games with LFS-managed assets.
- [[Reference Repos - Roblox and Luau]] — Rojo projects showing code-in-Git layouts.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — GitLab 2017 data loss: why backups must be tested.
- Git LFS project (MIT, active 2026-12-01): https://github.com/git-lfs/git-lfs
- Lore (MIT, active 2026-12-01): https://github.com/EpicGames/lore

## Sources
- GitHub Docs, Git LFS billing (10 GiB storage/bandwidth Free/Pro, 250 GiB Team): https://docs.github.com/en/billing/concepts/product-billing/git-lfs — fetched 2026-12-01.
- GitHub Docs, About Git Large File Storage (2/2/4/5 GB per-file limits): https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage — fetched 2026-12-01.
- Perforce free version page (5 users, 20 workspaces, cloud or on-prem): https://www.perforce.com/products/helix-core/free-version-control — fetched 2026-12-01; rename to P4: https://www.perforce.com/blog/vcs/introducing-the-p4-platform (via search).
- Unity DevOps 2026 changes (no seat charges, 25 GB storage, 100 GB egress, from 2026-03-01): https://discussions.unity.com/t/unity-devops-updates-in-2026/1711090 — fetched 2026-12-01; https://unity.com/products/pricing-updates (via search).
- Diversion pricing: https://www.diversion.dev/pricing — fetched 2026-12-01.
- Anchorpoint pricing and hosting model: https://www.anchorpoint.app/pricing — fetched 2026-12-01.
- Lore announcement coverage (June 2026, MIT, Rust, 0.8.3, UEFN origin): https://phoronix.com/news/epic-games-lore-vcs , https://itsfoss.com/news/lore-launched/ , https://dev.epicgames.com/documentation/unreal-engine/lore-version-control-in-unreal-engine — via search 2026-12-01; `EpicGames/lore` LICENSE (MIT) fetched 2026-12-01.
- Git LFS MIT licence: https://github.com/git-lfs/git-lfs LICENSE.md — 2026-12-01.
- UnityYAMLMerge config, Perforce typemap modifiers: documentation known up to 2026, not re-fetched.

## Related
- [[Git and GitHub Workflow for a Solo Dev]] · [[Git Conventions and Templates]] · [[Errors and Fixes - Git, CI and Windows Packaging]]
- [[Backups and Disaster Recovery]] · [[File Storage and CDNs]] · [[Team Create, Collaboration and Hiring Roblox Devs]]
- [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] · [[Roblox Dev Tooling]] · [[Template - Godot 4 Project]] · [[Template - Unity 6 Project]]
- [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]] · [[Character Animation and Motion Capture Sources - Mixamo, Cascadeur, Rokoko and AI Mocap]] · [[Tools & Assets MOC]]
