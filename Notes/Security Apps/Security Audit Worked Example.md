---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, audit, selling]
source: claude-chat
cssclasses: [sec-security]
type: walkthrough
summary: "What a third-party security audit of an app that holds secrets looks like, with a full mock report of realistic findings against the PMV v1 encrypted-vault code (as used by an encrypted journal) (KDF-cost DoS, cloud-synced .prev backups, unbound quick-unlock blobs, parser gaps), plus how to scope, triage, fix with regression tests, retest and publish, and which firms and price ranges to expect (unverified)."
use-when: ["preparing an authenticator, encryptor, encrypted notes app, password manager or other security app for its first external audit", "reading an audit report and deciding what to fix first", "writing regression tests and a public summary for audit findings", "budgeting for an audit and shortlisting firms", "self-reviewing the PMV v1 code before paying anyone"]
stack: [csharp, dotnet, nsec]
level: intermediate
---

# Security Audit Worked Example

An audit is the trust signal buyers of security software look for after open source. This note shows what you get back, using a **mock** report against the code in [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] as shipped in an encrypted journal app ("ExampleJournal"), then walks through fixing and publishing. The worked example at the end audits a different product, a TOTP authenticator, to show the method carries across app types.

> [!warning] Mock report
> The report in section 3 is invented for teaching. The findings are real weaknesses in the sample code as written in this vault (checked against it on 2026-11-28), but no firm produced them. Never present a self-review as a third-party audit.

> [!summary] TL;DR
> - Real reports share one shape: executive summary, scope with a **commit hash**, methodology, a findings table (ID, title, severity, status), then one page per finding with description, impact, reproduction and recommendation. Retests add a status column.
> - Typical results for a small secrets-app scope (password managers, authenticators, encryptors): **5-12 findings, mostly Medium and below** (Cure53's 2025-2026 reports for Passbolt, Psono and ExpressKeys fall in that range). "Zero findings" is suspicious, not impressive.
> - The PMV v1 sample code has at least two Medium issues an auditor would find quickly: **unbounded total KDF cost across 8 slots** (DoS) and **`File.Replace` leaving a `.prev` copy in the synced cloud folder** (old password keeps working).
> - Triage by severity × exposure, fix with a **regression test per finding ID**, ask for a retest, then publish the full report or an honest summary with the status of every finding.
> - Budget (all **unverified**): a 5-10 day crypto + code review at a boutique firm, roughly £6k-£20k on UK quotes (other regions vary; get local quotes); top-tier firms more. Open-source projects may qualify for funded audits (OSTIF, NLnet-funded reviews).

## Use this note when

- You are about to request quotes, or you just received a report.
- You want a realistic self-review of the PMV code first ([[Security Code Review Checklist - Apps That Hold Secrets]] is the checklist; this note shows the output).

Read instead:
- Trust signals, security page and SECURITY.md templates: [[Selling a Security App]].
- Threat model the auditor will ask for: [[Security Mistakes, Incidents and Threat Model]].
- General review habits: [[Code Review for a Solo Developer]].

## 1. Scoping and preparing

| Decide | Recommended for a first audit |
|---|---|
| Type | White-box: source code + design review, not a black-box pentest. Crypto bugs are found by reading code |
| Scope | Vault format + crypto core, import parsers, quick unlock, update verifier. Leave UI chrome out |
| Size | 2-4k lines of core code → 5-10 person-days |
| Deliverables you hand over | Design doc, threat model, build steps, test vectors, fixture vault, fuzz harness ([[Fuzzing the Vault Parser]]), a **frozen commit hash** |
| Deliverables you ask for | A report you may publish in full, a retest after fixes, a short call to walk through findings |
| Timing | Code freeze for the audit window; don't merge into the audited branch |

Prepare a one-page brief:

Not run — check before use.
```text
Product: ExampleJournal 1.0 (Windows, C# .NET 9, NSec 26.4.0)
Commit: <40-char hash>   Branch: audit/2026-12
In scope: src/ExampleJournal.Core (PmvCrypto, PmvHeader, PmvVault, PmvFile, VaultMerge),
          src/ExampleJournal.Desktop/QuickUnlock, src/ExampleJournal.Import, src/ExampleJournal.Update
Out of scope: UI styling, website, payment flow
Threats we care about: stolen vault file, hostile cloud folder, malicious import file,
                       same-user malware (partial, documented), update hijack
Known accepted risks: strings not wipeable in .NET; rollback detection is advisory
Test material: tests/fixtures/v1-sample.pmv (password: test-only-password-1), RFC vectors
```

## 2. What a report looks like

| Section | Contents |
|---|---|
| Cover / version | Client, product, dates, report version (v1.0 initial, v1.1 after retest) |
| Executive summary | 1 page in plain English: what was tested, overall impression, counts by severity |
| Scope | Repos, **commit hashes**, files, what was excluded, time spent |
| Methodology | Manual review, tooling (fuzzers, static analysis), threat assumptions |
| Findings overview | Table: ID, title, severity, status |
| Findings detail | Per finding: ID, title, severity (sometimes with difficulty/likelihood), location, description, impact, steps or PoC, recommendation |
| Miscellaneous / hardening | "General weaknesses" that are not exploitable today (Cure53 splits "Identified Vulnerabilities" and "Miscellaneous Issues") |
| Conclusion | Overall posture, what to do next |
| Retest appendix | Status per finding: Fixed / Partially fixed / Accepted risk / Not fixed, with the fix commit |

Severity scales differ: Cure53 uses Info/Low/Medium/High/Critical; Trail of Bits pairs severity with *difficulty*; some firms add CVSS 3.1/4.0 vectors. Ask which one at quote time.

## 3. Mock report: PMV v1 core

**ExampleJournal Core — Source Code Audit — Report v1.0 (MOCK)**
Scope: `ExampleJournal.Core` and `QuickUnlock` at commit `<hash>`, 6 person-days. Methodology: manual review against the PMV v1 spec, libFuzzer via SharpFuzz on `PmvVault.Parse` for 4 CPU-hours, targeted tests.

**Executive summary.** The design is sound: random vault key in AEAD-wrapped key slots, KDF parameters bound into slot AD, whole header authenticated as body AD, bounds checked before KDF work. No issue allowed decryption without the password. Two Medium issues affect availability and the effect of a password change; the rest are hardening.

| ID | Title | Severity | Status (v1.0) |
|---|---|---|---|
| PMV-01-001 | Total KDF work across key slots is unbounded (DoS) | Medium | Open |
| PMV-01-002 | `.prev` backup written into the synced folder keeps old key slots | Medium | Open |
| PMV-01-003 | Quick-unlock blob survives password change | Low | Open |
| PMV-01-004 | Header records marked required are not enforced | Low | Open |
| PMV-01-005 | Password bytes held in unpinned arrays | Low | Open |
| PMV-01-006 | `RotateVaultKey` silently drops extra slots | Low | Open |
| PMV-01-007 | TLV type `0xFF` accepted as optional, spec reserves `0x80`-`0xFE` | Info | Open |
| PMV-01-008 | Rollback state file is unauthenticated | Info | Accepted (documented) |
| PMV-01-009 | No key commitment on wraps or body | Info | Accepted (v2 roadmap) |
| PMV-01-010 | Leftover `.tmp` files after a crash sync to the cloud | Info | Open |

### PMV-01-001 — Total KDF work across key slots is unbounded (Medium)

*Location:* `PmvHeader.ParseSlot`, `PmvVault.UnlockWithPassword`.
*Description:* Each slot's Argon2id parameters are bounded (m ≤ 4,194,304 KiB, t ≤ 64), but a header may hold 8 password slots and `UnlockWithPassword` derives a key for **each** in turn. A crafted file with eight 4 GiB / t = 64 slots makes the app attempt up to 8 × 4 GiB allocations and many minutes of CPU per unlock attempt.
*Impact:* Anyone who can place a file in the user's vault folder (shared cloud folder, email attachment) freezes or crashes the app; repeated on every launch if the file is the default vault. No confidentiality impact.
*Reproduction:* Build a header with 8 type-1 slots at the maximum values (wrapped keys can be random); open it and type any password.
*Recommendation:* Enforce a **total** cost budget at parse time (sum of `m_kib × t` across password slots), cap single-slot memory at what the device can afford (ask before > 1 GiB), try slots in ascending cost order, and run the KDF cancellable off the UI thread.

### PMV-01-002 — `.prev` backup in the synced folder keeps old key slots (Medium)

*Location:* `PmvFile.SaveAtomic` → `File.Replace(tmp, path, path + ".prev", ...)`.
*Description:* The replaced file is kept as `vault.pmv.prev` **next to the vault**, which is usually inside OneDrive/Dropbox. After a password change, the cloud keeps a copy (and the provider's version history keeps more) that opens with the **old** password. Section 7.2 of the spec advises against backups in the synced folder; the save helper contradicts it.
*Impact:* A user who changes a leaked password remains exposed to anyone with the old password and access to the cloud folder.
*Recommendation:* Pass `null` as the backup name to `File.Replace` (or write the backup to `%LOCALAPPDATA%`), delete stale `.prev` files on startup, and on password change explain that cloud version history may still hold older copies and offer vault-key rotation.

### PMV-01-003 — Quick-unlock blob survives password change (Low)

*Location:* `HelloQuickUnlock.EnrolAsync`.
*Description:* The blob is bound only to `vault_id` (AES-GCM AD and DPAPI entropy). A password change rewraps slots but keeps the vault key, so an existing blob still unlocks the vault. The spec's pitfall list says to invalidate blobs, but the code has no binding to make that automatic.
*Impact:* Someone who enrolled Windows Hello on a shared PC before the password change keeps access.
*Recommendation:* Include a `slot_set_hash = SHA-256(all slot values)` in the blob's AD and compare on use; delete blobs on password change and rotation.

### PMV-01-004 — Required header records not enforced (Low)

*Location:* `PmvHeader.Parse`.
*Description:* The spec marks `saved_at` (0x03), `cipher` (0x04) and `pw_normalisation` (0x05) as required; the parser only requires 0x01 and 0x02. A file without 0x05 is accepted and NFC is assumed.
*Impact:* Today none (both defaults match v1). In a later version with a second normalisation or cipher, a stripped record could make the app guess wrong. The header is body AD, so this cannot alter decrypted data.
*Recommendation:* Require all records the spec marks required; add tests that remove each one.

### PMV-01-005 — Password bytes in unpinned arrays (Low)

*Location:* `PmvCrypto.PasswordBytes`.
*Description:* `Encoding.UTF8.GetBytes` returns a normal heap array. It is wiped in `finally`, but the GC may have copied it during compaction first.
*Recommendation:* Allocate with `GC.AllocateArray<byte>(n, pinned: true)` and encode into it with `Encoding.UTF8.GetBytes(string, Span<byte>)`. Accept that the source `string` remains unwipeable ([[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).

### PMV-01-006 — `RotateVaultKey` drops extra slots (Low)

*Description:* Rotation clears all slots and recreates only password + recovery. Extra slots (a PBKDF2 FIPS slot, a second password, a hardware-key slot) vanish without warning.
*Recommendation:* List slots that cannot be rewrapped without their secret, ask the user to re-enrol them, and show the result before saving.

### Miscellaneous (Info)

- **PMV-01-007:** `(type & 0x80) != 0` treats `0xFF` as optional; reserve and reject it, or update the spec.
- **PMV-01-008:** `state.json` (highest revision seen) is plain JSON; same-user malware can edit it. Accepted and documented as advisory.
- **PMV-01-009:** No key commitment. Low risk for a single-key local vault; needed before server sync or sharing ([[Password Manager Architecture]]).
- **PMV-01-010:** A crash leaves `.vault.pmv.<guid>.tmp` in the synced folder. They are encrypted, but they multiply old slot sets. Clean up on startup.

**Conclusion.** Fix 001 and 002 before release; 003-006 in the same cycle; schedule 009 with v2. Fuzzing found no crashes in the outer parser within the time spent.

## 4. Triage

| Severity | Rule of thumb | Fix window |
|---|---|---|
| Critical / High | Data readable or keys exposed without the password; remote code execution | Before any release; tell existing users if shipped |
| Medium | Real impact with preconditions (file planted, local access, DoS) | Before the release that publishes the report |
| Low | Defence in depth, unlikely conditions | Same cycle if cheap |
| Info | Hardening, design notes | Backlog with a decision recorded |

For each finding, create an issue titled with the ID (`PMV-01-001: total KDF budget`), link the commit, write the regression test first, and record a decision for anything you don't fix (an [[Architecture Decision Records|ADR]] works).

## 5. Fixes with regression tests

Not run — check before use.
```csharp
// PMV-01-001: total cost budget, checked in PmvHeader.Parse after all slots are read.
public static class KdfBudget
{
    public const long MaxTotalKiBPasses = 4_194_304L * 4;       // e.g. at most "4 GiB x 4 passes" in total
    public static void Check(IReadOnlyList<KeySlot> slots)
    {
        long total = 0;
        foreach (var s in slots.Where(s => s.Type == SlotType.PasswordArgon2id))
            total = checked(total + (long)s.MKiB * s.T);
        if (total > MaxTotalKiBPasses) throw new InvalidDataException("Key slots ask for too much work");
    }
}

// PMV-01-004 + 007: stricter required set and reserved type.
static readonly byte[] Required = [0x01, 0x02, 0x03, 0x04, 0x05];
// in Parse: if (type == 0xFF) throw new InvalidDataException("Reserved TLV type");
//           if (Required.Any(t => !seen.Contains(t))) throw new InvalidDataException("Required fields missing");

// PMV-01-002: no backup file next to the vault.
File.Replace(tmp, path, destinationBackupFileName: null, ignoreMetadataErrors: true);

// PMV-01-005: pinned password bytes.
public static byte[] PasswordBytes(string password)
{
    var nfc = password.Normalize(NormalizationForm.FormC);
    var buf = GC.AllocateArray<byte>(Encoding.UTF8.GetByteCount(nfc), pinned: true);
    Encoding.UTF8.GetBytes(nfc, buf);
    return buf;
}
```

Not run — check before use.
```csharp
public class AuditRegressionTests
{
    [Fact] // PMV-01-001
    public void Eight_max_cost_slots_are_rejected_before_any_kdf()
    {
        var file = TestVaults.WithSlots(Enumerable.Range(1, 8)
            .Select(i => TestVaults.Argon2Slot((byte)i, mKiB: 4_194_304, t: 64)));
        var sw = Stopwatch.StartNew();
        Assert.Throws<InvalidDataException>(() => PmvVault.Parse(file));
        Assert.True(sw.ElapsedMilliseconds < 100, "Parse must not run a KDF");
    }

    [Theory] // PMV-01-004
    [InlineData(0x03)] [InlineData(0x04)] [InlineData(0x05)]
    public void Missing_required_record_is_rejected(byte type) =>
        Assert.Throws<InvalidDataException>(() => PmvHeader.Parse(TestVaults.HeaderWithout(type)));

    [Fact] // PMV-01-002
    public void Save_leaves_no_prev_file_in_vault_folder()
    {
        using var dir = new TempDir();
        var path = Path.Combine(dir.Path, "vault.pmv");
        PmvFile.SaveAtomic(path, TestVaults.Sample(), _ => true);
        PmvFile.SaveAtomic(path, TestVaults.Sample(), _ => true);
        Assert.Empty(Directory.GetFiles(dir.Path, "*.prev"));
        Assert.Empty(Directory.GetFiles(dir.Path, "*.tmp"));
    }

    [Fact] // PMV-01-003
    public async Task Quick_unlock_blob_fails_after_password_change()
    {
        var (vault, blob) = await TestVaults.EnrolledQuickUnlockAsync();
        vault.ChangePassword("test-only-password-1", "test-only-password-2");
        Assert.Null(await HelloQuickUnlock.TryUnlockAsync(blob, vault.Header));
    }
}
```

Name test files or traits after the finding IDs, so the retest can point at them and future refactors can't silently undo a fix.

## 6. Retest and publish

1. Send the fix commits and test names; the firm updates the status column (report v1.1).
2. Publish on your security page ([[Selling a Security App]]): the **full PDF** if the firm allows (best), otherwise a summary like:

Not run — check before use.
```markdown
## Independent audit — December 2026
Auditor: <firm>, 6 person-days, source review of ExampleJournal Core at commit <hash>.
Result: 10 findings — 0 critical, 0 high, 2 medium, 4 low, 4 informational.
All medium and low findings are fixed in 1.0.1 (retested 2027-01-15).
Two informational items are accepted risks, explained below.
Full report: /security/audit-2026-12.pdf
```

3. If a finding affected a shipped version: publish a GitHub Security Advisory (can request a CVE), add a changelog line, and email users if their data could be at risk. EU CRA reporting duties for actively exploited vulnerabilities apply from 2026-09-11 if you sell in the EU ([[Selling a Security App]]).
4. Don't over-claim: "audited" covers the scoped commit only. Say which version and which components.

## 7. Firms and costs (all unverified)

| Firm | Base | Known for | Notes |
|---|---|---|---|
| Cure53 | Berlin | Many public password-manager reports (Passbolt, Psono, Proton Pass, ExpressKeys, KeePassium) | Publishes reports on its site; common choice for app vendors |
| Trail of Bits | US | Cryptography and Rust/C++ reviews | Higher price band |
| NCC Group (incl. Cryptography Services) | UK (Manchester HQ), international offices | Crypto reviews, large firm | |
| Radically Open Security | Netherlands, non-profit | Open-source audits, often NLnet-funded | Good fit for open-source projects |
| X41 D-Sec, Quarkslab, Doyensec, Include Security, 7ASecurity | DE / FR / US-EU | Code audits, fuzzing, mobile | Ask for crypto experience specifically |
| Local pentest firms (e.g. CREST members in the UK; similar accreditations elsewhere) | Your region | Web/API pentests | Accreditations matter for public-sector buyers, less for crypto depth |

Price guide (**unverified**, from general market knowledge; get quotes):
- Senior tester / crypto reviewer day rates: roughly £900-£1,800 in the UK; EU and US rates vary by firm and region, so compare local quotes.
- 5-10 day white-box review of a small core: roughly £6k-£20k at a UK boutique firm (convert and compare local quotes elsewhere); larger firms often quote more.
- Retest: usually 1-2 days.
- Funded routes for open-source projects: OSTIF (Open Source Technology Improvement Fund) and NLnet/NGI-funded reviews by Radically Open Security — eligibility and 2026 availability **unverified**.
- Cheaper trust steps first: a bug bounty or a `security.txt` + hall of fame, and a published design doc.

## Checklist

- [ ] Self-review done with [[Security Code Review Checklist - Apps That Hold Secrets]]; the issues in section 3 already fixed.
- [ ] Brief with scope, frozen commit, threat model, fixtures, fuzz harness.
- [ ] Contract allows publishing the full report; retest included.
- [ ] Every finding has an issue, a regression test named after its ID, and a status.
- [ ] Accepted risks recorded with reasons.
- [ ] Public summary states version, scope, counts, fix status and date.
- [ ] Security page and SECURITY.md updated; advisory filed for shipped bugs.

## Worked example

The mock report above covers a password-manager vault. The same process applies to any small security product. Here it is applied to a different, common case: **a desktop TOTP authenticator with an optional sign-in server** (the app from [[TOTP Authenticator Build Guide]]), carried from brief to published summary for one finding.

**Step 1 - brief (one page).**

```text
Product: an example authenticator 2.0 (Windows, C# .NET 9) + small ASP.NET Core API for account TOTP sign-in
Commit: <40-char hash>   Branch: audit/2027-02
In scope: src/Otp (HOTP/TOTP, Base32, otpauth parser, migration import), src/Vault (encrypted seed store),
          src/Api/TotpVerifier and its endpoint
Out of scope: UI, marketing site, billing
Threats: stolen seed file, malicious QR/import data, server-side code guessing and replay
Test material: RFC 4226 / 6238 vectors, fuzz corpus for otpauth:// and otpauth-migration://
```

Scope sizing: about 2,500 lines of core code plus one endpoint, so 4-6 person-days.

**Step 2 - the finding as the auditor writes it.**

```text
AUTH-01-002  Medium  TOTP code accepted twice under concurrent requests
Location: TotpVerifier.Verify + LoginController.TotpStep
Description: lastUsedCounter is read, the code checked, then the counter written in a separate statement.
Two requests with the same code that arrive within a few milliseconds both read the old counter and both pass.
Impact: a phished or shoulder-surfed code can be replayed once by an attacker racing the user.
Recommendation: make "check counter and store new counter" one atomic database operation.
```

**Step 3 - regression test first, then the fix.**

Not run — check before use.
```csharp
[Fact] // AUTH-01-002
public async Task Same_code_is_accepted_only_once_under_concurrency()
{
    var (api, user, seed) = await TestServer.WithTotpUserAsync();
    string code = Otp.Totp(seed, DateTimeOffset.UtcNow);
    var results = await Task.WhenAll(Enumerable.Range(0, 20).Select(_ => api.SubmitTotpAsync(user, code)));
    Assert.Equal(1, results.Count(r => r.Success));
}
```

Not run — check before use.
```csharp
// Fix: compare-and-set in one statement. The row only changes if the stored counter is still lower.
long? matched = TotpVerifier.Verify(seed, submitted, DateTimeOffset.UtcNow, lastUsedCounter: currentFromDb);
if (matched is null) return Fail();
int rows = await conn.ExecuteAsync(
    "update totp_factors set last_counter = @matched where user_id = @userId and last_counter < @matched",
    new { matched, userId });
if (rows == 0) return Fail();        // another request already used this (or a later) counter
return Success();
```

**Step 4 - retest and summary.** Send the commit and the test name; the auditor marks AUTH-01-002 "Fixed" in report v1.1. The public summary line reads: "Medium: TOTP code could be replayed by a concurrent request. Fixed in 2.0.1 (atomic counter update); retested." Name the version, not just "fixed".

**Step 5 - carry the lesson across products.** The same compare-and-set rule applies to any single-use secret: email sign-in links, device-registration codes ([[Server Sync Design for End-to-End Encrypted Apps]]), refresh-token rotation, licence activation counts. Add a concurrency test like the one above for each.

## Worked example 3: a web secure-share app (key in the URL fragment)

A different product type: a small web/SaaS app that shares an encrypted note through a link like `https://share.example/n/AbC123#k=<base64url key>`. The browser encrypts with WebCrypto AES-GCM, uploads ciphertext, and the key never reaches the server because fragments are not sent in HTTP requests. Typical findings an auditor writes for this shape:

| ID | Title | Severity | Why |
|---|---|---|---|
| SHR-01-001 | Third-party analytics script on the note page can read `location.hash` | High | Any script on the page sees the fragment; the "server never sees the key" claim is false for the analytics vendor |
| SHR-01-002 | No Content-Security-Policy; inline scripts allowed | Medium | One XSS reads every opened note's key |
| SHR-01-003 | "Burn after reading" deletes on fetch, so link-preview bots (chat apps, mail scanners) burn notes | Medium (availability) | Require a click-to-reveal POST, not a GET |
| SHR-01-004 | Fragment stays in browser history and is synced to other devices | Low | Strip it with `history.replaceState` after reading |
| SHR-01-005 | Note IDs are 6 characters, enumerable | Low | Use 128-bit random IDs; rate-limit fetches |
| SHR-01-006 | Ciphertext size reveals note length exactly | Info | Pad to buckets (e.g. 1 KiB) if length matters |

Fix for 001, 002 and 004 together. Not run — check before use.
```ts
// note-page.ts: runs on a page served with
//   Content-Security-Policy: default-src 'none'; script-src 'self'; connect-src 'self';
//                            style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'
//   Referrer-Policy: no-referrer
// and NO third-party scripts at all on this route.
const params = new URLSearchParams(location.hash.slice(1));
const keyB64 = params.get("k");
history.replaceState(null, "", location.pathname);        // remove the key from the address bar and history
if (!keyB64) throw new Error("Missing key");

const raw = Uint8Array.from(atob(keyB64.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const key = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
raw.fill(0);

const res = await fetch(`/api/notes/${encodeURIComponent(location.pathname.split("/").pop()!)}/open`, { method: "POST" });
const blob = new Uint8Array(await res.arrayBuffer());     // layout: 12-byte IV || ciphertext+tag
const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: blob.slice(0, 12) }, key, blob.slice(12));
document.querySelector("#note")!.textContent = new TextDecoder().decode(plain);   // textContent, never innerHTML
```

Regression tests for this product are mostly end-to-end: a Playwright test that loads the note page and asserts the response headers include the CSP, that no request leaves for another origin, and that `location.href` has no `#` after load.

## Severity calibration across app types

Auditors and self-reviewers often over- or under-rate. Use this table to sanity-check a severity before arguing with a report.

| Finding | Password manager / encryptor | Authenticator | Web secure-share | Discord bot | Roblox game |
|---|---|---|---|---|---|
| Secret readable without the password/key | Critical | Critical (seeds) | Critical (notes) | High (bot token leak = takeover) | n/a |
| Remote code execution via a parsed file | Critical | Critical | Critical (server) | Critical | n/a |
| Client trusted for a server decision | High (sync server) | High (sign-in server) | High | High (permission checks) | High (remote trusts client values: currency, damage) |
| Replay of a one-time code or receipt | Medium | Medium | Medium | Medium (button interactions reused) | High (purchase granted twice or not at all) |
| DoS by crafted input | Medium | Medium | Medium | Medium (rate limits) | Medium (server remote spam) |
| Secrets in logs | Medium-High | Medium | Medium | High (token in logs) | Low-Medium (DataStore keys, webhook URLs) |
| Missing hardening (no CSP, no pinning, weak defaults) | Low-Medium | Low | Medium | Low | Low |

## Self-audit pipeline before you pay anyone

Run these on every pull request; hand the configuration to the auditor so they spend time on logic, not on what tools find for free.

| Layer | .NET | TypeScript / Node | Rust | Roblox (Luau) |
|---|---|---|---|---|
| Static analysis | Roslyn analyzers + `<AnalysisMode>All</AnalysisMode>`, CodeQL, Semgrep | ESLint with `eslint-plugin-security`, CodeQL, Semgrep | `cargo clippy -D warnings` | `selene`, `luau-lsp` strict mode |
| Vulnerable dependencies | `dotnet list package --vulnerable --include-transitive` | `npm audit --omit=dev`, OSV-Scanner | `cargo audit`, `cargo deny` | Wally deps reviewed by hand |
| Secret scanning | gitleaks or GitHub secret scanning with push protection | same | same | same (webhook URLs, Open Cloud keys) |
| Fuzzing | SharpFuzz + libFuzzer ([[Fuzzing the Vault Parser]]) | Jazzer.js | `cargo fuzz` | n/a; property tests on server validators |
| SBOM | CycloneDX `dotnet-CycloneDX` | `@cyclonedx/cyclonedx-npm` | `cargo cyclonedx` | n/a |

Publishing a `security.txt` (RFC 9116) and a disclosure policy costs nothing and is usually the first thing an auditor or researcher checks. Not run — check before use.
```text
# served at https://example.com/.well-known/security.txt
Contact: mailto:security@example.com
Expires: 2027-12-01T00:00:00.000Z
Encryption: https://example.com/pgp-key.txt
Policy: https://example.com/security/policy
Acknowledgments: https://example.com/security/thanks
Preferred-Languages: en
Canonical: https://example.com/.well-known/security.txt
```

## What great looks like (audit readiness)

- [ ] A one-page brief with scope, frozen commit, threat model and accepted risks exists before the kick-off call.
- [ ] Every crypto primitive comes from a vetted library and is listed with its version (NSec/libsodium, WebCrypto, RustCrypto, BouncyCastle) ([[Crypto Libraries - Don't Roll Your Own]]).
- [ ] KDF parameters are written down with the date chosen and the benchmark that justified them (current OWASP minimum for Argon2id: 19 MiB, t=2, p=1; vaults usually go far higher).
- [ ] Test vectors and a fixture file (with a test-only password) are in the repo.
- [ ] The self-audit pipeline above runs in CI and is green.
- [ ] The release pipeline (signing, update manifest) is in scope or explicitly out of scope with a reason.
- [ ] Findings tracker template ready: ID, severity, owner, fix commit, test name, status, public note.
- [ ] Contract allows full publication and includes a retest.

## Common AI mistakes when asked to "audit" code

| Mistake | Effect | Do instead |
|---|---|---|
| Listing generic OWASP Top 10 items without locations | Looks thorough, finds nothing | Every finding names a file, function and a reproduction |
| Rating every issue High | Real issues get lost | Use the calibration table; explain the precondition |
| Flagging "AES-256 is weak, use quantum-safe" | Symmetric 256-bit keys are fine against known quantum attacks | Point at the actual asymmetric exchange if there is one ([[Post-Quantum Crypto for App Developers]]) |
| Suggesting a custom fix to a library primitive | Introduces new bugs | Fix the usage, not the library; upgrade the library if it is the bug |
| "Fixing" by catching and ignoring exceptions | Hides tampering | Fail closed with a clear error |
| Calling its own output an audit | Misleads buyers, may breach consumer law | Label it "internal review (AI-assisted)" |
| Missing concurrency and replay bugs | The most common Medium in auth code | Add a parallel-request test for every single-use secret |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Auditing a moving branch | Freeze a commit; report it |
| Scoping the whole app on a small budget | Core + parsers + update path only |
| Hiding Medium findings in the public summary | Publish counts and statuses honestly; buyers read the PDF |
| "Fixing" by changing the test the auditor wrote | Keep the regression test as written; change code |
| Calling a self-review or an AI review an audit | Say "internal review" |
| Re-auditing never | Re-audit after major format or crypto changes (v2 server sync, sharing) |
| Treating Info items as noise | They become next year's Medium when the design grows |

## FAQ

**When is a product ready for its first external audit?**
When the format and crypto core are frozen, the self-review checklist is done, fixtures and a fuzz harness exist, and you can name a commit. Auditing a moving target wastes the budget.

**White-box or black-box?**
White-box (source and design review) for crypto products. Black-box pentests find web and API issues but rarely key-handling bugs.

**How many findings is normal?**
For a small scope, 5-12, mostly Medium and below. Zero findings usually means a tiny scope or a shallow review.

**Can I publish only the summary?**
You can, but buyers trust the full PDF more. Negotiate the right to publish in full before signing.

**What if the auditor finds something already shipped?**
Fix it, publish an advisory (GitHub Security Advisories can request a CVE), add a changelog entry, and tell users if their data could be affected.

**Do I need to re-audit after every release?**
No. Re-audit after major format, crypto or architecture changes (server sync, sharing, a new platform), or every one to two years.

**Is an AI or self-review an audit?**
No. Call it an internal review and keep the word "audit" for independent third parties ([[Security Code Review Checklist - Apps That Hold Secrets]]).

**Are there cheaper first steps?**
A published design document, `security.txt` with a disclosure policy, a small bug bounty, and an open fuzz harness. See [[Selling a Security App]].

**Does a Discord bot or Roblox game need an external audit?**
Rarely a paid crypto audit. They benefit more from the self-audit pipeline, a permission review and a focused review of server-side trust (remotes, purchase receipts, token storage). See [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Common Roblox Exploits and How to Stop Them]].

**What should the auditor receive for a web app?**
A staging URL with test accounts, the CSP and header config, the API schema, the source, and a list of third-party scripts per route. Never share production credentials.

**How long should a report stay on the security page?**
Keep every report, dated, with the version it covered. Removing old reports looks like hiding something.

## Unverified / changes fast

- All firm descriptions, day rates and price ranges.
- OSTIF and NLnet funding availability in 2026-2027.
- Finding counts for the Cure53 reports cited come from vendor pages and search snippets; read the PDFs before quoting.
- EU CRA reporting details for your product class ([[Selling a Security App]]).

## Real-world references

- [[Reference Repos - Security and Password Apps]] - Group 8: Bitwarden's audits page (2023-2025 assessments by Cure53, Fracture Labs and others), Vaultwarden threat model, KeePass security page.
- [[Postmortems - Security Breaches in Password Managers and Auth]] - mSecure 2026-11 and LastPass 2022: what happens when design details are not public before an incident.
- [[Postmortems - Supply Chain and Update Failures]] - several of these were in scope of nobody's audit (CI, update hosting); include the release pipeline in scope.
- [[Standards, RFCs and Specs Every App Developer Meets]] - OWASP ASVS as a shared checklist with the auditor.
- Bitwarden compliance and audits - https://bitwarden.com/help/is-bitwarden-audited/
- Cure53 Proton Pass report (format example) - https://cure53.de/pentest-report_proton-pass.pdf

## Sources

Checked 2026-11-28 via search unless noted.
- https://cure53.de/pentest-report_proton-pass.pdf — example report structure (Cure53 format)
- https://psono.com/blog/security-audit-2026 — Cure53, March 2026, 12 findings, none above Low (vendor page)
- https://www.passbolt.com/incidents/passbolt-v5-1-security-audit-results — Cure53 white-box audit, 2025
- https://www.passbolt.com/docs/files/PBL-13-report.pdf — 6 findings (4 vulnerabilities, 2 weaknesses), 2025
- https://www.expressvpn.com/blog/cure53-keys-password-manager-app-audit/ — 12 findings, none above Medium, 2026 (vendor page)
- https://keepassium.com/audit/2024-10-Cure53.pdf — iOS password manager audit, 2024
- https://docs.github.com/en/code-security/security-advisories — publishing advisories and CVEs
- https://www.rfc-editor.org/rfc/rfc9116 — security.txt fields (Contact, Expires required)
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — Argon2id minimums (19 MiB, t=2, p=1), PBKDF2-SHA256 600,000; checked 2026-12-01

## Related

- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — the code under audit
- [[Security Code Review Checklist - Apps That Hold Secrets]] — do this before paying for an audit
- [[Fuzzing the Vault Parser]] — hand the harness to the auditor
- [[Selling a Security App]] — publishing results as a trust signal
- [[Security Mistakes, Incidents and Threat Model]]
- [[Server Sync Design for End-to-End Encrypted Apps]] — scope for the next audit
- [[Code Review for a Solo Developer]]
- [[Security Apps MOC]]
