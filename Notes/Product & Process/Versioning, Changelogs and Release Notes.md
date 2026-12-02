---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, process, releases]
source: claude-chat
cssclasses: [sec-product]
type: reference
summary: "SemVer 2.0.0 rules for apps and games, CalVer and store build numbers, Keep a Changelog format (now at 2.0.0, published 2026-06-07), Conventional Commits, release-note templates for store, Discord and in-app, GitHub release.yml automation and a per-release routine."
use-when: ["choosing a version number for a release", "starting or fixing a CHANGELOG.md", "writing release notes users will read", "automating release notes from GitHub PRs", "announcing a breaking change or yanking a bad release"]
level: beginner
---

# Versioning, Changelogs and Release Notes

> [!summary] TL;DR
> - **SemVer 2.0.0**: MAJOR breaks, MINOR adds, PATCH fixes. Stay in `0.y.z` until you promise stability; `1.0.0` is your first "people depend on this" release.
> - Keep a separate, always-increasing **build number** for stores and installers.
> - **Keep a Changelog**: human-curated, newest first, dated `YYYY-MM-DD`, an `Unreleased` section, six change types (Added, Changed, Deprecated, Removed, Fixed, Security). Version **2.0.0** (2026-06-07) kept those and added guidance (breaking-change markers, CVE ids in Security, changelog vs release notes, LLM use).
> - **Release notes** are the short benefit-first highlight reel; the **changelog** is the full record.
> - GitHub's `.github/release.yml` drafts categorised notes from PR labels — rewrite the headline in user language.

## Use this note when
- You're about to tag a release and need the number.
- You want a CHANGELOG.md format that stays useful.
- You need release notes for a store page, Discord, email or a "What's new" dialog.

Read something else if: you're changing price or behaviour after launch → [[Post-Launch Updates and Pricing Changes]]; you need the pre-release checklist → [[Finishing, Shipping and Killing Projects]] and [[Desktop App Release Checklist]]; you're planning which version gets what → [[Roadmaps and Release Planning]]; you're shipping updates to users' machines → [[Auto-Update Options]].

## 1. Semantic Versioning (SemVer 2.0.0)

Format: **MAJOR.MINOR.PATCH** (e.g. `2.4.1`).

| Bump | When | Example |
|---|---|---|
| **MAJOR** | Incompatible change to the public API (or, for apps, a breaking change for users: save format, removed feature) | `1.9.3 → 2.0.0` |
| **MINOR** | New functionality, backwards compatible | `1.9.3 → 1.10.0` |
| **PATCH** | Backwards-compatible bug fixes | `1.9.3 → 1.9.4` |

Extra rules worth knowing:
- **`0.y.z` is initial development** — the spec says anything may change at any time and the API isn't stable. Start at `0.1.0` and bump the minor for each release.
- **`1.0.0`** is when you commit to a stable public API (for an app: when people depend on it — usually your first paid release).
- **Reset lower numbers** when you bump: `1.9.3 → 2.0.0`, `1.9.3 → 1.10.0`.
- **Numbers are not decimals**: `1.10.0` comes after `1.9.0`.
- **Once released, a version's contents must not change.** Fix it with a new version.
- Pre-releases: `1.0.0-beta.2`; build metadata: `1.0.0+20261127`.
- Precedence: `1.0.0-alpha < 1.0.0-alpha.1 < 1.0.0-beta < 1.0.0-beta.2 < 1.0.0-rc.1 < 1.0.0`. Build metadata is **ignored** for precedence.

**For apps and games (not libraries)** SemVer is a convention, not a law. A practical mapping:
- MAJOR = save files/settings incompatible, big redesign, paid upgrade.
- MINOR = new features or content.
- PATCH = fixes only.

### Pre-release channels

| Tag | Meaning | Who gets it |
|---|---|---|
| `-alpha.N` | Features incomplete, may break | You, close testers |
| `-beta.N` | Feature complete, finding bugs | Beta channel / Discord testers ([[Beta Testing and Manual QA]]) |
| `-rc.N` | Release candidate, ship unless a blocker appears | Everyone opted into early builds |

### CalVer (alternative)
Calendar versioning uses dates: `2026.11.0`, `2026.11.1`. Good for games with seasonal updates or apps with no API, where "how old is this?" matters more than "does it break?". Pick one scheme and state it in the changelog header.

### Store and installer build numbers
User-facing version and machine build number are different things. Keep both.

| Platform | Field | Rule (check current docs) |
|---|---|---|
| Windows MSIX | `Version` in the manifest | Four parts `Major.Minor.Build.Revision`; the Store reserves the last part (**unverified** detail — check [[Packaging and Installers]]) |
| Windows installers (MSI) | `ProductVersion` | First three parts matter for upgrades |
| Android | `versionCode` | Integer, must increase every upload |
| iOS / macOS | `CFBundleVersion` | Must increase per upload; `CFBundleShortVersionString` is the user-facing one |
| Roblox | Place version | Auto-incremented by Roblox on publish; keep your own label in a changelog |
| .NET assembly | `<Version>` / `<FileVersion>` | Set from the git tag in CI |

See [[Shipping to the App Stores]] and [[Packaging and Installers]].

## 2. Keep a Changelog

*Keep a Changelog* is a widely used format. Version **2.0.0**, published **2026-06-07** per its site, keeps the six change types, the `YYYY-MM-DD` dates, `Unreleased` and the `[YANKED]` marker, and adds guidance on format, versioning schemes, changelogs vs release notes, automation and LLM use, scale, contributor credit, a breaking-changes section using a `**Breaking:**` label, and CVE identifiers in Security entries. Version 1.1.0 is still widely referenced and compatible.

Guiding principles, in short: changelogs are **for humans**, every version gets an entry, changes of the same type are grouped, versions and sections are linkable, newest version comes first, each version shows its release date, you say which versioning scheme you follow, and (new in 2.0.0) write plainly for readers who aren't native speakers.

Change types: **Added, Changed, Deprecated, Removed, Fixed, Security.** Keep an **Unreleased** section at the top to collect changes as you go.

```markdown
# Changelog
All notable changes to this project are documented here.
The format is based on Keep a Changelog, and this project adheres to Semantic Versioning.

## [Unreleased]
### Added
- Export deck as PNG.

## [0.3.0] - 2026-11-27
### Added
- Import decks from plain-text lists.
### Changed
- **Breaking:** Settings file moved to `%APPDATA%\DeckTracker\settings.json`; old settings are migrated on first run.
- Search now matches partial names.
### Fixed
- Crash when a deck name was empty.
### Security
- Updated the JSON parser to fix a denial-of-service issue (CVE-YYYY-NNNNN).

## [0.2.1] - 2026-11-20 [YANKED]
### Fixed
- Import of large lists (this build corrupted settings; use 0.3.0).

## [0.2.0] - 2026-11-13
### Added
- Card search.

[Unreleased]: https://github.com/you/decktracker/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/you/decktracker/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/you/decktracker/releases/tag/v0.2.0
```

Habits:
- Add a line to **Unreleased** in the same commit/PR as the change.
- Write from the user's point of view ("Search now matches partial names"), not the code's ("refactor SearchService").
- Don't dump the git log; the format's whole point is curation.
- **Yank, don't delete**: a broken release stays listed with `[YANKED]` so people know why it's gone.
- If an AI drafts entries, edit them — Keep a Changelog 2.0.0 explicitly addresses automation and LLMs, and the human-curation principle still applies.

## 3. Conventional Commits (optional, helps automation)

A commit-message convention: `type(scope): description`.

| Type | Changelog section | SemVer effect |
|---|---|---|
| `feat:` | Added | MINOR |
| `fix:` | Fixed | PATCH |
| `perf:` | Changed | PATCH |
| `docs:`, `chore:`, `test:`, `refactor:` | (usually hidden) | none |
| `feat!:` or footer `BREAKING CHANGE:` | Changed (**Breaking**) | MAJOR |

Tools such as release-please, semantic-release, Changesets and git-cliff can generate versions and changelog drafts from these (tool behaviour not checked in this pass). For a solo app, hand-curating Unreleased is usually simpler.

## 4. Release notes users read

The changelog is the complete record; release notes are the **marketing-friendly highlight reel** shown in-app, on the store page, or in a Discord/email post.

**Release notes template (Discord / blog / GitHub Release):**

```markdown
## DeckTracker 0.3 — "Import day"
**The big one:** paste a deck list and it's imported in one click.

**Also new**
- Search finds cards from partial names.

**Fixed**
- No more crash with empty deck names (thanks @user for the report!)

**Heads up:** settings moved to a new folder — they're migrated automatically.

**Coming next:** deck stats. Vote on what's after that → <feedback link>
```

**Store "What's new" (short, plain text):**

```text
New: import a deck from a text list in one click.
Better: search finds partial names.
Fixed: crash with empty deck names.
Thanks for the reports — keep them coming via Help → Send feedback.
```

**In-app "What's new" dialog:** one headline, one image or GIF, max three bullets, a "See full changelog" link, and a "Don't show again" option. Show it once per minor version, not per patch. Design: [[Onboarding Patterns That Work]].

**Email (to buyers):** subject = the benefit ("Import your decks in one click — DeckTracker 0.3"), three bullets, one link.

Rules:
- **Lead with one benefit**, in plain words, ideally with a GIF or screenshot.
- 3–6 bullets max; link the full changelog for the rest.
- **Thank reporters by name** (with permission) — it's a cheap, powerful feedback loop ([[User Feedback Loops and Building in Public]]).
- Say what's next and where to give feedback.
- Never write "bug fixes and performance improvements" alone; say at least one specific fix.
- Flag anything that changes behaviour or data *before* the update installs.

## 5. Breaking changes and data migrations

1. Announce one version ahead: mark the old behaviour **Deprecated** in the changelog.
2. Ship a migration that runs automatically, with a backup of the old file.
3. Put **Breaking:** in the changelog and **Heads up** in release notes.
4. Keep the previous installer downloadable for a while (rollback path).
5. For paid upgrades or pricing changes, follow [[Post-Launch Updates and Pricing Changes]].

## 6. Automating on GitHub

GitHub can **auto-generate release notes** listing merged PRs, contributors, and a link to the full changelog. A `.github/release.yml` file lets you group PRs into categories by label and exclude labels or authors:

```yaml
changelog:
  exclude:
    labels: [ignore-for-release]
  categories:
    - title: Breaking changes
      labels: [breaking-change]
    - title: New features
      labels: [enhancement]
    - title: Fixes
      labels: [bug]
    - title: Other changes
      labels: ["*"]
```

Use the generated notes as a draft, then rewrite the top in user language. Generated PR titles are for you, not your users. Labels: [[Solo Planning and Task Management]].

## 7. Release routine (per version)

```markdown
- [ ] Unreleased section reviewed and renamed to [x.y.z] - date
- [ ] Version bumped in app/package metadata (+ build number)
- [ ] Git tag vX.Y.Z pushed
- [ ] Build/installer produced from the tag (not from a dirty working copy)
- [ ] Signed ([[Code Signing and SmartScreen]])
- [ ] Smoke test on a clean machine/profile; upgrade from previous version tested
- [ ] Release notes written (user language, one headline benefit)
- [ ] Posted: store / itch / GitHub Release / Discord / mailing list
- [ ] Docs updated ([[Documentation for Solo Products]])
- [ ] Roadmap "Now" updated ([[Roadmaps and Release Planning]])
```

## 8. One source of truth for the version (.NET)

Set the version once, from the git tag, and let every artefact read it: assembly, installer, About box, update feed, crash reports.

Not run — check before use. Uses MSBuild properties that .NET SDK projects support; `MinVer` is one popular NuGet package that derives the version from git tags (an alternative is passing `-p:Version=` from CI).

```xml
<!-- Directory.Build.props at the repo root -->
<Project>
  <PropertyGroup>
    <!-- Fallback for local builds; CI overrides with -p:Version=$(TAG without the v) -->
    <Version>0.0.0-local</Version>
    <!-- CI passes FileVersion explicitly as Major.Minor.Patch.BuildCounter (numbers only) -->
  </PropertyGroup>
</Project>
```

Not run — check before use. The SDK appends the commit hash to `InformationalVersion` automatically when SourceLink/repository info is available (behaviour varies by SDK version).

```bash
# CI step (GitHub Actions shell) — tag v1.1.0 → Version 1.1.0, FileVersion 1.1.0.<run>
VERSION="${GITHUB_REF_NAME#v}"            # e.g. 1.1.0 or 1.1.0-beta.2
NUMERIC="${VERSION%%-*}"                  # strip pre-release: 1.1.0
dotnet publish src/ClipNest -c Release -r win-x64 \
  -p:Version="$VERSION" -p:FileVersion="$NUMERIC.$GITHUB_RUN_NUMBER"
```

Read it at runtime for the About box and logs. Not run — check before use.

```csharp
// Not run — check before use.
var info = typeof(App).Assembly
    .GetCustomAttribute<System.Reflection.AssemblyInformationalVersionAttribute>()?
    .InformationalVersion ?? "unknown";
```

Full pipeline: [[Template - GitHub Actions Release Pipeline for a Windows App]].

## 9. Versioning a Roblox game

Roblox auto-increments the **place version** on every publish, which players never see. Keep your own label.

| Thing | Practice |
|---|---|
| **Your label** | `U14` (update number) or CalVer `2026.12.1`; shown small in the settings menu or corner of the HUD |
| **Update log** | In-game "What's new" panel on join after an update (once per update), plus the game description and community posts |
| **Data schema version** | A `SchemaVersion` field in the player profile; migrate on load ([[DataStores, Session Locking and ProfileStore]]) |
| **Rollback** | Note the place version number of every update in your changelog so you can revert in Studio's version history |
| **Servers on old versions** | Old servers keep running old code until they close; use a "new update — rejoin" message or soft shutdown for breaking changes |

```markdown
## U14 — Winter Lures (2026-12-20) — place version 213
Added: 4 winter fish, ice-hole fishing spots, snow weather
Changed: rare fish odds shown in the index (no paid random items)
Fixed: fish counter desync after rejoin
Data: SchemaVersion 3 → 4 (adds winterLures table; migrated on load)
```

## 10. "What's new" dialog rules

| Rule | Why |
|---|---|
| Show once per **minor** version, not per patch | Patches are boring; nagging trains users to click away |
| Store "last seen version" in settings; compare on start | Simple and offline |
| One headline + GIF + ≤ 3 bullets + "Full changelog" link | People read the headline only |
| Never block the app; dismiss with Esc | Accessibility and respect |
| Skip it on first install | New users need onboarding, not history |
| Don't use it for upsells | Mixing news and sales erodes trust ([[Dark Patterns and Ethical Monetization]]) |

## 11. Version numbers per platform

Each platform has its own rules for the number users never see. Keep **one source of truth** (a tag or a single file) and derive the rest in the build.

| Platform | User-facing version | Internal number and rule | Source of truth suggestion |
|---|---|---|---|
| Windows desktop (.NET) | SemVer `1.4.2` | File/assembly version `1.4.2.<build>`; MSIX needs four parts | Git tag → MSBuild properties (section 8) |
| Android | `versionName` "1.4.2" | `versionCode` integer that must increase every upload | CI computes `versionCode` from the build counter |
| iOS / macOS | `CFBundleShortVersionString` 1.4.2 | `CFBundleVersion` build number must increase per upload for that version | Expo/Flutter config or CI build counter |
| Chrome / Edge extension | `version` "1.4.2" | 1–4 dot-separated integers, no pre-release suffix; must increase per store upload | `manifest.json` written by the build from package.json |
| npm package / CLI | SemVer, pre-releases allowed (`1.5.0-beta.1`) | — | `package.json` / git tag |
| Web app / SaaS | Often none shown; CalVer or commit SHA in an "About" line | Deploy ID | Git SHA + date |
| Discord bot | Optional; show in `/about` | Container tag or commit SHA | Git tag, injected at build |
| Roblox | Players see update names ("Update 14") | Place version increments on every publish | Your own update number in a config module + the place version in notes |
| Steam game | Your own version in menus | Build ID per upload; branches | Engine project version + CI |

Platform rules here are from general knowledge; check each store's docs before automating (**unverified** in this pass).

## 12. Cutting a release from CHANGELOG.md (script)

Moves `[Unreleased]` into a dated version section, refuses bad versions, duplicate versions and empty releases, and prints the new section so it can seed release notes.

```python
#!/usr/bin/env python3
"""cut_release.py — move the [Unreleased] section of a Keep a Changelog file
into a new dated version section and print that section (for release notes).
Usage: python cut_release.py CHANGELOG.md 1.2.0 [2026-12-01]
"""
import datetime
import re
import sys

SEMVER = re.compile(r"^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$")

def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    path, version = sys.argv[1], sys.argv[2]
    date = sys.argv[3] if len(sys.argv) > 3 else datetime.date.today().isoformat()
    if not SEMVER.match(version):
        print(f"error: '{version}' is not a SemVer 2.0.0 version", file=sys.stderr)
        return 2
    text = open(path, encoding="utf-8").read()
    if re.search(rf"^## \[{re.escape(version)}\]", text, re.M):
        print(f"error: version {version} already exists", file=sys.stderr)
        return 1
    m = re.search(r"^## \[Unreleased\][^\n]*\n(.*?)(?=^## \[|\Z)", text, re.M | re.S)
    if not m:
        print("error: no [Unreleased] section", file=sys.stderr)
        return 1
    body = m.group(1).strip()
    if not re.search(r"^- ", body, re.M):
        print("error: [Unreleased] has no entries; nothing to release", file=sys.stderr)
        return 1
    new = f"## [Unreleased]\n\n## [{version}] - {date}\n\n{body}\n\n"
    text = text[: m.start()] + new + text[m.end():]
    open(path, "w", encoding="utf-8", newline="\n").write(text)
    print(f"## [{version}] - {date}\n\n{body}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
```

Tested 2026-12-01 with Python 3.15 on a sample changelog: moved two entries into `[1.1.0] - 2026-12-27` and left an empty `[Unreleased]`; a second run exited 1 ("version 1.1.0 already exists"); `1.2` exited 2 (not SemVer). It does not update comparison links at the bottom of the file — add them by hand if you use them.

## 13. What great looks like (release notes)

- [ ] Headline is the user benefit, not the version ("Find any clip in a second" over "v1.1 released").
- [ ] Three to six bullets, most important first; each starts with a verb the user would use.
- [ ] No internal names (class names, ticket ids, library names) unless the audience is developers.
- [ ] Breaking changes and data migrations are first, marked, with what the user must do.
- [ ] Every bullet maps to a CHANGELOG line that maps to a merged change.
- [ ] Fixes name the symptom the user saw ("Reminders no longer arrive twice").
- [ ] Credits testers or reporters where they agreed to be named.
- [ ] Fits the channel limit (store fields are short; check the current limit per store and language).
- [ ] One link to the full changelog.

### Length by channel

| Channel | Shape |
|---|---|
| Store "What's new" field | 3–5 short bullets; stores cap the length (Google Play's field is short — a few hundred characters per language; check the current limit) |
| In-app "What's new" | 1 headline + up to 3 bullets + one image; once per minor version |
| Discord `#changelog` / Roblox group post | Headline + bullets + one image or GIF; ping a role only for minor+ |
| Email / newsletter | Story first: the problem it solves, then bullets |
| GitHub Releases | Full categorised list (Added/Changed/Fixed), contributors, checksums |

## 14. Common AI mistakes with versions and notes

| Mistake | Prevention |
|---|---|
| Bumps MAJOR for a new feature, or PATCH for a breaking change | Give it the SemVer rule and the list of what counts as your public API (file formats, CLI flags, settings, plugin API) |
| Invents changelog entries from commit wording | "One entry per user-visible change; skip refactors and chores" |
| Writes notes for features still behind a flag | "Only include changes enabled for everyone in this release" |
| Edits version numbers in several files | One source of truth; the agent edits only that file |
| Hype words ("blazing", "revolutionary") | "Plain words, benefit first, no superlatives" |
| Drops the Security section | "Security fixes always get their own section, with CVE ids where they exist" |

Prompt:

```text
From the CHANGELOG section for <version> below, write: (1) store "What's new" text,
max 5 bullets, under <limit> characters; (2) a Discord #changelog post with a headline
and bullets; (3) an in-app "What's new" with one headline and up to 3 bullets.
Plain words, benefit first, symptom-based fixes, no internal names, no claims that are
not in the changelog. Breaking changes first.
```

## Decision guide

| Change | Bump |
|---|---|
| Typo fix, crash fix | PATCH |
| New feature, new setting, new level | MINOR |
| Save format change with auto-migration | MINOR (MAJOR if old versions can't read new files and users share files) |
| Removed a feature people use | MAJOR (or MINOR + Deprecated first while in 0.x) |
| Paid upgrade / big redesign | MAJOR |
| Still pre-1.0, anything | MINOR for features, PATCH for fixes |
| Roblox content update | Your update number (U14) or CalVer; schema version separately |
| Bad build already out | New PATCH; mark the bad one `[YANKED]` |

## Worked example

**ClipNest 1.1.0 (a hypothetical clipboard-history tray tool) — "Collections", released 2026-12-27.**

**Numbers:**

| Item | Value |
|---|---|
| Git tag | `v1.1.0` |
| Assembly `Version` / `InformationalVersion` | `1.1.0` / `1.1.0+a41c9e2` |
| `FileVersion` | `1.1.0.187` (CI run 187) |
| Betas before it | `1.1.0-beta.1` (2026-12-06), `1.1.0-beta.2` (2026-12-13), `1.1.0-rc.1` (2026-12-20) |
| History schema | v2 → v3 (collection per pinned item), auto-migrated with backup |

**CHANGELOG.md entry:**

```markdown
## [1.1.0] - 2026-12-27
### Added
- Pinned items can go into collections ("Work", "Personal" or your own).
- Tray menu lists pinned items by collection.
### Changed
- History file format v3 stores a collection per pinned item. Your pins are migrated
  automatically on first start; a backup is kept as `history.v2.bak.json`.
### Fixed
- Crash when a very large image was copied.
- Tray tooltip showed the previous item after the clipboard changed.

## [1.0.3] - 2026-12-09 [YANKED]
### Fixed
- Slow startup with long histories (this build could clear pins on Windows 10; use 1.0.4).

## [1.0.4] - 2026-12-10
### Fixed
- Pins no longer cleared on Windows 10 after updating from 1.0.2.
```

**Discord / website release notes:**

```markdown
## ClipNest 1.1 — Collections 📁
**The big one:** pinned items can now live in collections — keep work snippets
and personal ones apart, and find them in two clicks.

**Also**
- The tray menu lists your pins by collection.

**Fixed**
- No more crash when you copy a huge screenshot (thanks kai and Rook for the reports!)

**Heads up:** your rules are upgraded automatically. If anything looks off,
Help → Open data folder has a backup.

**Coming next:** image previews in the history list. Ideas → Discord ideas forum
```

**Microsoft Store / download page "What's new":**

```text
New: sort pinned items into collections.
Better: the tray menu lists pins by collection.
Fixed: crash when copying a very large image.
```

**In-app dialog:** shown once to users upgrading from 1.0.x; GIF of the Collections picker; three bullets; "Full changelog" link.

**Why 1.1.0 and not 2.0.0:** the file format changed, but the app migrates it automatically and nobody shares history files between machines — so it's a MINOR. If 1.0.x could no longer read history written by 1.1 *and* users synced history between PCs, it would be a MAJOR.

### Worked example 2 — Chrome extension 0.3.0 (TabNap)

**Decision:** 0.2.1 → **0.3.0** because a user-visible feature ("sleep all other tabs" shortcut) was added and the settings format gained a field (backward compatible, so not MAJOR; still 0.x, so no stability promise yet).

**manifest.json** gets `"version": "0.3.0"` from package.json at build time. The store rejects an upload whose version isn't higher than the live one, so a resubmission after a code change becomes 0.3.1.

**CHANGELOG:**

```markdown
## [0.3.0] - 2026-12-15
### Added
- Keyboard shortcut to put every other tab to sleep (Alt+Shift+S by default).
### Changed
- Sleeping tabs list is sorted by most recently used.
### Fixed
- Pinned tabs were sometimes put to sleep after a browser restart.
```

**Store "What's new":** "New: one shortcut puts every other tab to sleep. Sleeping tabs now list most recent first. Fixed: pinned tabs no longer fall asleep after a restart."

**Differences from a desktop release:** no installer or signing step; store review delay replaces the beta ring, so testers get the build first as an unlisted listing or an unpacked zip ([[Browser Extensions Build Guide]], [[Browser Extension End-to-End Testing]]).

## Pitfalls
- **Re-using a version number** for a different build. Never; bump the patch.
- **Changelog written at release time from memory.** Add lines as you go.
- **Developer-speak** in release notes ("refactored IoC container").
- **Forgetting the build number** — store uploads get rejected.
- **Staying in 0.x forever** to avoid commitment. Once people pay, go 1.0.
- **Silent breaking changes.** Even in 0.x, warn users when their data format changes.

- **Version in several files.** Drift between manifest, package file and About dialog. Derive everything from one source.
- **Store build numbers reused.** Stores reject a repeated build number; let CI generate it.
- **Release notes written before the release is final.** Write them from the cut CHANGELOG section, after the last merge.

## Quick reference

| Item | Format |
|---|---|
| Version | `MAJOR.MINOR.PATCH[-pre][+build]` |
| Tag | `v1.2.3` |
| Date | `YYYY-MM-DD` |
| Sections | Added · Changed · Deprecated · Removed · Fixed · Security |
| Bad release | `## [1.2.3] - 2026-11-27 [YANKED]` |
| Breaking line | `- **Breaking:** …` |

## FAQ

**Should my app start at 0.1.0 or 1.0.0?**
Start at 0.1.0 and stay in 0.x while data formats and core behaviour may change. Move to 1.0.0 when people pay or depend on it and you'll protect their data across upgrades.

**Do I need SemVer for an app nobody integrates with?**
It's a convention, not a requirement — but it gives users a clear signal (patch = safe, minor = new stuff, major = read the notes). CalVer is a fine alternative for games and seasonal content.

**Changelog or release notes — do I need both?**
Yes, but they're cheap: the changelog is the full curated record in the repo; release notes are the 3–6 bullet highlight for users. Write the changelog as you go and the notes at release time.

**Can an AI write my changelog?**
It can draft entries from merged PRs or commits. Edit them into user language and check nothing is invented — Keep a Changelog 2.0.0 still says changelogs are curated by humans.

**What do I do with a broken release?**
Ship a fixed PATCH as fast as you safely can, mark the broken version `[YANKED]` with a one-line reason, and pull it from download links. Never replace the files of an existing version.

**How do I version a Roblox game?**
Use your own update label (U14 or a date) shown in-game, track the Roblox place version in your changelog for rollbacks, and keep a separate data schema version for migrations.

**Are Conventional Commits worth it solo?**
Only if you want automated versions/changelog drafts. Many solo devs hand-curate the Unreleased section instead; both work.

**What counts as a "breaking change" for an app (not a library)?**
Anything that makes existing users redo work or lose something: save or file formats old versions can't read, removed settings or features, changed shortcuts, changed CLI flags or exit codes, plugin API changes, a higher minimum OS. Users don't read SemVer, so say it in the notes too.

**Should a Discord bot or web app have version numbers at all?**
Internally, yes — a tag or SHA per deploy makes rollback and bug reports possible. Publicly, dated changelog posts are enough.

**Can an AI write the CHANGELOG?**
It can draft entries from merged PRs, but approve each line; the changelog records user-visible changes, not commits.

## Unverified / changes fast
- Keep a Changelog 2.0.0 details come from its own page (fetched 2026-11; re-checked 2026-11-28: page exists, dated 2026-06-07, same six change types); confirm section names before tooling depends on them.
- MinVer and MSBuild snippet in section 8 not compiled here.
- MSIX revision-field rules and store build-number rules: check platform docs.
- Release-automation tools named above were not re-checked in this pass.

- Platform version rules in section 11 (Android `versionCode`, Apple build numbers, Chrome manifest `version` format, store release-note length limits) are from general knowledge; check current store docs.

## Real-world references
- [[Postmortems - Supply Chain and Update Failures]] — bad updates and what release hygiene would have prevented.
- [[Reference Repos - Windows Desktop Apps]] — open-source apps with good CHANGELOG and release pages to copy (PowerToys, ShareX and similar).
- [[Standards, RFCs and Specs Every App Developer Meets]] — SemVer, ISO 8601 dates.
- [[Git Conventions and Templates]] — Build Kit: tags, commit messages, release branches.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — Build Kit: tag → build → sign → release.
- Semantic Versioning 2.0.0 — https://semver.org/
- Keep a Changelog 2.0.0 — https://keepachangelog.com/en/2.0.0/
- Conventional Commits — https://www.conventionalcommits.org/

## Sources
- https://semver.org/ — SemVer 2.0.0 rules, precedence, 0.y.z
- https://keepachangelog.com/en/2.0.0/ — Keep a Changelog 2.0.0, published 2026-06-07 (checked 2026-11)
- https://keepachangelog.com/en/1.1.0/ — previous version
- https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes — release.yml
- https://learn.microsoft.com/en-us/training/modules/manage-git-repositories/5-automate-release-notes-github — release notes automation
- https://www.conventionalcommits.org/ — Conventional Commits (from general knowledge; not re-fetched)

## Related
- [[Roadmaps and Release Planning]] — what goes in which version
- [[Finishing, Shipping and Killing Projects]] — ship checklist
- [[Desktop App Release Checklist]]
- [[Auto-Update Options]] — delivering the update
- [[Post-Launch Updates and Pricing Changes]]
- [[Product & Process MOC]]

- [[Browser Extensions Build Guide]] — extension versioning and store uploads
- [[Git Conventions and Templates]] — tags and commit conventions

