---
created: 2026-12-01
updated: 2026-12-01
tags: [security, self-hosting, docker, deployment, e2ee, caddy, postgres]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to ship a self-hostable server for an end-to-end encrypted app (notes, vault, authenticator sync, chat, file sharing): a hardened Docker Compose bundle with Caddy 2.11, Postgres 18/19 and encrypted backups, secrets handling, the Docker-bypasses-ufw trap, safe updates by digest, admin-panel exposure, an operator guide, and what self-hosters will get wrong."
use-when: ["offering a self-hosted option for an E2EE or privacy app", "writing a docker-compose.yml that strangers will run on a VPS or home server", "hardening a container deployment that stores ciphertext and account data", "documenting install, update, backup and restore for self-hosters", "running a Discord bot or small backend on a home server without opening ports"]
stack: [docker, docker-compose, caddy, postgres, restic, linux, typescript, nodejs]
level: intermediate
verified: 2026-12-01
---

# Self-Hosted Server Deployment for E2EE Apps

Privacy-minded customers often ask, "Can I run the server myself?" For an end-to-end encrypted (E2EE) app the server only stores ciphertext, so self-hosting is a natural feature — but the people running it are not your ops team. They will expose the database to the internet, forget backups, run `latest` and never update. This note shows how to ship a self-host bundle that is safe by default, and how to write the operator guide that keeps it that way.

> [!summary] TL;DR
> - Ship **one `compose.yaml`** with: your app server (non-root, read-only filesystem, healthcheck), **Postgres** (18.x or 19.x; both had official images on 2026-12-01), **Caddy 2.11** for automatic HTTPS, and an optional **restic 0.20** backup container. Pin every image by **version tag + digest**.
> - **Only Caddy publishes ports (80/443).** Postgres and the app have no `ports:` entry. Docker's published ports **bypass ufw/firewalld rules** on Linux; binding to `127.0.0.1:` or not publishing at all is the only safe default.
> - Secrets (database password, server signing key, SMTP password) come from files (`secrets:` or a `.env` created by an init script with `openssl rand`), never baked into images or committed examples. Generate them on first run.
> - E2EE does not make the server harmless: it still holds account data, metadata, public keys, device lists and rate-limit state. A malicious or compromised server can still serve bad public keys — clients must verify keys (safety numbers, signed device lists) exactly as against your hosted server.
> - Updates: publish signed release notes with **migration flags**, keep database migrations forward-only and automatic but **refuse to start on a downgrade**. Avoid auto-update tools that pull `latest` blindly.
> - Write the operator guide as a checklist: install, first admin, backups with a restore drill, updates, monitoring, and "what to do if the server is compromised".

## Use this note when

- You sell or publish an E2EE product (notes, password vault, authenticator sync, file sharing, chat) and want a self-hosted edition.
- You are writing a `docker-compose.yml` that people outside your team will run.
- You run a Discord bot, a game backend or a small SaaS on a home server or VPS and want a hardened container layout.
- **Read instead:** the protocol and data model the server stores are in [[Server Sync Design for End-to-End Encrypted Apps]]; generic deployment to PaaS/VPS in [[Deploying Backends Docker PaaS and VPS]]; local dev containers in [[Docker and Dev Containers for Local Development]]; backup strategy in [[Backups and Disaster Recovery]] and [[Encrypted Backup Tool Build Guide]].

## 1. What the self-hosted server still protects

An E2EE server cannot read content, but it is still security-critical.

| Data on the server | If leaked | If tampered |
|---|---|---|
| Ciphertext items, attachments | Safe if crypto and KDF are right; offline guessing if a password-derived key wraps them (strong KDF matters) | Rollback or deletion; clients detect with per-item revisions and signatures |
| Account records (email, auth verifier, salts, KDF params) | Offline password guessing against the verifier; email exposure | Downgraded KDF parameters sent to clients (clients must enforce minimums) |
| Public keys, device lists | Social graph exposure | **Key substitution** (server-in-the-middle) unless clients verify signed device lists or safety numbers |
| Metadata (sizes, timestamps, who shares with whom) | Reveals behaviour | — |
| Sessions, refresh tokens | Account takeover of the API (not content) | — |
| Admin panel | Full control of users | — |

So the self-hosted bundle needs the same server hardening as your hosted service. The malicious-server rules in [[Password Manager Architecture]] and the device-list signing in [[Server Sync Design for End-to-End Encrypted Apps]] are what let a client trust a server it did not choose.

## 2. Decide what you support

| Option | Effort for you | Effort for operators | When |
|---|---|---|---|
| Docker Compose bundle | Low | Low-medium | Default; covers VPS, home server, NAS that runs Docker |
| Single static binary + systemd unit | Medium | Medium | Go/Rust servers; operators who dislike Docker |
| Helm chart / Kubernetes | High | High | Business customers who already run Kubernetes |
| Appliance image (VM/ISO) | High | Low | Rare; regulated customers |
| NAS app stores (Synology, Unraid, TrueNAS) | Medium | Very low | Popular home-lab audience; community often builds these |

Start with Compose. Publish an image for `linux/amd64` and `linux/arm64` (Raspberry Pi and ARM VPSs are common in self-hosting).

## 3. The bundle

Layout shipped in a `selfhost/` folder of your repo and as a release asset:

```
selfhost/
  compose.yaml
  Caddyfile
  .env.example          # no secrets, only settings
  init-secrets.sh       # generates secrets/*.txt on first run
  secrets/              # created by init-secrets.sh, chmod 600, git-ignored
  backup/
    restic.env.example
  README-operators.md
```

### compose.yaml

Not run — check before use. Image names `ghcr.io/example/notes-server` are placeholders. Replace each `@sha256:...` with the real digest from your release notes.

```yaml
name: notes

services:
  caddy:
    image: caddy:2.11.9-alpine   # pin; add @sha256:<digest>
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"            # HTTP/3
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    environment:
      DOMAIN: ${DOMAIN:?set DOMAIN in .env}
      ACME_EMAIL: ${ACME_EMAIL:-}
    depends_on:
      app:
        condition: service_healthy
    networks: [edge]
    cap_drop: [ALL]
    cap_add: [NET_BIND_SERVICE]
    security_opt: ["no-new-privileges:true"]

  app:
    image: ghcr.io/example/notes-server:3.4.1   # pin; add @sha256:<digest>
    restart: unless-stopped
    user: "10001:10001"
    read_only: true
    tmpfs: ["/tmp:size=64m"]
    environment:
      PUBLIC_URL: https://${DOMAIN}
      DATABASE_HOST: db
      DATABASE_NAME: notes
      DATABASE_USER: notes
      DATABASE_PASSWORD_FILE: /run/secrets/db_password
      SERVER_SIGNING_KEY_FILE: /run/secrets/server_signing_key
      SMTP_URL_FILE: /run/secrets/smtp_url
      SIGNUPS: ${SIGNUPS:-invite-only}       # open | invite-only | closed
      ADMIN_PANEL: ${ADMIN_PANEL:-disabled}  # disabled | localhost
      TRUSTED_PROXIES: 172.30.0.0/24         # only Caddy's network may set X-Forwarded-For
      LOG_FORMAT: json
    secrets: [db_password, server_signing_key, smtp_url]
    healthcheck:
      test: ["CMD", "/app/notes-server", "healthcheck"]
      interval: 15s
      timeout: 3s
      retries: 5
      start_period: 20s
    depends_on:
      db:
        condition: service_healthy
    networks: [edge, internal]
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    pids_limit: 256
    mem_limit: 512m

  db:
    image: postgres:18.7-trixie   # or 19.0 for new installs; pin + digest; never change major without the upgrade guide
    restart: unless-stopped
    environment:
      POSTGRES_DB: notes
      POSTGRES_USER: notes
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
      POSTGRES_INITDB_ARGS: "--data-checksums"
    secrets: [db_password]
    volumes:
      - db_data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U notes -d notes"]
      interval: 10s
      timeout: 3s
      retries: 10
    networks: [internal]
    shm_size: 256m
    security_opt: ["no-new-privileges:true"]
    # No "ports:" on purpose. Postgres is never reachable from outside the internal network.

  backup:
    image: ghcr.io/example/notes-backup:3.4.1   # small image with pg_dump + restic 0.20
    profiles: ["backup"]                          # opt-in: docker compose --profile backup up -d
    restart: unless-stopped
    env_file: ./backup/restic.env
    environment:
      DATABASE_HOST: db
      DATABASE_USER: notes
      DATABASE_PASSWORD_FILE: /run/secrets/db_password
      BACKUP_CRON: "17 3 * * *"
    secrets: [db_password, restic_password]
    volumes:
      - attachments:/data/attachments:ro
    networks: [internal, egress]
    security_opt: ["no-new-privileges:true"]

volumes:
  caddy_data:
  caddy_config:
  db_data:
  attachments:

networks:
  edge:
    ipam:
      config: [{ subnet: 172.30.0.0/24 }]
  internal:
    internal: true        # no route to the internet
  egress: {}              # backup needs to reach the off-site repository

secrets:
  db_password:        { file: ./secrets/db_password.txt }
  server_signing_key: { file: ./secrets/server_signing_key.txt }
  smtp_url:           { file: ./secrets/smtp_url.txt }
  restic_password:    { file: ./secrets/restic_password.txt }
```

Things to notice:

- **Postgres data path.** The official Postgres image changed its recommended volume layout for version 18 (data under a version-specific directory beneath `/var/lib/postgresql`); mounting `/var/lib/postgresql` rather than `/var/lib/postgresql/data` follows the 18+ image docs as understood here — **verify against the image's README before release**, because getting this wrong loses data on container recreation.
- **`internal: true`** on the database network means even a compromised Postgres container cannot call out.
- **`TRUSTED_PROXIES`** stops a client from spoofing `X-Forwarded-For` to dodge rate limits; only the Caddy subnet is trusted.
- **Secrets as files** (`*_FILE` convention) keep them out of `docker inspect` environment output and process listings.
- **`profiles: ["backup"]`** keeps the backup service off until the operator configures a repository, but the README nags until they do.

### Caddyfile

Not run — check before use.

```caddyfile
{
	email {$ACME_EMAIL}
	servers {
		trusted_proxies static private_ranges
	}
}

{$DOMAIN} {
	encode zstd gzip

	header {
		Strict-Transport-Security "max-age=63072000; includeSubDomains"
		X-Content-Type-Options "nosniff"
		Referrer-Policy "no-referrer"
		X-Frame-Options "DENY"
		Content-Security-Policy "default-src 'self'; img-src 'self' blob: data:; connect-src 'self' wss://{$DOMAIN}; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
		-Server
	}

	# Admin panel never through the public proxy
	@admin path /admin /admin/*
	respond @admin 404

	request_body {
		max_size 110MB    # attachments are chunked client-side; keep in step with the app limit
	}

	reverse_proxy app:8080 {
		health_uri /healthz
		health_interval 15s
	}
}
```

`trusted_proxies static private_ranges` is only right if something in front of Caddy (a home router doing NAT is fine; a CDN is not covered) — if operators put Cloudflare in front, they must change this to Cloudflare's ranges; document it.

### init-secrets.sh

Not run — check before use.

```bash
#!/usr/bin/env bash
# Generates secrets once. Safe to re-run: never overwrites existing files.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
mkdir -p secrets

gen() {  # gen <file> <bytes>
  local f="secrets/$1"
  if [[ -s "$f" ]]; then echo "keep   $f"; return; fi
  openssl rand -base64 "$2" | tr -d '\n' > "$f"
  echo "create $f"
}

gen db_password.txt 32
gen restic_password.txt 32

if [[ ! -s secrets/server_signing_key.txt ]]; then
  # Ed25519 private key in PEM; the server publishes the public half at /.well-known/notes-server-key
  openssl genpkey -algorithm ed25519 -out secrets/server_signing_key.txt
  echo "create secrets/server_signing_key.txt"
fi

[[ -s secrets/smtp_url.txt ]] || { echo -n "smtp+disabled://" > secrets/smtp_url.txt; echo "create secrets/smtp_url.txt (email disabled)"; }

[[ -f .env ]] || cp .env.example .env
echo
echo "Next: edit .env (DOMAIN, ACME_EMAIL), then: docker compose up -d"
echo "BACK UP secrets/restic_password.txt somewhere safe. Without it, backups cannot be restored."
```

Two warnings belong in bold in the README: secrets in `secrets/` are as sensitive as the database; and the restic password must be stored outside the server (password manager, paper), or backups are useless after a disk failure.

## 4. Network exposure: the Docker firewall trap

On Linux, Docker inserts its own iptables/nftables rules for published ports. Those rules are evaluated before ufw's and firewalld's usual chains, so a `ports: ["5432:5432"]` line exposes Postgres to the internet **even if `ufw deny 5432` is set**. This is the single most common self-hosting breach pattern (internet-wide scans find open Postgres, Redis, Elasticsearch and MongoDB instances from exactly this).

| Want | Do | Don't |
|---|---|---|
| Service reachable only by other containers | No `ports:`; same user-defined network | Publish "just for debugging" |
| Reach Postgres from the host for maintenance | `ports: ["127.0.0.1:5432:5432"]` or `docker compose exec db psql` | `0.0.0.0` bind |
| Reach the admin panel | SSH tunnel: `ssh -L 8081:127.0.0.1:8081 server` with `ports: ["127.0.0.1:8081:8081"]` on an admin listener | Expose `/admin` through Caddy |
| No inbound ports at all (home server, CGNAT) | Cloudflare Tunnel or Tailscale (Funnel for public; tailnet-only for private use) | Router port forwards to every service |
| Firewall that Docker respects | Rules in the `DOCKER-USER` chain, or a cloud provider firewall in front | Rely on ufw alone |

Put a test in your CI or release checklist: start the bundle on a fresh VM, run `ss -tlnp` and a port scan from another host, and assert only 80/443 (and SSH) are open.

## 5. Application-side defaults for self-host mode

| Setting | Safe default | Why |
|---|---|---|
| Sign-ups | `invite-only` | Open registration on a forgotten server becomes free storage for strangers and spam |
| Admin panel | `disabled`, or bound to localhost only | Admin panels are the top target; Vaultwarden-style `/admin` exposed with a weak token is a classic finding |
| First admin | Created by CLI: `docker compose exec app notes-server admin create --email ...`, which prints a one-time link | No default credentials, ever |
| Rate limits | On, in-process (no Redis required) | Self-hosters will not add Redis |
| KDF minimums | Enforced by clients regardless of server-sent params | A malicious server cannot downgrade |
| Telemetry | Off; opt-in only, documented payload | Self-hosters choose self-hosting to avoid it |
| Email | Optional; features degrade gracefully (no email = invite links copied by admin) | Many home servers cannot send mail |
| Logs | JSON to stdout, no request bodies, no auth headers, IPs truncated or hashed after 7 days | Logs leak tokens and personal data |
| Attachment storage | Local volume by default, S3-compatible optional | Keep the simple path working |
| Health endpoint | `/healthz` (liveness, no DB), `/readyz` (DB reachable, migrations current) | Caddy and Compose use them |
| Version endpoint | `/version` returns version + schema version, no build paths | Clients warn about outdated servers |

### Client-side checks against any server

Clients should treat a self-hosted server exactly like an untrusted one:

- Pin the **server signing public key** on first use (TOFU) and warn loudly if it changes; this protects device lists and announcements.
- Enforce minimum KDF parameters and maximum ciphertext sizes locally.
- Show the server version and warn if it is below the minimum supported version (security fixes).
- Verify that sharing public keys come from a signed device list or safety-number verification (see [[Secure Sharing and Emergency Access]]).

## 6. Updates and migrations

Self-hosters update late and sometimes skip versions. Design for it.

1. **Semantic versions with a schema version.** Release notes list `schema: 41 -> 43` and "requires at least 3.2.0 before upgrading" when needed.
2. **Migrations run on start**, inside a transaction where Postgres allows, with an advisory lock so two replicas don't race.
3. **Refuse to start on downgrade**: if the database schema is newer than the binary supports, exit with a clear message ("database schema 43 is newer than this server (41); restore a backup or run 3.4.x").
4. **Pre-upgrade backup hook**: the app takes a `pg_dump` to the backup volume before applying a migration, keeping the last three.
5. **Postgres major upgrades are separate.** Moving from 18 to 19 needs `pg_upgrade` or dump-and-restore; do not change the `db` image major in a routine release. Ship a documented script (`upgrade-postgres.sh`) that dumps, starts the new major on a fresh volume, restores and verifies row counts.
6. **Pin by digest** and publish the digests in signed release notes. Operators can verify with `docker buildx imagetools inspect` and (if you sign images) `cosign verify`. See [[Secure Auto-Update and Supply-Chain Safety]] for signing and attestation.
7. **Auto-update tools** (Watchtower and similar) pull new images without reading release notes. Recommend against them for this bundle; if operators insist, tell them to pin a minor line (`3.4`) so only patch releases arrive. The original containrrr Watchtower project's maintenance status is **unverified** as of 2026-12-01.

Update command for operators:

```bash
cd ~/notes
git -C selfhost pull --ff-only            # or download the new release bundle
docker compose pull
docker compose up -d                      # migrations run, healthcheck gates Caddy
docker compose logs -f app | head -n 50   # look for "migrations complete" and "ready"
```

## 7. Backups and restore drills

E2EE makes backups simple to trust (the database holds ciphertext) but not optional. Back up: the Postgres database (logical dump), attachments volume, `secrets/` (separately and offline), and `.env`. Caddy's certificates can be re-issued.

The backup container runs nightly:

```bash
#!/usr/bin/env bash
# backup.sh inside the backup image. Not run — check before use.
set -euo pipefail
export PGPASSWORD="$(cat /run/secrets/db_password)"
export RESTIC_PASSWORD_FILE=/run/secrets/restic_password
stamp="$(date -u +%Y%m%dT%H%M%SZ)"

pg_dump -h "$DATABASE_HOST" -U "$DATABASE_USER" -d notes -Fc -Z 0 -f "/tmp/notes-$stamp.dump"
restic backup --tag db "/tmp/notes-$stamp.dump"
restic backup --tag attachments /data/attachments
rm -f "/tmp/notes-$stamp.dump"

restic forget --tag db --keep-daily 14 --keep-weekly 8 --keep-monthly 12 --prune
restic check --read-data-subset=2%

# Heartbeat: an external monitor alerts if this stops arriving
[[ -n "${HEARTBEAT_URL:-}" ]] && curl -fsS -m 10 "$HEARTBEAT_URL" >/dev/null || true
```

Restore drill (document it and tell operators to run it quarterly): spin up the bundle on a second machine with an empty volume, `restic restore latest --tag db`, `pg_restore`, start the app, sign in with a test account, open an item, compare item counts. A backup that has never been restored is a hope, not a backup. The deeper repository design is in [[Encrypted Backup Tool Build Guide]].

## 8. Monitoring for one-person operations

| Signal | Cheap tool | Alert when |
|---|---|---|
| Site up, TLS valid | Uptime Kuma (self-hosted) or a hosted pinger | Down 3 min; certificate expires < 14 days |
| Backup heartbeat | Healthchecks.io-style pinger | No ping in 26 h |
| Disk space | `node_exporter` or a cron `df` check | > 85 % |
| Failed sign-ins | App metric / log query | Spike vs 7-day baseline |
| Container restarts | `docker events` or Compose `restart` count | > 3 in 10 min |
| Version | `/version` vs latest release | Security release available |

Keep it optional and documented; many self-hosters already run their own stack.

## 9. The operator guide (README-operators.md) skeleton

```markdown
# Self-hosting Notes Server 3.4

## Requirements
- Linux server with Docker Engine and the Compose plugin (v2 syntax), 1 vCPU, 1 GB RAM, 10 GB disk + your data
- A domain name pointing at the server (A/AAAA records), ports 80 and 443 reachable
  (no public ports? see "Running behind Cloudflare Tunnel or Tailscale")

## Install (10 minutes)
1. Download the release bundle and check its signature (instructions on the release page)
2. ./init-secrets.sh
3. Edit .env: DOMAIN, ACME_EMAIL
4. docker compose up -d
5. docker compose exec app notes-server admin create --email you@example.com
6. Open https://YOUR_DOMAIN and sign in with the one-time link

## Security defaults and how to change them
- Sign-ups: invite-only. Admin panel: disabled. Telemetry: off.
- Do not add "ports:" to the db or app services. Docker bypasses ufw.

## Backups (do this on day one)
...
## Updating
...
## Restore drill
...
## If you think the server was compromised
1. Take it offline (docker compose down), keep the disk for investigation
2. Rotate secrets/server_signing_key.txt: clients will warn users that the key changed — tell them why first
3. Force sign-out of all sessions: notes-server sessions revoke --all
4. Users' content stays encrypted; tell them to verify safety numbers with contacts
   and change their account password if the server's auth verifiers may have leaked
5. Restore from a backup taken before the compromise if data was altered
```

## Decision guide

| Situation | Choose |
|---|---|
| Hobbyist with a VPS | The Compose bundle as shipped |
| Home server behind CGNAT | Bundle + Cloudflare Tunnel (public) or Tailscale (private family use); remove Caddy's port publishing if using a tunnel container |
| Raspberry Pi | arm64 image, Postgres with `shared_buffers` tuned down, backups to external storage or cloud |
| Business with Kubernetes | Helm chart later; meanwhile document the env vars and probes so they can write their own |
| NAS (Synology/Unraid/TrueNAS) | Document the Compose file; NAS UIs import it; warn about their default "expose all ports" templates |
| Need high availability | Out of scope for most self-hosters; document "single node + good backups" as the supported shape |

## What great looks like

- [ ] Only ports 80/443 published; a release check proves it with a scan from another host.
- [ ] Every image pinned by version and digest; digests listed in signed release notes.
- [ ] Containers run as non-root with read-only root filesystems, `no-new-privileges`, dropped capabilities and memory/pid limits.
- [ ] Secrets generated on first run, stored as files with mode 600, never in images, examples or logs.
- [ ] Admin panel off by default; first admin created by CLI with a one-time link; no default passwords.
- [ ] Migrations automatic and forward-only; downgrade refused with a clear message; pre-migration dump kept.
- [ ] Backups configured in the guide's first section, with a heartbeat and a documented restore drill.
- [ ] Clients pin the server key, enforce KDF minimums and warn on outdated servers.
- [ ] The operator guide has a compromise-response section.
- [ ] The bundle is tested in CI: `docker compose up`, wait for healthy, run an end-to-end sign-up/sync test, `docker compose down -v`.

## Worked example A: self-hosted sync server for an E2EE notes app

**Goal:** Add "self-hosted" to an E2EE notes app whose hosted backend already exists (Node 24 + Postgres).

1. **Make the server configurable by files.** Add a small config loader that reads `X_FILE` when `X` is missing:

   Not run — check before use.

   ```typescript
   import { readFileSync } from "node:fs";

   export function secret(name: string, opts: { required?: boolean } = {}): string | undefined {
     const direct = process.env[name];
     const file = process.env[`${name}_FILE`];
     if (direct && file) throw new Error(`Set ${name} or ${name}_FILE, not both`);
     if (file) return readFileSync(file, "utf8").trim();
     if (direct) return direct;
     if (opts.required) throw new Error(`Missing ${name} (or ${name}_FILE)`);
     return undefined;
   }

   export const config = {
     publicUrl: new URL(process.env.PUBLIC_URL ?? "http://localhost:8080"),
     dbPassword: secret("DATABASE_PASSWORD", { required: true })!,
     signingKeyPem: secret("SERVER_SIGNING_KEY", { required: true })!,
     signups: (process.env.SIGNUPS ?? "invite-only") as "open" | "invite-only" | "closed",
     adminPanel: (process.env.ADMIN_PANEL ?? "disabled") as "disabled" | "localhost",
     trustedProxies: (process.env.TRUSTED_PROXIES ?? "").split(",").filter(Boolean),
   } as const;
   ```

2. **Split the hosted-only features** (billing webhooks, marketing emails, analytics) behind `EDITION=hosted`; the self-host image is built with `EDITION=selfhost` so that code is not even in the image.
3. **Server identity.** On first start the server derives its public key from `SERVER_SIGNING_KEY` and serves it at `/.well-known/notes-server-key`. The client stores it at first sign-in (TOFU) and shows a fingerprint in Settings > Server.
4. **Health and version.** `/healthz` returns 200 without touching the database; `/readyz` checks a `SELECT 1` and that `schema_version` equals the binary's expected version; `/version` returns `{ "version": "3.4.1", "schema": 43, "minClient": "3.0.0" }`.
5. **Image.** Multi-stage build to a distroless or slim Node image, `USER 10001`, no shell needed at runtime, `HEALTHCHECK` implemented as a tiny `healthcheck` subcommand (no `curl` in the image).
6. **CI test of the bundle.** A GitHub Actions job runs `./init-secrets.sh`, sets `DOMAIN=localhost` with Caddy's `tls internal`, `docker compose up -d --wait`, then runs the existing Playwright sync test against `https://localhost` with `ignoreHTTPSErrors`, then checks `docker compose port db 5432` returns nothing (no published port).
7. **Docs.** README-operators.md as in §9, plus a "Moving from hosted to self-hosted" export/import section (clients re-upload ciphertext; the server never needs plaintext).

Outcome: operators get a 10-minute install with HTTPS, a closed admin surface and a backup path; clients never trust the server more than the hosted one.

## Worked example B: a Discord bot and dashboard on a home server with no open ports

**Goal:** Run a Discord moderation bot (discord.js), its Postgres database and a small web dashboard on a Raspberry Pi 5 at home, without port forwarding.

- The bot needs **no inbound connection** — it connects out to Discord's gateway over WebSocket. Only the dashboard needs to be reachable.
- Use a **Cloudflare Tunnel** container (`cloudflared`) on the edge network, which connects out to Cloudflare and serves `dash.example.org`; or Tailscale if only the moderators need it.

Not run — check before use. Image tags are examples; pin real versions and digests.

```yaml
name: modbot

services:
  bot:
    image: ghcr.io/example/modbot:1.8.0
    restart: unless-stopped
    user: "10001:10001"
    read_only: true
    environment:
      DISCORD_TOKEN_FILE: /run/secrets/discord_token
      DATABASE_URL_FILE: /run/secrets/database_url
    secrets: [discord_token, database_url]
    networks: [internal, egress]
    security_opt: ["no-new-privileges:true"]
    cap_drop: [ALL]

  dashboard:
    image: ghcr.io/example/modbot-dashboard:1.8.0
    restart: unless-stopped
    user: "10001:10001"
    read_only: true
    environment:
      PUBLIC_URL: https://dash.example.org
      DISCORD_CLIENT_SECRET_FILE: /run/secrets/discord_client_secret
      SESSION_KEY_FILE: /run/secrets/session_key
      DATABASE_URL_FILE: /run/secrets/database_url
      TRUSTED_PROXIES: 172.31.0.0/24
    secrets: [discord_client_secret, session_key, database_url]
    networks: [internal, edge]
    security_opt: ["no-new-privileges:true"]
    cap_drop: [ALL]

  tunnel:
    image: cloudflare/cloudflared:2026.11.0   # example tag; pin the real current one
    restart: unless-stopped
    command: tunnel --no-autoupdate run
    environment:
      TUNNEL_TOKEN_FILE: /run/secrets/tunnel_token   # file-based token support is unverified; otherwise use an env_file with mode 600
    secrets: [tunnel_token]
    networks: [edge]

  db:
    image: postgres:18.7-trixie
    restart: unless-stopped
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
      POSTGRES_USER: modbot
      POSTGRES_DB: modbot
    secrets: [db_password]
    volumes: [db_data:/var/lib/postgresql]
    networks: [internal]

volumes: { db_data: {} }

networks:
  internal: { internal: true }
  edge: { ipam: { config: [{ subnet: 172.31.0.0/24 }] } }
  egress: {}

secrets:
  discord_token:         { file: ./secrets/discord_token.txt }
  discord_client_secret: { file: ./secrets/discord_client_secret.txt }
  session_key:           { file: ./secrets/session_key.txt }
  database_url:          { file: ./secrets/database_url.txt }
  tunnel_token:          { file: ./secrets/tunnel_token.txt }
  db_password:           { file: ./secrets/db_password.txt }
```

Notes for this setup:

- `ports:` appears nowhere. The router needs no forwards; the home IP is not exposed.
- The bot sits on `egress` (to reach Discord) and `internal` (database); the dashboard is reachable only through the tunnel; the database cannot reach the internet.
- **Discord token handling:** if the token leaks (it is the bot's full identity), reset it in the Developer Portal; Discord also auto-invalidates tokens found in public GitHub repos. Keep `secrets/` out of git (`.gitignore` plus a pre-commit secret scan; see [[Security Code Review Checklist - Apps That Hold Secrets]]).
- Dashboard OAuth: check the `state` parameter, restrict to guild admins via Discord's permissions bitfield, and set cookies `Secure; HttpOnly; SameSite=Lax`. See [[Discord Bot Security, Permissions and Abuse Prevention]].
- Pi specifics: use an SSD rather than an SD card for Postgres; set `restart: unless-stopped` so a power cut recovers; back up to cloud storage with restic as in §7.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| `ports: ["5432:5432"]` on Postgres "for convenience" | Exposed to the internet; Docker bypasses ufw | No ports; `docker compose exec db psql` |
| `POSTGRES_PASSWORD: changeme` in the shipped compose file | Every install shares the password | Generated secret files |
| `image: app:latest` | Unreviewed upgrades, impossible rollbacks | Version tag + digest |
| Admin panel routed through the reverse proxy with a token in `.env` | Brute-forced or leaked token = full control | Disabled or localhost-only + SSH tunnel |
| Trusting `X-Forwarded-For` from anyone | Rate limits and audit logs spoofed | Trust only the proxy subnet |
| Running containers as root with writable filesystems | Container escape and persistence are easier | `user:`, `read_only`, `cap_drop`, `no-new-privileges` |
| Mounting `/var/run/docker.sock` into an app or updater | Root on the host | Never for app containers; avoid updaters that need it |
| Auto-running destructive migrations without a backup | One bad release destroys data | Pre-migration dump, downgrade refusal |
| Assuming E2EE means "server security doesn't matter" | Key substitution, metadata, account takeover | Client key pinning, signed device lists, hardening |
| Bumping the Postgres major in a patch release | Old data directory won't start | Separate, documented major upgrade |

## FAQ

**Should self-hosted servers be able to opt out of HTTPS?** No for internet exposure. For LAN-only use, Caddy's `tls internal` or a Tailscale certificate is still better than plain HTTP; clients should refuse non-HTTPS except `localhost`.

**Can we use SQLite instead of Postgres for small installs?** Yes, if your server supports it well (WAL mode, single writer). It removes a container and makes backups a file copy (use SQLite's online backup API, not `cp` while running). Keep Postgres as the documented default if your hosted service uses it, so bugs are shared.

**How do we support people who already run a reverse proxy (Traefik, nginx, NPM)?** Ship a `compose.no-proxy.yaml` override that removes Caddy and documents the required headers, body size, WebSocket upgrade and `TRUSTED_PROXIES`.

**Do we need to sign our container images?** Strongly recommended. Publish digests in signed release notes at minimum; Sigstore/cosign signatures and SLSA provenance are better. See [[Secure Auto-Update and Supply-Chain Safety]].

**Can operators read users' data?** Not content, if your E2EE is correct. They can see metadata and can attempt key substitution, which is why clients verify keys. Say this plainly in the user-facing docs: "Your server admin cannot read your notes, but they can see when you sync and how much you store."

## Pitfalls

- **Docker log growth.** The default `json-file` driver has no rotation; set `logging: { driver: local }` or `max-size`/`max-file` options, or the disk fills in months.
- **Time drift** breaks TOTP, token expiry and TLS. Tell operators to run NTP (`systemd-timesyncd` or chrony).
- **IPv6 surprises.** Docker's IPv6 handling and published ports differ by version; test that your "no exposed ports" check covers IPv6 too.
- **Volume deletion.** `docker compose down -v` deletes data volumes. Put it in the README in red, and prefer bind mounts under a clear path for databases if your audience is less experienced (trade-off: permissions).
- **Let's Encrypt rate limits** during repeated failed installs; Caddy backs off, but tell operators to fix DNS first and use the staging CA while testing.
- **NAS templates** sometimes map every container port to the host by default. Call this out explicitly.

## Unverified / changes fast

- Postgres 18+ official image volume path convention (check the image README for the exact recommended mount before release).
- Whether `cloudflared` supports a file-based tunnel token variable; current `cloudflared` image tag.
- Watchtower maintenance status in late 2026.
- Caddy `trusted_proxies` syntax details for Cloudflare ranges (the `cloudflare` module is a third-party plugin).
- All compose files and scripts in this note were not run.
- Versions seen 2026-12-01: Caddy v2.11.9 (2026-11-05), Postgres images 18.7 and 19.0 on Docker Hub, restic v0.20.0 (2026-11-19), Docker Compose v5.8.1 (GitHub release).

## Real-world references

- Vaultwarden (Bitwarden-compatible server) and Bitwarden's own self-host installer show both ends of the spectrum: single container vs many services; Vaultwarden's admin token guidance is a good model for "admin panel off by default".
- Standard Notes, Ente, Immich and Matrix Synapse all publish Compose-based self-host guides worth comparing for operator docs. Check each licence (several are AGPL) before reusing configuration or code. See [[Reference Repos - Security and Password Apps]] and [[Reference Repos - Backends and APIs]].
- Supply-chain failures in update channels: [[Postmortems - Supply Chain and Update Failures]].

## Sources

- Caddy GitHub releases, v2.11.9 published 2026-11-05, checked 2026-12-01: https://github.com/caddyserver/caddy/releases
- Docker Hub `library/postgres` tags (18.7, 19.0 present), checked 2026-12-01: https://hub.docker.com/_/postgres
- restic GitHub releases, v0.20.0 published 2026-11-19, checked 2026-12-01: https://github.com/restic/restic/releases
- Docker Compose GitHub releases, v5.8.1, checked 2026-12-01: https://github.com/docker/compose/releases
- Docker documentation on packet filtering and firewalls (published ports bypass host firewall rules; use `DOCKER-USER`), as known; not re-fetched 2026-12-01: https://docs.docker.com/engine/network/packet-filtering-firewalls/
- Caddy documentation for `reverse_proxy`, `header`, `request_body` and global `servers` options, as known; not re-fetched 2026-12-01: https://caddyserver.com/docs/

## Related

- [[Server Sync Design for End-to-End Encrypted Apps]] · [[Password Manager Architecture]] (malicious-server rules) · [[Secure Sharing and Emergency Access]]
- [[Encrypted Backup Tool Build Guide]] · [[Backups and Disaster Recovery]] · [[Deploying Backends Docker PaaS and VPS]] · [[Docker and Dev Containers for Local Development]]
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Security Code Review Checklist - Apps That Hold Secrets]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Selling a Security App]] (self-host as a paid tier) · [[Security Apps MOC]]
