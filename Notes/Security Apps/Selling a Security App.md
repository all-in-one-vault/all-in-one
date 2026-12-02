---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, selling, legal]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How a small team sells a security or privacy app (authenticator, file encryptor, encrypted notes, password manager, breach checker): trust signals in cost order, SECURITY.md and security.txt templates, audit scoping, 2026 pricing benchmarks, pricing models, offline Ed25519 licence keys, GDPR and EU Cyber Resilience Act duties (reporting from 2026-09-11, full obligations 2027-12-11), a privacy-policy skeleton and a launch checklist."
use-when: ["pricing a password manager, authenticator or encryption app", "writing SECURITY.md, security.txt or a security page", "planning a first security audit on a small budget", "checking EU CRA and GDPR duties before selling", "adding offline licence keys that never block vault access"]
stack: [csharp, dotnet, nsec]
level: intermediate
---

# Selling a Security App

People are trusting a stranger with their most sensitive data, so for security apps trust signals matter as much as features.

> [!summary] TL;DR
> - Trust is bought cheapest first: public design doc → SECURITY.md + security.txt → signed builds and updates → open crypto core → published format spec → provenance/hashes → paid audit with a public report.
> - Prices to beat for password managers (late 2026, third-party sources): Bitwarden Premium ~$19.80/yr, 1Password ~$47.88/yr, Proton Pass Plus ~$2.49-2.99/mo, NordPass ~$1.29-1.99/mo. Many authenticators are free and file encryptors are often sold as one-time licences (impression, not a benchmark). A **one-time licence** stands out for any offline app.
> - Never paywall export or lock users out when a subscription lapses — use read-only mode. Licence checks must be soft.
> - EU CRA: actively exploited vulnerabilities and severe incidents must be reported (24 h early warning, 72 h notification, final report) from **2026-09-11**; the main obligations apply from **2027-12-11**; password managers (and reportedly VPNs) are listed as Annex III "important" Class I products; check whether your app type is listed.
> - Regulators do fine security-app vendors: the UK ICO fined LastPass £1.2M (announced 2025-12-11); EU data-protection authorities and the US FTC can act on weak security too. Your privacy policy must say exactly what the server sees.

## Use this note when

- You're about to charge money for a security or privacy app.
- You need policy templates, pricing references or a compliance checklist.

Read instead:
- Payments and checkout setup: [[Monetisation and Payments]].
- Release engineering that buyers can verify: [[Secure Auto-Update and Supply-Chain Safety]].
- Where to sell and taxes: [[Where to Sell Desktop Software]], [[VAT and Sales Tax for Software Sellers]].
- Licensing in general: [[Licensing and Anti-Piracy]].
- GDPR basics: [[GDPR and Data Protection for Small Apps]].

## Trust signals (cheapest first)

| Signal | Cost | What the big players do |
|---|---|---|
| Public **security design doc** (KDF, ciphers, key hierarchy, threat model) | Time only | 1Password's security design white paper; Bitwarden security whitepaper |
| `SECURITY.md` + `security.txt` + disclosure email + response SLA | Free | Standard practice |
| **Code signing** (installer + binaries + updates) | ~US$10/month via Azure Artifact Signing (per Velopack's docs), or a certificate vendor | All |
| **Open source** client (or source-available crypto core) | Free, but exposes code | Bitwarden, KeePassXC, Proton Pass, Ente Auth, 2FAS |
| Published file-format spec (like [[Encrypted Vault Build Walkthrough - Vault v1 Spec\|PMV v1]]) | Time | KeePass documents KDBX 4 (thinly) |
| Build provenance (`gh attestation verify`) + published hashes | Free on GitHub | Growing practice |
| Reproducible builds | Time (hard for self-contained .NET) | Some (unverified which) |
| Changelog with security fixes called out | Free | All |
| **Bug bounty** (HackerOne/Intigriti/self-run "hall of fame") | Bounty budget; a self-run one can pay in swag/credits | Bitwarden on HackerOne (private vs public wording varies on its pages) |
| **Third-party audit** (Cure53, Trail of Bits, NCC, etc.) | Often five figures USD+ (unverified; get quotes) | Bitwarden yearly (Cure53, IOActive, Mandiant listed); Proton Pass by Cure53 with a public report |
| SOC 2 / ISO 27001 | Expensive; only for B2B | Bitwarden SOC 2 Type 2 + SOC 3 |
| Transparency report (requests from authorities) | Free if zero | Proton, others |

The small-team path, in order:
1. Design doc + open crypto core + SECURITY.md + signed builds.
2. Once revenue allows, a small paid audit of the crypto core.
3. Publish the report, including findings and fixes.

**Never** claim "military-grade", "unhackable" or "zero-knowledge" unless the design doc proves it. Experienced users read these as red flags.

### Scoping a first audit (keep it affordable)
- Scope: the vault format + crypto core + import parsers + update verifier. That's maybe 2-4k lines if you kept the core small. Leave the UI out.
- Deliver: the design doc, the threat model ([[Security Mistakes, Incidents and Threat Model]]), build instructions, test vectors and the fuzzing harness.
- Ask for: a findings report you're allowed to publish, and a retest after fixes.

### Security page template (your website)

```markdown
# How ExampleAuth protects your 2FA codes

## In one sentence
Your authenticator seeds are encrypted on your device with a key derived from your password; we never see either.

## Design
- Key derivation: Argon2id, 64 MiB memory, 3 passes (raised automatically on fast PCs). Parameters stored per vault.
- Encryption: XChaCha20-Poly1305 for all data and metadata (issuers, account names, icons, groups). Header authenticated.
- Recovery: a printed recovery key in a second key slot. We can't reset your password.
- Quick unlock: Windows Hello / TPM-bound key stored only on this PC, never in the synced file.
- File format: published spec (link). Export to an encrypted backup or plain otpauth:// URIs any time.

## What we protect against
Stolen laptop (powered off), copied or leaked backup file, cloud-storage breach, network attackers, tampered updates.

## What we can't protect against
Malware running as you while the app is unlocked, keyloggers, a compromised Windows install, a weak password.

## Verify us
Source of the crypto core (link) · Build provenance and hashes (link) · Audit report (link, or "planned for 2027")
· Security changelog (link) · SECURITY.md (link)
```

## SECURITY.md template

```markdown
# Security Policy

## Reporting a vulnerability
Email security@example.com (PGP key: https://example.com/pgp.txt). Please include steps to reproduce.
We acknowledge within 2 business days and aim to fix critical issues within 14 days.
Please don't publicly disclose until a fix is released or 90 days have passed, whichever is sooner.

## Scope
In scope: ExampleAuth desktop app, update service, backup file format.
Out of scope: attacks requiring malware already running as the user while the vault is unlocked; social engineering; DoS against our website.

## Supported versions
Latest minor release and the previous one receive security fixes.

## Safe harbour
We won't pursue legal action for good-faith research that respects user privacy and this policy.

## Hall of fame
We credit reporters (with permission) in release notes.
```

`/.well-known/security.txt` (RFC 9116 format; `Contact` and `Expires` are the required fields, general knowledge):

```
Contact: mailto:security@example.com
Expires: 2027-11-27T00:00:00.000Z
Encryption: https://example.com/pgp.txt
Policy: https://example.com/security
Preferred-Languages: en
```

## Pricing benchmarks (late 2026, third-party sources; check vendor sites)

| Product | Paid individual tier (annual billing) | Notes |
|---|---|---|
| Bitwarden Premium | ~$19.80/yr (~$1.65/mo) after the Jan 2026 increase; was $10/yr | Generous free tier |
| 1Password Individual | ~$47.88/yr (~$4/mo) after the Mar 2026 increase; was $35.88 | No free tier |
| Dashlane Premium | ~$4.99/mo | Free plan removed Sept 2025; includes VPN |
| Proton Pass Plus | ~$2.49-2.99/mo annual; $4.99 monthly (sources conflict) | Free tier with 10 aliases |
| NordPass Premium | ~$1.99/mo (1 yr), ~$1.29/mo (2 yr) | Cheapest |
| KeePassXC | Free (donations) | |

One source says monthly billing typically costs 20-40% more than annual.

### Pricing models for a small Windows app

| Model | Fits | Pros | Cons |
|---|---|---|---|
| **One-time licence** (e.g. $20-40 incl. 1 year of updates; a suggestion, not a benchmark) | Offline app | Stands out from subscriptions; matches offline value | Revenue lumpy; must keep shipping security fixes to old versions |
| **Free local + paid extras** (E2E sync, family sharing, emergency access) | Hybrid | Sync has ongoing server cost, so a subscription feels fair | You now run a server (breach liability, CRA, GDPR) |
| **Pay what you want / donations** | Open-source purists | Goodwill | Low revenue |
| **Family plan** (5-6 users at ~1.5-2× individual, *impression*) | Any | Social lock-in | Sharing feature needed |

Rules:
- Never paywall **export**, and never **lock out** access to existing data when a subscription lapses. Use read-only mode instead.
- Security fixes for at least the previous major version, even for one-time licences, and state the policy publicly.

### Decision guide: pricing model

| If your app… | Choose | Because |
|---|---|---|
| Is offline-only, no server | One-time licence with N years of updates | Matches the value; no ongoing cost to you |
| Has E2E sync on your server | Free local + subscription for sync/sharing | Server cost is ongoing, so recurring price feels fair |
| Is open source | Free + paid "supporter" or hosted sync | Goodwill + convenience revenue |
| Targets families | Family plan (5-6 seats) | Social lock-in, higher order value |
| Targets small teams | Per-seat with admin features | Only once sharing is audited |

### Offline licence keys with Ed25519 (reuses your signing code)

Not run — check before use.
```csharp
// Licence = Base64(json) + "." + Base64(signature). Server signs with a private key; the app holds only the public key.
// json: {"email":"buyer@example.com","product":"ExampleAuth","edition":"pro","updatesUntil":"2027-11-27"}
using NSec.Cryptography;
static bool VerifyLicence(string licence, byte[] publicKeyRaw, out string json)
{
    json = "";
    var parts = licence.Split('.');
    if (parts.Length != 2) return false;
    byte[] body = Convert.FromBase64String(parts[0]), sig = Convert.FromBase64String(parts[1]);
    var alg = SignatureAlgorithm.Ed25519;
    var pk = PublicKey.Import(alg, publicKeyRaw, KeyBlobFormat.RawPublicKey);   // check the exact signature in NSec docs
    if (!alg.Verify(pk, body, sig)) return false;
    json = System.Text.Encoding.UTF8.GetString(body);
    return true;
}
```

Keep licence checks **soft**: an expired update entitlement never blocks opening the vault. Don't let DRM become a way to lose access to passwords.

## Legal / privacy checklist (not legal advice)

- **Privacy policy** covering:
  - what's collected (ideally almost nothing),
  - what's encrypted end-to-end,
  - what the server can see (email, IP, payment),
  - retention and deletion,
  - processors (payment provider, hosting, crash reporting),
  - contact details.
  Apple requires a privacy policy explaining collection, sharing and retention/deletion (guideline 5.1.1(i)).
- **GDPR/UK GDPR** if you have EU/UK users (and US state privacy laws such as California's CCPA/CPRA if you have US users; check thresholds): a lawful basis, data-subject rights, a DPA with processors, and the breach notification duty (72 h to the regulator for notifiable breaches; general knowledge). The ICO's £1.2M fine against LastPass (announced 2025-12-11, cut from a proposed £2.6M) was for failing to implement "sufficiently robust technical and security measures" — so operational security (developer laptops, backup keys) is part of compliance, not just the crypto.
- **EU Cyber Resilience Act (CRA)**, important for every security app sold in the EU and stricter for listed categories:
  - **Reporting obligations apply from 11 Sept 2026**, including products already on the market. Report actively exploited vulnerabilities and severe incidents: an early warning within **24 h**, a notification within **72 h**, and a final report within **14 days** of a fix (one month for incidents), via ENISA's single reporting platform (European Commission).
  - **The main obligations apply from 11 Dec 2027**: secure-by-design requirements, vulnerability handling, security updates, documentation and a CE marking route.
  - Law-firm and vendor commentary says **password managers are listed as "important" Class I products (Annex III)**. Class I can self-assess only by applying a harmonised standard, common specification or certification scheme; otherwise third-party assessment applies. Commentators note the standards are still in progress. Check the regulation text and get advice before Dec 2027.
- **Account deletion** in-app if you have accounts (Apple 5.1.1(v)).
- **App store privacy labels** (Apple) and the **Data safety form** (Google Play) must match reality.
- **Export controls:** apps using encryption answer export-compliance questions in App Store Connect. The Microsoft Store and US EAR have their own declarations. Mass-market encryption usually qualifies for exemptions; check for your case.
- **Terms of service:** a limitation of liability, and "you are responsible for your password and recovery key; we cannot recover them".
- **Analytics:** opt-in, no URLs, no item counts tied to identity. Better: none.
- **Breach response plan** written before launch (who to notify, how, a template). See the incident plan in [[Security Mistakes, Incidents and Threat Model]].

### Privacy policy skeleton (offline-first app)

```markdown
1. Summary: Your data (vault, notes, 2FA seeds or files) is encrypted on your device. We cannot read it.
2. Data the app sends: update checks (app version, channel); optional breach check (first 5 characters
   of a SHA-1 hash, sent to Have I Been Pwned); optional icon downloads (website domain).
3. Data we receive when you buy: name, email, payment handled by <processor>; licence key.
4. What we never collect: encrypted contents, your password, the sites or files you use, usage analytics.
5. Retention and deletion: purchase records kept N years for tax; email us to delete the rest.
6. Processors: <payment provider>, <email provider>, <hosting for updates>.
7. Your rights (GDPR/UK GDPR), contact, changes to this policy.
```

## Launch checklist

- [ ] Signed installer + signed update manifest + published SHA-256
- [ ] Security page: design summary, threat model, what we don't protect against, audit status
- [ ] SECURITY.md, security.txt, PGP key or other secure contact
- [ ] Privacy policy matches the code's actual network calls (grep for `HttpClient`)
- [ ] Import from the apps your users come from, tested on real exports (otpauth / Google migration for an authenticator; Bitwarden / KeePass / browsers for a password manager)
- [ ] Export to an open format works (otpauth URIs, Markdown, age files, KDBX / Bitwarden JSON; no lock-in)
- [ ] Incident plan with CRA timelines; advisory template ready
- [ ] Support process that never asks for vault files or passwords (diagnostics export strips secrets)
- [ ] Refund policy; licence soft-fail behaviour documented

## Launch messaging that works

- "Offline-first: your data never leaves your PC unless you turn on sync."
- Show the key hierarchy diagram on the website.
- One-click import from the app users are leaving (lowers the switching cost).
- Publish what you **don't** protect against (malware running as you).
- "Your data stays yours: export anytime, open format spec published."

## Quick reference: dates and duties

| Date | Duty | Applies to |
|---|---|---|
| 2026-09-11 | CRA reporting of actively exploited vulnerabilities and severe incidents (24 h / 72 h / final report) via ENISA's single reporting platform | Products with digital elements on the EU market, including ones already sold |
| 2027-12-11 | CRA main obligations (secure by design, vulnerability handling, updates, documentation, conformity/CE route) | Same |
| Ongoing | GDPR/UK GDPR breach notification within 72 h when notifiable | Anyone processing EU/UK personal data |
| Ongoing | Apple 5.1.1(i) privacy policy; 5.1.1(v) in-app account deletion | iOS/macOS App Store apps with accounts |
| Ongoing | Google Play Data safety form | Android apps |
| Each release | Export-compliance answers for encryption | App Store Connect; check others |

## Worked example

Two things buyers check and sellers get wrong: **the security page drifting from the code**, and **licensing that can lock people out of their own data**. Here both are handled for an example **desktop file-encryption app** sold as a one-time licence with a year of updates (the same pattern fits a password vault or an authenticator).

**Step 1 - one source of truth for crypto facts.** Put every parameter the security page mentions in one class the app itself uses.

Not run — check before use.
```csharp
public static class CryptoFacts
{
    public const string Kdf = "Argon2id";
    public const int KdfMemoryKiB = 65_536, KdfPasses = 3, KdfLanes = 1, SaltBytes = 16;
    public const string Aead = "XChaCha20-Poly1305";
    public const int ChunkBytes = 64 * 1024, NonceBytes = 24, TagBytes = 16;
    public const string FormatVersion = "1.0";
    public static readonly string[] NetworkCalls = ["Update check (app version and channel only)"];
}
```

**Step 2 - generate the "Design" section of the security page from it at build time.**

Not run — check before use.
```csharp
// tools/SecurityPageGen/Program.cs - run in CI, commit or publish the output with the release.
using System.Text;

var sb = new StringBuilder();
sb.AppendLine("## Design (generated from the app's own constants)");
sb.AppendLine($"- Key derivation: {CryptoFacts.Kdf}, {CryptoFacts.KdfMemoryKiB / 1024} MiB memory, {CryptoFacts.KdfPasses} passes, " +
              $"{CryptoFacts.KdfLanes} lane, {CryptoFacts.SaltBytes}-byte random salt per file.");
sb.AppendLine($"- Encryption: {CryptoFacts.Aead} in {CryptoFacts.ChunkBytes / 1024} KiB chunks, {CryptoFacts.NonceBytes}-byte nonces, " +
              $"{CryptoFacts.TagBytes}-byte tags; chunk order and end-of-file are authenticated.");
sb.AppendLine($"- File format version {CryptoFacts.FormatVersion}; specification published at /format.");
sb.AppendLine("- Network: " + string.Join("; ", CryptoFacts.NetworkCalls) + ". Nothing else leaves your PC.");
File.WriteAllText(args[0], sb.ToString());
```

Add a unit test that the encryptor really uses those constants (for example, encrypt a file and parse its header back), so a code change without a docs change fails CI. The hand-written parts ("what we protect against", "what we can't protect against") stay human-written.

**Step 3 - a licence that only gates updates.** Reuse the `VerifyLicence` function above. The rule: a missing, invalid or expired licence may limit **new features and updates**, never decryption.

Not run — check before use.
```csharp
public enum Entitlement { Full, UpdatesExpired, Unlicensed }

public static Entitlement Check(string? licence, byte[] publicKey, DateOnly buildDate)
{
    if (licence is null || !VerifyLicence(licence, publicKey, out var json)) return Entitlement.Unlicensed;
    var until = DateOnly.Parse(System.Text.Json.JsonDocument.Parse(json).RootElement.GetProperty("updatesUntil").GetString()!);
    return buildDate <= until ? Entitlement.Full : Entitlement.UpdatesExpired;      // build date, not today's date
}

// Usage:
// - Decrypt/Open: ALWAYS allowed, whatever Check() returns.
// - Encrypt new files: allowed for Full and UpdatesExpired; Unlicensed = trial limit (e.g. files up to 100 MB).
// - Updater: offers only builds with buildDate <= updatesUntil; security fixes for the licensed major version are always offered.
```

Comparing against the **build date** rather than the clock means a licensed copy keeps working forever with the version it is entitled to, and changing the PC clock gains nothing.

**Step 4 - keep personal data out of the licence path.** The licence JSON contains a buyer email for support; it is stored in the app's settings folder, never inside encrypted files, and never sent anywhere by the app. The privacy policy says so in one line.

**Step 5 - launch check.** Run the generator, diff the security page against the previous release, and confirm the privacy policy's "data the app sends" list matches `CryptoFacts.NetworkCalls` and a grep for `HttpClient` in the source.

## Selling by app type

Password managers are one kind of security app. Buyers of each type expect different things; price and trust signals should follow.

| App type | What buyers check first | Model that usually fits (impression) | Watch-outs |
|---|---|---|---|
| TOTP authenticator | Export, encrypted backup, no account needed | Free core + paid sync or desktop app; one-time unlock | Never paywall seeds export; Authy's lock-in is the cautionary tale |
| File/folder encryptor | Format spec, recovery story, works offline | One-time licence, per-major-version upgrades | Long-term readability: commit to keeping a decryptor available even if sales stop |
| Encrypted notes / journal | E2EE claims, export to Markdown, search speed | Subscription if synced; one-time if local | Metadata (titles, tags, timestamps) must be encrypted or the claim must say it is not |
| Password manager | Autofill quality, import, audits, sync | Subscription (sync) or one-time (offline) | Highest scrutiny; CRA Annex III listing reported |
| Breach checker / privacy scanner | What is sent where; k-anonymity | Freemium; B2B API tiers | Never store looked-up emails or hashes; HIBP API terms for the email search |
| Secure file sharing | Key handling (fragment keys), expiry, server visibility | Free with size limits; paid for larger/longer | Abuse handling (malware hosting, CSAM reporting duties) is a real operating cost |
| VPN / network privacy | Logging policy, audits, jurisdiction | Subscription | Store rules for VPN apps are stricter (see below); CRA may list VPNs too (unverified) |
| Browser privacy extension | Permissions requested, open source, no remote code | Free + donations or paid pro tier via own backend | Chrome Web Store has no built-in payments; MV3 forbids remotely hosted code |
| Security add-ons for bots/games (Discord anti-raid, Roblox anti-exploit) | Does it actually stop abuse; false positives | Subscription per server/experience | Platform terms (Discord Developer Policy, Roblox ToS) limit data collection and selling |

## Store and platform rules that hit security apps

| Platform | Rule (check current text) | Effect |
|---|---|---|
| Apple App Store | 5.1.1 privacy policy and in-app account deletion; 5.4 VPN apps must use `NEVPNManager` and be offered by an organisation account (unverified wording) | Solo developers may not be able to ship a VPN on iOS |
| Apple | AutoFill credential provider extensions and passkey provider APIs (iOS 17+) | Password managers integrate through the system, not by reading other apps |
| Google Play | Data safety form; `VpnService` use needs a declaration; Accessibility API use for autofill is restricted, use the Autofill framework | Accessibility-based autofill is a common rejection reason (unverified detail) |
| Chrome Web Store | Single purpose, minimum permissions, Limited Use of user data, no remotely hosted code under MV3 | Breach-check or password extensions must justify `<all_urls>` |
| Microsoft Store | MSIX signing by the Store; privacy policy URL required if the app accesses personal data | Easier code-signing story for small vendors |
| Discord | Developer Policy and Terms: no selling user data, data deletion on request | Security bots must document what they store |
| Roblox | Terms of Use: no off-platform payments for in-experience benefits | "Anti-cheat as a service" for Roblox is limited to in-platform tools |

## Marketing claims: consumer law side by side

Security claims are product claims. False or unprovable ones can be unlawful, not just embarrassing (not legal advice):

| Region | Law / regulator | Relevance |
|---|---|---|
| UK | Digital Markets, Competition and Consumers Act 2024 (CMA direct enforcement of consumer law from April 2025, fines up to 10% of global turnover); ICO for data protection | "Unhackable" or a fake audit claim can be a misleading action |
| EU | Unfair Commercial Practices Directive; GDPR Art. 32 (security of processing); CRA from 2027-12-11 | Claims must match the conformity documentation once the CRA applies |
| US | FTC Act Section 5 (deceptive or unfair practices; the FTC has acted against companies whose security claims did not match practice); state laws (CCPA/CPRA in California) | Security promises in a privacy policy are enforceable representations |

Rule: every claim on the security page should map to a constant in code, an audit page, or a test, as in the worked example.

## Worked example 2: a paid browser extension (breach and password-reuse checker)

A different project type: a Chrome/Edge/Firefox MV3 extension that warns when a password typed on a login form is breached (HIBP range API, k-anonymity) or reused across sites. Free tier: breach check. Paid tier: reuse detection across sites and a weekly report. See [[Template - Chrome MV3 Extension]] and [[Breach Checking with HIBP k-Anonymity]].

**Selling constraints that shape the design:**
- The Chrome Web Store has no payment system (it was retired years ago), so payment runs through a merchant of record (Paddle, Lemon Squeezy, Stripe with tax handling) on your website; the extension receives a signed entitlement.
- MV3 forbids remotely hosted code, so paid features ship in the package and are unlocked by the entitlement, not downloaded.
- The extension must never send passwords or full hashes anywhere, paid or free; the privacy policy and store "Privacy practices" tab must say so.

**Entitlement token (Ed25519, verified in the extension with WebCrypto).** Not run — check before use. Ed25519 in WebCrypto is supported in current Chrome, Edge, Firefox and Safari (browser versions **unverified**; feature-detect and fall back to `@noble/ed25519`).
```ts
// entitlement.ts — token = base64url(payloadJson) + "." + base64url(signature)
const PUBLIC_KEY_RAW = new Uint8Array([/* 32 bytes, generated offline, private key never in the repo */]);

type Entitlement = { sub: string; plan: "pro"; exp: number };   // exp = unix seconds; sub = random customer id, not an email

function b64u(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}

export async function verifyEntitlement(token: string): Promise<Entitlement | null> {
  const [p, s] = token.split(".");
  if (!p || !s) return null;
  const key = await crypto.subtle.importKey("raw", PUBLIC_KEY_RAW, { name: "Ed25519" }, false, ["verify"]);
  const ok = await crypto.subtle.verify({ name: "Ed25519" }, key, b64u(s), b64u(p));
  if (!ok) return null;
  const ent = JSON.parse(new TextDecoder().decode(b64u(p))) as Entitlement;
  return ent.plan === "pro" ? ent : null;     // expiry handled softly by the caller
}
```

**Soft expiry rule, adapted to an extension:** when `exp` passes, paid features show a renewal banner for 14 days, then turn off. Breach checks (the free safety feature) never turn off, and no user data is deleted. Store the token in `chrome.storage.local`, never in `sync` (it would replicate to every signed-in browser, which is fine for convenience but leaks the customer id across profiles).

**Pricing sketch (impression, not a benchmark):** free breach check; pro at a low monthly price or a one-time unlock. Show the exact network calls on the store listing: "Sends the first 5 characters of a SHA-1 hash to api.pwnedpasswords.com. Nothing else."

**Store review checklist for this extension:**
- [ ] Permissions: `storage`, `scripting`, host permission only for the HIBP API; content scripts on `<all_urls>` justified in the listing ("to see password fields you type in").
- [ ] Single purpose statement: "Warns about breached or reused passwords."
- [ ] Privacy tab: "Does not collect" for every category except the authentication/purchase data the licence needs.
- [ ] No `eval`, no remote scripts, no analytics SDK in the content script.

## What great looks like (selling a security app)

- [ ] The security page, privacy policy and store data-safety forms list the same network calls, and that list matches the code (checked in CI or by grep before each release).
- [ ] Export is free, documented and tested; a lapsed licence never blocks decryption or export.
- [ ] Signed installers and updates; hashes and provenance published per release.
- [ ] SECURITY.md, security.txt (with a future `Expires`), and a disclosure inbox someone reads within 2 business days.
- [ ] A written incident plan with GDPR/UK GDPR 72-hour and CRA 24 h/72 h timelines, plus US state breach-notice duties if you have US users.
- [ ] Claims are specific (algorithm, parameters, audit link) and dated.
- [ ] Support never asks for vault files, passwords or recovery keys.

## Common AI mistakes when writing sales and policy copy

| Mistake | Fix |
|---|---|
| Writing "zero-knowledge" or "military-grade" by default | Describe what the server sees and the actual algorithms |
| Generating a privacy policy that lists no network calls while the app has an updater and icon fetcher | Generate the list from code (worked example 1) |
| Copying a competitor's price without the context (family seats, VPN bundle) | Compare like-for-like tiers |
| Claiming "audited" because a library (libsodium, NSec) was audited | Only your scoped code at a named commit counts |
| Treating EU rules as the only rules | Cover UK and US side by side (table above) |
| Adding licence checks inside the decrypt path | Gate features and updates, never data access |

## Pitfalls

| Pitfall | Fix |
|---|---|
| "Zero-knowledge" claim with a server that sees URLs or emails | List exactly what the server sees |
| Licence check that blocks opening the vault | Soft-fail: read-write vault, only updates gated |
| Paywalled export | Always free |
| Bug bounty promised with no budget or triage time | Start with a hall of fame and a clear SLA |
| Audit report kept private | Publish findings + fixes; that's what buyers want |
| Analytics in a security app | None, or opt-in with no URLs/item data |
| Support asking users for vault files | Diagnostics export that strips secrets |
| Ignoring CRA because you're "small" | Open-source stewards and micro-enterprises get some relief, but sellers are in scope (check the text) |
| Security page written once and never updated | Generate the parameter section from the code's constants |
| Licence expiry checked against the system clock | Compare the update entitlement with the build date |
| Breach statement that's vague about versions and dates | Name exact versions, time window and actions, as Bitwarden did for its CLI on 2026-04-22 |

## Key takeaways

- Trust = transparency (design doc, open code, honest threat model) + process (signed builds, disclosure policy, provenance) + later an audit.
- Price bands: $1.30-$5/month for subscriptions; a one-time licence is a viable way to stand out for an offline app.
- The privacy policy must describe server-visible data precisely: zero-knowledge isn't zero data.
- The EU CRA makes vulnerability handling a legal duty: reporting from Sept 2026, everything else from Dec 2027.

## Feature ideas to reuse

- An in-app "Security & Privacy" page linking the design doc, audit, source code and policy.
- Read-only mode after a subscription lapses (good for any paid data app).
- A built-in diagnostics export that **strips secrets** for support tickets.
- Ed25519 offline licence keys, shared with the update-manifest verifier.

## FAQ

**Do I need to open-source a security app to sell it?**
No, but you need some way for experts to check your claims: a public design document, a published file format, and ideally an open crypto core or a published audit.

**Subscription or one-time licence?**
One-time (with a period of updates) fits an offline app with no server costs; a subscription fits when you run sync servers. Never make data access depend on either.

**What must the privacy policy list?**
Every network call the app makes, what the server (if any) can see, processors, retention and contact. Generate the list from the code if you can (worked example).

**When does the EU Cyber Resilience Act affect me?**
Reporting of actively exploited vulnerabilities applies from 2026-09-11 for products on the EU market; the main obligations from 2027-12-11. Check the classification of your product and get advice.

**How much does an audit cost?**
Often five figures (unverified); scope it to the crypto core and parsers first. See [[Security Audit Worked Example]].

**Is a bug bounty worth it for a small product?**
Start with `security.txt`, a disclosure policy and a hall of fame; add paid bounties once you have triage time and budget.

**What should I never say in marketing?**
"Military-grade", "unhackable", or "zero-knowledge" without a design document that proves it.

**What should a breach notice contain?**
Exact affected versions and time window, what data was or wasn't affected, what users must do, and when you'll update them. See the incident plan in [[Security Mistakes, Incidents and Threat Model]].

**Can a solo developer sell a VPN on the App Store?**
Apple's guideline 5.4 has required VPN apps to come from developers enrolled as an organisation (unverified for 2026 wording). Check before planning one.

**Can I take payments inside a Chrome extension?**
Not through the Chrome Web Store. Use a merchant of record on your site and a signed entitlement the extension verifies offline (worked example 2).

**Does selling to the UK, EU and US need three privacy policies?**
Usually one policy that covers GDPR/UK GDPR rights and adds a US state-law section (for example California) is enough for a small app. Get local advice for your exact case.

## Unverified / changes fast

- All prices come from third-party sites (late 2026); vendors change plans often.
- Store rules quoted in "Store and platform rules" (Apple 5.4 organisation requirement, Google Play VPN and Accessibility policies, browser Ed25519 WebCrypto versions).
- UK DMCC Act enforcement details and fine ceilings; check the CMA's current guidance.
- Audit costs ("five figures USD+") are an impression; get quotes.
- CRA classification of password managers as Annex III Class I comes from law-firm and vendor commentary; the micro-enterprise/open-source relief note is general knowledge.
- RFC 9116 required fields (`Contact`, `Expires`) are from general knowledge.
- Bitwarden's HackerOne programme wording (private vs public).

## Real-world references

- [[Postmortems - Security Breaches in Password Managers and Auth]] - LastPass ICO fine (2025-12-11), mSecure (2026-11: publish crypto details before an incident), Bitwarden CLI statement (2026-04-22: a fast, precise notice), LastPass via Klue (2026: CRM data is breach surface).
- [[Reference Repos - Security and Password Apps]] - Group 8 whitepapers and audits to benchmark your security page against.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] - how 1Password and Bitwarden explain their designs publicly.
- [[Platform Policies and Guidelines Directory]] - store policies for apps that handle credentials.
- RFC 9116 (security.txt) - https://www.rfc-editor.org/rfc/rfc9116
- Bitwarden Security Whitepaper - https://bitwarden.com/help/bitwarden-security-white-paper/
- EU Cyber Resilience Act reporting start - https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en

## Sources

Checked 2026-11 unless noted.
- https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2025/12/password-manager-provider-fined — LastPass fine and the ICO's reasoning
- https://www.theregister.com/2025/12/11/lastpass_ico_fine/ — proposed £2.6M reduced by 30%
- https://bitwarden.com/help/is-bitwarden-audited
- https://bitwarden.com/blog/third-party-security-audit/
- https://proton.me/blog/es-419/pass-open-source-security-audit
- https://agilebits.github.io/security-design/
- https://bitwarden.com/help/bitwarden-security-white-paper/
- https://www.thurrott.com/?p=332249
- https://cybernews.com/password-managers/1password-review/1password-pricing/
- https://vpnoverview.com/news/1password-price-increase-march-27/
- https://tech-insider.org/1password-vs-bitwarden-vs-dashlane-2026/
- https://cybernews.com/password-managers/nordpass-review/nordpass-pricing/
- https://www.security.org/password-manager/proton-pass/
- https://developer.apple.com/app-store/review/guidelines/
- https://docs.velopack.io/packaging/signing
- https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en
- https://www.dashlane.com/blog/cyber-resilience-act-password-managers
- https://cms.law/en/int/legal-updates/does-the-eu-cyber-resilience-act-apply-to-your-product-scope-definitions-and-the-product-classification-system-explained
- https://nsec.rocks/docs/api/nsec.cryptography.signaturealgorithm
- https://developer.chrome.com/docs/webstore/program-policies — single purpose, Limited Use, remote code (check current text)
- https://www.gov.uk/government/collections/digital-markets-competition-and-consumers-act-2024 — DMCC Act (UK)
- https://www.ftc.gov/business-guidance/privacy-security/data-security — FTC data security guidance (US)

## Related

- [[Template - Chrome MV3 Extension]] — for the paid extension example
- [[Breach Checking with HIBP k-Anonymity]] — the free feature in that example
- [[Discord Bot Monetisation and Growth]] — selling security add-ons for bots

- [[Monetisation and Payments]] — checkout and payment providers
- [[Pricing Models for Desktop Utilities]] — pricing in general
- [[Where to Sell Desktop Software]] — stores and merchants of record
- [[Licensing and Anti-Piracy]] — licence design
- [[GDPR and Data Protection for Small Apps]] — privacy law basics
- [[Legal and Ops for Indie Software]] — terms, company, ops
- [[Secure Auto-Update and Supply-Chain Safety]] — signed builds and provenance
- [[Security Mistakes, Incidents and Threat Model]] — the incident plan
- [[Password Manager Teardowns]] — competitors
- [[Security Audit Worked Example]] — what an audit report looks like and how to publish it
- [[Security Apps MOC]]
