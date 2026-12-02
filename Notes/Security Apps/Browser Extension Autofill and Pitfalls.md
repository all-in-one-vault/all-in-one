---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, security, browser-extension, autofill]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "How to connect a Windows desktop vault to Chrome/Edge/Firefox through native messaging (C# host, framing, limits, pairing), match origins safely, fill only on a user gesture, defend against DOM-based extension clickjacking, and where passkeys fit (extension interception vs the Windows 11 plugin API)."
use-when: ["building a browser extension for a desktop password manager or authenticator (login or 2FA-code autofill)", "writing a native messaging host in C#", "deciding URL matching rules for autofill", "hardening an injected inline autofill menu against clickjacking", "planning passkey support in the browser or through Windows 11"]
stack: [javascript, typescript, chrome-extension, manifest-v3, csharp, dotnet, windows]
level: advanced
---

# Browser Extension Autofill and Pitfalls

Autofill is the feature that keeps users ([[Password Manager Teardowns]]), and it is also the biggest attack surface. It applies to any desktop app that fills secrets into web pages: a password manager filling logins, a 2FA authenticator filling one-time codes, or an identity app filling addresses. This note covers wiring a desktop vault to a browser over native messaging (with a C# host), origin matching, and what has gone wrong for the big players.

> [!summary] TL;DR
> - For an existing desktop vault, use **native messaging**: extension service worker ↔ small signed host exe (stdio, 32-bit native-order length prefix, host→browser ≤ 1 MB) ↔ desktop app over a **current-user named pipe**. Content scripts can't use native messaging.
> - `allowed_origins` only limits which *extension* the browser lets talk to the host. Any local process can run the host exe, so the desktop app must **pair** with the extension (ECDH + comparison code) and encrypt every message with a replay counter.
> - Default matching = **exact host + scheme**; registrable-domain matching only by opt-in, using the Public Suffix List. Never fill HTTPS-saved items into HTTP, and never fill cross-origin iframes by default.
> - Fill only on a **trusted user gesture**. Assume the page will try to hide or overlay your inline menu (Tóth, DEF CON 33, Aug 2025): check visibility and stacking before acting, prefer browser-owned UI for sensitive fills.
> - Passkeys: either intercept `navigator.credentials` in the extension (what Bitwarden/1Password do) or register as a **Windows 11 plugin passkey manager** (GA with the November 2025 update; 1Password and Bitwarden first).

## Use this note when

- You're adding browser autofill to a desktop password manager, or one-time-code fill to a desktop authenticator.
- You're writing or reviewing a native messaging host.
- You're designing URL matching, inline menus or passkey support.

Read instead:
- Extension basics (manifest, store publishing, MV3 lifecycle): [[Browser Extensions Build Guide]].
- Review items: [[Security Code Review Checklist - Apps That Hold Secrets]].
- Passkey storage model and CXF: [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].

## Architecture options

| Option | How | Pros | Cons |
|---|---|---|---|
| **Native messaging** (KeePassXC-Browser style) | Extension ↔ small host exe registered in the browser's native-messaging manifest ↔ your desktop app | The vault stays in the desktop app; the extension holds no secrets at rest | Per-browser manifest install; pairing/key exchange needed |
| Extension holds the encrypted vault (Bitwarden/1Password style) | The extension is a full client that syncs and decrypts | Works without the desktop app | Secrets in the browser process; a bigger code base |
| Local HTTP/WebSocket server | The extension talks to `localhost` | Easy | Any website or process can try to talk to it; must authenticate strongly. Generally discouraged |

For a small team with an existing desktop app: **native messaging**, plus an encrypted, paired channel between the host and the desktop app.

```mermaid
sequenceDiagram
    participant Page as Web page (hostile)
    participant CS as Content script
    participant SW as Extension service worker
    participant Host as Native host exe (stdio)
    participant App as Desktop vault app
    Page->>CS: DOM (form fields)
    CS->>SW: "user clicked fill" + frame info
    SW->>SW: check sender.origin / tab URL (never trust page data)
    SW->>Host: JSON {action:"get-logins", origin, nonce} (encrypted with pairing key)
    Host->>App: named pipe (ACL: current user), forwards ciphertext
    App->>App: decrypt, match origin, ask user if needed
    App-->>Host: encrypted credential for this origin only
    Host-->>SW: response (< 1 MB)
    SW-->>CS: fill values for that frame
```

## Native messaging facts (Chrome docs, verified)

- **Host manifest fields:**
  - `name`: lowercase letters, digits, `_` and `.`; no leading, trailing or double dots.
  - `description`.
  - `path`: absolute on macOS/Linux, can be relative to the manifest on Windows.
  - `type`: must be `"stdio"`.
  - `allowed_origins`: a list of `chrome-extension://<ID>/` entries, **no wildcards**.
- **Windows registration:** set the default value of `HKCU\SOFTWARE\Google\Chrome\NativeMessagingHosts\<name>` (or HKLM) to the manifest's full path. Chrome checks the 32-bit registry view first, then the 64-bit one.
- **Framing:** each message is UTF-8 JSON preceded by a **32-bit length in native byte order** (little-endian on x64/ARM64 Windows), in both directions.
- **Size limits:** host → Chrome **1 MB**; Chrome → host **64 MiB**.
- **Launch:** Chrome starts the host as a separate process.
  - The first argument is the caller's origin (`chrome-extension://<ID>/`).
  - On Windows it also passes `--parent-window=<HWND>`, which is 0 when the caller is a service worker.
  - `connectNative` keeps the host running while the port is open; `sendNativeMessage` starts a new process per message.
- **Security:** native messaging is **not available in content scripts**. Content scripts must message the service worker, which must check `sender.origin`/`sender.url` and sanitise before forwarding. Write debug output to **stderr**; stdout is the protocol.

Other browsers (from general knowledge; verify before shipping):
- Edge reads `HKCU\SOFTWARE\Microsoft\Edge\NativeMessagingHosts\<name>` and also honours the Chrome key.
- Firefox uses `HKCU\SOFTWARE\Mozilla\NativeMessagingHosts\<name>`, with `allowed_extensions` (add-on IDs) instead of `allowed_origins`.

### Host manifest + installer registration

```json
{
  "name": "com.example.vaultbridge",
  "description": "Example app browser bridge",
  "path": "ExampleApp.BrowserHost.exe",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://abcdefghijklmnopabcdefghijklmnop/"]
}
```

Not run — check before use.
```csharp
using Microsoft.Win32;
// Per-user install, no admin needed. Repeat for each browser key you support.
static void RegisterHost(string manifestPath)
{
    foreach (var key in new[] { @"SOFTWARE\Google\Chrome\NativeMessagingHosts\com.example.vaultbridge",
                                @"SOFTWARE\Microsoft\Edge\NativeMessagingHosts\com.example.vaultbridge" })
        using (var k = Registry.CurrentUser.CreateSubKey(key)) k.SetValue("", manifestPath);
}
```

### The native host (C#, stdio framing)

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Text.Json;

static class NativeHost
{
    const int MaxIn = 1 * 1024 * 1024;     // we accept far less than Chrome's 64 MiB
    const int MaxOut = 1024 * 1024 - 1;    // Chrome rejects host messages > 1 MB

    static async Task Main(string[] args)
    {
        string callerOrigin = args.Length > 0 ? args[0] : "";
        if (!AllowedOrigins.Contains(callerOrigin)) { Console.Error.WriteLine("Unknown caller"); return; }

        using var stdin = Console.OpenStandardInput();
        using var stdout = Console.OpenStandardOutput();
        var lenBuf = new byte[4];
        while (true)
        {
            if (!await ReadExactly(stdin, lenBuf)) return;                     // browser closed the port
            int len = BinaryPrimitives.ReadInt32LittleEndian(lenBuf);         // native order = LE on Windows
            if (len <= 0 || len > MaxIn) return;                              // protocol violation: exit
            var msg = new byte[len];
            if (!await ReadExactly(stdin, msg)) return;

            byte[] reply = await ForwardToDesktopApp(msg);                    // named pipe, see below
            if (reply.Length > MaxOut) reply = """{"error":"too-large"}"""u8.ToArray();
            BinaryPrimitives.WriteInt32LittleEndian(lenBuf, reply.Length);
            await stdout.WriteAsync(lenBuf); await stdout.WriteAsync(reply); await stdout.FlushAsync();
        }
    }

    static async Task<bool> ReadExactly(Stream s, byte[] buf)
    {
        int off = 0;
        while (off < buf.Length) { int n = await s.ReadAsync(buf.AsMemory(off)); if (n == 0) return false; off += n; }
        return true;
    }

    static readonly HashSet<string> AllowedOrigins = ["chrome-extension://abcdefghijklmnopabcdefghijklmnop/"];
    static Task<byte[]> ForwardToDesktopApp(byte[] msg) => throw new NotImplementedException(); // pipe client
}
```

Host ↔ desktop app IPC (where small teams usually slip):
- Use a **named pipe** created by the desktop app with an ACL for the **current user only** (`PipeSecurity` + `NamedPipeServerStreamAcl.Create`, .NET 5+), and `PipeOptions.CurrentUserOnly` on the client.
- Any local process can launch your host exe directly, because `allowed_origins` only constrains the browser. So the **desktop app must authenticate the extension itself** through pairing (below), not just trust that "the host connected".
- Optionally verify the pipe client's exe path and Authenticode signer (`GetNamedPipeClientProcessId` → process path).

### Pairing protocol (simple and sound)

1. The user clicks "Connect browser" in the desktop app.
2. The extension generates an ECDH key pair (WebCrypto P-256 or X25519) and sends its public key. The app does the same.
3. Both sides compute shared secret → HKDF-SHA256 → `pairKey`, and show a **6-digit comparison code** derived from it (HKDF with a different label). The user confirms the codes match in both UIs. This defeats a malicious local process that tries to pair.
4. Every later message is AEAD-encrypted with `pairKey`, with a random nonce, a monotonically increasing message counter in the AD (replay protection), and a request id.
5. The app stores the pairing (extension id, public key, name, last used) and lets the user revoke it.

KeePassXC-Browser uses a similar idea (key exchange at "Connect", then encrypted messages). Its exact construction wasn't re-checked here.

### Pairing message format (example)

Not run — check before use.
```js
// Extension side (service worker). WebCrypto ECDH P-256 is available everywhere; X25519 in WebCrypto
// is newer and not in every browser version, so P-256 is the safe default for v1.
async function startPairing() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  const pubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));   // 65 bytes, uncompressed
  const port = chrome.runtime.connectNative('com.example.vaultbridge');
  port.postMessage({ type: 'pair-hello', v: 1, extPub: b64url(pubRaw), extName: 'Example (Chrome)' });
  return { kp, port };
}

async function derivePairKeys(kp, appPubRaw, extPubRaw) {
  const appPub = await crypto.subtle.importKey('raw', appPubRaw, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: appPub }, kp.privateKey, 256);
  const ikm = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveBits']);
  const salt = concat(extPubRaw, appPubRaw);                       // binds both public keys (transcript)
  const bits = (info) => crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info: new TextEncoder().encode(info) }, ikm, 256);
  const pairKey = await bits('example-pair-v1-key');
  const codeBytes = new Uint8Array(await bits('example-pair-v1-code'));
  const code = (new DataView(codeBytes.buffer).getUint32(0) % 1_000_000).toString().padStart(6, '0');
  return { pairKey, code };   // show `code`; the desktop app shows its own; the user confirms they match
}
```

Messages after pairing: `{ id, ctr, nonce, ct }` where `ct = AES-256-GCM(pairKey, nonce, AD = "example-msg-v1" ‖ direction ‖ ctr)`. Each side rejects any `ctr` ≤ the last one it accepted. Use a separate direction byte so a reply can't be replayed as a request.

## Matching rules (where most bugs live)

**Bitwarden's URI match options (verified from its help page):**

| Mode | Behaviour | Notes |
|---|---|---|
| Base domain (default) | Registrable domain: `google.com` matches `accounts.google.com`, not `google.net`; handles `.co.uk` | Fails for `.local`/`.lan`/single-label hosts; use Host for those |
| Host | Hostname + port if given | Android can't match port/path; iOS keyboard always uses base domain |
| Starts with | Resource starts with the saved URI | Bitwarden marks it advanced and potentially dangerous |
| Regular expression | Case-insensitive JS regex | Unescaped `.` matches anything, so patterns can match more than intended; marked dangerous |
| Exact | Exact URI match | Can restrict autofill to HTTPS |
| Never | Excluded from matching | |

Your defaults:
- **Exact host + scheme** for new items, and base domain only when the user opts in. The 2025 research found every tested manager filled into *all* subdomains of the saved domain, so a hostile or user-content subdomain (`evil.github.io`, `user.blogspot.com`) can harvest credentials.
- Use the **Public Suffix List** for "registrable domain" (in JS e.g. `tldts`; in .NET e.g. `Nager.PublicSuffix`; check versions). Never hand-roll "last two labels".
- **Never fill on HTTP** if the item was saved on HTTPS; warn on mixed content.
- iframes: fill only frames whose origin matches the item. Never fill cross-origin iframes by default (payment iframes are a common legitimate exception; make it an explicit per-site rule).
- Trust the **origin the browser reports**, not page labels or `document.domain` games.

Not run — check before use.
```js
// Extension service worker - origin decision (simplified). Uses tldts for registrable domain.
import { getDomain } from 'tldts';

function matches(item, frameUrl) {
  const u = new URL(frameUrl);
  if (!['https:', 'http:'].includes(u.protocol)) return false;
  for (const saved of item.urls) {
    const s = new URL(saved.url);
    if (s.protocol === 'https:' && u.protocol !== 'https:') continue;      // no downgrade
    switch (saved.match ?? 'host') {
      case 'host':   if (u.host === s.host) return true; break;            // includes port
      case 'domain': if (getDomain(u.hostname) && getDomain(u.hostname) === getDomain(s.hostname)) return true; break;
      case 'exact':  if (u.href === s.href) return true; break;
      case 'never':  return false;
    }
  }
  return false;
}
```

## Fill behaviour

- **A user gesture is required.** Fill on click or keyboard shortcut, never automatically on page load. Auto-fill on load is how "invisible form" harvesting attacks worked in the past.
- Show the inline menu in a **closed shadow root**, or better in browser-owned UI (popup, side panel), which the page can't restyle.
- Fill only visible, focusable fields. Skip `opacity:0`, off-screen, zero-size and `visibility:hidden` fields, and fields covered by other elements.
- Keep "fill password", "fill TOTP" and "fill card" as separate explicit actions.

## DOM-based extension clickjacking (DEF CON 33, Aug 2025)

Researcher **Marek Tóth** showed that a malicious page can make an extension's injected autofill UI invisible (opacity, overlays) and trick the user into one click on something that looks harmless.
- He tested 11 popular managers (1Password through iCloud Passwords). His figures: credentials stealable in 10/11, TOTP in 9/11, passkey flows exploitable in some scenarios in 8/11.
- Status reported in Aug 2025: Dashlane, Keeper, NordPass, Proton Pass and RoboForm had fixed it; Bitwarden shipped fixes in 2025.8.0; others were in progress. 1Password initially rated it informative.
- Interim advice to users: disable automatic inline autofill, and use copy/paste or "on click" site access in Chromium.

Defences for your extension:

Not run — check before use.
```js
// Content script: verify our inline UI is really visible and on top before acting on a click.
function isGenuinelyVisible(hostEl, evt) {
  const top = document.elementsFromPoint(evt.clientX, evt.clientY)[0];
  if (top !== hostEl && !hostEl.contains(top)) return false;           // something is layered above us
  for (let el = hostEl; el; el = el.parentElement) {
    const cs = getComputedStyle(el);
    if (parseFloat(cs.opacity) < 1 || cs.visibility !== 'visible' || cs.filter !== 'none' ||
        cs.clipPath !== 'none' || cs.mixBlendMode !== 'normal') return false;
  }
  if (document.documentElement && parseFloat(getComputedStyle(document.documentElement).opacity) < 1) return false;
  if (performance.now() - hostEl._shownAt < 500) return false;          // anti click-through delay
  return evt.isTrusted;                                                 // synthetic events are rejected
}
```

1. Check the injected element's **computed style and the elements above it** (as above) before acting on a click; refuse if it is obscured or transparent.
2. Prefer the browser's own UI (popup, side panel, `chrome.action`) for confirming sensitive fills.
3. Require a second explicit step for cards, TOTP and passkeys.
4. Watch the inline UI with a `MutationObserver` (style or attribute changes on your host or its ancestors) and remove it if the page tampers with it.
5. Add a short delay before the inline menu accepts clicks after it appears.
6. Chromium's IntersectionObserver v2 (`trackVisibility: true`) can report real visibility. It is Chromium-only and from general knowledge; use it as an extra signal.

## Passkeys: two integration routes

| Route | How it works | Pros | Cons |
|---|---|---|---|
| **Extension interception** | A content script injected into the page's main world wraps `navigator.credentials.create/get`, forwards the request to the service worker → native host → vault, and returns a WebAuthn response | Works in Chrome, Edge, Firefox on all OSes; what Bitwarden, 1Password and KeePassXC-Browser do | You re-implement WebAuthn response formats (CBOR attestation, authenticator data, flags, signCount); the page is hostile; the clickjacking research found passkey flows exploitable in 8 of 11 managers |
| **Windows 11 plugin passkey manager** | Your desktop app registers as a WebAuthn plugin authenticator (`WebAuthNPluginAddAuthenticator`, COM registration); users enable it under Settings → Accounts → Passkeys → Advanced options; Windows forwards WebAuthn requests from browsers and apps to you; Windows Hello verifies the user | Works for every browser and native app on Windows; Windows owns the UI, so no page-side clickjacking surface | Windows only; newer API; sample is a WinUI 3 app (Contoso Passkey Manager); generally available with the November 2025 security update |

For a small team: store passkeys (CXF-shaped model) first, then build the Windows plugin route because the OS owns the UI, then consider extension interception for other browsers/OSes.

## Manifest V3 facts that affect a password manager

| Fact | Consequence |
|---|---|
| The background is a service worker, stopped when idle (roughly 30 s without events, general knowledge) | Keep no state you can't rebuild; an open `connectNative` port keeps the worker alive while messages flow |
| `chrome.storage.session` is in-memory, cleared on browser restart, and by default only reachable from trusted extension contexts (not content scripts) unless you call `setAccessLevel` | Good place for a short-lived pairing session key; never for vault data |
| No remotely hosted code | All JS ships in the package (also a review requirement) |
| `activeTab` grants host access on user click | Lets you skip `<all_urls>` if you don't inject an inline menu |
| Content scripts run in an isolated world by default | Use `world: "MAIN"` only for the tiny WebAuthn shim; keep logic in the isolated world |
| No extension API to read or write browser-saved passwords | Import browser passwords via the browser's CSV export, not an API |

## Other pitfalls

- **Manifest V3** (Chrome): the background is a service worker that can be killed at any time. Keep decrypted keys only in memory (or `chrome.storage.session`), and re-request from the native host instead of persisting.
- Never log URLs or form data to analytics.
- Keep permissions minimal. Request `<all_urls>` only if you inject the inline menu; otherwise use `activeTab`.
- Code-sign the native host. Pin your extension ID in `allowed_origins`, and also check the caller origin argument in the host.
- Store review: Chrome Web Store and Firefox AMO reject obfuscated code, and a public source repo helps.
- Password-change pages and sign-up forms: offer "save" only after a successful submit (check the navigation), not on every keystroke.

## Testing advice

- A local test site (https via a dev cert) with: a normal login, a login inside a same-origin iframe, a cross-origin iframe, hidden fields, a 0-opacity overlay, a subdomain with user content, an HTTP downgrade and a fake "login" in a sandboxed iframe.
- Clickjacking harness: reproduce Tóth-style overlays (opacity 0 on `html`/`body`, an overlay above the UI) and assert that no fill happens.
- Fuzz the native host's message parser (length prefix 0, negative, 2 GB, truncated body, invalid UTF-8, deep JSON).
- Pairing: try pairing from a second, unknown extension id and from a script calling the host exe directly.

## Quick reference

| Item | Value |
|---|---|
| Chrome host registry key | `HKCU\SOFTWARE\Google\Chrome\NativeMessagingHosts\<name>` (default value = manifest path) |
| Edge | `HKCU\SOFTWARE\Microsoft\Edge\NativeMessagingHosts\<name>` (also honours the Chrome key; verify) |
| Firefox | `HKCU\SOFTWARE\Mozilla\NativeMessagingHosts\<name>`, manifest uses `allowed_extensions` |
| Framing | 4-byte length, native byte order (LE on Windows), then UTF-8 JSON |
| Max host → browser | 1 MB |
| Max browser → host | 64 MiB (cap yours far lower) |
| Host args | `argv[0]` path, `argv[1]` caller origin; on Windows `--parent-window=<HWND>` |
| Debug output | stderr only (stdout is the protocol) |
| Pipe security | `NamedPipeServerStreamAcl.Create` with current-user ACL; client `PipeOptions.CurrentUserOnly` |
| Default match mode | exact host + scheme |
| Registrable domain | Public Suffix List (`tldts` in JS, `Nager.PublicSuffix` in .NET; check versions) |

## Decision guide

| If… | Then… |
|---|---|
| You already have a desktop vault | Native messaging + pairing |
| You want the extension to work without the desktop app | Extension holds an encrypted vault copy and syncs (bigger build, secrets in the browser) |
| You're tempted by a localhost HTTP server | Don't; if you must, require pairing + per-request auth and check `Origin` |
| Item is high value (bank, email) | Exact URL or exact host; no subdomain fill |
| Login is inside a cross-origin iframe | Off by default; per-site allow rule |
| Passkeys on Windows only | Windows 11 plugin API |
| Passkeys everywhere | Extension interception, after a security review |

## Key takeaways

- Native messaging keeps secrets in your desktop app, which is the best fit for an existing Windows password manager. Authenticate the extension with pairing, because the host exe can be launched by anyone.
- Exact-origin matching and user-gesture filling prevent most leaks.
- Assume the page is hostile to your injected UI (clickjacking).
- On Windows, the plugin passkey API moves passkey UI out of the page entirely.

## Feature ideas to reuse

- The native-messaging bridge, for any desktop app that wants a browser companion (notes clipper, download scanner).
- A "Why didn't it fill?" diagnostic panel showing the matched rule, origin and frame.
- A per-site rules editor (never fill here / exact host only).
- Pairing with a comparison code, for any two-component app (desktop ↔ phone, app ↔ extension).

## Worked example

Goal: the **desktop side** of the bridge for PMV: a current-user named pipe, the pairing that matches the extension's JavaScript above byte for byte, encrypted counter-protected messages, and a `get-logins` handler that returns only the items whose saved URL matches the frame origin. The vault is the unlocked `PmvVault` from [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].

**Step 1 - pipe server that only the current user can open.**

Not run — check before use.
```csharp
using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;

static NamedPipeServerStream CreatePipe()
{
    var me = WindowsIdentity.GetCurrent().User!;
    var sec = new PipeSecurity();
    sec.AddAccessRule(new PipeAccessRule(me, PipeAccessRights.ReadWrite | PipeAccessRights.CreateNewInstance, AccessControlType.Allow));
    // No rule for Everyone / other users. Name includes the user SID so two users on one PC don't collide.
    return NamedPipeServerStreamAcl.Create($"example-bridge-{me.Value}", PipeDirection.InOut, maxNumberOfServerInstances: 4,
        PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly, 0, 0, sec);
}
```

**Step 2 - pairing that interoperates with the WebCrypto code.** WebCrypto `deriveBits` for ECDH P-256 returns the raw 32-byte x-coordinate; .NET 8+ has `DeriveRawSecretAgreement`, which returns the same value. Salt = `extPub ‖ appPub` (65 bytes each, uncompressed), labels `example-pair-v1-key` / `example-pair-v1-code`, code = first 4 bytes **big-endian** (DataView default) mod 1,000,000.

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Security.Cryptography;

public sealed class Pairing
{
    public static byte[] ExportRaw(ECDiffieHellman k)
    {
        var p = k.ExportParameters(false);
        return [0x04, .. p.Q.X!, .. p.Q.Y!];                                   // 65 bytes
    }

    static ECDiffieHellman ImportRaw(ReadOnlySpan<byte> raw)
    {
        if (raw.Length != 65 || raw[0] != 0x04) throw new CryptographicException("Bad P-256 public key");
        return ECDiffieHellman.Create(new ECParameters
        {
            Curve = ECCurve.NamedCurves.nistP256,
            Q = new ECPoint { X = raw[1..33].ToArray(), Y = raw[33..65].ToArray() }
        });   // Create validates the point is on the curve
    }

    /// Returns (pairKey, sixDigitCode). Show the code; the user confirms it matches the extension's.
    public static (byte[] pairKey, string code) Derive(ECDiffieHellman app, ReadOnlySpan<byte> extPub)
    {
        using var ext = ImportRaw(extPub);
        byte[] shared = app.DeriveRawSecretAgreement(ext.PublicKey);        // 32 bytes, = WebCrypto deriveBits(256)
        byte[] salt = [.. extPub, .. ExportRaw(app)];
        try
        {
            var key = HKDF.DeriveKey(HashAlgorithmName.SHA256, shared, 32, salt, "example-pair-v1-key"u8.ToArray());
            var c = HKDF.DeriveKey(HashAlgorithmName.SHA256, shared, 32, salt, "example-pair-v1-code"u8.ToArray());
            string code = (BinaryPrimitives.ReadUInt32BigEndian(c) % 1_000_000).ToString("D6");
            return (key, code);
        }
        finally { CryptographicOperations.ZeroMemory(shared); }
    }
}
```

Store the confirmed pairing (extension id, extension public key, `pairKey`) **inside the PMV body** (`"browserPairings": [...]`), so it is encrypted at rest and disappears when the vault locks. That also means the bridge only works while the vault is unlocked, which is the behaviour you want.

**Step 3 - message envelope with direction and counter.** AD = `"example-msg-v1" ‖ dir (1 byte: 1 = extension→app, 2 = app→extension) ‖ ctr (8 bytes big-endian)`, AES-256-GCM with a random 12-byte nonce (WebCrypto has AES-GCM everywhere; it doesn't have XChaCha20).

Not run — check before use.
```csharp
public sealed class BridgeChannel(byte[] pairKey)
{
    ulong _lastInCtr, _outCtr;

    static byte[] Ad(byte dir, ulong ctr)
    {
        var ad = new byte[14 + 1 + 8];
        "example-msg-v1"u8.CopyTo(ad); ad[14] = dir;
        BinaryPrimitives.WriteUInt64BigEndian(ad.AsSpan(15), ctr);
        return ad;
    }

    public byte[]? Open(ulong ctr, byte[] nonce, byte[] ctAndTag)
    {
        if (ctr <= _lastInCtr || nonce.Length != 12 || ctAndTag.Length < 16 || ctAndTag.Length > 64 * 1024) return null;
        var pt = new byte[ctAndTag.Length - 16];
        using var gcm = new AesGcm(pairKey, 16);
        try { gcm.Decrypt(nonce, ctAndTag.AsSpan(0, pt.Length), ctAndTag.AsSpan(pt.Length), pt, Ad(1, ctr)); }
        catch (AuthenticationTagMismatchException) { return null; }
        _lastInCtr = ctr;                                                // only after a valid tag
        return pt;
    }

    public (ulong ctr, byte[] nonce, byte[] ct) Seal(ReadOnlySpan<byte> pt)
    {
        ulong ctr = ++_outCtr;
        var nonce = RandomNumberGenerator.GetBytes(12);
        var ct = new byte[pt.Length + 16];
        using var gcm = new AesGcm(pairKey, 16);
        gcm.Encrypt(nonce, pt, ct.AsSpan(0, pt.Length), ct.AsSpan(pt.Length), Ad(2, ctr));
        return (ctr, nonce, ct);
    }
}
```

Persist `_lastInCtr` with the pairing (in the vault body) so a captured message can't be replayed after an app restart; if a counter ever goes backwards, drop the pairing and ask the user to pair again.

**Step 4 - the `get-logins` handler.** The decrypted request is `{"action":"get-logins","origin":"https://accounts.example.com","frameIsTop":true}`. The origin comes from the service worker's `sender.origin` (Step "Matching rules"); the desktop app re-applies the same rules in C# instead of trusting the extension's decision.

Not run — check before use.
```csharp
public sealed record MatchUrl(string Url, string Match);
public sealed record LoginItem(string Id, string Title, string Username, byte[] PasswordUtf8, List<MatchUrl> Urls);

static bool Matches(LoginItem item, Uri frame, Func<string, string?> registrableDomain)
{
    if (frame.Scheme is not ("https" or "http")) return false;
    foreach (var u in item.Urls)
    {
        if (!Uri.TryCreate(u.Url, UriKind.Absolute, out var saved)) continue;
        if (saved.Scheme == "https" && frame.Scheme != "https") continue;           // no downgrade
        switch (u.Match)
        {
            case "never": return false;
            case "exact": if (frame.AbsoluteUri == saved.AbsoluteUri) return true; break;
            case "domain":
                var a = registrableDomain(frame.IdnHost); var b = registrableDomain(saved.IdnHost);
                if (a is not null && a == b && frame.Scheme == saved.Scheme) return true; break;
            default:   // "host" (PMV default): scheme + host + port
                if (frame.Scheme == saved.Scheme && frame.IdnHost == saved.IdnHost && frame.Port == saved.Port) return true; break;
        }
    }
    return false;
}
```

`registrableDomain` wraps a Public Suffix List library (for example `Nager.PublicSuffix`; check its current API) and returns null for IP addresses and single-label hosts. Return **usernames and titles only** in the list response; send a password only for a second request `{"action":"get-secret","id":...}` that follows a user click in the extension UI, and show a desktop toast "Filled example.com in Chrome" each time so silent use is visible.

**Step 5 - tests.**
- Interop: a fixed P-256 key pair on each side (test only) gives the same `pairKey` and the same 6-digit code in a Node/WebCrypto test and the C# test.
- Replay: sending the same `(ctr, nonce, ct)` twice → the second returns null. A message sealed with direction 2 fed into `Open` → null.
- Matching: `https://accounts.example.com` vs saved `https://example.com` with `host` → false; with `domain` → true; `http://example.com` vs saved `https://example.com` → false for every mode; `https://evil.github.io` vs saved `https://github.io` with `domain` → false (`github.io` is a public suffix).
- Pipe ACL: run a test client as a different Windows user (or from a sandboxed AppContainer) - connection must be refused.

## Secure-by-default rules for any extension (not only autofill)

Every extension that touches pages (privacy tools, breach checkers, link cleaners, a Discord or game companion) shares the same trust boundaries:

| Boundary | Rule | Code-level check |
|---|---|---|
| Content script ↔ page | The page controls the DOM and can fake events, attributes and text | Never trust DOM data for security decisions; check `event.isTrusted`; keep logic in the isolated world |
| Content script ↔ service worker | A compromised or spoofed content-script context can send any message | Validate every message with a schema; check `sender.id === chrome.runtime.id`, `sender.tab`, and `sender.origin`/`sender.url` against what the action needs |
| Web pages ↔ extension | `externally_connectable` lets listed sites message you | Omit it unless needed; list exact origins; validate messages the same way |
| `web_accessible_resources` | Pages can load these files (fingerprinting, clickjacking your UI) | Expose as little as possible; restrict `matches`; use `use_dynamic_url: true` (Chromium) |
| Extension pages | Default MV3 CSP forbids remote and inline scripts | Keep it; never add `unsafe-eval` |
| Storage | `chrome.storage.local` is readable by anyone with disk access to the profile | Store secrets only encrypted, or in `storage.session` (memory) |
| Permissions | Broad host permissions trigger warnings and widen blast radius | `optional_host_permissions` requested at use time; `activeTab` where possible |
| Publishing account | Account takeover lets an attacker push a malicious update to every user | Hardware-key 2FA on the developer account; watch for OAuth-consent phishing (the December 2024 Cyberhaven extension compromise reportedly began with a phished developer granting OAuth access; details from press reports, **unverified** here) |

## Worked example 2: validated messaging in a privacy extension (TypeScript, MV3)

A different extension: a link cleaner that strips tracking parameters and can, on request, check a password field against HIBP ([[Breach Checking with HIBP k-Anonymity]]). The pattern that matters for security is the message boundary.

Not run — check before use.
```ts
// shared/messages.ts — one discriminated union, validated at runtime (no zod dependency needed for small sets)
export type Msg =
  | { kind: "cleanUrl"; url: string }
  | { kind: "checkPassword"; sha1Prefix: string; sha1Suffix: string };  // content script hashes locally

export function parseMsg(x: unknown): Msg | null {
  if (typeof x !== "object" || x === null) return null;
  const m = x as Record<string, unknown>;
  if (m.kind === "cleanUrl" && typeof m.url === "string" && m.url.length <= 4096) return { kind: "cleanUrl", url: m.url };
  if (m.kind === "checkPassword" && typeof m.sha1Prefix === "string" && /^[0-9A-F]{5}$/.test(m.sha1Prefix)
      && typeof m.sha1Suffix === "string" && /^[0-9A-F]{35}$/.test(m.sha1Suffix))
    return { kind: "checkPassword", sha1Prefix: m.sha1Prefix, sha1Suffix: m.sha1Suffix };
  return null;
}
```

```ts
// background.ts (service worker)
import { parseMsg } from "./shared/messages";

const TRACKING = /^(utm_[a-z]+|fbclid|gclid|mc_eid|igshid)$/i;

chrome.runtime.onMessage.addListener((raw, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || !sender.tab) return;         // only our own content scripts in tabs
  const msg = parseMsg(raw);
  if (!msg) return;                                                    // silently drop malformed messages
  (async () => {
    switch (msg.kind) {
      case "cleanUrl": {
        let u: URL;
        try { u = new URL(msg.url); } catch { return sendResponse({ ok: false }); }
        if (!["http:", "https:"].includes(u.protocol)) return sendResponse({ ok: false });
        for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
        return sendResponse({ ok: true, url: u.toString() });
      }
      case "checkPassword": {
        // The password never leaves the content script; only the hash halves arrive here, and only the prefix leaves the device.
        const res = await fetch(`https://api.pwnedpasswords.com/range/${msg.sha1Prefix}`, { headers: { "Add-Padding": "true" } })
          .catch(() => null);
        if (!res?.ok) return sendResponse({ ok: false, status: "unavailable" });
        const hit = (await res.text()).split("\r\n").find(l => l.startsWith(msg.sha1Suffix + ":"));
        const count = hit ? Number(hit.split(":")[1]) : 0;
        return sendResponse({ ok: true, count });
      }
    }
  })();
  return true;                                                         // keep the channel open for the async reply
});
```

```jsonc
// manifest.json (fragment)
{
  "manifest_version": 3,
  "permissions": ["storage"],
  "host_permissions": ["https://api.pwnedpasswords.com/*"],
  "optional_host_permissions": ["<all_urls>"],                         // asked for only when the user enables page features
  "content_security_policy": { "extension_pages": "script-src 'self'; object-src 'self'" }
}
```

Tests: messages from another extension id are ignored; a `checkPassword` message with a full hash or lowercase hex is rejected; a `javascript:` URL is refused; the service worker survives a restart mid-request (MV3 lifecycle). See [[Template - Chrome MV3 Extension]] for the project skeleton.

## Firefox and Safari differences that matter for security

| Topic | Chrome / Edge | Firefox | Safari |
|---|---|---|---|
| Native messaging manifest | `allowed_origins` (extension URLs) | `allowed_extensions` (add-on ids) | Safari Web Extension talks to its containing macOS/iOS app via `browser.runtime.sendNativeMessage` |
| Background | Service worker | Event page (MV3 background scripts) or service worker (support status **unverified**) | Service worker / non-persistent page |
| Store review | Chrome Web Store | AMO (source upload for minified code) | App Store review of the containing app |
| Signing | Store-signed | Mozilla-signed required for release builds | Part of the app's code signature |

## What great looks like (browser extensions)

- [ ] Minimal permissions; broad host access is optional and requested in context.
- [ ] Every message across a boundary is schema-validated and sender-checked.
- [ ] Fill or sensitive actions require a trusted user gesture and pass visibility checks; sensitive confirmations use browser-owned UI.
- [ ] Default URL matching is exact host + scheme; registrable-domain matching uses the Public Suffix List and is opt-in.
- [ ] No secrets in `storage.local` unencrypted; session keys only in memory or `storage.session`.
- [ ] Native host is signed, pairs with the extension, encrypts with replay protection, and caps message sizes.
- [ ] Developer and store accounts use hardware-key 2FA; releases come from CI with provenance.
- [ ] A clickjacking test page and a message-fuzzing test run before each release.

## Common AI mistakes with extensions

| Mistake | Fix |
|---|---|
| `chrome.runtime.onMessage` handlers that act on any message shape | Schema validation + sender checks |
| Requesting `<all_urls>` and `tabs` "to be safe" | Least privilege; `activeTab` and optional permissions |
| Reading credentials from page DOM attributes the page controls | Use browser-reported origin and the item's stored data |
| Using `innerHTML` to render inline menus | Closed shadow root, `textContent`, or browser-owned UI |
| Loading a remote script or config that changes behaviour | Ship all code in the package (MV3 rule) |
| Matching items with `hostname.endsWith(savedDomain)` | Exact host, or PSL-based registrable domain with a dot boundary |
| Running a localhost HTTP server as the desktop bridge without auth | Native messaging with pairing |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Trusting the host connection as authentication | Pairing key + encrypted, counter-protected messages |
| Content script sends "origin" in its message | The service worker uses `sender.origin` / `sender.tab.url` / `sender.frameId`, never page data |
| "Last two labels" domain logic | Public Suffix List |
| Auto-fill on page load | Fill only on trusted click/shortcut |
| Inline menu in an open shadow root styled by the page | Closed shadow root + visibility checks, or browser UI |
| Logging URLs for debugging | Never in release builds; stderr only in dev |
| Host exe installed in a user-writable folder without signing | Sign it; verify the signature from the desktop app if you check the pipe client |
| Requesting `<all_urls>` with no need | `activeTab` |
| Filling TOTP and password in one click | Separate actions, second step for TOTP/cards/passkeys |

## FAQ

**Why can't the content script talk to the native host directly?**
Chrome doesn't expose native messaging to content scripts, by design: they run next to hostile pages. Route everything through the service worker, which checks `sender.origin`.

**If `allowed_origins` pins my extension ID, why do I need pairing?**
`allowed_origins` only controls which extension the browser lets start the host. Any local process can run the host exe or connect to your pipe, so the desktop app must recognise the extension cryptographically.

**Is a 6-digit comparison code enough?**
Yes for pairing: an attacker gets one try per pairing attempt that the user is watching, so a 1-in-a-million guess is fine. It's different from safety numbers that a server could grind offline ([[Secure Sharing and Emergency Access]]).

**Why does PMV default to exact host instead of base domain?**
Base-domain matching fills into every subdomain, including user-content ones (`*.github.io`, `*.blogspot.com`). Make base domain an opt-in per item.

**Should the extension fill automatically when a login page loads?**
No. Fill only on a trusted click or shortcut. Auto-fill on load was how invisible-form harvesting worked, and the 2025 clickjacking research shows even click-to-fill needs visibility checks.

**Do I need an extension for passkeys on Windows?**
Not necessarily. The Windows 11 plugin passkey manager API (GA November 2025) lets the desktop app serve passkeys to every browser, with OS-owned UI.

**Where should the extension keep the pairing key?**
In `chrome.storage.session` (memory, cleared on browser restart) plus the extension's own encrypted storage if you want pairing to survive restarts. Never in `chrome.storage.local` in plain form.

**What does the store review care about?**
No remotely hosted code, no obfuscation, minimal permissions, and a clear privacy policy. See [[Browser Extensions Build Guide]].

**I'm building a privacy extension, not a password manager. What applies?**
The secure-by-default table, the messaging worked example and the permission rules. Autofill matching and native messaging only matter if you fill secrets or talk to a desktop app.

**How do I stop another extension from talking to mine?**
Check `sender.id === chrome.runtime.id` for internal messages, and leave `externally_connectable` out unless you need it.

## Unverified / changes fast

- Cyberhaven December 2024 compromise details (press reports); Firefox MV3 service-worker support status.

- `Nager.PublicSuffix` API shape and `DeriveRawSecretAgreement` availability (.NET 8+) used in the worked example: check against current docs.
- Edge's and Firefox's registry paths and Edge honouring the Chrome key: from general knowledge.
- MV3 service-worker idle timeout (~30 s) and the `chrome.storage.session` default access level: from general knowledge; check Chrome docs.
- Which managers have fully fixed the 2025 clickjacking issues: vendor status changes; re-check before citing.
- Bitwarden's Windows plugin integration was reported as **beta** by one outlet at launch while Microsoft's blog listed it as available: sources conflict.
- Exact packaging requirements (MSIX/package identity) for a Windows plugin passkey manager: not confirmed from the docs page I read; follow the Contoso Passkey Manager sample.
- IntersectionObserver v2 `trackVisibility` support: Chromium-only, from general knowledge.

## Real-world references

- [[Reference Repos - Security and Password Apps]] - `keepassxreboot/keepassxc-browser` and its `keepassxc-protocol.md` (native messaging + key exchange), Bitwarden `apps/browser/src/autofill` and its autofill design notes, Proton Pass extension.
- [[Postmortems - Security Breaches in Password Managers and Auth]] - Bitwarden 2023 cross-origin iframe autofill (Flashpoint), and the Bitwarden CLI npm compromise of 2026-04-22: a side product published through a separate pipeline (your extension is one too).
- [[Postmortems - Supply Chain and Update Failures]] - Shai-Hulud and the 2026 npm waves: lock extension build dependencies, use `ignore-scripts`, and protect the store publishing credentials.
- [[Standards, RFCs and Specs Every App Developer Meets]] - WebAuthn Level 3 (passkey interception formats), CSP Level 3 (extension pages), Fetch.
- Chrome native messaging docs - https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging
- Bitwarden URI match detection - https://bitwarden.com/help/uri-match-detection/
- Public Suffix List - https://publicsuffix.org/

## Sources

Checked 2026-11 unless noted.
- https://learn.microsoft.com/en-us/windows/apps/develop/security/third-party — plugin passkey manager model, Contoso Passkey Manager sample, Settings path, Windows Hello verification
- https://techcommunity.microsoft.com/blog/windows-itpro-blog/windows-11-expands-passkey-manager-support/4467572 — GA with the November 2025 security update, 1Password and Bitwarden first
- https://learn.microsoft.com/en-us/samples/microsoft/windows-classic-samples/passkeymanager — sample (COM registration, `WebAuthNPluginAddAuthenticator`)
- https://www.neowin.net/news/microsoft-adds-native-support-for-1password-and-bitwarden-passkeys-in-windows-11/ — Bitwarden integration reported as beta
- https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging
- https://bitwarden.com/help/uri-match-detection/
- https://thehackernews.com/2025/08/dom-based-extension-clickjacking.html?hl=en_US
- https://malwarebytes.com/blog/news/2025/08/clickjack-attack-steals-password-managers-secrets
- https://keepassxc.org/docs/KeePassXC_UserGuide
- https://bitwarden.com/blog/bringing-intuitive-workflows-and-visual-updates-to-the-bitwarden-browser/

## Related

- [[Browser Extensions Build Guide]] — general extension build and store publishing
- [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] — passkey storage model, CXF
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — named pipe ACLs, auto-type
- [[Security Mistakes, Incidents and Threat Model]] — STRIDE rows for the extension channel
- [[Security Code Review Checklist - Apps That Hold Secrets]] — browser bridge review items
- [[IPC and Background Workers]] — pipe and IPC patterns
- [[Template - Chrome MV3 Extension]] — project skeleton for worked example 2
- [[Breach Checking with HIBP k-Anonymity]] — the breach check used in worked example 2
- [[Security Apps MOC]]
