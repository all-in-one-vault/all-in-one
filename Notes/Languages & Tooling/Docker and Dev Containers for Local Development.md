---
created: 2026-11-28
updated: 2026-12-01
tags: [software, tooling, docker, containers, wsl, devcontainers]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Running local Postgres, Redis and other services in containers on Windows 11: Docker Desktop vs Podman Desktop vs Rancher Desktop vs plain Docker in WSL2, WSL2 settings, a ready compose.yaml, devcontainer.json for VS Code and Rider, and the common Windows errors with fixes."
use-when: ["needing a local Postgres or Redis for a backend or licence server", "choosing Docker Desktop or a free alternative on Windows", "setting up WSL2 for container work", "writing a compose.yaml for local services", "adding a dev container so a repo builds the same on any machine", "fixing a container that won't start on Windows"]
stack: [docker, podman, wsl2, docker-compose, devcontainers, postgres, redis, dotnet, vscode, rider]
level: intermediate
verified: 2026-11-28
---

# Docker and Dev Containers for Local Development

Containers on a dev box solve two problems: "I need Postgres and Redis running for this backend" and "this repo should build the same on any machine". This note is about **local development** on Windows 11. Shipping containers to a server is in [[Deploying Backends Docker PaaS and VPS]]. Throwaway databases inside tests are in [[Integration Tests with SQLite and Testcontainers]].

> [!summary] TL;DR
> - For a solo dev, **Docker Desktop is free** (personal use and businesses under 250 employees **and** under $10 million revenue). It runs on the **WSL2** backend, which works on Windows 11 Home.
> - Free alternatives: **Podman Desktop** (daemonless, Docker-compatible CLI), **Rancher Desktop** (moby or containerd), or **Docker Engine installed directly in a WSL2 Ubuntu** distro. Pick Docker Desktop unless you have a reason not to.
> - Put local services in one **`compose.yaml`**: Postgres, Redis or Valkey, Mailpit. Bind ports to `127.0.0.1`, use named volumes and healthchecks, and keep passwords in a git-ignored `.env`.
> - **Dev containers** (`.devcontainer/devcontainer.json`) give a reproducible toolchain for **backend and web** code in VS Code, Rider or Codespaces. They don't help WPF/WinUI desktop apps, which need Windows.
> - Biggest Windows performance rule: keep a containerised repo **inside the WSL2 filesystem**, not on `C:\`, or file watching and builds crawl.

## Use this note when

- A backend, licence server or sync service needs a real database locally.
- You're deciding whether to install Docker Desktop or something else.
- A repo needs Node, .NET and Python at fixed versions and you want "open folder, it works".
- **Read instead:** [[Deploying Backends Docker PaaS and VPS]] for production Dockerfiles and hosting; [[Choosing a Backend as a Solo Dev]] for whether you need a server at all; [[Databases SQL Engines and NoSQL]] for which database; [[Editors and IDE Setup]] for IDE config outside containers.

## Picking a container runtime on Windows

| Option | Cost | How it runs | Good | Watch out |
|---|---|---|---|---|
| **Docker Desktop** | Free under the 250-employee / $10M thresholds; paid Pro/Team/Business above | Linux VM on WSL2 (or Hyper-V on Pro) | Best compose and IDE support, GUI, Docker Scout, Kubernetes toggle, extensions | Licence for bigger companies; background memory use |
| **Podman Desktop** | Free, open source | Podman machine on WSL2 | No root daemon, `podman compose`, Docker API compatibility socket | Some compose and devcontainer edge cases differ (**unverified** current gaps) |
| **Rancher Desktop** | Free, open source (SUSE) | WSL2 VM with moby (`docker`) or containerd (`nerdctl`) | Easy k3s Kubernetes, choose engine | Smaller community than Docker Desktop |
| **Docker Engine in WSL2 Ubuntu** | Free | `apt install docker-ce` inside the distro | Lightest, no GUI, no licence question | You manage updates; Windows-side tools need `DOCKER_HOST` or must run inside WSL |
| Windows containers | Free with Docker Desktop | Windows Server images | Only for Windows-only server code | Huge images, not for Postgres/Redis; desktop UI apps still can't run in them |

**Licence detail.** Docker's FAQ says the free tier needs **both** fewer than 250 employees **and** under $10 million annual revenue; contractors count toward employees, and a small subsidiary of a large group needs a licence. A solo developer or small studio selling apps (as a UK sole trader, a US sole proprietor or an EU freelancer alike) is well inside free use. Re-check the pricing FAQ before relying on it for a company ([[Legal and Ops for Indie Software]]).

## WSL2 setup that avoids the usual pain

Not run — check before use.
```powershell
# one-time, elevated PowerShell
wsl --install                     # installs WSL2 and Ubuntu (virtualisation must be on in the BIOS/UEFI)
wsl --set-default-version 2
wsl --update
wsl -l -v                         # check distros and that VERSION is 2
winget install Docker.DockerDesktop
# after install: Settings > Resources > WSL integration > enable for Ubuntu
```

Not run — check before use. Limits the WSL2 VM so it can't eat all RAM; values are a starting point for a 32 GB machine.
```ini
# %UserProfile%\.wslconfig
[wsl2]
memory=8GB
processors=6
swap=4GB

[experimental]
autoMemoryReclaim=gradual
sparseVhd=true
```

Run `wsl --shutdown` after editing `.wslconfig` so it takes effect. The `[experimental]` keys have moved between WSL releases (**unverified** whether they are still under `experimental` in late 2026).

### Where the code lives

| Repo location | Bind-mount speed | File watching (`dotnet watch`, Vite) | Use for |
|---|---|---|---|
| `\\wsl$\Ubuntu\home\you\src\app` (inside WSL) | Fast | Works | Repos you develop **in** containers or WSL |
| `C:\src\app` mounted as `/mnt/c/src/app` | Slow (9P file share) | Often misses changes | Desktop apps built on Windows that only *use* containers for services |

Rule: if only the **database** is in a container, keep the repo on `C:\` and connect to `localhost:5432`. If the **whole toolchain** is in a container, clone into WSL.

## A compose.yaml for local services

Not run — check before use. Image tags are examples; pin the versions you deploy against.
```yaml
# compose.yaml  (run: docker compose up -d)
name: myapp-dev

services:
  db:
    image: postgres:18
    restart: unless-stopped
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env}
      POSTGRES_DB: app
    ports:
      - "127.0.0.1:5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql        # postgres 18+ images moved the data dir under here (check image docs)
      - ./db/init:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 5s
      timeout: 3s
      retries: 10

  cache:
    image: valkey/valkey:8
    restart: unless-stopped
    ports:
      - "127.0.0.1:6379:6379"
    volumes:
      - cachedata:/data
    healthcheck:
      test: ["CMD", "valkey-cli", "ping"]
      interval: 5s
      retries: 10

  mail:
    image: axllent/mailpit:latest
    ports:
      - "127.0.0.1:8025:8025"   # web UI
      - "127.0.0.1:1025:1025"   # SMTP for the app to send to

  adminer:
    image: adminer:latest
    profiles: ["tools"]          # only starts with --profile tools
    ports:
      - "127.0.0.1:8080:8080"
    depends_on:
      db:
        condition: service_healthy

volumes:
  pgdata:
  cachedata:
```

Not run — check before use.
```dotenv
# .env  (git-ignored; commit a .env.example with dummy values instead)
POSTGRES_PASSWORD=YOUR_LOCAL_DEV_PASSWORD
```

Notes on the choices:

- **`127.0.0.1:` in every port** stops the database being reachable from your LAN or café Wi-Fi. Docker on Linux also bypasses some host firewalls, so this habit carries over to servers.
- **Valkey vs Redis.** Valkey is the BSD-licensed fork made in 2024. Redis 8 added an AGPL option in 2025. Either is fine locally; match whatever your host offers ([[Caching and Scaling Just Enough]]).
- **Mailpit** catches every email your app sends so you can test sign-up and reset flows without a real provider ([[Transactional Email for Apps]]).
- **Init scripts** in `db/init/*.sql` run only when the volume is empty. Use real migrations for schema ([[Schema Design Indexes and Migrations]]).

### Connecting from the app

Not run — check before use.
```json
// appsettings.Development.json (ASP.NET Core, Npgsql)
{
  "ConnectionStrings": {
    "Default": "Host=localhost;Port=5432;Database=app;Username=app;Password=YOUR_LOCAL_DEV_PASSWORD",
    "Redis": "localhost:6379"
  }
}
```

Better: keep the password out of the file with `dotnet user-secrets set "ConnectionStrings:Default" "..."`. For Node, a `DATABASE_URL=postgres://app:YOUR_LOCAL_DEV_PASSWORD@localhost:5432/app` line in a git-ignored `.env`.

Containers talking to each other use the **service name** (`Host=db`), not `localhost`. `localhost` inside a container means that container.

### .NET Aspire as an alternative

**Aspire** (Microsoft's local orchestration for .NET) can start Postgres, Redis and your projects from C# in an AppHost project, with a dashboard for logs and traces. It still needs a container runtime underneath (Docker or Podman). Use it when the solution has several .NET services; a plain `compose.yaml` is simpler for one API and a database. Current Aspire version and naming **unverified** for November 2026.

## Daily compose commands

| Command | Does |
|---|---|
| `docker compose up -d` | Start everything in the background |
| `docker compose up -d --wait` | Start and wait for healthchecks (good in scripts) |
| `docker compose --profile tools up -d` | Also start profile-gated services |
| `docker compose ps` | Status and health |
| `docker compose logs -f db` | Follow one service's logs |
| `docker compose exec db psql -U app -d app` | Shell into Postgres |
| `docker compose stop` | Stop, keep containers and data |
| `docker compose down` | Remove containers, **keep** named volumes |
| `docker compose down -v` | Remove containers **and data volumes** (fresh database) |
| `docker compose pull` | Get newer images for the tags in the file |
| `docker system df` / `docker system prune` | Disk use / clean unused images and build cache |

Compose v2 is the `docker compose` plugin (space, not hyphen). The file is `compose.yaml`; `docker-compose.yml` still works. The top-level `version:` key is obsolete and only triggers a warning.

## Dev containers

A dev container is a Docker container that holds the **toolchain** (SDKs, CLIs, extensions) for a repo. The spec is `devcontainer.json` from containers.dev. VS Code (Dev Containers extension, `ms-vscode-remote.remote-containers`), JetBrains Rider and GitHub Codespaces all read it. Visual Studio 2026 does not open dev containers (**unverified**; it supports Linux containers for debugging ASP.NET, which is different).

### When it's worth it

| Project | Dev container? |
|---|---|
| ASP.NET Core API, Node service, Discord bot | **Yes**: same SDK versions everywhere, plus services from compose |
| Website (Astro, Next, Vite) | Yes, if more than one machine or contributor |
| Rust or Go CLI that targets Linux | Yes |
| WPF / WinUI / Win32 tray app | **No**: needs Windows and its SDKs; use `global.json` and winget instead |
| Roblox (Rojo, Lune) | Usually no; Studio is Windows/macOS. Rokit already pins tools |
| Tauri | Partly: the Rust and web parts, but the Windows bundle must be built on Windows |

### A devcontainer for .NET 10 plus Node, with compose services

Not run — check before use. Feature IDs and image tags follow the containers.dev registry naming; check current versions.
```jsonc
// .devcontainer/devcontainer.json
{
  "name": "myapp",
  "dockerComposeFile": ["../compose.yaml", "compose.devcontainer.yaml"],
  "service": "workspace",
  "workspaceFolder": "/workspaces/myapp",
  "shutdownAction": "stopCompose",

  "features": {
    "ghcr.io/devcontainers/features/node:1": { "version": "24" },
    "ghcr.io/devcontainers/features/github-cli:1": {}
  },

  "forwardPorts": [5000, 5173, 8025],
  "postCreateCommand": "dotnet restore && npm ci",

  "customizations": {
    "vscode": {
      "extensions": [
        "ms-dotnettools.csdevkit",
        "dbaeumer.vscode-eslint",
        "esbenp.prettier-vscode"
      ]
    }
  },

  "remoteEnv": {
    "ConnectionStrings__Default": "Host=db;Port=5432;Database=app;Username=app;Password=${localEnv:POSTGRES_PASSWORD}"
  }
}
```

Not run — check before use.
```yaml
# .devcontainer/compose.devcontainer.yaml : adds the workspace container next to db/cache/mail
services:
  workspace:
    image: mcr.microsoft.com/devcontainers/dotnet:10.0
    volumes:
      - ..:/workspaces/myapp:cached
    command: sleep infinity
    depends_on:
      db:
        condition: service_healthy
```

For a single-container setup with no services, replace the compose keys with `"image": "mcr.microsoft.com/devcontainers/dotnet:10.0"`.

### Opening it

| Tool | How |
|---|---|
| VS Code | Install Dev Containers extension → Command Palette → "Dev Containers: Reopen in Container". "Clone Repository in Container Volume" keeps the repo in a fast Docker volume |
| Rider | Welcome screen → Remote Development → Dev Containers, or the gutter icon on `devcontainer.json`. Runs a Rider backend in the container (needs more RAM) |
| Codespaces | GitHub repo → Code → Codespaces → create. Same file, runs in the cloud (paid beyond the free monthly hours, **unverified** current quota) |
| CLI | `npm i -g @devcontainers/cli` then `devcontainer up --workspace-folder .` (useful in CI) |

Keep secrets out of `devcontainer.json`: use `${localEnv:VAR}` or a git-ignored `.env`, never a literal key.

## A tiny Dockerfile for a dev-only tool image

Sometimes you want a pinned CLI (an old Node, a migration tool) without installing it on Windows.

Not run — check before use.
```dockerfile
# tools.Dockerfile : pinned migration CLI for local use only
FROM mcr.microsoft.com/dotnet/sdk:10.0
RUN dotnet tool install --global dotnet-ef --version 10.0.*
ENV PATH="$PATH:/root/.dotnet/tools"
WORKDIR /src
ENTRYPOINT ["dotnet", "ef"]
```

Not run — check before use.
```powershell
docker build -f tools.Dockerfile -t myapp-ef .
docker run --rm -v "${PWD}:/src" --network myapp-dev_default myapp-ef database update --connection "Host=db;Database=app;Username=app;Password=YOUR_LOCAL_DEV_PASSWORD"
```

The network name is `<project>_default`; `docker network ls` shows it.

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| "WSL 2 installation is incomplete" or "Virtualization support not detected" | WSL not installed, or VT-x/AMD-V off | `wsl --install`, enable virtualisation in UEFI, reboot |
| `Bind for 127.0.0.1:5432 failed: port is already allocated` | A local Postgres service, another container, or a Hyper-V reserved port range | `netstat -ano \| findstr :5432`; stop the Windows Postgres service; check `netsh int ipv4 show excludedportrange protocol=tcp` and pick another port |
| `exec /entrypoint.sh: no such file or directory` for a script that exists | CRLF line endings from Windows Git | Add `*.sh text eol=lf` to `.gitattributes`, re-checkout ([[Git and GitHub Workflow for a Solo Dev]]) |
| `docker: command not found` inside Ubuntu | WSL integration off for that distro | Docker Desktop → Resources → WSL integration |
| `vmmem` / `VmmemWSL` using most of your RAM | No WSL memory cap | `.wslconfig` `memory=` and `wsl --shutdown` |
| Hot reload doesn't notice changes | Repo on `/mnt/c` | Move the repo into WSL, or set polling (`DOTNET_USE_POLLING_FILE_WATCHER=1`, Vite `server.watch.usePolling`) |
| Postgres: "database files are incompatible with server" | Bumped the image major (17 → 18) on an old volume | `pg_dump` from the old version first, or `docker compose down -v` if the data is disposable |
| App in a container can't reach `localhost:5432` | `localhost` means the container itself | Use the service name (`db`), or `host.docker.internal` for something on Windows |
| Permission denied writing to a bind mount | Container user ID differs from the files' owner | Use the image's non-root user consistently, or a named volume |
| `docker compose` warns that the `version` attribute is obsolete | Old file format | Delete the `version:` line |
| Dev container rebuilds every time | `postCreateCommand` doing heavy installs | Move installs into a Dockerfile layer or a feature so they cache |
| `error during connect: ... open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified` | Docker Desktop isn't running (or still starting) | Start Docker Desktop and wait for "Engine running"; in scripts, loop on `docker info` before `compose up` |
| `Npgsql.NpgsqlException: Failed to connect to 127.0.0.1:5432` right after `compose up -d` | The app started before Postgres was ready | Use `docker compose up -d --wait`, or `depends_on: condition: service_healthy` for containers |
| `password authentication failed for user "app"` after changing `.env` | `POSTGRES_PASSWORD` only applies when the volume is first created | Change it inside Postgres (`ALTER USER app PASSWORD '...'`) or `down -v` if the data is disposable |
| `no matching manifest for windows/amd64` | Docker Desktop switched to Windows containers | Tray icon → "Switch to Linux containers" |

## Worked example

**Goal:** a local stack for the licence server ([[Licence Server and Activation Backend]]): an ASP.NET Core 10 API on Windows talking to Postgres in a container, with EF Core migrations, a one-command reset, and a backup you can restore before risky schema changes. The repo stays on `C:\` because only the services are containerised (see "Where the code lives").

### Step 1: compose file pinned to production

Your host runs Postgres 18, so pin 18 locally even though Postgres 19 came out on 2026-11-19 (see [[SQL as a Language Cheat Sheet]]). Upgrade both together later.

Not run — check before use.

```yaml
# compose.yaml  (licence server, local only)
name: licence-dev
services:
  db:
    image: postgres:18
    environment:
      POSTGRES_USER: licence
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env}
      POSTGRES_DB: licence
    ports: ["127.0.0.1:5432:5432"]
    volumes:
      - pgdata:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U licence -d licence"]
      interval: 3s
      retries: 20
  mail:
    image: axllent/mailpit:latest     # licence-key emails land here
    ports: ["127.0.0.1:8025:8025", "127.0.0.1:1025:1025"]
volumes:
  pgdata:
```

### Step 2: secrets in user-secrets, not appsettings

Not run — check before use.

```powershell
Copy-Item .env.example .env            # then edit: POSTGRES_PASSWORD=YOUR_LOCAL_DEV_PASSWORD
cd src/Licence.Api
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:Licence" "Host=localhost;Port=5432;Database=licence;Username=licence;Password=YOUR_LOCAL_DEV_PASSWORD"
dotnet user-secrets set "Smtp:Host" "localhost"; dotnet user-secrets set "Smtp:Port" "1025"
```

### Step 3: one script to start, migrate and seed

Not run — check before use.

```powershell
# build/dev-up.ps1   usage: pwsh build/dev-up.ps1 [-Reset]
#requires -Version 7.4
[CmdletBinding(SupportsShouldProcess)]
param([switch]$Reset)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Set-Location (Split-Path $PSScriptRoot -Parent)

# 1. Docker running?
$tries = 0
while ($true) {
    docker info *> $null
    if ($LASTEXITCODE -eq 0) { break }
    if (++$tries -gt 30) { throw 'Docker engine not reachable. Start Docker Desktop.' }
    Start-Sleep 2
}

# 2. Optional wipe (asks first because it deletes data)
if ($Reset -and $PSCmdlet.ShouldProcess('licence-dev volumes', 'Delete all local data')) {
    docker compose down -v
}

# 3. Start and wait for healthchecks
docker compose up -d --wait

# 4. Schema via EF Core migrations (dotnet-ef pinned as a local tool in .config/dotnet-tools.json)
dotnet tool restore
dotnet ef database update --project src/Licence.Data --startup-project src/Licence.Api

# 5. Seed test products and a test key (idempotent SQL)
Get-Content db/seed.sql -Raw | docker compose exec -T db psql -U licence -d licence -v ON_ERROR_STOP=1

Write-Host 'API: dotnet run --project src/Licence.Api   Mail UI: http://localhost:8025' -ForegroundColor Green
```

`-T` on `docker compose exec` turns off the pseudo-terminal so piped stdin works; without it you get `the input device is not a TTY`. `ON_ERROR_STOP=1` makes `psql` exit non-zero on the first SQL error, which the native-error preference then turns into a thrown error.

Not run — check before use.

```sql
-- db/seed.sql  (safe to run twice)
INSERT INTO products (id, name, max_activations)
VALUES ('snip-pro', 'ScreenSnip Pro', 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO licence_keys (key_hash, product_id, email)
VALUES ('TEST_KEY_HASH_PLACEHOLDER', 'snip-pro', 'test@example.invalid')
ON CONFLICT (key_hash) DO NOTHING;
```

### Step 4: back up before a risky migration

Not run — check before use.

```powershell
New-Item -ItemType Directory -Force backups | Out-Null
$file = "backups/licence-{0:yyyyMMdd-HHmm}.dump" -f (Get-Date)
docker compose exec -T db pg_dump -U licence -d licence -Fc > $file      # custom format, compressed
# restore into a fresh database:
docker compose exec -T db pg_restore -U licence -d licence --clean --if-exists < $file
```

PowerShell 7.4+ pipes native byte streams through `>` and `<` without re-encoding them; on Windows PowerShell 5.1 the dump gets corrupted as UTF-16 text. If in doubt, write inside the container (`pg_dump -f /tmp/x.dump`) and `docker compose cp db:/tmp/x.dump backups/`.

### Step 5: the same database in tests

Integration tests shouldn't share your dev volume. Use Testcontainers to start a throwaway `postgres:18` per test run ([[Integration Tests with SQLite and Testcontainers]]), and run the same migrations against it, so a test can never wipe the data you seeded by hand.

### Step 6: CI parity

On GitHub Actions `ubuntu-latest`, Docker is already there, so `docker compose up -d --wait` works as-is for an integration-test job. On `windows-latest` the runner's Docker runs Windows containers only, so put database tests on Ubuntu and keep the WPF/tray build on Windows ([[Test Runners per Language Compared]]).

## What great looks like

A repo's local container setup is production-grade when all of these hold:

- [ ] A new contributor runs **one command** (`docker compose up -d --wait`, or "Reopen in Container") and gets working services with no manual steps beyond copying `.env.example` to `.env`.
- [ ] Every service has a **pinned major tag** matching production, a **healthcheck**, and a **named volume** for data. Stateless tools (Mailpit, Adminer) may float.
- [ ] All published ports are bound to **`127.0.0.1`**. Nothing listens on the LAN by accident.
- [ ] `depends_on` uses **`condition: service_healthy`** so the app never races the database.
- [ ] No secrets in `compose.yaml`, `Dockerfile` or `devcontainer.json`. Values come from `.env` (git-ignored) or the host's secret store.
- [ ] The **same images** run in CI (service containers or Testcontainers) as on the dev box.
- [ ] Containers run as a **non-root user** where the image allows it, and dev images never end up in production registries.
- [ ] A `README` section lists the ports, how to reset data (with the warning that it deletes it), and how to attach a debugger.
- [ ] `docker compose config` runs clean (no warnings about obsolete keys or missing variables).

## Idiomatic vs AI-typical compose files

AI assistants often reproduce compose files from 2018–2021 tutorials. Current Compose v2 style:

| AI-typical | Idiomatic now | Why |
|---|---|---|
| `version: "3.8"` at the top | Omit it | The `version` key is obsolete in the Compose Specification; Compose v2 warns about it |
| `docker-compose up` (hyphen) | `docker compose up` | Compose v1 (Python) is end-of-life; v2 is a Docker CLI plugin |
| `docker-compose.yml` | `compose.yaml` | Preferred file name (both still work) |
| `ports: ["5432:5432"]` | `ports: ["127.0.0.1:5432:5432"]` | Don't expose databases to the LAN |
| `depends_on: [db]` | `depends_on: { db: { condition: service_healthy } }` | Plain `depends_on` only orders start-up; it doesn't wait for readiness |
| `image: postgres` / `:latest` | `image: postgres:18` | A pull can jump a major and break the data folder |
| `links:` | Default network + service names | `links` is legacy |
| Bind-mounting `node_modules` from Windows | Named volume for `node_modules`, or a dev container | Native modules built on Windows don't run in Linux and the mount is slow |
| `sleep 10 && npm start` in `command` | Healthchecks + `--wait` | Sleeps are flaky on slow machines |
| `restart: always` on dev services | `restart: unless-stopped` or nothing | `always` restarts things you deliberately stopped |
| Rebuilding the image on every code change | `docker compose watch` (`develop.watch` rules) or a bind mount | Watch syncs files and only rebuilds when the lockfile changes |

## Common AI mistakes with containers

| Mistake | Symptom | Fix |
|---|---|---|
| App container connects to `localhost:5432` | `ECONNREFUSED` / `Connection refused` | Use the service name (`db:5432`) inside the compose network |
| App on Windows connects to `db:5432` | Host name not found | From the host, it's `localhost:5432` (the published port) |
| Healthcheck uses a tool not in the image (`curl` in a slim image) | Service stuck `unhealthy` | Use the image's own tool (`pg_isready`, `valkey-cli ping`) or `wget -q --spider` if present |
| `.env` values quoted like shell (`PASSWORD="abc"`) | Quotes end up in the value in some tools | Compose handles quotes, but other readers may not; keep values unquoted and simple |
| `$` in a password breaks interpolation | Variable substituted or warning shown | Escape as `$$` in `compose.yaml`, or avoid `$` in generated dev passwords |
| CRLF line endings in `entrypoint.sh` | `/bin/sh^M: bad interpreter` or `no such file or directory` | `.gitattributes`: `*.sh text eol=lf` |
| Giving the dev container `--privileged` "to fix permissions" | Works, but the container can do anything to the VM | Fix the UID mismatch (`remoteUser`, `updateRemoteUserUID`) instead |
| Suggesting Windows containers for Postgres | Image not found / huge images | Linux containers via WSL2 |

## Second worked example - a web SaaS repo with Compose Watch and a debuggable API

**Goal:** a TypeScript SaaS (Vite frontend on the host, Node 26 API and Postgres/Valkey in containers) where saving a file restarts the API in under two seconds, the debugger attaches from VS Code, and nothing leaks onto the LAN. This rotates away from the .NET licence-server example above. Hosting the same images is covered in [[Deploying Backends Docker PaaS and VPS]].

Not run — check before use.

```yaml
# compose.yaml
name: saas-dev
services:
  api:
    build: { context: ., dockerfile: api.Dockerfile, target: dev }
    env_file: .env
    environment:
      DATABASE_URL: postgres://app:${POSTGRES_PASSWORD}@db:5432/app
      REDIS_URL: redis://cache:6379
    ports:
      - "127.0.0.1:3000:3000"   # API
      - "127.0.0.1:9229:9229"   # Node inspector, local only
    depends_on:
      db: { condition: service_healthy }
      cache: { condition: service_healthy }
    develop:
      watch:
        - action: sync+restart        # copy changed source, restart the process
          path: ./api/src
          target: /app/src
        - action: rebuild             # lockfile change = new image
          path: ./api/pnpm-lock.yaml

  db:
    image: postgres:18
    environment:
      POSTGRES_USER: app
      POSTGRES_DB: app
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    ports: ["127.0.0.1:5432:5432"]
    volumes: [pgdata:/var/lib/postgresql]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 2s
      retries: 30

  cache:
    image: valkey/valkey:8
    ports: ["127.0.0.1:6379:6379"]
    healthcheck:
      test: ["CMD", "valkey-cli", "ping"]
      interval: 2s
      retries: 30

volumes:
  pgdata:
```

```dockerfile
# api.Dockerfile — one file, dev and prod targets
FROM node:26-slim AS base
WORKDIR /app
RUN npm i -g pnpm@12
COPY api/package.json api/pnpm-lock.yaml ./

FROM base AS dev
RUN pnpm install --frozen-lockfile
COPY api/src ./src
# 0.0.0.0 is needed INSIDE the container; the compose port binding keeps it local
CMD ["node", "--inspect=0.0.0.0:9229", "src/main.ts"]

FROM base AS prod
RUN pnpm install --frozen-lockfile --prod
COPY api/src ./src
USER node
CMD ["node", "src/main.ts"]
```

```jsonc
// .vscode/launch.json — attach to the containerised API
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "attach",
      "name": "Attach to API container",
      "address": "127.0.0.1",
      "port": 9229,
      "localRoot": "${workspaceFolder}/api/src",
      "remoteRoot": "/app/src",
      "restart": true          // re-attach after each watch restart
    }
  ]
}
```

Daily loop:

```powershell
Copy-Item .env.example .env        # once; fill POSTGRES_PASSWORD with a random dev value
docker compose up -d --wait db cache
docker compose watch api           # foreground; Ctrl+C stops watching, not the services
pnpm --dir web dev                 # Vite on the host, proxying /api to 127.0.0.1:3000
```

Why it's built this way:

- `--inspect=0.0.0.0` inside the container is safe only because the published port is `127.0.0.1:9229`. Never publish the inspector port on all interfaces: anyone who reaches it can run code in the process.
- `sync+restart` beats a bind mount on Windows: files are copied into the Linux filesystem, so the API reads them at native speed and file watchers inside the container work. The `develop.watch` key and `sync+restart` action need a recent Compose v2 (2.32+ for `sync+restart` per memory — **unverified**).
- Postgres 18 images mount the volume at `/var/lib/postgresql` (not `/var/lib/postgresql/data` as in older tutorials) — re-check the image page; mixing the two paths silently creates an empty database.
- The `prod` target shares the lockfile and base image, so "works in dev, breaks in prod" is limited to environment differences.

## Pitfalls

- **Exposing databases on `0.0.0.0`.** Default `"5432:5432"` listens on every interface. Always prefix `127.0.0.1:`.
- **Committing `.env`.** Commit `.env.example` with placeholders instead. Never real keys in compose files.
- **Using `latest` tags for databases.** A `pull` can jump a major and break the data volume. Pin `postgres:18`, not `postgres:latest`.
- **Treating `down -v` as harmless.** It deletes the data volume.
- **Different database versions locally and in production.** Pin the same major as your host.
- **Dev containers for Windows desktop apps.** They can't build WPF/WinUI. Use them for the backend half only.
- **Forgetting the licence** if you later work at or sell to a larger company that installs Docker Desktop. The threshold is about the organisation using it.
- **Publishing the Node or .NET debugger port on `0.0.0.0`.** A debugger port is remote code execution. Bind it to `127.0.0.1` on the host.
- **Keeping the obsolete `version:` key and Compose v1 commands** from old tutorials. Remove `version:` and use `docker compose`.
- **Plain `depends_on`.** It doesn't wait for the database to be ready; use `condition: service_healthy`.
- **Bind-mounting a Windows `node_modules` into a Linux container.** Native binaries won't load. Install inside the image or a named volume.

## Checklist

- [ ] Container runtime installed, WSL2 at version 2, memory capped
- [ ] `compose.yaml` with pinned image majors, healthchecks, named volumes, `127.0.0.1` ports
- [ ] `.env` git-ignored, `.env.example` committed
- [ ] `.gitattributes` forces LF for `*.sh` and Dockerfiles
- [ ] App connection strings in user-secrets or `.env`, not committed config
- [ ] Optional `.devcontainer/` for backend/web repos, tested with "Reopen in Container"
- [ ] README says `docker compose up -d --wait` is step one
- [ ] A `dev-up` script that waits for Docker, applies migrations and seeds idempotently
- [ ] A `pg_dump` backup step before any migration you can't easily undo

## FAQ

**Do I need Docker at all for a desktop app?**
Not for the app itself. WPF, WinUI and tray apps build and run on Windows directly. Docker earns its place when the app has a backend (licence server, sync, Discord bot) that needs Postgres, Valkey or a mail catcher locally.

**Is Docker Desktop free for me?**
If you're a solo developer or small studio (sole trader, sole proprietor or freelancer, in any country) selling small apps, yes: the free tier covers organisations under 250 employees **and** under $10 million revenue. Re-check the pricing FAQ if you join or sell to a bigger company, because the rule is about the organisation running it.

**Docker Desktop, Podman or Docker in WSL?**
Docker Desktop if you want the least friction with compose, dev containers, Rider and Testcontainers. Docker Engine inside WSL2 Ubuntu if you want no GUI and no licence question. Podman when you specifically want rootless and daemonless, accepting some edge cases.

**Why can't my API container reach the database on `localhost`?**
Inside a container, `localhost` is that container. Use the compose service name (`db`) between containers, and `host.docker.internal` to reach something running on Windows.

**How do I get a clean database?**
`docker compose down -v` deletes the named volumes, then `up -d --wait` and re-run migrations and seed. That deletes all local data, so take a `pg_dump` first if anything matters.

**Should a Roblox or Rojo project use a dev container?**
Usually no. Studio only runs on Windows and macOS, and Rokit already pins Rojo, Lune and StyLua versions per repo. A container only helps for a Lune or Node tool that runs in CI on Linux.

**Can Claude Code or another agent work inside a dev container?**
Yes, and it's a good sandbox: the agent only sees the mounted repo and the tools in the image. Keep secrets out of the image and `devcontainer.json`, and still review what it changes. See [[AI Coding Assistant Workflow]].

**What image tags should I pin?**
The same major as production (`postgres:18`, `valkey/valkey:8`). Avoid `latest` for anything with a data volume. Tools without data, such as Mailpit or Adminer, can float.
**Compose Watch or a bind mount?**
Watch (`docker compose watch`) for code on the Windows filesystem: it syncs only changed files into the container's Linux filesystem and can rebuild when the lockfile changes. A bind mount is fine when the repo already lives inside WSL2 or a dev container.

**How do I debug code running in a container?**
Start the runtime with its debugger listening inside the container (`node --inspect=0.0.0.0:9229`, `dotnet` via the VS/Rider container tools, `debugpy --listen 0.0.0.0:5678`), publish the port on `127.0.0.1` only, and attach from the IDE with a path mapping. See [[Debugging Techniques]].

**What does `docker compose config` give me?**
The fully resolved file after variable substitution and merging overrides. Run it when a value isn't what you expect, and in CI to catch syntax errors early. It prints secrets from `.env`, so don't paste its output publicly.

## Unverified / changes fast

- Docker Desktop pricing tiers and current version; the licence thresholds were confirmed only from the pricing FAQ via search.
- Podman Desktop and Rancher Desktop compatibility gaps in late 2026.
- `.wslconfig` key names under `[experimental]`.
- Postgres 18 image volume path change (`/var/lib/postgresql`); check the image's Docker Hub page.
- Visual Studio 2026 dev-container support; Codespaces free quota; Aspire's current version.
- Image tags (`postgres:18`, `valkey/valkey:8`, `mcr.microsoft.com/devcontainers/dotnet:10.0`).
- Whether GitHub's `windows-latest` runners can run Linux containers (they couldn't when last checked from knowledge; **unverified** for late 2026).
- PowerShell 7.4+ byte-stream redirection for `pg_dump` output is from the 7.4 release notes as remembered (**unverified** on 7.6).
- Added 2026-12-01: the minimum Compose version for `develop.watch` `sync+restart`, and the exact Compose v2 warning text for the obsolete `version` key (**unverified**). VS Code `restart: true` re-attach behaviour with watch restarts is from memory.

## Real-world references

- [[Template - ASP.NET Core API]]: a backend template that pairs with the compose file and `dev-up` script in the worked example.
- [[Licence Server and Activation Backend]]: the schema and endpoints the worked example seeds.
- [[Reference Repos - Backends and APIs]]: real backends with `compose.yaml` and dev containers to compare against.
- [[Official Documentation Directory]]: DevOps and data-store sections link the Docker, Postgres and WSL docs.
- [[Errors and Fixes - .NET Build and Runtime]]: Npgsql and EF Core errors you hit once the database is up.
- [[Dependency and Supply-Chain Hygiene]]: why pinned image tags and trusted publishers matter.
- Docker docs (Compose, Desktop, WSL backend): https://docs.docker.com
- Dev Container specification and features: https://containers.dev

## Sources

- https://www.docker.com/pricing/faq — free tier needs fewer than 250 employees and under $10M revenue; contractors and subsidiaries (search result 2026-11)
- https://docs.docker.com/subscription/desktop-license/ — Docker Desktop licence agreement (search result 2026-11)
- https://containers.dev — devcontainer.json spec and features registry (from knowledge, **unverified** this month)
- https://learn.microsoft.com/windows/wsl/wsl-config — `.wslconfig` settings (from knowledge, **unverified** this month)
- https://hub.docker.com/_/postgres — official Postgres image, env vars and init scripts (from knowledge)
- https://docs.docker.com/compose/ — Compose v2 commands and `compose.yaml` (from knowledge)
- https://docs.docker.com/compose/how-tos/file-watch/ — Compose Watch `develop.watch` actions (doc home, not re-fetched 2026-12-01)
- https://docs.docker.com/reference/compose-file/version-and-name/ — `version` is obsolete in the Compose Specification (doc home, not re-fetched 2026-12-01)
- https://nodejs.org/en/learn/getting-started/debugging — inspector security warning about binding to public addresses (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Deploying Backends Docker PaaS and VPS]]
- [[Integration Tests with SQLite and Testcontainers]]
- [[SQL as a Language Cheat Sheet]]
- [[Databases SQL Engines and NoSQL]]
- [[Choosing a Backend as a Solo Dev]]
- [[Editors and IDE Setup]]
- [[Terminal and PowerShell Productivity]]
- [[Test Runners per Language Compared]]
- [[ASP.NET Core Minimal API Zero to Deployed]]
- [[Debugging Techniques]]
- [[JavaScript Runtimes - Node, Bun and Deno]]
