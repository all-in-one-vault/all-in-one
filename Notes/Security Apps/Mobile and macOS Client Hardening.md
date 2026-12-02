---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, password-manager, mobile, ios, android, macos]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to harden the iOS, Android and macOS clients of security apps (authenticators, encrypted notes, file vaults, password managers): Keychain + Secure Enclave and Android Keystore/StrongBox key wrapping, biometric unlock that is cryptographic (not a UI gate), the iOS AutoFill Credential Provider and Android Autofill Framework, screenshot and app-switcher blocking, backup exclusion, and the extension memory limits that shape the design."
use-when: ["porting a Windows authenticator, encrypted notes app or password manager vault to iPhone, Android or Mac", "adding Face ID / Touch ID / fingerprint unlock that really protects the vault key", "building an iOS AutoFill extension or Android AutofillService", "stopping screenshots, recents thumbnails and cloud backups from leaking secrets", "choosing between .NET MAUI and native Swift/Kotlin for a security app"]
stack: [swift, kotlin, ios, android, macos, dotnet-maui, keychain, android-keystore]
level: advanced
---

# Mobile and macOS Client Hardening

The Windows notes protect the unlocked vault on a PC. Phones and Macs give you better hardware (Secure Enclave, StrongBox) but stricter rules (sandboxed extensions, memory caps, OS-owned autofill). This note maps the PMV v1 key design onto those platforms. Quick unlock, capture blocking and backup exclusion apply to every secrets app (an authenticator on a phone is the most common case); the AutoFill sections apply to password managers and, for one-time codes, to authenticators.

> [!summary] TL;DR
> - Biometric unlock must **unlock a key**, not just show a prompt. iOS: keychain item with `SecAccessControl` `.biometryCurrentSet`, or a Secure Enclave P-256 key that wraps the vault key. Android: Keystore AES-GCM key with `setUserAuthenticationRequired(true)` used through `BiometricPrompt.CryptoObject`.
> - The vault file stays the same PMV format everywhere. A **device quick-unlock blob** (vault key wrapped by a hardware key) lives outside the vault, exactly like the Windows Hello blob.
> - AutoFill extensions are **memory-capped**, so they must not run Argon2id at 64 MiB+. Share the hardware-wrapped vault key with the extension via an App Group / keychain access group (iOS) or the same app process (Android).
> - Block captures: Android `FLAG_SECURE`; iOS has no official API, so blur on `sceneWillResignActive` and react to `UIScreen.isCaptured`; macOS `NSWindow.sharingType = .none` (weaker than it sounds).
> - Exclude device-bound blobs from backups (`isExcludedFromBackup`, `ThisDeviceOnly` keychain classes, Android `dataExtractionRules`). Hardware keys never move to a new phone, so a restored blob is just dead weight or a confusing failure.
> - Verify autofill targets by **signed identity** (Associated Domains, Digital Asset Links / signing certificate), never by package name or window title alone.

## Use this note when

- You are taking the PMV vault from [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] to iOS, Android or macOS.
- You need biometric unlock, autofill or capture blocking on those platforms.

Read instead:
- Windows equivalents (DPAPI, Windows Hello, TPM, `WDA_EXCLUDEFROMCAPTURE`): [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- Clipboard on every platform: [[Secure Clipboard and Auto-Clear]].
- Passkey storage model: [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].
- General mobile app structure: [[Mobile Companion Apps Build Guide]], [[Mobile Frameworks]].
- Hardware security keys as an unlock factor: [[Hardware Key Unlock]].

## 1. The model: one vault format, one hardware-wrapped blob per device

```mermaid
flowchart TD
    PW[Unlock password] -->|Argon2id, slot 1| VK[Vault key 32B]
    VK -->|XChaCha20-Poly1305| BODY[PMV body]
    VK -->|wrap with hardware key| QB[Quick-unlock blob, per device]
    SE[iOS/macOS: Secure Enclave P-256 or biometric keychain item] --> QB
    KS[Android: Keystore AES-256-GCM, StrongBox if present] --> QB
    QB -->|biometric success releases key| VK
    EXT[AutoFill extension] -->|same access group / process| QB
```

Rules carried over from Windows:
- The blob wraps the **vault key**, never the unlock password.
- Bind the blob to `vault_id` and the slot-set revision; drop it on password change, KDF change or vault-key rotation.
- Require the unlock password after a reboot? Phones reboot rarely, so use a time cap instead: full password every 7-14 days, after 5 failed biometric attempts, and after a biometric enrolment change (the hardware does that last one for you if you ask).

## 2. iOS and iPadOS

### 2.1 Keychain classes that matter

| Attribute | Meaning | Use for |
|---|---|---|
| `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` | Readable only while the device is unlocked; never migrates to another device or backup restore | Quick-unlock blob, device secrets |
| `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly` | Same, and the item is deleted if the user removes the passcode | Strongest; makes "no passcode" devices unable to enrol (good) |
| `kSecAttrAccessibleAfterFirstUnlock` | Readable after the first unlock since boot, even while locked | Background sync tokens only, never vault keys |
| `SecAccessControlCreateWithFlags(... .biometryCurrentSet)` | Requires Face ID / Touch ID; **invalidated if fingerprints/faces change** | Vault-key quick unlock |
| `.userPresence` | Biometry **or** device passcode | Softer option; passcode fallback means anyone who knows the passcode gets in |
| `.privateKeyUsage` | For Secure Enclave keys: allow signing/key agreement | SE key creation |

`LAContext.evaluatePolicy` on its own is a **UI gate**: on a jailbroken device a hook returns "success" and your code continues. Only keychain access control or Secure Enclave key use is enforced by the OS security processor.

### 2.2 Secure Enclave wrap (Swift, CryptoKit)

The Secure Enclave only holds **P-256** keys and never exports them. Wrap the vault key with ECDH to an ephemeral key + HKDF + AES-GCM (an ECIES-style construction). CryptoKit gives you `SecureEnclave.P256.KeyAgreement.PrivateKey` with an access control.

Not run — check before use.
```swift
import CryptoKit
import LocalAuthentication
import Security

enum QuickUnlock {
    static let info = Data("pmv-se-quick-unlock-v1".utf8)

    /// Create the SE key once per vault. dataRepresentation is an opaque handle (not the key) - store it in the keychain.
    static func makeSEKey() throws -> SecureEnclave.P256.KeyAgreement.PrivateKey {
        var err: Unmanaged<CFError>?
        guard let ac = SecAccessControlCreateWithFlags(nil,
                kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly,
                [.privateKeyUsage, .biometryCurrentSet], &err) else { throw err!.takeRetainedValue() as Error }
        return try SecureEnclave.P256.KeyAgreement.PrivateKey(accessControl: ac)
    }

    /// Wrap: ephemeral P-256 -> ECDH with SE public key -> HKDF -> AES-GCM(vaultKey, AD = vaultId).
    static func wrap(vaultKey: Data, vaultId: Data, sePublic: P256.KeyAgreement.PublicKey) throws -> Data {
        let eph = P256.KeyAgreement.PrivateKey()
        let shared = try eph.sharedSecretFromKeyAgreement(with: sePublic)
        let k = shared.hkdfDerivedSymmetricKey(using: SHA256.self, salt: vaultId, sharedInfo: info, outputByteCount: 32)
        let box = try AES.GCM.seal(vaultKey, using: k, authenticating: vaultId)
        return eph.publicKey.x963Representation + box.combined!     // 65 + 12 + 32 + 16 bytes
    }

    /// Unwrap: the SE prompts for Face ID / Touch ID because of the access control.
    static func unwrap(blob: Data, vaultId: Data, seHandle: Data, reason: String) throws -> Data {
        let ctx = LAContext(); ctx.localizedReason = reason
        let se = try SecureEnclave.P256.KeyAgreement.PrivateKey(dataRepresentation: seHandle, authenticationContext: ctx)
        let ephPub = try P256.KeyAgreement.PublicKey(x963Representation: blob.prefix(65))
        let shared = try se.sharedSecretFromKeyAgreement(with: ephPub)      // biometric prompt happens here
        let k = shared.hkdfDerivedSymmetricKey(using: SHA256.self, salt: vaultId, sharedInfo: info, outputByteCount: 32)
        return try AES.GCM.open(try AES.GCM.SealedBox(combined: blob.dropFirst(65)), using: k, authenticating: vaultId)
    }
}
```

Store `seHandle` and the blob as keychain items with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` and a shared `kSecAttrAccessGroup` so the AutoFill extension can read them. A simpler alternative: store the vault key itself as a generic-password keychain item with `.biometryCurrentSet` access control. Both are hardware-enforced; the SE version keeps the vault key out of the keychain database entirely.

### 2.3 AutoFill Credential Provider extension

- Framework: AuthenticationServices. Subclass `ASCredentialProviderViewController`; the user enables your app in Settings → Passwords → Password Options (path changes between iOS versions; **unverified** for iOS 26).
- Register identities ahead of time with `ASCredentialIdentityStore.shared.replaceCredentialIdentities(...)` so QuickType suggestions appear without unlocking. Identities contain **service identifier + username + record id**, so they are stored by the OS in plaintext. Let users turn this off ("show suggestions on lock screen keyboard" is a privacy choice).
- Passkeys: iOS 17 added `ASPasskeyCredentialIdentity` and passkey assertion requests to credential providers; iOS 18 added one-time-code identities (`ASOneTimeCodeCredentialIdentity`) per Apple's WWDC24 material (**unverified** exact names).
- **Memory limit.** App extensions get a much smaller memory budget than apps; Bitwarden documents that Argon2id above 64 MiB can break its iOS autofill. Design for it:
  1. The extension unlocks with the Secure Enclave blob (cheap) — no Argon2id.
  2. If the blob is missing or invalidated, either run Argon2id only if the slot's `m_kib ≤ 65,536`, or tell the user "Open the app once to unlock autofill".
  3. Parse the body lazily; do not decode thousands of items into Swift objects.
- Share the vault file between app and extension via an **App Group** container; use `NSFileCoordinator` so both don't write at once.

### 2.4 Screenshots, recording and the app switcher

| Leak | Mitigation | Strength |
|---|---|---|
| App-switcher snapshot | Cover the window with a blur/placeholder in `sceneWillResignActive`, remove in `sceneDidBecomeActive` | Reliable |
| Screen recording / AirPlay mirroring | Observe `UIScreen.capturedDidChangeNotification`, hide secrets while `isCaptured` | Reliable detection |
| Screenshots | No official prevention. `userDidTakeScreenshotNotification` fires **after** the fact. The "secure text field layer" trick is undocumented and can break on any iOS update | Weak |
| Revealed passwords | Reveal on press-and-hold only, auto-hide after 10-30 s | Good habit |

### 2.5 Files, backups and data protection

- Vault file: write with `.completeFileProtection` (`NSFileProtectionComplete`): unreadable while the device is locked. Use `.completeUnlessOpen` only if a background sync must write while locked.
- The PMV file itself is encrypted, so iCloud/iTunes backup of it is acceptable (and is a feature: restoring a phone restores the vault). The **quick-unlock blob and SE handle** must not be restored elsewhere: `ThisDeviceOnly` keychain classes already prevent that; for files set `URLResourceValues.isExcludedFromBackup = true`.
- Keychain items survive app deletion on iOS. On first launch after reinstall, delete stale quick-unlock items (track a "first run" flag in `UserDefaults`, which *is* deleted with the app).

## 3. Android

### 3.1 Keystore key for quick unlock (Kotlin)

Not run — check before use.
```kotlin
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.security.keystore.StrongBoxUnavailableException
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

object QuickUnlockKey {
    private const val ALIAS = "pmv-quick-unlock-v1"

    fun create(strongBox: Boolean = true): SecretKey {
        val builder = KeyGenParameterSpec.Builder(ALIAS,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setKeySize(256)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setUserAuthenticationRequired(true)
            .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG) // API 30+: 0 = every use
            .setInvalidatedByBiometricEnrollment(true)
            .setUnlockedDeviceRequired(true)                                          // API 28+
        if (strongBox) builder.setIsStrongBoxBacked(true)                             // API 28+
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        return try { gen.init(builder.build()); gen.generateKey() }
        catch (e: StrongBoxUnavailableException) { if (strongBox) create(false) else throw e }
    }

    fun key(): SecretKey? = (KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        .getKey(ALIAS, null) as? SecretKey)

    /** Encrypt: Keystore picks the 12-byte IV itself (randomised encryption is enforced). */
    fun encryptCipher(): Cipher = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, key()) }
    fun decryptCipher(iv: ByteArray): Cipher = Cipher.getInstance("AES/GCM/NoPadding")
        .apply { init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, iv)) }
}
```

Use it through `BiometricPrompt` with a `CryptoObject`, so the cipher only works after a strong biometric:

Not run — check before use.
```kotlin
// androidx.biometric. Throws KeyPermanentlyInvalidatedException at init() after a new fingerprint is enrolled:
// catch it, delete the blob, and ask for the unlock password.
fun unlock(activity: androidx.fragment.app.FragmentActivity, blob: ByteArray, vaultId: ByteArray, onKey: (ByteArray) -> Unit) {
    val iv = blob.copyOfRange(0, 12); val ct = blob.copyOfRange(12, blob.size)
    val cipher = QuickUnlockKey.decryptCipher(iv)
    val prompt = androidx.biometric.BiometricPrompt(activity, activity.mainExecutor,
        object : androidx.biometric.BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(r: androidx.biometric.BiometricPrompt.AuthenticationResult) {
                val c = r.cryptoObject!!.cipher!!
                c.updateAAD(vaultId)
                onKey(c.doFinal(ct))                       // vault key; wipe after use
            }
        })
    val info = androidx.biometric.BiometricPrompt.PromptInfo.Builder()
        .setTitle("Unlock Example Notes")
        .setNegativeButtonText("Use password")
        .setAllowedAuthenticators(androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG)
        .build()
    prompt.authenticate(info, androidx.biometric.BiometricPrompt.CryptoObject(cipher))
}
```

Notes:
- Without `CryptoObject` the prompt is a UI gate only.
- `BIOMETRIC_STRONG` (Class 3) only; Class 2 ("weak") face unlock cannot release Keystore keys.
- StrongBox is a separate secure chip (Pixel Titan M, some Samsung). It is slower; fine for a 32-byte wrap. Not every phone has it, hence the fallback to the TEE.
- Key attestation (`setAttestationChallenge`) lets a *server* check the key is hardware-backed. For an offline vault you rarely need it.

### 3.2 Android Autofill Framework (API 26+)

- Implement `AutofillService`; declare it with `android.permission.BIND_AUTOFILL_SERVICE`. The user picks it in Settings → Passwords & accounts / Autofill service (path varies by OEM).
- `onFillRequest` gives you an `AssistStructure`. Walk the `ViewNode`s, read `autofillHints`, `inputType`, `htmlInfo` and `webDomain` (for browsers that support it).
- Return a `FillResponse` whose datasets need authentication: `setAuthentication(intentSender)` launches your unlock activity, so locked vaults show only "Example Vault — tap to unlock", never usernames.
- **Identify the requesting app by signing certificate**, not package name: look up the package's signing certificate SHA-256 (`PackageManager.getPackageInfo(..., GET_SIGNING_CERTIFICATES)`, API 28+) and match it against the site's **Digital Asset Links** (`/.well-known/assetlinks.json`) or your own stored association. A sideloaded app can reuse any package name.
- For `webDomain`, only trust it from browsers that are known to fill it correctly (a compatibility list, like Bitwarden and others keep); a malicious app can set a fake `webDomain` in its own views.
- Passkeys and modern password sign-in: Android 14+ (API 34) Credential Manager providers implement `CredentialProviderService` (androidx.credentials). Support both: older apps still use the Autofill Framework.
- Avoid the Accessibility-service autofill approach for new apps: Google Play restricts it and it reads every screen.

### 3.3 Screens, backups and storage

| Concern | Code | Notes |
|---|---|---|
| Screenshots, recording, Recents thumbnail | `window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)` in `onCreate` of every secret activity (and dialogs that have their own window) | Strong; also blacks out casting |
| Screenshot detection | `Activity.registerScreenCaptureCallback` (API 34) | Detection only; needs `DETECT_SCREEN_CAPTURE` permission |
| Recents preview | `setRecentsScreenshotEnabled(false)` (API 33) | Extra to `FLAG_SECURE` |
| Backups | `android:allowBackup="false"`, or `android:dataExtractionRules` (API 31+) + `android:fullBackupContent` (API ≤ 30) excluding the blob file | Keystore keys never back up, so a restored blob is useless |
| Vault file location | `context.filesDir` (app-private) | Not external storage |
| Sensitive clipboard | `ClipDescription.EXTRA_IS_SENSITIVE` (API 33) | See [[Secure Clipboard and Auto-Clear]] |
| Tapjacking over your unlock screen | `filterTouchesWhenObscured = true` on sensitive buttons | Overlay attacks |

## 4. macOS

- **Use the data-protection keychain** (`kSecUseDataProtectionKeychain = true`) for iOS-style semantics and `SecAccessControl` flags. It needs a signed app with a `keychain-access-groups` entitlement; the legacy file-based keychain uses ACL prompts ("Example Notes wants to use your confidential information") that users learn to click through.
- **Secure Enclave** exists on Apple Silicon and T2 Macs; the Swift code in 2.2 works unchanged. Intel Macs without T2: fall back to a biometric-protected keychain item or no quick unlock.
- **Touch ID** via the same `LAContext` + access control; Apple Watch unlock counts as biometry only if you allow `.watch` (flag availability **unverified** per OS version).
- **Screen capture:** `NSWindow.sharingType = .none` hides a window from the classic window-capture APIs. Reports in 2024-2025 said ScreenCaptureKit-based tools on macOS 15 still capture such windows (**unverified**). Treat it like Windows `WDA_EXCLUDEFROMCAPTURE`: a courtesy, not a guarantee.
- **Hardened Runtime + notarisation** are required to distribute outside the App Store without Gatekeeper warnings; they also block DYLD injection into your process unless you add exceptions (don't). See [[macOS and Linux Packaging Basics]].
- **App Sandbox** (Mac App Store) limits which vault paths the user can pick; use security-scoped bookmarks to reopen a user-chosen vault file.
- Browser integration on macOS uses native messaging like Windows; Safari needs a Safari Web Extension inside your app bundle ([[Browser Extension Autofill and Pitfalls]]).

## 5. .NET MAUI or native?

| Option | Pros | Cons |
|---|---|---|
| **.NET MAUI** (C# shared core, reuse `PmvVault`) | One crypto core with your Windows app; NSec works on iOS/Android if libsodium native assets ship for those RIDs (**check** NSec's supported platforms) | AutoFill/Credential Provider extensions are harder (extension memory limits vs .NET runtime size); `SecureStorage` is **not** biometric-bound (it uses Keychain / Keystore-encrypted prefs without user-auth flags) so you still write platform code |
| **Native Swift + Kotlin**, shared format | Best extension support, smallest memory, first-class platform APIs | Two more implementations of the PMV parser: use the fixture vault and the fuzz corpus to keep them identical ([[Fuzzing the Vault Parser]]) |
| **Rust core + Swift/Kotlin UI** (UniFFI) | One audited crypto core for all mobile platforms; RustCrypto code from the walkthrough reused | Build tooling; still native UI work |

Bitwarden moved its mobile apps from Xamarin to native Swift/Kotlin around 2024-2025 with a shared Rust SDK (general knowledge, **unverified** dates). For a small team: MAUI is fine for a companion app that only views and copies; go native (or Rust core) once you build autofill.

## 6. Platform keystores side by side (any app that stores a secret)

Every app that keeps a token, API key or vault key on a device should use the platform store. What each actually protects against:

| Platform | Store | Hardware-bound? | Biometric-bound? | Protects against | Does not protect against |
|---|---|---|---|---|---|
| Windows | **DPAPI** (`ProtectedData`, CurrentUser scope) | No (keyed from the user's logon secret) | No | Other users, offline disk theft when the account password is strong / BitLocker | Any process running as the same user |
| Windows | **CNG + TPM** (Microsoft Platform Crypto Provider), **Windows Hello** (`KeyCredentialManager`) | Yes (TPM) | Hello: yes (gesture per use) | Key export, offline theft | Same-user malware asking Hello to sign while the user approves |
| Windows | Credential Manager (`CredWrite`) | No (DPAPI underneath) | No | Casual browsing of files | Same-user processes |
| macOS / iOS | **Keychain** (data-protection keychain) + **Secure Enclave** | SE keys: yes | With `SecAccessControl` flags | Other apps (access groups), offline theft, backup restore to another device (`ThisDeviceOnly`) | Code running inside your own app; jailbroken devices for non-SE items |
| Android | **Keystore** (TEE), **StrongBox** (secure element) | Yes | With `setUserAuthenticationRequired` + `CryptoObject` | Key extraction, other apps | A rooted device calling your key while the user authenticates |
| Linux desktop | Secret Service API (GNOME Keyring, KWallet) via `libsecret` | Usually no | No | Other users | Any process in the same session (D-Bus) |
| Browser / web | No keystore. WebCrypto **non-extractable** `CryptoKey` stored in IndexedDB | No | No (WebAuthn is the hardware-backed option) | Script reading raw key bytes | XSS can still *use* the key; users clearing site data |
| Server / cloud | KMS / HSM (AWS KMS, Azure Key Vault, Google Cloud KMS), or a secret manager | Yes (HSM-backed tiers) | n/a | Key export; gives audit logs | Code with IAM permission to call decrypt |

Rules that follow from the table:
- **Wrap, don't store**: put a random data key in your file or database, and store only the wrapped form under the platform key.
- **A biometric prompt without a key operation is a UI gate**, on every platform.
- **Desktop keystores do not stop same-user malware.** Say so in the threat model and keep secret lifetimes short.
- **Cross-platform wrappers may silently weaken guarantees** (next section).

## 7. Cross-platform frameworks: what their secure-storage plugins really do

| Framework | Plugin | Default behaviour | To make biometric unlock real |
|---|---|---|---|
| .NET MAUI | `SecureStorage` | Keychain / Keystore-encrypted prefs, no user-auth flag | Platform code (section 5 worked example) |
| React Native / Expo | `expo-secure-store` | Keychain / Keystore-backed; options include `requireAuthentication` (**unverified** exact semantics per platform) | Set `requireAuthentication: true` and test that a new fingerprint invalidates it |
| React Native (bare) | `react-native-keychain` | Supports `accessControl` (`BIOMETRY_CURRENT_SET`) and `accessible` options | Use those options; don't pair a plain `getGenericPassword` with a separate prompt |
| Flutter | `flutter_secure_storage` | Keychain / EncryptedSharedPreferences or Keystore; **not** biometric-bound by default | Use platform channels or a plugin that binds keys to `BiometricPrompt.CryptoObject` / `SecAccessControl` |
| Flutter / RN | `local_auth` / `react-native-biometrics` "simple prompt" | **UI gate only** | Use the signature/crypto variant (`createSignature`) or the keystore binding |
| Capacitor / Ionic | Community secure-storage plugins | Varies | Read the plugin's native code before trusting it |

Common failure: `if (await LocalAuthentication.authenticate()) token = await SecureStore.getItemAsync("token")`. The token was readable without the prompt; the prompt is decoration.

## 8. Worked example 2: an Expo (React Native) app storing a refresh token behind biometrics

A different project type: a consumer mobile app (for example the companion app of a SaaS, or a Discord bot's mobile dashboard) that keeps a long-lived refresh token on the phone. Goal: the token can only be read after a strong biometric or the device passcode, never travels in backups, and is cleared on sign-out. See [[Template - Expo Mobile App]].

Not run — check before use (Expo SDK with `expo-secure-store`; option names **unverified** for the current SDK).
```ts
import * as SecureStore from "expo-secure-store";

const KEY = "refresh_token_v1";
const OPTS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,  // iOS: never in backups or on another device
  requireAuthentication: true,                                    // biometric/passcode needed to read
  authenticationPrompt: "Unlock Example",
};

export async function saveRefreshToken(token: string) {
  if (!(await SecureStore.isAvailableAsync())) throw new Error("Secure storage unavailable");
  await SecureStore.setItemAsync(KEY, token, OPTS);
}

export async function readRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY, OPTS);    // the OS prompts; no separate "LocalAuthentication" gate
  } catch {
    // Key invalidated (new biometric enrolled) or user cancelled: force a fresh sign-in, never fall back to plain storage.
    await SecureStore.deleteItemAsync(KEY).catch(() => {});
    return null;
  }
}

export async function signOut() {
  await SecureStore.deleteItemAsync(KEY);
  // also revoke the refresh token server-side so a copied token stops working
}
```

Pair it with server-side controls, because the phone is not the only line of defence:
- **Rotate refresh tokens** on every use and detect reuse (a reused old token revokes the whole family).
- Bind sessions to a device key where possible (iOS App Attest / Android Play Integrity for app integrity signals; DPoP-style proof-of-possession for tokens, **unverified** library support in your stack).
- Short-lived access tokens kept in memory only.
- `FLAG_SECURE` on screens that show account recovery codes; snapshot blur on iOS.

Tests on a real device: read without biometrics enrolled (should require passcode or fail cleanly); enrol a new fingerprint (read should fail and force sign-in); uninstall and reinstall (iOS keychain items can survive reinstall: clear them on first launch, as in section 2.5); restore a backup to another phone (token must not come back).

## 9. App integrity, rooted devices and pinning

| Control | What it gives | Limits |
|---|---|---|
| **Play Integrity API** (Android), **App Attest** / **DeviceCheck** (iOS) | Server-side signal that requests come from your genuine app on a non-tampered device | Signals, not guarantees; must be verified on your server; quotas apply (**unverified**) |
| Root / jailbreak detection in the app | Raises the bar for casual tampering | Always bypassable; never the only control; don't lock out users of custom ROMs without reason |
| **Certificate pinning** | Stops TLS interception with a user-installed CA | Breaks the app on certificate rotation unless you pin the public key (SPKI) with backup pins; Android's Network Security Config supports pins with expiry |
| Android Network Security Config, iOS App Transport Security | Forbid cleartext traffic; restrict user CAs | Defaults are already good on modern OS versions; don't add exceptions |
| Obfuscation (R8, Swift stripping) | Slows reverse engineering | Never hide secrets in the binary; anything shipped can be extracted |

OWASP **MASVS** (Mobile Application Security Verification Standard) and the **MASTG** testing guide are the checklists auditors use for mobile apps; map your design to MASVS-STORAGE, MASVS-CRYPTO, MASVS-AUTH and MASVS-RESILIENCE.

## What great looks like (mobile and macOS clients)

- [ ] Every stored secret is wrapped by a hardware-backed platform key; biometric unlock is a key operation, not a boolean.
- [ ] Biometric enrolment changes invalidate quick unlock, and the app recovers gracefully.
- [ ] Device-bound items use `ThisDeviceOnly` / Keystore and never come back from a backup on another device.
- [ ] Secret screens block or blur captures and app-switcher snapshots.
- [ ] No secrets in the binary, `UserDefaults`, `SharedPreferences`, MAUI `Preferences`, or logs.
- [ ] Autofill and passkey integrations verify the requesting app by signing identity.
- [ ] Extensions and autofill services never run memory-heavy KDFs.
- [ ] The design is mapped to OWASP MASVS, and the gaps are written down.

## Common AI mistakes on mobile

| Mistake | Fix |
|---|---|
| `LocalAuthentication`/`local_auth` prompt followed by reading a token from normal storage | Bind the key to the biometric (sections 2, 3, 7) |
| Storing tokens in `AsyncStorage`, `SharedPreferences` or `UserDefaults` | Keychain / Keystore-backed storage |
| Hard-coding API keys in the app "because it's compiled" | Keys in apps are public; proxy through your server |
| Pinning the leaf certificate with no backup pin | Pin SPKI with a backup; plan rotation |
| `android:allowBackup="true"` with tokens in app files | Disable backup or exclude token files |
| Using `BIOMETRIC_WEAK` for key release | `BIOMETRIC_STRONG` only |
| Treating jailbreak detection as a security boundary | It is a signal; keep server-side checks |

## Decision guide

| If… | Then… |
|---|---|
| You want biometric unlock on iOS/macOS | Secure Enclave key + `.biometryCurrentSet` (2.2); fall back to a biometric keychain item on Macs without SE |
| You want biometric unlock on Android | Keystore AES-GCM + `BiometricPrompt.CryptoObject`, StrongBox if available |
| The user has no device passcode | Refuse quick unlock (use `...WhenPasscodeSetThisDeviceOnly`) and require the unlock password |
| You build autofill | Unlock in the extension from the hardware blob; cap Argon2id at 64 MiB for any slot an extension may need to open |
| You can only afford one mobile platform first | Android: `FLAG_SECURE` and Autofill Framework are easier to make solid; iOS has the larger paying audience (product call) |
| You need capture blocking guarantees | Not available on iOS/macOS; document it honestly in your threat model |

## Checklist

- [ ] Biometric unlock releases a hardware-bound key; no `if (biometricSuccess) loadKeyFromPrefs()` code anywhere.
- [ ] Biometric enrolment change invalidates quick unlock (`.biometryCurrentSet` / `setInvalidatedByBiometricEnrollment(true)`), with a clear "enter your password" message.
- [ ] Quick-unlock blob bound to `vault_id` (AD) and slot revision; deleted on password change or rotation.
- [ ] Extensions never run Argon2id above 64 MiB; tested on the oldest supported phone.
- [ ] Locked-vault autofill shows no usernames (Android dataset authentication; iOS identities opt-in).
- [ ] Autofill targets matched by signing identity / Associated Domains / Digital Asset Links.
- [ ] `FLAG_SECURE` on every secret Android window; blur overlay for iOS app switcher; `isCaptured` handling.
- [ ] Device-bound blobs excluded from backups; stale keychain items cleaned after reinstall.
- [ ] Vault file in app-private storage with complete file protection.
- [ ] Clipboard marked sensitive with expiry ([[Secure Clipboard and Auto-Clear]]).

## Worked example

Goal: ship a **.NET MAUI Android companion** for an encrypted notes app built on PMV that reuses the Windows crypto core unchanged, opens the same `.pmv` file, and offers fingerprint quick unlock that is cryptographically bound (Keystore + `CryptoObject`), with one interface that the Windows app implements with DPAPI.

**Step 1 - split the solution so the core is platform-free.**

| Project | Target | Contains |
|---|---|---|
| `Pmv.Core` | `net9.0` (no `-windows`) | `PmvCrypto`, `PmvHeader`, `KeySlot`, `PmvVault`, `PmvFile`, `VaultMerge` from [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] |
| `Pmv.Windows` | `net9.0-windows10.0.19041.0` | WPF UI, DPAPI/Hello quick unlock, clipboard |
| `Pmv.Mobile` | `net9.0-android` (MAUI) | MAUI UI + `Platforms/Android` quick unlock |

Before writing UI, prove NSec's native libsodium loads on Android: run the committed fixture vault test (`tests/fixtures/v1-sample.pmv`) inside the Android app on a real device. If `DllNotFoundException` appears, the package doesn't carry the RID you need (marked **unverified** above); use the RustCrypto core via UniFFI or a different binding.

**Step 2 - one interface for every platform's quick unlock.**

Not run — check before use.
```csharp
namespace Pmv.Core;

public interface IQuickUnlock
{
    bool IsAvailable { get; }
    /// Wraps the 32-byte vault key; AD/entropy must include vaultId.
    Task<byte[]?> WrapAsync(ReadOnlyMemory<byte> vaultKey, ReadOnlyMemory<byte> vaultId);
    /// Prompts the user (biometric / Hello) and returns the vault key, or null on cancel/invalidation.
    Task<byte[]?> UnwrapAsync(ReadOnlyMemory<byte> blob, ReadOnlyMemory<byte> vaultId);
    void Forget();   // delete platform keys and blob (password change, rotation, enrolment change)
}
```

**Step 3 - the Android implementation (C# bindings of the Kotlin code in 3.1).** Binding names follow the usual .NET for Android pattern (`SetKeySize`, `KeyStorePurpose`); check them in your IDE (**unverified** exact names).

Not run — check before use.
```csharp
#if ANDROID
using Android.Security.Keystore;
using AndroidX.Biometric;
using Java.Security;
using Javax.Crypto;
using Javax.Crypto.Spec;

public sealed class AndroidQuickUnlock(AndroidX.Fragment.App.FragmentActivity activity) : IQuickUnlock
{
    const string Alias = "pmv-quick-unlock-v1";
    public bool IsAvailable =>
        BiometricManager.From(activity).CanAuthenticate(BiometricManager.Authenticators.BiometricStrong)
            == BiometricManager.BiometricSuccess;

    static IKey? GetKey() { var ks = KeyStore.GetInstance("AndroidKeyStore")!; ks.Load(null); return ks.GetKey(Alias, null); }

    static void CreateKey()
    {
        var spec = new KeyGenParameterSpec.Builder(Alias, KeyStorePurpose.Encrypt | KeyStorePurpose.Decrypt)
            .SetKeySize(256).SetBlockModes(KeyProperties.BlockModeGcm)
            .SetEncryptionPaddings(KeyProperties.EncryptionPaddingNone)
            .SetUserAuthenticationRequired(true)
            .SetInvalidatedByBiometricEnrollment(true)
            .SetUnlockedDeviceRequired(true)
            .Build();
        var gen = KeyGenerator.GetInstance(KeyProperties.KeyAlgorithmAes, "AndroidKeyStore")!;
        gen.Init(spec); gen.GenerateKey();
    }

    Task<Cipher?> AuthenticateAsync(Cipher cipher)
    {
        var tcs = new TaskCompletionSource<Cipher?>();
        var prompt = new BiometricPrompt(activity, activity.MainExecutor!, new Callback(tcs));
        var info = new BiometricPrompt.PromptInfo.Builder()
            .SetTitle("Unlock Example Notes").SetNegativeButtonText("Use password")
            .SetAllowedAuthenticators(BiometricManager.Authenticators.BiometricStrong).Build();
        prompt.Authenticate(info, new BiometricPrompt.CryptoObject(cipher));   // key only works inside this
        return tcs.Task;
    }

    public async Task<byte[]?> WrapAsync(ReadOnlyMemory<byte> vaultKey, ReadOnlyMemory<byte> vaultId)
    {
        if (GetKey() is null) CreateKey();
        var c = Cipher.GetInstance("AES/GCM/NoPadding")!;
        c.Init(CipherMode.EncryptMode, GetKey());                       // Keystore picks the IV
        var ok = await AuthenticateAsync(c); if (ok is null) return null;
        ok.UpdateAAD(vaultId.ToArray());
        var ct = ok.DoFinal(vaultKey.ToArray())!;
        return [.. ok.GetIV()!, .. ct];                                  // iv (12) || ct (32) || tag (16)
    }

    public async Task<byte[]?> UnwrapAsync(ReadOnlyMemory<byte> blob, ReadOnlyMemory<byte> vaultId)
    {
        var key = GetKey(); if (key is null || blob.Length != 60) return null;
        var c = Cipher.GetInstance("AES/GCM/NoPadding")!;
        try { c.Init(CipherMode.DecryptMode, key, new GCMParameterSpec(128, blob[..12].ToArray())); }
        catch (KeyPermanentlyInvalidatedException) { Forget(); return null; }   // new fingerprint enrolled
        var ok = await AuthenticateAsync(c); if (ok is null) return null;
        ok.UpdateAAD(vaultId.ToArray());
        try { return ok.DoFinal(blob[12..].ToArray()); }
        catch (AEADBadTagException) { Forget(); return null; }
    }

    public void Forget() { var ks = KeyStore.GetInstance("AndroidKeyStore")!; ks.Load(null); ks.DeleteEntry(Alias); }

    sealed class Callback(TaskCompletionSource<Cipher?> tcs) : BiometricPrompt.AuthenticationCallback
    {
        public override void OnAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) => tcs.TrySetResult(r.CryptoObject?.Cipher);
        public override void OnAuthenticationError(int code, Java.Lang.ICharSequence msg) => tcs.TrySetResult(null);
    }
}
#endif
```

The returned vault key is a managed `byte[]` from Java interop; copy it into `PmvCrypto.SecretBuffer(32)` and wipe the original immediately.

**Step 4 - memory budget guard for any constrained process.** Before running Argon2id on a phone (or later in an autofill service), check the slot cost and the device's memory class:

Not run — check before use.
```csharp
static bool CanRunArgon2Here(KeySlot s, long availableBytes) =>
    s.Type != SlotType.PasswordArgon2id || (long)s.MKiB * 1024 * 2 < availableBytes;   // 2x headroom

// Android: ActivityManager.GetMemoryInfo(...).AvailMem; in an AutofillService, also cap at 64 MiB slots.
// If false: "Open Example Notes on your PC to lower this vault's memory setting, or use quick unlock."
```

**Step 5 - screen and backup settings for the MAUI activity.** In `MainActivity.OnCreate`: `Window!.SetFlags(WindowManagerFlags.Secure, WindowManagerFlags.Secure);` and in the manifest `android:allowBackup="false"` (or `dataExtractionRules` that exclude the quick-unlock blob file, while still allowing the encrypted `.pmv` to back up if you want). Store the blob in `FileSystem.AppDataDirectory`, never in MAUI `Preferences` or `SecureStorage` (not biometric-bound).

**Step 6 - tests on device.**
1. Open the Windows-created fixture vault with the test password: same item JSON as on Windows.
2. Enable fingerprint unlock, lock, unlock with fingerprint: opens without Argon2id (time it: should be well under 1 s).
3. Add a new fingerprint in Settings: next unlock must say "enter your password" (key invalidated) and must not crash.
4. Change the unlock password on the PC, sync the file to the phone: the quick-unlock blob must be rejected because the slot set changed (bind it the same way as the Windows `QuickUnlockStore` in [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).
5. Take a screenshot on the vault screen: it must be blocked; the Recents thumbnail must be blank.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Biometric prompt as a boolean gate | Bind the prompt to key use (`CryptoObject`, keychain access control) |
| `.userPresence` instead of `.biometryCurrentSet` | Passcode fallback lets anyone who saw the passcode unlock the vault; choose deliberately and say so in settings |
| Running Argon2id in the iOS AutoFill extension | Crashes from the memory cap; use the SE blob |
| Registering every login in `ASCredentialIdentityStore` without asking | Usernames and domains stored in plaintext by the OS; make it a setting |
| Trusting Android `webDomain` / package name | Verify signing certs and use a browser allow-list |
| Forgetting `FLAG_SECURE` on dialogs and bottom sheets | They are separate windows; set the flag there too |
| Keychain items surviving reinstall | Clean up on first launch |
| `KeyPermanentlyInvalidatedException` unhandled | Catch, delete blob, ask for password |
| AES-GCM IV chosen by you in Android Keystore | Keystore refuses caller IVs by default; read `cipher.iv` after init and store it |
| Assuming `NSWindow.sharingType = .none` blocks all capture | It doesn't on newer capture APIs; treat as best effort |

## FAQ

**Can the phone app open the same `.pmv` file as the Windows app?**
Yes; that is the point of a fixed byte format. Only the quick-unlock blob is per device. Prove it with the committed fixture vault on every platform.

**Is MAUI `SecureStorage` good enough for the vault key?**
No. It is encrypted at rest but not bound to a biometric, so any code in your app can read it without a prompt. Use the Keystore/Secure Enclave code in this note.

**Why must biometric unlock "release a key" rather than just show a prompt?**
A prompt result is a boolean your code checks; on a rooted or jailbroken device that check can be patched. A Keystore or Secure Enclave key only works after the OS's secure hardware sees the biometric.

**What happens when the user enrols a new fingerprint or face?**
With `setInvalidatedByBiometricEnrollment(true)` / `.biometryCurrentSet` the key becomes unusable. Catch the error, delete the blob and ask for the unlock password once.

**Why can't the AutoFill extension just run Argon2id?**
Extensions have small memory caps; Bitwarden warns that Argon2id above 64 MiB can break its iOS autofill. Unlock the extension from the hardware-wrapped blob instead.

**Can I block screenshots on iOS?**
Not with a supported API. Blur the app-switcher snapshot and hide secrets while `UIScreen.isCaptured`; say in the threat model that screenshots can't be prevented.

**Native Swift/Kotlin, MAUI or a Rust core?**
MAUI for a viewing/copying companion; native or Rust core once you build autofill. Keep parsers identical with the fixture and fuzz corpus ([[Fuzzing the Vault Parser]]).

**Do hardware keys work on phones?**
FIDO2 keys work through the OS over NFC or USB-C; YubiKey OTP challenge-response needs the vendor SDK. See [[Hardware Key Unlock]].

**I'm using Expo or Flutter. Is the secure-storage plugin enough?**
Only with the options that bind reads to user authentication, and only after testing that a new fingerprint invalidates the item. A separate "biometric check" before reading is decoration (section 7).

**Should I pin certificates?**
Only if you can rotate safely: pin the public key with a backup pin and an expiry. For most apps, platform TLS defaults plus server-side controls are better value.

**Is DPAPI enough for a Windows desktop app's tokens?**
It protects against other users and offline disk theft, not against malware running as the same user. Use it, and say so (section 6).

## Unverified / changes fast

- `expo-secure-store` option names (`requireAuthentication`, `keychainAccessible` constants) and Android behaviour; `react-native-keychain` option names.
- Play Integrity / App Attest quotas and verdict fields.
- .NET for Android binding names in the worked example (`KeyStorePurpose`, `BiometricPrompt` callback signatures) and whether NSec runs on Android RIDs.
- iOS 26 Settings paths for enabling AutoFill providers, and iOS 18 one-time-code credential identity class names.
- Exact AutoFill extension memory limits (Apple doesn't publish a number; Bitwarden's 64 MiB Argon2id warning is the practical guide).
- macOS 15+ ScreenCaptureKit behaviour with `sharingType = .none`.
- Whether NSec's libsodium native assets cover iOS and Android RIDs in 26.x — check the NuGet package contents.
- Bitwarden's move to native mobile apps and its timeline (general knowledge).
- Apple Watch biometric flag availability on macOS.

## Real-world references

- [[Reference Repos - Security and Password Apps]] - `protonpass/android-pass` (Autofill and Credential Manager provider, GPL, read only), Bitwarden mobile and autofill code, Aegis (Android vault with biometric slot).
- [[Reference Repos - Mobile Apps]] - general mobile app structure and examples.
- [[Postmortems - Security Breaches in Password Managers and Auth]] - Bitwarden CVE-2023-27706 (Windows biometric key readable by same-user processes): the same mistake on mobile is storing the key in plain preferences.
- [[Standards, RFCs and Specs Every App Developer Meets]] - WebAuthn Level 3 and passkeys rows (Credential Manager and iOS passkey providers build on them).
- Apple Platform Security guide - https://support.apple.com/guide/security/welcome/web (Secure Enclave, keychain data protection; from general knowledge, not re-fetched)
- Android Keystore - https://developer.android.com/privacy-and-security/keystore
- Bitwarden KDF help page (iOS autofill memory warning) - https://bitwarden.com/help/kdf-algorithms/

## Sources

Checked 2026-11 where a link is given; otherwise from platform knowledge and marked above.
- https://developer.apple.com/documentation/security/keychain-services — keychain item classes and access control
- https://developer.apple.com/documentation/cryptokit/secureenclave — `SecureEnclave.P256` keys
- https://developer.apple.com/documentation/authenticationservices/ascredentialproviderviewcontroller — AutoFill provider
- https://developer.android.com/privacy-and-security/keystore — Android Keystore, StrongBox, user-auth keys
- https://developer.android.com/identity/sign-in/biometric-auth — `BiometricPrompt` with `CryptoObject`
- https://developer.android.com/identity/autofill/autofill-services — Autofill Framework services
- https://developer.android.com/identity/sign-in/credential-provider — Credential Manager providers
- https://developer.android.com/guide/topics/data/autobackup — backup rules
- https://bitwarden.com/help/kdf-algorithms/ — Argon2id > 64 MiB iOS autofill warning (read 2026-11 per [[Password Manager Architecture]])
- https://mas.owasp.org/MASVS/ — OWASP MASVS (general knowledge, not re-fetched)
- https://docs.expo.dev/versions/latest/sdk/securestore/ — expo-secure-store options (not re-fetched)

## Related

- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — the Windows counterpart
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — the file and key slots these clients open
- [[Hardware Key Unlock]] — NFC/USB security keys on phones and desktops
- [[Server Sync Design for End-to-End Encrypted Apps]] — how a phone and a PC share one vault through a server
- [[Secure Clipboard and Auto-Clear]]
- [[Browser Extension Autofill and Pitfalls]]
- [[Mobile Companion Apps Build Guide]]
- [[Mobile Frameworks]]
- [[macOS and Linux Packaging Basics]]
- [[Template - Expo Mobile App]] — base for worked example 2
- [[Template - Flutter App]] — check secure-storage plugin options before use
- [[Sleek Mobile App UI References]] — unlock and settings screen patterns
- [[Security Apps MOC]]
