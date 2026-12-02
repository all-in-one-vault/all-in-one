---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, property-based-testing, fuzzing, security]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Find bugs example tests miss: property-based tests with CsCheck or FsCheck (FsCheck.Xunit.v3) for round trips, invariants and oracles, model-based tests for stateful code, and SharpFuzz + libFuzzer fuzzing of importers and file formats on Windows, with fast-check, Hypothesis and proptest equivalents."
use-when: ["testing a parser, importer, serializer or file format", "testing random token generation, crypto wrappers or encrypted save/load", "a bug slipped through because nobody thought of that input", "setting up fuzzing for a .NET parser on Windows", "testing stateful code like undo/redo or a cache"]
stack: [csharp, dotnet, cscheck, fscheck, sharpfuzz, typescript, python, rust]
level: advanced
verified: 2026-11-28
---

# Property-Based Testing and Fuzzing

> [!summary] TL;DR
> - **Property-based testing (PBT)** generates hundreds of inputs and checks a rule that must always hold, then **shrinks** failures to the smallest case. **Fuzzing** mutates bytes with coverage feedback to find crashes and hangs.
> - Use them on **parsers, file formats, crypto wrappers and anything reading untrusted input**: save files, encrypted backups, Discord command parsers and every import feature.
> - Start with **round-trip** and **never-crashes** properties. They find real bugs with little thought.
> - .NET: **CsCheck 5.0.1** (C#-first) or **FsCheck 3.x**; for xUnit v3 use the **`FsCheck.Xunit.v3`** package. Fuzzing: **SharpFuzz 2.3.0** with **libFuzzer** for native Windows.
> - Turn every shrunk failure and every fuzzer crash into a **plain regression test** that loads that exact input.
> - Fast KDF settings only in tests, guarded by a separate test that checks production minimums.

## Use this note when

- You're testing anything that parses, serialises, encrypts or imports.
- Example tests pass but users still hit "weird input" crashes.
- You want to test stateful logic (undo stack, cache, profile switching) more thoroughly.
- **Read instead:** structured-output checks → [[Snapshot Testing with Verify]]; real file/database behaviour → [[Integration Tests with SQLite and Testcontainers]]; encrypted storage design → [[Local Data Storage and Encryption]].

Example-based tests only check the inputs you thought of. PBT and fuzzing check the ones you didn't.

## Libraries (versions seen 2026-11-27)

| Library | Version seen | Notes |
|---|---|---|
| **CsCheck** | 5.0.1 | C#-first, inspired by QuickCheck. Fast, good shrinking. Works inside any test framework (just call it from a `[Fact]`) |
| **FsCheck** | 3.6.0 core; `FsCheck.Xunit` 3.4.0 (xUnit v2); **`FsCheck.Xunit.v3`** 3.3.x–3.4.0 seen | Comes from F# but has a C# API in v3 (`FsCheck.Fluent`). `FsCheck.Xunit.v3` was added in FsCheck 3.3.0 and adds a `[Property]` attribute for xUnit v3. Whether it works with xUnit v3 **4.0** is **unverified**: check its dependency range |
| **SharpFuzz** | 2.3.0 | Coverage-guided fuzzing for .NET with AFL or **libFuzzer**. libFuzzer gives native Windows support |
| WinSharpFuzz | 1.0.0 | Unofficial Windows-only fork based on libFuzzer |
| fast-check (TypeScript) | — (**unverified**) | The standard JS/TS PBT library; works with Vitest and Jest |
| Hypothesis (Python) | — (**unverified**) | The standard Python PBT library; pytest plugin built in |
| proptest (Rust) | — (**unverified**) | Strategy-based PBT for Rust; `quickcheck` is the older alternative |
| cargo-fuzz (Rust) | — (**unverified**) | libFuzzer for Rust; needs nightly. Windows support needs checking |

## Finding properties

| Pattern | Example in your apps |
|---|---|
| **Round trip**: `decode(encode(x)) == x` | Encrypted backup save/load, settings serialise/deserialise, hotkey `ToString()`/`Parse()`, Roblox data serialise/deserialise |
| **Invariant**: something is always true | Generated share-link token has the requested length and only allowed characters. Overlay position stays on screen. Volume value clamped to 0–100 |
| **Idempotence**: `f(f(x)) == f(x)` | Normalising a hotkey string, trimming or deduplicating import entries, migrating already-migrated settings |
| **Oracle**: compare with a simple or old implementation | New fast search equals a naive `Where(Contains)`. New parser equals old parser. Span-based 1% low equals the LINQ version |
| **Metamorphic**: a related input gives a predictably related output | Adding an entry raises the count by one. Search results for "ab" are a subset of the results for "a" |
| **Never crashes**: only expected exceptions | The import parser throws `ImportFormatException` or succeeds, never `NullReferenceException` |
| **Commutativity / order independence** | Merging two sync change sets in either order gives the same notes database |
| **Bounds** | Parser rejects inputs over the size limit instead of allocating gigabytes |

## CsCheck examples

(The API shapes follow CsCheck's README style as last read. Check generator names against version 5.)

Not run — check before use.
```csharp
using CsCheck;

public class HotkeyProperties
{
    [Fact]
    public void ToString_then_Parse_round_trips()
    {
        var genHotkey =
            Gen.Select(Gen.Enum<Modifiers>(), Gen.Enum<Key>(), (m, k) => new Hotkey(m, k))
               .Where(h => h.IsValid);

        genHotkey.Sample(h => HotkeyParser.Parse(h.ToString()) == h);
    }

    [Fact]
    public void Parse_never_throws_unexpected_exceptions()
    {
        Gen.String.Sample(s =>
        {
            try { HotkeyParser.Parse(s); }
            catch (FormatException) { /* expected for junk input */ }
        });
    }

    [Fact]
    public void Normalise_is_idempotent()
    {
        Gen.String.Sample(s =>
        {
            var once = HotkeyParser.Normalise(s);
            return HotkeyParser.Normalise(once) == once;
        });
    }
}

public class TokenGeneratorProperties
{
    [Fact]
    public void Respects_length_and_charset()
    {
        var genOptions = Gen.Select(Gen.Int[8, 128], Gen.Bool, Gen.Bool,
            (len, symbols, digits) => new TokenOptions { Length = len, Symbols = symbols, Digits = digits });

        genOptions.Sample(o =>
        {
            var token = new TokenGenerator(RandomNumberGenerator.Create()).Generate(o);
            return token.Length == o.Length
                && token.All(c => o.AllowedCharacters.Contains(c))
                && (!o.Digits || token.Any(char.IsDigit));
        });
    }
}
```

### Encrypted backup round trip (2FA authenticator)

Not run — check before use.
```csharp
[Fact]
public void Encrypt_then_decrypt_returns_original_accounts()
{
    var genAccount = Gen.Select(Gen.String, Gen.String, Gen.String,
        (issuer, label, secret) => new AccountEntry(issuer, label, secret));
    var genBackup = genAccount.List[0, 30];

    genBackup.Sample(accounts =>
    {
        var bytes = BackupCodec.Encrypt(accounts, "pw", TestKdf.Fast);   // low KDF cost in tests only
        return BackupCodec.Decrypt(bytes, "pw", TestKdf.Fast).SequenceEqual(accounts);
    }, iter: 200);
}

[Fact]
public void Any_single_flipped_byte_is_rejected_not_misread()
{
    var accounts = TestBackups.Small().Accounts;
    var bytes = BackupCodec.Encrypt(accounts, "pw", TestKdf.Fast);

    Gen.Int[0, bytes.Length - 1].Select(Gen.Byte[1, 255], (i, x) => (i, x)).Sample(t =>
    {
        var tampered = (byte[])bytes.Clone();
        tampered[t.i] ^= t.x;
        return Throws<BackupCorruptException>(() => BackupCodec.Decrypt(tampered, "pw", TestKdf.Fast));
    });
}

static bool Throws<T>(Action a) where T : Exception
{ try { a(); return false; } catch (T) { return true; } }

[Fact]
public void Production_kdf_parameters_meet_minimums()
{
    var p = KdfParameters.Production;
    p.MemoryKiB.ShouldBeGreaterThanOrEqualTo(64 * 1024);
    p.Iterations.ShouldBeGreaterThanOrEqualTo(3);
}
```

The tamper test checks that authenticated encryption (AES-GCM or similar) catches corruption. If any flipped byte decrypts "successfully", you have a serious bug. The minimum numbers above are example values; set yours from [[Benchmarks and Performance Tests]] and [[Crypto Libraries - Don't Roll Your Own]].

Use a **fast KDF parameter set only in tests**. The separate production-minimums test means the test-only value can never leak into shipping code unnoticed.

### Better generators

Default string generators rarely produce the inputs that break real parsers. Bias them:

Not run — check before use.
```csharp
// Mix plain text with nasty characters: quotes, separators, newlines, emoji, RTL, nulls
static readonly Gen<char> NastyChar = Gen.OneOfConst(',', '"', '\n', '\r', '\t', '\0', ';', '\\', '‮', '﻿', 'é', '漢');
static readonly Gen<string> CsvField =
    Gen.Frequency((3, Gen.String[0, 20]), (1, NastyChar.Array[1, 5].Select(a => new string(a))));

[Fact]
public void Csv_round_trips_nasty_fields() =>
    CsvField.Array[1, 6].List[0, 20].Sample(rows =>
    {
        var csv = CsvWriter.Write(rows);
        return CsvReader.Read(csv).Select(r => r.ToArray()).SequenceEqual(rows, ArrayComparer.Ordinal);
    });
```

`Gen.OneOfConst`, `Gen.Frequency` and the `[min, max]` indexers are from the CsCheck README as last read (**unverified**). Emoji are surrogate pairs; include them, because they break "one char = one character" assumptions.

### Model-based (stateful) testing

For an undo/redo stack, a cache or profile switching, generate a **sequence of operations**, apply them to both the real thing and a dead-simple model, and compare:

Not run — check before use.
```csharp
abstract record Op;
record Add(string Text) : Op;
record Undo : Op;
record Redo : Op;

[Fact]
public void Undo_stack_matches_simple_model()
{
    var genOp = Gen.Frequency(
        (3, Gen.String[1, 5].Select(s => (Op)new Add(s))),
        (1, Gen.Const((Op)new Undo())),
        (1, Gen.Const((Op)new Redo())));

    genOp.List[0, 50].Sample(ops =>
    {
        var real = new Document();
        var model = new List<string>(); var redo = new Stack<string>();
        foreach (var op in ops)
        {
            switch (op)
            {
                case Add a: real.Add(a.Text); model.Add(a.Text); redo.Clear(); break;
                case Undo when model.Count > 0: real.Undo(); redo.Push(model[^1]); model.RemoveAt(model.Count - 1); break;
                case Redo when redo.Count > 0: real.Redo(); model.Add(redo.Pop()); break;
                default: break;  // undo/redo with nothing to do: real must not throw
            }
        }
        return real.Items.SequenceEqual(model);
    });
}
```

CsCheck also has built-in model-based and concurrency testing helpers (`SampleModelBased`, `SampleConcurrent`, names **unverified**) that do the shrinking of operation lists for you.

**When a property fails**, CsCheck reports the shrunk input and a seed. Paste the seed into `Sample(..., seed: "...")` to reproduce it (parameter name **unverified**), then **turn the shrunk case into a normal `[Fact]`** so it stays as a regression test.

### FsCheck in C# (alternative)

Not run — check before use.
```csharp
using FsCheck;
using FsCheck.Fluent;

[Fact]
public void Reverse_twice_is_identity() =>
    Prop.ForAll<int[]>(xs => xs.Reverse().Reverse().SequenceEqual(xs)).QuickCheckThrowOnFailure();
```

With `FsCheck.Xunit.v3`, use the attribute form (configuration via attribute parameters such as `MaxTest`):

Not run — check before use.
```csharp
using FsCheck.Xunit;

public class HotkeyFsCheckProperties
{
    [Property(MaxTest = 500)]
    public bool Clamp_keeps_volume_in_range(int raw) => Volume.Clamp(raw) is >= 0 and <= 100;
}
```

## Fuzzing parsers with SharpFuzz

What's worth fuzzing in your products:
- Apps that hold secrets (2FA authenticator, file encryptor): your encrypted file format, **importers** (CSV/JSON exports from other apps, `otpauth://` URIs), browser-extension message parsing.
- Games and game tools: config/INI parsers, save or replay file readers, mod or plugin manifests, level-file import.
- Productivity: document import, Markdown/RTF handling, clipboard format parsing.
- Backend: request body parsers and webhook payload handling (or use PBT there instead).

### Setup on Windows (libFuzzer path)

SharpFuzz's libFuzzer guide says to: get a `libfuzzer-dotnet` release (or compile `libfuzzer-dotnet-windows.cc`), write a fuzz entry point that calls `Fuzzer.LibFuzzer.Run`, and start it with the repo's `scripts/fuzz-libfuzzer.ps1` script, passing `-libFuzzer`, `-project` and `-corpus`. The script also instruments the target assembly.

`fuzz/ImportFuzz/Program.cs`:

Not run — check before use.
```csharp
using SharpFuzz;

public static class Program
{
    public static void Main()
    {
        Fuzzer.LibFuzzer.Run(span =>
        {
            try
            {
                using var stream = new MemoryStream(span.ToArray());
                _ = CsvImporter.Parse(stream);           // the code under test
            }
            catch (ImportFormatException) { }            // expected rejection, not a bug
            // anything else (IndexOutOfRange, NullReference, OutOfMemory, hang) = a finding
        });
    }
}
```

`fuzz/ImportFuzz/ImportFuzz.csproj` (shape only):

Not run — check before use.
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="SharpFuzz" Version="2.3.0" />
    <ProjectReference Include="..\..\src\MyApp.Import\MyApp.Import.csproj" />
  </ItemGroup>
</Project>
```

Put the parser in its own small library (`MyApp.Import`) so instrumentation only touches the code you care about.

Not run — check before use.
```powershell
# from the SharpFuzz repo's scripts folder (download it yourself from the official GitHub repo)
.\fuzz-libfuzzer.ps1 `
  -libFuzzer ".\libfuzzer-dotnet-windows.exe" `
  -project   ".\fuzz\ImportFuzz\ImportFuzz.csproj" `
  -corpus    ".\fuzz\corpus\csv"
```

Only download the libFuzzer binary and scripts from the official SharpFuzz GitHub releases, and check the release is the one the README points to. Build them yourself from source if you prefer.

### Fuzzing habits

- **Seed the corpus** with small real files: a valid export from each supported app (synthetic data only), plus a few broken ones.
- Check the corpus into the repo. Every crash file the fuzzer finds becomes a **regression unit test** that loads that exact file:

Not run — check before use.
```csharp
public static TheoryData<string> CrashFiles =>
    new(Directory.GetFiles("TestData/FuzzCrashes/csv").Select(Path.GetFileName)!);

[Theory, MemberData(nameof(CrashFiles))]
public void Former_fuzz_crash_is_rejected_cleanly(string file)
{
    using var s = File.OpenRead(Path.Combine("TestData/FuzzCrashes/csv", file));
    Should.Throw<ImportFormatException>(() => CsvImporter.Parse(s));
}
```

- Add **size limits** in the parser (maximum entries, maximum field length, maximum nesting) and test that they hold. Without them, a fuzzer will quickly find out-of-memory problems.
- Use libFuzzer's timeout and memory options to turn hangs and blow-ups into findings (`-timeout=`, `-rss_limit_mb=`; pass-through from the script is **unverified**).
- Run the fuzzer locally for an hour before each release that touches a parser. Long CI fuzzing is optional for a solo dev; a short nightly run is a good middle ground.

### Nightly fuzz job (optional)

Not run — check before use.
```yaml
# .github/workflows/fuzz.yml — short nightly run, uploads any crash files
name: fuzz
on:
  schedule: [{ cron: "0 3 * * *" }]
  workflow_dispatch:
jobs:
  csv-import:
    runs-on: windows-latest
    timeout-minutes: 40
    steps:
      - uses: actions/checkout@v7            # major version unverified
      - uses: actions/setup-dotnet@v6
        with: { global-json-file: global.json }
      - name: Fuzz for 30 minutes
        shell: pwsh
        run: ./fuzz/run-csv.ps1 -MaxSeconds 1800   # your wrapper around fuzz-libfuzzer.ps1
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: fuzz-findings, path: fuzz/findings/** }
```

## Other stacks

Not run — check before use.
```ts
// TypeScript with fast-check + Vitest
import { test } from "vitest";
import fc from "fast-check";
import { parseHotkey, formatHotkey } from "./hotkey";

test("format then parse round trips", () => {
  fc.assert(
    fc.property(fc.constantFrom("Ctrl", "Alt", "Shift"), fc.constantFrom("F9", "K", "Space"), (mod, key) => {
      const h = { mods: [mod], key };
      return JSON.stringify(parseHotkey(formatHotkey(h))) === JSON.stringify(h);
    }),
  );
});
```

Not run — check before use.
```python
# Python with Hypothesis + pytest
from hypothesis import given, strategies as st
from mytool.config import dumps, loads

@given(st.dictionaries(st.text(min_size=1), st.integers()))
def test_config_round_trip(d):
    assert loads(dumps(d)) == d
```

Not run — check before use.
```rust
// Rust with proptest
use proptest::prelude::*;

proptest! {
    #[test]
    fn clamp_in_range(raw in any::<i32>()) {
        let v = crate::volume::clamp(raw);
        prop_assert!((0..=100).contains(&v));
    }
}
```

## Where PBT and fuzzing fit

Not run — check before use.
```
Example tests  →  "these 10 cases work"
Property tests →  "this rule holds for thousands of generated cases" (seconds, every build)
Fuzzing        →  "no input bytes make the parser crash or hang" (minutes to hours, before releases)
Mutation tests →  "the tests above actually fail when the code is wrong" (see Mutation Testing note)
```

## Properties worth writing per product type

| Product | Property | Generator |
|---|---|---|
| Discord bot | Every reply fits the limit (2,000 characters for message content) and never splits a character; command option parsers never throw on any string | Full-Unicode strings including emoji (worked example below) |
| CLI tool | `parse(format(x)) == x` for config and argument round trips; any argv list gives exit code 0, 1 or 2, never a crash | Lists of random strings plus known flags |
| Web app / SaaS | Money: sum of line totals equals invoice total after rounding; permissions: a user never sees another tenant's IDs in any list response | Decimal amounts with 0–4 places; random tenant/user graphs |
| Mobile app | Offline queue: replaying any sequence of queued edits gives the same final state as applying them online | Sequences of add/edit/delete commands (model-based) |
| Roblox game | Economy: cost never decreases with level and never becomes `inf`/`NaN`; inventory add/remove never goes negative | Seeded random loop in a Jest-Lua or Lune spec |
| Godot / Unity game | Save codec round trip for any valid save; procedural generation always produces a reachable exit | Random save objects; seeds 1..N |
| Browser extension | URL matcher agrees with a simple reference implementation for any URL | Generated URLs with odd ports, IDNs, paths |

## Unicode is where string properties pay off

Most string bugs come from treating UTF-16 code units, code points and user-visible characters (grapheme clusters) as the same thing. fast-check 4 can generate strings by `unit`: `"grapheme"` gives full Unicode including emoji, which is what finds them. In .NET, generate strings that include surrogate pairs and combining marks on purpose (CsCheck's `Gen.String` with a custom char generator), and in Python, Hypothesis `st.text()` already covers the full range.

## Decision guide

| Code | Technique |
|---|---|
| Serializer / codec | Round-trip property |
| Parser of untrusted input | Never-crashes property every build + fuzzing before releases |
| Rewrite of an algorithm | Oracle property against the old version |
| Stateful component | Model-based property |
| Encryption wrapper | Round trip + tamper rejection + production-parameter guard |
| Simple pure function with 3 cases | Example tests are enough |

## CsCheck 5.0.1 API corrections (checked 2026-11-28)

Building the worked example below against CsCheck 5.0.1 (with `xunit.v3` 4.0.3) showed some names in the earlier examples are wrong:

| Earlier in this note | CsCheck 5.0.1 reality |
|---|---|
| `Gen.OneOfConst(...)` | **Doesn't exist.** Use `Gen.OneOf('a', 'b', ...)` (constants) or `Gen.OneOf(genA, genB)` (generators) |
| `Gen.String["abc"][1, 10]` | **Doesn't compile.** `Gen.String[min, max]` works; for a character set use `Gen.Char["abc"].Array[1, 10].Select(a => new string(a))` |
| `Gen.Frequency((w, gen), ...)` | Correct; there's also a constants overload `(int, T)[]` |
| `Sample(..., seed: "...")` | Correct: `seed` is a **string**; also `iter` (default 100), `time` (seconds), `threads`, `print`, `logger` |
| `SampleModelBased` / `SampleConcurrent` | `SampleModelBased` (and `SampleModelBasedAsync`) exist; there is **no** `SampleConcurrent` — the concurrency helper is `SampleParallel` |
| — | `Check.Faster` compares the speed of two implementations (a performance oracle, see [[Benchmarks and Performance Tests]]) |

A failing property prints `Set seed: "09U3s2CBAI4d" or -e CsCheck_Seed=09U3s2CBAI4d to reproduce`, so the environment variable `CsCheck_Seed` also replays a failure without editing code.

`FsCheck.Xunit.v3` **3.6.0** (with FsCheck 3.6.0) restored and ran a `[Property(MaxTest = 500)]` test under `xunit.v3` 4.0.3 on 2026-11-28, which settles the "works with xUnit v3 4.0?" question for that version.

## Worked example

**Target: the vault parser** that splits an Obsidian-style vault's notes into YAML frontmatter and body, and extracts `[[wikilinks]]`. Example tests covered `---\ntitle: A\n---\nBody` and a CRLF note. Properties look for what nobody thought to write.

**Step 1 — pick properties from the patterns table:**
- **Round trip:** `Parse(Compose(fm, body))` gives back exactly `fm` and `body`, for LF and CRLF notes.
- **Never crashes:** any string parses without throwing.
- **Oracle-ish:** links written as `[[t]]` come back as `t.Trim()`, in order.
- **Invariant:** an alias never changes the target.

**Step 2 — bias the generators.** Bodies mix ordinary strings with a "nasty" alphabet of `[`, `]`, `|`, `\n`, `\r`, `#`, `-`, space, `é`, `漢`, because those break link and fence parsing.

**Step 3 — first run: a real bug.** The first version of `Parse` normalised the whole text with `text.Replace("\r\n", "\n")` before looking for fences, and the round-trip test (which normalised its expected body the same way) failed after 2,000 iterations:

```text
CsCheck.CsCheckException : Set seed: "09U3s2CBAI4d" or -e CsCheck_Seed=09U3s2CBAI4d to reproduce (0 shrinks, 595 skipped, 2,000 total).
```

The generated body contained `\r\r\n`. One `Replace` pass turns that into `\r\n`; the parser's second pass turns it into `\n`. Normalising twice isn't idempotent, so the body came back changed. In the real vault that means a note with a stray carriage return silently loses characters when the tool rewrites frontmatter. **Fix:** detect the fence's line ending and never rewrite the body.

**Step 4 — the fixed parser and the properties.**

Ran with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed: 7 of 7; xunit.v3 4.0.3, CsCheck 5.0.1, FsCheck.Xunit.v3 3.6.0).
```csharp
using CsCheck;

namespace VaultTools.Core;

public sealed record ParsedNote(string? Frontmatter, string Body);

public static class NoteParser
{
    public const string Fence = "---";

    public static string Compose(string? frontmatter, string body) =>
        frontmatter is null ? body : $"{Fence}\n{frontmatter}\n{Fence}\n{body}";

    public static ParsedNote Parse(string text)
    {
        // Detect the fence's line ending; never rewrite the body (v1 did, and broke "\r\r\n").
        var nl = text.StartsWith(Fence + "\r\n", StringComparison.Ordinal) ? "\r\n"
               : text.StartsWith(Fence + "\n", StringComparison.Ordinal) ? "\n" : null;
        if (nl is null) return new(null, text);
        var start = Fence.Length + nl.Length;
        var end = text.IndexOf(nl + Fence + nl, start - nl.Length, StringComparison.Ordinal);
        if (end < start - nl.Length) return new(null, text);
        var fm = end < start ? "" : text[start..end];
        return new(fm, text[(end + nl.Length + Fence.Length + nl.Length)..]);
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

public class NoteParserProperties
{
    // YAML-ish lines: never contain a line that is exactly "---"
    static readonly Gen<string> FrontmatterLine =
        Gen.Select(Gen.Char["abcdefghijklmnopqrstuvwxyz"].Array[1, 10], Gen.String[1, 20], (k, v) => $"{new string(k)}: {v.Replace("\n", " ").Replace("\r", " ")}");
    static readonly Gen<string> Frontmatter = FrontmatterLine.Array[1, 6].Select(a => string.Join("\n", a));

    static readonly Gen<char> NastyChar = Gen.OneOf('[', ']', '|', '\n', '\r', '#', '-', ' ', 'é', '漢');
    static readonly Gen<string> NastyBody =
        Gen.Frequency((3, Gen.String[0, 40]), (2, NastyChar.Array[1, 20].Select(a => new string(a))));

    [Fact]
    public void Compose_then_parse_round_trips() =>
        Gen.Select(Frontmatter, NastyBody).Sample((fm, body) =>
        {
            var parsed = NoteParser.Parse(NoteParser.Compose(fm, body));
            return parsed.Frontmatter == fm && parsed.Body == body;
        }, iter: 2000);

    [Fact]
    public void Crlf_notes_round_trip_too() =>
        Gen.Select(Frontmatter, NastyBody).Sample((fm, body) =>
        {
            var crlfFm = fm.Replace("\n", "\r\n");
            var parsed = NoteParser.Parse($"---\r\n{crlfFm}\r\n---\r\n{body}");
            return parsed.Frontmatter == crlfFm && parsed.Body == body;
        }, iter: 2000);

    [Fact]
    public void Regression_seed_09U3s2CBAI4d_lone_cr_before_crlf() =>
        Assert.Equal("a\r\r\nb", NoteParser.Parse("---\nk: v\n---\na\r\r\nb").Body);

    [Fact]
    public void Parse_never_throws() =>
        Gen.String.Sample(s => { _ = NoteParser.Parse(s); _ = NoteParser.ExtractLinks(s); });

    [Fact]
    public void Written_links_are_extracted_in_order() =>
        Gen.Char["ABCDEFGHIJKLMNOPQRSTUVWXYZ abc"].Array[1, 12].Select(a => new string(a)).Where(t => t.Trim().Length > 0)
           .Array[0, 8]
           .Sample(targets =>
           {
               var body = string.Join(" and ", targets.Select(t => $"[[{t}]]"));
               return NoteParser.ExtractLinks(body).SequenceEqual(targets.Select(t => t.Trim()));
           });

    [Fact]
    public void Alias_never_changes_the_target() =>
        Gen.Select(Gen.Char["abcXYZ "].Array[1, 10].Select(a => new string(a)).Where(t => t.Trim().Length > 0), Gen.Char["abc |"].Array[0, 10].Select(a => new string(a)))
           .Sample((target, alias) =>
               NoteParser.ExtractLinks($"[[{target}|{alias}]]").SequenceEqual([target.Trim()]));
}

public class NoteParserFsCheck
{
    [FsCheck.Xunit.Property(MaxTest = 500)]
    public bool Body_without_fence_has_no_frontmatter(string body) =>
        body is null || body.StartsWith("---", StringComparison.Ordinal) || NoteParser.Parse(body).Frontmatter is null;
}
```

Test csproj: `OutputType=Exe`, `GenerateDocumentationFile=true`, `NoWarn CS1591`, `xunit.v3` 4.0.3, `CsCheck` 5.0.1, `FsCheck.Xunit.v3` 3.6.0, `<Using Include="Xunit" />`, plus the MTP `global.json` from [[Template - .NET Solution Conventions]].

**Step 5 — keep the lesson.** The shrunk failure became `Regression_seed_09U3s2CBAI4d_lone_cr_before_crlf`, a plain `[Fact]` that stays even if the generators change. Note in the property comment why the frontmatter generator never emits a bare `---` line (that input is genuinely ambiguous, so the property excludes it on purpose rather than hiding a bug).

**Step 6 — next:** a fuzz target for the same parser is cheap (it's already a pure `string → ParsedNote` function); give it a corpus of 20 real-shaped synthetic notes and an hour before a release that touches parsing. Then run Stryker on `NoteParser.cs` to check the properties actually kill mutants ([[Mutation Testing and Code Coverage]]).

### Second worked example: a Discord bot's message truncation (ran 2026-12-01)

**Target:** a bot that posts AI summaries, logs and user text must cut long text to Discord's message limit. The obvious `text.slice(0, limit - 1) + "…"` cuts UTF-16 code units, so it can split an emoji in half and leave a lone surrogate (rendered as `�`, and some APIs reject it).

Ran on 2026-12-01 with Vitest 5.1.2 and fast-check 4.11.0 (`numRuns: 2000`, fixed seed): both tests passed, meaning the safe version held all properties and the naive version was caught. A separate `fc.check` run on the naive version failed after 18 runs and shrank to the counterexample `["𐀀𐀀 ", 4]`: a string of two 2-unit characters and a space, cut at 4 units, where `slice(0, 3)` splits the second character.

```ts
// src/truncate.ts — fit text into a Discord message (2,000 UTF-16 code units) without breaking characters
export const DISCORD_LIMIT = 2000;

export function truncateNaive(text: string, limit = DISCORD_LIMIT): string {
  return text.length <= limit ? text : text.slice(0, limit - 1) + "…";
}

export function truncateSafe(text: string, limit = DISCORD_LIMIT): string {
  if (text.length <= limit) return text;
  let cut = limit - 1;                                     // room for the ellipsis
  const code = text.charCodeAt(cut - 1);
  if (code >= 0xd800 && code <= 0xdbff) cut -= 1;          // don't leave a lone high surrogate
  return text.slice(0, cut) + "…";
}
```

```ts
// test/truncate.property.test.ts
import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { truncateNaive, truncateSafe } from "../src/truncate";

const hasLoneSurrogate = (s: string) => /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(s);
// Full Unicode strings (emoji included), long enough to need truncation sometimes.
const text = fc.string({ unit: "grapheme", maxLength: 40 });

function properties(truncate: (s: string, limit?: number) => string) {
  fc.assert(
    fc.property(text, fc.integer({ min: 2, max: 30 }), (s, limit) => {
      const out = truncate(s, limit);
      expect(out.length).toBeLessThanOrEqual(limit);
      expect(hasLoneSurrogate(out)).toBe(false);
      if (s.length <= limit) expect(out).toBe(s);
      else expect(s.startsWith(out.slice(0, -1))).toBe(true);
    }),
    { numRuns: 2000, seed: 20261201 },
  );
}

describe("truncate for Discord", () => {
  it("safe version: within limit, never splits a character, keeps a prefix", () => {
    properties(truncateSafe);
  });

  it("naive version is caught splitting an emoji", () => {
    expect(() => properties(truncateNaive)).toThrow(/Counterexample/);
  });
});
```

**Limits of the fix:** `truncateSafe` keeps code points whole but can still split a **grapheme cluster** (a family emoji joined with zero-width joiners, a flag, a letter plus a combining accent), leaving a valid but different-looking character. For user-visible text, cut on grapheme boundaries with `Intl.Segmenter` (`new Intl.Segmenter(undefined, { granularity: "grapheme" })`) and add the property "the output's graphemes are a prefix of the input's graphemes". Embeds have different limits per field (title, description, field values); test each with the same property ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).

**Turn the counterexample into a plain test,** so the bug stays covered even if the generator changes: `expect(truncateSafe("𐀀𐀀 ", 4)).toBe("𐀀…")`.

## Pitfalls

- **Properties that restate the implementation.** They pass when both are wrong. Fix: round trips, oracles and invariants, not "compute it again the same way".
- **Generators that never hit edge cases.** Fix: bias towards empty, huge, separators, Unicode, surrogate pairs.
- **Slow properties.** A real KDF makes 200 iterations take minutes. Fix: test KDF settings + guard test.
- **Losing the failing input.** Fix: record the seed, then add a `[Fact]` with the shrunk case.
- **No size limits.** Fuzzer finds OOM immediately. Fix: explicit limits, tested.
- **Fuzzing the whole app.** Instrumentation and speed suffer. Fix: fuzz a small parser library.
- **Running downloaded fuzz binaries without checking them.** Fix: official releases only, or build from source.

- **ASCII-only string generators.** They never produce the emoji and combining marks that break real text handling. Fix: full-Unicode / grapheme generators.
- **Unseeded property runs in CI with no seed printed.** A failure you can't reproduce. Fix: fixed seed in CI, or print the seed (fast-check and CsCheck print it on failure).
- **Keeping only the property after it finds a bug.** Fix: also add the shrunk counterexample as a named example test.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Restating the implementation as the property (`f(x) == sameFormula(x)`) | Round trips, invariants, comparison with a simpler oracle |
| Filtering generators heavily (`.filter(...)` discarding most cases) | Build the generator to produce valid values directly |
| Using `numRuns: 10` "to keep it fast" | 100 by default, more for critical code; fast tests come from cheap properties, not few runs |
| Treating `string.length` as "characters" | Decide: code units (API limits), code points, or graphemes (what users see) |
| Fuzzing with production secrets or real user files as seeds | Synthetic corpus only |

## Checklist

- [ ] Round-trip property for every serializer/codec
- [ ] Never-crashes property for every parser of untrusted input
- [ ] Tamper-rejection property for every encrypted file format
- [ ] Production KDF minimums guarded by a test
- [ ] Fuzz corpus and crash files committed; each crash is a regression test
- [ ] Parser size limits exist and are tested
- [ ] An hour of fuzzing before releases that touch parsers

- [ ] String-handling code has a property test with full-Unicode generators
- [ ] Every shrunk counterexample is also a named example test

### What great looks like

- Every parser, serializer and money calculation has at least one round-trip or invariant property.
- Properties run on every build with a fixed or printed seed; fuzzers run before releases on importers.
- Each bug found by a property or fuzzer has its own regression test with the exact input.

## Quick reference

| Task | CsCheck 5.0.1 (checked 2026-11-28) |
|---|---|
| Run a property | `gen.Sample(x => predicate)`; `iter: 2000` for more cases |
| Two inputs | `Gen.Select(genA, genB).Sample((a, b) => ...)` |
| Bounded string | `Gen.String[0, 40]` |
| String from an alphabet | `Gen.Char["abc"].Array[1, 10].Select(a => new string(a))` |
| Pick constants | `Gen.OneOf('a', 'b')` |
| Weighted mix | `Gen.Frequency((3, genA), (1, genB))` |
| Lists/arrays | `gen.Array[0, 8]`, `gen.List[0, 30]` |
| Filter | `.Where(x => ...)` (skips count shows in failures) |
| Replay a failure | `Sample(..., seed: "09U3s2CBAI4d")` or env `CsCheck_Seed` |
| Stateful | `SampleModelBased`; concurrency: `SampleParallel` |
| Speed oracle | `Check.Faster(...)` |

## FAQ

**CsCheck or FsCheck for a C# project?** CsCheck: C#-first API, good shrinking, works inside any `[Fact]`. FsCheck if you want the `[Property]` attribute style (`FsCheck.Xunit.v3` 3.6.0 ran with xUnit v3 4.0.3).

**How many iterations should a property run?** The default 100 per build is fine for most; use `iter: 1000–2000` for parsers, and keep each property under a second or two.

**A property failed on CI only — how do I reproduce it?** Copy the printed seed into `seed: "..."` or set `CsCheck_Seed`, run locally, then turn the shrunk input into a `[Fact]`.

**Why did my generator throw "skipped" counts?** `.Where` filters discard cases; too many skips mean the generator rarely makes valid input. Build valid values directly instead of filtering.

**Is property testing worth it for UI code?** Rarely. Use it for parsers, serializers, crypto wrappers, clamping/validation and stateful models like undo stacks.

**What's the difference between PBT and fuzzing?** PBT checks rules on structured generated values every build; fuzzing mutates raw bytes with coverage feedback to find crashes and hangs over minutes or hours.

**Can I fuzz on Windows?** Yes, SharpFuzz with the libFuzzer path; download binaries only from the official releases or build them.

**Does Roblox/Luau have PBT?** No mainstream library (**unverified**); write a small seeded random loop in a Jest-Lua spec for pure modules ([[Testing Roblox Games]]).

**Should the real KDF run in property tests?** No. Use a fast test KDF and a separate test that guards production minimums.

**What's the quickest property-based test with a big payoff?** Text handling with full-Unicode generators: truncation, escaping, length limits. The Discord example found an emoji-splitting bug in 18 runs.

**fast-check generated strings are all ASCII — why?** The default `fc.string()` unit in v4 is narrow; use `fc.string({ unit: "grapheme" })` (or `"binary"`) for full Unicode (behaviour confirmed with 4.11.0 on 2026-12-01 for `"grapheme"`; the default unit was not checked).

## Unverified / changes fast

- CsCheck 5 generator names (`OneOfConst`, `Frequency`, `SampleModelBased`) and the seed parameter name (checked 2026-11-28 against CsCheck 5.0.1: `OneOfConst` doesn't exist, `seed` is a string; see the corrections table).
- `FsCheck.Xunit.v3` compatibility with xUnit v3 4.0 (3.6.0 worked with 4.0.3 on 2026-11-28).
- fast-check, Hypothesis, proptest, cargo-fuzz current versions; cargo-fuzz on Windows.
- libFuzzer option pass-through in `fuzz-libfuzzer.ps1`.

- fast-check 4.11.0 and Hypothesis 6.170.x were the latest on npm/PyPI on 2026-12-01; fast-check's default string unit.

## Real-world references

- [[Template - .NET Solution Conventions]] — test project setup the worked example uses.
- [[Algorithms for App Developers - Search, Text and Diff]] — text algorithms whose rewrites are perfect oracle-property targets.
- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] — a list of inputs to bias generators towards (line endings, Unicode, sizes).
- [[Reference Repos - Security and Password Apps]] — security-app codebases with import/format test suites.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — why tamper and parser tests matter.
- CsCheck README — https://github.com/AnthonyLloyd/CsCheck
- SharpFuzz libFuzzer guide — https://github.com/Metalnem/sharpfuzz/blob/master/docs/libFuzzer.md
- Hypothesis docs — https://hypothesis.readthedocs.io/

## Sources

- Local run 2026-11-28 (.NET SDK 10.0.404): worked example 7/7 passed with CsCheck 5.0.1 and FsCheck.Xunit.v3 3.6.0; CsCheck API names checked against the package's XML docs (`Gen.OneOf`, `Gen.Char[...]`, `Sample(seed: string, iter: int)`, `SampleModelBased`, `SampleParallel`, `Faster`).
- https://www.nuget.org/packages/CsCheck — 5.0.1
- https://anthonylloyd.github.io/blog/2024/07/07/cscheck-happy-state
- https://www.nuget.org/packages/FsCheck — 3.6.0
- https://www.nuget.org/packages/FsCheck.xunit — xUnit v2 line, 3.4.0
- https://feed.nuget.org/packages/FsCheck.Xunit.v3 — xUnit v3 package, `[Property]` attribute, added in 3.3.0 (checked 2026-11)
- https://github.com/metalnem/sharpfuzz
- https://github.com/Metalnem/sharpfuzz/blob/master/docs/libFuzzer.md — Windows libFuzzer steps
- https://www.nuget.org/packages/SharpFuzz — 2.3.0
- https://www.nuget.org/packages/WinSharpFuzz — 1.0.0

- Truncation property example — run locally with Vitest 5.1.2 and fast-check 4.11.0 on Node 26.13.1, 2026-12-01
- https://fast-check.dev/docs/core-blocks/arbitraries/primitives/string/ — `unit` option (from memory, not re-fetched 2026-12-01)
- https://discord.com/developers/docs/resources/message — 2,000-character content limit (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Mutation Testing and Code Coverage]]
- [[Snapshot Testing with Verify]] · [[Unit Testing in .NET]]
- [[Local Data Storage and Encryption]] · [[Crypto Libraries - Don't Roll Your Own]] · [[TOTP Authenticator Build Guide]]
- [[Secure Coding Quick Checks by Stack]] · [[Testing TypeScript, Python and Rust Code]]

- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
