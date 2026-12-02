---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, breach-check, privacy, hibp]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "Design and C# code for checking passwords against Have I Been Pwned's Pwned Passwords range API with k-anonymity (SHA-1 prefix, padding, NTLM mode), bulk vault scans, session caching, an offline dataset option, local blocklists, and the paid email-breach API — with privacy rules and error handling."
use-when: ["adding a 'has this password been breached?' check to a sign-up form, a standalone breach-checker app, an encryption tool's passphrase prompt or a password manager", "scanning a whole vault for breached passwords without leaking them", "building a local password blocklist that meets NIST SP 800-63B-4", "deciding whether to ship email breach monitoring"]
stack: [csharp, dotnet, http]
level: intermediate
---

# Breach Checking with HIBP k-Anonymity

Have I Been Pwned's **Pwned Passwords** service lets an app ask "has this password appeared in a breach?" without sending the password or its full hash. The client sends the first 5 hex characters of the SHA-1 hash and gets back every hash suffix in that bucket; matching happens locally.

The same check fits many apps: the sign-up and change-password forms of a web SaaS (an invoicing or bookings app), a standalone breach-checker or identity-monitor app, the passphrase prompt of a file encryptor or encrypted journal, and a password manager's vault scan (the worked example below).

> [!summary] TL;DR
> - `SHA-1(UTF-8 password)` → uppercase hex → `GET https://api.pwnedpasswords.com/range/{first 5}` with header `Add-Padding: true` → find your 35-char suffix in the `SUFFIX:COUNT` lines (CRLF) → ignore count-0 padding rows.
> - Re-checked 2026-11-27: **free, no API key, no rate limit**, every prefix returns HTTP 200, `?mode=ntlm` gives 27-char NTLM suffixes. The docs advise checking only **after typing finishes**.
> - Make it **opt-in** (or clearly disclosed), dedupe before bulk scans, cache per prefix **in memory for the session only**, never write prefixes to disk, and show "not checked" when offline — never "safe".
> - Email breach search (`breachedaccount`) needs a paid `hibp-api-key` and a user agent; never ship that key in a desktop app.
> - For an offline mode or a NIST-style blocklist, bundle a compact list of common passwords, or let power users download the full hash set with HIBP's downloader.

## Use this note when

- You're building a breach-checker app, a breach check on a sign-up form, or a password manager's "breached" health row.
- You need a blocklist check for unlock passwords, encryption passphrases or sign-ups.

Read instead:
- Where it fits among features: [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].
- Health dashboard UI: [[Accessibility and UX of Security Apps]].
- Server-side password storage rules: [[Backend Services and Auth]].

## 1. How k-anonymity protects the user

```mermaid
sequenceDiagram
    participant App
    participant HIBP as api.pwnedpasswords.com
    App->>App: h = SHA1(password) = 5BAA6 1E4C9B93F3F0682250B6CF8331B7EE68FD8
    App->>HIBP: GET /range/5BAA6  (Add-Padding: true)
    HIBP-->>App: ~800-1000 lines "SUFFIX:COUNT"
    App->>App: look for 1E4C9B93F3F0682250B6CF8331B7EE68FD8 locally
```

- HIBP learns only the 5-character prefix, shared by hundreds of real hashes. With padding, response sizes don't reveal which bucket was asked for either.
- The example hash is SHA-1 of the string `password` (a well-known published example); its count is in the millions.
- Residual leaks: the prefix itself (if the password *is* a known breached one, it's one of the few hundred entries in that bucket — so a strong attacker who sees your prefix can try that short list), timing patterns if you query while the user types, and the fact that a given IP checks passwords at all.

## 2. Reference implementation (C#)

The single-password checker is in [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]]. Here is the bulk version for a vault scan:

Not run — check before use.
```csharp
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;

public sealed class PwnedBulkChecker(HttpClient http)    // HttpClient.Timeout ~10 s, one shared instance
{
    // prefix -> (suffix -> count). Memory only; dropped on lock.
    readonly Dictionary<string, Dictionary<string, int>> _cache = new();

    public void ClearCache() => _cache.Clear();

    /// items: (itemId, password bytes). Returns itemId -> breach count (0 = not found, null = not checked).
    public async Task<Dictionary<string, int?>> ScanAsync(IEnumerable<(string id, byte[] pwUtf8)> items,
        IProgress<(int done, int total)>? progress, CancellationToken ct)
    {
        // 1. Hash once per item, group by full hash so duplicates cost one lookup.
        var byHash = new Dictionary<string, List<string>>();
        foreach (var (id, pw) in items)
        {
            string hex = Convert.ToHexString(SHA1.HashData(pw));      // uppercase
            (byHash.TryGetValue(hex, out var l) ? l : byHash[hex] = new()).Add(id);
        }

        var result = new Dictionary<string, int?>();
        var prefixes = byHash.Keys.Select(h => h[..5]).Distinct().ToList();
        int done = 0;
        foreach (var prefix in prefixes)
        {
            ct.ThrowIfCancellationRequested();
            Dictionary<string, int>? bucket = null;
            try { bucket = await GetBucketAsync(prefix, ct); }
            catch (HttpRequestException) { /* leave as not checked */ }
            catch (TaskCanceledException) when (!ct.IsCancellationRequested) { /* timeout */ }

            foreach (var hash in byHash.Keys.Where(h => h.StartsWith(prefix, StringComparison.Ordinal)))
            {
                int? count = bucket is null ? null : bucket.GetValueOrDefault(hash[5..]);
                foreach (var id in byHash[hash]) result[id] = count;
            }
            progress?.Report((++done, prefixes.Count));
            await Task.Delay(50, ct);                                  // be polite even without a rate limit
        }
        return result;
    }

    async Task<Dictionary<string, int>> GetBucketAsync(string prefix, CancellationToken ct)
    {
        if (_cache.TryGetValue(prefix, out var cached)) return cached;
        using var req = new HttpRequestMessage(HttpMethod.Get, $"https://api.pwnedpasswords.com/range/{prefix}");
        req.Headers.Add("Add-Padding", "true");
        req.Headers.UserAgent.ParseAdd("ExampleApp-PasswordCheck/1.0");   // generic, no user data
        using var res = await http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct);
        res.EnsureSuccessStatusCode();
        if (res.Content.Headers.ContentLength > 1_000_000) throw new InvalidDataException("Unexpected size");

        var bucket = new Dictionary<string, int>(StringComparer.Ordinal);
        using var reader = new StreamReader(await res.Content.ReadAsStreamAsync(ct), Encoding.ASCII);
        int lines = 0;
        while (await reader.ReadLineAsync(ct) is { } line)
        {
            if (++lines > 5_000) throw new InvalidDataException("Too many lines");
            int colon = line.IndexOf(':');
            if (colon != 35) continue;
            if (!int.TryParse(line.AsSpan(36), out int n) || n == 0) continue;   // padding rows have 0
            bucket[line[..35]] = n;
        }
        _cache[prefix] = bucket;
        return bucket;
    }
}
```

Notes:
- Wipe the `pwUtf8` arrays after the scan; the hashes are also sensitive (they can be looked up), so keep them in memory only.
- 5,000 unique passwords means at most 5,000 requests (fewer after prefix grouping). With a 50 ms delay that's a few minutes; run it in the background with progress and cancel on lock.
- Cache only for the session. A persisted cache of prefixes + counts is a fingerprint of the user's passwords.

## 3. When to check

| Moment | Check? | Why |
|---|---|---|
| While the user types a new password | **No** | HIBP docs warn incremental lookups reveal patterns; also wasteful |
| After the generator creates a password | No | Random 20-char passwords won't be in breaches |
| When the user saves a typed password | Yes (if opted in) | Cheap, useful |
| Unlock password or passphrase at setup | Yes (opt-in prompt) | A weak unlock password is the biggest risk for any encrypted app |
| Scheduled vault scan | Optional, e.g. weekly while unlocked | New breaches appear; keep it user-controlled |
| Locked vault | Never | No plaintext available, and shouldn't be |

## 4. Offline options and NIST blocklists

NIST SP 800-63B-4 says verifiers **SHALL** compare the entire password against a blocklist of commonly used, expected or compromised values and require a different password on a hit. For your own app's unlock password or encryption passphrase (and any server you run):

| Option | Size | Pros | Cons |
|---|---|---|---|
| Bundled top-N common passwords (e.g. 100k) as a sorted SHA-1 list or Bloom filter | ~1-2 MB | Works offline, instant | Misses rare breached passwords |
| Context words (app name, user's email local part, vault name, "password", keyboard walks) | tiny | Catches the obvious | Must be maintained |
| HIBP range API | network | Huge coverage | Needs consent, online |
| Full Pwned Passwords download (HIBP's `PwnedPasswordsDownloader` tool, general knowledge) | tens of GB | Fully offline, private | Too big for most users; power-user feature |

Bloom filter sketch: k = 7 hash functions, 10 bits per entry gives roughly a 1% false-positive rate (standard formula, general knowledge). A false positive only means "please choose a different password", which is acceptable.

## 5. Email breach monitoring (paid API)

- `GET https://haveibeenpwned.com/api/v3/breachedaccount/{account}` with header `hibp-api-key` (32 hex characters) and a `User-Agent` (missing UA can return 403). Rate limits depend on your plan (HTTP 429 when exceeded).
- Plans (named in the docs): Core, Pro, High RPM. The k-anonymity variant `breachedAccount/range` needs Pro or higher. Prices are on HIBP's pricing page (not listed in the API docs).
- Never embed the key in a desktop binary; it will be extracted. Run a small proxy on your server that adds the key, rate-limits per user, and stores nothing (or use the range variant so even your proxy doesn't see full addresses).
- Test keys (all zeros) only work with addresses on `hibp-integration-tests.com`.
- Privacy policy: say which emails are sent, to whom, and how often.

## 6. Error handling

| Condition | What to show |
|---|---|
| No network / DNS failure | "Breach check couldn't run (offline). Not checked." |
| HTTP 5xx / 503 (Cloudflare challenge) | "Breach service unavailable. Try later." — back off, don't loop |
| Timeout | Same as offline; keep partial results, mark the rest "not checked" |
| Response > 1 MB or > 5,000 lines | Abort; treat as not checked (something is intercepting) |
| TLS failure | Abort; never disable validation |
| Count > 0 | "Found in N breaches. Change this password on <site>." with a change-password button |

## 7. Wire details, test vectors and edge cases

### 7.1 Known values to unit-test the hashing step

These are standard SHA-1 / MD4 results you can assert in tests without calling the network. Never put a real user password in a test.

| Input (UTF-8 unless stated) | Hash (uppercase hex) | Range prefix | Suffix to look for |
|---|---|---|---|
| `password` (SHA-1) | `5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8` | `5BAA6` | `1E4C9B93F3F0682250B6CF8331B7EE68FD8` (35 chars) |
| `abc` (SHA-1, FIPS 180 example) | `A9993E364706816ABA3E25717850C26C9CD0D89D` | `A9993` | `E364706816ABA3E25717850C26C9CD0D89D` |
| empty string (SHA-1) | `DA39A3EE5E6B4B0D3255BFEF95601890AFD80709` | `DA39A` | never send this: block empty passwords before hashing |
| `password` as UTF-16LE, MD4 (= NTLM) | `8846F7EAEE8FB117AD06BDD830B7586C` | `8846F` with `?mode=ntlm` | `7EAEE8FB117AD06BDD830B7586C` (27 chars) |

A test that hashes `password` and checks the prefix is `5BAA6` catches the two most common bugs: UTF-16 input and lowercase hex.

### 7.2 Response shape

- `Content-Type: text/plain`; one record per line, `SUFFIX:COUNT`, lines end in CRLF. Parse with `ReadLineAsync`, which handles CRLF.
- With `Add-Padding: true` the server adds fake rows with count `0` so every response falls in roughly the same size band (800-1,000 lines). Without padding, an observer of TLS record sizes can guess the bucket.
- Responses are served through Cloudflare and are cacheable. That is what makes "no rate limit" workable; it also means a corporate TLS-inspecting proxy may see the prefix. That still reveals only the prefix.
- About a billion-ish hashes spread over 16^5 = 1,048,576 possible prefixes gives several hundred real suffixes per bucket. The exact corpus size changes as breaches are added (**unverified** current total).

### 7.3 Unicode and stored passwords

- Hash **exactly the bytes the website receives**. For a site password stored in the vault, that is the stored string as UTF-8, with no normalisation, trimming or case change.
- The PMV master password is NFC-normalised before Argon2id (`PmvCrypto.PasswordBytes`). Check the master password using those same NFC bytes, because that is the secret you are protecting.
- Passwords that look identical can differ (`é` as one code point vs `e` + combining accent). A miss on one form doesn't prove the other is clean. For non-ASCII master passwords you may check both the NFC and NFD forms; that sends two prefixes, so only do it with consent.

### 7.4 HttpClient setup

- One long-lived `HttpClient` built on `SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(5) }`, `Timeout = 10 s`. Don't create a client per request (socket exhaustion).
- Leave certificate validation on, and don't pin HIBP's certificate. You don't control their rotation, and a pin failure would just quietly turn the feature off.
- Respect the system proxy (the default). Enterprise users often can't reach the internet any other way.
- Send no cookies, no auth header and a generic user agent. The request should be identical for every user of your app.

### 7.5 Local blocklist as a Bloom filter (sizes)

For `n` entries and a false-positive rate `p`: bits `m = -n·ln(p) / (ln 2)²`, hash functions `k = (m/n)·ln 2`.

| n (common passwords) | p | m (bits) | Size | k |
|---|---|---|---|---|
| 100,000 | 1% | ≈ 958,506 | ≈ 117 KiB | 7 |
| 100,000 | 0.1% | ≈ 1,437,759 | ≈ 176 KiB | 10 |
| 1,000,000 | 1% | ≈ 9,585,059 | ≈ 1.15 MiB | 7 |

Derive the `k` bit positions by double hashing: take SHA-256 of the UTF-8 password, read two 64-bit values `h1`, `h2`, and use `(h1 + i·h2) mod m` for `i = 0..k-1` (Kirsch-Mitzenmacher). Build the filter at compile time from a public common-password list and ship it as an embedded resource; check its SHA-256 at startup so a tampered resource fails closed.

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Security.Cryptography;

public sealed class BloomBlocklist(byte[] bits, int k)
{
    readonly ulong _m = (ulong)bits.Length * 8;

    public bool MightContain(ReadOnlySpan<byte> passwordUtf8)
    {
        Span<byte> h = stackalloc byte[32];
        try
        {
            SHA256.HashData(passwordUtf8, h);
            ulong h1 = BinaryPrimitives.ReadUInt64LittleEndian(h);
            ulong h2 = BinaryPrimitives.ReadUInt64LittleEndian(h[8..]) | 1;   // odd, so steps never collapse
            for (ulong i = 0; i < (ulong)k; i++)
            {
                ulong bit = (h1 + i * h2) % _m;
                if ((bits[bit >> 3] & (1 << (int)(bit & 7))) == 0) return false;
            }
            return true;                          // "probably common": ask for a different password
        }
        finally { CryptographicOperations.ZeroMemory(h); }
    }
}
```

The builder must use exactly the same hashing (and the same lowercase/no-lowercase rule) as the lookup; put both in one class and round-trip test them.

### 7.6 Stronger protocols (for interest)

Li, Pal, Ali, Sullivan, Chatterjee and Ristenpart ("Protocols for Checking Compromised Credentials", ACM CCS 2019) showed that revealing a hash prefix makes guessing attacks noticeably more effective for an attacker who sees the prefix (for example a compromised server or a network observer of an unpadded protocol). They propose frequency-smoothing bucketisation and related designs. For a desktop vault the practical response is the one already in this note: opt-in, check only on save, pad, and don't check the master password repeatedly. A private-set-intersection protocol is overkill for a small product.

## Decision guide

| If… | Then… |
|---|---|
| Offline-first app with privacy-sensitive buyers | Opt-in toggle, off by default, explained in plain words |
| Mainstream consumer app | On by default with a first-run disclosure and easy off switch |
| Server sign-up form | Range API server-side at registration (k-anonymity still applies) + local top-N list |
| Users want email alerts | Paid API through your proxy, opt-in, clear privacy policy |
| No network allowed (enterprise) | Bundled list; optional full offline dataset |

## Checklist

- [ ] Opt-in or disclosed; setting visible on the health screen
- [ ] `Add-Padding: true` on every request
- [ ] Only the 5-char prefix leaves the device; no user data in the user agent
- [ ] Session-only cache; nothing written to disk
- [ ] Dedupe before bulk scan; cancel on lock
- [ ] Offline/failure shows "not checked"
- [ ] Response size and line caps
- [ ] Privacy policy lists HIBP as a recipient of hash prefixes

## Worked example

Goal: add a "Check vault for breached passwords" button to a password manager built on the PMV vault format, plus a blocklist check when the user creates a vault. Everything runs while the vault is unlocked, nothing is written to disk, and the scan stops on lock.

**Step 1 - pull passwords out of the decrypted body without making strings.** After `UnlockWithPassword` and `DecryptBody`, `PmvVault.BodyJson` holds the plaintext JSON (section 3.4 of [[Encrypted Vault Build Walkthrough - Vault v1 Spec]]). `Utf8JsonReader.CopyString(Span<byte>)` unescapes a JSON string straight into a byte buffer, so the passwords never become `string`s.

Not run — check before use.
```csharp
using System.Text.Json;

public static class PmvBreachScan
{
    /// Returns (itemId, UTF-8 password in a pinned buffer). Caller MUST wipe every buffer.
    public static List<(string id, byte[] pw)> ExtractPasswords(ReadOnlySpan<byte> bodyJson)
    {
        var list = new List<(string, byte[])>();
        var r = new Utf8JsonReader(bodyJson, new JsonReaderOptions { MaxDepth = 32 });
        bool inItems = false; string? id = null; byte[]? pw = null;

        while (r.Read())
        {
            if (!inItems)
            {
                // root object = depth 0, its properties = depth 1
                if (r.TokenType == JsonTokenType.PropertyName && r.CurrentDepth == 1 && r.ValueTextEquals("items"u8))
                {
                    r.Read();
                    if (r.TokenType != JsonTokenType.StartArray) throw new InvalidDataException("items is not an array");
                    inItems = true;
                }
                continue;
            }
            switch (r.TokenType)
            {
                case JsonTokenType.EndArray when r.CurrentDepth == 1:
                    inItems = false; break;
                case JsonTokenType.StartObject when r.CurrentDepth == 2:      // one item
                    id = null; pw = null; break;
                case JsonTokenType.PropertyName when r.CurrentDepth == 3:
                    if (r.ValueTextEquals("id"u8)) { r.Read(); id = r.GetString(); }
                    else if (r.ValueTextEquals("password"u8))
                    {
                        r.Read();
                        if (r.TokenType == JsonTokenType.String && r.ValueSpan.Length > 0)
                        {
                            var tmp = PmvCrypto.SecretBuffer(r.ValueSpan.Length);   // escaped length >= unescaped
                            int n = r.CopyString(tmp);
                            pw = PmvCrypto.SecretBuffer(n);
                            tmp.AsSpan(0, n).CopyTo(pw);
                            PmvCrypto.Wipe(tmp);
                        }
                    }
                    else r.Skip();          // skips history[], urls[] etc. (their nested "password" is ignored)
                    break;
                case JsonTokenType.EndObject when r.CurrentDepth == 2:
                    if (id is not null && pw is not null) list.Add((id, pw));
                    else if (pw is not null) PmvCrypto.Wipe(pw);
                    break;
            }
        }
        return list;
    }
}
```

**Step 2 - run the bulk scan off the UI thread and tie it to the lock.** Reuse `PwnedBulkChecker` from section 2. The cancellation token is cancelled by the same code path that calls `PmvVault.Lock()`.

Not run — check before use.
```csharp
public sealed class BreachScanService(PwnedBulkChecker checker)
{
    CancellationTokenSource? _cts;
    public Dictionary<string, int?> Results { get; private set; } = new();   // memory only

    public async Task RunAsync(PmvVault vault, IProgress<(int, int)> progress)
    {
        if (vault.BodyJson is null) throw new InvalidOperationException("Unlock first");
        _cts = new CancellationTokenSource();
        var items = PmvBreachScan.ExtractPasswords(vault.BodyJson);
        try
        {
            Results = await Task.Run(() => checker.ScanAsync(items, progress, _cts.Token));
        }
        catch (OperationCanceledException) { Results = new(); }
        finally { foreach (var (_, pw) in items) PmvCrypto.Wipe(pw); }
    }

    /// Call from the app's OnLocking handler, BEFORE vault.Lock().
    public void OnLock()
    {
        _cts?.Cancel();
        checker.ClearCache();
        Results = new();
    }
}
```

**Step 3 - show results honestly.** `null` means "not checked" (offline, timeout, bad response). Show a grey "Not checked" badge for those, a red "Found in N breaches" badge for counts above zero, and nothing for zero. Never show "Safe". Sort red items by count, highest first, with a "Change on site" button that opens the item's first URL.

**Step 4 - block weak master passwords at vault creation.** Before calling `PmvVault.Create(password, out var kit)`:

Not run — check before use.
```csharp
static async Task<string?> MasterPasswordProblemAsync(string password, BloomBlocklist local,
    PwnedBulkChecker? online, CancellationToken ct)
{
    // 15 matches NIST SP 800-63B-4's single-factor minimum and the copy in the accessibility note.
    // Count code points, not UTF-16 units (NIST counts each Unicode code point as one character).
    if (password.EnumerateRunes().Count() < 15) return "Use at least 15 characters (a passphrase of 4+ words is easiest).";
    var pw = PmvCrypto.PasswordBytes(password);           // the SAME NFC bytes Argon2id will see
    try
    {
        if (local.MightContain(pw)) return "This is a very common password. Choose another.";
        if (online is null) return null;                  // user didn't opt in
        var r = await online.ScanAsync([("master", pw)], null, ct);
        return r["master"] is > 0 ? "This password appears in known data breaches. Choose another." : null;
    }
    finally { PmvCrypto.Wipe(pw); }
}
```

Note `ScanAsync` receives `pw` directly here; the `finally` wipes it after the scan, so don't let the checker keep a reference.

**Step 5 - test it.** With a fake `HttpMessageHandler` that returns a canned body for `5BAA6` (containing the `password` suffix with count `9999` and some padding rows with `0`), assert that: an item with password `password` gets 9999; an item with a random 20-character password gets 0; a handler that throws gives `null`; and after `OnLock()` the cache is empty. Add a test that `ExtractPasswords` ignores `history[].password` and handles escaped JSON (`"päss"` must yield the UTF-8 bytes of `päss`).

## Worked example 2: breached-password check on a web SaaS sign-up (TypeScript)

A different project type: a Node/TypeScript backend (Express, Fastify, Next.js route handler or similar) checks new passwords at sign-up and password change, server-side. The browser sends the password over TLS anyway, so the server is the right place; the k-anonymity request then goes from your server, not the user's browser.

**Policy decisions first:**

| Question | Recommended answer | Why |
|---|---|---|
| Block or warn on a hit? | Block, with a clear reason (NIST SP 800-63B-4 says verifiers SHALL reject blocklisted values) | Breached passwords are what credential-stuffing tries first |
| What if HIBP is down? | **Fail open** for the network check, but still run the local top-N blocklist | Sign-up must not depend on a third party's uptime |
| Check on every login too? | No; optionally re-check at login in the background and prompt a change on the next visit | Login latency and extra prefix traffic |
| Log anything? | Only "breach check: hit / miss / unavailable" counts, never the prefix | A logged prefix plus a user id narrows the password |

Not run — check before use (Node 18+ global `fetch`; `node:crypto`).
```ts
import { createHash } from "node:crypto";

const commonPasswords = new Set<string>(/* load a bundled top-N list at startup, lower-cased */);

export type BreachResult = { status: "breached"; count: number } | { status: "clean" } | { status: "unavailable" };

export async function checkPwned(password: string, timeoutMs = 3000): Promise<BreachResult> {
  const hash = createHash("sha1").update(password, "utf8").digest("hex").toUpperCase();
  const prefix = hash.slice(0, 5), suffix = hash.slice(5);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { "Add-Padding": "true", "User-Agent": "ExampleApp-SignupCheck/1.0" },
      signal: ctrl.signal,
    });
    if (!res.ok) return { status: "unavailable" };
    const body = await res.text();
    if (body.length > 1_000_000) return { status: "unavailable" };
    for (const line of body.split("\r\n")) {
      const [s, c] = line.split(":");
      if (s === suffix) {
        const n = Number.parseInt(c ?? "0", 10);
        return n > 0 ? { status: "breached", count: n } : { status: "clean" };   // count 0 = padding row
      }
    }
    return { status: "clean" };
  } catch {
    return { status: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}

export async function newPasswordProblem(password: string, email: string): Promise<string | null> {
  if ([...password].length < 15) return "Use at least 15 characters. A few random words is easiest.";   // code points
  if ([...password].length > 128) return "Use at most 128 characters.";                               // stops hash-DoS on very long input
  const lower = password.toLowerCase();
  if (commonPasswords.has(lower) || lower.includes(email.split("@")[0].toLowerCase()))
    return "This password is too common or contains your email name. Choose another.";
  const r = await checkPwned(password);
  if (r.status === "breached") return "This password has appeared in a data breach. Choose a different one.";
  return null;   // "unavailable" fails open; the local list already ran
}
```

Then hash the accepted password with Argon2id (OWASP minimum: 19 MiB memory, 2 iterations, parallelism 1; raise memory if the server can afford it) or let a managed auth provider handle storage. See [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] and [[API Security Hardening Checklist]].

Tests: a mocked `fetch` returning a padded body containing the `password` suffix gives `breached`; a mocked network error gives `unavailable` and sign-up still succeeds when the local list passes; a 1,000-character password is rejected before hashing.

## Variant: browser extension or web client

In a browser extension (MV3) or a purely client-side web app, use WebCrypto. Not run — check before use.
```ts
async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}
```

Add `https://api.pwnedpasswords.com/*` to `host_permissions` (MV3) and make the request from the service worker, not the content script: content scripts run inside the page, and a hostile page should not see your request timing or results. See [[Template - Chrome MV3 Extension]].

## Breach checking for other app types

| App | Where the check runs | Notes |
|---|---|---|
| Discord bot (e.g. a `/checkpassword` command) | **Don't build it.** Users would type passwords into Discord, which logs and syncs messages | Offer a link to a local tool or the HIBP site instead; see [[Discord Bot Security, Permissions and Abuse Prevention]] |
| Roblox game | Not applicable: never ask players for passwords | Roblox rules forbid collecting credentials |
| Mobile app sign-up | Server-side, as in worked example 2 | Don't ship HIBP logic only in the client if your server stores passwords |
| CLI admin tool auditing an AD export | NTLM mode (`?mode=ntlm`) or the offline downloaded set | Treat the hash export as highly sensitive; never upload it |
| Password manager / vault | Client-side, opt-in, session cache only (worked example 1) | |

## What great looks like (breach checking)

- [ ] Only a 5-character prefix leaves the device or server, always with `Add-Padding: true`.
- [ ] A local blocklist runs even when the network check is skipped or fails.
- [ ] The UI says "not checked" on any failure, never "safe".
- [ ] The check happens on submit/save, not per keystroke.
- [ ] No prefix, hash or result is persisted or logged with a user id.
- [ ] Length counted in Unicode code points; minimum 15 for single-factor passwords, a sensible maximum (64-128) to bound hashing cost.
- [ ] The privacy policy names HIBP as a recipient of hash prefixes.
- [ ] Unit tests use the known vectors in 7.1 and a mocked HTTP layer; no test hits the real API.

## Common AI mistakes with HIBP

| Mistake | Fix |
|---|---|
| Sending the full SHA-1 to an endpoint that does not exist (`/pwnedpassword/{hash}` is the retired v1/v2 style) | Range API only |
| Lowercase hex comparison | HIBP returns uppercase suffixes |
| Forgetting `Add-Padding` | Always send it |
| Treating a fetch failure as "not breached" | Return a separate "unavailable" state |
| Building a Discord or chat bot that accepts passwords | Never collect passwords in chat |
| Hard-coding the paid `hibp-api-key` in a client | Server proxy only |
| Rejecting passwords for missing symbols (composition rules) | Length + blocklist; NIST forbids composition rules |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Sending the full hash "for speed" | Never; always the range API |
| Checking on every keystroke | Check on save/submit |
| Hashing UTF-16 instead of UTF-8 | `Encoding.UTF8` (HIBP hashes UTF-8 passwords; general knowledge) |
| Lowercase hex compare against uppercase suffixes | `Convert.ToHexString` gives uppercase; compare ordinal |
| Treating padding rows as hits | Skip count 0 |
| Shipping an email API key | Server proxy |
| Persisting results | Memory only |
| Hashing a normalised or trimmed copy of a site password | Hash the stored bytes exactly; only the master password is NFC'd |
| One `HttpClient` per request | One shared client with `PooledConnectionLifetime` |
| Scan keeps running after auto-lock | Cancel the token in the lock handler, then clear the cache |
| Checking the master password on every unlock | Once at creation/change; repeated prefixes from one IP add up |

## Quick reference

| Item | Value |
|---|---|
| Endpoint | `https://api.pwnedpasswords.com/range/{5 hex}` |
| Header | `Add-Padding: true` |
| Response | `SUFFIX:COUNT` per line, CRLF |
| Suffix length | 35 (SHA-1), 27 (NTLM, `?mode=ntlm`) |
| Padded size | 800-1,000 lines |
| Key / rate limit | none / none |
| Email API | `/api/v3/breachedaccount/{account}`, `hibp-api-key`, UA required |

## FAQ

**Does using the range API leak my users' passwords to HIBP?**
No password and no full hash leaves the device, only a 5-character SHA-1 prefix shared by hundreds of hashes. If the password is already a known breached one, the prefix narrows it to that bucket, which is why the check is opt-in and runs only on save (section 1 and 7.6).

**Do I need an API key or to worry about rate limits for Pwned Passwords?**
No key and no rate limit for the range API (checked 2026-11-27). Only the email `breachedaccount` API needs a paid `hibp-api-key`, and that key belongs on your server, not in the app.

**Why SHA-1 when SHA-1 is broken?**
Collision attacks don't matter here; the hash is just a lookup key for a public list. The protection comes from k-anonymity and padding, not from SHA-1's strength.

**Should a count of 1 be treated as breached?**
Yes. Any appearance means the password is in attacker wordlists. Show the count, but change-the-password advice is the same for 1 and 1,000,000.

**Can I cache results between sessions to save requests?**
No. A saved prefix/count cache is a fingerprint of the vault. Cache in memory for the unlocked session and clear it in the lock handler (see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).

**What do I show when the check fails?**
"Not checked" in grey, with a retry. Never "safe" - a network error must not look like a clean result.

**Is the NTLM mode useful for my app?**
Only for tools that audit Windows/Active Directory hashes, which already hold NTLM hashes. A password manager has the plaintext, so use SHA-1 mode.

**How does this meet NIST SP 800-63B-4?**
NIST requires comparing new passwords against a blocklist. The bundled Bloom filter covers the offline case; HIBP adds coverage when online. See [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] for the strength meter that sits next to it.

**Can I sell breach monitoring as a feature?**
Yes, through your own proxy holding the paid key, with a clear privacy policy. See [[Selling a Security App]] and [[Other Security and Privacy App Ideas]].

**Should sign-up fail if HIBP is unreachable?**
No. Fail open for the network check and rely on the local blocklist, so a third-party outage does not stop sign-ups (worked example 2).

**What maximum password length should a server allow?**
At least 64 characters per NIST guidance; many services cap at 128 or 256 to bound hashing cost. Never silently truncate.

**Was the minimum length in the worked example changed?**
Yes (2026-12-01): the master-password check now requires 15 code points, matching NIST SP 800-63B-4's single-factor minimum and the accessibility note's copy. The earlier 12-character check was inconsistent with both.

## Unverified / changes fast

- NIST SP 800-63B-4 final text (published 2025, per secondary sources) for the 15-character single-factor minimum and the 64-character minimum for the allowed maximum; re-read the final document before quoting.
- HIBP plan names and prices change; the docs page didn't list prices.
- The downloader tool's name and dataset size are from general knowledge.
- UTF-8 as the hashing input encoding is from general knowledge (it matches the docs' examples).

## Real-world references

- [[Postmortems - Security Breaches in Password Managers and Auth]] - Norton Password Manager credential stuffing (2022): reused passwords are the attack; breach checks are the defence. Also mSecure (2026-11), where users were told to change everything - a breach scan plus a sorted "change these first" list is the helpful response.
- [[Reference Repos - Security and Password Apps]] - KeePassXC and Bitwarden both ship a HIBP check; compare how they phrase consent and results.
- [[Standards, RFCs and Specs Every App Developer Meets]] - NIST SP 800-63-4 row (blocklist requirement).
- HIBP API v3 docs - https://haveibeenpwned.com/API/v3 (range, padding, NTLM mode, email API).
- Troy Hunt, "Enhancing Pwned Passwords Privacy with Padding" - https://www.troyhunt.com/enhancing-pwned-passwords-privacy-with-padding/ (why `Add-Padding` exists; not re-fetched 2026-11).
- Cloudflare Research, Li et al., "Protocols for Checking Compromised Credentials" (ACM CCS 2019) - https://arxiv.org/abs/1905.13737 (prefix-leak analysis; confirmed via search 2026-11-28).
- HIBP downloader for the offline hash set - https://github.com/HaveIBeenPwned/PwnedPasswordsDownloader (from general knowledge, **unverified** current name/location).

## Sources

- https://arxiv.org/abs/1905.13737 — C3 paper authors, venue and prefix-leak finding (confirmed via search 2026-11-28)
- https://haveibeenpwned.com/API/v3 — range API, padding, NTLM, no key/rate limit, typing-pattern warning, `hibp-api-key`, plans, test keys (checked 2026-11-27)
- https://pages.nist.gov/800-63-4/sp800-63b/authenticators/ — blocklist SHALL, whole-password comparison (checked 2026-11-27)
- https://pages.nist.gov/800-63-4/sp800-63b/passwords — 15-character single-factor minimum, code-point counting (seen via search 2026-12-01; secondary sources agree)
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — Argon2id 19 MiB / t=2 / p=1 minimum (fetched 2026-12-01)

## Related

- [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] — single-password checker and health rules
- [[Accessibility and UX of Security Apps]] — health dashboard UI
- [[Other Security and Privacy App Ideas]] — breach monitor as a product
- [[Selling a Security App]] — privacy policy wording
- [[API Security Hardening Checklist]] — if you run the email proxy
- [[Security Apps MOC]]
