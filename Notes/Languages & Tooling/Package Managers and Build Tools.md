---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, build-tools]
source: claude-chat
cssclasses: [sec-languages]
type: reference
summary: "Cheat sheet for every package manager and build tool in this vault (NuGet/MSBuild, npm, pnpm, Bun, Deno, cargo, uv, Go modules, vcpkg, Conan, Wally, Rokit): manifests, lockfiles, equivalent commands, CI caching, publishing and supply-chain settings."
use-when: ["setting up a new repo's build and dependency files", "translating a command from one ecosystem to another", "making CI restores locked and cached", "publishing a package to NuGet, npm, crates.io or PyPI", "hardening dependencies for a security app such as an authenticator or file encryptor"]
stack: [dotnet, msbuild, nuget, npm, pnpm, bun, deno, cargo, uv, go, cmake, vcpkg, conan, wally, rokit]
level: intermediate
verified: 2026-11-28
---

# Package Managers and Build Tools

One page that maps every ecosystem you touch: what the manifest and lockfile are called, which commands do the same job in each, how to cache and lock CI restores, how to publish, and how to keep the supply chain sane. Installers and MSIX are covered in [[Packaging and Installers]]. Update-channel security is in [[Secure Auto-Update and Supply-Chain Safety]]. Language-level setup is in each language note.

> [!summary] TL;DR
> - Every ecosystem has a **manifest + lockfile**. Commit the lockfile for apps and restore in **locked mode** in CI (`dotnet restore --locked-mode`, `npm ci`, `pnpm install --frozen-lockfile`, `cargo build --locked`, `uv sync --locked`).
> - .NET: `Directory.Build.props` + `Directory.Packages.props` (Central Package Management) + `global.json` remove most "works on my machine" problems.
> - JS: prefer **pnpm 11** (strict `node_modules`, shared store, a 1-day minimum release age by default). Know `npm ci` because it's everywhere. Vite 8 (Rolldown) is the default bundler.
> - Python: **uv** for everything. Rust: **cargo** workspaces. C++: **CMake presets + vcpkg manifest mode**. Roblox: **Rokit** for tools, **Wally** for packages, Rojo to build.
> - Supply chain: lockfiles, audit in CI, Dependabot or Renovate with a cool-down, trusted publishing (OIDC) instead of long-lived tokens, and an SBOM for anything you sell.
> - **Update 2026-11-28:** pnpm `latest` on npm is **12.23.0**. pnpm 12 only reads **`allowBuilds`** (the pnpm 10 `onlyBuiltDependencies` key is ignored and the install stops with `ERR_PNPM_IGNORED_BUILDS`). Node 26 no longer ships `corepack`, so install pnpm explicitly. Local tools seen: .NET SDK 10.0.404, uv 0.13.2 (0.13.7 reported as newest).

## Use this note when

- You start a repo and need the right build and dependency files on day one.
- You know the command in one ecosystem (`npm ci`) and need it in another (`dotnet restore --locked-mode`).
- CI is slow or non-reproducible, or a dependency update broke a release.
- You publish a library or CLI to a public registry.

Read instead: [[Packaging and Installers]] for installers, MSIX and winget manifests; [[Secure Auto-Update and Supply-Chain Safety]] for signed updates; [[Git and GitHub Workflow for a Solo Dev]] for the CI YAML around these commands; [[C++ for Apps - CMake, vcpkg and When to Use It]] for deeper CMake.

## Map of the ecosystems

| Ecosystem | Package manager | Manifest | Lockfile (commit it for apps) | Build tool | Registry |
|---|---|---|---|---|---|
| .NET | NuGet via `dotnet` | `*.csproj`, `Directory.Packages.props` | `packages.lock.json` (opt-in) | MSBuild (`dotnet build`) | nuget.org |
| JS/TS | npm | `package.json` | `package-lock.json` | Vite / tsc / Rolldown | npmjs.com |
| JS/TS | **pnpm** | `package.json`, `pnpm-workspace.yaml` | `pnpm-lock.yaml` | Vite / tsc | npmjs.com |
| JS/TS | Bun | `package.json` | `bun.lock` (text lockfile; older projects have binary `bun.lockb`, **unverified** which version switched) | `bun build` | npmjs.com |
| JS/TS | Deno | `deno.json` (+ `package.json` works) | `deno.lock` | `deno compile` / bundlers | JSR + npm |
| Rust | cargo | `Cargo.toml` | `Cargo.lock` | cargo | crates.io |
| Python | **uv** | `pyproject.toml` | `uv.lock` | uv build / hatchling | PyPI |
| Go | Go modules | `go.mod` | `go.sum` (checksums) | `go build` | proxy.golang.org |
| C/C++ | vcpkg (manifest mode) | `vcpkg.json` | baseline in `vcpkg.json` (+ `vcpkg-configuration.json`) | **CMake** (+ Ninja) or MSBuild `.vcxproj` | vcpkg registry |
| C/C++ | Conan 2 | `conanfile.py` / `conanfile.txt` | `conan.lock` | CMake via generated toolchain | ConanCenter |
| Roblox | Wally (+ Rojo for builds) | `wally.toml` | `wally.lock` | Rojo (see [[Roblox Dev Tooling]]) | wally.run |
| Roblox tools | **Rokit** (successor to Aftman/Foreman) | `rokit.toml` | - | - | GitHub releases |

Aftman still works but Rokit is the tool most Roblox templates now use for pinning Rojo, Wally, StyLua, Selene and Lune versions per project (**unverified** that Aftman is fully unmaintained). More in [[Luau Beyond Roblox - Lune and Standalone Tooling]].

## Command equivalence table

| Job | .NET | npm | pnpm | Bun | cargo | uv | Go |
|---|---|---|---|---|---|---|---|
| New project | `dotnet new console -n App` | `npm init -y` | `pnpm init` | `bun init` | `cargo new app` | `uv init app` | `go mod init example.com/app` |
| Add dependency | `dotnet package add Serilog` | `npm i zod` | `pnpm add zod` | `bun add zod` | `cargo add serde` | `uv add httpx` | `go get example.com/pkg@latest` |
| Add dev dependency | (test project reference) | `npm i -D vitest` | `pnpm add -D vitest` | `bun add -d vitest` | `cargo add --dev rstest` | `uv add --dev pytest` | (tool directive, see below) |
| Remove | `dotnet package remove Serilog` | `npm rm zod` | `pnpm remove zod` | `bun remove zod` | `cargo remove serde` | `uv remove httpx` | delete import + `go mod tidy` |
| Install from lockfile | `dotnet restore` | `npm install` | `pnpm install` | `bun install` | `cargo fetch` | `uv sync` | `go mod download` |
| **Locked install (CI)** | `dotnet restore --locked-mode` | `npm ci` | `pnpm install --frozen-lockfile` | `bun install --frozen-lockfile` | `cargo build --locked` | `uv sync --locked` | `go mod verify` + `-mod=readonly` (default) |
| Update | edit version / `dotnet outdated` tool | `npm update` | `pnpm update` | `bun update` | `cargo update` | `uv lock --upgrade` | `go get -u ./...` |
| List outdated | `dotnet package list --outdated` | `npm outdated` | `pnpm outdated` | `bun outdated` | `cargo outdated` (plugin) | `uv tree --outdated` (**unverified** flag) | `go list -m -u all` |
| Audit | `dotnet package list --vulnerable` | `npm audit` | `pnpm audit` | `bun audit` (**unverified**) | `cargo audit` (plugin) | `uvx pip-audit` | `govulncheck ./...` |
| Run tool once | `dnx dotnet-counters` | `npx tsx` | `pnpm dlx tsx` | `bunx tsx` | `cargo install` (no one-shot) | `uvx ruff` | `go run pkg@version` |
| Run script | `dotnet run` | `npm run build` | `pnpm build` | `bun run build` | `cargo run` | `uv run app` | `go run .` |
| Publish | `dotnet nuget push` | `npm publish` | `pnpm publish` | `bun publish` | `cargo publish` | `uv publish` | push a `vX.Y.Z` git tag |

`dotnet package add` / `dotnet package list` / `dotnet reference add` are the .NET 10 noun-first forms. The older `dotnet add package` still works.

## .NET: NuGet + MSBuild

### Commands

Not run — check before use.

```powershell
dotnet new wpf -n FocusTimer            # templates: console, classlib, wpf, winforms, xunit…
dotnet new sln -n FocusTimer            # .NET 10 can create .slnx (XML solution) files; .sln still works
dotnet sln add src/FocusTimer/FocusTimer.csproj
dotnet package add Serilog            # .NET 10 noun-first form of `dotnet add package`
dotnet package list --outdated        # also --vulnerable / --deprecated
dotnet reference add ../Core/Core.csproj
dotnet restore
dotnet build -c Release
dotnet test
dotnet publish src/FocusTimer -c Release -r win-x64 --self-contained -p:PublishSingleFile=true
dotnet build -bl                      # writes msbuild.binlog → open in MSBuild Structured Log Viewer
```

### Central Package Management (one version per package across the solution)

Not run — check before use.

```xml
<!-- Directory.Packages.props at the repo root -->
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <CentralPackageTransitivePinningEnabled>true</CentralPackageTransitivePinningEnabled>
  </PropertyGroup>
  <ItemGroup>
    <PackageVersion Include="CommunityToolkit.Mvvm" Version="x.y.z" />
    <PackageVersion Include="Serilog" Version="x.y.z" />
  </ItemGroup>
  <ItemGroup>
    <!-- analyzers for every project, no per-project reference needed -->
    <GlobalPackageReference Include="Roslynator.Analyzers" Version="x.y.z" />
  </ItemGroup>
</Project>
```

The csproj then lists `<PackageReference Include="Serilog" />` with no version. (Fill in real versions. The `x.y.z` values are placeholders.) Transitive pinning lets you force a patched version of a package you only use indirectly, which is how you fix a vulnerable transitive dependency.

### Shared settings for every project

Not run — check before use.

```xml
<!-- Directory.Build.props -->
<Project>
  <PropertyGroup>
    <Nullable>enable</Nullable>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
    <Version>1.4.0</Version>          <!-- or set from CI: -p:Version=1.4.0 -->
    <Deterministic>true</Deterministic>
    <ContinuousIntegrationBuild Condition="'$(CI)' == 'true'">true</ContinuousIntegrationBuild>
  </PropertyGroup>
</Project>
```

`Directory.Build.props` is imported **early** (before the project body), so use it for properties. `Directory.Build.targets` is imported **late**, so use it for targets and for properties that must override values the project sets:

Not run — check before use.

```xml
<!-- Directory.Build.targets: runs after every project's own settings -->
<Project>
  <Target Name="PrintVersion" AfterTargets="Build">
    <Message Importance="high" Text="$(MSBuildProjectName) $(Version)" />
  </Target>
</Project>
```

Pin the SDK with `global.json` (`dotnet new globaljson --sdk-version <version>`) so CI and your PC build the same way. GitHub's setup-dotnet action can read it (see [[Git and GitHub Workflow for a Solo Dev]]). Use `"rollForward": "latestFeature"` to accept SDK feature-band updates but not a new major.

**.NET 10 notes (verified):** NuGet Audit can prune package references that the framework already provides (on by default for `net10.0`+, turn off with `RestoreEnablePackagePruning=false`). Visual Studio 2026 and `msbuild.exe` can run MSBuild tasks built for .NET. **.NET 11** (STS) shipped on 2026-11-10; .NET 8 and .NET 9 reached end of support the same day, so move any `net8.0` tools to `net10.0`.

### Private feeds and `nuget.config`

Not run — check before use.

```xml
<!-- nuget.config next to the solution -->
<configuration>
  <packageSources>
    <clear />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
    <add key="github" value="https://nuget.pkg.github.com/OWNER/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="nuget.org"><package pattern="*" /></packageSource>
    <packageSource key="github"><package pattern="MyCompany.*" /></packageSource>
  </packageSourceMapping>
</configuration>
```

**Package source mapping** stops dependency confusion: your private `MyCompany.*` names can only come from your feed. Credentials go in the user-level config or CI secrets (`dotnet nuget add source ... --username USER --password YOUR_TOKEN --store-password-in-clear-text` only on CI runners), never in the committed file.

### Publishing a NuGet package

Not run — check before use.

```powershell
dotnet pack src/MyLib -c Release -o out -p:Version=1.2.0
dotnet nuget push out/MyLib.1.2.0.nupkg --api-key YOUR_NUGET_API_KEY --source https://api.nuget.org/v3/index.json
```

nuget.org also supports **trusted publishing** from GitHub Actions (OIDC instead of a stored API key). It was announced in 2025; check the current setup steps (**unverified** detail). Add `<PackageReadmeFile>`, `<PackageLicenseExpression>MIT</PackageLicenseExpression>`, `<RepositoryUrl>` and SourceLink so consumers can debug into your code.

## JS/TS: npm vs pnpm vs Bun vs Deno

| | npm | pnpm 11 | Bun | Deno |
|---|---|---|---|---|
| Disk use | Each project has its own copy | One **content-addressable store**. Projects link to it, and only changed files are added on updates | Global cache + hardlinks | Global cache |
| `node_modules` layout | Flat (hoisted). Code can import packages it never declared | Only direct deps at the root (symlinks), so undeclared imports fail, which is stricter | Hoisted by default (isolated mode available, **unverified** default) | Optional (`nodeModulesDir`) |
| Install speed | OK | Resolve, fetch and link run as a pipeline per package | Very fast | Fast |
| Supply-chain defaults | Install scripts run | Lifecycle scripts of deps blocked unless allowed; **minimum release age 1 day by default** in v11 | Blocks lifecycle scripts except trusted list | Permissions model at runtime |
| Escape hatch | - | `nodeLinker: hoisted` for tools that can't handle symlinks | `--linker` options | - |
| CI install | `npm ci` | `pnpm install --frozen-lockfile` | `bun install --frozen-lockfile` | `deno install --frozen` |

pnpm 11 requires **Node.js 22+**, moves the store index to SQLite, and turns on supply-chain protection by default, including a 1-day minimum release age (a newly published version can't be installed until it's a day old, which blocks most hijacked-release attacks). Runtime choice itself is covered in [[JavaScript Runtimes - Node, Bun and Deno]].

**pnpm 12 (current as of 2026-11-28, `npm view pnpm dist-tags.latest` = 12.23.0; the 12.0 release date is **unverified**):** everything above still applies, plus:

| Change you'll hit | What to do |
|---|---|
| `onlyBuiltDependencies` / `neverBuiltDependencies` ignored | Move to `allowBuilds:` in `pnpm-workspace.yaml` (see the build-checked block below), or run `pnpm approve-builds` and commit the result |
| Install stops with `ERR_PNPM_IGNORED_BUILDS` | A dependency wants to run `postinstall` and isn't listed. Decide: add it to `allowBuilds` with `true`, or `false` to silence it without running the script |
| `corepack enable` fails on Node 26 | Corepack isn't bundled any more. Use `npm i -g pnpm@12`, `pnpm/action-setup` in CI, or `pnpm self-update` |
| Old pnpm 9/10 lockfiles | pnpm 12 rewrites them on the next `pnpm install`; commit the new lockfile in its own commit so the diff is reviewable |

Exact pnpm 12 behaviour beyond `allowBuilds` (for example any change to the minimum-release-age default) is **unverified**; read the release notes before upgrading a monorepo.

Not run — check before use.

```powershell
corepack enable                 # lets package.json "packageManager" pin the pnpm version (check corepack status on Node 26)
pnpm add -D typescript vite
pnpm run build
pnpm dlx some-cli               # one-shot, like npx
pnpm outdated
pnpm why lodash                 # who pulls this in?
pnpm -r build                   # run in every workspace package
```

Not run — check before use.

```yaml
# pnpm-workspace.yaml (pnpm 10+ keeps settings here)
packages:
  - "apps/*"
  - "packages/*"
minimumReleaseAge: 1440          # minutes; v11 default is 1 day per the release notes
allowBuilds:                     # pnpm 11+/12: deps allowed to run install scripts
  esbuild: true
# pnpm 10 used `onlyBuiltDependencies: [esbuild]`; pnpm 12 ignores that key and stops with ERR_PNPM_IGNORED_BUILDS.
# `pnpm approve-builds <pkg>` writes the right key for your version. (Build-checked with pnpm 12.23.0 on 2026-11-28.)
```

**Bun and Deno updates (checked 2026-11-28):** Bun 1.4 (2026-08-20) is a Rust rewrite of Bun's core; re-run `bun install --frozen-lockfile` and tests after upgrading because TOML parsing and TLS checks got stricter. Deno 2.9's `deno install` reads npm, pnpm, Yarn and Bun lockfiles directly, so a Deno CI job can install an existing pnpm repo.

**Bundlers in 2026:** Vite 8 went stable on 2026-03-12 and uses **Rolldown** (Rust) for both dev and build, replacing the esbuild + Rollup pair. Rolldown 1.0 shipped on 2026-05-07. Existing Vite 7 configs mostly carry over; check plugins that relied on Rollup internals.

### Publishing to npm

Not run — check before use.

```powershell
npm version patch                       # bumps package.json and creates a git tag
npm publish --access public --provenance   # provenance needs a supported CI (GitHub Actions with id-token: write)
```

Prefer **trusted publishing** (npm links the package to a GitHub workflow via OIDC, no long-lived `NPM_TOKEN`). Set `"files"` in `package.json` so you only ship `dist/`, and run `npm pack --dry-run` to see exactly what goes out.

## Rust: cargo

`cargo add`, `cargo build --release`, `cargo test`, `cargo clippy`, `cargo fmt`, `cargo tree`, `cargo update`. Use **workspaces** (`[workspace] members = ["core", "cli"]`) for a core crate plus apps. Cargo parses **TOML 1.1** for manifests and config since Rust 1.94. More in [[Rust for App Developers]].

Not run — check before use.

```toml
# Cargo.toml at the workspace root
[workspace]
members = ["core", "cli"]
resolver = "3"                 # default for edition 2024 crates

[workspace.dependencies]       # one version for every member
serde = { version = "1", features = ["derive"] }
anyhow = "1"

# in core/Cargo.toml:  serde = { workspace = true }
```

Publishing: `cargo login` (token from crates.io, or trusted publishing from GitHub Actions, **unverified** availability), `cargo publish --dry-run`, then `cargo publish`. Useful plugins: `cargo-audit`, `cargo-deny` (licences + advisories + bans), `cargo-outdated`, `cargo-nextest` (faster tests), `cargo-dist` (release artifacts and installers).

## Python: uv

`uv init`, `uv add`, `uv lock`, `uv sync`, `uv run`, `uvx`. Full table in [[Python for Tools and Automation]]. The newest uv seen while researching was **0.13.6** (around 2026-10-26, approximate); run `uv self update`.

Update 2026-11-28: a dependency-bot PR quotes **uv 0.13.7 on 2026-11-03** (secondary, **unverified**), and Astral was reported in July 2026 to be joining OpenAI (Simon Willison's blog, 2026-07-25); uv stays open source as far as reported. Checked on uv 0.13.2 locally: `uv tree --outdated` and `uv tree --invert --package X` both exist, so the two **unverified** flags in the tables above are confirmed. uv's own cool-down is `--exclude-newer <date>` (and per package `--exclude-newer-package`), which you can set in `pyproject.toml` under `[tool.uv]` as `exclude-newer = "2026-11-21T00:00:00Z"` (config key form **unverified**).

Publishing: `uv build` then `uv publish`. On GitHub Actions, `uv publish` supports PyPI **trusted publishing** (OIDC) so no API token is stored; add `permissions: id-token: write` to the job.

## Go: modules

Not run — check before use.

```powershell
go mod init github.com/OWNER/licsrv
go get github.com/spf13/cobra@latest
go mod tidy                      # add missing, drop unused; in Go 1.27 it also merges duplicate require blocks
go get -tool golang.org/x/tools/cmd/stringer   # tool directive in go.mod (Go 1.24+)
go tool stringer -type=State
go build -trimpath -ldflags "-s -w" -o licsrv.exe .
govulncheck ./...
```

Publishing a Go module is just pushing a semver git tag (`git tag v1.2.0 && git push origin v1.2.0`); proxy.golang.org fetches it on first request. Major versions 2+ need the `/v2` suffix in the module path. Go 1.27 (2026-08-19) added new `go fix` modernizers. See [[Go for Tools and CLIs]].

## C/C++: CMake presets (+ vcpkg)

The original note recorded CMake docs showing **4.5.1** as current (**unverified**); release announcements confirm **4.4.1** in July 2026. Commit **`CMakePresets.json`** (shared). **`CMakeUserPresets.json`** is personal and goes in `.gitignore`. User presets implicitly include the shared file, but not the other way round.

Not run — check before use.

```json
{
  "version": 3,
  "configurePresets": [
    {
      "name": "win-release",
      "generator": "Ninja",
      "binaryDir": "${sourceDir}/build/win-release",
      "cacheVariables": {
        "CMAKE_BUILD_TYPE": "Release",
        "CMAKE_TOOLCHAIN_FILE": "$env{VCPKG_ROOT}/scripts/buildsystems/vcpkg.cmake"
      }
    }
  ],
  "buildPresets": [
    { "name": "win-release", "configurePreset": "win-release" }
  ]
}
```

Not run — check before use.

```powershell
cmake --preset win-release
cmake --build --preset win-release
ctest --preset win-release        # needs a testPresets entry
```

For dependencies, add a `vcpkg.json` manifest and point CMake at vcpkg's toolchain file (`CMAKE_TOOLCHAIN_FILE`, as above). Visual Studio and VS Code's CMake Tools read presets directly. These vcpkg details are from general knowledge.

Not run — check before use.

```json
{
  "name": "overlay-native",
  "version": "1.0.0",
  "dependencies": ["fmt", "spdlog", { "name": "imgui", "features": ["dx11-binding", "win32-binding"] }],
  "builtin-baseline": "COMMIT_SHA_OF_VCPKG_REPO"
}
```

The `builtin-baseline` is a commit of the vcpkg registry; it pins every port version, which acts as the lockfile. Conan 2 is the alternative when you need binary caching across machines or prebuilt packages; it generates a CMake toolchain via `conan install . --build=missing`. C++26 was approved in March 2026, but compiler support varies, so check before using new features. Full guide: [[C++ for Apps - CMake, vcpkg and When to Use It]].

## Roblox: Rokit + Wally + Rojo

Not run — check before use.

```toml
# rokit.toml: pins tool versions per project (versions are placeholders)
[tools]
rojo   = "rojo-rbx/rojo@x.y.z"
wally  = "UpliftGames/wally@x.y.z"
stylua = "JohnnyMorganz/StyLua@x.y.z"
selene = "Kampfkarren/selene@x.y.z"
lune   = "lune-org/lune@x.y.z"
```

`rokit install` installs the pinned tools; `wally install` fetches packages into `Packages/`; `rojo build -o game.rbxlx` builds a place. Details in [[Roblox Dev Tooling]].

## Mobile and game engines: Gradle, SwiftPM, Godot

| Ecosystem | Manifest | Lock / pin | Notes |
|---|---|---|---|
| **Android / Kotlin (Gradle)** | `build.gradle.kts` + `gradle/libs.versions.toml` (version catalog) | Gradle wrapper (`gradle-wrapper.properties` with `distributionSha256Sum`), optional dependency locking (`dependencyLocking { lockAllConfigurations() }`) and verification metadata (`gradle/verification-metadata.xml`) | Commit the wrapper JAR and properties; never install Gradle globally for builds |
| **Swift (SwiftPM)** | `Package.swift` (or Xcode's package list) | `Package.resolved` | Commit it for apps; libraries usually don't |
| **Godot** | No official package manager; add-ons live in `addons/` | Commit the add-on folders (or a script that fetches pinned versions) | Asset Library installs are manual; record versions in a README table |
| **Unity** | `Packages/manifest.json` | `Packages/packages-lock.json` | Scoped registries (e.g. OpenUPM) are declared in the manifest |

## CI caching per ecosystem

| Ecosystem | What to cache | Cache key | GitHub Actions shortcut |
|---|---|---|---|
| .NET | `~/.nuget/packages` | hash of `packages.lock.json` | `actions/setup-dotnet` with `cache: true` |
| npm/pnpm | npm cache / pnpm store | hash of the lockfile | `actions/setup-node` with `cache: pnpm` (after `pnpm/action-setup`) |
| cargo | `~/.cargo/registry`, `target/` | `Cargo.lock` + toolchain | `Swatinem/rust-cache` |
| uv | uv cache dir | `uv.lock` | `astral-sh/setup-uv` with `enable-cache: true` |
| Go | module + build cache | `go.sum` | `actions/setup-go` (caches by default) |
| vcpkg | binary cache | baseline + triplet | `VCPKG_BINARY_SOURCES` with the GitHub Actions cache or a NuGet feed (**unverified** current recommended backend) |

Action major versions change; check each action's README before copying.

## Supply-chain hygiene (all ecosystems)

| Practice | .NET | JS | Rust | Python | Go |
|---|---|---|---|---|---|
| Commit the lockfile | `packages.lock.json` | lockfile | `Cargo.lock` | `uv.lock` | `go.sum` |
| Locked restore in CI | `dotnet restore --locked-mode` | `npm ci` / `--frozen-lockfile` | `cargo build --locked` | `uv sync --locked` | default `-mod=readonly` |
| Vulnerability scan | `dotnet package list --vulnerable` + NuGet Audit | `npm audit` / `pnpm audit` | `cargo audit` (separate tool) | `pip-audit` | `govulncheck` |
| Licence check | `dotnet-project-licenses` tool (**unverified** name) | `license-checker` | `cargo deny check licenses` | `pip-licenses` | `go-licenses` |
| Review new deps | Check downloads, maintainer, licence (see [[Reading Other People's Code]]) | Watch for typosquats | Watch for `build.rs` scripts | Watch for install hooks | Watch for `//go:generate` and cgo |

Be extra strict for security apps (authenticators, encryptors, anything holding secrets): fewer dependencies, pinned versions, and a review of every update diff.

### Automated updates with a cool-down

Not run — check before use.

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: nuget
    directory: "/"
    schedule: { interval: weekly }
    cooldown: { default-days: 7 }        # wait a week after a release (check current Dependabot docs for the key name)
    groups:
      minor-and-patch:
        update-types: [minor, patch]
  - package-ecosystem: npm
    directory: "/extension"
    schedule: { interval: weekly }
  - package-ecosystem: github-actions
    directory: "/"
    schedule: { interval: monthly }
```

Renovate equivalent (`renovate.json`):

Not run — check before use.

```json
{
  "extends": ["config:recommended"],
  "minimumReleaseAge": "7 days",
  "packageRules": [
    { "matchUpdateTypes": ["minor", "patch"], "groupName": "minor and patch" },
    { "matchPackageNames": ["/^Konscious/", "/sodium/"], "automerge": false, "labels": ["security-review"] }
  ]
}
```

Never auto-merge updates to crypto, licensing or updater dependencies.

### SBOM for what you ship

| Tool | Command | Output |
|---|---|---|
| Microsoft `sbom-tool` | `sbom-tool generate -b ./publish -bc . -pn MyApp -pv 1.4.0 -ps YourName` | SPDX JSON |
| CycloneDX for .NET | `dotnet CycloneDX MyApp.sln -o sbom` (**unverified** current CLI form) | CycloneDX |
| Syft (any folder/image) | `syft dir:./publish -o spdx-json > sbom.json` | SPDX / CycloneDX |
| `cargo cyclonedx` | `cargo cyclonedx` | CycloneDX |

Attach the SBOM to the GitHub Release next to `SHA256SUMS.txt`. Business customers of a security app increasingly ask for one.

## Decision guide

| If... | Then... |
|---|---|
| Solution has 2+ projects | Add `Directory.Build.props` and `Directory.Packages.props` now |
| CI and your PC disagree | Add `global.json`, commit lockfiles, use locked restore |
| JS project with workspaces | pnpm workspaces; Bun only if you also use Bun as runtime |
| A tool needs `node_modules` to be flat | pnpm `nodeLinker: hoisted` for that package only, or npm |
| A transitive .NET package is vulnerable | Central package transitive pinning to a patched version |
| C++ deps on Windows only | vcpkg manifest mode; Conan if you need cross-machine binary caching |
| Publishing from CI | Trusted publishing (OIDC) where the registry supports it, else a scoped token in secrets |

## Quick reference

| Question | Answer |
|---|---|
| Why did MSBuild do that? | `dotnet build -bl` + MSBuild Structured Log Viewer |
| Who pulls in package X? | `dotnet nuget why X` (**unverified**, .NET 8.0.4xx+; confirmed present on SDK 10.0.404 on 2026-11-28 as `dotnet nuget why <project> <package>`), `pnpm why X`, `cargo tree -i X`, `uv tree --invert --package X`, `go mod why X` |
| Which installs are allowed to run scripts? | pnpm 12: `allowBuilds` in `pnpm-workspace.yaml`; `pnpm approve-builds` to edit. Bun: `trustedDependencies` in `package.json`. npm: `--ignore-scripts` (all or nothing) |
| Clear caches | `dotnet nuget locals all --clear`, `pnpm store prune`, `cargo clean`, `uv cache clean`, `go clean -modcache` |
| Reproducible .NET builds | `Deterministic` + `ContinuousIntegrationBuild` + pinned SDK |

## Checklist

- [ ] Lockfile committed for every app and tool repo.
- [ ] CI restores in locked mode and caches by lockfile hash.
- [ ] `Directory.Build.props`, `Directory.Packages.props`, `global.json` in .NET repos.
- [ ] Dependabot or Renovate configured with a cool-down and grouped minor updates.
- [ ] Audit step in CI fails on high-severity advisories.
- [ ] Release attaches checksums and an SBOM.
- [ ] Publishing uses OIDC trusted publishing or a scoped, expiring token.

## Worked example

**Goal:** a 2FA authenticator repo has four ecosystems in one tree: a C# WPF desktop app, a TypeScript browser extension (pnpm workspace), a Rust crypto core, and a Python icon/asset script. Make every restore locked, every new dependency slow to arrive, and make CI fail if anyone adds a manifest without a lockfile.

```text
authenticator/
  Directory.Build.props        Directory.Packages.props   global.json   nuget.config
  desktop/AuthApp/AuthApp.csproj     (+ packages.lock.json)
  extension/package.json       package.json   pnpm-workspace.yaml   pnpm-lock.yaml
  core/Cargo.toml              Cargo.lock
  tools/icons/pyproject.toml   uv.lock
  .github/workflows/ci.yml     .github/dependabot.yml
```

### Step 1: turn on locks per ecosystem

| Ecosystem | One-time command | Commit |
|---|---|---|
| .NET | add `<RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>` to `Directory.Build.props`, then `dotnet restore` | every `packages.lock.json` |
| pnpm | `pnpm install` at the root | `pnpm-lock.yaml`, `pnpm-workspace.yaml` |
| cargo | `cargo generate-lockfile` (or any build) | `Cargo.lock` (yes, even for a library used only by your own apps) |
| uv | `uv lock` in `tools/icons` | `uv.lock` |

### Step 2: slow down new versions everywhere

Not run — check before use.

```yaml
# pnpm-workspace.yaml (pnpm 12)
packages:
  - "extension"
minimumReleaseAge: 4320          # 3 days for a security product, stricter than the 1-day default
allowBuilds:
  esbuild: true                  # needs its postinstall to fetch the platform binary
  core-js: false                 # wants a postinstall banner; don't run it
```

```toml
# tools/icons/pyproject.toml (excerpt): ignore anything published after this date
[tool.uv]
exclude-newer = "2026-11-21T00:00:00Z"   # bump deliberately; key form unverified, see the uv note above
```

Dependabot/Renovate get a 7-day cool-down (see the configs above), and crypto packages (`Konscious.Security.Cryptography.Argon2`, `libsodium`-style wrappers, the Rust `argon2`/`chacha20poly1305` crates) are labelled `security-review` and never auto-merged.

### Step 3: a lockfile guard that runs before anything else in CI

Ran with Python 3.15.0 (`python -I check_locks.py repo`) against a sample tree on 2026-11-28; it reported the 4 planted problems and exited 1.

```python
"""check_locks.py: fail CI if any manifest in the repo has no committed lockfile.

Usage: python check_locks.py [repo_root]
"""
from __future__ import annotations

import sys
from pathlib import Path

# manifest file name -> lockfiles that satisfy it (any one is enough)
RULES: dict[str, tuple[str, ...]] = {
    "package.json": ("pnpm-lock.yaml", "package-lock.json", "bun.lock", "deno.lock"),
    "Cargo.toml": ("Cargo.lock",),
    "pyproject.toml": ("uv.lock",),
    "go.mod": ("go.sum",),
    "wally.toml": ("wally.lock",),
    "vcpkg.json": (),  # lock is the builtin-baseline field, checked below
}
SKIP_DIRS = {"node_modules", ".git", "target", "bin", "obj", ".venv", "Packages", "build"}


def find_lock(start: Path, root: Path, names: tuple[str, ...]) -> Path | None:
    """Walk up from the manifest's folder to the repo root (workspaces keep one lock at the top)."""
    d = start
    while True:
        for n in names:
            if (d / n).is_file():
                return d / n
        if d == root:
            return None
        d = d.parent


def main(root: Path) -> int:
    problems: list[str] = []
    for path in root.rglob("*"):
        if any(part in SKIP_DIRS for part in path.relative_to(root).parts):
            continue
        if path.name not in RULES or not path.is_file():
            continue
        rel = path.relative_to(root)
        if path.name == "vcpkg.json":
            if '"builtin-baseline"' not in path.read_text(encoding="utf-8"):
                problems.append(f"{rel}: no builtin-baseline (versions float)")
            continue
        if find_lock(path.parent, root, RULES[path.name]) is None:
            problems.append(f"{rel}: no lockfile ({' / '.join(RULES[path.name])})")
    # .NET: RestorePackagesWithLockFile means every project needs packages.lock.json
    props = root / "Directory.Build.props"
    if props.is_file() and "<RestorePackagesWithLockFile>true" in props.read_text(encoding="utf-8"):
        for proj in root.rglob("*.csproj"):
            if not (proj.parent / "packages.lock.json").is_file():
                problems.append(f"{proj.relative_to(root)}: no packages.lock.json")
    for p in problems:
        print(f"LOCK: {p}")
    print(f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()))
```

Output on the sample tree, with earlier example names (only names changed since; re-run before use) (the extension's `package.json` passed because the root `pnpm-lock.yaml` covers the workspace):

```text
LOCK: core\Cargo.toml: no lockfile (Cargo.lock)
LOCK: native\vcpkg.json: no builtin-baseline (versions float)
LOCK: tools\icons\pyproject.toml: no lockfile (uv.lock)
LOCK: desktop\AuthApp\AuthApp.csproj: no packages.lock.json
4 problem(s)
```

### Step 4: the CI job

Not run — check before use. Action major versions are placeholders to check against each README.

```yaml
# .github/workflows/ci.yml (excerpt)
jobs:
  build:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7
      - run: python -I tools/check_locks.py .
      - uses: actions/setup-dotnet@v6
        with: { global-json-file: global.json, cache: true, cache-dependency-path: "**/packages.lock.json" }
      - run: dotnet restore --locked-mode
      - run: dotnet package list --vulnerable --include-transitive
      - uses: pnpm/action-setup@v4          # reads "packageManager": "pnpm@12.23.0"
      - uses: actions/setup-node@v7
        with: { node-version: 26, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm audit --audit-level high
      - uses: Swatinem/rust-cache@v2
        with: { workspaces: core }
      - run: cargo build --locked --manifest-path core/Cargo.toml
      - uses: astral-sh/setup-uv@v7
        with: { enable-cache: true }
      - run: uv sync --locked --project tools/icons
```

### Step 5: the update ritual (weekly, 15 minutes)

1. Merge the grouped Dependabot/Renovate minor/patch PR if CI is green and nothing is labelled `security-review`.
2. For `security-review` PRs, read the upstream diff (`git diff v1.2.3..v1.2.4` in the dependency's repo, or the crate/package source on the registry) before merging.
3. Re-run `syft dir:./publish -o spdx-json` on release and attach the SBOM. See [[Secure Auto-Update and Supply-Chain Safety]].

## What great looks like

- [ ] Every ecosystem in the repo has **one** package manager, a committed lockfile and a pinned tool version (`packageManager`, `global.json`, `rust-toolchain.toml`, Gradle wrapper, `rokit.toml`).
- [ ] CI installs in **locked/frozen mode** and fails if the lockfile would change.
- [ ] Install scripts are **opt-in** (pnpm `allowBuilds`, npm `--ignore-scripts` where possible), and new versions wait out a **cool-down** before being adopted.
- [ ] Dependency updates arrive as grouped bot PRs with CI, read and merged on a schedule.
- [ ] Every dependency's **licence** is compatible with how the app is sold, and a notices file is generated from the lockfile.
- [ ] Publishing (npm, NuGet, PyPI, crates.io) uses **trusted publishing/OIDC** and provenance, not long-lived tokens.
- [ ] An SBOM is produced for anything shipped to customers.

## Common AI mistakes with package managers

| Mistake | Consequence | Fix |
|---|---|---|
| `npm install` in CI | Lockfile drift, non-reproducible builds | `npm ci` / `pnpm install --frozen-lockfile` |
| `npm install --legacy-peer-deps` / `--force` to "fix" peer conflicts | Incompatible versions at runtime | Fix the version mismatch or pin the peer explicitly |
| `sudo npm i -g` or global installs for project tools | Version drift between machines | Dev dependencies + `pnpm exec`/`npx`, or `dnx`/`uvx` for one-offs |
| `pip install` into a uv project | Packages missing from `uv.lock` | `uv add` |
| `"*"` or `"latest"` as a version range | Any release, including a compromised one | Caret ranges + lockfile |
| Adding a package for a few lines (left-pad style) | Supply-chain surface | Standard library or a small local function |
| Suggesting deprecated packages (`request`, `moment`, `node-sass`, `Microsoft.Extensions.*` v2) | Unmaintained code | Check the package page for deprecation and last release date |
| Running `pnpm approve-builds` / allowing every build script | Postinstall malware runs | Allow only the packages that need native builds, by name |
| Dependency versions hard-coded across many `build.gradle.kts` files | Drift between modules | Version catalog `libs.versions.toml` |

## Second worked example - locking down an Android app's Gradle build

**Goal:** an Android companion app's build is reproducible and tamper-evident: pinned Gradle, one place for versions, dependency verification so a swapped artefact fails the build, and bot updates with a cool-down. This rotates away from the mixed .NET/JS repo above; the app itself is in [[Kotlin and Swift for Companion Apps]].

Not run — check before use. Plugin IDs and versions are placeholders — take real ones from the current Android Gradle Plugin and Kotlin releases.

```toml
# gradle/libs.versions.toml
[versions]
agp = "X.Y.Z"
kotlin = "2.4.20"
compose-bom = "YYYY.MM.00"
ktor = "3.x.y"

[libraries]
compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "compose-bom" }
compose-material3 = { group = "androidx.compose.material3", name = "material3" }
ktor-client-okhttp = { group = "io.ktor", name = "ktor-client-okhttp", version.ref = "ktor" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
```

```kotlin
// app/build.gradle.kts (excerpt)
plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}
dependencies {
    implementation(platform(libs.compose.bom))     // BOM aligns all Compose versions
    implementation(libs.compose.material3)
    implementation(libs.ktor.client.okhttp)
}
dependencyLocking { lockAllConfigurations() }       // writes gradle.lockfile per module
```

```powershell
# Pin and verify
./gradlew wrapper --gradle-version <version> --gradle-distribution-sha256-sum <sha256>   # from gradle.org
./gradlew dependencies --write-locks                                                     # create lockfiles
./gradlew --write-verification-metadata sha256 help                                      # gradle/verification-metadata.xml
git add gradle/ gradlew gradlew.bat app/gradle.lockfile
```

```json
// renovate.json — grouped, delayed updates
{
  "extends": ["config:recommended"],
  "minimumReleaseAge": "7 days",
  "packageRules": [
    { "matchPackageNames": ["androidx.compose{/,}**"], "groupName": "compose" },
    { "matchManagers": ["gradle-wrapper"], "automerge": false }
  ]
}
```

What each piece buys: the wrapper checksum stops a tampered Gradle distribution; the version catalog gives one place for versions across modules; lockfiles make CI resolve exactly what was tested; verification metadata fails the build if an artefact's hash changes (a re-published or swapped jar); Renovate's `minimumReleaseAge` gives the community a week to spot a malicious release. Updating a dependency now means: Renovate PR → CI regenerates locks and verification metadata in the PR → review the diff of hashes → merge. Renovate config keys are from memory (**unverified** for the current Renovate major).

## Pitfalls

| Pitfall | Fix |
|---|---|
| `NU1004` / lockfile out of date in CI | Run `dotnet restore --force-evaluate` locally and commit the new `packages.lock.json` |
| `NU1605` package downgrade warning as error | Align versions in `Directory.Packages.props` |
| `npm ci` fails: lockfile and `package.json` out of sync | Run `npm install` locally, commit the lockfile |
| `ERR_PNPM_OUTDATED_LOCKFILE` | `pnpm install` locally and commit; don't drop `--frozen-lockfile` in CI |
| A brand new package version won't install with pnpm 11 | That's the minimum release age; wait or add an explicit exclusion |
| Tool breaks under pnpm's symlinks | `nodeLinker: hoisted` or `publicHoistPattern` for that tool |
| `cargo build --locked` fails | `Cargo.lock` stale; run `cargo update -p crate` deliberately and commit |
| vcpkg port version drifts between machines | Set `builtin-baseline` and commit it |
| Secrets in `nuget.config` or `.npmrc` | Use environment variables (`${NPM_TOKEN}`) and CI secrets |
| Dependency confusion with private names | NuGet package source mapping, npm scopes (`@yourorg/`) |
| `ERR_PNPM_IGNORED_BUILDS` after moving to pnpm 12 | Old `onlyBuiltDependencies` key. Move entries to `allowBuilds` (or run `pnpm approve-builds`) |
| CI step `corepack enable` fails on Node 26 | Corepack isn't bundled; use `pnpm/action-setup` |
| `NU1301` unable to load the service index | Bad or unreachable feed in `nuget.config`, or expired private-feed credentials. `dotnet nuget list source` to check |
| `NU1903`/`NU1904` vulnerability warnings break the build with `TreatWarningsAsErrors` | Good: update or pin the transitive package. Don't blanket `NoWarn` them |
| `--legacy-peer-deps` or `--force` added to make an install pass | Fix the version conflict; these flags hide real incompatibilities |
| Gradle dependency versions scattered across modules | Version catalog (`libs.versions.toml`) |
| Gradle wrapper without `distributionSha256Sum` | Add the checksum from gradle.org |

## FAQ

**pnpm 11 or pnpm 12 for a new repo?**
pnpm 12 (npm `latest`, 12.23.0 on 2026-11-28). Use `allowBuilds` from day one and set `"packageManager": "pnpm@12.23.0"` so CI uses the same version.

**Should a library commit its lockfile?**
Yes for your own repos: it makes CI reproducible. Consumers ignore it anyway. Cargo, pnpm and uv all follow this in practice now.

**How do I fix a vulnerable package I don't reference directly in .NET?**
Turn on `CentralPackageTransitivePinningEnabled`, add a `<PackageVersion>` for the patched version in `Directory.Packages.props`, and confirm with `dotnet nuget why <project> <package>`.

**What's the cheapest supply-chain win?**
A release-age cool-down: pnpm's `minimumReleaseAge`, Renovate's `minimumReleaseAge`, Dependabot's cool-down, uv's `exclude-newer`. Most hijacked releases are caught and pulled within a day or two. See [[Postmortems - Supply Chain and Update Failures]].

**Do I need both `npm audit` and Dependabot alerts?**
Dependabot alerts cover the default branch; an audit step in CI stops a bad PR before merge. Keep both, fail CI only on high/critical to avoid noise.

**Bun or pnpm as the installer for a Node project?**
pnpm for workspaces and stricter `node_modules`. Bun is faster but its layout and lifecycle rules differ; mixing lockfiles in one repo causes drift.

**Where do I pin the .NET SDK, Node and Rust versions?**
`global.json` (.NET), `.node-version` + `engines` + `packageManager` (Node), `rust-toolchain.toml` (Rust), `.python-version` + `requires-python` (uv). Commit all of them.

**Is an SBOM worth it for a solo app?**
For a security or business tool sold to companies, yes: it costs one CI step (`syft` or `sbom-tool`) and answers procurement questionnaires. For a free hobby tool, optional.
**How do I make an Android build reproducible?**
Commit the Gradle wrapper with a distribution checksum, use a version catalog, enable dependency locking and verification metadata, and run CI with `--offline` after a cached resolve if you want to be strict. See the second worked example.

**Should a Godot project use a package manager?**
There's no official one. Commit add-ons under `addons/` with a README table of versions and sources, or script the download of pinned versions; check each add-on's licence.

## Unverified / changes fast

- Exact current versions: CMake 4.4.1 confirmed (July 2026), 4.5.1 from the original note **unverified**; uv 0.13.6 approximate; pnpm 11.28.x seen in a changelog.
- Update 2026-11-28: pnpm 12.23.0 confirmed as npm `latest`; uv 0.13.7 (2026-11-03) is from a secondary source; Bun 1.4 and Deno 2.9 details from their official blogs via search results. pnpm 12.0's release date and full change list are **unverified**.
- Dependabot `cooldown` key name and nuget.org / crates.io trusted publishing setup details.
- Bun text-lockfile switch version, `bun audit`, Bun isolated-install default.
- `dotnet nuget why`, CycloneDX CLI form, `dotnet-project-licenses` tool name.
- Rokit vs Aftman maintenance status.
- Action major versions (`setup-node`, `setup-uv`, `rust-cache`).
- uv's `exclude-newer` config-key form in `pyproject.toml` (the CLI flag is confirmed).
- Added 2026-12-01: Gradle dependency-verification and locking command flags, Renovate `minimumReleaseAge` and `matchPackageNames` glob syntax, and Unity's `packages-lock.json` behaviour are from memory (**unverified**).

## Real-world references

- [[Dependency and Supply-Chain Hygiene]]: the Build Kit's policy version of this note (what to allow, how to review an update).
- [[Postmortems - Supply Chain and Update Failures]]: real hijacked-package and bad-update incidents, and which of the settings above would have stopped them.
- [[Template - TypeScript Monorepo]]: a pnpm workspace layout with shared tsconfig and CI.
- [[Template - .NET Solution Conventions]]: `Directory.Build.props`, CPM and `global.json` laid out for a real solution.
- [[Errors and Fixes - .NET Build and Runtime]] and [[Errors and Fixes - TypeScript, Node and Web Builds]]: NUxxxx and `ERR_PNPM_*` errors in depth.
- [[Standards, RFCs and Specs Every App Developer Meets]]: SemVer, SPDX licence IDs and SBOM formats referenced here.
- Official docs: NuGet https://learn.microsoft.com/nuget/ , pnpm https://pnpm.io/settings , Cargo https://doc.rust-lang.org/cargo/ , uv https://docs.astral.sh/uv/

## Sources

- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-10/sdk — .NET 10 noun-first CLI, package pruning, MSBuild .NET tasks (checked 2026-11)
- https://infoq.com/news/2026/11/dotnet-11-release — .NET 11 GA 2026-11-10, .NET 8/9 end of support (checked 2026-11)
- https://pnpm.io/motivation — store and strict layout (checked 2026-11)
- https://www.infoq.com/news/2026/04/pnpm-11-rc-release/ and https://pnpm.io/blog/releases/11.0 — pnpm 11 Node 22+, SQLite store index, minimum release age default (checked 2026-11)
- https://vite.dev/blog/announcing-vite8 — Vite 8 stable with Rolldown (checked 2026-11)
- https://voidzero.dev/posts/announcing-rolldown-1-0 — Rolldown 1.0 on 2026-05-07 (checked 2026-11)
- https://cmake.org/cmake/help/latest/manual/cmake-presets.7.html — preset files and inclusion rules (checked 2026-11)
- https://www.kitware.com/cmake-4-4-1-available-for-download/ — CMake 4.4.1 (checked 2026-11)
- https://docs.astral.sh/uv/getting-started/features/ — uv commands (checked 2026-11)
- https://newreleases.io/project/github/astral-sh/uv/release/0.13.6 — uv 0.13.6 (checked 2026-11)
- https://go.dev/doc/go1.27 — Go 1.27 `go mod tidy` and `go fix` changes (checked 2026-11)
- https://blog.rust-lang.org/2026/03/05/Rust-1.94.0 — Cargo TOML 1.1 (checked 2026-11)
- https://herbsutter.com/2026/03/ — C++26 approved March 2026 (checked 2026-11)
- `npm view pnpm dist-tags.latest` = 12.23.0; local `dotnet nuget why --help` on SDK 10.0.404; `uv tree --help` / `uv add --help` on uv 0.13.2 (run 2026-11-28)
- `check_locks.py` run with Python 3.15.0 against a sample tree (run 2026-11-28)
- https://codeberg.org/astrelion/spacerr/pulls/33 — Renovate PR quoting uv 0.13.7 on 2026-11-03 (secondary, checked 2026-11-28)
- https://simonwillison.net/tags/astral/ — Astral joining OpenAI report, 2026-07-25 (checked 2026-11-28)
- https://bun.com/blog/bun-v1.4 and https://deno.com/blog/v2.9 — Bun 1.4 Rust rewrite; Deno 2.9 lockfile reading (search results checked 2026-11-28)
- https://docs.gradle.org/current/userguide/dependency_verification.html — dependency verification (doc home, not re-fetched 2026-12-01)
- https://docs.gradle.org/current/userguide/version_catalogs.html — version catalogs (doc home, not re-fetched 2026-12-01)
- https://docs.renovatebot.com/configuration-options/ — Renovate options (doc home, not re-fetched 2026-12-01)

## Related
- [[Task Runners and Toolchain Pinning - mise, just, Task and Make]]: pinning toolchains and one command menu per repo
- [[Linters and Formatters Across Languages]]: pinned lint/format tools per ecosystem
- [[Languages & Tooling MOC]]
- [[Packaging and Installers]]
- [[Secure Auto-Update and Supply-Chain Safety]]
- [[Git and GitHub Workflow for a Solo Dev]]
- [[Python for Tools and Automation]]
- [[Rust for App Developers]]
- [[Go for Tools and CLIs]]
- [[C++ for Apps - CMake, vcpkg and When to Use It]]
- [[JavaScript Runtimes - Node, Bun and Deno]]
- [[Roblox Dev Tooling]]
- [[Modularity and Dependency Management]]
- [[Test Runners per Language Compared]]
- [[Docker and Dev Containers for Local Development]]
- [[Kotlin and Swift for Companion Apps]]
- [[Code Generation - Source Generators, Schemas and API Clients]] — wiring generators into builds with drift checks
