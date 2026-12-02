---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, design-patterns]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "The eight GoF-style patterns that keep showing up in desktop utilities, games and tools (Strategy, Observer, Command, Factory, Adapter, Decorator, State, Null Object) in modern C#, with the lighter C# built-in alternative, when not to use each, tests, and TypeScript/Luau versions."
use-when: ["choosing between interchangeable algorithms (hardware backend, export format, generator mode)", "adding undo/redo, hotkeys or macros", "wrapping an OS or vendor API so it can be faked", "adding caching, logging or retry around an existing service", "deciding which pattern fits a design problem"]
stack: [csharp, dotnet, wpf, typescript, luau, python, gdscript]
level: intermediate
---

# Design Patterns That Matter in Apps

> [!summary] TL;DR
> - Learn eight patterns well: **Strategy, Observer, Command, Factory, Adapter, Decorator, State, Null Object**. The other GoF patterns rarely pay off in a solo app.
> - Reach for the **C# built-in first**: `Func<>` delegates, `event`, keyed DI, `ActivatorUtilities`, records. Use the full class-based pattern only when you need names, state or several members.
> - **Adapters at OS and vendor boundaries** are what make everything else testable. **Decorators** are the clean home for caching and logging (never log secrets).
> - Undo/redo = command objects that remember old values, a capped undo list, a redo stack cleared on new actions, merging for typing, transactions for multi-step edits. Full treatment in [[Undo Redo and Command History]].
> - A pattern that has one implementation and no test fake is just indirection. Delete it.

## Use this note when

- You recognise a design problem ("I need to pick an algorithm at runtime", "this SDK is horrible to test") and want the matching pattern and its cheapest C# form.
- You are asking an AI assistant to implement a feature and want to tell it which pattern to use.
- **Read instead:** [[SOLID and Clean Code in CSharp]] for the principles behind these, [[State Machines for Apps and Games]] for State in depth, [[Event-Driven Design Inside an App]] for app-wide Observer (event bus), [[Undo Redo and Command History]] for the full undo system, [[Game Programming Patterns]] for game-loop, pooling and ECS patterns.

## Which pattern for which problem

| Problem you have | Pattern | Lighter C# alternative | Real apps that do this |
|---|---|---|---|
| One job, several interchangeable algorithms | **Strategy** | `Func<>` delegate or keyed DI | Lobby or invite code generators (random vs words), image exporters, hardware vendor backends |
| Things must react to changes without the source knowing them | **Observer** | `event`, `INotifyPropertyChanged`, messenger | Every MVVM binding; VS Code's `onDidChange*` events |
| Actions need to be queued, logged, bound to hotkeys or undone | **Command** | `ICommand` / `RelayCommand` (no undo) | Photoshop history panel, VS Code command palette, Figma undo |
| Creating an object needs runtime info or hides a choice | **Factory** | `Func<T>`, `ActivatorUtilities` | Editor windows per document; per-monitor controllers |
| A third-party or OS API doesn't fit your interface | **Adapter** | Thin wrapper class | Every cross-platform app's file/clipboard layer |
| Add caching, logging or retry around an interface without editing it | **Decorator** | Polly pipeline, DI decoration | ASP.NET Core middleware, `HttpClient` delegating handlers |
| Behaviour depends on a mode, with legal transitions | **State** | Enum plus transition table | Media players, game menus, connection status |
| "No implementation" must not mean `null` checks everywhere | **Null Object** | A do-nothing class | `NullLogger<T>`, analytics opt-out |

```mermaid
flowchart TD
    Q[What varies?] --> A{The algorithm}
    Q --> B{Who needs to know about a change}
    Q --> C{When/how an action runs}
    Q --> D{Which concrete type to create}
    Q --> E{An API you don't own}
    Q --> F{Extra behaviour around a call}
    Q --> G{Behaviour by mode}
    A --> S[Strategy]
    B --> O[Observer]
    C --> CM[Command]
    D --> FA[Factory]
    E --> AD[Adapter]
    F --> DE[Decorator]
    G --> ST[State]
```

## Strategy

**Problem it solves:** a family of algorithms for the same job, chosen by setting, hardware or user, without `if/else` chains that grow with each new case.

**Example:** a multiplayer game's lobby-code generator offers random codes or easy-to-say word codes, or a screenshot tool picks an image encoder per format.

Not run — check before use.
```csharp
public interface ICodeStrategy
{
    string Name { get; }
    string Generate(CodeRequest request);
}

public sealed record CodeRequest(int Length, bool IncludeDigits, int Words = 3);

public sealed class RandomCharsStrategy : ICodeStrategy
{
    private const string Upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";    // no 'I', 'O' (ambiguous when read aloud)
    private const string Digits = "23456789";                    // no '0', '1'

    public string Name => "random";

    public string Generate(CodeRequest r)
    {
        var alphabet = Upper + (r.IncludeDigits ? Digits : "");
        // RandomNumberGenerator.GetString is uniform and cryptographically secure (.NET 8+)
        return RandomNumberGenerator.GetString(alphabet, r.Length);
    }
}

public sealed class WordCodeStrategy(IWordList words) : ICodeStrategy
{
    public string Name => "words";
    public string Generate(CodeRequest r) =>
        string.Join('-', Enumerable.Range(0, r.Words)
            .Select(_ => words[RandomNumberGenerator.GetInt32(words.Count)]));
}

public interface IWordList { int Count { get; } string this[int i] { get; } }
```

**Choosing at runtime with keyed services (.NET 8+):**

Not run — check before use.
```csharp
services.AddKeyedSingleton<ICodeStrategy, RandomCharsStrategy>("random");
services.AddKeyedSingleton<ICodeStrategy, WordCodeStrategy>("words");

public sealed class LobbyViewModel(IServiceProvider sp)
{
    public string Generate(string mode, CodeRequest r) =>
        sp.GetRequiredKeyedService<ICodeStrategy>(mode).Generate(r);
}
```

Injecting `IServiceProvider` is a mild service-locator smell. A cleaner alternative when the set is known: inject `IEnumerable<ICodeStrategy>` and build a dictionary by `Name`, which also lets the UI list the modes.

Not run — check before use.
```csharp
public sealed class CodeGenerator(IEnumerable<ICodeStrategy> strategies)
{
    private readonly Dictionary<string, ICodeStrategy> _byName = strategies.ToDictionary(s => s.Name);
    public IReadOnlyCollection<string> Modes => _byName.Keys;
    public string Generate(string mode, CodeRequest r) => _byName[mode].Generate(r);
}
```

**The lighter version:** if a strategy is one method with no state, a `Func<CodeRequest, string>` is a perfectly good strategy.

**When not to use it:** two cases that will never grow (light/dark), or when the "strategies" share 90% of their code (use a parameter instead).

**Testing:** each strategy gets its own tests (length, alphabet, entropy). The consumer is tested with a fake strategy that returns a fixed string.

**TypeScript version:** a record of functions is idiomatic.

Not run — check before use.
```typescript
type Strategy = (req: { length: number; symbols: boolean }) => string;
const strategies: Record<"random" | "pin", Strategy> = {
  random: ({ length }) => randomString(length),
  pin: ({ length }) => randomDigits(length),
};
```

## Observer

C# builds observer into the language with `event`. The three things that go wrong are **leaks**, **thread affinity** and **exceptions in handlers**.

Not run — check before use.
```csharp
public sealed class GameWatcher : IDisposable
{
    public event EventHandler<GameEventArgs>? GameStarted;
    public event EventHandler<GameEventArgs>? GameExited;

    private readonly ManagementEventWatcher _start, _stop; // WMI process trace (needs admin for some queries)

    public GameWatcher()
    {
        _start = new ManagementEventWatcher("SELECT * FROM Win32_ProcessStartTrace");
        _stop = new ManagementEventWatcher("SELECT * FROM Win32_ProcessStopTrace");
        _start.EventArrived += (_, e) => Raise(GameStarted, e);
        _stop.EventArrived += (_, e) => Raise(GameExited, e);
        _start.Start(); _stop.Start();
    }

    private void Raise(EventHandler<GameEventArgs>? handler, EventArrivedEventArgs e)
    {
        var name = (string)e.NewEvent.Properties["ProcessName"].Value;
        // Copy the delegate; invoke each subscriber separately so one bad handler can't stop the rest
        foreach (EventHandler<GameEventArgs> h in handler?.GetInvocationList() ?? [])
        {
            try { h(this, new GameEventArgs(name)); }
            catch (Exception ex) { Trace.TraceError($"GameWatcher subscriber failed: {ex}"); }
        }
    }

    public void Dispose() { _start.Dispose(); _stop.Dispose(); }
}
public sealed record GameEventArgs(string ProcessName);
```

The WMI trace classes may need elevation. [[Game Detection and Per-Game Profiles]] compares detection methods. (`GameEventArgs` derives from `object`, which `EventHandler<T>` has accepted since .NET 4.5.)

**Leak rule:** a long-lived publisher (singleton service) holds strong references to its subscribers. So a view model that subscribes must unsubscribe in `Dispose`, or use a weak messenger. [[MVVM and Dependency Injection]] covers `WeakReferenceMessenger`. For app-wide events see [[Event-Driven Design Inside an App]].

**Thread rule:** events fire on the publisher's thread. WMI events and timers arrive on a pool thread, so the UI side must marshal back with `Dispatcher.InvokeAsync`.

**Exception rule:** one throwing handler stops the remaining handlers of a multicast delegate. The loop above isolates each one.

**Variants worth knowing:**

| Variant | Use |
|---|---|
| `event EventHandler<T>` | One component's own notifications |
| `IObservable<T>` / Rx | Streams you want to filter, debounce, combine |
| `INotifyPropertyChanged` | Bindings (generated by CommunityToolkit.Mvvm 8.4.2) |
| `WeakReferenceMessenger` | View models that come and go |
| Typed event bus | App-wide domain facts |

**Luau version (Roblox):** `BindableEvent` or a signal library is Observer. Disconnect connections when the object is destroyed, or they leak just like C# events.

Not run — check before use.
```lua
--!strict
local Signal = {}
Signal.__index = Signal

export type Connection = { Disconnect: (self: Connection) -> () }

function Signal.new()
    return setmetatable({ _handlers = {} :: { [number]: (...any) -> () } }, Signal)
end

function Signal:Connect(fn: (...any) -> ()): Connection
    table.insert(self._handlers, fn)
    local handlers = self._handlers
    return {
        Disconnect = function()
            local i = table.find(handlers, fn)
            if i then table.remove(handlers, i) end
        end,
    } :: any
end

function Signal:Fire(...: any)
    for _, fn in table.clone(self._handlers) do   -- clone: handlers may disconnect while firing
        task.spawn(fn, ...)                        -- isolate errors per handler
    end
end

return Signal
```

Community libraries (GoodSignal-style) do this more efficiently; see [[Frameworks and Libraries]].

## Command, with undo and redo

A **command object** captures an action as data. That lets you bind it to buttons and hotkeys, log it, replay it as a macro, and undo it. WPF's `ICommand` covers only the first of those. Undo needs your own interface.

```mermaid
flowchart LR
    U[User action] --> C[Create command]
    C --> X[Execute]
    X --> P[Push on Undo stack]
    P --> R[Clear Redo stack]
    Z[Ctrl+Z] --> PU[Pop Undo] --> UN[command.Undo] --> PR[Push Redo]
    Y[Ctrl+Y] --> PO[Pop Redo] --> RE[command.Execute] --> PP[Push Undo]
```

Not run — check before use.
```csharp
public interface IUndoableCommand
{
    string Description { get; }          // shown as "Undo Rename profile"
    void Execute();
    void Undo();
    /// Return true if 'next' was absorbed into this command (e.g. typing coalescing).
    bool TryMerge(IUndoableCommand next) => false;
}

public sealed class UndoManager
{
    private readonly LinkedList<IUndoableCommand> _undo = new();
    private readonly Stack<IUndoableCommand> _redo = new();
    private readonly int _limit;
    private CompositeCommand? _openTransaction;

    public UndoManager(int limit = 200) => _limit = limit;

    public event EventHandler? Changed;
    public bool CanUndo => _undo.Count > 0;
    public bool CanRedo => _redo.Count > 0;
    public string? UndoText => _undo.Last?.Value.Description;
    public string? RedoText => _redo.TryPeek(out var c) ? c.Description : null;

    public void Do(IUndoableCommand cmd)
    {
        cmd.Execute();
        if (_openTransaction is not null) { _openTransaction.Add(cmd); return; }

        if (_undo.Last is { } last && last.Value.TryMerge(cmd)) { /* merged */ }
        else
        {
            _undo.AddLast(cmd);
            if (_undo.Count > _limit) _undo.RemoveFirst();   // cap memory
        }
        _redo.Clear();                                      // new action kills the redo branch
        Changed?.Invoke(this, EventArgs.Empty);
    }

    public void Undo()
    {
        if (_undo.Last is not { } node) return;
        _undo.RemoveLast();
        node.Value.Undo();
        _redo.Push(node.Value);
        Changed?.Invoke(this, EventArgs.Empty);
    }

    public void Redo()
    {
        if (!_redo.TryPop(out var cmd)) return;
        cmd.Execute();
        _undo.AddLast(cmd);
        Changed?.Invoke(this, EventArgs.Empty);
    }

    /// Group several edits (e.g. "Apply preset" touching 12 settings) into one undo step.
    public IDisposable BeginTransaction(string description)
    {
        var tx = new CompositeCommand(description);
        _openTransaction = tx;
        return new ActionDisposable(() =>
        {
            _openTransaction = null;
            if (tx.Count > 0) { _undo.AddLast(tx); _redo.Clear(); Changed?.Invoke(this, EventArgs.Empty); }
        });
    }

    private sealed class ActionDisposable(Action a) : IDisposable { public void Dispose() => a(); }
}

public sealed class CompositeCommand(string description) : IUndoableCommand
{
    private readonly List<IUndoableCommand> _parts = [];
    public string Description => description;
    public int Count => _parts.Count;
    public void Add(IUndoableCommand c) => _parts.Add(c);   // already executed by UndoManager.Do
    public void Execute() { foreach (var c in _parts) c.Execute(); }
    public void Undo() { for (int i = _parts.Count - 1; i >= 0; i--) _parts[i].Undo(); } // reverse order!
}
```

A concrete command, with typing coalescing so that renaming "Web thumbnails" doesn't take eight undo steps:

Not run — check before use.
```csharp
public sealed class SetProfileNameCommand(ExportProfile profile, string newName, TimeProvider clock) : IUndoableCommand
{
    private readonly string _oldName = profile.Name;
    private string _newName = newName;
    private DateTimeOffset _lastEdit = clock.GetUtcNow();

    public string Description => "Rename profile";
    public void Execute() => profile.Name = _newName;
    public void Undo() => profile.Name = _oldName;

    public bool TryMerge(IUndoableCommand next)
    {
        if (next is SetProfileNameCommand n && ReferenceEquals(n.Profile, profile)
            && clock.GetUtcNow() - _lastEdit < TimeSpan.FromSeconds(1))
        {
            _newName = n._newName; _lastEdit = clock.GetUtcNow();
            return true;
        }
        return false;
    }
    private ExportProfile Profile => profile;
}
```

Design rules that matter:
- Commands store **what they need to reverse**: the old value, not a reference to mutable state.
- Commands that touch the OS (writing the registry, changing system volume) must be **idempotent** and able to fail. Return a result, and don't push to the stack if `Execute` failed.
- **The memento alternative:** for small documents, snapshot the whole state (an immutable record) on each change and undo by restoring the snapshot. It's simpler and there's no per-command undo code. Use it when state is under about 1 MB.
- Wire Ctrl+Z and Ctrl+Y through `RelayCommand`s that call `UndoManager`, and refresh `CanExecute` on `Changed`.
- Known gaps in this sketch, fixed in [[Undo Redo and Command History]]: `Redo` doesn't apply the limit, nested transactions aren't supported, and an exception in `Execute` leaves the stacks unchanged but the document possibly half-changed.

**Commands without undo** are still useful: a command palette, hotkey bindings and macro recording all want "action as data with a name". Raycast, VS Code and PowerToys Command Palette are built around a registry of named commands ([[Raycast and PowerToys Command Palette Extensions]]).

## Factory

Use a factory when creating an object depends on runtime data, or when the caller shouldn't know which concrete type it gets.

Not run — check before use.
```csharp
// Factory delegate registered in DI: needs a runtime value (the profile) + DI services
public delegate ProfileEditorViewModel ProfileEditorFactory(ExportProfile profile);

services.AddTransient<ProfileEditorFactory>(sp =>
    profile => ActivatorUtilities.CreateInstance<ProfileEditorViewModel>(sp, profile));

// Caller
public sealed class ProfilesViewModel(ProfileEditorFactory createEditor)
{
    public ProfileEditorViewModel Open(ExportProfile p) => createEditor(p);
}
```

`ActivatorUtilities.CreateInstance` fills constructor parameters from DI and takes the extra arguments you pass. **Abstract factory** (a family of related objects, such as `IPlatformFactory` giving a matching `IClipboardService` and `ITrayIcon` for Windows, macOS or Linux in a cross-platform tray app) is worth it when whole families must match. It's overkill almost everywhere else.

Not run — check before use.
```csharp
public interface IPlatformFactory
{
    bool IsSupported { get; }
    IClipboardService CreateClipboard();
    ITrayIcon CreateTrayIcon();
}

// Picks the first platform whose APIs are present; falls back to a headless backend (no tray, in-memory clipboard)
public sealed class PlatformSelector(IEnumerable<IPlatformFactory> factories, HeadlessPlatformFactory fallback)
{
    public IPlatformFactory Select() => factories.FirstOrDefault(f => f.IsSupported) ?? fallback;
}
```

**When not to use it:** when `new` works and nothing varies. A factory around a single concrete type with no runtime parameter is ceremony.

**Testing:** factories are where tests swap the whole family at once (a `FakePlatformFactory` gives a fake clipboard and tray icon that agree with each other).

## Adapter

Wrap anything you don't own behind an interface shaped for **your** needs. That covers OS APIs, vendor SDKs, web APIs and clipboard access. It's the "adapter" in ports and adapters ([[Architecture Styles for Small Apps]]).

Not run — check before use.
```csharp
// Port: what the app needs
public interface ISecureClipboard
{
    Task CopyAsync(string secret, TimeSpan clearAfter, CancellationToken ct = default);
}

// Adapter: WPF + Win32 details live here only
public sealed class WpfSecureClipboard(TimeProvider clock) : ISecureClipboard
{
    public async Task CopyAsync(string secret, TimeSpan clearAfter, CancellationToken ct = default)
    {
        await Application.Current.Dispatcher.InvokeAsync(() => System.Windows.Clipboard.SetText(secret));
        try { await Task.Delay(clearAfter, clock, ct); }
        catch (OperationCanceledException) { return; }
        await Application.Current.Dispatcher.InvokeAsync(() =>
        {
            // Only clear if it still holds our secret (don't wipe something the user copied since)
            if (System.Windows.Clipboard.ContainsText() && System.Windows.Clipboard.GetText() == secret)
                System.Windows.Clipboard.Clear();
        });
    }
}
```

Keeping secrets out of clipboard history needs extra clipboard formats. See [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

**Adapter design rules:**
- Shape the port for **your use case**, not the vendor's API. `TrySetVolume(device, percent)` rather than `IAudioEndpointVolume.SetMasterVolumeLevelScalar(level, eventContext)`.
- **Translate errors at the adapter.** Vendor status codes become your `Error` codes; vendor exceptions never leak into Core.
- **Translate units.** Core Audio takes a 0.0–1.0 scalar (or decibels) while the app shows 0–100; the adapter maps between them.
- Keep adapters thin. If logic creeps in, move it to Core where it can be tested.

**Testing:** the adapter itself gets a few integration tests (skippable in CI when the hardware is missing). Everything above it uses a fake.

## Decorator

A decorator adds behaviour **around** an interface without changing the class or its callers. Typical layers are caching, logging, timing, retry and authorisation checks.

Not run — check before use.
```csharp
public interface IExchangeRates { Task<decimal> GetRateAsync(string from, string to, CancellationToken ct); }

public sealed class CachingExchangeRates(IExchangeRates inner, IMemoryCache cache) : IExchangeRates
{
    public Task<decimal> GetRateAsync(string from, string to, CancellationToken ct) =>
        cache.GetOrCreateAsync($"fx:{from}:{to}", e =>
        {
            e.AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(1);
            return inner.GetRateAsync(from, to, ct);
        })!;
}

public sealed class LoggingExchangeRates(IExchangeRates inner, ILogger<LoggingExchangeRates> log) : IExchangeRates
{
    public async Task<decimal> GetRateAsync(string from, string to, CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        try { return await inner.GetRateAsync(from, to, ct); }
        finally { log.LogDebug("Rate {From}->{To} took {Ms} ms", from, to, sw.ElapsedMilliseconds); }
    }
}

// Manual decoration in DI (no extra library): outermost = logging
services.AddHttpClient<HttpExchangeRates>();
services.AddSingleton<IExchangeRates>(sp =>
    new LoggingExchangeRates(
        new CachingExchangeRates(sp.GetRequiredService<HttpExchangeRates>(), sp.GetRequiredService<IMemoryCache>()),
        sp.GetRequiredService<ILogger<LoggingExchangeRates>>()));
```

Notes on the caching decorator:
- `IMemoryCache.GetOrCreateAsync<TItem>` returns `Task<TItem?>` (checked on Microsoft Learn). For `decimal`, the unconstrained `TItem?` is still `decimal`, so the `!` above only silences analysis; for reference types, handle `null`.
- `IMemoryCache` has **no stampede protection**: two concurrent calls for the same key both call the inner service. `HybridCache` (`Microsoft.Extensions.Caching.Hybrid`, works outside ASP.NET Core and down to .NET Standard 2.0) guarantees only one caller runs the factory per key:

Not run — check before use.
```csharp
services.AddHybridCache();

public sealed class HybridCachingExchangeRates(IExchangeRates inner, HybridCache cache) : IExchangeRates
{
    public async Task<decimal> GetRateAsync(string from, string to, CancellationToken ct) =>
        await cache.GetOrCreateAsync(
            $"fx:{from}:{to}",
            async token => await inner.GetRateAsync(from, to, token),
            new HybridCacheEntryOptions { Expiration = TimeSpan.FromHours(1), LocalCacheExpiration = TimeSpan.FromHours(1) },
            cancellationToken: ct);
}
```

- Build cache keys from the request only. Never put personal data, tokens or API keys into a key, because keys end up in logs and diagnostics.

The Scrutor library offers a `Decorate<TInterface, TDecorator>()` helper, but check its current API before you rely on it. For retry and timeouts, use a Polly pipeline instead of a hand-written decorator ([[Error Handling Result Types and Resilience]]).

**When not to use it:** for one-off logging inside a single method, just log. Decorators pay off when the same concern wraps several implementations or must be switchable.

**Testing:** test each decorator with a fake inner (`CountingExchangeRates` that counts calls) — "second call within an hour doesn't hit inner".

## State

The State pattern gives each mode its own class with its own `Handle()` methods, and moves the "what happens next" logic out of `if (mode == ...)` checks. It gets a full treatment, alongside transition tables and the Stateless library, in [[State Machines for Apps and Games]].

## Null Object

**Problem it solves:** optional collaborators (analytics, telemetry, a missing hardware backend, a disabled plugin) turn into `if (x != null)` everywhere, and someone always forgets one.

Not run — check before use.
```csharp
public interface IAnalytics { void Track(string evt, IReadOnlyDictionary<string, string>? props = null); }

public sealed class NoAnalytics : IAnalytics
{
    public static readonly NoAnalytics Instance = new();
    public void Track(string evt, IReadOnlyDictionary<string, string>? props = null) { }
}

// Composition root: respect the opt-out once, nowhere else
services.AddSingleton<IAnalytics>(sp =>
    sp.GetRequiredService<IOptions<PrivacySettings>>().Value.AnalyticsOptIn
        ? sp.GetRequiredService<VendorAnalytics>()
        : NoAnalytics.Instance);
```

The BCL uses this pattern: `NullLogger<T>.Instance`, `Stream.Null`, `TextWriter.Null`. **Don't** use a null object where "nothing happened" must be visible — a no-op `INoteWriter` would silently lose data.

## Patterns you can mostly skip in a solo app

| Pattern | Why it rarely pays | Exception |
|---|---|---|
| Singleton (GoF) | DI singleton lifetime does it without global state | – |
| Visitor | Pattern matching on records / closed hierarchies does it more simply | Compilers, AST tools |
| Abstract factory | One factory method is usually enough | Cross-platform backend families |
| Bridge, Flyweight, Interpreter | Niche | Flyweight for tile maps or glyph caches in games |
| Template Method | Inheritance-based; composition (strategy) is easier to test | Framework base classes you don't own |
| Mediator library (MediatR) | Licence changed in 2025; plain use-case classes suffice | See [[Architecture Styles for Small Apps]] |
| Repository over EF Core | `DbContext` already is one | When you must swap or fake storage |

## Worked example

### Example notes app: export formats with Strategy, Decorator and Null Object

**Before.** Export was one method with a `switch` on format, and every branch repeated the same safety steps (re-prompt for the PIN when locked notebooks are included, warn about plaintext, write atomically, log). Adding a JSON export meant copying a 60-line branch, and the Markdown branch had forgotten the plaintext warning.

Not run — check before use.
```csharp
// BEFORE: one switch, safety rules copied per branch (and missed in one)
public async Task ExportAsync(string format, string path)
{
    switch (format)
    {
        case "markdown":
            if (!await _prompt.ReauthAsync()) return;
            await File.WriteAllTextAsync(path, ToMarkdown(_notebook.Notes)); // no plaintext warning!
            _log.LogInformation("Exported {Count} notes", _notebook.Notes.Count);
            break;
        case "archive-encrypted":
            if (!await _prompt.ReauthAsync()) return;
            if (!await _prompt.ConfirmAsync("...")) return;
            // ...60 more lines
            break;
    }
}
```

**After.** Each pattern does one job:
- **Strategy**: one `INoteExporter` per format, chosen by key. Adding a format = one new class + one registration.
- **Decorator**: the safety steps wrap every exporter, so no format can skip them.
- **Null Object**: when export is disabled by policy (managed device, or free tier if you split it that way), a `DisabledExporter` explains why instead of `null` checks everywhere.

Not run — check before use.
```csharp
public enum ExportFormat { MarkdownZip, Json, EncryptedArchive }

public interface INoteExporter
{
    bool IsPlaintext { get; }
    Task<Result<int>> ExportAsync(IReadOnlyList<Note> items, Stream target, CancellationToken ct);
}

// Strategy implementations (format logic only, no prompts, no logging)
public sealed class MarkdownZipExporter : INoteExporter { public bool IsPlaintext => true; /* ... */ }
public sealed class JsonExporter : INoteExporter { public bool IsPlaintext => true; /* ... */ }
public sealed class EncryptedArchiveExporter(IKeyDerivation kdf) : INoteExporter { public bool IsPlaintext => false; /* ... */ }

// Decorator: the rules every export must follow
public sealed class GuardedExporter(INoteExporter inner, IUserPrompt prompt, ILogger<GuardedExporter> log) : INoteExporter
{
    public bool IsPlaintext => inner.IsPlaintext;

    public async Task<Result<int>> ExportAsync(IReadOnlyList<Note> items, Stream target, CancellationToken ct)
    {
        if (!await prompt.ReauthenticateAsync(ct)) return Result.Fail<int>(Errors.Export.ReauthFailed);
        if (inner.IsPlaintext && !await prompt.ConfirmPlaintextExportAsync(items.Count, ct))
            return Result.Fail<int>(Errors.Export.Cancelled);

        var result = await inner.ExportAsync(items, target, ct);
        log.LogInformation("Export {Format} finished: {Outcome}, {Count} notes",
            inner.GetType().Name, result.IsSuccess ? "ok" : result.Error.Code, items.Count); // never note content
        return result;
    }
}

// Null Object: policy says no
public sealed class DisabledExporter(string reason) : INoteExporter
{
    public bool IsPlaintext => false;
    public Task<Result<int>> ExportAsync(IReadOnlyList<Note> items, Stream target, CancellationToken ct)
        => Task.FromResult(Result.Fail<int>(Errors.Export.Disabled(reason)));
}

// Registration: keyed strategies, each wrapped in the decorator
services.AddKeyedTransient<INoteExporter>(ExportFormat.MarkdownZip,
    (sp, _) => Guard(sp, new MarkdownZipExporter()));
services.AddKeyedTransient<INoteExporter>(ExportFormat.Json,
    (sp, _) => Guard(sp, new JsonExporter()));
services.AddKeyedTransient<INoteExporter>(ExportFormat.EncryptedArchive,
    (sp, _) => Guard(sp, ActivatorUtilities.CreateInstance<EncryptedArchiveExporter>(sp)));

static INoteExporter Guard(IServiceProvider sp, INoteExporter inner) =>
    sp.GetRequiredService<IExportPolicy>().IsAllowed(out var why)
        ? new GuardedExporter(inner, sp.GetRequiredService<IUserPrompt>(), sp.GetRequiredService<ILogger<GuardedExporter>>())
        : new DisabledExporter(why);
```

The atomic write (temp file + replace) belongs to the caller that owns the `Stream`, so exporters stay pure and testable against a `MemoryStream`. A unit test per exporter checks format; one test on `GuardedExporter` with a fake inner exporter proves the prompts run for **every** format, which is the bug the old code had ([[Composition Roots and Dependency Injection Design]]).

### Roblox game: Strategy and Null Object for tool behaviour

Not run — check before use.
```lua
--!strict
export type ToolBehaviour = { activate: (player: Player, target: Vector3) -> () }

local Behaviours: { [string]: ToolBehaviour } = {
	Sword = { activate = function(player, target) --[[ melee hit check on server ]] end },
	Bow   = { activate = function(player, target) --[[ server raycast projectile ]] end },
}

local NoBehaviour: ToolBehaviour = { activate = function() end }   -- Null Object: unknown tools do nothing

Remotes.UseTool.OnServerEvent:Connect(function(player: Player, target: Vector3)
	if typeof(target) ~= "Vector3" then return end
	local tool = player.Character and player.Character:FindFirstChildOfClass("Tool")
	local kind = tool and tool:GetAttribute("Kind")
	local behaviour = (typeof(kind) == "string" and Behaviours[kind]) or NoBehaviour
	behaviour.activate(player, target)
end)
```

A new weapon is a new table entry, and an unknown or spoofed `Kind` falls through to the Null Object instead of erroring in the remote handler ([[Client-Server Architecture and Remote Security]]).

### Discord bot (Python): moderation actions with Strategy, Decorator and Null Object

**Before.** A discord.py moderation cog had `/punish` with a 200-line `if action == "warn" ... elif action == "timeout" ... elif action == "ban"` block. Each branch wrote its own audit-log message (two forgot), checked the moderator's role differently, and the `kick` branch did not check role hierarchy, so a moderator could kick an administrator.

**After.** Each action is a Strategy with one job; the rules every action must follow (permission and hierarchy check, audit log, DM the member) are Decorators applied to all of them; actions switched off for a server get a Null Object that explains why.

Not run — check before use. (Python 3.11+; the Discord-facing parts are behind a small port so this runs in tests without discord.py.)
```python
# features/moderation/actions.py
from __future__ import annotations

from dataclasses import dataclass
from datetime import timedelta
from typing import Protocol

@dataclass(frozen=True, slots=True)
class Case:
    guild_id: int
    moderator_id: int
    target_id: int
    reason: str
    duration: timedelta | None = None

@dataclass(frozen=True, slots=True)
class Outcome:
    ok: bool
    message: str                         # safe to show in the channel

class GuildPort(Protocol):               # Adapter boundary: the cog implements this with discord.py calls
    async def top_role_position(self, user_id: int) -> int: ...
    async def timeout(self, user_id: int, duration: timedelta, reason: str) -> None: ...
    async def kick(self, user_id: int, reason: str) -> None: ...
    async def ban(self, user_id: int, reason: str) -> None: ...
    async def dm(self, user_id: int, text: str) -> bool: ...
    async def audit(self, text: str) -> None: ...

class Action(Protocol):                  # Strategy interface
    name: str
    async def run(self, guild: GuildPort, case: Case) -> Outcome: ...

class Warn:
    name = "warn"
    async def run(self, guild: GuildPort, case: Case) -> Outcome:
        return Outcome(True, f"<@{case.target_id}> was warned.")

class Timeout:
    name = "timeout"
    async def run(self, guild: GuildPort, case: Case) -> Outcome:
        duration = case.duration or timedelta(minutes=10)
        if duration > timedelta(days=28):                    # Discord's timeout limit (check current docs)
            return Outcome(False, "Timeouts can be at most 28 days.")
        await guild.timeout(case.target_id, duration, case.reason)
        return Outcome(True, f"<@{case.target_id}> was timed out for {duration}.")

class Kick:
    name = "kick"
    async def run(self, guild: GuildPort, case: Case) -> Outcome:
        await guild.kick(case.target_id, case.reason)
        return Outcome(True, f"<@{case.target_id}> was kicked.")

class Ban:
    name = "ban"
    async def run(self, guild: GuildPort, case: Case) -> Outcome:
        await guild.ban(case.target_id, case.reason)
        return Outcome(True, f"<@{case.target_id}> was banned.")

class HierarchyGuard:                    # Decorator: no action can skip the hierarchy check
    def __init__(self, inner: Action) -> None:
        self.inner, self.name = inner, inner.name
    async def run(self, guild: GuildPort, case: Case) -> Outcome:
        if case.moderator_id == case.target_id:
            return Outcome(False, "You can't moderate yourself.")
        if await guild.top_role_position(case.target_id) >= await guild.top_role_position(case.moderator_id):
            return Outcome(False, "That member's role is equal to or higher than yours.")
        return await self.inner.run(guild, case)

class Audited:                           # Decorator: every outcome is logged and the member is told
    def __init__(self, inner: Action) -> None:
        self.inner, self.name = inner, inner.name
    async def run(self, guild: GuildPort, case: Case) -> Outcome:
        outcome = await self.inner.run(guild, case)
        if outcome.ok:
            await guild.dm(case.target_id, f"Moderation action: {self.name}. Reason: {case.reason}")
        await guild.audit(f"{self.name} by <@{case.moderator_id}> on <@{case.target_id}>: "
                          f"{'done' if outcome.ok else 'refused'} ({case.reason})")
        return outcome

@dataclass
class Disabled:                          # Null Object: a server switched this action off
    name: str
    async def run(self, guild: GuildPort, case: Case) -> Outcome:
        return Outcome(False, f"/{self.name} is turned off on this server.")

def build_actions(disabled: set[str]) -> dict[str, Action]:
    actions: list[Action] = [Warn(), Timeout(), Kick(), Ban()]
    # Order matters and is written once: audit OUTSIDE the guard, so refusals are logged too
    return {a.name: (Disabled(a.name) if a.name in disabled else Audited(HierarchyGuard(a))) for a in actions}
```

The cog becomes a few lines: look up `actions[action_name]`, build a `Case`, call `run`, reply with `outcome.message` (ephemeral when refused). One test with a fake `GuildPort` proves every action goes through the hierarchy check, which is the bug the old code had ([[Discord Bot Security, Permissions and Abuse Prevention]], [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]).

## The patterns in TypeScript, Python and GDScript, idiomatically

Classes are not required for most of these patterns outside C#. The idiomatic shapes:

| Pattern | TypeScript | Python | GDScript (Godot) |
|---|---|---|---|
| Strategy | `Record<Key, (input) => Output>` or an interface with one implementation per file | `dict[str, Callable]` or a `Protocol` | Exported `Resource` subclasses picked in the Inspector |
| Observer | `EventTarget`, a typed emitter, framework signals | Callback lists, `asyncio` events, the bus in [[Event-Driven Design Inside an App]] | Built-in `signal` |
| Command | `{ do(): void; undo(): void; label: string }` objects | Dataclasses with `do`/`undo` | `UndoRedo` actions ([[Undo Redo and Command History]]) |
| Factory | A function `createX(deps)` | A function or `@classmethod` | `PackedScene.instantiate()` + `setup(...)` |
| Adapter | Module wrapping an SDK, exporting your own types | Class implementing a `Protocol` | Script wrapping a platform singleton (Steam, Google Play) |
| Decorator | Higher-order function `withRetry(fn)`, or a class wrapping an interface | Function decorators (`@retry`) or wrapper classes | Rarely needed; compose nodes |
| State | Discriminated union + `switch` | `Enum` + transition table | `enum` + `match`, or state nodes |
| Null Object | A constant object implementing the interface | A class with no-op methods | A no-op `Resource` |

Not run — check before use.
```ts
// Decorator as a higher-order function over a port (TypeScript)
export interface PriceFeed { getPrice(sku: string): Promise<number> }

export function withCache(inner: PriceFeed, ttlMs: number): PriceFeed {
  const cache = new Map<string, { value: number; at: number }>();
  return {
    async getPrice(sku) {
      const hit = cache.get(sku);
      if (hit && Date.now() - hit.at < ttlMs) return hit.value;
      const value = await inner.getPrice(sku);
      cache.set(sku, { value, at: Date.now() });   // unbounded here for brevity: bound it in real code
      return value;
    },
  };
}

export function withLogging(inner: PriceFeed, log: (m: string) => void): PriceFeed {
  return {
    async getPrice(sku) {
      const started = performance.now();
      try { return await inner.getPrice(sku); }
      finally { log(`getPrice ${sku} ${Math.round(performance.now() - started)}ms`); }
    },
  };
}

// Order is explicit at the composition root: log every call, including cache hits
const feed = withLogging(withCache(new HttpPriceFeed(baseUrl), 60_000), console.info);
```

Not run — check before use.
```gdscript
# Strategy as Resources (Godot): designers pick the behaviour per enemy in the Inspector
class_name MovementStrategy
extends Resource

func velocity(_self_pos: Vector2, _target: Vector2, _speed: float) -> Vector2:
	return Vector2.ZERO        # Null Object behaviour by default: stand still
```

```gdscript
class_name ChaseMovement
extends MovementStrategy

func velocity(self_pos: Vector2, target: Vector2, speed: float) -> Vector2:
	return self_pos.direction_to(target) * speed
```

An enemy scene exports `@export var movement: MovementStrategy` and calls `movement.velocity(...)` in `_physics_process`; a new behaviour is a new script plus a `.tres` file, no edits to the enemy ([[Godot 4 Crash Course]]).

## What great looks like

- [ ] Every pattern in the codebase has at least two real implementations or a fake that tests use; otherwise it was deleted.
- [ ] Each pattern has an obvious name in code (`*Exporter`, `Guarded*`, `Disabled*`, `*Adapter`) so readers and agents recognise it.
- [ ] Decorator order is decided and commented at one composition site.
- [ ] Adapters expose only the app's own types and error codes.
- [ ] Rules that must apply to every variant (security checks, audit logging, prompts) live in a decorator or a single caller, never copied into each strategy.
- [ ] Null Objects are used only where "do nothing" is a correct outcome, never on write paths where silence loses data.

## Telling an AI agent which patterns to use

```markdown
## Patterns in this codebase
- Variation by type/format/vendor: Strategy (one class/function per variant, registered by key in the root).
  Do not add `switch`/`if` chains on a type or format string.
- Cross-cutting rules (permission checks, audit logs, retries, caching): Decorator around the interface. Never copy
  the rule into each implementation. Decorator order is set in the composition root only.
- Third-party SDK/OS calls: behind an Adapter that returns our types. Do not leak SDK types into core/features.
- "Feature off" or "no-op": Null Object, only on read/notification paths. Never a silent no-op on writes.
- Do not introduce Singleton, Visitor, Abstract Factory, generic Repository or a mediator library.
- Do not add an interface with one implementation unless tests need a fake.
```

### Common AI mistakes with design patterns

| Mistake | Effect | Fix |
|---|---|---|
| Adds `IXxxFactory`, `IXxxManager`, `IXxxProvider` layers for one implementation | Indirection with no benefit | Concrete class until a second variant exists |
| Copies a shared check into every strategy | One variant forgets it (the `kick` bug) | Decorator |
| Puts the decorator order in several places | Cache hits not logged, or failures cached | Compose once at the root |
| Writes a static `Instance` singleton | Hidden global state, untestable | DI or root-created instance |
| Uses a Null Object for a failed save | Data lost silently | Return an error |
| Wraps a pure function in a Strategy class "for extensibility" | Ceremony | A function |

## Pitfalls

- **Pattern-first design.** Starting with "I'll use the Strategy pattern" before you have two strategies. Start concrete; refactor to the pattern when the variation appears.
- **Leaky adapters.** The port returns vendor types (raw `IMMDevice` COM pointers, an SDK's handle structs). Core now depends on the vendor anyway.
- **Decorator order surprises.** Cache outside retry means a cached failure? Cache inside logging means cache hits aren't logged. Decide and comment the order at the registration site.
- **Observer leaks.** Singleton publisher + view model subscriber + no unsubscribe = the window's view model never dies.
- **Commands that capture live references** (`profile` instead of `profile.Name`'s old value) undo to the wrong state.
- **Null objects that hide failures** in write paths.
- **Factories that call `IServiceProvider` everywhere** — that's a service locator with a nicer name. Keep provider access inside the factory registration lambda.

## Checklist

- [ ] Each pattern has at least two implementations or a used fake.
- [ ] Adapters return your types and your error codes, never vendor types.
- [ ] Decorator order is written down at the DI registration.
- [ ] Every event subscription has an unsubscribe path.
- [ ] Undoable commands store old values and don't push on failure.
- [ ] Nothing secret is logged inside a logging decorator.

## Quick reference

| Need | C# tool |
|---|---|
| Strategy by key | `AddKeyedSingleton`, `GetRequiredKeyedService`, `[FromKeyedServices("key")]` (.NET 8+) |
| Many implementations | Inject `IEnumerable<T>` |
| Factory with runtime args | `ActivatorUtilities.CreateInstance<T>(sp, args)` |
| Cache with stampede protection | `HybridCache` (`Microsoft.Extensions.Caching.Hybrid`) |
| Retry/timeout decorator | Polly v8 `ResiliencePipeline` |
| Null object in BCL | `NullLogger<T>.Instance`, `Stream.Null` |
| Weak observer | `WeakReferenceMessenger` (CommunityToolkit.Mvvm 8.4.2) |

## FAQ

**Which pattern should I learn first?**
Adapter, then Strategy. Adapters around OS and vendor APIs make the app testable; Strategy removes most growing `switch` statements.

**When is a `Func<>` better than a Strategy interface?**
When the strategy is one method with no state or name worth showing. Move to an interface when it needs several members, configuration or its own dependencies.

**How do I add caching or logging without touching the service?**
A Decorator: a class implementing the same interface that wraps the real one. Register with Scrutor's `Decorate` (7.0.0 on NuGet, 2026-11-28) or by hand with a factory lambda.

**Is the Repository pattern worth it?**
For a local JSON or SQLite store behind a port, a small, specific interface (`IProfileStore`) is worth it. A generic `IRepository<T>` over EF Core usually is not.

**Observer: C# events, `IObservable<T>` or a messenger?**
Events for one object's changes, a messenger or typed bus for app-wide facts, Rx when you need to combine and time streams. See [[Event-Driven Design Inside an App]].

**Do I need the Singleton pattern?**
No. Register a singleton lifetime in DI instead of writing a static `Instance`; that keeps it replaceable in tests.

**How do these patterns look in Luau?**
Tables of functions (Strategy), signals or `BindableEvent` (Observer), command tables with `do`/`undo` (Command), and metatables for State. The worked example shows Strategy and Null Object.

**How do I know I've overused patterns?**
An interface with one implementation and no fake, or a factory that only calls `new`. Delete it and add it back when a second case appears ([[Architecture Anti-Patterns Checklist]]).

## Unverified / changes fast

- Scrutor's `Decorate` API and current version weren't checked. *(2026-11-28: Scrutor 7.0.0 is the latest on NuGet; API not re-checked.)*
- `[FromKeyedServices]` attribute support in constructor injection outside ASP.NET Core is from memory of .NET 8; check in your IDE.
- CommunityToolkit.Mvvm 8.4.2 (published 2026-03-25 per NuGet mirrors) was the latest seen; a newer version may exist. *(2026-11-28: 8.4.2 is still the latest on NuGet.)*
- *(Added 2026-12-01, not run)* Discord's 28-day maximum timeout and the role-hierarchy rule for moderation are from memory of the Discord API docs; GDScript Resource strategies are illustrative.

## Real-world references

- [[Reading List - Books for App and Game Developers]] — *Refactoring* (Fowler) for "Replace Conditional with Polymorphism"; *A Philosophy of Software Design* for when abstractions are too shallow.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — LibreHardwareMonitor and nvidiaProfileInspector: adapters over vendor APIs.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys modules and Flow Launcher plugins show Strategy and Adapter at app scale.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — what to put inside caching and circuit-breaker decorators.
- Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994) — the original catalogue; Refactoring.Guru's free summaries: https://refactoring.guru/design-patterns
- Robert Nystrom, *Game Programming Patterns* (free online) — https://gameprogrammingpatterns.com/
- Scrutor (assembly scanning and `Decorate`) — https://github.com/khellang/Scrutor

## Sources

- https://learn.microsoft.com/en-us/dotnet/api/microsoft.extensions.caching.memory.cacheextensions.getorcreateasync — `Task<TItem?>` return type, checked 2026-11.
- https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid — HybridCache registration, `GetOrCreateAsync`, stampede protection, .NET Standard 2.0 support, checked 2026-11.
- https://www.nuget.org/packages/CommunityToolkit.Mvvm — version 8.4.2, checked 2026-11.
- The pattern material is general GoF knowledge (Gamma, Helm, Johnson, Vlissides, 1994). Other API facts (keyed services, `RandomNumberGenerator.GetString`, `ActivatorUtilities`) are from .NET 8+ and should be checked in your IDE.

## Related

- [[Undo Redo and Command History]] — the complete undo system
- [[State Machines for Apps and Games]] — State pattern, tables, Stateless
- [[Event-Driven Design Inside an App]] — Observer at app scale
- [[SOLID and Clean Code in CSharp]] — the principles behind these patterns
- [[Caching Architecture for Desktop Apps]] — what to cache behind a caching decorator, and how to invalidate it
- [[Composition Roots and Dependency Injection Design]] — keyed services for Strategy selection
- [[Game Programming Patterns]] — game-specific patterns
- [[Discord Bot Security, Permissions and Abuse Prevention]] — the moderation worked example in context
- [[Software Architecture MOC]]
