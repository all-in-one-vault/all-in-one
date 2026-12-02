---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, deployment]
source: claude-chat
cssclasses: [sec-backend]
type: walkthrough
summary: "Getting an ASP.NET Core or Hono API onto the internet: Docker basics, a Nov 2026 platform comparison (Hetzner VPS, Fly.io, Railway, Render, Azure Container Apps, Cloudflare Workers), a hardened VPS with Compose + Caddy, zero-downtime deploys, GitHub Actions CI/CD, platform recipes and a go-live checklist."
use-when: ["deploying an API for the first time", "choosing between a VPS and a PaaS", "writing a production docker-compose file with Caddy", "setting up deploys from GitHub Actions", "rolling back a bad release"]
stack: [docker, caddy, linux, github-actions, flyio, railway, render, azure-container-apps, cloudflare-workers]
level: intermediate
verified: 2026-11-28
---

# Deploying Backends Docker PaaS and VPS

> [!summary] TL;DR
> - Package once as a **non-root Docker image on port 8080**. Then any platform (VPS, Fly, Railway, Render, ACA) can run it and moving later is cheap.
> - **VPS + Compose + Caddy** is the cheapest always-on option (Hetzner from €5.49/mo) with automatic HTTPS. You pay in patching, firewall, backup and monitoring duty.
> - **PaaS** trades a few dollars (Fly 512 MB $3.69, Railway Hobby $5, Render Starter ~$7) for no server admin. **Avoid sleeping free tiers** for customer-facing endpoints.
> - Deploy **immutable tags** (git SHA) from CI, run **migrations as a release step**, keep rollback a one-line change.
> - Only Caddy publishes ports. Docker-published ports **bypass `ufw`**.

## Use this note when
- The API from [[ASP.NET Core Minimal API Zero to Deployed]] (or a Hono/Fastify app) works locally and needs a real URL.
- You're picking a host or moving between hosts.
- You want CI/CD and a rollback plan.
- Wrong note? Cost reasoning and BaaS vs server: [[Choosing a Backend as a Solo Dev]]. Backups: [[Backups and Disaster Recovery]]. Monitoring: [[Observability Logs Metrics Traces and Uptime]]. Desktop app installers (not servers): [[Packaging and Installers]].

## Docker in five minutes

| Term | Meaning |
|---|---|
| **Image** | A read-only snapshot of your app plus its runtime, built from a `Dockerfile` in layers |
| **Container** | A running instance of an image. Disposable: anything written inside is lost on rebuild |
| **Volume** | Persistent storage mounted into a container (the Postgres data dir, Caddy certs) |
| **Registry** | Where images live (GitHub Container Registry `ghcr.io`, Docker Hub, the platform's own) |
| **Compose** | A YAML file that runs several containers together, with a private network between them |
| **Health check** | A command or URL the runtime polls to decide if the container is healthy |

Habits:
- Use **multi-stage builds**: the SDK image builds, the small runtime image runs.
- Run as **non-root** (`USER $APP_UID` in .NET images).
- Pin image tags (`postgres:18`, `caddy:2`, `valkey/valkey:9`), not `latest`. For strict reproducibility pin digests (`@sha256:…`) and let Renovate/Dependabot bump them.
- Keep a `.dockerignore` (`bin/`, `obj/`, `.git/`, `*.user`, secrets).
- **One process per container.** Logs go to stdout/stderr. Config comes from environment variables.
- Never bake secrets into images (`ENV`, `COPY .env`). Anyone with the image can read them.

```gitignore
# .dockerignore
**/bin/
**/obj/
.git/
.vs/
**/*.user
**/appsettings.Development.json
.env
**/node_modules/
```

Useful commands:

Not run — check before use.
```bash
docker build -t myapp-api:dev .
docker run --rm -p 8080:8080 -e ASPNETCORE_ENVIRONMENT=Development myapp-api:dev
docker compose up -d && docker compose logs -f api
docker compose exec db psql -U app -d app
docker system df && docker image prune -f          # disk usage and cleanup
```

## Platform comparison (prices checked 2026-11-27/28)

| | **VPS + Compose + Caddy** (Hetzner etc.) | **Fly.io** | **Railway** | **Render** | **Azure Container Apps** | **Cloudflare Workers** |
|---|---|---|---|---|---|---|
| Runs | Anything | Docker images on Firecracker VMs ("Machines") | Docker images / buildpacks | Docker / native builds | Docker images | JS/TS/WASM only |
| Entry cost | Hetzner page: Regular Performance from €5.49/mo, Cost-Optimized from €5.99/mo (excl. VAT; Cost-Optimized "currently not available" on 2026-11-27) | shared-cpu-1x 256 MB $2.19, 512 MB $3.69, 1 GB $6.70/mo; per-second billing; Free plan with $5/mo usage once a card is added (per Fly docs) | Free $0 ($1 usage, sleeps); Hobby $5/mo incl. $5 usage; RAM $10/GB-mo, CPU $20/vCPU-mo | Free web service sleeps after 15 min; Starter (`0.5c-512mb`) ~$7/mo (*third-party*) | Monthly free grant 180k vCPU-s + 360k GiB-s + 2 M requests; rates *unverified* | Free 100k req/day; Paid $5/mo min |
| Egress | Generous included traffic (*check plan*) | $0.02/GB NA/EU | $0.05/GB | Included allowance (*unverified*) | Azure bandwidth rates | Free |
| Managed Postgres | You run it (or use Neon/Supabase/PlanetScale) | Managed Postgres from $4/mo (Developer) | Postgres template/service | Free 1 GB expires in 30 days, no backups; paid from ~$6 (*third-party*) | Azure Database for PostgreSQL (separate bill) | D1 (SQLite) or Hyperdrive to Postgres |
| Scale to zero | No | Yes (`auto_stop_machines`) | Sleep on Free | Free tier only | Yes | Inherent |
| TLS/custom domain | Caddy, automatic | Automatic | Automatic | Automatic | Automatic (managed certs) | Automatic |
| Ops burden | **High**: OS patches, firewall, backups, monitoring | Low–medium | Low | Low | Medium (Azure concepts) | Lowest |
| Best for | Cheapest always-on; full control | Global regions, Docker-native, cheap small VMs | Fastest "repo → URL" | Simple web services | Already on Azure / want Microsoft support | Edge licence checks, webhooks |

Prices change often (Fly changed RAM pricing on 1 Oct 2026; Hetzner raised prices in 2026; Render renamed plans on 2026-08-26 with prices unchanged). Check the vendor pages before you commit.

**Avoid sleeping tiers for anything customers hit.** A licence activation that waits about a minute for a cold start looks like a broken product.

### Serverless vs container vs VPS: the trade in one table

| Question | Serverless (Workers, Functions) | Container PaaS | VPS |
|---|---|---|---|
| Can it run ASP.NET Core + EF Core unchanged? | Functions: mostly; Workers: no | Yes | Yes |
| Long jobs, WebSockets, in-process Hangfire? | No / limited | Yes | Yes |
| Cost at near-zero traffic | ~$0 | $2–7 | €5–6 |
| Cost at steady traffic | Grows per request | Flat-ish | Flat |
| You patch the OS? | No | No | **Yes** |
| Cold starts | Yes (Functions), tiny (Workers) | Only if scaled to zero | No |
| Vendor lock-in | Highest (bindings) | Low | Lowest |

## Option A: VPS + Docker Compose + Caddy

```mermaid
flowchart LR
    I[Internet] -->|80/443| C[Caddy container]
    C -->|api:8080| A[API container]
    A --> P[(Postgres container + volume)]
    A --> V[(Valkey, optional)]
    A -->|HTTPS| R2[(R2)]
    B[backup.sh cron] --> P
    B -->|encrypted dumps| R2b[(R2 backup bucket)]
```

### 1. Harden the box (Ubuntu LTS)

Not run — check before use.
```bash
# as root, once
adduser deploy && usermod -aG sudo deploy
mkdir -p /home/deploy/.ssh && cp ~/.ssh/authorized_keys /home/deploy/.ssh/ && chown -R deploy: /home/deploy/.ssh
sed -i 's/^#\?PasswordAuthentication .*/PasswordAuthentication no/; s/^#\?PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl restart ssh
apt update && apt -y upgrade && apt -y install unattended-upgrades ufw fail2ban
dpkg-reconfigure -plow unattended-upgrades
ufw default deny incoming && ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw allow 443/udp && ufw enable
# Install Docker Engine + compose plugin from Docker's official apt repo (follow docs.docker.com)
usermod -aG docker deploy
timedatectl set-timezone UTC
```

- Docker's published ports bypass `ufw` rules, so **only publish Caddy's ports**. Keep Postgres, Valkey and the API on the internal Compose network.
- Also use the provider's **cloud firewall** (Hetzner has one) as a second layer that Docker can't bypass.
- `docker` group membership is root-equivalent. Treat the `deploy` user's SSH key accordingly.
- Configure Docker log rotation (`/etc/docker/daemon.json`: `{"log-driver":"json-file","log-opts":{"max-size":"10m","max-file":"5"}}`) or disks fill up.
- Enable the provider's automatic **snapshots/backups** too (cheap extra layer, not a replacement for DB dumps).

### 2. `compose.yaml`

Not run — check before use.
```yaml
services:
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ["80:80", "443:443", "443:443/udp"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data          # certificates: must persist
      - caddy_config:/config
    depends_on: [api]

  api:
    image: ghcr.io/you/myapp-api:${API_TAG:-latest}
    restart: unless-stopped
    environment:
      ASPNETCORE_ENVIRONMENT: Production
      ConnectionStrings__Default: "Host=db;Database=app;Username=app;Password=${DB_PASSWORD}"
      Auth__Authority: https://auth.example.com
      Auth__Audience: api
      Licensing__SigningKey: ${LICENSE_SIGNING_KEY}
      OTEL_EXPORTER_OTLP_ENDPOINT: ${OTEL_ENDPOINT:-}
    depends_on:
      db: { condition: service_healthy }
    healthcheck:
      test: ["CMD-SHELL", "wget -qO- http://localhost:8080/healthz/live || exit 1"]   # needs wget/curl in the image, or drop this
      interval: 30s
      timeout: 5s
      retries: 3
    deploy:
      resources:
        limits: { memory: 512M }     # Compose v2 honours this without Swarm

  db:
    image: postgres:18
    restart: unless-stopped
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: app
    command: ["postgres", "-c", "shared_buffers=256MB", "-c", "shared_preload_libraries=pg_stat_statements", "-c", "log_min_duration_statement=500"]
    volumes:
      - pgdata:/var/lib/postgresql   # postgres:18+ images changed the data-dir layout; check the image README for the mount path
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 10s
      retries: 5
    shm_size: 256mb

volumes: { caddy_data: {}, caddy_config: {}, pgdata: {} }
```

`.env` next to it (chmod 600, never committed): `DB_PASSWORD=...`, `API_TAG=...`, `LICENSE_SIGNING_KEY=...`, `MIGRATE_CS=...`.

### 3. `Caddyfile`

Not run — check before use.
```caddyfile
{
    email ops@example.com          # ACME account contact
}

api.example.com {
    encode zstd gzip
    reverse_proxy api:8080 {
        health_uri /healthz/live
    }
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Content-Type-Options "nosniff"
        Referrer-Policy "no-referrer"
        -Server
    }
    request_body {
        max_size 10MB
    }
    log {
        output stdout
        format json
    }
}
```

**Automatic HTTPS** works when:
- the domain's DNS points at the server;
- ports **80 and 443** are reachable from the internet.

Caddy then gets and renews certificates by itself. If Cloudflare proxies the domain (orange cloud), set Cloudflare SSL to "Full (strict)". Caddy forwards `X-Forwarded-For`/`-Proto`, which `UseForwardedHeaders` then reads. In Compose, the API sees Caddy's container IP rather than loopback, so configure trusted networks (see the ASP.NET note). If Cloudflare is in front, the real client IP arrives in `CF-Connecting-IP`; configure Caddy's `trusted_proxies` with Cloudflare's ranges so `X-Forwarded-For` is correct (*check Caddy docs for the current directive*).

`encode` compresses responses; exclude SSE (`text/event-stream`) if you use it, or events get buffered (see [[API Styles and Realtime]]).

### 4. Deploy from GitHub Actions

Not run — check before use.
```yaml
# .github/workflows/deploy.yml
name: deploy
on:
  push: { branches: [main] }
permissions: { contents: read, packages: write }
concurrency: { group: deploy-prod, cancel-in-progress: false }   # never two deploys at once
jobs:
  test:
    uses: ./.github/workflows/ci.yml                 # build + tests + migration checks
  build-deploy:
    needs: test
    runs-on: ubuntu-latest
    environment: production                          # optional manual approval + scoped secrets
    steps:
      - uses: actions/checkout@v7             # pin to the current major
      - uses: docker/login-action@v3
        with: { registry: ghcr.io, username: "${{ github.actor }}", password: "${{ secrets.GITHUB_TOKEN }}" }
      - uses: docker/build-push-action@v6
        with:
          push: true
          tags: ghcr.io/${{ github.repository_owner }}/myapp-api:${{ github.sha }}
      - name: Migrate + roll out
        env: { SSH_KEY: "${{ secrets.DEPLOY_SSH_KEY }}" }
        run: |
          install -m 600 /dev/null key && echo "$SSH_KEY" > key
          ssh -i key -o StrictHostKeyChecking=accept-new deploy@${{ secrets.DEPLOY_HOST }} \
            "cd /srv/myapp && ./deploy.sh ${{ github.sha }}"
```

Not run — check before use.
```bash
#!/usr/bin/env bash
# /srv/myapp/deploy.sh <tag>  — on the server
set -euo pipefail
TAG="$1"
PREV=$(grep '^API_TAG=' .env | cut -d= -f2)
sed -i "s/^API_TAG=.*/API_TAG=${TAG}/" .env
set -a; . ./.env; set +a                     # loads DB_PASSWORD, MIGRATE_CS, API_TAG
docker compose pull api
docker compose run --rm --no-deps --entrypoint ./efbundle api --connection "$MIGRATE_CS"
docker compose up -d api
# Smoke test: roll back automatically if the new container doesn't become ready
for i in $(seq 1 30); do
  if docker compose exec -T api wget -qO- http://localhost:8080/healthz/ready >/dev/null 2>&1; then echo "ready"; break; fi
  sleep 2
  if [ "$i" = 30 ]; then
    echo "not ready, rolling back to $PREV"; sed -i "s/^API_TAG=.*/API_TAG=${PREV}/" .env
    docker compose up -d api; exit 1
  fi
done
docker image prune -f
```

- The migration step assumes you copied `efbundle` into the image (see [[ASP.NET Core Minimal API Zero to Deployed]] and [[Schema Design Indexes and Migrations]]). Alternatively run it from CI against the DB over an SSH tunnel.
- Deploy by **immutable tag** (the git SHA). Rolling back = set the previous tag and `up -d`. Migrations must be backward-compatible (expand/contract) for that to work.
- A single-container `up -d` has a few seconds of downtime. That's acceptable for most solo products.
- Prefer a **deploy key per server** with only that server's access, and keep `DEPLOY_SSH_KEY` in a GitHub *environment* secret, not a repo-wide one.

### 5. Zero-downtime on one VPS (optional)

Run two API replicas and let Caddy balance with active health checks:

Not run — check before use.
```yaml
  api:
    image: ghcr.io/you/myapp-api:${API_TAG}
    deploy: { replicas: 2 }
```

```caddyfile
reverse_proxy api:8080 {
    lb_policy round_robin
    health_uri /healthz/ready
    health_interval 5s
    fail_duration 10s
}
```

Then update one replica at a time (`docker compose up -d --no-deps --scale api=2 --no-recreate` plus a manual recreate per container, or a tool like `docker-rollout`; *check the tool's current usage*). Remember the multi-instance checklist in [[Caching and Scaling Just Enough]] (Data Protection keys, job clustering, SSE fan-out).

## Option B: Fly.io

Not run — check before use.
```toml
# fly.toml
app = "myapp-api"
primary_region = "lhr"

[http_service]
  internal_port = 8080
  force_https = true
  auto_stop_machines = "stop"
  auto_start_machines = true
  min_machines_running = 1          # keep one warm for licence checks

  [[http_service.checks]]
    grace_period = "10s"
    interval = "30s"
    method = "GET"
    path = "/healthz/ready"
    timeout = "5s"

[deploy]
  release_command = "./efbundle"    # runs before new machines start; reads the connection string from env/secrets
  strategy = "rolling"

[[vm]]
  size = "shared-cpu-1x"
  memory = "512mb"
```

Not run — check before use.
```bash
fly launch --no-deploy        # detects the Dockerfile
fly secrets set ConnectionStrings__Default="Host=...;..." Auth__Authority=https://auth.example.com
fly deploy
fly releases                  # history
fly deploy --image registry.fly.io/myapp-api:deployment-<id>   # roll back to a previous image
```

- `efbundle` reads its connection string from `--connection` or the app's configuration; check how your bundle resolves it in a release machine.
- Fly volumes are tied to one machine in one region; use Managed Postgres rather than a self-run Postgres on a volume unless you also run backups.

## Option C: Railway / Render

- Connect the GitHub repo. Both detect a `Dockerfile`.
- Add environment variables in the dashboard. Add a Postgres service and copy its connection string into `ConnectionStrings__Default` (convert `postgres://user:pass@host:5432/db` URL format to Npgsql key-value format if needed, or parse it at start-up).
- Set the health check path to `/healthz/ready`.
- Run migrations as a pre-deploy/release command if the platform offers one (Render has a pre-deploy command on paid services; Railway has a pre-deploy command setting — *verify current names*). Otherwise run them from CI.
- Railway Hobby includes $5 of usage. Watch the usage graph in month one; a 512 MB service running all month is about $5 of RAM alone at $10/GB-mo.
- Render's plan names changed on 2026-08-26 (`starter` → `0.5c-512mb`, `standard` → `1c-2g`, `pro` → `2c-4g`); old names still work in `render.yaml`.

Not run — check before use.
```csharp
// Accept DATABASE_URL (postgres://...) from PaaS platforms
var url = builder.Configuration["DATABASE_URL"];
if (!string.IsNullOrEmpty(url))
{
    var u = new Uri(url);
    var userInfo = u.UserInfo.Split(':', 2);
    builder.Configuration["ConnectionStrings:Default"] = new Npgsql.NpgsqlConnectionStringBuilder
    {
        Host = u.Host, Port = u.Port > 0 ? u.Port : 5432, Database = u.AbsolutePath.TrimStart('/'),
        Username = Uri.UnescapeDataString(userInfo[0]), Password = Uri.UnescapeDataString(userInfo.ElementAtOrDefault(1) ?? ""),
        SslMode = Npgsql.SslMode.Require
    }.ConnectionString;
}
```

## Option D: Azure Container Apps

Not run — check before use.
```powershell
az containerapp up --name myapp-api --resource-group myapp-rg --location westeurope `
  --source . --ingress external --target-port 8080
az containerapp secret set -n myapp-api -g myapp-rg --secrets db-cs="Host=...;..."
az containerapp update -n myapp-api -g myapp-rg --set-env-vars "ConnectionStrings__Default=secretref:db-cs" `
  --min-replicas 1 --max-replicas 3
```

- Scale-to-zero is good for internal tools. For customer-facing licence checks, set min replicas to 1. An idle replica bills at the lower **idle rate** (active means > 0.01 vCPU or > 1,000 bytes/s inbound), which moves you out of pure free-grant territory.
- Health probes aren't billed as requests.
- **Container Apps Jobs** run scheduled or event-driven containers (billed at the active rate, no idle pricing) — a neat home for nightly backups and reconciliation.
- Use managed identity + Key Vault references for secrets where you can.

## Option E: Cloudflare Workers (TS only)

Not run — check before use.
```bash
npm create hono@latest licence-edge   # choose the cloudflare-workers template
npx wrangler secret put JWT_PUBLIC_KEY
npx wrangler deploy
npx wrangler rollback                 # previous version
```

Use it for edge pieces (licence revocation lookup, webhook intake that enqueues work) next to the main API. See [[Node and TypeScript APIs with Hono and Fastify]].

## Environments and secrets

| Environment | Where | Data |
|---|---|---|
| Local | Docker Compose dev file | Fake data |
| Staging | Same host type, smaller (or a second Compose project on the same VPS) | Synthetic or anonymised. **Never raw production data** |
| Production | The real thing | Real |

Secrets: platform secret stores (Fly secrets, Railway/Render variables, ACA secrets/Key Vault) or `.env` with chmod 600 on a VPS. Keep a copy of every production secret in your password manager so DR is possible ([[Backups and Disaster Recovery]]). Rotate after any staff/tool change or suspected leak.

## Go-live checklist

- [ ] HTTPS only, HSTS on, custom domain, DNS TTL lowered before any migration of hosts
- [ ] Secrets in platform secrets or `.env` with chmod 600, never in the image or repo
- [ ] Health checks wired to the platform/proxy and to an uptime monitor ([[Observability Logs Metrics Traces and Uptime]])
- [ ] Automated **off-site** DB backups, plus one tested restore ([[Backups and Disaster Recovery]])
- [ ] Migrations run as a release step, not at start-up
- [ ] Rollback tested once (deploy previous tag)
- [ ] Logs go somewhere you can search; error alerts go to your phone
- [ ] Budget/billing alerts set on the platform
- [ ] Docker log rotation and disk alerts on a VPS
- [ ] Provider firewall + `ufw`; only 80/443 (and SSH from your IP if possible) open
- [ ] [[API Security Hardening Checklist]] done

## Decision guide

| If… | Then… |
|---|---|
| Cheapest always-on, you're OK with Linux | Hetzner VPS + Compose + Caddy |
| Docker-native, small VMs, close to users | Fly.io |
| Quickest repo → URL | Railway |
| Simple and predictable plans | Render (paid instance) |
| Azure credits / Microsoft stack | Azure Container Apps |
| A tiny edge function | Cloudflare Workers |
| Scheduled batch only | ACA Jobs or a cron on the VPS |

## Worked example

**Goal:** from nothing to the licence + notes-sync API live at `https://api.example.com` on one Hetzner VPS in an afternoon, with a tested rollback and a known monthly bill.

**Step 1 — create the server and firewall from your PC with the `hcloud` CLI** (token in an env var, never in scripts).

Not run — check before use.
```powershell
winget install HetznerCloud.CLI                       # package id as remembered; or download from GitHub releases
$env:HCLOUD_TOKEN = (Get-Secret HetznerToken -AsPlainText)   # SecretManagement module, or paste for this session only
hcloud ssh-key create --name dev-laptop --public-key-from-file $env:USERPROFILE\.ssh\id_ed25519.pub
hcloud firewall create --name api-fw
hcloud firewall add-rule api-fw --direction in --protocol tcp --port 22  --source-ips YOUR.HOME.IP/32
hcloud firewall add-rule api-fw --direction in --protocol tcp --port 80  --source-ips 0.0.0.0/0 --source-ips ::/0
hcloud firewall add-rule api-fw --direction in --protocol tcp --port 443 --source-ips 0.0.0.0/0 --source-ips ::/0
hcloud firewall add-rule api-fw --direction in --protocol udp --port 443 --source-ips 0.0.0.0/0 --source-ips ::/0
hcloud server create --name api-1 --type cx23 --image ubuntu-24.04 --location nbg1 --ssh-key dev-laptop --firewall api-fw
# Server type names and availability change (Cost-Optimized lines were reported unorderable in autumn 2026): run `hcloud server-type list`
```

**Step 2 — DNS.** In Cloudflare, add `api` → the server's IPv4 (and AAAA for IPv6), proxied, SSL mode **Full (strict)**, TTL auto. Lower TTL a day ahead if you ever move hosts.

**Step 3 — harden and install Docker** (section 1 above), then put `compose.yaml`, `Caddyfile`, `deploy.sh`, `backup.sh` in `/srv/myapp` from your infra repo and create `.env` (chmod 600) from your password manager.

**Step 4 — first deploy from CI.** Push to `main`; the workflow builds `ghcr.io/you/myapp-api:<sha>`, SSHes in and runs `./deploy.sh <sha>` (migrate, start, readiness smoke test).

**Step 5 — smoke tests from your PC.**

Not run — check before use.
```powershell
curl.exe -fsS https://api.example.com/healthz/ready
curl.exe -sI https://api.example.com/healthz/live | Select-String -Pattern "strict-transport-security|server"
# Licence activation with a test key from a test-mode purchase
$body = @{ key = "TEST1-TEST2-TEST3-TEST4-TEST5"; machineHash = ('a' * 64) } | ConvertTo-Json -Compress
Invoke-RestMethod -Method Post -Uri https://api.example.com/v1/licenses/activate -ContentType "application/json" -Body $body
```

**Step 6 — rollback drill (do it now, not during an incident).** Deploy a commit whose `/healthz/ready` returns 503; watch `deploy.sh` restore the previous tag automatically. Then roll back by hand once: edit `API_TAG` in `.env`, `docker compose up -d api`. Time both.

**Step 7 — the monthly bill** (estimates, 2026-11; excl. VAT):

| Item | Cost |
|---|---|
| Hetzner CX23-class VPS (2 vCPU, 4 GB) after the 2026 price waves | ~€5.50–7 (check the current table) |
| Primary IPv4 | ~€0.50–0.60 (**unverified** after 2026 changes) |
| Hetzner backups add-on (20% of server price) | ~€1.20 |
| Cloudflare (DNS, proxy, R2 backups/releases under free tier) | €0 |
| Grafana Cloud Free + uptime monitor free tier | €0 |
| **Total** | **~€8–9/month** |

Compare: Fly.io 1 GB shared machine ($6.70) + Fly Managed Postgres Developer ($4) ≈ $11/month with far less server admin, after Fly's 2026-10-01 RAM increase.

**Step 8 — write the one-page runbook** in the infra repo: how to deploy, roll back, restore (link [[Backups and Disaster Recovery]]), rotate secrets, and who to call (you).

## Pitfalls
- **Publishing Postgres port 5432** "temporarily" on a VPS: it's scanned within minutes, and ufw doesn't protect it. Fix: no `ports:` on db.
- **`latest` tags** make rollback impossible. Fix: SHA tags.
- **Migrating at start-up** with rolling deploys. Fix: release step.
- **Caddy data volume not persisted** → Let's Encrypt rate limits after a few rebuilds. Fix: `caddy_data` volume.
- **Sleeping free tier** in front of activation. Fix: paid always-on.
- **No log rotation** → disk full → Postgres stops. Fix: daemon.json limits + disk alert.
- **Deploying from your laptop.** Fix: CI only, so builds are reproducible.
- **Cloudflare "Flexible" SSL** (HTTP to origin). Fix: Full (strict).

## Quick reference

| Task | Command |
|---|---|
| Logs | `docker compose logs -f --tail=200 api` |
| Restart one service | `docker compose up -d --no-deps api` |
| Roll back | set previous `API_TAG` in `.env`, `docker compose up -d api` |
| Fly roll back | `fly deploy --image <previous image>` |
| Workers roll back | `wrangler rollback` |
| Check certs | `docker compose logs caddy | grep -i certificate` |
| Shell into DB | `docker compose exec db psql -U app -d app` |

## FAQ

**Is Hetzner still the cheap option after the 2026 price rises?** Yes, mostly. Hetzner raised cloud prices in three 2026 waves (effective 2026-04-01, 2026-04-29 and 2026-06-15; third-party trackers report roughly +36% on the smallest plans, e.g. CAX11 to about €5.99/month excl. VAT and IPv4), and Cost-Optimized plans were reported unorderable for months. Even so, a 4 GB box for €6–7 beats most PaaS for always-on workloads. Check docs.hetzner.com for today's table.

**What about Fly.io after its RAM price change?** On 2026-10-01 Fly raised RAM from $5 to $6 per GB-month; CPU prices didn't change, so the smallest always-on machine went from $1.94 to $2.19/month. Still cheap for small APIs.

**Railway or Render for a first deploy?** Railway is quickest from repo to URL (Hobby $5/month including $5 usage; a card has been required for Hobby since 2026-03, per third-party reports). Render's paid instances are predictable; its free web services sleep, so not for licence checks.

**Do I need Kubernetes?** No. One VPS with Compose, or one PaaS service, carries a solo product a long way. See [[Caching and Scaling Just Enough]].

**Where should the update feed live?** On R2 behind Cloudflare, not on the API server, so a server outage never blocks updates. See [[File Storage and CDNs]].

**How do I keep the server patched without thinking about it?** `unattended-upgrades` for the OS, monthly image rebuilds for containers (Renovate bumps base-image digests), and a calendar reminder to reboot after kernel updates (or `Unattended-Upgrade::Automatic-Reboot "true"` at a quiet hour).

**Which .NET image tag should I use?** `mcr.microsoft.com/dotnet/aspnet:10.0` (LTS, supported to 2028-11). .NET 11 (GA 2026-11-10) is STS with a shorter support window; move only if you need a feature.

**Is GDPR affected by where I host?** Prefer EU/UK regions (Hetzner Germany/Finland, Fly `lhr`/`ams`) and list the host as a processor. See [[GDPR and Data Protection for Small Apps]].

**What do I do if the VPS is compromised?** Don't clean it: rotate every secret, build a fresh server from the runbook, restore from backup and reconcile payments. See [[Backups and Disaster Recovery]].

## What great looks like

| Area | Acceptance check |
|---|---|
| Reproducible | Image built only in CI from a commit; tag = git SHA; the same image is promoted staging → production |
| Small and safe | Multi-stage, non-root, no shell tools needed at runtime; image scan in CI has no critical CVEs; base image pinned by digest and auto-bumped |
| Config | Every setting from env vars/secret store; the app refuses to start if a required secret is missing (fail fast, clear message) |
| Health | `/healthz/live` and `/healthz/ready`; platform health checks wired to `ready` |
| Shutdown | SIGTERM → stop accepting, drain in-flight requests and jobs within the grace period; tested by deploying under load |
| Migrations | Run once per release as a separate step, backward compatible with the previous app version (expand → migrate → contract) |
| Rollback | Previous image redeploys in one command, rehearsed; database changes don't block it |
| Network | Only the reverse proxy exposes ports; DB/cache not published; firewall/security groups reviewed |
| TLS | HTTPS only, HSTS, automatic renewal, origin cert validation (Cloudflare Full (strict) if proxied) |
| Observability | Logs to stdout, metrics/traces exported, external uptime check, deploy markers |
| Costs | Monthly bill estimated; budget alerts set where the platform supports them |

## Dockerfiles for Node and Python APIs

Runtime versions on 2026-12-01: **Node.js 26 entered LTS in October 2026**; Node 24 is in maintenance LTS; Node 22 maintenance ends around April 2027; Node 20 reached end of life in April 2026. From Node 27 the project moves to one major per year (first release April 2027). For Python, 3.13/3.14 are safe defaults; check your dependencies' wheels before moving to the newest minor.

Not run — check before use.
```dockerfile
# Node (Hono/Fastify) — multi-stage, production deps only, non-root
FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26-slim
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 8080
# node directly (not npm start) so SIGTERM reaches the app
CMD ["node", "--enable-source-maps", "dist/server.js"]
```

Not run — check before use.
```dockerfile
# Python (FastAPI) with uv — locked install, non-root
FROM python:3.13-slim AS build
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY . .
RUN uv sync --locked --no-dev

FROM python:3.13-slim
WORKDIR /app
RUN useradd --create-home --uid 10001 app
COPY --from=build --chown=app:app /app /app
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1
USER app
EXPOSE 8080
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080", "--proxy-headers", "--forwarded-allow-ips", "*"]
```

Pin `ghcr.io/astral-sh/uv` to a version tag rather than `latest` in real builds. `--forwarded-allow-ips "*"` is only acceptable when the container is reachable solely through your proxy; otherwise list the proxy's IP. For CPU-bound Python, run several Uvicorn workers (`--workers N`) or several containers.

**Graceful shutdown in Node:**

Not run — check before use.
```ts
const server = app.listen({ port: Number(process.env.PORT ?? 8080), host: "0.0.0.0" });   // Fastify: await app.listen(...)
for (const sig of ["SIGTERM", "SIGINT"] as const) {
  process.on(sig, async () => {
    log.info({ sig }, "shutting down");
    await app.close();            // Fastify: stops accepting, waits for in-flight requests, runs onClose hooks (DB pools)
    process.exit(0);
  });
}
```

## Second worked example — deploying a sharded Discord bot

A Discord bot is a *gateway client*, not a web server: it holds outbound WebSocket connections, so the HTTP-centric advice (load balancers, scale-to-zero, request-based autoscaling) mostly doesn't apply. Architecture background: [[Discord Bot Architecture and Scaling]]; build walkthrough: [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

| Decision | Recommendation | Why |
|---|---|---|
| Platform | VPS + Compose, Fly Machines (no auto-stop), Railway/Render **background worker** | Must be always on; no sleeping tiers |
| Scale to zero | Never for gateway bots | Sleeping = offline bot |
| HTTP interactions-only bot (no gateway) | Can run on Workers/serverless | Discord POSTs interactions; must answer within the interaction deadline |
| Instances | One process per N shards (e.g. 8–16 shards per process); a fixed shard count per deploy | Each shard owns a fixed set of guilds |
| Health | Internal `/healthz` that is 503 unless all owned shards are READY | Orchestrator restarts stuck processes |
| Deploys | Rolling, one process at a time, with a pause so each process's shards reconnect before the next restarts | Avoids the whole bot going offline and avoids identify bursts |
| Identify limits | Respect Discord's `max_concurrency` from `GET /gateway/bot` and the daily session-start limit | A crash loop can exhaust session starts (**unverified** current daily limit; read `session_start_limit` from the API) |
| Shutdown | On SIGTERM close the gateway cleanly, finish in-flight interactions, flush queues | Prevents duplicate responses after restart |
| Secrets | Bot token only in the platform's secret store; never in the image or logs | A leaked token gives full bot control |
| Dashboard/API | Separate web service and container from the bot processes | Web deploys don't restart the bot |

Minimal Compose layout: `bot` (N replicas with `SHARD_LIST` env), `api` (dashboard + webhooks), `worker` (jobs, scheduler), `db` (Postgres), `cache` (Valkey), `caddy`. Only `caddy` publishes ports.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `CMD ["npm", "start"]` (npm swallows or delays SIGTERM) | Run `node` directly, or use `--init` / tini |
| `FROM node:latest` / `python:latest` | Pin major (`node:26-slim`) and digest in production |
| Copying the whole repo before installing deps (cache busting every build) | Copy lockfile → install → copy source |
| `ports: ["5432:5432"]` on the database | No published ports; connect over the Compose network |
| Running migrations in every replica's startup | One release step / job |
| Using a free sleeping tier for webhooks, licence checks or bots | Always-on paid tier |
| `.env` files baked into images | Inject at runtime |
| Listening on `localhost` inside the container | Bind `0.0.0.0` |
| No resource limits → one runaway process kills the box | `mem_limit`/`cpus` in Compose, platform limits |

## More FAQ

**Serverless (Vercel/Netlify functions) for a Node API?** Fine for low-traffic request/response APIs with a pooled database (Neon/Supabase poolers, Hyperdrive). Poor fit for WebSockets, long jobs, gateway bots, and anything needing steady CPU.

**Python on a PaaS: Gunicorn + Uvicorn workers or plain Uvicorn?** Plain Uvicorn with `--workers` is enough in containers; let the platform restart crashed containers. Gunicorn adds a process manager if you need its features.

**How much RAM does each stack need at idle?** Roughly: ASP.NET Core 60–150 MB, Node 50–120 MB, FastAPI 60–150 MB per worker, Postgres 100 MB+ (illustrative, **unverified**; measure your app with `docker stats`).

## Unverified / changes fast
- Node.js release schedule details beyond the October 2026 LTS promotion of Node 26 (nodejs.org schedule is authoritative).
- Discord gateway session-start daily limit and identify concurrency for your bot.
- Hetzner model names behind the €5.49/€5.99 lines and Cost-Optimized availability.
- Fly free allowance for new orgs (docs vs third parties) and the 512 MB price ($3.69 on the docs page on 2026-11-27).
- Render Starter ($7) and Postgres (~$6) prices (third-party).
- ACA per-second rates.
- Railway/Render pre-deploy command names; Caddy `trusted_proxies` syntax; `docker-rollout` usage.
- Hetzner per-plan prices after the 2026-06-15 wave and IPv4 pricing; the `hcloud` winget package id and `cx23` type name.
- Railway's card requirement for Hobby (2026-03) and Render's 2026-08-01 workspace pricing overhaul (third-party reports).

## Real-world references
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Knight Capital (2012) and Google Cloud Service Control (2025-06): bad deploys and config pushes; why immutable tags and fast rollback matter.
- [[Postmortems - Supply Chain and Update Failures]] — tj-actions/changed-files (2025-03): pin GitHub Actions and scope secrets.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Basecamp/HEY "Majestic Monolith" on owned servers; Cloudflare Workers isolates.
- [[Reference Repos - Backends and APIs]] — Aspire samples and eShop deployment manifests.
- Caddy reverse proxy quick-start — https://caddyserver.com/docs/quick-starts/reverse-proxy
- Docker and ufw — https://docs.docker.com/engine/network/packet-filtering-firewalls/
- Fly.io 2026 pricing update — https://fly.io/pricing-update/

## Sources
- https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule — Node 26 LTS in October 2026; Node 27 first release under the yearly model (searched 2026-12-01)
- https://caddyserver.com/docs/quick-starts/reverse-proxy — Caddy reverse proxy (earlier pass)
- https://docs.fly.io/about/pricing — Fly prices and free allowance (checked 2026-11-27)
- https://fly.io/pricing-update/ — Fly 2026 change (earlier pass)
- https://docs.railway.com/pricing/plans — Railway plans and resource prices (checked 2026-11-27)
- https://render.com/docs/free — Render free tier (checked 2026-11-27)
- https://render.com/docs/compute-plans-update.md — Render plan rename (checked 2026-11-27)
- https://learn.microsoft.com/en-us/azure/container-apps/billing — ACA grant, idle rule, jobs billing (checked 2026-11-27)
- https://developers.cloudflare.com/workers/platform/pricing/ — Workers pricing (earlier pass)
- https://www.hetzner.com/cloud — Hetzner starting prices (checked 2026-11-27)
- https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/ — Hetzner 2026 prices (earlier pass)
- https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/ — Cost-Optimized availability reports (earlier pass)
- https://www.tomshardware.com/tech-industry/hetzner-to-raise-prices-by-up-to-37-percent-from-april-1 and https://heise.de/-11333037 — Hetzner 2026 price waves (seen via search 2026-11-28)
- https://fly.io/docs/about/pricing/ — shared-cpu-1x 256 MB $2.19/mo after the 2026-10-01 RAM change (seen via search 2026-11-28)

## Related
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Docker and Dev Containers for Local Development]]
- [[Backend & Data MOC]] · [[Choosing a Backend as a Solo Dev]] · [[ASP.NET Core Minimal API Zero to Deployed]]
- [[Backups and Disaster Recovery]] · [[Observability Logs Metrics Traces and Uptime]] · [[API Security Hardening Checklist]]
- [[Caching and Scaling Just Enough]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[Git and GitHub Workflow for a Solo Dev]]
- [[Secure Auto-Update and Supply-Chain Safety]]
