---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, security, code-review]
source: claude-chat
cssclasses: [sec-security]
type: checklist
summary: "A self-review security checklist for C# apps that hold secrets (authenticators, file encryptors, encrypted notes, secure sharing tools, password managers): review method, ripgrep patterns for crypto and secret-handling mistakes, per-area checklists (crypto, memory, storage, parsers, desktop, browser bridge, network, release, docs), an AI-assisted review prompt and a printable reviewer card."
use-when: ["reviewing your own authenticator, encryptor, encrypted notes app, password manager or other secrets app before a release", "adding a CI grep step that blocks risky APIs", "preparing for a paid security audit", "asking an AI assistant to security-review a diff"]
stack: [csharp, dotnet, powershell, ripgrep]
level: intermediate
---

# Security Code Review Checklist - Apps That Hold Secrets

A checklist for reviewing **your own** app that holds secrets: a 2FA authenticator, a file or folder encryptor, an encrypted notes or journal app, a secure sharing tool or a password manager. It is written for small teams where the author often has to be the reviewer too, and the examples use the C#/.NET reference code in this section. Run it before every release that touches crypto, storage, clipboard, the browser bridge (if any) or the updater. Skip the sections that don't apply to your app type (an offline file encryptor has no browser bridge or server).

> [!summary] TL;DR
> - Review **by asset** (user password → data/vault key → one decrypted item, such as a note, a TOTP seed, a file key or a stored password), a day after writing, grep first, and write a failing test for every finding.
> - The grep table catches the classics: `new Random(`, CBC/ECB, fixed nonces, `==` on tags, secrets in logs/`ToString`, non-atomic writes, `%TEMP%`, disabled TLS validation, `BinaryFormatter`, `Process.Start` on imported URLs, `ArrayPool` without clearing.
> - Every parser of outside data (vault file, CSV, KDBX XML, JSON, otpauth, migration QR, native-messaging messages, update manifest) must be bounded and fuzzed.
> - Check the honesty of your docs as carefully as the code: what you don't protect against, matching KDF/cipher constants, no "military-grade".
> - Keep a findings log; it becomes audit material and a security changelog.

## Use this note when

- You're about to release, or merging a change to crypto, storage, clipboard, browser bridge or updater code.
- You're setting up CI checks or preparing an audit.

Read instead:
- The reference design it checks (an encrypted vault file usable by any secrets app): [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].
- Threat model and incident lessons: [[Security Mistakes, Incidents and Threat Model]].
- General review habits: [[Code Review for a Solo Developer]].

## How to review your own code (when you are also the author)

1. **Wait a day.** Review a diff the day after you wrote it. Your brain needs to forget what you *meant*.
2. **Review by asset, not by file.** Follow the user's password, then the data/vault key, then one decrypted item (a journal entry, an authenticator seed, a file's key), from input to wipe. Draw the path.
3. **Grep first, read second.** Use the patterns below to find hot spots fast.
4. **Write a failing test for every finding** before fixing it, so it can't come back.
5. **Keep a findings log** (`docs/security-review-YYYY-MM.md` in the repo: date, finding, severity, fix commit). Later it is great audit material ([[Selling a Security App]]).
6. Get a second pair of eyes for crypto changes at least once: a paid audit, a security-minded friend, or a public design doc that invites comments.

Severity guide: **Critical** = decrypted contents, keys or the user's password exposed to another party. **High** = exposure needs local access or user interaction. **Medium** = weakens a defence (e.g. KDF floor). **Low** = hygiene.

## Grep patterns (PowerShell / ripgrep)

| Pattern | Why it matters |
|---|---|
| `new Random(`, `Random.Shared` | Non-CSPRNG anywhere near secrets/generator → **Critical** |
| `Aes.Create(`, `CipherMode.CBC`, `CipherMode.ECB` | Unauthenticated modes; should be AEAD |
| `new byte[12]` / `new byte[24]` near `Encrypt` | Possible fixed/zero nonce |
| `SHA256.HashData(` on passwords | Fast hash used as KDF |
| `== ` or `SequenceEqual` on MACs/tags/tokens | Should be `CryptographicOperations.FixedTimeEquals` |
| `ToString()` / `$"…{password` / `Log` / `Debug.WriteLine` / `Console.Write` | Secrets in logs |
| `catch (Exception ex)` → `ex.Message` shown/logged | Exceptions can contain field values or paths |
| `File.WriteAllText` / `File.WriteAllBytes` on vault/export paths | Non-atomic write; plaintext temp files |
| `Path.GetTempPath`, `Path.GetTempFileName` | Plaintext in `%TEMP%` |
| `Clipboard.SetText` | Missing exclusion formats / auto-clear |
| `ProtectedData.Protect(` with `null` entropy | DPAPI blob any same-user process can unprotect (true anyway; entropy just adds a speed bump) |
| `http://` | Plain HTTP anywhere |
| `ServerCertificateCustomValidationCallback` | TLS validation disabled → **Critical** |
| `BinaryFormatter`, `TypeNameHandling` | Deserialization RCE (import paths!) |
| `Process.Start(` with user data | Command injection via URLs ("open website" button) |
| `AllowUnsafeBlocks`, `unsafe`, `Marshal.Copy` | Memory bugs; check bounds |
| `#if DEBUG` around security checks | Checks missing in one build flavour |
| `ArrayPool<byte>.Shared.Return(` without `clearArray: true` | Secret bytes left in pooled buffers |
| `SecureString` | Deprecated guidance (DE0001); usually signals plaintext copies elsewhere |
| `.ToArray()` on spans holding secrets | Unwiped copies |
| `stackalloc` secret buffers without a `finally` wipe | Stack residue |
| `Encoding.UTF8.GetBytes(password)` without a matching `ZeroMemory` | Unwiped password bytes |
| `AesGcm(` with tag size < 16, or `new AesGcm(key)` (obsolete ctor) | Truncated tags / implicit size |
| `GetString(` / `Encoding.*.GetString` on decrypted bodies | Secret becomes an unwipeable string |
| `JsonSerializer.Deserialize<` on untrusted input without options | No `MaxDepth`, case/extra-field surprises |
| `XmlReaderSettings` without `DtdProcessing.Prohibit` | XXE / billion laughs |
| `SetClipboardData` / `Clipboard.SetText` without exclusion formats | History/cloud leak |
| `WDA_` absent from secret windows | Screen capture/share leak (best effort) |
| `PipeOptions` without `CurrentUserOnly` / missing ACL | Other users or processes talk to your pipe |
| `Version.Parse(` in update code | Check rollback logic: equal and lower versions |

Not run — check before use.
```powershell
rg -n --type cs -e "new Random\(" -e "Random\.Shared" -e "CipherMode\.(CBC|ECB)" -e "ServerCertificateCustomValidationCallback" -e "BinaryFormatter" -e "http://" src/
```

A CI gate that fails the build when a banned pattern appears outside an allow-list file:

Not run — check before use.
```powershell
# ci/banned-apis.ps1 - exit 1 if any banned pattern is found in src/ (tests excluded)
$patterns = @('new Random\(', 'Random\.Shared', 'CipherMode\.(CBC|ECB)', 'ServerCertificateCustomValidationCallback',
              'BinaryFormatter', 'TypeNameHandling', 'DtdProcessing\.Parse', 'SecureString', 'http://(?!localhost)')
$rgArgs = @('-n', '--type', 'cs', '--glob', '!**/*Tests*/**')   # don't name it $args (automatic variable)
foreach ($p in $patterns) { $rgArgs += @('-e', $p) }
$hits = & rg @rgArgs src/
if ($LASTEXITCODE -eq 0) { Write-Host $hits; Write-Error "Banned API found"; exit 1 }
exit 0   # rg exits 1 when nothing matched
```

Note: ripgrep's default regex engine has no look-ahead; the `http://(?!localhost)` pattern needs `-P` (PCRE2). Drop it or add `-P` if your rg build supports PCRE2.

## 1. Cryptography

- [ ] Argon2id (or PBKDF2-SHA256 ≥ 600,000) for the password, with params **read from the file** and **bounds-checked before use** (min and max).
- [ ] The password-derived key is used **only** to wrap the random vault key.
- [ ] Every AEAD call gets a **fresh random nonce** from `RandomNumberGenerator` (12 bytes for AES-GCM, 24 for XChaCha). No counters persisted across runs unless proven unique.
- [ ] For AES-GCM: rough count of encryptions per key stays far below 2^32 (re-key / rotate if not).
- [ ] Associated data binds header, slot parameters, vault id and version.
- [ ] Decrypt failures are handled as one generic error; no "padding/MAC invalid" detail to the user.
- [ ] Unicode normalisation is applied consistently (NFC) on create, unlock and change. Test with `é` typed as one vs two code points.
- [ ] No custom primitives, no home-made "encrypt-then-hash", no truncation of tags.
- [ ] Crypto test vectors in CI (RFC 5869 HKDF, RFC 6238 TOTP, Argon2 cross-implementation, file fixture).
- [ ] Constant-time comparison for any MAC/tag/token you check yourself.

## 2. Secrets in memory

- [ ] Vault key and decrypted body in **pinned** `byte[]`, zeroed on lock (`CryptographicOperations.ZeroMemory`).
- [ ] The password string's lifetime is minimal: read → normalise → bytes → wipe bytes. No fields or properties keep it.
- [ ] Lock clears: keys, decrypted JSON, view models holding secrets, reveal toggles, search results, undo stacks, clipboard (if ours).
- [ ] No secrets in `ToString()` overrides, record auto-`ToString` (C# `record` prints all properties!), debugger display attributes or telemetry.
- [ ] Crash/diagnostic export strips secrets (test with a seeded vault and grep the output for known test secrets).

> [!warning] C# records
> `public record TotpEntry(string Issuer, string Secret)` gets a compiler-generated `ToString()` that prints the **secret**. One `logger.LogInformation("{Item}", item)` leaks it. Override `PrintMembers`, or don't use records for secret-bearing types.

## 3. Storage and file handling

- [ ] Atomic save (temp in the same directory → flush → replace), with verify-before-replace.
- [ ] Rolling backups are encrypted; the user can see and delete them. Old backups vs password change is explained.
- [ ] No plaintext ever written: check exports, temp files, `.prev` files, crash logs, the Windows "Recent" list (don't pass exported CSV paths to `SHAddToRecentDocs`).
- [ ] File parsing is bounds-checked; fuzzed for ≥ 1 hour with no crashes ([[Encrypted Vault Build Walkthrough - Vault v1 Spec#10. Testing plan|testing plan]]).
- [ ] Unknown critical fields → reject; unknown optional fields → preserved on save (don't silently drop data from newer versions!).
- [ ] Settings/config file contains no secrets (or is inside the encrypted body).

## 4. Import / export parsers (untrusted input)

- [ ] Size caps on every importer (file size, item count, field length): password CSVs, authenticator backups, note archives.
- [ ] CSV: quoted newlines, BOM, `=cmd|…` formula injection on **export** (prefix cells starting with `= + - @` with `'` when exporting to CSV that users open in Excel).
- [ ] KDBX/XML: XML parser with DTD processing **disabled** (`XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit, XmlResolver = null }`) to block XXE and billion-laughs.
- [ ] JSON: `MaxDepth` set; no polymorphic type handling.
- [ ] `otpauth://` and migration QR parsers fuzzed ([[TOTP Authenticator Build Guide]]).
- [ ] Import preview before commit; duplicate detection; nothing auto-executed (no URLs auto-opened).
- [ ] Plaintext export: confirmation, scary warning, re-authentication, file saved where the user chose, reminder to delete.

## 5. Desktop surface

- [ ] Clipboard: exclusion formats set (`ExcludeClipboardContentFromMonitorProcessing`, `CanIncludeInClipboardHistory` = 0, `CanUploadToCloudClipboard` = 0); timed clear only if the sequence number is unchanged.
- [ ] Auto-lock on idle, session lock, suspend, user switch; tested by actually locking Windows.
- [ ] Secret windows use `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` (best effort, not a guarantee per Microsoft).
- [ ] Quick unlock wraps the **vault key**, invalidated on password change, limited attempts, full password after reboot / N days.
- [ ] "Open URL" uses `Process.Start(new ProcessStartInfo(url) { UseShellExecute = true })` only after validating the scheme is `https`/`http` (no `file:`, `ms-settings:`, custom protocol handlers from imported data).
- [ ] Auto-type: target window title matched; refuses to type into elevated windows it can't verify (UIPI blocks it anyway); aborts if focus changes mid-sequence.
- [ ] Single instance + named pipes/IPC: ACL to current user only, verify client process.

## 6. Browser bridge (if you have one)

- [ ] Native-messaging manifest `allowed_origins` lists only your extension IDs.
- [ ] Host ↔ desktop IPC authenticated (pairing key), messages encrypted + replay-protected (counter/nonce).
- [ ] Origin matching uses the **frame's** origin from the browser, not page-provided data; exact-host default for high-value items.
- [ ] Fill requires a user gesture; inline UI defends against clickjacking ([[Browser Extension Autofill and Pitfalls]]).
- [ ] Host enforces message size limits (Chrome caps host→browser at 1 MB, browser→host at 64 MiB - you should cap far lower).

## 7. Network

- [ ] Only the outbound calls you list in the privacy policy exist (for example: update check, opt-in breach check with k-anonymity, opt-in icon fetch, your own sync server).
- [ ] `HttpClient` has timeouts, size limits on responses, default certificate validation.
- [ ] Icon or favicon fetching (authenticators and password managers) doesn't leak the user's whole account/URL list to one server (fetch on demand, or bundle common icons, or let it be off by default). KeePassXC ships icon-download fallback off by default per its config defaults.
- [ ] Update path: signature + rollback + expiry checks ([[Secure Auto-Update and Supply-Chain Safety]]).

## 8. Build and release

- [ ] Lock files committed, `--locked-mode` in CI, vulnerable-package scan clean.
- [ ] All binaries signed + timestamped; installer signed.
- [ ] Release build has no debug endpoints, test keys, verbose logging, `InternalsVisibleTo` test backdoors.
- [ ] `SECURITY.md` + `security.txt` current.

## 8b. Server and sync (only if you run one)

- [ ] Every client-side decrypt checks the blob's version against the vault's minimum version (no downgrade).
- [ ] Public keys from the server are verified by fingerprint or a signed log before wrapping anything to them.
- [ ] Recovery / escrow keys can't be used without a user-visible, user-approved step.
- [ ] Item and field identifiers are bound into the AD of each encrypted field.
- [ ] Auth endpoints: rate limits, no account enumeration, constant-time comparisons.
- [ ] Server logs contain no ciphertext you don't need, no IPs longer than necessary.

These come straight from the 2026 ETH Zurich malicious-server findings ([[Security Mistakes, Incidents and Threat Model]]).

## 9. Documentation honesty

- [ ] Security page states what you **don't** protect against (malware running as the user, keyloggers, a compromised OS).
- [ ] KDF, cipher and format version described match the code (generate the doc table from constants if you can).
- [ ] No "military-grade" / "unhackable" wording.

## Reviewer's quick card (print it)

```
[ ] Random?      RandomNumberGenerator only
[ ] Nonce?       fresh, random, right size, never reused
[ ] Key use?     one key = one purpose (wrap vs body vs MAC)
[ ] AD?          header + ids + version bound
[ ] Compare?     FixedTimeEquals
[ ] Wipe?        ZeroMemory on every exit path (finally)
[ ] Log?         no secrets, no item fields, no URLs
[ ] Write?       atomic, no plaintext temp
[ ] Parse?       bounded, fuzzed, rejects critical unknowns
[ ] Lock?        everything cleared, tested by real Win+L
```

## AI-assisted review prompt

An AI assistant is a useful second pair of eyes if you give it the asset path and the rules, and you verify every claim. Paste with the diff:

```text
You are reviewing a security-sensitive C# change in a Windows app that holds user secrets
(<authenticator | file encryptor | encrypted notes app | password manager>).
Assets: user password, vault/data key (32 B), decrypted items, recovery key, pairing key (if any), update-signing public key.
Rules: AEAD only (XChaCha20-Poly1305 via NSec or AesGcm), fresh random nonce per encryption, header/ids bound in AD,
Argon2id params bounds-checked before use, secrets in pinned byte[] wiped in finally, no secrets in strings/logs/ToString,
atomic saves, parsers bounded and rejecting unknown critical fields, clipboard exclusion formats + sequence-checked clear,
constant-time comparisons, no Process.Start on unvalidated URLs.
For each finding give: file:line, rule broken, concrete exploit or failure, severity (Critical/High/Medium/Low), minimal fix.
Say "no findings" for areas you checked and found clean. Do not invent APIs; flag anything you are unsure exists.
```

Treat its output as leads, not verdicts: reproduce each finding with a test before fixing.

## Severity examples

| Finding | Severity |
|---|---|
| `new Random()` in a key, recovery-code or password generator | Critical |
| Fixed nonce in body encryption | Critical |
| Header not in AD (params editable) | High |
| Clipboard copy without exclusion formats | High (secrets synced to cloud clipboard) |
| Missing lock on `SessionLock` | High |
| Exception message logs a URL | Medium |
| `ArrayPool` used for a short-lived decrypted buffer | Medium |
| Missing `WDA_EXCLUDEFROMCAPTURE` on a window that shows secrets | Low |

## Worked example

Goal: run this checklist over the reference code in [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] the way you would before a release: grep, then follow one asset end to end, then log findings with a failing test and a fix. Two real findings come out of the walk below.

**Step 1 - grep.** Run `ci/banned-apis.ps1`. On the spec code it should come back clean: randomness is `RandomNumberGenerator`, AEAD is NSec XChaCha20-Poly1305, no CBC, no `BinaryFormatter`. Then the softer patterns: `rg -n "GetString\(|Normalize\(|ToArray\(\)" src/` lists the places where secrets become strings or copies. Expected hits: `PasswordBytes` (`password.Normalize(...)` creates a second immutable string), `RecoveryKeyFormat.Encode` (returns the recovery key as a string), `ms.ToArray()` in `Serialize` (ciphertext only, fine). Record the first two as **Low, accepted** with the reason (WPF hands you a string anyway; the kit text is shown once).

**Step 2 - follow the asset: "a hostile vault file" through `Parse` → `UnlockWithPassword`.** The parser bounds each slot: `m_kib ≤ 4,194,304`, `t ≤ 64`, up to 8 slots. But `UnlockWithPassword` runs Argon2id for **every** password-type slot until one opens. A crafted file with 8 slots of 4 GiB × 64 passes makes the app try 8 maximal derivations on one wrong password: minutes of CPU and 4 GiB allocations, from a file someone emailed or put in the shared folder.

Findings log entry:

```text
2026-11-28  PMV-SR-001  Medium  KDF cost amplification across slots
Asset: availability / unlock UI. Input: untrusted .pmv file.
Path: PmvVault.Parse -> UnlockWithPassword loops over all password slots, each up to m=4 GiB, t=64.
Exploit: 8 maximal slots -> 8 x (4 GiB, 64 passes) per unlock attempt; app appears frozen; possible OOM.
Fix: per-file KDF budget checked after Parse, before any KDF; max 2 password-type slots; UI warning above ~5 s estimate.
Test: Unlock_RefusesFile_OverKdfBudget (fails before fix).
```

**Step 3 - write the failing test first.**

Not run — check before use.
```csharp
[Fact]
public void Unlock_RefusesFile_OverKdfBudget()
{
    var h = new PmvHeader { VaultId = new byte[16], Revision = 1 };
    for (byte i = 1; i <= 8; i++)
        h.Slots.Add(new KeySlot { Id = i, Type = SlotType.PasswordArgon2id, MKiB = 4_194_304, T = 64, P = 1 });
    var v = new PmvVault { Header = h };
    var sw = System.Diagnostics.Stopwatch.StartNew();
    Assert.Throws<InvalidDataException>(() => v.UnlockWithPassword("wrong"));
    Assert.True(sw.ElapsedMilliseconds < 100, "budget must be checked before any KDF runs");
}
```

**Step 4 - the fix.** One check, called at the top of `UnlockWithPassword` (and by `Parse`, so the error appears as "damaged or weakened" rather than after a password prompt):

Not run — check before use.
```csharp
// Inside PmvVault
// Budget in KiB x passes. Default slot = 65,536 x 3 = 196,608. One 4 GiB x 8 slot = 33,554,432.
const long MaxKdfWork = 33_554_432;
const int MaxPasswordSlots = 2;

static void CheckKdfBudget(PmvHeader h)
{
    var pw = h.Slots.Where(s => s.Type is SlotType.PasswordArgon2id or SlotType.PasswordPbkdf2).ToList();
    if (pw.Count > MaxPasswordSlots) throw new InvalidDataException("Too many password slots");
    long work = pw.Where(s => s.Type == SlotType.PasswordArgon2id).Sum(s => (long)s.MKiB * s.T);
    if (work > MaxKdfWork) throw new InvalidDataException("Key slot parameters out of range");   // E_SLOT_RANGE
}

public static TimeSpan EstimateUnlock(PmvHeader h, double kibPassesPerSecond) =>   // measured once at first run
    TimeSpan.FromSeconds(h.Slots.Where(s => s.Type == SlotType.PasswordArgon2id)
                                .Sum(s => (long)s.MKiB * s.T) / kibPassesPerSecond);
```

Map it to `E_SLOT_RANGE` in the error catalogue. The budget still allows any legitimate setting the app itself would write (the benchmark in [[Password Manager Architecture]] caps at 256 MiB, t = 10 = 2,621,440).

**Step 5 - second finding from the same walk: revision bumped before the save succeeds.** `Serialize()` increments `Header.Revision` up front. If `SaveAtomic` then fails (OneDrive lock, disk full), the in-memory revision is ahead of the file; the next successful save skips a number, and `state.json` may record a revision that never existed on disk. Low severity (no secret exposure; it confuses the rollback warning).

```text
2026-11-28  PMV-SR-002  Low  Revision advanced on failed save
Fix: Serialize(ulong newRevision) builds bytes for Revision+1 without mutating; caller commits Header.Revision
     and state.json only after SaveAtomic returns.
Test: Save_Failure_LeavesRevisionUnchanged (simulate IOException from a read-only folder).
```

**Step 6 - close the loop.** Both tests go into the suite, the findings log gets the fix commit hashes, and the security changelog for the release says: "Hardened vault parsing against files with excessive key-derivation settings." No exploit details are needed for a Medium availability issue, but the line shows customers the review happens ([[Selling a Security App]]).

## Grep patterns for other stacks

The C# table above has equivalents in every language. Add the rows for your stack to the CI gate.

| Risk | TypeScript / Node / browser | Python | Rust | Kotlin / Swift | Luau (Roblox) |
|---|---|---|---|---|---|
| Non-CSPRNG for secrets | `Math.random(` | `random.` (not `secrets.`) | `rand::thread_rng` is fine; flag `SmallRng`/`StdRng::seed_from_u64` | `java.util.Random`, `kotlin.random.Random`; Swift `Int.random` is fine for UI only | `math.random`, `Random.new` near codes/rewards with real value |
| Weak / unauthenticated crypto | `createCipheriv('aes-256-cbc'`, `'aes-…-ecb'`, `crypto-js` | `AES.MODE_CBC`, `MODE_ECB`, `hashlib.md5`/`sha1` for passwords | `aes::Aes256` used directly with a home-made mode | `"AES/ECB`, `"AES/CBC/PKCS5Padding"` | Any "encryption" in Luau: there is no secure crypto library on the client; don't try |
| Timing-unsafe compare | `===` on tokens, signatures, HMACs | `==` on HMACs (use `hmac.compare_digest`) | `==` on tags (use `subtle::ConstantTimeEq`) | `==`/`contentEquals` (use `MessageDigest.isEqual`) | n/a |
| Secrets in code or logs | `console.log(` near `token`, `process.env` dumps | `print(`/`logging` near secrets | `dbg!(`, `{:?}` on secret structs | `Log.d(`, `print(` | `print(` of HTTP keys; `HttpService` keys in scripts instead of Secrets store |
| Dangerous eval / deserialisation | `eval(`, `new Function(`, `innerHTML =`, `dangerouslySetInnerHTML` | `pickle.loads`, `yaml.load(` without `SafeLoader`, `eval(` | `unsafe` blocks in parsers | `ObjectInputStream`, `NSKeyedUnarchiver` without secure coding | `loadstring` (disabled by default; keep it off) |
| TLS disabled | `rejectUnauthorized: false`, `NODE_TLS_REJECT_UNAUTHORIZED` | `verify=False` | `danger_accept_invalid_certs(true)` | custom `TrustManager` accepting all; `NSAllowsArbitraryLoads` | n/a (HttpService enforces HTTPS for most hosts) |
| Command / SQL injection | `exec(` with template strings, raw SQL template literals | `subprocess(..., shell=True)`, f-string SQL | `Command::new("sh").arg("-c")` | `Runtime.exec(` with concatenation, `rawQuery(` | n/a |
| Client trusted for server decisions | `req.body.isAdmin`, `req.body.price` | same | same | same | `OnServerEvent` handlers that use client-sent amounts, prices or damage without validation |

Not run — check before use (ripgrep, TypeScript project):
```bash
rg -n --type ts -e 'Math\.random\(' -e "createCipheriv\('aes-[0-9]+-(cbc|ecb)" -e 'rejectUnauthorized:\s*false' \
   -e '\beval\(' -e 'new Function\(' -e 'innerHTML\s*=' -e 'dangerouslySetInnerHTML' src/
```

## Secure by default: a baseline for any app

Not every app holds a vault, but almost every app holds **some** secret: a bot token, an API key, a session cookie, a DataStore, a payment webhook secret. This baseline applies to all of them; the per-type rows add what is specific.

**Universal baseline (every project):**
- [ ] Secrets come from environment variables, a secret manager or the platform's secret store, never from source, never committed; `.env` in `.gitignore`; secret scanning with push protection on the repo.
- [ ] Dependencies pinned with a lock file; automated update PRs (Dependabot/Renovate); vulnerable-package scan in CI.
- [ ] Every input from outside (HTTP body, slash-command option, remote event argument, file, QR code, clipboard) is validated for type, range and size **on the side that owns the decision** (server, not client).
- [ ] Authorisation checked per action, not just per login (the user who clicked the button is the user allowed to).
- [ ] Rate limits on anything that costs you money or touches accounts.
- [ ] Logs carry ids, not secrets or personal data; error messages to users are generic.
- [ ] Least privilege for every credential (bot permissions, cloud IAM, database user, OAuth scopes).
- [ ] A documented way to rotate every secret, tested once.
- [ ] Backups exist and a restore was tested.
- [ ] `SECURITY.md` or a contact for reports.

**Per app type:**

| App type | Extra must-haves | Read |
|---|---|---|
| Discord bot | Token only in env/secret store; minimum intents and permissions (no `Administrator`); check `interaction.user.id` on every button/select; `allowedMentions: { parse: [] }` by default to stop mass pings; per-user and per-guild rate limits; never `eval` commands in production | [[Discord Bot Security, Permissions and Abuse Prevention]] |
| Roblox game | Server owns all value (currency, inventory, damage); validate every `RemoteEvent` argument type and range; rate-limit remotes per player; idempotent `ProcessReceipt`; session-locked DataStore writes; HTTP keys in the Secrets store, not scripts | [[Common Roblox Exploits and How to Stop Them]] |
| Web app / SaaS | HTTPS + HSTS; `HttpOnly; Secure; SameSite=Lax` session cookies; CSRF protection for cookie auth; CSP without `unsafe-inline`; parameterised queries; password hashing with Argon2id (OWASP minimum 19 MiB, t=2, p=1) or a managed auth provider; passkeys offered | [[API Security Hardening Checklist]], [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] |
| Mobile app | Tokens in Keychain / Android Keystore-backed storage, not `UserDefaults`/`SharedPreferences`; no secrets in the app binary (it can be decompiled); certificate pinning only with a rotation plan; `FLAG_SECURE`/snapshot hiding on secret screens | [[Mobile and macOS Client Hardening]] |
| Desktop tool | Signed binaries and updates; user data in per-user folders with default ACLs; DPAPI/Keychain for stored tokens; no elevation unless required | [[Secure Auto-Update and Supply-Chain Safety]] |
| Browser extension | Minimum permissions; no remote code; validate messages from content scripts (they run in hostile pages); `externally_connectable` locked down | [[Browser Extension Autofill and Pitfalls]], [[Template - Chrome MV3 Extension]] |
| CLI | Read secrets from env or a keychain, never from command-line arguments (visible in process lists and shell history); mask in output | [[Template - .NET CLI Tool]] |

## Worked example 2: reviewing a Discord bot pull request

A different stack and app type: a TypeScript discord.js bot adds a `/giveaway` command with a "Draw winner" button and a webhook log. The diff, condensed:

```ts
// BEFORE REVIEW (contains findings — do not copy)
client.on("interactionCreate", async (i) => {
  if (i.isButton() && i.customId.startsWith("draw:")) {
    const giveawayId = i.customId.split(":")[1];
    const winner = entrants[giveawayId][Math.floor(Math.random() * entrants[giveawayId].length)];
    await i.reply(`Winner: <@${winner}>! Prize: ${giveaways[giveawayId].prize}`);
    await fetch(process.env.LOG_WEBHOOK!, { method: "POST", body: JSON.stringify({ content: `draw by ${i.user.id}`, token: process.env.DISCORD_TOKEN }) });
  }
});
```

Walk by asset (the bot token, then "who may draw", then the prize text):

| ID | Finding | Severity | Fix |
|---|---|---|---|
| BOT-01 | Bot token sent in the webhook body: anyone with the log channel's webhook output sees it | Critical | Never include tokens in payloads; rotate the token now |
| BOT-02 | Any member can press "Draw winner" | High | Check the presser is the giveaway host or has Manage Server |
| BOT-03 | `Math.random` picks a winner for a prize with value | Medium | `crypto.randomInt(0, n)` (Node) |
| BOT-04 | Prize text echoed with default mentions: a prize of `@everyone` pings the server | Medium | `allowedMentions: { users: [winner] }` |
| BOT-05 | `giveawayId` from `customId` used as an object key without checking it exists (crash, prototype keys like `__proto__`) | Low | Use a `Map`, validate the id format |
| BOT-06 | Double-press draws two winners | Low | Mark the giveaway closed atomically before replying |

Not run — check before use.
```ts
import { randomInt } from "node:crypto";
import { MessageFlags, PermissionFlagsBits } from "discord.js";

const giveaways = new Map<string, { hostId: string; prize: string; entrants: string[]; closed: boolean }>();

client.on("interactionCreate", async (i) => {
  if (!i.isButton() || !i.customId.startsWith("draw:") || !i.inGuild()) return;
  const id = i.customId.slice(5);
  const g = /^[a-z0-9]{10}$/.test(id) ? giveaways.get(id) : undefined;
  if (!g) return i.reply({ content: "This giveaway no longer exists.", flags: MessageFlags.Ephemeral });

  const isHost = i.user.id === g.hostId;
  const isManager = i.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ?? false;
  if (!isHost && !isManager) return i.reply({ content: "Only the host can draw.", flags: MessageFlags.Ephemeral });
  if (g.closed || g.entrants.length === 0) return i.reply({ content: "Already drawn or no entrants.", flags: MessageFlags.Ephemeral });
  g.closed = true;                                              // single-threaded event loop: set before any await

  const winner = g.entrants[randomInt(0, g.entrants.length)];
  await i.reply({ content: `Winner: <@${winner}>! Prize: ${g.prize}`, allowedMentions: { users: [winner] } });
  await fetch(process.env.LOG_WEBHOOK!, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ content: `Giveaway ${id} drawn by ${i.user.id}`, allowed_mentions: { parse: [] } }),
  });
});
```

Regression tests: a unit test that a non-host without Manage Server gets the ephemeral refusal; a test that `@everyone` in the prize produces no mention parse; a snapshot test that no outgoing request body contains the token (seed `DISCORD_TOKEN` with a canary string and assert it never appears in any mocked `fetch` body).

## What great looks like (a finished review)

- [ ] Each asset has a drawn path from input to wipe or storage, with the review date.
- [ ] The grep gate for your stack runs in CI and fails the build.
- [ ] Every finding has an id, severity with reason, a failing test, a fix commit and a status.
- [ ] Accepted risks are written down with who accepted them and why.
- [ ] The docs and privacy policy were re-read against the code in the same review.
- [ ] A canary secret test proves secrets do not reach logs, crash reports, exports or outgoing requests.
- [ ] The release pipeline (CI secrets, signing, publishing tokens) was reviewed, not just the app.

## Common AI mistakes in security reviews

| Mistake | Fix |
|---|---|
| Recommending `SecureString` for new .NET code | It is not recommended for new development (DE0001); use pinned byte arrays and short lifetimes |
| Suggesting bcrypt or PBKDF2 for a new vault KDF without reason | Argon2id first; PBKDF2-SHA256 ≥ 600,000 only for FIPS needs |
| Replacing AES-GCM with "AES-256-CBC + HMAC" as an "upgrade" | AEAD is the upgrade; keep GCM or move to XChaCha20-Poly1305 |
| Inventing APIs (`AesGcm.EncryptAuto`, `Sodium.SecureWipe`) | Every suggested API must be checked against docs; mark unsure ones |
| Reporting `Math.random` in UI animation as Critical | Severity depends on whether the value protects anything |
| Missing authorisation on interactive components (buttons, remotes) | Check "who is allowed" for every handler, not just commands |
| Suggesting client-side anti-cheat as the fix for a Roblox exploit | Fix the server validation; client checks are bypassable |
| Proposing to log the "sanitised" request for debugging | Logs leak; log ids and outcome only |

## Pitfalls

- Reviewing only the diff, not the call sites it changes. Follow the asset.
- Treating grep as complete: it finds patterns, not logic bugs. Pair it with the per-area lists.
- Fixing without a regression test, so the bug returns in a refactor.
- Skipping review for "just UI" changes that add a copy button or a log line.
- Letting the AI reviewer's confident tone replace verification.
- Checking each bound on its own but not their combination (8 slots × maximal KDF settings is the classic).
- Mutating state (revision counters, "last saved" flags) before the operation that should justify it has succeeded.

## FAQ

**How often should I run the full checklist?**
Before every release that touches crypto, storage, clipboard, the browser bridge or the updater, and in full at least once per quarter. The grep gate runs on every CI build.

**Can an AI assistant do the review for me?**
It's a useful second reader with the prompt above, but it invents APIs and misjudges severity. Reproduce each finding with a test before you believe it.

**What severity is "a string copy of the user's password exists"?**
Low and usually accepted on .NET (WPF gives you a string). It becomes High if the string is kept in a field, logged or bound to a view model; see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

**Do I need a paid audit if I follow this checklist?**
For selling to businesses, yes eventually: the checklist prepares you and makes the audit cheaper. See [[Security Audit Worked Example]] for what an auditor will look at.

**Which .NET analyzers help?**
The built-in CA53xx security rules (weak hashes, insecure deserialisation, DTD processing) catch some of the grep table automatically; turn them on as errors in the release configuration ([[Static Analysis and Nullable Reference Types]]).

**How do I review the update pipeline, not just the app?**
Use the release section here plus the pipeline checks in [[Secure Auto-Update and Supply-Chain Safety]]; the 2026 Bitwarden CLI npm compromise came through CI, not app code.

**What goes in the findings log?**
Date, id, severity, asset, path, exploit or failure, fix, test name and fix commit. Keep it in the repo; it becomes audit evidence and a security changelog.

**Does this checklist apply to a Discord bot or a Roblox game?**
The method does (review by asset, grep, failing test per finding). Use the "Secure by default" baseline and the cross-stack grep table; the vault-specific sections (KDF, key slots) do not apply.

**What is the single most common finding outside vault apps?**
Missing authorisation on an interactive handler: a button, a remote event or an API route that trusts whoever called it.

**Should the grep gate block merges or just warn?**
Block, with an explicit allow-list file for reviewed exceptions. Warnings get ignored.

## Unverified / changes fast

- Cross-stack grep rows are starting points from general knowledge; tune them to your codebase to avoid noise.
- discord.js 14.x marks the `ephemeral: true` reply option as deprecated; the code above uses `flags: MessageFlags.Ephemeral` (import `MessageFlags` from discord.js).
- `ripgrep` PCRE2 availability depends on the build you install.
- .NET analyzers (CA5350/CA5351 etc.) can catch some of these patterns; rule ids from general knowledge — check the current list.

## Feature ideas to reuse

- The grep table as a pre-commit or CI step (`rg` exits non-zero on match) for every security-sensitive app.
- Findings log as a living "security changelog" for customers.
- Test-password canary: seed test vaults with a unique string and fail CI if it appears in logs, crash dumps or exports.

## Real-world references

- [[Postmortems - Security Breaches in Password Managers and Auth]] - KeePass CVE-2023-32784 (memory) and CVE-2023-24055 (config-triggered export), Bitwarden CVE-2023-27706 (biometric key storage): each maps to a checklist line.
- [[Postmortems - Supply Chain and Update Failures]] - Bitwarden CLI npm 2026-04-22 (CI compromise), Notepad++ updater hijack (unsigned manifest), TanStack 2026-05-11 (over-broad trusted publishing).
- [[Reference Repos - Security and Password Apps]] - Bitwarden's audits page (what third-party reviewers covered in 2023-2025), KeePassXC source for comparison.
- [[Standards, RFCs and Specs Every App Developer Meets]] - OWASP ASVS and Top 10 rows.
- OWASP ASVS - https://asvs.owasp.org/
- Bitwarden compliance and audits - https://bitwarden.com/help/is-bitwarden-audited/

## Sources

Checked 2026-11 unless noted.
- https://eprint.iacr.org/2026/058 — malicious-server attack classes behind section 8b
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
- https://learn.microsoft.com/en-in/windows/win32/dataxchg/clipboard-formats
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity
- https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging
- https://raw.githubusercontent.com/keepassxreboot/keepassxc/develop/src/core/Config.cpp
- https://learn.microsoft.com/en-us/dotnet/fundamentals/runtime-libraries/system-security-securestring

## Related

- Added 2026-12-01: [[Developer Secrets Manager and Encrypted .env Build Guide]] (keeping your own API keys and tokens out of repos and CI) · [[File Integrity Monitor and Ransomware Canary Build Guide]]
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — the code this checklist reviews
- [[Security Mistakes, Incidents and Threat Model]] — why each item exists
- [[Crypto Libraries - Don't Roll Your Own]] — correct API usage
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — desktop items
- [[Secure Auto-Update and Supply-Chain Safety]] — release items
- [[Code Review for a Solo Developer]] — general review habits
- [[Static Analysis and Nullable Reference Types]] — analyzers in CI
- [[Security Audit Worked Example]] — a mock audit of the PMV code
- [[Fuzzing the Vault Parser]] — harness for the parser checks in §4
- [[Secure Coding Quick Checks by Stack]] — short per-stack checks to pair with the grep table
- [[Reviewing AI-Generated Code Checklist]] — when the diff was written by an AI
- [[Discord Bot Security, Permissions and Abuse Prevention]] — the bot worked example in depth
- [[Security Apps MOC]]
