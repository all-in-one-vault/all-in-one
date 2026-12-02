---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, security, teardown, ui]
source: claude-chat
cssclasses: [sec-security]
type: teardown
summary: "Teardown of Bitwarden, 1Password, KeePassXC, Proton Pass, Dashlane, NordPass, LastPass and authenticators (Authy, 2FAS, Ente Auth): crypto choices, retention features, KeePassXC defaults, 2025-2026 security findings, Windows passkey support, UI patterns to copy or avoid, and the market gap for a new independent Windows app."
use-when: ["deciding which features a new password manager needs to compete", "copying sensible defaults (clipboard, lock, KDF) from KeePassXC", "designing the main window, health dashboard or extension popup", "positioning an offline-first password manager against the big players"]
stack: [windows, browser-extension]
level: beginner
---

# Password Manager Teardowns

What the leading products do, which features keep users, and how they look. UI notes marked *(impression, unverified)* come from general familiarity rather than a source I checked; confirm with current screenshots before copying.

> [!summary] TL;DR
> - Retention = **autofill that just works + sync + sharing/family + health score + emergency access**; security alone doesn't keep users.
> - Crypto: Bitwarden PBKDF2 600k default (Argon2id option), 1Password PBKDF2 650k + **Secret Key**, KeePassXC Argon2d 64 MiB benchmarked to ~1 s. Copy 1Password's Secret Key idea and KeePassXC's defaults (clipboard 10 s, idle lock 900 s, lock on screen lock).
> - 2025-2026 reality check: DOM clickjacking hit 10 of 11 managers' autofill (2025); a malicious-server study found 25 attacks on Bitwarden, LastPass and Dashlane (2026); LastPass was fined £1.2M by the UK ICO (Dec 2025).
> - Windows 11's plugin passkey API went GA in Nov 2025 with 1Password and Bitwarden first — a door for small vendors too.
> - The gap: a **polished, offline-first Windows app** with optional E2E sync, a Watchtower-style health view, Windows Hello and good import/export.

## Use this note when

- You're scoping features or UI for a password manager or authenticator.
- You want proven defaults and patterns, or mistakes to avoid.

Read instead:
- Pricing: [[Selling a Security App]].
- Accessible versions of these UI patterns: [[Accessibility and UX of Security Apps]].
- Incidents in detail: [[Security Mistakes, Incidents and Threat Model]].
- Other teardowns in the vault: [[Paid Utility Teardowns]], [[Productivity and Launcher Teardowns]].

## Crypto and architecture comparison

| Product | KDF (default) | Cipher | Extra factor | Sync | Open source |
|---|---|---|---|---|---|
| **Bitwarden** | PBKDF2-SHA256 600,000 (minimum enforced since 2026.2.1); Argon2id option 32 MiB / t=6 / p=4 | AES-256-CBC + HMAC-SHA256 historically; a newer key format exists (earlier note said "XAES-GCM"; XChaCha20-Poly1305 is a recollection, not confirmed — **unverified**, see [[Password Manager Architecture]]) | None by default (2FA for login) | Cloud or self-host | Yes |
| **LastPass** | PBKDF2-SHA256 (600,000 for new accounts per later reporting; older accounts were lower — **unverified** figures) | AES-256 | None | Cloud | No |
| **1Password** | PBKDF2-HMAC-SHA256 650,000 | AES-256-GCM | **Secret Key** (2SKD; a 31-character set) | Cloud only (SRP auth) | No (white paper public) |
| **KeePassXC** | New DB: **Argon2d**, 64 MiB, p = min(threads, 4), rounds benchmarked to ~1 s (source code) | AES-256 (also ChaCha20, Twofish) | Key file, YubiKey challenge-response | None built in (file sync) | Yes |
| **Proton Pass** | (not checked) | (not checked) | Proton account keys | Cloud | Yes, Cure53 audit public |
| **Your app (target)** | Argon2id 64 MiB / t=3 (benchmarked) | XChaCha20-Poly1305 | Recovery key slot; optional Secret Key | User's cloud folder (v1) | Crypto core at least |

## Feature matrix (retention features)

| Product | Health / score | Autofill | Sharing | Travel mode | Emergency access | Passkeys | Sync | Notable extras |
|---|---|---|---|---|---|---|---|---|
| **Bitwarden** | Vault health reports (premium) | Extension + mobile; the 2024 redesign moved autofill into an item overflow menu (users complained about 2 clicks). URI match modes: base domain (default), host, starts with, regex, exact, never | Organisations/collections (RSA-wrapped org key), Send | No (unverified) | Yes: wait-period based, via the grantee's public key | Yes | Cloud or self-host | Open source, SOC 2, yearly audits, Argon2id option |
| **1Password** | **Watchtower** (breached, weak, reused, HTTP, 2FA available, passkeys available, expiring, duplicates, LastPass-imported, dev secrets on disk) | Strong, inline | Shared vaults, item share links | **Yes**: removes non-"safe for travel" vaults from devices; included in every plan | Via family organiser/recovery (unverified) | Yes | Cloud only | Secret Key + Emergency Kit |
| **KeePassXC** | Database health check reports | Browser via KeePassXC-Browser (native messaging) + **Auto-Type** | File-based (share the .kdbx) | No | No | Yes (browser passkeys) | None built in; the user syncs the file | Offline, SSH agent, YubiKey, TOTP, screen capture blocked by default |
| **Proton Pass** | Pass Monitor (details unverified) | Extension + mobile | Vault sharing | No (unverified) | Unverified | Yes | Cloud | **Hide-my-email aliases** (10 on free, unlimited on Pass Plus), Cure53 audit, open source |
| **Dashlane** | **Password Health** score | Strong | Yes | No (unverified) | "Currently limited" per one review | Yes | Cloud | Bundled VPN; free plan removed Sept 2025 |
| **NordPass** | **Password Health** with "Change password" + "mark resolved"; Data Breach Scanner | Extension + mobile | Yes | No (unverified) | Yes (premium; launched on desktop + Android first) | Yes | Cloud | Cheapest paid tier |
| **Authy** | — | — | — | — | — | — | Cloud (phone-number based) | Desktop app killed 2024; enumeration leak 2024 |
| **2FAS** | — | Browser extension for codes (unverified) | — | — | — | — | Backup (details unverified) | Open source |
| **Ente Auth** | — | — | — | — | — | — | E2E-encrypted sync, optional | Open source (MIT), offline mode, web app at auth.ente.io |

### KeePassXC defaults worth copying (from its `Config.cpp`, develop branch, Nov 2026)

| Setting | Default |
|---|---|
| Clear clipboard | on, **10 s** |
| Lock after idle | on, **900 s** (15 min) |
| Lock on screen lock | on |
| Lock on user switch | on |
| Lock on minimise | off |
| Passwords hidden in UI | on |
| Hide password in preview panel | on |
| Quick unlock (Windows Hello / Touch ID) | on |
| Icon download fallback (third-party service) | **off** (privacy) |

### Security track record 2025-2026 (what it teaches)

| Product | Event | Date | Lesson for your design |
|---|---|---|---|
| 1Password, Bitwarden, Dashlane, Keeper, NordPass, Proton Pass, RoboForm, LastPass, iCloud Passwords and others | DOM-based extension clickjacking (Marek Tóth, DEF CON 33): credentials stealable in 10/11, TOTP 9/11, passkeys 8/11 in some scenarios | Aug 2025 | Visibility checks; browser-owned UI for sensitive fills ([[Browser Extension Autofill and Pitfalls]]) |
| LastPass | UK ICO fine £1.2M for the 2022 breach (developer laptop → source code + encrypted backup key) | announced 2025-12-11 | Operational security is a legal duty; encrypt metadata |
| Bitwarden (12), LastPass (7), Dashlane (6); 1Password analysed | ETH Zurich/USI malicious-server analysis: escrow/recovery abuse, legacy-crypto downgrade, sharing/item-level attacks | Feb 2026 (USENIX Sec '26) | Authenticate public keys, refuse downgrades, no silent escrow |
| Dashlane | Fix shipped for the ETH findings (extension 6.2544.1) | 2025-11-05 | Coordinated disclosure works; have a process |
| Bitwarden | Says all ETH findings resolved | Feb 2026 | Publish fixes openly |
| Bitwarden | `@bitwarden/cli@2026.4.0` on npm carried a credential stealer for about 93 minutes (CI compromise); apps and vaults unaffected; clean 2026.4.1 within hours | 2026-04-22 | Side products need the same pipeline hardening; a fast, exact statement limits damage |
| Dashlane | Brute force of device registration; fewer than 20 encrypted vaults downloaded | 2026-05-31 to 06-04 | Device registration is a login: limit attempts, notify, no vault download before approval |
| LastPass | Customer contact/support data exposed via the Klue vendor integration | June 2026 | Connected SaaS is attack surface; warn users about follow-up phishing |
| mSecure | Encrypted cloud database taken; users told to change passwords and re-enrol 2FA | 2026-11 | Publish KDF and crypto details in advance; build a "rotate everything" helper |

### Passkeys on Windows (platform support)

- Windows 11's plugin passkey manager support became generally available with the **November 2025** security update; **1Password and Bitwarden** were the first partners (Bitwarden's integration was reported as beta by one outlet). Users enable providers in Settings → Accounts → Passkeys → Advanced options; Windows Hello verifies the user.
- For a small vendor this is a level playing field: the same API is public, with a sample app (Contoso Passkey Manager).

### What keeps users (pattern)
1. **Autofill that "just works"** on every device: the daily habit.
2. **Cross-device sync**: leaving means migrating every device.
3. **Sharing/family**: a social lock-in (others depend on your vault).
4. **Health score**: gives a to-do list and a sense of progress.
5. **Emergency access / recovery**: emotional reassurance.
6. **Passkeys** stored in the manager: more lock-in while export is still rolling out (CXF is a Proposed Standard; CXP is still a working draft).
7. **Aliases / breach monitoring** (Proton, NordPass): turn a vault into a privacy suite.

### Copy vs avoid

| Copy | From | Avoid | Seen at |
|---|---|---|---|
| Emergency Kit at onboarding | 1Password | Burying the primary action in an overflow menu | Bitwarden 2024 extension feedback |
| Health as categories with counts + fix buttons | 1Password, NordPass | A score with no way to "ignore with reason" | (general) |
| Exact-host matching option, per-item match rules | Bitwarden | Default autofill into all subdomains | 2025 clickjacking research (all tested managers) |
| Offline-first + open format + auto-type | KeePassXC | No built-in sync for non-technical users | KeePassXC (by design) |
| Travel mode | 1Password | Phone-number-based identity | Authy |
| Public audits and white papers | Bitwarden, 1Password, Proton | "Military-grade" marketing | (general) |

## UI notes

**Bitwarden**
- The browser extension was redesigned in Dec 2024: a tabbed layout (Vault / Generator / Send / Settings; impression, unverified), a Favorites section above "All items", and autofill suggestions for the current site at the top.
- A community megathread criticised low contrast and extra clicks. Lesson: don't bury the primary action in an overflow menu.
- Another full design refresh ("2026 design update") rolled out to web, desktop and extension from 19 Nov 2026, after a public beta (30 Sep-31 Oct).
- Brand: blue primary on white/dark grey *(impression)*.

**1Password** *(impression, unverified)*
- A three-pane desktop layout: sidebar (vaults, categories, Watchtower), item list, detail pane.
- Watchtower is a dashboard of issue categories with counts, each opening a filtered list.
- Onboarding centres on saving the **Emergency Kit** before anything else.

**KeePassXC** (from its user guide)
- A classic desktop layout: a Groups tree on the left (nestable, settings inherited), an Entries table, and a Preview pane at the bottom. Tags + saved searches (e.g. expired, weak).
- The toolbar is grouped: database / entry / copy username-password-URL / auto-type / tools / search.
- Light and dark themes, a compact mode; double-click-to-copy disabled by default since 2.7.0.
- The empty state is a "Create new database / Open existing / Import" welcome screen *(impression)*.

**Proton Pass** *(impression, unverified)*: a dark-first theme with a purple accent; an items list with type icons (login, alias, card, note); alias creation offered inline on sign-up forms.

**Dashlane / NordPass** *(impression, unverified)*: score-centric dashboards. Onboarding pushes import from the browser first, then extension install, then a health scan.

### Layout blueprint for your Windows app

```
┌────────────┬──────────────────────┬─────────────────────────────┐
│ Search ⌕   │ ★ Favourites         │ Example.com            ✎ ⋯  │
│ All items  │  Example.com   me@…  │ Username  me@example.com ⧉  │
│ Favourites │  Bank          alice │ Password  ••••••••   👁 ⧉   │
│ Logins     │  GitHub        sam   │ One-time  123 456  ◔ 12s ⧉  │
│ Cards      │                      │ Website   https://…    ↗    │
│ Notes      │ All items (342)      │ Notes     …                 │
│ Health  ⚠3 │  …                   │ History   3 previous pwds   │
│ Trash      │                      │ Modified  2 days ago        │
├────────────┴──────────────────────┴─────────────────────────────┤
│ 🔒 Lock (Ctrl+L)   Clipboard clears in 14 s   Synced: OneDrive ✓ │
└─────────────────────────────────────────────────────────────────┘
```

### UI lessons for your app
- **Empty state = onboarding:** "Import from browser / Bitwarden / KeePass", "Install extension", "Save your recovery kit".
- Put the **current-site suggestion first** in the extension, with one click to fill.
- Show the health score as a big number + categories with counts + "Fix" buttons.
- Item detail: copy buttons next to each field, a reveal toggle, TOTP with a countdown ring, password history.
- Use high contrast and don't hide primary actions.
- Keep a status bar with the lock state, clipboard timer and sync state always visible. This builds trust.

## Positioning map

```mermaid
quadrantChart
    title Password managers - control vs convenience (impression)
    x-axis Cloud-first --> Offline-first
    y-axis Basic UX --> Polished UX
    quadrant-1 Gap - polished offline-first
    quadrant-2 Mainstream cloud
    quadrant-3 Budget cloud
    quadrant-4 Power-user offline
    1Password: [0.15, 0.9]
    Bitwarden: [0.35, 0.6]
    Proton Pass: [0.25, 0.7]
    NordPass: [0.2, 0.55]
    KeePassXC: [0.9, 0.35]
    Your app: [0.8, 0.8]
```

## Decision guide: which product to copy for what

| Building… | Study first | Why |
|---|---|---|
| Onboarding and recovery | 1Password (Emergency Kit) | Recovery is part of setup, not an afterthought |
| Defaults for lock, clipboard, capture | KeePassXC `Config.cpp` | Conservative, privacy-first, documented in source |
| URL matching options | Bitwarden URI match modes | Clear modes, with warnings on risky ones |
| Health dashboard | 1Password Watchtower, NordPass Password Health | Categories + counts + fix buttons |
| Email aliases | Proton Pass | Turns a vault into a privacy suite |
| Offline + file sync | KeePassXC | Proves the market exists |
| Authenticator | Ente Auth, 2FAS, Aegis | Open source, E2E backup, no phone number |
| What not to do | Authy (desktop shutdown, phone-number identity) | Lock-in and enumeration |

## Authenticator apps compared (closer look)

| App | Backup / sync | Export | Lock | Lesson |
|---|---|---|---|---|
| Authy | Cloud, tied to a phone number | Historically none official | PIN / biometric | Phone-number identity enabled enumeration (2024); no export trapped users when the desktop app was shut down |
| Google Authenticator | Google account sync (optional) | `otpauth-migration://` QR batches | Device lock only | Export exists but in an undocumented protobuf; parse defensively ([[TOTP Authenticator Build Guide]]) |
| Aegis (Android) | Encrypted local backups, user-chosen folder | Encrypted or plain JSON, documented vault format | Password + biometric slot | Slot-based vault spec in one page: a model for small formats |
| 2FAS | Optional cloud backup | Backup file | Biometric / PIN | Ships a clock-drift module (`truetime`) |
| Ente Auth | E2E-encrypted sync, optional; offline mode | Plain and encrypted export | App lock | Open source with a published architecture |

Pattern: the authenticators people trust most combine **no account required**, **documented export** and **encrypted backups the user controls**.

## Worked example

Teardown findings are only useful once turned into features. Here one pattern from the table above, 1Password's **Emergency Kit at onboarding**, is built for a different kind of app: **a desktop TOTP authenticator whose encrypted backups use a backup password** (the same idea fits a file encryptor or a password vault). Goal: the user leaves setup with a printed kit and has proved they can read it.

**Step 1 - decide what goes on the kit.** App name and version, backup file location, the 24-character backup recovery code (if the app has one; otherwise a blank line "Backup password: ________" to fill in by hand), creation date, and three plain instructions: store offline, never photograph, needed if this PC is lost. Never print the backup password the user typed.

**Step 2 - render a printable page locally (WPF).**

Not run — check before use.
```csharp
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Media;

static FlowDocument BuildKit(string appName, string backupPath, string recoveryCode, DateOnly created)
{
    var doc = new FlowDocument { FontFamily = new FontFamily("Segoe UI"), FontSize = 14, PagePadding = new(48) };
    doc.Blocks.Add(new Paragraph(new Bold(new Run($"{appName} Emergency Kit"))) { FontSize = 24 });
    doc.Blocks.Add(new Paragraph(new Run($"Created {created:yyyy-MM-dd}. Keep this page somewhere safe and offline.")));
    doc.Blocks.Add(new Paragraph(new Run($"Backup file: {backupPath}")));
    doc.Blocks.Add(new Paragraph(new Run("Recovery code:")) { Margin = new(0, 16, 0, 0) });
    doc.Blocks.Add(new Paragraph(new Run(recoveryCode)) { FontFamily = new FontFamily("Consolas"), FontSize = 22 });
    doc.Blocks.Add(new Paragraph(new Run("Backup password (write by hand): ______________________________")));
    doc.Blocks.Add(new List(new ListItem(new Paragraph(new Run("Do not photograph or email this page.")))));
    return doc;
}

static bool PrintKit(FlowDocument doc)
{
    var dlg = new PrintDialog();
    if (dlg.ShowDialog() != true) return false;              // also offers "Microsoft Print to PDF"
    IDocumentPaginatorSource src = doc;
    dlg.PrintDocument(src.DocumentPaginator, "Emergency Kit");
    return true;
}
```

If the user picks "Print to PDF", warn that a PDF in Documents or a cloud folder is a copy of the code: suggest printing on paper and deleting the PDF.

**Step 3 - prove they saved it (type-back check).**

Not run — check before use.
```csharp
static (int[] groups, string prompt) PickChallenge(string code)           // code like "ABCD-EFGH-..."
{
    var groups = code.Split('-');
    var picks = Enumerable.Range(0, groups.Length).OrderBy(_ => RandomNumberGenerator.GetInt32(int.MaxValue)).Take(2).Order().ToArray();
    return (picks, $"Type groups {picks[0] + 1} and {picks[1] + 1} from your kit");
}

static bool CheckAnswer(string code, int[] picks, string answer)
{
    var groups = code.Split('-');
    var expected = string.Concat(picks.Select(i => groups[i]));
    var given = new string(answer.Where(char.IsLetterOrDigit).ToArray()).ToUpperInvariant();
    return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(expected), Encoding.ASCII.GetBytes(given));
}
```

Allow paste and unlimited retries; this is a usability check, not a security boundary. Offer "I'll do it later" but keep a banner on the main screen until done (1Password-style nagging is part of why it works).

**Step 4 - accessibility.** The kit must print legibly in black and white, the code uses a font that distinguishes `0/O` and `1/I` (or an alphabet without them), and the type-back screen announces which groups to type ([[Accessibility and UX of Security Apps]]).

**Step 5 - measure it.** Count (locally, no telemetry needed) how many users finish setup with the kit confirmed. If many skip, move the step earlier or make it shorter, not optional.

## Pitfalls when copying competitors

- Copying a cloud product's sharing/escrow features without its server-side protections (see the ETH Zurich findings).
- Copying Bitwarden's 2024 "autofill in overflow menu" pattern that users complained about.
- Defaulting to base-domain matching because the big players do; exact host is safer.
- Assuming a feature matrix from review sites is current; vendors change plans yearly.
- Copying "military-grade" marketing.

- Copying an authenticator's cloud sync without its export, so users are trapped the way Authy users were.
- Treating a competitor's breach as their problem only; each 2026 incident above maps to a design rule for any vault.

## FAQ

**Which product is the best model for an offline-first desktop password manager?**
KeePassXC for defaults and offline trust, 1Password for onboarding and polish, Bitwarden for URL matching options and public documentation.

**Should a new manager copy Bitwarden's base-domain matching default?**
No. Exact host is safer; offer base domain per item. See [[Browser Extension Autofill and Pitfalls]].

**What feature keeps users most?**
Autofill that works everywhere, then sync and sharing. A health dashboard gives a reason to come back. Security alone doesn't retain users.

**Is travel mode worth building?**
For a cloud-synced product with frequent travellers, yes; it's simple if vault membership is per device. For an offline single-file vault, a "hide vaults on this device" switch gets most of the benefit.

**What do authenticator users care about most?**
No account or phone number, documented export and encrypted backups they control (Aegis, Ente Auth, 2FAS).

**How current is this matrix?**
Checked in 2026-11; plans and features change yearly. Recheck cells marked unverified before relying on them.

**Can a small vendor support Windows passkeys like 1Password and Bitwarden?**
Yes, the plugin passkey manager API is public with a sample app. See [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].

## Key takeaways

- Retention = autofill + sync + sharing + health score. Security alone doesn't keep users.
- KeePassXC proves an offline app can win on trust and power features; 1Password wins on polish; Bitwarden wins on price + open source.
- The gap a small independent developer can fill: a **polished, offline-first Windows app with optional E2E sync**, a Watchtower-like health view, Windows Hello and good import.

## Feature ideas to reuse

- A travel-mode-style "hide vaults on this device" switch (also great for notes and journal apps).
- A health/score dashboard with fix buttons (privacy cleaner, network monitor).
- Email alias integration (via SimpleLogin/addy.io APIs; check their APIs and terms).
- An Emergency Kit printout at onboarding.
- An always-visible status bar (lock, clipboard timer, sync).

## Beyond password managers: other security apps worth tearing down

Password managers are one kind of security app. The same "what keeps users, what went wrong" lens applies to the rest of the section. Crypto details below are from memory of each project's public docs; anything not re-checked is marked.

| Category | Product | Crypto / design (as documented) | What to copy | What to avoid |
|---|---|---|---|---|
| File/folder encryptor (cloud) | **Cryptomator** | Per-vault masterkey wrapped with a scrypt-derived key; file contents AES-GCM (newer vault format) and file names AES-SIV (unverified for the current format version) | Encrypts per file so cloud sync stays incremental; open format with a published spec; mounts as a drive | Expecting users to understand "vault format version" errors; show plain-language upgrade prompts instead |
| File/folder encryptor (local) | **VeraCrypt** | Container/partition encryption; AES, Serpent, Twofish and cascades; PBKDF2 with a PIM multiplier; Argon2id added in the 1.26 line (**unverified**, check release notes) | Hidden volumes for coercion scenarios; rescue disk | A setup wizard with a dozen cipher choices; one safe default is better |
| Single-file encryptor | **age** (tool and format) | X25519 recipients, scrypt passphrase recipients, ChaCha20-Poly1305 payload in 64 KiB chunks; tiny spec, no config | "No knobs" design; recipients as short strings; plugin system for hardware keys | Rolling your own "age-like" format instead of using the spec or `rage`/`age` libraries |
| Single-file encryptor (GUI) | **Picocrypt** | XChaCha20 + Argon2id, optional "paranoid" cascade with Serpent; the upstream repo was reported archived in 2025 (**unverified**) | One window, drag a file in, done | Depending on an unmaintained tool for long-term archives: pick formats with several implementations |
| Encrypted notes | **Standard Notes** | Protocol 004: Argon2id for the root key, XChaCha20-Poly1305 per item (from its published spec); acquired by Proton in 2024 | Published protocol spec, per-item keys, independent audits | Feature paywalls on basics like export |
| Encrypted notes (self-host/sync) | **Joplin** | Optional E2EE with a master key per profile; cipher details have changed across versions (**unverified**) | Sync to the user's own storage (WebDAV, Dropbox, file) | E2EE as an opt-in buried in settings: users assume it is on |
| Secure sharing | **Magic Wormhole** | SPAKE2 password-authenticated key exchange from a short code like `7-crossover-clockwork`, then an encrypted channel | Human-friendly one-time codes; no account | Assuming users can type long hex codes |
| Secure sharing | **OnionShare** | Serves files from a Tor onion service on the sender's machine | No third-party server stores the file | Leaving the share running indefinitely (it auto-stops after the first download by default; check current behaviour) |
| Secure sharing (SaaS) | **Bitwarden Send**, 1Password item links | Key in the URL fragment (`#...`) so the server never sees it; expiry and max-access counts | Fragment-key links, expiry, password option, "hide email" | Putting the key in the query string (it lands in server logs) |
| Breach checker | **Have I Been Pwned**, **Mozilla Monitor** | Pwned Passwords range API with k-anonymity (5-char SHA-1 prefix, optional padding); email breach search needs an API key | k-anonymity and padding; clear "what to do next" steps | Showing a scary red screen with no action list |
| Messaging | **Signal** | Double Ratchet + X3DH, later PQXDH (post-quantum) handshake | Safety-number verification UX; disappearing messages default per chat | Treating "E2EE" as a full privacy story: metadata still matters |
| Authenticator | **Aegis**, **Ente Auth**, **2FAS** | Aegis: password slot + biometric slot each wrapping the master key (scrypt for the password slot) | Slot-based key wrapping; plain + encrypted export | Cloud-only backups tied to a phone number (Authy) |

Pattern across all categories: the trusted products **publish a spec**, **have one safe default**, **let users leave** (export), and **got audited**. The ones that hurt users either locked data in or depended on a server the user could not see.

## How to run a teardown (legally and usefully)

1. **Read the public material first**: white paper, protocol spec, audit reports, changelog, help centre. Most crypto choices are documented; you rarely need to inspect binaries.
2. **Use your own account and your own data**. Create a throwaway vault, add 10 fake items, and test import/export, lock timing, clipboard clearing and autofill on your own test pages.
3. **Measure, don't guess**: time from cold start to unlocked vault, clicks to fill a login, seconds until the clipboard clears, which file the vault lives in and how big it is.
4. **Inspect open-source code where it exists** (KeePassXC, Bitwarden, Proton Pass, Aegis, Ente): defaults usually sit in one config file.
5. **Browser extensions**: read the manifest permissions in the store listing. `<all_urls>`, `nativeMessaging`, `clipboardWrite` tell you the architecture.
6. **Do not** bypass licensing, decompile closed apps to copy code, or test against other people's accounts. Reverse engineering for interoperability has narrow legal room that differs by country (US DMCA §1201 exemptions, EU Software Directive Art. 6, UK CDPA s.50B); copying UI layout ideas is fine, copying code or assets is not.
7. **Write the output as a feature table and a "copy / avoid" table** with dates. A teardown without dates goes stale silently.

## Worked example 2: a Discord server security check, built from the Watchtower pattern

The health-dashboard pattern (categories + counts + one fix button each) is not specific to vaults. Here it becomes a `/securitycheck` slash command for a Discord bot that audits the server it is in. See [[Discord Bot Security, Permissions and Abuse Prevention]] for the permission model and [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] for the message layout.

**Categories (each is a Watchtower-style row):**

| Check | Why it matters | Fix action |
|---|---|---|
| Roles with `Administrator` held by many members | Admin bypasses every channel override | List roles, link to role settings |
| Bots with `Administrator` | A compromised bot token = full server takeover | Suggest least-privilege scopes |
| MFA requirement for moderation off | Moderator accounts without 2FA are the usual takeover path | Explain the server setting (owner must enable) |
| Verification level "None" | Raid accounts can post instantly | Suggest at least "Low" or "Medium" |
| `@everyone` can mention `@everyone` | Mass-ping abuse | Show the channel list |
| Webhooks in public channels | Leaked webhook URLs let anyone post as the server | List webhooks with creator and age |

Not run — check before use (discord.js v14 style; confirm property names against current docs).
```ts
import { PermissionFlagsBits, Guild, GuildVerificationLevel, GuildMFALevel } from "discord.js";

type Finding = { id: string; title: string; count: number; detail: string[] };

export async function auditGuild(guild: Guild): Promise<Finding[]> {
  const findings: Finding[] = [];
  await guild.members.fetch();                       // needs the GuildMembers intent
  const adminRoles = guild.roles.cache.filter(r => r.permissions.has(PermissionFlagsBits.Administrator) && !r.managed);
  const adminHumans = guild.members.cache.filter(m => !m.user.bot && m.permissions.has(PermissionFlagsBits.Administrator));
  const adminBots = guild.members.cache.filter(m => m.user.bot && m.permissions.has(PermissionFlagsBits.Administrator));

  if (adminHumans.size > 3) findings.push({ id: "admins", title: "Many members have Administrator", count: adminHumans.size,
    detail: adminRoles.map(r => `${r.name} (${r.members.size})`) });
  if (adminBots.size > 0) findings.push({ id: "admin-bots", title: "Bots with Administrator", count: adminBots.size,
    detail: adminBots.map(m => m.user.tag) });
  if (guild.mfaLevel === GuildMFALevel.None) findings.push({ id: "mfa", title: "2FA not required for moderation", count: 1,
    detail: ["Server owner: Server Settings > Safety Setup > require 2FA for moderator actions"] });
  if (guild.verificationLevel === GuildVerificationLevel.None) findings.push({ id: "verify", title: "No verification level", count: 1,
    detail: ["Raise to Low or Medium"] });

  const hooks = await guild.fetchWebhooks().catch(() => null);   // needs Manage Webhooks; skip if missing
  if (hooks && hooks.size > 0) findings.push({ id: "webhooks", title: "Webhooks to review", count: hooks.size,
    detail: hooks.map(h => `${h.name} in #${h.channel?.name ?? "?"}`) });
  return findings;
}
```

Quality bar for this example: the command is **ephemeral** (only the caller sees results), it is **restricted to members with Manage Server** (default member permissions on the command), it never prints webhook URLs or tokens, it explains missing permissions instead of crashing, and each finding has an "ignore with reason" button stored per server, copying the "mark resolved" pattern from NordPass.

## What great looks like (teardown-derived feature set)

Use this as an acceptance checklist when a teardown turns into a build plan for any security app:

- [ ] Every copied feature cites the product and the date it was observed.
- [ ] The default for each security setting (lock timeout, clipboard clear, KDF cost, autofill match mode) is equal to or stricter than the strictest well-known competitor, or the difference is written down with a reason.
- [ ] Export exists from day one, in a documented format (plain CSV/JSON plus an encrypted option).
- [ ] Recovery is designed (Emergency Kit, recovery key or explicit "no recovery" warning) before launch.
- [ ] Each competitor incident in the track-record table maps to a test or a design rule in your project.
- [ ] Marketing claims are checkable: algorithm names and parameters, audit links, no "military-grade".
- [ ] The UI shows lock state, sync state and clipboard timer without opening a menu.

## Common AI mistakes with teardowns

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Stating a competitor's KDF or cipher from memory as fact | Vendors change defaults (Bitwarden raised PBKDF2 minimums; KeePassXC switched defaults) | Cite the white paper or source file and the date; mark the rest unverified |
| Copying a cloud product's architecture into an offline app | Sharing, escrow and SRP solve server problems you may not have | Copy the user-facing pattern, not the server design |
| Treating feature count as quality | Users leave over broken autofill and lost data, not missing extras | Rank features by the retention list above |
| Copying "military-grade AES-256" copy | Meaningless and now a red flag to reviewers | Name the construction (XChaCha20-Poly1305, Argon2id parameters) |
| Ignoring authenticators, file encryptors and notes apps | They solve the same key-handling problems with simpler formats (age, Aegis) | Study them for format design |
| Building a "vault health" score with no ignore option | Users learn to ignore the whole screen | Per-item "ignore with reason" and a visible count of ignored items |

## More FAQ

**Which non-password-manager app has the best format to learn from?**
age for file encryption (one page spec, no options) and Aegis for small vaults with several unlock slots. Both are easy to reimplement for tests and hard to misuse.

**Is it fine to copy a competitor's UI layout?**
Layouts and interaction patterns are generally not protected in the way code, icons and brand assets are. Do not copy icons, illustrations, wording or trade dress closely enough to confuse users. Rules differ by country; take legal advice if in doubt.

**How often should a teardown be refreshed?**
Before each major release, or at least yearly. Security incidents and plan changes in this market happen several times a year (see the 2025-2026 table).


- Bitwarden's newer cipher type; LastPass PBKDF2 figures.
- Feature-matrix cells marked "unverified" (travel mode outside 1Password, emergency access details, 2FAS extension).
- Plans, prices and free tiers change yearly (see [[Selling a Security App]]).
- Which vendors beyond 1Password/Bitwarden support the Windows plugin passkey API.
- Non-password-manager rows: Cryptomator's current vault format details, VeraCrypt Argon2id version, Picocrypt archive status, Joplin E2EE cipher, OnionShare auto-stop default.
- Discord API names in the worked example (`GuildMFALevel`, `fetchWebhooks`) as of discord.js v14; confirm against current docs.

## Real-world references

- [[Architecture Case Studies - Desktop, Editors and Security Apps]] - 1Password (2SKD, SRP), Bitwarden (zero-knowledge, whitepaper), Signal.
- [[Reference Repos - Security and Password Apps]] - KeePassXC, Bitwarden clients/server, Proton Pass, Aegis, 2FAS, Ente; licence map and whitepapers to benchmark against.
- [[Postmortems - Security Breaches in Password Managers and Auth]] - LastPass (2022, ICO fine 2025-12-11), Norton (2022), Bitwarden CLI npm (2026-04-22), Dashlane (2026), LastPass via Klue (2026), mSecure (2026-11), Authy.
- [[Paid Utility Teardowns]] - pricing and paywall patterns in comparable utilities.
- Bitwarden Security Whitepaper - https://bitwarden.com/help/bitwarden-security-white-paper/
- 1Password security design - https://agilebits.github.io/security-design/
- Aegis vault format - https://github.com/beemdevelopment/Aegis/blob/master/docs/vault.md

## Sources

Checked 2026-11 unless noted.
- https://techcommunity.microsoft.com/blog/windows-itpro-blog/windows-11-expands-passkey-manager-support/4467572 — Windows plugin passkey GA, 1Password + Bitwarden
- https://www.neowin.net/news/microsoft-adds-native-support-for-1password-and-bitwarden-passkeys-in-windows-11/ — Bitwarden integration reported as beta
- https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/12/password-manager-provider-fined — LastPass fine
- https://thehackernews.com/2026/02/study-uncovers-25-password-recovery.html — ETH Zurich findings per vendor
- https://www.itnews.com.au/news/researchers-find-critical-vulnerabilities-in-cloud-based-password-managers-623661 — vendor responses
- https://bitwarden.com/help/bitwarden-security-white-paper/
- https://bitwarden.com/help/kdf-algorithms/
- https://bitwarden.com/help/uri-match-detection/
- https://bitwarden.com/blog/bringing-intuitive-workflows-and-visual-updates-to-the-bitwarden-browser/
- https://community.bitwarden.com/t/2025-1-0-2025-2-0-browser-extension-ui-ux-megathread/79349
- https://bitwarden.com/blog/2026-design-update/
- https://support.1password.com/watchtower/
- https://support.1password.com/travel-mode/
- https://agilebits.github.io/security-design/
- https://agilebits.github.io/security-design/deepKeys.html
- https://keepassxc.org/docs/KeePassXC_UserGuide
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/core/Config.cpp
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/gui/dbsettings/DatabaseSettingsWidgetEncryption.cpp
- https://proton.me/pass/aliases
- https://proton.me/blog/es-419/pass-open-source-security-audit
- https://www.security.org/password-manager/dashlane/review/
- https://www.security.org/password-manager/nordpass/review/
- https://tech.co/news/nordpass-new-emergency-access-feature
- https://www.safetydetectives.com/?p=140563
- https://ente.io/auth
- https://www.bleepingcomputer.com/news/security/twilio-kills-off-authy-for-desktop-forcibly-logs-out-all-users/
- https://fidoalliance.org/download-credential-exchange-specifications/
- https://age-encryption.org/v1 — age format spec (X25519, scrypt, ChaCha20-Poly1305 chunks)
- https://docs.cryptomator.org/en/latest/security/architecture/ — Cryptomator architecture (format details unverified for the current version)
- https://github.com/beemdevelopment/Aegis/blob/master/docs/vault.md — Aegis slots
- https://magic-wormhole.readthedocs.io/ — SPAKE2 code-based transfer
- https://signal.org/docs/specifications/pqxdh/ — Signal PQXDH

## Related

- [[Discord Bot Security, Permissions and Abuse Prevention]] — the server-audit worked example
- [[Other Security and Privacy App Ideas]] — file encryptors, secure notes, sharing and privacy tools

- [[Selling a Security App]] — pricing and trust signals
- [[Accessibility and UX of Security Apps]] — accessible versions of these patterns
- [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] — building the retention features
- [[Browser Extension Autofill and Pitfalls]] — autofill and passkey integration
- [[Security Mistakes, Incidents and Threat Model]] — incidents in detail
- [[UI Patterns That Keep Users]] — general retention UI
- [[Security Apps MOC]]
