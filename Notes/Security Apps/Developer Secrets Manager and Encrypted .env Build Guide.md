---
created: 2026-12-01
updated: 2026-12-01
tags: [security, secrets, dotenv, age, sops, ci, developer-tools, cli]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to build (or choose and wire up) a developer secrets tool: encrypted .env files with per-value age encryption, team recipients and rotation, run-time injection without plaintext on disk, CI delivery via OIDC, leak scanning, and the 2026 landscape (sops 3.13, age 1.4, dotenvx, Infisical, cloud secret stores), with a Go CLI core and two worked examples."
use-when: ["building a CLI or desktop tool that stores API keys and tokens for developers", "sharing a Discord bot token, Stripe key or Roblox Open Cloud key across a small team safely", "replacing plaintext .env files in a repo", "getting secrets into GitHub Actions or a deploy without long-lived keys", "deciding between sops, dotenvx, Infisical and a cloud secret manager"]
stack: [go, age, sops, dotenvx, github-actions, typescript, nodejs, bash]
level: intermediate
verified: 2026-12-01
---

# Developer Secrets Manager and Encrypted .env Build Guide

A developer secrets tool keeps API keys, bot tokens, database URLs and signing keys out of plaintext files, chat messages and git history, while still letting code read them at run time. Leaked secrets in repositories remain one of the most common causes of real incidents for small teams. This note covers how to choose a tool, how to build one (encrypted `.env` with per-value encryption and a `run` command), and how to wire secrets into CI and deploys.

> [!summary] TL;DR
> - **Rule zero:** secrets never go into client apps (mobile, desktop, browser extension, Roblox client). Anything shipped to users is public. Put the key on a server and give clients scoped, short-lived tokens.
> - For a repo: encrypt **each value**, not the whole file, so diffs and code review still work (`API_URL` visible, `STRIPE_KEY=ENC[...]`). This is what **sops** (3.13.3, 2026-07-23) and **dotenvx** (npm 2.38.2 on 2026-12-01) do. Use **age** (1.4.0, 2026-12-01) X25519 recipients, one per person and one per environment/CI.
> - **Inject, don't write.** `tool run -- node bot.js` decrypts into the child process's environment only. No decrypted `.env` on disk, no secrets in shell history.
> - **CI:** prefer OIDC federation (GitHub Actions to AWS/GCP/Azure/Vault) over long-lived cloud keys; if you must use a stored CI secret, store the age identity for that environment only, and scope it to the deploy job's environment with required reviewers.
> - **Rotation is the real feature.** Removing a teammate means re-encrypting to remaining recipients **and rotating every secret they could read**; re-encryption alone does not un-leak.
> - Add a **pre-commit and CI secret scan** (gitleaks or similar) and enable the host's push protection. Assume a leaked key is compromised within minutes and rotate first, then clean history.

## Use this note when

- You are building a CLI, desktop or VS Code tool that stores developer credentials (API keys, tokens, SSH or signing keys).
- A small team shares secrets for a Discord bot, a SaaS, a game backend or a Roblox publishing pipeline and currently passes `.env` files around in chat.
- You want secrets in git (encrypted) for reproducible deploys, or you want to move to a hosted secret manager and need to know the trade-offs.
- **Read instead:** storing *end-user* secrets on a device is [[Mobile and macOS Client Hardening]] (platform keystores) and [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]; signing keys for releases are in [[Secure Auto-Update and Supply-Chain Safety]]; API keys you issue to *your* customers are in [[API Keys, Personal Access Tokens and Usage Quotas]].

## 1. Threats this tool must handle

| Threat | Example | Control |
|---|---|---|
| Secret committed to git | `.env` added by `git add .` | `.gitignore`, encrypted-by-default files, pre-commit scan, push protection |
| Secret in a public client | Stripe secret key in a React Native bundle; Open Cloud key in a Roblox LocalScript | Architecture: server-side only, scoped tokens |
| Secret pasted in chat or tickets | Bot token in a Discord DM to a helper | Share via the tool (recipient-encrypted), never as text |
| Laptop stolen | Plaintext `.env` files in 12 project folders | Encrypted files; identity key protected by OS keystore or passphrase |
| Ex-teammate | Still has a clone and their age key | Re-encrypt without them **and** rotate the values |
| CI compromise | Malicious dependency reads env vars in a test job | Secrets only in deploy jobs, environment protection, OIDC short-lived credentials |
| Logs | `console.log(process.env)` or crash reports with env | Redaction, never log env, error reporters' scrubbing |
| Supply chain | Compromised npm package exfiltrates `.env` at install time | Install with `--ignore-scripts` where possible, no plaintext env files on disk, lock files |

The 2025 wave of npm worm attacks (Shai-Hulud style) specifically harvested tokens from developer machines and CI environments; plaintext `.env` files and long-lived tokens in CI were the jackpot. See [[Postmortems - Supply Chain and Update Failures]].

## 2. Choose before you build

| Tool | Model | Good for | Watch out |
|---|---|---|---|
| **sops** (CNCF) + **age** | Per-value encryption of YAML/JSON/ENV/INI files in git; recipients are age keys, PGP or cloud KMS | Teams that want secrets in git, GitOps, multiple environments | Learning curve for `.sops.yaml` rules; Go binary per platform |
| **dotenvx** | Per-value encryption of `.env` with public key in the file, private key in `.env.keys` or `DOTENV_PRIVATE_KEY_*` | Node and polyglot apps already using `.env`; very easy start | Asymmetric scheme specific to the tool; one key per environment rather than per person |
| **git-crypt** | Transparent encryption of whole files in git (GPG or symmetric key) | Legacy | Whole-file blobs (no useful diffs); removing users requires key rotation; maintenance pace slow |
| **1Password / Bitwarden Secrets Manager CLI** | Hosted vault; `op run` / `bws run` inject at run time | Teams already paying for a password manager | Vendor dependency; machine accounts cost |
| **Infisical** (open source, self-hostable; v0.167.18 on 2026-12-01) / **Doppler** (hosted) | Hosted secret manager with environments, CLI injection, integrations | Teams wanting a UI, audit log, sync to platforms | Another service to secure; self-hosting means running it well (see [[Self-Hosted Server Deployment for E2EE Apps]]) |
| **HashiCorp Vault / OpenBao** | Full secret server, dynamic DB credentials, PKI | Larger backends | Operationally heavy for small teams; Vault licence is BSL, OpenBao is the MPL fork |
| **Cloud secret stores** (AWS Secrets Manager, GCP Secret Manager, Azure Key Vault) | Hosted per-cloud, IAM-controlled | Apps already on that cloud | Per-secret pricing; local dev story needs a CLI |
| **Platform secrets** (GitHub Actions, Vercel, Fly, Railway, Cloudflare) | Env vars injected at deploy | Simple deploys | Many copies of the same secret across platforms; rotation is manual everywhere |

Decision guide:

| If | Then |
|---|---|
| Solo developer, one app, one host | Platform secrets + a local encrypted `.env` (dotenvx or sops) |
| 2-10 people, secrets in git wanted | sops + age with per-person recipients |
| Need audit trail and UI, non-developers involved | Infisical / Doppler / 1Password Secrets |
| On one cloud already | That cloud's secret store + OIDC from CI |
| Building your own tool (product) | The design in §3; interoperate with sops or dotenvx formats rather than inventing a new one if you can |

## 3. Design of an encrypted .env tool

### File format

Keep `.env` syntax so every framework still reads it after decryption, and encrypt only values:

```dotenv
# app: modbot   env: production
#/ recipients: age1person1..., age1person2..., age1ciproduction...
#/ mac: B64(HMAC over sorted KEY=ciphertext lines)
NODE_ENV=production
LOG_LEVEL=info
DISCORD_TOKEN=ENC[age,v1,YWdlLWVuY3J5cHRpb24ub3JnL3YxCi0+IFgyNTUx...]
DATABASE_URL=ENC[age,v1,YWdlLWVuY3J5cHRpb24ub3JnL3YxCi0+IFgyNTUx...]
STRIPE_WEBHOOK_SECRET=ENC[age,v1,...]
```

Design choices and why:

- **Per-value ciphertext** keeps diffs reviewable ("someone changed DATABASE_URL") and merges sane.
- **Plain keys and non-secret values** are fine and help review. Decide per key with a rule (`*_URL` is not always safe: database URLs contain passwords).
- **A file MAC** over all keys and ciphertexts (keyed with a data key only recipients can recover) detects someone swapping two encrypted values or deleting a line. sops does this; a naive "encrypt each value" tool does not.
- **Recipients list** in the file makes "who can read this" reviewable in pull requests.
- **Encrypt the value to all recipients** directly (age supports multiple recipients per message), or encrypt values with one random data key and wrap the data key per recipient (sops approach, smaller files with many values).

### Keys and identities

| Who | Identity | Where the private key lives |
|---|---|---|
| Each developer | age X25519 key (`age-keygen`) or an SSH ed25519 key (age accepts `ssh-ed25519` recipients) | `~/.config/<tool>/keys.txt` mode 600, ideally passphrase-wrapped or in the OS keystore; hardware option: age-plugin-yubikey (see [[Hardware Key Unlock]]) |
| Each environment's CI | One age key per environment (`ci-production`, `ci-staging`) | CI secret store, scoped to that environment's deploy job |
| Break-glass | Offline age key printed or in a safe | Paper / password manager of two owners |

Never share one key among people: removal becomes impossible without rotating everything for everyone.

### Commands a good tool needs

| Command | Does |
|---|---|
| `init` | Creates a key for you if missing, writes `.<tool>.yaml` rules, adds `.env*.local` and key files to `.gitignore` |
| `set KEY` | Prompts for the value with no echo (never take secrets as command-line arguments; they land in shell history and process lists) |
| `get KEY` | Prints one value (for piping), warns if stdout is a terminal |
| `run -- cmd args` | Decrypts into the child process environment, then `exec`s it |
| `edit` | Decrypts to a temporary file in a private tmpfs where possible, opens `$EDITOR`, re-encrypts, shreds |
| `recipients add/remove` | Changes recipients and re-encrypts; `remove` prints the list of keys to rotate |
| `rotate KEY` | Guides rotation: generate or prompt for a new value, record rotation date |
| `check` | Verifies MAC, that every value is encrypted, no plaintext secrets matched by patterns, recipients match policy |
| `doctor` | Finds plaintext `.env` files in the repo and in git history |

## 4. Go core: per-value age encryption

Not run — check before use. Uses `filippo.io/age` (the reference Go implementation) and its `armor` package. Requires Go 1.24+.

```go
// Package envcrypt encrypts dotenv values with age, keeping keys in plaintext.
package envcrypt

import (
	"bufio"
	"bytes"
	"encoding/base64"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"regexp"
	"sort"
	"strings"
	"syscall"

	"filippo.io/age"
)

const prefix = "ENC[age,v1,"
const suffix = "]"

var lineRe = regexp.MustCompile(`^([A-Z_][A-Z0-9_]*)=(.*)$`)

type Entry struct {
	Key       string
	Value     string // plaintext (after decrypt) or ciphertext marker (after encrypt)
	Encrypted bool
}

// Parse reads KEY=VALUE lines, ignoring comments and blank lines.
// Quoted and multi-line values are out of scope for this sketch.
func Parse(r io.Reader) ([]Entry, error) {
	var out []Entry
	sc := bufio.NewScanner(r)
	for n := 1; sc.Scan(); n++ {
		line := strings.TrimSpace(sc.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		m := lineRe.FindStringSubmatch(line)
		if m == nil {
			return nil, fmt.Errorf("line %d: not KEY=VALUE", n)
		}
		v := m[2]
		out = append(out, Entry{Key: m[1], Value: v, Encrypted: strings.HasPrefix(v, prefix) && strings.HasSuffix(v, suffix)})
	}
	return out, sc.Err()
}

// EncryptValue encrypts one value to every recipient. The key name is bound
// into the plaintext so a ciphertext copied to another key fails to decrypt correctly.
func EncryptValue(key, value string, recipients []age.Recipient) (string, error) {
	var buf bytes.Buffer
	w, err := age.Encrypt(&buf, recipients...)
	if err != nil {
		return "", err
	}
	if _, err := io.WriteString(w, key+"\x00"+value); err != nil {
		return "", err
	}
	if err := w.Close(); err != nil {
		return "", err
	}
	return prefix + base64.RawStdEncoding.EncodeToString(buf.Bytes()) + suffix, nil
}

var ErrKeyMismatch = errors.New("ciphertext belongs to a different key (moved or swapped value)")

func DecryptValue(key, marker string, ids []age.Identity) (string, error) {
	raw, err := base64.RawStdEncoding.DecodeString(strings.TrimSuffix(strings.TrimPrefix(marker, prefix), suffix))
	if err != nil {
		return "", fmt.Errorf("%s: bad base64: %w", key, err)
	}
	r, err := age.Decrypt(bytes.NewReader(raw), ids...)
	if err != nil {
		return "", fmt.Errorf("%s: %w", key, err) // no matching identity, or tampered ciphertext
	}
	pt, err := io.ReadAll(io.LimitReader(r, 64<<10)) // values above 64 KiB are a smell
	if err != nil {
		return "", fmt.Errorf("%s: %w", key, err)
	}
	k, v, ok := strings.Cut(string(pt), "\x00")
	if !ok || k != key {
		return "", fmt.Errorf("%s: %w", key, ErrKeyMismatch)
	}
	return v, nil
}

// LoadIdentities reads an age identity file (one AGE-SECRET-KEY-1... per line).
func LoadIdentities(path string) ([]age.Identity, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	return age.ParseIdentities(f)
}

// ParseRecipients accepts age1... strings.
func ParseRecipients(lines []string) ([]age.Recipient, error) {
	var rs []age.Recipient
	for _, l := range lines {
		r, err := age.ParseX25519Recipient(strings.TrimSpace(l))
		if err != nil {
			return nil, fmt.Errorf("recipient %q: %w", l, err)
		}
		rs = append(rs, r)
	}
	return rs, nil
}

// Run decrypts entries into a fresh environment and replaces this process with cmd.
// Plaintext never touches disk. Existing environment variables win only if allowOverride is false.
func Run(entries []Entry, ids []age.Identity, argv []string) error {
	env := os.Environ()
	seen := map[string]bool{}
	for _, kv := range env {
		k, _, _ := strings.Cut(kv, "=")
		seen[k] = true
	}
	sort.Slice(entries, func(i, j int) bool { return entries[i].Key < entries[j].Key })
	for _, e := range entries {
		v := e.Value
		if e.Encrypted {
			var err error
			if v, err = DecryptValue(e.Key, e.Value, ids); err != nil {
				return err
			}
		}
		if seen[e.Key] {
			continue // explicit environment beats the file (useful for CI overrides)
		}
		env = append(env, e.Key+"="+v)
	}
	path, err := exec.LookPath(argv[0])
	if err != nil {
		return err
	}
	return syscall.Exec(path, argv, env) // Unix; on Windows start a child with cmd.Env and forward the exit code
}
```

Notes on the sketch:

- **Binding the key name** into the plaintext stops a reviewer-invisible attack where someone swaps `STAGING_DB_URL` ciphertext into `PROD_DB_URL`. A whole-file MAC (sops style) also catches deleted lines; add one before shipping.
- `syscall.Exec` replaces the process so there is no parent holding plaintext. On Windows, use `exec.Command` with `cmd.Env`, wire stdin/stdout/stderr, forward Ctrl+C and the exit code.
- Child processes can still leak their own environment (`/proc/<pid>/environ` is readable by the same user on Linux; crash reporters may capture env). Run-time injection reduces exposure; it does not create isolation.
- Unit tests: round trip, wrong identity fails, swapped ciphertext fails with `ErrKeyMismatch`, tampered byte fails, oversize value rejected, parser rejects lowercase keys and bad lines. Fuzz `Parse` (see [[Fuzzing the Vault Parser]] for Go native fuzzing).

## 5. sops + age in practice

If you do not need a custom tool, this is the setup for a small team.

```yaml
# .sops.yaml at the repo root
creation_rules:
  - path_regex: secrets/production\.env$
    age: >-
      age1aliceaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa,
      age1bobbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb,
      age1ciproductionccccccccccccccccccccccccccccccccccccccccccccccc
  - path_regex: secrets/staging\.env$
    age: >-
      age1aliceaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa,
      age1bobbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb,
      age1cistagingdddddddddddddddddddddddddddddddddddddddddddddddddd
```

The `age1...` strings above are placeholders (public keys are not secret, but these are not real keys).

Not run — check before use. Command names as in sops 3.9+ (`sops encrypt`, `sops decrypt`, `sops exec-env`, `sops updatekeys`).

```bash
# One-time per developer
age-keygen -o ~/.config/sops/age/keys.txt        # prints your public key: share that, never the file
chmod 600 ~/.config/sops/age/keys.txt

# Create / edit (opens $EDITOR on a decrypted temp copy, re-encrypts on save)
sops secrets/production.env

# Run the app with secrets in its environment only
sops exec-env secrets/production.env 'node dist/bot.js'

# After changing recipients in .sops.yaml
sops updatekeys secrets/production.env

# CI: the environment's private key is provided as an env var
SOPS_AGE_KEY="$CI_AGE_KEY" sops exec-env secrets/production.env './deploy.sh'
```

## 6. dotenvx in practice

dotenvx encrypts values in `.env` with a public key stored in the file and keeps the private key in `.env.keys` (git-ignored) or `DOTENV_PRIVATE_KEY_PRODUCTION` in CI.

Not run — check before use (dotenvx 2.x command names as documented for 1.x; verify `dotenvx help` on your version).

```bash
# `set KEY value` takes the value as an argument (shell history!): run it with a leading space and
# HISTCONTROL=ignorespace, or edit the file and run `encrypt`. Check `dotenvx help set` on your version.
npx @dotenvx/dotenvx set STRIPE_SECRET_KEY "$(read -rs v; echo "$v")" -f .env.production
npx @dotenvx/dotenvx encrypt -f .env.production
npx @dotenvx/dotenvx run -f .env.production -- node server.js
```

Trade-off: one key pair per environment file, shared by everyone who needs that environment. Removing a person means rotating the environment key and the secrets. For more than a few people, sops with per-person recipients is easier to govern.

## 7. Getting secrets into CI and deploys

| Method | Lifetime | Setup | Use for |
|---|---|---|---|
| **OIDC federation** (GitHub Actions `id-token: write` → AWS IAM role / GCP Workload Identity / Azure federated credential / Vault JWT auth) | Minutes | Medium | Cloud deploys, reading cloud secret stores |
| Environment-scoped CI secret holding an age identity | Until rotated | Low | Decrypting repo secrets in deploy jobs |
| Platform env vars (Vercel, Fly, Railway, Cloudflare) | Until rotated | Low | Runtime secrets of hosted apps |
| Repository-wide CI secrets | Until rotated | Low | Avoid for production; any workflow on the default branch can read them |

GitHub Actions rules of thumb:

- Put production secrets in an **Environment** (`production`) with required reviewers and branch restrictions; only the deploy job declares `environment: production`.
- Never expose secrets to `pull_request_target` workflows that check out untrusted code.
- Mask derived values with `echo "::add-mask::$value"` before they could be printed.
- Pin third-party actions by commit SHA (see [[Secure Auto-Update and Supply-Chain Safety]]).

Not run — check before use. Action major versions are **unverified** for late 2026.

```yaml
name: deploy
on:
  push:
    branches: [main]

permissions:
  contents: read
  id-token: write          # OIDC token for cloud federation

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v5
      - name: Install sops and age
        run: |
          sudo apt-get update && sudo apt-get install -y age
          curl -fsSLo sops https://github.com/getsops/sops/releases/download/v3.13.3/sops-v3.13.3.linux.amd64
          echo "EXPECTED_SHA256  sops" | sha256sum -c -     # pin the checksum from the release's checksums file
          sudo install sops /usr/local/bin/sops
      - name: Deploy with decrypted environment
        env:
          SOPS_AGE_KEY: ${{ secrets.CI_PRODUCTION_AGE_KEY }}
        run: sops exec-env secrets/production.env './scripts/deploy.sh'
```

## 8. Leak prevention and response

Prevention layers:

1. `.gitignore`: `.env`, `.env.*`, `!.env.example`, `*.pem`, `*.key`, `.env.keys`, `keys.txt`.
2. Pre-commit secret scanning (gitleaks, trufflehog or detect-secrets) with a project allowlist for test fixtures.
3. Host-side push protection (GitHub secret scanning push protection; GitLab secret push protection) — enable on every repo.
4. A CI job that scans the full diff of each PR.
5. `tool check` refusing plaintext values for keys that match secret patterns (`*_TOKEN`, `*_SECRET`, `*_KEY`, `*_PASSWORD`, URLs with `user:pass@`).

When a secret leaks (in git, chat, logs, screenshots):

| Step | Do | Why |
|---|---|---|
| 1 | **Rotate/revoke immediately** at the provider | Bots scrape public GitHub within minutes; deleting the commit is not enough |
| 2 | Check the provider's audit logs for use since the leak | Know whether it was exploited |
| 3 | Update the secret everywhere it is used (the tool makes this one place) | Avoid outages |
| 4 | Remove from history (`git filter-repo`) only if the repo is private and you want hygiene; for public repos assume it is permanent | Forks, caches and archives keep it |
| 5 | Write a short incident note and add a scan rule for that pattern | Stop repeats |

Provider-specific: Discord auto-resets bot tokens it detects in public GitHub repositories and notifies the owner; GitHub partners with many providers (Stripe, AWS, Slack, and others) to revoke or alert on leaked tokens. Do not rely on either.

## What great looks like

- [ ] No secret exists in any client build (mobile, desktop, extension, game client); a build-time scan proves it.
- [ ] Every secret file in git is per-value encrypted with a file MAC; plaintext `.env` files are ignored and scanned for.
- [ ] Each human and each CI environment has its own identity; recipients are listed and reviewable.
- [ ] `run -- cmd` is the normal way to start the app locally; no decrypted copies on disk.
- [ ] Production secrets are only available to the deploy job of a protected environment; cloud access uses OIDC.
- [ ] Removing a person triggers re-encryption **and** a rotation checklist; rotation dates are tracked.
- [ ] Pre-commit scan, push protection and a CI scan are all on.
- [ ] Logs and crash reports never include environment variables.
- [ ] A leak runbook exists and has been rehearsed once (rotate a test key end to end).

## Worked example A: a three-person Discord bot team

**Situation:** A discord.js moderation bot with a Postgres database, deployed to a VPS with Docker Compose, plus a staging bot in a test guild. Secrets: two bot tokens, two OAuth client secrets, database passwords, a Sentry DSN (not secret, but keep it with config), an OpenAI-compatible API key for a summarise command.

1. **Inventory.** List every secret, where it is used, who can rotate it and how. The bot token is the most sensitive (full bot identity); the AI API key has billing risk.
2. **Keys.** Each person runs `age-keygen`; public keys go into `.sops.yaml`. Two CI keys: `ci-staging`, `ci-production`, stored as environment secrets in GitHub (`staging` environment open to all branches' deploy job; `production` requires a reviewer).
3. **Files.** `secrets/staging.env` and `secrets/production.env`, created with `sops`. Non-secret config (`LOG_LEVEL`, `GUILD_ID`) stays in plain `config/*.env`.
4. **Local dev.** `npm run dev` is `sops exec-env secrets/staging.env "tsx watch src/index.ts"`. Nobody has a plaintext `.env`.
5. **Deploy.** The production deploy job decrypts with `sops exec-env` and writes secrets into Docker secrets files on the VPS over SSH (`install -m 600`), never into the compose file. See worked example B in [[Self-Hosted Server Deployment for E2EE Apps]] for the compose layout.
6. **Leak drill.** Someone pastes the staging token in a public channel by accident. Runbook: reset token in the Discord Developer Portal, `sops secrets/staging.env` to update, push, deploy staging, check the bot's audit log for actions during the window. Time to recovery: minutes, because the token lives in one place.
7. **Teammate leaves.** Remove their key from `.sops.yaml`, `sops updatekeys` both files, then rotate: bot tokens, OAuth secrets, database passwords, AI key. The rotation list is printed by `tool recipients remove` (or kept in `SECRETS.md` with "who can rotate" per row).
8. **Scanning.** gitleaks runs in pre-commit and CI; GitHub push protection on. A test fixture with a fake token is allowlisted by path.

## Worked example B: Roblox game publishing pipeline with an Open Cloud key

**Situation:** A Roblox game built with Rojo; CI publishes the place to a test universe on every merge and to production on tags using the Roblox Open Cloud Place Publishing API. The Open Cloud API key can publish and, if over-scoped, edit DataStores.

1. **Never in the game.** The key is only used by CI. No script in the place, no `HttpService` call from the game, ever uses it. Anything inside the place file is readable by anyone who can open it in Studio (and copied games leak it).
2. **Scope the key.** Create two keys in the Creator Dashboard: `ci-test` with `universe-places:write` on the test universe only, and `ci-prod` on the production universe only. Add IP restrictions if your CI has stable egress (GitHub-hosted runners do not; **unverified** whether Roblox supports CIDR lists large enough for them). Set an expiry date. (Exact scope names **unverified**; check the dashboard.)
3. **Store.** `ci-test` key as a GitHub environment secret `ROBLOX_TEST_KEY` (environment `test`), `ci-prod` as `ROBLOX_PROD_KEY` in environment `production` with required reviewers and a tag-only rule.
4. **Use.** The publish step reads the key from the environment and sends it as the `x-api-key` header; it never echoes it. A small script:

   Not run — check before use.

   ```bash
   #!/usr/bin/env bash
   set -euo pipefail
   : "${ROBLOX_API_KEY:?missing}" "${UNIVERSE_ID:?}" "${PLACE_ID:?}"
   rojo build default.project.json -o build/place.rbxl
   curl -fsS -X POST \
     "https://apis.roblox.com/universes/v1/${UNIVERSE_ID}/places/${PLACE_ID}/versions?versionType=Published" \
     -H "x-api-key: ${ROBLOX_API_KEY}" \
     -H "Content-Type: application/octet-stream" \
     --data-binary @build/place.rbxl \
     -o /dev/null -w "published: HTTP %{http_code}\n"
   ```

5. **Rotation.** Calendar reminder before key expiry; rotation = create new key, update the environment secret, run the pipeline, delete the old key.
6. **Separation from game servers.** If the game's servers need to call your own backend, give them a different, low-privilege shared secret stored with Roblox's secrets store for `HttpService` (if available to your experience; feature availability and API **unverified** as of 2026-12-01) and validate everything server-side. See [[Open Cloud and External Tools for Roblox]].

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Putting `STRIPE_SECRET_KEY` in `NEXT_PUBLIC_*` / Expo `EXPO_PUBLIC_*` vars | Inlined into the client bundle | Server-only env; client gets publishable keys only |
| `mytool set API_KEY sk_live_...` as a command-line argument | Shell history, process list | Prompt with no echo or read stdin |
| Encrypting the whole `.env` as one blob | Unreviewable diffs, merge conflicts, people keep a plaintext copy | Per-value encryption |
| One shared team key | Cannot remove a person without rotating for all | Per-person recipients |
| Removing a teammate's key and calling it done | They already read the values | Rotate every secret they could read |
| Decrypting to `.env` in CI and uploading it as an artifact | Secrets in artifacts and caches | `exec-env`/`run` only |
| `console.log(process.env)` while debugging | Logs leak to log hosts and screenshots | Log the keys present, never values |
| Long-lived cloud keys in CI | Stolen once, used forever | OIDC federation |
| Inventing new crypto for the file format | Subtle bugs (no AEAD, no binding of key names) | age, sops formats, or libsodium sealed boxes |

## FAQ

**Is it safe to commit encrypted secrets to a public repo?** Cryptographically yes with age/sops, but you lose the ability to "un-leak" if a recipient key is ever compromised (attackers keep old ciphertext). For public repos keep encrypted secrets in a separate private repo or a hosted manager.

**Can we use SSH keys as age recipients?** Yes, age supports `ssh-ed25519` and `ssh-rsa` recipients, which is convenient (reuse GitHub SSH keys). Downside: rotating your SSH key changes your identity everywhere, and SSH keys often live unencrypted on disk.

**Where should the identity file live on Windows?** In `%APPDATA%\<tool>\keys.txt` with an ACL for the user only, ideally wrapped with DPAPI (`ProtectedData.Protect` with `CurrentUser` scope) — see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]. macOS: Keychain; Linux: libsecret or a passphrase-encrypted age identity.

**What about `.env.example`?** Keep it, with every key and placeholder values like `YOUR_API_KEY`, so new developers know what is needed. Scan it too; people paste real values into it.

**Do we need a hosted manager if we use sops?** Not for small teams. Move to a hosted manager when you need per-secret access control, audit logs of reads, dynamic credentials or non-developer access.

## Pitfalls

- **Editor swap and backup files** (`.env.swp`, `.env~`) created during `edit` can hold plaintext; edit in a private temp directory and set editor flags to disable swap where possible.
- **Shell history** captures `export TOKEN=...`; set `HISTCONTROL=ignorespace` and prefix with a space only as a last resort; better use `run`.
- **Docker build args** end up in image history (`docker history`); use BuildKit secret mounts (`RUN --mount=type=secret`) for build-time secrets.
- **Next.js / Vite / Expo public prefixes** inline values at build time; anything with the public prefix is public forever in shipped bundles.
- **CI caches** may capture decrypted files from earlier steps; never write plaintext into the workspace.
- **Time-limited keys** (Open Cloud, cloud tokens) expire silently in CI; alert before expiry.

## Unverified / changes fast

- dotenvx 2.x CLI flags (`set` prompting behaviour) and key-naming conventions; age 1.4.0 changes (released 2026-12-01, notes not read).
- Roblox Open Cloud scope names, IP-restriction capacity, and in-experience secrets store availability.
- GitHub Actions action major versions in the YAML.
- Go and Bash code in this note was not compiled or run.
- Versions seen 2026-12-01: sops v3.13.3 (2026-07-23), age v1.4.0 (2026-12-01), `@dotenvx/dotenvx` 2.38.2 (npm latest), Infisical v0.167.18 (2026-12-01).

## Real-world references

- sops (CNCF project, `getsops/sops`) and age (`FiloSottile/age`) are both small, well-reviewed and worth reading; licences: sops MPL-2.0, age BSD-3-Clause (check before copying code).
- Postmortems of token leaks via CI and npm: [[Postmortems - Supply Chain and Update Failures]]; credential incidents: [[Postmortems - Security Breaches in Password Managers and Auth]].
- More repos: [[Reference Repos - Security and Password Apps]].

## Sources

- GitHub releases API for getsops/sops (v3.13.3, 2026-07-23), FiloSottile/age (v1.4.0, 2026-12-01), infisical/infisical (v0.167.18, 2026-12-01), checked 2026-12-01.
- npm registry `@dotenvx/dotenvx` latest 2.38.2, checked 2026-12-01: https://www.npmjs.com/package/@dotenvx/dotenvx
- age specification and Go package docs (multiple recipients, X25519 and SSH recipients), as known; not re-fetched: https://age-encryption.org/v1 , https://pkg.go.dev/filippo.io/age
- sops documentation for `.sops.yaml` creation rules, `exec-env` and `updatekeys`, as known; not re-fetched: https://getsops.io/docs/
- GitHub documentation on OIDC in Actions, environments and secret scanning push protection, as known; not re-fetched 2026-12-01.

## Related

- [[Crypto Libraries - Don't Roll Your Own]] · [[Hardware Key Unlock]] (age-plugin-yubikey, FIDO keys) · [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Security Code Review Checklist - Apps That Hold Secrets]] (grep patterns) · [[Self-Hosted Server Deployment for E2EE Apps]]
- [[API Keys, Personal Access Tokens and Usage Quotas]] · [[Open Cloud and External Tools for Roblox]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Security Apps MOC]]
