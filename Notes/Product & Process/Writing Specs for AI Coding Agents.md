---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [software, process, ai-coding, spec]
source: claude-chat
cssclasses: [sec-product]
type: template
summary: "How to brief Claude Code (or any coding agent) from a spec: repo layout (SPEC, PLAN, TASKS), a CLAUDE.md / AGENTS.md template, path-scoped rules, task briefs with acceptance tests, hooks that enforce the spec, a spec quality bar an AI can self-check, and filled examples for a desktop app, website, Roblox game, Discord bot and CLI."
use-when: ["handing a new app, website, tool or game to Claude Code", "writing CLAUDE.md or AGENTS.md for a project", "turning a one-page spec into agent tasks", "writing acceptance tests an agent can run", "an agent keeps building the wrong thing or over-building"]
stack: [claude-code, ai-agents]
level: intermediate
---

# Writing Specs for AI Coding Agents

> [!summary] TL;DR
> - Agents build exactly what the words say and guess the rest. **The spec removes the guessing**: problem, scope, Won't list, acceptance criteria, constraints, verification commands.
> - Keep three files in the repo: **`SPEC.md`** (what and why), **`PLAN.md`** (how, agent-written, you approve), **`TASKS.md`** (ordered slices with checkboxes). Plus **`CLAUDE.md`** / **`AGENTS.md`** for standing rules.
> - Every task brief has: goal, links, **acceptance tests**, constraints (files, deps), **verification commands**, and "plan first, don't edit yet".
> - Write acceptance criteria in **Given/When/Then** or **EARS**, and where possible as **real tests the agent must make pass**.
> - Spec-driven tools (GitHub **Spec Kit**: specify → plan → tasks → implement; AWS **Kiro**: requirements in EARS → design → tasks) formalise the same idea. You can do it by hand with the templates below.

## Use this note when
- You're about to start a project with Claude Code doing most of the typing.
- You want a reusable `CLAUDE.md` for a new repo.
- An agent produced something plausible but wrong, and you want the brief to be tighter next time.

Read something else if: you want the overall loop and review checklist → [[Working with AI Coding Assistants]]; you want daily Claude Code habits, modes and hooks → [[AI Coding Assistant Workflow]]; you're writing the human product spec first → [[One-Page Spec Template]].

## Why agents need a different kind of spec

| A human teammate… | An agent… |
|---|---|
| Asks when unsure | Usually guesses and keeps going |
| Remembers last week | Starts each session fresh (except memory files) |
| Knows "keep it simple" means for *this* project | Adds layers, config and abstractions by default |
| Checks it in the app | Only checks what you tell it to run |
| Knows your Won't list | Builds tempting extras unless told not to |

So an agent spec must be **explicit about boundaries** (files, dependencies, Won't), **explicit about done** (tests, commands), and **short enough to fit** in context alongside the code.

## Repo layout

```text
repo/
├─ CLAUDE.md            ← standing rules for every session (or AGENTS.md)
├─ docs/
│  ├─ SPEC.md           ← product/feature spec (from the one-page template)
│  ├─ PLAN.md           ← technical plan, written by agent, approved by you
│  ├─ TASKS.md          ← ordered slices with checkboxes
│  ├─ DECISIONS.md      ← one line per decision with a date (or ADRs)
│  └─ NEXT.md           ← session handoff: done / left / gotchas
├─ tests/
│  └─ acceptance/       ← tests that encode the spec's acceptance criteria
└─ CHANGELOG.md
```

For bigger projects, use one folder per feature: `docs/specs/003-shared-lists/` with its own `spec.md`, `plan.md`, `tasks.md` (Spec Kit uses a similar per-feature layout). Decision records: [[Architecture Decision Records]].

## CLAUDE.md / AGENTS.md template

Anthropic's guidance: the file is read at the start of every conversation, should hold commands, style and workflow rules, should stay short, and should be pruned and tested like code. `/init` generates a starter. Claude Code reads `AGENTS.md` when no `CLAUDE.md` exists (v2.1.277+, per the memory docs checked 2026-12-01; see "Scoping instructions" below).

```markdown
# <Project name> — notes for AI coding agents

## What this is
<One sentence promise.> Spec: docs/SPEC.md. Current slice: see docs/TASKS.md (first unchecked).

## Stack
- C# 13 / .NET 9, WPF, CommunityToolkit.Mvvm  (example — replace)
- Tests: xUnit + Verify
- Target: Windows 10 22H2+ / 11, x64

## Commands
- Build: `dotnet build -c Debug`
- Test: `dotnet test`
- Lint/format: `dotnet format --verify-no-changes`
- Run: `dotnet run --project src/App`

## Workflow
- IMPORTANT: For any change bigger than a one-line fix, explore and write a plan first. Do not edit until I approve.
- Work on ONE task from docs/TASKS.md at a time. Tick it when its acceptance tests pass.
- Before saying "done": run build, test and lint, and paste the output.
- Add a line under "Unreleased" in CHANGELOG.md for user-visible changes.

## Conventions
- MVVM: views have no logic; view models in src/App/ViewModels.
- Errors: return Result<T>, don't throw for expected failures.
- Names: PascalCase types, _camelCase private fields.

## Don'ts
- YOU MUST NOT add NuGet/npm packages without asking.
- No secrets, keys or tokens in code or tests. Use placeholders like YOUR_API_KEY.
- Don't touch src/Legacy/ or installer/ unless the task says so.
- No new abstractions (interfaces, factories, plugins) unless used in 3+ places.
- Don't weaken or delete tests to make them pass.

## Gotchas
- Audio device calls must go through IAudioRouter; never P/Invoke from view models.
- The tray app is single-instance; tests must not start a second instance.
```

Keep it under ~100 lines. Every time you correct the agent twice for the same thing, add a line; every month, delete lines that no longer matter.

## SPEC.md for agents (additions to the one-page spec)

Start from [[One-Page Spec Template]], then add the sections agents need:

```markdown
## Boundaries
- In scope files/folders: src/Rules/, src/Tray/, tests/
- Out of scope: installer, auto-update, telemetry
- Allowed new dependencies: none (ask first)

## Won't (this version) — do not build these even if they seem helpful
- Cloud sync, accounts, per-app volume curves, Bluetooth pairing

## Acceptance criteria (each must map to a test)
- AC1: When a mapped process starts, the app shall route its audio to the rule's device within 2 s.
- AC2: When that process exits, the app shall restore the previous device.
- AC3: If the audio API call fails, then the app shall log the error and leave settings unchanged.
- AC4: The app shall use < 1% CPU when idle (manual check).

## Verification
- Automated: `dotnet test --filter Category=Acceptance`
- Manual: start a media player as a stand-in app; watch the tray tooltip.

## Definition of done (for every task)
- [ ] Acceptance tests for this task pass (output shown)
- [ ] Build + lint clean
- [ ] No files changed outside boundaries
- [ ] CHANGELOG Unreleased updated if user-visible
- [ ] TASKS.md ticked; NEXT.md updated
```

## From spec to plan to tasks

**Step 1 — ask for a plan, not code:**

```text
Read docs/SPEC.md and CLAUDE.md. Explore the code under src/.
Write docs/PLAN.md: approach, files to create/change, data shapes,
how each acceptance criterion will be tested, and risks.
Propose the simplest design that meets the criteria. Do not write code yet.
```

**Step 2 — you review the plan.** Cut layers, check it respects Won't, check each AC has a test. Approve or edit.

**Step 3 — ask for tasks:**

```text
Turn PLAN.md into docs/TASKS.md: an ordered list of vertical slices,
each runnable on its own and finishable in one session, each with the
AC ids it satisfies and its verification command. Riskiest slice first.
```

**Step 4 — one task per session:**

```markdown
## Task brief — T3: route audio on process start
Spec: docs/SPEC.md (AC1, AC3)   Plan: docs/PLAN.md §2
Goal: when a mapped .exe starts, route its audio via IAudioRouter.
Acceptance tests (write first, show them failing):
- ProcessStart_RoutesMappedApp_Within2s
- AudioApiFailure_LeavesSettingsUnchanged_AndLogs
Constraints: only src/Rules/ and tests/; no new packages; use the existing ProcessWatcher.
Verify: `dotnet test --filter "FullyQualifiedName~T3"` then full `dotnet test`. Paste output.
First: explore and propose a short plan for this task. Wait for my OK.
```

## Acceptance tests the agent can run

Turn each criterion into a test **before** the implementation. Ask the agent to show the test failing first; this proves the test checks something.

```csharp
// Illustrative xUnit test (not compiled here) encoding AC3
[Fact, Trait("Category", "Acceptance")]
public async Task AudioApiFailure_LeavesSettingsUnchanged_AndLogs()
{
    var router = new FakeAudioRouter { FailNextCall = true, CurrentDevice = "speakers" };
    var log = new ListLogger();
    var sut = new RuleEngine(router, log, new[] { new Rule("game.exe", "headset") });

    await sut.OnProcessStarted("game.exe");

    Assert.Equal("speakers", router.CurrentDevice);
    Assert.Contains(log.Entries, e => e.Level == LogLevel.Error);
}
```

Where a criterion can't be automated (feel, visuals, "under 1% CPU"), write a **manual check** with exact steps, and ask the agent for a screenshot or measured output. Test approaches: [[Solo Developer Testing Strategy]], [[Test Doubles Mocking and OS Seams]], [[UI Automation for Desktop and Web]].

## Spec-driven development tools (optional)

| Tool | Flow | Notes (checked 2026-11) |
|---|---|---|
| **GitHub Spec Kit** | `specify init` → specify → plan → tasks → implement | Open source, agent-agnostic; works with many agents including Claude Code |
| **Kiro** (AWS) | requirements (user stories + EARS criteria) → design → tasks | Its own IDE/CLI |
| **By hand** | SPEC → PLAN → TASKS files above | No tooling; same discipline |

The tools are templates and prompts around the same loop. For a solo project, by-hand is enough; try Spec Kit if you want the structure enforced.

**Spec Kit command names (re-checked 2026-11-28):** current docs use prefixed slash commands — `/speckit.constitution` (project principles), `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`, plus `/speckit.analyze` to check spec, plan and tasks agree. Older 2025 posts show `/specify`, `/plan`, `/tasks`. The `specify` CLI is installed from the GitHub repo with `uv`/`uvx`. Check the version you install.

## Let the agent interview you first

When the spec is still in your head, have the agent pull it out before it writes anything:

```text
I want to build <one sentence>. Before writing any code or files, interview me
to fill docs/SPEC.md using this structure: problem, promise, users + "not for",
stories (max 5), Must/Should/Could/Won't, acceptance criteria in EARS with ids,
non-functional limits, boundaries (folders, dependencies), verification commands.
Ask one question at a time. Push back if a Must looks too big for <appetite>.
When done, write SPEC.md and list the 3 riskiest assumptions.
```

Then edit the result yourself — especially Won't and appetite, which are judgement calls.

## Anti-patterns in agent specs, and fixes

| Anti-pattern | What the agent does | Fix |
|---|---|---|
| "Build a habit app" | Invents scope, UI, storage, maybe a backend | One slice with ACs and boundaries |
| AC: "should be fast" | Ignores it or adds caching layers | "Apply within 2 s; idle CPU < 1% measured with Task Manager over 60 s" |
| No boundaries | Edits 20 files, renames folders | "Only src/Rules/ and tests/Rules/" |
| No dependency rule | Adds 4 NuGet/npm packages | "No new packages without asking" |
| Spec contradicts CLAUDE.md | Picks one at random | Single source: CLAUDE.md for standing rules, SPEC for this feature |
| Long pasted background | Context fills, quality drops | Link files; paste only the section needed |
| "Use best practices" | Adds patterns you don't use | Name the pattern: "MVVM with CommunityToolkit.Mvvm, no DI container" |
| Hidden hardware assumptions | Code passes tests, fails on real devices | Mark hardware-dependent ACs "manual check on a USB headset + a Bluetooth headset" |

## Keeping SPEC, PLAN and code in sync

Specs drift when decisions happen in chat. Three habits:

1. **Decisions go in files.** When you change scope in a session, ask the agent: "Update SPEC.md Won't and DECISIONS.md with today's decision, dated."
2. **Drift check before each release:**

```text
Compare docs/SPEC.md acceptance criteria with tests/acceptance/ and the code.
For each AC id: covered by which test? passing? Any behaviour in the code that
no AC describes? Any AC with no test? Report as a table; change nothing.
```

3. **Tick TASKS.md in the same commit** as the code that completes the task, so the file is never ahead or behind.

## Filled examples

### Website (landing page with waitlist)

```markdown
Goal: static landing page for <product> with an email waitlist.
Stack: Astro, plain CSS, deployed to Cloudflare Pages. No JS framework.
Boundaries: src/pages/index.astro, src/styles/, public/
Won't: blog, accounts, analytics beyond a privacy-friendly counter.
AC:
- AC1: The page shall score ≥ 95 for Performance and Accessibility in Lighthouse (mobile).
- AC2: When a visitor submits a valid email, the page shall show a thank-you message without reload.
- AC3: If the email is invalid, then the form shall show an inline error and not submit.
- AC4: Layout works at 360, 768 and 1280 px widths with no horizontal scroll.
Verify: `npm run build`, `npx playwright test`, Lighthouse report pasted.
```

### Roblox game slice

```markdown
Goal: coin pickup + server-authoritative coin balance that saves.
Stack: Luau (strict), Rojo, ProfileStore for data.
Boundaries: src/server/Coins/, src/client/CoinsUI/, src/shared/Types.luau
Won't: shop, pets, trading, leaderboards (later slices).
AC:
- AC1: When a player touches a coin, the server shall validate distance (< 10 studs) before awarding.
- AC2: If a client fires the award remote directly, then the server shall ignore it.
- AC3: When a player rejoins, the balance shall be the same as when they left.
Verify: run in Studio with 2 test players; paste output log; run TestEZ/Jest-Lua specs.
Rules: never trust the client; see [[Client-Server Architecture and Remote Security]], [[DataStores, Session Locking and ProfileStore]].
```

### Security slice (file encryptor)

```markdown
Goal: encrypt and decrypt a single file with a passphrase.
Constraints: Argon2id via a vetted library, AES-256-GCM via the platform crypto API.
YOU MUST NOT implement crypto primitives yourself. Parameters from SPEC §Crypto.
AC:
- AC1: When the correct passphrase is entered, the file shall decrypt to identical bytes (hash compared).
- AC2: If the passphrase is wrong, then the app shall show "Wrong passphrase", write no partial output file, and not reveal timing differences in UI.
- AC3: The encrypted file shall contain no plaintext (test greps it for a known marker string).
Review: I will review every line; explain each crypto call in comments.
```
See [[Crypto Libraries - Don't Roll Your Own]] and [[Local Data Storage and Encryption]].

## What great looks like (spec quality bar)

Run this before handing a spec to an agent. An AI asked to "write a spec" should check its own output against it and report each line as pass or fail.

| # | Check | Pass when |
|---|---|---|
| 1 | One promise | The "What this is" line fits in one sentence and names the user |
| 2 | Bounded | In-scope folders listed; out-of-scope folders listed; dependency rule stated |
| 3 | Won't list | At least 3 tempting extras named, each with "later" or "never" |
| 4 | Testable ACs | Every AC has an id, one trigger, one observable result, and a number where a limit matters |
| 5 | Unhappy paths | At least one `If … then …` AC per external call (network, disk, OS API, payment, DataStore) |
| 6 | Verification | Exact commands, plus manual steps with device names for anything not automated |
| 7 | Done block | Definition of done present and shorter than 8 lines |
| 8 | Fits | SPEC + task brief together are under ~1,500 words; long background is linked, not pasted |
| 9 | No secrets | Only placeholders such as `YOUR_API_KEY`, `YOUR_BOT_TOKEN` |
| 10 | Single source | No rule appears in both CLAUDE.md and SPEC.md with different wording |

A spec that fails 4, 5 or 6 is not ready. Those three are where agent output goes wrong most often: it builds the happy path, skips error handling, then reports "done" without having run anything.

## Acceptance criteria an agent can't misread

EARS gives five sentence shapes. Use them as a lint for every AC.

| EARS pattern | Shape | Example |
|---|---|---|
| Ubiquitous | The `<system>` shall `<response>` | The bot shall reply to every command within 3 s (or defer) |
| Event-driven | When `<trigger>`, the `<system>` shall `<response>` | When a user runs `/remind`, the bot shall store the reminder and confirm with its time |
| State-driven | While `<state>`, the `<system>` shall `<response>` | While offline, the app shall queue edits and show "Offline" in the status bar |
| Unwanted behaviour | If `<condition>`, then the `<system>` shall `<response>` | If the DataStore call fails, then the server shall retry with backoff and keep the session data in memory |
| Optional feature | Where `<feature is included>`, the `<system>` shall `<response>` | Where the Pro licence is active, the app shall allow unlimited profiles |

Rewrites that fix the usual weak criteria:

| Weak AC | Why an agent gets it wrong | Rewrite |
|---|---|---|
| "Handle errors gracefully" | Picks one error, wraps everything in try/catch | "If the API returns 429, then the client shall wait for `Retry-After` and retry at most 3 times, then show 'Busy, try again'" |
| "Should work offline" | Adds a sync engine | "While offline, edits shall save locally; on reconnect they shall upload in order; conflicts: last write wins (DECISIONS.md 2026-12-01)" |
| "Looks good on mobile" | Picks its own breakpoints | "At 360 px width: no horizontal scroll, tap targets ≥ 44×44 px, text ≥ 16 px" |
| "Secure" | Adds a library or invents crypto | "Server validates every remote argument type and range; client values are never trusted for currency" |
| "Fast" | Adds caching layers | "List of 1,000 items renders in < 100 ms on the test machine (measured with the profiler, number pasted)" |
| "Same as the old one" | Guesses what "old" did | Attach screenshots or a recording of the old behaviour and list the 3 things that must match |

Each AC should also say **how it is checked**: `[auto: test name]`, `[manual: steps]` or `[measure: tool + number]`. An AC with none of the three is a wish.

## Scoping instructions: rules files and imports

Claude Code's memory docs (checked 2026-12-01) give three tools for keeping standing rules small:

- **Size:** target under 200 lines per CLAUDE.md; longer files cost context and reduce adherence. The ~100-line target above leaves headroom.
- **Imports:** `@docs/SPEC.md` inside CLAUDE.md loads that file with it (up to four hops deep). Imports organise a file but do not save context — the imported text loads too. Wrap a path in backticks to mention it without importing.
- **Path-scoped rules:** markdown files in `.claude/rules/` with a `paths:` frontmatter list load only when the agent works on matching files. Good for stack-specific rules in a mixed repo.

```markdown
---
paths:
  - "src/server/**/*.luau"
---
# Server rules (load only for server code)
- Every RemoteEvent handler validates argument types and ranges before use.
- Never yield inside a DataStore UpdateAsync transform function.
- Currency changes go through CurrencyService only.
```
(Illustrative rule file; format from the Claude Code memory docs, not run.)

**AGENTS.md:** the docs now state that Claude Code reads `AGENTS.md` when there is no `CLAUDE.md` or `CLAUDE.local.md` in the working directory or above, from v2.1.277. If both exist, only CLAUDE.md loads — so a repo shared with other agents can keep the rules in `AGENTS.md` and put a one-line `@AGENTS.md` import in CLAUDE.md.

## Enforcing the spec with hooks

A rule in CLAUDE.md is advice; a hook is enforced. Use hooks for the two or three rules that must never break (no new dependencies, no edits to protected files, tests run before stopping). Hooks live in `.claude/settings.json` (committed) or `.claude/settings.local.json` (personal). For `PreToolUse`, exit code 2 blocks the tool call and stderr is shown to the agent as the reason; for `Stop`, exit code 2 keeps the agent working.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "node .claude/hooks/protect.mjs" }]
      }
    ]
  }
}
```

```javascript
// .claude/hooks/protect.mjs — blocks edits to files the spec marks read-only.
// Not run — check before use (hook input field names from the Claude Code hooks docs, 2026-12).
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8"));
const file = (input.tool_input?.file_path ?? "").replaceAll("\\", "/");
const protectedPatterns = [/\/package-lock\.json$/, /\/eas\.json$/, /\/app\.config\.ts$/, /\/installer\//];

if (protectedPatterns.some((re) => re.test(file))) {
  console.error(`Blocked: ${file} is read-only per docs/SPEC.md Boundaries. Ask the user first.`);
  process.exit(2);
}
process.exit(0);
```

Keep hooks fast (they run on every matching call) and print a reason the agent can act on. Hook event names and input fields change between versions; check the hooks reference before copying. More: [[AI Coding Assistant Workflow]], [[Claude Code Skills and Plugins for Your Own Workflow]].

## More filled examples

### Discord bot slice (reminders)

```markdown
Goal: `/remind` slash command that DMs or pings the user at a set time.
Stack: TypeScript strict, discord.js v14, SQLite via better-sqlite3, node:test. Built from [[Template - Discord Bot]].
Boundaries: src/commands/remind.ts, src/scheduler/, src/db/reminders.ts, tests/
Won't: recurring reminders, timezones per server, web dashboard, premium tier (later).
Permissions: no privileged intents; Send Messages + Use Application Commands only.
AC:
- AC1: When a user runs `/remind in:10m text:stretch`, the bot shall reply ephemerally within 3 s with the absolute time. [auto: remind.parse + handler test]
- AC2: When the time arrives, the bot shall send the text in the original channel mentioning only that user (allowedMentions limited to the user). [auto: scheduler test with fake clock]
- AC3: When the bot restarts, the bot shall reload pending reminders and fire any that became due while it was down, once. [auto: restart test]
- AC4: If the channel is gone or the bot lost access, then the bot shall try a DM, then drop the reminder and log at warn. [auto: fake client throws 50001]
- AC5: If a user has 25 pending reminders, then `/remind` shall refuse with "Limit reached (25)". [auto]
- AC6: Input `in:` outside 1 minute – 365 days is rejected with the valid range. [auto]
Verify: `npm run typecheck && npm test`; manual: run in a private test server, paste screenshots of AC1 and AC2.
Secrets: token from env var DISCORD_TOKEN; never logged.
```
Read with [[Discord Bot UX - Commands, Components V2, Modals and Embeds]], [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

### CLI tool task brief

```markdown
## Task brief — T2: `imgshrink` resizes a folder
Spec: docs/SPEC.md (AC1–AC4)   Stack: Go 1.x, standard library + one approved image package
Goal: `imgshrink ./photos --max 1600` writes resized copies to ./photos/out.
Acceptance tests (table-driven, write first, show failing):
- AC1 exit code 0 and one output per input image; non-images skipped with a stderr line
- AC2 never overwrites originals; `--out` must not equal the input folder (exit 2, message)
- AC3 `--dry-run` prints planned actions, writes nothing (test checks folder unchanged)
- AC4 Ctrl+C mid-run leaves no half-written file (write to temp, then rename)
Constraints: only cmd/imgshrink/ and internal/resize/; flags via the standard `flag` package.
Verify: `go vet ./... && go test ./...`, then run on testdata/ and paste the tree of out/.
First: propose a short plan. Wait for OK.
```
See [[CLI Tools Build Guide]] and [[Go for Tools and CLIs]].

## Common AI mistakes with specs (and the line that prevents them)

| Mistake the agent makes | Line to add to the brief or CLAUDE.md |
|---|---|
| Reports "done" without running tests | "Before saying done, run `<verify>` and paste the last 20 lines of output." (Better: a Stop hook) |
| Writes tests that assert its own implementation (mirrors the code) | "Write tests from the AC text only, before reading or writing the implementation; show them failing." |
| Edits tests to make them pass | "Never change a test's expected value without asking. Explain why the test is wrong first." |
| Builds a Won't item "for later" (hooks, interfaces, settings) | "Won't items must not appear in code, settings or UI, even as stubs." |
| Invents an API or package version | "Check the installed version in the lockfile before using an API; cite the doc URL for anything new." |
| Silently widens scope to "fix nearby code" | "List other problems you noticed under 'Follow-ups' in NEXT.md; do not fix them." |
| Answers a vague AC by choosing for you | "If an AC is ambiguous, stop and ask one question; don't guess." |
| Loses the plan after context compaction | "Keep PLAN.md and TASKS.md current; re-read them after any compaction." |

When writing a spec *for* a user, an AI also tends to over-fill: 12 user stories, 30 ACs, a full architecture section. Cap it — max 5 stories, max ~8 ACs per slice, architecture lives in PLAN.md.

## Decision guide

| Situation | Brief style |
|---|---|
| One-line fix | Just ask, with the verify command |
| New slice in an existing app | Task brief + AC tests |
| New project | SPEC → PLAN → TASKS, CLAUDE.md first |
| UI matching a mock | Brief + screenshot of the mock + "compare your screenshot" |
| Security-sensitive | Brief + "explain every call" + line-by-line review |
| Agent drifted twice | Add the rule to CLAUDE.md; consider a hook |
| Spec only in your head | Agent interviews you into SPEC.md first |
| Before a release | Run the drift check prompt |

## Worked example

**Streakly 0.1 (a habit-tracker mobile app) — the full agent pack, written 2026-12-22 after scoping** (see the estimate in [[MVP Scoping and Estimation]]).

**`CLAUDE.md` (repo root):**

```markdown
# Streakly — notes for AI agents
## What this is
Habit-tracker mobile app (Expo): tick daily habits, keep streaks, one reminder per habit.
Built from the shared Expo template; EAS build profiles in eas.json come from it.
## Stack
Expo (managed workflow), TypeScript strict, expo-router, expo-sqlite, expo-notifications,
Jest + React Native Testing Library.
## Commands
install `npm ci` · test `npm test` · types `npx tsc --noEmit` · run `npx expo start`
## Workflow
Explore → plan in docs/PLAN.md → wait for OK → code → `npm test` → show output.
## Conventions
Screens in app/; logic in src/; no React imports in src/domain; no state library.
## Don'ts
IMPORTANT: no new npm packages without asking. Don't edit eas.json or app.config.ts.
Don't add interfaces for a single implementation. Don't reformat untouched files.
## Gotchas
Streaks use the device's local date, never UTC midnight. When a reminder time changes,
cancel the old scheduled notification before creating the new one.
Android 13+ needs notification permission requested at runtime.
```

**`docs/SPEC.md` (agent additions to the one-page spec):**

```markdown
## Boundaries
app/**, src/**, tests/** only. eas.json and app.config.ts are read-only.
## Won't (this version) — do not build these even if they seem helpful
Home-screen widget (0.2), streak freeze, accounts, cloud sync, social challenges,
any network calls except crash reporting.
## Acceptance criteria (each must map to a test)
- AC1: When a habit is saved with a reminder time, the app shall schedule exactly one
       daily local notification for it.
- AC2: When the user ticks a habit, the streak shall update on screen within 200 ms
       and persist after an app restart.
- AC3: When a habit's reminder time changes, the app shall cancel the old notification
       before scheduling the new one.
- AC4: If scheduling a notification fails, then the app shall retry once,
       then log a warning and keep the habit saved.
- AC5: If notification permission is denied, then the habit screen shall show
       "Reminders are off" with a link to settings, and no notifications shall be scheduled.
- AC6: Cold start < 2 s on a mid-range Android phone (manual check).
## Verification
`npm test` (AC1–AC5 with FakeNotifier); manual: AC1/AC3 on 2 Android phones + 1 iPhone.
## Definition of done (every task)
Tests green with output shown · no new warnings · CHANGELOG Unreleased line · TASKS.md ticked · NEXT.md updated
```

**`docs/PLAN.md` (agent-written, trimmed after review):**

| Agent proposed | Kept? |
|---|---|
| `Notifier` wrapper over expo-notifications with a fake for tests | Kept — it's the OS seam ([[Test Doubles Mocking and OS Seams]]) |
| Streak maths as pure functions in `src/domain/streak.ts` | Kept |
| One local-date helper used everywhere dates are compared | Kept |
| Plugin system for "future reminder channels" (SMS, email) | **Cut** |
| Store habits in a hosted database "so sync is easy later" | **Cut** — SQLite; sync is on the Won't list |

**`docs/TASKS.md`:**

```markdown
- [ ] T1 (AC1, AC5) Notifier over expo-notifications + permission flow; FakeNotifier — riskiest first
- [ ] T2 (AC4) Scheduling retry + warning log
- [ ] T3 (AC2, AC3) Habit store + streak maths; reschedule on time change
- [ ] T4 Habit list and editor screens — UI only, binds to the store
- [ ] T5 Onboarding + empty state (copy the template's pattern)
- [ ] T6 (AC6) Manual perf check + EAS builds via the template profiles
```

**Task brief T1** followed the template above, with Verify = "`npm test -- notifier` + a screen recording of the permission prompt on your phone". The review caught that the agent scheduled a fresh notification on every app start without cancelling the old one (duplicate reminders) — the Gotchas line now prevents it next time.

## Pitfalls
- **Vague verbs** ("improve", "clean up", "make it nice"). Say what changes and how you'll check it.
- **No Won't list** — the agent builds sync, themes and a plugin system "to be helpful".
- **Huge CLAUDE.md.** Long files get ignored. Keep rules that matter.
- **Acceptance criteria that aren't tests.** If it can't be checked, it isn't a criterion.
- **Letting the agent write the tests and the code in one go** without seeing the tests fail first.
- **Plans you didn't read.** Approving a plan you skimmed is how layers sneak in.
- **Secrets in specs.** Never paste real keys; use `YOUR_API_KEY`.

- **Rules only in prose.** For the two or three rules that must never break, add a test, a CI check or a hook; prose rules get forgotten mid-session.
- **One giant TASKS.md item.** "T1: build the app" gives the agent nothing to verify. Each task names its AC ids and its verify command.
- **No unhappy-path ACs.** Agents build the happy path well and skip failure handling unless an `If … then …` criterion forces it.
- **Mixing two stacks in one CLAUDE.md.** Use path-scoped `.claude/rules/` files or separate repos.

## Checklist
- [ ] CLAUDE.md (or AGENTS.md) with stack, commands, workflow, don'ts
- [ ] SPEC.md with boundaries, Won't, AC ids, verification, definition of done
- [ ] PLAN.md reviewed and trimmed by you
- [ ] TASKS.md: vertical slices, riskiest first, AC ids per task
- [ ] Acceptance tests written and seen failing before implementation
- [ ] NEXT.md updated at the end of every session
- [ ] Gotchas section grows each time a review catches something
- [ ] Drift check run before each release

## FAQ

**How long should CLAUDE.md be?**
Short — roughly a screen. Keep only rules the agent would otherwise get wrong: commands, conventions, don'ts and gotchas. Prune it like code; long files get skimmed.

**Should the agent write PLAN.md or should I?**
The agent writes it after exploring the code; you read every line and cut. Writing it yourself is fine for small projects, but the agent's plan shows you what it *thinks* the code looks like — useful for catching misunderstandings.

**Do I need SPEC.md if I already have a spec note in Obsidian?**
Put a copy (or the agent-relevant sections) in the repo so the agent can read it and it versions with the code. Keep the vault note as the human view, or link the two.

**How detailed should acceptance criteria be for UI?**
Describe observable behaviour and states (empty, error, loading), give sizes or widths to check, and attach a mock or screenshot. Leave pixel-perfect details to a visual review.

**Is Spec Kit worth installing for a solo project?**
Try it if you like enforced structure; the by-hand SPEC/PLAN/TASKS files do the same job without a tool. Check current command names, which changed in 2025–2026.

**What if the agent ignores the Won't list?**
Reject the diff, point at the line, and add an IMPORTANT rule to CLAUDE.md. If it's critical (for example network calls in a privacy app), enforce it with a test or a CI check.

**Can one spec cover a desktop app and its Roblox or web companion?**
Use one product spec, but separate agent packs per repo/stack — different commands, conventions and boundaries confuse the agent if mixed.

**Where do UI mocks go?**
Put screenshots in `docs/mocks/` and reference them by path in the task brief: "Match docs/mocks/settings.png; when done, screenshot your build at the same size and list differences." Agents follow images better than prose descriptions of layout.

**How many ACs per task?**
Two to five. More than eight means the task is too big — split it ([[MVP Scoping and Estimation]]).

**Should CLAUDE.md import SPEC.md?**
Usually no. Imports load every session, and SPEC.md is only relevant to feature work. Link it from the task brief instead; import only short, always-needed files.

**What should an AI do if the spec and the code disagree?**
Stop and report the mismatch with file and line, then ask which is right. Updating either silently hides a decision; the answer goes into DECISIONS.md.

**Can the agent write the acceptance criteria?**
Yes, as a draft from the interview prompt — but a person approves them, because ACs encode the product decisions. Review especially the numbers (limits, times, sizes) and the unhappy paths.

## Unverified / changes fast
- Claude Code's AGENTS.md behaviour (confirmed in the official memory docs 2026-12-01) depends on version; older installs may not read it.
- Spec Kit and Kiro commands, supported agents and file names change often; check their docs.
- Expo notification API names and Android permission rules in the worked example are from general knowledge; check [[Mobile App Build Walkthrough with Expo]] and the Expo docs before coding.
- Example stacks (versions of .NET, Expo, Astro, Roblox libraries) are illustrative — confirm current versions before use.

- Hook event names, input field names (`tool_input.file_path`) and exit-code behaviour were read from the Claude Code hooks reference on 2026-12-01; they have changed between versions before.
- discord.js v14 API names and the 3-second interaction reply window in the Discord example are from general knowledge; check the Discord developer docs and [[Discord Bots Build Guide]].

## Real-world references
- [[AI Task Brief and Acceptance Criteria Templates]] — Build Kit: more brief formats.
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] — Build Kit: memory files per stack.
- [[Definition of Done Checklists per App Type]] — Build Kit: the "done" block per platform.
- [[Agentic Coding Workflow - Plan, Build, Verify]] — Build Kit: the loop these files feed.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — public repos with agent instruction files to study.
- GitHub Spec Kit — https://github.github.com/spec-kit/
- AGENTS.md — https://agents.md/
- EARS — https://alistairmavin.com/ears/

## Sources
- https://code.claude.com/docs/en/best-practices — CLAUDE.md contents, /init, plan first, verification (checked 2026-11)
- https://www.anthropic.com/engineering/claude-code-best-practices — emphasis words, subagents (checked 2026-11)
- https://github.github.com/spec-kit/ — Spec Kit flow and `specify` CLI (checked 2026-11)
- https://github.blog/ai-and-ml/github-copilot/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/ — Spec Kit announcement
- https://infoworld.com/article/4171332/four-cutting-edge-tools-for-spec-driven-development.html — Kiro requirements in EARS
- https://infoworld.com/article/4224410/claude-code-now-also-accepts-instructions-in-openais-agents-md-format.html — AGENTS.md fallback report

- https://code.claude.com/docs/en/memory — CLAUDE.md under 200 lines, `@path` imports (max four hops), `.claude/rules/` with `paths:` frontmatter, AGENTS.md read when no CLAUDE.md exists (v2.1.277+) (checked 2026-12-01)
- https://code.claude.com/docs/en/hooks — hook locations, matcher shape, exit code 2 for PreToolUse and Stop (checked 2026-12-01)
- https://alistairmavin.com/ears/ — the five EARS patterns (not re-checked 2026-12)

## Related
- [[One-Page Spec Template]] — the human spec this starts from
- [[Working with AI Coding Assistants]] — loop, review checklist, prompts
- [[AI Coding Assistant Workflow]] — Claude Code modes and hooks
- [[MVP Scoping and Estimation]] — vertical slices
- [[Architecture Decision Records]] — DECISIONS.md upgrade
- [[Product & Process MOC]]

- [[AI Task Brief and Acceptance Criteria Templates]] — more brief formats
- [[Reviewing AI-Generated Code Checklist]] — what to check in the diff
- [[Template - Discord Bot]] · [[CLI Tools Build Guide]] — stacks used in the new examples

