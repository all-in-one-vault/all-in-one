---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [software, process, ai-coding]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "The process side of building apps and games with an AI coding agent (Claude Code, Copilot, Cursor) as a one-person team: the explore-plan-code-verify loop, an evidence ladder for 'done', task and PR sizing, memory files, session hygiene and recovery, debugging with an agent, a lifecycle prompt pack, an AI-code review checklist, and worked examples for a Discord bot and a Roblox game."
use-when: ["starting to use Claude Code or another agent on a real project", "deciding how big a task to hand an AI", "reviewing a diff an AI wrote", "setting up CLAUDE.md or AGENTS.md", "AI output keeps drifting off-spec or over-engineering"]
stack: [claude-code, ai-agents]
level: intermediate
---

# Working with AI Coding Assistants

> [!summary] TL;DR
> - Loop: **spec → explore → plan → you approve → code → verify → review → commit**. Separate planning from doing.
> - **Give the agent a way to check its own work** (tests, build, lint, screenshots) and demand evidence, not "it works".
> - **Small tasks, small PRs, fresh sessions.** One task = one branch = one diff you can review in ~15 minutes.
> - Keep a short **project memory file** (`CLAUDE.md`; Claude Code also reads `AGENTS.md` when no `CLAUDE.md` exists, from v2.1.277 per its docs). Update it whenever you correct the agent twice.
> - Review AI code like a confident junior's PR: scope creep, secrets, invented APIs, untested behaviour, licences.

## Use this note when
- You're about to hand real project work to an AI coding agent.
- Output is fast but wrong, bloated, or hard to understand.
- You want a routine that keeps you in control of the codebase.

Read something else if: you want spec and brief formats for agents → [[Writing Specs for AI Coding Agents]]; you want day-to-day Claude Code habits and modes → [[AI Coding Assistant Workflow]]; you want tool lists and AI-feature architecture → [[Building with AI]] and [[AI Tools for Devs & Artists]]; you're building AI features *into* an app → [[AI-Powered Apps MOC]].

## The loop

Anthropic's Claude Code best-practices guide describes four phases — **explore, plan, code, commit** — and stresses two ideas that apply to any assistant:
- **Separate planning from doing.** Jumping straight to code can solve the wrong problem; use a plan mode or ask for a plan first. (In Claude Code, Shift+Tab cycles into plan mode, or start with `claude --permission-mode plan`.) The guide also notes planning adds overhead, so tiny, clear changes can go straight to code.
- **Give the assistant a way to verify its work**, and ask for evidence (test output, commands run, screenshots) rather than "it works".

It also warns that the context window fills up fast and quality drops as it fills — so keep sessions focused and short.

```
 Spec ──► Explore ──► Plan ──► (you approve) ──► Code ──► Verify ──► Review ──► Commit
  ▲                                                                   │
  └──────────────── update spec / CLAUDE.md with what you learned ───┘
```

### What each step looks like

| Step | You do | Agent does | Output |
|---|---|---|---|
| Spec | Write/update the slice spec | — | Acceptance criteria |
| Explore | Point at files/areas | Reads code, summarises | Short summary, open questions |
| Plan | Review, cut, approve | Proposes steps, files, tests | Numbered plan |
| Code | Watch, interrupt if it drifts | Edits, runs tests | Diff |
| Verify | Run it yourself | Shows command output | Evidence |
| Review | Checklist below | Optional second-session review | Approved diff |
| Commit | Write/approve message | Commits | One clean commit/PR |

## 1. Spec first

Never start with "build me an app". Start with the [[One-Page Spec Template]] and one slice from [[MVP Scoping and Estimation]]. The full brief formats (task brief, acceptance tests, "definition of done" block) are in [[Writing Specs for AI Coding Agents]].

**Task brief template (short form):**

```markdown
## Task: <slice name>
Context: <link/paste the relevant spec section>
Goal: <one outcome>
Acceptance criteria:
- [ ] Given…, when…, then…
Constraints:
- Use existing <module/pattern>; don't add new dependencies without asking
- No changes outside <folders>
- Keep it simple: no new abstractions unless repeated 3+ times
Verification: run `<test command>` and `<lint command>`; show output
First: explore the relevant files and propose a plan. Don't edit yet.
```

## 2. Keep tasks and PRs small

| Size | Good AI task? | Why |
|---|---|---|
| One function / bug fix | Yes | Easy to verify |
| One vertical slice (UI + logic + storage) | Yes | Ends in a runnable build |
| A refactor with tests already in place | Yes | Tests catch regressions |
| A new screen with a mock to match | Yes, with screenshots to compare | Visual check possible |
| "Add accounts, sync and payments" | No | Too many decisions; unreviewable diff |
| Security-critical crypto code | Only with heavy review | Subtle bugs look correct ([[Crypto Libraries - Don't Roll Your Own]]) |

Rules of thumb (practice, not sourced figures):
- One task = one branch = one PR you can review in ~15 minutes.
- If the diff touches more than a handful of files you didn't expect, stop and ask why.
- Commit after each green step, so you can roll back a bad turn cheaply.
- Start a fresh session per task; carry knowledge via a project memory file (`CLAUDE.md` / `AGENTS.md`) rather than one endless chat.

## 3. Project memory file

Keep a short file in the repo root that every session reads. Anthropic's docs say `CLAUDE.md` is read at the start of every conversation, recommend `/init` to generate a starter, and advise keeping it short and pruning it like code. Emphasis ("IMPORTANT", "YOU MUST") can improve adherence for key rules.

```markdown
# Project notes for AI assistants
## Stack: <language, framework, versions>
## Commands: build `…` · test `…` · lint `…` · run `…`
## Conventions: <naming, folder layout, error handling>
## Don'ts: no secrets in code · no new deps without asking · don't touch /legacy
## Current focus: <link to spec / current slice>
```

Update it whenever you correct the assistant twice for the same thing.

**CLAUDE.md vs AGENTS.md.** `AGENTS.md` is a cross-tool format that started at OpenAI and was donated to the Linux Foundation's Agentic AI Foundation in 2025-12 (per press reports). Claude Code's memory docs (checked 2026-12-01) confirm the fallback: with no `CLAUDE.md` or `CLAUDE.local.md` in the working directory or above, it reads `AGENTS.md` (v2.1.277 or later); if both exist, only `CLAUDE.md` loads unless it imports `@AGENTS.md`. The docs suggest keeping each CLAUDE.md under 200 lines. Practical rule: if you use several agents, keep the shared content in `AGENTS.md` and make `CLAUDE.md` either the same file or a short file that points to it.

**Advice vs enforcement.** A memory file is advice; the agent can still ignore it. Anything that must happen every time (format on save, block edits to `/secrets`, run tests before commit) belongs in a **hook** or CI check, not in prose. See [[AI Coding Assistant Workflow]].

## 4. Session hygiene

- **New task → new session.** Use `/clear` (or a new chat) between unrelated tasks.
- **Ask for a handoff** at the end of a long session: "Write a 10-line summary of what changed, what's left and any gotchas to `NEXT.md`."
- **Use subagents for side questions** ("check how the settings file is loaded") so the main context stays clean — Anthropic's guidance suggests this early in a task.
- **Interrupt early.** If the plan or first edits go the wrong way, stop it; don't wait for 40 files.
- **Rewind instead of arguing.** Restore the last good commit and re-brief with what you learned.

## 5. Reviewing AI-written code

Treat every diff like a pull request from a fast, confident junior who has never seen your project.

**Review checklist:**
- [ ] **Does it meet the acceptance criteria?** Run it yourself; don't trust "tests pass" without seeing output.
- [ ] **Did tests actually run, and do they test behaviour** (not just that a function exists)? Did it weaken or delete a test to make it pass?
- [ ] **Scope creep:** unrequested refactors, renamed files, new dependencies, extra abstractions?
- [ ] **Secrets and security:** API keys, tokens, unsafe file paths, unchecked user input, disabled checks ([[App Security Basics]]).
- [ ] **Error handling:** what happens with empty input, no network, a missing file?
- [ ] **Invented APIs:** functions or options that don't exist in your library version (check the docs).
- [ ] **Readability:** could you maintain this without the AI? If not, ask for a simpler version.
- [ ] **Licences:** large pasted-looking blocks — ask where they came from ([[Open Source, Closed Source and Licences]]).
- [ ] **Changelog line** added under Unreleased ([[Versioning, Changelogs and Release Notes]]).

Optional: ask a *second*, fresh session to review the diff against the spec before you merge — it isn't anchored on the first session's reasoning. See [[Code Review for a Solo Developer]].

## 6. Prompts that help

| Goal | Prompt |
|---|---|
| Understand first | "Explore the code that handles X and summarise how it works before proposing changes." |
| Options | "Propose two approaches with trade-offs; recommend the simpler one." |
| Test-first | "Write the failing test first, show it failing, then implement." |
| Assumptions | "List any assumptions you made." |
| Honesty | "What did you *not* verify?" |
| Simplify | "Rewrite this with fewer abstractions. Same behaviour, same tests." |
| Scope guard | "Only change files under `src/Import/`. If you need more, stop and ask." |
| Handoff | "Summarise this session for future me in `NEXT.md`: done, left, gotchas." |
| Review | "Review this diff against the acceptance criteria in SPEC.md. List failures only." |

## 7. When not to use the agent (or use it carefully)

- **Learning a concept for the first time** — write the first version yourself, then ask for review.
- **Code you'll need to debug at 1 a.m.** on launch day — make sure you understand every line.
- **Crypto, auth, licence checks, payment handling** — use vetted libraries and review line by line ([[Licensing and Anti-Piracy]], [[Secure Coding Quick Checks by Stack]]).
- **Anything touching anti-cheat-sensitive areas** in gaming tools ([[Anti-Cheat Compatibility Checklist]]).

## What great looks like (one agent task, done well)

Use this as the bar for every task an agent finishes. An AI agent can check itself against it before reporting back; a person can check the report against it in two minutes.

- [ ] The task brief named AC ids, boundaries and a verify command before any edit.
- [ ] A plan was written and approved (or the change was trivially small and said so).
- [ ] New tests were shown **failing** before the fix and **passing** after, with output pasted.
- [ ] Full test suite, type check and lint ran clean — output pasted, not summarised.
- [ ] The diff touches only files inside the boundaries; any extra file is explained.
- [ ] No new dependency, or the new one was approved and its licence noted.
- [ ] Unhappy paths handled: empty input, failure of every external call the change makes.
- [ ] The agent listed what it did **not** verify (hardware, real devices, production data, visuals).
- [ ] CHANGELOG `Unreleased`, TASKS.md tick and NEXT.md handoff updated in the same commit.
- [ ] A person ran the feature once by hand.

### The evidence ladder

"Done" claims are only as strong as their evidence. Ask for the highest rung the task allows.

| Rung | Evidence | Good enough for |
|---|---|---|
| 0 | "It should work now" | Nothing — ask again |
| 1 | Code compiles / type check passes (output shown) | Renames, typing fixes |
| 2 | Unit tests pass, including new ones seen failing first | Pure logic, parsers, maths |
| 3 | Integration or end-to-end test passes (Playwright, Studio play test, bot in a test server) | Features that cross a boundary |
| 4 | Screenshot or recording of the real app doing the thing, compared with the mock | UI work |
| 5 | Measured number (startup ms, CPU %, memory, frame time) with the tool named | Performance ACs |
| 6 | A person used it on a real device or real account | Anything shipping to users |

## The plan → build → verify loop in practice

```text
1 BRIEF    You: task brief (AC ids, boundaries, verify cmd). Agent: restate the goal in 3 lines + questions.
2 EXPLORE  Agent reads only the named areas; summarises current behaviour; lists risks.
3 PLAN     Agent writes PLAN steps + which test proves each AC. You cut layers, approve.
4 TEST     Agent writes AC tests first; runs them; shows them failing for the right reason.
5 BUILD    Agent implements in small steps; runs the targeted tests after each step.
6 VERIFY   Full suite + type check + lint; manual check steps; evidence pasted.
7 REVIEW   Fresh session reviews the diff against SPEC (see prompt below). You read the diff.
8 SHIP     Commit, CHANGELOG line, NEXT.md. Merge after your review only.
```

Stop rules (write them into CLAUDE.md):
- Two failed attempts at the same error → stop, explain the hypothesis, ask.
- Plan needs a file outside boundaries → stop and ask.
- A test seems wrong → explain why; never edit the expected value silently.

## Lifecycle prompt pack

Copy these in order for a new feature. Replace `<…>`.

| Stage | Prompt |
|---|---|
| Interview | "I want `<feature>`. Interview me one question at a time to fill docs/SPEC.md (problem, users, Won't, ACs in EARS with ids, verify commands). Push back if it's bigger than `<appetite>`." |
| Risk scan | "Read SPEC.md. List the 3 riskiest assumptions and the cheapest spike that would test each. Don't write code." |
| Plan | "Explore `<folders>`. Write PLAN.md: steps, files, data shapes, the test for each AC, risks. Simplest design that meets the ACs. No code." |
| Plan critique | "Critique your own plan: which steps could be removed and still meet every AC? Which AC has the weakest test?" |
| Tests first | "Write the acceptance tests for `<AC ids>` from the AC text only. Run them. Paste the failures." |
| Build | "Implement the smallest change that makes those tests pass. Run the targeted tests after each step." |
| Verify | "Run `<full verify>`. Paste the last 30 lines. Then list everything you did not verify." |
| Self-review | "Review your diff as a strict reviewer: scope creep, error handling, invented APIs, security, tests that assert nothing. Fix or list." |
| Fresh review | (new session) "Here is SPEC.md and `git diff main`. For each AC: met / not met / untested, with file:line. List anything the diff does that no AC asks for." |
| Release notes | "From CHANGELOG Unreleased, write user-facing release notes: plain words, benefits first, max 6 bullets, no internal names." |
| Handoff | "Write NEXT.md: done, left, next step, gotchas, commands to resume. 10 lines max." |

## Debugging with an agent

Agents are good at reading logs and forming hypotheses, and bad at stopping when a guess fails. Structure it:

```text
Bug: <symptom in one line>. Repro: <exact steps or failing test>. Expected: <…>. Actual: <…>.
Rules: do not change code yet. First reproduce it (write a failing test if possible),
then list 3 hypotheses ranked by likelihood with the evidence for each, and the
cheapest check that would rule each in or out. Run the checks. Only then propose a fix.
```

- Give it the **real** error text and stack trace, not a paraphrase.
- For intermittent bugs, ask for added logging first, then a run, then the fix.
- After the fix, the failing test stays in the suite as a regression test.
- Heavier method: [[Debugging Techniques]], [[Bug Triage Repro and Crash Dumps]], and the error catalogues such as [[Errors and Fixes - TypeScript, Node and Web Builds]] and [[Errors and Fixes - Roblox and Luau]].

## Recovering from a bad session

| Symptom | Recovery |
|---|---|
| Diff sprawls over 20+ files | `git stash` or reset to the last green commit; re-brief with tighter boundaries |
| Agent loops on the same failing test | Stop it; ask for its hypothesis in words; fix the brief or do the step yourself |
| Context feels "foggy" (forgets rules, repeats questions) | Ask for a NEXT.md handoff, start a new session, point it at NEXT.md |
| It changed tests to pass | Reject the whole diff; add "never edit expected values" to CLAUDE.md |
| You no longer understand the module | Ask for a walkthrough with a diagram, or a simpler rewrite behind the same tests |

Commit after every green step so any of these costs minutes, not an evening ([[Git and GitHub Workflow for a Solo Dev]]).

## Running more than one agent

Parallel sessions help when tasks are truly independent (a docs page and a parser fix), and hurt when they touch the same files. Rules that work for one person:
- One task per session, one branch (or git worktree) per session, so diffs never mix.
- Never two agents on the same module at once; merge one before starting the next.
- Review throughput is the limit: if diffs queue up unreviewed, run fewer agents, not more.
- Use subagents for read-only research inside one session rather than a second full session.

## Using agents by project type

| Project | What agents do well | Where to slow down | Set-up |
|---|---|---|---|
| **WPF / WinUI tray utility** | MVVM boilerplate, settings, view models, unit tests | P/Invoke signatures, native SDK calls, DPI and multi-monitor edge cases | `CLAUDE.md` with build/test commands; [[Template - WPF Tray Utility]] |
| **Security app** (2FA authenticator, file encryptor) | UI, import parsers with tests, fuzz harnesses | Crypto parameters, key handling, memory/clipboard hygiene — review line by line | Vetted libraries only; [[Secure Coding Quick Checks by Stack]] |
| **Discord bot** | Command handlers, embeds, tests for pure logic | Permission checks, rate limits, token handling | [[Template - Discord Bot]] |
| **Roblox game (Rojo)** | Module scaffolding, UI code, data-model types, tests with a test runner | RemoteEvent validation, DataStore session locking, economy maths | Rojo project so code is in files; [[Template - Roblox Rojo Project]], [[Cookbook - Luau and Roblox Recipes]] |
| **Roblox game (Studio only)** | Studio-connected assistants/MCP tools can read and edit scripts | Changes are harder to diff and revert; save place versions often | Prefer Rojo for anything you'll maintain |
| **Marketing site** | Whole pages, copy drafts, components | Claims in copy (pricing, features) must be true | [[Template - Astro Marketing Site]] |

## Cost and quota control

| Habit | Effect |
|---|---|
| Tight briefs with file paths | Less exploration, fewer tokens |
| New session per task; `/clear` between | Smaller context per call, better quality |
| Subagents for wide searches | Keeps the main context small |
| Stop runaway loops after two failed attempts | Avoids paying for retries that won't work |
| Run tests locally rather than asking the agent to "check everything" | Cheaper and faster |
| Check usage weekly in the review | Catches drift before the bill does |

Pricing and plan limits change often; check your tool's current pricing page (**unverified** figures not given here).

## Worked example

**Task:** card `#41b` "Wallets store balances per currency" for Tally, a hypothetical Discord economy bot (TypeScript, discord.js), one card session (90 min) with Claude Code. Date 2026-12-02.

**1. Brief (pasted from the card):**

```markdown
## Task: Per-currency balances in wallets (#41b)
Context: docs/SPEC.md §5 "Multiple currencies"; current model src/economy/wallet.ts (single `coins` number)
Goal: a wallet can hold a balance per currency ID, with "coins" as the default.
Acceptance criteria:
- [ ] Given a v2 wallets.json with coins=70, when loaded, then the wallet has {"coins": 70}.
- [ ] Given a wallet with {"coins": 60, "gems": 80}, when saved and reloaded, balances round-trip.
- [ ] When migrating v2 → v3, a backup wallets.v2.bak.json is written before overwriting.
Constraints:
- Only change src/economy/ and tests/economy/. No slash commands. No new npm packages.
- Keep plain JSON.parse/JSON.stringify; no schema library unless needed for the map.
Verification: `npm test -- tests/economy` — show output.
First: explore src/economy and propose a plan. Don't edit yet.
```

**2. Plan the agent proposed (trimmed) and what was cut:**

| Agent's step | Decision |
|---|---|
| Add `balances: Record<string, number>` to `Wallet`; keep `coins` as `@deprecated` for reading v2 | Approved |
| Add `schemaVersion` to the file; migrate on load | Approved |
| Introduce a `WalletMigration` interface + migration registry | **Cut** — one migration doesn't need a framework |
| Move wallets to Postgres "for future scalability" | **Cut** — Won't list |
| Write three tests matching the criteria | Approved; asked for a fourth: corrupt file → backup kept, defaults loaded |

**3. Review findings on the diff (checklist):**

- Criteria met; `npm test` output shown: 14 passed, 0 failed (4 new).
- Scope: also reformatted `leaderboard.ts` (whitespace only) → asked it to revert.
- Error handling: migration wrote the backup *after* overwriting in one path → fixed, and a test added that fails if the order is wrong.
- Invented API: none; `fs.promises` usage checked against the Node.js docs.
- Readability: fine; migration is 30 lines in one function.
- Changelog line added under Unreleased.

**4. Commit and handoff:**

```text
feat(economy): store balances per currency (schema v3) with v2 migration and backup

Refs #41b
```

```markdown
# NEXT — 2026-12-02 21:25
Current card: #41c /balance shows every currency
Where I stopped: Wallet model done; commands still read balances["coins"] only
Next step: update the /balance embed to list each currency in the server config
Watch out: currency IDs come from #41a's server config ("gems"), not display names ("Gems 💎")
```

**5. Memory-file update** (second time this correction came up): added to `CLAUDE.md` → "Don't add interfaces or registries for a single implementation. Don't reformat files you didn't need to change."

### Worked example 2 — Roblox game slice with Rojo

**Task:** "Daily reward with streak" for a hypothetical Roblox simulator, code in a Rojo project with Luau strict mode, one 2-hour maker block, 2026-12-06.

**Brief (short form):**

```markdown
## Task: Daily reward + streak (#12)
Context: docs/SPEC.md §Daily; data via existing ProfileStore wrapper src/server/Data/PlayerData.luau
Goal: claim once per UTC day; streak +1 if claimed the previous UTC day, else reset to 1; reward = 100 × min(streak, 7) coins.
Acceptance criteria:
- AC1 When a player claims for the first time today, the server shall add the reward and store lastClaimDay.
- AC2 If the player already claimed today, then the server shall reject and the UI shall show time until reset.
- AC3 If the client fires the claim remote faster than once per 2 s, then the server shall ignore the extra calls.
- AC4 Streak maths is a pure function with unit tests for: first claim, consecutive day, gap of 2 days, same day.
Constraints: only src/server/Daily/, src/client/DailyUI/, src/shared/DailyMath.luau, tests/. No new Wally packages.
Server decides time (os.time()); never trust a client timestamp.
Verify: run the test runner on tests/; Studio play test with 2 players; paste output log.
First: propose a plan. Don't edit yet.
```

**What the review caught:**

| Finding | Fix |
|---|---|
| Agent computed "today" from the client's `os.date()` sent in the remote | Server-side day number `math.floor(os.time() / 86400)`; client sends no arguments |
| Reward granted before the profile write succeeded | Grant inside the same profile update; UI updates from the server's reply |
| No rate limit on the remote (AC3 missing) | Per-player last-call table on the server, cleared on PlayerRemoving |
| Added a "DailyRewardConfig" ModuleScript with 14 options | Cut to one constant table; Won't list says no config UI |

Evidence accepted: 9 unit tests passing for DailyMath, Studio output log showing one accepted and one rejected claim per player, a screenshot of the timer. Rules to read alongside: [[Client-Server Architecture and Remote Security]], [[DataStores, Session Locking and ProfileStore]], [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]], [[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]].

## Common AI mistakes in the loop (and how to prevent them)

| Mistake | Prevention |
|---|---|
| Claims success from rung 0 or 1 of the evidence ladder | Name the rung you need in the brief; a Stop hook that runs tests |
| Mirrors implementation in tests | Tests from AC text, written and run before the code |
| Trusts client input in games and bots | A standing "server validates everything" rule plus a review line for every remote/command |
| Uses an API from a newer or older library version | "Check the lockfile version first"; link the docs for that version |
| Adds config, interfaces and folders "for flexibility" | "Simplest thing that meets the ACs"; cut at plan review |
| Forgets earlier rules late in a long session | New session per task; NEXT.md handoff |
| Reformats untouched files, making the diff unreadable | "Don't reformat files you didn't need to change"; formatter runs on changed files only |
| Writes plausible but untrue docs or release notes | Release notes generated only from CHANGELOG lines that exist |

## 8. Pitfalls specific to solo devs
- **Velocity illusion:** code appears fast, so scope grows. Keep the Won't list sacred.
- **Understanding debt:** if you can't explain a module, you can't fix it at 1 a.m. after launch. Read every diff.
- **Over-engineering by default:** assistants love layers and config. Ask for the simplest thing that meets the criteria.
- **Lost context:** long sessions drift. New task → new session + memory file.
- **Test theatre:** tests that assert nothing, or were edited to pass. Read the test diff first.
- **Cost creep:** long agent runs on large contexts cost money or plan quota; brief tightly and stop runaway sessions.

- **Review debt:** running agents faster than you can read diffs. Unreviewed merges are where bugs and security holes pile up. Cap work-in-progress at what you can review today.
- **No manual run:** every test green, but nobody opened the app. Always do the rung-6 check before a release.

## Decision guide

| Situation | Do |
|---|---|
| Small, clear change (rename, one-line fix) | Skip plan mode, verify, commit |
| New slice | Explore → plan → approve → code |
| Agent repeats the same mistake | Add a rule to the memory file; if critical, a hook |
| Diff > 15 min to review | Reject; split the task |
| Agent says "done" with no output | Ask for the command and its output |
| You can't explain the code | Ask for a walkthrough or a simpler rewrite before merging |
| Security or hardware-API code | Smaller tasks, line-by-line review, test on real hardware |
| Roblox project you'll maintain | Move code into Rojo so diffs and git history work |

## FAQ

**Which AI coding tool should I use?**
Any of the mainstream agents (Claude Code, Copilot agent mode, Cursor and others) can follow this loop. Pick one, learn its plan mode, memory file and permission settings well, and stick with it for a project; switching tools mid-project costs more than any feature difference.

**How big should a task for an agent be?**
One slice or one bug — a diff you can review in about 15 minutes. If the plan touches files you didn't expect, stop and split it.

**Do I still need tests if the AI writes the code?**
More than before. Tests are how the agent checks itself and how you catch it weakening behaviour. Write acceptance criteria that map to tests ([[Solo Developer Testing Strategy]]).

**CLAUDE.md or AGENTS.md?**
If you only use Claude Code, `CLAUDE.md`. If you use several agents, keep shared rules in `AGENTS.md` (now a Linux Foundation Agentic AI Foundation project) and point `CLAUDE.md` at it. Templates: [[CLAUDE.md and AGENTS.md Templates per Project Type]].

**How do I stop the agent over-engineering?**
Say "simplest thing that meets the criteria", cut extra layers at plan time, and add a "don't add abstractions for one implementation" rule to the memory file once it repeats.

**Can I let the agent commit and push on its own?**
Commit after green steps, yes; push and merge only after your review. Keep permissions tight and use hooks/CI for anything that must always run.

**Is AI-written code safe for security-critical apps (auth, encryption, payments)?**
Only with vetted crypto libraries and careful line-by-line review of everything touching keys, memory and storage. Treat it as untrusted until reviewed ([[Reviewing AI-Generated Code Checklist]]).

**Can agents work on Roblox games?**
Yes, best with Rojo so scripts live in files under git. Review remote validation and DataStore code closely — those are where exploits and data loss come from.

**How do I know the agent actually ran the tests?**
Ask for the command and the raw output tail (test counts, timing). Better, run them yourself or in CI; a `Stop` hook that runs the suite makes it automatic.

**What should go in NEXT.md versus CLAUDE.md?**
NEXT.md is temporary state for the next session (where you stopped, next step). CLAUDE.md is standing rules that are true for every session. Move a NEXT.md line into CLAUDE.md only when it becomes a permanent rule.

**Should I let the agent install dependencies?**
Only with approval, and check the package name, publisher, download count and licence first — typo-squatted packages are a known supply-chain risk ([[Dependency and Supply-Chain Hygiene]]).

**How long should one agent session run?**
One task. If a task needs more than about one context window's worth of work, it was too big — split it in TASKS.md.

**The agent's code works but I don't like the structure. Fix now or later?**
Now, before merge, while tests are green: "Refactor for readability, same tests, no behaviour change." Later never comes on a solo project.

## Unverified / changes fast
- Claude Code's AGENTS.md fallback (v2.1.277+) is now confirmed in the official memory docs (2026-12-01); older installs won't have it.
- Plan-mode shortcuts, slash commands and flags change between Claude Code releases; check the docs.
- Agent pricing and quotas change often.
- AGENTS.md's move to the Linux Foundation's Agentic AI Foundation is confirmed by the Foundation's press release (2025-12-09, checked 2026-11-28).

- Hook names and exit-code behaviour checked in the Claude Code hooks reference 2026-12-01; they change between releases.
- Git worktree and subagent features differ per tool; check your agent's docs before relying on parallel sessions.

## Real-world references
- [[Agentic Coding Workflow - Plan, Build, Verify]] — Build Kit: the full plan/build/verify loop.
- [[Giving AI the Right Context]] — Build Kit: what to put in front of the agent.
- [[Reviewing AI-Generated Code Checklist]] — Build Kit: the long-form review list.
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] — Build Kit: memory-file templates.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — repos with good agent instructions to learn from.
- [[Postmortems - Supply Chain and Update Failures]] — why unreviewed dependency changes are dangerous.
- Claude Code best practices — https://code.claude.com/docs/en/best-practices
- AGENTS.md — https://agents.md/

## Sources
- https://code.claude.com/docs/en/best-practices — explore/plan/code/commit, CLAUDE.md, plan mode, context limits (checked 2026-11)
- https://www.anthropic.com/engineering/claude-code-best-practices — emphasis in CLAUDE.md, subagents for investigation (checked 2026-11)
- https://infoworld.com/article/4224410/claude-code-now-also-accepts-instructions-in-openais-agents-md-format.html — AGENTS.md fallback report (2026)
- https://devops.com/claude-code-adds-agents-md-fallback-cutting-instruction-file-sprawl/ — same, version number
- https://infoq.com/news/2025/08/agents-md/ — AGENTS.md origin
- https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation — AAIF formation with AGENTS.md, MCP and goose, 2025-12-09 (checked 2026-11-28)

- https://code.claude.com/docs/en/memory — AGENTS.md is read when no CLAUDE.md exists (v2.1.277+), CLAUDE.md under 200 lines (checked 2026-12-01)
- https://code.claude.com/docs/en/hooks — hooks in `.claude/settings.json`, Stop hook exit code 2 keeps the agent working (checked 2026-12-01)

## Related
- [[Writing Specs for AI Coding Agents]] — the brief formats
- [[AI Coding Assistant Workflow]] — day-to-day Claude Code habits
- [[Building with AI]] — tools and adoption
- [[Code Review for a Solo Developer]]
- [[Solo Developer Testing Strategy]] — tests the agent can run
- [[Product & Process MOC]]

- [[Agentic Coding Workflow - Plan, Build, Verify]] — the Build Kit version of the loop
- [[Debugging Techniques]] — when the agent can't find the bug
- [[Git and GitHub Workflow for a Solo Dev]] — commits and branches that make rollback cheap

