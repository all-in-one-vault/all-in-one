---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, cryptography, libraries]
source: claude-chat
cssclasses: [sec-security]
type: reference
summary: "Which crypto library to use per stack (.NET BCL incl. .NET 10 ML-KEM and AES-KWP, NSec, Geralt, Konscious, RustCrypto, libsodium, WebCrypto), real NSec code, RFC test vectors for CI, and the limits of memory wiping in .NET."
use-when: ["picking a crypto library for a .NET, Rust, Go, JS or Python app", "writing NSec Argon2id or XChaCha20-Poly1305 code", "adding RFC test vectors to CI", "reviewing code for crypto misuse", "checking what .NET 10 added (ML-KEM, AES key wrap)"]
stack: [csharp, dotnet, nsec, libsodium, rust, javascript, python, go]
level: intermediate
---

# Crypto Libraries - Don't Roll Your Own

OWASP's Cryptographic Storage cheat sheet answers "should I write my own algorithm?" with "Don't do this." The same goes for your own *constructions*, meaning primitives combined in a new way. Pick a high-level, misuse-resistant API and use it as documented.

> [!summary] TL;DR
> - **.NET 8/9/10 BCL** gives you `AesGcm`, `ChaCha20Poly1305`, `HKDF`, PBKDF2, `RandomNumberGenerator`, `FixedTimeEquals`, `ZeroMemory`; .NET 10 adds **`MLKem`** (FIPS 203, where the OS supports it) and **AES key wrap with padding**. The BCL still has **no Argon2 and no XChaCha20**.
> - **NSec 26.4.0** is the practical libsodium binding: Argon2id (p = 1 only), XChaCha20-Poly1305, AEGIS, Ed25519, X25519, keys in libsodium memory.
> - **Sodium.Core** is in maintenance mode — don't start new code on it. **Geralt** (.NET 10+) adds X-Wing/ML-KEM-768. **Konscious** is a pure-managed Argon2 with p > 1, secret and AD, useful for cross-checks.
> - Rust: RustCrypto (`argon2`, `chacha20poly1305`, `aes-gcm`, `hkdf`, `zeroize`). JS: WebCrypto + a WASM Argon2. Python: `cryptography`, `argon2-cffi`, `PyNaCl`.
> - Put RFC 5869 (HKDF), RFC 9106 (Argon2id), RFC 4226/6238 (OTP) vectors and a differential Argon2 test in CI. Compare MACs with `FixedTimeEquals`, never `==`.
> - Memory wiping in .NET is best effort: `ZeroMemory` works on buffers you own, but strings, GC copies, `ArrayPool` and page files can still hold secrets.

## Use this note when

- You are choosing libraries for any app that stores secrets.
- You need working NSec code or CI test vectors.
- You are reviewing someone's crypto code for misuse.

Read instead:
- Why these primitives (key hierarchy, shown on a password manager but valid for any encrypted app): [[Password Manager Architecture]].
- The full build using these picks (an encrypted vault file for notes, authenticator seeds or passwords): [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
- Post-quantum APIs in depth: [[Post-Quantum Crypto for App Developers]].
- Stack choice in general: [[Choosing an App Stack]].

## .NET options, verified (Nov 2026)

| Library | Version / date | Targets | What you get | Caveats |
|---|---|---|---|---|
| **System.Security.Cryptography** (BCL) | ships with .NET 8/9 | all | `AesGcm`, `ChaCha20Poly1305`, `HKDF`, `Rfc2898DeriveBytes.Pbkdf2`, `RandomNumberGenerator` (incl. `GetString`/`GetItems` in .NET 8), `CryptographicOperations.ZeroMemory`/`FixedTimeEquals`, `ECDiffieHellman`, `HMACSHA*.HashData`, `ProtectedData` (DPAPI, Windows, separate package) | **No Argon2, no XChaCha20, no secretstream** |
| **BCL additions in .NET 10** (GA Nov 2025) | ships with .NET 10 | Windows with CNG PQC support (Windows 11 24H2/25H2, Server 2025 after updates), Linux with OpenSSL ≥ 3.5; **not macOS** in .NET 10 | `MLKem` (ML-KEM-512/768/1024), `MLDsa`, `SlhDsa`, `CompositeMLDsa`; AES Key Wrap with Padding (RFC 5649) via `Aes.EncryptKeyWrapPadded`/`DecryptKeyWrapPadded` | `MLKem` type isn't `[Experimental]` but some methods are; `MLDsa`, `SlhDsa`, `CompositeMLDsa` are `[Experimental]` (SYSLIB5006). Always check `IsSupported` |
| **NSec.Cryptography** | **26.4.0** (30 Apr 2026), MIT | net9.0 | Argon2id + scrypt (`PasswordBasedKeyDerivationAlgorithm`), AEADs `XChaCha20Poly1305`, `ChaCha20Poly1305`, `Aes256Gcm`, `Aegis128L`, `Aegis256`, Ed25519/Ed25519ph signatures, X25519, keys in libsodium-managed memory that `Dispose()` erases | **Argon2id `DegreeOfParallelism` must be 1** ("any value other than 1 is not supported at this time"). Depends on `libsodium` ≥1.0.22 <1.0.23 (native DLL) |
| **Sodium.Core** (libsodium-core) | 1.4.1 (30 Apr 2026) | net9.0, netstandard2.0/2.1 | Thin libsodium wrapper | libsodium.org lists it as **maintenance mode**, and its README points to other bindings. Avoid for new code |
| **Geralt** | maintained (README badge) | **.NET 10+** | libsodium-based, Monocypher-inspired: (X)ChaCha20-Poly1305, AEGIS, Argon2id, BLAKE2b, X25519, Ed25519, X-Wing + ML-KEM-768 | Requires .NET 10; check the API docs for secretstream-style streaming |
| **Konscious.Security.Cryptography.Argon2** | 1.3.1 (Jun 2024), MIT | net46, netstandard1.3, net6/8 | Pure managed Argon2id with **p > 1, secret (pepper) and associated data** | Slower than native; useful as a second implementation for cross-checks and to run the RFC 9106 vector |
| BouncyCastle.Cryptography | (not checked) | | Huge toolbox | Large API surface; easy to misuse |

libsodium's own bindings page also lists BetterCallSodium, ASodium and SpaceWizards.Sodium for .NET; they have not been evaluated here.

### Decision guide (.NET)

```mermaid
flowchart TD
    A{Need Argon2id?} -->|No - PBKDF2 600k is acceptable / FIPS| B[BCL only: Pbkdf2 + AesGcm + HKDF]
    A -->|Yes| C{Target .NET 10+?}
    C -->|Yes| D[NSec or Geralt]
    C -->|No, .NET 9| E[NSec 26.4.0]
    E --> F{Need p above 1 or Argon2 secret/AD?}
    F -->|Yes| G[Konscious for the KDF, NSec/BCL for AEAD]
    F -->|No| H[NSec for everything]
```

## Library picks by stack

| Stack | Library | Use for | Notes |
|---|---|---|---|
| Any (C, bindings everywhere) | **libsodium** | `crypto_pwhash` (Argon2id), `crypto_aead_xchacha20poly1305_ietf_*`, `crypto_secretstream_*` (files), `crypto_box`/`crypto_kx` (X25519), secure memory | Easiest to get right; preferred AEAD is XChaCha20-Poly1305 |
| .NET | see the table above | | |
| Rust | **RustCrypto** crates: `argon2`, `aes-gcm`, `chacha20poly1305` (incl. `XChaCha20Poly1305`; 0.11.0 published Jun 2026 with API changes, so 0.10 is still widely used), `hkdf`, `sha2`, `hmac`, `zeroize`; `rand` with the OS RNG | Pure Rust, audited parts | Bitwarden had Cure53 review its RustCrypto usage in 2025 (per its compliance page) |
| Rust (alt) | `ring`, `orion`; libsodium via `libsodium-sys-stable`, `alkali`, `sodoken` (listed by libsodium.org) | | `sodiumoxide` is unmaintained, so avoid it |
| Go | `golang.org/x/crypto/argon2`, `chacha20poly1305`, `crypto/aes` + `cipher.NewGCM`, `crypto/rand`, `crypto/hkdf` | | |
| JS/Web | **WebCrypto** (`SubtleCrypto`: AES-GCM, HKDF, PBKDF2, ECDH, Ed25519 in modern browsers) + `libsodium.js` or `hash-wasm` for Argon2 | Browser extensions | WebCrypto has no Argon2 |
| Python | `cryptography` (AESGCM, ChaCha20Poly1305, HKDF), `argon2-cffi`, `PyNaCl`, `secrets` | Tools, scripts, test-vector generation | |
| KDBX | KeePassLib (.NET), `keepass` crate (Rust), `pykeepass` (Python) | Import/export | Check KDBX4 + Argon2 support |
| TOTP | Write it (about 20 lines of HMAC), or `Otp.NET` / `totp-rs` | | RFC 6238 test vectors are the spec ([[TOTP Authenticator Build Guide]]) |

## Real NSec code (replaces the old pseudocode)

The previous version of this note had a Sodium.Core pseudocode sketch. Here it is with **verified NSec API names** (from nsec.rocks API docs):

Not run — check before use.
```csharp
using System.Security.Cryptography;
using NSec.Cryptography;

byte[] pw = System.Text.Encoding.UTF8.GetBytes(password.Normalize(System.Text.NormalizationForm.FormC));
byte[] salt = RandomNumberGenerator.GetBytes(16);       // libsodium's Argon2id needs exactly 16 bytes

// 1. Argon2id -> raw 32-byte KEK. MemorySize is KiB; p must be 1 in NSec.
var kdf = PasswordBasedKeyDerivationAlgorithm.Argon2id(
    new Argon2Parameters { MemorySize = 65_536, NumberOfPasses = 3, DegreeOfParallelism = 1 });
byte[] kek = GC.AllocateArray<byte>(32, pinned: true);
kdf.DeriveBytes(pw, salt, kek);                         // (password, salt, Span<byte>) overload
CryptographicOperations.ZeroMemory(pw);

// 2. XChaCha20-Poly1305 with associated data.
var aead = AeadAlgorithm.XChaCha20Poly1305;             // KeySize 32, NonceSize 24, TagSize 16
using var key = Key.Import(aead, kek, KeyBlobFormat.RawSymmetricKey);
CryptographicOperations.ZeroMemory(kek);

byte[] nonce = RandomNumberGenerator.GetBytes(aead.NonceSize);
byte[] ad = "myapp-v1|vault-id-here"u8.ToArray();
byte[] ct = aead.Encrypt(key, nonce, ad, plaintext);     // returns ciphertext || tag
byte[]? back = aead.Decrypt(key, nonce, ad, ct);         // null on wrong key / tampering
```

Facts behind it (from the NSec docs):
- `Encrypt(Key, nonce, associatedData, plaintext)` returns a `byte[]`.
- `Decrypt` returns `byte[]?` (null on failure). The span overload returns a `bool`.
- `Key` is `IDisposable`, and `Dispose` securely erases the key.
- `KeyBlobFormat.RawSymmetricKey` exists but NSec marks it "not recommended"; NSec's own format is `NSecSymmetricKey`. Raw is fine when *you* define the file format and wipe the bytes.
- The string overloads of `DeriveBytes` use the string's in-memory representation, which may differ across platforms. NSec advises encoding to bytes yourself, as above.
- KDF calls can take a long time and a lot of memory. NSec warns to guard against denial of service, so bounds-check params from files.

### ML-KEM in the .NET 10 BCL (shape of the API)

Not run — check before use.
```csharp
using System.Security.Cryptography;

// Requires .NET 10 and an OS with PQC support; returns false elsewhere (e.g. macOS, older Windows builds).
if (!MLKem.IsSupported) { /* fall back to X25519-only, or Geralt's X-Wing */ return; }

// Recipient: generate a key pair and publish the encapsulation (public) key.
using MLKem recipient = MLKem.GenerateKey(MLKemAlgorithm.MLKem768);
string publicPem = recipient.ExportSubjectPublicKeyInfoPem();   // shown in Microsoft's .NET 10 docs

// Sender: import the public key and encapsulate -> (ciphertext to send, 32-byte shared secret).
// Method names below are my best understanding of the .NET 10 API (ImportFromPem, Encapsulate,
// Decapsulate) - verify against https://learn.microsoft.com/dotnet/api/system.security.cryptography.mlkem
using MLKem sender = MLKem.ImportFromPem(publicPem);
sender.Encapsulate(out byte[] kemCiphertext, out byte[] sharedSecret);

// Recipient: decapsulate to get the same shared secret.
byte[] same = recipient.Decapsulate(kemCiphertext);

// Never use the shared secret directly as a data key: run it (ideally together with an X25519 secret,
// i.e. a hybrid) through HKDF with a context label, then use the result to wrap a random item key.
```

Use it only inside a **hybrid** (X25519 + ML-KEM) until you have a reviewed construction; see [[Post-Quantum Crypto for App Developers]].

## Memory wiping in .NET: what actually works

| Technique | Works? | Limits |
|---|---|---|
| `CryptographicOperations.ZeroMemory(span)` | Yes, on buffers you own; the JIT won't optimise it away | Only that buffer; earlier copies survive |
| `GC.AllocateArray<byte>(n, pinned: true)` | Stops the GC moving (and so copying) the array | Doesn't stop paging to disk |
| `stackalloc` + wipe before return | Yes for small secrets | Stack frames get reused, so wipe in `finally` |
| `ArrayPool<byte>.Shared.Rent` | **Risky** | `Return(buf)` doesn't clear by default; pass `clearArray: true` or don't pool secrets |
| `string` | **Can't be wiped** (immutable, interned, copied by the GC) | Keep lifetime short; never store secrets in fields |
| `SecureString` | Don't use for new code (Microsoft DE0001) | Must become plaintext to be used |
| `VirtualLock` on a pinned buffer (P/Invoke) | Keeps pages out of the page file | Limited by the process working-set quota; hibernation still writes RAM |
| NSec `Key` / libsodium `sodium_malloc` | Guard pages, mlock where possible, erased on `Dispose()` | Only for data the library owns |
| `Span` slicing over a secret | Fine | Slices don't copy, but `ToArray()` does |

Rule: a "wipe" is defence in depth against casual dumps, not a guarantee. Full-disk encryption (BitLocker) covers the page file and hibernation file. More in [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

## Rules of thumb

- **High-level first:** prefer `secretstream`/`secretbox`-style APIs over assembling cipher + MAC yourself.
- **Constant-time comparisons** for MACs and tokens: `CryptographicOperations.FixedTimeEquals`, `sodium_memcmp`.
- **Test vectors:** run RFC 9106 Argon2, RFC 6238 TOTP and RFC 5869 HKDF in unit tests (values below).
- **Pin and audit dependencies**, and subscribe to security advisories ([[Secure Auto-Update and Supply-Chain Safety]]).
- **Don't invent** password "peppering", custom key-stretching loops, or your own file-chunking MAC scheme unless a cryptographer reviews it. Copying an existing reviewed design (age's STREAM, libsodium secretstream) is OK.
- **Plan for post-quantum:** symmetric crypto (AES-256, ChaCha20) is fine. RSA/ECC sharing keys will eventually need hybrid ML-KEM (OWASP note; Geralt already exposes X-Wing/ML-KEM-768).

## Test vectors you can paste into CI

### HKDF-SHA256 (RFC 5869, Test Case 1)

Not run — check before use.
```csharp
[Fact]
public void Hkdf_Rfc5869_Case1()
{
    byte[] ikm  = Enumerable.Repeat((byte)0x0b, 22).ToArray();
    byte[] salt = Convert.FromHexString("000102030405060708090a0b0c");
    byte[] info = Convert.FromHexString("f0f1f2f3f4f5f6f7f8f9");
    byte[] prk  = HKDF.Extract(HashAlgorithmName.SHA256, ikm, salt);
    Assert.Equal("077709362C2E32DF0DDC3F0DC47BBA6390B6C73BB50F9C3122EC844AD7C2B3E5", Convert.ToHexString(prk));
    byte[] okm  = HKDF.DeriveKey(HashAlgorithmName.SHA256, ikm, 42, salt, info);
    Assert.Equal("3CB25F25FAACD57A90434F64D0362F2A2D2D0A90CF1A5A4C5DB02D56ECC4C5BF34007208D5B887185865",
                 Convert.ToHexString(okm));
}
```

### Argon2id (RFC 9106 §5.3)
Parameters: version 0x13, **m = 32 KiB, t = 3, p = 4**, tag 32 bytes, password = 32 × `0x01`, salt = 16 × `0x02`, **secret = 8 × `0x03`, associated data = 12 × `0x04`**.

Expected tag:
```
0d 64 0d f5 8d 78 76 6c 08 c0 37 a3 4a 8b 53 c9 d0 1e f0 45 2d 75 b6 5e b5 25 20 e9 6b 01 e6 59
```

Gotcha: libsodium's `crypto_pwhash` (and so NSec) exposes **neither secret nor AD, and NSec only does p = 1**, so you **can't run this vector through NSec**. Strategy:
1. Run the RFC vector on an implementation that supports p=4 + secret + AD (Konscious, or RustCrypto `argon2` with `Argon2::new_with_secret`; both from general knowledge, so check their APIs).
2. Then **differential test**: for 50 random (password, salt) pairs with p=1, no secret/AD, assert NSec output == that implementation's output.
3. Commit a few NSec outputs as fixed known-answer values so a libsodium upgrade can't silently change results.

Not run — check before use.
```csharp
// Untested sketch - Konscious property names from memory; verify against its README.
var a = new Konscious.Security.Cryptography.Argon2id(Enumerable.Repeat((byte)1, 32).ToArray())
{
    Salt = Enumerable.Repeat((byte)2, 16).ToArray(),
    KnownSecret = Enumerable.Repeat((byte)3, 8).ToArray(),
    AssociatedData = Enumerable.Repeat((byte)4, 12).ToArray(),
    DegreeOfParallelism = 4, Iterations = 3, MemorySize = 32
};
Assert.Equal("0D640DF58D78766C08C037A34A8B53C9D01EF0452D75B65EB52520E96B01E659", Convert.ToHexString(a.GetBytes(32)));
```

### TOTP / HOTP
See [[TOTP Authenticator Build Guide]] for the RFC 4226 and RFC 6238 tables and an xUnit class.

### AEAD
- Round-trip and tamper tests: flip every bit of the ciphertext, tag, nonce and AD, and each flip must fail.
- Cross-implementation: encrypt with NSec, decrypt with RustCrypto or Python `PyNaCl`, and the reverse. Project Wycheproof (Google/C2SP test vectors for many primitives) is the standard source of edge-case vectors (name from general knowledge).

## Common misuse patterns (and the fix)

| Misuse | Why it's bad | Fix |
|---|---|---|
| `new Random()` for keys or nonces | Predictable | `RandomNumberGenerator` |
| AES-GCM with a counter nonce stored in settings | Restore a backup → nonce reuse | Random nonce, or XChaCha |
| Same key for encryption and HMAC | Cross-protocol attacks | HKDF with different `info` |
| `SHA256(password)` as a key | Billions of guesses/sec on GPUs | Argon2id |
| Catching `CryptographicException` and continuing | Silently accepts tampered data | Treat as a fatal "can't open" |
| Comparing tags with `==` / `SequenceEqual` | Timing leak | `FixedTimeEquals` |
| Using `Aes.Create()` (CBC default) | No integrity | `AesGcm` |
| Base64 "encryption" of config | Not encryption | DPAPI or the vault |

## Quick reference: primitive sizes and APIs

| Primitive | Key | Nonce / salt | Output / tag | .NET API | libsodium / NSec | RustCrypto |
|---|---|---|---|---|---|---|
| Argon2id | password | salt 16 B | 32 B | none in BCL | `crypto_pwhash` / `PasswordBasedKeyDerivationAlgorithm.Argon2id` | `argon2::Argon2` |
| PBKDF2-HMAC-SHA256 | password | salt ≥ 16 B | 32 B | `Rfc2898DeriveBytes.Pbkdf2` | — | `pbkdf2` |
| HKDF-SHA256 | IKM | salt (optional), info | ≤ 255×32 B | `HKDF.DeriveKey` / `Extract` / `Expand` | `crypto_kdf_hkdf_sha256_*` | `hkdf::Hkdf` |
| AES-256-GCM | 32 B | 12 B | tag 16 B | `AesGcm` | `crypto_aead_aes256gcm_*` (CPU-dependent) / `Aes256Gcm` | `aes-gcm` |
| ChaCha20-Poly1305 | 32 B | 12 B | tag 16 B | `ChaCha20Poly1305` (check `IsSupported`) | `crypto_aead_chacha20poly1305_ietf_*` | `chacha20poly1305` |
| XChaCha20-Poly1305 | 32 B | 24 B | tag 16 B | none | `crypto_aead_xchacha20poly1305_ietf_*` / `XChaCha20Poly1305` | `XChaCha20Poly1305` |
| AES-KWP | 16-32 B KEK | none | input + 8 B (padded) | `Aes.EncryptKeyWrapPadded` (.NET 10) | — | `aes-kw` |
| Ed25519 | 32 B seed | — | sig 64 B | none in BCL | `crypto_sign_*` / `SignatureAlgorithm.Ed25519` | `ed25519-dalek` |
| X25519 | 32 B | — | shared 32 B | none in BCL (use ECDH P-256 instead) | `crypto_scalarmult` / `KeyAgreementAlgorithm.X25519` | `x25519-dalek` |
| ML-KEM-768 | dk 2400 B, ek 1184 B | — | ct 1088 B, shared 32 B | `MLKem` (.NET 10) | — (Geralt: X-Wing) | `ml-kem` |
| HMAC-SHA256 | any (32 B typical) | — | 32 B | `HMACSHA256.HashData` | `crypto_auth_hmacsha256` | `hmac` |
| CSPRNG | — | — | any | `RandomNumberGenerator.Fill/GetBytes/GetInt32/GetString` | `randombytes_buf` | `rand::rngs::OsRng` |

ML-KEM sizes are from FIPS 203 (general knowledge); the other sizes are fixed by the RFCs.

## Error cases to handle

| Error | Where | Correct handling |
|---|---|---|
| `AuthenticationTagMismatchException` | `AesGcm`/`ChaCha20Poly1305.Decrypt` | Treat as "wrong key or tampered"; zero the output buffer; never show partial plaintext |
| `Decrypt` returns `null` / `false` | NSec | Same as above |
| `CryptographicException` during Argon2id | NSec (memory allocation refused) | Explain "not enough memory for this vault's security settings"; offer re-wrap with lower params on a stronger device |
| `PlatformNotSupportedException` | `ChaCha20Poly1305`, `AesGcm` on some platforms, `ProtectedData` off Windows, `MLKem` | Check `IsSupported` at startup; fail closed with a clear message |
| `DllNotFoundException` (libsodium) | NSec on a trimmed or single-file publish | Test the published build; include the native runtime asset |
| Wrong output length | HKDF, Argon2 | Validate lengths before calling; a length mismatch is a bug, not user error |

## More vectors and edge cases worth testing

| What | Vector / rule | Where from |
|---|---|---|
| ChaCha20-Poly1305 AEAD | RFC 8439 §2.8.2: key `80 81 … 9f`, nonce `07 00 00 00 40 41 42 43 44 45 46 47`, AAD `50 51 52 53 c0 c1 c2 c3 c4 c5 c6 c7`, the RFC's 114-byte plaintext; expected tag `1a e1 0b 59 4f 09 e2 6a 7e 90 2e cb d0 60 06 91` | RFC 8439 (tag from memory, **check the RFC** before committing; load the plaintext from the RFC text into a fixture file) |
| HMAC-SHA256 | RFC 4231 Test Case 1: key = 20 × `0x0b`, data = ASCII `Hi There`, MAC `b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7` | RFC 4231 |
| SHA-256 | `abc` → `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad` | FIPS 180-4 example |
| PBKDF2-HMAC-SHA256 | RFC 7914 §11: P = `passwd`, S = `salt`, c = 1, dkLen = 64 → starts `55ac046e56e3089fec1691c22544b605` | RFC 7914 (first 16 bytes from memory; **verify**) |
| Empty inputs | AEAD with empty plaintext must return a 16-byte tag and decrypt to empty; HKDF with empty salt must equal HKDF with a salt of HashLen zero bytes | RFC 5869 §2.2 |
| Output length | `HKDF.DeriveKey` above 255 × 32 = 8,160 bytes throws | RFC 5869 limit |
| Nonce length | Wrong nonce size must throw `ArgumentException` (BCL) or fail in NSec - never truncate or pad silently | API contract |
| Argon2id minimums | libsodium enforces t ≥ 1 and m ≥ 8 KiB; your parser should enforce your own higher floor (PMV: m ≥ 19,456 KiB, t ≥ 2) | libsodium docs, PMV spec |

Wycheproof adds hundreds of edge cases per primitive (bad tags, modified nonces, edge key values). Load its JSON files in a data-driven test rather than copying cases by hand.

## Worked example

Goal: put the PMV crypto wrapper (`PmvCrypto` in [[Encrypted Vault Build Walkthrough - Vault v1 Spec]]) under a CI test project that would catch a broken libsodium upgrade, a units bug, or a constant-time regression, and publish a "crypto inventory" for your security page. The same project shape works for a file encryptor's or authenticator's crypto wrapper.

**Step 1 - test project setup.**

Not run — check before use.
```xml
<!-- tests/Pmv.Crypto.Tests/Pmv.Crypto.Tests.csproj -->
<PropertyGroup>
  <TargetFramework>net9.0-windows10.0.19041.0</TargetFramework>
  <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
</PropertyGroup>
<ItemGroup>
  <PackageReference Include="xunit" Version="2.*" />                       <!-- pin exact versions in your repo -->
  <PackageReference Include="Konscious.Security.Cryptography.Argon2" Version="1.3.1" />
  <ProjectReference Include="..\..\src\Pmv.Core\Pmv.Core.csproj" />
</ItemGroup>
```

**Step 2 - known-answer tests through the wrapper, not around it.** Testing `HKDF` directly proves the BCL works; testing `PmvCrypto.DeriveRecoveryKek` proves *your* parameter order is right.

Not run — check before use.
```csharp
public class PmvCryptoKatTests
{
    [Fact]
    public void RecoveryKek_IsHkdfSha256_WithVaultIdAsSalt()
    {
        // Same inputs as RFC 5869 TC1, but through the wrapper: ikm = recovery key, salt = vault id, info = "pmv1-recovery".
        byte[] rk = Enumerable.Repeat((byte)0x0b, 32).ToArray();
        byte[] vaultId = Convert.FromHexString("000102030405060708090A0B0C0D0E0F");
        var kek = new byte[32];
        PmvCrypto.DeriveRecoveryKek(rk, vaultId, kek);
        byte[] expected = HKDF.DeriveKey(HashAlgorithmName.SHA256, rk, 32, vaultId, "pmv1-recovery"u8.ToArray());
        Assert.Equal(expected, kek);       // guards against salt/info swapped in the wrapper
    }

    [Fact]
    public void Argon2id_NSec_Matches_Konscious_For_P1()
    {
        var rng = new Random(12345);      // test-only determinism; never for real keys
        for (int i = 0; i < 20; i++)
        {
            var pw = new byte[rng.Next(1, 64)]; rng.NextBytes(pw);
            var salt = new byte[16]; rng.NextBytes(salt);
            var a = new byte[32];
            PmvCrypto.DeriveArgon2id(pw, salt, mKiB: 19_456, t: 2, a);
            var k = new Konscious.Security.Cryptography.Argon2id(pw)
                { Salt = salt, DegreeOfParallelism = 1, Iterations = 2, MemorySize = 19_456 };
            Assert.Equal(k.GetBytes(32), a);   // a mismatch usually means KiB vs bytes somewhere
        }
    }

    [Fact]
    public void Argon2id_FixedKat_DoesNotDrift()
    {
        // Generate once with the current NSec, review, then commit the hex. A libsodium upgrade must not change it.
        var kek = new byte[32];
        PmvCrypto.DeriveArgon2id("test-only-password-1"u8, new byte[16], 19_456, 2, kek);
        Assert.Equal("REPLACE_WITH_COMMITTED_HEX", Convert.ToHexString(kek));
    }
}
```

**Step 3 - tamper loop for `Seal`/`Open`.** Every single-bit change of ciphertext, tag, nonce, AD or key must make `Open` return false.

Not run — check before use.
```csharp
[Fact]
public void Open_Fails_On_Any_Bit_Flip()
{
    var key = RandomNumberGenerator.GetBytes(32);
    var nonce = RandomNumberGenerator.GetBytes(24);
    var ad = "PMV-test-ad"u8.ToArray();
    var ct = PmvCrypto.Seal(key, nonce, ad, "hello vault"u8);
    var pt = new byte[ct.Length - 16];
    Assert.True(PmvCrypto.Open(key, nonce, ad, ct, pt));

    foreach (var target in new[] { ct, nonce, ad, key })
        for (int i = 0; i < target.Length * 8; i++)
        {
            target[i / 8] ^= (byte)(1 << (i % 8));
            Assert.False(PmvCrypto.Open(key, nonce, ad, ct, pt));
            target[i / 8] ^= (byte)(1 << (i % 8));               // restore
        }
}
```

**Step 4 - grep gate for misuse** (fails the build if any of these appear in `src/`): `new Random(`, `Aes.Create(`, `SequenceEqual(` near `tag`/`mac`, `ArrayPool<byte>.Shared` in crypto folders, `SecureString`, `DeriveBytes(string`. See [[Security Code Review Checklist - Apps That Hold Secrets]] for the full pattern list.

**Step 5 - generate the crypto inventory from the lock file.** One small console step in CI writes `docs/crypto-inventory.md` from `packages.lock.json`, so the security page always lists the real versions.

Not run — check before use.
```csharp
using System.Text.Json;

var doc = JsonDocument.Parse(File.ReadAllText("src/Pmv.Core/packages.lock.json"));
var wanted = new[] { "NSec.Cryptography", "libsodium" };
var lines = new List<string> { "| Package | Resolved version | Used for |", "|---|---|---|" };
foreach (var fw in doc.RootElement.GetProperty("dependencies").EnumerateObject())
    foreach (var pkg in fw.Value.EnumerateObject().Where(p => wanted.Contains(p.Name)))
        lines.Add($"| {pkg.Name} | {pkg.Value.GetProperty("resolved").GetString()} | " +
                  (pkg.Name == "libsodium" ? "native Argon2id, XChaCha20-Poly1305" : "managed binding") + " |");
lines.Add("| .NET BCL | " + Environment.Version + " | HKDF-SHA256, PBKDF2-SHA256, RNG |");
File.WriteAllLines("docs/crypto-inventory.md", lines.Distinct());
```

**Step 6 - run the published build, not just tests.** `dotnet publish -c Release -r win-x64 --self-contained` and then open the fixture vault with the published EXE. That catches the `DllNotFoundException` case (native libsodium missing after trimming or single-file packing) that unit tests never see.

## Current parameters (checked 2026-12-01)

| Use | Recommendation | Source |
|---|---|---|
| **Server-side password hashing** (web app, SaaS, bot dashboard) | Argon2id, minimum **m = 19 MiB (19,456 KiB), t = 2, p = 1**; equivalent alternatives m = 46 MiB/t = 1, 12 MiB/t = 3, 9 MiB/t = 4, 7 MiB/t = 5 (all p = 1) | OWASP Password Storage Cheat Sheet (fetched 2026-12-01) |
| Server hashing, no Argon2 available | scrypt N = 2^17, r = 8, p = 1 (128 MiB); PBKDF2-HMAC-SHA256 **600,000**, PBKDF2-HMAC-SHA512 220,000 (FIPS contexts); bcrypt cost ≥ 10 for legacy only, with its **72-byte** input limit | OWASP (same) |
| **Vault / file-encryption KDF** on a user's device | Argon2id far above the server minimum: 64-256 MiB, t = 3, benchmarked to ~0.5-1 s; RFC 9106's "second recommended option" is m = 64 MiB, t = 3, p = 4 (NSec supports p = 1 only, so raise t instead) | RFC 9106 §4; [[Password Manager Architecture]] |
| AEAD for data at rest | XChaCha20-Poly1305 (24-byte random nonces, safe for many messages per key) or AES-256-GCM (12-byte nonces: random nonces only up to about 2^32 messages per key) | libsodium docs, NIST SP 800-38D |
| Streaming / large files | libsodium `crypto_secretstream_xchacha20poly1305` or age STREAM (64 KiB chunks, last-chunk flag) | libsodium docs, age spec |
| Key derivation from a high-entropy key | HKDF-SHA256 with distinct `info` labels per purpose | RFC 5869 |
| Signatures | Ed25519 | RFC 8032 |
| Key agreement | X25519; hybrid X25519 + ML-KEM-768 for long-lived wraps | RFC 7748, FIPS 203 |
| Random | OS CSPRNG only | OWASP |
| Salt | 16 bytes random per password/vault | RFC 9106 |

Library version notes (seen via search 2026-12-01): **libsodium 1.0.22** is the current stable line and adds a post-quantum KEM and SHA-3 functions; **1.0.21** included a security fix for `crypto_core_ed25519_is_valid_point()`. An earlier check recorded NSec 26.4.0 as depending on libsodium `≥1.0.22 <1.0.23` (see the table above); the upstream 1.0.22 release makes that plausible, but the NuGet dependency tab was not re-confirmed. Keep native libsodium up to date through the binding's package rather than shipping your own DLL.

## WebCrypto and JavaScript in practice

WebCrypto (`crypto.subtle`) is available in all modern browsers, Node (`globalThis.crypto`), Deno, Bun and Cloudflare Workers. It is the right base for web apps, browser extensions and Electron/Tauri front ends.

| Need | WebCrypto | Add-on library |
|---|---|---|
| AEAD | AES-GCM (12-byte IV, 128-bit tag) | XChaCha20-Poly1305: `libsodium-wrappers`, `@noble/ciphers` |
| Password KDF | PBKDF2 only (use ≥ 600,000 iterations with SHA-256) | Argon2id: `hash-wasm`, `argon2-browser`, `libsodium-wrappers-sumo` (`crypto_pwhash`) |
| Key agreement | ECDH P-256; X25519 in current browsers (versions **unverified**: feature-detect) | `@noble/curves` |
| Signatures | ECDSA P-256; Ed25519 in current browsers (feature-detect) | `@noble/ed25519` |
| Key storage | Non-extractable `CryptoKey` objects can be stored in IndexedDB (structured clone) | — |
| Random | `crypto.getRandomValues` | — |

Rules: mark keys `extractable: false` unless you must export them; never put keys in `localStorage`; XSS can still *use* a non-extractable key, so a strict CSP matters as much as the crypto; feature-detect newer algorithms and fall back to an audited library (the `@noble/*` libraries have published audits, per their READMEs, **unverified** for the latest versions).

## Worked example 2: client-side encrypted notes in a browser app (TypeScript, Argon2id + AES-GCM)

A different project type: a web app or MV3 extension that stores notes encrypted on the server (or in `chrome.storage`), keyed from a user passphrase. Argon2id via `hash-wasm` (WASM), encryption via WebCrypto AES-GCM with a random data key wrapped by the passphrase key (the same key hierarchy as the desktop vault).

Not run — check before use (`hash-wasm` `argon2id` options as documented in its README; **verify** names and units).
```ts
import { argon2id } from "hash-wasm";

const enc = new TextEncoder();
type Wrapped = { v: 1; kdf: { m: number; t: number; p: number; salt: string }; iv: string; wrappedKey: string };
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function kekFromPassphrase(pass: string, salt: Uint8Array, m = 65536, t = 3, p = 1): Promise<CryptoKey> {
  if (m < 19456 || m > 1048576 || t < 2 || t > 10 || p !== 1) throw new Error("KDF parameters out of range");  // bound stored params
  const raw = await argon2id({
    password: pass.normalize("NFC"), salt, parallelism: p, iterations: t,
    memorySize: m,              // KiB in hash-wasm (verify)
    hashLength: 32, outputType: "binary",
  }) as Uint8Array;
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["wrapKey", "unwrapKey"]);
  raw.fill(0);
  return key;
}

export async function createVault(pass: string): Promise<{ dataKey: CryptoKey; header: Wrapped }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const kek = await kekFromPassphrase(pass, salt);
  const dataKey = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const wrapped = new Uint8Array(await crypto.subtle.wrapKey("raw", dataKey, kek,
    { name: "AES-GCM", iv, additionalData: enc.encode("notes-vault-v1") }));
  return { dataKey, header: { v: 1, kdf: { m: 65536, t: 3, p: 1, salt: b64(salt) }, iv: b64(iv), wrappedKey: b64(wrapped) } };
}

export async function unlock(pass: string, h: Wrapped): Promise<CryptoKey> {
  const kek = await kekFromPassphrase(pass, unb64(h.kdf.salt), h.kdf.m, h.kdf.t, h.kdf.p);
  // unwrapKey throws on a wrong passphrase or a tampered header; show one generic message.
  return crypto.subtle.unwrapKey("raw", unb64(h.wrappedKey), kek,
    { name: "AES-GCM", iv: unb64(h.iv), additionalData: enc.encode("notes-vault-v1") },
    { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);              // non-extractable after unlock
}

export async function encryptNote(dataKey: CryptoKey, noteId: string, text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: enc.encode(`note-v1|${noteId}`) }, dataKey, enc.encode(text)));
  return { iv: b64(iv), ct: b64(ct) };                                  // AD binds the ciphertext to its note id
}
```

Why these choices: the data key is random, so changing the passphrase only rewraps 32 bytes; stored KDF parameters are bounds-checked before use (a hostile server cannot make the browser allocate 4 GiB); each note's ciphertext is bound to its id, so a server cannot swap notes; AES-GCM with random 12-byte IVs is fine because one user's note count is far below 2^32 per key. For sharing notes between users, see [[Secure Sharing and Emergency Access]].

Tests: wrong passphrase rejected; header with `m = 4194304` rejected before hashing; swapping two notes' ciphertexts fails to decrypt; round trip across a page reload with the header from storage.

## Server-side snippets for common stacks

Not run — check before use.
```python
# Python web app or Discord bot dashboard: argon2-cffi PasswordHasher (Argon2id by default).
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

ph = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)   # OWASP minimum; raise memory if you can

def hash_password(pw: str) -> str:
    return ph.hash(pw)                                    # encoded string includes params and salt

def verify_password(stored: str, pw: str) -> tuple[bool, str | None]:
    try:
        ph.verify(stored, pw)
    except VerifyMismatchError:
        return False, None
    return True, (ph.hash(pw) if ph.check_needs_rehash(stored) else None)   # upgrade params on login
```

```ts
// Node: verify an HMAC-signed webhook (Stripe-, GitHub- or your own style) in constant time.
import { createHmac, timingSafeEqual } from "node:crypto";
export function verifyWebhook(rawBody: Buffer, header: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const given = Buffer.from(header.replace(/^sha256=/, ""), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
```

Roblox note: Luau has no vetted cryptography library exposed to games and no CSPRNG for scripts. Don't implement encryption or signatures in Luau to protect anything of value. Keep secrets server-side (outside Roblox when they must be secret), use Roblox's Secrets store for HTTP keys, and let Roblox's own platform handle player authentication and purchases ([[Common Roblox Exploits and How to Stop Them]]).

## How to judge a crypto library

| Signal | Good sign | Red flag |
|---|---|---|
| Maintenance | Releases in the last 12 months, security advisories handled | Archived repo, "unmaintained" banner (e.g. `sodiumoxide`) |
| Review | Public audit or wide use by security products | "Our own cipher" or unexplained constructions |
| API shape | Misuse-resistant (AEAD with nonce handling, high-level boxes) | Raw block-cipher modes, padding options |
| Test vectors | Runs Wycheproof / RFC vectors in CI | No tests for edge cases |
| Constant time | Documented, uses native implementations | Pure JS/managed big-integer math for ECC |
| Dependency footprint | Small, pinned | Pulls many transitive packages |

## What great looks like (crypto choices)

- [ ] Every primitive comes from a library in the "Library picks by stack" table; nothing hand-rolled beyond documented compositions (HKDF labels, AD layout).
- [ ] Parameters match the "Current parameters" table and are stored with the data so they can be upgraded.
- [ ] Nonces are random (or a proven-unique counter with a single writer); AES-GCM key usage stays far below 2^32 encryptions.
- [ ] Known-answer vectors (RFC 5869, 9106, 8439, 4231, 6238) and cross-implementation tests run in CI.
- [ ] Secrets live in owned buffers, are wiped after use, and never reach logs, strings or `ToString`.
- [ ] Library versions are pinned and monitored for advisories (libsodium, NSec, RustCrypto, `cryptography`).
- [ ] The design doc lists each primitive, library, version and parameter.

## Common AI mistakes with crypto libraries

| Mistake | Fix |
|---|---|
| Recommending `crypto-js` or `aes-js` for new web code | WebCrypto, `libsodium-wrappers` or `@noble/ciphers` |
| `createCipheriv("aes-256-cbc")` with a key from `sha256(password)` | Argon2id/PBKDF2 → AEAD (AES-GCM) |
| Reusing the IV "because it's random once at startup" | New random IV per encryption |
| bcrypt for passwords longer than 72 bytes without pre-handling | Argon2id, or document the 72-byte limit |
| Suggesting `Sodium.Core` or `sodiumoxide` for new projects | NSec/Geralt (.NET), RustCrypto or maintained libsodium bindings (Rust) |
| Using `Math.random()` or `random` in Python for keys, salts or tokens | `crypto.getRandomValues`, `secrets` |
| Claiming WebCrypto supports Argon2 or XChaCha20 | It does not; use WASM or a library |
| Running Argon2id with parallelism > 1 through NSec | NSec supports p = 1 only; raise passes instead |

## Pitfalls

- Reaching for `Aes.Create()` (CBC, no integrity) because it's the first thing IntelliSense offers. Use `AesGcm`.
- Calling NSec's string overload of `DeriveBytes`. Encode the password to UTF-8 bytes yourself after NFC normalisation.
- Assuming NSec can open Argon2id files made with p = 4 elsewhere. It can't; detect and explain, or use another implementation.
- Mixing units: NSec `MemorySize` is KiB; libsodium C `memlimit` is bytes; KeePass stores bytes.
- Pooling secret buffers with `ArrayPool` and returning them uncleared.
- Using a library's "easy" API that silently picks a different algorithm on another platform (e.g. AES-GCM only when the CPU has AES-NI). Pick the algorithm explicitly and store it in the file.
- Upgrading a crypto dependency without re-running the fixed known-answer tests.
- Using `sodiumoxide` (Rust) or Sodium.Core (.NET) for new code; both are effectively legacy.

## Key takeaways

- On .NET 9, **NSec** is the practical libsodium binding: Argon2id (p=1) + XChaCha20-Poly1305 + Ed25519. The BCL covers AES-GCM, ChaCha20-Poly1305, PBKDF2 and HKDF, but not Argon2 or XChaCha.
- .NET 10 adds ML-KEM and AES key wrap to the BCL; still no Argon2.
- Sodium.Core is in maintenance mode, so don't start new code on it.
- Use library defaults, RFC test vectors, differential tests and constant-time comparisons.
- Your product's edge is UX and trust, not novel crypto.

## Feature ideas to reuse

- A tiny internal "CryptoBox" wrapper (encrypt/decrypt/derive/wipe) shared across all your apps, so every future app gets the same reviewed code. The `PmvCrypto` class in the walkthrough is a starting point.
- A CI job that runs RFC vectors and the differential Argon2 test on every build.
- A "crypto inventory" page in your docs (which library, which version, which primitive) that is auto-generated from the lock file.

## FAQ

**Can I build PMV on the BCL alone?**
Only if you accept PBKDF2 (600,000+ iterations) instead of Argon2id and AES-256-GCM instead of XChaCha20-Poly1305. The BCL still has neither Argon2 nor XChaCha20 in .NET 10, which is why the PMV spec uses NSec.

**NSec or Geralt?**
NSec on .NET 9; either on .NET 10. NSec has the longer track record; Geralt adds X-Wing/ML-KEM-768 if you want post-quantum sharing without relying on OS support ([[Post-Quantum Crypto for App Developers]]).

**Why can't NSec open a KeePassXC vault made with Argon2id p = 4?**
NSec only supports `DegreeOfParallelism = 1`. Use Konscious (pure managed, p > 1) for that importer path; see [[Vault Formats and Import-Export]].

**How do I know an upgrade of NSec/libsodium didn't change results?**
Commit fixed known-answer values produced by the current version (worked example, step 2) and the RFC vectors; any drift fails CI.

**Is `ChaCha20Poly1305` in the BCL available everywhere?**
No. It depends on the OS crypto provider; check `ChaCha20Poly1305.IsSupported` at startup and fail closed with a clear message.

**Is `SecureString` still useful?**
No for new code (Microsoft DE0001). Use pinned `byte[]`/`char[]` buffers with `ZeroMemory`, and keep string lifetimes short; see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

**Should I add a pepper to Argon2id?**
Not in a local vault: there's nowhere safe to keep it that the attacker with the file doesn't also get. A device key mixed via HKDF (1Password-style Secret Key) is the reviewed version of that idea; see [[Password Manager Architecture]].

**What counts as "rolling my own"?**
Inventing a primitive, or combining primitives in a new way (custom MAC-then-encrypt, home-made chunking, bespoke KDF loops). Using a documented construction like age STREAM, libsodium secretstream or HPKE is fine.

**What should a web app use for password hashing in 2026?**
Argon2id with at least 19 MiB memory, 2 iterations, parallelism 1 (OWASP), raised as far as your servers allow, with rehash-on-login when you raise it. Or use a managed auth provider.

**Can a browser app do Argon2id?**
Yes, through WASM (`hash-wasm`, `libsodium-wrappers-sumo`); WebCrypto itself only offers PBKDF2 (worked example 2).

**Is there any crypto I should do in a Roblox game?**
No for protecting value or secrets. Use server authority and Roblox's platform features instead.

## Unverified / changes fast

- `hash-wasm` option names and memory units; `@noble/*` audit status for current versions; browser versions for WebCrypto X25519/Ed25519.
- libsodium 1.0.22 PQ KEM details (construction, function names): seen in the ChangeLog via search only.

- `MLKem.ImportFromPem`, `Encapsulate` and `Decapsulate` were confirmed on the API reference on 2026-11-28 (see [[Post-Quantum Crypto for App Developers]] section 7); the line below is kept for history.
- The RFC 8439 tag and RFC 7914 PBKDF2 prefix in "More vectors" are from memory; check them against the RFC text before committing.
- NSec 26.4.0 is still the newest release on nuget.org (checked 2026-11); its exact libsodium dependency range (`≥1.0.22 <1.0.23` per the earlier check) was **not re-confirmed** this month. The newest standalone `libsodium` NuGet package a search showed was 1.0.20.1, which conflicts, so check the package's dependency tab before pinning.
- The `MLKem` method names `ImportFromPem`, `Encapsulate`, `Decapsulate` in the sketch above are **unverified** against the API reference; `GenerateKey`, `MLKemAlgorithm.MLKem768`, `ExportSubjectPublicKeyInfoPem` and `IsSupported` come from Microsoft's .NET 10 page.
- Which `MLKem` methods are `[Experimental]` changes between servicing releases.
- Windows PQC availability (Windows 11 24H2/25H2, Server 2025) depends on cumulative updates; check `IsSupported` at runtime.
- Konscious property names and RustCrypto `Argon2::new_with_secret` are from memory.
- Project Wycheproof's current home (Google vs C2SP) is from general knowledge.

## Real-world references

- [[Reference Repos - Security and Password Apps]] - libsodium, NSec, age and rage (Group 2), with licences; Bitwarden's 2025 RustCrypto review on its audits page.
- [[Postmortems - Supply Chain and Update Failures]] - xz-utils (CVE-2024-3094): prefer well-staffed crypto and compression libraries, pin them, and build from reviewed source.
- [[Postmortems - Security Breaches in Password Managers and Auth]] - LastPass's low legacy PBKDF2 iterations: the cost of not upgrading KDF parameters.
- [[Standards, RFCs and Specs Every App Developer Meets]] - RFC 9106, 5869, 8439, 5116 and FIPS 203 rows.
- OWASP Cryptographic Storage Cheat Sheet - https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
- Project Wycheproof test vectors - https://github.com/C2SP/wycheproof (location from general knowledge, **unverified**)
- RFC 4231 (HMAC-SHA256 vectors) - https://www.rfc-editor.org/rfc/rfc4231 ; RFC 8439 - https://www.rfc-editor.org/rfc/rfc8439

## Sources

Checked 2026-11 unless noted.
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — Argon2id/scrypt/bcrypt/PBKDF2 parameters (fetched 2026-12-01)
- https://raw.githubusercontent.com/jedisct1/libsodium/master/ChangeLog — 1.0.21 security fix, 1.0.22 PQ KEM + SHA-3 (via search 2026-12-01)
- https://www.rfc-editor.org/rfc/rfc9106 — Argon2 recommended options (general knowledge)
- https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.mlkem?view=net-10.0 — `ImportFromPem`, `Encapsulate(out, out)`, `Decapsulate(byte[])` confirmed (2026-11-28)
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-10/libraries — .NET 10 PQC types, `[Experimental]` status, platform requirements, AES-KWP
- https://techcommunity.microsoft.com/t5/microsoft-security-community/post-quantum-cryptography-apis-now-generally-available-on/ba-p/4469093 — Windows PQC APIs generally available (Windows 11 24H2/25H2, Server 2025)
- https://duendesoftware.com/blog/20260514-post-quantum-cryptography-in-dotnet-10 — `MLKem.IsSupported`, macOS unsupported, OpenSSL 3.5 on Linux (secondary source, May 2026)
- https://www.nuget.org/packages/NSec.Cryptography — 26.4.0 current
- https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
- https://doc.libsodium.org/secret-key_cryptography/aead/chacha20-poly1305/xchacha20-poly1305_construction
- https://doc.libsodium.org/memory_management
- https://doc.libsodium.org/bindings_for_other_languages
- https://nsec.rocks/docs/api/nsec.cryptography.passwordbasedkeyderivationalgorithm
- https://nsec.rocks/docs/api/nsec.cryptography.argon2parameters
- https://nsec.rocks/docs/api/nsec.cryptography.aeadalgorithm
- https://nsec.rocks/docs/api/nsec.cryptography.key
- https://nsec.rocks/docs/api/nsec.cryptography.keyblobformat
- https://www.nuget.org/packages/NSec.Cryptography
- https://www.nuget.org/packages/Sodium.Core
- https://github.com/ektrah/libsodium-core
- https://github.com/samuel-lucas6/Geralt
- https://www.nuget.org/packages/Konscious.Security.Cryptography.Argon2
- https://crates.io/api/v1/crates/chacha20poly1305
- https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.protecteddata
- https://bitwarden.com/help/is-bitwarden-audited
- https://www.rfc-editor.org/rfc/rfc9106.html
- https://www.rfc-editor.org/rfc/rfc5869.html

## Related

- [[Password Manager Architecture]] — where each primitive fits
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — the `PmvCrypto` wrapper built on these picks
- [[Post-Quantum Crypto for App Developers]] — ML-KEM, X-Wing, hybrids
- [[TOTP Authenticator Build Guide]] — OTP vectors
- [[Secure Auto-Update and Supply-Chain Safety]] — pinning and auditing these dependencies
- [[Security Code Review Checklist - Apps That Hold Secrets]] — grep patterns for misuse
- [[Template - Chrome MV3 Extension]] — where the WebCrypto worked example runs
- [[Secure Coding Quick Checks by Stack]] — short per-stack crypto checks
- [[Security Apps MOC]]
