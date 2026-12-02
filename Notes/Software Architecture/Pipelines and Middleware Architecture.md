---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [software, architecture, pipelines, middleware, channels, backpressure, streaming]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Designing request middleware chains and staged data pipelines inside apps, bots, CLIs and games: the onion (middleware) model vs pipes-and-filters, ordering rules, short-circuiting, bounded channels for backpressure, per-item error policies, cancellation and progress, with C# (delegate chains, System.Threading.Channels), TypeScript (compose, Node streams), Python (asyncio queues) and Luau code."
use-when: ["every command, request or message needs the same cross-cutting steps (logging, auth, rate limits, validation, error mapping)", "building an import, export, image-processing or file-scanning pipeline with several stages", "a processing job runs out of memory or floods a slow stage", "deciding the order of middleware and where a check belongs", "replacing a 400-line 'process everything' method"]
stack: [csharp, dotnet, typescript, node, python, luau, roblox]
level: intermediate
---

# Pipelines and Middleware Architecture

> [!summary] TL;DR
> - Two shapes cover most "pipeline" needs. **Middleware (onion):** each step wraps the next and can act before and after it or stop the chain: request handling, bot commands, RemoteEvent guards. **Pipes and filters (staged):** items flow through stages connected by queues: imports, exports, image processing, log shipping, file scanning.
> - **Order is the design.** For request middleware: error boundary → correlation/logging → rate limit → authentication → input validation → authorization → handler. Write the order down and test it.
> - **Stages connect through bounded queues** (`Channel.CreateBounded`, `asyncio.Queue(maxsize)`, Node `stream.pipeline`) so a slow stage applies **backpressure** instead of filling memory.
> - **Decide the per-item error policy up front:** fail the whole run, skip and report, or dead-letter for retry. Mixed policies are the usual source of "it said 10,000 imported but 3,000 are missing".
> - Every pipeline run takes a **CancellationToken/AbortSignal**, reports **progress** in item counts, and produces a **summary** (processed, skipped, failed with reasons).
> - Do not reach for a framework (MediatR behaviours, TPL Dataflow, RxJS) before a 30-line hand-written chain stops being enough.

## Use this note when

- The same five lines (try/catch, log, check permissions, validate, measure time) appear at the top of every handler.
- A feature reads like "take files → decode → resize → watermark → upload" or "read CSV → validate → dedupe → write DB".
- Memory spikes during imports or exports, or one slow network stage stalls everything.
- **Read instead:** [[Event-Driven Design Inside an App]] for publish/subscribe between features, [[Background Jobs and Queues]] for durable server queues, [[Concurrency Models - .NET, TypeScript, Python and Luau]] for async primitives, [[Plugin and Extension Architectures]] when third parties add stages, [[CSV Import, Export and Bulk Data Operations]] for the import/export product details, [[Design Patterns That Matter in Apps]] for Decorator and Chain of Responsibility in general.

## The two shapes

| | Middleware (onion) | Pipes and filters (staged) |
|---|---|---|
| Unit of work | One request/command/message | A stream of many items |
| Control flow | Each step calls `next()`; can run code before and after, or not call `next` | Each stage reads from an input queue and writes to an output queue |
| Concurrency | Usually sequential per request; many requests in parallel | Stages run concurrently; each stage can have N workers |
| Typical steps | Logging, timing, auth, rate limiting, validation, transactions, error mapping | Read, parse, validate, transform, enrich, write, report |
| Failure | Exception/result propagates back out through the wrappers | Per-item policy: skip, dead-letter, or abort the run |
| Examples | ASP.NET Core middleware and endpoint filters, Express/Hono/Koa, discord.py checks, Roblox remote guards | Image batch tools, log shippers, ETL, file indexers, video thumbnailers |
| Pattern names | Chain of Responsibility, Decorator, "Russian doll" | Pipes and Filters, Producer–Consumer |

A system often has both: a CLI import **command** passes through middleware (logging, cancellation, error-to-exit-code mapping), and its handler runs a staged **pipeline**.

## Middleware: ordering rules

| Position | Step | Why here |
|---|---|---|
| 1 (outermost) | Error boundary: catch, map to response/exit code/ephemeral reply | Must see failures from everything inside |
| 2 | Correlation ID, structured logging scope, timing | Every later log line gets the ID |
| 3 | Cancellation / timeout | Applies to all inner work |
| 4 | Rate limiting / abuse checks | Cheap rejection before expensive work; based on IP, user or guild |
| 5 | Authentication (who) | Needed by authz and per-user limits |
| 6 | Input parsing and validation | Reject garbage before authorization loads resources |
| 7 | Authorization (may they) | Needs the parsed input and the resource; see [[Authorization Architecture - Roles, Permissions and Policies]] |
| 8 | Transaction / unit of work | Wraps only the handler, not the checks |
| 9 (innermost) | Handler | The use case |

Exceptions to the order: per-user rate limits run after authentication; cheap per-IP limits run before it. Caching middleware sits after authorization (never cache per-user data before auth decides).

Principles:
- **Middleware is for cross-cutting concerns only.** Business rules in middleware become invisible. If a step needs to know what the handler does, it belongs in the handler or the use case.
- **Short-circuit explicitly** by returning a result without calling `next`. Never throw for expected outcomes like "rate limited".
- **Each middleware is testable alone** with a fake `next`.
- **The chain is built once** at startup in the composition root, not per request.

## Code: C# command middleware (bot, CLI or desktop command bus)

Not run — check before use. .NET 10, no MediatR.

```csharp
// Pipeline/CommandPipeline.cs
namespace MyApp.Pipeline;

public sealed class CommandContext
{
    public required string Name { get; init; }
    public required IReadOnlyDictionary<string, object?> Args { get; init; }
    public required string ActorId { get; init; }
    public string CorrelationId { get; } = Guid.CreateVersion7().ToString("N");
    public CancellationToken Cancellation { get; set; }
    public Dictionary<string, object?> Items { get; } = new();   // per-command scratch space
}

public abstract record CommandResult
{
    public sealed record Ok(string Message) : CommandResult;
    public sealed record Rejected(string Code, string UserMessage) : CommandResult;
    public sealed record Failed(string UserMessage) : CommandResult;
}

public delegate Task<CommandResult> CommandDelegate(CommandContext ctx);

public interface ICommandMiddleware
{
    Task<CommandResult> InvokeAsync(CommandContext ctx, CommandDelegate next);
}

public sealed class CommandPipelineBuilder
{
    private readonly List<ICommandMiddleware> _middleware = [];
    public CommandPipelineBuilder Use(ICommandMiddleware m) { _middleware.Add(m); return this; }

    public CommandDelegate Build(CommandDelegate terminal)
    {
        var next = terminal;
        for (var i = _middleware.Count - 1; i >= 0; i--)        // wrap from inside out
        {
            var m = _middleware[i];
            var inner = next;
            next = ctx => m.InvokeAsync(ctx, inner);
        }
        return next;
    }
}
```

```csharp
// Pipeline/Middleware.cs — Not run — check before use.
using System.Diagnostics;
using System.Threading.RateLimiting;
using Microsoft.Extensions.Logging;

namespace MyApp.Pipeline;

public sealed class ErrorBoundary(ILogger<ErrorBoundary> log) : ICommandMiddleware
{
    public async Task<CommandResult> InvokeAsync(CommandContext ctx, CommandDelegate next)
    {
        try { return await next(ctx); }
        catch (OperationCanceledException) when (ctx.Cancellation.IsCancellationRequested)
        { return new CommandResult.Failed("Cancelled."); }
        catch (Exception ex)
        {
            log.LogError(ex, "command={Command} correlation={Id} failed", ctx.Name, ctx.CorrelationId);
            return new CommandResult.Failed($"Something went wrong (ref {ctx.CorrelationId[..8]}).");
        }
    }
}

public sealed class LoggingAndTiming(ILogger<LoggingAndTiming> log) : ICommandMiddleware
{
    public async Task<CommandResult> InvokeAsync(CommandContext ctx, CommandDelegate next)
    {
        using var scope = log.BeginScope(new Dictionary<string, object> { ["correlation"] = ctx.CorrelationId });
        var started = Stopwatch.GetTimestamp();
        var result = await next(ctx);
        log.LogInformation("command={Command} actor={Actor} result={Result} {Ms}ms",
            ctx.Name, ctx.ActorId, result.GetType().Name, Stopwatch.GetElapsedTime(started).TotalMilliseconds);
        return result;
    }
}

public sealed class Timeout(TimeSpan limit) : ICommandMiddleware
{
    public async Task<CommandResult> InvokeAsync(CommandContext ctx, CommandDelegate next)
    {
        using var cts = CancellationTokenSource.CreateLinkedTokenSource(ctx.Cancellation);
        cts.CancelAfter(limit);
        ctx.Cancellation = cts.Token;
        return await next(ctx);
    }
}

public sealed class PerActorRateLimit : ICommandMiddleware
{
    private readonly PartitionedRateLimiter<string> _limiter = PartitionedRateLimiter.Create<string, string>(
        actor => RateLimitPartition.GetTokenBucketLimiter(actor, _ => new TokenBucketRateLimiterOptions
        {
            TokenLimit = 5, TokensPerPeriod = 1, ReplenishmentPeriod = TimeSpan.FromSeconds(3),
            QueueLimit = 0, AutoReplenishment = true,
        }));

    public async Task<CommandResult> InvokeAsync(CommandContext ctx, CommandDelegate next)
    {
        using var lease = _limiter.AttemptAcquire(ctx.ActorId);
        return lease.IsAcquired
            ? await next(ctx)
            : new CommandResult.Rejected("RateLimited", "Slow down a little and try again.");
    }
}

public sealed class Validation(IReadOnlyDictionary<string, Func<CommandContext, string?>> validators) : ICommandMiddleware
{
    public Task<CommandResult> InvokeAsync(CommandContext ctx, CommandDelegate next)
    {
        if (validators.TryGetValue(ctx.Name, out var validate) && validate(ctx) is { } error)
            return Task.FromResult<CommandResult>(new CommandResult.Rejected("Invalid", error));
        return next(ctx);
    }
}
```

```csharp
// Composition root — Not run — check before use.
var pipeline = new CommandPipelineBuilder()
    .Use(new ErrorBoundary(loggerFactory.CreateLogger<ErrorBoundary>()))   // 1
    .Use(new LoggingAndTiming(loggerFactory.CreateLogger<LoggingAndTiming>())) // 2
    .Use(new Timeout(TimeSpan.FromSeconds(10)))                            // 3
    .Use(new PerActorRateLimit())                                          // 4
    .Use(new Validation(validators))                                       // 6
    .Use(new AuthorizationMiddleware(authorizer))                          // 7
    .Build(ctx => router.DispatchAsync(ctx));                              // 9

// Test one middleware with a fake next:
// var called = false;
// var result = await new PerActorRateLimit().InvokeAsync(ctx, _ => { called = true; return Task.FromResult<CommandResult>(new CommandResult.Ok("")); });
```

ASP.NET Core already gives you this for HTTP: `app.Use…` middleware for the whole app, **endpoint filters** (`AddEndpointFilter`) for groups of minimal API endpoints, and the built-in rate limiter (`AddRateLimiter`, `RequireRateLimiting`). Use those for web APIs; the hand-written chain is for commands outside HTTP (bot commands, CLI verbs, desktop command palettes, message handlers).

## Code: TypeScript `compose` (Discord bot or any message handler)

Not run — check before use. TypeScript 5.9+/7, Koa-style.

```ts
// pipeline.ts
export type Next = () => Promise<void>;
export type Middleware<C> = (ctx: C, next: Next) => Promise<void>;

export function compose<C>(middleware: Middleware<C>[]): (ctx: C, terminal: Next) => Promise<void> {
  return (ctx, terminal) => {
    let index = -1;
    const dispatch = (i: number): Promise<void> => {
      if (i <= index) return Promise.reject(new Error("next() called twice"));
      index = i;
      const fn = middleware[i];
      if (!fn) return terminal();                      // past the last middleware: run the handler
      return fn(ctx, () => dispatch(i + 1));
    };
    return dispatch(0);
  };
}
```

```ts
// bot/commandPipeline.ts — discord.js v14 style; Not run — check before use.
import type { ChatInputCommandInteraction } from "discord.js";
import { compose, type Middleware } from "./pipeline";

interface Ctx {
  interaction: ChatInputCommandInteraction;
  correlationId: string;
  startedAt: number;
  replied: boolean;
  reply(content: string, ephemeral?: boolean): Promise<void>;
}

const errorBoundary: Middleware<Ctx> = async (ctx, next) => {
  try { await next(); }
  catch (err) {
    console.error(`cmd=${ctx.interaction.commandName} ref=${ctx.correlationId}`, err);
    if (!ctx.replied) await ctx.reply(`Something went wrong (ref ${ctx.correlationId.slice(0, 8)}).`, true);
  }
};

const timing: Middleware<Ctx> = async (ctx, next) => {
  await next();
  console.info(`cmd=${ctx.interaction.commandName} user=${ctx.interaction.user.id} ${Math.round(performance.now() - ctx.startedAt)}ms`);
};

const buckets = new Map<string, { tokens: number; updated: number }>();
const rateLimit: Middleware<Ctx> = async (ctx, next) => {
  const key = ctx.interaction.user.id;
  const now = Date.now();
  const b = buckets.get(key) ?? { tokens: 5, updated: now };
  b.tokens = Math.min(5, b.tokens + (now - b.updated) / 3000);
  b.updated = now;
  if (b.tokens < 1) { buckets.set(key, b); return ctx.reply("Slow down a little.", true); }
  b.tokens -= 1; buckets.set(key, b);
  await next();
};

const guildOnly: Middleware<Ctx> = async (ctx, next) =>
  ctx.interaction.inGuild() ? next() : ctx.reply("This command only works in servers.", true);

export const runCommand = compose<Ctx>([errorBoundary, timing, rateLimit, guildOnly]);
// usage: await runCommand(ctx, () => handlers[ctx.interaction.commandName](ctx));
```

The in-memory bucket map is per process; a sharded bot needs Redis/Valkey for shared limits ([[Discord Bot Architecture and Scaling]]). Evict old entries or the map grows forever.

## Pipes and filters: staged pipelines

```text
 [Source] ──bounded(64)──▶ [Decode ×4] ──bounded(32)──▶ [Transform ×N cores] ──bounded(16)──▶ [Write ×1] ──▶ Summary
    ▲                                                                                              │
    └──────────────────────────── cancellation / progress / errors ◀───────────────────────────────┘
```

Design decisions per pipeline:

| Decision | Options | Default |
|---|---|---|
| Queue size between stages | Bounded (backpressure) vs unbounded | **Bounded**, small (2–4× the next stage's workers) |
| Workers per stage | 1 (ordered, IO to one file/DB) … N (CPU-bound = core count, network-bound = 4–16) | Measure; start with CPU stages at `Environment.ProcessorCount - 1` |
| Ordering | Preserve input order or not | Not, unless output must match input order (then tag items with an index and reorder at the sink) |
| Per-item error | Abort run · skip + record · dead-letter for retry | Skip + record for user data imports; abort for "all-or-nothing" migrations |
| Batching | Item by item vs batches at the sink | Batch DB writes (500–5,000 rows per transaction) |
| Progress | Items read / processed / failed; bytes | Report every 250 ms max, not per item |
| Cancellation | Token through every stage | Always |
| Resumability | Checkpoint last committed item | For long runs (> a minute) |
| Memory | Stream items; never materialise the whole input | Always for files over a few MB |

**Backpressure** is the reason to bound queues: if the writer manages 200 items/s and decoders produce 2,000/s, an unbounded queue grows until the process dies. With a bound, decoders wait, and memory stays flat.

## Code: C# staged pipeline with `System.Threading.Channels`

Not run — check before use. .NET 10. A screenshot tool's batch export: read files → decode → resize + watermark → encode → write.

```csharp
// Export/BatchExportPipeline.cs
using System.Threading.Channels;

namespace MyApp.Export;

public sealed record ExportItem(int Index, string SourcePath);
public sealed record Decoded(int Index, string SourcePath, Image Image);
public sealed record Encoded(int Index, string SourcePath, byte[] Bytes, string FileName);
public sealed record ItemError(int Index, string SourcePath, string Stage, string Message);

public sealed record ExportSummary(int Total, int Succeeded, IReadOnlyList<ItemError> Errors, TimeSpan Duration);
public sealed record ExportProgress(int Total, int Done, int Failed);

public sealed class BatchExportPipeline(IImageCodec codec, IImageOps ops, IFileSink sink)
{
    public async Task<ExportSummary> RunAsync(IReadOnlyList<string> files, ExportOptions options,
        IProgress<ExportProgress>? progress, CancellationToken ct)
    {
        var started = TimeProvider.System.GetTimestamp();
        var errors = new System.Collections.Concurrent.ConcurrentBag<ItemError>();
        var done = 0;

        var toDecode = Channel.CreateBounded<ExportItem>(new BoundedChannelOptions(16) { SingleWriter = true });
        var toTransform = Channel.CreateBounded<Decoded>(new BoundedChannelOptions(8));
        var toWrite = Channel.CreateBounded<Encoded>(new BoundedChannelOptions(8) { SingleReader = true });

        void Fail(ExportItem item, string stage, Exception ex)
        {
            errors.Add(new ItemError(item.Index, item.SourcePath, stage, ex.Message));
            progress?.Report(new ExportProgress(files.Count, Volatile.Read(ref done), errors.Count));
        }

        // Stage 1: source
        var source = Task.Run(async () =>
        {
            try
            {
                for (var i = 0; i < files.Count; i++)
                    await toDecode.Writer.WriteAsync(new ExportItem(i, files[i]), ct);   // waits when full
            }
            finally { toDecode.Writer.Complete(); }
        }, ct);

        // Stage 2: decode (IO + CPU), 4 workers
        var decoders = RunWorkers(4, async () =>
        {
            await foreach (var item in toDecode.Reader.ReadAllAsync(ct))
            {
                try { await toTransform.Writer.WriteAsync(new Decoded(item.Index, item.SourcePath,
                        await codec.DecodeAsync(item.SourcePath, ct)), ct); }
                catch (Exception ex) when (ex is not OperationCanceledException) { Fail(item, "decode", ex); }
            }
        }, () => toTransform.Writer.Complete());

        // Stage 3: transform + encode (CPU), core count workers
        var transformers = RunWorkers(Math.Max(1, Environment.ProcessorCount - 1), async () =>
        {
            await foreach (var d in toTransform.Reader.ReadAllAsync(ct))
            {
                try
                {
                    using var img = d.Image;
                    using var resized = ops.Resize(img, options.MaxWidth);
                    ops.Watermark(resized, options.WatermarkText);
                    var bytes = codec.Encode(resized, options.Format, options.Quality);
                    await toWrite.Writer.WriteAsync(new Encoded(d.Index, d.SourcePath, bytes,
                        Path.ChangeExtension(Path.GetFileName(d.SourcePath), options.Format.Extension)), ct);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                { Fail(new ExportItem(d.Index, d.SourcePath), "transform", ex); }
            }
        }, () => toWrite.Writer.Complete());

        // Stage 4: sink, single writer (disk or upload)
        var writer = Task.Run(async () =>
        {
            await foreach (var e in toWrite.Reader.ReadAllAsync(ct))
            {
                try
                {
                    await sink.WriteAsync(e.FileName, e.Bytes, ct);   // sink writes temp + rename
                    var n = Interlocked.Increment(ref done);
                    if (n % 10 == 0) progress?.Report(new ExportProgress(files.Count, n, errors.Count));
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                { Fail(new ExportItem(e.Index, e.SourcePath), "write", ex); }
            }
        }, ct);

        await Task.WhenAll(source, decoders, transformers, writer);
        progress?.Report(new ExportProgress(files.Count, done, errors.Count));
        return new ExportSummary(files.Count, done, errors.OrderBy(e => e.Index).ToList(),
            TimeProvider.System.GetElapsedTime(started));
    }

    private static Task RunWorkers(int count, Func<Task> work, Action onAllDone) =>
        Task.WhenAll(Enumerable.Range(0, count).Select(_ => Task.Run(work)))
            .ContinueWith(t => { onAllDone(); return t; }, TaskScheduler.Default).Unwrap();
}
```

Points to notice:
- Each downstream channel is **completed when all its upstream workers finish**, so `ReadAllAsync` loops end cleanly.
- Per-item failures are **recorded and skipped**; the run summary lists them by index. Cancellation stops everything.
- Decoded images are disposed in the transform stage; with bounded queues, at most about 8 + workers images are in memory at once.
- On cancellation, a downstream `ContinueWith` still completes the channel; consider `writer.TryComplete(exception)` to propagate faults.
- **TPL Dataflow** (`TransformBlock`, `ActionBlock`, `BoundedCapacity`, `MaxDegreeOfParallelism`) expresses the same graph declaratively and is still in the BCL ecosystem (`System.Threading.Tasks.Dataflow` package); Channels are lower-level and more commonly recommended for new code.

## Code: TypeScript, Node streams for a large CSV import

Not run — check before use. Node 24+, `csv-parse` package (**unverified** current version).

```ts
// import.ts
import { createReadStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { Transform, Writable } from "node:stream";
import { parse } from "csv-parse";

interface Row { email: string; name: string; plan: string }
interface Summary { read: number; written: number; skipped: { line: number; reason: string }[] }

export async function importUsers(path: string, db: { insertMany(rows: Row[]): Promise<void> }, signal: AbortSignal) {
  const summary: Summary = { read: 0, written: 0, skipped: [] };
  let batch: Row[] = [];

  const validate = new Transform({
    objectMode: true,
    transform(record: Record<string, string>, _enc, cb) {
      summary.read++;
      const line = summary.read + 1;                       // header is line 1
      const email = record.email?.trim().toLowerCase();
      if (!email || !email.includes("@")) { summary.skipped.push({ line, reason: "invalid email" }); return cb(); }
      cb(null, { email, name: record.name?.trim() ?? "", plan: record.plan || "free" } satisfies Row);
    },
  });

  const sink = new Writable({
    objectMode: true,
    highWaterMark: 1000,                                   // backpressure point
    async write(row: Row, _enc, cb) {
      batch.push(row);
      if (batch.length < 1000) return cb();
      try { await db.insertMany(batch); summary.written += batch.length; batch = []; cb(); }
      catch (e) { cb(e as Error); }
    },
    async final(cb) {
      try { if (batch.length) { await db.insertMany(batch); summary.written += batch.length; } cb(); }
      catch (e) { cb(e as Error); }
    },
  });

  await pipeline(
    createReadStream(path),
    parse({ columns: true, bom: true, skip_empty_lines: true }),
    validate,
    sink,
    { signal },                                            // AbortSignal cancels the whole pipeline
  );
  return summary;
}
```

`stream.pipeline` propagates errors and destroys all streams on failure or abort; never chain `.pipe()` manually for production code (it does not forward errors). In browsers, the Web Streams equivalent is `readable.pipeThrough(transform).pipeTo(writable, { signal })`.

## Code: Python asyncio staged pipeline

Not run — check before use. Python 3.13+. A file indexer for a desktop search tool: walk → hash → extract text → write index.

```python
# indexer/pipeline.py
from __future__ import annotations
import asyncio, hashlib, os
from dataclasses import dataclass, field
from pathlib import Path

@dataclass
class Summary:
    seen: int = 0
    indexed: int = 0
    errors: list[tuple[str, str, str]] = field(default_factory=list)   # (path, stage, message)

_DONE = object()

async def run(root: Path, index, workers: int = 4) -> Summary:
    s = Summary()
    q_hash: asyncio.Queue = asyncio.Queue(maxsize=64)
    q_text: asyncio.Queue = asyncio.Queue(maxsize=32)
    q_write: asyncio.Queue = asyncio.Queue(maxsize=32)

    async def walk() -> None:
        for dirpath, _dirs, files in os.walk(root):
            for name in files:
                s.seen += 1
                await q_hash.put(Path(dirpath, name))           # waits when full: backpressure
        for _ in range(workers):
            await q_hash.put(_DONE)

    async def hasher() -> None:
        while (p := await q_hash.get()) is not _DONE:
            try:
                digest = await asyncio.to_thread(_sha256, p)       # file IO off the event loop
                if not await index.has(digest):
                    await q_text.put((p, digest))
            except OSError as e:
                s.errors.append((str(p), "hash", str(e)))
        await q_text.put(_DONE)

    async def extractor() -> None:
        finished = 0
        while finished < workers:                                   # one sentinel per hasher
            item = await q_text.get()
            if item is _DONE:
                finished += 1
                continue
            p, digest = item
            try:
                text = await asyncio.to_thread(_extract_text, p)
                await q_write.put((p, digest, text))
            except Exception as e:                                  # extractor libraries raise anything
                s.errors.append((str(p), "extract", repr(e)))
        await q_write.put(_DONE)

    async def writer() -> None:
        batch = []
        while (item := await q_write.get()) is not _DONE:
            batch.append(item)
            if len(batch) >= 200:
                await index.write_batch(batch); s.indexed += len(batch); batch.clear()
        if batch:
            await index.write_batch(batch); s.indexed += len(batch)

    async with asyncio.TaskGroup() as tg:                           # any unexpected error cancels all
        tg.create_task(walk())
        for _ in range(workers):
            tg.create_task(hasher())
        tg.create_task(extractor())
        tg.create_task(writer())
    return s

def _sha256(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

def _extract_text(p: Path) -> str:
    return p.read_text(encoding="utf-8", errors="replace")[:100_000] if p.suffix in {".txt", ".md"} else ""
```

`asyncio.TaskGroup` (3.11+) gives structured concurrency: an unexpected exception in one stage cancels the others, and the `async with` waits for all of them. Python 3.13 also added `Queue.shutdown()` (**unverified** exact semantics) as an alternative to sentinels.

## Code: Luau, RemoteEvent middleware on a Roblox server

Not run — check before use. Wraps every remote handler with the same guards.

```lua
--!strict
-- ServerScriptService/Net/Guarded.luau
export type Ctx = { player: Player, remote: string, args: { any }, startedAt: number }
export type Next = () -> ()
export type Middleware = (ctx: Ctx, nextFn: Next) -> ()

local function compose(middleware: { Middleware }, terminal: (Ctx) -> ()): (Ctx) -> ()
	return function(ctx: Ctx)
		local function dispatch(i: number)
			if i > #middleware then
				terminal(ctx)
				return
			end
			middleware[i](ctx, function() dispatch(i + 1) end)
		end
		dispatch(1)
	end
end

-- Middleware ------------------------------------------------------------
local function errorBoundary(ctx: Ctx, nextFn: Next)
	local ok, err = pcall(nextFn)
	if not ok then warn(`[Remote] {ctx.remote} from {ctx.player.UserId} failed: {err}`) end
end

local lastCall: { [Player]: { [string]: number } } = {}
game:GetService("Players").PlayerRemoving:Connect(function(p) lastCall[p] = nil end)

local function rateLimit(minInterval: number): Middleware
	return function(ctx: Ctx, nextFn: Next)
		local perPlayer = lastCall[ctx.player] or {}
		lastCall[ctx.player] = perPlayer
		local now = os.clock()
		if now - (perPlayer[ctx.remote] or 0) < minInterval then return end   -- drop silently
		perPlayer[ctx.remote] = now
		nextFn()
	end
end

local function argTypes(...: string): Middleware
	local expected = { ... }
	return function(ctx: Ctx, nextFn: Next)
		if #ctx.args ~= #expected then return end
		for i, t in expected do
			if typeof(ctx.args[i]) ~= t then return end
			if t == "number" and (ctx.args[i] ~= ctx.args[i] or math.abs(ctx.args[i]) == math.huge) then return end -- NaN/inf
		end
		nextFn()
	end
end

-- Public API -------------------------------------------------------------
local Guarded = {}

function Guarded.connect(remote: RemoteEvent, middleware: { Middleware }, handler: (Player, ...any) -> ())
	local chain = compose(
		{ errorBoundary, table.unpack(middleware) },
		function(ctx: Ctx) handler(ctx.player, table.unpack(ctx.args)) end
	)
	remote.OnServerEvent:Connect(function(player: Player, ...: any)
		chain({ player = player, remote = remote.Name, args = { ... }, startedAt = os.clock() })
	end)
end

Guarded.rateLimit = rateLimit
Guarded.argTypes = argTypes
return Guarded
```

```lua
-- Usage — Not run — check before use.
local Guarded = require(script.Parent.Guarded)
Guarded.connect(Remotes.EquipPet, { Guarded.rateLimit(0.25), Guarded.argTypes("string") },
	function(player: Player, petId: string)
		-- ownership check (authorization) inside the handler or as another middleware
	end)
```

See [[Remotes and Networking Patterns]] and [[Client-Server Architecture and Remote Security]].

## Decision guide

| Situation | Use |
|---|---|
| Same cross-cutting checks on every HTTP endpoint | Framework middleware / endpoint filters |
| Same checks on bot commands, CLI verbs, remotes | Hand-written middleware chain (`compose`) |
| Many items, several stages, CPU or IO heavy | Staged pipeline with bounded channels |
| One stage much slower (network upload) | More workers on that stage, bounded queue before it |
| Output order must match input | Index items; reorder buffer at the sink, or single worker per stage |
| Items must survive a crash or restart | Durable queue/outbox ([[Background Jobs and Queues]]), not in-memory channels |
| Third parties add steps | Plugin-registered middleware with explicit order slots ([[Plugin and Extension Architectures]]) |
| Need fan-out to many subscribers | Events, not a pipeline ([[Event-Driven Design Inside an App]]) |
| Simple sequence of 3 transformations on a list | Plain function composition; no pipeline machinery |

## What great looks like

- [ ] Middleware order is written down in the composition root with comments and tested.
- [ ] Middleware contains no business rules; each one is tested with a fake `next`.
- [ ] Expected rejections (rate limit, validation) return results; only unexpected errors throw.
- [ ] Every staged pipeline uses bounded queues and has a measured memory ceiling.
- [ ] Per-item error policy is explicit; the run returns a summary with counts and reasons.
- [ ] Cancellation reaches every stage; partial outputs are cleaned up or clearly marked.
- [ ] Progress is reported at a bounded rate; long runs checkpoint.
- [ ] Sinks batch writes and write atomically.

## Worked example

### Discord bot: from copy-pasted handler preambles to a command pipeline

**Before.** A community bot had 60 slash command handlers. Each began with 15–25 lines: try/catch, `defer`, a cooldown check using a global dict, a permission check, logging, and an error reply. Bugs: three commands forgot the cooldown and were spammed; two forgot to `defer` and timed out after Discord's 3-second interaction window; error replies leaked stack traces in one command.

**After.**
1. `compose` (TypeScript above) with: `errorBoundary` → `timing` → `autoDefer` (defers if the handler has not replied within 2 s) → `rateLimit` (per user + per guild, Valkey-backed when sharded) → `guildOnly` where flagged → `authorize` (command metadata declares required permission; see [[Authorization Architecture - Roles, Permissions and Policies]]).
2. Handlers became 5–40 lines of real logic. Command metadata (`{ name, permission, cooldownMs, guildOnly }`) feeds the middleware.
3. Tests: each middleware tested with a fake interaction; one integration test runs a full chain with a handler that throws and asserts an ephemeral reply with a reference ID and no stack trace ([[Testing Discord Bots]]).
4. Logs gained consistent fields (`cmd`, `user`, `guild`, `ms`, `result`), which made the slowest commands obvious.

**Ordering bug caught by a test:** the first draft ran `rateLimit` before `autoDefer`, so rate-limited users got "This interaction failed" when the limiter's Valkey call took over 3 s during an outage. The test "rate limiter slow → still acknowledges within 3 s" moved `autoDefer` outward.

### Desktop screenshot tool: batch export without running out of memory

**Before.** "Export 500 screenshots as watermarked JPEGs" loaded all 500 PNGs into a `List<Bitmap>`, then processed them in a `Parallel.ForEach`, then wrote them. Peak memory was over 6 GB for 4K screenshots and the app crashed on 8 GB machines. Cancel did nothing until the end. One corrupt PNG aborted the whole export with no indication which file.

**After.** The `BatchExportPipeline` above:
- Bounded queues (16/8/8) keep at most around 20 decoded images alive; peak memory fell to a few hundred MB in testing (**illustrative**, depends on image size and worker count).
- Cancel stops within one item per worker; partially written files are temp files deleted by the sink.
- Per-item errors are collected; the completion dialog says "497 exported, 3 skipped" with a "Show details" list (file, stage, message).
- Progress updates at most every 10 items, marshalled to the UI thread through `IProgress<T>`.
- A benchmark ([[Benchmarks and Performance Tests]]) compared 2/4/8 decode workers and picked 4 for SSDs; HDD users get 2 via a setting.

See [[Screen Capture and Recording Tools Build Guide]] for the product side.

### Also applies to: a CLI log shipper

A Go or Rust CLI that tails logs, redacts secrets ([[Regex and Text Processing Cheat Sheet]]), batches and uploads uses exactly this shape: tail → parse → redact → batch → upload with bounded buffers, a dead-letter file for rejected batches, and exit codes mapped from the summary by a middleware-style wrapper around the command.

## Telling an AI agent

```markdown
## Pipeline and middleware rules
- Cross-cutting steps (error mapping, logging, timing, timeouts, rate limits, validation, authorization) are
  middleware registered once in the composition root, in the documented order. Do not repeat them in handlers.
- Middleware holds no business rules. Expected rejections return results; do not throw for them.
- Multi-stage processing uses bounded channels/queues between stages. Never load the whole input into memory.
- Every pipeline: CancellationToken/AbortSignal through all stages, explicit per-item error policy,
  summary with processed/skipped/failed and reasons, progress at most every ~250 ms.
- Sinks batch writes and write atomically (temp + rename, or transactions).
- Use stream.pipeline / Channels / TaskGroup; no manual .pipe() chains, no fire-and-forget stage tasks.
```

### Common AI mistakes

| Mistake | Effect | Fix |
|---|---|---|
| `Channel.CreateUnbounded` between stages | Memory grows until crash under a slow sink | Bounded with small capacity |
| `readable.pipe(a).pipe(b)` | Errors not propagated, leaks | `stream/promises` `pipeline` |
| Loads the whole file/list then processes | Memory spike, no early progress | Stream items |
| `Parallel.ForEach` with async lambdas | Fire-and-forget, unobserved exceptions | `Parallel.ForEachAsync` or channels |
| Business logic in middleware ("if command is buy, check balance") | Hidden rules | Move to the handler/use case |
| Authorization before input validation, on unparsed input | Crashes or confusing denials | Parse/validate first, then authorize |
| Catches and swallows errors per item with no record | Silent data loss | Record per-item errors in the summary |
| Progress event per item to the UI thread | UI freezes | Throttle progress |
| One global try/catch that aborts on first bad row | One typo kills a 100k import | Skip-and-record policy |

## FAQ

**Is MediatR's pipeline behaviour the same thing?**
Yes, MediatR `IPipelineBehavior` is middleware around request handlers. The vault's default is to skip MediatR for small apps ([[Architecture Styles for Small Apps]]); a 30-line chain gives the same benefit without the dependency or its licensing changes (**unverified** current MediatR licence terms).

**Channels or TPL Dataflow?**
Channels for new code: small API, async-first, easy to reason about. Dataflow if you want declarative block graphs with built-in bounded capacity and parallelism and the team already knows it.

**How many workers per stage?**
CPU-bound: about the number of cores (leave one for the UI). IO-bound disk: 2–4 (SSD) or 1–2 (HDD). Network: 4–16, bounded by the server's rate limits. Measure with [[Profiling CPU and Memory]].

**How do I keep output in input order with parallel workers?**
Carry an index; at the sink, keep a small dictionary of out-of-order results and emit when the next expected index arrives. Bound that buffer too.

**Where does a transaction go?**
Around the handler (innermost middleware) for request work. For pipelines, at the sink per batch. Never one transaction around a 30-minute pipeline.

**Should Roblox remotes use middleware?**
Yes, for type checks, rate limits and error boundaries; it is the easiest way to make sure no remote is missed. Keep it light; remotes fire often.

## Pitfalls

- **Undocumented middleware order.**
- **Business logic hidden in middleware.**
- **Unbounded queues** and whole-input materialisation.
- **Lost errors** in fire-and-forget stage tasks.
- **Mixed per-item error policies.**
- **No cancellation** or cancellation that leaves partial files.
- **UI flooded with progress events.**
- **One giant transaction** around a long pipeline.
- **In-memory rate limits in multi-instance services.**

## Checklist

- [ ] Middleware order documented and tested.
- [ ] Each middleware unit-tested with a fake next.
- [ ] Bounded queues; memory ceiling measured.
- [ ] Per-item error policy chosen; summary returned.
- [ ] Cancellation end to end; temp outputs cleaned.
- [ ] Throttled progress; checkpoints for long runs.
- [ ] Batched, atomic sink writes.

## Quick reference

| Need | .NET | Node/TS | Python | Luau |
|---|---|---|---|---|
| Middleware chain | delegate builder, ASP.NET Core middleware, endpoint filters | Koa/Hono middleware, `compose` | FastAPI dependencies/middleware, discord.py checks | `compose` over remote handlers |
| Bounded queue | `Channel.CreateBounded<T>(n)` | stream `highWaterMark` | `asyncio.Queue(maxsize=n)` | table + count (single-threaded) |
| Run stages together | `Task.WhenAll` | `stream.pipeline` | `asyncio.TaskGroup` | `task.spawn` |
| Parallel loop | `Parallel.ForEachAsync` | `p-limit` style pool | `asyncio.Semaphore` | n/a |
| Rate limiting | `System.Threading.RateLimiting` | token bucket / Valkey | `aiolimiter` or custom | per-player timestamps |
| Cancellation | `CancellationToken` | `AbortSignal` | task cancellation | flags / `task.cancel` |

## Unverified / changes fast

- `csv-parse` and `idb`-style package versions not checked; discord.js v14 API names from memory.
- Python 3.13 `asyncio.Queue.shutdown()` semantics from memory.
- MediatR licensing changes since 2025 were not re-checked.
- Memory figures in the screenshot export example are illustrative, not measured benchmarks.
- `Guid.CreateVersion7()` (.NET 9+) from memory.

## Real-world references

- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]]: token buckets, backpressure.
- [[Reference Repos - Backends and APIs]]: Koa, Hono and ASP.NET Core middleware source to read.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: build tools and indexers with staged pipelines.
- Gregor Hohpe and Bobby Woolf, *Enterprise Integration Patterns*, "Pipes and Filters": https://www.enterpriseintegrationpatterns.com/patterns/messaging/PipesAndFilters.html
- .NET Channels guide: https://learn.microsoft.com/en-us/dotnet/core/extensions/channels
- Node.js stream backpressure guide: https://nodejs.org/en/learn/modules/backpressuring-in-streams

## Sources

- https://learn.microsoft.com/en-us/dotnet/core/extensions/channels: bounded channels, `BoundedChannelOptions`, from memory, not re-fetched 2026-12-01.
- https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/: ordering guidance, from memory.
- https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit: `System.Threading.RateLimiting`, from memory.
- https://nodejs.org/api/stream.html#streampipelinesource-transforms-destination-options: `pipeline` with `signal`, from memory.
- https://docs.python.org/3/library/asyncio-task.html#task-groups: `TaskGroup`, from memory.

## Related
- [[Long-Running Workflows, Sagas and Durable Execution]]: when a pipeline step becomes a durable multi-step process
- [[Validation Architecture - Trust Boundaries and Parse, Don't Validate]]: what the validation step should do
- [[Event-Driven Design Inside an App]] · [[Plugin and Extension Architectures]]
- [[Concurrency Models - .NET, TypeScript, Python and Luau]]: async primitives
- [[Error Handling Result Types and Resilience]]: results vs exceptions
- [[Authorization Architecture - Roles, Permissions and Policies]]: the authorization step
- [[Background Jobs and Queues]]: durable pipelines across processes
- [[CSV Import, Export and Bulk Data Operations]] · [[Remotes and Networking Patterns]]
- [[Software Architecture MOC]]
