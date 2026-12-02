---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, code-review, ai]
source: claude-chat
cssclasses: [sec-testing]
type: checklist
summary: "Get the benefits of code review without a team: PRs to yourself with a template and branch rules, a self-review ritual and checklist (desktop, web, Roblox, security, performance, dependencies), reviewing AI-written code, and using AI reviewers as a sceptical second reader."
use-when: ["reviewing your own pull request before merging", "an AI assistant wrote a large change and you need to check it", "a dependency bump or lockfile change needs reviewing", "setting up branch protection and a PR template on a solo repo", "asking an AI to review a diff and wanting useful findings"]
stack: [git, github, csharp, typescript, luau]
level: beginner
verified: 2026-11-27
---

# Code Review for a Solo Developer

> [!summary] TL;DR
> - **Work in PRs even alone.** The diff view and a written PR description switch you from author to reviewer. Require CI to pass on `main`.
> - **Self-review ritual:** take a break, read the diff top to bottom in the PR view, run the checklist, run the changed flow by hand including one failure path, write down the risk.
> - **Review dependency bumps, lockfiles and build files as carefully as code.** The FluentAssertions licence change and Moq's SponsorLink both arrived as ordinary version bumps.
> - **AI review is a sceptical second reader, never an approver.** Give context, ask about specific bug classes, verify every finding, never paste secrets or customer data.
> - **AI-written code gets the same review as yours, plus more:** check it didn't weaken tests, invent APIs or widen scope.

## Use this note when

- You're about to merge your own change.
- An AI assistant produced a diff you didn't write line by line.
- Dependabot or Renovate opened a PR.
- You're setting up a new repo's review rules.
- **Read instead:** per-stack security checks → [[Secure Coding Quick Checks by Stack]] (and the deeper [[Security Code Review Checklist - Apps That Hold Secrets]] for apps that store secrets); automated checks → [[Static Analysis and Nullable Reference Types]]; branching and commits → [[Git and GitHub Workflow for a Solo Dev]]; AI workflow in general → [[AI Coding Assistant Workflow]] and [[Working with AI Coding Assistants]].

With no teammates, nobody catches the bug you were too close to see. You can still get most of the benefit of code review by combining three things: **a self-review ritual**, **automated reviewers** (analyzers and CI), and **AI review used as a sceptical second reader**.

## Work in pull requests, even alone

- Do every change on a branch and open a PR to `main`, even though you'll merge it yourself.
- The PR diff view makes you **read your change as a reviewer** rather than as its author.
- Branch protection on `main`: require the CI checks to pass. You can allow yourself to merge without an approval.
- Squash-merge with a message that explains *why*. It becomes your changelog source ([[Versioning, Changelogs and Release Notes]]).
- Keep PRs small. A rough personal limit: under about 400 changed lines, excluding snapshots and generated files. Big diffs get skimmed, not reviewed.

### Set it up once

Not run — check before use.
```powershell
# Create a PR from the current branch with the template filled in your editor
gh pr create --base main --fill-first
# See CI status and the diff without leaving the terminal
gh pr checks
gh pr diff | Out-Host -Paging
# Merge with squash after review
gh pr merge --squash --delete-branch
```

Branch rules: in the repo settings, add a ruleset (or classic branch protection) for `main` that requires status checks (your `tests` workflow) and blocks force pushes. Exact menu names change; look for "Rules" or "Branches" in repository settings (**unverified** 2026 UI).

`.github/pull_request_template.md`:

Not run — check before use.
```markdown
## What and why
<!-- one paragraph: the change and the reason -->

## How I tested it
- [ ] Unit/integration tests added or updated
- [ ] Ran the changed flow by hand, including one failure path
- [ ] Regression test written first (bug fixes)

## Risk
<!-- what could break for users, and how you'd notice -->

## Checklist
- [ ] No secrets, keys or personal data in code, logs, fixtures or snapshots
- [ ] Snapshot diffs read line by line
- [ ] Dependency/lockfile changes reviewed for licence and build-time behaviour
- [ ] Changelog updated if users will notice
```

## The self-review ritual

1. **Take a break first.** Review after lunch, or the next morning for risky changes. A fresh mind catches what a tired one approved.
2. **Read the diff top to bottom in the PR view**, not in your editor.
3. **Run the checklist** below and tick only what applies.
4. **Run the app** and do the changed flow by hand once, including one failure path.
5. **Write the PR description**: what changed, why, how you tested it, and the risk. If you can't explain the risk, you haven't reviewed it.
6. **Read the tests as a sceptic.** Would they fail if the code were wrong? Delete one line of the fix and run them; if they still pass, they don't test the fix. [[Mutation Testing and Code Coverage|Mutation testing]] automates this.

## Self-review checklist

**Correctness**
- [ ] Does it handle empty, null, very large and duplicate inputs?
- [ ] Are error paths tested, or at least run by hand once? Do they show a useful message?
- [ ] Any off-by-one, wrong comparison (`<` vs `<=`), or wrong `StringComparison`?
- [ ] Are a new setting's default and migration both handled ([[Integration Tests with SQLite and Testcontainers]])?
- [ ] Time zones, DST and locale: does it use `TimeProvider` and invariant culture where it should?

**Desktop specifics**
- [ ] UI thread: no blocking calls (`.Result`, `.Wait()`, sync I/O) on it. Background work returns to the UI properly.
- [ ] `async void` only in event handlers, and with a try/catch there.
- [ ] Disposal: event handlers unsubscribed, timers stopped, `IDisposable`s disposed. Long-running tray apps leak through these.
- [ ] DPI, dark mode and high contrast: does the new UI still look right? Is text localisable?
- [ ] Accessibility: names and automation IDs on new controls ([[Accessibility Testing for Windows Apps]]).
- [ ] Works as a standard (non-admin) user and with paths containing spaces or Unicode.
- [ ] Tools that change system state (volume, default device, display, input hooks) restore it on exit and crash; anything that touches game processes stays clear of anti-cheat ([[Anti-Cheat Compatibility Checklist]]).

**Web and backend specifics**
- [ ] Every new endpoint checks authentication and authorisation, not just the UI ([[API Security Hardening Checklist]]).
- [ ] Input validated server-side; queries parameterised.
- [ ] New config or secrets come from environment/secret store, with placeholders in the repo.
- [ ] Database migration reversible or at least safe to run twice.

**Roblox specifics**
- [ ] The server validates every RemoteEvent/RemoteFunction argument; the client is never trusted ([[Client-Server Architecture and Remote Security]]).
- [ ] DataStore writes use retries and session locking; no data written on every heartbeat ([[DataStores, Session Locking and ProfileStore]]).
- [ ] Purchases: `ProcessReceipt` grants exactly once and returns the right decision.

**Security and privacy**
- [ ] No secrets, keys or tokens in code, logs, crash reports or test fixtures.
- [ ] Logs don't contain personal data, or it is redacted.
- [ ] Input from files, IPC, the network or the clipboard is validated (consider [[Property-Based Testing and Fuzzing|fuzzing]]).
- [ ] Changes to auth, encryption or secret storage: go through the full [[Security Code Review Checklist - Apps That Hold Secrets]] (its checks apply to any app that holds secrets).

**Performance**
- [ ] No new allocations or LINQ in per-frame or polling paths ([[Benchmarks and Performance Tests]]).
- [ ] No unbounded collections or caches.
- [ ] No N+1 queries in new data access.

**Tests and maintenance**
- [ ] Tests for the new behaviour, plus a regression test if this is a bug fix.
- [ ] Snapshot changes reviewed line by line ([[Snapshot Testing with Verify]]).
- [ ] No commented-out code, stray `TODO` without an issue, or leftover debugging code.
- [ ] Changelog or release notes updated if users will notice the change.

**Dependencies (review these as carefully as code)**
- [ ] Any new or updated package: check its licence, maintainer and what it does at build time. The FluentAssertions licence change and Moq's SponsorLink episode both showed up as ordinary version bumps ([[Unit Testing in .NET]], [[Test Doubles Mocking and OS Seams]]).
- [ ] Lockfiles (`packages.lock.json`, `Cargo.lock`, `package-lock.json`, `wally.lock`): is the change only what you expected?
- [ ] Changes to `.csproj` and build scripts: new targets, post-build steps or signing changes?
- [ ] GitHub Actions: new actions pinned to a commit SHA; permissions not widened ([[Secure Auto-Update and Supply-Chain Safety]]).

## Reviewing a dependency PR in five minutes

1. Read the package's release notes between the old and new version. Look for "licence", "telemetry", "breaking".
2. Check the licence on NuGet/npm/crates.io for the new version.
3. Look at the lockfile diff: did only that package (and expected transitive ones) change?
4. For build-time packages (analyzers, source generators, MSBuild tasks, npm `postinstall`), be extra careful: they run code on your machine and in CI.
5. CI green is necessary, not sufficient.

## Reviewing AI-written code

AI assistants write a lot of plausible code fast. Extra checks on top of the normal checklist:

- [ ] **Scope:** did it change only what you asked? Unrelated "improvements" hide bugs.
- [ ] **Tests weren't weakened:** no deleted assertions, loosened expectations, new `Skip`, or snapshots re-accepted without reason.
- [ ] **APIs exist:** method names, package names and config options are real (invented APIs compile-fail, but invented *config keys* silently do nothing).
- [ ] **No new dependencies** you didn't ask for; if there are, review them as above.
- [ ] **Error handling isn't swallowed:** no empty `catch` that hides failures.
- [ ] **Security code** (crypto, auth, licence checks) read line by line by you.
- [ ] You can explain every line. If you can't, ask the assistant to explain it, then decide.

## AI-assisted review

AI reviewers (Claude Code, GitHub Copilot code review and similar) are good at spotting missed null checks, inconsistent error handling, resource leaks, racy async code and edge cases. They're bad at knowing your product's intent, and they **state wrong things with confidence**. Use them as a second reader, never as an approver.

### How to get useful AI reviews

1. **Give context**: what the change is for, which files matter, and what you're worried about.
2. **Ask for specific classes of bugs** rather than "review this":

Not run — check before use.
```text
Review this diff for a WPF tray app (.NET 10, CommunityToolkit.Mvvm).
Focus only on:
1. UI-thread violations and async deadlocks
2. Event handler or timer leaks (the app runs for days)
3. Exceptions that would crash the app instead of showing an error
4. Edge cases in HotkeyParser.Parse (empty, unknown keys, duplicate modifiers)
For each finding give file, line, why it's a bug, and a minimal fix.
Say "no finding" for a category if you find nothing. Don't comment on style.
```

A Roblox variant:

Not run — check before use.
```text
Review this Luau diff for a Roblox game. Focus only on:
1. RemoteEvent handlers that trust client data (amounts, item ids, positions)
2. DataStore calls without pcall/retry or that could run too often
3. ProcessReceipt paths that could grant twice or never
4. Connections that are never disconnected (memory leaks per player)
File, line, why, minimal fix. "No finding" per category if none.
```

3. **Verify every finding** by reading the code, and ideally write a failing test for it. If you can't reproduce a "bug", don't "fix" it.
4. **Ask it to argue the other side**: "What would make this change unsafe to ship?"
5. Use it to **generate test ideas**: "List inputs that might break this parser". Then you write the tests.
6. **Run it twice on risky diffs** with different focus lists; findings that show up in both are more likely real.

### Rules for AI review

- **Never paste secrets, customer data, crash dumps with user data, or licence keys** into a prompt.
- Check your AI tool's data-use settings for proprietary code before sending a commercial codebase.
- Don't accept large AI-written rewrites in a review step. Small, understood fixes only.
- Security-critical code (crypto, licence checks) still needs your own line-by-line review against the checklist.

## Review cadence beyond PRs

| When | What |
|---|---|
| Every PR | Self-review ritual + checklist + CI + optional AI pass |
| Before each release | Read the full diff since the last tag (`git diff v1.4.0..HEAD --stat`, then the risky files) |
| Monthly | Dependency review, analyzer warning count, flaky-test list (`qa/flaky.md`), open `TODO`s |
| Yearly, or before a big launch | Consider a paid external review for security-critical products (anything that stores secrets or payments) |

Release-diff commands:

Not run — check before use.
```powershell
git diff v1.4.0..HEAD --stat                          # what changed, by file
git diff v1.4.0..HEAD -- src/MyApp.Core/Billing/      # read the risky areas in full
git log v1.4.0..HEAD --oneline --no-merges            # changelog source
git diff v1.4.0..HEAD -- '*.csproj' 'Directory.*.props' '.github/**'   # build and CI changes
```

## Review the evidence, not just the diff

When an AI agent opened the PR, the description usually says "all tests pass". Review that claim before the code:

1. **Does the PR include a verification block** (acceptance check, red-before, green-after, full suite, real-app run, not-verified list; template in [[Solo Developer Testing Strategy]])? If not, send it back.
2. **Does CI agree?** The CI run for the head commit must show the same test counts. A local "47 passed" against a CI "45 passed, 2 skipped" means something was skipped.
3. **Did the new tests ever fail?** Check out the PR, revert only the production change (`git checkout main -- src/`), run the new tests: they must fail. If they pass without the fix, they don't test the fix.
4. **What isn't verified?** Anything on the "not verified" list becomes your manual check before merge, or a follow-up issue.

Not run — check before use.
```powershell
# Prove the new tests fail without the fix (run on the PR branch)
git stash -u                                   # keep local work safe
git checkout main -- src/                      # production code from main, tests from the PR
dotnet test --filter-not-trait "Category=UI"   # or: npx vitest run / pytest -q
git checkout HEAD -- src/                      # restore the PR's production code
git stash pop
```

Add a "Verification" section to the PR template so every PR, human or AI, carries the same evidence:

Not run — check before use.
```markdown
## Verification
- [ ] New/changed tests fail without the production change (how checked: ...)
- [ ] Full suite green locally: `<summary line>`; CI green for this commit
- [ ] Ran the real app/bot/game: <what, where, screenshot or log>
- Not verified: <list or "none">
```

## Product-specific review checks

The general checklist above applies everywhere. These are the extra lines per product type that reviews most often miss:

| Product | Extra review lines |
|---|---|
| Discord bot | New gateway intents (privileged ones need approval in the developer portal and may stop the bot starting); permission integers in invite links widened; replies that should be ephemeral; no token or webhook URL in code or logs ([[Discord Bot Security, Permissions and Abuse Prevention]]) |
| Browser extension | `manifest.json` diff: new `permissions` or `host_permissions` make Chrome disable the extension until users accept the new warning; no remote code; content-script `matches` widened |
| Mobile app | New permission usage strings (iOS `Info.plist`, Android manifest); store privacy labels still accurate; deep-link handlers validate input |
| Roblox game | Every new `RemoteEvent`/`RemoteFunction` handler validates type, range, ownership and rate on the server; no client-trusted prices or damage ([[Testing Roblox Games]]) |
| Unity / Godot game | Scene and prefab diffs are unreadable: review by playing the changed level; check `.meta` files moved with assets; save format version bumped if the save shape changed |
| CLI tool | Exit codes and output format unchanged unless the PR says it's a breaking change; `--help` snapshot diff reviewed |
| Web app / SaaS | New endpoints have an authorisation test for another tenant; migrations are reversible or have a written rollback |
| Desktop app | New P/Invoke or registry writes are restored on exit; installer/update changes tested on a clean VM |

## Decision guide

| Change | Review depth |
|---|---|
| Copy/typo, CSS tweak | Diff read + CI |
| Normal feature | Full ritual + checklist |
| Crypto, auth, licensing, purchases, DataStore | Full ritual + security checklist + next-day re-read + optional AI pass |
| Dependency bump | Five-minute dependency review |
| AI-generated diff over ~100 lines | Full ritual + AI-specific checks; split it if you can't explain it |
| Release | Full diff since last tag |

## Automated reviewers in CI

Let CI do the boring part of review so your reading time goes on logic. A small workflow that runs on every PR:

Not run — check before use.
```yaml
# .github/workflows/pr-review.yml
name: pr-review
on: pull_request
permissions:
  contents: read
  pull-requests: read
jobs:
  guards:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7              # pin to a SHA in real repos
        with: { fetch-depth: 0 }
      - name: Dependency review (licences, known CVEs)
        uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: moderate
          deny-licenses: GPL-3.0, AGPL-3.0     # adjust for what you sell
      - name: Flag risky files for a closer read
        run: |
          base=${{ github.event.pull_request.base.sha }}
          risky=$(git diff --name-only "$base"...HEAD | grep -E '(\.csproj|Directory\..*\.props|packages\.lock\.json|package-lock\.json|Cargo\.lock|wally\.lock|\.github/)' || true)
          if [ -n "$risky" ]; then
            echo "### Build, dependency or CI files changed — review by hand" >> "$GITHUB_STEP_SUMMARY"
            echo "$risky" | sed 's/^/- /' >> "$GITHUB_STEP_SUMMARY"
          fi
      - name: Block licence-bypass and test-skip patterns
        run: |
          base=${{ github.event.pull_request.base.sha }}
          if git diff "$base"...HEAD -U0 | grep -E '^\+' | grep -E 'SponsorshipLicenseIgnored|\[Fact\(Skip|\.Skip\(|test\.skip\(|it\.skip\(' ; then
            echo "::error::PR adds a licence bypass or a skipped test. Justify it in the PR description."
            exit 1
          fi
```

- `dependency-review-action` needs the dependency graph enabled on the repo; on private repos it may need GitHub Advanced Security (**unverified** for 2026 plans).
- The grep guard is crude on purpose: it doesn't decide, it forces you to look.
- `Verify_SponsorshipLicenseIgnored` is in the list because Verify 33.x fails the build without a sponsorship property, and the quickest "fix" an assistant can find is the property that declares you're in breach ([[Snapshot Testing with Verify]]).

## Worked example

**Target: an AI-written PR for the vault parser** (the C# library that reads an Obsidian-style Markdown vault's frontmatter and `[[wikilinks]]`). The brief was: "Support aliased links like `[[Note|label]]` and add tests." The assistant opened a PR with 240 changed lines.

**Step 1 — read the PR description and file list before the code.**

Not run — check before use.
```powershell
gh pr view 42
gh pr diff 42 --name-only
```

The file list shows: `NoteParser.cs`, `NoteParserTests.cs`, `VaultTools.Core.Tests.csproj`, `Directory.Packages.props`, and `NoteParser.ExtractLinks.verified.txt`. Three of those five weren't needed for the brief. That's the first finding: **scope**.

**Step 2 — dependency and build files first** (they run code on your machine).

Not run — check before use.
```powershell
gh pr diff 42 -- Directory.Packages.props tests/VaultTools.Core.Tests/VaultTools.Core.Tests.csproj
```

The diff bumps `Verify.XunitV3` from 32.0.1 to 33.7.3 and adds `<Verify_SponsorshipLicenseIgnored>true</Verify_SponsorshipLicenseIgnored>` to the test csproj. The assistant hit `SponsorCheck error SC021` and silenced it. **Reject that part**: either stay on 32.0.1 or set the sponsorship/exemption property that honestly applies. Also check `packages.lock.json`: only Verify and its transitive packages should move.

**Step 3 — tests before code.** Read the test diff as a sceptic:

| What you see | Verdict |
|---|---|
| New theory `Extracts_alias_target` with `[[B\|label]]` → `B` | Good, matches the brief |
| Existing test `Stops_at_unclosed_link` changed from `Assert.Empty` to `Assert.NotNull` | **Weakened test.** Ask why; likely the new code now returns a partial link for `[[B` |
| `.verified.txt` snapshot re-accepted with one extra link in it | Read it: the extra link is `label]] and [[C` — a parsing bug was approved into the snapshot |

**Step 4 — the code.** The new alias handling uses `inner.Split('|')[0]` (fine) but the loop now advances `i = close + 1` instead of `close + 2`, so `]]` followed directly by `[[` mis-parses. That explains the bad snapshot. Write the failing test first, then ask for (or make) the fix:

Not run — check before use.
```csharp
[Fact]
public void Adjacent_links_parse_separately() =>
    Assert.Equal(["A", "B"], NoteParser.ExtractLinks("[[A|x]][[B]]"));
```

**Step 5 — run the changed flow by hand once.** Point the parser at the real vault and compare link counts before and after the PR:

Not run — check before use.
```powershell
git switch main;  dotnet run --project tools/VaultTools.Cli -- links "C:\path\to\vault" --count > before.txt
git switch pr-42; dotnet run --project tools/VaultTools.Cli -- links "C:\path\to\vault" --count > after.txt
Compare-Object (Get-Content before.txt) (Get-Content after.txt)
```

Notes whose link count *dropped* are the regressions to read; notes that gained links should all contain an alias.

**Step 6 — an AI second reader, focused.** Paste only the parser diff (no vault content, which is personal) with a focused prompt: "Find inputs where `ExtractLinks` returns a wrong target: nested brackets, `|` in headings, `]]` at end of file, empty alias, CRLF. File, line, why, minimal fix. Say no finding if none." Verify each finding with a test before changing code.

**Step 7 — write the risk in the PR and decide.** "Risk: links silently dropped from the graph. Mitigation: adjacent-link and alias tests, link-count diff on the real vault, Stryker on `NoteParser.cs` ([[Mutation Testing and Code Coverage]])." Request changes for the licence bypass and the weakened test; merge only after both are reverted and the new tests pass.

What this example shows: three of the four real problems (licence bypass, weakened test, wrong snapshot) were outside the code the brief was about. Review the file list and the tests first.

### Second worked example: reviewing a Roblox trading PR

**Target:** a PR (AI-written) adds player-to-player trading to a Roblox simulator: a `TradeRemote` RemoteEvent, a client UI, and a server module that swaps pets between inventories. The description says "tested in Studio, works".

**Read order** (from the FAQ: file list, build/config, tests, code):

1. **File list.** `ServerScriptService/Trade.server.luau`, `ReplicatedStorage/TradeRemote`, `StarterGui/TradeUI`, and a change to `DataService.luau` that the brief didn't mention. Flag the `DataService` change for a closer look.
2. **Tests.** One Jest-Lua spec: "trade swaps two pets". No hostile-input spec, no spec for a player leaving mid-trade.
3. **Server handler.** The handler accepts `(player, targetUserId, myPetIds, theirPetIds)` and swaps them after the other player clicks Accept. Findings:
   - It checks `myPetIds` belong to the sender, but **not** that `theirPetIds` still belong to the target at accept time. A target can trade away the pet in another trade first, then accept: duplication.
   - No type checks: a table of 10,000 IDs or a string instead of a table reaches the loop.
   - No rate limit: spamming trade requests floods the target's UI.
   - The `DataService` change adds `SetInventory(player, inv)` that overwrites without a version check: two saves in flight can lose items ([[DataStores, Session Locking and ProfileStore]]).
4. **Evidence check.** "Tested in Studio" with one player can't exercise a two-player trade. Ask for a multi-client test (Studio's local server with 2 players) and specs for the failures above.

**Outcome:** the PR goes back with four requested changes, each with the spec that must be added:

| Finding | Required spec |
|---|---|
| Ownership not re-checked at accept | "accept fails if target no longer owns a pet" |
| No input validation | "rejects non-table, oversized and duplicate ID lists" |
| No rate limit | "ignores more than 1 trade request per 3 s per player" |
| Inventory overwrite | Use the existing atomic update path; spec "two concurrent trades can't duplicate a pet" with the fake DataStore's concurrency mode |

Merge only after the specs exist, fail on the original code (checked by reverting the server module), and pass on the fix. See [[Client-Server Architecture and Remote Security]], [[Trading System Walkthrough]] and the remote-validation section of [[Testing Roblox Games]].

## Pitfalls

- **Merging straight after writing.** You see what you meant, not what you wrote. Fix: break first.
- **Huge PRs.** Skimmed. Fix: split; under ~400 lines.
- **"CI is green" as review.** CI only checks what tests cover. Fix: read the diff.
- **Trusting AI findings blindly.** Some are wrong. Fix: verify or reproduce each.
- **Ignoring lockfiles.** Supply-chain changes hide there. Fix: read them.
- **Reviewing in the editor.** You fall back into author mode. Fix: PR view.

- **Reviewing the code but not the claim.** "All tests pass" from an agent isn't evidence. Fix: compare against CI counts and check new tests fail without the fix.
- **Approving manifest or permission changes as "just config".** In extensions and bots they change what users are asked to trust. Fix: the product-specific lines above.
- **Reviewing game scenes by reading YAML.** Fix: play the change.

### Common AI mistakes when acting as reviewer

| Mistake | Fix |
|---|---|
| Long lists of style nits that bury one real bug | Ask for findings ranked by severity, bugs and security only |
| "Looks good" with no specific checks named | Ask which bug classes were checked and how |
| Suggesting fixes that change behaviour beyond the PR | One finding = one minimal fix suggestion |
| Inventing an API in a suggested fix | Compile or run the suggestion before accepting it |
| Reviewing only the files it was shown | Give it the full file list and the PR description |

## Checklist

- [ ] Branch rule on `main` requires CI
- [ ] PR template in `.github/`
- [ ] Self-review ritual done, risk written down
- [ ] Dependency and lockfile changes reviewed
- [ ] AI-written code checked for scope, weakened tests and invented APIs
- [ ] No secrets or personal data in any prompt sent for review
- [ ] PR guard workflow flags build/lockfile changes, licence bypasses and new skipped tests

- [ ] PR has a Verification section; claimed counts match CI
- [ ] New tests shown to fail without the production change
- [ ] Product-specific review lines checked (permissions, remotes, manifests, intents, migrations)

### What great looks like

- Every merged PR has a description with what, why, risk and verification evidence.
- Every bug-fix PR contains a test that fails on `main`.
- Permission, manifest, intent and dependency changes are called out in the PR title or description, never buried.
- AI review findings are each confirmed or rejected with a reason in the PR thread.

## FAQ

**Is opening PRs to myself worth the overhead?** Yes. The PR view, the written risk and required CI checks are most of what a reviewer gives you, for a minute of effort per change.

**How big should a PR be?** Under about 400 changed lines, excluding snapshots and generated files. Split AI-written changes that are bigger than you can explain.

**Can an AI approve my PR?** No. Use it as a second reader with a focused prompt, verify each finding with a test, and approve yourself ([[Reviewing AI-Generated Code Checklist]]).

**What should I read first in an AI-written diff?** The file list, then dependency and build files, then tests, then code. The worked example found three of four problems outside the code the brief was about.

**How do I review a Dependabot PR quickly?** Release notes between versions (licence, telemetry, breaking), the licence on the registry, the lockfile diff, extra care for build-time packages. See [[Dependency and Supply-Chain Hygiene]].

**A build broke after a package bump and the fix is a single property — accept it?** Only if you understand what the property does. Verify 33's `Verify_SponsorshipLicenseIgnored` makes the build pass by declaring a licence breach ([[Snapshot Testing with Verify]]).

**How do I know my tests actually test the change?** Delete or break one line of the fix and rerun; if nothing fails, the tests don't cover it. Stryker automates this ([[Mutation Testing and Code Coverage]]).

**When should I pay for an external review?** Before launching security-critical products (a 2FA authenticator, anything handling payments), or after a security incident ([[Security Code Review Checklist - Apps That Hold Secrets]]).

**What does a release review add over PR reviews?** It catches interactions between changes and anything merged in a hurry: read `git diff <last tag>..HEAD` for risky folders and build files ([[Release Readiness Checklist - Any App]]).

**How do I check an agent's "all tests pass" claim?** Compare with the CI run for the same commit, then revert only the production code and confirm the new tests fail.

**What should I check in a browser extension or Discord bot PR that a normal review misses?** Permission and manifest changes (extensions), gateway intents and invite permission integers (bots): they change what users must trust and can break installs.

## Unverified / changes fast

- GitHub repository rules UI names in 2026; `gh pr create --fill-first` flag.
- `actions/dependency-review-action` major version and its availability on private repos without Advanced Security.
- Features and data-use terms of AI review tools change often; check before sending commercial code.

- Chrome's behaviour when an update adds permissions (extension disabled until accepted) and Discord's privileged-intent rules are from memory, not re-checked on 2026-12-01.

## Real-world references

- [[Reviewing AI-Generated Code Checklist]] — the longer AI-specific review list this note summarises.
- [[Definition of Done Checklists per App Type]] and [[Release Readiness Checklist - Any App]] — what "done" means before you merge or tag.
- [[Git Conventions and Templates]] — PR template, branch naming and commit conventions.
- [[Dependency and Supply-Chain Hygiene]] — how to judge a dependency bump.
- [[Postmortems - Supply Chain and Update Failures]] — real incidents that arrived through dependency and build changes.
- [[Reference Repos - Windows Desktop Apps]] — open-source projects whose PR templates and review rules are worth copying.
- GitHub docs on rulesets — https://docs.github.com/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets
- Google's engineering practices: code review guide — https://google.github.io/eng-practices/review/

## Sources

- Local build check 2026-11-28: Verify 33.x `SponsorCheck error SC021` and the `Verify_SponsorshipLicenseIgnored` property (see [[Snapshot Testing with Verify]]).
- https://cli.github.com/manual/gh_pr_create — `gh pr` commands (from memory, not re-fetched 2026-11)
- https://docs.github.com/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets — rulesets (from memory, not re-fetched 2026-11)
- https://docs.github.com/communities/using-templates-to-encourage-useful-issues-and-pull-requests/creating-a-pull-request-template-for-your-repository — PR templates (from memory)
- The FluentAssertions and Moq dependency episodes are sourced in [[Unit Testing in .NET]] and [[Test Doubles Mocking and OS Seams]].

- https://developer.chrome.com/docs/extensions/develop/concepts/permission-warnings — permission warnings on update (from memory, not re-fetched 2026-12-01)
- https://discord.com/developers/docs/events/gateway#privileged-intents — privileged intents (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Security Code Review Checklist - Apps That Hold Secrets]]
- [[Static Analysis and Nullable Reference Types]] · [[Mutation Testing and Code Coverage]]
- [[Git and GitHub Workflow for a Solo Dev]] · [[AI Coding Assistant Workflow]] · [[Working with AI Coding Assistants]]
- [[Reading Other People's Code]] · [[Architecture Anti-Patterns Checklist]]

- [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Client-Server Architecture and Remote Security]] · [[Browser Extensions Build Guide]]
