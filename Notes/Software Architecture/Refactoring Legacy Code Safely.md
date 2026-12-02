---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, refactoring]
source: claude-chat
cssclasses: [sec-architecture]
type: walkthrough
summary: "Changing code you're afraid of without a rewrite: the change-point/seam/characterize loop, Verify snapshot tests with scrubbers, seam techniques for statics, time and Win32, sprout and wrap, a step-by-step untangling of a 2,000-line WPF code-behind, the Mikado method, strangler fig, branch by abstraction with shadow comparison, and rules for AI-assisted refactors."
use-when: ["about to change a scary class with no tests (MainWindow.xaml.cs, a god service)", "replacing a file format, storage engine or vendor SDK while still shipping", "tempted to rewrite an app from scratch", "asking an AI assistant to refactor code and wanting it done safely", "planning a big refactor as small shippable steps"]
stack: [csharp, dotnet, wpf, typescript, luau, python, unity]
level: intermediate
---

# Refactoring Legacy Code Safely

> [!summary] TL;DR
> - "Legacy" = **code you're afraid to change** (Michael Feathers: code without tests). Your own v1 counts.
> - The loop: find the change point → find a **seam** → pin behaviour with **characterization tests** (Verify snapshots) → refactor in tiny automated steps → make the real change → commit refactor and behaviour change **separately**.
> - Refactor **where you're about to work**, not everywhere.
> - Seams in C#: constructor injection with a transitional constructor, `TimeProvider`, wrapped statics, extract-and-override, **sprout** and **wrap**.
> - Big replacements = **strangler fig** or **branch by abstraction** behind a flag, with **shadow comparison**. A rewrite is the rare exception, and needs output-level acceptance tests first.

## Use this note when

- A bug fix or feature lands in a class nobody dares touch.
- You want to move a v1 app toward [[Architecture Styles for Small Apps]] without stopping releases.
- You're about to let an AI assistant loose on a large refactor.
- **Read instead:** [[Snapshot Testing with Verify]] for Verify setup details, [[Test Doubles Mocking and OS Seams]] for faking Windows APIs, [[Reading Other People's Code]] for understanding unfamiliar code first, [[Architecture Anti-Patterns Checklist]] to find what to refactor.

"Legacy" here means **code you're afraid to change**. That includes your own v1 tray app with a 2,000-line `MainWindow.xaml.cs`. Michael Feathers' working definition is code without tests. The goal is to change it in small steps, each one provably safe, while still shipping. **Never** a big-bang rewrite.

## The loop

```mermaid
flowchart LR
    A[Pick a change you need<br/>bug / feature] --> B[Find the change point]
    B --> C[Find a seam<br/>where behaviour can be observed or swapped]
    C --> D[Pin behaviour with<br/>characterization tests]
    D --> E[Refactor in tiny steps<br/>tests green after each]
    E --> F[Make the actual change]
    F --> G[Commit refactor and<br/>behaviour change separately]
    G --> A
```

Refactor **where you're about to work**, not everywhere. Code nobody touches can stay ugly.

**Before the loop: scratch refactoring.** If you don't understand the code, refactor it aggressively on a throwaway branch (rename everything, extract wildly) purely to learn it, then `git reset --hard` and start the real loop. Understanding is the output, not the code.

## Step 1: pin current behaviour with characterization tests

A characterization test records what the code **does now**, bugs included. It's not a test of what the code *should* do. Snapshot ("approval") testing makes this cheap. The **Verify** library serialises a result to a `.verified.txt` file, and later runs fail on any difference.

Not run — check before use.
```csharp
// xUnit + Verify (package: Verify.Xunit). Check current attribute requirements.
public class ExportCharacterizationTests
{
    [Fact]
    public Task Csv_export_of_sample_recipes_is_unchanged()
    {
        var book = SampleRecipeBooks.FiftyRecipesWithUnicodeAndEmptyFields(); // realistic, ugly data
        var csv = LegacyExporter.ToCsv(book);                                 // the scary method
        return Verify(csv);                                                // first run writes the snapshot; you review it
    }

    [Theory]
    [InlineData("spotify.exe")]
    [InlineData("SPOTIFY.EXE")]
    [InlineData("  discord.exe ")]
    public Task Profile_matching_is_unchanged(string process)
        => Verify(LegacyProfileMatcher.Match(process, SampleProfiles.All))
           .UseParameters(process);
}
```

Tips:
- Feed it **real-world-shaped input**: exported user data with personal details removed, odd encodings, empty fields, huge files.
- Scrub non-deterministic values (timestamps, GUIDs, machine paths). Verify has scrubbers for these.
- When a snapshot reveals a bug, **keep the snapshot as is for now**. Fix the bug later as a separate, visible behaviour change, with an updated snapshot in its own commit.
- **Mutation testing** (Stryker.NET) tells you whether the tests would actually catch a change.

Scrubbing the usual noise:

Not run — check before use.
```csharp
public static class ModuleInit
{
    [ModuleInitializer]
    public static void Init()
    {
        VerifierSettings.ScrubInlineGuids();                                   // Guid_1, Guid_2 …
        VerifierSettings.ScrubLinesContaining("GeneratedAt");                  // timestamp lines
        VerifierSettings.AddScrubber(sb => sb.Replace(Environment.UserName, "{user}"));
    }
}
```

*Scrubber method names are from memory of Verify; check the docs for your version.* Dates are scrubbed by default in recent Verify versions (*unverified*).

**What to characterize when there's no return value** (code-behind that mutates UI or writes files):

| Side effect | How to observe it |
|---|---|
| Writes a file | Point it at a temp folder; snapshot the file contents |
| Writes the registry | Wrap `Registry` first (seam), record calls; or snapshot the key under a test hive |
| Changes UI controls | Extract the logic into a method returning a "view state" record; snapshot that |
| Calls a vendor SDK | Wrap it behind an interface; record calls with arguments |
| Logs | Capture logs with a test logger and snapshot them (cheap, surprisingly effective) |

## Step 2: create seams

A **seam** is a place where you can change behaviour without editing the code there. In legacy C#, the usual blockers are `static` calls, `new` inside methods, `DateTime.Now`, `File.*`, `MessageBox.Show` and singletons.

| Technique | Before | After |
|---|---|---|
| **Extract interface + parameterise constructor** | `new SqliteRepo()` inside the class | Constructor takes `IProfileStore`, with a default overload while you migrate |
| **Inject time** | `DateTime.Now` | `TimeProvider` (use a fake time provider in tests) |
| **Wrap static** | `Registry.SetValue(...)` | `IRegistry` adapter ([[Design Patterns That Matter in Apps]]) |
| **Extract and override** (subclass in test) | `protected virtual void ShowDialog()` | Test subclass overrides it to record calls |
| **Sprout method / class** | Adding logic in the middle of a 300-line method | Write the new logic as a new, tested method or class, and call it from one line |
| **Wrap method** | Need to add "log after save" | Rename `Save` to `SaveCore`, and make the new `Save` call `SaveCore` and then log |
| **Parameterise method** | Method reads `Settings.Current.X` | Pass `x` in; the caller reads the static for now |
| **Encapsulate global** | `public static Settings Current` used in 60 places | Replace with an injected `ISettings` one caller at a time; the static delegates to it meanwhile |

A transitional constructor that keeps old callers working:

Not run — check before use.
```csharp
public sealed class ProfileApplier
{
    private readonly IAudioEndpoints _audio;
    private readonly TimeProvider _clock;

    // New: used by DI and tests
    public ProfileApplier(IAudioEndpoints audio, TimeProvider clock)
    { _audio = audio; _clock = clock; }

    // Old: keeps 14 legacy call sites compiling; delete once they're migrated
    [Obsolete("Use the DI constructor")]
    public ProfileApplier() : this(new CoreAudioEndpoints(), TimeProvider.System) { }
}
```

The `[Obsolete]` warning gives you a live to-do list: the compiler lists every call site still to migrate.

### Sprout and wrap in code

Not run — check before use.
```csharp
// SPROUT CLASS: new rule needed inside a 300-line legacy method.
// Write it as a small, tested class...
public sealed class AntiCheatGuard(IReadOnlySet<string> protectedGames)
{
    public bool MayApplyOverlay(string processName) =>
        !protectedGames.Contains(processName.Trim().ToLowerInvariant());
}

// ...and call it from ONE new line in the legacy method
private void OnForegroundChanged(string exe)
{
    // 120 untouched legacy lines above
    if (!_antiCheatGuard.MayApplyOverlay(exe)) return;      // the only edit to the legacy method
    // 180 untouched legacy lines below
}

// WRAP METHOD: add behaviour before/after without touching the body
public void Save(Settings s) { SaveCore(s); _log.LogInformation("Settings saved"); }
private void SaveCore(Settings s) { /* original body, unchanged */ }
```

See [[Anti-Cheat Compatibility Checklist]] for why such a guard matters in gaming utilities.

## Step 3: refactor in tiny, automated steps

- Use the IDE's **automated refactorings** (rename, extract method, introduce parameter, move type) over hand edits. They're behaviour-preserving by construction.
- Run the tests **after every step**. Many commits a day, each one green.
- **Separate commits:** `refactor: extract RecipeCsvWriter` contains no behaviour change, and `fix: quote fields containing newlines` contains the behaviour change. Reviews (even your own) and `git bisect` both depend on this.

| Refactoring | IDE support (VS / Rider) | Safe without tests? |
|---|---|---|
| Rename symbol | Yes | Mostly (not reflection/XAML string bindings) |
| Extract method / local function | Yes | Yes |
| Introduce parameter / field | Yes | Yes |
| Move type to file / namespace | Yes | Mostly (watch XAML `clr-namespace`) |
| Extract interface | Yes | Yes |
| Inline method / variable | Yes | Yes |
| Change signature | Yes | Risky with reflection, DI, XAML |
| Convert to primary constructor / file-scoped namespace | Yes | Yes |
| Move logic between classes | Partly | No: needs characterization first |

**XAML caveat:** bindings are strings. Renaming a view model property doesn't update `{Binding OldName}` reliably in WPF. Compiled bindings (`x:Bind` in WinUI) catch it at compile time; in WPF, turn on binding error logging (`PresentationTraceSources`) and check the Output window, or use a XAML-aware refactoring tool.

### Example: untangling a god code-behind

The starting point is `MainWindow.xaml.cs`: 2,000 lines of click handlers mixing UI, Win32 calls, JSON settings and HTTP.

1. **Characterize:** settings JSON round-trip snapshots, profile-matching snapshots, and a smoke UI test if you have one.
2. **Extract services, one at a time:** `SettingsStore`, then `ProfileMatcher`, then `UpdateChecker`. Each move is cut and paste into a class plus constructor injection. The handlers now call the services.
3. **Introduce a view model** for *one* panel, bind it, and delete that panel's handlers. Repeat panel by panel ([[MVVM and Dependency Injection]]).
4. **Move the services behind ports** into Core once they're free of UI ([[Architecture Styles for Small Apps]]).
5. Ship after **each** step. Users never see a rewrite, just a slightly faster stream of fixes.

Step 2 in code:

Not run — check before use.
```csharp
// BEFORE (inside MainWindow.xaml.cs)
private void SaveButton_Click(object sender, RoutedEventArgs e)
{
    var path = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "AudioSwitch", "settings.json");
    var s = new Settings { Volume = (int)VolumeSlider.Value, StartWithWindows = StartupCheck.IsChecked == true };
    File.WriteAllText(path, JsonSerializer.Serialize(s));
    if (s.StartWithWindows)
        Registry.SetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run", "AudioSwitch", Environment.ProcessPath!);
    StatusText.Text = "Saved";
}

// AFTER step 2: handler reads UI, calls a service, writes UI. Service is testable.
private void SaveButton_Click(object sender, RoutedEventArgs e)
{
    _settingsService.Save(new Settings { Volume = (int)VolumeSlider.Value, StartWithWindows = StartupCheck.IsChecked == true });
    StatusText.Text = "Saved";
}

public sealed class SettingsService(ISettingsFile file, IStartupRegistration startup)
{
    public void Save(Settings s)
    {
        file.Write(s);
        if (s.StartWithWindows) startup.Enable(); else startup.Disable();   // behaviour change? see below
    }
}
```

Spot the trap: the old code never *removed* the Run key when the box was unchecked. `else startup.Disable()` is a **behaviour change**, so it belongs in a separate `fix:` commit with its own test, not in the refactor commit. Characterization tests exist to catch exactly this.

### The Mikado method for bigger goals

When a goal ("move profiles to Core") fails because of prerequisites:
1. Try the goal naively.
2. Note what breaks as prerequisite nodes in a graph (a note in your notes app works).
3. **Revert.**
4. Pick a leaf prerequisite, do it (green, commit), repeat.
5. The goal becomes trivially easy once the leaves are done.

```mermaid
flowchart TD
    G[Goal: Profiles in Core project] --> P1[ProfileMatcher must not use Registry]
    G --> P2[GameProfile must not reference WPF Color]
    P1 --> L1[Wrap Registry behind IRegistry]
    P2 --> L2[Introduce Rgb value object]
    P2 --> L3[Map Rgb to Color in the view model]
```

## Bigger moves: strangler fig and branch by abstraction

**Strangler fig** comes from Martin Fowler, who first wrote it up in 2004. Build the new implementation *around* the old one and route more traffic to it over time until the old one can be deleted. Fowler's main argument for it over a rewrite is **lower risk**.

```mermaid
flowchart LR
    UI[Callers] --> R{Router / flag}
    R -- "flag off (default)" --> OLD[Legacy recipe file v1 reader]
    R -- "flag on (beta users)" --> NEW[New v2 reader]
    NEW -. "shadow-compare in debug builds" .-> OLD
```

**Branch by abstraction** is the in-code version:
1. Introduce an interface in front of the old code (`IRecipeFileReader`).
2. Make all callers use it.
3. Build the new implementation behind the interface.
4. Switch with a feature flag ([[Configuration and Feature Flags]]).
5. Remove the old code once the new path has run in production for a while.

**Parallel run (shadow mode):** for risky logic such as file-format parsing or profile matching, run both implementations, use the old result, and log any difference. Once there have been zero differences for a few weeks, switch. This is especially good for file format migrations.

Not run — check before use.
```csharp
public sealed class ShadowProfileMatcher(LegacyProfileMatcher oldImpl, ProfileMatcher newImpl, IFlags flags, ILogger<ShadowProfileMatcher> log)
    : IProfileMatcher
{
    public AppProfile? Match(string exe, IReadOnlyList<AppProfile> profiles)
    {
        var oldResult = oldImpl.Match(exe, profiles);
        if (!flags.IsOn("ProfileMatcherShadow")) return oldResult;

        AppProfile? newResult = null;
        try { newResult = newImpl.Match(new ProcessName(exe), profiles); }
        catch (Exception ex) { log.LogWarning(ex, "New matcher threw for {Exe}", exe); return oldResult; }

        if (oldResult?.Id != newResult?.Id)
            log.LogWarning("Matcher mismatch for {Exe}: old={Old} new={New}", exe, oldResult?.Id, newResult?.Id);

        return flags.IsOn("ProfileMatcherUseNew") ? newResult : oldResult;
    }
}
```

Keep shadow comparisons to **pure, cheap** logic. Never run two implementations that both have side effects (two writers to the same data file).

## Refactoring with an AI assistant

AI tools are fast at mechanical refactors and bad at noticing behaviour changes. Rules that keep it safe ([[Working with AI Coding Assistants]], [[AI Coding Assistant Workflow]]):
- **Characterization tests first**, written or at least reviewed by you, committed before the AI touches the code.
- Ask for **one refactoring per request** ("extract `SettingsService` from `SaveButton_Click`, no behaviour change").
- Tell it explicitly: "Do not fix bugs you notice; list them instead." Then fix them in separate commits.
- Review the diff for: changed conditionals, removed `else` branches, reordered side effects, swallowed exceptions, changed string formats.
- Run tests and the app after every step; don't accept a 40-file diff.

## When a rewrite *is* justified

It's rare, but possible when:
- the platform is dead (WinForms on .NET Framework 3.5 with unmaintained native dependencies),
- the app is small enough to rewrite in weeks, not months,
- you can run old and new side by side, or migrate users' data both ways.

Even then, write characterization tests against the old app's **outputs** (files, registry state, exports) first, and use them as the acceptance tests for the new one. Record the decision as an ADR ([[Architecture Decision Records]]).

| Question | Rewrite only if… |
|---|---|
| How big? | Under ~3 weeks of work |
| Can users keep using v1 meanwhile? | Yes, and v1 gets critical fixes |
| Can data move both ways? | Yes (or v2 reads v1 files unchanged) |
| Are the old outputs pinned by tests? | Yes |
| Is the reason technical death, not boredom? | Yes |

## Safety nets beyond tests

- **Crash reporting and logs** to catch regressions fast ([[Desktop Testing Crash Reporting and CI]]).
- **Staged rollout:** a beta channel first, then everyone ([[Auto-Update Options]]).
- **Kill switches** for refactored paths ([[Configuration and Feature Flags]]).
- **Backups before migrations:** never transform user data in place without a copy you can roll back to.
- **`git bisect`** works only if every commit builds and passes; that's another reason for small green commits.

## Other stacks

- **TypeScript:** turn on `strict` gradually with `// @ts-expect-error` markers as the to-do list; characterize with Vitest/Jest snapshot tests (`toMatchSnapshot`). Codemods (jscodeshift, ts-morph) do mechanical renames across hundreds of files.
- **Luau (Roblox):** enable `--!strict` one module at a time ([[Luau Strict Typing and the New Type Solver]]); characterize pure modules with a test runner; for live games, put the new system behind a server-side flag and migrate player data with versioned schemas ([[DataStores, Session Locking and ProfileStore]]).

## Worked example

**Roblox: splitting a 1,400-line `Main.server.luau` in a live simulator without losing anyone's data.**

The desktop examples already appear all through this note, so this one uses a Roblox game. The game has been live for four months. Every server rule lives in one script: one `OnServerEvent` handler per remote, reward maths inline, leaderstats updated by hand, and a raw `SetAsync` on `PlayerRemoving`. The change you actually need is **"add a 2x rebirth multiplier"**. The aim is to land that change safely, not to tidy the whole file.

### Before

Not run — check before use.
```lua
-- ServerScriptService/Main.server.luau (excerpt from a much longer file)
local DataStoreService = game:GetService("DataStoreService")
local store = DataStoreService:GetDataStore("PlayerData")
local Remotes = game.ReplicatedStorage.Remotes

local data = {} -- [Player] = { coins = number, rebirths = number, pets = {string} }

Remotes.Collect.OnServerEvent:Connect(function(player, orbId, amount)
	local d = data[player]
	if not d then return end
	-- reward maths mixed with I/O and trust problems
	local bonus = 1
	for _, pet in d.pets do
		if pet == "GoldCat" then bonus += 0.5 end
		if pet == "Dragon" then bonus += 1 end
	end
	d.coins += math.floor(amount * bonus)        -- amount comes from the CLIENT
	player.leaderstats.Coins.Value = d.coins
	workspace.Orbs[orbId]:Destroy()
end)

game.Players.PlayerRemoving:Connect(function(player)
	store:SetAsync(tostring(player.UserId), data[player]) -- no retry, no session lock
	data[player] = nil
end)
```

Three things are wrong here, and **none of them is the task**: the client chooses `amount`, the save has no retry or session lock, and the bonus rules are hidden in a loop. Write them down as a list (step 6 below). Don't fix them in the refactor.

### Step by step

1. **Find the change point.** The multiplier belongs in the bonus maths. That maths is the only part you need to move.
2. **Sprout a pure module.** Copy the loop *exactly*, quirks included, into `RewardRules.luau`. It takes plain values and returns a number, with no `Instance`, no DataStore and no remote. Pure code is the easiest Luau to test.
3. **Characterize it.** Run a table of inputs through it and store the outputs. With Jest Lua ([[Testing Roblox Games]]) that's `expect(...).toMatchSnapshot()`. Without a runner, a Studio command-bar script that prints `HttpService:JSONEncode(results)` works: paste the output into a `.expected.json` file in the Rojo project and compare it on each run.
4. **Point the handler at the module** with a one-line edit. Play-test; coins earned must match the snapshot cases.
5. **Make the real change** (the rebirth multiplier) in its own commit, with new snapshot cases for `rebirths = 1, 2, 10`.
6. **Fix the listed problems one by one**, each in its own commit and update: server-decided `amount` ([[Client-Server Architecture and Remote Security]]), then saving moved to ProfileStore or a retrying, session-locked wrapper ([[DataStores, Session Locking and ProfileStore]]).

### After

Not run — check before use.
```lua
-- ReplicatedStorage/Shared/RewardRules.luau  (pure: safe to require from tests)
--!strict
local RewardRules = {}

export type RewardInput = { baseAmount: number, pets: { string }, rebirths: number }

local PET_BONUS: { [string]: number } = { GoldCat = 0.5, Dragon = 1 }

function RewardRules.multiplier(pets: { string }): number
	local bonus = 1
	for _, pet in pets do
		bonus += PET_BONUS[pet] or 0       -- same result as the old if-chain
	end
	return bonus
end

-- The NEW behaviour, added in its own commit after characterization was green.
function RewardRules.coinsFor(input: RewardInput): number
	local rebirthFactor = if input.rebirths > 0 then 2 ^ math.min(input.rebirths, 1) else 1
	return math.floor(input.baseAmount * RewardRules.multiplier(input.pets) * rebirthFactor)
end

return RewardRules
```

Not run — check before use.
```lua
-- tests/RewardRules.spec.luau  (Jest Lua; check the current require paths)
local RewardRules = require(game.ReplicatedStorage.Shared.RewardRules)

describe("RewardRules characterization", function()
	it("matches the legacy bonus for every pet mix seen in production", function()
		local cases = {
			{ baseAmount = 10, pets = {}, rebirths = 0 },
			{ baseAmount = 10, pets = { "GoldCat" }, rebirths = 0 },
			{ baseAmount = 10, pets = { "GoldCat", "GoldCat", "Dragon" }, rebirths = 0 },
			{ baseAmount = 7, pets = { "UnknownPet" }, rebirths = 0 }, -- old code ignored unknowns
		}
		local results = {}
		for i, c in cases do
			results[i] = RewardRules.coinsFor(c)
		end
		expect(results).toMatchSnapshot()
	end)
end)
```

Not run — check before use.
```lua
-- In Main.server.luau: the only line that changed in the handler (step 4)
Remotes.Collect.OnServerEvent:Connect(function(player, orbId)
	local d = data[player]
	if not d then return end
	local orb = workspace.Orbs:FindFirstChild(orbId)
	if not orb then return end
	-- baseAmount now read from the server-side orb (step 6 fix, separate commit)
	d.coins += RewardRules.coinsFor({ baseAmount = orb:GetAttribute("Value") or 0, pets = d.pets, rebirths = d.rebirths })
	player.leaderstats.Coins.Value = d.coins
	orb:Destroy()
end)
```

### What to notice

- The rebirth rule went into a **module that can be tested**, not into the 1,400-line script. The script got *shorter* by one loop. It wasn't rewritten.
- The `UnknownPet` case pins a quirk (unknown pets count as zero). If you later decide unknown pets should error, that's a visible behaviour change with its own snapshot update.
- **Live-game rule:** player data is the one thing you can't roll back with a code revert. Any step that changes the *saved shape* (step 6) needs a schema version field and a migration that runs on load, plus a test that loads a v1 blob and checks the v2 result.
- **Feature flag for the risky step:** the ProfileStore switch reads a `Flags` ModuleScript (or a `MemoryStoreService` / Configs value) so you can turn it off in one publish without reverting the code ([[Configuration and Feature Flags]]).

The same shape works for the desktop recipe app: sprout `CsvFieldEscaper` out of `LegacyExporter`, characterize with Verify against the 50-recipe sample, then fix the "newline inside a notes field" bug as its own commit.

## Characterization tests in TypeScript and Python

The Verify examples above are C#. The same "record what it does now" idea in the other stacks:

Not run — check before use.
```ts
// tests/characterize/pricing.char.test.ts (Vitest) — pins current output of a legacy function
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { legacyQuote } from "../../src/legacy/quote.js";

// Real-shaped inputs captured from production logs (scrubbed of personal data)
const cases = JSON.parse(readFileSync(new URL("./quote-inputs.json", import.meta.url), "utf8")) as unknown[];

describe("legacyQuote (characterization: current behaviour, bugs included)", () => {
  it.each(cases.map((c, i) => [i, c] as const))("case %i", (_i, input) => {
    expect(legacyQuote(input as never)).toMatchSnapshot();
  });
});
```

Not run — check before use.
```python
# tests/test_characterize_report.py (pytest) — golden files without a plugin
import json
import os
from pathlib import Path

import pytest

from legacy.report import build_report

CASES = sorted((Path(__file__).parent / "golden" / "inputs").glob("*.json"))
GOLDEN = Path(__file__).parent / "golden" / "outputs"
UPDATE = os.environ.get("UPDATE_GOLDEN") == "1"     # UPDATE_GOLDEN=1 pytest  -> re-record on purpose

@pytest.mark.parametrize("case", CASES, ids=lambda p: p.stem)
def test_report_is_unchanged(case: Path) -> None:
    actual = build_report(json.loads(case.read_text(encoding="utf-8")))
    rendered = json.dumps(actual, indent=2, sort_keys=True, default=str)
    golden = GOLDEN / f"{case.stem}.json"
    if UPDATE or not golden.exists():
        golden.parent.mkdir(parents=True, exist_ok=True)
        golden.write_text(rendered, encoding="utf-8")
        pytest.skip("golden file written; review the diff and commit it")
    assert rendered == golden.read_text(encoding="utf-8")
```

Scrub anything that changes per run (timestamps, generated IDs, absolute paths) before comparing, exactly as with Verify. A golden file that is re-approved without reading the diff protects nothing.

## Refactoring recipes

Each recipe is one named, behaviour-preserving move with a before and after. Apply one per commit, with tests green before and after.

### Recipe 1: extract rules from a UI or handler (TypeScript / React)

**Smell:** business rules inside a component, recomputed differently in two places.

Not run — check before use.
```tsx
// BEFORE: rules live in the component
export function CartSummary({ items, coupon }: { items: Item[]; coupon?: string }) {
  let total = 0;
  for (const i of items) total += i.price * i.qty;
  if (coupon === "WELCOME10" && total > 50) total = total * 0.9;
  const shipping = total > 75 ? 0 : 4.99;
  return <p>Total: {(total + shipping).toFixed(2)}</p>;
}
```

Not run — check before use.
```tsx
// AFTER step 1: pure function in the feature (same maths, including float behaviour, pinned by a test)
// features/cart/pricing.ts
export function cartTotals(items: readonly Item[], coupon?: string) {
  let subtotal = 0;
  for (const i of items) subtotal += i.price * i.qty;
  const discounted = coupon === "WELCOME10" && subtotal > 50 ? subtotal * 0.9 : subtotal;
  const shipping = discounted > 75 ? 0 : 4.99;
  return { subtotal, discounted, shipping, total: discounted + shipping };
}

// The component only renders
export function CartSummary({ items, coupon }: { items: Item[]; coupon?: string }) {
  const t = cartTotals(items, coupon);
  return <p>Total: {t.total.toFixed(2)}</p>;
}
```

**Then, as separate commits:** switch to integer minor units (a behaviour change for rounding edge cases, with its own test), and move coupon rules to the server where they cannot be tampered with.

### Recipe 2: replace boolean soup with a discriminated union (TypeScript)

Not run — check before use.
```ts
// BEFORE: 2^3 = 8 combinations, only 4 legal
type Upload = { isUploading: boolean; isDone: boolean; error: string | null; progress: number };

// AFTER: illegal states cannot be written; the compiler forces every case to be handled
type UploadState =
  | { kind: "idle" }
  | { kind: "uploading"; progress: number }
  | { kind: "done"; url: string }
  | { kind: "failed"; error: string; retryable: boolean };

function label(s: UploadState): string {
  switch (s.kind) {
    case "idle": return "Choose a file";
    case "uploading": return `Uploading ${Math.round(s.progress * 100)}%`;
    case "done": return "Uploaded";
    case "failed": return s.retryable ? `Failed: ${s.error}. Retry?` : `Failed: ${s.error}`;
  }
}
```

Migrate in two commits: first add a `toUploadState(old)` adapter and switch readers to it (no behaviour change), then switch writers and delete the booleans. Same move in C#: [[State Machines for Apps and Games]]; Luau: a `kind` string field with an exhaustive `if` chain and a final `error()`.

### Recipe 3: move module globals into an object you pass in (Python)

Not run — check before use.
```python
# BEFORE: bot.py — global state, import-time side effects, untestable
import sqlite3
conn = sqlite3.connect("bot.db")          # runs on import
cooldowns = {}                            # shared mutable global

def can_claim(user_id, now):
    last = cooldowns.get(user_id, 0)
    return now - last > 86400

def claim(user_id, now):
    cooldowns[user_id] = now
    conn.execute("UPDATE users SET coins = coins + 100 WHERE id = ?", (user_id,))
    conn.commit()
```

Not run — check before use.
```python
# AFTER: one owner object, dependencies passed in, same behaviour
from dataclasses import dataclass, field
from typing import Protocol

DAY = 86_400

class CoinStore(Protocol):
    def add_coins(self, user_id: int, amount: int) -> None: ...

@dataclass
class DailyReward:
    store: CoinStore
    amount: int = 100
    _last_claim: dict[int, float] = field(default_factory=dict)

    def can_claim(self, user_id: int, now: float) -> bool:
        return now - self._last_claim.get(user_id, 0) > DAY

    def claim(self, user_id: int, now: float) -> None:
        self._last_claim[user_id] = now
        self.store.add_coins(user_id, self.amount)

# main.py creates sqlite + DailyReward(store=SqliteCoinStore(conn)); tests pass a fake store.
```

Behaviour is identical, including the bug that cooldowns reset on restart. Fixing that (persisting `last_claim`) is the next, separate commit.

### Recipe 4: replace a type switch with a registry (Luau)

Not run — check before use.
```lua
-- BEFORE: every new item edits this function
local function useItem(player: Player, itemId: string)
	if itemId == "speed_potion" then
		applySpeed(player, 1.5, 30)
	elseif itemId == "heal_potion" then
		heal(player, 50)
	elseif itemId == "coin_bag" then
		CurrencyService.add(player, 250)
	-- 40 more branches...
	end
end
```

Not run — check before use.
```lua
--!strict
-- AFTER: shared/Config/ItemDefs.luau holds data; server/Items/Effects.luau holds behaviour by effect kind
local ItemDefs = {
	speed_potion = { effect = "speed", multiplier = 1.5, seconds = 30 },
	heal_potion  = { effect = "heal", amount = 50 },
	coin_bag     = { effect = "coins", amount = 250 },
}

local Effects: { [string]: (Player, any) -> () } = {
	speed = function(player, def) applySpeed(player, def.multiplier, def.seconds) end,
	heal  = function(player, def) heal(player, def.amount) end,
	coins = function(player, def) CurrencyService.add(player, def.amount) end,
}

local function useItem(player: Player, itemId: string): boolean
	local def = ItemDefs[itemId]
	if not def then return false end              -- unknown item: same as before (nothing happened)
	local run = Effects[def.effect]
	if not run then
		warn(`No effect handler for {def.effect}`)
		return false
	end
	run(player, def)
	return true
end
```

New items with an existing effect are now data only. A test iterates `ItemDefs` and asserts every `effect` has a handler, so a typo fails CI instead of failing silently in a live server.

### Recipe 5: replace inheritance with composition (Unity C#)

Not run — check before use.
```csharp
// BEFORE: Enemy : Character : Damageable : MonoBehaviour, with overrides at every level.
// A flying, poisonous, shielded enemy needs yet another subclass.

// AFTER: small components, each one job, configured per prefab
public sealed class Health : MonoBehaviour
{
    [SerializeField] private int _max = 10;
    public int Current { get; private set; }
    public event System.Action<int>? Damaged;
    public event System.Action? Died;
    private void Awake() => Current = _max;
    public void Apply(int amount)
    {
        if (Current <= 0) return;
        Current = System.Math.Max(0, Current - amount);
        Damaged?.Invoke(amount);
        if (Current == 0) Died?.Invoke();
    }
}

public sealed class Shield : MonoBehaviour
{
    [SerializeField] private int _absorb = 5;
    public int Absorb(int incoming)
    {
        var blocked = System.Math.Min(_absorb, incoming);
        _absorb -= blocked;
        return incoming - blocked;
    }
}

// Damage entry point composes whatever components the prefab has
public static class DamageRouting
{
    public static void Hit(GameObject target, int amount)
    {
        if (target.TryGetComponent(out Shield shield)) amount = shield.Absorb(amount);
        if (amount > 0 && target.TryGetComponent(out Health health)) health.Apply(amount);
    }
}
```

Migrate one subclass at a time: add the components to its prefab, route damage through `DamageRouting`, characterize with a PlayMode test, then delete the override.

### Recipe 6: expand and contract for data and API changes

Renaming a database column, a JSON field, a save-file key or an API field while old code (or old clients, or old saves) still exists is never one step. It is three:

| Phase | Database / save data | API / events | Can roll back? |
|---|---|---|---|
| **Expand** | Add the new column/field; write both old and new; read old | Add the new field alongside the old one | Yes |
| **Migrate** | Backfill new from old in batches; switch reads to new (behind a flag) | Clients move to the new field; monitor use of the old one | Yes (flip the flag) |
| **Contract** | Stop writing old; later drop it after a full release cycle | Remove the old field in a new API version | Only by restoring from backup |

Not run — check before use. (PostgreSQL; run each phase as its own migration and deploy.)
```sql
-- Expand (deploy 1): new nullable column; app writes both display_name and full_name
ALTER TABLE users ADD COLUMN display_name text;

-- Migrate (deploy 2): backfill in batches to avoid long locks, then switch reads behind a flag
UPDATE users SET display_name = full_name
WHERE id IN (SELECT id FROM users WHERE display_name IS NULL LIMIT 5000);
-- repeat until 0 rows updated

-- Contract (deploy 3, at least one release later): stop writing full_name, then drop it
ALTER TABLE users DROP COLUMN full_name;
```

The same three phases apply to Roblox player data (add the field with a default in the template, migrate on load with a schema version, remove the old key only after every active profile has loaded once) and to desktop settings files ([[Schema Design Indexes and Migrations]], [[DataStores, Session Locking and ProfileStore]], [[Configuration and Feature Flags]]).

### Recipe 7: callbacks to async/await (TypeScript / Node)

Not run — check before use.
```ts
// BEFORE: nested callbacks; errors in the inner callback are lost
function syncUser(id: string, done: (err: Error | null) => void) {
  db.getUser(id, (err, user) => {
    if (err) return done(err);
    api.push(user, (err2) => {
      if (err2) return done(err2);
      db.markSynced(id, done);
    });
  });
}

// AFTER: same order of operations, errors propagate, callers can await
import { promisify } from "node:util";
const getUser = promisify(db.getUser.bind(db));
const push = promisify(api.push.bind(api));
const markSynced = promisify(db.markSynced.bind(db));

export async function syncUser(id: string): Promise<void> {
  const user = await getUser(id);
  await push(user);
  await markSynced(id);
}
```

Keep the callback version as a thin wrapper (`syncUserCb = (id, done) => syncUser(id).then(() => done(null), done)`) until every caller has moved, then delete it.

## Refactoring a codebase with an AI agent: prompts that work

The rules in "Refactoring with an AI assistant" above become concrete prompts:

```text
Refactor only. Goal: extract the invoice total calculation from app/api/invoices/route.ts into
features/invoices/pricing.ts as a pure function, and call it from the route.
Constraints:
- No behaviour change. Keep the same rounding, the same order of operations, the same error messages.
- Do not fix bugs. If you notice one, list it at the end under "Possible bugs (not fixed)".
- Do not rename public functions, routes, database fields or environment variables.
- Do not add dependencies.
- Run `npm test` and the characterization tests in tests/characterize/ before and after; paste both results.
- Keep the diff under ~150 lines; if it needs more, stop and propose a sequence of smaller steps.
```

```text
Plan only, no code. Using the Mikado method, list the prerequisites that block moving
`features/levels` out of `src/bot.ts`. Show them as a tree with leaves first. For each leaf, give the
smallest commit that completes it and the test that proves it.
```

### What great looks like for a refactor

- [ ] Characterization tests existed and passed **before** the first refactor commit, and were reviewed by a person.
- [ ] Every commit is either `refactor:` (no behaviour change) or `fix:`/`feat:` (behaviour change with a test), never both.
- [ ] The diff per commit is small enough to review in a few minutes; no 40-file AI diffs.
- [ ] Bugs found along the way are listed, then fixed in their own commits or recorded in the backlog.
- [ ] Risky replacements ran in shadow mode or behind a flag, and the old path was deleted with its flag.
- [ ] Persisted data changes followed expand → migrate → contract, with a backup and a test that loads the old shape.
- [ ] A guard (lint rule, architecture test, agent instruction) prevents the old smell from coming back.

### Common AI mistakes when refactoring

| Mistake | How to catch it |
|---|---|
| "Improves" logic while moving it (changes `>=` to `>`, drops an `else`) | Characterization tests; review conditionals line by line |
| Updates snapshots/golden files to make tests pass | Review snapshot diffs before code diffs; reject unexplained changes |
| Renames public APIs, DB columns or event names as part of "cleanup" | "Do not rename public names" constraint; contract tests |
| Moves code and reformats the whole file in the same commit | Ask for formatting as its own commit, or run the formatter first |
| Deletes "unused" code that is used by reflection, XAML bindings, remotes or string-keyed lookups | Search for string usages; run the app, not just the tests |
| Replaces a working library call with a hand-written version | "Do not add or remove dependencies" constraint |

## Pitfalls

- **Refactoring everything** instead of where you're working.
- **Mixing refactor and behaviour change** in one commit.
- **Characterization tests that assert what code *should* do**, which then fail and get "fixed" by changing the code.
- **Snapshots with unscrubbed timestamps/paths**, so they fail on every run and get blindly re-approved.
- **Hand-editing what the IDE can do automatically.**
- **Forgetting XAML string bindings** when renaming view model members.
- **Shadow mode with side effects.**
- **A rewrite branch that lives for months** without shipping.
- **Renaming persisted fields in one step** (DB column, save key, JSON property), which breaks old data, old clients or rollback. Use expand → migrate → contract.
- **Golden files re-recorded without review**, so a behaviour change slips in as "updated snapshots".

## Checklist

- [ ] The change point and seam are identified.
- [ ] Characterization tests pin current behaviour, with scrubbed snapshots reviewed by a human.
- [ ] Each refactor step is a separate green commit with no behaviour change.
- [ ] Behaviour changes found along the way are listed and fixed in their own commits.
- [ ] Transitional constructors/overloads are `[Obsolete]` with a removal plan.
- [ ] Risky replacements are behind a flag with shadow comparison.
- [ ] User data has a backup before any migration.

## Quick reference

| Situation | Technique |
|---|---|
| Can't test because of `new` inside | Parameterise constructor + transitional ctor |
| Can't test because of `DateTime.Now` | `TimeProvider` |
| Can't test because of `static` OS calls | Wrap static behind an interface |
| Need new logic in a monster method | Sprout method/class |
| Need behaviour before/after a method | Wrap method |
| Replacing a whole subsystem | Branch by abstraction + flag + shadow run |
| Goal blocked by many prerequisites | Mikado method |
| Don't understand the code | Scratch refactor, then revert |

## FAQ

**How many characterization tests do I need before I start?**
Enough to cover the paths through the code you're about to touch, not the whole class. A rough guide: one snapshot per distinct input shape (empty, typical, huge, odd encoding) plus one per branch you can see. Run a coverage tool or Stryker.NET to check the tests really reach the change point ([[Mutation Testing and Code Coverage]]).

**Can I refactor with no tests at all?**
Only with the IDE's automated refactorings marked "Yes" in the Step 3 table (rename, extract method, inline, extract interface). They're behaviour-preserving by construction. Anything that moves logic between classes needs tests first.

**A snapshot captured a bug that users depend on. Do I fix it?**
Keep it pinned during the refactor. Then decide on purpose: fix it with a release-notes entry, or keep it and write down why. Changing it quietly in a refactor commit is the one wrong answer.

**How long should an `[Obsolete]` transitional constructor stay?**
Until the compiler warning list is empty, which is usually a few releases. Add the removal to your backlog with a date, and make warnings fail the build once the count reaches zero (`<WarningsAsErrors>CS0618</WarningsAsErrors>`) so it can't come back.

**How do I refactor Roblox code when Studio has no test explorer?**
Move the logic into pure ModuleScripts and test them with Jest Lua (or run them under Lune outside Studio) ([[Testing Roblox Games]], [[Luau Beyond Roblox - Lune and Standalone Tooling]]). Code that touches `Instance`s gets a thin wrapper you check with a play-test script.

**Should I let an AI assistant do the whole refactor in one go?**
No. Give it one named refactoring per request with "no behaviour change; list bugs, don't fix them", and review every diff for changed conditions and reordered side effects. See the AI section above and [[Working with AI Coding Assistants]].

**When can I delete the old path after a strangler fig or branch by abstraction?**
After the new path has been the default for a full release cycle with zero shadow mismatches, and you've shipped a build that can still *read* old data. Delete the flag in the same change; leftover flags with dead code behind them caused the Knight Capital loss ([[Postmortems - Outages, Data Loss and Bad Deploys]]).

**Is it worth refactoring code I'm going to replace in six months?**
Only enough to make today's change safe (a sprout or wrap). Spending a week on code with a known end date is the "refactoring everything" pitfall in another form.

**What do I do when a refactor turns into a week-long branch?**
Stop, revert to the last green commit, and use the Mikado method: write down the prerequisites, do the leaves on the main branch, and ship each one.

**Which refactoring should come first in a messy codebase?**
The one on the path of the next feature or bug, scored with the method in [[Architecture Anti-Patterns Checklist]]. Recipes 1 (extract rules) and 3 (globals into an object) usually unlock testing for everything else.

**How do I refactor a database schema without downtime?**
Expand → migrate → contract (Recipe 6), one deploy per phase, with backfills in small batches and reads switched behind a flag.

## Unverified / changes fast

- Verify scrubber APIs and default date scrubbing.
- Stryker.NET current support for .NET 10/11 test projects.
- Jest Lua `toMatchSnapshot` behaviour inside Studio vs under a CLI runner, and its current require paths (**unverified**).
- *(Added 2026-12-01, not run)* Vitest `it.each` naming with `%i` and `toMatchSnapshot` storage; `util.promisify` with `bind` for callback APIs with custom signatures. The recipes are illustrative patterns, not tested code.

## Real-world references

- [[Reading List - Books for App and Game Developers]] — Feathers' *Working Effectively with Legacy Code* and Fowler's *Refactoring*, the two books this note is built on.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — section 6, Slack desktop's "rewrite that wasn't a rewrite": a strangler-style rebuild that shipped incrementally.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Knight Capital (reused flag over dead code) and GitLab (destructive operation without a tested backup): the two lessons behind "delete flags" and "back up before migrating".
- [[Reference Repos - Roblox and Luau]] — Jest Lua, ProfileStore and Lune for the Roblox worked example.
- [[Reference Repos - Windows Desktop Apps]] — large real C# apps (PowerToys, Files) to practise reading and seam-finding on.
- Martin Fowler, *Refactoring* catalogue — https://refactoring.com/catalog/ — the names of the standard refactorings.
- Verify (snapshot testing for .NET) — https://github.com/VerifyTests/Verify — scrubbers, parameters and the diff tool setup.
- Stryker.NET — https://stryker-mutator.io/docs/stryker-net/introduction/ — mutation testing to check characterization tests actually catch changes.

## Sources

- https://www.martinfowler.com/bliki/StranglerFigApplication.html — strangler fig.
- https://martinfowler.com/bliki/OriginalStranglerFigApplication.html — the 2004 original.
- https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig — pattern write-up.
- https://wikipedia.com/wiki/Characterization_test — characterization tests.
- https://blog.jetbrains.com/dotnet/2024/07/11/snapshot-testing-in-net-with-verify/ — Verify intro.
- https://blog.ploeh.dk/2025/11/03/empirical-characterization-testing/ — listed in search results, not opened.
- Sprout/wrap, seams and the Mikado method are from Michael Feathers' *Working Effectively with Legacy Code* (2004) and Ellnestam & Brolund's *The Mikado Method* (2014), from memory.

## Related

- [[Snapshot Testing with Verify]] · [[Test Doubles Mocking and OS Seams]] · [[Unit Testing in .NET]]
- [[Architecture Anti-Patterns Checklist]] — what to refactor first
- [[Architecture Styles for Small Apps]] — the target structure
- [[Configuration and Feature Flags]] — flags for branch by abstraction
- [[Working with AI Coding Assistants]] — AI-assisted changes
- [[Testing Roblox Games]] · [[DataStores, Session Locking and ProfileStore]] — the Roblox worked example
- [[Testing TypeScript, Python and Rust Code]] — test runners for the TS/Python characterization tests
- [[Schema Design Indexes and Migrations]] — expand and contract in depth
- [[Reviewing AI-Generated Code Checklist]] — reviewing AI refactors
- [[Software Architecture MOC]]
