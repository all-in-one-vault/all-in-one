---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, game-servers, rcon, self-hosting]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build tools that install, run, monitor and administer dedicated game servers (Minecraft, Valheim, Factorio, ARK, Rust, Palworld and friends): SteamCMD installs, systemd and Docker supervision, the Source RCON protocol with a complete C# client, A2S and Minecraft status queries, safe backups, a web admin panel and a Discord control bot, plus Pterodactyl/Pelican/AMP/LinuxGSM as prior art."
use-when: ["building a web panel or desktop app to run a dedicated game server", "adding RCON commands, player lists or server status to a tool or bot", "writing a Discord bot that starts, stops or reports on a game server", "deciding between building a panel and deploying Pterodactyl, Pelican, AMP or LinuxGSM", "designing backups and updates for a game server without corrupting worlds"]
stack: [csharp, dotnet, aspnet-core, typescript, discordjs, linux, systemd, docker]
level: intermediate
verified: 2026-12-01
---

# Game Server Admin Panels and Dedicated Server Tools Build Guide

> [!summary] TL;DR
> - A game-server tool has four jobs: **install/update** (SteamCMD or the vendor's download), **supervise** (systemd, Docker or a Windows service, with restart on crash), **talk to the running server** (RCON, a REST API, or the console's stdin), and **protect the world** (backups that never copy a half-written save).
> - Most Valve-engine and many indie servers speak **Source RCON** (TCP, little-endian packets, `AUTH=3`, `EXEC=2`). Minecraft Java uses the same format on port 25575. RCON is **plaintext**: bind it to `127.0.0.1` and put your own authenticated API in front. Never expose the RCON port to the internet.
> - Status without a password: **Steam A2S_INFO** over UDP (with the 2020 challenge step) for Source/Steam games, and **Server List Ping** for Minecraft Java.
> - Before writing a panel, check the free prior art: **Pterodactyl** (v1.15.x, MIT, from memory) and its community fork **Pelican** (AGPLv3, 1.0 release candidate since 2026-10-10), **LinuxGSM** (MIT, CLI scripts), **AMP** by CubeCoders (paid). Build your own when you need a narrow, friendly tool for one game or a bot-first experience.
> - Backups: tell the server to **flush and pause saving** (Minecraft `save-off` + `save-all flush`), copy, then `save-on`; or stop the server. Keep 7 daily + 4 weekly, and test a restore.

## Use this note when
- You want a "one-click Valheim/Minecraft server" desktop app, a small hosting panel for friends, a Discord bot with `/server status`, or a SaaS that hosts game servers.
- Wrong note? Writing the game's own netcode is in [[Multiplayer Netcode]] and [[Game Backends beyond Roblox]]. Roblox servers are managed by Roblox ([[Places, Teleports and Server Management]], [[Open Cloud and External Tools for Roblox]]). Mod managers for the client side are in [[Game-Adjacent Tools Build Guide]]; making mods is [[Game Mods and Modding Tools Build Guide]].

Part of [[App Types Playbook MOC]].

> Stay legitimate: only administer servers the user owns or is allowed to run, follow each game's server and EULA rules, and never build "crash", flood or RCON brute-force tools.

---

## Decision guide

| Situation | Best answer |
|---|---|
| One server for friends, comfortable with Linux | LinuxGSM or a Docker image (for example `itzg/minecraft-server`) + a small Discord bot |
| Many servers, many users, web UI, sub-users | Deploy **Pterodactyl** or **Pelican** rather than writing your own |
| Windows-only friends who fear terminals | A **desktop app** that runs the server as a child process or Windows service (this guide's patterns) |
| A hosting business | Pelican/Pterodactyl or AMP plus billing (WHMCS-style or your own); read each game's commercial hosting rules first |
| A bot-first community | Discord bot → your small control API → systemd/Docker; no web panel needed |
| One game with a rich API (Palworld REST, Rust WebRCON) | Use the game's native API, keep RCON as fallback |

### Prior art compared (as of 2026-12)

| Tool | Licence | Shape | Good at | Watch-outs |
|---|---|---|---|---|
| Pterodactyl | MIT (from memory) | PHP/Laravel panel + Go "Wings" daemon running Docker containers per server | Multi-node hosting, sub-users, "eggs" (per-game templates) | Latest stable v1.15.2 reported for 2026-10-21 (secondary source) |
| Pelican | AGPLv3 | Community fork of Pterodactyl (2024), Filament UI, plugins | Active development, migration guide from Pterodactyl (2026-10-10) | 1.0 is release-candidate; PHP 8.4 required; AGPL obligations if you modify and host it |
| LinuxGSM | MIT | Bash scripts per game (`./vhserver start`) | 130+ games, monitor, backups, updates | CLI only |
| AMP (CubeCoders) | Commercial | Windows/Linux panel, per-instance licences | Polished UI, Windows support | Paid; closed source |
| Crafty Controller | GPL-3.0 (from memory) | Python web panel for Minecraft | Minecraft-focused, simple | One game family |
| WindowsGSM | GPL-3.0 (from memory) | Windows desktop app | Windows hosts | Maintenance varies; check activity |

---

## How a game server tool fits together

```mermaid
flowchart LR
  UI[Web panel / desktop app / Discord bot] -->|HTTPS + auth| API[Your control API]
  API -->|systemctl / Docker API / child process| SUP[Supervisor]
  SUP --> GS[Game server process]
  API -->|RCON on 127.0.0.1| GS
  API -->|A2S or status ping| GS
  API --> BK[Backup job]
  BK --> ST[(Local + offsite storage)]
  GS --> LOG[Log file / stdout]
  LOG --> API
```

**Never** let the UI talk to RCON directly from a browser or a bot host on another machine. The control API is the only component with the RCON password, and it maps **named actions** (`kick`, `broadcast`, `save`) to commands, so a panel bug cannot become "run any command".

---

## Installing and updating servers

### SteamCMD (Valve's command-line Steam client)

Not run — check before use. App IDs below are from memory; check each on SteamDB or the game's server docs.

```bash
# Linux, as a dedicated non-root user "gameserver"
mkdir -p ~/steamcmd && cd ~/steamcmd
curl -sqL "https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz" | tar zxvf -

# Valheim dedicated server (app 896660), anonymous login works for most dedicated servers
./steamcmd.sh +force_install_dir /srv/valheim +login anonymous +app_update 896660 validate +quit
```

| Game | Dedicated server app ID (from memory) | Talks over | Default ports (from memory) |
|---|---|---|---|
| Valheim | 896660 | No RCON (mods add it); `adminlist.txt` | UDP 2456–2457 |
| Counter-Strike 2 | 730 (same app, server mode) | Source RCON | 27015 TCP/UDP |
| ARK: Survival Evolved | 376030 | Source RCON | 27015 query, 7777 game, RCON 27020 |
| Rust | 258550 | WebRCON (WebSocket, JSON) | 28015 game, 28016 RCON |
| Palworld | 2394010 | REST API (basic auth) + RCON (deprecated) | 8211 game, 8212 REST |
| Factorio | not Steam-only; headless download from factorio.com | Source RCON (`--rcon-port`) | 34197 UDP |
| Minecraft Java | not Steam; JAR from Mojang's version manifest | Source-format RCON | 25565 game, 25575 RCON |

Rules:
- Run as a **dedicated user**, never root/Administrator. Game servers are large C++ programs that parse untrusted network input.
- Pin the **branch** (`-beta`) only when the user asks; default to the public branch.
- After `app_update`, compare the build ID before restarting, so updates only restart when something changed. `steamcmd +app_info_print <id>` shows the latest build ID (from memory; output format is VDF).

### Minecraft Java server JAR
Read `https://piston-meta.mojang.com/mc/game/version_manifest_v2.json` → pick the version → its JSON lists `downloads.server.url` and a `sha1`. **Verify the SHA-1** before running. The user must accept the **Minecraft EULA** (`eula=true` in `eula.txt`) themselves; never pre-accept it for them in an installer.

---

## Supervision

### systemd unit (Linux)

Not run — check before use.

```ini
# /etc/systemd/system/valheim.service
[Unit]
Description=Valheim dedicated server
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=gameserver
Group=gameserver
WorkingDirectory=/srv/valheim
Environment=SteamAppId=892970
Environment=LD_LIBRARY_PATH=/srv/valheim/linux64
# Password comes from an env file readable only by gameserver (chmod 600)
EnvironmentFile=/etc/valheim/server.env
ExecStart=/srv/valheim/valheim_server.x86_64 -nographics -batchmode \
  -name "${SERVER_NAME}" -port 2456 -world "${WORLD_NAME}" -password "${SERVER_PASSWORD}" -public 0
# Valheim saves on SIGINT; give it time
KillSignal=SIGINT
TimeoutStopSec=60
Restart=on-failure
RestartSec=10
# Hardening
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/srv/valheim /home/gameserver/.config/unity3d
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

`systemctl enable --now valheim`, logs with `journalctl -u valheim -f`. The control API can run `systemctl start|stop|restart valheim` through a **sudoers rule limited to those exact commands**, or use the D-Bus API.

### Docker
One container per server, world data on a **named volume or bind mount**, `restart: unless-stopped`, RCON port **not published** (`expose` only, or published on `127.0.0.1:25575:25575`).

```yaml
# docker-compose.yml — Not run — check before use.
services:
  mc:
    image: itzg/minecraft-server:latest   # pin a tag in production
    environment:
      EULA: "TRUE"            # set only after the owner has accepted the Minecraft EULA
      TYPE: "PAPER"
      VERSION: "LATEST"
      MEMORY: "6G"
      ENABLE_RCON: "true"
      RCON_PASSWORD_FILE: /run/secrets/rcon_password
    ports:
      - "25565:25565"
      - "127.0.0.1:25575:25575"
    volumes:
      - ./data:/data
    secrets: [rcon_password]
    restart: unless-stopped
secrets:
  rcon_password:
    file: ./secrets/rcon_password.txt
```

### Windows
Run the server as a child process of your desktop app (simple, stops when the app closes) or under a service ([[Windows Services Build Guide]]). Many Windows server builds expect a console; send stop commands through RCON or stdin rather than killing the process.

---

## The Source RCON protocol

| Field | Type | Notes |
|---|---|---|
| Size | int32 LE | Bytes after this field (id + type + body + 2 nulls) |
| ID | int32 LE | Chosen by the client; echoed in the response; `-1` means auth failed |
| Type | int32 LE | `3` = SERVERDATA_AUTH, `2` = SERVERDATA_EXECCOMMAND (and AUTH_RESPONSE from server), `0` = SERVERDATA_RESPONSE_VALUE |
| Body | ASCII/UTF-8, null-terminated | Command or response text |
| Empty string | 1 null byte | Always present |

- Minimum packet size 10, maximum 4096 (Valve docs). Minecraft limits client→server payloads to 1446 bytes (from memory) and splits large responses into multiple packets.
- **Multi-packet responses:** send the command, then send an empty `RESPONSE_VALUE` (type 0) packet with a different ID; the server echoes it after the full response, so you know where the response ends. Minecraft does **not** support this trick reliably (from memory); read until a short packet or a timeout.
- After auth, Source servers send an empty `RESPONSE_VALUE` before the `AUTH_RESPONSE`; skip it.

### Complete C# RCON client

Not run — check before use. .NET 10, no dependencies.

```csharp
// RconClient.cs
using System.Buffers.Binary;
using System.Net.Sockets;
using System.Text;

public sealed class RconClient : IAsyncDisposable
{
    private const int Auth = 3, ExecCommand = 2, AuthResponse = 2, ResponseValue = 0;
    private readonly TcpClient _tcp = new() { NoDelay = true };
    private NetworkStream? _stream;
    private int _nextId = 1;
    private readonly SemaphoreSlim _lock = new(1, 1); // RCON is strictly request/response

    public static async Task<RconClient> ConnectAsync(string host, int port, string password,
        bool expectsSentinelEcho = true, CancellationToken ct = default)
    {
        var client = new RconClient { _expectsSentinelEcho = expectsSentinelEcho };
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(5));
        await client._tcp.ConnectAsync(host, port, timeout.Token);
        client._stream = client._tcp.GetStream();

        int id = client._nextId++;
        await client.SendAsync(id, Auth, password, timeout.Token);
        while (true)
        {
            var (rid, type, _) = await client.ReadAsync(timeout.Token);
            if (type == AuthResponse)
            {
                if (rid == -1) throw new UnauthorizedAccessException("RCON password rejected.");
                if (rid == id) return client;
            }
            // Source sends an empty RESPONSE_VALUE first: ignore it.
        }
    }

    public async Task<string> SendCommandAsync(string command, CancellationToken ct = default)
    {
        if (Encoding.UTF8.GetByteCount(command) > 1400)
            throw new ArgumentException("Command too long for RCON.", nameof(command));

        await _lock.WaitAsync(ct);
        try
        {
            int id = _nextId++;
            int sentinel = _nextId++;
            await SendAsync(id, ExecCommand, command, ct);
            await SendAsync(sentinel, ResponseValue, "", ct); // end-of-response marker (Source)

            var sb = new StringBuilder();
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromSeconds(5));
            try
            {
                while (true)
                {
                    var (rid, _, body) = await ReadAsync(timeout.Token);
                    if (rid == sentinel) break;          // Source: everything before this belongs to us
                    if (rid == id) sb.Append(body);
                    if (rid == id && body.Length < 4000 && !_expectsSentinelEcho) break; // Minecraft fallback
                }
            }
            catch (OperationCanceledException) when (!ct.IsCancellationRequested && sb.Length > 0)
            {
                // Timed out waiting for a sentinel the server does not echo: return what we have.
            }
            return sb.ToString();
        }
        finally { _lock.Release(); }
    }

    // false for Minecraft, which does not echo the empty sentinel packet
    private bool _expectsSentinelEcho = true;

    private async Task SendAsync(int id, int type, string body, CancellationToken ct)
    {
        byte[] payload = Encoding.UTF8.GetBytes(body);
        int size = 4 + 4 + payload.Length + 2;
        byte[] packet = new byte[4 + size];
        BinaryPrimitives.WriteInt32LittleEndian(packet.AsSpan(0), size);
        BinaryPrimitives.WriteInt32LittleEndian(packet.AsSpan(4), id);
        BinaryPrimitives.WriteInt32LittleEndian(packet.AsSpan(8), type);
        payload.CopyTo(packet, 12);
        // last two bytes already 0
        await _stream!.WriteAsync(packet, ct);
    }

    private async Task<(int Id, int Type, string Body)> ReadAsync(CancellationToken ct)
    {
        byte[] header = new byte[4];
        await _stream!.ReadExactlyAsync(header, ct);
        int size = BinaryPrimitives.ReadInt32LittleEndian(header);
        if (size < 10 || size > 4096 + 64) throw new InvalidDataException($"Bad RCON packet size {size}.");
        byte[] rest = new byte[size];
        await _stream.ReadExactlyAsync(rest, ct);
        int id = BinaryPrimitives.ReadInt32LittleEndian(rest.AsSpan(0));
        int type = BinaryPrimitives.ReadInt32LittleEndian(rest.AsSpan(4));
        string body = Encoding.UTF8.GetString(rest, 8, size - 10);
        return (id, type, body);
    }

    public ValueTask DisposeAsync()
    {
        _tcp.Dispose();
        return ValueTask.CompletedTask;
    }
}
```

Usage:

```csharp
await using var rcon = await RconClient.ConnectAsync("127.0.0.1", 25575,
    Environment.GetEnvironmentVariable("RCON_PASSWORD")!, expectsSentinelEcho: false, ct: ct);
string players = await rcon.SendCommandAsync("list", ct);
// Minecraft: "There are 2 of a max of 20 players online: Alex, Sam"
```

Pass `expectsSentinelEcho: false` for Minecraft (as above); Source-engine servers use the default `true`. Test against each game you support; RCON implementations differ in small ways.

---

## Status queries without a password

### Steam A2S_INFO (UDP)

Not run — check before use. Since late 2020 servers may answer the first request with an `S2C_CHALLENGE` (`0x41`) and a 4-byte challenge that must be appended to a resend.

```csharp
// A2sInfo.cs
using System.Net;
using System.Net.Sockets;
using System.Text;

public sealed record A2sInfo(string Name, string Map, string Game, int Players, int MaxPlayers, int Bots);

public static class A2s
{
    private static readonly byte[] Request =
        [0xFF, 0xFF, 0xFF, 0xFF, 0x54, .. Encoding.ASCII.GetBytes("Source Engine Query"), 0x00];

    public static async Task<A2sInfo> QueryInfoAsync(IPEndPoint server, CancellationToken ct = default)
    {
        using var udp = new UdpClient(server.AddressFamily);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(3));

        await udp.SendAsync(Request, server, timeout.Token);
        var result = await udp.ReceiveAsync(timeout.Token);
        byte[] data = result.Buffer;

        if (data.Length >= 9 && data[4] == 0x41) // challenge
        {
            byte[] withChallenge = [.. Request, .. data.AsSpan(5, 4).ToArray()];
            await udp.SendAsync(withChallenge, server, timeout.Token);
            data = (await udp.ReceiveAsync(timeout.Token)).Buffer;
        }
        if (data.Length < 6 || data[4] != 0x49) throw new InvalidDataException("Not an A2S_INFO response.");

        int pos = 6; // skip header (4) + type (1) + protocol (1)
        string ReadString()
        {
            int end = Array.IndexOf(data, (byte)0, pos);
            string s = Encoding.UTF8.GetString(data, pos, end - pos);
            pos = end + 1;
            return s;
        }
        string name = ReadString(), map = ReadString(), folder = ReadString(), game = ReadString();
        pos += 2; // app id (short)
        int players = data[pos++], max = data[pos++], bots = data[pos++];
        return new A2sInfo(name, map, game, players, max, bots);
    }
}
```

Split-packet responses (`0xFFFFFFFE` header) happen for big A2S_RULES/A2S_PLAYER replies; A2S_INFO normally fits one packet.

### Minecraft Java Server List Ping
TCP to 25565: send a Handshake packet (VarInt length, packet ID `0x00`, protocol version VarInt, host string, port ushort, next state `1`), then a Status Request (`0x00`), read a VarInt-prefixed JSON with `players.online`, `players.max`, `version.name`, `description`. The protocol is documented on minecraft.wiki ("Java Edition protocol"); copy the VarInt code carefully, it is the usual bug.

---

## Backups that do not corrupt worlds

| Game | Safe method (from memory, check per game version) |
|---|---|
| Minecraft Java | RCON `save-off`, `save-all flush`, copy world folder, `save-on` |
| Valheim | World saves every 30 min and on clean shutdown; copy `.db` + `.fwl` after a save, or stop the server; Valheim keeps its own `.old` backups |
| Factorio | RCON `/server-save` (from memory), then copy the zip |
| ARK | RCON `saveworld`, then copy |
| Anything unknown | Stop the server, copy, start |

Not run — check before use. Bash backup with retention, run by a systemd timer:

```bash
#!/usr/bin/env bash
# /usr/local/bin/mc-backup.sh
set -euo pipefail
WORLD_DIR=/srv/minecraft/data/world
DEST=/srv/backups/minecraft
STAMP=$(date -u +%Y-%m-%dT%H-%M-%SZ)
mkdir -p "$DEST"

rcon() { /usr/local/bin/rcon-cli --host 127.0.0.1 --port 25575 --password-file /etc/mc/rcon_password "$@"; }

rcon "save-off"
trap 'rcon "save-on" || true' EXIT
rcon "save-all flush"
sleep 2
tar --zstd -cf "$DEST/world-$STAMP.tar.zst" -C "$(dirname "$WORLD_DIR")" "$(basename "$WORLD_DIR")"
rcon "save-on"
trap - EXIT

# Retention: keep 7 newest daily archives (offsite sync handled separately)
ls -1t "$DEST"/world-*.tar.zst | tail -n +8 | xargs -r rm --
echo "Backup ok: world-$STAMP.tar.zst"
```

`rcon-cli` stands for any small RCON CLI (for example the one in the itzg image, or your own built from the C# client above). Copy archives offsite (S3-compatible storage, another machine); see [[Backups and Disaster Recovery]]. **Test a restore** into a scratch server monthly.

---

## Worked example: a small web panel for a friends' Minecraft server (ASP.NET Core)

Goal: one Linux VPS, one Docker Minecraft server, a web page where 3–5 trusted admins can see status, players and the last 200 log lines, send a broadcast, kick a player, and trigger a backup.

1. **Auth:** passkeys or Discord OAuth for the admins (an allow-list of user IDs); see [[Auth Protocols OAuth OIDC JWT and Passkeys]]. Not "one shared password in the URL".
2. **Named actions only.** No free-text console for v1.

Not run — check before use. `Program.cs` excerpt (.NET 10 minimal API):

```csharp
using System.Text.RegularExpressions;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication(/* cookie + OAuth, see auth note */);
builder.Services.AddAuthorization(o => o.AddPolicy("Admin", p => p.RequireClaim("role", "server-admin")));
builder.Services.AddSingleton<ServerControl>();
var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();

var playerName = new Regex("^[A-Za-z0-9_]{3,16}$"); // Minecraft Java usernames

app.MapGet("/api/status", async (ServerControl s, CancellationToken ct) => Results.Ok(await s.StatusAsync(ct)))
   .RequireAuthorization("Admin");

app.MapPost("/api/broadcast", async (BroadcastDto dto, ServerControl s, HttpContext http, CancellationToken ct) =>
{
    string text = dto.Message.Trim();
    if (text.Length is 0 or > 200 || text.Any(char.IsControl)) return Results.BadRequest("1–200 printable characters.");
    await s.RunAsync($"say {text}", http.User.Identity!.Name!, ct);
    return Results.NoContent();
}).RequireAuthorization("Admin");

app.MapPost("/api/kick/{player}", async (string player, ServerControl s, HttpContext http, CancellationToken ct) =>
{
    if (!playerName.IsMatch(player)) return Results.BadRequest("Invalid player name.");
    await s.RunAsync($"kick {player} Kicked by an admin", http.User.Identity!.Name!, ct);
    return Results.NoContent();
}).RequireAuthorization("Admin");

app.MapPost("/api/backup", (ServerControl s, HttpContext http) =>
{
    s.QueueBackup(http.User.Identity!.Name!); // runs mc-backup.sh via a background queue, one at a time
    return Results.Accepted();
}).RequireAuthorization("Admin");

app.Run();

record BroadcastDto(string Message);
```

`ServerControl` holds one `RconClient`, reconnects on failure, writes an **audit log** line per action (who, what, when), and rate-limits to a few actions a second. The status endpoint combines RCON `list` with container state from the Docker Engine API (`/containers/{id}/json` on the local socket; the API process needs access to the socket, which is root-equivalent — prefer a tiny sudo-limited helper or `systemctl` if you can).

3. **Live log:** tail the server log file and stream it with Server-Sent Events. Strip IP addresses from lines before sending to the browser if not every admin should see them.
4. **UI:** a status card (online/offline, players x/y, version, uptime), a players list with Kick buttons that ask for confirmation, a broadcast box with a character counter, a backups list with sizes and "Download" for the owner only. Patterns: [[Admin Back-Office]].
5. **Ports:** only 25565 (game) and 443 (panel behind a reverse proxy) open on the firewall. RCON stays on loopback.

## Second worked example: Discord bot that controls a Valheim server

Goal: a community Discord server wants `/valheim status`, `/valheim start` and `/valheim restart` for members with a "Server Admin" role, and a channel message when the server goes up or down.

1. **Architecture:** the bot runs on the same VPS as the server (or calls the control API over HTTPS with a shared secret, never over plain HTTP).
2. **Status** uses A2S_INFO on the query port (Valheim answers A2S on game port + 1, 2457, when `-public 1` or crossplay settings allow; **verify** on your build). Start/restart use `systemctl` via a sudoers rule that allows only `systemctl start valheim`, `stop valheim`, `restart valheim` for the bot's user.

Not run — check before use. discord.js v14, TypeScript, Node 22.

```ts
// src/commands/valheim.ts
import { SlashCommandBuilder, PermissionFlagsBits, type ChatInputCommandInteraction, MessageFlags } from "discord.js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { queryA2sInfo } from "../a2s.js"; // port of the C# A2S code above

const run = promisify(execFile);
const ADMIN_ROLE_ID = process.env.VALHEIM_ADMIN_ROLE_ID!;
let lastRestart = 0;

export const data = new SlashCommandBuilder()
  .setName("valheim")
  .setDescription("Valheim server controls")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild) // admins see it by default; roles can be granted in Integrations
  .addSubcommand((s) => s.setName("status").setDescription("Show players and uptime"))
  .addSubcommand((s) => s.setName("start").setDescription("Start the server"))
  .addSubcommand((s) => s.setName("restart").setDescription("Restart the server (saves first)"));

export async function execute(i: ChatInputCommandInteraction) {
  const sub = i.options.getSubcommand();
  if (sub === "status") {
    try {
      const info = await queryA2sInfo("127.0.0.1", 2457, 3000);
      await i.reply(`🟢 **${info.name}** — ${info.players}/${info.maxPlayers} Vikings online.`);
    } catch {
      await i.reply("🔴 Server is offline or not answering.");
    }
    return;
  }

  // Re-check the role server-side: default permissions can be changed by any server admin.
  const member = await i.guild!.members.fetch(i.user.id);
  if (!member.roles.cache.has(ADMIN_ROLE_ID)) {
    await i.reply({ content: "You need the Server Admin role.", flags: MessageFlags.Ephemeral });
    return;
  }
  if (sub === "restart" && Date.now() - lastRestart < 5 * 60_000) {
    await i.reply({ content: "Restarted less than 5 minutes ago. Try again later.", flags: MessageFlags.Ephemeral });
    return;
  }

  await i.deferReply();
  const verb = sub === "start" ? "start" : "restart";
  try {
    await run("sudo", ["/usr/bin/systemctl", verb, "valheim"], { timeout: 90_000 });
    if (verb === "restart") lastRestart = Date.now();
    await i.editReply(`✅ \`${verb}\` sent by ${i.user}. The server needs about a minute to appear.`);
  } catch (err) {
    await i.editReply(`⚠️ Could not ${verb} the server. Check \`journalctl -u valheim\`.`);
  }
}
```

sudoers line (edit with `visudo -f /etc/sudoers.d/valheim-bot`):

```text
valheimbot ALL=(root) NOPASSWD: /usr/bin/systemctl start valheim, /usr/bin/systemctl stop valheim, /usr/bin/systemctl restart valheim
```

3. **Up/down notices:** poll A2S every 60 s; post only on **state change**, with a 2-check debounce so a slow reply does not spam "offline".
4. Bot structure, permissions and hosting: [[Discord Bots Build Guide]], [[Discord Bot Security, Permissions and Abuse Prevention]].

---

## Feature ideas for this type
1. **One-click install wizard** per game with sane defaults and port check ("Is UDP 2456 reachable from outside?" via a tiny external probe you host).
2. **Scheduled restarts** with in-game countdown broadcasts (15, 5, 1 minute).
3. **Update-when-empty:** check for a new build, wait until 0 players, update, restart.
4. **Crash loop detection:** 3 crashes in 10 minutes → stop restarting, alert, show the last 50 log lines.
5. **Player history:** joins/leaves parsed from logs, playtime per player (respect privacy; let players see their own data).
6. **Mod/plugin manager** for Paper/Fabric or BepInEx with version pinning and rollback.
7. **Backup browser** with one-click restore into a **copy** first.
8. **Whitelist via Discord:** `/whitelist add <name>` gated by a role.
9. **Resource graphs:** CPU, RAM, tick time (Minecraft `mspt` via Paper's `/mspt`), players over time.
10. **Cost saver:** stop the server after 30 minutes empty, start it on `/start` from Discord (good for cloud VMs billed hourly).

## What great looks like (acceptance bar)
- [ ] A non-technical owner can install, start and connect within 10 minutes, with a clear "how friends join" card (IP, port, password hint).
- [ ] RCON and admin APIs are never reachable from the internet; every admin action is authenticated, authorised, rate-limited and audit-logged.
- [ ] Clean shutdown always saves; backups are consistent and restorable, and a restore test has been done.
- [ ] Crash loops stop and alert instead of restarting forever.
- [ ] Updates never happen with players online unless the owner forces them.
- [ ] Works after a host reboot without anyone logging in.
- [ ] Secrets (RCON, server passwords, bot tokens) live in env files or a secret store, never in the repo or the UI.

## Common AI mistakes on game server tools

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Publishing the RCON port (`-p 25575:25575`) | Plaintext password, brute-forceable admin access | Bind to `127.0.0.1` or keep it inside the Docker network |
| A web console that forwards any text to RCON | One XSS or stolen session = full control (`op`, `stop`, file-writing commands on some games) | Named actions with validated parameters; free console only for the owner with re-auth |
| Copying world files while the server writes them | Corrupt region files / databases | Flush-and-pause or stop first |
| Running the server as root in Docker with the Docker socket mounted in the panel | Container escape = host takeover | Non-root user, no socket in internet-facing processes |
| `kill -9` to stop | Loses unsaved progress | SIGINT/SIGTERM or RCON `stop`/`save`, with a timeout before kill |
| Pre-accepting the Minecraft EULA in an installer | The owner must accept it | Show the EULA link and a checkbox |
| Ignoring the A2S challenge | Queries fail on updated servers | Handle `0x41` and resend |
| Restarting on every crash forever | Hides the real problem, burns CPU | Backoff and crash-loop detection |
| Building a hosting business on a game whose rules forbid it | Takedown or legal risk | Read the publisher's server/hosting terms first |

## Pitfalls
- **NAT and CGNAT.** Home hosts behind carrier-grade NAT cannot port-forward. Fix: detect it (external IP ≠ router WAN IP) and suggest a VPS, a tunnel (Playit-style relay services) or the game's own relay/crossplay mode.
- **Firewall forgotten.** UFW/Windows Firewall blocks UDP. Fix: the installer shows the exact rules and offers to add them (with consent).
- **Memory.** Java servers need `-Xms`/`-Xmx` sized below the VPS RAM, leaving room for the OS. Fix: warn when `Xmx` > 75 % of RAM.
- **Time zones.** Scheduled restarts in UTC surprise owners. Fix: store UTC, display local, let the owner pick a zone.
- **Log parsing breaks on updates.** Fix: version-specific parsers with tests, and degrade gracefully.
- **Windows console servers** ignore Ctrl+C sent from a parent without a console. Fix: RCON save + quit, or the game's own shutdown command over stdin.

## Checklist
- [ ] Dedicated non-root user; hardened systemd unit or non-root container.
- [ ] RCON on loopback; strong random password from a secret file.
- [ ] Control API with auth, roles, rate limits and an audit log.
- [ ] Backups: consistent, rotated, offsite, restore-tested.
- [ ] Update flow checks build ID and player count.
- [ ] Crash-loop protection and alerts (Discord webhook or email).
- [ ] Firewall rules documented; only game and panel ports open.
- [ ] Licences of any panel code you reuse checked (AGPL for Pelican).

## Quick reference

| Task | Command |
|---|---|
| Install/update via SteamCMD | `steamcmd +force_install_dir DIR +login anonymous +app_update APPID validate +quit` |
| Minecraft: enable RCON | `server.properties`: `enable-rcon=true`, `rcon.port=25575`, `rcon.password=...` |
| Minecraft: players | RCON `list` |
| Minecraft: safe save | `save-off`, `save-all flush`, (copy), `save-on` |
| Source: auth packet type | `3`; exec `2`; response `0` |
| A2S_INFO request | `FF FF FF FF 54 "Source Engine Query" 00` (+ challenge) |
| systemd logs | `journalctl -u NAME -f` |
| Docker logs | `docker compose logs -f mc` |

## FAQ
**Can I run RCON over the internet with TLS?** Source RCON has no TLS. Tunnel it (SSH, WireGuard) or, better, expose your own HTTPS API.

**How do I get Valheim player counts without RCON?** A2S_INFO on the query port, or parse join/leave lines from the log.

**Is hosting Minecraft servers for money allowed?** Mojang's usage guidelines allow servers to charge for access and cosmetics within limits; pay-to-win sales are restricted (**verify** the current Minecraft Usage Guidelines before monetising). Each other game has its own rules.

**Should a desktop "server manager" auto-start the server at boot?** Only if the owner opts in; use a service or scheduled task, not a hidden window.

**Windows or Linux hosts?** Linux for cost and stability when the game ships a Linux server; Windows when it does not (some Unreal titles ship Windows-only builds).

**Can my panel install mods automatically?** Yes for loader ecosystems with APIs (Modrinth, Thunderstore); pin versions and back up first. See [[Game-Adjacent Tools Build Guide]].

## Unverified / changes fast
- Pterodactyl and Pelican versions/status (secondary source, 2026-10); Pterodactyl licence.
- Game app IDs, default ports, Palworld REST API port and RCON deprecation, Rust WebRCON details, Factorio and ARK save commands.
- Minecraft RCON payload limit and multi-packet behaviour; Valheim A2S behaviour with crossplay.
- Licences of Crafty Controller and WindowsGSM.
- Minecraft Usage Guidelines on monetisation.

## Real-world references
- Repos (check licences): pterodactyl/panel and pterodactyl/wings, pelican-dev/panel, GameServerManagers/LinuxGSM, itzg/docker-minecraft-server, itzg/rcon-cli, crafty-controller. See [[Reference Repos - Websites and Web Apps]] for panel-style UIs.
- Valve Developer Community: "Source RCON Protocol" and "Server queries" pages (protocol tables used above).
- minecraft.wiki: "Java Edition protocol" (Server List Ping), "Server.properties".

## Sources
- DreamHost guide "Pelican or Pterodactyl" (checked 2026-12-01 via search summary): Pelican v1.0.0-rc.1 on 2026-10-10, v2.0 open beta 2026-10-14, PHP 8.4, Pterodactyl v1.15.2 on 2026-10-21 — https://www.dreamhost.com/guides/pelican-panel/pelican-or-pterodactyl/
- Pelican comparison page (AGPLv3, fork origin) — https://pelican.dev/docs/comparison (2026-12, via search).
- Valve Developer Community, Source RCON Protocol — https://developer.valvesoftware.com/wiki/Source_RCON_Protocol (from memory, not re-fetched this session).
- Valve Developer Community, Server queries (A2S, challenge) — https://developer.valvesoftware.com/wiki/Server_queries (from memory).

## Related
- [[App Types Playbook MOC]] · [[Discord Bots Build Guide]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Game-Adjacent Tools Build Guide]] · [[Game Mods and Modding Tools Build Guide]] · [[Steam Tools Build Guide]]
- [[Windows Services Build Guide]] · [[Deploying Backends Docker PaaS and VPS]] · [[Backups and Disaster Recovery]]
- [[Multiplayer Netcode]] · [[Game Backends beyond Roblox]] · [[Admin Back-Office]]
