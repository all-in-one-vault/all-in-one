---
created: 2026-12-01
updated: 2026-12-01
tags: [gaming-utility, network, ping, latency, csharp, windows]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Build an honest network monitor for gamers in C#: ping, jitter, packet loss and percentiles with rolling statistics, bufferbloat grading, traceroute/MTR-style hop analysis, finding which server a game talks to through OS tables and ETW (never the game's memory), Wi-Fi signal and adapter error readouts, and what 'ping optimisers' cannot do; plus an in-game ping indicator for a Roblox experience."
use-when: ["building a ping, jitter or packet loss monitor or overlay for games", "finding which server IP a running game is connected to without touching the game", "diagnosing lag: Wi-Fi, bufferbloat, ISP route or server", "deciding which 'network booster' features are real", "adding a connection-quality indicator to a Roblox or other game"]
stack: [csharp, dotnet, win32, iphlpapi, etw, luau]
level: intermediate
verified: 2026-12-01
---

# Network Ping, Jitter and Packet Loss Monitor for Games

> [!summary] TL;DR
> - Measure four numbers, not one: **RTT** (median and p95), **jitter** (variation between consecutive samples), **packet loss %**, and **latency under load** (bufferbloat). Show them over a rolling window (60 s and 10 min), because a single "ping: 23 ms" hides every real problem.
> - You **cannot read the game's own ping** without reading its memory, which is forbidden ([[Anti-Cheat Compatibility Checklist]]). Instead: find the remote endpoint through **OS tables** (`GetExtendedTcpTable` for TCP) or **ETW kernel network events** (UDP remote addresses), then probe it — or probe known regional endpoints.
> - Many game servers **drop ICMP**. Fall back to a **TCP connect-time probe** where a TCP port is open, or measure the first network hop and a regional reference host; label clearly what is being measured.
> - Most "ping booster" features are placebo for UDP games (Nagle/`TcpAckFrequency` tweaks only affect TCP). What really helps: **Ethernet over Wi-Fi**, **SQM/QoS on the router** to stop bufferbloat, closing uploads, the right server region, and avoiding congested Wi-Fi channels. Say so in the UI ([[Performance Tweaks - Real vs Placebo]]).
> - No packet-capture drivers, no traffic redirection, no "lag switch" features. Everything here uses documented, unprivileged or admin-only OS APIs.

## Use this note when
- You are building a ping overlay, a "why am I lagging" diagnostic, a server-region picker, or a network panel inside a bigger gaming utility.
- Wrong note? Rendering the overlay is in [[Overlays, FPS Counters and Anti-Cheat Safety]]; detecting which game is running is in [[Game Detection and Per-Game Profiles]]; netcode inside your own game is in [[Multiplayer Netcode]].

Part of [[Gaming Utility Apps MOC]].

---

## What players actually need answered

| Question | Measurement | Where the answer usually is |
|---|---|---|
| "Is my ping high?" | RTT median and p95 to the game server or region | Distance/route; wrong region |
| "Why does it spike?" | Jitter, p99, spikes per minute | Wi-Fi interference, bufferbloat, background uploads |
| "Am I losing packets?" | Loss % per window, loss bursts | Wi-Fi, bad cable, ISP congestion, server |
| "Is it my house or my ISP?" | Ping to the **router** vs first ISP hop vs server | Router RTT high = local; ISP hop high = ISP |
| "Does my connection fall apart when someone streams?" | Latency under load (bufferbloat grade) | Router buffers; fix with SQM (fq_codel/CAKE) |
| "Which server region should I pick?" | Ping table across regional endpoints | Lowest stable p95, not lowest single sample |

---

## Metrics and maths

| Metric | Definition used here | Notes |
|---|---|---|
| RTT | Time from send to reply for a probe | ICMP echo, or TCP SYN→SYN-ACK time for a connect probe |
| Median / p95 / p99 | Percentiles over the window (exclude lost probes) | Median is what it "feels like"; p95/p99 are the spikes |
| Jitter (simple) | Mean of \|RTTᵢ − RTTᵢ₋₁\| over consecutive successful samples | Easy to explain; matches most consumer tools |
| Jitter (RFC 3550) | J = J + (\|D\| − J)/16, smoothed | Use if comparing with VoIP tools |
| Loss % | lost / sent × 100 over the window | Treat timeouts > 1,000 ms as lost |
| Loss burst | Longest run of consecutive losses | 3+ in a row feels like a disconnect in-game |
| Spike | RTT > median + max(30 ms, 3 × jitter) | Count per minute |
| Bufferbloat | Median RTT under load − idle median RTT | Grade: <5 ms A+, <30 ms A, <60 ms B, <200 ms C, else D/F (thresholds similar to common web tests; tune) |

**Probe rate:** 1 per second per target is enough and polite. Never flood (≥ 10/s) a server you do not own; some providers rate-limit or block ICMP from clients that do.

---

## Finding the server a game is talking to (without touching the game)

| Route | Works for | Privilege | Notes |
|---|---|---|---|
| `GetExtendedTcpTable` (`TCP_TABLE_OWNER_PID_ALL`) | TCP connections with remote address and PID | Normal user | Many games use TCP only for login/lobby; gameplay is often UDP |
| `GetExtendedUdpTable` | UDP **local** endpoints and PID only | Normal user | **No remote address** for UDP; tells you the game has UDP sockets, not where to |
| ETW `Microsoft-Windows-Kernel-Network` provider | Per-process UDP/TCP send/receive events **with remote addresses** | **Admin** (kernel provider session) | Best source for UDP game servers; read-only OS telemetry |
| Resource Monitor / `netstat -ano` | Manual check | Normal | Good for documentation and support |
| Steam Datagram Relay (Valve games) | Games that route through Valve relays | — | You see relay IPs, not the real server; Valve publishes relay lists via a Web API (`GetSDRConfig`, from memory; **verify**) |
| Packet capture (Npcap, WinDivert) | Everything | Driver install | **Do not ship** in a gaming utility: drivers, filtering and redirection look like cheat infrastructure to anti-cheat and to users |

**Rule:** query only by **PID** and only OS tables or ETW. No `OpenProcess` beyond `PROCESS_QUERY_LIMITED_INFORMATION` (for the exe path), no handles to the game's sockets, nothing injected. See [[Anti-Cheat Compatibility Checklist]].

### TCP table by PID (C#)

Not run — check before use. .NET 10, P/Invoke to `iphlpapi.dll`.

```csharp
// TcpTable.cs
using System.Net;
using System.Runtime.InteropServices;

public sealed record TcpConn(int Pid, IPEndPoint Local, IPEndPoint Remote, int State);

public static class TcpTable
{
    private const int AF_INET = 2;
    private const int TCP_TABLE_OWNER_PID_ALL = 5;
    private const int MIB_TCP_STATE_ESTAB = 5;

    [DllImport("iphlpapi.dll", SetLastError = true)]
    private static extern uint GetExtendedTcpTable(IntPtr pTcpTable, ref int pdwSize, bool bOrder,
        int ulAf, int tableClass, uint reserved = 0);

    [StructLayout(LayoutKind.Sequential)]
    private struct MIB_TCPROW_OWNER_PID
    {
        public uint state;
        public uint localAddr;
        public uint localPort;   // network byte order in the low 16 bits
        public uint remoteAddr;
        public uint remotePort;
        public uint owningPid;
    }

    public static List<TcpConn> GetEstablishedForPid(int pid)
    {
        int size = 0;
        GetExtendedTcpTable(IntPtr.Zero, ref size, false, AF_INET, TCP_TABLE_OWNER_PID_ALL);
        IntPtr buffer = Marshal.AllocHGlobal(size);
        try
        {
            uint rc = GetExtendedTcpTable(buffer, ref size, false, AF_INET, TCP_TABLE_OWNER_PID_ALL);
            if (rc != 0) throw new System.ComponentModel.Win32Exception((int)rc);

            int count = Marshal.ReadInt32(buffer);
            IntPtr rowPtr = buffer + 4;
            int rowSize = Marshal.SizeOf<MIB_TCPROW_OWNER_PID>();
            var result = new List<TcpConn>();
            for (int i = 0; i < count; i++, rowPtr += rowSize)
            {
                var row = Marshal.PtrToStructure<MIB_TCPROW_OWNER_PID>(rowPtr);
                if (row.owningPid != pid || row.state != MIB_TCP_STATE_ESTAB) continue;
                var remote = new IPEndPoint(new IPAddress(row.remoteAddr), Port(row.remotePort));
                if (IPAddress.IsLoopback(remote.Address)) continue;
                result.Add(new TcpConn(pid, new IPEndPoint(new IPAddress(row.localAddr), Port(row.localPort)),
                    remote, (int)row.state));
            }
            return result;
        }
        finally { Marshal.FreeHGlobal(buffer); }

        static int Port(uint raw) => (ushort)IPAddress.NetworkToHostOrder((short)(raw & 0xFFFF));
    }
}
```

IPv6 needs `AF_INET6` and `MIB_TCP6ROW_OWNER_PID` (16-byte addresses + scope IDs). Many games and services are dual-stack; support both.

### UDP remote endpoints via ETW (admin)

Not run — check before use. Uses the `Microsoft.Diagnostics.Tracing.TraceEvent` NuGet package (MIT). Kernel network events need an elevated process; run this in an optional elevated helper or your Windows service ([[Windows Services Build Guide]]), not in the tray UI.

```csharp
// UdpPeerWatcher.cs
using System.Collections.Concurrent;
using System.Net;
using Microsoft.Diagnostics.Tracing.Parsers;
using Microsoft.Diagnostics.Tracing.Session;

public sealed class UdpPeerWatcher : IDisposable
{
    private readonly TraceEventSession _session;
    // pid -> remote endpoint -> bytes received in the current window
    public ConcurrentDictionary<int, ConcurrentDictionary<IPEndPoint, long>> Peers { get; } = new();

    public UdpPeerWatcher()
    {
        if (!(TraceEventSession.IsElevated() ?? false))
            throw new UnauthorizedAccessException("Kernel network events need administrator rights.");

        _session = new TraceEventSession("GameTray-UdpPeers");
        _session.EnableKernelProvider(KernelTraceEventParser.Keywords.NetworkTCPIP);

        _session.Source.Kernel.UdpIpRecv += e => Add(e.ProcessID, e.saddr, e.sport, e.size);
        _session.Source.Kernel.UdpIpRecvIPV6 += e => Add(e.ProcessID, e.saddr, e.sport, e.size);

        _ = Task.Run(() => _session.Source.Process()); // blocks until Dispose
    }

    private void Add(int pid, IPAddress remote, int port, int size)
    {
        var map = Peers.GetOrAdd(pid, _ => new());
        map.AddOrUpdate(new IPEndPoint(remote, port), size, (_, old) => old + size);
    }

    /// The busiest remote UDP peer for a PID is almost always the game server or relay.
    public IPEndPoint? BusiestPeer(int pid) =>
        Peers.TryGetValue(pid, out var map) && !map.IsEmpty
            ? map.MaxBy(kv => kv.Value).Key
            : null;

    public void Dispose() => _session.Dispose();
}
```

Field names (`saddr`, `sport`) follow TraceEvent's kernel parser as remembered; check IntelliSense on the version you install. Only one kernel session can run on older Windows versions; newer builds allow several (from memory; **verify**). Keep the session lifetime short: start when a profiled game starts, stop when it exits.

---

## Probing

### ICMP ping monitor with rolling statistics

Not run — check before use.

```csharp
// PingMonitor.cs
using System.Net;
using System.Net.NetworkInformation;

public readonly record struct Sample(DateTimeOffset At, double? RttMs); // null = lost

public sealed record PingStats(int Sent, int Lost, double LossPct, double? Median, double? P95, double? P99,
    double? Jitter, int LongestLossBurst, int Spikes);

public sealed class PingMonitor : IAsyncDisposable
{
    private readonly IPAddress _target;
    private readonly TimeSpan _interval;
    private readonly int _timeoutMs;
    private readonly Queue<Sample> _window = new();
    private readonly TimeSpan _windowLength;
    private readonly object _gate = new();
    private readonly CancellationTokenSource _cts = new();
    private Task? _loop;

    public event Action<Sample>? SampleTaken;

    public PingMonitor(IPAddress target, TimeSpan? interval = null, TimeSpan? window = null, int timeoutMs = 1000)
    {
        _target = target;
        _interval = interval ?? TimeSpan.FromSeconds(1);
        _windowLength = window ?? TimeSpan.FromSeconds(60);
        _timeoutMs = timeoutMs;
    }

    public void Start() => _loop ??= Task.Run(() => RunAsync(_cts.Token));

    private async Task RunAsync(CancellationToken ct)
    {
        using var ping = new Ping();
        byte[] payload = new byte[32];
        var options = new PingOptions(ttl: 64, dontFragment: true);
        using var timer = new PeriodicTimer(_interval);
        do
        {
            Sample s;
            try
            {
                PingReply reply = await ping.SendPingAsync(_target, TimeSpan.FromMilliseconds(_timeoutMs), payload, options, ct);
                s = new Sample(DateTimeOffset.UtcNow, reply.Status == IPStatus.Success ? reply.RoundtripTime : null);
            }
            catch (PingException)
            {
                s = new Sample(DateTimeOffset.UtcNow, null);
            }
            lock (_gate)
            {
                _window.Enqueue(s);
                while (_window.Count > 0 && s.At - _window.Peek().At > _windowLength) _window.Dequeue();
            }
            SampleTaken?.Invoke(s);
        } while (await timer.WaitForNextTickAsync(ct));
    }

    public PingStats GetStats()
    {
        Sample[] samples;
        lock (_gate) samples = _window.ToArray();
        int sent = samples.Length;
        if (sent == 0) return new PingStats(0, 0, 0, null, null, null, null, 0, 0);

        var ok = samples.Where(x => x.RttMs.HasValue).Select(x => x.RttMs!.Value).ToArray();
        int lost = sent - ok.Length;

        int burst = 0, longest = 0;
        foreach (var x in samples) { burst = x.RttMs is null ? burst + 1 : 0; longest = Math.Max(longest, burst); }

        if (ok.Length == 0) return new PingStats(sent, lost, 100, null, null, null, null, longest, 0);

        var sorted = ok.Order().ToArray();
        double Pct(double p) => sorted[(int)Math.Clamp(Math.Ceiling(p / 100 * sorted.Length) - 1, 0, sorted.Length - 1)];

        double jitter = 0;
        for (int i = 1; i < ok.Length; i++) jitter += Math.Abs(ok[i] - ok[i - 1]);
        jitter = ok.Length > 1 ? jitter / (ok.Length - 1) : 0;

        double median = Pct(50);
        double spikeLine = median + Math.Max(30, 3 * jitter);
        int spikes = ok.Count(v => v > spikeLine);

        return new PingStats(sent, lost, Math.Round(100.0 * lost / sent, 1), median, Pct(95), Pct(99),
            Math.Round(jitter, 1), longest, spikes);
    }

    public async ValueTask DisposeAsync()
    {
        _cts.Cancel();
        if (_loop is not null) { try { await _loop; } catch (OperationCanceledException) { } }
        _cts.Dispose();
    }
}
```

`Ping.SendPingAsync` with a `TimeSpan` timeout and `CancellationToken` exists from .NET 7 (from memory). On Windows `RoundtripTime` has 1 ms resolution; sub-millisecond LAN pings show as 0 or 1.

### TCP connect-time probe (when ICMP is blocked)

Not run — check before use. Measures the SYN → SYN-ACK handshake, which is close to network RTT plus a little server accept time. Only use against ports that are meant to be public (for example a TCP 443 endpoint), and at 1/s or slower.

```csharp
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;

public static class TcpProbe
{
    public static async Task<double?> ConnectTimeMsAsync(IPEndPoint target, int timeoutMs = 1000, CancellationToken ct = default)
    {
        using var socket = new Socket(target.AddressFamily, SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(timeoutMs);
        long start = Stopwatch.GetTimestamp();
        try
        {
            await socket.ConnectAsync(target, timeout.Token);
            double ms = Stopwatch.GetElapsedTime(start).TotalMilliseconds;
            socket.Shutdown(SocketShutdown.Both);
            return ms;
        }
        catch (Exception ex) when (ex is SocketException or OperationCanceledException)
        {
            return null; // refused or timed out: treat as "no answer", not as packet loss to the game
        }
    }
}
```

A refused connection (RST) still proves reachability and gives an RTT; record it separately if you want that nuance.

### Traceroute / MTR-style hops

Not run — check before use. TTL-limited pings reveal each hop; repeating them (MTR style) shows **where** loss and latency start.

```csharp
public static async Task<List<(int Ttl, IPAddress? Hop, double? RttMs)>> TraceAsync(IPAddress target, int maxHops = 30, CancellationToken ct = default)
{
    var hops = new List<(int, IPAddress?, double?)>();
    using var ping = new Ping();
    byte[] payload = new byte[32];
    for (int ttl = 1; ttl <= maxHops; ttl++)
    {
        var sw = Stopwatch.StartNew();
        PingReply reply = await ping.SendPingAsync(target, TimeSpan.FromMilliseconds(1000), payload,
            new PingOptions(ttl, dontFragment: true), ct);
        sw.Stop();
        bool answered = reply.Status is IPStatus.TtlExpired or IPStatus.Success;
        // RoundtripTime is 0 for TtlExpired on Windows, so use the stopwatch for intermediate hops.
        hops.Add((ttl, answered ? reply.Address : null, answered ? sw.Elapsed.TotalMilliseconds : null));
        if (reply.Status == IPStatus.Success) break;
    }
    return hops;
}
```

**Reading hops honestly:** loss at a middle hop that does **not** continue to later hops is just that router de-prioritising ICMP replies, not real loss. Only loss that persists to the final hop matters. Put this sentence in the UI next to the hop table; it prevents most wrong conclusions.

---

## Local link: Wi-Fi and adapter health

| Data | API | Notes |
|---|---|---|
| Interface type, speed, up/down | `NetworkInterface.GetAllNetworkInterfaces()` | `Speed` is link rate, not throughput |
| Errors and discards | `GetIPv4Statistics()` / `GetIPStatistics()` | Rising `IncomingPacketsWithErrors` = cable/driver issue |
| Wi-Fi signal, channel, band, PHY rate | Native Wifi `WlanQueryInterface` (`wlan_intf_opcode_current_connection`) or parse `netsh wlan show interfaces` | Signal quality 0–100; RSSI via `WlanGetNetworkBssList`; Windows 11 24H2+ may require **location permission** for SSID/BSSID access (**verify**) |
| Default gateway | `GetIPProperties().GatewayAddresses` | Ping it: the "is it my house?" baseline |
| Active power saving on the adapter | Device properties (driver-specific) | Report, do not change |

Not run — check before use. Quick Wi-Fi readout by parsing `netsh` (simple and permission-tolerant; localised Windows prints translated labels, so match by position or prefer the WLAN API in production):

```csharp
public static Dictionary<string, string> ReadWifiViaNetsh()
{
    var psi = new ProcessStartInfo("netsh", "wlan show interfaces")
    { RedirectStandardOutput = true, UseShellExecute = false, CreateNoWindow = true };
    using var p = Process.Start(psi)!;
    string output = p.StandardOutput.ReadToEnd();
    p.WaitForExit(3000);
    var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    foreach (var line in output.Split('\n'))
    {
        int i = line.IndexOf(" : ", StringComparison.Ordinal);
        if (i > 0) map[line[..i].Trim()] = line[(i + 3)..].Trim();
    }
    return map; // keys like "Signal", "Channel", "Radio type", "Receive rate (Mbps)" on English Windows
}
```

---

## Bufferbloat test (latency under load)

1. Measure idle RTT to the gateway and to a stable internet host for 10 s.
2. Start a **download load** (several parallel HTTP GETs of a large file from a CDN you are allowed to use, for example your own bucket) for 15 s while pinging; then an **upload load** (POST to your own endpoint) for 15 s.
3. Grade the RTT increase (table above). Show download and upload separately: upload bloat is common on cable and DSL.
4. Advice by grade: A/A+ nothing to do; B–F "enable SQM / Smart Queue / QoS on your router (fq_codel or CAKE), or set it to ~90 % of your line speed". Name router families that offer it (OpenWrt SQM, many gaming routers) without promising brand behaviour.

**Cost and consent:** a load test uses tens to hundreds of MB. Ask first, show the amount, never run it automatically on metered connections (`NetworkInformation.GetInternetConnectionProfile().GetConnectionCost()` tells you if the connection is metered on Windows).

---

## Network "optimisers": what is real

| Feature people ask for | Real? | Honest version |
|---|---|---|
| "Lower ping" by registry tweaks (Nagle, `TcpAckFrequency`, `TCPNoDelay`) | For **UDP** games: no. For TCP-heavy older games: tiny, sometimes | Do not ship as a "booster"; explain |
| Disabling Windows Update delivery optimisation / pausing uploads during games | Yes if uploads were saturating the link | Per-game profile: pause your own sync client; show background upload rate |
| DNS changer for "lower ping" | No effect on in-game latency (DNS is only used at connect) | Offer only as "faster lookups", if at all |
| Switching Wi-Fi band/channel | Often yes | Show signal, channel congestion, advise 5/6 GHz |
| QoS/DSCP marking on the PC | Ignored on the internet; useful only if the router honours it | Explain; do not promise |
| Paid "game VPN / route optimiser" | Sometimes helps a bad ISP route; often adds latency | Out of scope for a utility; never bundle |
| Throttling other apps' bandwidth | Possible with Windows QoS policies (admin) | Only for the user's own apps, opt-in, reversible |
| "Lag switch" / packet delay | Cheating | **Never** |

See [[Performance Tweaks - Real vs Placebo]] for the A/B proof harness and the same honesty rules.

---

## UI and overlay

- **Badge**: one small chip in the overlay corner: `42 ms · ±3 · 0 %` with colour states (green < 60 ms and < 1 % loss, amber < 120 ms or < 3 %, red above). Colour is never the only signal: add an icon or text ([[Accessibility for Desktop Apps]]).
- **Graph**: 60 s sparkline with lost probes as gaps (not zeros) and spikes marked; 10 min history in the main window ([[Data Visualisation and Chart Design]]).
- **Diagnosis card**: one sentence that compares gateway vs internet vs server: "Your router itself is slow to answer (Wi-Fi). Try Ethernet or move closer." Keep the rules simple and shown.
- **What is measured** label: "Ping to 203.0.113.10 (game server, found via Windows connection table)" or "Ping to Frankfurt reference host (game server blocks ping)".

## What great looks like (acceptance bar)
- [ ] Shows median, p95, jitter and loss over clear windows, with lost probes as gaps.
- [ ] Always says **what** it pings and **how** the target was found.
- [ ] Gateway/ISP/server split gives a plain-language diagnosis.
- [ ] Uses no drivers, no packet capture, no handles to the game process beyond the documented query gate.
- [ ] Probe rate ≤ 1/s per target by default; load tests only with consent and a data estimate.
- [ ] Handles IPv6, VPNs (shows the tunnel adapter), multiple adapters and metered connections.
- [ ] CPU use under 0.5 % while monitoring.

---

## Worked example: competitive-game ping overlay in a tray utility

Goal: when a profiled game starts, show a ping badge in the overlay and keep a session report.

1. **Detect the game** with the existing watcher ([[Game Detection and Per-Game Profiles]]); get its PID.
2. **Find the target:** after 20 s (lobby → match), ask the elevated helper (`UdpPeerWatcher`) for the busiest UDP peer; if the helper is not installed, use `TcpTable.GetEstablishedForPid` and pick the most recent non-CDN TCP remote; if neither works, fall back to the profile's chosen **region reference host**.
3. **Probe:** `PingMonitor` at 1 Hz. If 5 of the first 5 ICMP probes are lost, switch to `TcpProbe` if a TCP port is known, else to the region host, and update the "what is measured" label.
4. **Also probe the gateway** at 1 Hz. Diagnosis rules:

| Gateway p95 | Target p95 vs baseline | Message |
|---|---|---|
| > 20 ms or loss > 1 % | any | "Local network problem (often Wi-Fi). Try Ethernet or 5 GHz." |
| ≤ 20 ms | +50 ms during spikes, spikes correlate with your upload | "Your upload is filling the line. Pause uploads or enable router QoS/SQM." |
| ≤ 20 ms | high but stable | "The route or distance to this server is long. Try a nearer region." |
| ≤ 20 ms | loss only at target | "Loss starts beyond your network (ISP or server)." |

5. **Overlay** reads `PingStats` every second and redraws only when the text changes.
6. **Session report** on game exit: median/p95/loss/spikes, worst minute, diagnosis, stored in the profile's history (JSON, last 50 sessions) and exportable as text for support tickets or Discord.

Not run — check before use. Wiring sketch:

```csharp
public sealed class NetworkModule : IProfileModule
{
    private PingMonitor? _target, _gateway;

    public async Task OnGameStartedAsync(GameSession game, CancellationToken ct)
    {
        await Task.Delay(TimeSpan.FromSeconds(20), ct);
        IPAddress target = await TargetResolver.ResolveAsync(game.Pid, game.Profile.RegionHost, ct);
        _target = new PingMonitor(target);
        _gateway = new PingMonitor(GatewayFinder.Default() ?? IPAddress.Parse("192.168.1.1"));
        _target.Start();
        _gateway.Start();
        Overlay.Bind(() => Format(_target.GetStats()));
    }

    public async Task OnGameExitedAsync(GameSession game)
    {
        if (_target is null || _gateway is null) return;
        var report = SessionReport.Build(_target.GetStats(), _gateway.GetStats());
        await ProfileHistory.AppendAsync(game.Profile.Id, report);
        await _target.DisposeAsync();
        await _gateway.DisposeAsync();
        Overlay.Unbind();
    }

    private static string Format(PingStats s) =>
        s.Median is null ? "no reply" : $"{s.Median:0} ms · ±{s.Jitter:0} · {s.LossPct:0.#} %";
}
```

## Second worked example: connection-quality indicator inside a Roblox experience

Different project type: a Roblox game developer wants players to see their connection quality and wants server-side data to spot regions with bad experiences. Roblox handles the transport, so the developer reads Roblox's own measurements.

1. **Client indicator:** `Player:GetNetworkPing()` returns the player's network latency in **seconds** (Roblox documents it as isolated network latency; whether it is one-way or round-trip is **unverified** — label it "ping" and compare only with itself).

Not run — check before use. LocalScript in `StarterPlayerScripts`:

```lua
--!strict
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local player = Players.LocalPlayer
local gui = player:WaitForChild("PlayerGui"):WaitForChild("ConnectionHud") :: ScreenGui
local label = gui:WaitForChild("PingLabel") :: TextLabel

local samples: {number} = {}
local MAX = 30
local elapsed = 0

local function median(list: {number}): number
	local copy = table.clone(list)
	table.sort(copy)
	return copy[math.max(1, math.ceil(#copy / 2))]
end

RunService.Heartbeat:Connect(function(dt)
	elapsed += dt
	if elapsed < 1 then return end
	elapsed = 0
	local ms = player:GetNetworkPing() * 1000
	table.insert(samples, ms)
	if #samples > MAX then table.remove(samples, 1) end

	local med = median(samples)
	local jitter = 0
	for i = 2, #samples do jitter += math.abs(samples[i] - samples[i - 1]) end
	jitter = if #samples > 1 then jitter / (#samples - 1) else 0

	label.Text = string.format("%d ms  ±%d", math.round(med), math.round(jitter))
	label.TextColor3 = if med < 80 then Color3.fromRGB(90, 200, 120)
		elseif med < 160 then Color3.fromRGB(240, 190, 70)
		else Color3.fromRGB(235, 90, 90)
end)
```

2. **Server analytics:** the server can call `player:GetNetworkPing()` for each player too (server-side value, no remote needed). Every 60 s, aggregate median ping per server and send a custom event with Roblox's analytics service, or record it to a MemoryStore sorted map keyed by server region for live-ops dashboards ([[Open Cloud and External Tools for Roblox]]). Never trust a client-reported ping for gameplay decisions.
3. **Use it in design:** raise lag-compensation tolerance for melee hits when ping is high, and show "High ping: actions may feel delayed" rather than silently failing ([[Combat, Hitboxes and Server Authority]]).
4. **Do not** build "ping spoofing" or lag-switch detection that kicks players on a single spike; use sustained medians and warn first.

---

## Common AI mistakes on game network tools

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Reading the game's ping value from memory or by hooking its network calls | Memory reading/injection: anti-cheat ban risk | OS tables, ETW, own probes |
| Using `GetExtendedUdpTable` to find the UDP server | It has no remote addresses | ETW kernel network events (admin) or fall back to region hosts |
| Treating ICMP timeouts from a game server as packet loss | Many servers block ICMP | Detect "never answers", switch method, label it |
| Calling mid-route ICMP loss "your ISP is dropping packets" | Routers rate-limit ICMP replies | Only loss that persists to the last hop counts |
| Averaging RTT including lost probes as 0 or 1000 | Distorts every number | Exclude losses from RTT stats; count them separately |
| 10+ pings per second "for accuracy" | Rude, rate-limited, can look like a flood | 1 Hz; longer windows for accuracy |
| Shipping Npcap/WinDivert for "deep analysis" | Driver install, looks like cheat tooling | Not in a gaming utility |
| Selling registry "ping boosters" | Placebo for UDP games | Honest diagnosis + router SQM advice |
| Running a bandwidth test automatically | Burns metered data, ruins the user's game | Consent, data estimate, metered check |

## Pitfalls
- **VPN and virtual adapters.** Gateway detection picks the VPN or Hyper-V switch. Fix: choose the interface with the default route that has traffic; show which one.
- **IPv6 only paths.** Probing IPv4 when the game uses IPv6. Fix: probe the address family the game is using.
- **Clock and timer resolution.** `DateTime.Now` differences are too coarse. Fix: `Stopwatch.GetTimestamp()`.
- **Elevated helper sprawl.** An always-on admin ETW session. Fix: start on game start, stop on exit; or skip UDP discovery if the user declines elevation.
- **CDN/anti-cheat connections** mistaken for the game server. Fix: prefer the busiest **UDP** peer during a match; let users pin the target.
- **Localised `netsh` output.** Fix: WLAN API in production.

## Checklist
- [ ] Target discovery documented in the UI; user can override.
- [ ] Median, p95, jitter, loss, bursts, spikes computed over defined windows.
- [ ] Gateway and target probed; plain-language diagnosis.
- [ ] No drivers, no packet capture, process access limited to the query gate.
- [ ] Load test opt-in with metered check.
- [ ] IPv4 and IPv6 tested; VPN tested; Wi-Fi and Ethernet tested.
- [ ] Session reports exportable without personal data beyond the user's own IPs (warn before sharing).

## Quick reference

| Task | API / command |
|---|---|
| ICMP ping | `Ping.SendPingAsync(addr, timeout, buffer, options, ct)` |
| Hop discovery | `new PingOptions(ttl, true)` + `IPStatus.TtlExpired` |
| TCP connections by PID | `GetExtendedTcpTable(..., TCP_TABLE_OWNER_PID_ALL)` |
| UDP peers by PID | ETW kernel `NetworkTCPIP` (admin) |
| Gateway | `NetworkInterface...GetIPProperties().GatewayAddresses` |
| Metered connection | `NetworkInformation.GetInternetConnectionProfile().GetConnectionCost()` |
| Wi-Fi quick look | `netsh wlan show interfaces` |
| Manual check for users | `netstat -ano`, Resource Monitor → Network |

## FAQ
**Can I show the exact same ping number as the game's scoreboard?** No. Games measure at the application layer (including server tick and processing); your probe measures the network. Expect your number to be a little lower, and say so.

**Is the ETW approach safe with anti-cheat?** It reads OS telemetry, not the game, and needs no driver. It still needs admin; keep it in an optional helper and document it on your "what we touch" page ([[Anti-Cheat Compatibility Checklist]]).

**Why do some servers never answer ping?** Their firewalls drop ICMP to reduce attack surface. Use TCP probes or region references.

**Can my tool pick the best server for the game?** Only by advising the user which region to select in the game's own menu. Do not redirect or block game traffic.

**How do I test packet loss handling?** Windows has no built-in network impairment tool. Use a Linux box with `tc netem` as the gateway in a test lab, or the free clumsy tool on a test PC (never alongside an online game with anti-cheat).

**Does Wi-Fi 6E/7 fix jitter?** Often reduces it thanks to cleaner 6 GHz channels, but walls and distance still matter; measure.

## Unverified / changes fast
- TraceEvent kernel parser field names and multi-session support on current Windows 11 builds.
- Valve SDR relay-list Web API name and parameters.
- Wi-Fi API location-permission requirement on Windows 11 24H2+.
- `Ping.SendPingAsync` overload availability by .NET version (believed .NET 7+).
- Roblox `GetNetworkPing` semantics (one-way vs round-trip).
- Bufferbloat grade thresholds (common practice, not a standard).

## Real-world references
- Tools to study: WinMTR, PingPlotter (commercial), the Waveform bufferbloat test, OpenWrt SQM docs (fq_codel/CAKE). Microsoft TraceEvent library (MIT). See [[Reference Repos - Gaming Utilities and Hardware Tools]].
- Docs: `GetExtendedTcpTable` and `MIB_TCPROW_OWNER_PID` on Microsoft Learn; `System.Net.NetworkInformation.Ping`; Roblox `Player:GetNetworkPing` on create.roblox.com. See [[Official Documentation Directory]].

## Sources
- Microsoft Learn, `GetExtendedTcpTable` (iphlpapi) and `Ping.SendPingAsync` reference (from memory; signatures not re-fetched this session).
- RFC 3550 section 6.4.1 (interarrival jitter formula) (from memory).
- Roblox Creator Docs, `Player:GetNetworkPing` (from memory; not re-fetched).
- No web pages were fetched specifically for this note; facts that change are listed under "Unverified / changes fast" (2026-12-01).

## Related
- [[Gaming Utility Apps MOC]] · [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Game Detection and Per-Game Profiles]]
- [[Performance Tweaks - Real vs Placebo]] · [[Anti-Cheat Compatibility Checklist]] · [[Project Walkthrough - Gaming Tray Utility]]
- [[FPS Counter and Frametime Capture with PresentMon]] · [[GPU Telemetry - Temps, Clocks and Power]] · [[Multiplayer Netcode]]
- [[Game Server Admin Panels and Dedicated Server Tools Build Guide]] · [[Combat, Hitboxes and Server Authority]]
