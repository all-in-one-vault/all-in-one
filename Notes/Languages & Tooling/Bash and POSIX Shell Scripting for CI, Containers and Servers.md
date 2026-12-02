---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [languages, tooling, bash, shell, posix, ci, docker, linux, shellcheck]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Writing shell scripts that survive production: when bash is the right tool (CI steps, Docker entrypoints, VPS deploys, git hooks, installers) and when to switch to Python, Go or PowerShell; a strict-mode template, quoting and word-splitting rules, arrays, traps and cleanup, safe temp files, argument parsing, retries, locking, logging, POSIX sh vs bash vs zsh differences, Windows Git Bash/WSL traps, ShellCheck and shfmt, bats tests, plus complete entrypoint, deploy and backup scripts."
use-when: ["writing a CI step, Docker entrypoint, deploy script or git hook in bash", "a shell script works locally but fails in CI, Alpine or on macOS", "reviewing an AI-written shell script before running it on a server", "deciding whether a script should be bash, PowerShell, Python or Go", "setting up ShellCheck, shfmt and tests for shell scripts"]
stack: [bash, sh, posix, zsh, docker, github-actions, linux, shellcheck, shfmt, bats]
level: intermediate
---

# Bash and POSIX Shell Scripting for CI, Containers and Servers

> [!summary] TL;DR
> - **Use bash for glue** (≤ ~150 lines): CI steps, Docker entrypoints, deploy/backup scripts on a Linux VPS, git hooks, install one-liners. **Switch to Python, Go or PowerShell** when you need data structures, JSON beyond `jq`, error handling across many steps, Windows support, or tests of real logic. See [[Python for Tools and Automation]] and [[Terminal and PowerShell Productivity]].
> - **Start every bash script with** `#!/usr/bin/env bash` + `set -Eeuo pipefail` + `IFS=$'\n\t'` (optional) + a `trap` for errors and cleanup. Know the holes: `set -e` is ignored inside `if`/`&&`/`||` conditions and functions called from them, and command substitutions in `local x=$(...)` hide failures.
> - **Quote every expansion** (`"$var"`, `"${arr[@]}"`, `"$(cmd)"`). Unquoted variables split on spaces and expand globs: the single biggest source of shell bugs, and of `rm -rf` disasters.
> - **`#!/bin/sh` means POSIX sh** (dash on Debian/Ubuntu, BusyBox ash on Alpine): no arrays, no `[[ ]]`, no `pipefail` on older shells, no `local` guaranteed. Write bash scripts for bash, and only claim `sh` if you test with dash.
> - **ShellCheck 0.11 + shfmt 3.13 in CI**, `bats-core` for tests of non-trivial scripts. Never pipe an unknown script from the internet into a shell on a server.

## Use this note when

- Writing or reviewing `entrypoint.sh`, `deploy.sh`, `backup.sh`, `.github/workflows/*.yml` `run:` blocks, `pre-commit`/`pre-push` hooks, `install.sh` for a CLI.
- A script fails only in CI ("works on my Mac"), only in Alpine, or only when a filename has a space.
- **Read instead:** [[Terminal and PowerShell Productivity]] for Windows scripting and the bash-to-PowerShell table, [[Docker and Dev Containers for Local Development]] for container setup, [[Deploying Backends Docker PaaS and VPS]] for the deploy strategy itself, [[Regex and Text Processing Cheat Sheet]] for grep/sed/awk patterns, [[Task Runners and Toolchain Pinning - mise, just, Task and Make]] for where to put project commands.

## Bash or something else?

| Task | Best tool | Why |
|---|---|---|
| Run 3–10 commands in order with env vars (CI step, build wrapper) | bash | Native, zero install |
| Docker `ENTRYPOINT` that waits for DB, runs migrations, `exec`s the app | bash or POSIX sh (Alpine) | Must be tiny and in the image |
| Deploy to a Linux VPS over SSH | bash (+ rsync, ssh) | Ubiquitous on servers |
| Nightly Postgres backup + upload + prune | bash with a systemd timer | Simple pipeline of CLIs |
| Git hooks | bash (or a hook manager like lefthook/pre-commit) | Git runs them via sh on all OSes (Git for Windows ships bash) |
| Parse JSON from APIs, branch on fields, retry with state | Python or Go | `jq` gets unreadable fast |
| Anything run by Windows users | PowerShell 7 or a compiled CLI | Bash on Windows is a second-class citizen |
| Release scripts with hashing, manifests, tests | Python (`uv run`) or C# file-based app | Testable, cross-platform ([[Python for Tools and Automation]]) |
| CLI you distribute | Go/Rust/C# | Single binary ([[CLI Tools Build Guide]]) |
| > 150 lines, functions calling functions, associative arrays everywhere | Rewrite | Bash maintenance cost grows superlinearly |

## Which shell is running?

| Shell | Where you meet it | Arrays | `[[ ]]` | `pipefail` | `local` | Notes |
|---|---|---|---|---|---|---|
| **bash 5.x** | Most Linux distros, Git Bash, GitHub Actions `shell: bash` | Yes (+ associative in 4+) | Yes | Yes | Yes | Bash 5.3 released 2025-07 (**check** distro versions) |
| **bash 3.2** | macOS `/bin/bash` (Apple ships old GPLv2 bash) | Indexed only | Yes | Yes | Yes | No associative arrays, no `${var,,}`, no `mapfile`; install bash 5 via Homebrew or avoid 4+ features |
| **zsh** | macOS default interactive shell | Yes (1-based!) | Yes | Yes | Yes | Do not write scripts assuming zsh unless shebang says so |
| **dash** | `/bin/sh` on Debian/Ubuntu | No | No | Yes in dash ≥ 0.5.11 (**check**) | Yes (not POSIX) | Fast, strict |
| **BusyBox ash** | Alpine images, embedded | No | Partial | Yes | Yes | Alpine has no bash unless `apk add bash` |
| **POSIX sh spec** | Portability target | No | No | Added in POSIX 2024 (**check**) | No | Lowest common denominator |

GitHub Actions: `run:` uses `bash -e {0}` on Linux/macOS by default; with `shell: bash` explicitly it uses `bash --noprofile --norc -eo pipefail {0}`. On Windows runners the default is PowerShell (`pwsh`). Set `defaults.run.shell: bash` at the workflow level for consistency (behaviour from memory; **check** current docs).

## The strict-mode template

Not run — check before use. Copy this as the start of every bash script.

```bash
#!/usr/bin/env bash
# Not run — check before use.
# deploy.sh — one-line description of what this does.
set -Eeuo pipefail        # E: ERR trap inherited by functions; e: exit on error; u: unset vars are errors; pipefail: pipelines fail if any stage fails
shopt -s inherit_errexit 2>/dev/null || true   # bash ≥ 4.4: command substitutions inherit set -e
IFS=$'\n\t'               # optional: split only on newlines/tabs (safer for filenames with spaces)

readonly SCRIPT_NAME="${0##*/}"
readonly SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

log()  { printf '%s [%s] %s\n' "$(date -u +%FT%TZ)" "$SCRIPT_NAME" "$*" >&2; }
die()  { log "ERROR: $*"; exit 1; }

on_error() {
  local exit_code=$? line=$1
  log "failed at line ${line}: '${BASH_COMMAND}' exited with ${exit_code}"
  exit "$exit_code"
}
trap 'on_error $LINENO' ERR

TMP_DIR="$(mktemp -d)"
cleanup() { rm -rf -- "$TMP_DIR"; }
trap cleanup EXIT

usage() {
  cat <<EOF
Usage: $SCRIPT_NAME [-n] [-e ENV] <version>
  -n        dry run (print actions, change nothing)
  -e ENV    target environment (staging|production), default: staging
  -h        show help
EOF
}

DRY_RUN=0
ENVIRONMENT=staging
while getopts ':ne:h' opt; do
  case "$opt" in
    n) DRY_RUN=1 ;;
    e) ENVIRONMENT=$OPTARG ;;
    h) usage; exit 0 ;;
    :) die "option -$OPTARG needs a value" ;;
    \?) die "unknown option -$OPTARG (see -h)" ;;
  esac
done
shift $((OPTIND - 1))
[[ $# -eq 1 ]] || { usage; exit 2; }
VERSION=$1

case "$ENVIRONMENT" in staging|production) ;; *) die "bad environment: $ENVIRONMENT" ;; esac
[[ $VERSION =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "version must look like 1.2.3"

run() {  # run a command, or print it in dry-run mode
  if (( DRY_RUN )); then printf 'DRY: %q ' "$@"; printf '\n'; else "$@"; fi
}

main() {
  log "deploying $VERSION to $ENVIRONMENT"
  run echo "work goes here"
}

main "$@"
```

Why each piece:

| Piece | Prevents |
|---|---|
| `#!/usr/bin/env bash` | Running under `sh` by accident; finds Homebrew bash on macOS |
| `set -e` | Continuing after a failed command |
| `set -u` | Typos in variable names silently expanding to empty (`rm -rf "$PREFX/"*`) |
| `set -o pipefail` | `curl ... \| tar x` succeeding when curl failed |
| `set -E` + `trap ERR` | Silent exits with no clue which line failed |
| `inherit_errexit` | `x=$(failing_cmd)` continuing |
| `trap cleanup EXIT` | Leftover temp files and half-states |
| `mktemp -d` | Predictable `/tmp/foo` races and symlink attacks |
| `main "$@"` at the bottom | Running half a file if the download was truncated |
| Explicit argument validation | Garbage reaching `rm`, `ssh` or SQL |

### The `set -e` holes you must know

```bash
# Not run — check before use. Each line below does NOT stop the script on failure.
if grep -q foo missing.txt; then :; fi        # conditions are exempt (intended)
false && echo hi                              # left side of && is exempt
f() { false; echo "still running"; }; f || true   # set -e is disabled inside f because f is in a || context
local out=$(false)                            # 'local' returns 0, masking the failure
out=$(false); echo "$out"                     # OK: this one DOES stop (assignment returns the cmd status)
cmd | tee log.txt                             # without pipefail, status is tee's
```

Rules: declare then assign (`local out; out=$(cmd)`), never call important functions in `if f; then`, and check critical commands explicitly (`cmd || die "cmd failed"`).

## Quoting and word splitting

| Write | Not | Why |
|---|---|---|
| `"$file"` | `$file` | Spaces split it into several args; `*` expands as a glob |
| `"${files[@]}"` | `${files[*]}` or `$files` | Keeps each element as one argument |
| `"$(command)"` | `$(command)` / backticks | Same splitting issue; backticks nest badly |
| `rm -rf -- "${dir:?}/"*` | `rm -rf $dir/*` | `:?` aborts if empty/unset → never `rm -rf /*` |
| `printf '%s\n' "$x"` | `echo $x` | `echo` mangles `-n`, `-e`, backslashes; printf is predictable |
| `[[ $a == "$b" ]]` | `[ $a == $b ]` | Unquoted RHS in `[[ ]]` is a pattern; `[ ]` with empty vars errors |
| `while IFS= read -r line; do ...; done < file` | `for line in $(cat file)` | Preserves whitespace and backslashes; reads lines not words |
| `find . -name '*.log' -print0 \| xargs -0 rm --` | `rm $(find . -name *.log)` | Handles any filename |
| `cmd -- "$user_input"` | `cmd $user_input` | `--` stops option parsing (input starting with `-`) |

### Arrays (bash only)

```bash
# Not run — check before use.
args=(--fail --silent --show-error --location)
[[ -n ${TOKEN:-} ]] && args+=(--header "Authorization: Bearer ${TOKEN}")
curl "${args[@]}" "$url" -o "$TMP_DIR/out.json"

mapfile -t services < <(docker compose config --services)   # bash 4+; not on macOS /bin/bash 3.2
for s in "${services[@]}"; do log "service: $s"; done

declare -A ports=([web]=8080 [api]=5000)                     # associative arrays: bash 4+
for name in "${!ports[@]}"; do printf '%s -> %s\n' "$name" "${ports[$name]}"; done
```

Building command lines as arrays is how you pass optional flags safely. Never build a command as a string and `eval` it.

## Parameter expansion cheat sheet

| Expansion | Result |
|---|---|
| `${var:-default}` | `default` if unset or empty |
| `${var:=default}` | Same, and assigns |
| `${var:?message}` | Exit with message if unset or empty |
| `${var#prefix}` / `${var##*/}` | Strip shortest/longest prefix (`##*/` = basename) |
| `${var%suffix}` / `${var%/*}` | Strip shortest/longest suffix (`%/*` = dirname) |
| `${var/old/new}` / `${var//old/new}` | Replace first / all |
| `${#var}` | Length |
| `${var:0:7}` | Substring (e.g. short git SHA) |
| `${var,,}` / `${var^^}` | Lower/upper case (bash 4+) |
| `$(( a + b ))` | Integer arithmetic |

## Common recipes

### Retry with backoff

```bash
# Not run — check before use.
retry() {  # retry <attempts> <command...>
  local attempts=$1; shift
  local n=1 delay=2
  until "$@"; do
    if (( n >= attempts )); then log "giving up after $n attempts: $*"; return 1; fi
    log "attempt $n failed; retrying in ${delay}s: $*"
    sleep "$delay"
    (( n++ )); (( delay = delay * 2 > 60 ? 60 : delay * 2 ))
  done
}
retry 5 curl --fail --silent --show-error "https://example.com/health"
```

### Wait for a TCP port or HTTP health check

```bash
# Not run — check before use.
wait_for_http() {  # wait_for_http <url> <timeout_seconds>
  local url=$1 timeout=$2 start=$SECONDS
  until curl --fail --silent --max-time 2 -o /dev/null "$url"; do
    (( SECONDS - start >= timeout )) && { log "timeout waiting for $url"; return 1; }
    sleep 1
  done
}
```

### Single-instance lock (cron jobs, timers)

```bash
# Not run — check before use. Linux: flock from util-linux.
exec 9>"/var/lock/${SCRIPT_NAME}.lock"
flock -n 9 || { log "another run is in progress; exiting"; exit 0; }
```

### Atomic file writes

```bash
# Not run — check before use. Write to a temp file in the SAME directory, then rename (atomic on one filesystem).
tmp="$(mktemp "${target}.XXXXXX")"
generate_config > "$tmp"
chmod 0640 "$tmp"
mv -f -- "$tmp" "$target"
```

### Reading secrets safely

```bash
# Not run — check before use.
# Prefer env vars injected by the CI/secret manager, or files with 0600 permissions.
: "${DATABASE_URL:?DATABASE_URL must be set}"
set +x                                   # never trace commands that contain secrets
DB_PASSWORD="$(< /run/secrets/db_password)"   # Docker/Compose secrets file
# Never: echo "$DB_PASSWORD", curl -u user:$PASS on a shared box (visible in ps), secrets in URLs.
```

### JSON with jq

```bash
# Not run — check before use.
version="$(jq -r '.version' package.json)"
jq -n --arg v "$version" --arg sha "$GITHUB_SHA" '{version: $v, commit: $sha}' > "$TMP_DIR/build-info.json"
# Always build JSON with jq --arg, never by string concatenation (quotes in values break it).
```

## Complete script: Docker entrypoint (POSIX sh, Alpine-safe)

Not run — check before use. Runs migrations once, then `exec`s the app so it is PID 1 and receives SIGTERM.

```sh
#!/bin/sh
# Not run — check before use. docker/entrypoint.sh — POSIX sh (works on BusyBox ash and dash).
set -eu
# pipefail is not guaranteed in all sh implementations; this script avoids pipelines where it matters.

log() { printf '%s [entrypoint] %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*" >&2; }

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${APP_PORT:=8080}"
: "${RUN_MIGRATIONS:=true}"

wait_for_db() {
  i=0
  until /app/healthcheck db >/dev/null 2>&1; do
    i=$((i + 1))
    if [ "$i" -ge 60 ]; then log "database not reachable after 60s"; exit 1; fi
    sleep 1
  done
}

if [ "$RUN_MIGRATIONS" = "true" ]; then
  log "waiting for database"
  wait_for_db
  log "running migrations"
  /app/migrate up
fi

# If the container was started with arguments (e.g. "sh" for debugging), run those instead.
if [ "$#" -gt 0 ]; then
  exec "$@"
fi

log "starting app on port $APP_PORT"
exec /app/server --port "$APP_PORT"
```

```dockerfile
# Not run — check before use.
COPY --chmod=0755 docker/entrypoint.sh /usr/local/bin/entrypoint.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
```

Key points: `exec` replaces the shell so signals reach the app (graceful shutdown, see [[JavaScript Runtimes - Node, Bun and Deno]]); exec-form `ENTRYPOINT` (JSON array), not shell form; `COPY --chmod` avoids "permission denied" when the repo was cloned on Windows; save the file with LF endings (`.gitattributes`: `*.sh text eol=lf`) or Linux reports `/bin/sh^M: bad interpreter`. With several replicas, run migrations as a separate one-off job rather than in every container.

## Complete script: zero-downtime-ish deploy to a VPS

Not run — check before use. Release-directory layout with a `current` symlink; rollback is a symlink flip.

```bash
#!/usr/bin/env bash
# Not run — check before use. deploy.sh <version> — deploys a prebuilt tarball to a single VPS.
set -Eeuo pipefail
shopt -s inherit_errexit 2>/dev/null || true

readonly HOST="${DEPLOY_HOST:?set DEPLOY_HOST (e.g. deploy@203.0.113.10)}"
readonly APP_DIR="/srv/myapp"
readonly KEEP=5
readonly VERSION="${1:?usage: deploy.sh <version>}"
readonly ARTIFACT="dist/myapp-${VERSION}-linux-x64.tar.gz"

log() { printf '%s %s\n' "$(date -u +%T)" "$*" >&2; }
trap 'log "deploy FAILED at line $LINENO"' ERR

[[ -f $ARTIFACT ]] || { log "missing $ARTIFACT"; exit 1; }
sha256sum "$ARTIFACT" > "$ARTIFACT.sha256"

log "uploading $ARTIFACT"
rsync --archive --compress --partial "$ARTIFACT" "$ARTIFACT.sha256" "$HOST:$APP_DIR/incoming/"

log "activating release $VERSION"
# Remote script: quoted heredoc ('EOF') so nothing expands locally; values passed as positional args.
ssh "$HOST" bash -s -- "$APP_DIR" "$VERSION" "$KEEP" <<'EOF'
set -Eeuo pipefail
app_dir=$1 version=$2 keep=$3
release="$app_dir/releases/$version"
cd "$app_dir/incoming"
sha256sum --check --quiet "myapp-$version-linux-x64.tar.gz.sha256"
mkdir -p "$release"
tar -xzf "myapp-$version-linux-x64.tar.gz" -C "$release"
ln -sfn "$app_dir/shared/.env" "$release/.env"

previous="$(readlink -f "$app_dir/current" || true)"
ln -sfn "$release" "$app_dir/current.new" && mv -Tf "$app_dir/current.new" "$app_dir/current"   # atomic swap
sudo systemctl restart myapp.service

for i in $(seq 1 30); do
  if curl --fail --silent --max-time 2 http://127.0.0.1:8080/healthz >/dev/null; then
    echo "healthy"; break
  fi
  if [ "$i" -eq 30 ]; then
    echo "unhealthy: rolling back to $previous" >&2
    [ -n "$previous" ] && ln -sfn "$previous" "$app_dir/current.new" && mv -Tf "$app_dir/current.new" "$app_dir/current"
    sudo systemctl restart myapp.service
    exit 1
  fi
  sleep 1
done

# Keep the newest $keep releases.
ls -1dt "$app_dir"/releases/*/ | tail -n +"$((keep + 1))" | xargs -r rm -rf --
EOF
log "deployed $VERSION"
```

`mv -T` and `sha256sum` are GNU coreutils; on macOS hosts use `gmv`/`shasum -a 256`. The deploy user needs a sudoers rule limited to `systemctl restart myapp.service`. Strategy and alternatives (Docker, Kamal, PaaS) are in [[Deploying Backends Docker PaaS and VPS]].

## Complete script: nightly Postgres backup with retention

Not run — check before use.

```bash
#!/usr/bin/env bash
# Not run — check before use. /usr/local/bin/pg-backup.sh — run by a systemd timer.
set -Eeuo pipefail
umask 077

readonly BACKUP_DIR=/var/backups/postgres
readonly KEEP_DAYS=14
readonly STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
readonly FILE="$BACKUP_DIR/app-$STAMP.dump"

exec 9>/var/lock/pg-backup.lock
flock -n 9 || { echo "backup already running" >&2; exit 0; }

mkdir -p "$BACKUP_DIR"
trap 'rm -f -- "$FILE.partial"' EXIT

pg_dump --format=custom --no-owner --dbname="${DATABASE_URL:?}" --file="$FILE.partial"
pg_restore --list "$FILE.partial" >/dev/null         # sanity check: the archive is readable
mv -- "$FILE.partial" "$FILE"

# Off-site copy (rclone remote configured separately; credentials not in this script).
rclone copyto "$FILE" "offsite:app-backups/$(basename "$FILE")" --immutable

find "$BACKUP_DIR" -name 'app-*.dump' -type f -mtime +"$KEEP_DAYS" -delete
echo "backup ok: $FILE ($(du -h "$FILE" | cut -f1))"
```

```ini
# Not run — check before use. /etc/systemd/system/pg-backup.service and .timer
[Unit]
Description=Nightly Postgres backup
[Service]
Type=oneshot
EnvironmentFile=/etc/pg-backup.env
ExecStart=/usr/local/bin/pg-backup.sh

# pg-backup.timer
[Unit]
Description=Run pg-backup nightly
[Timer]
OnCalendar=*-*-* 03:15:00 UTC
RandomizedDelaySec=15m
Persistent=true
[Install]
WantedBy=timers.target
```

systemd timers beat cron here: logs in `journalctl -u pg-backup`, `Persistent=true` runs missed jobs after downtime, and no `MAILTO` surprises. Test restores regularly ([[Backups and Disaster Recovery]]).

## CI usage (GitHub Actions)

```yaml
# Not run — check before use.
defaults:
  run:
    shell: bash          # same shell on Linux, macOS and Windows (Git Bash) runners
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Build and tag
        env:
          REF_NAME: ${{ github.ref_name }}      # pass untrusted context via env, never inline ${{ }} in scripts
        run: |
          set -Eeuo pipefail
          version="${REF_NAME#v}"
          [[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "::error::bad tag $REF_NAME"; exit 1; }
          echo "version=$version" >> "$GITHUB_OUTPUT"
          ./scripts/build.sh "$version"
```

**Script injection:** `run: echo "${{ github.event.pull_request.title }}"` pastes attacker-controlled text into your script. Pass such values through `env:` and quote them. See [[Git and GitHub Workflow for a Solo Dev]] and [[Errors and Fixes - Git, CI and Windows Packaging]].

Long `run:` blocks belong in `scripts/*.sh` files so ShellCheck can lint them and developers can run them locally.

## Windows: Git Bash, WSL and line endings

| Problem | Cause | Fix |
|---|---|---|
| `/bin/bash^M: bad interpreter` / `$'\r': command not found` | CRLF line endings | `.gitattributes`: `*.sh text eol=lf`; `dos2unix`; editor setting |
| Paths like `C:\Users\…` break | Git Bash uses `/c/Users/…` | `cygpath -u "$WINPATH"`; avoid mixing |
| Git Bash mangles `/opt/foo` args passed to Windows exes | MSYS path conversion | `MSYS_NO_PATHCONV=1 cmd ...` or `//opt/foo` |
| Permission bits lost | NTFS | `git update-index --chmod=+x script.sh`; `COPY --chmod` in Docker |
| `sed -i` differs | GNU vs BSD (macOS) | `sed -i.bak` (works on both) then delete `.bak`, or use `perl -pi -e` |
| Script slow in Git Bash | Process spawn cost on Windows | Fewer subshells/pipes; consider PowerShell for Windows-only work |
| WSL accessing `/mnt/c` is slow | 9P filesystem | Keep repos inside the WSL filesystem |

## GNU vs BSD (macOS) tool differences

| Tool | GNU (Linux, CI) | BSD (macOS) | Portable choice |
|---|---|---|---|
| `sed -i` | `sed -i 's/a/b/' f` | `sed -i '' 's/a/b/' f` | `sed -i.bak ... && rm f.bak` |
| `date` arithmetic | `date -d '1 day ago'` | `date -v-1d` | Compute in Python, or install `gdate` |
| `readlink -f` | Yes | Since macOS 12.3 | `cd "$(dirname "$p")" && pwd -P` |
| `stat` format | `stat -c %s` | `stat -f %z` | `wc -c < file` for size |
| `grep -P` | Yes | No | `grep -E` |
| `sha256sum` | Yes | `shasum -a 256` | Detect and alias |
| `xargs -r` | Yes | Default behaviour differs | Guard with `[ -n ]` |

If a script must run on macOS and Linux, test it on both in CI (matrix) or switch language.

## ShellCheck, shfmt and tests

```bash
# Not run — check before use.
shellcheck --severity=style --external-sources scripts/*.sh docker/*.sh
shfmt -d -i 2 -ci -bn scripts docker          # diff mode; -w to write
```

```ini
# Not run — check before use. .shellcheckrc
shell=bash
enable=require-variable-braces,check-unassigned-uppercase,quote-safe-variables
external-sources=true
```

Most valuable ShellCheck findings: SC2086 (unquoted variable), SC2155 (`local x=$(...)` masks return value), SC2046 (unquoted command substitution), SC2164 (`cd` without `|| exit`), SC2068 (unquoted `$@`), SC2181 (`if [ $? -eq 0 ]` style), SC1090/1091 (sourced files). Suppress only with a reason: `# shellcheck disable=SC2029 # intentional: expand on client side`.

### bats-core tests

```bash
# Not run — check before use. test/deploy.bats — bats-core 1.x with bats-assert/bats-support helpers.
setup() {
  load 'test_helper/bats-support/load'
  load 'test_helper/bats-assert/load'
  PATH="$BATS_TEST_DIRNAME/stubs:$PATH"   # stub ssh/rsync/curl with fake scripts
}

@test "rejects a version that is not semver" {
  run ./scripts/deploy.sh 1.2
  assert_failure
  assert_output --partial "version must look like 1.2.3"
}

@test "dry run prints actions and changes nothing" {
  run ./scripts/deploy.sh -n 1.2.3
  assert_success
  assert_output --partial "DRY:"
}
```

Stub external commands by putting fake executables first on `PATH`. If a script needs many stubs and complex assertions, that is the signal to rewrite it in Python or Go. See [[Test Runners per Language Compared]].

## Security rules for shell scripts

- **Never `eval` user input** or build commands as strings. Use arrays.
- **Never `curl | bash`** an installer on a server without reading it and pinning a checksum. For your own install script, publish a checksum and a manual install path ([[CLI Tools Build Guide]]).
- **Validate inputs** with regex or `case` before using them in paths, `rm`, `ssh` or SQL ([[Validation Architecture - Trust Boundaries and Parse, Don't Validate]]).
- **`umask 077`** for scripts that write secrets or backups.
- **No secrets in arguments** (visible in `ps`), URLs or logs; `set +x` around sensitive parts.
- **`--` before user-supplied paths**, `${dir:?}` guards before `rm -rf`.
- **Run as a dedicated user** with narrow `sudoers` entries, not root.

## What great looks like

- [ ] Shebang matches the features used (`bash` for arrays/`[[ ]]`; `sh` only if tested with dash/ash).
- [ ] `set -Eeuo pipefail`, an ERR trap that prints the failing line, and an EXIT trap for cleanup.
- [ ] Every expansion quoted; arrays for argument lists; no `eval`.
- [ ] Inputs validated up front; `usage` + `-h`; meaningful exit codes (0 ok, 1 failure, 2 usage).
- [ ] Idempotent: running twice is safe (lock, atomic writes, `mkdir -p`, `ln -sfn`).
- [ ] Dry-run mode for anything destructive.
- [ ] ShellCheck clean (or reasoned suppressions) and shfmt formatted, checked in CI.
- [ ] LF endings enforced by `.gitattributes`; executable bit committed.
- [ ] Logs to stderr with timestamps; data output to stdout.
- [ ] Under ~150 lines, or there is a written reason it is still bash.

## Worked example

### Discord bot on a VPS: from "SSH in and run commands" to a scripted deploy

**Before.** Deploys meant SSH, `git pull`, `npm install`, `pm2 restart`. A failed `npm install` left a broken `node_modules` and the bot offline for an hour; nobody could roll back.

**After.**

- CI builds a tarball (`pnpm deploy --prod` output) on tag push and uploads it as a release artifact.
- `deploy.sh` (the script above, adapted) uploads, verifies the checksum, unpacks into `releases/<version>`, flips the `current` symlink, restarts the systemd unit, polls `/healthz` (the bot exposes a tiny HTTP health endpoint that reports gateway connection state), and flips back on failure.
- `shellcheck` and a bats test for argument validation run in CI; the script has a `-n` dry-run.
- Backups of the bot's SQLite database use `sqlite3 bot.db ".backup '/var/backups/bot-$STAMP.db'"` in a timer-driven script.

**Result.** Deploys take ~20 seconds and a failed health check rolls back automatically. See [[Discord Bots Build Guide]].

### Indie game build server: Godot export in CI

**Before.** A 300-line bash script exported Windows/Linux/macOS builds, zipped them, uploaded to itch.io with butler, posted to Discord and bumped version numbers with `sed` across files. It broke on spaces in the project path and on macOS runners (`sed -i`).

**After.**

- Split: a 40-line bash `export.sh` (strict mode, arrays for export presets, quoted paths) runs `godot --headless --export-release "$preset" "$out"` per platform; ShellCheck clean.
- Version bumping and changelog/Discord posting moved to a Python script run with `uv run` (testable, JSON-safe).
- `butler push` stays in bash with `retry 5`.
- CI matrix runs the export on Linux only (Godot can export all platforms from Linux, except macOS signing/notarisation which runs on a macOS job).

**Result.** The bash part is small enough to read in one screen; the logic-heavy part has tests. See [[Publishing Indie Games]].

## Telling an AI agent

```markdown
## Shell script rules
- Bash scripts start with: #!/usr/bin/env bash, set -Eeuo pipefail, an ERR trap printing $LINENO, an EXIT cleanup trap.
- Quote every expansion. Use arrays for argument lists. Never eval or build commands as strings.
- `local x; x=$(cmd)` (never `local x=$(cmd)`). Guard rm -rf with "${dir:?}".
- Validate all inputs with [[ =~ ]] or case before use. Provide -h and a dry-run flag for destructive scripts.
- Only use #!/bin/sh if the script is POSIX (no arrays, [[ ]], or bash-only expansions).
- No GNU-only flags if the script must run on macOS (sed -i, date -d, readlink -f).
- In GitHub Actions, pass ${{ }} values via env:, never inline them into run: scripts.
- Scripts must pass shellcheck and shfmt -d. Over ~150 lines or heavy JSON → propose Python/Go instead.
```

### Common AI mistakes

| Mistake | Why it hurts | Fix |
|---|---|---|
| `#!/bin/sh` with arrays and `[[ ]]` | Fails on dash/Alpine | `#!/usr/bin/env bash` or real POSIX |
| Unquoted `$var` in `rm`, `cp`, `for` | Splits on spaces, globs | Quote |
| `set -e` alone, no `pipefail` | `curl \| tar` hides download failures | `set -Eeuo pipefail` |
| `local x=$(cmd)` | Failure masked | Declare, then assign |
| `cd dir` without check | Next commands run in the wrong directory | `cd dir \|\| exit` (or `set -e` + no conditional context) |
| `for f in $(ls *.txt)` | Breaks on spaces; parses `ls` | `for f in ./*.txt; do [[ -e $f ]] \|\| continue` |
| Inline `${{ github.event... }}` in `run:` | Script injection | `env:` + quoted var |
| Shell-form `ENTRYPOINT` / no `exec` | App never gets SIGTERM; 10 s kill on stop | Exec-form + `exec` |
| `echo $SECRET` while debugging, `set -x` left on | Secret in CI logs | Remove; `set +x` around secrets |
| JSON by string concatenation | Breaks on quotes; injection | `jq -n --arg` |
| `sed -i 's/…/…/'` in a cross-platform script | Fails on macOS | `sed -i.bak` or a different tool |

## FAQ

**Is `set -euo pipefail` "unofficial strict mode" safe to rely on?**
It catches most failures but has the holes listed above. Treat it as a net, and still check critical commands explicitly.

**Should I write POSIX sh for portability?**
Only for scripts that must run where bash may not exist (Alpine images, minimal containers, some embedded systems). Elsewhere, bash 4+ (or bash 3.2 compatibility if macOS system bash matters) is more readable and safer thanks to arrays.

**zsh for scripts?**
Fine if the shebang says zsh and only macOS developers run it, but CI and servers rarely have zsh. Prefer bash.

**How do I share functions between scripts?**
`source "$SCRIPT_DIR/lib/common.sh"`, with the library free of side effects at source time. If the library grows, it is time for another language.

**What about Nushell, fish or xonsh?**
Good interactive shells; not standard on servers or CI images. Do not depend on them in shared scripts.

**How do I make a script idempotent?**
Check-before-act (`[[ -d $dir ]] || mkdir`), atomic renames, `ln -sfn`, locks, and "desired state" commands (`systemctl enable --now`) instead of "do this step" commands.

## Pitfalls

- **Pipelines into `while read` run in a subshell**: variables set inside are lost. Use `while ...; done < <(cmd)` (bash) or `shopt -s lastpipe`.
- **`$?` checked after another command** (even `echo`) is the wrong status. Capture immediately.
- **Background jobs** (`cmd &`) ignore `set -e`; `wait "$pid"` to get their status.
- **`trap` overwritten** by a second `trap ... EXIT`. Use one cleanup function that does everything.
- **Arithmetic `(( x++ ))` returns 1 when x was 0** and trips `set -e`. Use `(( x += 1 ))` or `x=$((x + 1))`.
- **`grep` returning 1 for "no match"** stops the script under `set -e`. `grep ... || true` when no match is fine.
- **Locale-dependent sorting/regex** differences between CI and laptops. `export LC_ALL=C` for scripts that sort or compare bytes.
- **Heredoc expansion surprises.** `<<EOF` expands locally; `<<'EOF'` does not. Pick deliberately, especially for remote `ssh` scripts.

## Checklist

- [ ] Strict-mode header and traps
- [ ] Quoted expansions, arrays, no eval
- [ ] Input validation + usage + dry-run
- [ ] Lock for scheduled jobs; atomic writes
- [ ] ShellCheck + shfmt in CI; bats for logic
- [ ] `.gitattributes` LF; exec bit
- [ ] Secrets via env/files, never args or logs

## Quick reference

| Need | Command |
|---|---|
| Lint | `shellcheck script.sh` |
| Format | `shfmt -w -i 2 -ci script.sh` |
| Trace one run | `bash -x script.sh` (beware secrets) |
| Syntax check only | `bash -n script.sh` |
| Test as POSIX | `dash -n script.sh` / run under `dash` |
| Temp dir | `tmp=$(mktemp -d); trap 'rm -rf -- "$tmp"' EXIT` |
| Lock | `exec 9>/var/lock/x.lock; flock -n 9 \|\| exit 0` |
| Script directory | `"$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"` |
| Read file into array | `mapfile -t lines < file` (bash 4+) |
| Default value | `"${VAR:-default}"` |
| Require value | `"${VAR:?VAR is required}"` |
| Print safely | `printf '%s\n' "$x"` |

## Unverified / changes fast

- Bash 5.3 release (2025-07) and which distros ship it; macOS still ships bash 3.2 as `/bin/bash` (long-standing, **check** current macOS).
- dash `pipefail` support version and POSIX 2024 `pipefail` inclusion.
- GitHub Actions default shell invocation strings and action major versions.
- ShellCheck optional check names in `.shellcheckrc` (`require-variable-braces`, etc.).
- `macOS readlink -f` availability from 12.3.
- Timings in the worked examples are illustrative.

## Real-world references

- [[Deploying Backends Docker PaaS and VPS]]: deploy strategies the scripts implement.
- [[Backups and Disaster Recovery]]: restore testing for the backup script.
- [[Errors and Fixes - Git, CI and Windows Packaging]]: CRLF and CI errors.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: well-written install and CI scripts to study.
- ShellCheck wiki (every SC code explained): https://www.shellcheck.net/wiki/
- Greg's Wiki BashPitfalls: https://mywiki.wooledge.org/BashPitfalls
- Bash manual: https://www.gnu.org/software/bash/manual/
- bats-core: https://github.com/bats-core/bats-core

## Sources

- https://hackage.haskell.org/package/ShellCheck-0.11.0/changelog: ShellCheck 0.11.0 dated 2025-08-03, checked 2026-12-01.
- https://pkg.go.dev/github.com/mvdan/sh/v3: shfmt v3.13.1 published 2026-04-06, checked 2026-12-01.
- https://archlinux.org/packages/extra/x86_64/shfmt/: shfmt 3.13.1 packaged 2026-04-07, checked 2026-12-01.
- https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions#defaultsrunshell: default shells, from memory (**check**).
- https://mywiki.wooledge.org/BashFAQ/105: `set -e` caveats, from memory.

## Related

- [[Terminal and PowerShell Productivity]] · [[Python for Tools and Automation]] · [[Go for Tools and CLIs]]
- [[Linters and Formatters Across Languages]]: ShellCheck and shfmt alongside other linters
- [[Task Runners and Toolchain Pinning - mise, just, Task and Make]]: calling scripts from one entry point
- [[Docker and Dev Containers for Local Development]] · [[Git and GitHub Workflow for a Solo Dev]]
- [[Deploying Backends Docker PaaS and VPS]] · [[Backups and Disaster Recovery]]
- [[Languages & Tooling MOC]]
