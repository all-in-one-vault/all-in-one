---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, open-source, security, password-manager, crypto]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Thirty-two checked open-source password manager, authenticator and crypto repos (Bitwarden clients, server and SDK, Vaultwarden, KeePassXC, KeePass, Proton Pass, Aegis, 2FAS, Ente Auth, age, rage, Cryptomator, VeraCrypt, libsodium, NSec, Signal Desktop; added 2026-12-01: zxcvbn-ts, SOPS, Passbolt, Authelia, Keycloak, Infisical, HashiCorp Vault (BUSL), libfido2, Tink) plus published whitepapers and audits, with licence, 2026-11 activity, the folders that show vault format, crypto, autofill and hardening patterns, and the copyleft traps for a paid closed-source app."
use-when: ["designing a password vault format and wanting to see how KeePassXC, Aegis or Bitwarden did it", "building browser autofill or a desktop-to-extension bridge", "choosing a crypto library you can legally ship in a closed .NET app", "writing a TOTP authenticator and wanting real import and backup code to study", "hardening an Electron or .NET desktop security app", "finding public audits and whitepapers to benchmark your own security claims"]
stack: [csharp, dotnet, typescript, electron, rust, cpp, kotlin, flutter, go]
level: advanced
---

# Reference Repos - Security and Password Apps

Real security codebases to learn from before building a password manager, a TOTP app or an encryption tool. Every repo was checked on GitHub on 2026-11-28 (repo page, tree listing, commit and release feeds, raw LICENSE). Whitepaper and docs URLs were checked to load on the same date.

The key fact for a paid closed-source app: **almost every password manager here is GPL or AGPL.** You can read them for design, but you cannot paste their code. The things you *can* use directly are the permissive crypto libraries (libsodium, NSec, age, rage) and the public specs and whitepapers. File formats are not copyrighted: writing your own KDBX or Aegis importer from the format docs is fine.

> [!summary] TL;DR
> - **Read for architecture (copyleft, ideas only):** Bitwarden clients/server/SDK (GPL-3.0 + Bitwarden licences), Vaultwarden (AGPL-3.0), KeePassXC (GPL-2/3), KeePass (GPL-2.0+), Proton Pass (GPL-3.0), Aegis and 2FAS (GPL-3.0), Ente (AGPL-3.0), Cryptomator (GPL-3.0 / cryptofs AGPL-3.0), Signal Desktop (AGPL-3.0).
> - **Ship directly (permissive):** libsodium (ISC), NSec (.NET wrapper, MIT), age (BSD-3), rage (MIT or Apache-2.0). VeraCrypt mixes Apache-2.0 with the TrueCrypt licence, so avoid copying.
> - **Best single files to read:** Aegis `docs/vault.md` (a whole vault format in one page), KeePassXC `src/format` (KDBX 3/4 readers and writers), Bitwarden `apps/browser/src/autofill/autofill.design.md`, Vaultwarden `THREAT_MODEL.md`, KeePassXC-Browser `keepassxc-protocol.md`.
> - **Best whitepaper:** Bitwarden Security Whitepaper, then Bitwarden's audit list (2025 assessments of the browser extension, desktop app, RustCrypto and a cryptography report).
> - **Desktop hardening patterns:** Bitwarden `apps/desktop/desktop_native` (Rust: `secure_memory`, `process_isolation`, `biometric`, `autotype`) and Signal Desktop `app/` (Electron main-process permission and protocol filters).

## Use this note when

- You are designing the vault format, KDF settings, sync or autofill for a password manager and want to see real implementations.
- You need a crypto library that is legal to ship in a closed .NET app.
- You want audit reports and whitepapers to compare your own design and marketing claims against.

Read something else when:
- You want step-by-step design notes for a password manager: [[Password Manager Architecture]] and [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
- You want product teardowns (UX, pricing): [[Password Manager Teardowns]].
- You want desktop plumbing repos (tray, updater, settings): [[Reference Repos - Windows Desktop Apps]].

## How an AI should use this note

- **Open it before designing or reviewing any part of a password manager, authenticator or encryption tool:** vault format, KDF, encryption, sync, autofill, TOTP, memory hygiene, or a security claim on the website.
- **Split entries into two piles first.** Copyleft (Bitwarden, KeePassXC, Vaultwarden, Proton Pass, Aegis, Ente, Signal) = read the design, write your own. Permissive (libsodium, NSec, age, rage, Konscious, fido2-net-lib) = may ship with notice.
- **Start from the "best single files" in the TL;DR,** not from whole repos. One design document (Aegis `docs/vault.md`, Vaultwarden `THREAT_MODEL.md`) teaches more than a day of browsing.
- **Never take crypto parameters from a repo without the standard.** Check Argon2id settings against RFC 9106 and AEAD use against [[Standards, RFCs and Specs Every App Developer Meets]].
- **Check activity and audit dates.** A crypto library with no commits for years, or an audit older than the current major version, is weaker evidence. Dates here are from 2026-11-28.
- **Cite like this:** "Design idea from KeePassXC `src/format` (GPL, read only, checked 2026-11-28)". For copied permissive code, also add it to THIRD-PARTY-NOTICES.
- **Pair with the breach history** in [[Postmortems - Security Breaches in Password Managers and Auth]] before claiming a design is safe.

## Quick pick

| Repo | Best for | Licence | Stack |
|---|---|---|---|
| [bitwarden/clients](https://github.com/bitwarden/clients) | Autofill, extension, desktop app, key management | GPL-3.0 + Bitwarden License (in `bitwarden_license/`) | TypeScript, Angular, Electron, Rust |
| [bitwarden/server](https://github.com/bitwarden/server) | Sync server, identity, orgs | AGPL-3.0 + Bitwarden License | C#, ASP.NET Core |
| [bitwarden/sdk-internal](https://github.com/bitwarden/sdk-internal) | Shared Rust crypto and vault core | GPL-3.0 or Bitwarden SDK License | Rust |
| [dani-garcia/vaultwarden](https://github.com/dani-garcia/vaultwarden) | Small compatible server, threat model | AGPL-3.0 | Rust |
| [keepassxreboot/keepassxc](https://github.com/keepassxreboot/keepassxc) | KDBX format, auto-type, browser bridge, quick unlock | GPL-2.0 or 3.0 | C++, Qt |
| [keepassxreboot/keepassxc-browser](https://github.com/keepassxreboot/keepassxc-browser) | Extension-to-desktop protocol | GPL-3.0 | JavaScript |
| [KeePass](https://keepass.info/) | Original KDBX, security docs | GPL-2.0 or later | C#, .NET Framework |
| [protonpass/proton-pass-common](https://github.com/protonpass/proton-pass-common) | Shared Rust core, TOTP, passkeys, CXF | GPL-3.0 | Rust |
| [ProtonMail/WebClients](https://github.com/ProtonMail/WebClients) | Pass web app, extension, desktop | GPL-3.0 | TypeScript, React, Electron |
| [protonpass/android-pass](https://github.com/protonpass/android-pass) | Android autofill service | GPL-3.0 | Kotlin |
| [beemdevelopment/Aegis](https://github.com/beemdevelopment/Aegis) | TOTP vault format, importers | GPL-3.0 | Java, Android |
| [twofas/2fas-android](https://github.com/twofas/2fas-android) | Modular TOTP app | GPL-3.0 | Kotlin |
| [ente/ente](https://github.com/ente/ente) (Auth) | Cross-platform E2EE TOTP with sync | AGPL-3.0 | Flutter, Go server, Rust |
| [FiloSottile/age](https://github.com/FiloSottile/age) | Simple file encryption format, PQ hybrid | BSD-3-Clause | Go |
| [str4d/rage](https://github.com/str4d/rage) | Rust age, plugin system | MIT or Apache-2.0 | Rust |
| [cryptomator/cryptomator](https://github.com/cryptomator/cryptomator) | Desktop vault app, IPC, updater | GPL-3.0 | Java, JavaFX |
| [cryptomator/cryptofs](https://github.com/cryptomator/cryptofs) | Encrypted file system layer | AGPL-3.0 | Java |
| [veracrypt/VeraCrypt](https://github.com/veracrypt/VeraCrypt) | Disk encryption, audited | Apache-2.0 + TrueCrypt License 3.0 | C, C++ |
| [jedisct1/libsodium](https://github.com/jedisct1/libsodium) | The crypto library to use | ISC | C |
| [ektrah/nsec](https://github.com/ektrah/nsec) | Modern .NET API over libsodium | MIT | C# |
| [signalapp/Signal-Desktop](https://github.com/signalapp/Signal-Desktop) | Electron security done seriously | AGPL-3.0 | TypeScript, Electron |
| [kmaragon/Konscious.Security.Cryptography](https://github.com/kmaragon/Konscious.Security.Cryptography) | Managed Argon2id/BLAKE2 for .NET (added 2026-11-28) | MIT | C# |
| [passwordless-lib/fido2-net-lib](https://github.com/passwordless-lib/fido2-net-lib) | WebAuthn/passkey server for ASP.NET Core (added 2026-11-28) | MIT | C# |

## Licence map for a closed paid app

| Licence | Repos | What it means |
|---|---|---|
| ISC / MIT / BSD-3 / Apache-2.0 | libsodium, NSec, age, rage | Ship and copy with the notice. These are your building blocks |
| GPL-2.0 / GPL-3.0 | Bitwarden clients (default), KeePassXC, KeePass, Proton Pass, Aegis, 2FAS, Cryptomator, KeePassXC-Browser | Ideas only. No code, not even "small" helpers |
| AGPL-3.0 | Bitwarden server, Vaultwarden, Ente, Signal Desktop, cryptofs | Ideas only. AGPL also covers running modified code as a network service |
| Bitwarden License / Bitwarden SDK License | `bitwarden_license/` folders, SDK alternative licence | Commercial source-available terms. Not for your product |
| Apache-2.0 + TrueCrypt License 3.0 | VeraCrypt | Inherited TrueCrypt code carries a non-standard licence. Don't copy |

Formats and protocols are fine to implement yourself from the docs: KDBX, Aegis vault JSON, age, Bitwarden's JSON export, the KeePassXC-Browser protocol, otpauth URIs. See [[Vault Formats and Import-Export]] and [[Open Source, Closed Source and Licences]].

---

## Group 1 — Vault format and storage

Read with: [[Password Manager Architecture]], [[Encrypted Vault Build Walkthrough - Vault v1 Spec]], [[Vault Formats and Import-Export]], [[Local Data Storage and Encryption]], [[Fuzzing the Vault Parser]].

### keepassxreboot/keepassxc

- **URL:** https://github.com/keepassxreboot/keepassxc
- **Licence:** `COPYING` says GPL version 2 or (at your option) version 3. GitHub shows NOASSERTION because of mixed third-party files. **Ideas only.**
- **Stack:** C++, Qt, CMake.
- **Activity (2026-11):** commits up to 2026-11-17; Release 2.8.0 (2026-11-01). About 30.2k stars.
- **What to study:**
  - `src/format/` — `Kdbx4Reader.cpp` / `Kdbx4Writer.cpp` (KDBX 4: outer header, KDF parameters, HMAC block stream, inner header), `Kdbx3Reader.cpp`, `KdbxXmlReader.cpp` / `KdbxXmlWriter.cpp` (the XML payload), `KeePass1Reader.cpp`, plus importers such as `BitwardenReader.cpp`, `CsvParser.cpp` and exporters `CsvExporter.cpp`, `HtmlExporter.cpp`. The most readable real KDBX implementation.
  - `src/crypto/` — `SymmetricCipher.cpp`, `CryptoHash.cpp`, `Random.cpp`, `kdf/` (Argon2 and AES-KDF wrappers over Botan).
  - `src/keys/` — composite keys (password + key file + hardware key challenge-response). Read with [[Hardware Key Unlock]].
  - `src/quickunlock/` — Windows Hello / Touch ID quick unlock storing a wrapped key, not the password.
  - `src/autotype/` — per-platform auto-type (Windows `SendInput`, X11, macOS) with window-title matching.
  - `src/browser/` and `src/proxy/` — the native messaging host that the browser extension talks to.
  - `src/fdosecrets/` — Freedesktop Secret Service (KeePassXC as the Linux keyring).
  - `src/sshagent/` — SSH agent integration.
  - `tests/` — round-trip and malformed-file tests worth mirroring in your own fuzz suite.
- **What NOT to copy:** code. Qt widget UI style for a 2026 consumer app.

### KeePass (original)

- **URL:** https://keepass.info/ (downloads and source on the site; not a GitHub project)
- **Licence:** GPL version 2 or later (stated on keepass.info's licence page). **Ideas only.**
- **Stack:** C#, .NET Framework, WinForms.
- **Activity (2026-11):** download page lists KeePass 2.62 and 1.44.
- **What to study:** the security page (https://keepass.info/help/base/security.html — process memory protection, secure desktop for the master key prompt, key derivation) and the KDBX page (https://keepass.info/help/kb/kdbx.html — the format reference). The plugin system (KeePass 2 loads .NET plugin DLLs) is a cautionary tale: plugins run with full access to the open vault.
- **What NOT to copy:** code; in-process third-party plugins in a security app.

### beemdevelopment/Aegis

- **URL:** https://github.com/beemdevelopment/Aegis
- **Licence:** GPL-3.0. **Ideas only.**
- **Stack:** Java, Android.
- **Activity (2026-11):** commits up to 2026-11-27; v3.4.3 (2026-09-06). About 13.7k stars.
- **What to study:**
  - `docs/vault.md` — **the single best page in this note.** A complete, versioned encrypted vault format: a JSON header with "slots" (one per unlock method: password slot with scrypt parameters, biometric slot from Android Keystore), each slot wrapping the same master key with AES-GCM, and the encrypted database. Exactly the "key slots" design the vault recommends.
  - `docs/decrypt.py` — a stand-alone script to decrypt a backup. Shipping a documented, scriptable way to get data out builds trust.
  - `app/src/main/java/com/beemdevelopment/aegis/vault/` and `crypto/` — the slot implementation.
  - `importers/` — importers for many other authenticators (Google Authenticator migration QR, Authy, andOTP, 2FAS and more). A map of real-world export formats.
  - `otp/` — TOTP, HOTP, Steam and other OTP variants.
- **What NOT to copy:** code. Android-only assumptions about the keystore.

### Bitwarden vault model (see Group 4 for repos)

The Bitwarden Security Whitepaper (Group 8) explains the account model: master password → KDF (PBKDF2 or Argon2id) → master key → stretched key that decrypts a random user symmetric key; per-item encryption with "EncString" (type-prefixed, AES-CBC + HMAC, newer types for other ciphers). Compare it with Aegis slots and KeePassXC's whole-file encryption: per-item encryption suits sync, whole-file suits local-first.

### Cryptomator (vault-on-cloud-drive format)

- **URL:** https://github.com/cryptomator/cryptomator and https://github.com/cryptomator/cryptofs
- **Licence:** app GPL-3.0; `cryptofs` AGPL-3.0. **Ideas only.**
- **Stack:** Java, JavaFX; `cryptofs` is a Java NIO file-system provider.
- **Activity (2026-11):** app commits up to 2026-11-20, release 1.19.7 (2026-11-18); `cryptofs` 2.12.1 (2026-11-23). About 16.6k stars.
- **What to study:**
  - Security architecture docs: https://docs.cryptomator.org/security/architecture/ — masterkey file, scrypt KDF, per-file content keys in file headers, encrypted and shortened file names, directory IDs. A model for encrypting data that sits in someone else's cloud folder.
  - `cryptofs/src/main/java/org/cryptomator/cryptofs/` — `CryptoFileSystemProvider.java`, `CryptoFileSystemImpl.java`, `CiphertextDirectory.java`, `health/` (vault health checks and repair), `migration/` (vault format upgrades). Vault-format migration is something most hobby projects forget.
  - App `src/main/java/org/cryptomator/ipc/` — `IpcCommunicator.java`, `HandleLaunchArgsMessage.java`, `RevealRunningAppMessage.java`: single-instance hand-off (second launch passes its arguments to the first and brings it forward). Same pattern as [[Tray Startup Single Instance and Hotkeys]].
  - App `updater/` — update checking.
- **What NOT to copy:** code.

---

## Group 2 — Crypto building blocks you can actually ship

Read with: [[Crypto Libraries - Don't Roll Your Own]], [[Post-Quantum Crypto for App Developers]], [[Local Data Storage and Encryption]].

### jedisct1/libsodium

- **URL:** https://github.com/jedisct1/libsodium
- **Licence:** ISC (permissive). GitHub shows NOASSERTION, but the LICENSE file is ISC. **Ship with notice.**
- **Stack:** C; prebuilt binaries for Windows.
- **Activity (2026-11):** commits up to 2026-11-26; 1.0.22 (2026-04-10). About 14.1k stars.
- **What to study:** `src/libsodium/` folders map to the API you will call: `crypto_pwhash/` (Argon2id), `crypto_aead/` (XChaCha20-Poly1305, AES-256-GCM), `crypto_secretstream/xchacha20poly1305/` (streaming file encryption), `crypto_box/` and `crypto_kx/` (public-key and key exchange for sharing), `crypto_sign/` (Ed25519), `crypto_kdf/`, `crypto_generichash/` (BLAKE2b), `randombytes/`, and a newer `crypto_kem/` folder (key encapsulation, relevant to post-quantum). Docs: https://doc.libsodium.org/.
- **What NOT to copy:** nothing to avoid. Use the library; don't re-implement primitives.

### ektrah/nsec

- **URL:** https://github.com/ektrah/nsec
- **Licence:** MIT.
- **Stack:** C#, .NET; wraps libsodium.
- **Activity (2026-11):** 26.4.0 (2026-04-30); last commit the same day. Slower cadence, small API.
- **What to study:** `src/Cryptography/` — a type-safe .NET API (`Key`, `AeadAlgorithm`, `KeyDerivationAlgorithm`, `PasswordBasedKeyDerivationAlgorithm`) that makes misuse harder (keys are not plain byte arrays; export must be explicitly allowed). `src/Interop/` for the libsodium P/Invoke layer. Good default for the vault's C# password manager.
- **What NOT to copy:** nothing to avoid; check it exposes the exact primitive you need before committing.

### FiloSottile/age

- **URL:** https://github.com/FiloSottile/age
- **Licence:** BSD-3-Clause.
- **Stack:** Go.
- **Activity (2026-11):** age v1.3.2 (2026-08-29). About 24.5k stars.
- **What to study:** the spec (https://age-encryption.org/v1, and the C2SP copy at https://github.com/C2SP/C2SP/blob/main/age.md) — a tiny, modern file format: header of recipient stanzas wrapping a file key, then a chunked STREAM payload. Code: `x25519.go`, `scrypt.go` (passphrase recipient), `pq.go` (post-quantum hybrid recipients), `primitives.go`, `armor/`, `plugin/` (external plugins for hardware keys). `SIGSUM.md` covers signed releases with a transparency log — a good model for [[Secure Auto-Update and Supply-Chain Safety]].
- **What NOT to copy:** nothing licence-wise; age is a file format, not a vault — no item-level structure.

### str4d/rage

- **URL:** https://github.com/str4d/rage
- **Licence:** MIT or Apache-2.0 (both licence files in the root).
- **Stack:** Rust.
- **Activity (2026-11):** commits up to 2026-11-27; rage v0.12.1 (2026-07-14).
- **What to study:** `age/` (library crate), `age-core/`, `age-plugin/` (plugin protocol for YubiKey/TPM recipients), `fuzz/` and `fuzz-afl/` (fuzz targets for a parser — copy the habit, see [[Fuzzing the Vault Parser]]), `supply-chain/` (cargo-vet audits).
- **What NOT to copy:** nothing to avoid.

### kmaragon/Konscious.Security.Cryptography

- **URL:** https://github.com/kmaragon/Konscious.Security.Cryptography
- **Licence:** MIT (checked 2026-11-28). Ship with notice.
- **Stack:** C#, .NET; managed Argon2 (Argon2i, Argon2d, Argon2id) and BLAKE2 (RFC 7693). NuGet: `Konscious.Security.Cryptography.Argon2`, `Konscious.Security.Cryptography.Blake2`.
- **Activity (2026-11):** not archived; small (about 277 stars, 61 commits). Commit and release dates did not show in the fetched page, so **check recent commits and open issues before depending on it**.
- **What to study:** how a pure-managed Argon2id exposes memory size, iterations and parallelism, and how it checks against the RFC 9106 test vectors. Useful when libsodium's native binary is not wanted.
- **What NOT to copy:** do not pick it over NSec/libsodium by default. A pure-managed implementation is slower, and libsodium is far more widely reviewed. Use this only when a native dependency is ruled out, and benchmark the parameters (see [[Password Manager Architecture]]).

### passwordless-lib/fido2-net-lib

- **URL:** https://github.com/passwordless-lib/fido2-net-lib
- **Licence:** MIT (checked 2026-11-28). Ship with notice.
- **Stack:** C#, .NET 8+; a WebAuthn / FIDO2 **relying-party** (server) library. NuGet: `Fido2`, `Fido2.AspNet`, `Fido2.BlazorWebAssembly`.
- **Activity (2026-11):** not archived; about 1.5k stars, 8 open issues. Release dates did not show in the fetched page; check before upgrading.
- **What to study:** `Src` (attestation and assertion validation), `Demo` and `BlazorWasmDemo` (an ASP.NET Core sign-up and sign-in flow end to end), `Tests` and `conformance` (FIDO conformance testing). The pattern for adding passkey sign-in to my own account or licence server, read with [[Auth Protocols OAuth OIDC JWT and Passkeys]] and [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].
- **What NOT to copy:** it is server side only. It does not make an app a passkey **provider** for Windows; that is the Bitwarden desktop passkey-provider work in Group 3.

### bitwarden/sdk-internal (read only)

- **URL:** https://github.com/bitwarden/sdk-internal
- **Licence:** your choice of GPL-3.0 or the Bitwarden Software Development Kit License v2.0; `bitwarden_license/` folders are Bitwarden-licence only. **Ideas only** for a closed competitor.
- **Stack:** Rust, compiled to WASM and native for every Bitwarden client.
- **Activity (2026-11):** commits up to 2026-11-27; Rust crates v4.0.0 (2026-09-28).
- **What to study:** `crates/bitwarden-crypto/` (key types and EncString), `crates/bitwarden-crypto-primitives/`, `crates/bitwarden-exporters/` (JSON/CSV export), `crates/bitwarden-emergency-access/`, `test-vectors/` (known-answer tests). The lesson: one shared Rust core for every client so crypto is written once. Read with [[Secure Sharing and Emergency Access]].
- **What NOT to copy:** code.

---

## Group 3 — Autofill and browser integration

Read with: [[Browser Extension Autofill and Pitfalls]], [[Template - Chrome MV3 Extension]], [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].

### bitwarden/clients — browser extension

- **URL:** https://github.com/bitwarden/clients
- **Licence:** GPL-3.0 by default; code under `bitwarden_license/` is Bitwarden License v1.0. **Ideas only.**
- **Stack:** TypeScript, Angular, Nx monorepo; Electron desktop; Rust native modules.
- **Activity (2026-11):** commits up to 2026-11-28; CLI v2026.11.1 (2026-11-24). About 14.4k stars.
- **What to study:**
  - `apps/browser/src/autofill/autofill.design.md` and `principles.md` — Bitwarden's own design notes for autofill. Read these first.
  - `apps/browser/src/autofill/content/` (content scripts that collect page fields), `overlay/` (the inline menu rendered in an isolated iframe so the page cannot read it), `fido2/` (passkey interception), `notification/` (save/update prompts), `services/` (field qualification, which field is username/password/TOTP), `background/`.
  - `apps/browser/src/autofill/spec/` — tests for tricky forms.
  - `libs/` — shared code: `key-management/`, `vault/`, `importer/`, `state/`, `platform/`, `components/` (the UI library), `unlock/`.
- **What NOT to copy:** code. Autofill without user interaction on page load (the class of bug behind several autofill clickjacking reports — see [[Security Mistakes, Incidents and Threat Model]]).

### keepassxreboot/keepassxc-browser

- **URL:** https://github.com/keepassxreboot/keepassxc-browser
- **Licence:** GPL-3.0. **Ideas only.**
- **Stack:** JavaScript WebExtension.
- **Activity (2026-11):** commits up to 2026-11-27; 1.10.4.1 (2026-10-14).
- **What to study:** `keepassxc-protocol.md` — the full message protocol between the extension and a desktop app over native messaging: key exchange, `associate`, `get-logins`, `set-login`, encrypted messages with NaCl box. This is the cleanest public spec for "extension talks to local desktop vault". Also `keepassxc-browser/` (content scripts and field detection) and `tests/` (Playwright).
- **What NOT to copy:** code. Implementing *their* protocol is fine; designing your own similar one is better so you control versioning.

### Proton Pass extension and core

- **URLs:** https://github.com/ProtonMail/WebClients (folders `applications/pass`, `applications/pass-extension`, `applications/pass-desktop`) and https://github.com/protonpass/proton-pass-common
- **Licence:** GPL-3.0 for both. **Ideas only.**
- **Stack:** TypeScript/React monorepo; Rust shared core compiled for web and mobile.
- **Activity (2026-11):** WebClients commits up to 2026-11-27; proton-pass-common 2.4.2 (2026-11-25).
- **What to study:** `proton-pass-common/proton-pass-common/src/` — `url_matching.rs` and `domain.rs` (which saved login matches which site — a hard problem), `password/` (generator and strength), `passkey/`, `twofa.rs`, `cxf/` and `cxp/` (Credential Exchange Format and Protocol, the FIDO standard for moving credentials between managers), `creditcard/`, `sshkey.rs`. Also `proton-authenticator/` and `proton-pass-totp/` crates. In WebClients, compare the extension's architecture with Bitwarden's.
- **What NOT to copy:** code.

### protonpass/android-pass

- **URL:** https://github.com/protonpass/android-pass
- **Licence:** GPL-3.0.
- **Activity (2026-11):** commits up to 2026-10-30; 1.41.5 (2026-10-21).
- **What to study:** an Android `AutofillService` implementation in Kotlin. Read with [[Mobile and macOS Client Hardening]].
- **What NOT to copy:** code.

### Bitwarden desktop autotype and passkey provider

- `apps/desktop/desktop_native/autotype/` (Rust auto-type), `win_webauthn/` and `windows_plugin_authenticator/` (Windows passkey provider plugin — how a third-party manager plugs into Windows passkeys), `chromium_importer/` (importing from Chromium browsers). Ideas only.

---

## Group 4 — Sync servers

Read with: [[Server Sync Design for End-to-End Encrypted Apps]], [[Auth Protocols OAuth OIDC JWT and Passkeys]].

### bitwarden/server

- **URL:** https://github.com/bitwarden/server
- **Licence:** AGPL-3.0 for most code (`LICENSE_AGPL.txt`); `bitwarden_license/` under the Bitwarden License (`LICENSE_BITWARDEN.txt`); see `LICENSE_FAQ.md`. **Ideas only.**
- **Stack:** C#, ASP.NET Core, SQL Server / EF Core, .NET Aspire for local dev.
- **Activity (2026-11):** commits up to 2026-11-28; Version 2026.11.1 (2026-11-24). About 20.7k stars.
- **What to study:** `src/Identity` (token issuance, 2FA providers), `src/Api` (vault sync endpoints), `src/Core` (domain and services), `src/Notifications` (push to clients on change), `src/Events` / `EventsProcessor` (audit events), `src/Infrastructure.Dapper` vs `Infrastructure.EntityFramework` (two data layers), `src/Sql`. The closest large real-world .NET API to the vault's own stack — read with [[Template - ASP.NET Core API]].
- **What NOT to copy:** code; the size (it serves enterprises).

### dani-garcia/vaultwarden

- **URL:** https://github.com/dani-garcia/vaultwarden
- **Licence:** AGPL-3.0. **Ideas only.**
- **Stack:** Rust, Rocket, Diesel (SQLite, MySQL, PostgreSQL).
- **Activity (2026-11):** commits up to 2026-11-24; 1.37.5 (2026-11-01). About 71.8k stars.
- **What to study:** `THREAT_MODEL.md` in the root — a short, honest threat model for a self-hosted vault server; copy the *format* for your own. `src/api/` (Bitwarden-compatible endpoints), `src/auth.rs`, `src/crypto.rs`, `src/ratelimit.rs` (login rate limiting), `src/sso.rs` (OIDC), `migrations/`. Proof that a sync server for an E2EE vault can be small, because the server never sees plaintext.
- **What NOT to copy:** code.

### ente/ente (server side)

- **URL:** https://github.com/ente/ente (old `ente-io/ente` redirects)
- **Licence:** AGPL-3.0.
- **What to study:** `server/` (Go) and `architecture/` plus https://ente.io/architecture — how one E2EE backend serves Photos and Auth. See Group 5 for the Auth client.

---

## Group 5 — TOTP authenticators

Read with: [[TOTP Authenticator Build Guide]].

| Repo | Licence | Activity (2026-11) | Study |
|---|---|---|---|
| Aegis (above) | GPL-3.0 | v3.4.3, 2026-09 | `docs/vault.md` slots, `importers/`, `otp/` |
| [twofas/2fas-android](https://github.com/twofas/2fas-android) | GPL-3.0 | 6.1.0, 2026-10-19 | Modular Gradle layout: `core/otp`, `core/cipher`, `parsers/` (otpauth and migration QR), `truetime/` (clock drift correction — TOTP fails if the phone clock is off), `feature/` modules |
| [twofas/2fas-ios](https://github.com/twofas/2fas-ios) | GPL-3.0 | v6.0.3, 2026-11-14 | iOS counterpart |
| [ente/ente](https://github.com/ente/ente) `mobile/apps/auth` | AGPL-3.0 | photos/auth releases 2026-11 | Flutter app for Android, iOS, Windows, macOS, Linux and web from one codebase (`windows/`, `linux/`, `macos/`, `web/`), `rust_builder/` + `flutter_rust_bridge.yaml` (Rust crypto core from Flutter), `migration-guides/` (importing from other apps) |
| proton-pass-common `proton-authenticator/` | GPL-3.0 | 2026-11-25 | Rust TOTP core shared across platforms |

All are copyleft: ideas only. The TOTP algorithm itself (RFC 6238) is a public standard; write your own from the RFC and test against its vectors.

---

## Group 6 — Desktop and Electron hardening

Read with: [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]], [[Secure Clipboard and Auto-Clear]], [[Template - Electron App]], [[Security Code Review Checklist - Apps That Hold Secrets]].

### Bitwarden desktop native layer

- **Path:** `bitwarden/clients/apps/desktop/desktop_native/` (GPL-3.0, ideas only)
- **What to study:** `secure_memory/` (locking and zeroing key material outside the JS heap), `process_isolation/` (hardening the process against other processes reading it), `biometric/` (Windows Hello / Touch ID unlock wrapping a key), `ssh_agent/`, `proxy/` (native messaging proxy for the browser extension), `napi/` (exposing Rust to Electron via N-API), `deny.toml` (dependency policy). Also `apps/desktop/electron-builder.json` and `sign.js` (signing), `custom-appx-manifest.xml` (Store packaging).
- **Lesson:** an Electron password manager moves secrets and OS integration into native Rust because the JS heap is hard to protect.

### signalapp/Signal-Desktop

- **URL:** https://github.com/signalapp/Signal-Desktop
- **Licence:** AGPL-3.0. **Ideas only.**
- **Stack:** TypeScript, React, Electron; libsignal in Rust.
- **Activity (2026-11):** commits up to 2026-11-19; v8.37.0-beta.1 (2026-11-19). About 16.7k stars.
- **What to study:**
  - `app/` — the Electron main process: `permissions.std.ts` (deny-by-default permission handler), `protocol_filter.node.ts` (restricting which `file:` and custom protocol URLs load), `SystemTrayService.main.ts` (tray), `WindowsNotifications.main.ts`, `crashReports.main.ts`, `spell_check.main.ts`, `privacy.main.ts` (redacting logs).
  - `ts/` — `Crypto.node.ts`, `AttachmentCrypto.node.ts`, `sql/` (encrypted SQLite via SQLCipher), `updater/` (signed updates), `textsecure/`.
  - `reproducible-builds/` — instructions so anyone can verify the shipped binary matches the source.
  - `DATABASE_SCHEMA.md` — documenting a local schema.
- **Pair with:** Electron's official security checklist, https://www.electronjs.org/docs/latest/tutorial/security (context isolation, sandbox, no `nodeIntegration`, validate IPC senders, CSP).
- **What NOT to copy:** code.

### KeePassXC hardening bits

`src/quickunlock/` (OS-backed unlock), `src/autotype/` (focus checks before typing), and `src/core/` clipboard clearing. Ideas only.

---

## Group 7 — Disk and file encryption

### veracrypt/VeraCrypt

- **URL:** https://github.com/veracrypt/VeraCrypt
- **Licence:** `License.txt` combines Apache-2.0 (VeraCrypt's own changes) with the TrueCrypt License 3.0 for inherited code. Not a standard open-source licence. **Do not copy.**
- **Stack:** C, C++, assembly; Windows kernel driver, bootloader.
- **Activity (2026-11):** commits up to 2026-11-18; latest stable listed on veracrypt.fr is 1.26.31.
- **What to study (ideas only):** `src/Crypto/` (cipher cascades, XTS), `src/Volume/` (volume header format and key derivation with high iteration counts and PIM), `src/Driver/` (a signed Windows kernel driver — a reminder of how hard signing and shipping a driver is), `src/Common/` (secure memory, RNG pool).
- **What NOT to copy:** code; writing your own disk driver.

Cryptomator (Group 1) is the alternative pattern: user-mode, file-level encryption on top of cloud folders.

---

## Group 8 — Whitepapers, specs and audits to benchmark against

Read with: [[Security Audit Worked Example]], [[Selling a Security App]], [[Security Mistakes, Incidents and Threat Model]].

| Document | URL | What to take from it |
|---|---|---|
| Bitwarden Security Whitepaper | https://bitwarden.com/help/bitwarden-security-white-paper/ | Key hierarchy, KDF options, EncString, sharing with orgs, what the server can and can't see. The template for your own whitepaper |
| Bitwarden compliance and audits page | https://bitwarden.com/help/is-bitwarden-audited/ | Lists third-party assessments by year: 2025 browser extension and autofill overlay, desktop app, core app, RustCrypto crate and library, web vault, cryptography report, mobile app; 2024 client apps and mobile/SDK; 2023 web, desktop, core and extension reports; network assessments 2020–2023; plus SOC 2 Type 2 / SOC 3, ISO 27001, and a mention of ETH Zurich research under a fully malicious server assumption. Firms named include Cure53, Fracture Labs and Insight Risk Consulting |
| KeePass security page | https://keepass.info/help/base/security.html | Memory protection, secure desktop, KDF rationale |
| KeePass KDBX reference | https://keepass.info/help/kb/kdbx.html | Format reference for an importer |
| Aegis vault format | https://github.com/beemdevelopment/Aegis/blob/master/docs/vault.md | Slot-based vault spec in one page |
| Cryptomator security architecture | https://docs.cryptomator.org/security/architecture/ | Masterkey, file header, filename encryption |
| age v1 spec | https://age-encryption.org/v1 | A minimal, reviewable file format |
| Proton Pass security | https://proton.me/pass/security | Marketing-level security model and audit claims (compare tone with Bitwarden's whitepaper) |
| Ente architecture | https://ente.io/architecture | E2EE key hierarchy for a sync service |
| KeePassXC docs | https://keepassxc.org/docs/ | User docs incl. browser integration and quick unlock |
| Electron security checklist | https://www.electronjs.org/docs/latest/tutorial/security | Must-do list for any Electron security app |
| Vaultwarden threat model | https://github.com/dani-garcia/vaultwarden/blob/main/THREAT_MODEL.md | Short self-hosted threat model |

How to use these: before you publish a security claim on your site, find the matching section in the Bitwarden whitepaper and check you can say the same thing with the same precision. If you can't, don't claim it.

---

## Decision guide

| If you are building… | Study first | Use directly |
|---|---|---|
| A local-first C# password manager | KeePassXC `src/format`, Aegis `docs/vault.md` | NSec + libsodium (Argon2id, XChaCha20-Poly1305) |
| Sync for that vault | Vaultwarden `src/api`, `THREAT_MODEL.md`; Bitwarden whitepaper | Your own ASP.NET Core API |
| A browser extension that talks to the desktop app | `keepassxc-protocol.md`, Bitwarden `autofill.design.md` | Native messaging + libsodium box |
| A TOTP app | Aegis, 2FAS `parsers/` and `truetime/` | RFC 6238 test vectors |
| Encrypted file export or backup | age spec, rage `fuzz/` | age/rage (permissive) |
| An Electron security app | Signal Desktop `app/`, Electron checklist, Bitwarden `desktop_native` | Electron's own APIs |
| Importers from other managers | KeePassXC `BitwardenReader.cpp`, Aegis `importers/`, Bitwarden `libs/importer` (ideas) | Your own parsers from the documented formats |

## Worked example

**Task:** design vault format v1 and the browser autofill bridge for a C# password manager (closed source, paid) using this note.

1. **Licence filter.** Shippable code: libsodium via NSec (MIT) for Argon2id + XChaCha20-Poly1305, and age (BSD-3) as the model for an encrypted export file. Everything from Bitwarden, KeePassXC, Aegis and Proton is design input only.
2. **Read the formats (2 hours):** Aegis `docs/vault.md` end to end (header with KDF parameters, per-vault key wrapped by the password-derived key), then KeePassXC `src/format` for how KDBX 4 stores KDF parameters and an integrity check. Write down the fields my v1 header needs: version, KDF id + parameters, salt, wrapped vault key, nonce, ciphertext, MAC.
3. **Crypto calls:** NSec `src/Cryptography/` for `PasswordBasedKeyDerivationAlgorithm` (Argon2id) and `AeadAlgorithm`. Check the parameters against RFC 9106. Konscious is the fallback only if a native libsodium binary is ruled out.
4. **Autofill bridge:** read KeePassXC-Browser `keepassxc-protocol.md` (key exchange, then encrypted messages over native messaging) and Bitwarden `apps/browser/src/autofill/autofill.design.md` (which fields to fill, iframe and origin checks). Design my own message protocol; do not copy theirs.
5. **Hardening:** Bitwarden `apps/desktop/desktop_native` folders `secure_memory` and `process_isolation` for the list of protections to replicate in .NET (see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).
6. **Test habit:** copy rage's idea of fuzz targets for the parser ([[Fuzzing the Vault Parser]]) and known-answer test vectors like Bitwarden's `test-vectors/`.
7. **Write the spec** as a short design document, citing each repo file used ([[Encrypted Vault Build Walkthrough - Vault v1 Spec]] shows one format for it).

---

## How to use these references (quality bar)

Security code is where "looks right" and "is right" differ most. Before anything from this note shapes a build:

- [ ] **Crypto comes from a maintained library**, never re-typed from a reference. References show formats, parameters and flows; libsodium/NSec/age/Tink do the maths.
- [ ] **Library health checked today.** On 2026-12-01 `google/tink` was archived (it redirects to `tink-crypto/tink`, archived; the per-language repos such as `tink-crypto/tink-java` are the maintained ones).
- [ ] **Parameters cited to a standard**, not to a repo: RFC 9106 for Argon2id, NIST SP 800-63B for password rules, RFC 6238 for TOTP, WebAuthn Level 3 for passkeys ([[Standards, RFCs and Specs Every App Developer Meets]]).
- [ ] **Licence read twice.** This area has the sharpest traps: AGPL (Passbolt, Proton, Bitwarden server parts), BUSL-1.1 (HashiCorp Vault since 2023), "MIT except `ee/`" (Infisical), GPL (KeePassXC, VeraCrypt parts).
- [ ] **Threat model written before copying a hardening trick** ([[Security Mistakes, Incidents and Threat Model]]).
- [ ] **Test vectors and fuzzing copied as habits**: known-answer tests for every format, fuzz targets for every parser.
- [ ] **A public audit or whitepaper exists** for the reference you are emulating, or you treat it as unaudited.

What great looks like: a security feature whose design document cites a standard for every parameter, a maintained library for every primitive, a reference implementation for every format decision, known-answer tests and fuzzing in CI, and no copyleft or source-available code in a closed product.

## More references (added 2026-12-01)

Checked 2026-12-01: GitHub API (licence, archived, last push) where available, otherwise the repo page, commits feed and `LICENSE` file.

| Repo | Best for | Licence | Last push |
|---|---|---|---|
| `zxcvbn-ts/zxcvbn` | Password strength estimation with feedback (TypeScript rewrite of Dropbox's zxcvbn) | MIT | 2026-11-14 |
| `getsops/sops` | Encrypting secrets inside YAML/JSON/ENV files with KMS, age or PGP keys | MPL-2.0 | 2026-11-30 |
| `passbolt/passbolt_api` | Team password manager server (PHP, OpenPGP-based sharing) | **AGPL-3.0** (read only) | 2026-11-12 |
| `authelia/authelia` | Self-hosted SSO/2FA portal: OIDC provider, WebAuthn, TOTP, brute-force regulation | Apache-2.0 | 2026-11-30 |
| `keycloak/keycloak` | Full identity provider (OIDC, SAML, user federation) | Apache-2.0 | 2026-11-30 |
| `Infisical/infisical` | Secrets manager platform | MIT except `ee/` folders (own licence) | 2026-12-01 |
| `hashicorp/vault` | Secrets engine design reference | **BUSL-1.1** (source-available, not open source) | 2026-12-01 |
| `Yubico/libfido2` | C library for FIDO2/WebAuthn authenticators (USB/NFC) | BSD-2-Clause | 2026-11-30 |
| `tink-crypto/tink-java` | Misuse-resistant crypto API (keysets, AEAD, key rotation) | Apache-2.0 | 2026-11-30 |
| `google/tink` | **Archived** — moved to per-language `tink-crypto/*` repos | Apache-2.0 | archived |

### zxcvbn-ts
- **Folders:** `packages/libraries/` (core, matchers such as the pwned matcher), `packages/languages/` (dictionaries and translated feedback per language), `docs/`. Root has `CLAUDE.md`.
- **Learn:** strength estimation by pattern matching (dictionary words, dates, repeats, sequences, keyboard walks, l33t) instead of composition rules — what NIST SP 800-63B recommends. Version 4 (`@zxcvbn-ts/core` 4.3.0 on 2026-12-01) uses a `ZxcvbnFactory` instance; v3 tutorials with `zxcvbnOptions.setOptions` are out of date.

### SOPS
- Encrypts values, not keys, in config files, so diffs stay readable and secrets can live in git. Learn the envelope pattern: a data key per file, wrapped by one or more master keys (cloud KMS, age). Useful for a bot's or game server's deployment secrets.

### Passbolt (read only)
- **Folders (`src/`):** `Authenticator/`, `Controller/`, `Model/`, `Service/`, `Notification/`, `Middleware/`; `plugins/`. Learn how sharing works when every secret is encrypted per user with OpenPGP: sharing to a group means re-encrypting for each member. AGPL-3.0, so design input only. Compare with Bitwarden's organisation keys in [[Server Sync Design for End-to-End Encrypted Apps]].

### Authelia and Keycloak
- **Authelia `internal/`:** `authentication/`, `authorization/`, `oidc/`, `webauthn/`, `totp/`, `regulation/` (brute-force bans), `session/`, `storage/`, `ntp/` (clock-skew check for TOTP). A compact Go codebase to learn how a portal combines first factor, second factor and per-resource policies. Apache-2.0.
- **Keycloak:** the reference for "should I build auth?" — usually no. Read its admin features list as a checklist of what a real identity system needs (account linking, brute-force detection, required actions, token exchange) before scoping your own ([[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]).

### Infisical and HashiCorp Vault (licence lessons)
- **Infisical:** MIT for everything outside `ee/` directories; `ee/` has its own licence. Read the boundary before copying.
- **HashiCorp Vault:** moved to the Business Source License 1.1 in 2023. Its design (secret engines, leases, seal/unseal with Shamir shares) is worth studying, but its code is not open source and must not be copied into a competing product. OpenBao is the community fork under MPL-2.0 (not re-checked here).

### libfido2 and Tink
- **libfido2:** the C library behind many desktop FIDO2 integrations; read its examples for talking to hardware keys directly (for example, a password manager that unlocks with a YubiKey `hmac-secret`). BSD-2-Clause.
- **Tink (per-language repos):** keysets with key IDs make rotation and algorithm changes routine. Use the idea even with libsodium: every ciphertext records which key and algorithm produced it.

## Code: password strength meter with zxcvbn-ts v4

Not run — check before use (field names checked against the 4.3.0 `types.d.ts` on 2026-12-01; v3 used `crackTimesDisplay`). Packages on npm 2026-12-01: `@zxcvbn-ts/core` 4.3.0, `@zxcvbn-ts/language-common` 4.2.0, `@zxcvbn-ts/language-en` 4.1.2. Setup follows the project's getting-started guide.

```ts
// password-strength.ts — create once, import where needed
import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import type { OptionsType } from "@zxcvbn-ts/core";
import * as common from "@zxcvbn-ts/language-common";
import * as en from "@zxcvbn-ts/language-en";

const options: OptionsType = {
  translations: en.translations,
  graphs: common.adjacencyGraphs,
  dictionary: { ...common.dictionary, ...en.dictionary, userInputs: ["yourappname"] },
  useLevenshteinDistance: true,
};

const zxcvbn = new ZxcvbnFactory(options);

export function rateMasterPassword(password: string, email: string) {
  // Penalise passwords built from the user's own details.
  const result = zxcvbn.check(password, [email, email.split("@")[0]]);
  return {
    score: result.score,                    // 0..4
    acceptable: password.length >= 12 && result.score >= 3,
    warning: result.feedback.warning,       // e.g. "This is a commonly used password."
    suggestions: result.feedback.suggestions,
    crackTime: result.crackTimes.offlineSlowHashingXPerSecond.display, // v4 field names (types.d.ts)
  };
}
```

Quality notes: run the check client-side (never send the master password anywhere for scoring), debounce it while typing, load the dictionaries lazily so the sign-up page stays fast, and show the reason, not just a red bar. Minimum length 12+ for a master password is a product choice; NIST SP 800-63B sets 8 as the floor for ordinary passwords and recommends blocklist checks over composition rules.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Re-typing an encryption routine from a reference repo | Call a maintained library (libsodium/NSec, age, Tink); copy only the format design |
| Citing `google/tink` (archived) | Use `tink-crypto/tink-java`, `tink-go`, `tink-cc`, etc. |
| Treating HashiCorp Vault as open source | BUSL-1.1 since 2023; study only, or look at the MPL fork |
| Copying from Infisical without checking for `ee/` | `ee/` folders have a separate licence |
| zxcvbn v3 API (`zxcvbnOptions.setOptions`) or the unmaintained Dropbox `zxcvbn` package | `@zxcvbn-ts/core` v4 `ZxcvbnFactory` |
| Composition rules ("one upper, one symbol") | Length + blocklist + strength estimate (NIST SP 800-63B) |
| PBKDF2 with a low iteration count copied from an old sample | Argon2id with parameters from RFC 9106 and current guidance |
| `Math.random()` or `System.Random` for tokens | CSPRNG: `crypto.getRandomValues`, `RandomNumberGenerator` |
| Comparing MACs or tokens with `==` | Constant-time compare (`CryptographicOperations.FixedTimeEquals`, `crypto.timingSafeEqual`) |
| Logging secrets while debugging auth flows copied from a sample | Redact by default; never log tokens, keys or passwords |

## Second worked example: secrets and 2FA for a Discord bot with a web dashboard

**Task:** a Discord bot with a moderator dashboard needs: safe storage of the bot token and database password, optional TOTP 2FA for dashboard admins, and encrypted per-server API keys (servers can connect their own Twitch or YouTube keys).

1. **Deployment secrets:** SOPS-encrypted `secrets.enc.yaml` in the repo with an age key held only by the deploy pipeline; decrypted at deploy time into environment variables. No plaintext `.env` in git ([[Discord Bot Security, Permissions and Abuse Prevention]]).
2. **Per-server API keys:** envelope encryption like SOPS and Tink: a data key per row, wrapped by a master key from the host's KMS or an age key; store key ID and algorithm with each ciphertext so rotation is possible.
3. **Admin 2FA:** follow Authelia's `totp/` and `regulation/` design (Apache-2.0): TOTP per RFC 6238, clock-skew window of ±1 step, rate-limit failed attempts, recovery codes hashed like passwords. Use a maintained TOTP library.
4. **Dashboard login:** Discord OAuth2 for identity; the 2FA step is the dashboard's own.
5. **Password-style secrets** (if the dashboard has local accounts): zxcvbn-ts on sign-up, Argon2id hashing.
6. **Quality bar:** secrets never logged, keys rotatable without downtime, known-answer tests for the encryption wrapper, and a documented incident runbook ([[Postmortems - Security Breaches in Password Managers and Auth]]).

## Pitfalls

- **Copying a "tiny" helper from a GPL/AGPL vault.** Nearly every manager here is copyleft. One copied file obliges you to release your app's source. Fix: specs and permissive libraries only; clean-room your own code.
- **Assuming Bitwarden is one licence.** `bitwarden_license/` folders are commercial; the SDK offers GPL or a Bitwarden SDK licence. Fix: neither is usable in a competing closed product.
- **Taking VeraCrypt code because part of it is Apache-2.0.** Inherited TrueCrypt code has its own licence. Fix: ideas only.
- **Trusting GitHub's licence badge.** libsodium, KeePassXC, VeraCrypt and Bitwarden all show NOASSERTION. Fix: read the actual LICENSE / COPYING file.
- **Treating marketing pages as whitepapers.** Some vendor security pages are claims without detail. Fix: prefer documents that state algorithms, parameters and what the server learns (Bitwarden whitepaper, Aegis vault.md, Cryptomator architecture).
- **Using an old fork or moved repo.** Ente moved from `ente-io` to `ente`; KeePass is not on GitHub at all (download from keepass.info only). Fix: use the canonical URLs above; beware GitHub repos impersonating KeePass.
- **Copying in-process plugin systems into a vault.** KeePass 2 plugins run with full vault access. Fix: no plugins, or out-of-process with a narrow API.
- **Skipping vault-format migration.** Cryptomator ships `migration/`; Aegis versions its vault. Fix: put a version number in your header from day one.
- **Forgetting clock drift in TOTP.** 2FAS ships a `truetime/` module for a reason. Fix: show a warning when the system clock is off.

## FAQ

**Which password strength library should a new app use?**
`@zxcvbn-ts/core` v4 (MIT) with the common and language packs. The original Dropbox `zxcvbn` package is the ancestor; the TypeScript rewrite is the maintained one.

**Is HashiCorp Vault open source?**
No longer: it moved to BUSL-1.1 in 2023. Study its design; do not copy its code into a competing product.

**Should I build my own SSO/2FA portal?**
Usually not. Authelia (Apache-2.0) and Keycloak (Apache-2.0) show how much a real one needs; read them as a scope checklist first.

**Can I fork Bitwarden or Vaultwarden to make a paid closed app?**
No. They are GPL/AGPL plus Bitwarden licences. Read the designs, then write your own code.

**Which crypto library should a C# password manager ship?**
libsodium through NSec (ISC + MIT). It gives Argon2id and modern AEAD with an API that is hard to misuse.

**Is a managed Argon2 like Konscious OK?**
It works and is MIT, but it is slower and less widely reviewed than libsodium. Use it only when a native dependency is ruled out, and check the repo is maintained first.

**Where is the clearest vault-format example?**
Aegis `docs/vault.md`. It is one page and covers the whole header, KDF and key-wrapping design.

**How do I add passkey sign-in to a licence or account server?**
fido2-net-lib (MIT) is a WebAuthn relying-party library for ASP.NET Core; start from its `Demo` folder. It does not make the app a passkey provider.

**Which whitepaper should security claims be benchmarked against?**
Bitwarden's Security Whitepaper and its audit list. Do not claim "zero-knowledge" or "audited" unless your design and an actual audit back it up.

**Is VeraCrypt code safe to reuse?**
Avoid copying it. It mixes Apache-2.0 with the TrueCrypt licence.

**How do I check that a repo's security claims are current?**
Look at the latest commits, releases and audit dates on the day you use it. A design from an older major version may have changed.

## Unverified / changes fast

- Exact KDF defaults (Argon2id memory, iterations) in Bitwarden, KeePassXC and Aegis change between versions; read the current code or whitepaper, not this note.
- Bitwarden's audit list is summarised from section titles on 2026-11-28; individual report contents were not read.
- The ETH Zurich mention comes from Bitwarden's audits page text; the paper itself was not read here.
- KeePassXC third-party audit status was not checked.
- VeraCrypt's historical audits (for example the 2016 Quarkslab audit) were not re-checked on 2026-11-28.
- Proton Pass extension folder contents inside WebClients were not opened beyond the folder names.
- Star counts are rounded from 2026-11-28.
- OpenBao as the MPL-2.0 fork of HashiCorp Vault — named from general knowledge, repo and licence **not checked** on 2026-12-01.
- Infisical's `ee/` licence terms were not read; only the root `LICENSE` boundary statement.
- Whether Passbolt's browser extension and clients share the AGPL licence of `passbolt_api` — not checked.

## Sources

All checked on 2026-11-28:

- https://github.com/kmaragon/Konscious.Security.Cryptography — MIT, Argon2 + BLAKE2 packages (added in the 2026-11-28 expansion).
- https://github.com/passwordless-lib/fido2-net-lib — MIT, `Fido2` / `Fido2.AspNet` packages, folder list (added in the 2026-11-28 expansion).

- https://github.com/bitwarden/clients — LICENSE.txt (GPL-3.0 + Bitwarden License), `apps/`, `libs/`, `apps/browser/src/autofill`, `apps/desktop/desktop_native` listings; CLI v2026.11.1.
- https://github.com/bitwarden/server — LICENSE_AGPL / LICENSE_BITWARDEN files, `src/` listing; 2026.11.1.
- https://github.com/bitwarden/sdk-internal — LICENSE (GPL-3.0 or SDK licence), `crates/` listing; v4.0.0.
- https://github.com/dani-garcia/vaultwarden — AGPL-3.0; `src/` listing, `THREAT_MODEL.md`; 1.37.5.
- https://github.com/keepassxreboot/keepassxc — COPYING (GPL-2 or 3); `src/`, `src/format`, `src/crypto` listings; 2.8.0.
- https://github.com/keepassxreboot/keepassxc-browser — GPL-3.0; `keepassxc-protocol.md`; 1.10.4.1.
- https://keepass.info/download.html and https://keepass.info/help/v2/license.html — 2.62 / 1.44; GPL v2 or later.
- https://github.com/protonpass/proton-pass-common — GPL-3.0; crate and `src/` listings; 2.4.2.
- https://github.com/ProtonMail/WebClients — GPL-3.0; `applications/` listing.
- https://github.com/protonpass/android-pass — GPL-3.0; 1.41.5.
- https://github.com/beemdevelopment/Aegis — GPL-3.0; `docs/` and source package listings; v3.4.3.
- https://github.com/twofas/2fas-android and https://github.com/twofas/2fas-ios — GPL-3.0; module listings.
- https://github.com/ente/ente — AGPL-3.0; root and `mobile/apps/auth` listings.
- https://github.com/FiloSottile/age — BSD-3-Clause; root listing; v1.3.2.
- https://github.com/str4d/rage — MIT and Apache licence files; root listing; v0.12.1.
- https://github.com/cryptomator/cryptomator and https://github.com/cryptomator/cryptofs — GPL-3.0 / AGPL-3.0; `ipc/` and `cryptofs` listings; 1.19.7 / 2.12.1.
- https://github.com/veracrypt/VeraCrypt — License.txt; `src/` listing; https://www.veracrypt.fr/en/Downloads.html lists 1.26.31.
- https://github.com/jedisct1/libsodium — ISC LICENSE; `src/libsodium` listing; 1.0.22.
- https://github.com/ektrah/nsec — MIT; `src/` listing; 26.4.0.
- https://github.com/signalapp/Signal-Desktop — AGPL-3.0; root, `app/`, `ts/` listings; v8.37.0-beta.1.
- Whitepaper and docs URLs in Group 8 — each returned HTTP 200 on 2026-11-28.

Added 2026-12-01:
- Repo pages, commits feeds and `LICENSE` files: zxcvbn-ts (MIT), getsops/sops (MPL-2.0), passbolt_api (AGPL-3.0), authelia (Apache-2.0), keycloak (Apache-2.0), Infisical (MIT + `ee/` exception), hashicorp/vault (Business Source License header), Yubico/libfido2 (BSD-2-Clause), tink-crypto/tink-java (Apache-2.0); `google/tink` redirects to the archived `tink-crypto/tink`.
- Tree pages: zxcvbn-ts `packages/`, passbolt_api `src/`, authelia `internal/`.
- zxcvbn-ts README and getting-started guide (`docs/guide/getting-started`) — `ZxcvbnFactory` usage; `@zxcvbn-ts/core` 4.3.0 tarball `types.d.ts` for result fields.

## Related

- [[Reference Repos - Windows Desktop Apps]]
- [[Reference Repos - Gaming Utilities and Hardware Tools]]
- [[Password Manager Architecture]]
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]]
- [[Password Manager Teardowns]]
- [[Vault Formats and Import-Export]]
- [[Crypto Libraries - Don't Roll Your Own]]
- [[Browser Extension Autofill and Pitfalls]]
- [[Server Sync Design for End-to-End Encrypted Apps]]
- [[TOTP Authenticator Build Guide]]
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]
- [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] · [[Standards, RFCs and Specs Every App Developer Meets]]
- [[Secure Auto-Update and Supply-Chain Safety]]
- [[Security Code Review Checklist - Apps That Hold Secrets]]
- [[Open Source, Closed Source and Licences]]
