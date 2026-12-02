---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, e2ee, sharing, recovery, cryptography]
source: claude-chat
cssclasses: [sec-security]
type: concept
summary: "How to add sharing (items, collections, family vaults), emergency access and account recovery to an end-to-end encrypted app without letting the server read data: per-item keys, public-key wrapping (X25519/HPKE now, hybrid ML-KEM later), public-key authentication, server-enforced waiting periods, revocation, and the 2026 malicious-server lessons."
use-when: ["adding item, notebook, folder or vault sharing to an encrypted notes app, secure file-sharing tool, authenticator or password manager", "designing emergency access with a waiting period", "designing account recovery or admin recovery without silent key escrow", "revoking a member's access after sharing", "reviewing a sharing design against a malicious server"]
stack: [csharp, dotnet, nsec, libsodium, x25519, hpke]
level: advanced
---

# Secure Sharing and Emergency Access

Sharing and recovery are where end-to-end encrypted products most often break their own promises. They need public-key crypto, a server that coordinates without being trusted, and careful thought about who can add keys to whom. The same design covers a shared notebook in an encrypted journal, a shared folder in a secure file-sharing app, a team's shared authenticator entries and a family password collection. This note is a design guide for a small team's v2, after the offline v1 vault ([[Encrypted Vault Build Walkthrough - Vault v1 Spec]]) works.

> [!summary] TL;DR
> - Give every shareable unit (item, collection, vault) its own random **content key**; the content key is wrapped for each member's **public key**. Sharing = wrap one 32-byte key; it never re-encrypts the data.
> - Use an established public-key scheme: libsodium `crypto_box_seal` (X25519 + XSalsa20-Poly1305) or **HPKE** (RFC 9180) now; plan a **hybrid X25519 + ML-KEM-768** upgrade ([[Post-Quantum Crypto for App Developers]]).
> - The server distributes public keys, so it can lie about them. **Authenticate public keys**: fingerprints/safety numbers, signed membership changes, or key transparency. This was a core attack class in the 2026 ETH Zurich/USI study.
> - Emergency access = the user's key wrapped to a trusted contact, plus a **server-enforced waiting period** the owner can cancel. Make it visible, opt-in and logged.
> - Revoking access means **rotating the content key** and re-encrypting what the removed member could read; they may already have copied it. Say so.
> - Avoid silent escrow (admin recovery keys the user can't see). Offline recovery via a printed recovery key needs no server at all.

## Use this note when

- You're planning sharing, families, teams, emergency access or recovery.
- You're reviewing a design that wraps keys to other people.

Read instead:
- The key hierarchy basics: [[Password Manager Architecture]].
- Incidents and the malicious-server study: [[Security Mistakes, Incidents and Threat Model]].
- Server and auth plumbing: [[Backend Services and Auth]], [[Auth Protocols OAuth OIDC JWT and Passkeys]].

## 1. Key hierarchy with sharing

```mermaid
flowchart TD
    MP[Account password] -->|Argon2id| KEK
    KEK -->|unwrap| UK["User key (symmetric, 32 B)"]
    UK -->|decrypts| PRIV["User private key (X25519 / later + ML-KEM)"]
    PUB["User public key (published via server)"]
    CK1["Collection key A (random 32 B)"] -->|AEAD| ITEMS1[Items in collection A]
    PRIV -->|unseal| CK1
    PUB -.->|"others seal CK for this user"| CK1
    UK -->|"wraps own personal items' keys"| IK[Personal item keys]
```

- Each user: a long-term key pair. The private key is stored encrypted under the user key; the public key is published.
- Each collection or shared item: a random content key. For every member, the server stores `Seal(memberPublicKey, contentKey, AD = collectionId ‖ memberId ‖ keyVersion)`.
- Items inside a collection are encrypted under the content key (per-item keys under it if you want per-item sharing too).

## 2. Sealing a key to a member (libsodium sealed box via NSec)

NSec exposes X25519 key agreement but not `crypto_box_seal` directly (as far as I know). A compact, reviewable way to build "encrypt a key to a public key" from NSec primitives is an ephemeral X25519 + HKDF + XChaCha20-Poly1305 construction — essentially a minimal HPKE-like "base mode". Prefer a real HPKE library when one exists for your stack.

Not run — check before use.
```csharp
using NSec.Cryptography;
using System.Security.Cryptography;

public static class KeySeal
{
    static readonly KeyAgreementAlgorithm X = KeyAgreementAlgorithm.X25519;
    static readonly AeadAlgorithm Aead = AeadAlgorithm.XChaCha20Poly1305;

    /// Output: ephemeralPub(32) || nonce(24) || ciphertext(32+16)
    public static byte[] Seal(PublicKey recipient, ReadOnlySpan<byte> contentKey, ReadOnlySpan<byte> context)
    {
        using var eph = Key.Create(X);
        using var shared = X.Agree(eph, recipient) ?? throw new CryptographicException("Bad public key");
        byte[] ephPub = eph.PublicKey.Export(KeyBlobFormat.RawPublicKey);
        byte[] rcpPub = recipient.Export(KeyBlobFormat.RawPublicKey);

        // Bind both public keys and the context (collection id, member id, key version) into the KDF.
        byte[] info = [.. "myapp-seal-v1"u8, .. ephPub, .. rcpPub, .. context];
        using var wrapKey = KeyDerivationAlgorithm.HkdfSha256.DeriveKey(
            shared, salt: ReadOnlySpan<byte>.Empty, info: info, Aead);

        byte[] nonce = RandomNumberGenerator.GetBytes(Aead.NonceSize);
        byte[] ct = Aead.Encrypt(wrapKey, nonce, context, contentKey);
        return [.. ephPub, .. nonce, .. ct];
    }
}
// Open(): split the blob, Agree(recipientPrivate, ephemeralPublic), same HKDF info, Aead.Decrypt with the same AD.
```

API names (`KeyAgreementAlgorithm.X25519`, `Agree`, `KeyDerivationAlgorithm.HkdfSha256.DeriveKey`, `SharedSecret`) follow NSec's documented model as I remember it — **verify** against nsec.rocks before compiling. Have this construction reviewed, or replace it with HPKE (RFC 9180, mode_base, DHKEM(X25519, HKDF-SHA256), HKDF-SHA256, ChaCha20-Poly1305) from a maintained library.

## 3. Authenticating public keys (the part people skip)

If Alice's client asks the server "what is Bob's public key?" and wraps the collection key to whatever comes back, a malicious server can answer with its own key and read the collection. Options, cheapest first:

| Method | How | UX cost |
|---|---|---|
| Fingerprint comparison | Show a short safety number (e.g. first 60 bits of SHA-256 over both public keys, as 12 digits) that Alice and Bob compare out of band. **Correction 2026-11-28:** 12 decimal digits hold only about 40 bits, which a malicious server can brute-force; use about 100 bits (6 groups of 5 digits), see section 8.3 | One-time check per contact |
| Trust on first use + change alerts | Pin the first key seen; loudly warn if it changes | Low; still vulnerable on first contact |
| Signed membership log | Each membership change is signed by an existing admin's identity key; clients verify the chain | Medium build effort |
| Key transparency log | Server publishes an append-only log clients audit (as in modern messengers) | High build effort |

For a family plan: TOFU + change alerts + an optional "verify family member" screen with the safety number is a reasonable v2.

## 4. Emergency access

Goal: a trusted contact can get into Alice's vault if Alice is unavailable, but Alice can stop it.

```mermaid
sequenceDiagram
    participant A as Alice (owner)
    participant S as Server
    participant B as Bob (trusted contact)
    A->>S: grant: Seal(Bob.pub, AliceUserKey), waitDays=7  (after verifying Bob's fingerprint)
    B->>S: request access
    S->>A: notify (email + in-app): "Bob requested access. Reject within 7 days."
    alt Alice rejects
        A->>S: reject -> request closed
    else 7 days pass
        S->>B: release sealed blob
        B->>B: unseal with Bob.private -> Alice's user key -> read-only view (or takeover)
    end
```

Design rules:
- The **waiting period is enforced by the server** (it withholds the sealed blob), so the server is trusted for *timing* but never sees the key. A malicious server could release early — that is the accepted trade-off; say it in your security docs.
- Offer "view only" vs "takeover" grants. Takeover lets Bob reset Alice's account password; view only gives a read-only copy.
- Notify Alice on every channel you have, and log grants, requests and releases visibly in her account.
- Rotating Alice's user key must re-seal for every active grant (or revoke them).
- Bitwarden's emergency access follows this model (user key encrypted to the grantee's public key, waiting period); NordPass offers a similar feature (see [[Password Manager Teardowns]]).

Offline-only alternative (no server): a printed **recovery kit** given to the trusted person, optionally split with Shamir's secret sharing (e.g. 2 of 3 family members) — but Shamir splitting is easy to get wrong; use a reviewed library, and test reconstruction from every allowed subset.

## 5. Account recovery and admin recovery

| Approach | Who can decrypt | Risk | Verdict |
|---|---|---|---|
| Printed recovery key (second key slot) | Only whoever holds the paper | Lost paper = lost data | Best default |
| Recovery via trusted contact (above) | Contact after the wait | Server timing trust | Good opt-in |
| Org admin recovery (user key wrapped to an org key) | Org admins | A malicious server/admin path to every vault in the org | Only for businesses, explicit, visible to the user |
| "Forgot password" email reset that restores access | You | Breaks end-to-end encryption | Never |

The 2026 ETH Zurich/USI analysis found that key-escrow and account-recovery mechanisms were a main route to attacks on Bitwarden and LastPass under a malicious server. If you build org recovery: require the user's explicit enrolment, show it in the UI, sign the org public key with something the client can verify, and log every use.

## 6. Revocation

1. Remove the member's wrapped key from the server.
2. Generate a **new content key**, re-encrypt the collection's items (or their item keys) under it, and wrap it for remaining members. Bump `keyVersion`.
3. Tell the owner: "Bob can no longer see new changes. Anything Bob already saw may have been copied; change any passwords, codes or keys in it."
4. Offer a one-click "secrets Bob could see" list (all items in the collection) so the owner can rotate passwords, regenerate keys or re-share files.

Lazy rotation (re-encrypt on next write) is cheaper but leaves old data readable with the old key; only do it if you also re-wrap on access.

## 7. Binding everything with associated data

Every wrapped key and encrypted field should carry AD that names exactly where it belongs, so a server can't move ciphertext around:

| Object | AD fields |
|---|---|
| Content key wrap | `"seal-v1"`, collection id, member id, key version |
| Item in collection | `"item-v1"`, collection id, item id, key version, schema version |
| Emergency grant | `"ea-v1"`, owner id, grantee id, grant id, grant type (view/takeover) |
| Org recovery wrap | `"orgrec-v1"`, org id, user id, org key fingerprint |

## 8. Exact formats, sizes and parameters

### 8.1 Seal formats compared

| Scheme | Wire layout | Overhead for a 32-byte key | Notes |
|---|---|---|---|
| libsodium `crypto_box_seal` | `ephemeral_pk (32) ‖ box (32 + 16 MAC)` | 48 bytes (`crypto_box_SEALBYTES`) → 80 bytes total | X25519 + XSalsa20-Poly1305; nonce = BLAKE2b(eph_pk ‖ recipient_pk), so there is no nonce on the wire. **No associated data and no sender authentication** |
| This note's `KeySeal` (section 2) | `eph_pk (32) ‖ nonce (24) ‖ ct (32 + 16)` | 72 bytes → 104 bytes total | X25519 + HKDF-SHA256 + XChaCha20-Poly1305, context bound in both HKDF info and AEAD AD |
| HPKE RFC 9180, mode_base, suite `0x0020 / 0x0001 / 0x0003` | `enc (32) ‖ ct (32 + 16)` | 48 bytes → 80 bytes total | KEM `DHKEM(X25519, HKDF-SHA256)` = `0x0020`, KDF `HKDF-SHA256` = `0x0001`, AEAD `ChaCha20Poly1305` = `0x0003`. `info` and `aad` parameters carry your context. Standard, with published test vectors (RFC 9180 Appendix A) |
| Hybrid X25519 + ML-KEM-768 (worked example in [[Post-Quantum Crypto for App Developers]]) | `ver (1) ‖ eph_pk (32) ‖ mlkem_ct (1,088) ‖ nonce (24) ‖ ct (48)` | 1,193 bytes total | Safe if either primitive holds |

Store a 1-byte format id in front of every seal on the server (`1` = KeySeal v1, `2` = HPKE base, `3` = hybrid) and keep a per-collection **minimum** format so the server can't hand a client an old, weaker seal.

### 8.2 Emergency access parameters

| Parameter | Suggested value | Why |
|---|---|---|
| Waiting period choices | 1, 2, 7, 14, 30, 90 days; default 7 | Long enough for the owner to notice; Bitwarden offers a similar range (**unverified** exact list) |
| Grant states | Invited → Accepted → Confirmed (owner verified the contact's key and sealed) → RecoveryInitiated (timestamp) → RecoveryApproved (owner approves early or wait elapses) → Released | Mirrors the state names in Bitwarden's server code as I recall them (**unverified**) |
| Reminder notifications | On request, then daily, and 24 h before release | The owner must get several chances to cancel |
| Release | Server returns the sealed blob only when `now ≥ initiatedAt + wait` on the server clock | Client clocks are never trusted for this |
| Grant types | View (read-only copy) / Takeover (may set a new account password) | Takeover is far more dangerous; require it to be chosen explicitly |
| Re-seal triggers | Owner user-key rotation, grantee key change, format upgrade | Old seals must not keep working against new keys |

### 8.3 Safety numbers that resist a malicious server

The server can generate key pairs until one produces a fingerprint that *looks* like Bob's. The cost of that search is about 2^(bits shown). 40 bits (12 digits) is cheap on rented GPUs; aim for 100 bits or more.

Recipe (general approach, similar in spirit to Signal's safety numbers; not compatible with it):
1. Sort the two X25519 public keys bytewise so both sides compute the same value.
2. `h = SHA-256("pmv-safety-v1" ‖ min(pkA, pkB) ‖ max(pkA, pkB))`.
3. Take 6 chunks of 5 bytes from `h`; turn each into a big-endian 40-bit integer `mod 100000`, zero-padded to 5 digits.
4. Show `12345 67890 13579 24680 11223 44556` (about 6 × 16.6 ≈ 100 bits), plus a QR code of the same digits for in-person checks.

### 8.4 Shamir recovery kit parameters

- Threshold `k` of `n` shares, typically 2 of 3 for a family. Split the **32-byte recovery key**, not the vault.
- Work in GF(256), one polynomial per byte, with random coefficients from `RandomNumberGenerator`. Each share = 1-byte x-coordinate (1..n, never 0) + 32 bytes.
- Add a checksum (for example the first 4 bytes of SHA-256 of the secret) so a bad reconstruction is detected before you run the slot unwrap; the PMV recovery-slot AEAD tag also catches it.
- Prefer an existing scheme with test vectors (SLIP-0039 defines words, checksums and groups; general knowledge) over a home-made one, and test reconstruction from **every** k-subset.

## Worked example

Goal: an encrypted notes app on PMV v2 gets "Share this note with a family member" (say, the household's alarm codes and Wi-Fi details). Alice shares one item with Bob without the server ever seeing its content, Bob's public key is verified once with a safety number, and Alice can later revoke. The v1 file stays the local cache; shared items live on the sync server from [[Server Sync Design for End-to-End Encrypted Apps]].

**Step 1 - each user has a sharing key pair inside their own vault.** Generate an X25519 key with NSec on first use of sharing. Store the 32-byte private key in the PMV body (`"sharing": {"x25519Priv": "<base64>", "keyId": "..."}`), so it is encrypted under the vault key like everything else; upload only the public key.

**Step 2 - verify Bob's key once.** Alice and Bob each open "Verify family member" and compare the digits.

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Security.Cryptography;

public static class SafetyNumber
{
    public static string Compute(ReadOnlySpan<byte> pkA, ReadOnlySpan<byte> pkB)
    {
        if (pkA.Length != 32 || pkB.Length != 32) throw new ArgumentException("X25519 keys are 32 bytes");
        bool aFirst = pkA.SequenceCompareTo(pkB) <= 0;
        byte[] input = [.. "pmv-safety-v1"u8, .. (aFirst ? pkA : pkB), .. (aFirst ? pkB : pkA)];
        byte[] h = SHA256.HashData(input);
        var groups = new string[6];
        for (int i = 0; i < 6; i++)
        {
            Span<byte> eight = stackalloc byte[8];
            h.AsSpan(i * 5, 5).CopyTo(eight[3..]);                     // 40-bit big-endian chunk
            ulong v = BinaryPrimitives.ReadUInt64BigEndian(eight) % 100_000;
            groups[i] = v.ToString("D5");
        }
        return string.Join(' ', groups);
    }
}
```

Store "verified at 2026-11-28 with key fingerprint X" locally. If the server later returns a different key for Bob, block sharing to him and show "Bob's security key changed. Verify again before sharing."

**Step 3 - give the item its own key and encrypt it.** In v1 the item is just JSON inside the body. For sharing, the item is lifted into an envelope encrypted under a random 32-byte item key, with AD that pins it to this vault, item and key version.

Not run — check before use.
```csharp
public sealed record SharedItemEnvelope(string ItemId, uint KeyVersion, byte[] Nonce, byte[] Ciphertext);

public static class PmvShare
{
    public static byte[] ItemAd(ReadOnlySpan<byte> vaultId, string itemId, uint keyVersion)
    {
        Span<byte> kv = stackalloc byte[4];
        BinaryPrimitives.WriteUInt32LittleEndian(kv, keyVersion);
        return [.. "item-v1"u8, .. vaultId, .. System.Text.Encoding.UTF8.GetBytes(itemId), .. kv];
    }

    public static (SharedItemEnvelope env, byte[] itemKey) EncryptItem(ReadOnlySpan<byte> vaultId, string itemId,
                                                                      uint keyVersion, ReadOnlySpan<byte> itemJsonUtf8)
    {
        var itemKey = PmvCrypto.SecretBuffer(32); RandomNumberGenerator.Fill(itemKey);
        var nonce = RandomNumberGenerator.GetBytes(PmvCrypto.NonceSize);
        var ct = PmvCrypto.Seal(itemKey, nonce, ItemAd(vaultId, itemId, keyVersion), itemJsonUtf8);
        return (new SharedItemEnvelope(itemId, keyVersion, nonce, ct), itemKey);   // caller wipes itemKey after sealing
    }

    /// Context for the member seal: binds vault, item, member and key version.
    public static byte[] SealContext(ReadOnlySpan<byte> vaultId, string itemId, string memberId, uint keyVersion)
    {
        Span<byte> kv = stackalloc byte[4];
        BinaryPrimitives.WriteUInt32LittleEndian(kv, keyVersion);
        return [.. "seal-v1"u8, .. vaultId, .. System.Text.Encoding.UTF8.GetBytes(itemId),
                (byte)0, .. System.Text.Encoding.UTF8.GetBytes(memberId), .. kv];
    }
}
```

Note the `0` separator byte between the two variable-length ids: without it, `("ab", "c")` and `("a", "bc")` would give the same context. (Better still, length-prefix every variable field.)

**Step 4 - seal the item key for Alice herself and for Bob.** Use `KeySeal.Seal` from section 2 with `SealContext(...)`. Upload the envelope plus one seal per member. Wipe the item key.

**Step 5 - Bob opens it.** The missing half of section 2:

Not run — check before use.
```csharp
public static bool Open(Key recipientPrivate, ReadOnlySpan<byte> blob, ReadOnlySpan<byte> context, Span<byte> contentKeyOut)
{
    if (blob.Length != 32 + 24 + 32 + 16 || contentKeyOut.Length != 32) return false;
    if (!PublicKey.TryImport(X, blob[..32], KeyBlobFormat.RawPublicKey, out var ephPub) || ephPub is null) return false;
    using var shared = X.Agree(recipientPrivate, ephPub);
    if (shared is null) return false;                                    // low-order point
    byte[] rcpPub = recipientPrivate.PublicKey.Export(KeyBlobFormat.RawPublicKey);
    byte[] info = [.. "myapp-seal-v1"u8, .. blob[..32], .. rcpPub, .. context];
    using var wrapKey = KeyDerivationAlgorithm.HkdfSha256.DeriveKey(shared, ReadOnlySpan<byte>.Empty, info, Aead);
    return Aead.Decrypt(wrapKey, blob.Slice(32, 24), context, blob[56..], contentKeyOut);
}
```

Bob then decrypts the envelope with `PmvCrypto.Open(itemKey, env.Nonce, PmvShare.ItemAd(aliceVaultId, env.ItemId, env.KeyVersion), env.Ciphertext, buffer)`, shows it read-only (or editable, if Alice granted that), and wipes the item key on lock.

**Step 6 - revoke Bob.** Delete Bob's seal, bump `KeyVersion`, call `EncryptItem` again with a **new** item key, re-seal for the remaining members, upload, and show Alice: "Bob can no longer see future changes. He could have copied the current note - change any codes in it." In a password manager the same message links to the site's change-password page.

**Step 7 - tests.**
- Seal → Open round trip for Alice and Bob.
- Open with Bob's key but Alice's context (wrong `memberId`) fails; changing `keyVersion` fails; swapping two envelopes between items fails (AD).
- `SafetyNumber.Compute(a, b) == Compute(b, a)`, and changing one bit of either key changes the number.
- After revocation, Bob's old seal still opens the **old** envelope (expected; data already shared) but not the new one.

## 9. Sealing APIs on other stacks

Do not hand-build section 2's construction if your stack already has HPKE or sealed boxes.

| Stack | Sealed box / HPKE option | Notes |
|---|---|---|
| Browser / Node (JS) | `libsodium-wrappers` `crypto_box_seal` / `crypto_box_seal_open`; HPKE via `hpke-js` (**unverified** maintenance) | WebCrypto has X25519 in current browsers (versions **unverified**) but no HPKE; use a library |
| Swift (Apple) | CryptoKit `HPKE.Sender` / `HPKE.Recipient` (iOS 17 / macOS 14+) with `.Curve25519_SHA256_ChachaPoly` | First-party, tested |
| Kotlin / Java | Tink `HybridEncrypt` with an HPKE template; BouncyCastle HPKE | Tink handles key formats and versioning for you |
| Rust | `hpke` crate (RustCrypto-based); `crypto_box` crate for sealed boxes | Check crate versions and audits |
| Go | `golang.org/x/crypto/nacl/box` (`SealAnonymous`); standard-library HPKE in recent Go versions (**unverified** release) | |
| Python | PyNaCl `SealedBox`; `pyhpke` (**unverified** maintenance) | |
| .NET | NSec (X25519 + HKDF + AEAD building blocks, as in section 2); libsodium bindings for `crypto_box_seal` | No first-party HPKE in the BCL as of .NET 10 (**unverified**) |

For **group** sharing at scale (hundreds of members, frequent membership changes, messaging), look at MLS (Messaging Layer Security, RFC 9420) instead of per-member seals; it was built for exactly that and handles forward secrecy and efficient member removal. It is far more complex than a family vault needs.

## 10. Worked example 2: one-time secret links for a web app

A different product shape: a small web/SaaS tool (or a feature inside any app) that lets a user send a secret once — a Wi-Fi password, an API key handed to a contractor, a recovery code — with no accounts. The key lives in the URL **fragment**, which browsers do not send to the server.

**Server (Node/TypeScript, any framework).** Stores only ciphertext, with expiry and a view limit; deletes on the first successful open. Not run — check before use.
```ts
import { randomBytes } from "node:crypto";

type Secret = { ct: Buffer; expiresAt: number; viewsLeft: number };
const store = new Map<string, Secret>();               // use Redis with TTL in production

export function create(ctB64: string, ttlSeconds: number, views: number) {
  const ct = Buffer.from(ctB64, "base64url");
  if (ct.length > 64 * 1024) throw new Error("too large");
  const id = randomBytes(16).toString("base64url");    // 128-bit id: not guessable
  store.set(id, { ct, expiresAt: Date.now() + Math.min(ttlSeconds, 7 * 86400) * 1000, viewsLeft: Math.min(views, 5) });
  return id;
}

// Called by POST /api/s/:id/open (POST, not GET, so link-preview bots don't burn the secret)
export function open(id: string): Buffer | null {
  const s = store.get(id);
  if (!s || s.expiresAt < Date.now()) { store.delete(id); return null; }
  s.viewsLeft -= 1;
  if (s.viewsLeft <= 0) store.delete(id);              // decrement before returning: no double-read race in one process
  return s.ct;
}
```

**Browser: create and open.** Not run — check before use.
```ts
const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

export async function createLink(secret: string): Promise<string> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode("otl-v1") }, key, enc.encode(secret)));
  const blob = new Uint8Array(12 + ct.length); blob.set(iv); blob.set(ct, 12);
  const res = await fetch("/api/s", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ ct: b64u(blob), ttlSeconds: 86400, views: 1 }) });
  const { id } = await res.json();
  const link = `${location.origin}/s/${id}#${b64u(raw)}`;
  raw.fill(0);
  return link;
}

export async function openLink(): Promise<string> {
  const raw = unb64u(location.hash.slice(1));
  history.replaceState(null, "", location.pathname);   // drop the key from the address bar and history
  const id = location.pathname.split("/").pop()!;
  const res = await fetch(`/api/s/${encodeURIComponent(id)}/open`, { method: "POST" });
  if (!res.ok) throw new Error("This link has expired or was already used.");
  const blob = new Uint8Array(await res.arrayBuffer());
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  raw.fill(0);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: blob.slice(0, 12), additionalData: enc.encode("otl-v1") }, key, blob.slice(12));
  return dec.decode(pt);
}
```

Requirements that make this safe in practice (each one is a real-world failure of similar tools):
- The open page serves **no third-party scripts** and a strict CSP (`script-src 'self'`), plus `Referrer-Policy: no-referrer`. Any script on the page can read `location.hash`.
- "Click to reveal" before the POST, so chat-app link unfurlers and email scanners do not consume the single view.
- Optional passphrase: derive a second key with PBKDF2 (WebCrypto) or Argon2id (WASM) and combine; send the passphrase through a different channel than the link.
- Show the sender "Opened at 14:02" so they know if someone else got there first.
- Size cap, rate limits on create and open, and abuse handling (the service can be used to host malware links).

**Where this fits other app types.** A Discord bot that hands out staff credentials should not post them in a channel or DM (message history keeps them); have it create a one-time link like this, restricted to a role, and log only "link created by X for Y". See [[Discord Bot Security, Permissions and Abuse Prevention]].

## What great looks like (sharing and recovery)

- [ ] Every shared unit has its own random content key; members get a seal with context bound in AD or HPKE `info`/`aad`.
- [ ] Public keys are authenticated (TOFU + change alerts + ~100-bit safety numbers at minimum).
- [ ] Format ids on every seal and a per-collection minimum version; no silent downgrade.
- [ ] Revocation rotates keys, re-seals for remaining members and tells the owner what to rotate.
- [ ] Emergency access: opt-in, server-enforced wait on the server clock, notifications on every channel, cancel at any time, audit log.
- [ ] No recovery or escrow path that the user cannot see in the UI.
- [ ] One-time links (if offered): fragment keys, POST-to-open, no third-party scripts, expiry and view limits.
- [ ] Tests cover round trip, wrong context, swapped envelopes, revocation and downgrade attempts.

## Common AI mistakes in sharing designs

| Mistake | Fix |
|---|---|
| Encrypting shared data directly with RSA or the recipient's public key | Wrap a random content key; encrypt data symmetrically |
| Trusting whatever public key the server returns | Authenticate keys (section 3) |
| Putting the share key in a query string (`?key=`) | Fragment (`#key`) so it never reaches server logs |
| Revocation that only deletes the member's seal | Rotate the content key too |
| "Admin can reset any user's vault" added for convenience | Explicit enrolment, visible, logged; consumer plans: never |
| Using `Math.random` or timestamps for share ids | 128-bit random ids from a CSPRNG |
| Emergency access timed by the client | Server clock only |
| Short safety numbers | ~100 bits |

## Decision guide

| You need… | Build |
|---|---|
| Share one password once | One-time secret link (key in URL fragment) — no accounts ([[Other Security and Privacy App Ideas]]) |
| Family sharing | Collections + X25519 seals + TOFU fingerprints |
| Emergency access | Sealed user key + server-enforced wait + notifications |
| Business admin recovery | Only with explicit enrolment, visible status, signed org key, audit log, external review |
| No server at all | Printed recovery kit; share the vault file itself (KeePassXC style) |
| Future-proof against quantum harvest | Hybrid X25519 + ML-KEM-768 seals ([[Post-Quantum Crypto for App Developers]]) |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Trusting server-supplied public keys | Fingerprints / TOFU alerts / signed logs |
| Removing a member without rotating keys | Rotate the content key |
| RSA-PKCS#1 v1.5 for wrapping | X25519 sealed boxes / HPKE (or RSA-OAEP if you must) |
| Same key for signing and encryption | Separate key pairs |
| Silent org recovery | Explicit enrolment, visible, logged |
| Client accepts old, unauthenticated share formats | Minimum version per collection |
| Emergency access with no owner notification | Notify on every channel; let the owner cancel |
| Home-made Shamir splitting | Reviewed library + subset reconstruction tests |
| 12-digit safety numbers | About 100 bits shown (section 8.3) |
| Concatenating variable-length ids into AD without separators | Length-prefix or separate every field |
| Emergency wait measured on the client clock | Server releases the blob only after its own clock passes the deadline |
| `crypto_box_seal` used where context binding is needed | It has no AD; use HPKE `aad`/`info` or the KeySeal construction |

## Checklist

- [ ] Per-collection content keys; members get sealed copies with full AD
- [ ] Public keys authenticated (at least TOFU + change alerts + fingerprint screen)
- [ ] Revocation rotates keys and warns about already-seen data
- [ ] Emergency access: waiting period, cancel, notifications, audit log
- [ ] No escrow the user can't see
- [ ] Downgrade refusal: minimum format version per collection
- [ ] Threat model updated with the malicious-server row ([[Security Mistakes, Incidents and Threat Model]])
- [ ] External review before launching sharing

## FAQ

**Do I need a server to share secrets?**
For live sharing between people, yes, as a mailbox for envelopes and seals. For one-off sharing, a one-time secret link works without accounts ([[Other Security and Privacy App Ideas]]); for a household, sharing the PMV file itself is the no-server option.

**Why not just encrypt the shared item with Bob's public key directly?**
Public-key encryption is slow and size-limited, and you'd have to re-encrypt the item for every member on every edit. Wrapping one 32-byte item key per member keeps edits cheap and revocation clear.

**Is `crypto_box_seal` good enough?**
It is sound and well reviewed, but it has no associated data, so you must bind context some other way. HPKE (RFC 9180) or the KeySeal construction in section 2 let you bind collection, member and key version directly.

**How short can a safety number be?**
Not 12 digits: that's about 40 bits, which a malicious server can grind. Show about 100 bits, as in section 8.3.

**Can emergency access be done without trusting the server at all?**
Not with a waiting period: something has to hold the sealed key until the deadline. The offline alternative is a printed (or Shamir-split) recovery kit handed over in person (section 8.4).

**What happens to shared items when I change my account password?**
Nothing for others: the account password only wraps your own user key. Rotating your user key or sharing key pair does require re-sealing your grants (section 4).

**After revoking Bob, is my data safe?**
Future edits are. Anything Bob already decrypted may have been copied, so the UI must tell the owner to change whatever secrets were in it (website passwords, alarm codes, API keys).

**When should I add post-quantum sharing?**
When you build sharing at all; new designs should start hybrid. See [[Post-Quantum Crypto for App Developers]].

**Should business admins be able to recover users' vaults?**
Only with explicit enrolment, visible status, a signed org key and an audit log, and only for business plans. The 2026 malicious-server research found recovery paths to be a main attack route; see [[Security Mistakes, Incidents and Threat Model]].

**Why POST instead of GET to open a one-time link?**
Chat apps, email security scanners and browsers prefetch GET links. A GET-to-open link is burned before the recipient sees it.

**Is AES-GCM fine for one-time links?**
Yes, with a fresh random 32-byte key per secret and a random 12-byte IV; each key encrypts exactly one message, so nonce reuse cannot happen.

**Should I use MLS for a family vault?**
No. MLS (RFC 9420) suits large, changing groups and messaging. Per-member seals are simpler and easier to review for small groups.

## Unverified / changes fast

- Section 9 library status (hpke-js, pyhpke, Go standard-library HPKE release, .NET HPKE absence).
- Emergency-access waiting-period choices and Bitwarden state names in section 8.2 (from general knowledge).
- HPKE suite ids and RFC 9180 Appendix A vectors are from general knowledge of the RFC; check before hard-coding.
- NSec `PublicKey.TryImport` signature used in the worked example.
- NSec API names in the sealing sketch, and whether NSec exposes `crypto_box_seal` directly.
- Which HPKE libraries for .NET are maintained in late 2026 (not checked).
- Bitwarden/NordPass emergency-access details beyond what the teardown note records.
- Per-vendor fix status for the ETH Zurich findings.

## Real-world references

- [[Architecture Case Studies - Desktop, Editors and Security Apps]] - 1Password (vault keys wrapped to user key pairs, 2SKD) and Bitwarden (org keys, emergency access, public whitepaper); Signal for safety numbers and post-quantum upgrades.
- [[Reference Repos - Security and Password Apps]] - `bitwarden/server` (emergency access and org membership model; AGPL, read only), Vaultwarden `THREAT_MODEL.md`, age (simple multi-recipient file format).
- [[Postmortems - Security Breaches in Password Managers and Auth]] - B8 points to the 2025-2026 malicious-server research; A8 (LastPass via Klue) shows how contact data leaks feed phishing against sharing invites.
- [[Standards, RFCs and Specs Every App Developer Meets]] - RFC 5869 HKDF, RFC 8439 ChaCha20-Poly1305 and the FIPS 203 row.
- RFC 9180 HPKE - https://www.rfc-editor.org/rfc/rfc9180.html
- ETH Zurich / USI, password-manager recovery and sharing under a malicious server - https://eprint.iacr.org/2026/058
- Bitwarden Security Whitepaper (emergency access, organizations) - https://bitwarden.com/help/bitwarden-security-white-paper/
- libsodium sealed boxes - https://doc.libsodium.org/public-key_cryptography/sealed_boxes

## Sources

- https://eprint.iacr.org/2026/058 — key escrow / recovery and sharing attacks under a malicious server (checked 2026-11-27)
- https://thehackernews.com/2026/02/study-uncovers-25-password-recovery.html — attack classes per vendor
- https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html — HPKE suggestion for new designs
- https://www.rfc-editor.org/rfc/rfc9180.html — HPKE (general knowledge of its suites)
- https://bitwarden.com/help/bitwarden-security-white-paper/ — emergency access and org key model
- https://doc.libsodium.org/public-key_cryptography/sealed_boxes — sealed boxes (general knowledge)
- https://www.rfc-editor.org/rfc/rfc9420.html — MLS for large groups (general knowledge)
- https://developer.apple.com/documentation/cryptokit/hpke — CryptoKit HPKE (not re-fetched)

## Related

- [[Password Manager Architecture]] — base key hierarchy
- [[Post-Quantum Crypto for App Developers]] — hybrid ML-KEM seals
- [[Security Mistakes, Incidents and Threat Model]] — malicious-server lessons
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — v2 roadmap that this note expands
- [[Password Manager Teardowns]] — how vendors present sharing and emergency access
- [[Backend Services and Auth]] — the server side
- [[Server Sync Design for End-to-End Encrypted Apps]] — the sync server these sharing keys live on
- [[Discord Bot Security, Permissions and Abuse Prevention]] — handing out secrets from a bot without chat history
- [[Security Apps MOC]]
