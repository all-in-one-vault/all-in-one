---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [ai-coding, code-review, security, checklist, supply-chain]
source: claude-chat
cssclasses: [sec-buildkit]
type: checklist
summary: "A fast, ordered checklist for reviewing code an AI agent wrote: hallucinated APIs and packages (slopsquatting), wrong versions, silent catches, missing cancellation, thread safety, secrets, injection, path traversal, unsafe deserialisation, licence of copied code, tests that test nothing, over-engineering and dead code, with grep commands and quick ways to verify each."
use-when: ["reviewing a diff Claude Code or another agent produced", "an agent added a new package or library", "AI-written tests pass but you don't trust them", "checking AI code before merging into a paid or security-sensitive app", "setting up a reviewer subagent or review skill"]
stack: [csharp, dotnet, typescript, node, luau, roblox, rust, git, powershell]
level: intermediate
---

# Reviewing AI-Generated Code Checklist

> [!summary] TL;DR
> - Review AI code like a PR from a **fast, confident stranger**: it compiles more often than it's right. Read every changed line of logic yourself.
> - **Ten-minute quick pass:** diff stat → new packages → build/tests yourself → test diff → catches/error paths → secrets and input handling → async/threads → copied-looking blocks → anything you can't explain.
> - **Every new package is guilty until checked.** Models invent plausible names, and attackers register them (**slopsquatting**). Check it exists, its age, downloads, repo and maintainer before installing.
> - **Tests that test nothing** are the commonest AI failure. Break the code on purpose and see if a test fails.
> - Get a **fresh-context review** (`/code-review` or a read-only reviewer subagent) as well as your own; the session that wrote it is anchored on its own reasoning.
> - If you can't explain a block, it doesn't merge. Ask for a simpler version.

## Use this note when

- A Claude Code session just finished a task and you're about to commit or merge.
- The diff added a dependency, a new pattern, or code in a security-sensitive area (crypto, secret storage, licensing, remotes, IPC, auth).
- You're building a reviewer subagent or `/review` skill and need its checklist.
- **Read instead:** [[Code Review for a Solo Developer]] for general review habits; [[Security Code Review Checklist - Apps That Hold Secrets]] for crypto and secret-storage code; [[Secure Coding Quick Checks by Stack]] for per-language secure patterns; [[Dependency and Supply-Chain Hygiene]] for lockfiles, audits and update policy; [[Agentic Coding Workflow - Plan, Build, Verify]] for where review sits in the loop.

## The ten-minute quick pass

Do these in order. Stop at the first red flag and send it back.

- [ ] **1. Scope:** `git diff --stat`. Any file the brief didn't name? Any deleted file? Huge line counts for a small feature?
- [ ] **2. Dependencies:** lockfile or project-file changes (`*.csproj`, `package.json`, `pnpm-lock.yaml`, `Cargo.toml`, `wally.toml`)? Each new package checked (section 2)?
- [ ] **3. Run the checks yourself:** build, lint, tests. Don't trust pasted output from the session.
- [ ] **4. Test diff first:** were tests deleted, skipped, loosened, or expected values changed? Do new tests assert behaviour?
- [ ] **5. Error paths:** every `catch`, `.catch`, `pcall`, `Result` branch. Is anything swallowed?
- [ ] **6. Trust boundaries:** where external data enters (HTTP, files, IPC, RemoteEvents, command args, clipboard). Validated? Escaped? Paths contained?
- [ ] **7. Secrets:** no keys, tokens, connection strings, real emails, or logging of sensitive values.
- [ ] **8. Async and threads:** cancellation passed through, no `.Result`/`async void`, UI thread respected, shared state guarded.
- [ ] **9. Provenance:** any long block that looks pasted (different style, odd comments, licence headers)? Ask where it came from.
- [ ] **10. Understanding:** can you explain each function in one sentence? If not, ask for a walkthrough or a simpler rewrite.

Then the fresh-context review, then merge.

## 1. Hallucinated APIs

**What it looks like:** a method, overload, property, config key or CLI flag that doesn't exist, or exists in another version or library. Examples: a `JsonSerializer` option from Newtonsoft used with System.Text.Json; a Godot 3 method in a Godot 4 project; `Players:GetPlayerByUserId` used as if it fetches offline players; a Next.js config key that was renamed; a `dotnet` CLI flag the SDK doesn't have.

**Verify fast:**
- Build with warnings as errors on the changed project (`dotnet build -warnaserror`, `tsc --noEmit`, `cargo clippy -- -D warnings`, `luau-lsp analyze`). Compile errors catch most invented members.
- A code-intelligence (LSP) plugin reports type errors after each edit ([[AI Coding Assistant Workflow]]).
- For config keys and CLI flags, which compilers don't check: run `<tool> --help` or open the official docs page. Ask the agent to cite the docs URL for every config option it added.
- For dynamic languages and Luau (where a typo can be a runtime nil), run the code path, not just the linter.

**Fix:** "Show me the docs page for `<member>` in version `<x>`. If you can't, replace it with an API you can cite."

## 2. Hallucinated packages and slopsquatting

**What it is:** models sometimes recommend packages that don't exist. Because the same fake names come up repeatedly, attackers register them with malicious code. Seth Larson (Python Software Foundation) named this **slopsquatting**. A 2024–2025 study (Spracklen et al., "We Have a Package for You!", USENIX Security 2025) tested 16 code models on about 576,000 samples and reported roughly a fifth of recommended packages didn't exist, with open-source models far worse than commercial ones and many fake names repeating across runs (figures from memory, **unverified** in this pass).

**What it looks like:** a package with a plausible name (`dotnet-clipboard-helper`, `react-secure-storage-pro`, `roblox-profile-utils`), a scoped npm name that doesn't match the official org, a package that's a few weeks old, or a one-letter typo of a popular one.

**Verify fast (before `install`, not after):**

Not run — check before use.
```powershell
# npm / pnpm: does it exist, who publishes it, how old, where's the source?
npm view <package> name version description repository.url maintainers time.created time.modified --json

# Weekly downloads (public npm API)
Invoke-RestMethod "https://api.npmjs.org/downloads/point/last-week/<package>"

# NuGet: exact-name search from the .NET SDK
dotnet package search <PackageId> --exact-match

# Rust
cargo search <crate> --limit 3
cargo info <crate>        # needs a recent cargo; otherwise check crates.io

# Python (if a tool needs it)
pip index versions <package>
```

Red flags (any one means stop and look closer):
- Doesn't exist (good: you caught a hallucination) or was **created recently** with few downloads.
- Repository link missing, or points to a repo that doesn't contain this package.
- Name is a near-miss of a popular package, or uses a lookalike scope.
- Install scripts (`preinstall`/`postinstall` in npm) in a package that shouldn't need them.
- Licence missing or not compatible with selling your app ([[Open Source, Closed Source and Licences]]).

**Policy for agents:** "No new packages without asking" in every instruction file ([[CLAUDE.md and AGENTS.md Templates per Project Type]]), and when asking, the agent must give name, exact version, registry link, weekly downloads, licence and why the standard library isn't enough. More: [[Dependency and Supply-Chain Hygiene]], [[Secure Auto-Update and Supply-Chain Safety]], [[Package Managers and Build Tools]].

## 3. Wrong versions and outdated patterns

Training data lags, so agents write code for the version they saw most.

| Stack | Typical outdated pattern | Current pattern to expect |
|---|---|---|
| .NET 10 | `BinaryFormatter`, `WebClient`, `[DllImport]`, Newtonsoft by default, `Startup.cs` | System.Text.Json, `HttpClient` via `IHttpClientFactory`, `[LibraryImport]`, minimal hosting |
| WinUI 3 | `Windows.UI.Xaml`, `CoreDispatcher` | `Microsoft.UI.Xaml`, `DispatcherQueue` |
| Next.js 16 | Pages Router APIs in `app/`, `getServerSideProps`, old caching assumptions | Server Components, Server Actions, current caching docs |
| React 19 | `forwardRef` everywhere, class components | `ref` as a prop, hooks |
| Tailwind v4 | `tailwind.config.js` theme extension as the only way | CSS-first `@theme` configuration |
| Godot 4 | `KinematicBody2D`, `move_and_slide(velocity)`, `export var`, `onready var` | `CharacterBody2D`, `move_and_slide()`, `@export`, `@onready` |
| Roblox | `wait()`, `spawn()`, `delay()`, `game.Players.LocalPlayer` on the server | `task.wait/spawn/delay`, server code never touches LocalPlayer |
| Chrome extensions | Manifest V2 background pages, `chrome.browserAction`, remote scripts | MV3 service worker, `chrome.action`, bundled code only |
| Expo | `expo-permissions`, `pnpm add` for native libs | Per-module permission APIs, `npx expo install` |

**Verify fast:** check the lockfile diff for unexpected major-version changes; grep for the old names above; put exact versions in CLAUDE.md "Stack" so the agent stops guessing.

### More outdated patterns (added 2026-12-01)

| Stack | Typical outdated pattern | Current pattern to expect |
|---|---|---|
| SvelteKit 3 / Svelte 5 | `$app/stores`, `$lib/...`, `export let`, `$:`, `<slot />`, `on:click`, kit config in `svelte.config.js` | `$app/state`, `#lib/....ts`, `$props()`, `$derived`, `{@render children()}`, `onclick`, `sveltekit({...})` in `vite.config.ts` ([[Template - SvelteKit 3 App]]) |
| discord.py 2.x | `bot.load_extension` without `await`, `tree.sync()` in `on_ready`, Pycord/Nextcord names mixed in | `await` in `setup_hook`, sync via owner command or dev guild, `app_commands` only ([[Template - discord.py Bot]]) |
| discord.js 14 | `MessageEmbed`, `Intents.FLAGS`, `client.on('message')` | `EmbedBuilder`, `GatewayIntentBits`, `interactionCreate` |
| FastAPI / Pydantic v2 | `@app.on_event("startup")`, `class Config`, `.dict()`, `orm_mode` | `lifespan=`, `model_config = ConfigDict(...)`, `model_dump()`, `from_attributes` ([[Template - Python FastAPI Service]]) |
| Unity 6 | `Rigidbody.velocity`, `FindObjectOfType`, legacy `Input.GetKey` | `linearVelocity`, `FindFirstObjectByType`, Input System actions |
| TypeScript tooling | `typescript@latest` next to typescript-eslint | `typescript@^6.0.3` until typescript-eslint supports TS 7 |
| GitHub Actions | `actions/checkout@v3/v4`, `set-output` | Current majors used in this kit (`actions/checkout@v7`), `$GITHUB_OUTPUT` |

## 3b. UI code that "works" but looks cheap

AI-written UI usually passes tests and still fails review because states and details are missing. Check:

| Look for | Problem | Expect instead |
|---|---|---|
| Raw hex colours, pixel values, font sizes inline | Ignores the design system | Tokens / theme resources |
| Only the happy path rendered | Blank screens on empty, error or slow network | Loading skeleton, empty state with an action, error with retry |
| Buttons without pending/disabled state | Double submits | Pending text, disabled while in flight |
| `outline: none` or no focus style | Keyboard users lost | Visible `:focus-visible` ring |
| Clickable `div`s and icon buttons without labels | Not accessible | `<button>`, `aria-label` / AutomationProperties.Name |
| Animations > 300 ms, or on every render | Sluggish, distracting | 100–250 ms on state changes, reduced-motion respected |
| Gradients, glows, heavy shadows added "for polish" | Looks dated | Spacing, type and state fixes first |

Run the platform section of [[Premium UI Polish Pass - Checklist per Platform]] on any diff that adds a screen, and ask for before/after screenshots.

## 4. Silent catch blocks and swallowed errors

**What it looks like:** the agent hits an error during testing and "fixes" it by catching everything.

Not run — check before use.
```powershell
# Scan only the changed files for swallowed errors
$files = git diff --name-only HEAD -- '*.cs' '*.ts' '*.tsx' '*.luau' '*.lua' '*.rs'
Select-String -Path $files -Pattern @(
  'catch\s*(\(\s*(Exception|Exception\s+\w+)?\s*\))?\s*\{\s*\}',   # C#: empty catch
  'catch\s*\(\s*\w*\s*\)\s*\{\s*(//.*)?\}',                         # TS: catch (e) { }
  '\.catch\(\s*\(\)\s*=>\s*(\{\s*\}|null|undefined)\s*\)',          # TS: .catch(() => {})
  'pcall\(',                                                        # Luau: check each result is used
  '\.unwrap_or_default\(\)|let _ = ',                               # Rust: ignored Result
  '#pragma warning disable|@ts-ignore|@ts-expect-error|--!nocheck|eslint-disable'
) | Format-Table Path, LineNumber, Line -AutoSize
```

Questions per hit:
- Is the exception **expected** here? If yes, catch the specific type, log with context, and return a meaningful result.
- If it's a bug, let it surface (crash reporter, error boundary, server log).
- In Luau, is the `pcall` success flag checked and the error logged? DataStore calls need retries with backoff, not silence ([[DataStores, Session Locking and ProfileStore]]).
- Did a suppression comment (`@ts-ignore`, `#pragma warning disable`, `--!nocheck`, `eslint-disable`) appear? Each one needs a reason.

Patterns for doing it right: [[Error Handling Result Types and Resilience]].

## 5. Missing cancellation and async mistakes

| Smell | Where | Why it matters | Fix |
|---|---|---|---|
| No `CancellationToken` parameter on I/O or waits | C# | Can't stop on shutdown; hangs on exit | Accept and pass a token down to every async call |
| `async void` (non-event-handler) | C# | Exceptions crash the process | `async Task`; event handlers wrap in try/catch |
| `.Result` / `.Wait()` / `GetAwaiter().GetResult()` | C# UI or ASP.NET | Deadlocks, thread-pool starvation | `await` all the way |
| Fire-and-forget `_ = DoAsync()` | C#/TS | Lost exceptions | Track the task, log failures, or use a background queue |
| `fetch` with no `AbortController`/timeout | TS | Hung requests, leaked work on unmount | `AbortSignal.timeout(ms)` or a controller tied to the component |
| `setInterval` without clear | TS/React | Leaks, double timers in Strict Mode | Return cleanup from `useEffect` |
| Connections never disconnected; `while true do task.wait()` loops with no exit | Luau | Memory leaks, ghost loops after a player leaves | Store connections, disconnect on cleanup; loop checks a running flag |
| `tokio::spawn` with no handle kept | Rust | Silent task failure | Keep `JoinHandle`, or log inside the task |

**Verify fast:** grep the diff for `async void`, `.Result`, `.Wait(`, `fetch(`, `setInterval(`, `:Connect(`, `spawn(`; for each, find the cancel or cleanup path. Shut the app down mid-operation and see if it exits cleanly.

## 6. Thread safety and races

**What it looks like:** a `Dictionary`/`List` written from a timer or background task and read from the UI; a static cache with no lock; "check then act" across an `await` or a Roblox yield.

Classic AI-written races:
- **C#:** `if (!_cache.ContainsKey(k)) _cache[k] = await LoadAsync(k);` on a shared dictionary. Use `ConcurrentDictionary`, a `SemaphoreSlim`, or keep state on one thread.
- **WPF/WinUI:** updating an `ObservableCollection` or bound property from a background thread. Marshal with `Dispatcher` (WPF) or `DispatcherQueue` (WinUI).
- **ASP.NET Core:** a singleton service holding per-request state; `DbContext` shared across threads.
- **Roblox:** checking a player's balance, yielding (DataStore call, `task.wait`), then spending it. Two rapid remote calls both pass the check. Do the check and the write without yielding in between, or use a per-player lock/queue; with DataStores use `UpdateAsync` and session locking.
- **Double-claim:** reward or purchase handlers that award before recording the claim. Record first (idempotency key, `ProcessReceipt` returning `PurchaseGranted` only after saving).
- **TS/React:** state updated after an awaited call when the component has unmounted or a newer request finished first. Ignore stale responses with a request id or abort.

**Verify fast:** for each piece of shared mutable state the diff touches, name which threads/tasks/players touch it. If you can't, it's probably racy. Spam the action (double-click, macro, two clients in Studio) and watch.

## 7. Security

Scan the diff for each of these. Per-stack safe patterns are in [[Secure Coding Quick Checks by Stack]]; web specifics in [[Web Security - OWASP Top 10 2025, CSP and Headers]]; APIs in [[API Security Hardening Checklist]]; Roblox in [[Client-Server Architecture and Remote Security]].

### Secrets

Not run — check before use.
```powershell
# Look for likely secrets in the staged diff (patterns are examples, not complete)
git diff --cached -U0 | Select-String -Pattern @(
  'sk-ant-[A-Za-z0-9_-]{10,}',                 # Anthropic-style key prefix
  'sk-[A-Za-z0-9]{20,}',                        # generic "sk-" keys
  'AKIA[0-9A-Z]{16}',                           # AWS access key id
  'ghp_[A-Za-z0-9]{30,}|github_pat_',           # GitHub tokens
  'xox[baprs]-[A-Za-z0-9-]{10,}',               # Slack tokens
  '[MN][A-Za-z\d]{23,}\.[\w-]{6}\.[\w-]{27,}',  # Discord bot token shape
  '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----',
  '(?i)(password|passwd|secret|api[_-]?key|connectionstring)\s*[:=]\s*["''][^"'']{6,}'
)
```

Use a real scanner too (gitleaks or GitHub secret scanning); the regexes above are a quick net, not a guarantee. If a real secret reached a commit: **revoke it first**, then clean history.

Also check: secrets in `NEXT_PUBLIC_`/`EXPO_PUBLIC_`/`import.meta.env.PUBLIC_` vars (they ship to users); keys in desktop app config files; tokens in log statements; secrets in test fixtures and screenshots.

### Injection

| Kind | AI smell | Safe pattern |
|---|---|---|
| SQL | String-built SQL, `FromSqlRaw($"...{x}")`, template literals in raw queries | Parameters; EF `FromSqlInterpolated`; query builders |
| Command | `Process.Start("cmd", "/c " + input)`, `exec(\`git ${arg}\`)`, `shell: true` | Argument arrays (`ProcessStartInfo.ArgumentList`, `execFile`/`spawn` without shell) |
| HTML/XSS | `innerHTML`, `dangerouslySetInnerHTML`, `v-html` with user data | `textContent`, framework escaping, sanitiser if HTML is truly needed |
| Code | `eval`, `new Function`, `loadstring` (Roblox), `require` by asset id | Don't. Data, not code |
| Log | User input written raw to logs | Structured logging with parameters; strip newlines |
| Prompt | User or web text pasted into an AI prompt with tool access | Treat as data; see [[Privacy, Safety and Prompt Injection Defences]] |

### Path traversal

AI code often does `Path.Combine(baseDir, userInput)` and calls it safe. It isn't: `Path.Combine` returns the second path if it's rooted, and `..\..\` escapes the folder.

Not run — check before use.
```csharp
// Safe containment check for a user-supplied relative path (C#)
static string ResolveInside(string baseDir, string userPath)
{
    var root = Path.GetFullPath(baseDir).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
    var full = Path.GetFullPath(Path.Combine(root, userPath));
    if (!full.StartsWith(root, StringComparison.OrdinalIgnoreCase))
        throw new UnauthorizedAccessException($"Path escapes {root}");
    return full;
}
```

Same idea in Node (`path.resolve` then check it starts with the root plus separator) and in Tauri commands. Also check zip extraction ("zip slip": entry names with `..`), symlinks, and Windows device names (`CON`, `NUL`).

### Unsafe deserialisation

- **.NET:** `BinaryFormatter` (removed from .NET 9+ runtime, but agents still suggest it), Newtonsoft `TypeNameHandling.All`/`Auto` on untrusted input, `XmlSerializer` with types chosen by input, `DataContractSerializer` with known-types from input.
- **JS/TS:** deep-merge of parsed JSON into objects (prototype pollution via `__proto__`); `node-serialize`; YAML loaders that construct objects.
- **Godot:** `str_to_var`/`bytes_to_var` with objects allowed on save files or network data.
- **Python tools:** `pickle.load`, `yaml.load` without `SafeLoader`.
- Always: validate shape after parsing (Zod, records with required members, Luau type checks), and put a version field in every file format.

### Other security smells

- TLS validation turned off: `ServerCertificateCustomValidationCallback = (_, _, _, _) => true`, `rejectUnauthorized: false`, `NODE_TLS_REJECT_UNAUTHORIZED=0`.
- Home-made crypto, fixed IVs/nonces, `Random` for tokens (use `RandomNumberGenerator` / `crypto.getRandomValues`), MD5/SHA1 for passwords ([[Crypto Libraries - Don't Roll Your Own]]).
- Authorisation missing: "is logged in" checked but not "owns this record"; Server Actions without session checks; Roblox remotes trusting client prices or positions.
- CORS `*` with credentials; new permissions in manifests (extension, Expo, MSIX, Tauri capabilities) not mentioned in the plan.
- Verbose errors returned to users (stack traces, SQL) instead of ProblemDetails/generic messages.

## 8. Licence of copied code

Models can reproduce code close to what they trained on, and agents with web access can paste from repos and answers.

Signs: a block in a different style from the rest; unusual variable names; comments mentioning another project; a licence header; a famous algorithm implementation (a full LRU cache, a JSON parser, a colour-conversion table) appearing in one go.

**Verify fast:**
- Ask: "Did any of this come from a specific library, repo or answer? Name it and its licence."
- Search a distinctive line in quotes on GitHub code search or a search engine.
- GPL/AGPL code in a closed-source paid app is a problem; MIT/BSD/Apache need their notices kept; Stack Overflow snippets are CC BY-SA (attribution, share-alike), so prefer rewriting small snippets in your own style.
- Prefer a well-known library (checked as in section 2) over a pasted copy of it.

Background: [[Open Source, Closed Source and Licences]], [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] (for art and sounds an agent fetched).

## 9. Tests that test nothing

| Smell | Example | Why it's useless |
|---|---|---|
| No real assertion | `Assert.NotNull(result)` after a call that can't return null | Passes whatever the logic does |
| Testing the mock | Arrange a mock to return 5, assert the result is 5 | Tests the mocking library |
| Mirror test | Expected value computed with the same formula as the code | Same bug in both |
| Swallowed failure | `try { … } catch { }` inside the test | Can't fail |
| Snapshot of anything | New snapshot accepted without reading it | Freezes current (maybe wrong) output |
| Changed expectations | Expected 80 → 79 "to match actual" | Hides the bug the test found |
| Skipped/quarantined | `[Fact(Skip = …)]`, `it.skip`, `xit`, `--filter` excluding the failing one | Silent loss of coverage |
| Only the happy path | No error, boundary or concurrency cases | Misses the bugs that matter |
| Timing-based | `Task.Delay(500)` then assert | Flaky, hides races |

**Verify fast:**
1. Read the **test diff before the code diff**.
2. **Break the code on purpose** (invert a condition, return early) and run the tests. If nothing fails, the tests are decoration. Restore with `git restore`.
3. Check every acceptance criterion maps to a test that names it ([[AI Task Brief and Acceptance Criteria Templates]]).
4. For larger suites, run a mutation tool now and then (Stryker.NET, StrykerJS; see [[Mutation Testing and Code Coverage]]).
5. Coverage tells you what ran, not what was checked. Use it to find untested branches, not as proof.

## 10. Over-engineering

AI defaults to "enterprise" structure. Every extra layer is code you maintain.

| Smell | Ask |
|---|---|
| Interface with one implementation (and no test double need) | "Delete the interface; use the class." |
| Factory/builder/strategy for one case | "Inline it." |
| Generic repository over EF Core | "Use the DbContext directly in the handler." |
| New config options nobody asked for | "Remove options not in the brief; hard-code defaults." |
| Plugin system, event bus, or DI container in a 500-line tool | "Simplest version that meets the ACs." |
| Custom base classes for view models/components | "Use the toolkit's base type." |
| Wrapper around a library "in case we switch" | "No wrapper until there's a second implementation." |
| Lines added far beyond what the feature needs | "Same tests, half the code." |

Rule of thumb: an abstraction earns its place when it's used in **three** places or isolates a real seam you test against (OS calls, network, clock). Background: [[Architecture Anti-Patterns Checklist]], [[Composition Roots and Dependency Injection Design]].

## 11. Dead code and leftovers

- Unused functions, parameters, `using`/`import` lines, private fields.
- Commented-out old code ("kept for reference").
- Debug output: `Console.WriteLine`, `console.log`, `print`, `dbg!`, temporary files, test endpoints, Studio-only dev commands without an `IsStudio()` gate.
- `TODO` / `FIXME` the agent added and never did.
- Files created during exploration (`test.ps1`, `scratch.ts`, `notes.md`) left in the repo.
- Feature flags or settings with no reader.

**Verify fast:** analyzers (C# IDE0051/IDE0052/IDE0060 as warnings), `tsc --noUnusedLocals --noUnusedParameters`, knip for unused exports and dependencies in TS projects, selene's unused-variable lint for Luau, `cargo clippy`. `git status` for untracked files before committing.

## 12. Other things that slip through

- **Weakened guard rails:** lint rules disabled in config, `--no-verify` on commits, CI steps removed, test timeouts raised a lot, `strict` turned off in `tsconfig.json`, `--!strict` removed.
- **Behaviour changes in "refactors":** changed log messages, settings keys, file formats, default values, public API names.
- **PII and telemetry:** new logging of window titles, file paths, emails, IPs, clipboard; analytics calls not in the privacy policy ([[GDPR and Data Protection for Small Apps]]).
- **Performance:** N+1 queries, work inside render loops or `Heartbeat`, unbounded caches, polling where an event exists, large allocations per frame ([[Performance and Startup Time for Desktop Apps]], [[Web Performance and Core Web Vitals]]).
- **Accessibility regressions:** removed labels, focus outlines turned off, colour-only state ([[Accessibility Checklist]]).
- **Anti-cheat risk** in gaming tools: injection, memory reads, low-level keyboard hooks, overlays drawn into the game ([[Anti-Cheat Compatibility Checklist]]).
- **Prompt injection in the repo:** instructions hidden in fetched docs, issues, fixtures or dependency READMEs that the agent followed. If the agent did something you didn't ask for, look for where the "instruction" came from.

## Fresh-context review

A second opinion that never saw the conversation catches what the writer missed.

```markdown
---
name: ai-code-reviewer
description: Reviews the current git diff for AI-typical defects (invented APIs, new packages, swallowed errors, missing cancellation, races, secrets, injection, path traversal, unsafe deserialisation, weak tests, over-engineering, dead code). Use after an agent finishes a task and before commit.
tools: Read, Grep, Glob, Bash
model: sonnet
---
You review code you did not write. Never edit files. Run only read-only commands
(git diff, git log, build and test commands from CLAUDE.md).

1. Run `git diff --stat` and `git diff`. Note files changed outside the task's stated folders.
2. For each new package: name, version, and whether it exists; flag anything you can't confirm.
3. Walk this checklist per changed file: invented APIs, outdated version patterns, swallowed errors,
   missing cancellation/async misuse, shared state across threads/yields, secrets, injection,
   path handling, deserialisation, authorisation, licence-looking pasted blocks, tests that would
   pass if the feature were deleted, abstractions used once, dead code and debug leftovers.
4. Report findings ranked High / Medium / Low: file:line, what's wrong, why it matters, one-line fix.
5. End with "Not checked:" listing what you couldn't verify. If nothing is wrong, say so in one line.
```

Subagent frontmatter fields (`name`, `description`, `tools`, `model`) confirmed in the sub-agents docs on 2026-11-28. Built-in `/code-review` does a diff review in a fresh context too ([[AI Coding Assistant Workflow]]).

## Severity guide

| Severity | Examples | Action |
|---|---|---|
| **Block** | Secret committed, injection, path traversal, auth bypass, unknown/new package unchecked, tests deleted, crypto changed, anti-cheat-unsafe technique | Don't merge. Revert or fix now; revoke leaked secrets |
| **High** | Swallowed errors on important paths, race on money/data, missing cancellation on shutdown path, invented API in an untested branch | Fix before merge |
| **Medium** | Over-engineering, weak tests, outdated pattern that works, missing error-case test | Fix in this PR if cheap, else a task |
| **Low** | Naming, dead imports, minor duplication | Batch into a cleanup pass |

## Worked example

**Situation:** an agent added "avatar upload" to an example SaaS app's Node/TypeScript API. The diff is 240 lines, tests pass. Review it with the ten-minute pass, tests first.

1. **Test diff first.** `avatar.test.ts` mocks the storage module and asserts the mock was called — it never checks the stored file name, size limit or content type. Severity **Medium**: ask for tests of the ACs (rejects 6 MB, rejects `.svg`, stores under the user's own folder).
2. **New packages.** `package.json` adds `image-validator-pro`. `npm view image-validator-pro` → 404: a hallucinated name. Severity **Block** (someone could register it). Replace with a real, checked package (`sharp` to decode and re-encode the image) or no package.
3. **Path handling.** The handler builds the path from the client's file name:
   Not run — check before use.
   ```ts
   // AI version: path traversal — "../../config/.env.png" escapes the uploads folder
   const dest = path.join(UPLOAD_DIR, req.user.id, file.originalname);
   ```
   Fixed: never use the client's name; generate one and check the extension from the decoded image, not the name.
   ```ts
   const meta = await sharp(file.buffer).metadata();                 // throws on non-images
   if (!meta.format || !["png", "jpeg", "webp"].includes(meta.format)) return reply(415);
   const name = `${crypto.randomUUID()}.${meta.format === "jpeg" ? "jpg" : meta.format}`;
   const dest = path.join(UPLOAD_DIR, req.user.id, name);            // user id comes from the session, not the body
   ```
   Severity **Block**.
4. **Errors.** `catch (e) { console.log(e); return reply(200, { ok: true }) }` reports success on failure. Severity **High**: return 500 with a correlation ID and log properly.
5. **Size limit.** The 5 MB limit is checked *after* reading the whole body into memory. Severity **High**: set the limit in the body parser / upload middleware so oversized requests stop early.
6. **Over-engineering.** A generic `StorageProviderFactory` with three providers nobody asked for. Severity **Medium**: delete, keep the one used.
7. **Verdict:** two Blocks → don't merge. Send the findings back as one list, ask for a smaller follow-up diff, and run a fresh-context review on the new diff ([[#Fresh-context review]]).

## Second worked example: Roblox trading remote

**Situation:** an agent added player-to-player trading to a Roblox game ([[Template - Roblox Rojo Project]]). 310 lines, `selene` clean, works in a two-player Studio test.

1. **Diff stat:** server `TradeService`, client `TradeController`, a new `Remotes` entry, UI. No new packages (Wally lock unchanged).
2. **Remote validation (Block):** `OfferItems(itemIds)` trusted the client's list. The server must check every item is owned by the sender, not equipped, not already in another trade, and the list length ≤ 12. Missing ownership check = item duplication exploit.
3. **Atomicity (Block):** the swap did `remove from A; add to B; remove from B; add to A` across two `UpdateAsync` calls on two profiles. A server crash between them loses or duplicates items. Expect: both profiles session-locked and loaded; swap in memory in one step; mark the trade id in both profiles; save both; a trade id prevents replays ([[Cookbook - Luau and Roblox Recipes]]).
4. **Rate limit (High):** `RequestTrade` had no cooldown; spam could flood other players with prompts. Expect per-player limits.
5. **Silent catch (High):** `pcall` around the save with no handling of the failure branch. Expect: on failure, roll back the in-memory swap and tell both players.
6. **Tests (Medium):** none for the trade logic. Ask for a pure `validateTrade(state, offerA, offerB)` module with unit tests (owned, equipped, duplicate ids, max items).
7. **UI (Low):** confirm button had no countdown; scammers swap items at the last second. Expect a 3-second "items changed, confirm again" reset.
8. **Verdict:** blocked on 2 and 3; re-review after fixes with a fresh-context reviewer.

## What great looks like
- [ ] The quick pass is done on every AI diff, with the build and tests run by you (or CI), not taken from the agent's summary.
- [ ] Every new package name and every unfamiliar API was looked up in the official registry or docs.
- [ ] At least one mutation check per new test file (break the code; a test fails).
- [ ] Error paths, cancellation and concurrency were read line by line.
- [ ] Security-sensitive diffs got a fresh-context review in addition to yours.
- [ ] UI diffs come with screenshots at the platform's sizes and pass the polish checklist's platform section.
- [ ] Findings are labelled with the severity guide; Blocks are fixed before merge, not "followed up".
- [ ] Recurring findings become rules in `CLAUDE.md` the same day.

## Common AI mistakes

These are the mistakes AI reviewers (not authors) make when asked to review code:

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Reviewing the summary instead of the diff | Misses what actually changed | Review the diff; run the commands |
| Same session reviews its own code | Anchored on its own reasoning | Fresh session or read-only reviewer subagent |
| Flooding the review with style nits | Real issues buried | Severity guide; style only if no formatter covers it |
| "Looks good" on tests without checking assertions | Tests that test nothing pass review | Mutation check |
| Accepting "fixed" without re-running | Regressions | Re-run build and tests after every fix round |
| Suggesting a new dependency to fix a finding | More risk | Prefer platform APIs or small local code |
| Ignoring files the agent touched outside the task | Unrelated changes slip in | `git diff --stat` against the brief's file list |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Trusting "all tests pass" from the session | Run them yourself or via the `Stop` hook |
| Reviewing the code diff before the test diff | Tests first; weakened tests hide everything else |
| Installing a package to "see if it works" | Check existence and reputation **before** install; install scripts run on install |
| Asking the writer session to review itself | Fresh context: `/code-review` or a reviewer subagent |
| Regex secret scan as the only check | Add gitleaks or platform secret scanning |
| Accepting snapshot updates in bulk | Read each changed snapshot |
| Letting "small refactor while I was there" through | Separate task, separate commit |
| Skimming long diffs | Reject diffs you can't review in ~15 minutes; ask for smaller slices |
| Fixing review findings in a new long session | Small fixes in the same session; big ones: rewind and re-brief |
| Trusting the client's file name, type or user ID | Generate names server-side, sniff content, take identity from the session |

## FAQ

**How long should a review take?** The quick pass is about ten minutes for a ~200-line diff. If a diff needs much longer, it's too big — ask for slices.

**What's the single most important check?** New dependencies and invented APIs: look up every new package name and every unfamiliar method before running anything. Then secrets and injection.

**Can another AI review the code?** Yes, and it helps — use a fresh session or reviewer subagent with no memory of writing it. It still doesn't replace you reading the tests and the security-sensitive lines.

**How do I spot a test that tests nothing?** Break the code on purpose (return a wrong value, delete a line) and run the test; if it still passes, it's not testing that behaviour. Mutation testing tools automate this ([[Mutation Testing and Code Coverage]]).

**Is AI-generated code safe to use commercially?** Usually yes for code generated for your project, but watch for long verbatim copies of licensed code (check distinctive snippets) and follow your AI provider's terms. See [[Open Source, Closed Source and Licences]].

**What if the AI used an older framework pattern that still works?** Medium severity: fix it if it's cheap or will spread (copied into other files); otherwise note it. Outdated *security* patterns are High or Block.

**Should Roblox code get the same review?** Yes, plus: every remote argument validated on the server, no trust in client values, no `loadstring`, DataStore calls wrapped in `pcall`. See [[Cookbook - Luau and Roblox Recipes]].

**When is "Block" justified for style issues?** Never. Block is for security, data loss, unchecked packages, deleted tests and changes to crypto or anti-cheat-sensitive code.
**What should I check in AI-written UI code?** Section 3b: tokens, all states, focus, labels, motion; then the platform section of [[Premium UI Polish Pass - Checklist per Platform]].

**Which outdated patterns show up most in 2026?** SvelteKit 2/Svelte 4 code in SvelteKit 3 projects, Pydantic v1 idioms in FastAPI, discord.js 13 code, Godot 3 syntax and pre-Unity 6 API names (tables in section 3).

## Unverified / changes fast

- Slopsquatting study figures (16 models, ~576,000 samples, roughly 20% non-existent packages) are from memory of Spracklen et al. (arXiv 2406.10279, USENIX Security 2025), **unverified** in this pass.
- `dotnet package search --exact-match` and `cargo info` availability depend on SDK/toolchain version (**unverified** for your install).
- The secret regexes are illustrative and will miss many token formats; the Discord token shape especially is approximate.
- `BinaryFormatter` removal timing (.NET 9) is from general knowledge (**unverified** here).
- Outdated-pattern table reflects versions in [[AI Reference Guide]] defaults (2026-11); frameworks move fast.
- The added outdated-pattern rows reflect the template versions checked on 2026-12-01 (SvelteKit 3.4, discord.py 2.7.1, FastAPI 0.165); re-check when those majors move.

## Real-world references

- [[Postmortems - Supply Chain and Update Failures]] — real package-takeover and typosquatting incidents.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — what review missed in real breaches.
- [[Reference Repos - Security and Password Apps]] — well-reviewed security-sensitive code to compare against.
- OWASP Code Review Guide — https://owasp.org/www-project-code-review-guide/
- OWASP Cheat Sheet Series (file upload, injection, deserialisation) — https://cheatsheetseries.owasp.org/
- gitleaks (secret scanning) — https://github.com/gitleaks/gitleaks
- Socket.dev package risk checks — https://socket.dev/

## Sources

- https://code.claude.com/docs/en/sub-agents — reviewer subagent frontmatter, read-only tools (checked 2026-11-28)
- https://arxiv.org/abs/2406.10279 — "We Have a Package for You!" package hallucination study (not re-checked 2026-11-28)
- https://owasp.org/Top10/ — injection, broken access control categories (via [[Web Security - OWASP Top 10 2025, CSP and Headers]])
- https://docs.npmjs.com/cli/commands/npm-view — `npm view` fields (not re-checked 2026-11-28)
- https://learn.microsoft.com/dotnet/core/tools/dotnet-package-search — NuGet search from the CLI (not re-checked 2026-11-28)
- Build checks on 2026-12-01 for [[Template - SvelteKit 3 App]], [[Template - discord.py Bot]] and [[Template - Python FastAPI Service]] (the outdated-pattern rows come from errors seen there, such as hook types moving to `@sveltejs/kit/hooks`).

## Related

- [[Agentic Coding Workflow - Plan, Build, Verify]] · [[AI Task Brief and Acceptance Criteria Templates]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]] · [[Definition of Done Checklists per App Type]] · [[Giving AI the Right Context]]
- [[Secure Coding Quick Checks by Stack]] · [[Dependency and Supply-Chain Hygiene]] · [[Coding Conventions - CSharp, TypeScript and Luau]]
- [[Code Review for a Solo Developer]] · [[Security Code Review Checklist - Apps That Hold Secrets]] · [[AI Coding Assistant Workflow]] · [[Working with AI Coding Assistants]]
- [[Mutation Testing and Code Coverage]] · [[Error Handling Result Types and Resilience]] · [[Open Source, Closed Source and Licences]]
