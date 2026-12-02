---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, security, privacy, app-ideas]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "Security and privacy apps a small team can build on one shared encrypted-vault core — 2FA authenticator, encrypted notes, an age-style chunked file encryptor (C# code), shredder (SSD caveats), privacy cleaner, network monitor (C# code), VPN helpers, breach monitor, one-time secret links, SSH-key and encrypted-folder tools — with build steps, reuse and traps."
use-when: ["choosing a security or privacy app to build or sell", "building an authenticator, encrypted notes or file encryption app", "encrypting large files safely with a chunked AEAD format", "checking whether a shredder, cleaner or VPN idea is honest and legal", "listing per-process network connections on Windows"]
stack: [csharp, dotnet, windows, nsec, age]
level: intermediate
---

# Other Security and Privacy App Ideas

Security and privacy apps that share one core: KDF, AEAD, an encrypted vault file, clipboard clearing, auto-lock and Windows Hello. Build that core once (for whichever app you start with: an authenticator, a file encryptor, an encrypted journal or a password manager) and every other idea here reuses it. Each idea lists what you can reuse and the main trap.

> [!summary] TL;DR
> - Cheapest starting points: **2FA authenticator** (TOTP + vault format + QR import, ~70% reuse, estimate) and **file encryptor** (Argon2id/X25519 header + age-style 64 KiB STREAM chunks with a last-chunk flag).
> - **Encrypted notes**: vault key + per-note keys, encrypted titles, in-memory search index only, clear editor undo/IME caches on lock.
> - **Shredders can't promise deletion on SSDs** (NIST SP 800-88 Rev. 2, Sept 2025, points to device sanitise / crypto-erase). Sell "encrypt first, then deleting the key is the shred".
> - VPNs bring store declarations, legal risk and abuse handling; prefer "bring your own server" tools (WireGuard config manager, DNS blocker).
> - Every idea reuses the same "SecureCore" module: KDF, AEAD, chunked format, clipboard clear, auto-lock, Windows Hello.

## Use this note when

- You are picking a security or privacy app to build, or a second product that reuses the core of your first one.
- You're building one of the ideas below and need the build steps and traps.

Read instead:
- Key hierarchy for any app unlocked by a password (shown on a password manager): [[Password Manager Architecture]].
- Shared building blocks: [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] (the encrypted vault file) and [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- The authenticator in full: [[TOTP Authenticator Build Guide]].
- Breach monitoring in full: [[Breach Checking with HIBP k-Anonymity]].
- Sharing features (secret links, shared notes): [[Secure Sharing and Emergency Access]].
- Idea validation in general: [[App Idea Evaluator]].

## Idea table

| App | Reuse from the shared core | Effort | Main trap | Sell-ability (impression) |
|---|---|---|---|---|
| **2FA authenticator** | Vault format, clipboard clear, auto-lock, sync | Low-Med | Losing seeds = locked out of accounts, so encrypted export/backup is a must | High: good Windows desktop authenticators are rare |
| **Encrypted notes / journal** | Envelope encryption, auto-lock, search | Low | A search index leaking plaintext; attachments | Medium |
| **File encryptor** | Argon2id + chunked AEAD, file format | Low | Large files (stream!), the original plaintext left on disk | Medium |
| **Secure file shredder** | — | Low | SSDs make it mostly a lie (see below) | Low (trust issues) |
| **Privacy cleaner** | Settings UI, scheduling | Med | Breaking users' browsers and apps; overclaiming | Medium, crowded |
| **Network monitor** | — | Med-High | Needs admin/drivers; privacy of captured data | Medium |
| **VPN-like tools** | Key exchange code | High | Legal + store rules; trust | Hard |
| Breach/identity monitor | HIBP k-anonymity code | Low | The HIBP email API needs a paid key + server | Medium |
| One-time secret sharing links | AEAD; key in the URL fragment | Low | The server must never see the key; expiry | Low-Med |
| SSH key manager / agent | Vault, Hello unlock, auto-lock | Med | Windows OpenSSH agent named-pipe protocol; key formats | Medium (developers) |
| Encrypted folder ("crypto-shred" vault) | File encryptor + per-file keys | Med | Explorer integration, sync of many small files | Medium |
| Password manager | Vault format, clipboard clear, auto-lock, breach check | High | Autofill attack surface, import formats, a crowded market | Medium-hard ([[Password Manager Architecture]], [[Password Manager Teardowns]]) |
| Secure clipboard manager | Clipboard exclusion code | Low-Med | Must itself respect exclusion formats; history encryption | Medium ([[Secure Clipboard and Auto-Clear]]) |
| Personal privacy dashboard (Windows settings audit) | Dashboard UI pattern | Low-Med | Overclaiming; breaking settings | Medium |

### Build steps for the top three (Windows)

| Step | Authenticator | Encrypted notes | File encryptor |
|---|---|---|---|
| 1 | Reuse PMV v1 with an "authenticator" schema | Reuse PMV v1; body = notes index; per-note blobs | CLI first: `encrypt`/`decrypt` with a passphrase |
| 2 | HOTP/TOTP core + RFC vectors | Markdown editor with undo cleared on lock | Chunked format below + truncation tests |
| 3 | otpauth parser + screen-QR scan | In-memory search index built on unlock | X25519 recipients (public-key encryption) |
| 4 | Google migration import with preview | Attachments via chunked format | Explorer "Send to" / context menu |
| 5 | Tray quick-copy + Hello lock | Hello quick unlock + auto-lock | age interop (`age` CLI round-trip tests) |
| 6 | Encrypted export + plaintext export warning | Export to Markdown folder (warning) | Delete-original option with SSD warning |
| Ship gate | Vectors, fuzzed parsers, restore from export | Lock clears every cache | 10 GB streaming test, flat memory |

### Decision guide

```mermaid
flowchart TD
    A{Want recurring revenue without running servers?} -->|Yes| B[Authenticator or encrypted notes - sync via user's cloud folder]
    A -->|Server OK| C[Breach monitor / secret-sharing links]
    B --> D{Already have an encrypted vault core and TOTP code?}
    D -->|Yes| E[Ship authenticator first - ~70% code reuse, estimate]
    D -->|No| F[File encryptor first - smallest scope, reusable streaming format]
    C --> G[Budget for ops + privacy policy + CRA reporting]
```

## 1. 2FA authenticator

What users expect (from Ente Auth, 2FAS, Aegis, Authy):
- QR scan (camera on mobile, **screen-capture QR on desktop**), manual entry, `otpauth://` import, and bulk import from other apps (Google Authenticator `otpauth-migration://`).
- **E2E-encrypted sync/backup.** Ente Auth is open source (MIT client) and works offline without an account. It says its crypto was externally audited; the auditor wasn't named in what I saw.
- An encrypted export file, plus a plaintext export with a warning.
- App lock (PIN/biometric), codes hidden until tapped, search, an icon per issuer, a next-code preview.
- The lesson from Authy: never make sync depend on a phone number, and never lock users in (the Authy desktop shutdown stranded users).
- A differentiator for a Windows developer: a **good desktop authenticator** with a Windows Hello lock, tray quick-copy, and encrypted file sync through the user's own cloud.

Full build steps, RFC test vectors and parsers: [[TOTP Authenticator Build Guide]].

## 2. Encrypted notes / journal

- One vault key, per-note keys (makes sharing a single note possible later), and encrypted titles too.
- Search: decrypt into memory and search there. Don't write a plaintext index to disk. For thousands of notes, build the index in memory on unlock (a few hundred ms) and drop it on lock.
- Markdown editor, tags, attachments via the chunked format below.
- Auto-lock + Windows Hello from [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].
- Gotchas:
  - Editor controls cache text (undo stacks, spell-check services, the Windows text-input/IME history). Turn off cloud spell-check, and clear undo on lock.
  - Pasted images may be written to `%TEMP%` by the clipboard or the UI framework. Check this.

Storage layout that scales past one big JSON body:

```
notes.pmv            PMV v1 file; body = { notes: [{ id, titleCt, tags, modifiedAt, blobFile, noteKeyWrapped }] }
blobs/<id>.pmfe      each note's content, chunked format below, encrypted with that note's random key
```

- Titles are inside the encrypted body, so the folder listing reveals only random ids and sizes. Pad blob sizes to 4 KiB buckets if size leaks matter to your users.
- Saving one note rewrites one blob plus the small index, not everything. That keeps cloud sync fast.
- Per-note keys make "share this one note" possible later ([[Secure Sharing and Emergency Access]]).
- Search: on unlock, decrypt titles and (optionally) bodies into an in-memory inverted index; drop and wipe it on lock. Never write the index to disk.

## 3. File encryptor (age-style chunked format, BCL-only payload)

Format design, borrowing **age v1's** proven STREAM approach:
- a random file key wrapped in the header (age uses 16 bytes; the PMFE1 layout below uses 32 bytes, hence `wrapped_file_key(32+16)`),
- a 16-byte payload nonce,
- payload key = HKDF-SHA256(file key, salt = nonce, info = "payload"),
- 64 KiB chunks encrypted with ChaCha20-Poly1305,
- a 12-byte nonce = an 11-byte big-endian counter + 1 byte that is `0x01` for the last chunk and `0x00` otherwise.

This detects truncation, reordering and dropped chunks. The version below follows the same idea but is **not age-compatible** (different header). To interoperate, implement the age spec exactly, or call the `age` CLI.

```
"PMFE1\0\0\0" | salt(16) | m_kib u32 | t u32 | wrap_nonce(24) | wrapped_file_key(32+16) | payload_nonce(16) | chunks…
```

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Security.Cryptography;

/// Untested sketch built on verified BCL APIs (ChaCha20Poly1305, HKDF). Header wrapping uses PmvCrypto (NSec)
/// from the vault walkthrough. Chunk size 64 KiB like age.
public static class FileCrypt
{
    const int Chunk = 64 * 1024, Tag = 16;

    public static void EncryptPayload(Stream input, Stream output, ReadOnlySpan<byte> fileKey, ReadOnlySpan<byte> headerBytes)
    {
        var payloadNonce = RandomNumberGenerator.GetBytes(16);
        output.Write(payloadNonce);
        // Bind the header into the key so a modified header breaks every chunk.
        var info = new byte[13 + 32];
        "pmfe1-payload"u8.CopyTo(info); SHA256.HashData(headerBytes, info.AsSpan(13));
        var key = new byte[32];
        HKDF.DeriveKey(HashAlgorithmName.SHA256, fileKey, key, payloadNonce, info);
        using var aead = new ChaCha20Poly1305(key);
        CryptographicOperations.ZeroMemory(key);

        byte[] cur = new byte[Chunk], next = new byte[Chunk], ct = new byte[Chunk], tag = new byte[Tag];
        Span<byte> nonce = stackalloc byte[12];
        int n = ReadFull(input, cur); ulong counter = 0;
        while (true)
        {
            int m = n == Chunk ? ReadFull(input, next) : 0;
            bool last = m == 0;                                  // a full final chunk is allowed; empty only if file empty
            nonce.Clear();
            BinaryPrimitives.WriteUInt64BigEndian(nonce.Slice(3, 8), counter++);
            nonce[11] = last ? (byte)1 : (byte)0;
            aead.Encrypt(nonce, cur.AsSpan(0, n), ct.AsSpan(0, n), tag);
            output.Write(ct, 0, n); output.Write(tag);
            if (last) break;
            (cur, next) = (next, cur); n = m;
        }
        CryptographicOperations.ZeroMemory(cur); CryptographicOperations.ZeroMemory(next);
    }

    /// Writes plaintext to `output` as it goes - so write to a TEMP file and only rename it on success.
    public static void DecryptPayload(Stream input, Stream output, ReadOnlySpan<byte> fileKey, ReadOnlySpan<byte> headerBytes)
    {
        var payloadNonce = new byte[16];
        if (ReadFull(input, payloadNonce) != 16) throw new InvalidDataException("Truncated");
        var info = new byte[13 + 32];
        "pmfe1-payload"u8.CopyTo(info); SHA256.HashData(headerBytes, info.AsSpan(13));
        var key = new byte[32];
        HKDF.DeriveKey(HashAlgorithmName.SHA256, fileKey, key, payloadNonce, info);
        using var aead = new ChaCha20Poly1305(key);
        CryptographicOperations.ZeroMemory(key);

        byte[] cur = new byte[Chunk + Tag], next = new byte[Chunk + Tag], pt = new byte[Chunk];
        Span<byte> nonce = stackalloc byte[12];
        int n = ReadFull(input, cur); ulong counter = 0;
        if (n < Tag) throw new InvalidDataException("Truncated");
        while (true)
        {
            int m = n == Chunk + Tag ? ReadFull(input, next) : 0;
            bool last = m == 0;
            nonce.Clear();
            BinaryPrimitives.WriteUInt64BigEndian(nonce.Slice(3, 8), counter++);
            nonce[11] = last ? (byte)1 : (byte)0;
            int len = n - Tag;
            try { aead.Decrypt(nonce, cur.AsSpan(0, len), cur.AsSpan(len, Tag), pt.AsSpan(0, len)); }
            catch (AuthenticationTagMismatchException) { throw new InvalidDataException("Corrupted, tampered or truncated file"); }
            output.Write(pt, 0, len);
            if (last) break;
            if (m < Tag) throw new InvalidDataException("Truncated");
            (cur, next) = (next, cur); n = m;
        }
        CryptographicOperations.ZeroMemory(pt);
    }

    static int ReadFull(Stream s, byte[] buf) { int off = 0, r; while (off < buf.Length && (r = s.Read(buf, off, buf.Length - off)) > 0) off += r; return off; }
}
```

Why the "last" flag matters: if an attacker cuts the file at a chunk boundary, the new final chunk was encrypted with flag 0, so decrypting it with flag 1 fails, and truncation is detected. libsodium's `crypto_secretstream` gets the same effect with its `TAG_FINAL`. Its docs say a decryptor should treat a stream that ends without `FINAL` as incomplete.

Product features:
- Explorer right-click "Encrypt/Decrypt" (a shell extension, or simply "Send to").
- Encrypt to a public key (X25519 / `crypto_box_seal`-style) so people can send files to you.
- Interop: support **age**. Its spec is short (X25519 and scrypt recipient stanzas, an HMAC'd header, 64 KiB ChaCha20-Poly1305 STREAM chunks).
- A delete-original option, with a warning about SSD limits (below).

Tests: empty file, 1 byte, exactly 64 KiB, 64 KiB + 1, 10 GB (streaming memory stays flat), truncation at every chunk boundary, swapped chunks, flipped bits in the header.

## 4. Secure file shredder - SSD caveats

- On HDDs, overwriting a file's sectors works reasonably well.
- On **SSDs/flash**, wear-levelling and over-provisioning mean an overwrite usually lands on *different* physical cells, and old copies remain until garbage-collected. NIST's sanitisation guidance (SP 800-88; Rev. 2 published Sept 2025, superseding Rev. 1) points to device-level sanitise commands (e.g. ATA/NVMe Sanitize, cryptographic erase) instead of file overwriting.
- Other traces: file-system journaling, shadow copies (VSS), cloud sync copies, thumbnails, recent-files lists and the TRIM state.
- An honest product: "Shred" = overwrite + rename + delete + TRIM hint, **with a disclaimer**, plus a guide: "For real protection, use full-disk encryption (BitLocker) from the start. Deleting the key is then effectively a crypto-erase."
- A better product angle: **"encrypt first, so delete is safe"**. An encrypted folder where deleting a file's key makes it unrecoverable (crypto-shredding).

## 5. Privacy cleaner

- Clears browser caches/cookies/history per browser profile, Windows recent files, jump lists, temp, the thumbnail cache and clipboard history.
- Must have: a preview of what will be deleted, an exclusions list (keep logins for chosen sites), undo via the Recycle Bin where possible, and no "registry cleaner" snake-oil claims.
- Gotcha: browsers lock their profile databases while running, so ask the user to close the browser and detect running processes.
- Don't bundle adware; that's what ruined this category's reputation.

## 6. Network monitor

- Per-process connections: `GetExtendedTcpTable`/`GetExtendedUdpTable` (iphlpapi, no driver, no admin for listing) or ETW for richer data. Blocking uses Windows Firewall rules (admin) or the Windows Filtering Platform.
- Features: which app talks to which domain or country, new-connection alerts, one-click block (a firewall rule), bandwidth per app.
- Keep all captured data local, and say so prominently.

Not run — check before use.
```csharp
// Untested sketch: list IPv4 TCP connections with owning PID.
using System.Net;
using System.Runtime.InteropServices;

static class TcpTable
{
    [DllImport("iphlpapi.dll", SetLastError = true)]
    static extern uint GetExtendedTcpTable(IntPtr pTcpTable, ref int pdwSize, bool bOrder, int ulAf, int tableClass, uint reserved);
    const int AF_INET = 2, TCP_TABLE_OWNER_PID_ALL = 5;

    [StructLayout(LayoutKind.Sequential)]
    struct MIB_TCPROW_OWNER_PID { public uint state, localAddr, localPort, remoteAddr, remotePort, owningPid; }

    public static IEnumerable<(IPEndPoint local, IPEndPoint remote, int pid, uint state)> Read()
    {
        int size = 0;
        GetExtendedTcpTable(IntPtr.Zero, ref size, true, AF_INET, TCP_TABLE_OWNER_PID_ALL, 0);
        IntPtr buf = Marshal.AllocHGlobal(size);
        try
        {
            if (GetExtendedTcpTable(buf, ref size, true, AF_INET, TCP_TABLE_OWNER_PID_ALL, 0) != 0) yield break;
            int count = Marshal.ReadInt32(buf);
            int rowSize = Marshal.SizeOf<MIB_TCPROW_OWNER_PID>();
            for (int i = 0; i < count; i++)
            {
                var r = Marshal.PtrToStructure<MIB_TCPROW_OWNER_PID>(buf + 4 + i * rowSize);
                static int Port(uint p) => (int)(((p & 0xFF) << 8) | ((p >> 8) & 0xFF));   // network byte order
                yield return (new IPEndPoint(r.localAddr, Port(r.localPort)), new IPEndPoint(r.remoteAddr, Port(r.remotePort)),
                              (int)r.owningPid, r.state);
            }
        }
        finally { Marshal.FreeHGlobal(buf); }
    }
}
```

(The table can grow between the two calls; on `ERROR_INSUFFICIENT_BUFFER`, retry with the new size.)

## 7. VPN-like tools - legal and store notes (not legal advice)

- **Google Play:** apps using `VpnService` must file a declaration, document the use in the listing, encrypt device-to-endpoint traffic, show a prominent disclosure + consent for personal data, and be primarily a VPN. VPN apps may not interfere with ads.
- **Apple:** the Network Extension (packet tunnel) entitlement comes via a provisioning profile. App Store guideline 5.4 has historically required organisation enrolment and no selling of user data; check the current text.
- Some countries restrict or ban unapproved VPNs, and logging/retention laws vary. Offering exit servers makes you responsible for abuse handling. Get local legal advice before running servers.
- Lower-risk variants for a small team: a **WireGuard config manager / self-hosted VPN helper** (the user runs their own server), or a **DNS-based tracker blocker**, so you don't operate infrastructure. Check WireGuard trademark and licensing before using the name (unverified).
- EU: anything you sell there falls under the CRA reporting duties from Sept 2026 ([[Selling a Security App]]).

## 8. One-time secret links (if you run a small server)

- The browser generates a random 256-bit key, encrypts the secret with AES-GCM (WebCrypto), uploads only the ciphertext, and builds `https://example.com/s/<id>#<key-base64url>`. The **fragment never reaches the server** in HTTP requests.
- The server deletes the ciphertext on first read or at expiry (e.g. 24 h), and rate-limits id guessing (ids ≥ 128 random bits).
- Traps: link-preview bots (Slack, Teams, email scanners) "read" the link first and burn it; require a click on a "Reveal" button that does the fetch. Analytics scripts can read `location.hash`, so ship no third-party JS on that page.

## 9. SSH key manager (developer niche)

- Store SSH private keys in the vault and expose them to Windows OpenSSH through an agent on the `\\.\pipe\openssh-ssh-agent` named pipe (the agent protocol is the IETF draft `draft-miller-ssh-agent`; general knowledge). KeePassXC and 1Password both offer SSH-agent features (general knowledge).
- Per-use confirmation ("Allow github.com to use key X?") is the feature people pay for.
- Never write decrypted keys to `~/.ssh`.

## 10. Game anti-exploit tooling (security thinking outside "security apps")

The same rules that protect a vault (never trust the client, bound every input, rate-limit, log without secrets) are what make multiplayer games hard to exploit. On Roblox in particular, the client is fully attacker-controlled, so every `RemoteEvent` is an untrusted API endpoint. Products in this space: server-side validation libraries, admin dashboards that surface anomalies, and moderation/audit logs. See [[Client-Server Architecture and Remote Security]] for the full Roblox model; the worked example below shows the pattern.

## Worked example

Two small, sellable ideas from this note, each with the security core spelled out: **(A) a one-time secret link service** (section 8) and **(B) a server-side remote validator for a Roblox game** (section 10). They look unrelated; both come down to "the server holds no secret it doesn't need, and trusts no input it didn't check".

### A. One-time secret links (ASP.NET Core minimal API)

**Step 1 - the browser encrypts.** WebCrypto AES-256-GCM with a random key; upload `{ iv, ct }`; the link is `https://example.com/s/{id}#{key}`. The fragment is never sent to the server.

Not run — check before use.
```js
const key = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
const k = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode('secret-v1') }, k,
                                                      new TextEncoder().encode(secretText)));
const { id } = await (await fetch('/api/s', { method: 'POST', headers: { 'content-type': 'application/json' },
                                              body: JSON.stringify({ iv: b64u(iv), ct: b64u(ct), ttlHours: 24 }) })).json();
const link = `${location.origin}/s/${id}#${b64u(key)}`;
key.fill(0);
```

**Step 2 - the server stores ciphertext and deletes on first read, atomically.**

Not run — check before use.
```csharp
app.MapPost("/api/s", async (SecretIn s, NpgsqlDataSource db) =>
{
    var iv = Base64Url.DecodeFromChars(s.Iv); var ct = Base64Url.DecodeFromChars(s.Ct);
    if (iv.Length != 12 || ct.Length is < 17 or > 64 * 1024 || s.TtlHours is < 1 or > 168) return Results.BadRequest();
    var id = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(16));          // 128-bit unguessable id
    await using var c = await db.OpenConnectionAsync();
    await c.ExecuteAsync("insert into secrets (id, iv, ct, expires_at) values (@id, @iv, @ct, now() + make_interval(hours => @h))",
                         new { id, iv, ct, h = s.TtlHours });
    return Results.Ok(new { id });
}).RequireRateLimiting("create");

// POST, not GET: link-preview bots issue GETs; the page only fetches after the user clicks "Reveal".
app.MapPost("/api/s/{id}/reveal", async (string id, NpgsqlDataSource db) =>
{
    await using var c = await db.OpenConnectionAsync();
    var row = await c.QuerySingleOrDefaultAsync<(byte[] iv, byte[] ct)>(
        "delete from secrets where id = @id and expires_at > now() returning iv, ct", new { id });   // read + delete in one statement
    return row.ct is null ? Results.NotFound() : Results.Ok(new { iv = Base64Url.EncodeToString(row.iv), ct = Base64Url.EncodeToString(row.ct) });
}).RequireRateLimiting("reveal");

public sealed record SecretIn(string Iv, string Ct, int TtlHours);
```

`delete ... returning` makes "show once" race-free: two simultaneous reveals can't both get the ciphertext. A scheduled `delete from secrets where expires_at < now()` cleans up the rest. The reveal page ships **no third-party scripts** (they could read `location.hash`), sets `Referrer-Policy: no-referrer`, and a strict CSP ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).

**Step 3 - tests.** Reveal twice → second is 404; 20 parallel reveals → exactly one success; expired secret → 404; a 65 KiB ciphertext → 400; server logs contain ids only (no ciphertext, no fragments).

### B. Roblox: validate every remote on the server (Luau)

**Step 1 - treat the RemoteEvent like a public API.** The exploit client can fire any remote with any arguments, any number of times.

Not run — check before use.
```lua
-- ServerScriptService/RemoteGuard.server.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local BuyItem: RemoteEvent = ReplicatedStorage.Remotes.BuyItem

local Catalog = require(game.ServerStorage.Catalog)      -- server-only prices; never trust a client price
local lastCall: { [Player]: number } = {}

BuyItem.OnServerEvent:Connect(function(player: Player, itemId: unknown)
    -- 1. Rate limit per player (like an API's per-account limiter)
    local now = os.clock()
    if lastCall[player] and now - lastCall[player] < 0.5 then return end
    lastCall[player] = now

    -- 2. Type and bounds check every argument
    if typeof(itemId) ~= "string" or #itemId > 32 then return end
    local item = Catalog[itemId]
    if not item then return end

    -- 3. Authorise using server state only
    local coins = player:FindFirstChild("leaderstats") and player.leaderstats:FindFirstChild("Coins")
    if not coins or coins.Value < item.Price then return end

    -- 4. Apply atomically on the server, then log without personal data beyond the UserId
    coins.Value -= item.Price
    -- grant item via your inventory module here
    print(("[buy] %d bought %s"):format(player.UserId, itemId))
end)

Players.PlayerRemoving:Connect(function(p) lastCall[p] = nil end)    -- no leak per departed player
```

The mapping to the vault rules is direct: bounds-check before work (like KDF params), server-held truth (like never trusting server-supplied public keys, in reverse), one generic silent failure (like "wrong password"), and per-identity rate limits (like the Dashlane device-registration lesson). For the Roblox-specific details (DataStore saving, `ProcessReceipt` for real purchases), see [[Client-Server Architecture and Remote Security]].

## 11. More ideas by platform

Not every security or privacy product is a desktop vault. Ideas that fit other kinds of project, with the trap that sinks each:

| Platform | Idea | Security core | Main trap |
|---|---|---|---|
| Mobile | **Photo/document vault** | Keystore/Secure Enclave-wrapped key, per-file AEAD, hidden from gallery | Many store "vault" apps only hide files without encrypting; be honest and prove it with a published format |
| Mobile | **Metadata stripper** (EXIF GPS, device model) before sharing | Local processing only | Missing XMP/IPTC and HEIC/video metadata; test with real camera files |
| Mobile | **DNS-based tracker blocker** (local VPN profile) | `VpnService` / NEPacketTunnelProvider with on-device filtering | Store VPN declarations; battery; must not send DNS logs anywhere |
| Browser extension | **Tracking-parameter stripper / link cleaner** (`utm_*`, `fbclid`, redirect unwrapping) | `declarativeNetRequest` rules, no remote code | Breaking sites; over-broad permissions |
| Browser extension | **Phishing/lookalike domain warning** for a company's users | Local allow-list + punycode/confusable checks | False positives; never upload full browsing history |
| Discord bot | **Anti-phishing link scanner** (worked example C) | Domain lists, unwrapping, confusable detection | Logging message content; deleting legitimate links |
| Discord bot | **Anti-raid / verification gate** | Rate limits, account-age checks, captcha via a web page | Locking out real members; collecting more data than needed |
| Roblox | **Anti-scam education and safe-trade UI** in trading games | Server-validated two-step trade confirmation | Promising "anti-cheat" the server can't enforce |
| CLI / dev tool | **Secret scanner pre-commit hook** (like gitleaks) | Regex + entropy rules, runs locally | Noise; must never upload repo content |
| CLI / dev tool | **Encrypted `.env` / config files** (like SOPS or dotenvx) | age/X25519 recipients per environment | Keys committed next to the encrypted files |
| Web / SaaS | **Password-less file drop** (client-side encryption, expiring links) | Fragment keys, chunked AEAD in the browser | Abuse handling and storage costs |
| Desktop | **Hardware-key-protected vault** for SSH/GPG/API keys | FIDO2 hmac-secret or PIV ([[Hardware Key Unlock]]) | Lost-key recovery story |

## Worked example C: a Discord anti-phishing link scanner

A different project type: a Discord bot that removes known phishing links ("free Nitro", fake Steam trades) and warns about lookalike domains. It should protect members without becoming a surveillance tool. See [[Discord Bot Features That Make a Great Bot]], [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

**Design rules:**
- Needs the privileged **Message Content** intent; justify it in the bot's verification application and use it only for link checks.
- Never store message text. Log only: guild id, channel id, author id, matched domain, action, time. Keep logs 30 days.
- Act proportionately: delete + DM warning for known-bad domains; only flag (reaction or mod-log) for "suspicious" lookalikes.
- Domain lists come from a maintained source (a community phishing-domain list or a commercial threat feed; check the licence). For URL reputation APIs, note that Google's Safe Browsing Lookup API has been limited to non-commercial use, with the Web Risk API for commercial products (**unverified** current terms).

Not run — check before use (TypeScript, discord.js v14; `domainToASCII` from `node:url`).
```ts
import { domainToASCII } from "node:url";
import { Client, GatewayIntentBits, Message, PermissionFlagsBits } from "discord.js";

const BAD = new Set<string>(/* loaded from a maintained phishing-domain list at startup, refreshed hourly */);
const PROTECTED = ["discord.com", "discord.gg", "discordapp.com", "steamcommunity.com", "steampowered.com"];
const URL_RE = /\bhttps?:\/\/[^\s<>()]+/gi;

function registrable(host: string): string {             // crude eTLD+1; use the Public Suffix List in production
  const parts = host.split(".");
  return parts.slice(-2).join(".");
}

function skeleton(s: string): string {                     // tiny confusable fold; use Unicode TR39 data for real
  return s.normalize("NFKC").toLowerCase().replace(/[0]/g, "o").replace(/[1l]/g, "i").replace(/rn/g, "m");
}

function verdict(rawUrl: string): "bad" | "lookalike" | "ok" {
  let host: string;
  try { host = new URL(rawUrl).hostname; } catch { return "ok"; }
  const ascii = domainToASCII(host);                       // punycode form, e.g. xn--...
  const reg = registrable(ascii);
  if (BAD.has(reg) || BAD.has(ascii)) return "bad";
  if (PROTECTED.includes(reg)) return "ok";
  const sk = skeleton(reg.split(".")[0]);
  if (ascii.includes("xn--") || PROTECTED.some(p => skeleton(p.split(".")[0]) === sk)) return "lookalike";
  return "ok";
}

export function register(client: Client) {
  client.on("messageCreate", async (m: Message) => {
    if (!m.inGuild() || m.author.bot) return;
    const urls = m.content.match(URL_RE) ?? [];
    if (urls.length === 0 || urls.length > 20) return;     // cap work per message
    const results = urls.map(verdict);
    if (results.includes("bad")) {
      const me = m.guild.members.me;
      if (me?.permissionsIn(m.channel).has(PermissionFlagsBits.ManageMessages)) await m.delete().catch(() => {});
      await m.author.send("A link you posted was removed because it matches a known phishing site.").catch(() => {});
      logAction(m.guildId, m.channelId, m.author.id, "deleted");
    } else if (results.includes("lookalike")) {
      await m.react("⚠️").catch(() => {});
      logAction(m.guildId, m.channelId, m.author.id, "flagged");
    }
  });
}

declare function logAction(guildId: string, channelId: string, userId: string, action: string): void;
// new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] })
```

Tests: `https://discord.com/...` → ok; `https://dlscord-gift.example/...` style lookalikes → lookalike (use invented test domains, not real phishing hosts, in your repo); a punycode host → lookalike; a message with 500 links → skipped; the bot without Manage Messages → still logs and DMs, never crashes.

## What great looks like (any privacy or security tool)

- [ ] The product does exactly what it claims, and the claim is specific (no "military-grade", no "100% untraceable").
- [ ] Data is processed locally by default; anything sent off-device is listed in the privacy policy and UI.
- [ ] Logs hold ids and outcomes, never content.
- [ ] Destructive actions (delete, shred, block) have previews, exclusions and undo where possible.
- [ ] Users can export their data and leave.
- [ ] The crypto (if any) uses a vetted library and a documented format ([[Crypto Libraries - Don't Roll Your Own]]).
- [ ] Store and platform rules for the category were read before building (VPN declarations, Discord privileged intents, Chrome single-purpose).

## Common AI mistakes when building these apps

| Mistake | Fix |
|---|---|
| A "vault" app that hides files without encrypting them | Real per-file AEAD with a key the app cannot read without the user |
| Shredder marketed as secure deletion on SSDs | Disclaimer + crypto-erase guidance (NIST SP 800-88 Rev. 2) |
| Phishing bot that stores every message for "analysis" | Store matches only, with short retention |
| Link scanner that compares raw Unicode hostnames | Convert to punycode (`domainToASCII`) and fold confusables |
| VPN app that logs DNS queries "for debugging" | No traffic logs; say so and mean it |
| Using `Math.random` for secret-link ids | 128-bit CSPRNG ids |
| Client-side "anti-cheat" in a Roblox game as the main defence | Server validation of every remote |

## Decision guide

| You want… | Build |
|---|---|
| Fastest release, reuses most code | Authenticator |
| A paid tool for developers | SSH key manager / agent |
| Something people use daily besides passwords | Encrypted notes |
| A free tool that builds an audience | File encryptor CLI with age interop |
| Recurring revenue with a server | Breach monitor or secret links |
| Avoid | Shredder-only apps, "registry cleaners", operating VPN exit servers |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Writing decrypted output straight to the destination file | Write to a temp file in the same folder; rename only after the final chunk authenticates |
| Single-shot AEAD over a 4 GB file | Chunked STREAM format |
| Claiming "military-grade shredding" on SSDs | Disclaimer + crypto-erase guidance |
| Cleaner deletes browser cookies the user needed | Preview + exclusions + Recycle Bin |
| Network monitor uploads captured data | Keep everything local; say so |
| Authenticator without export | Encrypted + plaintext export from day one (Authy lesson) |
| Notes search index on disk | Memory only |
| Secret link burned by a chat app's preview bot | Fetch only on a "Reveal" click (POST), never on page load |
| "Read then delete" as two statements | One `delete ... returning` so a secret can't be revealed twice |
| Trusting values sent by a game client (prices, damage, positions) | Server-side catalogue and checks on every remote |

## Key takeaways

- The authenticator and file encryptor are the cheapest spin-offs and reuse most of your password-manager code.
- Chunked AEAD with a last-chunk flag (age-style) is the pattern for any large encrypted file. It is built from BCL primitives plus HKDF.
- Shredders on SSDs can't promise what they used to, so sell "encrypt first" instead.
- VPNs carry store, legal and trust overhead; prefer "bring your own server" tools.

## Feature ideas to reuse

- A shared "SecureCore" module: KDF, AEAD, chunked file format, clipboard clear, auto-lock, Windows Hello.
- A desktop screen-QR scanner (authenticator, Wi-Fi sharing, crypto wallet addresses).
- Explorer context-menu integration (encrypt, shred, check hash).
- A "privacy score" dashboard pattern borrowed from Watchtower ([[Password Manager Teardowns]], [[Accessibility and UX of Security Apps]]).

## FAQ

**Which second app is quickest to ship from a password-manager codebase?**
An authenticator: TOTP, the vault format, QR import and the lock/clipboard code all carry over. A file encryptor CLI is next.

**Can my file encryptor be compatible with age?**
Only if you implement the age v1 spec exactly (or call the `age` CLI). The PMFE1 layout here uses the same STREAM idea but a different header.

**Is a file shredder worth selling?**
Not on its own: on SSDs, overwriting can't guarantee deletion (NIST SP 800-88 Rev. 2). Sell "encrypt first, delete the key" instead.

**How do one-time secret links keep the server from reading secrets?**
The key lives in the URL fragment, which browsers don't send to the server; the server stores ciphertext only and deletes it on first reveal.

**Should I build a VPN?**
Operating exit servers brings legal, store and abuse-handling overhead. A WireGuard config manager or DNS blocker avoids running infrastructure.

**Does this security thinking apply to games?**
Yes: in a Roblox game every RemoteEvent is an untrusted endpoint. Validate types, bounds, rate and authority on the server ([[Client-Server Architecture and Remote Security]]).

**What should a network monitor never do?**
Upload captured connection data. Keep it local and say so prominently.

**Where do I check my idea's market first?**
[[App Idea Evaluator]] and [[Password Manager Teardowns]] for what users already expect.

**What is a good security project for a Discord bot developer?**
An anti-phishing link scanner or a raid gate (worked example C): small scope, clear value, and it teaches privacy-respecting logging.

**Do photo-vault apps really encrypt?**
Not always; many only hide files. If you build one, encrypt per file with a key wrapped by the platform keystore and publish the format.

## Unverified / changes fast

- Google Safe Browsing Lookup API vs Web Risk commercial-use terms; licences of community phishing-domain lists.
- Discord Message Content intent verification requirements for bots in many servers.
- `Base64Url` (`System.Buffers.Text`, .NET 9) and Dapper tuple mapping in the secret-link example; Luau typing details in the Roblox example.
- "~70% code reuse" for the authenticator is an estimate.
- Ente Auth's audit details and feature list: vendor claims.
- Play Store VPN declaration rules and Apple guideline 5.4 wording change; re-read before submitting.
- Windows OpenSSH agent pipe name and the SSH agent draft: from general knowledge.
- WireGuard trademark/licensing for naming: **unverified**.

## Real-world references

- [[Reference Repos - Security and Password Apps]] - age / rage (file encryption format and fuzz targets), Cryptomator (vault on cloud drives), VeraCrypt (ideas only), Aegis, 2FAS and Ente Auth (authenticators).
- [[Postmortems - Security Breaches in Password Managers and Auth]] - Twilio/Authy (phone-number identity, lock-in) and the 2026 incidents for any product with accounts.
- [[Reference Repos - Roblox and Luau]] - open-source Roblox code for server-authoritative patterns.
- [[Standards, RFCs and Specs Every App Developer Meets]] - RFC 8439 (ChaCha20-Poly1305), RFC 5869 (HKDF).
- age v1 specification - https://github.com/C2SP/C2SP/blob/main/age.md
- NIST SP 800-88 Rev. 2 - https://csrc.nist.gov/pubs/sp/800/88/r2/final
- libsodium secretstream - https://doc.libsodium.org/secret-key_cryptography/secretstream

## Sources

Checked 2026-11 unless noted.
- https://ente.io/auth
- https://ente.io/compare/ente-auth-vs-others
- https://www.helpnetsecurity.com/2026/04/16/product-showcase-ente-auth-authenticator-app/
- https://www.bleepingcomputer.com/news/security/twilio-kills-off-authy-for-desktop-forcibly-logs-out-all-users/
- https://csrc.nist.gov/pubs/sp/800/88/r2/final
- https://csrc.nist.gov/files/pubs/shared/itlb/itlbul2015-02.pdf
- https://support.google.com/googleplay/android-developer/answer/12564964
- https://developer.apple.com/forums/thread/814047
- https://developer.apple.com/app-store/review/guidelines/
- https://doc.libsodium.org/secret-key_cryptography/aead/chacha20-poly1305/xchacha20-poly1305_construction
- https://doc.libsodium.org/secret-key_cryptography/secretstream
- https://github.com/C2SP/C2SP/blob/main/age.md

## Related

- [[TOTP Authenticator Build Guide]] — the authenticator in full
- [[Breach Checking with HIBP k-Anonymity]] — breach monitor building block
- [[Secure Clipboard and Auto-Clear]] — clipboard manager idea
- [[Secure Sharing and Emergency Access]] — secret links and shared notes
- [[File Utilities Build Guide]] — Explorer integration and file tools
- [[Selling a Security App]] — pricing and trust signals
- [[App Idea Evaluator]] — scoring ideas
- [[Discord Bot Features That Make a Great Bot]] — where an anti-phishing module fits in a bot
- [[Discord Bot Security, Permissions and Abuse Prevention]] — intents, permissions and data rules for worked example C
- [[Hardware Key Unlock]] — hardware-key-protected vault idea
- [[Security Apps MOC]]
- [[Metadata Stripping and Privacy Scrubber Build Guide]] · [[DNS Tracker and Ad Blocker Build Guide]] · [[Encrypted Backup Tool Build Guide]] · [[End-to-End Encrypted Messaging Build Guide]] — full build guides for four of the ideas here (added 2026-12-01)
