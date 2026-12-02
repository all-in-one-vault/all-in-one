---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, regex]
source: claude-chat
cssclasses: [sec-languages]
type: reference
summary: "Regex syntax, flavour differences (.NET, JS, Python, PCRE2/ripgrep, Go RE2, Rust), ReDoS defences, reusable patterns, replacement syntax per tool, a terminal text-processing toolbox, and Lua/Luau patterns."
use-when: ["writing or debugging a regular expression", "porting a regex between C#, JS, Python, Go or ripgrep", "parsing user or external input safely", "bulk find/replace across a repo", "matching strings in Luau with string patterns"]
stack: [csharp, dotnet, typescript, javascript, python, go, rust, powershell, luau]
level: intermediate
verified: 2026-11-28
---

# Regex and Text Processing Cheat Sheet

Regex syntax that works across .NET, JavaScript, Python, PowerShell and ripgrep, the differences between them, and when to use something other than regex. Luau uses **Lua patterns**, which are a different language (see the end).

> [!summary] TL;DR
> - Learn one syntax (.NET/PCRE-style). It carries over to JS, Python, PowerShell and ripgrep with small flag and named-group differences.
> - **Go (RE2) and Rust's `regex` crate have no backreferences and no lookaround.** In return they guarantee linear-time matching, so ReDoS can't happen.
> - In C#, use `[GeneratedRegex]` everywhere, and give every pattern that sees user or external input a timeout (or `RegexOptions.NonBacktracking`).
> - Most "it matched too much" bugs come down to three things: a missing anchor, a greedy `.*` that should be lazy `.*?` or a negated class `[^"]*`, and a `.` that should be escaped as `\.`.
> - Use real parsers for JSON, XML, CSV, HTML, paths and command lines. Regex is for flat text.
> - In Luau, `%d` replaces `\d`, `-` is the lazy `*`, and there's no alternation and no `{n,m}`.
> - **Checked 2026-11-28:** Python 3.15 still rejects `(?<name>...)` (use `(?P<name>...)`); Node 26 supports `RegExp.escape`, `(?i:...)` modifiers and duplicate named groups; .NET 10's `NonBacktracking` throws `NotSupportedException` on lookarounds, backreferences and atomic groups.

## Use this note when

- You're writing a pattern for validation, extraction or find/replace in code, an editor or the terminal.
- You're moving a pattern between languages and it suddenly stops matching.
- You're accepting patterns or input from users (search boxes, filters, rule files) and need to stay safe from catastrophic backtracking.
- You need a quick terminal pipeline to search or rewrite text across a repo.

Read something else when you're parsing structured formats: JSON/settings belong in [[Local Data Storage and Encryption]]. Input validation for APIs is covered in [[API Security Hardening Checklist]]. Fuzzing your parsers is in [[Property-Based Testing and Fuzzing]].

## Core syntax

| Token | Meaning | Example → matches |
|---|---|---|
| `.` | Any character except newline (unless the singleline/`s` flag is set) | `a.c` → `abc`, `a-c` |
| `\d` `\w` `\s` | Digit, word char `[A-Za-z0-9_]` (Unicode-aware in .NET), whitespace | `\d{4}` → `2026` |
| `\D` `\W` `\S` | Negations | |
| `[abc]` `[^abc]` `[a-z]` | Character class, negated class, range | `[A-F0-9]+` → hex |
| `^` `$` | Start/end of input (of each **line** with multiline/`m`) | `^\s*#` → comment lines |
| `\A` `\z` `\Z` | Absolute start / end of input / end before a final newline (.NET, Python `\A` `\Z`, PCRE). Not in JS | `\A\d+\z` |
| `\b` `\B` | Word boundary / not a boundary | `\bcat\b` |
| `*` `+` `?` | 0+, 1+, 0 or 1 (greedy) | |
| `{n}` `{n,}` `{n,m}` | Counted repetition | `\d{1,3}` |
| `*?` `+?` `??` `{n,m}?` | **Lazy** versions | `<.+?>` → one tag |
| `*+` `++` `?+` | **Possessive** (never gives back). PCRE2, Java, Python 3.11+. Not in .NET or JS | `"[^"]*+"` |
| `(?>...)` | Atomic group (same idea as possessive). .NET, PCRE2, Python 3.11+ | `(?>\d+)px` |
| `(...)` | Capturing group | `(\d+)x(\d+)` → `1920x1080` |
| `(?:...)` | Non-capturing group | `(?:https?://)?` |
| `(?<name>...)` | Named group (.NET, JS, Python 3.12+ accepts it too, PCRE2). Python's classic form is `(?P<name>...)`. **Correction 2026-11-28:** Python 3.15.0 rejects `(?<w>...)` with `re.PatternError: unknown extension ?<w`, so in Python always write `(?P<name>...)` | `(?<w>\d+)x(?<h>\d+)` |
| `\1` `\k<name>` | Backreference. Python's classic form is `(?P=name)` | `(\w)\1` → `ll` |
| `a\|b` | Alternation | `jpg\|png` |
| `(?=...)` `(?!...)` | Lookahead / negative lookahead | `\d+(?=px)` |
| `(?<=...)` `(?<!...)` | Lookbehind / negative lookbehind | `(?<=v)\d+\.\d+` |
| `\.` `\\` `\(` | Escape a metacharacter | `\.exe$` |
| `(?i)` `(?m)` `(?s)` `(?x)` | Inline flags: ignore case, multiline, singleline, ignore pattern whitespace | `(?i)^steam` |
| `(?i:...)` | Scoped flag that applies to one group only (.NET, PCRE2, Python, Go, Rust. In JS, see the flavour table) | `(?i:steam)_App` |
| `\p{L}` `\p{Lu}` `\p{N}` `\P{L}` | Unicode category: letter, uppercase letter, number, not-letter | `\p{L}+` → `Straße` |
| `\uFFFF` `\x{1F600}` `\u{1F600}` | Code point escapes (`\u{...}` needs the `u`/`v` flag in JS) | |
| `\t` `\n` `\r` | Tab, line feed, carriage return. Windows text has `\r\n`, so `$` alone can leave a `\r` behind | `\r?\n` |
| `\G` | Where the previous match ended (.NET, PCRE2) | Tokenisers |

## Flavour differences (the bit that breaks when you port)

| Feature | .NET | JavaScript (ES2024+) | Python `re` | PCRE2 / `rg -P` | Go `regexp` (RE2) | Rust `regex` |
|---|---|---|---|---|---|---|
| Engine | Backtracking (+ `NonBacktracking` option) | Backtracking | Backtracking | Backtracking (JIT) | **Linear time** | **Linear time** |
| Backreferences `\1` | Yes | Yes | Yes | Yes | **No** | **No** |
| Lookahead/lookbehind | Yes, variable-length lookbehind | Yes, variable-length lookbehind | Yes, lookbehind must be **fixed width** | Yes, lookbehind mostly fixed/bounded | **No** | **No** |
| Named group | `(?<n>)` | `(?<n>)` | `(?P<n>)`, `(?<n>)` from 3.12 (**unverified** exact version). **Checked 2026-11-28: 3.15.0 accepts only `(?P<n>)`** | both | `(?P<n>)` and `(?<n>)` | `(?P<n>)` and `(?<n>)` |
| Atomic / possessive | Atomic only | No | Both from 3.11 | Both | No | No |
| Inline flags | `(?imsx)` and `(?i:...)` | Flags after the slash. `(?i:...)` modifiers are ES2025 (**unverified**) | `(?aiLmsux)` | Yes | `(?imsU)` | `(?imsxuU)` |
| `\w` Unicode by default | Yes | No (ASCII), unless `u`/`v` and you use `\p{...}` | Yes for `str` patterns | Needs `(*UCP)` or flag | ASCII | Yes (can disable) |
| Replacement group syntax | `$1` `${name}` | `$1` `$<name>` | `\1` `\g<name>` | Tool-specific | `$1` `${name}` | `$1` `${name}` |
| Timeout support | Yes (`matchTimeout`) | No | No | Match limits | Not needed | Not needed |

Rules of thumb when porting:

- To **Go or Rust**: rewrite lookarounds as capture groups plus code. For example, instead of `\d+(?=px)`, use `(\d+)px` and read group 1. Rewrite backreferences as a second check in code.
- To **Python**: a variable-length lookbehind such as `(?<=v|ver)` fails with "look-behind requires fixed-width pattern". Split it into `(?:(?<=v)|(?<=ver))`. (Both confirmed on Python 3.15.0 on 2026-11-28: the split form finds `1` and `2` in `"v1 ver2"`. Possessive `*+` and atomic `(?>...)` also work there. The error class is `re.PatternError`, with `re.error` kept as an alias.) Rename every `(?<name>...)` to `(?P<name>...)` and `\k<name>` to `(?P=name)`.
- To **JavaScript**: there's no `\A` or `\z`. Use `^`/`$` without the `m` flag. There's no `(?x)` verbose mode. Add the `u` (or `v`) flag whenever you use `\p{...}` or astral characters.
- JS also has the `d` flag (match indices) and the `v` flag (set notation such as `[\p{L}--[a-z]]` and string properties). From general knowledge, ES2025 added `RegExp.escape()`, duplicate named groups in different alternatives, and inline modifiers `(?i:...)`. All three are **unverified** against the spec, so check engine support (Node and browser versions) before relying on them.
- **Checked on Node 26.13.1 (2026-11-28):** all three work. `RegExp.escape("app.exe (x86)")` returns `\x61pp\.exe\x20\(x86\)` (it escapes a leading alphanumeric and spaces as `\x..` so the result is safe anywhere in a pattern); `/(?i:steam)_App/` matches `STEAM_App` but not `STEAM_APP`; `/(?<y>\d{4})-\d{2}|\d{2}\/(?<y>\d{4})/` compiles and fills `groups.y` from whichever branch matched; `/[\p{L}--[a-z]]/v` matches `A` but not `a`. Browser support still needs checking for extension and web code.

## Patterns you'll reuse

| Need | Pattern | Notes |
|---|---|---|
| SemVer `1.4.0`, `1.4.0-beta.2` | `^(?<maj>0\|[1-9]\d*)\.(?<min>0\|[1-9]\d*)\.(?<pat>0\|[1-9]\d*)(?:-(?<pre>[0-9A-Za-z.-]+))?$` | Simplified (the official SemVer regex is stricter) |
| Version tag `v1.4.0` | `^v\d+\.\d+\.\d+$` | Good for CI tag filters |
| `<Version>` in a csproj | `<Version>(?<v>[^<]+)</Version>` | Quick scripts only. Use an XML parser for edits |
| `key=value` lines (INI, `.env`) | `^\s*(?<k>[A-Za-z0-9_.-]+)\s*=\s*(?<v>.*?)\s*$` | With multiline |
| Resolution `2560x1440@165` | `(?<w>\d+)\s*[x×]\s*(?<h>\d+)(?:\s*@\s*(?<hz>\d+))?` | Display settings |
| Windows exe name in a path | `[^\\/]+\.exe$` | Or just `Path.GetFileName` |
| GUID | `^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$` | Or `Guid.TryParse` |
| Trailing whitespace | `[ \t]+$` | Editor find/replace with multiline |
| Duplicate words | `\b(\w+)\s+\1\b` | Docs and store copy (not in Go/Rust) |
| Email | **Don't use regex.** Check for an `@`, then send a confirmation email | Full RFC regexes are unreadable |
| IPv4 (strict-ish) | `^(?:(?:25[0-5]\|2[0-4]\d\|1\d\d\|[1-9]?\d)\.){3}(?:25[0-5]\|2[0-4]\d\|1\d\d\|[1-9]?\d)$` | Or `IPAddress.TryParse` (it accepts odd forms like `1.2.3`, so check `AddressFamily` and round-trip) |
| ISO date `2026-11-27` | `^(?<y>\d{4})-(?<m>0[1-9]\|1[0-2])-(?<d>0[1-9]\|[12]\d\|3[01])$` | Shape only. Validate with `DateOnly.TryParseExact` |
| ISO timestamp | `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z\|[+-]\d{2}:\d{2})$` | Then parse with `DateTimeOffset` |
| URL-ish (for highlighting, not validation) | `\bhttps?://[^\s<>"')\]]+` | Validate with `Uri.TryCreate(..., UriKind.Absolute, out var u) && u.Scheme is "https"` |
| Absolute Windows path | `^(?:[A-Za-z]:\\\|\\\\[^\\]+\\[^\\]+\\)` | Drive or UNC prefix. Use `Path.IsPathFullyQualified` in code |
| Hex colour (inside code) | `^#(?:[0-9a-fA-F]{3}){1,2}$` or with alpha `^#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?$` | Matches values like `#58CC02` |
| Roblox asset id | `rbxassetid://(?<id>\d+)` and `roblox\.com/(?:library\|catalog\|asset)/(?<id>\d+)` | Luau version below |
| Log line `2026-11-27 14:03:11.512 [ERR] Scan failed` | `^(?<ts>\S+ \S+) \[(?<lvl>[A-Z]{3})\] (?<msg>.*)$` | Match Serilog's template if you change it |
| Steam app id in a path | `steamapps[\\/]common[\\/](?<game>[^\\/]+)` | Game launchers and library tools |
| Quoted string with escapes | `"(?:[^"\\]\|\\.)*"` | Linear because the alternatives can't overlap |
| Blank lines (collapse runs) | `(?:\r?\n){3,}` → replace with `\r\n\r\n` | Markdown and changelog clean-up |
| Leading BOM | `^\uFEFF` | Files saved by Windows PowerShell 5.1 |

## .NET specifics

Not run — check before use.

```csharp
using System.Text.RegularExpressions;

public static partial class Patterns
{
    // Source-generated (verified): faster startup, AOT/trim friendly, debuggable generated code
    [GeneratedRegex(@"^(?<w>\d+)x(?<h>\d+)$", RegexOptions.CultureInvariant)]
    public static partial Regex Resolution();                // partial method form

    [GeneratedRegex(@"\bcolour\b", RegexOptions.IgnoreCase, matchTimeoutMilliseconds: 250)]
    public static partial Regex Colour { get; }                 // partial property form (.NET 9+ / C# 13)
}

if (Patterns.Resolution().Match(text) is { Success: true } m)
{
    int w = int.Parse(m.Groups["w"].ValueSpan);
    int h = int.Parse(m.Groups["h"].ValueSpan);
}

string clean = Patterns.Colour.Replace(input, "color");
foreach (ValueMatch vm in Patterns.Resolution().EnumerateMatches(text)) { /* allocation-free */ }
```

| Fact | Detail |
|---|---|
| `[GeneratedRegex]` | Prefer it over `RegexOptions.Compiled`. It has all the throughput benefits with no runtime compilation cost, and it caches the instance for you. The generator ignores `Compiled` |
| Analyzer | Flags `new Regex(...)` calls that could be converted, and offers a fix |
| Not supported by the generator | Case-insensitive backreferences, and `RegexOptions.NonBacktracking`. For those it falls back to a cached normal `Regex` |
| **Timeouts** | Always set a timeout for patterns that run on user or external input (catastrophic backtracking, ReDoS). `RegexMatchTimeoutException` is what gets thrown |
| `NonBacktracking` | Linear-time engine for untrusted patterns or input. It doesn't support lookarounds or backreferences (general knowledge) |
| Replacement syntax | `$1`, `${name}`, `$$` for a literal `$`, `$0` or `$&` for the whole match |
| Culture | Add `RegexOptions.CultureInvariant` with `IgnoreCase`, otherwise the Turkish-I problem can change results on some PCs |
| Span APIs | `IsMatch(ReadOnlySpan<char>)`, `EnumerateMatches`, `Count`, and `EnumerateSplits` (.NET 9+, **unverified** name) avoid allocating `Match` objects. Confirmed 2026-11-28 on .NET 10.0.15: `Regex.EnumerateSplits(input, pattern)` yields `Range` values (`"a, b;c"` split on `[,;]\s*` gives `a`, `b`, `c`) |
| `NonBacktracking` limits (checked 2026-11-28) | Constructing a `NonBacktracking` regex with a lookahead, a backreference or an atomic group throws `NotSupportedException` ("RegexOptions.NonBacktracking is not supported in conjunction with expressions containing: 'positive lookahead...'"). On `^(a+)+$` against 40 `a`s plus `!`, the backtracking engine hit a 200 ms timeout; `NonBacktracking` answered `false` in about 33 ms including first-use construction |
| `Regex.Escape` | Escape user text before inserting it into a pattern, e.g. a search box that does "contains" |

### A replace with a callback

Not run — check before use.

```csharp
// Turn "{gameName}" placeholders into values; unknown keys stay as they are.
static string Fill(string template, IReadOnlyDictionary<string, string> values) =>
    Placeholder().Replace(template, m =>
        values.TryGetValue(m.Groups["key"].Value, out var v) ? v : m.Value);

[GeneratedRegex(@"\{(?<key>[A-Za-z][A-Za-z0-9_]*)\}")]
private static partial Regex Placeholder();
```

### Without regex: span-based parsing for hot paths

For fixed formats inside a polling loop or a big log file, spans beat regex on speed and allocations:

Not run — check before use.

```csharp
// "volume=65;app=spotify.exe" → (65, "spotify.exe") without allocating substrings for the number
static bool TryParseSetting(ReadOnlySpan<char> line, out int volume, out string app)
{
    volume = 0; app = "";
    foreach (Range r in line.Split(';'))                  // MemoryExtensions.Split (.NET 9+)
    {
        ReadOnlySpan<char> part = line[r];
        int eq = part.IndexOf('=');
        if (eq < 0) continue;
        ReadOnlySpan<char> key = part[..eq].Trim(), val = part[(eq + 1)..].Trim();
        if (key.SequenceEqual("volume")) _ = int.TryParse(val, out volume);
        else if (key.SequenceEqual("app")) app = val.ToString();
    }
    return app.Length > 0;
}
```

`SearchValues<char>` (.NET 8+) speeds up "find any of these characters" checks (`span.IndexOfAny(searchValues)`). Benchmark both versions with BenchmarkDotNet before choosing (see [[Profiling CPU and Memory]]).

## ReDoS: catastrophic backtracking

A backtracking engine can take exponential time when a pattern has **nested or overlapping quantifiers** and the input *almost* matches.

| Dangerous shape | Example | Why | Safer version |
|---|---|---|---|
| Nested quantifier | `(a+)+$` | Each `a` can belong to the inner or the outer loop | `a+$` |
| Overlapping alternation inside a loop | `(\w\|\d)+$` | `\d` is also `\w` | `\w+$` |
| `.*` followed by `.*` | `^(.*),(.*),(.*)$` on a long line with no commas | Many ways to split | `^([^,]*),([^,]*),([^,]*)$` |
| Optional runs next to each other | `\s*\s*` or `(\s*x?)*` | Many ways to divide the spaces | Merge into one `\s*` |
| Email-style patterns | `^([a-z0-9]+\.?)+@` | Nested and optional | Don't validate email with regex |

Defences, in order:

1. **Write patterns whose alternatives can't overlap.** Use negated classes (`[^"]*`) instead of lazy dots where you can.
2. **Set a timeout** in .NET (`matchTimeoutMilliseconds`, or `AppContext.SetData("REGEX_DEFAULT_MATCH_TIMEOUT", TimeSpan.FromMilliseconds(250))` for a process-wide default; the AppContext key is from general knowledge, so check it). Checked 2026-11-28 on .NET 10: the key works **only if set before the first `Regex` is created** (set at the top of `Main`, `new Regex("x").MatchTimeout` is 100 ms; set later in the process, it stayed infinite, `-1 ms`).
3. **Use a linear-time engine** for untrusted patterns: `RegexOptions.NonBacktracking` (.NET), Go `regexp`, Rust `regex`, `re2` bindings. Ripgrep's default engine is linear too. Only `-P` (PCRE2) backtracks.
4. **Limit input length** before matching (for example, reject a 1 MB "game name").
5. **Fuzz the parser** with random and near-miss input (see [[Property-Based Testing and Fuzzing]]).

User-supplied search box? Treat the text as literal: `Regex.Escape(userText)`, or skip regex and use `string.Contains(userText, StringComparison.OrdinalIgnoreCase)`.

## Same idea, other tools

| Tool | Match | Replace | Flags |
|---|---|---|---|
| **PowerShell** | `'notepad.exe' -match '^(?<n>\w+)\.exe$'` → `$Matches.n` | `$s -replace '\s+$', ''` (.NET regex, `$1` in **single** quotes) | `-cmatch` = case-sensitive (the default is insensitive) |
| PowerShell, many files | `Select-String -Path *.log -Pattern 'ERROR (?<code>\d+)'` | - | `-CaseSensitive`, `-AllMatches` |
| PowerShell, split | `'a, b;c' -split '[,;]\s*'` | - | `-split` takes a regex. Use `.Split(',')` for a literal |
| **ripgrep** | `rg -n 'RegisterHotKey\(' -g '*.cs'` | `rg 'old' -r 'new'` (prints only, doesn't edit files) | `-i`, `-w`, `-U` multiline, `-P` PCRE2 for lookarounds |
| **JavaScript** | `/(?<w>\d+)x(?<h>\d+)/.exec(s)?.groups` | `s.replaceAll(/\s+/g, " ")` | `g i m s u y`, plus `d` (indices) and `v` (set notation) in modern engines |
| JS, all matches | `[...s.matchAll(/\d+/g)]` | - | Needs `g` |
| JS, replace with function | `s.replace(/\{(\w+)\}/g, (_, k) => vals[k] ?? _)` | `$<name>` in a string replacement | |
| **Python** | `re.search(r"(?P<w>\d+)x(?P<h>\d+)", s)` | `re.sub(r"\s+$", "", s, flags=re.M)` | `re.I re.M re.S re.X`. Always use raw strings `r"..."` |
| Python, whole-string match | `re.fullmatch(r"\d+", s)` | `re.sub(pattern, lambda m: ..., s)` | `re.compile` once, reuse in loops |
| **Go** | `regexp.MustCompile("(?P<w>\\d+)x(?P<h>\\d+)").FindStringSubmatch(s)` (or a raw backtick string) | `re.ReplaceAllString(s, "${w}")` | `(?i)` inline only. See [[Go for Tools and CLIs]] |
| **Rust** | `Regex::new(r"(?<w>\d+)x(?<h>\d+)")?.captures(s)` | `re.replace_all(s, "$w")` | `RegexBuilder` for flags |
| **VS Code / Visual Studio find** | Enable `.*` | `$1` in the replace box | VS Code: `\n` matches newlines in regex mode |
| **sd** (simpler sed, Rust) | - | `sd 'old(\d+)' 'new$1' file.txt` (edits in place) | `-F` literal, `-p` preview |

### Python verbose mode

Big patterns become readable when you comment them:

Not run — check before use.

```python
import re

LOG_LINE = re.compile(r"""
    ^(?P<date>\d{4}-\d{2}-\d{2})\s      # 2026-11-27
     (?P<time>\d{2}:\d{2}:\d{2}(?:\.\d+)?)\s
     \[(?P<level>[A-Z]{3})\]\s           # [ERR]
     (?P<msg>.*)$
""", re.VERBOSE)

for line in open("app.log", encoding="utf-8"):
    if (m := LOG_LINE.match(line)) and m["level"] == "ERR":
        print(m["date"], m["msg"])
```

In verbose mode, spaces and `#` comments inside the pattern are ignored, so a literal space must be `\s`, `\ ` or `[ ]`. .NET has the same mode with `RegexOptions.IgnorePatternWhitespace` or `(?x)`.

## Text-processing toolbox (terminal)

| Job | Tool / command | PowerShell-only equivalent |
|---|---|---|
| Find text in a repo | `rg -n "pattern" -g "*.cs"` | `Get-ChildItem -Recurse -Filter *.cs \| Select-String "pattern"` |
| List files containing X | `rg -l "TODO"` | `Select-String ... -List \| Select Path` |
| Count matches per file | `rg -c "LogError"` | `Select-String ... \| Group-Object Path` |
| Find files by name | `fd "\.csproj$"` | `Get-ChildItem -Recurse -Filter *.csproj` |
| Replace in many files | `rg -l old \| ForEach-Object { sd 'old' 'new' $_ }` | `(Get-Content f -Raw) -replace 'old','new' \| Set-Content f` |
| Pick a field from JSON | `jq -r '.tag_name' release.json` | `(Get-Content release.json -Raw \| ConvertFrom-Json).tag_name` |
| Edit YAML (CI files) | `yq '.jobs.build.runs-on = "windows-latest"' -i ci.yml` | No built-in YAML cmdlet (the `powershell-yaml` module exists) |
| Columns from text (`awk '{print $2}'`) | `awk` from Git Bash | `-split` and index: `($line -split '\s+')[1]` |
| First / last lines | `head` / `tail` in Git Bash | `Get-Content f -TotalCount 20` / `-Tail 20 -Wait` |
| Unique sorted lines | `sort -u` | `Get-Content f \| Sort-Object -Unique` |
| CSV filter | `xsv`/`qsv` (third-party) | `Import-Csv sales.csv \| Where-Object Country -eq 'GB'` |
| Diff two files | `git diff --no-index a.txt b.txt` | `Compare-Object (gc a.txt) (gc b.txt)` |

Install with winget (search the names to confirm IDs): ripgrep, fd, sd, jq, yq. More in [[Terminal and PowerShell Productivity]].

When editing files from PowerShell, watch the encoding. `Set-Content` in pwsh 7 writes UTF-8 without a BOM, while Windows PowerShell 5.1 does not, so pass `-Encoding utf8`. Also keep the file's line endings (`-Raw` reads the file as one string and keeps `\r\n`).

## When **not** to use regex

| Data | Use instead |
|---|---|
| JSON | `System.Text.Json` (`JsonDocument` / source-gen), `jq` in the terminal, `ConvertFrom-Json` |
| XML / csproj / XAML | `XDocument`, `Select-Xml` |
| CSV | A CSV parser (quoted commas break naive splits). `Import-Csv` in PowerShell |
| Paths | `Path.GetFileName`, `Path.Combine`, `pathlib` |
| Command lines | A real argument parser |
| Simple fixed delimiters in hot paths | `ReadOnlySpan<char>.IndexOf` / `Split` on spans with no allocations |
| HTML | An HTML parser |
| URLs | `Uri` / `new URL()` / `urllib.parse` |
| Versions | `Version.TryParse`, the `semver` packages (npm, crates) |
| Dates | `DateOnly.TryParseExact`, `DateTimeOffset.TryParse` with `CultureInfo.InvariantCulture` |
| Code (C#, TS) | Roslyn / the TypeScript compiler API / tree-sitter for real refactors |

## Testing regexes

- **regex101.com** has flavours for PCRE2, JavaScript, Python, Go, Java, .NET and Rust. It explains each token and shows the backtracking step count, which is a quick ReDoS smell test. Don't paste private data into it.
- Keep a **table-driven unit test** next to every non-trivial pattern, with matches, non-matches and near misses:

Not run — check before use.

```csharp
[Theory]
[InlineData("1920x1080", true)]
[InlineData("1920 x 1080", false)]   // the strict pattern has no spaces
[InlineData("x1080", false)]
[InlineData("19201080", false)]
public void Resolution_pattern(string input, bool expected) =>
    Assert.Equal(expected, Patterns.Resolution().IsMatch(input));
```

- Add a **timing test** for any pattern that faces external input: feed it 50,000 characters of near-miss text and assert it finishes within a timeout.
- Test on **real samples**: log lines from users, real game paths with spaces and Unicode, `\r\n` line endings.

## Luau: Lua patterns aren't regex

| Lua pattern | Regex equivalent |
|---|---|
| `%d %a %w %s %p %u %l %x %c` | `\d`, letters, `\w`-ish (no `_`), `\s`, punctuation, upper, lower, hex digit, control |
| `%D` etc. | Negation |
| `.` `*` `+` `?` | Same, but they apply to **single characters/classes only** (no groups with quantifiers) |
| `-` | Lazy `*` |
| `%` | The escape character (`%.` for a literal dot, `%%` for `%`) |
| `[%w_]` `[^%s]` | Sets work, and classes can go inside them |
| `()` | Capture (no alternation `\|`, no `{n,m}`) |
| `()` with nothing inside | Position capture (returns the index) |
| `%1` | Backreference to capture 1 inside the pattern |
| `%b()` | Balanced pair, e.g. `%b()` matches `(a(b)c)` |
| `%f[%w]` | Frontier (similar to `\b`) |
| `^` `$` | Anchors (only special at the start/end of the pattern) |

Not run — check before use.

```lua
local w, h = string.match("2560x1440", "^(%d+)x(%d+)$")
for word in string.gmatch(text, "%a+") do print(word) end
local cleaned = string.gsub(name, "%s+$", "")
```

More Luau string tools:

Not run — check before use.

```lua
-- Plain find (4th arg true = no pattern magic): safe for user text
local s, e = string.find(chatMessage, "[gift]", 1, true)

-- Asset ids
local id = string.match(url, "rbxassetid://(%d+)") or string.match(url, "/asset/%?id=(%d+)")

-- Split on commas without patterns (Luau built-in)
local parts = string.split("sword,shield,potion", ",")

-- "No alternation" workaround: try several patterns
local function matchAny(text: string, patterns: {string}): string?
    for _, p in patterns do
        local m = string.match(text, p)
        if m then return m end
    end
    return nil
end

-- Escape user text before using it inside a pattern
local function escapePattern(s: string): string
    return (string.gsub(s, "([%^%$%(%)%%%.%[%]%*%+%-%?])", "%%%1"))
end

-- Formatting
print(string.format("%-12s %5.1f%%", "Progress", 65.0))
```

`gsub` with a function or a table replacement is the Luau answer to callbacks: `string.gsub(tpl, "{(%w+)}", values)`. More in [[Luau Language Essentials]]. Lune scripts outside Roblox use the same string library (see [[Luau Beyond Roblox - Lune and Standalone Tooling]]).

## Decision guide

| Situation | Do this |
|---|---|
| Fixed format, hot path, C# | Span parsing (`IndexOf`, `Split`, `SearchValues`) |
| Fixed format, normal code | `[GeneratedRegex]` with anchors |
| User types a search term | Literal `Contains` or `Regex.Escape` |
| User writes the pattern (power-user filter) | `NonBacktracking` or RE2-style engine + timeout + length limit |
| Bulk edit across a repo | `rg -l` to find, `sd` or your IDE's regex replace to change, then review `git diff` |
| Structured data | Its parser (see "When not to use regex") |
| Roblox | Lua patterns, `string.find(..., true)` for literal user text |

## Quick reference

| Want | Write |
|---|---|
| Whole string only | `^...$` (or `\A...\z` in .NET/Python) |
| Up to the next quote | `[^"]*` |
| Shortest match | `.*?` |
| Optional group | `(?:...)?` |
| Case-insensitive part | `(?i:...)` |
| Any line ending | `\r?\n` |
| A literal dot / backslash | `\.` / `\\` |
| Group without capturing | `(?:...)` |
| Name a group | `(?<name>...)` (or `(?P<name>...)` in Python, Go) |

## Worked example

**Goal:** a focus-timer tray app lets users add their own "these apps count as distractions" rules (the timer pauses and nags when one is in front). Most users type an exe name (`steam.exe`); power users want a pattern (`^Discord(PTB|Canary)?\.exe$`). The rule engine runs every few seconds against every process name, so a bad pattern must never hang the tray app or burn CPU.

Design decisions, in order:

1. **Default to literal matching.** A plain exe name compares with `OrdinalIgnoreCase`; no regex involved.
2. **Regex mode uses the linear-time engine.** `RegexOptions.NonBacktracking` makes ReDoS impossible, and it refuses lookarounds and backreferences at *rule creation*, so the UI can show the error immediately.
3. **Belt and braces:** cap pattern length (200) and input length (260), and keep a timeout in case someone later removes `NonBacktracking`.
4. **`CultureInvariant` with `IgnoreCase`**, so a Turkish-locale PC doesn't change what `I` matches.

Ran as a file-based app (.NET SDK 10.0.404, runtime 10.0.15) on 2026-11-28 with earlier example names; only names changed since, so re-run before use (`dotnet run AppRules.cs`).

```csharp
// AppRules.cs: user-written "this app is a distraction" rules for a focus-timer tray app.
// Run: dotnet run AppRules.cs
using System.Text.RegularExpressions;

var rules = new[]
{
    AppRule.TryCreate("Steam", "steam.exe", isRegex: false),
    AppRule.TryCreate("Any Discord build", @"^Discord(PTB|Canary)?\.exe$", isRegex: true),
    AppRule.TryCreate("Evil", @"^(a+)+$", isRegex: true),          // ReDoS shape, still safe here
    AppRule.TryCreate("Lookahead", @"\w+(?=\.exe)", isRegex: true), // rejected: not linear-time
};

foreach (var r in rules)
    Console.WriteLine(r.Rule is null ? $"rejected: {r.Error}" : $"ok: {r.Rule.Name}");

string[] running = ["explorer.exe", "DiscordCanary.exe", "STEAM.EXE", new string('a', 5000) + "!"];
foreach (var exe in running)
    foreach (var (rule, _) in rules)
        if (rule is not null && rule.Matches(exe))
            Console.WriteLine($"{exe[..Math.Min(exe.Length, 30)]} -> {rule.Name}");

sealed class AppRule
{
    const int MaxPatternLength = 200;
    const int MaxInputLength = 260;                      // MAX_PATH-ish; longer names are not real exe names
    static readonly TimeSpan Timeout = TimeSpan.FromMilliseconds(50);

    public string Name { get; }
    readonly Regex? _regex;
    readonly string? _literal;

    AppRule(string name, Regex? regex, string? literal) => (Name, _regex, _literal) = (name, regex, literal);

    public static (AppRule? Rule, string? Error) TryCreate(string name, string pattern, bool isRegex)
    {
        if (pattern.Length is 0 or > MaxPatternLength) return (null, "pattern empty or too long");
        if (!isRegex) return (new AppRule(name, null, pattern), null);
        try
        {
            var re = new Regex(pattern,
                RegexOptions.NonBacktracking | RegexOptions.IgnoreCase | RegexOptions.CultureInvariant,
                Timeout);
            return (new AppRule(name, re, null), null);
        }
        catch (ArgumentException e) { return (null, $"invalid pattern: {e.Message}"); }
        catch (NotSupportedException) { return (null, "lookarounds, backreferences and atomic groups aren't allowed"); }
    }

    public bool Matches(string exeName)
    {
        if (exeName.Length > MaxInputLength) return false;
        if (_literal is not null) return exeName.Equals(_literal, StringComparison.OrdinalIgnoreCase);
        try { return _regex!.IsMatch(exeName); }
        catch (RegexMatchTimeoutException) { return false; }
    }
}
```

Output on 2026-11-28 with earlier example names (only names changed since; re-run before use):

```text
ok: Steam
ok: Any Discord build
ok: Evil
rejected: lookarounds, backreferences and atomic groups aren't allowed
DiscordCanary.exe -> Any Discord build
STEAM.EXE -> Steam
```

What the run shows: the ReDoS-shaped `^(a+)+$` is accepted but harmless (linear engine), the 5,001-character fake name is skipped by the length cap, the lookahead rule is rejected with a message the settings UI can display, and case-insensitive literal matching catches `STEAM.EXE`.

**Next steps an AI should take in the real app:**

- Keep `AppRule` behind the app's settings store and validate rules again when they're imported from a shared rules file (that file is untrusted input).
- Add the table-driven tests from "Testing regexes" for each built-in rule, plus one timing test feeding 50,000 near-miss characters.
- If the same rules must work in the Rust or Go helper, they already will: both engines are linear-time and reject the same constructs, so a rule that passes `NonBacktracking` ports cleanly (character-class details aside).
- For the Roblox side (chat filters, command parsing), use `string.find(text, needle, 1, true)` for user text and the `escapePattern` helper above; Lua patterns can't catastrophically backtrack in the same way, but long inputs still cost time, so cap lengths there too.

## What great looks like

A regex in production code meets the bar when:

- [ ] It's **anchored** to what it must match (`^…$`, `\A…\z`, or `fullmatch`) unless a partial match is intended.
- [ ] It's **compiled once** (static field, `[GeneratedRegex]`, module-level `re.compile`, `regexp.MustCompile` at package level), not rebuilt per call.
- [ ] User input inserted into a pattern is **escaped** (`Regex.Escape`, `re.escape`, `regexp.QuoteMeta`, `RegExp.escape` where available).
- [ ] Any pattern run on untrusted input has a **timeout or a linear-time engine** (`RegexOptions.NonBacktracking`, Go/Rust `regex`) and an input length limit.
- [ ] It has a **table of test cases**: matches, near-misses and pathological inputs, kept next to the pattern.
- [ ] Complex patterns use **named groups** and verbose/commented mode, or are replaced by a small parser.
- [ ] It isn't parsing a format that has a real parser (JSON, HTML, CSV, URLs, email addresses, dates, semver).

## Idiomatic vs AI-typical regex

| AI-typical | Idiomatic | Why |
|---|---|---|
| A 300-character "RFC 5322 email regex" | `MailAddress.TryCreate` / a simple `^[^@\s]+@[^@\s]+\.[^@\s]+$` sanity check, then a confirmation email | Only delivery proves an address; huge patterns reject valid ones |
| Regex over HTML or JSON | A parser (`AngleSharp`, DOM APIs, `JSON.parse`, `System.Text.Json`) | Nesting and escaping defeat regex |
| `new Regex(pattern)` inside a loop | `[GeneratedRegex(@"…")] private static partial Regex Pattern();` (.NET 7+) | Compiled at build time, no per-call cost |
| JS `const re = /x/g; if (re.test(a)) … if (re.test(b))` | No `g` flag for `test`, or reset `lastIndex` | Global regexes keep state between calls |
| `str.replace("a", "b")` in JS expecting all occurrences | `str.replaceAll("a", "b")` or `/a/g` | `replace` with a string replaces only the first |
| `.*` between fields | Negated classes (`[^,]*`) or lazy `.*?` | Fewer surprises, less backtracking |
| `\d` assumed ASCII-only | `[0-9]`, or `RegexOptions.ECMAScript` in .NET, `re.ASCII` in Python | `\d` matches other Unicode digits in .NET and Python 3 |
| JS regex without the `u` flag on user text | `u` or `v` flag | Correct handling of emoji and astral characters |
| Building a pattern from user input by concatenation | Escape the input first | Otherwise `.` or `(` in input changes the pattern, or enables ReDoS |

## Common AI mistakes with regex

| Mistake | Fix |
|---|---|
| Using lookbehind/backreferences in Go or Rust `regex` | Not supported (linear engines); capture and check in code, or use `regexp2`/`fancy-regex` with care |
| Lua code using `\d`, `|` or `{n}` | Lua patterns differ: `%d`, no alternation, no counted repetition ([[Luau Beyond Roblox - Lune and Standalone Tooling]] for tooling) |
| PowerShell `-match` assumed case-sensitive | It's case-insensitive; use `-cmatch` |
| Forgetting `RegexOptions.CultureInvariant` with `IgnoreCase` in .NET | Turkish-i style bugs on some machines |
| Claiming a pattern is "safe" without testing pathological input | Add `aaaa…!` style cases with a timeout in tests |

## Second worked example - redacting secrets from a SaaS service's logs

**Goal:** a Node/TypeScript API must never write tokens, API keys or email addresses into logs or error reports, even when they appear in free-text messages (exception messages, upstream error bodies). Structured fields are redacted by key (pino's `redact`); free text is redacted by a small set of anchored, linear-time-friendly patterns with tests. This rotates away from the desktop log-parsing example above.

Not run — check before use.

```ts
// src/redact.ts
// Each rule: a bounded pattern (no nested quantifiers) and a replacement label.
const RULES: ReadonlyArray<readonly [RegExp, string]> = [
  // Bearer tokens in headers or messages
  [/\bBearer\s+[A-Za-z0-9\-._~+/]{16,512}=*/g, "Bearer [REDACTED]"],
  // JWTs: three base64url segments
  [/\beyJ[A-Za-z0-9_-]{5,2048}\.[A-Za-z0-9_-]{5,4096}\.[A-Za-z0-9_-]{0,1024}/g, "[JWT]"],
  // key=value / "key": "value" pairs for sensitive names
  [/\b(api[_-]?key|secret|password|token)(["']?\s*[:=]\s*["']?)[^\s"',;]{4,256}/gi, "$1$2[REDACTED]"],
  // Email addresses (deliberately simple; this is for redaction, not validation)
  [/\b[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,253}\.[A-Za-z]{2,24}\b/g, "[EMAIL]"],
];

const MAX_INPUT = 16_384; // never run patterns over unbounded strings

export function redact(text: string): string {
  let out = text.length > MAX_INPUT ? text.slice(0, MAX_INPUT) + "…[truncated]" : text;
  for (const [pattern, replacement] of RULES) out = out.replace(pattern, replacement);
  return out;
}
```

```ts
// src/logger.ts
import pino from "pino";
import { redact } from "./redact.ts";

export const log = pino({
  redact: { paths: ["req.headers.authorization", "req.headers.cookie", "*.password", "*.token"], censor: "[REDACTED]" },
  formatters: { log: (obj) => (typeof obj.msg === "string" ? { ...obj, msg: redact(obj.msg) } : obj) },
  hooks: {
    logMethod(args, method) {          // also scrub string arguments passed as the message
      method.apply(this, args.map((a) => (typeof a === "string" ? redact(a) : a)) as Parameters<typeof method>);
    },
  },
  serializers: { err: (e: Error) => ({ type: e.name, message: redact(e.message), stack: redact(e.stack ?? "") }) },
});
```

```ts
// src/redact.test.ts   →   node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { redact } from "./redact.ts";

const cases: Array<[string, string]> = [
  ["Authorization: Bearer abcdefghijklmnop1234", "Authorization: Bearer [REDACTED]"],
  ['upstream said {"api_key": "sk_live_PLACEHOLDER"}', 'upstream said {"api_key": "[REDACTED]"}'],
  ["password=hunter2hunter2 next", "password=[REDACTED] next"],
  ["mail ada@example.com failed", "mail [EMAIL] failed"],
  ["nothing secret here", "nothing secret here"],
];

for (const [input, expected] of cases) {
  test(`redacts: ${input.slice(0, 30)}`, () => assert.equal(redact(input), expected));
}

test("pathological input stays fast", () => {
  const evil = "a".repeat(15_000) + "@";
  const t = performance.now();
  redact(evil);
  assert.ok(performance.now() - t < 50, "redaction took too long");
});
```

Design points: every quantifier has an upper bound and there are no nested quantifiers, so V8's backtracking engine stays near-linear; input length is capped; structured redaction by key (pino `redact`) handles the common case and regex is only the safety net for free text; the test table includes a "nothing to redact" case and a timing case. Redaction is defence in depth — the first rule is still "don't log request bodies". Field names in the pino options are from memory (**unverified** for the current pino major).

## Pitfalls

| Mistake | Fix |
|---|---|
| `.` matching a literal dot in `file.exe` | Escape it: `file\.exe` |
| `^` and `$` acting per line unexpectedly (or not) | Check the multiline flag. Use `\A`/`\z` for "whole input" |
| `$` leaving `\r` at the end on Windows text | Match `\r?$` or trim lines first |
| Greedy `.*` swallowing several fields | Use `[^,]*` or `.*?` |
| `IsMatch` returning true on a partial match | Anchor the pattern, or use Python's `re.fullmatch` |
| A pattern copied from JS fails in Go | Remove lookarounds and backreferences |
| Python lookbehind error | Make it fixed width or split the alternatives |
| PowerShell `-replace` with `"$1"` in double quotes | PowerShell expands `$1` first. Use single quotes `'$1'` |
| `-split '.'` returning empty strings | `-split` uses regex, so `.` matches everything. Use `-split '\.'` or `.Split('.')` |
| ReDoS from a user-controlled pattern | Timeout + linear engine + length limit |
| Regex used to "sanitise" HTML or SQL | Use encoding/parameterisation instead (see [[API Security Hardening Checklist]]) |
| Lua `string.find(text, "a.b")` matching `axb` | Pass `plain = true` as the 4th argument, or escape with `%` |
| Python `re.PatternError: unknown extension ?<w` | Python wants `(?P<w>...)`, even on 3.15 |
| Setting `REGEX_DEFAULT_MATCH_TIMEOUT` in a settings-load method | Too late if any `Regex` already ran. Set it first thing in `Main`/`App` startup |
| Adding `NonBacktracking` to an existing pattern and it throws | The pattern has lookarounds/backreferences/atomic groups. Rewrite as captures plus code, like porting to Go/Rust |
| A huge "complete" email or URL regex from an AI | Use the platform parser (`MailAddress`, `URL`) plus a simple sanity pattern |
| JS `/g` regex reused with `.test()` | Drop `g`, or reset `lastIndex` |
| Unbounded quantifiers in redaction/validation patterns on untrusted text | Add upper bounds and cap input length |

## FAQ

**Which flavour should I learn first?**
.NET/PCRE style. It carries over to JS, Python, PowerShell and ripgrep with small differences, and the flavour table above lists them.

**Is `[GeneratedRegex]` always better than `new Regex(...)`?**
For fixed patterns, yes: faster startup, AOT and trimming friendly. For user-supplied patterns you have to build at runtime, use `new Regex` with `NonBacktracking` and a timeout, like the worked example.

**How do I stop ReDoS when users type patterns?**
Use a linear-time engine (`NonBacktracking`, Go, Rust, RE2), cap pattern and input length, and keep a timeout. See the ReDoS section and [[Property-Based Testing and Fuzzing]].

**Can I use `(?<name>...)` in Python?**
No, not even on 3.15.0 (checked 2026-11-28). Use `(?P<name>...)` and `m["name"]`.

**Does JavaScript have `RegExp.escape` now?**
Yes on Node 26 (checked 2026-11-28). For browser extensions, check your minimum Chrome/Firefox version first, or keep a small escape helper as a fallback.

**Should I validate emails or URLs with regex?**
No. For email, check there's one `@` and send a confirmation link. For URLs, use `Uri.TryCreate` / `new URL()` and check the scheme. Regex is fine for highlighting URLs in text.

**How do I do a safe bulk rename across the repo?**
`rg -l 'OldName'` to list files, change them with your IDE's regex replace or `sd`, then read `git diff` before committing. Never run an unreviewed in-place replace across `bin/`, `obj/` or `node_modules`.

**Why does my Luau pattern match too much?**
Usually an unescaped `.` or `-` (`-` is the lazy quantifier in Lua patterns). Escape with `%` or use `string.find(s, needle, 1, true)` for literal text. See [[Luau Language Essentials]].
**Can I use regex to keep secrets out of logs?**
As a safety net only: redact structured fields by key first, avoid logging bodies, then run bounded patterns over free text with a test table. See the second worked example.

**Why does my JavaScript regex match only every other time?**
It has the `g` (or `y`) flag, so `test`/`exec` continue from `lastIndex`. Remove the flag for yes/no checks.

## Unverified / changes fast

- JavaScript ES2025 additions (`RegExp.escape`, inline modifiers `(?i:...)`, duplicate named groups in different alternatives): from general knowledge, not checked against the spec. Check Node and browser support first.
- The exact Python version that started accepting `(?<name>...)` without the `P`: **unverified**. `(?P<name>...)` always works.
- .NET `EnumerateSplits` name and version, and the `REGEX_DEFAULT_MATCH_TIMEOUT` AppContext key: from general knowledge.
- `NonBacktracking` feature limits: from general knowledge.
- Web searches for this rewrite hit the session search limit on 2026-11-27, so only the .NET source-generator page below was confirmed for this note.
- Update 2026-11-28: several items above were settled by running code locally. Confirmed: JS `RegExp.escape`, `(?i:...)` and duplicate named groups on Node 26.13.1; `EnumerateSplits`, the `REGEX_DEFAULT_MATCH_TIMEOUT` key (set before first use) and the `NonBacktracking` construct limits on .NET 10.0.15. Corrected: Python 3.15.0 does **not** accept `(?<name>...)`. Still **unverified**: browser support for the ES2025 regex features, and whether any Python version accepts `(?<name>...)`.
- Added 2026-12-01: `RegExp.escape` browser/Node availability and the pino `redact`/`hooks.logMethod` option shapes are from memory (**unverified**).

## Real-world references

- [[Algorithms for App Developers - Search, Text and Diff]]: when to switch from regex to tries, Aho-Corasick, fuzzy matching or diff algorithms.
- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]: Unicode, case-folding and line-ending traps that break patterns.
- [[Cookbook - CSharp Everyday Tasks]]: string, file and parsing recipes that pair with `[GeneratedRegex]`.
- [[Data Formats and Serialisation Cheat Sheet]]: the parsers to use instead of regex for JSON, CSV, TOML and YAML.
- [[Standards, RFCs and Specs Every App Developer Meets]]: Unicode, URL and SemVer specs behind the reusable patterns.
- .NET regular expressions (official): https://learn.microsoft.com/dotnet/standard/base-types/regular-expressions
- Python `re` (official): https://docs.python.org/3/library/re.html
- MDN regular expressions guide: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions

## Sources

- https://learn.microsoft.com/en-us/dotnet/standard/base-types/regular-expression-source-generators — `[GeneratedRegex]`, analyzer, unsupported options, caching (checked 2026-11)
- https://pkg.go.dev/regexp — Go RE2 syntax, no backreferences or lookaround, linear time (general knowledge, not re-opened 2026-11)
- https://docs.rs/regex — Rust `regex` crate guarantees (general knowledge, not re-opened 2026-11)
- https://docs.python.org/3/library/re.html — Python `re` syntax and flags (general knowledge, not re-opened 2026-11)
- https://regex101.com — multi-flavour tester (tool link)
- Local runs on 2026-11-28: Node 26.13.1 (ES2025 regex features), Python 3.15.0 (`re` named groups, lookbehind, possessive/atomic), .NET 10.0.15 file-based apps (`EnumerateSplits`, `NonBacktracking`, AppContext timeout, the worked example)
- https://learn.microsoft.com/dotnet/standard/base-types/regular-expression-source-generators — `[GeneratedRegex]` (doc home, not re-fetched 2026-12-01)
- https://getpino.io/#/docs/redaction — pino redaction (not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Modern CSharp Cheat Sheet]] — `[GeneratedRegex]`, spans and other performance habits
- [[Terminal and PowerShell Productivity]] — ripgrep, `Select-String`, profile setup
- [[Luau Language Essentials]] — strings and the rest of the language
- [[Luau Beyond Roblox - Lune and Standalone Tooling]]
- [[Go for Tools and CLIs]] — RE2 in practice
- [[Property-Based Testing and Fuzzing]] — fuzz the parsers you write
- [[API Security Hardening Checklist]] — validating input on servers
- [[Profiling CPU and Memory]] — benchmark regex against span parsing
