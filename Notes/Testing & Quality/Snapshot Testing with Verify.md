---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, snapshot-testing, verify]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Approval/snapshot testing with Verify (Verify.XunitV3 33.x) for settings migrations, exports, view-model state and characterisation tests, with repo hygiene, scrubbing, CI rules and the insta (Rust), Vitest/Jest and Jest-Lua equivalents."
use-when: ["testing a settings or database migration output", "locking down behaviour before refactoring legacy code", "testing big structured output like exports, reports, generated scripts or API payloads", "setting up Verify in a .NET test project", "snapshot tests keep failing because of dates, GUIDs or machine names"]
stack: [csharp, dotnet, verify, xunit, rust, insta, typescript, vitest]
level: intermediate
verified: 2026-11-28
---

# Snapshot Testing with Verify

> [!summary] TL;DR
> - **Snapshot (approval) testing**: save the output once, review and approve it, fail if it changes. Best for big structured output and **characterisation tests before refactors**.
> - .NET: **`Verify.XunitV3`** (33.7.2 seen). Commit `*.verified.*`, ignore `*.received.*`, normalise line endings in `.gitattributes`.
> - Keep a **real settings/database file from every shipped version** in `TestData/` and snapshot every upgrade path.
> - Make output deterministic (inject `TimeProvider`, fixed machine info) rather than scrubbing a lot. **Never snapshot secrets or personal data.**
> - CI must **never auto-accept**. Review snapshot diffs like code diffs.
> - Other stacks: `insta` (Rust), Vitest/Jest `toMatchSnapshot` (TypeScript), Jest-Lua snapshots (Roblox).
> - **Licence check (found 2026-11-28):** Verify **33.x** fails the build with `SponsorCheck error SC021` until you set a sponsorship MSBuild property (GitHub sponsor, time-bounded licence, or an exemption such as `SmallRevenue` for under US$10,000 annual revenue). **32.0.1** builds without it. Both ran fine with `xunit.v3` 4.0.3. See [[#Verify 33 sponsorship check (SC021)]].

## Use this note when

- The thing you're testing produces a lot of structured output.
- You're about to refactor scary code and want to prove nothing changed.
- You ship a new settings or file-format version.
- **Read instead:** visual (pixel) regression for web → [[End-to-End Web Testing with Playwright]]; database migration mechanics → [[Integration Tests with SQLite and Testcontainers]]; refactoring strategy → [[Refactoring Legacy Code Safely]].

Snapshot testing saves the output of your code to a file the first time, you review and approve it, and later runs fail if the output changes. It's ideal when writing an assertion for each field would be tedious: settings files, migrations, exported reports, generated scripts, API payloads, log formats. In .NET the standard tool is **Verify**.

## When snapshots beat assertions

| Good fit | Poor fit |
|---|---|
| Settings JSON after a migration from v1 to v4 | A single number or boolean |
| An exported CSV/HTML report | Output that changes every run (unless you scrub it) |
| A serialised encrypted-file *header* (never decrypted contents) | Huge binary blobs |
| The full state of a view model after a command | Things you can't review by eye |
| CLI `--help` text, generated PowerShell or registry scripts | Rules you can state as a property (use [[Property-Based Testing and Fuzzing]]) |
| **Characterisation tests** before refactoring legacy code | Output you don't understand yet (you'll approve a bug) |
| HTTP request bodies your app sends to a licence or update server | |
| Roblox: the serialised shape of saved player data | |

Characterisation testing is the key use for solo devs: before refactoring scary code, snapshot what it does *now*, refactor, and prove nothing changed. If the snapshot shows a bug, approve it anyway (it's current behaviour), add a comment, and fix it in a separate commit so the diff shows exactly one behaviour change.

## Packages

- `Verify.XunitV3`: **33.7.2** was the newest seen on NuGet. It depends on `Verify` 33.7.2 and lists targets from net6.0 to net11.0. Whether it already supports xUnit v3 **4.0** cleanly is **unverified**: check the package's dependency list.
- `Verify.Xunit` (xUnit v2) stopped at 31.12.5 and its page points to `Verify.XunitV3`.
- `Verify.NUnit`, `Verify.MSTest`, `Verify.TUnit` (**unverified** name) and others exist for the other frameworks.
- Useful extras (names from the Verify ecosystem, versions not checked): `Verify.DiffPlex` (text diffs in the failure message), `Verify.Http` (snapshot `HttpClient` calls), `Verify.EntityFramework` (snapshot SQL and entities), `Verify.ImageSharp` / `Verify.ImageMagick` (image comparison).

Not run — check before use.
```xml
<PackageVersion Include="Verify.XunitV3" Version="33.7.2" />
<PackageVersion Include="Verify.DiffPlex" Version="x.y.z" />   <!-- check NuGet -->
```

### Verify 33 sponsorship check (SC021)

Checked on 2026-11-28 with .NET SDK 10.0.404 and `xunit.v3` 4.0.3:

| `Verify.XunitV3` version | Result with no extra property |
|---|---|
| 32.0.1 (newest 32.x restored) | Builds, tests run |
| 33.0.0, 33.7.2, 33.7.3 | Build fails: `SponsorCheck error SC021: No license specified. Package 'Verify' requires a SponsorCheck license property.` |

The error lists the accepted properties (set **one** in `Directory.Build.props` or the test csproj):

| Property | Meaning (from the error text) |
|---|---|
| `Verify_GitHubSponsorAccount` | You sponsor Verify on GitHub Sponsors |
| `Verify_GitHubSponsorAccount` + `Verify_SponsorshipPrivateUntil` (`yyyy-MM`) | Private sponsorship, at most 12 months out |
| `Verify_SponsorshipLicensedUntil` (`yyyy-MM`) | A time-bounded licence |
| `Verify_SponsorshipExemption` + `Verify_SponsorshipExemptionUntil` | Exemptions: `OpenSource` (no revenue, 12 months max), `SmallRevenue` (under US$10,000 annual gross revenue, 12 months max), `MaintainerConsulting` (6 months) |
| `Verify_SponsorshipLicenseIgnored=true` | Builds, but you accept you're in breach of the licence — don't |

What to do:
- Read the maintenance-fee page (https://github.com/VerifyTests/Verify/blob/main/docs/maintenance-fee.md) and decide honestly which option applies. A solo dev selling apps who earns under US$10,000 a year can claim `SmallRevenue` with an end month; re-check it when the month passes or revenue grows.
- Or stay on **32.0.1** and pin it in `Directory.Packages.props`. [[Template - .NET Solution Conventions]] pins 31.0.0, which predates the check.
- Don't let an AI assistant "fix" the build by adding `Verify_SponsorshipLicenseIgnored`. Add that to the review rules in [[Reviewing AI-Generated Code Checklist]].

Ran with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed with the exemption set; the exemption value is an example, not advice for your situation).
```xml
<PropertyGroup>
  <Verify_SponsorshipExemption>SmallRevenue</Verify_SponsorshipExemption>
  <Verify_SponsorshipExemptionUntil>2027-10</Verify_SponsorshipExemptionUntil>
</PropertyGroup>
```

## Repo hygiene (do this first)

`.gitignore`:

Not run — check before use.
```gitignore
*.received.*
```

`.gitattributes`. Keep snapshot files stable across machines:

Not run — check before use.
```gitattributes
*.verified.txt  text eol=lf working-tree-encoding=UTF-8
*.verified.xml  text eol=lf working-tree-encoding=UTF-8
*.verified.json text eol=lf working-tree-encoding=UTF-8
*.verified.html text eol=lf working-tree-encoding=UTF-8
*.verified.csv  text eol=lf working-tree-encoding=UTF-8
*.verified.png  binary
```

`*.verified.*` files are committed. They are the approved truth. `*.received.*` files are what the last failing run produced.

`.editorconfig` so editors don't "fix" snapshot files:

Not run — check before use.
```ini
[*.{received,verified}.{json,txt,xml,html,csv}]
charset = utf-8
end_of_line = lf
indent_size = unset
insert_final_newline = false
trim_trailing_whitespace = false
```

## One-time setup with a module initializer

Global settings go in one place, run before any test:

Not run — check before use.
```csharp
using System.Runtime.CompilerServices;

public static class VerifyConfig
{
    [ModuleInitializer]
    public static void Init()
    {
        VerifierSettings.InitializePlugins();          // picks up Verify.* extension packages (API name unverified)
        VerifyDiffPlex.Initialize();                   // readable text diffs in failure output
        VerifierSettings.ScrubMember("MachineName");   // never snapshot personal data
        VerifierSettings.ScrubMember("UserName");
        VerifierSettings.SortPropertiesAlphabetically(); // stable JSON key order (unverified name)
        UseProjectRelativeDirectory("Snapshots");      // all snapshots under tests/.../Snapshots
    }
}
```

Every API name in this block comes from memory of the Verify README and is **unverified** for 33.x. The ones you'll certainly find, under some name: plugin initialisation, member scrubbing, project-relative directories.

## A first test

Not run — check before use.
```csharp
using static VerifyXunit.Verifier;

public class SettingsMigrationTests
{
    [Fact]
    public Task Migrates_v1_settings_to_current()
    {
        var v1Json = File.ReadAllText("TestData/settings.v1.json");
        var migrated = SettingsMigrator.Migrate(v1Json);
        return VerifyJson(migrated);
    }

    [Fact]
    public Task Profile_editor_state_after_load()
    {
        var vm = TestFactory.ProfileEditorWith(ProfileSet.Sample());
        vm.LoadCommand.Execute(null);
        return Verify(new { vm.Name, vm.ExecutableName, vm.Error, CanSave = vm.SaveCommand.CanExecute(null) });
    }
}
```

On the first run, Verify writes `SettingsMigrationTests.Migrates_v1_settings_to_current.received.json`, fails, and (if a diff tool is installed) opens a diff. When the content is right, accept it: rename or move it to `.verified.json`, or use your diff tool's or IDE plugin's accept action. Commit the verified file.

Correction (ran 2026-11-28 on Verify 32.0.1 and 33.7.3): `VerifyJson` and `Verify(object)` write **`.txt`** files in Verify's own relaxed JSON-like format (unquoted keys and strings), not `.received.json`. A theory row with `.UseParameters(version)` is named `Class.Method_version=v1.received.txt`.

Accepting options:
- Rename the file by hand (always works).
- The Verify plugin for Rider/ReSharper, or the DiffEngine tray tool (`dotnet tool install -g DiffEngineTray`, **unverified** tool name) which shows pending snapshots and accepts with a click.
- A small script: move every `*.received.*` to `*.verified.*` **after** you've read the diffs.

Not run — check before use.
```powershell
# accept-snapshots.ps1 — only after reviewing the diffs
Get-ChildItem -Recurse -Filter "*.received.*" | ForEach-Object {
    $target = $_.FullName -replace '\.received\.', '.verified.'
    Move-Item $_.FullName $target -Force
}
```

## Parameterised snapshots

Not run — check before use.
```csharp
[Theory]
[InlineData("v1")]
[InlineData("v2")]
[InlineData("v3")]
public Task Migrates_every_old_version(string version)
{
    var json = File.ReadAllText($"TestData/settings.{version}.json");
    return VerifyJson(SettingsMigrator.Migrate(json)).UseParameters(version);
}
```

Each version gets its own verified file. Whenever you ship a new settings version, **save a real settings file from that version into `TestData/`** and add a row. That keeps every upgrade path tested forever. Use synthetic data in those files, never a real user's settings.

## Scrubbing things that change every run

Verify scrubs GUIDs and dates by default, replacing them with stable placeholders such as `Guid_1` and `DateTime_1` (default behaviour per the README as last read; check it if a snapshot shows raw values). For other volatile data:

Not run — check before use.
```csharp
[Fact]
public Task Diagnostics_bundle_manifest()
{
    var manifest = DiagnosticsBundle.CreateManifest(TestEnvironment.Fake());
    var settings = new VerifySettings();
    settings.ScrubLinesContaining("MachineName", "UserName");   // never snapshot personal data
    settings.UseDirectory("Snapshots");
    return Verify(manifest, settings);
}

[Fact]
public Task Update_feed_request() =>
    Verify(UpdateRequestBuilder.Build(TestEnvironment.Fake()))
        .ScrubInlineGuids()                         // GUIDs inside strings (unverified name)
        .IgnoreMember("RequestId")                  // drop entirely
        .ScrubLinesWithReplace(l => l.Replace(Environment.UserName, "{user}"));
```

Better still, make the code deterministic. Inject `TimeProvider`, a fixed machine-info provider and seeded IDs, so there's nothing to scrub ([[Test Doubles Mocking and OS Seams]]).

### Scrub or ignore?

| Data | Do |
|---|---|
| Timestamps, GUIDs you generate | Inject a fake clock / ID source; otherwise default scrubbing |
| Machine name, user name, paths with the user folder | Scrub (privacy) |
| Version numbers, build SHAs | Scrub or inject a fixed build info |
| Ordering that isn't meaningful (dictionary keys) | Sort before snapshotting |
| Secrets, keys, decrypted entries | **Don't produce them in the snapshot at all**: project them out |

## Verifying files, HTTP and images

Not run — check before use.
```csharp
[Fact]
public async Task Csv_export_matches()
{
    var path = Path.Combine(Directory.CreateTempSubdirectory("export-").FullName, "out.csv");
    await Exporter.WriteCsvAsync(path, SampleData.SmallPublicFieldsOnly(), TestContext.Current.CancellationToken);
    await VerifyFile(path);                         // snapshot extension follows the file's (.csv)
}
```

`Verify.Http` can record the requests a client sends through a recording handler, so you snapshot "what we send to the licence server" without a server. Image snapshots of WPF/WinUI windows are brittle (DPI, ClearType, fonts); keep them to a couple of key screens and use a tolerance comparer if you do it at all.

## In CI

- **Never auto-accept.** A missing or different snapshot must fail the build. Don't call any auto-verify setting in CI.
- DiffEngine detects CI environments and doesn't launch diff tools there (not re-checked; set `DiffEngine_Disabled=true` to be sure, **unverified** variable name).
- Upload `*.received.*` files as artefacts on failure so you can inspect them:

Not run — check before use.
```yaml
- run: dotnet test -c Release
- uses: actions/upload-artifact@v4          # major version unverified
  if: failure()
  with:
    name: received-snapshots
    path: '**/*.received.*'
```

- Line-ending differences are the classic "fails on CI only" cause. The `.gitattributes` above fixes them.

## Workflow tips

- **Review snapshots like code.** A snapshot PR diff is the behaviour change. If you accept without reading, the test is worthless.
- **Keep snapshots small and focused.** Snapshot a projection (`new { a, b, c }`) instead of a whole object graph full of noise.
- **Never snapshot secrets**: no decrypted entries, keys or tokens. For an app that stores encrypted data (a 2FA authenticator, a file encryptor), snapshot structure (entry counts, field names, KDF parameters) only.
- **One snapshot folder per test class** (`UseDirectory`) or project-relative `Snapshots/` keeps the repo tidy.
- **Delete orphaned snapshots** when you rename or delete tests; Verify can't know they're stale. A test that lists `*.verified.*` files with no matching test name is easy to write.
- **AI-written code**: snapshots are a good guard when an assistant refactors, because the assistant can't "update the assertion" without you seeing a snapshot diff in the PR.

## Snapshots in the rest of your stack

| Stack | Tool |
|---|---|
| Rust (Tauri backend) | `insta` crate with `cargo insta review` for accepting; `cargo insta test --check` in CI (**unverified** flag) |
| TypeScript (Tauri/web frontend) | Vitest `toMatchSnapshot()` / `toMatchInlineSnapshot()`, Jest the same API |
| Roblox (Luau) | Jest-Lua `expect(x).toMatchSnapshot()` (Jest 27-style API) |
| Python tools | `syrupy` plugin for pytest (7.0.3, ran 2026-12-01; see the CLI worked example) |
| Visual screenshots | Playwright `toHaveScreenshot()` for web UI. For WPF/WinUI, use screenshot diffs only for a few key screens, because DPI and font rendering make them brittle |

Not run — check before use.
```rust
// src-tauri/src/export.rs
#[cfg(test)]
mod tests {
    #[test]
    fn exports_profiles_as_toml() {
        let out = super::export_toml(&super::sample_profiles());
        insta::assert_snapshot!(out);
    }

    #[test]
    fn profile_json_shape() {
        let p = super::sample_profiles();
        // redact volatile fields; needs insta's "json" + "redactions" features
        insta::assert_json_snapshot!(p, { "[].last_used" => "[timestamp]" });
    }
}
```

Not run — check before use.
```ts
// export.test.ts (Vitest 4)
import { expect, test } from "vitest";
import { exportProfiles } from "./export";

test("export shape", () => {
  const out = exportProfiles([{ name: "Music", exe: "spotify.exe", lastUsed: "2026-11-27T10:00:00Z" }]);
  expect(out).toMatchInlineSnapshot(); // Vitest fills in the snapshot on first run; review the diff
});
```

In Vitest and Jest, `-u` / `--update` rewrites snapshots. Never run that in CI; in CI the default (`--ci` in Jest) refuses to write new snapshots.

## Snapshot rules for AI-assisted work

Snapshots are the easiest kind of test for an AI assistant to "fix" wrongly: run the update command and everything goes green. Put these rules in the repo's `CLAUDE.md`:

Not run — check before use.
```text
Snapshot rules:
- Never run an update/accept command (Verify accept script, `vitest -u`, `jest -u`,
  `cargo insta accept`, `pytest --snapshot-update`) to make a failing test pass
  unless the task is an intentional output change.
- When a snapshot fails, show the diff and say for each change whether it is intended.
- New snapshots: show the full content of the new snapshot file in the report.
- Snapshot files are reviewed in the PR like code. Unexplained changes block the merge.
```

A reviewer (human or AI) should be able to answer "why did this line of the `.verified.txt` change?" from the PR description alone. If the snapshot changed in a PR that claims to be a refactor, that is a bug until proven otherwise.

## Choosing what goes into a snapshot

| Good snapshot content | Bad snapshot content |
|---|---|
| A projection of what users see: exported file text, CLI output, API response body, view-model display state | Whole object graphs with internal caches, timestamps and IDs |
| Output small enough to read in a diff (under ~200 lines) | 5,000-line dumps nobody reviews |
| Stable ordering (sorted keys, sorted lists where order doesn't matter) | Dictionary or hash-set order that changes by runtime |
| Redacted structure of sensitive data (`"apiKey": "[redacted]"`) | Real tokens, emails, file paths from the developer's machine |

If a snapshot is mostly noise, project the object first (`new { order.Total, order.Lines.Count, order.Status }`) and snapshot that.

## Golden-file tests for CLIs and file generators

For a CLI, stdout, stderr and the exit code are the public API. Snapshot stdout for representative inputs, assert stderr and exit codes directly, and keep the clock fixed. The worked example below (Python, syrupy) ran on 2026-12-01; the same shape works with Verify (`await Verify(output)` after capturing `Console.Out`), Vitest (`toMatchFileSnapshot`) or insta.

## Decision guide

| If… | Then… |
|---|---|
| Output has more than ~5 fields you care about | Snapshot a projection |
| You're about to refactor untested code | Characterisation snapshots first |
| A new settings/file version ships | Save a sample from it into `TestData/` and add a row |
| The snapshot changes every run | Inject determinism first, scrub second |
| The output contains secrets | Project them out; never snapshot them |
| You can state a rule that always holds | Property test instead |

## Worked example

**Target: per-app profile settings migration in an example audio-switcher tray tool.** The tool stores per-app profiles (`spotify.exe` → output volume). Version 1 stored volume as a 0–100 percentage; version 2 stores the 0–63 hardware step the USB audio device uses; version 3 adds per-profile output-device targeting and a `restoreOnExit` flag. Every user who skipped a version must still upgrade cleanly. A bad migration silently resets someone's carefully tuned profiles — exactly what snapshots catch.

**Step 1 — keep a sample from every shipped version.** Put synthetic files (never a real user's) in `TestData/settings.v1.json`, `settings.v2.json`. Here they're inline for brevity.

**Step 2 — global config** in a module initializer: scrub machine and user names, put snapshots under `Snapshots/`.

**Step 3 — one theory row per shipped version, plus a diagnostics privacy test.**

Ran with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built and tests passed: `xunit.v3` 4.0.3 with `Verify.XunitV3` 32.0.1, and with 33.7.3 plus the sponsorship property); only names changed since — re-run before use.
```csharp
using System.Runtime.CompilerServices;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace ExampleAudioSwitcher.Core.Tests;

public static class VerifyConfig
{
    [ModuleInitializer]
    public static void Init()
    {
        VerifierSettings.ScrubMember("MachineName");
        VerifierSettings.ScrubMember("UserName");
        UseProjectRelativeDirectory("Snapshots");
    }
}

public static class ProfileSettingsMigrator
{
    public const int CurrentVersion = 3;

    public static string Migrate(string json)
    {
        var root = JsonNode.Parse(json)!.AsObject();
        var version = root["version"]?.GetValue<int>() ?? 1;
        if (version < 2)
        {
            // v1 stored volume as 0-100 percent; v2 stores the device's 0-63 hardware step
            foreach (var p in root["profiles"]!.AsArray())
            {
                var pct = p!["volume"]!.GetValue<int>();
                p["volumeStep"] = (int)Math.Round(pct * 63 / 100.0);
                p.AsObject().Remove("volume");
            }
            version = 2;
        }
        if (version < 3)
        {
            // v3 adds per-profile output targeting; default = all outputs
            foreach (var p in root["profiles"]!.AsArray())
                p!["outputs"] ??= new JsonArray("*");
            root["restoreOnExit"] ??= true;
            version = 3;
        }
        root["version"] = version;
        return root.ToJsonString(new JsonSerializerOptions { WriteIndented = true });
    }
}

public class ProfileMigrationTests
{
    [Theory]
    [InlineData("v1", """{ "version": 1, "profiles": [ { "exe": "spotify.exe", "volume": 80 }, { "exe": "discord.exe", "volume": 100 } ] }""")]
    [InlineData("v2", """{ "version": 2, "profiles": [ { "exe": "spotify.exe", "volumeStep": 50 } ] }""")]
    public Task Migrates_every_shipped_version_to_current(string version, string json) =>
        VerifyJson(ProfileSettingsMigrator.Migrate(json)).UseParameters(version);

    [Fact]
    public Task Diagnostics_hide_machine_and_user() =>
        Verify(new { MachineName = Environment.MachineName, UserName = Environment.UserName, ActiveProfile = "spotify.exe", Level = 50 });
}
```

The test csproj used: `OutputType=Exe`, `GenerateDocumentationFile=true`, `xunit.v3` 4.0.3, `Verify.XunitV3`, `<Using Include="Xunit" />`, and the `global.json` `"test": { "runner": "Microsoft.Testing.Platform" }` entry from [[Template - .NET Solution Conventions]].

**Step 4 — first run fails on purpose.** `dotnet test` reported `total: 3, failed: 3` and wrote three `.received.txt` files. Read each one before accepting. The v1 snapshot that was approved:

```text
{
  version: 3,
  profiles: [
    {
      exe: spotify.exe,
      volumeStep: 50,
      outputs: [
        *
      ]
    },
    {
      exe: discord.exe,
      volumeStep: 63,
      outputs: [
        *
      ]
    }
  ],
  restoreOnExit: true
}
```

Review questions while reading it: is 80% → 50 right (80 × 63 / 100 = 50.4, rounded)? Is 100% → 63 the maximum? Is the old `volume` key gone? Does every profile get `outputs`? The diagnostics snapshot showed `MachineName: {Scrubbed}` and `UserName: {Scrubbed}`, proving the global scrubbers work.

**Step 5 — accept and rerun.** Rename `.received.` → `.verified.` (or use the accept script above); the second run passed `total: 3, succeeded: 3`. Commit the `.verified.txt` files with the migration code.

**Step 6 — when v4 ships**, add a `v3` row with a real (synthetic) v3 file. If a refactor changes the v1 output, the PR shows the snapshot diff and you decide whether that change is intended.

### Second worked example: snapshot-testing a Python CLI (ran 2026-12-01)

**Target:** `renamer`, a small CLI that plans file renames to `YYYY-MM-DD title.ext` and only touches disk with `--apply`. Risks: output format changes that break scripts parsing it, Unicode names mangled, dry run accidentally renaming files.

Ran on 2026-12-01 on Windows with Python 3.15.0, pytest 9.2.0 and syrupy 7.0.3: `pytest --snapshot-update` generated 2 snapshots (4 passed), then a plain `pytest` run reported "2 snapshots passed, 4 passed".

```python
# renamer.py
"""renamer: plan file renames as 'YYYY-MM-DD title.ext' without touching disk unless --apply."""
from __future__ import annotations
import argparse, json, re, sys
from datetime import date
from pathlib import Path

def plan(folder: Path, today: date) -> list[dict]:
    out = []
    for p in sorted(folder.iterdir(), key=lambda p: p.name.lower()):
        if not p.is_file():
            continue
        stem = re.sub(r"[\s_]+", " ", p.stem).strip().lower()
        new = f"{today.isoformat()} {stem}{p.suffix.lower()}"
        if new != p.name:
            out.append({"from": p.name, "to": new})
    return out

def main(argv: list[str] | None = None, today: date | None = None) -> int:
    ap = argparse.ArgumentParser(prog="renamer")
    ap.add_argument("folder", type=Path)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--apply", action="store_true")
    a = ap.parse_args(argv)
    if not a.folder.is_dir():
        print(f"error: not a folder: {a.folder}", file=sys.stderr)
        return 2
    steps = plan(a.folder, today or date.today())
    if a.json:
        print(json.dumps(steps, indent=2, ensure_ascii=False))
    else:
        for s in steps:
            print(f"{s['from']}  ->  {s['to']}")
    if a.apply:
        for s in steps:
            (a.folder / s["from"]).rename(a.folder / s["to"])
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
```

```python
# tests/test_renamer_snapshots.py   (pytest.ini: [pytest] pythonpath = .)
from datetime import date
from pathlib import Path
import renamer

FIXED = date(2026, 12, 1)

def make(tmp_path: Path, *names: str) -> Path:
    for n in names:
        (tmp_path / n).write_text("x", encoding="utf-8")
    return tmp_path

def test_plan_text_output(tmp_path, capsys, snapshot):
    folder = make(tmp_path, "Holiday_Photo.JPG", "notes  draft.md", "Café menu.PDF")
    code = renamer.main([str(folder)], today=FIXED)
    out = capsys.readouterr()
    assert code == 0
    assert out.err == ""
    assert out.out == snapshot

def test_plan_json_output(tmp_path, capsys, snapshot):
    folder = make(tmp_path, "B.txt", "a.TXT")
    renamer.main([str(folder), "--json"], today=FIXED)
    assert capsys.readouterr().out == snapshot

def test_missing_folder_exit_code(tmp_path, capsys):
    code = renamer.main([str(tmp_path / "nope")], today=FIXED)
    assert code == 2
    assert "not a folder" in capsys.readouterr().err

def test_dry_run_touches_nothing(tmp_path, capsys):
    folder = make(tmp_path, "Report.DOCX")
    renamer.main([str(folder)], today=FIXED)
    assert [p.name for p in folder.iterdir()] == ["Report.DOCX"]
```

The generated `tests/__snapshots__/test_renamer_snapshots.ambr` (committed, reviewed):

```text
# serializer version: 1
# name: test_plan_json_output
  '''
  [
    {
      "from": "a.TXT",
      "to": "2026-12-01 a.txt"
    },
    {
      "from": "B.txt",
      "to": "2026-12-01 b.txt"
    }
  ]
  
  '''
# ---
# name: test_plan_text_output
  '''
  Café menu.PDF  ->  2026-12-01 café menu.pdf
  Holiday_Photo.JPG  ->  2026-12-01 holiday photo.jpg
  notes  draft.md  ->  2026-12-01 notes draft.md
  
  '''
# ---
```

What the snapshot made visible on review: the sort is case-insensitive (`a.TXT` before `B.txt`), double spaces collapse, and non-ASCII survives in JSON because of `ensure_ascii=False`. Each of those is now a pinned decision. Exit code and stderr are asserted directly, because a snapshot of "error: not a folder: C:\Users\…\nope" would contain a machine-specific path. In CI, run plain `pytest` (never `--snapshot-update`); syrupy fails on unused snapshots only with `--snapshot-warn-unused` turned off (**unverified** default; check `pytest --help` for the syrupy flags in your version).

## Pitfalls

- **Accepting without reading.** The test now locks in the bug. Fix: read every line of the diff.
- **Snapshotting whole object graphs.** Noise hides the change. Fix: anonymous projections.
- **CRLF vs LF.** Fails on CI only. Fix: `.gitattributes`.
- **Personal data in snapshots** (user names in paths). Privacy leak in git history. Fix: scrub members/paths globally.
- **Auto-verify left on.** Every change "passes". Fix: never in CI; avoid locally too.
- **Orphaned `.verified` files.** Confusing later. Fix: delete with the test.
- **Pixel snapshots of desktop windows.** Flaky across machines. Fix: very few, with tolerance, or none.

- **AI or developer runs the update command to get green.** Fix: snapshot rules in `CLAUDE.md`, and a PR check that lists changed snapshot files.
- **Machine-specific paths in snapshots.** Fails on every other machine. Fix: scrub the temp folder (Verify scrubs some paths by default; syrupy needs a custom matcher or assert those lines directly).
- **Snapshotting output that sorts differently per OS** (directory listing order). Fix: sort explicitly in the code, as the CLI example does.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Snapshotting an entire DTO graph including `CreatedAt` and `Id` | Project to user-visible fields; inject clocks and ID generators |
| Accepting all received files after a refactor | Review each diff; a refactor should change nothing |
| Using snapshots for a single number or boolean | Plain assertion |
| Writing a new snapshot test and never showing its content | Paste the new `.verified.*` / `.ambr` / `.snap` content in the report |
| Committing `*.received.*` files | `.gitignore` them ("Repo hygiene" above) |

## Checklist

- [ ] `.gitignore` has `*.received.*`; `.gitattributes` normalises verified files
- [ ] Module initializer with global scrubbers for machine/user names
- [ ] A `TestData/` sample for every shipped settings/database version
- [ ] CI uploads received files on failure and never auto-accepts
- [ ] No secrets or personal data in any `.verified.*` file (search before release)

- [ ] Snapshot rules for AI assistants in the repo's `CLAUDE.md`
- [ ] CLI tools: stdout snapshots plus direct exit-code and stderr assertions

### What great looks like

- Every snapshot is small enough to read, deterministic without heavy scrubbing, and named after the behaviour it pins.
- Snapshot files change only in PRs whose description explains the output change.
- CI never writes snapshots; a missing snapshot fails the run.
- Old shipped data files (settings, saves, exports) each have an upgrade snapshot.

## Quick reference

| Verify call | Use |
|---|---|
| `Verify(obj)` | Serialise an object |
| `VerifyJson(string)` | Pretty-print and compare JSON text |
| `VerifyFile(path)` | Compare a file by extension |
| `.UseParameters(x)` | One snapshot per theory row |
| `.UseDirectory("Snapshots")` | Folder for this test's snapshots |
| `.ScrubLinesContaining(...)` | Remove lines |
| `.IgnoreMember("X")` | Drop a property |
| `VerifierSettings.ScrubMember("X")` | Global scrub |
| `UseProjectRelativeDirectory("Snapshots")` | Global snapshot folder (ran 2026-11-28) |

## FAQ

**Why does my build fail with `SponsorCheck error SC021` after updating Verify?** Verify 33.x requires a sponsorship or exemption MSBuild property. Set the one that honestly applies, or pin 32.0.1; see the SC021 section above.

**Does Verify.XunitV3 work with xUnit v3 4.x?** Yes: 32.0.1 and 33.7.3 both ran with `xunit.v3` 4.0.3 under Microsoft.Testing.Platform on 2026-11-28.

**Why is my snapshot a `.txt` file, not `.json`?** Verify serialises objects (and `VerifyJson` input) to its own readable format in `.txt`. Use `VerifyFile` if you need the real file format kept.

**Should snapshot files be committed?** Commit `*.verified.*`, ignore `*.received.*`, and force LF endings in `.gitattributes` so CI on another OS matches.

**When should I prefer plain assertions?** When you care about one or two values, or can state a rule that always holds (then use a property test, see [[Property-Based Testing and Fuzzing]]).

**How do I stop dates and GUIDs breaking snapshots?** Inject `TimeProvider` and ID sources first ([[Test Doubles Mocking and OS Seams]]); rely on Verify's default scrubbing second.

**Can CI accept new snapshots automatically?** Never. A missing or changed snapshot must fail; upload the `.received` files as an artefact and accept them locally after reading.

**Can I snapshot a view model?** Yes, snapshot a projection of the properties a user would see after a command; see [[Testing MVVM View Models]].

**What about encrypted data?** Snapshot structure only (headers, KDF parameters, entry counts), never decrypted values; see [[Local Data Storage and Encryption]].

**How do I snapshot-test a CLI?** Capture stdout (pytest `capsys`, `Console.SetOut`, `execa` in Node), fix the clock, snapshot stdout, and assert the exit code and stderr directly. See the Python example above (ran 2026-12-01).

**What's the Python equivalent of Verify?** syrupy (7.0.3 on PyPI on 2026-12-01): a `snapshot` fixture, `.ambr` files under `__snapshots__`, `--snapshot-update` to accept.

**An AI changed 40 snapshot files in a refactor PR. What now?** Treat it as a behaviour change until each diff is explained. Revert the snapshot changes, re-run, and look at what actually differs.

## Unverified / changes fast

- Verify 33.x sponsorship rules can change; re-read the SC021 error text and the maintenance-fee page when upgrading.
- Verify.XunitV3 support for xUnit v3 4.0 (confirmed working with 4.0.3 on 2026-11-28); exact names of global settings APIs in 33.x (`InitializePlugins`, `SortPropertiesAlphabetically`, `ScrubInlineGuids`).
- DiffEngine CI detection variable and the DiffEngineTray tool name.
- `cargo insta test --check` flag; syrupy status.

- Verify.XunitV3 33.8.0 was the newest on NuGet on 2026-12-01 (newer than the 33.7.x builds that ran on 2026-11-28; SC021 behaviour assumed unchanged, not re-run).
- syrupy 7.0.3 confirmed on 2026-12-01 (replaces the "unverified current status" in the stack table); its unused-snapshot flags not checked.

## Real-world references

- [[Template - .NET Solution Conventions]] — central package pins (Verify.XunitV3 31.0.0, xunit.v3 4.0.3) and test project props the worked example follows.
- [[Template - WPF Tray Utility]] — the tray-app shape whose settings migration is tested above.
- [[Errors and Fixes - .NET Build and Runtime]] — where to record SC021 and other build errors you hit.
- [[Reviewing AI-Generated Code Checklist]] — snapshot diffs are review material; watch for licence-bypass properties.
- [[Reference Repos - Windows Desktop Apps]] — desktop apps whose test suites use approval/snapshot tests.
- Verify README and docs — https://github.com/VerifyTests/Verify
- Verify maintenance fee (the SC021 rules) — https://github.com/VerifyTests/Verify/blob/main/docs/maintenance-fee.md
- insta (Rust snapshots) — https://insta.rs/

## Sources

- Local build check 2026-11-28 (.NET SDK 10.0.404): Verify.XunitV3 32.0.1 builds; 33.0.0/33.7.2/33.7.3 fail with SponsorCheck SC021 until a sponsorship property is set; `.txt` snapshot naming and `UseParameters` file names observed.
- https://nuget.org/packages/Verify.XunitV3/ — 33.7.2, targets net6.0–net11.0
- https://feed.nuget.org/packages/Verify.XunitV3
- https://www.nuget.org/packages/verify.xunit — v2 package frozen at 31.12.5
- https://www.nuget.org/packages/Verify
- https://www.nuget.org/packages/Verify.NUnit
- https://github.com/VerifyTests/Verify — README for scrubbers and settings (from memory, not re-fetched 2026-11)
- https://insta.rs/ — insta crate (from memory, not re-fetched 2026-11)
- https://main.vitest.dev/blog/vitest-4 — Vitest 4 (checked 2026-11)

- Python CLI snapshot example — run locally with pytest 9.2.0 and syrupy 7.0.3 on Python 3.15.0, 2026-12-01
- https://api.nuget.org/v3-flatcontainer/verify.xunitv3/index.json — 33.8.0 newest (checked 2026-12-01)
- https://github.com/syrupy-project/syrupy — `snapshot` fixture and `--snapshot-update` (version from PyPI install, 2026-12-01)

## Related

- Added 2026-12-01: [[Visual Regression Testing Across Web, Desktop and Games]] (image snapshots)
- [[Testing & Quality MOC]] · [[Integration Tests with SQLite and Testcontainers]]
- [[Property-Based Testing and Fuzzing]] · [[Testing MVVM View Models]]
- [[Refactoring Legacy Code Safely]] · [[Local Data Storage and Encryption]]
- [[Testing TypeScript, Python and Rust Code]] · [[Testing Roblox Games]]

- [[CLI Tools Build Guide]] · [[Template - .NET CLI Tool]] · [[Cookbook - Python Automation Recipes]]
