---
created: 2026-12-01
updated: 2026-12-01
tags: [security, privacy, dns, doh, ad-blocking, tracker-blocking, vpnservice, network-extension, declarativenetrequest]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to build a DNS-level tracker and ad blocker on each platform: local DNS proxy on Windows/macOS/Linux, Android VpnService DNS interception, iOS NEDNSSettingsManager vs packet tunnel vs Safari content blockers, MV3 declarativeNetRequest extensions and self-hosted resolvers (AdGuard Home 1.0, Pi-hole 6.6), blocklist formats and licences, matching, response types, DoH/DoT upstreams, browser DoH bypass and canary domains, store policies, with a tested C# DNS proxy and a TypeScript MV3 rule updater."
use-when: ["building a privacy app that blocks trackers, ads or malware domains by DNS", "adding a DNS filter or parental-control blocklist to a desktop, mobile or router product", "writing a Chrome/Edge/Firefox MV3 extension that blocks tracker domains", "choosing between a local DNS proxy, a VPN-based filter and a hosted DoH resolver", "checking store rules before publishing an ad or tracker blocker"]
stack: [csharp, dotnet, dns, doh, kotlin, android, swift, ios, typescript, chrome-extension, adguard-home, pi-hole]
level: intermediate
verified: 2026-12-01
---

# DNS Tracker and Ad Blocker Build Guide

DNS filtering is the cheapest way to block trackers, ads, malware and adult content for a whole device: every app asks DNS where `tracker.example` lives, and the filter answers "nowhere". It cannot see full URLs, cannot remove ads served from the same domain as content, and can be bypassed by apps that bring their own resolver. Within those limits it is effective, battery-cheap and private, and it is a well-understood product category (Pi-hole, AdGuard Home, NextDNS, RethinkDNS, Blokada, 1Blocker, Lockdown).

> [!summary] TL;DR
> - **Pick the interception point per platform:** desktop = local DNS proxy on `127.0.0.1` and point the OS at it; Android = **VpnService** that routes only a fake DNS server address into a TUN interface; iOS = **NEDNSSettingsManager** pointing at a DoH/DoT resolver you run, or a local **NEPacketTunnelProvider**; browsers = **MV3 `declarativeNetRequest`** rules (30,000 static rules guaranteed, 30,000 dynamic, checked 2026-12-01); network-wide = self-hosted **AdGuard Home v1.0.0** (2026-11-19) or **Pi-hole v6.6** (2026-11-11).
> - **Match by domain suffix** on lower-cased, punycode names (`ads.example.com` blocks `x.ads.example.com`), with an allowlist that wins. Check **CNAME chains** too (CNAME cloaking hides trackers behind first-party subdomains).
> - **Answer blocked names with `0.0.0.0` / `::` (A/AAAA) or NXDOMAIN**, never with a server you run. Return quickly from cache; forward the rest over **DoH (RFC 8484)** or **DoT (RFC 7858)**.
> - **Bypass is the main failure:** browsers with built-in DoH, apps with hard-coded resolvers, iCloud Private Relay. Answer the canary domains (`use-application-dns.net` for Firefox, `mask.icloud.com` / `mask-h2.icloud.com` for Private Relay) with NXDOMAIN if you want them to use your resolver, and tell users.
> - **Lists have licences** (StevenBlack hosts: MIT; HaGeZi: GPL-3.0, checked 2026-12-01). Bundle or download according to the licence, credit authors, and always provide a "this broke a site" path (temporary pause, per-domain allow).
> - **Store rules matter:** Google Play's Device and Network Abuse policy restricts apps that block or interfere with ads in other apps (frame and scope carefully, many blockers ship outside Play); Apple requires VPN-type apps to use NetworkExtension and be published by an organisation (5.4). Check current wording before you build.

## Use this note when

- You are building a privacy, parental-control, security or "family safety" app that filters domains.
- You want a tracker or ad blocker as a browser extension.
- You are adding malware/phishing domain blocking to a desktop security tool or a router/NAS product.
- **Read instead:** a per-app network monitor or firewall → [[Other Security and Privacy App Ideas]] (network monitor section); browser extension architecture and store submission → [[Browser Extensions Build Guide]]; privacy-respecting analytics in your own web app → [[Web Analytics, Privacy and Cookie Consent]]; mobile background limits → [[Background Work on iOS and Android]].

## 1. How DNS filtering works

```mermaid
sequenceDiagram
    participant App
    participant Filter as Local filter (proxy / VPN / extension)
    participant Cache
    participant Up as Upstream resolver (DoH/DoT)
    App->>Filter: Query A tracker.example
    Filter->>Filter: Normalise name, check allowlist then blocklist
    alt blocked
        Filter-->>App: 0.0.0.0 (or NXDOMAIN), short TTL
    else cached
        Filter->>Cache: lookup (name, type)
        Cache-->>App: cached answer, remaining TTL
    else allowed
        Filter->>Up: forward over HTTPS / TLS
        Up-->>Filter: answer (+ CNAME chain)
        Filter->>Filter: check every CNAME target against blocklist
        Filter-->>App: answer or blocked response
    end
```

### What DNS blocking can and cannot do

| Can | Cannot |
|---|---|
| Block third-party tracker, ad and malware domains for every app | Block ads served from the same domain as content (YouTube video ads, first-party ad servers) |
| Work in apps and games, not just browsers | See paths or query strings (`example.com/ads/*`) |
| Save battery and data (requests never start) | Hide cosmetic gaps where ads were (needs a content blocker) |
| Log which apps contact which domains (privacy insight) | Stop apps that use their own DoH, hard-coded IPs, or proxies |
| Run on a router for the whole home | Filter encrypted SNI-less traffic by name (that needs a different layer) |

## 2. Interception options by platform

| Platform | Mechanism | Privileges | Pros | Cons |
|---|---|---|---|---|
| Windows | Local DNS proxy on `127.0.0.1:53` + set adapter DNS (`Set-DnsClientServerAddress`) or Windows 11 DoH settings | Admin to change adapter DNS | Simple; whole system | Some VPN clients override DNS; browsers' secure DNS bypass |
| Windows (advanced) | WFP callout or NRPT rules | Driver signing / admin | Hard to bypass | Kernel driver work, EV signing |
| macOS | `NEDNSProxyProvider` system extension, or a local proxy + `networksetup -setdnsservers` | System extension approval / admin | Proper API | Notarisation, entitlements |
| Linux | Local proxy + `systemd-resolved` `DNS=127.0.0.1`, or `/etc/resolv.conf` | Root | Easy | Many configurations |
| Android | `VpnService` with only a fake DNS address routed into the TUN | User consent dialog; one VPN at a time | No root; works on all apps that use system DNS | Conflicts with real VPNs; Android "Private DNS" (DoT) set by the user bypasses it |
| Android (alt) | Tell users to set **Private DNS** to your hosted DoT hostname | None | Zero battery cost on device | You run and pay for a resolver; you see users' queries |
| iOS / iPadOS | `NEDNSSettingsManager` (iOS 14+) installs DoH/DoT settings for your server | Network Extension entitlement | System-wide, battery cheap | Needs a hosted resolver; users can disable |
| iOS (alt) | `NEPacketTunnelProvider` handling DNS locally | Entitlement; counts as a VPN | On-device lists | Memory limits on the extension (**unverified**: about 50 MB), conflicts with real VPNs |
| iOS (alt) | `NEDNSProxyProvider` | Supervised devices only (**unverified** for current iOS) | Proper proxy | Not for consumer apps |
| Safari (iOS/macOS) | Content Blocker extension (JSON rules) | Safari extension | URL and cosmetic rules | Safari only; rule cap per extension (**unverified**: 150,000) |
| Chrome / Edge / Firefox | MV3 `declarativeNetRequest` | Extension permissions | Full URL matching, cosmetic via content scripts | Browser only; rule limits |
| Whole network | AdGuard Home / Pi-hole / router firmware | A box on the LAN | Every device including TVs and consoles | Setup friction; mobile devices leave home |

### Decision guide

| You want | Build |
|---|---|
| A desktop privacy app with a tray icon | Local DNS proxy + adapter DNS switch + per-app or per-domain logs |
| An Android tracker blocker with on-device lists | VpnService DNS-only tunnel (worked example concept in section 5) |
| An iPhone app | Hosted DoH resolver with per-user config + NEDNSSettingsManager, or a packet tunnel if lists must stay on device |
| A browser tracker blocker | MV3 extension with static rulesets + dynamic user rules (worked example 2) |
| Family-wide filtering | Package AdGuard Home or Pi-hole with your lists and UI, or a hosted resolver with profiles |
| Malware/phishing protection inside a security suite | DNS filter fed by a threat-intel list + the browser extension for URLs |

## 3. Blocklists: formats, sources, licences

| Format | Example line | Notes |
|---|---|---|
| Hosts file | `0.0.0.0 tracker.example` | Exact names only (no wildcard); huge lists; easy to parse |
| Domains-only | `tracker.example` | Usually means "this name and its subdomains" in DNS tools (check the list's README) |
| Adblock-style (DNS subset) | `\|\|tracker.example^` and `@@\|\|good.example^` | `@@` = exception; `$important`, `$client`, `$dnstype` modifiers in AdGuard syntax |
| Wildcard | `*.tracker.example` | Treat like suffix rule |
| Regex | `/^ad[0-9]+\./` | Expensive; cap the count |

| List family (checked 2026-12-01) | Licence | Notes |
|---|---|---|
| StevenBlack/hosts (release 3.16.134, 2026-11-30) | MIT | Unified hosts with optional extensions (fakenews, gambling, porn, social) |
| HaGeZi DNS blocklists (daily releases) | GPL-3.0 | Tiered lists (light → ultimate), threat intel, many formats |
| OISD | **unverified** licence | Popular "few false positives" list |
| AdGuard DNS filter | **unverified** licence (GPL-3.0 historically) | AdGuard syntax |
| EasyList / EasyPrivacy | Dual GPL-3.0 / CC BY-SA 3.0 (**unverified** current) | Browser syntax; only domain rules are usable for DNS |

Rules for using lists:

- Read each licence. GPL lists bundled inside a closed-source app may impose obligations on the list (not your code); many apps **download** lists at runtime and credit them instead. Get advice if unsure.
- Verify downloads: HTTPS, size cap, expected format, and (when the publisher provides it) a checksum or signature. A poisoned list can block banking sites or allow malware.
- Update daily or weekly with jitter; keep the last good list if an update fails.
- Merge lists, de-duplicate, then **apply the allowlist last**.

## 4. Matching, responses and caching

### Matching

1. Lower-case, strip a trailing dot, convert IDN to punycode (`IdnMapping.GetAscii` in .NET).
2. Walk suffixes: `a.b.tracker.example` → check `a.b.tracker.example`, `b.tracker.example`, `tracker.example`, `example`. Stop at the first allow or block hit (allow wins at the same or more specific level).
3. A `HashSet<string>` of 500k domains uses roughly 50–80 MB in .NET; a sorted array of reversed names with binary search, or a trie/DAFSA, cuts that a lot. For mobile, precompile lists into a compact binary at build/download time.
4. After forwarding, check **every CNAME target** in the answer. CNAME cloaking (`metrics.shop.example` → `shop.example.tracker-cdn.example`) is common.

### Response types

| Response | Effect | When |
|---|---|---|
| `0.0.0.0` for A, `::` for AAAA | Connection fails immediately on most OSes | Default for blocked names |
| NXDOMAIN (RCODE 3) | "Name does not exist"; some apps retry or fall back to other resolvers | Canary domains; some users prefer it |
| REFUSED (RCODE 5) | Client may try the next resolver (bypass) | Avoid |
| Your own block-page IP | Shows a page for HTTP; HTTPS breaks with certificate errors | Avoid (and it means running a server that sees traffic) |
| Empty NOERROR (NODATA) | For other record types (HTTPS/SVCB type 65, MX) of blocked names | Use for non-address types |

Always answer **type 65 (HTTPS)** and **AAAA** for blocked names too; otherwise clients connect over IPv6 or learn alternative endpoints.

### Caching

- Cache key: (name, type, class). TTL = min TTL in the answer, clamped to [30 s, 1 h].
- Cache negative answers (NXDOMAIN) for the SOA minimum, clamped.
- Blocked answers: TTL 60–300 s, so unblocking takes effect quickly.
- Never cache across users in a hosted resolver unless the answers are user-independent.

### Upstream

- DoH: `POST https://resolver/dns-query` with `content-type: application/dns-message`, body = the raw DNS query with **ID set to 0** (RFC 8484 recommends ID 0 for cache-friendliness); put the client's original ID back in the response.
- DoT: TLS to port 853, 2-byte length prefix per message.
- Offer a choice of upstreams (Cloudflare `1.1.1.1`, Quad9 `9.9.9.9`, Google `8.8.8.8`, your own) and say in the privacy policy who sees queries.
- **Bootstrap:** the DoH hostname itself must be resolved; use the provider's IP addresses with SNI/hostname, or a fixed bootstrap resolver.

## 5. Platform recipes

### Android VpnService (DNS-only tunnel)

The VPN does not route the internet; it claims a private address range and advertises a **fake DNS server address** inside it. Only packets to that address enter the TUN; everything else flows normally.

Not run — check before use.

```kotlin
// DnsVpnService.kt — skeleton: route only DNS to the TUN. Kotlin 2.x, minSdk 26.
class DnsVpnService : VpnService() {
    private var tun: ParcelFileDescriptor? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val builder = Builder()
            .setSession("Tracker blocker")
            .addAddress("10.111.222.1", 32)
            .addDnsServer("10.111.222.2")        // fake resolver the OS will use
            .addRoute("10.111.222.2", 32)         // only that address enters the TUN
            .setBlocking(true)
            .setMtu(1500)
        // IPv6: add a ULA address/DNS/route too, or AAAA lookups may bypass via the real resolver.
        builder.addDisallowedApplication(packageName) // our own upstream DoH traffic must not loop
        tun = builder.establish()
        Thread { loop(tun!!) }.start()
        return START_STICKY
    }

    private fun loop(fd: ParcelFileDescriptor) {
        val input = FileInputStream(fd.fileDescriptor)
        val output = FileOutputStream(fd.fileDescriptor)
        val packet = ByteArray(32767)
        while (true) {
            val n = input.read(packet)
            if (n <= 0) continue
            // 1. Parse IPv4/IPv6 + UDP headers; ignore non-UDP or port != 53.
            // 2. Hand the DNS payload to the same filter/cache/DoH code as the desktop proxy.
            // 3. Build a reply packet (swap addresses/ports, fix lengths and checksums) and write it.
            //    TCP DNS (large answers) needs a tiny TCP state machine or a truncation (TC) reply.
        }
    }
}
```

Use a **foreground service** with a persistent notification, handle `onRevoke()` (user turned it off, or another VPN started), and remember that Android's **Private DNS** setting (Settings → Network → Private DNS) takes precedence for apps using the system resolver; tell users to set it to "Automatic" or "Off" while your filter runs. Look at RethinkDNS, NetGuard and personalDNSfilter (open source; check licences) before writing packet code.

### iOS

- **Hosted resolver + NEDNSSettingsManager:** your app writes a `NEDNSOverHTTPSSettings(servers:)` with `serverURL = https://dns.yourapp.example/<user-token>`; the user enables it in Settings → General → VPN & Device Management → DNS. Lists live on your server, so you see queries: minimise logs, document retention.
- **Local packet tunnel:** same idea as Android but with `NEPacketTunnelProvider`. Watch the extension memory limit; precompile lists into a compact format.
- **Safari only:** a Content Blocker app extension with JSON rules gives URL-level and cosmetic blocking in Safari without any DNS work.

### Desktop

Run the proxy (section 6) as a service, then switch DNS per adapter and restore it on exit or crash (a "restore DNS" watchdog is essential; users lose internet if your proxy dies while DNS points at it). On Windows:

```powershell
# Not run — check before use. Point active adapters at the local proxy (admin), and restore DHCP later.
Get-NetAdapter | Where-Object Status -eq 'Up' | ForEach-Object {
  Set-DnsClientServerAddress -InterfaceIndex $_.ifIndex -ServerAddresses ('127.0.0.1','::1')
}
# Restore:
# Get-NetAdapter | Where-Object Status -eq 'Up' | ForEach-Object { Set-DnsClientServerAddress -InterfaceIndex $_.ifIndex -ResetServerAddresses }
```

## 6. Code: local DNS proxy with blocklist, cache and DoH upstream (C# / .NET 10)

Ran on 2026-12-01 (.NET SDK 10.0.404, Windows 11) on `127.0.0.1:25353` (port 5353 was refused on Windows: mDNS) with a hosts line, an adblock rule and an `@@` exception: suffix and allow-over-block matching behaved as expected; a blocked subdomain returned `0.0.0.0` with the client's id; AAAA returned `::`; the `use-application-dns.net` canary returned NXDOMAIN; `example.com` was forwarded over DoH to Cloudflare and answered, and a repeat query was answered too (cache path). CNAME checks, TCP and malformed packets were not exercised.

```csharp
// DnsProxy.cs — net10.0, BCL only. UDP listener, suffix blocklist, small cache, DoH upstream.
using System.Buffers.Binary;
using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Sockets;

public sealed class Blocklist
{
    private readonly HashSet<string> _block = new(StringComparer.Ordinal);
    private readonly HashSet<string> _allow = new(StringComparer.Ordinal);
    private static readonly IdnMapping Idn = new();

    public int Count => _block.Count;

    /// Accepts hosts lines, plain domains and the DNS subset of adblock syntax.
    public void AddLines(IEnumerable<string> lines)
    {
        foreach (var raw in lines)
        {
            var line = raw.Trim();
            if (line.Length == 0 || line[0] is '#' or '!') continue;
            bool allow = false;
            if (line.StartsWith("@@||")) { allow = true; line = line[4..]; }
            else if (line.StartsWith("||")) line = line[2..];
            else
            {
                var parts = line.Split((char[])[' ', '\t'], StringSplitOptions.RemoveEmptyEntries);
                if (parts.Length >= 2 && (parts[0] == "0.0.0.0" || parts[0] == "127.0.0.1" || parts[0] == "::")) line = parts[1];
                else if (parts.Length != 1) continue;
            }
            int caret = line.IndexOfAny(['^', '$', '/']);
            if (caret >= 0) line = line[..caret];
            if (line.StartsWith("*.")) line = line[2..];
            var name = Normalise(line);
            if (name is null || name is "localhost" or "local" || !name.Contains('.')) continue;
            (allow ? _allow : _block).Add(name);
        }
    }

    public static string? Normalise(string name)
    {
        name = name.Trim().TrimEnd('.').ToLowerInvariant();
        if (name.Length == 0 || name.Length > 253) return null;
        try { return Idn.GetAscii(name); } catch (ArgumentException) { return null; }
    }

    /// Most specific match wins; allow beats block at the same level.
    public bool IsBlocked(string name)
    {
        var n = Normalise(name);
        if (n is null) return false;
        while (true)
        {
            if (_allow.Contains(n)) return false;
            if (_block.Contains(n)) return true;
            int dot = n.IndexOf('.');
            if (dot < 0) return false;
            n = n[(dot + 1)..];
        }
    }
}

public sealed class DnsProxy(Blocklist list, Uri dohEndpoint, IPEndPoint listen)
{
    private static readonly HashSet<string> NxCanaries =
        ["use-application-dns.net", "mask.icloud.com", "mask-h2.icloud.com"];
    private readonly HttpClient _http = new(new SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(5) })
    { DefaultRequestVersion = HttpVersion.Version20, Timeout = TimeSpan.FromSeconds(4) };
    private readonly ConcurrentDictionary<(string, ushort), (byte[] Answer, DateTime Expires)> _cache = new();

    public async Task RunAsync(CancellationToken ct)
    {
        using var udp = new UdpClient(listen);
        while (!ct.IsCancellationRequested)
        {
            var rx = await udp.ReceiveAsync(ct);
            _ = Task.Run(async () =>
            {
                try
                {
                    var reply = await HandleAsync(rx.Buffer, ct);
                    if (reply is not null) await udp.SendAsync(reply, rx.RemoteEndPoint, ct);
                }
                catch (Exception) { /* drop malformed or failed queries; count them in metrics */ }
            }, ct);
        }
    }

    public async Task<byte[]?> HandleAsync(byte[] q, CancellationToken ct)
    {
        if (q.Length < 12 || q.Length > 512) return null;
        ushort id = BinaryPrimitives.ReadUInt16BigEndian(q);
        ushort qdcount = BinaryPrimitives.ReadUInt16BigEndian(q.AsSpan(4));
        if ((q[2] & 0x80) != 0 || qdcount != 1) return null;           // must be a query with one question
        var (name, qtype, qEnd) = ReadQuestion(q);
        if (name is null) return null;

        if (NxCanaries.Contains(name)) return Reply(q, qEnd, rcode: 3, qtype, block: false);
        if (list.IsBlocked(name)) return Reply(q, qEnd, rcode: 0, qtype, block: true);

        if (_cache.TryGetValue((name, qtype), out var hit) && hit.Expires > DateTime.UtcNow)
        {
            var copy = (byte[])hit.Answer.Clone();
            BinaryPrimitives.WriteUInt16BigEndian(copy, id);
            return copy;
        }

        var upstreamQuery = (byte[])q.Clone();
        BinaryPrimitives.WriteUInt16BigEndian(upstreamQuery, 0);       // RFC 8484: id 0
        using var content = new ByteArrayContent(upstreamQuery);
        content.Headers.ContentType = new MediaTypeHeaderValue("application/dns-message");
        using var req = new HttpRequestMessage(HttpMethod.Post, dohEndpoint) { Content = content };
        req.Headers.Accept.ParseAdd("application/dns-message");
        using var resp = await _http.SendAsync(req, ct);
        resp.EnsureSuccessStatusCode();
        var answer = await resp.Content.ReadAsByteArrayAsync(ct);
        if (answer.Length < 12 || answer.Length > 65535) return null;
        // (Production: parse answer RRs, check each CNAME target with list.IsBlocked, use real min TTL.)
        _cache[(name, qtype)] = (answer, DateTime.UtcNow.AddSeconds(60));
        var outMsg = (byte[])answer.Clone();
        BinaryPrimitives.WriteUInt16BigEndian(outMsg, id);
        return outMsg;
    }

    private static (string? Name, ushort QType, int End) ReadQuestion(byte[] q)
    {
        int p = 12;
        var labels = new List<string>();
        int total = 0;
        while (true)
        {
            if (p >= q.Length) return (null, 0, 0);
            int len = q[p++];
            if (len == 0) break;
            if ((len & 0xC0) != 0 || len > 63 || p + len > q.Length) return (null, 0, 0);  // no compression in questions
            total += len + 1;
            if (total > 255) return (null, 0, 0);
            labels.Add(System.Text.Encoding.ASCII.GetString(q, p, len));
            p += len;
        }
        if (p + 4 > q.Length) return (null, 0, 0);
        ushort qtype = BinaryPrimitives.ReadUInt16BigEndian(q.AsSpan(p));
        return (Blocklist.Normalise(string.Join('.', labels)), qtype, p + 4);
    }

    /// Builds a response that echoes the question. For blocked A/AAAA adds one 0.0.0.0 / :: answer.
    private static byte[] Reply(byte[] q, int qEnd, int rcode, ushort qtype, bool block)
    {
        byte[] rdata = qtype switch { 1 => new byte[4], 28 => new byte[16], _ => [] };
        bool addAnswer = block && rdata.Length > 0;
        var r = new byte[qEnd + (addAnswer ? 12 + rdata.Length : 0)];
        Array.Copy(q, r, qEnd);
        r[2] = (byte)(0x80 | (q[2] & 0x01));          // QR=1, keep RD
        r[3] = (byte)(0x80 | (rcode & 0x0F));         // RA=1, RCODE
        BinaryPrimitives.WriteUInt16BigEndian(r.AsSpan(6), (ushort)(addAnswer ? 1 : 0)); // ANCOUNT
        BinaryPrimitives.WriteUInt16BigEndian(r.AsSpan(8), 0);                            // NSCOUNT
        BinaryPrimitives.WriteUInt16BigEndian(r.AsSpan(10), 0);                           // ARCOUNT (drops EDNS OPT)
        if (addAnswer)
        {
            int p = qEnd;
            r[p++] = 0xC0; r[p++] = 0x0C;                                  // pointer to question name
            BinaryPrimitives.WriteUInt16BigEndian(r.AsSpan(p), qtype); p += 2;
            BinaryPrimitives.WriteUInt16BigEndian(r.AsSpan(p), 1); p += 2; // class IN
            BinaryPrimitives.WriteUInt32BigEndian(r.AsSpan(p), 300); p += 4;
            BinaryPrimitives.WriteUInt16BigEndian(r.AsSpan(p), (ushort)rdata.Length); p += 2;
            rdata.CopyTo(r, p);
        }
        return r;
    }
}

// Program.cs usage:
// var list = new Blocklist(); list.AddLines(File.ReadLines("blocklist.txt"));
// var proxy = new DnsProxy(list, new Uri("https://cloudflare-dns.com/dns-query"), new IPEndPoint(IPAddress.Loopback, 53));
// await proxy.RunAsync(cts.Token);
```

Known gaps (fix before shipping): blocked replies drop the query's EDNS(0) OPT record (ARCOUNT is set to 0, which is valid but loses EDNS); no TCP listener (answers over 512 bytes from upstream are returned over UDP anyway, which some clients reject); no CNAME inspection; cache TTL fixed at 60 s; no rate limiting. Fuzz `HandleAsync` with random packets ([[Fuzzing the Vault Parser]]).

## What great looks like

- [ ] Interception method fits the platform and survives sleep, network changes and app restarts.
- [ ] DNS settings are restored automatically if the filter stops or crashes.
- [ ] Allowlist beats blocklist; per-domain "allow" and "pause for 5 minutes" are one tap away.
- [ ] A, AAAA and HTTPS (type 65) queries for blocked names all answered.
- [ ] CNAME targets checked against the list.
- [ ] Upstream over DoH/DoT with bootstrap IPs; upstream choice and privacy disclosed.
- [ ] Blocklists downloaded over HTTPS, size-capped, validated, licence-credited; last good copy kept.
- [ ] Canary domains handled deliberately, with an explanation in settings.
- [ ] Logs are local by default, short retention, and exportable/deletable.
- [ ] Memory budget measured on low-end devices with the largest supported list.
- [ ] Store policy and listing reviewed before submission.

## Worked example 1: desktop tracker blocker with a tray UI (Windows)

A tray app ([[Tray Utilities and Background Helpers Build Guide]]) runs the proxy above as a Windows service, and the tray process talks to it over a named pipe:

1. **Install:** service under `LocalService`, listening on `127.0.0.1:53` and `[::1]:53`. Installer switches adapters' DNS; uninstaller and a watchdog restore DHCP DNS.
2. **Lists:** ship a small built-in list (MIT-licensed hosts subset), download optional HaGeZi tiers on first run with credit and licence links; refresh every 24 h ± 2 h jitter; keep the last good version.
3. **UI:** blocked count today, top blocked domains, "pause 5 min / 1 h", per-domain allow, and a "Something broken?" button that shows the last 50 blocked queries with one-click allow.
4. **Edge cases:** detect another DNS-changing VPN and warn; detect Firefox/Chrome secure DNS (cannot read browser settings reliably, so explain in help); handle captive portals (if the network has no internet, allow everything for 2 minutes so the login page works).
5. **Tests:** unit tests for `Blocklist` (suffix match, allow-over-block, IDN, adblock syntax), a fake upstream (`HttpMessageHandler` stub) for `HandleAsync`, and an integration test sending real UDP packets to the proxy on a random port ([[Test Doubles Mocking and OS Seams]]).

## Worked example 2: MV3 browser extension that blocks tracker domains (TypeScript)

A privacy extension ships curated lists as **static rulesets** (built at package time; Chrome guarantees 30,000 enabled static rules per extension and allows more from a shared pool) and lets users add their own domains as **dynamic rules** (up to 30,000; 5,000 for "unsafe" rules such as redirects).

Static ruleset JSON (generated at build time from a domain list; `requestDomains` matches subdomains too, entries must be ASCII/punycode):

```json
[
  { "id": 1, "priority": 1,
    "action": { "type": "block" },
    "condition": { "requestDomains": ["tracker.example", "ads.example"],
                   "resourceTypes": ["script", "image", "xmlhttprequest", "sub_frame", "ping", "media", "websocket", "other"] } }
]
```

Not run — check before use.

```ts
// background.ts — MV3 service worker. User block/allow lists as dynamic rules.
// manifest.json needs "declarativeNetRequest" permission and "host_permissions" only if you
// use redirect/modifyHeaders; plain block rules need no host permissions.
const USER_BLOCK_ID = 1_000_000;   // dynamic rule ids must not collide with each other
const USER_ALLOW_ID = 1_000_001;
const ALL_TYPES: chrome.declarativeNetRequest.ResourceType[] = [
  "main_frame", "sub_frame", "stylesheet", "script", "image", "font", "object",
  "xmlhttprequest", "ping", "media", "websocket", "other",
] as chrome.declarativeNetRequest.ResourceType[];

function toAscii(domain: string): string | null {
  try {
    const d = domain.trim().toLowerCase().replace(/\.$/, "");
    if (!d || d.length > 253 || !d.includes(".")) return null;
    return new URL(`http://${d}`).hostname;           // punycode via the URL parser
  } catch { return null; }
}

export async function applyUserLists(block: string[], allow: string[]) {
  const b = [...new Set(block.map(toAscii).filter((d): d is string => !!d))];
  const a = [...new Set(allow.map(toAscii).filter((d): d is string => !!d))];
  const rules: chrome.declarativeNetRequest.Rule[] = [];
  if (b.length) rules.push({
    id: USER_BLOCK_ID, priority: 2,
    action: { type: "block" as chrome.declarativeNetRequest.RuleActionType },
    condition: { requestDomains: b, resourceTypes: ALL_TYPES.filter((t) => t !== "main_frame") },
  });
  if (a.length) rules.push({
    id: USER_ALLOW_ID, priority: 3,           // higher priority: allow wins over static and user blocks
    action: { type: "allow" as chrome.declarativeNetRequest.RuleActionType },
    condition: { requestDomains: a, resourceTypes: ALL_TYPES },
  });
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [USER_BLOCK_ID, USER_ALLOW_ID],
    addRules: rules,
  });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Only accept messages from our own extension pages (options/popup), never content scripts.
  if (sender.id !== chrome.runtime.id || sender.tab) return;
  if (msg?.type === "set-lists" && Array.isArray(msg.block) && Array.isArray(msg.allow)) {
    applyUserLists(msg.block.slice(0, 5000), msg.allow.slice(0, 5000))
      .then(() => sendResponse({ ok: true }))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true;   // async response
  }
});
```

Notes: `requestDomains` puts many domains into one rule, so the dynamic-rule count stays low. Show users how many requests were blocked with `declarativeNetRequest.getMatchedRules` (needs the `declarativeNetRequestFeedback` permission and is rate-limited; **unverified** current limits) or the action badge counter (`setExtensionActionOptions({ displayActionCountAsBadgeText: true })`). Test it with [[Browser Extension End-to-End Testing]]; publish with [[Browser Extensions Build Guide]]. Firefox supports DNR too, but also still allows blocking `webRequest`.

## Store and legal notes (not legal advice)

| Store / region | Check |
|---|---|
| Google Play | VpnService use must be declared and the VPN must be core functionality; the Device and Network Abuse policy prohibits apps that interfere with or block ads in other apps (**unverified** exact current wording; many ad blockers distribute via F-Droid or direct APK). Tracker/malware/parental framing must be honest |
| Apple App Store | 5.4: VPN apps must use NEVPNManager / NetworkExtension and be offered by an organisation (not an individual) developer account; must not sell or disclose user data; Network Extension entitlement required |
| Chrome Web Store / Edge / Firefox AMO | Single-purpose description, privacy policy if you send any data, no remote code; DNR rules updated via dynamic rules or extension updates |
| UK / EU | Hosted resolvers process personal data (IP + domains): GDPR/UK GDPR lawful basis, retention, processor terms with your upstream. EU ePrivacy rules on device access apply to extensions too |
| US | No federal general privacy law; state laws (for example California CCPA/CPRA) apply to hosted resolvers at scale; COPPA if marketed to children (parental control) |
| Everywhere | Some countries restrict VPN apps or require registration; check before listing in those stores |

See [[Platform Policies and Guidelines Directory]], [[Selling a Security App]] and [[GDPR and Data Protection for Small Apps]].

## Common AI mistakes

| AI-generated mistake | Why it is wrong | Fix |
|---|---|---|
| Answers blocked names only for type A | AAAA and HTTPS records leak through | Answer A, AAAA, HTTPS; NODATA for others |
| Exact-match lookups only | `x.tracker.example` gets through | Suffix walk |
| Forgets to restore DNS on exit | User loses internet when the app crashes | Watchdog + restore on stop/uninstall |
| Routes all traffic into the Android VPN | Battery drain, breaks networking, privacy questions | Route only the fake DNS address |
| Sends upstream queries through the VPN itself | Infinite loop | `addDisallowedApplication(packageName)` or `protect(socket)` |
| Uses REFUSED for blocks | Clients fall back to other resolvers | 0.0.0.0/:: or NXDOMAIN |
| Treats `requestDomains` as exact | Subdomains also match (fine) but the AI adds `*.` entries that fail validation | Plain domains only, punycode |
| Bundles a GPL list without checking | Licence obligations for the list | Read licences; download at runtime with credit |
| Logs every query to a server "for analytics" | Turns a privacy tool into a tracker | Local logs only, opt-in diagnostics |
| No captive-portal handling | Hotel/airport Wi-Fi logins fail | Temporary bypass when connectivity check fails |

## FAQ

**Does DNS blocking stop YouTube ads?** No. They come from the same domains as videos. Say so in your listing.

**Why do some apps break?** They depend on a tracker or analytics domain (login flows via marketing redirect domains, payment fraud scripts). Provide allowlisting and a curated "known breakages" allowlist.

**Should I run my own resolver?** Only if you need it (iOS without a tunnel, family profiles across devices). It costs money, and you become responsible for users' DNS logs.

**What about DNS over HTTPS in browsers?** Chrome upgrades to DoH only when the system resolver is a known DoH-capable provider, so a local proxy at `127.0.0.1` is usually respected. Firefox's default-on DoH (in some regions) checks the `use-application-dns.net` canary. Explain the setting to users rather than fighting it.

**IPv6?** Configure the proxy on `::1` and answer AAAA; on Android add an IPv6 route for your fake resolver, or AAAA lookups may use the carrier resolver.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Huge lists exhaust memory on old phones | Compact binary trie/DAFSA, tiered lists, measure |
| Upstream outage = no internet | Multiple upstreams with failover; short timeouts |
| Captive portals blocked | Bypass when the OS connectivity check fails |
| Corporate VPNs need split DNS | Detect VPN interfaces; forward internal zones to the VPN's DNS |
| List update blocks a bank | Allowlist shipped with known-critical domains; quick "allow" flow |
| Clock skew breaks DoH TLS | Report clearly; fall back to plain DNS only if the user agrees |
| Battery complaints on Android | DNS-only routing, no wake locks, cache aggressively |

## Unverified / changes fast

- Chrome DNR limits read from the API reference on 2026-12-01 (30,000 guaranteed static, 30,000 dynamic, 5,000 unsafe dynamic, 5,000 session, 1,000 regex, 50 enabled / 100 total static rulesets).
- AdGuard Home v1.0.0 (2026-11-19), Pi-hole v6.6 (2026-11-11), StevenBlack hosts 3.16.134 and HaGeZi daily release and licences read from GitHub on 2026-12-01.
- Google Play VPN and ad-interference wording; Apple 5.4 wording; iOS extension memory limits; NEDNSProxyProvider supervised-only status; Safari content blocker rule cap; `getMatchedRules` quotas; OISD, AdGuard and EasyList licences.
- Kotlin and TypeScript code not run; PowerShell snippet not run.

## Real-world references

- Open-source privacy and security apps (RethinkDNS, NetGuard, Pi-hole, AdGuard Home; check licences): [[Reference Repos - Security and Password Apps]] and [[Reference Repos - Mobile Apps]].
- RFC 1035, 8484 (DoH), 7858 (DoT), 9460 (SVCB/HTTPS): [[Standards, RFCs and Specs Every App Developer Meets]].
- Store rules: [[Platform Policies and Guidelines Directory]].

## Sources

- Chrome `declarativeNetRequest` API reference (limits, `requestDomains`, resource types): https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest — checked 2026-12-01.
- AdGuard Home releases: https://github.com/AdguardTeam/AdGuardHome/releases — v1.0.0 checked 2026-12-01.
- Pi-hole releases: https://github.com/pi-hole/pi-hole/releases — v6.6 checked 2026-12-01.
- StevenBlack/hosts (MIT) and hagezi/dns-blocklists (GPL-3.0): GitHub repository metadata — checked 2026-12-01.
- RFC 8484 DNS Queries over HTTPS: https://www.rfc-editor.org/rfc/rfc8484 — not re-fetched.
- Mozilla canary domain `use-application-dns.net`: https://support.mozilla.org/kb/canary-domain-use-application-dnsnet — not re-fetched.
- Apple iCloud Private Relay network guidance (mask.icloud.com): https://developer.apple.com/support/prepare-your-network-for-icloud-private-relay/ — not re-fetched.
- Android `VpnService`: https://developer.android.com/reference/android/net/VpnService — not re-fetched.

## Related

- Added 2026-12-01: [[Parental Control App Build Guide]] (uses this note's filter engine for family web filtering)
- [[Other Security and Privacy App Ideas]] — network monitor and other privacy tools
- [[Browser Extensions Build Guide]] · [[Browser Extension Autofill and Pitfalls]] (secure-by-default extension rules) · [[Browser Extension End-to-End Testing]]
- [[Mobile and macOS Client Hardening]] · [[Background Work on iOS and Android]]
- [[Tray Utilities and Background Helpers Build Guide]]
- [[Selling a Security App]] · [[GDPR and Data Protection for Small Apps]]
- [[Security Apps MOC]]
