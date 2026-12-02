---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, moc]
source: claude-chat
cssclasses: [sec-security]
type: moc
summary: "Map of the Security Apps section: building, hardening, testing and selling security and privacy apps of every kind (2FA authenticators, file encryptors, encrypted notes, secure sharing, password managers, breach checkers, privacy tools) in C#/.NET + NSec with Rust, TypeScript, Go, Python, Swift and Kotlin alternatives, plus secure-by-default baselines for any app, with start-here order and build paths."
use-when: ["starting any authenticator, encryption, secure-sharing, password or privacy app", "finding the right security note before writing code", "planning the order to build and review a security app", "making any app (Discord bot, Roblox game, web app, mobile app, extension) secure by default"]
stack: [csharp, dotnet, nsec, libsodium, rust, windows]
level: beginner
---

# Security Apps MOC

Map of notes on building security and privacy apps well (late 2026): 2FA authenticators, file and folder encryptors, encrypted notes and journals, secure file sharing and one-time secret links, password managers, breach checkers, and privacy tools such as shredders, cleaners and network monitors. Most of these apps share one core: a secret derived from something the user knows or holds, a random data key, authenticated encryption over a file or record store, and a client that must protect the unlocked state. The notes are written for small teams and individual developers building in C# (.NET 9/10 + NSec), with Rust alternatives; "PMV" is the example encrypted-vault file format used throughout, and it fits any app that stores secrets (notes, authenticator seeds, files' keys or passwords). Every note follows the [[Note Standard - AI Reference Format]]: TL;DR first, then use-when, core sections, pitfalls, unverified items, sources and related links.

> [!summary] TL;DR
> - **Pick your app type** in "If you are building X" below. The shared core for almost every app is [[Crypto Libraries - Don't Roll Your Own]] → [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] (the encrypted vault file) → [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] → [[Security Mistakes, Incidents and Threat Model]] → [[Security Code Review Checklist - Apps That Hold Secrets]].
> - App-specific notes: [[TOTP Authenticator Build Guide]] (2FA), [[Other Security and Privacy App Ideas]] (file encryptor, encrypted notes, secret links, shredder, network monitor), [[Secure Sharing and Emergency Access]] (sharing), [[Breach Checking with HIBP k-Anonymity]] (breach checkers), and [[Password Manager Architecture]] for password managers specifically.
> - Core design: Argon2id → KEK → random data key in key slots → XChaCha20-Poly1305 over everything, header as AD, bounded parsing, atomic saves.
> - 2025-2026 facts that shaped the notes: NIST SP 800-63B-4 final (15-char single-factor minimum, no composition rules), DOM clickjacking of autofill (Aug 2025), Windows 11 plugin passkey API GA (Nov 2025), LastPass ICO fine (Dec 2025), ETH Zurich malicious-server study (Feb 2026), CXF 1.0 Proposed Standard with CXP still a draft, .NET 10 ML-KEM, EU CRA reporting from 2026-09-11.
> - Nine notes were added on 2026-11-28: clipboard, HIBP breach checks, sharing/emergency access, post-quantum, then mobile/macOS hardening, server sync, an audit worked example, hardware-key unlock and the vault fuzzing harness.
> - **2026-12-01 expansion:** 22 notes gained a "What great looks like" checklist, a second worked example in a different kind of project (Discord bot, web/SaaS, mobile, browser extension, Go/Python/TypeScript tools, Tauri/Electron), "Common AI mistakes" tables and new FAQ. Corrections: the HIBP note's master-password minimum is now 15 code points (was 12); the sync note's 6-digit device-approval SAS was grindable (now QR or commit-then-reveal).
> - **Added 2026-12-01 (four new app types):** [[End-to-End Encrypted Messaging Build Guide]] (Signal Protocol vs MLS, prekey server, encrypted attachments), [[Encrypted Backup Tool Build Guide]] (CDC chunks, keyed ids, append-only storage; C# core ran), [[Metadata Stripping and Privacy Scrubber Build Guide]] (EXIF/PDF/Office scrubbing; C# and Python ran) and [[DNS Tracker and Ad Blocker Build Guide]] (local DoH proxy ran, Android VpnService, MV3 rules).
> - **Added 2026-12-01 (second batch):** [[Parental Control App Build Guide]] (Screen Time API, Android usage stats + `isMonitoringTool`, stalkerware line, UK/EU/US law), [[Self-Hosted Server Deployment for E2EE Apps]] (hardened Compose bundle, Docker-bypasses-ufw trap, updates by digest, operator guide), [[Developer Secrets Manager and Encrypted .env Build Guide]] (per-value age encryption, sops/dotenvx, CI via OIDC, leak response) and [[File Integrity Monitor and Ransomware Canary Build Guide]] (signed manifests, canary files, burst/entropy heuristics). Code in these four was not run.
> - **Secure by default for any app:** start with the baseline in [[Security Code Review Checklist - Apps That Hold Secrets]] ("Secure by default"), the threat-model starters in [[Security Mistakes, Incidents and Threat Model]] and the platform keystore table in [[Mobile and macOS Client Hardening]].
> - Also on 2026-11-28, every note gained a **Worked example** (mostly on the PMV example vault, plus a TOTP authenticator, a file encryptor, a web sign-in page, one-time secret links and a Roblox remote validator), a **FAQ** and **Real-world references** into the [[Reference Library MOC|Reference Library]].

## Start here

These six notes apply to almost every security app, whether it is an authenticator, a file encryptor, an encrypted journal or a password manager.

1. [[Security Mistakes, Incidents and Threat Model]] — write your threat model first.
2. [[Crypto Libraries - Don't Roll Your Own]] — which library implements each piece.
3. [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — build an encrypted vault file and crypto core any secret-holding app can reuse.
4. [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — protect the unlocked state.
5. [[Secure Clipboard and Auto-Clear]] — if your app ever copies a code, key or password.
6. [[Security Code Review Checklist - Apps That Hold Secrets]] — review before every release.

Then add the note for your app type (see "If you are building X" below).

```mermaid
flowchart LR
    TM[Threat model] --> L[Crypto libraries]
    A[Key hierarchy] --> L
    L --> B[Vault v1 walkthrough]
    B --> C[Desktop hardening]
    C --> CL[Secure clipboard]
    B --> D[TOTP, HIBP, generators]
    C --> E[Browser extension]
    D --> E
    E --> F[Code review checklist]
    F --> G[Auto-update + supply chain]
    G --> H[Selling]
    B -.v2.-> S[Sharing + emergency access]
    S -.-> PQ[Post-quantum]
    B --> FZ[Fuzzing the parser]
    B --> HK[Hardware key unlock]
    C --> MO[Mobile + macOS hardening]
    B -.v2.-> SY[Server sync]
    SY --> S
    F --> AU[Audit worked example]
    FZ --> AU
```

## App types this section covers

| App type | Main notes |
|---|---|
| 2FA authenticator | [[TOTP Authenticator Build Guide]], [[Hardware Key Unlock]], [[Secure Clipboard and Auto-Clear]] |
| File / folder encryptor | [[Other Security and Privacy App Ideas]] §3, [[Crypto Libraries - Don't Roll Your Own]], [[Post-Quantum Crypto for App Developers]] |
| Encrypted notes / journal | [[Other Security and Privacy App Ideas]] §2, [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] (vault file), [[Server Sync Design for End-to-End Encrypted Apps]] (sync) |
| Secure file sharing / secret links | [[Secure Sharing and Emergency Access]], [[Other Security and Privacy App Ideas]] (secret links) |
| Password manager | [[Password Manager Architecture]], [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]], [[Browser Extension Autofill and Pitfalls]], [[Vault Formats and Import-Export]], [[Password Manager Teardowns]] |
| Breach / identity checker | [[Breach Checking with HIBP k-Anonymity]] |
| Privacy tools (shredder, cleaner, network monitor) | [[Other Security and Privacy App Ideas]] |
| Metadata stripper / privacy scrubber | [[Metadata Stripping and Privacy Scrubber Build Guide]] |
| DNS tracker / ad / malware blocker | [[DNS Tracker and Ad Blocker Build Guide]] |
| E2EE chat / private messaging | [[End-to-End Encrypted Messaging Build Guide]], [[Post-Quantum Crypto for App Developers]] |
| Encrypted backup tool | [[Encrypted Backup Tool Build Guide]], [[Backups and Disaster Recovery]] (server side) |
| Parental control / screen time | [[Parental Control App Build Guide]], [[DNS Tracker and Ad Blocker Build Guide]] (web filter), [[Designing for Children and Teens - Developmental Psychology]] |
| Self-hosted edition of an E2EE app | [[Self-Hosted Server Deployment for E2EE Apps]], [[Server Sync Design for End-to-End Encrypted Apps]] |
| Developer secrets / encrypted .env tool | [[Developer Secrets Manager and Encrypted .env Build Guide]], [[Secure Auto-Update and Supply-Chain Safety]] |
| File integrity monitor / ransomware alarm | [[File Integrity Monitor and Ransomware Canary Build Guide]], [[Encrypted Backup Tool Build Guide]] |
| Security features inside other apps (Discord bot, Roblox game, web/SaaS, mobile, extension) | See "Secure by default for any app" below |

## All notes

### Design and build
| Note | One line |
|---|---|
| [[Password Manager Architecture]] | Key hierarchy for any app unlocked by a user secret, shown on a password manager: master password → Argon2id → key slots → AEAD; nonce limits, key commitment, AES-KWP, malicious-server design rules, verified parameters; cracking-cost table; worked example adds a Secret Key slot and slot key commitment |
| [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] | Byte-level PMV v1 encrypted vault format (fits notes, authenticator seeds or passwords) with full C#/Rust code, unlock flow, rotation, backups, sync merge, error catalogue, constants, deterministic tests, v2 roadmap; worked example: recovery-key Base32 helper, save verifier, KDF upgrade, the four key tests |
| [[Crypto Libraries - Don't Roll Your Own]] | Library table per stack (BCL incl. .NET 10, NSec, Geralt, Konscious, RustCrypto), current parameters table (OWASP Argon2id/scrypt/PBKDF2, checked 2026-12-01; libsodium 1.0.22), NSec code, WebCrypto guide, RFC vectors, memory-wiping limits, library-judging checklist; worked examples: CI test project, and browser Argon2id + AES-GCM encrypted notes; Python/Node server snippets |
| [[Vault Formats and Import-Export]] | Own-format rules, KDBX 4, Bitwarden CSV/JSON, CSV presets, CXF 1.0 / CXP status, formats for authenticators/notes/file tools, archive-encryption verdicts (ZipCrypto vs age), schema versioning; worked examples: Bitwarden JSON import with formula-safe CSV export, and an age-encrypted SaaS data export in Python |
| [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] | Pinned/locked secret buffers, capture blocking, clipboard exclusion, auto-lock, DPAPI vs Windows Hello vs TPM quick unlock; worked example: session controller, slot-bound quick-unlock blob, memory-dump test |
| [[Secure Clipboard and Auto-Clear]] | Clipboard exclusion and safe auto-clear on Windows, macOS (Swift), Linux, Android, iOS and web; clipboard-manager etiquette, Win32 edge cases, SaaS "copy API key" pattern, clipboard hijackers; worked examples: full P/Invoke copy + guarded clear, and an Electron cross-platform version |
| [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] | CSPRNG generators in C#, TypeScript, Python, Kotlin and Swift, verified NIST 800-63B-4 rules, breach check, health dashboard, backup codes, passkey storage model; worked examples: in-memory health report, and passkey sign-in for any web app (SimpleWebAuthn) |
| [[Breach Checking with HIBP k-Anonymity]] | Range API with padding, bulk vault scans, session caching, offline blocklists, paid email API via proxy, test vectors, Bloom sizing, WebCrypto variant; worked examples: vault scan without strings, and a fail-open sign-up check for a TypeScript SaaS (master-password minimum corrected to 15) |
| [[TOTP Authenticator Build Guide]] | RFC 4226/6238 code + vectors, Base32, otpauth and Google migration parsing, server verifier with replay protection, clock skew, Kotlin generator; worked examples: TimeProvider-driven desktop codes, and TOTP 2FA enrolment/verification for a web app with encrypted seeds |
| [[Browser Extension Autofill and Pitfalls]] | Native messaging host in C#, pairing, origin matching, DOM clickjacking defences, passkey routes, secure-by-default rules for any extension, Firefox/Safari differences; worked examples: desktop-side pairing in C#, and validated messaging in a privacy extension |
| [[Secure Sharing and Emergency Access]] | Per-collection keys sealed to members, public-key authentication, emergency access, recovery without escrow, revocation, seal formats, ~100-bit safety numbers, sealing APIs per stack, MLS pointer; worked examples: share one item (C#), and one-time secret links for a web app (TypeScript) |
| [[Post-Quantum Crypto for App Developers]] | What PQC changes, ML-KEM/ML-DSA/SLH-DSA, .NET 10 APIs, PQC support in OpenSSL, libsodium, Go, Java, Apple, Rust and browsers; crypto inventory grep; worked examples: hybrid share seal in C#, and a Go CLI hybrid recipient |
| [[Accessibility and UX of Security Apps]] | WCAG 3.3.8 and 2.2.1 for unlock and timers, generator and health UI, message catalogue, WPF/WinUI and iOS/Android notes, warnings people read, recovery without exclusion, Discord/Roblox security UX; worked examples: accessible web sign-in, and a mobile authenticator code list (SwiftUI + Compose) |
| [[Mobile and macOS Client Hardening]] | Keychain + Secure Enclave and Android Keystore/StrongBox quick unlock, platform keystores side by side (DPAPI, Hello/TPM, Keychain, Keystore, libsecret, WebCrypto, KMS), what Expo/Flutter/MAUI secure-storage plugins really do, autofill, capture blocking, app integrity and pinning, OWASP MASVS; worked examples: MAUI Android quick unlock, and an Expo refresh token behind biometrics |
| [[Server Sync Design for End-to-End Encrypted Apps]] | E2EE sync for notes, authenticators, vaults or shared files: server-mode key hierarchy, derived key vs SRP vs OPAQUE, API, per-item revisions with 409 + merge, signed device list (SAS corrected 2026-12-01), rate limiting, audit log, metadata leaks; worked examples: v1-to-server migration with device codes (C#), and the item API on Node + PostgreSQL row-level security |
| [[Hardware Key Unlock]] | YubiKey HMAC-SHA1, FIDO2 hmac-secret and WebAuthn PRF as slot types 4-6, AND/OR designs, salt rotation, recovery, Yubico .NET SDK code, keys for developer accounts, SSH and signing; worked examples: type-4 slot with a fake key, admin step-up requiring security keys in a web app, FIDO-backed SSH |
| [[End-to-End Encrypted Messaging Build Guide]] | Signal Protocol (PQXDH, Double Ratchet, SPQR) vs MLS (RFC 9420, OpenMLS) vs Matrix; licences; prekey/KeyPackage server with atomic claims; MLS commit ordering; devices and safety numbers; encrypted attachments; content-free push; abuse reporting and UK/EU/US law; worked examples: mobile 1:1 key server (Hono + Postgres), guild/community group chat delivery service |
| [[Encrypted Backup Tool Build Guide]] | restic 0.20 / kopia 0.23 / borg 1.4 compared; repository design (FastCDC with secret seed, HMAC chunk ids, packs, indexes, snapshots), prune safety, append-only and object lock, VSS and cloud-placeholder traps, restore tests and heartbeats; C# chunk-encrypt-pack core (ran); worked examples: notes app wrapping restic, game server + Discord bot nightly backups |
| [[Metadata Stripping and Privacy Scrubber Build Guide]] | What hides in JPEG/HEIC/PNG/WebP/video/PDF/Office files, lossless strip vs re-encode, orientation and ICC, platform picker behaviour; lossless C# JPEG/PNG stripper and Python OOXML scrubber (both ran); worked examples: desktop "clean before sharing" tool, sharp upload pipeline for web/SaaS or a Discord bot |
| [[DNS Tracker and Ad Blocker Build Guide]] | Interception per platform (local proxy, Android VpnService, iOS NEDNSSettingsManager, MV3 declarativeNetRequest, AdGuard Home 1.0 / Pi-hole 6.6), list formats and licences, matching, responses, DoH upstream, canary domains, store rules; C# DoH proxy (ran); worked examples: Windows tray blocker, MV3 tracker-blocking extension |
| [[Parental Control App Build Guide]] | Parental control vs stalkerware line, platform capability table (Screen Time API + Family Controls entitlement, Android usage stats/VpnService/device owner + `isMonitoringTool`, Windows standard accounts), signed policy model and pure evaluator (Kotlin), pairing, data minimisation, tamper handling, UK/EU/US law and store rules; worked examples: Android + iPad bedtime/games limits, Windows family PC session timer (C#) |
| [[Self-Hosted Server Deployment for E2EE Apps]] | What a self-hosted E2EE server still protects, hardened Compose bundle (Caddy 2.11, Postgres 18/19, restic), secrets as files, Docker-bypasses-ufw trap, safe defaults (invite-only, admin off), digest pinning and migrations, restore drills, operator guide; worked examples: notes sync server, Discord bot + dashboard behind a tunnel |
| [[Developer Secrets Manager and Encrypted .env Build Guide]] | Threats, tool comparison (sops 3.13, age 1.4, dotenvx, Infisical, cloud stores), per-value encrypted .env design, Go age core with key-name binding, `run --` injection, CI via OIDC and environments, leak response; worked examples: Discord bot team secrets, Roblox Open Cloud publishing key |
| [[File Integrity Monitor and Ransomware Canary Build Guide]] | Integrity vs early-warning modes, event APIs per OS and overflow traps, baselines and CI-signed manifests, canary files, burst/entropy heuristics, safe responses, osquery/Wazuh/AIDE comparison; C# canary watcher and Python signed-manifest checker; worked examples: backup app ransomware alarm, web/game-server tamper detection |

### Stay safe
| Note | One line |
|---|---|
| [[Security Mistakes, Incidents and Threat Model]] | LastPass 2022 + ICO fine, Authy 2024, clickjacking 2025, ETH Zurich 2026, 2026 incidents; STRIDE model, attack tree, threat-model starters for mobile, extension, SaaS, Discord bot, Roblox and desktop apps, LINDDUN and other methods, UK/EU/US notification matrix, incident plan; worked examples: file encryptor, and a Discord moderation bot |
| [[Security Code Review Checklist - Apps That Hold Secrets]] | Review checklist for any app that holds secrets: C# and cross-stack grep patterns (TS, Python, Rust, Kotlin/Swift, Luau), CI gate, per-area checklists, a secure-by-default baseline for every app type, AI review prompt; worked examples: two PMV findings, and a Discord bot pull-request review |
| [[Secure Auto-Update and Supply-Chain Safety]] | Authenticode/Artifact Signing, offline-key Ed25519 manifest over Velopack, key ceremony, lock files, CI hardening, attestations, update signing on Tauri/Electron/Sparkle/stores, TUF, Roblox free-model backdoors; worked examples: signer pinning, a Tauri 2 updater with a gated signing step, npm hygiene for bots and web apps |
| [[Fuzzing the Vault Parser]] | SharpFuzz + libFuzzer harness with five PMV targets, corpus, dictionary, CI, triage, CsCheck properties, fuzzing tools for Go/Rust/Python/JS/Java, OSS-Fuzz; worked examples: canonical-header invariant, and Go native fuzzing of an `otpauth://` parser |
| [[Security Audit Worked Example]] | Report anatomy, mock audit of PMV v1 (10 findings), triage, regression tests, publishing, firms and prices (unverified), severity calibration across app types, self-audit pipeline per stack, security.txt; worked examples: TOTP replay race, and a web secure-share app (fragment keys, CSP) |

### Expand and sell
| Note | One line |
|---|---|
| [[Other Security and Privacy App Ideas]] | Authenticator, encrypted notes, age-style file encryptor (code), shredder SSD caveats, cleaner, network monitor (code), VPN notes, secret links, SSH agent, ideas per platform (mobile, extension, Discord, Roblox, CLI, SaaS); worked examples: one-time secret links, Roblox remote validator, Discord anti-phishing link scanner |
| [[Password Manager Teardowns]] | Bitwarden, 1Password, KeePassXC (verified defaults), Proton Pass, Dashlane, NordPass, LastPass, authenticators, plus file encryptors, notes, sharing, breach checkers and Signal; 2025-2026 track record; teardown method; worked examples: Emergency Kit with type-back check, and a Watchtower-style Discord server security check |
| [[Selling a Security App]] | Trust signals, security page/SECURITY.md/security.txt templates, pricing, selling by app type, store rules (Apple, Google Play, Chrome, Microsoft, Discord, Roblox), UK/EU/US marketing-claims law, licence keys, GDPR and CRA dates, launch checklist; worked examples: security page from code constants, and a paid MV3 extension with Ed25519 entitlements |

## If you are building X, read A → B → C

| Building | Read in this order |
|---|---|
| A standalone 2FA authenticator | [[TOTP Authenticator Build Guide]] → [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] (encrypted seed storage) → [[Secure Clipboard and Auto-Clear]] → [[Other Security and Privacy App Ideas]] §1 → [[Accessibility and UX of Security Apps]] |
| A file / folder encryption tool | [[Other Security and Privacy App Ideas]] §3 → [[Crypto Libraries - Don't Roll Your Own]] → [[Fuzzing the Vault Parser]] (fuzz your header parser) → [[Post-Quantum Crypto for App Developers]] (public-key recipients) |
| Encrypted notes / journal | [[Other Security and Privacy App Ideas]] §2 → [[Password Manager Architecture]] (key slots) → [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] → [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] → [[Server Sync Design for End-to-End Encrypted Apps]] → [[Secure Sharing and Emergency Access]] (shared notebooks) |
| Secure file sharing / one-time secret links | [[Secure Sharing and Emergency Access]] → [[Other Security and Privacy App Ideas]] (secret links) → [[Post-Quantum Crypto for App Developers]] → [[API Security Hardening Checklist]] |
| An offline password manager (v1) | [[Password Manager Architecture]] → [[Crypto Libraries - Don't Roll Your Own]] → [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] → [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] → [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] → [[Vault Formats and Import-Export]] → [[Security Code Review Checklist - Apps That Hold Secrets]] → [[Secure Auto-Update and Supply-Chain Safety]] |
| Passkey or 2FA sign-in for a web app | [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] §8-9 → [[TOTP Authenticator Build Guide]] §11 → [[Hardware Key Unlock]] §7 → [[Breach Checking with HIBP k-Anonymity]] (worked example 2) → [[Accessibility and UX of Security Apps]] |
| A security or anti-phishing Discord bot | [[Other Security and Privacy App Ideas]] (worked example C) → [[Security Mistakes, Incidents and Threat Model]] (worked example 2) → [[Security Code Review Checklist - Apps That Hold Secrets]] (worked example 2) → [[Discord Bot Security, Permissions and Abuse Prevention]] |
| An autofill browser extension | [[Browser Extension Autofill and Pitfalls]] → [[Browser Extensions Build Guide]] → [[Security Mistakes, Incidents and Threat Model]] (extension rows) → [[Security Code Review Checklist - Apps That Hold Secrets]] §6 |
| Mobile or Mac client | [[Mobile and macOS Client Hardening]] → [[Hardware Key Unlock]] (NFC keys) → [[Secure Clipboard and Auto-Clear]] → [[Mobile Companion Apps Build Guide]] |
| YubiKey / security-key unlock | [[Hardware Key Unlock]] → [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] (slots) → [[Fuzzing the Vault Parser]] (extended slots in corpus) |
| Getting audited | [[Security Code Review Checklist - Apps That Hold Secrets]] → [[Fuzzing the Vault Parser]] → [[Security Audit Worked Example]] → [[Selling a Security App]] |
| Sync, sharing or family plans for any E2EE app (v2) | [[Password Manager Architecture]] (malicious-server rules) → [[Server Sync Design for End-to-End Encrypted Apps]] → [[Secure Sharing and Emergency Access]] → [[Post-Quantum Crypto for App Developers]] → [[Security Mistakes, Incidents and Threat Model]] → [[Backend Services and Auth]] |
| A breach / identity monitor | [[Breach Checking with HIBP k-Anonymity]] → [[Selling a Security App]] (privacy policy) → [[API Security Hardening Checklist]] |
| An E2EE chat or private DMs in any app | [[End-to-End Encrypted Messaging Build Guide]] → [[Crypto Libraries - Don't Roll Your Own]] → [[Mobile and macOS Client Hardening]] → [[Post-Quantum Crypto for App Developers]] → [[Security Code Review Checklist - Apps That Hold Secrets]] |
| An encrypted backup app | [[Encrypted Backup Tool Build Guide]] → [[Password Manager Architecture]] (key slots, recovery key) → [[Fuzzing the Vault Parser]] → [[Secure Auto-Update and Supply-Chain Safety]] |
| A metadata scrubber or safe upload pipeline | [[Metadata Stripping and Privacy Scrubber Build Guide]] → [[Fuzzing the Vault Parser]] (fuzz the parsers) → [[Camera, Photos and Media Uploads in Mobile Apps]] |
| A DNS / tracker blocker | [[DNS Tracker and Ad Blocker Build Guide]] → [[Browser Extensions Build Guide]] (extension variant) → [[Selling a Security App]] (store rules) |
| A parental-control or screen-time app | [[Parental Control App Build Guide]] → [[Designing for Children and Teens - Developmental Psychology]] → [[DNS Tracker and Ad Blocker Build Guide]] → [[Mobile and macOS Client Hardening]] → [[Dark Patterns and the Law - Regulation Tracker]] |
| A self-hosted edition of your E2EE app | [[Server Sync Design for End-to-End Encrypted Apps]] → [[Self-Hosted Server Deployment for E2EE Apps]] → [[Encrypted Backup Tool Build Guide]] → [[Secure Auto-Update and Supply-Chain Safety]] |
| A developer secrets tool, or safer secrets for any team | [[Developer Secrets Manager and Encrypted .env Build Guide]] → [[Crypto Libraries - Don't Roll Your Own]] → [[Security Code Review Checklist - Apps That Hold Secrets]] → [[Secure Auto-Update and Supply-Chain Safety]] |
| A ransomware alarm or file integrity monitor | [[File Integrity Monitor and Ransomware Canary Build Guide]] → [[Encrypted Backup Tool Build Guide]] → [[Fuzzing the Vault Parser]] |
| A clipboard manager | [[Secure Clipboard and Auto-Clear]] → [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] → [[Tray Utilities and Background Helpers Build Guide]] |
| Anything you'll sell | [[Selling a Security App]] → [[Secure Auto-Update and Supply-Chain Safety]] → [[Password Manager Teardowns]] → [[Monetisation and Payments]] |

## Secure by default for any app

Not building a security app? These sections give any project a safe baseline.

| Project | Start with | Then |
|---|---|---|
| Discord bot | [[Security Code Review Checklist - Apps That Hold Secrets]] (secure-by-default table, bot PR review) | [[Security Mistakes, Incidents and Threat Model]] (bot threat model), [[Discord Bot Security, Permissions and Abuse Prevention]], [[Other Security and Privacy App Ideas]] (anti-phishing scanner) |
| Roblox game | [[Security Code Review Checklist - Apps That Hold Secrets]] (Roblox row) | [[Other Security and Privacy App Ideas]] (remote validator), [[Secure Auto-Update and Supply-Chain Safety]] (backdoored free models), [[Common Roblox Exploits and How to Stop Them]] |
| Web app / SaaS | [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] (NIST rules, backup codes, passkeys) | [[Breach Checking with HIBP k-Anonymity]] (sign-up check), [[TOTP Authenticator Build Guide]] (2FA), [[Hardware Key Unlock]] (admin step-up), [[Crypto Libraries - Don't Roll Your Own]] (password hashing parameters), [[Server Sync Design for End-to-End Encrypted Apps]] (row-level security) |
| Mobile app | [[Mobile and macOS Client Hardening]] (keystores, Expo/Flutter pitfalls) | [[Accessibility and UX of Security Apps]] (mobile code list), [[Secure Clipboard and Auto-Clear]] |
| Browser extension | [[Browser Extension Autofill and Pitfalls]] (secure-by-default rules, validated messaging) | [[Selling a Security App]] (paid extension), [[Breach Checking with HIBP k-Anonymity]] |
| Desktop tool / CLI | [[Secure Auto-Update and Supply-Chain Safety]] | [[Mobile and macOS Client Hardening]] (DPAPI/Keychain table), [[Fuzzing the Vault Parser]] (Go/Rust/Python fuzzing) |

## Reference Library pointers

| For | Open |
|---|---|
| Repos to study (authenticators, encryptors, password managers; licences first: many are GPL/AGPL) | [[Reference Repos - Security and Password Apps]] |
| Password-manager and auth breaches 2022-2026 (LastPass, Norton, KeePass/Bitwarden CVEs, Bitwarden CLI npm, Dashlane, Klue, mSecure, Okta, Authy) | [[Postmortems - Security Breaches in Password Managers and Auth]] |
| Update-channel and package-registry incidents (Notepad++, 3CX, CrowdStrike, Shai-Hulud, TanStack) | [[Postmortems - Supply Chain and Update Failures]] |
| RFC 9106, 5869, 8439, 6238/4226, 9807, WebAuthn L3, NIST SP 800-63-4, FIPS 203-205, SLSA | [[Standards, RFCs and Specs Every App Developer Meets]] |
| 1Password 2SKD/SRP, Bitwarden zero-knowledge, Signal post-quantum | [[Architecture Case Studies - Desktop, Editors and Security Apps]] |
| Tray, installer and update-framework repos | [[Reference Repos - Windows Desktop Apps]] |
| Everything else in the library | [[Reference Library MOC]] |

## Quick facts (as of 2026-11-28; rows marked * re-checked 2026-12-01)

| Topic | Fact | Note |
|---|---|---|
| Argon2id floor (OWASP)* | 19 MiB, t = 2, p = 1 (alternatives 46 MiB/t1, 12 MiB/t3, 9 MiB/t4, 7 MiB/t5); PBKDF2-SHA256 600,000 | [[Crypto Libraries - Don't Roll Your Own]] |
| libsodium* | 1.0.22 current (adds PQ KEM, SHA-3); 1.0.21 fixed an Ed25519 point-validation bug | [[Crypto Libraries - Don't Roll Your Own]] |
| PMV example format default | 64 MiB, t = 3, p = 1 (NSec) | [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] |
| NIST password rule (any password-unlocked app) | ≥ 15 chars single-factor, no composition rules, blocklist | [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] |
| GCM random-nonce budget | ≤ 2^32 encryptions per key | [[Password Manager Architecture]] |
| CXF / CXP | Proposed Standard (+ errata 2026-03-09) / Working Draft | [[Vault Formats and Import-Export]] |
| Windows passkey plugins | GA Nov 2025 (1Password, Bitwarden first) | [[Browser Extension Autofill and Pitfalls]] |
| .NET 10 PQC | `MLKem` etc., Windows CNG PQC / OpenSSL 3.5+, not macOS | [[Post-Quantum Crypto for App Developers]] |
| EU CRA | Reporting from 2026-09-11; main duties 2027-12-11 | [[Selling a Security App]] |
| OPAQUE | RFC 9807, Informational (CFRG), July 2025 | [[Server Sync Design for End-to-End Encrypted Apps]] |
| Yubico .NET SDK | `Yubico.YubiKey` 1.17.3 (2026-08-24) | [[Hardware Key Unlock]] |

## Still unverified (as of 2026-11-28; additions 2026-12-01)

- Code added on 2026-12-01 (TypeScript, Go, Python, Kotlin, Swift, Rust, SQL examples) has not been compiled or run; library option names (SimpleWebAuthn, expo-secure-store, hash-wasm, pyrage, Tauri updater, discord.js) are marked per note.
- libsodium 1.0.22 post-quantum KEM details; WebCrypto X25519/Ed25519 browser versions; store policy wording (Apple 5.4, Google Play VPN/Accessibility, Chrome Web Store).

- Whether Windows Hello `RequestSignAsync` signatures are deterministic (RSA-PSS is normally randomised; KeePassXC relies on repeatable signatures). Self-test at enrolment. Semantics of `RequestDeriveSharedSecretAsync`.
- Bitwarden's newer cipher type (an earlier note said "XAES-GCM"; corrected to "unverified, possibly XChaCha20-Poly1305").
- Google Authenticator migration protobuf fields and enums (community reconstruction only).
- Velopack's package-hash algorithm and any signature checks (docs mention only size/hash verification).
- Several .NET 10 `MLKem` method names, NSec export-policy names and NSec sealing APIs used in sketches. (Update 2026-11-28: the `MLKem` members `Encapsulate`, `Decapsulate`, `ImportEncapsulationKey`, `ImportPrivateSeed` and `ImportFromPem` are now confirmed; NSec names remain unverified.)
- Worked-example code added on 2026-11-28 has not been compiled or run; each block is labelled.
- Non-Windows clipboard marker names; most CSV export headers other than Bitwarden's.
- CRA classification details for your product; pricing figures from third-party sites; HIBP plan prices.
- Audit firm day rates and price ranges; Yubico SDK property paths for FIDO2 credential ids; Windows Hello PRF via the Feb 2026 update; webauthn.dll hmac-secret struct versions; OPAQUE library status for .NET; iOS AutoFill memory limits.

## Remaining gaps (not yet written)

- None of the five gaps listed on 2026-11-27 remain; all were filled on 2026-11-28. On 2026-12-01 four new app-type notes were added (E2EE messaging, encrypted backup, metadata scrubber, DNS blocker); the messaging and backup notes also cover encrypted attachments and large-file chunking. Later on 2026-12-01 the self-hosted deployment and parental-control gaps were filled, plus developer secrets and file-integrity/ransomware notes. Still open: a family-plan billing + key-management walkthrough; possible next notes: a VPN/WireGuard client build guide, an anti-phishing browser extension build guide, an SSH/agent key manager.

## Related

- [[App Security Basics]]
- [[Choosing an App Stack]]
- [[Monetisation and Payments]]
- [[App Building Hub]]
- [[Note Standard - AI Reference Format]]
