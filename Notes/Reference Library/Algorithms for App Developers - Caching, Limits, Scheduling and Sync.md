---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [algorithms, caching, rate-limiting, resilience, hashing, sync, crdt, reference-library]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Correct, compact C# and TypeScript for the infrastructure algorithms apps lean on: LRU/LFU/W-TinyLFU caches, token bucket and sliding-window rate limits, exponential backoff with jitter, debounce/throttle, circuit breakers, heaps and timer wheels, consistent and jump hashing, Bloom filters, CRC32 vs xxHash vs SHA-256, FastCDC chunking for content-addressed sync, vector clocks, CRDTs (LWW, G-Counter, OR-Set, sequence CRDTs), OT vs CRDT, and undo trees, each with its original paper."
use-when: ["adding an in-memory cache and choosing an eviction policy", "rate limiting an API or protecting a flaky dependency with retries and a circuit breaker", "debouncing search boxes or throttling scroll/resize handlers", "choosing a hash or checksum for files, cache keys or dedupe", "building file sync, backup or dedupe with content-defined chunking", "designing offline sync, collaborative editing or branching undo"]
stack: [csharp, dotnet, typescript, web]
level: intermediate
---

# Algorithms for App Developers - Caching, Limits, Scheduling and Sync

> [!summary] TL;DR
> - **Caches:** LRU (dictionary + linked list) is the default. If one-off scans pollute it, use **W-TinyLFU** (Caffeine in Java, `BitFaster.Caching` `ConcurrentLfu` in .NET): a tiny LRU window, a frequency sketch that decides admission, and a segmented LRU main area.
> - **Limits and retries:** token bucket for "N per second with bursts", sliding-window counter for "N per minute, no edge bursts". Retries always use **capped exponential backoff with full jitter** and a retry budget; add a **circuit breaker** in front of anything that can go down. In .NET use `System.Threading.RateLimiting` and Polly v8 rather than hand-rolling.
> - **UI timing:** **debounce** = wait until input stops (search box). **Throttle** = at most once per interval (scroll, resize, drag). Rx.NET's `Throttle` is actually a debounce.
> - **Hashes:** CRC32 to catch accidental corruption, **XXH3** for fast non-adversarial hashing (cache keys, local dedupe), **SHA-256** when anyone could craft inputs or the hash is an identity (content addressing, integrity). Never persist `GetHashCode()`.
> - **Sync:** content-defined chunking (**FastCDC**) + SHA-256 chunk IDs gives dedupe and delta sync. Use **vector clocks** to tell "newer" from "concurrent". Use **CRDTs** (Yjs, Automerge, Loro) for offline-first or collaborative data; don't write a text CRDT yourself.
> - **Undo:** a linear stack loses history when you undo then type; an **undo tree** keeps every branch.

## Use this note when

- You are adding a cache and need to choose eviction, size and admission.
- An API needs rate limiting, or a client keeps hammering a failing service.
- A search box fires too many requests, or scroll/resize handlers make the UI janky.
- You need a hash or checksum and are not sure which one.
- You are building backup, sync or dedupe, or an offline-first app with merges.
- You are designing collaborative editing or a branching history.

Read something else when:
- You need cache *architecture* (layers, invalidation, where caches live in a desktop app) → [[Caching Architecture for Desktop Apps]] and [[Caching and Scaling Just Enough]].
- You need retry/timeout *policy* and error modelling → [[Error Handling Result Types and Resilience]].
- You need sync *architecture* (server authority, conflict UX) → [[Sync and Conflict Resolution as Architecture]], [[Offline-first and Sync]] and [[Sync Engines for Local-First Apps - Server Side]].
- You need the command pattern for undo → [[Undo Redo and Command History]].
- You need cryptography beyond "which hash" → [[Crypto Libraries - Don't Roll Your Own]].

## How an AI should use this note

- Open it when the task contains a timing, limiting, caching, hashing or merge problem, even if the user never names the algorithm ("the search box lags", "the licence server got hammered", "two devices edited the same entry").
- Start at the [[#Decision guide]] table, pick one row, then read only that numbered section. Do not paste several patterns at once; most bugs come from stacking retries, limiters and caches without a plan.
- Prefer the library named in each section (`System.Threading.RateLimiting`, Polly v8, BitFaster.Caching, `System.IO.Hashing`, Yjs/Automerge) over the hand-written code. The hand-written code is there to explain the idea and for small single-threaded cases.
- Every code block in this note is marked "Not run — check before use." Compile it, add the test idea from the section, and inject `TimeProvider` before trusting anything time-based.
- Check the `## Unverified / changes fast` list before quoting an API name or a library default; several .NET names here are from memory.
- When citing, name the section and the original paper or post listed under it (for example "full jitter, Brooker 2015, section 5"), not just this note.
- Security limit: nothing here is cryptography. For key derivation, encryption or signatures go to [[Crypto Libraries - Don't Roll Your Own]].

## Contents

1. [[#1. LRU cache]]
2. [[#2. LFU and W-TinyLFU]]
3. [[#3. Token bucket]]
4. [[#4. Sliding-window rate limiting]]
5. [[#5. Exponential backoff with jitter]]
6. [[#6. Debounce and throttle]]
7. [[#7. Circuit breaker]]
8. [[#8. Priority queues]]
9. [[#9. Timer wheels]]
10. [[#10. Consistent hashing]]
11. [[#11. Bloom filters]]
12. [[#12. Hashing and checksums - which one when]]
13. [[#13. Content-addressed storage and chunking]]
14. [[#14. Logical clocks and vector clocks]]
15. [[#15. CRDT basics]]
16. [[#16. Operational transform vs CRDT]]
17. [[#17. Undo trees]]
18. [[#Decision guide]]

---

## 1. LRU cache

**What it solves.** Keep the N most recently used items in memory; when full, evict the one unused for longest. It matches the common pattern "what you just used, you will use again soon".

**When to use vs simpler options.**
- A handful of values computed once → `Lazy<T>` or a plain `Dictionary` (no eviction needed).
- Time-based freshness (prices, tokens) → expiry (TTL), with or without size limits. `Microsoft.Extensions.Caching.Memory.MemoryCache` gives TTLs, sliding expiration and a `SizeLimit`.
- Bounded memory with recency → LRU, below.
- Workloads with big one-off scans (a user scrolls through 10,000 thumbnails once) → LRU gets flushed by the scan; use W-TinyLFU (section 2).

**Complexity.** O(1) get and set: the dictionary finds the node, the doubly linked list moves it to the front.

**Code (C#).**

Not run — check before use.
```csharp
public sealed class LruCache<TKey, TValue> where TKey : notnull
{
    private readonly int _capacity;
    private readonly Dictionary<TKey, LinkedListNode<(TKey Key, TValue Value)>> _map;
    private readonly LinkedList<(TKey Key, TValue Value)> _list = new();   // First = most recent
    private readonly object _gate = new();

    public LruCache(int capacity)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(capacity);
        _capacity = capacity;
        _map = new(capacity);
    }

    public bool TryGet(TKey key, out TValue value)
    {
        lock (_gate)
        {
            if (_map.TryGetValue(key, out var node))
            {
                _list.Remove(node); _list.AddFirst(node);
                value = node.Value.Value;
                return true;
            }
            value = default!;
            return false;
        }
    }

    public void Set(TKey key, TValue value)
    {
        lock (_gate)
        {
            if (_map.TryGetValue(key, out var node))
            {
                node.Value = (key, value);
                _list.Remove(node); _list.AddFirst(node);
                return;
            }
            if (_map.Count == _capacity)
            {
                var lru = _list.Last!;
                _list.RemoveLast();
                _map.Remove(lru.Value.Key);
                (lru.Value.Value as IDisposable)?.Dispose();   // e.g. bitmaps
            }
            _map[key] = _list.AddFirst((key, value));
        }
    }
}

// var c = new LruCache<string, int>(2);
// c.Set("a", 1); c.Set("b", 2); c.TryGet("a", out _); c.Set("c", 3);
// c.TryGet("b", out _) == false   // "b" was least recently used
```

**Pitfalls.**
- Count-based capacity is wrong when items vary in size (images). Track a size/weight and evict until under budget.
- **Cache stampede:** 100 requests miss at once and all compute the value. Cache the `Task<T>` (or `Lazy<Task<T>>`) instead of the result so concurrent callers share one computation; .NET 9's `HybridCache` does this for you (**unverified** current package status).
- A single lock is fine for UI apps; for hot server paths use `BitFaster.Caching`'s `ConcurrentLru` (lock-free reads, approximate LRU).

**References.** LRU is folklore from virtual-memory paging; Denning, "The working set model for program behavior", *CACM* 11(5), 1968, is the classic locality paper. Belady, "A study of replacement algorithms for a virtual-storage computer", *IBM Systems Journal* 5(2), 1966 (the optimal "MIN" policy that every cache is compared to).

---

## 2. LFU and W-TinyLFU

**What it solves.** Recency is not frequency. A thumbnail viewed 500 times today should survive a one-off scroll through 10,000 others. **LFU** evicts the least *frequently* used item, but plain LFU never forgets (yesterday's hit keeps its count forever) and needs a counter per key, including keys no longer cached.

**TinyLFU** (Einziger, Friedman & Manes) changes the question from "what do I evict?" to "is the newcomer worth more than the victim?" It keeps an approximate frequency history in a small **Count-Min sketch** (4-bit counters, as in Caffeine), and **ages** it by halving all counters after a fixed number of additions, so old popularity fades. When the cache is full, the candidate is admitted only if its estimated frequency is higher than the eviction victim's.

**W-TinyLFU** adds a small LRU **window** in front (the paper's default is 1% of capacity) so new bursty items get a chance, and a **segmented LRU** main area (probation + protected; the paper uses 80% protected). Items evicted from the window compete with the main area's victim through the TinyLFU filter. **Caffeine** (Java) adapts the window size at runtime by hill climbing. In .NET, `BitFaster.Caching`'s `ConcurrentLfu` follows the same design.

**When to use vs simpler options.** LRU first. Switch when hit-rate measurements show scans or one-hit wonders pushing out hot items (search results, thumbnails, database pages, CDN-like caches). Never implement W-TinyLFU from scratch for production; use Caffeine or BitFaster. The sketch below is worth knowing because the same structure solves "approximately how often have I seen X?" in analytics and rate limiting.

**Complexity.** O(1) per access (4 counter updates). Memory: Caffeine's wiki quotes about 8 bytes per cache entry for an accurate sketch.

**Code (C#, the TinyLFU frequency sketch and admission check).**

Not run — check before use.
```csharp
using System.Numerics;

/// <summary>Count-Min sketch with saturating 4-bit-range counters and periodic halving (TinyLFU aging).</summary>
public sealed class FrequencySketch
{
    private static readonly ulong[] Seeds =
        { 0x9E3779B97F4A7C15UL, 0xC2B2AE3D27D4EB4FUL, 0x165667B19E3779F9UL, 0xD6E8FEB86659FD93UL };
    private readonly byte[][] _rows;
    private readonly int _mask, _sampleSize;
    private int _additions;

    public FrequencySketch(int cacheCapacity)
    {
        int width = (int)BitOperations.RoundUpToPowerOf2((uint)Math.Max(16, cacheCapacity));
        _rows = new byte[4][];
        for (int r = 0; r < 4; r++) _rows[r] = new byte[width];
        _mask = width - 1;
        _sampleSize = 10 * Math.Max(1, cacheCapacity);      // reset period W = 10 x capacity
    }

    private int Index(ulong hash, int row) => (int)(((hash ^ Seeds[row]) * 0x9E3779B97F4A7C15UL) >> 32) & _mask;

    public void Increment(ulong hash)
    {
        bool changed = false;
        for (int r = 0; r < 4; r++)
        {
            ref byte c = ref _rows[r][Index(hash, r)];
            if (c < 15) { c++; changed = true; }               // saturate at 15 like a 4-bit counter
        }
        if (changed && ++_additions >= _sampleSize) Reset();
    }

    public int Estimate(ulong hash)
    {
        int min = 15;
        for (int r = 0; r < 4; r++) min = Math.Min(min, _rows[r][Index(hash, r)]);
        return min;
    }

    private void Reset()                                     // aging: halve everything
    {
        foreach (var row in _rows)
            for (int i = 0; i < row.Length; i++) row[i] >>= 1;
        _additions /= 2;
    }
}

public static class TinyLfu
{
    public static ulong Spread(int hashCode) => (uint)hashCode * 0x9E3779B97F4A7C15UL;

    /// <summary>On every access: sketch.Increment(Spread(key.GetHashCode())).
    /// When full: admit the candidate only if it is more popular than the victim.</summary>
    public static bool Admit(FrequencySketch sketch, int candidateHash, int victimHash) =>
        sketch.Estimate(Spread(candidateHash)) > sketch.Estimate(Spread(victimHash));
}
```

**Pitfalls.**
- Without aging, the sketch saturates and admission becomes random.
- Hash flooding: if attackers choose keys, a weak hash lets them inflate one counter. Use a seeded hash (process-random `GetHashCode()` is fine in memory).
- LFU-only caches react slowly to shifts in popularity; the window and aging exist for this reason.

**References.** Einziger, Friedman & Manes, "TinyLFU: A Highly Efficient Cache Admission Policy", *ACM Transactions on Storage* 13(4), 2017, doi:10.1145/3149371; preprint arXiv:1512.00727 (confirmed). Caffeine wiki, "Efficiency" — <https://github.com/ben-manes/caffeine/wiki/Efficiency> (confirmed: window LRU + segmented LRU main, 4-bit CountMinSketch, hill-climbing window). Cormode & Muthukrishnan, "An improved data stream summary: the count-min sketch and its applications", *Journal of Algorithms* 55(1), 2005. Shah, Mitra & Matani, "An O(1) algorithm for implementing the LFU cache eviction scheme", 2010 (classic exact LFU with frequency lists; **unverified** in this session).

---

## 3. Token bucket

**What it solves.** "Allow on average R requests per second, with bursts up to B." The bucket holds up to B tokens and refills at R per second; each request takes one (or `cost`) token; empty bucket means reject or wait.

**When to use vs simpler options.**
- Per-user API limits, client-side self-limiting before calling a third-party API, game server action limits (chat messages, remote calls): token bucket.
- "Exactly N per calendar minute" for billing/quotas → fixed window counter (simplest, but allows 2N across a window boundary).
- Smooth even spacing with no bursts (sending emails at a steady rate) → **leaky bucket** as a queue drained at a fixed rate.
- Limiting *concurrency* (max 4 downloads at once) → `SemaphoreSlim` or `ConcurrencyLimiter`, not a rate limiter.

**In .NET, use the box.** `System.Threading.RateLimiting` (in-box since .NET 7) provides `TokenBucketRateLimiter`, `FixedWindowRateLimiter`, `SlidingWindowRateLimiter`, `ConcurrencyLimiter` and `PartitionedRateLimiter` (per-key), and ASP.NET Core has rate-limiting middleware on top. Polly v8 can wrap them as a resilience strategy.

**Complexity.** O(1) per request, O(1) memory per bucket (lazy refill computed from elapsed time; no timer).

**Code (C#, hand-rolled lazy refill, plus the built-in).**

Not run — check before use.
```csharp
using System.Diagnostics;
using System.Threading.RateLimiting;

public sealed class TokenBucket
{
    private readonly double _capacity, _refillPerSecond;
    private readonly object _gate = new();
    private double _tokens;
    private long _last;

    public TokenBucket(double capacity, double refillPerSecond)
    {
        _capacity = capacity; _refillPerSecond = refillPerSecond;
        _tokens = capacity; _last = Stopwatch.GetTimestamp();
    }

    public bool TryTake(double cost = 1)
    {
        lock (_gate)
        {
            long now = Stopwatch.GetTimestamp();
            _tokens = Math.Min(_capacity, _tokens + Stopwatch.GetElapsedTime(_last, now).TotalSeconds * _refillPerSecond);
            _last = now;
            if (_tokens < cost) return false;
            _tokens -= cost;
            return true;
        }
    }
}

// Built-in equivalent: 10-token burst, 5 tokens added every second, no queueing.
var limiter = new TokenBucketRateLimiter(new TokenBucketRateLimiterOptions
{
    TokenLimit = 10,
    TokensPerPeriod = 5,
    ReplenishmentPeriod = TimeSpan.FromSeconds(1),
    QueueLimit = 0,
    AutoReplenishment = true,
});
using RateLimitLease lease = limiter.AttemptAcquire(permitCount: 1);
if (!lease.IsAcquired) { /* reply 429, include Retry-After if lease.TryGetMetadata(MetadataName.RetryAfter, out var ra) */ }

// Test idea: new TokenBucket(3, 1): three TryTake() succeed instantly, the fourth fails,
// one succeeds again after ~1 s.
```

**Pitfalls.**
- Using `DateTime.Now` for elapsed time (jumps with clock changes, DST). Use `Stopwatch` or `TimeProvider` (.NET 8+, testable).
- Limiting per process when you run several server instances: each instance gets its own budget. Use a shared store (Redis with an atomic Lua script) or partition users to instances.
- Unbounded per-key dictionaries of buckets leak memory; evict idle keys (an LRU from section 1).
- In Roblox, rate-limit remotes per player on the server with this exact pattern; never trust the client's own limiter.

**References.** The token bucket comes from traffic shaping in networking; RFC 2697 ("A Single Rate Three Color Marker", 1999) and RFC 2698 define standard token-bucket meters. Microsoft Learn, "Rate limiting middleware in ASP.NET Core" and the `System.Threading.RateLimiting` API docs.

---

## 4. Sliding-window rate limiting

**What it solves.** A fixed window ("100 per minute, reset at :00") lets a client send 100 at 12:00:59 and 100 more at 12:01:00. A sliding window counts requests in *the last 60 seconds* from any moment.

**Two versions.**
- **Sliding log:** store every request timestamp, drop those older than the window, count the rest. Exact, but memory grows with the limit (a sorted set per key in Redis).
- **Sliding window counter:** keep only the count for the current fixed window and the previous one, and estimate `previous × (fraction of the previous window still inside the sliding window) + current`. O(1) memory, slightly approximate (assumes requests were evenly spread in the previous window). Cloudflare described using this approach at scale. .NET's `SlidingWindowRateLimiter` instead splits the window into `SegmentsPerWindow` buckets, which is a middle ground.

**Complexity.** Log: O(requests in window) memory. Counter: O(1).

**Code (C#, sliding-window counter with an injectable clock).**

Not run — check before use.
```csharp
public sealed class SlidingWindowCounter
{
    private readonly int _limit;
    private readonly long _windowTicks;
    private readonly TimeProvider _time;
    private readonly object _gate = new();
    private long _windowStart = long.MinValue;
    private int _previous, _current;

    public SlidingWindowCounter(int limit, TimeSpan window, TimeProvider? time = null)
    {
        _limit = limit; _windowTicks = window.Ticks; _time = time ?? TimeProvider.System;
    }

    public bool TryAcquire()
    {
        lock (_gate)
        {
            long now = _time.GetUtcNow().UtcTicks;
            long start = now - now % _windowTicks;                 // start of the current fixed window
            if (start != _windowStart)
            {
                _previous = start - _windowStart == _windowTicks ? _current : 0;   // only if adjacent
                _current = 0;
                _windowStart = start;
            }
            double previousWeight = 1.0 - (double)(now - start) / _windowTicks;
            double estimate = _previous * previousWeight + _current;
            if (estimate >= _limit) return false;
            _current++;
            return true;
        }
    }
}

// Test with Microsoft.Extensions.TimeProvider.Testing's FakeTimeProvider:
// limit 10/min; 10 requests at 00:00:50 succeed; at 00:01:05 the estimate is
// 10 * (1 - 5/60) + 0 = 9.17, so exactly one more request is allowed.
```

**Pitfalls.** Return `429 Too Many Requests` with a `Retry-After` header so well-behaved clients back off. Count *rejected* requests separately for monitoring. Be careful with rate limits keyed by IP behind proxies (read the forwarded header only from trusted proxies).

**References.** Cloudflare blog, "How we built rate limiting capable of scaling to millions of domains" (2017) describes the weighted previous-window approach (**unverified** in this session). Microsoft Learn, `SlidingWindowRateLimiterOptions` (`PermitLimit`, `Window`, `SegmentsPerWindow`).

---

## 5. Exponential backoff with jitter

**What it solves.** When a dependency fails, retrying immediately makes it worse. Exponential backoff waits longer after each failure. **Jitter** spreads clients out so they don't all retry at the same instant (the "thundering herd"); Marc Brooker's AWS simulation showed that without jitter, backoff alone still produces synchronised spikes.

**The formulas** (from Brooker's post; `base` = first delay, `cap` = maximum, `attempt` starts at 0):
- **Exponential (no jitter):** `min(cap, base × 2^attempt)` — avoid on its own.
- **Full jitter:** `random(0, min(cap, base × 2^attempt))` — the recommended default; fewest total calls in his simulation.
- **Equal jitter:** `half + random(0, half)` with `half = min(cap, base × 2^attempt) / 2` — guarantees some wait.
- **Decorrelated jitter:** `sleep = min(cap, random(base, previousSleep × 3))` — grows from the previous actual sleep.

**When to use.** Every retry of network I/O, database deadlocks, file locks held by antivirus or OneDrive, Roblox DataStore calls (see the DataStore skill and [[Error Handling Result Types and Resilience]]). Only retry **transient, idempotent** operations (or ones with an idempotency key).

**Complexity.** Trivial; the hard part is policy: max attempts, overall deadline, which errors are transient, honouring `Retry-After`.

**Code (C#).**

Not run — check before use.
```csharp
public static class Backoff
{
    private static double ExpMs(int attempt, TimeSpan baseDelay, TimeSpan cap) =>
        Math.Min(cap.TotalMilliseconds, baseDelay.TotalMilliseconds * Math.Pow(2, attempt));   // Pow overflow -> Infinity -> capped

    public static TimeSpan FullJitter(int attempt, TimeSpan baseDelay, TimeSpan cap) =>
        TimeSpan.FromMilliseconds(Random.Shared.NextDouble() * ExpMs(attempt, baseDelay, cap));

    public static TimeSpan EqualJitter(int attempt, TimeSpan baseDelay, TimeSpan cap)
    {
        double half = ExpMs(attempt, baseDelay, cap) / 2;
        return TimeSpan.FromMilliseconds(half + Random.Shared.NextDouble() * half);
    }

    public static TimeSpan Decorrelated(TimeSpan previous, TimeSpan baseDelay, TimeSpan cap)
    {
        double lo = baseDelay.TotalMilliseconds, hi = Math.Max(lo, previous.TotalMilliseconds * 3);
        return TimeSpan.FromMilliseconds(Math.Min(cap.TotalMilliseconds, lo + Random.Shared.NextDouble() * (hi - lo)));
    }

    public static async Task<T> RetryAsync<T>(
        Func<CancellationToken, Task<T>> operation,
        Func<Exception, bool> isTransient,
        int maxAttempts = 5,
        CancellationToken ct = default)
    {
        for (int attempt = 0; ; attempt++)
        {
            try { return await operation(ct).ConfigureAwait(false); }
            catch (Exception ex) when (attempt < maxAttempts - 1 && isTransient(ex) && !ct.IsCancellationRequested)
            {
                var delay = FullJitter(attempt, TimeSpan.FromMilliseconds(200), TimeSpan.FromSeconds(20));
                await Task.Delay(delay, ct).ConfigureAwait(false);
            }
        }
    }
}

// Polly v8 equivalent (Microsoft.Extensions.Http.Resilience uses Polly underneath):
// var pipeline = new ResiliencePipelineBuilder()
//     .AddRetry(new RetryStrategyOptions
//     {
//         MaxRetryAttempts = 4,
//         Delay = TimeSpan.FromMilliseconds(200),
//         BackoffType = DelayBackoffType.Exponential,
//         UseJitter = true,
//     })
//     .Build();
```

**Pitfalls.**
- **Retry amplification:** three layers each retrying 3 times = 27 calls per user action. Retry at one layer only (usually the outermost client), or use a retry *budget* (for example, retries at most 10% of requests).
- Retrying non-idempotent POSTs creates duplicates. Send an idempotency key.
- No overall deadline: five retries with a 20 s cap can hang a UI for over a minute. Combine with a total timeout and show progress.
- `Random` with a fixed seed in every client re-synchronises them. Use `Random.Shared`.

**References.** Marc Brooker, "Exponential Backoff And Jitter", AWS Architecture Blog, 2015-03-04 (updated 2023) — <https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/> (confirmed: full jitter as recommended approach, equal jitter variant, simulator on GitHub). Amazon Builders' Library, "Timeouts, retries, and backoff with jitter" — <https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/>. Metcalfe & Boggs, "Ethernet: distributed packet switching for local computer networks", *CACM* 19(7), 1976 (binary exponential backoff origins).

---

## 6. Debounce and throttle

**What they solve.**
- **Debounce:** run once, `wait` ms after the *last* call. Search-as-you-type, auto-save, window resize "done", validation while typing.
- **Throttle:** run at most once per `interval`, while calls keep coming. Scroll position, drag, mouse move, telemetry, progress reporting.
- **requestAnimationFrame throttling:** for anything that updates the screen, coalesce to one update per frame instead of a time interval.

**When to use vs simpler options.** If an event already fires rarely (button click), you need neither; for double-click protection, disable the button while the operation runs. For "search after typing", debounce **and** cancel the previous request (an `AbortController`), because debounce alone does not stop stale responses arriving out of order.

**Complexity.** O(1) per call.

**Code (TypeScript).**

Not run — check before use.
```typescript
export function debounce<A extends unknown[]>(fn: (...args: A) => void, waitMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const debounced = (...args: A) => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => { timer = undefined; fn(...args); }, waitMs);
  };
  debounced.cancel = () => { if (timer !== undefined) clearTimeout(timer); timer = undefined; };
  return debounced;
}

/** Leading + trailing throttle: fires immediately, then at most once per interval with the latest args. */
export function throttle<A extends unknown[]>(fn: (...args: A) => void, intervalMs: number) {
  let last = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: A | undefined;
  return (...args: A) => {
    const now = performance.now();
    const remaining = intervalMs - (now - last);
    if (remaining <= 0) {
      if (timer !== undefined) { clearTimeout(timer); timer = undefined; }
      last = now; pending = undefined;
      fn(...args);
    } else {
      pending = args;
      timer ??= setTimeout(() => {
        timer = undefined; last = performance.now();
        const a = pending!; pending = undefined;
        fn(...a);
      }, remaining);
    }
  };
}

/** One call per animation frame, latest args win. */
export function rafThrottle<A extends unknown[]>(fn: (...args: A) => void) {
  let frame = 0; let latest: A;
  return (...args: A) => {
    latest = args;
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; fn(...latest); });
  };
}

// Search box with debounce + cancellation of stale requests:
let ctrl: AbortController | undefined;
const search = debounce(async (q: string) => {
  ctrl?.abort();
  ctrl = new AbortController();
  try {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
    render(await res.json());
  } catch (e) { if ((e as Error).name !== "AbortError") throw e; }
}, 150);
declare function render(x: unknown): void;
```

**C# notes.** In Rx.NET, `Throttle(TimeSpan)` is a **debounce** (emits after a quiet period) and `Sample(TimeSpan)` is a throttle. Without Rx, a debounce is "cancel the previous `CancellationTokenSource`, `await Task.Delay(wait, token)`, then run" on the UI thread. In WPF, `DispatcherTimer` restarted on each keystroke is the simplest debounce. In Roblox, debounce is a per-player timestamp check on the server (`os.clock()`), not a timer.

**Pitfalls.**
- React: creating the debounced function inside render makes a new one every render, so it never debounces. Create it once (`useMemo`/`useRef`) and cancel it on unmount.
- Debounce delays that are too long feel broken: 100–300 ms for search, 500–2000 ms for auto-save.
- A debounced auto-save loses the last edit if the app closes; flush on `beforeunload`/window closing.

**References.** Lodash `debounce`/`throttle` documentation (the de facto semantics: `leading`, `trailing`, `maxWait`). MDN, `requestAnimationFrame` and `AbortController`. ReactiveX documentation for `Debounce`/`Throttle`/`Sample` operators.

---

## 7. Circuit breaker

**What it solves.** When a dependency is down, every call still waits for a timeout, tying up threads and making the user wait. A circuit breaker counts failures and, past a threshold, **opens**: calls fail immediately for a cool-down period. Then it goes **half-open**: one trial call is let through; success **closes** it, failure opens it again. Michael Nygard popularised the pattern in *Release It!*.

**When to use vs simpler options.** Retries alone are fine for rare blips. Add a breaker when a dependency can be down for minutes (a third-party API, a database failover, a licence server) and many calls depend on it. In .NET, use Polly v8's `AddCircuitBreaker` (options: `FailureRatio`, `SamplingDuration`, `MinimumThroughput`, `BreakDuration`) or `Microsoft.Extensions.Http.Resilience`'s standard handler. Hand-roll only for learning or for tiny apps without dependencies.

**Complexity.** O(1) per call.

**Code (C#, consecutive-failure breaker).**

Not run — check before use.
```csharp
public sealed class BrokenCircuitException : Exception
{
    public BrokenCircuitException() : base("Circuit is open; call rejected without trying.") { }
}

public sealed class CircuitBreaker
{
    public enum State { Closed, Open, HalfOpen }

    private readonly int _failureThreshold;
    private readonly TimeSpan _breakDuration;
    private readonly TimeProvider _time;
    private readonly Func<Exception, bool> _countsAsFailure;
    private readonly object _gate = new();
    private State _state = State.Closed;
    private int _failures;
    private DateTimeOffset _openedAt;
    private bool _trialInFlight;

    public CircuitBreaker(int failureThreshold, TimeSpan breakDuration,
                          Func<Exception, bool>? countsAsFailure = null, TimeProvider? time = null)
    {
        _failureThreshold = failureThreshold; _breakDuration = breakDuration;
        _countsAsFailure = countsAsFailure ?? (ex => ex is not OperationCanceledException);
        _time = time ?? TimeProvider.System;
    }

    public State Current { get { lock (_gate) return _state; } }

    public async Task<T> ExecuteAsync<T>(Func<Task<T>> action)
    {
        lock (_gate)
        {
            if (_state == State.Open)
            {
                if (_time.GetUtcNow() - _openedAt < _breakDuration) throw new BrokenCircuitException();
                _state = State.HalfOpen;
                _trialInFlight = false;
            }
            if (_state == State.HalfOpen)
            {
                if (_trialInFlight) throw new BrokenCircuitException();   // only one trial at a time
                _trialInFlight = true;
            }
        }

        try
        {
            T result = await action().ConfigureAwait(false);
            lock (_gate) { _state = State.Closed; _failures = 0; _trialInFlight = false; }
            return result;
        }
        catch (Exception ex) when (_countsAsFailure(ex))
        {
            lock (_gate)
            {
                _failures++;
                if (_state == State.HalfOpen || _failures >= _failureThreshold)
                {
                    _state = State.Open; _openedAt = _time.GetUtcNow(); _failures = 0;
                }
                _trialInFlight = false;
            }
            throw;
        }
    }
}

// Test with FakeTimeProvider: threshold 3, break 30 s.
// 3 failing calls -> Current == Open; a 4th call throws BrokenCircuitException without invoking the action;
// advance time 30 s -> next call runs (half-open); success -> Closed.
```

**Pitfalls.**
- Counting client errors (HTTP 400, validation) as failures opens the circuit because of bad input. Only count timeouts, 5xx, connection errors.
- One breaker for a whole host when only one endpoint is broken; scope breakers per dependency (or per endpoint).
- Show the user a useful state ("Sync paused, retrying in 30 s") instead of a generic error.
- If the half-open trial throws a non-counted exception, the code above leaves it half-open with `_trialInFlight = true`; add a `finally` reset if your filter excludes common exceptions.

**References.** Michael T. Nygard, *Release It! Design and Deploy Production-Ready Software* (Pragmatic Bookshelf, 2007; 2nd ed. 2018), "Stability Patterns: Circuit Breaker". Martin Fowler, "CircuitBreaker" (bliki, 2014) — <https://martinfowler.com/bliki/CircuitBreaker.html>. Polly documentation, "Circuit breaker resilience strategy" (pollydocs.org).

---

## 8. Priority queues

**What it solves.** Always take the smallest (or most urgent) item next: job schedulers, Dijkstra/A*, merging sorted streams, "top k", event simulation, download queues with priorities.

**What to use.**
- **.NET 6+:** `PriorityQueue<TElement, TPriority>` (a 4-ary min-heap). It has **no decrease-key** and is **not stable** (equal priorities come out in any order).
- **JavaScript/TypeScript:** no built-in heap; use the one below or a package.
- **Sorted list** when there are under ~50 items and you also need ordered iteration.
- **Timer wheel** (section 9) when the "priority" is a due time and you have huge numbers of timers.

**Complexity.** Binary heap: push O(log n), pop O(log n), peek O(1), build from array O(n).

**Code (TypeScript binary heap, plus C# idioms).**

Not run — check before use.
```typescript
export class MinHeap<T> {
  private a: T[] = [];
  constructor(private readonly less: (x: T, y: T) => boolean) {}
  get size(): number { return this.a.length; }
  peek(): T | undefined { return this.a[0]; }

  push(v: T): void {
    const a = this.a;
    a.push(v);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  pop(): T | undefined {
    const a = this.a;
    if (a.length === 0) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && this.less(a[l], a[m])) m = l;
        if (r < a.length && this.less(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

// Stable ordering: add a sequence number as a tie-breaker.
type Job = { priority: number; seq: number; name: string };
let seq = 0;
const q = new MinHeap<Job>((x, y) => x.priority < y.priority || (x.priority === y.priority && x.seq < y.seq));
q.push({ priority: 2, seq: seq++, name: "thumbnail" });
q.push({ priority: 1, seq: seq++, name: "open file" });
q.push({ priority: 2, seq: seq++, name: "index" });
console.assert(q.pop()!.name === "open file" && q.pop()!.name === "thumbnail");
```

Not run — check before use.
```csharp
// .NET: lazy deletion instead of decrease-key (standard trick for Dijkstra/A*).
var pq = new PriorityQueue<int, double>();
var best = new Dictionary<int, double>();
void Relax(int node, double cost)
{
    if (best.TryGetValue(node, out var old) && old <= cost) return;
    best[node] = cost;
    pq.Enqueue(node, cost);                  // old entry stays in the heap...
}
while (pq.TryDequeue(out var node, out var cost))
{
    if (cost > best[node]) continue;         // ...and is skipped here when it surfaces
    // expand node
}

// Stable FIFO among equal priorities: use a tuple priority (priority, sequence).
var jobs = new PriorityQueue<string, (int Priority, long Seq)>();
```

**Pitfalls.** Mutating an item's priority field while it is inside the heap silently corrupts it; always push a new entry. "Max-heap" in .NET: pass a reversed comparer (`Comparer<int>.Create((a, b) => b.CompareTo(a))`).

**References.** Williams, "Algorithm 232: Heapsort", *CACM* 7(6), 1964 (the binary heap). CLRS, chapter "Heapsort" (priority queues section). .NET API docs, `PriorityQueue<TElement,TPriority>`.

---

## 9. Timer wheels

**What it solves.** Thousands to millions of timeouts (connection idle timers, request deadlines, game buff expiries, retry schedules) where most are cancelled before firing. A heap makes every start/cancel O(log n); a **timing wheel** makes start, cancel and per-tick work O(1) on average.

**How it works.** An array of `S` slots, each a list of timers; a pointer advances one slot per tick. A timer due in `t` ticks goes in slot `(now + t) mod S` with a "rounds remaining" count of `(t − 1) / S` (the **hashed** wheel). A **hierarchical** wheel instead uses several wheels of coarser granularity (seconds, minutes, hours) and cascades timers down, like a clock. Varghese & Lauck (1987) analysed both. Netty's `HashedWheelTimer`, Kafka's purgatory (hierarchical) and the Linux kernel's timer subsystem use these ideas.

**When to use vs simpler options.** For tens or hundreds of timers in an app, use `Task.Delay`, `PeriodicTimer`, `System.Threading.Timer` or a `PriorityQueue` of due times; .NET's own timer queue is efficient. Reach for a wheel in servers or simulations with very many short-lived timers, or in games where you already have a fixed tick (expire buffs on tick N).

**Complexity.** Schedule O(1), cancel O(1) (mark-and-skip), tick O(timers in the slot). Precision is one tick.

**Code (C#, hashed wheel driven by your own tick).**

Not run — check before use.
```csharp
public sealed class HashedTimerWheel
{
    private sealed class Entry
    {
        public required Action Callback;
        public long Rounds;
        public bool Cancelled;
    }
    private sealed class Cancellation(Entry e) : IDisposable { public void Dispose() => e.Cancelled = true; }

    private readonly LinkedList<Entry>[] _slots;
    private readonly TimeSpan _tick;
    private long _currentTick;

    public HashedTimerWheel(int slots, TimeSpan tick)
    {
        _slots = new LinkedList<Entry>[slots];
        for (int i = 0; i < slots; i++) _slots[i] = new LinkedList<Entry>();
        _tick = tick;
    }

    public IDisposable Schedule(TimeSpan delay, Action callback)
    {
        long ticks = Math.Max(1, (long)Math.Ceiling(delay / _tick));
        var e = new Entry { Callback = callback, Rounds = (ticks - 1) / _slots.Length };
        _slots[(int)((_currentTick + ticks) % _slots.Length)].AddLast(e);
        return new Cancellation(e);
    }

    /// <summary>Call once per tick (e.g. from a PeriodicTimer loop or your game's fixed update).</summary>
    public void Advance()
    {
        _currentTick++;
        var list = _slots[(int)(_currentTick % _slots.Length)];
        for (var node = list.First; node is not null;)
        {
            var next = node.Next;
            var e = node.Value;
            if (e.Cancelled) list.Remove(node);
            else if (e.Rounds == 0) { list.Remove(node); e.Callback(); }
            else e.Rounds--;
            node = next;
        }
    }
}

// 8 slots of 100 ms. A 250 ms timer fires on the 3rd Advance(); a 1,000 ms timer (10 ticks) sits in
// slot 2 with Rounds = 1, is skipped on tick 2 and fires on tick 10.
// Driving it:  using var pt = new PeriodicTimer(TimeSpan.FromMilliseconds(100));
//              while (await pt.WaitForNextTickAsync(ct)) wheel.Advance();
```

**Pitfalls.** Not thread-safe: schedule and advance on one thread, or lock. A slow tick delays all timers in that slot; run callbacks off the tick thread if they do I/O. If the driving timer falls behind, call `Advance()` as many times as ticks elapsed.

**References.** Varghese & Lauck, "Hashed and hierarchical timing wheels: data structures for the efficient implementation of a timer facility", *Proceedings of the 11th ACM SOSP* (1987), pp. 25–38; extended in *IEEE/ACM Transactions on Networking* 5(6), 1997 (confirmed). Adrian Colyer, "the morning paper" summary, 2015-11-23 — <https://blog.acolyer.org/2015/11/23/hashed-and-hierarchical-timing-wheels/>.

---

## 10. Consistent hashing

**What it solves.** Spread keys over N servers (cache nodes, shards, game server instances) so that adding or removing one server moves only about 1/N of the keys. Plain `hash(key) % N` moves almost every key when N changes.

**Three algorithms.**
- **Hash ring** (Karger et al., 1997): hash servers onto a circle (many **virtual nodes** each, for balance); a key belongs to the first server clockwise from its hash. Supports arbitrary server names and removal of any server. Used by Dynamo-style stores and many cache clients.
- **Jump consistent hash** (Lamping & Veach, 2014): a few lines, no memory, near-perfect balance, but buckets are numbered 0..N−1 and you can only add/remove at the end. Ideal for sharding into numbered partitions.
- **Rendezvous / highest random weight** (Thaler & Ravishankar, 1998): for each key, score every server with `hash(server, key)` and pick the highest. O(N) per lookup, no ring, trivially supports weights and "top 2 servers for replicas".

**When to use vs simpler options.** Single-machine app: you don't need any of these. Fixed number of shards that never changes: `hash % N` is fine. Use consistent hashing when nodes come and go (cache clusters, scaling game servers, distributing work among workers).

**Complexity.** Ring: lookup O(log(N × V)) with binary search; memory O(N × V). Jump: O(ln N) time, O(1) memory. Rendezvous: O(N) per lookup.

**Code (C#).** Needs NuGet `System.IO.Hashing` for a stable hash (never `string.GetHashCode()`, which is randomised per process in .NET Core).

Not run — check before use.
```csharp
using System.IO.Hashing;
using System.Text;

public sealed class HashRing
{
    private readonly ulong[] _points;
    private readonly string[] _owners;

    public HashRing(IEnumerable<string> nodes, int virtualNodes = 160)
    {
        var pts = new List<(ulong Point, string Node)>();
        foreach (var n in nodes)
            for (int v = 0; v < virtualNodes; v++) pts.Add((Hash(n + "-vn-" + v), n));
        pts.Sort((a, b) => a.Point.CompareTo(b.Point));
        _points = pts.Select(p => p.Point).ToArray();
        _owners = pts.Select(p => p.Node).ToArray();
    }

    public string NodeFor(string key)
    {
        int i = Array.BinarySearch(_points, Hash(key));
        if (i < 0) i = ~i;                              // first point >= hash
        return _owners[i == _points.Length ? 0 : i];    // wrap around the circle
    }

    public static ulong Hash(string s) => XxHash64.HashToUInt64(Encoding.UTF8.GetBytes(s));
}

public static class JumpHash
{
    /// <summary>Lamping and Veach 2014, transcribed from the paper's C++ listing.</summary>
    public static int Bucket(ulong key, int numBuckets)
    {
        long b = -1, j = 0;
        while (j < numBuckets)
        {
            b = j;
            key = unchecked(key * 2862933555777941757UL + 1);
            j = (long)((b + 1) * ((double)(1L << 31) / (double)((key >> 33) + 1)));
        }
        return (int)b;
    }
}

public static class Rendezvous
{
    public static string Pick(string key, IReadOnlyList<string> nodes) =>
        nodes.MaxBy(n => HashRing.Hash(n + "|" + key))!;
}

// Check: with 10 nodes, removing one should move roughly 10% of 100,000 keys under HashRing,
// and JumpHash.Bucket(k, 11) vs Bucket(k, 10) should differ for roughly 1/11 of keys.
```

**Pitfalls.** Too few virtual nodes gives badly uneven load (use 100–200 per node). All clients must use the *same* hash function and node list, or they disagree about ownership. Hot keys still overload one node; consistent hashing balances keys, not traffic.

**References.** Karger, Lehman, Leighton, Panigrahy, Levine & Lewin, "Consistent hashing and random trees: distributed caching protocols for relieving hot spots on the World Wide Web", *STOC 1997*. Lamping & Veach, "A Fast, Minimal Memory, Consistent Hash Algorithm", arXiv:1406.2294, 2014. Thaler & Ravishankar, "Using name-based mappings to increase hit rates", *IEEE/ACM Transactions on Networking* 6(1), 1998. DeCandia et al., "Dynamo: Amazon's highly available key-value store", *SOSP 2007*.

---

## 11. Bloom filters

**What it solves.** "Have I definitely *not* seen this?" in tiny memory. A Bloom filter answers "definitely not present" or "probably present", with a tunable false-positive rate and **no false negatives**. Uses: skip a disk/network lookup for keys that cannot exist (LSM-tree databases like RocksDB and Cassandra do this per file), "already crawled this URL?", "has this user seen this tip?", client-side checks of a known-bad list.

**How it works.** A bit array of `m` bits and `k` hash functions. Add: set the `k` bits. Query: if any of the `k` bits is 0, the item was never added.

**Sizing formulas** for `n` items and false-positive rate `p`:
- `m = −n × ln(p) / (ln 2)²` bits
- `k = (m / n) × ln 2` hash functions
- Example: 1,000,000 items at 1% → about 9.6 million bits (≈ 1.14 MiB) and k = 7.

**Double hashing.** Kirsch & Mitzenmacher showed that two hashes `h1 + i × h2` work as well as `k` independent ones, so you compute two hashes per item.

**When to use vs simpler options.** A `HashSet<T>` is exact and fine up to millions of small items if memory allows. Use a Bloom filter when memory or transfer size matters, or the set lives elsewhere (on disk, on a server) and the filter is a cheap pre-check. Need deletes? Use a **counting Bloom filter** or a **cuckoo filter** (Fan et al., 2014).

**Complexity.** O(k) per add and query; memory ~1.44 × log2(1/p) bits per item.

**Code (C#, `System.IO.Hashing` for the two hashes).**

Not run — check before use.
```csharp
using System.IO.Hashing;

public sealed class BloomFilter
{
    private readonly ulong[] _bits;
    private readonly ulong _m;
    private readonly int _k;

    public BloomFilter(int expectedItems, double falsePositiveRate)
    {
        double ln2 = Math.Log(2);
        _m = (ulong)Math.Ceiling(-expectedItems * Math.Log(falsePositiveRate) / (ln2 * ln2));
        _k = Math.Max(1, (int)Math.Round((double)_m / expectedItems * ln2));
        _bits = new ulong[(_m + 63) / 64];
    }

    public int HashCount => _k;
    public ulong BitCount => _m;

    public void Add(ReadOnlySpan<byte> item)
    {
        var (h1, h2) = Hashes(item);
        for (int i = 0; i < _k; i++) { ulong bit = (h1 + (ulong)i * h2) % _m; _bits[bit >> 6] |= 1UL << (int)(bit & 63); }
    }

    public bool MightContain(ReadOnlySpan<byte> item)
    {
        var (h1, h2) = Hashes(item);
        for (int i = 0; i < _k; i++)
        {
            ulong bit = (h1 + (ulong)i * h2) % _m;
            if ((_bits[bit >> 6] & (1UL << (int)(bit & 63))) == 0) return false;   // definitely absent
        }
        return true;                                                               // probably present
    }

    private static (ulong, ulong) Hashes(ReadOnlySpan<byte> item) =>
        (XxHash3.HashToUInt64(item, 0), XxHash3.HashToUInt64(item, 0x5bd1e995) | 1);   // h2 odd
}

// var bf = new BloomFilter(1_000_000, 0.01);   // BitCount ~ 9.59 million, HashCount == 7
// bf.Add("hello"u8);
// bf.MightContain("hello"u8) == true; bf.MightContain("nope"u8) is almost always false
// Test: add 1M random keys, query 1M others, measured false-positive rate should be about 1%.
```

**Pitfalls.** Overfilling: past `n` items the false-positive rate climbs fast; size for growth or use a scalable Bloom filter. You cannot list members or remove them. If attackers choose the items, seed the hashes secretly or they can craft collisions.

**References.** Burton H. Bloom, "Space/time trade-offs in hash coding with allowable errors", *CACM* 13(7), 1970. Kirsch & Mitzenmacher, "Less hashing, same performance: building a better Bloom filter", *ESA 2006* (journal version in *Random Structures & Algorithms*, 2008). Broder & Mitzenmacher, "Network applications of Bloom filters: a survey", *Internet Mathematics* 1(4), 2004. Fan, Andersen, Kaminsky & Mitzenmacher, "Cuckoo filter: practically better than Bloom", *CoNEXT 2014*.

---

## 12. Hashing and checksums - which one when

**What it solves.** Turning bytes into a short fingerprint. The right choice depends on *who* could be trying to fool you.

| Need | Use | .NET API | Why not the others |
|---|---|---|---|
| Detect accidental corruption in a file/packet (zip, PNG, Ethernet use it) | **CRC32** (or CRC32C/CRC64) | `System.IO.Hashing.Crc32` / `Crc64` | 32 bits: collisions likely past ~65,000 items (birthday bound), trivial to forge |
| Hash table keys, cache keys, change detection, local dedupe where nobody is adversarial | **XXH3** (64 or 128-bit) | `System.IO.Hashing.XxHash3` / `XxHash128` | SHA-256 is several times slower for no gain here |
| Content addressing, integrity of downloads, dedupe across users, anything an attacker could craft | **SHA-256** (or BLAKE3) | `System.Security.Cryptography.SHA256` | xxHash/CRC collisions can be manufactured |
| Proving a message came from someone with a key | **HMAC-SHA256** or a signature | `HMACSHA256` | A plain hash proves nothing about the sender |
| Passwords | **Argon2id / PBKDF2**, never a plain hash | `Rfc2898DeriveBytes.Pbkdf2`; Argon2 via a vetted package | Fast hashes make brute force cheap |
| In-memory hashing of your own types | `HashCode.Combine(...)` | `System.HashCode` | **Randomised per process**: never store or send it |

MD5 and SHA-1 are broken for collision resistance (the 2017 "SHAttered" SHA-1 collision); only use them to talk to legacy systems that require them. Git uses SHA-1 (with collision detection) and is moving to SHA-256.

**Code (C#).**

Not run — check before use.
```csharp
using System.IO.Hashing;             // NuGet: System.IO.Hashing
using System.Security.Cryptography;

// SHA-256 of a large file, streaming (.NET 7+).
await using (var fs = File.OpenRead(path))
{
    byte[] sha = await SHA256.HashDataAsync(fs);
    string id = Convert.ToHexString(sha).ToLowerInvariant();   // or Convert.ToHexStringLower on .NET 9+
}

// Fast non-cryptographic fingerprints of a buffer.
uint crc = Crc32.HashToUInt32(bytes);
ulong xx = XxHash3.HashToUInt64(bytes);
UInt128 xx128 = XxHash128.HashToUInt128(bytes);

// Incremental over a stream.
var h = new XxHash3();
await using (var fs2 = File.OpenRead(path)) await h.AppendAsync(fs2);
ulong fileXx = h.GetCurrentHashAsUInt64();

// Quick change detection for a desktop app's file watcher: compare (size, last-write time) first,
// hash only when those differ, and use XXH3 unless the hash also identifies content across users.
```

**Pitfalls.**
- Persisting `GetHashCode()` (randomised per process since .NET Core) in a file or database.
- Hashing strings without fixing the encoding: always hash UTF-8 bytes of NFC-normalised text.
- Using a 32-bit hash as a unique ID. Birthday bound: a 50% chance of some collision at about 2^(bits/2) items; 64-bit is ~4 billion items, 128-bit or SHA-256 for anything global.
- Comparing secret hashes/tokens with `==`: use `CryptographicOperations.FixedTimeEquals`.

**References.** NIST FIPS 180-4, *Secure Hash Standard* (SHA-2 family). xxHash by Yann Collet, specification and benchmarks — <https://github.com/Cyan4973/xxHash>. Peterson & Brown, "Cyclic codes for error detection", *Proceedings of the IRE* 49(1), 1961 (CRC). Stevens et al., "The first collision for full SHA-1", *CRYPTO 2017*. See [[Crypto Libraries - Don't Roll Your Own]].

---

## 13. Content-addressed storage and chunking

**What it solves.** Sync and backup tools want to (1) store identical data once (dedupe) and (2) send only what changed. **Content addressing** names each blob by the hash of its content: same bytes, same name, stored once; the hash also verifies integrity. Git (whole objects), IPFS, Docker/OCI image layers, restic, Borg and Kopia all work this way.

**Why chunking.** Hashing whole files dedupes only identical files. Splitting files into **fixed-size** blocks breaks on inserts: one byte inserted at the start shifts every block boundary and every block hash changes. **Content-defined chunking (CDC)** picks boundaries from the *content* itself using a rolling hash over a small window: "cut here when the hash's chosen bits are all zero". An insert only changes the chunks around it; boundaries downstream re-synchronise.

**The algorithms.**
- **Rabin fingerprint** (Rabin 1981) rolling hash; used by LBFS (2001) and restic.
- **Buzhash** (cyclic polynomial) rolling hash; used by Borg.
- **Gear hash**: `fp = (fp << 1) + Gear[byte]`, one shift and one add per byte; the top bits depend on the last 64 bytes.
- **FastCDC** (Xia et al., USENIX ATC 2016): Gear hash plus (a) a simplified, wider mask check, (b) skipping cut-point checks below the minimum chunk size, and (c) **normalised chunking**: a stricter mask before the target average size and a looser one after it, so sizes cluster near the average. The paper reports about 10× the speed of Rabin-based CDC with similar dedupe ratio. A 2020 *IEEE TPDS* journal version adds more techniques.
- **rsync** is a different idea: the receiver sends block checksums (weak rolling + strong) and the sender finds matching blocks at any offset (Tridgell & Mackerras, 1996).

**When to use vs simpler options.** Syncing whole small files (settings, saves under a few MB) → whole-file SHA-256 and upload changed files; that is what most apps need. Big files edited in place (VM images, databases, game assets, video projects) or dedupe across many versions → CDC. Don't invent a backup format; if you need backups, ship restic or Kopia, or call a cloud API that does delta sync.

**Complexity.** O(n) over the bytes, one table lookup + shift + add per byte. Chunk store lookups are hash-table/filesystem O(1).

**Code (C#, FastCDC-style chunker + content-addressed store).** The Gear table must be **fixed forever** (it is part of your storage format), so it is generated from a constant seed. The masks use the *top* bits of the Gear hash, which depend on the most bytes.

Not run — check before use.
```csharp
using System.Numerics;
using System.Security.Cryptography;

public static class FastCdc
{
    private static readonly ulong[] Gear = BuildGear(0x6A09E667F3BCC908UL);

    private static ulong[] BuildGear(ulong seed)            // SplitMix64: deterministic 256 x 64-bit table
    {
        var g = new ulong[256];
        for (int i = 0; i < 256; i++)
        {
            seed += 0x9E3779B97F4A7C15UL;
            ulong z = seed;
            z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9UL;
            z = (z ^ (z >> 27)) * 0x94D049BB133111EBUL;
            g[i] = z ^ (z >> 31);
        }
        return g;
    }

    /// <summary>Length of the next chunk at the start of data (normalised chunking, level 2).</summary>
    public static int NextCut(ReadOnlySpan<byte> data, int minSize, int avgSize, int maxSize)
    {
        int n = data.Length;
        if (n <= minSize) return n;
        if (n > maxSize) n = maxSize;
        int normal = Math.Min(avgSize, n);
        int bits = BitOperations.Log2((uint)avgSize);          // avg 8 KiB -> 13
        ulong maskS = ~0UL << (64 - (bits + 2));               // 15 bits: harder to cut before the average
        ulong maskL = ~0UL << (64 - (bits - 2));               // 11 bits: easier to cut after it
        ulong fp = 0;
        int i = minSize;                                       // skip: no cuts inside the minimum size
        for (; i < normal; i++) { fp = (fp << 1) + Gear[data[i]]; if ((fp & maskS) == 0) return i + 1; }
        for (; i < n; i++)      { fp = (fp << 1) + Gear[data[i]]; if ((fp & maskL) == 0) return i + 1; }
        return n;
    }

    public static List<(int Offset, int Length)> Split(ReadOnlySpan<byte> data,
        int minSize = 2 * 1024, int avgSize = 8 * 1024, int maxSize = 64 * 1024)
    {
        var chunks = new List<(int, int)>();
        for (int offset = 0; offset < data.Length;)
        {
            int len = NextCut(data[offset..], minSize, avgSize, maxSize);
            chunks.Add((offset, len));
            offset += len;
        }
        return chunks;
    }
}

public sealed class ChunkStore(string root)
{
    /// <summary>Stores a file as chunks; returns the manifest (ordered chunk ids).</summary>
    public List<string> Put(byte[] file)
    {
        var manifest = new List<string>();
        foreach (var (offset, length) in FastCdc.Split(file))
        {
            var chunk = file.AsSpan(offset, length);
            string id = Convert.ToHexString(SHA256.HashData(chunk)).ToLowerInvariant();
            string path = Path.Combine(root, id[..2], id);       // fan out into 256 folders
            if (!File.Exists(path))
            {
                Directory.CreateDirectory(Path.GetDirectoryName(path)!);
                string tmp = path + ".tmp";
                File.WriteAllBytes(tmp, chunk.ToArray());
                File.Move(tmp, path, overwrite: true);            // atomic-ish publish
            }
            manifest.Add(id);
        }
        return manifest;
    }

    public byte[] Get(IEnumerable<string> manifest) =>
        manifest.SelectMany(id => File.ReadAllBytes(Path.Combine(root, id[..2], id))).ToArray();
}

// Test: chunk a 10 MB random buffer, insert 100 bytes near the start, chunk again:
// all but one or two chunk ids should be shared between the two manifests.
// Sync: send the manifest; the server replies with ids it lacks; upload only those chunks.
```

**Pitfalls.**
- Changing the Gear table, masks or sizes changes every boundary: you lose dedupe against old data. Version your chunker parameters in the manifest.
- Encrypting chunks with random IVs breaks dedupe; convergent encryption (key derived from content) restores it but leaks "do you have this file?" to anyone who has the same file. Know the trade-off.
- Memory: the sample loads a whole file. For big files, read a buffer of `maxSize` bytes at a time and carry over the remainder.
- Garbage collection of unreferenced chunks needs a mark-and-sweep over manifests; never delete chunks while a backup is writing.

**References.** Xia, Zhou, Jiang, Feng, Hua, Hu, Liu & Zhang, "FastCDC: a Fast and Efficient Content-Defined Chunking Approach for Data Deduplication", *USENIX ATC 2016*, pp. 101–114 — <https://www.usenix.org/conference/atc16/technical-sessions/presentation/xia> (confirmed). Muthitacharoen, Chen & Mazières, "A low-bandwidth network file system", *SOSP 2001* (LBFS, CDC with Rabin). Rabin, "Fingerprinting by random polynomials", Harvard TR-15-81, 1981. Tridgell & Mackerras, "The rsync algorithm", ANU TR-CS-96-05, 1996. The `fastcdc` Rust crate (docs.rs) for reference implementations of the 2016 and 2020 variants.

---

## 14. Logical clocks and vector clocks

**What it solves.** Wall clocks on different devices disagree, so "last write by timestamp" can throw away a newer edit from a device whose clock runs slow. Logical clocks order events by causality instead.

- **Lamport clock** (1978): one counter per replica; increment on each event; on receive set `max(local, received) + 1`. Gives a total order consistent with causality, but cannot tell you whether two events were **concurrent**.
- **Vector clock** (Fidge 1988; Mattern 1989): one counter *per replica*. Comparing two vectors tells you `Before`, `After`, `Equal` or `Concurrent`. Concurrent = a real conflict you must merge or show to the user.
- **Hybrid logical clocks** (Kulkarni et al., 2014): physical time plus a logical counter, so timestamps stay close to wall time but respect causality; used by CockroachDB and many sync engines.
- **Version vectors**: vector clocks attached to *data versions* rather than events; what Dynamo-style stores and file sync tools use.

**When to use vs simpler options.** Single server as the source of truth → server-assigned version numbers (row version / ETag, optimistic concurrency) are simpler and enough. Multi-device offline edits with peer-to-peer or "any device can be ahead" → version vectors. CRDT libraries handle this internally.

**Complexity.** Vector compare/merge O(number of replicas). Vectors grow with the number of devices that ever wrote; prune retired devices carefully.

**Code (C#).**

Not run — check before use.
```csharp
using System.Collections.Immutable;

public enum CausalOrder { Equal, Before, After, Concurrent }

public sealed record VectorClock(ImmutableDictionary<string, long> Counters)
{
    public static readonly VectorClock Empty = new(ImmutableDictionary<string, long>.Empty);

    private static long Get(IReadOnlyDictionary<string, long> d, string k) => d.TryGetValue(k, out var v) ? v : 0;

    public VectorClock Tick(string replica) => new(Counters.SetItem(replica, Get(Counters, replica) + 1));

    public VectorClock Merge(VectorClock other)
    {
        var b = Counters.ToBuilder();
        foreach (var (k, v) in other.Counters) b[k] = Math.Max(v, Get(Counters, k));
        return new VectorClock(b.ToImmutable());
    }

    public CausalOrder Compare(VectorClock other)
    {
        bool less = false, greater = false;
        foreach (var k in Counters.Keys.Union(other.Counters.Keys))
        {
            long a = Get(Counters, k), b = Get(other.Counters, k);
            if (a < b) less = true; else if (a > b) greater = true;
        }
        return (less, greater) switch
        {
            (false, false) => CausalOrder.Equal,
            (true, false) => CausalOrder.Before,
            (false, true) => CausalOrder.After,
            _ => CausalOrder.Concurrent,
        };
    }
}

// var laptop = VectorClock.Empty.Tick("laptop");           // {laptop:1}
// var phone = laptop.Tick("phone");                        // {laptop:1, phone:1}  (phone synced, then edited)
// var laptop2 = laptop.Tick("laptop");                     // {laptop:2}           (edited offline)
// phone.Compare(laptop) == CausalOrder.After
// phone.Compare(laptop2) == CausalOrder.Concurrent        // conflict: merge or ask the user
```

**Pitfalls.** Using device names that can collide (two devices both called "PC"): use a random replica ID generated on install. Comparing with `Concurrent` treated as "newest wins by timestamp" silently loses data; at least keep both versions ("conflicted copy", like Dropbox does).

**References.** Lamport, "Time, clocks, and the ordering of events in a distributed system", *CACM* 21(7), 1978. Fidge, "Timestamps in message-passing systems that preserve the partial ordering", *Proc. 11th Australian Computer Science Conference*, 1988. Mattern, "Virtual time and global states of distributed systems", *Parallel and Distributed Algorithms*, 1989. Kulkarni, Demirbas, Madappa, Avva & Leone, "Logical physical clocks", *OPODIS 2014*. Kleppmann, *Designing Data-Intensive Applications* (O'Reilly, 2017), chapter 5 "Replication" (detecting concurrent writes).

---

## 15. CRDT basics

**What it solves.** Conflict-free replicated data types are data structures that replicas can update independently (offline, without coordination) and then merge in any order, any number of times, always reaching the same state (**strong eventual consistency**). The merge must be commutative, associative and idempotent (a join semi-lattice) for state-based CRDTs, or operations must commute for operation-based ones.

**The starter set.**

| CRDT | Holds | Merge rule | Good for |
|---|---|---|---|
| **LWW-register** | one value + timestamp + replica id | higher (timestamp, replica id) wins | a title, a setting, a field where losing one concurrent edit is acceptable |
| **G-Counter** | per-replica counts | element-wise max; value = sum | likes, play counts, achievements progress |
| **PN-Counter** | two G-Counters | merge both; value = P − N | inventory counts that go up and down |
| **G-Set** | grow-only set | union | tags that are never removed |
| **OR-Set** (observed-remove) | each add gets a unique tag; remove tombstones the tags it has *seen* | union of adds and removes | shopping lists, tags, membership; **add wins** over a concurrent remove |
| **LWW-map / map of registers** | per-key registers | per-key merge | JSON-like documents (Automerge, Yjs maps) |
| **Sequence CRDTs** (RGA, Logoot, YATA, Fugue) | ordered list with unique ids per element | ids give a deterministic order | collaborative text and lists |

**Sequence CRDTs, briefly.** Each character gets a unique id (replica + counter) and a reference to its neighbour at insertion time; deletes leave tombstones. **RGA** (Roh et al., 2011) and **YATA** (the algorithm behind **Yjs**, Nicolaescu et al., 2016) are the practical lineage; **Automerge** uses an RGA-style list. A known problem is **interleaving**: two people typing at the same spot concurrently can get their words mixed letter by letter. **Fugue** (Weidner & Kleppmann, *IEEE TPDS*, November 2025) defines "maximal non-interleaving" and proves FugueMax satisfies it. **Use a library: Yjs, Automerge, Loro or Diamond Types.** In .NET, mature options are thinner; a common approach is Yjs in a WebView or on a Node server, or the `ycs` .NET port (**unverified** maintenance).

**When to use vs simpler options.** If there is always a server online and edits are rare, use server-side optimistic concurrency (version number; reject or merge on conflict). Use CRDTs for offline-first apps, peer-to-peer sync, and real-time collaboration. Many "sync conflicts" are best solved by data design: append-only event logs, per-field updates instead of whole-document overwrites.

**Complexity.** Registers and counters: O(replicas). OR-Set: memory grows with tombstones unless you use the optimised version-vector OR-Set. Sequence CRDTs: modern implementations (Yjs, Diamond Types) handle large documents efficiently via run-length encoding of ids.

**Code (C#, state-based CRDTs).**

Not run — check before use.
```csharp
public readonly record struct LwwRegister<T>(T Value, long Timestamp, string ReplicaId)
{
    public LwwRegister<T> Merge(LwwRegister<T> other) =>
        other.Timestamp > Timestamp ||
        (other.Timestamp == Timestamp && string.CompareOrdinal(other.ReplicaId, ReplicaId) > 0)
            ? other : this;                         // deterministic tie-break on replica id
}

public sealed class GCounter
{
    private readonly Dictionary<string, long> _counts = new();
    public long Value => _counts.Values.Sum();
    public void Increment(string replica, long by = 1)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(by);
        _counts[replica] = _counts.GetValueOrDefault(replica) + by;
    }
    public void Merge(GCounter other)
    {
        foreach (var (r, c) in other._counts) _counts[r] = Math.Max(c, _counts.GetValueOrDefault(r));
    }
}

public sealed class PNCounter
{
    public GCounter P { get; } = new();
    public GCounter N { get; } = new();
    public long Value => P.Value - N.Value;
    public void Merge(PNCounter other) { P.Merge(other.P); N.Merge(other.N); }
}

/// <summary>Observed-remove set, add-wins, with tombstones (simple, not space-optimised).</summary>
public sealed class OrSet<T> where T : notnull
{
    private readonly Dictionary<T, HashSet<Guid>> _adds = new();
    private readonly Dictionary<T, HashSet<Guid>> _removes = new();

    public void Add(T item) => Tags(_adds, item).Add(Guid.NewGuid());

    public void Remove(T item)
    {
        if (_adds.TryGetValue(item, out var seen)) Tags(_removes, item).UnionWith(seen);  // only tags observed here
    }

    public bool Contains(T item) =>
        _adds.TryGetValue(item, out var added) &&
        (_removes.TryGetValue(item, out var removed) ? added.Except(removed).Any() : added.Count > 0);

    public IEnumerable<T> Items => _adds.Keys.Where(Contains);

    public void Merge(OrSet<T> other)
    {
        foreach (var (k, tags) in other._adds) Tags(_adds, k).UnionWith(tags);
        foreach (var (k, tags) in other._removes) Tags(_removes, k).UnionWith(tags);
    }

    private static HashSet<Guid> Tags(Dictionary<T, HashSet<Guid>> d, T key)
    {
        if (!d.TryGetValue(key, out var s)) d[key] = s = new HashSet<Guid>();
        return s;
    }
}

// Add-wins check: A adds "milk", syncs to B. Offline: B removes "milk"; A adds "milk" again.
// After A.Merge(B) and B.Merge(A), both contain "milk" (A's second add has a tag B never saw).
// G-Counter check: A +3, B +2, merge both ways -> both read 5; merging twice still 5 (idempotent).
```

**Pitfalls.**
- LWW with wall-clock timestamps inherits clock skew; use hybrid logical clocks or server time on receipt.
- Merging by *replacing* state instead of the lattice join (max/union) breaks convergence. Property-test merge for commutativity, associativity and idempotence (see [[Property-Based Testing and Fuzzing]]).
- CRDTs guarantee *convergence*, not *intent*: two users setting a counter to "10" concurrently via +5 each gives 15. Model operations, not states, when intent matters.
- Tombstones grow forever unless you garbage-collect with a causal-stability check; libraries do this, hand-rolled code rarely does.

**References.** Shapiro, Preguiça, Baquero & Zawirski, "Conflict-Free Replicated Data Types", *SSS 2011*, LNCS 6976, pp. 386–400, doi:10.1007/978-3-642-24550-3_29 (confirmed), and the companion Inria report RR-7506, "A comprehensive study of Convergent and Commutative Replicated Data Types" (2011), which catalogues counters, sets (including OR-Set), registers and sequences. Roh, Jeon, Kim & Lee, "Replicated abstract data types: building blocks for collaborative applications", *Journal of Parallel and Distributed Computing* 71(3), 2011 (RGA). Nicolaescu, Jahns, Derntl & Klamma, "Near real-time peer-to-peer shared editing on extensible data types", *GROUP 2016* (YATA/Yjs). Weidner & Kleppmann, "The Art of the Fugue: Minimizing Interleaving in Collaborative Text Editing", *IEEE TPDS*, 2025 — <https://martin.kleppmann.com/2025/11/01/fugue-minimizing-interleaving.html> (confirmed). Kleppmann, "CRDTs: The Hard Parts" (talk, 2020). crdt.tech for a curated paper list.

---

## 16. Operational transform vs CRDT

**What OT is.** Operational transformation (Ellis & Gibbs, 1989) sends *operations* ("insert 'X' at 5") and, when two operations were made concurrently, **transforms** one against the other so both sides converge. Example: both users type at position 1 of "abc"; when A receives B's insert it shifts B's position past its own if A's site wins the tie-break.

**Comparison.**

| | OT | CRDT |
|---|---|---|
| Needs a central server? | Practically yes: server-ordered OT (the Jupiter model, Nichols et al. 1995) is what Google Docs-style systems use; peer-to-peer OT is notoriously hard to get right (the TP1/TP2 properties) | No; any topology, offline for days |
| Metadata | Small (positions) | Unique ids per element + tombstones (compressed well in modern libraries) |
| Correctness | Many published OT algorithms were later shown incorrect for P2P cases | Convergence follows from the maths, though intent and interleaving still need care |
| Offline | Long offline periods mean large transform histories | Natural fit |
| Libraries | ShareDB (JSON OT), ot.js, Google's internal systems | Yjs, Automerge, Loro, Diamond Types |

**Decision.** Real-time collaboration with an always-on server and short sessions: either works; pick the library with the best editor bindings (Yjs has bindings for ProseMirror, Monaco, CodeMirror, Quill). Offline-first, local-first or peer-to-peer: CRDT. Simple "two people rarely edit the same form": neither, use field-level last-writer-wins with a conflict prompt.

**Code (C#, the core transform for two concurrent inserts).**

Not run — check before use.
```csharp
public readonly record struct InsertOp(int Position, string Text, int SiteId);

public static class Ot
{
    /// <summary>Transform op so it can be applied after `applied` (both made on the same document state).</summary>
    public static InsertOp Transform(InsertOp op, InsertOp applied) =>
        applied.Position < op.Position || (applied.Position == op.Position && applied.SiteId < op.SiteId)
            ? op with { Position = op.Position + applied.Text.Length }
            : op;

    public static string Apply(string doc, InsertOp op) => doc.Insert(op.Position, op.Text);
}

// "abc": site 1 inserts "X" at 1, site 2 inserts "Y" at 1, concurrently.
// Site 1: Apply(Apply("abc", x), Transform(y, x)) -> "aXbc" then y moves to 2 -> "aXYbc"
// Site 2: Apply(Apply("abc", y), Transform(x, y)) -> "aYbc" then x stays at 1 -> "aXYbc"   (converged)
// Real OT also needs insert/delete, delete/delete transforms and a server that orders operations.
```

**References.** Ellis & Gibbs, "Concurrency control in groupware systems", *SIGMOD 1989*. Nichols, Curtis, Dixon & Lamping, "High-latency, low-bandwidth windowing in the Jupiter collaboration system", *UIST 1995*. Sun & Ellis, "Operational transformation in real-time group editors: issues, algorithms, and achievements", *CSCW 1998*. Kleppmann et al., "Local-first software: you own your data, in spite of the cloud", *Onward! 2019*.

---

## 17. Undo trees

**What it solves.** A linear undo stack throws away the redo history when you undo three steps and then type: those three states are gone forever. An **undo tree** keeps every state; a new edit after undo creates a **branch**. Vim has one built in (`:undolist`, `g-`/`g+` walk states in time order, `:earlier 10m`), Emacs has the `undo-tree` package, and some design tools expose "history branches".

**How it works.** Each node holds the command that led to it and a pointer to its parent. Undo = run the current node's inverse and move to the parent. Redo = re-run the most recently visited child. Jumping to any node = undo up to the lowest common ancestor, then redo down the path. Number nodes by creation sequence to support "go back in time" (Vim's `g-`).

**When to use vs simpler options.** A linear stack (command pattern, see [[Undo Redo and Command History]]) is right for almost every app; users understand it. Add a tree for creative tools where exploring alternatives matters (drawing, level editors, text editors for power users) and give it a visible history panel, or nobody will find the branches. For collaborative documents, undo must be *per user* and expressed as new operations, which CRDT libraries such as Yjs provide (`Y.UndoManager`).

**Complexity.** Undo/redo O(1) per step; jump O(depth). Memory grows with every edit: cap history by count or bytes, and coalesce typing into word-sized commands.

**Code (C#).**

Not run — check before use.
```csharp
public interface IUndoableCommand { void Do(); void Undo(); }

public sealed class UndoTree
{
    public sealed class Node
    {
        internal Node(IUndoableCommand? command, Node? parent, long seq) { Command = command; Parent = parent; Seq = seq; }
        public IUndoableCommand? Command { get; }
        public Node? Parent { get; }
        public List<Node> Children { get; } = new();
        public Node? LastVisitedChild { get; internal set; }
        public long Seq { get; }
    }

    private long _seq;
    public Node Root { get; } = new(null, null, 0);
    public Node Current { get; private set; }

    public UndoTree() => Current = Root;

    public void Execute(IUndoableCommand cmd)
    {
        cmd.Do();
        var n = new Node(cmd, Current, ++_seq);
        Current.Children.Add(n);              // a new branch if Current already had children
        Current.LastVisitedChild = n;
        Current = n;
    }

    public bool Undo()
    {
        if (Current.Parent is null) return false;
        Current.Command!.Undo();
        Current.Parent.LastVisitedChild = Current;
        Current = Current.Parent;
        return true;
    }

    public bool Redo()
    {
        var next = Current.LastVisitedChild;
        if (next is null) return false;
        next.Command!.Do();
        Current = next;
        return true;
    }

    /// <summary>Move to any node: undo to the common ancestor, then redo down.</summary>
    public void JumpTo(Node target)
    {
        var ancestors = new HashSet<Node>();
        for (var n = target; n is not null; n = n.Parent) ancestors.Add(n);
        while (!ancestors.Contains(Current)) Undo();               // climb to the common ancestor
        var path = new Stack<Node>();
        for (var n = target; n != Current; n = n.Parent!) path.Push(n);
        while (path.Count > 0) { var n = path.Pop(); n.Command!.Do(); Current = n; }
        for (var n = Current; n.Parent is not null; n = n.Parent) n.Parent.LastVisitedChild = n;
    }
}

// Test: type "a", "b", "c" (3 nodes); Undo twice (state "a"); type "x" -> branch.
// Root has 1 child, node "a" has 2 children ("b" and "x"); JumpTo(nodeC) restores "abc".
```

**Pitfalls.** Commands must be truly invertible against the state they were created on; capture what you need at `Do()` time (for example, the deleted text). Don't let a non-undoable side effect (sending an email, saving to a server) sit in the tree. Serialising the tree for "undo after restart" requires serialisable commands.

**References.** Vim documentation, `:help undo-tree` and `:help undo-branches`. Toby Cubitt's Emacs `undo-tree` package documentation (ELPA). Gamma, Helm, Johnson & Vlissides, *Design Patterns* (1994), "Command" pattern (undo/redo).

---

## Decision guide

| If you need… | Use… | Skip… |
|---|---|---|
| Bounded in-memory cache | LRU (or `MemoryCache` with `SizeLimit` and TTLs) | Unbounded `Dictionary` |
| Cache hit by scans and one-hit wonders | W-TinyLFU via BitFaster.Caching / Caffeine | Hand-written LFU |
| N requests per second with bursts | `TokenBucketRateLimiter` | A `Task.Delay` between calls |
| N per minute, no boundary bursts | `SlidingWindowRateLimiter` or the counter above | Fixed window |
| Retry a flaky call | Full-jitter backoff, max attempts, total deadline, transient-only | Fixed 1 s retry loop |
| Stop hammering a dead dependency | Circuit breaker (Polly) | More retries |
| Search box requests | Debounce 150 ms + abort the previous request | Throttle |
| Scroll/drag handlers | `requestAnimationFrame` or throttle | Debounce (feels laggy) |
| Many timeouts, most cancelled | Timer wheel | One `Timer` per item (fine below ~10,000) |
| Spread keys across changing nodes | Hash ring (named nodes) / jump hash (numbered shards) | `hash % N` |
| Cheap "definitely not present" pre-check | Bloom filter | Loading the full set |
| Corruption check | CRC32 | SHA-256 (overkill) |
| Cache key / local dedupe | XXH3 | MD5 |
| Content ID / integrity / untrusted input | SHA-256 | xxHash, CRC |
| Sync big files efficiently | FastCDC + SHA-256 chunk store | Fixed-size blocks |
| Detect concurrent edits across devices | Version vectors | Wall-clock timestamps |
| Offline-first or real-time collaboration | Yjs / Automerge / Loro | Writing your own sequence CRDT |
| Branching history in a creative tool | Undo tree with a history panel | Linear stack (if branches matter) |

## Worked example

**Task:** a paid screenshot tray tool and a CLI image resizer from the same small studio both call one licence-activation API (see [[Licence Server and Activation Backend]] and [[In-App Licensing Engineering]]). After a launch post, the server slowed down, clients retried in lockstep and the outage got worse. Pick the limiter, retry and cache patterns for both ends.

1. **Server side, per licence key: token bucket (section 3).** Activation is bursty (a user reinstalls and hits "Activate" three times) but should average a few calls per hour per key. Use `TokenBucketRateLimiter` from `System.Threading.RateLimiting` through ASP.NET Core rate limiting, partitioned by licence key, with a small bucket (for example 5 tokens, refilling 1 every 10 minutes). Return `429` with a `Retry-After` header.
2. **Server side, per IP: sliding window (section 4).** For the unauthenticated "validate key" endpoint, a sliding-window counter per IP stops key-guessing without the fixed-window boundary burst. Bound the partition dictionary (Pitfalls: unbounded per-key state).
3. **Client side: full-jitter backoff (section 5) with a total deadline.** Activation runs once at first launch, so allow up to 4 attempts with base 500 ms and cap 30 s, honour `Retry-After` when present, and stop after 60 s total with a clear "couldn't reach the licence server, the app will keep working and retry later" message. Retry only on timeouts, `5xx` and `429`; never on `400`/`403` (bad key).
4. **Client side: circuit breaker (section 7) for the background re-check.** The daily licence re-check goes through a breaker so a dead server costs one failed call per break period, not one per timer tick. While open, keep using the last signed licence token and its grace period.
5. **Client cache: no algorithm needed.** One signed licence token on disk is the cache. Do not add an LRU for a single value; LRU (section 1) is for the server's lookup of key → licence record if the database is slow.
6. **Idempotency.** Send an idempotency key with the activation POST so a retried request does not use up a second seat (see [[Architecture Case Studies - Web, Backend and SaaS]], Stripe section).
7. **Test it.** Use `FakeTimeProvider` to advance time and assert: a burst of 10 activations gets 5 successes then `429`; the client never sleeps longer than the cap; the breaker opens after the configured failure ratio and half-opens after the break duration.

Result: two library limiters on the server, one Polly pipeline (retry + circuit breaker) on the client, no hand-written structures shipped.

## Pitfalls

- **Clock misuse.** Elapsed time from `DateTime.Now` (use `Stopwatch`/`TimeProvider`); ordering distributed events by wall clocks (use logical/hybrid clocks).
- **Unbounded per-key state.** Rate limiter buckets, circuit breakers per URL, caches without a size: all leak. Bound them with an LRU and idle expiry.
- **Retry storms.** Retries at several layers, no jitter, no budget, retrying non-idempotent calls. Fix: retry at one layer, full jitter, idempotency keys, circuit breaker.
- **Hash misuse.** Persisting `GetHashCode()`, CRC or xxHash as security, 32-bit hashes as unique IDs, hashing text without fixing the encoding.
- **Thread safety.** All hand-written structures here assume a lock or a single thread. In servers, prefer the library versions (`System.Threading.RateLimiting`, Polly, BitFaster.Caching).
- **Hand-rolling sync.** "Last write wins by timestamp" silently loses edits; tombstones never collected; chunker parameters changed between versions. Use a library and version your formats.
- **Testing time-based code with real time.** Inject `TimeProvider` and use `FakeTimeProvider` (`Microsoft.Extensions.TimeProvider.Testing`) so tests are instant and deterministic.

## FAQ

**Should I copy the hand-written C# into an app?**
Only for small, single-threaded cases such as a UI-side LRU of thumbnails. For servers and anything concurrent, use the library each section names; the hand-written versions assume a lock or one thread.

**Token bucket or sliding window?**
Token bucket when short bursts are fine and you care about the average rate (activations, API calls). Sliding window when "no more than N in any minute" must hold at every moment (login attempts, key validation).

**How many retries is right?**
Usually 3–5 attempts with full jitter, plus a total deadline that matches what the user will tolerate. If the call sits behind other layers that also retry, retry at only one of them.

**Is `MemoryCache` enough, or do I need W-TinyLFU?**
`MemoryCache` with `SizeLimit` and TTLs is enough for most desktop apps. Reach for W-TinyLFU (BitFaster.Caching) only when measured hit rates drop because scans or one-off lookups push out the hot entries.

**Which hash do I use for a file's identity in a backup or sync feature?**
SHA-256 (section 12). XXH3 is fine for a local cache key nobody can tamper with; CRC32 only detects accidental corruption.

**Can I use timestamps to resolve sync conflicts between two of my devices?**
Not on their own. Clocks drift and "last write wins" silently drops edits; use version vectors (section 14) to detect concurrent edits, then merge or ask the user.

**Should I write my own CRDT for a collaborative feature?**
No for text and lists; use Yjs, Automerge or Loro (sections 15–16). A counter or set CRDT for a small feature is fine to write if you property-test the merge laws.

**Does any of this apply to Roblox?**
Yes: per-player token buckets on remotes, backoff on DataStore calls and debounce on UI input all carry over. See [[Remotes and Networking Patterns]] for the Roblox side.

## Unverified / changes fast

- .NET 9 `HybridCache` package status and stampede-protection details — **unverified** this session.
- `BitFaster.Caching` API names (`ConcurrentLru`, `ConcurrentLfu`) and that ConcurrentLfu follows W-TinyLFU — from memory; check the project README.
- W-TinyLFU defaults of a 1% window and an 80% protected segment are from the TinyLFU paper; Caffeine now adapts the window by hill climbing (confirmed on its wiki), so the live split differs.
- Polly v8 option names (`RetryStrategyOptions`, `CircuitBreakerStrategyOptions.FailureRatio`, etc.) — stable since 2023 but check the version you install.
- `Convert.ToHexStringLower` (.NET 9+) — from memory.
- Cloudflare's sliding-window blog post and Shah/Mitra/Matani's O(1) LFU paper — cited from memory, **unverified** in this session.
- `ycs` (.NET Yjs port) maintenance status — **unverified**.
- Decorrelated-jitter formula — matches the widely quoted version of Brooker's post; the search result excerpt did not include that section, so re-read the post if exact behaviour matters.

## Sources

- Einziger, Friedman & Manes, TinyLFU, *ACM TOS* 13(4) 2017, doi:10.1145/3149371; arXiv:1512.00727 — confirmed citation and admission idea. Checked 2026-11.
- Caffeine wiki "Efficiency" (github.com/ben-manes/caffeine/wiki/Efficiency) — confirmed W-TinyLFU structure, 4-bit CountMinSketch, ~8 bytes per entry, hill climbing. Checked 2026-11.
- Marc Brooker, "Exponential Backoff And Jitter", AWS Architecture Blog — confirmed authorship, full jitter recommendation, equal jitter. Checked 2026-11.
- Varghese & Lauck, SOSP 1987, pp. 25–38, and *IEEE/ACM ToN* 1997 — confirmed citation; Colyer's summary for Kafka usage. Checked 2026-11.
- Xia et al., FastCDC, USENIX ATC 2016, pp. 101–114 — confirmed authors, techniques and reported speed-ups. Checked 2026-11.
- Shapiro, Preguiça, Baquero & Zawirski, CRDTs, SSS 2011, LNCS 6976 pp. 386–400 — confirmed. Checked 2026-11.
- Weidner & Kleppmann, Fugue, *IEEE TPDS* 2025 (kleppmann.com, 2025-11-01) — confirmed. Checked 2026-11.
- Classic papers (Bloom 1970; Karger et al. 1997; Lamping & Veach 2014; Thaler & Ravishankar 1998; Lamport 1978; Fidge 1988; Mattern 1989; Ellis & Gibbs 1989; Nichols et al. 1995; Kirsch & Mitzenmacher 2006; Roh et al. 2011; Nicolaescu et al. 2016; Rabin 1981; LBFS 2001; rsync 1996) — cited from standard bibliographies; not re-fetched this session.
- Microsoft Learn: `System.Threading.RateLimiting`, `PriorityQueue<TElement,TPriority>`, `System.IO.Hashing`, `TimeProvider` — API names from memory of the docs; not re-fetched this session.

## Related

- [[Algorithms for App Developers - Search, Text and Diff]]
- [[Algorithms for Games - Movement, Space and AI]]
- [[Caching Architecture for Desktop Apps]]
- [[Caching and Scaling Just Enough]]
- [[Error Handling Result Types and Resilience]]
- [[Sync and Conflict Resolution as Architecture]]
- [[Offline-first and Sync]]
- [[Sync Engines for Local-First Apps - Server Side]]
- [[Undo Redo and Command History]]
- [[Concurrency Models - .NET, TypeScript, Python and Luau]]
- [[Background Jobs and Queues]]
- [[Crypto Libraries - Don't Roll Your Own]]
- [[Remotes and Networking Patterns]] — per-player rate limits on Roblox remotes
- [[Property-Based Testing and Fuzzing]] — test CRDT merge laws and limiter behaviour
- [[Cookbook - CSharp Everyday Tasks]]
- [[Cookbook - TypeScript and Node Everyday Tasks]]
