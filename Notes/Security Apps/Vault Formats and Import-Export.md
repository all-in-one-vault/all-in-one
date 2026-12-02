---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, security, file-formats]
source: claude-chat
cssclasses: [sec-security]
type: reference
summary: "Vault file design rules plus the import/export formats a password manager needs in 2026: KDBX 4 (KeePass/KeePassXC defaults), Bitwarden CSV/JSON/encrypted JSON, browser and other manager CSVs, FIDO CXF 1.0 (Proposed Standard) and CXP (Working Draft), with safe parser code and a field-mapping table."
use-when: ["designing your own encrypted vault file format", "importing from Bitwarden, KeePass, Chrome, 1Password or LastPass", "exporting to KDBX or Bitwarden JSON so users aren't locked in", "implementing FIDO CXF credential exchange", "writing safe CSV/XML/JSON importers"]
stack: [csharp, dotnet, kdbx, json, csv, xml]
level: intermediate
---

# Vault Formats and Import-Export

How to lay out your own vault file, and which formats to import and export so users can switch to your app (and away from it). Users trust apps they can leave. The own-format rules apply to every secrets app; the import/export formats below are the ones a password manager needs. Other app types have their own switching formats: authenticators use `otpauth://` URIs, Google Authenticator migration QR codes and app backups such as Aegis JSON ([[TOTP Authenticator Build Guide]]); encrypted notes apps import and export a Markdown folder; file encryptors interoperate through the age format ([[Other Security and Privacy App Ideas]]).

> [!summary] TL;DR
> - Your format: magic + major/minor + authenticated header (as AEAD AD) + one AEAD body + atomic writes + hard size caps. Preserve unknown optional fields; reject unknown critical ones.
> - Import, in priority order: **generic CSV with a column-mapping screen** (covers Chrome/Edge/Firefox/LastPass/Proton presets), **Bitwarden JSON**, **KDBX 4**, **CXF JSON**. Export: your encrypted format + KDBX + Bitwarden JSON (+ CSV with a warning and formula-injection escaping).
> - **CXF 1.0** is a FIDO **Proposed Standard** (Aug 2025; PS + errata dated 2026-03-09). **CXP** (the live, encrypted transfer protocol) is still a **Working Draft** (Oct 2024) as of 2026-11-27. Implement CXF as a file import now.
> - Every importer is a parser of hostile input: cap sizes, disable XML DTDs, set JSON `MaxDepth`, fuzz, preview before committing.
> - Plaintext exports are hazardous: re-authenticate, warn, escape `= + - @` cells, and remind the user to delete the file.

## Use this note when

- You're designing your vault file or deciding which import/export formats to support.
- You're writing importers and need field mappings and edge cases.

Read instead:
- Key derivation: [[Password Manager Architecture]].
- The complete byte-level spec for your own format, with code: [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
- TOTP fields and QR imports: [[TOTP Authenticator Build Guide]].

## Designing your own vault file

The short version of the PMV v1 layout (full spec in the walkthrough):

```
magic "PMVAULT\0" | major u16 | minor u16 | header_len u32
header TLVs: vault_id, revision, saved_at, cipher, normalisation, key slots (KDF params + wrapped vault key)
body_nonce(24) | body_len u32 | AEAD(vault_key, body_nonce, AD = everything before body_nonce, JSON body)
```

Design rules:
- **Version everything.** Reject unknown *major* versions with a clear message. Use a critical/optional bit on fields so old apps know what they can safely skip.
- **Authenticate the header.** Pass it as associated data or MAC it. A plain SHA-256 only detects corruption, not tampering. (KDBX 4 has both: a SHA-256 hash plus an HMAC that is checked once keys are known.)
- **Atomic saves:** write `vault.tmp`, flush to disk, verify it decrypts, then replace the old file. Keep the last N backups (encrypted) beside it.
- **Unit discipline:** state units in the spec. KeePass stores Argon2 memory in bytes; NSec takes KiB; libsodium's C API takes bytes.
- **Bound every length** before allocating (header ≤ 64 KiB, body ≤ 256 MiB, KDF memory ≤ 4 GiB).
- **Preserve unknown optional fields** on save. Silently dropping fields written by a newer version is a bug Palant found in KDBX implementations.
- For large attachments, use a streaming AEAD: libsodium `crypto_secretstream_xchacha20poly1305`, or age-style STREAM chunks with a last-chunk flag in the nonce, so chunks can't be reordered or truncated (code in [[Other Security and Privacy App Ideas]]).

### Format comparison

| | PMV v1 (yours) | KDBX 4 | Bitwarden JSON (unencrypted) | Bitwarden encrypted JSON | FIDO CXF 1.0 |
|---|---|---|---|---|---|
| Purpose | Native vault | Native vault (KeePass family) | Export/import | Export/import | Exchange between providers |
| Encrypted | yes, AEAD | yes (AES-256-CBC/ChaCha20 + HMAC blocks) | **no** | yes (password- or account-based) | Carried by CXP (encrypted); the format itself is plain data |
| KDF | Argon2id per slot | AES-KDF / Argon2d / Argon2id | n/a | account KDF → HKDF | n/a |
| Passkeys | v2 | via plugin fields (KeePassXC stores passkeys) | yes (fido2Credentials, details unverified) | yes | **yes** (`passkey` type with PKCS#8 key) |
| TOTP | `otpauth://` string | `otp` attribute (KeePassXC) | `login.totp` | same | `totp` type (Base32 secret, period, digits, algorithm) |
| Spec quality | yours - publish it | weak/implicit (Palant) | help-page level | help-page level | full spec (CDDL) |

## KDBX 4 (KeePass / KeePassXC) at a glance

| Part | Content |
|---|---|
| Signatures + version | Two 32-bit magic values, minor/major version |
| Outer header | CipherID (AES-256-CBC default; ChaCha20 and Twofish-CBC also possible), compression (none/gzip), 32-byte MainSeed, IV (16 bytes CBC / 12 bytes ChaCha20), KdfParameters (a variant dictionary: AES-KDF or Argon2d/Argon2id), optional PublicCustomData |
| Header integrity | SHA-256 (corruption check) + HMAC-SHA-256 (tamper check once keys are known) |
| Keys | Composite key = SHA-256(password) + key file/provider → KDF → enc key = SHA256(seed‖derived), HMAC key = SHA512(seed‖derived‖0x01) |
| Body | Compress → encrypt → HMAC block stream (~1 MB blocks, each with an index-keyed HMAC so blocks can't be reordered) |
| Inner header | Inner stream cipher (ChaCha20 expected) + key for "protected" fields, binary attachments |
| Payload | XML `KeePassFile` with Meta and Root/Group/Entry |

**KeePassXC defaults** (read from its develop-branch source, Nov 2026):
- Cipher: AES-256.
- Compression: GZip.
- New-database KDF: **Argon2d**, 64 MiB, parallelism = min(threads, 4), rounds benchmarked to about 1 s.
- KDF parameter keys in the variant dictionary: `M` (memory), `P` (parallelism), `I` (iterations).

When you *import* KDBX, accept Argon2d and Argon2id. When you *export* KDBX, use Argon2id with your own params. KeePassXC opens it, but older KeePass-family apps may prefer Argon2d (KeePassXC says Argon2d gives the widest compatibility).

Weaknesses Wladimir Palant documented:
- a weak spec
- implementations silently dropping unknown fields
- an unauthenticated header hash
- inconsistent version checks
- Twofish databases that other tools can't open

**Lesson:** if you support KDBX, use a maintained library (e.g. the `keepass` crate in Rust, or KeePassLib in .NET; check maintenance status). Test round-trips against real KeePassXC: create → export from your app → open in KeePassXC → edit → save → import back → compare.

### Safe XML parsing for KDBX payloads (C#)

Not run — check before use.
```csharp
using System.Xml;

var settings = new XmlReaderSettings
{
    DtdProcessing = DtdProcessing.Prohibit,   // blocks XXE and "billion laughs"
    XmlResolver = null,                        // never fetch external resources
    MaxCharactersInDocument = 200_000_000,     // ~200 MB of text cap
    IgnoreComments = true
};
using var reader = XmlReader.Create(decryptedXmlStream, settings);
// Walk with reader / XDocument.Load(reader). Treat every element as untrusted:
// cap entry count, string lengths, history depth; decode Base64 attachments with size limits.
```

## Bitwarden formats

**CSV (individual vault)** - UTF-8, with this exact case-sensitive header:

```
folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp
```
It covers only logins and secure notes; cards and identities need JSON.

**JSON (unencrypted):**

```json
{
  "folders": [{ "id": "…", "name": "Work" }],
  "items": [{
    "id": "…", "folderId": "…", "type": 1, "name": "Example",
    "notes": null, "favorite": false, "reprompt": 0, "fields": [],
    "login": { "uris": [{ "match": null, "uri": "https://example.com" }],
               "username": "me", "password": "…", "totp": null }
  }]
}
```
Item types: 1 login, 2 secure note, 3 card, 4 identity. The URI `match` value maps to Bitwarden's six detection modes (base domain = default, host, starts with, regex, exact, never; see [[Browser Extension Autofill and Pitfalls]]). Map `null` to your default and keep the original value so you can export it back.

**Encrypted JSON exports:**
- *Account restricted:* can only be re-imported into the same account, and breaks if the user rotates their account key.
- *Password protected:* a user-chosen password → account KDF → HKDF → encryption + MAC keys. It can be imported anywhere. Implementing this import means following their key derivation exactly; test against a real export.

## CSV import done properly

Every manager has its own columns (Chrome, Firefox, 1Password, LastPass, Proton Pass…). Build one importer with a **column-mapping screen** and a preview, instead of hard-coding layouts. Then ship presets for the common headers.

Not run — check before use.
```csharp
using Microsoft.VisualBasic.FileIO;   // TextFieldParser ships with .NET (Microsoft.VisualBasic assembly)

public sealed record ImportRow(string Title, string Url, string User, string Password, string Notes, string? Totp);

public static IEnumerable<ImportRow> ReadCsv(string path, IReadOnlyDictionary<string, string> map, int maxRows = 50_000)
{
    var fi = new FileInfo(path);
    if (fi.Length > 50 * 1024 * 1024) throw new InvalidDataException("CSV larger than 50 MB");
    using var parser = new TextFieldParser(path, System.Text.Encoding.UTF8, detectEncoding: true)  // handles BOM
    {
        TextFieldType = FieldType.Delimited,
        HasFieldsEnclosedInQuotes = true,        // quoted commas and newlines inside notes
        TrimWhiteSpace = false
    };
    parser.SetDelimiters(",");
    var header = parser.ReadFields() ?? throw new InvalidDataException("Empty file");
    var col = header.Select((h, i) => (h.Trim(), i)).ToDictionary(x => x.Item1, x => x.i, StringComparer.OrdinalIgnoreCase);
    string Get(string[] f, string logical) =>
        map.TryGetValue(logical, out var name) && col.TryGetValue(name, out var i) && i < f.Length ? f[i] : "";

    int n = 0;
    while (!parser.EndOfData)
    {
        if (++n > maxRows) throw new InvalidDataException("Too many rows");
        var f = parser.ReadFields();
        if (f is null) continue;
        var totp = Get(f, "totp");
        yield return new ImportRow(Get(f, "title"), Get(f, "url"), Get(f, "username"), Get(f, "password"),
                                   Get(f, "notes"), string.IsNullOrWhiteSpace(totp) ? null : totp);
    }
}
// Preset example (Bitwarden): title=name, url=login_uri, username=login_username, password=login_password,
// notes=notes, totp=login_totp. Chrome's export header (name,url,username,password,note) - verify current columns.
```

### Common CSV headers (presets to ship)

All from general knowledge except Bitwarden's; **verify each against a fresh export before shipping**, because vendors change columns.

| Source | Header row |
|---|---|
| Bitwarden (verified from its help page) | `folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp` |
| Chrome / Edge | `name,url,username,password,note` |
| Firefox | `"url","username","password","httpRealm","formActionOrigin","guid","timeCreated","timeLastUsed","timePasswordChanged"` |
| LastPass | `url,username,password,totp,extra,name,grouping,fav` |
| 1Password CSV | varies by version (Title, Url, Username, Password, OTPAuth, Notes…); 1Password's native export is `.1pux` (a ZIP with `export.data` JSON) |
| Proton Pass CSV | `name,url,email,username,password,note,totp,createTime,modifyTime,vault` (approximate) |
| KeePassXC CSV | `"Group","Title","Username","Password","URL","Notes","TOTP","Icon","Last Modified","Created"` |

Detect the preset by matching the header row (case-insensitive, trimmed), then still show the mapping screen so the user can fix it.

Importer edge cases:
- BOM, quoted newlines in notes, `;` delimiters from European Excel, CRLF vs LF.
- Duplicates: same URL + username → offer skip / merge (keep both passwords in history) / replace.
- TOTP column may hold a bare Base32 secret **or** a full `otpauth://` URI. Normalise to a URI ([[TOTP Authenticator Build Guide]]).
- URLs without a scheme (`example.com`) → assume `https://` but flag it; `android://` app URIs → keep them as-is.
- Empty passwords (notes-only rows), very long notes, emoji.
- **After import: offer to securely delete the CSV** (SSD caveat, see [[Other Security and Privacy App Ideas]]). At minimum, remind the user.

### CSV *export*: formula injection
If a user opens your plaintext export in Excel, cells starting with `=`, `+`, `-`, `@` (or tab/CR) can run formulas. When exporting, prefix such cells with `'`, or warn that the file is for import into other managers only. (Standard OWASP "CSV injection" advice; general knowledge.)

## Credential Exchange (FIDO CXF / CXP) - status resolved

| Spec | Status (re-checked 2026-11-27) | Notes |
|---|---|---|
| **CXF 1.0** (Credential Exchange Format) | **Proposed Standard**, 14 Aug 2025; the download page now lists the PS + **errata** dated 9 Mar 2026 | Data model, JSON-encodable, CDDL definitions. CXF says the preferred transfer protocol SHOULD be CXP but doesn't depend on it |
| **CXP 1.0** (Credential Exchange Protocol) | **Working Draft**, 3 Oct 2024 (still the latest listed on FIDO's download page) | The secure transfer between providers (Diffie-Hellman-based). The draft states it has no official standing |

The FIDO page itself is inconsistent: it labels CXF a Proposed Standard but a note says both specs are "in early review draft". Treat CXF field names as stable enough to map, and keep the mapping code isolated.

The previous note's "final ratification unverified" is now resolved:
- CXF has reached Proposed Standard, not a final full standard.
- CXP is still a working draft.
- Platform support comes through OS features: Bitwarden reports Android (Play Services) and iOS 26.

### CXF data model (summary)
- **Header:** `version` {major, minor} = 1.0, `exporterRpId`, `exporterDisplayName`, `timestamp` (Unix s), `accounts[]`.
- **Account:** `id` (≤ 64 bytes), `username`, `email`, optional `fullName`, `collections`, `items`, `extensions`.
- **Item:** `id`, optional `creationAt`/`modifiedAt`, `title`, optional `subtitle`, `favorite`, `scope` (URLs + Android app ids), `credentials[]`, `tags`, `extensions`.
- **Credential types:** address, api-key, basic-auth, credit-card, custom-fields, drivers-license, file, generated-password, identity-document, item-reference, note, passkey, passport, person-name, ssh-key, totp, wifi.
- `basic-auth` → optional username/password. `passkey` → credentialId, rpId, username, userDisplayName, userHandle, `key` (PKCS#8 DER, base64url). `totp` → Base32 `secret`, `period` (default 30), `digits` (default 6), `algorithm` (sha1/sha256/sha512).
- Binary fields use **base64url**. TOTP secrets stay Base32.

### CXF example (shape only)

Field names follow the summary above; values are fake. Check exact casing and nesting against the CXF 1.0 PS before relying on this.

```json
{
  "version": { "major": 1, "minor": 0 },
  "exporterRpId": "example-vault.app",
  "exporterDisplayName": "Example Vault",
  "timestamp": 1764200000,
  "accounts": [{
    "id": "QUNDT1VOVC0x",
    "username": "alice",
    "email": "alice@example.com",
    "collections": [],
    "items": [{
      "id": "SVRFTS0x",
      "title": "Example",
      "creationAt": 1764100000,
      "modifiedAt": 1764200000,
      "scope": { "urls": ["https://example.com"], "androidApps": [] },
      "credentials": [
        { "type": "basic-auth", "username": { "fieldType": "string", "value": "alice" },
                                "password": { "fieldType": "concealed-string", "value": "PLACEHOLDER-NOT-A-PASSWORD" } },
        { "type": "totp", "secret": "JBSWY3DPEHPK3PXP", "period": 30, "digits": 6, "algorithm": "sha1" },
        { "type": "passkey", "credentialId": "base64url...", "rpId": "example.com", "username": "alice",
          "userDisplayName": "Alice", "userHandle": "base64url...", "key": "base64url-PKCS8..." }
      ]
    }]
  }]
}
```

The `fieldType`/`value` wrapper on `basic-auth` fields is my reading of CXF's "editable field" model: **unverified**.

### Mapping table for your importer

| Your field | CXF | Bitwarden JSON | KDBX 4 (KeePassXC) |
|---|---|---|---|
| title | item.title | name | Entry/String Title |
| username / password | basic-auth.username / .password | login.username / .password | UserName / Password (protected) |
| urls[] | item.scope.urls | login.uris[].uri | URL (+ KP2A_URL_n extras, convention) |
| totp | totp credential | login.totp | `otp` string (KeePassXC) |
| notes | note credential | notes | Notes |
| folder | collections (roughly) | folderId | Group path |
| createdAt / modifiedAt | creationAt / modifiedAt | (revisionDate etc., unverified) | Times/CreationTime / LastModificationTime |

Practical advice for a Windows desktop app in 2026:
- Support Bitwarden JSON + KDBX + generic CSV now.
- Implement **CXF as a file import** (JSON) early. It is a clean, well-specified model even before the CXP protocol reaches Windows.
- Watch CXP for live passkey transfer.
- Passkeys that rely on a hidden signature counter can't be transferred via CXP.

## Testing importers and exporters

- **Golden files:** keep real (scrubbed, fake-data) exports from each source app in `tests/fixtures/import/` and assert the exact parsed result.
- **Round-trip:** your format → KDBX → KeePassXC → KDBX → your format gives identical items (except fields KDBX can't hold; list those).
- **Fuzz** every parser: CSV, Bitwarden JSON, KDBX XML, CXF JSON, `otpauth://`. Use SharpFuzz for .NET and `cargo fuzz` for Rust. Any crash, hang or memory spike is a bug.
- **Size bombs:** a 1 GB CSV, a 10-level nested JSON 1 MB deep, a gzip bomb inside KDBX (cap the decompressed size!).
- **Encoding:** UTF-16 CSV from old Excel, Windows-1252 characters, RTL text.

## Decision guide

| If the user comes from… | Import via | Notes |
|---|---|---|
| Chrome, Edge, Firefox, Safari | Browser CSV export | Remind them to delete the CSV and turn off the browser's own saving |
| Bitwarden | Bitwarden JSON (unencrypted or password-protected) | JSON keeps cards, identities, custom fields, TOTP |
| KeePass / KeePassXC | KDBX 4 with their password (and key file) | Accept Argon2d, Argon2id, AES-KDF; cap decompressed size |
| 1Password | `.1pux` (ZIP + JSON) or CSV | `.1pux` structure from general knowledge |
| LastPass | CSV | Watch for HTML entities in notes (general experience) |
| Another CXF-capable manager | CXF JSON file today; CXP later | Passkeys need CXF/CXP; CSV can't carry them |

| If you export for… | Use |
|---|---|
| Backup the user can open without you | KDBX 4 (Argon2id) |
| Moving to Bitwarden | Bitwarden JSON |
| Moving anywhere with passkeys | CXF |
| Spreadsheet review | CSV, with warning + formula escaping |

## Quick reference

| Format | Encrypted | Integrity | Carries passkeys | Spec |
|---|---|---|---|---|
| PMV v1 | XChaCha20-Poly1305 | AEAD over header + body | v2 | yours |
| KDBX 4 | AES-256-CBC / ChaCha20 / Twofish | HMAC-SHA-256 blocks + header HMAC | KeePassXC fields | KeePass KB + Palant's docs |
| Bitwarden JSON | no | none | `fido2Credentials` (details unverified) | help pages |
| Bitwarden encrypted JSON | yes | MAC | yes | help pages |
| CSV (any) | no | none | no | none |
| CXF 1.0 | no (CXP adds transport encryption) | n/a | yes | FIDO PS |

## Worked example

Goal: import an unencrypted **Bitwarden JSON** export into an unlocked PMV vault with caps, a preview, duplicate handling and an atomic save, then offer a **CSV export** that escapes formula cells. The PMV body shape is section 3.4 of [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].

**Step 1 - parse the export as hostile input.** Size cap before reading, `MaxDepth`, comment/trailing-comma rejection, and an item cap.

Not run — check before use.
```csharp
using System.Text.Json;

public sealed record PmvImportItem(string Title, string? Username, string? Password, List<(string url, string match)> Urls,
                                   string? Totp, string Notes, string? Folder, bool Favorite);

public static class BitwardenJsonImport
{
    public static List<PmvImportItem> Read(string path, int maxItems = 50_000)
    {
        var fi = new FileInfo(path);
        if (fi.Length > 100L * 1024 * 1024) throw new InvalidDataException("Export larger than 100 MB");
        var bytes = File.ReadAllBytes(path);                         // caller wipes after import (plaintext!)
        using var doc = JsonDocument.Parse(bytes, new JsonDocumentOptions
            { MaxDepth = 32, CommentHandling = JsonCommentHandling.Disallow, AllowTrailingCommas = false });
        var root = doc.RootElement;
        if (root.TryGetProperty("encrypted", out var enc) && enc.ValueKind == JsonValueKind.True)
            throw new NotSupportedException("This is an encrypted Bitwarden export. Choose the password-protected import instead.");

        var folders = new Dictionary<string, string>();
        if (root.TryGetProperty("folders", out var fs))
            foreach (var f in fs.EnumerateArray())
                if (f.TryGetProperty("id", out var id) && f.TryGetProperty("name", out var n)) folders[id.GetString()!] = n.GetString() ?? "";

        var list = new List<PmvImportItem>();
        foreach (var it in root.GetProperty("items").EnumerateArray())
        {
            if (list.Count >= maxItems) throw new InvalidDataException("Too many items");
            int type = it.TryGetProperty("type", out var t) && t.TryGetInt32(out var tv) ? tv : 0;
            if (type is not (1 or 2)) continue;                         // logins + notes now; cards/identities later
            string title = Str(it, "name") ?? "(untitled)";
            string notes = Str(it, "notes") ?? "";
            string? folder = Str(it, "folderId") is { } fid && folders.TryGetValue(fid, out var fn) ? fn : null;
            bool fav = it.TryGetProperty("favorite", out var fv) && fv.ValueKind == JsonValueKind.True;
            var urls = new List<(string, string)>(); string? user = null, pass = null, totp = null;
            if (type == 1 && it.TryGetProperty("login", out var login) && login.ValueKind == JsonValueKind.Object)
            {
                user = Str(login, "username"); pass = Str(login, "password"); totp = Str(login, "totp");
                if (login.TryGetProperty("uris", out var uris) && uris.ValueKind == JsonValueKind.Array)
                    foreach (var u in uris.EnumerateArray().Take(20))
                        if (Str(u, "uri") is { Length: > 0 and < 2048 } uri)
                            urls.Add((uri, MapMatch(u.TryGetProperty("match", out var m) ? m : default)));
            }
            list.Add(new PmvImportItem(Cap(title, 512), user, pass, urls, totp, Cap(notes, 100_000), folder, fav));
        }
        return list;
    }

    static string? Str(JsonElement e, string name) =>
        e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
    static string Cap(string s, int max) => s.Length <= max ? s : s[..max];

    /// Bitwarden match ints (0 domain, 1 host, 2 starts-with, 3 exact, 4 regex, 5 never; null = account default).
    /// PMV supports host/domain/exact/never; risky modes map to "host" and are flagged in the preview.
    static string MapMatch(JsonElement m) => m.ValueKind != JsonValueKind.Number ? "host" : m.GetInt32() switch
    {
        0 => "domain", 1 => "host", 3 => "exact", 5 => "never", _ => "host"
    };
}
```

(The integer values for Bitwarden's match modes are from general knowledge, **unverified**; check them against a real export with each mode set.)

**Step 2 - preview and duplicates.** Show a table: title, username, first URL, "has TOTP", and a status column: **New**, **Duplicate** (same host + username already in the vault) or **Changed** (same host + username, different password). Default actions: import New, skip Duplicate, and for Changed keep the existing item and add the imported password to its `history` (the same "never lose a password" rule as the v1 merge). Flag items whose original match mode was starts-with or regex ("matching made stricter").

**Step 3 - write into the body and save once.** Convert each accepted row into a PMV item (`id` = new GUID, `createdAt`/`modifiedAt` = now, `rev` = 1, `totp` normalised to an `otpauth://` URI with the parser from [[TOTP Authenticator Build Guide]]), re-serialise `BodyJson`, then one `vault.Serialize()` + `PmvFile.SaveAtomic(path, bytes, vault.VerifyBytes)`. One save means a crash mid-import leaves the old vault untouched.

**Step 4 - deal with the plaintext file.** Wipe the `bytes` buffer, then ask: "The export file `bitwarden_export_20261128.json` contains all your passwords in plain text. Delete it now?" Use `File.Delete` plus a note that SSDs and cloud folders may keep copies (secure deletion caveats in [[Other Security and Privacy App Ideas]]). If the file is inside OneDrive/Dropbox, say so explicitly: it has probably already been uploaded.

**Step 5 - CSV export with formula escaping.**

Not run — check before use.
```csharp
static string CsvCell(string? v)
{
    v ??= "";
    if (v.Length > 0 && v[0] is '=' or '+' or '-' or '@' or '\t' or '\r') v = "'" + v;   // CSV injection
    bool quote = v.IndexOfAny([',', '"', '\n', '\r']) >= 0 || v.StartsWith(' ') || v.EndsWith(' ');
    return quote ? "\"" + v.Replace("\"", "\"\"") + "\"" : v;
}
// Header (Bitwarden-compatible so the file re-imports elsewhere):
// folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp
```

Before writing: re-ask the master password (export is a dangerous action), default the save location to a non-synced folder, and write with UTF-8 **with** BOM so Excel shows non-ASCII correctly. Note that escaping a password that genuinely starts with `-` or `=` changes it for re-import; show "Some values were prefixed with ' to protect spreadsheet apps" when that happens, and prefer Bitwarden JSON or KDBX for migration.

**Step 6 - tests.** Golden-file test with a scrubbed Bitwarden export (fake data) → exact PMV items; a 33-level nested JSON → `JsonException`; 50,001 items → rejected; an item with `"type": 3` (card) is skipped and counted in the preview ("3 cards not imported"); CSV export of a password `=1+1` writes `'=1+1`.

## Formats for other kinds of security app

Password-manager formats are only part of the picture. If you build an authenticator, encrypted notes or a file tool, these are the formats users will bring or expect:

| App type | Import from | Export to | Notes |
|---|---|---|---|
| Authenticator | `otpauth://` URIs (single or list), Google `otpauth-migration://` QR batches, Aegis JSON (plain or encrypted, documented vault format), 2FAS backup (`.2fas`, details **unverified**), Ente Auth export | Plain `otpauth://` list (warned), encrypted backup in your format, Aegis-compatible JSON if you want interop | Authy has no official export: tell users the honest migration path (re-enrol each account) |
| Encrypted notes / journal | Markdown folders, Standard Notes export, Joplin JEX/RAW, Evernote ENEX (XML: DTDs off) | Markdown folder (plaintext, warned) + encrypted archive | Keep attachments and timestamps; front-matter for tags |
| File encryptor | age files, ZIP/7z archives | age files (best interop), your format | Never use legacy ZipCrypto; ZIP AES still leaks file names |
| Secure sharing | n/a | One-time links | Formats are ephemeral by design |
| Any app (GDPR/UK GDPR portability) | — | Structured, commonly used, machine-readable (JSON or CSV) | Data portability right applies to personal data you process on consent or contract |

### Archive encryption: what is safe

| Container | Encryption | Metadata exposed | Verdict |
|---|---|---|---|
| ZIP "traditional" (ZipCrypto) | Broken (known-plaintext attacks) | File names, sizes | Never |
| ZIP with AES (WinZip AE-2) | AES-256-CTR + HMAC-SHA1 per entry | File names, sizes, count | Acceptable for casual sharing; not for a security product's backups |
| 7z with AES-256 + "encrypt file names" | AES-256-CBC, SHA-256-based KDF with many rounds | Sizes only | OK for manual archives; KDF is old-style |
| **age** | X25519 / scrypt recipients, ChaCha20-Poly1305 STREAM | Total size only | Best default for an encrypted export or backup |
| Your format (PMV, age-style chunks) | XChaCha20-Poly1305 / ChaCha20-Poly1305 | What you choose | Publish the spec |

## Worked example 2: an age-encrypted data export for a web/SaaS backend (Python)

A different project type: a SaaS backend (Python worker) that lets users download "all my data" as an encrypted archive, so the file is safe in their Downloads folder or cloud drive. The user either sets an export passphrase or pastes their own age public key. Library: `pyrage` (Python bindings to the Rust `rage` implementation; API names **unverified** for the current release).

Not run — check before use.
```python
import io, json, secrets, zipfile
from datetime import datetime, timezone
import pyrage  # pip install pyrage

EXPORT_SCHEMA = 2                                  # bump on breaking changes; keep readers for old versions

def build_archive(user: dict, notes: list[dict], files: list[tuple[str, bytes]]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as z:   # plain ZIP INSIDE the age file
        manifest = {
            "schema": EXPORT_SCHEMA,
            "exportedAt": datetime.now(timezone.utc).isoformat(),
            "counts": {"notes": len(notes), "files": len(files)},
        }
        z.writestr("manifest.json", json.dumps(manifest, indent=2))
        z.writestr("account.json", json.dumps({k: user[k] for k in ("id", "email", "createdAt")}, indent=2))
        z.writestr("notes.json", json.dumps(notes, ensure_ascii=False, indent=2))
        for name, data in files:
            safe = name.replace("\\", "/").split("/")[-1][:200] or "file"         # no paths, no traversal on extract
            z.writestr(f"files/{secrets.token_hex(4)}-{safe}", data)
    return buf.getvalue()

def encrypt_export(archive: bytes, *, passphrase: str | None = None, recipient: str | None = None) -> bytes:
    if recipient:                                   # e.g. "age1..." pasted by the user
        r = pyrage.x25519.Recipient.from_str(recipient.strip())
        return pyrage.encrypt(archive, [r])
    if passphrase and len(passphrase) >= 15:
        return pyrage.passphrase.encrypt(archive, passphrase)   # scrypt recipient per the age spec
    raise ValueError("Give an age public key or a passphrase of at least 15 characters")
```

Rules that make this production-grade:
- Generate the export in a background job; deliver it through a **short-lived signed URL** that requires the user to be signed in, and delete the file after 24-72 hours.
- Never email the passphrase or the file; email only "Your export is ready" with a link to the app.
- Re-authenticate (password, passkey or 2FA) before starting an export: it contains everything an attacker would want.
- Document the archive: a `README.txt` inside the ZIP explaining the schema, and a public page explaining how to decrypt with the `age`/`rage` CLI (`age -d -o export.zip export.zip.age`).
- Test: decrypt with the official `age` CLI in CI, unzip, validate `manifest.json` against a JSON Schema, and check that file names containing `../` were neutralised.

## Schema versioning for any export or vault format

- Put a **schema/version number** at the top level of every export and in every file header.
- Readers accept **older** versions forever (migrate on read), and reject **newer major** versions with "update the app", never a crash.
- Keep a `migrations/` folder of pure functions `v1 → v2 → v3` with a golden-file test for each step.
- Unknown optional fields are preserved on round trip (an `extra` bag), unknown critical fields cause rejection.
- Timestamps in UTC with an explicit format (Unix seconds or RFC 3339), never local time strings.
- Write the spec before the code, and publish it if users must be able to read their data without you.

## What great looks like (formats, import and export)

- [ ] Your native format has magic bytes, version, authenticated header, AEAD body, atomic writes and published spec.
- [ ] Every importer caps size, depth, counts and string lengths; XML DTDs off; decompression capped; fuzzed.
- [ ] Import shows a preview with New / Duplicate / Changed and never overwrites without a choice.
- [ ] Export includes at least one open format users can read without you (KDBX, age, Markdown, `otpauth://` list).
- [ ] Plaintext exports need re-authentication, warn clearly, escape CSV formulas and default to a non-synced folder.
- [ ] Golden-file tests exist for each source app's real (scrubbed) export, and round-trip tests against the target app.
- [ ] Format and schema versions are tested for forward (reject newer) and backward (migrate older) behaviour.

## Common AI mistakes with formats

| Mistake | Fix |
|---|---|
| Inventing an encrypted format as "base64(AES-CBC(json))" with a static IV | AEAD with random nonces and an authenticated header, or just use age |
| Password-protected ZIP with ZipCrypto as "encrypted backup" | age, or ZIP-in-age |
| Parsing XML imports with default settings | `DtdProcessing.Prohibit`, `XmlResolver = null` (or the equivalent in your language) |
| Using CSV for passkeys or attachments | CXF / JSON; CSV cannot carry them |
| Trusting file names inside imported archives | Strip paths; reject `..`; cap names (zip-slip) |
| No version field "because it's v1" | Version from the first file you ever write |
| Reading the whole import into memory with no cap | Check size first; stream where possible |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Hard-coding one CSV layout | Mapping screen + presets |
| `DtdProcessing.Parse` on KDBX XML | `DtdProcessing.Prohibit`, `XmlResolver = null` |
| No decompressed-size cap on KDBX GZip | Count bytes while inflating; abort over a limit |
| Dropping unknown fields on round-trip | Keep them in an "extra fields" bag and write them back |
| Treating `null` Bitwarden match as "exact" | Map to your default, keep the original value |
| Leaving the imported CSV on disk | Offer secure delete (with SSD caveat) and a reminder |
| Exporting CSV cells starting with `=` | Prefix with `'` |
| Mapping a CXF passkey without its private key as usable | Mark it "view only" |

## Key takeaways

- Your own format: magic + version + authenticated header + a single AEAD body + atomic writes + bounded parsing.
- Import: Bitwarden JSON, KDBX 4, generic CSV with mapping, CXF JSON. Export: your encrypted format plus KDBX and Bitwarden JSON, so users aren't locked in.
- Treat CSV as hazardous material, both because it is plaintext and because of formula injection.
- CXF 1.0 is a Proposed Standard (errata Mar 2026). CXP is still a working draft.

## Feature ideas to reuse

- An import wizard with live preview, duplicate detection and "skip/merge/replace".
- "Export health": warn when a plaintext export file is still on disk.
- Automatic encrypted rolling backups (last 10 saves).
- A versioned, documented file format published in your repo, which is a trust signal (see [[Selling a Security App]]).
- A column-mapping importer component, reusable for contacts, bookmarks or any CSV-fed app.

## FAQ

**Which importers should a password manager built on PMV ship first?**
Generic CSV with presets (covers browsers, LastPass, Proton Pass), then Bitwarden JSON, then KDBX 4, then CXF JSON. That order covers most switchers with the least code.

**Can I reuse KeePassXC's or Bitwarden's importer code?**
Not in a closed-source app: both are GPL (Bitwarden server AGPL). Read their docs for ideas and write your own parsers; see the licence map in [[Reference Repos - Security and Password Apps]].

**Do I need KDBX export?**
Yes if you want "you can always leave" to be true: KDBX opens in KeePassXC on every platform without you. Export with Argon2id and test the round trip in KeePassXC.

**Is CXF ready to use?**
CXF 1.0 is a Proposed Standard (errata March 2026), stable enough for a JSON file importer. CXP, the encrypted live transfer, is still a Working Draft.

**Why does NSec matter for KDBX import?**
KDBX files often use Argon2 with p > 1, which NSec can't compute. Use Konscious (pure managed, p > 1) for that path ([[Crypto Libraries - Don't Roll Your Own]]).

**How do I stop a malicious import file from crashing the app?**
Cap file size, item counts, string lengths and JSON depth; prohibit XML DTDs; cap decompressed size; and fuzz every parser ([[Fuzzing the Vault Parser]]).

**Should plaintext export exist at all?**
Yes, users have a right to their data, but behind re-authentication, with a warning, formula escaping and a default save location outside cloud folders.

**What happens to passkeys when importing CSV?**
They can't travel in CSV. Use CXF (or Bitwarden JSON, whose passkey fields are **unverified**), and mark imported passkeys without a private key as "view only".

**What should a non-password-manager app use for an encrypted export?**
age: a short spec, several implementations (age, rage, typage, pyrage), passphrase or public-key recipients, and users can decrypt without your app (worked example 2).

**Is a password-protected ZIP good enough for backups?**
Not with legacy ZipCrypto (broken). ZIP AES encrypts contents but leaks file names. Put a plain ZIP inside an age file instead.

**How do authenticator users move between apps?**
Through `otpauth://` URIs, Google's migration QR batches, or documented formats like Aegis JSON. Offer at least one plain and one encrypted export ([[TOTP Authenticator Build Guide]]).

## Unverified / changes fast

- `pyrage` API names (`pyrage.encrypt`, `pyrage.passphrase.encrypt`, `pyrage.x25519.Recipient.from_str`); 2FAS backup format details; 7z KDF details.
- Bitwarden JSON `match` integer values and the `encrypted` flag name in the worked example: check against real exports.
- Every CSV header except Bitwarden's is from general knowledge.
- `.1pux` internals and Bitwarden's `fido2Credentials` and date fields: **unverified**.
- CXF `basic-auth` field wrapper shape: **unverified**; CXP status can change at any time.
- Platform CXP support (Bitwarden reported Android via Play Services and iOS 26): vendor claims, not re-checked.

## Real-world references

- [[Reference Repos - Security and Password Apps]] - KeePassXC `src/format` (KDBX), Aegis `importers/`, Bitwarden `libs/importer` (ideas only, GPL), KeePassXC `BitwardenReader.cpp`; licence map for a closed paid app.
- [[Postmortems - Security Breaches in Password Managers and Auth]] - KeePass CVE-2023-24055 (export triggered via config without re-auth): always re-authenticate before export.
- [[Standards, RFCs and Specs Every App Developer Meets]] - "Data formats and identifiers" section and the passkeys/WebAuthn rows.
- Wladimir Palant, "Documenting KeePass KDBX4 file format" (2023) - https://palant.info/2023/03/29/documenting-keepass-kdbx4-file-format/
- FIDO CXF 1.0 Proposed Standard - https://fidoalliance.org/specs/cx/cxf-v1.0-ps-20250814.html
- Bitwarden import/export help - https://bitwarden.com/help/condition-bitwarden-import/
- OWASP CSV Injection - https://owasp.org/www-community/attacks/CSV_Injection (from general knowledge, not re-fetched)

## Sources

Checked 2026-11 unless noted.
- https://fidoalliance.org/download-credential-exchange-specifications/ — CXF PS + errata 2026-03-09, CXP WD 2024-10-03, "early review draft" note
- https://fidoalliance.org/specs/cx/cxf-v1.0-ps-errata-20260309.pdf — CXF errata
- https://palant.info/2023/03/29/documenting-keepass-kdbx4-file-format/
- https://keepass.info/help/kb/kdbx_4.html
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/format/KeePass2.cpp
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/core/Database.h
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/gui/dbsettings/DatabaseSettingsWidgetEncryption.cpp
- https://bitwarden.com/help/condition-bitwarden-import/
- https://bitwarden.com/help/encrypted-export/
- https://bitwarden.com/help/uri-match-detection/
- https://fidoalliance.org/specs/cx/cxf-v1.0-rd-20250313.html
- https://fidoalliance.org/specs/cx/cxf-v1.0-ps-20250814.html
- https://fidoalliance.org/download-credential-exchange-specifications/
- https://fidoalliance.org/specs/cx/cxp-v1.0-wd-20241003.html
- https://bitwarden.com/blog/security-vendors-join-forces-to-make-passkeys-more-portable-for-everyone/
- https://doc.libsodium.org/secret-key_cryptography/secretstream
- https://github.com/C2SP/C2SP/blob/main/age.md — age v1 spec (recipients, STREAM)
- https://github.com/beemdevelopment/Aegis/blob/master/docs/vault.md — Aegis vault/export format
- https://pypi.org/project/pyrage/ — Python bindings for rage (not re-fetched)

## Related

- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — the PMV v1 format in full
- [[Password Manager Architecture]] — why the header is authenticated
- [[TOTP Authenticator Build Guide]] — TOTP strings and migration QR import
- [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] — passkey storage model
- [[Security Code Review Checklist - Apps That Hold Secrets]] — parser review items
- [[Property-Based Testing and Fuzzing]] — fuzzing importers
- [[Data Formats and Serialisation Cheat Sheet]] — general format choices
- [[GDPR and Data Protection for Small Apps]] — data portability duties
- [[Other Security and Privacy App Ideas]] — the age-style chunked format in C#
- [[Security Apps MOC]]
- [[Encrypted Backup Tool Build Guide]] — deduplicating encrypted backups (chunking, keyed ids, packs, append-only storage)
