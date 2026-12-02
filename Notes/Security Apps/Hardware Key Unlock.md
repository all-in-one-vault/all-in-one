---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, password-manager, yubikey, fido2, webauthn]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to add hardware security keys as a vault unlock factor to an encrypted app built on the PMV vault format (authenticator, encrypted notes, file vault or password manager): YubiKey HMAC-SHA1 challenge-response, FIDO2 hmac-secret and WebAuthn PRF, new key-slot types with password-AND-key and key-OR-password designs, salt/challenge rotation, recovery, Windows access constraints, and C# code with the Yubico .NET SDK (Yubico.YubiKey 1.17.x)."
use-when: ["adding YubiKey or other security-key unlock to an authenticator, file encryptor, encrypted notes app or password manager", "choosing between HMAC-SHA1 challenge-response, FIDO2 hmac-secret and WebAuthn PRF", "designing key slots that need a password AND a hardware key", "writing C# against the Yubico .NET SDK OtpSession or Fido2Session", "planning recovery when a user loses a hardware key"]
stack: [csharp, dotnet, yubico-sdk, fido2, ctap2, webauthn, javascript]
level: advanced
---

# Hardware Key Unlock

Hardware keys stop the most common real attack on a stolen vault: offline guessing of a weak unlock password. Combined with the password, a key makes the stolen file useless without the physical device. The same idea protects an authenticator's seed backup (Aegis-style), an encrypted journal, a file encryptor's key file (age has YubiKey plugins) or a password vault. This note adds hardware factors to the PMV key-slot design, which any of those apps can use.

> [!summary] TL;DR
> - Three mechanisms, all "send a salt, get a keyed hash back": **YubiKey OTP HMAC-SHA1 challenge-response** (20-byte output, works from a normal Windows app), **FIDO2 `hmac-secret`** (32-byte HMAC-SHA-256 output, needs CTAP2 access), **WebAuthn PRF** (the browser/platform wrapper around hmac-secret; salts are hashed first).
> - New slot types: **4 = password + YubiKey HMAC**, **5 = FIDO2 key alone (with PIN)**, **6 = password + FIDO2**. KEK = HKDF-SHA256(Argon2id output ‖ hardware output). The password still runs through Argon2id, so a stolen file *and* key still need the password.
> - Always keep the **recovery-key slot** and encourage **two keys**. Losing the only key on an AND-slot must not lose the vault.
> - On Windows, non-elevated apps can't talk to FIDO devices directly (since Windows 10 1903, general knowledge): use **webauthn.dll** for FIDO2, or the YubiKey **OTP interface**, which works without admin.
> - Ship a parser update that **tolerates unknown slot types** before shipping hardware slots, or older versions will call the vault damaged.

## Use this note when

- You are adding "Unlock with YubiKey / security key" to an authenticator, encrypted journal, file vault, password manager or another encrypted container.
- You need the byte layout, KEK derivation and code, not just the idea.

Read instead:
- The base slot format and parser: [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
- Windows Hello / TPM quick unlock (device-bound convenience, not a second factor for the file): [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- Passkeys as website credentials stored *in* the vault: [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].
- Phones (NFC keys, platform authenticators): [[Mobile and macOS Client Hardening]].

## 1. The three mechanisms

| | YubiKey HMAC-SHA1 challenge-response | FIDO2 `hmac-secret` (CTAP2) | WebAuthn PRF |
|---|---|---|---|
| What the key computes | HMAC-SHA1(slot secret, challenge) | HMAC-SHA-256(CredRandom, salt) per credential | Same as hmac-secret, salt = SHA-256("WebAuthn PRF" ‖ 0x00 ‖ input) |
| Output | 20 bytes | 32 bytes (64 with two salts) | 32 bytes per input (`first`, `second`) |
| Input | 64-byte challenge (or shorter if slot set to variable length) | 32-byte salt(s) | Any-length input, hashed by the browser |
| Secret lives | OTP slot 1 or 2 (programmed with a 20-byte HMAC key) | Per credential, generated on the key | Same |
| Can the secret be backed up | Yes, if you program the same HMAC key into two YubiKeys | No; enrol each key separately | No |
| User verification | Optional touch; no PIN | PIN or biometric (UV) + touch | Platform decides (PIN, Hello, Touch ID) |
| Hardware | YubiKey (and some clones, e.g. OnlyKey **unverified**) | Most FIDO2 keys (YubiKey 5, SoloKeys, Nitrokey 3, Google Titan **unverified** per model) | Security keys, and platform authenticators where supported |
| Windows desktop access | HID keyboard interface, **no admin** | Direct HID needs admin; otherwise webauthn.dll | Browser or webauthn.dll |
| Used by | KeePassXC, KeeChallenge | age-plugin-fido2-hmac, systemd-cryptenroll, LUKS | Bitwarden "log in with passkey + encryption", 1Password **unverified** |

Important CTAP detail: authenticators keep **two** CredRandom values, one used when UV (PIN/biometric) was performed and one when it wasn't. The same salt gives **different outputs** with and without UV. Pick one mode, store it in the slot, and always request it.

## 2. Slot designs

### AND vs OR

```mermaid
flowchart TD
    subgraph "Slot 1 (type 6): password AND key"
      P[password] -->|Argon2id| A[32B]
      H1[FIDO2 hmac-secret] --> B[32B]
      A --> C{HKDF}
      B --> C
      C --> K1[KEK -> unwrap vault key]
    end
    subgraph "Slot 2 (type 2): recovery key"
      R[printed recovery key] -->|HKDF| K2[KEK -> unwrap vault key]
    end
    subgraph "Slot 3 (type 6): backup key AND password"
      P2[password] -->|Argon2id| A2[32B]
      H2[second FIDO2 key] --> B2[32B]
      A2 --> C2{HKDF}
      B2 --> C2
      C2 --> K3[KEK]
    end
```

- **AND (types 4 and 6):** the strong option. Don't also keep a password-only slot, or the hardware factor adds nothing against a stolen file. Keep the recovery slot (it's 256-bit random, not guessable).
- **OR (type 5):** "tap your key instead of typing the password". Convenience with good security if the key has a PIN (FIDO2 keys lock after 8 wrong PINs, per CTAP; **check** your model). Anyone holding the key and PIN opens the vault.

### Extended slot value (PMV v1.1)

The v1 slot is a fixed 102 bytes. Hardware slots append an extension:

| Size | Field | Notes |
|---|---|---|
| 102 | base slot | As v1: id, type, salt, m_kib, t, p, wrap_nonce, wrapped_key. For type 5, m/t/p = 0 |
| 2 | `ext_len` | ≤ 2,048 |
| ext_len | `ext` | TLV list, below |

| Ext TLV | Types | Value |
|---|---|---|
| `0x01` challenge | 4 | 64 random bytes |
| `0x02` otp_slot | 4 | u8: 1 = short press, 2 = long press |
| `0x03` credential_id | 5, 6 | 16-1,023 bytes |
| `0x04` rp_id | 5, 6 | UTF-8, e.g. `example.com` (must match the credential) |
| `0x05` hmac_salt | 5, 6 | 32 random bytes |
| `0x06` salt_mode | 5, 6 | u8: 1 = raw CTAP salt, 2 = WebAuthn PRF input (hash before use) |
| `0x07` uv | 5, 6 | u8: 1 = UV required |
| `0x08` label | all | UTF-8 name shown in UI ("Blue YubiKey"); optional |
| `0x09` aaguid / serial | all | Hint for UI only, never trusted |

Slot AD = v1 slot AD (55 bytes) ‖ `ext_len` ‖ `ext`. So the challenge, credential id, salt and UV flag are all authenticated by the wrap.

### KEK derivation

Not run — check before use.
```text
type 4: kek = HKDF-SHA256(ikm = Argon2id(pw, salt, m, t, p) || HMAC-SHA1 response (20B),
                          salt = vault_id, info = "pmv1.1-slot4" || slot_id)
type 5: kek = HKDF-SHA256(ikm = hmac-secret output (32B),
                          salt = vault_id, info = "pmv1.1-slot5" || slot_id)
type 6: kek = HKDF-SHA256(ikm = Argon2id(...) || hmac-secret output (32B),
                          salt = vault_id, info = "pmv1.1-slot6" || slot_id)
```

HKDF over the concatenation is the standard way to combine two secrets; the result is strong if *either* input is strong. HMAC-SHA1 is still a sound PRF here — the SHA-1 collision attacks don't apply to HMAC used this way.

### Parser compatibility

The v1.0 parser calls `Need(v, 102)` and rejects unknown slot types, so a v1.1 file would show "damaged" in v1.0. Plan:
1. Release 1.0.x: parse slots with `len ≥ 102`; keep unknown types as opaque bytes (they're still covered by the body AD); skip them for unlock; error only if **no** usable slot remains ("This vault needs a newer version of this app to unlock with your security key").
2. Release 1.1 with hardware slots, minor version 1, and the `app_min_version` TLV.

## 3. Challenge and salt rotation

| Option | How | Pros | Cons |
|---|---|---|---|
| Fixed challenge / salt | Set once at enrolment | One touch per unlock | The response is effectively a static secret: malware that sees it once can reuse it forever with the password |
| Rotate on each unlock (HMAC-SHA1) | After unlock, new challenge → second HMAC call → rewrap slot (you still hold the Argon2id output; wipe it after) | Captured responses only open old file copies | Second touch if touch is required |
| Rotate with two salts (FIDO2) | Request `salt1 = current`, `salt2 = next` in **one** assertion; rewrap with `salt2` | Rotation with one touch | Slightly more code |
| Rotate on each save (KeePassXC style) | Challenge = per-save seed | Strongest | Key must be present to save |

Recommendation: FIDO2 two-salt rotation on every unlock; HMAC-SHA1 rotation on unlock when the slot has no touch requirement, otherwise fixed with a "rotate now" button. Remember that rotation never protects **old copies** of the file — those keep their old slot.

## 4. Code (C#, Yubico .NET SDK)

Package: `Yubico.YubiKey` (NuGet listed 1.17.3, updated 2026-08-24; targets .NET Framework 4.7.2, .NET Standard 2.1, .NET 6+).

Not run — check before use. Untested sketch: method names checked against Yubico's docs pages where noted, the rest **unverified**.
```csharp
using System.Security.Cryptography;
using Yubico.YubiKey;
using Yubico.YubiKey.Otp;
using Yubico.YubiKey.Fido2;

public static class HardwareFactor
{
    // ---------- YubiKey OTP HMAC-SHA1 challenge-response (no admin on Windows) ----------

    public static IYubiKeyDevice? FindKey() =>
        YubiKeyDevice.FindAll().FirstOrDefault();                     // UI: let the user pick if several

    /// Returns the 20-byte response. Docs: UseYubiOtp(false) selects HMAC-SHA1; challenge is 64 bytes
    /// unless the slot was configured with UseSmallChallenge().
    public static byte[] ChallengeResponse(IYubiKeyDevice key, Slot slot, ReadOnlySpan<byte> challenge64, Action onTouch)
    {
        using var otp = new OtpSession(key);
        var resp = otp.CalculateChallengeResponse(slot)
            .UseChallenge(challenge64.ToArray())
            .UseYubiOtp(false)
            .UseTouchNotifier(onTouch)                                // runs on another thread: UI hint only
            .GetDataBytes();                                         // raw bytes (type: ReadOnlyMemory<byte>, unverified)
        return resp.ToArray();
    }

    /// Only if the user asks the app to program the key: OVERWRITES that slot.
    /// Most users should use YubiKey Manager instead (e.g. `ykman otp chalresp --touch --generate 2`).
    public static void ProgramSlot(IYubiKeyDevice key, Slot slot, bool requireTouch)
    {
        var hmacKey = new byte[20];
        RandomNumberGenerator.Fill(hmacKey);
        try
        {
            using var otp = new OtpSession(key);
            var op = otp.ConfigureChallengeResponse(slot).UseHmacSha1().UseKey(hmacKey);
            if (requireTouch) op = op.UseButton();
            op.Execute();
            // To make a backup key, program the SAME hmacKey into a second YubiKey now, then wipe it.
        }
        finally { CryptographicOperations.ZeroMemory(hmacKey); }
    }

    // ---------- FIDO2 hmac-secret (direct CTAP; on Windows needs elevation) ----------

    public static (byte[] credentialId, byte[] salt) EnrolFido2(IYubiKeyDevice key, string rpId,
        Func<KeyEntryData, bool> keyCollector)
    {
        using var fido = new Fido2Session(key) { KeyCollector = keyCollector };   // handles PIN + touch prompts
        if (!fido.AuthenticatorInfo.IsExtensionSupported(Extensions.HmacSecret))
            throw new NotSupportedException("This key has no hmac-secret");

        var userId = RandomNumberGenerator.GetBytes(16);
        var mc = new MakeCredentialParameters(new RelyingParty(rpId), new UserEntity(userId) { Name = "vault", DisplayName = "Example Vault" })
        {
            ClientDataHash = SHA256.HashData(RandomNumberGenerator.GetBytes(32))  // no browser: any 32 bytes
        };
        mc.AddHmacSecretExtension(fido.AuthenticatorInfo);           // docs: must be set at creation
        var made = fido.MakeCredential(mc);
        var credId = made.AuthenticatorData.CredentialId!.Id.ToArray();   // property path unverified
        return (credId, RandomNumberGenerator.GetBytes(32));
    }

    /// One touch: returns (output for currentSalt, output for nextSalt). Docs: two salts -> 64 bytes.
    public static (byte[] current, byte[] next) HmacSecret(IYubiKeyDevice key, string rpId, byte[] credentialId,
        byte[] currentSalt, byte[] nextSalt, Func<KeyEntryData, bool> keyCollector)
    {
        using var fido = new Fido2Session(key) { KeyCollector = keyCollector };
        var ga = new GetAssertionParameters(new RelyingParty(rpId), SHA256.HashData(RandomNumberGenerator.GetBytes(32)));
        ga.AllowCredential(new CredentialId { Id = credentialId });  // API shape unverified
        ga.RequestHmacSecretExtension(currentSalt, nextSalt);
        var assertions = fido.GetAssertions(ga);
        var both = assertions[0].AuthenticatorData.GetHmacSecretExtension(fido.AuthProtocol);
        return (both[..32].ToArray(), both[32..64].ToArray());
    }

    // ---------- KEK combination (all types) ----------

    public static void DeriveKek(ReadOnlySpan<byte> argon2OrEmpty, ReadOnlySpan<byte> hardwareOutput,
        ReadOnlySpan<byte> vaultId, byte slotType, byte slotId, Span<byte> kek32)
    {
        var ikm = GC.AllocateArray<byte>(argon2OrEmpty.Length + hardwareOutput.Length, pinned: true);
        try
        {
            argon2OrEmpty.CopyTo(ikm);
            hardwareOutput.CopyTo(ikm.AsSpan(argon2OrEmpty.Length));
            Span<byte> info = stackalloc byte[13];                    // "pmv1.1-slot" + '4'/'5'/'6' + slot_id
            "pmv1.1-slot"u8.CopyTo(info);                             // 11 bytes
            info[11] = (byte)('0' + slotType); info[12] = slotId;
            HKDF.DeriveKey(HashAlgorithmName.SHA256, ikm, kek32, vaultId, info);
        }
        finally { CryptographicOperations.ZeroMemory(ikm); }
    }
}
```

Unlock for a type 6 slot, in order:
1. Parse header (bounds include `ext_len ≤ 2,048`, credential id ≤ 1,023, salt exactly 32).
2. Run Argon2id with the typed password (background thread).
3. Ask for the key: "Insert and touch your security key (Blue YubiKey)". Call `HmacSecret` with `currentSalt` and a fresh `nextSalt`.
4. `DeriveKek(argon2, current, ...)` → AEAD-unwrap. On failure: one message, "Wrong password or wrong security key" (don't say which).
5. On success: `DeriveKek(argon2, next, ...)`, rewrap the slot with `nextSalt`, save. Wipe both outputs and the Argon2id result.

### Windows without admin: webauthn.dll

For a non-elevated WPF/WinUI app, FIDO2 goes through the Windows WebAuthn API (`webauthn.dll`, `WebAuthNAuthenticatorMakeCredential` / `WebAuthNAuthenticatorGetAssertion`). Newer API versions accept hmac-secret salts in the get-assertion options; the struct versions and minimum Windows build are **unverified** — check `webauthn.h` in the current Windows SDK. A managed wrapper exists (`DSInternals.Win32.WebAuthn` on NuGet); its hmac-secret/PRF support is **unverified**. Benefits: Windows shows its own PIN/touch UI and also offers Windows Hello as a platform authenticator, which gained hmac-secret/PRF support in a February 2026 cumulative update for Windows 11 24H2/25H2 according to third-party reports (**unverified**).

### Browser extension or web app: WebAuthn PRF

Not run — check before use.
```js
// Enrol: ask for PRF support at creation.
const cred = await navigator.credentials.create({ publicKey: {
  rp: { id: "example.com", name: "Example Vault" },
  user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "vault", displayName: "Example Vault" },
  challenge: crypto.getRandomValues(new Uint8Array(32)),
  pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -8 }],
  authenticatorSelection: { userVerification: "required", residentKey: "discouraged" },
  extensions: { prf: {} }
}});
if (!cred.getClientExtensionResults().prf?.enabled) throw new Error("No PRF on this authenticator");

// Unlock: evaluate with the stored input (salt_mode = 2) and the next one for rotation.
const a = await navigator.credentials.get({ publicKey: {
  rpId: "example.com", challenge: crypto.getRandomValues(new Uint8Array(32)),
  allowCredentials: [{ type: "public-key", id: storedCredentialId }],
  userVerification: "required",
  extensions: { prf: { eval: { first: currentInput, second: nextInput } } }
}});
const { first, second } = a.getClientExtensionResults().prf.results;   // ArrayBuffers, 32 bytes each
```

Interop: a desktop app talking CTAP directly gets the **same** output for the same credential if it sends `salt = SHA-256("WebAuthn PRF" ‖ 0x00 ‖ input)` and the same UV mode. The browser enforces that `rpId` matches the page origin; a desktop CTAP client is not bound by that rule (webauthn.dll rules for desktop apps **unverified**).

## 5. Recovery and lifecycle

| Event | What to do |
|---|---|
| Enrolment | Requires an unlocked vault (you need the vault key). Strongly suggest a second key; show "1 of 2 keys enrolled" until done |
| Lost key | Unlock with the backup key or recovery key, delete the lost key's slot, and if the key may be in hostile hands with the password known, **rotate the vault key** |
| Stolen key + password suspected | Rotate the vault key; old file copies still open with old slots — say so |
| PIN locked (FIDO2) | Key must be reset, which destroys its credentials; recover via backup key or recovery key |
| New PC | Hardware factors travel with the user; nothing device-bound, unlike Windows Hello blobs |
| Max slots | v1 allows 8: password-type slot(s), recovery, up to ~5 keys |

Cloud-synced vault: every device that unlocks needs the key plugged in (USB-A/C or NFC on phones). iOS supports NFC and Lightning/USB-C keys for FIDO2 through the system (raw HMAC-SHA1 OTP over NFC needs the Yubico iOS SDK, **unverified** current support).

## Decision guide

| If… | Then… |
|---|---|
| You want the simplest Windows feature | Type 4 (password + HMAC-SHA1) via `OtpSession` — no admin, KeePassXC users already own configured keys |
| You want modern keys from any vendor | Type 6 via webauthn.dll (or Yubico `Fido2Session` if elevation is acceptable) |
| You want "tap instead of typing" | Type 5 with UV required; keep it optional |
| Your vault opens in a browser extension or web vault | WebAuthn PRF with `salt_mode = 2` |
| Users fear lock-out | Require two keys or a confirmed recovery key before enabling AND-slots |
| You need FIPS-only crypto | HKDF-SHA256 + the key's HMAC are fine; check the key's own certification |

## Checklist

- [ ] Parser update that tolerates unknown slot types shipped first.
- [ ] Ext fields bounded (`ext_len ≤ 2,048`, credential id ≤ 1,023, salt = 32, challenge = 64).
- [ ] Slot AD covers the whole extension.
- [ ] UV mode stored and always requested the same way.
- [ ] Generic failure message for password-or-key errors.
- [ ] Two-salt rotation (FIDO2) or rotation-on-unlock (HMAC) implemented; outputs wiped.
- [ ] No password-only slot left beside an AND-slot (unless the user explicitly chooses).
- [ ] Recovery key confirmed before enabling hardware-only unlock.
- [ ] Lost-key flow removes the slot and offers vault-key rotation.
- [ ] Tested with: YubiKey 5 (OTP + FIDO2), one non-Yubico FIDO2 key, Windows Hello (if using webauthn.dll), and a PIN-locked key.

## Worked example

Goal: add a **type 4 slot (password + YubiKey HMAC-SHA1)** to an existing, unlocked PMV vault, replace the password-only slot with it, unlock with it, and rotate the challenge on each unlock. All of it is testable without hardware by putting the YubiKey behind an interface.

**Step 1 - an interface so tests don't need a YubiKey.** The fake computes exactly what a programmed YubiKey slot computes: HMAC-SHA1(20-byte slot key, challenge).

Not run — check before use.
```csharp
using System.Security.Cryptography;

public interface IHmacChallenge { byte[] Respond(ReadOnlySpan<byte> challenge64); }

public sealed class YubiKeyHmac(IYubiKeyDevice key, Yubico.YubiKey.Otp.Slot slot, Action onTouch) : IHmacChallenge
{
    public byte[] Respond(ReadOnlySpan<byte> c) => HardwareFactor.ChallengeResponse(key, slot, c, onTouch);
}

#if TESTS
public sealed class FakeYubiKey(byte[] slotKey20) : IHmacChallenge
{
    public byte[] Respond(ReadOnlySpan<byte> c) => HMACSHA1.HashData(slotKey20, c);   // 20 bytes
}
#endif
```

Sanity vector for the fake (RFC 2202 test case 1): key = 20 × `0x0b`, data = ASCII `Hi There` → `b617318655057264e28bc0b6fb378c8ef146be00`. Note a real YubiKey slot pads/handles challenges shorter than 64 bytes according to its LT64 setting, so always send exactly 64 bytes.

**Step 2 - the extended slot (102-byte base + ext).** Only the fields type 4 needs: `0x01` challenge (64 bytes), `0x02` otp_slot (1 byte), `0x08` label (optional).

Not run — check before use.
```csharp
using System.Buffers.Binary;

public sealed class HwSlotExt
{
    public byte[] Challenge = new byte[64];
    public byte OtpSlot = 2;                     // long press
    public string? Label;

    public byte[] Serialize()
    {
        var ms = new MemoryStream();
        void Tlv(byte t, ReadOnlySpan<byte> v) { ms.WriteByte(t); Span<byte> l = stackalloc byte[2];
            BinaryPrimitives.WriteUInt16LittleEndian(l, checked((ushort)v.Length)); ms.Write(l); ms.Write(v); }
        Tlv(0x01, Challenge);
        Tlv(0x02, [OtpSlot]);
        if (Label is not null) Tlv(0x08, System.Text.Encoding.UTF8.GetBytes(Label));
        var ext = ms.ToArray();
        if (ext.Length > 2048) throw new InvalidOperationException("ext too long");
        return ext;
    }

    public static HwSlotExt Parse(ReadOnlySpan<byte> ext)
    {
        if (ext.Length > 2048) throw new InvalidDataException("ext too long");
        var r = new HwSlotExt(); bool haveChallenge = false; var seen = new HashSet<byte>();
        for (int p = 0; p < ext.Length;)
        {
            if (ext.Length - p < 3) throw new InvalidDataException("Truncated ext TLV");
            byte t = ext[p]; int len = BinaryPrimitives.ReadUInt16LittleEndian(ext[(p + 1)..]); p += 3;
            if (ext.Length - p < len) throw new InvalidDataException("Ext TLV overrun");
            if (!seen.Add(t)) throw new InvalidDataException("Duplicate ext TLV");
            var v = ext.Slice(p, len); p += len;
            switch (t)
            {
                case 0x01: if (len != 64) throw new InvalidDataException("challenge != 64"); v.CopyTo(r.Challenge); haveChallenge = true; break;
                case 0x02: if (len != 1 || v[0] is not (1 or 2)) throw new InvalidDataException("bad otp slot"); r.OtpSlot = v[0]; break;
                case 0x08: if (len > 64) throw new InvalidDataException("label too long"); r.Label = System.Text.Encoding.UTF8.GetString(v); break;
                default: break;                  // other ext types belong to slot types 5/6 or later versions
            }
        }
        if (!haveChallenge) throw new InvalidDataException("type 4 needs a challenge");
        return r;
    }

    /// Slot AD for hardware slots: v1 slot AD (55 bytes) || ext_len (u16 LE) || ext.
    public static byte[] Ad(KeySlot s, ReadOnlySpan<byte> vaultId, ReadOnlySpan<byte> ext)
    {
        Span<byte> l = stackalloc byte[2]; BinaryPrimitives.WriteUInt16LittleEndian(l, (ushort)ext.Length);
        return [.. s.WrapAd(vaultId), .. l, .. ext];
    }
}
```

**Step 3 - enrol: replace the password slot with a password AND YubiKey slot.** Do it inside `PmvVault` (it needs the vault key) while the user is unlocked and has just re-typed the password.

Not run — check before use.
```csharp
// Inside PmvVault. Requires the tolerant parser (section 2, "Parser compatibility") to be shipped first.
public (KeySlot slot, byte[] ext) MakeYubiKeySlot(byte id, string password, IHmacChallenge yk, string label)
{
    var s = new KeySlot { Id = id, Type = (SlotType)4, MKiB = DefaultMKiB, T = DefaultT, P = 1 };
    RandomNumberGenerator.Fill(s.Salt);
    var ext = new HwSlotExt { Label = label }; RandomNumberGenerator.Fill(ext.Challenge);
    var extBytes = ext.Serialize();

    var pw = PmvCrypto.PasswordBytes(password);
    var a2 = PmvCrypto.SecretBuffer(32); var kek = PmvCrypto.SecretBuffer(32); byte[]? hw = null;
    try
    {
        PmvCrypto.DeriveArgon2id(pw, s.Salt, s.MKiB, s.T, a2);
        hw = yk.Respond(ext.Challenge);                                  // user touches the key
        HardwareFactor.DeriveKek(a2, hw, Header.VaultId, 4, id, kek);
        RandomNumberGenerator.Fill(s.WrapNonce);
        s.Wrapped = PmvCrypto.Seal(kek, s.WrapNonce, HwSlotExt.Ad(s, Header.VaultId, extBytes), _vaultKey!);
        return (s, extBytes);
    }
    finally { PmvCrypto.Wipe(pw); PmvCrypto.Wipe(a2); PmvCrypto.Wipe(kek); if (hw is not null) PmvCrypto.Wipe(hw); }
}
```

Then: enrol the **backup** key the same way into another slot id (two type-4 slots, same password, different keys or the same HMAC secret programmed into both), confirm the recovery key exists, and only then **remove the type-1 password-only slot**. Save with `PmvFile.SaveAtomic`. The header serializer must write a type-4 slot value as `102 base bytes ‖ ext_len ‖ ext`.

**Step 4 - unlock and rotate the challenge in the same session.**

Not run — check before use.
```csharp
public bool UnlockWithYubiKey(string password, IHmacChallenge yk, Func<KeySlot, byte[]> extOf, Action<KeySlot, byte[]> setExt)
{
    var pw = PmvCrypto.PasswordBytes(password);
    var a2 = PmvCrypto.SecretBuffer(32); var kek = PmvCrypto.SecretBuffer(32); var vk = PmvCrypto.SecretBuffer(32);
    try
    {
        foreach (var s in Header.Slots.Where(s => (byte)s.Type == 4))
        {
            var extBytes = extOf(s); var ext = HwSlotExt.Parse(extBytes);
            PmvCrypto.DeriveArgon2id(pw, s.Salt, s.MKiB, s.T, a2);
            byte[] hw;
            try { hw = yk.Respond(ext.Challenge); } catch (Exception) { continue; }   // wrong/no key: try next slot
            HardwareFactor.DeriveKek(a2, hw, Header.VaultId, 4, s.Id, kek); PmvCrypto.Wipe(hw);
            if (!PmvCrypto.Open(kek, s.WrapNonce, HwSlotExt.Ad(s, Header.VaultId, extBytes), s.Wrapped, vk)) continue;

            _vaultKey = vk; vk = PmvCrypto.SecretBuffer(32);              // keep the key; fresh scratch buffer

            // Rotate: new challenge -> second response -> rewrap. Skip if the slot needs touch and the user declined.
            var next = new HwSlotExt { Label = ext.Label, OtpSlot = ext.OtpSlot }; RandomNumberGenerator.Fill(next.Challenge);
            var nextBytes = next.Serialize();
            var hw2 = yk.Respond(next.Challenge);
            HardwareFactor.DeriveKek(a2, hw2, Header.VaultId, 4, s.Id, kek); PmvCrypto.Wipe(hw2);
            RandomNumberGenerator.Fill(s.WrapNonce);
            s.Wrapped = PmvCrypto.Seal(kek, s.WrapNonce, HwSlotExt.Ad(s, Header.VaultId, nextBytes), _vaultKey);
            setExt(s, nextBytes);                                         // caller saves the file afterwards
            return true;
        }
        return false;                                                     // "Wrong password or wrong security key"
    }
    finally { PmvCrypto.Wipe(pw); PmvCrypto.Wipe(a2); PmvCrypto.Wipe(kek); PmvCrypto.Wipe(vk); }
}
```

The rotated slot keeps its Argon2id salt (you reuse the same Argon2id output `a2`), so rotation costs one extra touch, not another KDF run.

**Step 5 - tests with the fake key.**
- Enrol with `FakeYubiKey(k1)`; unlock with `k1` succeeds, with `k2` fails, with the right key but wrong password fails; both failures give the same error.
- After a successful unlock the stored challenge differs from before, and an old copy of the file still opens with `k1` (rotation protects future saves only).
- Flip one byte of the ext challenge in the file: the slot fails to unwrap (the ext is in the AD).
- A v1.0.x tolerant build opening the file reports "needs a newer version" rather than "damaged".

## 6. Hardware keys beyond vault unlock

The same devices protect accounts and infrastructure, which is where most real breaches start (stolen developer credentials, MFA fatigue, phished admin sessions).

| Use | Mechanism | Setup sketch |
|---|---|---|
| Phishing-resistant sign-in for a web app's admins | WebAuthn with security keys or device-bound passkeys | Worked example 2 |
| Developer accounts (GitHub, npm, cloud consoles, domain registrar, Discord developer account, app-store accounts) | FIDO2 security keys as 2FA, two keys per person | Register a backup key; remove SMS/TOTP fallback where the service allows |
| SSH to servers (bot hosts, game backends) | OpenSSH FIDO keys: `ed25519-sk` / `ecdsa-sk` (OpenSSH 8.2+) | Worked example 3 |
| Git commit and tag signing | SSH signing with an `-sk` key, or OpenPGP on the key's OpenPGP applet | `git config gpg.format ssh` |
| File encryption to a hardware key | `age-plugin-yubikey` (PIV slot), `age-plugin-fido2-hmac` | Recipients are hardware-bound; keep a second recipient for recovery |
| Release signing | PIV/HSM-held keys or cloud HSM (Azure Artifact Signing) | [[Secure Auto-Update and Supply-Chain Safety]] |

## 7. Worked example 2: require security keys for admin step-up in a web app (TypeScript)

A different project type: a SaaS (or a Discord bot's web dashboard) where ordinary users may sign in with any passkey, but **admin actions** (changing billing, exporting all data, rotating API keys) require a fresh assertion from a **device-bound** credential, ideally a hardware security key. Uses SimpleWebAuthn; field names (`credentialDeviceType`, `credentialBackedUp`) are from its v9-v13 docs (**unverified** for the current version).

Not run — check before use.
```ts
import { generateAuthenticationOptions, verifyAuthenticationResponse } from "@simplewebauthn/server";

const rpID = "app.example.com", origin = "https://app.example.com";

// At registration time, store the device type the library reports:
//   credentialDeviceType: "singleDevice" (device-bound, e.g. a security key) | "multiDevice" (synced passkey)
//   credentialBackedUp: boolean (BS flag)
type AdminCredential = { id: string; publicKey: Uint8Array; counter: number; deviceType: "singleDevice" | "multiDevice" };

export async function startAdminStepUp(adminId: string, creds: AdminCredential[]) {
  const allowed = creds.filter(c => c.deviceType === "singleDevice");          // policy: device-bound only
  if (allowed.length === 0) throw new Error("Register a security key before using admin actions");
  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials: allowed.map(c => ({ id: c.id })),
    userVerification: "required",                                            // PIN or biometric on the key
  });
  await saveChallenge(`stepup:${adminId}`, options.challenge, 120);         // 2-minute, single use
  return { ...options, hints: ["security-key"] };                            // WebAuthn L3 hint (browser support varies)
}

export async function finishAdminStepUp(adminId: string, response: { id: string }, creds: AdminCredential[]) {
  const cred = creds.find(c => c.id === response.id && c.deviceType === "singleDevice");
  if (!cred) throw new Error("Not an allowed admin credential");
  const v = await verifyAuthenticationResponse({
    response: response as any,
    expectedChallenge: await takeChallenge(`stepup:${adminId}`),
    expectedOrigin: origin, expectedRPID: rpID,
    credential: { id: cred.id, publicKey: cred.publicKey, counter: cred.counter },
    requireUserVerification: true,
  });
  if (!v.verified) throw new Error("Step-up failed");
  await markSessionElevated(adminId, 10 * 60);                               // 10 minutes of admin rights
}

declare function saveChallenge(k: string, c: string, ttl: number): Promise<void>;
declare function takeChallenge(k: string): Promise<string>;
declare function markSessionElevated(id: string, seconds: number): Promise<void>;
```

Policy notes:
- Require **two** registered keys per admin before removing other factors.
- If you need to restrict to specific hardware models (regulated environments), request attestation at registration and check the AAGUID against the FIDO Metadata Service; most products do not need this and should use `attestation: "none"`.
- Log every elevation (who, when, which credential id), and show admins their own recent elevations.
- Elevation expires quickly and is bound to the session; never store "is admin elevated" in a client-side cookie value the client can edit.

## 8. Worked example 3 (short): FIDO-backed SSH for a bot or game-server host

Not run — check before use (OpenSSH 8.2+ on client and server; Windows 10/11 ships OpenSSH, version **unverified** for `-sk` support on your build).
```bash
# On the developer's machine, with the security key plugged in:
ssh-keygen -t ed25519-sk -O resident -O verify-required -C "deploy@bot-host" -f ~/.ssh/id_ed25519_sk_deploy
# Add the .pub line to ~/.ssh/authorized_keys on the server. Then on the server (sshd_config):
#   PubkeyAuthentication yes
#   PasswordAuthentication no
#   PubkeyAcceptedAlgorithms sk-ssh-ed25519@openssh.com,ssh-ed25519
```

The private key file on disk is only a handle; signing needs the physical key (and its PIN with `verify-required`). Register a second key for the same account before you rely on it. CI deploy jobs should use short-lived, separately scoped credentials (OIDC to the cloud, or a deploy key restricted with `command=` and `from=` options), not a developer's security key.

## What great looks like (hardware keys)

- [ ] Every hardware-protected slot or account has a second key or a confirmed recovery path before weaker factors are removed.
- [ ] Hardware output never becomes a key directly; it is mixed through HKDF with context (vault id, slot id).
- [ ] UV mode, salts and challenges are stored and rotated as designed; outputs are wiped after use.
- [ ] Windows apps use the OTP interface or webauthn.dll without requiring elevation.
- [ ] Admin and developer accounts for the product (repo, package registry, cloud, store, Discord developer portal) use security keys.
- [ ] Lost-key and stolen-key flows are written and tested.

## Common AI mistakes with hardware keys

| Mistake | Fix |
|---|---|
| "Add YubiKey" by storing the key's serial number and comparing it | Serials are not secrets; use challenge-response, hmac-secret/PRF or WebAuthn signatures |
| Using the HMAC/PRF output directly as the encryption key | HKDF with context and combine with the password-derived key for AND-slots |
| Requiring `Fido2Session` (raw CTAP) in an unelevated Windows app | webauthn.dll or the OTP interface |
| Enforcing "security key only" by checking `authenticatorAttachment` from the client | Decide by stored, server-verified credential properties (device type, AAGUID with attestation) |
| One key per user with no backup | Two keys or a recovery path |
| Treating synced passkeys as hardware keys for admin policy | Check the backup-eligible/backed-up flags or the library's device type |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Hardware slot added but the password-only slot kept | Replace the password slot with the AND-slot; otherwise the file is still crackable by password alone |
| Mixing UV and non-UV calls | Different CredRandom → different output; store `uv` and always use it |
| Using the hardware output directly as the KEK | HKDF with vault id and slot id, so outputs can't be replayed across vaults or slots |
| Programming the user's OTP slot without warning | It erases whatever was there (maybe their KeePassXC setup); ask, or use YubiKey Manager |
| One key, no backup | Make backup enrolment part of setup |
| Trusting AAGUID/serial for security | UI hints only |
| Assuming `Fido2Session` works un-elevated on Windows | Use webauthn.dll or OTP challenge-response |
| Forgetting old file copies | Rotation and slot deletion protect future saves only |

## FAQ

**Does a YubiKey make a weak unlock password safe?**
Against a stolen file, yes, as long as no password-only slot remains: the attacker also needs the key's HMAC secret. Against someone holding the key, the password still matters, so keep Argon2id in the KEK.

**HMAC-SHA1 challenge-response or FIDO2 hmac-secret?**
HMAC-SHA1 is the easiest on Windows (no admin, KeePassXC users already have it configured) and can be duplicated onto a backup key. FIDO2 works with more vendors and has PIN protection, but on Windows needs webauthn.dll unless elevated.

**Isn't SHA-1 broken?**
Collision attacks don't affect HMAC-SHA1 as a keyed PRF. The 20-byte output is mixed through HKDF-SHA256 with the Argon2id output anyway.

**What happens if the user loses their only key?**
They open the vault with the recovery key (slot type 2), remove the lost key's slot, and enrol a new one. That is why setup should insist on a backup key or a confirmed recovery key; see [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].

**Can I use Windows Hello instead of a hardware key?**
Hello in PMV is device-bound quick unlock, not a second factor for the file ([[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]). Hello as a WebAuthn PRF authenticator could act as a factor, but support was new in 2026 and is **unverified**.

**Does this work in the browser extension?**
Through WebAuthn PRF, with `salt_mode = 2` so the desktop and browser derive the same output; see [[Browser Extension Autofill and Pitfalls]].

**Will older PMV versions break on a vault with hardware slots?**
Yes unless you first ship the tolerant parser (section 2). Add extended slots to the fuzz corpus too ([[Fuzzing the Vault Parser]]).

**Does a hardware key protect an unlocked vault from malware?**
No. Once unlocked, the vault key is in memory like any other unlock. Hardware keys protect the file at rest and the unlock moment.

**Should a small team buy security keys for itself?**
Yes. Developer and publishing accounts are the usual first step in real incidents (LastPass 2022, the 2026 Bitwarden CLI pipeline compromise). Two keys per person for GitHub, the package registry, the cloud console and app-store accounts is cheap insurance.

**Can I require hardware keys for my app's admins but allow synced passkeys for users?**
Yes: store the device type or backup flags at registration and enforce the policy server-side at step-up (worked example 2).

## Unverified / changes fast

- SimpleWebAuthn `credentialDeviceType` / `requireUserVerification` names and the WebAuthn `hints` member's browser support.
- OpenSSH `-sk` support in the Windows-bundled OpenSSH build; `age-plugin-yubikey` / `age-plugin-fido2-hmac` maintenance.
- Yubico SDK details: `GetDataBytes()` return type, `CredentialId` property paths, `AllowCredential` shape, KeyCollector request names. Checked pages: challenge-response how-to and hmac-secret how-to (2026-11-28).
- Windows non-admin FIDO restriction details and webauthn.dll hmac-secret struct versions; `DSInternals.Win32.WebAuthn` features.
- Windows Hello PRF via the Feb 2026 update (KB5077181), Chrome 147+ / Firefox 148+ support — third-party reports only.
- Per-model FIDO2 PIN retry counts and hmac-secret support on non-Yubico keys.
- Variable-length (LT64) slot behaviour with 64-byte challenges.

## Real-world references

- [[Reference Repos - Security and Password Apps]] - KeePassXC (YubiKey challenge-response in KDBX, `src/keys/drivers` in its source; path from general knowledge), Bitwarden (passkey login with PRF encryption).
- [[Standards, RFCs and Specs Every App Developer Meets]] - WebAuthn Level 3 (a W3C Recommendation as of 2026-11-28) defines the PRF extension; RFC 5869 HKDF for the combiner.
- [[Postmortems - Security Breaches in Password Managers and Auth]] - Dashlane 2026 (brute-forced device registration) and Uber 2022 (MFA fatigue): hardware, phishing-resistant factors are the fix for both.
- WebAuthn Level 3 - https://www.w3.org/TR/webauthn-3/
- CTAP 2.1 (hmac-secret) - https://fidoalliance.org/specs/fido-v2.1-ps-20210615/fido-client-to-authenticator-protocol-v2.1-ps-20210615.html
- Yubico .NET SDK docs - https://docs.yubico.com/yesdk/
- RFC 2202 (HMAC-SHA1 test vectors used by the fake key) - https://www.rfc-editor.org/rfc/rfc2202

## Sources

Checked 2026-11-28.
- https://www.nuget.org/packages/Yubico.YubiKey — 1.17.3 listed, updated 2026-08-24; supported targets
- https://docs.yubico.com/yesdk/users-manual/application-otp/how-to-calculate-a-challenge-response-code.html — `CalculateChallengeResponse`, `UseYubiOtp(false)`, 64-byte challenge rule, touch notifier
- https://docs.yubico.com/yesdk/users-manual/application-otp/how-to-program-a-challenge-response-credential.html — `ConfigureChallengeResponse().UseHmacSha1().UseKey().UseButton()`, 20-byte key
- https://docs.yubico.com/yesdk/users-manual/application-fido2/hmac-secret.html — `AddHmacSecretExtension`, `RequestHmacSecretExtension(salt1, salt2)`, `GetHmacSecretExtension(AuthProtocol)`, 32-byte salts, 64-byte output for two salts, hmac-secret-mc on firmware 5.8+
- https://www.w3.org/TR/webauthn-3/ — PRF extension and salt hashing (from knowledge of the spec text)
- https://fidoalliance.org/specs/fido-v2.1-ps-20210615/fido-client-to-authenticator-protocol-v2.1-ps-20210615.html — hmac-secret, CredRandom with/without UV
- https://www.corbado.com/blog/passkeys-prf-webauthn — PRF support matrix incl. Windows Hello (third-party, 2026)
- https://community.bitwarden.com/t/encryption-prf-via-windows-hello-passkey/94236 — user reports of Windows Hello PRF (forum)
- https://www.openssh.com/txt/release-8.2 — FIDO/U2F `-sk` key types (general knowledge, not re-fetched)
- https://simplewebauthn.dev/docs/packages/server — server verification API (not re-fetched)

## Related

- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — base slot format
- [[Password Manager Architecture]] — why a second factor beats a longer KDF
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — Windows Hello and TPM quick unlock
- [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] — passkey sign-in that the admin step-up builds on
- [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] — relying-party passkey example
- [[Mobile and macOS Client Hardening]] — NFC keys and platform authenticators on phones
- [[Browser Extension Autofill and Pitfalls]] — where WebAuthn PRF would run
- [[Fuzzing the Vault Parser]] — add the extended slot to the corpus
- [[Native Interop - P-Invoke, C++ and Native AOT]] — calling webauthn.dll
- [[Security Apps MOC]]
