---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, cryptography, post-quantum, ml-kem]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "What post-quantum cryptography changes (and doesn't) for app developers in late 2026: ML-KEM, ML-DSA and SLH-DSA (FIPS 203-205), hybrid KEMs like X-Wing, .NET 10's MLKem/MLDsa APIs and platform support, Geralt and RustCrypto options, and a migration plan for a password manager's sharing, signing and file formats."
use-when: ["deciding whether your app needs post-quantum crypto now", "using MLKem or MLDsa in .NET 10", "designing hybrid X25519 + ML-KEM key wrapping for sharing", "planning crypto agility in a file format", "answering customer questions about quantum safety"]
stack: [csharp, dotnet, rust, nsec, geralt]
level: advanced
---

# Post-Quantum Crypto for App Developers

A large quantum computer would break RSA, finite-field Diffie-Hellman and elliptic-curve crypto (X25519, Ed25519, ECDSA, P-256) via Shor's algorithm. It would *not* meaningfully break AES-256, ChaCha20, SHA-256 or Argon2 (Grover's algorithm at most halves the effective security of symmetric keys, and is impractical at scale). For a password manager, that means the vault itself is fine; sharing, key exchange and signatures are what need a plan.

> [!summary] TL;DR
> - **Symmetric parts are already quantum-safe enough**: AES-256 / XChaCha20 with 256-bit keys, SHA-256, HKDF, Argon2id. Don't change the vault body for PQC.
> - **Public-key parts need migration**: sharing/emergency-access key wrapping (X25519/RSA) is exposed to "harvest now, decrypt later"; update signatures (Ed25519) only matter once a quantum computer exists, so they're lower priority.
> - Standards: **ML-KEM** (FIPS 203), **ML-DSA** (FIPS 204), **SLH-DSA** (FIPS 205), all final since Aug 2024 (general knowledge). Use **hybrids** (X25519 + ML-KEM-768, e.g. X-Wing) for key exchange so you're never weaker than today.
> - .NET 10 BCL: `MLKem` (type not `[Experimental]`, some methods are), `MLDsa`, `SlhDsa`, `CompositeMLDsa` (`[Experimental]`, SYSLIB5006). Works on Windows with CNG PQC support (Windows 11 24H2/25H2, Server 2025) and Linux with OpenSSL ≥ 3.5; **not macOS** in .NET 10. Always check `IsSupported`.
> - Cross-platform .NET alternative: Geralt (.NET 10+, X-Wing/ML-KEM-768). Rust: RustCrypto `ml-kem` / `ml-dsa` crates (check maturity).
> - Build **crypto agility** now: algorithm ids in every header, room for bigger keys, versioned slots.

## Use this note when

- You're designing sharing, key exchange or signatures that must last 10+ years.
- A customer or reviewer asks "is it quantum-safe?".
- You want to try .NET 10's PQC APIs.

Read instead:
- Library table and API sizes: [[Crypto Libraries - Don't Roll Your Own]].
- Where sharing keys live: [[Secure Sharing and Emergency Access]].
- The overall key hierarchy: [[Password Manager Architecture]].

## 1. What's at risk in a typical security app

The table uses components that appear across this section's apps: an encrypted journal or password vault (body, slots), a file encryptor (public-key recipients), an authenticator or notes app with sharing, and the shared update and licence plumbing.

| Component | Primitive today | Quantum impact | Priority |
|---|---|---|---|
| Vault body, notes, items, file chunks | XChaCha20-Poly1305 / AES-256-GCM | Fine with 256-bit keys | None |
| Password KDF | Argon2id | Fine | None |
| Key slots (password, recovery) | AEAD wrap with symmetric KEKs | Fine | None |
| Subkeys | HKDF-SHA256 | Fine | None |
| Sharing / emergency access wraps, file-encryptor public-key recipients | X25519 sealed boxes, age X25519 recipients, RSA-OAEP | **Broken** by Shor; recorded ciphertext can be decrypted later | **High** for data that must stay secret for years |
| Browser pairing (ECDH), if your app has an extension | P-256 / X25519 | Broken later, but session keys are short-lived and local | Low |
| TLS to your server | ECDHE | Browsers/OSes are already rolling out hybrid ML-KEM key exchange (general knowledge) | Handled by platform |
| Update manifest signatures | Ed25519 | Forgeable only once a large quantum computer exists | Medium (plan a dual-signature path) |
| Licence keys | Ed25519 | Same | Low |
| Code signing (Authenticode) | RSA/ECDSA | Microsoft's ecosystem problem | Follow platform |

"Harvest now, decrypt later": an attacker who copies your server's sealed sharing keys today could decrypt them once quantum computers arrive. Passwords often outlive that window less than you'd think, but recovery keys and long-lived secrets (SSH keys, crypto wallet seeds) don't.

## 2. The standards in one table

| Algorithm | Standard | Type | Sizes (parameter set used here) | Notes |
|---|---|---|---|---|
| ML-KEM-768 | FIPS 203 | KEM | ek 1,184 B, dk 2,400 B, ciphertext 1,088 B, shared secret 32 B | Default choice; ML-KEM-512/1024 also exist |
| ML-DSA-65 | FIPS 204 | Signature | pk 1,952 B, sig 3,309 B (general knowledge) | Main lattice signature |
| SLH-DSA | FIPS 205 | Hash-based signature | Small keys, large signatures (8-50 KB) | Conservative; slow |
| X-Wing | IETF CFRG draft (general knowledge; status not re-checked) | Hybrid KEM: X25519 + ML-KEM-768 | ek 1,216 B, ct 1,120 B | Designed as a drop-in hybrid; Geralt implements it |
| Composite ML-DSA | IETF LAMPS draft (draft 8 at .NET 10 GA) | Hybrid signature (ML-DSA + RSA/ECDSA) | Large | `[Experimental]` in .NET 10 |

Sizes are from the standards as I know them; check the FIPS documents before allocating fixed buffers.

## 3. .NET 10 APIs

From Microsoft's "What's new in .NET 10 libraries" (re-read 2026-11-27):
- New types `MLKem`, `MLDsa`, `SlhDsa` don't derive from `AsymmetricAlgorithm`; they use static `GenerateKey` / `Import*` methods.
- `MLKem.GenerateKey(MLKemAlgorithm.MLKem768)`, `ExportSubjectPublicKeyInfoPem()`, `MLDsa.ImportFromPem(...)`, `VerifyData(data, signature)`, `SignData(data)` returning the signature.
- `IsSupported` static property on each type.
- Available where the system crypto library is OpenSSL 3.5+ or Windows CNG with PQC support.
- `MLKem` isn't marked `[Experimental]`, but some methods are; `MLDsa`, `SlhDsa`, `CompositeMLDsa` are `[Experimental]` (SYSLIB5006). HashML-DSA uses `SignPreHash`/`VerifyPreHash` with an OID string. ML-DSA also supports external-mu signing (`SignMu`/`VerifyMu`).

Microsoft's security blog says the Windows PQC APIs are generally available on Windows Server 2025 and Windows 11 24H2/25H2 (with updates). A May 2026 Duende article adds that macOS isn't supported in .NET 10.

### Hybrid wrap sketch (X25519 + ML-KEM-768 → HKDF → AEAD)

Not run — check before use.
```csharp
using System.Security.Cryptography;

/// Combine two shared secrets so the result is safe if EITHER primitive holds.
/// Binding both ciphertexts and public keys into the KDF follows the X-Wing / hybrid-KEM pattern;
/// prefer a reviewed hybrid (X-Wing via Geralt, or a future BCL hybrid) over this hand-rolled combiner.
static byte[] CombineHybrid(ReadOnlySpan<byte> x25519Shared, ReadOnlySpan<byte> mlkemShared,
                            ReadOnlySpan<byte> x25519EphPub, ReadOnlySpan<byte> mlkemCiphertext,
                            ReadOnlySpan<byte> recipientX25519Pub, ReadOnlySpan<byte> context)
{
    byte[] ikm = [.. mlkemShared, .. x25519Shared];
    byte[] info = [.. "myapp-hybrid-v1"u8, .. mlkemCiphertext, .. x25519EphPub, .. recipientX25519Pub, .. context];
    byte[] key = new byte[32];
    HKDF.DeriveKey(HashAlgorithmName.SHA256, ikm, key, salt: ReadOnlySpan<byte>.Empty, info: info);
    CryptographicOperations.ZeroMemory(ikm);
    return key;   // use as the KEK to AEAD-wrap the collection key (see Secure Sharing note)
}

// Sender side, ML-KEM half (.NET 10, method names unverified beyond GenerateKey/Export*):
// using MLKem rcp = MLKem.ImportSubjectPublicKeyInfo(recipientMlKemSpki);
// rcp.Encapsulate(out byte[] mlkemCt, out byte[] mlkemShared);
```

Stored blob for a hybrid seal: `version(1) | x25519EphPub(32) | mlkemCt(1088) | nonce(24) | wrappedKey(48)` ≈ 1.2 KB per member per collection — fine for families, worth noting for large teams.

## 4. Crypto agility checklist for your formats

- [ ] Every header/slot/seal carries an **algorithm id** (the PMV v1 `cipher` TLV and `slot_type` already do).
- [ ] Length fields allow kilobyte-sized public keys and ciphertexts (PMV v1 TLV lengths are u16 = 64 KiB max, enough for ML-KEM/ML-DSA values).
- [ ] The parser rejects unknown *critical* algorithm ids with "needs a newer version", never falls back silently.
- [ ] Users' public-key records can hold more than one key (classic + PQ) during migration.
- [ ] Update verifier supports a **list** of trusted keys and could require two signatures (Ed25519 + ML-DSA) later.
- [ ] Tests include known-answer vectors for every algorithm you add (FIPS/ACVP vectors; general knowledge).

## 5. Migration plan for a small team

| Phase | When | Action |
|---|---|---|
| 0 | Now | Keep symmetric crypto as is. Add algorithm ids and room for big keys (done in PMV v1). |
| 1 | When you ship sharing | Seal content keys with **hybrid** X25519 + ML-KEM-768 where `IsSupported` (or via Geralt everywhere), classic X25519 as fallback flagged in the UI |
| 2 | 2027+ | Re-seal existing shares to hybrid on next owner login; mark classic-only shares in the health dashboard |
| 3 | When platform support is broad | Add ML-DSA as a second update-manifest signature; clients accept either during transition, then require both |
| Always | — | Don't advertise "quantum-proof"; say "uses NIST post-quantum algorithms in a hybrid with classic crypto for sharing" |

## 6. Exact sizes for every parameter set

Size your TLV lengths and database columns from this table. Values are from FIPS 203/204/205 and the X-Wing draft as I know them; the ML-KEM-768 row matches section 2. Re-check against the FIPS PDFs before you hard-code buffers (**unverified** beyond ML-KEM-768).

| Algorithm | Public / encapsulation key | Private / decapsulation key | Ciphertext or signature | Shared secret | Security category |
|---|---|---|---|---|---|
| ML-KEM-512 | 800 B | 1,632 B (seed form 64 B) | ct 768 B | 32 B | 1 |
| **ML-KEM-768** | **1,184 B** | **2,400 B (seed form 64 B)** | **ct 1,088 B** | **32 B** | 3 |
| ML-KEM-1024 | 1,568 B | 3,168 B (seed form 64 B) | ct 1,568 B | 32 B | 5 |
| ML-DSA-44 | 1,312 B | 2,560 B (seed 32 B) | sig 2,420 B | - | 2 |
| **ML-DSA-65** | **1,952 B** | 4,032 B (seed 32 B) | **sig 3,309 B** | - | 3 |
| ML-DSA-87 | 2,592 B | 4,896 B (seed 32 B) | sig 4,627 B | - | 5 |
| SLH-DSA-SHA2-128s | 32 B | 64 B | sig 7,856 B | - | 1 |
| SLH-DSA-SHA2-128f | 32 B | 64 B | sig 17,088 B | - | 1 |
| SLH-DSA-SHA2-256s | 64 B | 128 B | sig 29,792 B | - | 5 |
| X-Wing (X25519 + ML-KEM-768) | 1,216 B (1,184 + 32) | 32 B seed | ct 1,120 B (1,088 + 32) | 32 B | 3 (hybrid) |
| X25519 (for comparison) | 32 B | 32 B | 32 B ephemeral public key | 32 B | classic only |
| Ed25519 (for comparison) | 32 B | 32 B seed | sig 64 B | - | classic only |

Practical rules:
- **Store the 64-byte ML-KEM seed, not the 2,400-byte expanded key.** .NET 10 has `ExportPrivateSeed()` / `ImportPrivateSeed(MLKemAlgorithm, seed)`. It is smaller and avoids format arguments between libraries.
- ML-KEM decapsulation **never fails loudly**: a tampered ciphertext returns a pseudo-random shared secret ("implicit rejection"). Your AEAD tag check is what detects tampering, so always wrap with an AEAD and bind the ciphertext into its associated data.
- A KEM is not public-key encryption. You get a random shared secret and a ciphertext; you then derive a KEK and AEAD-wrap your own random content key with it.

## 7. Verified .NET 10 `MLKem` surface (2026-11-28)

Confirmed on the `MLKem` API reference page (net-10.0 / net-11.0 monikers), so the "unverified" method names in section 3 are now checked:

| Member | Use |
|---|---|
| `MLKem.IsSupported` | Platform check (CNG PQC on Windows, OpenSSL 3.5+ on Linux) |
| `MLKem.GenerateKey(MLKemAlgorithm.MLKem768)` | New key pair |
| `MLKem.ImportEncapsulationKey(MLKemAlgorithm, ReadOnlySpan<byte>)` / `ExportEncapsulationKey()` | Raw 1,184-byte public key (simplest for your own format) |
| `MLKem.ImportSubjectPublicKeyInfo(...)` / `ExportSubjectPublicKeyInfo()` / `...Pem()` | X.509 SPKI form (interop) |
| `MLKem.ImportPrivateSeed(MLKemAlgorithm, ReadOnlySpan<byte>)` / `ExportPrivateSeed()` | 64-byte private seed |
| `ImportDecapsulationKey` / `ExportDecapsulationKey` | Expanded private key |
| `ImportPkcs8PrivateKey`, `ExportEncryptedPkcs8PrivateKey(..., PbeParameters)` | PKCS#8 storage |
| `Encapsulate(out byte[] ciphertext, out byte[] sharedSecret)` and a `Span` overload | Sender side |
| `Decapsulate(byte[] ciphertext)` returns the shared secret; `Decapsulate(ReadOnlySpan<byte>, Span<byte>)` | Recipient side |
| Derived classes `MLKemCng`, `MLKemOpenSsl` | Interop only; Microsoft says program against the base class |
| `Microsoft.Bcl.Cryptography` package | Ships the type for older targets (the docs list netstandard/.NET Framework monikers); whether it works there depends on the OS provider (**unverified**) |

The type-level `[Experimental]` status matches section 3 (type not experimental, some members are). `MLKemAlgorithm` itself showed an experimental marker in one secondary source; let the compiler tell you: if you see SYSLIB5006, suppress it in one file with a comment that names the decision.

## 8. Timelines worth quoting (UK and US)

| Body | Document | Dates |
|---|---|---|
| UK NCSC | PQC migration timeline guidance (March 2025) | Discovery and planning by **2028**, highest-priority migrations by **2031**, complete migration by **2035** (general knowledge, **unverified** wording) |
| NIST | IR 8547 (initial public draft, Nov 2024) | Quantum-vulnerable algorithms at 112-bit security **deprecated after 2030**, **disallowed after 2035** (draft; **unverified** final status) |
| NSA | CNSA 2.0 | US national-security systems; software/firmware signing to prefer CNSA 2.0 algorithms from 2025, exclusive by 2030-2033 (general knowledge) |

For a small team selling to consumers and small businesses (UK, EU and US timelines all point the same way), these dates say: no customer will reject you in 2026 for using X25519, but a business buyer filling in a security questionnaire may ask "what is your PQC plan?". The migration table in section 5 is your answer.

## Worked example

Goal: give the PMV v2 format a **hybrid share seal** - wrap a 32-byte item key (a shared notebook in an encrypted journal, a shared file key, or a shared login) for another user so it is safe if *either* X25519 or ML-KEM-768 holds - and leave the v1 vault body untouched (it is already symmetric). This plugs into the per-item-key design in [[Secure Sharing and Emergency Access]].

**Step 1 - give each user a recipient key pair, stored inside their encrypted body.** The private parts (64-byte ML-KEM seed, 32-byte X25519 private key) live in the PMV body JSON (encrypted under the vault key). The public parts (1,184 + 32 bytes) go to whoever needs to share with them, for example through your sync server.

Not run — check before use.
```csharp
using System.Security.Cryptography;
using NSec.Cryptography;

public sealed record RecipientPublic(byte[] X25519Pub, byte[] MlKemEk);     // 32 B + 1,184 B
public sealed record RecipientPrivate(byte[] X25519Priv, byte[] MlKemSeed); // 32 B + 64 B, pinned, wipe after use

public static class PmvRecipientKeys
{
    static readonly KeyAgreementAlgorithm X = KeyAgreementAlgorithm.X25519;

    public static (RecipientPublic pub, RecipientPrivate priv) Generate()
    {
        if (!MLKem.IsSupported) throw new PlatformNotSupportedException("ML-KEM needs Windows 11 24H2+/Server 2025 or OpenSSL 3.5+");
        using var mk = MLKem.GenerateKey(MLKemAlgorithm.MLKem768);
        using var xk = Key.Create(X, new KeyCreationParameters { ExportPolicy = KeyExportPolicies.AllowPlaintextExport });

        var seed = PmvCrypto.SecretBuffer(64);  mk.ExportPrivateSeed(seed);
        var xPriv = PmvCrypto.SecretBuffer(32); xk.Export(KeyBlobFormat.RawPrivateKey).CopyTo(xPriv, 0);
        // NSec's Export returns a new array; wipe it too if you keep the reference.

        return (new RecipientPublic(xk.PublicKey.Export(KeyBlobFormat.RawPublicKey), mk.ExportEncapsulationKey()),
                new RecipientPrivate(xPriv, seed));
    }
}
```

**Step 2 - seal an item key for a recipient.** ML-KEM half via the BCL, X25519 half via NSec (the BCL has no X25519), both secrets combined with the `CombineHybrid` helper from section 3, then the item key is AEAD-wrapped with `PmvCrypto.Seal`. The associated data binds the version, the context (vault id + item id) and both ciphertexts, so a swapped or truncated part fails the tag check.

Not run — check before use.
```csharp
public static class PmvHybridSeal
{
    const byte Version = 1;
    public const int BlobSize = 1 + 32 + 1088 + 24 + 48;    // 1,193 bytes for a 32-byte item key
    static readonly KeyAgreementAlgorithm X = KeyAgreementAlgorithm.X25519;

    static byte[] Ad(ReadOnlySpan<byte> context, ReadOnlySpan<byte> ephPub, ReadOnlySpan<byte> mlCt) =>
        [.. "PMV-HYB1"u8, Version, .. context, .. ephPub, .. mlCt];

    public static byte[] Seal(RecipientPublic rcp, ReadOnlySpan<byte> itemKey, ReadOnlySpan<byte> context)
    {
        if (rcp.X25519Pub.Length != 32 || rcp.MlKemEk.Length != 1184) throw new ArgumentException("Bad recipient key");
        if (itemKey.Length != 32) throw new ArgumentException("Item key must be 32 bytes");

        // ML-KEM-768 half
        using var mk = MLKem.ImportEncapsulationKey(MLKemAlgorithm.MLKem768, rcp.MlKemEk);
        mk.Encapsulate(out byte[] mlCt, out byte[] mlSs);

        // X25519 half with a fresh ephemeral key
        using var eph = Key.Create(X);
        byte[] ephPub = eph.PublicKey.Export(KeyBlobFormat.RawPublicKey);
        var rcpPub = PublicKey.Import(X, rcp.X25519Pub, KeyBlobFormat.RawPublicKey);
        using var shared = X.Agree(eph, rcpPub) ?? throw new CryptographicException("Invalid X25519 public key");
        byte[] xSs = KeyDerivationAlgorithm.HkdfSha256.DeriveBytes(shared, ReadOnlySpan<byte>.Empty, "pmv-hyb1-x25519"u8, 32);

        byte[] kek = CombineHybrid(xSs, mlSs, ephPub, mlCt, rcp.X25519Pub, context);   // section 3 helper
        try
        {
            var nonce = RandomNumberGenerator.GetBytes(PmvCrypto.NonceSize);
            var wrapped = PmvCrypto.Seal(kek, nonce, Ad(context, ephPub, mlCt), itemKey);  // 48 bytes
            return [Version, .. ephPub, .. mlCt, .. nonce, .. wrapped];
        }
        finally { PmvCrypto.Wipe(mlSs); PmvCrypto.Wipe(xSs); PmvCrypto.Wipe(kek); }
    }

    public static bool TryOpen(RecipientPublic me, RecipientPrivate mine, ReadOnlySpan<byte> blob,
                               ReadOnlySpan<byte> context, Span<byte> itemKeyOut)
    {
        if (blob.Length != BlobSize || blob[0] != Version) return false;   // strict length: no parsing games
        var ephPub = blob.Slice(1, 32); var mlCt = blob.Slice(33, 1088);
        var nonce = blob.Slice(1121, 24); var wrapped = blob.Slice(1145, 48);

        using var mk = MLKem.ImportPrivateSeed(MLKemAlgorithm.MLKem768, mine.MlKemSeed);
        byte[] mlSs = mk.Decapsulate(mlCt.ToArray());          // never throws on tampering (implicit rejection)

        using var xk = Key.Import(X, mine.X25519Priv, KeyBlobFormat.RawPrivateKey);
        var ephKey = PublicKey.Import(X, ephPub, KeyBlobFormat.RawPublicKey);
        using var shared = X.Agree(xk, ephKey);
        if (shared is null) { PmvCrypto.Wipe(mlSs); return false; }
        byte[] xSs = KeyDerivationAlgorithm.HkdfSha256.DeriveBytes(shared, ReadOnlySpan<byte>.Empty, "pmv-hyb1-x25519"u8, 32);

        byte[] kek = CombineHybrid(xSs, mlSs, ephPub, mlCt, me.X25519Pub, context);
        try { return PmvCrypto.Open(kek, nonce, Ad(context, ephPub, mlCt), wrapped, itemKeyOut); }
        finally { PmvCrypto.Wipe(mlSs); PmvCrypto.Wipe(xSs); PmvCrypto.Wipe(kek); }
    }

    // CombineHybrid(...) as in section 3 (copy it here or make it internal static in a shared class).
}
```

**Step 3 - choose the context bytes.** Use `vault_id (16) || item_id (UTF-8) || recipient user id`. That way a seal made for one item or one person can't be replayed onto another; the AEAD fails.

**Step 4 - fallback where ML-KEM isn't available.** If `MLKem.IsSupported` is false (macOS with .NET 10, Windows 10, older Windows 11), either use Geralt's X-Wing (managed, cross-platform) or seal classic-only with a different version byte (`2` = X25519 only) and show "Classic sharing (not post-quantum)" in the share dialog. Never silently drop to classic with version byte `1`.

**Step 5 - tests.**
- Round trip: `TryOpen(Seal(k))` returns `k`.
- Flip each byte of the 1,193-byte blob in turn: every flip must make `TryOpen` return false (the ML-KEM part fails through implicit rejection + AEAD, the X25519 part through the AD and KEK).
- Wrong context, wrong recipient, truncated blob and version `0`/`3`: all false, no exceptions.
- On a machine without PQC support, `Generate()` throws `PlatformNotSupportedException` and the UI offers the fallback.

**Step 6 - what you tell users.** "Items you share are wrapped with X25519 combined with ML-KEM-768 (NIST FIPS 203), so a future quantum computer breaking X25519 alone would not expose them. Your vault itself uses 256-bit symmetric encryption, which is not threatened by known quantum algorithms."

## 9. PQC support outside .NET (late 2026)

Most apps are not .NET. Status by ecosystem; rows marked **unverified** were not re-checked for this edit (2026-12-01).

| Ecosystem | What exists | Notes |
|---|---|---|
| **OpenSSL 3.5+** (April 2025) | ML-KEM, ML-DSA, SLH-DSA; hybrid `X25519MLKEM768` TLS group | The base for .NET on Linux, Node, Python `cryptography` builds that link it |
| **libsodium 1.0.22** | Post-quantum key encapsulation added (ChangeLog, seen via search 2026-12-01); SHA-3 functions added | Exact construction and function names **unverified**: check `doc.libsodium.org` before use. 1.0.21 fixed `crypto_core_ed25519_is_valid_point()` |
| **Go 1.24+** | `crypto/mlkem` (ML-KEM-768 and -1024), `crypto/hkdf`; TLS uses X25519MLKEM768 by default | Standard library, FIPS 140-3 module work in the same release line |
| **Java (JDK 24+)** | JEP 496 ML-KEM, JEP 497 ML-DSA in the JCA | Use the provider APIs (`KEM`, `Signature`) |
| **Node.js** | ML-KEM / ML-DSA through `crypto` when built against OpenSSL 3.5 (**unverified** version) | Check `crypto.getHashes()`/docs for your Node version; or use `@noble/post-quantum` (audited status **unverified**) |
| **Browsers / WebCrypto** | No standard ML-KEM in WebCrypto yet; a "modern algorithms" WICG proposal covers ML-KEM/ML-DSA (**unverified** status) | TLS in Chrome, Edge and Firefox already negotiates hybrid ML-KEM with supporting servers |
| **Apple CryptoKit** | ML-KEM-768/1024, X-Wing and ML-DSA announced for the 2025 OS releases (iOS 26 / macOS 26) (**unverified** names) | Use `IsSupported`-style availability checks (`if #available`) |
| **Android** | Platform TLS via BoringSSL/Conscrypt supports hybrid groups on recent versions (**unverified**); app-level KEM via BouncyCastle | Prefer the platform for TLS |
| **Rust** | RustCrypto `ml-kem`, `ml-dsa`, `slh-dsa`; `aws-lc-rs` ML-KEM; `rustls` hybrid key exchange | RustCrypto crates were pre-1.0 when last checked |
| **Python** | `pyca/cryptography` PQC support depends on version and OpenSSL (**unverified**); `liboqs-python` for experiments | Do not ship `liboqs` "experimental" algorithms in production |
| **age** | Hybrid post-quantum recipient type added in the v1.3 line (**unverified**) | Lets a file encryptor go PQ without designing a format |
| **Signal / iMessage** | Signal PQXDH (2023) and a later post-quantum ratchet; Apple iMessage PQ3 (2024) | Proof that hybrids ship at scale |

## 10. Crypto inventory: find what needs migrating

Before planning, list every public-key use. A grep is a good first pass; turn the result into a small table (component, algorithm, data lifetime, priority).

Not run — check before use.
```bash
# Quantum-vulnerable public-key primitives across common stacks
rg -n -i -e 'RSA(Cng|OpenSsl|\.Create)' -e 'ECDsa' -e 'ECDiffieHellman' -e 'X25519' -e 'Ed25519' \
   -e 'crypto_box' -e 'crypto_kx' -e 'crypto_sign' -e 'generateKeyPair\(' -e "namedCurve" \
   -e 'secp256' -e 'P-256' -e 'RSA-OAEP' -e 'age1[a-z0-9]{50,}' --glob '!**/node_modules/**' .
```

| Found in | Data lifetime | Priority |
|---|---|---|
| Sharing/escrow wraps, file-encryptor recipients, backup keys sent to a server | Years | High: hybrid now |
| Device pairing, session handshakes | Minutes | Low: follow platform TLS |
| Update/licence/code signatures | Valid until key rotation | Medium: dual-sign path |
| JWT signing for a web app (ES256/RS256) | Hours | Low: tokens expire; follow your auth library |
| Discord interaction verification (Ed25519 signatures from Discord) | Per request | None for you: Discord controls it |

## 11. Worked example 2: a Go CLI file encryptor with a hybrid recipient

A different project type: a small cross-platform CLI that encrypts a file to a recipient's public key. Hybrid X25519 + ML-KEM-768 wraps a random 32-byte file key; the file body uses ChaCha20-Poly1305 in chunks (as in age). In production, prefer the age format with its hybrid recipients over this sketch; this shows the mechanics.

Not run — check before use (Go 1.24+; `crypto/mlkem`, `crypto/hkdf`, `crypto/ecdh` are standard library; `chacha20poly1305` is `golang.org/x/crypto`).
```go
package hybrid

import (
	"crypto/ecdh"
	"crypto/hkdf"
	"crypto/mlkem"
	"crypto/rand"
	"crypto/sha256"
	"errors"

	"golang.org/x/crypto/chacha20poly1305"
)

const label = "example-hybrid-v1"

type Recipient struct {
	X  *ecdh.PublicKey           // 32 bytes
	KE *mlkem.EncapsulationKey768 // 1,184 bytes
}

// kek binds both secrets, both ciphertexts and the recipient's keys (X-Wing-style combiner).
func kek(mlSS, xSS, mlCT, ephPub, rcpX []byte) ([]byte, error) {
	ikm := append(append([]byte{}, mlSS...), xSS...)
	info := string(append(append(append([]byte(label), mlCT...), ephPub...), rcpX...))
	return hkdf.Key(sha256.New, ikm, nil, info, 32)
}

// Wrap returns ephPub(32) || mlCT(1088) || nonce(24) || sealed(32+16).
func Wrap(r Recipient, fileKey []byte) ([]byte, error) {
	if len(fileKey) != 32 {
		return nil, errors.New("file key must be 32 bytes")
	}
	mlSS, mlCT := r.KE.Encapsulate()

	eph, err := ecdh.X25519().GenerateKey(rand.Reader)
	if err != nil {
		return nil, err
	}
	xSS, err := eph.ECDH(r.X) // fails on low-order points
	if err != nil {
		return nil, err
	}
	k, err := kek(mlSS, xSS, mlCT, eph.PublicKey().Bytes(), r.X.Bytes())
	if err != nil {
		return nil, err
	}
	aead, _ := chacha20poly1305.NewX(k)
	nonce := make([]byte, chacha20poly1305.NonceSizeX)
	if _, err := rand.Read(nonce); err != nil {
		return nil, err
	}
	out := append(append(append([]byte{}, eph.PublicKey().Bytes()...), mlCT...), nonce...)
	return aead.Seal(out, nonce, fileKey, []byte(label)), nil
}

func Unwrap(xPriv *ecdh.PrivateKey, dk *mlkem.DecapsulationKey768, blob []byte) ([]byte, error) {
	const n = 32 + 1088 + 24 + 48
	if len(blob) != n {
		return nil, errors.New("bad wrap length")
	}
	ephPub, mlCT, nonce, sealed := blob[:32], blob[32:1120], blob[1120:1144], blob[1144:]
	mlSS, err := dk.Decapsulate(mlCT) // implicit rejection: wrong ct gives a random secret, AEAD catches it
	if err != nil {
		return nil, err
	}
	ep, err := ecdh.X25519().NewPublicKey(ephPub)
	if err != nil {
		return nil, err
	}
	xSS, err := xPriv.ECDH(ep)
	if err != nil {
		return nil, err
	}
	k, err := kek(mlSS, xSS, mlCT, ephPub, xPriv.PublicKey().Bytes())
	if err != nil {
		return nil, err
	}
	aead, _ := chacha20poly1305.NewX(k)
	return aead.Open(nil, nonce, sealed, []byte(label))
}
```

Tests to write: round trip; flip every byte of the 1,192-byte blob and expect an error; wrong recipient; truncated blob. Store the recipient's private material as the 64-byte ML-KEM seed (`dk.Bytes()`) plus the 32-byte X25519 key, encrypted at rest with a passphrase (scrypt or Argon2id) or held in the OS keystore.

## What great looks like (PQC readiness)

- [ ] A written crypto inventory lists every public-key use with data lifetime and priority.
- [ ] Symmetric parts use 256-bit keys (AES-256-GCM or XChaCha20-Poly1305) and are left alone.
- [ ] New long-lived key wraps are hybrid (classic + ML-KEM-768) through a reviewed construction (X-Wing, age hybrid recipients, platform API), with a distinct version id from classic-only wraps.
- [ ] Formats carry algorithm ids and length fields large enough for ~1-5 KB keys and signatures.
- [ ] The update verifier accepts a list of keys and can require two signatures.
- [ ] Platform support is checked at runtime (`IsSupported`, `#available`, feature detection) with a visible fallback.
- [ ] Marketing copy says "hybrid post-quantum key exchange for sharing", never "quantum-proof".

## Common AI mistakes with post-quantum crypto

| Mistake | Fix |
|---|---|
| "Upgrade AES-256 to a post-quantum cipher" | There is no need; AES-256 and XChaCha20 with 256-bit keys stay |
| Using ML-KEM as public-key encryption of the data itself | KEM → shared secret → KDF → AEAD-wrap a random key |
| Treating `Decapsulate` success as authentication | Implicit rejection; only the AEAD tag proves integrity |
| Recommending Kyber round-3 code or "Dilithium" libraries | Use FIPS 203/204 final implementations (ML-KEM, ML-DSA); round-3 Kyber differs |
| Hand-rolling a hybrid combiner that hashes only the two secrets | Bind ciphertexts, public keys and a label, or use X-Wing |
| Assuming WebCrypto has ML-KEM | Not standard yet; feature-detect or use a vetted JS library and mark it |
| Switching update signing to PQ-only | Dual-sign; classic verifiers must keep working during transition |

## Decision guide

| If… | Then… |
|---|---|
| Your app is offline-only, no sharing | Nothing to do beyond agility; say "symmetric encryption with 256-bit keys" |
| You share data between users through a server | Hybrid KEM for new shares |
| You target macOS with .NET 10 | BCL `MLKem` unavailable there — use Geralt or a native library, or postpone |
| You need FIPS-validated PQC | Use the OS provider (CNG/OpenSSL) via BCL, not a managed library |
| You're tempted to use ML-KEM alone | Don't; hybrid until the ecosystem settles |
| A customer asks about quantum risk | Explain the symmetric/public-key split honestly |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Re-encrypting the vault body "for quantum" | Unnecessary with 256-bit symmetric keys |
| Using the KEM shared secret directly as a data key | HKDF with context, then wrap a random key |
| Fixed-size buffers sized for X25519 | Size fields generously; ML-KEM values are ~1 KB |
| Shipping `[Experimental]` APIs without suppressing knowingly | Treat SYSLIB5006 warnings as a decision point; isolate behind an interface |
| Not checking `IsSupported` | Crash on older Windows/macOS; fall back cleanly |
| PQ-only signatures on updates | Dual-sign during transition |
| Marketing "quantum-proof" | Overclaim; avoid |
| Treating a successful `Decapsulate` as "authentic" | ML-KEM uses implicit rejection; only the AEAD tag proves integrity |
| Storing the 2,400-byte expanded ML-KEM key | Store the 64-byte seed (`ExportPrivateSeed`) inside the encrypted body |
| Combiner that hashes only the two secrets | Bind ciphertexts, public keys and a context label too (X-Wing pattern) |
| Same version byte for hybrid and classic-only seals | Separate version ids so a downgrade is visible and testable |

## Quick reference

| Need | .NET 10 BCL | Cross-platform .NET | Rust |
|---|---|---|---|
| KEM | `MLKem` (`MLKemAlgorithm.MLKem768`) | Geralt (X-Wing, ML-KEM-768) | `ml-kem` |
| Signature | `MLDsa` (`[Experimental]`) | — (check Geralt docs) | `ml-dsa` |
| Hash-based signature | `SlhDsa` (`[Experimental]`) | — | `slh-dsa` |
| Hybrid signature | `CompositeMLDsa` (`[Experimental]`) | — | — |
| Support check | `MLKem.IsSupported` etc. | library-specific | compile-time |

## FAQ

**Is my PMV vault file at risk from quantum computers?**
No, not in any practical sense. The body and slots use XChaCha20-Poly1305 with 256-bit keys and Argon2id; Grover's algorithm at best halves symmetric security, leaving about 128 bits. See [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].

**What should I change first?**
Anything public-key that protects long-lived data: sharing and emergency-access wraps. Use a hybrid (X25519 + ML-KEM-768) as in the worked example; see [[Secure Sharing and Emergency Access]].

**Why not use ML-KEM on its own?**
It is new, and implementation bugs or cryptanalysis surprises are still possible. A hybrid is never weaker than today's X25519, so there is no downside except about 1.1 KB per seal.

**Can I use .NET 10's `MLKem` on all my customers' PCs?**
Only where `MLKem.IsSupported` is true: Windows with CNG PQC support (Windows 11 24H2/25H2 with updates, Server 2025) or Linux with OpenSSL 3.5+. Windows 10 and macOS need a fallback (Geralt X-Wing, or classic with a visible label).

**Do I need post-quantum signatures for my auto-updater now?**
No. A forged signature needs a quantum computer at the moment of the attack, unlike harvest-now-decrypt-later. Design the verifier to accept a list of keys and later two signatures; see [[Secure Auto-Update and Supply-Chain Safety]].

**What do I say when a customer asks "is it quantum-safe?"**
"Your vault uses 256-bit symmetric encryption, which known quantum algorithms don't break. Sharing uses X25519 combined with NIST's ML-KEM-768." Avoid "quantum-proof"; see [[Selling a Security App]].

**Is X-Wing a finished standard?**
It was an IETF CFRG Internet-Draft when last checked (status **unverified** for 2026-11). Its construction is simple and well analysed; Geralt implements it for .NET.

**How do I test ML-KEM code without vectors of my own?**
Use NIST ACVP / FIPS 203 known-answer vectors through `ImportPrivateSeed` and the ciphertext/shared-secret pairs, plus round-trip and bit-flip tests of your own wrapper. See [[Crypto Libraries - Don't Roll Your Own]] and [[Fuzzing the Vault Parser]].

**Does a Discord bot, Roblox game or ordinary web app need PQC work?**
Almost never directly. TLS from your hosting provider and browsers handles hybrid key exchange; tokens are short-lived. Keep libraries updated and avoid inventing long-lived public-key wraps.

**Which non-.NET option is simplest for a file encryptor?**
The age format with its hybrid recipient type (check the current age release), or Go's `crypto/mlkem` with a reviewed combiner as in worked example 2.

## Unverified / changes fast

- Section 9 rows marked unverified: libsodium 1.0.22 PQ KEM construction and API names, Node.js and Python PQC availability, Apple CryptoKit type names, WebCrypto proposal status, age hybrid recipient version.
- Go `crypto/mlkem` method signatures (`Encapsulate()` return order) as of Go 1.24; check `pkg.go.dev/crypto/mlkem`.
- `MLKem` method names beyond `GenerateKey`, `ExportSubjectPublicKeyInfoPem` and `IsSupported` (e.g. `Encapsulate`, `ImportSubjectPublicKeyInfo`). Update 2026-11-28: confirmed on the API reference page, see section 7.
- NSec member names used in the worked example (`KeyAgreementAlgorithm.X25519`, `Agree` returning a nullable `SharedSecret`, `KeyDerivationAlgorithm.HkdfSha256.DeriveBytes`) are from memory of the NSec docs; check https://nsec.rocks/docs before use.
- Sizes for ML-KEM-512/1024, all ML-DSA and SLH-DSA sets in section 6; UK NCSC and NIST IR 8547 dates in section 8.
- X-Wing's IETF status and exact sizes; ML-DSA sizes; RustCrypto PQ crate maturity.
- Which `[Experimental]` markings change in .NET 10 servicing or .NET 11.
- Browser/OS rollout status of hybrid ML-KEM in TLS (general knowledge).
- Windows PQC availability on specific builds depends on cumulative updates.

## Real-world references

- [[Architecture Case Studies - Desktop, Editors and Security Apps]] - Signal's PQXDH / post-quantum upgrades: the clearest example of a hybrid rollout in a shipping app.
- [[Standards, RFCs and Specs Every App Developer Meets]] - FIPS 203/204/205 row, RFC 5869 (HKDF) and RFC 9846 (TLS 1.3, where hybrid key exchange lives).
- [[Reference Repos - Security and Password Apps]] - libsodium/NSec (X25519 half) and age (a format that later gained a hybrid recipient type; **unverified**).
- NIST FIPS 203 (ML-KEM) - https://csrc.nist.gov/pubs/fips/203/final ; FIPS 204 - https://csrc.nist.gov/pubs/fips/204/final ; FIPS 205 - https://csrc.nist.gov/pubs/fips/205/final (from general knowledge, not re-fetched).
- .NET `MLKem` API reference - https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.mlkem (fetched 2026-11-28).
- Microsoft .NET blog, "Post-Quantum Cryptography in .NET" (2025-11-18) - https://devblogs.microsoft.com/dotnet/post-quantum-cryptography-in-dotnet/ (seen in search 2026-11-28, not read in full).
- Geralt (X-Wing for .NET) - https://github.com/samuel-lucas6/Geralt

## Sources

- https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.mlkem?view=net-10.0 — full member list: `Encapsulate`, `Decapsulate`, `ImportEncapsulationKey`, `ImportPrivateSeed`, `ExportPrivateSeed`, SPKI/PKCS#8 methods, `MLKemCng`/`MLKemOpenSsl` (fetched 2026-11-28)
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-10/libraries — PQC types, API shape, `[Experimental]`/SYSLIB5006, OpenSSL 3.5 / CNG requirement, Composite ML-DSA draft 8, AES-KWP (checked 2026-11-27)
- https://techcommunity.microsoft.com/t5/microsoft-security-community/post-quantum-cryptography-apis-now-generally-available-on/ba-p/4469093 — Windows PQC GA (Windows 11 24H2/25H2, Server 2025)
- https://duendesoftware.com/blog/20260514-post-quantum-cryptography-in-dotnet-10 — macOS not supported, `IsSupported` usage (May 2026, secondary)
- https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.mlkem — API reference to confirm method names
- https://github.com/samuel-lucas6/Geralt — X-Wing / ML-KEM-768 for .NET 10+
- https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html — hybrid ML-KEM migration note
- https://raw.githubusercontent.com/jedisct1/libsodium/master/ChangeLog — 1.0.22 adds post-quantum KEM and SHA-3; 1.0.21 ed25519 point-validation fix (seen via search 2026-12-01)
- https://pkg.go.dev/crypto/mlkem — Go ML-KEM API (not re-fetched)
- https://openjdk.org/jeps/496 — Java ML-KEM (not re-fetched)

## Related

- [[Crypto Libraries - Don't Roll Your Own]] — library table incl. .NET 10 additions
- [[Secure Sharing and Emergency Access]] — where hybrid seals are used
- [[Password Manager Architecture]] — what stays symmetric
- [[Secure Auto-Update and Supply-Chain Safety]] — dual-signature path for manifests
- [[Security Apps MOC]]
