---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, adr]
source: claude-chat
cssclasses: [sec-architecture]
type: template
summary: "How a solo developer writes and keeps Architecture Decision Records: when a decision deserves one, the lifecycle and immutability rule, a Nygard/MADR-style template, a one-line Y-statement form, three worked examples (no MediatR, SQLite+SQLCipher storage, Velopack updater), an Obsidian/Dataview index, and how to make AI assistants respect ADRs."
use-when: ["choosing a UI framework, storage format, updater, plugin model or licensing approach", "about to add a dependency with licence or lock-in risk", "wondering why an old project made a strange choice", "briefing an AI assistant on decisions it must not undo", "setting up a docs/adr folder for a new repo"]
stack: [markdown, obsidian, python]
level: beginner
---

# Architecture Decision Records

> [!summary] TL;DR
> - An ADR is a **one-page markdown file per significant decision**: context, options, decision, consequences. Michael Nygard popularised the format in 2011.
> - Write one when a decision is **costly to reverse** or affects **security, performance, size, startup, licence cost or lock-in**. Skip it for local, reversible choices.
> - **Accepted ADRs are immutable.** If the decision changes, write a new ADR that supersedes the old one and link both. Keep rejected ones; the "why not" is valuable.
> - Store them in the repo (`docs/adr/0007-....md`), index cross-project ones in a shared notes vault, and point to them from surprising code (`// See ADR-0007`).
> - Tell AI assistants to read `docs/adr/` first and never contradict an accepted ADR without proposing a superseding one.

## Use this note when

- You're making a choice you'll have to justify in 18 months ("Why on earth did I use LiteDB here?").
- You keep relitigating a settled choice every time a shiny new library appears.
- A buyer, contractor or future co-founder needs to understand the codebase quickly.
- **Read instead:** [[Documentation for Solo Products]] for READMEs and user docs, [[One-Page Spec Template]] for feature specs (what to build, not how it's structured), [[Architecture Styles for Small Apps]] for the decision you'll most likely record first.

An **Architecture Decision Record (ADR)** is a short markdown file that captures one significant decision: the context, what you chose, and what follows from it. Michael Nygard popularised the format in a 2011 post, using a Context / Decision / Consequences layout and storing the records next to the code.

For a solo developer, ADRs answer the question you'll ask in 18 months: *"Why on earth did I use LiteDB here?"* They also stop you relitigating settled choices every time a shiny new library appears. They help a buyer, contractor or future co-founder too.

## When to write one

Write an ADR when a decision is **costly to reverse** or **affects quality attributes** (security, performance, startup time, size, licence cost):
- UI framework (WPF vs WinUI 3 vs Avalonia vs Tauri), see [[Windows Desktop Stack Picks]]
- Storage format and encryption scheme ([[Local Data Storage and Encryption]])
- Installer and updater ([[Packaging and Installers]], [[Auto-Update Options]])
- Plugin model ([[Plugin and Extension Architectures]])
- Licensing approach ([[Licensing and Anti-Piracy]])
- Taking on a dependency with licence risk, for example *not* using MediatR ([[Modularity and Dependency Management]])
- Architecture style ([[Architecture Styles for Small Apps]])
- Target framework policy (stay on .NET 10 LTS vs move to .NET 11 STS for C# 15 unions)
- Telemetry and privacy stance ([[Analytics Crash Reporting and Experiments]], [[GDPR and Data Protection for Small Apps]])
- Anything a security reviewer would ask "why?" about ([[Security Code Review Checklist - Apps That Hold Secrets]])

Don't write one for reversible, local choices like a variable name or which helper method to use.

| Decision | ADR? | Why |
|---|---|---|
| WPF vs WinUI 3 | Yes | Months to reverse |
| CommunityToolkit.Mvvm vs hand-rolled `INotifyPropertyChanged` | Yes, short | Touches every view model |
| Argon2id parameters | Yes | Security; changing needs a migration |
| `List<T>` vs `ImmutableArray<T>` in one class | No | Local, reversible |
| Folder naming | No (put it in CONTRIBUTING/README) | Convention, not decision |
| .NET 10 LTS vs .NET 11 STS | Yes | Support window and language features |

## Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Proposed
    Proposed --> Accepted: decided
    Proposed --> Rejected: decided against (keep it! the "why not" is valuable)
    Accepted --> Deprecated: no longer relevant
    Accepted --> Superseded: replaced by ADR-00NN
    Superseded --> [*]
    Deprecated --> [*]
```

**Rule:** accepted ADRs are **immutable**. If the decision changes, write a new ADR that supersedes the old one and link the two. The history is the point. The only edits allowed on an accepted ADR are the status line ("Superseded by ADR-0012") and fixing typos or broken links.

## Where to keep them

- **In the repo:** `docs/adr/0001-use-wpf-with-wpf-ui.md`. Use a sequential number plus a slug, and review them in PRs like code.
- **In a shared notes vault** (Obsidian or similar) for cross-project decisions, for example "all our apps use Velopack". A folder per project with the same template works with Obsidian links and Dataview. Project notes live in `Projects/`.
- Tools: `adr-tools` (shell scripts) and `log4brains` (static site) both exist. MADR is a popular extended template. For a solo developer, a template file and a numbering convention are enough.

```
repo/
  docs/
    adr/
      0000-record-architecture-decisions.md   # the meta-ADR: "we use ADRs"
      0001-hexagonal-lite-three-projects.md
      0002-store-profiles-as-versioned-json.md
      0003-plain-use-cases-no-mediatr.md
      README.md                                # index table, newest first
```

## Template

Nygard's core sections, plus status, date and options (the most common additions):

Not run — check before use.
```markdown
# ADR-0007: Store journal entries in SQLite + SQLCipher instead of a single encrypted JSON file

- **Status:** Accepted
- **Date:** 2026-11-27
- **Deciders:** (names, or just you)
- **Supersedes:** ADR-0002
- **Tags:** storage, security, performance

## Context
What forces are at play? Facts, constraints, numbers. Not the solution yet.

## Options considered
1. Option A — one-line summary. Pros / cons.
2. Option B — ...
3. Do nothing — ...

## Decision
"We will ..." in one or two sentences, active voice.

## Consequences
- Positive: ...
- Negative / accepted trade-offs: ...
- Follow-ups: tasks, migrations, things to monitor.

## Validation
How we'll know it was right (metric, test, date to revisit).
```

### The one-line form (Y-statement)

For smaller decisions, a single sentence in the project's decision log is enough:

> In the context of **per-app settings profiles**, facing **frequent schema changes and a need for user-editable files**, we decided for **versioned JSON with migrations** and against **SQLite**, to achieve **easy import/export and diffable settings**, accepting **slower queries over thousands of profiles (not expected)**.

Promote it to a full ADR if it later proves contentious.

## Worked example 1: no MediatR

Not run — check before use.
```markdown
# ADR-0003: Use plain use-case classes instead of MediatR

- **Status:** Accepted
- **Date:** 2026-11-27
- **Tags:** architecture, dependencies

## Context
The screenshot tray app has ~15 user actions. Templates we looked at route every action through
MediatR with pipeline behaviours. Since July 2025 new MediatR major versions are dual-licensed
(RPL-1.5 / commercial, with a free community tier under a revenue threshold). We sell this app,
want minimal dependencies, and need fast startup and trimming-friendly code.

## Options considered
1. MediatR v12 (last permissive version) — familiar; frozen, no future fixes.
2. MediatR current — maintained; licence review and possible cost as revenue grows.
3. Plain classes injected into ViewModels; cross-cutting via decorators/Polly — no dependency;
   slightly more DI wiring, no "pipeline" abstraction.

## Decision
We will implement each use case as a plain sealed class with a `HandleAsync` method,
injected directly. Logging/timing/retry are decorators or Polly pipelines.

## Consequences
- + No licence exposure, one fewer package, AOT/trim friendly, easy to step through in the debugger.
- − No automatic pipeline; each cross-cutting concern is registered explicitly.
- Follow-up: architecture test that ViewModels depend only on Core use cases (see Modularity note).

## Validation
Revisit if the number of cross-cutting behaviours exceeds 3 or a second developer joins.
```

## Worked example 2: encrypted journal storage

Not run — check before use.
```markdown
# ADR-0007: Store journal entries in SQLite + SQLCipher instead of a single encrypted JSON file

- **Status:** Accepted
- **Date:** 2026-11-28
- **Supersedes:** ADR-0002 (single AES-GCM encrypted JSON blob)
- **Tags:** storage, security, performance

## Context
v1 rewrites the whole encrypted JSON file on every edit. Test users with 3,000+ entries and
photo attachments see 400–900 ms saves and one reported a truncated file after a power cut. We need
partial writes, crash safety and search over titles without decrypting everything.
Constraints: offline-only, single user, file must remain portable between machines,
export/import must keep working (see the import/export spec).

## Options considered
1. Keep JSON, add write-ahead temp file + atomic replace — simple; still O(n) per save.
2. SQLite + SQLCipher (whole-file encryption) — page-level writes, WAL crash safety,
   FTS for search; native dependency, key handling must be right.
3. SQLite with per-field AES-GCM encryption — no native crypto dependency; search needs
   a separate blind index; more code we own.
4. LiteDB with encryption — pure .NET; smaller community, licence/maintenance review needed.

## Decision
We will use SQLite with SQLCipher via Microsoft.Data.Sqlite, keyed from the journal key
derived by Argon2id from the passphrase, with WAL mode and an export path unchanged.

## Consequences
- + Saves drop to single-digit ms for one-item edits; WAL survives power loss.
- + Full-text search on titles without decrypting every entry into memory.
- − Native dependency per architecture (x64, arm64); adds ~2–3 MB.
- − Migration from v1 files: one-way upgrade with a backup copy kept for 30 days.
- Follow-ups: migration tests with 10 real-shaped v1 journals; security review of key handling;
  update the threat model.

## Validation
p95 save time < 20 ms on a 5,000-entry journal; zero corruption reports in beta over 4 weeks.
Revisit on 2027-03-01.
```

The numbers in this example are illustrative; record your own measurements. See [[Local Data Storage and Encryption]].

## Worked example 3: cross-project decision kept in a shared notes vault

Not run — check before use.
```markdown
# XADR-0001: All our Windows apps use Velopack for install and update

- **Status:** Accepted
- **Date:** 2026-11-28
- **Applies to:** the screenshot tool, the audio switcher and the game launcher (example projects)
- **Tags:** packaging, updates

## Context
Three apps, one developer. Maintaining an MSIX pipeline, an Inno Setup script and a custom
updater separately costs a day per release. Users want silent delta updates; we need code-signed
packages and a rollback path.

## Options considered
1. MSIX + App Installer — Store-friendly; sandbox quirks for tray/hook apps.
2. Inno Setup + custom updater — total control; we own update security.
3. Velopack — delta updates, simple CLI, works for unpackaged apps.

## Decision
We will package every Windows app with Velopack and host feeds on our CDN, signed per
the Secure Auto-Update note.

## Consequences
- + One release script for all apps; delta updates.
- − Dependency on one OSS project; watch maintenance.
- Follow-up: per-app ADR only if an app needs MSIX (Store listing).
```

Check Velopack's current status before relying on this example ([[Auto-Update Options]], [[Packaging and Installers]]).

## Making ADRs a habit

- Write the ADR **while** deciding, not afterwards. Writing it down often exposes the weak option.
- Keep each one to a single page. If it's longer, the context belongs in a linked design doc.
- Add a `## Decisions` list to each project's README or its Obsidian project note, linking to its ADRs.
- At each release, skim recent PRs for undocumented big decisions ([[Desktop App Release Checklist]]).
- Link ADRs from code comments at the point of surprise: `// See ADR-0007 for why we don't use EF Core here`.
- Put a **revisit date** on decisions made under time pressure, and check them in your monthly review ([[Weekly and Monthly Review Template]]).

Dataview query for a project's ADR index (if you use the Dataview plugin and give ADR notes `status` and `date` fields):

```dataview
TABLE status, date
FROM "Projects/SnapTool/ADR"
SORT file.name ASC
```

ADR note frontmatter that makes the query work:

Not run — check before use.
```yaml
---
status: accepted
date: 2026-11-28
supersedes: "ADR-0002"   # or a wikilink to the superseded ADR note
tags: [adr, storage]
---
```

## ADRs and AI coding assistants

ADRs are the cheapest way to stop an AI assistant "helpfully" undoing a deliberate choice (adding MediatR back, swapping SQLite for EF Core, re-enabling in-process plugins in an app that holds secrets).
- Reference the folder in the repo's assistant instructions: "Read `docs/adr/` before structural changes. Never contradict an Accepted ADR; propose a new superseding ADR instead."
- Keep the **Decision** section to one or two sentences so it survives summarisation.
- When an assistant proposes a structural change, ask it to draft the ADR first. Weak reasoning shows up quickly on paper.

See [[Working with AI Coding Assistants]] and [[AI Coding Assistant Workflow]].

## Writing options and consequences that hold up later

Most weak ADRs fail in the same two sections. A few rules make them useful a year later.

**Options considered**
- List **at least two real options plus "do nothing"**. If "do nothing" is not on the list, nobody can tell whether the change was needed at all.
- Give each option the **same criteria** in the same order (cost, risk, effort, reversibility, licence). A small table works better than paragraphs.
- Write the **strongest case for the losing options**. If you can't, you haven't understood them, and a future reader (or AI) will reopen the question.

**Consequences**
- Split them into **good, bad and neutral**. An ADR with only good consequences is a sales pitch.
- Name **what becomes harder**: "plugins can no longer run in-process", "we must ship SQLCipher's native binaries for x64 and Arm64".
- Add **follow-up work** as tasks with owners (for a solo dev: as backlog items), so the decision isn't "accepted" while its costs are silently ignored.

**Validation**
- Say how you'll know the decision was wrong: a measurable trigger such as "startup over 800 ms on the reference laptop", "more than 3 support tickets a month about sync conflicts", or "DataStore budget warnings in more than 1% of sessions". A trigger turns "revisit later" into an actual review.

### Reviewing an ADR (solo version)

Even alone, leave a proposed ADR for **24 hours** before accepting it, then reread it cold with three questions: would I understand this without the chat that produced it? Is there an option I dismissed in one line? Is the reversal cost honest? If an AI assistant drafted it, also check every fact in "Context" (versions, licences, prices), since that's where invented details hide.

### Decision triggers worth an ADR in the example projects

| Project | Typical ADR |
|---|---|
| Screenshot tray tool | Capture API (Windows.Graphics.Capture vs GDI), foreground-app detection method, updater (Velopack), licence checks offline grace period |
| Encrypted journal or 2FA app | KDF and parameters, file format, sync model, backup/export format, no in-process plugins |
| Discord bot | Library (Discord.Net vs DSharpPlus), hosting, slash vs prefix commands, database |
| Roblox games | Data library (ProfileStore vs custom), networking library, server authority rules, monetisation rules under current Roblox policy |
| Any app | UI framework, minimum Windows version, telemetry opt-in, AI assistant rules |

## Worked example

### Superseding an ADR in a Roblox game: custom DataStore code → ProfileStore

The three examples above cover a library choice, encrypted journal storage and a cross-project decision. This one shows the **supersede** step, which is where most ADR habits break down.

**Before.** `docs/adr/0003-custom-datastore-wrapper.md` (Accepted, 2026-03) chose a hand-written wrapper around `DataStoreService` with `UpdateAsync` and a session-lock key. Six months later, support reports show item duplication when players teleport between places quickly. The tempting move is to edit ADR-0003 to say "we use ProfileStore now". Don't: that erases why the first choice was made and what was learned.

**After.** ADR-0003 gets one line changed (its status) and a new ADR records the new decision.

```markdown
# ADR-0003: Custom DataStore wrapper with our own session lock
Status: Superseded by ADR-0009 (2026-09-14)
...unchanged body...
```

```markdown
# ADR-0009: Use ProfileStore for player data
Status: Accepted (2026-09-14)
Supersedes: ADR-0003

## Context
- Duplication bug: teleport between places within ~6 s lets two servers hold the lock (support tickets 41, 44, 52).
- Our lock code has no tests for teleport, server shutdown or budget throttling.
- ProfileStore (MadStudioRoblox) implements session locking and is widely used; MIT licence.

## Options considered
| Option | Fixes dupes | Effort | Risk | Reversible |
|---|---|---|---|---|
| Do nothing | No | 0 | High (economy) | — |
| Patch our lock (longer lease, teleport hook) | Probably | 3 days | Medium | Yes |
| ProfileStore | Yes (by design) | 4 days incl. migration | Low | Costly (data shape) |

## Decision
ProfileStore for all player data. One `DataService` module wraps it; no other script touches
DataStoreService for player data.

## Consequences
- Good: session locking, autosave and shutdown handling we don't maintain.
- Bad: one-time migration from our key format; dependency on a community library.
- Follow-up: migration script with dry-run; ban direct DataStoreService use in review.

## Validation
Zero duplication tickets in 30 days after release; migration error rate under 0.1%.
```

The code points at the decision so nobody "simplifies" it back:

Not run — check before use.
```lua
--!strict
-- DataService: the ONLY owner of player data. See docs/adr/0009-profilestore.md
-- Do not call DataStoreService for player data anywhere else (ADR-0009 supersedes ADR-0003).
local ProfileStore = require(game:GetService("ServerScriptService").Packages.ProfileStore)

local TEMPLATE = { Coins = 0, Inventory = {}, SchemaVersion = 2 }
local store = ProfileStore.New("PlayerData_v2", TEMPLATE)

local DataService = {}
return DataService
```

And the AI instructions file gets one line: "Player data: read ADR-0009. Never write DataStoreService calls for player data." That stops an assistant from re-creating the bug from ADR-0003 because it "looks simpler". For the data layer itself see [[DataStores, Session Locking and ProfileStore]].

### Same move in an example screenshot tool

ADR-0004 chose polling the foreground process every 2 s to pick the per-app capture rule. ADR-0011 supersedes it with WinEvent hooks (`EVENT_SYSTEM_FOREGROUND`) plus a slow 10 s poll as a backstop, because the 2 s poll missed short alt-tabs and cost battery on laptops. The old ADR stays, marked Superseded, with its measurements; the new one cites them.

## What great looks like

A set of ADRs is doing its job when all of these are true:

- [ ] **A newcomer (or an AI) can list the five biggest structural choices** of the project from `docs/adr/README.md` alone, in under two minutes.
- [ ] **Every Accepted ADR names a check.** Either an automated one (architecture test, lint rule, CI script, benchmark) or a dated review trigger. A decision with no check decays into a suggestion.
- [ ] **The decision sentence starts with "We will"** and is at most two sentences, so it survives being pasted into an AI prompt or a summary.
- [ ] **Options have equal treatment:** the same criteria for each, and the losing options described fairly.
- [ ] **Supersede chains are unbroken:** every `Superseded by` has a matching `Supersedes` and both files exist.
- [ ] **Facts in Context carry a date and a source** (version numbers, prices, licence terms, platform limits), because they are the first part to go stale.
- [ ] **Code that looks wrong but is deliberate** points at its ADR in a comment.
- [ ] **The ADR folder is listed in the agent instructions file** with the "never contradict, propose a superseding ADR" rule.

## Turning decisions into checks (fitness functions)

An ADR that says "Core never references UI" is a wish until a test fails when someone breaks it. Pair each structural ADR with the cheapest automated check that enforces it, and link both ways.

| Decision (example) | Check that enforces it | Where |
|---|---|---|
| Core has no UI/OS dependencies | Architecture test or dependency-cruiser / import-linter rule | [[Modularity and Dependency Management]] |
| No MediatR / no lodash / no moment | Banned-package check in CI (grep the lockfile) | CI script |
| Player data only via `DataService` (Roblox) | Script that fails if `DataStoreService` appears outside `DataService.luau` | CI script |
| Startup under 800 ms | Benchmark step with a threshold | [[Performance Budgets and Measurement Recipes]] |
| All HTTP calls go through the typed client with timeouts | Lint rule banning raw `fetch` / `HttpClient` construction outside `infra/` | ESLint / analyzer |
| Feature flags have an owner and expiry | Script that parses the flag registry and fails past expiry | [[Configuration and Feature Flags]] |
| Every public API change is versioned | API compatibility check (package validation, `api-extractor`) | [[Designing APIs and SDKs]] |

Write the check's path into the ADR's **Validation** section (`Enforced by: tests/Architecture/CoreBoundaryTests.cs`) and the ADR number into the check's failure message (`"Core references UI. See ADR-0001."`). Then whoever breaks the rule is sent straight to the reasoning.

### A banned-dependency check (Python, any ecosystem)

Not run — check before use.
```python
#!/usr/bin/env python3
"""check_banned_deps.py — fail CI if a package banned by an ADR shows up in a lockfile.
Usage: python check_banned_deps.py
Edit BANNED to match your Accepted ADRs.
"""
import json
import pathlib
import re
import sys

BANNED = {
    # package name (lower case): ADR that bans it
    "mediatr": "ADR-0003 (plain use cases, no MediatR)",
    "automapper": "ADR-0003",
    "moment": "ADR-0005 (use Temporal / date-fns)",
    "lodash": "ADR-0005 (standard library first)",
}

def npm_packages(lock: pathlib.Path) -> set[str]:
    data = json.loads(lock.read_text(encoding="utf-8"))
    names = set()
    for key in data.get("packages", {}):
        if key.startswith("node_modules/"):
            names.add(key.rsplit("node_modules/", 1)[-1].lower())
    return names

def nuget_packages(lock: pathlib.Path) -> set[str]:
    data = json.loads(lock.read_text(encoding="utf-8"))
    names = set()
    for framework in data.get("dependencies", {}).values():
        names.update(n.lower() for n in framework)
    return names

def pnpm_packages(lock: pathlib.Path) -> set[str]:
    # Lines such as "  /lodash@4.17.21:" or "  lodash@4.17.21:" depending on lockfile version
    pattern = re.compile(r"^\s+/?(@?[^@\s/]+(?:/[^@\s]+)?)@", re.MULTILINE)
    return {m.lower() for m in pattern.findall(lock.read_text(encoding="utf-8"))}

def main() -> int:
    found: dict[str, str] = {}
    root = pathlib.Path(".")
    for lock in root.rglob("package-lock.json"):
        if "node_modules" in lock.parts:
            continue
        for name in npm_packages(lock):
            found.setdefault(name, str(lock))
    for lock in root.rglob("packages.lock.json"):
        for name in nuget_packages(lock):
            found.setdefault(name, str(lock))
    for lock in root.rglob("pnpm-lock.yaml"):
        if "node_modules" in lock.parts:
            continue
        for name in pnpm_packages(lock):
            found.setdefault(name, str(lock))

    failures = [(n, found[n], adr) for n, adr in BANNED.items() if n in found]
    for name, where, adr in failures:
        print(f"Banned package '{name}' found in {where}. See {adr}.")
    return 1 if failures else 0

if __name__ == "__main__":
    sys.exit(main())
```

Transitive appearances count too: if a library pulls in a banned package, the ADR either needs an exception or the library is the wrong choice.

### An ADR folder linter

Keeps the folder healthy without a tool such as adr-tools: required sections, valid status, and two-way supersede links.

Not run — check before use.
```python
#!/usr/bin/env python3
"""lint_adrs.py — validate docs/adr/*.md. Usage: python lint_adrs.py docs/adr"""
import pathlib
import re
import sys

REQUIRED = ["## Context", "## Decision", "## Consequences"]
STATUSES = {"proposed", "accepted", "rejected", "deprecated", "superseded"}
NAME = re.compile(r"^(\d{4})-[a-z0-9-]+\.md$")
STATUS = re.compile(r"status:?\**\s*:?\s*\**\s*([A-Za-z]+)", re.IGNORECASE)
SUPERSEDED_BY = re.compile(r"superseded by\s+ADR-(\d{4})", re.IGNORECASE)
SUPERSEDES = re.compile(r"supersedes:?\**\s*:?\s*\**\s*ADR-(\d{4})", re.IGNORECASE)

def main(folder: str) -> int:
    errors: list[str] = []
    adrs: dict[str, str] = {}
    for path in sorted(pathlib.Path(folder).glob("*.md")):
        if path.name.lower() == "readme.md":
            continue
        m = NAME.match(path.name)
        if not m:
            errors.append(f"{path.name}: name must be NNNN-kebab-slug.md")
            continue
        adrs[m.group(1)] = path.read_text(encoding="utf-8")

    for num, text in adrs.items():
        for section in REQUIRED:
            if section not in text:
                errors.append(f"ADR-{num}: missing '{section}'")
        s = STATUS.search(text)
        if not s or s.group(1).lower() not in STATUSES:
            errors.append(f"ADR-{num}: missing or unknown status")
        for target in SUPERSEDED_BY.findall(text):
            if target not in adrs:
                errors.append(f"ADR-{num}: superseded by missing ADR-{target}")
            elif not re.search(rf"supersedes:?\**\s*:?\s*\**\s*ADR-{num}", adrs[target], re.IGNORECASE):
                errors.append(f"ADR-{target}: should say 'Supersedes: ADR-{num}'")
        for target in SUPERSEDES.findall(text):
            if target in adrs and not re.search(rf"superseded by\s+ADR-{num}", adrs[target], re.IGNORECASE):
                errors.append(f"ADR-{target}: status should be 'Superseded by ADR-{num}'")

    for e in errors:
        print(e)
    print(f"{len(adrs)} ADRs checked, {len(errors)} problems")
    return 1 if errors else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "docs/adr"))
```

The regexes accept both `- **Status:** Accepted` and `Status: Accepted`; pick one style per repo and the linter stays simple.

## ADR templates for other product types

The core template does not change, but each product type has its own recurring forces. Use these as the **Context** checklist so the ADR does not miss the force that matters.

| Product type | Forces to name in Context | First three ADRs most projects need |
|---|---|---|
| Web app / SaaS | Hosting cost at 10× users, data residency (UK/EU GDPR, US state laws), auth provider lock-in, cold starts | Framework and rendering model; database and ORM; auth provider |
| Mobile app (Expo, Flutter) | Store review rules, offline behaviour, OTA update policy, binary size, native module availability | Framework; local storage and sync; push and deep-link provider |
| Desktop tool | Installer and updater, signing, admin rights, minimum OS version | UI framework; packaging/updater; storage format |
| Discord bot | Gateway intents and privileged-intent approval, sharding threshold, hosting, rate limits | Library and language; database; command model (slash, components, prefix) |
| Roblox game | Server authority, DataStore limits, monetisation policy, mobile performance | Data library; networking/remote pattern; framework or plain modules |
| Godot / Unity game | Target platforms, save format and versioning, engine version lock, licence/pricing terms | Engine and version; save format; scene/system architecture |
| CLI | Distribution channel (npm, PyPI, winget, Homebrew), startup time, config file format, exit-code contract | Language/runtime; config format and precedence; output contract (human vs `--json`) |

### Worked example: mobile app (Expo) — local-first storage

Not run — check before use.
```markdown
# ADR-0004: Store habit data in SQLite (expo-sqlite) with a sync queue, not in AsyncStorage

- **Status:** Accepted
- **Date:** 2026-12-01
- **Tags:** storage, offline, sync

## Context
- The habit tracker must work fully offline; users log habits on planes and in the underground.
- v0 keeps everything as one JSON string in AsyncStorage. At 2 years of daily logs (~5,000 rows)
  reading and rewriting the blob on every check-in is visibly slow on low-end Android devices.
- We need queries ("streak for habit X in the last 90 days") and a durable outbox for sync.
- Facts checked 2026-12-01: expo-sqlite is part of the Expo SDK; AsyncStorage is a key-value store
  without queries. (Exact SDK version and API surface: check the Expo docs for the SDK in use.)

## Options considered
| Option | Queries | Offline writes | Sync support | Effort |
|---|---|---|---|---|
| Do nothing (AsyncStorage blob) | No | Yes, O(n) per write | Hand-rolled | 0 |
| expo-sqlite + our outbox table | SQL | O(1) | Outbox we own | 4 days |
| A sync engine product (hosted) | Yes | Yes | Built in | 2 days + vendor cost and lock-in |

## Decision
We will store habits and check-ins in SQLite via expo-sqlite, with an `outbox` table that the sync
worker drains. Screens read through feature hooks, never SQL directly.

## Consequences
- Good: fast queries, O(1) writes, a durable outbox that survives app kills.
- Bad: we own migrations (schema version table + ordered migration functions) and conflict rules.
- Neutral: AsyncStorage stays for tiny preferences (theme, last tab).
- Follow-ups: migration tests from the v0 blob; conflict rules per field (see the sync note).

## Validation
Enforced by: lint rule banning `expo-sqlite` imports outside `src/features/*/data/`.
Check-in p95 under 50 ms on the reference low-end Android device. Revisit 2027-06-01.
```

Related reading: [[Offline-first and Sync]], [[Sync and Conflict Resolution as Architecture]], [[Template - Expo Mobile App]].

### Worked example: Godot game — save format

Not run — check before use.
```markdown
# ADR-0002: Save games as versioned JSON written by a SaveService, not by serialising nodes

- **Status:** Accepted
- **Date:** 2026-12-01
- **Tags:** saves, godot

## Context
- Early prototype used `ResourceSaver` on whole scene resources. Renaming a node or moving a script
  broke old saves, and loading a `.tres` from an untrusted source can run embedded scripts
  (Godot resources may reference scripts), so shared saves are a risk.
- We want saves players can back up, that survive refactors, and that we can migrate.

## Options considered
1. Keep resource saving — zero effort; brittle; unsafe for shared files.
2. Versioned JSON from plain data dictionaries via one SaveService — safe, diffable; we write
   to/from-dict code per system.
3. Binary custom format — smallest; hardest to debug and migrate.

## Decision
We will save a JSON document `{ "version": N, "systems": { ... } }` built from each system's
`to_save_data()`; nodes never write themselves. Loading runs ordered migrations up to the current version.

## Consequences
- Good: refactors do not break saves; migrations are testable; player files are inspectable.
- Bad: each saveable system needs explicit to/from code (more lines).
- Follow-ups: a test that loads every fixture save in `tests/saves/` after each release.

## Validation
Enforced by: `tests/test_save_fixtures.gd` loads all fixture saves on CI.
```

The "untrusted resource can run scripts" concern is widely discussed for Godot; check the current engine docs and the engine version in use (**unverified** for Godot 4.5+). See [[Save Systems and Settings Menus]].

## Asking an AI to draft or respect ADRs

**Instruction block for the repo's agent file** ([[CLAUDE.md and AGENTS.md Templates per Project Type]]):

```markdown
## Decisions (docs/adr/)
- Before any structural change (new folder, new dependency, new storage, new framework, new process,
  changing how modules talk), read docs/adr/README.md and every Accepted ADR it lists for that area.
- Never contradict an Accepted ADR. If a task seems to need it, stop and draft a new ADR in
  docs/adr/ with Status: Proposed that supersedes it, and explain why in your reply.
- When you make a structural choice that no ADR covers, draft a Proposed ADR with at least two options
  plus "do nothing", and the check that will enforce it.
- Do not edit the body of an Accepted ADR. Only its status line may change.
- Run `python tools/lint_adrs.py docs/adr` after touching the folder.
```

**Prompt for drafting an ADR from a design chat:**

```text
Draft ADR-NNNN in our template (Status: Proposed). Use only facts stated in this conversation or in
files you have read; for any version, price, limit or licence term you are not sure of, write
"UNVERIFIED:" in front of it. Include "do nothing" as an option, the same criteria for every option,
the strongest case for each losing option, good and bad consequences, and one automated check plus
one review trigger in Validation. Keep the Decision to two sentences starting with "We will".
```

### Common AI mistakes with ADRs

| Mistake | Why it happens | Guard |
|---|---|---|
| Silently undoing a decision ("I replaced the custom wrapper with EF Core for simplicity") | The agent optimises for the task, not the history | Instruction block above; ADR number in the check's failure message |
| Inventing facts in Context (wrong versions, made-up benchmarks) | Plausible filler | "UNVERIFIED:" prefix rule; human re-check of Context |
| Editing an accepted ADR to match new code | Seems tidy | Linter + rule "only the status line may change" |
| One-option ADRs | Justifying a choice already made | Linter could count `Option` rows; reviewer rejects |
| ADRs for trivial choices | Over-applying the instruction | "Costly to reverse or affects quality attributes" test in the instructions |

## Pitfalls

- **Writing ADRs after the fact** from memory: the rejected options and real constraints are lost.
- **Editing accepted ADRs** to match the current code. Supersede instead.
- **Essays.** Over a page means the context belongs elsewhere.
- **ADRs for everything**, so nobody reads them. Keep them for costly or quality-affecting decisions.
- **No consequences section**, so nobody knows what follow-ups were promised.
- **Unlinked ADRs** that no code comment or README points to.
- **Only recording "yes" decisions.** Rejected ADRs stop the same debate next year.
- **Decisions with no enforcement.** Fix: name a check in Validation and put the ADR number in its failure message.
- **Stale facts in Context** (old prices, old limits) treated as current by later readers. Fix: date every fact; the ADR records what was true then, so new decisions must re-check.
- **Numbering collisions on parallel branches** (two ADR-0012s). Fix: renumber at merge time; the linter catches duplicates by filename.

## Checklist

- [ ] `docs/adr/0000-record-architecture-decisions.md` exists.
- [ ] Each ADR has status, date, context, options (including "do nothing"), decision, consequences, validation.
- [ ] Superseded ADRs link forward; new ones link back.
- [ ] The README or project note has a decisions index.
- [ ] Surprising code links to its ADR.
- [ ] Release checklist includes "any undocumented big decisions?".
- [ ] Assistant instructions point at the ADR folder.

## Quick reference

| Status | Meaning |
|---|---|
| Proposed | Under discussion; not binding |
| Accepted | Binding; immutable except status/links |
| Rejected | Considered and declined; keep |
| Deprecated | No longer relevant (feature removed) |
| Superseded by ADR-NNNN | Replaced; follow the link |

## FAQ

**Is an ADR worth it for a solo developer?**
Yes, mainly for future you and for AI assistants that have no memory of why things are the way they are. Ten minutes per costly decision is cheap next to re-debating it in six months.

**How many ADRs does a small app have?**
Typically 5–15 over its life: framework, layout, storage, updater, licensing, telemetry, plus a few supersedes. Dozens usually means local choices are being recorded.

**Can I edit an accepted ADR?**
Only to fix typos or change its status to Superseded/Deprecated. Any change to the decision is a new ADR that links back, as in the worked example.

**Where do decisions that span projects go?**
In a shared notes vault, with a pointer from each repo's `docs/adr/`. Worked example 3 shows the pattern; the vault note is the source of truth.

**What's the difference between an ADR and a spec?**
A spec says what to build; an ADR says why a structural choice was made and what it costs. A feature spec ([[One-Page Spec Template]]) can link to ADRs it depends on.

**Should rejected proposals be kept?**
Yes, with status Rejected and the reason. "We looked at MediatR and said no because…" saves the next debate.

**How do I make Claude or another assistant follow ADRs?**
List `docs/adr/` in the instructions file, ask it to read accepted ADRs before planning, and require a proposed superseding ADR instead of silently diverging. See [[Working with AI Coding Assistants]].

**Do I need a tool like adr-tools or log4brains?**
No. A folder, a numbered filename and a template are enough; tools only help with numbering and a rendered index. Their maintenance status is **unverified**.

**How do ADRs relate to `AGENTS.md` / `CLAUDE.md` rules?**
The agent file holds short, current rules ("player data only through DataService"). The ADR holds the reasoning and the date. Each rule in the agent file can end with "(ADR-0009)" so the agent can read why when a task pushes against it.

**What is a fitness function?**
An automated check that a quality or structural decision still holds: an architecture test, a dependency rule, a performance threshold. Linking ADRs to fitness functions is what keeps decisions true as the codebase grows.

**Should a Discord bot or a game jam project have ADRs?**
A jam game, no; write a three-line decision log in the README instead. A bot others depend on, yes for the library, database and hosting choices, since those are the ones that hurt to reverse at scale ([[Discord Bot Architecture and Scaling]]).

## Unverified / changes fast

- `adr-tools`, `log4brains` and MADR current maintenance status.
- *(Added 2026-12-01)* expo-sqlite API details and Godot resource-script loading behaviour in the new worked examples; the lockfile formats parsed by `check_banned_deps.py` (pnpm lockfile key syntax differs between lockfile versions).
- Velopack status and features in worked example 3; SQLCipher packaging details in example 2.

## Real-world references

- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe's dated API versions and Shopify's modular monolith are decisions written down and enforced for years.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — Bitwarden's public whitepaper is an ADR set for a password manager, in effect.
- [[Reference Repos - Roblox and Luau]] — ProfileStore, the library chosen in the worked example.
- Michael Nygard, "Documenting Architecture Decisions" (2011) — https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- Martin Fowler, "Architecture Decision Record" — https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html
- ADR GitHub organisation (templates, MADR, tooling list) — https://adr.github.io/

## Sources

- https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html — ADR overview and Nygard origin.
- https://doc.wikimedia.org/codex/v0.1.0/adrs/overview.html — an ADR practice in a real project.
- https://gist.github.com/DmytroLitvinov/8cae5975248ad43e12012e05cad78432 — template with status variants.
- https://www.jimmybogard.com/automapper-and-mediatr-commercial-editions-launch-today/ — facts in worked example 1.
- The Y-statement format is from Olaf Zimmermann's writing on architectural decisions (from memory).

## Related

- [[Architecture Styles for Small Apps]] — usually ADR-0001
- [[Modularity and Dependency Management]] — dependency decisions
- [[Documentation for Solo Products]] · [[One-Page Spec Template]]
- [[Working with AI Coding Assistants]] — making assistants respect decisions
- [[Architecture Anti-Patterns Checklist]] — "decisions only in your head"
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] — where the ADR rule goes
- [[Offline-first and Sync]] · [[Save Systems and Settings Menus]] — topics of the new worked examples
- [[Software Architecture MOC]]
