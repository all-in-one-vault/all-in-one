---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [ai-coding, templates, acceptance-criteria, testing, spec]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Copy-paste briefs for handing work to an AI coding agent (feature, bug, refactor, spike, UI change with screenshots), Given/When/Then and EARS acceptance criteria rules, test-first prompts, and two fully worked examples: an audio-switcher tray app hotkey feature and a Roblox daily-reward streak."
use-when: ["starting any task with Claude Code or another agent", "reporting a bug so an AI can reproduce and fix it", "asking for a refactor that must not change behaviour", "asking an AI to research or spike before building", "changing UI to match a screenshot or mock", "writing acceptance criteria that can become tests"]
stack: [claude-code, csharp, dotnet, wpf, luau, roblox, typescript]
level: intermediate
---

# AI Task Brief and Acceptance Criteria Templates

> [!summary] TL;DR
> - Every brief answers six things: **goal, context links, acceptance criteria, boundaries (files, deps, Won't), verification commands, and "plan first"**. Missing any one is where agents guess.
> - Write acceptance criteria as **Given / When / Then** (behaviour) or **EARS** ("When X, the app shall Y") and number them (AC1, AC2). Each one must become a test or an exact manual check.
> - **Test-first:** ask for the failing test, see it fail, then the fix. That proves the test checks something.
> - Different work needs different briefs: **bug** (repro + expected vs actual + logs), **refactor** (behaviour must not change + characterisation tests), **spike** (question + time box + no production code), **UI** (screenshots + states + widths).
> - End every brief with what you want back: plan, diff summary, test output, what was not verified.

## Use this note when

- You're about to type a task into Claude Code and want it right the first time.
- An agent built the wrong thing, or "fixed" a bug without reproducing it.
- You want acceptance criteria that turn straight into tests.
- **Read instead:** [[Writing Specs for AI Coding Agents]] for the whole-project SPEC/PLAN/TASKS flow (this note is the per-task layer under it); [[One-Page Spec Template]] for the human product spec; [[Agentic Coding Workflow - Plan, Build, Verify]] for what happens after the brief; [[Definition of Done Checklists per App Type]] for release-level done lists.

## Anatomy of a brief

| Part | What to write | Why agents need it |
|---|---|---|
| **Type + title** | "Feature: per-app hotkey toggle" | Tells it which template of behaviour to follow |
| **Goal** | One outcome a user would notice | Stops it optimising for something else |
| **Context** | Links: spec section, files, notes, screenshots, issue | It can't see what you can |
| **Acceptance criteria** | Numbered AC1… in G/W/T or EARS | Defines done; each becomes a test |
| **Boundaries** | Files/folders allowed, no new deps, Won't list | Prevents scope creep and drive-by edits |
| **Constraints** | Patterns to reuse, performance budgets, platform versions | Prevents a new pattern per task |
| **Verification** | Exact commands + manual steps | It only checks what you tell it to run |
| **Output wanted** | Plan first; then diff stat, test output, unverified list | Makes the result reviewable |

Keep a brief under ~60 lines. If it's longer, the task is too big: split it into slices ([[MVP Scoping and Estimation]]).

## Template 1: feature brief

```markdown
## Feature: <short name>
Type: feature   Size: <one slice, ~1 session>

### Goal
<One sentence: what the user can do after this that they couldn't before.>

### Context
- Spec: docs/SPEC.md §<n> (or paste the 3–10 relevant lines)
- Related code: <path>, <path>
- Related notes/decisions: docs/DECISIONS.md <date/entry>
- Existing pattern to copy: <path to a similar feature>

### Acceptance criteria
- AC1: Given <state>, when <action>, then <observable result>.
- AC2: Given <state>, when <action>, then <observable result>.
- AC3 (error): Given <failure condition>, when <action>, then <safe behaviour + message>.
- AC4 (non-functional): <measurable: time, CPU, size, accessibility>.

### Boundaries
- May change: <folders/files>
- Must not change: <public APIs, folders, file formats>
- New dependencies: none (ask first, with name, version, licence, reason)
- Won't (even if it seems helpful): <list>

### Constraints
- Reuse <service/pattern>; follow CLAUDE.md conventions
- <Version/platform limits>

### Verification
- Automated: `<fast test command>` then `<full test command>`; `<lint command>`
- Manual: <exact steps to see it work>

### Output I want
1. Explore and give me a plan (files, tests per AC, risks). Don't edit yet.
2. After approval: tests first (show them failing), then the code.
3. Finish with: `git diff --stat`, test/lint output, and a list of what you did NOT verify.
```

## Template 2: bug report for an AI

Agents are bad at bugs when they can't reproduce them. Give the repro, the exact error and where you think it is, then make it prove the bug with a test.

```markdown
## Bug: <symptom in one line>
Severity: <crash | wrong result | cosmetic>   Since: <version/commit or "unknown">

### What happens
<Actual behaviour. Paste the exact error text and the top of the stack trace.>

### What should happen
<Expected behaviour.>

### Repro steps
1. <step>
2. <step>
3. Observe: <what you see>
Repro rate: <always | 1 in 5 | only after sleep/resume>
Environment: <OS build, GPU/driver, browser, device, Studio version>

### Evidence
- Log excerpt (relevant 20–60 lines, secrets removed): <paste or path>
- Screenshot/video: <attached>
- Last known good: <commit/tag>, first bad: <commit/tag> (if known)

### Suspects (optional)
- I think it's in <file/function> because <reason>. Don't assume I'm right.

### Rules
- First reproduce: write a failing test (or a minimal repro script) that shows the bug. Show it failing.
- Find the root cause and explain it in 3–5 lines before fixing.
- Fix the cause, not the symptom: no try/catch that hides it, no sleep/retry unless the cause is timing and you say so.
- Don't change tests that were passing before, except to add the new one.
- Only touch: <folders>

### Done when
- The new test fails before and passes after (both outputs pasted)
- Full test suite passes
- You list any other places with the same pattern (don't fix them unless asked)
```

Intermittent bugs: add "Add logging that would prove or disprove each hypothesis; don't fix until we've seen the logs." See [[Debugging Techniques]].

## Template 3: refactor brief

The one rule: **behaviour must not change**. So tests must exist first, and the diff should be boring.

```markdown
## Refactor: <what and why in one line>
Smell: <duplication | god class | tangled UI and logic | sync-over-async | …>

### Goal
<The structure you want after, e.g. "RuleEngine has no WPF references and is unit-testable".>

### Behaviour lock
- Before editing, list the tests that cover <area>. If coverage is thin, add characterisation tests
  that pin current behaviour (even odd behaviour) and show them passing on the current code.
- Behaviour, public APIs, file formats, settings keys and log messages stay the same unless listed here: <exceptions>.

### Boundaries
- Only touch: <folders>
- No new dependencies, no new layers/interfaces unless they remove duplication in 3+ places
- No renames outside the refactored area; no reformatting unrelated code

### Steps
- Small steps, each compiling and passing tests. Commit-sized: say "step N done, tests pass" after each.

### Verification
- `<test command>` after every step (pasted at the end)
- Diff check: `git diff --stat` shows only the files above

### Output I want
Plan first (steps in order, risks). Then the steps. At the end: before/after summary of the structure
in 5 lines and anything that behaves differently (should be nothing).
```

Background: [[Refactoring Legacy Code Safely]].

## Template 4: spike / research brief

Use this when you don't know the approach yet (which API, which library, is it possible). The output is knowledge, not production code.

```markdown
## Spike: <question to answer>
Time box: <e.g. 1 session / 30 tool calls>. Stop when the box is used and report what you have.

### Question
<One specific question, e.g. "Can we read the foreground app's process name and switch the default
audio device within 500 ms without admin rights on Windows 11 24H2?">

### Options to compare (add others if you find them)
- A: <option>   - B: <option>   - C: do nothing / manual

### Rules
- Read official docs first (use the docs MCP server or llms.txt if available); cite URLs.
- Throwaway code only, in spikes/<name>/ or a worktree. Don't touch src/.
- Every package you mention: confirm it exists on the registry, its latest version, licence and last release date.
- Mark anything you couldn't confirm as UNVERIFIED.

### Output I want (in docs/spikes/<name>.md)
- Answer in one line (yes / no / it depends on X)
- Comparison table: option, works?, effort, risks, licence, evidence link
- Recommendation and the first build task it implies
- Open questions
```

## Template 5: UI change brief with screenshots

Models read screenshots well but invent sizes and colours unless you pin them. Give the image, the tokens and the states.

```markdown
## UI change: <screen/component>

### Reference
- Target look: [attached screenshot/mock] — match layout, spacing and hierarchy, not pixel-perfect
- Current state: [attached screenshot]
- Use design tokens from <path> (colours, radii, spacing). Don't introduce new colour values.

### What changes
- <Element>: <from> → <to>
- <Element>: <from> → <to>

### States to cover
- Default · hover · pressed · focus-visible · disabled · loading · empty · error · long text (2× expected length)
- Light and dark theme (and high contrast on Windows)

### Sizes
- <Desktop: 800×600 min window and 1920×1080> / <Web: 360, 768, 1280 px> / <Roblox: phone, tablet, console safe area>

### Accessibility
- Contrast ≥ 4.5:1 for text, 3:1 for UI parts; keyboard reachable; visible focus; labels for screen readers

### Boundaries
- Only touch: <view files, style files>; no logic changes; no new UI library

### Verification
- Screenshot every state at each size and show them to me side by side with the reference
- List any part that doesn't match and why
```

Desktop and web UI checks: [[UI Review Checklist]], [[Component State Matrix]], [[Accessibility Checklist]]. On Windows, paste screenshots into Claude Code with `Alt+V` (or `Ctrl+V` on other platforms), drag the file in, or give its path (common-workflows docs, checked 2026-11-28).

## Template 6: dependency or framework upgrade brief

Upgrades fail when the agent "fixes" errors by guessing instead of following the migration guide.

```markdown
## Upgrade: <package/framework> <from> → <to>

### Why
- <security fix / needed feature / end of support date>

### Sources the agent must read first
- Official migration guide: <URL>
- Changelog between versions: <URL>
- Our known gotchas: <vault note or docs/DECISIONS.md entry>

### Steps
1. Run the official codemod/migrator if one exists (<command>) and commit its output alone.
2. Fix remaining errors one category at a time; each fix cites the guide section it follows.
3. No behaviour changes; no unrelated dependency bumps.

### Acceptance criteria
- AC1: <typecheck/lint/test/build commands> pass with no new suppressions
- AC2: The app runs; <smoke scenario> works (evidence: screenshot/log)
- AC3: Deprecated APIs from the guide are gone (grep: <patterns>)

### Boundaries
- Do not pin around errors with `--force`, `--legacy-peer-deps`, `@ts-ignore`, `# type: ignore` without a cited reason
```

Example patterns for the grep in AC3 when moving to SvelteKit 3: `\$app/stores`, `from '\$lib`, `export let`, `svelte.config.js` kit options ([[Template - SvelteKit 3 App]]).

## Template 7: UI polish pass brief

Use after the feature works. Pairs with [[Premium UI Polish Pass - Checklist per Platform]].

```markdown
## Polish: <screen> (<platform>)

### Do not change
- Behaviour, data flow, routes, public props

### Targets
- Tokens: <path>; references: <1-3 Sleek reference screens and what to borrow from each>
- Platform checklist section: <web / Windows / mobile / Roblox / Discord / CLI / game>

### Acceptance criteria
- AC1: No raw colour/spacing/font values remain in the touched files (grep evidence)
- AC2: Every control has hover/pressed/focus-visible/disabled; every view has loading/empty/error states
- AC3: Contrast ≥ 4.5:1 text, 3:1 UI; targets ≥ 44 pt/48 dp on touch platforms
- AC4: Motion 100–250 ms, reduced-motion respected
- AC5: Before/after screenshots at <sizes> in light and dark

### Return
- Table: change → token/component used → screenshot reference
```

## Template 8: performance brief

```markdown
## Performance: <what is slow>

### Budget
- <metric> must be ≤ <number> on <device/hardware>, measured by <recipe from Performance Budgets note>

### Current measurement
- <number, how measured, date>

### Rules
- Measure first; report the top 3 costs from a profile before changing code
- One change at a time with before/after numbers
- No caching without an invalidation rule; no new dependency without approval

### Acceptance criteria
- AC1: Budget met in 5 runs (median), numbers pasted
- AC2: No functional test regressions
- AC3: CI regression check added (threshold or baseline)
```

## Template 9: security fix brief

```markdown
## Security fix: <short, non-public description>

### Finding
- What: <e.g. IDOR on GET /v1/items/{id}>
- Where: <files/routes>
- Impact: <who can do what>

### Required fix
- Root cause fixed at the boundary (authorization check / validation / encoding), not by hiding the UI
- Same class of bug searched for across the codebase; list every place found

### Acceptance criteria
- AC1: A failing test reproduces the exploit first (e.g. user B gets 404 for user A's item), then passes
- AC2: Every other instance found is fixed or listed with a reason
- AC3: No secrets, exploit payloads or customer data in commit messages or test fixtures

### Boundaries
- No dependency changes unless the fix is an upgrade; no logging of the payload
```

## Writing acceptance criteria

### Given / When / Then

- **Given** the starting state (data, settings, who the user is).
- **When** one action or event.
- **Then** an observable result: something on screen, in a file, in a log, a return value. Not "works correctly".

Rules:
1. One behaviour per criterion. "And" in the Then is fine; two Whens means two criteria.
2. Use real values: "within 2 s", "balance 100 → 110", "file `profiles.json` has `schemaVersion: 3`".
3. Always include **at least one error case** and one **boundary** (empty, max, zero, offline, duplicate).
4. Say what must **not** happen when it matters ("and no network request is made").
5. Number them. Tests reference the number in their name or a trait.

### EARS patterns (good for system behaviour)

| Pattern | Template | Example |
|---|---|---|
| Ubiquitous | The <system> shall <response> | The tray app shall use under 1% CPU when idle |
| Event | When <trigger>, the <system> shall <response> | When a mapped app comes to the front, the tray app shall apply its profile within 2 s |
| State | While <state>, the <system> shall <response> | While a profile is active, the tray icon shall show the "profile" badge |
| Unwanted | If <condition>, then the <system> shall <response> | If the audio API call fails, then the app shall keep the current value and log an error |
| Optional | Where <feature>, the <system> shall <response> | Where more than one output device is present, the app shall show a device picker |

### Good vs bad

| Bad | Why | Better |
|---|---|---|
| "Profiles work properly" | Not checkable | "Given a profile for zoom.exe at 80, when zoom.exe comes to the front, then the volume is 80 within 2 s" |
| "Fast" | No number | "Settings window opens in under 300 ms on a warm start (measured with Stopwatch, logged)" |
| "Handle errors" | Which? | "If settings.json is corrupt, then the app backs it up to settings.bad.json, loads defaults and shows a toast" |
| "Looks like the mock" | Unbounded | "Matches the mock's layout at 1280 and 375 px; uses only tokens from tokens.css" |
| "Secure" | Too vague | "If the client sends a price, the server ignores it and uses the catalogue price" |

### Non-functional criteria you'll often need

- **Performance:** startup time, idle CPU, memory ceiling, frame time, API p95 latency.
- **Accessibility:** keyboard path, focus visible, contrast, screen reader names, text scaling ([[Accessibility as a Product Requirement]]).
- **Reliability:** survives restart / sleep-resume / service worker kill / server shutdown.
- **Security:** input validated server-side, no secrets logged, permissions unchanged.
- **Compatibility:** OS/browser/device versions, old save or settings files still load.

## Test-first prompts

```text
Write failing tests for AC1–AC3 only. Use the existing test project and patterns in <path>.
Run them and paste the output showing they fail for the right reason (assertion, not compile error).
Don't write any implementation yet.
```

```text
Now implement the smallest change that makes those tests pass. Don't edit the tests.
Run the fast tests, then the full suite. Paste both outputs.
```

```text
For each test you wrote, tell me in one line which behaviour it would catch breaking.
If a test would still pass with the feature deleted, rewrite it.
```

```text
Mutation check: temporarily break <function> (invert the condition / return early) and run the tests.
Which tests fail? Restore the code afterwards and show git diff is clean for that file.
```

```text
Characterisation tests: before refactoring <class>, write tests that record what it does today for
these inputs: <list>. Include odd results; mark them with a comment "current behaviour, not necessarily right".
```

Tests that test nothing are the most common AI test failure; see [[Reviewing AI-Generated Code Checklist]] and [[Mutation Testing and Code Coverage]].

## Worked example A: audio-switcher tray app feature

Context: a WPF tray app built on [[Template - WPF Tray Utility]] that applies a per-app volume profile when an app comes to the front (that template's worked example). Audio calls go through `IAudioAdjuster` (see [[Hotkeys, Audio, Input and RGB]] and [[Tray Utilities and Background Helpers Build Guide]]).

```markdown
## Feature: global hotkey to toggle the active app's profile
Type: feature   Size: one slice

### Goal
During a call or a video, the user presses a hotkey (default Ctrl+Alt+A) to switch the current app's
volume profile off and on without alt-tabbing.

### Context
- Spec: docs/SPEC.md §4.3 "Quick toggle"
- Code: src/TrayApp.Core/Rules/RuleEngine.cs (applies profiles), src/TrayApp/Services/HotkeyService.cs
  (exists, registers Ctrl+Alt+P for "pause all"), src/TrayApp.Native/AudioAdjuster*.cs
- Pattern to copy: the "pause all" hotkey (HotkeyService + PauseAllCommand)
- Notes: Tray Startup Single Instance and Hotkeys (RegisterHotKey, WM_HOTKEY)

### Acceptance criteria
- AC1: Given zoom.exe is in front with profile 80 applied and the default volume is 50,
  when the user presses the toggle hotkey, then the volume returns to 50 within 300 ms and the
  tray tooltip says "zoom.exe: profile off".
- AC2: Given the profile was toggled off, when the user presses the hotkey again,
  then the volume returns to 80 within 300 ms and the tooltip says "zoom.exe: profile on".
- AC3: Given no mapped app is in the foreground, when the hotkey is pressed,
  then nothing changes and a toast says "No app profile active" (at most once per 5 s).
- AC4 (error): If the hotkey is already registered by another app, then the app shows
  "Ctrl+Alt+A is in use; pick another in Settings" once at startup and keeps running.
- AC5: When zoom.exe exits while toggled off, the app shall forget the toggle state
  (next launch applies the profile normally).
- AC6: When the app exits for any reason, the app shall restore the default volume (existing
  undo log behaviour must cover the toggle).
- AC7 (non-functional): The toggle adds no polling; idle CPU stays under 1%.

### Boundaries
- May change: src/TrayApp.Core/Rules/, src/TrayApp/Services/HotkeyService.cs,
  src/TrayApp/ViewModels/SettingsViewModel.cs (hotkey picker), tests/TrayApp.Core.Tests/
- Must not change: IAudioAdjuster interface, settings.json existing keys (add "toggleHotkey" with
  schemaVersion bump + migration), src/TrayApp.Native/
- New dependencies: none
- Won't: per-app different hotkeys, hold-to-mute, on-screen overlay

### Constraints
- Toggle state lives in RuleEngine (Core), not in the view model
- Hotkey registration through the existing HotkeyService; UI thread only for WM_HOTKEY handling
- Use the existing IClock and IToastService fakes in tests

### Verification
- `dotnet test tests/TrayApp.Core.Tests --filter "FullyQualifiedName~QuickToggle"` then `dotnet test`
- `dotnet format --verify-no-changes`
- Manual: run with notepad.exe mapped as a fake app (profile 80); press Ctrl+Alt+A twice; watch
  the tooltip and the log line "Applied 50 to default output device"; then quit from the tray and confirm 50.

### Output I want
Plan first. Then failing tests for AC1–AC5 (AC6 by extending the existing UndoLog test; AC4 and AC7 manual).
At the end: diff stat, test and format output, what you could not verify.
```

The first test the agent should produce looks something like this:

Not run — check before use.
```csharp
// tests/TrayApp.Core.Tests/Rules/QuickToggleTests.cs  (xUnit v3; names follow the brief)
public sealed class QuickToggleTests
{
    private readonly FakeAudioAdjuster _audio = new() { Current = 50 };
    private readonly FakeToastService _toasts = new();
    private readonly FakeClock _clock = new(DateTimeOffset.Parse("2026-11-28T12:00:00Z"));

    private RuleEngine CreateSut() =>
        new(_audio, _toasts, _clock, NullLogger<RuleEngine>.Instance,
            rules: [new Rule("zoom.exe", Volume: 80)], defaultVolume: 50);

    [Fact, Trait("AC", "AC1")]
    public async Task Toggle_WhenProfileActive_RestoresDefaultVolume()
    {
        var sut = CreateSut();
        await sut.OnForegroundChangedAsync("zoom.exe", TestContext.Current.CancellationToken);
        Assert.Equal(80, _audio.Current);

        await sut.ToggleActiveProfileAsync(TestContext.Current.CancellationToken);

        Assert.Equal(50, _audio.Current);
        Assert.Equal("zoom.exe: profile off", sut.TooltipText);
    }

    [Fact, Trait("AC", "AC3")]
    public async Task Toggle_WithNoActiveApp_DoesNothingAndToastsOncePer5s()
    {
        var sut = CreateSut();

        await sut.ToggleActiveProfileAsync(TestContext.Current.CancellationToken);
        await sut.ToggleActiveProfileAsync(TestContext.Current.CancellationToken);
        _clock.Advance(TimeSpan.FromSeconds(6));
        await sut.ToggleActiveProfileAsync(TestContext.Current.CancellationToken);

        Assert.Equal(50, _audio.Current);
        Assert.Equal(2, _toasts.Shown.Count(t => t == "No app profile active"));
    }

    [Fact, Trait("AC", "AC5")]
    public async Task AppExit_ClearsToggleState_SoNextLaunchApplies()
    {
        var sut = CreateSut();
        await sut.OnForegroundChangedAsync("zoom.exe", TestContext.Current.CancellationToken);
        await sut.ToggleActiveProfileAsync(TestContext.Current.CancellationToken);

        await sut.OnProcessExitedAsync("zoom.exe", TestContext.Current.CancellationToken);
        await sut.OnForegroundChangedAsync("zoom.exe", TestContext.Current.CancellationToken);

        Assert.Equal(80, _audio.Current);
    }
}
```

`TestContext.Current.CancellationToken` is the xUnit v3 way to get a test cancellation token (**unverified** against your xUnit version). The fakes are assumed to exist already; if they don't, the plan should say so.

Review points specific to this feature: the WM_HOTKEY handler must not block the UI thread on the audio call; the toggle must go through the undo log (AC6); and no keyboard hook (`SetWindowsHookEx`) should be introduced, because `RegisterHotKey` is enough and low-level hooks look like keyloggers to antivirus and anti-cheat ([[Anti-Cheat Compatibility Checklist]], [[Antivirus False Positives]]).

## Worked example B: Roblox daily-reward streak

Context: strict Luau, Rojo, ProfileStore data, server-authoritative ([[Client-Server Architecture and Remote Security]], [[DataStores, Session Locking and ProfileStore]], [[Core Loops, Progression and Rewards]]).

```markdown
## Feature: daily reward with a 7-day streak
Type: feature   Size: one slice (server + minimal UI)

### Goal
Players can claim one reward per UTC day; claiming on consecutive days grows a streak up to day 7,
then it loops. Missing a day resets the streak to day 1.

### Context
- Spec: docs/SPEC.md §Retention "Daily rewards" (reward table there)
- Code: src/server/Data/ProfileService.luau (ProfileStore wrapper), src/server/Economy/Currency.luau,
  src/shared/Remotes.luau (remote definitions), src/client/UI/ (HUD)
- Pattern to copy: src/server/Codes/CodesService.luau (validated remote + data write + reply)

### Acceptance criteria
- AC1: Given a new player (no daily data), when they claim, then they get the day-1 reward,
  streak = 1 and lastClaimDay = today's UTC day number.
- AC2: Given lastClaimDay = yesterday and streak = 3, when they claim, then they get the day-4 reward
  and streak = 4.
- AC3: Given lastClaimDay = today, when they claim again, then nothing is awarded and the server
  replies { ok = false, reason = "AlreadyClaimed", nextClaimIn = <seconds to next UTC midnight> }.
- AC4: Given lastClaimDay is 2 or more days ago, when they claim, then the streak resets to 1 and
  they get the day-1 reward.
- AC5: Given streak = 7 and lastClaimDay = yesterday, when they claim, then streak = 1 (loop) and
  they get the day-1 reward. (Reward table index wraps.)
- AC6 (security): If a client fires the claim remote more than 3 times in 10 s, then extra calls are
  ignored without touching data, and the server logs a warning once per player per minute.
- AC7 (security): The client sends no arguments; any arguments are ignored. Reward values come only
  from the server reward table.
- AC8 (data): When a player claims and immediately leaves, the reward and streak are saved
  (profile write before reply; BindToClose path covered).

### Boundaries
- May change: src/server/Daily/ (new), src/shared/Remotes.luau (add ClaimDaily), src/shared/Types.luau,
  src/client/UI/DailyButton.luau (new), default.project.json if a new folder needs mapping, tests/Daily.spec.luau
- Must not change: profile template keys other than adding `daily = { streak = 0, lastClaimDay = -1 }`
  (with a migration for existing profiles), Currency.luau API
- New packages: none
- Won't: paid streak restores, notifications, calendar UI with all 7 days (next slice)

### Constraints
- --!strict; types exported from Types.luau
- Day number = math.floor(os.time() / 86400) computed on the SERVER only
- Inject the clock (a `now: () -> number` parameter) so tests can fake days
- RemoteFunction is acceptable here because the server replies; never InvokeClient

### Verification
- `selene src`, `stylua --check src`, `luau-lsp analyze` (flags per CLAUDE.md)
- Specs: tests/Daily.spec.luau via <TestEZ | Jest-Lua> run in Studio
- Manual: Studio play test with 2 clients; claim on one; fake tomorrow with the dev command
  `/dailyfake +1` (server-only, Studio-only); claim again; leave and rejoin; check balance and streak.

### Output I want
Plan first, including the profile migration. Then specs for AC1–AC7 (pure DailyService with injected
clock and an in-memory profile table), then the code. Paste the spec output and the play-test log.
```

The core the agent should end up with (a pure module, so specs can run without DataStores):

Not run — check before use.
```lua
--!strict
-- src/server/Daily/DailyRules.luau : pure logic, no Roblox services
local DailyRules = {}

export type DailyData = { streak: number, lastClaimDay: number }
export type ClaimResult =
	{ ok: true, rewardIndex: number, streak: number }
	| { ok: false, reason: "AlreadyClaimed", nextClaimIn: number }

local SECONDS_PER_DAY = 86400
local MAX_STREAK = 7

function DailyRules.dayNumber(now: number): number
	return math.floor(now / SECONDS_PER_DAY)
end

function DailyRules.claim(data: DailyData, now: number): (ClaimResult, DailyData)
	local today = DailyRules.dayNumber(now)
	if data.lastClaimDay == today then
		local nextMidnight = (today + 1) * SECONDS_PER_DAY
		return { ok = false, reason = "AlreadyClaimed", nextClaimIn = nextMidnight - now }, data
	end

	local streak: number
	if data.lastClaimDay == today - 1 and data.streak < MAX_STREAK then
		streak = data.streak + 1
	else
		streak = 1 -- first claim, missed day(s), or loop after day 7
	end

	return { ok = true, rewardIndex = streak, streak = streak }, { streak = streak, lastClaimDay = today }
end

return DailyRules
```

Not run — check before use.
```lua
-- tests/Daily.spec.luau (TestEZ style; adapt to Jest-Lua if that's what the repo uses)
return function()
	local DailyRules = require(game.ServerScriptService.Daily.DailyRules)
	local DAY = 86400
	local T0 = 20_000 * DAY + 3600 -- 01:00 UTC on day 20000

	it("AC1: first claim gives day 1", function()
		local result, data = DailyRules.claim({ streak = 0, lastClaimDay = -1 }, T0)
		expect(result.ok).to.equal(true)
		expect(data.streak).to.equal(1)
		expect(data.lastClaimDay).to.equal(20_000)
	end)

	it("AC2: consecutive day grows the streak", function()
		local _, data = DailyRules.claim({ streak = 3, lastClaimDay = 19_999 }, T0)
		expect(data.streak).to.equal(4)
	end)

	it("AC3: second claim same day is refused with time to midnight", function()
		local result, data = DailyRules.claim({ streak = 2, lastClaimDay = 20_000 }, T0)
		expect(result.ok).to.equal(false)
		expect((result :: any).nextClaimIn).to.equal(DAY - 3600)
		expect(data.streak).to.equal(2)
	end)

	it("AC4: missing a day resets", function()
		local _, data = DailyRules.claim({ streak = 5, lastClaimDay = 19_998 }, T0)
		expect(data.streak).to.equal(1)
	end)

	it("AC5: day 7 loops to day 1", function()
		local _, data = DailyRules.claim({ streak = 7, lastClaimDay = 19_999 }, T0)
		expect(data.streak).to.equal(1)
	end)
end
```

AC6–AC8 live in the service layer (rate limiter, remote handler, profile write) and are checked in the play test plus a spec with a fake profile. Review points: the handler must ignore all client arguments, write to the profile before replying, and never award from a client-supplied value. The `/dailyfake` dev command must be gated to Studio (`RunService:IsStudio()`) so it can't ship as a live cheat. Testing patterns: [[Testing Roblox Games]].

## Worked example C: SaaS web app bug report

A bug brief for an example Next.js SaaS app, written so an agent can reproduce before fixing (Template 2 filled in).

Not run — check before use.
```markdown
## Bug: invoices page shows another team's invoice after switching teams

**Seen:** 2026-11-27 on production, Chrome 142, user in two teams.
**Steps:** 1. Sign in as a user in Team A and Team B. 2. Open /billing/invoices for Team A.
3. Switch to Team B with the team picker. 4. The list still shows Team A's invoices until a hard refresh.
**Expected:** after switching, only Team B's invoices show, with no flash of Team A's data.
**Actual:** Team A's list stays; clicking an invoice opens it (data leak across teams).
**Evidence:** screenshot attached (team names blurred); server logs show the request had teamId=A after the switch.

**Context:** app/(app)/billing/invoices/page.tsx, lib/queries/invoices.ts (TanStack Query key is ["invoices"]),
lib/auth/team.ts (current team from cookie).

**Acceptance criteria**
- Given a user switches from Team A to Team B, when the invoices page renders, then no Team A invoice is visible at any point.
- Given a user requests /billing/invoices/{id} for an invoice of a team they're not currently in, then the server returns 404.
- The query key includes the team id.

**Rules:** Reproduce first with a failing test (Vitest for the query key, Playwright for the switch).
The server-side 404 is the real fix; the cache key is the UX fix. Don't change the team picker UI.
**Done when:** both tests fail before and pass after; `pnpm test` and `pnpm build` are green.
```
Note the two layers: the cache bug is what the user saw, but the missing server-side check is the security bug — the brief says which one is the real fix so the agent doesn't stop at the cosmetic one.

## Worked example D: discord.py slash command brief

```markdown
## Feature: /remind command

### Goal
Users can set a one-off reminder in a server channel.

### Context
- Bot built from Notes/AI Build Kit/Template - discord.py Bot.md; copy the pattern in src/guildkit/cogs/tags.py
- Error handling: GuildKitTree.on_error (do not add try/except in commands for user errors; raise a domain error)
- Time rules: store UTC ISO 8601; show times with discord.utils.format_dt(..., "R")

### Acceptance criteria
- AC1: Given `/remind in:90m text:"stand-up"`, when sent, then the bot replies ephemerally "I'll remind you <relative time>" and stores a row with due_at = now + 90 min (UTC)
- AC2: Given `in:45d`, then the reply is an ephemeral error "Reminders can be at most 30 days ahead" and nothing is stored
- AC3: Given a due reminder, when the background loop runs, then the bot posts in the original channel mentioning only the requester (AllowedMentions(users=True)), and marks it sent
- AC4: Given the channel was deleted, then the reminder is marked sent and a warning is logged; no retry loop
- AC5: The duration parser has unit tests for 10m, 2h, 1d, 90m, "abc", "0m", "31d"

### Boundaries
- Files: new cogs/reminders.py, db.py additions, tests/test_reminders.py, EXTENSIONS entry
- No new dependencies; no privileged intents

### Verification
- uv run ruff check . && uv run mypy && uv run pytest -q (paste output)
- Dev guild run: screenshot of AC1 and AC2 replies

### Plan first
Reply with a plan (schema change, loop design, test list) before writing code.
```

## Follow-up prompts when it drifts

| Situation | Prompt |
|---|---|
| Plan too big | "Cut this to the smallest slice that satisfies AC1 and AC2. Everything else goes in 'Later'." |
| Extra abstractions | "Remove any interface, factory or base class used only once. Same tests must pass." |
| New dependency appeared | "Remove <pkg>. Do it with the standard library or existing deps; if impossible, explain why." |
| "Done" without proof | "Paste the exact commands you ran and their last 20 lines of output." |
| Touching other files | "Revert changes outside <folders> (`git restore <paths>`) and redo within the boundaries." |
| Unclear root cause | "Stop fixing. List three hypotheses and the log line or test that would prove each." |
| Copied-looking code | "Where did this block come from? If from a library or repo, name it and its licence." |
| Tests look weak | "For each test, what bug would make it fail? Rewrite any that wouldn't fail if the feature were deleted." |

## What great looks like
- [ ] The brief fits on one screen and answers the six questions: goal, context links, numbered acceptance criteria, boundaries, verification commands, plan first.
- [ ] Each AC is testable (Given/When/Then or EARS) and at least one covers an error or edge case.
- [ ] Context points to a file to copy, not paragraphs of conventions.
- [ ] Boundaries name files, banned shortcuts (`--force`, suppressions) and dependencies policy.
- [ ] Verification lists exact commands and the evidence wanted back (output, screenshots at sizes).
- [ ] The right template for the work type is used (feature, bug, refactor, spike, UI, upgrade, polish, performance, security).
- [ ] The returned work is checked against each AC by number.

## Common AI mistakes

These are mistakes AI makes when *writing* briefs or acceptance criteria for itself or another agent:

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Vague ACs ("works well", "is fast", "looks modern") | Untestable; agent declares success | Numbers, states and observable outcomes |
| Only happy-path ACs | Error handling skipped | At least one error/edge AC per brief |
| ACs that describe implementation ("use a Map") | Locks in a design without reason | Describe behaviour; put constraints in Boundaries |
| No verification commands | "Done" without evidence | Exact commands and the output wanted |
| Missing versions in context | Code for the wrong major | Name framework/SDK versions |
| Briefs that bundle three features | Huge diffs, partial completion | One feature per brief |
| UI briefs without sizes and states | Breaks on small screens; missing states | Sizes, states, tokens, references |
| Not saying "plan first" | Edits start before the approach is agreed | End with "reply with a plan" |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Brief says "add X" with no ACs | Write at least 3 ACs including an error case before starting |
| ACs written after the code | They'll describe what was built, not what was needed. ACs first |
| Bug "fixed" without a repro | Demand a failing test or repro script first |
| Refactor changes behaviour quietly | Characterisation tests first; "behaviour must not change" in the brief |
| Spike code merged into src | Spikes live in `spikes/` or a worktree; rebuild properly after |
| UI brief without states | List states; otherwise only the default state gets built |
| Screenshot with secrets or personal data in it | Crop or blur before pasting |
| Same brief reused with stale paths | Update the Context section each time |
| One brief covering 5 features | Split into slices, one per session |
| Accepting "tests pass" from the writer session | Run them yourself or via the Stop hook |
| Fixing the symptom a user saw and missing the server-side cause | Ask "what would stop this if the UI were bypassed?" in every bug brief ([[#Worked example C: SaaS web app bug report]]) |

## FAQ

**How long should a brief be?** As short as it can be while still listing context files, acceptance criteria and "done when". Most feature briefs fit in 20–40 lines; if it's longer, split the feature.

**Given/When/Then or EARS?** Given/When/Then for behaviour you'll turn into tests; EARS ("When X, the system shall Y") for constraints and rules. Mixing both in one brief is fine.

**How many acceptance criteria per task?** Three to seven, including at least one error or edge case. More than ten usually means the task should be two tasks.

**Should I tell the agent which files to change?** Name the files you know matter and the ones it must not touch; let it find the rest in the explore step. Over-specifying blocks good solutions.

**What if I don't know the cause of a bug?** Say so, give the repro and evidence, and ask for a failing test before any fix. That's what Template 2 is for.

**Can the agent write the acceptance criteria for me?** It can draft them from a one-line idea, but you must edit and approve them before code starts — otherwise they describe what it plans to build, not what you need.

**Do screenshots help?** Yes for UI changes and visual bugs; crop to the relevant area and blur personal data. Pair them with the expected state in words.

**How do I brief work on a Roblox game?** Same templates; name the server/client split, the remotes involved and the data fields, and add an exploit case to the ACs (see [[#Worked example B: Roblox daily-reward streak]]).
**Which template for a framework upgrade?** Template 6: it forces the agent to read the official migration guide and run the codemod first, and bans shortcut fixes.

**How do I brief a polish pass?** Template 7 with the platform section of [[Premium UI Polish Pass - Checklist per Platform]] as acceptance criteria.

## Unverified / changes fast

- xUnit v3 `TestContext.Current.CancellationToken`, TestEZ vs Jest-Lua APIs, and luau-lsp flags are from general knowledge (**unverified**); match whatever the repo already uses.
- Screenshot paste shortcuts (`Alt+V` on Windows) were read from the common-workflows docs on 2026-11-28 and may change.
- The example class and file names (`RuleEngine`, `HotkeyService`, `DailyRules`) are illustrative, not from a real repo.
- EARS pattern names follow the commonly published set (Mavin et al.); the wording here is this note's own.
- Template 6's SvelteKit 3 grep patterns reflect the 2026-12-01 build check of [[Template - SvelteKit 3 App]].

## Real-world references

- [[Screen Blueprints - Common App and Web Screens]] — what a screen should contain, for UI briefs.
- [[UI Component Behaviour Specs - Inputs and Selection]] — exact behaviour to cite in UI acceptance criteria.
- [[Standards, RFCs and Specs Every App Developer Meets]] — specs to reference when ACs depend on a standard.
- Claude Code common workflows — https://code.claude.com/docs/en/common-workflows
- Cucumber Gherkin reference (Given/When/Then syntax) — https://cucumber.io/docs/gherkin/reference/
- GitHub issue forms (structured bug reports) — https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms

## Sources

- https://code.claude.com/docs/en/common-workflows — screenshots and images in prompts, prompt recipes for bugs, refactors and tests (checked 2026-11-28)
- https://code.claude.com/docs/en/best-practices — give a verification target, plan first (checked 2026-11-27 via [[AI Coding Assistant Workflow]])
- https://code.claude.com/docs/en/costs — specific prompts reduce wasted reads; give verification targets (checked 2026-11-28)
- EARS (Easy Approach to Requirements Syntax), Mavin et al., IEEE RE 2009 — pattern set (not re-checked 2026-11-28)
- [[Template - discord.py Bot]] (2026-12-01) for worked example D's file names and error-handling pattern.

## Related

- [[CLAUDE.md and AGENTS.md Templates per Project Type]] · [[Agentic Coding Workflow - Plan, Build, Verify]] · [[Reviewing AI-Generated Code Checklist]] · [[Definition of Done Checklists per App Type]] · [[Giving AI the Right Context]]
- [[Writing Specs for AI Coding Agents]] · [[Working with AI Coding Assistants]] · [[One-Page Spec Template]] · [[MVP Scoping and Estimation]]
- [[Solo Developer Testing Strategy]] · [[Unit Testing in .NET]] · [[Testing Roblox Games]] · [[Refactoring Legacy Code Safely]] · [[Debugging Techniques]]
