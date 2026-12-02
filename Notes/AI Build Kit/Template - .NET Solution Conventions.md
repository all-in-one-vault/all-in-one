---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, dotnet, msbuild, conventions, analyzers]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Copy-paste repo skeleton every .NET 10 solution here starts from: folder layout, global.json, Directory.Build.props/.targets, central package management, nuget.config with source mapping, .editorconfig with the rules that matter, analyzers, nullable, the TreatWarningsAsErrors policy, .gitignore, .gitattributes and a README skeleton."
use-when: ["starting any new .NET solution (desktop, CLI, API)", "adding Directory.Build.props or central package management to an existing repo", "deciding which analyzer warnings become errors and when", "fixing NU1008/NU1010/NU1903 or 'warning as error' build breaks", "giving an AI the house rules before it writes C#"]
stack: [csharp, dotnet, msbuild, nuget, editorconfig, roslyn-analyzers]
level: intermediate
---

# Template - .NET Solution Conventions

The shared base under every other .NET template in the AI Build Kit ([[Template - WPF Tray Utility]], [[Template - WinUI 3 App]], [[Template - .NET CLI Tool]], [[Template - ASP.NET Core API]]). Those templates assume these files exist at the repo root and only add project files on top.

> [!summary] TL;DR
> - **Layout:** `src/` for shipped projects, `tests/` for test projects, build files at the root, one `.slnx`. Project name = folder name = root namespace.
> - **Pin the toolchain:** `global.json` (SDK `10.0.100`, `rollForward: latestFeature`) and **central package management** (`Directory.Packages.props`, no `Version=` in any csproj).
> - **Quality on by default:** `Nullable=enable`, `AnalysisLevel=latest-recommended`, `EnforceCodeStyleInBuild=true`, NuGet audit on, lock files on.
> - **TreatWarningsAsErrors policy:** warnings are **errors in CI and Release**, plain warnings in local Debug. Vulnerability warnings (`NU1901`–`NU1904`) stay warnings locally but fail CI.
> - **Never** put `RuntimeIdentifier`, `SelfContained`, `PublishAot` or `UseWPF` in `Directory.Build.props`; they belong in the app's own csproj.
> - Supply chain: `nuget.config` clears sources and uses **package source mapping**; commit `packages.lock.json`; CI restores with `--locked-mode`.

## Use this note when
- You are about to run `dotnet new` for a new solution and want the root files right first.
- An AI is about to write C# for you: give it this note so code matches the analyzer rules and nullable settings.
- A build breaks with `NU1008`, `NU1010`, `NU1903`, `CS8618`, `IDE0005` or similar after you turn on the rules.

Read instead:
- The desktop-specific variant of these files (app.manifest, Velopack, signing metadata) → [[Desktop Starter Template]].
- What each analyzer and nullable warning means and how to fix it → [[Static Analysis and Nullable Reference Types]].
- Git branching, commits and tags → [[Git and GitHub Workflow for a Solo Dev]].

## What's different from [[Desktop Starter Template]]
- That note sets `TreatWarningsAsErrors=true` everywhere. This one makes it **conditional on CI/Release**, so local spikes don't stall on an unused `using`, while nothing with a warning ships.
- Adds `nuget.config` with package source mapping, lock files, `Directory.Build.targets`, a nested `tests/Directory.Build.props`, `GlobalPackageReference` analyzers, `.gitattributes` and `BannedSymbols.txt`.
- It is stack-neutral: no WPF, Velopack or signing entries.

## File tree

Not run — check before use.
```text
MySolution/
├─ .github/
│  └─ workflows/ci.yml           # see the release pipeline template for release.yml
├─ docs/
│  └─ CHANGELOG.md
├─ src/
│  └─ MySolution.Core/
│     └─ MySolution.Core.csproj
├─ tests/
│  ├─ Directory.Build.props      # test-only settings, imports the root one
│  └─ MySolution.Core.Tests/
│     └─ MySolution.Core.Tests.csproj
├─ .editorconfig
├─ .gitattributes
├─ .gitignore
├─ BannedSymbols.txt
├─ Directory.Build.props
├─ Directory.Build.targets
├─ Directory.Packages.props
├─ global.json
├─ nuget.config
├─ MySolution.slnx
└─ README.md
```

Rules for the layout:
- One folder per project, named exactly like the project (`MySolution.Core/MySolution.Core.csproj`), and the root namespace matches.
- Shipped code in `src/`, tests in `tests/`, samples in `samples/`, tools/scripts in `build/` or `eng/`.
- Pure logic goes in a `*.Core` project targeting plain `net10.0` (no Windows, no UI), so tests run fast and anywhere.
- Test project = `<Project>.Tests`. One test project per shipped project, not one giant one.

## Commands to create it

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```powershell
mkdir MySolution; cd MySolution
git init -b main
dotnet new globaljson --sdk-version 10.0.100 --roll-forward latestFeature
dotnet new gitignore
dotnet new editorconfig           # then replace with the file below
dotnet new sln -n MySolution --format slnx   # slnx is already the default on 10.0.404; the flag is accepted
dotnet new classlib -n MySolution.Core -o src/MySolution.Core
dotnet new xunit3 -n MySolution.Core.Tests -o tests/MySolution.Core.Tests   # NOT built into the SDK: needs dotnet new install xunit.v3.templates
dotnet sln add src/MySolution.Core tests/MySolution.Core.Tests
dotnet add tests/MySolution.Core.Tests reference src/MySolution.Core
# now paste the files below, delete Version= attributes from the generated csprojs, then:
dotnet restore
dotnet build -c Release
dotnet test
git add -A; git commit -m "chore: solution skeleton"
```
If `dotnet new xunit3` isn't found (it isn't, on a plain 10.0.404 SDK), use `dotnet new xunit`. That gives the **xUnit v2** template (`xunit` 2.9.3, `coverlet.collector`, `Microsoft.NET.Test.Sdk`), so replace its whole csproj with the sample test csproj below and delete the template's `UnitTest1.cs` and `Class1.cs`.

## `global.json`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```json
{
  "sdk": {
    "version": "10.0.100",
    "rollForward": "latestFeature",
    "allowPrerelease": false
  },
  "test": {
    "runner": "Microsoft.Testing.Platform"
  }
}
```
- `latestFeature` accepts any 10.0.x SDK at or above 10.0.100 but never 11. With 10.0.404 and 8.0.428 installed, `dotnet --version` in the repo printed **10.0.404** (checked 2026-11-28).
- `latestPatch` stays inside one feature band: with `"version": "10.0.100"` it only accepts 10.0.1xx, so on a machine that only has 10.0.404 the SDK **fails to resolve** (checked). If you want `latestPatch`, pin the band you have, e.g. `10.0.400`.
- The `test.runner` entry opts `dotnet test` into **Microsoft.Testing.Platform (MTP) mode** on the .NET 10 SDK (key confirmed on Microsoft Learn, 2026-11-28). xUnit v3 **4.x** (`xunit.v3` 4.0.3, 2026-11-09) dropped MTP v1 and defaults to MTP v2, and running MTP under the old VSTest mode is going away on the .NET 10 SDK, so set this from day one.
- In MTP mode the command shapes change: `dotnet test --solution MySolution.slnx`, `dotnet test --project tests/X.Tests`, and xUnit filters are `--filter-trait "Category=Integration"` (not `--filter`).

## `Directory.Build.props`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project>
  <!-- Applies to EVERY project under this folder. Keep it stack-neutral. -->
  <PropertyGroup Label="Identity">
    <Company>YourCompany</Company>
    <Authors>YourCompany</Authors>
    <Product>MySolution</Product>
    <Copyright>© 2026 YourCompany</Copyright>
    <Version>0.1.0</Version>                          <!-- CI overrides with -p:Version=1.2.3 from the tag -->
    <NeutralLanguage>en-GB</NeutralLanguage>
    <RepositoryUrl>https://github.com/YOUR_GITHUB_USER/MySolution</RepositoryUrl>
  </PropertyGroup>

  <PropertyGroup Label="Language">
    <TargetFramework>net10.0</TargetFramework>         <!-- default; Windows/UI projects override -->
    <LangVersion>latest</LangVersion>                  <!-- C# 14 on the .NET 10 SDK -->
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <InvariantGlobalization Condition="'$(InvariantGlobalization)' == ''">false</InvariantGlobalization>
  </PropertyGroup>

  <PropertyGroup Label="Analysis">
    <EnableNETAnalyzers>true</EnableNETAnalyzers>
    <AnalysisLevel>latest-recommended</AnalysisLevel>
    <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
    <GenerateDocumentationFile>true</GenerateDocumentationFile> <!-- needed for IDE0005 in build -->
    <NoWarn>$(NoWarn);CS1591</NoWarn>                  <!-- don't demand XML docs on every public member -->
  </PropertyGroup>

  <!-- TreatWarningsAsErrors policy: errors in CI and Release, warnings in local Debug. -->
  <PropertyGroup Label="WarningsPolicy" Condition="'$(CI)' == 'true' or '$(Configuration)' == 'Release'">
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <MSBuildTreatWarningsAsErrors>true</MSBuildTreatWarningsAsErrors>
  </PropertyGroup>
  <PropertyGroup Label="WarningsPolicyLocal" Condition="'$(CI)' != 'true'">
    <!-- A new CVE shouldn't block a local Release build; CI still fails on it. -->
    <WarningsNotAsErrors>$(WarningsNotAsErrors);NU1901;NU1902;NU1903;NU1904</WarningsNotAsErrors>
  </PropertyGroup>

  <PropertyGroup Label="NuGet">
    <NuGetAudit>true</NuGetAudit>
    <NuGetAuditMode>all</NuGetAuditMode>               <!-- include transitive packages -->
    <NuGetAuditLevel>low</NuGetAuditLevel>
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
    <RestoreLockedMode Condition="'$(CI)' == 'true'">true</RestoreLockedMode>
  </PropertyGroup>

  <PropertyGroup Label="Build">
    <Deterministic>true</Deterministic>
    <ContinuousIntegrationBuild Condition="'$(CI)' == 'true'">true</ContinuousIntegrationBuild>
    <DebugType>portable</DebugType>
    <PublishRepositoryUrl>true</PublishRepositoryUrl>
    <EmbedUntrackedSources>true</EmbedUntrackedSources>
    <SatelliteResourceLanguages>en</SatelliteResourceLanguages> <!-- add languages you actually ship -->
  </PropertyGroup>

  <ItemGroup>
    <AdditionalFiles Include="$(MSBuildThisFileDirectory)BannedSymbols.txt" />
  </ItemGroup>
</Project>
```
Notes:
- GitHub Actions sets the environment variable `CI=true`, which MSBuild sees as `$(CI)`. Azure Pipelines sets `TF_BUILD`; add `or '$(TF_BUILD)' == 'True'` if you use it.
- A project that needs a different framework just sets `<TargetFramework>` in its own csproj; the project file wins because it's evaluated after `Directory.Build.props`.
- **Forbidden here:** `RuntimeIdentifier`, `SelfContained`, `PublishAot`, `PublishSingleFile`, `UseWPF`, `UseWinUI`, `OutputType`. Libraries and test hosts inherit them and break.

## `Directory.Build.targets`

Runs after each csproj, so it can react to what the project set.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project>
  <!-- Executables get a version stamp with the commit, e.g. 1.2.3+abc1234 -->
  <PropertyGroup Condition="'$(OutputType)' == 'Exe' or '$(OutputType)' == 'WinExe'">
    <SourceRevisionId Condition="'$(SourceRevisionId)' == '' and '$(GITHUB_SHA)' != ''">$(GITHUB_SHA.Substring(0, 7))</SourceRevisionId>
  </PropertyGroup>

  <!-- Libraries meant for AOT/trimmed apps get the analyzers that catch reflection problems -->
  <PropertyGroup Condition="'$(IsAotCompatible)' == 'true'">
    <IsTrimmable>true</IsTrimmable>
  </PropertyGroup>

  <!-- Make InternalsVisibleTo<Project>.Tests automatic for shipped projects -->
  <ItemGroup Condition="'$(IsTestProject)' != 'true'">
    <InternalsVisibleTo Include="$(AssemblyName).Tests" />
  </ItemGroup>
</Project>
```
- `$(AssemblyName).Tests` uses the **assembly** name. If a project renames its assembly (the CLI template uses `AssemblyName=mytool`), this produces `mytool.Tests`, which matches nothing; add an explicit `<InternalsVisibleTo Include="MyTool.Tests" />` in that csproj.

## `tests/Directory.Build.props`

MSBuild only picks up the **nearest** `Directory.Build.props`, so this one imports the root file first.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project>
  <Import Project="$([MSBuild]::GetPathOfFileAbove('Directory.Build.props', '$(MSBuildThisFileDirectory)../'))" />

  <PropertyGroup>
    <IsPackable>false</IsPackable>
    <IsTestProject>true</IsTestProject>
    <OutputType>Exe</OutputType>                     <!-- xUnit v3 test projects are executables -->
    <!-- Keep GenerateDocumentationFile on (inherited): IDE0005 is a warning, and with docs off the build fails
         with "EnableGenerateDocumentationFile". CS1591 is already suppressed at the root. -->
    <!-- Test naming like Method_State_Result is fine; relax a few rules -->
    <NoWarn>$(NoWarn);CA1707;CA1515;CA2007</NoWarn>
  </PropertyGroup>

  <PropertyGroup>
    <!-- MTP runner: not needed with xunit.v3 4.0.3 + the global.json "test" entry (tests ran without it,
         2026-11-28); harmless to state -->
    <UseMicrosoftTestingPlatformRunner>true</UseMicrosoftTestingPlatformRunner>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="xunit.v3" />
    <!-- Only if you also need VSTest-based tools (old IDEs, some coverage tools):
    <PackageReference Include="Microsoft.NET.Test.Sdk" />
    <PackageReference Include="xunit.runner.visualstudio" /> -->
    <Using Include="Xunit" />
  </ItemGroup>
</Project>
```
With this in place a test csproj is only a `ProjectReference` (plus a `PackageReference` for any test-only package it uses, such as `Microsoft.Extensions.TimeProvider.Testing`).

## `Directory.Packages.props` (central package management)

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <CentralPackageTransitivePinningEnabled>true</CentralPackageTransitivePinningEnabled>
  </PropertyGroup>

  <!-- Analyzers for every project, no PackageReference needed -->
  <ItemGroup Label="Global analyzers">
    <GlobalPackageReference Include="Microsoft.CodeAnalysis.BannedApiAnalyzers" Version="4.14.0" />  <!-- restored 2026-11-28; 5.6.0 is the newest major -->
    <GlobalPackageReference Include="Meziantou.Analyzer" Version="2.0.250" />                         <!-- restored 2026-11-28; 2.0.302 latest 2.x, 3.0.342 newest major -->
  </ItemGroup>

  <ItemGroup Label="Runtime">
    <PackageVersion Include="Microsoft.Extensions.Hosting" Version="10.0.15" />                    <!-- 2026-11-10 -->
    <PackageVersion Include="Serilog" Version="4.4.0" />
    <PackageVersion Include="Serilog.Extensions.Hosting" Version="10.0.0" />                         <!-- 11.0.0 is for .NET 11 -->
    <PackageVersion Include="Serilog.Sinks.File" Version="7.0.0" />
    <PackageVersion Include="Serilog.Sinks.Console" Version="6.1.1" />                              <!-- restored 2026-11-28, latest -->
  </ItemGroup>

  <ItemGroup Label="Tests">
    <PackageVersion Include="xunit.v3" Version="4.0.3" />                                           <!-- 2026-11-09 -->
    <PackageVersion Include="Microsoft.NET.Test.Sdk" Version="18.12.0" />                           <!-- 2026-11-11, VSTest tools only -->
    <PackageVersion Include="xunit.runner.visualstudio" Version="4.0.1" />                           <!-- 2026-10-09, VSTest tools only -->
    <PackageVersion Include="Microsoft.Extensions.TimeProvider.Testing" Version="10.0.0" />         <!-- restored 2026-11-28; 10.11.1 latest 10.x -->
    <PackageVersion Include="NSubstitute" Version="5.3.0" />                                        <!-- restored 2026-11-28; 6.2.0 newest major -->
    <PackageVersion Include="Verify.XunitV3" Version="31.0.0" />                                    <!-- restored 2026-11-28; 31.28.0 latest 31.x -->
  </ItemGroup>
</Project>
```
- In a csproj: `<PackageReference Include="Serilog" />` with **no** `Version`. To override one project on purpose: `<PackageReference Include="X" VersionOverride="1.2.3" />`.
- `CentralPackageTransitivePinningEnabled` makes a `PackageVersion` also pin that package when it arrives transitively. That's how you patch a vulnerable transitive dependency.
- `GlobalPackageReference` adds the analyzer to every project as a private, development-only dependency.
- **Stay on the 10.0.x line** for `Microsoft.Extensions.*`, EF Core, ASP.NET and Serilog.Extensions.Hosting while you target .NET 10. The 11.0.0 packages (released 2026-11-10 with .NET 11) are the next major and `--outdated` will suggest them; ignore that unless you move the whole solution to `net11.0`.
- Every version above restored from nuget.org on 2026-11-28 with `NuGetAuditMode=all` and no vulnerability warnings (`dotnet list package --vulnerable --include-transitive`: none). Newer versions exist (see the comments); bump on purpose, one at a time, and rebuild, since a new analyzer version can add errors under warnings-as-errors. The other templates add their own lines to this file.
- A `PackageVersion` line alone does nothing; a project still needs `<PackageReference Include="X" />` (with no version) to get the package.

## `nuget.config`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" protocolVersion="3" />
  </packageSources>
  <!-- Every package must come from a named source: blocks dependency-confusion attacks -->
  <packageSourceMapping>
    <packageSource key="nuget.org">
      <package pattern="*" />
    </packageSource>
  </packageSourceMapping>
</configuration>
```
If you later add a private feed, map your own prefix (`YourCompany.*`) to it and keep `*` on nuget.org. Supply-chain reasoning: [[Secure Auto-Update and Supply-Chain Safety]].
- With source mapping on, `dotnet tool install ... --add-source <folder>` is **refused** ("The --add-source option cannot be combined with package source mapping"). Point the command at a separate config with `--configfile` instead (example in [[Template - .NET CLI Tool]]).

## `.editorconfig` (key rules)

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```ini
root = true

[*]
charset = utf-8
end_of_line = crlf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 4

[*.{json,yml,yaml,xml,csproj,props,targets,slnx,xaml,axaml}]
indent_size = 2

[*.md]
trim_trailing_whitespace = false

[*.cs]
# ---- Style that the build enforces (EnforceCodeStyleInBuild) ----
csharp_style_namespace_declarations = file_scoped:warning
dotnet_diagnostic.IDE0161.severity = warning          # file-scoped namespace
dotnet_diagnostic.IDE0005.severity = warning          # unused using (needs GenerateDocumentationFile)
dotnet_diagnostic.IDE0011.severity = suggestion       # braces
csharp_prefer_braces = when_multiline:suggestion
dotnet_style_require_accessibility_modifiers = for_non_interface_members:warning
dotnet_diagnostic.IDE0040.severity = warning
csharp_style_var_for_built_in_types = true:suggestion
csharp_style_var_when_type_is_apparent = true:suggestion
csharp_style_prefer_primary_constructors = true:suggestion
dotnet_style_prefer_collection_expression = when_types_loosely_match:suggestion
csharp_using_directive_placement = outside_namespace:warning
dotnet_sort_system_directives_first = true

# ---- Naming: _camelCase private fields, PascalCase everything public ----
dotnet_naming_rule.private_fields_underscore.symbols = private_fields
dotnet_naming_rule.private_fields_underscore.style = underscore_camel
dotnet_naming_rule.private_fields_underscore.severity = warning
dotnet_naming_symbols.private_fields.applicable_kinds = field
dotnet_naming_symbols.private_fields.applicable_accessibilities = private
dotnet_naming_style.underscore_camel.capitalization = camel_case
dotnet_naming_style.underscore_camel.required_prefix = _

dotnet_naming_rule.async_methods_end_in_async.symbols = async_methods
dotnet_naming_rule.async_methods_end_in_async.style = ends_in_async
dotnet_naming_rule.async_methods_end_in_async.severity = suggestion
dotnet_naming_symbols.async_methods.applicable_kinds = method
dotnet_naming_symbols.async_methods.required_modifiers = async
dotnet_naming_style.ends_in_async.capitalization = pascal_case
dotnet_naming_style.ends_in_async.required_suffix = Async

# ---- Correctness rules worth an error ----
dotnet_diagnostic.CA2000.severity = warning           # dispose objects before losing scope
dotnet_diagnostic.CA2016.severity = warning           # forward the CancellationToken
dotnet_diagnostic.CA1849.severity = warning           # don't call sync methods in async code
dotnet_diagnostic.CA2012.severity = error             # use ValueTask correctly
dotnet_diagnostic.CA1416.severity = error             # platform compatibility (Windows-only API on net10.0)
dotnet_diagnostic.CA5394.severity = warning           # insecure Random for security work
dotnet_diagnostic.CS8602.severity = error             # possible null dereference
dotnet_diagnostic.CS8618.severity = error             # non-nullable member not initialised
dotnet_diagnostic.CS4014.severity = error             # un-awaited task
dotnet_diagnostic.RS0030.severity = error             # banned API used (BannedSymbols.txt)

# ---- Noise we turn down ----
dotnet_diagnostic.CA1848.severity = suggestion        # LoggerMessage delegates: nice for hot paths only
dotnet_diagnostic.CA1303.severity = none              # localise via resx, not this rule
dotnet_diagnostic.CA1515.severity = suggestion        # "make public types internal" in apps
dotnet_diagnostic.CA2007.severity = none              # ConfigureAwait: set to warning in libraries only
dotnet_diagnostic.MA0004.severity = none              # Meziantou's ConfigureAwait rule, same reason
dotnet_diagnostic.MA0048.severity = suggestion        # file name must match type name

[**/Migrations/*.cs]
generated_code = true                                 # EF Core migrations: no analyzers

[*.{g,designer}.cs]
generated_code = true
```
Library projects shipped as NuGet packages should set `dotnet_diagnostic.CA2007.severity = warning` in a nested `.editorconfig` in their folder. UI apps want the context back after `await`, so it's off at the root.

## `BannedSymbols.txt`

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```text
P:System.DateTime.Now;Use TimeProvider.GetLocalNow() so tests can control time
P:System.DateTime.UtcNow;Use TimeProvider.GetUtcNow()
M:System.Threading.Tasks.Task.Wait;Await it; Wait() deadlocks UI threads
P:System.Threading.Tasks.Task`1.Result;Await it; .Result deadlocks UI threads
M:System.Random.#ctor;Use Random.Shared for non-security, RandomNumberGenerator for secrets
M:System.Random.#ctor(System.Int32);Use Random.Shared for non-security, RandomNumberGenerator for secrets
M:System.GC.Collect;Don't force collections
T:Newtonsoft.Json.JsonConvert;Use System.Text.Json
```
Use `#pragma warning disable RS0030` with a comment on the rare line that really needs one (for example the WinUI redirection helper). The format is `M:` method, `P:` property, `T:` type, then `;message`.
- Checked 2026-11-28 with a probe file: these lines raise RS0030 (as an error) on `DateTime.Now`, `DateTime.UtcNow`, `new Random()`, `new Random(42)`, `task.Wait()`, `task.Result` and `GC.Collect()`, and allow `Random.Shared`.
- A property must be banned with `P:` (`M:System.DateTime.get_Now` silently matches nothing), and `T:System.Random` bans the whole type, **including `Random.Shared`**, so ban the constructors instead.
- An `M:` line without a parameter list only bans the parameterless overload: `task.Wait(100)` and `GC.Collect(1)` still pass. Add a line per overload you care about, e.g. `M:System.Threading.Tasks.Task.Wait(System.Int32)`.

## `.gitignore` (add to the generated one)

Not run — check before use.
```text
# build output
bin/
obj/
publish/
artifacts/
Releases/
TestResults/
*.nupkg
*.snupkg
coverage*.xml
# IDE
.vs/
.idea/
*.user
*.suo
# secrets: never commit keys, certs or local settings
*.pfx
*.p12
*.snk
*.pem
.env
.env.*
!.env.example
appsettings.*.local.json
secrets.json
```

## `.gitattributes`

Not run — check before use.
```text
* text=auto
*.cs     text eol=crlf diff=csharp
*.xaml   text eol=crlf
*.csproj text eol=crlf
*.props  text eol=crlf
*.sh     text eol=lf
Dockerfile text eol=lf
*.png  binary
*.ico  binary
*.dll  binary
```
Shell scripts and Dockerfiles must stay LF or they fail inside Linux containers.

## Sample `src/MySolution.Core/MySolution.Core.csproj` and test project

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <RootNamespace>MySolution.Core</RootNamespace>
    <IsAotCompatible>true</IsAotCompatible>
  </PropertyGroup>
</Project>
```

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <ItemGroup>
    <ProjectReference Include="..\..\src\MySolution.Core\MySolution.Core.csproj" />
  </ItemGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.Extensions.TimeProvider.Testing" />   <!-- FakeTimeProvider; version in Directory.Packages.props -->
  </ItemGroup>
</Project>
```

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
namespace MySolution.Core;

/// <summary>Example of house style: file-scoped namespace, primary constructor, TimeProvider.</summary>
public sealed class Greeter(TimeProvider clock)
{
    public string Greet(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        int hour = clock.GetLocalNow().Hour;
        string part = hour switch { < 12 => "morning", < 18 => "afternoon", _ => "evening" };
        return $"Good {part}, {name}.";
    }
}
```

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```csharp
using Microsoft.Extensions.Time.Testing;   // package Microsoft.Extensions.TimeProvider.Testing (PackageReference in the test csproj)

namespace MySolution.Core.Tests;           // nested in MySolution.Core, so no `using MySolution.Core;` (IDE0005 would fail the build)

public sealed class GreeterTests
{
    [Theory]
    [InlineData(9, "Good morning, Sam.")]
    [InlineData(15, "Good afternoon, Sam.")]
    [InlineData(21, "Good evening, Sam.")]
    public void Greet_UsesTimeOfDay(int hour, string expected)
    {
        var clock = new FakeTimeProvider(new DateTimeOffset(2026, 11, 28, hour, 0, 0, TimeSpan.Zero));
        clock.SetLocalTimeZone(TimeZoneInfo.Utc);
        Assert.Equal(expected, new Greeter(clock).Greet("Sam"));
    }
}
```

## `.github/workflows/ci.yml`

Not run — check before use.
```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  build:
    runs-on: windows-latest          # use ubuntu-latest for projects with no Windows targets
    steps:
      - uses: actions/checkout@v7    # pin to a commit SHA in real repos
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json
      - run: dotnet restore --locked-mode
      - run: dotnet build -c Release --no-restore
      - run: dotnet test --solution MySolution.slnx -c Release --no-build   # MTP mode syntax
```

## `README.md` skeleton

Not run — check before use.
```markdown
# MySolution

One sentence: what it does and who it is for.

## Install
- Windows: `winget install YourCompany.MySolution` or download the latest Setup.exe from Releases.

## Build from source
Requires the .NET 10 SDK (pinned in `global.json`).

    dotnet restore
    dotnet build -c Release
    dotnet test

## Project layout
| Folder | What lives there |
|---|---|
| `src/MySolution.Core` | Pure logic, no UI or OS calls |
| `tests/` | One test project per shipped project |

## Releasing
Push a tag `vX.Y.Z`. The release workflow builds, signs and publishes. See `docs/CHANGELOG.md`.

## Privacy
What the app stores locally and what (if anything) it sends. Link PRIVACY.md.

## Licence
Proprietary / MIT — pick one and add LICENSE.
```

## Enforcing architecture with tests (added 2026-12-01)

Not part of the 2026-11-28 build check. Layer rules in prose drift; a test that fails when `Core` references `Infrastructure` does not.

Ran on 2026-12-01 (.NET SDK 10.0.404, xUnit 2.9.3 from the default `dotnet new xunit` template, outside the full conventions setup): both tests passed, and making a `MainViewModel` unsealed made `ViewModels_AreSealedOrAbstract` fail as intended. Uses reflection only (no extra package), so it works with any test framework.

```csharp
using System.Reflection;
using Xunit;

namespace MySolution.Architecture.Tests;

public sealed class LayeringTests
{
    private static readonly Assembly Core = typeof(MySolution.Core.AssemblyMarker).Assembly;

    [Fact]
    public void Core_DoesNotReference_UiOrInfrastructure()
    {
        string[] forbidden = ["MySolution.App", "MySolution.Infrastructure", "PresentationFramework", "Microsoft.WinUI"];

        var offenders = Core.GetReferencedAssemblies()
            .Select(a => a.Name ?? "")
            .Where(name => forbidden.Any(f => name.StartsWith(f, StringComparison.Ordinal)))
            .ToArray();

        Assert.Empty(offenders);
    }

    [Fact]
    public void ViewModels_AreSealedOrAbstract()
    {
        var unsealed = Core.GetTypes()
            .Where(t => t.Name.EndsWith("ViewModel", StringComparison.Ordinal) && t is { IsClass: true, IsSealed: false, IsAbstract: false })
            .Select(t => t.FullName)
            .ToArray();

        Assert.Empty(unsealed);
    }
}
```

Add `public sealed class AssemblyMarker;` to `MySolution.Core` (it must be public, or the test project needs `InternalsVisibleTo`). `GetReferencedAssemblies` lists only assemblies the compiler kept references to, so unused `ProjectReference`s may not appear; that is fine for this check.

## Code coverage in CI

Not run — check before use. With Microsoft.Testing.Platform-based test projects, coverage comes from the `Microsoft.Testing.Extensions.CodeCoverage` package; with VSTest, `--collect "XPlat Code Coverage"` (coverlet). Pick the one matching your test runner ([[Unit Testing in .NET]]).

```yaml
      - run: dotnet test -c Release --no-build -- --coverage --coverage-output-format cobertura
      - uses: actions/upload-artifact@v7
        with:
          name: coverage
          path: "**/TestResults/**/*.cobertura.xml"
```

Use coverage to find untested risky code, not as a target number ([[Mutation Testing and Code Coverage]]). Flags after `--` are passed to the test platform; their exact names are **unverified** for the version you use.

## Turning these conventions into a `dotnet new` template

Not run — check before use. Package the root files once and every new repo starts compliant.

```text
templates/mysolution-conventions/
├── .template.config/template.json
├── global.json
├── Directory.Build.props
├── Directory.Build.targets
├── Directory.Packages.props
├── nuget.config
├── .editorconfig
├── BannedSymbols.txt
├── .gitattributes
└── .github/workflows/ci.yml
```

```json
{
  "$schema": "http://json.schemastore.org/template",
  "author": "YourCompany",
  "classifications": ["Solution", "Conventions"],
  "identity": "YourCompany.SolutionConventions",
  "name": "Solution conventions (CPM, analyzers, lock files)",
  "shortName": "sln-conventions",
  "sourceName": "MySolution",
  "tags": { "language": "C#", "type": "solution" }
}
```

`dotnet new install ./templates/mysolution-conventions` then `dotnet new sln-conventions -n Acme.Tool` replaces every `MySolution` with `Acme.Tool`. Pack it as a NuGet template package if several repos use it.

## How to extend
1. **New project:** `dotnet new classlib -n MySolution.Feature -o src/MySolution.Feature`, delete any `Version=` from its csproj, `dotnet sln add`, add a matching `tests/MySolution.Feature.Tests` with one `ProjectReference`.
2. **New package:** add `<PackageVersion Include="X" Version="..." />` to `Directory.Packages.props`, then `<PackageReference Include="X" />` in the project. Run `dotnet restore` to update the lock file and commit it.
3. **Windows-only project:** set `<TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>` in that csproj only. Keep CA1416 at error so Windows calls can't leak into `Core`.
4. **Library you'll publish to NuGet:** add `<IsPackable>true</IsPackable>`, `PackageId`, `PackageReadmeFile`, a nested `.editorconfig` raising CA2007, and turn on `<EnablePackageValidation>true</EnablePackageValidation>`.
5. **Turn this into `dotnet new`:** see the template.json section in [[Desktop Starter Template]].

## Checklist
- [ ] `global.json` committed; `dotnet --version` inside the repo shows a 10.0.x SDK.
- [ ] No csproj contains `Version=` on a `PackageReference`.
- [ ] `packages.lock.json` committed for every project; CI uses `--locked-mode`.
- [ ] `dotnet build -c Release` has **zero** warnings.
- [ ] `nuget.config` has `<clear />` and source mapping.
- [ ] No RID/SelfContained/AOT/UI settings in `Directory.Build.props`.
- [ ] `.gitignore` covers `*.pfx`, `.env`, `Releases/`, `publish/`.
- [ ] README says how to build, test and release.

## Common errors and fixes

| Error | Cause | Fix |
|---|---|---|
| `NU1008` Projects that use central package version management should not define the version | `Version=` left on a `PackageReference` | Delete it; version lives in `Directory.Packages.props` |
| `NU1010` PackageReference items do not define a corresponding PackageVersion | Package not listed centrally | Add a `<PackageVersion>` line |
| `NU1004` / restore fails in CI with locked mode | Lock file out of date | Run `dotnet restore` locally (not locked) and commit `packages.lock.json` |
| `NU1903` high-severity vulnerability, build fails in CI | NuGet audit + warnings-as-errors | Update the package or pin the patched transitive version centrally; never just suppress |
| `NU1100` Unable to resolve 'X' for 'net10.0' with source mapping | Package source mapping excludes it | Add its pattern under the right `<packageSource>` |
| `IDE0005` not reported in build | XML docs off | `GenerateDocumentationFile=true` (already set) |
| `CS8618` everywhere after enabling nullable | Properties not initialised | Use `required`, constructor init, or `= default!` only for DI/EF-populated members |
| Test project inherits `RuntimeIdentifier` and fails restore | RID in root props | Move it to the app csproj |
| `tests/Directory.Build.props` settings ignored or root ones lost | Nested props without the `Import` | Keep the `GetPathOfFileAbove` import line first |
| `RS0030` banned API in generated code | Analyzer runs on generated files | Mark the folder `generated_code = true` in `.editorconfig` |
| Different behaviour on CI vs local | `CI` property differs | Reproduce locally with `dotnet build -c Release -p:CI=true` |
| `error EnableGenerateDocumentationFile: Set MSBuild property 'GenerateDocumentationFile' to 'true'` | A project turned XML docs off while IDE0005 is a warning | Leave `GenerateDocumentationFile` on (CS1591 is suppressed); don't set it to `false` in test props |
| `CS0234` `Microsoft.Extensions` does not exist in a test | Package has a `PackageVersion` but no `PackageReference` | Add `<PackageReference Include="X" />` to that csproj |
| `xUnit1051` Calls to methods which accept CancellationToken should use TestContext.Current.CancellationToken | xunit.v3 analyzer, an error under warnings-as-errors | Pass `TestContext.Current.CancellationToken` to async calls in tests |
| `MA0051` Method is too long (> 60 lines) | Meziantou rule | Extract a helper method; raise `MA0051.maximum_lines_per_method` in `.editorconfig` only if the team agrees |
| `MA0002` / `MA0006` on dictionaries and `==` | Meziantou wants explicit string comparison | `new Dictionary<string, T>(StringComparer.Ordinal)`, `string.Equals(a, b, StringComparison.Ordinal)` |
| `CA1861` Prefer 'static readonly' fields over constant array arguments | `new[] { ... }` passed to a method | Move the array to a `private static readonly` field |
| Banned API not reported | Wrong doc ID in `BannedSymbols.txt` | Properties need `P:`; `M:` without parameters matches only the parameterless overload |

## Build check (2026-11-28)

**Commands** (SDK 10.0.404, Windows 11 x64, in a scratch folder): the "Commands to create it" list (without git), then `dotnet restore`, `dotnet build -c Release`, `dotnet build -p:CI=true`, `dotnet test --solution MySolution.slnx -c Release`, `dotnet restore --locked-mode`. The same root files were also used for [[Template - .NET CLI Tool]] (18 tests, AOT publish).

**Results:** `global.json` selected 10.0.404. Release and CI builds: 0 warnings, 0 errors. 3/3 tests passed under Microsoft.Testing.Platform. Locked-mode restore passed. Every `PackageVersion` restored from nuget.org with no audit warnings.

**What changed and why:**
- `tests/Directory.Build.props`: removed `GenerateDocumentationFile=false`. It made every test project fail with `EnableGenerateDocumentationFile`, because IDE0005 is a warning.
- Sample test csproj: added the `PackageReference` for `Microsoft.Extensions.TimeProvider.Testing` (`CS0234` without it). `GreeterTests.cs`: removed `using MySolution.Core;` (IDE0005).
- `BannedSymbols.txt`: `M:...get_Now` matched nothing, so switched to `P:System.DateTime.Now`/`UtcNow`. `T:System.Random` also banned `Random.Shared`, so it now bans the two constructors.
- Package versions: none changed; all exist. "Unverified" comments replaced with what nuget.org reports.
- Added rows to the error table for the analyzer errors the CLI template's tests hit (`xUnit1051`, `MA0051`, `MA0002`, `MA0006`, `CA1861`).

**Still unverified:** `ci.yml` (not run on GitHub), the `.gitignore`/`.gitattributes` contents, `UseMicrosoftTestingPlatformRunner` on other xunit.v3 versions, and Linux/macOS builds.

## Worked example
**Extend this template with a real feature: add a `MySolution.Crypto` library (with tests) that follows every convention.** It is the encryption layer an encrypted notes app or file encryptor needs: derive a key from the user's passphrase, then seal and open entries with AES-GCM. The goal is to show the house rules in action — CPM, lock files, banned APIs, analyzers, `IsAotCompatible`, nested test props and CI — not to design a full secrets app (see [[Crypto Libraries - Don't Roll Your Own]]).

**Step 1 — create the projects (folder = project = namespace).**

Not run — check before use.
```powershell
dotnet new classlib -n MySolution.Crypto -o src/MySolution.Crypto
dotnet new xunit    -n MySolution.Crypto.Tests -o tests/MySolution.Crypto.Tests
Remove-Item src/MySolution.Crypto/Class1.cs, tests/MySolution.Crypto.Tests/UnitTest1.cs
dotnet sln MySolution.slnx add src/MySolution.Crypto tests/MySolution.Crypto.Tests
```
Then replace both generated csprojs. The generated ones have `Version=` attributes and a `TargetFramework`, which you don't need: `Directory.Build.props` sets `net10.0`, and versions live centrally.

Not run — check before use.
```xml
<!-- src/MySolution.Crypto/MySolution.Crypto.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <RootNamespace>MySolution.Crypto</RootNamespace>
    <IsAotCompatible>true</IsAotCompatible>   <!-- Directory.Build.targets then sets IsTrimmable -->
  </PropertyGroup>
</Project>

<!-- tests/MySolution.Crypto.Tests/MySolution.Crypto.Tests.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <ItemGroup>
    <ProjectReference Include="..\..\src\MySolution.Crypto\MySolution.Crypto.csproj" />
  </ItemGroup>
</Project>
```
`tests/Directory.Build.props` already adds `xunit.v3`, `OutputType=Exe` and `using Xunit;`; `Directory.Build.targets` already adds `InternalsVisibleTo MySolution.Crypto.Tests`.

**Step 2 — ban the crypto APIs you never want used.** Add to `BannedSymbols.txt` (format and `P:`/`M:`/`T:` rules as checked in the `BannedSymbols.txt` section above):

Not run — check before use.
```text
T:System.Security.Cryptography.MD5;Not for security. Use SHA256 for checksums, AES-GCM/HMAC for secrets
T:System.Security.Cryptography.SHA1;Not for security. Use SHA256
T:System.Security.Cryptography.AesManaged;Obsolete. Use AesGcm
M:System.Security.Cryptography.Rfc2898DeriveBytes.#ctor(System.String,System.Int32);Weak defaults (SHA1). Use Rfc2898DeriveBytes.Pbkdf2 with SHA256 or Argon2id
```

**Step 3 — the code, written to pass the analyzers first time.** No `DateTime.Now`, no `new Random()`, `RandomNumberGenerator` for nonces and salts, `CryptographicOperations.ZeroMemory` for keys, `ArgumentNullException.ThrowIfNull`, file-scoped namespace, sealed class.

Not run — check before use.
```csharp
using System.Security.Cryptography;

namespace MySolution.Crypto;

/// <summary>Seals small secrets with AES-256-GCM. Output = version(1) | nonce(12) | tag(16) | ciphertext.</summary>
public sealed class SecretBox : IDisposable
{
    public const byte FormatVersion = 1;
    private const int NonceSize = 12;   // AesGcm.NonceByteSizes.MaxSize
    private const int TagSize = 16;     // AesGcm.TagByteSizes.MaxSize
    private readonly AesGcm _aes;

    public SecretBox(ReadOnlySpan<byte> key)
    {
        if (key.Length != 32) throw new ArgumentException("Key must be 32 bytes (AES-256).", nameof(key));
        _aes = new AesGcm(key, TagSize);
    }

    public byte[] Seal(ReadOnlySpan<byte> plaintext, ReadOnlySpan<byte> associatedData = default)
    {
        byte[] output = new byte[1 + NonceSize + TagSize + plaintext.Length];
        output[0] = FormatVersion;
        Span<byte> nonce = output.AsSpan(1, NonceSize);
        RandomNumberGenerator.Fill(nonce);   // random 96-bit nonce: fine below ~2^32 messages per key
        _aes.Encrypt(nonce, plaintext, output.AsSpan(1 + NonceSize + TagSize),
                     output.AsSpan(1 + NonceSize, TagSize), associatedData);
        return output;
    }

    /// <summary>Throws AuthenticationTagMismatchException if the data or key is wrong.</summary>
    public byte[] Open(ReadOnlySpan<byte> sealedData, ReadOnlySpan<byte> associatedData = default)
    {
        if (sealedData.Length < 1 + NonceSize + TagSize || sealedData[0] != FormatVersion)
            throw new CryptographicException("Unknown or truncated format.");
        byte[] plaintext = new byte[sealedData.Length - 1 - NonceSize - TagSize];
        _aes.Decrypt(sealedData.Slice(1, NonceSize), sealedData[(1 + NonceSize + TagSize)..],
                     sealedData.Slice(1 + NonceSize, TagSize), plaintext, associatedData);
        return plaintext;
    }

    public void Dispose() => _aes.Dispose();
}

public static class KeyDerivation
{
    public const int SaltSize = 16;
    public const int DefaultIterations = 600_000;   // OWASP 2023 figure for PBKDF2-HMAC-SHA256

    public static byte[] NewSalt() => RandomNumberGenerator.GetBytes(SaltSize);

    /// <summary>PBKDF2 keeps this library dependency-free; swap for Argon2id when you add a package.</summary>
    public static byte[] DeriveKey(string password, ReadOnlySpan<byte> salt, int iterations = DefaultIterations)
    {
        ArgumentException.ThrowIfNullOrEmpty(password);
        return Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA256, 32);
    }
}
```

**Step 4 — tests, using the xUnit v3 rules from this note.**

Not run — check before use.
```csharp
using System.Security.Cryptography;
using System.Text;

namespace MySolution.Crypto.Tests;

public sealed class SecretBoxTests
{
    private static readonly byte[] Salt = new byte[KeyDerivation.SaltSize];   // fixed salt: tests only

    [Fact]
    public void SealThenOpen_RoundTrips()
    {
        byte[] key = KeyDerivation.DeriveKey("correct horse", Salt, iterations: 1_000);   // low count keeps tests fast
        using var box = new SecretBox(key);
        byte[] sealedData = box.Seal(Encoding.UTF8.GetBytes("hunter2"), "entry:42"u8);

        Assert.Equal("hunter2", Encoding.UTF8.GetString(box.Open(sealedData, "entry:42"u8)));
    }

    [Fact]
    public void Open_WithWrongKey_Throws()
    {
        using var right = new SecretBox(KeyDerivation.DeriveKey("a", Salt, 1_000));
        using var wrong = new SecretBox(KeyDerivation.DeriveKey("b", Salt, 1_000));
        byte[] sealedData = right.Seal("secret"u8);

        Assert.ThrowsAny<CryptographicException>(() => wrong.Open(sealedData));
    }

    [Fact]
    public void Seal_UsesFreshNonceEveryTime()
    {
        using var box = new SecretBox(new byte[32]);
        Assert.NotEqual(box.Seal("same"u8), box.Seal("same"u8));
    }
}
```
`AuthenticationTagMismatchException` derives from `CryptographicException`, so `ThrowsAny` covers both.

**Step 5 — when you do add a package (e.g. Argon2id).** Add a `<PackageVersion Include="..." Version="..." />` line to `Directory.Packages.props`, a version-less `<PackageReference Include="..." />` to `MySolution.Crypto.csproj`, run `dotnet restore` (not locked) and commit the new `packages.lock.json` in the same commit. Check the package is maintained and has no audit warnings first; for a security library prefer one with recent releases and many dependants ([[Postmortems - Supply Chain and Update Failures]]).

**Step 6 — prove it like CI does.**

Not run — check before use.
```powershell
dotnet restore                                   # writes src/MySolution.Crypto/packages.lock.json
dotnet build -c Release -p:CI=true               # warnings are errors, locked mode on
dotnet test --solution MySolution.slnx -c Release
git add src/MySolution.Crypto tests/MySolution.Crypto.Tests BannedSymbols.txt MySolution.slnx
git commit -m "feat(crypto): add SecretBox and key derivation"
```
Expected trip-ups: any analyzer hint becomes an error in Release, so fix it rather than add `NoWarn`; `RS0030` if any old code used `MD5` (good — that is the point); `xUnit1051` if a test calls an async method without `TestContext.Current.CancellationToken`.

## Second worked example: Godot 4 C# game with a tested Core library

**Situation:** an indie game in Godot 4 with C# ([[Template - Godot 4 Project]] uses GDScript; this is the C# variant) wants game rules unit-tested outside the engine.

1. **Layout:** `game/` holds the Godot project and its `Game.csproj` (Godot.NET.Sdk); `src/Game.Core/` (plain `net10.0` class library: inventory, damage formulas, save model); `tests/Game.Core.Tests/`. The `.slnx` at the root includes all three.
2. **Props scope:** put this note's `Directory.Build.props` at the repo root, but **exclude the Godot project from settings it cannot take**: Godot's SDK pins its own `TargetFramework` and may not like `TreatWarningsAsErrors` on generated source. Add `game/Directory.Build.props` that imports the root file and relaxes only what Godot needs (check Godot's .NET docs for the supported framework; **unverified** for Godot 4.7).
3. **CPM:** Godot's own package (`Godot.SourceGenerators`, `GodotSharp`) is added by its SDK; do not list it in `Directory.Packages.props`. Your packages (e.g. `System.Text.Json` source generation in Core) are central as usual.
4. **Core rules:** no `using Godot;` in `Game.Core` (enforced by the architecture test above with `"GodotSharp"` in the forbidden list). Godot nodes call Core through small adapters.
5. **Tests:** `dotnet test tests/Game.Core.Tests` runs in CI on `ubuntu-latest` without Godot; the Godot export job runs separately with the Godot headless binary.
6. **Saves:** the save model in Core has `schemaVersion` and migrations ([[Data Formats and Serialisation Cheat Sheet]]); tests cover every old version.
7. **Done when:** `dotnet build -c Release` of Core and tests has 0 warnings, the architecture test fails if someone adds `using Godot;` to Core, and the game exports from CI.

## What great looks like
- [ ] `global.json`, `Directory.Build.props/targets`, `Directory.Packages.props`, `nuget.config` with source mapping, `.editorconfig`, `BannedSymbols.txt` and lock files exist before the first project.
- [ ] `dotnet build -c Release` has 0 warnings; CI restores in locked mode and treats warnings as errors.
- [ ] No `Version=` attributes in any csproj; transitive pinning used for security fixes.
- [ ] App-specific properties live only in app csproj files.
- [ ] Layering is enforced by a test, not by convention alone.
- [ ] Tests projects get their own nested props; test names follow the convention.
- [ ] A new repo can be created from a `dotnet new` template of these files.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Adding `Version="..."` to a `PackageReference` in a CPM repo | NU1008 error or version drift | Version only in `Directory.Packages.props` |
| Putting `UseWPF`, `RuntimeIdentifier` or `PublishAot` in `Directory.Build.props` | Libraries and tests inherit them and break | App csproj only |
| `<NoWarn>` to silence analyzers solution-wide | Real issues hidden | Fix, or a nested `.editorconfig` severity change with a reason |
| Deleting `packages.lock.json` to fix restore errors | Unreviewed version changes | `dotnet restore --force-evaluate` after an intentional change |
| Adding `nuget.org` sources without source mapping | Dependency confusion risk | Package source mapping in `nuget.config` |
| `.sln` and `.slnx` both committed | Two sources of truth | One solution file |
| Creating projects whose folder, name and namespace differ | Confusing paths and namespaces | Folder = project = root namespace |
| Upgrading `global.json` SDK to fix one error | New analyzer warnings everywhere | Fix the error; upgrade the SDK deliberately |

## Pitfalls
- **Avalonia UI test projects:** Avalonia.Headless.XUnit 12.2.1 fails test discovery with xunit.v3 4.0.3 (`MissingMethodException`); pin xunit.v3 3.2.2 in those projects only. See [[Template - Avalonia App]].
- **Floating SDK.** Without `global.json` a runner image update brings a new analyzer set and a red build. Bump the SDK on purpose.
- **Suppressing instead of fixing.** `NoWarn` at the root hides problems in every project. Suppress per line with a reason, or per project if a rule truly doesn't fit.
- **Turning on every rule at once in an old repo.** Use `AnalysisLevel=latest-minimum` first, fix, then move to `latest-recommended`.
- **One `Directory.Build.props` that knows about WPF.** Then the CLI and API inherit WPF settings. Stack-specific settings go in the project.
- **Forgetting lock files after adding a package.** CI locked-mode restore fails. Commit the lock file in the same commit.
- **CRLF in shell scripts.** `.gitattributes` must force LF for `*.sh` and Dockerfiles.

## FAQ
**Why not `TreatWarningsAsErrors` everywhere, always?**
Because a local spike shouldn't stall on an unused `using`. Release and CI builds still fail on any warning, so nothing with a warning ships; reproduce CI locally with `dotnet build -c Release -p:CI=true`.

**Can I use `.sln` instead of `.slnx`?**
Yes; every command works with both. `.slnx` (XML) is the default from SDK 10.0.1xx onwards, merges cleanly in Git and Visual Studio 2022 17.13+ opens it. Older tools (some CI plugins, Rider before 2024.3) may need `.sln` **(unverified for every tool)**.

**How do I upgrade one package?**
Change its `Version` in `Directory.Packages.props`, run `dotnet restore`, rebuild in Release, run tests, and commit the props file plus every changed `packages.lock.json` together. Use `dotnet list package --outdated` to see candidates and bump one at a time.

**How do I fix a vulnerable transitive package?**
Add a `<PackageVersion>` for the patched version: `CentralPackageTransitivePinningEnabled` makes it win over the transitive one. Never just add `NU1903` to `NoWarn`.

**Does this work on Linux/macOS CI?**
The props, CPM and lock files are cross-platform; use `ubuntu-latest` for projects with no Windows target. Windows-targeting projects (`net10.0-windows...`) need a Windows runner. Linux builds were not checked on 2026-11-28.

**Should I move to .NET 11?**
.NET 11 (released 2026-11-10) is an STS release supported for 24 months; .NET 10 is LTS to 2028-11. Stay on 10 for paid apps unless you need an 11 feature, and then move `global.json`, `TargetFramework` and every `Microsoft.Extensions.*` package together. **Unverified:** the exact .NET 11 support length.

**Where do app-specific settings go?**
In the app's own csproj: `OutputType`, `UseWPF`/`UseWinUI`, `RuntimeIdentifier`, `SelfContained`, `PublishAot`. See the "Forbidden here" note under `Directory.Build.props`.

**A rule doesn't fit my project. How do I turn it off?**
Per line with `#pragma warning disable XYZ // reason`, or per folder with a nested `.editorconfig` (`dotnet_diagnostic.XYZ.severity = none`). Never in the root `NoWarn`. Rule meanings: [[Static Analysis and Nullable Reference Types]].
**How do I stop Core from depending on UI code?**
The architecture test above fails the build when `Core` references UI or infrastructure assemblies.

**Can a Godot or Unity C# project use these conventions?**
Godot: yes with a nested props file that relaxes engine-incompatible settings (second worked example). Unity: no — Unity generates its own csproj files; apply only `.editorconfig` and analyzers through Unity's Roslyn analyzer support.

## Unverified / changes fast
- Newer analyzer majors (BannedApiAnalyzers 5.x, Meziantou 3.x) are out and were **not** tried; they may add new errors under warnings-as-errors.
- xUnit v4 changed test ordering and parallelisation APIs; old v3 custom orderers may break.
- GitHub Action majors (`checkout@v7`, `setup-dotnet@v6`) follow [[Desktop Testing Crash Reporting and CI]]; **unverified**.
- Microsoft.Testing.Platform coverage flags, Godot 4.7's supported .NET target framework, and `dotnet new` template schema fields were not re-checked on 2026-12-01.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — large .NET repos whose root build files (Directory.Build.props, CPM) are worth reading.
- [[Postmortems - Supply Chain and Update Failures]] — why source mapping, lock files and audit matter.
- [[Standards, RFCs and Specs Every App Developer Meets]] — SemVer and the other specs behind versioning rules here.
- [[Official Documentation Directory]] — where the MSBuild, NuGet and analyzer docs live.
- https://github.com/dotnet/runtime — real-world `Directory.Build.props`/`.targets`, `eng/` folder and banned-API use at scale.
- https://github.com/meziantou/Meziantou.Analyzer — rule list (`MA0002`, `MA0006`, `MA0051` and others referenced in this note).
- https://learn.microsoft.com/en-us/dotnet/standard/security/cryptography-model — .NET crypto guidance behind the worked example (AES-GCM, `RandomNumberGenerator`).
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — PBKDF2/Argon2id parameters used in the worked example.

## Sources
- https://learn.microsoft.com/en-us/nuget/consume-packages/central-package-management — CPM, transitive pinning, `GlobalPackageReference`, `VersionOverride` (from knowledge; not re-fetched 2026-11-28).
- https://learn.microsoft.com/en-us/nuget/consume-packages/package-source-mapping — source mapping (from knowledge).
- https://learn.microsoft.com/en-us/nuget/concepts/auditing-packages — `NuGetAudit*` properties (from knowledge).
- https://learn.microsoft.com/en-us/visualstudio/msbuild/customize-by-directory — nearest-file rule and `GetPathOfFileAbove` (from knowledge).
- https://learn.microsoft.com/en-us/dotnet/core/tools/global-json — `rollForward` values (from knowledge).
- https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-with-dotnet-test — `"test": { "runner": "Microsoft.Testing.Platform" }`, `--solution`/`--project` switches (checked 2026-11-28).
- https://xunit.net/releases/v3/4.0.0 — xunit.v3 4.0: MTP v1 removed, MTP v2 default, ordering/parallel API changes (checked 2026-11-28).
- https://www.nuget.org/packages/xunit.v3 (4.0.3, 2026-11-09), https://www.nuget.org/packages/xunit.runner.visualstudio (4.0.1), https://www.nuget.org/packages/Microsoft.NET.Test.Sdk (18.12.0), https://www.nuget.org/packages/Microsoft.Extensions.Hosting (10.0.15; 11.0.0 also out), https://www.nuget.org/packages/Serilog.Extensions.Hosting (10.0.0; 11.0.0 for .NET 11) — checked 2026-11-28.
- https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/overview — `AnalysisLevel`, `EnforceCodeStyleInBuild` (from knowledge).
- [[Desktop Starter Template]] — versions checked there on 2026-11-27 (Serilog 4.4.0, Serilog.Sinks.File 7.0.0).
- https://learn.microsoft.com/dotnet/core/tools/custom-templates - `template.json` and `dotnet new install` (knowledge, not fetched 2026-12).
- https://docs.godotengine.org/en/stable/tutorials/scripting/c_sharp/ - Godot .NET projects (knowledge).

## Related
- [[Template - WPF Tray Utility]] · [[Template - WinUI 3 App]] · [[Template - .NET CLI Tool]] · [[Template - ASP.NET Core API]] · [[Template - GitHub Actions Release Pipeline for a Windows App]]
- [[Desktop Starter Template]] — the desktop flavour of these files
- [[Static Analysis and Nullable Reference Types]] · [[Unit Testing in .NET]] · [[Modern CSharp Cheat Sheet]]
- [[Git and GitHub Workflow for a Solo Dev]] · [[Secure Auto-Update and Supply-Chain Safety]] · [[Versioning, Changelogs and Release Notes]]
