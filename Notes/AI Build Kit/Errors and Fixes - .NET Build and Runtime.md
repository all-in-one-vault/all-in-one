---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, errors, dotnet, csharp, troubleshooting]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "Searchable catalogue of ~160 .NET errors (CS compiler, NETSDK, MSB, NU restore, IL trimming/AOT, runtime exceptions, DI, EF Core, native loading, single-file) with meaning, ranked causes, fix and prevention."
use-when: ["a dotnet build or publish fails with a CS, NETSDK, MSB, NU or IL code", "an app throws an exception at runtime and you need the usual cause", "DI, EF Core or HttpClient errors appear", "native DLL, x86/x64/ARM64 or single-file publish problems", "an AI assistant needs the likely fix for a pasted .NET error"]
stack: [csharp, dotnet, msbuild, nuget, efcore, wpf, winui]
level: intermediate
---

# Errors and Fixes - .NET Build and Runtime

> [!summary] TL;DR: the five you will hit most
> - **CS8618 / CS8602** (nullable warnings): mark the member `required`, give it a default, or make it `T?` and null-check. Don't sprinkle `!`. See [[Static Analysis and Nullable Reference Types]].
> - **NETSDK1045** "The current .NET SDK does not support targeting .NET X": install that SDK or fix `global.json`. Run `dotnet --list-sdks`.
> - **MSB3027/MSB3021** "Unable to copy file… being used by another process": your app (or a test host) is still running. Kill it, then rebuild.
> - **"Unable to resolve service for type 'X' while attempting to activate 'Y'"**: register `X` in DI. Turn on `ValidateOnBuild` so it fails at startup.
> - **BadImageFormatException / DllNotFoundException**: the native DLL's bitness or architecture (x86/x64/ARM64) doesn't match the process, or the DLL isn't next to the exe. Set `RuntimeIdentifier` and ship the matching native file.

## Use this note when
- A build, restore or publish fails and you have a code (`CS…`, `NETSDK…`, `MSB…`, `NU…`, `IL…`).
- A .NET app crashes or throws and you want the usual cause before debugging.
- WPF/WinUI-specific XAML, binding and Dispatcher errors live in [[Errors and Fixes - WPF and WinUI]].
- Signing, MSIX, installer and CI errors live in [[Errors and Fixes - Git, CI and Windows Packaging]].
- For general debugging method (breakpoints, dumps, logging) read [[Debugging Techniques]] and [[Bug Triage Repro and Crash Dumps]].

**How to read an entry:** exact text or code → what it means → usual causes (most common first) → fix → how to prevent it. Messages are quoted as the SDK prints them in English. Small wording differences between SDK versions are normal, so search for the code.

## Contents
1. [C# compiler errors (CS)](#1-c-compiler-errors-cs)
2. [SDK and MSBuild errors (NETSDK, MSB, global.json)](#2-sdk-and-msbuild-errors-netsdk-msb-globaljson)
3. [NuGet restore errors (NU)](#3-nuget-restore-errors-nu)
4. [Trimming, AOT and single-file warnings (IL, NETSDK11xx)](#4-trimming-aot-and-single-file-warnings)
5. [Runtime exceptions, general](#5-runtime-exceptions-general)
6. [Async, cancellation and HttpClient](#6-async-cancellation-and-httpclient)
7. [Dependency injection](#7-dependency-injection)
8. [EF Core](#8-ef-core)
9. [Native loading, architecture and assembly binding](#9-native-loading-architecture-and-assembly-binding)
10. [Single-file and self-contained publish](#10-single-file-and-self-contained-publish)
11. [More errors (added 2026-11-28)](#11-more-errors-added-2026-11-28): CS0104, CS0518/CS0656, CS1591, IDE0005, SYSLIB0011, NETSDK1005/1138/1194, MSB3073, NU1701/NU1507/NU190x, JsonTypeInfo, AES-GCM and DPAPI errors

---

## 1. C# compiler errors (CS)

### Nullable reference types

| Code / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **CS8618** "Non-nullable property 'Name' must contain a non-null value when exiting constructor. Consider adding the 'required' modifier or declaring the property as nullable." | The compiler can't prove a non-nullable member is set. | 1. DTO or view-model property with no initialiser. 2. Field set in a helper method the compiler can't see. 3. EF entity navigation property. | Use `public required string Name { get; init; }`, or `= "";`, or `string?`. For a helper method, put `[MemberNotNull(nameof(_x))]` on it. For EF navigations, use `= null!;` (the accepted exception). | Decide per type whether it is "always set" (required) or "maybe" (nullable). Treat nullable warnings as errors: `<WarningsAsErrors>nullable</WarningsAsErrors>`. |
| **CS8602** "Dereference of a possibly null reference." | You use `.` on something that might be null. | 1. Result of `FirstOrDefault`, `Find`, `as`, dictionary `TryGetValue` out value. 2. Deserialised JSON. 3. Property the compiler can't track after a method call. | Null-check (`if (x is null) return;`), use `?.` and `??`, or use `First()` if absence is a bug. Copy the property into a local before checking it. | Return non-null types from your own APIs where you can. Use `[NotNullWhen(true)]` on Try methods. |
| **CS8600** "Converting null literal or possible null value to non-nullable type." | A maybe-null value goes into a non-null variable. | 1. `string s = obj as string;` 2. `var x = (Foo)GetObject();` 3. Old APIs without annotations. | Declare as `string?`, or add `?? throw new InvalidOperationException(...)`. | Prefer pattern matching: `if (obj is string s)`. |
| **CS8603** "Possible null reference return." | The method promises non-null but can return null. | 1. `return dict.GetValueOrDefault(k);` 2. Lookup methods. | Change the return type to `T?` (honest), or throw when missing. | Name lookups `Find…`/`TryGet…` and make them return `T?`. |
| **CS8604** "Possible null reference argument for parameter 'x' in 'void M(string x)'." | A maybe-null value is passed to a non-null parameter. | 1. Passing config values (`IConfiguration["Key"]` returns `string?`). 2. Environment variables. | Validate at the edge: `var key = config["Key"] ?? throw new InvalidOperationException("Key missing");`. Better, use the Options pattern with validation. | Bind config into typed options with `ValidateOnStart()`. |
| **CS8625** "Cannot convert null literal to non-nullable reference type." | Literal `null` passed or assigned where null isn't allowed. | 1. Default parameter `string x = null`. 2. Tests passing null on purpose. | Make it `string? x = null`. In tests that check null guards, use `null!`. | None needed. This one is cheap. |
| **CS8632** "The annotation for nullable reference types should only be used in code within a '#nullable' annotations context." | You used `?` on a reference type but nullable is off. | 1. Old project without `<Nullable>enable</Nullable>`. 2. Copied code into a legacy file. | Add `<Nullable>enable</Nullable>` to the csproj (or `Directory.Build.props`). | Set it once in `Directory.Build.props` for every project. |
| **CS9035** "Required member 'Person.Name' must be set in the object initializer or attribute constructor." | A `required` member wasn't set when the object was created. | 1. `new Person()` without `{ Name = ... }`. 2. A constructor that sets it but lacks `[SetsRequiredMembers]`. 3. A serializer or DI creating the type. | Set it in the initialiser, or put `[SetsRequiredMembers]` on the constructor that sets all of them. System.Text.Json (.NET 8+) honours `required`. | Use `required` for DTOs, constructors for services. |

### Async

| Code / text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **CS4014** "Because this call is not awaited, execution of the current method continues before the call is completed. Consider applying the 'await' operator to the result of the call." | Fire-and-forget by accident. Exceptions from that task are lost. | 1. Forgot `await`. 2. You meant fire-and-forget. | Add `await`. If you really mean fire-and-forget, write `_ = DoWorkAsync();` and catch and log inside `DoWorkAsync`. | Make CS4014 an error. Never fire-and-forget without a try/catch inside. |
| **CS1998** "This async method lacks 'await' operators and will run synchronously." | `async` keyword with nothing awaited. | 1. Stub method. 2. Interface needs `Task` but the work is synchronous. | Remove `async` and `return Task.CompletedTask;` / `Task.FromResult(x)`. | Don't add `async` just to match a signature. |
| **CS4032 / CS4033** "The 'await' operator can only be used within an async method. Consider marking this method with the 'async' modifier and changing its return type to 'Task'." | `await` in a non-async method. | 1. Forgot `async`. 2. `await` inside a lambda that isn't `async`. 3. `await` in a constructor or property getter. | Add `async Task`. For constructors use a static `CreateAsync` factory. For WPF event handlers `async void` is allowed. | `async void` only for event handlers. |
| **CS0161** "'M()': not all code paths return a value" | A branch falls through. | 1. Missing `return` after `if`/`switch`. 2. `switch` without a default. | Add the return or `throw new UnreachableException();` (.NET 7+). | Use switch expressions; the compiler warns about missing cases (CS8509). |
| **CS8509** "The switch expression does not handle all possible values of its input type (it is not exhaustive)." | A switch expression can fall through and throw `SwitchExpressionException`. | New enum member added. | Add the case, or `_ => throw new ArgumentOutOfRangeException(nameof(x))`. | Make CS8509 an error for enums you own. |

### Records, init, language version, entry points

| Code / text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **CS8852** "Init-only property or indexer 'P' can only be assigned in an object initializer, or on 'this' or 'base' in an instance constructor or an 'init' accessor." | You tried to change an `init` property later. | 1. Record or DTO mutated after creation. 2. A view model using `init` that needs to change. | For records use `with`: `p = p with { Name = "x" };`. For view models use `set`. | Records for data, classes with `set` plus INotifyPropertyChanged for view models. |
| **CS8858** "The receiver type 'X' is not a valid record type and is not a struct type." | `with` used on a plain class. | The type is a `class`, not a `record`. | Make it `record class X` or copy manually. | None. |
| **CS8370 / CS8773 (and newer codes in the same family)** "Feature 'X' is not available in C# N. Please use language version M or greater." | The project's language version is too old for the syntax. | 1. Targets `net48` or `netstandard2.0` (default C# 7.3). 2. `<LangVersion>` pinned. | Set `<LangVersion>latest</LangVersion>` (fine for syntax-only features), or retarget to a modern TFM. Some features (default interface methods, `required` without polyfills) need runtime support. | Keep library TFMs modern; add PolySharp if you must target netstandard2.0 and want new syntax (**unverified** that every feature works). |
| **CS8803** "Top-level statements must precede namespace and type declarations." | Types declared above top-level code in `Program.cs`. | Copy-pasted class above `var builder = …`. | Move types below the statements or into their own files. | One type per file. |
| **CS0017** "Program has more than one entry point defined. Compile with /main to specify the type that contains the entry point." | Two `Main` methods (or top-level statements plus `Main`). | 1. WPF `App.xaml` makes a `Main` and you added `Program.cs`. 2. Test project with `OutputType Exe`. | WPF: set `App.xaml` build action to `Page` (not ApplicationDefinition) when you write your own `Main`, or set `<StartupObject>`. | Choose one entry point style per project. |
| **CS5001** "Program does not contain a static 'Main' method suitable for an entry point" | The project is `Exe` with no `Main`. | 1. Class library set to `OutputType Exe`. 2. `Main` signature wrong (e.g. `async void Main`). | Use `<OutputType>Library</OutputType>`, or `static async Task Main(string[] args)`. | Start from `dotnet new` templates. |

### Names, types and references

| Code / text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **CS0246** "The type or namespace name 'X' could not be found (are you missing a using directive or an assembly reference?)" | The compiler can't see type `X`. | 1. Missing `using`. 2. NuGet package not installed. 3. ProjectReference missing. 4. TFM mismatch (package doesn't support yours). 5. Restore failed earlier (scroll up). | Add the `using` (IDE quick-fix), `dotnet add package X`, or `dotnet add reference ../Lib/Lib.csproj`. Fix the first restore error first. | Use `global using` in one file for common namespaces. |
| **CS0234** "The type or namespace name 'X' does not exist in the namespace 'Y' (are you missing an assembly reference?)" | The namespace exists but the type isn't in it. | 1. Package version moved the type. 2. Wrong package (e.g. `System.Data.SqlClient` vs `Microsoft.Data.SqlClient`). | Check the package docs for the new namespace. | Pin versions with Central Package Management. |
| **CS0103** "The name 'X' does not exist in the current context" | Unknown variable or method name. | 1. Typo or out-of-scope variable. 2. `InitializeComponent` (see [[Errors and Fixes - WPF and WinUI]]). 3. Source generator didn't run. | Fix the scope. For generated members, rebuild and check the generator package is referenced. | Keep generators (CommunityToolkit.Mvvm, Regex, JSON) in one project you understand. |
| **CS1061** "'T' does not contain a definition for 'M' and no accessible extension method 'M' accepting a first argument of type 'T' could be found" | Member missing. | 1. Missing `using` for an extension method (LINQ, DI `AddX`). 2. Wrong type (e.g. `Task<T>` not awaited: "'Task<User>' does not contain a definition for 'Name'"). 3. Package version. | Add the `using` (e.g. `using Microsoft.Extensions.DependencyInjection;`), or `await` the task. | If the type in the message is `Task<…>`, you forgot `await`. |
| **CS0433** "The type 'X' exists in both 'A, Version=…' and 'B, Version=…'" | Two assemblies define the same type. | 1. Old polyfill package plus new framework. 2. Two packages embedding the same source. | Remove the duplicate package; or use `extern alias`. | Avoid polyfill packages when targeting modern .NET. |
| **CS0006** "Metadata file 'X.dll' could not be found" | A referenced project didn't build. | A different error in the referenced project. | Ignore this one. Fix the first error in the dependency. | Build the solution and read errors from the top. |
| **CS0121** "The call is ambiguous between the following methods or properties: 'A' and 'B'" | Two overloads fit equally. | 1. `null` argument. 2. Two extension methods with the same name from different namespaces. | Cast the argument (`(string?)null`) or call the static class explicitly. | Don't name your extensions like the BCL's. |
| **CS0029 / CS0266** "Cannot implicitly convert type 'X' to 'Y'" (CS0266 adds "An explicit conversion exists (are you missing a cast?)") | Type mismatch. | 1. `Task<T>` vs `T` (missing await). 2. `IEnumerable<T>` vs `List<T>` (add `.ToList()`). 3. `double` to `int`. | Await, convert or cast as the message hints. | None. |
| **CS0122** "'X' is inaccessible due to its protection level" | Member is private/internal. | 1. Test project accessing `internal`. 2. Generated code is internal. | Add `[assembly: InternalsVisibleTo("MyApp.Tests")]` or `<InternalsVisibleTo Include="MyApp.Tests" />` in csproj. | Test through public APIs where you can. |

---

## 2. SDK and MSBuild errors (NETSDK, MSB, global.json)

| Code / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **NETSDK1045** "The current .NET SDK does not support targeting .NET 10.0. Either target .NET 9.0 or lower, or use a version of the .NET SDK that supports .NET 10.0." | Your SDK is older than the TFM. | 1. New TFM, old SDK installed. 2. `global.json` pins an old SDK. 3. Visual Studio bundles an older SDK. 4. CI runner image lacks it. | `dotnet --list-sdks`; install the SDK (`winget install Microsoft.DotNet.SDK.10`); in CI add `actions/setup-dotnet` with `global-json-file: global.json`. | Commit a `global.json` with `rollForward: latestFeature` and use it in CI. |
| **global.json** "A compatible .NET SDK was not found. Requested SDK version: 9.0.100 … global.json file: C:\repo\global.json … Installed SDKs: …" | `global.json` asks for an SDK you don't have and roll-forward doesn't allow a substitute. | 1. `rollForward` missing or `disable`. 2. Exact patch pinned. | Install it, or relax: `"rollForward": "latestFeature"` (or `latestMajor` if you accept majors). | Pin the feature band, not the patch. See code below. |
| **NETSDK1141** "Unable to resolve the .NET SDK version as specified in the global.json located at …" | Same family as above, from MSBuild. | Same. | Same. | Same. |
| **"No .NET SDKs were found."** / "The command could not be loaded, possibly because: You intended to execute a .NET SDK command" | `dotnet` host exists but no SDK. | 1. Only the runtime is installed. 2. Two `dotnet` installs (x86 and x64) on PATH, the wrong one first. | Install the SDK; check `where.exe dotnet`. `C:\Program Files\dotnet\` must come before `C:\Program Files (x86)\dotnet\`. | Don't install the x86 SDK unless you need it. |
| **"You must install or update .NET to run this application."** … "Framework: 'Microsoft.WindowsDesktop.App', version '9.0.0' (x64)" | Framework-dependent app, missing runtime on the user's PC. | 1. User lacks the Desktop Runtime. 2. Wrong architecture runtime (x86 vs x64 vs ARM64). | Ship self-contained, or have the installer install the runtime, or link to the runtime download. `RollForward` can help with minor versions. | For consumer apps, publish self-contained. See [[Packaging and Installers]]. |
| **NETSDK1100** "To build a project targeting Windows on this operating system, set the EnableWindowsTargeting property to true." | Building a `-windows` TFM on Linux/macOS. | Linux CI runner building WPF/WinUI. | Use a `windows-latest` runner, or add `<EnableWindowsTargeting>true</EnableWindowsTargeting>` (build only; tests that need WPF still need Windows). | Run desktop builds on Windows runners. |
| **NETSDK1136** "The target platform must be set to Windows (usually by including '-windows' in the TargetFramework property) when using Windows Forms or WPF, or referencing projects or packages that do so." | WPF/WinForms used with a plain `net9.0` TFM. | 1. TFM is `net9.0` not `net9.0-windows`. 2. A library references a WPF library. | `<TargetFramework>net9.0-windows</TargetFramework>` plus `<UseWPF>true</UseWPF>`. WinUI needs a version: `net9.0-windows10.0.19041.0`. | Keep UI-free code in plain `net9.0` libraries. |
| **NETSDK1004** "Assets file 'obj\project.assets.json' not found. Run a NuGet package restore to generate this file." | Build ran without restore. | 1. `dotnet build --no-restore` without a prior restore. 2. `obj` deleted. 3. Restore failed (scroll up). | `dotnet restore`, then build. | In CI: restore → build `--no-restore` → test `--no-build`, in that order. |
| **NETSDK1047** "Assets file '…project.assets.json' doesn't have a target for 'net9.0/win-x64'. Ensure that restore has run and that you have included 'net9.0' in the TargetFrameworks for your project. You may also need to include 'win-x64' in your project's RuntimeIdentifiers." | Publishing for a RID that wasn't restored. | 1. `dotnet publish -r win-x64 --no-restore`. 2. Restore without `-r`. | Restore with the same RID (`dotnet restore -r win-x64`) or drop `--no-restore`. Or add `<RuntimeIdentifiers>win-x64;win-arm64</RuntimeIdentifiers>`. | Put RIDs in the csproj. |
| **NETSDK1031** "It is not supported to build or publish a self-contained application without specifying a RuntimeIdentifier. You must either specify a RuntimeIdentifier or set SelfContained to false." | Self-contained needs a RID. | `--self-contained` without `-r`. | Add `-r win-x64`. | Use publish profiles (`Properties/PublishProfiles/*.pubxml`). |
| **NETSDK1179** "One of '--self-contained' or '--no-self-contained' options are required when '--runtime' is used." | Ambiguity warning (.NET 6/7). Since .NET 8, `-r` no longer implies self-contained. | Old scripts. | Say what you want: `--self-contained true` or `false`. | Be explicit in scripts. |
| **NETSDK1083** "The specified RuntimeIdentifier 'win10-x64' is not recognized." / **NETSDK1206** "Found version-specific or distribution-specific runtime identifier(s)" | .NET 8+ uses a simplified RID graph. | Old RIDs like `win10-x64`, `win7-x86`, `ubuntu.22.04-x64`. | Use portable RIDs: `win-x64`, `win-x86`, `win-arm64`, `linux-x64`, `osx-arm64`. | Same. |
| **NETSDK1022** "Duplicate 'Compile' items were included. The .NET SDK includes 'Compile' items from your project directory by default." | Old-style explicit `<Compile Include>` in an SDK project. | Migrated .NET Framework csproj. | Delete the explicit `Compile` items, or set `<EnableDefaultCompileItems>false</EnableDefaultCompileItems>`. | Use SDK-style defaults. |
| **NETSDK1152** "Found multiple publish output files with the same relative path" | Two files map to the same output path. | 1. Two projects with the same `appsettings.json`. 2. Same native DLL from two packages. | Mark one `<CopyToPublishDirectory>Never</CopyToPublishDirectory>`, or rename. `ErrorOnDuplicatePublishOutputFiles=false` hides it (last resort). | Library projects shouldn't ship `appsettings.json`. |
| **MSB3027 / MSB3021** "Could not copy "obj\Debug\…\App.dll" to "bin\Debug\…\App.dll". Exceeded retry count of 10. Failed. The file is locked by: "App (12345)"" | Output file locked. | 1. App still running (tray apps hide!). 2. Test host or `dotnet watch` running. 3. Antivirus scanning. 4. VS designer process holding the DLL. | Exit the tray app / `Stop-Process -Name App`; close test explorer runs; exclude the repo folder from real-time scanning (only your own dev folder). | Single-instance tray apps: add an "Exit" menu item you actually use during dev. |
| **MSB3277** "Found conflicts between different versions of 'X' that could not be resolved." | Two dependencies want different versions of an assembly. | Transitive package versions differ. | Build with `-v:detailed` to see the chain; reference the higher version directly. | Central Package Management with transitive pinning (`CentralPackageTransitivePinningEnabled`). |
| **MSB4236** "The SDK 'Microsoft.NET.Sdk' specified could not be found." / **MSB4019** "The imported project "…" was not found." | MSBuild can't find the SDK or a targets file. | 1. Using .NET Framework `msbuild.exe` from an old VS. 2. Workload missing (e.g. WinUI/MAUI). 3. Broken PATH. | Use `dotnet build`, or a VS Developer prompt from a current VS. `dotnet workload restore` for workloads. | Build with `dotnet` in CI. |
| **MSB1011** "Specify which project or solution file to use because this folder contains more than one project or solution file." | Ambiguous folder. | `.sln` and `.slnx` both present, or two csproj files. | `dotnet build App.slnx`. | One solution file per folder. |
| **MSB3644** "The reference assemblies for .NETFramework,Version=v4.8 were not found." | .NET Framework targeting pack missing. | Building `net48` on a machine without the developer pack. | Install the 4.8 developer pack, or add the `Microsoft.NETFramework.ReferenceAssemblies` package. | Move off `net48` unless you need it. |

Not run — check before use.
```json
{
  "sdk": {
    "version": "10.0.100",
    "rollForward": "latestFeature",
    "allowPrerelease": false
  }
}
```

---

## 3. NuGet restore errors (NU)

| Code / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **NU1101** "Unable to find package X. No packages exist with this id in source(s): nuget.org" | Package ID not found in any configured feed. | 1. Typo in ID. 2. Private feed not configured or not authenticated. 3. `nuget.config` with `<clear/>` removed nuget.org. | Check spelling on nuget.org; `dotnet nuget list source`; add the feed. | Commit a `nuget.config` at repo root. |
| **NU1102** "Unable to find package X with version (>= 9.0.0)" | ID exists but not that version. | 1. Version typo. 2. Version is prerelease only. 3. Feed is a mirror that is behind. | Pick a published version; add `--prerelease` if intended. | Use Dependabot or `dotnet outdated`. |
| **NU1103** "Unable to find a stable package X with version (>= 1.0.0). Found N version(s) in nuget.org [ Nearest version: 1.0.0-preview.3 ]" | Only prereleases exist. | Early library. | Reference the exact prerelease version. | Note prereleases in a comment so you revisit them. |
| **NU1202** "Package X 1.0.0 is not compatible with net9.0 (.NETCoreApp,Version=v9.0). Package X 1.0.0 supports: net48 (.NETFramework,Version=v4.8)" | The package has no assets for your TFM. | 1. .NET Framework-only package. 2. Package needs `-windows` TFM. | Find a newer version or alternative; switch TFM to `net9.0-windows` if it needs Windows. | Check the "Frameworks" tab on nuget.org before adding. |
| **NU1605** "Warning As Error: Detected package downgrade: X from 9.0.1 to 8.0.0. Reference the package directly from the project to select a different version." | A direct reference is lower than what a dependency needs. | 1. You pinned an old version while another package needs newer. | Raise your direct reference to the higher version shown. | Central Package Management; update families together (all `Microsoft.Extensions.*` at once). |
| **NU1107** "Version conflict detected for X. Install/reference X 2.0.0 directly to project Y to resolve this issue." | Two dependencies need incompatible versions. | Diamond dependency. | Reference the suggested version directly. | Same. |
| **NU1608** "Detected package version outside of dependency constraint: A 1.0 requires B (>= 1.0 && < 2.0) but version B 2.1 was resolved." | Upper bound exceeded. | You forced a newer B. | Usually fine if tests pass; otherwise upgrade A. | Watch for packages with upper bounds (EF providers). |
| **NU1603** "X depends on Y (>= 1.0.0) but Y 1.0.0 was not found. An approximate best match of Y 1.0.1 was resolved." | Exact lower bound missing. | Feed missing a version. | Usually harmless. Reference Y explicitly to silence it. | None. |
| **NU1301** "Unable to load the service index for source https://…/index.json." | Can't reach the feed. | 1. Offline or proxy. 2. Private feed auth expired (401). 3. Dead feed in `nuget.config`. | Remove dead feeds; re-auth (Azure Artifacts Credential Provider / `dotnet nuget update source --username --password` with a token placeholder `YOUR_FEED_TOKEN`). | Keep feeds minimal. Never commit tokens to `nuget.config`; use env vars. |
| **NU1900** "Error occurred while getting package vulnerability data" / **NU1901–NU1904** "Package 'X' 1.2.3 has a known low / moderate / high / critical severity vulnerability, https://github.com/advisories/…" | NuGet Audit found a CVE (1901 low, 1902 moderate, 1903 high, 1904 critical). | 1. Old direct dependency. 2. Transitive dependency (.NET 9+ audits transitive by default, **unverified** for all SDK bands). | Upgrade the package; for transitive ones, add a direct reference to the fixed version. `dotnet list package --vulnerable --include-transitive`. | Make NU1903/NU1904 errors in CI. See [[Secure Auto-Update and Supply-Chain Safety]]. |
| **NU1008** "Projects that use central package version management should not define the version on the PackageReference items but on the PackageVersion items: X." | CPM is on but a csproj still has `Version=`. | Package added by a tool that wrote the version into the csproj. | Move the version to `Directory.Packages.props`. | Use `dotnet add package` from SDK 8+, which understands CPM (**unverified** for all cases). |
| **NU1010** "The PackageReference items X do not have corresponding PackageVersion." | CPM on, version missing centrally. | New package without a `PackageVersion` entry. | Add `<PackageVersion Include="X" Version="1.2.3" />`. | Same. |
| **NU1004** "The packages lock file is inconsistent with the project dependencies so restore can't be run in locked mode." | `packages.lock.json` is out of date and CI uses `--locked-mode`. | You changed a package and didn't commit the updated lock file. | Run `dotnet restore` locally and commit `packages.lock.json`. | Restore locally before pushing; run locked mode in CI on purpose. |
| **NU1403** "Package content hash validation failed for X. The package is different than the last restore." | Lock-file hash doesn't match the downloaded package. | 1. Package re-published on a private feed. 2. Corrupt cache. | `dotnet nuget locals all --clear`, then restore. If a private feed changed a package, bump its version instead. | Never re-publish the same version. |

---

## 4. Trimming, AOT and single-file warnings

Background: trimming removes code it can't see being used. Reflection, `Type.GetType(string)`, JSON reflection, and dynamic code generation break it. Native AOT also forbids runtime code generation. See [[Native Interop - P-Invoke, C++ and Native AOT]].

| Code / text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **IL2026** "Using member 'X' which has 'RequiresUnreferencedCodeAttribute' can break functionality when trimming application code." | You call reflection-heavy code that the trimmer can't analyse. | 1. `JsonSerializer.Serialize<T>(obj)` without a source-gen context. 2. `Assembly.GetTypes()`, plugin loading. 3. Older libraries (Newtonsoft.Json, AutoMapper). | Use the JSON source generator (code below). Annotate with `[DynamicallyAccessedMembers]`. Or don't trim this app. | Decide early if the app is trimmed/AOT. Turn on `<IsAotCompatible>true</IsAotCompatible>` in libraries to see warnings during build. |
| **IL3050** "Using member 'X' which has 'RequiresDynamicCodeAttribute' can break functionality when AOT compiling." | Code needs runtime code generation (Reflection.Emit, `MakeGenericType` with value types). | 1. JSON reflection. 2. Regex without source generator (`RegexOptions.Compiled`, usually still works interpreted). 3. Expression compilation. | Source generators: `[JsonSerializable]`, `[GeneratedRegex]`. | Same. |
| **IL2104** "Assembly 'X' produced trim warnings." / **IL3053** "Assembly 'X' produced AOT analysis warnings." | A dependency isn't trim/AOT-safe. Details are hidden. | Third-party package. | `<TrimmerSingleWarn>false</TrimmerSingleWarn>` to see each warning; replace the library or test the trimmed app thoroughly. | Check "AOT compatible" claims of packages before choosing them. |
| **IL2070 / IL2072 / IL2075 / IL2087** "'this' argument does not satisfy 'DynamicallyAccessedMemberTypes.PublicMethods' in call to …" | Data-flow analysis can't prove the type's members survive trimming. | Passing a `Type` around without annotations. | Add `[DynamicallyAccessedMembers(DynamicallyAccessedMemberTypes.PublicMethods)]` to the parameter/field that carries the `Type`. | Prefer generics (`typeof(T)`) over `Type` values. |
| **IL3000** "'System.Reflection.Assembly.Location' always returns an empty string for assemblies embedded in a single-file app. If the path to the app directory is needed, consider calling 'System.AppContext.BaseDirectory'." | `Assembly.Location` is empty in single-file. | Code that finds files next to the exe. | Use `AppContext.BaseDirectory`, or `Environment.ProcessPath` for the exe path. | Never use `Assembly.Location` for paths. |
| **NETSDK1168** "WPF is not supported or recommended with trimming enabled." / **NETSDK1175** "Windows Forms is not supported or recommended with trimming enabled." | The SDK blocks trimming WPF/WinForms. | `<PublishTrimmed>true</PublishTrimmed>` in a WPF app. | Remove `PublishTrimmed`. Reduce size with ReadyToRun off, compression in single-file, or ship framework-dependent. | WPF: don't trim. WinUI 3 trimming is supported from Windows App SDK 1.6+ with care (**unverified** current status). |
| **InvalidOperationException** "Reflection-based serialization has been disabled for this application. Either use the source generator APIs or explicitly configure the 'JsonSerializerOptions.TypeInfoResolver' property." | Runtime: trimmed/AOT app tried reflection JSON. | `JsonSerializerIsReflectionEnabledByDefault=false` (set by AOT/trim). | Pass the source-gen context everywhere (below). | Use one `AppJsonContext` for every serialise call. |

Not run — check before use.
```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

public sealed record Settings(string Theme, int Volume);

[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(Settings))]
internal partial class AppJsonContext : JsonSerializerContext { }

// Usage: trim- and AOT-safe
string json = JsonSerializer.Serialize(settings, AppJsonContext.Default.Settings);
Settings? back = JsonSerializer.Deserialize(json, AppJsonContext.Default.Settings);
```

---

## 5. Runtime exceptions, general

| Exception / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **NullReferenceException** "Object reference not set to an instance of an object." | You used `.` on null at runtime. | 1. Nullable warnings ignored or suppressed with `!`. 2. Deserialised data missing a field. 3. Event handler before init. | Read the stack trace's top frame in your code; null-check or fix initialisation order. | Enable nullable and treat warnings as errors. |
| **InvalidOperationException** "Collection was modified; enumeration operation may not execute." | You changed a list while `foreach`-ing it. | 1. Removing items in the loop. 2. Another thread adding items. 3. An event raised in the loop modifies the list. | Iterate over a copy (`foreach (var x in list.ToList())`) or use `list.RemoveAll(pred)`. For threads use a lock or a concurrent collection. | Don't share mutable lists across threads. |
| **InvalidOperationException** "Sequence contains no elements" / "Sequence contains more than one element" / "Sequence contains no matching element" | `First`, `Single`, `Last`, `Max`, `Average` on an empty or unexpected sequence. | 1. Empty query result. 2. `Single` where duplicates exist. | Use `FirstOrDefault`/`SingleOrDefault` and handle null, or `DefaultIfEmpty()` before `Max`. | Choose `First` only when empty is a bug. |
| **InvalidOperationException** "Nullable object must have a value." | `.Value` on a null `int?` etc. | Unchecked nullable value type. | `x ?? 0`, `x.GetValueOrDefault()`, or `if (x is int v)`. | Avoid `.Value`. |
| **InvalidOperationException** (WinForms) "Cross-thread operation not valid: Control 'label1' accessed from a thread other than the thread it was created on." | UI touched from a background thread. | Updating UI in `Task.Run`, timer, or socket callback. | `control.Invoke(...)` / `BeginInvoke`, or `await` back on the UI thread (don't use `ConfigureAwait(false)` in UI code). WPF version: [[Errors and Fixes - WPF and WinUI]]. | Background work returns data; UI code applies it. |
| **ObjectDisposedException** "Cannot access a disposed object. Object name: 'X'." | Use after `Dispose`. | 1. `using` scope ended while an async task still uses it. 2. Disposing a shared `HttpClient`/`Stream`. 3. DI scope disposed (EF context, see §8). 4. Timer callback after window closed. | Extend the lifetime, `await` inside the `using`, or don't dispose shared objects. Stop timers in `Closed`. | Own each disposable in exactly one place. |
| **ArgumentOutOfRangeException** "Index was out of range. Must be non-negative and less than the size of the collection. (Parameter 'index')" | Bad index. | Off-by-one; empty list; stale index after removal. | Check `Count`; use `ElementAtOrDefault`. | Prefer `foreach`. |
| **KeyNotFoundException** "The given key 'X' was not present in the dictionary." | Indexer on a missing key. | Config/lookup tables missing entries. | `TryGetValue`. | Same. |
| **FormatException** "The input string 'X' was not in a correct format." | Parse failed. | 1. Culture: user's locale uses `,` decimals (`double.Parse("1.5")` fails in de-DE). 2. Empty string. | `double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out var d)`. | Persist numbers with invariant culture; show with current culture. |
| **JsonException** "The JSON value could not be converted to System.Int32. Path: $.count \| LineNumber: 0 \| BytePositionInLine: 12." | Type mismatch in JSON. | 1. Number sent as string (`"12"`). 2. Enum as string without converter. 3. Case mismatch (System.Text.Json is case-sensitive by default). | `NumberHandling = JsonNumberHandling.AllowReadingFromString`, `JsonStringEnumConverter`, `PropertyNameCaseInsensitive = true` (or `JsonSerializerDefaults.Web`). | Use `JsonSerializerDefaults.Web` for HTTP APIs. |
| **UnauthorizedAccessException** "Access to the path 'C:\Program Files\MyApp\settings.json' is denied." | No write permission. | 1. Writing next to the exe under Program Files. 2. File is read-only. 3. Controlled Folder Access (Defender) blocking Documents. | Write to `%LocalAppData%\MyApp` (`Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)`). | See [[Windows Paths Registry and Protocol Handlers Reference]]. Never require admin for settings. |
| **IOException** "The process cannot access the file 'X' because it is being used by another process." | File locked. | 1. Your own unclosed stream. 2. Two app instances. 3. AV/indexer/OneDrive. | `using` every stream; `FileShare.ReadWrite` for logs; retry with backoff for transient locks. | Single-instance mutex for apps that own a file. See [[Tray Startup Single Instance and Hotkeys]]. |
| **TypeInitializationException** "The type initializer for 'X' threw an exception." | A static constructor/field initialiser threw. The type is now unusable for the process. | Static config loading, static `HttpClient` with bad settings, static regex typo. | Read `InnerException`. Move work out of static initialisers into explicit init. | Keep statics trivial. |
| **StackOverflowException** (process dies, "Stack overflow." in console, exit code `0xC00000FD`) | Infinite recursion. Can't be caught. | 1. Property getter returns itself (`public int X => X;`). 2. `OnPropertyChanged` loop between two properties. 3. `ToString()` calling itself. | Look at the repeating frame in the crash dump or debugger. | Use backing fields; analyzers warn about self-recursive properties. |
| **OutOfMemoryException** | Usually huge allocations, not a full machine. | 1. Reading a big file into a string. 2. 32-bit process (Prefer 32-bit / x86) limited to ~2–4 GB. 3. Leak via event handlers. | Stream instead of `ReadAllText`; build x64; profile. See [[Profiling CPU and Memory]]. | Avoid x86 builds. |
| **PlatformNotSupportedException** "X is not supported on this platform." | API not available on this OS/runtime. | 1. `System.Drawing` on non-Windows (.NET 7+). 2. WinRT API on older Windows. | Guard with `OperatingSystem.IsWindowsVersionAtLeast(10, 0, 19041)`. | CA1416 platform analyzer warnings: don't ignore them. |
| **Win32Exception** "The system cannot find the file specified" from `Process.Start("file.pdf")` | .NET Core sets `UseShellExecute = false` by default. | Opening a URL or document with `Process.Start(path)`. | `Process.Start(new ProcessStartInfo(path) { UseShellExecute = true });` | Wrap in a helper `OpenWithShell(path)`. |

---

## 6. Async, cancellation and HttpClient

| Exception / symptom | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **TaskCanceledException** "The request was canceled due to the configured HttpClient.Timeout of 100 seconds elapsing." (inner `TimeoutException`) | HttpClient's own timeout fired (.NET 5+ adds this message). | 1. Slow server or big download. 2. Default 100 s timeout. 3. Deadlocked caller. | Raise `HttpClient.Timeout` or use a per-request `CancellationTokenSource(TimeSpan)`. Add retries with Polly/`Microsoft.Extensions.Http.Resilience`. | Tell timeout and user cancel apart (code below). |
| **TaskCanceledException / OperationCanceledException** "A task was canceled." / "The operation was canceled." | Your token was cancelled. | 1. User pressed Cancel. 2. App shutdown. 3. ASP.NET `RequestAborted`. | Catch `OperationCanceledException` when `token.IsCancellationRequested` and treat it as normal, not an error. | Don't log cancellations as errors. |
| **HttpRequestException** "No such host is known. (api.example.com:443)" | DNS failed. | Offline, typo, VPN/DNS. | Show "You're offline" and retry later. | Check `NetworkInterface.GetIsNetworkAvailable()` only as a hint. |
| **HttpRequestException** "The SSL connection could not be established, see inner exception." → "The remote certificate is invalid according to the validation procedure" | TLS validation failed. | 1. Corporate proxy / AV HTTPS scanning. 2. Self-signed dev cert. 3. Clock wrong. | For dev, `dotnet dev-certs https --trust`. Never ship `ServerCertificateCustomValidationCallback = (_,_,_,_) => true`. | See [[Secure Coding Quick Checks by Stack]]. |
| **HttpRequestException** "Response status code does not indicate success: 401 (Unauthorized)." | `EnsureSuccessStatusCode()` threw. | Expired token, wrong key, missing header. | Check `response.StatusCode` before throwing and handle 401/403/429 on purpose. Read `Retry-After` on 429. | Typed client per API. |
| **SocketException** "Only one usage of each socket address (protocol/network address/port) is normally permitted." | Socket/port exhaustion. | `new HttpClient()` per request in a loop. | One long-lived `HttpClient` or `IHttpClientFactory`. | `services.AddHttpClient<MyApi>()`. |
| **Hang, no exception** (UI freezes or ASP.NET request never returns) | Sync-over-async deadlock. | `.Result` / `.Wait()` / `.GetAwaiter().GetResult()` on the UI thread on a method that awaits without `ConfigureAwait(false)`. | `await` all the way up. In libraries add `ConfigureAwait(false)`. | Analyzers: VSTHRD002 (Microsoft.VisualStudio.Threading.Analyzers). See [[Concurrency Models - .NET, TypeScript, Python and Luau]]. |
| **AggregateException** "One or more errors occurred. (X)" | `.Wait()`/`.Result` wraps exceptions. | Blocking on tasks. | `await` (it unwraps); or inspect `.InnerExceptions`. | Same as above. |
| **UnobservedTaskException** (silent, or crash on old .NET Framework config) | A faulted task was never awaited. | Fire-and-forget. | Hook `TaskScheduler.UnobservedTaskException` to log; fix the fire-and-forget. | CS4014 as error. |

Not run — check before use.
```csharp
try
{
    using var cts = CancellationTokenSource.CreateLinkedTokenSource(userToken);
    cts.CancelAfter(TimeSpan.FromSeconds(30));
    var json = await http.GetStringAsync(url, cts.Token);
}
catch (OperationCanceledException) when (userToken.IsCancellationRequested)
{
    // User pressed Cancel: not an error.
}
catch (OperationCanceledException)
{
    // Our 30 s timeout fired: show "server took too long", maybe retry.
}
catch (HttpRequestException ex)
{
    // DNS, TLS, refused connection, or non-success status (ex.StatusCode).
}
```

---

## 7. Dependency injection

Microsoft.Extensions.DependencyInjection messages. See [[MVVM and Dependency Injection]] and [[Composition Roots and Dependency Injection Design]].

| Text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **InvalidOperationException** "Unable to resolve service for type 'IFoo' while attempting to activate 'Bar'." | `Bar` needs `IFoo` in its constructor and nothing registered `IFoo`. | 1. Forgot `services.AddSingleton<IFoo, Foo>()`. 2. Registered the concrete `Foo` but asked for `IFoo`. 3. Registered in a different `ServiceCollection` (two hosts). 4. Constructor wants `string`/`int` (primitives can't be resolved). | Register it. For primitives, wrap in an options class (`IOptions<FooOptions>`). | `new ServiceProviderOptions { ValidateOnBuild = true, ValidateScopes = true }` so it fails at startup, not on first click. |
| **InvalidOperationException** "No service for type 'X' has been registered." | `GetRequiredService<X>()` on a missing registration. | Same as above, from a manual lookup. | Register it, or use `GetService<X>()` if optional. | Avoid service-locator calls outside the composition root. |
| **InvalidOperationException** "Cannot consume scoped service 'AppDbContext' from singleton 'ReportService'." | Captive dependency: a singleton holds a scoped object forever. | 1. Singleton view model/service injecting `DbContext`. 2. Hosted service (`BackgroundService` is singleton) injecting scoped services. | Inject `IServiceScopeFactory` (or `IDbContextFactory<T>`) and create a scope per unit of work. | `ValidateScopes = true` (on by default in Development for ASP.NET). |
| **InvalidOperationException** "Cannot resolve scoped service 'X' from root provider." | Scoped service taken from the root container. | `app.Services.GetRequiredService<AppDbContext>()` at startup. | `using var scope = app.Services.CreateScope(); scope.ServiceProvider.GetRequiredService<AppDbContext>()`. | Same. |
| **InvalidOperationException** "A circular dependency was detected for the service of type 'A'. A -> B -> A" | Two services need each other. | Design tangle (e.g. navigation service ↔ shell view model). | Break it: extract a third service, use an event/messenger, or inject `Lazy<T>`/factory. | Keep dependencies pointing one way. |
| **AggregateException** "Some services are not able to be constructed (Error while validating the service descriptor 'ServiceType: X …': Unable to resolve service for type 'Y' …)" | `ValidateOnBuild` found problems. Good: it failed early. | Any of the above. | Read each inner message. | Keep validation on. |
| **InvalidOperationException** "Multiple constructors accepting all given argument types have been found in type 'X'. There should only be one applicable constructor." | Ambiguous constructors. | Two public constructors with resolvable parameters. | Keep one public constructor, or mark the one to use with `[ActivatorUtilitiesConstructor]`. | One public constructor per service. |
| **OptionsValidationException** "DataAnnotation validation failed for 'ApiOptions' members: 'BaseUrl' with the error: 'The BaseUrl field is required.'" | Options validation working as designed. | Config value missing. | Add it to `appsettings.json`/user-secrets/env. | `.ValidateDataAnnotations().ValidateOnStart()`. |

Not run — check before use.
```csharp
var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddSingleton<IFoo, Foo>();
builder.Services.AddOptions<ApiOptions>()
    .Bind(builder.Configuration.GetSection("Api"))
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.ConfigureContainer(new DefaultServiceProviderFactory(new ServiceProviderOptions
{
    ValidateOnBuild = true,
    ValidateScopes = true,
}));
using var host = builder.Build(); // throws here if a registration is missing
```

---

## 8. EF Core

See [[Schema Design Indexes and Migrations]] and [[Integration Tests with SQLite and Testcontainers]].

| Text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| "The instance of entity type 'User' cannot be tracked because another instance with the same key value for {'Id'} is already being tracked." | Two objects with the same key in one context. | 1. `Update(newObjectFromUi)` after loading the same row. 2. Long-lived context (singleton or one per window). 3. Attaching a DTO-mapped entity. | Load and modify the tracked entity, or use `AsNoTracking()` for reads, or `context.Entry(existing).CurrentValues.SetValues(dto)`. | Short-lived contexts: one per operation via `IDbContextFactory<T>` in desktop apps. |
| "A second operation was started on this context instance before a previous operation completed. This is usually caused by different threads concurrently using the same instance of DbContext." | DbContext isn't thread-safe. | 1. Missing `await` on an EF call. 2. Shared context in a singleton. 3. `Task.WhenAll` on queries from one context. 4. WPF: two async event handlers using the same context. | `await` every call; one context per operation (`IDbContextFactory`). | Never register DbContext as singleton. |
| "Cannot access a disposed context instance. A common cause of this error is disposing a context instance that was resolved from dependency injection and then later trying to use the same context instance elsewhere in your application." | Context used after its scope ended. | 1. `async void` method continuing after the request. 2. Returning `IQueryable` out of a `using`. 3. Fire-and-forget background work using a request context. | Materialise with `ToListAsync()` inside the scope; create a new scope in background work. | Return lists/DTOs, not `IQueryable`, from repositories. |
| "The entity type 'X' requires a primary key to be defined. If you intended to use a keyless entity type, call 'HasNoKey' in 'OnModelCreating'." | No key found by convention. | Property not named `Id`/`XId`, or not public with getter/setter. | Rename, add `[Key]`, or `HasKey(...)`; for views, `HasNoKey()`. | Use `Id` convention. |
| "Your startup project 'X' doesn't reference Microsoft.EntityFrameworkCore.Design. This package is required for the Entity Framework Core Tools to work." | `dotnet ef` needs the Design package in the startup project. | Design package only in the data project. | `dotnet add X package Microsoft.EntityFrameworkCore.Design`, or pass `--startup-project`. | Document the migration command in the README. |
| "Could not execute because the specified command or file was not found." (for `dotnet ef`) | The `dotnet-ef` tool isn't installed. | New machine. | `dotnet tool install --global dotnet-ef` or a local tool manifest (`dotnet new tool-manifest; dotnet tool install dotnet-ef`). | Local tool manifest committed to the repo. |
| "Unable to create a 'DbContext' of type 'AppDbContext'. The exception 'Unable to resolve service for type DbContextOptions…' was thrown while attempting to create an instance." | Design-time tools can't build your context. | 1. Desktop app without a generic host. 2. Connection string from runtime-only config. | Add an `IDesignTimeDbContextFactory<AppDbContext>` that builds options directly. | Keep one for desktop apps. |
| "An error was generated for warning 'Microsoft.EntityFrameworkCore.Migrations.PendingModelChangesWarning': The model for context 'AppDbContext' has pending changes. Add a new migration before updating the database." | EF Core 9+ throws on `Migrate()` when the model differs from the last migration. | 1. Forgot `dotnet ef migrations add`. 2. Non-deterministic seed data (`DateTime.Now`, `Guid.NewGuid()` in `HasData`). | Add the migration; make seed values constant. | Run `dotnet ef migrations has-pending-model-changes` in CI (EF 8+). |
| "SQLite Error 1: 'no such table: Users'." | Database exists but schema doesn't. | 1. `Migrate()`/`EnsureCreated()` never called. 2. Relative connection string pointing at a different `.db` file (working directory differs when launched from shortcut/startup). | Call `db.Database.Migrate()` at startup; use an absolute path under `%LocalAppData%`. | Don't mix `EnsureCreated` and migrations. |
| "Microsoft.Data.SqlClient.SqlException: A connection was successfully established with the server, but then an error occurred during the login process. (provider: SSL Provider, error: 0 - The certificate chain was issued by an authority that is not trusted.)" | SqlClient 4+ encrypts by default. | Local SQL Server with a self-signed cert. | Dev only: `TrustServerCertificate=True` in the connection string. Prod: install a proper cert. | Keep dev and prod connection strings separate. |
| **DbUpdateConcurrencyException** "The database operation was expected to affect 1 row(s), but actually affected 0 row(s); data may have been modified or deleted since entities were loaded." | Optimistic concurrency check failed, or the row is gone. | 1. Another user/process edited it. 2. Updating an entity whose key doesn't exist. | Reload and merge, or tell the user. | Add a `[Timestamp]`/rowversion column where it matters. |
| **DbUpdateException** "An error occurred while saving the entity changes. See the inner exception for details." → "SQLite Error 19: 'UNIQUE constraint failed: Users.Email'." | Database constraint rejected the write. | Duplicate, FK missing, NOT NULL. | Read the inner exception; validate before save; catch and map to a friendly message. | Unique indexes plus app-level checks. |

---

## 9. Native loading, architecture and assembly binding

See [[Native Interop - P-Invoke, C++ and Native AOT]] and [[Windows on ARM64 for Desktop Apps]].

| Exception / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **BadImageFormatException** "An attempt was made to load a program with an incorrect format. (0x8007000B)" | The process and the DLL have different architectures, or the file isn't a valid .NET/native image. | 1. x64 process loading an x86 native DLL (or the reverse). 2. ARM64 process loading x64-only native DLL. 3. AnyCPU app with "Prefer 32-bit". 4. Loading a .NET Framework mixed-mode DLL in .NET. 5. Test runner architecture differs (VS Test → Processor Architecture). | Set `<PlatformTarget>x64</PlatformTarget>` or `<RuntimeIdentifier>win-x64</RuntimeIdentifier>`; ship native DLLs per RID under `runtimes/win-x64/native/`. Check a DLL with `dumpbin /headers x.dll \| findstr machine`. | Build per-RID packages (`win-x64`, `win-arm64`). |
| **DllNotFoundException** "Unable to load DLL 'foo.dll' or one of its dependencies: The specified module could not be found. (0x8007007E)" | Windows loader couldn't find the DLL or one of its own dependencies. | 1. DLL not copied to output (`CopyToOutputDirectory`). 2. Its dependency missing, often the VC++ runtime (`VCRUNTIME140.dll`, `MSVCP140.dll`). 3. Wrong architecture folder. 4. Single-file without native extraction (§10). | Copy it (`<None Include="native\foo.dll" CopyToOutputDirectory="PreserveNewest" />`); install/bundle the VC++ Redistributable; use `NativeLibrary.SetDllImportResolver` for custom paths. Check dependencies with `dumpbin /dependents` or the Dependencies tool. | Test the published output on a clean VM / Windows Sandbox. |
| **"The code execution cannot proceed because VCRUNTIME140.dll was not found. Reinstalling the program may fix this problem."** (Windows dialog) | A native component needs the Microsoft Visual C++ Redistributable. | Native library built with MSVC dynamic CRT. | Install the VC++ 2015–2022 redist in your installer, or app-local deploy the CRT DLLs (allowed by Microsoft's redist rules; **unverified** for your exact case). | Build native parts with static CRT (`/MT`) if you own them. |
| **EntryPointNotFoundException** "Unable to find an entry point named 'X' in DLL 'y'." | DLL loaded but the function name doesn't match. | 1. C++ name mangling (missing `extern "C"`). 2. A/W suffix (`MessageBoxW`). 3. Wrong DLL version. | `extern "C" __declspec(dllexport)`; set `EntryPoint = "MessageBoxW"` or `CharSet`. Check exports with `dumpbin /exports`. | Use `LibraryImport` source generator (.NET 7+). |
| **FileNotFoundException** "Could not load file or assembly 'X, Version=1.2.0.0, Culture=neutral, PublicKeyToken=…'. The system cannot find the file specified." | A managed dependency is missing at runtime. | 1. Plugin loaded from a folder without its dependencies. 2. Package referenced by a library but not copied (old `packages.config`). 3. Trimmed away (§4). | Ensure `deps.json` lists it; for plugins use `AssemblyLoadContext` with `AssemblyDependencyResolver`. | Plugins: see [[Plugin and Extension Architectures]]. |
| **FileLoadException** "Could not load file or assembly 'X, Version=…'. The located assembly's manifest definition does not match the assembly reference. (0x80131040)" | Found the file but the version differs. | 1. Two projects referencing different versions, the lower one copied last. 2. .NET Framework missing binding redirects. 3. Plugin bringing its own copy of a shared assembly. | Align package versions; on .NET Framework set `<AutoGenerateBindingRedirects>true</AutoGenerateBindingRedirects>`; plugins: share contracts from the host's load context. | Central Package Management. |
| **FileLoadException** "… Operation did not complete successfully because the file contains a virus or potentially unwanted software. (0x800700E1)" | Defender blocked the file. | False positive on your build output. | See [[Antivirus False Positives]] and [[Errors and Fixes - Git, CI and Windows Packaging]]. | Sign builds; submit FPs. |
| **COMException** "Class not registered (0x80040154 (REGDB_E_CLASSNOTREG))" | COM class missing, or registered only for the other bitness. | 1. 32-bit COM component in a 64-bit process. 2. WinUI unpackaged app without the runtime (see WPF/WinUI note). | Match bitness; register the component; for WinUI see [[Errors and Fixes - WPF and WinUI]]. | Avoid 32-bit COM dependencies. |

---

## 10. Single-file and self-contained publish

| Symptom / text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| App works in `dotnet run`, fails after `PublishSingleFile` with **DllNotFoundException** for a native DLL | Native libraries aren't loaded from inside the bundle by default. | SQLite (`e_sqlite3.dll`), image libs, WebView2 loader. | `<IncludeNativeLibrariesForSelfExtract>true</IncludeNativeLibrariesForSelfExtract>` (extracts to a temp folder), or leave native DLLs beside the exe. | Test the published exe, not the debug build. |
| Files not found next to the exe (**FileNotFoundException** for `appsettings.json`, images) | Relative paths resolve against the current directory, not the exe folder. | Launched from Startup, a shortcut, or the Run key: current dir is `C:\Windows\System32`. | `Path.Combine(AppContext.BaseDirectory, "appsettings.json")`. | Never rely on `Environment.CurrentDirectory`. |
| **IL3000 / IL3001 / IL3002** single-file analyzer warnings | APIs that behave differently in single-file. | `Assembly.Location`, `Assembly.CodeBase`, `GetFile`. | `AppContext.BaseDirectory`; embed resources instead of reading the DLL. | `<EnableSingleFileAnalyzer>true</EnableSingleFileAnalyzer>` (on with PublishSingleFile). |
| Extraction errors or slow first start; "Failure extracting contents of the application bundle." (**unverified** exact text) | Self-extract to `%TEMP%\.net\<app>\` failed or is slow. | 1. Temp cleaned or no write access. 2. AV scanning extracted files. | Set `DOTNET_BUNDLE_EXTRACT_BASE_DIR` to a writable folder, or avoid extraction (keep native DLLs outside). | Prefer no self-extract. |
| Huge exe (70–150 MB) | Self-contained includes the runtime. | WPF/WinForms can't be trimmed. | `<EnableCompressionInSingleFile>true</EnableCompressionInSingleFile>` (slower start), or framework-dependent + runtime installer. | Pick a strategy early: [[Packaging and Installers]], [[Performance and Startup Time for Desktop Apps]]. |
| **Antivirus flags** the single-file exe | Self-extracting, unsigned exes look like droppers. | New unsigned binary, compressed bundle. | Sign it; avoid compression; submit to vendors. | [[Code Signing and SmartScreen]], [[Antivirus False Positives]]. |
| ARM64 users get emulated x64 or "This app can't run on your PC" | Wrong RID for the device. | Only `win-x64` (works under emulation) or only `win-arm64` shipped to x64 users. | Publish both `win-x64` and `win-arm64`, and pick by `RuntimeInformation.OSArchitecture` in the downloader. | [[Windows on ARM64 for Desktop Apps]]. |

Not run — check before use.
```xml
<!-- Properties/PublishProfiles/win-x64.pubxml (or in the csproj) -->
<PropertyGroup>
  <RuntimeIdentifier>win-x64</RuntimeIdentifier>
  <SelfContained>true</SelfContained>
  <PublishSingleFile>true</PublishSingleFile>
  <IncludeNativeLibrariesForSelfExtract>true</IncludeNativeLibrariesForSelfExtract>
  <PublishReadyToRun>true</PublishReadyToRun>
  <DebugType>embedded</DebugType>
</PropertyGroup>
```

Not run — check before use.
```powershell
dotnet publish .\src\MyApp\MyApp.csproj -c Release -p:PublishProfile=win-x64
# Then test on a clean machine or Windows Sandbox, from a different working directory:
Set-Location C:\; & "C:\path\to\publish\MyApp.exe"
```

## 11. More errors (added 2026-11-28)

Same format as above. Written from knowledge and the Microsoft error references; message wording can differ slightly by SDK version, so search by code.

### More C# compiler errors and analyser warnings

| Code / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **CS0104** "'Timer' is an ambiguous reference between 'System.Threading.Timer' and 'System.Windows.Forms.Timer'" | Two imported namespaces define the same type name. | 1. `UseWPF` + `UseWindowsForms` (tray icon) with implicit usings. 2. `Path`/`Shape` in WPF vs `System.IO.Path`. 3. `Application` in WPF vs WinForms. | Fully qualify, or add a `using Timer = System.Threading.Timer;` alias. | In tray apps that pull WinForms in for `NotifyIcon`, add `<Using Remove="System.Windows.Forms" />` and alias what you need. |
| **CS0120** "An object reference is required for the non-static field, method, or property 'X'" | You called an instance member from a static context. | 1. Calling an instance method from `static void Main` or a static helper. 2. Event handler wired in a static constructor. | Create/inject an instance, or make the member `static` if it holds no state. | Keep static only for pure helpers; everything stateful goes through DI. |
| **CS0165** "Use of unassigned local variable 'x'" | A path exists where the local is read before it is set. | 1. Set only inside `if`/`try`. 2. `out` var used after a `Try…` that wasn't called on every path. | Initialise at declaration, or restructure so every path assigns. | Prefer expressions (`var x = cond ? a : b;`, `switch` expressions). |
| **CS0518** "Predefined type 'System.Runtime.CompilerServices.IsExternalInit' is not defined or imported" | `init`/records used while targeting an old framework. | 1. `netstandard2.0` or `net48` library with `LangVersion latest`. | Add the PolySharp package, or a one-line `namespace System.Runtime.CompilerServices { internal static class IsExternalInit; }`. | Multi-target `net10.0;netstandard2.0` only when you really need the old target. |
| **CS0656** "Missing compiler required member 'System.Runtime.CompilerServices.RequiredMemberAttribute..ctor'" | `required` members on a framework that lacks the attributes. | Same as CS0518 (also needs `SetsRequiredMembersAttribute`, `CompilerFeatureRequiredAttribute`). | PolySharp, or target .NET 7+. | As above. |
| **CS0535** "'ClipboardHistoryService' does not implement interface member 'IClipboardHistoryService.ClearAsync(CancellationToken)'" | The class is missing a member the interface declares. | 1. Interface changed, implementation not updated. 2. Signature differs (missing `CancellationToken`, different return type). | Implement it (Ctrl+. → Implement interface). | Keep interfaces small; let the IDE generate stubs. |
| **CS1503** "Argument 1: cannot convert from 'string' to 'System.ReadOnlySpan<char>'" (or any two types) | Wrong argument type for the chosen overload. | 1. AI-written code calling an overload that doesn't exist in your version. 2. `int` vs `long`, `double` vs `float`. 3. Missing `.AsSpan()`/`.ToArray()`. | Hover the method to see real overloads; convert explicitly. | Check suggested APIs in the .NET API browser before accepting them. |
| **CS1591** "Missing XML comment for publicly visible type or member 'X'" | `GenerateDocumentationFile` is on and a public member has no `///` doc. | 1. Turned on doc generation (needed for IDE0005 on build) in a project with many public types. | Add `<NoWarn>$(NoWarn);CS1591</NoWarn>` to test and app projects; document only public library APIs. | Set it once in `Directory.Build.props` per project type. |
| **CS8981** "The type name 'xyz' only contains lower-cased ascii characters. Such names may become reserved for the language." | A type is named all-lowercase. | 1. Generated or AI-written `class config`. | Rename to PascalCase. | Naming rules in `.editorconfig` ([[Coding Conventions - CSharp, TypeScript and Luau]]). |
| **CS9113** "Parameter 'logger' is unread." | A primary-constructor parameter is never used. | 1. Injected a dependency then removed the code that used it. | Remove the parameter, or use it. | Treat as a hint that DI registrations can be trimmed. |
| **CS9124** "Parameter 'x' is captured into the state of the enclosing type and its value is also used to initialize a field, property, or event." | A primary-constructor parameter is both stored in a field and captured, giving two copies that can drift. | 1. `private readonly ILogger _log = log;` plus using `log` directly elsewhere. | Use either the field or the parameter, not both. | Pick one style for primary constructors and stick to it. |
| **IDE0005** "Using directive is unnecessary" (not reported on build) | Code-style rules only run on build when doc generation is on. | 1. `EnforceCodeStyleInBuild=true` without `GenerateDocumentationFile=true`. | Set `<GenerateDocumentationFile>true</GenerateDocumentationFile>` (and suppress CS1591 if needed). | Put both in `Directory.Build.props`; this is the fix noted in [[AI Build Kit MOC]]. |
| **CA1848** "For improved performance, use the LoggerMessage delegates instead of calling 'LoggerExtensions.LogInformation(...)'" / **CA2254** "The logging message template should not vary between calls" | Logging with interpolated strings or extension methods. | 1. `_log.LogInformation($"Applied {value}")`. | Use a template (`"Applied {Value}"`, value) or `[LoggerMessage]` source generation. | See the C# cookbook's "Source-generated log messages" recipe. |
| **SYSLIB0011** "'BinaryFormatter.Serialize(Stream, object)' is obsolete: 'BinaryFormatter serialization is obsolete and should not be used.'" — and at run time on .NET 9+: `PlatformNotSupportedException: BinaryFormatter serialization and deserialization have been removed.` | BinaryFormatter is removed from .NET 9+. | 1. Old settings or clipboard code. 2. Old library depending on it. | Move to `System.Text.Json` (with a one-off migration of old files), or `MessagePack` for binary. | Never deserialise untrusted data with type-embedding formats. |
| **SYSLIB0014** "'WebRequest.Create(string)' is obsolete: 'WebRequest, HttpWebRequest, ServicePoint, and WebClient are obsolete. Use HttpClient instead.'" | Legacy HTTP API. | 1. Copied 2015 sample code. | Use `HttpClient` via `IHttpClientFactory`. | Ban the old types with BannedApiAnalyzers. |

### More SDK, MSBuild and NuGet errors

| Code / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **NETSDK1005** "Assets file '...\obj\project.assets.json' doesn't have a target for 'net10.0-windows'. Ensure that restore has run and that you have included 'net10.0-windows' in the TargetFrameworks for your project." | The restore output doesn't match the current target framework. | 1. Changed `TargetFramework` without restoring. 2. Restore ran with different properties (CI `-p:` flags). | `dotnet restore`, or delete `obj/` and rebuild. | Pass the same `-p:` properties to restore and build, or build without `--no-restore`. |
| **NETSDK1013** "The TargetFramework value 'net10' was not recognized. It may be misspelled." | Invalid TFM string. | 1. `net10` instead of `net10.0`. 2. `net10.0-windows10` without a full version. | Use `net10.0`, `net10.0-windows`, or `net10.0-windows10.0.19041.0`. | Copy TFMs from the template. |
| **NETSDK1032** "The RuntimeIdentifier platform 'win-x64' and the PlatformTarget 'x86' must be compatible." | RID and `PlatformTarget` disagree. | 1. Old `<PlatformTarget>x86</PlatformTarget>` left in the csproj. | Remove `PlatformTarget` and let the RID decide. | Set only `RuntimeIdentifier(s)` in modern projects. |
| **NETSDK1064** "Package X, version Y was not found. It might have been deleted since NuGet restore. Otherwise, NuGet restore might have only partially completed, which might have been due to maximum path length restrictions." | The package cache doesn't hold what the assets file says. | 1. Cleared `%USERPROFILE%\.nuget\packages` mid-build. 2. Long paths on Windows. 3. Antivirus quarantined a file. | `dotnet nuget locals all --clear` then `dotnet restore`; enable long paths (`LongPathsEnabled=1`). | Don't share package folders between machines; keep repos near the drive root. |
| **NETSDK1137** "It is no longer necessary to use the Microsoft.NET.Sdk.WindowsDesktop SDK. Consider changing the Sdk attribute of the root Project element to 'Microsoft.NET.Sdk'." | Old SDK name in a WPF/WinForms csproj. | 1. Project upgraded from .NET Core 3.x. | `<Project Sdk="Microsoft.NET.Sdk">` plus `<UseWPF>true</UseWPF>`. | Use the template's csproj. |
| **NETSDK1138** "The target framework 'net6.0' is out of support and will not receive security updates in the future." | Targeting an end-of-life .NET. | 1. Old project. 2. .NET 8 and .NET 9 reached end of support on 2026-11-10, so newer SDKs may start warning for them (**unverified** when). | Retarget to `net10.0`. | Track support dates in [[Release Readiness Checklist - Any App]]. |
| **NETSDK1194** "The --output option isn't supported when building a solution. Specifying a solution-level output path results in all projects copying outputs to the same directory, which can lead to inconsistent builds." | `dotnet build/publish -o` on a `.sln`/`.slnx`. | 1. CI script publishing the whole solution. | Publish the single app project: `dotnet publish src/App/App.csproj -o out`. | Name the project in every publish command. |
| **MSB3073** "The command "..." exited with code 1." | A `<Exec>` task or pre/post-build event failed. | 1. Post-build `xcopy`/`signtool` failed. 2. Path with spaces not quoted. 3. Tool missing on CI. | Run the command by hand to see its real error; quote paths with `&quot;`. | Prefer MSBuild tasks (`Copy`) over shell commands. |
| **MSB3245** "Could not resolve this reference. Could not locate the assembly "VendorSdk". Check to make sure the assembly exists on disk." | A `<Reference HintPath>` points to a missing DLL. | 1. Vendor DLL only on your machine. 2. Wrong relative path after moving the project. | Commit the DLL under `lib/` (if licensed) or package it as a local NuGet. | Avoid raw `<Reference>`; use packages. |
| **MSB4018** "The "GenerateResource" task failed unexpectedly." (or any task name) | An MSBuild task crashed. | 1. `.resx` with a type the build can't load. 2. File locked. 3. Bug in an old SDK. | Read the inner exception in the log (`-v:d` or `-bl` then open in MSBuild Structured Log Viewer). | Keep build logs (`dotnet build -bl`) in CI artefacts. |
| **NU1701** "Package 'X 1.0.0' was restored using '.NETFramework,Version=v4.6.1' instead of the project target framework 'net10.0'. This package may not be fully compatible with your project." | NuGet fell back to a .NET Framework build of the package. | 1. Old package with no .NET Standard/.NET target. | Find a modern alternative or a newer version; test the code path. | Check "Frameworks" on nuget.org before adding a package. |
| **NU1507** "There are 2 package sources defined in your configuration. When using central package management, please map your package sources with package source mapping or specify a single package source." | CPM plus several feeds without source mapping (dependency-confusion risk). | 1. A private feed added next to nuget.org. | Add `<packageSourceMapping>` in `nuget.config`. | See [[Dependency and Supply-Chain Hygiene]]. |
| **NU1901 / NU1902 / NU1903 / NU1904** "Package 'X' 1.2.3 has a known low / moderate / high / critical severity vulnerability, https://github.com/advisories/GHSA-..." | NuGet Audit found an advisory. | 1. Old direct dependency. 2. Transitive dependency (audited by default from SDK 9). | Upgrade the package, or pin the transitive one directly / in `Directory.Packages.props`. | `<WarningsAsErrors>NU1903;NU1904</WarningsAsErrors>` in CI. |
| **NU5104** "A stable release of a package should not have a prerelease dependency. Either modify the version spec of dependency "X [1.0.0-beta, )" or update the version field in the nuspec." | `dotnet pack` of a stable version that depends on a preview. | 1. Packing a shared library that references a preview package. | Release the dependency as stable, or ship your package as prerelease. | Keep preview dependencies out of release branches. |

### More runtime exceptions

| Code / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **InvalidOperationException** "JsonTypeInfo metadata for type 'X' was not provided by TypeInfoResolver of type 'AppJson'. If using source generation, ensure that all root types passed to the serializer have been annotated with 'JsonSerializableAttribute', along with any types that might be serialized polymorphically." | Source-gen context doesn't know the type. | 1. New DTO not added to the context. 2. `List<T>` serialised directly but only `T` registered. | Add `[JsonSerializable(typeof(List<T>))]`. | Unit test that round-trips every persisted type. |
| **AuthenticationTagMismatchException** "The computed authentication tag did not match the input authentication tag." | AES-GCM decryption failed integrity check. | 1. Wrong key (wrong master password, wrong KDF parameters). 2. Wrong associated data. 3. File corrupted or tampered. | Treat as "wrong password or damaged file"; never return partial plaintext. | Store KDF params and a format version with the ciphertext. |
| **CryptographicException** "Key not valid for use in specified state." | DPAPI data protected for another user or machine. | 1. Settings file copied to a new PC or restored from backup. 2. `DataProtectionScope.CurrentUser` data read by a service account. | Catch it, discard the protected blob, ask the user to sign in again. | Never put DPAPI blobs in roaming/synced folders. |
| **InvalidOperationException** "Synchronous operations are disallowed. Call ReadAsync or set AllowSynchronousIO to true instead." | ASP.NET Core blocked sync I/O on the request body. | 1. `new StreamReader(Request.Body).ReadToEnd()`. 2. Old XML serializer. | Use `ReadToEndAsync` / `ReadFromJsonAsync`. | Async all the way in endpoints. |
| **IOException** "The configured user limit (128) on the number of inotify instances has been reached, or the per-process limit on the number of open file descriptors has been reached." | Linux container ran out of file watchers. | 1. `reloadOnChange: true` config in many processes. 2. `FileSystemWatcher` per request. | Set `DOTNET_USE_POLLING_FILE_WATCHER=1` or disable reload in containers. | Use `WebApplication.CreateSlimBuilder` and immutable config in Docker images. |

---

## Worked example

**Situation:** after upgrading an example WPF desktop app (with a WinForms `NotifyIcon` tray icon) from `net8.0-windows` to `net10.0-windows` and adding `<GenerateDocumentationFile>true</GenerateDocumentationFile>` so IDE0005 runs on build, CI fails with 212 errors.

1. **Get the first error, not the last.** Run `dotnet build -bl:build.binlog 2>&1 | Select-String -Pattern 'error' | Select-Object -First 5`. The first is **NETSDK1005** (assets file has no target for `net10.0-windows`): CI ran `dotnet restore` from a cached step with the old TFM.
2. **Fix the cascade root.** Clear the CI cache key (include the TFM and `Directory.Packages.props` hash in it) and rebuild. 212 errors drop to 187 warnings-as-errors.
3. **Group the rest by code.** `dotnet build 2>&1 | Select-String -Pattern '(CS|CA|IDE|NU|SYSLIB)\d{4}' -AllMatches | ForEach-Object { $_.Matches.Value } | Group-Object | Sort-Object Count -Descending`. Result: CS1591 ×160, CS0104 ×14, NU1903 ×1, SYSLIB0011 ×1.
4. **CS1591 ×160** — doc generation was only needed for IDE0005. Add `<NoWarn>$(NoWarn);CS1591</NoWarn>` to the app's `Directory.Build.props` (keep it on for the shared library).
5. **CS0104 ×14** — `Timer` and `Application` are ambiguous because the tray icon uses WinForms. Add `<Using Remove="System.Windows.Forms" />` and `global using WinForms = System.Windows.Forms;`.
6. **NU1903** — a transitive `System.Text.Json` with a high-severity advisory. Pin the patched version in `Directory.Packages.props`.
7. **SYSLIB0011** — old profile import uses `BinaryFormatter`, which throws on .NET 9+. Replace with a one-off importer that reads the old format field by field, then saves with System.Text.Json; ship it for one release, then delete it.
8. **Prove it.** Clean build with 0 warnings, run the tests, publish self-contained (`dotnet publish -c Release -r win-x64`) and launch the published exe from another folder — trimming or single-file problems only show there.
9. **Record it.** Any message not already here gets added using [[#How to add a new error]].

## What great looks like
Added 2026-12-01.

- [ ] The error code (`CS`, `NETSDK`, `MSB`, `NU`, `IL`, `SYSLIB`) was matched to an entry; for runtime errors, the innermost exception and its stack were read.
- [ ] Warnings treated as errors stay on; a fix never adds `<NoWarn>` without a written reason next to it.
- [ ] Package fixes use Central Package Management and keep transitive versions coherent; `dotnet list package --vulnerable` clean.
- [ ] Trimming/AOT fixes remove the warning at its source (source-gen JSON, `DynamicallyAccessedMembers`) rather than suppressing.
- [ ] DI errors fixed by correcting lifetimes, verified with `ValidateOnBuild` and `ValidateScopes` in Development.
- [ ] The fix is verified with a clean build (`dotnet clean`, delete `bin/obj` if needed) and the test suite.
- [ ] New errors found are added here with exact message, cause, fix and prevention.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Downgrading the SDK or target framework to silence an error | Loses fixes and support | Fix the actual incompatibility |
| `<NoWarn>` for nullable or trimming warnings | Real bugs ship | Annotate and fix; suppress narrowly with a justification |
| `.Result` / `.Wait()` to fix "async in constructor" | Deadlocks | Async factory methods or `IHostedService` startup |
| Registering everything as singleton to fix scope errors | Captured scoped services, data bleed | Correct lifetimes; `IServiceScopeFactory` in singletons |
| Adding a package reference for an API already in the BCL | Version conflicts | Check the framework first |
| Copying .NET Framework fixes (app.config binding redirects) to .NET 10 | Irrelevant | Modern SDK-style project fixes |
| Ignoring `NU1903`-style vulnerability warnings | Known vulnerable dependency ships | Upgrade or replace the package |

## Pitfalls
- **Fixing the last error instead of the first.** MSBuild prints cascades. CS0006 and many CS0246 errors vanish once the first restore or project error is fixed. Always scroll to the first error.
- **Suppressing nullable warnings with `!` everywhere.** It turns compile-time warnings into runtime `NullReferenceException`s. Use `!` only for EF navigations and test code.
- **Treating `TaskCanceledException` as "timeout".** It's both user-cancel and timeout. Check `IsCancellationRequested` on your token (see §6).
- **Registering DbContext or view models with the wrong lifetime.** Desktop apps have no request scope. Use `IDbContextFactory<T>` and create a context per operation.
- **Testing only `dotnet run`.** Single-file, trimming, self-contained and ARM64 problems only show in the published output, launched from another directory, on a clean machine.
- **"Fixing" BadImageFormatException by switching to x86.** It hides the problem and caps memory. Ship per-architecture native DLLs instead.
- **Disabling TLS validation to make an error go away.** Never in shipped code. See [[Secure Coding Quick Checks by Stack]].
- **Excluding whole drives from Defender to stop file locks.** Exclude only your own repo folder, and only on your dev machine.

## How to add a new error

Add an entry only **after the fix worked** on a real build or run. Use the table row format of the matching section:

```text
| **CODE** "exact message as printed, with your own names swapped for X/Y" | What it means in one line. | 1. Most common cause. 2. Next. 3. Rare. | The fix, with the exact property, command or code change. | How to stop it coming back (setting, analyser, test, CI check). |
```

- **Where:** CS codes → §1 (or §11 if §1's tables are long), NETSDK/MSB → §2, NU → §3, IL → §4, exceptions → §5–§10 by area. WPF/WinUI XAML errors go in [[Errors and Fixes - WPF and WinUI]]; signing, MSIX and CI errors in [[Errors and Fixes - Git, CI and Windows Packaging]].
- **Search first** (`Ctrl+F` the code) so you add a cause to an existing row rather than a duplicate row.
- Quote the English message; replace user names, paths and secrets with placeholders.
- If the fix is a guess or only worked once, add it under [[#Unverified / changes fast]] instead.
- Bump the entry count in `summary` and in [[AI Build Kit MOC]].

## FAQ

**The build shows hundreds of errors — where do I start?** The first one in the log. Restore, SDK and project errors (NETSDK, NU, MSB) cause cascades of CS0246/CS0006; fix those and most CS errors vanish.

**How do I see the full detail behind an MSBuild failure?** Build with `-bl` and open `msbuild.binlog` in MSBuild Structured Log Viewer (https://msbuildlog.com/). It shows every property, target and task input.

**Is it OK to suppress a warning with `NoWarn`?** Yes for noise you've decided against project-wide (CS1591 in an app). No for nullable, trimming (IL2xxx/IL3xxx) or vulnerability (NU190x) warnings — those are real bugs or risks.

**Why does it work in Debug but crash when published?** Publish adds trimming, single-file, ReadyToRun or self-contained changes. Run the published output from another folder; see §4 and §10.

**What does "The process cannot access the file" mean at build time?** MSB3027/MSB3021: the app, a test host or `VBCSCompiler` still holds the DLL. Close the app; `dotnet build-server shutdown` releases compiler servers.

**How do I find which package brings in a vulnerable transitive dependency?** `dotnet list package --vulnerable --include-transitive`, then `dotnet nuget why <project> <package>` (SDK 8.0.4xx+) to see the chain.

**Should I target .NET 8 for wider compatibility?** No for new work in 2026-11: .NET 8 left support on 2026-11-10. Target .NET 10 (LTS) and ship self-contained so users don't need a runtime.

**An AI suggested an API that gives CS1061 — is my SDK old?** Usually the API doesn't exist at all. Check the .NET API browser and the "Applies to" table before upgrading anything.

## Unverified / changes fast
- Exact message wording changes between SDK versions (8, 9, 10). Codes are stable; text is not. Search by code first.
- NuGet Audit defaults (direct vs transitive, which severities warn) changed across SDK 8.0.100–9.0.100 and may change again. **Unverified** for SDK 10.
- WinUI 3 trimming/AOT support level in the current Windows App SDK is **unverified**.
- The single-file extraction failure text in §10 is **unverified**.
- PolySharp coverage of every new language feature on netstandard2.0 is **unverified**.
- VC++ runtime app-local deployment rules: check Microsoft's current redistribution terms before relying on it.
- §11 entries were written from knowledge on 2026-11-28, not reproduced; exact wording of NETSDK1194, NU1507 and the inotify message is **unverified**. Whether SDK 10 emits NETSDK1138 for `net8.0` after 2026-11-10 is **unverified**.

## Real-world references

- [[Official Documentation Directory]] — links to every Microsoft error reference.
- [[Postmortems - Supply Chain and Update Failures]] — why NU190x warnings matter.
- [[Reference Repos - Windows Desktop Apps]] — real `Directory.Build.props` setups that avoid many of these errors.
- C# compiler errors index — https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/compiler-messages/
- SDK errors (NETSDKxxxx) — https://learn.microsoft.com/en-us/dotnet/core/tools/sdk-errors/
- NuGet errors and warnings — https://learn.microsoft.com/en-us/nuget/reference/errors-and-warnings/
- Obsolete APIs (SYSLIB0xxx) — https://learn.microsoft.com/en-us/dotnet/fundamentals/syslib-diagnostics/obsoletions-overview
- MSBuild Structured Log Viewer — https://msbuildlog.com/

## Sources
- learn.microsoft.com C# compiler messages index: https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/compiler-messages/ (reference for CS codes; not fetched in this session, written from knowledge, 2026-11).
- NETSDK error list: https://learn.microsoft.com/en-us/dotnet/core/tools/sdk-errors/ (reference; not fetched, 2026-11).
- NuGet errors and warnings reference: https://learn.microsoft.com/en-us/nuget/reference/errors-and-warnings/ (reference; not fetched, 2026-11).
- Trim warnings: https://learn.microsoft.com/en-us/dotnet/core/deploying/trimming/trim-warnings/ and AOT warnings https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/ (reference; not fetched, 2026-11).
- global.json overview: https://learn.microsoft.com/en-us/dotnet/core/tools/global-json (reference; not fetched, 2026-11).
- EF Core 9 breaking changes (PendingModelChangesWarning): https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-9.0/breaking-changes (reference; not fetched, 2026-11).
- Single-file deployment: https://learn.microsoft.com/en-us/dotnet/core/deploying/single-file/overview (reference; not fetched, 2026-11).

## Related
- [[Errors and Fixes - WPF and WinUI]]
- [[Errors and Fixes - Git, CI and Windows Packaging]]
- [[Errors and Fixes - TypeScript, Node and Web Builds]]
- [[Errors and Fixes - Roblox and Luau]]
- [[Debugging Techniques]] · [[Bug Triage Repro and Crash Dumps]] · [[Profiling CPU and Memory]]
- [[Static Analysis and Nullable Reference Types]] · [[Modern CSharp Cheat Sheet]] · [[Coding Conventions - CSharp, TypeScript and Luau]]
- [[Concurrency Models - .NET, TypeScript, Python and Luau]] · [[Error Handling Result Types and Resilience]]
- [[MVVM and Dependency Injection]] · [[Composition Roots and Dependency Injection Design]]
- [[Native Interop - P-Invoke, C++ and Native AOT]] · [[Windows on ARM64 for Desktop Apps]]
- [[Packaging and Installers]] · [[Antivirus False Positives]] · [[Code Signing and SmartScreen]]
