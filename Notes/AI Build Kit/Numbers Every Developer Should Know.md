---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, numbers, performance, limits, roblox, web-vitals]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "One page of numbers to sanity-check designs: latency of memory, disk and network, frame budgets, type and memory sizes, app size and RAM budgets, network and HTTP limits, Roblox DataStore, MemoryStore, MessagingService, remote and asset limits, Core Web Vitals thresholds, API rate-limit norms, password hashing settings and image sizes."
use-when: ["estimating whether a design is fast enough before building it", "checking a Roblox DataStore, remote or MessagingService limit", "setting a frame, startup, memory or bundle budget", "choosing Argon2id or PBKDF2 parameters", "sizing icons, store images or Open Graph images"]
stack: [dotnet, typescript, web, roblox, luau, windows]
level: intermediate
---

# Numbers Every Developer Should Know

Back-of-the-envelope numbers for design decisions. Rounded on purpose: use them to tell "fine" from "impossible", then measure ([[Profiling CPU and Memory]], [[Benchmarks and Performance Tests]]). Items marked **verified 2026-11-28** were checked on the official page that day; everything else is from knowledge and marked.

> [!summary] TL;DR
> - **Memory is ~100x faster than SSD, SSD ~1,000x faster than a cross-world round trip.** Main memory random read ~100-150 ns, SSD random read ~100-200 µs, London to US East ~75 ms round trip.
> - **Frame budgets:** 60 Hz = 16.7 ms, 120 Hz = 8.3 ms, 144 Hz = 6.9 ms, 240 Hz = 4.2 ms. Leave ~20 % headroom.
> - **Users:** under 100 ms feels instant, INP "good" is ≤ 200 ms, LCP ≤ 2.5 s, CLS ≤ 0.1 at the 75th percentile (**verified 2026-11-28**).
> - **Roblox DataStores (verified 2026-11-28):** key and store name 50 characters, value 4,194,304 characters, per-key 25 MB/min read and 4 MB/min write, server budget `60 + 40 × players` per minute for get/set.
> - **Roblox networking (verified 2026-11-28):** RemoteEvents ~500 requests/s per client, UnreliableRemoteEvent payloads over 1,000 bytes may be dropped, MessagingService 1 kB per message, HttpService 500 requests/min.
> - **Password hashing (OWASP, verified 2026-11-28):** Argon2id m=19 MiB, t=2, p=1 minimum; PBKDF2-HMAC-SHA256 600,000 iterations; bcrypt cost ≥ 10 with a 72-byte input limit.

## Use this note when

- You need to know if an idea is in the right order of magnitude before building it.
- You are writing a Roblox data or networking system and need the real limits.
- You set budgets for startup time, memory, bundle size or frame time.

Read instead: [[Web Performance and Core Web Vitals]] for how to fix web metrics; [[Performance, Streaming and Mobile]] for Roblox performance work; [[Performance and Startup Time for Desktop Apps]] for desktop; [[Performance and Profiling in Engines]] for Unity/Godot/Unreal.

## Latency numbers

Two versions: the classic list (Jeff Dean / Peter Norvig, updated by Colin Scott's interactive page) and Simon Eskildsen's `napkin-math` table, which uses modern hardware and is **verified 2026-11-28**.

| Operation | Classic figure (knowledge) | napkin-math (verified 2026-11-28) | Feels like if 1 ns = 1 s |
|---|---|---|---|
| L1 cache reference | 0.5-1 ns | - | 1 second |
| Branch mispredict | 3-5 ns | - | 4 seconds |
| L2 cache reference | 4-7 ns | - | 6 seconds |
| Mutex lock + unlock (uncontended) | 17-25 ns | 10 ns (contended 200 ns) | 20 seconds |
| Main memory reference | ~100 ns | random 64 B read 150 ns; sequential 5 ns per 64 B | 2 minutes |
| System call | - | 100 ns | 2 minutes |
| SHA-256 of 64 bytes | - | 100 ns (2 GiB/s) | 2 minutes |
| Context switch | - | 1 µs | 17 minutes |
| Compress 4 KiB (lz4 / zstd -1) | ~2-3 µs per 1 KB (Snappy) | 10 µs (500 MiB/s); decompress 3 µs | 3 hours |
| Thread spawn | - | 30 µs | 8 hours |
| SSD random read | ~16-150 µs | 8 KiB in 200 µs | 2 days |
| Read 1 MB sequentially from memory | ~3-10 µs | 30 GiB/s single thread | 3 hours |
| Read 1 MB sequentially from SSD | ~50-200 µs | ~5 GiB/s | 2 days |
| Round trip in the same data centre / zone | ~500 µs | 250 µs for 32 KiB | 6 days |
| Process spawn | - | 300 µs | 3.5 days |
| Read 1 MB sequentially from spinning disk | ~1-5 ms | - | 1-2 months |
| Disk seek (HDD) | 2-10 ms | - | 3 months |
| Round trip London to US East | ~70-80 ms (**unverified**) | - | 2.5 years |
| Round trip London to US West | ~130-150 ms (**unverified**) | - | 4.5 years |
| Round trip London to Sydney | ~250-290 ms (**unverified**) | - | 8.5 years |

Practical rules:
- One network round trip costs more than 100,000 memory reads. Batch calls; avoid chatty APIs and N+1 queries ([[Caching and Scaling Just Enough]]).
- Starting a process (~300 µs plus .NET runtime start of tens to hundreds of ms) is expensive; keep workers alive ([[IPC and Background Workers]]).
- SHA-256 of a whole 1 GB file takes about half a second per core at 2 GiB/s.

## Human perception and UI timing

| Threshold | Meaning | Source |
|---|---|---|
| ~100 ms | Feels instant; button response should be under this | Nielsen response-time limits (knowledge) |
| ~1 s | Flow of thought stays unbroken; show a spinner after this | Nielsen (knowledge) |
| ~10 s | Attention is lost; show progress with an estimate and a cancel button | Nielsen (knowledge) |
| 200 ms | INP "good" threshold | web.dev, **verified 2026-11-28** |
| 150-300 ms | Typical UI transition duration; 100-200 ms for small elements (**unverified** guideline range) | Material / Fluent motion guidance |
| 400 ms | Doherty threshold for system response keeping users engaged | [[Laws of UX]] |
| < 1-2 s | Desktop app cold start to usable window target | [[Performance and Startup Time for Desktop Apps]] |

## Frame budgets

| Refresh rate | Frame time | Typical use |
|---|---|---|
| 30 Hz | 33.3 ms | Low-end mobile, cinematic console games |
| 60 Hz | 16.7 ms | Standard monitors, most phones, Roblox default cap |
| 72 / 90 Hz | 13.9 / 11.1 ms | VR headsets |
| 120 Hz | 8.3 ms | ProMotion phones, consoles' performance modes, high-refresh laptops |
| 144 Hz | 6.9 ms | Common gaming monitors |
| 165 Hz | 6.1 ms | Gaming monitors |
| 240 Hz | 4.2 ms | Esports monitors |
| 360 / 500 Hz | 2.8 / 2.0 ms | Esports monitors |

- Budget for game logic + rendering + GC. Aim to use 80 % of the frame; the rest absorbs spikes.
- A single 100 ms hitch is far more noticeable than a steady 50 fps. Track 1 % lows and frame-time graphs, not average fps ([[FPS Counter and Frametime Capture with PresentMon]]).
- Roblox: script work per frame shows in the MicroProfiler; heavy server work also runs at ~60 Hz heartbeats ([[Performance, Streaming and Mobile]]).
- Overlays and tray apps should stay under ~1 % of one core when idle.

## Memory and type sizes

| Item | Size |
|---|---|
| KB vs KiB | 1 KB = 1,000 bytes; 1 KiB = 1,024 bytes. Windows Explorer shows KiB but labels them "KB" |
| C# `byte` / `short` / `int` / `long` | 1 / 2 / 4 / 8 bytes |
| C# `float` / `double` / `decimal` | 4 / 8 / 16 bytes |
| C# `char` | 2 bytes (one UTF-16 code unit) |
| C# `Guid` / `DateTime` / `DateTimeOffset` / `TimeSpan` | 16 / 8 / 16 (12 + padding) / 8 bytes |
| .NET object header on x64 | 16 bytes (sync block + method table pointer); minimum object ~24 bytes |
| .NET `string` | ~22 + 2 × length bytes on x64 (**unverified** exact constant) |
| .NET reference on x64 | 8 bytes |
| .NET Large Object Heap threshold | 85,000 bytes |
| .NET array max | ~2^31 elements; arrays over 2 GB need `gcAllowVeryLargeObjects` on .NET Framework (on by default in modern .NET for arrays, **unverified**) |
| JS number | 8 bytes (double); V8 stores small integers (Smis, 31/32-bit) unboxed |
| JS max safe integer | 2^53 - 1 = 9,007,199,254,740,991 |
| JS string max length (V8, 64-bit) | ~2^29 characters (~536 million) (**unverified**, varies by version) |
| Luau number | 8 bytes (double); integers exact to 2^53 |
| Luau `buffer` max size | 1 GiB (**unverified**) |
| Luau `vector` / Roblox `Vector3` | 3 × 32-bit floats (native vector type) |
| Roblox `IntValue` | 64-bit integer (but Luau numbers lose precision above 2^53) |
| `int` max | 2,147,483,647 (~2.1 billion); `uint` 4,294,967,295; `long` ~9.22 × 10^18 |
| One 1080p RGBA frame | 1920 × 1080 × 4 = ~8.3 MB |
| One 4K RGBA frame | ~33 MB |
| A 4096 × 4096 RGBA texture | 64 MB uncompressed, ~16 MB BC7/ASTC-ish compressed (**unverified** ratio) |
| 1 minute of 48 kHz stereo 16-bit PCM | ~11.5 MB |

## App size and RAM budgets (rough targets)

All **unverified** rules of thumb from typical builds as of 2026; measure your own.

| App type | Download size | Idle RAM (private working set) |
|---|---|---|
| Native AOT .NET console tool | 1-10 MB | 5-20 MB |
| .NET 10 WPF/WinForms app, framework-dependent | 1-5 MB + runtime (shared) | 40-80 MB |
| .NET self-contained single file, untrimmed | 60-80 MB | same as above |
| WinUI 3 self-contained | 40-80 MB+ | 60-120 MB |
| Avalonia app, trimmed | 20-40 MB | 50-100 MB |
| Tauri 2 app (uses WebView2) | 3-15 MB | 30-80 MB plus WebView2 processes |
| Electron app | 80-150 MB installer | 100-250 MB across processes |
| Tray utility target | < 20 MB | < 50 MB, < 1 % CPU idle |
| Browser extension | < 1-5 MB | Service worker sleeps when idle |
| Mobile app (store listing) | 20-80 MB | iOS kills background apps under memory pressure; watch 1-2 GB devices |
| Roblox experience on low-end phone | - | Keep client memory under ~1-1.5 GB (**unverified** guidance; check Developer Console memory) |

Web budgets (**unverified** common targets): under ~170 KB compressed critical JavaScript for a landing page on mid-range phones, hero image under ~200 KB, total page weight under ~1-2 MB ([[Web Performance and Core Web Vitals]]).

## Network and HTTP limits

| Limit | Value |
|---|---|
| Ethernet MTU | 1,500 bytes; IPv6 minimum MTU 1,280 bytes |
| Safe UDP payload (QUIC style) | ~1,200 bytes |
| TCP initial congestion window | 10 segments (~14 KB): the first response bytes that arrive in one round trip; keep critical HTML under this |
| TLS 1.3 handshake | 1 round trip (0-RTT on resumption) |
| HTTP/2 default max concurrent streams | Commonly 100 per connection (**unverified** per server) |
| URL length | Keep under ~2,000 characters; browsers allow far more, servers and CDNs often cap at 8 KB (**unverified**) |
| Request header size | Node.js default max 16 KB total headers; nginx default `large_client_header_buffers 4 8k` (**unverified** for current versions) |
| Cookie | ~4,096 bytes per cookie, ~50+ cookies per domain (RFC 6265 minimums) |
| `localStorage` | ~5 MB per origin (strings only, synchronous) |
| IndexedDB / Cache Storage | Large share of free disk (browser-dependent, can be evicted unless persisted) |
| ASP.NET Core Kestrel max request body | 30,000,000 bytes (~28.6 MiB) default |
| Express `express.json()` default limit | 100 KB |
| Fastify default `bodyLimit` | 1 MiB |
| WebSocket frame/message size | No protocol cap; servers set one (ASP.NET Core SignalR default max message 32 KB, **unverified**) |
| Email attachments | Gmail and Outlook ~20-25 MB total message size (**unverified**) |
| Discord message | 2,000 characters; embed description 4,096; embed total 6,000; 25 fields (**unverified**) |
| Discord upload (free) | 10 MB (**unverified**, changed in 2024-2025) |

## Roblox limits

### DataStores (verified 2026-11-28)

| Limit | Value |
|---|---|
| Data store name, key name, scope | 50 characters each |
| Value size | 4,194,304 characters (measured as the JSON-encoded string) |
| Metadata | 300 characters total; metadata key name 50, metadata value 250 |
| Per-key throughput (rolling 60 s, all servers) | Reads 25 MB/min, writes 4 MB/min; each request rounded up to the next KB |
| Server budget: `GetAsync`, `GetVersionAsync`, `UpdateAsync` read | `60 + numPlayers × 40` per minute |
| Server budget: `SetAsync`, `IncrementAsync`, `UpdateAsync` write | `60 + numPlayers × 40` per minute |
| Server budget: `RemoveAsync` | `60 + numPlayers × 40` per minute |
| Server budget: list calls (`ListKeysAsync`, `ListVersionsAsync`, `ListDataStoresAsync`) | `5 + numPlayers × 2` per minute |
| Ordered data store writes / removes | `30 + numPlayers × 5` per minute |
| Ordered `GetSortedAsync` | `5 + numPlayers × 2` per minute |
| Experience-wide (all servers + Open Cloud) | Read `300 + CCU × 40`, write `300 + CCU × 20`, list `300 + CCU × 2`, remove `300 + CCU × 40` per minute |
| Storage per experience | `500 MB + 1 MB × lifetime user count` (compressed latest versions) |
| Request queue | 30 requests per queue; more fail with errors 301-306 |
| Same-key writes | No fixed cooldown on the current page: same-key throttling is by the 4 MB/min throughput limit and a `KeyThrottled` error. Older guidance said "6 seconds between writes to the same key" - treat that as a safe habit, not the rule |

Design rule: one key per player profile, autosave every 60-300 s plus on leave and `BindToClose`; see [[DataStores, Session Locking and ProfileStore]].

### MemoryStore (verified 2026-11-28)

| Limit | Value |
|---|---|
| Memory quota (experience-wide) | `64 KB + 1.2 KB × users`; drops over 8 days after users leave |
| Request units per minute (experience-wide) | `1,000 + 120 × concurrent users` |
| Max item value | 32 KB |
| Sorted map or queue | 1,000,000 items, 100 MB, 100,000 request units/min per structure |
| Per partition | Throttling from ~30,000 request units/min; hash map per-key ~5,000 write and ~15,000 read units/min (estimates) |
| Expiration | 0 to 3,888,000 seconds (45 days) |

See [[MemoryStore and MessagingService]].

### MessagingService (verified 2026-11-28)

| Limit | Value |
|---|---|
| Message size | 1 kB |
| Publish per server | `600 + 240 × players` messages per minute |
| Subscriptions per server | `20 + 8 × players` |
| Subscribe requests per server | 240 per minute |
| Receive per topic | `40 + 80 × servers` messages per minute |
| Receive for the whole game | `400 + 200 × servers` per minute |
| Topic name | 1-80 characters |

These figures are much higher than the older `150 + 60 × players` figure in many tutorials; the docs say they may change.

### Remotes and HTTP (verified 2026-11-28 unless marked)

| Limit | Value |
|---|---|
| RemoteEvent / UnreliableRemoteEvent client-to-server | ~500 requests per second per client, shared across all remotes of the same type; excess reliable events are queued and processed later, excess unreliable ones dropped |
| UnreliableRemoteEvent payload | May be dropped above 1,000 bytes |
| Remote arguments | Functions arrive as `nil`, metatables are lost, mixed tables lose keys, non-string keys are converted to strings, instances the receiver can't see arrive as `nil` |
| Practical bandwidth per client | Keep sustained remote traffic under ~50 KB/s (**unverified** community figure; Roblox does not publish a byte limit) |
| `HttpService` external requests | 500 per minute per server |
| `HttpService` Open Cloud requests | 2,500 per minute |
| `JSONEncode` buffers | Up to 50 MiB, base64 encoded |

### Assets and building (verified 2026-11-28 unless marked)

| Limit | Value |
|---|---|
| Mesh | 20,000 triangles per mesh; max 4 bone influences per vertex |
| Textures | Docs say up to 4096 × 4096 in general but 1024 × 1024 for texture maps and SurfaceAppearance PBR maps (the page contradicts itself - plan for 1024 × 1024) |
| Texture formats | `.png`, `.jpg`, `.tga`, `.bmp` |
| Audio | Under 20 MB, under 7 minutes, 48 kHz or lower, `.mp3`/`.ogg`/`.wav`/`.flac`; 2,000 free imports per 30 days for ID-verified accounts, 100 otherwise |
| Part count | No hard limit. Mobile-friendly places usually stay in the low tens of thousands of parts with streaming on (**unverified** rule of thumb); fewer, larger parts and meshes beat many small ones |
| `RenderFidelity` LOD distances | Highest < 250 studs, Medium 250-500, Lowest ≥ 500 |
| Instance `Name` | 100 characters (**unverified**) |
| Game icon / thumbnails | Icon 512 × 512; thumbnails 1920 × 1080 (16:9) (**unverified**) |
| Chat message | 200 characters (**unverified** for TextChatService) |

## Core Web Vitals (75th percentile of page loads, mobile and desktop separately)

| Metric | Good | Needs improvement | Poor | Status |
|---|---|---|---|---|
| LCP (Largest Contentful Paint) | ≤ 2.5 s | 2.5-4.0 s | > 4.0 s | Good **verified 2026-11-28**; poor threshold from knowledge |
| INP (Interaction to Next Paint) | ≤ 200 ms | 200-500 ms | > 500 ms | **verified 2026-11-28** |
| CLS (Cumulative Layout Shift) | ≤ 0.1 | 0.1-0.25 | > 0.25 | Good **verified 2026-11-28**; poor from knowledge |
| FCP (First Contentful Paint, diagnostic) | ≤ 1.8 s | 1.8-3.0 s | > 3.0 s | knowledge |
| TTFB (Time to First Byte, diagnostic) | ≤ 0.8 s | 0.8-1.8 s | > 1.8 s | **verified 2026-11-28** |

Lighthouse lab scores are not field data; Google ranking uses field data from CrUX ([[SEO and Metadata]]).

## API rate-limit norms

All **unverified** - providers change these; check the headers (`X-RateLimit-*`, `RateLimit-*`, `Retry-After`).

| API | Typical limit |
|---|---|
| GitHub REST | 5,000 requests/hour authenticated (15,000 for GitHub App installations on Enterprise Cloud), 60/hour unauthenticated |
| Discord | ~50 requests/second global per bot, plus per-route buckets; 10,000 invalid requests per 10 minutes gets a temporary IP ban |
| Stripe | ~100 read and 100 write operations/second in live mode, lower in test mode |
| Twitch Helix | 800 points per minute per app token |
| Roblox Open Cloud | Per-endpoint limits listed in each API's docs; DataStore Open Cloud calls share the experience-wide budgets above |
| Anthropic / OpenAI | Per-organisation requests/min and tokens/min by usage tier ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]) |
| Your own API (sensible defaults) | 60-120 requests/min per user for normal endpoints; 5-10/min for login, password reset and sign-up; return `429` with `Retry-After` |

Client rule: exponential backoff with jitter (e.g. 0.5 s, 1 s, 2 s, 4 s, cap 30 s, plus random 0-100 %), honour `Retry-After`, and cap retries ([[Error Handling Result Types and Resilience]]).

## Password hashing and crypto settings

| Algorithm | Setting | Source |
|---|---|---|
| **Argon2id** (preferred) | Minimum one of: m=47104 KiB (46 MiB), t=1, p=1; **m=19456 KiB (19 MiB), t=2, p=1**; m=12288 (12 MiB), t=3, p=1; m=9216 (9 MiB), t=4, p=1; m=7168 (7 MiB), t=5, p=1 | OWASP, **verified 2026-11-28** |
| scrypt | N=2^17 (128 MiB), r=8, p=1 minimum (or N=2^16 r=8 p=2, ...) | OWASP, **verified 2026-11-28** |
| bcrypt (legacy only) | Cost ≥ 10; inputs over 72 bytes are truncated - enforce a 72-byte max | OWASP, **verified 2026-11-28** |
| PBKDF2-HMAC-SHA256 | 600,000 iterations | OWASP, **verified 2026-11-28** |
| PBKDF2-HMAC-SHA512 | 220,000 iterations | OWASP, **verified 2026-11-28** |
| PBKDF2-HMAC-SHA1 (legacy) | 1,400,000 iterations | OWASP, **verified 2026-11-28** |
| Target time per hash | ~0.25-1 s for a local unlock (encrypted file or notes app) (where you can afford more memory, e.g. 64-256 MiB); well under 1 s on a login server | knowledge, **unverified** |
| libsodium presets | Interactive: ops 2, 64 MiB; moderate: ops 3, 256 MiB; sensitive: ops 4, 1 GiB | knowledge, **unverified** |
| Random salt | 16 bytes | common practice |
| AES-GCM nonce | 12 bytes, never reused with the same key; tag 16 bytes | NIST SP 800-38D (knowledge) |
| Symmetric key | 32 bytes (AES-256) | |
| Session / API token | ≥ 128 bits of randomness (16+ bytes; 32 typical) from a CSPRNG | |

More in [[Crypto Libraries - Don't Roll Your Own]].

## Image sizes

All **unverified** - store requirements change; check each console before uploading.

| Asset | Size |
|---|---|
| Windows `.ico` | 16, 20, 24, 32, 40, 48, 64, 256 px layers |
| MSIX / Store tile assets | Square 44, 150, 310; wide 310 × 150; scale variants 100-400 % |
| Favicon set | `favicon.ico` (32), `icon.svg`, `apple-touch-icon.png` 180 × 180, PWA icons 192 × 192 and 512 × 512 (plus maskable) |
| Open Graph / social card | 1200 × 630 (1.91:1); X/Twitter large card 1200 × 628 or similar |
| iOS App Store screenshots | 6.9" 1320 × 2868 or 6.7" 1290 × 2796 portrait |
| Google Play | Icon 512 × 512; feature graphic 1024 × 500; screenshots 16:9 or 9:16, 320-3840 px |
| Steam | Header capsule 920 × 430, small capsule 462 × 174, main capsule 1232 × 706, vertical capsule 748 × 896, library capsule 600 × 900, library hero 3840 × 1240, screenshots 1920 × 1080 |
| Roblox | Game icon 512 × 512, thumbnails 1920 × 1080, decals/textures plan for 1024 × 1024 max |
| YouTube thumbnail | 1280 × 720, under 2 MB |
| Discord bot avatar | 512 × 512 recommended (**unverified**) |
| Hi-DPI rule | Ship UI bitmaps at 1x, 1.5x, 2x (and 3x on mobile) or use vectors |

See [[Store Listing and Screenshots for a Gaming Utility]], [[App Store Optimisation]] and [[Mockup, Screenshot and Trailer Tools]].

## Handy conversions

| Quantity | Value |
|---|---|
| Seconds per day / week / 30 days / year | 86,400 / 604,800 / 2,592,000 / 31,536,000 (365 d) |
| Requests per second → per day | × 86,400 (1 rps ≈ 86 k/day; 10 rps ≈ 864 k/day) |
| 2^10 / 2^20 / 2^30 / 2^32 / 2^53 / 2^63 | 1,024 / 1,048,576 / ~1.07 billion / ~4.29 billion / ~9.0 × 10^15 / ~9.2 × 10^18 |
| KB vs KiB | 1 KB = 1,000 bytes; 1 KiB = 1,024 bytes (Windows Explorer shows KiB but labels them "KB") |
| 1 Gbit/s link | ~125 MB/s before overhead; 100 Mbit/s ≈ 12.5 MB/s |
| Frame time at 30 / 60 / 120 / 144 / 240 Hz | 33.3 / 16.7 / 8.33 / 6.94 / 4.17 ms |
| UUID v4 collision | ~2.7 × 10^18 IDs for a 50 % chance (122 random bits) |
| Base64 size | 4/3 of the input (+33 %), plus padding |

## Discord limits (from knowledge, not re-checked 2026-12-01)

| Limit | Value | Design consequence |
|---|---|---|
| Interaction initial response | 3 s | `defer` anything slower |
| Interaction token (follow-ups, edits) | 15 min | Long jobs must post via a normal channel message after that |
| Message content | 2,000 characters | Split or attach a file |
| Embed total text | 6,000 characters; title 256, description 4,096, 25 fields, field value 1,024 | Paginate long lists |
| Embeds per message | 10 | |
| Action rows per message | 5, up to 5 buttons each | Use select menus or pagination for more |
| Select menu options | 25 | Use autocomplete for bigger lists |
| Autocomplete choices | 25, response within 3 s | Index the lookup |
| `custom_id` | 100 characters | Store state server-side; put an id in the custom_id |
| Global chat-input commands per app | 100 | Use subcommands and groups (25 options/subcommands each) |
| Modal text inputs | 5 (classic modals) | Split long forms |
| Sharding required | about 2,500 guilds per shard | Plan sharding before ~2,000 servers ([[Discord Bot Architecture and Scaling]]) |
| Global rate limit | ~50 requests/s per bot token (plus per-route buckets) | Let the library queue; avoid bursts of DMs |

## Mobile and store numbers (from knowledge, check before relying on them)

| Item | Value | Note |
|---|---|---|
| Touch target | 44×44 pt (Apple), 48×48 dp (Material) | WCAG 2.2 AA minimum is 24×24 CSS px |
| Cold start target | < 2 s to first useful screen on a mid-range Android | Measure with a release build |
| Frame budget on 120 Hz phones | 8.3 ms | Many mid-range Android phones are 90/120 Hz |
| iOS over-cellular download prompt | ~200 MB (users can change the setting) | Keep the initial download small |
| Google Play base module (AAB) | ~200 MB compressed download limit for the base | Use asset packs for large games |
| Push payload | ~4 KB (APNs and FCM) | Send ids, fetch details in the app |

## Backend and database rules of thumb (from knowledge)

| Item | Rough number | Use it for |
|---|---|---|
| Postgres connection memory | Several MB per connection (more with big `work_mem`) | Use a pool; small apps rarely need > 20–50 connections |
| Simple indexed Postgres query on the same host/region | ~0.1–1 ms server time | N+1 queries over a network hop cost 1–5 ms each |
| SQLite writes | Thousands per second in one transaction; tens per second if each write is its own fsync'd transaction | Batch writes; use WAL mode |
| Uvicorn/ASP.NET/Node "hello world" | Tens of thousands of requests/s on one core | Your app is slow because of I/O and queries, not the framework |
| JSON parse speed | Roughly hundreds of MB/s in modern runtimes | Large payloads cost more on the network than in parsing |
| Background job polling | 1–5 s interval is plenty for most apps | Do not poll every 100 ms |

## LLM and AI feature numbers (from knowledge; vary by model and provider)

| Item | Rough number | Note |
|---|---|---|
| Tokens per English word | ~1.3 (≈ 4 characters per token) | Code and non-English text use more tokens per character |
| Time to first token | ~0.3–2 s | Show streaming output |
| Output speed | ~30–150 tokens/s | A 500-token answer takes seconds; design for it |
| Image input | Roughly the cost of one to a few pages of text | Use text for errors, images for visual issues |
| Eval set for a feature | 20–100 real cases | Enough to see regressions between prompt/model versions |

## Capacity estimate template

Not run — check before use. Fill in, then sanity-check with a load test ([[Load and Soak Testing for Backends]]).

```text
Daily active users (DAU):            ______
Requests per user per day:            ______
Peak factor (peak hour / average):    ×3 to ×10
Average requests/second = DAU × req/user ÷ 86,400
Peak requests/second   = average × peak factor
DB queries per request:               ______  → peak queries/second
Payload per request (KB):             ______  → peak bandwidth
Storage per user per month (KB):      ______  → storage after 12 months
```

## Worked example

This is a lookup page, so the example is a back-of-the-envelope check rather than a build.

**Question:** can an example Discord bot that logs every message in 2,000 servers store a year of logs in one SQLite file on a small VPS?

1. **Volume:** say 2,000 servers × 500 messages/day = 1,000,000 rows/day ≈ 11.6 rows/s on average (÷ 86,400); peaks maybe 10× → ~120 rows/s. SQLite in WAL mode handles thousands of simple inserts per second when batched in transactions, so throughput is fine.
2. **Size:** ~300 bytes per row with indexes → 300 MB/day → ~110 GB/year. A 40 GB VPS disk is **not** fine.
3. **Decision:** keep 30 days (~9 GB) and aggregate older data into daily counts, or don't store message content at all (privacy: [[GDPR and Data Protection for Small Apps]]).
4. **Then measure:** run a 1-hour load test with realistic rows and check actual bytes per row before buying storage ([[Performance Budgets and Measurement Recipes]]).

The point: two multiplications caught a 10× storage problem before any code was written.

## Second worked example: will a SaaS backend fit on one small server?

**Situation:** a habit-tracker SaaS expects 20,000 DAU at launch.

1. **Load:** each user opens the app ~4 times a day, ~10 API requests per visit → 800,000 requests/day → ~9 requests/s average; peak factor ×6 → ~55 requests/s.
2. **Database:** ~3 indexed queries per request at ~1 ms each → ~165 queries/s at peak. One small Postgres instance handles that with room to spare.
3. **App server:** FastAPI or ASP.NET handle thousands of simple requests/s per core; 55/s uses a tiny fraction of a core. A pool of 10–20 DB connections is enough.
4. **Storage:** 30 check-ins/user/month × 100 bytes → 3 KB/user/month → ~0.7 GB for 20,000 users after a year, before indexes. Trivial.
5. **Push notifications:** 20,000 per evening reminder in a 15-minute window → ~22/s to the push provider: batch them.
6. **Conclusion:** one small server plus managed Postgres. Spend the effort on backups, observability and the client experience, not on scaling. Re-estimate at 10× growth.

## What great looks like
- [ ] Every design decision that depends on a number names the number and where it came from (this note, a doc URL, or a measurement).
- [ ] Platform limits (Roblox, Discord, stores) are re-checked on the official page before a design relies on them, with the date recorded.
- [ ] Estimates are written down (template above) and then confirmed with a measurement before launch.
- [ ] Budgets have headroom (~20% under frame time, ~50% under rate limits).
- [ ] UI timing targets (100 ms feedback, 1 s flow, 10 s attention) are designed in, not discovered.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Quoting outdated platform limits with confidence | Designs break in production | Check the official limits page; record the date |
| Treating rough numbers as exact | False precision | Use them for orders of magnitude, then measure |
| One network call per item in a loop | 1,000 items × 50 ms = 50 s | Batch, bulk endpoints, or parallelism with a limit |
| Ignoring the peak factor | Average looks fine, peaks fall over | Multiply by 3–10 for peaks |
| Assuming 60 Hz | Jank on 120/144 Hz displays | Use delta time; budget for the highest refresh you support |
| Storing 64-bit ids as JS numbers | Precision loss above 2^53 | Strings in JSON |
| Using bcrypt for long passphrases | 72-byte input limit truncates | Argon2id |
| Sending big payloads in push notifications or remotes | Dropped or throttled | Send ids; fetch details |

## Pitfalls

| Mistake | Fix |
|---|---|
| Treating these numbers as exact | They are orders of magnitude. Measure on the lowest-spec target device |
| Copying old Roblox limits from tutorials (`150 + 60 × players` MessagingService, 260 KB DataStore values, 6 s key cooldown) | Use the official pages; the values above were checked 2026-11-28 |
| Average fps as the performance metric | Use frame-time percentiles and 1 % lows |
| Lab Lighthouse score as "Core Web Vitals passed" | Only field data (CrUX/RUM at p75) counts |
| Using bcrypt with long passphrases | Truncates at 72 bytes. Use Argon2id |
| Hard-coding a provider rate limit | Read the response headers and back off dynamically |
| Confusing MB and MiB in limits | Roblox DataStore values are measured in **characters**; JSON-encode and check `#json` |
| Estimating averages and forgetting peaks | Multiply average load by 5–10× for daily peaks and launch days |

## FAQ

**Why learn latency numbers at all?** To spot impossible designs early: a loop that makes one network call per item (~10–100 ms each) can't process 10,000 items in a second, however fast the code is.

**Which number matters most for UI?** About 100 ms: under it, actions feel instant; over ~1 s, users lose flow; over ~10 s, they leave ([[#Human perception and UI timing]]).

**How much RAM should a small app use?** See [[#App size and RAM budgets (rough targets)]]; for a tray utility, tens of MB at idle, not hundreds.

**How often should I re-check the Roblox limits here?** Before relying on them for a design, and at least every few months: Roblox changes limits several times a year. Use the official pages listed in Sources.

**Are Core Web Vitals thresholds the same for mobile and desktop?** Yes (LCP 2.5 s, INP 200 ms, CLS 0.1 at p75), but they're measured separately per device type, and mobile is usually the harder one.

**What password hashing settings should I use?** Argon2id with OWASP's current parameters, or scrypt/PBKDF2 where Argon2 isn't available; see [[#Password hashing and crypto settings]] and re-check yearly.

**How big can a 64-bit ID get in JavaScript before it breaks?** Above 2^53 (~9 × 10^15) integers lose precision; send such IDs as strings.
**Where are Discord's limits?** In the Discord section above (from knowledge; check the developer docs before relying on them).

**How do I estimate if one server is enough?** Use the capacity template and the second worked example; most small apps need far less than they expect.

**How many tokens is my prompt?** Roughly characters ÷ 4 for English; use the provider's token counter for exact numbers.

## Unverified / changes fast

- Roblox limits change several times a year; re-check the DataStore, MemoryStore, MessagingService, remote and asset pages before relying on them (all checked 2026-11-28).
- Round-trip times (London used as the example starting point) depend on the ISP and route; from US East to US West expect roughly 60-80 ms (**unverified**).
- Third-party API rate limits, Discord limits, store image sizes and app size/RAM budgets above are from knowledge (mid-2026) and not re-checked.
- OWASP recommendations are revised every year or two.
- Discord, mobile-store and LLM numbers added on 2026-12-01 are from knowledge and were not re-checked; provider and platform docs are authoritative.
- Backend rules of thumb depend heavily on hardware, network and query shape.

## Real-world references

- [[Performance Budgets and Measurement Recipes]] — turning these numbers into budgets with checks.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — caching and rate-limit designs that these numbers justify.
- [[Standards, RFCs and Specs Every App Developer Meets]] — IEEE 754, UUID (RFC 9562) and HTTP limits.
- napkin-math (modern latency and throughput table) — https://github.com/sirupsen/napkin-math
- Jeff Dean's latency numbers, updated by year — https://colin-scott.github.io/personal_website/research/interactive_latency.html
- Roblox Creator Docs limits pages — https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits

## Sources

- https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits - name/key/value limits, per-key throughput, server and experience budgets, storage, queue (checked 2026-11-28).
- https://create.roblox.com/docs/cloud-services/memory-stores - MemoryStore quotas and per-partition limits (checked 2026-11-28).
- https://create.roblox.com/docs/reference/engine/classes/MessagingService - message size, publish, subscribe and receive limits, topic length (checked 2026-11-28).
- https://create.roblox.com/docs/reference/engine/classes/RemoteEvent - ~500 requests/s per client throttling (checked 2026-11-28).
- https://create.roblox.com/docs/scripting/events/remote - UnreliableRemoteEvent 1,000-byte drop rule and argument limitations (checked 2026-11-28).
- https://create.roblox.com/docs/reference/engine/classes/HttpService - 500 requests/min, Open Cloud 2,500/min, buffers 50 MiB (checked 2026-11-28).
- https://create.roblox.com/docs/art/modeling/specifications and https://create.roblox.com/docs/art/modeling/texture-specifications - 20,000 triangles, 4 influences, texture sizes (checked 2026-11-28).
- https://create.roblox.com/docs/audio/assets - audio upload limits (checked 2026-11-28).
- https://web.dev/articles/vitals, https://web.dev/articles/inp, https://web.dev/articles/ttfb - Core Web Vitals thresholds at p75 (checked 2026-11-28).
- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html - Argon2id, scrypt, bcrypt, PBKDF2 parameters (checked 2026-11-28).
- https://github.com/sirupsen/napkin-math - modern latency and throughput table (checked 2026-11-28).
- https://colin-scott.github.io/personal_website/research/interactive_latency.html - classic latency numbers by year (knowledge).
- https://www.nngroup.com/articles/response-times-3-important-limits/ - 0.1 s / 1 s / 10 s (knowledge).
- Discord developer documentation: interactions, message components, rate limits, gateway sharding (knowledge, not fetched 2026-12).
- Apple Human Interface Guidelines and Material Design: touch target sizes (knowledge).

## Related

- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] · [[Data Formats and Serialisation Cheat Sheet]]
- [[Software Development Glossary]] · [[Coding Conventions - CSharp, TypeScript and Luau]]
- [[DataStores, Session Locking and ProfileStore]] · [[MemoryStore and MessagingService]] · [[Remotes and Networking Patterns]] · [[Performance, Streaming and Mobile]]
- [[Web Performance and Core Web Vitals]] · [[Performance and Startup Time for Desktop Apps]] · [[Profiling CPU and Memory]]
- [[Crypto Libraries - Don't Roll Your Own]] · [[API Security Hardening Checklist]] · [[Load and Soak Testing for Backends]]
