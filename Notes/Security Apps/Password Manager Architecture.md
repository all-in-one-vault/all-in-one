---
created: 2026-11-27
updated: 2026-11-30
verified: 2026-11-27
tags: [app-building, security, password-manager, cryptography]
source: claude-chat
cssclasses: [sec-security]
type: concept
summary: "How a password manager turns a master password into a key hierarchy (Argon2id KEK, random vault key, AEAD, key slots, zero-knowledge sync), with verified parameters, nonce rules and .NET code."
use-when: ["designing the crypto core of a password manager or any encrypted-data app", "choosing Argon2id / PBKDF2 parameters", "choosing between AES-256-GCM, XChaCha20-Poly1305 and AES key wrap", "planning sync, sharing or recovery without the server reading data", "explaining the design in a security white paper"]
stack: [csharp, dotnet, nsec, libsodium, rust]
level: intermediate
---

# Password Manager Architecture

How a modern password manager turns one master password into a safe vault, and how the big products do it.

> [!summary] TL;DR
> - Master password → NFC + UTF-8 → **Argon2id** (default here: m = 64 MiB, t = 3, p = 1 with NSec; never below OWASP's 19 MiB / t = 2 / p = 1) → KEK. The KEK only **wraps a random 256-bit vault key**; it never encrypts data.
> - Encrypt every byte of item data **and metadata** with an AEAD: XChaCha20-Poly1305 (random 24-byte nonce, simplest) or AES-256-GCM (random 12-byte nonce, keep far below 2^32 encryptions per key). Always pass associated data.
> - Use **key slots** (password, recovery key, device key) wrapping the same vault key, so a password change rewraps 32 bytes instead of re-encrypting the vault.
> - Bind KDF parameters and slot metadata into associated data, bounds-check them before running the KDF, and auto-upgrade weak slots on unlock.
> - Assume the sync server can be **malicious**, not just breached: the 2026 ETH Zurich/USI study found 25 attacks on Bitwarden, LastPass and Dashlane from a hostile server, mostly through key escrow, unauthenticated public keys and legacy-crypto downgrades.
> - A Secret Key / device key on top of the password is the biggest single upgrade against stolen-vault cracking.

## Use this note when

- You are designing the key hierarchy for a password manager, an encrypted notes or journal app, an authenticator's seed store or a file vault (the same design applies to all of them).
- You need defensible KDF and AEAD parameters with sources.
- You are deciding how sync, sharing and recovery fit without breaking "the server can't read it".

Read instead:
- Byte-level format and full code: [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
- Library picks and test vectors: [[Crypto Libraries - Don't Roll Your Own]].
- File layout and interop: [[Vault Formats and Import-Export]].
- The desktop side (memory, clipboard, unlock): [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- Sharing and emergency access in depth: [[Secure Sharing and Emergency Access]].
- Post-quantum planning: [[Post-Quantum Crypto for App Developers]].

## The big picture

```mermaid
flowchart TD
    MP[Master password] -->|"normalise (NFC) + UTF-8"| KDF["KDF: Argon2id (salt, m, t, p)"]
    SK["Optional Secret Key / device key (1Password-style)"] -.->|HKDF, combine| KEK
    KDF --> KEK["Key-encryption key (KEK)"]
    KEK -->|AEAD unwrap| VK["Vault key (random 256-bit, never changes on password change)"]
    RK[Recovery key] -->|"HKDF -> second KEK"| VK
    VK -->|AEAD| ITEMS["Item data + ALL metadata (titles, URLs, folders)"]
    VK -.->|"v2: wraps per-item / per-share keys"| IK[Per-item keys]
    KEK -.->|"separate derivation, never the same bytes"| AUTH["Server auth secret (only if you run a server)"]
```

Why the extra layers:
- **Envelope encryption.** The vault key is random and stays the same when the user changes the master password. Only the small wrapped key gets re-encrypted. OWASP describes the same DEK/KEK (data-encryption key / key-encryption key) pattern.
- **Key slots.** More than one KEK can wrap the same vault key: password, recovery key, Windows Hello device key. This is how LUKS-style disk encryption and the [[Encrypted Vault Build Walkthrough - Vault v1 Spec|v1 spec]] work.
- **Per-item keys** make sharing and partial re-keying possible without re-encrypting everything. They are a v2 feature for a small team.
- **A separate auth secret.** If you have a sync server, the server must never see anything that lets it derive the vault key. Bitwarden sends a *hash of the master key*; 1Password uses SRP, a password-authenticated key exchange.

## Threat model in one diagram

```mermaid
flowchart LR
    subgraph User PC [User PC - trusted while unlocked]
      UI[App UI] --- Core[Crypto core]
      Core --- File[(vault file)]
    end
    Cloud[(Cloud folder / sync server)] --- File
    Thief((Laptop thief)) -.->|disk image, offline cracking| File
    Breach((Server/cloud breach)) -.->|offline cracking| Cloud
    Mal((Malware as user)) -.->|memory, keylogging - partial defence only| Core
    Web((Hostile web page)) -.->|autofill tricks| UI
```

The KDF and the Secret Key defend against the **thief** and the **breach**. Nothing in the crypto defends against **malware running as the user while the vault is unlocked**, so say so honestly ([[Security Mistakes, Incidents and Threat Model]]).

## Step 1: Key derivation (KDF)

### Parameters (verified late 2026)

**OWASP Password Storage Cheat Sheet, Argon2id minimums.** All of these rows are equivalent in strength; you trade CPU against RAM:

| m (memory) | t (iterations) | p |
|---|---|---|
| 47,104 KiB (46 MiB) | 1 | 1 |
| 19,456 KiB (19 MiB) | 2 | 1 |
| 12,288 KiB (12 MiB) | 3 | 1 |
| 9,216 KiB (9 MiB) | 4 | 1 |
| 7,168 KiB (7 MiB) | 5 | 1 |

OWASP's summary names 19 MiB / t=2 / p=1 as the minimum. It also warns not to use the first two rows with Argon2i (only Argon2id).

**RFC 9106 recommendations:**
- *First recommended:* Argon2id, t=1, p=4, m=2 GiB.
- *Second recommended*, for when less memory is available: t=3, p=4, m=64 MiB.
- Both use a 128-bit salt and a 256-bit tag.

**Other KDFs:**

| KDF | Setting | Use when |
|---|---|---|
| scrypt (OWASP) | N=2^17, r=8, p=1 (128 MiB), or the equivalent rows down to N=2^13, r=8, p=10 | Argon2 not available |
| PBKDF2-HMAC-SHA256 (OWASP) | **600,000** iterations (SHA-512: 220,000; SHA-1 legacy only: 1,400,000) | FIPS-140 required, or a platform without Argon2 |
| bcrypt | cost ≥ 10, 72-byte input limit | Server password hashing only - **not** for deriving vault keys |

**My recommendation for a desktop vault:** Argon2id with **m = 64 MiB, t = 3**, and p = 1 if you use NSec (it only supports one lane) or p = 4 with another library. Benchmark on first run and raise the cost if unlock takes < 0.5 s. Never go below the OWASP floor.

### What the products use

| Product | KDF default | Notes |
|---|---|---|
| **Bitwarden** | PBKDF2-SHA256 600,000 (minimum enforced since 2026.2.1 per its help page) | Argon2id option, defaults 32 MiB / 6 iterations / 4 lanes. It warns that >64 MiB can break iOS autofill (the extension is memory-limited) |
| **1Password** | PBKDF2-HMAC-SHA256 **650,000** (accounts created before 27 Jan 2023 that never changed password or Secret Key use fewer) | The result is XORed with an HKDF-expanded **Secret Key** (2SKD). The Secret Key characters come from a 31-character set (2-9 and letters, with I, O, U removed); the total length was not stated on the page I read |
| **KeePassXC** (develop branch source, read Nov 2026) | New databases: KDBX 4 with **Argon2d**, 64 MiB (`1 << 16` KiB), parallelism = min(CPU threads, 4), rounds chosen by a benchmark targeting **1,000 ms** (slider 100-5,000 ms) | The class default is Argon2id unless Argon2d is asked for, but the database settings widget explicitly picks Argon2d (labelled "recommended" for KeePass compatibility). A user issue argued Argon2id should be the recommended one. Previous "unverified" mark **resolved**: the default is Argon2d |

### Password normalisation
- **NIST SP 800-63B-4** (final, published July 2025, §3.1.1.2) recommends normalising Unicode passwords with **NFC** before hashing. It counts each code point as one character.
- **1Password** trims leading and trailing whitespace and applies **NFKD**.
- Pick one, record it in the header, and test passwords like `é` typed as one character vs `e` + combining accent.

### KDF benchmark on first run (C#, NSec)

Not run — check before use.
```csharp
using System.Diagnostics;
using System.Security.Cryptography;
using NSec.Cryptography;

/// Picks Argon2id params that take roughly `target` on this machine, never below OWASP's floor.
static (long mKiB, long t) BenchmarkArgon2id(TimeSpan target)
{
    long mKiB = 65_536, t = 3;                       // start at 64 MiB / t=3
    var salt = RandomNumberGenerator.GetBytes(16);
    var pw = "benchmark-not-a-secret"u8.ToArray();
    var outKey = new byte[32];
    long availableRam = GC.GetGCMemoryInfo().TotalAvailableMemoryBytes;

    while (true)
    {
        var alg = PasswordBasedKeyDerivationAlgorithm.Argon2id(
            new Argon2Parameters { MemorySize = mKiB, NumberOfPasses = t, DegreeOfParallelism = 1 });
        var sw = Stopwatch.StartNew();
        alg.DeriveBytes(pw, salt, outKey);
        sw.Stop();
        if (sw.Elapsed >= target || t >= 10) return (mKiB, t);
        // Grow memory first (better against GPUs), up to 256 MiB and only if RAM is plentiful; then passes.
        if (mKiB < 262_144 && availableRam > 8L * 1024 * 1024 * 1024) mKiB *= 2; else t++;
    }
}
// Call it off the UI thread: var (m, t) = await Task.Run(() => BenchmarkArgon2id(TimeSpan.FromMilliseconds(700)));
```

Gotchas:
- Benchmark results vary with laptop power mode. Run the benchmark plugged in, and cap memory at what the *weakest* device that opens the file can afford. A synced vault opened on a 4 GB tablet needs a lower `m`.
- The cost is decided by whoever **creates** the slot. Store the params in the file and never derive them from the machine at unlock time.
- Show the params in a "Security settings" screen with a one-click upgrade.

## Step 2: Expand or combine keys with HKDF

- Use **HKDF-SHA256** (`System.Security.Cryptography.HKDF`, .NET 5+) to split one strong key into independent subkeys with different `info` labels (`"enc"`, `"mac"`, `"auth"`). Never use one key for two purposes. Bitwarden stretches its Master Key with HKDF into an AES key and an HMAC key.
- Combining a password-KEK with a Secret Key (1Password style):

Not run — check before use.
```csharp
// kekPw = Argon2id(password), sk = 16-32 random bytes stored on each device + in the Emergency Kit
Span<byte> skPart = stackalloc byte[32];
HKDF.DeriveKey(HashAlgorithmName.SHA256, sk, skPart, salt: vaultId, info: "pmv-secret-key-v1"u8);
for (int i = 0; i < 32; i++) kekPw[i] ^= skPart[i];   // final KEK needs BOTH factors
CryptographicOperations.ZeroMemory(skPart);
```

- Test HKDF with **RFC 5869 Test Case 1**: IKM = 22 × `0x0b`, salt = `000102…0c`, info = `f0…f9`, L = 42 → OKM `3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865`.

## Step 3: Vault encryption (AEAD)

| | AES-256-GCM | XChaCha20-Poly1305 | ChaCha20-Poly1305 (IETF) |
|---|---|---|---|
| Nonce | 96-bit. Random nonces are OK only up to ~2^32 messages per key (NIST guidance) | 192-bit. Random nonces are safe for practically unlimited messages (libsodium docs) | 96-bit, same limit as GCM |
| Speed | Very fast with AES-NI | Fast in software, constant-time without special hardware | same as XChaCha |
| .NET BCL | `AesGcm` | **No** | `ChaCha20Poly1305` (check `IsSupported`) |
| NSec 26.4.0 | `AeadAlgorithm.Aes256Gcm` (check `IsSupported`; not on every CPU) | `AeadAlgorithm.XChaCha20Poly1305` | `AeadAlgorithm.ChaCha20Poly1305` |
| RustCrypto | `aes-gcm` | `chacha20poly1305::XChaCha20Poly1305` | `chacha20poly1305::ChaCha20Poly1305` |
| Nonce-reuse failure | Catastrophic (leaks the auth key) | Catastrophic too, but far less likely with random 192-bit nonces | Catastrophic |
| Used by | 1Password (AES-256-GCM) | libsodium's recommended default; Bitwarden's newer key format (see note below) | age file format (chunked, see [[Other Security and Privacy App Ideas]]) |
| Key-committing? | **No** | **No** | **No** |

> [!note] Correction (2026-11-27)
> An earlier version of this note said Bitwarden v2 accounts use "XAES-GCM". I could not confirm that. My recollection of the Bitwarden SDK is a newer XChaCha20-Poly1305 encryption type with COSE-encoded keys, alongside the legacy AES-256-CBC + HMAC-SHA256 type. Both claims are **unverified**; read the current Bitwarden security white paper before quoting either.

NSec also offers **AEGIS-128L/256**: fast, and has large nonces. Its interop outside libsodium is still thin, so it's not a v1 choice.

### Decision guide

```mermaid
flowchart TD
    A{Need zero native dependencies?} -->|Yes| B{Encrypting more than a few million messages per key?}
    B -->|No| C[AES-256-GCM via BCL AesGcm, random 12-byte nonce, rotate key per save]
    B -->|Yes / unsure| D[ChaCha20Poly1305 BCL with counter nonces per file + new key per file]
    A -->|No, libsodium OK| E[XChaCha20-Poly1305 via NSec - random 24-byte nonce, simplest to get right]
    E --> F[Need Argon2id anyway? -> NSec gives both]
```

Rules:
- Always pass **associated data** (vault id, item id, format version, header bytes). Then ciphertext can't be swapped between items or silently rolled back.
- Generate a fresh nonce for every encryption with `RandomNumberGenerator`. Never derive nonces from timestamps.
- Avoid AES-CBC without a MAC, ECB, home-made "encrypt then hash", and RSA without OAEP.

### Nonce and limit rules (quick reference)

| AEAD | Key | Nonce | Tag | Safe random-nonce budget per key | Max message size | Notes |
|---|---|---|---|---|---|---|
| AES-256-GCM | 32 B | 12 B | 16 B (never truncate) | **2^32 encryptions** (NIST SP 800-38D limit for random IVs) | ~64 GiB (2^39 − 256 bits) | Nonce reuse leaks the GHASH key, which allows forgeries, and XOR of plaintexts |
| ChaCha20-Poly1305 (RFC 8439) | 32 B | 12 B | 16 B | Treat like GCM (≈2^32 random) | ~256 GiB | Nonce reuse leaks the Poly1305 key for that nonce, plus XOR of plaintexts |
| XChaCha20-Poly1305 | 32 B | 24 B | 16 B | Practically unlimited (collision odds stay negligible far beyond 2^64 messages) | same as ChaCha20 | HChaCha20 derives a subkey from the first 16 nonce bytes |
| AES-KW / AES-KWP (RFC 3394 / 5649) | 16-32 B KEK | none | 8 B integrity check | Deterministic: same input = same output | for keys only | Fine for wrapping random keys; leaks equality of wrapped keys; in .NET 10 BCL |

Practical rules:
- One random nonce per encryption, generated by `RandomNumberGenerator.Fill`. With GCM, a fresh **key** per save of a whole-file vault keeps you far from the 2^32 budget even if a VM snapshot repeats RNG state.
- Never "increment the previous nonce" from a value stored on disk. Restoring a backup restores the counter and repeats nonces.
- Never truncate tags. Some libraries allow 12-byte GCM tags; use 16.

### Key commitment and partitioning oracles

None of the common AEADs (AES-GCM, ChaCha20-Poly1305, XChaCha20-Poly1305) is **key-committing**: an attacker can build one ciphertext that decrypts validly under two or more different keys. Len, Grubbs and Ristenpart's "partitioning oracle attacks" (USENIX Security 2021, general knowledge) showed how this lets an attacker test many candidate passwords per online query when a server or client tries a password-derived key against attacker-supplied ciphertext.

When it matters for you:
- **Single-key local vault, attacker can't get you to try many keys against their ciphertext**: low risk.
- **Server sync, shared vaults, a client that decrypts blobs a malicious server picks**: real risk, especially combined with the malicious-server attacks below.

Cheap fix: store a **key commitment** next to each wrapped key or blob, e.g. `commit = HMAC-SHA256(HKDF(key, info="commit"), ad)` (32 bytes), and check it with `CryptographicOperations.FixedTimeEquals` before trusting a decryption. Or derive the encryption key and a commitment from the same root with HKDF and include the commitment in the AD. This is a known pattern (sometimes called "CTX" or "key-committing AEAD via padding/hash"); have it reviewed rather than inventing variants.

### AES key wrap (.NET 10) as an alternative for slots

.NET 10 added AES Key Wrap with Padding (RFC 5649) as instance methods on `Aes` (`EncryptKeyWrapPadded` / `DecryptKeyWrapPadded`, per Microsoft's "What's new in .NET 10 libraries"). It needs no nonce, so there is no nonce to get wrong. Trade-offs:
- It doesn't take associated data, so you lose the "KDF params bound into the wrap" property unless you MAC the slot separately.
- Wrapping the same key with the same KEK always gives the same bytes.
- Stick with AEAD-with-AD for v1 slots; AES-KWP is useful when interoperating with CMS or HSM-style formats.

### All-BCL AES-256-GCM wrap (no native dependency)

Not run — check before use.
```csharp
using System.Security.Cryptography;

static byte[] WrapKeyAesGcm(ReadOnlySpan<byte> kek, ReadOnlySpan<byte> vaultKey, ReadOnlySpan<byte> ad)
{
    // Layout: nonce(12) || ciphertext(32) || tag(16)
    var output = new byte[12 + vaultKey.Length + 16];
    var nonce = output.AsSpan(0, 12);
    RandomNumberGenerator.Fill(nonce);
    using var gcm = new AesGcm(kek, tagSizeInBytes: 16);       // .NET 8+ constructor with explicit tag size
    gcm.Encrypt(nonce, vaultKey, output.AsSpan(12, vaultKey.Length), output.AsSpan(12 + vaultKey.Length), ad);
    return output;
}

static bool UnwrapKeyAesGcm(ReadOnlySpan<byte> kek, ReadOnlySpan<byte> blob, ReadOnlySpan<byte> ad, Span<byte> vaultKey)
{
    if (blob.Length != 12 + vaultKey.Length + 16) return false;
    using var gcm = new AesGcm(kek, tagSizeInBytes: 16);
    try { gcm.Decrypt(blob[..12], blob.Slice(12, vaultKey.Length), blob[^16..], vaultKey, ad); return true; }
    catch (AuthenticationTagMismatchException) { CryptographicOperations.ZeroMemory(vaultKey); return false; }
}
```

## Step 4: Sharing and recovery keys

- Each user gets an **asymmetric key pair** (Bitwarden: RSA; 1Password: RSA-OAEP 2048). Shared vault or org keys are wrapped to each member's public key.
- **Emergency access** (Bitwarden): the user key is encrypted to a trusted contact's public key. The contact can use it after approval or after a waiting period. This needs a server to enforce the wait.
- **Admin account recovery** (Bitwarden business): the user key is also wrapped with the org's public key.
- For new designs, OWASP suggests an established hybrid scheme like **HPKE** (RFC 9180) rather than raw RSA, and notes that post-quantum migration (hybrid ML-KEM) is coming. Geralt (a libsodium-based .NET 10+ library) already lists X-Wing/ML-KEM-768, and .NET 10's BCL ships `MLKem` (FIPS 203) where the OS supports it. Symmetric vault encryption (AES-256/ChaCha20) doesn't need post-quantum changes. Details: [[Post-Quantum Crypto for App Developers]].
- **Public keys must be authenticated.** If the server hands out members' public keys, a malicious server can substitute its own and read everything shared afterwards. Show a key fingerprint or safety number that members can compare, or sign membership changes with a key the client already trusts. This was one of the attack classes in the 2026 ETH Zurich study ([[Secure Sharing and Emergency Access]]).
- **Offline recovery for a small team without a server:** a printed recovery key in a second key slot ([[Encrypted Vault Build Walkthrough - Vault v1 Spec#9. Recovery key format|recovery key format]]).

## Step 5: Zero-knowledge sync

Rules for "the server can't read your vault":
1. All encryption and decryption happens on the client. The server stores opaque blobs.
2. The login secret sent to the server is derived separately from the encryption key (a hash of the master key, or an SRP verifier). The server hashes it again before storing it.
3. **Encrypt metadata too**: URLs, item names, folder names. LastPass left URLs unencrypted, and that leaked users' browsing habits after the 2022 breach.
4. Use versioned blobs with revision numbers for conflict handling. Never let the server "merge" plaintext.
5. The cheapest zero-knowledge sync for a small team: write the encrypted vault file into the user's own cloud folder (OneDrive/Dropbox/iCloud), like KeePassXC users do. Add a three-way merge for conflicting copies (full algorithm in the [[Encrypted Vault Build Walkthrough - Vault v1 Spec#8. Sync and conflict handling (file in a cloud folder)|walkthrough]]).

| Sync option | Cost to you | Zero-knowledge? | Conflict handling | Good for |
|---|---|---|---|---|
| User's cloud folder | none | yes (opaque file) | client-side three-way merge | v1, offline-first sellers |
| WebDAV / Nextcloud | none | yes | same | power users |
| Your own sync server (item blobs + revisions) | hosting, ops, breach liability | yes if designed right | per-item revisions on server | subscription product |
| Self-host option (Docker) | support time | yes | as server | trust-focused buyers |

### Design against a malicious server, not just a breached one

"Zero-knowledge" usually means "a passive attacker who copies the database learns nothing useful". In February 2026 researchers from ETH Zurich and Università della Svizzera italiana published *Zero Knowledge (About) Encryption* (IACR ePrint 2026/058, USENIX Security 2026). They modelled a **fully malicious server** and reported 25 attacks: 12 on Bitwarden, 7 on LastPass and 6 on Dashlane, with 1Password's item-level encryption and sharing limits treated by the vendor as known architectural limits. The attack groups they described:

| Attack class | What a hostile server does | Design rule for you |
|---|---|---|
| Key escrow / account recovery | Abuses admin-recovery or escrow flows to obtain user keys | Make recovery explicit, opt-in, visible to the user, and authenticated end to end; avoid silent org escrow |
| Legacy-crypto downgrade | Serves data in an old format (e.g. unauthenticated or weaker mode) that the client still accepts for compatibility | Version every blob; refuse downgrades once a vault is upgraded; record the minimum accepted version in authenticated data |
| Unauthenticated metadata / structure | Moves, swaps or reorders encrypted fields between items | Bind item id, field name and vault id into AD for every field |
| Sharing / public-key substitution | Gives clients the wrong public key for a member | Fingerprints, signed membership logs |

Vendor responses differed (Bitwarden said all issues were resolved; Dashlane shipped a fix on 2025-11-05; LastPass disputed some severity ratings), so treat this as a design checklist rather than a scoreboard. Sources are in [[Security Mistakes, Incidents and Threat Model]].

For a v1 offline vault in the user's own cloud folder, the cloud provider plays the "server" role: it can serve old or modified files. That is why the v1 spec authenticates the whole header, tracks revisions and never auto-accepts a lower version.

## Edge cases and failure modes

| Case | What goes wrong | Mitigation |
|---|---|---|
| User forgets password, no recovery key | Data permanently lost | Make the recovery-key step part of onboarding; type-back check |
| KDF params from a hostile file (m = 4 GiB) | App freezes or crashes | Bounds-check before deriving |
| Vault opened on a low-RAM device | `CryptographicException` (allocation refused) | Catch it, explain, offer a lower-memory profile on a re-wrap |
| Password with emoji/accents | Can't unlock on another OS/keyboard | NFC normalise; test vectors with composed and decomposed forms |
| Clock wrong | Nothing should break | Never use time in key derivation |
| Nonce RNG failure (VM snapshot restore) | Possible nonce reuse with 96-bit nonces | XChaCha (192-bit) makes collisions practically impossible; new key per save for GCM |

## Testing advice

- Unit-test every primitive with RFC vectors (HKDF RFC 5869; Argon2 via the RFC 9106 §5.3 Argon2id vector on an implementation that supports secret/AD, plus a cross-check against NSec; see [[Crypto Libraries - Don't Roll Your Own]]).
- Property test: every single-bit flip of a stored vault makes unlock fail.
- Round-trip a fixture vault created by version 1.0 in every later release.
- Fuzz the header parser ([[Security Code Review Checklist - Apps That Hold Secrets]]).

## Decision guide

| If… | Then… |
|---|---|
| You want one library for KDF + AEAD + signatures on .NET 8/9 | NSec (Argon2id p = 1, XChaCha20-Poly1305, Ed25519) |
| You must have zero native DLLs | BCL: PBKDF2-SHA256 ≥ 600,000 + `AesGcm` + `HKDF`, fresh key per save |
| You need FIPS 140 validated primitives | PBKDF2-HMAC-SHA256 + AES-256-GCM through the OS provider |
| Vault is opened on phones/tablets too | Cap Argon2id memory at what the weakest device can afford (Bitwarden warns > 64 MiB can break iOS autofill) |
| You will run a sync server | Separate auth secret, per-item revisions, authenticated public keys, no silent escrow, downgrade refusal |
| You want the strongest protection for a stolen vault | Add a Secret Key / device key factor (1Password-style 2SKD) |
| You need sharing | Per-item or per-collection keys wrapped to members' public keys (HPKE/X25519 now, hybrid ML-KEM later) |
| You only store data locally, one user | Envelope encryption + key slots; skip per-item keys until v2 |

## Quick reference

| Item | Value used in the PMV example format | Source / reason |
|---|---|---|
| Password normalisation | NFC, then UTF-8 | NIST SP 800-63B-4 §3.1.1.2 (SHOULD apply NFC) |
| KDF | Argon2id, m = 64 MiB, t = 3, p = 1 (NSec) | RFC 9106 "second recommended" memory; OWASP floor 19 MiB / t = 2 |
| Salt | 16 random bytes per slot | RFC 9106 recommends 128-bit salts; libsodium requires exactly 16 |
| KEK / vault key | 32 bytes each | AES-256 / ChaCha20 key size |
| AEAD | XChaCha20-Poly1305, 24-byte nonce, 16-byte tag | libsodium recommended default |
| Subkeys | HKDF-SHA256 with distinct `info` labels | RFC 5869 |
| Recovery KEK | HKDF-SHA256(recovery key, salt = vault id) | Input is 256 random bits, so no slow KDF needed |
| Constant-time compare | `CryptographicOperations.FixedTimeEquals` | .NET BCL |
| Wipe | `CryptographicOperations.ZeroMemory` on pinned buffers | .NET BCL (strings can't be wiped) |

## What the KDF actually buys: cracking-cost arithmetic

An attacker with a stolen vault file tries guesses offline. Average guesses needed = 2^(H−1) for a password with H bits of entropy. The KDF sets the price of each guess. The rate below is an **assumption for illustration** (Argon2id at 64 MiB, t = 3 is memory-bound; real GPU rates depend on hardware and implementation, **unverified**): 1,000 guesses per second per GPU, on a rig of 100 GPUs = 10^5 guesses/s.

| Master password | Entropy (approx.) | Average guesses | Time at 10^5 guesses/s |
|---|---|---|---|
| 8 random lowercase letters | 37.6 bits | 1.0 × 10^11 | about 12 days |
| Common word + 2 digits + "!" from a wordlist | under 30 bits | under 5 × 10^8 | under 2 hours |
| 4 Diceware words (7,776-word list) | 51.7 bits | 1.8 × 10^15 | about 570 years |
| 5 Diceware words | 64.6 bits | 1.4 × 10^19 | about 4.5 million years |
| Any password + 128-bit Secret Key | ≥ 128 bits | 2^127 | not feasible |

Two lessons: the KDF turns a "days" password into a "years" one only if the password has real entropy, and a device-held Secret Key removes the password from the attacker's equation entirely (they need a device or the Emergency Kit too). PBKDF2 at 600,000 iterations is much cheaper per guess on GPUs than memory-hard Argon2id, so the same password falls faster.

## Worked example

Goal: apply this note's two biggest "extra" recommendations to the PMV v1 vault without breaking the format: (a) an optional **Secret Key** slot (1Password-style two-secret key derivation) and (b) a **key commitment** check on slot unwraps. Both use the existing `KeySlot` layout and `PmvCrypto` helpers from [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].

**Step 1 - pick a slot type number that doesn't collide.** Types 1-3 are v1; 4-6 are reserved for hardware keys ([[Hardware Key Unlock]]). Use **7 = password (Argon2id) + Secret Key**. It reuses the 102-byte slot value (m, t, p and salt describe the Argon2id half). As with hardware slots, ship a parser update that tolerates unknown slot types *before* writing type-7 slots.

**Step 2 - generate and store the Secret Key.** 16 random bytes (128 bits). Store it on each device outside the vault file, protected with DPAPI for the current user, and print it on the Emergency Kit. Never store it inside the vault file or in the same cloud folder.

Not run — check before use.
```csharp
using System.Security.Cryptography;

public static class SecretKeyStore
{
    static string PathFor(ReadOnlySpan<byte> vaultId) => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "ExampleApp", "secretkeys", Convert.ToHexString(vaultId) + ".bin");

    public static byte[] Create(ReadOnlySpan<byte> vaultId)
    {
        var sk = PmvCrypto.SecretBuffer(16); RandomNumberGenerator.Fill(sk);
        var blob = ProtectedData.Protect(sk, optionalEntropy: vaultId.ToArray(), DataProtectionScope.CurrentUser);
        var path = PathFor(vaultId);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllBytes(path, blob);
        return sk;   // caller shows it once as Base32 on the Emergency Kit, then wipes
    }

    public static byte[]? TryLoad(ReadOnlySpan<byte> vaultId)
    {
        var path = PathFor(vaultId);
        if (!File.Exists(path)) return null;           // new device: ask the user to type it from the kit
        return ProtectedData.Unprotect(File.ReadAllBytes(path), vaultId.ToArray(), DataProtectionScope.CurrentUser);
    }
}
```

**Step 3 - derive the two-secret KEK.** Exactly the combination shown in Step 2 of this note: Argon2id(password) XOR HKDF(Secret Key). The XOR means the result needs both inputs; HKDF on the Secret Key binds it to this vault id and label (`pmv-secret-key-v1`, already listed in the spec's quick reference).

Not run — check before use.
```csharp
static void DeriveTwoSecretKek(ReadOnlySpan<byte> pwBytes, ReadOnlySpan<byte> secretKey, KeySlot s,
                               ReadOnlySpan<byte> vaultId, Span<byte> kek)
{
    PmvCrypto.DeriveArgon2id(pwBytes, s.Salt, s.MKiB, s.T, kek);                 // password half
    Span<byte> skPart = stackalloc byte[32];
    try
    {
        HKDF.DeriveKey(HashAlgorithmName.SHA256, secretKey, skPart, salt: vaultId, info: "pmv-secret-key-v1"u8);
        for (int i = 0; i < 32; i++) kek[i] ^= skPart[i];
    }
    finally { CryptographicOperations.ZeroMemory(skPart); }
}
```

The slot is then wrapped and unwrapped with the same `PmvCrypto.Seal`/`Open` and `KeySlot.WrapAd(vaultId)` as type 1, so the slot type (7) and the Argon2id parameters are still bound into the AD.

**Step 4 - add a key commitment for slots.** XChaCha20-Poly1305 is not key-committing. For a local file this is low risk, but adding a 32-byte commitment costs nothing and protects you once a server or shared blobs appear. Put it in an **optional** TLV so v1.0 readers skip it: type `0x82` = `slot_commitments`, value = repeated `slot_id (1) ‖ commit (32)`.

Not run — check before use.
```csharp
static byte[] SlotCommitment(ReadOnlySpan<byte> kek, ReadOnlySpan<byte> slotAd)
{
    Span<byte> ck = stackalloc byte[32];
    try
    {
        HKDF.DeriveKey(HashAlgorithmName.SHA256, kek, ck, salt: ReadOnlySpan<byte>.Empty, info: "pmv-commit-v1"u8);
        return HMACSHA256.HashData(ck, slotAd);
    }
    finally { CryptographicOperations.ZeroMemory(ck); }
}

// At unlock, before trusting a successful Open():
//   if (commitments.TryGetValue(s.Id, out var expected) &&
//       !CryptographicOperations.FixedTimeEquals(expected, SlotCommitment(kek, s.WrapAd(vaultId))))
//       treat as "wrong password" (E_WRONG_PW) and wipe the unwrapped key.
```

Because the header is the body's AD, an attacker can't strip the `0x82` record without breaking the body; but a reader must still decide what to do if a slot has no commitment. Rule: once a vault has commitments, a missing entry for a slot is an error (record the "has commitments" fact in a critical field in v2).

**Step 5 - unlock order with both features.** For each password-type slot: derive the KEK (type 1, 3 or 7), check the commitment if present, then `Open` the wrapped vault key. Only type-7 slots need the Secret Key; if `SecretKeyStore.TryLoad` returns null, show "This vault needs your Secret Key - find it on your Emergency Kit" instead of "wrong password".

**Step 6 - what to test.**
- Type-7 slot: correct password + correct Secret Key opens; correct password + wrong Secret Key fails with `E_WRONG_PW`; correct Secret Key + wrong password fails the same way.
- Changing one bit of the stored commitment makes unlock fail even though `Open` would succeed.
- A v1.0 build opens a file that has a `0x82` record (optional, skipped) and type-1 slots; it reports "made by a newer version" (not "damaged") for a type-7-only vault once the tolerant parser is in.
- `SecretKeyStore` blob from one Windows user can't be unprotected by another user (DPAPI scope).

## Pitfalls

| Pitfall | Why it hurts | Fix |
|---|---|---|
| Encrypting data directly with the password-derived key | Password change = full re-encrypt; KDF output reused everywhere | Wrap a random vault key |
| KDF params read from the file without limits | A crafted file asks for 4 GiB and freezes or crashes the app | Min/max bounds before deriving |
| KDF params not bound to the wrap | Attacker lowers `t`/`m` in the header to speed up cracking of *future* saves | Put params in the slot AD |
| Metadata left in plaintext | LastPass 2022: URLs readable after the breach | Encrypt titles, URLs, folders, tags |
| Reusing a GCM nonce, or using counters stored on disk | Catastrophic: forgeries + plaintext XOR | Random nonces, new key per save, or XChaCha |
| Trusting the server for public keys | Malicious server reads shared items | Fingerprints / signed membership |
| Accepting old formats forever | Downgrade attacks (ETH Zurich 2026) | Minimum version per vault, authenticated |
| Different normalisation on two platforms | User can't unlock on the other device | Record normalisation in the header, test composed vs decomposed input |
| Benchmarking the KDF at unlock time | Same file gets different params per machine | Params are fixed when the slot is written |
| Telling users "wrong password" vs "tampered" before any slot opens | Leaks an oracle and confuses users | One generic error until a slot opens |

## Feature ideas to reuse

- A "Security settings" screen showing the KDF algorithm and parameters, with a one-click "upgrade to current recommendation".
- A KDF benchmark on first launch that picks parameters for this device.
- A 1Password-style Emergency Kit PDF/printout with the Secret Key or recovery key and instructions, generated locally.
- The envelope encryption + key slots pattern, reused in any app that stores private data (notes, journals, file vaults).

## FAQ

**Why not encrypt the vault directly with the Argon2id output?**
Then every password change re-encrypts everything, and recovery keys or hardware keys can't open the same vault. Wrapping a random vault key in slots solves both (Step 1 and the [[Encrypted Vault Build Walkthrough - Vault v1 Spec|v1 spec]]).

**Is p = 1 a weakness compared with RFC 9106's p = 4?**
Not a meaningful one for security: parallelism mainly lets defenders use more cores in the same wall-clock time. With p = 1, raise t or m to reach your time target instead.

**Should I use Argon2d like KeePassXC's default?**
No. Argon2id resists side-channel attacks better and is what RFC 9106 and OWASP recommend. KeePassXC picks Argon2d mainly for KeePass compatibility.

**What does "zero-knowledge" honestly mean for PMV v1?**
The vault file is encrypted end to end before it touches OneDrive or Dropbox, and nothing leaves the device unencrypted. It doesn't protect against malware running as the user while unlocked; see [[Security Mistakes, Incidents and Threat Model]].

**Do I need key commitment?**
For a single-user local file, it's optional. Once you decrypt blobs a server chooses (sync, sharing), add it; the worked example shows a cheap HMAC-based version.

**Is the Secret Key worth the extra UX?**
For a product that syncs through a server, yes: a stolen server copy becomes useless without a device or Emergency Kit. For an offline vault, offer it as an advanced option, because losing both the device and the kit locks the user out.

**AES-256-GCM or XChaCha20-Poly1305?**
XChaCha20-Poly1305 if you already ship libsodium (NSec), because random 24-byte nonces remove a whole class of bugs. AES-GCM via the BCL is fine with a fresh key per save; see [[Crypto Libraries - Don't Roll Your Own]].

**What has to change for a sync server?**
A separate auth secret, per-item revisions, authenticated public keys, downgrade refusal and device-registration rate limits. See [[Server Sync Design for End-to-End Encrypted Apps]].

## Unverified / changes fast

- The cracking-cost table uses an assumed GPU rate of 1,000 Argon2id (64 MiB, t = 3) guesses per second per GPU; measure or cite a benchmark before quoting numbers publicly.
- Slot type 7 and optional TLV `0x82` are this note's own proposals; they are not yet in the v1 spec tables.
- Bitwarden's newer cipher type (XChaCha20-Poly1305 vs the "XAES-GCM" claim in an earlier version): **unverified**.
- Bitwarden's PBKDF2 minimum "enforced since 2026.2.1" comes from its help page as read in Nov 2026; vendor defaults change.
- 1Password's Secret Key length (34 characters including a version and account id, about 128 bits of randomness) is from general knowledge: **unverified**.
- Whether OWASP's Argon2id table changed during 2026: secondary sources (Feb 2026) still quote 19 MiB / t = 2 / p = 1; I did not re-read the live cheat sheet this month.
- The status of each ETH Zurich finding per vendor (fixed / disputed) changes as vendors patch.
- Partitioning-oracle details and the key-commitment construction are from general knowledge; get a reviewer to check any commitment scheme you build.

## Real-world references

- [[Architecture Case Studies - Desktop, Editors and Security Apps]] - 1Password 2SKD and SRP (sections 10), Bitwarden zero-knowledge and whitepaper (11), Signal (12).
- [[Postmortems - Security Breaches in Password Managers and Auth]] - LastPass 2022 (plaintext URLs, low legacy iterations), Dashlane 2026-05/06 (device registration brute force led to vault downloads), mSecure 2026-11 (publish your crypto design before you need it).
- [[Reference Repos - Security and Password Apps]] - Group 8: Bitwarden whitepaper, KeePass security page, Aegis vault format, Cryptomator architecture, age spec.
- [[Standards, RFCs and Specs Every App Developer Meets]] - RFC 9106, RFC 5869, NIST SP 800-38D, NIST SP 800-63-4.
- 1Password security design (2SKD) - https://agilebits.github.io/security-design/
- Bitwarden Security Whitepaper - https://bitwarden.com/help/bitwarden-security-white-paper/
- Scarlata et al., "Zero Knowledge (About) Encryption" (IACR ePrint 2026/058) - https://eprint.iacr.org/2026/058

## Sources

Checked 2026-11 unless noted.
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — Argon2id/scrypt/PBKDF2 minimums (live page not re-read in 2026-11; table cross-checked against secondary sources)
- https://pages.nist.gov/800-63-4/sp800-63b/authenticators/ — §3.1.1.2: NFC normalisation (SHOULD), code points counted as one character (SHALL), salt ≥ 32 bits
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-10/libraries — .NET 10 AES-KWP (`EncryptKeyWrapPadded`/`DecryptKeyWrapPadded`), MLKem
- https://eprint.iacr.org/2026/058 — ETH Zurich/USI malicious-server analysis (25 attacks)
- https://www.usenix.org/conference/usenixsecurity26/presentation/scarlata — same paper, USENIX Security 2026
- https://www.itnews.com.au/news/researchers-find-critical-vulnerabilities-in-cloud-based-password-managers-623661 — vendor responses (Bitwarden resolved, Dashlane fix 2025-11-05, LastPass disputes severity)
- https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
- https://www.rfc-editor.org/rfc/rfc9106.html
- https://www.rfc-editor.org/rfc/rfc5869.html
- https://bitwarden.com/help/bitwarden-security-white-paper/
- https://bitwarden.com/help/kdf-algorithms/
- https://agilebits.github.io/security-design/
- https://agilebits.github.io/security-design/deepKeys.html
- https://doc.libsodium.org/secret-key_cryptography/aead/chacha20-poly1305/xchacha20-poly1305_construction
- https://pages.nist.gov/800-63-4/sp800-63b.html
- https://csrc.nist.gov/pubs/sp/800/63/b/4/final
- https://nsec.rocks/docs/api/nsec.cryptography.aeadalgorithm
- https://nsec.rocks/docs/api/nsec.cryptography.argon2parameters
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/gui/dbsettings/DatabaseSettingsWidgetEncryption.cpp
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/crypto/kdf/Argon2Kdf.h
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/crypto/kdf/Kdf.h
- https://github.com/keepassxreboot/keepassxc/issues/10558
- https://github.com/samuel-lucas6/Geralt

## Related

- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — this design as a byte-level file format with code
- [[Crypto Libraries - Don't Roll Your Own]] — which library implements each primitive
- [[Vault Formats and Import-Export]] — KDBX, Bitwarden JSON, CXF
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — protecting the unlocked state
- [[Secure Sharing and Emergency Access]] — per-item keys, public-key wrapping, recovery
- [[Post-Quantum Crypto for App Developers]] — ML-KEM, hybrid KEMs, what to change
- [[Security Mistakes, Incidents and Threat Model]] — incidents that shaped these rules
- [[Security Apps MOC]]
