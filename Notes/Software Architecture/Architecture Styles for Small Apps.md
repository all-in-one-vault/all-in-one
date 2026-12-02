---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, architecture, architecture-styles]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Layered vs clean vs hexagonal vs vertical slice for solo-built Windows utilities, games and web apps, with the recommended Core + Adapters + App layout, a use case without MediatR, folder trees for .NET, Tauri/TypeScript and Roblox, and how to grow or shrink the structure."
use-when: ["starting a new app and choosing a project/folder layout", "deciding whether you need clean architecture, MediatR or CQRS", "splitting a single-project app that has become hard to test", "laying out a Tauri, Electron or Roblox codebase", "explaining the intended structure to an AI coding assistant"]
stack: [csharp, dotnet, wpf, winui, typescript, rust, luau, python, nextjs, expo]
level: intermediate
---

# Architecture Styles for Small Apps

> [!summary] TL;DR
> - All four famous styles (layered, clean/onion, hexagonal, vertical slice) answer two questions: **which code may depend on which**, and **how files are grouped**.
> - Default for a solo Windows utility: **hexagonal-lite with feature folders** — three projects (`Core`, `Windows` adapters, `App` shell), feature folders inside each, one composition root.
> - The core owns its interfaces (ports). It never references WPF, WinUI, `HttpClient`, Win32, EF Core or the file system directly. A separate project makes that a compiler error.
> - Use cases are **plain classes with a `HandleAsync` method**. You don't need MediatR (whose new majors went commercial in July 2025) or CQRS for a desktop app.
> - Under ~5 screens and ~3 IO dependencies: one project with feature folders is fine. Grow the structure when pain appears, and record the choice as an ADR.

## Use this note when

- You are starting an app and need a folder/project layout an AI assistant can follow consistently.
- An existing app is hard to test or every feature touches every folder.
- Someone (or a template) suggests clean architecture with four projects, CQRS and a mediator, and you want to know if it fits.
- **Read instead:** [[Modularity and Dependency Management]] for enforcing boundaries and package hygiene, [[MVVM and Dependency Injection]] for the UI layer and DI wiring, [[Domain Modelling for Apps]] for what goes *inside* the core, [[Game Architecture - Loop, Systems and ECS]] for games.

## The four styles at a glance

```mermaid
flowchart TB
    subgraph L["Layered (N-tier)"]
        direction TB
        L1[UI] --> L2[Business logic] --> L3[Data access] --> L4[(DB / files)]
    end
    subgraph C["Clean / Onion"]
        direction TB
        C1[UI, DB, OS adapters] --> C2[Application / use cases] --> C3[Domain entities]
    end
```

```mermaid
flowchart LR
    subgraph H["Hexagonal: ports & adapters"]
        direction LR
        D1[WPF UI adapter] -->|driving port| CORE((Core))
        D2[CLI adapter] -->|driving port| CORE
        D3[Tray hotkey adapter] -->|driving port| CORE
        CORE -->|driven port| A1[SQLite adapter]
        CORE -->|driven port| A2[Core Audio adapter]
        CORE -->|driven port| A3[HTTP license adapter]
    end
```

```mermaid
flowchart LR
    subgraph V["Vertical slices"]
        direction TB
        F1["Feature: Export recipes<br/>View + VM + handler + format"]
        F2["Feature: Import from URL<br/>View + VM + handler + HTTP"]
        F3["Feature: Meal plan<br/>policy + calendar"]
    end
    SH[Shared kernel: Recipe, Result, IClock] --- F1 & F2 & F3
```

| Style | Dependency rule | Groups code by | Strength | Weakness for small apps |
|---|---|---|---|---|
| **Layered** | Each layer calls only the one below | Technical layer | Everyone understands it | Data access ends up at the bottom, so the business logic depends on the DB. Changes cut across every layer. |
| **Clean / Onion** | Everything points **inward** to the domain, and the domain references nothing | Ring | Domain is testable and portable | Can explode into four projects and a lot of mapping |
| **Hexagonal** | Core defines **ports** (interfaces), and adapters implement or drive them | Inside vs outside | Swap UI, OS or vendor APIs and test the core with fakes | The name scares people. It's really just interfaces at IO boundaries. |
| **Vertical slice** | Little coupling *between* features, lots *within* one | Feature | Adding a feature touches one folder | Duplication between slices, and you need discipline for shared code |

**Background:** Alistair Cockburn described ports and adapters in 2005 (originally under the name "hexagonal architecture"). He has said the six sides mean nothing; the shape just leaves room to draw ports. Jeffrey Palermo named the onion architecture in 2008 and Robert C. Martin's "Clean Architecture" (2012 post, 2017 book) generalised the same inward dependency rule. Jimmy Bogard named vertical slice architecture around 2018. His point was to couple along a feature, not across layers.

### Vocabulary in one place

| Term | Meaning in a desktop app |
|---|---|
| **Port** | An interface the core needs or offers (`IProfileStore`, `IAudioEndpoints`) |
| **Driven (secondary) adapter** | Implements a port the core calls: SQLite store, Core Audio (WASAPI) wrapper, HTTP licence client |
| **Driving (primary) adapter** | Calls into the core: WPF view models, CLI commands, tray hotkeys, a local automation API |
| **Use case / application service** | One user-meaningful action: `ApplyProfile`, `ExportRecipes`, `OpenContainer` |
| **Domain model** | The rules and data: `AudioProfile`, `Recipe`, `LicenseState` ([[Domain Modelling for Apps]]) |
| **Composition root** | The one place that wires concretes to ports: `App.xaml.cs` / `Program.cs` with the Generic Host |
| **Shared kernel** | Small set of types every feature uses: `Result`, `Error`, IDs |

## What they share

Clean and hexagonal differ mostly in vocabulary. Both say:

1. Your **rules** (what a focus session is, how a profile applies, how a synced note merges) don't reference WPF, `System.IO`, Win32, `HttpClient` or EF Core.
2. The core **owns the interfaces** it needs (`IRecipeStore`, `IAudioEndpoints`), and the outer code implements them. That's the dependency inversion from [[SOLID and Clean Code in CSharp]].
3. The composition root, `Program.cs` or `App.xaml.cs` with the Generic Host, is the only place that knows every concrete type ([[MVVM and Dependency Injection]]).

Vertical slicing works **inside** that core instead of replacing it. Slices are how you group, and ports are how you isolate IO.

## Recommended default: "hexagonal-lite with feature folders"

Use this for a tray utility, a game companion tool or an encrypted-file app. The example is an audio-switcher tray tool that changes the default output device when a given app starts:

```
src/
  AudioSwitch.Core/                 # no WPF, no Win32, no HTTP; net10.0 class library
    Profiles/
      AudioProfile.cs
      ApplyProfile.cs            # use case (a plain class, no mediator)
      IProfileStore.cs           # driven port
    Audio/
      IAudioEndpoints.cs         # driven port
      VolumeMath.cs
    Licensing/
      LicenseState.cs
      ILicenseVerifier.cs
    Common/
      Result.cs, Error.cs
  AudioSwitch.Windows/              # adapters: net10.0-windows
    Audio/CoreAudioEndpoints.cs
    Audio/PolicyConfigEndpoints.cs
    Profiles/JsonProfileStore.cs
    Apps/EtwProcessWatcher.cs
  AudioSwitch.App/                  # WPF shell + composition root
    Features/
      Profiles/ProfilesView.xaml, ProfilesViewModel.cs
      Settings/...
    App.xaml.cs                  # Generic Host wiring
tests/
  AudioSwitch.Core.Tests/           # fast, no Windows APIs
  AudioSwitch.Windows.Tests/        # integration, may be skipped in CI
```

Why three projects and not one or seven:
- **Core as a separate project** makes the dependency rule a *compiler error* instead of a code-review comment, because Core can't reference WPF.
- **Windows adapters** are separate so the core can be reused by a CLI, a companion app or tests ([[Cross-platform Companion Apps]]).
- **No separate "Domain" vs "Application" projects.** For a single-developer app that split adds mapping and indirection with no payoff. Use folders instead.

The project file that enforces the rule (Core targets plain `net10.0`, so `System.Windows` simply isn't available):

Not run — check before use.
```xml
<!-- src/AudioSwitch.Core/AudioSwitch.Core.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>          <!-- NOT net10.0-windows -->
    <Nullable>enable</Nullable>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <IsAotCompatible>true</IsAotCompatible>              <!-- keeps the core trim/AOT friendly -->
  </PropertyGroup>
  <ItemGroup>
    <!-- Abstractions only: logging and options interfaces, not implementations -->
    <PackageReference Include="Microsoft.Extensions.Logging.Abstractions" />
    <PackageReference Include="Microsoft.Extensions.Options" />
  </ItemGroup>
</Project>
```

For enforcing the rules with architecture tests and package hygiene, see [[Modularity and Dependency Management]]. The full solution template is in [[Desktop Starter Template]].

## A use case without MediatR

Many clean or vertical-slice templates route every request through MediatR. Since July 2025, new major versions of MediatR (and AutoMapper) carry a commercial licence. Jimmy Bogard's announcement describes a free Community edition below a revenue threshold. Check the current terms if you depend on it. **For a desktop app you don't need a mediator at all.** A use case is just a class:

Not run — check before use.
```csharp
namespace AudioSwitch.Core.Profiles;

public sealed record ApplyProfileRequest(string ProfileId, int DeviceIndex);

public sealed class ApplyProfile(IProfileStore store, IAudioEndpoints audio, ILogger<ApplyProfile> log)
{
    public async Task<Result<AudioProfile>> HandleAsync(ApplyProfileRequest req, CancellationToken ct)
    {
        var profile = await store.FindAsync(req.ProfileId, ct);
        if (profile is null)
            return Result<AudioProfile>.Fail(new Error("profile.not_found", $"Profile {req.ProfileId} doesn't exist."));

        var devices = audio.Devices;
        if (req.DeviceIndex < 0 || req.DeviceIndex >= devices.Count)
            return Result<AudioProfile>.Fail(new Error("audio.bad_device", "That output device is no longer connected."));

        var applied = audio.TrySetDefault(devices[req.DeviceIndex], profile.VolumePercent);
        if (!applied.IsSuccess) return Result<AudioProfile>.Fail(applied.Error!);

        log.LogInformation("Applied profile {Profile} to device {Index}", profile.Name, req.DeviceIndex);
        return Result<AudioProfile>.Ok(profile);
    }
}

public interface IAudioEndpoints
{
    IReadOnlyList<AudioDevice> Devices { get; }
    Result TrySetDefault(AudioDevice device, int volumePercent);
}
```

The view model calls it directly (CommunityToolkit.Mvvm 8.4 partial properties):

Not run — check before use.
```csharp
public sealed partial class ProfilesViewModel(ApplyProfile applyProfile) : ObservableObject
{
    [ObservableProperty] public partial string? Status { get; set; }

    [RelayCommand]
    private async Task ApplyAsync(string profileId, CancellationToken ct)
    {
        var result = await applyProfile.HandleAsync(new ApplyProfileRequest(profileId, 0), ct);
        Status = result.IsSuccess ? $"Applied {result.Value.Name}" : result.Error!.Message;
    }
}
```

Cross-cutting behaviour such as logging, timing or retry goes in decorators or a Polly pipeline ([[Design Patterns That Matter in Apps]]), not in a mediator pipeline. If you later need in-process publish/subscribe, see [[Event-Driven Design Inside an App]]. The decision is written up as an ADR example in [[Architecture Decision Records]].

**Testing the use case** needs no Windows, no UI and no disk:

Not run — check before use.
```csharp
[Fact]
public async Task Missing_device_returns_error_and_touches_nothing()
{
    var audio = new FakeAudioEndpoints(deviceCount: 1);
    var sut = new ApplyProfile(new InMemoryProfileStore(Profiles.Headset), audio, NullLogger<ApplyProfile>.Instance);

    var result = await sut.HandleAsync(new ApplyProfileRequest("headset", DeviceIndex: 3), CancellationToken.None);

    Assert.Equal("audio.bad_device", result.Error!.Code);
    Assert.Empty(audio.Calls);
}
```

## Before and after: a single-project app grows up

**Before** (common v1 shape, one WPF project, ~4,000 lines):

```
AudioSwitch/
  MainWindow.xaml.cs        # 1,800 lines: handlers, COM audio calls, JSON, HTTP
  Helpers/AudioHelper.cs    # static class
  Helpers/SettingsHelper.cs # static class, File.* everywhere
  Models/Profile.cs         # JSON DTO + bound to UI + rules
```

**After** (same features, after about six small refactor steps, see [[Refactoring Legacy Code Safely]]):

```
src/AudioSwitch.Core/Profiles/{AudioProfile, ProfileMatcher, ApplyProfile, IProfileStore}.cs
src/AudioSwitch.Core/Audio/{IAudioEndpoints, VolumeMath}.cs
src/AudioSwitch.Windows/Audio/{CoreAudioEndpoints, PolicyConfigEndpoints}.cs
src/AudioSwitch.Windows/Profiles/JsonProfileStore.cs   # DTO + mapping live here
src/AudioSwitch.App/Features/Profiles/{ProfilesView.xaml, ProfilesViewModel.cs}
```

The order that keeps the app shipping: extract services inside the one project first, then move UI-free services into a new `Core` project, then move Win32/COM code into `Windows`. Each step is a separate commit with tests green.

## Layouts for other stacks

**Tauri 2 (Rust core + TypeScript UI):**

```
src-tauri/
  crates/core/            # pure Rust: profiles, rules; no tauri dependency
  crates/platform-win/    # windows-rs adapters implementing core traits
  src/commands.rs         # #[tauri::command] = thin driving adapters
  src/main.rs             # composition root
src/                      # TypeScript UI, feature folders
  features/profiles/
  lib/ipc.ts              # typed wrappers around invoke()
```

**Electron / Node TypeScript:** main process = composition root and adapters; renderer = UI; a `packages/core` workspace package with no `electron` or `fs` imports. Enforce with ESLint `no-restricted-imports` on `packages/core`.

**Roblox (Luau):** the platform already forces a hexagon. The **server** is the trusted core; remotes are driving ports; DataStores are driven ports ([[Client-Server Architecture and Remote Security]], [[DataStores, Session Locking and ProfileStore]]).

```
src/
  server/services/        # authoritative rules: CurrencyService, ShopService
  server/adapters/        # DataStore/ProfileStore, MarketplaceService wrappers
  client/controllers/     # UI and input: driving adapters
  shared/                 # pure modules: config tables, pure functions, types
```

Keep `shared/` free of `game:GetService` calls except pure ones, so it can be unit-tested with a Luau test runner ([[Studio Workflow, Tooling and Testing]]).

## Folder layouts per product type

Every layout below applies the same two rules: **group by feature**, and **dependencies point inward** (entry points → features → core; IO adapters implement ports the core or feature defines). The trees are starting points an AI can follow literally. Engine games (Godot, Unity) and the full Roblox tree are in [[Game Architecture - Loop, Systems and ECS]].

### Web app / SaaS (Next.js App Router, TypeScript)

```text
src/
├── app/                          # routes only: pages, layouts, route handlers, server actions
│   ├── (marketing)/page.tsx
│   ├── (app)/invoices/page.tsx   # calls features/invoices, renders components
│   └── api/webhooks/stripe/route.ts
├── features/
│   ├── invoices/
│   │   ├── index.ts              # public API of the feature (server-safe exports)
│   │   ├── pricing.ts            # pure rules
│   │   ├── service.ts            # use cases: createInvoice, markPaid (server-only)
│   │   ├── repo.ts               # data access through the db client (server-only)
│   │   ├── schema.ts             # Zod schemas for input/output
│   │   └── components/           # UI used only by this feature
│   ├── billing/
│   └── auth/
├── components/ui/                # design-system primitives (Button, Dialog); no feature knowledge
├── lib/                          # framework glue: db client, auth session helper, logger
├── config/env.ts                 # validated environment (one place reads process.env)
└── core/                         # Result type, money, ids, clock; no framework imports
```

| Rule | Enforced by |
|---|---|
| `app/` holds no business rules; it calls a feature's `index.ts` | Review + dependency rule `app -> features/*/index.ts` only |
| Server-only modules start with `import "server-only"` | Build error if a client component imports them |
| `core/` imports no React, Next, DB or SDK | dependency-cruiser / ESLint ([[Modularity and Dependency Management]]) |
| Only `config/env.ts` reads `process.env` | ESLint `no-restricted-properties` or a grep in CI |

Template and stack choices: [[Template - Next.js SaaS App]], [[Choosing a Web Stack in 2026]], [[Data Fetching and State on the Web]].

### Single-page app (Vite + React) or browser extension front end

```text
src/
├── main.tsx                      # composition root: providers, router, query client
├── routes/                       # route components: compose features, no fetch calls
├── features/<name>/              # api.ts (typed client calls), hooks.ts, components/, model.ts
├── components/ui/
├── lib/http.ts                   # one fetch wrapper: base URL, auth header, timeout, error mapping
└── core/
```

For a Chrome MV3 extension, add `background/` (service worker: the only place with privileged APIs), `content/` (per-site scripts, minimal) and `shared/messages.ts` (typed message contracts between them). Content scripts never call your back end directly; they message the background worker ([[Template - Chrome MV3 Extension]], [[Browser Extensions Build Guide]]).

### Mobile app (Expo / React Native)

```text
app/                              # expo-router screens: layout + compose features
src/
├── features/<name>/
│   ├── data/                     # SQLite/HTTP access, sync outbox, query hooks
│   ├── model.ts                  # types + pure rules
│   └── components/
├── platform/                     # notifications, haptics, secure storage, deep links (wrappers over Expo modules)
├── components/ui/
└── core/
```

Screens never call `fetch`, SQLite or `SecureStore` directly; they use a feature's hooks, so offline behaviour, retries and caching have one home ([[Template - Expo Mobile App]], [[Mobile App Build Walkthrough with Expo]], [[Offline-first and Sync]]). Flutter uses the same split with `lib/features/<name>/{data,domain,presentation}` ([[Template - Flutter App]]).

### Discord bot (TypeScript or Python)

```text
src/                                     tidybot/                      (Python package)
├── entry/bot.ts      # client, intents      ├── __main__.py               # python -m tidybot
├── entry/deploy-commands.ts                 ├── entry/bot.py              # client, cogs registration
├── features/<name>/                         ├── features/<name>/
│   ├── index.ts      # createXFeature()     │   ├── __init__.py           # setup(bot) / public API
│   ├── commands.ts   # parse -> service     │   ├── cog.py                # slash commands, components
│   ├── service.ts    # rules + use cases    │   ├── service.py            # rules + use cases
│   └── repo.ts       # DB access            │   └── repo.py
├── infra/            # db, config, logger   ├── infra/
└── core/             # Result, clock, ids   └── core/
```

Command handlers parse options, check permissions, call a service and render the reply. Services never import `discord.js` / `discord`; they take IDs and return data, so the same logic runs from slash commands, buttons, scheduled jobs and a web dashboard ([[Discord Bot Architecture and Scaling]], [[Template - Discord Bot]]).

### CLI tool (Python or TypeScript)

```text
mytool/
├── cli.py            # argument parsing, output formatting, exit codes ONLY
├── commands/         # one module per subcommand: validate args -> call core -> return a result object
├── core/             # the library: pure logic + ports; importable without the CLI
├── io/               # file system, HTTP, subprocess adapters
└── config.py         # flags > env vars > config file > defaults, in one place
tests/
```

`cli.py` is the only file that prints or calls `sys.exit`; everything else returns values or raises typed errors. That makes the core reusable (a GUI, a CI step, a notebook) and testable without spawning processes ([[CLI Tools Build Guide]], [[Template - .NET CLI Tool]]). See the worked example below.

### Where does new code go?

| New thing | Goes in | Not in |
|---|---|---|
| A business rule ("discount can't exceed 50%") | The feature's model/rules file, with a unit test | A component, route handler, command handler, MonoBehaviour |
| A call to a new external API | An adapter in `infra/`, `io/` or the feature's `repo`/`api` file, behind a function or interface the feature owns | Directly in UI or rules |
| A reusable UI primitive | `components/ui/` | A feature folder (unless only that feature uses it) |
| A helper used by one feature | That feature's folder | `utils/` |
| A helper used by three or more features, with no feature knowledge | `core/` (or `shared/` in Roblox) | `utils/` with mixed concerns |
| A new environment variable | `config/env.ts` / `config.py` with validation | Inline `process.env` / `os.environ` |
| Cross-feature reaction ("when X happens, also do Y") | An event subscriber in Y ([[Event-Driven Design Inside an App]]) | An extra call inside X |

## How the structure grows

| Stage | Signal to move on | Next shape |
|---|---|---|
| 1. One file / script | Second feature, or the file passes ~300 lines | Feature files in one folder |
| 2. Feature folders, one package | IO creeps into rules; tests need the network or disk | Add `core/` with ports and `infra/`/adapters |
| 3. Core + adapters + entry | A second front end (CLI + GUI, bot + dashboard, game + admin tool) | Workspace packages or separate projects sharing `core` |
| 4. Several packages/projects | Different deploy cadence, privilege or team | Separate processes or services, only now ([[Multi-Process Desktop Architecture]]) |

Moving down a stage is also allowed: merge folders that always change together. Record each move as an ADR ([[Architecture Decision Records]]).

## What great looks like

- [ ] The top-level folder names explain the app's purpose (features), not the framework (`controllers/`, `models/`, `views/` alone say nothing).
- [ ] A new teammate or AI can answer "where does X go?" from the table above or the agent instructions file without asking.
- [ ] Rules are unit-tested without the UI, network, database or engine.
- [ ] The entry point (composition root) is the only place that knows every concrete type.
- [ ] Adding a feature touches its own folder plus one registration line.
- [ ] The dependency rules are checked by a tool in CI, not just written down.

## Telling an AI agent which style the project uses

Paste the tree for the product type plus this block into `AGENTS.md` / `CLAUDE.md` ([[CLAUDE.md and AGENTS.md Templates per Project Type]]):

```markdown
## Structure (do not invent a new one)
- Style: feature folders + core/ports. Tree: see above. Dependency direction: entry -> features -> core.
- Each feature has: a public entry (index/__init__/façade), rules (pure, tested), use cases/services, data access.
- UI, route handlers, command handlers and engine scripts only parse input, call a use case and render output.
- New IO (HTTP, DB, file, OS, SDK) goes in an adapter behind a function/interface the feature or core owns.
- Do not add a mediator, generic repository, CQRS split or extra layers. Do not create new top-level folders.
- If a change does not fit this structure, stop and propose an ADR instead of improvising.
```

### Common AI mistakes with architecture styles

| Mistake | How it shows up | Fix |
|---|---|---|
| Applies an enterprise template by default | Four projects, `IRepository<T>`, MediatR, AutoMapper in a 2,000-line tool | Name the style and say "no mediator, no generic repository" in the instructions |
| Layer-first folders | `controllers/`, `services/`, `repositories/` each with one file per feature | Feature folders; give the tree |
| Mixes styles mid-project | Half the features in `features/`, new ones in `modules/` | "Do not create new top-level folders" rule |
| Interfaces for everything | `IInvoiceService` with one implementation | Interfaces only at IO boundaries or where tests need a fake |
| Logic in the framework layer | Rules in a React component or a `#[tauri::command]` | "Handlers only parse, call, render" rule |

## Choosing a style

```mermaid
flowchart TD
    A[New app] --> B{More than ~5 screens<br/>or more than ~3 IO dependencies?}
    B -- No --> S[Single project, feature folders.<br/>Interfaces only around OS/HTTP.]
    B -- Yes --> C{Will the rules be reused<br/>CLI / service / companion / tests?}
    C -- Yes --> H[Hexagonal-lite: Core + Adapters + App,<br/>feature folders inside each]
    C -- No --> V[One app project, vertical slices,<br/>ports for IO]
    H --> D{Team grows or a plugin SDK appears?}
    D -- Yes --> M[Split Core into published contracts<br/>see Designing APIs and SDKs]
```

## Decision guide

| You are building | Structure | Why |
|---|---|---|
| A 2-screen tray toggle | One project, feature folders | Ceremony costs more than it saves |
| Tray utility over OS or vendor APIs (audio switcher, screenshot tool) | Core + Windows + App | OS/vendor code must be faked; rules reused by CLI |
| File encryptor or 2FA app | Core + Crypto/Storage adapters + App, strict | Auditable core, no UI near secrets ([[Local Data Storage and Encryption]]) |
| App with plugins | Add a `Plugins.Abstractions` contracts project | Plugins compile against contracts only ([[Plugin and Extension Architectures]]) |
| Web API backend | Vertical slices + minimal APIs; ports only for external services | Request-shaped work fits slices ([[ASP.NET Core Minimal API Zero to Deployed]]) |
| Game in an engine | Engine scene/components + pure gameplay modules | Engine is the framework; keep rules pure ([[Game Architecture - Loop, Systems and ECS]]) |
| Roblox game | Server services / client controllers / shared modules | Trust boundary is the architecture |

- **Game-adjacent overlays and hot loops** need performance more than layering. Keep the frame loop free of DI and interfaces in the hot path, and put abstraction at the edges.
- **Anything holding secrets (file encryptor, authenticator):** a strict core matters most here. Crypto and storage rules sit in a core with no UI, which is also easier to audit ([[Local Data Storage and Encryption]]).
- **Tauri/Rust apps:** same idea. Put the core logic in a Rust crate, keep `#[tauri::command]` functions as thin adapters, and the TypeScript UI is just another driving adapter.

### When CQRS, a mediator or event sourcing *is* worth it

| Technique | Worth it when | Not worth it when |
|---|---|---|
| CQRS (separate read and write models) | Reads need very different shapes from writes (dashboards over a sync log) | One SQLite file and a few screens |
| Mediator pipeline | Many handlers share 3+ cross-cutting behaviours and a team wants uniformity | Solo app, ~15 actions |
| Event sourcing | Audit/history *is* the product, or you sync by replaying events | A settings file |
| Separate Domain project | Domain shared by several apps or published | One app |

## Worked example

### Example file encryptor: the same default, with a security twist

The audio-switcher layout above is the template. A file encryptor (a passphrase-protected container for documents) uses the same three projects, but the boundary carries more weight: anything that touches keys must sit behind a port so it can be audited in one place and swapped per platform.

```
src/
  Locker.Core/                   # net10.0: no WPF, no Win32, no file IO
    Open/OpenContainer.cs        # use case
    Open/IKeyDerivation.cs       # port: Argon2id lives in an adapter
    Open/IDeviceKeyStore.cs      # port: DPAPI / Windows Hello / TPM
    Entries/LockedFile.cs, EntryId.cs
    Storage/IContainerFile.cs    # port: encrypted file read/write
    Session/ContainerSession.cs  # state record with no secrets
  Locker.Windows/                # net10.0-windows adapters
    Crypto/Argon2idKeyDerivation.cs
    Crypto/DpapiDeviceKeyStore.cs, HelloDeviceKeyStore.cs
    Storage/AtomicContainerFile.cs # write temp + replace
  Locker.App/                    # WPF/WinUI shell, composition root
tests/
  Locker.Core.Tests/             # fake KDF (fast), fake file, real rules
```

**Before.** The v0.3 `OpenWindow.xaml.cs` read the file, ran Argon2id on the UI thread, called DPAPI and set `App.IsOpen = true`. Nothing could be tested without a real container and a real Windows user profile, and a "failed attempts" rule was impossible to add safely.

Not run — check before use.
```csharp
// BEFORE: code-behind does everything
private async void OpenButton_Click(object sender, RoutedEventArgs e)
{
    var bytes = File.ReadAllBytes(_path);                                   // IO in the UI
    var key = Argon2.Hash(PassphraseBox.Password, bytes[..16]);             // blocks the UI thread
    try { _container = ContainerFormat.Decrypt(bytes, key); App.IsOpen = true; } // static global
    catch { MessageBox.Show("Wrong passphrase"); }                          // every error = "wrong passphrase"
}
```

**After.** The use case sits in Core and only sees ports. The rules (attempt limit, lockout, which errors mean "wrong passphrase") are now unit-testable with fakes in milliseconds.

Not run — check before use.
```csharp
namespace Locker.Core.Open;

public sealed record OpenRequest(string ContainerPath, ReadOnlyMemory<char> Passphrase);

public sealed class OpenContainer(
    IContainerFile file,
    IKeyDerivation kdf,
    IContainerSessionService session,
    TimeProvider clock)
{
    public const int MaxAttempts = 5;
    public static readonly TimeSpan Lockout = TimeSpan.FromMinutes(1);

    public async Task<Result<Unit>> HandleAsync(OpenRequest req, CancellationToken ct)
    {
        var s = session.Current;
        if (s.FailedAttempts >= MaxAttempts && clock.GetUtcNow() - s.LastFailureAt < Lockout)
            return Result.Fail<Unit>(Errors.Open.LockedOut);

        var header = await file.ReadHeaderAsync(req.ContainerPath, ct);      // adapter: atomic, no UI
        if (header.IsFailure) return Result.Fail<Unit>(header.Error);        // corrupt ≠ wrong passphrase

        using var key = await kdf.DeriveAsync(req.Passphrase, header.Value.KdfParams, ct); // off the UI thread
        var opened = await file.OpenAsync(req.ContainerPath, key, ct);

        if (opened.IsFailure && opened.Error == Errors.Container.AuthTagMismatch)
        {
            session.RecordFailure(clock.GetUtcNow());
            return Result.Fail<Unit>(Errors.Open.WrongPassphrase);
        }
        if (opened.IsFailure) return Result.Fail<Unit>(opened.Error);

        session.Open(opened.Value, clock.GetUtcNow());
        return Result.Ok(Unit.Value);
    }
}
```

The view model calls `HandleAsync` and maps the error code to a message; the code-behind is empty. The KDF, DPAPI and file adapters are the only places a security review has to read line by line ([[Local Data Storage and Encryption]], [[Error Handling Result Types and Resilience]]). Writing this as ADR-0001 ("Core owns ports; crypto only in Locker.Windows/Crypto") stops a later shortcut from calling DPAPI from a view model ([[Architecture Decision Records]]).

### Roblox game: keep `shared/` pure so it can be tested

The same idea in a Roblox game: rules that don't need the engine live in `shared/` and get unit tests; services wrap them with engine calls.

Not run — check before use.
```lua
--!strict
-- shared/RebirthRules.lua — pure: no game:GetService, no Instances
local RebirthRules = {}

export type Progress = { coins: number, rebirths: number }

function RebirthRules.cost(rebirths: number): number
	return math.floor(1000 * 1.5 ^ rebirths)
end

function RebirthRules.tryRebirth(p: Progress): (boolean, Progress)
	local cost = RebirthRules.cost(p.rebirths)
	if p.coins < cost then return false, p end
	return true, { coins = 0, rebirths = p.rebirths + 1 }
end

return RebirthRules
```

```lua
-- server/services/RebirthService.lua — the adapter: remotes + data, rules delegated
local RebirthRules = require(game:GetService("ReplicatedStorage").Shared.RebirthRules)
local DataService = require(script.Parent.DataService)

Remotes.Rebirth.OnServerEvent:Connect(function(player: Player)
	local profile = DataService.Get(player)
	if not profile then return end
	local ok, nextProgress = RebirthRules.tryRebirth(profile.Data.Progress)
	if ok then profile.Data.Progress = nextProgress end
end)
```

`RebirthRules` can run under Lune or Jest Lua outside Studio ([[Studio Workflow, Tooling and Testing]]), and the economy maths is reviewable without reading remote code.

### CLI tool (Python): parsing at the edge, library in the middle

**Before.** `dedupe.py`, a 500-line script that finds duplicate photos, mixed `argparse`, `print`, `os.walk`, hashing and `sys.exit(1)` calls throughout. Adding a `--json` output mode meant editing 30 `print` calls; a GUI wrapper someone wanted to build had to shell out and parse text.

**After.** The same feature set in four small modules. Only `cli.py` prints or exits.

Not run — check before use.
```python
# dedupe/core.py — the library: pure logic over a port; no printing, no sys.exit
from __future__ import annotations

import hashlib
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Callable, Iterable, Protocol

class FileSource(Protocol):
    def files(self, root: Path, extensions: frozenset[str]) -> Iterable[Path]: ...
    def read_chunks(self, path: Path) -> Iterable[bytes]: ...

@dataclass(frozen=True, slots=True)
class DuplicateGroup:
    digest: str
    size: int
    paths: tuple[Path, ...]

    @property
    def wasted_bytes(self) -> int:
        return self.size * (len(self.paths) - 1)

class DedupeError(Exception):
    """Expected failures the CLI turns into a message and exit code."""

def find_duplicates(source: FileSource, root: Path, extensions: frozenset[str],
                    size_of: Callable[[Path], int]) -> list[DuplicateGroup]:
    if not root.exists():
        raise DedupeError(f"Folder not found: {root}")
    by_size: dict[int, list[Path]] = defaultdict(list)
    for path in source.files(root, extensions):
        by_size[size_of(path)].append(path)

    groups: list[DuplicateGroup] = []
    for size, paths in by_size.items():
        if len(paths) < 2:
            continue                                   # unique size: cannot be a duplicate
        by_hash: dict[str, list[Path]] = defaultdict(list)
        for path in paths:
            h = hashlib.blake2b(digest_size=20)
            for chunk in source.read_chunks(path):
                h.update(chunk)
            by_hash[h.hexdigest()].append(path)
        groups += [DuplicateGroup(d, size, tuple(sorted(p))) for d, p in by_hash.items() if len(p) > 1]
    return sorted(groups, key=lambda g: g.wasted_bytes, reverse=True)
```

Not run — check before use.
```python
# dedupe/io_fs.py — the real file system adapter
from pathlib import Path
from typing import Iterable

class LocalFiles:
    def files(self, root: Path, extensions: frozenset[str]) -> Iterable[Path]:
        for path in root.rglob("*"):
            if path.is_file() and path.suffix.lower() in extensions:
                yield path

    def read_chunks(self, path: Path, size: int = 1 << 20) -> Iterable[bytes]:
        with path.open("rb") as f:
            while chunk := f.read(size):
                yield chunk
```

Not run — check before use.
```python
# dedupe/cli.py — the only module that parses args, prints and exits
import argparse
import json
import sys
from pathlib import Path

from dedupe.core import DedupeError, find_duplicates
from dedupe.io_fs import LocalFiles

EXIT_OK, EXIT_DUPES_FOUND, EXIT_USAGE = 0, 1, 2

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="dedupe", description="Find duplicate files.")
    parser.add_argument("folder", type=Path)
    parser.add_argument("--ext", default=".jpg,.jpeg,.png,.heic", help="comma-separated extensions")
    parser.add_argument("--json", action="store_true", help="machine-readable output")
    args = parser.parse_args(argv)

    extensions = frozenset(e.strip().lower() for e in args.ext.split(",") if e.strip())
    try:
        groups = find_duplicates(LocalFiles(), args.folder, extensions, size_of=lambda p: p.stat().st_size)
    except DedupeError as e:
        print(f"error: {e}", file=sys.stderr)
        return EXIT_USAGE

    if args.json:
        json.dump([{"digest": g.digest, "size": g.size, "paths": [str(p) for p in g.paths]} for g in groups],
                  sys.stdout, indent=2)
        print()
    else:
        for g in groups:
            print(f"{len(g.paths)} copies, {g.wasted_bytes / 1e6:.1f} MB wasted:")
            for p in g.paths:
                print(f"  {p}")
    return EXIT_DUPES_FOUND if groups else EXIT_OK

if __name__ == "__main__":
    sys.exit(main())
```

Tests call `find_duplicates` with a fake `FileSource` holding in-memory bytes, so they run in milliseconds and never touch the disk. The exit-code contract (0 = clean, 1 = duplicates found, 2 = usage error) is documented in `--help` and in the README, because scripts and CI depend on it ([[CLI Tools Build Guide]]).

## Pitfalls

- **Layered with the database at the bottom**, so every rule depends on EF Core or SQLite types. Invert it with a port.
- **Anaemic "service" classes** that hold all the logic, plus entities that are bags of properties. That's fine for CRUD. For rule-heavy areas such as note-sync merge or licence state, put the behaviour on the types ([[Domain Modelling for Apps]]).
- **Copying an enterprise clean architecture template** (four projects, CQRS, mediator, AutoMapper, repository *and* unit of work) into a 3,000-line utility. See [[Architecture Anti-Patterns Checklist]].
- **Repositories wrapping EF Core one-to-one.** If you use EF Core, its `DbContext` already *is* a unit of work. Add a port only where you want to swap storage or fake it.
- **Core targeting `net10.0-windows`** "just for one API". The rule is gone the moment you do it. Put that API behind a port.
- **Ports that mirror the vendor API** instead of your need. You then can't swap vendors anyway.
- **Feature folders that import each other freely.** Slices should talk through a use case's public entry or events, not helpers.
- **Mapping everywhere.** Map at real boundaries (JSON file ↔ domain, domain ↔ view model), not between every layer.
- **Framework folders as the architecture** (`pages/`, `components/`, `hooks/`, `services/` at the top of a growing SaaS). Every feature then spreads across four folders. Fix: feature folders, with `components/ui/` only for shared primitives.
- **CLI modules that print and exit from deep inside.** Fix: return values or raise typed errors; only `cli.py`/`main` prints and exits.
- **Discord command handlers that query the database and compute rules inline.** Fix: handler → service → reply.

## Checklist

- [ ] Core targets plain `net10.0` (or a pure Rust crate / pure TS package) and builds alone.
- [ ] Every IO dependency the core uses is an interface defined in the core.
- [ ] Only the composition root references every project.
- [ ] Each feature folder has one obvious entry point (a use case or view model).
- [ ] Architecture tests exist for the two or three rules you care most about.
- [ ] The choice is recorded in ADR-0001.

## Quick reference

| Layer/project | May reference | Must not reference |
|---|---|---|
| `Core` | BCL, `Microsoft.Extensions.*.Abstractions`, `Microsoft.Extensions.Options` | WPF, WinUI, `System.Net.Http`, Win32 interop, EF Core, vendor SDKs |
| `Windows` adapters | Core, Win32/vendor SDKs, `HttpClient`, SQLite | App/UI |
| `App` | Everything | – (it is the composition root) |
| Tests | The project under test, fakes | Other test projects' internals |

## FAQ

**Is "hexagonal-lite" just Clean Architecture with fewer projects?**
Mostly. Both keep the dependency rule (adapters depend on the core, never the reverse). The difference is pragmatic: no separate Domain/Application projects, no mediator, feature folders instead of technical layers.

**When is one project enough?**
Under about five screens and three IO dependencies, with no second front end planned. Use feature folders and keep IO behind interfaces in an `Adapters` folder; split into projects when tests start needing Windows APIs.

**Vertical slice or hexagonal?**
They combine: slices (features) are the folder layout; the hexagon is the dependency rule. Slice-only without a dependency rule tends to scatter IO into every feature.

**Do I need MediatR for use cases?**
No. A sealed class with `HandleAsync`, injected where it's used, gives the same structure with plain debugging and no licence question. See "A use case without MediatR" above and [[Architecture Decision Records]] worked example 1.

**Where do view models go?**
In the App project, inside feature folders next to their views. They call use cases and map results to display text; they hold no business rules. See [[MVVM and Dependency Injection]].

**Can Core reference `Microsoft.Extensions.*` packages?**
Abstractions are fine (`Logging.Abstractions`, `Options`). Hosting, HTTP and EF Core implementations belong in adapters or the App.

**How should I explain the layout to an AI assistant?**
Put the tree and the three dependency rules in the instructions file, plus "new IO goes behind a port in Core with the adapter in .Windows". Add architecture tests so a wrong reference fails CI ([[Modularity and Dependency Management]]).

**Does this work for Roblox?**
Yes: server services are the core, remotes and DataStores are adapters, and `shared/` holds pure rules, as in the worked example. See [[Game Architecture - Loop, Systems and ECS]].

**Does Next.js (or any framework) dictate the architecture?**
It dictates the routing layer (`app/`), not where rules live. Keep `app/` thin and put features in `features/`; the framework can then change versions or even be replaced without rewriting rules.

**Is Python's "flat module" style OK for a small tool?**
Yes up to a few hundred lines. Once there are two or more commands or any IO besides reading arguments, split into `cli.py` + `core.py` + an IO module as in the CLI worked example.

## Unverified / changes fast

- MediatR/AutoMapper licence terms (dual RPL/commercial with a community tier, July 2025) can change; check the current licence before adopting.
- The exact dates for onion (2008) and Clean Architecture (2012 post) are from memory.
- *(Added 2026-12-01)* The `server-only` package behaviour in Next.js App Router and expo-router's `app/` convention are from memory of 2025–2026 docs; check the framework version in use.

## Real-world references

- [[Architecture Case Studies - Web, Backend and SaaS]] — Shopify's modular monolith and Basecamp's Majestic Monolith: boundaries without microservices.
- [[Reference Repos - Backends and APIs]] — `dotnet/eShop`, `ardalis/CleanArchitecture` and `jasontaylordev/CleanArchitecture` to compare against the lighter default here.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys, EarTrumpet and Files show real layouts for Windows utilities.
- [[Reading List - Books for App and Game Developers]] — *A Philosophy of Software Design* and *Clean Architecture* (read with the caveats listed there).
- Alistair Cockburn, "Hexagonal Architecture" — https://alistair.cockburn.us/hexagonal-architecture/ (URL **unverified**; the C2 wiki copy in Sources was checked)
- Jimmy Bogard, "Vertical Slice Architecture" — https://jimmybogard.com/vertical-slice-architecture/
- Microsoft, "Common web application architectures" (layered and clean in .NET) — https://learn.microsoft.com/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures

## Sources

- https://en.wikipedia.org/wiki/Hexagonal_architecture_(software) — Cockburn, 2005 origin, checked 2026-11.
- https://Gist.github.com/timabell/4f6b6d222b7742f4784b3b306a0cfd43 — copy of the original C2 wiki text, checked 2026-11.
- https://jimmybogard.com/vertical-slice-architecture/ — listed in search results, not opened.
- https://www.jimmybogard.com/automapper-and-mediatr-commercial-editions-launch-today/ — commercial editions announcement, checked 2026-11.
- https://milanjovanovic.tech/blog/mediatr-and-masstransit-going-commercial-what-this-means-for-you.md — secondary summary.

## Related
- [[Data Access Design - Persistence Ports, Transactions and Read Models]]: where queries and transactions go in the Core + Adapters layout
- [[Modularity and Dependency Management]] — enforce the boundaries
- [[Domain Modelling for Apps]] — what lives inside the core
- [[SOLID and Clean Code in CSharp]] — dependency inversion
- [[MVVM and Dependency Injection]] — the App layer and composition root
- [[Composition Roots and Dependency Injection Design]] — lifetimes, scopes per window or document, validation
- [[Multi-Process Desktop Architecture]] — when the app needs a second process
- [[Desktop Starter Template]] — ready-made solution layout
- [[Architecture Decision Records]] — record the choice
- [[Game Architecture - Loop, Systems and ECS]] · [[Client-Server Architecture and Remote Security]]
- [[Template - Next.js SaaS App]] · [[Template - Expo Mobile App]] · [[Template - Discord Bot]] · [[CLI Tools Build Guide]] — starter projects for the layouts above
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] — where the structure rules go
- [[Software Architecture MOC]]
