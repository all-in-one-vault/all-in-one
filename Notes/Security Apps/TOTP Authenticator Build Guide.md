---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, security, totp]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "Build TOTP/HOTP in C# or Rust from RFC 4226/6238 with the official test vectors, a strict Base32 decoder, an otpauth:// parser, Google Authenticator migration import, a server-side verifier with replay protection, clock-skew handling and the desktop authenticator UI."
use-when: ["building a standalone Windows authenticator app", "adding TOTP codes to a password manager, notes app or other app", "parsing otpauth:// QR codes or Google Authenticator export QR codes", "verifying TOTP codes on your own server", "writing CI tests for OTP code"]
stack: [csharp, dotnet, rust, xunit]
level: intermediate
---

# TOTP Authenticator Build Guide

How to build TOTP (time-based one-time password) support, either as a standalone Windows authenticator or as a feature inside another app (a password manager, an admin tool, a game launcher's account screen). The guide covers RFC 4226 (HOTP) and RFC 6238 (TOTP) with the official test vectors, Base32, `otpauth://` parsing, Google Authenticator export import, clock problems and the UI.

> [!summary] TL;DR
> - HOTP = HMAC(key, 8-byte big-endian counter) → dynamic truncation → mod 10^digits, left-padded. TOTP = HOTP with counter = floor((unix − T0) / period). Defaults SHA-1 / 30 s / 6 digits.
> - Test against RFC 4226 Appendix D and RFC 6238 Appendix B — and use the **20/32/64-byte seeds** for SHA-1/256/512, or SHA-256/512 tests fail.
> - Parse `otpauth://` leniently (spaces, lowercase, `+`, padding) but validate strictly (secret ≥ 80 bits, digits 6-10, period 1-600, known algorithm). Cap input at 4 KB and fuzz it.
> - Google Authenticator export (`otpauth-migration://`) is an undocumented protobuf: raw secret bytes, enums for algorithm/digits/type, multi-batch. Preview before saving.
> - If you *verify* codes on a server: accept ±1 step, remember the last accepted counter (no replay), rate-limit, constant-time compare.
> - Seeds are as sensitive as passwords: keep them in the encrypted body, offer a separate authenticator vault, and always allow export.

## Use this note when

- You're implementing TOTP display, import or verification.
- You need test vectors and parsers you can trust.

Read instead:
- Product context: [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] and [[Other Security and Privacy App Ideas]].
- Storage of the seeds: [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
- Copying codes safely: [[Secure Clipboard and Auto-Clear]].
- Server-side auth beyond TOTP: [[Auth Protocols OAuth OIDC JWT and Passkeys]].

## 1. How it works in one picture

```mermaid
flowchart LR
    S[Shared secret, Base32 in QR] --> D[Base32 decode -> key bytes]
    T[Unix time now] --> C["counter = floor((now - T0) / period)"]
    C --> M[8-byte big-endian counter]
    D --> H["HMAC-SHA1/256/512(key, counter)"]
    M --> H
    H --> X["Dynamic truncation: offset = last byte & 0x0F, take 4 bytes, clear top bit"]
    X --> R["code = value mod 10^digits, left-pad with zeros"]
```

- **HOTP (RFC 4226)** = HMAC over a counter.
- **TOTP (RFC 6238)** = HOTP where the counter is the number of `period`-second steps since `T0` (usually 0, the Unix epoch).
- Common defaults: SHA-1, 30 s, 6 digits.

## 2. C# implementation (.NET 8/9, BCL only)

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Security.Cryptography;

public enum OtpAlgorithm { Sha1, Sha256, Sha512 }

public static class Otp
{
    /// RFC 4226 HOTP. key = raw secret bytes (already Base32-decoded).
    public static string Hotp(ReadOnlySpan<byte> key, ulong counter, int digits = 6, OtpAlgorithm alg = OtpAlgorithm.Sha1)
    {
        if (digits is < 6 or > 10) throw new ArgumentOutOfRangeException(nameof(digits)); // RFC: >= 6 required
        Span<byte> msg = stackalloc byte[8];
        BinaryPrimitives.WriteUInt64BigEndian(msg, counter);           // counter is big-endian

        Span<byte> mac = stackalloc byte[64];
        int n = alg switch
        {
            OtpAlgorithm.Sha1   => HMACSHA1.HashData(key, msg, mac),     // 20 bytes
            OtpAlgorithm.Sha256 => HMACSHA256.HashData(key, msg, mac),   // 32 bytes
            OtpAlgorithm.Sha512 => HMACSHA512.HashData(key, msg, mac),   // 64 bytes
            _ => throw new ArgumentOutOfRangeException(nameof(alg))
        };

        int offset = mac[n - 1] & 0x0F;                                  // dynamic truncation
        uint bin = ((uint)(mac[offset] & 0x7F) << 24)
                 | ((uint)mac[offset + 1] << 16)
                 | ((uint)mac[offset + 2] << 8)
                 |  (uint)mac[offset + 3];
        CryptographicOperations.ZeroMemory(mac);

        ulong mod = 1; for (int i = 0; i < digits; i++) mod *= 10;
        return (bin % mod).ToString().PadLeft(digits, '0');              // keep leading zeros!
    }

    /// RFC 6238 TOTP.
    public static string Totp(ReadOnlySpan<byte> key, DateTimeOffset now, int period = 30, int digits = 6,
                              OtpAlgorithm alg = OtpAlgorithm.Sha1, long t0 = 0)
    {
        if (period <= 0) throw new ArgumentOutOfRangeException(nameof(period));
        long t = now.ToUnixTimeSeconds() - t0;
        if (t < 0) throw new ArgumentOutOfRangeException(nameof(now), "Clock before T0");
        return Hotp(key, (ulong)(t / period), digits, alg);
    }

    /// Seconds left in the current step - drives the countdown ring.
    public static int SecondsRemaining(DateTimeOffset now, int period = 30) =>
        period - (int)(now.ToUnixTimeSeconds() % period);
}
```

### Base32 (RFC 4648) decoder - be lenient on input, strict on content

Not run — check before use.
```csharp
public static class Base32
{
    const string Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

    public static byte[] Decode(string input)
    {
        // Users paste "jbsw y3dp ehpk 3pxp" with spaces, dashes, lowercase, '=' padding.
        var clean = new System.Text.StringBuilder(input.Length);
        foreach (char ch in input)
        {
            if (ch is ' ' or '-' or '=' or '\t') continue;
            clean.Append(char.ToUpperInvariant(ch));
        }
        var s = clean.ToString();
        var output = new byte[s.Length * 5 / 8];
        int buffer = 0, bits = 0, idx = 0;
        foreach (char ch in s)
        {
            int v = Alphabet.IndexOf(ch);
            if (v < 0) throw new FormatException($"Invalid Base32 character '{ch}'");  // e.g. '0','1','8','9'
            buffer = (buffer << 5) | v; bits += 5;
            if (bits >= 8) { bits -= 8; output[idx++] = (byte)(buffer >> bits); buffer &= (1 << bits) - 1; }
        }
        // Leftover bits must be zero padding; otherwise the string was truncated or mistyped.
        if (buffer != 0) throw new FormatException("Base32 has non-zero trailing bits");
        return output;
    }
}
```

## 3. Test vectors (put these in CI)

### RFC 4226 Appendix D (HOTP, SHA-1, 6 digits)
Secret = ASCII `12345678901234567890` (hex `3132333435363738393031323334353637383930`).

| Counter | HOTP |
|---|---|
| 0 | 755224 |
| 1 | 287082 |
| 2 | 359152 |
| 3 | 969429 |
| 4 | 338314 |
| 5 | 254676 |
| 6 | 287922 |
| 7 | 162583 |
| 8 | 399871 |
| 9 | 520489 |

### RFC 6238 Appendix B (TOTP, 30 s, T0 = 0, **8 digits**)
Seeds: SHA-1 = ASCII `12345678901234567890` (20 bytes). SHA-256 = ASCII `12345678901234567890123456789012` (32 bytes). SHA-512 = ASCII `1234567890` six times followed by `1234` (64 bytes).

Gotcha: **many libraries fail SHA-256/512 because they reuse the 20-byte seed.** The RFC uses a different seed length for each hash. The Appendix B text only shows the SHA-1 seed directly; the SHA-256/512 seeds come from the reference code in Appendix A.

| Unix time | SHA-1 | SHA-256 | SHA-512 |
|---|---|---|---|
| 59 | 94287082 | 46119246 | 90693936 |
| 1111111109 | 07081804 | 68084774 | 25091201 |
| 1111111111 | 14050471 | 67062674 | 99943326 |
| 1234567890 | 89005924 | 91819424 | 93441116 |
| 2000000000 | 69279037 | 90698825 | 38618901 |
| 20000000000 | 65353130 | 77737706 | 47863826 |

The last row is in the year 2603. It checks that your counter is 64-bit, not 32-bit.

Not run — check before use.
```csharp
using System.Text;
using Xunit;

public class OtpVectors
{
    static readonly byte[] S1   = Encoding.ASCII.GetBytes("12345678901234567890");
    static readonly byte[] S256 = Encoding.ASCII.GetBytes("12345678901234567890123456789012");
    static readonly byte[] S512 = Encoding.ASCII.GetBytes(string.Concat(Enumerable.Repeat("1234567890", 6)) + "1234");

    [Theory]
    [InlineData(0, "755224")] [InlineData(1, "287082")] [InlineData(2, "359152")] [InlineData(3, "969429")]
    [InlineData(4, "338314")] [InlineData(5, "254676")] [InlineData(6, "287922")] [InlineData(7, "162583")]
    [InlineData(8, "399871")] [InlineData(9, "520489")]
    public void Rfc4226(ulong c, string expected) => Assert.Equal(expected, Otp.Hotp(S1, c));

    [Theory]
    [InlineData(59L, "94287082", "46119246", "90693936")]
    [InlineData(1111111109L, "07081804", "68084774", "25091201")]
    [InlineData(1111111111L, "14050471", "67062674", "99943326")]
    [InlineData(1234567890L, "89005924", "91819424", "93441116")]
    [InlineData(2000000000L, "69279037", "90698825", "38618901")]
    [InlineData(20000000000L, "65353130", "77737706", "47863826")]
    public void Rfc6238(long t, string sha1, string sha256, string sha512)
    {
        var now = DateTimeOffset.FromUnixTimeSeconds(t);
        Assert.Equal(sha1,   Otp.Totp(S1,   now, 30, 8, OtpAlgorithm.Sha1));
        Assert.Equal(sha256, Otp.Totp(S256, now, 30, 8, OtpAlgorithm.Sha256));
        Assert.Equal(sha512, Otp.Totp(S512, now, 30, 8, OtpAlgorithm.Sha512));
    }

    [Fact] public void Base32RoundTrip() =>
        Assert.Equal(S1, Base32.Decode("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"));   // Base32 of "12345678901234567890"
}
```

## 4. Rust alternative

Not run — check before use.
```toml
[dependencies]
hmac = "0.12"
sha1 = "0.10"
sha2 = "0.10"
```

Not run — check before use.
```rust
use hmac::{Hmac, Mac};
use sha1::Sha1;

/// RFC 4226 HOTP with SHA-1. Generic over the hash if you need SHA-256/512.
fn hotp(key: &[u8], counter: u64, digits: u32) -> String {
    let mut mac = Hmac::<Sha1>::new_from_slice(key).expect("HMAC accepts any key length");
    mac.update(&counter.to_be_bytes());
    let r = mac.finalize().into_bytes();
    let o = (r[r.len() - 1] & 0x0f) as usize;
    let bin = ((r[o] as u32 & 0x7f) << 24) | ((r[o + 1] as u32) << 16) | ((r[o + 2] as u32) << 8) | (r[o + 3] as u32);
    format!("{:0width$}", bin % 10u32.pow(digits), width = digits as usize)
}

fn totp(key: &[u8], unix: u64, period: u64, digits: u32) -> String { hotp(key, unix / period, digits) }

#[test]
fn rfc6238_sha1() { assert_eq!(totp(b"12345678901234567890", 59, 30, 8), "94287082"); }
```

The ready-made crate `totp-rs` (and `Otp.NET` for .NET) exist. Even if you use one, run the vectors above against it.

## 5. Parsing `otpauth://` URIs

The format is a de facto standard (Google's old Key URI wiki). IETF drafts exist, but there is no RFC.

```
otpauth://totp/ACME%20Co:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=ACME%20Co&algorithm=SHA1&digits=6&period=30
otpauth://hotp/Example:bob?secret=...&counter=42
```

Not run — check before use.
```csharp
public sealed record OtpAccount(string Type, string Issuer, string Account, byte[] Secret,
                                OtpAlgorithm Algorithm, int Digits, int Period, ulong Counter);

public static class OtpAuthUri
{
    public static OtpAccount Parse(string uri)
    {
        if (uri.Length > 4096) throw new FormatException("URI too long");                  // QR/import DoS guard
        var u = new Uri(uri);
        if (u.Scheme != "otpauth") throw new FormatException("Not an otpauth URI");
        string type = u.Host.ToLowerInvariant();
        if (type is not ("totp" or "hotp")) throw new FormatException($"Unsupported type '{type}'");

        string label = Uri.UnescapeDataString(u.AbsolutePath.TrimStart('/'));
        string? labelIssuer = null, account = label;
        int colon = label.IndexOf(':');
        if (colon >= 0) { labelIssuer = label[..colon].Trim(); account = label[(colon + 1)..].Trim(); }

        var q = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var part in u.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            int eq = part.IndexOf('=');
            string k = Uri.UnescapeDataString(eq < 0 ? part : part[..eq]);
            string v = eq < 0 ? "" : Uri.UnescapeDataString(part[(eq + 1)..].Replace('+', ' '));
            q.TryAdd(k, v);                                                  // first value wins
        }

        if (!q.TryGetValue("secret", out var secretB32) || secretB32.Length == 0) throw new FormatException("Missing secret");
        var secret = Base32.Decode(secretB32);
        if (secret.Length < 10) throw new FormatException("Secret shorter than 80 bits - refuse or warn");

        string issuer = q.GetValueOrDefault("issuer") ?? labelIssuer ?? "";
        // If label issuer and parameter issuer disagree, prefer the parameter but show both for review.
        var alg = (q.GetValueOrDefault("algorithm") ?? "SHA1").ToUpperInvariant() switch
        {
            "SHA1" => OtpAlgorithm.Sha1, "SHA256" => OtpAlgorithm.Sha256, "SHA512" => OtpAlgorithm.Sha512,
            var other => throw new FormatException($"Unsupported algorithm {other}")
        };
        int digits = int.TryParse(q.GetValueOrDefault("digits"), out var d) ? d : 6;
        int period = int.TryParse(q.GetValueOrDefault("period"), out var p) ? p : 30;
        ulong counter = ulong.TryParse(q.GetValueOrDefault("counter"), out var c) ? c : 0;
        if (digits is < 6 or > 10 || period is < 1 or > 600) throw new FormatException("Digits/period out of range");
        if (type == "hotp" && !q.ContainsKey("counter")) throw new FormatException("HOTP needs a counter");
        return new OtpAccount(type, issuer, account ?? "", secret, alg, digits, period, counter);
    }
}
```

Edge cases from real QR codes:
- The issuer appears in both the label and `issuer=`, sometimes with different values.
- Spaces encoded as `+` instead of `%20`.
- A secret with lowercase letters or `=` padding.
- `digits=8` or `period=60` (some banks, some enterprise IdPs).
- `algorithm=SHA256` that a few apps ignore. Warn users that **some services advertise SHA256 but actually use SHA1**. If codes don't work, let the user try toggling the algorithm (mentioned here from general experience, not a cited source).
- Non-ASCII issuers (emoji, CJK) must survive the round-trip.
- Unknown extra parameters (`image=`, `color=`) should be ignored, not rejected.

## 6. Importing Google Authenticator exports (`otpauth-migration://`)

Google Authenticator's "Transfer accounts → Export" shows QR codes containing `otpauth-migration://offline?data=<base64 protobuf>`. There is **no official public spec**. The community-documented schema (from several open-source parsers) is:

Not run — check before use.
```protobuf
// Community reconstruction - field numbers/enums unverified against Google
message MigrationPayload {
  repeated OtpParameters otp_parameters = 1;
  int32 version = 2; int32 batch_size = 3; int32 batch_index = 4; int32 batch_id = 5;
}
message OtpParameters {
  bytes secret = 1;      // raw bytes, NOT Base32
  string name = 2;       // "issuer:account" or just account
  string issuer = 3;
  Algorithm algorithm = 4;   // 0 unspecified, 1 SHA1, 2 SHA256, 3 SHA512, 4 MD5
  DigitCount digits = 5;     // enum, believed 1 = six, 2 = eight (unverified)
  OtpType type = 6;          // 1 HOTP, 2 TOTP
  int64 counter = 7;
}
```

Implementation tips:
- Use `Google.Protobuf` with this `.proto`, or hand-roll a tiny varint/length-delimited reader. It is about 60 lines, but **fuzz it**, because it parses untrusted QR data.
- `data` is standard Base64, URL-encoded inside the query string (so `+` may arrive as `%2B` or as a space).
- Exports are split into batches (`batch_size`, `batch_index`). Collect all of them and show "3 of 5 scanned".
- MD5 / unspecified algorithm → treat unspecified as SHA1 and refuse MD5 with a message.
- After import, **show a preview list** and let the user untick entries before saving.

## 7. Clock problems and validation windows

| Problem | Symptom | Fix |
|---|---|---|
| PC clock drifts (no NTP, dual boot) | Codes rejected by sites | Compare local time with an HTTPS `Date` header from a well-known host. If the difference is > 15 s, warn "Your clock is N s off" (don't silently correct it) |
| Code shown in the last 2 s of a step | Expires while the user types | Show the next code once < 5 s remain, or show "next" under the current one |
| DST / time zone | None - TOTP uses UTC Unix time | Never use local time |
| Year 2038 | 32-bit time overflow | Use `long`/`u64` (the 20000000000 vector catches this) |
| Building a *verifier* (your own server accepting TOTP) | | Accept ±1 step at most, remember the last accepted counter to prevent replay, rate-limit (RFC 4226 throttling), and compare in constant time (code below) |

### Server-side verifier (if your app or licence server accepts TOTP)

Not run — check before use.
```csharp
using System.Security.Cryptography;
using System.Text;

public sealed class TotpVerifier
{
    public const int Window = 1;          // ±1 step = ±30 s (RFC 6238 §5.2 suggests at most one step back)

    /// Returns the matched counter, or null. Caller persists `lastUsedCounter` per user and rate-limits attempts.
    public static long? Verify(ReadOnlySpan<byte> key, string submitted, DateTimeOffset now, long lastUsedCounter,
                               int period = 30, int digits = 6, OtpAlgorithm alg = OtpAlgorithm.Sha1)
    {
        if (submitted.Length != digits || !submitted.All(char.IsAsciiDigit)) return null;
        long current = now.ToUnixTimeSeconds() / period;
        byte[] sub = Encoding.ASCII.GetBytes(submitted);
        long? match = null;
        for (long c = current - Window; c <= current + Window; c++)
        {
            if (c <= lastUsedCounter) continue;                    // replay: a code is valid once
            byte[] expected = Encoding.ASCII.GetBytes(Otp.Hotp(key, (ulong)c, digits, alg));
            // Check every candidate (no early exit) so timing doesn't reveal which step matched.
            if (CryptographicOperations.FixedTimeEquals(expected, sub) && match is null) match = c;
        }
        return match;
    }
}
```

Rules for verifiers:
- Store `lastUsedCounter` atomically with the login success, so two parallel requests with the same code can't both pass.
- Rate-limit per account and per IP (e.g. 5 failures → growing delay). With 6 digits and a ±1 window, each guess has about 3 in 1,000,000 odds; unlimited guessing breaks that quickly.
- Encrypt seeds at rest on the server (they're shared secrets, not hashes), and show recovery codes at enrolment.
- During enrolment, require one valid code before activating TOTP, so a mistyped seed can't lock the user out.

## 8. Storage and security of seeds

- Seeds are as sensitive as passwords. Store them inside the encrypted vault body, never in a separate plaintext config.
- **Same vault vs separate vault:** keeping TOTP next to the password turns 2FA into "one factor if the vault leaks". Offer a separate "Authenticator" vault with its own unlock (it can reuse the same app and the [[Encrypted Vault Build Walkthrough - Vault v1 Spec|v1 format]]).
- Export: an encrypted export (your format) plus an optional plaintext `otpauth://` list or QR printout, with a clear warning. The Authy lesson: users must always be able to leave ([[Security Mistakes, Incidents and Threat Model]]).
- Copying a code to the clipboard: use the exclusion formats and auto-clear from [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]. The code expires anyway, but clipboard history keeps it.
- Steam Guard codes are a TOTP variant: **5-character** codes drawn from a **26-character alphabet** (`23456789BCDFGHJKMNPQRTVWXY` in community implementations), SHA-1, 30 s, using the truncated value repeatedly divided by 26. This is community-documented, not an RFC, so treat it as optional and **unverified**. (An earlier version of this note said "a 5-character alphabet", which was wrong.)

## 9. Desktop UX (Windows)

- **Scan a QR from the screen.** Capture the screen, or let the user drag a rectangle (much better than asking them to screenshot), then decode with a library such as ZXing.Net (check its current maintenance and licence). Also accept a pasted image and a dropped image file.
- The list shows issuer icon, issuer, account, a large code (grouped `123 456`), a countdown ring, and the next code.
- Click = copy (with toast "Copied - clears in 20 s"). Optionally "type it" via auto-type.
- Search box with focus on `Ctrl+F`; pin favourites; sort by recent use.
- Hide codes until hover/click (privacy mode for screen sharing). Also use `WDA_EXCLUDEFROMCAPTURE` (see the desktop hardening note).
- Tray icon: quick-copy menu for pinned accounts, protected by app lock.
- Accessibility: the countdown must not be colour-only, and screen readers need "Code 123 456, 12 seconds left" announced on demand, not every second. See [[Accessibility and UX of Security Apps]].

## 10. Testing checklist

- [ ] RFC 4226 + RFC 6238 vectors (all three hashes, 8 digits)
- [ ] Leading-zero code (`07081804`) displays with its zero
- [ ] Base32 with spaces, lowercase and padding decodes; `0`, `1`, `8` rejected
- [ ] otpauth parser fuzzed (SharpFuzz / cargo-fuzz); 4 KB length cap
- [ ] Migration import: multi-batch, HOTP entry, MD5 entry, garbage `data`
- [ ] Clock offset warning shows at +60 s
- [ ] Export → re-import round-trip gives identical codes

## Quick reference

| Item | Value |
|---|---|
| HOTP | RFC 4226 (Dec 2005); digits ≥ 6 required |
| TOTP | RFC 6238 (May 2011); T0 = 0, period 30 s default |
| Counter encoding | 8 bytes, big-endian |
| Truncation | offset = last byte & 0x0F; 31-bit value from 4 bytes |
| HMAC output | SHA-1 20 B, SHA-256 32 B, SHA-512 64 B |
| RFC 6238 seeds | 20 B (SHA-1), 32 B (SHA-256), 64 B (SHA-512) ASCII digits |
| Minimum secret | 128 bits per RFC 4226 R6 (160 recommended); this guide refuses < 80 bits as a practical floor for imports |
| Base32 alphabet | `A-Z2-7` (RFC 4648), no `0 1 8 9` |
| otpauth params | `secret` (required), `issuer`, `algorithm`, `digits`, `period`, `counter` (HOTP) |
| Migration URI | `otpauth-migration://offline?data=<base64 protobuf>` |
| Verifier window | ±1 step; one-time use per counter |

## Worked example

Goal: show live TOTP codes for a desktop authenticator whose PMV body holds `"type": "totp"` items with an `"otpauth": "otpauth://..."` field (section 3.4 of [[Encrypted Vault Build Walkthrough - Vault v1 Spec]]; a password manager reads the same URI from a login item's `totp` field), keep the decoded seeds out of long-lived strings, make the countdown testable with a fake clock, warn about clock skew, and, if the authenticator lives inside a password manager, offer a **separate Authenticator vault** for users who don't want 2FA next to passwords.

**Step 1 - a clock you can fake.** .NET 8 added `TimeProvider`; production uses `TimeProvider.System`, tests use `FakeTimeProvider` (package `Microsoft.Extensions.TimeProvider.Testing`).

**Step 2 - an entry that holds the seed in a pinned buffer.**

Not run — check before use.
```csharp
public sealed class TotpEntry : IDisposable
{
    public string ItemId { get; }
    public string Issuer { get; }
    public string Account { get; }
    readonly byte[] _secret;                         // pinned, wiped on Dispose (vault lock)
    readonly OtpAlgorithm _alg; readonly int _digits, _period;

    public TotpEntry(string itemId, OtpAccount a)
    {
        if (a.Type != "totp") throw new NotSupportedException("HOTP items are shown with a 'next code' button instead");
        ItemId = itemId; Issuer = a.Issuer; Account = a.Account;
        _secret = PmvCrypto.SecretBuffer(a.Secret.Length); a.Secret.CopyTo(_secret, 0);
        PmvCrypto.Wipe(a.Secret);                    // the parser's copy
        _alg = a.Algorithm; _digits = a.Digits; _period = a.Period;
    }

    public (string code, string next, int secondsLeft) Now(TimeProvider clock)
    {
        var now = clock.GetUtcNow();
        string code = Otp.Totp(_secret, now, _period, _digits, _alg);
        string next = Otp.Totp(_secret, now.AddSeconds(_period), _period, _digits, _alg);
        return (Group(code), Group(next), Otp.SecondsRemaining(now, _period));
    }

    static string Group(string c) => c.Length switch { 6 => $"{c[..3]} {c[3..]}", 8 => $"{c[..4]} {c[4..]}", _ => c };
    public void Dispose() => PmvCrypto.Wipe(_secret);
}
```

The `otpauth://` URI itself arrives as a `string` from the JSON (unavoidable unless you parse it with `Utf8JsonReader` straight into bytes); parse it once at unlock, build the `TotpEntry`, and drop the string.

**Step 3 - one ticker for all entries, driven by the clock, cancelled on lock.**

Not run — check before use.
```csharp
public sealed class TotpTicker(TimeProvider clock, IReadOnlyList<TotpEntry> entries,
                               Action<IReadOnlyList<(string id, string code, string next, int left)>> publish) : IDisposable
{
    ITimer? _timer;
    public void Start() => _timer = clock.CreateTimer(_ => Tick(), null, TimeSpan.Zero, TimeSpan.FromSeconds(1));
    void Tick() => publish(entries.Select(e => { var (c, n, l) = e.Now(clock); return (e.ItemId, c, n, l); }).ToList());
    public void Dispose() { _timer?.Dispose(); foreach (var e in entries) e.Dispose(); }
}
// VaultSession.Locked += () => ticker.Dispose();   (see the Desktop Hardening worked example)
```

UI rules from section 9 apply: show `next` when `left < 5`, announce "Code 123 456, 12 seconds left" only on focus or a hotkey, and copy through `PmvClipboard.CopySecret` from [[Secure Clipboard and Auto-Clear]].

**Step 4 - clock-skew warning on unlock.** Compare the PC clock with the `Date` header of an HTTPS response from a host you already contact (your update server), at most once per session.

Not run — check before use.
```csharp
static async Task<TimeSpan?> MeasureSkewAsync(HttpClient http, Uri url, TimeProvider clock, CancellationToken ct)
{
    using var req = new HttpRequestMessage(HttpMethod.Head, url);
    var before = clock.GetUtcNow();
    using var res = await http.SendAsync(req, ct);
    var after = clock.GetUtcNow();
    if (res.Headers.Date is not { } server) return null;
    var local = before + (after - before) / 2;                 // midpoint of the round trip
    return local - server;                                     // HTTP Date has 1 s resolution
}
// If |skew| > 15 s: "Your PC clock is 42 s fast. Codes may be rejected. Open Windows time settings?"
```

Don't silently correct codes by the measured skew: if your measurement is wrong you would show wrong codes with no hint why.

**Step 5 - the separate Authenticator vault.** It is just a second PMV file (`authenticator.pmv`) with its own password slot and recovery slot, created with `PmvVault.Create(otherPassword, out kit)`, whose body holds only TOTP items. Offer it at first TOTP import: "Keep 2FA codes in a separate vault (recommended if you store passwords here)". Same parser, same fuzz corpus, same backups.

**Step 6 - tests with the fake clock.**

Not run — check before use.
```csharp
[Fact]
public void Ticker_Uses_Rfc6238_Time()
{
    var clock = new Microsoft.Extensions.Time.Testing.FakeTimeProvider(DateTimeOffset.FromUnixTimeSeconds(59));
    var acct = new OtpAccount("totp", "RFC", "test", "12345678901234567890"u8.ToArray(), OtpAlgorithm.Sha1, 8, 30, 0);
    using var e = new TotpEntry("i1", acct);
    var (code, _, left) = e.Now(clock);
    Assert.Equal("9428 7082", code);          // RFC 6238 Appendix B, grouped
    Assert.Equal(1, left);                    // 59 s -> 1 s left in the step
    clock.Advance(TimeSpan.FromSeconds(1));
    Assert.Equal(30, e.Now(clock).secondsLeft);
}
```

Also test: locking disposes every entry (secret buffers zeroed), and an item with `digits=7` or `period=0` is rejected by the parser before an entry is built.

## 11. Worked example 2: adding TOTP two-factor to a web app (TypeScript server)

A different project type: a SaaS backend (or a Discord bot's web dashboard) that lets users turn on authenticator-app 2FA. This is the **verifier** side; the desktop examples above are the **generator** side. TOTP is phishable (a fake site can relay the code), so offer passkeys too ([[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]]); NIST SP 800-63B-4 does not count OTPs as phishing-resistant.

Not run — check before use (Node 18+, `node:crypto` only; QR rendering via the `qrcode` package).
```ts
import { createHmac, randomBytes, timingSafeEqual, createCipheriv, createDecipheriv } from "node:crypto";

// ---- Base32 (RFC 4648, no padding on output) ----
const ALPH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32Encode(buf: Buffer): string {
  let bits = 0, value = 0, out = "";
  for (const b of buf) { value = (value << 8) | b; bits += 8; while (bits >= 5) { out += ALPH[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += ALPH[(value << (5 - bits)) & 31];
  return out;
}

// ---- HOTP / TOTP (RFC 4226 / 6238), SHA-1, 6 digits, 30 s ----
export function hotp(key: Buffer, counter: bigint, digits = 6): string {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(counter);
  const h = createHmac("sha1", key).update(msg).digest();
  const off = h[h.length - 1] & 0x0f;
  const bin = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return (bin % 10 ** digits).toString().padStart(digits, "0");
}

// ---- Seeds encrypted at rest with a server key (from a KMS or secret manager, never in the repo) ----
const SEED_KEY = Buffer.from(process.env.TOTP_SEED_KEY_B64 ?? "", "base64");     // 32 bytes
function sealSeed(userId: string, seed: Buffer): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", SEED_KEY, iv); c.setAAD(Buffer.from(`totp-seed-v1|${userId}`));
  const ct = Buffer.concat([c.update(seed), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}
function openSeed(userId: string, blob: string): Buffer {
  const b = Buffer.from(blob, "base64");
  const d = createDecipheriv("aes-256-gcm", SEED_KEY, b.subarray(0, 12)); d.setAAD(Buffer.from(`totp-seed-v1|${userId}`));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]);
}

// ---- Enrolment: generate, show once, confirm with a code before activating ----
export function startEnrolment(userId: string, email: string) {
  const seed = randomBytes(20);                                         // 160-bit, RFC 4226 recommendation
  const label = encodeURIComponent(`Example:${email}`);
  const uri = `otpauth://totp/${label}?secret=${base32Encode(seed)}&issuer=Example&algorithm=SHA1&digits=6&period=30`;
  return { pendingSeedBlob: sealSeed(userId, seed), uri };              // store pending blob; render uri as a QR
}

// ---- Verification with ±1 step, replay protection and constant-time compare ----
export function verify(userId: string, seedBlob: string, code: string, lastCounter: bigint, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return null;
  const seed = openSeed(userId, seedBlob);
  const current = BigInt(Math.floor(now / 1000 / 30));
  let matched: bigint | null = null;
  for (let c = current - 1n; c <= current + 1n; c++) {
    if (c <= lastCounter) continue;                                     // each counter usable once
    const ok = timingSafeEqual(Buffer.from(hotp(seed, c)), Buffer.from(code));
    if (ok && matched === null) matched = c;
  }
  seed.fill(0);
  return matched;      // caller: UPDATE ... SET last_counter = matched WHERE user_id = ? AND last_counter < matched
}
```

Production rules for the verifier side:
- **Atomic counter update** (compare-and-set) so two concurrent requests with the same code cannot both pass ([[Security Audit Worked Example]] finding AUTH-01-002).
- **Rate limit** per account and per IP; lock the second step for a while after 5-10 failures and notify the user.
- **Backup codes** at enrolment (hashed, single use; see the backup-code section of [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]]).
- **Re-authenticate** before disabling 2FA or showing a new QR; email the user when 2FA changes.
- The seed QR page sets `Cache-Control: no-store` and is never logged; the pending seed expires after 10-15 minutes if not confirmed.
- Never send seeds or codes through chat (a Discord bot must not DM a QR code for 2FA enrolment; link to the web page instead).
- Test with RFC 6238 vectors (SHA-1 seed `12345678901234567890`) and with a real authenticator app on a phone.

## 12. Mobile generator (Kotlin) for an Android authenticator

Not run — check before use.
```kotlin
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

fun hotp(secret: ByteArray, counter: Long, digits: Int = 6, alg: String = "HmacSHA1"): String {
    val msg = java.nio.ByteBuffer.allocate(8).putLong(counter).array()
    val h = Mac.getInstance(alg).apply { init(SecretKeySpec(secret, alg)) }.doFinal(msg)
    val off = h.last().toInt() and 0x0f
    val bin = ((h[off].toInt() and 0x7f) shl 24) or ((h[off + 1].toInt() and 0xff) shl 16) or
              ((h[off + 2].toInt() and 0xff) shl 8) or (h[off + 3].toInt() and 0xff)
    val mod = Math.pow(10.0, digits.toDouble()).toInt()
    return (bin % mod).toString().padStart(digits, '0')
}

fun totp(secret: ByteArray, nowMillis: Long = System.currentTimeMillis(), period: Int = 30) =
    hotp(secret, nowMillis / 1000 / period)
```

Store seeds encrypted with a Keystore-wrapped key, mark the code screen `FLAG_SECURE`, copy with `EXTRA_IS_SENSITIVE`, and exclude the seed store from backups unless the backup is end-to-end encrypted ([[Mobile and macOS Client Hardening]]). For digit-by-digit screen-reader output, see [[Accessibility and UX of Security Apps]].

## What great looks like (TOTP)

- [ ] RFC 4226 and RFC 6238 vectors (SHA-1/256/512 with the correct seed lengths, 8 digits) pass in CI on every implementation you ship.
- [ ] `otpauth://` and migration parsers are lenient on input, strict on content, size-capped and fuzzed.
- [ ] Seeds are encrypted at rest (vault body on clients; AEAD with a managed key on servers) and never logged.
- [ ] Generators show the next code near the end of a step, warn about clock skew, and copy safely.
- [ ] Verifiers accept ±1 step, enforce one use per counter atomically, rate-limit, and compare in constant time.
- [ ] Export (encrypted and plain `otpauth://`) and import from common apps work; users can always leave.
- [ ] Enrolment confirms one valid code before activation and issues backup codes.

## Common AI mistakes with TOTP

| Mistake | Fix |
|---|---|
| Using SHA-1 test seeds for SHA-256/512 vectors | 20/32/64-byte seeds per RFC 6238 Appendix B |
| Dropping leading zeros (`parseInt` then printing) | Left-pad to the digit count |
| Accepting the same code twice within its window | Store and check the last used counter atomically |
| Comparing codes with `==` | Constant-time compare |
| Storing seeds hashed (they must be readable to verify) or in plaintext | Encrypt with AEAD under a managed key |
| Generating seeds with `Math.random` / `Random` | 20 bytes from the CSPRNG |
| Local time instead of UTC Unix time | Unix seconds |
| Wide windows (±5 steps) "to be friendly" | ±1 step plus a clock-skew warning |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Dropping leading zeros (`7081804`) | `PadLeft(digits, '0')` |
| Reusing the 20-byte seed for SHA-256/512 tests | Use the per-hash seeds |
| 32-bit time or counter | `long` / `u64`; the 20000000000 vector catches it |
| Using local time | Unix UTC seconds only |
| Silently "fixing" the user's clock | Warn with the measured offset; let the user fix Windows time |
| Accepting MD5 or unknown algorithms from migration QR codes | Refuse with a message |
| Rejecting unknown otpauth params | Ignore unknown params |
| Announcing the code every second to screen readers | Announce on focus/demand |
| Codes copied to clipboard history | Exclusion formats + auto-clear |
| Server verifier that accepts the same code twice | Persist last used counter |
| `DateTime.Now` scattered through the code | Inject `TimeProvider`; test with `FakeTimeProvider` |
| Correcting codes by a measured clock offset | Warn and let the user fix Windows time |
| Seeds kept as `string` in view models | Pinned `byte[]` in a disposable entry, wiped on lock |
| 6-digit codes on your own server with no attempt limit | Rate-limit per account and per IP; the Dashlane 2026 brute force targeted exactly this kind of code |

## Feature ideas to reuse

- The HOTP core doubles as a generator for your own app's "verify new device" codes.
- Screen-region QR scanner: Wi-Fi QR import, crypto addresses, pairing codes for your browser extension.
- The clock-skew detector is useful in any app that relies on time (licence checks, sync).
- The batched import with preview pattern works for any bulk import (CSV, KDBX).

## FAQ

**Is storing TOTP seeds in the password vault a bad idea?**
It turns two factors into one if the vault is stolen and cracked. It is still far better than no 2FA, and convenient; offer the separate Authenticator vault (worked example, step 5) and let the user choose.

**Why do my SHA-256 test vectors fail?**
Almost always the seed: RFC 6238 uses a 32-byte seed for SHA-256 and a 64-byte seed for SHA-512, not the 20-byte one.

**Which time source should the app use?**
UTC Unix seconds from the system clock, through `TimeProvider`. Measure skew against an HTTPS `Date` header and warn above 15 s; don't use local time.

**Should I support HOTP?**
Yes for import compatibility (some hardware tokens and old services), shown with a "next code" button that increments and saves the counter. TOTP is what nearly every site uses.

**How wide should a server's verification window be?**
±1 step (±30 s) at most, one use per counter, plus per-account and per-IP rate limits. Each extra step adds guessing odds.

**Can I import from Google Authenticator?**
Yes, via its export QR codes (`otpauth-migration://`), using the community-documented protobuf. Preview before saving and fuzz the parser ([[Fuzzing the Vault Parser]]).

**How do I let users leave your app?**
Export to an encrypted PMV file, to an `otpauth://` list or QR printout with a warning, and to CXF where supported ([[Vault Formats and Import-Export]]).

**Are Steam Guard codes the same as TOTP?**
Same HMAC-SHA1 30-second core, different final encoding (5 characters from a 26-character alphabet). Community-documented and **unverified**; treat it as optional.

**Should a new web app offer TOTP or passkeys?**
Both, with passkeys first: TOTP is widely understood but phishable; passkeys are phishing-resistant. Keep backup codes for either.

**How should a server store TOTP seeds?**
Encrypted with an AEAD key held in a KMS or secret manager, bound to the user id in the associated data (worked example 2). Hashing is not possible because the server must recompute codes.

**Can a Discord bot handle 2FA enrolment?**
Not safely inside Discord: message history would keep the seed. Send users to a web page for enrolment.

## Unverified / changes fast

- The `qrcode` npm package API and Node `timingSafeEqual` length rules (it throws on different lengths; inputs here are always 6 bytes after the regex check).

- `FakeTimeProvider` namespace (`Microsoft.Extensions.Time.Testing`) and `TimeProvider.CreateTimer` usage: from .NET 8 docs as recalled; check before use.
- Google Authenticator migration protobuf field numbers and enum values: community reconstruction only.
- Steam Guard alphabet and algorithm: community-documented.
- "Some services advertise SHA256 but use SHA1": general experience, not a cited source.
- ZXing.Net maintenance and licence: check before shipping.
- `otpauth://` remains a de facto format; IETF drafts had not become an RFC when this note was written (not re-checked 2026-11).

## Real-world references

- [[Reference Repos - Security and Password Apps]] - Group 5: Aegis (vault format, importers), 2FAS (`parsers/` and `truetime/` clock-drift module), Ente Auth.
- [[Standards, RFCs and Specs Every App Developer Meets]] - RFC 6238 and RFC 4226 rows (defaults, vectors).
- [[Postmortems - Security Breaches in Password Managers and Auth]] - Twilio/Authy 2022 and 2024 (phone-number enumeration, lock-in), Dashlane 2026 (6-digit codes brute-forced on device registration), Uber 2022 (MFA fatigue: push is weaker than codes or keys).
- RFC 6238 - https://www.rfc-editor.org/rfc/rfc6238.html ; RFC 4226 - https://www.rfc-editor.org/rfc/rfc4226.html
- Aegis vault format - https://github.com/beemdevelopment/Aegis/blob/master/docs/vault.md
- FIDO CXF 1.0 (TOTP credential type for export) - https://fidoalliance.org/specs/cx/cxf-v1.0-ps-20250814.html

## Sources

Checked 2026-11 unless noted (RFC text is stable).
- https://www.rfc-editor.org/rfc/rfc4226.html
- https://www.rfc-editor.org/rfc/rfc6238.html
- https://datatracker.ietf.org/doc/html/draft-linuxgemini-otpauth-uri-03
- https://en.wikipedia.org/wiki/Time-based_one-time_password
- https://cdn.jsdelivr.net/npm/otpauth-migration-parser@0.1.1/otpauth-migration.proto
- https://world.pages.gitlab.gnome.org/Authenticator/authenticator/backup/google/protobuf/struct.MigrationPayload.html
- https://fidoalliance.org/specs/cx/cxf-v1.0-ps-20250814.html — CXF `totp` credential fields

## Related

- [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] — where TOTP sits among features
- [[Other Security and Privacy App Ideas]] — the standalone authenticator product
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — storing seeds in the vault body
- [[Secure Clipboard and Auto-Clear]] — copying codes
- [[Vault Formats and Import-Export]] — TOTP fields in KDBX, Bitwarden, CXF
- [[Crypto Libraries - Don't Roll Your Own]] — HMAC APIs and other vectors
- [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] — where TOTP sits in a web sign-in flow
- [[Mobile and macOS Client Hardening]] — storing seeds on phones
- [[Security Apps MOC]]
