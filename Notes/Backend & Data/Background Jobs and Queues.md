---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, background-jobs]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Work that shouldn't run inside an HTTP request — licence emails, webhook processing, purges, rollups, backup checks — using Channel<T>, PeriodicTimer, a Postgres skip-locked queue with a full C# worker, the transactional outbox, Hangfire, Quartz.NET, TickerQ and cloud queues, plus the safety rules."
use-when: ["sending a licence email reliably after a purchase", "running a nightly purge or reconciliation", "choosing Hangfire vs Quartz vs a Postgres queue", "processing webhooks asynchronously", "making jobs safe on several instances"]
stack: [csharp, dotnet, aspnet-core, postgres, hangfire, quartz]
level: intermediate
verified: 2026-11-27
---

# Background Jobs and Queues

> [!summary] TL;DR
> - `Channel<T>` fire-and-forget is fine only for work you can afford to lose. Anything tied to **money or licences must be durable**.
> - **Postgres `for update skip locked` + transactional outbox** gives durable, transactional jobs with no new infrastructure. **Hangfire** adds a dashboard and automatic retries. **Quartz.NET** handles complex schedules and clustering.
> - Every job is **idempotent**, has **bounded retries with backoff + jitter**, lands in a **dead-letter list with an alert**, and (if scheduled) pings a **heartbeat**.
> - Pass **IDs, not entities**. Never call external APIs inside a DB transaction; enqueue instead.
> - All mainstream queues are **at-least-once**: expect duplicates.

## Use this note when
- A webhook handler or signup endpoint needs to send email, call an API or do slow work.
- You need recurring tasks (purges, rollups, reconciliation, restore tests).
- You're about to run two instances and need jobs not to double-run.
- Wrong note? Background work *inside the desktop app*: [[IPC and Background Workers]] and [[Concurrency Models - .NET, TypeScript, Python and Luau]]. Webhook specifics: [[Webhooks Receiving and Sending Reliably]]. Email providers: [[Transactional Email for Apps]].

Typical jobs: sending licence emails, processing payment webhooks, rolling up telemetry, purging deleted accounts, verifying backups.

## Pick a tool

| Need | Use |
|---|---|
| Fire-and-forget within one process, losing work on restart is OK (cache warm-up, metrics flush) | `BackgroundService` + `Channel<T>` |
| A periodic task on one instance (clean expired sessions hourly) | `BackgroundService` + `PeriodicTimer` |
| **Durable** jobs that survive restarts, with retries and a dashboard | **Hangfire** |
| Complex schedules (calendars, seconds-level cron, misfire rules), clustering | **Quartz.NET** |
| Modern EF Core-based scheduler | **TickerQ** (newer; evidence mostly from its own docs and blogs) |
| Durable queue with no new infrastructure, inside your Postgres | **`for update skip locked`** table |
| Messaging between services, sagas, outbox built in | Wolverine or MassTransit (*heavier; MassTransit v9 moved to a commercial licence — verify*) |
| Cross-service or very high volume, or decoupled from the API's DB | Cloud queue: Azure Storage Queues / Service Bus, AWS SQS, Cloudflare Queues (pricing not verified here) |
| Scheduled container runs without an always-on worker | Azure Container Apps **Jobs**, Fly Machines on a schedule, GitHub Actions cron (low-stakes only) |

| | Hangfire | Quartz.NET | TickerQ |
|---|---|---|---|
| Model | Enqueue method calls (`BackgroundJob.Enqueue(() => ...)`), recurring jobs via cron | Jobs + triggers + schedulers | Attribute/EF Core-based tickers |
| Storage | SQL Server in core. **Postgres via the community `Hangfire.PostgreSql`**, Redis via community/pro | RAM, or ADO.NET job store (SQL Server, **PostgreSQL**, MySQL, SQLite…) | EF Core (Postgres, SQL Server, SQLite reported) |
| Dashboard | Built in (basic but handy) | None built in (third-party UIs) | Has one (per its docs) |
| Cron | Minute-level | Seconds-level, calendars, time zones | Cron |
| Retries | Automatic (default 10 attempts) | You implement (or re-fire triggers) | Configurable (per docs) |
| Learning curve | Lowest | Highest | Low |
| Licence | LGPL core, paid Pro add-ons | Apache 2.0 | Check NuGet/GitHub (not verified) |

## In-process queue with `Channel<T>`

Not run — check before use.
```csharp
public sealed record EmailJob(string To, string Template, Dictionary<string, string> Data);

public sealed class EmailQueue
{
    private readonly Channel<EmailJob> _ch = Channel.CreateBounded<EmailJob>(
        new BoundedChannelOptions(1_000) { FullMode = BoundedChannelFullMode.Wait });
    public ValueTask EnqueueAsync(EmailJob job, CancellationToken ct) => _ch.Writer.WriteAsync(job, ct);
    public IAsyncEnumerable<EmailJob> ReadAllAsync(CancellationToken ct) => _ch.Reader.ReadAllAsync(ct);
}

public sealed class EmailWorker(EmailQueue queue, IEmailSender sender, ILogger<EmailWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var job in queue.ReadAllAsync(stoppingToken))
        {
            try { await sender.SendAsync(job, stoppingToken); }
            catch (Exception ex) when (ex is not OperationCanceledException)
            { log.LogError(ex, "Email to {Template} failed", job.Template); }   // no retry, no durability
        }
    }
}

builder.Services.AddSingleton<EmailQueue>();
builder.Services.AddHostedService<EmailWorker>();
```

This is fine for non-critical work. **A licence email after a purchase is critical.** Use a durable option, so a deploy at the wrong second doesn't lose a customer's key.

### Periodic task with `PeriodicTimer`

Not run — check before use.
```csharp
public sealed class SessionCleanup(IServiceScopeFactory scopes, ILogger<SessionCleanup> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        do
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();             // DbContext is scoped
                var db = scope.ServiceProvider.GetRequiredService<AppDb>();
                var n = await db.Database.ExecuteSqlAsync($"delete from idempotency_keys where created_at < now() - interval '1 day'", stop);
                log.LogInformation("Purged {Count} idempotency keys", n);
            }
            catch (Exception ex) when (ex is not OperationCanceledException) { log.LogError(ex, "Cleanup failed"); }
        } while (await timer.WaitForNextTickAsync(stop));
    }
}
```

With two instances this runs twice. For idempotent deletes that's harmless; otherwise guard it with a Postgres advisory lock (`select pg_try_advisory_lock(…)`) or use Quartz/Hangfire.

## Postgres as a durable queue (`skip locked`)

No new infrastructure, transactional with your data, and safe with several workers:

```sql
create table jobs (
  id bigint generated always as identity primary key,
  kind text not null,                       -- 'send_license_email', 'purge_account'
  payload jsonb not null,
  run_at timestamptz not null default now(),
  attempts int not null default 0,
  max_attempts int not null default 8,
  locked_until timestamptz,
  done_at timestamptz,
  last_error text,
  dedupe_key text unique                    -- optional: 'license_email:<licenseId>' stops duplicate enqueues
);
create index jobs_ready_idx on jobs (run_at) where done_at is null;

-- Claim up to 10 ready jobs. Concurrent workers skip rows another worker has locked.
with next as (
  select id from jobs
  where done_at is null and run_at <= now()
    and (locked_until is null or locked_until < now())
    and attempts < max_attempts
  order by run_at
  limit 10
  for update skip locked
)
update jobs j
set locked_until = now() + interval '5 minutes', attempts = j.attempts + 1
from next where j.id = next.id
returning j.id, j.kind, j.payload, j.attempts;

-- Success:  update jobs set done_at = now(), locked_until = null where id = $1;
-- Failure:  update jobs set locked_until = null, last_error = $2,
--           run_at = now() + (interval '30 seconds' * power(2, attempts)) where id = $1;   -- exponential backoff
```

Run the claim loop in a `BackgroundService` with a `PeriodicTimer` (every 1–5 s). Use `LISTEN/NOTIFY` for instant pickup if you want it. Jobs that hit `max_attempts` are your **dead-letter list**: alert on them.

### The worker (complete)

Not run — check before use.
```csharp
public sealed record ClaimedJob(long Id, string Kind, JsonDocument Payload, int Attempts);

public interface IJobHandler { string Kind { get; } Task HandleAsync(JsonDocument payload, CancellationToken ct); }

public sealed class JobWorker(NpgsqlDataSource ds, IServiceScopeFactory scopes, ILogger<JobWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(2));
        while (await timer.WaitForNextTickAsync(stop))
        {
            List<ClaimedJob> batch;
            try { batch = await ClaimAsync(stop); }
            catch (Exception ex) when (!stop.IsCancellationRequested) { log.LogError(ex, "Claim failed"); continue; }

            foreach (var job in batch)
            {
                using var activity = AppTelemetry.Source.StartActivity($"job {job.Kind}");
                var started = Stopwatch.GetTimestamp();
                try
                {
                    await using var scope = scopes.CreateAsyncScope();
                    var handler = scope.ServiceProvider.GetServices<IJobHandler>().Single(h => h.Kind == job.Kind);
                    using var jobCt = CancellationTokenSource.CreateLinkedTokenSource(stop);
                    jobCt.CancelAfter(TimeSpan.FromMinutes(4));             // shorter than the 5-minute lock
                    await handler.HandleAsync(job.Payload, jobCt.Token);
                    await CompleteAsync(job.Id, stop);
                    log.LogInformation("Job {JobId} {Kind} ok in {Ms} ms (attempt {Attempt})",
                        job.Id, job.Kind, Stopwatch.GetElapsedTime(started).TotalMilliseconds, job.Attempts);
                }
                catch (Exception ex) when (!stop.IsCancellationRequested)
                {
                    AppTelemetry.JobFailures.Add(1, new KeyValuePair<string, object?>("kind", job.Kind));
                    log.LogWarning(ex, "Job {JobId} {Kind} failed (attempt {Attempt})", job.Id, job.Kind, job.Attempts);
                    await FailAsync(job.Id, ex.Message, stop);
                }
            }
        }
    }

    async Task<List<ClaimedJob>> ClaimAsync(CancellationToken ct)
    {
        await using var cmd = ds.CreateCommand("""
            with next as (
              select id from jobs
              where done_at is null and run_at <= now()
                and (locked_until is null or locked_until < now()) and attempts < max_attempts
              order by run_at limit 10 for update skip locked)
            update jobs j set locked_until = now() + interval '5 minutes', attempts = j.attempts + 1
            from next where j.id = next.id
            returning j.id, j.kind, j.payload::text, j.attempts
            """);
        var list = new List<ClaimedJob>();
        await using var r = await cmd.ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct))
            list.Add(new ClaimedJob(r.GetInt64(0), r.GetString(1), JsonDocument.Parse(r.GetString(2)), r.GetInt32(3)));
        return list;
    }

    async Task CompleteAsync(long id, CancellationToken ct)
    {
        await using var cmd = ds.CreateCommand("update jobs set done_at = now(), locked_until = null where id = $1");
        cmd.Parameters.AddWithValue(id);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    async Task FailAsync(long id, string error, CancellationToken ct)
    {
        // Backoff with jitter: 30 s * 2^attempts, +/- up to 20%
        await using var cmd = ds.CreateCommand("""
            update jobs set locked_until = null, last_error = left($2, 2000),
              run_at = now() + (interval '30 seconds' * power(2, attempts)) * (0.8 + random() * 0.4)
            where id = $1
            """);
        cmd.Parameters.AddWithValue(id);
        cmd.Parameters.AddWithValue(error);
        await cmd.ExecuteNonQueryAsync(ct);
    }
}

// Registration:
// builder.Services.AddNpgsqlDataSource(builder.Configuration.GetConnectionString("Default")!);   // Npgsql.DependencyInjection
// builder.Services.AddScoped<IJobHandler, SendLicenseEmailHandler>();
// builder.Services.AddHostedService<JobWorker>();
```

Dead letters query for a dashboard or alert: `select id, kind, attempts, last_error from jobs where done_at is null and attempts >= max_attempts;`. Clean up `done` jobs older than 30 days with a daily delete (or partition by month).

### The transactional outbox

The problem is "save order, then enqueue email". If the process dies between the two, you get an order with no email. Fix it by inserting the job **in the same transaction** as the business change:

Not run — check before use.
```csharp
await using var tx = await db.Database.BeginTransactionAsync(ct);
db.Orders.Add(order);
db.Licenses.Add(license);
db.Jobs.Add(new Job { Kind = "send_license_email", DedupeKey = $"license_email:{license.Id}",
                      Payload = JsonSerializer.SerializeToDocument(new { license.Id, order.Email }) });
await db.SaveChangesAsync(ct);
await tx.CommitAsync(ct);
```

The same pattern publishes events to an external queue: a relay job reads the outbox table and sends. The `dedupe_key` unique constraint stops a replayed webhook from enqueuing a second email.

## Hangfire

Not run — check before use.
```csharp
// dotnet add package Hangfire.AspNetCore
// dotnet add package Hangfire.PostgreSql
builder.Services.AddHangfire(c => c
    .UseSimpleAssemblyNameTypeSerializer()
    .UseRecommendedSerializerSettings()
    .UsePostgreSqlStorage(o => o.UseNpgsqlConnection(builder.Configuration.GetConnectionString("Default"))));
builder.Services.AddHangfireServer(o => o.WorkerCount = 4);

var app = builder.Build();

// The dashboard's default filter allows only local requests. To use it remotely, replace that filter
// and require your admin policy instead (check the overload in your Hangfire version)
app.MapHangfireDashboard("/admin/jobs", new DashboardOptions { Authorization = [] })
   .RequireAuthorization("admin");

RecurringJob.AddOrUpdate<AccountPurger>("purge-deleted-accounts", p => p.RunAsync(CancellationToken.None), Cron.Daily(3));
RecurringJob.AddOrUpdate<TelemetryRollup>("telemetry-rollup", r => r.RunAsync(CancellationToken.None), Cron.Hourly());

// From a webhook handler:
BackgroundJob.Enqueue<LicenseMailer>(m => m.SendAsync(licenseId, CancellationToken.None));

// Delayed and continuation jobs
var id = BackgroundJob.Schedule<TrialReminder>(r => r.SendAsync(userId, CancellationToken.None), TimeSpan.FromDays(12));
BackgroundJob.ContinueJobWith<Audit>(id, a => a.RecordAsync(userId, "trial.reminder", CancellationToken.None));

// Per-job retry control
public sealed class LicenseMailer(IEmailSender email, AppDb db)
{
    [AutomaticRetry(Attempts = 8, OnAttemptsExceeded = AttemptsExceededAction.Fail)]
    public async Task SendAsync(Guid licenseId, CancellationToken ct)
    {
        var lic = await db.Licenses.Include(l => l.Order).SingleAsync(l => l.Id == licenseId, ct);
        if (lic.EmailSentAt is not null) return;                 // idempotent
        await email.SendLicenseAsync(lic, ct);
        lic.EmailSentAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
    }
}
```

- Job arguments are serialised. Pass **IDs, not entities**, and keep them small.
- Hangfire retries failed jobs automatically (default 10 attempts with increasing delays). Make jobs idempotent.
- Version your job method signatures carefully. Queued jobs from the previous release still reference the old ones.
- `MapHangfireDashboard` requires a recent Hangfire.AspNetCore. Older code uses `app.UseHangfireDashboard(path, options)` with an `IDashboardAuthorizationFilter`.
- Hangfire's `CancellationToken.None` placeholder is replaced with a real shutdown token at run time.
- Hangfire uses its own schema (`hangfire` by default with Hangfire.PostgreSql); it creates tables on start unless you disable that.

## Quartz.NET

Not run — check before use.
```csharp
// dotnet add package Quartz.Extensions.Hosting
builder.Services.AddQuartz(q =>
{
    var key = new JobKey("nightly-backup-verify");
    q.AddJob<BackupVerifyJob>(o => o.WithIdentity(key));
    q.AddTrigger(t => t.ForJob(key)
        .WithIdentity("nightly-backup-verify-trigger")
        .WithCronSchedule("0 30 4 * * ?", x => x.InTimeZone(TimeZoneInfo.Utc)));   // sec min hour dom mon dow
    // For multiple instances: q.UsePersistentStore(s => { s.UsePostgres(cs); s.UseClustering(); ... });
});
builder.Services.AddQuartzHostedService(o => o.WaitForJobsToComplete = true);

[DisallowConcurrentExecution]
public sealed class BackupVerifyJob(IBackupChecker checker) : IJob
{
    public Task Execute(IJobExecutionContext ctx) => checker.RestoreLatestToScratchAndCountRowsAsync(ctx.CancellationToken);
}
```

The persistent store needs Quartz's SQL schema scripts. They ship in the Quartz repo, so run them as a migration. Misfire instructions (`WithMisfireHandlingInstructionFireAndProceed` etc.) decide what happens when the app was down at trigger time.

## TickerQ (newer option)
TickerQ is an EF Core-based scheduler with cron and one-off "time tickers", source-generated job discovery and a dashboard, per its docs. It's attractive if you want jobs stored with EF migrations. Evidence is mostly from its own site and blogs; check its licence, maintenance activity and .NET 10 support on NuGet/GitHub before betting a paid product on it.

## Cloud queues (when to bother)

| Use a managed queue when… | Stay with Postgres/Hangfire when… |
|---|---|
| Producers and consumers are different services, or you have several | It's one API, and jobs touch the same DB |
| Volume or bursts would load your primary DB (telemetry firehose) | Hundreds to thousands of jobs per hour |
| You use serverless consumers (Azure Functions queue trigger, Lambda + SQS, Cloudflare Queues + Workers) | You run an always-on container |

All mainstream queues are **at-least-once**. You will see duplicates, so make handlers idempotent anyway. A common edge pattern: a Cloudflare Worker receives webhooks, verifies the signature, drops the event on a Cloudflare Queue, and your API (or another Worker) consumes it — so webhook intake survives your API being down (see [[Webhooks Receiving and Sending Reliably]]).

## Rules for every job

1. **Idempotent.** Running twice gives the same result: check `done` flags, use unique constraints, use upserts.
2. **Small payloads**: IDs, not documents.
3. **Bounded retries with exponential backoff and jitter**, then dead-letter plus an alert.
4. **Timeouts and cancellation** on every external call (email API, payment API). The job timeout is shorter than its lock.
5. **Observability:** log job ID, kind, attempt and duration. Expose a "failed jobs" metric (see [[Observability Logs Metrics Traces and Uptime]]).
6. **Heartbeat for scheduled jobs:** ping an uptime monitor's heartbeat URL on success, so silence alerts you.
7. **Safe on N instances:** use clustered stores or `skip locked`. `[DisallowConcurrentExecution]` for singletons.
8. **Graceful shutdown:** honour the stopping token. Platform deploys send SIGTERM and wait a short grace period (`HostOptions.ShutdownTimeout`, default 30 s in recent .NET — *verify*).
9. **Poison messages:** a job that always fails must not block others. Order by `run_at`, not by ID only, and cap attempts.
10. **Separate the classification of errors:** permanent (bad data, 4xx from a provider) → fail fast to dead-letter; transient (timeouts, 5xx, 429) → retry.

## Jobs a paid desktop app backend usually has

| Job | Trigger | Notes |
|---|---|---|
| Send licence/receipt email | Payment webhook (outbox) | Critical. Durable, retried, deduped |
| Reconcile payments | Daily | Compare provider orders with `orders`, then alert on gaps |
| Purge soft-deleted accounts after N days | Daily | GDPR erasure (see [[GDPR and Data Protection for Small Apps]]) |
| Drop old telemetry partitions / create next month's | Monthly | Retention |
| Verify the last backup by restoring it | Nightly/weekly | See [[Backups and Disaster Recovery]] |
| Expire unused activations / offline tokens | Daily | See [[Licence Server and Activation Backend]] |
| Remove orphaned uploads from R2 | Daily | See [[File Storage and CDNs]] |
| Trial reminder / expiry emails | Delayed job | Respect marketing consent rules |
| Purge idempotency keys and processed webhook payloads | Daily | Keep tables small |
| Export user data on request | On demand | 202 + job + presigned link |

## Decision guide

| If… | Then… |
|---|---|
| Losing the work is fine | `Channel<T>` |
| Simple hourly task, idempotent | `PeriodicTimer` |
| Durable jobs, want a UI, minimal code | Hangfire + Hangfire.PostgreSql |
| Durable jobs, no new libraries | `skip locked` table + worker above |
| Exact schedules, calendars, clustering | Quartz.NET with the ADO store |
| Multiple services / huge volume | A managed queue |
| Scheduled batch with no always-on API | ACA Jobs / scheduled machines |

## Worked example

**Goal:** an example Discord bot (or a mobile/desktop app) sends opt-in usage-event batches (about 50,000 events a day). Raw events must land fast, an hourly job rolls them up into a small table for the admin dashboard, raw rows older than 30 days are dropped, and the rollup must not double-count when two API instances run or a run is retried.

**Step 1 — tables.** Raw events partitioned by day (cheap to drop), and a rollup keyed so re-running an hour overwrites rather than adds.

Not run — check before use.
```sql
create table telemetry_events (
  install_id uuid not null,
  name text not null,
  app_version text not null,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now()
) partition by range (received_at);
-- a monthly maintenance job creates tomorrow's partition, e.g.:
create table telemetry_events_2026_11_29 partition of telemetry_events
  for values from ('2026-11-29') to ('2026-11-30');

create table telemetry_hourly (
  hour timestamptz not null,
  name text not null,
  app_version text not null,
  events bigint not null,
  installs bigint not null,
  primary key (hour, name, app_version)
);
```

**Step 2 — ingest writes with `COPY`, not row-by-row inserts.** The endpoint validates, then binary-copies the batch.

Not run — check before use.
```csharp
public async Task IngestAsync(NpgsqlDataSource ds, Guid installId, string version, IReadOnlyList<TelemetryEvent> events, CancellationToken ct)
{
    await using var conn = await ds.OpenConnectionAsync(ct);
    await using var w = await conn.BeginBinaryImportAsync(
        "copy telemetry_events (install_id, name, app_version, occurred_at) from stdin (format binary)", ct);
    foreach (var e in events)
    {
        await w.StartRowAsync(ct);
        await w.WriteAsync(installId, NpgsqlTypes.NpgsqlDbType.Uuid, ct);
        await w.WriteAsync(e.Name, NpgsqlTypes.NpgsqlDbType.Text, ct);
        await w.WriteAsync(version, NpgsqlTypes.NpgsqlDbType.Text, ct);
        await w.WriteAsync(e.OccurredAt, NpgsqlTypes.NpgsqlDbType.TimestampTz, ct);
    }
    await w.CompleteAsync(ct);
}
```

**Step 3 — the rollup job is idempotent by construction.** It recomputes a whole hour and upserts, so running it twice, or after late events arrive, gives the same answer. An advisory lock stops two instances running it at once.

Not run — check before use.
```csharp
public sealed class TelemetryRollupJob(NpgsqlDataSource ds, TimeProvider clock, ILogger<TelemetryRollupJob> log, IHttpClientFactory http) : BackgroundService
{
    const long LockId = 0x5E1E_0001;

    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(10), clock);
        while (await timer.WaitForNextTickAsync(stop))
        {
            try { await RunOnceAsync(stop); }
            catch (Exception ex) when (!stop.IsCancellationRequested) { log.LogError(ex, "Rollup failed"); }
        }
    }

    async Task RunOnceAsync(CancellationToken ct)
    {
        await using var conn = await ds.OpenConnectionAsync(ct);
        await using (var l = new NpgsqlCommand($"select pg_try_advisory_lock({LockId})", conn))
            if (!(bool)(await l.ExecuteScalarAsync(ct))!) return;            // another instance has it
        try
        {
            // Recompute the previous 3 hours to absorb late arrivals
            await using var cmd = new NpgsqlCommand("""
                insert into telemetry_hourly (hour, name, app_version, events, installs)
                select date_trunc('hour', occurred_at), name, app_version, count(*), count(distinct install_id)
                from telemetry_events
                where received_at >= date_trunc('hour', now()) - interval '3 hours'
                  and occurred_at >= date_trunc('hour', now()) - interval '3 hours'
                  and occurred_at <  date_trunc('hour', now())
                group by 1, 2, 3
                on conflict (hour, name, app_version)
                do update set events = excluded.events, installs = excluded.installs
                """, conn) { CommandTimeout = 120 };
            var rows = await cmd.ExecuteNonQueryAsync(ct);
            log.LogInformation("Rollup upserted {Rows} rows", rows);
            await http.CreateClient().GetAsync(Environment.GetEnvironmentVariable("ROLLUP_HEARTBEAT_URL"), ct);   // silence = alert
        }
        finally
        {
            await using var u = new NpgsqlCommand($"select pg_advisory_unlock({LockId})", conn);
            await u.ExecuteScalarAsync(ct);
        }
    }
}
```

**Step 4 — retention is a partition drop, not a `delete`.** A daily job runs `drop table if exists telemetry_events_2026_10_29;` for the day that just passed 30 days, which is instant and leaves no bloat.

**Step 5 — TypeScript alternative.** If the ingest lives in a Node service, `pg-boss` gives the same Postgres-backed queue with schedules.

Not run — check before use.
```ts
import PgBoss from "pg-boss";

const boss = new PgBoss(process.env.DATABASE_URL!);
await boss.start();
await boss.createQueue("telemetry-rollup");
await boss.schedule("telemetry-rollup", "5 * * * *");          // 5 past every hour, UTC
await boss.work("telemetry-rollup", async () => {
  await rollupLastThreeHours();                                 // same idempotent upsert SQL as above
});
// check the current pg-boss major version's API (createQueue/work signatures changed between v9 and v10)
```

**Step 6 — test the "twice" case.** Run `RunOnceAsync` twice against a seeded hour in an integration test (Testcontainers Postgres) and assert `telemetry_hourly` totals are unchanged by the second run.

## Pitfalls
- **Fire-and-forget `Task.Run` in an endpoint.** Lost on restart, exceptions vanish, DbContext disposed. Fix: enqueue durably.
- **Calling the email API inside the DB transaction.** Fix: outbox.
- **Passing entities as job arguments** (stale data, huge payloads). Fix: IDs.
- **Lock shorter than the job** → two workers run it. Fix: job timeout < lock duration.
- **No dead-letter alert** → failures pile up silently. Fix: alert on `attempts >= max_attempts`.
- **Changing a Hangfire job method signature** while old jobs are queued. Fix: keep the old method until the queue drains.
- **Jobs that resolve scoped services from the root provider.** Fix: create a scope per job.
- **Recurring job on every instance** without clustering. Fix: Hangfire/Quartz cluster or advisory lock.

## Checklist
- [ ] Money/licence work goes through a durable queue
- [ ] Every handler idempotent (flag, unique key or upsert)
- [ ] Retries bounded, backoff with jitter, dead-letter alert
- [ ] Heartbeats for scheduled jobs
- [ ] Dashboard (if any) behind the admin policy
- [ ] Graceful shutdown tested (deploy during a running job)

## Quick reference

| API | Purpose |
|---|---|
| `Channel.CreateBounded<T>(...)` | In-memory queue with backpressure |
| `PeriodicTimer.WaitForNextTickAsync` | Simple interval loop |
| `for update skip locked` | Concurrent-safe claim in Postgres |
| `BackgroundJob.Enqueue/Schedule/ContinueJobWith` | Hangfire |
| `RecurringJob.AddOrUpdate` | Hangfire cron |
| `[AutomaticRetry(Attempts = n)]` | Hangfire retries |
| `[DisallowConcurrentExecution]`, `UseClustering()` | Quartz singletons and clusters |

## FAQ

**How many jobs can a Postgres `skip locked` queue handle?** Comfortably thousands per minute on a small VPS, which is far beyond a solo product's licence emails and webhook processing. Purge done rows and keep the partial index, and it stays fast.

**Do I need Hangfire if I write the worker above?** No. Hangfire buys you a dashboard, automatic retries and less code. Pick one approach and use it everywhere so you have one place to look when something fails.

**What happens to running jobs during a deploy?** The host signals the stopping token and waits for `HostOptions.ShutdownTimeout`. Jobs that don't finish keep their lock until it expires and are retried, which is why handlers must be idempotent.

**Where should scheduled jobs run on a PaaS that sleeps idle apps?** Not in the sleeping web process. Use an always-on worker, ACA Jobs, a scheduled Fly Machine, or a cron that calls a protected endpoint. See [[Deploying Backends Docker PaaS and VPS]].

**Do job tables need backing up?** Yes; they're in the same database, so normal backups cover them. After a restore, expect some jobs to rerun (idempotency again) and run payment reconciliation. See [[Backups and Disaster Recovery]].

**Can job payloads hold personal data?** Keep them to IDs. If a payload must carry an email or a licence key, scrub it after success (see [[Transactional Email for Apps]]) and delete done jobs after 30 days for GDPR data minimisation.

**What about game leaderboard resets each season?** A scheduled job at season end copies the final top 100 into a `season_results` table, then starts a new season number. Never `truncate` the live table; the new season simply uses a new key.

**Is MassTransit still free?** MassTransit v9 moved to a commercial licence (**unverified** terms). Wolverine (MIT) or the Postgres queue above avoid the question for a solo app.

## What great looks like

| Area | Acceptance check |
|---|---|
| Durability | Kill the worker (`kill -9`) mid-job in staging; the job reruns after its lock expires and the effect happens once |
| Idempotency | Every handler has a documented idempotency mechanism (unique key, `*_at` flag, upsert, provider idempotency key) and a test that runs it twice |
| Retry policy | Per job kind: max attempts, backoff formula, which errors are permanent; written next to the handler |
| Dead letters | Jobs over max attempts are visible (dashboard/admin page/SQL view), alert within 15 minutes, and can be retried after a fix |
| Scheduling | Every recurring job has a heartbeat check; cron expressions state their time zone (UTC by default) |
| Multi-instance | Two workers running; no job runs twice concurrently; singletons use a lock |
| Shutdown | Deploy during a long job: worker stops claiming, finishes or releases within the grace period |
| Backpressure | Queue depth and age of oldest job are metrics; alert when the oldest ready job is older than N minutes |
| Retention | Done jobs deleted (or payloads scrubbed) after a set period |
| Transactions | No external API call happens inside a DB transaction; outbox used where a DB write and a message must both happen |

## The same choices in Node and Python

| Need | Node / TypeScript | Python |
|---|---|---|
| Durable queue in Postgres | **pg-boss**, **Graphile Worker** | **Procrastinate**; or the raw SQL above with `asyncpg` |
| Redis-based queue | **BullMQ** (with Valkey/Redis) | **arq** (asyncio), **RQ**, **Dramatiq**, **Taskiq** |
| Big ecosystem, many workers, complex routing | BullMQ Pro / RabbitMQ (`amqplib`) | **Celery** (+ Redis/RabbitMQ) |
| Postgres extension queue | **PGMQ** (SQS-like API inside Postgres) from any language | Same |
| Durable workflows (multi-step, sleeps of days, human waits) | Temporal, Inngest, Trigger.dev, Hatchet, DBOS Transact | Temporal, Hatchet, DBOS Transact, Prefect (data pipelines) |
| Edge/serverless | Cloudflare Queues + Workers, Vercel/Netlify background functions, Upstash QStash | AWS Lambda + SQS, Cloud Tasks |

**Default picks:** if Postgres already holds your data, start with **pg-boss** or **Graphile Worker** (Node) or **Procrastinate** (Python) for transactional enqueue. Choose **BullMQ** when you already run Valkey/Redis and need high throughput, rate-limited queues or job flows. Reach for **durable workflow engines** when a process spans days (trial → reminder → expiry) and you'd otherwise hand-build state machines.

Not run — check before use.
```ts
// Node: pg-boss v10+ (queues must be created before use), transactional-ish enqueue next to your write
import PgBoss from "pg-boss";
const boss = new PgBoss({ connectionString: process.env.DATABASE_URL, schema: "pgboss" });
boss.on("error", (e) => log.error({ err: e }, "pg-boss error"));
await boss.start();
await boss.createQueue("send-licence-email", { retryLimit: 8, retryBackoff: true, retryDelay: 30,
                                               expireInSeconds: 120, deadLetter: "dead-letters" });
await boss.createQueue("dead-letters");

// Producer (inside the webhook worker, after the order row is committed)
await boss.send("send-licence-email", { orderId }, { singletonKey: `licence-email:${orderId}` });   // dedupe while queued

// Consumer
await boss.work<{ orderId: string }>("send-licence-email", { batchSize: 5 }, async (jobs) => {
  for (const job of jobs) await sendLicenceEmailOnce(job.data.orderId);   // checks email_sent_at first
});
```

Not run — check before use.
```python
# Python: Procrastinate (Postgres) with FastAPI — defer inside the same transaction as your write (check API names)
import procrastinate
app_jobs = procrastinate.App(connector=procrastinate.PsycopgConnector())

@app_jobs.task(name="send_licence_email", queue="email", retry=procrastinate.RetryStrategy(max_attempts=8, exponential_wait=30))
async def send_licence_email(order_id: str) -> None:
    await send_licence_email_once(order_id)          # idempotent: guarded by orders.email_sent_at

@app_jobs.periodic(cron="0 3 * * *")                 # 03:00 UTC daily
@app_jobs.task(name="purge_done_jobs", queueing_lock="purge_done_jobs")
async def purge_done_jobs(timestamp: int) -> None:
    ...

# In the request/worker: await send_licence_email.defer_async(order_id=str(order.id))
# Run workers: procrastinate --app=app.jobs.app_jobs worker
```

## Push notifications are jobs too

Mobile push (APNs for iOS, FCM for Android/web) belongs in the queue: fan-out can be large, providers rate-limit, and tokens go stale.

- **Store device tokens** per user with `platform`, `token`, `last_seen_at`, `app_version`; unique on `token`.
- **Fan-out job** splits recipients into batches (e.g. 500) and enqueues one send job per batch.
- **Handle provider feedback:** APNs `410 Unregistered` / FCM `UNREGISTERED` → delete the token; `429`/`5xx` → retry with backoff.
- **Collapse keys / thread IDs** so ten updates don't produce ten banners.
- **Quiet hours and preferences** live in your DB and are checked in the job, not at enqueue time.
- **No personal data in the payload** beyond what's needed on the lock screen; fetch details when the app opens.

## Second worked example — Discord bot reminders and giveaways across shards

**Situation (example):** users run `/remind in:3d text:"renew domain"` and moderators run `/giveaway end:24h`. The bot runs 8 shards in 2 processes and redeploys several times a week. Architecture context: [[Discord Bot Architecture and Scaling]].

1. **Never `setTimeout` for anything longer than seconds.** Timers die with the process on every deploy. Store `reminders(id, user_id, channel_id, guild_id, due_at, text, sent_at)` and `giveaways(id, guild_id, channel_id, message_id, ends_at, drawn_at, winner_ids)`.
2. **One scheduler, not one per shard.** A single worker process (or a leader chosen with `pg_try_advisory_lock`) claims due rows with `for update skip locked`, ordered by `due_at`, limit 100, every 5–10 s.
3. **Delivery through REST, not the gateway.** The worker posts via Discord's REST API with the bot token, so it doesn't need to be the shard that owns the guild. Respect Discord's per-route rate limits (use the library's REST client with its built-in bucket handling) and back off on 429.
4. **Idempotent draw.** `update giveaways set drawn_at = now(), winner_ids = $2 where id = $1 and drawn_at is null returning id` — only the winner of that update announces. A re-run after a crash finds `drawn_at` set and skips.
5. **Permanent vs transient errors.** 403/404 (channel deleted, bot kicked, missing permission) → mark failed, don't retry; DM the user if possible. 5xx/429 → retry with backoff.
6. **Fairness and audit:** store entrants' IDs at draw time and the random seed source; moderators can re-roll, which records a new draw row instead of overwriting.
7. **Late jobs after downtime:** when the worker comes back, it sends overdue reminders with "(delayed)" if more than 10 minutes late, and skips ones more than 7 days overdue with a notice.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `setTimeout`/`asyncio.sleep`/`Task.Delay` for future work | Persist `run_at`; scheduler claims due rows |
| `node-cron` / APScheduler in every web instance | One scheduler (leader lock) or a clustered scheduler |
| Enqueuing before the DB transaction commits (worker can't find the row) | Enqueue in the same transaction (Postgres queue) or after commit via outbox |
| Retrying 4xx validation errors forever | Classify errors; permanent → dead-letter immediately |
| Huge payloads (whole order object, base64 files) | IDs only; fetch in the handler |
| No visibility into failures | Dead-letter view + alert + "retry" admin action |
| Using Redis without persistence for BullMQ jobs that matter | AOF persistence on, or a Postgres queue for money/licence work |
| Celery tasks receiving ORM objects | Primitive arguments (IDs) only |

## More FAQ

**pg-boss vs BullMQ?** pg-boss if Postgres is your only datastore and volume is moderate; BullMQ for higher throughput, rate-limited queues and parent/child flows when you already run Valkey/Redis.

**When is Temporal (or Inngest, Hatchet, DBOS) worth it?** When a business process has many steps with waits and compensation (onboarding drips, multi-day trials, order fulfilment across vendors). For "send an email after payment", a queue is enough.

**How do I schedule per-user local-time jobs (8 am in their time zone)?** Store the user's IANA zone, compute the next UTC `run_at` when scheduling, and recompute after each run (DST changes).

## Unverified / changes fast
- pg-boss option names (`retryBackoff`, `deadLetter`, `singletonKey`) in the current major; Procrastinate decorator/API names.
- APNs/FCM error code names (as remembered).
- TickerQ's licence and maturity.
- MassTransit's licensing change for v9 (commercial) — verify before adopting.
- `HostOptions.ShutdownTimeout` default value in .NET 10.
- Hangfire current version and dashboard mapping API names.
- pg-boss API changes between majors (`createQueue` required from v10, as remembered).

## Real-world references
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — exponential backoff with jitter, priority queues and timer wheels behind these schedulers.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Shopify's modular monolith and Stripe's idempotency keys: background work done without a microservice zoo.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Inngest feature-flag vendor outage (2026-07) and retry storms after outages.
- [[Reference Repos - Backends and APIs]] — eShop's outbox/integration-event pattern and Lago's job pipeline.
- Postgres `SELECT ... FOR UPDATE SKIP LOCKED` — https://www.postgresql.org/docs/current/sql-select.html
- Hangfire docs — https://docs.hangfire.io/
- Quartz.NET docs — https://www.quartz-scheduler.net/documentation/

## Sources
- https://code-maze.com/chsarp-the-differences-between-quartz-net-and-hangfire/ — Hangfire vs Quartz (earlier pass)
- https://boldsign.com/blogs/aspnet-core-background-jobs-hosted-services-hangfire-quartz/ — hosted services vs libraries (earlier pass)
- https://discuss.hangfire.io/t/hangfire-vs-quarz-net/859 — community comparison (earlier pass)
- https://tickerq.arcenox.com/comparison/comparison-other-libraries.html — TickerQ comparison (earlier pass)
- https://antondevtips.com/blog/tickerq-the-modern-dotnet-job-scheduler-that-beats-quartz-and-hangfire — TickerQ overview (earlier pass)
- https://www.nuget.org/packages/TickerQ — TickerQ package (earlier pass)
- https://wirefuture.com/post/background-jobs-in-net-hangfire-vs-quartz-vs-worker-services — options overview (earlier pass)
- https://learn.microsoft.com/en-us/azure/container-apps/billing — ACA jobs billed at active rate (checked 2026-11)

## Related
- [[Change Data Capture and Event Streams from Postgres]] (outbox + CDC, slots) (added 2026-12-01)
- [[Notification System Backend - Inbox, Preferences and Fan-out]] · [[CSV Import, Export and Bulk Data Operations]] (added 2026-12-01)
- [[Discord Bot Architecture and Scaling]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[Transactional Email for Apps]]
- [[Backend & Data MOC]] · [[Webhooks Receiving and Sending Reliably]] · [[Transactional Email for Apps]]
- [[Licence Server and Activation Backend]] · [[Backups and Disaster Recovery]] · [[GDPR and Data Protection for Small Apps]]
- [[Observability Logs Metrics Traces and Uptime]] · [[Databases SQL Engines and NoSQL]] · [[Caching and Scaling Just Enough]]
- [[IPC and Background Workers]] · [[Concurrency Models - .NET, TypeScript, Python and Luau]] · [[Error Handling Result Types and Resilience]]
