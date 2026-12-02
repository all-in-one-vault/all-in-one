---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, code-signing]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "How to sign a Windows desktop app in late 2026: Artifact Signing vs OV/EV certificates, who is eligible, prices, OIDC setup for GitHub Actions, exact signtool/Velopack/Inno/Tauri/Electron commands, SmartScreen reputation rules and an error-to-fix table."
use-when: ["choosing how to sign a new paid Windows app", "setting up Azure Artifact Signing with GitHub Actions OIDC", "fixing a signtool, dlib or Artifact Signing error", "explaining why SmartScreen still warns on a signed build", "planning a certificate or publisher change without stranding users"]
stack: [windows, dotnet, signtool, azure, velopack, tauri, electron, github-actions]
level: intermediate
verified: 2026-11-27
---

# Code Signing and SmartScreen

> [!summary] TL;DR
> - **Sign everything, timestamp everything.** In 2026 an unsigned app gets "Windows protected your PC" and can be blocked outright by Smart App Control on Windows 11.
> - **EV no longer bypasses SmartScreen.** OV, EV and Artifact Signing all start with no reputation and earn it through clean downloads over weeks. Only the **Microsoft Store** gives a warning-free first install.
> - **Cheapest route:** Azure **Artifact Signing** (formerly Trusted Signing), from **$9.99/month**, keys in Microsoft's HSM, CI signs over OIDC with no secrets. **Individuals: US/Canada only.** Organisations: US, CA, EU, UK, AU, NZ, JP, KR, SG, CH, NO, IL.
> - **Not eligible?** Buy an **OV certificate with cloud signing** (SSL.com eSigner, Certum SimplySign, DigiCert KeyLocker), about $130–$310/yr, and **also publish to the Store**. CA certificates issued from **2026-03-01** last at most **460 days**.
> - **CI rule:** sign inside the packager, then `signtool verify /pa /all /tw` plus `Get-AuthenticodeSignature`, and fail the build on anything unsigned, untimestamped or signed by the wrong subject.

The "Windows protected your PC" screen kills conversions for a new paid app. This note covers what signing buys you in 2026 (and what it doesn't), the cheapest route for a solo developer, and exact commands for signtool, Velopack, Inno Setup, Tauri, Electron and GitHub Actions.

## Use this note when
- You are about to ship a Windows build to real users and need a signing identity.
- You are wiring signing into CI ([[Desktop Testing Crash Reporting and CI]]) or doing it the first time ([[From Zero to Shipped Walkthrough]]).
- A signing step fails with a 403, `SignerSign()` or timestamp error.
- Users report SmartScreen warnings on a signed build.

Read something else when:
- Defender or another engine **quarantines** the file: that is antivirus, not SmartScreen. See [[Antivirus False Positives]].
- You need macOS Developer ID signing and notarization, or Linux package signing: see [[macOS and Linux Packaging Basics]].
- You want the update-feed trust model (signed manifests, key rotation): see [[Secure Auto-Update and Supply-Chain Safety]] and [[Auto-Update Options]].
- Renewal reminders belong in [[Desktop App Release Checklist]].

## How SmartScreen decides (Microsoft, 2026)
SmartScreen weighs two signals:
1. **Publisher reputation**: is the file signed, and is the certificate's publisher known and trusted?
2. **File hash reputation**: has *this exact file* been downloaded by many people without problems?

| How you ship | First-download experience |
|---|---|
| **Microsoft Store** (MSIX, or Store-distributed apps) | **No warning.** Microsoft re-signs it and it carries full reputation |
| Signed with OV *or* EV cert, or Artifact Signing | Warning ("unrecognized") **until reputation builds**, but the verified publisher name is shown |
| Unsigned | "Windows protected your PC". The user must click *More info → Run anyway*. Enterprise policy can block it outright |
| Self-signed | Same as unsigned |

Key facts:
- **EV certificates no longer bypass SmartScreen.** Microsoft's own page says the old EV behaviour "no longer exists" and that paying a premium for EV solely to avoid warnings is no longer justified. Tauri's signing guide also notes that EV and OV now build reputation the same way. EV can still matter for enterprise procurement.
- **Reputation builds organically.** There is no fixed threshold; Microsoft says it can take several weeks and hundreds of clean installs from a wide audience. There is **no** manual submission for consumer SmartScreen reputation. The WDSI portal is for enterprise review and false positives.
- **Signing lets reputation carry over.** New versions signed by the same identity can inherit publisher reputation. **Unsigned** files start from zero on every release, and reputation cannot transfer between versions unless both were signed with the same publisher identity.
- **Smart App Control** (Windows 11) can supersede SmartScreen. It blocks unsigned files unless they have positive reputation, and its checks apply to **all** executables, not only downloaded ones. In practice signing is mandatory now.
- **Don't sign PUA-like behaviour.** Signing something that behaves like a potentially unwanted app can give your certificate **negative** reputation.
- **Don't modify signed files.** Depending on client configuration, a change after signing breaks the signature.

## Your options in late 2026

| Option | Cost | Who can get it | Key storage | Notes |
|---|---|---|---|---|
| **Azure Artifact Signing** (formerly Trusted Signing) | **From $9.99/month**. Basic: 5,000 signatures/month, 1 certificate profile of each type. Premium: 100,000/month, 10 of each | **Organisations** in the United States, Canada, the EU, the UK, Australia, New Zealand, Japan, South Korea, Singapore, Switzerland, Norway and Israel. **Individuals only in the United States or Canada** | Microsoft HSM (**FIPS 140-3 Level 3**). You never hold the key | Certificates last **3 days** and renew automatically, so **timestamping is mandatory**. **No EV, and no plan to offer it.** No custom CN or O (the CN is always your validated legal name). Needs a **paid** Azure subscription: free, trial and sponsored subscriptions are refused. Identity validation takes 1–30 business days. Billing is the full SKU price from account creation, not pro-rated |
| **OV code-signing cert** from a CA | About $100–$700/yr (see price table). Cloud signing often costs extra | Individuals and companies worldwide | **Must be on an HSM or token**: a cloud HSM service or a USB token | **Max validity 460 days** for certs issued from **2026-03-01** (CA/B Forum ballot CSC-31). DigiCert issues at most 459 days, SSL.com 458 |
| **EV code-signing cert** | About $250–$970/yr | Registered organisations | HSM/token | Same 460-day cap. **No SmartScreen advantage any more.** Only buy it if a customer or enterprise requires EV |
| **Microsoft Store** | Free registration | Individuals and companies (~200 markets) | Microsoft signs MSIX | Best SmartScreen outcome. EXE/MSI listings still need your own signing (verify the Store policy for your submission type) |

The Private Trust profile types (Private Trust, Private Trust CI Policy) are for internal app-control policies, not for public consumer apps; geographic limits don't apply to them. Use **Public Trust** for anything you sell. **Public Trust Test** profiles exist for trying the pipeline.

### Price check (vendor pages, seen 2026-11-27)
Prices change often and resellers discount heavily. Treat these as ballpark figures and confirm at checkout.

| Vendor / product | Price seen | Cloud signing for CI | Notes |
|---|---|---|---|
| **Azure Artifact Signing** Basic | $9.99/month (about $120/yr) | Included (that is the product) | US/CA individuals or eligible orgs only. Premium is listed at a higher monthly price (about $99.99, **unverified** — the pricing page didn't render figures on 2026-11-27) |
| **SSL.com OV** | $129 for 1 yr; $116.10/yr for 2 yr; down to $96.75/yr for 5 yr | **eSigner extra**: IV/OV Tier 1 $20/month (20 signings) or $180/yr (240), then $1 per extra signing. YubiKey option +$379 | Realistic CI total is about $129 + $180 = **about $310/yr** |
| **SSL.com EV** | $349 (1 yr), $299/yr (2 yr), $249/yr (3 yr) | eSigner EV Tier 1 $100/month (10 signings) or $900/yr | Rarely worth it now |
| **Sectigo OV** (via SSL2BUY reseller) | $300 (1 yr), $250/yr (2 yr), $225/yr (3 yr) | Not priced on that page | USB token shipping $40 (US standard) to $90 |
| **Certum Standard Code Signing** | Cloud from €209; card+reader set from €169 | Cloud via SimplySign | European CA, popular with indies outside US/CA |
| **Certum Open Source Code Signing** | Cloud €49; set €69; code-only €25 | SimplySign | **Only for genuine open-source projects.** A closed-source paid app won't qualify |
| **DigiCert OV** | "From $44/month", 12-month total shown as $696 | KeyLocker (price not shown) | The monthly and annual figures on the page don't line up, so check at checkout |
| **DigiCert EV** | $62/month, 12-month total $972 | KeyLocker | — |

Multi-year CA purchases still exist after the 460-day cap: you pay for several years, but the CA **reissues** a new certificate at least every 460 days. Each reissue may need a new key ceremony on the token or HSM (**unverified** per CA).

Count signatures before you pick a per-signature plan. A Velopack release signs every exe and dll you build plus Setup.exe and Update.exe. That can be 10–50 signatures per release, and 20 signings a month runs out fast. Artifact Signing's 5,000/month does not. The quota covers **all** signing across every certificate profile in the account.

## Decision guide

| Your situation | Do this |
|---|---|
| Individual in the US or Canada | **Artifact Signing** Basic. Cheapest, CI-friendly, no token |
| Registered company (e.g. a UK Ltd, an EU GmbH, an Australian Pty Ltd) in one of the supported countries | **Artifact Signing** with Organisation validation. Allow up to 30 business days |
| Sole trader / individual outside US/CA, no company | **OV cert with cloud signing** (SSL.com eSigner, Certum SimplySign, DigiCert KeyLocker) **plus** a Microsoft Store listing |
| Genuinely open-source, free project | Certum Open Source cert (cheap), or SignPath Foundation for OSS (**unverified** current terms) |
| Enterprise customer demands EV | Buy EV for that reason only. It does nothing for SmartScreen |
| You want zero SmartScreen friction on day one | **Microsoft Store** (MSIX, or an EXE/MSI listing). Keep your own signed download too |
| Shipping Tauri or Electron | Same identity choices; see the tool sections below for the config keys |
| Shipping on macOS too | Separate Apple Developer ID ($99/yr) and notarization. See [[macOS and Linux Packaging Basics]] |

**Which route to take:**
- **In the US or Canada:** use **Artifact Signing**.
- **Elsewhere:** Artifact Signing needs a **registered organisation** in one of the supported countries listed above; an individual outside US/CA can't validate. Without a company, buy an **OV cert with cloud signing** so CI can sign, and **also publish to the Store**.

## The signing pipeline

```mermaid
flowchart LR
    subgraph Build["CI: windows-latest"]
      P[dotnet publish] --> V[vpk pack]
      V -->|signs app exe/dll,<br/>Update.exe, Setup.exe| S{Signer}
    end
    S -->|signtool + dlib<br/>or vpk 1.3 direct| AS[(Azure Artifact Signing<br/>HSM)]
    AS -->|3-day cert| S
    S --> TS[RFC 3161 timestamp<br/>timestamp.acs.microsoft.com]
    TS --> VER[Verify: signtool verify /pa /all<br/>+ Get-AuthenticodeSignature]
    VER -->|all Valid + timestamped| REL[GitHub Release<br/>+ SHA256SUMS]
    VER -->|any failure| FAIL[Fail the build]
    GH[GitHub OIDC token] -. federated credential .-> AZ[Entra app /<br/>managed identity] -. Signer role .-> AS
```

## Setting up Artifact Signing, step by step

### 1. Azure side
1. Use a **paid** Azure subscription (Pay-As-You-Go is fine). Free, trial and sponsored subscriptions show an error when you create the account. Register the resource provider:

   Not run — check before use.
   ```powershell
   az login
   az provider register --namespace Microsoft.CodeSigning
   az provider show --namespace Microsoft.CodeSigning --query registrationState
   ```
2. Add the CLI extension (it was renamed with the product) and create a resource group and an **Artifact Signing account** (Basic SKU) in a supported region, e.g. East US, whose endpoint is `https://eus.codesigning.azure.net`. The portal works too.

   Not run — check before use.
   ```powershell
   az extension add --name artifact-signing
   az group create --name rg-signing --location EastUS
   az artifact-signing create -n myacct -l eastus -g rg-signing --sku Basic
   az artifact-signing show -n myacct -g rg-signing
   ```
   Account names: 3–24 alphanumeric characters, globally unique, start with a letter, end with a letter or number, no consecutive hyphens, not case-sensitive, and Azure rejects names starting with "one". Older CLI versions from the preview default to Basic.
3. **Identity validation** (portal only — the CLI can't do it; the account's *Identity validations* blade). You need the **Artifact Signing Identity Verifier** role, otherwise the *New identity* button is greyed out.
   - *Individual:* the subscription's Azure **billing account type must be Individual**, and the legal name and sold-to address on it must match your government-issued ID (the form copies them read-only from billing). Verification runs through Microsoft Entra Verified ID: an AU10TIX flow, Face Check, and the Authenticator app. Your email and street address are not put in the certificate; city, state and country are.
   - *Organisation:* a monitored personal mailbox on the company domain (not a shared mailbox or distribution list), business identifier, address, and a named person who also completes individual verification. It takes **1–30 business days**, longer if documents are requested.
   - Validation emails expire after **7 days**; a missed link means a new request. You get **three** document-upload attempts; documents must be issued within the last 12 months and valid for at least 2 more months.
   - To change details you **delete and recreate** the validation. Deleting a completed one stops certificate renewal for its profiles.
   - If identity validation **expires**, certificate renewal stops and signing stops. Reminders start 60 days before. Put the expiry date in your calendar.
4. Create a **Public Trust** certificate profile, e.g. `myprofile` (5–100 alphanumeric characters), linked to the validated identity. Optionally include street address or postal code in the subject.

   Not run — check before use.
   ```powershell
   az artifact-signing certificate-profile create -g rg-signing --account-name myacct -n myprofile `
     --profile-type PublicTrust --identity-validation-id YOUR_IDENTITY_VALIDATION_ID
   ```

### Regions and endpoints

| Region | Endpoint |
|---|---|
| Brazil South | `https://brs.codesigning.azure.net` |
| Central US | `https://cus.codesigning.azure.net` |
| East US | `https://eus.codesigning.azure.net` |
| Japan East | `https://jpe.codesigning.azure.net` |
| Korea Central | `https://krc.codesigning.azure.net` |
| North Central US | `https://ncus.codesigning.azure.net` |
| North Europe | `https://neu.codesigning.azure.net` |
| Poland Central | `https://plc.codesigning.azure.net` |
| South Central US | `https://scus.codesigning.azure.net` |
| Switzerland North | `https://swn.codesigning.azure.net` |
| West Central US | `https://wcus.codesigning.azure.net` |
| West Europe | `https://weu.codesigning.azure.net` |
| West US | `https://wus.codesigning.azure.net` |
| West US 2 | `https://wus2.codesigning.azure.net` |
| West US 3 | `https://wus3.codesigning.azure.net` |

Resources can't be moved across subscriptions, tenants or resource groups. Changing subscription means recreating everything (including identity validation).

### 2. Let GitHub Actions sign without secrets (OIDC)
1. Create a Microsoft Entra **app registration** (or a user-assigned managed identity). Note its **Application (client) ID**, your **Directory (tenant) ID** and the **Subscription ID**.
2. Add a **federated credential** to it:
   - **Issuer:** `https://token.actions.githubusercontent.com`
   - **Audience:** `api://AzureADTokenExchange`
   - **Subject:** must match the workflow exactly. The formats are:
     - Branch or tag: `repo:YourCompany/MyUtility:ref:refs/tags/v1.2.0`
     - Environment: `repo:YourCompany/MyUtility:environment:release`
     - Pull request: `repo:YourCompany/MyUtility:pull-request`
   - **Wildcards are not supported**, so `refs/tags/v*` won't work. For tag-triggered releases, put the job in a GitHub **environment** called `release` and use the environment subject. Microsoft's docs recommend exactly this for workflows that run on many tags. As a bonus, the environment can require your approval before signing.

   Not run — check before use.
   ```powershell
   # credential.json
   # { "name": "github-release", "issuer": "https://token.actions.githubusercontent.com",
   #   "subject": "repo:YourCompany/MyUtility:environment:release",
   #   "audiences": ["api://AzureADTokenExchange"] }
   az ad app federated-credential create --id <app-object-or-client-id> --parameters credential.json
   ```
   A wrong subject is accepted silently when you create the credential. You only find out when the token exchange fails in CI.
3. Give that identity the **Artifact Signing Certificate Profile Signer** role, scoped to the certificate profile or the account:

   Not run — check before use.
   ```powershell
   az role assignment create --assignee <client-id> `
     --role "Artifact Signing Certificate Profile Signer" `
     --scope "/subscriptions/<sub>/resourceGroups/rg-signing/providers/Microsoft.CodeSigning/codeSigningAccounts/myacct/certificateProfiles/myprofile"
   ```
   The resource path format is unverified, so copy the real ID from the portal's JSON view.
4. In GitHub, add the secrets `AZURE_CLIENT_ID`, `AZURE_TENANT_ID` and `AZURE_SUBSCRIPTION_ID`, preferably as *environment* secrets on `release`. These are identifiers, not credentials, but keeping them scoped is tidy. The workflow needs `permissions: id-token: write`.

Outside GitHub: on an Azure VM use a user-assigned managed identity with the Signer role; on GCP or other CI without managed identity, Microsoft suggests `EnvironmentCredential` with `AZURE_TENANT_ID`, `AZURE_CLIENT_ID` and `AZURE_CLIENT_SECRET` (a real secret — store it in the CI secret store and rotate it).

### 3. The metadata file (commit it, it holds no secrets)

Not run — check before use.
```json
{
  "Endpoint": "https://eus.codesigning.azure.net",
  "CodeSigningAccountName": "myacct",
  "CertificateProfileName": "myprofile"
}
```
Velopack also accepts the optional keys `ExcludeCredentials`, `AccessToken` (for example from `az account get-access-token`) and `CorrelationId`. An endpoint that doesn't match the account's region gives **403** errors. If you get HTTP 400 auth errors caused by cached credentials, add `"ExcludeCredentials": [...]` listing the credential types to skip (Microsoft FAQ).

### 4. Check the timestamp service
Not run — check before use.
```powershell
curl http://timestamp.acs.microsoft.com    # HTTP 200 = healthy
```

## Signing commands by tool

### signtool + Artifact Signing dlib (local machine or CI)
Install the client tools once with `winget install -e --id Microsoft.Azure.ArtifactSigningClientTools`. Signtool itself comes with the Windows SDK, e.g. `C:\Program Files (x86)\Windows Kits\10\bin\10.0.22621.0\x64\signtool.exe`. Use the latest SDK's signtool; an old one is a known cause of `SignerSign()` failures.

Not run — check before use.
```powershell
az login        # or azure/login in CI; the dlib uses DefaultAzureCredential-style auth (unverified detail)

& $signtool sign /v /fd SHA256 /tr "http://timestamp.acs.microsoft.com" /td SHA256 `
  /d "My Utility" /du "https://example.com" `
  /dlib "C:\...\x64\Azure.CodeSigning.Dlib.dll" /dmdf ".\signing\metadata.json" `
  .\publish\MyUtility.exe .\publish\MyUtility.Core.dll
```
- `/fd` (file digest) and `/td` (timestamp digest) are **required** in current SDKs. Use SHA256.
- `/tr` is the RFC 3161 timestamp server. `/t` is the legacy kind; don't use it.
- `/d` sets the description shown in UAC prompts, and `/du` sets the "more info" URL.
- **Match architectures:** use the x64 signtool with the x64 dlib. A mismatch is a common cause of `SignerSign()` failures (community-reported, unverified).
- The dlib also needs the matching **.NET runtime** and the **VC++ redistributable**; if signtool "succeeds" silently but nothing is signed, check those first.
- Signtool exit codes are 0 for success, 1 for failure and 2 for success with warnings. Treat 2 as a failure in CI.
- MSIX signing loops through every file in the package; that is expected.

### Verify (always, in CI)
Not run — check before use.
```powershell
signtool verify /pa /all /tw /v .\Releases\YourCompany.MyUtility-win-Setup.exe
```
- `/pa` uses the normal Authenticode policy. Without it, signtool uses the *driver* policy, and a valid app looks invalid.
- `/all` checks every signature on the file. `/tw` warns if there is no timestamp.
- If Explorer shows no **Digital Signatures** tab, that doesn't mean unsigned: not every file type has the tab. Use `signtool verify /v /debug /pa <file>`.

PowerShell equivalent that also checks the publisher and timestamp:

Not run — check before use.
```powershell
$expected = 'CN=YourCompany*'
Get-ChildItem .\verify -Recurse -Include *.exe,*.dll | Where-Object { $_.Name -like 'MyUtility*' -or $_.Name -in 'Update.exe','Setup.exe' } | ForEach-Object {
  $s = Get-AuthenticodeSignature $_.FullName
  if ($s.Status -ne 'Valid')                       { throw "$($_.Name): $($s.Status) $($s.StatusMessage)" }
  if ($s.SignerCertificate.Subject -notlike $expected) { throw "$($_.Name): unexpected signer $($s.SignerCertificate.Subject)" }
  if (-not $s.TimeStamperCertificate)              { throw "$($_.Name): not timestamped" }
}
```

### Velopack
Signing flags on `vpk pack` (Windows):

| Flag | What it does |
|---|---|
| `--azureTrustedSignFile <path>` | Sign with Artifact Signing using the metadata JSON. From **Velopack 1.3** this works on Windows, Linux and macOS hosts (MSI still needs Windows) |
| `--signParams "<args>"` | Arguments passed to `signtool.exe`, without the `sign` verb. Use absolute paths |
| `--signTemplate "<command>"` | Any signing command. `{{file}}` = one file per call; `{{file...}}` = many files per call if your tool can batch |
| `--signParallel <n>` | Files per signtool call (default 10). `1` disables batching |
| `--signExclude <regex>` | Skip files that shouldn't be signed (**unverified** — not on the signing page checked 2026-11; check `vpk pack -h`) |

- **Velopack 1.3+ (prerelease on 2026-11-27, 1.3.39):** `vpk` signs directly, without signtool, using DefaultAzureCredential (environment variables, managed identity or the Azure CLI):

  Not run — check before use.
  ```powershell
  vpk pack ... --azureTrustedSignFile signing/metadata.json
  ```
  It signs your application binaries, `Setup.exe` and the MSI if you build one. **Files that are already signed are left alone**, so third-party signed DLLs keep their own signatures.
- **Velopack 1.2.x (stable, 1.2.161):** `--azureTrustedSignFile` drives signtool plus the Artifact Signing dlib, so it is Windows only. Whether `vpk` bundles signtool or the dlib isn't documented. The explicit route is a sign template:

  Not run — check before use.
  ```powershell
  $tmpl = "`"$signtool`" sign /fd SHA256 /tr http://timestamp.acs.microsoft.com /td SHA256 /dlib `"$dlib`" /dmdf `"$PWD\signing\metadata.json`" {{file}}"
  vpk pack ... --signTemplate $tmpl
  ```
  `{{file}}` is replaced with each file to sign. If your tool can batch, `{{file...}}` passes many at once. `--signParallel 1` turns batching off.
- **OV cert in a PFX or cloud HSM:** pass signtool arguments without the `sign` verb:

  Not run — check before use.
  ```powershell
  vpk pack ... --signParams "/fd sha256 /td sha256 /tr http://timestamp.digicert.com /sha1 <thumbprint>"
  ```
- **macOS from Velopack:** `--signAppIdentity`, `--signInstallIdentity`, `--notaryProfile`, `--keychain`, `--signEntitlements`, `--signDisableDeep`. Details in [[macOS and Linux Packaging Basics]].

### Inno Setup
Define a tool named `artifactsign` (IDE: *Tools > Configure Sign Tools*) whose command ends in `$f`, then put `SignTool=artifactsign` in `[Setup]`. Inno then signs Setup, the uninstaller and its temporary copies. The full script is in [[Packaging and Installers]].

Not run — check before use.
```ini
; Sign tool defined on the command line instead of the IDE:
; ISCC.exe "/Sartifactsign=C:\path\signtool.exe sign /fd SHA256 /tr http://timestamp.acs.microsoft.com /td SHA256 /dlib C:\path\Azure.CodeSigning.Dlib.dll /dmdf C:\path\metadata.json $f" setup.iss
[Setup]
SignTool=artifactsign
SignedUninstaller=yes
```
`SignedUninstaller=yes` is the default when `SignTool` is set (**unverified** — check the Inno help for your version).

### Tauri 2
`src-tauri/tauri.conf.json` → `bundle.windows`:
- **Local OV cert:**

  Not run — check before use.
  ```json
  { "certificateThumbprint": "A1B1...", "digestAlgorithm": "sha256", "timestampUrl": "http://timestamp.digicert.com" }
  ```
  Tauri's guide says this route covers only OV certificates obtained before June 2023; for later certificates, follow your issuer's instructions.
- **Artifact Signing:** install with `cargo install artifact-signing-cli`, then:

  Not run — check before use.
  ```json
  { "signCommand": "artifact-signing-cli -e https://eus.codesigning.azure.net -a myacct -c myprofile -d \"My Utility\" %1" }
  ```
  `%1` is the file. The CLI reads `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` and `AZURE_TENANT_ID`, so this route uses a client secret rather than OIDC. Scope the secret to the signing role only, and rotate it. (The crate name may still be the older `trusted-signing-cli` in some guides — **unverified** which name is current.)
- **Azure Key Vault (an OV/EV cert you own):** `signCommand` with `relic`, as in Tauri's guide.
- A custom `signCommand` is also how you sign when cross-compiling from Linux or macOS.
- Tauri's **updater signature** (minisign key pair) is separate from Authenticode. You need both; see [[Auto-Update Options]].

### electron-builder v27
`win.sign` (v26 used `win.azureSignOptions`). See electron-builder's Windows signing page. With Artifact Signing, electron-builder passes the endpoint, account and profile; with an OV cert in a cloud HSM, point `win.sign` at a script that calls your vendor's tool. Keep `publisherName` in sync with the certificate subject, because electron-updater compares it.

### Other routes
The PowerShell module `ArtifactSigning`, the SDK, the Azure DevOps task `AzureArtifactSigning@<version>` (an Azure DevOps extension — double-clicking its `.vsix` fails with a misleading "InvalidSignature"), and the GitHub Action `azure/artifact-signing-action@v2`, which signs a folder:

Not run — check before use.
```yaml
- uses: azure/artifact-signing-action@v2
  with:
    endpoint: https://eus.codesigning.azure.net/
    signing-account-name: myacct
    certificate-profile-name: myprofile
    files-folder: ${{ github.workspace }}\publish
    files-folder-filter: exe,dll
    file-digest: SHA256
    timestamp-rfc3161: http://timestamp.acs.microsoft.com
    timestamp-digest: SHA256
```
The action runs on Windows runners only. Its other inputs are `files`, `files-folder-recurse`, `files-folder-depth`, `files-catalog`, `append-signature`, `description`, `description-url`, `timeout`, `batch-size`, `cache-dependencies` and `trace`.

## What to sign
- Every `.exe` and `.dll` **you build**. Third-party DLLs that are already signed don't need it. Also sign the installer, the **uninstaller** (Inno: `SignTool` directive), update packages, MSI files, and any PowerShell scripts you ship.
- Always **timestamp**. Without it, signatures die when the certificate expires, and with Artifact Signing that is 3 days.
- **Don't modify files after signing.** Resource editing, re-zipping or patching version info all break the signature. Sign last, verify after.
- Keep **one signing identity** for the life of the product.
- **Never sign anything that behaves like a PUA** (bundled offers, aggressive tweaks without consent). The negative reputation sticks to your certificate.
- MSIX: the manifest `Publisher` must equal the certificate subject exactly. If your Artifact Signing subject differs from an older certificate, follow Microsoft's MSIX *persistent identity* guidance.

## Changing certificates without stranding users
Do this when an OV certificate renews under a new subject, or when you move from OV to Artifact Signing:
1. **Keep the subject identical if you can.** That means the same legal name, which is what users see and what electron-updater compares.
2. **Electron:** ship a bridging release whose `app-update.yml` / `publisherName` lists **both** old and new names. Switch only after most users have it.
3. **Velopack:** updates are signed packages fetched from your feed. A publisher change mostly affects SmartScreen reputation and any self-check you wrote. Update your in-app "verify my own signature" check to accept both subjects for one release.
4. **MSIX / Store:** a publisher change changes the package family name unless you use persistent identity; plan this before v1.
5. **SmartScreen:** expect warnings to return for a while with a new identity. Lean on the Store listing during the overlap.
6. Update the "Verify this download" page, the AV FAQ hashes and the winget manifest notes.
7. Put renewal dates in the calendar 60 days ahead: OV is at most 460 days, and Artifact Signing identity validation also expires. Deleting an Artifact Signing certificate profile does **not** revoke existing signatures; they stay valid.

## Smoothing the first weeks
- Tell beta users to expect the prompt and how to check your publisher name.
- Distribute through the **Store** in parallel. Store installs skip SmartScreen.
- Release less often in the first month. Every new hash starts its own file reputation, though a signed publisher helps.
- Host downloads on your own HTTPS domain or GitHub Releases. Avoid file lockers and URL shorteners.
- Don't rename the download file every build (`MyUtility-Setup.exe` on the site, versioned copies in releases). Consistent names and URLs help users trust what they see.
- Keep a winget listing: power users install through it and enterprise IT can allow-list your publisher.

## Errors and fixes

| Error / symptom | Likely cause | Fix |
|---|---|---|
| HTTP **403** from the signing endpoint | Endpoint region doesn't match the account (e.g. `wus2` vs `eus`), the identity lacks the Signer role, subscription not "Registered", identity validation not **Completed**, profile not active, or network | Use the account's exact endpoint. Assign **Artifact Signing Certificate Profile Signer** on the profile. Wait a few minutes for the role to propagate. Check dlib path/version and install the VC++ redistributable |
| HTTP **400** authentication error | Cached credentials in DefaultAzureCredential | Add `ExcludeCredentials` to the metadata JSON |
| HTTP **401** | Not authenticated | Sign out and in again (`az logout`, `az login`) |
| HTTP **404** | Configuration or firewall rules changed | Check endpoint, account and profile names; check outbound firewall |
| `MsalUiRequiredException` | Local token cache | Usually clears after the cache refreshes; re-run `az login` |
| `Azure.Identity.CredentialUnavailableException` | Running outside Azure, managed identity probe fails | Exclude ManagedIdentity in the metadata `ExcludeCredentials` |
| "No certificates were found that met all the given criteria." | signtool is looking in the local cert store, not using the dlib | Check `/dlib` path, dlib version and name, `/dmdf` path and signtool version |
| `SignerSign() failed.` (-2147024846 / `0x80070032`) | Old signtool | Use the latest Windows SDK signtool |
| `SignerSign() failed` with another HRESULT | Architecture mismatch between signtool and dlib, wrong `/dmdf` path, or missing `/fd` | x64 signtool + x64 dlib. Absolute paths. `/fd SHA256` |
| `0x8007000b` (-2147024885) when signing MSIX | Manifest `Publisher` doesn't match the certificate subject | Copy the subject string verbatim from the portal into the manifest |
| `0x80004005` with service principal + certificate auth | Environment variables wrong | Check the `EnvironmentCredential` variable names |
| signtool says "succeeded" but file isn't signed | Missing .NET runtime for the dlib, or the file type has no Signature tab | Install the runtime; verify with `signtool verify /v /debug /pa` |
| `AADSTS70021` / "no matching federated identity record" in `azure/login` | OIDC subject doesn't match (tag vs environment, typo, case) | Use the environment subject `repo:Owner/Repo:environment:release` and put the job in that environment |
| "The specified timestamp server either could not be reached or returned an invalid response" | Network blip or rate limit at the TSA | Retry with backoff; check `curl http://timestamp.acs.microsoft.com`. With Artifact Signing never ship without a timestamp; fail the build |
| Signature valid today, "expired" next week | Signed without a timestamp (Artifact certs live 3 days) | Always pass `/tr ... /td SHA256`. Verify with `/tw` |
| `signtool verify` says invalid, Explorer says fine | Verified without `/pa` (driver policy) | `signtool verify /pa /v` |
| SmartScreen still warns on a signed build | Normal for a new identity or a new hash | Keep the identity stable. Use the Store channel. Wait for reputation |
| Smart App Control blocks a signed build | Brand-new file with no reputation yet, or a file you missed | Sign every PE file; check the blocked file's signature; wait for reputation |
| Uninstaller or Update.exe unsigned | Signed only Setup.exe after packaging | Sign inside the packager (Velopack sign options, Inno `SignTool`) |
| Per-signature plan (eSigner) ran out mid-release | Velopack signs many files | Count signatures per release, or switch to Artifact Signing or a bigger tier |
| `Publisher` mismatch when installing MSIX | Manifest `Publisher` doesn't equal the cert subject exactly | Copy the subject string verbatim, or let the Store sign |
| "New identity validation" button greyed out | Missing Identity Verifier role | Assign **Artifact Signing Identity Verifier** to yourself |
| Individual validation: "You don't have permission to access this page" | Signed in with a different email than the request | Use the same email for the request and the Microsoft account |
| Face Check failed / name or address mismatch | Lighting, or billing details don't match the ID | Delete request and Verified ID, fix billing name/address, retry in even light |
| Account creation error on subscription | Free, trial or sponsored subscription | Upgrade to Pay-As-You-Go |

## Checklist
- [ ] Signing route chosen with the decision guide (eligibility checked for your country and entity type).
- [ ] Paid Azure subscription, `Microsoft.CodeSigning` registered, account in the right region, endpoint recorded.
- [ ] Identity validation **Completed**; expiry date in the calendar.
- [ ] Public Trust profile created; `signing/metadata.json` committed.
- [ ] Federated credential uses the environment subject; `release` environment has a required reviewer.
- [ ] CI signs inside the packager and fails on unsigned/untimestamped/wrong-subject files.
- [ ] Manual spot check: Properties > Digital Signatures shows the right publisher and a timestamp.
- [ ] Store listing and winget manifest planned to offset early SmartScreen friction.

## Quick reference

| Thing | Value |
|---|---|
| Artifact Signing timestamp URL | `http://timestamp.acs.microsoft.com` |
| Resource provider | `Microsoft.CodeSigning` |
| CLI extension | `az extension add --name artifact-signing` |
| Signer role | Artifact Signing Certificate Profile Signer |
| Identity role | Artifact Signing Identity Verifier |
| Client tools (winget) | `Microsoft.Azure.ArtifactSigningClientTools` |
| Artifact cert lifetime | 3 days, auto-renewed |
| CA cert max validity | 460 days (issued from 2026-03-01) |
| Basic / Premium quota | 5,000 / 100,000 signatures per month |
| OIDC issuer / audience | `https://token.actions.githubusercontent.com` / `api://AzureADTokenExchange` |
| signtool must-haves | `/fd SHA256 /tr <tsa> /td SHA256` |
| Verify | `signtool verify /pa /all /tw /v <file>` |
| Signtool exit codes | 0 ok, 1 fail, 2 warnings (treat as fail) |

## Worked example
**Goal:** get a focus-timer tray utility and a small file-renamer CLI signed as an **individual developer outside the US/Canada** (for example in the UK, an EU country or Australia), then make CI refuse to publish anything signed wrongly. A US or Canadian individual skips Step 1 and uses Artifact Signing Basic.

**Step 1 — pick the identity.** As an individual outside the US/Canada you can't use Artifact Signing (individuals: US/Canada only). Two real routes:

| Route | Cost (2026-11, check before buying) | When it fits |
|---|---|---|
| Register a company in a supported country (e.g. a UK Ltd, an EU GmbH or SARL, an Australian Pty Ltd), then onboard Artifact Signing as an organisation | Company admin plus from $9.99/month | You plan to sell several apps for years; the publisher name becomes the company |
| OV certificate with cloud signing (SSL.com eSigner, Certum SimplySign, DigiCert KeyLocker) in your own name | About $130–$310/yr; max 460 days per certificate | Fastest start; renew about every 15 months |

Either way, also list the focus timer in the Microsoft Store, which gives a warning-free first install. The CLI is usually installed through winget or a zip, so its signature and winget's own validation matter more than SmartScreen.

**Step 2 — sign inside the packager** so the main exe, `Update.exe`, `Setup.exe` and the uninstaller all get the same identity (see the Velopack section above for the exact flags you chose).

**Step 3 — add a verify gate** that runs after packing and fails the job on any unsigned file, missing timestamp or wrong subject.

Not run — check before use.
```powershell
# scripts/verify-signatures.ps1  — run in CI after vpk pack
param(
  [string]$Dir = "Releases",
  [string]$ExpectedSubject = "CN=YOUR PUBLISHER NAME"   # exact subject from your cert
)
$bad = @()
$files = Get-ChildItem $Dir -Recurse -Include *.exe, *.dll, *.msix -File
foreach ($f in $files) {
  $sig = Get-AuthenticodeSignature $f.FullName
  if ($sig.Status -ne 'Valid') { $bad += "$($f.Name): status $($sig.Status)"; continue }
  if ($sig.SignerCertificate.Subject -notlike "$ExpectedSubject*") { $bad += "$($f.Name): subject $($sig.SignerCertificate.Subject)" }
  if (-not $sig.TimeStamperCertificate) { $bad += "$($f.Name): no timestamp" }
}
& signtool verify /pa /all /tw (Get-ChildItem $Dir -Filter *Setup.exe).FullName
if ($LASTEXITCODE -ne 0) { $bad += "signtool verify failed on Setup.exe" }
if ($bad) { $bad | ForEach-Object { Write-Error $_ }; exit 1 }
"All $($files.Count) files signed, timestamped and from $ExpectedSubject"
```
Note: files inside a `.nupkg` are not scanned by this script. Sign the publish folder before packing, or unzip the full package in CI and run the same check on it.

**Step 4 — diary the renewals.** Put the certificate expiry (or the Artifact Signing identity validation renewal) in the release checklist 60 days ahead. With 460-day certificates that is about every 15 months, so plan for at least one renewal per year of sales.

**Step 5 — measure the warning.** After v1.0 ships, test the download on the clean VM each week and note when the SmartScreen prompt stops. Early buyers get a short "More info → Run anyway" note on the download page until then.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Coverage | Every shipped PE file (exe, dll, Setup, Update.exe, uninstaller, helpers, native modules) is signed and timestamped; CI fails on any unsigned file |
| Identity | One publisher name, identical on the certificate, installer, Add/Remove Programs, winget, MSIX and the website; it never changes without a plan |
| Keys | Private keys only in an HSM or cloud signing service (Artifact Signing, Key Vault, eSigner, KeyLocker); CI signs over OIDC or short-lived credentials; no `.pfx` in the repo or secrets store if avoidable |
| Renewals | Certificate (max 460 days for certificates issued from 2026-03-01) and Artifact Signing identity validation expiries are in the calendar 60 days ahead |
| SmartScreen | Users see a verified publisher name; the Store and winget listings exist as warning-free routes while reputation builds |
| Verification | `signtool verify /pa /all /tw` passes on the release artifacts in CI and by hand on a clean VM after a browser download |
| Cross-platform | macOS builds are Developer ID signed, notarized and stapled; Tauri/Electron update signatures are separate and documented ([[macOS and Linux Packaging Basics]]) |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Saying an EV certificate gives instant SmartScreen reputation | No longer true; EV and OV both build reputation over time |
| Suggesting a 2- or 3-year certificate | Certificates issued from 2026-03-01 are capped at 460 days; multi-year purchases mean reissues |
| Telling an individual outside the US/Canada to use Artifact Signing | Individuals must be in the US or Canada; elsewhere use an organisation in a supported country or an OV certificate with cloud signing |
| Signing without a timestamp (`/tr` + `/td sha256`) | Untimestamped signatures die with the certificate |
| Signing only the main exe | Sign every PE file, including Velopack's Setup/Update and native DLLs |
| Using SHA-1 digests or the old `/t` timestamp switch | SHA-256 (`/fd sha256 /td sha256`) with an RFC 3161 server |
| Storing a `.pfx` and password as plain CI secrets | Cloud HSM signing with OIDC; if a file is unavoidable, scope it to a protected environment |
| Re-signing or editing files after packaging | Sign before packing (or let the packer sign), never modify signed files |
| Promising "no SmartScreen warning on day one" without the Store | Only Store installs are warning-free from the first download |

## Pitfalls
- **Buying EV for SmartScreen.** It no longer helps. Buy OV or use Artifact Signing.
- **Assuming an individual outside the US/Canada (UK, EU, Australia and so on) can use Artifact Signing.** Individuals must be in the US or Canada; elsewhere you need a registered organisation.
- **Using a free or trial Azure subscription.** Account creation fails.
- **Wildcard tag subjects in the federated credential.** Not supported; use an environment subject.
- **Skipping the timestamp.** Artifact Signing certificates expire in 3 days and your signatures die with them.
- **Signing only Setup.exe.** The installed exe, Update.exe and uninstaller stay unsigned and trip Smart App Control.
- **Editing files after signing** (rcedit, re-zip). Breaks signatures.
- **Changing identity casually.** Resets reputation and can break MSIX identity and electron-updater checks.
- **Letting identity validation or an OV cert lapse.** Signing stops on release day. Diary it 60 days ahead.
- **Signing PUA-like behaviour.** Negative reputation follows the certificate.

## FAQ
**Is EV worth the extra money in 2026?** No, not for SmartScreen: EV starts with no reputation like OV. Buy EV only if a partner program specifically requires it.

**Can an individual outside the US/Canada (for example in the UK or EU) use Artifact Signing?** No: individuals must be in the US or Canada. A registered organisation in a supported country can; see the Azure quickstart prerequisites, which change, so re-check before you build CI around it.

**How long until SmartScreen stops warning?** No fixed number. It depends on clean downloads over time, often weeks for a small app. The Store is the only route that never warns.

**Do I sign DLLs too?** Sign every PE file you ship that you built: exe, dll, installer, uninstaller and update helper. Smart App Control can block unsigned DLLs loaded by a signed exe.

**What if my certificate expires?** Timestamped signatures stay valid after expiry; new builds can't be signed until you renew. Without a timestamp every signature dies with the certificate.

**Will changing to a new certificate break updates?** It resets SmartScreen reputation, can break MSIX identity and electron-updater publisher checks. Change only with a bridge release; see "Changing certificates without stranding users" above and [[Auto-Update Options]].

**Does signing stop antivirus detections?** Not on its own. That's [[Antivirus False Positives]].

**Can I sign in GitHub Actions without storing secrets?** With Artifact Signing, yes: OIDC federated credentials. With an OV cloud certificate you usually store the vendor's API credentials as encrypted repository secrets, scoped to a protected environment.

## Unverified / changes fast
- Artifact Signing Premium price (about $99.99/month) — pricing page figures didn't render on 2026-11-27.
- Vendor CA prices in the price table (seen 2026-11-27; change often).
- Velopack `--signExclude` flag; whether Velopack 1.2 bundles signtool/the dlib.
- The exact Artifact Signing role-assignment scope path.
- The current crate name for the Tauri Artifact Signing CLI (`artifact-signing-cli` vs older `trusted-signing-cli`).
- Inno Setup `SignedUninstaller` default.
- Architecture-mismatch cause of `SignerSign()` errors (community reports).
- SignPath Foundation OSS terms.
- Supported country lists for Artifact Signing change; re-check the quickstart prerequisites before onboarding.

## Real-world references
- [[Postmortems - Supply Chain and Update Failures]] — stolen or misused signing keys and hijacked updaters, and what signing would and wouldn't have prevented.
- [[Reference Repos - Windows Desktop Apps]] — how PowerToys, ShareX and other open-source Windows apps sign in CI.
- [[Platform Policies and Guidelines Directory]] — Microsoft Store and winget signing rules.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — the Build Kit workflow with the signing and verify steps in place.
- [[Errors and Fixes - Git, CI and Windows Packaging]] — signtool and timestamp error fixes.
- [[Dependency and Supply-Chain Hygiene]] — keeping the build that you sign trustworthy.
- SmartScreen reputation for app developers: https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation
- SignTool reference: https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool

## Sources
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation — EV no bypass, hash + publisher signals, Store never warns, Smart App Control, $9.99 start price (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/artifact-signing/overview — service overview
- https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart — country lists (orgs and individuals), billing account type, regions/endpoints, CLI commands, 1–30 business days, 3 document attempts, naming rules (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/artifact-signing/faq — paid subscription only, no EV ever, no custom CN/O, FIPS 140-3 L3, 7-day email link, error code table, timestamp health check (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/artifact-signing/how-to-signing-integrations — signtool, PowerShell, GitHub Actions, SDK routes
- https://azure.microsoft.com/en-us/pricing/details/artifact-signing/ — Basic/Premium quotas and profile counts (checked 2026-11)
- https://github.com/azure/artifact-signing-action — action inputs
- https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure-openid-connect — OIDC with GitHub
- https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation-create-trust — federated credential subjects, no wildcards
- https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool — signtool switches
- https://cabforum.org/2025/11/17/ballot-csc-31-maximum-validity-reduction — 460-day cap (checked 2026-11)
- https://cabforum.org/working-groups/code-signing/requirements/ — Code Signing Baseline Requirements
- https://knowledge.digicert.com/alerts/code-signing-certificates-459-day-validity — DigiCert 459 days (checked 2026-11)
- https://www.ssl.com/article/reminder-reduced-code-signing-certificate-lifecycles/ — SSL.com 458 days from 2026-02-27 (checked 2026-11)
- https://www.ssl.com/certificates/code-signing/buy/
- https://www.ssl.com/certificates/ev-code-signing/buy/
- https://www.ssl.com/guide/esigner-pricing-for-code-signing/
- https://www.ssl2buy.com/sectigo-code-signing.php
- https://shop.certum.eu/code-signing.html
- https://www.digicert.com/signing/code-signing-certificates
- https://docs.velopack.io/packaging/signing — `--azureTrustedSignFile` (cross-platform from 1.3), `--signParams`, `--signTemplate`, `--signParallel`, macOS flags (checked 2026-11)
- https://docs.velopack.io/reference/cli/content/vpk-windows
- https://github.com/velopack/velopack/releases — 1.2.161 stable, 1.3.39 prerelease (checked 2026-11)
- https://v2.tauri.app/distribute/sign/windows/
- https://www.electron.build/docs/features/code-signing/code-signing-win
- https://jrsoftware.org/ishelp/topic_setup_signtool.htm
- https://jrsoftware.org/files/is7-whatsnew.htm

## Related
- [[Antivirus False Positives]] — detections and quarantines, a separate problem
- [[Packaging and Installers]] — where signing plugs into Velopack, Inno, MSIX
- [[Auto-Update Options]] — updater signatures and publisher changes
- [[Desktop Testing Crash Reporting and CI]] — the full release workflow
- [[From Zero to Shipped Walkthrough]] — the first end-to-end signing run
- [[Desktop App Release Checklist]] — per-release signing checks and renewals
- [[macOS and Linux Packaging Basics]] — Developer ID, notarization, Linux signing
- [[Secure Auto-Update and Supply-Chain Safety]] — supply-chain view of signing keys
- [[Where to Sell Desktop Software]] — Store and storefront distribution
