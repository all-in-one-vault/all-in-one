---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [reference-library, postmortems, password-manager, auth, security, mfa, keepass]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Real breaches of password managers and identity systems from 2022 to November 2026 (LastPass 2022 and its 2025 ICO fine, Norton credential stuffing, Okta 2022 and 2023, 1Password's Okta incident, KeePass CVE-2023-32784 and CVE-2023-24055, Bitwarden CVEs and the 2026 CLI npm compromise, Twilio/Authy, Microsoft Storm-0558, Uber MFA fatigue, Salesloft Drift tokens, Dashlane 2026 brute force, LastPass/Klue and mSecure 2026), each with root cause, impact, fix and concrete lessons for building a Windows password manager and its login backend."
use-when: ["designing the vault format, KDF and sync server of a password manager", "building login, MFA, device registration or rate limiting for any app backend", "deciding how to handle secrets in memory and on disk in a C# desktop app", "writing a threat model or incident plan for a security app", "explaining to an AI assistant why a password-manager security rule exists"]
stack: [windows, dotnet, csharp, aspnet-core, oauth, oidc, keepass, bitwarden]
level: advanced
---

# Postmortems - Security Breaches in Password Managers and Auth

Real incidents involving password managers, authenticator apps and identity providers, and what each one means for building a password manager, authenticator or other app that holds secrets, and the login/sync backend behind any app. Each entry has the date, what happened, root cause, impact, detection and fix, **lessons for your apps** (linked to the vault note that shows how), and sources.

The vault already covers LastPass 2022, Authy 2024, the 2025 DOM-clickjacking research and the 2026 ETH Zurich malicious-server study in [[Security Mistakes, Incidents and Threat Model]]. This note goes wider (more incidents, more auth) and ends with a checklist. Where the two overlap, this note focuses on the engineering lessons.

> [!summary] TL;DR
> - **Assume the encrypted vault will be stolen.** LastPass (2022), Dashlane (2026) and mSecure (2026) all lost encrypted vault copies. Safety then depends entirely on the client-side KDF and the master password. Use Argon2id with strong parameters, upgrade old accounts automatically, and encrypt **every** field, including URLs and names. See [[Password Manager Architecture]] and [[Crypto Libraries - Don't Roll Your Own]].
> - **The people and tools around the product get breached, not the crypto.** LastPass (an engineer's home PC), Okta 2023 (a service account saved in a personal browser profile), Uber 2022 (MFA push spam), Twilio 2022 (SMS phishing of staff), Bitwarden CLI 2026 (a CI action). Protect your own dev machine, CI and support tools as if they were the server.
> - **Rate-limit and lock out every guessable step,** including second factors and device registration. Norton (credential stuffing, 2022) and Dashlane (brute-forced device registration, 2026) are the same lesson. See [[API Security Hardening Checklist]].
> - **Secrets leak from memory and config, not just disk.** KeePass CVE-2023-32784 recovered the master password from a memory dump; CVE-2023-24055 abused a writable config file to export the database. See [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
> - **Tokens are passwords.** Okta HAR files, Storm-0558's forged tokens and the Salesloft Drift OAuth theft all turned a stolen token or key into access. Bind sessions, keep tokens short-lived and scoped, scrub them from logs, and validate issuer and audience strictly. See [[Auth Protocols OAuth OIDC JWT and Passkeys]].
> - **Logging decides whether you ever find out.** The US State Department caught Storm-0558 only because it paid for an audit log that most customers didn't have. Okta missed downloads for about 14 days because one view generated a different log event.

## Use this note when

- You are designing the vault format, key derivation, sync server or recovery for a password manager.
- You are building login, MFA, device approval, session handling or rate limits for any backend (licence server, sync server, website).
- You are reviewing how a C# desktop app keeps secrets in memory, in config files, in logs and in crash dumps.
- You need a real example to show an AI coding assistant why a rule exists.

Read instead:
- For the vault design itself: [[Password Manager Architecture]] and [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
- For update and build-pipeline attacks: [[Postmortems - Supply Chain and Update Failures]].
- For outages and data loss: [[Postmortems - Outages, Data Loss and Bad Deploys]].
- For a code review list: [[Security Code Review Checklist - Apps That Hold Secrets]].

## How an AI should use this note

- **Open it before designing or reviewing vault crypto, sync, recovery, login, MFA, sessions, device approval or support tooling,** and before writing any security claim for a product's website.
- **Read Part A for apps that store secrets (password managers, authenticators, encrypted notes) and Part B for any login or token system** (licence server, website accounts, admin access). Then work through the "Checklist distilled from these incidents".
- **Use each entry's "Lessons for your apps" as a requirement with a reason attached,** e.g. "KDF iterations stored per vault and raised on unlock (A1 LastPass)".
- **Check facts against the entry's Sources line.** Entries say what was fetched on 2026-11-28. Ongoing cases (2026 Dashlane, mSecure, Klue) may have new disclosures since; recheck before quoting them to users.
- **Never overstate.** Quote breach numbers and fines only as the source gives them, and keep "unverified" labels.
- **Cite like this:** "Postmortems - Security Breaches, A3 KeePass CVE-2023-32784". In code comments, name the CVE or vendor report.

---

## Part A - Password manager vendors

### A1. LastPass - two linked incidents (2022), ICO fine (2025)

- **Date:** August to October 2022; vault theft disclosed 2022-12-22; technical details 2023-03-01; UK ICO fine announced 2025-12-11.
- **What happened:**
  1. **Incident 1 (August 2022):** an attacker compromised a software engineer's corporate laptop and got into LastPass's development environment, stealing source code and technical documentation.
  2. **Incident 2 (August to October 2022):** using what they learned, the attacker targeted one of only four DevOps engineers who held keys to LastPass's cloud backup storage. They exploited a vulnerable third-party media server program on the engineer's **home computer**, installed a keylogger, captured the engineer's master password after MFA, opened the engineer's LastPass corporate vault, and took the keys to the AWS S3 backups.
- **Root cause:** Keys to production backups were reachable from a personal home machine; a small number of very powerful credentials; backups that held copies of every customer vault.
- **What was stolen:** customer vault backups. Usernames, passwords and notes inside vaults were encrypted, but **website URLs were stored unencrypted**, plus account metadata (names, emails, billing addresses, IP addresses).
- **Why it still hurt:** older accounts had low PBKDF2 iteration counts from earlier defaults, which makes offline cracking of weak master passwords much cheaper. Researchers later linked a series of cryptocurrency thefts to cracked LastPass vaults; one investigator (ZachXBT) tallied about 12.38 million US dollars stolen on 2024-12-16/17 (reported, not confirmed by LastPass).
- **Regulator:** the ICO fined LastPass UK Ltd 1.2 million pounds on 2025-12-11, saying the breach put personal data of up to 1.6 million UK users at risk and that technical and security measures were not strong enough.
- **Detected and fixed:** incident 1 was detected internally in August 2022. LastPass rotated keys and credentials, moved to new infrastructure, raised default iterations and later forced iteration upgrades, and began encrypting URL fields.
- **Lessons for your apps:**
  - **Encrypt every field.** URLs, titles, folder names and tags reveal which banks and exchanges a user has and make targeting easy. Encrypt the whole item blob, not selected fields. See [[Password Manager Architecture]].
  - **Upgrade KDF parameters automatically.** Store the KDF algorithm and parameters with each vault; on unlock, if they're below the current minimum, re-derive and re-encrypt. Use Argon2id. See [[Crypto Libraries - Don't Roll Your Own]] and [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
  - **Backups are part of the threat model.** If the sync server keeps backups, the backup keys need the same protection as production, and must not be reachable from any personal machine. See [[Backups and Disaster Recovery]].
  - **Separate the dev environment from production secrets.** Nothing learned from source code should help reach production keys.
  - **The solo-dev version of "DevOps engineer's home PC" is your own PC.** Keep server and signing credentials in a separate Windows account or a VM, never on an everyday PC with game launchers, mods and media servers. See [[Server Sync Design for End-to-End Encrypted Apps]].
- **Sources:** LastPass, "Notice of Recent Security Incident" (2022-12-22) https://blog.lastpass.com/posts/notice-of-recent-security-incident ; ICO, "Password manager provider fined" (2025-12-11) https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/12/password-manager-provider-fined (confirmed via search 2026-11-28) ; The Register (2025-12-11) https://www.theregister.com/2025/12/11/lastpass_ico_fine/

### A2. Norton Password Manager - credential stuffing (December 2022)

- **Date:** attacks from about 2022-12-01, spike in failed logins on 2022-12-12; customer notices January 2023.
- **What happened:** Attackers used username/password pairs leaked from other sites to log in to Norton accounts. Gen Digital said its own systems weren't breached.
- **Root cause:** Credential stuffing worked because the login endpoint allowed huge numbers of attempts, users reused passwords, and (according to the notice as reported) the Password Manager vault could be opened if the vault password was the same as or similar to the account password.
- **Impact:** Gen Digital said about 925,000 accounts that may have been targeted were secured. The number actually compromised was reported as about 6,450 (**unverified**; from a Vermont Attorney General filing as cited by others). Names, phone numbers, addresses and possibly vault contents were at risk.
- **Detected and fixed:** detected from the failed-login spike; Gen reset passwords and urged 2FA.
- **Lessons for your apps:**
  - **Rate-limit and detect credential stuffing on every login.** Per-account and per-IP limits, exponential backoff, and alerts on failure spikes. See [[API Security Hardening Checklist]].
  - **Check new passwords against known breaches** with the k-anonymity HIBP range API. See [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].
  - **The account password and the vault key must be separate secrets,** or the account password must be derived so that knowing it gives the server (and an attacker) nothing. Zero-knowledge design means a stolen account login alone never opens the vault. See [[Password Manager Architecture]].
  - **Offer phishing-resistant 2FA (passkeys) for the account.** See [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].
- **Sources:** BetaNews (2023-01-16) https://betanews.com/2023/01/16/major-security-breach-exposes-usernames-and-passwords-of-norton-password-manager-customers ; SC Media brief https://www.scworld.com/brief/data-breach-impacts-nortonlifelock

### A3. KeePass - master password recoverable from memory, CVE-2023-32784 (2023)

- **Date:** proof of concept published 2023-05 by researcher "vdohney"; fixed in KeePass 2.54 (released 2023-06).
- **What happened:** In KeePass 2.x before 2.54, the custom password box (`SecureTextBoxEx`) left a string in managed memory for each character typed. From a process memory dump, the page file, the hibernation file or a crash dump, a tool could rebuild the master password, except the first character.
- **Root cause:** .NET strings are immutable and the garbage collector moves and copies them; typing into a WinForms text box created many partial copies that were never wiped.
- **Impact:** Needs local access to memory or dump files (malware, a stolen unencrypted disk, a crash dump sent somewhere). No remote attack.
- **Detected and fixed:** responsible disclosure; KeePass 2.54 changed how the text is set (calling the Windows API directly) and added dummy fragments to confuse leftover strings. Users were advised to restart, and consider deleting the hibernation file and page file, and changing the master password.
- **Lessons for your apps:**
  - **Every UI control that receives a secret is part of your crypto.** WPF `PasswordBox` and WinUI `PasswordBox` keep their own buffers; don't copy `.Password` into strings you keep around. Read the secret once into a `byte[]`/`char[]` you control, derive the key, then wipe the array. See [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
  - **Crash dumps and hibernation are disk.** Turn off full-memory crash dump collection for the vault process, and never upload a dump from the vault process to a crash reporter. See [[Desktop Testing Crash Reporting and CI]].
  - **Test it.** Dump your own process (Task Manager, `procdump -ma`) after unlocking and search for the master password and a known entry. Make this a release check.
- **Sources:** GitHub PoC repo https://github.com/vdohney/keepass-password-dumper ; NVD CVE-2023-32784 https://nvd.nist.gov/vuln/detail/CVE-2023-32784 ; KeePass 2.54 release notes https://keepass.info/news/n230603_2.54.html (not re-fetched 2026-11).

### A4. KeePass - export via config trigger, CVE-2023-24055 (2023)

- **Date:** January 2023.
- **What happened:** A user (or malware) with write access to `KeePass.config.xml` could add a "trigger" that silently exported the open database in plaintext when the user next unlocked it.
- **Root cause:** Powerful automation (triggers) controlled by a config file that wasn't integrity-protected, and an export path that didn't require re-entering the master key.
- **Impact:** Requires local write access. KeePass's author disputed it as a vulnerability, since an attacker with that access can do many other things.
- **Detected and fixed:** KeePass 2.53.1 made export always ask for the current master key; KeePass documents an "enforced configuration" file in the program folder for admins (details from general knowledge; **verify** on keepass.info).
- **Lessons for your apps:**
  - **Config files are attack surface.** Anything that can cause export, auto-type to arbitrary windows, plugin loading or network calls must not be switched on by an unauthenticated user-writable file. Keep those settings *inside* the encrypted vault, or sign/MAC the config with a key derived from the vault key.
  - **Re-authenticate for dangerous actions:** export, showing all passwords, changing the master password, disabling 2FA. See [[Security Code Review Checklist - Apps That Hold Secrets]].
  - **Plugins are code with full access.** If you add a plugin system, treat plugins as untrusted. See [[Plugin and Extension Architectures]].
- **Sources:** NVD CVE-2023-24055 https://nvd.nist.gov/vuln/detail/CVE-2023-24055 ; KeePass 2.53.1 news (2023-01) https://keepass.info/news/n230109_2.53.1.html (not re-fetched).

### A5. Bitwarden - desktop and extension CVEs (2023)

- **What happened (two examples):**
  - **CVE-2023-27706:** per NVD, the Bitwarden Windows desktop app before 2023.4.0 stored the key used for Windows Hello/biometric unlock in Windows Credential Manager, where other unprivileged processes of the same user could read it (**verify** details on NVD).
  - **Autofill in cross-origin iframes (2023):** Flashpoint showed the browser extension could autofill credentials into an embedded iframe from another origin on a page, which a malicious iframe on a trusted site could abuse. Bitwarden added warnings and later changes.
- **Root cause:** convenience features (biometric unlock, autofill) widening who can get at secrets.
- **Lessons for your apps:**
  - **"Quick unlock" keys need their own protection.** A key in Credential Manager or a DPAPI blob is readable by any process running as the user. Bind it to Windows Hello / TPM with user presence, and accept that same-user malware is mostly out of scope, but don't make it a trivial file read. See the quick-unlock decision guide in [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
  - **Autofill must check the exact origin of the frame that receives it,** and should require a click for cross-origin frames. See [[Browser Extensions Build Guide]].
- **Sources:** NVD CVE-2023-27706 https://nvd.nist.gov/vuln/detail/CVE-2023-27706 ; Flashpoint research on Bitwarden iframe autofill (2023-03) (not re-fetched).

### A6. Bitwarden CLI npm package compromised (April 2026)

- **Date:** 2026-04-22, from 17:57 to 19:30 ET (about 93 minutes).
- **What happened:** Version 2026.4.0 of `@bitwarden/cli` on npm contained malicious code (`bw1.js`, run through Bun via a preinstall hook) that stole developer credentials. It was part of the wider campaign Unit 42 calls "Shai-Hulud: The Third Coming", attributed to the TeamPCP group.
- **Root cause:** per Socket and Bitwarden, a compromised GitHub Action (linked to a Checkmarx supply-chain incident) in Bitwarden's CI/CD pipeline let the attacker inject code into the npm release.
- **Impact:** only the CLI npm package. Bitwarden said production systems and vault data were never compromised; browser extensions, desktop apps and other distributions were not affected. Download counts in the hundreds were reported (one reading of the statement gave 334; **unverified**).
- **Detected and fixed:** reported by the community and security vendors; Bitwarden revoked the compromised access, deprecated 2026.4.0 and published 2026.4.1 (a re-release of 2026.3.0). Guidance: uninstall, clear the npm cache, and treat any machine that installed it as a credential exposure.
- **Lessons for your apps:**
  - **A password manager's weakest link can be a side product.** A CLI, browser extension or helper tool published through a different pipeline is just as trusted by users. Every distribution channel needs the same pipeline hardening. See [[Postmortems - Supply Chain and Update Failures]] (Part D) and [[Template - GitHub Actions Release Pipeline for a Windows App]].
  - **Separate release pipelines per artifact,** so a compromise of one doesn't sign or publish the others.
  - **Publish a clear statement fast,** with exact versions, time window and what users must do. Bitwarden's 2-hour window and quick statement limited the damage. See the incident plan in [[Security Mistakes, Incidents and Threat Model]].
- **Sources:** Bitwarden community statement https://community.bitwarden.com/t/bitwarden-statement-on-checkmarx-supply-chain-incident/96127 ; Socket https://socket.dev/blog/bitwarden-cli-compromised ; Unit 42 (updated 2026-07-15) https://unit42.paloaltonetworks.com/monitoring-npm-supply-chain-attacks/ (fetched 2026-11-28)

### A7. Dashlane - brute-forced device registration (May-June 2026)

- **Date:** attack began 2026-05-31; investigation completed 2026-06-04.
- **What happened:** Attackers ran a large brute-force campaign against Dashlane accounts. Dashlane first described it as a 2FA brute force; its later update said the target was the **device registration flow** (the step that adds a new phone or computer to an account). For a small number of accounts they got through and downloaded the encrypted vault.
- **Root cause:** a guessable step in device registration that could be tried enough times to succeed for some accounts (secondary reports said valid 6-digit codes were brute-forced; **unverified**).
- **Impact:** fewer than 20 personal-plan users had encrypted vaults downloaded. Vaults stay encrypted and need the master password, but are now open to offline cracking. Many other users had accounts temporarily locked by automated defences. Dashlane said its internal systems weren't compromised.
- **Detected and fixed:** automated controls locked targeted accounts; Dashlane notified affected users directly and restored locked accounts.
- **Lessons for your apps:**
  - **Every code you send is a password with a tiny keyspace.** A 6-digit code has 1,000,000 values. Limit attempts per code (for example 5), per account per hour, and globally; expire codes in minutes; invalidate on too many failures. See [[API Security Hardening Checklist]] and [[TOTP Authenticator Build Guide]].
  - **Device registration is a login.** Apply the same rate limits, alerts and email notifications ("a new device was added") as password login. See [[Server Sync Design for End-to-End Encrypted Apps]].
  - **Don't hand out the encrypted vault until the device is fully approved,** and log every vault download with device ID.
  - **Lockouts are a denial-of-service tool.** Prefer slowing and challenge (CAPTCHA, email confirmation) over hard locks that attackers can trigger for everyone.
- **Sources:** Dashlane security advisory https://support.dashlane.com/hc/en-us/articles/36038764990866-Security-advisory-Brute-force-attack-on-Dashlane-user-accounts ; TechCrunch (2026-06-02) https://techcrunch.com/2026/06/02/password-manager-dashlane-says-hackers-stole-some-customers-password-vaults/ ; Help Net Security (2026-06-05) https://www.helpnetsecurity.com/2026/06/05/dashlane-brute-force-attack-vaults-customer-accounts/

### A8. LastPass customer data via Klue (June 2026)

- **Date:** disclosed June 2026.
- **What happened:** A breach at Klue, a market-intelligence vendor connected to LastPass's CRM, exposed LastPass customer contact and support information. LastPass said vaults and core infrastructure were not affected. Reporting describes the access path as an OAuth token into the CRM (**unverified** detail). LastPass did not publish a count.
- **Lessons for your apps:**
  - **Every SaaS you connect to your customer list is part of your breach surface.** Keep marketing and CRM tools away from support tickets that contain logs or account details, and grant integrations read-only, minimal scopes.
  - **Contact data from a password manager is a phishing kit.** After any such leak, warn users that phishing will follow and remind them you never ask for the master password.
- **Sources:** BleepingComputer https://bleepingcomputer.com/news/security/lastpass-confirms-data-breach-in-klue-supply-chain-attack ; TechRepublic https://www.techrepublic.com/article/news-lastpass-klue-oauth-token-salesforce-data-exposure/

### A9. mSecure cloud database stolen (November 2026)

- **Date:** customer notice 2026-11-03; reported 2026-11-04.
- **What happened:** mSeven Software told current and former customers it had seen suspicious activity, and support replies said an encrypted database from mSecure Cloud was taken. Only users who synced through mSecure Cloud were affected. Customers were told to change passwords, reset or re-enrol 2FA, and remove existing passkeys.
- **Root cause / impact:** not published as of 2026-11-28; no user count.
- **Lessons for your apps:**
  - **Publish your crypto design before you need it.** When a vault database leaks, users need to know immediately how strong the KDF is and what's encrypted. A public whitepaper (like Bitwarden's or 1Password's) lets them judge the risk. See [[Password Manager Architecture]].
  - **Plan the "rotate everything" user journey.** A breach notice that says "change all your passwords" is only useful if the app helps: a list sorted by importance, links to change pages, and a progress tracker.
- **Sources:** BleepingComputer (2026-11-04) https://bleepingcomputer.com/news/security/msecure-password-manager-hack-prompts-password-reset-warnings (fetched 2026-11-28) ; TechRadar https://techradar.com/pro/security/top-password-manager-msecure-tells-users-to-change-passwords-immediately

---

## Part B - Identity providers, authenticators and auth infrastructure

### B1. Okta and Sitel - Lapsus$ (January 2022)

- **Date:** access in January 2022 (Okta's final report: about 25 minutes of control on 2022-01-21); screenshots posted by Lapsus$ on 2022-03-22.
- **What happened:** Lapsus$ got into the workstation of a support engineer at Sitel, Okta's outsourced support contractor, and posted screenshots of Okta's internal tools.
- **Root cause:** third-party support staff with remote-desktop access to internal tools; slow information flow from the contractor to Okta.
- **Impact:** Okta first said up to 366 customers could be affected; its final investigation (April 2022) found the attacker accessed two customer tenants.
- **Detected and fixed:** Okta saw an attempted MFA reset in January but did not get the forensic report from Sitel for weeks. The public learned from the attacker. Okta ended its relationship with Sitel and brought more support in-house.
- **Lessons for your apps:**
  - **Support tools are admin tools.** If you ever use a helpdesk or VA, their access to user data must be the minimum, logged, and revocable in one click. See [[Admin Back-Office]].
  - **Disclose quickly, even if incomplete.** The damage to trust came mostly from the two-month delay. See the incident plan in [[Security Mistakes, Incidents and Threat Model]].
- **Sources:** Okta, "Okta Concludes its Investigation Into the January 2022 Compromise" (2022-04-19) https://sec.okta.com/articles/2022/04/okta-concludes-its-investigation-january-2022-compromise (not re-fetched).

### B2. Okta support case system - HAR files (September-October 2023)

- **Date:** unauthorised access 2023-09-28 to 2023-10-17; Okta root-cause post 2023-11-03; scope expanded 2023-11-29.
- **What happened:** An attacker used a service account to read support cases. Customers often upload HAR files (browser network recordings) to support cases to debug login problems, and **HAR files contain session cookies and tokens**. The attacker downloaded them and used the tokens to hijack admin sessions at customers.
- **Root cause:** the service account's username and password had been saved into an employee's **personal Google profile in Chrome** on an Okta-managed laptop. The personal account or device was most likely compromised.
- **Impact:** files from 134 customers (under 1%) were accessed; session tokens were used to hijack sessions at 5 customers, including 1Password, BeyondTrust and Cloudflare. On 2023-11-29 Okta said the attacker had also downloaded a report containing names and email addresses of all its customer support system users (from Okta's update; not re-fetched).
- **Detected and fixed:** 1Password reported suspicious activity on 2023-09-29, BeyondTrust on 2023-10-02; BeyondTrust's IP data on 2023-10-13 let Okta tie it to the service account. Okta missed the file downloads for about 14 days because viewing files through a different tab generated a different log event than opening attachments. Fixes: disabled the account, blocked personal Google profiles in Chrome on managed laptops, added monitoring, and released network-location session binding for admin sessions.
- **Lessons for your apps:**
  - **Never ask users for HAR files or logs that contain tokens without scrubbing.** If your support flow collects diagnostics, strip `Authorization`, `Cookie` and `Set-Cookie` headers and any token fields before upload, on the client. See [[Logging and Telemetry for Desktop Apps]].
  - **Bind admin sessions to something.** Re-authenticate when IP/network or device changes, and keep admin sessions short. See [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].
  - **Test that your logging covers every path to the data,** not just the main one. Okta's blind spot was one alternative view.
  - **Service account credentials don't belong in a browser's password store,** let alone a personal one. Store them in a secrets manager, scoped and rotated.
- **Sources:** Okta, "Unauthorized Access to Okta's Support Case Management System: Root Cause and Remediation" (2023-11-03) https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause (fetched 2026-11-28; confirmed dates, 134 customers, 5 hijacked sessions, logging gap, remediation) ; Okta HAR file update https://sec.okta.com/harfiles

### B3. 1Password's part in the Okta 2023 incident

- **Date:** 2023-09-29.
- **What happened:** A 1Password IT team member had shared a HAR file with Okta support. The attacker used the session from it to get into 1Password's Okta tenant with admin rights and tried to act; 1Password's team noticed an unexpected email about an admin action they hadn't requested, investigated and shut it down.
- **Impact:** 1Password said no user data or user-facing systems were accessed.
- **Lessons for your apps:**
  - **Alert on admin actions you didn't take.** Notifications for every admin change ("new admin added", "policy changed", "report exported"), sent to an address the attacker can't silence, caught this.
  - **Your company's identity provider is a vault key.** Use phishing-resistant MFA (passkeys/security keys) for your own admin accounts (GitHub, domain registrar, cloud, signing service).
- **Sources:** 1Password, "Okta Support System incident and 1Password" https://blog.1password.com/okta-incident/ (not re-fetched).

### B4. Uber - MFA fatigue (September 2022)

- **Date:** 2022-09-15.
- **What happened:** An attacker got a contractor's Uber password (Uber said it was likely bought on the dark web after malware on the contractor's personal device), then sent repeated MFA push requests until the contractor accepted one, reportedly helped by a message pretending to be Uber IT. They then reached internal tools including Slack and G Suite. Reporting said the attacker found admin credentials in a script on an internal share (**unverified** in Uber's own statement). Uber linked it to Lapsus$.
- **Root cause:** push-based MFA with no number matching, and powerful credentials stored in scripts.
- **Lessons for your apps:**
  - **Don't build plain "Approve?" push MFA.** If you offer push approval, require number matching or show location and app, rate-limit pushes, and alert on repeated denials. Prefer passkeys. See [[Auth Protocols OAuth OIDC JWT and Passkeys]].
  - **No secrets in scripts or repos.** Use a secrets manager and secret scanning (GitHub push protection). See [[Dependency and Supply-Chain Hygiene]].
- **Sources:** Uber, "Security update" (2022-09) https://www.uber.com/newsroom/security-update/ (not re-fetched).

### B5. Twilio and Authy (2022 and 2024)

- **2022-08:** Twilio employees were phished by SMS with fake login pages; attackers reached internal tools and Twilio said 163 customers' data was accessed, and 93 Authy users had new devices added to their accounts (from Twilio's incident report; not re-fetched).
- **2024-07:** A group (ShinyHunters) posted about 33 million phone numbers tied to Authy accounts. Twilio said an **unauthenticated endpoint** let attackers check which phone numbers had Authy accounts. Twilio secured the endpoint and told users to update to Authy Android 25.1.0 and iOS 26.1.0.
- **Root cause:** an API that confirmed whether a phone number had an account, without authentication or useful rate limits (enumeration).
- **Lessons for your apps:**
  - **Account lookup endpoints must not confirm existence.** Return the same response for "exists" and "doesn't exist" on signup, login, password reset and device lookup, and rate-limit them. See [[API Security Hardening Checklist]].
  - **Phone numbers are identifiers attackers want** for SIM-swap and phishing. Collect them only if needed. See [[GDPR and Data Protection for Small Apps]].
  - **An authenticator app's backup/sync is a high-value target.** If you build TOTP sync, encrypt it end-to-end with a key the server never sees. See [[TOTP Authenticator Build Guide]].
- **Sources:** Twilio Authy security alert (2024-07) https://www.twilio.com/en-us/changelog/Security_Alert_Authy_App_Android_iOS ; Twilio incident report (2022-08) https://www.twilio.com/en-us/blog/august-2022-social-engineering-attack (not re-fetched). See also [[Security Mistakes, Incidents and Threat Model]].

### B6. Microsoft Storm-0558 - stolen signing key, forged tokens (2023)

- **Date:** intrusions from 2023-05-15; detected 2023-06-16; disclosed 2023-07-11; Microsoft key-acquisition post 2023-09-06; US Cyber Safety Review Board (CSRB) report published 2024-04-02.
- **What happened:** A China-based actor used a Microsoft account (MSA, consumer) signing key from 2016 to forge authentication tokens and read Exchange Online and Outlook.com mail of about 25 organisations, including US government officials.
- **Root cause:** (1) A consumer signing key that should have been retired was still valid and had been stolen. (2) A **validation bug**: Exchange accepted tokens for enterprise accounts that were signed with a consumer key. Microsoft's 2023 theory was that the key leaked into a crash dump in 2021 and then reached a compromised engineer's account; the CSRB found Microsoft could not prove this and Microsoft later updated its post to say so. The CSRB called it "a cascade of security failures" and said the intrusion was preventable.
- **Impact:** the CSRB reported about 60,000 emails stolen from the US State Department alone.
- **Detected and fixed:** the State Department spotted unusual `MailItemsAccessed` events in an audit log that was only available with a premium licence. Microsoft revoked the key, fixed validation, moved keys into hardened storage, and made expanded logging available to more customers by default.
- **Lessons for your apps:**
  - **Validate tokens strictly:** check `iss`, `aud`, key ID and that the key is allowed for *that* issuer and tenant. Never accept "any key in my JWKS" for any issuer. See [[Auth Protocols OAuth OIDC JWT and Passkeys]].
  - **Rotate signing keys on a schedule and delete old ones.** Licence-signing and update-signing keys need a documented rotation plan and an inventory. See [[Licence Server and Activation Backend]] and [[Secure Auto-Update and Supply-Chain Safety]].
  - **Crash dumps can contain keys.** Scrub or disable dumps from processes that hold signing material; never move dumps to less-protected environments. See [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
  - **Security logs are not a premium feature.** Log every sensitive data access in your backend by default, for your own sake. See [[Observability Logs Metrics Traces and Uptime]].
- **Sources:** MSRC, "Results of Major Technical Investigations for Storm-0558 Key Acquisition" (2023-09-06, updated 2024-03) https://msrc.microsoft.com/blog/2023/09/results-of-major-technical-investigations-for-storm-0558-key-acquisition/ ; CISA/FBI advisory AA23-193A https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-193a ; CSRB report (2024) https://www.cisa.gov/resources-tools/resources/CSRB-Review-Summer-2023-MEO-Intrusion (not re-fetched).

### B7. Salesloft Drift - stolen OAuth tokens (August 2025)

- **Date:** data theft 2025-08-08 to at least 2025-08-18; Salesloft revoked Drift-Salesforce connections 2025-08-20; Google Threat Intelligence report 2025-08-26; scope widened 2025-08-28.
- **What happened:** A group Google tracks as UNC6395 used OAuth tokens stolen from Salesloft's Drift chat integration to export large amounts of data from hundreds of companies' Salesforce instances, then searched the data for more secrets (AWS keys, Snowflake tokens, passwords). Drift Email tokens were also used to read a very small number of Google Workspace accounts.
- **Root cause:** a third-party integration holding long-lived, broad OAuth tokens to many customers' systems; when the integration was breached, every token was usable.
- **Impact:** hundreds of organisations, including several security vendors, disclosed exposure of support-case data.
- **Detected and fixed:** Salesloft and Salesforce revoked tokens and disabled the integration; Google advised treating every token connected to Drift as compromised.
- **Lessons for your apps:**
  - **Store refresh tokens encrypted, scoped narrowly, and revocable per customer.** If your backend integrates with Discord, Roblox Open Cloud, Stripe or GitHub on users' behalf, your token store is a master key. See [[Auth Protocols OAuth OIDC JWT and Passkeys]] and [[Webhooks Receiving and Sending Reliably]].
  - **Detect bulk export.** Alert when an API client reads far more records than normal.
  - **Never paste secrets into support tickets,** and scan tickets for them, because support data gets exported.
- **Sources:** Google Threat Intelligence, "Widespread Data Theft Targets Salesforce Instances via Salesloft Drift" (2025-08-26) https://cloud.google.com/blog/topics/threat-intelligence/data-theft-salesforce-instances-via-salesloft-drift ; BleepingComputer https://www.bleepingcomputer.com/news/security/salesloft-breached-to-steal-oauth-tokens-for-salesforce-data-theft-attacks

### B8. Research already in the vault (2025-2026)

Two research results are covered in [[Security Mistakes, Incidents and Threat Model]] and shouldn't be repeated in full:
- **DOM-based extension clickjacking (2025):** a page could trick several password manager extensions into autofilling hidden fields. Lesson: autofill only into visible, focused fields after a user action.
- **ETH Zurich / USI malicious-server study (2026):** showed how a malicious or compromised sync server could attack several cloud password managers. Lesson: the client must not trust the server's metadata, KDF parameters or sharing keys without verification.

### B9. CircleCI - stolen SSO session from an engineer's laptop (December 2022 - January 2023)

- **Date:** laptop compromised 2022-12-16; reconnaissance 2022-12-19; data exfiltration 2022-12-22 (last unauthorised production activity); customers told 2023-01-04; incident report 2023-01-12.
- **What happened:** malware on a CircleCI engineer's laptop, which antivirus did not detect, stole a valid **2FA-backed SSO session cookie**. The attacker used it to impersonate the engineer, escalated into a subset of production systems, and took customer environment variables, tokens and keys. They also extracted **encryption keys from a running process**, which could decrypt the stored data.
- **Root cause:** a session cookie is a bearer credential. Once 2FA has been passed, stealing the cookie skips it. Production access was broad enough for one engineer's session to reach customer secrets, and the decryption keys sat in process memory on reachable hosts.
- **Impact:** CircleCI told every customer to rotate all secrets stored in the service (OAuth tokens, project API tokens, SSH keys) and review activity from 2022-12-16 onward. At report time fewer than five customers had reported unauthorised access to third-party systems.
- **Detected and fixed:** CircleCI cut the employee's access, limited production access to a very small group, rotated production hosts, revoked project API tokens and older personal API tokens, rotated GitHub and Bitbucket OAuth tokens, and added MDM-based malware detection, **step-up authentication for production access**, more monitoring, and plans for automatic OAuth token rotation and a move to GitHub Apps.
- **Lessons for your apps:**
  - **MFA protects the login, not the session.** Bind sensitive admin sessions to the device where possible, keep them short-lived, and require re-authentication (step-up) for dangerous actions such as viewing licence keys in bulk or changing payment settings. See [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].
  - **Your dev machine is production's front door.** The signing certificate, store accounts and backend admin should not all be reachable from one everyday browser profile. Use a separate profile or account for admin, and a hardware key ([[Hardware Key Unlock]]).
  - **Keep secrets you hold for users rotatable in one step.** If the licence server stores third-party tokens (payment provider, Discord, Roblox Open Cloud), keep a runbook and code path to revoke and rotate them all.
  - **For a password manager:** this is why the vault key must never live on the server. A stolen server session at the vendor must not be able to decrypt users' vaults.
- **Sources:** CircleCI, "CircleCI Jan 4, 2023 security incident report" (2023-01-12) https://circleci.com/blog/jan-4-2023-incident-report/ (fetched 2026-11-28; confirmed dates, session-cookie theft, key extraction from a running process, customer guidance and fixes).

---

## Patterns across these incidents

| Pattern | Incidents | Control |
|---|---|---|
| Encrypted vault stolen; safety rests on KDF | LastPass, Dashlane, mSecure | Argon2id, auto-upgrade parameters, encrypt every field, strong master-password guidance |
| Privileged human's own device compromised | LastPass, Okta 2023, Uber | Separate admin machine/account, phishing-resistant MFA, no secrets in personal browser profiles |
| Guessable step not rate-limited | Norton, Dashlane, Authy | Per-account and per-IP limits, attempt caps per code, uniform responses |
| Tokens and keys treated as less sensitive than passwords | Okta HAR files, Storm-0558, Salesloft Drift | Short-lived, bound, scoped tokens; strict validation; scrub from logs and tickets |
| Secrets in memory, dumps or config | KeePass x2, Storm-0558 crash dump theory, Bitwarden 2023 | Wipe buffers, block dumps, protect config integrity, re-auth for export |
| Third parties and side products | Okta/Sitel, Klue, Drift, Bitwarden CLI | Minimal vendor scopes, separate pipelines, vendor inventory |
| Logging gaps delay detection | Storm-0558, Okta 2023 | Log every access path by default; test the logs |

## Lessons mapped to vault notes

| Practice | Where it's built |
|---|---|
| Zero-knowledge vault, separate auth key and vault key, encrypt all fields | [[Password Manager Architecture]] |
| Argon2id parameters, vetted libraries | [[Crypto Libraries - Don't Roll Your Own]] |
| Vault format v1 with versioned KDF | [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] |
| Sync server, device approval, vault download rules | [[Server Sync Design for End-to-End Encrypted Apps]] |
| Memory wiping, dumps, clipboard, quick unlock | [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] |
| Rate limits, enumeration-safe responses, admin endpoints | [[API Security Hardening Checklist]] |
| Token validation, passkeys, OAuth token storage | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| Session binding and timeouts on the web | [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] |
| Breach check and TOTP | [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]], [[TOTP Authenticator Build Guide]] |
| Threat model and incident plan | [[Security Mistakes, Incidents and Threat Model]] |
| Code review before release | [[Security Code Review Checklist - Apps That Hold Secrets]] |
| Backups protected like production | [[Backups and Disaster Recovery]] |

## Checklist distilled from these incidents

**Vault and crypto**
- [ ] Every field in a vault item is encrypted, including URL, title, folder and tags. (LastPass)
- [ ] KDF is Argon2id; algorithm and parameters stored per vault; below-minimum vaults are upgraded on next unlock. (LastPass)
- [ ] The login credential sent to the server is derived separately from the vault key; a server or account breach alone never decrypts vaults. (Norton)
- [ ] Master-password strength meter and minimum length; warn that a stolen vault can be attacked offline. (Dashlane, mSecure)
- [ ] Public crypto design document exists before launch. (mSecure)

**Desktop client**
- [ ] Master password read from the `PasswordBox` once into a buffer the app controls and wiped after key derivation. (KeePass CVE-2023-32784)
- [ ] Release check: dump the unlocked process and search for the master password and a test entry. (KeePass)
- [ ] Full crash dumps disabled for the vault process; no dumps uploaded from it. (KeePass, Storm-0558)
- [ ] Settings that enable export, auto-type, plugins or network calls are stored inside the encrypted vault or integrity-protected, not in a plain config file. (KeePass CVE-2023-24055)
- [ ] Re-authentication required for export, reveal-all, master password change and 2FA changes. (KeePass)
- [ ] Quick-unlock key bound to Windows Hello/TPM, not a plain Credential Manager entry. (Bitwarden CVE-2023-27706)
- [ ] Autofill only into visible fields of the exact matching origin, after a user action. (Bitwarden 2023, DOM clickjacking 2025)

**Backend and login**
- [ ] Rate limits per account, per IP and global on login, 2FA, password reset, device registration and code verification. (Norton, Dashlane)
- [ ] Each one-time code has an attempt cap and short expiry; too many failures invalidate it. (Dashlane)
- [ ] "New device added" and "new login" emails to the user. (Dashlane, Twilio 2022)
- [ ] Encrypted vault is only sent to a fully approved device; every vault download is logged. (Dashlane)
- [ ] Signup, login, reset and lookup endpoints return identical responses whether or not an account exists. (Authy)
- [ ] JWT/OIDC validation checks issuer, audience, key ID and that the key belongs to that issuer. (Storm-0558)
- [ ] Signing keys have an inventory, an owner and a rotation date; old keys are deleted. (Storm-0558)
- [ ] Admin sessions are short and re-authenticate on network or device change. (Okta 2023)
- [ ] No plain push MFA; passkeys or TOTP, with number matching if push is ever used. (Uber)
- [ ] Access to sensitive data is logged on every path, and a test proves the logs fire. (Okta 2023, Storm-0558)
- [ ] Alerts on admin actions you didn't take and on bulk reads. (1Password, Drift)
- [ ] OAuth refresh tokens encrypted at rest, minimal scopes, revocable per user. (Drift)

**Your own operations**
- [ ] Server, backup and signing credentials only on a dedicated admin account/VM, never on an everyday PC. (LastPass)
- [ ] Phishing-resistant MFA (passkey/security key) on GitHub, registrar, cloud, signing and email. (Uber, Okta)
- [ ] No credentials saved in browser profiles synced to personal accounts. (Okta 2023)
- [ ] Support diagnostics are scrubbed of tokens and cookies on the client before upload. (Okta HAR)
- [ ] Every third-party SaaS with access to customer data is listed with its scopes. (Klue, Drift)
- [ ] Each release artifact (desktop app, CLI, extension) has its own hardened pipeline. (Bitwarden CLI 2026)
- [ ] Incident statement template ready: affected versions, time window, what users must do. (Bitwarden CLI, Okta 2022)

## Worked example

**Task:** a pre-release security pass on a 2FA authenticator app with encrypted cloud backup (C# desktop + small sync server) using only this note.

1. **Secrets at rest (A1 LastPass, A3 KeePass):** confirm KDF parameters are stored in the backup header and raised on unlock when below the current default, so old backups do not stay weak. Check the unlock passphrase is never held in a managed `string` and that the text box does not leave copies in memory; follow [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
2. **Config as an attack path (A4 KeePass CVE-2023-24055):** make sure nothing in a user-writable config file can trigger an export or run a command. Exports (for example showing the TOTP seeds as QR codes) need the passphrase again.
3. **Server and sync (A1, B8 malicious-server study):** the client verifies anything security-relevant the server sends (KDF parameters, device keys) instead of trusting it ([[Sync Engines for Local-First Apps - Server Side]]).
4. **Account login (A2 Norton, A7 Dashlane):** rate-limit sign-in and new-device registration per account and per IP, and alert on bursts. Credential stuffing and brute-forced device registration are the two patterns.
5. **Your own admin access (B4 Uber, B9 CircleCI):** use a hardware key for admin, no push-approval MFA, short admin sessions with step-up for bulk actions, and a separate browser profile for production consoles.
6. **Support (B2 Okta HAR files, B7 Drift):** the support form warns against attaching logs with secrets, and the app's "export diagnostics" strips tokens, seeds and backup data.
7. **Dependencies (A6 Bitwarden CLI npm):** cross-check with [[Postmortems - Supply Chain and Update Failures]].
8. **Record:** each item becomes a line in the project's security review checklist (see [[TOTP Authenticator Build Guide]] and [[Security Code Review Checklist - Apps That Hold Secrets]] for the shape) with its incident ID as the reason.

## Pitfalls

- **"Our crypto is zero-knowledge so a breach doesn't matter."** LastPass's unencrypted URLs and weak old iteration counts made a "zero-knowledge" vault leak very damaging. Fix: encrypt everything and keep KDF parameters current.
- **Treating 2FA as unbreakable.** Dashlane's device flow and Uber's push spam were both "2FA". Fix: rate-limit second factors and prefer passkeys.
- **Using `string` for the master password in C#.** It can't be wiped and gets copied by the GC. Fix: `char[]`/`byte[]`, pinned and wiped; accept the limits documented in [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- **Trusting a plain config file.** Fix: anything security-relevant lives in the vault or is MAC'd.
- **Logging full HTTP requests in support or crash tools.** Fix: header allow-list, token redaction on the client.
- **Hard lockouts after N failures.** They turn brute force into a denial of service against all users. Fix: progressive delays, CAPTCHA or email confirmation.
- **Relying on a vendor's premium logs.** Fix: your own audit log for your own backend.
- **Waiting for the full picture before saying anything.** Okta 2022's two-month gap cost more trust than the breach. Fix: publish what you know, with a date for the next update.

## FAQ

**What is the single biggest lesson from LastPass?**
Encrypted vault backups get stolen, so their safety depends on KDF strength and on which fields were left unencrypted. Encrypt all metadata (including URLs) and keep KDF settings current for every vault.

**Does MFA stop these attacks?**
Not on its own. Uber was beaten by MFA fatigue and CircleCI by a stolen post-MFA session cookie. Use phishing-resistant keys and protect sessions, not just logins.

**The app is local-only. Do the server breaches matter?**
Part A's local issues (KeePass memory, config triggers) apply directly. Server lessons apply once you add sync, accounts or a licence server.

**How do I keep the master password out of memory dumps?**
Avoid managed strings for it, clear buffers after use, and lock on idle or suspend. The KeePass CVE-2023-32784 entry shows how text-box leftovers leaked it; see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

**What should support never ask users for?**
Passwords, recovery codes, HAR files or full logs without scrubbing. Okta's 2023 case started with a HAR file in a support ticket.

**What should I tell users after a breach?**
What was taken, what was not, exactly what to rotate, and from which date. The CircleCI and LastPass entries show the level of detail users need.

**Can I say "zero-knowledge" in marketing?**
Only if the server cannot decrypt vault data or metadata. Check the design against these incidents and [[Selling a Security App]] first.

## Unverified / changes fast

- **Norton affected count** (about 6,450) comes from a Vermont AG filing as cited by others; not checked against the filing.
- **Dashlane** method detail (6-digit codes brute-forced) is from secondary reporting; Dashlane's own wording is "device registration flow".
- **LastPass/Klue** access path (OAuth token into a CRM) is from reporting; LastPass gave no count.
- **mSecure** root cause and count not published as of 2026-11-28.
- **Bitwarden CLI 2026.4.0** download count (334) is one reading of the statement.
- **Bitwarden CVE-2023-27706** and the **KeePass 2.53.1** export change are from general knowledge; check NVD and keepass.info.
- **LastPass crypto thefts** (12.38 million US dollars, 2024-12) are an investigator's tally, not confirmed by LastPass.
- **Okta 2023-11-29 expansion** (all support-system users' names and emails) and the **Okta 2022** final numbers are from general knowledge of Okta's posts; not re-fetched.
- Uber's internal details (script with admin credentials) come from the attacker's claims as reported, not Uber's statement.

## Sources

"Fetched" means read on 2026-11-28 to confirm facts; "confirmed via search" means facts checked in search results on the same date.

- Okta root cause, 2023 support system (fetched): https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause
- Okta HAR file updates: https://sec.okta.com/harfiles
- Okta January 2022 conclusion: https://sec.okta.com/articles/2022/04/okta-concludes-its-investigation-january-2022-compromise
- 1Password Okta incident: https://blog.1password.com/okta-incident/
- CircleCI Jan 4, 2023 security incident report (2023-01-12, fetched): https://circleci.com/blog/jan-4-2023-incident-report/
- LastPass notice (2022-12-22): https://blog.lastpass.com/posts/notice-of-recent-security-incident
- ICO LastPass fine (2025-12-11, confirmed via search): https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/12/password-manager-provider-fined
- Dashlane advisory (confirmed via search): https://support.dashlane.com/hc/en-us/articles/36038764990866-Security-advisory-Brute-force-attack-on-Dashlane-user-accounts
- Bitwarden statement on CLI (confirmed via search): https://community.bitwarden.com/t/bitwarden-statement-on-checkmarx-supply-chain-incident/96127
- Unit 42 npm monitoring (fetched): https://unit42.paloaltonetworks.com/monitoring-npm-supply-chain-attacks/
- BleepingComputer on mSecure (fetched): https://bleepingcomputer.com/news/security/msecure-password-manager-hack-prompts-password-reset-warnings
- BleepingComputer on LastPass/Klue: https://bleepingcomputer.com/news/security/lastpass-confirms-data-breach-in-klue-supply-chain-attack
- Google GTIG on Salesloft Drift (confirmed via search): https://cloud.google.com/blog/topics/threat-intelligence/data-theft-salesforce-instances-via-salesloft-drift
- MSRC Storm-0558 key acquisition: https://msrc.microsoft.com/blog/2023/09/results-of-major-technical-investigations-for-storm-0558-key-acquisition/
- CISA AA23-193A: https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-193a
- Uber security update: https://www.uber.com/newsroom/security-update/
- Twilio Authy alert (2024-07): https://www.twilio.com/en-us/changelog/Security_Alert_Authy_App_Android_iOS
- KeePass memory dump PoC: https://github.com/vdohney/keepass-password-dumper
- NVD CVE-2023-32784, CVE-2023-24055, CVE-2023-27706: https://nvd.nist.gov/vuln/detail/CVE-2023-32784 , https://nvd.nist.gov/vuln/detail/CVE-2023-24055 , https://nvd.nist.gov/vuln/detail/CVE-2023-27706
- Norton coverage: https://betanews.com/2023/01/16/major-security-breach-exposes-usernames-and-passwords-of-norton-password-manager-customers
- TechCrunch on Dashlane (2026-06-02): https://techcrunch.com/2026/06/02/password-manager-dashlane-says-hackers-stole-some-customers-password-vaults/

## Related

- [[Security Mistakes, Incidents and Threat Model]] - threat model, incident plan, and the incidents already covered there
- [[Password Manager Architecture]]
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]]
- [[Server Sync Design for End-to-End Encrypted Apps]]
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]
- [[Crypto Libraries - Don't Roll Your Own]]
- [[Security Code Review Checklist - Apps That Hold Secrets]]
- [[Password Manager Teardowns]]
- [[Auth Protocols OAuth OIDC JWT and Passkeys]]
- [[API Security Hardening Checklist]]
- [[Postmortems - Supply Chain and Update Failures]]
- [[Postmortems - Outages, Data Loss and Bad Deploys]]
