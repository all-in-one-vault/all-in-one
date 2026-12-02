---
created: 2026-12-02
updated: 2026-12-02
tags: [prompts, ai-coding, review, debugging, testing, build-kit]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "Copy-paste prompts for the middle of a project: the plan, build and verify loop, reviewing code against the vault, security, accessibility and performance passes, polishing a UI to premium, debugging, recovering a bad AI session, writing tests and refactoring safely, each naming the vault notes the AI must use."
use-when: ["planning or building a feature slice with an AI agent", "asking an AI to review code against the vault's checklists", "running a security, accessibility, performance or UI polish pass", "debugging an error or recovering a session that went wrong", "adding tests or refactoring without breaking behaviour"]
stack: [claude-code, cursor, copilot]
level: beginner
verified: 2026-12-02
---

# Prompt Library — Build, Review and Fix Prompts

> [!summary] TL;DR
> - Use these after the project has started (kickoff prompts are in [[Prompt Library - Kickoff Prompts per Project Type]]).
> - The core loop is three prompts: **Plan a slice → Build the slice → Verify the slice**. Repeat per feature. It follows [[Agentic Coding Workflow - Plan, Build, Verify]].
> - Review prompts make the AI check its own work against named vault notes and report **findings with file and line**, not rewrite everything.
> - When a session goes wrong, do not argue with it: use the **recovery prompt**, then start a fresh session from a written handover.
> - Every prompt asks the AI to save new lessons in the vault's **My Notes** folder (not over the original notes) and asks for evidence (test output, screenshots, measurements) before "done".

> [!info] A helping hand, not a script
> These prompts and tracks are optional shortcuts for common projects. Edit them freely. Building something that isn't listed? Skip them: use the reading paths in [[AI Reference Guide]] and search the vault. The AI should keep thinking for itself, combine notes from any section, and depart from a prompt when the project needs something different.

## Use this note when
- You have a running project and want the next feature, a review, a fix or tests.
- For the first message of a new project, use [[Prompt Library - Kickoff Prompts per Project Type]].
- For selling, store pages and marketing, use [[Prompt Library - Launch, Grow and Sell Prompts]].

## How to use these with Claude Code, Cursor and Copilot
- **Claude Code:** make the vault readable with `--add-dir` or `/add-dir`. Use plan mode for the "Plan a slice" prompt and approve before it edits. Use `/clear` (or a new session) between unrelated slices. Checkpoints and `/rewind` are covered in [[Agentic Coding Workflow - Plan, Build, Verify]].
- **Cursor:** run plan prompts in Ask mode, build prompts in Agent mode. `@`-mention the vault notes named in the prompt so they are in context.
- **GitHub Copilot:** use chat with `#file` attachments for review prompts and agent mode for build prompts. Put the standing rules in `.github/copilot-instructions.md`.
- **All tools:** one prompt per message, one slice per session where possible. Paste error text in full, not a summary. See [[Giving AI the Right Context]].

Placeholders: `<feature>`, `<files or folder>`, `<error text>`, `<platform>` (web, Windows desktop, mobile, Roblox, Discord bot, browser extension, CLI, game), `<vault path>`.

## A. The plan → build → verify loop

### A1. Plan a slice
When to use: before any feature bigger than a one-line fix.

```text
Next slice: <feature>. Done when: <observable result, for example "user can export a CSV of their polls and open it in Excel">.

The vault at <vault path> is my reference vault. Read "Agentic Coding Workflow - Plan, Build, Verify" (Phase 3) and "Writing Specs for AI Coding Agents" if you have not this session.

Do not write code yet. Give me:
1. What you found in the codebase that this slice touches (files, functions).
2. The plan as numbered steps, each small enough to review in one diff.
3. The tests you will add or change.
4. Risks: data migrations, breaking changes, security, performance.
5. Anything you need me to decide.
Wait for my approval.
```

### A2. Build the slice
When to use: right after you approve the plan.

```text
Plan approved. Build step 1 only, then stop and show me:
- the diff summary,
- the commands you ran (build, lint, tests) and their output,
- what you could not check.
Follow this project's CLAUDE.md and "Coding Conventions - CSharp, TypeScript and Luau". If an error appears, search the matching "Errors and Fixes" note in the vault's AI Build Kit before guessing.
Do not change files outside the plan. Do not add dependencies without asking.
```

### A3. Verify the slice
When to use: when the AI says a slice is finished.

```text
Before we call <feature> done, verify it:
1. Run the full test suite and the linter; paste the summary.
2. Run the app and exercise the feature as a user would (for web use Playwright or a browser; for desktop or mobile describe the exact steps and expected screens). Report what you saw.
3. Check it against "Definition of Done Checklists per App Type" (the <platform> section, feature level). List each item as pass, fail or not checked.
4. Check the screens against "Component State Matrix": default, hover, focus, disabled, loading, empty, error.
Fix fails, then report again. Say plainly what you did not verify.
```

### A4. End-of-session handover
When to use: before closing a session or when context is getting long.

```text
Write a handover to docs/handover.md in this project (not in the vault):
- what was done this session (files changed, commits),
- what is half-done and the exact next step,
- decisions made and why,
- open bugs and failing tests,
- commands to run to get back to this state.
Keep it under 300 words.
```

## B. Review prompts

### B1. Review my code against the vault
When to use: after a feature lands, or on code you inherited or an AI wrote.

```text
Review <files or folder> against the vault at <vault path>. Use:
- "Reviewing AI-Generated Code Checklist"
- "Coding Conventions - CSharp, TypeScript and Luau"
- "Secure Coding Quick Checks by Stack"
- "Definition of Done Checklists per App Type" (<platform> section)
- "Error Handling Result Types and Resilience"

Output a table: severity (blocker, should fix, nice to have), file:line, problem, vault note and rule it breaks, suggested fix.
Do not edit any files yet. Sort by severity. End with the three changes that matter most.
```

### B2. Security review
When to use: before release, after adding auth, payments, file upload or any user input.

```text
Do a security review of <files or folder>. Use these vault notes:
- "Secure Coding Quick Checks by Stack"
- "Web Security - OWASP Top 10 2025, CSP and Headers" (web) and "API Security Hardening Checklist" (any API)
- "Client-Server Architecture and Remote Security" and "Common Roblox Exploits and How to Stop Them" (Roblox)
- "Discord Bot Security, Permissions and Abuse Prevention" (bots)
- "Security Code Review Checklist - Apps That Hold Secrets" (apps that store passwords, keys or personal data)
- "Dependency and Supply-Chain Hygiene"

Check: input validation, authorisation on every endpoint or remote, secrets in code or logs, injection, rate limits, unsafe deserialisation, dependency risks, what a malicious client could send.
Output: finding, severity, file:line, how an attacker would use it, fix. Do not edit until I approve. Do not run scanners against anything except this local project.
```

### B3. Accessibility review
When to use: before release, and after any new screen.

```text
Do an accessibility review of <screens or files> for <platform>. Use:
- "Accessibility Checklist"
- "Web Accessibility WCAG 2.2 AA" (web), "Accessibility for Desktop Apps" (Windows), "Mobile Accessibility and Localisation for Expo and Flutter" (mobile), "Game Accessibility Implementation in Godot, Unity and Unreal" (games)
- "UI Component Behaviour Specs - Inputs and Selection"

Check: contrast (4.5:1 text, 3:1 large text and UI parts), keyboard or controller reach for every action, visible focus, labels and names for screen readers, text scaling to 200%, motion that respects reduced-motion settings, colour not used alone.
Output a table: issue, WCAG criterion or platform rule, where, fix. Then fix the blockers and show the diff.
```

### B4. Performance pass
When to use: the app feels slow, or before release.

```text
Do a performance pass on <feature or screen> for <platform>. Use:
- "Performance Budgets and Measurement Recipes"
- "Web Performance and Core Web Vitals" (web), "Performance and Startup Time for Desktop Apps" (desktop), "Performance and App Size" (mobile), "Performance and Profiling in Engines" (games), "Performance, Streaming and Mobile" (Roblox)
- "Numbers Every Developer Should Know"

Steps: 1) propose budgets (for example LCP under 2.5 s, cold start under 1 s, 60 fps on the target device); 2) measure the current numbers and show how you measured; 3) list the top three causes with evidence; 4) fix one at a time and re-measure after each.
No guessing: every claim needs a measurement.
```

### B5. Polish my UI to premium
When to use: the feature works but looks plain or "AI-made".

```text
Polish <screen> to a premium standard for <platform>. Use:
- "Premium UI Polish Pass - Checklist per Platform" (the universal 12 and the <platform> list)
- "What Makes a UI Feel Sleek - Patterns and Recipes"
- "Visual Design Fundamentals"
- "Design Tokens Starter Kit - CSS, Tailwind and XAML"
- "Component State Matrix"
- The matching UI references note (for example "Sleek SaaS and Web App UI References", "Sleek Desktop App UI References", "Sleek Mobile App UI References", "Sleek Game and Roblox UI References")

Steps: 1) score the screen against the universal 12, one line each; 2) list the changes in order of impact; 3) apply them using design tokens only (no new hard-coded colours or sizes); 4) show before and after screenshots or describe exactly what changed.
Keep behaviour the same. Do not add new features.
```

### B6. Review a pull request or diff
When to use: before merging your own or an AI's branch.

```text
Review the diff on this branch against main as a strict reviewer. Use "Code Review for a Solo Developer" and "Reviewing AI-Generated Code Checklist" from the vault.
Look for: behaviour changes not covered by tests, deleted or skipped tests, error handling gaps, security issues, dead code, renamed public APIs, unrelated changes.
Output: approve or request changes, then a list of findings with file:line. Be specific; no general advice.
```

## C. Fix prompts

### C1. Debug an error
When to use: something fails and the cause is not obvious.

```text
Bug: <what happens> vs <what should happen>.
Error text (full):
<error text>
Steps to reproduce: <steps>. It started after: <change, if known>.

Use "Debugging Techniques" and the matching "Errors and Fixes" note from the vault first; tell me if the error is already listed there.
Then: 1) reproduce it and show the output; 2) list up to three hypotheses with how to test each; 3) test them, cheapest first; 4) explain the root cause in two sentences; 5) propose the smallest fix and a test that would have caught it.
Do not change unrelated code. Do not silence the error or skip the test to make it pass.
```

### C2. Fix a failing build or CI run
When to use: the build, a packaging step or CI breaks.

```text
The <build | CI job | packaging step> fails. Full log:
<log>

Search the vault for "Errors and Fixes - Git, CI and Windows Packaging", "Errors and Fixes - .NET Build and Runtime" or "Errors and Fixes - TypeScript, Node and Web Builds" for this error first.
Find the first real error in the log (not the last line), explain it, fix it, and run the same command locally to prove it passes. If you change a version or a pipeline file, say why.
```

### C3. Recover a bad AI session
When to use: the AI is looping, undoing its own fixes, breaking things or ignoring rules.

```text
Stop. Do not edit any more files.
1. List every file you changed this session and why.
2. Run the tests and build; paste the summary.
3. Tell me which changes are safe to keep and which should be reverted, with reasons.
4. Write docs/handover.md (in this project) with: the goal, what works now, what is broken, the approach that failed and why, and the next step you recommend.
I will start a new session from that handover.
```

Then, in the new session:

```text
Read docs/handover.md and this project's CLAUDE.md. The vault at <vault path> is my reference vault.
Do not repeat the failed approach described in the handover. Read "Agentic Coding Workflow - Plan, Build, Verify" (section "When the loop breaks: recovery playbook").
Restate the goal in one sentence, then give me a new plan with smaller steps. Wait for approval.
```

Tip: in Claude Code, `/rewind` can roll files back to a checkpoint; with Git, `git stash` or `git restore` keep the bad changes out of the way. Commit working states often so recovery is cheap.

### C4. The AI keeps breaking the same thing
When to use: a fix regresses something else again and again.

```text
<feature> has broken three times. Before any fix:
1. Write a failing test that captures the correct behaviour of <feature>.
2. Write a short note in CLAUDE.md under "Do not break" describing the rule.
3. Then fix the code until the test passes, and run the full suite.
Show me the test first.
```

## D. Tests and refactoring

### D1. Write tests for existing code
When to use: code works but has no tests, or before a refactor.

```text
Write tests for <files or folder>. Use: "Solo Developer Testing Strategy", "Test Runners per Language Compared", "Test Data - Builders, Factories, Fixtures and Seeding", "Test Doubles Mocking and OS Seams", and the platform note (for example "Testing Discord Bots", "Testing Roblox Games", "End-to-End Web Testing with Playwright", "Testing in Game Engines", "Testing MVVM View Models").

Order: 1) list the behaviours worth testing, most important first; 2) unit tests for pure logic; 3) a few integration tests for the riskiest paths; 4) one end-to-end happy path if the platform allows.
Tests must describe behaviour, not implementation. No sleeps, no real network, no real secrets. Run them and show the output. Report coverage of the files you touched.
```

### D2. Refactor safely
When to use: code is hard to change, but it works.

```text
Refactor <files or folder> to <goal, for example "split the 900-line CommandHandler into one file per command">.
Use "Refactoring Legacy Code Safely" and "Technical Debt Budgeting and Refactoring Plans for Solo Products".

Rules:
1. First add characterisation tests that pin current behaviour; run them green.
2. Change structure only, never behaviour, in each step. One kind of change per commit.
3. Run all tests after every step; stop and tell me if any fail.
4. No new features, no dependency upgrades, no formatting churn outside the files in scope.
Give me the step list first and wait for approval.
```

### D3. Upgrade a dependency or framework version
When to use: a major version bump (for example .NET, discord.js, Expo SDK, Godot).

```text
Upgrade <package> from <old version> to <new version>.
Read "Dependency and Supply-Chain Hygiene" in the vault and the official migration guide for <package>.
Steps: 1) list breaking changes that affect this codebase, with file:line; 2) create a branch; 3) upgrade and fix compile errors; 4) run the full test suite and the app; 5) summarise behaviour changes users might notice.
Do not upgrade other packages in the same change unless the upgrade requires it; tell me if it does.
```

## Quick reference: which prompt when

| Situation | Prompt |
|---|---|
| Starting a feature | A1, then A2, then A3 |
| Ending a session | A4 |
| Code written, want a second opinion | B1 or B6 |
| About to release | B2, B3, B4, then the release checklist |
| Works but looks cheap | B5 |
| Error or crash | C1 (C2 for build or CI) |
| AI going in circles | C3 |
| Regressions keep coming back | C4 |
| No tests | D1 |
| Messy code, scared to touch it | D1, then D2 |

## Pitfalls

| Mistake | Fix |
|---|---|
| Asking for a review and getting a rewrite | Say "Do not edit files yet" (the review prompts already do). |
| Accepting "done" without evidence | Use A3; require test output and a run of the app. |
| Pasting a summary of an error | Paste the full text and the command that produced it. |
| Fixing by deleting or skipping tests | C1 forbids it; check the diff for removed tests (B6). |
| Running the polish pass before the feature works | Polish is last; behaviour first. |
| Long sessions that drift | Hand over (A4) and start fresh. |

## Unverified / changes fast
- Claude Code's plan mode, `/rewind`, `/clear` and Cursor/Copilot mode names were current to general knowledge on 2026-12-02 and were not re-checked that day. The vault note [[Agentic Coding Workflow - Plan, Build, Verify]] has a confirmed date for checkpoints.
- Numeric targets in B3 and B4 (contrast ratios, LCP) come from WCAG 2.2 and Core Web Vitals as described in the linked notes; check those notes' `verified:` dates.

## Sources
- Vault notes named in each prompt (read 2026-12-02).
- WCAG 2.2 (w3.org) and web.dev Core Web Vitals, as summarised in [[Web Accessibility WCAG 2.2 AA]] and [[Web Performance and Core Web Vitals]].

## Related
- [[Prompts and Tracks MOC]]
- [[Prompt Library - Kickoff Prompts per Project Type]] · [[Prompt Library - Launch, Grow and Sell Prompts]]
- [[Agentic Coding Workflow - Plan, Build, Verify]] · [[Reviewing AI-Generated Code Checklist]] · [[AI Task Brief and Acceptance Criteria Templates]]
- [[Debugging Techniques]] · [[Refactoring Legacy Code Safely]] · [[Solo Developer Testing Strategy]] · [[Premium UI Polish Pass - Checklist per Platform]]
