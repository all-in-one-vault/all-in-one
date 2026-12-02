---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, correctness, time, unicode, floating-point, files, windows]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "The things programmers wrongly believe about time zones, DST, leap seconds, Unicode, culture-sensitive parsing, floating point, money, integer overflow, Windows paths, file locking, line endings and BOMs, each with the correct code in C#, TypeScript and Luau."
use-when: ["storing or displaying dates, times or durations", "measuring string length, truncating, comparing or normalising text", "parsing numbers or dates from users or files", "handling money, counters or large integers", "reading and writing files on Windows reliably"]
stack: [csharp, dotnet, typescript, node, luau, roblox, windows]
level: intermediate
---

# Falsehoods and Pitfalls - Time, Text, Numbers and Files

The bugs that pass every test on a developer's machine and break for a user in Turkey, Germany, Australia or at 01:30 on the last Sunday of October. Each section lists the false belief, what is true, and the code to use in all three languages.

> [!summary] TL;DR
> - **Time:** store instants in UTC (`DateTimeOffset.UtcNow`, `Date.now()`, `os.time()`/`DateTime.now()`), store the **IANA zone ID** for future local events, measure durations with a monotonic clock (`Stopwatch`, `performance.now()`, `os.clock()`), never with wall-clock time.
> - **Text:** `Length`/`.length`/`#` count UTF-16 units or bytes, not characters. Use grapheme APIs (`StringInfo`, `Intl.Segmenter`, `utf8.graphemes`) for user-visible length, normalise to NFC before comparing, compare identifiers with **ordinal** comparison.
> - **Culture:** parse and format machine data with `CultureInfo.InvariantCulture`; use the user's culture only for display. `double.Parse("1,5")` is 15 in en-GB and 1.5 in de-DE.
> - **Numbers:** money is `decimal` in C# and **integer minor units** (pence) in TS and Luau. Floats are never compared with `==`. Turn on `checked` arithmetic for counters; JS and Luau integers are exact only up to 2^53.
> - **Files:** write to a temp file and atomically replace; retry on sharing violations; never build paths with string concatenation; avoid reserved names (`CON`, `NUL`, `COM1`...); write UTF-8 **without** BOM except CSV for Excel.

## Use this note when

- You add anything with dates, schedules, durations, daily rewards or streaks.
- You show, limit, sort, search or compare user text (names, chat, filenames).
- You parse numbers or dates from files, settings, users or APIs.
- You store money, prices, coins, XP or IDs.
- You read or write files on Windows.

Read instead: [[Data Formats and Serialisation Cheat Sheet]] for format-level traps; [[Regex and Text Processing Cheat Sheet]] for regex; [[Windows Paths Registry and Protocol Handlers Reference]] for where files should live; [[Localisation for Desktop Apps]] and [[Localisation Layout - RTL and Text Expansion]] for translation.

## Time

### Falsehoods

| False belief | Truth |
|---|---|
| A day has 24 hours | Local days have 23 or 25 hours on DST change days. UK/EU: clocks go forward at 01:00 UTC on the last Sunday of March and back at 01:00 UTC on the last Sunday of October; US/Canada: at 02:00 local time on the second Sunday of March and the first Sunday of November; many countries have no DST at all |
| Every local time exists exactly once | In spring 01:00-01:59 UK time (02:00-02:59 US Eastern) doesn't exist; in autumn that hour happens twice |
| Time zones are whole hours from UTC | India +05:30, Nepal +05:45, Chatham Islands +12:45 |
| A zone's offset never changes | Governments change rules with weeks of notice; offsets come from the tz database, which updates several times a year |
| "GMT" and "UK time" are the same | UK time is GMT in winter and BST (UTC+1) in summer. Use zone ID `Europe/London` |
| Windows zone IDs and IANA IDs are the same | Windows: `GMT Standard Time`; IANA: `Europe/London`. .NET 6+ accepts both on Windows when ICU is available and can convert (`TimeZoneInfo.TryConvertIanaIdToWindowsId`) |
| A minute has 60 seconds | UTC has had 27 leap seconds since 1972 (last one 2016-12-31). Unix time and .NET/JS clocks ignore them (they "smear" or repeat a second). In 2022 the CGPM voted to stop adding leap seconds by 2035 |
| The system clock only moves forward | Users change it, NTP corrects it, VMs resume. Wall-clock differences can be negative |
| `DateTime.Now` is fine for timestamps | It is local and ambiguous during DST overlaps. Use `DateTimeOffset.UtcNow` or `TimeProvider` |
| JS months start at 1 | `new Date(2026, 0, 1)` is 1 January. `Date` also parses strings inconsistently: `"2026-11-28"` is UTC, `"2026-11-28T10:00"` is local |
| "Daily reward resets at midnight" is simple | Whose midnight? Pick one: UTC midnight (simple, fair across servers) or the player's local midnight (needs their offset and is exploitable by changing it) |
| Week 1 starts on 1 January | ISO 8601 week 1 contains the first Thursday; some years have 53 weeks. Use `ISOWeek` in .NET |
| A year has 365 days | Leap years: divisible by 4, except centuries, except every 400 years (2000 was a leap year, 2100 is not) |
| `os.time()` and `tick()` on Roblox are the same everywhere | `os.time()` is UTC Unix seconds; `tick()` was local-time-based and is deprecated-in-spirit. Use `os.time()`, `DateTime.now()` or `workspace:GetServerTimeNow()` for synced time |
| Client time can be trusted | Never for rewards, cooldowns or anti-cheat. Server time only |

### Correct code

Not run — check before use.
```csharp
// Instants: always UTC, injectable for tests (.NET 8+ TimeProvider)
public sealed class RewardService(TimeProvider time)
{
    public bool CanClaim(DateTimeOffset lastClaimUtc) =>
        time.GetUtcNow() - lastClaimUtc >= TimeSpan.FromHours(20);
}

// Future local event: store local date/time + IANA zone, convert when needed
var zone = TimeZoneInfo.FindSystemTimeZoneById("Europe/London");     // IANA ID works on .NET 6+
var local = new DateTime(2026, 10, 25, 1, 30, 0, DateTimeKind.Unspecified);
bool ambiguous = zone.IsAmbiguousTime(local);                         // true: happens twice
bool invalid = zone.IsInvalidTime(new DateTime(2026, 3, 29, 1, 30, 0)); // true: skipped
DateTimeOffset utc = TimeZoneInfo.ConvertTimeToUtc(local, zone);      // picks standard time when ambiguous

// Durations: monotonic clock
long start = Stopwatch.GetTimestamp();
DoWork();
TimeSpan elapsed = Stopwatch.GetElapsedTime(start);

// Date-only and time-only values
DateOnly birthday = new(1990, 5, 17);
string iso = DateTimeOffset.UtcNow.ToString("O", CultureInfo.InvariantCulture); // 2026-11-28T14:05:00.0000000+00:00
int week = ISOWeek.GetWeekOfYear(DateTime.UtcNow);
```

Not run — check before use.
```ts
// Instants
const nowMs = Date.now();                       // UTC milliseconds since 1970
const iso = new Date(nowMs).toISOString();      // "2026-11-28T14:05:00.000Z"

// Durations: monotonic
const t0 = performance.now();
await doWork();
const elapsedMs = performance.now() - t0;

// Display in the user's zone - never do offset maths by hand
const text = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London",
}).format(new Date(nowMs));

// Temporal (where available; polyfill: @js-temporal/polyfill or temporal-polyfill)
// const meeting = Temporal.ZonedDateTime.from("2026-10-25T01:30[Europe/London]"); // resolves the ambiguity explicitly
// const date = Temporal.PlainDate.from("2026-11-28");

// Parse only full ISO strings with an offset; reject "2026-11-28T10:00" (no zone)
const parsed = new Date("2026-11-28T10:00:00Z");
if (Number.isNaN(parsed.getTime())) throw new Error("bad date");
```

Not run — check before use.
```lua
--!strict
-- Server-side UTC seconds for cooldowns and daily rewards
local nowUtc = os.time()                                  -- integer seconds since Unix epoch, UTC
local DAY = 24 * 60 * 60
local dayIndex = nowUtc // DAY                            -- same "day" on every server (UTC midnight reset)

-- ISO timestamps
local stamp = DateTime.now():ToIsoDate()                  -- "2026-11-28T14:05:00.000Z"
local parsed = DateTime.fromIsoDate("2026-11-28T14:05:00Z") -- nil if invalid
local utcParts = DateTime.now():ToUniversalTime()         -- { Year, Month, Day, Hour, ... }

-- Synced time shared by server and clients (for countdown UIs)
local serverNow = workspace:GetServerTimeNow()

-- Durations: monotonic, high resolution
local t0 = os.clock()
doWork()
local elapsedSeconds = os.clock() - t0
```

`os.date("*t")` on a server gives the server's local time, which you don't control; use `os.date("!*t")` (UTC) or `DateTime:ToUniversalTime()`.

## Text

### Falsehoods

| False belief | Truth |
|---|---|
| String length = number of characters | C# `string.Length` and JS `.length` count **UTF-16 code units**; Luau `#s` counts **bytes**. "👍🏽" is 4 UTF-16 units, 8 UTF-8 bytes, 2 code points, 1 grapheme |
| One code point = one visible character | Graphemes combine code points: `e` + U+0301 (combining acute) shows as "é"; flags are two regional indicators; family emoji join with ZWJ |
| Two strings that look the same are equal | "é" can be U+00E9 (NFC) or `e` + U+0301 (NFD). macOS file names often come back NFD. Normalise to NFC before comparing or hashing |
| `ToUpper`/`ToLower` are safe for comparisons | Turkish: `"i".ToUpper()` is "İ" under tr-TR, so `"file".ToUpper() == "FILE"` is false. Use ordinal-ignore-case for identifiers |
| Sorting strings is the same everywhere | Swedish sorts "ö" after "z"; German puts it near "o". Use culture-aware compare for **display** order, ordinal for keys |
| You can cut a string at any index | Cutting UTF-16 between a surrogate pair or a grapheme leaves broken characters (`\uFFFD`) |
| Upper and lower case round-trip | "ß".ToUpper() is "SS" (or "ẞ"); `"SS".ToLower()` is "ss" |
| Text files are UTF-8 | Old Windows tools write ANSI (Windows-1252) or UTF-16LE. Windows PowerShell 5.1 `>` writes UTF-16LE with BOM |
| Names have a first and last name, in that order, in Latin letters | Single names, family-name-first, very long names, apostrophes, hyphens and non-Latin scripts are all normal. One "Display name" field, 1-64 graphemes |
| Usernames that differ are distinct | Confusables: Latin "a" vs Cyrillic "а", "rn" vs "m". Normalise (NFKC + case fold) and check confusables for unique handles |
| Roblox chat or display text can be shown raw | User-written text shown to others must pass `TextService:FilterStringAsync` (policy requirement) |

### Correct code

Not run — check before use.
```csharp
using System.Globalization;
using System.Text;

string s = "👍🏽 café";
int utf16Units = s.Length;                                   // UTF-16 code units
int codePoints = s.EnumerateRunes().Count();                 // Unicode scalar values
int graphemes = new StringInfo(s).LengthInTextElements;       // user-perceived characters (.NET 5+ follows UAX 29)
int utf8Bytes = Encoding.UTF8.GetByteCount(s);

// Truncate by graphemes, never by Substring
static string Truncate(string text, int maxGraphemes)
{
    var e = StringInfo.GetTextElementEnumerator(text);
    var sb = new StringBuilder();
    for (int i = 0; i < maxGraphemes && e.MoveNext(); i++) sb.Append(e.GetTextElement());
    return sb.ToString();
}

// Compare identifiers (keys, file names, commands): ordinal
bool same = string.Equals(a.Normalize(NormalizationForm.FormC), b.Normalize(NormalizationForm.FormC), StringComparison.OrdinalIgnoreCase);
var lookup = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);

// Sort for display: culture-aware
names.Sort(StringComparer.Create(CultureInfo.CurrentCulture, CompareOptions.IgnoreCase));

// Upper-case a protocol token, not user text
string verb = "get".ToUpperInvariant();
```

Not run — check before use.
```ts
const s = "👍🏽 café";
const utf16Units = s.length;
const codePoints = [...s].length;
const graphemes = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(s)].length;
const utf8Bytes = new TextEncoder().encode(s).length;

export function truncate(text: string, max: number): string {
  const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return [...seg.segment(text)].slice(0, max).map((x) => x.segment).join("");
}

// Identifier compare: normalise, then compare without locale
const same = a.normalize("NFC").toLowerCase() === b.normalize("NFC").toLowerCase();
// (for full case folding of non-ASCII, compare with Intl.Collator sensitivity "accent" or use a fold library)

// Display sort
names.sort(new Intl.Collator("en-GB", { sensitivity: "base", numeric: true }).compare);
```

Not run — check before use.
```lua
--!strict
local TextService = game:GetService("TextService")

local s = "café"
local bytes = #s                                 -- 5 (é is 2 bytes in UTF-8)
local codePoints = utf8.len(s)                   -- 4, or nil + position if invalid UTF-8

-- Graphemes (Roblox adds utf8.graphemes)
local graphemes = 0
for _first, _last in utf8.graphemes(s) do
	graphemes += 1
end

-- Truncate safely by code points (never string.sub on byte counts for user text)
local function truncate(text: string, maxChars: number): string
	local cut = utf8.offset(text, maxChars + 1)
	return if cut then string.sub(text, 1, cut - 1) else text
end

-- Normalise before comparing (Roblox utf8 extensions)
local same = utf8.nfcnormalize(a):lower() == utf8.nfcnormalize(b):lower()

-- Filter user text shown to other players (server only, yields, can fail)
local function filterForBroadcast(text: string, fromUserId: number): string?
	local ok, result = pcall(function()
		return TextService:FilterStringAsync(text, fromUserId):GetNonChatStringForBroadcastAsync()
	end)
	return if ok then result else nil -- show nothing on failure
end
```

`string.lower` in Luau only changes ASCII letters. `utf8.graphemes`, `utf8.nfcnormalize` and `utf8.nfdnormalize` are Roblox additions to the standard `utf8` library (**unverified** that they exist outside Roblox, such as in Lune).

## Culture-sensitive parsing and formatting

| False belief | Truth |
|---|---|
| `double.Parse("1.5")` always gives 1.5 | Under de-DE, fr-FR and many others `.` is a thousands separator: you get 15. `ToString()` writes `1,5`, which then breaks your config file |
| String interpolation is culture-neutral | `$"{price}"` uses `CultureInfo.CurrentCulture` |
| Dates in `dd/MM/yyyy` are obvious | US users read `03/04/2026` as 4 March; UK users read it as 3 April. Use ISO 8601 in data, culture format in UI |
| JavaScript `parseFloat` is locale-aware | It isn't: `parseFloat("1,5")` is 1. Users typing "1,5" need `Intl.NumberFormat`-aware parsing |
| Server culture = user culture | Servers often run en-US or invariant; send ISO data and format on the client |

Not run — check before use.
```csharp
// Machine data: invariant both ways
double ratio = double.Parse("1.5", NumberStyles.Float, CultureInfo.InvariantCulture);
string text = ratio.ToString("R", CultureInfo.InvariantCulture);
string interpolated = string.Create(CultureInfo.InvariantCulture, $"ratio={ratio}");

// User input: current culture, with TryParse
if (!decimal.TryParse(userText, NumberStyles.Number, CultureInfo.CurrentCulture, out var amount))
{
    ShowError("Enter a number like " + 1234.5m.ToString("N2", CultureInfo.CurrentCulture));
}

// Display
string price = 4.99m.ToString("C", CultureInfo.GetCultureInfo("en-GB")); // £4.99
```

Analyzer rules CA1304, CA1305 and CA1310 warn when culture is implicit; raise them to warnings ([[Static Analysis and Nullable Reference Types]]).

Not run — check before use.
```ts
// Display
const price = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(4.99); // "£4.99"

// Parse user input in a locale: strip group separators, swap decimal separator
export function parseLocaleNumber(text: string, locale: string): number {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
  const group = parts.find((p) => p.type === "group")?.value ?? ",";
  const decimal = parts.find((p) => p.type === "decimal")?.value ?? ".";
  const normalised = text.trim().replaceAll(group, "").replace(decimal, ".");
  const n = Number(normalised);
  if (!Number.isFinite(n)) throw new Error("Not a number");
  return n;
}
```

Not run — check before use.
```lua
--!strict
-- tonumber and string.format are culture-independent in Luau (always "." decimal)
local n = tonumber("1.5")                    -- 1.5
local shown = string.format("%.2f", 1234.5)  -- "1234.50"

-- Thousands separators for display
local function withCommas(x: number): string
	local s = tostring(math.floor(x))
	local formatted = s:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	return (formatted:gsub("^,", ""))
end
-- For localised numbers in UI, use LocalizationService / Translator where possible
```

## Numbers, floating point and money

### Falsehoods

| False belief | Truth |
|---|---|
| `0.1 + 0.2 == 0.3` | False in every IEEE 754 double language (C# `double`, JS, Luau). Result is `0.30000000000000004` |
| Floats are fine for money | Rounding errors add up; £0.10 can't be represented exactly. Use `decimal` (C#) or integer pence |
| `Math.Round(2.5)` is 3 | C# defaults to banker's rounding (`MidpointRounding.ToEven`): 2. JS `Math.round(2.5)` is 3 but `Math.round(-2.5)` is -2. Luau has `math.round` (half away from zero: -2.5 gives -3) |
| `int` arithmetic errors on overflow | C# wraps silently by default: `int.MaxValue + 1 == int.MinValue`. Only `checked` throws |
| JS numbers are integers when they look like integers | They are doubles; above `Number.MAX_SAFE_INTEGER` (9,007,199,254,740,991) integers skip values. Use `BigInt` or strings |
| Luau has integers | All numbers are doubles (exact integers up to 2^53). `bit32` works on 32-bit unsigned values. Roblox `IntValue` stores int64, which a Luau number can't hold exactly above 2^53 |
| `%` means the same everywhere | C# and JS `%` is a remainder (`-1 % 3 == -1`); Luau `%` is floored modulo (`-1 % 3 == 2`) |
| Dividing by zero always throws | C# integer division throws; `double` gives `Infinity` or `NaN`. JS and Luau give `inf`/`nan`. `NaN ~= NaN` is true |
| `NaN` is rejected by validation | `NaN < 0` and `NaN > 100` are both false, so range checks pass. Check `x == x` / `double.IsFinite` / `Number.isFinite` |
| `-0` is the same as `0` | Equal by `==`, but `1/-0` is `-Infinity` and `-0` prints as "-0" in some formats |
| Percent and tax maths can round at the end | Round per line item where the law or invoice requires it; document the rule ([[VAT and Sales Tax for Software Sellers]]) |

### Correct code

Not run — check before use.
```csharp
// Money: decimal, explicit rounding
decimal net = 4.99m;
decimal vat = Math.Round(net * 0.20m, 2, MidpointRounding.AwayFromZero);   // 1.00
decimal gross = net + vat;

// Or store minor units as long
long pence = 499;

// Overflow: checked for counters and currency
int coins = int.MaxValue - 5;
try { coins = checked(coins + 10); }
catch (OverflowException) { /* cap or reject */ }
// Project-wide: <CheckForOverflowUnderflow>true</CheckForOverflowUnderflow> (costs a little speed)

// Float comparison with tolerance
static bool NearlyEqual(double a, double b, double eps = 1e-9) =>
    Math.Abs(a - b) <= eps * Math.Max(1.0, Math.Max(Math.Abs(a), Math.Abs(b)));

// Validate numbers from outside
static bool IsValidAmount(double x) => double.IsFinite(x) && x >= 0 && x <= 1_000_000;
```

Not run — check before use.
```ts
// Money: integer minor units
const pricePence = 499;
const vatPence = Math.round(pricePence * 0.2);           // 100 (careful: Math.round rounds .5 towards +Infinity)
const display = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format((pricePence + vatPence) / 100);

// Big IDs
const id = BigInt("123456789012345678901");
const asText = id.toString();                            // send as string in JSON

// Safe integer check
if (!Number.isSafeInteger(count)) throw new RangeError("count out of range");

// Tolerance compare
const nearlyEqual = (a: number, b: number, eps = 1e-9) =>
  Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));

// Validate external numbers (z.number() rejects NaN; also add .finite() in Zod 3)
```

Not run — check before use.
```lua
--!strict
local MAX_COINS = 2 ^ 53 - 1                      -- or a lower game cap like 1e15

local function isValidAmount(x: any): boolean
	return type(x) == "number"
		and x == x                                -- not NaN
		and x ~= math.huge and x ~= -math.huge
		and x >= 0 and x % 1 == 0                 -- whole number
		and x <= MAX_COINS
end

local function addCoins(current: number, amount: number): number
	assert(isValidAmount(amount), "invalid amount")
	return math.min(current + amount, MAX_COINS)  -- saturate instead of overflowing precision
end

-- Robux prices and in-game money: whole numbers only; do percentages with math.floor
local discounted = math.floor(price * 0.8 + 0.5)
```

## Files and paths (Windows first)

### Falsehoods

| False belief | Truth |
|---|---|
| Paths are at most 260 characters | Classic `MAX_PATH` is 260 (including the drive and terminator). Long paths work when the registry value `LongPathsEnabled` is 1 **and** the app manifest has `longPathAware`. .NET Core/.NET 5+ handles long paths itself in most APIs; Explorer, many tools and older apps still fail |
| Any name is a valid file name | Reserved device names `CON`, `PRN`, `AUX`, `NUL`, `COM1`-`COM9`, `LPT1`-`LPT9` are invalid **with any extension** (`nul.txt`). Characters `< > : " / \ ? *`, the pipe character and control codes 0-31 are banned. Trailing dots and spaces are silently stripped |
| File names are case-sensitive | Windows (NTFS) and macOS (APFS default) are case-insensitive but case-preserving; Linux and Roblox asset paths in Lune are case-sensitive. Windows supports per-folder case sensitivity (WSL) |
| `/` and `\` are interchangeable | Windows APIs accept both, but command lines, URLs, `.gitignore` and many tools don't. Build paths with `Path.Join`, `node:path` |
| If the file exists, I can open it | Another process may hold it open without `FileShare.Read`, antivirus or the search indexer may be scanning it, OneDrive may be downloading it ("cloud files" placeholders) |
| `File.WriteAllText` is atomic | A crash or power cut mid-write leaves a truncated file. Write a temp file in the same folder and replace |
| Deleting a file frees the name immediately | On Windows a file opened with `FILE_SHARE_DELETE` stays "delete pending" until the last handle closes |
| The user's Documents folder is `C:\Users\Name\Documents` | It can be redirected (OneDrive, a D: drive, a network share). Use `Environment.GetFolderPath` / known folder APIs |
| Lines end with `\n` | Windows tools write `\r\n`, old Mac files `\r`. Git may convert. Read accepting all three |
| UTF-8 files never have a BOM | Notepad (before Windows 10 1903) and many Windows tools write `EF BB BF`. A BOM at the start of JSON, a shebang script or CSV header breaks naive parsers |
| A temp file name is unique | `Path.GetTempFileName` creates the file; the temp folder can fill up (65,535 file limit for that API) |
| Roblox games can write files | They can't. Persistent data goes in DataStores; Studio plugins can't write arbitrary files either. Lune scripts outside Roblox can |

### Correct code

Not run — check before use.
```csharp
using System.Text;

static readonly UTF8Encoding Utf8NoBom = new(encoderShouldEmitUTF8Identifier: false);

// Atomic write: temp file in the same directory, then replace
static async Task WriteAtomicAsync(string path, string contents, CancellationToken ct = default)
{
    var dir = Path.GetDirectoryName(Path.GetFullPath(path))!;
    Directory.CreateDirectory(dir);
    var temp = Path.Join(dir, $".{Path.GetFileName(path)}.{Guid.NewGuid():N}.tmp");
    await using (var stream = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None, 4096, FileOptions.WriteThrough))
    await using (var writer = new StreamWriter(stream, Utf8NoBom))
    {
        await writer.WriteAsync(contents.AsMemory(), ct);
    }
    File.Move(temp, path, overwrite: true); // same volume: atomic rename (File.Replace also keeps a backup)
}

// Retry on sharing violations (antivirus, indexer, OneDrive)
static async Task<string> ReadWithRetryAsync(string path, CancellationToken ct = default)
{
    for (var attempt = 1; ; attempt++)
    {
        try
        {
            await using var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            using var reader = new StreamReader(fs, Encoding.UTF8, detectEncodingFromByteOrderMarks: true); // strips a BOM
            return await reader.ReadToEndAsync(ct);
        }
        catch (IOException) when (attempt < 5)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(50 * attempt * attempt), ct);
        }
    }
}

// Safe file names from user text
static string ToSafeFileName(string name)
{
    var invalid = Path.GetInvalidFileNameChars();
    var cleaned = new string(name.Select(c => invalid.Contains(c) ? '_' : c).ToArray()).Trim().TrimEnd('.');
    string[] reserved = ["CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9",
                         "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9"];
    var stem = Path.GetFileNameWithoutExtension(cleaned);
    if (reserved.Contains(stem, StringComparer.OrdinalIgnoreCase)) cleaned = "_" + cleaned;
    return cleaned.Length == 0 ? "untitled" : cleaned[..Math.Min(cleaned.Length, 200)];
}

// Paths and folders
var settingsPath = Path.Join(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MyApp", "settings.json");
bool samePath = string.Equals(Path.GetFullPath(a), Path.GetFullPath(b), StringComparison.OrdinalIgnoreCase); // Windows only

// Lines: ReadLines handles \n, \r\n and \r
foreach (var line in File.ReadLines(path)) { /* ... */ }
```

Not run — check before use.
```ts
import { open, rename, readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export async function writeAtomic(file: string, contents: string): Promise<void> {
  const dir = path.dirname(path.resolve(file));
  await mkdir(dir, { recursive: true });
  const temp = path.join(dir, `.${path.basename(file)}.${randomUUID()}.tmp`);
  const handle = await open(temp, "wx");
  try {
    await handle.writeFile(contents, { encoding: "utf8" }); // Node writes UTF-8 without BOM
    await handle.sync();
  } finally {
    await handle.close();
  }
  await rename(temp, file); // atomic on the same volume; on Windows can fail with EPERM if the target is open - retry
}

export async function readText(file: string): Promise<string> {
  const text = await readFile(file, "utf8");
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text; // strip BOM
}

export const splitLines = (text: string): string[] => text.split(/\r\n|\r|\n/);

// Paths: use path.join for the OS, path.posix for URLs, globs and archive entries
const settings = path.join(process.env.APPDATA ?? "", "MyApp", "settings.json");
```

Not run — check before use.
```lua
--!strict
-- Roblox has no file system: persist with DataStores, with retries and size checks.
-- Outside Roblox (Lune), use @lune/fs and write atomically:
local fs = require("@lune/fs")

local function writeAtomic(filePath: string, contents: string)
	local temp = filePath .. ".tmp"
	fs.writeFile(temp, contents)       -- Lune writes bytes as given (no BOM added)
	fs.move(temp, filePath, true)      -- overwrite = true (check the Lune version's signature)
end

local function readText(filePath: string): string
	local text = fs.readFile(filePath)
	if string.sub(text, 1, 3) == "\xEF\xBB\xBF" then
		text = string.sub(text, 4)     -- strip UTF-8 BOM
	end
	return (text:gsub("\r\n?", "\n")) -- normalise line endings
end
```

## Python equivalents (time, text, money, files)

Ran on 2026-12-01 (Python 3.12.15 on Windows 11, `tzdata` 2026.6): printed a 1-hour gap between the two 01:30s on 2026-10-25 in London, "next day 09:00 London" = `2026-03-29T08:00:00+00:00`, NFC equality `True`, the family emoji `len()` = 5, VAT `4.00`, `0.1+0.2==0.3` `False`; `mypy --strict` and `ruff` clean.

**Windows trap found in that run:** `ZoneInfo("Europe/London")` raised `ZoneInfoNotFoundError` because Windows has no system tz database for Python. Add the `tzdata` package as a dependency (`uv add tzdata`) for any Python app that may run on Windows.

```python
"""Time, text, numbers and files done safely in Python 3.12+ (stdlib only)."""

import os
import tempfile
import time
import unicodedata
from datetime import UTC, datetime, timedelta
from decimal import ROUND_HALF_EVEN, Decimal
from pathlib import Path
from zoneinfo import ZoneInfo

# --- Time: store UTC instants, keep the IANA zone for future local events ---
now_utc = datetime.now(UTC)  # aware datetime; never datetime.utcnow() (naive, deprecated)
london = ZoneInfo("Europe/London")

# 01:30 on 2026-10-25 happens twice in London (clocks go back at 02:00 BST -> 01:00 GMT).
first = datetime(2026, 10, 25, 1, 30, tzinfo=london, fold=0)
second = datetime(2026, 10, 25, 1, 30, tzinfo=london, fold=1)
gap = second.astimezone(UTC) - first.astimezone(UTC)

# "Same time tomorrow" across DST: add a calendar day in local time, not 24 hours.
local_event = datetime(2026, 3, 28, 9, 0, tzinfo=london)  # day before clocks go forward
next_day_local = (local_event + timedelta(days=1)).astimezone(UTC)  # 08:00 UTC (BST)

# Durations: monotonic clock, not wall time.
t0 = time.monotonic()
elapsed = time.monotonic() - t0

# --- Text: normalise before comparing; len() counts code points, not what users see ---
cafe_nfc = "café"
cafe_nfd = "café"
same = unicodedata.normalize("NFC", cafe_nfc) == unicodedata.normalize("NFC", cafe_nfd)
family = "\U0001f468‍\U0001f469‍\U0001f467"  # one emoji on screen, 5 code points
casefold_eq = "STRASSE".casefold() == "straße".casefold()  # True: use casefold for caseless match

# --- Numbers: Decimal for money (or integer pennies), never float ---
price = Decimal("19.99")
vat = (price * Decimal("0.20")).quantize(Decimal("0.01"), rounding=ROUND_HALF_EVEN)
float_trap = 0.1 + 0.2 == 0.3  # False


# --- Files: atomic replace, explicit UTF-8 ---
def write_atomic(path: Path, text: str) -> None:
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=f".{path.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


if __name__ == "__main__":
    target = Path(tempfile.mkdtemp()) / "notes.txt"
    write_atomic(target, "héllo\n")
    print("ambiguous 01:30 gap:", gap)
    print("next day 09:00 London in UTC:", next_day_local.isoformat())
    print("NFC equal:", same, "| family len():", len(family), "| casefold:", casefold_eq)
    print("VAT:", vat, "| 0.1+0.2==0.3:", float_trap, "| elapsed>=0:", elapsed >= 0)
    print("file:", target.read_text(encoding="utf-8").strip())
```

Notes:
- Python's stdlib has no grapheme segmentation; for user-visible length use the third-party `grapheme` or `regex` (`\X`) packages, or count on the client.
- `casefold()` is for caseless *matching*; Turkish dotted/dotless i still needs locale-aware handling for display.
- On a Windows console the `é` may print as `�` if the console is not UTF-8; the file itself is correct. Set `PYTHONUTF8=1` or `chcp 65001` for console output.

## Discord and chat-platform time and text traps

| Belief | Truth | Do |
|---|---|---|
| "Show the reminder time in the server's time zone" | Servers have no time zone; members are everywhere | `<t:UNIX:R>` / `<t:UNIX:f>` timestamps render in each viewer's zone (`discord.utils.format_dt` in discord.py, `time()` helper in discord.js) |
| "2,000 characters means 2,000 letters" | Limits count characters as Discord defines them; emoji and combining marks complicate it | Leave headroom; truncate on grapheme boundaries with an ellipsis |
| "User names are unique and stable" | Display names change; use ids | Store snowflake ids (as strings in JSON for JS) |
| "Markdown in user text is harmless" | `@everyone`, mass mentions, masked links | `AllowedMentions.none()`; escape markdown when echoing |

## Worked example

**Situation:** an example Discord bot lets each server schedule a daily message "at 09:00 local time". It stored the time as `09:00 UTC` for a UK server. Every year on the last Sunday of March the message starts arriving at 10:00 BST, and a server in New York gets it at 04:00. A second bug: the "message must be under 100 characters" check rejects some short messages full of emoji.

1. **Store the intent, not the instant.** Save `{ localTime: "09:00", zone: "Europe/London" }` (an IANA zone ID), never a UTC time, for a *recurring local* event ([[#Time]]).
2. **Compute the next run at schedule time**, in that zone, using Temporal (Node 26 has it on by default):
   Not run — check before use.
   ```ts
   // Next 09:00 in the server's zone, as an exact instant. DST gaps/overlaps are resolved explicitly.
   export function nextRun(localTime: string, zone: string, now = Temporal.Now.instant()): Temporal.Instant {
     const today = now.toZonedDateTimeISO(zone).toPlainDate();
     const time = Temporal.PlainTime.from(localTime);
     let candidate = today.toZonedDateTime({ timeZone: zone, plainTime: time }); // "compatible": gap → later, overlap → earlier
     if (Temporal.Instant.compare(candidate.toInstant(), now) <= 0) {
       candidate = today.add({ days: 1 }).toZonedDateTime({ timeZone: zone, plainTime: time });
     }
     return candidate.toInstant();
   }
   ```
   A 01:30 schedule in London on the last Sunday of October happens twice (overlap) and on the last Sunday of March doesn't exist (gap); the `"compatible"` disambiguation picks one run each day — write down that rule.
3. **Test the edges** with fixed instants: the two UK change days, a US zone (changes on different dates), and `Australia/Lord_Howe` (30-minute DST shift).
4. **Count characters the way users do.** `"👍🏽👍🏽".length` is 8 in JavaScript; users see 2. Use graphemes for the limit, and UTF-8 bytes if the store has a byte limit ([[#Text]]):
   Not run — check before use.
   ```ts
   const graphemes = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text)].length;
   const bytes = new TextEncoder().encode(text).length;
   if (graphemes > 100) return "Keep it under 100 characters";
   if (bytes > 2000) return "Message is too long";   // Discord's own limit is 2,000 characters; check bytes for your DB column
   ```
5. **Run the test suite under another culture and zone** in CI (`TZ=America/New_York`, `LANG=de_DE.UTF-8`) so the next bug of this kind fails in CI, not in a user's server.

## Second worked example: a mobile habit app's streaks across time zones and DST

**Situation:** an Expo app ([[Template - Expo Mobile App]]) with a FastAPI backend counts daily streaks. Users travel and clocks change.

1. **Decide the "day":** a check-in belongs to the user's **local calendar date** at the moment of check-in, in the user's current IANA zone (from `Intl.DateTimeFormat().resolvedOptions().timeZone` on the device).
2. **Store:** `checked_at_utc` (instant) **and** `local_date` (`YYYY-MM-DD`) **and** `tz` (IANA id) per check-in. Never recompute old local dates with today's zone.
3. **Streak rule:** consecutive `local_date`s, with one "grace" day per week. Flying London → Sydney can skip a calendar date; the grace day absorbs it.
4. **Reminders:** "9:00 every day" stored as local time + zone; the server computes the next UTC instant each day with `zoneinfo` (so 9:00 stays 9:00 across DST), and the Windows/Docker image includes `tzdata`.
5. **Tests (pytest):** DST forward (2026-03-29 London), DST back (2026-10-25 London), a user in `Australia/Lord_Howe` (30-minute DST shift), date-line crossing, and a check-in at 23:59:59 local.
6. **Display:** "Streak: 12 days" uses locale plural rules; dates formatted with the device locale, never hard-coded `MM/DD`.
7. **Done when:** all edge tests pass and a manual device test with the zone changed mid-streak keeps the streak.

## What great looks like
- [ ] Instants stored in UTC; future local events stored as local time + IANA zone; durations measured with a monotonic clock.
- [ ] DST forward/back and a non-hour-offset zone covered by tests wherever dates matter.
- [ ] Text compared after NFC normalisation and with ordinal/casefold rules for identifiers; user-visible lengths counted in graphemes.
- [ ] Machine data parsed and formatted with invariant culture; user culture only for display.
- [ ] Money in decimal or integer minor units with explicit rounding; no float equality.
- [ ] File writes atomic, UTF-8 explicit, paths built with path APIs, reserved names and long paths handled.
- [ ] Python apps that may run on Windows depend on `tzdata`.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `DateTime.Now` / `new Date()` local time stored in the database | Ambiguous after moves and DST | UTC instants (`DateTimeOffset.UtcNow`, `Date.now()`, `datetime.now(UTC)`) |
| `datetime.utcnow()` in Python | Naive datetime, deprecated | `datetime.now(UTC)` |
| Adding 24 hours for "tomorrow at the same time" | Off by an hour across DST | Add a calendar day in local time, then convert |
| Fixed UTC offsets (`+01:00`) instead of zone ids | Wrong half the year | IANA zone ids |
| `.length` / `len()` for character limits | Splits emoji and accents | Grapheme-aware counting or generous limits |
| `ToLower()` / `toLowerCase()` for identifier comparison | Turkish-i and culture bugs | Ordinal ignore-case / `casefold()` |
| `double.Parse(text)` without a culture | 1,5 vs 1.5 depending on the user's settings | `CultureInfo.InvariantCulture` for machine data |
| Floats for prices | Rounding errors in totals | Decimal or minor units |
| `File.WriteAllText` over the real file | Corruption on crash | Temp + atomic replace |
| Assuming `zoneinfo` works everywhere | `ZoneInfoNotFoundError` on Windows | Depend on `tzdata` |

## Pitfalls

| Mistake | Fix |
|---|---|
| Unit tests pass because the dev machine is en-GB, UTC+0 in winter | Run tests under `de-DE`, `tr-TR` and a non-UK zone in CI (`CultureInfo.DefaultThreadCurrentCulture`, `TZ=America/New_York`) |
| Storing `DateTime` without `Kind` in a database | Store `DateTimeOffset` or UTC with a naming convention (`CreatedAtUtc`) |
| Converting user times to UTC for a future event, then the zone's rules change | Store local time + zone ID for future events; convert at use time |
| Showing `TimeSpan` computed from two `DateTime.Now` values | Use `Stopwatch` or UTC; local differences across DST are off by an hour |
| Limiting a username to 20 by `Length` | Limit by graphemes, and also by UTF-8 bytes if storage has a byte limit (DataStore keys are 50 characters) |
| Using `ToLower()` for dictionary keys | `StringComparer.OrdinalIgnoreCase` |
| Saving settings with `double.ToString()` | Invariant culture or the serializer |
| `float` for player currency or prices | Integers (Luau whole numbers, C# `long`/`decimal`, TS integer pence) |
| Reading a file the moment a `FileSystemWatcher` fires | The writer still has it open; debounce 100-500 ms and retry |
| Writing settings next to the exe in Program Files | No write access without admin; use `%APPDATA%` or `%LOCALAPPDATA%` ([[Windows Paths Registry and Protocol Handlers Reference]]) |
| PowerShell 5.1 `Out-File`/`>` producing UTF-16 files that break your parser | `-Encoding utf8` (5.1 adds a BOM) or PowerShell 7 (UTF-8 without BOM by default) |

## Checklist

- [ ] Every timestamp is UTC and named or typed as such
- [ ] Durations use a monotonic clock
- [ ] Future local events store an IANA zone ID
- [ ] Text limits use graphemes; comparisons of identifiers are ordinal and NFC-normalised
- [ ] Machine data uses invariant culture; UI uses current culture
- [ ] Money is `decimal` or integer minor units; rounding rule written down
- [ ] Counters use `checked` or explicit caps; external numbers reject NaN and infinity
- [ ] Files are written atomically and read with retry; paths built with `Path.Join` / `path.join`
- [ ] Output files are UTF-8 without BOM (CSV for Excel excepted)
- [ ] Recurring local events (daily rewards, reminders, renewals) tested across both DST change days

## FAQ

**UTC everywhere — is that enough?** For past instants (logs, purchases, "created at"), yes. For future local events ("09:00 every day", "renew on the 1st"), store the local time and the IANA zone, then compute the instant when needed.

**Which clock for measuring how long something took?** A monotonic one: `Stopwatch` / `TimeProvider.GetTimestamp()` in .NET, `performance.now()` in JS, `os.clock()` in Luau. Wall clocks jump with NTP and DST.

**What day does a Roblox daily reward reset?** Whatever you decide — usually 00:00 UTC for everyone (simple and fair) using the server's `os.time()`. Never use the client's clock.

**How should I compare usernames or file names?** Normalise to NFC, then compare ordinally (case-insensitive ordinal for identifiers). Culture-aware comparison is for sorting what users see.

**Why does `double.Parse("1,5")` give different answers?** It uses the current culture; in de-DE the comma is the decimal separator. Parse machine data with `CultureInfo.InvariantCulture`.

**How do I store prices?** Integer minor units (pence/cents) plus a currency code, or `decimal` in C#. Round once, at a documented point (usually per line item).

**Why did `File.Move` fail on a user's PC but not mine?** Antivirus, OneDrive or the indexer had the file open, the target was on another drive, or the path hit a reserved name or the 260-character limit. Retry sharing violations and use the atomic-replace pattern ([[#Files and paths (Windows first)]]).

**Are leap seconds something I need to handle?** Almost never in app code: OS clocks smear or step them, and they're being phased out. Just don't assume every minute has exactly 60 seconds in astronomy or finance code.
**Why does `ZoneInfo("Europe/London")` fail on Windows?** Python's `zoneinfo` uses the system tz database, which Windows lacks; install the `tzdata` package (found in the 2026-12-01 run).

**How do I show times in a Discord bot?** Use Discord timestamps (`<t:1767225600:R>`), which render in each viewer's own zone; store the UTC instant.

## Unverified / changes fast

- Temporal API browser support: Firefox shipped it in 2025 and Chromium followed in early 2026 (**unverified** exact versions); use a polyfill if you need Safari.
- Roblox `utf8.graphemes` / `utf8.nfcnormalize` availability in Lune or plain Luau.
- Lune `fs.move` signature for overwrite.
- Leap-second abolition date (by or before 2035) and the exact replacement tolerance are still being worked out by the ITU and BIPM.
- UK DST rules are fixed by the Summer Time Act; no change was planned as of 2026-11 (**unverified**).
- The web lookup limit stopped live checks for most of this note; facts are from knowledge up to mid-2026.
- Temporal's default `"compatible"` disambiguation behaviour in the worked example is from the proposal docs as remembered; confirm against your runtime.
- Discord's exact character-counting rules for limits are not documented in detail; leave headroom.

## Real-world references

- [[Standards, RFCs and Specs Every App Developer Meets]] — ISO 8601, RFC 3339, IEEE 754 and Unicode references.
- [[Algorithms for App Developers - Search, Text and Diff]] — text normalisation and comparison in search.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — leap-second, DST and overflow incidents.
- "Falsehoods programmers believe about time" (Noah Sussman) and the community list of falsehood articles — https://github.com/kdeldycke/awesome-falsehood
- Temporal proposal documentation — https://tc39.es/proposal-temporal/docs/
- Unicode UAX 29 (grapheme clusters) — https://www.unicode.org/reports/tr29/
- IANA time zone database — https://www.iana.org/time-zones

## Sources

- https://learn.microsoft.com/windows/win32/fileio/naming-a-file - reserved names, invalid characters, trailing dots (knowledge, not fetched 2026-11).
- https://learn.microsoft.com/windows/win32/fileio/maximum-file-path-limitation - MAX_PATH and `LongPathsEnabled` (knowledge).
- https://learn.microsoft.com/dotnet/standard/base-types/best-practices-strings - ordinal vs culture comparison (knowledge).
- https://learn.microsoft.com/dotnet/standard/datetime/ - `DateTimeOffset`, `TimeZoneInfo`, `TimeProvider` (knowledge).
- https://www.iana.org/time-zones - tz database (knowledge).
- https://www.unicode.org/reports/tr29/ - grapheme clusters; https://www.unicode.org/reports/tr15/ - normalisation (knowledge).
- https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter - grapheme segmentation (knowledge).
- https://create.roblox.com/docs/reference/engine/libraries/utf8 and https://create.roblox.com/docs/reference/engine/datatypes/DateTime - Roblox utf8 and DateTime (knowledge).
- https://create.roblox.com/docs/reference/engine/classes/TextService - text filtering (knowledge).
- https://floating-point-gui.de/ - floating point basics (knowledge).
- https://www.bipm.org/en/cgpm-2022/resolution-4 - leap second decision (knowledge).
- Python recipe run on 2026-12-01 (see the "Python equivalents" header), including the `tzdata` finding.
- Python docs: `zoneinfo` (data sources, `tzdata` fallback), `datetime.fold`, `unicodedata`, `decimal` (knowledge plus the run).
- Discord docs: message formatting timestamps (knowledge, not fetched 2026-12).

## Related

- [[Data Formats and Serialisation Cheat Sheet]] - how these values travel in JSON, CSV and YAML
- [[Numbers Every Developer Should Know]] - limits and budgets
- [[Coding Conventions - CSharp, TypeScript and Luau]] - house style
- [[Software Development Glossary]]
- [[Regex and Text Processing Cheat Sheet]] · [[Localisation for Desktop Apps]] · [[Localisation of Roblox Games]]
- [[Windows Paths Registry and Protocol Handlers Reference]] · [[Local Data Storage and Encryption]]
- [[Property-Based Testing and Fuzzing]] - find these bugs with generated inputs
- [[Habit and Streak Design]] - daily reset rules in practice
