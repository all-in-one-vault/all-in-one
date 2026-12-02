---
created: 2026-11-28
updated: 2026-12-01
tags: [software, testing, coverage, mutation-testing, stryker]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Measure whether tests are worth anything: code coverage in .NET under VSTest and Microsoft.Testing.Platform (Microsoft CodeCoverage, coverlet.MTP, coverlet.collector), ReportGenerator, Vitest/cargo/pytest coverage, and mutation testing with Stryker.NET 5.x (MTP runner preview), StrykerJS, cargo-mutants and mutmut, with CI wiring and sensible thresholds."
use-when: ["finding untested risky code", "checking whether AI-written or old tests actually catch bugs", "setting up coverage reports under .NET 10 and Microsoft.Testing.Platform", "running Stryker.NET on a critical module", "deciding on coverage or mutation-score thresholds for CI"]
stack: [csharp, dotnet, coverlet, stryker, typescript, vitest, rust, python, github-actions]
level: intermediate
verified: 2026-11-28
---

# Mutation Testing and Code Coverage

> [!summary] TL;DR
> - **Coverage** says which lines ran during tests. **Mutation testing** says whether the tests would **fail if the code were wrong**. Coverage is a flashlight; mutation score is the better quality signal for critical code.
> - .NET 10 with **Microsoft.Testing.Platform**: use **`Microsoft.Testing.Extensions.CodeCoverage`** (`dotnet test --coverage --coverage-output-format cobertura`) or **`coverlet.MTP`** (`--coverlet`). **`coverlet.collector` only works in VSTest mode.**
> - HTML reports: **ReportGenerator**. Don't gate on total coverage; look at risky modules and at **changed lines** per PR.
> - **Stryker.NET 5.1.0** (NuGet, 10 Nov 2026) mutates C#; its **MTP runner** has been in **preview since 4.13** (`--test-runner mtp`). Run it on vault, licensing, parsers and migrations, not the whole app.
> - Other stacks: Vitest coverage (`@vitest/coverage-v8`), StrykerJS, `cargo llvm-cov`, cargo-mutants, `pytest-cov`, mutmut.

## Use this note when

- You want to know which risky code has no tests.
- You suspect tests are shallow (common with AI-generated tests).
- You're wiring coverage into CI after moving to MTP.
- **Read instead:** what to test first → [[Solo Developer Testing Strategy]]; framework setup → [[Unit Testing in .NET]]; reviewing tests → [[Code Review for a Solo Developer]].

## Coverage vs mutation score

| | Coverage | Mutation testing |
|---|---|---|
| Question | Did this line run? | Would a test fail if this line were wrong? |
| Cost | Seconds | Minutes to hours (runs tests once per mutant) |
| Fooled by | Tests with no assertions | Equivalent mutants (changes that don't change behaviour) |
| Use for | Finding untested code | Judging test quality on critical code |
| Gate in CI? | Changed-lines coverage, softly | Threshold on a few critical projects, or nightly |

A test that calls `VaultCodec.Decrypt` and asserts nothing gives 100% coverage of `Decrypt` and a mutation score near 0%.

## Coverage in .NET

### Which package for which runner

| Runner mode | Package | Command |
|---|---|---|
| **MTP** (`global.json` `test.runner` set; xUnit v3 4.x, MSTest 4) | `Microsoft.Testing.Extensions.CodeCoverage` (18.10.0 shown in xUnit docs) | `dotnet test --coverage --coverage-output-format cobertura` |
| **MTP** | `coverlet.MTP` (8.0.1 seen) | `dotnet test --coverlet --coverlet-output-format cobertura` |
| **VSTest** (older projects) | `coverlet.collector` | `dotnet test --collect:"XPlat Code Coverage"` |
| VSTest, MSBuild integration | `coverlet.msbuild` (10.1.1 seen) | `dotnet test /p:CollectCoverage=true` |

Facts (checked 2026-11):
- The coverlet README warns that `coverlet.collector` and `coverlet.msbuild` rely on VSTest and **don't work with MTP**; `coverlet.MTP` is the MTP-native version.
- Microsoft's code-coverage extension options: `--coverage`, `--coverage-output`, `--coverage-output-format` (`coverage`, `xml`, `cobertura`), `--coverage-settings` (a `.runsettings` file). Don't set `--coverage-output` to one file name when `dotnet test` runs several projects; reports overwrite each other.
- One Microsoft page still says there's no coverlet MTP extension; it's out of date relative to the coverlet.MTP package.

### Set it up (MTP)

Not run — check before use.
```powershell
dotnet add tests/MyApp.Core.Tests package Microsoft.Testing.Extensions.CodeCoverage
dotnet test --coverage --coverage-output-format cobertura
dotnet tool install -g dotnet-reportgenerator-globaltool
reportgenerator -reports:"**/*.cobertura.xml" -targetdir:"coverage" -reporttypes:"Html;MarkdownSummaryGithub"
start coverage\index.html
```

Exclude generated and UI-shell code so the numbers mean something. With the Microsoft extension, a `.runsettings` file does it:

Not run — check before use.
```xml
<!-- tests/coverage.runsettings — element names follow the Microsoft code coverage format (unverified for 18.x) -->
<RunSettings>
  <DataCollectionRunSettings>
    <DataCollectors>
      <DataCollector friendlyName="Code Coverage">
        <Configuration>
          <CodeCoverage>
            <ModulePaths>
              <Include><ModulePath>.*MyApp\.Core\.dll$</ModulePath></Include>
            </ModulePaths>
            <Attributes>
              <Exclude>
                <Attribute>^System\.Diagnostics\.CodeAnalysis\.ExcludeFromCodeCoverageAttribute$</Attribute>
                <Attribute>^System\.CodeDom\.Compiler\.GeneratedCodeAttribute$</Attribute>
              </Exclude>
            </Attributes>
          </CodeCoverage>
        </Configuration>
      </DataCollector>
    </DataCollectors>
  </DataCollectionRunSettings>
</RunSettings>
```

Not run — check before use.
```powershell
dotnet test --coverage --coverage-output-format cobertura --coverage-settings tests/coverage.runsettings
```

Mark thin OS wrappers with `[ExcludeFromCodeCoverage]` only if they're covered by contract tests elsewhere ([[Test Doubles Mocking and OS Seams]]), and say so in a comment.

### Reading coverage usefully

1. Sort the report by **risk**, not by percentage. Look at `Vault`, `Licensing`, `Import`, `Migrations` first.
2. Look for **uncovered branches** (the `else`, the `catch`) in those classes. Error paths are where untested bugs hide.
3. Ignore low coverage in XAML code-behind, DI composition, and P/Invoke declarations.
4. For PRs, check **coverage of the changed lines** (ReportGenerator can't diff by itself; Codecov and similar services can, **unverified** current free tiers). A simpler habit: open the HTML report for the files the PR touched.

## Mutation testing with Stryker.NET

Stryker changes your code in small ways (mutants): `<` to `<=`, `&&` to `||`, removes a statement, flips a boolean, empties a string. Then it runs your tests. If a test fails, the mutant is **killed** (good). If all tests pass, it **survived**: your tests don't check that behaviour.

### Status (checked 2026-11)

- NuGet lists **`dotnet-stryker` / `stryker` 5.1.0**, dated 10 Nov 2026 (4.13.0 was 4 Mar 2026).
- An **MTP test runner** arrived **in preview in 4.13** (blog post 13 Mar 2026). Enable with `--test-runner mtp` or `"test-runner": "mtp"` in config. Limitations at the time: still preview, **partial coverage analysis** (can skip uncovered mutants but can't yet pick tests per mutant, so it's slower), **no .NET Framework test projects**. Whether 5.x made it the default is **unverified**.
- Microsoft's docs have a general mutation-testing page that describes Stryker.NET.

### Run it

Not run — check before use.
```powershell
dotnet tool install -g dotnet-stryker          # or a local tool manifest: dotnet new tool-manifest; dotnet tool install dotnet-stryker
cd tests/MyApp.Core.Tests
dotnet stryker --test-runner mtp --project MyApp.Core.csproj --mutate "**/Vault/**/*.cs" --mutate "**/Licensing/**/*.cs"
# report: StrykerOutput/<timestamp>/reports/mutation-report.html
```

`stryker-config.json` next to the test project:

Not run — check before use.
```json
{
  "stryker-config": {
    "project": "MyApp.Core.csproj",
    "test-runner": "mtp",
    "mutate": [
      "**/Vault/**/*.cs",
      "**/Licensing/**/*.cs",
      "**/Import/**/*.cs",
      "!**/*.g.cs"
    ],
    "reporters": ["html", "progress", "markdown"],
    "thresholds": { "high": 85, "low": 70, "break": 60 },
    "concurrency": 4,
    "since": { "enabled": false, "target": "main" }
  }
}
```

Option names (`thresholds.break`, `since`, `concurrency`) are from Stryker.NET docs as last read (**unverified** for 5.x); `test-runner: mtp` is confirmed by the Stryker blog. `break` makes the run fail below that score. `since` mutates only code changed relative to a branch, which keeps PR runs short.

### Reading the report

| Status | Meaning | Action |
|---|---|---|
| Killed | A test failed | Good |
| Survived | No test noticed | Add or sharpen a test, unless it's equivalent |
| No coverage | No test even ran the code | Write a test (or accept, for non-critical code) |
| Timeout | Mutant caused an infinite loop; counts as killed | Fine |
| Compile error | Mutant didn't compile | Ignored |
| Ignored | Filtered by config | — |

Example: Stryker changes `if (failedAttempts >= 5) Lock();` to `> 5` and it survives. Your tests check 3 attempts and 10, never exactly 5. Add `Locks_on_exactly_fifth_failure`.

**Equivalent mutants** (the change doesn't alter behaviour) will always survive. Don't contort tests to kill them; mark them with a `// Stryker disable once <mutator>` comment and a reason (comment syntax **unverified**).

### Where to run it

| Code | Mutation testing? |
|---|---|
| Vault crypto wrapper, file format, KDF parameter checks | Yes, aim 85%+ |
| Licence validation, trial expiry | Yes |
| Import parsers, migrations | Yes |
| View models | Sometimes, after big refactors |
| UI code-behind, DI setup, logging | No |

Run it locally before a release that touches those areas, or nightly in CI. A full run on a whole desktop app takes too long to be worth it.

## Other stacks

### TypeScript (Vitest 4)

Not run — check before use.
```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",                       // needs @vitest/coverage-v8
      reporter: ["text", "html", "lcov"],
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.d.ts", "src/main.ts"],
      thresholds: { lines: 70, branches: 60 },   // soft floor; raise per module
    },
  },
});
```

Not run — check before use.
```powershell
npx vitest run --coverage
npm i -D @stryker-mutator/core @stryker-mutator/vitest-runner
npx stryker init         # choose vitest; then:
npx stryker run
```

Vitest 4 (22 Oct 2025, with 4.1 in 2026) made Browser Mode stable; coverage works in browser mode too (**unverified** details). StrykerJS has a Vitest runner plugin (**unverified** current version).

### Rust

Not run — check before use.
```powershell
cargo install cargo-llvm-cov
cargo llvm-cov --html                 # target/llvm-cov/html/index.html
cargo install cargo-mutants
cargo mutants --package my_crate      # mutation testing; results in mutants.out/
```

`cargo-llvm-cov` and `cargo-mutants` versions and Windows behaviour not checked 2026-11 (**unverified**).

### Python

Not run — check before use.
```powershell
pip install pytest-cov mutmut
pytest --cov=mytool --cov-report=html
mutmut run                            # mutmut 3 config in pyproject (unverified)
```

### Roblox

There's no mainstream coverage or mutation tool for Luau in Roblox (**unverified** as of 2026-11). Do mutation testing by hand on critical modules: break the receipt handler on purpose and check a spec fails ([[Testing Roblox Games]]).

## CI wiring

Not run — check before use.
```yaml
# coverage on every PR (report only), mutation nightly on critical code
name: quality
on:
  pull_request:
  schedule: [{ cron: "0 2 * * *" }]

jobs:
  coverage:
    if: github.event_name == 'pull_request'
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7                  # major versions unverified; pin to SHAs
      - uses: actions/setup-dotnet@v6
        with: { global-json-file: global.json }
      - run: dotnet test -c Release --coverage --coverage-output-format cobertura
      - run: dotnet tool install -g dotnet-reportgenerator-globaltool
      - run: reportgenerator -reports:"**/*.cobertura.xml" -targetdir:coverage -reporttypes:"Html;MarkdownSummaryGithub"
      - run: Get-Content coverage/SummaryGithub.md >> $env:GITHUB_STEP_SUMMARY
        shell: pwsh
      - uses: actions/upload-artifact@v4
        with: { name: coverage, path: coverage/ }

  mutation:
    if: github.event_name == 'schedule'
    runs-on: windows-latest
    timeout-minutes: 90
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with: { global-json-file: global.json }
      - run: dotnet tool restore                   # dotnet-stryker in .config/dotnet-tools.json
      - run: dotnet stryker --config-file tests/MyApp.Core.Tests/stryker-config.json
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: mutation-report, path: '**/StrykerOutput/**/reports/*' }
```

The ReportGenerator `MarkdownSummaryGithub` output file name (`SummaryGithub.md`) is **unverified**; check the target folder after the first run.

## Thresholds that work for one person

| Metric | Suggested rule |
|---|---|
| Total line coverage | No gate. Watch the trend |
| Coverage of `Vault`, `Licensing`, `Import`, `Migrations` | Aim 90%+ lines, and every `catch` branch hit |
| Changed-lines coverage on a PR | Look at it; write tests for uncovered risky lines |
| Mutation score on critical modules | Fail nightly below ~60%; aim 80–85% |
| Mutation score elsewhere | Not measured |

## Versions checked 2026-12-01

| Tool | Newest seen | Change since the note was written |
|---|---|---|
| Stryker.NET (`dotnet-stryker`) | **5.2.0** | Newer than the 5.1.0 named above; MTP runner status in 5.2 not re-checked |
| StrykerJS (`@stryker-mutator/core`) | 10.1.1 | |
| mutmut | 3.9.0 | |
| cargo-mutants | 27.1.0 | |
| `Microsoft.Testing.Extensions.CodeCoverage` | 18.12.0 | Newer than 18.10.0 |

## Mutation testing as the check on AI-written tests

AI assistants produce tests that execute every line (high coverage) but assert little. Mutation testing is the direct answer to "would these tests notice if the code were wrong?". A practical rule for repos where an agent writes tests:

1. Coverage is reported, never gated.
2. For files in the risk table's 6–9 band ([[Solo Developer Testing Strategy]]), every PR that adds tests runs mutation testing **on the changed files only** (Stryker `--since`, cargo-mutants `--in-diff`, or the mini tool below).
3. Surviving mutants are listed in the PR. Each one is either killed with a new assertion or explained (equivalent mutant, logging text).
4. The agent's verification block includes the mutation line: `mutants 21, killed 18, survived 3 → added 2 assertions, 1 equivalent`.

## A tiny mutation tester for stacks without one

Luau, GDScript and small scripts have no mainstream mutation tool. A 50-line script that flips operators one at a time and re-runs the tests gives most of the value. It also works as a quick check in any language.

Ran on 2026-12-01 (Python 3.15.0) against the Discord `daily.ts` example from [[Solo Developer Testing Strategy]] with `npx vitest run test/daily.test.ts` as the test command: **21 mutants, 18 killed, 3 survived (86%)**.
```python
"""minimut.py — tiny mutation tester for stacks with no Stryker (Luau, GDScript) or for a quick check.
Usage: python minimut.py <file> "<test command>"
Applies one mutation at a time, runs the tests, restores the file, and reports survivors."""
import re, subprocess, sys
from pathlib import Path

MUTATIONS = [
    (r"<=", "<"), (r"(?<![<>=!])<(?![=<])", "<="), (r">=", ">"), (r"(?<![<>=!-])>(?![=>])", ">="),
    (r"===", "!=="), (r"!==", "==="), (r"==(?!=)", "~="), (r"~=", "=="),
    (r"\+(?![+=])", "-"), (r"(?<![-=])-(?![->=])", "+"),
    (r"\btrue\b", "false"), (r"\bfalse\b", "true"), (r"\band\b", "or"), (r"&&", "||"),
]

def main(path: str, cmd: str) -> int:
    src_file = Path(path)
    original = src_file.read_text(encoding="utf-8")
    if subprocess.run(cmd, shell=True, capture_output=True).returncode != 0:
        print("Tests fail before mutating; fix them first."); return 2
    killed = survived = 0
    lines = original.split("\n")
    try:
        for n, line in enumerate(lines):
            code = line.split("//")[0].split("--")[0] if not line.lstrip().startswith(("import", "export type")) else ""
            for pat, rep in MUTATIONS:
                for m in re.finditer(pat, code):
                    mutated = lines.copy()
                    mutated[n] = line[:m.start()] + rep + line[m.end():]
                    src_file.write_text("\n".join(mutated), encoding="utf-8")
                    ok = subprocess.run(cmd, shell=True, capture_output=True).returncode == 0
                    if ok:
                        survived += 1
                        print(f"SURVIVED line {n+1}: {line.strip()}  [{m.group(0)} -> {rep}]")
                    else:
                        killed += 1
    finally:
        src_file.write_text(original, encoding="utf-8")
    total = killed + survived
    print(f"mutants: {total}, killed: {killed}, survived: {survived}, score: {killed / total:.0%}" if total else "no mutants")
    return 1 if survived else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
```

Output of that run:

```text
SURVIVED line 23: return { kind: "too_soon", retryAtUnix: Math.floor((last + DAY_MS) / 1000) };  [+ -> -]
SURVIVED line 33: ? { content: `+${r.amount} coins (balance ${r.balance})`, ephemeral: false }  [+ -> -]
SURVIVED line 33: ? { content: `+${r.amount} coins (balance ${r.balance})`, ephemeral: false }  [false -> true]
mutants: 21, killed: 18, survived: 3, score: 86%
```

All three survivors are real gaps, even in a suite that had already passed a hand-made boundary mutation: no test checks the `retryAtUnix` value (users could be told the wrong retry time), and no test checks the "claimed" message (its text and that it's public). Two assertions kill them: `expect(r).toEqual({ kind: "too_soon", retryAtUnix: ... })` with the exact expected timestamp, and a `toMessage` test for the claimed case.

Limits: it's line-and-regex based, mutates inside strings (as the template-literal `+` above shows), runs the whole test command per mutant (slow for big suites), and isn't a substitute for Stryker where Stryker exists. It always restores the file in a `finally`, but run it on a clean working tree so `git diff` can prove nothing was left behind. For Luau, point it at a module and a Lune or Jest-Lua command; the `~=` / `and` mutations exist for Luau.

## Decision guide

| Situation | Do |
|---|---|
| "Which important code has no tests?" | Coverage HTML report, sorted by risky folders |
| "Are these AI-written tests any good?" | Stryker on that module |
| Old project on VSTest | `coverlet.collector` until you move to MTP |
| New .NET 10 project | Microsoft CodeCoverage extension or coverlet.MTP |
| Release touching crypto or licensing | Stryker run before tagging |
| Survived mutant in a boundary condition | Add the exact-boundary test |

## Changed-lines coverage without a paid service

ReportGenerator can't diff, but `git diff` plus the Cobertura XML can. This script prints changed lines in `src/` that no test executed, so a PR review starts from the right place.

Not run — check before use.
```powershell
# tools/uncovered-changes.ps1  — usage: pwsh tools/uncovered-changes.ps1 -Base origin/main
param([string]$Base = "origin/main", [string]$Report = (Get-ChildItem -Recurse -Filter *.cobertura.xml | Select-Object -First 1).FullName)
[xml]$cov = Get-Content $Report
$hits = @{}
foreach ($cls in $cov.coverage.packages.package.classes.class) {
  $file = ($cls.filename -replace '\\','/')
  foreach ($line in $cls.lines.line) { $hits["$file#$($line.number)"] = [int]$line.hits }
}
$current = $null
git diff --unified=0 $Base -- 'src/*.cs' | ForEach-Object {
  if ($_ -match '^\+\+\+ b/(.+)$') { $current = $Matches[1] }
  elseif ($_ -match '^@@ .* \+(\d+)(?:,(\d+))? @@') {
    $start = [int]$Matches[1]; $count = if ($Matches[2]) { [int]$Matches[2] } else { 1 }
    for ($n = $start; $n -lt $start + $count; $n++) {
      $key = ($hits.Keys | Where-Object { $_ -like "*$current#$n" } | Select-Object -First 1)
      if ($key -and $hits[$key] -eq 0) { "UNCOVERED  $current`:$n" }
    }
  }
}
```

- Cobertura `filename` attributes can be absolute or relative depending on the tool; the `-like "*path#line"` match handles both.
- Lines that aren't executable (braces, comments) have no entry, so they never show as uncovered.
- Add it to CI as an informational step (`continue-on-error: true`) and paste the output into the job summary.

## Stryker on pull requests (`since`)

A nightly full run tells you the module's health; a PR run should only mutate changed code. Stryker's `since` mode compares to a git ref.

Not run — check before use.
```yaml
  mutation-pr:
    if: github.event_name == 'pull_request'
    runs-on: windows-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }                  # since needs the target branch history
      - uses: actions/setup-dotnet@v6
        with: { global-json-file: global.json }
      - run: dotnet tool restore
      - run: dotnet stryker --config-file tests/MyApp.Core.Tests/stryker-config.json --since:origin/main
        working-directory: tests/MyApp.Core.Tests
```

- `fetch-depth: 0` matters: a shallow checkout has no `origin/main` to diff against and Stryker falls back or fails (**unverified** which).
- The `--since:<ref>` colon form is how older Stryker.NET docs wrote it; check `dotnet stryker --help` on 5.x (**unverified**).
- Keep the `break` threshold off for PR runs at first. Scores on a handful of mutants swing wildly (2 of 3 killed = 67%).

## Reading a mutation report without drowning

1. Filter to **Survived** only. Ignore NoCoverage until the survivors are handled; those are cheaper to fix with plain coverage.
2. Group survivors by **mutator**. Clusters tell you the test gap: lots of *Equality* survivors = boundary values missing; *Statement* removal survivors = side effects (logging, events, cache writes) never asserted; *String* survivors = error messages never checked (often fine to ignore).
3. For each cluster, write **one** sharper test, rerun, and see how many die. One good boundary test often kills 5–10 mutants.
4. Leave genuine equivalent mutants with a disable comment and a one-line reason. Re-check them at the next big refactor.

| Mutator family | Typical survivor | Usual fix |
|---|---|---|
| Equality (`<` → `<=`) | Off-by-one at a limit | Exact-boundary test (`n == limit`, `n == limit - 1`) |
| Logical (`&&` → `\|\|`) | Guard with two conditions, only one tested | Test each condition false on its own |
| Statement removal | `_logger.Log(...)`, `cache.Set(...)` removed | Assert the side effect, or accept for logging |
| Boolean (`true` → `false`) | Default flag never asserted | Assert the default in a constructor test |
| String (`"x"` → `""`) | Message text | Usually equivalent for UX text; assert for keys/IDs |
| LINQ (`First` → `Last`, `Any` → `All`) | Single-item test collections | Use 2–3 items in the arrange step |
| Null coalescing (`a ?? b` → `a`) | Null path never exercised | Add a null input case |

## Worked example

**Target: the vault parser** — a small C# library that reads an Obsidian-style Markdown vault, splits YAML frontmatter from the body and extracts `[[wikilinks]]`. Bugs here are silent: a dropped link just disappears from the graph.

**Step 1 — the code under test (simplified).**

Not run — check before use.
```csharp
namespace VaultTools.Core;

public sealed record ParsedNote(string? Frontmatter, string Body, IReadOnlyList<string> Links);

public static class NoteParser
{
    public static ParsedNote Parse(string text)
    {
        string? fm = null;
        var body = text;
        if (text.StartsWith("---\n", StringComparison.Ordinal) || text.StartsWith("---\r\n", StringComparison.Ordinal))
        {
            var end = text.IndexOf("\n---", 3, StringComparison.Ordinal);
            if (end > 0)
            {
                fm = text[(text.IndexOf('\n') + 1)..end].TrimEnd('\r');
                var after = text.IndexOf('\n', end + 1);
                body = after >= 0 ? text[(after + 1)..] : "";
            }
        }
        return new ParsedNote(fm, body, ExtractLinks(body));
    }

    public static IReadOnlyList<string> ExtractLinks(string body)
    {
        var links = new List<string>();
        var i = 0;
        while ((i = body.IndexOf("[[", i, StringComparison.Ordinal)) >= 0)
        {
            var close = body.IndexOf("]]", i + 2, StringComparison.Ordinal);
            if (close < 0) break;
            var inner = body[(i + 2)..close];
            var pipe = inner.IndexOf('|');
            var target = (pipe >= 0 ? inner[..pipe] : inner).Trim();
            if (target.Length > 0) links.Add(target);
            i = close + 2;
        }
        return links;
    }
}
```

**Step 2 — the first, AI-written tests.** They pass and give ~95% line coverage:

Not run — check before use.
```csharp
public class NoteParserTests
{
    [Fact]
    public void Parses_note_with_frontmatter()
    {
        var note = NoteParser.Parse("---\ntitle: A\n---\nSee [[B]].");
        Assert.NotNull(note.Frontmatter);
        Assert.Single(note.Links);
    }

    [Fact]
    public void Parses_note_without_frontmatter() =>
        Assert.Null(NoteParser.Parse("Just text").Frontmatter);
}
```

**Step 3 — coverage says fine, Stryker says otherwise.** Run:

Not run — check before use.
```powershell
cd tests/VaultTools.Core.Tests
dotnet test --coverage --coverage-output-format cobertura     # ~95% lines in NoteParser
dotnet stryker --test-runner mtp --mutate "**/NoteParser.cs"
```

Typical survivors you'd expect from code like this:

| Mutant | Why it survived |
|---|---|
| `pipe >= 0` → `pipe > 0` | No test has an alias link (`[[B\|label]]`) |
| `.Trim()` removed | No test has spaces inside the brackets |
| `if (target.Length > 0)` → `if (true)` | No test has `[[]]` |
| `i = close + 2` → `i = close - 2` (or similar) | The link **text** is never asserted and no test has two links, so `Assert.Single` can't tell |
| `TrimEnd('\r')` removed | No CRLF test, yet Windows files are CRLF |
| `if (close < 0) break;` → removed (statement) | Times out or throws — killed only if a test has an unclosed `[[` |

**Step 4 — sharpen the tests, one per cluster.**

Not run — check before use.
```csharp
public class NoteParserSharperTests
{
    [Theory]
    [InlineData("See [[B]].", "B")]
    [InlineData("See [[ B ]].", "B")]                 // Trim
    [InlineData("See [[B|the label]].", "B")]         // alias
    [InlineData("See [[B#Heading]].", "B#Heading")]   // headings kept, documented behaviour
    public void Extracts_link_target(string body, string expected) =>
        Assert.Equal([expected], NoteParser.ExtractLinks(body));

    [Fact]
    public void Ignores_empty_link() => Assert.Empty(NoteParser.ExtractLinks("x [[]] y"));

    [Fact]
    public void Stops_at_unclosed_link() => Assert.Empty(NoteParser.ExtractLinks("x [[B y"));

    [Fact]
    public void Reads_crlf_frontmatter_without_trailing_cr()
    {
        var note = NoteParser.Parse("---\r\ntitle: A\r\n---\r\nBody");
        Assert.Equal("title: A", note.Frontmatter);
        Assert.Equal("Body", note.Body);
    }

    [Fact]
    public void Keeps_two_links_in_order() =>
        Assert.Equal(["A", "B"], NoteParser.ExtractLinks("[[A]] then [[B]]"));
}
```

**Step 5 — rerun and record.** Rerun Stryker on the one file. Note the score in the PR description ("NoteParser: 58% → 91%, 2 equivalent string mutants left"). The CRLF test is the one that matters in practice: it catches the bug where every Windows-edited note's frontmatter ends in `\r` and YAML keys stop matching.

**Step 6 — lock it in.** Add `"**/NoteParser.cs"` to the nightly `mutate` list, with `break: 75` for that project only.

### Second worked example: mutation-checking a Roblox economy module without Stryker

**Target:** `Economy.luau` in a Roblox simulator (upgrade cost curve, rebirth multiplier, sell price) with pure-Luau tests run by Lune in CI (`lune run tests/economy`, as in [[Testing Roblox Games]]).

1. **Run the mini tester** (not run against a real Luau project here) from the repo root: `python minimut.py src/shared/Economy.luau "lune run tests/economy"`. Lune exits non-zero when the test file raises an error, so a failing check counts as a kill.
2. **Typical survivors in economy code:** `>=` → `>` in "can afford" (no test at exactly the price), `+` → `-` in a bonus that's only tested as "greater than zero", `and` → `or` in a two-condition rebirth gate where tests only cover the both-false case.
3. **Kill them with boundary cases:** afford at exactly the price and one below; bonus equals the documented value for three levels; rebirth gate with each condition true alone.
4. **Record the score** in the PR: `mutants 34, killed 33, survived 1 (equivalent: rounding of a display-only value)`.
5. **Keep it out of every-build CI** if it's slow; run it in a nightly job or when `Economy.luau` changes (a path filter in the workflow).

The same approach covers GDScript (`godot --headless -s addons/gut/gut_cmdln.gd -gexit` as the test command) for game rules in [[Testing in Game Engines]].

## Pitfalls

- **Gating on total coverage.** Leads to tests of getters. Fix: risk-based targets, mutation on critical code.
- **coverlet.collector under MTP.** Empty reports. Fix: CodeCoverage extension or coverlet.MTP.
- **Counting generated code.** Distorted numbers. Fix: exclude `GeneratedCode` and `*.g.cs`.
- **Running Stryker on everything.** Hours. Fix: `mutate` globs on critical folders, `since` for PRs.
- **Killing equivalent mutants with silly tests.** Fix: disable with a reason.
- **Assertion-free tests.** High coverage, zero value. Fix: mutation testing exposes them.

- **Trusting a suite because a hand-made mutation was caught.** One killed mutant says little; the Discord example still had 3 survivors. Fix: run a tool over the whole file.
- **Running a homemade mutator on a dirty working tree.** Fix: clean tree, then `git diff` must be empty afterwards.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Reporting coverage % as proof tests are good | Report mutation score on risky files |
| Killing a survivor by asserting on implementation details (call counts) | Assert on an outcome the mutant changes |
| Marking survivors "equivalent" without explaining | One sentence per equivalent mutant on why behaviour can't change |
| Running Stryker on the whole solution every PR | Changed files only (`--since`), full runs nightly |

## Checklist

- [ ] Coverage package matches the runner mode
- [ ] Generated and UI-shell code excluded
- [ ] Coverage report published per PR (no hard gate)
- [ ] Stryker config with `mutate` globs for critical folders
- [ ] Mutation run before releases that touch vault, licensing, parsers or migrations
- [ ] Survivors reviewed: test added or equivalence noted

- [ ] Risky files have a recorded mutation score; survivors killed or explained
- [ ] AI-written test PRs on risky files include a mutation line in their verification block

### What great looks like

- Mutation score of 80%+ (often 90%+) on money, data, licence and parser code, with every survivor explained.
- Coverage used to find untested risky code, never as a target.
- Mutation runs on changed risky files per PR and in full nightly or weekly.

## Quick reference

| Tool | Command |
|---|---|
| MS CodeCoverage (MTP) | `dotnet test --coverage --coverage-output-format cobertura` |
| coverlet.MTP | `dotnet test --coverlet --coverlet-output-format cobertura` |
| coverlet.collector (VSTest) | `dotnet test --collect:"XPlat Code Coverage"` |
| ReportGenerator | `reportgenerator -reports:"**/*.cobertura.xml" -targetdir:coverage` |
| Stryker.NET | `dotnet stryker --test-runner mtp` |
| Vitest | `npx vitest run --coverage` |
| StrykerJS | `npx stryker run` |
| Rust | `cargo llvm-cov --html`, `cargo mutants` |
| Python | `pytest --cov`, `mutmut run` |

## FAQ

**Why are my coverage reports empty after moving to .NET 10?** You're probably still using `coverlet.collector` while `global.json` puts `dotnet test` into MTP mode. Switch to `Microsoft.Testing.Extensions.CodeCoverage` (`--coverage`) or `coverlet.MTP` (`--coverlet`); see [[Unit Testing in .NET]] for the MTP setup.

**What coverage percentage should I aim for?** None overall. Aim for 90%+ on the vault, licensing, import and migration code, every `catch` branch hit, and look at uncovered changed lines on each PR.

**Is mutation testing worth it for a solo developer?** Yes, on a few modules where a silent bug costs money or data. Run it on those before a release or nightly; never on the whole app.

**Stryker says "NoCoverage" for a file I know is tested — why?** Either the test project doesn't reference that project, the `project` setting points at the wrong csproj, or the MTP runner's partial coverage analysis missed it. Check `project` in `stryker-config.json` first.

**How do I handle a mutant that can't be killed?** If changing the code really can't change behaviour, it's an equivalent mutant. Disable it with a comment and a reason rather than writing a contorted test.

**Can I trust AI-written tests that show 100% coverage?** No. Coverage only proves lines ran. Run Stryker on that module; assertion-free or weak tests show up as survivors (see [[Code Review for a Solo Developer]] and [[Reviewing AI-Generated Code Checklist]]).

**Do I need `Microsoft.NET.Test.Sdk` for coverage?** Not with MTP and the Microsoft CodeCoverage extension. Only add it (and `xunit.runner.visualstudio`) if a VSTest-only tool needs it, as [[Template - .NET Solution Conventions]] notes.

**How long does a Stryker run take?** Roughly (number of mutants × test time per mutant) ÷ concurrency. A 300-line parser with a 2-second suite is minutes; a whole app is hours. Narrow `mutate` globs and use `since` on PRs.

**Is there coverage for Roblox Luau?** Not a mainstream tool as of 2026-11 (**unverified**). Break critical handlers by hand and check a spec fails; see [[Testing Roblox Games]].

**Is there mutation testing for Luau or GDScript?** No mainstream tool as of 2026-12-01 (**unverified**); the mini tester above works with any test command and has Luau operator mutations.

**How do I check AI-written tests quickly?** Run mutation testing on the file under test; every surviving mutant is a behaviour change the new tests don't notice.

## Unverified / changes fast

- Whether Stryker.NET 5.x still marks the MTP runner as preview; `thresholds`/`since`/disable-comment syntax.
- Microsoft CodeCoverage `.runsettings` element names for 18.x; ReportGenerator summary file name.
- StrykerJS Vitest runner, cargo-mutants, cargo-llvm-cov, mutmut versions; Luau coverage tooling.
- Codecov free tier for private repos.
- Stryker.NET `--since:<ref>` flag form on 5.x and its behaviour on shallow clones.
- The changed-lines script assumes Cobertura `class/lines/line` elements as written by Microsoft CodeCoverage; check against your report.

- Stryker.NET 5.2.0, StrykerJS 10.1.1, mutmut 3.9.0, cargo-mutants 27.1.0 were the newest versions on 2026-12-01; Stryker.NET MTP runner status in 5.2.

## Real-world references

- [[Template - .NET Solution Conventions]] — build-checked test project layout (xunit.v3 4.0.3, MTP mode, `GenerateDocumentationFile=true`) that the commands here assume.
- [[Reviewing AI-Generated Code Checklist]] — where mutation testing fits when judging AI-written tests.
- [[Errors and Fixes - .NET Build and Runtime]] — build and test-run errors you may hit while wiring coverage.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — open-source tools with mature test suites to compare against.
- Stryker.NET docs and config reference — https://stryker-mutator.io/docs/stryker-net/introduction/
- Coverlet repository (collector vs MTP packages) — https://github.com/coverlet-coverage/coverlet
- ReportGenerator — https://github.com/danielpalme/ReportGenerator
- cargo-mutants book — https://mutants.rs/

## Sources

- https://xunit.net/docs/getting-started/v3/code-coverage-with-mtp — CodeCoverage 18.10.0, `--coverage` options, ReportGenerator (checked 2026-11)
- https://learn.microsoft.com/dotnet/core/testing/microsoft-testing-platform-code-coverage — MTP coverage, coverlet.MTP (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-platform-extensions-code-coverage — older page saying no coverlet extension
- https://packages.nuget.org/packages/coverlet.MTP — 8.0.1, `--coverlet`, output formats (checked 2026-11)
- https://github.com/coverlet-coverage/coverlet — collector/msbuild are VSTest-only (checked 2026-11)
- https://packages.nuget.org/packages/coverlet.msbuild — 10.1.1
- https://stryker-mutator.io/blog/stryker-net-mtp-runner/ — MTP runner preview in 4.13, 13 Mar 2026, limitations (checked 2026-11)
- https://nuget.org/packages/stryker — 5.1.0, 10 Nov 2026 (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/testing/mutation-testing — Microsoft's mutation testing page
- https://main.vitest.dev/blog/vitest-4 — Vitest 4 (checked 2026-11)

- Mini mutation tester — run locally against the Discord `daily.ts` example with Vitest 5.1.2, 2026-12-01
- https://api.nuget.org/v3-flatcontainer/dotnet-stryker/index.json — 5.2.0 (checked 2026-12-01); https://registry.npmjs.org/@stryker-mutator/core/latest — 10.1.1; https://pypi.org/pypi/mutmut/json — 3.9.0; https://crates.io/api/v1/crates/cargo-mutants — 27.1.0 (all checked 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Solo Developer Testing Strategy]] · [[Unit Testing in .NET]]
- [[Property-Based Testing and Fuzzing]] · [[Code Review for a Solo Developer]]
- [[Testing TypeScript, Python and Rust Code]] · [[Testing Roblox Games]]

- [[Reviewing AI-Generated Code Checklist]] · [[Agentic Coding Workflow - Plan, Build, Verify]]
