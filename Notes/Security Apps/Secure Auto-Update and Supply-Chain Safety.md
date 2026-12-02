---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, security, supply-chain]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "Securing the update channel and build pipeline of a Windows security app: Authenticode via Azure Artifact Signing, an offline-key Ed25519-signed update manifest on top of Velopack (rollback/freeze checks, C# verifier), NuGet/Cargo lock files and audits, hardened GitHub Actions, attestations, SBOMs and an offline key ceremony."
use-when: ["adding auto-update to an authenticator, file encryptor, password manager or any app that handles secrets", "code-signing a Windows app in CI", "protecting against a compromised download host or CI pipeline", "pinning and auditing NuGet or crates.io dependencies", "publishing build provenance users can verify"]
stack: [csharp, dotnet, velopack, github-actions, nuget, rust, nsec]
level: advanced
---

# Secure Auto-Update and Supply-Chain Safety

For any app that holds secrets (an authenticator, a file encryptor, an encrypted notes app, a password manager), the update channel is the most powerful attack path you own. Whoever controls it can ship code that reads every seed, key, note or vault on every PC. The examples below use a file encryptor called "ExampleCrypt". This note covers code signing on Windows, a signed update manifest on top of Velopack, rollback protection, dependency pinning, CI hardening and build provenance.

> [!summary] TL;DR
> - Layer 1: **Authenticode** sign and timestamp every PE (Azure Artifact Signing from CI via OIDC, or an OV/EV cert on a cloud HSM). Never commit a `.pfx`.
> - Layer 2: Velopack checks size/hash against a feed **on the same host** (`ChecksumFailedException`); its docs don't describe signature checks. So add your own **Ed25519-signed manifest** whose private key lives **offline**, and check product, version (> installed), expiry and package SHA-256 before applying.
> - Layer 3: lock files + locked-mode restore + `NuGetAudit` (all, incl. transitive) / `cargo audit` + `cargo deny`; tiny dependency list; review crypto/serialisation diffs by hand.
> - Layer 4: GitHub Actions with `permissions: {}` by default, actions pinned to commit SHAs, release job on tags with a protected environment, no `pull_request_target` with secrets.
> - Layer 5: deterministic builds where possible, SBOM, build attestations (`gh attestation verify`), honest "partially reproducible".
> - Per-user install (Velopack's default on Windows: `%LocalAppData%\{packId}`) avoids turning updater bugs into privilege escalation.

## Use this note when

- You're shipping updates for an app that touches secrets.
- You're setting up signing, CI or dependency policy.

Read instead:
- Release checklist: [[Security Mistakes, Incidents and Threat Model]].
- Trust signals for buyers: [[Selling a Security App]].
- General update options and Velopack setup: [[Auto-Update Options]].
- SmartScreen and certificate shopping: [[Code Signing and SmartScreen]].

## 1. Threat model for the update path

```mermaid
flowchart LR
    Dev[Your PC + GitHub account] -->|push| CI[GitHub Actions]
    Deps[NuGet / crates.io packages] --> CI
    CI -->|sign via cloud HSM| Sign[Artifact Signing / cert vendor]
    CI -->|upload| Host[Update host: GitHub Releases / S3 / your site]
    Host -->|HTTPS| App[Installed app on user PC]
    App -->|verify signature + version| Install[Apply update]

    A1((Stolen GitHub token)) -.-> Dev
    A2((Typosquat / hijacked package)) -.-> Deps
    A3((Malicious workflow / action)) -.-> CI
    A4((Compromised host or DNS)) -.-> Host
    A5((MITM / downgrade to old vulnerable build)) -.-> App
```

| Attack | Real-world shape | Main defence |
|---|---|---|
| Host compromise: attacker replaces files on the download server | Swapped installer + matching hash file | **The signature key is not on the host.** The app verifies an offline-held signature |
| MITM on a coffee-shop network | Fake update response | HTTPS **plus** a signature check (HTTPS alone trusts the host) |
| Downgrade / rollback | Serve an old signed build with a known bug | Signed manifest has version + expiry; the app refuses `version < installed` |
| Freeze | Serve a stale manifest forever so the user never gets a fix | Manifest `expires` field; warn if no fresh manifest for N days |
| Dependency hijack | Malicious version of a package you use | Lock files, locked-mode restore, minimal deps, review diffs on upgrade |
| CI compromise | A third-party action steals secrets | Pin actions to commit SHA, least-privilege `permissions:`, no long-lived signing secrets |
| Developer account takeover | Phished GitHub password | Hardware security key 2FA, separate admin browser profile |

## 2. Layer 1 - Authenticode code signing

Windows SmartScreen and users judge you by the signature on `Setup.exe` and your binaries.

| Option | Cost (late 2026) | Notes |
|---|---|---|
| **Azure Artifact Signing** (formerly Trusted Signing) | Velopack's docs cite ~US$10/month; Basic SKU 5,000 signatures/month, Premium 100,000 | Fully cloud, keys in FIPS 140-3 Level 3 HSMs, works in CI; Velopack says it gets instant SmartScreen reputation. Identity validation required. Check which countries and entity types are eligible |
| OV certificate (Certum, SSL.com, Sectigo…) | varies | Reputation builds over time; since June 2023 keys must live in a cloud HSM or USB token, which complicates CI |
| EV certificate | more | Instant reputation per Velopack docs; also token/HSM-bound |

Rules:
- Sign **every** PE you ship (exe, dll you build, the native-messaging host, Setup, MSI) and **timestamp** the signature (`/tr <RFC3161 URL> /td sha256 /fd sha256`). Without a timestamp, signatures fail when the certificate expires.
- Never commit a `.pfx`. Use the cloud signing service from CI with OIDC (federated credentials) rather than a stored client secret.

Velopack packaging with Artifact Signing (flags from Velopack's signing docs):

Not run — check before use.
```powershell
# metadata.json: { "Endpoint": "https://<region>.codesigning.azure.net", "CodeSigningAccountName": "...", "CertificateProfileName": "..." }
vpk pack --packId ExampleCrypt --packVersion 1.4.0 --packDir .\publish --mainExe ExampleCrypt.exe `
         --azureTrustedSignFile C:\build\metadata.json
# Alternative with signtool args (omit the "sign" verb):
# vpk pack ... --signParams "/td sha256 /fd sha256 /tr http://timestamp.example /f C:\abs\path\cert.pfx"
```

Velopack's docs warn to pass **absolute paths** in signing arguments, because signtool may not run in your working directory.

## 3. Layer 2 - your own signed update manifest

Velopack's client checks downloaded packages and throws `ChecksumFailedException` on a size or hash mismatch (its integration overview, re-read 2026-11-27, doesn't name the hash algorithm and doesn't mention package or feed signatures). `CheckForUpdatesAsync` reads `releases.{channel}.json` from the update source. But that hash comes from the **release feed on the same host**. An attacker who controls the host can change both. The fix is a small manifest signed with an **Ed25519 key that never touches the host or CI**: keep it on an offline machine or a hardware token.

```json
{
  "product": "ExampleCrypt",
  "channel": "stable",
  "version": "1.4.0",
  "minSupported": "1.2.0",
  "released": "2026-11-27T10:00:00Z",
  "expires": "2026-12-27T10:00:00Z",
  "packages": [{ "file": "ExampleCrypt-1.4.0-full.nupkg", "sha256": "…64 hex…", "size": 48211234 }],
  "notesUrl": "https://example.com/releases/1.4.0",
  "security": true
}
```

Sign the exact bytes of `manifest.json` and publish `manifest.json.sig` (64 bytes, Base64).

Not run — check before use.
```csharp
// Verify with NSec (Ed25519). Public key is compiled into the app; rotate by shipping a new key list in a signed update.
using NSec.Cryptography;
using System.Security.Cryptography;
using System.Text.Json;

public static class UpdateVerifier
{
    // 32-byte raw Ed25519 public keys (current + next, for key rotation). Placeholder value shown.
    static readonly byte[][] TrustedKeys = [ Convert.FromBase64String("REPLACE_WITH_YOUR_PUBLIC_KEY_BASE64=") ];

    /// Returns the manifest if an update should be offered, null if we're already current.
    /// Fix (2026-11-27): the earlier version threw "possible rollback" when the manifest version EQUALLED the
    /// installed one, which is the normal "no update" case. Equal = no update; lower = rollback attempt.
    public static Manifest? VerifyManifest(byte[] manifestBytes, byte[] signature, Version installed)
    {
        if (manifestBytes.Length > 64 * 1024) throw new InvalidDataException("Manifest too large");
        if (signature.Length != 64) throw new CryptographicException("Bad signature length");
        var alg = SignatureAlgorithm.Ed25519;
        bool ok = TrustedKeys.Any(k =>
            alg.Verify(PublicKey.Import(alg, k, KeyBlobFormat.RawPublicKey), manifestBytes, signature));
        if (!ok) throw new CryptographicException("Update manifest signature invalid");

        var opts = new JsonSerializerOptions { PropertyNameCaseInsensitive = true, MaxDepth = 8 };
        var m = JsonSerializer.Deserialize<Manifest>(manifestBytes, opts) ?? throw new InvalidDataException();
        if (m.Product != "ExampleCrypt") throw new InvalidDataException("Wrong product");
        if (m.Expires < DateTimeOffset.UtcNow) throw new InvalidDataException("Manifest expired - possible freeze attack");
        var offered = Version.Parse(m.Version);
        if (offered < installed) throw new InvalidDataException("Older than installed - possible rollback");
        if (offered == installed) return null;                       // up to date
        if (m.Packages.Length is 0 or > 8) throw new InvalidDataException("Bad package list");
        return m;
    }

    public static void VerifyPackage(string path, ManifestPackage p)
    {
        using var fs = File.OpenRead(path);
        if (fs.Length != p.Size) throw new InvalidDataException("Size mismatch");
        var hash = SHA256.HashData(fs);
        if (!CryptographicOperations.FixedTimeEquals(hash, Convert.FromHexString(p.Sha256)))
            throw new InvalidDataException("Hash mismatch");
    }
}

public sealed record ManifestPackage(string File, string Sha256, long Size);
public sealed record Manifest(string Product, string Channel, string Version, string MinSupported,
                              DateTimeOffset Released, DateTimeOffset Expires,
                              ManifestPackage[] Packages, string NotesUrl, bool Security);
```

Notes:
- Verified APIs: `SignatureAlgorithm.Ed25519`, `Verify(PublicKey, data, signature)` and `KeyBlobFormat.RawPublicKey` come from the NSec docs. The exact `PublicKey.Import` signature is assumed to mirror `Key.Import`; check it when you compile.
- JSON property-name casing: configure `JsonSerializerOptions { PropertyNameCaseInsensitive = true }` or use `[JsonPropertyName]`.
- Flow: download manifest + sig → verify → `UpdateManager.CheckForUpdatesAsync()` → check that the Velopack target version equals `manifest.version` → `DownloadUpdatesAsync` → hash-check the package against the manifest → `ApplyUpdatesAndRestart`. **Untested sketch**: how to get the downloaded package path from Velopack depends on its API; read its docs and source.
- Defence in depth: after download, also check the new `ExampleCrypt.exe` is Authenticode-signed by **your** certificate subject (`WinVerifyTrust` + a check on the signer's certificate). Don't accept just "any valid signature".
- Signing tool for the manifest: a tiny offline console app using NSec (`Key.Create(SignatureAlgorithm.Ed25519, …)` + `Sign`), or minisign/signify-style tools. Back up the private key offline in two places.

### Offline signing tool and key ceremony

Not run — check before use.
```csharp
// ManifestSigner.exe - runs ONLY on an offline machine (or one with networking disabled).
// usage: ManifestSigner keygen <out-dir>         -> writes private key (encrypted export) + public key (Base64)
//        ManifestSigner sign <key> <manifest.json> -> writes manifest.json.sig (Base64 of 64 bytes)
using NSec.Cryptography;

var alg = SignatureAlgorithm.Ed25519;
switch (args[0])
{
    case "keygen":
    {
        var creation = new KeyCreationParameters { ExportPolicy = KeyExportPolicies.AllowPlaintextArchiving };
        using var key = Key.Create(alg, creation);
        File.WriteAllBytes(Path.Combine(args[1], "update-signing.key"),
                           key.Export(KeyBlobFormat.RawPrivateKey));               // store on encrypted USB, 2 copies
        File.WriteAllText(Path.Combine(args[1], "update-signing.pub.b64"),
                          Convert.ToBase64String(key.PublicKey.Export(KeyBlobFormat.RawPublicKey)));
        break;
    }
    case "sign":
    {
        using var key = Key.Import(alg, File.ReadAllBytes(args[1]), KeyBlobFormat.RawPrivateKey,
                                   new KeyCreationParameters { ExportPolicy = KeyExportPolicies.None });
        byte[] manifest = File.ReadAllBytes(args[2]);                               // sign the exact bytes you publish
        File.WriteAllText(args[2] + ".sig", Convert.ToBase64String(alg.Sign(key, manifest)));
        break;
    }
}
```

Ceremony, written down once:
1. Generate the key on an offline machine; write the private key to two encrypted USB drives (e.g. BitLocker To Go) kept in different places; never on the build machine.
2. Commit only the public key (Base64) to the app source as `TrustedKeys[0]`; generate a second "next" key and ship its public key too, so you can rotate without an emergency release.
3. For each release: CI builds and uploads packages → you download `manifest.json` → check hashes against what CI attested → sign offline → upload `manifest.json.sig`.
4. Key compromise plan: ship an update (signed with the still-trusted next key) that removes the old key; publish an advisory.

`KeyExportPolicies.AllowPlaintextArchiving` and `RawPrivateKey` are NSec names as I recall them; **verify** against the NSec `KeyExportPolicies`/`KeyBlobFormat` docs.

### Update UX rules
- Check on launch and every 24 h. **Never** download over plain HTTP.
- Updates install only with user consent, except an optional "security updates automatically" setting.
- Show release notes and whether the update is a security fix.
- If verification fails: don't retry in a loop, show "Update failed verification - please download from the website", and log the reason locally.
- Offer an offline installer with a published SHA-256 and signature for manual verification.

## 4. Layer 3 - dependencies

### .NET

Not run — check before use.
```xml
<!-- Directory.Build.props -->
<Project>
  <PropertyGroup>
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
    <RestoreLockedMode Condition="'$(CI)' == 'true'">true</RestoreLockedMode>
    <NuGetAudit>true</NuGetAudit>
    <NuGetAuditMode>all</NuGetAuditMode>      <!-- include transitive packages -->
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
  </PropertyGroup>
</Project>
```

- Commit `packages.lock.json` for the app projects. Per NuGet's docs, you check in lock files for applications at the top of the dependency chain, not for shared libraries.
- In CI, `dotnet restore --locked-mode` fails if the graph changed without an updated lock file.
- Pin the SDK with `global.json` (`rollForward: disable`). NuGet's docs note that SDK changes can alter implicit package versions and break locked mode.
- `dotnet list package --vulnerable --include-transitive` in CI. Enable Dependabot or Renovate, but **review every crypto/serialization dependency diff by hand**.
- Use package source mapping in `nuget.config` so `NSec.*` can only come from nuget.org. This defends against dependency confusion if you ever add a private feed. (Feature name from general knowledge; check the docs.)
- Keep the dependency list tiny: NSec, maybe a QR decoder and a zxcvbn port. Every package is code running next to the vault key.

### Rust
- Commit `Cargo.lock`; run `cargo audit` (RustSec) and `cargo deny check` (licences, duplicate and banned crates) in CI.
- `cargo vet` or a manual review of new crates; prefer RustCrypto and well-known maintainers.

## 5. Layer 4 - CI/CD hardening (GitHub Actions)

Not run — check before use.
```yaml
name: release
on:
  push:
    tags: ['v*']
permissions: {}                      # deny by default
jobs:
  build:
    runs-on: windows-latest
    permissions:
      contents: write                # create the release
      id-token: write                # OIDC for Azure signing + attestations
      attestations: write
    steps:
      - uses: actions/checkout@<full-commit-sha>   # pin third-party actions to a SHA, not a tag
      - uses: actions/setup-dotnet@<full-commit-sha>
        with: { global-json-file: global.json }
      - run: dotnet restore --locked-mode
      - run: dotnet test -c Release --no-restore
      - run: dotnet publish src/ExampleCrypt -c Release -r win-x64 --self-contained -o publish
      - run: vpk pack --packId ExampleCrypt --packVersion ${{ github.ref_name }} --packDir publish --mainExe ExampleCrypt.exe --azureTrustedSignFile ${{ github.workspace }}\signing\metadata.json
      - name: Build provenance attestation
        uses: actions/attest-build-provenance@<full-commit-sha>   # see note on the action name below
        with:
          subject-path: 'Releases/*'
```

Note: an earlier version of this note used `actions/attest@v4`. The long-standing action for build provenance is `actions/attest-build-provenance` (with `actions/attest` as the general attestation action); I couldn't re-check current major versions this month, so pin whichever you use to a commit SHA from its official repo (**unverified** version numbers).

Users or you can then verify that a binary came from this repository's workflow with `gh attestation verify <file> -R <owner>/<repo>`.

Rules:
- No `pull_request_target` workflows that check out untrusted PR code with secrets.
- Separate the **release** workflow (tags only, protected environment with manual approval) from the **PR** workflow (no secrets).
- Branch protection: required reviews (even if it's just you, use a PR so CI runs), signed commits, no force-push to `main`.
- Turn on GitHub secret scanning and push protection. Never put the Ed25519 manifest key in CI. That key is the one an attacker who owns CI still can't use.

## 6. Layer 5 - reproducibility and transparency

- **Deterministic builds:** `<Deterministic>true</Deterministic>` (the SDK default) plus `<ContinuousIntegrationBuild>true</ContinuousIntegrationBuild>` in CI, and SourceLink. Fully reproducible self-contained .NET publishes are hard. Publish the hashes anyway, and say "reproducible: partially" honestly.
- **SBOM:** generate a CycloneDX or SPDX SBOM in CI (e.g. Microsoft's `sbom-tool` or `CycloneDX` dotnet tool; names from general knowledge) and attach it to the release.
- **Changelog:** list security fixes with a CVE or advisory id where you have one.
- **EU CRA:** if you sell in the EU, the Cyber Resilience Act's vulnerability/incident reporting duties apply from 11 Sept 2026. That means a 24-hour early warning, a 72-hour notification and a final report. The main obligations follow on 11 Dec 2027. A fast, signed update channel is how you meet the "fix" part. See [[Selling a Security App]].

## 7. Decision guide

```mermaid
flowchart TD
    Q1{Do you distribute outside the Microsoft Store?} -->|No, Store only| S1[Store signs and updates; still pin deps + attest builds]
    Q1 -->|Yes| Q2{Budget for signing?}
    Q2 -->|~US$10/mo OK, eligible| S2[Azure Artifact Signing via vpk --azureTrustedSignFile]
    Q2 -->|Not eligible| S3[OV/EV cert on cloud HSM vendor]
    S2 --> Q3[Add Ed25519 signed manifest, offline key]
    S3 --> Q3
    Q3 --> Q4[Rollback + expiry checks in client]
    Q4 --> Q5[Locked restore, audit, SHA-pinned actions, attestations]
```

## 8. Testing the updater

- [ ] Tampered package (flip one byte) → rejected, no install
- [ ] Valid package + manifest signed by an **unknown** key → rejected
- [ ] Older version with a valid signature → rejected (rollback)
- [ ] Expired manifest → warning, no install
- [ ] Host returns HTML error page / 0-byte file / 5 GB file → clean failure, size cap enforced
- [ ] Update interrupted mid-download → resumes or restarts cleanly; vault untouched
- [ ] Update while vault unlocked → app locks (wipes keys) before restart
- [ ] Clock set to 2030 / 2000 → expiry logic behaves predictably (warn, don't brick)

## Quick reference

| Item | Value / command |
|---|---|
| Manifest signature | Ed25519, 64 bytes, over the exact manifest bytes |
| Manifest size cap | 64 KiB |
| Package hash | SHA-256 in the signed manifest, compared with `FixedTimeEquals` |
| Check interval | on launch + every 24 h |
| Expiry | manifest `expires` ~30 days after `released`; warn if no fresh manifest for N days |
| signtool flags | `/tr <RFC3161 URL> /td sha256 /fd sha256` |
| Velopack sign with Artifact Signing | `vpk pack ... --azureTrustedSignFile <abs path>\metadata.json` |
| Locked restore | `dotnet restore --locked-mode` |
| Vulnerability scan | `dotnet list package --vulnerable --include-transitive`; `NuGetAuditMode=all` |
| Rust | `cargo audit`, `cargo deny check`, `cargo vet` |
| Provenance verify | `gh attestation verify <file> -R <owner>/<repo>` |
| Velopack install dir (Windows) | `%LocalAppData%\{packId}` (per-user) |
| Velopack apply | `ApplyUpdatesAndRestart`, `ApplyUpdatesAndExit`, `WaitExitThenApplyUpdates` |

## Worked example

Goal: the ExampleCrypt update step, end to end, applying the two 2025-2026 lessons that matter most for a small team: the **Notepad++ updater hijack** (verify the installer's signer, not just "is signed", from the very first public build) and the **Bitwarden CLI npm compromise** (a side artifact published through a weaker pipeline). See [[Postmortems - Supply Chain and Update Failures]].

**Step 1 - order of operations in the app.**
1. Download `manifest.json` + `manifest.json.sig` (size caps), run `UpdateVerifier.VerifyManifest` (section 3).
2. Velopack `CheckForUpdatesAsync`; refuse unless its target version equals `manifest.version`.
3. `DownloadUpdatesAsync`; `UpdateVerifier.VerifyPackage` against the manifest hash and size.
4. After Velopack extracts the new version but before restarting into it, check the new `ExampleCrypt.exe` with **WinVerifyTrust + signer pinning** (step 2).
5. Lock the vault (`VaultSession.Lock()` from [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]) and make sure no save is in flight, **then** `ApplyUpdatesAndRestart`.

**Step 2 - Authenticode check with a pinned signer.**

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Security.Cryptography.X509Certificates;

static class AuthenticodeCheck
{
    static readonly Guid WINTRUST_ACTION_GENERIC_VERIFY_V2 = new("00AAC56B-CD44-11d0-8CC2-00C04FC295EE");
    const uint WTD_UI_NONE = 2, WTD_REVOKE_WHOLECHAIN = 1, WTD_CHOICE_FILE = 1,
               WTD_STATEACTION_VERIFY = 1, WTD_STATEACTION_CLOSE = 2;

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    struct WINTRUST_FILE_INFO { public uint cbStruct; public string pcwszFilePath; public IntPtr hFile; public IntPtr pgKnownSubject; }

    [StructLayout(LayoutKind.Sequential)]
    struct WINTRUST_DATA
    {
        public uint cbStruct; public IntPtr pPolicyCallbackData, pSIPClientData;
        public uint dwUIChoice, fdwRevocationChecks, dwUnionChoice; public IntPtr pFile;
        public uint dwStateAction; public IntPtr hWVTStateData, pwszURLReference;
        public uint dwProvFlags, dwUIContext; public IntPtr pSignatureSettings;
    }

    [DllImport("wintrust.dll", ExactSpelling = true)]
    static extern int WinVerifyTrust(IntPtr hwnd, [MarshalAs(UnmanagedType.LPStruct)] Guid action, ref WINTRUST_DATA data);

    /// True only if the file has a valid, trusted Authenticode signature (chain + revocation).
    static bool IsTrusted(string path)
    {
        var fileInfo = new WINTRUST_FILE_INFO { cbStruct = (uint)Marshal.SizeOf<WINTRUST_FILE_INFO>(), pcwszFilePath = path };
        IntPtr pFile = Marshal.AllocHGlobal(Marshal.SizeOf<WINTRUST_FILE_INFO>());
        try
        {
            Marshal.StructureToPtr(fileInfo, pFile, false);
            var data = new WINTRUST_DATA
            {
                cbStruct = (uint)Marshal.SizeOf<WINTRUST_DATA>(), dwUIChoice = WTD_UI_NONE,
                fdwRevocationChecks = WTD_REVOKE_WHOLECHAIN, dwUnionChoice = WTD_CHOICE_FILE,
                pFile = pFile, dwStateAction = WTD_STATEACTION_VERIFY
            };
            int rc = WinVerifyTrust(IntPtr.Zero, WINTRUST_ACTION_GENERIC_VERIFY_V2, ref data);
            data.dwStateAction = WTD_STATEACTION_CLOSE;
            WinVerifyTrust(IntPtr.Zero, WINTRUST_ACTION_GENERIC_VERIFY_V2, ref data);   // free state
            return rc == 0;
        }
        finally { Marshal.DestroyStructure<WINTRUST_FILE_INFO>(pFile); Marshal.FreeHGlobal(pFile); }
    }

    /// Pin WHO signed it, not just that someone did.
    public static void RequireOurSignature(string path, string expectedSubjectO, string expectedSubjectCN)
    {
        if (!IsTrusted(path)) throw new InvalidDataException("Update is not validly signed");
        using var cert = new X509Certificate2(X509Certificate.CreateFromSignedFile(path));
        string o = cert.GetNameInfo(X509NameType.SimpleName, false);   // CN
        bool subjectOk = cert.Subject.Contains($"O={expectedSubjectO}", StringComparison.Ordinal) && o == expectedSubjectCN;
        if (!subjectOk) throw new InvalidDataException($"Update signed by an unexpected publisher: {cert.Subject}");
    }
}
```

Why subject rather than thumbprint: Azure Artifact Signing issues **short-lived certificates** that change every few days (**unverified** exact lifetime), so a thumbprint pin breaks on the next release. Pin the subject (your validated organisation or individual name) and, if your signing service provides one, the publisher-specific EKU/OID in the certificate (**unverified** for your account; inspect a signed file with `signtool verify /pa /v`). A traditional OV/EV certificate can be pinned by thumbprint plus the subject as a fallback for renewal.

**Step 3 - separate pipelines per artifact.** If ExampleCrypt later ships a shell extension, a CLI or an npm/NuGet package, each gets its **own** workflow file, its own protected environment and its own publish credential (npm trusted publishing bound to that one workflow on a protected tag pattern, per the TanStack lesson). The desktop release workflow's Azure signing identity must not be usable from the extension workflow, and vice versa. The offline Ed25519 manifest key stays out of all of them.

**Step 4 - dependency gate for the build.** In `Directory.Build.props` keep `RestoreLockedMode`, `NuGetAuditMode=all` and `TreatWarningsAsErrors` (section 4); add a CI step that fails if `packages.lock.json` gains a **new package id** in a PR without a `deps-reviewed` label. That turns "one new dependency in a patch release" (event-stream, axios 2026) from invisible into a review prompt.

**Step 5 - tests for the update path.** In addition to section 8: a package whose `ExampleCrypt.exe` is validly signed by a **different** publisher (sign a test build with a throwaway self-signed cert added to a test VM's trusted root) must be rejected by `RequireOurSignature`; an unsigned `ExampleCrypt.exe` must be rejected; and the vault must be locked (no key in memory, verified with the dump test from the Desktop Hardening worked example) before the process exits for the update.

## 9. The same layers on other stacks

| Stack | Built-in update signing | Gap to close |
|---|---|---|
| **Tauri 2** (`tauri-plugin-updater`) | Mandatory signature over each update bundle with a minisign-style Ed25519 key; public key in `tauri.conf.json` (`plugins.updater.pubkey`) | The private key usually sits in a CI secret (`TAURI_SIGNING_PRIVATE_KEY`), so CI compromise = signed malware. Add a manual approval gate or sign offline; add version/expiry checks in your endpoint logic |
| **Electron** (`electron-updater`) | On Windows it can verify the new installer's Authenticode publisher name against the current app's; on macOS Squirrel.Mac requires a signed app | Same-host `latest.yml` hashes; add a signed manifest for rollback/freeze protection |
| **macOS native** (Sparkle 2) | EdDSA (Ed25519) signatures on updates, public key `SUPublicEDKey` in Info.plist; appcast can be signed too (**unverified** for feed signing defaults) | Keep the EdDSA private key off CI if possible; notarise every build |
| **Store-distributed apps** (Microsoft Store, Mac App Store, Google Play, App Store) | The store signs and delivers | Your remaining risk is the build pipeline and dependencies; use Play App Signing key upload separation |
| **Browser extensions** | Store review + store signing | Publishing account takeover is the big risk: hardware-key 2FA, separate publishing account, no remote code |
| **Web apps / SaaS** | No client updater; every deploy is an update | Protect the deploy pipeline (protected environments, OIDC to cloud, required reviews); use Subresource Integrity for third-party scripts or self-host them |
| **Discord bots** | None: you deploy to your host | `npm ci` from a lock file, Dependabot/Renovate with review, deploy from CI not from a laptop, bot token only in the host's secret store |
| **Roblox games** | Roblox hosts the code | Dependencies are **free models and packages**: free models with hidden `require(assetId)` backdoors or obfuscated scripts are a classic takeover. Insert only from trusted creators, search for `require(` with numeric ids and `getfenv`/`loadstring`, and keep `LoadStringEnabled` off |

**Formal model worth knowing:** The Update Framework (TUF) separates root, targets, snapshot and timestamp roles with threshold signatures, which defends against freeze, rollback, mix-and-match and key compromise. The signed manifest in section 3 is a one-role subset of TUF; graduate to TUF (for example `python-tuf` or `go-tuf`) if you run a plugin marketplace or many artifacts.

**Signing tools for files outside OS code signing:** minisign or signify for small Ed25519 signatures; Sigstore `cosign` for containers and blobs with keyless signing and a transparency log (Rekor); `npm publish --provenance` / npm trusted publishing for packages.

## 10. Worked example 2: Tauri 2 desktop app with a gated signing step

A different stack: a cross-platform Tauri 2 app (Rust + web UI), for example an encrypted notes app. The goal is to keep Tauri's built-in update signature but stop "CI is compromised" from becoming "users get malware".

**Step 1 - keys.** Not run — check before use.
```bash
# On an offline machine. Produces a password-protected private key and a public key.
npx @tauri-apps/cli signer generate -w ./tauri-update.key
# Copy only the PUBLIC key into tauri.conf.json. Back up the private key twice, offline.
```

```jsonc
// tauri.conf.json (fragment)
{
  "bundle": { "createUpdaterArtifacts": true },
  "plugins": {
    "updater": {
      "pubkey": "REPLACE_WITH_PUBLIC_KEY_CONTENT",
      "endpoints": ["https://updates.example.com/{{target}}/{{arch}}/{{current_version}}"]
    }
  }
}
```

**Step 2 - CI builds unsigned updater artifacts; a human signs.** The release workflow builds and uploads bundles plus hashes and a build attestation, but has no signing key. The maintainer downloads the artifacts, verifies the attestation (`gh attestation verify`), signs on the offline machine (`npx @tauri-apps/cli signer sign -f ./tauri-update.key <bundle>`), and uploads the `.sig` files. This costs a few minutes per release and removes the signing key from CI entirely. (If that is too slow, keep the key in CI but put the signing job in a protected environment with required reviewers and no other secrets.)

**Step 3 - the endpoint refuses rollbacks.** The update server (or static JSON per version) only returns versions newer than `{{current_version}}`, and the app checks again client-side. Not run — check before use.
```rust
// src-tauri: check, verify (the plugin verifies the signature against pubkey), refuse downgrades, then install.
use tauri_plugin_updater::UpdaterExt;

pub async fn check_and_install(app: tauri::AppHandle) -> tauri::Result<()> {
    let current = app.package_info().version.clone();
    if let Some(update) = app.updater()?.check().await.map_err(|e| tauri::Error::Anyhow(e.into()))? {
        let offered = semver::Version::parse(&update.version).map_err(|e| tauri::Error::Anyhow(e.into()))?;
        if offered <= current {
            return Ok(()); // equal = up to date; lower = rollback attempt, ignore and log locally
        }
        // lock the vault / wipe keys before installing (app-specific)
        update
            .download_and_install(|_chunk, _total| {}, || {})
            .await
            .map_err(|e| tauri::Error::Anyhow(e.into()))?;
        app.restart();
    }
    Ok(())
}
```

**Step 4 - tests.** Serve a bundle signed with a different key (must be rejected by the plugin), an older version (ignored), a truncated bundle (rejected), and confirm the vault is locked before restart.

## Worked example 3 (short): npm hygiene for a Discord bot or web app

Not run — check before use.
```bash
npm ci --ignore-scripts          # install exactly the lock file; skip install scripts (re-enable per package only if needed)
npm audit --omit=dev             # known vulnerabilities in production deps
npx lockfile-lint --path package-lock.json --allowed-hosts npm --validate-https
```

Plus: `.npmrc` with `ignore-scripts=true` for CI, Renovate with a minimum release age (for example 3 days) so freshly hijacked versions are not pulled immediately, and a CI check that flags any **new** dependency in a PR. The 2025 Shai-Hulud worm and the 2026 Bitwarden CLI incident both spread through install-time scripts and CI credentials ([[Postmortems - Supply Chain and Update Failures]]). See [[Dependency and Supply-Chain Hygiene]] for the general rules.

## What great looks like (update and supply chain)

- [ ] Every shipped binary is signed and timestamped; the updater checks it was signed **by you**, not just signed.
- [ ] A signature on update metadata comes from a key CI cannot use (offline, or behind a human approval gate).
- [ ] The client refuses older versions, expired metadata and oversized downloads, and locks secrets before applying.
- [ ] Lock files are enforced in CI (`--locked-mode`, `npm ci`, `cargo --locked`); new dependencies need a review label.
- [ ] Actions are pinned to commit SHAs; workflows default to `permissions: {}`; release runs only from tags in a protected environment.
- [ ] SBOM and build attestation are attached to every release; a "verify this download" page exists.
- [ ] A key-compromise runbook exists, with a second trusted key already shipped.

## Common AI mistakes with updaters and pipelines

| Mistake | Fix |
|---|---|
| "HTTPS download + SHA-256 from the same server" presented as secure | The hash must be signed by a key the host does not hold |
| Putting the update-signing private key in a GitHub secret by default | Offline signing or a gated environment |
| `uses: some/action@v3` (tag) | Pin to a full commit SHA |
| `pull_request_target` with `actions/checkout` of the PR head | Never combine untrusted code with secrets |
| `npm install` in CI | `npm ci` from the lock file |
| Accepting any valid Authenticode signature | Pin the publisher subject (or thumbprint for long-lived certs) |
| Telling Roblox developers to "insert this free model" for a system | Prefer code you can read; scan for `require(<number>)` backdoors |
| Auto-merging dependency updates for crypto libraries | Human review for crypto, serialisation and updater dependencies |

## Pitfalls

- An auto-updater that runs elevated (machine-wide install) turns any updater bug into privilege escalation. Prefer per-user installs; Velopack's docs confirm a per-user install under `%LocalAppData%` on Windows.
- Don't let the update check leak anything beyond app version and channel. No vault stats, no user id.
- Don't make the app depend on the update server being up: offline-first means it must work for years without contacting you.
- Expired code-signing certificates don't break **timestamped** signatures, but do break untimestamped ones.
- Treating "manifest version == installed" as an attack (fixed in the verifier above).
- Signing a manifest that was re-serialised after signing (whitespace or property order changes break the signature). Sign and publish the same bytes.
- Keeping the Ed25519 private key "temporarily" in a CI secret. That collapses layer 2 into layer 4.
- Letting Dependabot auto-merge crypto or serialisation packages.
- Checking "is it signed?" instead of "is it signed **by us**?" (the Notepad++ 2025 lesson).
- Pinning a certificate thumbprint when your signing service rotates short-lived certificates; pin the subject or publisher OID instead.
- One release workflow (or one token) that can publish every artifact; a compromise of the weakest artifact then ships everything.
- Updating while the vault is unlocked without locking first: the new process starts with no keys, but the old one must wipe before exit.

## Feature ideas to reuse

- The signed-manifest verifier for every app you ship: one NuGet-free source file.
- "Verify this download" page on your site: SHA-256, signature, `gh attestation verify` command.
- An in-app "About → Build provenance" panel showing commit, build date and signer.

## FAQ

**Isn't HTTPS to my own download site enough?**
No. If the host itself is compromised (Notepad++ 2025: the hosting provider), HTTPS delivers the attacker's file perfectly. The app must verify a signature made with a key that never touches the host.

**Why both Authenticode and my own Ed25519 manifest?**
Authenticode proves who built the binary and satisfies SmartScreen; the manifest adds version, expiry and rollback rules that Authenticode doesn't carry, with a key that CI can't use.

**Where should the Ed25519 manifest key live?**
Offline: two encrypted USB drives in different places, used on a machine without network. Never in a CI secret.

**Does Velopack verify signatures for me?**
Its docs (read 2026-11-27) describe size/hash checks against the feed, not signature checks. Treat the feed as untrusted and add the manifest layer.

**What should happen if verification fails?**
No install, no retry loop, a clear message pointing to the website, and a local log entry. Never fall back to "install anyway".

**How do I handle key rotation?**
Ship two trusted public keys from the start (current and next); rotate by signing an update with the next key that adds a new "next". Publish an advisory if a key is compromised.

**Do I need SBOMs and attestations as a small team?**
They are cheap in GitHub Actions and increasingly asked for by business buyers and EU CRA obligations. Publish them; see [[Selling a Security App]].

**What did the Bitwarden CLI incident teach?**
A side product published through a separate, weaker pipeline can carry the brand's trust. Give every artifact its own hardened workflow and credential ([[Postmortems - Security Breaches in Password Managers and Auth]]).

**Does Tauri's built-in update signature cover everything?**
It covers authenticity of the bundle. Rollback and freeze protection, and keeping the key out of CI, are still your job (section 10).

**How do Roblox developers get supply-chain attacks?**
Through free models, plugins and packages that hide `require(assetId)` calls or obfuscated scripts. Treat inserted assets like third-party code (section 9).

## Unverified / changes fast

- Tauri CLI `signer` sub-command flags and the `tauri_plugin_updater` Rust API (`check`, `download_and_install` closure signatures) as of Tauri 2.x.
- electron-updater publisher-name verification defaults; Sparkle appcast signing defaults.
- WinVerifyTrust struct layout and constants in the worked example are from the Win32 headers as recalled; Azure Artifact Signing certificate lifetime and publisher EKU details are **unverified**.
- Azure Artifact Signing pricing (~US$10/month), SKUs and eligible countries/entity types change; check the pricing page.
- Velopack's package hash algorithm and any signature-verification features added after 2026-11: not documented in the overview I read.
- GitHub attestation action names and major versions: **unverified** this month.
- NSec export-policy names in the signer sketch: from memory.
- Package source mapping in `nuget.config`: feature name from general knowledge.

## Real-world references

- [[Postmortems - Supply Chain and Update Failures]] - Notepad++ updater hijack (2025, disclosed 2026-02-02; fixed by signer + XMLDSig checks), 3CX (2023), CCleaner (2017), CrowdStrike Channel File 291 (2024, staged rollout), Shai-Hulud waves and TanStack 2026-05-11 (trusted publishing bound too broadly), tj-actions/changed-files (2025).
- [[Postmortems - Security Breaches in Password Managers and Auth]] - Bitwarden CLI `@bitwarden/cli@2026.4.0` (2026-04-22, about 93 minutes, CI compromise via a GitHub Action).
- [[Reference Repos - Windows Desktop Apps]] - `velopack/velopack` (installer and update framework) and UniGetUI.
- [[Standards, RFCs and Specs Every App Developer Meets]] - SLSA v1.0-1.2, CycloneDX (ECMA-424), SPDX rows.
- Notepad++ incident write-up - https://notepad-plus-plus.org/news/hijacked-incident-info-update/
- GitHub artifact attestations - https://docs.github.com/en/actions/security-for-github-actions/using-artifact-attestations/using-artifact-attestations-to-establish-provenance-for-builds
- SLSA - https://slsa.dev/spec/v1.2/

## Sources

Checked 2026-11 unless noted.
- https://docs.velopack.io/packaging/signing
- https://docs.velopack.io/integrating/overview — `ChecksumFailedException` on size/hash mismatch, no algorithm named, per-user `%LocalAppData%` install, `UpdateManager` methods (re-read 2026-11-27)
- https://learn.microsoft.com/en-us/azure/artifact-signing/overview
- https://azure.microsoft.com/pricing/details/artifact-signing/
- https://nsec.rocks/docs/api/nsec.cryptography.signaturealgorithm
- https://nsec.rocks/docs/api/nsec.cryptography.keyblobformat
- https://learn.microsoft.com/en-us/nuget/consume-packages/package-references-in-project-files
- https://docs.github.com/en/actions/security-for-github-actions/using-artifact-attestations/using-artifact-attestations-to-establish-provenance-for-builds
- https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en

## Related

- [[Auto-Update Options]] — choosing an updater
- [[Code Signing and SmartScreen]] — certificates and reputation
- [[Packaging and Installers]] — installer formats
- [[Desktop App Release Checklist]] — the broader release list
- [[Selling a Security App]] — publishing hashes and provenance as trust signals
- [[Security Mistakes, Incidents and Threat Model]] — the update row in the STRIDE table
- [[Dependency and Supply-Chain Hygiene]] — general dependency rules for any project
- [[Template - Tauri 2 Desktop App]] — base for worked example 2
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — release workflow template
- [[Common Roblox Exploits and How to Stop Them]] — backdoored free models
- [[Security Apps MOC]]
