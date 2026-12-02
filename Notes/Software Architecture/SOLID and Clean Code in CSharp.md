---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, solid]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Each SOLID rule as smell, fix and test impact in C# 14 / .NET 10, with notes-app, tray-tool and Discord-bot code, a before/after refactor, clean-code habits and the cases where SOLID makes code worse."
use-when: ["reviewing a class that keeps changing for unrelated reasons", "deciding whether a new interface is worth it", "refactoring a god service into testable pieces", "teaching an AI assistant the house style for C# classes", "making Win32 or file IO code testable"]
stack: [csharp, dotnet, wpf, winui, typescript, python, unity]
level: intermediate
---

# SOLID and Clean Code in C#

> [!summary] TL;DR
> - SOLID is five refactoring targets, not an up-front ceremony. Write the simple version; refactor on the **second** variation; abstract on the **third**.
> - **SRP and DIP pay the most** in desktop apps: keep UI, file IO, HTTP and Win32 out of the rules, and let the rules own the interfaces they need.
> - **ISP is a security tool**: a component that only receives `INotebookReader` *cannot* write notes, and a bot command that only gets `IChannelPoster` *cannot* ban anyone.
> - Cheap bug-killers: nullable on, `sealed` by default, records for data, value objects for IDs, `TimeProvider` instead of `DateTime.Now`.
> - Delete interfaces that have one implementation and no test using them. Over-applied SOLID is an anti-pattern too.

## Use this note when

- A class changes for several unrelated reasons, or a `switch` on "type" appears in several places.
- You are deciding whether a new interface, base class or plug-in point earns its keep.
- You want code an AI assistant can extend without breaking: small classes with one job, explicit dependencies.
- **Read instead:** [[Design Patterns That Matter in Apps]] for the concrete patterns (Strategy, Decorator…), [[Architecture Styles for Small Apps]] for where interfaces live across projects, [[MVVM and Dependency Injection]] for DI wiring, [[Refactoring Legacy Code Safely]] for getting a scary class under test first.

## The five rules in one table

| Rule | One-line meaning | Smell you notice | Typical fix | Test impact |
|---|---|---|---|---|
| **S** Single Responsibility | A class has one reason to change | Format, crypto and UI wording edits all touch one file | Split into collaborators; one orchestrator | Each piece tested alone; fewer mocks per test |
| **O** Open/Closed | Add behaviour by adding code, not editing old code | The same `switch` on a kind in five places | Strategy list or keyed services | New case = new test class, old tests untouched |
| **L** Liskov Substitution | A subtype must keep the base type's promises | `NotSupportedException` or silent no-ops in overrides | Split the contract, or drop the inheritance | Contract tests run against every implementation |
| **I** Interface Segregation | Clients depend only on what they use | Fakes implement 12 methods to test 1 | Role interfaces (`INotebookReader`, `INotebookWriter`) | Tiny hand-written fakes, no mocking library |
| **D** Dependency Inversion | Policy owns abstractions; details implement them | Rules reference `Registry`, `File`, `HttpClient`, WPF | Port interface in Core, adapter in Windows project | Core tests run in milliseconds, no OS needed |

```mermaid
flowchart LR
    subgraph Before["Before: everything depends on concrete IO"]
        VM1[NotesViewModel] --> EX1[NotesExporter]
        EX1 --> FS1[File.WriteAllText]
        EX1 --> AES1[Aes.Create]
        EX1 --> DLG1[MessageBox.Show]
    end
    subgraph After["After: policy depends on abstractions"]
        VM2[NotesViewModel] --> UC[ExportNotes use case]
        UC --> IF[IExportFormat]
        UC --> IFS[IFileSystem]
        UC --> ICR[INoteCrypto]
        CSV[CsvFormat] -.implements.-> IF
        JSON[EncryptedJsonFormat] -.implements.-> IF
    end
```

> Rule of thumb for a solo developer: write the simple version first. When the **second** variation turns up, refactor toward SOLID. When the **third** turns up, the abstraction has earned its place.

## S: Single Responsibility

**Problem it solves:** a class that changes for several reasons breaks in surprising ways. A crypto tweak breaks the CSV export because both live in one method, and every test needs a real disk and a message box.

**Smell:** one class changes for several unrelated reasons, for example a file format change, a crypto change *and* a UI wording change.

Not run — check before use.
```csharp
// BEFORE: 4 reasons to change in one method
public sealed class NotesExporter
{
    public void Export(Notebook notebook, string path)
    {
        var json = JsonSerializer.Serialize(notebook);              // format
        var bytes = Encrypt(Encoding.UTF8.GetBytes(json), "pw");    // crypto (and a hard-coded secret!)
        File.WriteAllBytes(path, bytes);                            // IO
        MessageBox.Show("Exported!");                               // UI
    }
    private static byte[] Encrypt(byte[] data, string pw) => /* ... */ data;
}
```

Not run — check before use.
```csharp
// AFTER: each piece has one job; the use case only orchestrates
public interface IExportFormat
{
    string Id { get; }                 // "csv", "json-encrypted"
    string FileExtension { get; }
    byte[] Write(IReadOnlyList<Note> notes, ExportOptions options);
}

public sealed record ExportOptions(bool IncludeAttachments, ReadOnlyMemory<byte>? Key);

public interface IFileSystem
{
    void WriteAllBytes(string path, byte[] bytes);
    bool DirectoryExists(string path);
}

public sealed class ExportNotes(IEnumerable<IExportFormat> formats, IFileSystem fs, TimeProvider clock)
{
    private readonly Dictionary<string, IExportFormat> _formats = formats.ToDictionary(f => f.Id);

    public Result<string> Run(Notebook notebook, string formatId, string folder, ExportOptions options)
    {
        if (!_formats.TryGetValue(formatId, out var format))
            return Result<string>.Fail(new Error("export.unknown_format", $"No export format '{formatId}'."));
        if (!fs.DirectoryExists(folder))
            return Result<string>.Fail(new Error("export.no_folder", "That folder no longer exists."));

        var bytes = format.Write(notebook.Notes, options);
        var name = $"notes-{clock.GetLocalNow():yyyyMMdd-HHmm}{format.FileExtension}";
        var path = Path.Combine(folder, name);
        fs.WriteAllBytes(path, bytes);
        return Result<string>.Ok(path);   // the ViewModel decides how to tell the user
    }
}
```

`Result<T>` is defined in [[Error Handling Result Types and Resilience]]. `TimeProvider` has been built into .NET since version 8, so tests can use a fake clock (`Microsoft.Extensions.TimeProvider.Testing`'s `FakeTimeProvider`) instead of `DateTime.Now`.

**How to find the responsibilities:** list the *people or forces* that could ask for a change. "The CSV spec", "the security review", "the UX copywriter" and "Windows file rules" are four actors, so four places. SRP is about reasons to change, not "does one thing" in the tiniest sense.

**When not to split:** a 60-line class with two closely related jobs that always change together (parse and validate a hotkey string) is fine. Splitting it makes readers open two files for one idea.

**Testing implication:** the use case above needs three trivial fakes. The "before" version needs a real file system, a real dialog and a hard-coded password, which is why nobody tested it.

## O: Open/Closed

**Problem it solves:** adding the fifth export format, cloud provider or chat integration should not mean editing (and re-testing) four that already work.

**Smell:** adding a new case means editing a `switch` that lives in five places.

The fix is to make the variation a **plug-in point** (a list of strategies, see [[Design Patterns That Matter in Apps]]). Adding an Obsidian Markdown export becomes *one new class plus one DI line*:

Not run — check before use.
```csharp
services.AddSingleton<IExportFormat, CsvFormat>();
services.AddSingleton<IExportFormat, EncryptedJsonFormat>();
services.AddSingleton<IExportFormat, ObsidianMarkdownFormat>(); // new: nothing else edited
```

Don't apply OCP to everything up front. A `switch` over a closed set that rarely grows (log levels, the three app themes) is fine, and with C# pattern matching it is often clearer. On .NET 11 a C# 15 `closed` hierarchy or `union` makes such a switch **exhaustive at compile time**, which is the opposite trade-off: closed for extension, but the compiler tells you every place to update ([[State Machines for Apps and Games]]).

| Variation grows… | Prefer |
|---|---|
| Often, and others (plugins, you later) add cases | Strategy list / keyed services (OCP) |
| Rarely, and every case must be handled everywhere | `switch` expression over an enum, a closed hierarchy or a union |
| Per-user, at runtime | Data (a JSON rule table) rather than classes |

## L: Liskov Substitution

**Problem it solves:** callers written against `INotebookStore` must not need `if (store is ReadOnlyNotebookStore)` checks. Once they do, polymorphism has failed and every new subtype is a landmine.

**Smell:** a subclass throws `NotSupportedException` or quietly ignores a call that the base type promises to handle.

Not run — check before use.
```csharp
// BEFORE: ReadOnlyNotebookStore "is a" INotebookStore but breaks Save
public class ReadOnlyNotebookStore : INotebookStore
{
    public Notebook Load() => /* ... */ new();
    public void Save(Notebook n) => throw new NotSupportedException(); // surprises every caller
}
```

The fix is to split the contract so a type only promises what it can do. That leads straight into ISP.

Other LSP breaks that show up in apps:
- An override that **tightens preconditions**: the base accepts any path, the subclass throws on network paths.
- An override that **weakens postconditions**: the base `Save` is atomic, the "fast" subclass writes in place and can corrupt the file on power loss.
- **Behavioural drift in async code**: one implementation of `IForegroundAppDetector.Current()` blocks for 2 seconds on WMI while the others return instantly, freezing callers that assumed "cheap".

**Contract tests** catch these. Write one abstract test class against the interface and run it for every implementation:

Not run — check before use.
```csharp
public abstract class NotebookReaderContract
{
    protected abstract INotebookReader CreateWithNotes(params Note[] notes);

    [Fact]
    public void Load_returns_every_note_it_was_given()
    {
        var reader = CreateWithNotes(new Note(NoteId.New(), "Shopping list"), new Note(NoteId.New(), "Trip ideas"));
        Assert.Equal(2, reader.Load().Notes.Count);
    }

    [Fact]
    public void Load_twice_returns_equal_snapshots()
    {
        var reader = CreateWithNotes(new Note(NoteId.New(), "Shopping list"));
        Assert.Equal(reader.Load().Notes.Select(n => n.Id), reader.Load().Notes.Select(n => n.Id));
    }
}

public sealed class FileNotebookStoreTests : NotebookReaderContract
{
    protected override INotebookReader CreateWithNotes(params Note[] notes) => TestStores.FileStoreWith(notes);
}

public sealed class BackupSnapshotStoreTests : NotebookReaderContract
{
    protected override INotebookReader CreateWithNotes(params Note[] notes) => TestStores.SnapshotWith(notes);
}
```

## I: Interface Segregation

**Problem it solves:** fat interfaces force every implementer and every fake to carry members it doesn't use, and give every consumer more power than it needs.

Not run — check before use.
```csharp
public interface INotebookReader { Notebook Load(); }
public interface INotebookWriter { void Save(Notebook notebook); }

public sealed class FileNotebookStore : INotebookReader, INotebookWriter { /* both */ }
public sealed class BackupSnapshotStore : INotebookReader { /* read-only: honest contract */ }

// Consumers ask only for what they use:
public sealed class SearchService(INotebookReader reader) { /* can never write by accident */ }
```

Register one instance under both interfaces so readers and writers see the same object:

Not run — check before use.
```csharp
services.AddSingleton<FileNotebookStore>();
services.AddSingleton<INotebookReader>(sp => sp.GetRequiredService<FileNotebookStore>());
services.AddSingleton<INotebookWriter>(sp => sp.GetRequiredService<FileNotebookStore>());
```

Small interfaces are also easier to fake in tests. In security-sensitive code they shrink the blast radius: the search code *cannot* write notes. The worked example below applies the same idea to a bot with admin powers.

**When not to segregate:** an interface used by exactly one consumer with exactly the members it needs is already segregated. Splitting `IClock` into `INowProvider` and `ITodayProvider` is noise.

## D: Dependency Inversion

High-level policy (the "pause the focus timer after 5 minutes idle" rule) should not depend on low-level detail (the Win32 `GetLastInputInfo` call). Both depend on an abstraction owned by the policy side:

Not run — check before use.
```csharp
// Owned by the core/policy project
public interface IIdleDetector { TimeSpan IdleTime { get; } }

public sealed class AutoPausePolicy(IIdleDetector idle, IFocusSession session, IOptionsMonitor<FocusSettings> settings)
{
    public void Tick()
    {
        if (session.IsRunning && idle.IdleTime >= settings.CurrentValue.PauseAfterIdle)
            session.Pause(PauseReason.Idle);
    }
}

// Owned by the Windows adapter project
internal sealed partial class Win32IdleDetector : IIdleDetector
{
    [StructLayout(LayoutKind.Sequential)]
    private struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool GetLastInputInfo(ref LASTINPUTINFO plii);

    public TimeSpan IdleTime
    {
        get
        {
            var info = new LASTINPUTINFO { cbSize = (uint)Marshal.SizeOf<LASTINPUTINFO>() };
            if (!GetLastInputInfo(ref info)) return TimeSpan.Zero;
            return TimeSpan.FromMilliseconds(unchecked((uint)Environment.TickCount - info.dwTime));
        }
    }
}
```

The test that DIP buys you:

Not run — check before use.
```csharp
public sealed class FakeIdle : IIdleDetector { public TimeSpan IdleTime { get; set; } }

[Fact]
public void Pauses_when_idle_longer_than_setting()
{
    var idle = new FakeIdle { IdleTime = TimeSpan.FromMinutes(6) };
    var session = new FakeSession { IsRunning = true };
    var settings = new TestOptionsMonitor<FocusSettings>(new FocusSettings { PauseAfterIdle = TimeSpan.FromMinutes(5) });

    new AutoPausePolicy(idle, session, settings).Tick();

    Assert.Equal(PauseReason.Idle, session.LastPauseReason);
}
```

`TestOptionsMonitor<T>` is a ten-line hand-written class (return a fixed `CurrentValue`, no-op `OnChange`). DI wiring itself is covered in [[MVVM and Dependency Injection]] and isn't repeated here. Where interfaces live is covered in [[Architecture Styles for Small Apps]]. More seam techniques for OS calls are in [[Test Doubles Mocking and OS Seams]].

**DIP is not "DI".** Dependency *injection* is passing dependencies in through the constructor. Dependency *inversion* is about **who owns the interface**. If `IIdleDetector` lived in the Windows project, Core would still reference Windows code, so the dependency would not be inverted.

## Worked refactor: a tray app's `CaptureRuleManager`

A real-world shaped god class from a screenshot tray tool (it picks where to save a capture based on the app in the foreground), then the SOLID version.

Not run — check before use.
```csharp
// BEFORE: 400 lines in the real thing; this is the shape
public sealed class CaptureRuleManager
{
    public static CaptureRuleManager Instance { get; } = new();       // static mutable singleton
    private readonly List<CaptureRule> _rules = [];

    public void Load() =>
        _rules.AddRange(JsonSerializer.Deserialize<List<CaptureRule>>(
            File.ReadAllText(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "SnapTool", "rules.json")))!);

    public void OnCaptured(string exe, byte[] png)
    {
        var r = _rules.FirstOrDefault(x => x.Exe.Equals(exe, StringComparison.OrdinalIgnoreCase));
        if (r is null) return;
        if (r.Destination == "folder") File.WriteAllBytes(Path.Combine(r.Folder, $"{Guid.NewGuid()}.png"), png); // destination switch #1 of 4
        else if (r.Destination == "imgur") Imgur.Upload(png);
        TrayIcon.ShowBalloon($"Saved with {r.Name}");                   // UI from the rules
        File.AppendAllText("log.txt", $"{DateTime.Now}: {r.Name}\n");    // IO + untestable time
    }
}
```

Not run — check before use.
```csharp
// AFTER: rules in Core, details behind ports, one orchestrating use case
public interface IRuleStore { Task<IReadOnlyList<CaptureRule>> LoadAsync(CancellationToken ct); }
public interface ICaptureDestination { string Id { get; } Task<Result> SaveAsync(CaptureRule rule, ReadOnlyMemory<byte> png, CancellationToken ct); }
public interface IUserNotifier { void Info(string message); }

public sealed class RuleMatcher
{
    public CaptureRule? Match(ProcessName exe, IReadOnlyList<CaptureRule> rules) =>
        rules.FirstOrDefault(r => r.Process == exe);                 // ProcessName normalises case
}

public sealed class SaveCaptureForForegroundApp(
    IRuleStore store, RuleMatcher matcher, IEnumerable<ICaptureDestination> destinations,
    IUserNotifier notify, ILogger<SaveCaptureForForegroundApp> log)
{
    private readonly Dictionary<string, ICaptureDestination> _destinations = destinations.ToDictionary(d => d.Id);

    public async Task HandleAsync(ProcessName exe, ReadOnlyMemory<byte> png, CancellationToken ct)
    {
        var rule = matcher.Match(exe, await store.LoadAsync(ct));
        if (rule is null || !_destinations.TryGetValue(rule.DestinationId, out var destination)) return;

        var result = await destination.SaveAsync(rule, png, ct);
        if (!result.IsSuccess) { log.LogWarning("Save failed: {Code}", result.Error!.Code); return; }

        log.LogInformation("Saved capture with {Rule}", rule.Name);  // ILogger adds the timestamp
        notify.Info($"Saved with {rule.Name}");
    }
}
```

What changed and why:

| Before | After | Rule |
|---|---|---|
| `CaptureRuleManager.Instance` | Constructor injection, registered once | DIP, testability |
| `if Destination == "imgur"` in four places | `ICaptureDestination` with `FolderDestination` / `ImgurDestination` | OCP |
| Tray balloon inside the rule | `IUserNotifier` port | SRP |
| `File.AppendAllText` + `DateTime.Now` | `ILogger` | SRP, deterministic tests |
| `string exe` compared with `OrdinalIgnoreCase` | `ProcessName` value object | Primitive obsession fixed |

Do this refactor in the order in [[Refactoring Legacy Code Safely]]: characterization tests first, one extraction per commit.

## Clean code habits that pay off in C#

| Habit | Why | C# feature |
|---|---|---|
| Turn on nullable everywhere | Kills a whole class of crashes | `<Nullable>enable</Nullable>`, `TreatWarningsAsErrors` |
| Use immutable data for messages, settings and DTOs | Safe to share across threads and easy to diff | `record`, `init`, `required` members |
| Use guard clauses instead of nested `if`s | Happy path stays unindented | `ArgumentNullException.ThrowIfNull`, `ArgumentOutOfRangeException.ThrowIfNegative` |
| Name things by intent | `PauseTimerAfterIdle()` beats `DoCheck2()` | – |
| Keep functions small with one level of abstraction each | Easy to read and test | Local functions for helpers |
| Write comments that explain *why* | Code already says *what* | `// Win32 tick count wraps every 49.7 days` |
| Avoid primitive obsession | `GameId`, `ProfileName` can't be swapped by mistake | `readonly record struct GameId(string Value)` |
| Inject time, randomness and IO | Deterministic tests | `TimeProvider`, `RandomNumberGenerator`, a file system interface |
| Seal by default | Cheaper, clearer intent, no accidental inheritance | `sealed class` |
| Keep one public type per file, with folders matching features | Easy to navigate | – |
| Return early, fail loudly on bugs | Bugs surface at the cause | `UnreachableException`, `Debug.Assert` |
| Prefer composition over inheritance | No fragile base classes | Constructor-injected collaborators |
| Keep analyzers on | Catches style and correctness drift | `<AnalysisLevel>latest-recommended</AnalysisLevel>` ([[Static Analysis and Nullable Reference Types]]) |

Value objects are worth showing in full because they prevent real bugs, like a profile name passed where a process name belongs:

Not run — check before use.
```csharp
public readonly record struct ProcessName
{
    public string Value { get; }
    public ProcessName(string value)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(value);
        // Normalise once: "Game.EXE" -> "game.exe"
        var v = value.Trim().ToLowerInvariant();
        if (!v.EndsWith(".exe", StringComparison.Ordinal)) v += ".exe";
        Value = v;
    }
    public override string ToString() => Value;
}
```

(The earlier version of this snippet assigned `Value` twice; assigning a local first is clearer and works with a get-only property in any C# version.) Watch the `default(ProcessName)` trap: a `record struct` can always be default-constructed with `Value == null`. Validate at boundaries, or use a `sealed record class` when "no value" must be impossible. More on value objects and IDs in [[Domain Modelling for Apps]].

### Newer C# features that help (verify against your LangVersion)

- **C# 12 primary constructors**, used above for services. Their parameters are captured mutable fields, so don't reassign them. Assign to a `readonly` field if you want the compiler to stop you.
- **C# 14 (`net10.0`, LTS)** adds the `field` keyword for properties with a backing field, which removes boilerplate in view models that don't use the toolkit generators. It also adds extension members (`extension(T receiver) { ... }` blocks).
- **C# 15 (`net11.0`, STS, released 2026-11-10)** adds `union` types and `closed` hierarchies, which make "one of N states" types exhaustive at compile time, plus extension indexers and labeled `break`/`continue`. See [[State Machines for Apps and Games]]. Staying on .NET 10 LTS means you don't get these yet.

### The same ideas in TypeScript

Not run — check before use.
```typescript
// DIP in TS: the core owns a type, the Tauri/Electron adapter implements it
export interface IdleDetector { idleMs(): number }

export function shouldAutoPause(idle: IdleDetector, running: boolean, pauseAfterMs: number): boolean {
  return running && idle.idleMs() >= pauseAfterMs;
}

// Value object via a branded type: a ProfileName can't be passed as a ProcessName
type Brand<T, B extends string> = T & { readonly __brand: B };
export type ProcessName = Brand<string, "ProcessName">;
export const processName = (raw: string): ProcessName => {
  const v = raw.trim().toLowerCase();
  return (v.endsWith(".exe") ? v : v + ".exe") as ProcessName;
};
```

TypeScript is structurally typed, so "interfaces" are cheap and fakes are plain object literals. The SRP and DIP advice is identical. See [[TypeScript Essentials for Apps]].

## Decision guide

| Situation | Do this |
|---|---|
| First implementation, no variation yet | Concrete `sealed` class, no interface |
| Class touches OS, disk, network, clock or UI | Interface (port) owned by the caller's project, even with one implementation |
| Second implementation appears | Extract interface or strategy now |
| Test needs to fake it and it's not IO | Prefer a real instance; fake only if slow or nondeterministic |
| Interface has 8+ members and consumers use 2 | Split into role interfaces |
| Subclass throws `NotSupportedException` | Split the contract or replace inheritance with composition |
| Same `switch` in 3+ places and cases grow | Strategy list / keyed DI |
| Same `switch` in 3+ places and cases are fixed | Keep the switch; make it exhaustive (closed hierarchy on .NET 11) |

## Worked example

The `CaptureRuleManager` refactor above covers SRP and DIP in an example screenshot tool. This one shows **ISP and LSP**, which matter most when a component can do real damage, using a Discord moderation bot, and SRP in a Roblox script.

### Example Discord moderation bot: narrow interfaces as a security boundary

**Before.** One `IGuildService` with 14 members was injected into every command module: `/meme`, the welcome handler, the auto-mod filter, `/ban` and the raid alarm. `/meme` only needs to post a message, yet it could call `BanAsync` and `DeleteMessagesAsync`. A "dry-run mode" (for testing new auto-mod rules on a live server) was implemented as a class that threw `NotSupportedException` from every write method.

Not run — check before use.
```csharp
// BEFORE: one fat interface, and an implementation that breaks its contract
public interface IGuildService
{
    IReadOnlyList<MemberInfo> Members { get; }
    Task SendAsync(ChannelId channel, string text, CancellationToken ct);
    Task BanAsync(UserId user, string reason, CancellationToken ct);
    Task DeleteMessagesAsync(ChannelId channel, int count, CancellationToken ct);
    Task RecordAsync(ModAction action);
    // ...9 more
}

public sealed class DryRunGuild : IGuildService
{
    public Task BanAsync(UserId user, string reason, CancellationToken ct) => throw new NotSupportedException(); // LSP violation
    public Task DeleteMessagesAsync(ChannelId channel, int count, CancellationToken ct) => throw new NotSupportedException();
    // ...callers only find out at runtime, usually in the middle of a raid
}
```

**After.** Split by **what each consumer is allowed to do**, not by technical layer. The compiler now enforces least privilege, and the dry-run guild is honest because it simply doesn't implement the moderation interface.

Not run — check before use.
```csharp
public interface IMemberReader
{
    IReadOnlyList<MemberSummary> Members { get; }               // names, roles, join dates
    Task<MemberHistory> GetHistoryAsync(UserId id, LookupPurpose purpose, CancellationToken ct); // audited
}

public interface IChannelPoster                             // what /meme needs, nothing else
{
    Task<Result<Unit>> SendAsync(ChannelId channel, string text, CancellationToken ct);
}

public interface IModerationActions
{
    Task<Result<Unit>> BanAsync(UserId user, string reason, CancellationToken ct);
    Task<Result<Unit>> DeleteMessagesAsync(ChannelId channel, int count, CancellationToken ct);
}

public interface IModLog { Task RecordAsync(ModAction action); }

// The live guild connection implements all of them…
public sealed class LiveGuild : IMemberReader, IChannelPoster, IModerationActions, IModLog { /* ... */ }

// …the dry-run guild only what it can honour. No NotSupportedException anywhere.
public sealed class DryRunGuild : IMemberReader, IModLog { /* logs what it would have done */ }

// Consumers ask for the smallest interface they need
public sealed class MemeCommand(IChannelPoster poster) { /* can post, can't read members, can't ban */ }
public sealed class BanCommand(IMemberReader members, IModerationActions mod, IModLog log) { /* ... */ }
public sealed class RaidAlarm(IMemberReader members, IModLog log, TimeProvider clock) { /* can only watch and record */ }
```

Registration forwards each interface to the same scoped instance, so there's still one guild object per server the bot is handling ([[Composition Roots and Dependency Injection Design]]):

Not run — check before use.
```csharp
services.AddScoped<LiveGuild>();
services.AddScoped<IMemberReader>(sp => sp.GetRequiredService<LiveGuild>());
services.AddScoped<IChannelPoster>(sp => sp.GetRequiredService<LiveGuild>());
services.AddScoped<IModerationActions>(sp => sp.GetRequiredService<LiveGuild>());
services.AddScoped<IModLog>(sp => sp.GetRequiredService<LiveGuild>());
```

**What changed in practice.**
- A security review of `/meme` reads one constructor and knows the worst it can do.
- The dry-run guild is **substitutable** wherever `IMemberReader` is expected (LSP holds), and `BanCommand` simply can't be constructed with it, which the compiler reports instead of a runtime crash.
- Tests get small fakes: `FakePoster` is five lines, not a 14-member stub.
- `TimeProvider` in `RaidAlarm` makes the "ten joins in a minute" test instant with `FakeTimeProvider` (package `Microsoft.Extensions.TimeProvider.Testing`, 11.0.1 on NuGet as of 2026-11-28). See [[Discord Bots Build Guide]].

### Roblox game: SRP for a shop script

A 600-line `ShopServer` script handled remotes, price lookup, currency deduction, inventory insertion, DataStore saves and UI messages. The split follows "one reason to change" per module:

| Module | Changes when… |
|---|---|
| `shared/Config/ShopItems` | a designer changes prices or adds items |
| `shared/Rules/ShopRules` (pure) | purchase rules change (level gates, limits) |
| `server/services/CurrencyService` | currency rules change |
| `server/services/InventoryService` | inventory shape changes |
| `server/services/ShopService` | the purchase flow changes: validate → spend → grant, all-or-nothing |

Not run — check before use.
```lua
--!strict
-- server/services/ShopService.lua — orchestrates; owns no data itself
local ShopRules = require(game.ReplicatedStorage.Shared.Rules.ShopRules)
local ShopItems = require(game.ReplicatedStorage.Shared.Config.ShopItems)

local ShopService = {}

function ShopService.buy(player: Player, itemId: string): (boolean, string?)
	local item = ShopItems[itemId]
	if not item then return false, "unknown_item" end
	local ok, why = ShopRules.canBuy(InventoryService.view(player), item)
	if not ok then return false, why end
	if not CurrencyService.trySpend(player, item.price, "shop:" .. itemId) then return false, "insufficient_funds" end
	if not InventoryService.add(player, itemId, 1) then
		CurrencyService.refund(player, item.price, "shop_refund:" .. itemId)   -- keep it all-or-nothing
		return false, "inventory_full"
	end
	return true
end

return ShopService
```

`ShopRules.canBuy` is pure and unit-tested; the services own their data; the remote handler is three lines that call `ShopService.buy` ([[Game Architecture - Loop, Systems and ECS]]).

### Unity game: LSP and OCP in a weapon hierarchy

**Before.** `Weapon : MonoBehaviour` had `virtual Fire()`, `virtual Reload()` and `virtual Aim()`. `Sword : Weapon` overrode `Reload()` with `throw new NotSupportedException()`, and `Grenade : Weapon` overrode `Aim()` to do nothing. The player controller called `weapon.Reload()` on the R key; picking up a sword and pressing R crashed the input script, and a designer could not add a charge-up bow without editing `Weapon` and every subclass.

**After.** Capabilities are separate, small interfaces (ISP), each weapon implements only what it can honour (LSP), and the controller asks for a capability instead of assuming one. New weapon kinds are new components; nothing existing changes (OCP).

Not run — check before use.
```csharp
// Scripts/Gameplay/Weapons/Capabilities.cs
public interface IAttack { void Attack(AttackContext ctx); }
public interface IReloadable { bool CanReload { get; } void Reload(); }
public interface IChargeable { void BeginCharge(); void ReleaseCharge(AttackContext ctx); }

public readonly struct AttackContext
{
    public readonly UnityEngine.Vector3 Origin, Direction;
    public AttackContext(UnityEngine.Vector3 origin, UnityEngine.Vector3 direction) { Origin = origin; Direction = direction; }
}
```

Not run — check before use.
```csharp
// Scripts/Gameplay/Weapons/Pistol.cs — attacks and reloads; never pretends to charge
public sealed class Pistol : UnityEngine.MonoBehaviour, IAttack, IReloadable
{
    [UnityEngine.SerializeField] private int _magazine = 12;
    private int _rounds;
    public bool CanReload => _rounds < _magazine;
    private void Awake() => _rounds = _magazine;
    public void Attack(AttackContext ctx) { if (_rounds > 0) { _rounds--; /* raycast via the damage system */ } }
    public void Reload() => _rounds = _magazine;
}

// Scripts/Gameplay/Weapons/Sword.cs — attacks only; there is no Reload to throw from
public sealed class Sword : UnityEngine.MonoBehaviour, IAttack
{
    public void Attack(AttackContext ctx) { /* overlap sphere in front, via the damage system */ }
}
```

Not run — check before use.
```csharp
// Scripts/Gameplay/Player/WeaponInput.cs — asks for capabilities; no type checks on concrete classes
public sealed class WeaponInput : UnityEngine.MonoBehaviour
{
    private UnityEngine.GameObject? _equipped;

    public void Equip(UnityEngine.GameObject weapon) => _equipped = weapon;

    public void OnReloadPressed()
    {
        if (_equipped != null && _equipped.TryGetComponent(out IReloadable r) && r.CanReload) r.Reload();
        // A sword simply has no IReloadable: nothing happens, nothing throws
    }

    public void OnFirePressed(AttackContext ctx)
    {
        if (_equipped != null && _equipped.TryGetComponent(out IAttack a)) a.Attack(ctx);
    }
}
```

`TryGetComponent` works with interfaces in Unity (**check** in the Unity version in use). Damage maths stays in the pure `Game.Core` assembly so it is testable without scenes ([[Game Architecture - Loop, Systems and ECS]], [[Unity 6 Crash Course]]).

## SOLID in TypeScript, Python and Luau

Outside C#, SOLID is mostly about **modules and function signatures**, not class hierarchies. The same five ideas, idiomatically:

| Rule | TypeScript | Python | Luau |
|---|---|---|---|
| S | One reason to change per module; split `invoice.ts` into `pricing.ts`, `pdf.ts`, `repo.ts` | Same, per module | One reason to change per ModuleScript |
| O | A registry `Record<Kind, Handler>`; new kind = new entry | `dict[str, Callable]` registry or entry points | Table of handlers ([[Refactoring Legacy Code Safely]] Recipe 4) |
| L | Every implementation of an interface passes the same contract tests | `Protocol` + parametrised contract tests | Same tests run over every module that claims the shape |
| I | Accept `Pick<Service, "send">` or a narrow interface, not the whole service | Small `Protocol`s per role | Pass only the functions a module needs |
| D | Functions take ports as parameters; the composition root passes real ones | Same, with `Protocol` types checked by mypy/pyright | Pass service tables into `new(...)` / `Init(services)` |

**ISP as least privilege in TypeScript.** Narrow what a feature can call by its parameter type, the same as the Discord C# example:

Not run — check before use.
```ts
// infra/guild.ts — the full adapter
export interface GuildApi {
  send(channelId: string, text: string): Promise<void>;
  ban(userId: string, reason: string): Promise<void>;
  deleteMessages(channelId: string, count: number): Promise<void>;
  members(): Promise<{ id: string; roles: string[] }[]>;
}

// features/memes/command.ts — the type says exactly what this feature may do
type Poster = Pick<GuildApi, "send">;

export function memeCommand(guild: Poster) {
  return async (channelId: string) => {
    await guild.send(channelId, "Here is your meme.");
    // guild.ban(...) is a compile error here
  };
}
```

A type narrowing is not a runtime sandbox (the object still has `ban` at runtime), so for real isolation pass a wrapper object that only has the allowed method: `memeCommand({ send: (c, t) => api.send(c, t) })`.

**LSP with contract tests in Python.** One test suite, run against every implementation of a port, is how LSP is enforced in practice:

Not run — check before use.
```python
# tests/test_store_contract.py — every NoteStore implementation must pass the same promises
import pytest

from notes.stores import InMemoryNoteStore, SqliteNoteStore

@pytest.fixture(params=["memory", "sqlite"])
def store(request, tmp_path):
    if request.param == "memory":
        return InMemoryNoteStore()
    return SqliteNoteStore(tmp_path / "notes.db")

def test_saved_note_can_be_read_back(store):
    store.save("n1", "hello")
    assert store.get("n1") == "hello"

def test_missing_note_returns_none_not_error(store):
    assert store.get("missing") is None

def test_save_overwrites(store):
    store.save("n1", "a")
    store.save("n1", "b")
    assert store.get("n1") == "b"

def test_list_is_sorted_by_id(store):
    for i in ("b", "a", "c"):
        store.save(i, i)
    assert [n for n, _ in store.list()] == ["a", "b", "c"]
```

A new implementation (a cloud store, an encrypted store) is substitutable only when it passes this file unchanged. The same trick works in TypeScript with `describe.each` and in C# with an abstract test class.

## What great looks like

- [ ] Each class or module can be described in one sentence without "and".
- [ ] Core/rules code depends only on interfaces or function parameters it owns; no UI, IO, clock or SDK imports.
- [ ] Every interface has a second implementation, a used fake, or sits at an IO boundary.
- [ ] No implementation throws "not supported" for something its interface promises; contract tests run over every implementation.
- [ ] Consumers receive the narrowest interface that lets them work, especially where actions are destructive or touch secrets.
- [ ] New variants are added by adding code (a class, a registry entry), not by editing shared `switch`es.
- [ ] Nothing is abstract "for later": abstractions appear at the second or third variation.

## Telling an AI agent to apply SOLID without over-engineering

```markdown
## Class/module design rules
- One responsibility per class/module. If a change mixes UI, rules and IO, split along those lines.
- Interfaces (or Protocols / narrow types) only at IO boundaries, for a second implementation, or for a fake that tests use.
  Do not create IFooService for a single class with no fake.
- Accept the narrowest dependency: role interfaces / Pick<> types / small Protocols. Destructive capabilities
  (ban, delete, pay, decrypt) are separate interfaces handed only to the code that needs them.
- Never implement an interface method by throwing NotSupported/NotImplemented. Split the interface instead.
- New variant of an existing concept = new class or registry entry. Do not extend a switch on type strings.
- Time, randomness, file system and network are injected (TimeProvider, clock param, fs port).
- Every implementation of a port must pass the shared contract tests in tests/contracts/.
```

### Common AI mistakes with SOLID

| Mistake | Effect | Fix |
|---|---|---|
| An interface and a factory for every class | Twice the files, no flexibility | Concrete classes until a seam or a second variant |
| Deep inheritance ("BaseService" → "BaseCrudService" → …) for reuse | Fragile base classes, LSP breaks | Composition and small helpers |
| `throw new NotImplementedException()` in generated implementations | Runtime crashes when the path is hit | Narrow interfaces; finish or remove the member |
| Passes the whole `client`/`guild`/`db` object into every function | No least privilege, hard to test | Narrow parameter types |
| Splits a 60-line class into eight 8-line classes | Logic impossible to follow | Split by reason to change, not by line count |
| Calls `DateTime.Now`, `Date.now()`, `random` directly in rules | Flaky, untestable rules | Inject clock and RNG |

## Pitfalls

- **Interface for every class** ("`IFooService` with one implementation, forever") adds files without adding flexibility. Only create an interface when there is a second implementation, a test fake you actually use, or a layer boundary.
- **Too many tiny classes** can make the flow of a feature impossible to follow. If you have to open eight files to understand "export", inline some of them.
- **Speculative generality** means building plug-in points for features nobody asked for. YAGNI (you aren't gonna need it) beats OCP when you're one person.
- **Base classes for code reuse** (`ViewModelBase` with 30 helpers). Inheritance couples every subclass to every helper. Prefer small injected services or extension members.
- **Mocking libraries hiding bad design.** If a test needs 9 `Setup` calls, the class has too many responsibilities. Fix the design, not the test.
- **Interfaces in the wrong project.** `INotebookStore` declared in the SQLite adapter project means Core references the adapter. Move it to Core.
- **Anaemic value objects.** A `record struct Email(string Value)` with no validation is just a longer string. Validate in the constructor.

## Checklist

- [ ] Each class can be described in one sentence without "and".
- [ ] Core project has no reference to WPF, WinUI, `System.Net.Http`, `Microsoft.Win32` or EF Core.
- [ ] Every interface has a second implementation, a used fake, or sits at an IO boundary.
- [ ] No `NotSupportedException` in an override of something the base type promises.
- [ ] Time, randomness and file IO are injected.
- [ ] IDs and normalised strings are value objects, not raw `string`.
- [ ] Classes are `sealed` unless designed for inheritance.
- [ ] Nullable is on and warnings are errors.

## Quick reference

| Need | API |
|---|---|
| Fake time | `TimeProvider`, `FakeTimeProvider` (package `Microsoft.Extensions.TimeProvider.Testing`) |
| Secure random | `RandomNumberGenerator.GetInt32`, `RandomNumberGenerator.GetString` (.NET 8+) |
| Guard clauses | `ArgumentNullException.ThrowIfNull`, `ArgumentException.ThrowIfNullOrWhiteSpace`, `ObjectDisposedException.ThrowIf` |
| Register one object under two interfaces | `AddSingleton<T>()` then `AddSingleton<I>(sp => sp.GetRequiredService<T>())` |
| Several implementations | `IEnumerable<IExportFormat>` injection, or `AddKeyedSingleton` (.NET 8+) |
| Unreachable code | `throw new UnreachableException()` (.NET 7+) |

## FAQ

**Which SOLID principle matters most in a small desktop app?**
SRP and DIP: keep UI, IO and Win32 out of the rules, and let the rules own the interfaces. ISP becomes the most valuable one in security-sensitive code: anything holding secrets, or a bot with admin powers.

**Should every service have an interface?**
No. Add one at real seams (OS, driver, file system, network, clock) or when a second implementation or a test fake exists. Otherwise inject the concrete sealed class.

**Is throwing `NotSupportedException` from an interface method ever OK?**
Rarely; it usually means the interface is too wide (an LSP smell). Split the interface so each implementation can honour everything it declares, as in the worked example.

**How small should methods and classes be?**
Small enough to name honestly and test, not a line count. A 40-line method that reads top to bottom is better than eight 5-line methods you have to jump between ([[Reading List - Books for App and Game Developers]] has the caveats on *Clean Code*).

**Why `sealed` by default?**
It documents that the class isn't designed for inheritance, lets the JIT devirtualise calls, and avoids accidental fragile base classes. Unseal deliberately when you design for extension.

**Does SOLID apply to Luau?**
Yes, as module design: one reason to change per module, pure rule modules, and services that depend on small tables of functions passed in, as in the Roblox example.

**How do I teach an AI assistant this house style?**
Put five lines in the instructions file: sealed by default, records for data, value objects for IDs, interfaces only at seams, `TimeProvider` not `DateTime.Now`. Then review against the checklist above ([[Coding Conventions - CSharp, TypeScript and Luau]]).

**What's the fastest way to see SRP violations?**
Look at git history: a class that changes in commits about unrelated features (UI tweak, file format, licence check) has several responsibilities.

## Unverified / changes fast

- C# 15 feature list is taken from the Microsoft Learn "What's new in C# 15" page dated 2026-11-10. Union and closed-hierarchy details could still get servicing changes.
- `FakeTimeProvider` package name is from memory; check NuGet. *(2026-11-28: confirmed as `Microsoft.Extensions.TimeProvider.Testing`, 11.0.1 on NuGet.)*
- *(Added 2026-12-01, not run)* Unity `TryGetComponent` with interface type parameters; the TypeScript, Python and Unity code is illustrative.

## Real-world references

- [[Reading List - Books for App and Game Developers]] — *A Philosophy of Software Design* (deep modules), *Refactoring* (Fowler), and *Clean Code* 2nd ed. (2025) with the caveats listed there.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and Files for SRP at module scale in C#.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — over-broad access paths are a recurring root cause.
- Robert C. Martin, "The Principles of OOD" (original SOLID articles index) — http://butunclebob.com/ArticleS.UncleBob.PrinciplesOfOod
- Barbara Liskov and Jeannette Wing, "A Behavioral Notion of Subtyping" (1994) — https://dl.acm.org/doi/10.1145/197320.197383
- Microsoft Learn, "Framework Design Guidelines" — https://learn.microsoft.com/dotnet/standard/design-guidelines/

## Sources

- https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-15 — C# 15 features (unions, closed hierarchies, extension indexers, labeled break/continue), checked 2026-11.
- https://infoq.com/news/2026/11/dotnet-11-release — .NET 11 release coverage, checked 2026-11.
- https://devblogs.microsoft.com/dotnet/?p=61205 — .NET 11 announcement dated 2026-11-10 (seen in search results, not opened), checked 2026-11.
- https://api.nuget.org/v3-flatcontainer/microsoft.extensions.timeprovider.testing/index.json — package exists, latest 11.0.1, checked 2026-11-28.
- The SOLID material itself is general knowledge (Robert C. Martin's principles); no page was needed for it.

## Related

- [[Design Patterns That Matter in Apps]] — the patterns that implement OCP and DIP
- [[Architecture Styles for Small Apps]] — where ports and adapters live
- [[Domain Modelling for Apps]] — value objects, entities and invariants
- [[Refactoring Legacy Code Safely]] — how to get a god class under test before splitting it
- [[Architecture Anti-Patterns Checklist]] — the review list
- [[Test Doubles Mocking and OS Seams]] · [[Unit Testing in .NET]] · [[Modern CSharp Cheat Sheet]]
- [[Unity 6 Crash Course]] · [[Testing TypeScript, Python and Rust Code]] — the Unity and contract-test examples
- [[Software Architecture MOC]]
