---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, modularity]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Drawing and enforcing module boundaries (internal, projects, architecture tests) and keeping external dependencies healthy: a package vetting checklist with licence drift, Central Package Management, lock files, NuGet Audit (transitive by default on net10.0), wrapping volatile vendor SDKs, and the npm/pnpm, Cargo and Roblox Wally equivalents."
use-when: ["splitting an app into projects or modules", "adding an architecture test so Core never references WPF or HTTP", "deciding whether to add a NuGet/npm/Cargo package", "setting up central package versions, lock files and vulnerability audits", "wrapping a vendor SDK (analytics, licensing, payments) so it can be swapped"]
stack: [csharp, dotnet, typescript, rust, luau, python, unity, godot]
level: intermediate
---

# Modularity and Dependency Management

> [!summary] TL;DR
> - Two halves: **internal dependencies** (which of your modules may use which) and **external dependencies** (which packages, which version, which licence). Both drift silently unless automated checks run.
> - Enforce boundaries with the **compiler** where you can (separate projects, `internal` by default) and **architecture tests** where you can't (namespaces, "features don't reference each other").
> - Every package is code you ship, patch and license. Vet maintenance, transitive size, AOT/trim support and **licence drift** (MediatR/AutoMapper went commercial in 2025).
> - .NET hygiene: **Central Package Management**, committed `packages.lock.json` + `--locked-mode` in CI, **NuGet Audit** (on `net10.0` the default mode is `all`, i.e. transitive), batched update PRs.
> - Wrap volatile vendor SDKs behind a port with a **null-object** fallback. Prefer a modular monolith; add processes only for privilege, isolation or lifetime.

## Use this note when

- You are adding a project, module or package to an app.
- A security advisory lands for a transitive package and you need to know if you're affected.
- **Read instead:** [[Architecture Styles for Small Apps]] for which modules to have, [[Desktop Starter Template]] for the actual `Directory.Build.props` and solution layout, [[Package Managers and Build Tools]] for tooling basics, [[Open Source, Closed Source and Licences]] for licence meanings, [[Secure Auto-Update and Supply-Chain Safety]] for supply-chain attacks.

## Module boundaries

A good module has a **small public surface**, **high cohesion** (things that change together live together) and **one direction of dependency**.

```mermaid
flowchart LR
    App[App.Wpf] --> Core
    App --> Win[Adapters.Windows]
    Win --> Core
    Cli[App.Cli] --> Core
    Cli --> Win
    Tests[Core.Tests] --> Core
    Core -. forbidden .-> Win
    Core -. forbidden .-> App
    linkStyle 6 stroke:#f55,stroke-dasharray:4
    linkStyle 7 stroke:#f55,stroke-dasharray:4
```

*Red dashed lines are forbidden.*

Ways to draw the boundary, from lightest to heaviest:

| Mechanism | Enforced by | Use when |
|---|---|---|
| Folder plus namespace | Code review only | Small app or prototype |
| `internal` types inside one project | Compiler (within the assembly) | Hide helpers, and expose one façade class per feature |
| Separate `.csproj` | Compiler (missing reference is an error) | Core vs adapters vs UI ([[Architecture Styles for Small Apps]]) |
| Architecture tests | Test run in CI | Rules the compiler can't see, such as "features don't reference each other" |
| Separate NuGet package / plugin contract | Versioning plus API compatibility checks | Others build against it ([[Designing APIs and SDKs]]) |
| Separate process | OS | Untrusted plugins or elevated helpers ([[Plugin and Extension Architectures]], [[IPC and Background Workers]]) |

**Rules of thumb:**
- Make types `internal` by default and `public` only on purpose. `InternalsVisibleTo` for the test project is fine. Using it to let other production projects poke at internals is a smell.
- Within one project, a feature folder exposes **one** entry type (`ExportCaptures`, `ApplyProfile`). Other features call that type, never its helpers.
- Cycles between projects are impossible in .NET, but cycles between **namespaces** inside a project aren't. Architecture tests catch those.
- **Cohesion test:** if two folders always change in the same commit, merge them; if one folder changes for two unrelated reasons, split it.

### Measuring coupling cheaply

| Signal | How to see it | Action |
|---|---|---|
| Files touched per feature commit | `git log --stat` on recent feature commits | > 8 files across 4+ folders = layer-first structure, move toward feature folders |
| Change coupling | Files that always change together (`git log --name-only`, or a tool like CodeScene) | Put them in one module |
| Fan-in / fan-out per namespace | Architecture test listing dependencies, or NDepend | High fan-out from Core = it knows too much |
| Public type count | `PublicAPI.Shipped.txt` length | Rising every release = surface creep |

## Enforcing rules with architecture tests

NetArchTest.Rules and ArchUnitNET are two libraries for this. The snippet below uses NetArchTest's fluent style (*check the method names against the current package version*).

Not run — check before use.
```csharp
using NetArchTest.Rules;
using Xunit;

public class ArchitectureTests
{
    private static readonly System.Reflection.Assembly CoreAsm = typeof(SnapTool.Core.Profiles.ApplyProfile).Assembly;

    [Fact]
    public void Core_does_not_depend_on_UI_or_Windows_APIs()
    {
        var result = Types.InAssembly(CoreAsm)
            .ShouldNot()
            .HaveDependencyOnAny("System.Windows", "Microsoft.UI", "Microsoft.Win32", "System.Net.Http")
            .GetResult();

        Assert.True(result.IsSuccessful, string.Join(", ", result.FailingTypeNames ?? []));
    }

    [Fact]
    public void Features_do_not_reference_each_other()
    {
        string[] features = ["Profiles", "Display", "Licensing"];
        foreach (var f in features)
        {
            var others = features.Where(o => o != f).Select(o => $"SnapTool.Core.{o}").ToArray();
            var result = Types.InAssembly(CoreAsm)
                .That().ResideInNamespace($"SnapTool.Core.{f}")
                .ShouldNot().HaveDependencyOnAny(others)
                .GetResult();
            Assert.True(result.IsSuccessful, $"{f} -> {string.Join(", ", result.FailingTypeNames ?? [])}");
        }
    }

    [Fact]
    public void ViewModels_use_core_use_cases_not_adapters()
    {
        var appAsm = typeof(SnapTool.App.Features.Profiles.ProfilesViewModel).Assembly;
        var result = Types.InAssembly(appAsm)
            .That().HaveNameEndingWith("ViewModel")
            .ShouldNot().HaveDependencyOn("SnapTool.Windows")
            .GetResult();
        Assert.True(result.IsSuccessful, string.Join(", ", result.FailingTypeNames ?? []));
    }
}
```

"Features don't reference each other" is often too strict: features may legitimately use another feature's public entry type. Allow-list those (`Profiles` may use `Display.IDisplayColorControl`) rather than deleting the test.

Without a library, a test that reflects over referenced assemblies covers the most important rule:

Not run — check before use.
```csharp
[Fact]
public void Core_references_no_UI_or_Windows_assemblies()
{
    string[] banned = ["PresentationFramework", "PresentationCore", "WindowsBase", "Microsoft.WinUI", "System.Windows.Forms"];
    var refs = typeof(SnapTool.Core.Profiles.ApplyProfile).Assembly.GetReferencedAssemblies().Select(a => a.Name);
    Assert.Empty(refs.Intersect(banned));
}
```

**Other stacks:**
- **TypeScript:** ESLint `no-restricted-imports` (or `import/no-restricted-paths`) on `packages/core` to forbid `electron`, `fs`, `@tauri-apps/*`; `dependency-cruiser` for full graph rules.
- **Rust:** separate crates in a workspace make the rule a compile error; `cargo deny` can ban specific crates per workspace member (*per-member bans unverified*).
- **Roblox:** keep `shared/` modules free of `game:GetService("DataStoreService")` and similar; a grep in CI (or a selene lint rule) is enough.

## External dependencies: the policy

Every package is code you ship and must keep patched, and it's also a licence you've accepted. For a paid app ([[Licensing and Anti-Piracy]], [[Legal and Ops for Indie Software]]) that matters twice over.

**Before adding a package, ask:**
1. Could the BCL (base class library) do it? `System.Text.Json`, `Channels`, `TimeProvider`, `RandomNumberGenerator`, `HttpClient` plus resilience, `HybridCache`, and `Microsoft.Extensions.*` cover a lot.
2. Is it maintained, with a release in the last year and issues getting answers?
3. **What's the licence, and can it change?** MediatR and AutoMapper moved new major versions to a dual RPL/commercial licence in 2025. Older versions keep their original licence. Pin consciously.
4. How big is its transitive tree, and does it break trimming or AOT? (Matters for [[Performance and App Size]].)
5. For a security app, has anyone audited it? Prefer the platform crypto ([[Crypto Libraries - Don't Roll Your Own]]).
6. Who publishes it? Prefer packages with a verified owner prefix on NuGet and signed packages; be wary of typo-squats (`Newtonsoft.Jsonn`).
7. What happens if it disappears tomorrow? If the answer is "rewrite half the app", wrap it.

### Package vetting record (keep one line per package)

| Package | Why | Licence | Last release | Transitive deps | AOT/trim | Wrapped? | Reviewed |
|---|---|---|---|---|---|---|---|
| CommunityToolkit.Mvvm 8.4.2 | MVVM generators | MIT | 2026-03 | 0 | Yes | No (UI layer only) | 2026-11-28 |
| Polly.Core (v8) | Resilience | BSD-3 | *check* | Few | Yes | Via pipelines | 2026-11-28 |
| Stateless 5.21.0 | State machines | Apache-2.0 | *check* | 0 | *check* | No | 2026-11-28 |
| Vendor analytics SDK | Telemetry | Proprietary | – | Many | No | **Yes** (`IAnalytics`) | 2026-11-28 |

Licences in the table are from memory; confirm in each package's metadata. A table like this in the repo (or an ADR per risky package, [[Architecture Decision Records]]) makes licence drift visible at update time.

### Keeping it healthy (.NET)

| Practice | How |
|---|---|
| One version per package across the solution | Central Package Management: `Directory.Packages.props` with `ManagePackageVersionsCentrally` |
| Pin transitive versions you care about | `CentralPackageTransitivePinningEnabled` in the same file |
| Reproducible restores | `RestorePackagesWithLockFile=true`, commit `packages.lock.json`, and use `--locked-mode` in CI |
| Know about vulnerabilities | NuGet Audit runs during restore. **On projects targeting `net10.0`+, `NuGetAuditMode` defaults to `all` (direct + transitive)**; below that it defaults to `direct`. `dotnet list package --vulnerable --include-transitive` for a report; `dotnet package update --vulnerable` to bump to the first fixed version |
| Smaller graphs | Package pruning (on by default for `net10.0`) removes packages the platform already provides |
| Find outdated packages | `dotnet list package --outdated`, plus Dependabot or Renovate PRs, batched weekly |
| Licence inventory | Generate a third-party notices file at release time and review new entries |
| Treat audit warnings seriously | `<WarningsAsErrors>NU1901;NU1902;NU1903;NU1904</WarningsAsErrors>` for moderate-and-up advisories (*codes from memory: NU1901 low … NU1904 critical*) |

Not run — check before use.
```xml
<!-- Directory.Packages.props at the repo root -->
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <CentralPackageTransitivePinningEnabled>true</CentralPackageTransitivePinningEnabled>
  </PropertyGroup>
  <ItemGroup>
    <PackageVersion Include="CommunityToolkit.Mvvm" Version="8.4.2" />
    <PackageVersion Include="Microsoft.Extensions.Hosting" Version="10.0.0" />
    <PackageVersion Include="Microsoft.Extensions.Http.Resilience" Version="10.0.0" />
    <PackageVersion Include="Stateless" Version="5.21.0" />
    <!-- Pin a vulnerable transitive dependency to a fixed version -->
    <PackageVersion Include="System.Text.RegularExpressions" Version="4.3.1" />
  </ItemGroup>
</Project>
```

Not run — check before use.
```xml
<!-- Directory.Build.props: lock files and audit for every project -->
<Project>
  <PropertyGroup>
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
    <NuGetAudit>true</NuGetAudit>
    <NuGetAuditMode>all</NuGetAuditMode>          <!-- explicit, so older TFMs also audit transitive packages -->
    <NuGetAuditLevel>moderate</NuGetAuditLevel>
  </PropertyGroup>
</Project>
```

Version numbers for `Microsoft.Extensions.*` above are placeholders for "the 10.0.x line"; use the latest patch.

Not run — check before use.
```powershell
# CI: fail if the lock file is out of date, then report vulnerabilities
dotnet restore --locked-mode
dotnet list package --vulnerable --include-transitive
dotnet list package --outdated
```

The same ideas apply in other ecosystems:
- **npm/pnpm (TypeScript, Tauri front end):** commit the lockfile, use `pnpm audit`, and prefer workspaces for shared packages. Watch for packages that run `postinstall` scripts (pnpm can restrict lifecycle scripts to an allow-list; *setting name unverified*). Use `npm ci` / `pnpm install --frozen-lockfile` in CI.
- **Cargo (Rust):** `Cargo.lock` is committed for apps. `cargo audit` checks vulnerabilities and `cargo deny` checks licences and duplicate crates. Cargo **features** let a crate be modular inside itself.
- **Roblox (Wally / Rojo):** pin package versions in `wally.toml`, commit `wally.lock`, and vendor critical packages (ProfileStore-style data libraries) so a yanked package can't break a live game ([[Frameworks and Libraries]], [[Roblox Dev Tooling]]).

## Wrap volatile dependencies

If a package is likely to change or be replaced (a licensing SDK, a payments SDK, an analytics SDK), put an adapter around it ([[Design Patterns That Matter in Apps]]):

Not run — check before use.
```csharp
// Core owns the port
public interface IAnalytics { void Track(string evt, IReadOnlyDictionary<string, string>? props = null); }

// Adapter project owns the vendor package
internal sealed class VendorAnalytics(VendorClient client) : IAnalytics
{
    public void Track(string evt, IReadOnlyDictionary<string, string>? props = null)
        => client.Capture(evt, props?.ToDictionary(kv => kv.Key, kv => (object)kv.Value));
}

// Null object for tests, opt-out users, and "vendor gone"
internal sealed class NoAnalytics : IAnalytics { public void Track(string e, IReadOnlyDictionary<string, string>? p = null) { } }
```

Swapping vendors then touches one file plus the DI line, and respecting an opt-out setting is trivial ([[Analytics Crash Reporting and Experiments]]).

**Which dependencies to wrap:**

| Dependency | Wrap? | Why |
|---|---|---|
| BCL, `Microsoft.Extensions.*` abstractions | No | Stable, ubiquitous |
| UI toolkit (WPF, CommunityToolkit.Mvvm) | No | It *is* the UI layer; confine it to the App project instead |
| Vendor SDKs (hardware SDKs, analytics, licensing, payment) | **Yes** | Volatile, untestable, replaceable |
| HTTP APIs you call | Yes | Typed client behind a port; fakes in tests |
| Serialisation library | Usually no | Keep it at the adapter edge; DTOs live there |
| Database / ORM | At the port level | `IProfileStore`, not a generic repository |

## Modular monolith vs many processes

For desktop apps, **one process with strong module boundaries** is almost always right. Split into processes only for:
- privilege separation, such as an elevated helper ([[IPC and Background Workers]]),
- isolating untrusted or crash-prone code (plugins, vendor drivers),
- a background agent that must outlive the UI.

Every process boundary adds IPC, versioning between the parts, and harder debugging.

| Split | Benefit | Cost |
|---|---|---|
| Feature folders | Grouping | None |
| Projects | Compiler-enforced direction | Slightly slower builds |
| Packages (internal NuGet feed) | Reuse across apps | Versioning, release process |
| Processes | Isolation, privilege | IPC protocol, deployment, debugging |

**Sharing code across your own apps** (screenshot tool, audio switcher, launcher): start by copying a small file; once three apps share it, extract an `Acme.Common`-style package with its own SemVer and changelog. Don't share UI code early: apps diverge visually fast.

## Worked example

### Example file encryptor: one crypto boundary, enforced by tests and package policy

**Before.** Three projects referenced crypto packages directly. `Locker.App` called `Konscious.Security.Cryptography.Argon2id` in a settings dialog to "test KDF speed", `Locker.Core` had a `using Sodium;` for a random helper, and a shell-extension experiment pulled in a second Argon2 package with different parameter defaults. A security review would have had to read most of the codebase to find every place keys are derived.

**Goal.** Exactly one module may derive keys, encrypt or decrypt: `Locker.Windows/Crypto`. Everything else goes through ports in Core (`IKeyDerivation`, `IContainerCipher`). The rule is enforced three ways: the **compiler** (Core can't reference the package), an **architecture test** (no other namespace may use the crypto types), and **package policy** (one approved package per job, pinned, audited).

**Step 1 — package policy in one file.** Central Package Management (`Directory.Packages.props`) pins versions; the vetting record from earlier in this note gets a line per crypto package.

```xml
<!-- Directory.Packages.props (excerpt) -->
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
    <NuGetAudit>true</NuGetAudit>
    <NuGetAuditMode>all</NuGetAuditMode>
    <NuGetAuditLevel>low</NuGetAuditLevel>
  </PropertyGroup>
  <ItemGroup>
    <!-- Crypto: ONLY referenced by Locker.Windows. See docs/adr/0002-crypto-boundary.md -->
    <PackageVersion Include="NSec.Cryptography" Version="VERSION_FROM_VETTING_RECORD" />
    <PackageVersion Include="Konscious.Security.Cryptography.Argon2" Version="VERSION_FROM_VETTING_RECORD" />
  </ItemGroup>
</Project>
```

Version numbers are placeholders on purpose: check the current releases and the vetting record before copying.

**Step 2 — the architecture test.**

Not run — check before use.
```csharp
using NetArchTest.Rules;   // 1.3.2 on NuGet, checked 2026-11-28; method names unverified

public class CryptoBoundaryTests
{
    private static readonly string[] CryptoNamespaces =
        ["NSec.Cryptography", "Konscious.Security.Cryptography", "System.Security.Cryptography"];

    [Fact]
    public void Only_the_crypto_adapter_uses_crypto_libraries()
    {
        var assemblies = new[]
        {
            typeof(Locker.Core.Open.OpenContainer).Assembly,
            typeof(Locker.Windows.Storage.AtomicContainerFile).Assembly,
            typeof(Locker.App.App).Assembly,
        };

        var result = Types.InAssemblies(assemblies)
            .That().DoNotResideInNamespace("Locker.Windows.Crypto")
            .ShouldNot().HaveDependencyOnAny(CryptoNamespaces)
            .GetResult();

        Assert.True(result.IsSuccessful,
            "Crypto used outside Locker.Windows.Crypto: " +
            string.Join(", ", result.FailingTypeNames ?? []));
    }
}
```

`System.Security.Cryptography` is in the list because "just one `Aes.Create()` in a helper" is exactly how a second, unreviewed encryption path appears. If a hash for non-secret purposes is needed elsewhere (file checksums for the cache), add a narrow exception for that namespace with a comment, rather than loosening the rule.

**Step 3 — the port and a null object for tests.**

Not run — check before use.
```csharp
namespace Locker.Core.Open;

public interface IKeyDerivation
{
    Task<ContainerKey> DeriveAsync(ReadOnlyMemory<char> passphrase, KdfParams p, CancellationToken ct);
}

// tests/Locker.Core.Tests — fast, deterministic, obviously not secure
internal sealed class FakeKeyDerivation : IKeyDerivation
{
    public Task<ContainerKey> DeriveAsync(ReadOnlyMemory<char> passphrase, KdfParams p, CancellationToken ct)
        => Task.FromResult(ContainerKey.FromBytesForTests(SHA256.HashData(Encoding.UTF8.GetBytes(passphrase.ToString()))));
}
```

The fake lives in the test project (outside the boundary test's assemblies), so Core tests run in milliseconds while the real Argon2id adapter gets its own integration tests with known test vectors ([[Crypto Libraries - Don't Roll Your Own]], [[Local Data Storage and Encryption]]).

**Result.** A security review now reads one folder. Swapping Argon2 libraries (or moving to libsodium's Argon2id through NSec) touches one adapter and one `PackageVersion` line, and the ADR records why ([[Architecture Decision Records]]).

### Roblox game: pinned packages behind one shim

Wally (or pesde) packages are pinned in `wally.toml`. Game code never requires `Packages.*` directly for volatile libraries; one shim module does, so replacing a networking or promise library touches one file.

```toml
# wally.toml
[dependencies]
Promise = "evaera/promise@4.0.0"       # exact versions; update in one batched PR
```

Not run — check before use.
```lua
--!strict
-- shared/Async.lua — the only module that knows which promise library we use
local Promise = require(game:GetService("ReplicatedStorage").Packages.Promise)

local Async = {}
function Async.retry(fn: () -> any, times: number) return Promise.retry(Promise.promisify(fn), times) end
function Async.delay(seconds: number) return Promise.delay(seconds) end
return Async
```

Check licences of Roblox packages the same way as NuGet ones, since many are MIT but not all ([[Reference Repos - Roblox and Luau]]).

## What great looks like

An AI (or a reviewer) can verify each line below without running the app. If any line fails, the structure will rot as the codebase grows.

- [ ] **One sentence per module.** Every top-level folder or project has a one-line purpose in its README or in `AGENTS.md`. If the sentence needs "and", the module does two jobs.
- [ ] **The dependency direction is written down** (a diagram or a list such as `app -> features -> core`, never the reverse) and a tool in CI fails the build when it is broken.
- [ ] **Each feature has one public entry** (`index.ts`, `__init__.py` with `__all__`, a C# façade class, a Luau module returning one table). Other features import only that entry.
- [ ] **No cycles** between modules. The checker reports zero.
- [ ] **Platform code is at the edge.** Core imports nothing from the UI toolkit, the OS, the network library, the database driver, `discord.js`, `game:GetService("DataStoreService")`, `UnityEngine` (if it is a pure assembly), or Godot nodes.
- [ ] **Shared code is small and boring.** `shared/`, `common/` or `utils/` holds pure helpers with no feature knowledge. It is not where unsorted code goes.
- [ ] **Every third-party package has a vetting line** (licence, last release, why it is needed) and a lockfile is committed.
- [ ] **Deleting a feature is a folder delete** plus one registration line. If deleting a feature breaks five other features, the boundaries are fake.

## Enforcing boundaries in TypeScript, Python, Luau and engines

The C# section above uses projects and architecture tests. The same rules in other stacks:

| Stack | Strongest cheap enforcement | Second line |
|---|---|---|
| TypeScript (web, Electron, Discord bot, CLI) | `dependency-cruiser` rules in CI | ESLint `no-restricted-imports` or `eslint-plugin-boundaries`; workspace packages in a monorepo |
| Python (bots, CLIs, back ends) | `import-linter` contracts (`lint-imports`) | Package layout with `_private` modules and `__all__` |
| Luau (Roblox) | Folder split by Rojo (`server/`, `client/`, `shared/`) so the client cannot even see server modules | A CI script that greps `require` paths and banned services |
| Unity (C#) | Assembly Definition files (`.asmdef`) with explicit references; a missing reference is a compile error | `Auto Referenced` off for core assemblies; EditMode tests on the pure assembly |
| Godot (GDScript/C#) | For C#, separate `.csproj` class libraries for pure logic; for GDScript, convention plus a CI grep | Autoload count kept small; scenes talk through signals |

### TypeScript: dependency-cruiser rules

Not run — check before use. (`dependency-cruiser` option names from memory of v16; **unverified** for the current major.)
```js
// .dependency-cruiser.cjs — run with: npx depcruise src --config .dependency-cruiser.cjs
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-cycles",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "core-is-pure",
      comment: "core/ holds rules only: no framework, no IO",
      severity: "error",
      from: { path: "^src/core" },
      to: { path: "^(src/(app|features|infra)|node_modules/(react|next|discord\\.js|electron|pg|@prisma))" },
    },
    {
      name: "features-only-via-index",
      comment: "Import another feature through its index.ts, never its internals",
      severity: "error",
      from: { path: "^src/features/([^/]+)/" },
      to: {
        path: "^src/features/([^/]+)/.+",
        pathNot: ["^src/features/$1/", "^src/features/[^/]+/index\\.ts$"],
      },
    },
    {
      name: "no-infra-from-ui",
      comment: "UI calls use cases, not the database or HTTP clients",
      severity: "error",
      from: { path: "^src/app" },
      to: { path: "^src/infra" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
  },
};
```

The `$1` back-reference ("same feature as the source") is a documented dependency-cruiser feature, but test the rule on a deliberate violation before trusting it. A rule that never fires is worse than none.

A lighter alternative inside ESLint (flat config):

Not run — check before use.
```js
// eslint.config.js (excerpt)
export default [
  {
    files: ["src/core/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { group: ["react", "react-dom", "next/*", "electron", "discord.js", "node:fs", "node:child_process"],
            message: "core/ must stay pure. Put IO in src/infra and pass it in." },
          { group: ["**/features/*/*"], message: "Import a feature through its index.ts only." },
        ],
      }],
    },
  },
];
```

### Python: import-linter contracts

`import-linter` reads contracts from `pyproject.toml` (or `.importlinter`) and the `lint-imports` command fails CI on a broken contract. Contract types include `layers`, `forbidden` and `independence`.

Not run — check before use.
```toml
# pyproject.toml
[tool.importlinter]
root_package = "tidybot"

[[tool.importlinter.contracts]]
name = "Layers: entry points -> features -> core"
type = "layers"
layers = [
    "tidybot.entry",      # discord client, CLI, HTTP handlers
    "tidybot.features",
    "tidybot.core",
]

[[tool.importlinter.contracts]]
name = "Core is pure"
type = "forbidden"
source_modules = ["tidybot.core"]
forbidden_modules = ["discord", "httpx", "sqlalchemy", "tidybot.infra"]

[[tool.importlinter.contracts]]
name = "Features are independent"
type = "independence"
modules = [
    "tidybot.features.moderation",
    "tidybot.features.levels",
    "tidybot.features.tickets",
]
```

Inside each feature package, expose the public surface explicitly so "import from the package, not its files" is easy to follow:

Not run — check before use.
```python
# tidybot/features/levels/__init__.py
"""Levels feature: XP for messages, level-up announcements. Public API below; everything else is private."""
from tidybot.features.levels.service import LevelService, LevelUp
from tidybot.features.levels.commands import register_commands

__all__ = ["LevelService", "LevelUp", "register_commands"]
```

Name private modules with a leading underscore (`_xp_curve.py`) so a reader and an AI can see at a glance which files are internals.

### Luau / Roblox: a boundary check script

Rojo maps `src/server` to `ServerScriptService`, `src/client` to `StarterPlayerScripts` and `src/shared` to `ReplicatedStorage`, so the client physically cannot `require` a server module. What Rojo does not stop is `shared/` code calling server-only services or one service reaching into another's internals. A small script in CI catches both.

Not run — check before use.
```python
#!/usr/bin/env python3
"""check_luau_boundaries.py — fail CI when Roblox module boundaries are broken.
Usage: python check_luau_boundaries.py src
"""
import pathlib
import re
import sys

SERVER_ONLY_SERVICES = {"DataStoreService", "MessagingService", "MemoryStoreService",
                        "ServerStorage", "ServerScriptService", "HttpService"}
GET_SERVICE = re.compile(r'GetService\(\s*["\'](\w+)["\']\s*\)')
# Matches require(script.Parent.Parent.Services.ShopService.Internal.Prices) style paths
REQUIRE_INTERNAL = re.compile(r'require\([^)]*\.Services\.(\w+)\.(\w+)')

def main(root: str) -> int:
    errors: list[str] = []
    for path in pathlib.Path(root).rglob("*.luau"):
        text = path.read_text(encoding="utf-8")
        rel = path.as_posix()
        if "/shared/" in rel or "/client/" in rel:
            for svc in GET_SERVICE.findall(text):
                if svc in SERVER_ONLY_SERVICES:
                    errors.append(f"{rel}: uses server-only service {svc}")
        for owner, inner in REQUIRE_INTERNAL.findall(text):
            if f"/Services/{owner}/" not in rel:
                errors.append(f"{rel}: reaches into {owner}.{inner}; require {owner} itself")
    for e in errors:
        print(e)
    return 1 if errors else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "src"))
```

Adjust the patterns to the project's require style (string requires such as `require("@shared/Signal")` need a different regex). `.lua` files need adding to the glob if the project has not switched to `.luau`.

### Unity: assembly definitions as the module system

Unity compiles everything under `Assets/` into `Assembly-CSharp` unless folders have an `.asmdef`. With asmdefs, each module becomes an assembly and a missing reference is a compile error, which is the same guarantee as separate `.csproj` files in .NET.

```text
Assets/_Project/
├── Scripts/
│   ├── Core/            Game.Core.asmdef        (noEngineReferences: true, pure C# rules: stats, damage, economy)
│   ├── Gameplay/        Game.Gameplay.asmdef    (refs: Game.Core, Unity.InputSystem)
│   ├── UI/              Game.UI.asmdef          (refs: Game.Core, Game.Gameplay events only)
│   ├── Infrastructure/  Game.Infra.asmdef       (refs: Game.Core; saves, analytics, platform SDKs)
│   └── Bootstrap/       Game.Bootstrap.asmdef   (refs: all; the composition root scene script)
└── Tests/
    ├── EditMode/        Game.Core.Tests.asmdef  (refs: Game.Core; fast, no scene)
    └── PlayMode/        Game.PlayMode.Tests.asmdef
```

Not run — check before use. (Field names match the asmdef JSON format as remembered; Unity regenerates the file when edited in the Inspector, so prefer the Inspector and compare.)
```json
{
  "name": "Game.Core",
  "rootNamespace": "Game.Core",
  "references": [],
  "includePlatforms": [],
  "excludePlatforms": [],
  "allowUnsafeCode": false,
  "autoReferenced": false,
  "noEngineReferences": true
}
```

`noEngineReferences: true` makes `using UnityEngine;` a compile error in Core, which keeps damage formulas, inventory rules and economy maths testable in milliseconds ([[Unity 6 Crash Course]], [[Template - Unity 6 Project]]).

### Godot: keep logic out of nodes

Godot has no assembly-level boundary for GDScript. The practical rule: scenes and nodes are presentation; rules live in plain classes (`RefCounted` or `Resource` in GDScript, plain C# classes in a separate class library for Godot .NET). Keep autoloads (singletons) to a handful (`Events`, `Save`, `Settings`) and forbid gameplay scripts from reaching up the tree with `get_node("/root/...")` paths; pass references in or use signals ([[Godot 4 Crash Course]], [[Template - Godot 4 Project]]).

## Module boundaries for common product types

[[Architecture Styles for Small Apps]] has the full folder trees per product type. The boundary rule that matters most in each:

| Product | The one boundary to enforce first | Why |
|---|---|---|
| Web app / SaaS (Next.js, Vite) | `server-only` code (DB, secrets, payment SDK) never imported by client components | A leaked import ships secrets or server code to the browser |
| Desktop (.NET, Tauri, Electron) | Core never imports UI or OS APIs; in Electron, renderer never gets Node | Testability; Electron renderer with Node is a security hole |
| Mobile (Expo, Flutter) | Screens never call `fetch` or storage directly; go through a feature's data module | Offline, retries and caching need one place |
| Discord bot | Command handlers never hold business rules; they parse, call a service, render a reply | Same logic must work from slash commands, buttons, scheduled jobs and a dashboard |
| Roblox game | Client code never decides money, damage or inventory; server services own state | Exploiters run their own client code ([[Client-Server Architecture and Remote Security]]) |
| Godot / Unity game | Rules (stats, economy, save schema) in pure code; nodes and MonoBehaviours only present | Rules become testable and survive scene refactors |
| CLI | `main` only parses arguments and maps exit codes; commands call a library layer | The library can be reused and tested without spawning processes |

## Telling an AI agent to keep the boundaries

AI coding agents follow written rules far better than implied ones, and they break boundaries most often by "just importing the thing" to make a change compile. Put the rules where the agent reads them first (`AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`; see [[CLAUDE.md and AGENTS.md Templates per Project Type]]).

Copy-paste block, edit the names:

```markdown
## Architecture rules (do not break; ask first if a change seems to need it)
- Dependency direction: `entry -> features -> core`. `core/` imports nothing from features, entry, infra,
  frameworks or IO libraries.
- Features import each other only through their public entry (`features/<name>/index.ts` |
  `features/<name>/__init__.py` | the feature's module table). Never import another feature's internal files.
- New third-party packages: do not add one without saying why, its licence and its last release date.
  Prefer the standard library. Never add a package to fix a type error.
- New code goes in the feature it belongs to. Do not create `utils/`, `helpers/`, `common/` or `misc/` files
  for feature-specific code.
- Before finishing, run `npm run lint:arch` (or `lint-imports`, or the architecture tests) and fix violations by
  moving code, not by adding exceptions. Adding an exception needs an ADR in docs/adr/.
```

Then make the check part of the agent's definition of done ([[Agentic Coding Workflow - Plan, Build, Verify]], [[Definition of Done Checklists per App Type]]). An agent that runs the boundary check after each change fixes its own violations; one that is only told the rule forgets it after a few files.

### Common AI mistakes with modularity

| Mistake | What it looks like | Prevention |
|---|---|---|
| Reaching into internals | `import { calcXp } from "../levels/xpCurve"` | Index-only rule in the boundary checker |
| Dumping into `utils` | `utils.ts` grows to 900 lines of unrelated helpers | Rule in `AGENTS.md`; review any new file in `shared/` |
| Adding a package for one function | `lodash` for `debounce`, `moment` for one date format | "Ask before adding a dependency" rule; vetting line required |
| Moving logic into the framework layer | Business rules written inside a React component, a Discord command handler or a `MonoBehaviour.Update` | Use-case/service layer named in the rules; tests only against that layer |
| "Fixing" a cycle with a lazy import | `import()` inside a function, `require` inside a Luau function body | Fix the direction instead: extract the shared type into core, or publish an event |
| Inventing a parallel structure | A new `services/` folder next to the existing `features/` | Rules say where new code goes; reviewer rejects new top-level folders without an ADR |

## Worked example: a Discord bot that outgrew one file

**Before.** A TypeScript moderation-and-levels bot started as `index.ts` (1,400 lines). Slash commands, XP maths, Postgres queries and the scheduled "weekly top chatters" post all lived there. Adding a ticket system meant editing the same file as levels, and a change to the XP formula broke the weekly post because both called an untested inline query.

**After.**

```text
src/
├── entry/
│   ├── bot.ts               # creates the discord.js Client, registers features, starts
│   └── jobs.ts              # scheduler: calls feature services on a timer
├── features/
│   ├── levels/
│   │   ├── index.ts         # export { createLevelsFeature, type LevelService }
│   │   ├── service.ts       # XP rules (pure) + LevelRepo port
│   │   ├── commands.ts      # /rank, /leaderboard: parse -> service -> embed
│   │   └── repo.pg.ts       # Postgres implementation of LevelRepo
│   ├── moderation/ ...
│   └── tickets/ ...
├── core/
│   ├── result.ts            # Result type, error codes
│   └── clock.ts             # Clock port (tests use a fake)
└── infra/
    ├── db.ts                # pg Pool
    └── config.ts            # validated env
```

Not run — check before use.
```ts
// src/features/levels/index.ts — the only file other code may import from this feature
import type { Pool } from "pg";
import { LevelService } from "./service.js";
import { PgLevelRepo } from "./repo.pg.js";
import { levelCommands } from "./commands.js";
import type { Clock } from "../../core/clock.js";

export type { LevelService };

export function createLevelsFeature(deps: { db: Pool; clock: Clock }) {
  const service = new LevelService(new PgLevelRepo(deps.db), deps.clock);
  return { name: "levels", service, commands: levelCommands(service) } as const;
}
```

Not run — check before use.
```ts
// src/entry/bot.ts — composition root; the only file that knows every feature
import { Client, GatewayIntentBits, Events } from "discord.js";
import { createLevelsFeature } from "../features/levels/index.js";
import { createModerationFeature } from "../features/moderation/index.js";
import { db } from "../infra/db.js";
import { config } from "../infra/config.js";
import { systemClock } from "../core/clock.js";

const features = [
  createLevelsFeature({ db, clock: systemClock }),
  createModerationFeature({ db, clock: systemClock }),
];
const commands = new Map(features.flatMap(f => f.commands.map(c => [c.data.name, c] as const)));

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const command = commands.get(interaction.commandName);
  if (!command) return;
  await command.execute(interaction);
});
await client.login(config.DISCORD_TOKEN);
```

The weekly job now calls `levels.service.topChatters(guildId, since)`, the same method `/leaderboard` uses, so the XP formula has one owner and one test suite. The dependency-cruiser config above runs in CI and fails if `tickets/` imports `levels/service.ts` directly. Full bot structure and scaling: [[Discord Bot Architecture and Scaling]], [[Template - Discord Bot]].

## Pitfalls

- **Everything `public`**, so any project can use any helper. Fix: `internal` by default.
- **`InternalsVisibleTo` between production projects.** Fix: make the API public on purpose or merge the projects.
- **Version drift** (three versions of `System.Text.Json` across projects). Fix: CPM.
- **No lock file**, so CI restores different transitive versions than your machine.
- **Ignoring audit warnings** because they're "only transitive". Since `net10.0` they show up by default for a reason.
- **Upgrading everything in one PR**, so a regression can't be bisected. Batch by risk.
- **Vendor types in Core** signatures. Fix: adapter + port.
- **Splitting into processes for "cleanliness"**, then fighting IPC bugs.
- **A boundary rule that never fires** because the path regex is wrong. Fix: add one deliberate violation in a test branch and confirm CI fails.
- **Barrel files that re-export everything** (`export * from "./internal"`), which turns the public entry into a hole. Fix: export named items only.
- **Unity project with no asmdefs**, so every script sees every other script and compile times grow with the project. Fix: add asmdefs from the start; `noEngineReferences` on Core.
- **Roblox `shared/` modules that call `DataStoreService`**, which errors on the client and couples shared code to the server. Fix: the boundary script above.

## Checklist

- [ ] Core builds alone and has an architecture test banning UI/Windows/HTTP references.
- [ ] `Directory.Packages.props` with CPM; no `Version=` on `PackageReference` items.
- [ ] `packages.lock.json` committed; CI uses `--locked-mode`.
- [ ] NuGet Audit on with `all` mode; moderate+ advisories fail the build.
- [ ] Every non-Microsoft package has a vetting line (licence, maintenance, AOT).
- [ ] Volatile vendor SDKs are wrapped behind ports with a null object.
- [ ] Third-party notices regenerated each release.

## Quick reference

| Command / setting | Purpose |
|---|---|
| `ManagePackageVersionsCentrally` | Central Package Management |
| `CentralPackageTransitivePinningEnabled` | Pin transitive versions |
| `RestorePackagesWithLockFile`, `dotnet restore --locked-mode` | Reproducible restores |
| `NuGetAudit`, `NuGetAuditMode` (`direct`/`all`), `NuGetAuditLevel` | Vulnerability audit during restore |
| `dotnet list package --vulnerable --include-transitive` | Report |
| `dotnet package update --vulnerable` | Bump vulnerable packages |
| `dotnet list package --outdated` | Find updates |
| `cargo audit`, `cargo deny check licenses` | Rust equivalents |
| `pnpm audit`, `pnpm install --frozen-lockfile` | Node equivalents |

## FAQ

**How many projects should a small app have?**
Usually three (Core, Windows adapters, App) plus test projects. More only when a module has a different deployment, privilege or reuse need ([[Architecture Styles for Small Apps]]).

**NetArchTest or ArchUnitNET?**
Either. NetArchTest.Rules (1.3.2 on NuGet, 2026-11-28) is small and fluent; ArchUnitNET (0.13.5) has a richer rule language and xUnit/NUnit integrations. Pick one and keep the rules few and meaningful.

**Should I commit `packages.lock.json`?**
Yes for apps. Restore with `--locked-mode` in CI so a transitive update can't sneak in. Update deliberately in batched PRs.

**Is NuGet Audit enough for supply-chain safety?**
It catches known vulnerabilities, not malicious new versions. Add pinned versions, lock files, a short vetting record per package and caution with brand-new or single-maintainer packages ([[Postmortems - Supply Chain and Update Failures]]).

**When should I wrap a third-party SDK?**
When it's volatile (analytics, licensing, hardware vendor SDKs), has licence risk, or must be fakeable in tests. Stable BCL-level libraries (System.Text.Json) don't need a wrapper.

**How do I check licences for drift?**
Record the licence in the vetting line, and re-check on every major version bump. MediatR and AutoMapper show that a permissive library can change terms between majors ([[Open Source, Closed Source and Licences]]).

**Modular monolith or separate processes?**
Modular monolith by default. Add a process only for elevation, crash isolation, a different lifetime (service, updater) or untrusted code ([[Multi-Process Desktop Architecture]]).

**How do I stop features referencing each other?**
An architecture test that feature namespaces may only depend on Core and shared UI, plus communicating through ports or events ([[Event-Driven Design Inside an App]]).

**Monorepo with packages, or one package with folders?**
One package with feature folders and a boundary checker until a second deployable (a dashboard next to a bot, a worker next to an API) needs the same code. Then move shared code to a workspace package ([[Template - TypeScript Monorepo]]).

**What is the Python equivalent of an architecture test?**
`import-linter` contracts run by `lint-imports` in CI. For very small tools, a pytest that walks `ast` imports in `core/` and fails on banned modules works too.

**Do barrel files (`index.ts`) hurt performance?**
Large barrels that re-export a whole library can slow bundlers and test runners. Per-feature barrels with a handful of named exports are fine; avoid one giant `src/index.ts` that re-exports everything.

## Unverified / changes fast

- NetArchTest/ArchUnitNET method names and current versions. *(2026-11-28: versions checked on NuGet, NetArchTest.Rules 1.3.2 and TngTech.ArchUnitNET 0.13.5; method names still unverified.)*
- NU190x warning code mapping; `dotnet package update --vulnerable` availability depends on SDK version (seen in search results for .NET 10).
- Licences in the vetting table; pnpm lifecycle-script allow-list setting name.
- *(Added 2026-12-01, not re-checked on the web)* dependency-cruiser option names (`forbidden`, `pathNot`, `$1` back-references, `doNotFollow`, `tsConfig`); import-linter contract keys (`root_package`, `layers`, `forbidden`, `independence`); Unity asmdef field names (`noEngineReferences`, `autoReferenced`). All are from memory; run each tool once on a deliberate violation.

## Real-world references

- [[Architecture Case Studies - Web, Backend and SaaS]] — Shopify's modular monolith with enforced component boundaries (Packwerk).
- [[Postmortems - Supply Chain and Update Failures]] — event-stream, xz-utils, Shai-Hulud and the 2026 npm waves: why pinning, lock files and vetting matter.
- [[Reference Repos - Security and Password Apps]] — libsodium, NSec and age as crypto building blocks to depend on.
- [[Standards, RFCs and Specs Every App Developer Meets]] — SPDX licence identifiers, SBOM formats and semver.
- Microsoft Learn, "Central Package Management" — https://learn.microsoft.com/nuget/consume-packages/central-package-management
- Microsoft Learn, "Auditing package dependencies for security vulnerabilities" — https://learn.microsoft.com/nuget/concepts/auditing-packages
- NetArchTest — https://github.com/BenMorris/NetArchTest
- ArchUnitNET — https://github.com/TNG/ArchUnitNET
- dependency-cruiser — https://github.com/sverweij/dependency-cruiser (rule format for TypeScript/JavaScript boundaries)
- import-linter — https://github.com/seddonym/import-linter (Python layer and independence contracts)
- Unity Manual, "Assembly definitions" — https://docs.unity3d.com/Manual/assembly-definition-files.html

## Sources

- https://learn.microsoft.com/en-us/dotnet/core/compatibility/sdk/10.0/nugetaudit-transitive-packages — `NuGetAuditMode` defaults to `all` for `net10.0`+, `direct` otherwise, checked 2026-11.
- https://learn.microsoft.com/nuget/concepts/auditing-packages — NuGet Audit settings, checked 2026-11.
- https://devblogs.microsoft.com/dotnet/nuget-package-pruning-in-dotnet-10/ — package pruning on by default for .NET 10 (seen in search results), checked 2026-11.
- https://www.jimmybogard.com/automapper-and-mediatr-commercial-editions-launch-today/ — licence change.
- https://github.com/jasontaylordev/CleanArchitecture/discussions/1346 — listed in search results, not opened.
- https://www.nuget.org/packages/CommunityToolkit.Mvvm · https://packages.nuget.org/packages/Stateless/ — versions in the vetting table, checked 2026-11.
- https://api.nuget.org/v3-flatcontainer/netarchtest.rules/index.json and .../tngtech.archunitnet/index.json — latest versions 1.3.2 and 0.13.5, checked 2026-11-28.

## Related

- [[Architecture Styles for Small Apps]] — which modules
- [[Desktop Starter Template]] — build files in full
- [[Package Managers and Build Tools]] · [[Open Source, Closed Source and Licences]]
- [[Secure Auto-Update and Supply-Chain Safety]] — supply-chain threats
- [[Designing APIs and SDKs]] — when a module becomes a package
- [[Discord Bot Architecture and Scaling]] · [[Template - Discord Bot]] — the bot layout in full
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] — where the agent rules go
- [[Unity 6 Crash Course]] · [[Godot 4 Crash Course]] — engine module systems
- [[Software Architecture MOC]]
