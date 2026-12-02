---
created: 2026-11-27
updated: 2026-11-30
verified: 2026-11-27
tags: [app-building, security, encryption, file-format]
source: claude-chat
cssclasses: [sec-security]
type: walkthrough
summary: "A complete, buildable PMV v1 encrypted vault file spec for any app that stores secrets (encrypted notes, authenticator seeds, file keys, passwords): byte-level format, key slots, bounded parser, C# (.NET 9 + NSec) and Rust code, unlock flow, rotation, atomic saves, backups, three-way sync merge, error catalogue and test plan."
use-when: ["building the encrypted storage file and crypto core of an authenticator, encrypted notes app, file vault or password manager", "writing a bounded binary parser for untrusted files", "implementing password change, recovery key or vault-key rotation", "syncing an encrypted file through OneDrive/Dropbox with conflict merge", "writing fixture, property and fuzz tests for a file format"]
stack: [csharp, dotnet, nsec, libsodium, rust, wpf]
level: advanced
---

# Encrypted Vault Build Walkthrough - Vault v1 Spec

This note is a complete, buildable design for an encrypted vault file: one password-protected file that holds an app's secrets. The same format works for an encrypted notes or journal app, a 2FA authenticator's seed store, the key index of a file encryptor, or a password manager; only the item types in the body change. It covers a byte-level file format spec (v1), the unlock flow, key rotation, backups and merging sync conflicts. Reference code is in C# (.NET 9 + NSec), with a Rust alternative.

> [!summary] TL;DR
> - One `.pmv` file: `magic | major | minor | header_len | TLV header | body_nonce(24) | body_len | XChaCha20-Poly1305 body`. The **whole header is the body's associated data**, so any header edit breaks decryption.
> - A random 32-byte **vault key** is wrapped by 1-8 **key slots**: password (Argon2id m = 64 MiB, t = 3, p = 1), recovery key (HKDF), optional PBKDF2 (FIPS). Slot parameters are bound into each slot's AD.
> - The parser is hostile-input safe: header ≤ 64 KiB, body ≤ 256 MiB, Argon2id m 19,456-4,194,304 KiB, t 2-64, p = 1, all checked **before** any KDF runs.
> - Saves are write-temp → flush → verify-decrypt → `File.Replace`, with rolling encrypted backups. Revisions catch rollbacks; a three-way item merge with tombstones handles cloud-sync conflicts.
> - Ship with a committed fixture vault, RFC vectors, bit-flip and truncation property tests, and a fuzzed parser. Sections 12-15 give an error catalogue, quick-reference constants, deterministic test hooks and the v2 roadmap.

## Use this note when

- You are writing the encrypted storage file and crypto core yourself (C# or Rust), for an authenticator, notes/journal app, file vault, password manager or any other app that keeps secrets at rest.
- You need a reference for a safe binary format with versioning, critical/optional fields and bounds.
- You are implementing password change, recovery, rotation, backups or file-based sync.

Read instead:
- Theory behind each choice (key hierarchy, slots, nonce limits): [[Password Manager Architecture]].
- Choosing a library: [[Crypto Libraries - Don't Roll Your Own]].
- The desktop side (clipboard, locking, Windows Hello): [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- Importing other password-manager formats (only if your app is one): [[Vault Formats and Import-Export]].
- Before shipping, review the build with [[Security Code Review Checklist - Apps That Hold Secrets]].

> [!warning] Status of the code
> Every API name below was checked against official docs (NSec 26.4.0, .NET BCL) unless it is marked **untested sketch**. The code has not been run end-to-end as a whole. Treat it as a reference implementation: compile it, test it with the vectors in section 10, and review it.

## 1. Design goals and non-goals

| Goal | How v1 meets it |
|---|---|
| Offline-first: one file the user owns | One `.pmv` file. Sync means copying the file (OneDrive/Dropbox) |
| Change the password without re-encrypting the data | A random 256-bit vault key, wrapped by key slots |
| Recovery without a server | A second key slot, opened by a printed recovery key |
| Everything encrypted (titles, URLs, issuers, folders, note text) | One AEAD body that holds all items as JSON |
| A header that shows tampering | The whole header is the body's AEAD *associated data* |
| Can be upgraded | A major/minor version, and KDF settings stored in each slot |
| Survives crashes | Write temp → verify → atomic replace → rolling backups |
| Parsing can't be used for DoS | Hard caps on every length and KDF setting, checked before any work |

Non-goals for v1 (save these for v2): per-item keys, sharing between users, attachments over a few MB (use the chunked format in [[Other Security and Privacy App Ideas]]), and server sync.

## 2. Key hierarchy

```mermaid
flowchart TD
    PW[Vault password] -->|NFC normalise + UTF-8| PWB[password bytes]
    PWB -->|Argon2id m=64MiB t=3 p=1, salt 16B| KEK1[Password KEK 32B]
    RK[Recovery key 32B random, printed] -->|HKDF-SHA256 salt=vault_id info=pmv1-recovery| KEK2[Recovery KEK 32B]
    KEK1 -->|XChaCha20-Poly1305 unwrap slot 1| VK[Vault key 32B random]
    KEK2 -->|XChaCha20-Poly1305 unwrap slot 2| VK
    VK -->|XChaCha20-Poly1305, AD = header bytes| BODY[Body: JSON of all items]
    VK -.->|DPAPI or Windows Hello wrap, stored OUTSIDE the file| QU[Quick-unlock blob per device]
```

The recovery slot uses HKDF rather than Argon2id because the recovery key is 256 random bits, so a slow KDF adds nothing. The password slot needs Argon2id because people choose passwords that can be guessed.

## 3. File format spec - PMV v1

All integers are **little-endian**. All lengths are in bytes unless stated otherwise.

### 3.1 Top-level layout

| Offset | Size | Field | Notes |
|---|---|---|---|
| 0 | 8 | `magic` | ASCII `PMVAULT` + `0x00` |
| 8 | 2 | `major` | `1`. Reject any other major version |
| 10 | 2 | `minor` | `0`. Accept a higher minor version (ignore unknown optional TLVs) |
| 12 | 4 | `header_len` | Length of the TLV block. **Must be ≤ 65,536** |
| 16 | H | `header` | TLV records, see 3.2 (H = header_len) |
| 16+H | 24 | `body_nonce` | New random value on every save |
| 40+H | 4 | `body_len` | Ciphertext length including the 16-byte tag. **Must be ≤ 256 MiB** and equal to the rest of the file exactly |
| 44+H | body_len | `body_ct` | XChaCha20-Poly1305(vault_key, body_nonce, AD = bytes `[0, 16+H)`) |

The associated data is the magic, the versions, header_len and the header. So any change to the header (KDF settings, slots, vault id, revision) makes the body fail to decrypt.

### 3.2 Header TLV records

Each record is `type` (u8) · `len` (u16) · `value` (len bytes).
- Unknown types with the high bit set (`0x80`-`0xFE`) are **optional**: skip them.
- Unknown types without the high bit are **critical**: reject the file with "made by a newer version".

| Type | Name | Value | Required |
|---|---|---|---|
| `0x01` | `vault_id` | 16 random bytes. Never changes for the life of the vault | yes |
| `0x02` | `revision` | u64, +1 on every save (used for sync and rollback detection) | yes |
| `0x03` | `saved_at` | i64 Unix seconds. Informational only, never trusted for security | yes |
| `0x04` | `cipher` | u8: `1` = XChaCha20-Poly1305 | yes |
| `0x05` | `pw_normalisation` | u8: `1` = Unicode NFC (NIST SP 800-63B-4 recommends NFC) | yes |
| `0x10` | `slot` | A key slot, see 3.3. Repeatable, 1-8 slots | ≥1 |
| `0x11` | `app_min_version` | UTF-8 string, e.g. `1.4.0` | no |
| `0x81` | `comment` | UTF-8 (an example optional field) | no |
| `0x00` | `end` | len = 0. Must be the last record | yes |

Rules:
- Each non-repeatable type may appear at most once.
- At most 64 records in total.
- Reject duplicate slot ids.

### 3.3 Key slot value

| Size | Field | Notes |
|---|---|---|
| 1 | `slot_id` | 1-8, unique |
| 1 | `slot_type` | `1` = password/Argon2id, `2` = recovery/HKDF, `3` = password/PBKDF2-SHA256 (FIPS fallback) |
| 16 | `salt` | Random per slot. Replaced every time the slot is rewritten |
| 4 | `m_kib` | Argon2 memory in **KiB** (type 1 only). 0 otherwise |
| 4 | `t` | Argon2 passes, or PBKDF2 iterations (type 3) |
| 4 | `p` | Argon2 lanes (NSec only supports `1`) |
| 24 | `wrap_nonce` | Random per wrap |
| 48 | `wrapped_key` | The 32-byte vault key + a 16-byte tag |

Slot wrap AD = `"PMV1-SLOT"` ‖ `vault_id` ‖ `slot_id` ‖ `slot_type` ‖ `salt` ‖ `m_kib` ‖ `t` ‖ `p`. Because the settings are bound into the AD, an attacker can't lower the KDF cost in the header and still get a valid unwrap.

**Parser limits (check these before running any KDF):**

| Setting | Min | Max | Why |
|---|---|---|---|
| `m_kib` (Argon2id) | 19,456 (the OWASP minimum with t=2) | 4,194,304 (4 GiB) | Stops weakened files and memory-exhaustion DoS |
| `t` (Argon2id) | 2 | 64 | |
| `t` (PBKDF2) | 600,000 | 10,000,000 | The OWASP PBKDF2-SHA256 floor |
| `p` | 1 | 1 (NSec) / 16 (other libraries) | |

If `m_kib` or `t` is below your *current* recommendation but above the floor, unlock anyway, then upgrade the slot (section 6).

### 3.4 Body plaintext (JSON, UTF-8)

```json
{
  "schema": 1,
  "folders": [{ "id": "f-01", "name": "Work" }],
  "items": [{
    "id": "8c2b6f0e-...", "type": "note", "folderId": "f-01",
    "title": "Trip plans", "text": "…",
    "favorite": false, "tags": [],
    "createdAt": 1764200000, "modifiedAt": 1764200000, "rev": 3,
    "history": [{ "text": "…", "changedAt": 1764100000 }]
  }, {
    "id": "1f0d93aa-...", "type": "totp", "folderId": "f-01",
    "title": "Example", "issuer": "Example", "account": "sam@example.com",
    "otpauth": "otpauth://totp/Example:sam?secret=…",
    "createdAt": 1764200000, "modifiedAt": 1764200000, "rev": 1, "history": []
  }],
  "tombstones": [{ "id": "deleted-item-id", "deletedAt": 1764200000 }],
  "settings": { "clipboardClearSeconds": 20 }
}
```

Item types are up to your app: a notes app has `note` items, an authenticator has `totp` items, a password manager adds `login` items (username, password, URLs and an optional `totp` field holding an `otpauth://` URI, as in [[Vault Formats and Import-Export]]), a file encryptor can store per-file keys. The format does not care; it only encrypts the JSON. `rev` (per item) and `tombstones` exist only for the sync merge in section 8. v1 has no compression: it saves little on a few hundred items, and compressing before encrypting leaks patterns through the file size.

## 4. Reference implementation (C#, .NET 9 + NSec)

Project setup:

Not run — check before use.
```xml
<PropertyGroup>
  <TargetFramework>net9.0-windows10.0.19041.0</TargetFramework>
  <Nullable>enable</Nullable>
  <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
</PropertyGroup>
<ItemGroup>
  <!-- NSec 26.4.0 (Apr 2026): MIT, targets net9.0, depends on libsodium >=1.0.22 <1.0.23 -->
  <PackageReference Include="NSec.Cryptography" Version="26.4.0" />
</ItemGroup>
```

### 4.1 Crypto primitives wrapper

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Text;
using NSec.Cryptography;

public static class PmvCrypto
{
    public const int KeySize = 32, SaltSize = 16, NonceSize = 24, TagSize = 16;
    static readonly AeadAlgorithm Aead = AeadAlgorithm.XChaCha20Poly1305;

    /// Normalise exactly as the header says (NFC), then UTF-8 encode.
    /// The vault password unavoidably exists as a .NET string (WPF PasswordBox.Password);
    /// keep that window short and never log it.
    public static byte[] PasswordBytes(string password) =>
        Encoding.UTF8.GetBytes(password.Normalize(NormalizationForm.FormC));

    /// Argon2id via NSec. NSec's Argon2Parameters.MemorySize is in KiB, and its docs say
    /// DegreeOfParallelism values other than 1 are not supported at this time.
    public static void DeriveArgon2id(ReadOnlySpan<byte> pw, ReadOnlySpan<byte> salt,
                                      long mKiB, long t, Span<byte> kek)
    {
        var p = new Argon2Parameters { MemorySize = mKiB, NumberOfPasses = t, DegreeOfParallelism = 1 };
        PasswordBasedKeyDerivationAlgorithm.Argon2id(p).DeriveBytes(pw, salt, kek);
        // Throws CryptographicException if the OS refuses the memory allocation.
    }

    /// PBKDF2 fallback - built into .NET, FIPS-friendly.
    public static void DerivePbkdf2(ReadOnlySpan<byte> pw, ReadOnlySpan<byte> salt, int iterations, Span<byte> kek) =>
        Rfc2898DeriveBytes.Pbkdf2(pw, salt, kek, iterations, HashAlgorithmName.SHA256);

    /// Recovery KEK: the input is high-entropy, so HKDF is enough.
    public static void DeriveRecoveryKek(ReadOnlySpan<byte> recoveryKey, ReadOnlySpan<byte> vaultId, Span<byte> kek) =>
        HKDF.DeriveKey(HashAlgorithmName.SHA256, recoveryKey, kek, vaultId, "pmv1-recovery"u8);

    public static byte[] Seal(ReadOnlySpan<byte> key, ReadOnlySpan<byte> nonce, ReadOnlySpan<byte> ad, ReadOnlySpan<byte> plaintext)
    {
        using var k = Key.Import(Aead, key, KeyBlobFormat.RawSymmetricKey);
        return Aead.Encrypt(k, nonce, ad, plaintext);          // returns ciphertext || 16-byte tag
    }

    /// Returns false for a wrong key OR tampering - never tell the user which.
    public static bool Open(ReadOnlySpan<byte> key, ReadOnlySpan<byte> nonce, ReadOnlySpan<byte> ad,
                            ReadOnlySpan<byte> ciphertext, Span<byte> plaintext)
    {
        using var k = Key.Import(Aead, key, KeyBlobFormat.RawSymmetricKey);
        return Aead.Decrypt(k, nonce, ad, ciphertext, plaintext);
    }

    /// Pinned so the GC can't leave stray copies when it compacts the heap.
    public static byte[] SecretBuffer(int n) => GC.AllocateArray<byte>(n, pinned: true);
    public static void Wipe(Span<byte> s) => CryptographicOperations.ZeroMemory(s);
}
```

### 4.2 Header model, writer and bounded parser

Not run — check before use.
```csharp
public enum SlotType : byte { PasswordArgon2id = 1, Recovery = 2, PasswordPbkdf2 = 3 }

public sealed class KeySlot
{
    public byte Id; public SlotType Type;
    public byte[] Salt = new byte[16]; public uint MKiB, T, P;
    public byte[] WrapNonce = new byte[24]; public byte[] Wrapped = new byte[48];

    public byte[] WrapAd(ReadOnlySpan<byte> vaultId)
    {
        var ad = new byte[9 + 16 + 2 + 16 + 12];          // 55 bytes
        "PMV1-SLOT"u8.CopyTo(ad);
        vaultId.CopyTo(ad.AsSpan(9));
        ad[25] = Id; ad[26] = (byte)Type;
        Salt.CopyTo(ad, 27);
        BinaryPrimitives.WriteUInt32LittleEndian(ad.AsSpan(43), MKiB);
        BinaryPrimitives.WriteUInt32LittleEndian(ad.AsSpan(47), T);
        BinaryPrimitives.WriteUInt32LittleEndian(ad.AsSpan(51), P);
        return ad;
    }
}

public sealed class PmvHeader
{
    public byte[] VaultId = new byte[16];
    public ulong Revision; public long SavedAt;
    public List<KeySlot> Slots = new();

    public byte[] Serialize()
    {
        using var ms = new MemoryStream();
        void Tlv(byte type, ReadOnlySpan<byte> v)
        {
            Span<byte> h = stackalloc byte[3];
            h[0] = type; BinaryPrimitives.WriteUInt16LittleEndian(h[1..], checked((ushort)v.Length));
            ms.Write(h); ms.Write(v);
        }
        Span<byte> u64 = stackalloc byte[8];
        Tlv(0x01, VaultId);
        BinaryPrimitives.WriteUInt64LittleEndian(u64, Revision); Tlv(0x02, u64);
        BinaryPrimitives.WriteInt64LittleEndian(u64, SavedAt);   Tlv(0x03, u64);
        Tlv(0x04, [1]);   // XChaCha20-Poly1305
        Tlv(0x05, [1]);   // NFC
        foreach (var s in Slots)
        {
            var v = new byte[1 + 1 + 16 + 12 + 24 + 48];  // 102 bytes
            v[0] = s.Id; v[1] = (byte)s.Type; s.Salt.CopyTo(v, 2);
            BinaryPrimitives.WriteUInt32LittleEndian(v.AsSpan(18), s.MKiB);
            BinaryPrimitives.WriteUInt32LittleEndian(v.AsSpan(22), s.T);
            BinaryPrimitives.WriteUInt32LittleEndian(v.AsSpan(26), s.P);
            s.WrapNonce.CopyTo(v, 30); s.Wrapped.CopyTo(v, 54);
            Tlv(0x10, v);
        }
        Tlv(0x00, ReadOnlySpan<byte>.Empty);
        return ms.ToArray();
    }

    /// Parser for untrusted input: every read is bounds-checked and every value range-checked.
    public static PmvHeader Parse(ReadOnlySpan<byte> h)
    {
        var hdr = new PmvHeader(); var seen = new HashSet<byte>(); int pos = 0, records = 0; bool end = false;
        while (pos < h.Length)
        {
            if (++records > 64) throw new InvalidDataException("Too many header records");
            if (h.Length - pos < 3) throw new InvalidDataException("Truncated TLV");
            byte type = h[pos]; int len = BinaryPrimitives.ReadUInt16LittleEndian(h[(pos + 1)..]); pos += 3;
            if (h.Length - pos < len) throw new InvalidDataException("TLV overruns header");
            var v = h.Slice(pos, len); pos += len;
            if (type != 0x10 && !seen.Add(type)) throw new InvalidDataException($"Duplicate TLV 0x{type:X2}");
            switch (type)
            {
                case 0x00: Need(v, 0); end = true; break;   // Fix (2026-11-28): end record must have len = 0 (found by the canonical-header fuzz target)
                case 0x01: Need(v, 16); hdr.VaultId = v.ToArray(); break;
                case 0x02: Need(v, 8);  hdr.Revision = BinaryPrimitives.ReadUInt64LittleEndian(v); break;
                case 0x03: Need(v, 8);  hdr.SavedAt = BinaryPrimitives.ReadInt64LittleEndian(v); break;
                case 0x04: Need(v, 1);  if (v[0] != 1) throw new NotSupportedException("Unknown cipher"); break;
                case 0x05: Need(v, 1);  if (v[0] != 1) throw new NotSupportedException("Unknown normalisation"); break;
                case 0x10: hdr.Slots.Add(ParseSlot(v)); break;
                default:
                    if ((type & 0x80) == 0) throw new NotSupportedException("Critical field from a newer version");
                    break; // optional: skip
            }
            if (end) break;
        }
        if (!end || pos != h.Length) throw new InvalidDataException("Missing end marker / trailing bytes");
        if (!seen.Contains(0x01) || !seen.Contains(0x02) || hdr.Slots.Count is < 1 or > 8)
            throw new InvalidDataException("Required fields missing");
        if (hdr.Slots.Select(s => s.Id).Distinct().Count() != hdr.Slots.Count)
            throw new InvalidDataException("Duplicate slot id");
        return hdr;
    }

    static void Need(ReadOnlySpan<byte> v, int n) { if (v.Length != n) throw new InvalidDataException("Bad field size"); }

    static KeySlot ParseSlot(ReadOnlySpan<byte> v)
    {
        Need(v, 102);
        var s = new KeySlot { Id = v[0], Type = (SlotType)v[1] };
        v.Slice(2, 16).CopyTo(s.Salt);
        s.MKiB = BinaryPrimitives.ReadUInt32LittleEndian(v[18..]);
        s.T    = BinaryPrimitives.ReadUInt32LittleEndian(v[22..]);
        s.P    = BinaryPrimitives.ReadUInt32LittleEndian(v[26..]);
        v.Slice(30, 24).CopyTo(s.WrapNonce); v.Slice(54, 48).CopyTo(s.Wrapped);
        bool ok = s.Type switch
        {
            SlotType.PasswordArgon2id => s.MKiB is >= 19_456 and <= 4_194_304 && s.T is >= 2 and <= 64 && s.P == 1,
            SlotType.PasswordPbkdf2   => s.T is >= 600_000 and <= 10_000_000,
            SlotType.Recovery         => true,
            _ => false
        };
        if (!ok || s.Id is < 1 or > 8) throw new InvalidDataException("Key slot parameters out of range");
        return s;
    }
}
```

### 4.3 Create, unlock, save

Not run — check before use.
```csharp
public sealed class PmvVault : IDisposable
{
    public PmvHeader Header = new();
    byte[]? _vaultKey;                       // pinned; null when locked
    public byte[]? BodyJson;                 // plaintext JSON while unlocked (wipe on lock)

    static ReadOnlySpan<byte> Magic => "PMVAULT\0"u8;

    // Recommended defaults (late 2026): RFC 9106's "second recommended" memory (64 MiB) with t=3,
    // but p=1 because NSec only supports one lane. Benchmark and raise on fast machines.
    public const uint DefaultMKiB = 65_536, DefaultT = 3;

    public static PmvVault Create(string password, out string recoveryKeyText)
    {
        var v = new PmvVault();
        v.Header.VaultId = RandomNumberGenerator.GetBytes(16);
        v._vaultKey = PmvCrypto.SecretBuffer(32);
        RandomNumberGenerator.Fill(v._vaultKey);

        v.Header.Slots.Add(v.MakePasswordSlot(1, password, DefaultMKiB, DefaultT));

        var rk = PmvCrypto.SecretBuffer(32); RandomNumberGenerator.Fill(rk);
        v.Header.Slots.Add(v.MakeRecoverySlot(2, rk));
        recoveryKeyText = RecoveryKeyFormat.Encode(rk);   // your Base32 grouping helper (section 9), shown ONCE
        PmvCrypto.Wipe(rk);

        v.BodyJson = """{"schema":1,"folders":[],"items":[],"tombstones":[],"settings":{}}"""u8.ToArray();
        return v;
    }

    KeySlot MakePasswordSlot(byte id, string password, uint mKiB, uint t)
    {
        var s = new KeySlot { Id = id, Type = SlotType.PasswordArgon2id, MKiB = mKiB, T = t, P = 1 };
        RandomNumberGenerator.Fill(s.Salt);
        var pw = PmvCrypto.PasswordBytes(password);
        var kek = PmvCrypto.SecretBuffer(32);
        try
        {
            PmvCrypto.DeriveArgon2id(pw, s.Salt, s.MKiB, s.T, kek);
            Wrap(s, kek);
        }
        finally { PmvCrypto.Wipe(pw); PmvCrypto.Wipe(kek); }
        return s;
    }

    KeySlot MakeRecoverySlot(byte id, byte[] recoveryKey)
    {
        var s = new KeySlot { Id = id, Type = SlotType.Recovery };
        RandomNumberGenerator.Fill(s.Salt);              // unused by HKDF here, kept for a uniform layout
        var kek = PmvCrypto.SecretBuffer(32);
        try { PmvCrypto.DeriveRecoveryKek(recoveryKey, Header.VaultId, kek); Wrap(s, kek); }
        finally { PmvCrypto.Wipe(kek); }
        return s;
    }

    void Wrap(KeySlot s, byte[] kek)
    {
        RandomNumberGenerator.Fill(s.WrapNonce);
        s.Wrapped = PmvCrypto.Seal(kek, s.WrapNonce, s.WrapAd(Header.VaultId), _vaultKey!);
    }

    /// Unlock with the vault password. Tries every password slot; returns false if none opens.
    public bool UnlockWithPassword(string password)
    {
        var pw = PmvCrypto.PasswordBytes(password);
        var kek = PmvCrypto.SecretBuffer(32);
        byte[]? vk = PmvCrypto.SecretBuffer(32);
        try
        {
            foreach (var s in Header.Slots.Where(s => s.Type is SlotType.PasswordArgon2id or SlotType.PasswordPbkdf2))
            {
                if (s.Type == SlotType.PasswordArgon2id) PmvCrypto.DeriveArgon2id(pw, s.Salt, s.MKiB, s.T, kek);
                else PmvCrypto.DerivePbkdf2(pw, s.Salt, (int)s.T, kek);
                if (PmvCrypto.Open(kek, s.WrapNonce, s.WrapAd(Header.VaultId), s.Wrapped, vk))
                {
                    _vaultKey = vk; vk = null;           // hand over ownership; don't wipe
                    return true;
                }
            }
            return false;
        }
        finally { PmvCrypto.Wipe(pw); PmvCrypto.Wipe(kek); if (vk is not null) PmvCrypto.Wipe(vk); }
    }

    public byte[] Serialize()
    {
        Header.Revision++;
        Header.SavedAt = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var hdr = Header.Serialize();
        if (hdr.Length > 65_536) throw new InvalidOperationException("Header too large");

        using var ms = new MemoryStream();
        ms.Write(Magic);
        Span<byte> tmp = stackalloc byte[4];
        BinaryPrimitives.WriteUInt16LittleEndian(tmp, 1); ms.Write(tmp[..2]);   // major
        BinaryPrimitives.WriteUInt16LittleEndian(tmp, 0); ms.Write(tmp[..2]);   // minor
        BinaryPrimitives.WriteUInt32LittleEndian(tmp, (uint)hdr.Length); ms.Write(tmp);
        ms.Write(hdr);
        var ad = ms.ToArray();                                   // bytes [0, 16+H)

        var nonce = RandomNumberGenerator.GetBytes(PmvCrypto.NonceSize);
        var ct = PmvCrypto.Seal(_vaultKey!, nonce, ad, BodyJson!);
        ms.Write(nonce);
        BinaryPrimitives.WriteUInt32LittleEndian(tmp, (uint)ct.Length); ms.Write(tmp);
        ms.Write(ct);
        return ms.ToArray();
    }

    /// Parse the outer structure only (no secrets needed). The body is decrypted after unlock.
    public static (PmvVault vault, byte[] ad, byte[] nonce, byte[] ct) Parse(ReadOnlySpan<byte> file)
    {
        if (file.Length < 16 + 3 + 28 || !file[..8].SequenceEqual(Magic)) throw new InvalidDataException("Not a PMV file");
        ushort major = BinaryPrimitives.ReadUInt16LittleEndian(file[8..]);
        if (major != 1) throw new NotSupportedException($"Vault format {major} needs a newer app");
        uint hlen = BinaryPrimitives.ReadUInt32LittleEndian(file[12..]);
        if (hlen > 65_536 || file.Length < 16 + hlen + 28) throw new InvalidDataException("Bad header length");
        var header = PmvHeader.Parse(file.Slice(16, (int)hlen));
        int p = 16 + (int)hlen;
        var nonce = file.Slice(p, 24).ToArray();
        uint blen = BinaryPrimitives.ReadUInt32LittleEndian(file[(p + 24)..]);
        if (blen < 16 || blen > 256u * 1024 * 1024 || p + 28 + blen != file.Length) throw new InvalidDataException("Bad body length");
        return (new PmvVault { Header = header }, file[..p].ToArray(), nonce, file.Slice(p + 28, (int)blen).ToArray());
    }

    public bool DecryptBody(byte[] ad, byte[] nonce, byte[] ct)
    {
        var pt = PmvCrypto.SecretBuffer(ct.Length - 16);
        if (!PmvCrypto.Open(_vaultKey!, nonce, ad, ct, pt)) { PmvCrypto.Wipe(pt); return false; }
        BodyJson = pt; return true;
    }

    public void Lock()
    {
        if (_vaultKey is not null) PmvCrypto.Wipe(_vaultKey);
        if (BodyJson is not null) PmvCrypto.Wipe(BodyJson);
        _vaultKey = null; BodyJson = null;
        // Also: drop deserialised item objects (strings can't be wiped - let them become garbage),
        // clear the clipboard if we own it, and close secret windows.
    }
    public void Dispose() => Lock();
}
```

> [!note] Gotcha: deserialised strings
> `System.Text.Json` turns passwords into immutable `string`s that you can't wipe. You have three options:
> 1. Accept it and keep the unlocked window short.
> 2. Deserialise lazily: parse the JSON with `Utf8JsonReader` and build only the item being viewed.
> 3. Keep secret fields as `byte[]` (Base64 in JSON) and decode them on demand.
>
> Option 2 is a good v1.1 upgrade. Microsoft itself says not to use `SecureString` for new development (see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).

## 5. Unlock flow

```mermaid
sequenceDiagram
    participant U as User
    participant App
    participant File as vault.pmv
    participant QU as Quick-unlock store (DPAPI/Hello)
    App->>File: read bytes (size cap 260 MiB)
    App->>App: Parse header (bounds-checked, no secrets yet)
    alt quick-unlock blob valid for this vault_id + revision window
        App->>QU: unwrap vault key (Hello prompt)
        QU-->>App: vault key
    else
        U->>App: vault password
        App->>App: Argon2id per password slot (~0.5-1 s, spinner, off UI thread)
        App->>App: AEAD-unwrap slot -> vault key (fail = "wrong password")
    end
    App->>App: AEAD-decrypt body with AD = header bytes
    alt body fails but slot succeeded
        App-->>U: "Vault file damaged or tampered - restore a backup?"
    end
    App->>App: check revision >= last seen revision (rollback warning)
    App->>App: upgrade weak slots silently, re-save
    App-->>U: unlocked UI
```

Rules for each step:
1. **Run the KDF on a background thread** (`Task.Run`). Argon2id at 64 MiB takes hundreds of milliseconds and must not freeze WPF/WinUI.
2. **Limit attempts locally.** After 5 failures, add a growing delay (2, 4, 8 s…). This doesn't stop offline cracking of a stolen file (the KDF does that). It does stop a shoulder-surfer hammering the UI.
3. **Show the same error for every failure** before the body opens: "Wrong password." Only after a slot opens can you honestly say "file damaged".
4. **Check for rollback.** Store `(vault_id, highest revision seen)` in `%LOCALAPPDATA%\YourApp\state.json`. If a synced file has a *lower* revision than you've already seen, warn the user: someone, or a sync client, put an old copy back. This is not a security boundary, because an attacker with disk access can edit state.json too. It does catch sync accidents.
5. **Upgrade the KDF on unlock.** If a slot's settings are below `DefaultMKiB`/`DefaultT`, rewrap that slot with new settings and a fresh salt while you have the password in hand, then save.

## 6. Key rotation

| Event | What changes | Cost | Code path |
|---|---|---|---|
| Vault password change | Password slot rewrapped (new salt, maybe new settings) | 1 KDF run | `ChangePassword` → save |
| KDF settings upgrade | Same as above | 1 KDF run | On unlock |
| Recovery key regenerated or lost | Recovery slot replaced | trivial | Show the new key once and make the user confirm they saved it |
| Vault key may be compromised (e.g. RAM dump, malware) | **New vault key**, all slots rewrapped, body re-encrypted | Needs the password + a new recovery key | `RotateVaultKey()` |
| Format upgrade v1→v2 | File rewritten in the new format, v1 backup kept | | Migration routine with a round-trip test |

Not run — check before use.
```csharp
// Inside PmvVault
public void ChangePassword(string currentPassword, string newPassword)
{
    // Ask for the password again even though the vault is unlocked: stops "walk-up" attacks on an unlocked PC.
    var probe = new PmvVault { Header = Header };
    if (!probe.UnlockWithPassword(currentPassword)) throw new UnauthorizedAccessException();
    probe.Lock();
    // Fix (2026-11-27): the earlier version assumed an Argon2id slot always exists (FindIndex = -1 crashed
    // on PBKDF2-only vaults). Replace ANY password slot; a PBKDF2 slot is upgraded to Argon2id here.
    int i = Header.Slots.FindIndex(s => s.Type is SlotType.PasswordArgon2id or SlotType.PasswordPbkdf2);
    if (i < 0) throw new InvalidOperationException("Vault has no password slot");
    Header.Slots[i] = MakePasswordSlot(Header.Slots[i].Id, newPassword, DefaultMKiB, DefaultT);
    // Caller: save, then invalidate quick-unlock blobs and warn about old backups (see 7.2).
}

public string RotateVaultKey(string password)
{
    if (BodyJson is null) throw new InvalidOperationException("Unlock first");
    // Re-check the password first (walk-up protection), same as ChangePassword.
    var probe = new PmvVault { Header = Header };
    if (!probe.UnlockWithPassword(password)) throw new UnauthorizedAccessException();
    probe.Lock();
    var newKey = PmvCrypto.SecretBuffer(32); RandomNumberGenerator.Fill(newKey);
    if (_vaultKey is not null) PmvCrypto.Wipe(_vaultKey);
    _vaultKey = newKey;
    Header.Slots.Clear();
    Header.Slots.Add(MakePasswordSlot(1, password, DefaultMKiB, DefaultT));
    var rk = PmvCrypto.SecretBuffer(32); RandomNumberGenerator.Fill(rk);
    Header.Slots.Add(MakeRecoverySlot(2, rk));
    var text = RecoveryKeyFormat.Encode(rk); PmvCrypto.Wipe(rk);
    return text;   // the body is re-encrypted with the new key on the next Serialize()
}
```

Gotcha: **rotating the vault key does not protect data that was already copied.** If an attacker has an old file and the old password, rotation only protects future saves. Tell the user to change their important site passwords too.

## 7. Saving and backups

### 7.1 Atomic, verified save

Not run — check before use.
```csharp
public static class PmvFile
{
    public static void SaveAtomic(string path, byte[] fileBytes, Func<byte[], bool> verify)
    {
        // 1. Check the new bytes decrypt before touching the real file (catches serializer bugs).
        if (!verify(fileBytes)) throw new InvalidOperationException("Self-check failed; not saving");

        string dir = Path.GetDirectoryName(Path.GetFullPath(path))!;
        string tmp = Path.Combine(dir, $".{Path.GetFileName(path)}.{Guid.NewGuid():N}.tmp");  // same volume!
        using (var fs = new FileStream(tmp, FileMode.CreateNew, FileAccess.Write, FileShare.None, 4096, FileOptions.WriteThrough))
        {
            fs.Write(fileBytes);
            fs.Flush(flushToDisk: true);
        }
        // 2. Atomic swap. File.Replace keeps the previous file as a backup in one operation (NTFS).
        //    Cloud-sync clients sometimes hold the file open - retry a few times with backoff.
        for (int attempt = 0; ; attempt++)
        {
            try
            {
                if (File.Exists(path)) File.Replace(tmp, path, path + ".prev", ignoreMetadataErrors: true);
                else File.Move(tmp, path);
                return;
            }
            catch (IOException) when (attempt < 5) { Thread.Sleep(200 * (attempt + 1)); }
        }
    }
}
```

Failure modes to test:
- Power loss between steps: in a debug build, kill the process with Task Manager at each line.
- Disk full: on `IOException`, keep the old file and tell the user.
- File locked by OneDrive.
- Read-only folder.
- A path on a network share: `File.Replace` may not be atomic there, so fall back to "write under a new name + keep the old one".

### 7.2 Rolling encrypted backups

- After every successful save, copy the file to `%LOCALAPPDATA%\YourApp\backups\{vault_id}\{yyyyMMdd-HHmmss}-r{revision}.pmv`. Keep the last **10 saves plus one per day for 30 days** (a common pattern; choose your own).
- Backups use the same encrypted format, so they are safe at rest. **But they keep the old key slots.** After a password change, old backups still open with the *old* password. Tell the user, and offer two choices:
  - "Re-encrypt backups with new password": rewrap each backup's slot. This needs the old password, which you have during the change flow.
  - "Delete old backups".
- Show backups in the UI with revision, date and item count. The item count is only known after unlock, so decrypt on demand.
- Don't back up to the same cloud folder as the vault unless the user asks. A sync conflict could clobber both.

## 8. Sync and conflict handling (file in a cloud folder)

This is the cheapest zero-knowledge sync: the user picks a vault path inside OneDrive/Dropbox/Google Drive, and you never run a server.

The problem: two devices edit offline, and the sync client creates a "conflicted copy". Dropbox names it something like `vault (Device's conflicted copy 2026-11-27).pmv`; OneDrive uses something like `vault-DEVICENAME.pmv`. Naming varies, so detect copies by the pattern `vault*.pmv` in the same folder with the same `vault_id`.

### 8.1 Three-way merge

Keep a local, encrypted **base snapshot**: the last body you know both sides shared. Store it as `%LOCALAPPDATA%\YourApp\base\{vault_id}.pmv`, in the same format. Then merge item by item, using the item id:

| Base | Local | Remote | Result |
|---|---|---|---|
| absent | present | absent | keep local (new) |
| absent | absent | present | take remote (new) |
| X | X | Y | take remote |
| X | Y | X | keep local |
| X | Y | Z | **conflict**: keep the version with the higher `modifiedAt`, add the other version's content to `history`, and flag it "Merged - review" |
| X | deleted (tombstone) | X | delete |
| X | deleted | Y (edited) | **keep Y** and drop the tombstone (an edit beats a delete, which is safer for user secrets) |

Not run — check before use.
```csharp
public sealed record Item(string Id, long ModifiedAt, int Rev, string Json);
public sealed record Tomb(string Id, long DeletedAt);

public static class VaultMerge
{
    public static (List<Item> items, List<Tomb> tombs, List<string> conflicts) Merge(
        IReadOnlyDictionary<string, Item> b, IReadOnlyDictionary<string, Item> l, IReadOnlyDictionary<string, Item> r,
        IReadOnlyDictionary<string, Tomb> lt, IReadOnlyDictionary<string, Tomb> rt)
    {
        var outItems = new List<Item>(); var outTombs = new Dictionary<string, Tomb>(); var conflicts = new List<string>();
        foreach (var id in b.Keys.Union(l.Keys).Union(r.Keys).Union(lt.Keys).Union(rt.Keys).Distinct())
        {
            b.TryGetValue(id, out var bi); l.TryGetValue(id, out var li); r.TryGetValue(id, out var ri);
            bool lDel = lt.ContainsKey(id), rDel = rt.ContainsKey(id);
            bool lChanged = li is not null && (bi is null || li.Rev != bi.Rev || li.Json != bi.Json);
            bool rChanged = ri is not null && (bi is null || ri.Rev != bi.Rev || ri.Json != bi.Json);

            if (lDel && rDel) { outTombs[id] = lt[id]; continue; }
            if (lDel) { if (rChanged) outItems.Add(ri!); else outTombs[id] = lt[id]; continue; }   // edit beats delete
            if (rDel) { if (lChanged) outItems.Add(li!); else outTombs[id] = rt[id]; continue; }

            if (li is null) { if (ri is not null) outItems.Add(ri); continue; }
            if (ri is null) { outItems.Add(li); continue; }
            if (lChanged && rChanged && li.Json != ri.Json)
            {
                var (win, lose) = li.ModifiedAt >= ri.ModifiedAt ? (li, ri) : (ri, li);
                outItems.Add(win with { Rev = Math.Max(li.Rev, ri.Rev) + 1 });   // caller copies lose's content into history
                conflicts.Add(id);
            }
            else outItems.Add(rChanged ? ri : li);
        }
        return (outItems, outTombs.Values.ToList(), conflicts);
    }
}
```

Rules around the merge:
- Only merge files with the **same `vault_id`**. A different id means a different vault (the user copied a file), so never merge it silently.
- Both files must decrypt with the current vault key. If the remote copy has different slots (the password was changed on the other device), unlock it separately with the password the user knows, merge, then save with the *newest* slot set (highest revision wins for slots).
- Purge tombstones older than 90 days, but only after every known device has synced. Without a server you can't know that, so keep them longer; they are tiny.
- After merging: save the result, update the base snapshot, and rename the conflicted copy to `.merged`. Don't delete it; let the user clean up.
- Clock skew: `modifiedAt` comes from device clocks. It only picks a winner and never drops data, because the losing version goes into history.

### 8.2 File watcher

Use a `FileSystemWatcher` on the vault folder and debounce for 2 s, because sync clients write in bursts. On a change: re-read the file, compare `revision`, and merge if needed. Cloud placeholders ("files on demand") may not be downloaded yet, so reading triggers a download. Handle slow reads off the UI thread.

## 9. Recovery key format

- Turn 32 random bytes into Base32 (the RFC 4648 alphabet, no padding). That gives 52 characters, shown in groups of 4: `ABCD-EFGH-…`. Add a 2-character checksum group (for example, the first byte of the key's SHA-256, in Base32) so typos are caught before running the unwrap.
- Generate the **Emergency Kit** locally: a printable page (WPF `PrintDialog` or a local PDF) with the vault file location, the recovery key, and the advice "store offline". Never upload it or email it.
- Make the user type back 4 random groups before setup finishes. This proves they saved it.

## 10. Testing plan

**Known-answer and fixture tests**
- Commit `tests/fixtures/v1-sample.pmv`, created with a **throwaway test password** (e.g. `test-only-password-1`) and a recovery key printed in the test. Every future version must open it and produce the same JSON. This is your backward-compatibility guarantee.
- Primitive vectors:
  - HKDF against RFC 5869 Test Case 1 (`OKM = 3cb25f25…5865`).
  - TOTP against RFC 6238 (see [[TOTP Authenticator Build Guide]]).
  - Argon2id cross-checked between NSec and a second implementation (see [[Crypto Libraries - Don't Roll Your Own]]).

**Property tests** (FsCheck or plain loops)
- `Parse(Serialize(v))` round-trips for random item sets.
- Flipping **any single bit** of a saved file makes the unlock or the body decrypt fail. It never silently returns data. Loop over every byte position of a small fixture.
- Truncating the file at every possible length gives a clean `InvalidDataException`, never `IndexOutOfRangeException` or a hang.
- Merge: `Merge(b, x, x) == x` and `Merge(b, b, r) == r`. No item id ever disappears unless a tombstone exists.

**Fuzzing the parser**
- .NET: SharpFuzz instruments .NET assemblies for AFL/libFuzzer. Target `PmvVault.Parse(bytes)` and `PmvHeader.Parse(bytes)`, and use your fixtures as the seed corpus. Any exception other than `InvalidDataException`/`NotSupportedException` is a bug. (Tool name from general knowledge; check its current README for Windows setup.)
- Rust: `cargo fuzz` with `fuzz_target!(|data: &[u8]| { let _ = parse(data); })`.

**Failure injection**
- Kill during save (see 7.1), disk full, read-only, an OneDrive lock.
- A crafted header with a giant `m_kib`: it must be rejected before any allocation.
- A header claiming `hlen = 0xFFFFFFFF`.

## 11. Rust alternative (RustCrypto)

Not run — check before use.
```toml
[dependencies]
argon2 = "0.5"
chacha20poly1305 = "0.10"   # 0.11 (Jun 2026) exists with trait changes - pin or adapt
hkdf = "0.12"
sha2 = "0.10"
rand = "0.8"
zeroize = { version = "1", features = ["derive"] }
```

Not run — check before use.
```rust
use argon2::{Algorithm, Argon2, Params, Version};
use chacha20poly1305::{aead::{Aead, KeyInit, Payload}, Key, XChaCha20Poly1305, XNonce};
use rand::{rngs::OsRng, RngCore};
use zeroize::Zeroizing;

/// Argon2id KEK. RustCrypto's argon2 supports p > 1 (unlike NSec), but store p in the header either way.
fn derive_kek(pw: &[u8], salt: &[u8; 16], m_kib: u32, t: u32, p: u32) -> Result<Zeroizing<[u8; 32]>, argon2::Error> {
    let params = Params::new(m_kib, t, p, Some(32))?;
    let mut out = Zeroizing::new([0u8; 32]);
    Argon2::new(Algorithm::Argon2id, Version::V0x13, params).hash_password_into(pw, salt, out.as_mut())?;
    Ok(out)
}

fn wrap(kek: &[u8; 32], vault_key: &[u8; 32], ad: &[u8]) -> ([u8; 24], Vec<u8>) {
    let cipher = XChaCha20Poly1305::new(Key::from_slice(kek));
    let mut nonce = [0u8; 24];
    OsRng.fill_bytes(&mut nonce);
    let ct = cipher.encrypt(XNonce::from_slice(&nonce), Payload { msg: vault_key, aad: ad })
        .expect("encryption cannot fail for valid sizes");
    (nonce, ct)
}

fn unwrap(kek: &[u8; 32], nonce: &[u8; 24], ct: &[u8], ad: &[u8]) -> Option<Zeroizing<Vec<u8>>> {
    let cipher = XChaCha20Poly1305::new(Key::from_slice(kek));
    cipher.decrypt(XNonce::from_slice(nonce), Payload { msg: ct, aad: ad }).ok().map(Zeroizing::new)
}
```

Interop check: a vault written by the C# code must open in the Rust code, and the other way round. libsodium's XChaCha20-Poly1305-IETF and RustCrypto's `XChaCha20Poly1305` implement the same construction. NSec's Argon2id (p=1) should match RustCrypto's for the same m/t/p/salt (expected, not tested here). Make this a CI test. If it fails, you have probably found a units bug; KiB vs bytes is the classic one.

## 12. Error catalogue (what the user sees)

Map every failure to one of these. Messages are deliberately plain; the code column is for logs and support (never log secrets or paths inside the user's profile).

| Code | Condition | Detected in | User message | Recovery offered |
|---|---|---|---|---|
| `E_NOT_PMV` | Magic mismatch or file < minimum size | `PmvVault.Parse` | "This isn't a vault file for this app." | Open another file |
| `E_NEWER_MAJOR` | `major != 1` | `Parse` | "This vault was made by a newer version. Please update." | Link to download page |
| `E_NEWER_CRITICAL` | Unknown TLV without the high bit | `PmvHeader.Parse` | Same as above | Same |
| `E_HEADER_BAD` | Truncated TLV, overrun, duplicate field, missing end, > 64 records | `PmvHeader.Parse` | "The vault file is damaged." | Restore a backup |
| `E_SLOT_RANGE` | KDF params out of range, bad slot id | `ParseSlot` | "The vault file is damaged or was changed to weaken it." | Restore a backup |
| `E_BODY_LEN` | `body_len` wrong or > 256 MiB | `Parse` | "The vault file is damaged." | Restore a backup |
| `E_WRONG_PW` | No password slot unwraps | `UnlockWithPassword` | "Wrong password." | Retry (with growing delay), recovery key |
| `E_WRONG_RK` | Recovery checksum fails or slot doesn't unwrap | recovery flow | "That recovery key doesn't match this vault." | Retry, check the printed kit |
| `E_TAMPERED` | A slot opened but the body failed | `DecryptBody` | "The vault file is damaged or was tampered with." | Restore a backup; show the backups list |
| `E_ROLLBACK` | `revision` lower than the highest seen | after unlock | "This vault is older than one you opened before. A sync service may have restored an old copy." | Open anyway (read-only) / find newer copy |
| `E_NO_MEMORY` | Argon2id allocation refused | `DeriveArgon2id` | "This device doesn't have enough free memory for this vault's security settings." | Close apps, or re-wrap with lower settings on another device |
| `E_SAVE_SELFCHECK` | New bytes don't decrypt | `SaveAtomic` | "Couldn't save safely; nothing was changed." | Retry; report a bug |
| `E_SAVE_LOCKED` | `IOException` after retries | `SaveAtomic` | "The vault file is in use (maybe by OneDrive). Try again in a moment." | Retry button |
| `E_DISK_FULL` | `IOException` with disk-full HRESULT | `SaveAtomic` | "The disk is full. Your previous vault is unchanged." | Free space, retry |

Rule: before any slot opens, every failure the user can trigger by typing is `E_WRONG_PW`. Only after a slot opens may you say "damaged" (section 5, rule 3).

## 13. Quick reference (constants)

| Constant | Value |
|---|---|
| Magic | `50 4D 56 41 55 4C 54 00` (`PMVAULT\0`) |
| Endianness | little-endian everywhere (except the age-style chunk counter in other formats) |
| Fixed prefix | 16 bytes (magic 8, major 2, minor 2, header_len 4) |
| `header_len` max | 65,536 |
| `body_len` | 16 (empty plaintext + tag) to 268,435,456 |
| Body nonce | 24 bytes, new per save |
| Slot value size | 102 bytes: id 1, type 1, salt 16, m 4, t 4, p 4, nonce 24, wrapped 48 |
| Slot AD size | 55 bytes: `"PMV1-SLOT"` 9, vault_id 16, id 1, type 1, salt 16, m 4, t 4, p 4 |
| Slots | 1-8, unique ids 1-8 |
| Header records | ≤ 64 |
| Argon2id defaults | m = 65,536 KiB, t = 3, p = 1 |
| Argon2id bounds | m 19,456-4,194,304 KiB; t 2-64; p = 1 (NSec) |
| PBKDF2 bounds | 600,000-10,000,000 iterations, SHA-256 |
| HKDF labels | `pmv1-recovery` (recovery KEK), `pmv-hello-v1` (Hello wrap), `pmv-secret-key-v1` (Secret Key mix) |
| Recovery key | 32 random bytes → 52 Base32 chars in groups of 4 + 2-char checksum |
| Local state | `%LOCALAPPDATA%\YourApp\state.json` (highest revision per vault), `backups\{vault_id}\`, `base\{vault_id}.pmv` |
| Backups kept | last 10 saves + 1 per day for 30 days (product choice) |
| File read cap | 260 MiB |

## 14. Deterministic known-answer tests

Random salts and nonces make every saved file different, which makes golden-byte tests impossible. Add a test-only seam:

Not run — check before use.
```csharp
public interface IRandomSource { void Fill(Span<byte> buffer); }

public sealed class OsRandom : IRandomSource
{
    public void Fill(Span<byte> buffer) => System.Security.Cryptography.RandomNumberGenerator.Fill(buffer);
}

/// TEST ONLY: deterministic bytes from a counter. Never compile this into a release build.
#if TESTS
public sealed class CountingRandom(byte seed) : IRandomSource
{
    byte _next = seed;
    public void Fill(Span<byte> buffer) { for (int i = 0; i < buffer.Length; i++) buffer[i] = _next++; }
}
#endif
```

- Route every `RandomNumberGenerator` call in `PmvVault`/`PmvCrypto` through `IRandomSource` (constructor injection).
- With `CountingRandom(0x00)` and a fixed `SavedAt`, `Create("test-only-password-1")` must produce **identical bytes** every run. Commit those bytes as `tests/fixtures/v1-deterministic.pmv` and its SHA-256 as the expected value.
- Add a CI check that release builds contain no type named `CountingRandom` (reflection test or `rg` over the publish folder).
- Keep the **random** fixture from section 10 too: it proves the real code path opens old files.

Extra property tests worth adding:
- Changing any single header field and re-serialising (without re-encrypting) must make `DecryptBody` fail.
- Swapping slot 1 and slot 2 values (keeping ids) must make both unwraps fail, because the AD includes `slot_id` and `slot_type`.
- Lowering `t` in a slot by 1 must make that slot fail to unwrap (AD binding), not open faster.

## 15. v2 roadmap (don't build these into v1)

| Feature | Format change | Notes |
|---|---|---|
| Per-item keys | Body holds items encrypted under item keys wrapped by the vault key | Enables sharing one item and partial re-keying ([[Secure Sharing and Emergency Access]]) |
| Key commitment | 32-byte commitment per slot and for the body | Defends against partitioning-oracle style attacks if you ever decrypt attacker-chosen blobs ([[Password Manager Architecture]]) |
| Secret Key / device key factor | New slot type mixing Argon2id output with a device secret | 1Password-style 2SKD |
| Attachments | Separate chunked files (age-style STREAM) referenced by id | Code in [[Other Security and Privacy App Ideas]] |
| Server sync | Per-item revisions on a server; this file becomes a cache | Authenticated public keys, no downgrade |
| Hybrid post-quantum sharing | X25519 + ML-KEM-768 wrapped item keys | [[Post-Quantum Crypto for App Developers]] |
| Minimum-version field | Critical TLV `app_min_version` becomes enforced | Lets you refuse downgrade after a format upgrade |

## Worked example

Goal: take the reference code above from "nothing" to "a vault file on disk that survives a crash, reopens, rejects a wrong password, changes password and upgrades its KDF", in the order you would actually build it. The two missing helpers from earlier sections (`RecoveryKeyFormat` and a save-time verifier) are filled in here.

**Step 1 - the recovery key format (section 9).** 32 bytes = 256 bits; Base32 uses 5 bits per character, so 52 characters (the last one carries 1 real bit + 4 zero bits). Add a 2-character checksum built from the first 10 bits of SHA-256 of the key. The result is shown as 13 groups of 4 key characters followed by one 2-character checksum group: `XXXX-XXXX-…-XXXX-CC` (67 characters with dashes).

Not run — check before use.
```csharp
using System.Security.Cryptography;
using System.Text;

public static class RecoveryKeyFormat
{
    const string Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";   // RFC 4648 Base32

    public static string Encode(ReadOnlySpan<byte> key32)
    {
        if (key32.Length != 32) throw new ArgumentException("Recovery key must be 32 bytes");
        var chars = new char[52]; int bitBuf = 0, bits = 0, o = 0;
        foreach (byte b in key32)
        {
            bitBuf = (bitBuf << 8) | b; bits += 8;
            while (bits >= 5) { chars[o++] = Alphabet[(bitBuf >> (bits - 5)) & 31]; bits -= 5; }
        }
        if (bits > 0) chars[o++] = Alphabet[(bitBuf << (5 - bits)) & 31];     // o == 52 now
        Span<byte> h = stackalloc byte[32]; SHA256.HashData(key32, h);
        int c = (h[0] << 2) | (h[1] >> 6);                                     // first 10 bits
        var sb = new StringBuilder(80);
        for (int i = 0; i < 52; i += 4) { if (i > 0) sb.Append('-'); sb.Append(chars, i, 4); }
        sb.Append('-').Append(Alphabet[c >> 5]).Append(Alphabet[c & 31]);
        Array.Clear(chars);
        return sb.ToString();      // 13 groups of 4 + "-XY"; show once, never log
    }

    /// Accepts lower case, spaces or dashes, and the common 0/O, 1/I, 8/B typos.
    public static bool TryDecode(string text, Span<byte> key32)
    {
        var clean = new StringBuilder(54);
        foreach (char ch in text.ToUpperInvariant())
        {
            char c = ch switch { '0' => 'O', '1' => 'I', '8' => 'B', _ => ch };
            if (Alphabet.Contains(c)) clean.Append(c);
            else if (ch is not ('-' or ' ')) return false;
        }
        if (clean.Length != 54 || key32.Length != 32) return false;
        int bitBuf = 0, bits = 0, o = 0;
        for (int i = 0; i < 52; i++)
        {
            bitBuf = (bitBuf << 5) | Alphabet.IndexOf(clean[i]); bits += 5;
            if (bits >= 8) { key32[o++] = (byte)(bitBuf >> (bits - 8)); bits -= 8; }
        }
        if ((bitBuf & ((1 << bits) - 1)) != 0) return false;                  // the 4 spare bits must be zero
        Span<byte> h = stackalloc byte[32]; SHA256.HashData(key32, h);
        int expected = (h[0] << 2) | (h[1] >> 6);
        int got = (Alphabet.IndexOf(clean[52]) << 5) | Alphabet.IndexOf(clean[53]);
        return got == expected;    // false -> E_WRONG_RK "check the printed kit" before any unwrap
    }
}
```

Test: `TryDecode(Encode(k))` round-trips for 10,000 random keys; changing any single character makes `TryDecode` return false in at least 99.9% of cases (the 10-bit checksum misses about 1 in 1,024 random errors; the slot AEAD catches the rest).

**Step 2 - a verifier for `SaveAtomic` that uses the in-memory vault key** (so saving never needs the password again). Add inside `PmvVault`:

Not run — check before use.
```csharp
/// Parses the candidate file bytes and checks the body decrypts with THIS vault's key and
/// yields exactly the plaintext we meant to save.
public bool VerifyBytes(byte[] fileBytes)
{
    var (parsed, ad, nonce, ct) = Parse(fileBytes);
    if (!parsed.Header.VaultId.AsSpan().SequenceEqual(Header.VaultId)) return false;
    var pt = PmvCrypto.SecretBuffer(ct.Length - PmvCrypto.TagSize);
    try
    {
        return PmvCrypto.Open(_vaultKey!, nonce, ad, ct, pt)
            && CryptographicOperations.FixedTimeEquals(pt, BodyJson);
    }
    finally { PmvCrypto.Wipe(pt); }
}
```

**Step 3 - create and save the first vault.**

Not run — check before use.
```csharp
string path = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "ExampleNotes", "vault.pmv");
Directory.CreateDirectory(Path.GetDirectoryName(path)!);

using var vault = await Task.Run(() => PmvVault.Create(passwordFromPasswordBox, out recoveryKitText));
// Show recoveryKitText ONCE on the Emergency Kit screen, ask the user to type back 4 random groups, then drop it.

byte[] bytes = vault.Serialize();                      // revision 1
PmvFile.SaveAtomic(path, bytes, vault.VerifyBytes);    // verify -> temp -> flush -> File.Replace
```

What to check on disk: file starts with `50 4D 56 41 55 4C 54 00`, bytes 8-9 are `01 00`, bytes 10-11 `00 00`; with two slots the header is 3+16 + 3+8 + 3+8 + 3+1 + 3+1 + 2×(3+102) + 3 = 262 bytes, so `header_len` (bytes 12-15) reads `06 01 00 00`, and the total size is 16 + 262 + 28 + (body length + 16).

**Step 4 - reopen, with the error catalogue (section 12) in one place.**

Not run — check before use.
```csharp
public enum OpenResult { Ok, NotPmv, NewerVersion, Damaged, WrongPassword, Tampered, NoMemory }

public static async Task<(OpenResult, PmvVault?)> OpenAsync(string path, string password)
{
    var info = new FileInfo(path);
    if (info.Length > 260L * 1024 * 1024) return (OpenResult.Damaged, null);       // read cap before reading
    byte[] file = await File.ReadAllBytesAsync(path);
    PmvVault v; byte[] ad, nonce, ct;
    try { (v, ad, nonce, ct) = PmvVault.Parse(file); }
    catch (NotSupportedException) { return (OpenResult.NewerVersion, null); }
    catch (InvalidDataException ex) when (ex.Message == "Not a PMV file") { return (OpenResult.NotPmv, null); }
    catch (InvalidDataException) { return (OpenResult.Damaged, null); }

    bool ok;
    try { ok = await Task.Run(() => v.UnlockWithPassword(password)); }              // Argon2id off the UI thread
    catch (CryptographicException) { return (OpenResult.NoMemory, null); }
    if (!ok) { v.Dispose(); return (OpenResult.WrongPassword, null); }
    if (!v.DecryptBody(ad, nonce, ct)) { v.Dispose(); return (OpenResult.Tampered, null); }  // only now "damaged"
    return (OpenResult.Ok, v);
}
```

(Matching on exception messages is fragile; in your real code throw a small `PmvFormatException(ErrorCode)` from the parser instead. The shape of the flow is the point here.)

**Step 5 - rollback check and silent KDF upgrade right after unlock** (section 5, rules 4-5). Add inside `PmvVault`:

Not run — check before use.
```csharp
public bool NeedsKdfUpgrade() =>
    Header.Slots.Any(s => s.Type == SlotType.PasswordPbkdf2 ||
                         (s.Type == SlotType.PasswordArgon2id && (s.MKiB < DefaultMKiB || s.T < DefaultT)));

/// Call while you still hold the password the user just typed.
public void UpgradeKdf(string password)
{
    for (int i = 0; i < Header.Slots.Count; i++)
    {
        var s = Header.Slots[i];
        bool weak = s.Type == SlotType.PasswordPbkdf2 ||
                    (s.Type == SlotType.PasswordArgon2id && (s.MKiB < DefaultMKiB || s.T < DefaultT));
        if (weak) Header.Slots[i] = MakePasswordSlot(s.Id, password, DefaultMKiB, DefaultT);   // new salt + nonce
    }
}
```

Then in the app: compare `Header.Revision` with the highest revision stored for this `vault_id` in `state.json` (warn on lower), call `UpgradeKdf` if needed, `Serialize()` and `SaveAtomic(...)` again, and update `state.json`.

**Step 6 - change the password and clean up after it.** `vault.ChangePassword(current, next)`, then save, then (a) delete the quick-unlock blob for this vault (section 7.2 / [[Hardware Key Unlock]]), (b) offer to re-encrypt or delete the backups that still open with the old password, (c) tell the user the recovery key is unchanged.

**Step 7 - the four tests that catch most real bugs.**
1. Bit-flip loop over the saved file: every position makes `OpenAsync` return `WrongPassword` (a header or slot byte) or `Tampered`/`Damaged` - never `Ok`.
2. Truncate at every length 0..N-1: always `NotPmv` or `Damaged`, never an unhandled exception.
3. A slot with `m_kib = 4_194_305` is rejected by `ParseSlot` before Argon2id runs (time the call: it must take milliseconds).
4. `UpgradeKdf` on a fixture made with m = 19,456, t = 2 produces a file that still opens with the same password and whose slot now reads m = 65,536, t = 3.

## Pitfalls

- **Units:** NSec's `MemorySize` is in KiB, libsodium's C API `memlimit` is in bytes, and KeePass stores bytes. Put the unit in every variable name (`mKiB`).
- **NSec's Argon2id is single-lane (p=1).** NSec can't open files made elsewhere with p=4. Reject them with a clear message, or use another Argon2 implementation for those files.
- **Don't tell "wrong password" apart from "tampered slot".**
- **Check header limits before running the KDF.** Otherwise a file with a 4 GiB `m_kib` is a denial of service.
- **Old backups keep old passwords.**
- **Invalidate quick-unlock blobs** on a password change and on vault-key rotation. Store the vault revision or slot hash each blob was made for.
- **Strings leak.** Keep the unlocked window short and auto-lock aggressively.
- **Clock-based fields are hints**, never security decisions.
- **Slot-type assumptions:** code that does `FindIndex(... PasswordArgon2id)` without checking for `-1` breaks PBKDF2-only vaults (fixed in section 6).
- **`ArrayPool` for decrypted bodies:** the pool doesn't clear on return by default. Use `SecretBuffer` and `Wipe`.
- **Logging the header:** the header has no secrets, but the vault path and item counts are personal data; keep logs minimal.
- **Merging across password changes:** a remote copy may have different slots. Unlock it separately, merge, then keep the newest slot set.

## Feature ideas to reuse

- The slot design (password + recovery + device) works for any encrypted-container app: notes, journal, authenticator, file vault, password manager.
- The "verify before replace" atomic save helper, for every app that writes user data.
- Three-way merge with tombstones, for notes or task apps synced through cloud folders.
- The fixture-file backward-compatibility test, for every file format you ship.
- An Emergency Kit generator with type-back confirmation.

## FAQ

**Why a random vault key plus key slots instead of deriving the encryption key from the password?**
So a password change rewraps 48 bytes instead of re-encrypting everything, and so a recovery key (or later a hardware key, [[Hardware Key Unlock]]) can open the same vault. LUKS, Aegis and 1Password all use the same idea.

**Why XChaCha20-Poly1305 and not AES-GCM?**
The 24-byte nonce makes random nonces safe for any realistic number of saves, and libsodium/NSec implement it in constant time without AES hardware. AES-256-GCM would also be fine with careful nonce handling; see [[Crypto Libraries - Don't Roll Your Own]].

**Are Argon2id m = 64 MiB, t = 3, p = 1 strong enough?**
They match RFC 9106's second recommended option except for p (NSec supports only p = 1), and sit well above the OWASP floor (19 MiB, t = 2). Benchmark on your slowest target machine and raise memory if unlock stays under about 1 s.

**Why is the whole header the body's associated data?**
So nobody can lower KDF settings, swap slots or roll back the revision without the body failing to decrypt. Slot parameters are also bound into each slot's own AD (section 3.3).

**What does the user see if the file is corrupted?**
"Wrong password" until a slot opens, then "damaged or tampered - restore a backup?" (section 12). Never reveal which failed first.

**Can I open a KeePass or Bitwarden export, or an authenticator backup, with this code?**
No, PMV is its own format. Password-manager importers live in [[Vault Formats and Import-Export]] and authenticator imports (otpauth, Google migration) in [[TOTP Authenticator Build Guide]]; both write into the PMV body JSON.

**Is it safe to keep the vault in OneDrive or Dropbox?**
Yes for confidentiality (the file is encrypted end to end); the risks are conflicts and rollbacks, handled by revisions, the base snapshot and the three-way merge in section 8. For multi-device sync with a server, see [[Server Sync Design for End-to-End Encrypted Apps]].

**How do I know my parser is safe against hostile files?**
Bounds checks before any KDF, the property tests in section 10, and a fuzzing campaign with the harness in [[Fuzzing the Vault Parser]]. Any exception other than `InvalidDataException`/`NotSupportedException` is a bug.

**What should go in v2 first?**
Per-item keys (needed for sharing, [[Secure Sharing and Emergency Access]]) and key commitment. Don't add them to v1; bump the major version.

## Unverified / changes fast

- The worked-example helpers (`RecoveryKeyFormat`, `VerifyBytes`, `UpgradeKdf`, `OpenAsync`) have not been compiled; the 262-byte header size assumes exactly two slots and no optional TLVs.
- The whole C# reference has not been compiled and run end to end; individual API names were checked against NSec and .NET docs when the note was first written.
- NSec's Argon2id output for p = 1 matching RustCrypto's for the same params is **expected, not tested** here.
- Dropbox/OneDrive conflicted-copy naming patterns are from general experience and change.
- `File.Replace` atomicity on network shares and on cloud placeholder files is not guaranteed; test on your target setups.
- NSec version (26.4.0) and its libsodium dependency: recheck before release ([[Crypto Libraries - Don't Roll Your Own]]).

## Real-world references

- [[Reference Repos - Security and Password Apps]] - KeePassXC `src/format` (KDBX4 reader/writer), Aegis `docs/vault.md` (slot-based vault in one page), age v1 spec (minimal reviewable format), Cryptomator architecture (masterkey + header).
- [[Postmortems - Security Breaches in Password Managers and Auth]] - LastPass 2022: unencrypted URLs and low legacy PBKDF2 iterations (PMV encrypts the whole body and upgrades slots on unlock); KeePass CVE-2023-24055 (config-triggered export; PMV keeps dangerous settings inside the encrypted body).
- [[Postmortems - Outages, Data Loss and Bad Deploys]] - why verify-before-replace saves and rolling backups matter.
- [[Standards, RFCs and Specs Every App Developer Meets]] - RFC 9106 (Argon2), RFC 5869 (HKDF), RFC 8439 (ChaCha20-Poly1305), NIST SP 800-63B-4 (NFC). Base32 is RFC 4648: https://www.rfc-editor.org/rfc/rfc4648
- KeePass KDBX 4 format notes (Wladimir Palant, 2023) - https://palant.info/2023/03/29/documenting-keepass-kdbx4-file-format/
- Aegis vault format - https://github.com/beemdevelopment/Aegis/blob/master/docs/vault.md
- age v1 specification - https://age-encryption.org/v1

## Sources

Checked 2026-11 unless noted.
- https://nsec.rocks/docs/api/nsec.cryptography.passwordbasedkeyderivationalgorithm
- https://nsec.rocks/docs/api/nsec.cryptography.argon2parameters
- https://nsec.rocks/docs/api/nsec.cryptography.aeadalgorithm
- https://nsec.rocks/docs/api/nsec.cryptography.key
- https://nsec.rocks/docs/api/nsec.cryptography.keyblobformat
- https://www.nuget.org/packages/NSec.Cryptography
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- https://www.rfc-editor.org/rfc/rfc9106.html
- https://www.rfc-editor.org/rfc/rfc5869.html
- https://pages.nist.gov/800-63-4/sp800-63b.html
- https://palant.info/2023/03/29/documenting-keepass-kdbx4-file-format/
- https://crates.io/api/v1/crates/chacha20poly1305
- https://pages.nist.gov/800-63-4/sp800-63b/authenticators/ — NFC normalisation guidance (§3.1.1.2)

## Related

- [[Password Manager Architecture]] — the reasoning behind each choice
- [[Crypto Libraries - Don't Roll Your Own]] — NSec/BCL details and vectors
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — quick unlock, clipboard, auto-lock
- [[Vault Formats and Import-Export]] — password-manager importers and the format comparison
- [[Security Code Review Checklist - Apps That Hold Secrets]] — review this code before release
- [[Secure Sharing and Emergency Access]] — the v2 per-item key design
- [[TOTP Authenticator Build Guide]] — store authenticator seeds as `totp` items in the body
- [[Fuzzing the Vault Parser]] — the complete SharpFuzz harness for this parser (section 10)
- [[Hardware Key Unlock]] — slot types 4-6 for YubiKey / FIDO2 / PRF
- [[Server Sync Design for End-to-End Encrypted Apps]] — v2 server sync replacing file sync
- [[Security Apps MOC]]
