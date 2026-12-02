---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, mobile-companion]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build a phone companion for a Windows desktop app: connection models (LAN, relay, push), a QR-paired LAN remote served by ASP.NET Core inside the desktop app (REST + live WebSocket stats), security rules, and when to move to a native MAUI/Flutter/React Native app."
use-when: ["adding a phone remote or second screen to a desktop app", "pairing a phone with a PC by QR code", "choosing between LAN, cloud relay and push notifications", "deciding whether a companion needs a native app"]
stack: [csharp, aspnet-core, websockets, pwa, dotnet-maui, flutter, react-native]
level: intermediate
---

# Mobile Companion Apps Build Guide

> [!summary] TL;DR
> - The phone is an **extra surface** for the desktop product: remote, second screen, "job done" alerts. The desktop app stays the main product.
> - Start with **LAN direct + a web page served by the desktop app** (ASP.NET Core inside the app). No store, no server, buildable in an evening.
> - **Pair with a QR code** carrying a random token in the URL **fragment** (`#t=...`), authenticate every request, compare tokens in constant time.
> - LAN listening is **off by default**, on only when the user enables the companion; plain HTTP is readable on the network, so anything sensitive needs TLS or an end-to-end-encrypted relay.
> - Go native (.NET MAUI, Flutter, React Native) only for push, widgets, background work or store discoverability.

## Use this note when
- You want a phone to control or show data from your PC app.
- Wrong note? General mobile material (framework choice, store submission, push, retention) is in [[Cross-platform Companion Apps]], [[Mobile Frameworks]] and [[Shipping to the App Stores]]. Installable web apps in general are [[Web Apps and PWAs Build Guide]].

Part of [[App Types Playbook MOC]].

---

## Decision guide: connection model

| Model | How | Good for | Cost |
|---|---|---|---|
| **LAN direct** | Desktop app runs a small HTTP/WebSocket server; phone connects to `http://<pc-ip>:<port>` after pairing | Remotes, second screens, anything at home | Free, no server |
| **Cloud relay** | Both connect out to your backend, which forwards messages | Remote access from anywhere | You run a server ([[Backend Services and Auth]]) |
| **Push only** | Desktop app calls your backend, which sends FCM/APNs | "Your render finished" alerts | Small server + store accounts |
| **Peer-to-peer (WebRTC)** | Signalling server, then direct connection | Low-latency remote from anywhere | Signalling + TURN costs (from memory) |

Start with **LAN direct and a phone web page**. Move to native only when needed.

## Architecture
```mermaid
flowchart LR
    Phone[Phone browser / PWA] -- "HTTP + token" --> Kestrel[Kestrel inside desktop app]
    Phone -- "WebSocket /ws" --> Kestrel
    Kestrel --> Core[App core<br/>ProfileService, Stats]
    Settings[Settings window<br/>QR code + on/off] --> Kestrel
```

## Folder layout (inside the desktop solution)
```text
MyApp/
  src/MyApp.Core/            # ProfileService, StatsService (no UI)
  src/MyApp.Desktop/         # WPF + tray
  src/MyApp.Companion/       # Kestrel host, endpoints, phone page (wwwroot/)
    CompanionServer.cs
    wwwroot/index.html  manifest.webmanifest  icon-192.png
```

---

## Minimal working example: phone remote for a desktop utility

### Desktop side: ASP.NET Core minimal API hosted inside your app
Not run — check before use.
```csharp
// In a .NET 10 desktop app: add <FrameworkReference Include="Microsoft.AspNetCore.App" /> to the csproj
using System.Security.Cryptography;
using System.Text;

var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)); // show as a QR code in the settings window
var builder = WebApplication.CreateSlimBuilder();
builder.WebHost.UseUrls("http://0.0.0.0:5719"); // LAN; Windows will show a firewall prompt
var app = builder.Build();

static bool TokenMatches(string? given, string expected) =>
    given is not null &&
    CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(given), Encoding.UTF8.GetBytes(expected));

app.Use(async (ctx, next) =>
{
    if (ctx.Request.Path.StartsWithSegments("/api") &&
        !TokenMatches(ctx.Request.Headers["X-Pair-Token"], token))
    {
        ctx.Response.StatusCode = 401;
        return;
    }
    await next();
});

app.MapGet("/", () => Results.Content(PhonePage.Html, "text/html"));
app.MapGet("/api/profiles", () => new[] { "Desktop", "Valorant", "Movie" });
app.MapPost("/api/profiles/{name}/apply", (string name) =>
{
    // ProfileService.Apply(name);  <- call into your app's core
    return Results.Ok(new { applied = name });
});

await app.RunAsync();

static class PhonePage
{
    public const string Html = """
    <!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <body style="font-family:system-ui;background:#111;color:#eee;padding:16px">
    <h2>Profiles</h2><div id="list"></div>
    <script>
      const token = new URLSearchParams(location.hash.slice(1)).get("t"); // from the QR code: http://pc:5719/#t=...
      const h = { "X-Pair-Token": token };
      fetch("/api/profiles", { headers: h }).then(r => r.json()).then(names => {
        for (const n of names) {
          const b = document.createElement("button");
          b.textContent = n; b.style.cssText = "display:block;width:100%;margin:8px 0;padding:18px;font-size:20px";
          b.onclick = () => fetch(`/api/profiles/${encodeURIComponent(n)}/apply`, { method: "POST", headers: h });
          document.getElementById("list").appendChild(b);
        }
      });
    </script>
    """;
}
```
The pairing token travels in the URL **fragment** (`#t=...`), so it never appears in server logs or Referer headers. Store it in the phone's `localStorage` after first load so refreshing still works. In a real app, run this host on a background thread started/stopped by the settings toggle, not in `Main`.

### Live stats over WebSocket (token as the first message, not in the URL)
Not run — check before use.
```csharp
using System.Net.WebSockets;
using System.Text.Json;

app.UseWebSockets();
app.Map("/ws", async ctx =>
{
    if (!ctx.WebSockets.IsWebSocketRequest) { ctx.Response.StatusCode = 400; return; }
    using var ws = await ctx.WebSockets.AcceptWebSocketAsync();

    // Browsers can't set headers on WebSocket, so the first message must be the token.
    var buf = new byte[256];
    var first = await ws.ReceiveAsync(buf, ctx.RequestAborted);
    if (!TokenMatches(Encoding.UTF8.GetString(buf, 0, first.Count), token))
    {
        await ws.CloseAsync(WebSocketCloseStatus.PolicyViolation, "bad token", ctx.RequestAborted);
        return;
    }

    while (ws.State == WebSocketState.Open && !ctx.RequestAborted.IsCancellationRequested)
    {
        var json = JsonSerializer.SerializeToUtf8Bytes(new { fps = 144, cpu = 23, session = "01:12:09" }); // from StatsService
        await ws.SendAsync(json, WebSocketMessageType.Text, endOfMessage: true, ctx.RequestAborted);
        await Task.Delay(1000, ctx.RequestAborted);
    }
});
```
Phone side: `const ws = new WebSocket(`ws://${location.host}/ws`); ws.onopen = () => ws.send(token);`. Register `UseWebSockets()` before mapping, and the `/ws` path sits outside `/api`, so the header middleware doesn't block it.

### QR code and LAN address (desktop settings window)
Not run — check before use.
```csharp
// dotnet add package QRCoder
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using QRCoder;

static string? GetLanIPv4() =>
    NetworkInterface.GetAllNetworkInterfaces()
        .Where(n => n.OperationalStatus == OperationalStatus.Up &&
                    n.NetworkInterfaceType is not (NetworkInterfaceType.Loopback or NetworkInterfaceType.Tunnel))
        .SelectMany(n => n.GetIPProperties().UnicastAddresses)
        .Select(a => a.Address)
        .FirstOrDefault(a => a.AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(a))
        ?.ToString();

static byte[] MakeQrPng(string url)
{
    using var gen = new QRCodeGenerator();
    using var data = gen.CreateQrCode(url, QRCodeGenerator.ECCLevel.M);
    return new PngByteQRCode(data).GetGraphic(8); // bind to a WPF Image via a BitmapImage
}

// var url = $"http://{GetLanIPv4()}:5719/#t={token}";
```
PCs with VPNs or Hyper-V adapters have several IPs; let the user pick if the first guess fails.

### Phone side
That page is the phone app. "Add to Home Screen" makes it feel native; add a manifest to make it a PWA ([[Web Apps and PWAs Build Guide]]). Reconnect the WebSocket on `visibilitychange` because phones drop sockets when the screen locks.

---

## Security rules
| Risk | Rule |
|---|---|
| Strangers on the same Wi-Fi | Off by default; pairing token required on every request; rotate token on "Forget devices" |
| Token theft from logs | Fragment for the page, header for REST, first-message for WebSocket |
| Timing attacks on token compare | `CryptographicOperations.FixedTimeEquals` |
| Sniffing on the LAN | Plain HTTP is readable. For sensitive data use TLS (self-signed cert pinned via the QR code fingerprint) or an E2E-encrypted relay |
| Brute force | Rate-limit `/api` (ASP.NET Core rate limiter) and lock out after repeated 401s |
| Dangerous actions | Confirm on the desktop for anything destructive; never expose file system or shell endpoints |
| Companions for apps that hold secrets (2FA, password managers) | Read [[Client-Server Architecture and Remote Security]] and [[App Security Basics]] first |

---

## Graduating to a native companion
- **.NET MAUI** to share C# models with the desktop app; **Flutter** or **React Native** for the best mobile UI tooling. Trade-offs in [[Mobile Frameworks]].
- **Discovery:** advertise on the LAN with mDNS/DNS-SD (from memory), or keep QR pairing (simpler, more secure).
- **Push:** FCM (Android) and APNs (iOS) through your backend; FCM uses the HTTP v1 API with a service account (from memory).
- **Widgets and background work:** the main reasons to go native (home-screen widgets, live activities).
- **Store accounts and review** are covered in [[Shipping to the App Stores]].

## Package and publish
- **Web companion:** nothing to publish; it's served by the desktop app and updates with it.
- **Native:** Google Play and App Store. The listing must make clear it **requires the desktop app**, or reviewers and users get confused; provide reviewers a demo mode or video.
- **Version both together:** expose `/api/version`; the phone shows "Update your PC app" on mismatch.

## Updates
- Web companion: free with each desktop update ([[Auto-Update Options]]). Bust the phone's cache with a versioned page URL.
- Native: keep the API backwards compatible for at least one desktop version, because phones and PCs update at different times.

---

## Monetise
- **Include the companion in the desktop Pro licence.** A selling point, not a separate product.
- Native store app: **free download + desktop licence check** avoids store fees on the core product. Check current store rules on unlocking features bought elsewhere (**unverified**; differs by store and region).
- A **cloud relay** costs money to run, so it justifies a subscription.

---

## Feature ideas for this type
1. **Second-screen stats** while gaming: FPS, temps and session time on a phone beside the keyboard.
2. **Phone as a Stream Deck**: big buttons for profiles, recording, mute.
3. **"Job done" push** when a long export or recording finishes ([[Screen Capture and Recording Tools Build Guide]]).
4. **Remote lock**: lock the PC or pause a running session from the phone ([[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).
5. **Clipboard handoff**: send text or a link from phone to PC clipboard ([[Clipboard Managers Build Guide]]).
6. **Media remote**: play/pause/volume for whatever is playing on the PC.
7. **Photo drop**: upload a phone photo straight into a PC folder (with size limits and type checks).
8. **Game-night scoreboard**: the PC shows the board, phones submit scores.
9. **Wake and launch**: Wake-on-LAN, then launch a game through Steam ([[Steam Tools Build Guide]]).
10. **Battery-saver toggle**: switch the laptop's power profile from the couch.

## Good existing examples to study
- **KDE Connect / Phone Link**: device pairing and feature sets.
- **Unified Remote**: phone remotes for PCs.
- **Steam Link / Moonlight**: low-latency streaming (much harder, for perspective).
- **Spotify Connect**: device discovery UX.

## Platform rules that bite LAN companions (as of 2026-11)
| Rule | Platform | What to do |
|---|---|---|
| **Local Network permission** prompt the first time an app talks to LAN devices (iOS 14+) | iOS | Add `NSLocalNetworkUsageDescription` to Info.plist with a plain reason ("Connects to the MyApp desktop app on your Wi-Fi"). If the user taps "Don't Allow", requests fail silently; show a help screen that opens Settings |
| **App Transport Security** blocks plain `http://` | iOS | `NSAppTransportSecurity` > `NSAllowsLocalNetworking = true` allows LAN IPs and `.local` names without opening all HTTP |
| **Cleartext HTTP blocked by default** (Android 9+) | Android | A `network_security_config.xml` that permits cleartext only for private ranges is not possible by IP range; most companions set `usesCleartextTraffic` for debug only and use TLS with a pinned self-signed cert in release (**unverified** best practice; check current Android docs) |
| **Developer accounts** | Both | Apple Developer Program about USD 99/year; Google Play one-time USD 25 (**unverified** for 2026). Google requires new personal accounts to run a closed test with testers before production (12 testers for 14 days as of 2024 rules, **unverified** now) |
| **Target API level** | Android | Google Play requires a recent target SDK each August (API 35 from 2025-08-31; the 2026 level is **unverified**) |
| **Reviewer access** | Both | Apps that need other hardware or software must give reviewers a demo mode or a video; a companion that shows only "connect to PC" gets rejected under "minimum functionality" |
| **Digital goods** | Both | Unlocking paid features inside the app normally needs store billing (15–30% commission). A free companion that works with a licence bought on your site and sells nothing in-app is the usual safe shape; rules for external links differ by region (**unverified**) |

## Worked example
**Build a small real one end to end: graduate the web remote into an Expo (React Native) app that scans the pairing QR, stores the token securely and applies profiles.** Use it when you need a home-screen icon that survives cache clears, haptics, or later push. The desktop side stays exactly as in the minimal example.

1. `npx create-expo-app@latest PhoneRemote` then `npx expo install expo-camera expo-secure-store expo-haptics`.
2. Add the iOS and Android network settings in `app.json` (below), because LAN HTTP is blocked by default on both.
3. Screen 1: if no saved pairing, show the camera and scan `http://<ip>:5719/#t=<token>`; validate the URL shape; save base URL and token to SecureStore.
4. Screen 2: fetch `/api/profiles` with the header token, render big buttons, POST on tap with a haptic tick.
5. Handle the three failure cases: PC off or IP changed (offer re-scan), 401 (token rotated: clear and re-scan), iOS Local Network denied (help text).
6. Test on a real phone on the same Wi-Fi with `npx expo start`, then build with EAS (`eas build -p android --profile preview`).

Not run — check before use.
```json
{
  "expo": {
    "name": "PhoneRemote",
    "slug": "phone-remote",
    "ios": {
      "bundleIdentifier": "com.yourname.phoneremote",
      "infoPlist": {
        "NSLocalNetworkUsageDescription": "Connects to the MyApp desktop app on your Wi-Fi.",
        "NSCameraUsageDescription": "Scans the pairing code shown by MyApp on your PC.",
        "NSAppTransportSecurity": { "NSAllowsLocalNetworking": true }
      }
    },
    "android": {
      "package": "com.yourname.phoneremote",
      "permissions": ["android.permission.CAMERA"],
      "usesCleartextTraffic": true
    },
    "plugins": ["expo-camera", "expo-secure-store"]
  }
}
```
`android.usesCleartextTraffic` may need the `expo-build-properties` plugin in current SDKs (**unverified**); for a release build prefer TLS with the certificate fingerprint carried in the QR code.

Not run — check before use.
```tsx
// app/index.tsx
import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as SecureStore from "expo-secure-store";
import * as Haptics from "expo-haptics";

type Pairing = { base: string; token: string };
const KEY = "pairing";

function parsePairing(data: string): Pairing | null {
  const m = /^http:\/\/((?:\d{1,3}\.){3}\d{1,3}):(\d{2,5})\/#t=([0-9A-F]{32})$/.exec(data);
  return m ? { base: `http://${m[1]}:${m[2]}`, token: m[3] } : null;   // only private LAN-style URLs
}

export default function Remote() {
  const [pairing, setPairing] = useState<Pairing | null>(null);
  const [profiles, setProfiles] = useState<string[]>([]);
  const [status, setStatus] = useState("Loading");
  const [perm, requestPerm] = useCameraPermissions();

  useEffect(() => { SecureStore.getItemAsync(KEY).then(v => v ? setPairing(JSON.parse(v)) : setStatus("Scan the code on your PC")); }, []);
  useEffect(() => { if (pairing) load(pairing); }, [pairing]);

  async function call(p: Pairing, path: string, method = "GET") {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000);
    try {
      const r = await fetch(p.base + path, { method, headers: { "X-Pair-Token": p.token }, signal: ctrl.signal });
      if (r.status === 401) { await forget(); throw new Error("Pairing expired. Scan again."); }
      if (!r.ok) throw new Error(`PC replied ${r.status}`);
      return r.json();
    } finally { clearTimeout(t); }
  }

  async function load(p: Pairing) {
    try { setProfiles(await call(p, "/api/profiles")); setStatus("Connected"); }
    catch (e: any) { setStatus(e.name === "AbortError" ? "Can't reach the PC. Is MyApp running and the companion on?" : e.message); }
  }

  async function forget() { await SecureStore.deleteItemAsync(KEY); setPairing(null); setProfiles([]); }

  if (!pairing) {
    if (!perm?.granted) return <Pressable style={s.btn} onPress={requestPerm}><Text style={s.t}>Allow camera to pair</Text></Pressable>;
    return <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      onBarcodeScanned={async ({ data }) => {
        const p = parsePairing(data);
        if (!p) return;
        await SecureStore.setItemAsync(KEY, JSON.stringify(p));
        setPairing(p);
      }} />;
  }

  return (
    <View style={s.wrap}>
      <Text style={s.status}>{status}</Text>
      {profiles.map(n => (
        <Pressable key={n} style={s.btn} onPress={async () => {
          try { await call(pairing, `/api/profiles/${encodeURIComponent(n)}/apply`, "POST"); Haptics.selectionAsync(); }
          catch (e: any) { Alert.alert("Not applied", e.message); }
        }}><Text style={s.t}>{n}</Text></Pressable>
      ))}
      <Pressable onPress={forget}><Text style={s.status}>Forget this PC</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16, backgroundColor: "#111", justifyContent: "center" },
  btn: { backgroundColor: "#2a2a2a", padding: 20, borderRadius: 12, marginVertical: 6 },
  t: { color: "#eee", fontSize: 20, textAlign: "center" },
  status: { color: "#aaa", textAlign: "center", marginVertical: 8 },
});
```
The QR regex only accepts the exact pairing shape, so a random QR code cannot point the app at an arbitrary site. Background colour `#111` matches the web page so the two feel like one product. Store listing: say "Requires MyApp for Windows", include a demo video for reviewers, and keep the app free; the licence lives on the desktop.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Pairing | Scan QR → connected in under 5 s; works again after phone or PC restart without re-pairing; "Forget this device" on both sides |
| Discovery | Finds the PC automatically on the LAN (mDNS) when the IP changes; manual IP entry as a fallback |
| Responsiveness | Button press to PC action under 150 ms on Wi-Fi; live stats at 1–2 updates per second with no battery drain when the screen is off |
| States | Clear "PC offline / asleep / different network / update your PC app" screens with the fix for each |
| Ergonomics | One-handed layout, 44–48 pt touch targets, haptic feedback on actions, dark mode, landscape for second-screen dashboards |
| Security | Pairing token per device, revocable; TLS or E2E relay for anything sensitive; desktop confirms destructive actions |
| Store-ready | Demo mode for reviewers; privacy labels/data safety forms accurate; listing says "requires the desktop app" |
| Versioning | Phone and PC negotiate API versions; old phones keep working for at least one desktop release |

## What the best companion apps do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Instant pairing and automatic reconnection | KDE Connect, Phone Link | Pair once, never think about it again |
| Phone as a control surface | Stream Deck Mobile, Unified Remote, Touch Portal | Big buttons with live state beat a mouse |
| Notifications mirrored both ways | Phone Link, KDE Connect | Cross-device notifications drive daily use |
| Remote start/stop of long jobs | Steam mobile (remote downloads), Plex | "Start it from the couch" is a killer feature |
| Second-screen dashboards | Sim-racing dashboards, hardware monitor apps | Gamers love glanceable stats beside the monitor |
| Wake-on-LAN + launch | Steam Link, Moonlight, Unified Remote | The phone becomes the PC's power button |
| File and clipboard handoff | KDE Connect, Phone Link, LocalSend | Small, frequent, valuable |

## LAN discovery with mDNS (desktop advertises, phone browses)
Not run — check before use.
```csharp
// Desktop (C#): advertise _myapp._tcp on the LAN — NuGet: Makaretu.Dns.Multicast (library name from memory, unverified maintenance)
using Makaretu.Dns;

var sd = new ServiceDiscovery();
var profile = new ServiceProfile(instanceName: Environment.MachineName, serviceName: "_myapp._tcp", port: 47821);
profile.AddProperty("v", "3");                               // API version
profile.AddProperty("id", Settings.InstallIdShort);          // lets the phone recognise a paired PC after IP changes
sd.Advertise(profile);
// On disable/exit: sd.Unadvertise(profile); sd.Dispose();
```
Phone side: iOS uses Bonjour (`NWBrowser` for `_myapp._tcp`, needs `NSBonjourServices` and `NSLocalNetworkUsageDescription` in Info.plist); Android uses `NsdManager`; React Native/Expo apps use a Zeroconf library (`react-native-zeroconf`, from memory). Never put the pairing token in TXT records: they are visible to everyone on the network.

## Push when the PC is not reachable (relay)
When the phone is away from home, LAN fails. The desktop app sends events to your small relay, which forwards them to FCM (Android) or APNs (iOS); the relay stores only device push tokens and a per-install key, never the content in plain text if it is sensitive (encrypt on the PC with a key the phone got at pairing).

Not run — check before use.
```ts
// relay/push.ts — FCM HTTP v1 with a service account (Node: npm i google-auth-library)
import { GoogleAuth } from "google-auth-library";
const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/firebase.messaging"] });   // GOOGLE_APPLICATION_CREDENTIALS env var

export async function pushAndroid(projectId: string, deviceToken: string, title: string, body: string, data: Record<string, string>) {
  const client = await auth.getClient();
  const { token } = await client.getAccessToken();
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ message: { token: deviceToken, notification: { title, body }, data, android: { priority: "high" } } }),
  });
  if (r.status === 404 || r.status === 400) return "invalid-token";   // remove the token from your DB
  if (!r.ok) throw new Error(`FCM ${r.status}`);
  return "ok";
}
```
With Expo, the Expo push service wraps FCM and APNs behind one API (`https://exp.host/--/api/v2/push/send`), which is the fastest path for a React Native companion (from memory; check limits and receipts handling).

## Second worked example: native companion with Expo (React Native)
A different project shape from the PWA remote: a store-listed iOS/Android app that scans the pairing QR, stores the token in the secure keychain, discovers the PC, shows live stats and receives push when away. This is the "graduate to native" path when you need push, widgets or a store listing ([[Template - Expo Mobile App]]).

Not run — check before use.
```tsx
// app/pair.tsx — npx create-expo-app companion ; npx expo install expo-camera expo-secure-store
import { CameraView, useCameraPermissions } from "expo-camera";
import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { useState } from "react";
import { Button, Text, View } from "react-native";

export default function Pair() {
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  if (!permission) return null;
  if (!permission.granted) return (
    <View style={{ flex: 1, justifyContent: "center", padding: 24, gap: 12 }}>
      <Text>Camera access is needed to scan the pairing code shown in the PC app.</Text>
      <Button title="Allow camera" onPress={requestPermission} />
    </View>
  );
  return (
    <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      onBarcodeScanned={busy ? undefined : async ({ data }) => {
        setBusy(true);
        try {
          const url = new URL(data);                                   // http://192.168.1.20:47821/#t=TOKEN&id=PCID
          const params = new URLSearchParams(url.hash.slice(1));
          const token = params.get("t"), id = params.get("id");
          if (!token || !id) throw new Error("Not a pairing code");
          const r = await fetch(`${url.origin}/api/hello`, { headers: { authorization: `Bearer ${token}` } });
          if (!r.ok) throw new Error(`PC replied ${r.status}`);
          await SecureStore.setItemAsync(`pc:${id}`, JSON.stringify({ origin: url.origin, token }));   // Keychain / Keystore
          router.replace({ pathname: "/dashboard", params: { id } });
        } catch (e) { alert(`Pairing failed: ${(e as Error).message}`); setBusy(false); }
      }} />
  );
}
```
```json
// app.json excerpt — LAN permissions
{ "expo": {
  "ios": { "infoPlist": {
    "NSLocalNetworkUsageDescription": "Connects to the MyApp desktop app on your Wi-Fi.",
    "NSBonjourServices": ["_myapp._tcp"],
    "NSAppTransportSecurity": { "NSAllowsLocalNetworking": true } } },
  "android": { "permissions": ["CAMERA"] }
} }
```
Dashboard screen: open a WebSocket to `origin.replace("http", "ws") + "/ws"`, send the token as the first message (as in the desktop example), reconnect on `AppState` change to `active`, and stop on background to save battery. Reviewers: ship a **demo mode** (fake PC with simulated stats) reachable from the pairing screen, or the app fails "minimum functionality" review. Android cleartext for LAN: in release builds prefer TLS with the self-signed certificate fingerprint carried in the QR code and pinned in the app.

## Common AI mistakes on companion apps
1. **Listening on all interfaces by default** with no pairing token.
2. **Token in the query string** (lands in logs and history) instead of the URL fragment/header.
3. **Hard-coding the PC's IP**; DHCP changes it. Use mDNS plus a stored PC ID.
4. **Forgetting iOS Local Network and Bonjour keys**, so discovery silently fails.
5. **Keeping WebSockets open in the background**, draining battery and getting killed anyway.
6. **No demo mode**, causing store rejection.
7. **Selling unlocks inside the store app** without store billing.
8. **Push payloads with sensitive content in plain text** through a relay.
9. **Breaking the API** with a desktop update while old phone versions are installed.
10. **Using `ws://` and `http://` across the internet** instead of a relay with TLS.

---

## Pitfalls
- **Firewall prompts:** binding to `0.0.0.0` triggers Windows Defender Firewall. Explain it, and bind only when the companion is turned on.
- **Public Wi-Fi:** never listen by default.
- **Unauthenticated endpoints:** anyone on the network can find an open port.
- **Plain HTTP for secrets.**
- **The phone sleeps:** reconnect on `visibilitychange`.
- **IP changes (DHCP):** re-scan the QR code, or use mDNS.
- **Port conflicts:** fall back to another port and show it in the QR code.
- **mDNS TXT records** are public on the LAN; never include secrets.
- **Background WebSockets** on phones are killed; reconnect on foreground and use push for away events.
- **Push tokens rotate**; refresh them on app start and delete invalid ones on 400/404/410.

## Checklist
- [ ] Companion off by default; settings toggle starts/stops the host
- [ ] Token on every request, constant-time compare, rate limiting
- [ ] QR shows the right LAN IP; manual IP entry fallback
- [ ] WebSocket reconnects after phone sleep
- [ ] Version endpoint and mismatch message
- [ ] TLS or relay for anything sensitive
- [ ] mDNS discovery with manual IP fallback
- [ ] Demo mode for store reviewers
- [ ] Push via relay with invalid-token cleanup (if native)
- [ ] API version negotiation; old phone versions tested against the new desktop build

## Quick reference
| Thing | Value |
|---|---|
| Host ASP.NET in desktop app | `<FrameworkReference Include="Microsoft.AspNetCore.App" />` |
| Slim host | `WebApplication.CreateSlimBuilder()` |
| Bind LAN | `UseUrls("http://0.0.0.0:5719")` |
| QR library | QRCoder (`PngByteQRCode`) |
| Constant-time compare | `CryptographicOperations.FixedTimeEquals` |

## FAQ
**Web page or native app first?**
Web page served by the desktop app. It costs nothing, needs no review and updates with the desktop app. Go native for push, widgets, background work or store discovery.

**What do the stores cost?**
Apple Developer Program about USD 99/year; Google Play a one-time USD 25 registration (**unverified** for 2026). Commission only applies if you sell inside the app.

**Will Apple reject a companion app?**
Not if it does something useful on its own screen and reviewers can test it: give them a demo mode or video and state the desktop requirement clearly.

**Why does my iPhone app not reach the PC?**
Usually the Local Network permission was denied or ATS blocked `http://`. Add `NSLocalNetworkUsageDescription` and `NSAllowsLocalNetworking`, and tell users where to re-enable it in Settings.

**Is plain HTTP on the LAN acceptable?**
For profile switching and stats, with a pairing token, yes. For anything sensitive (secrets, clipboard, files) use TLS with a pinned certificate or an end-to-end-encrypted relay.

**How do I send a "job done" push without running a big server?**
A tiny backend (or a serverless function) that the desktop app calls, which sends through FCM HTTP v1 and APNs. Keep the service-account key on the server only ([[Retention Onboarding and Push]]).

**How do I keep phone and PC versions compatible?**
Expose `/api/version`, keep the API backwards compatible for at least one desktop release, and show "Update MyApp on your PC" on mismatch.

**Can the phone wake the PC?**
Yes with Wake-on-LAN (a UDP magic packet to the PC's MAC address) if the BIOS and network adapter allow it; then wait for the desktop app to start.
**PWA or native for the companion?**
PWA served by the desktop app for a LAN remote (zero install friction); native (Expo, Flutter, MAUI) when you need push while away, widgets, background work or a store presence.

**How does the phone find the PC when its IP changes?**
mDNS/DNS-SD: the desktop advertises `_myapp._tcp` with its PC ID; the phone browses and matches the stored ID. Keep manual entry as a fallback for networks that block multicast.

---

## Unverified / changes fast
- Store rules on unlocking features bought outside the store.
- FCM HTTP v1 details; mDNS libraries for .NET; WebRTC TURN cost notes.
- QRCoder API names (from memory).
- Makaretu.Dns maintenance; `react-native-zeroconf` status; Expo push API limits.
- FCM HTTP v1 error codes for invalid tokens.

## Real-world references
- [[Template - Expo Mobile App]] and [[Template - Flutter App]] — AI Build Kit starters for the native step.
- [[Template - ASP.NET Core API]] — the shape of the desktop-side endpoints if they grow.
- [[Reference Repos - Mobile Apps]] — companion and remote apps worth reading.
- [[Platform Policies and Guidelines Directory]] — App Store Review Guidelines and Google Play policy links.
- KDE Connect (open source pairing and features): https://invent.kde.org/network/kdeconnect-kde
- Expo camera docs: https://docs.expo.dev/versions/latest/sdk/camera/
- Apple `NSLocalNetworkUsageDescription`: https://developer.apple.com/documentation/bundleresources/information-property-list/nslocalnetworkusagedescription

## Sources
- No new web pages were read for this note (search budget went to fast-changing platform notes). It builds on [[Cross-platform Companion Apps]], [[Mobile Frameworks]] and [[Shipping to the App Stores]], plus ASP.NET Core and .NET API knowledge.
- https://firebase.google.com/docs/cloud-messaging/send-message — FCM HTTP v1 (from memory, not re-fetched 2026-12-01).
- https://docs.expo.dev/versions/latest/sdk/camera/ — expo-camera barcode scanning (from memory).
- https://developer.apple.com/documentation/bundleresources/information-property-list/nslocalnetworkusagedescription — iOS local network key (from memory).

## Related
- [[Cross-platform Companion Apps]] · [[Mobile Frameworks]] · [[Shipping to the App Stores]] · [[Retention Onboarding and Push]]
- [[Web Apps and PWAs Build Guide]] · [[IPC and Background Workers]]
- [[Client-Server Architecture and Remote Security]] · [[App Security Basics]]
- [[Mobile App UI References]] · [[Mobile Layout and Navigation]]
- [[App Types Playbook MOC]]
- [[Home Assistant Integrations and Smart-Home Tools Build Guide]] — exposing your app to Home Assistant dashboards and automations instead of (or as well as) a phone app
