---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [ai-coding, claude-code, workflow, agents]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "The step-by-step loop for building software with Claude Code: explore, plan (plan mode), small diffs, tests, run the app, review; plus checkpoints and /rewind, hooks that format and gate on tests, subagents, skills, worktrees, docs MCP servers, keeping context small, when to reset, and cost and usage-limit habits."
use-when: ["starting a feature or bug fix with an AI agent", "the agent produced a big messy diff and you want a tighter loop", "setting up hooks, subagents or skills to automate checks", "running two agent tasks in parallel", "a session is getting long, slow or forgetful", "hitting usage limits or spending too much"]
stack: [claude-code, git, powershell, csharp, typescript, luau]
level: intermediate
---

# Agentic Coding Workflow - Plan, Build, Verify

> [!summary] TL;DR
> - The loop: **explore → plan → approve → build one small diff → test → run the app → review → commit**, then repeat. Never skip the plan for anything bigger than a one-line fix, and never skip running it.
> - **Plan mode** (`Shift+Tab` until the status bar shows plan mode on, or `claude --permission-mode plan`) reads and proposes without editing. Edit the plan before you approve it.
> - **Git is your real undo; checkpoints are the quick one.** `/rewind` (alias `/undo`, or `Esc` twice) restores code and/or conversation, but **not** files changed only by shell commands or by most subagents.
> - **Make checks automatic:** a `PostToolUse` hook formats each edited file, a `PreToolUse` hook blocks human-owned folders, a `Stop` hook refuses to finish while fast tests fail.
> - **Keep the main context small:** subagents for reading and test runs, `/clear` between tasks, skills instead of a huge `CLAUDE.md`, CLI tools over MCP where both exist. `/usage` shows where tokens went.
> - **Parallel work:** `claude --worktree <name>` per task, or a subagent with `isolation: worktree`.

## Use this note when

- You're about to hand a feature, bug or refactor to Claude Code and want a repeatable routine.
- A session went sideways (huge diff, wrong approach, "done" but broken) and you want to know where the loop broke.
- You want to automate the boring checks with hooks, subagents and skills.
- **Read instead:** [[AI Coding Assistant Workflow]] for the full hook reference, deny rules and the Windows hook scripts this note builds on; [[Working with AI Coding Assistants]] for task sizing and session hygiene basics; [[AI Task Brief and Acceptance Criteria Templates]] for what to type at the start of each task; [[Reviewing AI-Generated Code Checklist]] for the review step in depth; [[Giving AI the Right Context]] for repo maps, docs and screenshots.

## The loop at a glance

```text
   ┌────────────── update CLAUDE.md / DECISIONS.md / NEXT.md with what you learned ─────────────┐
   ▼                                                                                            │
 Brief ─► Explore ─► Plan ─► You edit + approve ─► Build 1 slice ─► Test ─► Run app ─► Review ─► Commit
  (you)   (subagent)  (plan mode)                  (small diff)     (hook)  (evidence)  (fresh ctx)
```

| Phase | Your job | Agent's job | Evidence you want | Typical tool |
|---|---|---|---|---|
| 0. Set up | Instruction file, hooks, fast test command | — | `/context` shows CLAUDE.md loaded | [[CLAUDE.md and AGENTS.md Templates per Project Type]] |
| 1. Brief | Goal, criteria, boundaries | — | A brief you could hand a stranger | [[AI Task Brief and Acceptance Criteria Templates]] |
| 2. Explore | Point at the area | Read, summarise, list questions | Short summary + file list | Explore subagent, `@file` |
| 3. Plan | Cut scope, fix wrong assumptions | Propose steps, files, tests, risks | Numbered plan you edited | Plan mode |
| 4. Build | Watch the first edits, interrupt early | One slice, small diff | `git diff --stat` matches the plan | Normal/auto mode |
| 5. Test | Check tests test behaviour | Write test first, run it | Failing then passing output | Stop hook, test subagent |
| 6. Run | Look at it | Launch, screenshot, read logs | Screenshot / log / console output | Run skill, Playwright, Studio MCP |
| 7. Review | Read every line of logic | Self-review in fresh context | Findings list, fixes | `/code-review`, reviewer subagent |
| 8. Commit | Approve the message | Commit, update notes | One clean commit | git |

## Phase 0: set up the repo once

- Instruction file with exact commands and versions: [[CLAUDE.md and AGENTS.md Templates per Project Type]].
- One **fast** test command (under ~60 s) the agent can run after every slice.
- A formatter that runs from the CLI (`dotnet format`, `prettier`, `stylua`, `cargo fmt`, `gdformat`).
- Deny rules for secrets (`Read(./.env)`, `Read(./**/*.pfx)`), shown in [[AI Coding Assistant Workflow]].
- Commit everything before the first agent session. A clean tree makes every diff reviewable and every mistake revertible.
- Git conventions: [[Git Conventions and Templates]].

## Phase 1–2: brief and explore

Exploration fills context with file reads, so push it into a subagent and keep only the findings. The built-in **Explore** subagent is read-only and fast; Claude picks a thoroughness level (quick, medium, very thorough) (sub-agents docs, checked 2026-11-28).

```text
Use a subagent to explore how <feature> works today. Read-only.
Report: entry points, the 5–10 files involved with one line each, the data flow,
existing tests that cover it, and anything that looks fragile. No code changes.
```

Useful extras:
- `@src/Services/ProfileService.cs` puts a file into the conversation directly (up to the Read tool's limit, about 25,000 tokens by default; text files over 256 KB aren't included). `@folder` gives a listing, not contents. An `@` reference also pulls in `CLAUDE.md` files from that folder and its parents (common-workflows docs).
- A **code intelligence plugin** (LSP) for C#, TypeScript or Rust gives go-to-definition and live type errors, which saves file reads (costs docs).
- Ask for a glossary of project terms on unfamiliar code.

## Phase 3: plan

Plan mode reads files and proposes a plan but makes no edits until you approve. Start it with `claude --permission-mode plan`, or press `Shift+Tab` until the status bar shows plan mode on. The docs mention editing the plan in your text editor before approving (common-workflows docs, checked 2026-11-28; the exact key for that is **unverified** here).

What a good plan contains (ask for this shape):

```markdown
## Plan: <task>
1. Files to change: <path> — <why>  (no others)
2. New types/functions: <name> — <responsibility>
3. Tests: <test names> — which acceptance criterion each covers; written first
4. Order of slices: <slice 1 runnable on its own>, <slice 2> …
5. Risks / unknowns: <list>; how I'll check each
6. Out of scope: <things I noticed but won't touch>
7. Verification: <exact commands>, <manual check>
```

Review the plan with these questions:

| Question | If the answer is bad |
|---|---|
| Does it touch files outside the brief's boundaries? | Cut them or ask why |
| Does it add a dependency? | Ask for a no-dependency version first ([[Dependency and Supply-Chain Hygiene]]) |
| New interface/factory/abstraction used once? | Delete it; inline |
| Does every acceptance criterion map to a test or a manual check? | Add them |
| Is slice 1 runnable and testable on its own? | Re-slice |
| Any "I'll also refactor…"? | Move to a separate task |

For big or risky work, have the plan written to `docs/PLAN.md` (or `docs/specs/<id>/plan.md`) so the next session can pick it up after `/clear`. That's the SPEC → PLAN → TASKS flow in [[Writing Specs for AI Coding Agents]].

**Skip planning** for typo-level or one-line changes you already understand. Planning has overhead (best-practices docs).

## Phase 4: build in small diffs

- **One slice per turn.** "Implement slice 1 only, then stop and show `git diff --stat` and the test output."
- **Watch the first edits.** If it's heading the wrong way, press `Esc` to stop right away (costs docs), then `/rewind` rather than arguing.
- **Commit after each green slice.** Small commits make bisecting AI regressions trivial.
- **Scope guard in the prompt:** "Only change files under `src/Rules/` and `tests/Rules/`. If you need more, stop and ask."
- **No drive-by edits:** reject diffs that reformat or rename unrelated code.

### Checkpoints and rewind (confirmed 2026-11-28)

| Fact | Detail |
|---|---|
| When a checkpoint is made | Before each prompt you send that starts a turn |
| How many kept | File snapshots for the 100 most recent checkpoints per session |
| Survives resume | Yes, saved with the conversation |
| Retention | Snapshots deleted about 30 days after the session last saved one (`cleanupPeriodDays`) |
| Open the menu | `/rewind` (alias `/undo`), or `Esc` twice with an empty prompt |
| Options | Restore code and conversation · Restore conversation · Restore code · Summarize from here · Summarize up to here · Never mind |
| Not tracked | Files changed **only** by shell commands; edits made by most subagents (background forked skills, background `/code-review --fix`); your manual edits outside Claude; other sessions' edits; symlinked or hard-linked files (pnpm hard-links!) |
| Branch instead | `/branch` or `claude --continue --fork-session` to try another approach and keep the original session |

Rules that follow from this:
- **Git commit before letting the agent run scripts that write files** (code generators, `dotnet ef migrations add`, `rojo build`, `npm install`). Checkpoints won't undo those.
- After a subagent edits files, review and commit or `git restore` them; `/rewind` may not.
- "Summarize from here" is a targeted `/compact`: good for squashing a long debugging detour while keeping the original brief.

## Phase 5: tests

- Ask for the test first on bug fixes, and to **show it failing** before the fix. A test that never failed proves nothing.
- Fast tests run after each slice; slow suites (UI, integration with Docker, Studio play tests) run before commit or in CI.
- Push verbose test output into a subagent or trim it with a hook (below), so 2,000 lines of passing tests don't fill the context.
- Test prompts and Given/When/Then formats: [[AI Task Brief and Acceptance Criteria Templates]].

## Phase 6: run the app and collect evidence

Tests passing is not the same as the feature working. Get evidence from the running thing:

| App type | How the agent can see it run | What to ask for |
|---|---|---|
| WPF / WinUI | Launch the exe, read the log file, screenshot via a test harness or [[UI Automation for Desktop and Web]] | Log lines proving the code path ran; a screenshot |
| Web (Next.js, Astro) | Dev server + Playwright, or a browser tool | Screenshot at 375 and 1280 px, console errors, network failures |
| Chrome extension | Playwright with the unpacked extension | Service worker console, popup screenshot |
| API | `curl`/`Invoke-RestMethod` against the running server, or integration tests | Status codes and bodies for happy and error paths |
| Discord bot | Test guild | Bot reply screenshot or log |
| Roblox | Roblox Studio MCP (play, console output, screen capture) | Output log during a play test; screenshot of the UI |
| Godot | Headless test run, or run the game and read the Output panel | Errors/warnings list, a short description of what was seen |
| Expo | Dev build on a device/emulator | Screenshot, Metro errors |

Ask "what did you check by running it, and what must I check by hand?" every time. The answer tells you what is still unverified. Some setups include a `run` skill that launches and drives the app; use whatever your setup provides.

## Phase 7: review loop

1. `git diff --stat` yourself. Unexpected files = stop.
2. Fresh-context review: `/code-review` (reviews the diff in a context that never saw your conversation, per [[AI Coding Assistant Workflow]]) or a read-only reviewer subagent.
3. Quality pass: `/simplify` cleans up reuse and over-complication without hunting bugs (available as a bundled skill in this setup; **unverified** as a standard command for everyone).
4. You read every changed line of logic with [[Reviewing AI-Generated Code Checklist]].
5. Fix findings in the **same** session if small; for big ones, rewind and re-brief.

Don't ask the session that wrote the code "is this correct?" and accept "yes". It's anchored on its own reasoning.

## Hooks that run the boring checks

Hook mechanics (events, matchers, exit code 2 blocks, JSON on stdin, `${CLAUDE_PROJECT_DIR}`) and three ready PowerShell scripts (format edited C# file, protect a folder, test gate on Stop) are in [[AI Coding Assistant Workflow]]. Here are extra recipes for the loop.

### Trim noisy test output before it reaches context

The costs docs show a `PreToolUse` hook on `Bash` that rewrites a test command to keep only the last 100 lines, returning `hookSpecificOutput.updatedInput`. A PowerShell version for `dotnet test`:

Not run — check before use.
```powershell
# .claude/hooks/trim-test-output.ps1  (PreToolUse, matcher "Bash")
$in  = [Console]::In.ReadToEnd() | ConvertFrom-Json
$cmd = [string]$in.tool_input.command
if ($cmd -match '^(dotnet test|pnpm vitest run|pnpm test)(\s[^;&|<>`$]*)?$') {
    $newInput = $in.tool_input | ConvertTo-Json -Depth 5 | ConvertFrom-Json -AsHashtable
    $newInput.command = "$cmd 2>&1 | Select-Object -Last 100"
    @{ hookSpecificOutput = @{ hookEventName = 'PreToolUse'; updatedInput = $newInput } } |
        ConvertTo-Json -Depth 5 -Compress
} else {
    '{}'
}
exit 0
```

`ConvertFrom-Json -AsHashtable` needs PowerShell 7 (`pwsh`), not Windows PowerShell 5.1. The rewritten command assumes the Bash tool runs PowerShell; if it runs Git Bash, use `| tail -n 100` instead. Check with `/hooks` and a debug file (`claude --debug-file ./claude-debug.txt`).

### Lint the edited TypeScript file

Not run — check before use.
```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "pwsh -NoProfile -File \"${CLAUDE_PROJECT_DIR}/.claude/hooks/lint-ts.ps1\"", "timeout": 60 }
        ]
      }
    ]
  }
}
```

Not run — check before use.
```powershell
# .claude/hooks/lint-ts.ps1 : eslint --fix the edited file; report remaining errors back to Claude
$in   = [Console]::In.ReadToEnd() | ConvertFrom-Json
$path = [string]$in.tool_input.file_path
if ($path -match '\.(ts|tsx)$' -and (Test-Path $path)) {
    $out = pnpm exec eslint --fix --max-warnings 0 $path 2>&1
    if ($LASTEXITCODE -ne 0) {
        [Console]::Error.WriteLine("ESLint errors in ${path}:`n$($out | Out-String)")
        exit 2   # PostToolUse: the edit already happened; stderr is fed back so Claude fixes it
    }
}
exit 0
```

### Luau: selene on the edited file

Not run — check before use.
```powershell
# .claude/hooks/selene.ps1 : PostToolUse on Edit|Write for .luau/.lua files
$in   = [Console]::In.ReadToEnd() | ConvertFrom-Json
$path = [string]$in.tool_input.file_path
if ($path -match '\.(luau|lua)$' -and (Test-Path $path)) {
    stylua $path *> $null
    $out = selene $path 2>&1
    if ($LASTEXITCODE -ne 0) { [Console]::Error.WriteLine(($out | Out-String)); exit 2 }
}
exit 0
```

Keep hooks **fast and quiet**. A hook that takes 40 s after every edit makes the whole session crawl; move slow checks to the `Stop` gate or CI.

### Python: ruff on the edited file

Not run — check before use. Same `PostToolUse` registration as the TypeScript hook, pointing at this script.

```powershell
# .claude/hooks/ruff.ps1 : format + lint the edited .py file; feed remaining errors back
$in   = [Console]::In.ReadToEnd() | ConvertFrom-Json
$path = [string]$in.tool_input.file_path
if ($path -match '\.py$' -and (Test-Path $path)) {
    uv run ruff format $path *> $null
    $out = uv run ruff check --fix $path 2>&1
    if ($LASTEXITCODE -ne 0) { [Console]::Error.WriteLine(($out | Out-String)); exit 2 }
}
exit 0
```

### Svelte / SvelteKit: svelte-check at the Stop gate

`svelte-check` type-checks the whole project, which is too slow for every edit. Run it from the `Stop` hook (or the test gate script from [[AI Coding Assistant Workflow]]) with `npm run check`, and treat any error as "not finished". Rules the agent keeps breaking are in [[Template - SvelteKit 3 App]] ("Common AI mistakes").

## When the loop breaks: recovery playbook

| Symptom | Likely cause | Recovery |
|---|---|---|
| Diff touches 20 files for a small feature | Plan too vague, or the agent "improved" unrelated code | Rewind; re-plan with an explicit file list; add "touch only these files" |
| Tests pass but the feature does not work | Tests mock the thing under test, or no run step | Mutation check; require Phase 6 evidence |
| Same error after two fix attempts | Wrong mental model | Stop; ask for three hypotheses and a way to test each; or rewind and re-brief with the full error |
| Agent invents an API or package | Version not stated, docs not checked | State versions; make it fetch the official doc page; reject unknown packages |
| Agent keeps reverting your manual fix | Instruction not in durable context | Put the rule in `CLAUDE.md`; mention the file and line |
| Context filling up mid-task | Large file reads, long logs | Summarise to `docs/NEXT.md`, `/clear`, resume from the summary |
| Agent says "done" with failing CI | Local commands differ from CI | Copy CI commands into `CLAUDE.md`; Stop hook runs them |
| UI "looks off" after the agent's pass | No target or tokens | References, tokens and [[Premium UI Polish Pass - Checklist per Platform]] as acceptance criteria |

## Loop variants per project type

| Project | Explore | Build slice | Run step (evidence) |
|---|---|---|---|
| Roblox (Rojo) | Read the service and its remotes | One server service + its client controller | Studio multi-client play test; Output log; screenshot on phone emulator |
| Discord bot | Read the cog/command and error handler | One command or component | Dev guild: run the command, screenshot or log; error path tested |
| Mobile (Expo/Flutter) | Screen + state + API client | One screen state at a time | Dev build on device/emulator; screenshots at small and large sizes |
| Web SaaS | Route, data access, auth check | One route/action | Playwright run + screenshots at 375/1280 px; network errors |
| Desktop (WPF/WinUI) | View, view model, service | View model + tests first, then view | App launched; log line; screenshot at 100% and 150% scaling |
| Game (Godot/Unity) | Scene/script tree | One mechanic | Headless tests + a short play session note or clip |
| CLI | Command tree, exit codes | One subcommand | Run with real args, `--json`, piped output, Ctrl+C |

## Subagents in the loop

Confirmed frontmatter fields (sub-agents docs, checked 2026-11-28): `name` and `description` required; optional `tools`, `disallowedTools`, `model` (`sonnet`, `opus`, `haiku`, `fable`, full id or `inherit`), `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory` (`user`/`project`/`local`), `background`, `omitClaudeMd`, `effort`, `isolation: worktree`, `color`, `initialPrompt`. Locations by priority: managed → `--agents` flag → `.claude/agents/` → `~/.claude/agents/` → plugin `agents/`. Built-ins: **Explore**, **Plan**, **general-purpose**. Invoke automatically by description, by asking, with `@"name (agent)"`, or run a whole session as one with `claude --agent <name>`. Subagents can nest up to three layers by default.

A cheap test-runner subagent that keeps logs out of your context:

```markdown
---
name: test-runner
description: Runs the project's test commands and reports only failures with file:line and the assertion message. Use after any code change, or when asked to run tests.
tools: Bash, Read, Grep
model: haiku
maxTurns: 6
---
Run the fast test command from CLAUDE.md. If it passes, reply "PASS: <n> tests" and nothing else.
If it fails, list each failing test: name, file:line, expected vs actual, and the 5 most relevant
stack lines. Don't fix anything. Don't run other commands.
```

A worktree-isolated spike agent:

```markdown
---
name: spike
description: Tries a risky approach in an isolated git worktree and reports whether it works. Use when I say "spike" or "try it in a worktree".
isolation: worktree
model: sonnet
---
Implement the requested experiment in this worktree only. Build and run the fast tests.
Report: what you tried, what worked, what broke, diff size, and a recommendation (adopt / adapt / drop).
```

The docs note an `isolation: worktree` copy branches from your **default branch**, not your current `HEAD`, unless configured otherwise. Commit or push what the spike needs first.

## Skills in the loop

Confirmed (skills docs, checked 2026-11-28): skills live in `.claude/skills/<name>/SKILL.md` (project), `~/.claude/skills/` (personal), nested `<subdir>/.claude/skills/`, or plugins (`/plugin:skill`). `.claude/commands/<name>.md` still works and creates `/<name>`; a skill with the same name wins. Keep `SKILL.md` under **500 lines**; the description plus `when_to_use` is cut at **1,536 characters** in the listing. Arguments: `$ARGUMENTS`, `$0`/`$ARGUMENTS[0]`, named `$name` via `arguments`. `` !`command` `` at line start runs a command before Claude sees the skill and pastes the output in. `context: fork` runs the skill in a subagent (default `general-purpose`) that doesn't see your conversation; forked skills run in the background unless `background: false`.

A pre-commit check skill that injects live state:

```markdown
---
name: ship-check
description: Pre-commit check for the current change. Use when I say "ship check", "ready to commit?" or "check before commit".
disable-model-invocation: true
---
Current change:
!`git status --short`
!`git diff --stat`

1. Compare the diff with the task brief in this conversation. List files changed that the brief didn't mention.
2. Run the build, lint and fast test commands from CLAUDE.md. Paste the last 15 lines of each.
3. Walk the "Quick pass" in the Reviewing AI-Generated Code checklist for every changed file.
4. Draft a Conventional Commits message. Do not commit; show it to me.
```

More skill ideas and the plugin layout: [[Claude Code Skills and Plugins for Your Own Workflow]].

## Parallel work with worktrees

- `claude --worktree feature-auth` starts an isolated session on its own checkout and branch; run another name in a second terminal (common-workflows docs). Worktrees created by Claude live under `.claude/worktrees/` (memory docs mention path-scoped rules there). The repo needs at least one commit.
- `.worktreeinclude` lists untracked files to copy into new worktrees (named in the docs; exact syntax **unverified** here). Never use it to copy real secrets around; use placeholders or the OS credential store.
- A git-ignored `CLAUDE.local.md` exists only in the worktree where you made it. Import a file from your home folder to share personal notes.
- Each worktree needs its own `dotnet restore` / `pnpm install`.
- Merge one branch at a time; rebase the other.
- Two sessions must never edit the same files.

Manual worktrees (`git worktree add`) are in [[AI Coding Assistant Workflow]].

## Keeping context small

The whole conversation is sent with every request, so a one-line question in an all-day session still costs the whole history (costs docs). Habits:

| Habit | Why |
|---|---|
| `/clear` between unrelated tasks (`/rename` first, `/resume` to return) | Stale context costs tokens every turn and confuses the model |
| `/compact Focus on <x>` before a long next phase | Keeps what matters; you can add "Compact instructions" to CLAUDE.md |
| Subagents for exploration, test runs, log reading | Verbose output stays in their context |
| Skills instead of CLAUDE.md for procedures | Bodies load only when used |
| Path-scoped `.claude/rules/` | Load only for matching files |
| CLI over MCP where both exist (`gh`, `az`, `sentry-cli`) | CLIs add no tool listing; MCP tool definitions are deferred but still cost names and instructions |
| Disconnect unused MCP servers (`/mcp`) | Less noise; fewer injection paths |
| `/context` | See what's taking space |
| Paste the relevant 40 lines of a log, not 4,000 | See [[Giving AI the Right Context]] |

### When to reset

| Signal | Do |
|---|---|
| It forgets a rule it followed an hour ago | `/compact` with focus, or write `NEXT.md` and `/clear` |
| You've corrected the same mistake twice | Add a rule to CLAUDE.md (or a hook), then `/clear` |
| The approach is wrong after 2 attempts | `/rewind` to before the approach; re-brief with what you learned |
| Task finished | Commit, update `NEXT.md`, `/clear` |
| Switching to unrelated work | `/clear` (it's free; compaction isn't) |
| After a break longer than the cache lifetime | Expect a cache miss on the next message; consider `/clear` and a short re-brief |

A handoff prompt before clearing:

```text
Write docs/NEXT.md (max 15 lines): what's done (with commit ids), what's left as a checklist,
decisions made and why, gotchas, and the exact command to resume testing. Then stop.
```

## Cost and usage-limit awareness

Facts from the costs docs (checked 2026-11-28):
- `/usage` shows session tokens and an estimated dollar figure; on Pro/Max/Ultra/Team/Enterprise it also shows plan usage bars, which skills, subagents, plugins and MCP servers used what share, and recommendations (press `f` to apply some, v2.1.305+).
- Subscription seats draw from a **rolling five-hour window and a weekly window** (stated for Team/Enterprise; the "session limit" and "weekly limit" messages apply to subscription plans). Hitting a session or weekly limit can't be fixed by `/model`; a model-specific limit can.
- Enterprise averages quoted: about **$13 per developer per active day**, $150–250 per month, under $30/day for 90% of users.
- Sonnet handles most coding; reserve Opus for hard architecture or multi-step reasoning; `model: haiku` for simple subagents.
- Thinking tokens bill as output. Lower `/effort` for simple tasks. Thinking can't be turned off on the 5.5 models.
- Agent teams use about **7× more tokens** than a normal session in plan mode; they're off by default.
- `/compact` is itself a big request; `/clear` costs nothing.
- Background usage: session recaps, idle compaction, prompt suggestions, `/loop` tasks and goal check-ins can spend while you're idle.
- `/insights` writes a report on friction in your recent sessions.

Solo-dev habits:
1. One task per session; `/clear` after each commit.
2. Default to Sonnet; switch up for the plan of a hard feature, then back down to build.
3. Don't leave `/loop` or scheduled tasks running on big contexts.
4. When you hit the five-hour limit mid-task: commit, write `NEXT.md`, and resume later from the file, not from memory.
5. CI or headless runs (`claude -p`) use an API key with its own spend cap, never your personal login ([[Claude Code Skills and Plugins for Your Own Workflow]]).

## A daily routine (copy into your project notes)

```markdown
## Session start
- [ ] `git status` clean; pull; on a task branch (or `claude --worktree <task>`)
- [ ] Read docs/NEXT.md; pick ONE task from docs/TASKS.md
- [ ] Paste the task brief (template note); plan mode on

## Per slice
- [ ] Plan edited and approved
- [ ] Test written and seen failing
- [ ] Slice built; `git diff --stat` matches the plan
- [ ] Fast tests pass (hook); app run and evidence collected
- [ ] Fresh-context review; fixes applied
- [ ] Commit (Conventional Commits)

## Session end
- [ ] NEXT.md updated; CHANGELOG Unreleased updated
- [ ] New rule learned? → CLAUDE.md or a hook
- [ ] New lesson for the vault? → the matching note
- [ ] `/clear`
```

## Worked example

**Goal:** add a `/remind` slash command to an example TypeScript Discord bot ("remind me in 2h to check the build"), using the full loop, in about one hour of agent time.

1. **Set-up (once).** The repo has `CLAUDE.md` from the Discord bot template in [[CLAUDE.md and AGENTS.md Templates per Project Type]], a PostToolUse hook running Biome on edited files and a Stop hook running `pnpm test` ([[#Hooks that run the boring checks]]).
2. **Brief.** Paste a feature brief ([[AI Task Brief and Acceptance Criteria Templates]]) with ACs: *Given* a user runs `/remind in:2h text:check the build`, *when* 2 hours pass, *then* the bot DMs them the text; durations over 30 days are rejected; reminders survive a bot restart; a user can have at most 25 pending reminders.
3. **Explore.** "Read `src/commands/`, `src/db/` and how existing commands are registered. Don't write code yet. Summarise in 10 lines." The agent finds commands are auto-registered from `src/commands/*.ts` and SQLite is already in use.
4. **Plan** (plan mode, `Shift+Tab`). The plan lists: a `reminders` table, a duration parser with tests, the command, a scheduler that loads pending reminders on start-up and checks every 30 s. You cut "a web dashboard for reminders" from the plan — not in the brief.
5. **Build in slices**, committing after each green step:
   - Slice 1: `parseDuration("2h") → 7_200_000 ms` with tests for `90m`, `1d2h`, `0m`, `31d`, garbage.
   - Slice 2: the table and repository functions, tested against an in-memory SQLite DB.
   - Slice 3: the command handler (ephemeral reply "I'll remind you <t:1798761600:R>").
   - Slice 4: the scheduler, with an injected clock so tests can jump 2 hours.
6. **Run the app.** Start the bot against a test server, run `/remind in:1m text:test`, wait, see the DM; restart the bot mid-wait and confirm it still fires.
7. **Review.** A fresh-context subagent reviews the diff with [[Reviewing AI-Generated Code Checklist]]; it flags that the scheduler swallows DM failures (user has DMs closed). Fix: log and mark the reminder `failed` instead of retrying forever.
8. **Done.** Tick [[Definition of Done Checklists per App Type]] for a bot feature, update `NEXT.md`, `/clear` before the next task.

The prompt for step 5, slice 1 (Not run — check before use.):
```text
Implement slice 1 only: src/lib/parse-duration.ts exporting parseDuration(input: string): number | null.
Accept combinations of d, h, m (e.g. "1d2h", "90m"); reject 0, anything over 30 days, and unknown units.
Write tests first in src/lib/parse-duration.test.ts covering every AC case above, run them and show me
they fail, then implement until they pass. Don't touch any other file. Stop after `pnpm test` is green.
```

## Second worked example: SvelteKit settings page with form actions

**Situation:** add a "notification preferences" page to a SvelteKit 3 app ([[Template - SvelteKit 3 App]]).

1. **Brief:** acceptance criteria in Given/When/Then: saving works with JS disabled; invalid email shows an inline error; another user's settings are never readable; UI passes the web section of the polish checklist.
2. **Explore (plan mode):** the agent reads `hooks.server.ts`, the existing todos route (the pattern to copy) and `src/env.ts`. It finds there is no per-user data layer yet and says so in the plan.
3. **Plan approved with edits:** add `src/lib/server/settings.ts` (owner-scoped functions + Vitest tests) first; route second; UI third. Edited the plan to remove a proposed new dependency (a form library) — form actions are enough.
4. **Slice 1:** data module + tests (seen failing, then passing). `npm test` output pasted.
5. **Slice 2:** `+page.server.ts` with `load` and a `save` action using Zod; the agent first used `$app/stores` — the Stop hook's `npm run check` failed, and it switched to `$app/state`.
6. **Slice 3 (UI):** form with `use:enhance`, pending state and inline errors; screenshots at 375 and 1280 px in light and dark.
7. **Run step:** built and ran the server; submitted with JS disabled via `curl` (form-encoded POST with an `Origin` header) to prove progressive enhancement; a cross-origin POST returned 403.
8. **Review:** fresh-context review found the action trusted a hidden `userId` field — Block. Fixed to use `locals.user.id`. Committed as three Conventional Commits.

## What great looks like
- [ ] Every non-trivial task goes explore → plan (edited and approved) → small slices → tests → run → fresh review → commit.
- [ ] Each slice is reviewable in under 10 minutes and committed separately.
- [ ] Hooks format and lint every edit; a Stop gate runs the fast suite (and `svelte-check`/`tsc`/`mypy` where relevant).
- [ ] Every "done" comes with run evidence from the actual app (screenshots, logs, HTTP responses), not just tests.
- [ ] Context stays small: subagents for exploration, `/clear` between tasks, handoff files instead of long chats.
- [ ] Irreversible actions (push to main, tags, publishing, migrations on shared data) stay with a human.
- [ ] Repeated agent mistakes become `CLAUDE.md` rules the same day.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Starting to edit before a plan is agreed | Wrong approach baked into a big diff | Plan mode first for anything non-trivial |
| One giant diff for the whole feature | Unreviewable; hard to rewind | Slices with commits |
| Writing tests after the code, shaped to pass | Tests prove nothing | Test first from acceptance criteria; see it fail |
| Claiming success from a build alone | Feature may not run | Phase 6 run evidence |
| Fixing by loosening tests or adding suppressions | Hidden regressions | Universal task DoD forbids it |
| Retrying the same fix repeatedly | Wasted context | Two strikes, then hypotheses or rewind |
| Running long commands with full output into context | Context bloat | Trim hooks, subagents |
| Doing irreversible operations "to finish the task" | Damage outside the sandbox | Stop and ask |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Approving a plan you skimmed | Read it like a PR; cut layers and scope before approving |
| Relying on `/rewind` after a code generator or `npm install` ran | Shell-only changes aren't tracked. Commit first |
| Subagent edits not undone by rewind | Review and commit/restore subagent work with git |
| pnpm repos: rewind skips hard-linked files | Expect "skipped N files"; use git |
| Stop hook runs the full suite | Gate on the fast project only; CI runs the rest |
| Hook written for bash on Windows | `pwsh -NoProfile -File`; PowerShell 7 for `-AsHashtable` |
| Spike worktree missing your latest work | It branches from the default branch; commit/push first or configure it |
| One session all day | `/clear` per task; handoff via `NEXT.md` |
| `/compact` as a habit instead of `/clear` | Compaction costs a big request; clear when you don't need continuity |
| Arguing with a wrong approach for five turns | Rewind and re-brief after the second failed attempt |
| Letting the agent push, tag or publish | Keep irreversible steps manual; skills print commands instead |
| MCP servers installed "just in case" | Each adds tool names and is an injection path; disable unused ones |
| Slices too big to review | One behaviour per slice; if the diff is over ~300 lines, ask for a split |

## FAQ

**Is plan mode worth it for small tasks?** Skip it for one-line fixes and typo-level changes. Use it whenever the change touches more than one file or you can't describe the diff in a sentence.

**How small is a "small diff"?** Something you can review properly in under 10 minutes — usually under ~200–300 changed lines and one behaviour.

**Should the agent write the tests or me?** Let it write them from your acceptance criteria, but read them first: a test that passes before the feature exists tests nothing. See [[Reviewing AI-Generated Code Checklist]].

**When should I `/clear` versus `/compact`?** `/clear` between unrelated tasks (cheap, fresh context); `/compact` only when you must keep the thread of a long task. Write `NEXT.md` before either.

**Can I run two agents at once on one repo?** Yes, in separate git worktrees (`claude --worktree`), each on its own branch. Don't let two sessions edit the same files.

**What should never be automated by the agent?** Pushing to `main`, tagging releases, publishing packages, running migrations on production, spending money. Keep those manual or behind a skill that prints the command.

**The agent keeps going in circles — what now?** After two failed attempts, rewind to the last good checkpoint, re-brief with what you learned (the error, the file that matters), and narrow the slice.

**Does this loop work for Roblox or game engines?** Yes; the "run the app" step becomes Studio play-testing or running the game scene, and tests run in Lune/Jest-Lua or the engine's test runner. See [[Testing Roblox Games]].
**Which checks should run on every edit versus at the end?** Per edit: format and single-file lint (fast). At Stop: type-check of the project (`tsc`, `svelte-check`, `mypy`) and the fast test suite. In CI: everything.

**How does the loop change for a Discord bot or Roblox game?** Only the run step: a dev guild for bots, a multi-client Studio play test for Roblox (table "Loop variants per project type").

## Unverified / changes fast

- Claude Code changes weekly. Commands, flags and version numbers here (`/rewind`, `/undo`, `/branch`, `--worktree`, `--fork-session`, `/usage` `f` key v2.1.305, `/insights`) were read from the docs on 2026-11-28.
- The key for editing a plan in your editor, and the exact `.worktreeinclude` syntax, are **unverified** here.
- `/simplify` and a `run` skill exist in this setup; whether they ship for every user is **unverified**.
- The PowerShell trim-output hook adapts the bash example from the costs docs; the `updatedInput` shape is from that page, the script is untested.
- Five-hour and weekly windows are documented for Team/Enterprise seats; how Pro/Max windows are sized is on claude.com/pricing and the help centre (**unverified** here).
- Enterprise cost averages are Anthropic's figures and won't match a solo Pro/Max user.
- The ruff hook assumes `uv` is on PATH for the hook's shell; adjust for your setup.

## Real-world references

- [[Reference Repos - Developer Tools, Editors and AI Apps]] — open-source agent tooling and AI-assisted editors.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — why irreversible steps stay manual.
- [[Talks, Courses and Channels Worth Your Time]] — talks on working with coding agents.
- Claude Code overview — https://code.claude.com/docs/en/overview
- Claude Code best practices — https://code.claude.com/docs/en/best-practices
- Claude Code hooks reference — https://code.claude.com/docs/en/hooks
- AGENTS.md (shared instruction-file convention) — https://agents.md/

## Sources

- https://code.claude.com/docs/en/checkpointing — checkpoint timing, 100 checkpoints, 30-day retention, rewind options, what isn't tracked, `/branch` and `--fork-session` (checked 2026-11-28)
- https://code.claude.com/docs/en/common-workflows — plan mode (`--permission-mode plan`, `Shift+Tab`), `claude --worktree`, subagent research, `@` references and size limits, images, `--continue`/`--resume`, `claude -p` (checked 2026-11-28)
- https://code.claude.com/docs/en/sub-agents — frontmatter fields, locations, built-in agents, invocation, nesting depth, `isolation: worktree` (checked 2026-11-28)
- https://code.claude.com/docs/en/skills — locations, frontmatter, arguments, `!` injection, 500-line and 1,536-character limits, `context: fork` (checked 2026-11-28)
- https://code.claude.com/docs/en/costs — `/usage`, limits, averages, reducing tokens, trim-output hook, agent teams 7× (checked 2026-11-28)
- https://code.claude.com/docs/en/memory — worktree paths, `CLAUDE.local.md` per worktree (checked 2026-11-28)
- https://code.claude.com/docs/en/hooks and /best-practices — via [[AI Coding Assistant Workflow]] (checked 2026-11-27)
- [[Template - SvelteKit 3 App]] build check (2026-12-01): the wrong hook-type import (`@sveltejs/kit` instead of `@sveltejs/kit/hooks`) was a real error in that check; the `$app/stores` slip in the second worked example is illustrative.

## Related

- [[CLAUDE.md and AGENTS.md Templates per Project Type]] · [[AI Task Brief and Acceptance Criteria Templates]] · [[Reviewing AI-Generated Code Checklist]] · [[Definition of Done Checklists per App Type]] · [[Giving AI the Right Context]]
- [[AI Coding Assistant Workflow]] · [[Working with AI Coding Assistants]] · [[Writing Specs for AI Coding Agents]] · [[Claude Code Skills and Plugins for Your Own Workflow]]
- [[Git Conventions and Templates]] · [[Git and GitHub Workflow for a Solo Dev]] · [[Solo Developer Testing Strategy]] · [[Debugging Techniques]] · [[AI Reference Guide]]
