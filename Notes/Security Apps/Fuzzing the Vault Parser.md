---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, password-manager, testing, fuzzing, property-testing]
source: claude-chat
cssclasses: [sec-security]
type: walkthrough
summary: "A complete SharpFuzz + libFuzzer setup for the PMV vault format on Windows: project layout, a multi-target harness (outer file, header TLVs, decrypted body JSON via encrypt-then-feed, merge), invariant checks, a seed-corpus generator and libFuzzer dictionary, run scripts, CI jobs, crash triage, and CsCheck property tests that run alongside."
use-when: ["fuzzing the PMV vault parser or any binary file format in .NET", "getting coverage past AEAD checks so the fuzzer reaches the decrypted JSON parser", "building a seed corpus and dictionary for a TLV format", "turning fuzz crashes into regression tests and CI gates", "adding property tests for round trips, bit flips and truncation"]
stack: [csharp, dotnet, sharpfuzz, libfuzzer, cscheck, xunit, github-actions, rust]
level: advanced
---

# Fuzzing the Vault Parser

The PMV vault file (the example encrypted format used by this section's journal, authenticator and password-manager examples) comes from places you don't control: a cloud folder, an email attachment, a restored backup. Its parser is the first code that touches attacker bytes, so it should be fuzzed continuously. This note is the full harness for the parser in [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].

> [!summary] TL;DR
> - Put the format code in its own assembly (`Pmv.Core`); SharpFuzz instruments only that DLL. The harness is a console app calling `Fuzzer.LibFuzzer.Run`, run by `libfuzzer-dotnet-windows.exe` through SharpFuzz's `fuzz-libfuzzer.ps1` (params `-libFuzzer -project -corpus`, optional `-dict -timeout`).
> - Five targets: **file** (outer layout), **header** (TLVs + slots), **sealed-body** (fuzz input is *plaintext*, the harness encrypts it with a test key so mutations aren't all rejected by the AEAD), **body** (JSON parser directly), **merge** (three bodies → invariants).
> - Only `InvalidDataException`, `NotSupportedException` (and `JsonException` for bodies) are allowed. Anything else — and any broken invariant such as "parse(serialize(h)) ≠ h" — is a crash.
> - The parser must never run Argon2id; the fuzzer proves it with libFuzzer's `-timeout` and `-rss_limit_mb`.
> - Seed corpus from a deterministic generator + a dictionary of magic bytes, TLV headers and boundary integers. Every crash becomes a committed regression file plus a test.
> - Property tests (CsCheck) cover what fuzzing can't express cheaply: every-bit-flip fails, every truncation fails cleanly, header edits break the body, merge laws.

## Use this note when

- You are setting up fuzzing for the vault, importers or any `.pmv`-like format.
- An auditor asks for your fuzz harness ([[Security Audit Worked Example]]).

Read instead:
- General PBT and fuzzing concepts, other languages: [[Property-Based Testing and Fuzzing]].
- Unit test structure: [[Unit Testing in .NET]].
- CI basics: [[Desktop Testing Crash Reporting and CI]].

## 1. Layout

Not run — check before use.
```text
src/Pmv.Core/            PmvCrypto, PmvHeader, PmvVault, PmvFile, VaultBody, VaultMerge
  Properties/AssemblyInfo.cs [assembly: InternalsVisibleTo("PmvFuzz")] [assembly: InternalsVisibleTo("Pmv.Core.Tests")]
fuzz/PmvFuzz/                harness (this note)
fuzz/SeedGen/                deterministic corpus generator
fuzz/corpus/{file,header,body,sealed-body,merge}/
fuzz/pmv.dict                libFuzzer dictionary
fuzz/run.ps1                 wrapper: publish, instrument, run one target
tests/Pmv.Core.Tests/    xUnit + CsCheck, FuzzRegressions/ folder of former crash files
```

Rules:
- `Pmv.Core` has no UI and no Windows-only APIs, so the same code runs in the fuzzer, tests and the app.
- No `catch (Exception)` inside `Pmv.Core`. A broad catch hides exactly the bugs the fuzzer is looking for.

## 2. Code the harness needs from the core

Two small test seams, both `internal`:

Not run — check before use.
```csharp
// Pmv.Core: lets fuzz/test code build an unlocked vault without running Argon2id.
public sealed partial class PmvVault
{
    internal static PmvVault ForTesting(PmvHeader header, byte[] vaultKey) =>
        new() { Header = header, _vaultKey = vaultKey };
}

// Pmv.Core: the body parser with explicit limits (the walkthrough leaves JSON handling to you).
public sealed record BodyLimits(int MaxItems = 100_000, int MaxFolders = 10_000, int MaxStringBytes = 1_048_576, int MaxDepth = 16);

public static class VaultBody
{
    public static BodyModel Parse(ReadOnlySpan<byte> json, BodyLimits limits)
    {
        if (json.Length > 256 * 1024 * 1024) throw new InvalidDataException("Body too large");
        var reader = new Utf8JsonReader(json, new JsonReaderOptions { MaxDepth = limits.MaxDepth, CommentHandling = JsonCommentHandling.Disallow });
        var model = JsonSerializer.Deserialize<BodyModel>(ref reader, BodyJson.Options)
                    ?? throw new InvalidDataException("Empty body");
        if (model.Schema != 1) throw new NotSupportedException("Unknown body schema");
        if (model.Items is null || model.Items.Count > limits.MaxItems) throw new InvalidDataException("Bad item list");
        if ((model.Folders?.Count ?? 0) > limits.MaxFolders) throw new InvalidDataException("Too many folders");
        var ids = new HashSet<string>(StringComparer.Ordinal);
        foreach (var it in model.Items)
        {
            if (string.IsNullOrEmpty(it.Id) || !ids.Add(it.Id)) throw new InvalidDataException("Missing or duplicate item id");
            if (Encoding.UTF8.GetByteCount(it.Notes ?? "") > limits.MaxStringBytes) throw new InvalidDataException("Field too large");
        }
        return model;
    }
}
```

`BodyJson.Options` is a source-generated `JsonSerializerContext` (no reflection surprises; also needed for trimming). Duplicate-id rejection matters: the merge code keys by id.

## 3. The harness

`fuzz/PmvFuzz/PmvFuzz.csproj`:

Not run — check before use.
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net9.0</TargetFramework>
    <Nullable>enable</Nullable>
    <InvariantGlobalization>true</InvariantGlobalization>
    <TieredPGO>false</TieredPGO>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="SharpFuzz" Version="2.3.0" />
    <ProjectReference Include="..\..\src\Pmv.Core\Pmv.Core.csproj" />
  </ItemGroup>
</Project>
```

`fuzz/PmvFuzz/Program.cs`:

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Text.Json;
using Pmv.Core;
using SharpFuzz;

public sealed class FuzzInvariantException(string m) : Exception(m);   // a crash on purpose

public static class Program
{
    delegate void Target(ReadOnlySpan<byte> data);

    // TEST-ONLY key and nonce. Fixed so crashes reproduce byte-for-byte. Never used by the app.
    static readonly byte[] TestKey = Enumerable.Range(0, 32).Select(i => (byte)i).ToArray();
    static readonly byte[] TestNonce = new byte[24];
    static readonly BodyLimits Limits = new(MaxItems: 2_000, MaxStringBytes: 65_536);
    static readonly Lazy<(PmvHeader header, byte[] ad)> FixedHeader = new(BuildFixedHeader);

    public static void Main(string[] args)
    {
        string name = Environment.GetEnvironmentVariable("PMV_FUZZ_TARGET") ?? "file";
        Target target = name switch
        {
            "file" => FuzzFile,
            "header" => FuzzHeader,
            "body" => FuzzBody,
            "sealed-body" => FuzzSealedBody,
            "merge" => FuzzMerge,
            _ => throw new ArgumentException($"Unknown target {name}")
        };

        // Debug mode: dotnet run -- --repro path\to\crash-file  (no instrumentation needed, F5 in VS works)
        if (args.Length == 2 && args[0] == "--repro")
        {
            target(File.ReadAllBytes(args[1]));
            Console.WriteLine("No crash.");
            return;
        }
        Fuzzer.LibFuzzer.Run(span => target(span));
    }

    // ---- Target 1: outer layout + header, with invariants -------------------------------------
    static void FuzzFile(ReadOnlySpan<byte> data)
    {
        try
        {
            var (vault, ad, nonce, ct) = PmvVault.Parse(data);
            if (ad.Length + 24 + 4 + ct.Length != data.Length) throw new FuzzInvariantException("Length accounting");
            if (nonce.Length != 24 || ct.Length < 16) throw new FuzzInvariantException("Nonce/tag size");
            CheckHeaderInvariants(vault.Header);
        }
        catch (InvalidDataException) { }
        catch (NotSupportedException) { }
    }

    // ---- Target 2: TLV header directly (denser coverage of PmvHeader.Parse) --------------------
    static void FuzzHeader(ReadOnlySpan<byte> data)
    {
        if (data.Length > 65_536) return;                         // the outer parser enforces this
        try { CheckHeaderInvariants(PmvHeader.Parse(data)); }
        catch (InvalidDataException) { }
        catch (NotSupportedException) { }
    }

    static void CheckHeaderInvariants(PmvHeader h)
    {
        if (h.Slots.Count is < 1 or > 8) throw new FuzzInvariantException("Slot count");
        foreach (var s in h.Slots)
        {
            if (s.Type == SlotType.PasswordArgon2id && (s.MKiB < 19_456 || s.MKiB > 4_194_304 || s.T < 2 || s.T > 64 || s.P != 1))
                throw new FuzzInvariantException("Argon2id bounds not enforced");
            if (s.Type == SlotType.PasswordPbkdf2 && (s.T < 600_000 || s.T > 10_000_000))
                throw new FuzzInvariantException("PBKDF2 bounds not enforced");
        }
        // Round trip: what we accept, we can write, and re-read identically (unknown optional TLVs are dropped).
        var again = PmvHeader.Parse(h.Serialize());
        if (!again.VaultId.AsSpan().SequenceEqual(h.VaultId) || again.Revision != h.Revision ||
            again.SavedAt != h.SavedAt || again.Slots.Count != h.Slots.Count)
            throw new FuzzInvariantException("Header round trip");
        for (int i = 0; i < h.Slots.Count; i++)
            if (!again.Slots[i].WrapAd(h.VaultId).AsSpan().SequenceEqual(h.Slots[i].WrapAd(h.VaultId)) ||
                !again.Slots[i].Wrapped.AsSpan().SequenceEqual(h.Slots[i].Wrapped))
                throw new FuzzInvariantException("Slot round trip");
    }

    // ---- Target 3: body JSON parser directly ---------------------------------------------------
    static void FuzzBody(ReadOnlySpan<byte> data)
    {
        try { _ = VaultBody.Parse(data, Limits); }
        catch (JsonException) { }
        catch (InvalidDataException) { }
        catch (NotSupportedException) { }
    }

    // ---- Target 4: encrypt-then-feed. The fuzzer mutates PLAINTEXT; we seal it with the test key so
    //      DecryptBody succeeds and the whole unlocked path (decrypt -> parse -> model) gets coverage.
    static void FuzzSealedBody(ReadOnlySpan<byte> plaintext)
    {
        var (header, ad) = FixedHeader.Value;
        var ct = PmvCrypto.Seal(TestKey, TestNonce, ad, plaintext);
        using var vault = PmvVault.ForTesting(header, (byte[])TestKey.Clone());
        if (!vault.DecryptBody(ad, TestNonce, ct)) throw new FuzzInvariantException("Own ciphertext failed to open");
        if (!vault.BodyJson.AsSpan().SequenceEqual(plaintext)) throw new FuzzInvariantException("Decrypt mismatch");
        try { _ = VaultBody.Parse(vault.BodyJson, Limits); }
        catch (JsonException) { }
        catch (InvalidDataException) { }
        catch (NotSupportedException) { }
    }

    // ---- Target 5: merge. Input = three length-prefixed bodies (base, local, remote). -----------
    static void FuzzMerge(ReadOnlySpan<byte> data)
    {
        var parts = new List<byte[]>();
        for (int k = 0; k < 3; k++)
        {
            if (data.Length < 2) return;
            int len = BinaryPrimitives.ReadUInt16LittleEndian(data);
            data = data[2..];
            if (len > data.Length) return;
            parts.Add(data[..len].ToArray()); data = data[len..];
        }
        BodyModel b, l, r;
        try { b = VaultBody.Parse(parts[0], Limits); l = VaultBody.Parse(parts[1], Limits); r = VaultBody.Parse(parts[2], Limits); }
        catch (Exception e) when (e is JsonException or InvalidDataException or NotSupportedException) { return; }

        var (items, tombs, _) = VaultMerge.Merge(b.ItemMap(), l.ItemMap(), r.ItemMap(), l.TombMap(), r.TombMap());
        var outIds = items.Select(i => i.Id).Concat(tombs.Select(t => t.Id)).ToHashSet(StringComparer.Ordinal);
        foreach (var id in l.ItemMap().Keys.Concat(r.ItemMap().Keys))
            if (!outIds.Contains(id)) throw new FuzzInvariantException($"Merge lost item {id}");
        if (items.Select(i => i.Id).Distinct(StringComparer.Ordinal).Count() != items.Count)
            throw new FuzzInvariantException("Merge produced duplicate ids");
    }

    static (PmvHeader, byte[]) BuildFixedHeader()
    {
        var h = new PmvHeader { VaultId = new byte[16], Revision = 1, SavedAt = 1_764_200_000 };
        h.Slots.Add(new KeySlot { Id = 1, Type = SlotType.PasswordArgon2id, MKiB = 65_536, T = 3, P = 1 });
        var hdr = h.Serialize();
        var ad = new byte[16 + hdr.Length];
        "PMVAULT\0"u8.CopyTo(ad);
        BinaryPrimitives.WriteUInt16LittleEndian(ad.AsSpan(8), 1);
        BinaryPrimitives.WriteUInt16LittleEndian(ad.AsSpan(10), 0);
        BinaryPrimitives.WriteUInt32LittleEndian(ad.AsSpan(12), (uint)hdr.Length);
        hdr.CopyTo(ad, 16);
        return (h, ad);
    }
}
```

Notes on the targets:
- `ItemMap()` / `TombMap()` are small helpers on `BodyModel` that build the dictionaries `VaultMerge.Merge` takes. If a duplicate id ever reaches them, `ToDictionary` throws `ArgumentException` → crash → that's a real bug (the body parser should have rejected it).
- **No target runs Argon2id.** Unlock-path fuzzing uses `ForTesting` with a known vault key. If you ever fuzz `UnlockWithPassword`, inject a fake KDF in the fuzz build, or one input with `m = 4 GiB` will stall the run (that's audit finding PMV-01-001 territory).
- The fixed nonce in `FuzzSealedBody` is test-only. Add a release-build check that `PmvVault.ForTesting` is unreachable (it's `internal`, and only the test/fuzz assemblies have `InternalsVisibleTo`).

## 4. Seed corpus and dictionary

`fuzz/SeedGen/Program.cs` writes small valid and almost-valid files with fixed bytes, so the corpus is reproducible:

Not run — check before use.
```csharp
using System.Buffers.Binary;
using Pmv.Core;

static KeySlot Slot(byte id, SlotType type, uint m, uint t) => new()
{
    Id = id, Type = type, MKiB = m, T = t, P = type == SlotType.PasswordArgon2id ? 1u : 0u,
    Salt = Enumerable.Repeat(id, 16).ToArray(), WrapNonce = new byte[24], Wrapped = new byte[48]   // parser doesn't verify wraps
};

static byte[] File(PmvHeader h, int bodyLen)
{
    var hdr = h.Serialize();
    var f = new byte[16 + hdr.Length + 28 + bodyLen];
    "PMVAULT\0"u8.CopyTo(f);
    BinaryPrimitives.WriteUInt16LittleEndian(f.AsSpan(8), 1);
    BinaryPrimitives.WriteUInt32LittleEndian(f.AsSpan(12), (uint)hdr.Length);
    hdr.CopyTo(f, 16);
    BinaryPrimitives.WriteUInt32LittleEndian(f.AsSpan(16 + hdr.Length + 24), (uint)bodyLen);
    return f;
}

var dir = args.Length > 0 ? args[0] : "fuzz/corpus";
Directory.CreateDirectory($"{dir}/file"); Directory.CreateDirectory($"{dir}/header"); Directory.CreateDirectory($"{dir}/body");

PmvHeader H(params KeySlot[] slots) { var h = new PmvHeader { VaultId = new byte[16], Revision = 7, SavedAt = 1_764_200_000 }; h.Slots.AddRange(slots); return h; }

var seeds = new Dictionary<string, PmvHeader>
{
    ["min-argon"]   = H(Slot(1, SlotType.PasswordArgon2id, 19_456, 2)),
    ["default-2"]   = H(Slot(1, SlotType.PasswordArgon2id, 65_536, 3), Slot(2, SlotType.Recovery, 0, 0)),
    ["pbkdf2"]      = H(Slot(1, SlotType.PasswordPbkdf2, 0, 600_000), Slot(2, SlotType.Recovery, 0, 0)),
    ["eight-slots"] = H(Enumerable.Range(1, 8).Select(i => Slot((byte)i, SlotType.PasswordArgon2id, 65_536, 3)).ToArray()),
    ["max-argon"]   = H(Slot(1, SlotType.PasswordArgon2id, 4_194_304, 64)),
};
foreach (var (name, h) in seeds)
{
    System.IO.File.WriteAllBytes($"{dir}/file/{name}.pmv", File(h, 16));
    System.IO.File.WriteAllBytes($"{dir}/header/{name}.hdr", h.Serialize());
}
System.IO.File.WriteAllText($"{dir}/body/empty.json", """{"schema":1,"folders":[],"items":[],"tombstones":[],"settings":{}}""");
System.IO.File.WriteAllText($"{dir}/body/one-item.json",
    """{"schema":1,"folders":[{"id":"f-01","name":"Work"}],"items":[{"id":"a","type":"login","title":"Example","username":"me@example.com","password":"test-only","urls":[{"url":"https://example.com","match":"host"}],"createdAt":1,"modifiedAt":2,"rev":1,"history":[]}],"tombstones":[{"id":"b","deletedAt":3}],"settings":{}}""");
```

Also copy in: the committed fixture `tests/fixtures/v1-sample.pmv` and `v1-deterministic.pmv`; one file per error-catalogue code (`E_HEADER_BAD`, `E_SLOT_RANGE`, …); and, for v1.1, a file with an extended hardware-key slot ([[Hardware Key Unlock]]). The `sealed-body` corpus is the `body` corpus. The `merge` corpus is three bodies joined with 2-byte little-endian length prefixes.

`fuzz/pmv.dict` (libFuzzer dictionary format):

Not run — check before use.
```text
magic="PMVAULT\x00"
major1="\x01\x00"
minor0="\x00\x00"
tlv_end="\x00\x00\x00"
tlv_vault_id="\x01\x10\x00"
tlv_revision="\x02\x08\x00"
tlv_saved_at="\x03\x08\x00"
tlv_cipher="\x04\x01\x00\x01"
tlv_norm="\x05\x01\x00\x01"
tlv_slot="\x10\x66\x00"
tlv_optional="\x81\x00\x00"
tlv_reserved="\xff\x00\x00"
m_min="\x00\x4c\x00\x00"
m_default="\x00\x00\x01\x00"
m_max="\x00\x00\x40\x00"
m_over="\x01\x00\x40\x00"
t_two="\x02\x00\x00\x00"
pbkdf2_min="\xc0\x27\x09\x00"
u32_max="\xff\xff\xff\xff"
hdr_len_max="\x00\x00\x01\x00"
json_schema="\"schema\":1"
json_items="\"items\":["
json_id="\"id\":"
```

(`0x66` = 102, the slot length. Integers are little-endian: 19,456 = `00 4C 00 00`, 65,536 = `00 00 01 00`, 4,194,304 = `00 00 40 00`, 600,000 = `C0 27 09 00`.)

## 5. Running it on Windows

One-time setup:
- `dotnet tool install --global SharpFuzz.CommandLine` (provides the `sharpfuzz` instrumentation command).
- Download `libfuzzer-dotnet-windows.exe` from the official `libfuzzer-dotnet` releases linked from SharpFuzz's libFuzzer guide, or build it from `libfuzzer-dotnet-windows.cc` with clang. Check the hash of what you download.
- Get `scripts/fuzz-libfuzzer.ps1` from the SharpFuzz repo. Its parameters: `-libFuzzer`, `-project`, `-corpus` (required), `-dict`, `-timeout` (default 10), `-command` (default `sharpfuzz`). It publishes the project, instruments the non-system DLLs and runs libFuzzer with `--target_path=dotnet --target_arg=...`.

Quick run with the official script:

Not run — check before use.
```powershell
$env:PMV_FUZZ_TARGET = "header"
.\tools\fuzz-libfuzzer.ps1 `
  -libFuzzer .\tools\libfuzzer-dotnet-windows.exe `
  -project   .\fuzz\PmvFuzz\PmvFuzz.csproj `
  -corpus    .\fuzz\corpus\header `
  -dict      .\fuzz\pmv.dict `
  -timeout   10
```

The script does not pass `-max_len`, `-rss_limit_mb` or `-max_total_time`. `fuzz/run.ps1` does the same steps with those options (paths and the publish-folder DLL name follow the script's approach; check against the current script):

Not run — check before use.
```powershell
param(
  [Parameter(Mandatory)][ValidateSet("file","header","body","sealed-body","merge")] [string]$Target,
  [int]$Seconds = 600,
  [string]$LibFuzzer = ".\tools\libfuzzer-dotnet-windows.exe"
)
$ErrorActionPreference = "Stop"
$out = ".\fuzz\bin\$Target"
dotnet publish .\fuzz\PmvFuzz\PmvFuzz.csproj -c Release -o $out | Out-Host
& sharpfuzz (Join-Path $out "Pmv.Core.dll")                    # instrument ONLY the core
if ($LASTEXITCODE -ne 0) { throw "Instrumentation failed" }

$findings = ".\fuzz\findings\$Target\"
New-Item -ItemType Directory -Force $findings | Out-Null
$env:PMV_FUZZ_TARGET = $Target
& $LibFuzzer `
  -timeout=10 -rss_limit_mb=2560 -max_len=70000 -max_total_time=$Seconds `
  -dict=.\fuzz\pmv.dict -artifact_prefix=$findings `
  --target_path=dotnet --target_arg=(Join-Path $out "PmvFuzz.dll") `
  ".\fuzz\corpus\$Target"
exit $LASTEXITCODE
```

What to expect: thousands of executions per second for `header`, fewer for `sealed-body` (it does real AEAD work). libFuzzer prints `NEW`/`REDUCE` lines as coverage grows; it stops on the first crash and writes `crash-<sha1>`, `timeout-<sha1>` or `oom-<sha1>` into the findings folder.

## 6. Triage

1. **Reproduce without the fuzzer:** `dotnet run --project fuzz/PmvFuzz -- --repro fuzz/findings/header/crash-…` with `PMV_FUZZ_TARGET` set. Debug it in Visual Studio.
2. **Classify:**

| Symptom | Likely cause | Severity hint |
|---|---|---|
| `IndexOutOfRangeException`, `ArgumentOutOfRangeException` | Missing bounds check | Medium if reachable from a file the user opens |
| `OverflowException` from `checked`, or a negative length | Integer arithmetic on attacker lengths | Medium |
| `OutOfMemoryException` / `oom-` file | Length trusted before allocation | Medium (DoS) |
| `timeout-` file | Quadratic loop, KDF reached from parse | Medium (DoS) |
| `FuzzInvariantException` | Logic bug: accepted something the spec forbids, round-trip mismatch, merge lost data | Depends; "merge lost item" is High for any app that stores user secrets (a lost authenticator seed locks the user out of an account) |
| `ArgumentException` from `ToDictionary` | Duplicate ids accepted | High (data loss in merge) |

3. **Minimise** (optional): libFuzzer's `-minimize_crash=1 -runs=100000 <crash-file>`; whether this works through `libfuzzer-dotnet` is **unverified** — if not, hand-trim the file.
4. **Dedupe** by exception type + top stack frame in `Pmv.Core`.
5. **Fix**, then copy the file to `tests/Pmv.Core.Tests/FuzzRegressions/<target>/<short-name>.bin` and let the regression test below cover it. Add the file to the corpus too.
6. **Merge the corpus** occasionally so it stays small: libFuzzer `-merge=1 fuzz/corpus/header-new fuzz/corpus/header`, then replace the old folder.

Not run — check before use.
```csharp
public class FuzzRegressionTests
{
    public static TheoryData<string, string> Files()
    {
        var data = new TheoryData<string, string>();
        foreach (var dir in Directory.GetDirectories("FuzzRegressions"))
            foreach (var f in Directory.GetFiles(dir)) data.Add(Path.GetFileName(dir), f);
        return data;
    }

    [Theory, MemberData(nameof(Files))]
    public void Former_crash_is_handled(string target, string file)
    {
        var bytes = File.ReadAllBytes(file);
        var ex = Record.Exception(() => FuzzTargets.Run(target, bytes));  // same code as the harness, uninstrumented
        Assert.True(ex is null or InvalidDataException or NotSupportedException or JsonException,
            $"{target}/{Path.GetFileName(file)} threw {ex?.GetType().Name}: {ex?.Message}");
    }
}
```

Move the five target methods into a shared `FuzzTargets` class (linked into both the harness and the test project) so the regression test runs exactly what the fuzzer ran.

## 7. CI

Not run — check before use.
```yaml
# .github/workflows/fuzz.yml
name: fuzz
on:
  pull_request:
    paths: ["src/Pmv.Core/**", "fuzz/**"]
  schedule: [{ cron: "0 2 * * *" }]
  workflow_dispatch:
jobs:
  fuzz:
    runs-on: windows-latest
    strategy:
      fail-fast: false
      matrix: { target: [file, header, body, sealed-body, merge] }
    timeout-minutes: 45
    steps:
      - uses: actions/checkout@v7                 # major version unverified; pin by SHA in real use
      - uses: actions/setup-dotnet@v6
        with: { global-json-file: global.json }
      - run: dotnet tool install --global SharpFuzz.CommandLine
      - name: Fetch libFuzzer (pinned hash)
        shell: pwsh
        run: ./fuzz/get-libfuzzer.ps1            # downloads a pinned release and checks SHA-256
      - name: Fuzz
        shell: pwsh
        run: ./fuzz/run.ps1 -Target ${{ matrix.target }} -Seconds ${{ github.event_name == 'schedule' && 1800 || 300 }}
      - uses: actions/upload-artifact@v4
        if: failure()
        with: { name: findings-${{ matrix.target }}, path: fuzz/findings/** }
```

- PRs that touch the core: 5 minutes per target. Nightly: 30 minutes per target. Before a release that changes the format: run locally for a few hours.
- Keep the corpus in the repo (small binary files); commit new interesting inputs from nightly runs weekly.
- Pin third-party actions and tools by hash ([[Secure Auto-Update and Supply-Chain Safety]]).

## 8. Property tests alongside (CsCheck)

Fuzzing finds crashes; property tests check *meaning*. These use CsCheck (`Gen…Sample`); API shape from CsCheck's README, **check** the current version.

Not run — check before use.
```csharp
using CsCheck;

public class PmvProperties
{
    static readonly byte[] Fixture = File.ReadAllBytes("fixtures/v1-sample.pmv");   // throwaway test password
    const string Pw = "test-only-password-1";

    [Fact] public void Every_single_bit_flip_fails_to_open()
    {
        // Exhaustive is fine for a few-KB fixture: 8 x length cases. Argon2id runs only when the header still parses
        // and a slot is tried, so use a fixture made with the minimum params (m = 19,456 KiB, t = 2) to keep this fast.
        for (int i = 0; i < Fixture.Length; i++)
            for (int bit = 0; bit < 8; bit++)
            {
                var f = (byte[])Fixture.Clone(); f[i] ^= (byte)(1 << bit);
                Assert.False(TestOpen.TryOpen(f, Pw), $"flip at byte {i} bit {bit} still opened");
            }
    }

    [Fact] public void Every_truncation_is_a_clean_rejection()
    {
        for (int n = 0; n < Fixture.Length; n++)
        {
            var ex = Record.Exception(() => PmvVault.Parse(Fixture.AsSpan(0, n)));
            Assert.True(ex is InvalidDataException or NotSupportedException, $"length {n}: {ex?.GetType().Name}");
        }
    }

    [Fact] public void Random_bytes_never_throw_unexpected_exceptions() =>
        Gen.Byte.Array[0, 4096].Sample(bytes =>
        {
            var ex = Record.Exception(() => PmvVault.Parse(bytes));
            return ex is null or InvalidDataException or NotSupportedException;
        }, iter: 20_000);

    [Fact] public void Header_round_trips_for_random_valid_headers() =>
        Gens.Header.Sample(h =>
        {
            var again = PmvHeader.Parse(h.Serialize());
            return again.Revision == h.Revision && again.Slots.Count == h.Slots.Count
                && again.VaultId.AsSpan().SequenceEqual(h.VaultId);
        });

    [Fact] public void Merge_laws_hold() =>
        Gens.Body.Select(Gens.Body).Sample((b, x) =>
            MergeHelpers.Same(MergeHelpers.Run(b, x, x), x) &&     // both sides made the same change -> that change
            MergeHelpers.Same(MergeHelpers.Run(b, b, x), x));      // only remote changed -> remote
}
```

`Gens.Header` builds headers from in-range values (`Gen.UInt[19_456, 4_194_304]` for m, `Gen.UInt[2, 64]` for t, 1-8 slots with distinct ids). `TestOpen.TryOpen` returns false for any of the allowed exceptions or a failed unlock. The bit-flip and truncation tests are the walkthrough's section 10 made concrete.

## 9. Rust and differential checks

If you keep the Rust implementation from the walkthrough, fuzz it with `cargo fuzz` (nightly toolchain; Windows support **unverified**, use WSL if needed) and add a **differential test**: run both parsers over every corpus and regression file and compare accept/reject plus `(vault_id, revision, slot count)`. A file that one accepts and the other rejects is a spec ambiguity — fix the spec first, then both parsers.

## Checklist

- [ ] `Pmv.Core` separate, no broad catches, `InternalsVisibleTo` only for tests and fuzz.
- [ ] Five targets build and run locally with the dictionary.
- [ ] No target reaches Argon2id; `-timeout` and `-rss_limit_mb` set.
- [ ] Seed corpus generated and committed; fixtures and error-code files included.
- [ ] Every crash → regression file + passing test before the fix merges.
- [ ] PR (5 min) and nightly (30 min) CI jobs; findings uploaded on failure.
- [ ] CsCheck properties: bit flips, truncations, random bytes, round trip, merge laws.
- [ ] Differential C#/Rust check if both exist.
- [ ] Harness handed to your auditor with instructions.

## Worked example

Goal: one realistic session with this harness on the reference parser from [[Encrypted Vault Build Walkthrough - Vault v1 Spec]], from a new invariant to a committed fix. It shows the kind of bug fuzzing finds in code that already "never crashes".

**Step 1 - add a canonical-encoding invariant to the header target.** The existing round-trip check compares fields. A stricter property for a format whose bytes are used as AEAD associated data: if a header contains no optional TLVs, `Serialize(Parse(bytes))` must equal `bytes` exactly. Non-canonical encodings aren't a confidentiality problem here (any change breaks the body tag), but they mean two parsers can disagree, and they hide sloppy checks.

Not run — check before use.
```csharp
static bool HasOptionalTlv(ReadOnlySpan<byte> h)
{
    for (int p = 0; p + 3 <= h.Length;)
    {
        byte t = h[p]; int len = BinaryPrimitives.ReadUInt16LittleEndian(h[(p + 1)..]);
        if ((t & 0x80) != 0) return true;
        p += 3 + len;
        if (t == 0x00) break;
    }
    return false;
}

static void FuzzHeaderCanonical(ReadOnlySpan<byte> data)
{
    if (data.Length > 65_536) return;
    PmvHeader h;
    try { h = PmvHeader.Parse(data); }
    catch (InvalidDataException) { return; }
    catch (NotSupportedException) { return; }
    CheckHeaderInvariants(h);
    if (!HasOptionalTlv(data) && !h.Serialize().AsSpan().SequenceEqual(data))
        throw new FuzzInvariantException("Non-canonical header accepted");
}
// Register as target "header-canonical" in Main, and add it to the CI matrix.
```

**Step 2 - run it.** `./fuzz/run.ps1 -Target header-canonical -Seconds 600` with the `header` corpus. With the `tlv_end` dictionary entry and the small seeds, expect a crash file quickly (the bug below is a single length byte away from a seed).

**Step 3 - reproduce and read it.** `dotnet run --project fuzz/PmvFuzz -- --repro fuzz/findings/header-canonical/crash-…`. The input ends with `00 02 00 AA BB` instead of `00 00 00`: an **end record with a non-zero length**. The parser's `case 0x00: end = true; break;` never checks `len`, so the trailing two bytes are swallowed as the end record's value, `pos == h.Length` holds, and the header is accepted. `Serialize` then writes a 3-byte end record, so the round trip changes the bytes. (Expect the same invariant to also flag headers whose records are in a different order from the one `Serialize` writes. Decide in the spec whether record order is fixed; making it fixed is simpler to reason about.)

**Step 4 - fix, with the regression file first.** Copy the crash file to `tests/Pmv.Core.Tests/FuzzRegressions/header-canonical/end-with-length.bin`, watch `Former_crash_is_handled` fail, then change one line in `PmvHeader.Parse`:

Not run — check before use.
```csharp
case 0x00: Need(v, 0); end = true; break;      // spec 3.2: "len = 0. Must be the last record"
```

Re-run the target for 10 minutes: no new findings. Add the file to the `header` corpus too.

**Step 5 - a second finding from the differential check (section 9).** Running the Rust parser over the same corpus shows one disagreement: a header with an unknown TLV type `0xFF`. C# treats it as optional (`(type & 0x80) != 0`), the Rust version rejected it. Spec 3.2 says optional types are `0x80`-`0xFE`, so `0xFF` is undefined: a **spec ambiguity**, not a crash. Resolve it in the spec first ("`0xFF` is reserved and critical: reject"), then make both parsers match and add `tlv_reserved` cases to the regression folder.

**Step 6 - record it.** Two lines in the findings log ([[Security Code Review Checklist - Apps That Hold Secrets]]): PMV-FZ-001 (Low, non-canonical end record accepted, fixed), PMV-FZ-002 (Low, `0xFF` TLV ambiguity, spec clarified). Both go into the auditor hand-off ([[Security Audit Worked Example]]) as evidence the harness is used, not just present.

## 10. Fuzzing on other stacks

The PMV harness is .NET, but every app that parses outside input benefits. Pick the native tool for the language.

| Language | Tool | Start command | Notes |
|---|---|---|---|
| Go 1.18+ | Built-in fuzzing (`func FuzzX(f *testing.F)`) | `go test -fuzz=FuzzX -fuzztime=5m` | Corpus in `testdata/fuzz/FuzzX/`; failing inputs saved there automatically |
| Rust | `cargo-fuzz` (libFuzzer), `afl.rs` | `cargo fuzz run parse_header -- -max_total_time=300` | Nightly toolchain; `arbitrary` crate for structured inputs |
| Python | Atheris (libFuzzer-based) | `python fuzz_parse.py -max_total_time=300` | Instrument with `atheris.instrument_imports()` |
| JavaScript / TypeScript | Jazzer.js | `npx jazzer fuzz/parse.fuzz.js` | Also integrates with Jest |
| Java / Kotlin | Jazzer | `jazzer --cp=... --target_class=...` | Finds injection bugs with sanitizers too |
| Swift / C / C++ | libFuzzer via `-sanitize=fuzzer` (clang) | build + run binary | Combine with AddressSanitizer |
| Any open-source project | **OSS-Fuzz** (continuous, free for accepted projects); **ClusterFuzzLite** in your own CI | GitHub Action | Long-running fuzzing without your own servers |

## 11. Worked example 2: fuzzing an `otpauth://` parser in Go

A different project type: a Go CLI authenticator (or the Go backend of a mobile app) that imports `otpauth://` URIs from QR codes. QR codes come from web pages and screenshots, so the parser takes hostile input.

Not run — check before use (Go 1.22+).
```go
// otpauth.go
package otp

import (
	"encoding/base32"
	"errors"
	"net/url"
	"strconv"
	"strings"
)

type Key struct {
	Issuer, Account string
	Secret          []byte
	Digits, Period  int
	Algorithm       string
}

var ErrInvalid = errors.New("invalid otpauth URI")

func Parse(s string) (*Key, error) {
	if len(s) > 4096 {
		return nil, ErrInvalid
	}
	u, err := url.Parse(s)
	if err != nil || u.Scheme != "otpauth" || u.Host != "totp" {
		return nil, ErrInvalid
	}
	q := u.Query()
	sec := strings.ToUpper(strings.TrimRight(q.Get("secret"), "="))
	secret, err := base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(sec)
	if err != nil || len(secret) < 10 || len(secret) > 128 {
		return nil, ErrInvalid
	}
	k := &Key{Secret: secret, Digits: 6, Period: 30, Algorithm: "SHA1"}
	label := strings.TrimPrefix(u.Path, "/")
	if i := strings.IndexByte(label, ':'); i >= 0 {
		k.Issuer, k.Account = label[:i], label[i+1:]
	} else {
		k.Account = label
	}
	if iss := q.Get("issuer"); iss != "" {
		k.Issuer = iss
	}
	if d := q.Get("digits"); d != "" {
		n, err := strconv.Atoi(d)
		if err != nil || (n != 6 && n != 7 && n != 8) {
			return nil, ErrInvalid
		}
		k.Digits = n
	}
	if p := q.Get("period"); p != "" {
		n, err := strconv.Atoi(p)
		if err != nil || n < 10 || n > 300 {
			return nil, ErrInvalid
		}
		k.Period = n
	}
	switch a := strings.ToUpper(q.Get("algorithm")); a {
	case "", "SHA1":
	case "SHA256", "SHA512":
		k.Algorithm = a
	default:
		return nil, ErrInvalid
	}
	return k, nil
}
```

```go
// otpauth_fuzz_test.go
package otp

import "testing"

func FuzzParse(f *testing.F) {
	f.Add("otpauth://totp/Example:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example")
	f.Add("otpauth://totp/x?secret=GEZDGNBVGY3TQOJQ&digits=8&period=60&algorithm=SHA256")
	f.Add("otpauth://hotp/x?secret=GEZDGNBVGY3TQOJQ&counter=1")
	f.Fuzz(func(t *testing.T, s string) {
		k, err := Parse(s)
		if err != nil {
			return // rejection is fine; panics are not
		}
		// Invariants: anything accepted is within the limits the code generator relies on.
		if k.Digits < 6 || k.Digits > 8 || k.Period < 10 || k.Period > 300 || len(k.Secret) < 10 {
			t.Fatalf("accepted out-of-range key: %+v", k)
		}
	})
}
```

Run `go test -fuzz=FuzzParse -fuzztime=5m ./otp`. Any panic or `t.Fatalf` saves the input under `testdata/fuzz/FuzzParse/`, which `go test` then replays forever as a regression. Commit that folder.

## 12. Fuzzing outside file formats

- **Discord bot command parsers** (custom prefix commands, embed builders that parse user markdown, scheduled-message cron strings): fuzz with Jazzer.js; invariants such as "output never contains `@everyone` unless the input allowed it" and "never exceeds Discord's 2,000-character message limit".
- **Web APIs**: schema-aware API fuzzers (for example Schemathesis for OpenAPI) send malformed requests; assert no 5xx and no stack traces in responses.
- **Roblox server validators**: Luau has no coverage-guided fuzzer, but you can write property tests that call each `RemoteEvent` handler with random types, NaN, huge numbers and long strings, and assert the handler rejects without erroring.
- **Import parsers** in every app type (CSV, JSON backups, QR payloads): same rules as the PMV harness: size caps, allow-listed exceptions, regression files.

## What great looks like (fuzzing)

- [ ] Every parser of outside input has a fuzz target, with invariants beyond "doesn't crash" (round trip, bounds, no data loss).
- [ ] Targets reach deep code: encrypt-then-feed or test seams get past MACs and checksums.
- [ ] Time and memory limits are set; no target reaches a KDF or network call.
- [ ] Corpus, dictionary and regression files are committed; every crash became a test before the fix merged.
- [ ] CI runs short fuzzing on PRs touching parsers and longer runs nightly (or OSS-Fuzz / ClusterFuzzLite).
- [ ] The findings log records fuzz-found issues with ids.

## Common AI mistakes with fuzzing

| Mistake | Fix |
|---|---|
| Wrapping the target in `try { … } catch { }` | Allow-list expected exception types; everything else must crash |
| Fuzzing only the outer encrypted file | Add targets after the MAC check (section 3, target 4) |
| Seeding with large real files containing secrets | Small synthetic seeds; throwaway test passwords |
| Writing a "fuzzer" that loops over `Random` bytes without coverage feedback | Use a coverage-guided tool (libFuzzer, Go fuzzing, Atheris, Jazzer) |
| Letting the target call the network or a KDF | Stub them; parse must be pure |
| Not committing crash inputs | Commit them as regression files |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Fuzzing only the encrypted file | AEAD rejects almost every mutation; add `sealed-body` and `body` targets |
| `catch (Exception)` in the harness or core | Allow-list exception types; let everything else crash |
| Instrumenting everything in the publish folder | Instrument `Pmv.Core.dll` only (or exclude system and NSec DLLs) |
| Parse that runs a KDF | Unbounded time per input; keep KDF in unlock, never in parse |
| Corpus of large real vaults | Slow; keep seeds small (< 4 KB) and let the fuzzer grow them |
| Real secrets in the corpus | Synthetic data and the throwaway test password only |
| Ignoring `timeout-` and `oom-` files | They're DoS bugs; triage them like crashes |
| Fixed test key/nonce leaking into the app | `internal` + `InternalsVisibleTo`, and a release-build check |
| Invariants that only compare parsed fields | Add a canonical-bytes check for inputs without optional fields |
| Treating parser disagreements as "the other one is wrong" | Fix the spec text first, then both implementations |

## FAQ

**Why not just fuzz the whole `.pmv` file?**
Almost every mutation breaks the AEAD tag, so the fuzzer never reaches the JSON body parser. The `sealed-body` target mutates plaintext and encrypts it with a test key so the decrypted path gets coverage.

**How long should I fuzz?**
5 minutes per target on PRs that touch the core, 30 minutes nightly, a few hours before a release that changes the format. Coverage growth (`NEW` lines) flattening out is the signal to stop a manual run.

**Can the fuzzer run Argon2id?**
It must not: a single input with m = 4 GiB stalls the run. Parsing never runs a KDF, and unlock-path fuzzing uses `PmvVault.ForTesting` with a known key.

**What counts as a crash?**
Any exception other than `InvalidDataException`, `NotSupportedException` (and `JsonException` for bodies), any timeout or OOM, and any broken invariant such as a merge losing an item.

**Does fuzzing replace property tests?**
No. Fuzzing finds crashes and hangs; CsCheck properties check meaning (every bit flip fails, merge laws). Run both ([[Property-Based Testing and Fuzzing]]).

**Should the importers be fuzzed too?**
Yes: CSV, Bitwarden JSON, KDBX XML, CXF, `otpauth://` and migration QR parsers all take hostile input ([[Vault Formats and Import-Export]], [[TOTP Authenticator Build Guide]]).

**Can I fuzz on Windows without WSL?**
Yes for .NET: SharpFuzz plus `libfuzzer-dotnet-windows.exe`. `cargo fuzz` for the Rust parser is easiest under WSL (Windows support **unverified**).

**What do I give an auditor?**
The harness, corpus, dictionary, run script and findings log, so they can extend it rather than start from zero ([[Security Audit Worked Example]]).

**I am not using .NET. Where do I start?**
Go and Rust have the smoothest paths (built-in `go test -fuzz`, `cargo fuzz`); Python has Atheris; JavaScript has Jazzer.js. Worked example 2 shows the Go flow end to end.

**Is OSS-Fuzz only for big projects?**
It accepts open-source projects with meaningful users; ClusterFuzzLite gives similar short runs in your own CI for any project.

## Unverified / changes fast

- Jazzer.js, Atheris and ClusterFuzzLite command names; OSS-Fuzz acceptance criteria.
- SharpFuzz 2.3.0 is the version noted in [[Property-Based Testing and Fuzzing]]; recheck NuGet. `SharpFuzz.CommandLine` tool name from general knowledge.
- How `fuzz-libfuzzer.ps1` builds `--target_arg` (publish path vs project) — read the current script; parameters confirmed 2026-11-28.
- libFuzzer flags (`-minimize_crash`, `-merge`, `-rss_limit_mb`) through `libfuzzer-dotnet` on Windows.
- CsCheck API details (`Sample` overloads, `iter:` parameter name, `Gen.UInt[min, max]`).
- GitHub Actions major versions.

## Real-world references

- [[Postmortems - Supply Chain and Update Failures]] - CrowdStrike Channel File 291 (2024): a content parser read past an array because a field count was trusted; the same bug class this harness hunts.
- [[Reference Repos - Security and Password Apps]] - rage's `fuzz/` targets (age format), KeePassXC `src/format` (KDBX parser worth comparing).
- [[Postmortems - Security Breaches in Password Managers and Auth]] - KeePass and Bitwarden CVEs: local-input bugs matter for any app that opens encrypted files (password vaults, authenticator backups, encrypted archives) because those files arrive from cloud folders and email.
- SharpFuzz libFuzzer guide - https://github.com/Metalnem/sharpfuzz/blob/master/docs/libFuzzer.md
- libFuzzer documentation - https://llvm.org/docs/LibFuzzer.html
- CsCheck - https://github.com/AnthonyLloyd/CsCheck

## Sources

Checked 2026-11-28.
- https://github.com/Metalnem/sharpfuzz/blob/master/docs/libFuzzer.md — `Fuzzer.LibFuzzer.Run`, Windows libFuzzer steps, script usage
- https://raw.githubusercontent.com/Metalnem/sharpfuzz/master/scripts/fuzz-libfuzzer.ps1 — parameters (`libFuzzer`, `project`, `corpus`, `dict`, `timeout`, `command`), instrumentation loop, `--target_path=dotnet --target_arg=` invocation
- https://www.nuget.org/packages/SharpFuzz — package
- https://llvm.org/docs/LibFuzzer.html — dictionary format, `-max_len`, `-timeout`, `-rss_limit_mb`, `-merge`, artefact names
- https://github.com/AnthonyLloyd/CsCheck — CsCheck generators and `Sample`
- https://go.dev/doc/security/fuzz/ — Go native fuzzing (general knowledge, not re-fetched)
- https://google.github.io/oss-fuzz/ — OSS-Fuzz and ClusterFuzzLite (general knowledge)

## Related

- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — the parser under test
- [[Property-Based Testing and Fuzzing]] — concepts, other stacks
- [[Security Audit Worked Example]] — findings this harness would have caught
- [[Hardware Key Unlock]] — v1.1 extended slots to add to the corpus
- [[Vault Formats and Import-Export]] — importers deserve the same treatment
- [[Security Code Review Checklist - Apps That Hold Secrets]]
- [[Desktop Testing Crash Reporting and CI]]
- [[Unit Testing in .NET]]
- [[Security Apps MOC]]
