---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, serialisation, json, yaml, toml, csv, protobuf, sqlite]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "Which data format to use for settings, saves, APIs and exports, the traps in each (JSON numbers, YAML's Norway problem, CSV injection, XML XXE), how to version a schema, and the matching System.Text.Json, Zod and Luau HttpService code."
use-when: ["choosing a format for settings, save files, an API or an export", "a config file parses into the wrong value", "adding a version field and migrations to saved data", "serialising data in C#, TypeScript and Luau the same way", "importing or exporting CSV for Excel users"]
stack: [csharp, dotnet, system-text-json, typescript, zod, luau, roblox, sqlite, protobuf]
level: intermediate
---

# Data Formats and Serialisation Cheat Sheet

What to store data in, how each format bites, and the same round trip in C#, TypeScript and Luau. Database design is in [[Schema Design Indexes and Migrations]]; local storage and encryption in [[Local Data Storage and Encryption]]; Roblox player data in [[DataStores, Session Locking and ProfileStore]].

> [!summary] TL;DR
> - **Defaults:** JSON for APIs, save files and Roblox data; JSONC for hand-edited config; SQLite when data is relational, large or queried; Protobuf or MessagePack only when size/speed has been measured as a problem.
> - **JSON traps:** integers above 2^53 lose precision in JavaScript, `NaN`/`Infinity` are not valid JSON, dates are just strings (use ISO 8601 UTC), no comments, duplicate keys are undefined behaviour.
> - **YAML traps:** YAML 1.1 parsers turn `NO`, `yes`, `on`, `off` into booleans (the Norway problem), `1.10` into `1.1`, and `0755` into octal. Quote strings; prefer TOML or JSONC for config you control.
> - **CSV traps:** quoting, embedded newlines, `;` separators in European Excel, leading zeros, Excel turning IDs into dates, and formula injection (`=`, `+`, `-`, `@`).
> - **Every saved document gets a `schemaVersion` integer** and a chain of migrations (`v1 -> v2 -> v3`). Readers ignore unknown fields; writers never reuse a field name or Protobuf field number with a new meaning.
> - Validate at the boundary: `System.Text.Json` + required members, Zod `safeParse`, Luau `pcall(HttpService.JSONDecode)` + type checks.

## Use this note when

- You are picking a format for settings, save data, an API, a log or an export.
- A value comes back wrong after a round trip (a big ID, a date, a country code, a version number).
- You need to add versioning to data that already exists on users' machines or in DataStores.

Read instead: [[Schema Design Indexes and Migrations]] for SQL schema changes; [[Vault Formats and Import-Export]] for encrypted export formats; [[API Styles and Realtime]] for REST/GraphQL/gRPC choices; [[Configuration and Feature Flags]] for how config is layered.

## Format picker

| Format | Best for | Avoid for | Comments? | Schema / validation | C# | TypeScript | Luau |
|---|---|---|---|---|---|---|---|
| **JSON** (RFC 8259) | APIs, save files, interchange, DataStores | Hand-edited config (no comments), huge datasets | No | JSON Schema, Zod, STJ contracts | `System.Text.Json` | `JSON.parse` + Zod | `HttpService:JSONEncode/JSONDecode` |
| **JSONC** | Hand-edited config (`tsconfig`, VS Code, `.luaurc`-style) | Interchange with strict parsers | `//` and `/* */`, trailing commas | Same as JSON | STJ with `ReadCommentHandling = Skip`, `AllowTrailingCommas = true` | `jsonc-parser` | Strip comments yourself (no built-in) |
| **JSON5** | Human config with unquoted keys, hex, multi-line strings | Anything another tool must read | Yes | Same as JSON | No first-party parser (**unverified** third-party options) | `json5` package | None |
| **YAML** | CI files, Kubernetes, docs front matter | App config you control, anything typed | Yes `#` | JSON Schema via tooling | `YamlDotNet` | `yaml` (eemeli, YAML 1.2) | None |
| **TOML** | App and tool config (`Cargo.toml`, `stylua.toml`, `wally.toml`) | Deeply nested data | Yes `#` | Taplo schemas | `Tomlyn` | `smol-toml` | None (Lune has `serde`) |
| **INI** | Legacy Windows config, simple key/value | Anything nested or typed | `;` or `#` | None (no spec) | `Microsoft.Extensions.Configuration.Ini` | `ini` package | None |
| **XML** | XAML, `.csproj`, RSS, SVG, Office files, SOAP | New APIs | `<!-- -->` | XSD | `System.Xml.Linq` (`XDocument`) | `fast-xml-parser` | None |
| **CSV** (RFC 4180) | Spreadsheet import/export, simple tables | Nested data, anything with types | No | Your own row validation | `CsvHelper`, `Sep` | `papaparse`, `csv-parse` | Write by hand (careful quoting) |
| **Protobuf** (proto3) | gRPC, compact typed messages between your own services | Human-readable files, ad-hoc data | In `.proto` | `.proto` file is the schema | `Google.Protobuf` + `Grpc.Tools` | `@bufbuild/protobuf` | None built-in |
| **MessagePack** | Compact binary JSON-like payloads, caches, game netcode | Data people need to read or diff | No | Attributes / contracts | `MessagePack` (MessagePack-CSharp) | `@msgpack/msgpack` | Community modules (**unverified**) or `buffer` by hand |
| **CBOR** (RFC 8949) | WebAuthn/COSE, IoT, standards that require it | General app data (MessagePack is more common) | No | CDDL | `System.Formats.Cbor` | `cbor-x` | None |
| **SQLite file** | Desktop app data, document files, caches, anything queried | Many concurrent writers over a network share | SQL `--` | Tables + `PRAGMA user_version` | `Microsoft.Data.Sqlite`, EF Core | `better-sqlite3`, `node:sqlite` | None on Roblox; Lune has no SQLite (**unverified**) |
| **Roblox `buffer`** | Packing many numbers into a small remote or DataStore payload | Anything you need to read in the DataStore UI | n/a | Your own layout + version byte | n/a | n/a | `buffer.create`, `buffer.writeu16`, ... |

## JSON

| Gotcha | What happens | Fix |
|---|---|---|
| Big integers | JS numbers are doubles; integers above `9007199254740991` (2^53 - 1) round silently. A C# `long` ID or a Discord/Twitter snowflake breaks in the browser | Send IDs as **strings**. STJ: `[JsonNumberHandling(JsonNumberHandling.WriteAsString)]`; Zod: `z.string()` |
| `NaN`, `Infinity` | Not valid JSON. `JSON.stringify(NaN)` gives `null`; STJ throws unless `AllowNamedFloatingPointLiterals`; Roblox `JSONEncode` writes them anyway and other parsers then fail | Validate numbers before encoding (`double.IsFinite`, `Number.isFinite`, `x == x and x ~= math.huge`) |
| Dates | No date type | ISO 8601 UTC strings: `2026-11-28T14:05:00Z`. STJ writes `DateTimeOffset` as ISO 8601 by default |
| Duplicate keys | RFC says behaviour is unpredictable; most parsers keep the last | Reject in validation if security matters (STJ has `AllowDuplicateProperties = false` in .NET 10 - **unverified** name) |
| Comments / trailing commas | Parse error in strict parsers | Use JSONC deliberately and only for config |
| `undefined` (JS) | Property is dropped; inside arrays becomes `null` | Use `null` or omit on purpose |
| Encoding | JSON for interchange must be UTF-8 (RFC 8259); no BOM | Write UTF-8 without BOM |
| Key order | Not guaranteed meaningful | Never depend on order; sort keys if you hash or sign JSON (use a canonical form such as RFC 8785 JCS) |
| Empty Luau table | Roblox `JSONEncode({})` gives `[]`, not `{}` | Readers must accept both, or add a dummy field |
| Mixed Luau tables | Table with array and string keys: array wins, string keys are **dropped** by `JSONEncode` | Keep arrays and maps separate |
| Number keys in Luau | `{[1]="a",[3]="c"}` (sparse) encodes unpredictably; `nil` holes break arrays | Use string keys (`["1"]`) for sparse maps |
| Case of property names | C# `PascalCase` vs JSON `camelCase` | `JsonSerializerDefaults.Web` (camelCase, case-insensitive read) |
| Polymorphism | Base-type properties drop subclass fields | STJ `[JsonPolymorphic]` + `[JsonDerivedType(typeof(X), "x")]`; TS `z.discriminatedUnion` |

I-JSON (RFC 7493) is the safe subset: UTF-8, no duplicate keys, numbers within double precision. Aim for it.

## JSONC and JSON5

- **JSONC** = JSON + comments + trailing commas. Used by `tsconfig.json`, VS Code settings, `biome.json`/`biome.jsonc`, Deno. There is no formal RFC; the JSONC spec site and Microsoft's `jsonc-parser` are the references (**unverified** status of any formal spec).
- **JSON5** adds unquoted keys, single quotes, hex numbers, `Infinity`/`NaN`, leading/trailing decimal points, multi-line strings. Fine for your own tool config; few non-JS tools read it.
- Rule: config people edit = JSONC (or TOML). Data machines exchange = strict JSON.

## YAML

| Gotcha | Example | Becomes (YAML 1.1 parser) | Fix |
|---|---|---|---|
| **Norway problem** | `country: NO` | `false` | Quote: `"NO"`, or use a YAML 1.2 core-schema parser |
| Yes/no/on/off | `enabled: on`, `answer: y` | `true` (1.1); `y` and `n` are booleans in some 1.1 parsers | Use only `true`/`false` and quote other strings |
| GitHub Actions `on:` key | `on: push` | Key becomes boolean `true` in PyYAML (1.1) | Harmless in Actions itself; quote `"on"` if another tool reads the file |
| Version numbers | `version: 1.10` | float `1.1` | Quote: `"1.10"` |
| Octal | `mode: 0755` | `493` in 1.1; in 1.2 core schema it is the integer `755` and octal is `0o755` | Quote file modes |
| Sexagesimal | `time: 22:22` | `1342` (base 60) in 1.1 | Quote times |
| Leading zeros | `zip: 01234` | `1234` or octal | Quote |
| `null` spellings | `name: ~`, `name: null`, `name:` | `null` | Quote if you mean the text |
| Tabs | Tab indentation | Parse error | Spaces only |
| Anchors and aliases | `&a` / `*a` nested deep | "Billion laughs" memory blow-up | Limit alias expansion; never parse untrusted YAML with a full loader |
| Unsafe loaders | PyYAML `yaml.load`, old `js-yaml` `load` with custom types | Arbitrary object construction / code execution | `yaml.safe_load`, `js-yaml` v4 `load` (safe by default), YamlDotNet without type tags |
| Multi-document | `---` separators | Only the first doc read by simple APIs | Use the multi-document API on purpose |
| Indentation-sensitive lists | Mixed `- ` depth | Silent structure change | Run a YAML linter (`yamllint`) in CI |

YAML 1.2 (2009, revised 1.2.2 in 2021) fixed most of these in its core schema, but many tools still use 1.1 rules. Never assume.

## TOML

- Spec 1.0.0 (2021); a 1.1.0 release followed in 2025 (**unverified** - adds trailing commas in inline tables and newlines inside them; check your parser's support).
- Has real types: strings, integers (64-bit), floats, booleans, offset date-times, local dates/times, arrays, tables. Dates are first-class: `released = 2026-11-28T14:05:00Z`.
- Gotchas: you cannot define the same table twice; `[a.b]` after `[a]` is fine but redefining `[a]` is an error; arrays of tables use `[[items]]`; integers over 64 bits fail; inline tables `{ a = 1 }` must stay on one line in 1.0.
- Good for config with sections. Poor for deep nesting.

## INI

- No standard. Sections `[name]`, `key=value`, comments with `;` (and often `#`). Types, escaping, duplicate keys and case sensitivity all vary by parser.
- Windows `GetPrivateProfileString` is legacy and slow; don't use it in new code.
- Use only to read a format someone else chose (game configs, mod loaders).

## XML

| Gotcha | Fix |
|---|---|
| **XXE** (external entities read local files or call URLs) | .NET Core: `XmlReader` defaults to `DtdProcessing.Prohibit`; keep it. Never set `XmlResolver` to a `XmlUrlResolver` on untrusted input |
| Billion laughs (entity expansion) | Prohibit DTDs, or set `MaxCharactersFromEntities` |
| Namespaces | `XName` includes the namespace: `ns + "Item"`; `Element("Item")` returns `null` when a default namespace is set |
| Whitespace | Significant in mixed content; `LoadOptions.PreserveWhitespace` if you round-trip |
| Encoding declaration vs actual bytes | Read with `XmlReader` from a stream so the declaration is honoured |
| Editing `.csproj` / XAML | Use `XDocument` with `LoadOptions.PreserveWhitespace` so diffs stay small |

## CSV

| Pitfall | Fix |
|---|---|
| Commas, quotes or newlines inside a value | Quote the field; double inner quotes (`"He said ""hi"""`). Always use a CSV library, never `string.Split(',')` |
| European Excel uses `;` as the separator and `,` as the decimal mark | Offer a separator choice, or write `sep=;` as the first line for Excel only (breaks other readers) |
| Excel opens UTF-8 CSV as ANSI | Write a UTF-8 **BOM** for files meant for Excel (the one case where a BOM helps) |
| Leading zeros dropped (`007`), long IDs shown as `1.23E+15`, `MARCH1` or `1-2` turned into dates | Tell users to import via Data > From Text, or export `.xlsx` for spreadsheet users |
| **CSV / formula injection**: a value starting with `=`, `+`, `-`, `@`, tab or CR runs as a formula in Excel | Prefix such cells with `'` when exporting user-supplied text ([[Web Security - OWASP Top 10 2025, CSP and Headers]]) |
| Line endings | RFC 4180 says CRLF; accept both when reading |
| Culture-formatted numbers and dates | Write invariant (`1234.5`, ISO dates); format for display only in the UI |
| Header row missing or different | Map by header name, not position; fail loudly on unknown headers |

## Protobuf

- proto3: every field has a **number**; the number is what goes on the wire. Never reuse or renumber a field; mark removed ones `reserved 4; reserved "old_name";`.
- Default values (0, "", false) are not sent - you can't tell "unset" from "zero" unless you use `optional` (proto3 has supported `optional` again since 3.15) or wrapper types.
- Unknown fields are kept and re-serialised, which makes forward compatibility work.
- Adding fields is safe; changing a field's type is not (except some compatible integer changes).
- Tooling: `buf` CLI for lint and breaking-change checks (`buf breaking --against .git#branch=main`).
- Use for gRPC between your own services, or when payload size matters and both sides are yours. For public APIs JSON is friendlier.

## MessagePack and CBOR

- **MessagePack**: binary JSON-like (maps, arrays, strings, binary, ints, floats, extension types). Typically 20-50 % smaller than JSON and faster to parse (**unverified** - measure your data). MessagePack-CSharp is very fast with source-generated formatters; when reading untrusted data use `MessagePackSecurity.UntrustedData` to limit depth and hash-collision attacks.
- **CBOR**: IETF standard with a similar model; required by WebAuthn/passkeys (attestation objects, COSE keys - see [[Auth Protocols OAuth OIDC JWT and Passkeys]]). .NET has `System.Formats.Cbor` in the box (NuGet package).
- Both lose human readability: keep a debug "dump as JSON" tool.
- For Roblox networking, sending plain tables through remotes is usually fine; pack into a `buffer` only for high-frequency data (positions, inputs), see [[Remotes and Networking Patterns]].

## SQLite as a file format

- A single cross-platform file, stable format since 2004, backwards compatible, recommended by the US Library of Congress for dataset preservation. Good "application file format" for documents, caches, project files and local app data ([[Databases SQL Engines and NoSQL]]).
- Version the schema with `PRAGMA user_version = 3;` and identify your file type with `PRAGMA application_id = 0x4D594150;` so a random `.db` isn't mistaken for yours.
- In WAL mode the database is **three files** (`app.db`, `app.db-wal`, `app.db-shm`). Copy or back up with the backup API or `VACUUM INTO 'backup.db'`, never by copying `app.db` alone while it is open.
- Don't put SQLite on network drives or sync folders (OneDrive, Dropbox) with the app running: locking is unreliable and files get corrupted or duplicated.
- One writer at a time. Many readers are fine with WAL. Set `busy_timeout` so writers wait instead of failing.
- Integrity check: `PRAGMA integrity_check;` (slow) or `PRAGMA quick_check;` on startup after a crash.

## Versioning schemas

| Rule | Why |
|---|---|
| Put `schemaVersion` (integer) at the top level of every saved document, settings file and DataStore value | You can't migrate what you can't identify |
| Write migrations as a chain of pure functions `v1 -> v2 -> v3`, run in order on load | Each step is small and testable; old saves from any version still load |
| Save in the newest version only | Avoid writing old formats |
| Readers **ignore unknown fields** (tolerant reader) and keep them if they rewrite the file (`[JsonExtensionData]`, `z.object().passthrough()` / `z.looseObject`) | A newer app version's data survives a round trip through an older one |
| Additive changes only within a major version: new optional fields with defaults | Old readers keep working (backward compatible) |
| Never rename a field in place; add the new one, migrate, then stop reading the old one | Renames break every old reader at once |
| Never reuse a removed field name or Protobuf number for a new meaning | Old data would be misread silently |
| Keep a copy of the pre-migration data until the new version is confirmed good | Rollbacks and bug fixes need it |
| Test migrations with real old files checked into `tests/fixtures/v1/...` | Hand-written fixtures miss what real data looks like ([[Snapshot Testing with Verify]]) |
| Refuse to load a version newer than the app knows, with a clear message | Prevents an old app from destroying new data |

| Change | Backward compatible (new reader, old data)? | Forward compatible (old reader, new data)? |
|---|---|---|
| Add optional field with default | Yes | Yes if readers ignore unknowns |
| Add required field | Only with a migration | No |
| Remove field | Yes if reader tolerates it missing | Yes if old reader had a default |
| Rename field | No (needs migration) | No |
| Change type (`int` -> `string`) | No (needs migration) | No |
| Change meaning/units of a field | Silent corruption - never do it; add a new field | Silent corruption |

## Same round trip in C#, TypeScript and Luau

### C# with System.Text.Json (source generated)

Not run — check before use.
```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

public sealed record SaveFile
{
    public required int SchemaVersion { get; init; }
    public required string PlayerName { get; init; }
    [JsonNumberHandling(JsonNumberHandling.WriteAsString | JsonNumberHandling.AllowReadingFromString)]
    public required long PlayerId { get; init; }
    public DateTimeOffset SavedAt { get; init; }
    public IReadOnlyList<string> Items { get; init; } = [];

    [JsonExtensionData]
    public Dictionary<string, JsonElement>? Unknown { get; init; }
}

[JsonSourceGenerationOptions(
    JsonSerializerDefaults.Web,
    WriteIndented = true,
    ReadCommentHandling = JsonCommentHandling.Skip,
    AllowTrailingCommas = true,
    RespectRequiredConstructorParameters = true,
    RespectNullableAnnotations = true)]
[JsonSerializable(typeof(SaveFile))]
public sealed partial class SaveJsonContext : JsonSerializerContext;

public static class SaveSerializer
{
    public const int CurrentVersion = 3;

    public static SaveFile Load(string json)
    {
        using var doc = JsonDocument.Parse(json, new JsonDocumentOptions { CommentHandling = JsonCommentHandling.Skip, AllowTrailingCommas = true });
        var version = doc.RootElement.TryGetProperty("schemaVersion", out var v) ? v.GetInt32() : 1;
        if (version > CurrentVersion)
        {
            throw new NotSupportedException($"Save file version {version} is newer than this app supports ({CurrentVersion}).");
        }

        var migrated = SaveMigrations.Upgrade(doc.RootElement, version); // returns a JsonElement at CurrentVersion
        return migrated.Deserialize(SaveJsonContext.Default.SaveFile)
            ?? throw new JsonException("Save file was empty.");
    }

    public static string Save(SaveFile file) =>
        JsonSerializer.Serialize(file with { SchemaVersion = CurrentVersion }, SaveJsonContext.Default.SaveFile);
}
```

`RespectNullableAnnotations` and `RespectRequiredConstructorParameters` arrived in .NET 9. Source generation is required for Native AOT and trimming ([[Native Interop - P-Invoke, C++ and Native AOT]]).

### TypeScript with Zod 4

Not run — check before use.
```ts
import { z } from "zod";

const saveV3 = z.looseObject({
  schemaVersion: z.literal(3),
  playerName: z.string().min(1).max(32),
  playerId: z.string().regex(/^\d+$/), // big IDs stay strings
  savedAt: z.iso.datetime({ offset: true }),
  items: z.array(z.string()).default([]),
});
export type SaveFile = z.infer<typeof saveV3>;

type Migration = (data: Record<string, unknown>) => Record<string, unknown>;
const migrations: Record<number, Migration> = {
  1: (d) => ({ ...d, schemaVersion: 2, items: d.inventory ?? [], inventory: undefined }),
  2: (d) => ({ ...d, schemaVersion: 3, playerId: String(d.playerId) }),
};

export function loadSave(text: string): SaveFile {
  let data = JSON.parse(text) as Record<string, unknown>;
  let version = typeof data.schemaVersion === "number" ? data.schemaVersion : 1;
  if (version > 3) throw new Error(`Save version ${version} is newer than supported`);
  while (version < 3) {
    const step = migrations[version];
    if (!step) throw new Error(`No migration from v${version}`);
    data = step(data);
    version += 1;
  }
  return saveV3.parse(data);
}

export const saveToText = (save: SaveFile): string => JSON.stringify(save, null, 2);
```

Zod 4 moved string formats to the top level (`z.iso.datetime()`, `z.uuid()`) and added `z.looseObject` (keeps unknown keys) - in Zod 3 use `z.string().datetime()` and `.passthrough()`.

### Luau with HttpService (Roblox)

Not run — check before use.
```lua
--!strict
local HttpService = game:GetService("HttpService")

local CURRENT_VERSION = 3

export type SaveData = {
	schemaVersion: number,
	playerName: string,
	coins: number,
	items: { string },
}

local migrations: { [number]: (any) -> any } = {
	[1] = function(d)
		d.items = d.inventory or {}
		d.inventory = nil
		d.schemaVersion = 2
		return d
	end,
	[2] = function(d)
		d.coins = math.floor(tonumber(d.coins) or 0)
		d.schemaVersion = 3
		return d
	end,
}

local function isFiniteNumber(x: any): boolean
	return type(x) == "number" and x == x and x ~= math.huge and x ~= -math.huge
end

local SaveCodec = {}

function SaveCodec.decode(text: string): (boolean, SaveData | string)
	local ok, data = pcall(HttpService.JSONDecode, HttpService, text)
	if not ok or type(data) ~= "table" then
		return false, "invalid_json"
	end
	local version = if type(data.schemaVersion) == "number" then data.schemaVersion else 1
	if version > CURRENT_VERSION then
		return false, "newer_version"
	end
	while version < CURRENT_VERSION do
		data = migrations[version](data)
		version += 1
	end
	if type(data.playerName) ~= "string" or not isFiniteNumber(data.coins) or type(data.items) ~= "table" then
		return false, "invalid_shape"
	end
	return true, data :: SaveData
end

function SaveCodec.encode(save: SaveData): string
	assert(isFiniteNumber(save.coins), "coins must be finite")
	save.schemaVersion = CURRENT_VERSION
	return HttpService:JSONEncode(save)
end

return SaveCodec
```

DataStores encode tables to JSON for you; you only call `JSONEncode` yourself to measure size or to send data over `HttpService`. The DataStore value limit is 4,194,304 characters of encoded JSON.

### Python with Pydantic v2 (versioned save file)

Ran on 2026-12-01 (Python 3.12.15, Pydantic 2.14.4): the self-check at the bottom passed (v1 file migrated to v3, saved atomically, reloaded equal) and `mypy --strict` reported no issues. Ruff's `S101` flags the two demo `assert`s; keep them out of app code.

```python
"""Versioned save file with Pydantic v2: migrate old versions, validate, write atomically."""

from __future__ import annotations

import json
import os
import tempfile
from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

CURRENT_VERSION = 3


class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")  # readers ignore unknown fields from newer builds

    schema_version: int = Field(alias="schemaVersion")
    theme: str = "system"
    volume: float = Field(default=0.8, ge=0.0, le=1.0)
    hotkeys: dict[str, str] = {}
    updated_at: datetime = Field(alias="updatedAt")


def _v1_to_v2(d: dict[str, Any]) -> dict[str, Any]:
    # v1 stored volume as 0-100 int
    d["volume"] = d.pop("volumePercent", 80) / 100
    return d


def _v2_to_v3(d: dict[str, Any]) -> dict[str, Any]:
    # v3 renamed darkMode (bool) to theme (str)
    dark = d.pop("darkMode", None)
    d["theme"] = "dark" if dark else "light" if dark is False else "system"
    return d


MIGRATIONS: dict[int, Callable[[dict[str, Any]], dict[str, Any]]] = {1: _v1_to_v2, 2: _v2_to_v3}


def load(path: Path) -> Settings:
    raw: dict[str, Any] = json.loads(path.read_text(encoding="utf-8"))
    version = int(raw.get("schemaVersion", 1))
    if version > CURRENT_VERSION:
        raise ValueError(f"File is from a newer version ({version}); refusing to downgrade it")
    while version < CURRENT_VERSION:
        raw = MIGRATIONS[version](raw)
        version += 1
        raw["schemaVersion"] = version
    raw.setdefault("updatedAt", datetime.now(UTC).isoformat())
    return Settings.model_validate(raw)


def save(path: Path, settings: Settings) -> None:
    data = settings.model_dump(mode="json", by_alias=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=path.name, suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, path)  # atomic on the same volume


if __name__ == "__main__":
    d = Path(tempfile.mkdtemp())
    p = d / "settings.json"
    p.write_text(json.dumps({"schemaVersion": 1, "volumePercent": 35, "darkMode": True}), "utf-8")
    s = load(p)
    assert s.schema_version == 3 and s.theme == "dark" and abs(s.volume - 0.35) < 1e-9
    save(p, s)
    again = load(p)
    assert again == s, (again, s)
    print("ok", json.loads(p.read_text("utf-8")))
```

Output of the run: `{'schemaVersion': 3, 'theme': 'dark', 'volume': 0.35, 'hotkeys': {}, 'updatedAt': '2026-12-01T08:54:29.932413Z'}`. Note Pydantic serialises the UTC datetime with a `Z` suffix.

### GDScript (Godot 4) save with a version field

Not run — check before use. The Godot trap: `JSON.parse_string` returns **all numbers as floats**, so ids and counts must be cast back with `int()`; and `FileAccess` writes are not atomic, so write a temp file and rename.

```gdscript
const SAVE_PATH := "user://save.json"
const CURRENT_VERSION := 2

func save_game(data: Dictionary) -> void:
	data["schemaVersion"] = CURRENT_VERSION
	var tmp := SAVE_PATH + ".tmp"
	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if f == null:
		push_error("save failed: %s" % FileAccess.get_open_error())
		return
	f.store_string(JSON.stringify(data, "\t"))
	f.close()
	DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(SAVE_PATH))

func load_game() -> Dictionary:
	if not FileAccess.file_exists(SAVE_PATH):
		return {"schemaVersion": CURRENT_VERSION, "coins": 0, "level": 1}
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(SAVE_PATH))
	if typeof(parsed) != TYPE_DICTIONARY:
		push_warning("save corrupt; starting fresh")
		return {"schemaVersion": CURRENT_VERSION, "coins": 0, "level": 1}
	var d: Dictionary = parsed
	var version := int(d.get("schemaVersion", 1))
	if version < 2:
		d["level"] = int(d.get("stage", 1))  # v2 renamed stage -> level
		d.erase("stage")
	d["coins"] = int(d.get("coins", 0))     # floats from JSON -> int
	d["schemaVersion"] = CURRENT_VERSION
	return d
```

For binary-safe, type-preserving saves inside Godot, `var_to_bytes`/`bytes_to_var` (or `FileAccess.store_var`) keep ints as ints, but never load them from untrusted sources with objects allowed.

### SQLite schema version with `PRAGMA user_version`

Not run — check before use. Fits bots and desktop tools that keep data in SQLite ([[Template - discord.py Bot]]).

```python
MIGRATIONS = [
    "CREATE TABLE tags (guild_id INTEGER, name TEXT, content TEXT, PRIMARY KEY (guild_id, name))",
    "ALTER TABLE tags ADD COLUMN uses INTEGER NOT NULL DEFAULT 0",
    "CREATE INDEX tags_by_uses ON tags (guild_id, uses DESC)",
]

async def migrate(conn) -> None:  # aiosqlite.Connection
    async with conn.execute("PRAGMA user_version") as cur:
        (version,) = await cur.fetchone()
    for i, sql in enumerate(MIGRATIONS[version:], start=version + 1):
        await conn.execute("BEGIN")
        await conn.execute(sql)
        await conn.execute(f"PRAGMA user_version = {i}")  # PRAGMA cannot take ? parameters; i is our own int
        await conn.commit()
```

Never edit an applied migration; append a new one. Back up the file before migrating in production.

## API equivalents

| Task | System.Text.Json | Zod / JS | Luau (Roblox) |
|---|---|---|---|
| Parse | `JsonSerializer.Deserialize(json, Ctx.Default.T)` | `schema.parse(JSON.parse(text))` | `HttpService:JSONDecode(text)` inside `pcall` |
| Parse without throwing | `try/catch JsonException` | `schema.safeParse(value)` | `pcall(HttpService.JSONDecode, HttpService, text)` |
| Serialise | `JsonSerializer.Serialize(value, Ctx.Default.T)` | `JSON.stringify(value)` | `HttpService:JSONEncode(value)` |
| Pretty print | `WriteIndented = true` | `JSON.stringify(v, null, 2)` | Not built in |
| camelCase names | `JsonSerializerDefaults.Web` | Default in JS | Use camelCase keys in tables |
| Rename one field | `[JsonPropertyName("x")]` | Map in `transform` | Manual |
| Required field | `required` member | Fields required by default | Manual `type()` checks |
| Optional with default | Property initialiser | `.default(x)` / `.optional()` | `data.x or default` |
| Ignore unknown fields | Default behaviour | `z.object` strips; `z.looseObject` keeps | Default behaviour |
| Keep unknown fields | `[JsonExtensionData]` | `z.looseObject` | Table keeps them |
| Enums as strings | `[JsonConverter(typeof(JsonStringEnumConverter<T>))]` | `z.enum([...])` | String constants |
| Dates | `DateTimeOffset` -> ISO 8601 | `z.iso.datetime()` + `new Date()` / Temporal | `DateTime.fromIsoDate(s)`, `dt:ToIsoDate()` |
| Big integers | `JsonNumberHandling.WriteAsString` | Strings or `BigInt` (not JSON-native) | Doubles only; exact up to 2^53 |
| Streaming large arrays | `JsonSerializer.DeserializeAsyncEnumerable` | `stream-json` / NDJSON lines | n/a |
| Binary | `byte[]` -> base64 string | base64 string | `buffer` (JSONEncode writes buffers as base64 objects, up to 50 MiB) |

## Quick reference: limits that bite

| Limit | Value | Where it matters |
|---|---|---|
| Largest integer JSON numbers survive exactly in JavaScript | 2^53 − 1 = 9,007,199,254,740,991 (`Number.MAX_SAFE_INTEGER`) | 64-bit IDs (Discord snowflakes, database bigints): send them as **strings** |
| I-JSON (RFC 7493) interoperable range | IEEE 754 double; no duplicate keys; UTF-8 only | APIs consumed by many languages |
| Roblox DataStore value | 4,194,304 characters of JSON per key (checked 2026-11-28) | Player saves; keep well under with compact keys |
| Roblox MemoryStore item | 32 KB per value | Matchmaking queues, cross-server state |
| CSV cell in Excel | 32,767 characters; 1,048,576 rows per sheet | Exports for users |
| Excel formula-trigger characters | `=`, `+`, `-`, `@` (also tab and CR at the start) | CSV injection: prefix with `'` when exporting user text |
| UTF-8 BOM bytes | `EF BB BF` | Excel wants it for UTF-8 CSV; most parsers should skip it |
| SQLite default page size | 4,096 bytes; max database size far beyond app needs (terabytes) | Local app data and game saves |
| Protobuf field numbers | 1–536,870,911; 19,000–19,999 reserved | Never reuse a removed number |

## Worked example

**Situation:** an example indie game (TypeScript, runs in the browser and as a desktop build) stores saves as JSON in local storage and a file. Version 1 stored `gold` as a float and the player position as `[x, y]`. Version 2 needs integer coins, a named position object and a new `settings` block — without breaking anyone's save.

1. **Identify the version.** v1 files have no `schemaVersion`; treat missing as 1 (see [[#Versioning schemas]]).
2. **Write migrations as pure functions** and test them with real old saves checked into `tests/fixtures/v1/`.
3. **Validate after migrating**, not before — the schema describes the newest shape only.
4. **Refuse newer versions** with a friendly message instead of overwriting them.
5. **Save atomically** in the newest version only (temp file + rename on desktop; a single `setItem` in the browser).

Not run — check before use.
```ts
import { z } from "zod";

const SaveV2 = z.object({
  schemaVersion: z.literal(2),
  coins: z.int().min(0),
  position: z.object({ x: z.number(), y: z.number() }),
  settings: z.object({ musicVolume: z.number().min(0).max(1), language: z.string() }),
  unlocked: z.array(z.string()),
});
export type Save = z.infer<typeof SaveV2>;
const CURRENT = 2;

type Migration = (old: Record<string, unknown>) => Record<string, unknown>;
const MIGRATIONS: Record<number, Migration> = {
  // v1 -> v2: float gold -> integer coins, [x, y] -> {x, y}, add settings
  1: (v1) => {
    const [x = 0, y = 0] = Array.isArray(v1.pos) ? (v1.pos as number[]) : [];
    return {
      schemaVersion: 2,
      coins: Math.max(0, Math.floor(Number(v1.gold ?? 0))),
      position: { x, y },
      settings: { musicVolume: 0.8, language: "en-GB" },
      unlocked: Array.isArray(v1.unlocked) ? v1.unlocked : [],
    };
  },
};

export function loadSave(text: string): Save | { error: "corrupt" | "too-new" } {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { error: "corrupt" };
  }
  let version = typeof data.schemaVersion === "number" ? data.schemaVersion : 1;
  if (version > CURRENT) return { error: "too-new" };
  while (version < CURRENT) {
    const step = MIGRATIONS[version];
    if (!step) return { error: "corrupt" };
    data = step(data);
    version += 1;
  }
  const parsed = SaveV2.safeParse(data);
  return parsed.success ? parsed.data : { error: "corrupt" };
}
```
- Keep the pre-migration text as `save.v1.bak` until the player has saved once in v2.
- The same shape works in C# (migration dictionary + System.Text.Json) and Luau (the `MIGRATIONS` table in [[Cookbook - Luau and Roblox Recipes]]).
- If `loadSave` returns `corrupt`, offer the backup — never silently start a new game over an unreadable save.

## Second worked example: Discord bot settings moving from JSON files to SQLite

**Situation:** a bot stored per-server settings in `settings/<guild_id>.json`. At 3,000 servers, writes collide and a crash corrupted two files.

1. **Decide:** many small documents, concurrent writers, queries ("which servers enabled X?") → SQLite in WAL mode.
2. **Schema:** `guild_settings(guild_id INTEGER PRIMARY KEY, data TEXT NOT NULL, schema_version INTEGER NOT NULL, updated_at TEXT NOT NULL)` — the JSON document stays as one column so per-guild migration code still works; hot fields used in queries get real columns later.
3. **Guild ids:** Discord snowflakes exceed 2^53. In Python and SQLite `INTEGER` (64-bit) they are safe; in any JavaScript dashboard they must travel as **strings** in JSON.
4. **Import:** a one-off script reads each file inside `try`, validates it with the Pydantic model (old versions migrated), and inserts in batches of 500 per transaction; unreadable files are logged and copied to `quarantine/`.
5. **Writes:** `INSERT ... ON CONFLICT(guild_id) DO UPDATE` inside a transaction; no more partial files.
6. **Versioning:** `PRAGMA user_version` for the table schema; `schema_version` per row for the document shape.
7. **Done when:** a test imports a fixture folder with a v1 file, a v3 file, a corrupt file and a 2^60 guild id, and the dashboard API returns that id as a string.

## What great looks like
- [ ] The format was chosen from the picker with a reason (settings, saves, API, export, logs).
- [ ] Every persisted document carries a schema version and has a migration chain with tests from each old version.
- [ ] Reads validate at the boundary (Zod, Pydantic, System.Text.Json required members, Luau type checks) and handle corrupt input without crashing.
- [ ] Writes are atomic (temp + rename, or a database transaction).
- [ ] 64-bit ids are strings in JSON for any JavaScript consumer; money is integer minor units; dates are ISO 8601 UTC.
- [ ] CSV exports open correctly in Excel (UTF-8 BOM, quoting) and neutralise formula injection.
- [ ] Untrusted data is never deserialised into arbitrary types.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Saving without a version field | Future changes break old saves | `schemaVersion` from day one |
| Overwriting the file in place | Corruption on crash | Temp file + atomic rename |
| `JSON.parse` result cast to a type | No runtime validation | Schema validation |
| Discord/Twitter-style snowflake ids as JS numbers | Silent precision loss | Strings |
| Floats for money | Rounding errors | Integer minor units + currency |
| Local time strings without offset | Ambiguous after DST/time-zone changes | UTC ISO 8601 with `Z` |
| YAML for user-edited config | Norway problem, implicit types | TOML or JSONC |
| `pickle`/`BinaryFormatter`/`TypeNameHandling` on untrusted input | Remote code execution | Plain JSON with typed models |
| Trusting Godot JSON numbers as ints | Floats break comparisons and ids | Cast with `int()` after parsing |

## Pitfalls

| Mistake | Fix |
|---|---|
| Saving with `BinaryFormatter` (old .NET) | Removed/disabled in .NET 9 and unsafe on untrusted data. Use STJ or MessagePack |
| Using `Newtonsoft.Json` `TypeNameHandling.All` on untrusted input | Remote code execution risk; STJ polymorphism with an explicit allow-list instead |
| Serialising culture-formatted numbers by hand (`value.ToString()`) | Use the serializer, or `ToString(CultureInfo.InvariantCulture)` ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]) |
| Writing a settings file in place | Write to a temp file then atomic replace, so a crash never leaves half a file |
| No version field, then needing one | Treat "missing" as version 1 and add the field now |
| Trusting a Roblox client's table from a remote | Validate every field's type and range on the server; tables can contain anything ([[Client-Server Architecture and Remote Security]]) |
| YAML for app settings that users edit | They will type `NO` or `1.10`. Use JSONC or TOML |
| CSV export that opens as gibberish in Excel | UTF-8 with BOM and CRLF for Excel targets |
| Comparing JSON strings to check equality | Parse and compare values, or canonicalise first |
| 64-bit IDs as JSON numbers to a JavaScript client | Send as strings; JS loses precision above 2^53 |

## FAQ

**JSON or SQLite for app data?** JSON for small settings and documents you load whole; SQLite once you query, sort, search or have thousands of records, or need crash-safe partial updates.

**JSONC, TOML or YAML for a config file users edit?** TOML or JSONC. YAML's implicit typing (`NO` → false, `1.10` → 1.1) surprises people; keep YAML for CI and tools that require it.

**How do I store dates?** ISO 8601 / RFC 3339 strings in UTC (`2026-11-28T14:05:00Z`), or Unix seconds when space matters. Never locale-formatted strings. See [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]].

**How do I store money?** Integer minor units (pence/cents) plus a currency code. Never floats.

**When is a binary format worth it?** When size or speed measurably matters: game netcode, large caches, gRPC between your own services. For saves and APIs, JSON's debuggability usually wins.

**How do I keep JSON small in a Roblox DataStore?** Short keys, no default values stored, numbers not strings, and `buffer` packing for large arrays (with a version byte). Measure with `#HttpService:JSONEncode(data)`.

**Is it safe to deserialise data from users?** Only with a format and library that don't instantiate arbitrary types (System.Text.Json, Zod-validated JSON, MessagePack with a contract). Never `BinaryFormatter`, `TypeNameHandling.All` or `pickle` on untrusted input.

**How do I export CSV that Excel opens correctly?** UTF-8 with BOM, CRLF line endings, quote fields containing commas/quotes/newlines, and neutralise formula characters at the start of user-supplied cells.
**Does Python need anything special?** Pydantic v2 models with `extra="ignore"` for forward compatibility, a migration chain keyed by version, and `model_dump(mode="json")` for output; see the tested recipe above.

**Why do my Godot save numbers come back as `1.0`?** `JSON.parse_string` returns floats for all numbers; cast with `int()` or use `store_var` for internal saves.

## Unverified / changes fast

- TOML 1.1.0 status and parser support; JSONC formal spec status.
- .NET 10 `AllowDuplicateProperties` option name; Zod 4 API names (`z.looseObject`, `z.iso.datetime`).
- MessagePack size savings (data-dependent); Luau MessagePack libraries; `node:sqlite` stability level in the current Node LTS.
- Roblox `HttpService` facts below were checked on 2026-11-28; other library facts are from knowledge up to mid-2026.
- Excel cell/row limits, the SQLite default page size and the Protobuf reserved range in the quick-reference table are from knowledge (**unverified** in this pass).
- The GDScript and SQLite migration snippets were not run on 2026-12-01; Godot's `DirAccess.rename_absolute` behaviour when the target exists on Windows should be checked on your target.

## Real-world references

- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 8259, RFC 4180, ISO 8601 and friends in one place.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — sync and conflict handling on top of these formats.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — data-loss incidents caused by bad migrations and partial writes.
- JSON Schema — https://json-schema.org/
- SQLite "Appropriate Uses" — https://www.sqlite.org/whentouse.html
- MessagePack specification — https://github.com/msgpack/msgpack/blob/master/spec.md
- OWASP Deserialization Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Deserialization_Cheat_Sheet.html

## Sources

- https://create.roblox.com/docs/reference/engine/classes/HttpService - JSONEncode: keys must be strings or numbers, mixed tables keep the array part, empty table encodes as `[]`, `inf`/`nan` allowed but not valid JSON, cyclic tables error, buffers up to 50 MiB as base64; 500 HTTP requests/min (checked 2026-11-28).
- https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits - DataStore value limit 4,194,304 characters (checked 2026-11-28).
- https://www.rfc-editor.org/rfc/rfc8259 - JSON; https://www.rfc-editor.org/rfc/rfc7493 - I-JSON; https://www.rfc-editor.org/rfc/rfc8785 - JCS canonical JSON (knowledge).
- https://yaml.org/spec/1.2.2/ - YAML 1.2 core schema (knowledge).
- https://toml.io/en/ - TOML spec (knowledge).
- https://www.rfc-editor.org/rfc/rfc4180 - CSV; https://owasp.org/www-community/attacks/CSV_Injection - formula injection (knowledge).
- https://protobuf.dev/programming-guides/proto3/ - field numbers, reserved, optional (knowledge).
- https://www.sqlite.org/appfileformat.html and https://www.sqlite.org/wal.html - SQLite as an application file format, WAL files (knowledge).
- https://learn.microsoft.com/dotnet/standard/serialization/system-text-json/overview - STJ options and source generation (knowledge).
- https://zod.dev/v4 - Zod 4 changes (knowledge).
- Python recipe run on 2026-12-01 with Pydantic 2.14.4 (see the section header).
- Godot docs: `JSON.parse_string` number handling, `FileAccess`, `DirAccess` (knowledge, not fetched 2026-12).
- SQLite docs: `PRAGMA user_version` (knowledge).

## Related

- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] - dates, numbers and encodings inside these formats
- [[Numbers Every Developer Should Know]] - size limits for payloads and DataStores
- [[Software Development Glossary]]
- [[Schema Design Indexes and Migrations]] · [[Local Data Storage and Encryption]] · [[Vault Formats and Import-Export]]
- [[DataStores, Session Locking and ProfileStore]] · [[Remotes and Networking Patterns]]
- [[Forms and Validation with React Hook Form and Zod]] · [[Structured Outputs and Tool Use]] · [[Save Systems and Settings Menus]]
- [[Cookbook - CSharp Everyday Tasks]] · [[Cookbook - TypeScript and Node Everyday Tasks]]
