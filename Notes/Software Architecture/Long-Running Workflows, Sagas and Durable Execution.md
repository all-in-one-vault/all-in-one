---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [software, architecture, workflows, sagas, durable-execution, process-manager, compensation, idempotency]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "How to design multi-step processes that outlive one request or one app session (checkout and fulfilment, trial-to-paid, onboarding drips, installers, batch migrations, Roblox trades): workflow state as data, process managers vs choreography, sagas with compensation, step checkpoints, idempotency keys, timers and human waits, versioning running workflows, and when to adopt Temporal, DBOS, Inngest or a hand-rolled Postgres/SQLite runner, with C#, TypeScript, Python and Luau code."
use-when: ["a feature has several steps that call different systems and any step can fail halfway", "a process must wait hours or days (trial expiry, reminder emails, approval) and survive restarts and deploys", "money, licences or items move between parties and must never be half-done", "a client app runs a long job (install, migration, bulk export) that must resume after a crash or sleep", "deciding between a durable workflow engine and a table plus a worker"]
stack: [csharp, dotnet, typescript, node, python, luau, roblox, postgres, sqlite, temporal, dbos, inngest]
level: advanced
---

# Long-Running Workflows, Sagas and Durable Execution

> [!summary] TL;DR
> - A **workflow** is any process with more than one step that must finish *as a whole* even if the process, the machine or a remote service dies in the middle. If you cannot answer "what happens if the app crashes between step 2 and step 3?", you have an accidental workflow.
> - **Make workflow state explicit data**: one row per run with `status`, `current_step`, `attempt`, `next_run_at`, `input`, and per-step results. A worker advances it one step at a time. That single table gives you resume, retry, timers, an admin view and an audit trail.
> - **Sagas replace distributed transactions.** Each step has a **compensation** (refund, release reservation, revoke key). On failure, run compensations for completed steps in reverse order. Steps that cannot be undone (email sent) go *last*, after the "pivot" step.
> - **Every step must be idempotent**: pass a stable idempotency key derived from `workflowId + stepName` to every external call (Stripe, licence server, DataStore), so a retry after a crash does not double-charge or double-grant.
> - **Orchestrate by default** (one process manager owns the sequence). Use choreography (services reacting to each other's events) only for loose, optional reactions.
> - **Hand-roll first** (a `workflow_runs` table + `FOR UPDATE SKIP LOCKED` worker, or SQLite in a client app). Adopt **Temporal, DBOS, Inngest, Restate or Hatchet** when you have many workflow types, waits of days, human approvals, or need replay-level visibility; check each engine's determinism rules and pricing before committing.

## Use this note when

- A feature reads like "charge → create licence → email key → add to CRM", "reserve item → take currency → grant item → log", or "download → verify → extract → migrate → swap".
- Something "sometimes half-happens": the customer was charged but got no key, the item left one inventory and never arrived in the other, the installer left a half-copied folder.
- A process waits: "send a reminder 3 days after signup unless they activated", "cancel the order if not approved in 48 hours".
- **Read instead:** [[Background Jobs and Queues]] for single-step jobs and queue products, [[State Machines for Apps and Games]] for in-memory modes, [[Pipelines and Middleware Architecture]] for streaming many items through stages, [[Background Scheduling and Timers in Client Apps]] for recurring timers, [[Webhooks Receiving and Sending Reliably]] for the inbound edge, [[Event-Driven Design Inside an App]] for the outbox pattern inside one process.

## Vocabulary in one table

| Term | Meaning | Example |
|---|---|---|
| Workflow run | One execution of a defined multi-step process | Order #8812's fulfilment |
| Step / activity | One unit of work with side effects, retried on its own | "Create licence on licence server" |
| Orchestration | A single coordinator decides the next step | A `FulfilmentWorkflow` class |
| Choreography | Each service reacts to events; no coordinator | `PaymentSucceeded` → licence service listens |
| Process manager | The coordinator object/row in orchestration | `workflow_runs` row + handler |
| Saga | A sequence of local transactions with compensations instead of one big transaction | Reserve → charge → grant, undo in reverse |
| Compensation | A semantic undo for a completed step | Refund, release stock, revoke key |
| Pivot step | The point of no return; after it, steps must be retried until they succeed, never compensated | Payment captured and receipt emailed |
| Durable execution | Engine records each step result so a crashed workflow resumes from the last completed step | Temporal, DBOS, Inngest, Restate |
| Timer / durable sleep | A wait stored as data (`next_run_at`), not a `Task.Delay` in memory | "Wait 3 days" |
| Signal / event wait | The workflow pauses until an external event arrives (approval, webhook) | `waitForEvent("approved")` |
| Idempotency key | Stable token that makes a repeated call a no-op | `order-8812:create-licence` |

## Why "just call the functions in order" fails

```text
async Task FulfilAsync(order):
    await payments.CaptureAsync(order)      // 1. succeeds
    await licences.CreateAsync(order)       // 2. process killed by deploy here
    await email.SendKeyAsync(order)         // 3. never runs
```

What goes wrong, in order of frequency:

1. **Crash between steps.** Deploys, OS sleep, app closed, out-of-memory, Roblox server shutdown. In-memory progress is lost; nothing knows step 2 is pending.
2. **Retry repeats completed steps.** A naive "retry the whole thing" captures payment twice.
3. **Ambiguous failure.** A timeout on step 2 does not mean step 2 failed. The licence may exist. Without an idempotency key, retrying creates a second licence.
4. **Waits held in memory.** `await Task.Delay(TimeSpan.FromDays(3))` dies with the process.
5. **No visibility.** Support cannot see that order #8812 is stuck at "create licence, attempt 7, last error 503".

The fix for all five is the same: **persist the workflow's position and each step's outcome, and make each step safe to repeat.**

## Decision guide: which mechanism

| Situation | Use | Why |
|---|---|---|
| One side effect, retry until it works | A durable job ([[Background Jobs and Queues]]) | No coordination needed |
| 2–6 steps, one service, minutes of total time | Hand-rolled process manager on your DB (this note's code) | Cheapest; you already have the DB |
| Steps across your services + third parties, compensations needed | Orchestrated saga (hand-rolled or engine) | One place owns the sequence and the undo |
| Waits of hours/days, reminders, approvals, many workflow types | Durable execution engine (Temporal, DBOS, Inngest, Restate, Hatchet) | Timers, signals, replay, UI for free |
| Optional reactions (analytics, notifications) that must not block the main flow | Choreography via outbox events | Loose coupling, failures stay local |
| Client app long job (install, migration, export) | Journal file / SQLite table of steps + resume on start | No server; survives crash and sleep |
| Roblox cross-server trade or purchase | Server-side step log in a DataStore keyed by trade ID + `UpdateAsync` per step | DataStore is the only durable store |
| Single DB, all steps are DB writes | **One DB transaction**, not a saga | Sagas are for when one transaction is impossible |

> [!tip] Rule of thumb
> If every step writes to the same database, use one transaction. Sagas are only for steps that span systems that cannot share a transaction (payment provider, email, another service, a DataStore key per player).

## Orchestration vs choreography

| | Orchestration (process manager) | Choreography (events) |
|---|---|---|
| Who knows the sequence | One workflow definition | Spread across subscribers |
| Adding a step | Edit one file | Add a subscriber; sequence becomes implicit |
| Seeing where a run is | One row / one engine UI | Reconstruct from logs across services |
| Compensation | Coordinator runs undo in reverse | Each service must listen for failure events |
| Coupling | Coordinator depends on step APIs | Services depend on event schemas |
| Good for | Checkout, onboarding, trades, installs | "Also do X when Y happened" side reactions |
| Failure mode | Coordinator is a bottleneck if badly built | "Event spaghetti": nobody knows the full flow |

**Default:** orchestrate the core flow; publish events from it (via outbox) for optional reactions. This is what most real systems converge to.

## Designing a workflow: the seven questions

Answer these in the workflow's doc comment or ADR ([[Architecture Decision Records]]) before writing code:

1. **Steps and owners.** List each step, which system it touches, and whether it is reversible.
2. **Pivot.** Which step is the point of no return? Put irreversible, user-visible steps (emails, push notifications, public posts) after it.
3. **Compensations.** For each reversible step before the pivot, what is the semantic undo? (A refund is not a deletion: the charge still shows on the statement.)
4. **Idempotency.** What key does each step send? Does the remote API honour it, and for how long (Stripe keeps keys for at least 24 hours, from memory; **unverified** exact window)?
5. **Retry policy per step.** Max attempts, backoff, which errors are retryable (timeouts, 5xx, 429) vs permanent (validation, 4xx except 408/429).
6. **Timeouts and waits.** Total deadline for the run; per-step timeout; durable sleeps.
7. **Visibility.** What does support see? What can they do (retry step, skip step, cancel and compensate)?

### Example step table: paid desktop-app licence purchase

| # | Step | System | Reversible? | Compensation | Idempotency key |
|---|---|---|---|---|---|
| 1 | Record order (pending) | Own DB | Yes | Mark cancelled | order ID (PK) |
| 2 | Verify payment captured | Payment provider (webhook already arrived) | n/a (read) | none | provider event ID |
| 3 | Create licence | Licence server | Yes | Revoke licence | `order:{id}:licence` |
| 4 | Mark order fulfilled | Own DB | — | — | **pivot** |
| 5 | Email licence key | Email provider | No | — (retry only) | `order:{id}:email` |
| 6 | Add to newsletter (if opted in) | Email marketing tool | Yes | Unsubscribe | `order:{id}:list` |

Steps 5 and 6 come after the pivot: they are retried, never compensated. Step 6 failing must never undo the purchase.

## Workflow state as data

A schema that works for SQLite (client apps) and Postgres (servers):

```sql
-- Not run — check before use.
CREATE TABLE workflow_runs (
  id              TEXT PRIMARY KEY,          -- UUIDv7 or business ID ("order:8812")
  workflow_type   TEXT NOT NULL,             -- "licence-purchase"
  workflow_version INTEGER NOT NULL,         -- definition version the run started on
  status          TEXT NOT NULL,             -- running | waiting | compensating | completed | failed | cancelled
  current_step    INTEGER NOT NULL DEFAULT 0,
  attempt         INTEGER NOT NULL DEFAULT 0,
  next_run_at     TIMESTAMP NOT NULL,        -- when the worker may pick it up (timers live here)
  locked_until    TIMESTAMP,                 -- lease so two workers do not run the same row
  input_json      TEXT NOT NULL,
  state_json      TEXT NOT NULL DEFAULT '{}',-- step outputs (licence key ID, refund ID, ...)
  last_error      TEXT,
  created_at      TIMESTAMP NOT NULL,
  updated_at      TIMESTAMP NOT NULL
);
CREATE INDEX ix_workflow_due ON workflow_runs (status, next_run_at);

CREATE TABLE workflow_steps (               -- append-only history for support and audits
  run_id     TEXT NOT NULL REFERENCES workflow_runs(id),
  step_index INTEGER NOT NULL,
  step_name  TEXT NOT NULL,
  attempt    INTEGER NOT NULL,
  outcome    TEXT NOT NULL,                 -- ok | retry | failed | compensated | skipped
  detail     TEXT,
  at         TIMESTAMP NOT NULL
);
```

Key properties:

- **`next_run_at` is the timer.** "Wait 3 days" = set `status='waiting'`, `next_run_at = now + 3 days`. The worker polls due rows. No in-memory sleeps.
- **`locked_until` is a lease**, not a lock held forever. A crashed worker's lease expires and another worker resumes the run.
- **`state_json` carries step outputs** forward (the licence ID created in step 3 is needed to revoke it in compensation).
- **`workflow_version`** lets old runs finish on the old definition while new runs use the new one.

Picking due work on Postgres:

```sql
-- Not run — check before use.
UPDATE workflow_runs
SET locked_until = now() + interval '2 minutes', attempt = attempt + 1, updated_at = now()
WHERE id IN (
  SELECT id FROM workflow_runs
  WHERE status IN ('running','waiting','compensating')
    AND next_run_at <= now()
    AND (locked_until IS NULL OR locked_until < now())
  ORDER BY next_run_at
  LIMIT 10
  FOR UPDATE SKIP LOCKED
)
RETURNING *;
```

On SQLite (single process, client app), a plain `SELECT ... WHERE next_run_at <= ?` inside a `BEGIN IMMEDIATE` transaction is enough because only one worker runs.

## Code: C# hand-rolled orchestrator (.NET 10)

Not run — check before use. A small engine: a workflow definition is an ordered list of steps, each with `Execute` and optional `Compensate`. The runner persists after every step.

```csharp
// Not run — check before use.
// .NET 10, C# 14. Persistence is abstracted behind IWorkflowStore (Postgres/SQLite impl not shown).
using System.Text.Json;
using System.Text.Json.Nodes;

public enum RunStatus { Running, Waiting, Compensating, Completed, Failed, Cancelled }

public sealed record WorkflowRun(
    string Id, string Type, int Version, RunStatus Status, int CurrentStep, int Attempt,
    DateTimeOffset NextRunAt, JsonObject Input, JsonObject State, string? LastError);

public sealed class StepContext(WorkflowRun run, TimeProvider clock, CancellationToken ct)
{
    public WorkflowRun Run => run;
    public JsonObject State => run.State;
    public CancellationToken Ct => ct;
    public DateTimeOffset Now => clock.GetUtcNow();
    /// Stable per run + step: send this to every external API that supports idempotency.
    public string IdempotencyKey(string stepName) => $"{run.Id}:{stepName}";
}

public abstract record StepResult
{
    public sealed record Done : StepResult;
    public sealed record WaitUntil(DateTimeOffset When) : StepResult;      // durable sleep
    public sealed record Retry(string Reason, TimeSpan? After = null) : StepResult;
    public sealed record Fail(string Reason) : StepResult;                 // permanent: compensate
}

public sealed record WorkflowStep(
    string Name,
    Func<StepContext, Task<StepResult>> Execute,
    Func<StepContext, Task>? Compensate = null,
    bool IsPivot = false,
    int MaxAttempts = 8);

public sealed record WorkflowDefinition(string Type, int Version, IReadOnlyList<WorkflowStep> Steps);

public interface IWorkflowStore
{
    Task<IReadOnlyList<WorkflowRun>> LeaseDueAsync(int max, TimeSpan lease, CancellationToken ct);
    Task SaveAsync(WorkflowRun run, string stepName, string outcome, string? detail, CancellationToken ct);
}

public sealed class WorkflowRunner(
    IWorkflowStore store,
    IReadOnlyDictionary<(string, int), WorkflowDefinition> definitions,
    TimeProvider clock,
    ILogger<WorkflowRunner> log)
{
    public async Task TickAsync(CancellationToken ct)
    {
        foreach (var run in await store.LeaseDueAsync(10, TimeSpan.FromMinutes(2), ct))
        {
            if (!definitions.TryGetValue((run.Type, run.Version), out var def))
            {
                log.LogError("No definition for {Type} v{Version}; run {RunId} parked", run.Type, run.Version, run.Id);
                continue; // leave it; an operator must deploy the old definition or migrate the run
            }
            await AdvanceAsync(def, run, ct);
        }
    }

    private async Task AdvanceAsync(WorkflowDefinition def, WorkflowRun run, CancellationToken ct)
    {
        if (run.Status == RunStatus.Compensating) { await CompensateAsync(def, run, ct); return; }

        var step = def.Steps[run.CurrentStep];
        var ctx = new StepContext(run, clock, ct);
        StepResult result;
        try { result = await step.Execute(ctx); }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            result = new StepResult.Retry(ex.Message); // unknown errors are treated as transient
        }

        var now = clock.GetUtcNow();
        switch (result)
        {
            case StepResult.Done:
                var next = run.CurrentStep + 1;
                var done = next >= def.Steps.Count;
                await store.SaveAsync(run with
                {
                    CurrentStep = next, Attempt = 0, LastError = null,
                    Status = done ? RunStatus.Completed : RunStatus.Running,
                    NextRunAt = now
                }, step.Name, "ok", null, ct);
                break;

            case StepResult.WaitUntil w:
                await store.SaveAsync(run with { Status = RunStatus.Waiting, NextRunAt = w.When, Attempt = 0 },
                    step.Name, "wait", w.When.ToString("O"), ct);
                break;

            case StepResult.Retry r when run.Attempt < step.MaxAttempts || PastPivot(def, run):
                // After the pivot we never give up: retry with capped backoff and alert instead.
                var delay = r.After ?? Backoff(run.Attempt);
                await store.SaveAsync(run with { NextRunAt = now + delay, LastError = r.Reason },
                    step.Name, "retry", r.Reason, ct);
                break;

            case StepResult.Retry r:
                await StartCompensationAsync(run, step.Name, $"gave up after {run.Attempt} attempts: {r.Reason}", ct);
                break;

            case StepResult.Fail f when PastPivot(def, run):
                log.LogCritical("Permanent failure after pivot in {RunId} at {Step}: {Reason}", run.Id, step.Name, f.Reason);
                await store.SaveAsync(run with { Status = RunStatus.Failed, LastError = f.Reason }, step.Name, "failed", f.Reason, ct);
                break;

            case StepResult.Fail f:
                await StartCompensationAsync(run, step.Name, f.Reason, ct);
                break;
        }
    }

    private Task StartCompensationAsync(WorkflowRun run, string stepName, string reason, CancellationToken ct) =>
        store.SaveAsync(run with
        {
            Status = RunStatus.Compensating,
            CurrentStep = run.CurrentStep - 1,   // compensate completed steps only
            Attempt = 0, LastError = reason, NextRunAt = clock.GetUtcNow()
        }, stepName, "failed", reason, ct);

    private async Task CompensateAsync(WorkflowDefinition def, WorkflowRun run, CancellationToken ct)
    {
        if (run.CurrentStep < 0)
        {
            await store.SaveAsync(run with { Status = RunStatus.Cancelled }, "compensation", "completed", null, ct);
            return;
        }
        var step = def.Steps[run.CurrentStep];
        try
        {
            if (step.Compensate is not null) await step.Compensate(new StepContext(run, clock, ct));
            await store.SaveAsync(run with { CurrentStep = run.CurrentStep - 1, Attempt = 0, NextRunAt = clock.GetUtcNow() },
                step.Name, "compensated", null, ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // Compensations must also be retried until they succeed; alert after N attempts.
            await store.SaveAsync(run with { NextRunAt = clock.GetUtcNow() + Backoff(run.Attempt), LastError = ex.Message },
                step.Name, "retry-compensation", ex.Message, ct);
        }
    }

    // True once a pivot step has COMPLETED (a step before the current one).
    // The pivot step itself may still fail and compensate the steps before it.
    private static bool PastPivot(WorkflowDefinition def, WorkflowRun run)
    {
        for (var i = 0; i < run.CurrentStep && i < def.Steps.Count; i++)
            if (def.Steps[i].IsPivot) return true;
        return false;
    }

    private static TimeSpan Backoff(int attempt)
    {
        var seconds = Math.Min(Math.Pow(2, attempt) * 5, 3600);           // 5 s, 10 s, 20 s ... capped at 1 h
        var jitter = Random.Shared.NextDouble() * seconds * 0.2;          // ±20 % spreads retries
        return TimeSpan.FromSeconds(seconds + jitter);
    }
}
```

Defining the licence purchase workflow:

```csharp
// Not run — check before use.
public static class LicencePurchaseWorkflow
{
    public static WorkflowDefinition Create(ILicenceClient licences, IEmailClient email, IOrderRepo orders) =>
        new("licence-purchase", Version: 2,
        [
            new("create-licence",
                Execute: async ctx =>
                {
                    var orderId = (string)ctx.Run.Input["orderId"]!;
                    var res = await licences.CreateAsync(orderId, ctx.IdempotencyKey("create-licence"), ctx.Ct);
                    if (res.IsPermanentError) return new StepResult.Fail(res.Error!);
                    ctx.State["licenceId"] = res.LicenceId;
                    return new StepResult.Done();
                },
                Compensate: async ctx =>
                {
                    if (ctx.State["licenceId"] is { } id)
                        await licences.RevokeAsync((string)id!, ctx.IdempotencyKey("revoke-licence"), ctx.Ct);
                }),

            new("mark-fulfilled", IsPivot: true,
                Execute: async ctx =>
                {
                    await orders.MarkFulfilledAsync((string)ctx.Run.Input["orderId"]!, ctx.Ct); // idempotent UPDATE
                    return new StepResult.Done();
                }),

            new("email-key",
                Execute: async ctx =>
                {
                    await email.SendLicenceAsync((string)ctx.Run.Input["orderId"]!, ctx.IdempotencyKey("email-key"), ctx.Ct);
                    return new StepResult.Done();
                }),
        ]);
}
```

Run the runner from a `BackgroundService` with a `PeriodicTimer` (see [[Concurrency Models - .NET, TypeScript, Python and Luau]]). Start a run inside the same DB transaction that records the order (outbox-style), so "order exists but no workflow" cannot happen.

> [!warning] The `PastPivot` helper above is deliberately simple. Test it with a table of (current step, pivot index) cases; off-by-one errors here decide whether you refund a delivered order.

## Code: TypeScript workflow with durable steps (Node 26, Postgres)

Not run — check before use. The same idea as a "step memo": each step's result is stored by name, so re-running the workflow function skips completed steps. This is the core trick behind DBOS, Inngest and Restate, in miniature.

```ts
// Not run — check before use. Node 26, TypeScript 7, pg 8.x.
import { Pool } from "pg";

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

export class StepRetry extends Error { constructor(msg: string, public afterMs?: number) { super(msg); } }
export class StepFail extends Error {}
export class Sleep extends Error { constructor(public until: Date) { super("sleep"); } }

export interface Ctx {
  runId: string;
  input: Record<string, Json>;
  /** Runs fn once per (runId, name). Replays return the stored result. */
  step<T extends Json>(name: string, fn: (idemKey: string) => Promise<T>): Promise<T>;
  /** Durable sleep: throws Sleep the first time, returns once the time has passed. */
  sleepUntil(name: string, until: Date): Promise<void>;
}

export function makeCtx(db: Pool, runId: string, input: Record<string, Json>): Ctx {
  return {
    runId, input,
    async step(name, fn) {
      const prev = await db.query(
        "select output from workflow_step_results where run_id=$1 and step_name=$2", [runId, name]);
      if (prev.rowCount) return prev.rows[0].output;
      const output = await fn(`${runId}:${name}`);
      // insert ... on conflict do nothing: a concurrent replay cannot record a second result
      await db.query(
        `insert into workflow_step_results(run_id, step_name, output, at)
         values ($1,$2,$3, now()) on conflict do nothing`, [runId, name, JSON.stringify(output)]);
      return output;
    },
    async sleepUntil(name, until) {
      const due = await this.step(`${name}:due`, async () => until.toISOString());
      if (Date.now() < Date.parse(due as string)) throw new Sleep(new Date(due as string));
    },
  };
}

// A trial-to-paid onboarding workflow for a SaaS.
export async function trialWorkflow(ctx: Ctx, deps: {
  email: { send(to: string, template: string, idem: string): Promise<void> };
  billing: { isSubscribed(userId: string): Promise<boolean> };
  accounts: { downgrade(userId: string, idem: string): Promise<void> };
}) {
  const userId = ctx.input.userId as string;
  const emailAddr = ctx.input.email as string;
  const start = new Date(ctx.input.startedAt as string);
  const day = 24 * 60 * 60 * 1000;

  await ctx.step("welcome", async (k) => { await deps.email.send(emailAddr, "welcome", k); return true; });

  await ctx.sleepUntil("wait-day-3", new Date(start.getTime() + 3 * day));
  const paidDay3 = await ctx.step("check-day-3", () => deps.billing.isSubscribed(userId));
  if (paidDay3) return "converted";
  await ctx.step("tips", async (k) => { await deps.email.send(emailAddr, "tips", k); return true; });

  await ctx.sleepUntil("wait-day-13", new Date(start.getTime() + 13 * day));
  const paidDay13 = await ctx.step("check-day-13", () => deps.billing.isSubscribed(userId));
  if (paidDay13) return "converted";
  await ctx.step("ending-soon", async (k) => { await deps.email.send(emailAddr, "trial-ending", k); return true; });

  await ctx.sleepUntil("wait-day-14", new Date(start.getTime() + 14 * day));
  const paidDay14 = await ctx.step("check-day-14", () => deps.billing.isSubscribed(userId));
  if (paidDay14) return "converted";
  await ctx.step("downgrade", async (k) => { await deps.accounts.downgrade(userId, k); return true; });
  return "expired";
}

// Worker: lease due runs, execute the function from the top, translate exceptions into row updates.
export async function runDue(db: Pool, deps: Parameters<typeof trialWorkflow>[1]) {
  const { rows } = await db.query(`
    update workflow_runs set locked_until = now() + interval '2 minutes', attempt = attempt + 1
    where id in (select id from workflow_runs
      where status in ('running','waiting') and next_run_at <= now()
        and (locked_until is null or locked_until < now())
      order by next_run_at limit 10 for update skip locked)
    returning id, input_json, attempt`);
  for (const r of rows) {
    const ctx = makeCtx(db, r.id, r.input_json);
    try {
      const result = await trialWorkflow(ctx, deps);
      await db.query(`update workflow_runs set status='completed', state_json=$2, locked_until=null where id=$1`,
        [r.id, JSON.stringify({ result })]);
    } catch (e) {
      if (e instanceof Sleep) {
        await db.query(`update workflow_runs set status='waiting', next_run_at=$2, attempt=0, locked_until=null where id=$1`,
          [r.id, e.until]);
      } else if (e instanceof StepFail || r.attempt >= 10) {
        await db.query(`update workflow_runs set status='failed', last_error=$2, locked_until=null where id=$1`,
          [r.id, String(e)]);
      } else {
        const backoffMs = e instanceof StepRetry && e.afterMs ? e.afterMs : Math.min(2 ** r.attempt * 5000, 3_600_000);
        await db.query(`update workflow_runs set next_run_at = now() + ($2 || ' milliseconds')::interval,
                        last_error=$3, locked_until=null where id=$1`, [r.id, String(backoffMs), String(e)]);
      }
    }
  }
}
```

**The determinism rule** (also enforced by Temporal and similar engines): the workflow function must make the *same sequence of step calls* on every replay. Do not branch on `Date.now()`, `Math.random()` or a fresh DB read *outside* a step. Put any non-deterministic value inside `ctx.step(...)` so it is recorded once and replayed.

## Code: Python saga with compensation (asyncio, 3.14)

Not run — check before use. An in-process saga for a CLI or worker where the orchestration fits in one call but each step hits a different system. The journal makes it resumable.

```python
# Not run — check before use. Python 3.14, stdlib only (sqlite3 + asyncio).
from __future__ import annotations
import asyncio, json, sqlite3, time
from dataclasses import dataclass, field
from typing import Awaitable, Callable

Action = Callable[[dict], Awaitable[dict | None]]

@dataclass
class Step:
    name: str
    run: Action
    undo: Action | None = None
    pivot: bool = False

@dataclass
class Saga:
    run_id: str
    steps: list[Step]
    db: sqlite3.Connection
    state: dict = field(default_factory=dict)

    def _done(self) -> set[str]:
        rows = self.db.execute(
            "select step, output from saga_journal where run_id=? and outcome='ok'", (self.run_id,)).fetchall()
        for step, out in rows:
            if out:
                self.state.update(json.loads(out))
        return {r[0] for r in rows}

    def _log(self, step: str, outcome: str, output: dict | None = None) -> None:
        with self.db:  # one transaction per journal line
            self.db.execute(
                "insert into saga_journal(run_id, step, outcome, output, at) values (?,?,?,?,?)",
                (self.run_id, step, outcome, json.dumps(output) if output else None, time.time()))

    async def execute(self, retries: int = 5) -> str:
        done = self._done()
        completed: list[Step] = [s for s in self.steps if s.name in done]
        passed_pivot = any(s.pivot for s in completed)
        for step in self.steps:
            if step.name in done:
                continue
            for attempt in range(retries if not passed_pivot else 10_000):
                try:
                    out = await step.run({**self.state, "idem": f"{self.run_id}:{step.name}"})
                    if out:
                        self.state.update(out)
                    self._log(step.name, "ok", out)
                    completed.append(step)
                    passed_pivot = passed_pivot or step.pivot
                    break
                except PermanentError as e:
                    self._log(step.name, "failed", {"error": str(e)})
                    if passed_pivot:
                        raise  # never compensate after the pivot: alert a human
                    await self._compensate(completed)
                    return "compensated"
                except Exception as e:  # transient
                    self._log(step.name, "retry", {"error": repr(e), "attempt": attempt})
                    await asyncio.sleep(min(2 ** attempt, 60))
            else:
                await self._compensate(completed)
                return "compensated"
        return "completed"

    async def _compensate(self, completed: list[Step]) -> None:
        for step in reversed(completed):
            if step.undo is None:
                continue
            while True:  # compensations retry until they succeed
                try:
                    await step.undo({**self.state, "idem": f"{self.run_id}:undo:{step.name}"})
                    self._log(step.name, "compensated")
                    break
                except Exception as e:
                    self._log(step.name, "retry-undo", {"error": repr(e)})
                    await asyncio.sleep(30)

class PermanentError(Exception):
    """Raise for validation or 4xx errors that a retry will not fix."""

SCHEMA = """create table if not exists saga_journal(
  run_id text not null, step text not null, outcome text not null, output text, at real not null)"""
```

Use: a Discord bot's "buy role with coins" command reserves coins in its DB, calls the Discord API to add the role, then commits the purchase. If the role grant fails permanently (missing permission), the coin reservation is released.

## Code: Luau, a Roblox trade as a saga

Not run — check before use. Two players' inventories live under different DataStore keys, so one atomic write is impossible. The trade record is the process manager; each player's `UpdateAsync` checks whether the trade ID has already been applied, which makes every step idempotent.

```lua
--!strict
-- Not run — check before use. Server Script. Assumes a profile layer (e.g. ProfileStore) is NOT used for
-- the cross-player part; inventories here are plain DataStore keys for clarity.
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")

local Inventories = DataStoreService:GetDataStore("Inventories_v3")
local Trades = DataStoreService:GetDataStore("Trades_v1")

type Trade = {
	id: string,
	a: number, b: number,                 -- user IDs
	itemFromA: string, itemFromB: string, -- unique item instance IDs
	status: "pending" | "removedA" | "removedB" | "grantedA" | "done" | "compensating" | "cancelled",
	createdAt: number,
}

-- Each inventory keeps a bounded list of applied trade step IDs, making steps idempotent.
local function applyToInventory(userId: number, stepId: string, mutate: (inv: any) -> boolean): boolean
	local ok, result = pcall(function()
		return Inventories:UpdateAsync(tostring(userId), function(inv)
			inv = inv or { items = {}, applied = {} }
			if table.find(inv.applied, stepId) then
				return inv -- already applied: no-op, still a success
			end
			if not mutate(inv) then
				return nil -- abort write: precondition failed (item missing)
			end
			table.insert(inv.applied, stepId)
			if #inv.applied > 200 then table.remove(inv.applied, 1) end
			return inv
		end)
	end)
	return ok and result ~= nil
end

local function saveTrade(t: Trade)
	Trades:SetAsync(t.id, t)
end

local function removeItem(itemId: string)
	return function(inv): boolean
		local i = table.find(inv.items, itemId)
		if not i then return false end
		table.remove(inv.items, i)
		return true
	end
end

local function addItem(itemId: string)
	return function(inv): boolean
		table.insert(inv.items, itemId)
		return true
	end
end

-- Advance a trade one step at a time; safe to call again after a server crash (resume from status).
local function advance(t: Trade)
	if t.status == "pending" then
		if applyToInventory(t.a, t.id .. ":removeA", removeItem(t.itemFromA)) then
			t.status = "removedA"; saveTrade(t)
		else
			t.status = "cancelled"; saveTrade(t); return
		end
	end
	if t.status == "removedA" then
		if applyToInventory(t.b, t.id .. ":removeB", removeItem(t.itemFromB)) then
			t.status = "removedB"; saveTrade(t)
		else
			t.status = "compensating"; saveTrade(t)
		end
	end
	if t.status == "compensating" then
		-- Give A's item back. Retried until it succeeds; never leave an item in limbo.
		while not applyToInventory(t.a, t.id .. ":refundA", addItem(t.itemFromA)) do task.wait(5) end
		t.status = "cancelled"; saveTrade(t); return
	end
	-- Pivot passed: both items removed. From here, only retry forward.
	if t.status == "removedB" then
		while not applyToInventory(t.a, t.id .. ":grantA", addItem(t.itemFromB)) do task.wait(5) end
		t.status = "grantedA"; saveTrade(t)
	end
	if t.status == "grantedA" then
		while not applyToInventory(t.b, t.id .. ":grantB", addItem(t.itemFromA)) do task.wait(5) end
		t.status = "done"; saveTrade(t)
	end
end

local function startTrade(a: Player, b: Player, itemFromA: string, itemFromB: string)
	local t: Trade = {
		id = HttpService:GenerateGUID(false), a = a.UserId, b = b.UserId,
		itemFromA = itemFromA, itemFromB = itemFromB, status = "pending", createdAt = os.time(),
	}
	saveTrade(t)  -- record intent BEFORE touching inventories
	task.spawn(advance, t)
end

return { startTrade = startTrade, advance = advance }
```

On server start, a recovery job lists unfinished trades (keep their IDs in a per-player "openTrades" field or a MemoryStore sorted map) and calls `advance` on each. Session-locked profiles (ProfileStore) complicate this: a player in another server holds the lock, so cross-server grants usually go through a per-player "pending grants" queue applied on their next load. See [[DataStores, Session Locking and ProfileStore]] and [[Client-Server Architecture and Remote Security]].

## Durable execution engines compared

| Engine | Model | Where state lives | Languages | Good fit | Watch for |
|---|---|---|---|---|---|
| **Temporal** | Workflow code replayed from event history; activities do side effects | Temporal cluster (self-host) or Temporal Cloud | Go, Java, TypeScript, Python, .NET, PHP, Ruby | Many workflow types, multi-week flows, polyglot teams | Strict determinism rules; operating the cluster; Cloud priced per action (**check current pricing**) |
| **DBOS Transact** | Decorated functions; step results checkpointed in **your Postgres** | Your Postgres | TypeScript, Python, Go, Java (**unverified** Go/Java status) | Teams already on Postgres who want no extra infra | Library-level; your DB load grows with step count |
| **Inngest** | Event-triggered functions with `step.run`, `step.sleep`, `step.waitForEvent` | Inngest Cloud or self-hosted server | TypeScript first; Python, Go | Serverless/Next.js apps, drips, AI agent steps | Hosted dependency; pricing per step/run |
| **Restate** | Durable handlers with journaled side effects, virtual objects with keyed state | Restate server (single binary) | TypeScript, Java/Kotlin, Python, Go, Rust | Low-latency durable RPC, keyed actors | Newer ecosystem |
| **Hatchet** | Postgres-backed task queue + DAG workflows | Hatchet server on Postgres | Python, TypeScript, Go | Queue-heavy work that grew into workflows | Overlaps with plain queues |
| **Azure Durable Functions / Durable Task** | Orchestrator functions replayed from history | Azure Storage / Netherite / MSSQL / Durable Task Scheduler | C#, JS/TS, Python, Java, PowerShell | .NET shops on Azure | Azure coupling; replay determinism |
| **AWS Step Functions** | JSON state machine (ASL) calling Lambdas/services | AWS | Any (via Lambda) | AWS-native orchestration with a visual graph | Logic in JSON; per-transition pricing |
| **Cloudflare Workflows** | `step.do` / `step.sleep` in Workers | Cloudflare | TypeScript/JS (Python **unverified**) | Apps already on Workers | Platform limits per step (**check**) |
| **Hand-rolled table + worker** | This note's code | Your DB | Any | 1–5 workflow types, small team | You build the UI, versioning and tooling |

2026 status notes (secondary sources, **unverified** details): Temporal's Replay 2026 conference (May 2026) announced serverless workers, standalone activities and workflow streams in preview; DBOS shipped a Postgres-backed drop-in for Temporal-style Python workflows (reported 2026-07-20). Re-check each project's changelog before relying on a feature.

**Adoption test** — move from hand-rolled to an engine when two or more are true:

- More than ~5 workflow types, or new ones added monthly.
- Waits longer than a day are common, or you need `waitForEvent`/signals with timeouts.
- Support keeps asking "where is run X?" and your admin view cannot answer.
- You keep re-implementing versioning, replay or child workflows.

## Versioning workflows that are already running

A 14-day trial workflow started today runs on today's code for two weeks. Changing the step list breaks it.

| Change | Safe? | How |
|---|---|---|
| Change a step's internals (better error handling) | Usually | Keep name and output shape |
| Add a step at the end | Yes for hand-rolled; engines may need a version gate | Old runs simply finish earlier |
| Insert/remove/reorder steps | **No** | Bump `workflow_version`; keep the old definition until old runs drain |
| Rename a step | **No** (memoised results keyed by name) | Treat as remove + add, with a version bump |
| Change compensation | Yes, if old state still has what the new code reads | Tolerant reads of `state_json` |

Patterns: (1) **version per run** (`workflow_version` column, a registry of definitions keyed by `(type, version)`), (2) **patch markers** (`if (ctx.version >= 3) { ... }` inside one definition: Temporal's `patched()` / `GetVersion` APIs work this way), (3) **drain then delete**: monitor "runs on v1" and delete v1 code when it hits zero. Same principles as [[Local Data Migration and Versioned Formats]].

## Client-side long jobs: installers, migrations, bulk exports

Desktop and mobile apps run workflows too, without a server:

- **Journal on disk.** Write `jobs/{id}.json` (or a SQLite row) with step index and outputs *before* each side effect and update it *after*. On startup, resume unfinished jobs.
- **Make each step restartable.** Copy to a temp path, then atomic rename (`File.Move(tmp, dest, overwrite: true)` / `os.replace`). Downloads resume with HTTP `Range` + a hash check.
- **Sleep/resume and app close.** Treat "app closed" as a crash. Never rely on `Closing` handlers to finish work. See [[Background Scheduling and Timers in Client Apps]].
- **User-visible progress** comes from the journal, not from in-memory counters, so the progress bar is right after a restart.
- **Rollback** for upgrades: keep the previous version until the new one has started successfully once (the "pivot" is "new version launched and reported healthy"). See [[Auto-Update Options]].

## What great looks like

- [ ] Every multi-step process with external side effects has a named workflow type, a step table and a documented pivot.
- [ ] Workflow state is persisted after every step; no `Task.Delay`/`setTimeout` longer than a few seconds holds business state.
- [ ] Every external call carries an idempotency key derived from run ID + step name, and the remote side honours it (or you check before acting).
- [ ] Compensations exist for every reversible pre-pivot step and are themselves idempotent and retried until they succeed.
- [ ] Retries use capped exponential backoff with jitter and classify errors as transient or permanent.
- [ ] Runs carry a definition version; old definitions stay deployed until their runs drain.
- [ ] An admin view lists stuck runs (`status in (running, waiting) and updated_at < now() - 1h`) with retry/skip/cancel buttons that are audited.
- [ ] Tests cover: crash after each step (resume), duplicate delivery (idempotency), permanent failure at each step (compensation), and replay determinism.
- [ ] Alerts fire on runs past the pivot that keep failing, because those need a human.

## Worked example

### SaaS: Stripe checkout to provisioned workspace

**Before.** A webhook handler for `checkout.session.completed` did everything inline: create the workspace, invite the buyer, create a Stripe subscription item for seats, send a welcome email. When the email provider timed out, the handler returned 500, Stripe retried, and the retry created a second workspace. Twice a month, a customer had two workspaces and two seat items.

**After.**

1. The webhook handler verifies the signature, inserts `(provider_event_id)` into a `processed_events` table (unique), and inserts a `workflow_runs` row of type `provision-workspace` **in the same transaction**. It returns 200 in under 100 ms. See [[Webhooks Receiving and Sending Reliably]].
2. Steps: `create-workspace` (idempotency key = checkout session ID; the insert uses `ON CONFLICT (checkout_session_id) DO NOTHING RETURNING id`, then a select), `add-owner`, `set-seat-quantity` (Stripe call with `Idempotency-Key: {runId}:seats`), **pivot** `mark-active`, then `welcome-email` and `crm-sync` after the pivot.
3. Compensations: `create-workspace` → mark workspace `deleted_pending`; `set-seat-quantity` → set quantity back. A permanent failure before the pivot (for example, a fraud flag) refunds through a separate `refund` workflow, never inline.
4. The admin back office ([[Admin Back-Office]]) lists runs with their step history; support can retry a failed step after fixing the cause.

**Result.** Duplicate workspaces dropped to zero; email outages now delay welcome emails instead of failing purchases. The team stayed on the hand-rolled runner because it has three workflow types.

### Desktop tool: resumable library migration in a photo organiser

**Before.** Version 3 moved thumbnails into a new folder layout and rewrote the SQLite catalogue in one loop. A laptop sleeping mid-migration left half the thumbnails moved and the catalogue pointing at old paths.

**After.**

- A `migration_jobs` table holds `(job_id, step, cursor, status)`. Steps: `backup-catalogue` → `copy-thumbnails` (cursor = last processed photo ID, batches of 500) → `verify-copies` (hash sample) → **pivot** `switch-catalogue-paths` (one SQLite transaction) → `delete-old-thumbnails` (retry only).
- Each batch commits the cursor in the same transaction as its rows. On launch, an unfinished job resumes from its cursor with a "Finishing upgrade… 62 %" banner.
- Compensation before the pivot is simply "delete the new copies"; the old layout is untouched, so the app keeps working on the old paths.

**Result.** Sleep, crash or force-quit during the upgrade costs at most one batch of rework.

### Also applies to: a Discord bot's scheduled giveaway

Start → wait until end time (durable `next_run_at`) → pick winners (store the seed and result in a step) → announce (idempotent: store the message ID, edit instead of re-posting on retry) → DM winners (after pivot, retried). A bot restart mid-giveaway resumes at the right step. See [[Discord Bot Architecture and Scaling]].

## Telling an AI agent

```markdown
## Workflow rules
- Any process with 2+ external side effects is a workflow: persist a run row and advance one step at a time.
- Never hold business waits in memory (no long Task.Delay / setTimeout / asyncio.sleep); store next_run_at.
- Every external call gets an idempotency key "{runId}:{stepName}". Check the provider supports it.
- Each pre-pivot step needs a compensation; post-pivot steps are retried forever with alerts, never compensated.
- Non-deterministic values (now, random, DB reads used for branching) are captured inside a recorded step.
- Changing step order or names requires a workflow_version bump; keep old definitions until runs drain.
- Webhook handlers only verify, dedupe and enqueue the workflow in one transaction, then return 2xx.
```

### Common AI mistakes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Doing all steps inline in the webhook handler | Provider retries re-run completed steps | Dedupe + enqueue workflow, return 2xx fast |
| "Retry the whole function" with Polly around a multi-step method | Re-executes completed side effects | Retry per step; persist progress |
| Generating a new GUID per attempt as the idempotency key | Key changes on retry, so no dedupe | Derive from run ID + step name |
| Compensating by deleting rows | Loses audit trail; refund still needed | Semantic undo (refund, revoke, mark cancelled) |
| Sending the confirmation email before payment capture | Cannot unsend | Irreversible steps after the pivot |
| `await Task.Delay(TimeSpan.FromDays(3))` | Lost on restart | `next_run_at` + poller or engine timer |
| Branching on `DateTime.Now` inside Temporal/DBOS workflow code | Breaks replay | Engine's time API or capture in a step |
| Using a saga where one DB transaction would do | Extra complexity, weaker consistency | One transaction when all writes hit one DB |
| No version on workflow definitions | Deploy breaks in-flight runs | `workflow_version` + drain |
| Compensation that can fail once and stop | Leaves money or items in limbo | Retry compensations until success; alert |

## FAQ

**Is a saga the same as a state machine?**
A saga *is* a state machine whose states are "after step N" and "compensating step N", with state persisted. Use [[State Machines for Apps and Games]] for the in-memory modelling, this note for durability and compensation.

**Choreography is more "microservices". Why default to orchestration?**
Because a small team needs to see and fix a stuck process in one place. Choreography spreads the sequence across subscribers and makes "where is order 8812?" a log-search exercise.

**What if the remote API has no idempotency support?**
Read before write: query "does a licence for order 8812 exist?" before creating, and store the remote ID in step state immediately after creation. Accept a tiny window and reconcile with a nightly job.

**How long should compensations retry?**
Until they succeed, with alerting after a threshold (for example, 1 hour). A compensation that gives up is a data-loss bug.

**Can I use Hangfire continuations or BullMQ flows instead?**
Yes for short chains without waits or compensation. They model "job B after job A" but not "undo A if C fails" or "wait 3 days unless event X". See [[Background Jobs and Queues]].

**Do I need exactly-once?**
No system gives true exactly-once delivery across a network. You get **at-least-once delivery + idempotent steps = effectively once**.

**Where do I put workflow code in the project?**
In the application layer next to use cases (`Features/Purchases/LicencePurchaseWorkflow.cs`), with steps calling ports. The runner is infrastructure. See [[Architecture Styles for Small Apps]].

## Pitfalls

- **The orphan run.** Order saved, workflow enqueue failed (two separate writes). Always create the run in the same transaction as the triggering record, or use an outbox.
- **Lease shorter than a step.** A 2-minute lease on a 5-minute step lets a second worker start the same step. Size leases above the step timeout, or heartbeat to extend.
- **Unbounded step history.** Append-only `workflow_steps` grows forever; archive completed runs older than N days.
- **Compensating after the pivot.** Refunding a customer who already received the key. Mark the pivot explicitly and test it.
- **Workflows that call workflows synchronously.** Use child runs with their own rows and a parent waiting on a "child completed" event.
- **Large payloads in workflow state.** Store references (blob keys), not files. Engines cap payload sizes (Temporal's default limits are in the MB range; **check current limits**).
- **Ignoring time zones in waits.** "Remind at 9 am local" needs the user's IANA zone stored with the run.
- **Roblox server shutdown.** `BindToClose` gives about 30 seconds (**check current limit**); do not start new trade steps after shutdown begins; rely on recovery on the next server.

## Checklist

- [ ] Step table with systems, reversibility, compensation and idempotency key per step
- [ ] Pivot step marked and covered by a unit test
- [ ] Run row created atomically with the triggering record
- [ ] Worker uses leases + `SKIP LOCKED` (server) or a single worker (client)
- [ ] Backoff with jitter; transient vs permanent error classification
- [ ] Admin view + audited manual actions
- [ ] Version column and a drain dashboard
- [ ] Crash-after-each-step test and duplicate-delivery test

## Quick reference

| Need | Hand-rolled | Temporal | DBOS | Inngest |
|---|---|---|---|---|
| Step | `ctx.step(name, fn)` / step list | Activity | `@DBOS.step()` / `DBOS.runStep` | `step.run(name, fn)` |
| Sleep | `next_run_at` | `workflow.sleep` / `Workflow.Sleep` | `DBOS.sleep` | `step.sleep` / `step.sleepUntil` |
| Wait for event | poll a table / signal row | Signals, `condition()` | `DBOS.recv` | `step.waitForEvent` |
| Idempotency | key = run+step | Activity ID + your key | workflow ID | event ID + step ID |
| Versioning | `workflow_version` | `patched()` / `GetVersion` / worker versioning | app version per workflow (**unverified**) | function versions (**unverified**) |
| Visibility | admin page | Web UI | console / tables | dashboard |

API names for engines are from memory; check each SDK's docs.

## Unverified / changes fast

- Engine feature status (Temporal serverless workers, standalone activities; DBOS Temporal-compatible Python drop-in; Inngest 2026 features) comes from secondary sources dated 2026-05 to 2026-07.
- DBOS language coverage beyond TypeScript and Python; Cloudflare Workflows Python support and step limits.
- Stripe idempotency key retention window ("at least 24 hours") from memory.
- Exact engine API names in the quick-reference table.
- Roblox `BindToClose` time budget (about 30 seconds) from memory.
- Pricing of Temporal Cloud, Inngest, Step Functions: not checked; changes often.

## Real-world references

- [[Background Jobs and Queues]]: queue products, `skip locked`, and the durable-workflow row in its Node/Python table.
- [[Webhooks Receiving and Sending Reliably]]: the inbound edge that usually starts a workflow.
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] and [[Licence Server and Activation Backend]]: the steps in the purchase example.
- [[Reference Repos - Backends and APIs]]: workflow engines' source to study.
- [[Postmortems - Outages, Data Loss and Bad Deploys]]: what half-done processes cost.
- Hector Garcia-Molina and Kenneth Salem, "Sagas" (1987), the original paper: https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf
- Microsoft Azure Architecture Center, Saga pattern: https://learn.microsoft.com/en-us/azure/architecture/patterns/saga
- Temporal docs on workflow determinism and versioning: https://docs.temporal.io/

## Sources

- https://upstash.com/blog/durable-workflow-engines-compared-every-major-option-in-2026: engine landscape, checked 2026-12-01 (secondary).
- https://dbos.dev/compare/dbos-vs-temporal: DBOS positioning (Postgres-backed), checked 2026-12-01 (vendor).
- https://www.inngest.com/platform/durable-execution: Inngest step model, checked 2026-12-01 (vendor).
- https://temporal.io/news: Replay 2026 announcements, via search summary 2026-12-01 (**unverified** detail).
- https://learn.microsoft.com/en-us/azure/architecture/patterns/saga: orchestration vs choreography definitions, from memory.
- https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE: `SKIP LOCKED`, from memory.

## Related

- [[State Machines for Apps and Games]] · [[Event-Driven Design Inside an App]] · [[Pipelines and Middleware Architecture]]
- [[Error Handling Result Types and Resilience]]: retry classification and backoff
- [[Background Scheduling and Timers in Client Apps]]: client timers and sleep/resume
- [[Local Data Migration and Versioned Formats]]: versioning principles reused for workflow definitions
- [[Background Jobs and Queues]] · [[Webhooks Receiving and Sending Reliably]] · [[Admin Back-Office]]
- [[DataStores, Session Locking and ProfileStore]] · [[Client-Server Architecture and Remote Security]]
- [[Software Architecture MOC]]
