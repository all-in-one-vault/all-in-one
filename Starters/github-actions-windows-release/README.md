# GitHub Actions Release Pipeline for a Windows App starter

Tag-triggered release workflow for a .NET Windows app: test, publish x64 + Arm64, Velopack installer, optional signing, checksums, provenance, GitHub release, winget.

- **Template note:** [[Template - GitHub Actions Release Pipeline for a Windows App]] (source of truth; the files here are its code blocks extracted as-is)
- **Stack:** github-actions, dotnet, velopack, azure-artifact-signing, azuresigntool, winget, powershell
- **Check status:** Not built (2026-12-02)
- **Index:** [[Starters Index]]

## Prerequisites

- A .NET Windows app repo (fits the [[Template - WPF Tray Utility]] starter)
- GitHub repository with Actions; optional Azure Artifact Signing account and winget token as repo secrets

## Setup, run and test (from the note)

Copied from the template note. Where the note says to scaffold a project and paste files, this folder already holds those files.

### One-time setup
| What | Where | Value |
|---|---|---|
| Environment `release` | Repo → Settings → Environments | Optional required reviewer = manual "go" before signing |
| `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` | Environment `release` secrets | From the Entra app registration below |
| `WINGET_PAT` | Repo secret | Classic PAT with `public_repo` for the account that forks `microsoft/winget-pkgs` |
| `SIGN_MODE` | Repo variable | `artifact`, `keyvault` or `none` |
| `KV_URL`, `KV_CERT` | Repo variables (keyvault mode) | `https://YOUR_VAULT.vault.azure.net/`, certificate name |

Azure side (once):
1. Entra ID → App registrations → New (e.g. `github-release-signing`).
2. Certificates & secrets → **Federated credentials** → GitHub Actions: organisation/user, repository, entity **Environment** = `release`. Subject becomes `repo:YOUR_GITHUB_USER/YOUR_REPO:environment:release`. Wildcards aren't supported, which is why the jobs use `environment: release`.
3. Give that app's service principal:
   - Artifact Signing: the **Artifact Signing Certificate Profile Signer** role on the certificate profile (role name per Velopack's signing docs, checked 2026-11-28).
   - Key Vault: **Key Vault Crypto User** + **Key Vault Certificate User** on the vault (RBAC mode). **Unverified** minimal role set; check AzureSignTool's README.
4. For Key Vault, the certificate must be an HSM-backed key (CA rules since 2023 require hardware key storage for code signing). Most CAs (DigiCert, Sectigo, SSL.com) can issue straight into Azure Key Vault Premium / Managed HSM.

winget side (once): create and merge the first manifest manually (`wingetcreate new <Setup.exe url>`), because `update` needs an existing package.

## App hook: `--smoke-test` (snippet from the note)

The package job runs the published exe with `--smoke-test` and expects exit code 0. Add this to `Program.cs` right after `using IHost host = builder.Build();` (not run, check before use):

```csharp
if (args.Contains("--smoke-test"))
{
    // Proves the published folder has every dependency and DI resolves. No window, no tray, no network.
    host.Start();
    _ = host.Services.GetRequiredService<MyTray.Shell.ShellService>();
    Task.Run(() => host.StopAsync(TimeSpan.FromSeconds(5))).GetAwaiter().GetResult();
    Log.Information("Smoke test OK");
    return 0;
}
```

Secrets and the rest of the one-time setup are described in the note.

## Build status

**This folder:** Not built 2026-12-02: a workflow can only run on GitHub. `release.yml` and `signing/metadata.json` parse; nothing executed. The note marks every block "Not run".

**The note's own check:** Not built by the note: every block is marked "Not run — check before use" (versions checked against docs on 2026-11-28).

Details of the note's build check (dates, versions, what changed) are in [[Template - GitHub Actions Release Pipeline for a Windows App]]; read its "Unverified / changes fast" section before relying on versions.

## Added or changed when making this folder

- `.gitignore` (the note does not give one).
- Copy these three files into your app repo (`.github/workflows/release.yml`, `docs/CHANGELOG.md`, `signing/metadata.json`). The note's `--smoke-test` hook for `Program.cs` is a snippet, so it is shown below rather than saved as a file.

## Files

```text
.github/workflows/release.yml
.gitignore
README.md
docs/CHANGELOG.md
signing/metadata.json
```
