---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, dotnet, unit-tests]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Pick and set up a .NET 10 test framework (xUnit v3 4.0, MSTest 4, NUnit, TUnit) on Microsoft.Testing.Platform, choose a licence-safe assertion library after the FluentAssertions change, and run it locally and in CI."
use-when: ["creating a new .NET test project", "choosing between xUnit v3, MSTest 4, NUnit and TUnit", "replacing FluentAssertions in a commercial app", "moving dotnet test from VSTest to Microsoft.Testing.Platform", "upgrading to xUnit v3 4.0"]
stack: [csharp, dotnet, xunit, mstest, nunit, tunit, shouldly]
level: intermediate
verified: 2026-11-28
---

# Unit Testing in .NET

> [!summary] TL;DR
> - **New work: xUnit v3 4.0.0** (14 Aug 2026) on **Microsoft.Testing.Platform (MTP) v2**. MSTest 4 (`MSTest.Sdk`) is an equally good all-Microsoft choice. TUnit 1.x is fast and modern but younger.
> - In .NET 10, switch `dotnet test` to MTP with `global.json` → `"test": { "runner": "Microsoft.Testing.Platform" }`. Then **every** test project in the repo must use MTP.
> - **FluentAssertions 8+ needs a paid Xceed licence for commercial use.** Use **Shouldly**, **AwesomeAssertions** (Apache 2.0 fork that keeps the `FluentAssertions` namespace), or plain `Assert`.
> - Build-checked 2026-11-28: pin **`xunit.v3` 4.0.3**, keep **`GenerateDocumentationFile=true`** in test projects, pass `TestContext.Current.CancellationToken` (`xUnit1051`), and filter with `--filter-not-trait`. See [[#Build-checked facts (2026-11-28)]].
> - Pin all versions in `Directory.Packages.props` and review dependency bumps for licence changes.
> - Use v3 features: `TestContext.Current.CancellationToken`, `ValueTask` lifetimes, `Assert.Skip*`, `[Fact(Explicit = true)]`.

## Use this note when

- You are creating a test project or choosing a framework.
- You are upgrading xUnit v3 to 4.0 or moving from VSTest to MTP.
- You need a FluentAssertions replacement.
- **Read instead:** what to test in [[Solo Developer Testing Strategy]]; mocking in [[Test Doubles Mocking and OS Seams]]; view-model tests in [[Testing MVVM View Models]]; coverage in [[Mutation Testing and Code Coverage]].

## State of the frameworks (checked 2026-11-27)

| Framework | Latest seen | Notes |
|---|---|---|
| **xUnit.net v3** | **4.0.0**, 14 Aug 2026 (with Analyzers 2.0.0 and `xunit.runner.visualstudio` 4.0.0) | Adds Native AOT test builds (`.aot` core package variants), **full test-case parallelisation**, class and method orderers, fixture lifecycle notifications, generic attributes on .NET 8+, and a native console runner as a .NET tool. **Default MTP support is now v2** (2.3.3 at release); MTP v1 support is discontinued. 3.2.2 (14 Jan 2026) was the previous minor and added a Native AOT-compatible assertion library |
| **NUnit** | **5.0.0**, 27 Sep 2026, per the NUnit framework release notes page | A major release with breaking changes that continue v4's move to more type-safe asserts. I didn't read the full list: check it before upgrading (details **unverified**) |
| **MSTest** | **4.x** stable (NuGet shows `MSTest.TestAdapter` 4.5.x, `MSTest.Sdk` 4.4.0 seen) | Microsoft supports only the latest release. `MSTest.Sdk` no longer adds `Microsoft.NET.Test.Sdk` when using MTP; set `UseVSTest=true` to go back to VSTest. The adapter depends on MTP 2.5.x |
| **TUnit** | **1.x** (1.17.29 seen on a NuGet feed) | Source-generated tests, parallel by default, built on MTP only. Fast and AOT-friendly. Younger ecosystem: check that the add-ons you need (Verify, Testcontainers) have TUnit packages |

### Microsoft.Testing.Platform (MTP)

MTP is the newer runner that replaces VSTest. Test projects become small executables that host their own runner. From the .NET 10 SDK, `dotnet test` can run MTP natively. Turn it on in `global.json` at the repo root:

Not run — check before use.
```json
{
  "sdk": {
    "version": "10.0.100",
    "rollForward": "latestFeature"
  },
  "test": {
    "runner": "Microsoft.Testing.Platform"
  }
}
```

Facts from Microsoft's docs (checked 2026-11):
- This mode needs MTP **1.7.0 or later**. xUnit v3 4.0 and MSTest 4 bring MTP 2.x.
- Once it's on, **every** test project in the solution must use MTP. A VSTest project in the same solution is an error.
- The old workarounds (`TestingPlatformDotnetTestSupport` and the extra `--` before arguments) aren't needed in this mode.
- Running MTP projects under the old VSTest mode of `dotnet test` is being removed for the .NET 10 SDK in MTP v2. If you see "Testing with VSTest target is no longer supported by Microsoft.Testing.Platform on .NET 10 SDK and later", add the `global.json` section above.
- xUnit v3 4.0 ships `.mtp-off` package variants if you must stay on VSTest.

The SDK version number in the example is a placeholder: use the band you have installed (`dotnet --list-sdks`).

### Which one for you?

| If… | Pick |
|---|---|
| New .NET 10 project, want the biggest add-on ecosystem (Verify, Testcontainers, CsCheck work anywhere) | **xUnit v3** |
| You like staying 100% on Microsoft packages and a one-line `MSTest.Sdk` project | **MSTest 4** |
| Existing NUnit suites | **NUnit**, and plan the 5.0 move on purpose |
| Maximum speed, Native AOT tests, and you don't mind a younger tool | **TUnit** (check add-on support first) |

Don't mix frameworks inside one solution unless you're migrating.

## xUnit v3 project setup

xUnit v3 test projects are **executables**. You can `dotnet run` them directly.

Templates (from the xUnit docs):

Not run — check before use.
```powershell
dotnet new install xunit.v3.templates
dotnet new xunit3 -f net10.0 -o tests/MyApp.Core.Tests --command-line mtp
dotnet add tests/MyApp.Core.Tests reference src/MyApp.Core
```

`tests/MyApp.Core.Tests/MyApp.Core.Tests.csproj`:

Not run — check before use.
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <OutputType>Exe</OutputType>
    <Nullable>enable</Nullable>
    <IsPackable>false</IsPackable>
    <!-- With global.json "test.runner" = MTP, no extra MTP properties are needed.
         Older docs mention <UseMicrosoftTestingPlatformRunner>; it is not needed for this setup (unverified). -->
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="xunit.v3" />
    <!-- Keeps Visual Studio / Rider Test Explorer working; harmless under MTP (whether still required is unverified) -->
    <PackageReference Include="xunit.runner.visualstudio" />
    <PackageReference Include="Shouldly" />
    <PackageReference Include="NSubstitute" />
    <PackageReference Include="NSubstitute.Analyzers.CSharp" PrivateAssets="all" />
    <PackageReference Include="Microsoft.Extensions.TimeProvider.Testing" />
    <PackageReference Include="Microsoft.Testing.Extensions.CodeCoverage" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\..\src\MyApp.Core\MyApp.Core.csproj" />
  </ItemGroup>
</Project>
```

`Microsoft.NET.Test.Sdk` is only needed in VSTest mode. The 4.0 release notes list the core packages as `xunit.v3.core` (plus `.mtp-v2` and `.mtp-off` variants) and `xunit.v3.core.aot`. Whether the `xunit.v3` metapackage name is unchanged in 4.0 is **unverified**: check NuGet.

`Directory.Packages.props` at the repo root (central package management). Every version is pinned in one place:

Not run — check before use.
```xml
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <!-- lock file so CI restores exactly what you reviewed -->
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
  </PropertyGroup>
  <ItemGroup>
    <PackageVersion Include="xunit.v3" Version="4.0.0" />
    <PackageVersion Include="xunit.runner.visualstudio" Version="4.0.0" />
    <PackageVersion Include="Shouldly" Version="4.3.0" />
    <PackageVersion Include="NSubstitute" Version="5.3.0" />
    <PackageVersion Include="NSubstitute.Analyzers.CSharp" Version="x.y.z" />              <!-- check NuGet -->
    <PackageVersion Include="Microsoft.Extensions.TimeProvider.Testing" Version="x.y.z" /> <!-- check NuGet -->
    <PackageVersion Include="Microsoft.Testing.Extensions.CodeCoverage" Version="18.10.0" />
  </ItemGroup>
</Project>
```

The xUnit 4.0.0 and runner 4.0.0 versions match the release notes. `Microsoft.Testing.Extensions.CodeCoverage` 18.10.0 is the version the xUnit coverage page showed. Check NuGet before pinning.

## Writing tests in xUnit v3

Not run — check before use.
```csharp
using Xunit;
using Shouldly;

public class PasswordGeneratorTests
{
    [Fact]
    public void Generates_requested_length()
    {
        var gen = new PasswordGenerator(new SeededRandom(42));
        gen.Generate(new PasswordOptions { Length = 24 }).Length.ShouldBe(24);
    }

    [Theory]
    [InlineData(4)]
    [InlineData(0)]
    [InlineData(-1)]
    public void Rejects_lengths_below_minimum(int length)
    {
        var gen = new PasswordGenerator(new SeededRandom(1));
        Should.Throw<ArgumentOutOfRangeException>(() => gen.Generate(new() { Length = length }));
    }

    // Strongly typed data instead of object[] rows
    public static TheoryData<string, Hotkey> HotkeyCases => new()
    {
        { "Ctrl+Shift+F9", new Hotkey(Modifiers.Control | Modifiers.Shift, Key.F9) },
        { "alt+`",         new Hotkey(Modifiers.Alt, Key.OemTilde) },
    };

    [Theory, MemberData(nameof(HotkeyCases))]
    public void Parses_hotkey_strings(string text, Hotkey expected)
        => HotkeyParser.Parse(text).ShouldBe(expected);
}
```

v3 features worth using:

Not run — check before use.
```csharp
public class EncryptedArchiveTests : IAsyncLifetime
{
    private string _dir = "";

    // v3: IAsyncLifetime returns ValueTask
    public ValueTask InitializeAsync()
    {
        _dir = Directory.CreateTempSubdirectory("archive-tests-").FullName;
        return ValueTask.CompletedTask;
    }

    public ValueTask DisposeAsync()
    {
        Directory.Delete(_dir, recursive: true);
        return ValueTask.CompletedTask;
    }

    [Fact]
    public async Task Save_then_load_round_trips()
    {
        var ct = TestContext.Current.CancellationToken;   // cancelled if the run is aborted or times out
        var path = Path.Combine(_dir, "test.enc");
        await EncryptedArchive.SaveAsync(path, TestArchives.Small(), "correct horse", ct);
        var loaded = await EncryptedArchive.LoadAsync(path, "correct horse", ct);
        loaded.Files.Count.ShouldBe(3);
    }

    [Fact]
    public void Windows_hello_path()
    {
        Assert.SkipUnless(OperatingSystem.IsWindows(), "Needs Windows");
        // ...
    }

    [Fact(Explicit = true)]   // only runs when asked for explicitly, e.g. a slow calibration test
    public void Calibrates_kdf_on_this_machine() { /* ... */ }

    [Fact(Timeout = 5_000)]   // milliseconds; async tests only
    public async Task Unlock_does_not_hang() { await Task.Yield(); /* ... */ }
}
```

### Fixtures: share expensive setup safely

| Scope | xUnit v3 mechanism | Use for |
|---|---|---|
| Per test | Constructor + `IAsyncLifetime` / `IDisposable` | Temp folders, fresh view models |
| Per class | `IClassFixture<T>` | A test server, a seeded read-only database |
| Per collection | `[Collection("name")]` + `ICollectionFixture<T>` | Things that must not run in parallel (a registry key, a fixed port) |
| Per assembly | `[assembly: AssemblyFixture(typeof(T))]` | One Testcontainers database for the whole run |

Not run — check before use.
```csharp
public sealed class FakeLicenceServerFixture : IAsyncLifetime
{
    public FakeLicenceServer Server { get; private set; } = null!;
    public async ValueTask InitializeAsync() => Server = await FakeLicenceServer.StartAsync();
    public ValueTask DisposeAsync() => Server.DisposeAsync();
}

public class LicenceClientTests(FakeLicenceServerFixture fx) : IClassFixture<FakeLicenceServerFixture>
{
    [Fact]
    public async Task Valid_key_activates()
    {
        fx.Server.Reset();                                    // never share mutable state between tests
        var client = new LicenceClient(new HttpClient { BaseAddress = fx.Server.Url });
        (await client.ValidateAsync("TEST-KEY-1", TestContext.Current.CancellationToken))
            .Status.ShouldBe(LicenceStatus.Valid);
    }
}
```

### Parallelisation in 4.0

xUnit v3 4.0 parallelises **test cases**, not just collections. Tests that touch the same file, port or registry key will now collide more often. Options:
- Put them in one `[Collection]` and mark it non-parallel (`[CollectionDefinition(DisableParallelization = true)]`).
- Use the new `[assembly: Parallelization(...)]` attribute (properties `Mode`, `MaxThreads`, `Algorithm`). The old `[assembly: CollectionBehavior(...)]` parallel properties are obsolete in 4.0.
- Opt-outs are one-way: once a layer opts out, lower layers can't opt back in.

The exact `Parallelization` enum values are **unverified**; check the xUnit docs before copying.

### Output and diagnostics

Not run — check before use.
```csharp
[Fact]
public void Logs_detected_game()
{
    TestContext.Current.TestOutputHelper?.WriteLine("Snapshot: 3 processes");  // appears in the test result
    // or inject ITestOutputHelper in the constructor as in v2
}
```

## MSTest 4 and TUnit, side by side

MSTest 4 with `MSTest.Sdk` (the SDK version goes in the `Sdk` attribute or `global.json` `msbuild-sdks`):

Not run — check before use.
```xml
<Project Sdk="MSTest.Sdk/4.4.0">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
  </PropertyGroup>
  <ItemGroup>
    <ProjectReference Include="..\..\src\MyApp.Core\MyApp.Core.csproj" />
  </ItemGroup>
</Project>
```

Not run — check before use.
```csharp
[TestClass]
public sealed class HotkeyParserTests
{
    [TestMethod]
    [DataRow("Ctrl+F9")]
    [DataRow("ctrl+f9")]
    public void Parses_case_insensitively(string text)
        => Assert.AreEqual(Key.F9, HotkeyParser.Parse(text).Key);

    [TestMethod]
    public void Rejects_empty()
        => Assert.ThrowsExactly<FormatException>(() => HotkeyParser.Parse(""));
}
```

TUnit (async-first, attributes in the `TUnit.Core` namespace; assertion API shape **unverified** for 1.x):

Not run — check before use.
```csharp
using TUnit.Core;
using TUnit.Assertions;
using TUnit.Assertions.Extensions;

public class HotkeyParserTests
{
    [Test]
    [Arguments("Ctrl+F9")]
    [Arguments("ctrl+f9")]
    public async Task Parses_case_insensitively(string text)
        => await Assert.That(HotkeyParser.Parse(text).Key).IsEqualTo(Key.F9);
}
```

## Assertion libraries: the FluentAssertions licence change

- **FluentAssertions 8.0** (January 2025) moved from Apache 2.0 to a proprietary licence in partnership with **Xceed**. Version 8 and later is free for open-source and non-commercial use. **Commercial use needs a paid Xceed licence**. One report puts it at about $130 per developer per year (**unverified** pricing).
- **FluentAssertions 7.x** stays Apache 2.0 and was said to get critical fixes.
- You sell apps, so **FluentAssertions 8+ in a commercial product's test suite needs a licence**. Test code counts as use.
- NuGet shows FluentAssertions 8.11.0 with a note about not depending on "the commercial version". What that means for licensing wasn't confirmed (**unverified**), so don't treat it as a free path.

Alternatives:

| Library | Licence | Version seen | Style |
|---|---|---|---|
| **AwesomeAssertions** | Apache 2.0 (maintainers say it will never change, "not even to MIT") | 9.4.0 on nuget.org (9.5.0 seen on a mirror) | Community fork of FluentAssertions. Near drop-in `x.Should().Be(y)`. **Keeps the `FluentAssertions` namespaces** for now; the FAQ says that may change later |
| **Shouldly** | Open source (BSD-style, **unverified** exact licence) | 4.3.0 | `x.ShouldBe(y)`. Failure messages include the source expression |
| Built-in `Assert` (xUnit/NUnit/MSTest) | Same as the framework | — | No extra dependency. Fine for most tests |
| TUnit.Assertions | Same as TUnit | 1.x | Async fluent style, only with TUnit |

Migrating from FluentAssertions to AwesomeAssertions is a package swap: remove `FluentAssertions`, add `AwesomeAssertions`. Because the fork keeps the `FluentAssertions` namespace, `using` lines usually stay the same. Check the release notes of your AwesomeAssertions version in case the namespace has changed since 2026-11.

Not run — check before use.
```csharp
// Shouldly
order.Total.ShouldBe(19.99m);
profiles.ShouldContain(p => p.Exe == "discord.exe");
await Should.ThrowAsync<NotSignedInException>(() => api.ReadAsync("id"));
entry.ShouldSatisfyAllConditions(
    () => entry.Title.ShouldBe("GitHub"),
    () => entry.Url.ShouldStartWith("https://"));

// AwesomeAssertions (FluentAssertions-style, namespace still FluentAssertions)
using FluentAssertions;
order.Total.Should().Be(19.99m);
profiles.Should().ContainSingle(p => p.IsDefault);
settings.Should().BeEquivalentTo(expected, o => o.Excluding(s => s.LastSaved));
```

**Guard against accidental upgrades:** because versions sit in `Directory.Packages.props`, a bot PR that bumps FluentAssertions to 8.x shows up as a single-line diff. Review dependency PRs for licence changes, not just for whether CI passes (see [[Code Review for a Solo Developer]]). A Dependabot ignore rule makes it explicit:

Not run — check before use.
```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: nuget
    directory: /
    schedule: { interval: weekly }
    ignore:
      - dependency-name: FluentAssertions
        versions: [">= 8.0.0"]
```

## Running tests

MTP mode (`global.json` set as above):

Not run — check before use.
```powershell
dotnet test                                         # whole solution, MTP mode
dotnet test --project tests/MyApp.Core.Tests        # one project
dotnet run --project tests/MyApp.Core.Tests         # the test exe directly
dotnet run --project tests/MyApp.Core.Tests -- --filter-trait "Category=Fast"   # xUnit MTP filter (flag unverified)
dotnet test --coverage --coverage-output-format cobertura
```

VSTest mode (older repos):

Not run — check before use.
```powershell
dotnet test --filter "Category!=Slow"         # VSTest filter syntax
dotnet test --collect:"XPlat Code Coverage"   # coverlet.collector
```

Keep slow or hardware-bound tests out of the default run with traits:

Not run — check before use.
```csharp
[Fact, Trait("Category", "Hardware")]
public void Reads_real_gpu_temperature() { /* ... */ }
```

### CI step

Not run — check before use.
```yaml
- uses: actions/setup-dotnet@v6          # major version unverified
  with:
    global-json-file: global.json
- run: dotnet test -c Release --coverage --coverage-output-format cobertura
```

The full workflow is in [[Solo Developer Testing Strategy]] and [[Desktop Testing Crash Reporting and CI]].

## Migrating

**xUnit v2 → v3:** change `xunit` to `xunit.v3`, make the project `OutputType=Exe`, change `IAsyncLifetime` to return `ValueTask`, replace `Skip = "..."` strings that depend on runtime with `Assert.Skip*`, and switch `Verify.Xunit` to `Verify.XunitV3`, `Testcontainers.Xunit` to `Testcontainers.XunitV3`.

**xUnit v3 3.x → 4.0:** check custom orderers (ordering is now collection → class → method → case), replace `[assembly: CollectionBehavior]` parallel settings with `[assembly: Parallelization]`, and watch for new parallel collisions. `Xunit.Runners` is replaced by `Xunit.SimpleRunner`. Old console switches (`-parallel`, `-xml`) still work but warn.

**FluentAssertions 8 → AwesomeAssertions:** swap the package; run the tests.

## Build-checked facts (2026-11-28)

These settle several items this note marked unverified. They come from the build-checked [[Template - .NET Solution Conventions]] and from the worked example below (.NET SDK 10.0.404):

| Question | Answer |
|---|---|
| Is `xunit.v3` still the metapackage in 4.x? | **Yes.** `xunit.v3` **4.0.3** (2026-11-09) restores and runs |
| Is `dotnet new xunit3` built into the SDK? | **No.** `dotnet new install xunit.v3.templates` first, or use `dotnet new xunit` (that's the **v2** template: `xunit` 2.9.3) and replace the csproj |
| Do I need `xunit.runner.visualstudio` / `Microsoft.NET.Test.Sdk` under MTP? | **No** for `dotnet test`; keep them only for VSTest-based tools (pins seen: runner 4.0.1, Test.Sdk 18.12.0) |
| Do I need `UseMicrosoftTestingPlatformRunner`? | Not with xunit.v3 4.0.3 + the `global.json` `test.runner` entry; harmless to set |
| Do the MTP trait filters work through `dotnet test`? | **Yes:** `dotnet test --filter-not-trait "Category=Hardware"` ran 10 of 11 tests (ran 2026-11-28) |
| Why does my test project fail with `EnableGenerateDocumentationFile`? | IDE0005 is enforced in build and `GenerateDocumentationFile` is off. Keep `GenerateDocumentationFile=true` and suppress `CS1591` |
| Why is `xUnit1051` an error? | The xunit.v3 analyzer wants `TestContext.Current.CancellationToken` passed to async calls; under warnings-as-errors it fails the build |
| Assertion library licence surprises beyond FluentAssertions? | Yes: **Verify 33.x** fails the build with `SponsorCheck error SC021` until a sponsorship property is set ([[Snapshot Testing with Verify]]) |

The minimal test csproj that ran (with root `Directory.Build.props` conventions inlined):

Ran with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <OutputType>Exe</OutputType>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
    <NoWarn>$(NoWarn);CS1591</NoWarn>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="xunit.v3" Version="4.0.3" />
    <Using Include="Xunit" />
  </ItemGroup>
</Project>
```

With `global.json` containing `"test": { "runner": "Microsoft.Testing.Platform" }`. In a real solution move `OutputType`, `GenerateDocumentationFile` and the package into `tests/Directory.Build.props` and versions into `Directory.Packages.props`, as the conventions template does.

## Package versions checked 2026-12-01

Newest stable versions on NuGet on 2026-12-01, for updating the `Directory.Packages.props` example above (which shows the 4.0.0 launch versions and older pins):

| Package | Newest stable | Notes |
|---|---|---|
| `xunit.v3` | 4.0.3 | Ran on 2026-12-01 (worked example below) |
| `xunit.runner.visualstudio` | 4.0.1 | Only for IDE test explorers |
| `Shouldly` | 4.3.0 | Ran on 2026-12-01 |
| `Microsoft.Extensions.TimeProvider.Testing` | 11.0.1 | Ran on 2026-12-01 on `net10.0` |
| `Microsoft.Testing.Extensions.CodeCoverage` | 18.12.0 | Newer than the 18.10.0 the xUnit docs showed |
| `NSubstitute` / `NSubstitute.Analyzers.CSharp` | 6.2.0 / 1.0.17 | |
| `AwesomeAssertions` | 9.6.0 | |
| `Verify.XunitV3` | 33.8.0 | SC021 sponsorship check applies to 33.x ([[Snapshot Testing with Verify]]) |
| `BenchmarkDotNet` | 0.15.8 (0.16.0 previews exist) | |

**.NET 11:** the official release index listed **.NET 11.0.0 (STS)** as released and **.NET 10.0.15 (LTS)** as the newest 10.x patch on 2026-12-01. This section keeps `net10.0` as the default target because LTS gets three years of support; move to `net11.0` only if you need a .NET 11 feature and can upgrade again within its shorter support window. The examples here ran on SDK 10.0.404.

### Gotcha found on 2026-12-01: `Fact` not found with `ImplicitUsings`

A hand-written xUnit v3 test project with `<ImplicitUsings>enable</ImplicitUsings>` failed to build with `CS0246: The type or namespace name 'FactAttribute' could not be found`. `ImplicitUsings` only adds the SDK's default namespaces; the `xunit3` template adds `<Using Include="Xunit" />` itself. Add it to hand-made projects (or put `using Xunit;` in each file):

Ran on 2026-12-01: adding this item fixed the build.
```xml
<ItemGroup>
  <Using Include="Xunit" />
</ItemGroup>
```

## Test design rules that make .NET tests trustworthy

| Rule | Why | How |
|---|---|---|
| Test behaviour through the public surface | Tests survive refactors | No `InternalsVisibleTo` for logic you could reach publicly |
| One reason to fail per test | Failure message tells you what broke | Several asserts are fine if they describe one outcome |
| Boundaries get theories | Off-by-one bugs hide at limits | `[Theory]` with limit − 1, limit, limit + 1 |
| Time comes from `TimeProvider` | No midnight, DST or slow-CI flakes | `FakeTimeProvider.Advance` |
| Every async test takes the test's cancellation token | Hung tests stop at the timeout; `xUnit1051` | `TestContext.Current.CancellationToken` |
| Arrange/Act/Assert separated by blank lines | Readable diffs and reviews | House style, enforced in review |
| No logic in tests (no `if`, few loops) | A test with branches needs its own tests | Use theories instead |

## Worked example

**Target: per-app microphone boost rules in an example audio-switcher tray tool.** Given the foreground process path and whether it's fullscreen, which boost level applies? Rules: match the executable name case-insensitively, ignore the folder and stray spaces, clamp to the device's 0–63 range, fall back to the default level for unknown apps, and honour "only when fullscreen" profiles (for example, only while presenting). A pure function, so it's the cheapest, fastest place to test the behaviour users notice most.

**Step 1 — keep the rule pure.** No `Process`, no Core Audio, no timers: `LevelFor(exe, isFullscreen, profiles)`. The OS-facing parts are tested through seams ([[Test Doubles Mocking and OS Seams]]) and the debounce in the view model ([[Testing MVVM View Models]]).

**Step 2 — one `TheoryData` table covering every rule and edge**, plus a hardware test that must never run by default.

Ran with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built and tests passed: 10 of 10 with `--filter-not-trait "Category=Hardware"`; xunit.v3 4.0.3); only names changed since — re-run before use.
```csharp
namespace ExampleAudioSwitcher.Core;

public sealed record AppProfile(string Exe, int Level, bool Fullscreen = false);

public static class ProfileRules
{
    public const int DefaultLevel = 0;

    // Which mic boost level applies for the foreground process?
    public static int LevelFor(string? exe, bool isFullscreen, IReadOnlyList<AppProfile> profiles)
    {
        if (string.IsNullOrWhiteSpace(exe)) return DefaultLevel;
        var name = Path.GetFileName(exe.Trim());
        var match = profiles.FirstOrDefault(p => string.Equals(p.Exe, name, StringComparison.OrdinalIgnoreCase));
        if (match is null) return DefaultLevel;
        if (match.Fullscreen && !isFullscreen) return DefaultLevel;   // "only when fullscreen" profiles
        return Math.Clamp(match.Level, 0, 63);
    }
}

public class ProfileRulesTests
{
    private static readonly AppProfile[] Profiles =
    [
        new("discord.exe", 50),
        new("zoom.exe", 80),                      // out of range on purpose: clamps to 63
        new("powerpnt.exe", 40, Fullscreen: true),
    ];

    public static TheoryData<string?, bool, int> Cases => new()
    {
        { "discord.exe", false, 50 },
        { "DISCORD.EXE", false, 50 },
        { @"C:\Users\sam\AppData\Local\Discord\app-1.0.9200\discord.exe", false, 50 },
        { " discord.exe ", false, 50 },
        { "zoom.exe", true, 63 },
        { "powerpnt.exe", false, ProfileRules.DefaultLevel },
        { "powerpnt.exe", true, 40 },
        { "notepad.exe", true, ProfileRules.DefaultLevel },
        { "", false, ProfileRules.DefaultLevel },
        { null, false, ProfileRules.DefaultLevel },
    };

    [Theory, MemberData(nameof(Cases))]
    public void Picks_the_right_level(string? exe, bool fullscreen, int expected) =>
        Assert.Equal(expected, ProfileRules.LevelFor(exe, fullscreen, Profiles));

    [Fact, Trait("Category", "Hardware")]
    public void Reads_real_audio_device() => Assert.Fail("should be filtered out in the default run");
}
```

**Step 3 — run it the way CI will.**

```powershell
dotnet test --filter-not-trait "Category=Hardware"
#   total: 10  failed: 0  succeeded: 10  skipped: 0
```

The deliberately failing `Reads_real_audio_device` proves the filter works: if someone breaks the trait filter in CI, the run goes red instead of silently running hardware tests on a runner with no audio device.

**Step 4 — what the table taught.** Writing the full-path row forced the `Path.GetFileName` call (the foreground-window API gives full paths); the `" discord.exe "` row forced `Trim()`; the `zoom.exe` row documents that out-of-range saved levels are clamped rather than rejected. Each row is one behaviour in plain sight — a better spec than a paragraph in a design doc.

**Step 5 — when a user reports a bug** ("PowerPoint in editing mode still gets the presenting boost"), add the row first, watch it fail, then fix — the regression-test rule from [[Solo Developer Testing Strategy]].

### Second worked example: a Discord bot's command rate limiter in C# (ran 2026-12-01)

**Target:** a per-user token bucket for a .NET Discord bot (NetCord, Discord.Net or DSharpPlus; the limiter doesn't care): 3 uses in a burst, one more every 10 seconds, with a "try again in N seconds" answer. Time-based logic like this is where real-clock tests flake, so the limiter takes a `TimeProvider`.

Ran on 2026-12-01 with .NET SDK 10.0.404, `xunit.v3` 4.0.3, Shouldly 4.3.0 and `Microsoft.Extensions.TimeProvider.Testing` 11.0.1 under MTP (`global.json` test runner): `dotnet test` reported **total 7, failed 0, succeeded 7**. Removing the `Math.Min(capacity, ...)` cap made one test fail (`succeeded: 6, failed: 1`); the cap was restored.

```json
// global.json
{
  "sdk": { "version": "10.0.404", "rollForward": "latestFeature" },
  "test": { "runner": "Microsoft.Testing.Platform" }
}
```

```xml
<!-- Directory.Packages.props -->
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
  </PropertyGroup>
  <ItemGroup>
    <PackageVersion Include="xunit.v3" Version="4.0.3" />
    <PackageVersion Include="Shouldly" Version="4.3.0" />
    <PackageVersion Include="Microsoft.Extensions.TimeProvider.Testing" Version="11.0.1" />
  </ItemGroup>
</Project>
```

```csharp
// src/Bot.Core/CommandRateLimiter.cs  (Bot.Core.csproj: net10.0, Nullable and ImplicitUsings enabled)
namespace Bot.Core;

/// <summary>Per-user token bucket: <paramref name="capacity"/> uses, refilled one every <paramref name="refillEvery"/>.</summary>
public sealed class CommandRateLimiter(int capacity, TimeSpan refillEvery, TimeProvider time)
{
    private readonly Dictionary<ulong, (double Tokens, long Stamp)> _buckets = new();
    private readonly Lock _gate = new();

    public RateDecision TryUse(ulong userId)
    {
        lock (_gate)
        {
            long now = time.GetTimestamp();
            var (tokens, stamp) = _buckets.TryGetValue(userId, out var b) ? b : (capacity, now);
            double refilled = time.GetElapsedTime(stamp, now) / refillEvery;
            tokens = Math.Min(capacity, tokens + refilled);

            if (tokens >= 1)
            {
                _buckets[userId] = (tokens - 1, now);
                return RateDecision.Allowed;
            }
            _buckets[userId] = (tokens, now);
            var wait = refillEvery * (1 - tokens);
            return RateDecision.Limited(wait);
        }
    }
}

public readonly record struct RateDecision(bool IsAllowed, TimeSpan RetryAfter)
{
    public static RateDecision Allowed => new(true, TimeSpan.Zero);
    public static RateDecision Limited(TimeSpan retryAfter) => new(false, retryAfter);
}
```

```xml
<!-- tests/Bot.Core.Tests/Bot.Core.Tests.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <OutputType>Exe</OutputType>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <IsPackable>false</IsPackable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="xunit.v3" />
    <PackageReference Include="Shouldly" />
    <PackageReference Include="Microsoft.Extensions.TimeProvider.Testing" />
  </ItemGroup>
  <ItemGroup>
    <Using Include="Xunit" />   <!-- the xunit3 template adds this; ImplicitUsings alone does not -->
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\..\src\Bot.Core\Bot.Core.csproj" />
  </ItemGroup>
</Project>
```

```csharp
// tests/Bot.Core.Tests/CommandRateLimiterTests.cs
using Bot.Core;
using Microsoft.Extensions.Time.Testing;
using Shouldly;

public class CommandRateLimiterTests
{
    private readonly FakeTimeProvider _time = new(new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero));
    private CommandRateLimiter Limiter() => new(capacity: 3, refillEvery: TimeSpan.FromSeconds(10), _time);

    [Fact]
    public void Allows_a_burst_up_to_capacity_then_limits()
    {
        var limiter = Limiter();
        for (int i = 0; i < 3; i++) limiter.TryUse(1).IsAllowed.ShouldBeTrue();

        var fourth = limiter.TryUse(1);

        fourth.IsAllowed.ShouldBeFalse();
        fourth.RetryAfter.ShouldBe(TimeSpan.FromSeconds(10));
    }

    [Fact]
    public void Refills_one_use_per_interval()
    {
        var limiter = Limiter();
        for (int i = 0; i < 3; i++) limiter.TryUse(1);

        _time.Advance(TimeSpan.FromSeconds(9.9));
        limiter.TryUse(1).IsAllowed.ShouldBeFalse();

        _time.Advance(TimeSpan.FromSeconds(0.2));
        limiter.TryUse(1).IsAllowed.ShouldBeTrue();
    }

    [Fact]
    public void Never_stores_more_than_capacity_after_a_long_idle()
    {
        var limiter = Limiter();
        limiter.TryUse(1);
        _time.Advance(TimeSpan.FromDays(1));

        int allowed = Enumerable.Range(0, 10).Count(_ => limiter.TryUse(1).IsAllowed);

        allowed.ShouldBe(3);
    }

    [Fact]
    public void Users_have_independent_buckets()
    {
        var limiter = Limiter();
        for (int i = 0; i < 3; i++) limiter.TryUse(1);

        limiter.TryUse(2).IsAllowed.ShouldBeTrue();
    }

    [Theory]
    [InlineData(0.0, 10.0)]
    [InlineData(2.5, 7.5)]
    [InlineData(9.0, 1.0)]
    public void Retry_after_counts_down_as_time_passes(double waitedSeconds, double expectedRetrySeconds)
    {
        var limiter = Limiter();
        for (int i = 0; i < 3; i++) limiter.TryUse(1);
        limiter.TryUse(1);                                   // limited at t=0

        _time.Advance(TimeSpan.FromSeconds(waitedSeconds));
        var decision = limiter.TryUse(1);

        decision.IsAllowed.ShouldBeFalse();
        decision.RetryAfter.TotalSeconds.ShouldBe(expectedRetrySeconds, tolerance: 0.001);
    }
}
```

The bot's command handler turns a limited decision into an ephemeral reply with a Discord relative timestamp; that mapping is a one-line function with its own test. Memory growth (one bucket per user forever) is a real issue for a large bot: evict buckets idle longer than `capacity × refillEvery`, and add a test for it. For distributed bots across shards or processes, the limiter belongs in Redis or the database instead ([[Discord Bot Architecture and Scaling]]).

## Pitfalls

- **Mixing VSTest and MTP projects** after setting `global.json`. It errors. Fix: move all test projects together, or keep VSTest until you can.
- **Using `coverlet.collector` under MTP.** It produces nothing. Fix: `Microsoft.Testing.Extensions.CodeCoverage` or `coverlet.MTP`.
- **Accidentally licensed dependencies.** FluentAssertions 8 via a bot PR. Fix: Dependabot ignore rule and licence review.
- **Shared static state** now breaking under 4.0's test-case parallelism. Fix: per-test instances, or a non-parallel collection.
- **`async void` tests.** They pass even when they fail. Fix: `async Task`, and let xUnit analyzers warn.
- **Hard-coded temp paths.** Collide in parallel. Fix: `Directory.CreateTempSubdirectory("prefix-")`.

- **Hand-made xUnit v3 projects without `<Using Include="Xunit" />`.** `CS0246` on `Fact`. Fix: add the using item (template projects already have it).
- **Old pins copied from docs.** The props example shows launch versions; check the "Package versions checked 2026-12-01" table and NuGet before pinning.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Mixing xUnit v2 packages (`xunit`, `Microsoft.NET.Test.Sdk`) into a v3 MTP project | `xunit.v3` only; no `Microsoft.NET.Test.Sdk` in MTP mode |
| `Thread.Sleep` / `Task.Delay` to wait for time-based logic | `FakeTimeProvider.Advance` |
| Adding FluentAssertions 8+ by habit | Shouldly or AwesomeAssertions |
| `async void` test methods | `async Task` (or `ValueTask`) |
| Asserting with `Assert.True(a == b)` | `ShouldBe` / `Assert.Equal` so failures show both values |
| Reporting "tests pass" from a build that didn't run tests (`dotnet build` only) | Quote the `dotnet test` summary (`total`, `failed`, `succeeded`) |

## Checklist

- [ ] `global.json` pins the SDK and sets the MTP runner
- [ ] All test projects are MTP (or all are VSTest)
- [ ] No FluentAssertions 8+ in any commercial repo
- [ ] `Directory.Packages.props` + lock files committed
- [ ] Slow and hardware tests carry a trait and are excluded by default
- [ ] Coverage package matches the runner mode

- [ ] Versions in `Directory.Packages.props` checked against NuGet (table above as a starting point)
- [ ] Time-based logic uses `TimeProvider` with boundary theories

### What great looks like

- `dotnet test` from the repo root runs every test project under MTP and prints `failed: 0`.
- Unit tests run in seconds, need no network, disk outside temp folders, or real time.
- Every boundary in money, time and limits has a theory with limit − 1 / limit / limit + 1.
- Package versions are pinned centrally, licence-checked, and updated by reviewed PRs.

## Quick reference

| Task | xUnit v3 | MSTest 4 | NUnit | TUnit |
|---|---|---|---|---|
| Test | `[Fact]` | `[TestMethod]` | `[Test]` | `[Test]` |
| Data | `[Theory]` + `[InlineData]` / `TheoryData<>` | `[DataRow]` | `[TestCase]` | `[Arguments]` |
| Setup per test | ctor / `IAsyncLifetime` | `[TestInitialize]` | `[SetUp]` | `[Before(Test)]` |
| Shared fixture | `IClassFixture<T>` | `[ClassInitialize]` | `[OneTimeSetUp]` | `[ClassDataSource<T>]` (**unverified**) |
| Skip at runtime | `Assert.Skip(...)` | `Assert.Inconclusive` | `Assert.Ignore` | `Skip.Test(...)` (**unverified**) |
| Cancellation | `TestContext.Current.CancellationToken` | `TestContext.CancellationToken` | `TestContext.CurrentContext.CancellationToken` | injected `CancellationToken` |
| Exclude by trait (MTP) | `dotnet test --filter-not-trait "Category=X"` (ran 2026-11-28) | `--filter` (MSTest MTP syntax, **unverified**) | — | `--treenode-filter` (**unverified**) |

## FAQ

**Which framework should a new .NET 10 project use?** xUnit v3 (`xunit.v3` 4.0.3) on MTP, unless you prefer all-Microsoft MSTest 4. Both are fine; pick one per solution.

**Why does `dotnet new xunit3` say the template isn't found?** It isn't built into SDK 10.0.404. Run `dotnet new install xunit.v3.templates`, or use `dotnet new xunit` and replace the v2 csproj ([[Template - .NET Solution Conventions]]).

**Why does my test build fail with `EnableGenerateDocumentationFile`?** IDE0005 is enforced at build and XML docs are off in the test project. Set `GenerateDocumentationFile=true` and keep `CS1591` suppressed.

**What does `xUnit1051` want?** Pass `TestContext.Current.CancellationToken` to async methods that accept a token; a `Ct` helper property keeps it short.

**How do I keep hardware or slow tests out of CI?** Tag them with `[Trait("Category", "Hardware")]` and run `dotnet test --filter-not-trait "Category=Hardware"`; a deliberately failing tagged test proves the filter works.

**Can I keep FluentAssertions?** Only 7.x (Apache 2.0) for free commercial use; 8+ needs an Xceed licence. AwesomeAssertions or Shouldly are the drop-in alternatives.

**My tests started colliding after upgrading to xUnit v3 4.0 — why?** 4.0 parallelises test cases, not just classes. Make temp paths, pipe names and ports unique per test, or put shared-resource tests in a non-parallel collection.

**Do I still need `Microsoft.NET.Test.Sdk`?** Not in MTP mode. Add it only for a VSTest-only tool.

**How do I run one test quickly?** `dotnet run --project tests/X.Tests -- --filter-method "*Picks_the_right_level*"` uses the test executable directly (xUnit MTP option name **unverified**; `--help` lists them).

**Why does my hand-written xUnit v3 project say `Fact` can't be found?** `ImplicitUsings` doesn't include `Xunit`; add `<Using Include="Xunit" />` (found and fixed in the 2026-12-01 run).

**Which `Microsoft.Extensions.TimeProvider.Testing` version goes with .NET 10?** 11.0.1 was the newest on 2026-12-01 and ran on `net10.0`.

## Unverified / changes fast

- Whether `xunit.v3` remains the metapackage name in 4.0 and whether `xunit.runner.visualstudio` is still needed under MTP (answered 2026-11-28: yes, `xunit.v3` 4.0.3; runner not needed for `dotnet test` in MTP mode).
- MTP filter flag names for xUnit (`--filter-trait`, `--filter-not-trait`) (`--filter-not-trait` confirmed through `dotnet test` on 2026-11-28).
- NUnit 5.0 breaking-change details; TUnit attribute and assertion API shapes in 1.x.
- FluentAssertions pricing and the meaning of the 8.11.0 "commercial version" note.
- `MSTest.Sdk` newest version (4.4.0 seen, adapter at 4.5.x).

- Newest stable NuGet versions in the 2026-12-01 table; 0.16.0 BenchmarkDotNet previews.

## Real-world references

- [[Template - .NET Solution Conventions]] — build-checked `global.json`, `tests/Directory.Build.props` and package pins (xunit.v3 4.0.3) this note's setup follows.
- [[Template - .NET CLI Tool]], [[Template - WPF Tray Utility]] and [[Template - ASP.NET Core API]] — real test projects per app type, with their error tables (`xUnit1051`, `EnableGenerateDocumentationFile`).
- [[Errors and Fixes - .NET Build and Runtime]] — build and test-run errors.
- [[Coding Conventions - CSharp, TypeScript and Luau]] — test naming (`Method_State_Result`).
- [[Reference Repos - Windows Desktop Apps]] — desktop apps with large xUnit suites to read.
- xUnit v3 docs — https://xunit.net/docs/getting-started/v3/getting-started
- Microsoft.Testing.Platform overview — https://learn.microsoft.com/dotnet/core/testing/microsoft-testing-platform-intro

## Sources

- Local run 2026-11-28 (.NET SDK 10.0.404): worked example 10/10 with `--filter-not-trait`; facts table from [[Template - .NET Solution Conventions]] (build-checked the same day).
- https://xunit.net/releases/v3/4.0.0 — 4.0.0 date, features, MTP v2 default, breaking changes (checked 2026-11)
- https://xunit.net/releases/v3/3.2.2 — previous minor (checked 2026-11)
- https://xunit.net/docs/getting-started/v3/code-coverage-with-mtp — templates, coverage flags, CodeCoverage 18.10.0 (checked 2026-11)
- https://ecorpit.com/xunit-v3-4-0-native-aot-parallelization-migration-2026/ — 4.0 migration overview
- https://docs.nunit.org/articles/nunit/release-notes/framework.html — NUnit 5.0.0
- https://learn.microsoft.com/dotnet/core/testing/unit-testing-mstest-migration-v3-v4 — MSTest v4 migration, `UseVSTest` (checked 2026-11)
- https://learn.microsoft.com/dotnet/core/testing/unit-testing-mstest-intro
- https://learn.microsoft.com/dotnet/core/testing/unit-testing-mstest-sdk — `MSTest.Sdk`
- https://feed.nuget.org/packages/MSTest.Sdk/4.4.0 — MSTest.Sdk version seen
- https://packages.nuget.org/packages/MSTest.TestAdapter — 4.5.x, MTP 2.5.x dependency
- https://learn.microsoft.com/en-us/dotnet/core/testing/migrating-vstest-microsoft-testing-platform
- https://learn.microsoft.com/dotnet/core/testing/unit-testing-with-dotnet-test — `global.json` runner, all-or-nothing (checked 2026-11)
- https://devblogs.microsoft.com/dotnet/dotnet-test-with-mtp/ — MTP 1.7+ requirement
- https://devblogs.microsoft.com/dotnet/mtp-adoption-frameworks/
- https://feed.nuget.org/packages/TUnit/1.17.29 — TUnit 1.x
- https://github.com/thomhurst/TUnit
- https://www.infoq.com/news/2025/01/fluent-assertions-v8-license
- https://socket.dev/blog/fluent-assertions-faces-backlash-after-abandoning-open-source-licensing
- https://github.com/dotnet/runtime/discussions/111495
- https://www.nuget.org/packages/FluentAssertions
- https://www.nuget.org/packages/AwesomeAssertions — 9.4.0, Apache 2.0, keeps FluentAssertions namespaces (checked 2026-11)
- https://www.nuget.org/packages/shouldly

- Rate-limiter example — built and run locally with .NET SDK 10.0.404, xunit.v3 4.0.3, Shouldly 4.3.0, Microsoft.Extensions.TimeProvider.Testing 11.0.1, 2026-12-01
- https://api.nuget.org/v3-flatcontainer — newest stable versions listed in the table (checked 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Solo Developer Testing Strategy]]
- [[Test Doubles Mocking and OS Seams]] · [[Testing MVVM View Models]] · [[Snapshot Testing with Verify]]
- [[Mutation Testing and Code Coverage]] · [[Static Analysis and Nullable Reference Types]]
- [[Modern CSharp Cheat Sheet]] · [[Package Managers and Build Tools]]

- [[Template - Discord Bot]] · [[Discord Bot Architecture and Scaling]] · [[Template - .NET CLI Tool]]
