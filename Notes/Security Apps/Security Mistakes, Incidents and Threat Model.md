---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, security, threat-model, incidents]
source: claude-chat
cssclasses: [sec-security]
type: reference
summary: "Security-app incidents and research to learn from (LastPass 2022 and the 2025 ICO fine, Authy 2024, DOM clickjacking 2025, the 2026 ETH Zurich malicious-server study), common indie mistakes, filled-in STRIDE threat models for an offline-first vault app and a file encryptor, a pre-release checklist and an incident plan with EU CRA timelines."
use-when: ["writing the threat model for an authenticator, file encryptor, encrypted notes app, password manager or any secrets app", "explaining what your app does and doesn't protect against", "preparing a pre-release security checklist", "writing an incident response plan with CRA reporting deadlines", "learning from real authenticator and password-manager breaches"]
stack: [windows, csharp, dotnet]
level: intermediate
---

# Security Mistakes, Incidents and Threat Model

Real failures to learn from, a pre-release checklist, filled-in threat models for two kinds of security app (an offline-first Windows vault app, shown as a password manager, and a desktop file encryptor in the worked example), and a small-team incident plan. Most public incidents involve password managers and authenticators because they are the biggest targets, but the lessons apply to any app that holds secrets.

> [!summary] TL;DR
> - **LastPass 2022**: a compromised developer laptop led to stolen source code and encrypted vault backups; URLs were unencrypted and old accounts had low PBKDF2 counts. The UK ICO fined LastPass **£1.2 million** on 2025-12-11 (up to 1.6 million UK users affected).
> - **ETH Zurich / USI 2026**: with a *malicious* server, 25 attacks across Bitwarden (12), LastPass (7) and Dashlane (6), mainly via key escrow/recovery, legacy-crypto downgrades and unauthenticated structure. "Zero-knowledge" must hold against an active server.
> - **Authy 2024**: an unauthenticated endpoint enabled phone-number enumeration; the desktop app shutdown stranded users. **DOM clickjacking 2025**: injected autofill UI can be hidden by the page.
> - Most breaches start operationally (stolen dev credentials, open endpoints); **crypto design decides the blast radius**.
> - Write the threat model (including what you *don't* defend), run the checklist before every release, and have an incident plan with the CRA 24 h / 72 h / 14-day clocks (reporting duties from 2026-09-11).

## Use this note when

- You're starting a security app and need a threat model to copy.
- You're writing your security page, SECURITY.md or incident plan.
- You want concrete incidents to justify design decisions.

Read instead:
- Library picks: [[Crypto Libraries - Don't Roll Your Own]].
- Line-by-line review: [[Security Code Review Checklist - Apps That Hold Secrets]].
- Update-channel threats: [[Secure Auto-Update and Supply-Chain Safety]].
- Sharing/recovery design against a hostile server: [[Secure Sharing and Emergency Access]].

## Incidents and lessons

### LastPass 2022
What happened (LastPass notice Dec 2022 + later reporting):
- Aug 2022: a developer account was compromised, and source code and technical information were stolen.
- Attackers used that information to target another employee and get into cloud backup storage. This is widely reported as a DevOps engineer's home computer; that detail has not been checked here against the primary statement. They studied AWS logs to learn where keys lived.
- They copied **backups of customer vaults**. Usernames and passwords were encrypted, but **website URLs were not**.
- Master passwords were protected by PBKDF2 (100,100 iterations by default; older accounts reportedly lower, unverified here).
- Later reporting (Proton, March 2025 update) links a series of crypto thefts to cracked LastPass vaults. LastPass has not confirmed that attribution.
- **Regulator outcome:** the UK Information Commissioner's Office announced a **£1.2 million** fine on 2025-12-11 (the penalty notice is reported as dated 2025-11-20). Its summary: an attacker compromised a LastPass software developer's laptop, downloaded 14 source-code repositories and an encrypted copy of the key protecting backups of the production database; up to 1.6 million UK users were affected; the ICO said the attacker could not decrypt the encrypted passwords. The ICO first proposed £2.6 million and reduced it by 30% for remedial steps. The ICO's reason: LastPass "failed to implement sufficiently robust technical and security measures".
- So the "home computer of a DevOps engineer" detail in press reports lines up with the ICO's "developer's laptop" wording; treat the exact job title as unverified.

Lessons for you:

| Mistake | Fix |
|---|---|
| Unencrypted metadata (URLs) | Encrypt everything except what the server truly needs |
| Weak/old KDF settings on existing accounts | Auto-upgrade the KDF on the next unlock and enforce a minimum (Bitwarden now forces ≥600k PBKDF2) |
| Vault crackable with only the master password | Add a device/Secret Key (1Password 2SKD) |
| Backups had weaker controls than production | Same encryption and access rules for backups |
| One engineer's machine = keys to the kingdom | Least privilege, hardware keys, separate admin devices |

### Authy / Twilio 2024
- An **unauthenticated API endpoint** let attackers check whether phone numbers had Authy accounts. ShinyHunters claimed 33 million numbers (count unverified). The risk is targeted phishing and SIM-swap.
- Authy's desktop apps were end-of-lifed in 2024 (users forcibly logged out), stranding people who relied on them.
- Lessons: rate-limit and authenticate **every** endpoint, avoid enumeration ("does this account exist?") responses, don't collect phone numbers unless needed, and always give users an **export** so a product change doesn't trap them.

### DOM-based extension clickjacking 2025
Covered in [[Browser Extension Autofill and Pitfalls]]. Even the biggest vendors shipped injectable UI that a page could hide. Lesson: assume the web page is hostile to *your* UI, not just to your data.

### ETH Zurich / USI malicious-server study 2026

- *Zero Knowledge (About) Encryption: A Comparative Security Analysis of Three Cloud-based Password Managers* (Scarlata et al.; IACR ePrint 2026/058; USENIX Security 2026), publicised in February 2026.
- Threat model: the **server is fully malicious** (it can send any data to clients), which is exactly what a breach of the vendor's infrastructure, a rogue insider or a compelled vendor looks like.
- Results: 25 attacks — 12 Bitwarden, 7 LastPass, 6 Dashlane — ranging from integrity violations of targeted vaults to compromise of all vaults in an organisation; most allowed password recovery. 1Password was also analysed; its item-level encryption and sharing issues were treated by the vendor as known architectural limitations.
- Attack groups: abusing **key escrow / account recovery** (Bitwarden, LastPass), forcing **downgrades to legacy cryptography** kept for backward compatibility (Bitwarden, Dashlane), and weaknesses in **sharing and item-level** protection.
- Vendor responses: Bitwarden said all reported issues were resolved; Dashlane said a fix shipped on 2025-11-05 (extension 6.2544.1) and argued exploitation needs full server compromise plus a very capable attacker; LastPass said its severity assessment may not fully align with the researchers'.

Lessons for you:

| Finding type | Fix in your design |
|---|---|
| Recovery/escrow keys usable by the server or org without the user noticing | Recovery only via keys the user holds (printed recovery key) or explicit, visible, user-approved grants; log and notify |
| Old formats accepted forever | Per-vault minimum version, authenticated; refuse downgrades |
| Server-supplied public keys trusted blindly | Fingerprints / safety numbers, signed membership changes |
| Encrypted fields not bound to their item | AD = vault id ‖ item id ‖ field name ‖ version |

### 2026 incidents worth adding to your model

Full entries with sources are in [[Postmortems - Security Breaches in Password Managers and Auth]]; the threat-model lesson of each:

| Incident (2026) | What happened | Row it adds to your threat model |
|---|---|---|
| Bitwarden CLI on npm, 2026-04-22 | `@bitwarden/cli@2026.4.0` shipped a credential-stealing preinstall hook for about 93 minutes after a CI compromise via a GitHub Action; vaults and other apps unaffected | Every distribution channel (CLI, extension, package) is an entry point with its own pipeline; STRIDE "Elevation" row for each |
| Dashlane, 2026-05-31 to 06-04 | Brute force of the device-registration flow; fewer than 20 encrypted vaults downloaded | Device registration and any short code are authentication; rate-limit per code, account and globally; no vault download before full approval |
| LastPass via Klue, June 2026 | Customer contact/support data exposed through a connected marketing-intelligence vendor | Third-party SaaS connected to customer data is part of your attack surface; expect phishing after any contact-data leak |
| mSecure cloud, 2026-11 | Encrypted cloud database taken; users told to change passwords and re-enrol 2FA | Plan the "rotate everything" journey and publish your KDF/crypto design before an incident |

Common thread: none of these broke the vault cryptography directly. They hit the edges (CI, account flows, vendors), and the crypto design decided how bad the outcome was.

### Pattern across incidents

| Root cause | LastPass | Authy | Clickjacking | ETH Zurich findings |
|---|---|---|---|---|
| Operational / account security | ✔ | | | |
| API design (enumeration) | | ✔ | | |
| UI trust boundary | | | ✔ | |
| Crypto design decided the blast radius | ✔ (URLs plain, PBKDF2 low) | | | ✔ (escrow, downgrade, unauthenticated keys) |
| Lock-in made the impact worse | | ✔ (desktop shutdown) | | |
| Regulator / legal consequence | ✔ (ICO £1.2M) | | | |

## Common mistakes in indie security apps

- Encrypting with the password-derived key directly: you can't change the password without re-encrypting, and it is weak if the KDF is fast.
- SHA-256(password) as a "KDF". Use Argon2id.
- A fixed or reused IV/nonce; AES-CBC without a MAC; ECB.
- `System.Random` for key, recovery-code or password generation.
- Logging secrets: debug logs, crash reports, analytics, exception messages with field values, and **C# `record` `ToString()`**.
- Plaintext temp files during save or export; no atomic write, so a crash corrupts the vault.
- An auto-updater over HTTP, or unsigned updates. An update channel is a remote-code-execution channel.
- No rate limit or lockout on a quick-unlock PIN.
- Secrets in `string`s lingering in memory; the whole vault decrypted at startup and kept.
- A clipboard that's never cleared, or cleared while the user had copied something else.
- A "forgot password" flow that secretly means the developer can decrypt (journals, file vaults and password managers alike). That breaks zero-knowledge claims and is a legal and marketing problem.
- Trusting KDF parameters from the file without bounds, which allows memory-exhaustion DoS or silently weakened files.
- XML import with DTDs enabled (XXE / billion laughs).
- A Hello/DPAPI quick-unlock blob that survives a password change.

## Threat model: offline-first Windows vault app, shown as a password manager (filled in)

The same tables fit an encrypted journal or an authenticator by swapping the item types; the worked example below redoes the method for a file encryptor.

### Data flow and trust boundaries

```mermaid
flowchart LR
    subgraph TB1 [Trust boundary: user session]
      U[User] --> UI[Desktop app UI]
      UI --> Core[Crypto core + vault in RAM]
      Core --> CB[Clipboard]
      Core --> AT[Auto-type]
      Core <--> Pipe[Named pipe]
    end
    subgraph TB2 [Browser process]
      Ext[Extension SW] <--> Host[Native host exe]
    end
    subgraph TB3 [Disk / cloud]
      F[(vault.pmv)]
      B[(backups)]
      Q[(quick-unlock blob, DPAPI)]
    end
    subgraph TB4 [Internet]
      Upd[Update host]
      HIBP[HIBP range API]
    end
    Pipe <--> Host
    Core <--> F
    Core --> B
    Core <--> Q
    F <--> Cloud[(OneDrive/Dropbox)]
    Core --> Upd
    Core --> HIBP
```

### Assets
Master password, vault key, recovery key, decrypted items, TOTP seeds, passkey private keys, backups, the pairing key, the update-signing key (yours!).

### Actors

| Actor | Capability | In scope? |
|---|---|---|
| Thief with stolen laptop (powered off) | Disk image | Yes |
| Attacker with a copy of the synced vault / cloud breach | Offline cracking | Yes |
| Malicious website | JS in page, iframes, overlays | Yes (extension) |
| Network attacker | MITM on Wi-Fi | Yes (updates, breach check) |
| Other local user on the same PC | Separate Windows account | Yes (ACLs, DPAPI scope) |
| Malware running as the user | Read memory, keylog, call DPAPI | **Partly**: say so honestly |
| Admin/kernel malware, hardware keylogger | Everything | No, documented |
| You / your update host | Ship code | Yes: signed manifests, offline key |
| Malicious or compromised sync storage (cloud folder provider, or your server in v2) | Serve old, modified or swapped files/blobs; substitute public keys | Yes: authenticated header, revision tracking, downgrade refusal, key fingerprints |

### STRIDE per entry point

| Entry point | Spoofing | Tampering | Repudiation | Info disclosure | DoS | Elevation |
|---|---|---|---|---|---|---|
| Vault file | Fake vault file in the sync folder → `vault_id` check | Header/body edits → AEAD with header as AD | n/a (single user) | Offline cracking → Argon2id + optional Secret Key | Huge KDF params → bounds | Parser bugs → fuzzing, bounds |
| Sync folder copies | Conflicted copy from another vault → id check | Rollback to old revision → revision tracking + warning | | | Sync lock → retry/backoff | |
| Browser extension channel | Rogue process pairs → comparison code | Message replay → counter in AD | Log pairings (no secrets) | Fill on wrong origin → exact-host + frame origin | Message floods → size and rate caps | Host exe hijack → signed host, per-user install path |
| Clipboard | | | | History/cloud sync → exclusion formats; timed clear | | |
| Auto-type | Wrong target window → title match | | | Types into an attacker window → focus checks | | UIPI blocks typing into elevated windows |
| Quick unlock (Hello/DPAPI) | | Old blob after password change → invalidate | | DPAPI usable by same-user malware → documented | Lockout after failures | |
| Import parsers | | | | | Zip/XML bombs → caps | XXE, deserialization → safe parsers |
| Auto-update | Fake update → Ed25519 signature | Package swap → hash in signed manifest | Changelog | | Freeze → manifest expiry | Malicious update = RCE → offline signing key |
| Breach check | | | | Password leak → k-anonymity, opt-in | Offline → "not checked" | |

### Attack tree: "read Alice's passwords"

```mermaid
flowchart TD
    G[Read Alice's passwords] --> A[Get the vault file + crack it]
    G --> B[Get the vault key from a live session]
    G --> C[Trick autofill]
    G --> D[Ship malicious update]
    A --> A1[Steal laptop / cloud account] --> A2[Offline guessing vs Argon2id]
    A2 --> A3[Weak master password?  -> mitigate: 15+ chars, passphrase, Secret Key]
    B --> B1[Malware as user while unlocked -> partly out of scope]
    B --> B2[Walk-up to unlocked PC -> auto-lock, re-auth for export]
    C --> C1[Subdomain harvesting -> exact host default]
    C --> C2[Clickjacking -> visibility checks, browser UI confirm]
    D --> D1[Compromise CI / host -> signed manifest with offline key]
```

### Assumptions (publish these)
- The OS is not compromised while the vault is unlocked.
- The user's master password has at least about 50 bits of entropy (e.g. 4 random words), or a Secret Key is used.
- BitLocker or device encryption protects the page file and hibernation file.
- The user keeps the recovery key offline.

## Pre-release security checklist

**Crypto**
- [ ] Argon2id (or PBKDF2 ≥600k) with params in the header, bounds-checked; upgrade path tested
- [ ] Random vault key wrapped by the KEK; AEAD with unique nonces + associated data
- [ ] Vetted library only; no custom primitives; RFC vectors in CI
- [ ] CSPRNG everywhere

**Data at rest**
- [ ] All fields, including titles and URLs, encrypted
- [ ] Atomic save, verify-before-replace, encrypted rolling backups
- [ ] No plaintext temp or export files left behind (warn on export)

**Runtime**
- [ ] Auto-lock on idle, session lock, user switch and sleep
- [ ] Clipboard exclusion formats + timed clear
- [ ] Screen capture blocked on secret views (best effort)
- [ ] Secrets zeroed; no secrets in logs or crash dumps (canary test)

**Network / sync**
- [ ] TLS only; no key material ever sent
- [ ] Auth endpoints (if any) rate-limited, no account enumeration
- [ ] Breach check uses k-anonymity, opt-in

**Distribution**
- [ ] Code-signed and timestamped binaries and installer
- [ ] Signed update manifest verified before install; rollback and expiry checks
- [ ] Dependency scanning (`dotnet list package --vulnerable --include-transitive` / `cargo audit`), lock files, locked-mode CI
- [ ] SECURITY.md with contact + disclosure policy (see [[Selling a Security App]])

## Incident response plan (small team)

Write this **before** launch. Keep it in a private repo or a doc.

1. **Intake:** a security@ address plus a `security.txt` contact. Acknowledge within 2 business days.
2. **Triage (same day):** reproduce it, rate severity (critical = decrypted user data, keys or the unlock password exposed), and decide whether it is actively exploited.
3. **EU CRA clock:** if you sell in the EU and a vulnerability is **actively exploited** (or there's a severe incident), the Cyber Resilience Act's reporting duties apply from **11 Sept 2026**. You must send an early warning within **24 h**, a notification within **72 h**, and a final report within **14 days** of a fix becoming available (one month for severe incidents), via the ENISA single reporting platform. Password managers are reportedly an Annex III "important" Class I product (law-firm and vendor commentary; check the regulation text for your case).
4. **Fix:** patch, add a regression test, release through the signed update channel, and mark it as a security update.
5. **Tell users:** a plain-language advisory covering what was affected, who, what to do (update; rotate passwords, keys or 2FA seeds if user data may have leaked), and the timeline. Credit the reporter.
6. **Post-mortem:** root cause, why the checklist missed it, and a checklist update.

Template advisory headings: Summary · Affected versions · Severity · Impact · Fixed in · What you should do · Timeline · Credit.

## Decision guide: how much threat modelling?

| Your app | Minimum |
|---|---|
| Offline vault, single user | This note's tables, published "what we protect against" page |
| Adds file-based sync | + rollback / conflicting-copy rows, revision tracking |
| Adds your own server | + malicious-server analysis (ETH Zurich classes), auth endpoint review, GDPR breach plan |
| Adds sharing / orgs | + public-key authentication, escrow review, external audit before launch |
| Sells in the EU | + CRA vulnerability handling and reporting process |

## Worked example

The filled-in model above is for a password manager. To show the method transfers, here it is applied to a different small security product: **a desktop file encryptor** (encrypt a file or folder to a password or to recipients' public keys, similar in spirit to age; see [[Other Security and Privacy App Ideas]]). Then two of its mitigations are turned into tests so the threat model can't silently drift from the code.

**Step 1 - assets and actors.** Assets: plaintext files, the password, recipients' private keys, the encrypted output. Actors in scope: someone who obtains the encrypted file (email, USB, cloud), a sender who receives a tampered file, a malicious "encrypted" file crafted to crash or exploit the app, a network attacker on the update path. Out of scope (documented): malware running as the user while files are decrypted.

**Step 2 - STRIDE on the two main entry points.**

| Entry point | Threat | Mitigation |
|---|---|---|
| Encrypted file (input) | Tampering: chunks reordered, truncated or swapped between files | Chunked AEAD with a counter and a last-chunk flag in the nonce (age STREAM style); file key bound to a header MAC |
| Encrypted file (input) | DoS / parser bugs: huge header, absurd KDF params | Header ≤ 64 KiB, KDF bounds before work, fuzzed parser ([[Fuzzing the Vault Parser]] pattern) |
| Password recipient | Info disclosure: offline guessing | Argon2id with bounded, stored params; passphrase generator in the UI |
| Plaintext output | Info disclosure: temp files, thumbnails, "Recent" list | Decrypt to a user-chosen path only, no temp copies, no `SHAddToRecentDocs` for decrypted files |
| Logs and crash reports | Info disclosure: file names and paths | Log ids and sizes only; canary test (step 3) |
| Update | Elevation: malicious update | Signed manifest with offline key ([[Secure Auto-Update and Supply-Chain Safety]]) |

**Step 3 - turn two mitigations into tests.**

Not run — check before use.
```csharp
public class ThreatModelTests
{
    const string Canary = "CANARY-7f3a-not-a-real-secret";

    [Fact] // "Logs and crash reports: no file names, paths or passwords"
    public void Encrypt_decrypt_never_logs_the_canary()
    {
        var log = new InMemoryLogger();                          // your ILogger test sink
        var app = new FileEncryptor(log);
        var dir = Directory.CreateTempSubdirectory();
        var input = Path.Combine(dir.FullName, Canary + ".txt");
        File.WriteAllText(input, Canary);
        var enc = app.EncryptWithPassword(input, password: Canary);
        app.DecryptWithPassword(enc, Path.Combine(dir.FullName, "out.txt"), password: Canary);
        Assert.DoesNotContain(log.Lines, l => l.Contains(Canary, StringComparison.Ordinal));
    }

    [Fact] // "Encrypted file: truncation is detected"
    public void Truncated_file_is_rejected_not_partially_decrypted()
    {
        var app = new FileEncryptor(new InMemoryLogger());
        var dir = Directory.CreateTempSubdirectory();
        var input = Path.Combine(dir.FullName, "big.bin");
        File.WriteAllBytes(input, RandomNumberGenerator.GetBytes(3 * 64 * 1024 + 17));   // > 3 chunks
        var enc = app.EncryptWithPassword(input, "test-only-password");
        var bytes = File.ReadAllBytes(enc);
        File.WriteAllBytes(enc, bytes[..^(64 * 1024)]);                                  // drop the last chunk
        var output = Path.Combine(dir.FullName, "out.bin");
        Assert.Throws<InvalidDataException>(() => app.DecryptWithPassword(enc, output, "test-only-password"));
        Assert.False(File.Exists(output), "no partial plaintext may be left behind");
    }
}
```

The second test also checks a design rule that often slips: decrypt to a temporary name in the destination folder and rename only after the final chunk authenticates, so a failure leaves nothing behind.

**Step 4 - publish the short version.** "Protects files you share or store from anyone who gets the encrypted copy, as long as your passphrase is strong. Detects any change to an encrypted file. Does not protect files while they are decrypted on a PC that has malware." That sentence and the STRIDE table go on the product's security page.

## Threat-model starters for other app types

Security apps are not the only things that hold secrets. These one-table starters give any project a threat model in ten minutes; expand the rows that apply.

| App type | Top assets | Most likely attackers | Top 5 threats → mitigation |
|---|---|---|---|
| **Mobile authenticator** | TOTP seeds, backup file, unlock PIN | Phone thief, cloud-backup breach, malicious QR | Seeds in OS backup → exclude from backup or encrypt; screenshot of codes → `FLAG_SECURE`/snapshot hiding; malicious `otpauth` → fuzzed parser; PIN brute force → Keystore/Secure Enclave-bound key with attempt limits; lock-in → documented export |
| **Browser extension** (any kind) | User data on pages, extension storage, publishing account | Hostile web pages, store-account takeover, malicious update | Page scripts tamper with content-script DOM → never trust page data, use isolated worlds; message spoofing → validate `sender`; over-broad permissions → minimum host permissions; publishing account phished → hardware-key 2FA; remote code → none (MV3) |
| **Web app / SaaS** | Sessions, user data, API keys, payment webhooks | Credential stuffing, XSS/CSRF, insider, dependency compromise | Stuffing → rate limits, breach check, passkeys; XSS → CSP, output encoding; CSRF → SameSite cookies + tokens; IDOR → per-object authorisation checks; webhook forgery → verify signatures with constant-time compare |
| **Discord bot** | Bot token, guild data, database, admin commands | Token leak via repo/logs, malicious server members, raid bots | Token in repo → secret scanning + env secrets; privilege abuse → least-privilege intents and permissions; any member triggering admin actions → per-interaction permission checks; mass mention abuse → `allowedMentions`; command spam → per-user rate limits |
| **Roblox game** | Player data (DataStores), currency, purchases, admin tools | Exploiters running client scripts, backdoored free models, social engineering | Client-trusted remotes → server validation; duplicated purchases → idempotent `ProcessReceipt`; backdoors → no untrusted models, scan for `require(<id>)`; admin panel abuse → server-side allow-list by `UserId`; data loss → session locking and retries |
| **Desktop utility (non-security)** | Settings, tokens for connected services, update channel | Malware as user, update hijack | Tokens in plain JSON → DPAPI/Keychain; unsigned updates → signed manifest; elevation → per-user install |

## Worked example 2: threat model for a Discord moderation bot

A different project: a moderation bot (warnings, timeouts, a ticket system, an audit log in a database). See [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Discord Bot Architecture and Scaling]].

**Assets:** bot token; database (warnings, tickets with personal details); ability to ban/time out members; webhook URLs.
**Actors in scope:** a malicious member of a server the bot is in; a server admin trying to affect another server's data; someone who finds a leaked token; a compromised npm dependency. **Out of scope (documented):** a compromise of Discord itself; the hosting provider's staff.

| Entry point | Threat | Mitigation | Test |
|---|---|---|---|
| Slash commands | Elevation: member runs `/ban` | `default_member_permissions` on the command **and** a runtime check of `interaction.memberPermissions` | Unit test: member without Ban Members gets an ephemeral refusal |
| Buttons on old messages | Elevation: anyone presses "Approve" on a moderator's message | Check `interaction.user.id` against the stored actor; expire components | Test: different user presses → refused |
| Database queries | Information disclosure across servers | Every query filtered by `guild_id` from the interaction, never from user input | Test: ticket id from guild A requested in guild B → not found |
| Ticket transcripts | Disclosure of personal data | Retention limit (e.g. 90 days), delete on member request, no transcripts in public channels | Scheduled job test |
| Token | Spoofing: attacker runs code as the bot | Token only in the host's secret store; secret scanning; rotate on any doubt | CI fails if a token-shaped string is committed |
| Message content | Tampering: `@everyone` in user-provided text echoed by the bot | `allowedMentions: { parse: [] }` default | Test with `@everyone` input |
| Dependencies | Elevation via malicious package | `npm ci`, lock file review, minimum release age for updates | CI check for new dependencies |

**Published short version:** "The bot stores warnings and tickets for the server they belong to and deletes ticket transcripts after 90 days. Only members with the matching Discord permission can use moderation commands. We never read messages outside channels it is configured for." That sentence is also what Discord's Developer Policy expects you to be able to state (check the current policy).

## Methods and tools

| Method | Use it for | Notes |
|---|---|---|
| **STRIDE** per entry point (this note) | Most apps | Fast; easy to turn into tests |
| **Attack trees** | One high-value goal ("read Alice's vault") | Shows cheapest path for the attacker |
| **LINDDUN** | Privacy threats (linkability, identifiability, detectability…) | Pair with STRIDE for apps holding personal data (GDPR/UK GDPR, US state privacy laws) |
| **PASTA** | Larger teams, risk-centric process | Heavier than a small team needs |
| **OWASP Threat Dragon**, Microsoft Threat Modeling Tool | Drawing data-flow diagrams with STRIDE prompts | Free; Mermaid diagrams in the repo work just as well |
| **Threat modelling manifesto** | Four questions: What are we working on? What can go wrong? What are we going to do about it? Did we do a good enough job? | Good agenda for a 30-minute review |

## Breach and incident notification: UK, EU and US side by side

| Region | Rule | Deadline | Applies when |
|---|---|---|---|
| UK | UK GDPR Art. 33/34 (ICO) | 72 h to the ICO for notifiable personal-data breaches; users "without undue delay" if high risk | Personal data of people in the UK |
| EU | GDPR Art. 33/34 (lead supervisory authority) | Same 72 h / without undue delay | Personal data of people in the EU |
| EU | Cyber Resilience Act Art. 14 | 24 h early warning, 72 h notification, final report (14 days after a fix for vulnerabilities; one month for severe incidents) via ENISA's platform | Products with digital elements on the EU market, from 2026-09-11 |
| EU | NIS2 (if you are an "essential" or "important" entity) | 24 h early warning, 72 h notification, one-month final report | Mostly larger providers; check whether you are in scope |
| US | State breach-notification laws (all 50 states plus DC; deadlines and triggers vary, several set 30-60 days) | Varies by state (**unverified** per state) | Residents' personal information as each state defines it |
| US | FTC Act Section 5 and the FTC Health Breach Notification Rule (health apps) | HBNR: 60 days (**unverified**) | Deceptive security claims; health data |

Keep a one-page matrix like this in the incident plan so nobody has to research law during an incident (not legal advice).

## What great looks like (threat model)

- [ ] Assets, actors (in and out of scope), assumptions and a data-flow diagram exist in the repo and are dated.
- [ ] Every entry point has a STRIDE row; every "Mitigation" cell names code or a setting, not an intention.
- [ ] At least the top mitigations are tests (canary logs, truncation, authorisation, replay).
- [ ] The published short version says what is **not** protected.
- [ ] The model is re-reviewed whenever an entry point is added (server, extension, CLI, bot command, remote event).
- [ ] The incident plan has contacts, the notification matrix, an advisory template and a rehearsal date.

## Common AI mistakes in threat modelling

| Mistake | Fix |
|---|---|
| A generic list ("SQL injection, XSS, DDoS") copied into every project | Start from this app's assets and entry points |
| Claiming protection against malware running as the user | Say "partly" or "no" and explain why |
| Forgetting the developer's own accounts, CI and update host | Add "you / your pipeline" as an actor (LastPass, Bitwarden CLI) |
| Mitigations that are wishes ("validate input") | Name the check, the limit and where it runs |
| No out-of-scope list | Write one; it prevents over-claiming |
| Treating the threat model as a one-time document | Review on every new entry point; link it from the PR template |
| Leaving out privacy threats | Add LINDDUN-style rows for personal data |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Threat model lists only attackers you can beat | List out-of-scope attackers explicitly and publish them |
| "Zero-knowledge" tested only against a passive breach | Ask "what if the server sends me anything?" for every message |
| Backups and CI treated as less sensitive than production | Same controls (LastPass) |
| Incident plan written after the incident | Write it before launch; rehearse once |
| Treating the CRA clock as "after we fix it" | The 24 h early warning starts when you become aware of active exploitation |
| Copying a vendor's design without its server-side controls | Escrow, sharing and recovery depend on server behaviour you may not have |

## Key takeaways

- Most real breaches are operational (stolen developer credentials, open endpoints), but **crypto choices decide how bad it gets**.
- Design "zero-knowledge" against an **active** malicious server (ETH Zurich 2026), not just a database copy.
- Regulators fine password managers for weak operational security (ICO vs LastPass, 2025).
- Encrypt metadata, upgrade KDFs automatically, bounds-check everything from disk, and never allow enumeration.
- Write the threat model down, including what you *don't* protect against, and publish a short version.
- Have an incident plan with the CRA timelines in it before your first EU sale.

## Feature ideas to reuse

- A "KDF too weak - upgrade now" nudge on unlock.
- An exportable, user-readable security report ("what this app protects against").
- The threat-model template and STRIDE table, reused for every future app before writing code.
- An advisory template + security changelog page.

## FAQ

**How long should a threat model be for a small app?**
One page of assets, actors and assumptions, plus a STRIDE row per entry point. Longer is fine; skipping it is the mistake.

**Do I have to defend against malware running as the user?**
Partly at best. Say so in the published model; mitigate what's cheap (auto-lock, short secret lifetimes, clipboard clearing) and don't claim more.

**What changed in 2026 that should be in every password-manager threat model?**
Device-registration brute force (Dashlane), CI and side-artifact compromise (Bitwarden CLI), vendor SaaS leaks (LastPass via Klue) and the malicious-server analysis from ETH Zurich/USI.

**Is "zero-knowledge" a meaningful claim?**
Only if it holds against an active, malicious server, not just a copied database. Check every message the client accepts with "what if the server sent anything here?"

**When does the EU CRA reporting clock start?**
When you become aware of an actively exploited vulnerability or severe incident: 24 h early warning, 72 h notification, final report within 14 days of a fix (one month for severe incidents). Duties apply from 2026-09-11.

**Should the threat model be public?**
A short version, yes: what you protect against, what you don't, and your assumptions. It is a strong trust signal ([[Selling a Security App]]).

**How do I keep the model and the code in sync?**
Turn key mitigations into tests (worked example) and review the model whenever you add an entry point: a sync server, a browser extension, a CLI.

**Does a hobby Discord bot or Roblox game need a threat model?**
A short one, yes: the starter table above takes ten minutes and catches the usual takeover paths (token leaks, client-trusted remotes, unchecked buttons).

**Which notification deadline is the strictest?**
For EU products, the CRA's 24-hour early warning for actively exploited vulnerabilities (from 2026-09-11). For personal-data breaches, 72 hours to the regulator under UK and EU GDPR. US state deadlines vary.

## Unverified / changes fast

- US state breach-notification deadlines and the FTC Health Breach Notification Rule timing; NIS2 scope for small companies.
- Authy enumeration count (33 million) is the attackers' claim.
- LastPass default/older-account PBKDF2 counts and the crypto-theft attribution are from press reporting.
- The ICO penalty-notice date (20 Nov 2025 per Wikipedia vs the 11 Dec 2025 announcement) differs between sources; whether LastPass appealed was not found.
- Per-vendor fix status for the ETH Zurich findings changes as patches ship.
- CRA product classification for your specific app: check the regulation text and get advice.

## Real-world references

- [[Postmortems - Security Breaches in Password Managers and Auth]] - full entries for LastPass (2022, ICO 2025), Norton (2022), KeePass CVEs (2023), Bitwarden CVEs (2023) and CLI npm (2026), Dashlane (2026), LastPass via Klue (2026), mSecure (2026), Okta, Uber, Authy, Storm-0558, Salesloft Drift.
- [[Postmortems - Supply Chain and Update Failures]] - update-channel and CI rows: Notepad++, 3CX, SolarWinds, CrowdStrike, the 2026 npm waves.
- [[Reference Repos - Security and Password Apps]] - Vaultwarden `THREAT_MODEL.md` (a short published threat model to compare with), Bitwarden whitepaper.
- [[Standards, RFCs and Specs Every App Developer Meets]] - OWASP ASVS, NIST SP 800-63-4 and the privacy-law primary texts.
- Scarlata et al., IACR ePrint 2026/058 - https://eprint.iacr.org/2026/058
- Dashlane advisory (2026) - https://support.dashlane.com/hc/en-us/articles/36038764990866-Security-advisory-Brute-force-attack-on-Dashlane-user-accounts
- Bitwarden statement on the CLI incident - https://community.bitwarden.com/t/bitwarden-statement-on-checkmarx-supply-chain-incident/96127

## Sources

Checked 2026-11 unless noted.
- https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/12/password-manager-provider-fined — ICO £1.2M fine, developer laptop, 14 repos, 1.6M UK users
- https://www.theregister.com/2025/12/11/lastpass_ico_fine/ — fine reduced from £2.6M by 30%
- https://eprint.iacr.org/2026/058 — ETH Zurich/USI paper (full version)
- https://www.usenix.org/conference/usenixsecurity26/presentation/scarlata — USENIX Security 2026 listing
- https://thehackernews.com/2026/02/study-uncovers-25-password-recovery.html — attack counts per vendor, attack classes
- https://www.itnews.com.au/news/researchers-find-critical-vulnerabilities-in-cloud-based-password-managers-623661 — vendor responses
- https://blog.lastpass.com/posts/2022/12/notice-of-recent-security-incident
- https://www.sophos.com/en-us/blog/lastpass-finally-admits-they-did-steal-your-password-vaults-after-all
- https://tidbits.com/2022/12/24/lastpass-shares-details-of-connected-security-breaches/
- https://proton.me/blog/es-es/lessons-from-lastpass
- https://www.bleepingcomputer.com/news/security/hackers-abused-api-to-verify-millions-of-authy-mfa-phone-numbers/?web_view=true
- https://www.bleepingcomputer.com/news/security/twilio-kills-off-authy-for-desktop-forcibly-logs-out-all-users/
- https://bitwarden.com/help/kdf-algorithms/
- https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
- https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en
- https://www.dashlane.com/blog/cyber-resilience-act-password-managers
- https://cms.law/en/int/legal-updates/does-the-eu-cyber-resilience-act-apply-to-your-product-scope-definitions-and-the-product-classification-system-explained
- https://www.threatmodelingmanifesto.org/ — the four questions (general knowledge)
- https://linddun.org/ — privacy threat modelling (general knowledge)
- https://ico.org.uk/for-organisations/report-a-breach/ — UK 72-hour breach reporting (general knowledge)

## Related

- [[Security Code Review Checklist - Apps That Hold Secrets]] — turn this model into review items
- [[Secure Auto-Update and Supply-Chain Safety]] — the update and CI rows in detail
- [[Secure Sharing and Emergency Access]] — escrow and public-key authentication
- [[Password Manager Architecture]] — design rules that limit blast radius
- [[Selling a Security App]] — CRA, GDPR and disclosure policy
- [[App Security Basics]] — general app security
- [[Discord Bot Security, Permissions and Abuse Prevention]] — expands worked example 2
- [[Common Roblox Exploits and How to Stop Them]] — the Roblox row in depth
- [[GDPR and Data Protection for Small Apps]] — breach-notification basics
- [[Security Apps MOC]]
