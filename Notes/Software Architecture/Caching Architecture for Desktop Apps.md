---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, caching, dotnet, desktop]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "How to design caching in a .NET 10 desktop app: what is worth caching, the four invalidation strategies that matter (TTL, explicit eviction on write, versioned keys, validators like ETag), HybridCache vs IMemoryCache vs your own disk cache, a two-level thumbnail cache with in-flight de-duplication, ETag-based remote JSON with last-known-good for offline, and what must never be cached."
use-when: ["an app re-reads the same file, registry key, process list or HTTP resource many times", "adding thumbnails, icons or cover art to a list", "choosing between IMemoryCache and HybridCache in a WPF or WinUI app", "a remote game list, flag file or price list must keep working offline", "stale data bugs appear after edits", "deciding what an app that holds secrets may cache"]
stack: [csharp, dotnet, wpf, winui, typescript, python]
level: intermediate
---

# Caching Architecture for Desktop Apps

> [!summary] TL;DR
> - Cache only what is **expensive to get, read often, and safe to be slightly stale**. Decide the staleness budget per item before writing any code ("game list: 24 h; process list: 1 s; decrypted notes: never on disk").
> - **Invalidation is the design.** Use, in this order of preference: **explicit eviction on write** (you own the data), **validators** (ETag/`Last-Modified` for remote data), **versioned keys** (bump a generation to drop a whole family), and **TTL** as the safety net for everything.
> - **In memory:** `HybridCache` (`Microsoft.Extensions.Caching.Hybrid`, stable since 9.3.0, 11.0.1 on NuGet 2026-11-28) when you want stampede protection and tag invalidation; plain `IMemoryCache` with `SizeLimit` for tiny, hot, synchronous lookups.
> - **On disk:** write your own small cache under `%LOCALAPPDATA%\MyApp\Cache\v1\` with content-derived keys, atomic writes, a size cap and your own access tracking. `HttpClient` has no HTTP cache, so ETags are on you.
> - **Never cache** decrypted secrets, licence decisions that bypass the signed token, or anything personal in a place another user or process can read.

## Use this note when

- Something is slow because the app does the same expensive work over and over (shell icons, thumbnails, WMI or process queries, a remote JSON catalog).
- You need the app to start fast and work offline with last-known data.
- Users see old data after an edit.
- **Read instead:** [[Caching and Scaling Just Enough]] for server-side caching (HTTP edge, Redis/Valkey, output cache); [[Design Patterns That Matter in Apps]] for the caching decorator pattern; [[Offline-first and Sync]] and [[Sync and Conflict Resolution as Architecture]] when the cached data can also be **edited** offline (that is sync, not caching); [[Performance and App Size]] and [[Profiling CPU and Memory]] to prove the cache helps.

## The problem

Desktop caching bugs look different from server ones:

- **Unbounded growth.** A tray app runs for weeks. An `IMemoryCache` without `SizeLimit`, or a `Dictionary` "cache", grows until the app uses 2 GB.
- **Stale after edit.** The profile editor saves, but the overlay still shows the old crosshair because a second service cached the profile.
- **Thundering herd.** A list of 400 games scrolls into view and starts 400 icon extractions at once.
- **Disk cache rot.** Old cache folders from three versions ago fill the user's SSD; a half-written thumbnail decodes as garbage forever.
- **Security leaks.** A "fast unlock" cache writes decrypted journal entries to `%TEMP%`.

## When not to cache

- **The source is already fast.** Reading a 2 KB settings file once at start-up does not need a cache; the OS file cache already has it.
- **You can't name the invalidation rule.** If you can't say what makes the entry wrong, the cache will produce bugs. Fix the slow code instead.
- **The data is the source of truth.** Settings, profiles and saved documents are *stores*, not caches. Load them once into a single owner ([[App State Management and Unidirectional Data Flow]]) and keep that owner current.
- **Per-frame or per-tick data** (FPS, GPU temperature). Keep the latest value in a field; a cache adds overhead and nothing else.

## What to cache in a typical desktop utility

| Item | Source cost | Staleness budget | Where | Invalidation |
|---|---|---|---|---|
| Running process list for game detection | `Process.GetProcesses()` is tens of ms | 1–2 s | Memory, single field or `IMemoryCache` | TTL |
| Executable icons and file thumbnails | Shell extraction or decode: 5–200 ms each | Until the file changes | Memory L1 + disk L2 | Key includes path + size + last write time |
| Remote game catalog, flags, price list | Network round trip; may be offline | Hours; must work offline | Disk (last-known-good) + memory | ETag validator + TTL |
| Display capabilities per monitor (EDID, HDR support) | DDC/CI or DXGI queries, slow | Until a display change | Memory | Explicit eviction on `WM_DISPLAYCHANGE` / device-change events |
| Parsed settings and profiles | Cheap | None (they are the source) | Owner in memory, not a cache | n/a |
| Licence validation result | Crypto check is cheap | Recheck at start and periodically | Memory only | TTL + on licence change |
| Decrypted secrets or private notes | n/a | **Never cached on disk** | Memory, cleared on lock | Explicit on lock/timeout |
| Localised strings, fonts, images bundled with the app | Cheap | Version of the app | Framework resources | App version |

## Invalidation strategies

| Strategy | How | Use when | Watch out for |
|---|---|---|---|
| **Explicit eviction on write** | The code that writes the data also removes or replaces the cache entry (or publishes an event that does) | You own the data (profiles, settings, local DB) | Every write path must do it; route writes through one service |
| **Validators** | Store the ETag or `Last-Modified`; send `If-None-Match` / `If-Modified-Since`; on `304` keep the cached body | Remote resources | Servers that don't send ETags; weak ETags |
| **Versioned keys (generations)** | Key includes a generation number or a content hash; bump it to orphan a whole family | "Drop every thumbnail" after a decoder change; schema change | Old entries remain until trimmed; trim by size |
| **Change tokens** | `IChangeToken` from a file watcher or a `CancellationTokenSource` attached to entries | Entries derived from files on disk | `FileSystemWatcher` misses events under load; add TTL |
| **Tag invalidation** | `HybridCache` tags + `RemoveByTagAsync` | Many entries derived from one source ("everything from catalog v42") | It is **logical**: old values stay stored until they expire |
| **TTL (absolute)** | Entry expires after a fixed time | Safety net for every entry; data you don't control | Too short = no benefit; too long = stale bugs |
| **Sliding expiration** | Expires after a period without reads | Large items that are hot in bursts | Without an absolute cap, a hot entry never refreshes |

A good default: **explicit or validator-based invalidation for correctness, plus an absolute TTL as a backstop**, plus a **size limit** for memory and disk.

## HybridCache vs IMemoryCache vs disk cache

| | `IMemoryCache` | `HybridCache` | Your disk cache |
|---|---|---|---|
| Package | `Microsoft.Extensions.Caching.Memory` | `Microsoft.Extensions.Caching.Hybrid` | Your code |
| Async factory with stampede protection | No (two callers can both run the factory) | **Yes**, one factory call per key per instance | You add it (in-flight dictionary) |
| Tags | No | Yes, logical, via `RemoveByTagAsync`; `"*"` invalidates everything | Your index |
| Survives restart | No | Only with an out-of-process L2 (`IDistributedCache`), which desktop apps rarely have | Yes |
| Size limit | `SizeLimit` + per-entry `Size` | `MaximumPayloadBytes` (default 1 MB per entry), `MaximumKeyLength` (default 1024) | Your cap |
| Returned objects | The same instance every time | A **new deserialized instance per hit** unless the type is `sealed` and marked `[ImmutableObject(true)]` | Whatever you decode |
| Best for | Tiny synchronous lookups (process list, computed lookups) | Async fetches of small DTOs (catalog entries, API results) | Thumbnails, icons, downloaded JSON, offline data |

Notes:
- `HybridCache` works without any `IDistributedCache`; it still gives in-process caching and stampede protection. It ignores the in-process `AddDistributedMemoryCache` as an L2 because that would only duplicate L1 (per the Microsoft docs, checked 2026-11-28).
- Stampede protection covers callers **on the same `HybridCache` instance** only. Two app instances or processes each run their own factory.
- `HybridCache` uses `System.Text.Json` by default for non-string, non-`byte[]` types. With Native AOT, use source-generated serializers.
- Don't push images through `HybridCache`: the 1 MB payload limit and per-hit deserialization are the wrong shape. Use the two-level thumbnail cache below.

## Where cache files live

- Unpackaged: `%LOCALAPPDATA%\MyApp\Cache\v1\` (`Environment.SpecialFolder.LocalApplicationData`). Never `%APPDATA%` (Roaming): caches must not roam.
- MSIX-packaged: `ApplicationData.Current.LocalCacheFolder`.
- Put a **version folder** (`v1`) in the path. When the format changes, bump it and delete older version folders on start-up.
- Offer **Settings → Storage → Clear cache** with the current size, and make the app work fine after clearing.
- Paths are in [[Windows Paths Registry and Protocol Handlers Reference]].

## Before and after

**Before** (unbounded, no de-duplication, stale on edit):

Not run — check before use.
```csharp
public sealed class IconService
{
    private readonly Dictionary<string, BitmapSource> _icons = new();   // grows forever, not thread-safe

    public BitmapSource Get(string exePath)
    {
        if (!_icons.TryGetValue(exePath, out var icon))
            _icons[exePath] = icon = ShellIcons.Extract(exePath);          // runs on the UI thread
        return icon;                                                       // wrong after the game updates
    }
}
```

**After:** the key includes the file's identity, memory is size-capped, extraction runs once per key off the UI thread, and results persist on disk (full code below).

## Code

### Registering caches in the desktop host

Not run — check before use.
```csharp
builder.Services.AddMemoryCache(o =>
{
    o.SizeLimit = 64L * 1024 * 1024;          // 64 MB of "Size units"; every entry must then set Size
    o.TrackStatistics = true;                 // GetCurrentStatistics() for a diagnostics page
});

builder.Services.AddHybridCache(o =>
{
    o.MaximumPayloadBytes = 256 * 1024;       // desktop DTOs are small; refuse accidental blobs
    o.DefaultEntryOptions = new HybridCacheEntryOptions
    {
        Expiration = TimeSpan.FromHours(6),
        LocalCacheExpiration = TimeSpan.FromHours(6)
    };
});

builder.Services.AddSingleton<ThumbnailCache>();
builder.Services.AddSingleton<RemoteJsonCache>();
```

### HybridCache with tags and explicit invalidation

Not run — check before use.
```csharp
[ImmutableObject(true)]
public sealed record GameInfo(string ExeName, string DisplayName, bool AntiCheat, string? ProfileHint);

public sealed class GameCatalogService(HybridCache cache, RemoteJsonCache remote, IEventBus bus)
{
    private const string CatalogTag = "catalog";

    public ValueTask<GameInfo?> FindAsync(string exeName, CancellationToken ct) =>
        cache.GetOrCreateAsync(
            $"game:{exeName.ToLowerInvariant()}",                        // trusted, normalised key
            async token =>
            {
                var catalog = await remote.GetAsync<GameCatalog>("games.json", token);
                return catalog?.Games.FirstOrDefault(g =>
                    string.Equals(g.ExeName, exeName, StringComparison.OrdinalIgnoreCase));
            },
            tags: [CatalogTag],
            cancellationToken: ct);

    // Called when the remote catalog changed (new ETag) or the user pressed "Refresh".
    public async Task InvalidateAsync(CancellationToken ct)
    {
        await cache.RemoveByTagAsync(CatalogTag, ct);   // logical: older entries are treated as misses
        bus.Publish(new GameCatalogChanged());
    }
}
```

`sealed` + `[ImmutableObject(true)]` lets `HybridCache` hand back the same instance instead of deserializing on every hit.

### Remote JSON with ETag and last-known-good (works offline)

Not run — check before use.
```csharp
public sealed class RemoteJsonCache(HttpClient http, AppPaths paths, TimeProvider time, ILogger<RemoteJsonCache> log)
{
    private sealed record Meta(string? ETag, DateTimeOffset FetchedAt);
    private static readonly TimeSpan FreshFor = TimeSpan.FromHours(6);

    public async Task<T?> GetAsync<T>(string name, CancellationToken ct)
    {
        var dir = Path.Combine(paths.CacheRoot, "v1", "remote");
        Directory.CreateDirectory(dir);
        var bodyPath = Path.Combine(dir, name);
        var metaPath = bodyPath + ".meta.json";

        var meta = File.Exists(metaPath)
            ? JsonSerializer.Deserialize<Meta>(await File.ReadAllTextAsync(metaPath, ct))
            : null;

        // Fresh enough: don't even ask the server.
        if (meta is not null && File.Exists(bodyPath) && time.GetUtcNow() - meta.FetchedAt < FreshFor)
            return await ReadAsync<T>(bodyPath, ct);

        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, name);
            if (meta?.ETag is { } etag && File.Exists(bodyPath))
                req.Headers.IfNoneMatch.Add(EntityTagHeaderValue.Parse(etag));

            using var resp = await http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct);

            if (resp.StatusCode == HttpStatusCode.NotModified)
            {
                await WriteAtomicAsync(metaPath, JsonSerializer.Serialize(meta! with { FetchedAt = time.GetUtcNow() }), ct);
                return await ReadAsync<T>(bodyPath, ct);
            }

            resp.EnsureSuccessStatusCode();
            var body = await resp.Content.ReadAsStringAsync(ct);
            _ = JsonSerializer.Deserialize<T>(body) ?? throw new InvalidDataException("Empty body");   // validate before replacing
            // For flags or anything security-relevant, verify a signature here (see Configuration and Feature Flags).

            await WriteAtomicAsync(bodyPath, body, ct);
            await WriteAtomicAsync(metaPath, JsonSerializer.Serialize(new Meta(resp.Headers.ETag?.ToString(), time.GetUtcNow())), ct);
            return JsonSerializer.Deserialize<T>(body);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
        {
            log.LogWarning(ex, "Remote {Name} unavailable, using last-known-good", name);
            return File.Exists(bodyPath) ? await ReadAsync<T>(bodyPath, ct) : default;   // stale-if-error
        }
    }

    private static async Task<T?> ReadAsync<T>(string path, CancellationToken ct)
    {
        await using var s = File.OpenRead(path);
        return await JsonSerializer.DeserializeAsync<T>(s, cancellationToken: ct);
    }

    internal static async Task WriteAtomicAsync(string path, string content, CancellationToken ct)
    {
        var tmp = path + ".tmp";
        await File.WriteAllTextAsync(tmp, content, ct);
        File.Move(tmp, path, overwrite: true);   // never leaves a half-written file under the real name
    }
}
```

Show the user how old offline data is ("Game list from 2026-11-27 14:02, offline") so stale data is visible, not silent.

### Two-level thumbnail cache with in-flight de-duplication

Not run — check before use.
```csharp
public sealed class ThumbnailCache
{
    private const int DecoderVersion = 2;                       // bump to orphan every old thumbnail
    private const long DiskCapBytes = 300L * 1024 * 1024;

    private readonly IMemoryCache _memory;
    private readonly string _dir;
    private readonly ConcurrentDictionary<string, Lazy<Task<BitmapSource?>>> _inFlight = new();
    private readonly SemaphoreSlim _decodeGate = new(Environment.ProcessorCount / 2 + 1);
    private readonly ILogger<ThumbnailCache> _log;

    public ThumbnailCache(IMemoryCache memory, AppPaths paths, ILogger<ThumbnailCache> log)
    {
        _memory = memory; _log = log;
        _dir = Path.Combine(paths.CacheRoot, "v1", "thumbs");
        Directory.CreateDirectory(_dir);
    }

    public Task<BitmapSource?> GetAsync(string filePath, int size, CancellationToken ct)
    {
        var info = new FileInfo(filePath);
        if (!info.Exists) return Task.FromResult<BitmapSource?>(null);

        var key = Key(info, size);
        if (_memory.TryGetValue(key, out BitmapSource? hit)) return Task.FromResult(hit);

        // One decode per key, however many list rows ask at once.
        var lazy = _inFlight.GetOrAdd(key, k => new Lazy<Task<BitmapSource?>>(() => LoadAsync(k, info, size)));
        return lazy.Value.WaitAsync(ct);
    }

    private async Task<BitmapSource?> LoadAsync(string key, FileInfo info, int size)
    {
        try
        {
            var diskPath = Path.Combine(_dir, key[..2], key + ".png");
            BitmapSource? bmp = File.Exists(diskPath)
                ? await Task.Run(() => Decode(diskPath, size))
                : await CreateAndStoreAsync(info, size, diskPath);

            if (bmp is not null)
            {
                _memory.Set(key, bmp, new MemoryCacheEntryOptions
                {
                    Size = (long)bmp.PixelWidth * bmp.PixelHeight * 4,   // bytes, matches SizeLimit units
                    SlidingExpiration = TimeSpan.FromMinutes(10),
                    AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(2)
                });
            }
            return bmp;
        }
        catch (Exception ex)
        {
            _log.LogDebug(ex, "Thumbnail failed for {File}", info.Name);   // file name only, not full path
            return null;
        }
        finally
        {
            _inFlight.TryRemove(key, out _);
        }
    }

    private async Task<BitmapSource?> CreateAndStoreAsync(FileInfo info, int size, string diskPath)
    {
        await _decodeGate.WaitAsync();
        try
        {
            return await Task.Run(() =>
            {
                var bmp = Decode(info.FullName, size);
                if (bmp is null) return null;
                Directory.CreateDirectory(Path.GetDirectoryName(diskPath)!);
                var tmp = diskPath + ".tmp";
                using (var fs = File.Create(tmp))
                {
                    var enc = new PngBitmapEncoder();
                    enc.Frames.Add(BitmapFrame.Create(bmp));
                    enc.Save(fs);
                }
                File.Move(tmp, diskPath, overwrite: true);
                return bmp;
            });
        }
        finally { _decodeGate.Release(); }
    }

    private static BitmapSource? Decode(string path, int size)
    {
        var img = new BitmapImage();
        img.BeginInit();
        img.UriSource = new Uri(path);
        img.DecodePixelWidth = size;                 // decode small, not full size then scale
        img.CacheOption = BitmapCacheOption.OnLoad;  // releases the file handle
        img.EndInit();
        img.Freeze();                                // usable from the UI thread
        return img;
    }

    private static string Key(FileInfo f, int size)
    {
        var raw = $"{DecoderVersion}|{f.FullName.ToUpperInvariant()}|{f.Length}|{f.LastWriteTimeUtc.Ticks}|{size}";
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw))).ToLowerInvariant();
    }

    // Run at start-up on a background thread and after big batches.
    public void TrimDisk()
    {
        var files = new DirectoryInfo(_dir).EnumerateFiles("*.png", SearchOption.AllDirectories)
            .OrderBy(f => f.LastWriteTimeUtc)          // our own "touch" on use is better; NTFS last-access is unreliable
            .ToList();
        var total = files.Sum(f => f.Length);
        foreach (var f in files)
        {
            if (total <= DiskCapBytes * 8 / 10) break;   // trim to 80% of the cap
            total -= f.Length;
            try { f.Delete(); } catch (IOException) { /* in use, try next time */ }
        }
    }
}
```

Design points:
- The key is derived from the **source identity** (path, length, last write time, requested size, decoder version), so there is nothing to invalidate when a file changes: the key changes.
- Old entries become garbage and are removed by the size trim.
- For executable icons, swap `Decode` for shell extraction (`IShellItemImageFactory::GetImage` via P/Invoke, see [[Native Interop - P-Invoke, C++ and Native AOT]]); the cache shape stays the same.
- WinUI 3 has its own `BitmapImage` with `DecodePixelWidth`; decode with `BitmapDecoder` off the UI thread and create the `SoftwareBitmapSource` on it.

### Short-TTL memory cache for hot synchronous lookups

Not run — check before use.
```csharp
public sealed class CachedProcessSnapshot(IMemoryCache cache, IProcessSource source)
{
    public IReadOnlyList<ProcessInfo> Current() =>
        cache.GetOrCreate("processes", e =>
        {
            e.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(1);
            e.Size = 1;                                 // required once SizeLimit is set
            return source.Snapshot();
        })!;
}
```

`IMemoryCache.GetOrCreate` has no stampede protection. For a 1-second process list read by one polling loop that's fine; for anything async and shared use `HybridCache`.

## Decision guide

| If | Then |
|---|---|
| You own the data and can see every write | No cache, or a cache with explicit eviction in the write path |
| Remote data, server sends ETags | Disk cache + `If-None-Match` + last-known-good |
| Remote data, no ETags | Disk cache + TTL + "Refresh" button |
| Many async callers ask for the same key | `HybridCache` |
| Tiny synchronous lookup, one caller | A field with a timestamp, or `IMemoryCache` |
| Images, icons, thumbnails | Memory L1 (size-capped) + disk L2, content-derived keys |
| Need to drop a whole family of entries | Tags (`HybridCache`) or a generation number in the key |
| Data must work offline and be editable | Not a cache: see [[Sync and Conflict Resolution as Architecture]] |
| Secret or decrypted data | Memory only, cleared on lock; never disk |

## Checklist

- [ ] Every cached item has a written staleness budget and an invalidation rule.
- [ ] Memory caches have a size limit; entries set `Size` in consistent units.
- [ ] Every entry has an absolute TTL as a backstop.
- [ ] Concurrent requests for the same key run the work once.
- [ ] Disk cache lives under `%LOCALAPPDATA%\MyApp\Cache\vN\`, never Roaming, never next to the exe.
- [ ] Disk writes are atomic (temp file then `File.Move(..., overwrite: true)`).
- [ ] Disk cache has a size cap and trims old entries; old `vN` folders are deleted.
- [ ] "Clear cache" exists and the app works right after it.
- [ ] Offline data shows its age to the user.
- [ ] No secrets, decrypted user data or full personal paths in cache files or cache logs.
- [ ] A test proves an edit is visible everywhere immediately (no stale view).

## Worked example

### Example per-app profile tray tool: caching process lookups without stale app detection

The tool (an audio switcher, a focus timer or a game launcher all have the same loop) applies a profile when a matching program is running.

**The problem.** Every 2 s the watcher enumerated processes and called `Process.MainModule.FileName` on each to match per-app profiles. With ~250 processes that cost 40–80 ms of CPU per tick on a laptop (typical value, **unverified** — profile your own), and `MainModule` throws `Win32Exception` for protected processes, so the loop also spent time in exception handling.

**Before.**

Not run — check before use.
```csharp
// BEFORE: full lookup for every process, every tick; exceptions as control flow
foreach (var p in Process.GetProcesses())
{
    try
    {
        var path = p.MainModule!.FileName;                           // expensive + throws for many PIDs
        if (_profiles.TryMatch(path, out var profile)) Apply(profile);
    }
    catch (Win32Exception) { }                                       // swallowed, every 2 s
}
```

**Staleness budget first.** A PID's image path never changes during that process's life, so the cache entry is valid **until the process exits**. The risk is PID reuse: Windows can hand the same PID to a new process later. The key therefore includes the process **start time**, which turns "PID 4812" into "this specific process".

**After.**

Not run — check before use.
```csharp
public readonly record struct ProcessKey(int Pid, long StartTicks);

public sealed class ProcessPathCache
{
    // Explicit invalidation (prune on each scan) + no TTL needed: the key is exact.
    private readonly Dictionary<ProcessKey, string?> _paths = new();

    public string? GetPath(Process p)
    {
        if (!TryGetStart(p, out var start)) return null;
        var key = new ProcessKey(p.Id, start);
        if (_paths.TryGetValue(key, out var cached)) return cached;     // hit: zero syscalls

        var path = TryQueryPath(p);                                       // QueryFullProcessImageName via P/Invoke
        _paths[key] = path;                                               // cache misses too (null = "no access")
        return path;
    }

    public void Prune(IReadOnlySet<int> livePids)
    {
        foreach (var key in _paths.Keys.Where(k => !livePids.Contains(k.Pid)).ToList())
            _paths.Remove(key);                                           // process gone → entry gone
    }

    private static bool TryGetStart(Process p, out long ticks)
    {
        try { ticks = p.StartTime.ToUniversalTime().Ticks; return true; }
        catch (Exception e) when (e is Win32Exception or InvalidOperationException) { ticks = 0; return false; }
    }

    private static string? TryQueryPath(Process p) => NativeProcess.TryGetImagePath(p.Id); // PROCESS_QUERY_LIMITED_INFORMATION
}
```

The tick now does real work only for **new** processes, typically 0–3 per tick. Negative results (`null` for protected processes) are cached as well, which removes the exception storm. No size cap is needed because `Prune` bounds the dictionary to live processes; the decision and the PID-reuse reasoning go in a comment so nobody "simplifies" the key to just the PID. For event-driven detection (process-start events) instead of polling see [[Game Detection and Per-Game Profiles]]; the technique works for any program, not only games.

### Roblox game: caching product info and avoiding a request storm

`MarketplaceService:GetProductInfo` is a web call with its own rate limits. A shop UI that calls it every time a frame opens, for every player, will hit throttling on a busy server. Cache on the server with a TTL (prices change rarely, but they can change) and share in-flight requests so 30 players opening the shop at once trigger one call per product.

Not run — check before use.
```lua
--!strict
local MarketplaceService = game:GetService("MarketplaceService")

local TTL = 300 -- seconds; prices can change, so not forever
type Entry = { info: any?, fetchedAt: number, waiting: { thread }? }
local cache: { [number]: Entry } = {}

local ProductCache = {}

function ProductCache.get(productId: number): any?
	local now = os.clock()
	local e = cache[productId]
	if e and e.info and now - e.fetchedAt < TTL then return e.info end
	if e and e.waiting then                         -- someone is already fetching: wait for them
		table.insert(e.waiting, coroutine.running())
		return coroutine.yield()
	end

	local entry: Entry = { info = e and e.info, fetchedAt = e and e.fetchedAt or 0, waiting = {} }
	cache[productId] = entry
	local ok, result = pcall(MarketplaceService.GetProductInfo, MarketplaceService, productId, Enum.InfoType.Product)
	if ok then entry.info, entry.fetchedAt = result, now end   -- on failure keep last-known-good
	local waiters = entry.waiting :: { thread }
	entry.waiting = nil
	for _, co in waiters do task.spawn(co, entry.info) end
	return entry.info
end

return ProductCache
```

On failure the old value stays (last-known-good), matching the ETag pattern above. The **purchase itself** never uses the cached price for anything that matters: `ProcessReceipt` grants by product ID, and Roblox charges the real price ([[Monetisation and Payments]], [[Client-Server Architecture and Remote Security]]).

### Also applies to: a SaaS dashboard in the browser

The same staleness-budget thinking works on the web. A dashboard that shows account usage can show cached data instantly and refresh in the background (stale-while-revalidate), but the **billing page** must always fetch fresh, because a stale "you're on the free plan" after an upgrade causes support tickets.

Not run — check before use.
```typescript
// TanStack Query: staleness per query, decided up front
const usage = useQuery({
  queryKey: ["usage", accountId],
  queryFn: () => api.getUsage(accountId),
  staleTime: 60_000,            // 1 min: fine to show slightly old numbers
});

const plan = useQuery({
  queryKey: ["plan", accountId],
  queryFn: () => api.getPlan(accountId),
  staleTime: 0,                 // always revalidate: entitlement data
  refetchOnWindowFocus: true,
});

// After a successful checkout, invalidate explicitly instead of waiting for a TTL
await queryClient.invalidateQueries({ queryKey: ["plan", accountId] });
```

Explicit invalidation after the write, a TTL as the backstop, and "never cache entitlements for long" are the same three rules as the desktop sections ([[Caching and Scaling Just Enough]] covers the server side).

## The same cache in TypeScript and Python

Node services, Electron main processes, Discord bots and Python tools need the same three pieces as the C# code: a **bounded** store (LRU by count or size), a **TTL backstop**, and **single-flight** loading so many callers asking for the same key trigger one fetch.

### TypeScript: bounded LRU with TTL and single-flight

Not run — check before use. (No dependencies; a `Map` keeps insertion order, which gives LRU cheaply.)
```ts
// core/cache.ts
export type CacheOptions = { maxEntries: number; ttlMs: number; negativeTtlMs?: number };

type Entry<V> = { value: V; expiresAt: number };

export class TtlLruCache<K, V> {
  private entries = new Map<K, Entry<V>>();
  private inFlight = new Map<K, Promise<V>>();
  hits = 0;
  misses = 0;

  constructor(private readonly o: CacheOptions, private readonly now: () => number = Date.now) {}

  get(key: K): V | undefined {
    const e = this.entries.get(key);
    if (!e) return undefined;
    if (e.expiresAt <= this.now()) { this.entries.delete(key); return undefined; }
    this.entries.delete(key);          // move to the end = most recently used
    this.entries.set(key, e);
    return e.value;
  }

  set(key: K, value: V, ttlMs = this.o.ttlMs): void {
    this.entries.delete(key);
    this.entries.set(key, { value, expiresAt: this.now() + ttlMs });
    while (this.entries.size > this.o.maxEntries) {
      const oldest = this.entries.keys().next().value as K;
      this.entries.delete(oldest);     // evict least recently used
    }
  }

  delete(key: K): void { this.entries.delete(key); }
  clear(): void { this.entries.clear(); }

  /** Single-flight: concurrent callers for the same key share one load. Failures are not cached. */
  async getOrLoad(key: K, load: () => Promise<V>, isEmpty: (v: V) => boolean = () => false): Promise<V> {
    const cached = this.get(key);
    if (cached !== undefined) { this.hits++; return cached; }
    this.misses++;
    const pending = this.inFlight.get(key);
    if (pending) return pending;

    const p = load()
      .then((v) => {
        // "not found" results get a short TTL so new data appears soon
        this.set(key, v, isEmpty(v) ? (this.o.negativeTtlMs ?? 30_000) : this.o.ttlMs);
        return v;
      })
      .finally(() => this.inFlight.delete(key));
    this.inFlight.set(key, p);
    return p;
  }
}
```

Usage in a bot, with **explicit invalidation on write** as the primary rule and the TTL as the backstop:

Not run — check before use.
```ts
// features/settings/guildSettingsCache.ts
import { TtlLruCache } from "../../core/cache.js";

const cache = new TtlLruCache<string, GuildSettings>({ maxEntries: 5_000, ttlMs: 10 * 60_000 });

export const getSettings = (guildId: string) => cache.getOrLoad(guildId, () => repo.load(guildId));

export async function updateSettings(guildId: string, patch: Partial<GuildSettings>) {
  const next = await repo.save(guildId, patch);   // write first
  cache.set(guildId, next);                       // then replace the entry (this process)
  await pubsub.publish("settings.invalidate", guildId);   // other shards/processes drop theirs
  return next;
}

pubsub.subscribe("settings.invalidate", (guildId: string) => cache.delete(guildId));
```

`pubsub` stands for whatever already connects the processes (Redis pub/sub, a Postgres `LISTEN/NOTIFY` channel, the sharding manager's IPC). With a single process it is unnecessary. Without it, a sharded bot shows old settings on other shards until the TTL expires ([[Discord Bot Architecture and Scaling]]).

### Python: `lru_cache` is not a cache for data that changes

`functools.lru_cache` and `functools.cache` have **no TTL and no invalidation per key** (only `cache_clear()` for everything), cache exceptions-free results forever, and on methods they keep `self` alive. They are right for pure functions of their arguments (parsing a constant, a maths table), wrong for database rows, HTTP responses or settings. An async TTL cache with single-flight:

Run 2026-12-01 with CPython 3.x: five concurrent `get_or_load` calls for one key triggered one load, the LRU bound evicted the oldest entry, and a failed load was not cached. Not load-tested.
```python
# core/cache.py
import asyncio
import time
from collections import OrderedDict
from typing import Awaitable, Callable, Generic, Hashable, TypeVar

K = TypeVar("K", bound=Hashable)
V = TypeVar("V")

class AsyncTtlCache(Generic[K, V]):
    def __init__(self, max_entries: int, ttl: float, clock: Callable[[], float] = time.monotonic) -> None:
        self._data: OrderedDict[K, tuple[float, V]] = OrderedDict()
        self._in_flight: dict[K, asyncio.Future[V]] = {}
        self._max, self._ttl, self._clock = max_entries, ttl, clock

    def get(self, key: K) -> V | None:
        item = self._data.get(key)
        if item is None:
            return None
        expires, value = item
        if expires <= self._clock():
            del self._data[key]
            return None
        self._data.move_to_end(key)
        return value

    def set(self, key: K, value: V, ttl: float | None = None) -> None:
        self._data[key] = (self._clock() + (ttl if ttl is not None else self._ttl), value)
        self._data.move_to_end(key)
        while len(self._data) > self._max:
            self._data.popitem(last=False)

    def invalidate(self, key: K) -> None:
        self._data.pop(key, None)

    async def get_or_load(self, key: K, load: Callable[[], Awaitable[V]]) -> V:
        cached = self.get(key)
        if cached is not None:
            return cached
        if key in self._in_flight:
            return await self._in_flight[key]          # share the running load
        fut: asyncio.Future[V] = asyncio.get_running_loop().create_future()
        self._in_flight[key] = fut
        try:
            value = await load()
            self.set(key, value)
            fut.set_result(value)
            return value
        except asyncio.CancelledError:
            fut.cancel()                                # waiting callers are cancelled too
            raise
        except Exception as e:
            fut.set_exception(e)                        # waiting callers see the same failure; nothing cached
            raise
        finally:
            del self._in_flight[key]
            if fut.done() and not fut.cancelled() and fut.exception() is not None:
                fut.exception()                         # mark retrieved so asyncio does not warn
```

`time.monotonic()` is the right clock for TTLs: wall-clock time jumps when the user changes the system time or the machine sleeps and resumes.

### Engines

- **Godot:** `ResourceLoader` already caches loaded resources by path (`ResourceLoader.CACHE_MODE_*` controls it). Don't wrap it in a second dictionary; preload what a level needs and let references drop when the level unloads.
- **Unity:** cache component lookups (`GetComponent`) in `Awake`, not per frame, and use Addressables' reference counting for asset caching rather than a static dictionary that never releases.
- **Roblox:** the `ProductCache` above; for player-facing leaderboard pages, cache `OrderedDataStore` pages on the server with a TTL of a minute or more, because every read costs DataStore budget ([[Global Leaderboards with OrderedDataStore]]).

## What great looks like

- [ ] Every cache has a written staleness budget, an invalidation rule, a size bound and an owner (one line in a comment or the feature README).
- [ ] Writes go through one service that invalidates or replaces the entry; a test proves an edit is visible everywhere at once.
- [ ] Concurrent misses for the same key cause one load (single-flight), and failures are not cached as values.
- [ ] Negative results ("not found") have a short TTL.
- [ ] TTLs use a monotonic clock; disk caches use atomic writes, a version folder and a size cap.
- [ ] Hit rate is measured; a cache that does not pay for itself is removed.
- [ ] Entitlements, permissions and secrets are never served from a long-lived cache.

## Telling an AI agent to cache safely

```markdown
## Caching rules (core/cache.* / Caching folder)
- Do not add a cache unless a measurement shows the source is slow and the data is read often. Say which.
- Every cache: max entries or bytes, a TTL backstop, and an explicit invalidation path on write. No unbounded
  Dictionary/Map/dict "caches" and no functools.lru_cache for data that changes.
- Use getOrLoad/single-flight so concurrent misses do one fetch. Never cache exceptions/failed loads.
- Never cache decrypted secrets, tokens, entitlement decisions or permission checks beyond the request.
- Multi-process (shards, several servers): publish an invalidation message on write, or keep TTLs short.
- Disk caches live under the cache folder with a version segment and atomic writes.
```

### Common AI mistakes with caching

| Mistake | Effect | Fix |
|---|---|---|
| `const cache = new Map()` at module level with no limit | Memory grows for weeks in a bot or tray app | Bounded LRU + TTL |
| `@lru_cache` on a function that reads the database | Stale data forever, no per-key invalidation | TTL cache with `invalidate` |
| Caches a rejected promise | Every later caller gets the same old error | Remove from in-flight on failure |
| Caches per-user data under a shared key | One user sees another's data | Key includes user/tenant ID |
| Adds a cache to hide an N+1 query | Stale data plus the original problem | Fix the query, then measure |
| Uses `Date.now()`/`time.time()` for TTLs | Clock changes break expiry | Monotonic clock |

## Pitfalls

- **`SizeLimit` set but an entry has no `Size`** → `IMemoryCache` throws `InvalidOperationException` on `Set`. Fix: set `Size` on every entry, in one unit (bytes or "1 per entry").
- **Thinking `RemoveByTagAsync` frees memory.** It is logical; old values stay until they expire. Fix: keep sensible `LocalCacheExpiration`.
- **Mutating an object returned from `IMemoryCache`.** Every caller shares that instance. Fix: cache immutable records.
- **Caching `null` for "not found" forever.** A game added later is never detected. Fix: short TTL for negative results.
- **Using NTFS last-access time for LRU.** Windows often doesn't update it. Fix: track access yourself (touch `LastWriteTime`, or a small SQLite index).
- **`BitmapImage` without `CacheOption.OnLoad`** keeps the source file locked, so the user can't delete or update it. Fix: `OnLoad` + `Freeze()`.
- **Decoding full-size images** for 64-pixel rows: 4K screenshots cost about 33 MB each decoded. Fix: `DecodePixelWidth`.
- **Caching across the security boundary.** An elevated helper reading a cache file the normal user can write is a privilege-escalation path. Fix: the helper never trusts user-writable caches ([[Multi-Process Desktop Architecture]]).
- **Two app instances writing the same cache file.** Fix: single instance ([[Tray Startup Single Instance and Hotkeys]]) and atomic writes.
- **Per-process caches in a sharded bot or multi-instance web app**, so a settings change shows up on one shard only. Fix: invalidation messages or short TTLs.
- **Cache keys missing the tenant or user**, so data leaks between guilds, workspaces or accounts. Fix: put the owner ID first in every key.

## FAQ

**HybridCache or IMemoryCache in a WPF app?**
`HybridCache` for async loads (HTTP, file parsing) where stampede protection and tag invalidation help; `IMemoryCache` with `SizeLimit` for tiny synchronous lookups on hot paths. Both can live in one app.

**Do I need Redis or another distributed cache on desktop?**
No. `HybridCache` works with only its in-process L1. For persistence across restarts use the small disk cache in this note.

**How do I pick a TTL?**
From the staleness budget, not from habit: how wrong may this value be, for how long, before a user notices or something breaks? Then use TTL only as the backstop behind explicit eviction or ETags.

**Can an app that holds secrets (2FA app, encrypted notes, password manager) cache anything?**
Yes: icons, favicons and UI layout, with normal care. Never decrypted items, keys or the passphrase, in memory longer than the session or on disk at all. See [[Local Data Storage and Encryption]].

**Why does `HttpClient` not use the HTTP cache?**
.NET's `HttpClient` has no built-in HTTP cache handler, unlike browsers. You store the ETag yourself and send `If-None-Match`, as in the remote JSON code above.

**How do I know the cache helps?**
Measure hit rate and the time saved per hit, and compare memory used. A cache with a 20% hit rate on a cheap call is pure risk. See [[Profiling CPU and Memory]].

**Where should I put cache files?**
Under `%LOCALAPPDATA%\YourApp\Cache\v1\`, never Roaming (it syncs) or the install folder. Bump `v1` to drop old formats in one go.

**Is it safe to cache Roblox `GetProductInfo` results?**
Yes, with a TTL, for display. Never trust a cached or client-sent price for granting items; grant in `ProcessReceipt` by product ID.

## Unverified / changes fast

- `HybridCacheEntryFlags` member names (`DisableLocalCache`, `DisableDistributedCache`, and so on) are from memory (**unverified** for 11.0.x).
- Whether `HybridCache` stores L1 values serialized for non-immutable types in every version (**unverified**; the docs only say each caller gets a separate instance by default).
- Community SQLite `IDistributedCache` packages for a persistent L2 on desktop: not checked (**unverified**).
- The exact cost figures in the tables are typical values, not measurements (**unverified**; profile your own app).
- *(Added 2026-12-01, not run)* The TypeScript and Python caches; Godot `ResourceLoader` cache modes and Unity Addressables reference counting are from memory.

## Real-world references

- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — LRU, W-TinyLFU, Bloom filters and content-addressed storage, with papers.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — Windows Terminal's glyph atlas is a GPU-side cache with explicit invalidation.
- [[Reference Repos - Windows Desktop Apps]] — Files and PowerToys thumbnail and icon handling.
- [[Standards, RFCs and Specs Every App Developer Meets]] — HTTP caching semantics (RFC 9111) and conditional requests (RFC 9110).
- RFC 9111, "HTTP Caching" — https://www.rfc-editor.org/rfc/rfc9111
- Microsoft Learn, "HybridCache library in ASP.NET Core" — https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid
- Microsoft Learn, "Caching in .NET" — https://learn.microsoft.com/en-us/dotnet/core/extensions/caching

## Sources

- https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid — `GetOrCreateAsync` overloads, one factory per key per instance, logical tag invalidation, `"*"` wildcard, `MaximumPayloadBytes` 1 MB and `MaximumKeyLength` 1024 defaults, System.Text.Json default, works without `IDistributedCache`, ignores `AddDistributedMemoryCache` as L2, `sealed` + `[ImmutableObject(true)]` reuse, .NET Framework 4.7.2 / .NET Standard 2.0 support. Checked 2026-11-28.
- https://api.nuget.org/v3-flatcontainer/microsoft.extensions.caching.hybrid/index.json — first stable 9.3.0, latest 11.0.1. Checked 2026-11-28.
- https://learn.microsoft.com/en-us/dotnet/core/extensions/caching — `IMemoryCache`, `SizeLimit`, expiration options (from knowledge; not re-fetched 2026-11-28).

## Related
- [[In-App Search Architecture - Indexing, Ranking and Freshness]]: search indexes as rebuildable read models
- [[Caching and Scaling Just Enough]] — the server-side counterpart
- [[Design Patterns That Matter in Apps]] — caching decorators
- [[Configuration and Feature Flags]] — signed remote flag files that use the last-known-good pattern
- [[Offline-first and Sync]] — when cached data becomes editable
- [[Sync and Conflict Resolution as Architecture]] — merging offline edits
- [[Performance and App Size]] · [[Profiling CPU and Memory]] — prove the cache helps
- [[Local Data Storage and Encryption]] — what may and may not touch disk
- [[Composition Roots and Dependency Injection Design]] — registering caches with the right lifetime
- [[Discord Bot Architecture and Scaling]] — cache invalidation across shards
- [[Software Architecture MOC]]
