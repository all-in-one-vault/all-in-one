---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, anti-patterns]
source: claude-chat
cssclasses: [sec-architecture]
type: checklist
summary: "A tickable list of the architecture anti-patterns that hurt small apps and games (structure, state, async, errors, data, UI/MVVM, config, plugins, dependencies, games/Roblox, AI-generated code), each with the symptom you notice, the fix and the note with details, plus a triage flowchart, a scoring method and a ten-minute pre-merge review."
use-when: ["a codebase feels sticky or fragile and you don't know where to start", "reviewing your own PR or an AI assistant's output before merging", "doing a pre-release architecture health check", "deciding which three things to refactor next"]
stack: [csharp, dotnet, wpf, typescript, luau, python]
level: intermediate
---

# Architecture Anti-Patterns Checklist

> [!summary] TL;DR
> - Most architecture pain in small apps comes from a handful of repeat offenders: **god classes, IO in the rules, boolean soup, sync-over-async, swallowed exceptions, and over-engineering**.
> - Use the list: tick what applies, score each by **pain × frequency of change**, and fix the **top three** only. Refactor where you're about to work.
> - Over-engineering is an anti-pattern too: interfaces, layers, mediators and templates must earn their place.
> - Run the **ten-minute review** at the bottom before every merge, including merges of AI-generated code.
> - Record any big fix or decision as an ADR ([[Architecture Decision Records]]).

## Use this note when

- Something "feels hard to change" and you want a concrete diagnosis.
- You're reviewing a change before merging, especially one written by an AI assistant.
- **Read instead:** the linked note for each fix; [[Refactoring Legacy Code Safely]] for *how* to fix safely; [[Code Review for a Solo Developer]] for the general review habit; [[Security Code Review Checklist - Apps That Hold Secrets]] for security-specific review; tech-debt prioritisation is in [[Prioritisation Frameworks]].

Use this list for a quick self-review before a release, before a big feature, or when a codebase starts to feel "sticky". Each item gives the **symptom** you'll notice, the **fix**, and the note with the details.

```mermaid
flowchart TD
    S[Something feels hard to change] --> Q1{Touching one feature<br/>edits many files across layers?}
    Q1 -- yes --> A1[Layer-first structure / god class<br/>→ feature folders, extract services]
    Q1 -- no --> Q2{Can't test without UI, disk or network?}
    Q2 -- yes --> A2[Missing ports/seams<br/>→ adapters, inject TimeProvider/IO]
    Q2 -- no --> Q3{Bugs appear only under timing/load?}
    Q3 -- yes --> A3[Concurrency anti-patterns<br/>→ see async section below]
    Q3 -- no --> Q4{Nobody knows what happens on click?}
    Q4 -- yes --> A4[Event spaghetti<br/>→ commands vs events, document subscribers]
    Q4 -- no --> A5[Check dependencies, config and flags sections]
```

## How to score and pick

For each ticked item, score **pain (1–3)** × **how often you change that area (1–3)**. Fix the three highest scores. An ugly module nobody touches scores low and can stay ugly.

| Score | Action |
|---|---|
| 7–9 | Fix before the next feature in that area |
| 4–6 | Fix when you next touch it (sprout/wrap first) |
| 1–3 | Leave it; note it in the backlog |

## Structure

- [ ] **God class / god code-behind.** `MainWindow.xaml.cs` or `AppManager` is over 1,000 lines and changes in every commit. *Fix:* characterize, then extract services and view models panel by panel. See [[Refactoring Legacy Code Safely]].
- [ ] **Big ball of mud.** No visible module boundaries, and everything references everything. *Fix:* split into Core, Adapters and App, and add architecture tests. See [[Architecture Styles for Small Apps]] and [[Modularity and Dependency Management]].
- [ ] **Business rules depend on the database or UI.** Core references EF Core, WPF or `HttpClient`. *Fix:* move the interface into Core and the implementation into an adapter. See [[SOLID and Clean Code in CSharp]].
- [ ] **Interface for every class.** `IFooService` with one implementation and no fake in tests. *Fix:* delete the interface, and add it back when a second implementation appears.
- [ ] **Lasagna layers.** Controller, service, manager, repository and DAO for a settings toggle. *Fix:* collapse into a single use-case class.
- [ ] **Enterprise template cargo-culting.** CQRS, mediator, AutoMapper and four projects in a small utility. *Fix:* plain classes, and write an ADR on what you actually need.
- [ ] **Service locator.** `App.Services.GetService<T>()` scattered through classes. *Fix:* constructor injection, so only the composition root resolves services ([[MVVM and Dependency Injection]]).
- [ ] **Static mutable singletons.** `Settings.Current.X = ...` from anywhere. *Fix:* inject `IOptionsMonitor<T>` or a settings service, and keep statics immutable.
- [ ] **One model for everything.** The same class is the JSON DTO, the domain entity *and* the bound view model. *Fix:* separate types at the boundaries. Mapping by hand is fine ([[Domain Modelling for Apps]]).
- [ ] **Speculative generality.** Plugin points, generic repositories and "engine" layers nobody uses. *Fix:* YAGNI. Delete them.
- [ ] **Helpers/Utils dumping ground.** `Helpers.cs` with 60 unrelated static methods. *Fix:* move each helper next to its only caller, or into a named, cohesive class.
- [ ] **Shotgun surgery.** One conceptual change (add an export format) edits 9 files. *Fix:* Strategy/keyed services so the change is one new class ([[Design Patterns That Matter in Apps]]).
- [ ] **Circular namespace dependencies** inside a project. *Fix:* architecture test, then extract the shared piece.

Not run — check before use.
```csharp
// Smell: service locator + static singleton in one line
var volume = App.Services.GetRequiredService<IAudioEndpoints>().GetVolume(Settings.Current.DeviceIndex);

// Fix: dependencies in the constructor, settings via options
public sealed class VolumeReader(IAudioEndpoints audio, IOptionsMonitor<AudioSettings> settings)
{
    public int Read() => audio.GetVolume(settings.CurrentValue.DeviceIndex);
}
```

## Domain and data

- [ ] **Anaemic model in a rule-heavy area.** Note-sync merge or licence logic spread across five services operating on property bags. *Fix:* put the behaviour and invariants on the types ([[Domain Modelling for Apps]]).
- [ ] **Primitive obsession.** `string` for process names, profile IDs and file paths, swapped by mistake. *Fix:* value objects (`ProcessName`, `ProfileId`).
- [ ] **Invariants checked in the UI only.** Volume 0–100 validated by the slider, but the JSON import accepts 400. *Fix:* validate in the domain constructor or factory.
- [ ] **Unversioned persisted data.** Settings or save files without a schema version. *Fix:* `SchemaVersion` + migrations ([[Configuration and Feature Flags]], [[Local Data Storage and Encryption]]).
- [ ] **Non-atomic writes** of user data (write in place). *Fix:* write temp file, flush, replace.
- [ ] **Generic repository** (`IRepository<T>` with 12 methods) over a store that only needs 3 queries. *Fix:* a port shaped for the use cases.

## State and flow

- [ ] **Boolean soup.** `_isConnecting && !_hasError && _retrying`. *Fix:* an explicit state machine ([[State Machines for Apps and Games]]).
- [ ] **Event spaghetti.** Events trigger events, and there's no list of subscribers. *Fix:* separate commands from events, isolate handlers, document publishers and subscribers ([[Event-Driven Design Inside an App]]).
- [ ] **Event-handler leaks.** View models stay alive after their window closes. *Fix:* disposable subscriptions or weak messengers.
- [ ] **Undo bolted on later**, done by diffing the UI. *Fix:* command objects or memento snapshots ([[Undo Redo and Command History]]).
- [ ] **State duplicated in several places** (the selected profile stored in three view models). *Fix:* one owner/store, others observe ([[App State Management and Unidirectional Data Flow]]).
- [ ] **Safety-critical steps as event subscribers** (key wiping "because someone subscribed"). *Fix:* direct calls.

## Async and concurrency

- [ ] **Sync-over-async** (`.Result`, `.Wait()`) on the UI thread, which deadlocks or freezes. *Fix:* async all the way up ([[Concurrency Models - .NET, TypeScript, Python and Luau]]).
- [ ] **`async void`** outside event handlers, or handlers without try/catch. *Fix:* `AsyncRelayCommand`, or catch and log.
- [ ] **Fire-and-forget without observation.** *Fix:* a `.Forget(log)` helper or a hosted queue.
- [ ] **No `CancellationToken`** on long operations, so close and quit hang. *Fix:* pass tokens down and wire them to the lifetime.
- [ ] **Unbounded queues** that grow memory under bursts. *Fix:* bounded channels with a chosen `FullMode`.
- [ ] **Locks held across IO,** or `lock` worked around with `.Result`. *Fix:* `SemaphoreSlim`, or an actor that owns the state.
- [ ] **Overlapping timer ticks.** *Fix:* `PeriodicTimer`.
- [ ] **UI objects touched from pool threads.** *Fix:* marshal via `Dispatcher`/`DispatcherQueue`.
- [ ] **Stale async results** applied after the user moved on (old search results overwrite new ones). *Fix:* cancel previous work, or tag requests with a generation number.

## Errors and resilience

- [ ] **Swallowed exceptions** (`catch { }`). *Fix:* catch narrowly with `when` filters, and catch everything only at boundaries, with logging ([[Error Handling Result Types and Resilience]]).
- [ ] **Exceptions for expected outcomes** such as a wrong password. *Fix:* `Result<T>` or a union.
- [ ] **Retrying non-idempotent calls,** for example POST activation retried automatically. *Fix:* `DisableForUnsafeHttpMethods()` and idempotency keys.
- [ ] **No overall timeout,** so retries keep the user waiting forever. *Fix:* total timeout outermost, retry inside.
- [ ] **Stack traces shown to users,** or secrets in logs. *Fix:* friendly messages, "Copy details", and scrubbed logs.
- [ ] **Stacked resilience handlers** multiplying retries. *Fix:* one handler per `HttpClient`.
- [ ] **No global exception handlers**, so crashes vanish. *Fix:* UI-thread, AppDomain and unobserved-task handlers plus crash reporting ([[Desktop Testing Crash Reporting and CI]]).

## UI and MVVM

- [ ] **Logic in code-behind** beyond view-only concerns (focus, animation). *Fix:* view models + commands ([[MVVM and Dependency Injection]]).
- [ ] **View models that new up windows or call `MessageBox.Show`.** *Fix:* dialog and navigation services behind interfaces.
- [ ] **View models that reference `System.Windows` types** (`Visibility`, `Brush`). *Fix:* bools/enums + converters, so they're testable ([[Testing MVVM View Models]]).
- [ ] **Giant "MainViewModel"** owning every feature. *Fix:* one view model per feature/panel, composed.
- [ ] **Binding errors ignored** in the Output window. *Fix:* treat binding errors as bugs; use compiled bindings where available.

## Configuration, flags and plugins

- [ ] **Magic config strings** (`config["Api:Url"]` everywhere). *Fix:* typed options with `ValidateOnStart` ([[Configuration and Feature Flags]]).
- [ ] **Secrets in `appsettings.json`.** *Fix:* keep them out of the client, and use DPAPI for user tokens ([[Local Data Storage and Encryption]]).
- [ ] **Paid features gated by flags or config files.** *Fix:* entitlements from the signed licence ([[Licensing and Anti-Piracy]]).
- [ ] **Immortal feature flags.** *Fix:* an expiry date per flag, and delete the flag together with its dead path.
- [ ] **Unsigned remote flag or update files.** *Fix:* sign them and verify before caching ([[Secure Auto-Update and Supply-Chain Safety]]).
- [ ] **Untrusted in-process plugins,** especially near secrets. *Fix:* scripting with limits, or out-of-process plugins ([[Plugin and Extension Architectures]]).
- [ ] **No plugin or API versioning.** *Fix:* `ApiVersion` plus manifest minimums, and package validation ([[Designing APIs and SDKs]]).
- [ ] **Local HTTP API without token and Origin check.** *Fix:* loopback + per-install token + Origin validation, or named pipes.

## Dependencies and process

- [ ] **Unvetted packages,** with no check of licence, maintenance or transitive size. *Fix:* the package checklist in [[Modularity and Dependency Management]].
- [ ] **Version drift** across projects, and no lock file. *Fix:* central package management plus lock files.
- [ ] **Ignored NuGet Audit warnings.** *Fix:* fail the build on moderate+ advisories.
- [ ] **Vendor SDK types leaking everywhere.** *Fix:* an adapter and a null object.
- [ ] **Big-bang rewrite in progress** for months with nothing shipped. *Fix:* strangler fig or branch by abstraction ([[Refactoring Legacy Code Safely]]).
- [ ] **Refactor and behaviour change in the same commit.** *Fix:* separate commits.
- [ ] **Decisions only in your head.** *Fix:* ADRs.

## Games and Roblox

- [ ] **Allocation and DI in the frame loop** (LINQ, `new` per frame, interface dispatch in hot paths). *Fix:* plain arrays/structs, pooling; abstraction at the edges ([[Game Architecture - Loop, Systems and ECS]], [[Performance and Profiling in Engines]]).
- [ ] **Variable timestep physics** causing different behaviour at different frame rates. *Fix:* fixed timestep with interpolation ([[Game Programming Patterns]]).
- [ ] **Client-authoritative game logic** in Roblox (the client tells the server how many coins it has). *Fix:* server owns state; remotes carry intents, validated on the server ([[Client-Server Architecture and Remote Security]]).
- [ ] **One giant server Script** with every system. *Fix:* services/modules with clear start order ([[Frameworks and Libraries]]).
- [ ] **DataStore calls scattered across scripts.** *Fix:* one data service with session locking ([[DataStores, Session Locking and ProfileStore]]).
- [ ] **Connections never disconnected** on player leave or object destroy. *Fix:* a cleanup helper (Trove/Maid-style) per object.

## AI-generated code smells

Watch for these when merging assistant output ([[Working with AI Coding Assistants]]):

- [ ] **Invented APIs** (methods that don't exist in the package version you use). *Fix:* compile and run; check the docs.
- [ ] **New dependency added silently** to solve a small problem. *Fix:* reject unless vetted.
- [ ] **Interfaces and layers added "for clean architecture"** with one implementation. *Fix:* delete.
- [ ] **Broad `catch (Exception)` added to "make it robust"**. *Fix:* narrow catches or boundary handlers only.
- [ ] **Behaviour changes hidden in a "refactor"** (a removed `else`, changed default). *Fix:* diff review; characterization tests.
- [ ] **ADR contradicted** (MediatR re-added, in-process plugins where an ADR banned them). *Fix:* point the assistant at `docs/adr/`.
- [ ] **Parallel structure invented.** A new `services/` or `lib/` folder appears next to the existing `features/`, holding code that belongs in a feature. *Fix:* reject; move code into the owning feature.
- [ ] **Duplicate of an existing helper** (`formatCurrency` written again in a new file because the agent did not search). *Fix:* ask the agent to search for an existing function before writing one; delete the duplicate.
- [ ] **Tests changed to match the new behaviour** rather than the code fixed to pass the old tests. *Fix:* review test diffs first; a changed assertion needs a reason in the PR.
- [ ] **TODO stubs presented as done** (`// TODO: implement retry`, `pass`, `throw new NotImplementedException()`). *Fix:* grep the diff for `TODO`, `NotImplemented`, `pass  #`, `...` before merging.
- [ ] **Silent fallbacks** (`?? 0`, `or {}`, `catch { return [] }`) that turn a bug into wrong data. *Fix:* fail loudly at the boundary, or return a typed error.

## TypeScript, web and Node anti-patterns

- [ ] **Server code imported into the client bundle** (a DB client or secret-reading module reachable from a client component). *Fix:* `import "server-only"` in server modules; boundary rule in [[Modularity and Dependency Management]].
- [ ] **Data fetching in `useEffect` chains** with loading booleans in every component. *Fix:* one data layer (server components or TanStack Query) per [[Data Fetching and State on the Web]].
- [ ] **Global store for server data** (copying API responses into Redux/Zustand and keeping them in sync by hand). *Fix:* server-state cache for server data, store only for client UI state ([[App State Management and Unidirectional Data Flow]]).
- [ ] **`any` and non-null assertions (`!`) at boundaries.** Unvalidated JSON flows into the app typed as whatever the developer hoped. *Fix:* parse with a schema (Zod, Valibot) at the edge; `unknown` until parsed.
- [ ] **Business rules inside route handlers or React components.** *Fix:* plain functions in `features/<x>/` called by the handler; test those.
- [ ] **Environment variables read all over the code** (`process.env.X` in 40 files). *Fix:* one validated config module ([[Configuration and Feature Flags]]).
- [ ] **Floating promises** (calls without `await` or `.catch`) that lose errors. *Fix:* `@typescript-eslint/no-floating-promises`.
- [ ] **One giant barrel** (`src/index.ts` re-exporting everything) causing cycles and slow builds. *Fix:* per-feature entry files with named exports.

## Python anti-patterns (bots, CLIs, scripts, back ends)

- [ ] **Work at import time** (connecting to the DB, reading env, starting threads when a module is imported). *Fix:* a `main()` / factory that the entry point calls; imports must be side-effect free.
- [ ] **Bare `except:` or `except Exception: pass`.** *Fix:* catch specific exceptions; log and re-raise at boundaries.
- [ ] **Mutable default arguments** (`def add(item, items=[])`). *Fix:* `items: list | None = None`.
- [ ] **Module-level mutable globals as state** (a dict of user sessions in `bot.py`). *Fix:* a class instance created in `main()` and passed in.
- [ ] **Dicts everywhere instead of types.** *Fix:* `dataclass` / `pydantic` models at boundaries; type hints checked by mypy or pyright.
- [ ] **Blocking calls inside `async` code** (`requests.get`, `time.sleep` in a discord.py or FastAPI handler) freezing the event loop. *Fix:* async clients (`httpx.AsyncClient`, `asyncio.sleep`) or `asyncio.to_thread` ([[Concurrency Models - .NET, TypeScript, Python and Luau]] has the cross-language table).

## Discord bot anti-patterns

- [ ] **Business logic inside command handlers.** The same rule then gets rewritten for buttons, scheduled jobs and the dashboard. *Fix:* handler parses → calls a service → renders ([[Discord Bot Architecture and Scaling]]).
- [ ] **Slow work before acknowledging the interaction,** so Discord shows "The application did not respond" (interactions must be answered within about 3 seconds). *Fix:* defer first, then edit the reply ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).
- [ ] **In-memory state that dies on restart** (cooldowns, giveaways, reminders in a `Map`). *Fix:* persist anything that must survive a deploy; rebuild timers from the database on start.
- [ ] **Per-guild settings read from the database on every message.** *Fix:* cache with explicit invalidation on change ([[Caching Architecture for Desktop Apps]]).
- [ ] **Permission checks only in the UI** (hidden button, but the handler does not re-check). *Fix:* check permissions in the handler every time ([[Discord Bot Security, Permissions and Abuse Prevention]]).

## Mobile app anti-patterns

- [ ] **Screens call `fetch` and storage directly.** Offline, retries and caching then have no single home. *Fix:* feature data modules/hooks.
- [ ] **Navigation state used as data storage** (passing whole objects through route params). *Fix:* pass IDs; load from the store or cache.
- [ ] **No plan for the app being killed** mid-flow (unsent form lost, half-applied sync). *Fix:* persist drafts; outbox for writes ([[Offline-first and Sync]]).
- [ ] **Feature flags fetched on every screen** with no default. *Fix:* load once at start with cached last-known values and safe defaults.

## Finding smells automatically

Many items above can be found with a grep before a human or AI reviewer reads anything. This script prints counts per smell per file so the scoring step starts from data.

Not run — check before use.
```python
#!/usr/bin/env python3
"""smell_scan.py — rough architecture smell counts. Usage: python smell_scan.py src
Patterns are deliberately simple: treat hits as leads to inspect, not verdicts."""
import pathlib
import re
import sys
from collections import Counter

SMELLS: dict[str, list[tuple[str, re.Pattern[str]]]] = {
    ".cs": [
        ("sync-over-async", re.compile(r"\.(Result|Wait\(\))\b")),
        ("async-void", re.compile(r"\basync\s+void\s+(?!On[A-Z])\w+\(")),
        ("empty-catch", re.compile(r"catch\s*(\([^)]*\))?\s*\{\s*\}")),
        ("service-locator", re.compile(r"\.GetRequiredService<|\.GetService<")),
        ("static-mutable", re.compile(r"public\s+static\s+(?!readonly|class|async|void|\w+\s+\w+\()[\w<>?,\s]+\s+\w+\s*[;{=]")),
    ],
    ".ts": [
        ("any", re.compile(r":\s*any\b|as\s+any\b")),
        ("env-read", re.compile(r"process\.env\.")),
        ("empty-catch", re.compile(r"catch\s*(\([^)]*\))?\s*\{\s*\}")),
        ("todo", re.compile(r"TODO|FIXME")),
    ],
    ".py": [
        ("bare-except", re.compile(r"^\s*except\s*:", re.MULTILINE)),
        ("except-pass", re.compile(r"except[^:]*:\s*\n\s*pass\b")),
        ("mutable-default", re.compile(r"def \w+\([^)]*=\s*(\[\]|\{\})")),
        ("blocking-in-async", re.compile(r"(time\.sleep|requests\.(get|post))\(")),
    ],
    ".luau": [
        ("deprecated-wait", re.compile(r"(?<![\w.])wait\(")),
        ("polling-loop", re.compile(r"while\s+true\s+do")),
        ("client-trust", re.compile(r"OnServerEvent:Connect\(function\(\s*\w+\s*,\s*amount")),
        ("datastore-outside-service", re.compile(r'GetService\(\s*"DataStoreService"')),
    ],
}
SMELLS[".tsx"] = SMELLS[".ts"]
SMELLS[".lua"] = SMELLS[".luau"]
BIG_FILE_LINES = 600

def main(root: str) -> int:
    totals: Counter[str] = Counter()
    for path in pathlib.Path(root).rglob("*"):
        if path.suffix not in SMELLS or "node_modules" in path.parts or not path.is_file():
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        hits = Counter()
        for name, pattern in SMELLS[path.suffix]:
            n = len(pattern.findall(text))
            if n:
                hits[name] = n
        lines = text.count("\n") + 1
        if lines > BIG_FILE_LINES:
            hits[f"big-file({lines})"] = 1
        if hits:
            print(f"{path}: " + ", ".join(f"{k}={v}" for k, v in hits.most_common()))
            totals.update({k.split("(")[0]: v for k, v in hits.items()})
    print("\nTotals:", dict(totals.most_common()))
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "src"))
```

Use the totals to pick which checklist sections to read first. Do not make this script a CI gate: the patterns have false positives (a legitimate `.Result` on a completed task, `while true do` with a `task.wait` inside a properly owned loop). Real gates are analyzers and linters: `Microsoft.VisualStudio.Threading.Analyzers` for async, `typescript-eslint` for TypeScript, `ruff` for Python, `selene` for Luau ([[Static Analysis and Nullable Reference Types]]).

## Telling an AI agent to avoid these

A short block in the agent instructions file stops most repeat offenders at write time:

```markdown
## Before you finish any change, check your diff for:
- New files in utils/, helpers/, common/ or a new top-level folder -> move code into the owning feature.
- New dependency -> remove it or justify it (licence, last release, why the standard library is not enough).
- catch-all handlers that swallow errors, silent defaults (?? 0, or {}), TODO stubs -> fix or report.
- Blocking calls in async code (.Result/.Wait(), time.sleep, requests in async def) -> make it async.
- Changed test assertions -> explain each one; prefer fixing the code.
- Business rules in UI code, route handlers, command handlers or MonoBehaviours -> move to the feature's service/rules.
- Roblox: any value trusted from the client -> validate on the server.
Report which of these you checked in your final message.
```

Asking the agent to report which checks it ran makes skipped checks visible ([[Reviewing AI-Generated Code Checklist]], [[Agentic Coding Workflow - Plan, Build, Verify]]).

## Over-engineering vs under-engineering

| Over-engineered | Under-engineered | Balanced default |
|---|---|---|
| 7 projects for 3,000 lines | One 3,000-line file | 3 projects, feature folders |
| Mediator + pipeline for 15 actions | Logic in click handlers | Plain use-case classes |
| Generic repository + unit of work over EF Core | SQL strings in view models | Ports shaped per use case |
| Event bus for everything | Direct calls from Core into the tray icon | Direct calls for commands, bus for facts |
| A state machine library for on/off | 6 bools | Enum table for 3–8 states |

## Ten-minute review before merging your own change

1. Does Core still compile without the UI and Windows projects? (The architecture tests pass.)
2. Did any new `public` type sneak in? Is it intended?
3. Any new package? Licence and maintenance checked?
4. Any `.Result`, `async void`, `catch { }` or `Task.Run` in a library?
5. Do new async methods take a `CancellationToken`?
6. Do new user-visible errors say what to do next?
7. Do new flags have an owner and expiry? Do kill switches default on?
8. Is anything logged that could contain a secret?
9. Are state changes explicit (state machine), not more bools?
10. Is a big decision involved? Then write an ADR.

Bonus for games: no per-frame allocations added in hot paths; server still authoritative.

## Worked example

### Running the checklist on an example focus-timer tray utility (v0.9, before the paid launch)

The app runs Pomodoro-style focus sessions from the tray and turns down chosen apps (music, chat) while a session runs, then restores them.

The app had grown for eight months without a review. One pass through the lists above, scored with **pain × change frequency**, gave this table:

| Ticked item | Where | Pain | Change freq. | Score | Decision |
|---|---|---|---|---|---|
| God code-behind | `TrayIcon.cs`, 1,450 lines: menu, countdown, COM audio calls, settings save | 3 | 3 | **9** | Fix now |
| Boolean soup | `_isApplied`, `_isSessionRunning`, `_isPaused`, `_restorePending` | 3 | 3 | **9** | Fix now |
| Sync-over-async | `.Result` on the update check at startup | 2 | 2 | 4 | Fix when touched |
| Swallowed exceptions | `catch { }` around `ISimpleAudioVolume.SetMasterVolume` | 3 | 2 | **6** → raised to fix now (silent failure is the top support ticket) |
| Helpers dumping ground | `Utils.cs`, 40 methods | 1 | 1 | 1 | Leave; backlog |
| Interface for every class | `IUtils`, `ITrayIcon` | 1 | 1 | 1 | Delete when next edited |

Three fixes were picked. Each became one small PR with characterization tests first ([[Refactoring Legacy Code Safely]]).

**Fix 1 — boolean soup to an explicit state.** Four flags gave 16 combinations, of which only 4 were legal. The "music stuck at 10% after the session ended" bug was `_isSessionRunning = false` with `_restorePending = false`, a combination nothing handled.

Not run — check before use.
```csharp
// BEFORE: four flags, 16 combinations, 4 legal
private bool _isApplied, _isSessionRunning, _isPaused, _restorePending;

private void OnSessionEnded()
{
    _isSessionRunning = false;
    if (_isApplied && !_isPaused) _restorePending = true;   // forgotten in one code path
}
```

Not run — check before use.
```csharp
// AFTER: one enum, transitions in one place, illegal combinations can't be written
public enum FocusMode { Idle, Focusing, Paused, Restoring }

public sealed class FocusController(IAppAudio audio, ILogger<FocusController> log)
{
    public FocusMode Mode { get; private set; } = FocusMode.Idle;

    public void OnSessionStarted(FocusSession session)
    {
        if (Mode is FocusMode.Paused) return;              // user paused: respect it
        audio.SetVolume(session.QuietApp, session.FocusVolume);
        Mode = FocusMode.Focusing;
    }

    public void OnSessionEnded(FocusSession session)
    {
        if (Mode is not FocusMode.Focusing) return;
        Mode = FocusMode.Restoring;
        audio.SetVolume(session.QuietApp, session.RestoreTo);
        Mode = FocusMode.Idle;
        log.LogInformation("Restored {App} to {Level}", session.QuietApp, session.RestoreTo);
    }
}
```

When the mode logic grew a fifth case (headphones unplugged during a session) it moved into a proper table-driven machine ([[State Machines for Apps and Games]]).

**Fix 2 — swallowed audio errors to a result.** `catch { }` became a typed failure the tray can show ("Audio device was removed, 0x88890004"). The adapter returns `Result<int>` and logs with an event ID ([[Error Handling Result Types and Resilience]], [[Observability Design for Desktop Apps]]).

**Fix 3 — the god code-behind.** Split panel by panel: `TrayMenuBuilder` (UI only), `SessionTimer` (countdown with `PeriodicTimer`), `FocusController` (rules), `CoreAudioAdapter` (IO). `TrayIcon.cs` went from 1,450 to 180 lines. Each extraction was its own commit so a bad one could be reverted alone.

**What was left on purpose.** `Utils.cs` scored 1 and stays ugly; it's listed in the backlog with its score so the next review doesn't rescore it from scratch. An ADR ("ADR-0007: focus mode is an explicit state machine") records why the flags went ([[Architecture Decision Records]]).

### Same pass on a Roblox simulator

The equivalent scan on a Roblox game found: a 2,000-line `MainServer` script (god class), the client sending `"AddCoins", 50` to the server (client-owned state), and `while true do wait() end` loops in 30 scripts (polling instead of events). Scores put **client-owned state first** because it was an active exploit.

Not run — check before use.
```lua
-- BEFORE: server trusts the amount the client sends
Remotes.AddCoins.OnServerEvent:Connect(function(player, amount)
	player.leaderstats.Coins.Value += amount          -- exploiters send 1e9
end)

-- AFTER: client asks for an action; server owns the rules and the amount
local COLLECT_REWARD = 5
local COOLDOWN = 0.5
local lastCollect: { [Player]: number } = {}

Remotes.CollectOrb.OnServerEvent:Connect(function(player: Player, orb: Instance)
	if typeof(orb) ~= "Instance" or not orb:IsDescendantOf(workspace.Orbs) then return end
	local now = os.clock()
	if (lastCollect[player] or 0) + COOLDOWN > now then return end
	local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if not root or (root.Position - orb:GetPivot().Position).Magnitude > 12 then return end
	lastCollect[player] = now
	orb:Destroy()
	PlayerData.AddCoins(player, COLLECT_REWARD)       -- one owner of the coin value
end)

game:GetService("Players").PlayerRemoving:Connect(function(p) lastCollect[p] = nil end)
```

The god script then split into services (`OrbService`, `DataService`, `ShopService`) the same way as the C# panels ([[Game Architecture - Loop, Systems and ECS]], [[Client-Server Architecture and Remote Security]]).

### Same pass on a Next.js SaaS dashboard

A small invoicing SaaS (Next.js App Router, Postgres, Stripe) after nine months of AI-assisted feature work. `smell_scan.py` reported 212 `any`, 64 `process.env.` reads across 31 files, and three files over 600 lines. The checklist pass:

| Ticked item | Where | Pain | Change freq. | Score | Decision |
|---|---|---|---|---|---|
| Business rules in route handlers | `app/api/invoices/route.ts` computes tax, discounts and late fees inline; the PDF export recomputes them differently | 3 | 3 | **9** | Fix now |
| `any` at boundaries | Stripe webhook body typed `any`; one missing field crashed the handler in production | 3 | 2 | **6** → fix now (incident) |
| Env read everywhere | `process.env.STRIPE_KEY` in 9 files, no validation; a typo in the preview deploy failed silently | 2 | 2 | 4 | Fix when touched |
| Global store for server data | Invoices copied into Zustand and refetched by hand after each mutation | 2 | 3 | **6** | Next sprint |

**Fix 1** moved invoice maths into `features/invoices/pricing.ts` as pure functions (`calculateTotals(lines, taxRules, discount)`), with unit tests built from 20 real invoices (characterization). The route handler and the PDF export both call it, so totals can no longer disagree.

Not run — check before use.
```ts
// features/invoices/pricing.ts — one owner for invoice maths (amounts in minor units to avoid float errors)
export type Line = { unitMinor: number; qty: number; taxRate: number }; // taxRate 0.2 = 20%
export type Totals = { netMinor: number; taxMinor: number; grossMinor: number };

export function calculateTotals(lines: readonly Line[], discountMinor = 0): Totals {
  let net = 0;
  let tax = 0;
  for (const l of lines) {
    if (!Number.isInteger(l.unitMinor) || !Number.isInteger(l.qty) || l.qty < 0) {
      throw new RangeError("Invalid invoice line");
    }
    const lineNet = l.unitMinor * l.qty;
    net += lineNet;
    tax += Math.round(lineNet * l.taxRate);
  }
  const netAfterDiscount = Math.max(0, net - discountMinor);
  // Discount reduces tax proportionally; confirm the rule for each jurisdiction (UK VAT, EU VAT, US sales tax differ).
  const taxAfterDiscount = net === 0 ? 0 : Math.round(tax * (netAfterDiscount / net));
  return { netMinor: netAfterDiscount, taxMinor: taxAfterDiscount, grossMinor: netAfterDiscount + taxAfterDiscount };
}
```

**Fix 2** parsed the webhook body with a schema at the edge and returned a typed error instead of crashing ([[Webhooks Receiving and Sending Reliably]], [[Error Handling Result Types and Resilience]]). The tax-on-discount rule in the sketch is an example only; real rules depend on jurisdiction and need checking with the tax rules that apply (UK, EU and US treat discounts and tax differently).

## Pitfalls of using this checklist

- **Fixing everything at once.** Top three only.
- **Fixing areas nobody changes.** Score by change frequency.
- **Treating every item as absolute.** A 200-line code-behind in a two-screen utility is fine.
- **Refactoring without characterization tests** "because it's just cleanup".
- **Turning the smell scan into a hard gate.** Regex hits have false positives; gate on real analyzers and keep the scan for triage.
- **Applying C#-specific fixes to other stacks** (adding interfaces everywhere in TypeScript, DI containers in a 300-line Python CLI). Use the stack's own idiom: modules and functions in TS/Python, module tables in Luau.

## What great looks like

A codebase that passes this checklist well is not one with zero ticks. It is one where:

- [ ] Every tick has a score, and the top three have an owner or an issue.
- [ ] The ten-minute review runs on every merge (including AI-written changes), and its result is in the PR description.
- [ ] Each fixed smell has a guard (test, lint rule, architecture rule or agent instruction) so it cannot quietly return.
- [ ] Rescoring two months later shows the same items going down, not new items of the same kind going up.

## Quick reference

| Symptom | Most likely anti-pattern | Note |
|---|---|---|
| UI freezes | Sync-over-async, CPU on UI thread | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| "Stuck" after reconnect | Boolean soup, stale async results | [[State Machines for Apps and Games]] |
| Can't unit test | Missing ports, statics | [[SOLID and Clean Code in CSharp]] |
| One change edits 9 files | Shotgun surgery, layer-first | [[Architecture Styles for Small Apps]] |
| Memory grows over hours | Event leaks, unbounded queues | [[Event-Driven Design Inside an App]] |
| Crashes with no logs | No global handlers, swallowed exceptions | [[Error Handling Result Types and Resilience]] |
| Paid feature unlocked by editing a file | Flags as entitlements | [[Configuration and Feature Flags]] |
| Two screens show different totals | Rules duplicated in handlers/components | [[Domain Modelling for Apps]] |
| Discord "application did not respond" | Slow work before deferring | [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] |
| Bot forgets reminders after a deploy | In-memory state | [[Discord Bot Architecture and Scaling]] |
| Python bot freezes under load | Blocking call in async code | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |

## FAQ

**How often should I run this checklist?**
The ten-minute review on every merge; the full list before each release or roughly every two months on an active app. A full pass on a 20k-line app takes about an hour.

**Why only fix the top three?**
Because refactoring competes with features and each fix needs tests first. Three finished fixes beat ten half-done ones, and rescoring next time catches what moved up.

**Is an interface for every class really an anti-pattern if I want testability?**
Only when the interface has one implementation and no test fakes it. Add the interface at a real seam (driver, file system, clock, network), not on every service. See [[SOLID and Clean Code in CSharp]].

**How do I review AI-generated code with this list?**
Run the "AI-generated code smells" section first: invented APIs, duplicated helpers, broad `catch`, unasked-for abstractions. Then compile, run tests and diff against the ADRs. See [[Code Review for a Solo Developer]].

**What if everything scores high?**
Then the codebase likely needs a structural change rather than spot fixes. Start with boundaries (Core/Adapters/App) and architecture tests, then use the strangler approach in [[Refactoring Legacy Code Safely]].

**Does this apply to Roblox games?**
Yes; the "Games and Roblox" section covers client trust, polling loops and god scripts. For security-specific items use [[Client-Server Architecture and Remote Security]].

**Should I record every fix as an ADR?**
No. Record fixes that change a rule others (or a future AI) must follow, such as "no static settings" or "modes are explicit state machines". Small cleanups go in the commit message.

**How do I stop the same smell coming back?**
Turn it into a check: an architecture test (NetArchTest/ArchUnitNET), an analyzer rule, or a line in the AI instructions file. See [[Modularity and Dependency Management]].

**Which linters catch the most of this list per stack?**
C#: the .NET analyzers plus `Microsoft.VisualStudio.Threading.Analyzers`. TypeScript: `typescript-eslint` with `no-floating-promises`, `no-explicit-any`, `no-restricted-imports`. Python: `ruff` (bare except, mutable defaults, many more) plus mypy or pyright. Luau: `selene` plus `--!strict` type checking ([[Static Analysis and Nullable Reference Types]], [[Luau Strict Typing and the New Type Solver]]).

**Are AI-written codebases worse?**
Not inherently, but they drift in recognisable ways: duplicated helpers, parallel folders, silent fallbacks and unasked-for abstractions. The agent instruction block and the ten-minute review target exactly those.

## Unverified / changes fast

- This checklist is a synthesis; thresholds (1,000 lines, 8 files, 10 flags) are rules of thumb, not measured limits.
- *(Added 2026-12-01)* Discord's interaction response window (about 3 seconds before a defer is required) is from memory; check the Discord developer docs. Linter rule names (`no-floating-promises`, ruff rule sets, selene lints) are from memory.

## Real-world references

- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Knight Capital (dead feature flag code) and Cloudflare (config pushed everywhere at once) are anti-patterns with a bill attached.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — Slack desktop's incremental rewrite: how to fix a big ball of mud without a big-bang rewrite.
- [[Reading List - Books for App and Game Developers]] — *Refactoring* (Fowler) for the smell catalogue, *A Philosophy of Software Design* (Ousterhout) for "shallow modules".
- Martin Fowler, "Code Smell" — https://martinfowler.com/bliki/CodeSmell.html
- Martin Fowler, "Strangler Fig Application" — https://www.martinfowler.com/bliki/StranglerFigApplication.html
- Brian Foote and Joseph Yoder, "Big Ball of Mud" (1997) — http://www.laputan.org/mud/
- Stephen Toub, "ConfigureAwait FAQ" — https://devblogs.microsoft.com/dotnet/configureawait-faq/

## Sources

- https://devblogs.microsoft.com/dotnet/configureawait-faq/ — async guidance.
- https://learn.microsoft.com/dotnet/core/resilience/http-resilience — resilience handler rules, checked 2026-11.
- https://www.martinfowler.com/bliki/StranglerFigApplication.html — strangler fig.
- https://learn.microsoft.com/en-us/dotnet/core/compatibility/sdk/10.0/nugetaudit-transitive-packages — NuGet Audit defaults, checked 2026-11.
- The checklist itself is a synthesis of the other notes in this section.

## Related

- [[Refactoring Legacy Code Safely]] — how to fix safely
- [[Code Review for a Solo Developer]] · [[Security Code Review Checklist - Apps That Hold Secrets]]
- [[Architecture Styles for Small Apps]] · [[Domain Modelling for Apps]]
- [[Prioritisation Frameworks]] — choosing what to fix
- [[Reviewing AI-Generated Code Checklist]] · [[Agentic Coding Workflow - Plan, Build, Verify]]
- [[Discord Bot Architecture and Scaling]] · [[Data Fetching and State on the Web]] — stack-specific fixes
- [[Software Architecture MOC]]
