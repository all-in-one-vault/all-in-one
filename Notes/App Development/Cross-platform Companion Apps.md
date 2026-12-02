---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, companion-apps]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "How to pair a desktop app (Tauri, Electron, native Windows/.NET) with a mobile companion: second-screen, remote-control and same-data patterns, cloud relay vs LAN direct vs hybrid, safe QR pairing with encrypted channels, shared protocol schemas, Supabase Realtime relay code, platform gotchas and cross-device monetisation."
use-when: ["adding a phone companion to a PC utility or game tool", "letting a phone control a desktop app over Wi-Fi", "pairing devices with a QR code safely", "choosing between a cloud relay and a LAN connection", "sharing types and protocol code between desktop and mobile"]
stack: [expo, react-native, tauri, electron, dotnet, websocket, supabase-realtime, zod, typescript]
level: advanced
verified: 2026-11-28
---

# Cross-platform Companion Apps

> [!summary] TL;DR
> - **Default: cloud relay + sync** (Supabase Realtime, Convex, or your WebSocket server). Works across networks, gives you multi-device data, simplest to reason about.
> - **Add a paired LAN link** only for low-latency second-screen or remote-control features (live stats, switching audio outputs, starting a timer).
> - **Pairing:** a one-time code + key exchange shown as a **QR on the desktop**, single-use, expires in ~2 min, rate-limited; store the peer's identity in Keychain/Keystore; make pairings revocable.
> - **Never run an unauthenticated LAN server**, and never send secrets over plain `ws://`. Use a vetted library (libsodium sealed boxes / Noise) for encryption.
> - **Share one protocol schema** (Zod in TypeScript, or JSON Schema for a .NET desktop) with a `protocolVersion` in every message.
> - **iOS:** Local Network permission prompt, sockets suspended in the background; **Windows:** firewall prompt, allow Private networks only; **games:** no memory reading or injection.

## Use this note when
- You have (or plan) a desktop app and want a phone app that talks to it or shares its data.
- **Read instead:** [[Mobile Companion Apps Build Guide]] for the app-type playbook; [[Offline-first and Sync]] for the sync engine; [[IPC and Background Workers]] and [[Tray Startup Single Instance and Hotkeys]] for the Windows side; [[Client-Server Architecture and Remote Security]] for remote-access security; [[Overlays, FPS Counters and Anti-Cheat Safety]] before reading anything from a running game.

Typical cases: a Windows tray tool (audio switcher, focus timer, screenshot tool) or game utility with a phone dashboard or remote, a security app (file encryptor, password manager) with desktop and mobile clients, a notes or habit app that syncs everywhere.

## What the companion is for

| Pattern | Example | Data flow |
|---|---|---|
| **Second screen** | Phone shows live stats/timers from the PC app during a game | Desktop → phone, low latency, while both are running |
| **Remote control** | Phone triggers actions on the desktop (start a recording, switch the audio output, start a focus timer) | Phone → desktop commands |
| **Same data everywhere** | Notes, recipes, workout plans, saved presets on every device | Both ways, via sync, works when the other device is off |
| **Hand-off** | Start on phone, continue on desktop (QR or link) | One-off transfer |
| **Notifications** | "Your render finished", "Audio profile applied" | Desktop → backend → push to phone |

The first two need the devices to talk to each other *now*. The third needs a sync backend so it works when the other device is off. Many apps need both.

## Architecture options

| Option | How | Pros | Cons | Use for |
|---|---|---|---|---|
| **A. Cloud relay** | Both apps talk to your backend (Supabase Realtime, Convex, WebSockets on your server) | Works across networks, simplest to reason about, gives you sync too | Needs accounts and a server; latency of a round trip; server costs | Same-data-everywhere, most apps |
| **B. Local network direct** | Desktop runs a small server; phone finds it via mDNS/Bonjour or a QR code and connects over the LAN | Fast, no server, works without accounts, private | Same Wi-Fi only; firewalls, client isolation on public/corporate Wi-Fi; permission prompts | Live second screen, remote control |
| **C. Hybrid** | Try LAN first, fall back to cloud relay | Best UX | Two code paths to test | Polished paid apps |
| **D. Sync only** | No live link; both read/write a synced store | Simple | Not real-time | Notes, trackers |

```mermaid
flowchart LR
    subgraph Home Wi-Fi
        D[Desktop app<br/>Tauri / Electron / native] <-- "B: WebSocket over LAN<br/>(paired, encrypted)" --> P[Phone app<br/>Expo / native]
    end
    D <-- "A: realtime channel" --> C[(Backend<br/>Supabase / Convex)]
    P <-- "A: realtime channel" --> C
    W[Web app] <--> C
```

## Decision guide

| Requirement | Choose |
|---|---|
| Must work when the PC is off | A or D (sync) |
| Live data under ~100 ms | B (LAN) |
| No accounts wanted | B only |
| Users on campus/hotel/corporate Wi-Fi | A (client isolation blocks B) |
| End-to-end encrypted data (password manager, private journal) | D with end-to-end encrypted items; LAN only for optional local sync |
| Tray-tool remote (switch audio profiles, start a timer) | B for instant switching, A as fallback; desktop applies changes, phone only sends commands |
| Gaming stats second screen | B from data the game exposes officially, or the desktop app's own counters |

## Pairing devices safely (option B)

```mermaid
sequenceDiagram
    participant D as Desktop
    participant P as Phone
    D->>D: generate one-time pairing code + key pair
    D->>P: show QR: {host, port, pairingCode, desktopPublicKey, protocolVersion}
    P->>D: connect, send phonePublicKey + pairingCode
    D->>D: check code (single use, expires in ~2 min, rate-limited)
    D-->>P: accept; both derive a shared session key
    P->>P: store desktop identity in Keychain/Keystore
    D->>D: store phone in "Paired devices" list (revocable)
    Note over D,P: later connections authenticate with the stored keys, no QR needed
```

Rules:
- **Never run an unauthenticated server on the LAN.** Anyone on the same Wi-Fi (a café, a LAN party) can reach it.
- **Pair with something the user sees** (a QR code or a short code shown on the desktop), not with discovery alone.
- **Encrypt the channel.** Plain `ws://` on a LAN is readable by others on the network. Use a vetted library for the key exchange and encryption (libsodium-style sealed boxes, or a Noise-protocol implementation), rather than inventing a protocol (see [[Crypto Libraries - Don't Roll Your Own]]).
- **Make pairings revocable** from both sides ("Paired devices" screen).
- **Version the protocol** (`protocolVersion` in every message) so old phones and new desktops fail clearly instead of strangely.
- **For end-to-end encrypted apps** (password managers, private journals, file lockers), the companion should sync *encrypted* data only; decryption happens on each device with the user's key (see [[Password Manager Architecture]] for the full pattern).
- **Bind to the LAN interface only** (not `0.0.0.0` on a public network), and stop listening when the user turns the companion feature off.

QR payload example (keep it small so the code scans easily):

```text
loadoutpal://pair?v=3&h=192.168.1.20&p=47123&c=K7Q2-9XMA&k=<base64url desktop public key>
```

## Shared code

Keep a shared TypeScript package (as in [[Full-stack Starter Template for a Solo Dev]]) for:
- message schemas (Zod) and the protocol version;
- API client and data types;
- business rules that must match (for example build-calculation logic in a gaming utility).

Not run — check before use.
```ts
// packages/shared/src/companion.ts
import { z } from "zod";
export const PROTOCOL_VERSION = 3;

export const Msg = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hello"), v: z.number(), deviceName: z.string().max(60) }),
  z.object({ type: z.literal("stats"), v: z.number(), fps: z.number(), sessionMin: z.number() }),
  z.object({ type: z.literal("command"), v: z.number(), name: z.enum(["start_timer", "switch_profile"]), arg: z.string().max(100).optional() }),
]);
export type Msg = z.infer<typeof Msg>;

// Both sides: parse every incoming message; drop anything that fails or has the wrong version.
export function parseMsg(raw: string): Msg | null {
  try {
    const m = Msg.parse(JSON.parse(raw));
    return m.v === PROTOCOL_VERSION ? m : null;
  } catch { return null; }
}
```

For a **.NET desktop** (WinUI/WPF), generate JSON Schema from the Zod schemas (for example with `zod-to-json-schema`) and validate on the C# side with a schema library, or hand-write matching records and test both sides against the same sample JSON files.

**Stack combinations that work:**

| Desktop | Mobile | Notes |
|---|---|---|
| Tauri 2 | Tauri 2 mobile | One codebase; mobile plugin coverage lagged desktop at 2.0 launch, so check the plugins you need |
| Tauri 2 or Electron | Expo | Share a TS package; most flexible; Expo for store polish (purchases, push) |
| Native Windows (WinUI/.NET) | Expo or native | Share only the protocol (JSON schema); see [[Windows Desktop Stack Picks]] |
| Native Windows (.NET) | .NET MAUI | Share C# models and protocol code directly |
| Web app (Next.js) | Expo | Same backend and auth; the "desktop" is a browser tab or PWA |

## Option A in code: Supabase Realtime relay

Both apps subscribe to a private channel per user; the desktop broadcasts stats and listens for commands. RLS-style authorisation for Realtime channels is configured in Supabase (private channels with policies on `realtime.messages`; check the Realtime authorization docs).

Not run — check before use.
```ts
// phone side (Expo)
import { supabase } from "@/api/supabase";
import { parseMsg, PROTOCOL_VERSION } from "@shared/companion";

export function connectRelay(userId: string, onStats: (fps: number) => void) {
  const channel = supabase.channel(`companion:${userId}`, { config: { private: true } });
  channel
    .on("broadcast", { event: "msg" }, ({ payload }) => {
      const m = parseMsg(JSON.stringify(payload));
      if (m?.type === "stats") onStats(m.fps);
    })
    .subscribe();
  return {
    switchProfile: (name: string) =>
      channel.send({ type: "broadcast", event: "msg",
        payload: { type: "command", v: PROTOCOL_VERSION, name: "switch_profile", arg: name } }),
    close: () => supabase.removeChannel(channel),
  };
}
```

The desktop does the same with `supabase-js` (Tauri/Electron) or the Supabase C# client (.NET), and **only acts on commands from its own user's channel**, re-validating each one (allow-listed profile names, rate limit).

## Option B in code: phone side of a LAN link

Not run — check before use. (Encryption is shown as a placeholder: use a vetted library's authenticated encryption with the session key from pairing.)
```ts
// src/companion/lan.ts (Expo)
import * as SecureStore from "expo-secure-store";
import { parseMsg, PROTOCOL_VERSION, type Msg } from "@shared/companion";
import { seal, open } from "./crypto";             // wraps a vetted libsodium binding; not hand-rolled

export async function connectLan(onMsg: (m: Msg) => void) {
  const peer = JSON.parse((await SecureStore.getItemAsync("paired_desktop")) ?? "null");
  if (!peer) throw new Error("Not paired");
  const ws = new WebSocket(`ws://${peer.host}:${peer.port}`);   // transport; payloads are encrypted below
  ws.onopen = () => ws.send(seal(peer.sessionKey,
    JSON.stringify({ type: "hello", v: PROTOCOL_VERSION, deviceName: "My phone" })));
  ws.onmessage = (e) => {
    const plain = open(peer.sessionKey, e.data as string);       // returns null if auth tag fails
    const m = plain ? parseMsg(plain) : null;
    if (m) onMsg(m);
  };
  return ws;
}
```

Scanning the pairing QR with `expo-camera`:

Not run — check before use.
```tsx
import { CameraView, useCameraPermissions } from "expo-camera";

export function PairScreen({ onCode }: { onCode: (url: string) => void }) {
  const [perm, request] = useCameraPermissions();
  if (!perm?.granted) return <Button title="Allow camera to scan the code on your PC" onPress={request} />;
  return (
    <CameraView
      style={{ flex: 1 }}
      barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      onBarcodeScanned={({ data }) => { if (data.startsWith("loadoutpal://pair?")) onCode(data); }}
    />
  );
}
```

## Platform gotchas

- **iOS local network permission:** browsing Bonjour services or connecting to LAN addresses triggers a one-time system prompt. You need an `NSLocalNetworkUsageDescription` string and, for Bonjour, the service types in `NSBonjourServices`. If the user denies it, LAN features fail until they change it in Settings, so explain it in your own screen first (like push priming in [[Retention Onboarding and Push]]). (From general knowledge of Apple's TN3179 technote; the technote's text didn't load when checked for this note.)
- **iOS background:** sockets are suspended soon after the app leaves the foreground. A "second screen" companion works while it's open; for alerts when it's closed, send a push via your backend (see [[Push Notifications and Deep Links]]).
- **Android:** use `NsdManager` for service discovery; foreground services are needed for long-running connections and come with their own policy declarations on Play. Android 9+ blocks cleartext HTTP by default; WebSocket to a LAN IP may need a network security config exception for that host (payloads still encrypted).
- **Windows firewall:** the first time the desktop app listens on a port, Windows asks whether to allow it on private/public networks. Tell users to allow "Private networks" only. See [[Tray Startup Single Instance and Hotkeys]] and [[Notifications Settings Logging and System Integration]] for related desktop plumbing.
- **Wi-Fi client isolation:** many public, hotel and corporate networks block device-to-device traffic. Offer the cloud relay or a "connect by code" fallback.
- **Games and anti-cheat:** a companion that reads game memory or injects into the game process can get users banned. Use official APIs, game-provided telemetry, log files the game writes for players, or user input only (see [[Anti-Cheat Compatibility Checklist]] and [[Game Detection and Per-Game Profiles]]).
- **Store rules:** a mobile companion that's useless without the desktop app should say so clearly in its listing, and still be reviewable (give Apple a demo mode or video).
- **mDNS on Windows:** Windows supports mDNS name resolution, but Bonjour service advertising from a .NET app usually needs a library; QR-only pairing avoids discovery entirely.

## Worked example: audio-switcher tray tool + phone remote

1. Desktop (.NET, tray) keeps named audio profiles ("Headset", "Speakers", "Stream": output device + volume) (see [[Tray Startup Single Instance and Hotkeys]] for the tray side).
2. User enables "Phone remote" in desktop settings → desktop starts a LAN listener on a random port, shows the QR.
3. Phone (Expo) scans, pairs, stores the desktop identity.
4. Phone lists profiles (`profiles_list` message), sends `switch_profile` commands; desktop validates the name and applies it with its existing audio-device code.
5. Desktop broadcasts `profile_applied` back; phone shows a toast.
6. Optional cloud relay: profiles sync via Supabase so the phone can edit them when the PC is off; the desktop applies changes when it next starts.
7. Pro unlock (more profiles, per-app routing) bought on either side unlocks both via the server's entitlements table.

**Desktop side in .NET (steps 2 and 4 in code).** An ASP.NET Core WebSocket endpoint hosted inside the tray app. Message encryption and the pairing check are left as calls to your vetted crypto wrapper.

Not run — check before use.

```csharp
// desktop/src/AudioSwitch.Companion/LanHost.cs
using System.Net;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;

public sealed class LanHost(IProfileService profiles, IPairingStore pairing, ISessionCrypto crypto)
{
    private WebApplication? _app;

    public async Task StartAsync(IPAddress lanAddress, int port, CancellationToken ct)
    {
        var builder = WebApplication.CreateSlimBuilder();
        builder.WebHost.ConfigureKestrel(k => k.Listen(lanAddress, port)); // LAN interface only, not 0.0.0.0
        _app = builder.Build();
        _app.UseWebSockets(new WebSocketOptions { KeepAliveInterval = TimeSpan.FromSeconds(20) });

        _app.Map("/ws", async (HttpContext ctx) =>
        {
            if (!ctx.WebSockets.IsWebSocketRequest) return Results.BadRequest();
            var deviceId = ctx.Request.Query["d"].ToString();
            if (!pairing.IsKnown(deviceId)) return Results.Unauthorized();
            using var ws = await ctx.WebSockets.AcceptWebSocketAsync();
            await PumpAsync(ws, deviceId, ctx.RequestAborted);
            return Results.Empty;
        });
        await _app.StartAsync(ct);
    }

    private async Task PumpAsync(WebSocket ws, string deviceId, CancellationToken ct)
    {
        var buffer = new byte[8 * 1024];                                      // cap message size
        while (ws.State == WebSocketState.Open && !ct.IsCancellationRequested)
        {
            var result = await ws.ReceiveAsync(buffer, ct);
            if (result.MessageType == WebSocketMessageType.Close || !result.EndOfMessage) break;
            var plain = crypto.Open(deviceId, buffer.AsSpan(0, result.Count)); // null if auth tag fails
            if (plain is null) break;
            using var doc = JsonDocument.Parse(plain);
            var root = doc.RootElement;
            if (root.GetProperty("v").GetInt32() != 3) break;                  // protocolVersion
            if (root.GetProperty("type").GetString() == "command" &&
                root.GetProperty("name").GetString() == "switch_profile")
            {
                var name = root.GetProperty("arg").GetString() ?? "";
                var ok = profiles.TryApply(name);                              // only known profile names
                var reply = JsonSerializer.Serialize(new { type = "profile_applied", v = 3, name, ok });
                await ws.SendAsync(crypto.Seal(deviceId, Encoding.UTF8.GetBytes(reply)),
                                   WebSocketMessageType.Text, true, ct);
            }
        }
    }

    public Task StopAsync() => _app?.StopAsync() ?? Task.CompletedTask;   // when the user turns the feature off
}
```

Note the phone side above sends text frames; agree whether encrypted frames are base64 text or binary, and write it in the protocol schema.

**When it doesn't connect (support table for step 3).**

| Symptom | Likely cause | What the app should say |
|---|---|---|
| Phone times out, desktop shows nothing | Windows Firewall blocked the app, or network marked "Public" | "On your PC, allow AudioSwitch on Private networks, and set this Wi-Fi to Private." |
| Works at home, not at work/hotel | Wi-Fi client isolation | "This network blocks devices talking to each other. Use cloud connect." |
| iOS never connects, no error | Local Network permission denied | "Turn on Local Network for AudioSwitch Remote in Settings." + Settings link |
| Connected, then drops after a minute | Phone backgrounded (iOS) or PC sleep | Reconnect on foreground; show "Reconnecting…" |
| "Version mismatch" | Old phone app or old desktop app | Say which side to update |
| Pairing code rejected | Expired (2 min) or already used | "Code expired — show a new code on your PC." |
| PC on Ethernet, phone on Wi-Fi, different subnets | Router puts them on separate subnets or a guest network | "Your phone and PC are on different networks." |

## What great looks like (companion acceptance bar)

- [ ] **Pairing takes under 30 seconds** from "Add device" on the PC to the first live data on the phone, with no typing of IP addresses.
- [ ] **The connection state is always visible and honest:** one of `Not paired`, `Searching`, `Connecting`, `Connected (LAN)`, `Connected (cloud)`, `PC asleep or offline`, `Needs update`. Never an endless spinner.
- [ ] **Commands feel instant:** the phone shows an optimistic pressed/pending state within 100 ms and confirms or reverts when the desktop replies (timeout 3–5 s).
- [ ] **Reconnects by itself** on app foreground, network change and PC wake, with exponential backoff and jitter; no user action needed.
- [ ] **Revocation works both ways** and takes effect immediately (the revoked device's next message is rejected).
- [ ] **No plaintext secrets on the wire** (packet capture test), no unauthenticated port, bound to the LAN interface only.
- [ ] **Useful when the PC is off:** last known data shown with a timestamp, and either sync or a clear "Turn on your PC" state.
- [ ] **Store review can test it:** a demo mode that simulates the desktop, mentioned in review notes.
- [ ] **Accessible remote:** large touch targets (≥ 44 pt / 48 dp), VoiceOver/TalkBack labels on every control, state changes announced.
- [ ] **Looks native on the phone:** see [[Sleek Mobile App UI References]] for control-surface and dashboard patterns; respect dark mode and Dynamic Type.

## Connection state machine (phone side)

Model the link as an explicit state machine instead of scattered booleans. It removes the "spinner forever" class of bugs and makes the UI copy obvious.

Not run — check before use.

```ts
// src/companion/link.ts — framework-agnostic; drive it from LAN and relay transports
export type LinkState =
  | { kind: "unpaired" }
  | { kind: "connecting"; via: "lan" | "cloud"; attempt: number }
  | { kind: "connected"; via: "lan" | "cloud"; since: number }
  | { kind: "offline"; lastSeen: number | null }       // PC asleep or unreachable
  | { kind: "needs_update"; side: "phone" | "desktop" };

type Event =
  | { type: "PAIRED" } | { type: "UNPAIRED" }
  | { type: "LAN_OK" } | { type: "LAN_FAIL" }
  | { type: "CLOUD_OK" } | { type: "CLOUD_FAIL" }
  | { type: "VERSION_MISMATCH"; side: "phone" | "desktop" }
  | { type: "FOREGROUND" } | { type: "DISCONNECTED" };

export function next(s: LinkState, e: Event, now = Date.now()): LinkState {
  switch (e.type) {
    case "UNPAIRED": return { kind: "unpaired" };
    case "VERSION_MISMATCH": return { kind: "needs_update", side: e.side };
    case "PAIRED":
    case "FOREGROUND":
      return s.kind === "unpaired" && e.type === "FOREGROUND" ? s : { kind: "connecting", via: "lan", attempt: 1 };
    case "LAN_OK": return { kind: "connected", via: "lan", since: now };
    case "CLOUD_OK": return { kind: "connected", via: "cloud", since: now };
    case "LAN_FAIL":
      return { kind: "connecting", via: "cloud", attempt: s.kind === "connecting" ? s.attempt : 1 };
    case "CLOUD_FAIL":
    case "DISCONNECTED": {
      const lastSeen = s.kind === "connected" ? now : s.kind === "offline" ? s.lastSeen : null;
      return { kind: "offline", lastSeen };
    }
  }
}

// Backoff for retries from "offline": 1s, 2s, 4s … capped at 30s, with ±20% jitter
export const backoffMs = (attempt: number) =>
  Math.min(30_000, 1000 * 2 ** (attempt - 1)) * (0.8 + Math.random() * 0.4);
```

| State | UI copy | Primary action |
|---|---|---|
| `unpaired` | "Connect to your PC" | Scan code |
| `connecting` (lan) | "Looking for your PC on this Wi-Fi…" | none (auto) |
| `connecting` (cloud) | "Connecting through the internet…" | none (auto) |
| `connected` | Green dot + "Connected" (subtle; show via LAN/cloud only in a details sheet) | — |
| `offline` | "PC asleep or offline — last seen 14:32" | Retry / Wake help |
| `needs_update` | "Update the desktop app to keep using the remote" | Open help page |

## Native surfaces that make a companion feel premium

| Surface | Platform | Good companion use | Notes |
|---|---|---|---|
| **Home-screen widget** | iOS WidgetKit, Android Glance/App Widgets (`expo-widgets` on Android in Expo SDK 58) | Current profile, focus timer remaining, last render status | Widgets show snapshots; refresh via timeline/WorkManager or push, not live sockets |
| **Interactive widget buttons / Controls** | iOS 17+ App Intents buttons; iOS 18+ Control Center controls (general knowledge) | One-tap "Switch to Headset" | The intent calls your backend or a cached LAN link; keep it idempotent |
| **Live Activity / Dynamic Island** | iOS ActivityKit | "Export 63% — 2 min left" for a long desktop job | Update with ActivityKit push notifications from your backend; don't spam (guideline change 2026-06 bans promotional/spam Live Activities) |
| **Quick Settings tile** | Android `TileService` | Toggle a desktop mode from the shade | Needs a reachable link or relay |
| **Shortcuts / App Intents / Siri** | iOS App Intents (`expo-app-intents` alpha in SDK 58) | "Start focus timer on my PC" | Expose the same allow-listed commands |
| **Watch app** | watchOS / Wear OS | Glanceable timer, one remote button | See [[Wearables and TV Apps]] |

**Android foreground services:** since Android 14, a foreground service must declare a `foregroundServiceType` (for example `connectedDevice`, `dataSync`) and the matching permission, and Play asks for a declaration of why (general knowledge; check current Play policy). For a companion, prefer short-lived connections while the app is open plus push for background alerts.

## Second worked example — a Roblox game's player companion app

**Goal:** a mobile app where players of a Roblox experience see their stats and receive "your crop is ready" alerts. There is no desktop app here: the "other side" is the game server, and the link goes through the developer's own backend.

```mermaid
flowchart LR
    G[Roblox game servers] -- "HttpService POST (game events, signed)" --> B[(Your backend)]
    B -- "Open Cloud API (server-side key)" --> R[Roblox Open Cloud<br/>DataStores / Messaging]
    P[Phone app] -- "HTTPS (user session)" --> B
    B -- push --> P
```

1. **Account link:** the player signs in on the phone with their Roblox account via Roblox's OAuth 2.0 (Sign in with Roblox) in the system browser with PKCE. The backend stores `robloxUserId` from the verified token. Never ask for Roblox passwords or cookies (that breaks Roblox terms and is a security risk).
2. **Reading stats:** the backend reads the player's DataStore entry through Open Cloud with an API key scoped to read-only on that one data store, stored server-side only. The phone never sees the key. Cache for 30–60 s.
3. **Alerts:** the game server calls the backend (`HttpService:PostAsync`) when a timer completes, with an HMAC signature using a secret kept in the game's server-side secrets store; the backend verifies it and sends a push. See [[Push Notifications and Deep Links]].
4. **Commands from phone to game (optional):** only through the backend, which publishes to the experience via Open Cloud Messaging; the game validates and rate-limits like any remote. Never let the phone grant items directly: the game server stays the authority and accepts only allow-listed, rate-limited messages (the same idea as [[Discord Bot Security, Permissions and Abuse Prevention]]).
5. **Store/policy notes:** don't sell Roblox items or Robux-equivalents in the mobile app; follow Roblox's terms for third-party apps and both stores' rules on digital goods ([[Store Fees and Alternative Distribution 2026]]). Make it clear the app is unofficial if it is, and don't use Roblox trademarks in the app name.

The same shape (game or bot server → your backend → phone) works for a Discord bot companion ([[Discord Bot Architecture and Scaling]]).

## Common AI mistakes when building companions

| Mistake | Fix |
|---|---|
| Starts an HTTP server on `0.0.0.0` with no auth "for testing" and never removes it | Pairing + per-device keys from day one; bind to the LAN address |
| Uses mDNS discovery as the trust step | Discovery finds; pairing trusts |
| Sends shell commands or file paths from the phone | Allow-listed command enum validated on the desktop |
| Embeds a single API key for the relay in both apps | Per-user auth; private channels with policies |
| Keeps a WebSocket open in the iOS background and expects it to work | Foreground-only link + push for background |
| Hard-codes the PC's IP | Store host from the QR; re-resolve on failure; offer re-pair |
| Ignores version skew | `protocolVersion` in every message, `needs_update` state |

## Monetisation across devices

- One account, one entitlement: buy on mobile (RevenueCat) or desktop/web (Stripe), and unlock everywhere by checking your server's `entitlements` table (see [[Monetisation and Payments]] and [[Backend Services and Auth]]).
- Apple rules apply to unlocking digital features *inside the iOS app*; selling a desktop licence on your website is separate (see [[Selling Apps MOC]] and [[Store Fees and Alternative Distribution 2026]]). A free companion that unlocks via an account bought elsewhere is common, but the iOS app must not link or steer to outside purchases except where the current rules allow.

## Testing

- [ ] Pair, unpair, re-pair; revoke from each side.
- [ ] Expired and reused pairing codes rejected; brute-force attempts rate-limited.
- [ ] Old phone app + new desktop (protocol version mismatch) fails with a clear message.
- [ ] Wi-Fi with client isolation → relay fallback works.
- [ ] iOS Local Network permission denied → explanation + Settings link.
- [ ] Phone backgrounded mid-session → reconnects on foreground.
- [ ] Packet capture shows no plaintext payloads.

## Pitfalls
- **Discovery without pairing.** Auto-connecting to anything advertising your service lets strangers control the desktop.
- **Commands that do too much.** Allow-list commands and arguments; never accept file paths or shell strings from the phone.
- **One shared secret for all users** baked into the app. Each pairing must have its own keys.
- **Assuming the phone stays connected.** iOS suspends it; design for reconnects.
- **Building both apps at once.** Ship the desktop (or mobile) app first, then the companion once people use it.
- **Listening on all interfaces.** `ListenAnyIP` exposes the port on every adapter including VPNs and public hotspots; bind to the chosen LAN address.
- **No size limits on messages.** Cap frame size (e.g. 8 KB) so a malformed client can't exhaust memory.
- **Ignoring PC sleep.** A sleeping PC drops the link; the phone should show "PC asleep or offline", not spin forever.

## FAQ

**Cloud relay or LAN for a tray-tool remote?**
LAN for instant switching at home with no account; add a cloud relay only if users want to edit profiles when the PC is off or are on networks with client isolation.

**Do I need an account system for a companion app?**
Not for LAN-only. You need accounts once you add a cloud relay, sync or cross-device purchases.

**Can the phone change PC settings (audio device, display, files) directly?**
No. The phone sends an allow-listed command; the desktop app applies it with its own code, so the phone never gets direct access to the PC.

**How do I encrypt the LAN link without inventing crypto?**
Use a vetted library: libsodium (sealed boxes / secretbox) or a Noise-protocol implementation, or TLS with a self-signed certificate pinned via the pairing QR. See [[Crypto Libraries - Don't Roll Your Own]].

**Will Apple approve an app that needs a Windows PC?**
Usually yes if the listing says so clearly and reviewers can see it work (demo mode or a video in review notes). See [[Shipping to the App Stores]].

**Should the companion be .NET MAUI so I can share C#?**
Only if sharing code outweighs Expo's stronger purchase, push and build tooling. A JSON Schema protocol shared between C# and TypeScript covers most needs; see [[Choosing an App Stack]].

**How do purchases work across phone and PC?**
Either recognise the desktop licence over the paired link or use one server-side entitlement for both. In the iOS app, don't link to outside purchases except where current rules allow; see [[Mobile Companion App Selling Tied to a Desktop Licence]].

**What if the game's anti-cheat flags the companion?**
The companion never touches the game; only the desktop app runs on the PC, and it should use official APIs and no memory reading or injection. See [[Anti-Cheat Compatibility Checklist]].

**Can a widget or Control Center button talk to the PC directly?**
Widgets and controls run in short-lived extensions. Make the action call your backend relay (or a cached LAN endpoint with a short timeout) and return quickly; show the result on the next widget refresh.

**How do I show progress of a long desktop job on the lock screen?**
A Live Activity on iOS (updated by ActivityKit push from your backend when the desktop reports progress) or an ongoing notification with progress on Android. Keep updates under the platform's rate budget.

**Should I use Bluetooth instead of Wi-Fi?**
Only for accessories or when there is no network. BLE pairing, background rules and throughput limits add a lot of work; LAN or relay covers PC companions.

## Unverified / changes fast
- TN3179 specifics (the technote didn't load when checked).
- Supabase Realtime private-channel authorisation configuration names.
- `expo-camera` barcode API props in SDK 58.
- `WebApplication.CreateSlimBuilder` + WebSockets in .NET 10/11 (should work; check the ASP.NET Core docs for your version).
- Roblox Open Cloud scopes, OAuth flow details and Messaging API names in the second worked example (general knowledge; check create.roblox.com docs).
- iOS Control Center controls (iOS 18+) and Android 14 foreground service type rules are general knowledge, not re-checked 2026-12-01.
- `expo-widgets` (Android) and `expo-app-intents` (alpha) come from the Expo SDK 58 changelog (checked 2026-12-01).

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — desktop utilities with companion or remote features.
- [[Reference Repos - Mobile Apps]] — mobile apps to borrow pairing and reconnect UX from.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how shipped apps link desktop and mobile.
- [[Standards, RFCs and Specs Every App Developer Meets]] — WebSocket (RFC 6455), mDNS/DNS-SD (RFC 6762/6763).
- ASP.NET Core WebSockets: https://learn.microsoft.com/en-us/aspnet/core/fundamentals/websockets
- RFC 6455, The WebSocket Protocol: https://www.rfc-editor.org/rfc/rfc6455
- Supabase Realtime authorization: https://supabase.com/docs/guides/realtime/authorization
- libsodium documentation: https://doc.libsodium.org/

## Sources
- https://v2.tauri.app/blog/tauri-20/ (checked 2026-11)
- https://v2.tauri.app/blog/ (2026-11)
- https://v2.tauri.app/start/create-project/ (2026-11)
- https://expo.dev/changelog/sdk-58 (2026-11)
- https://supabase.com/docs/guides/database/postgres/row-level-security (2026-11)
- https://docs.convex.dev/functions/query-functions (2026-11)
- https://docs.expo.dev/versions/latest/sdk/securestore/ (2026-11)
- https://supabase.com/docs/guides/realtime/authorization (general knowledge, not re-fetched)
- https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy (did not load)

- https://expo.dev/changelog/sdk-58.md — expo-widgets, expo-app-intents (2026-12-01)
- https://create.roblox.com/docs/cloud (general knowledge, not re-fetched)

## Related
- [[Sleek Mobile App UI References]] · [[Discord Bot Architecture and Scaling]] · [[Tray Utilities and Background Helpers Build Guide]] · [[Testing Mobile Companion Apps]]
- [[Web and Desktop Frameworks]] · [[Mobile Frameworks]] · [[Offline-first and Sync]] · [[Full-stack Starter Template for a Solo Dev]] · [[App Security Basics]] · [[Push Notifications and Deep Links]] · [[Mobile Companion Apps Build Guide]] · [[Desktop App Engineering MOC]] · [[Password Manager Architecture]] · [[Wearables and TV Apps]] · [[App Development MOC]]
- [[Home-screen Widgets and Live Activities]] — WidgetKit, Glance, expo-widgets and home_widget in depth
