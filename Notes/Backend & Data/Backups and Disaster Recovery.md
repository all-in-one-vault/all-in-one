---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, backups]
source: claude-chat
cssclasses: [sec-backend]
type: walkthrough
summary: "What to back up for a licence/sync backend (Postgres, SQLite, R2, secrets, the licence-signing key), RPO/RTO targets, encrypted nightly dumps to R2 with age, WAL/PITR with pgBackRest or WAL-G, Litestream for SQLite, managed-provider backup realities, automated restore tests, and a DR runbook with payment reconciliation."
use-when: ["setting up backups before launch", "choosing pg_dump vs PITR vs managed backups", "writing a restore test job", "the server died or was compromised", "backing up the licence-signing key and secrets"]
stack: [postgres, sqlite, litestream, pgbackrest, cloudflare-r2, bash, docker]
level: intermediate
verified: 2026-11-28
---

# Backups and Disaster Recovery

> [!summary] TL;DR
> - Decide **RPO** (data you can lose) and **RTO** (time you can be down). Nightly dumps give RPO ≤ 24 h; WAL archiving or Litestream gives minutes.
> - Minimum: **nightly encrypted (age) `pg_dump` to a separate R2 bucket with a write-only token + a heartbeat**. Add pgBackRest/WAL-G PITR as data grows.
> - Back up **secrets, the licence-signing private key and infra files** too, and keep them **off the server**.
> - **Restore automatically every week**, drill the full runbook every quarter, and **reconcile payments** after any restore.
> - Managed backups are not enough on their own: check retention, whether you can download a copy, and keep your own off-site dump. Render Free Postgres has **no backups**.
> - Design clients to keep working offline so a long RTO hurts less.

## Use this note when
- You're about to take the first payment (do this before launch).
- You're choosing a backup method for Postgres or SQLite on a server.
- The VPS died, was deleted, or you suspect a compromise.
- Wrong note? Backups of the *desktop app's* local data: [[Local Data Storage and Encryption]] (and [[Vault Formats and Import-Export]] if you build a password vault). Storage buckets: [[File Storage and CDNs]]. Hosting: [[Deploying Backends Docker PaaS and VPS]].

For a solo developer selling licences and storing people's synced data (notes, saves, settings), losing the database means losing customers' purchases and data.

## Two numbers to decide first

| Term | Meaning | Sensible target for a small paid app |
|---|---|---|
| **RPO** (recovery point objective) | How much data you can afford to lose | ≤ 24 h with nightly dumps. Minutes with WAL archiving / Litestream |
| **RTO** (recovery time objective) | How long you can be down | A few hours. Desktop apps keep working offline meanwhile |

The client design buys you RTO:
- offline licence tokens with a grace period (see [[Licensing and Anti-Piracy]] and [[Licence Server and Activation Backend]]);
- a local sync queue (see [[Offline-first and Sync]]).

With those, an outage is an inconvenience, not a refund wave. For a notes, journal or password app, RPO matters more: a lost sync push may be the only copy of something the user just wrote if the device also dies. Clients should keep local data until the server confirms a write.

## What to back up

| Asset | Why | How |
|---|---|---|
| **Postgres** | Licences, orders, accounts, sync data | Nightly `pg_dump` + WAL/PITR (below), or the managed provider's backups **plus** your own off-site dump |
| **Object storage** (R2) | User attachments, crash dumps, releases | Bucket versioning/lifecycle, plus periodic copy to a second provider or account for user data. Releases can be rebuilt from CI |
| **Secrets and config** | Connection strings, OIDC client config, webhook secrets, API keys | Password manager / encrypted file. **Not** inside the same server |
| **Licence-signing private key** | Lose it and you can't issue licences that old app versions trust. Leak it and anyone can | Offline, encrypted, two copies (for example a hardware key and a printed or USB backup in a safe place) |
| **Code-signing credentials** | Shipping updates | See [[Code Signing and SmartScreen]] |
| **Infrastructure as files** | Rebuild fast | `compose.yaml`, `Caddyfile`, `deploy.sh`, `backup.sh`, DNS records exported, all in git |
| **Payment provider data** | Source of truth for who paid | Stays at Stripe/Paddle, but export or reconcile regularly |
| **IdP users** (if hosted) | Accounts | Most hosted IdPs offer user export; know how before you need it (*varies by vendor*) |
| **Email templates and DNS (SPF/DKIM/DMARC)** | Sending licence emails after a rebuild | In git ([[Transactional Email for Apps]]) |
| **Source code** | Everything | GitHub + a periodic local mirror (`git clone --mirror`) |

**3-2-1 rule:** 3 copies, on 2 different kinds of storage, 1 off-site. For a VPS that means: live DB + local dump on the server + encrypted copy in R2 (or B2) under a **different account or token** that the server can't delete from. A modern twist is **3-2-1-1-0**: plus one immutable/offline copy and zero errors in restore tests.

## Postgres options

| Method | RPO | Effort | Notes |
|---|---|---|---|
| **`pg_dump -Fc` nightly** | 24 h | Low | Logical and portable across major versions. Restore takes time on big DBs |
| **WAL archiving + base backups** (pgBackRest, WAL-G) | Minutes, with point-in-time restore | Medium | The right answer for a growing DB on a VPS |
| **Managed provider backups/PITR** | Provider-dependent | Lowest | Check retention and whether *you* can download a copy. Render's free Postgres has **no backups at all** |
| **Replica** | Seconds | Medium | Availability, **not a backup**: it replicates your `drop table` too |
| **VPS snapshots** | Hours–a day | Lowest | Crash-consistent at best; fine as an extra layer, not the only one |

### Managed-provider realities (2026-11)

| Provider | What you get | Watch for |
|---|---|---|
| **Neon** | Instant restore from history ("time travel") within the plan's history window | Window length per plan (*not re-checked*); export your own dumps too |
| **Supabase** | Daily backups on paid plans; PITR as a paid add-on (*verify current terms*) | Free projects pause; download dumps yourself |
| **Fly Managed Postgres** | Managed backups (*details not verified*) | Confirm retention and restore steps in docs |
| **PlanetScale Postgres** | Backups included (*details not verified*) | Single-node plan has no replicas |
| **Turso** | Point-in-time restore: **1 day Free, 10 days Developer, 30 days Scaler, 90 days Pro** (pricing page, 2026-11) | Still keep exports |
| **Render** | Paid Postgres has backups; **Free has none** and expires after 30 days | Never use Free for real data |

### Nightly encrypted dump to R2 (VPS)

Not run — check before use.
```bash
#!/usr/bin/env bash
# /srv/myapp/backup.sh  — cron: 15 3 * * *  deploy  /srv/myapp/backup.sh >> /var/log/myapp-backup.log 2>&1
set -euo pipefail
cd /srv/myapp
set -a; . ./.env; set +a                         # AGE_RECIPIENT, HEARTBEAT_URL
STAMP=$(date -u +%Y-%m-%dT%H-%MZ)
OUT=/var/backups/myapp/pg-$STAMP.dump
mkdir -p /var/backups/myapp

docker compose exec -T db pg_dump -U app -d app -Fc --no-owner > "$OUT"
test -s "$OUT"                                   # fail if empty
docker compose exec -T db pg_restore --list < "$OUT" > /dev/null   # sanity: archive is readable

age -r "$AGE_RECIPIENT" -o "$OUT.age" "$OUT" && rm "$OUT"        # encrypt with a public key; private key lives offline
rclone copy "$OUT.age" r2-backups:myapp-backups/pg/              # token: write-only (no delete) if your provider supports it
find /var/backups/myapp -name '*.age' -mtime +7 -delete          # keep 7 local copies

curl -fsS -m 10 "$HEARTBEAT_URL" > /dev/null                     # uptime monitor alerts if this doesn't arrive
```

One-time key setup on **your PC**, not the server:

Not run — check before use.
```bash
age-keygen -o backup.agekey          # prints "Public key: age1..."  -> AGE_RECIPIENT on the server
# Store backup.agekey in your password manager + an offline copy. The server only ever has the public key.
```

- Retention in the bucket: lifecycle rule for 35 daily dumps; keep monthly copies for 12 months (copy the 1st-of-month dump to `pg/monthly/`).
- Keep retention **finite**. Backups hold personal data and fall under GDPR storage limits (see [[GDPR and Data Protection for Small Apps]]).
- Encrypt with **age** (or GPG) using a public key, so a compromised server can't read old backups.
- Back up **globals** too if you use several roles: `pg_dumpall --globals-only` (no passwords in plaintext elsewhere).
- Use `set -o pipefail` (above) so a failing `pg_dump` inside a pipe fails the script.

### Restore (practise this)

Not run — check before use.
```bash
rclone copy r2-backups:myapp-backups/pg/pg-2026-11-27T03-15Z.dump.age .
age -d -i ~/keys/backup.agekey -o restore.dump pg-2026-11-27T03-15Z.dump.age
docker compose exec -T db createdb -U app app_restore
docker compose exec -T db pg_restore -U app -d app_restore --no-owner --exit-on-error < restore.dump
docker compose exec -T db psql -U app -d app_restore -c "select count(*) from licenses; select max(created_at) from orders;"
```

`pg_restore -j 4` restores in parallel from a custom-format file and saves time on bigger databases.

**Automate a restore test** weekly as a job (see [[Background Jobs and Queues]]):
1. Restore the latest dump into a scratch database or container.
2. Run row counts and "latest order timestamp" checks.
3. Ping a second heartbeat.

Not run — check before use.
```bash
#!/usr/bin/env bash
# /srv/myapp/restore-test.sh — weekly; needs a restore-only age identity stored ON A DIFFERENT machine,
# or run it from your PC / a CI runner that holds the key. Never put the private key on the production server.
set -euo pipefail
LATEST=$(rclone lsf r2-backups:myapp-backups/pg/ --include "*.age" | sort | tail -1)
rclone copy "r2-backups:myapp-backups/pg/$LATEST" /tmp/rt/
age -d -i "$AGE_IDENTITY_FILE" -o /tmp/rt/r.dump "/tmp/rt/$LATEST"
docker run -d --name rt-pg -e POSTGRES_PASSWORD=rt postgres:18 >/dev/null
trap 'docker rm -f rt-pg >/dev/null; rm -rf /tmp/rt' EXIT
until docker exec rt-pg pg_isready -U postgres >/dev/null 2>&1; do sleep 1; done
docker exec -i rt-pg pg_restore -U postgres -d postgres --no-owner --exit-on-error < /tmp/rt/r.dump
LIC=$(docker exec rt-pg psql -U postgres -tAc "select count(*) from licenses")
AGE_H=$(docker exec rt-pg psql -U postgres -tAc "select extract(epoch from now() - max(created_at))/3600 from orders")
echo "licences=$LIC newest_order_age_hours=$AGE_H"
[ "$LIC" -gt 0 ] && awk "BEGIN{exit !($AGE_H < 72)}"        # fail if no data or stale
curl -fsS -m 10 "$RESTORE_HEARTBEAT_URL" > /dev/null
```

A backup you've never restored is a hope, not a backup.

### Point-in-time recovery with pgBackRest (growing DB)

Not run — check before use.
```ini
# /etc/pgbackrest/pgbackrest.conf  (repo on S3-compatible R2, encrypted)
[global]
repo1-type=s3
repo1-s3-endpoint=YOUR_ACCOUNT_ID.r2.cloudflarestorage.com
repo1-s3-bucket=myapp-pitr
repo1-s3-region=auto
repo1-s3-key=YOUR_R2_KEY
repo1-s3-key-secret=YOUR_R2_SECRET
repo1-path=/pgbackrest
repo1-cipher-type=aes-256-cbc
repo1-cipher-pass=YOUR_LONG_RANDOM_PASSPHRASE
repo1-retention-full=4
start-fast=y
compress-type=zst

[main]
pg1-path=/var/lib/postgresql/18/data
```

```
# postgresql.conf
archive_mode = on
archive_command = 'pgbackrest --stanza=main archive-push %p'
wal_level = replica
```

Not run — check before use.
```bash
pgbackrest --stanza=main stanza-create
pgbackrest --stanza=main --type=full backup      # weekly full (cron), daily diff/incr
pgbackrest --stanza=main --type=diff backup
# Restore to just before a bad migration:
pgbackrest --stanza=main --delta --type=time "--target=2026-11-27 14:05:00+00" --target-action=promote restore
```

Running pgBackRest with Postgres in a container needs the tool inside (or beside) the DB container with access to the data dir and WAL; many people switch to a host-installed Postgres or a managed provider at this point. WAL-G is a similar single-binary alternative. Paths and options: check the tool's docs for your versions.

## SQLite on the server

- **Consistent copy:** `sqlite3 app.db ".backup '/backups/app.db'"`, or `VACUUM INTO '/backups/app.db'`. Never `cp` a live database file that's being written.
- **Continuous replication** to S3-compatible storage (R2 works): Litestream streams WAL changes and restores to a point in time. Treat its configuration details as something to verify in its docs.
- The same encryption, off-site and restore-test rules apply.

Not run — check before use.
```yaml
# /etc/litestream.yml
dbs:
  - path: /data/app.db
    replicas:
      - type: s3
        bucket: myapp-litestream
        path: app.db
        endpoint: https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com
        region: auto
        access-key-id: ${LITESTREAM_ACCESS_KEY_ID}
        secret-access-key: ${LITESTREAM_SECRET_ACCESS_KEY}
        retention: 168h          # one week of point-in-time history
```

```bash
litestream replicate -config /etc/litestream.yml          # run as a sidecar / systemd service
litestream restore -config /etc/litestream.yml -o /tmp/app.db /data/app.db   # restore latest
```

## Object storage (R2)
- **Releases**: rebuildable from CI and tagged commits; still keep the last few versions (clients may be mid-update).
- **User attachments**: copy to a second bucket in another account weekly (`rclone sync` with a read-only source token and write-only destination token), or enable versioning/bucket locks so deletes can be undone for N days (*check current R2 features*).
- Deleted users' objects must not come back from that copy beyond your stated retention.

## End-to-end encrypted data (private notes, file lockers, password vaults)

- The server stores **ciphertext only**, so backups contain ciphertext. That's good for breach impact, but it means **you can't help a user who forgets their passphrase**. Your backups can't either. Say so in onboarding (see [[Password Manager Architecture]] for the strictest version of this design).
- Restoring an older backup can **roll back** sync revisions. After a restore, bump a server "epoch" so clients detect the rollback and re-push local changes, instead of silently deleting newer local items.

Not run — check before use.
```sql
-- After any restore: invalidate client cursors so devices re-sync and re-push
update server_state set sync_epoch = sync_epoch + 1, restored_at = now();
-- Clients send their last known epoch; on mismatch they re-push everything newer than the server's max revision
```

## Secret inventory (keep in your password manager)

| Secret | Used by | Rotation |
|---|---|---|
| DB app password, migration password | API, deploy | On compromise / yearly |
| R2 tokens (app, backup-write, restore-read) | API, backup script | On compromise / yearly |
| age private key (backups) | Restore only | Rarely; re-encrypt nothing (old backups need old key) |
| Licence-signing key (Ed25519) | API | Only with a key-rotation plan (`kid`) |
| Webhook signing secrets | API | When the provider allows |
| OIDC client config | API, apps | As needed |
| Email API key | API | On compromise |
| SSH deploy key | CI | On compromise |
| Cloudflare API token (DNS/purge) | CI | On compromise |

## Disaster recovery runbook (copy into your ops notes)

```markdown
## DR: API server lost / compromised
1. Declare: post on status page ("investigating"). Note the time.
2. If compromised: rotate secrets FIRST (DB password, R2 tokens, webhook secrets, OIDC client secrets, SSH keys, email API key).
   Do NOT reuse the old server or its disks. Snapshot it for forensics if you can.
3. New server: run the hardening script, install Docker, git clone infra repo to /srv/myapp, restore .env from password manager.
4. Restore DB: latest dump (or PITR target time) -> `pg_restore` -> sanity queries (counts, latest order).
5. Re-apply the "deleted users" list (GDPR erasures since the backup).
6. Start stack: `docker compose up -d`; check /healthz/ready.
7. Point DNS (Cloudflare) at new IP. TTL was set low in advance.
8. Reconcile payments since the backup time: replay provider webhooks/events or run the reconciliation job,
   so licences bought in the gap are issued (and refunds are revoked).
9. Bump the sync epoch so clients re-push anything newer than the restore.
10. Verify: activate a test licence, run a sync with a test account, check an update feed download, send a test email.
11. Status page "resolved". Write a short postmortem: cause, data lost (RPO actual), time down (RTO actual), fixes.
12. If personal data may have been exposed: breach assessment within 72 hours (see GDPR note).
```

Step 8 matters most for a seller. The payment provider is the source of truth for purchases, so purchases made after your last backup can be recovered from it. Stripe lets you list events from the last 30 days and resend webhooks; Paddle and others have similar event logs (*check each provider's retention*).

## Schedule

| When | Do |
|---|---|
| Every night | Encrypted DB dump off-site + heartbeat |
| Continuously (optional) | WAL archiving / Litestream |
| Weekly | Automated restore test + heartbeat. Copy user attachments to the second bucket |
| Monthly | Check bucket lifecycle and retention. Review who and what holds backup credentials |
| Each quarter | **Full DR drill** on a fresh VPS from the runbook. Time it |
| Each year / on staff or tool change | Check the offline licence-signing key backup is readable |

## Decision guide

| If… | Then… |
|---|---|
| Postgres on a VPS, < a few GB | Nightly `pg_dump` + age + R2, weekly restore test |
| DB growing, RPO must be minutes | pgBackRest/WAL-G to R2, or move to managed Postgres with PITR |
| Managed Postgres | Use its PITR **and** your own nightly dump off-provider |
| SQLite on a server | Litestream + nightly `.backup` |
| Compromise suspected | Rotate first, rebuild fresh, restore, reconcile |

## Worked example

**Scenario (a drill, run on staging first):** at 14:05 UTC a release runs an EF Core migration that drops the `notes.folder_id` column by mistake. You notice at 14:40. Since then, 37 vault pushes and 4 licence purchases have happened. Goal: get the data back with no lost purchases and no silently lost vault edits, and time it.

**Step 1 — stop the bleeding (2 minutes).** Put the API in read-only maintenance mode so clients queue changes locally instead of writing into a broken schema.

Not run — check before use.
```csharp
// Middleware toggled by an env var or a row in server_state; clients treat 503 + Retry-After as "offline, keep queue"
app.Use(async (ctx, next) =>
{
    if (maintenance.IsOn && !HttpMethods.IsGet(ctx.Request.Method) && !ctx.Request.Path.StartsWithSegments("/v1/webhooks"))
    {
        ctx.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
        ctx.Response.Headers.RetryAfter = "600";
        return;
    }
    await next();
});
```

Webhooks stay open: payment events are deduped and queued, so nothing from Stripe/Polar is lost.

**Step 2 — pick the recovery point.**

| Option | Data lost | Time |
|---|---|---|
| Last night's `pg_dump` (03:15) | 11 hours of writes, then rebuilt from reconciliation and client re-push | ~20 min |
| pgBackRest PITR to 14:04:30 | 35 minutes of writes, recovered the same way | ~10 min + WAL replay |
| Pre-migration dump (taken by the deploy script at 14:04) | 0 rows before the migration; post-migration writes via re-push | ~5 min |

This is why the deploy script should take a dump right before migrating.

Not run — check before use.
```bash
# deploy.sh fragment: dump, then apply an idempotent migration script generated at build time
docker compose exec -T db pg_dump -U app -d app -Fc --no-owner > /var/backups/myapp/pre-migrate-$(date -u +%Y%m%dT%H%MZ).dump
docker compose run --rm migrator     # runs: psql -f migrate.sql (from: dotnet ef migrations script --idempotent -o migrate.sql)
```

**Step 3 — restore beside production, not over it.** Restore into `app_restore`, check it, then swap database names during a short stop.

Not run — check before use.
```bash
docker compose exec -T db createdb -U app app_restore
docker compose exec -T db pg_restore -U app -d app_restore --no-owner -j 4 --exit-on-error < /var/backups/myapp/pre-migrate-20261128T1404Z.dump
docker compose exec -T db psql -U app -d app_restore -c "select count(*) from notes; select count(*) from licenses;"
docker compose stop api
docker compose exec -T db psql -U app -d postgres -c "alter database app rename to app_broken; alter database app_restore rename to app;"
docker compose up -d api
```

Keep `app_broken` for a week: you may need the rows written after 14:05 from it.

**Step 4 — recover the gap.**
- **Purchases:** run the payment reconciliation job for the last 24 hours; unique `(provider, provider_order_id)` makes it safe to replay. The 4 purchases get licences (and the emails' dedupe keys prevent doubles).
- **Synced edits:** bump `sync_epoch`. Clients see the mismatch and re-push items newer than the server's max revision. Their local copies are the source of truth for those 37 pushes.
- **Erasures:** re-apply account deletions logged since the dump time.

**Step 5 — verify and close.** Activate a test licence, sync a test note, download the update feed, turn maintenance off, post "resolved" on the status page, and write down actual RPO (0 rows lost after re-push) and RTO (e.g. 31 minutes).

**Step 6 — weekly restore test from your Windows PC** (the age private key lives here, never on the server).

Not run — check before use.
```powershell
# restore-test.ps1 — needs rclone, age and Docker Desktop on the PC; RESTORE_HEARTBEAT_URL in the user environment
$ErrorActionPreference = 'Stop'
$latest = (rclone lsf r2-backups:myapp-backups/pg/ --include "*.age" | Sort-Object | Select-Object -Last 1)
$work = Join-Path $env:TEMP "rt-$(Get-Date -Format yyyyMMddHHmm)"
New-Item -ItemType Directory -Force $work | Out-Null
rclone copy "r2-backups:myapp-backups/pg/$latest" $work
age -d -i "$env:USERPROFILE\keys\backup.agekey" -o "$work\r.dump" "$work\$latest"
docker run -d --name rt-pg -e POSTGRES_PASSWORD=rt -v "${work}:/rt" postgres:18 | Out-Null
try {
    do { Start-Sleep 1 } until ((docker exec rt-pg pg_isready -U postgres) -match 'accepting')
    docker exec rt-pg pg_restore -U postgres -d postgres --no-owner --exit-on-error /rt/r.dump
    $lic = [int](docker exec rt-pg psql -U postgres -tAc "select count(*) from licenses")
    if ($lic -le 0) { throw "Restore produced no licences" }
    Invoke-RestMethod -Uri $env:RESTORE_HEARTBEAT_URL -TimeoutSec 10 | Out-Null
    "OK: $latest restored, licences=$lic"
}
finally { docker rm -f rt-pg | Out-Null; Remove-Item -Recurse -Force $work }
```

Schedule it with Task Scheduler weekly; the heartbeat monitor alerts if a week passes without success.

## Pitfalls
- **Backups on the same server or same account** that the attacker or an accident can delete. Fix: separate bucket, separate account/token, write-only.
- **Never restoring.** Fix: weekly automated restore test with a heartbeat.
- **Encryption private key on the server.** Fix: only the public key on the server.
- **Restoring deleted users.** Fix: re-apply the erasure list after any restore.
- **Forgetting the licence-signing key.** Fix: two offline encrypted copies.
- **Replica treated as a backup.** Fix: replicas copy your mistakes instantly.
- **Silent failures** (empty dump, cron not running). Fix: `test -s`, `pg_restore --list`, heartbeats.
- **Infinite retention.** Fix: lifecycle rules matching the privacy notice.

## Checklist
- [ ] RPO/RTO written down
- [ ] Nightly encrypted off-site dump with heartbeat
- [ ] Write-only backup token; separate bucket/account
- [ ] age private key + licence-signing key stored offline (two copies)
- [ ] Weekly automated restore test passing
- [ ] DR runbook in git; drilled once before launch
- [ ] Payment reconciliation job exists
- [ ] Retention matches the privacy notice

## Quick reference

| Task | Command |
|---|---|
| Dump | `pg_dump -U app -d app -Fc --no-owner > app.dump` |
| List archive | `pg_restore --list app.dump` |
| Restore | `pg_restore -U app -d app_restore --no-owner -j 4 app.dump` |
| Encrypt / decrypt | `age -r age1… -o f.age f` / `age -d -i key -o f f.age` |
| Copy to R2 | `rclone copy f.age r2-backups:bucket/pg/` |
| SQLite copy | `sqlite3 app.db ".backup '/backups/app.db'"` |

## FAQ

**What do backups cost?** Very little. A 2 GB compressed dump × 35 daily copies + 12 monthly ≈ 94 GB on R2 ≈ (94 − 10 free) × $0.015 ≈ **$1.26/month**, and restores are free (no egress fees). Backblaze B2 as a second copy is similarly cheap (**unverified** current price).

**Are VPS snapshots enough?** No. Hetzner/Fly snapshots are useful extras, but they live in the same account (a compromised account deletes them) and are crash-consistent at best. Keep an encrypted logical dump in a separate account.

**How long must I keep backups for GDPR?** As short as fits your needs, stated in the privacy notice (35 days of dailies + 12 monthlies is common). Erasure requests don't require editing old backups if you re-apply deletions after any restore and let backups age out. See [[GDPR and Data Protection for Small Apps]].

**What about the leaderboard and telemetry?** Telemetry raw events usually aren't worth backing up (rollups are); exclude big partitions with `pg_dump --exclude-table-data='telemetry_events*'`. Leaderboards are cheap to back up and players notice when they vanish.

**Do I need PITR from day one?** No. Nightly dumps plus a pre-migration dump in the deploy script cover most solo-dev disasters. Add pgBackRest or a managed provider's PITR once losing a day of data would be costly.

**What if Cloudflare R2 itself is down when I need a restore?** That's why the 3-2-1 rule wants a second provider for at least weekly copies, and why recent local dumps stay on the server for 7 days.

**Is a backup of end-to-end encrypted data a risk if leaked?** It holds ciphertext encrypted with keys you never see, plus metadata (emails, item counts, timestamps). Encrypt the dump with age anyway; metadata is still personal data. See [[Password Manager Architecture]].

**How do I test that the licence-signing key backup works?** Once a year, load the offline copy on an air-gapped machine, sign a test token, and verify it with the public key embedded in the current app build.

## What great looks like

A backup setup is only "done" when these have been *measured*, not assumed:

| Check | Evidence |
|---|---|
| RPO met | Latest successful backup/WAL segment age is a metric; alert if older than the RPO |
| RTO met | Last drill's timings written down: time to new server, to restored DB, to app serving traffic |
| Restore works | Weekly automated restore into a throwaway database runs sanity queries (row counts within ±5 % of production, newest `created_at` within RPO, `pg_restore` exit code 0) and pings a heartbeat |
| Isolation | Backups live in a different account or with a token that cannot delete; at least one copy is immutable (object lock / bucket lock) or offline |
| Coverage | An inventory lists every data store (Postgres, SQLite, object storage, Redis if it holds anything durable, auth provider, secrets, DNS, CI config) and how each is backed up or rebuilt |
| Keys | The backup decryption key and any signing keys exist in two places off the server, and someone other than the server can reach them |
| Privacy | Retention matches the privacy notice; the erasure list is re-applied after any restore |
| Documentation | Runbook in git, with exact commands, tested by following it literally |

## Restore sanity check (copy into the restore test)

Not run — check before use.
```sql
-- Run against the freshly restored database; the test fails if any row returns ok = false
select 'users not empty'        as check, (select count(*) from users) > 0 as ok
union all
select 'recent data present',  (select max(created_at) from orders) > now() - interval '26 hours'
union all
select 'no invalid indexes',   not exists (select 1 from pg_index where not indisvalid)
union all
select 'migrations table at expected head',
       (select max(version) from schema_migrations) = current_setting('restore.expected_migration', true);
```

Pass the expected migration version with `psql -v` / `set restore.expected_migration = '...'` from the deploy metadata. Comparing row counts with production (via a small JSON file the backup script writes at dump time) catches truncated dumps.

## Ransomware and account compromise

The most damaging disaster for a small product is not a dead disk but an attacker (or a leaked token) with access to *both* production and backups.

- **Separate credentials:** the server holds a write-only token for the backup bucket; deletion needs a different account.
- **Immutability:** use object lock / retention rules where the provider offers them (S3 Object Lock, Backblaze B2 Object Lock, R2 bucket lock rules — check current R2 docs). Set retention ≥ your detection time (e.g. 14–30 days).
- **Second provider:** weekly copy to a different company's storage, pulled by a machine the production server can't log into.
- **Credentials for the cloud console, registrar, DNS, email and payment provider** use MFA (passkeys preferred) and are not stored on the server.
- **After a compromise, restore to fresh infrastructure** from a backup taken before the earliest sign of intrusion, rotate every secret, and treat it as a personal-data breach until shown otherwise (UK/EU 72-hour regulator notification where required; US state breach-notification laws vary by state). See [[GDPR and Data Protection for Small Apps]].

## Things people forget to back up

| Item | Why it hurts | How |
|---|---|---|
| Auth provider users (hosted IdP) | Accounts are gone if the vendor account is lost | Scheduled export (with hashes if offered) |
| DNS zone | Mail and site break; rebuilding by memory is error-prone | Export the zone file monthly or keep it in IaC (Terraform/OpenTofu, `dnscontrol`) |
| Discord bot / OAuth app config, webhook endpoints and secrets | Re-registration changes secrets, breaks integrations | Document in the secret inventory |
| Stripe/Paddle product and price IDs | Code references them | Keep in config in git |
| Redis/Valkey with durable data (BullMQ jobs, sessions) | Restart = lost jobs | AOF persistence + include in RPO thinking, or keep durable state in Postgres |
| CI/CD secrets and signing certificates | Can't ship updates | Password manager + offline copy |
| Object storage user files | Database rows point at missing files | Versioning + second-provider sync |

## Postgres major upgrades are a backup event

PostgreSQL 19 was released on **2026-11-19** (PostgreSQL 18 in September 2025). Before any major upgrade (`pg_upgrade` or dump/restore into a new major):
1. Take and **verify** a fresh `pg_dump -Fc` (and a base backup if you use PITR; pgBackRest/WAL-G need a new stanza/backup after the upgrade).
2. Restore it into the new major on a scratch instance and run the test suite against it.
3. Upgrade production, run `ANALYZE` (planner statistics may need rebuilding depending on version), then take a new base backup immediately.
Managed providers schedule majors for you; check their notice period. Release details: [[Databases SQL Engines and NoSQL]].

## Second worked example — Discord bot on one small VPS

**Situation (example):** a community bot uses Postgres (settings, economy balances, warnings), Valkey (cooldowns, cache) and R2 (image archive). One €5–10 VPS. Architecture context: [[Discord Bot Architecture and Scaling]].

1. **Classify data.** Postgres = critical (economy balances are what users notice). Valkey = rebuildable (cooldowns reset is acceptable) → no backup, but `appendonly yes` so a restart doesn't drop BullMQ jobs if you use it. R2 images = important but replaceable → versioning on, nightly `rclone sync` to a second provider weekly.
2. **RPO/RTO:** RPO 24 h is acceptable for most bots; economy bots that sell items for real money need RPO minutes (WAL archiving with WAL-G to R2).
3. **Nightly:** `pg_dump -Fc | age -r <public key> | rclone rcat r2-backups:bot/pg/$(date -u +%F).dump.age`, then a heartbeat ping.
4. **Token and secrets:** the bot token, client secret and database password live in the password manager. After a suspected compromise, regenerate the bot token in the Developer Portal first (it invalidates the old one immediately), then restore.
5. **Rebuild script:** `bootstrap.sh` installs Docker, pulls the compose file from git, restores the latest dump and starts the shards. Drill it once: target RTO 30 minutes.
6. **Communicate:** a status channel in the bot's support server and a pinned message explain any rollback ("balances restored to 03:15 UTC").

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Writing a backup script with no restore script | Always write and schedule the restore test alongside |
| `pg_dump` piped to storage without checking exit codes (`set -o pipefail` missing) | `set -euo pipefail`; verify size and `pg_restore --list` |
| Storing the backup encryption private key on the same server | Public key only on the server |
| Calling a read replica "the backup" | Replicas copy mistakes; keep point-in-time backups |
| Backups with the same cloud credentials as production | Separate, least-privilege, write-only |
| No retention/lifecycle | Lifecycle rules matching the privacy notice |
| `docker volume` snapshot of a running Postgres data directory | Use `pg_dump` or a proper base backup tool |

## More FAQ

**How do I back up SQLite in a desktop app's user data?** That's the user's machine: offer export/backup in the app and, for synced apps, the server copy is the backup. Server-side SQLite: Litestream (above).

**Do I need to back up Stripe data?** Stripe is the system of record for payments; keep your own orders table (backed up) and rely on reconciliation to rebuild gaps. Export reports for accounting yearly (tax record-keeping rules differ: e.g. UK businesses generally keep records ~6 years, US IRS guidance commonly 3–7 years, EU countries vary — check locally).

**How often should the full DR drill run?** Quarterly for anything people pay for, and after any infrastructure change.

## Unverified / changes fast
- R2 bucket lock / object lock behaviour; B2 Object Lock pricing.
- Record-retention periods for tax (vary by country and situation).
- Neon history window, Supabase PITR add-on terms, Fly MPG and PlanetScale backup details.
- R2 versioning/bucket lock features and how they interact with lifecycle rules.
- pgBackRest S3 options for R2 and container setups; Litestream config keys for your version.
- Payment providers' event retention windows for replay.
- Backblaze B2 current storage price.
- `pg_dump --exclude-table-data` pattern matching for partitioned tables (check that child partitions match your pattern).

## Real-world references
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — GitLab.com 2017 database deletion (five backup methods, none worked), UniSuper 2024 (Google deleted the whole private cloud; a second provider saved them), Atlassian 2022 site deletion.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — LastPass 2022: encrypted vault backups stolen from cloud storage; why backup credentials and metadata matter.
- [[Architecture Case Studies - Web, Backend and SaaS]] — GitHub's `mysql1` split and Figma's Postgres scaling: backup and restore at larger sizes.
- [[Reference Repos - Backends and APIs]] — Supabase and Immich ship backup tooling you can read.
- PostgreSQL backup and restore chapter — https://www.postgresql.org/docs/current/backup.html
- pgBackRest user guide — https://pgbackrest.org/user-guide.html
- age — https://github.com/FiloSottile/age

## Sources
- https://www.postgresql.org/about/news/postgresql-19-released-3449/ — PostgreSQL 19 release announcement dated 2026-11-19 (search result, 2026-12-01)
- https://render.com/docs/free — Render free Postgres has no backups and expires (checked 2026-11-27)
- https://developers.cloudflare.com/r2/pricing — R2 costs for backup storage (checked 2026-11-27)
- https://turso.tech/pricing — Turso point-in-time restore windows by plan (checked 2026-11-27)
- https://pgbackrest.org/configuration.html — pgBackRest options (not re-read this pass; verify)
- https://litestream.io/reference/config/ — Litestream config (not re-read this pass; verify)
- https://github.com/FiloSottile/age — age encryption tool (not re-read this pass)

## Related
- [[Discord Bot Architecture and Scaling]] · [[File Storage and CDNs]] · [[Databases SQL Engines and NoSQL]]
- [[Backend & Data MOC]] · [[Deploying Backends Docker PaaS and VPS]] · [[Databases SQL Engines and NoSQL]]
- [[File Storage and CDNs]] · [[GDPR and Data Protection for Small Apps]] · [[Licence Server and Activation Backend]]
- [[Password Manager Architecture]] · [[Offline-first and Sync]] · [[Code Signing and SmartScreen]]
- [[Background Jobs and Queues]] · [[Observability Logs Metrics Traces and Uptime]]
