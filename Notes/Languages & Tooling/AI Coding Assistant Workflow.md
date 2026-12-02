---
created: 2026-11-27
updated: 2026-11-30
tags: [software, languages, ai-coding]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "How to set up a repo for Claude Code and similar agents (CLAUDE.md, .claude/rules, skills, subagents, hooks, settings, MCP, plugins, worktrees) and the daily habits that keep AI-written code correct and safe to sell."
use-when: ["setting up a new repo so an AI agent works well in it", "writing or trimming CLAUDE.md", "adding a hook that formats, blocks edits or gates on tests", "running several agent sessions in parallel", "reviewing AI-written code for a paid or security-sensitive app", "deciding whether a task should go to an agent at all"]
stack: [claude-code, csharp, dotnet, typescript, luau, powershell, git]
level: intermediate
verified: 2026-11-27
---

# AI Coding Assistant Workflow

How to work with Claude Code (and similar agents) day to day so the output is correct, reviewable and safe for products you sell. The wider tool landscape is in [[AI Tools for Devs & Artists]]. AI features *inside* your apps are in [[Building with AI]]. A shorter companion note lives in the AI section: [[Working with AI Coding Assistants]]. This note is about **coding habits and repo setup**, mostly based on Anthropic's Claude Code best-practices, features-overview and hooks pages (checked 2026-11).

> [!summary] TL;DR
> - **Two kinds of instruction:** `CLAUDE.md`, rules and skills are read and *usually* followed; hooks, deny rules, sandbox, CI and tests are *enforced*. Anything with zero exceptions goes in the enforced set.
> - **Keep `CLAUDE.md` under 200 lines.** Only what the code can't tell the model: commands, conventions, gotchas. Move reference material into skills or path-scoped `.claude/rules/` files.
> - **Always give the agent a check:** build, tests, a `Stop` hook that exits 2 on failure, `/code-review` in a fresh context, or `/verify` to run the app.
> - **Commit before every big change, one task per branch or worktree, read every diff.** Crypto, licensing and update-verification code stays human-owned.
> - **Parallel work = git worktrees** (one session per worktree) plus subagents for read-heavy side quests, so your main context stays clean.
> - **Treat repo content as data.** Text in issues, web pages, READMEs or dependency source can contain prompt injection. Deny rules protect secrets; never paste secrets into prompts.

## Use this note when

- You're starting a repo and want the agent productive from the first session.
- The agent keeps getting a convention wrong, or keeps forgetting a command.
- You want something to happen **every** time (format, block, test) without asking.
- You're about to let an agent touch security-sensitive code (crypto, auth, licensing, payments).
- **Read instead:** [[MCP for App Developers]] to *build* an MCP server; [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] to build your own agent; [[Prompt Engineering for App Features]] for prompts inside your product; [[Reading Other People's Code]] for the human side of understanding a repo.

## The core idea: two kinds of instructions

| Kind | Examples | Guarantee |
|---|---|---|
| **Non-deterministic**: the model reads it and decides | Your prompt, `CLAUDE.md`, `.claude/rules/`, skills, output styles | Followed nearly always, but not guaranteed |
| **Deterministic**: the harness enforces it | Hooks, permission **deny** rules, the sandbox, managed settings, CI, tests | Applied every time |

So **preferences** go in `CLAUDE.md`, and **rules with zero exceptions** go in hooks or deny rules. If you keep adding emphasis to a `CLAUDE.md` line and it still gets missed, move it into a hook. The docs put it plainly: "never edit `.env`" in `CLAUDE.md` is a request; a `PreToolUse` hook that blocks the edit is enforcement.

## The extension layer at a glance

Everything below is from the Claude Code features-overview page (checked 2026-11).

| Feature | Where it lives | When it loads | Context cost | Use it for |
|---|---|---|---|---|
| **CLAUDE.md** | `./CLAUDE.md`, nested `src/x/CLAUDE.md`, user `~/.claude/CLAUDE.md`, plus managed | Session start (working dir and above); nested ones as Claude works in that folder | Every request | Build commands, conventions, "always/never" rules |
| **`CLAUDE.local.md`** | Repo root, git-ignored | Session start | Every request | Your personal preferences for this repo |
| **Rules** | `.claude/rules/*.md`, optional `paths:` frontmatter | Every session, or only when matching files are opened | Low if path-scoped | Language- or folder-specific guidance |
| **Skills** | `.claude/skills/<name>/SKILL.md` (project) or `~/.claude/skills/` (user) | Description every session; full content when used | Low | Reference docs, repeatable workflows (`/release`) |
| **Subagents** | `.claude/agents/<name>.md` | When spawned | Isolated window | Read-heavy research, reviews, parallel workers |
| **Dynamic workflows** | A script Claude writes | When asked | Isolated | Codebase-wide audits, migrations with cross-checks |
| **Hooks** | `hooks` key in `.claude/settings.json` (or user settings) | On lifecycle events | Zero unless they print output | Format after edit, block edits, test gate on Stop |
| **MCP servers** | `.mcp.json` (project) or user config | Tool names at start, schemas on demand (tool search is on by default) | Low until used | External systems: databases, browsers, issue trackers |
| **Output styles** | Built-in or custom | Session start / on switch | Every request | Tone, length, format of answers |
| **Code intelligence** | LSP plugin per language | After edits and on lookup | Low, often saves file reads | Go-to-definition and live type errors in big repos |
| **Plugins** | Installed from a marketplace | Bundle of the above | Depends on contents | Reusing one setup across repos |

Precedence when the same thing exists at several levels:
- `CLAUDE.md` files are **additive**: all levels load together.
- Skills override by name: managed > user > project. Plugin skills are namespaced (`/my-plugin:review`) so they don't clash.
- Subagents override by name: managed > CLI flag > project > user > plugin.
- MCP servers: local > project > user.
- Hooks **merge**: every matching hook from every level fires.

## 1. Tell it what it can't see

- Write **specific prompts**: the symptom, where to look, and what "done" means. For example: "tray icon is blurry at 150% DPI; look at `TrayIconService`; write a test or a screenshot check, then fix".
- Reference files with `@path`. Pipe output in: `Get-Content error.log | claude -p "what's going on here"` (the docs show `cat … | claude -p`).
- Brainstorm or plan first for anything non-trivial, and agree the approach before any edits.
- Paste the **exact** error text and the command that produced it. "It doesn't build" wastes a turn.
- Say what **not** to touch: "don't change public APIs", "don't edit `Crypto/`", "no new packages".

### Keep `CLAUDE.md` short

It's loaded into **every** session, so only include what can't be worked out from the code. The memory guide recommends staying **under 200 lines**. `/init` drafts one and `/doctor` suggests cuts. Personal preferences go in `CLAUDE.local.md`, which you add to `.gitignore`. A nested `CLAUDE.md` that's over its per-file size limit is only read from the start, so put the important lines first. `@path` imports pull in another file (for example `@docs/architecture.md`) but that file then costs context every session too.

Example for a WPF app repo:

Not run — check before use.
```markdown
# Commands
- Build: dotnet build -c Release
- Test one project: dotnet test tests/MyApp.Core.Tests
- Format check: dotnet format --verify-no-changes

# Conventions
- MVVM with CommunityToolkit.Mvvm; no code-behind logic except view-only concerns
- All Win32 calls go through src/MyApp.Native (LibraryImport), never inline DllImport
- Logging: ILogger<T>, structured; never log user data, tokens, or clipboard contents

# Gotchas
- Settings live in %LOCALAPPDATA%\MyApp\settings.json (schema version field must be bumped on change)
- UI tests need a real desktop session; don't run them in CI
```

### CLAUDE.md templates for the other repo types

TypeScript (browser extension or Vite app):

Not run — check before use.
```markdown
# Commands
- Install: pnpm install --frozen-lockfile
- Typecheck: pnpm exec tsc --noEmit
- Test: pnpm vitest run
- Lint: pnpm eslint . --max-warnings 0

# Conventions
- Strict TS; no `any`. External data (messages, storage, fetch) is `unknown` until validated
- Messages between content script and service worker are a discriminated union in src/messages.ts
- No new runtime dependencies without asking

# Gotchas
- Manifest V3: the service worker can be killed at any time; never keep important state only in memory there
- Don't touch dist/ (build output)
```

Roblox / Luau (Rojo project):

Not run — check before use.
```markdown
# Commands
- Build place: rojo build default.project.json -o build/game.rbxl
- Lint: selene src
- Format: stylua src
- Type check: luau-lsp analyze --definitions=globalTypes.d.luau src   (check the flags for your luau-lsp version)

# Conventions
- --!strict at the top of every module
- Server is authoritative: never trust RemoteEvent arguments; validate types and ranges on the server
- DataStore access only through src/server/Data/ (ProfileStore wrapper)

# Gotchas
- Studio must have the Rojo plugin connected (rojo serve) to see changes
- Don't rename instances under ReplicatedStorage/Remotes without updating both sides
```

Related: [[Roblox Dev Tooling]], [[Luau Strict Typing and the New Type Solver]], [[Luau Beyond Roblox - Lune and Standalone Tooling]].

### Path-scoped rules

Scope rules to folders with `.claude/rules/*.md` and a `paths:` filter. They keep `CLAUDE.md` focused and only load when Claude works with matching files.

Not run — check before use.
```markdown
---
paths: ["src/MyApp.Native/**/*.cs"]
---
# Native interop rules
- Use [LibraryImport], never [DllImport]
- Every handle is wrapped in a SafeHandle subclass
- Strings to W APIs use StringMarshalling.Utf16
- After a failing call, read Marshal.GetLastPInvokeError() before any other P/Invoke
```

### Skills: repeatable procedures

Put repeatable procedures (cutting a release, adding a new bot command) in **skills** at `.claude/skills/<name>/SKILL.md`. For skills with side effects, set `disable-model-invocation: true` so they only run when *you* type `/release`. That also keeps the description out of every request. `context: fork` runs the skill in an isolated context. For a skill you didn't write (from a plugin), `skillOverrides` in settings can hide it without editing its file.

Not run — check before use. Field names other than `name`, `description`, `disable-model-invocation` and `context` are not confirmed.
```markdown
---
name: release
description: Cut a release of MyApp - bump version, run tests, publish, hash, draft GitHub release. Use only when the user types /release.
disable-model-invocation: true
---
# Release procedure
1. Confirm the working tree is clean (`git status --porcelain` prints nothing). Stop if not.
2. Ask the user for the version number (SemVer, no leading v).
3. Run `pwsh build/release.ps1 -Version <version>`. Stop on any error and show it.
4. Show the contents of artifacts/<version>/SHA256SUMS.txt.
5. Do NOT push tags or create the release. Print the exact `git tag` and `gh release create --draft` commands for the user to run.
```

Write the `description` like a search query the model will match: what it does and when. Vague or overlapping descriptions make Claude load the wrong skill. Bundled skills include `/code-review`, `/batch` and `/debug`.

### Subagents: isolated workers

A subagent runs in its own context window and returns only a summary, so reading 40 files doesn't fill your main session. It gets its own system prompt, `CLAUDE.md` and git status (the built-in Explore and Plan agents start without `CLAUDE.md`; a definition can set `omitClaudeMd`), plus the full text of any skills listed under `skills:`. A **fork** instead copies the parent conversation.

Not run — check before use. The frontmatter keys beyond `name`, `description`, `skills` and `omitClaudeMd` are from general knowledge (**unverified**).
```markdown
---
name: security-reviewer
description: Reviews a diff for secret logging, unsafe crypto use, missing input validation and unsafe P/Invoke. Use after changes under src/MyApp.Crypto or src/MyApp.Native.
tools: Read, Grep, Glob
skills: [security-checklist]
---
You review code; you never edit files.
Report findings ranked High / Medium / Low with file:line and a one-line fix.
Check: secrets in logs, plaintext in memory longer than needed, missing ConfigureAwait in library code,
crypto not from the approved library list, RemoteEvent / IPC input used without validation.
If nothing is wrong, say so in one line.
```

## 2. Give it a check to run

Work without a check is "done" only in the model's opinion. Give it one of these:

| Check | How |
|---|---|
| Tests / typecheck / build | Put the command in `CLAUDE.md` |
| A goal it must meet | `/goal all tests in tests/Core pass and dotnet format is clean` (a separate model checks the condition after each turn) |
| Enforced before finishing | A **`Stop` hook** in `.claude/settings.json` that runs your check and exits with code 2 on failure. Its stderr is sent back to Claude |
| Independent review | `/code-review` reviews the diff in a fresh subagent that never saw your conversation |
| See it actually run | `/verify` builds and runs the app and looks at the result |
| Live type errors | A code-intelligence (LSP) plugin for C#, TS or Rust reports diagnostics after each edit |
| Snapshot / approval tests | [[Snapshot Testing with Verify]]: any unintended output change shows up as a diff |

## 3. Enforce the non-negotiables

Not run — check before use.
```jsonc
// .claude/settings.json (committed). Deny rules hold in every permission mode. Remove this comment in the real file
{
  "permissions": {
    "deny": ["Read(./.env)", "Read(./secrets/**)", "Read(./**/*.pfx)"]
  }
}
```

- A `PostToolUse` hook can run your formatter after every edit. A `PreToolUse` hook can block edits to protected folders (for example a `Crypto/` folder you only change by hand). The docs suggest simply asking Claude to write the hook, then checking it with `/hooks`.
- `/sandbox` confines shell commands at the OS level on macOS/Linux/WSL2.
- Keep the enforced set **small**. Dozens of hooks usually means preferences pretending to be rules.
- `.claude/settings.json` is shared (commit it). `.claude/settings.local.json` is personal (git-ignore it).

### How hooks work (from the hooks reference, checked 2026-11)

- Structure: event → matcher group → handlers. `matcher` matches the tool name for tool events (`"Edit|Write"`, or `"*"`/empty for everything). An optional `if` uses permission-rule syntax such as `"Edit(*.ts)"`.
- Handler `type` can be `command`, `http`, `mcp_tool`, `prompt` or `agent`. Command hooks get JSON on **stdin** with `session_id`, `cwd`, `hook_event_name`, and for tool events `tool_name`, `tool_input` (file tools put the path in `tool_input.file_path`) and `tool_use_id`.
- Exit **0** = fine (stdout is parsed as JSON if it is a JSON object). Exit **2** = blocking error: on blocking events the action stops and stderr is shown to Claude; on `PostToolUse` the tool already ran, so stderr is just fed back. Any other code is a non-blocking error the user sees.
- `${CLAUDE_PROJECT_DIR}` is the project root where the session started (it doesn't change inside a worktree). Default command timeout is 600 seconds.
- Useful events: `SessionStart`, `UserPromptSubmit`, `PreToolUse`, `PermissionRequest`, `PostToolUse`, `PostToolUseFailure`, `Stop`, `SubagentStop`, `PreCompact`, `WorktreeCreate`, `SessionEnd`, `Notification` (34 events in total were listed on 2026-11-27).

### Hook examples for a Windows C# repo

Not run — check before use. The JSON structure follows the hooks reference; the PowerShell scripts below are written for this note.
```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "pwsh -NoProfile -File \"${CLAUDE_PROJECT_DIR}/.claude/hooks/format.ps1\"", "timeout": 60 }
        ]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "pwsh -NoProfile -File \"${CLAUDE_PROJECT_DIR}/.claude/hooks/protect.ps1\"", "timeout": 10 }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "pwsh -NoProfile -File \"${CLAUDE_PROJECT_DIR}/.claude/hooks/test-gate.ps1\"", "timeout": 600 }
        ]
      }
    ]
  }
}
```

Not run — check before use.
```powershell
# .claude/hooks/protect.ps1 : block edits under src/MyApp.Core/Crypto
$in   = [Console]::In.ReadToEnd() | ConvertFrom-Json
$path = [string]$in.tool_input.file_path
if ($path -replace '\\','/' -match '/src/MyApp\.Core/Crypto/') {
    [Console]::Error.WriteLine("Crypto/ is human-owned. Propose the change in chat instead of editing $path.")
    exit 2
}
exit 0
```

Not run — check before use.
```powershell
# .claude/hooks/format.ps1 : format only the edited C# file
$in   = [Console]::In.ReadToEnd() | ConvertFrom-Json
$path = [string]$in.tool_input.file_path
if ($path -like '*.cs' -and (Test-Path $path)) {
    dotnet format whitespace --include $path --folder *> $null
}
exit 0
```

Not run — check before use.
```powershell
# .claude/hooks/test-gate.ps1 : refuse to finish while tests fail
$out = dotnet test tests/MyApp.Core.Tests -c Debug --nologo 2>&1
if ($LASTEXITCODE -ne 0) {
    [Console]::Error.WriteLine("Tests are failing. Fix them before stopping:`n" + ($out | Select-Object -Last 40 | Out-String))
    exit 2
}
exit 0
```

Watch out: a `Stop` hook that always fails creates a loop. Keep the gate fast (one test project, not UI tests) and make sure it can pass. Check the reference for a field that tells you the stop was already triggered by a hook (**unverified** name).

## 4. Modes, effort and cost

| Control | What it does |
|---|---|
| Auto mode (the default in terminal/VS Code sessions) | A classifier approves routine actions and blocks risky ones (force pushes, production deploys). `Shift+Tab` cycles modes. `claude --permission-mode manual` asks for everything |
| `/effort low\|medium\|high\|xhigh` | How hard it thinks. `medium` is the default. Raise it for tricky bugs in unfamiliar code. `ultrathink` in one prompt for a one-off |
| `/model` | Switch models (Sonnet costs less for routine work. Haiku suits simple subagents) |
| `/usage` | Where the tokens went |
| `/context` (`/context all` for per-tool MCP cost) | What's loaded (check that `CLAUDE.md` is picked up) |
| `/fewer-permission-prompts` | Builds an allowlist from your recent read-only commands |
| MCP servers | `claude mcp add --transport http <name> <url>`. `/mcp` shows status. Disconnect ones you don't use |
| `/compact`, `/clear` | Summarise or reset a long session before it degrades |

Cost habits: one task per session, `/clear` between unrelated tasks, subagents for anything that reads many files, cheaper models for mechanical subagents, and `disable-model-invocation: true` on side-effect skills.

## 5. Parallel sessions with git worktrees

One checkout can only be on one branch. A **worktree** is a second working folder for the same repo, so two agent sessions can work on two branches without trampling each other's files.

Not run — check before use.
```powershell
git worktree add ..\MyApp-profiles -b feat/profile-import     # new folder on a new branch
git worktree add ..\MyApp-dpi     -b fix/tray-icon-dpi
git worktree list
# open a terminal in each folder and run `claude` there
git worktree remove ..\MyApp-dpi                              # after the branch is merged
git worktree prune
```

Rules: each worktree needs its own `dotnet restore` / `pnpm install`; don't run two sessions that edit the same files; merge one branch at a time and rebase the other. Claude Code has `WorktreeCreate`/`WorktreeRemove` hook events and can start sessions in worktrees itself (details **unverified**, see the docs). Use subagents instead of worktrees when the side task only *reads*.

## 6. Reviewing AI-written code

1. `git diff --stat` first: did it touch files you didn't expect? Over-broad edits are the most common failure.
2. Run the checks yourself (`dotnet build`, `dotnet test`, `tsc --noEmit`), don't trust "all tests pass".
3. Read every changed line of logic. Skim formatting-only changes.
4. Look for deleted or weakened tests, new `#pragma warning disable` / `// @ts-ignore` / `--!nocheck`, and catch-all exception handlers.
5. Check every new dependency: licence, maintainer, download count, and whether it's needed ([[Package Managers and Build Tools]]).
6. Ask "why this approach?" when anything surprises you. If the answer is weak, revert.
7. Run `/code-review` (fresh context) or a security-reviewer subagent for anything touching crypto, auth, IPC or remotes.
8. Squash-merge through a PR so CI runs ([[Git and GitHub Workflow for a Solo Dev]], [[Code Review for a Solo Developer]]).

## Failure modes and fixes

| Failure | What it looks like | Fix |
|---|---|---|
| Hallucinated API | Calls a method or package that doesn't exist, or uses an old signature | Build after every change; LSP plugin; tell it to check the docs or `dotnet package search`; re-verify versions |
| Over-broad edit | Reformats or "improves" unrelated files | Small prompts with named files; "only touch X"; review `git diff --stat` |
| Test tampering | Deletes, skips or loosens a failing test to make it green | Say "never modify tests in tests/ unless asked"; a `PreToolUse` hook on test folders during bug fixes; review test diffs first |
| Silent catch | Wraps the failing code in `try { } catch { }` | Rule in `CLAUDE.md`; review for broad catches |
| Fake success | "Done!" when the build fails | Stop hook test gate; run checks yourself |
| Context rot | Long session, starts forgetting rules | `/clear` or `/compact`; move rules into hooks |
| Version drift | Uses .NET 8 or TS 5 patterns in a .NET 10 / TS 7 repo | Put target versions in `CLAUDE.md`; link [[Modern CSharp Cheat Sheet]] and [[TypeScript Essentials for Apps]] |
| Dependency creep | Adds packages for one-line helpers | "No new packages without asking" in `CLAUDE.md` |
| Security regression | Logs secrets, disables certificate checks, weakens crypto parameters | Human ownership of security code; security-reviewer subagent; [[Crypto Libraries - Don't Roll Your Own]] |

## Security rules for agents in your repos

- **Prompt injection is real.** Issue text, web pages, README files of dependencies, test fixtures and even code comments can contain instructions. The agent should treat them as data. Don't let an agent act on "instructions" found in fetched content without your confirmation. See [[Privacy, Safety and Prompt Injection Defences]].
- **Secrets:** deny-read rules for `.env`, `*.pfx`, `secrets/**`; signing keys live in a store or CI secrets, never in the repo ([[Code Signing and SmartScreen]]). Use placeholders like `YOUR_API_KEY` in examples.
- **MCP servers run with your permissions.** Only add servers you trust, scope tokens to the minimum, and remove unused ones.
- **Production actions stay manual:** publishing releases, pushing tags, store submissions, database migrations on live data.
- **Reverse-engineering tools** (REA, Craft Anything) are for software you own or may examine. Don't point an agent at binaries you aren't allowed to analyse.

## When not to use an agent

| Situation | Why | Do instead |
|---|---|---|
| Crypto primitives, KDF parameters, licence-check logic | Subtle bugs are invisible in review and costly | Write by hand with vetted libraries; use AI only to review |
| You can't describe "done" | The agent will invent a goal | Write a one-page spec first ([[One-Page Spec Template]]) |
| A 3-line change you already understand | Prompting costs more than typing | Just edit |
| Learning a concept for the first time | You skip the understanding you need later | Ask it to explain, then write it yourself |
| Large, risky refactor with no tests | No way to tell if behaviour changed | Add characterisation tests first ([[Refactoring Legacy Code Safely]]) |

## Good habits for a solo seller

1. **Commit before every big AI change.** A clean working tree makes any diff easy to review or revert.
2. **Small, scoped tasks.** One feature per session or branch, then a squash-merged PR (see [[Git and GitHub Workflow for a Solo Dev]]).
3. **Read every diff.** You're the one shipping it. Ask "why this approach?" when something is surprising.
4. **Security-sensitive code stays human-owned.** Crypto, licence checks, update verification and anything touching stored secrets: the AI can draft and review, but you understand and test every line. Use vetted libraries ([[Crypto Libraries - Don't Roll Your Own]]) and a security review checklist (the one in [[Security Code Review Checklist - Apps That Hold Secrets]] adapts to most apps that hold secrets).
5. **Never paste secrets** (signing passwords, API keys, real user data exports) into prompts. Use deny rules for secret paths.
6. **Ask for tests first** on bug fixes: reproduce with a failing test, then fix.
7. **Make it explain unfamiliar code** before changing it. See [[Reading Other People's Code]].
8. **Watch dependencies.** Check every package the agent adds (licence, maintainer, need). See [[Package Managers and Build Tools]].
9. **Re-verify versions and APIs** the model mentions. Training data lags, so check against official docs.
10. **Keep notes.** Save decisions and gotchas from sessions into the vault or `CLAUDE.md` so they aren't rediscovered every time.

## Prompt templates

Not run — check before use.
```text
Bug: <symptom>. Repro: <steps>. Expected: <x>. Look in <files>.
First write a failing test in tests/..., then fix, then run `dotnet test`. Don't change public APIs.
```

Not run — check before use.
```text
Plan only, no edits: how would you add CSV export to <project>? List files to touch,
new types, migration of settings.json, and risks. Wait for my OK.
```

Not run — check before use.
```text
Review the staged diff for: thread-safety, UI-thread access, disposal, logging of secrets,
and missing tests. Report findings ranked by severity; don't fix yet.
```

Not run — check before use.
```text
Map this repo for me without editing anything: entry points, main projects and what each owns,
how a click on <button> reaches the OS call, and the 5 files I should read first. Use a subagent
for the file reading and give me only the summary.
```

Not run — check before use.
```text
Refactor <class> to remove <smell>. Behaviour must not change. Before editing, list the tests that
cover it; if coverage is missing, add characterisation tests first and show them to me.
Touch only files under src/MyApp.Core/Profiles.
```

Not run — check before use.
```text
Upgrade <package> from <old> to <new>. Read its changelog/breaking changes first and summarise them.
Then make the minimal changes, build, run all tests, and list anything you could not verify.
```

Not run — check before use.
```text
Roblox: add a server-side handler for RemoteEvent "BuyItem". Validate every argument type and range,
rate-limit per player, never trust client prices, and write the change so it passes selene and --!strict.
```

## Quick reference

| Want | Do |
|---|---|
| Project memory | `CLAUDE.md` (< 200 lines), `CLAUDE.local.md` for you |
| Folder-specific rules | `.claude/rules/name.md` with `paths:` |
| Repeatable workflow | `.claude/skills/name/SKILL.md`, `disable-model-invocation: true` if it has side effects |
| Read-heavy side task | Subagent (`.claude/agents/name.md`) |
| Always format / block / gate | Hooks in `.claude/settings.json` |
| Protect secrets | `permissions.deny` with `Read(...)` rules |
| External system | MCP server (`claude mcp add`) |
| Share setup across repos | A plugin |
| Two tasks at once | `git worktree add` + one session each |
| Check what's loaded | `/context`, `/mcp`, `/hooks`, `/doctor` |

## Checklist: a repo ready for agents

- [ ] `CLAUDE.md` with build, test, lint commands and target versions (under 200 lines)
- [ ] `CLAUDE.local.md` and `.claude/settings.local.json` in `.gitignore`
- [ ] `.editorconfig` and a formatter that runs from the CLI
- [ ] Fast test command that a `Stop` hook can run
- [ ] Deny rules for secret paths
- [ ] `PreToolUse` protection for human-owned folders (crypto, licensing)
- [ ] Path-scoped rules for interop, UI and data layers
- [ ] A `/release` skill that stops before anything irreversible
- [ ] CI that runs the same checks on every PR

## Worked example

**Goal:** make a 2FA authenticator app's repo safe for agent work in one sitting. The agent may work on UI, sync and import code. It may **not** edit the crypto or licensing projects or the CI workflows, and it must never write a secret-looking literal into any file. Everything enforced lives in hooks and deny rules; everything else is a short `CLAUDE.md`.

### Step 1: repo layout the rules refer to

```text
authenticator/
  CLAUDE.md
  .claude/
    settings.json            committed: deny rules + hooks
    settings.local.json      git-ignored: your own allowlist
    hooks/guard.mjs          PreToolUse guard (below)
    hooks/test-gate.ps1      Stop gate (the one from section 3, pointed at Auth.Core.Tests)
    rules/sync.md            paths: src/Auth.Sync/**
    agents/security-reviewer.md
  src/Auth.App/  src/Auth.Core/  src/Auth.Sync/  src/Auth.Import/
  src/Auth.Crypto/          human-owned
  src/Auth.Licensing/       human-owned
  tests/Auth.Core.Tests/
```

### Step 2: a `CLAUDE.md` under 40 lines

Not run — check before use.

```markdown
# Authenticator (WPF, .NET 10, C# 14)

## Commands
- Build: dotnet build Auth.slnx -c Debug
- Fast tests (what the Stop hook runs): dotnet test tests/Auth.Core.Tests
- Format check: dotnet format Auth.slnx --verify-no-changes

## Hard limits (enforced by hooks; don't try to work around them)
- src/Auth.Crypto, src/Auth.Licensing and .github/workflows are human-owned. Propose changes in chat.
- No secret literals anywhere. Use placeholders like YOUR_API_KEY in tests and docs.

## Conventions
- Account secrets are decrypted only inside Auth.Core.Session; never log TOTP seeds, the unlock PIN or clipboard text.
- Import parsers (src/Auth.Import) treat every input file as hostile: size limits, no recursion without depth limits.
- New NuGet packages: ask first.

## Gotchas
- Sync conflicts are resolved by account revision, never by timestamp (see src/Auth.Sync/README.md).
- UI tests need a desktop session; never run them from a hook.
```

The architecture explanation lives in `src/Auth.Sync/README.md` and a path-scoped rule, not here, so it only loads when the agent works in that folder.

### Step 3: the guard hook

Node starts quickly and reads stdin JSON cleanly, so it suits a hook that runs on every edit. It does two checks: the path is not in a human-owned folder, and the new text doesn't contain something that looks like a real secret. It **fails closed**: if it can't parse its input it blocks, because a guard that silently allows on error is worse than none.

Ran with Node 26.13.1 on 2026-11-28, with earlier example names (only names changed since; re-run before use), against five sample inputs piped from Windows PowerShell 5.1: an edit under `Auth.Crypto` → exit 2; `apiKey = "YOUR_API_KEY"` → exit 0; a 20-character token literal → exit 2; a plain README edit → exit 0; invalid JSON → exit 2.

```js
// .claude/hooks/guard.mjs : PreToolUse guard for the authenticator repo (Edit|Write|MultiEdit)
// Blocks edits to human-owned folders and edits that would add secret-looking text.
import { readFileSync } from "node:fs";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, "")); // strip a BOM (Windows PowerShell 5.1 pipes add one)
} catch (err) {
  process.stderr.write(`guard.mjs could not parse hook input: ${err.message}\n`);
  process.exit(2); // fail closed: a broken guard blocks instead of silently allowing
}
const ti = input.tool_input ?? {};
const path = String(ti.file_path ?? "").replaceAll("\\", "/");

const protectedDirs = [/\/src\/Auth\.Crypto\//i, /\/src\/Auth\.Licensing\//i, /\/\.github\/workflows\//i];
const secretPatterns = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(?:password|secret|api[_-]?key|token)\s*[:=]\s*["'](?!YOUR_)[^"'\s]{12,}["']/i, // YOUR_... placeholders are allowed
];

function block(reason) {
  process.stderr.write(reason + "\n");
  process.exit(2);
}

if (protectedDirs.some((re) => re.test(path))) {
  block(`${path} is human-owned. Describe the change in chat instead of editing it.`);
}

const newText = [ti.content, ti.new_string, ...(ti.edits ?? []).map((e) => e.new_string)]
  .filter((s) => typeof s === "string")
  .join("\n");
const hit = secretPatterns.find((re) => re.test(newText));
if (hit) block(`Edit to ${path} looks like it adds a secret (matched ${hit}). Use a placeholder such as YOUR_API_KEY.`);

process.exit(0);
```

The first test run failed on every input with `SyntaxError: Unexpected token '' (an invisible BOM, U+FEFF)`, because Windows PowerShell 5.1 adds a byte-order mark when it pipes text to a native program. Real hook input from Claude Code may not carry a BOM, but the `replace(/^\uFEFF/, "")` costs nothing and makes local testing work. The first version also blocked `apiKey = "YOUR_API_KEY"`, which is why the `(?!YOUR_)` lookahead is there: test your guard against the placeholders your own `CLAUDE.md` tells the agent to use.

### Step 4: wire it up with deny rules

Not run — check before use. The JSON shape follows the hooks reference; whether a separate `MultiEdit` tool still exists in current Claude Code is **unverified** (leaving it in the matcher is harmless).

```json
{
  "permissions": {
    "deny": [
      "Read(./.env)", "Read(./**/*.pfx)", "Read(./secrets/**)",
      "Read(./**/*.otpbackup)", "Read(./backups/**)"
    ]
  },
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          { "type": "command", "command": "node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/guard.mjs\"", "timeout": 10 }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "pwsh -NoProfile -File \"${CLAUDE_PROJECT_DIR}/.claude/hooks/test-gate.ps1\"", "timeout": 600 }
        ]
      }
    ]
  }
}
```

The deny rules stop the agent *reading* real backup files (`*.otpbackup` exports) and the signing certificate. The guard stops it *writing* where it shouldn't. Neither replaces your review.

### Step 5: test the guard like code

Not run — check before use. Same checks as the run above, as a script you keep in the repo.

```powershell
# .claude/hooks/test-guard.ps1
$cases = @(
  @{ json = '{"tool_name":"Edit","tool_input":{"file_path":"C:/src/auth/src/Auth.Crypto/Kdf.cs","new_string":"x"}}'; want = 2 }
  @{ json = '{"tool_name":"Write","tool_input":{"file_path":"C:/src/auth/src/Auth.App/A.cs","content":"var apiKey = \"YOUR_API_KEY\";"}}'; want = 0 }
  @{ json = '{"tool_name":"Write","tool_input":{"file_path":"C:/src/auth/src/Auth.App/B.cs","content":"token = \"abcd1234efgh5678ijkl\""}}'; want = 2 }
  @{ json = 'not json'; want = 2 }
)
$failed = 0
foreach ($c in $cases) {
  $c.json | node "$PSScriptRoot/guard.mjs" 2>$null
  if ($LASTEXITCODE -ne $c.want) { $failed++; Write-Warning "want $($c.want), got $LASTEXITCODE for $($c.json)" }
}
if ($failed) { exit 1 } else { 'guard OK' }
```

Run it in CI next to the unit tests, so a later edit to `guard.mjs` can't quietly turn it off.

### Step 6: a working session

1. `git switch -c feat/uri-import` (or a worktree if another session is busy).
2. Prompt: "Add import of otpauth:// URI lists (the export format many authenticator apps use) in src/Auth.Import. First write failing tests in tests/Auth.Core.Tests for: a valid URI, percent-encoded labels, a 10 MB file rejected. Plan first and wait for my OK."
3. The agent plans, you approve, it writes tests, then code. If it tries to touch `Auth.Crypto` to "reuse a helper", the guard blocks it and it has to ask.
4. At the end the Stop hook runs the fast tests; it can't finish while they fail.
5. You run `/code-review` (fresh context) and the `security-reviewer` subagent on the diff, read `git diff --stat`, then open a PR to yourself ([[Git and GitHub Workflow for a Solo Dev]]).

The same pattern works for the Roblox repo: protect `src/server/Data/` (ProfileStore wrapper) and the receipt handler, and make the Stop hook run `selene src` plus the Lune tests ([[Luau Beyond Roblox - Lune and Standalone Tooling]]).

## Pitfalls

| Pitfall | Fix |
|---|---|
| `CLAUDE.md` grows to 600 lines of everything | Move reference content into skills and path-scoped rules; run `/doctor` |
| Rules written as SHOUTING that still get ignored | Turn them into hooks or deny rules |
| A hook script that only works in bash on Windows | Use `pwsh -NoProfile -File` and PowerShell scripts, or Git Bash explicitly |
| Stop hook running the full UI test suite | Gate on fast unit tests only; run the rest in CI |
| Two sessions in one checkout | Use worktrees |
| MCP servers left connected "just in case" | Disconnect unused ones; check `/context all` |
| Letting the agent push, tag or publish | Keep irreversible steps manual; skills print commands instead of running them |
| A guard hook that crashes and lets the edit through | A non-0, non-2 exit is a *non-blocking* error. Catch parse errors and exit 2 (fail closed), and test the guard in CI |
| A hook tested by piping from Windows PowerShell 5.1 fails with `Unexpected token '' (an invisible BOM, U+FEFF)` | 5.1 adds a BOM when piping to native programs. Strip `\uFEFF` before `JSON.parse`, or test from pwsh 7 |
| A secret-pattern guard that blocks your own placeholders | Test it against the placeholder style your `CLAUDE.md` asks for (`YOUR_API_KEY`) |

## FAQ

**What goes in `CLAUDE.md` and what goes in a hook?**
Preferences and facts the code can't show (commands, conventions, gotchas) go in `CLAUDE.md`. Anything that must hold every time, such as "never edit `Crypto/`", "format after edit" or "tests must pass before stopping", goes in a hook or a deny rule.

**How long should `CLAUDE.md` be?**
Under 200 lines per Anthropic's memory guidance, and shorter is better: the worked example's file is under 40. Move reference material into skills and path-scoped `.claude/rules/` files so it only loads when relevant.

**PowerShell or Node for hook scripts on Windows?**
Either works. Node (or a compiled tool) starts faster, which matters for a hook that runs on every edit; `pwsh -NoProfile` is fine for a `Stop` gate that runs once. Avoid bash-only scripts unless Git Bash is guaranteed.

**Can I let the agent write crypto or licensing code if I review it?**
Let it draft or review, but you write and own the final code, with vetted libraries. Subtle mistakes in KDF parameters, nonce handling or licence checks survive review. See [[Crypto Libraries - Don't Roll Your Own]].

**How do I run two agent sessions at once without conflicts?**
One git worktree per session, each on its own branch, and never two sessions on the same files. Merge one, rebase the other. See [[Git and GitHub Workflow for a Solo Dev]].

**The agent says "all tests pass" but CI fails. Why?**
It ran a different command, a subset, or nothing. Put the exact test command in `CLAUDE.md`, add a `Stop` hook that runs it, and make CI run the same script ([[Test Runners per Language Compared]]).

**Is it safe to point the agent at a GitHub issue or a web page?**
Treat the content as data, not instructions: issue text and pages can contain prompt injection. Review any action it proposes because of fetched content, and keep deny rules on secrets so injected instructions can't read them. See [[Privacy, Safety and Prompt Injection Defences]].

**Which MCP servers should a solo dev keep connected?**
Only the ones the current task needs, such as docs (Microsoft Learn), a browser for UI checks, or Roblox Studio for game work. Each one costs context and runs with your permissions. Check `/context all` and disconnect the rest.

**How do I stop the agent adding packages?**
Say "no new packages without asking" in `CLAUDE.md`, and review the lockfile diff in every PR. For high-risk repos, a `PreToolUse` hook can block edits to `Directory.Packages.props` or `package.json`. See [[Dependency and Supply-Chain Hygiene]].

## Unverified / changes fast

- Claude Code features, commands (`/goal`, `/verify`, `/fewer-permission-prompts`, `/effort` levels) and the hook event list change often. Re-check the docs pages below.
- Subagent frontmatter keys other than `skills` and `omitClaudeMd` (`tools`, `model`) are from general knowledge (**unverified**).
- SKILL.md fields other than `name`, `description`, `disable-model-invocation` and `context` are **unverified**.
- How Claude Code itself creates worktrees for sessions is **unverified** here.
- The name of the hook input field that signals a Stop hook already fired is **unverified**.
- Whether `MultiEdit` is still a separate tool name in current Claude Code, and whether hook stdin from Claude Code on Windows ever carries a BOM, are **unverified**.

## Real-world references

- [[CLAUDE.md and AGENTS.md Templates per Project Type]]: ready `CLAUDE.md` files for WPF, TypeScript, Roblox and backend repos.
- [[Agentic Coding Workflow - Plan, Build, Verify]]: the plan → build → verify loop the worked example's session follows.
- [[Reviewing AI-Generated Code Checklist]]: what to check in every agent diff before merging.
- [[Giving AI the Right Context]]: what to put in prompts, files and docs so the agent guesses less.
- [[Claude Code Skills and Plugins for Your Own Workflow]]: skills and plugins worth building for these repos.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: the Claude Code repo, official plugins and other agents (Continue, Cline) to learn from.
- [[Official Documentation Directory]]: the AI section lists Claude Code, MCP and docs-for-agents links.
- Claude Code docs (hooks, settings, memory, subagents): https://code.claude.com/docs

## Sources

- https://code.claude.com/docs/en/best-practices — the two kinds of instructions, checks, habits (checked 2026-11)
- https://code.claude.com/docs/en/features-overview — feature table, load timing and context cost, 200-line advice, precedence rules, skills vs subagents vs hooks (checked 2026-11)
- https://code.claude.com/docs/en/hooks — event list, settings structure, stdin fields, exit codes, `CLAUDE_PROJECT_DIR`, example scripts (checked 2026-11)
- https://claude.com/blog/steering-claude-code-skills-hooks-rules-subagents-and-more — when to use which extension (found 2026-11, not fully read)
- Local run, Node 26.13.1 on 2026-11-28 — `guard.mjs` behaviour on five sample inputs, the BOM failure when piping from Windows PowerShell 5.1 (checked 2026-11-28)

## Related

- [[Languages & Tooling MOC]]
- [[Working with AI Coding Assistants]]
- [[AI Tools for Devs & Artists]]
- [[MCP for App Developers]]
- [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]
- [[Git and GitHub Workflow for a Solo Dev]]
- [[Code Review for a Solo Developer]]
- [[Security Code Review Checklist - Apps That Hold Secrets]]
- [[Privacy, Safety and Prompt Injection Defences]]
- [[Reading Other People's Code]]
- [[Debugging Techniques]]
