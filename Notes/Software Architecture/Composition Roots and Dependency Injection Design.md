---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, dependency-injection, dotnet]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Design rules for the composition root of a .NET 10 desktop app: one place that wires everything, lifetimes that match windows and documents, scopes per window or document, keyed services for vendor and strategy choices, ValidateOnBuild/ValidateScopes switched on outside Development, plugin containers without child-container support, and the Generic Host in WPF and WinUI 3."
use-when: ["setting up Program.cs or App.xaml.cs for a new WPF or WinUI 3 app", "an app opens several windows or documents that each need their own services", "picking between singleton, scoped and transient for a desktop service", "choosing a cloud provider or strategy implementation at runtime with keyed services", "giving plugins their own services without leaking the host container", "a missing registration only shows up when a user clicks something"]
stack: [csharp, dotnet, wpf, winui, generic-host, typescript, python]
level: intermediate
---

# Composition Roots and Dependency Injection Design

> [!summary] TL;DR
> - **One composition root** per process: `Program.Main` (WPF) or the `App` constructor (WinUI 3). Only this code knows concrete types. Features register themselves through `AddXxxFeature()` extension methods, and nothing else calls `IServiceProvider` except a few named factories.
> - **Lifetimes on desktop:** singleton = app-wide and thread-safe; **scoped = one window or one document** (you create and dispose the scope yourself); transient = cheap, stateless, never `IDisposable` if resolved from the root.
> - **Turn validation on yourself.** `Host.CreateApplicationBuilder` only enables `ValidateScopes` and `ValidateOnBuild` when the environment is `Development` (confirmed in the runtime source, 2026-11-28), and a desktop app runs as `Production` unless `DOTNET_ENVIRONMENT` is set. Use `builder.ConfigureContainer(new DefaultServiceProviderFactory(new ServiceProviderOptions { ValidateScopes = true, ValidateOnBuild = true }))` in Debug and in a CI "composition test".
> - **Keyed services** (`AddKeyedSingleton`, `[FromKeyedServices]`, `[ServiceKey]`) replace hand-written `switch` factories for cloud providers, exporters and strategies.
> - Microsoft.Extensions.DependencyInjection has **no child containers**. Give each plugin its own `ServiceCollection` with a small set of forwarded host services, and dispose that provider when the plugin unloads.

## Use this note when

- You are writing the start-up code of a new app, or the existing `App.xaml.cs` has grown into a 300-line wiring mess.
- The app has more than one window, tabs, or documents (profile editor, level editor, one notebook per file) and services start leaking state between them.
- You want a missing registration to fail the build in CI, not on a user's PC.
- **Read instead:** [[MVVM and Dependency Injection]] for the MVVM basics, the full WPF `Program.cs` and navigation/dialog services; [[Desktop Starter Template]] for a ready project; [[Plugin and Extension Architectures]] for plugin loading and isolation; [[Modularity and Dependency Management]] for project boundaries and architecture tests.

## The problem this solves

Without a deliberate composition root, a desktop app slides into one of three shapes:

| Shape | Symptom | Cost |
|---|---|---|
| **`new` everywhere** | View models build their own services; `new DropboxClient()` inside a button handler | Can't test, can't swap a vendor, two copies of a "singleton" |
| **Service locator** | `App.Current.Services.GetService<T>()` in view models and domain code | Hidden dependencies; a missing registration is a runtime `null` |
| **One giant `ConfigureServices`** | 200 registrations in `App.xaml.cs`, half of them stale | Nobody knows what a feature needs; deleting a feature leaves junk |

The composition root fixes all three: it is the **only** place that picks concrete types, it is split by feature, and it is validated automatically.

## When not to bother

- **A single-window tool under ~2,000 lines** with five services. Wire them by hand in `Main` (`var store = new SettingsStore(paths); var vm = new MainViewModel(store);`). That *is* a composition root, just without a container. Move to a container when you add background services, logging, options or a second window.
- **Roblox/Luau.** There is no DI container culture there; a service table required once in a bootstrap script plays the same role (see [[Game Architecture - Loop, Systems and ECS]]).
- **Hot paths.** Don't resolve from the container per frame or per poll tick. Resolve once and keep the reference.

## Core design rules

### 1. One root per process, split by feature

Each process (UI, elevated helper, service; see [[Multi-Process Desktop Architecture]]) has its own root. Inside the UI root, every feature folder owns an extension method:

| Layer | Registers | Example |
|---|---|---|
| `MyApp.Core` | Nothing (it owns interfaces only) | `ICaptureService`, `IProfileRepository` |
| `MyApp.Windows` | Adapters for Core interfaces | `AddWindowsAdapters()` → screen capture, hotkeys, cloud upload clients |
| `MyApp.App/Features/Profiles` | View models, use cases, feature services | `AddProfilesFeature()` |
| `MyApp.App/Program.cs` | Calls the `AddXxx()` methods in order, sets options, validation | The root itself |

Rule of thumb: if deleting a feature folder leaves registrations behind in `Program.cs`, the split is wrong.

### 2. Lifetimes mean something different on desktop

| Lifetime | Desktop meaning | Good for | Must be |
|---|---|---|---|
| **Singleton** | Lives until the app exits | Settings store, event bus, tray icon, hotkey service, `HybridCache`, HTTP clients, cloud provider clients | Thread-safe (background services call it too) |
| **Scoped** | Lives as long as a scope **you** create: one window, one document, one plugin, one background job run | Per-document undo history, per-window navigation service, per-document `DbContext`/unit of work | Disposed with the scope |
| **Transient** | New instance per resolve | Page view models, dialogs, small stateless helpers | Not `IDisposable` when resolved from the root (see Pitfalls) |

There is no request scope on desktop. If you never create a scope, every scoped service resolved from the root behaves like a singleton, and `ValidateScopes` will throw (`Cannot resolve scoped service ... from root provider`).

### 3. A scope per window or per document

Decide what the **unit of isolation** is:

- **Per window:** a settings window has its own navigation service and unsaved-changes tracker.
- **Per document:** a profile editor tab has its own undo stack ([[Undo Redo and Command History]]), its own document state and its own save command.
- **Per background job run:** a nightly import gets a fresh unit of work and disposes it.

The window or document manager creates an `AsyncServiceScope`, resolves the window/view model from `scope.ServiceProvider`, and disposes the scope when the window closes. Anything scoped that the window needs is then shared inside that window and isolated from other windows.

### 4. Keyed services for "one of several implementations"

Since .NET 8, Microsoft.Extensions.DependencyInjection supports keyed registrations. Use them when the choice is a **value** (provider id, file format, export target), not a type the caller knows at compile time:

- `services.AddKeyedSingleton<ICloudProvider, DropboxProvider>("dropbox")`
- Inject one: `[FromKeyedServices("dropbox")] ICloudProvider dropbox`
- Resolve by runtime value: `sp.GetRequiredKeyedService<ICloudProvider>(settings.ProviderKey)` inside a factory
- An implementation can receive its own key with a `[ServiceKey] string key` constructor parameter.

Keep the key values in one `static class ProviderKeys` so there are no magic strings. Keyed services fit the Strategy pattern from [[Design Patterns That Matter in Apps]].

### 5. Validation is part of the design, not a debug toggle

| Option | Catches | Does not catch |
|---|---|---|
| `ValidateOnBuild = true` | A constructor parameter with no registration, at `Build()` time, as an `AggregateException` listing every broken service | What a factory lambda resolves inside its body; services only reachable via `GetService` calls at runtime |
| `ValidateScopes = true` | Scoped service resolved from the root; scoped service captured by a singleton | A **transient** captured by a singleton (silently kept forever) |

Both cost start-up time (ValidateOnBuild walks every descriptor), so the common choice is: on in Debug builds, on in a CI composition test, off in Release. For a tray app that starts with Windows, measure: on a small graph the cost is usually a few milliseconds (**unverified**, measure your own).

### 6. Factories at the edge, not `IServiceProvider` in view models

Injecting `IServiceProvider` into a class is a design smell, with three allowed exceptions, all living next to the composition root:

1. **Window/document managers** that create scopes.
2. **Typed factories** that mix DI services with runtime data (`IProfileEditorFactory.Create(profileId)`) using `ActivatorUtilities`.
3. **Keyed resolvers** that pick an implementation from a runtime value.

### 7. Plugins get their own container

Microsoft.Extensions.DependencyInjection has no child-container feature. For plugins (see [[Plugin and Extension Architectures]]):

- Each plugin builds its **own** `ServiceCollection`.
- The host adds a **small, versioned** set of host services to it as instances (`IHostApi`, `ILoggerFactory`, `TimeProvider`), never the whole host provider.
- The plugin's provider is disposed when the plugin is unloaded. For a collectible `AssemblyLoadContext` to unload, nothing in the host may hold a reference into the plugin's types, which includes cached delegates and event handlers.

## Before and after

**Before** (service locator, untestable, provider switch in a view model):

Not run — check before use.
```csharp
public partial class MainViewModel : ObservableObject
{
    public MainViewModel()
    {
        var settings = App.Current.Services.GetService<SettingsStore>()!;   // hidden dependency
        _cloud = settings.Provider switch                                   // composition logic in a VM
        {
            "dropbox"  => new DropboxProvider(),
            "onedrive" => new OneDriveProvider(),
            _          => new NullProvider()
        };
    }
    private readonly ICloudProvider _cloud;
}
```

**After** (dependencies visible, choice made in one place):

Not run — check before use.
```csharp
public sealed partial class MainViewModel(ICloudProviderResolver providers, ISettingsStore settings) : ObservableObject
{
    private ICloudProvider Cloud => providers.Resolve(settings.Current.ProviderKey);
}
```

## Code

### Composition root for WPF with validation and feature modules

The surrounding WPF start-up (STA thread, `App` creation order, stopping the host) is in [[MVVM and Dependency Injection]]. This is the wiring part.

Not run — check before use.
```csharp
// MyApp.App/AppHost.cs
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

public static class AppHost
{
    public static HostApplicationBuilder CreateBuilder(string[] args, bool validate)
    {
        var builder = Host.CreateApplicationBuilder(args);

        // Host.CreateApplicationBuilder only validates in the Development environment.
        // Desktop apps run as Production by default, so opt in explicitly.
        if (validate)
        {
            builder.ConfigureContainer(new DefaultServiceProviderFactory(new ServiceProviderOptions
            {
                ValidateScopes = true,
                ValidateOnBuild = true
            }));
        }

        builder.Services
            .AddCoreServices()          // TimeProvider, event bus, settings store
            .AddWindowsAdapters()       // cloud providers (keyed), screen capture, hotkeys
            .AddProfilesFeature()
            .AddOverlayFeature()
            .AddUpdatesFeature(builder.Configuration)
            .AddShell();                // main window, tray, window manager

        return builder;
    }
}

// Program.cs (fragment)
// var builder = AppHost.CreateBuilder(args, validate: IsDebugBuild);
```

### Feature modules

Not run — check before use.
```csharp
public static class CoreServiceRegistration
{
    public static IServiceCollection AddCoreServices(this IServiceCollection s)
    {
        s.AddSingleton(TimeProvider.System);
        s.AddSingleton<IEventBus, EventBus>();
        s.AddSingleton<ISettingsStore, SettingsStore>();
        return s;
    }
}

public static class ProviderKeys
{
    public const string Dropbox = "dropbox";
    public const string OneDrive = "onedrive";
    public const string GoogleDrive = "googledrive";
    public const string None = "none";
}

public static class WindowsAdapterRegistration
{
    public static IServiceCollection AddWindowsAdapters(this IServiceCollection s)
    {
        s.AddKeyedSingleton<ICloudProvider, DropboxProvider>(ProviderKeys.Dropbox);
        s.AddKeyedSingleton<ICloudProvider, OneDriveProvider>(ProviderKeys.OneDrive);
        s.AddKeyedSingleton<ICloudProvider, GoogleDriveProvider>(ProviderKeys.GoogleDrive);
        s.AddKeyedSingleton<ICloudProvider, NullProvider>(ProviderKeys.None);
        s.AddSingleton<ICloudProviderResolver, CloudProviderResolver>();
        return s;
    }
}

public interface ICloudProviderResolver { ICloudProvider Resolve(string providerKey); }

// One of the three allowed IServiceProvider users: a keyed resolver next to the root.
public sealed class CloudProviderResolver(IServiceProvider sp) : ICloudProviderResolver
{
    public ICloudProvider Resolve(string providerKey) =>
        sp.GetKeyedService<ICloudProvider>(providerKey)
        ?? sp.GetRequiredKeyedService<ICloudProvider>(ProviderKeys.None);
}

// An implementation that knows its own key (useful for logging and settings).
public sealed class DropboxProvider([ServiceKey] string key, ILogger<DropboxProvider> log) : ICloudProvider
{
    public string Key => key;
    // ...
}
```

### Scope per document

Not run — check before use.
```csharp
// Scoped: one per open document.
public sealed class DocumentContext
{
    public ProfileId Id { get; private set; }
    public bool IsInitialised { get; private set; }

    public void Initialise(ProfileId id)
    {
        if (IsInitialised) throw new InvalidOperationException("DocumentContext already initialised.");
        Id = id;
        IsInitialised = true;
    }
}

public static class ProfilesFeatureRegistration
{
    public static IServiceCollection AddProfilesFeature(this IServiceCollection s)
    {
        s.AddScoped<DocumentContext>();
        s.AddScoped<IUndoManager, UndoManager>();          // per document, never shared
        s.AddScoped<IProfileDocument, ProfileDocument>();  // loads by DocumentContext.Id
        s.AddTransient<ProfileEditorViewModel>();
        s.AddTransient<ProfileEditorWindow>();
        s.AddSingleton<IDocumentManager, DocumentManager>();
        return s;
    }
}

public interface IDocumentManager
{
    void Open(ProfileId id);
    IReadOnlyCollection<ProfileId> OpenDocuments { get; }
}

public sealed class DocumentManager(IServiceScopeFactory scopes, ILogger<DocumentManager> log) : IDocumentManager
{
    private readonly Dictionary<ProfileId, (AsyncServiceScope Scope, Window Window)> _open = new();

    public IReadOnlyCollection<ProfileId> OpenDocuments => _open.Keys;

    public void Open(ProfileId id)
    {
        if (_open.TryGetValue(id, out var existing)) { existing.Window.Activate(); return; }

        var scope = scopes.CreateAsyncScope();
        try
        {
            scope.ServiceProvider.GetRequiredService<DocumentContext>().Initialise(id);
            var window = scope.ServiceProvider.GetRequiredService<ProfileEditorWindow>();
            window.DataContext = scope.ServiceProvider.GetRequiredService<ProfileEditorViewModel>();

            window.Closed += async (_, _) =>
            {
                _open.Remove(id);
                try { await scope.DisposeAsync(); }            // disposes undo stack, document, etc.
                catch (Exception ex) { log.LogError(ex, "Disposing document scope {ProfileId} failed", id); }
            };

            _open[id] = (scope, window);
            window.Show();
        }
        catch
        {
            _ = scope.DisposeAsync();                           // never leak a half-built scope
            throw;
        }
    }
}
```

The same shape works per window (a `WindowContext` instead of `DocumentContext`) and per background run (`await using var scope = scopes.CreateAsyncScope();` inside `ExecuteAsync`).

### Typed factory for runtime arguments

Not run — check before use.
```csharp
public interface IProfileRowFactory { ProfileRowViewModel Create(Profile profile); }

public sealed class ProfileRowFactory : IProfileRowFactory
{
    private readonly IServiceProvider _sp;
    private readonly ObjectFactory<ProfileRowViewModel> _factory =
        ActivatorUtilities.CreateFactory<ProfileRowViewModel>([typeof(Profile)]);   // compiled once

    public ProfileRowFactory(IServiceProvider sp) => _sp = sp;

    public ProfileRowViewModel Create(Profile profile) => _factory(_sp, [profile]);
}
```

`ActivatorUtilities.CreateFactory<T>` (generic form added in .NET 8) avoids reflection per call when you build hundreds of rows. On older targets use the non-generic `CreateFactory(Type, Type[])`.

### Plugin container

Not run — check before use.
```csharp
public interface IPlugin
{
    void ConfigureServices(IServiceCollection services);   // plugin registers its own services
    Task StartAsync(IServiceProvider services, CancellationToken ct);
}

public sealed class PluginRuntime(IHostApi hostApi, ILoggerFactory loggers, TimeProvider time) : IAsyncDisposable
{
    private ServiceProvider? _provider;

    public async Task StartAsync(IPlugin plugin, CancellationToken ct)
    {
        var services = new ServiceCollection();

        // Forward a small, versioned surface. Never forward the host IServiceProvider itself.
        services.AddSingleton(hostApi);
        services.AddSingleton(loggers);
        services.AddSingleton(typeof(ILogger<>), typeof(Logger<>));
        services.AddSingleton(time);

        plugin.ConfigureServices(services);

        _provider = services.BuildServiceProvider(new ServiceProviderOptions
        {
            ValidateOnBuild = true,
            ValidateScopes = true
        });

        await plugin.StartAsync(_provider, ct);
    }

    public async ValueTask DisposeAsync()
    {
        if (_provider is not null) await _provider.DisposeAsync();
        _provider = null;   // drop the reference so a collectible AssemblyLoadContext can unload
    }
}
```

### WinUI 3: host in the `App` class

WinUI 3 generates `Main` for you, so the simplest root is the `App` constructor. A custom `Main` (with `DISABLE_XAML_GENERATED_MAIN`) works too but is more fiddly (**unverified** for the latest Windows App SDK templates).

Not run — check before use.
```csharp
public partial class App : Application
{
    private readonly IHost _host;
    public static IServiceProvider Services => ((App)Current)._host.Services;   // view-construction edge only

    public App()
    {
        InitializeComponent();
#if DEBUG
        _host = AppHost.CreateBuilder(Environment.GetCommandLineArgs(), validate: true).Build();
#else
        _host = AppHost.CreateBuilder(Environment.GetCommandLineArgs(), validate: false).Build();
#endif
    }

    protected override async void OnLaunched(LaunchActivatedEventArgs args)
    {
        await _host.StartAsync();
        var window = _host.Services.GetRequiredService<MainWindow>();
        window.Closed += async (_, _) => { await _host.StopAsync(TimeSpan.FromSeconds(5)); _host.Dispose(); };
        window.Activate();
    }
}
```

### Composition test in CI

Not run — check before use.
```csharp
public sealed class CompositionTests
{
    [Fact]
    public void Every_registration_can_be_built()
    {
        var builder = AppHost.CreateBuilder([], validate: true);
        // Replace things that touch real hardware or the network with fakes, same lifetimes.
        builder.Services.AddKeyedSingleton<ICloudProvider, FakeProvider>(ProviderKeys.Dropbox);

        using var host = builder.Build();   // throws AggregateException listing broken services
    }

    [Fact]
    public void View_models_resolve_inside_a_document_scope()
    {
        using var host = AppHost.CreateBuilder([], validate: true).Build();
        using var scope = host.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<DocumentContext>().Initialise(ProfileId.New());
        Assert.NotNull(scope.ServiceProvider.GetRequiredService<ProfileEditorViewModel>());
    }
}
```

The second test matters because `ValidateOnBuild` can't run your initialisation code. Resolving the important roots inside a real scope catches factory-lambda failures too.

## Decision guide

| Situation | Do this |
|---|---|
| Service holds app-wide state or a hardware handle | Singleton, make it thread-safe |
| State belongs to one window, tab or document | Scoped, create a scope per window/document |
| Cheap, stateless, no `IDisposable` | Transient |
| Disposable thing needed many times (file handle, temp `DbContext`) | Scoped inside a short scope, or a factory that returns an owned instance the caller disposes |
| Implementation chosen by a runtime value | Keyed services + a small resolver |
| Implementation chosen by config at start-up only | Register the right one in the module based on options; no keys needed |
| Need runtime data plus DI services in a constructor | Typed factory using `ActivatorUtilities` |
| Need decorators (caching, logging, retry) | Register by hand with a factory, or use Scrutor's `Decorate` |
| Plugins | Separate `ServiceCollection` per plugin with forwarded host services |
| Want a missing registration to fail early | `ValidateOnBuild` + `ValidateScopes` in Debug and CI |
| Tiny app, five services | Wire by hand in `Main` |

## Checklist

- [ ] One composition root per process; no `new` of services outside it and outside factories.
- [ ] Each feature has an `AddXxxFeature()` method; `Program.cs` only calls them.
- [ ] `ValidateScopes` and `ValidateOnBuild` enabled in Debug (`ConfigureContainer`), not relying on the `Development` environment.
- [ ] A CI test builds the host and resolves the main window and one document scope.
- [ ] Every scope you create is disposed (`await using`, or on `Window.Closed`).
- [ ] No disposable transients resolved from the root.
- [ ] Singletons are thread-safe and don't hold scoped or transient disposables.
- [ ] `IServiceProvider` is injected only into window/document managers, typed factories and keyed resolvers.
- [ ] Keyed service keys live in one static class.
- [ ] Plugins get their own provider, disposed on unload.

## Worked example

### Example encrypted notes app: a DI scope per unlocked session

**The problem.** In v0.4 the decrypted note list lived in a singleton `NoteRepository`. Locking set a flag and called `Clear()`, but three other singletons (search index, link-preview cache, clipboard history) also held references to decrypted notes. A memory dump after "lock" still contained titles and note text, and one code path skipped `Clear()` entirely when locking from the Windows session-lock event.

**Before.**

Not run — check before use.
```csharp
// BEFORE: decrypted data in app-wide singletons; "lock" depends on everyone remembering to clear
services.AddSingleton<NoteRepository>();       // holds List<DecryptedNote>
services.AddSingleton<SearchIndex>();          // holds note titles
services.AddSingleton<ClipboardHistory>();     // holds copied values
```

**Design.** Anything that touches decrypted data belongs to an **unlocked session**, which has a clear start (unlock) and end (lock). That is exactly what a DI scope models. The root holds only lock-safe singletons (settings, the session service, the KDF adapter). Unlock creates a scope; lock disposes it, and disposal is where wiping happens. Nothing outside the scope can hold a session service, because `ValidateScopes` turns a singleton-captures-scoped mistake into a startup error.

Not run — check before use.
```csharp
public static class NotebookSessionFeature
{
    public static IServiceCollection AddNotebookSessionFeature(this IServiceCollection services)
    {
        // Lifetime of the unlocked session = one DI scope
        services.AddScoped<UnlockedNotebook>();         // owns decrypted notes; IDisposable wipes them
        services.AddScoped<SearchIndex>();              // built from UnlockedNotebook, disposed with it
        services.AddScoped<ClipboardHistory>();         // cleared on dispose
        services.AddScoped<NoteListViewModel>();

        // Root-level: knows nothing secret
        services.AddSingleton<INotebookSessionHost, NotebookSessionHost>();
        return services;
    }
}

public sealed class NotebookSessionHost(IServiceScopeFactory scopes, ILogger<NotebookSessionHost> log) : INotebookSessionHost
{
    private AsyncServiceScope? _scope;

    public async Task<IServiceProvider> BeginAsync(NotebookKey key)
    {
        await EndAsync(LockReason.User);                               // never two sessions
        _scope = scopes.CreateAsyncScope();
        var notebook = _scope.Value.ServiceProvider.GetRequiredService<UnlockedNotebook>();
        await notebook.LoadAsync(key);                                    // key is consumed and wiped inside
        return _scope.Value.ServiceProvider;                           // the shell resolves views from here
    }

    public async Task EndAsync(LockReason reason)
    {
        if (_scope is not { } scope) return;
        _scope = null;
        await scope.DisposeAsync();                                    // disposes every scoped service: wipes
        log.LogInformation("Notebook session ended ({Reason})", reason); // no note data in logs
    }
}
```

Every lock path (button, idle timer, `SessionSwitch`, suspend) calls `EndAsync`, so there is one place to get right. The composition test in CI resolves `NoteListViewModel` from a scope and asserts that resolving it from the root throws, which proves no singleton can capture it. Memory wiping has limits in .NET (strings are immutable and the GC copies objects), so the scope reduces exposure rather than guaranteeing zero; see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

### Roblox game: a tiny composition root instead of require-order luck

Roblox games without a root tend to `require` services from everywhere and depend on whichever script happens to run first. A single server bootstrap that creates services in a known order, injects dependencies explicitly, then starts them gives the same benefits as a .NET root: one place that knows the wiring, and failures at startup instead of mid-round.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Main.server.lua — the only Script; everything else is a ModuleScript
local Services = script.Parent.Services

local DataService = require(Services.DataService).new()
local CurrencyService = require(Services.CurrencyService).new(DataService)
local ShopService = require(Services.ShopService).new(DataService, CurrencyService)
local RoundService = require(Services.RoundService).new(CurrencyService)

local ordered = { DataService, CurrencyService, ShopService, RoundService }

for _, s in ordered do
	if s.Init then s:Init() end               -- wire remotes, no yielding
end
for _, s in ordered do
	if s.Start then task.spawn(s.Start, s) end  -- loops and yielding work
end
```

Dependencies are constructor arguments, so a test can pass a fake `DataService` to `CurrencyService` without touching DataStores. This replaces frameworks like Knit (archived) with about 20 lines ([[Reference Repos - Roblox and Luau]], [[Game Architecture - Loop, Systems and ECS]]).

## Composition roots without a container (TypeScript, Python)

TypeScript and Python apps rarely need a DI container. **Factory functions and constructor parameters** give the same benefits: one place that picks concrete types, explicit dependencies, and fakes in tests. The design rules from the C# sections still apply: one root per process, features register themselves, lifetimes are explicit, and nothing outside the root reaches for a global.

### TypeScript service or bot: `buildApp(env)`

Not run — check before use.
```ts
// src/entry/composition.ts — the composition root: the ONLY file that knows every concrete type
import pg from "pg";
import pino from "pino";
import type { Env } from "../config/env.js";
import { EventBus, type EventMap } from "../core/events.js";
import { systemClock, type Clock } from "../core/clock.js";
import { createLevelsFeature } from "../features/levels/index.js";
import { createModerationFeature } from "../features/moderation/index.js";
import { createBillingFeature } from "../features/billing/index.js";
import { StripeGateway } from "../infra/stripe.js";

export type AppDeps = {
  env: Env;
  db: pg.Pool;
  log: pino.Logger;
  clock: Clock;
  bus: EventBus<EventMap>;
};

/** Singletons for the process lifetime. Tests call this with fakes instead of real infra. */
export function buildApp(deps: AppDeps) {
  const levels = createLevelsFeature(deps);
  const moderation = createModerationFeature(deps);
  const billing = createBillingFeature({ ...deps, payments: new StripeGateway(deps.env) });

  return {
    features: [levels, moderation, billing] as const,
    commands: [...levels.commands, ...moderation.commands, ...billing.commands],
    /** Lifetime end: close resources in reverse order of creation. */
    async dispose() {
      await deps.db.end();
    },
  };
}

/** Production wiring: real resources created here and nowhere else. */
export function buildProduction(env: Env) {
  const log = pino({ level: env.LOG_LEVEL });
  const db = new pg.Pool({ connectionString: env.DATABASE_URL, max: 10 });
  const bus = new EventBus<EventMap>((event, err) => log.error({ err, event }, "event handler failed"));
  return buildApp({ env, db, log, clock: systemClock, bus });
}
```

Each feature's `createXFeature(deps)` is the TypeScript equivalent of `AddXxxFeature()`: it takes what it needs from `deps`, builds its own services and returns its public parts (commands, routes, job handlers). Deleting a feature is deleting its folder and one line here.

**Per-request (scoped) dependencies** in a web server: build them in middleware and pass them through the framework's context, never through module-level variables, because Node serves many requests concurrently in one process.

Not run — check before use.
```ts
// Hono example (Fastify and Express have equivalents: request decorators / res.locals)
import { Hono } from "hono";
import type { AppDeps } from "./composition.js";

type Scoped = { requestId: string; userId: string | null; log: AppDeps["log"] };

export function buildHttp(deps: AppDeps) {
  const app = new Hono<{ Variables: { scoped: Scoped } }>();

  app.use("*", async (c, next) => {
    const requestId = c.req.header("x-request-id") ?? crypto.randomUUID();
    const userId = await resolveSession(c.req.header("cookie"));   // your auth adapter
    c.set("scoped", { requestId, userId, log: deps.log.child({ requestId }) });
    await next();
  });

  app.get("/invoices", async (c) => {
    const { userId, log } = c.get("scoped");
    if (!userId) return c.json({ error: "unauthorised" }, 401);
    log.info("listing invoices");
    return c.json(await listInvoices(deps.db, userId));
  });

  return app;
}

declare function resolveSession(cookie: string | undefined): Promise<string | null>;
declare function listInvoices(db: AppDeps["db"], userId: string): Promise<unknown[]>;
```

`AsyncLocalStorage` (Node) can carry request context implicitly, which is convenient for logging; use it for **ambient diagnostics** (request ID), not for passing business dependencies, which should stay explicit ([[Node and TypeScript APIs with Hono and Fastify]]).

### Python: `main()` as the root, `AsyncExitStack` for lifetimes

Not run — check before use.
```python
# tidybot/entry/main.py — the composition root of a discord.py bot (Python 3.11+, discord.py 2.x)
import asyncio
import contextlib
import logging

import discord

from tidybot.config import load_config
from tidybot.core.events import EventBus
from tidybot.infra.db import open_database
from tidybot.features import levels, moderation

async def main() -> None:
    config = load_config()                            # validated, fails fast
    logging.basicConfig(level=config.log_level)

    async with contextlib.AsyncExitStack() as stack:  # every resource registered here is closed in reverse
        db = await stack.enter_async_context(open_database(config.database_url))
        bus = EventBus()

        intents = discord.Intents.default()
        client = discord.Client(intents=intents)
        tree = discord.app_commands.CommandTree(client)
        stack.push_async_callback(client.close)

        # Features register themselves; this file only passes dependencies in
        levels.setup(tree=tree, db=db, bus=bus, config=config)
        moderation.setup(tree=tree, db=db, bus=bus, config=config)

        @client.event
        async def setup_hook() -> None:
            await tree.sync()                           # in development: sync to a test guild only

        await client.start(config.discord_token)

if __name__ == "__main__":
    asyncio.run(main())
```

`AsyncExitStack` is the Python equivalent of disposing the root container: database pools, HTTP sessions and the client are closed in reverse order even when start-up fails halfway. A per-operation **scope** is just another `async with` block (a DB transaction, a temporary HTTP session) inside the use case.

**Testing the wiring** is the same idea as the C# composition test: call `buildApp` / the feature `setup` functions with fakes and assert that every command is registered and every feature starts. One test catches the "forgot to pass the bus to the new feature" class of bug.

Not run — check before use.
```ts
// tests/composition.test.ts (Vitest)
import { describe, it, expect } from "vitest";
import { buildApp } from "../src/entry/composition.js";
import { EventBus } from "../src/core/events.js";
import { fakePool, fakeLogger, fixedClock, testEnv } from "./fakes.js";

describe("composition root", () => {
  it("wires every feature and has unique command names", () => {
    const app = buildApp({ env: testEnv(), db: fakePool(), log: fakeLogger(), clock: fixedClock(), bus: new EventBus() });
    const names = app.commands.map((c) => c.data.name);
    expect(new Set(names).size).toBe(names.length);
    expect(app.features.map((f) => f.name)).toEqual(["levels", "moderation", "billing"]);
  });
});
```

### Engines

- **Unity:** a bootstrap `MonoBehaviour` with `[DefaultExecutionOrder(-1000)]` builds plain C# services and passes them into scene objects through `Construct(...)` methods; see [[Game Architecture - Loop, Systems and ECS]]. VContainer or Extenject only when several scenes need different service graphs.
- **Godot:** `main.tscn`'s script is the root. It creates or looks up the few autoloads, instantiates levels and calls `setup(deps)` on them. Child scenes receive dependencies through `setup` or `@export` and never call `get_node("/root/...")`.

## What great looks like

- [ ] Exactly one file per process knows every concrete type (`Program.cs`, `composition.ts`, `main.py`, `init.server.luau`, the bootstrap scene).
- [ ] Every feature exposes one registration function (`AddXxxFeature`, `createXFeature`, `setup`), and deleting a feature removes one line from the root.
- [ ] No module-level singletons that hold IO (`export const db = new Pool()` imported everywhere, a global `requests.Session`) except in the root.
- [ ] Lifetimes are explicit: process-wide, per window/document/session, per request/interaction, per operation; each scope is closed by whoever opened it.
- [ ] A composition test builds the graph with fakes in CI.
- [ ] Hot paths hold references resolved once; nothing resolves from a container per frame, per message or per request item.

## Telling an AI agent to keep the composition root

```markdown
## Wiring (composition root: src/entry/composition.ts | Program.cs | tidybot/entry/main.py | src/server/init.server.luau)
- Only the composition root creates infrastructure (DB pools, HTTP clients, SDK clients, loggers) and picks
  concrete implementations. Features receive dependencies as constructor/factory parameters.
- Do not import a concrete infra module from a feature (no `import { db } from "../infra/db"` in features).
- Do not inject or call IServiceProvider / a container / a service locator outside the root and named factories.
- New feature: add a create/setup/AddXxxFeature function in the feature folder and ONE line in the root.
- Per-request or per-window state is passed through the request context or a scope, never a module-level variable.
- Update tests/composition.* when wiring changes.
```

### Common AI mistakes with dependency wiring

| Mistake | Consequence | Correct pattern |
|---|---|---|
| `export const db = new Pool(...)` in `infra/db.ts`, imported by every feature | Tests hit the real database; no way to swap; import-time side effects | Create in the root; pass in |
| Module-level "current user" variable in a Node server | Users see each other's data under concurrent requests | Request context |
| `App.Services.GetService<T>()` in a view model "because constructor injection was awkward" | Hidden dependency; missing registration found at runtime | Constructor injection or a typed factory |
| Registers everything as singleton to "fix" a lifetime error | Captive dependencies, shared state across windows | Fix the scope instead |
| Adds a DI container to a 400-line TypeScript CLI | Ceremony without benefit | Factory functions |
| Resolves a service inside a per-frame or per-message loop | Allocation and lookup cost on the hot path | Resolve once, keep the reference |

## Pitfalls

- **Assuming validation is on.** It is only on automatically in the `Development` environment. Fix: `ConfigureContainer` with explicit `ServiceProviderOptions`.
- **Disposable transients from the root.** The root provider tracks every `IDisposable` transient it creates until the app exits, so a transient `FileWatcherService` resolved 500 times leaks 500 watchers. Fix: resolve inside a scope, use a factory that returns an owned instance, or make the type non-disposable.
- **Transient captured by a singleton.** `ValidateScopes` does not flag it. The transient silently becomes a singleton, with all its state. Fix: review singleton constructors; inject a factory instead.
- **Sync `Dispose()` on a scope that holds `IAsyncDisposable`-only services** throws `InvalidOperationException`. Fix: use `CreateAsyncScope()` and `DisposeAsync()`.
- **Async void `Closed` handlers that throw** crash the app via the dispatcher. Fix: try/catch and log inside the handler, as in the `DocumentManager` above.
- **Resolving from `App.Services` in view models.** Hides dependencies and dodges validation. Fix: constructor injection; allow it only at the view-construction edge.
- **One `DbContext` (or SQLite connection) as a singleton** shared by the UI and background loops. It isn't thread-safe. Fix: scoped per operation or per document, or `IDbContextFactory<T>`.
- **Keyed lookups with typo'd strings** return `null` from `GetKeyedService`. Fix: constants, and a test that resolves every key.
- **Forwarding the host `IServiceProvider` to plugins.** The plugin can then resolve anything, including the services that hold user data. Fix: forward named instances only.
- **Import-time singletons in TypeScript/Python** (`export const client = new X()`), which make the module graph the composition root by accident and run IO on import. Fix: create in the root, pass in.
- **Request-scoped data in module-level variables** on a Node or Python async server. Fix: request context (framework context object, `AsyncLocalStorage` for diagnostics only).
- **Heavy work in constructors.** `ValidateOnBuild` checks the dependency graph without running constructors (as far as is documented; **unverified** for every case), but resolving the main window constructs its whole graph eagerly, so a constructor that calls a vendor SDK or reads a 5 MB file delays the first frame. Fix: keep constructors cheap; do work in `InitializeAsync` or a hosted service.

## FAQ

**Do I need Autofac or another container?**
Rarely. `Microsoft.Extensions.DependencyInjection` covers lifetimes, scopes, keyed services and validation. Reach for another container only for features it lacks that you actually use (child containers, interception, convention scanning beyond Scrutor).

**Why are ValidateScopes and ValidateOnBuild off in my desktop app?**
The host only enables them in the `Development` environment, and desktop apps run as `Production` unless `DOTNET_ENVIRONMENT` is set. Turn them on explicitly in Debug builds and in a CI composition test.

**What should be scoped in a desktop app?**
Anything whose life is one window, one document or one unlocked session: its view models, undo stack, unit of work or decrypted data. You create and dispose the scope yourself, as in the worked example.

**How do I pass runtime values (a file path, a device ID) into a service?**
Use a typed factory (`IDocumentSessionFactory.Create(path)`) or `ActivatorUtilities.CreateInstance` inside a named factory at the edge. Don't inject `IServiceProvider` into view models.

**Keyed services or a strategy dictionary?**
Keyed services when the set is known at startup (Dropbox, OneDrive, Google Drive providers). A dictionary built in a factory when keys come from data at runtime. See [[Design Patterns That Matter in Apps]].

**Is a transient `IDisposable` a problem?**
Yes when resolved from the root provider: the container keeps it alive until the app exits. Make it scoped, or have a factory create it and the caller dispose it.

**How should plugins get services?**
Each plugin gets its own `ServiceCollection` with a few forwarded host services, never the host container itself. Dispose that provider on unload. See [[Plugin and Extension Architectures]].

**Does Roblox need DI?**
Not a container, but the idea helps: one bootstrap script creates services in order and passes dependencies in, as in the worked example. That makes services testable and the start order explicit.

**Do TypeScript projects need InversifyJS, tsyringe or NestJS-style DI?**
Not for most apps, bots and CLIs. Factory functions with typed `deps` objects are explicit, need no decorators or reflection metadata, and work with any bundler. A framework that already has DI (NestJS, Angular) is the exception: use its container rather than fighting it.

**What is the Python equivalent of `IDisposable` scopes?**
Context managers. `async with` for one resource, `contextlib.AsyncExitStack` for a dynamic set, and the app's `main()` owning the outermost stack.

**How do I give a Discord interaction or HTTP request its own scope?**
Build a small context object (request ID, user, logger child, transaction if any) at the start of the handler or in middleware, pass it down explicitly, and close anything it opened in a `finally` / `async with`.

## Unverified / changes fast

- Whether `ValidateOnBuild` validates `[FromKeyedServices]` constructor parameters the same way as normal parameters (**unverified**; the composition test covers it either way).
- Start-up cost of `ValidateOnBuild` on a typical desktop graph (**unverified**; measure).
- WinUI 3 custom `Main` with `DISABLE_XAML_GENERATED_MAIN` in current Windows App SDK templates (**unverified**).
- Behaviour changes to `KeyedService.AnyKey` enumeration between .NET 8 and .NET 10 (**unverified**; avoid `AnyKey` unless you need catch-all registrations).
- Scrutor's `Decorate` API with keyed services (**unverified**).
- *(Added 2026-12-01, not run)* Hono `Variables` typing and `c.set/c.get`, pino `child`, and discord.py 2.x `CommandTree`/`setup_hook` usage in the new TypeScript and Python roots are from memory; check against current docs.

## Real-world references

- [[Reading List - Books for App and Game Developers]] — *Dependency Injection Principles, Practices, and Patterns* (Seemann and van Deursen): composition root, lifetimes, and the Service Locator anti-pattern.
- [[Reference Repos - Windows Desktop Apps]] — Files and DevToys use Generic Host wiring in WinUI apps; PowerToys shows many small roots, one per module process.
- [[Reference Repos - Backends and APIs]] — `dotnet/eShop` and Aspire samples for feature-module `AddXxx()` registration at scale.
- [[Reference Repos - Roblox and Luau]] — Knit (archived) and Nevermore for how Roblox frameworks handled service start order.
- Mark Seemann, "Composition Root" — https://blog.ploeh.dk/2011/07/28/CompositionRoot/
- Microsoft Learn, "Dependency injection in .NET" — https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection
- Microsoft Learn, "Dependency injection guidelines" — https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection-guidelines

## Sources

- https://learn.microsoft.com/en-us/dotnet/api/microsoft.extensions.hosting.hostapplicationbuilder.configurecontainer — `ConfigureContainer<TContainerBuilder>(IServiceProviderFactory<TContainerBuilder>, Action<TContainerBuilder>?)` on .NET 10 and 11, called from `Build()`, last call wins. Checked 2026-11-28.
- https://github.com/dotnet/dotnet (`src/runtime/src/libraries/Microsoft.Extensions.Hosting/src/HostingHostBuilderExtensions.cs`, `CreateDefaultServiceProviderOptions`) — `ValidateScopes` and `ValidateOnBuild` set to `IsDevelopment()`. Checked 2026-11-28.
- https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection — lifetimes, scopes, disposal of services, keyed services (from knowledge of the page; not re-fetched 2026-11-28).
- https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection-guidelines — disposable transient and captive dependency guidance (not re-fetched 2026-11-28).

## Related

- [[MVVM and Dependency Injection]] — MVVM basics, the full WPF `Program.cs`, navigation and dialogs
- [[Desktop Starter Template]] — a project that already has this wiring
- [[Architecture Styles for Small Apps]] — the Core + Adapters + App layout the modules follow
- [[Plugin and Extension Architectures]] — loading and isolating plugins
- [[Multi-Process Desktop Architecture]] — one composition root per process
- [[Design Patterns That Matter in Apps]] — Strategy, Decorator and Factory behind keyed services
- [[Undo Redo and Command History]] — the per-document undo stack
- [[Configuration and Feature Flags]] — options and validation that the modules bind
- [[Node and TypeScript APIs with Hono and Fastify]] · [[Discord Bot Architecture and Scaling]] — roots outside .NET
- [[Software Architecture MOC]]
