---
created: 2026-11-28
updated: 2026-12-01
tags: [software, ai, claude-code, workflow]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "How to shape Claude Code around your own C#/.NET, TypeScript and Roblox work: CLAUDE.md memory, skills (SKILL.md), slash commands, subagents, hooks, MCP servers, permissions, plugins/marketplaces and headless runs, with ready examples (release checklist skill, code-review subagent, format-on-edit hook, vault-aware setup)."
use-when: ["setting up Claude Code for a new repo", "writing a reusable skill or slash command for a task I repeat", "adding a subagent for reviews or research", "running formatters or tests automatically with hooks", "packaging my skills, agents and MCP servers as a plugin"]
stack: [claude-code, csharp, dotnet, typescript, mcp]
level: intermediate
verified: 2026-11-28
---

# Claude Code Skills and Plugins for Your Own Workflow

> [!summary] TL;DR
> - **CLAUDE.md** = always-loaded instructions (user-level `~/.claude/CLAUDE.md`, project-level in the repo). Keep it short, specific and current.
> - **Skills** (`SKILL.md` with `name` + `description`) load on demand when the task matches: the right home for repeatable procedures (release checklist, new WPF feature, Roblox UI style).
> - **Subagents** (`.claude/agents/*.md`) get their own context, tools and model: use them for reviews, research and bulk reading.
> - **Hooks** in `settings.json` run your commands on events (after edits, before tool calls): format, lint, block dangerous commands.
> - **MCP servers** add tools (Roblox Studio, Figma, your own app); **plugins** bundle skills, commands, agents, hooks and MCP config for reuse. `claude -p` runs it headless in scripts/CI.

## Use this note when
- You're configuring Claude Code (CLI or desktop) for your own development, not building AI into a product.
- Read instead: [[AI Coding Assistant Workflow]] and [[Working with AI Coding Assistants]] for day-to-day habits, [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] for embedding the Agent SDK in tools, [[MCP for App Developers]] for MCP concepts.

## The building blocks

| Piece | Where it lives | Loaded | Best for |
|---|---|---|---|
| `CLAUDE.md` (user) | `~/.claude/CLAUDE.md` (`%USERPROFILE%\.claude\CLAUDE.md`) | Every session | Your global preferences and tool rules |
| `CLAUDE.md` (project) | Repo root (and subfolders) | Sessions in that repo | Build commands, architecture, conventions |
| Skill | `.claude/skills/<name>/SKILL.md` (project) or `~/.claude/skills/<name>/SKILL.md` (user), or inside a plugin | On demand, when the description matches or you invoke it | Procedures with steps, references, scripts |
| Slash command | `.claude/commands/<name>.md` | When you type `/<name>` | Short prompts you trigger by hand |
| Subagent | `.claude/agents/<name>.md` | When delegated to | Isolated review, research, bulk work |
| Hook | `.claude/settings.json` → `hooks` | On events | Deterministic automation and guardrails |
| MCP server | `claude mcp add …` or `.mcp.json` | Session start | External tools (Studio, Figma, your app) |
| Plugin | A folder/repo with `.claude-plugin/plugin.json` | Installed via `/plugin` | Sharing all of the above |
| Permissions | `settings.json` → `permissions` allow/deny | Always | Fewer prompts, safer defaults |

Paths and filenames follow Claude Code's documented layout as of 2026 (**unverified** in every detail; run `/help` or check the docs if one doesn't load).

## CLAUDE.md that actually helps

Not run — check before use.
```markdown
# SnipText — notes for Claude

## Build and test
- Build: `dotnet build SnipText.sln -c Debug`
- Test: `dotnet test --filter Category!=Eval` (evals call the API; run with `dotnet run --project tools/EvalRunner`)
- Format: `dotnet format` before committing

## Architecture
- WPF tray app (SnipText.App), shared logic in SnipText.Core, MCP server in SnipText.Mcp.
- Screen capture goes through `ICaptureService` only; never P/Invoke from view models.
- AI calls go through the proxy (`IAiClient`); no API keys in the client, ever.

## Conventions
- .NET 10, nullable on, CommunityToolkit.Mvvm, records for DTOs.
- Every applied setting change is recorded in `UndoLog`.
```

Rules: write what Claude can't infer from the code (commands, invariants, "never do X"), not a tour of the folder tree. Update it when conventions change. An Obsidian vault's `CLAUDE.md` (this one has one) is an example of a workflow-level file.

## Skills

A skill is a folder with a `SKILL.md`. The frontmatter `description` decides when it triggers, so write it as "use when…" with the words you'd actually type.

Not run — check before use.
```markdown
---
name: release-desktop-app
description: Release checklist for my Windows desktop apps (WPF/WinUI, MSIX or Velopack). Use when I say "release", "ship a version", "cut a build", or ask to bump the version and publish.
---

# Release a desktop app

1. Read `CHANGELOG.md` and the commits since the last tag; draft the new section (user-facing language).
2. Bump the version in `Directory.Build.props`.
3. Run `dotnet test` and `dotnet publish -c Release -r win-x64`; stop on any failure.
4. Check signing: run `scripts/verify-signature.ps1` on every exe and dll in `out/`.
5. Search the publish output for `sk-ant-` and other secrets; stop if found.
6. Show me the changelog and the file list; wait for my "go" before tagging or uploading.

References: `references/smartscreen.md` for signing errors.
```

Tips:
- Keep `SKILL.md` focused; put long references in files next to it and point to them.
- Scripts in the skill folder can be run by Claude (keep them deterministic).
- One job per skill; several small skills beat one giant one.
- Well-built published skills (for example Anthropic's `claude-api` skill or community Roblox skill packs) show the pattern: a router description plus references loaded on demand.

### Skill ideas for common projects

| Skill | Triggers on | Does |
|---|---|---|
| `new-wpf-feature` | "add a settings page", "new view" | MVVM scaffold, DI registration, tests, undo hook |
| `release-desktop-app` | "release", "ship" | Checklist above |
| `ai-feature-review` | "review the AI feature" | Walks [[Privacy, Safety and Prompt Injection Defences]] launch checklist + cost checks |
| `kb-note` | "write a note", "save this to my notes" | Follows your notes template (for this vault, [[Note Standard - AI Reference Format]]) |
| `roblox-ui-style` | "make a shop UI" | Your game's UI kit rules: sizes, colours, tween timings |
| `discord-command` | "add a slash command" | Command scaffold, permission check, rate limit, test |

## Slash commands (quick prompts)

Not run — check before use.
```markdown
<!-- .claude/commands/explain-error.md -->
Explain the build or test error in the last command output. Find the cause in the code, propose the smallest fix,
and apply it only after I confirm. If it's an environment problem (SDK missing, path), say so instead of editing code.
```

Type `/explain-error`. Arguments can be referenced in the file (`$ARGUMENTS`, **unverified** placeholder syntax).

## Subagents

Not run — check before use.
```markdown
---
name: dotnet-reviewer
description: Reviews C#/.NET changes for correctness, async misuse, disposal, nullability and Windows-specific pitfalls. Use after non-trivial C# edits or when I ask for a review.
tools: Read, Grep, Glob
model: sonnet
---

You review C# changes in this repo. Read the diff and the files it touches.
Report, in order of severity: bugs, async/await misuse (sync-over-async, missing ConfigureAwait in libraries,
fire-and-forget without error handling), IDisposable leaks, nullability holes, UI-thread violations, P/Invoke mistakes.
For each: file:line, why it's wrong, the fix. No style nitpicks unless they hide a bug. Don't edit files.
```

- Read-only tools for reviewers; give write tools only to agents meant to change code.
- A cheaper model for bulk reading is fine; keep the main session on the strongest model.
- Subagents start fresh: their description and prompt are all they know, so be specific.

## Hooks

Hooks run shell commands on events such as `PreToolUse`, `PostToolUse`, `UserPromptSubmit`, `Stop`. The hook receives event JSON on stdin.

Not run — check before use.
```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "pwsh -NoProfile -File .claude/hooks/format-cs.ps1" }]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [{ "type": "command", "command": "pwsh -NoProfile -File .claude/hooks/block-dangerous.ps1" }]
      }
    ]
  }
}
```

Not run — check before use.
```powershell
# .claude/hooks/format-cs.ps1 — format the edited C# file
$event = [Console]::In.ReadToEnd() | ConvertFrom-Json
$path = $event.tool_input.file_path
if ($path -and $path.EndsWith('.cs')) {
    dotnet format whitespace --include $path --verbosity quiet
}
exit 0
```

Not run — check before use.
```powershell
# .claude/hooks/block-dangerous.ps1 — refuse destructive commands
$event = [Console]::In.ReadToEnd() | ConvertFrom-Json
$cmd = "$($event.tool_input.command)"
if ($cmd -match 'git\s+push\s+.*--force|Remove-Item\s+.*-Recurse.*\\(Windows|Users)\b|rm\s+-rf\s+/') {
    [Console]::Error.WriteLine("Blocked by hook: destructive command")
    exit 2   # exit code 2 blocks the tool call and shows stderr to Claude
}
exit 0
```

Event field names (`tool_input.file_path`, `tool_input.command`) and the exit-code-2 convention were confirmed in the hooks reference on 2026-12-01 (see "Confirmed from the docs" below for the structured-deny JSON and exec form). Hooks are a guardrail, not a sandbox: keep real protections (git, backups, permissions) too.

## MCP servers in Claude Code

Not run — check before use.
```bash
# Project-scoped server shared via .mcp.json in the repo
claude mcp add sniptext --scope project -- "C:\Program Files\SnipText\SnipText.Mcp.exe"
claude mcp list
```

Useful ones for many setups: Roblox Studio, Figma, Blender, your own app's server ([[Building an MCP Server for Your App]]), the REA/Craft Anything reverse-engineering servers for teardown work ([[App Teardowns MOC]]). Each server's tool descriptions are untrusted input: install only ones you trust.

## Permissions

Not run — check before use.
```json
{
  "permissions": {
    "allow": ["Bash(dotnet build:*)", "Bash(dotnet test:*)", "Bash(git status)", "Bash(git diff:*)"],
    "deny": ["Bash(git push --force:*)", "Read(./**/*.pfx)", "Read(./.env)"]
  }
}
```

Allow the read-only and build commands you run constantly; deny secrets and destructive commands. Keep personal overrides in `settings.local.json` (not committed).

## Plugins and marketplaces

A plugin bundles skills, commands, agents, hooks and MCP config so you can install the same setup in every repo or share it.

Not run — check before use.
```text
my-dev-plugin/
├─ .claude-plugin/plugin.json      {"name": "dev-workflow", "version": "0.1.0", "description": "My .NET + AI app workflow"}
├─ skills/release-desktop-app/SKILL.md
├─ skills/ai-feature-review/SKILL.md
├─ agents/dotnet-reviewer.md
├─ commands/explain-error.md
├─ hooks/hooks.json
└─ .mcp.json
```

Install from a local folder or a git repo marketplace with `/plugin` (marketplace file `.claude-plugin/marketplace.json`). The layout and `plugin.json` fields were confirmed on 2026-12-01 (`plugin.json` is optional; `name` is the only required field); `/plugin` marketplace command forms remain **unverified**. `claude plugin validate` checks a plugin, and the `plugin-authoring` and `skill-creator` skills can scaffold and test them.

## Headless runs (scripts and CI)

Not run — check before use.
```bash
claude -p "Read CHANGELOG.md and the commits since v1.3.0; write release notes to docs/release.md" --output-format json
```

From C#, start it as a process and parse the JSON result; from TypeScript use the Agent SDK (`@anthropic-ai/claude-agent-sdk`). CI runs use an API key with its own spend limit, never your personal login.

## Decision guide

| You want… | Use |
|---|---|
| Claude to always know a rule | CLAUDE.md |
| A multi-step procedure you repeat | Skill |
| A one-line prompt you trigger by hand | Slash command |
| A second opinion with clean context | Subagent |
| Something to happen every time, deterministically | Hook |
| Claude to use an external app | MCP server |
| The same setup in many repos | Plugin |

## What the docs confirm (checked 2026-11-28)

| Fact | Detail |
|---|---|
| Personal skill path | `~/.claude/skills/<skill-name>/SKILL.md`, available in every project |
| Live reload | Edits to `SKILL.md` text are picked up live; for a skill folder that is also a plugin, changes to `hooks/`, `.mcp.json`, `agents/` and `output-styles/` need `/reload-plugins` |
| Symlinks | Claude Code follows a symlinked skill folder and loads the skill once even if it is reachable from several places — handy for sharing one skill between the vault and a repo |
| Plugin manifests | `.claude-plugin/plugin.json` for one plugin; `.claude-plugin/marketplace.json` lists several plugins in one repo (from third-party docs; **unverified** against the official reference) |
| Example marketplace | `/plugin marketplace add anthropics/skills` adds Anthropic's example skills repo (reported by a docs mirror; **unverified**) |
| Security | Skills can bundle scripts; read any third-party `SKILL.md` and its `scripts/` before installing |

## Worked example

**Goal:** turn the `ai-feature-review` idea into a working skill, add the reviewer subagent and hooks, and package all of it as a local plugin used by a desktop utility, a web backend and a Roblox project.

**Step 1 — scaffold the folder.**

Not run — check before use.
```powershell
$root = "$env:USERPROFILE\dev\dev-workflow-plugin"
New-Item -ItemType Directory -Force "$root\.claude-plugin", "$root\skills\ai-feature-review\scripts", "$root\agents", "$root\hooks" | Out-Null
@'
{ "name": "dev-workflow", "version": "0.1.0", "description": "My .NET, TypeScript and Roblox workflow: AI feature review, release checklist, reviewers and hooks" }
'@ | Set-Content -Encoding utf8 "$root\.claude-plugin\plugin.json"
```

**Step 2 — the skill.** Not run — check before use.

```markdown
---
name: ai-feature-review
description: Review an AI feature before shipping - key handling, cost caps, prompt injection, privacy, refusal and error states, evals. Use when I say "review the AI feature", "is this AI code safe to ship", "check my Claude integration", or before releasing anything that calls a model.
---

# AI feature review

1. Run `scripts/scan.ps1 <repo root>` and read its output first. Stop and report if it finds a key.
2. Find every call site of the model (Anthropic SDK, HttpClient to the proxy, HttpService in Luau).
3. For each call site, check and report pass/fail with file:line:
   - Key only on the server (or BYOK with DPAPI); none in client bundles, place files or appsettings.
   - Model id and effort come from server config; effort set explicitly.
   - `max_tokens` sized to the UI; per-user and daily dollar caps exist on the proxy.
   - `stop_reason` handled: refusal, max_tokens, tool_use; typed exception chain.
   - Untrusted content (files, web, player text) wrapped as data; tools least-privilege; no AI output grants items or runs commands.
   - Privacy: what leaves the device is listed in the UI; no secrets or stored credentials in prompts.
   - Golden set exists and was run after the last prompt change.
4. Finish with a table: item, status, fix. Do not edit files unless I ask.
```

**Step 3 — the deterministic part as a script** (Claude runs it; it doesn't have to "remember" regexes). Not run — check before use.

```powershell
# skills/ai-feature-review/scripts/scan.ps1
param([Parameter(Mandatory)] [string] $Root)
$patterns = @{
  'Anthropic key'        = 'sk-ant-[A-Za-z0-9_\-]{10,}'
  'Key in config'        = '"?(ANTHROPIC_API_KEY|AnthropicApiKey)"?\s*[:=]\s*"[^"$]'
  'Sampling params'      = '\b(temperature|top_p|top_k|TopP|Temperature)\s*[:=]'
  'Forced tool_choice'   = 'tool_choice[^\n]{0,40}(\"any\"|\"tool\")'
  'Thinking disabled'    = 'type\s*[:=]\s*"disabled"|ThinkingConfigDisabled|budget_tokens|BudgetTokens'
}
$files = Get-ChildItem -Path $Root -Recurse -File -Include *.cs,*.ts,*.tsx,*.js,*.json,*.luau,*.lua,*.env -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -notmatch '\\(node_modules|bin|obj|\.git)\\' }
foreach ($name in $patterns.Keys) {
  $hits = $files | Select-String -Pattern $patterns[$name] -List
  if ($hits) { "## $name"; $hits | ForEach-Object { "  $($_.Path):$($_.LineNumber)" } }
}
"scan complete: $($files.Count) files"
```

**Step 4 — add the reviewer subagent and hooks.** Copy `dotnet-reviewer.md` (above) into `agents/`, and put the `PostToolUse`/`PreToolUse` hook JSON into `hooks/hooks.json` with script paths relative to the plugin (use `"${CLAUDE_PLUGIN_ROOT}"/scripts/...` in shell form, or exec form with `args`; confirmed in the plugins reference on 2026-12-01).

**Step 5 — make it installable.** Create a one-entry marketplace next to it and install from Claude Code. Not run — check before use.

```json
{
  "name": "local-plugins",
  "owner": { "name": "YOUR_NAME" },
  "plugins": [ { "name": "dev-workflow", "source": "./dev-workflow-plugin", "description": "My dev workflow" } ]
}
```

Save it as `%USERPROFILE%\dev\.claude-plugin\marketplace.json`, then in Claude Code run `/plugin marketplace add C:\Users\<you>\dev` and `/plugin install dev-workflow@local-plugins` (command forms **unverified** for the current release; `/plugin` with no arguments opens the menu).

**Step 6 — test it.** In one of your repos, ask "review the AI feature before I ship". Expected: the skill loads (its name shows in the transcript), `scan.ps1` runs first, and you get the pass/fail table. If it doesn't trigger, the description is missing the words you typed — add them. After editing `hooks.json`, run `/reload-plugins`.

**Step 7 — keep it honest.** Version-bump `plugin.json` when you change behaviour, keep the repo in git, and add one line to each project's `CLAUDE.md`: "Before releasing an AI feature, run the ai-feature-review skill."

## Confirmed from the docs on 2026-12-01

Fetched from the official plugin manifest and hooks references; these settle several items this note previously marked unverified.

| Fact | Detail |
|---|---|
| Plugin manifest | `.claude-plugin/plugin.json` is **optional**; `name` (kebab-case) is the only required field. Without a manifest, Claude Code loads the standard layout and takes the name from the marketplace entry or folder |
| Reserved names | Names starting `claude-`, `anthropic-`, `anthropics-` or `cc-plugin-` are an **error** in `claude plugin validate`; `claude`, `anthropic` as a whole word elsewhere is a warning. Don't call your plugin `claude-tools` |
| Validate | `claude plugin validate ./my-plugin` (add `--strict` in CI to fail on warnings). Also `claude plugin init`, `claude plugin tag`, `claude plugin eval` |
| Path variables | `${CLAUDE_PLUGIN_ROOT}` (installed version; changes on update, don't write state there), `${CLAUDE_PLUGIN_DATA}` (`~/.claude/plugins/data/<id>/`, survives updates: caches, `node_modules`), `${CLAUDE_PROJECT_DIR}` (project root) |
| Where they resolve | Hook `command`/`args`, MCP stdio `command`/`args`/`env`, LSP config, and skill/command/agent Markdown bodies. **Not** in the environment of commands Claude runs through the Bash tool |
| Standard layout | `skills/<name>/SKILL.md`, `commands/` (docs: prefer `skills/` for new plugins), `agents/`, `hooks/hooks.json` (wrapped in a top-level `"hooks"` key), `.mcp.json`, `.lsp.json`, `output-styles/`, `workflows/`, `themes/`, `monitors/monitors.json`, `bin/` (on the Bash tool's `PATH` while enabled) |
| Plugin `CLAUDE.md` | A `CLAUDE.md` at the plugin root is **not** loaded; put always-needed instructions in a skill |
| Secrets in plugins | `userConfig` with `"sensitive": true` masks input and stores it in the OS credential store; hooks read it as `CLAUDE_PLUGIN_OPTION_<KEY>`; shell-form hooks can't use `${user_config.*}` |
| Paths in the manifest | Must start with `./` and stay inside the plugin root; `..` fails validation |
| Hook events | Includes `SessionStart`, `UserPromptSubmit`, `PreToolUse`, `PermissionRequest`, `PostToolUse`, `PostToolUseFailure`, `PostToolBatch`, `Stop`, `SubagentStart`/`SubagentStop`, `PreCompact`/`PostCompact`, `FileChanged`, `SessionEnd` and more |
| Hook stdin | Common: `session_id`, `transcript_path`, `cwd`, `permission_mode`, `hook_event_name`; tool events add `tool_name`, `tool_input` (e.g. `tool_input.command`, `tool_input.file_path`), `tool_use_id` |
| Exit codes | `0` success (stdout parsed as JSON if it is one object); `2` blocks on blocking events, stderr is the reason; anything else is a non-blocking error unless the hook sets `"onFailure": "block"` |
| Structured deny | Exit 0 with `{"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny", "permissionDecisionReason": "..."}}`. `continue: false` alone does **not** block a PreToolUse call |
| Exec vs shell form | With `args`, the command is spawned with no shell (safest for paths with spaces). Without `args`, it runs through a shell; `"shell": "powershell"` picks PowerShell (the default on Windows when Git Bash is absent) |
| Other hook types | `prompt` (single-turn model decision), `http` (POST the event JSON to a URL), `mcp_tool` (call an MCP tool), `agent` (experimental subagent check) |

### Hooks in exec form (Windows-safe)

Not run — check before use. Exec form avoids quoting bugs when paths contain spaces (`C:\Users\First Last\...`).

```json
{
  "hooks": {
    "PostToolUse": [
      { "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "pwsh",
                    "args": ["-NoProfile", "-File", "${CLAUDE_PROJECT_DIR}/.claude/hooks/format.ps1"] }] }
    ],
    "PreToolUse": [
      { "matcher": "Bash",
        "hooks": [{ "type": "command", "command": "pwsh",
                    "args": ["-NoProfile", "-File", "${CLAUDE_PROJECT_DIR}/.claude/hooks/guard.ps1"] }] }
    ]
  }
}
```

Whether `${CLAUDE_PROJECT_DIR}` resolves inline in project-level `settings.json` hooks (outside a plugin) is **unverified**; the documented guarantee covers plugin hooks. In project settings, a relative path from the repo root also works because hooks run in the session's working directory.

### A structured-deny guard in Python (cross-platform)

Not run — check before use. Same job as `block-dangerous.ps1`, but returns the documented JSON decision, so Claude sees a clear reason and the rule works on macOS and Linux too.

```python
#!/usr/bin/env python3
# .claude/hooks/guard.py  -- PreToolUse guard for Bash
import json, re, sys

event = json.load(sys.stdin)
cmd = (event.get("tool_input") or {}).get("command", "")

RULES = [
    (r"git\s+push\b.*--force(?!-with-lease)", "Force-push is blocked; use --force-with-lease after review."),
    (r"\brm\s+-rf\s+(/|~|\$HOME)\b", "Recursive delete of a home or root path is blocked."),
    (r"(curl|wget|iwr|Invoke-WebRequest)\b.*\|\s*(sh|bash|iex|pwsh)", "Piping a download into a shell is blocked."),
    (r"\b(ANTHROPIC_API_KEY|sk-ant-)\b", "Commands that print or move API keys are blocked."),
]
for pattern, reason in RULES:
    if re.search(pattern, cmd, re.IGNORECASE):
        print(json.dumps({"hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": reason}}))
        sys.exit(0)
sys.exit(0)
```

Register it with `"command": "python3", "args": [".claude/hooks/guard.py"]` (use `py` or `python` on Windows).

## What great looks like

A Claude Code setup for a repo is done when an AI (or a new teammate) can check each line:

- [ ] `CLAUDE.md` under ~150 lines: build, test, format and run commands that actually work from a clean clone; 5–15 invariants ("no keys in the client", "all DataStore writes go through `DataService`").
- [ ] Every command in `CLAUDE.md` was run once after writing it (stale commands are worse than none).
- [ ] At least one skill per procedure repeated more than twice a month, each with a `description` that contains the phrases people really type and a deterministic script for anything regex- or count-based.
- [ ] Reviewer subagents are read-only (`tools: Read, Grep, Glob`); agents that edit are named as such.
- [ ] A `PreToolUse` guard for destructive shell commands and a format/lint `PostToolUse` hook; both quiet on success.
- [ ] Permissions allow the build/test commands, deny secrets (`.env`, `*.pfx`, `*.pem`, `appsettings.*.json` with keys) and force-push.
- [ ] Personal overrides in `settings.local.json`, which is git-ignored.
- [ ] Plugins pass `claude plugin validate --strict`; version bumped on behaviour changes.
- [ ] Headless/CI runs use a dedicated API key with a workspace spend limit and a read-only permission profile unless the job must write.
- [ ] Third-party skills, hooks and MCP servers were read before install and are pinned to a commit.

## Where each setting belongs

| Setting | User (`~/.claude/`) | Project (committed) | Local (`settings.local.json`, ignored) |
|---|---|---|---|
| Personal style ("reply tersely", editor preferences) | Yes | No | — |
| Build/test commands, architecture invariants | No | `CLAUDE.md` | — |
| Allow `dotnet test`, `npm test`, `rojo build` | Optional | Yes | — |
| Deny `.env`, signing certs, force-push | Yes (safety net) | Yes | — |
| Your own MCP servers (Studio, Figma) | Yes | Only if every contributor has them | Yes |
| Team review skill / hooks | No | Yes (or a team plugin) | — |
| Experiments you're trying out | No | No | Yes |

## Second worked example — a Python Discord bot repo

**Goal:** make Claude Code reliable in a `discord.py` bot repo where mistakes are costly (a bad command can ping thousands of members, and the bot token must never leak).

1. **`CLAUDE.md`** (short):

   Not run — check before use.
   ```markdown
   # Community bot — notes for Claude
   - Run: `uv run python -m bot` (needs DISCORD_TOKEN in .env; never print or log it)
   - Test: `uv run pytest -q`; lint: `uv run ruff check --fix . && uv run ruff format .`
   - Every slash command lives in `bot/cogs/<name>.py`, has a permission check, a per-user cooldown
     and `allowed_mentions=AllowedMentions.none()` unless it is the announcement command.
   - AI replies go through `bot/ai.py` (proxy client with per-guild budget). No direct API calls in cogs.
   - Never run the bot against the production guild from Claude Code; use TEST_GUILD_ID.
   ```

2. **Skill `discord-command`** — scaffolds a cog, a test and the permission/cooldown boilerplate; links to [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bot Security, Permissions and Abuse Prevention]] as references inside the skill folder (copy the relevant rules into `references/` rather than pointing at the vault path, so the skill works on any machine).

3. **Hooks** — `PostToolUse` on `Edit|Write` runs `ruff format` on the edited `.py` file; `PreToolUse` on `Bash` runs `guard.py` above plus a rule that denies `python -m bot` without `--guild $TEST_GUILD_ID`.

4. **Permissions** — allow `Bash(uv run pytest:*)`, `Bash(uv run ruff:*)`; deny `Read(./.env)`, `Read(./**/*.pem)`.

5. **Subagent `ai-cost-reviewer`** (read-only) — checks every new call into `bot/ai.py` for `max_tokens`, effort, cooldown and the per-guild budget, using [[Keys, Cost Control and Abuse Prevention for Paid Apps]] as its checklist.

6. **CI** — a GitHub Actions job runs `claude -p "Run the discord-command checklist on the diff of this PR and output a markdown table" --output-format json` with a CI-only API key and a read-only permission profile; the job posts the table as a PR comment.

7. **Result check** — ask "add a /remindme command"; expect the skill to load, files `bot/cogs/remindme.py` and `tests/test_remindme.py` to appear, ruff to run silently, and `pytest` to pass. If Claude tries to start the bot without the test guild, the hook denies it with the reason.

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| Writes a 600-line `CLAUDE.md` copied from the README | Keep only what can't be inferred; link to docs instead |
| Names a plugin `claude-helpers` | Reserved prefix → validation error; pick a neutral kebab-case name |
| Puts plugin instructions in a plugin-root `CLAUDE.md` | Not loaded; use a skill |
| Writes caches into `${CLAUDE_PLUGIN_ROOT}` | Lost on update; use `${CLAUDE_PLUGIN_DATA}` |
| Expects `$CLAUDE_PLUGIN_ROOT` inside a Bash-tool command | Not exported there; reference it in the skill body so it's substituted inline |
| Uses `continue: false` to block a tool | Doesn't block PreToolUse; use exit 2 or `permissionDecision: "deny"` |
| Shell-form hook with an unquoted path | Breaks on spaces; use exec form with `args` |
| Hook prints progress to stdout on every edit | Noise in context; stay quiet on success |
| Gives the review subagent `Edit`/`Bash` | Read-only tools for reviewers |
| Stores a bot token in `userConfig` without `sensitive: true` | Lands in `settings.json`; mark it sensitive |
| Relies on hooks as the only protection | Keep permissions, git, backups and least-privilege keys |

## Pitfalls

| Mistake | Fix |
|---|---|
| Giant CLAUDE.md nobody updates | Short, specific, reviewed with each convention change |
| Vague skill descriptions | "Use when…" with real trigger phrases |
| Reviewer subagent with write tools | Read-only tools |
| Hooks that print to stdout noisily | Quiet output; stderr for blocks |
| Secrets readable by the agent | `deny` rules + keep secrets out of the repo |
| Installing random MCP servers | Trusted sources only; review tools |
| Putting regex-heavy checks in prose instructions | Ship them as a script in the skill folder |
| Editing plugin hooks and wondering why nothing changed | `/reload-plugins` |
| Installing third-party skills without reading their scripts | Read `SKILL.md` and `scripts/` first |

## Checklist
- [ ] Project CLAUDE.md with build/test/format commands and invariants.
- [ ] 2–3 skills for your most repeated procedures.
- [ ] A read-only review subagent.
- [ ] Format-on-edit and block-dangerous hooks.
- [ ] Permissions allowlist for build/test; deny for secrets.
- [ ] Optional: bundle as a plugin once stable.

## FAQ

**Skill or CLAUDE.md?**
CLAUDE.md for short rules Claude must always know (build commands, "never put keys in the client"). A skill for a multi-step procedure only needed sometimes — it loads only when its description matches, so it doesn't cost context every session.

**Why doesn't my skill trigger?**
The `description` decides. Write it as "Use when I say…" with the exact phrases you type, and keep the name and description specific. You can also invoke it by name.

**Skill or slash command?**
A slash command is a saved prompt you trigger by hand. A skill can trigger itself, carry reference files and scripts, and suit longer procedures. Small, manual, one-paragraph → command; anything with steps or files → skill.

**Should subagents use a cheaper model?**
For read-heavy review and research, yes — set `model:` in the agent file. Keep the main session on the strongest model, and give reviewers read-only tools.

**Can hooks stop Claude from doing something?**
Yes: a `PreToolUse` hook that exits with code 2 blocks the call and shows its stderr to Claude. Treat hooks as guardrails on top of permissions, git and backups, not as a sandbox.

**How do I share my setup across repos?**
Bundle skills, agents, commands, hooks and `.mcp.json` as a plugin and install it from a local or git marketplace. Personal-only skills can also live in `~/.claude/skills/`.

**Is it safe to install skills from the internet?**
Only after reading them: skills can include scripts Claude may run. Prefer official or well-known sources and pin to a commit.

**How do I run Claude Code in CI for your repos?**
`claude -p "..." --output-format json` with an API key that has its own workspace spend limit, never your personal login ([[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]).

**Do I need a `plugin.json` at all?**
No. It is optional; without it Claude Code loads the standard folders and takes the name from the marketplace entry or folder. Add one for metadata, `userConfig`, non-default paths or a pinned `version`.

**How do I check a plugin before sharing it?**
Run `claude plugin validate ./path --strict`. It checks the manifest, paths, reserved names and MCP entries (MCP checks need Claude Code v2.1.281 or later).

**Can a hook ask a model instead of running a script?**
Yes: a `prompt` hook sends a single-turn prompt to a Claude model and expects a JSON decision. Use it for fuzzy checks ("does this commit message describe the change?"); keep deterministic checks in scripts.

**How do plugin secrets work?**
Declare a `userConfig` option with `"sensitive": true`. Claude Code prompts for it, stores it in the OS credential store, and passes it to hooks as `CLAUDE_PLUGIN_OPTION_<KEY>` and to MCP config via `${user_config.KEY}`.

**Is Claude Code the right tool to build AI into my product?**
No. Claude Code (and the Agent SDK) is for development workflows and coding agents. Product features call the Claude API or Managed Agents ([[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]).

## Unverified / changes fast
- Exact file locations, frontmatter fields, hook event payloads, plugin layout and CLI flags change between Claude Code releases; this note was written from general knowledge without a fresh docs check (web search budget ran out on 2026-11-27).
- 2026-11-28: skill path, live reload, `/reload-plugins` and symlink behaviour were confirmed from the official skills page via search; the marketplace manifest fields, `/plugin install name@marketplace` syntax and `${CLAUDE_PLUGIN_ROOT}` remain **unverified**.

- 2026-12-01: plugin manifest fields, path variables, validation, hook events, exit codes, structured deny and exec/shell form were confirmed from the official plugins-reference and hooks pages. Still **unverified**: marketplace manifest fields and `/plugin marketplace add` / `/plugin install name@marketplace` syntax (marketplace reference not fetched), `$ARGUMENTS` in slash-command files, and whether `${CLAUDE_PROJECT_DIR}` substitutes inline in project-level (non-plugin) hook config.
- Version gates (v2.1.281, v2.1.323 etc.) move fast; check `claude --version`.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Claude Code repo and official plugins; Continue and Cline configs to compare.
- [[Official Documentation Directory]] — Claude Code docs, llms.txt and docs-MCP entries for giving agents current docs.
- [[Reference Repos - Roblox and Luau]] — Rojo, StyLua and selene: the tools your Roblox hooks should call.
- [[Talks, Courses and Channels Worth Your Time]] — channels covering AI-assisted dev workflows.
- Claude Code skills docs: https://code.claude.com/docs/en/skills
- Claude Code hooks docs: https://code.claude.com/docs/en/hooks
- Anthropic example skills repo: https://github.com/anthropics/skills

## Sources
- https://code.claude.com/docs/en/overview — Claude Code overview (not re-checked 2026-11)
- https://code.claude.com/docs/en/skills — skills (re-checked via search 2026-11-28: personal path, live reload, `/reload-plugins`, symlinks)
- https://code.claude.com/docs/en/sub-agents — subagents (not re-checked 2026-11)
- https://code.claude.com/docs/en/hooks — hooks (not re-checked 2026-11)
- https://code.claude.com/docs/en/plugins — plugins (not re-checked 2026-11)
- https://code.claude.com/docs/en/agent-sdk/overview — headless / Agent SDK (checked 2026-11)

- https://code.claude.com/docs/en/plugins-reference — manifest fields, reserved names, path variables, standard layout, userConfig, validation (checked 2026-12-01)
- https://code.claude.com/docs/en/hooks — event list, stdin fields, exit codes, structured deny, exec vs shell form, hook types (checked 2026-12-01, first third of the page)

## Related
- [[AI Coding Assistant Workflow]] · [[Working with AI Coding Assistants]] · [[AI Tools for Devs & Artists]]
- [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] · [[MCP for App Developers]] · [[Building an MCP Server for Your App]]
- [[Git and GitHub Workflow for a Solo Dev]] · [[Desktop App Release Checklist]] · [[Note Standard - AI Reference Format]] · [[AI-Powered Apps MOC]]

- [[Discord Bots Build Guide]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Reviewing AI-Generated Code Checklist]]

