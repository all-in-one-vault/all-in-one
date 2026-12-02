---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, security, password-manager, features]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "The everyday password-manager features with C# code: unbiased CSPRNG generator and EFF passphrases, a NIST SP 800-63B-4-aligned strength policy (verified SHALL/SHOULD list), HIBP k-anonymity breach check, a local health dashboard, TOTP support and a CXF-shaped passkey model."
use-when: ["building a password or passphrase generator", "setting master-password rules that follow NIST SP 800-63B-4", "adding a breach check or password health dashboard", "deciding the order to ship generator, health, TOTP, autofill and passkeys", "storing passkeys so they can be exported later"]
stack: [csharp, dotnet]
level: intermediate
---

# Password Manager Features - Generator, Breach Check, TOTP, Passkeys

These are the "everyday" features users judge you on.

> [!summary] TL;DR
> - Generator: `RandomNumberGenerator.GetString`/`GetInt32` only (no modulo bias), rejection sampling for required classes, show entropy (20 chars of 94 ≈ 131 bits; 6 EFF words ≈ 77.5 bits).
> - NIST SP 800-63B-4 (final, July 2025), verified wording: **SHALL** require ≥ 15 characters for single-factor passwords (≥ 8 with MFA), **SHALL NOT** impose composition rules or periodic changes, **SHALL** use a blocklist on the whole password, **SHALL** allow password managers and autofill, **SHOULD** allow paste and ≥ 64 characters, **SHOULD** apply NFC.
> - Breach check: SHA-1 → send 5 hex chars to `api.pwnedpasswords.com/range/` with `Add-Padding: true` → compare locally. Free, no key, no rate limit; make it opt-in. Deep dive: [[Breach Checking with HIBP k-Anonymity]].
> - Ship order for a small team: generator + health + breach check + TOTP (v1) → autofill (v1.x) → passkey storage + CXF import (v2) → full passkey provider (v2+).
> - Store passkeys in a CXF-aligned shape now; on Windows the plugin passkey API (GA Nov 2025) is the cleanest provider route.

## Use this note when

- You're implementing generator, strength meter, breach check, health dashboard, TOTP or passkey storage.
- You need NIST-backed rules for the master password and per-site advice.

Read instead:
- Crypto core: [[Password Manager Architecture]]. Product comparisons: [[Password Manager Teardowns]].
- UI and accessibility of these screens: [[Accessibility and UX of Security Apps]].
- Full TOTP build: [[TOTP Authenticator Build Guide]].
- Breach checking in depth (bulk scans, offline dataset, email API): [[Breach Checking with HIBP k-Anonymity]].
- Autofill and passkey integration routes: [[Browser Extension Autofill and Pitfalls]].

## Build-order decision guide

| Feature | User value | Build cost (small team) | Risk if done badly | Ship in |
|---|---|---|---|---|
| Generator (random + passphrase) | High | Low | Weak passwords | v1 |
| Health: weak / reused / old / HTTP | High (sticky) | Low | False alarms | v1 |
| Breach check (k-anonymity) | High | Low | Privacy perception, so make it opt-in | v1 |
| TOTP codes | High | Low-Med | "Both factors in one vault" | v1 |
| Browser autofill | Very high | High | Credential theft ([[Browser Extension Autofill and Pitfalls]]) | v1.x |
| Passkey storage + CXF import | Medium, rising | Med | Lock-in if no export | v2 |
| Full passkey provider (sign WebAuthn) | Medium, rising | **High** | Account takeover bugs | v2+ |

## 1. Password generator (CSPRNG only)

Use the OS CSPRNG. OWASP's table: .NET `RandomNumberGenerator`, Java `SecureRandom`, Python `secrets`, Go `crypto/rand`, Node `crypto.randomInt`, Rust `rand::rng()` (OS-seeded). **Never** use `System.Random`, `Math.random()` or `rand()`.

Not run — check before use.
```csharp
using System.Security.Cryptography;

public sealed record GeneratorOptions(
    int Length = 20, bool Upper = true, bool Lower = true, bool Digits = true, bool Symbols = true,
    bool AvoidAmbiguous = true, string ExtraExclude = "", bool RequireEachClass = true);

public static class PasswordGenerator
{
    const string U = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", L = "abcdefghijklmnopqrstuvwxyz", D = "0123456789",
                 S = "!@#$%^&*()-_=+[]{};:,.?/~";
    const string Ambiguous = "Il1O0o|`'\"";

    public static string Generate(GeneratorOptions o)
    {
        var classes = new List<string>();
        void Add(bool on, string set)
        {
            if (!on) return;
            var filtered = new string(set.Where(c => !(o.AvoidAmbiguous && Ambiguous.Contains(c))
                                                  && !o.ExtraExclude.Contains(c)).ToArray());
            if (filtered.Length > 0) classes.Add(filtered);
        }
        Add(o.Upper, U); Add(o.Lower, L); Add(o.Digits, D); Add(o.Symbols, S);
        if (classes.Count == 0) throw new ArgumentException("Pick at least one character set");
        if (o.Length < classes.Count || o.Length > 256) throw new ArgumentOutOfRangeException(nameof(o.Length));
        string alphabet = string.Concat(classes);

        // Rejection loop: generate uniformly, retry if a required class is missing.
        // Never force "digit at position 3" - that leaks structure.
        for (int attempt = 0; attempt < 1000; attempt++)
        {
            string pw = RandomNumberGenerator.GetString(alphabet, o.Length);     // .NET 8+: uniform, no modulo bias
            if (!o.RequireEachClass || classes.All(c => pw.AsSpan().IndexOfAny(c) >= 0)) return pw;
        }
        throw new InvalidOperationException("Could not satisfy class requirements");   // practically unreachable
    }

    public static double EntropyBits(GeneratorOptions o, int alphabetSize) => o.Length * Math.Log2(alphabetSize);
}
```

- **No modulo bias:** `RandomNumberGenerator.GetInt32(n)` and `GetString` reject biased values. Don't do `byte % n`.
- **Required classes** slightly reduce the entropy versus the pure formula; the effect is negligible for length ≥ 12.
- **Show entropy:** bits = length × log2(alphabet size). 20 characters from 94 printable ASCII ≈ 131 bits.

### Passphrases (Diceware-style)

Not run — check before use.
```csharp
// words = EFF long wordlist (7,776 words) bundled as an embedded resource - never fetched at runtime.
public static string Passphrase(IReadOnlyList<string> words, int count = 6, char sep = '-', bool capitalise = true, bool addDigit = false)
{
    if (words.Count < 1024) throw new InvalidOperationException("Wordlist too small");
    var picked = new string[count];
    for (int i = 0; i < count; i++)
    {
        var w = words[RandomNumberGenerator.GetInt32(words.Count)];
        picked[i] = capitalise ? char.ToUpperInvariant(w[0]) + w[1..] : w;
    }
    var s = string.Join(sep, picked);
    return addDigit ? s + sep + RandomNumberGenerator.GetInt32(10) : s;
}
// Entropy: count × log2(7776) ≈ 12.9 bits/word -> 6 words ≈ 77.5 bits
```

Options people expect:
- length slider + number box
- upper/lower/digits/symbols
- exclude ambiguous characters (`l1O0`)
- per-site rules (max length, allowed symbols)
- passphrase mode with separator and capitalisation
- PIN mode
- username generator (adjective-noun-digits)
- **encrypted history** of generated values

Gotchas:
- A generated password must be **saved before it's used**. Keep generator history so a crash between "generate" and "save" doesn't lock the user out of the new account.
- Some sites silently truncate long passwords (e.g. at 16 or 20 characters). Offer "test login now" guidance and per-site max-length presets.
- Testing: generate 1,000,000 characters and run a chi-square test on character frequencies. This catches obvious bias bugs, not subtle ones.

## 2. Strength meter

- Use a zxcvbn-style estimator (pattern-aware) instead of "has a symbol = strong". .NET ports exist (e.g. `zxcvbn-core`; check maintenance); the original is JS.
- Follow **NIST SP 800-63B-4** (final, July 2025, §3.1.1.2). Wording re-read on 2026-11-27 from the NIST pages site:

| Requirement | Verb | Exact rule |
|---|---|---|
| Minimum length, password is the only factor | **SHALL** | at least 15 characters |
| Minimum length, password used only with MFA | **SHALL** | at least 8 characters |
| Maximum length | **SHOULD** | permit at least 64 characters |
| Characters | **SHOULD** | accept all printing ASCII + space, and Unicode |
| Normalisation | **SHOULD** | apply NFC before hashing |
| Length counting | **SHALL** | each Unicode code point counts as one character |
| Composition rules | **SHALL NOT** | no "must contain a symbol/digit/upper" |
| Periodic change | **SHALL NOT** | require periodic changes; **SHALL** force a change on evidence of compromise |
| Blocklist | **SHALL** | compare the **entire** password (not substrings) against a blocklist; on a hit, require a different password and give guidance |
| Hints | **SHALL NOT** | store hints readable by an unauthenticated claimant |
| Knowledge-based questions | **SHALL NOT** | prompt for KBA / security questions |
| Truncation | **SHALL** | verify the entire password, never a subset |
| Password managers / autofill | **SHALL** | allow them |
| Paste | **SHOULD** | permit paste |
| Show password | **SHOULD** | offer an option to display it |
| Rate limiting | **SHALL** | limit failed attempts (§3.2.2: no more than 100 consecutive failures) |
| Storage (server side) | **SHALL** | salted (salt ≥ 32 bits) and hashed with a suitable password hashing scheme; cost as high as practical |

- These rules target *verifiers* (sites and services). For *your* master password the same spirit applies: require ≥ 15 characters or 4+ random passphrase words (since the master password is effectively single-factor unless you add a Secret Key), blocklist-check it locally and against HIBP if the user opts in, and show a meter. Don't demand symbols.
- Blocklist without a network call: bundle a compact list (e.g. the top 100,000 common passwords as a Bloom filter or sorted hash list) plus context words (your app name, the user's email local part, "password", the vault name). See [[Breach Checking with HIBP k-Anonymity]] for the offline-dataset option.

## 3. Breach checking (HIBP Pwned Passwords, k-anonymity)

Facts re-checked on 2026-11-27 from the HIBP API v3 docs: every prefix returns HTTP 200; responses are CRLF-separated `SUFFIX:COUNT`; padding gives 800-1,000 lines with padded rows at count 0; `?mode=ntlm` returns 27-character suffixes; no API key, no subscription and no rate limit for the range API; the docs advise checking only after the user finishes typing (incremental checks reveal patterns to anyone who can see traffic). Full design notes: [[Breach Checking with HIBP k-Anonymity]].

1. SHA-1 the password → uppercase hex.
2. Send only the **first 5 hex characters**: `GET https://api.pwnedpasswords.com/range/{prefix}`.
3. The response is lines of `SUFFIX:COUNT` (~800 per prefix). Compare locally.
4. Send the header `Add-Padding: true` to get 800-1,000 lines; padded rows have count 0 (ignore them). This hides the response size.
5. No API key and no rate limit for the range API. `?mode=ntlm` exists for NTLM hashes.

Not run — check before use.
```csharp
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;

public sealed class PwnedChecker(HttpClient http)   // inject one shared HttpClient; set Timeout ~10 s
{
    public async Task<int> CountAsync(ReadOnlyMemory<char> password, CancellationToken ct = default)
    {
        byte[] utf8 = Encoding.UTF8.GetBytes(password.ToArray());
        string hex;
        try { hex = Convert.ToHexString(SHA1.HashData(utf8)); }       // uppercase
        finally { CryptographicOperations.ZeroMemory(utf8); }
        string prefix = hex[..5], suffix = hex[5..];

        using var req = new HttpRequestMessage(HttpMethod.Get, $"https://api.pwnedpasswords.com/range/{prefix}");
        req.Headers.Add("Add-Padding", "true");
        req.Headers.UserAgent.ParseAdd("ExampleApp-PasswordCheck/1.0");   // generic UA, no user info
        using var res = await http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct);
        res.EnsureSuccessStatusCode();
        if (res.Content.Headers.ContentLength > 1_000_000) throw new InvalidDataException("Unexpected response size");

        using var reader = new StreamReader(await res.Content.ReadAsStreamAsync(ct));
        while (await reader.ReadLineAsync(ct) is { } line)
        {
            int colon = line.IndexOf(':');
            if (colon != 35) continue;                                    // 35 hex chars + ':'
            if (string.CompareOrdinal(line, 0, suffix, 0, 35) == 0)
                return int.TryParse(line.AsSpan(colon + 1).Trim(), out var n) ? n : 0;   // padded rows = 0
        }
        return 0;
    }
}
```

- SHA-1 is fine here: it's a lookup key, not a security primitive.
- Make breach checks **opt-in** or clearly disclosed. It's a network call from a "local" app.
- Bulk-checking a vault: deduplicate passwords first, add a small delay between requests, cache results per prefix for the session only, and **never** persist prefixes on disk (a prefix list narrows down passwords).
- Email breach checks (HIBP `breachedaccount`) need a paid API key. Don't ship a key in a desktop binary; proxy through your server or let users bring their own.

## 4. Security dashboard ("Watchtower" style)

1Password Watchtower flags:
- compromised websites
- vulnerable (breached) passwords
- reused passwords
- weak passwords
- unsecured (HTTP) sites
- 2FA available
- passkeys available
- expiring items
- duplicates
- items in another account
- logins imported from LastPass
- plaintext developer secrets on disk

Dashlane and NordPass call theirs "Password Health"; NordPass adds a "Change password" button and "mark resolved".

### Local checks you can build in a weekend

| Check | Rule | Data needed |
|---|---|---|
| Weak | zxcvbn score ≤ 2, or < 50 bits by your estimator | password |
| Reused | same password on ≥ 2 items (HMAC-tag grouping, in memory only) | password |
| Old | `modifiedAt` older than 1 year **and** weak/reused (NIST: don't nag about age alone) | timestamps |
| HTTP | any URL with `http://` | URLs |
| Breached | HIBP count > 0 (opt-in) | network |
| Missing 2FA | site supports TOTP but the item has none | site list (e.g. community 2FA directories; check licence) |
| Duplicate items | same host + username | URLs, usernames |
| Expiring cards | expiry within 60 days | card fields |
| Exposed export | a plaintext export file still exists at its saved path | export log |

Scoring idea (a product choice, not a standard): start at 100, subtract weighted counts (breached ×5, reused ×3, weak ×2, HTTP ×1), clamp to 0-100. Show the trend, not just the number. UI patterns: [[Accessibility and UX of Security Apps]].

## 5. TOTP support

- RFC 6238: HMAC over `floor(unix_time / period)`. Common defaults are SHA-1, 30 s, 6 digits.
- Provisioning via `otpauth://totp/Issuer:account?secret=BASE32&issuer=Issuer&period=30&digits=6&algorithm=SHA1`. The format is de facto (Google's Key URI wiki); IETF drafts exist but there is no RFC yet.
- Features: QR scan from the screen (desktop!), manual entry, copy-on-fill, countdown ring, optional Steam Guard variant, import from the Google Authenticator export QR (`otpauth-migration://`, a protobuf; the community schema and its caveats are in [[TOTP Authenticator Build Guide]]).
- Trade-off to tell users: TOTP in the same vault as the password is convenient, but one vault compromise gives both factors. Offer a separate-vault option. See [[Other Security and Privacy App Ideas]] for a standalone authenticator.
- **Test vectors:** RFC 4226 and RFC 6238 tables are in the TOTP guide. Note that RFC 6238 uses a different seed length per hash.

## 6. Passkeys

- Passkeys are FIDO2/WebAuthn credentials. A password manager can act as a **passkey provider**: it stores the private key in the vault and signs WebAuthn challenges.
- **Browser route:** the extension intercepts `navigator.credentials.create/get` (Bitwarden, 1Password and KeePassXC-Browser do this).
- **OS route:** Windows 11's plugin passkey manager model became generally available with the November 2025 security update, starting with 1Password and Bitwarden. A provider registers a plugin authenticator (`WebAuthNPluginAddAuthenticator`, COM registration; Microsoft's Contoso Passkey Manager sample shows it), users turn it on under Settings → Accounts → Passkeys → Advanced options, and Windows Hello does user verification. Android Credential Manager and iOS credential provider APIs also exist. See [[Browser Extension Autofill and Pitfalls]] for the route comparison.
- **Portability:** FIDO **CXF 1.0 is a Proposed Standard** (14 Aug 2025; the FIDO download page lists the PS + errata dated 2026-03-09); **CXP is still a Working Draft** (3 Oct 2024) as of 2026-11-27. A CXF `passkey` credential carries `credentialId`, `rpId`, `username`, `userDisplayName`, `userHandle` and the private `key` as base64url PKCS#8 ([[Vault Formats and Import-Export]]).
- The 2025 DOM-clickjacking research found passkey flows exploitable in 8 of 11 managers in some scenarios ([[Browser Extension Autofill and Pitfalls]]).

### Minimum passkey storage model (v2)

```json
{
  "type": "passkey",
  "rpId": "example.com",
  "credentialId": "base64url…",
  "userHandle": "base64url…",
  "username": "alice",
  "userDisplayName": "Alice",
  "algorithm": -7,
  "privateKeyPkcs8": "base64url…",
  "signCount": 0,
  "createdAt": 1764200000,
  "discoverable": true
}
```

(`-7` = ES256 in COSE numbering; general knowledge.) Storing passkeys in this CXF-aligned shape makes later CXF export a mapping exercise rather than a migration.

Advice for small teams: passkey provider support is a big build. Ship "store, show and import passkeys via CXF" first, prioritise TOTP + autofill, and treat signing WebAuthn assertions as a separate, security-reviewed project.

## Edge cases and failure modes

- Generator: an alphabet emptied by exclusions → clear error. Length 1000 → cap it. A site rejecting a symbol → per-site presets.
- Breach check offline → show "not checked", never "safe".
- Health dashboard on 5,000 items → run it in the background, show progress, cancel on lock.
- TOTP clock skew → see the TOTP guide's clock section.
- Passkeys imported without a private key (metadata only) → mark them "view only".

## Quick reference

| Thing | Number |
|---|---|
| Entropy, random | length × log2(alphabet); 94-char printable ASCII ≈ 6.55 bits/char |
| Entropy, EFF long list | 12.925 bits/word (7,776 words); 4 words ≈ 51.7, 5 ≈ 64.6, 6 ≈ 77.5 bits |
| Entropy, EFF short list | 10.34 bits/word (1,296 words) |
| PIN | 6 digits ≈ 19.9 bits (only for device unlock with rate limiting) |
| NIST single-factor min | 15 characters |
| NIST max to permit | ≥ 64 characters |
| HIBP prefix | 5 hex chars of SHA-1 (uppercase hex output; prefix not case-sensitive) |
| HIBP suffix length | 35 (SHA-1), 27 (NTLM) |
| HIBP padded response | 800-1,000 lines |
| TOTP defaults | SHA-1, 30 s, 6 digits |
| COSE ES256 | `-7`; EdDSA `-8`; RS256 `-257` (general knowledge) |

## Worked example

Goal: build the PMV **Password Health** screen (weak, reused, old-and-weak, HTTP, breached) entirely in memory while unlocked, plus a generator that writes to an encrypted history **before** the password is used. Item shape and helpers come from [[Encrypted Vault Build Walkthrough - Vault v1 Spec]]; the breach part reuses `BreachScanService` from [[Breach Checking with HIBP k-Anonymity]].

**Step 1 - a per-session key for reuse detection.** Comparing passwords directly would mean holding all of them side by side as strings. Instead, tag each password with HMAC-SHA256 under a key derived from the vault key, group by tag, and throw the tags away on lock. The tags never leave memory, so they don't create an offline-checkable list.

Not run — check before use.
```csharp
using System.Security.Cryptography;

static byte[] HealthKey(PmvVault v)
{
    var vk = v.CopyVaultKey();                         // internal helper, see the Desktop Hardening worked example
    try { return HKDF.DeriveKey(HashAlgorithmName.SHA256, vk, 32, salt: v.Header.VaultId, info: "pmv-health-v1"u8.ToArray()); }
    finally { PmvCrypto.Wipe(vk); }
}
```

**Step 2 - compute the report.** Input: the item list extracted from `BodyJson` (id, URLs, password bytes, `modifiedAt`, whether it has TOTP).

Not run — check before use.
```csharp
public sealed record HealthInput(string Id, IReadOnlyList<string> Urls, byte[] PasswordUtf8, long ModifiedAt, bool HasTotp);
public sealed record HealthReport(List<string> Weak, List<List<string>> ReusedGroups, List<string> OldAndWeak,
                                  List<string> Http, int Score);

public static class PmvHealth
{
    public static HealthReport Compute(IReadOnlyList<HealthInput> items, byte[] healthKey, BloomBlocklist common, DateTimeOffset now)
    {
        var weak = new List<string>(); var http = new List<string>(); var oldWeak = new List<string>();
        var byTag = new Dictionary<string, List<string>>();

        foreach (var it in items)
        {
            if (it.PasswordUtf8.Length == 0) continue;
            bool isWeak = common.MightContain(it.PasswordUtf8) || EstimateBits(it.PasswordUtf8) < 50;
            if (isWeak) weak.Add(it.Id);

            string tag = Convert.ToHexString(HMACSHA256.HashData(healthKey, it.PasswordUtf8));
            (byTag.TryGetValue(tag, out var g) ? g : byTag[tag] = new()).Add(it.Id);

            if (it.Urls.Any(u => u.StartsWith("http://", StringComparison.OrdinalIgnoreCase))) http.Add(it.Id);
            bool old = now - DateTimeOffset.FromUnixTimeSeconds(it.ModifiedAt) > TimeSpan.FromDays(365);
            if (old && isWeak) oldWeak.Add(it.Id);       // NIST: never flag age alone
        }
        var reused = byTag.Values.Where(g => g.Count > 1).ToList();
        int reusedItems = reused.Sum(g => g.Count);
        int score = Math.Clamp(100 - 3 * reusedItems - 2 * weak.Count - 1 * http.Count, 0, 100);   // breached x5 added after the HIBP scan
        return new(weak, reused, oldWeak, http, score);
    }

    /// Crude estimate: length x log2(size of the character classes used). Use a zxcvbn port for real scoring.
    static double EstimateBits(ReadOnlySpan<byte> pw)
    {
        bool lo = false, up = false, dg = false, sy = false, hi = false;
        foreach (byte b in pw)
        {
            if (b >= 0x80) hi = true; else if (char.IsAsciiLetterLower((char)b)) lo = true;
            else if (char.IsAsciiLetterUpper((char)b)) up = true; else if (char.IsAsciiDigit((char)b)) dg = true; else sy = true;
        }
        int pool = (lo ? 26 : 0) + (up ? 26 : 0) + (dg ? 10 : 0) + (sy ? 33 : 0) + (hi ? 100 : 0);
        int chars = System.Text.Encoding.UTF8.GetCharCount(pw);
        return pool == 0 ? 0 : chars * Math.Log2(pool);
    }
}
```

The crude estimator over-rates `Password2026!` (13 characters, about 85 "bits"), which is why the blocklist check comes first and why a pattern-aware estimator (zxcvbn-style) is the real fix.

**Step 3 - generator history saved before the password leaves the app.** When the user clicks **Copy** or **Fill** on a newly generated password, append it to `settings.generatorHistory` in the body (keep the last 50, each with a timestamp and the site the user was on), then `Serialize()` + `PmvFile.SaveAtomic(...)`, and only then copy or fill. If the app crashes between "fill" and "save item", the password is still recoverable from history.

Not run — check before use.
```csharp
public async Task<string> GenerateAndRecordAsync(GeneratorOptions o, string? siteHint)
{
    string pw = PasswordGenerator.Generate(o);
    _body.AddGeneratorHistory(pw, siteHint, DateTimeOffset.UtcNow.ToUnixTimeSeconds(), keep: 50);  // your JSON model
    var bytes = _vault.Serialize();
    await Task.Run(() => PmvFile.SaveAtomic(_path, bytes, _vault.VerifyBytes));
    return pw;                                     // caller copies via PmvClipboard / fills via the bridge
}
```

**Step 4 - show results without nagging.** Order: breached (if the opt-in scan ran) → reused → weak → HTTP → old-and-weak. Each row gets a **Change password** button that opens the item's URL and a **Mark resolved** action. Show the score trend over the last few unlocks (store only the score and date, not item ids, in the body).

**Step 5 - tests.**
- Three items with the same password → one reused group of 3; different passwords → no groups.
- A new `HealthKey` per session gives different tags but identical grouping.
- `Password1` is weak via the blocklist; a 20-character generator output is not weak.
- Old but strong and unique → not flagged; old and weak → flagged in `OldAndWeak`.
- Generator: after `GenerateAndRecordAsync` and a simulated crash before item save, reopening the vault shows the password in history.

## 7. Generators on other stacks (copy-paste)

The same rules (CSPRNG, uniform choice, rejection for required classes) in the languages most other apps use. Not run — check before use.

```ts
// TypeScript (Node 14.10+ or browser). Node: import { randomInt } from "node:crypto".
function randomIndex(n: number): number {               // browser-safe unbiased index
  const max = Math.floor(0x1_0000_0000 / n) * n;         // rejection threshold
  const buf = new Uint32Array(1);
  for (;;) { crypto.getRandomValues(buf); if (buf[0] < max) return buf[0] % n; }
}
export function generate(length = 20, alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+") {
  return Array.from({ length }, () => alphabet[randomIndex(alphabet.length)]).join("");
}
```

```python
# Python 3.6+: the secrets module is the CSPRNG; never the random module for secrets.
import secrets, string
def generate(length: int = 20, alphabet: str = string.ascii_letters + string.digits + "!@#$%^&*-_=+") -> str:
    return "".join(secrets.choice(alphabet) for _ in range(length))
def passphrase(words: list[str], count: int = 6, sep: str = "-") -> str:
    return sep.join(secrets.choice(words) for _ in range(count))
```

```kotlin
// Kotlin/Android: SecureRandom.nextInt(bound) is unbiased.
val rng = java.security.SecureRandom()
fun generate(length: Int = 20, alphabet: String = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#\$%^&*-_=+") =
    (1..length).map { alphabet[rng.nextInt(alphabet.length)] }.joinToString("")
```

```swift
// Swift: SystemRandomNumberGenerator is a CSPRNG and randomElement(using:) is unbiased.
func generate(length: Int = 20, alphabet: [Character] = Array("ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+")) -> String {
    var rng = SystemRandomNumberGenerator()
    return String((0..<length).map { _ in alphabet.randomElement(using: &rng)! })
}
```

```lua
-- Luau (Roblox): there is no CSPRNG exposed to scripts. Never generate secrets in a Roblox game.
-- For codes with no security value (e.g. a cosmetic room code), HttpService:GenerateGUID(false) is fine;
-- anything that grants value (redeem codes, admin keys) must be created and checked outside the game or server-side only.
```

## 8. Recovery codes and backup codes (any app with 2FA)

Every app that adds TOTP or passkeys needs backup codes. Pattern used widely (exact counts are a product choice):

| Decision | Recommendation |
|---|---|
| How many | 8-10 codes per user |
| Format | 10 characters from Crockford Base32 (no `I L O U`), shown as `XXXXX-XXXXX`; ≈ 50 bits each |
| Storage | Server stores only a hash of each code (Argon2id or HMAC-SHA256 with a server pepper; codes are high-entropy, so a fast keyed hash is acceptable) |
| Use | Single-use; compare in constant time; mark used atomically (compare-and-set) |
| Display | Show once, offer download/print, require the user to confirm they saved them |
| Regeneration | Invalidates all old codes; notify the user by email |

Not run — check before use (C#).
```csharp
static string NewBackupCode()
{
    const string Crockford = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";      // 32 symbols
    var s = RandomNumberGenerator.GetString(Crockford, 10);
    return $"{s[..5]}-{s[5..]}";
}
static string Normalise(string input) =>                                  // accept lowercase, spaces, I/L/O typos
    new string(input.ToUpperInvariant().Where(char.IsLetterOrDigit).ToArray())
        .Replace('I', '1').Replace('L', '1').Replace('O', '0');
```

## 9. Passkeys from the other side: adding passkey sign-in to any app

Most builders will be a **relying party** (a site or app that accepts passkeys), not a passkey provider. That is a much smaller job and fits a SaaS, a Discord bot's web dashboard, or a game's account portal.

Worked example 2 (web/SaaS, TypeScript with SimpleWebAuthn; version 13-era API names, **unverified** for the current release). Not run — check before use.
```ts
import {
  generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse,
} from "@simplewebauthn/server";

const rpID = "app.example.com";
const origin = "https://app.example.com";

// 1. Registration: user is already signed in (password + TOTP, or email link).
export async function startRegistration(user: { id: string; email: string; passkeys: StoredPasskey[] }) {
  const options = await generateRegistrationOptions({
    rpName: "Example App", rpID,
    userName: user.email,
    userID: new TextEncoder().encode(user.id),                 // opaque, stable, not the email
    attestationType: "none",
    excludeCredentials: user.passkeys.map(p => ({ id: p.credentialId })),
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
  });
  await saveChallenge(user.id, options.challenge, 5 * 60);      // server-side, single use, 5 min
  return options;
}

export async function finishRegistration(userId: string, response: unknown) {
  const expectedChallenge = await takeChallenge(userId);         // deletes it: no replay
  const v = await verifyRegistrationResponse({ response: response as any, expectedChallenge, expectedOrigin: origin, expectedRPID: rpID });
  if (!v.verified || !v.registrationInfo) throw new Error("Passkey registration failed");
  const { credential } = v.registrationInfo;
  await storePasskey(userId, { credentialId: credential.id, publicKey: credential.publicKey, counter: credential.counter,
                               transports: credential.transports, createdAt: Date.now() });
}

// 2. Sign-in with discoverable credentials (no username typed; works with conditional UI autofill).
export async function startLogin(sessionId: string) {
  const options = await generateAuthenticationOptions({ rpID, userVerification: "preferred" });
  await saveChallenge(sessionId, options.challenge, 5 * 60);
  return options;
}

export async function finishLogin(sessionId: string, response: { id: string }) {
  const expectedChallenge = await takeChallenge(sessionId);
  const pk = await findPasskeyByCredentialId(response.id);       // also gives you the user
  if (!pk) throw new Error("Unknown passkey");
  const v = await verifyAuthenticationResponse({
    response: response as any, expectedChallenge, expectedOrigin: origin, expectedRPID: rpID,
    credential: { id: pk.credentialId, publicKey: pk.publicKey, counter: pk.counter },
  });
  if (!v.verified) throw new Error("Sign-in failed");
  await updateCounter(pk.credentialId, v.authenticationInfo.newCounter);   // synced passkeys often report 0
  return pk.userId;
}

type StoredPasskey = { credentialId: string; publicKey: Uint8Array; counter: number; transports?: string[]; createdAt: number };
declare function saveChallenge(key: string, challenge: string, ttlSeconds: number): Promise<void>;
declare function takeChallenge(key: string): Promise<string>;
declare function storePasskey(userId: string, p: StoredPasskey): Promise<void>;
declare function findPasskeyByCredentialId(id: string): Promise<(StoredPasskey & { userId: string }) | null>;
declare function updateCounter(id: string, n: number): Promise<void>;
```

Relying-party rules that apply to every stack (.NET: `Fido2NetLib`; Python: `py_webauthn`; Go: `go-webauthn`):
- Challenges are random, server-stored, single-use and short-lived.
- `rpID` is your registrable domain; `expectedOrigin` must match exactly (include every subdomain you serve sign-in from).
- Let users register **several** passkeys and name them; show last-used dates; allow removal.
- Keep a recovery path that is not weaker than the passkey (backup codes, a second passkey) rather than SMS-only.
- Sign counters: synced passkeys usually report 0; do not lock accounts on a non-increasing counter of 0, but do flag a decreasing non-zero counter.
- Mobile apps: Android Credential Manager and iOS `ASAuthorizationPlatformPublicKeyCredentialProvider` need the app linked to the domain (Digital Asset Links / Associated Domains) so the same passkeys work in app and web.

**Passkey provider side on mobile** (for a password manager): Android 14+ `CredentialProviderService`; iOS 17+ credential provider extensions with passkey support. Both are large projects comparable to the Windows plugin API.

## What great looks like (everyday features)

- [ ] Every random value comes from the platform CSPRNG with unbiased selection; a chi-square test runs in CI on the generator.
- [ ] Generated passwords are saved to encrypted history before they are copied or filled.
- [ ] Password rules match NIST SP 800-63B-4: 15+ code points single-factor, no composition rules, blocklist on the whole password, paste allowed, ≥ 64 characters permitted.
- [ ] Breach check is opt-in or disclosed, padded, session-cached, and shows "not checked" on failure.
- [ ] Health dashboard has counts, fix buttons and "ignore with reason"; nothing nags about age alone.
- [ ] TOTP passes RFC 6238 vectors for SHA-1, SHA-256 and SHA-512.
- [ ] Passkeys are stored in a CXF-shaped model; imported metadata-only passkeys are marked view-only.
- [ ] Backup codes are hashed server-side, single-use, and regenerating them invalidates old ones.

## Common AI mistakes with these features

| Mistake | Fix |
|---|---|
| `Math.random()`, `random.choice`, `new Random()` in generators | CSPRNG only (section 7) |
| `crypto.getRandomValues(...)[0] % n` | Rejection sampling or `crypto.randomInt` |
| Password rules "8+ chars, 1 upper, 1 symbol, change every 90 days" | NIST 800-63B-4 rules (section 2) |
| Storing WebAuthn challenges in the client or reusing them | Server-side, single-use, short TTL |
| Rejecting sign-in because the passkey counter stayed 0 | Synced passkeys often report 0 |
| Building a full passkey provider before autofill works | Follow the build order table |
| Backup codes stored in plaintext | Hash them; compare in constant time |
| Generating redeem or admin codes inside a Roblox client script | Server-side only; clients are attacker-controlled |

## Pitfalls

| Pitfall | Fix |
|---|---|
| `byte % n` for character selection | `RandomNumberGenerator.GetInt32(n)` / `GetString` |
| Forcing "a digit at position 3" | Uniform generation + rejection loop |
| Showing "safe" when the breach check failed offline | Show "not checked" |
| Persisting HIBP prefixes or results on disk | Session-only cache |
| Nagging about password age alone | Only flag old **and** weak/reused (NIST: no periodic change) |
| Blocking paste in the master-password field | Allow paste (NIST SHOULD, WCAG 3.3.8) |
| Generator history stored in plaintext settings | Store inside the encrypted body |
| Passkeys imported without private keys treated as usable | Mark "view only" |
| Treating "has TOTP in vault" as two factors | Explain the trade-off; offer a separate authenticator vault |

## Key takeaways

- CSPRNG + unbiased selection (`RandomNumberGenerator.GetString`), and show entropy.
- Follow NIST 800-63B-4: length over composition, a blocklist, paste allowed, no forced rotation.
- Breach check = a 5-character SHA-1 prefix with padding, opt-in.
- A local health dashboard is one of the stickiest features and needs no server.
- Passkeys: store them in a CXF-shaped model now; full provider support later.

## Feature ideas to reuse

- The generator component with an entropy meter, for any app that creates secrets (API keys, Wi-Fi passwords).
- The k-anonymity check pattern, for any "is this leaked?" check that shouldn't reveal the value.
- A health score card with fix buttons, reusable as a "privacy score" in other apps.
- A screen-QR scanner for TOTP setup on desktop.

## FAQ

**How long should generated passwords be by default?**
20 characters from all four classes (about 131 bits) for sites, or 5-6 EFF words for anything typed by hand. Offer per-site max-length presets for sites that truncate.

**Does requiring "one of each class" weaken generated passwords?**
Only negligibly at 12+ characters, as long as you generate uniformly and reject, rather than forcing positions.

**What should PMV require for the master password?**
At least 15 characters (or 4+ random words), no composition rules, a local blocklist check and an optional HIBP check. Paste must be allowed.

**Why HMAC tags instead of comparing passwords for reuse?**
It avoids holding every password as a comparable string and never creates a hash list someone could check offline; the key is derived per session from the vault key and discarded on lock.

**Should age alone count as a problem?**
No. NIST says don't force periodic changes; flag old passwords only if they're also weak, reused or breached.

**When should I build passkey support?**
After generator, health, breach check, TOTP and autofill. Store passkeys in a CXF-shaped model first; signing assertions is a separate, reviewed project ([[Browser Extension Autofill and Pitfalls]]).

**Is TOTP in the same vault "two-factor"?**
Not against someone who has the vault and password. Explain it and offer the separate Authenticator vault ([[TOTP Authenticator Build Guide]]).

**What score formula should the health dashboard use?**
Any simple, explainable one; the weights here are a product choice. Show the trend and the fix buttons; the number matters less than the actions.

**I'm building a SaaS, not a password manager. Which parts of this note apply?**
Section 2 (NIST rules for your sign-up), section 8 (backup codes), section 9 (passkey sign-in) and the breach check at sign-up ([[Breach Checking with HIBP k-Anonymity]]).

**Which WebAuthn server library should I use?**
A maintained one for your stack: SimpleWebAuthn (TypeScript), Fido2NetLib (.NET), py_webauthn (Python), go-webauthn (Go). Never verify signatures and attestation by hand.

**Can a Roblox game use passkeys or TOTP?**
No; Roblox handles account authentication. Games should never ask players for credentials or codes.

## Unverified / changes fast

- SimpleWebAuthn option and return-field names (`registrationInfo.credential`, `newCounter`) changed between major versions; check the version you install.
- Android `CredentialProviderService` and iOS passkey provider API minimum versions (14 and 17 from general knowledge).
- The health score weights and the crude entropy estimator in the worked example are product choices, not standards.
- zxcvbn .NET port maintenance (`zxcvbn-core`): not checked.
- COSE algorithm numbers are from general knowledge.
- Windows plugin passkey packaging requirements and which managers support it beyond 1Password/Bitwarden: changes fast.
- CXP may move past Working Draft at any time; re-check the FIDO download page.
- 1Password Watchtower categories are from its support page as read earlier in 2026; vendors rename categories.

## Real-world references

- [[Password Manager Teardowns]] - how 1Password (Watchtower), Dashlane, NordPass and Bitwarden present generator, health and passkeys.
- [[Postmortems - Security Breaches in Password Managers and Auth]] - Norton 2022 credential stuffing (reuse is the attack the health screen targets); mSecure 2026-11 (users told to change everything: a sorted change list helps).
- [[Standards, RFCs and Specs Every App Developer Meets]] - NIST SP 800-63-4, WebAuthn Level 3, RFC 6238.
- [[Reference Repos - Security and Password Apps]] - KeePassXC (generator, health reports), Bitwarden clients (generator and exposed-password reports).
- NIST SP 800-63B-4 - https://pages.nist.gov/800-63-4/sp800-63b.html
- EFF wordlists for passphrases - https://www.eff.org/dice (from general knowledge, not re-fetched)
- FIDO CXF 1.0 - https://fidoalliance.org/specs/cx/cxf-v1.0-ps-20250814.html

## Sources

Checked 2026-11 unless noted.
- https://pages.nist.gov/800-63-4/sp800-63b/authenticators/ — §3.1.1.2 verifier rules with SHALL/SHOULD wording; §3.2.2 100-attempt limit
- https://haveibeenpwned.com/API/v3 — range API, padding, NTLM mode, no key / no rate limit, typing-pattern warning
- https://fidoalliance.org/download-credential-exchange-specifications/ — CXF PS + errata 2026-03-09, CXP WD 2024-10-03
- https://learn.microsoft.com/en-us/windows/apps/develop/security/third-party — Windows plugin passkey managers
- https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
- https://pages.nist.gov/800-63-4/sp800-63b.html
- https://csrc.nist.gov/pubs/sp/800/63/b/4/final
- https://support.1password.com/watchtower/
- https://www.security.org/password-manager/nordpass/review/
- https://datatracker.ietf.org/doc/html/draft-linuxgemini-otpauth-uri-03
- https://en.wikipedia.org/wiki/Time-based_one-time_password
- https://www.rfc-editor.org/rfc/rfc6238.html
- https://fidoalliance.org/specs/cx/cxf-v1.0-ps-20250814.html
- https://fidoalliance.org/download-credential-exchange-specifications/
- https://techcommunity.microsoft.com/blog/windows-itpro-blog/windows-11-expands-passkey-manager-support/4467572
- https://learn.microsoft.com/en-us/windows/security/identity-protection/passkeys/?tabs=windows

## Related

- [[Breach Checking with HIBP k-Anonymity]] — full breach-check design
- [[TOTP Authenticator Build Guide]] — TOTP code, vectors, parsers
- [[Browser Extension Autofill and Pitfalls]] — autofill and passkey routes
- [[Vault Formats and Import-Export]] — CXF passkey and TOTP fields
- [[Accessibility and UX of Security Apps]] — generator and health UI
- [[Secure Clipboard and Auto-Clear]] — copying generated passwords safely
- [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] — passkey sign-in in web stacks
- [[Auth Protocols OAuth OIDC JWT and Passkeys]] — protocol background
- [[Security Apps MOC]]
