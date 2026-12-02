---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, web-pwa]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build an installable, offline Progressive Web App: Vite scaffold, manifest and service worker with an update prompt, IndexedDB storage, hosting, Microsoft Store/Play Store/iOS packaging, Windows widgets from a PWA, and subscription business models."
use-when: ["building a web app that installs like a desktop app", "adding offline support with a service worker", "fixing users stuck on an old cached version", "packaging a PWA for the Microsoft Store or Google Play", "deciding between a PWA and a desktop app"]
stack: [typescript, vite, react, svelte, service-worker, indexeddb, pwa]
level: intermediate
---

# Web Apps and PWAs Build Guide

> [!summary] TL;DR
> - **PWA = HTTPS + web app manifest + service worker.** It installs with its own window, icon and Start-menu entry on Windows, macOS, Linux and Android; iOS via "Add to Home Screen" with limits.
> - Widest reach for a solo dev: no installer, signing certificate or SmartScreen. Use it when you **don't** need deep OS access (global hotkeys, display APIs, process watching) — those need a desktop app ([[Windows Desktop Stack Picks]]).
> - The classic bug is **stale caches**. Version the cache, go network-first for page navigations, and show an **"Update available"** prompt that calls `skipWaiting`.
> - Store local data in **IndexedDB**; call `navigator.storage.persist()`; let users export.
> - Store packaging: **PWABuilder** for the Microsoft Store, a **Trusted Web Activity** for Google Play (both from memory). Subscriptions are the natural business model.

## Use this note when
- Your tool needs reach (any device, share a link) more than OS access.
- You want a phone remote or companion without app stores ([[Mobile Companion Apps Build Guide]]).
- Wrong note? Choosing a framework is [[Web and Desktop Frameworks]]; sync is [[Offline-first and Sync]]; full backend setup is [[Full-stack Starter Template for a Solo Dev]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| If... | Build |
|---|---|
| Tool works on data the user types or uploads | PWA |
| Needs accounts, payments, sharing | PWA + small backend ([[Backend Services and Auth]], [[Choosing a Backend as a Solo Dev]]) |
| Needs global hotkeys, tray, display or audio APIs | Desktop app (or Tauri with the same web UI) |
| Mostly content, SEO matters | Server-rendered site (Astro, Next.js) with PWA features on top |
| Must work offline on phones | PWA with IndexedDB, tested on a real iPhone |

## Stack
- **Vite + TypeScript + React, Svelte or Vue** for the front end ([[TypeScript Essentials for Apps]]).
- **Static hosting** for pure front-end apps (Cloudflare Pages, Netlify, GitHub Pages, Vercel — any static host with HTTPS).
- **`vite-plugin-pwa`** (Workbox under the hood) if you'd rather not hand-write the service worker (from memory, check maintenance).
- **Storage:** IndexedDB through a small wrapper (`idb-keyval` or `idb`), `localStorage` only for tiny preferences.
- **Backend only when needed:** [[Node and TypeScript APIs with Hono and Fastify]] or [[ASP.NET Core Minimal API Zero to Deployed]].

## Scaffold and folder layout
```powershell
npm create vite@latest session-timer -- --template vanilla-ts
cd session-timer
npm install
npm run dev
```
```text
session-timer/
  index.html
  public/
    manifest.webmanifest
    sw.js                # served from the site root so its scope is "/"
    icon-192.png  icon-512.png  icon-maskable-512.png
  src/main.ts
  vite.config.ts
```
A service worker's scope is the folder it's served from, so keep `sw.js` at the root.

---

## Minimal working example: an installable, offline "Session Timer"

**`index.html`**

Not run — check before use.
```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Session Timer</title>
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="theme-color" content="#111827">
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center;
           background: #111827; color: #f9fafb; font-family: system-ui; }
    #t { font-size: 18vw; font-variant-numeric: tabular-nums; }
    button { font-size: 1.2rem; padding: .6rem 1.4rem; }
    #update { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); display: none; }
  </style>
</head>
<body>
  <main>
    <div id="t">00:00</div>
    <button id="go">Start / Stop</button>
  </main>
  <button id="update">Update available - reload</button>
  <script>
    let start = null, timer = null;
    const t = document.getElementById("t");
    document.getElementById("go").onclick = () => {
      if (timer) { clearInterval(timer); timer = null; return; }
      start = Date.now();
      timer = setInterval(() => {
        const s = Math.floor((Date.now() - start) / 1000);
        t.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
      }, 250);
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then((reg) => {
        const offer = (worker) => {
          const btn = document.getElementById("update");
          btn.style.display = "block";
          btn.onclick = () => worker.postMessage("skipWaiting");
        };
        if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          nw?.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) offer(nw);
          });
        });
      });
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!reloading) { reloading = true; location.reload(); }
      });
    }
  </script>
</body>
</html>
```

**`manifest.webmanifest`**

Not run — check before use.
```json
{
  "id": "/",
  "name": "Session Timer",
  "short_name": "Timer",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#111827",
  "theme_color": "#111827",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "shortcuts": [
    { "name": "Start a session", "url": "/?start=1" }
  ]
}
```
Separate `any` and `maskable` icons are the safer pattern (a combined `"any maskable"` icon can look cropped).

**`sw.js`**: precache the shell, network-first for page navigations (so a new `index.html` is picked up), cache-first for static files, and wait for the user before activating an update.

Not run — check before use.
```js
const CACHE = "timer-v1"; // bump on every release
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  // No skipWaiting here: the page asks first (see "Update available" button).
});

self.addEventListener("message", (e) => {
  if (e.data === "skipWaiting") self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/index.html")));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
```
Serve over **HTTPS** (or `localhost` in development). Chrome and Edge then offer "Install app" in the address bar. Bump `CACHE` on every release. Vite fingerprints built asset names, so a real build should precache the generated file list (that's what `vite-plugin-pwa` automates).

### Local data with IndexedDB
Not run — check before use.
```ts
// npm i idb-keyval
import { get, set } from "idb-keyval";

type Session = { startedAt: number; seconds: number };

export async function saveSession(s: Session) {
  const all = (await get<Session[]>("sessions")) ?? [];
  all.push(s);
  await set("sessions", all);
}

export async function askPersistence() {
  if (navigator.storage?.persist) {
    const granted = await navigator.storage.persist(); // fewer evictions under disk pressure
    console.log("Persistent storage:", granted);
  }
}
```

---

## Key web APIs for app-like PWAs
| Need | API | Support notes |
|---|---|---|
| Install prompt | `beforeinstallprompt` (Chromium) | Not on Safari/Firefox desktop |
| Offline | Service worker + Cache Storage | All modern browsers |
| Local DB | IndexedDB | All; may be evicted without `persist()` |
| Files | File System Access API (`showOpenFilePicker`) | Chromium desktop |
| Open files from Explorer | Manifest `file_handlers` | Chromium desktop (from memory) |
| Custom links | Manifest `protocol_handlers` (`web+myapp:`) | Chromium |
| Share into the app | Manifest `share_target` | Android Chromium |
| Badge on icon | `navigator.setAppBadge(n)` | Chromium, installed apps |
| Push | Push API + Notifications | iOS only for home-screen apps (16.4+) |
| Window controls | `display_override: ["window-controls-overlay"]` | Chromium desktop |
| Windows widgets | Manifest `widgets` + Adaptive Cards | Edge/Windows ([[Overlays, Widgets and Desktop Skins Build Guide]]) |

Feature-detect every one of these.

---

## Package and publish
- **Deploy** the `dist/` folder to a static host. HTTPS is mandatory for service workers. Set cache headers: `sw.js` and `index.html` **no-cache**, fingerprinted assets long-lived.
- **Security headers:** a Content Security Policy, `X-Content-Type-Options: nosniff`, HTTPS only ([[App Security Basics]]).
- **Microsoft Store:** PWAs can be packaged as MSIX; **PWABuilder** is the usual tool (from memory, **unverified** this session). You need a Partner Center account.
- **Windows widgets from a PWA:** declared in the manifest, using Adaptive Card templates rather than HTML.
- **Android / Google Play:** installable from the browser; Play Store packaging uses a **Trusted Web Activity** (e.g. via Bubblewrap or PWABuilder) plus Digital Asset Links on your domain (from memory). Play requires a developer account ([[Shipping to the App Stores]]).
- **iOS:** "Add to Home Screen" works with more limits on background work; web push works only for home-screen apps. App Store listing needs a native wrapper and may be rejected if it's "just a website" (from memory). Test on a real iPhone.

## Updates
- Web apps update on deploy; the service worker controls when installed users see it. Use the waiting-worker prompt above.
- Never cache `index.html` forever; never cache API responses that contain user data without a plan.
- For breaking data changes, migrate IndexedDB versions in an `upgrade` step.

---

## Monetise
- **Subscriptions** fit naturally: there's a server and accounts anyway. Stripe, Paddle or Lemon Squeezy ([[Monetisation and Payments]]).
- **Freemium:** local-only free tier; paid cloud sync, sharing and history.
- **One-time unlock** tied to an account (simple for small tools).
- Merchant-of-record providers handle VAT for you ([[VAT and Sales Tax for Software Sellers]]).
- Store-packaged PWAs may have to use store billing for digital goods (rules vary; **unverified**).

---

## Feature ideas for this type
1. **Game-night planner**: pick a time and game, share a link, friends vote without installing anything.
2. **Loadout or settings sharer**: a shareable page of your per-game settings, exported from your desktop app.
3. **Phone remote for your PC app**: PWA on the phone talks to the desktop app on the LAN ([[Mobile Companion Apps Build Guide]]).
4. **Backlog tracker** synced with Steam data ([[Steam Tools Build Guide]]).
5. **Release dashboard** for your own apps: downloads, crashes and reviews ([[Analytics and Metrics for a Paid Desktop App]]).
6. **Colour palette tool** that exports tokens for WPF, CSS and Roblox ([[Colour & Palette Tools]]).
7. **Patch-notes reader** that remembers what you've read per game.
8. **Offline flashcards** for learning a language or game maps.
9. **Tournament bracket** with shareable read-only links.
10. **Password generator / breach checker page** that never sends the password (k-anonymity range queries, see [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]]).

## Good existing examples to study
- **Excalidraw** and **Squoosh**: offline-capable PWAs with file handling.
- **Photopea**: how far a web app can go.
- **Spotify / Discord web**: install prompts and window controls.
- **Google's web.dev PWA examples** and the PWABuilder samples.

## Worked example
**Build a small real one end to end: "SafePass", an offline password generator PWA with a breach check that never sends the password.** It is a useful free tool in its own right (or a lead magnet for any security product), works offline once installed, and shows the production setup: `vite-plugin-pwa` instead of a hand-written worker, a strict CSP, and k-anonymity calls to the Have I Been Pwned range API.

1. `npm create vite@latest safepass -- --template vanilla-ts`, then `npm i -D vite-plugin-pwa`.
2. Generator: `crypto.getRandomValues` with **rejection sampling** (no modulo bias), length 8–64, character sets, and a passphrase mode from a bundled word list.
3. Breach check: SHA-1 the password locally with `crypto.subtle`, send only the first 5 hex characters to `https://api.pwnedpasswords.com/range/<prefix>`, compare suffixes locally. Only runs when the user clicks and is online.
4. PWA: `registerType: "prompt"` so updates wait for the user (same idea as the hand-written worker above); precache the build output automatically.
5. Headers: CSP allowing only self plus the HIBP host for `connect-src`; `sw.js` and `index.html` no-cache.
6. Deploy to a static host; run Lighthouse; install from Edge; test offline; optional Microsoft Store package via PWABuilder.

Not run — check before use.
```ts
// src/gen.ts
const SETS = {
  lower: "abcdefghijkmnopqrstuvwxyz",       // no l: easier to read aloud
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",        // no I, O
  digits: "23456789",                       // no 0, 1
  symbols: "!#$%&*+-=?@^_~",
};

function randomIndex(max: number): number {
  // rejection sampling: discard values that would bias the modulo
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % max;
}

export function generate(length: number, use: Record<keyof typeof SETS, boolean>): string {
  const chosen = (Object.keys(SETS) as (keyof typeof SETS)[]).filter((k) => use[k]);
  if (chosen.length === 0) throw new Error("Pick at least one character set");
  const all = chosen.map((k) => SETS[k]).join("");
  const out = chosen.map((k) => SETS[k][randomIndex(SETS[k].length)]);   // at least one from each set
  while (out.length < length) out.push(all[randomIndex(all.length)]);
  for (let i = out.length - 1; i > 0; i--) { const j = randomIndex(i + 1); [out[i], out[j]] = [out[j], out[i]]; } // Fisher-Yates
  return out.join("");
}

export function entropyBits(length: number, poolSize: number): number {
  return Math.round(length * Math.log2(poolSize));
}
```

Not run — check before use.
```ts
// src/breach.ts - k-anonymity range query: the password and its full hash never leave the device
export async function timesPwned(password: string): Promise<number> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  const prefix = hex.slice(0, 5), suffix = hex.slice(5);
  const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, { headers: { "Add-Padding": "true" } });
  if (!res.ok) throw new Error(`Breach service replied ${res.status}`);
  for (const line of (await res.text()).split("\n")) {
    const [s, count] = line.trim().split(":");
    if (s === suffix) return Number(count);      // padded rows have count 0
  }
  return 0;
}
```
`Add-Padding: true` makes every response a similar size so the prefix is harder to infer from traffic. The range API is free and needs no key (the paid HIBP key is for the breached-account API, not passwords).

Not run — check before use.
```ts
// vite.config.ts
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: "prompt",                     // show "Update available" instead of swapping code under the user
      includeAssets: ["icon-192.png", "icon-512.png", "icon-maskable-512.png"],
      manifest: {
        id: "/", name: "SafePass", short_name: "SafePass", start_url: "/", display: "standalone",
        background_color: "#0f172a", theme_color: "#0f172a",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: { navigateFallback: "/index.html", globPatterns: ["**/*.{js,css,html,png,svg,txt}"] },
    }),
  ],
});
```
In `main.ts`: `import { registerSW } from "virtual:pwa-register"; const update = registerSW({ onNeedRefresh() { showUpdateButton(() => update(true)); } });` (API from the plugin docs as remembered, **unverified** for the current major).

Not run — check before use.
```text
# public/_headers (Cloudflare Pages / Netlify format)
/*
  Content-Security-Policy: default-src 'self'; connect-src 'self' https://api.pwnedpasswords.com; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/sw.js
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
```
Copy to clipboard with `navigator.clipboard.writeText(pw)` after a click, and say in the UI that web copies cannot be hidden from Windows clipboard history ([[Clipboard Managers Build Guide]]); that limit is a good reason to point power users at the desktop app. Background `#0f172a` matches the theme colour so the install splash does not flash white.

**Microsoft Store (optional):** enter the live URL at PWABuilder, download the Windows package (MSIX), and submit it in Partner Center as a new app. Listing, age rating and privacy policy URL are the same as for a desktop app ([[Where to Sell Desktop Software]]).

## What great looks like (acceptance bar)
| Area | Bar an AI can check |
|---|---|
| Performance | Lighthouse Performance 90+ on mobile; LCP under 2.5 s, INP under 200 ms, CLS under 0.1 at the 75th percentile ([[Web Performance and Core Web Vitals]]) |
| Install | Passes Chromium installability (manifest + SW + HTTPS); custom in-app "Install" button appears only when `beforeinstallprompt` fired; iOS users see a one-time "Share > Add to Home Screen" hint |
| Offline | App shell opens offline; screens that need the network say so with a retry button, never a blank page or browser dinosaur |
| Updates | New version announced with a toast; nothing reloads mid-edit; unsaved work survives the reload |
| Data | IndexedDB with versioned migrations; `persist()` requested after the user saves something meaningful; export/import as a file |
| Accessibility | WCAG 2.2 AA: keyboard-only use, visible focus, 4.5:1 text contrast, reduced-motion respected ([[Web Accessibility WCAG 2.2 AA]]) |
| Installed feel | No browser-looking UI: no blue link-underlines for buttons, `user-select: none` on chrome, safe-area insets on iPhone, theme colour matches the header, dark mode follows the system |
| Security | Strict CSP, no inline scripts, `Referrer-Policy`, no secrets in the bundle, auth cookies `HttpOnly; Secure; SameSite=Lax` ([[Web Security - OWASP Top 10 2025, CSP and Headers]]) |
| Store-ready | 512px icon + maskable icon, screenshots in the manifest (`screenshots` with `form_factor: "wide"` and `"narrow"`), `description`, privacy policy URL |

## What the best web apps do (feature benchmark)
| Feature | Seen in | Why it matters |
|---|---|---|
| Instant UI with optimistic updates and a local cache | Linear, Figma, Notion | Feels faster than native |
| Command palette (`Ctrl/Cmd+K`) | Linear, Vercel, GitHub | Power users never touch the mouse |
| Works offline and syncs later | Excalidraw, Google Docs offline, Todoist | Trust: nothing is lost on a train |
| Open files from the OS and save back | Excalidraw, Squoosh, Photopea, VS Code for the Web | Feels like a real desktop app |
| Share-to-app from the phone share sheet | Twitter/X Lite, Pinterest PWA | Capture without opening the app |
| Installable with its own window and title bar | Spotify, Discord, YouTube Music | Users keep it in the taskbar |
| Badges and notifications that respect the user | Slack, Gmail PWA | Return visits without spam |
| Keyboard shortcuts sheet (`?`) | Gmail, GitHub, Linear | Discoverability |
| Multiplayer cursors / presence | Figma, tldraw | Social proof inside the product |
| Clear "What's new" after updates | Linear changelog modal | Users see value from each release |

## Install button and iOS hint
Not run — check before use.
```ts
// install.ts
let deferred: any = null;
const btn = document.getElementById("install") as HTMLButtonElement;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();          // keep the event; show our own button instead of the mini-infobar
  deferred = e;
  btn.hidden = false;
});

btn.addEventListener("click", async () => {
  if (!deferred) return;
  deferred.prompt();
  const { outcome } = await deferred.userChoice; // "accepted" | "dismissed"
  deferred = null;
  btn.hidden = true;
  console.info("install", outcome);
});

window.addEventListener("appinstalled", () => { btn.hidden = true; });

// iOS Safari never fires beforeinstallprompt: show a one-time hint instead.
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
if (isIos && !standalone && !localStorage.getItem("iosHintShown")) {
  document.getElementById("ios-hint")!.hidden = false; // "Tap Share, then Add to Home Screen"
  localStorage.setItem("iosHintShown", "1");
}
```
Add for iOS: `<link rel="apple-touch-icon" href="/apple-touch-icon.png">` (180×180, no transparency), `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, and pad fixed headers with `env(safe-area-inset-top)`.

## Opening files from the OS (`file_handlers` + `launchQueue`)
Chromium desktop only; feature-detect and keep a normal file picker as the fallback.

Not run — check before use.
```json
{
  "file_handlers": [
    { "action": "/open", "accept": { "application/x-myboard": [".myboard"] }, "launch_type": "single-client" }
  ],
  "launch_handler": { "client_mode": "focus-existing" }
}
```
```ts
if ("launchQueue" in window) {
  (window as any).launchQueue.setConsumer(async (params: { files: FileSystemFileHandle[] }) => {
    for (const handle of params.files) {
      const file = await handle.getFile();
      await openDocument(await file.text(), handle);   // keep the handle to save back with createWritable()
    }
  });
}
```

## Web push end to end (server + client)
Works on Chromium, Firefox, Safari on macOS, and iOS/iPadOS 16.4+ home-screen apps.

Not run — check before use.
```ts
// server/push.ts — npm i web-push   (generate keys once: npx web-push generate-vapid-keys)
import webpush from "web-push";
webpush.setVapidDetails("mailto:support@example.com", process.env.VAPID_PUBLIC!, process.env.VAPID_PRIVATE!);

export async function notify(sub: webpush.PushSubscription, title: string, url: string) {
  try {
    await webpush.sendNotification(sub, JSON.stringify({ title, url }), { TTL: 3600, urgency: "normal" });
  } catch (e: any) {
    if (e.statusCode === 404 || e.statusCode === 410) await deleteSubscription(sub.endpoint); // expired
    else throw e;
  }
}
declare function deleteSubscription(endpoint: string): Promise<void>;
```
```ts
// client: call only from a click handler ("Turn on reminders")
export async function enablePush(vapidPublic: string) {
  const reg = await navigator.serviceWorker.ready;
  if ((await Notification.requestPermission()) !== "granted") return false;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidPublic });
  await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub) });
  return true;
}
```
```js
// sw.js additions
self.addEventListener("push", (e) => {
  const { title, url } = e.data?.json() ?? { title: "Update", url: "/" };
  e.waitUntil(self.registration.showNotification(title, { body: "", icon: "/icon-192.png", data: { url } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => new URL(c.url).pathname === e.notification.data.url);
    return open ? open.focus() : clients.openWindow(e.notification.data.url);
  }));
});
```
Rules: ask only after the user shows intent, every push must show a notification (`userVisibleOnly`), let users pick categories, and delete subscriptions on 404/410.

## Desktop polish: Window Controls Overlay
Not run — check before use.
```css
/* manifest: "display_override": ["window-controls-overlay", "standalone"] */
.titlebar {
  position: fixed;
  left: env(titlebar-area-x, 0);
  top: env(titlebar-area-y, 0);
  width: env(titlebar-area-width, 100%);
  height: env(titlebar-area-height, 40px);
  -webkit-app-region: drag;          /* draggable like a native title bar */
  app-region: drag;
}
.titlebar button, .titlebar input { -webkit-app-region: no-drag; app-region: no-drag; }
```

## Google Play via Trusted Web Activity (Bubblewrap)
Not run — check before use.
```powershell
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://app.example.com/manifest.webmanifest
bubblewrap build          # produces an .aab for Play and a signed .apk for testing
```
Then publish `https://app.example.com/.well-known/assetlinks.json` with your package name and the **Play App Signing** SHA-256 fingerprint (from Play Console > App integrity), or the TWA shows a browser bar. New personal Play developer accounts must run a closed test with at least 12 testers for 14 days before production (policy as remembered from 2023–2024; **unverified** for 2026, check Play Console).

## Second worked example: team stand-up board (SaaS-style PWA with push)
A small SaaS where each team member posts "yesterday / today / blockers" and gets a 09:00 reminder push. Different shape from SafePass: accounts, a server, notifications, and multi-device sync.

1. **Stack:** Vite + React front end, Hono API on Node 22, SQLite (or Postgres) with Drizzle, Better Auth or Clerk for sign-in ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]).
2. **Data:** `teams`, `members`, `posts(team_id, member_id, day, yesterday, today, blockers)`, `push_subs(member_id, endpoint, p256dh, auth, tz)`.
3. **Offline:** drafts saved to IndexedDB on every keystroke (debounced 500 ms); a `pending` queue replays POSTs when `online` fires. Show "Saved on this device" vs "Synced" badges.
4. **Reminders:** a cron job every 15 minutes finds members whose local time is 09:00–09:14 and who have not posted, and calls `notify()` above. Store each member's IANA time zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`), never an offset.
5. **Billing:** free for 3 members, paid per team above that via a merchant of record ([[Payments Backend Deep Dive - Stripe Paddle and Polar]]).

Not run — check before use.
```ts
// client/outbox.ts — offline-safe writes (npm i idb)
import { openDB } from "idb";
const db = openDB("standup", 1, { upgrade(d) { d.createObjectStore("outbox", { keyPath: "id" }); } });

export async function savePost(post: { id: string; day: string; yesterday: string; today: string; blockers: string }) {
  await (await db).put("outbox", post);
  void flush();
}

export async function flush() {
  if (!navigator.onLine) return;
  const store = (await db).transaction("outbox", "readwrite").store;
  for (const post of await store.getAll()) {
    const r = await fetch("/api/posts", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(post) });
    if (r.ok) await (await db).delete("outbox", post.id);   // idempotent PUT by id: safe to retry
    else if (r.status >= 400 && r.status < 500) { await (await db).delete("outbox", post.id); reportConflict(post); }
    else break;                                              // 5xx: try again later
  }
}
window.addEventListener("online", () => void flush());
declare function reportConflict(p: unknown): void;
```
Idempotent `PUT /api/posts/:id` with a client-generated ID (`crypto.randomUUID()`) is what makes retries safe.

## Common AI mistakes on PWAs
1. **`skipWaiting()` + `clients.claim()` in install** with no prompt: users get half-old, half-new code.
2. **Caching `index.html` cache-first**: the app never updates.
3. **Precaching hashed Vite assets by hand** with a fixed list; it breaks on the next build. Use `vite-plugin-pwa` or Workbox `injectManifest`.
4. **Asking for notification permission on page load.** Browsers now penalise this (quieter prompts) and users block it.
5. **Assuming `beforeinstallprompt` exists** everywhere; it is Chromium-only.
6. **Storing auth tokens in `localStorage`**; XSS can read them. Prefer `HttpOnly` cookies.
7. **Using `localStorage` for app data** (5 MB, synchronous, string-only). Use IndexedDB.
8. **Forgetting `id` in the manifest**, so a later `start_url` change creates a "new" app for installed users.
9. **No offline page for non-cached routes**, showing the browser error.
10. **Testing only on desktop Chrome.** iOS Safari differs in storage limits, push, install and viewport behaviour.

---

## Pitfalls
- **Stale caches**: version the cache, network-first navigations, update prompt.
- **`skipWaiting` in `install`** swaps code under open tabs and can break them mid-session. Ask first (as above).
- **Service workers only on HTTPS** (or localhost).
- **Storage eviction** without `persist()`; always offer export.
- **No real OS integration:** no global hotkeys, tray or process detection.
- **Browser differences:** install prompts, file system access and badging vary.
- **Security:** a web app that stores secrets needs a threat model ([[App Security Basics]]). For apps that store credentials or 2FA secrets read [[Password Manager Architecture]] first.
- **Wrong scope**: `sw.js` under `/js/` can't control `/`.
- **Missing manifest `id`**: changing `start_url` later splits installs.
- **Permission prompts on load** get blocked; ask from a click with context.
- **Push subscriptions never cleaned up**; delete on 404/410.
- **iOS storage**: Safari can clear script-writable storage for sites not used for 7 days unless installed to the home screen (Intelligent Tracking Prevention, from memory). Installed apps are exempt.

## Checklist
- [ ] Manifest with `id`, `name`, `start_url`, `display`, 192 and 512 icons (+ maskable)
- [ ] Service worker: versioned cache, network-first navigations, update prompt
- [ ] `sw.js` and `index.html` served no-cache
- [ ] Lighthouse PWA/installability checks pass in Chrome DevTools
- [ ] Offline test: DevTools > Network > Offline, reload
- [ ] Tested on Android Chrome and a real iPhone
- [ ] Data export and privacy policy
- [ ] Manifest `screenshots` (wide + narrow), `description`, `id` set
- [ ] Custom install button + iOS hint; `appinstalled` hides it
- [ ] Offline fallback page for uncached routes
- [ ] Lighthouse Performance 90+ mobile; Core Web Vitals in the green
- [ ] Notification permission asked only from a user action

## Quick reference
| Task | How |
|---|---|
| Scaffold | `npm create vite@latest app -- --template vanilla-ts` |
| Inspect SW | DevTools > Application > Service workers |
| Clear site data | DevTools > Application > Storage > Clear site data |
| Persist storage | `navigator.storage.persist()` |
| Badge | `navigator.setAppBadge(3)` |

## FAQ
**PWA or desktop app?**
PWA when reach matters and you need no OS hooks; desktop (or Tauri with the same UI) for hotkeys, tray, display, audio or process APIs.

**What does hosting cost?**
A static PWA runs on free tiers of Cloudflare Pages, Netlify, GitHub Pages or Vercel. Costs start when you add a backend, accounts or heavy bandwidth.

**Can a PWA be in the Microsoft Store?**
Yes, packaged as MSIX (PWABuilder is the usual tool, **unverified** current flow). Partner Center registration is needed; individual accounts were made free in 2025 (**unverified**).

**Can a PWA be in Google Play or the App Store?**
Google Play via a Trusted Web Activity plus Digital Asset Links. Apple often rejects apps that are "just a website", so plan on Safari "Add to Home Screen" for iOS.

**Why do users still see the old version?**
The new service worker is waiting. Show an update prompt, serve `sw.js` and `index.html` no-cache, and never `skipWaiting` silently during install.

**Is IndexedDB data safe from being deleted?**
Not guaranteed: browsers can evict it under storage pressure unless `navigator.storage.persist()` is granted, and users can clear site data. Always offer export.

**Do PWAs get push notifications on iPhone?**
Only when installed to the home screen (iOS 16.4+), and only after the user grants permission from a user gesture.

**Can I charge inside a store-packaged PWA?**
Store rules may require store billing for digital goods; on the open web use Stripe, Paddle or Lemon Squeezy ([[Monetisation and Payments]]).
**Do I still need the "PWA" Lighthouse category?**
Lighthouse removed its separate PWA category in version 12 (2024, from memory). Check installability in DevTools > Application > Manifest instead, and use the Performance, Accessibility and Best Practices scores.

**How do I make a PWA open files from Explorer or Finder?**
Declare `file_handlers` in the manifest and read files through `launchQueue` (Chromium desktop). Safari and Firefox need a normal file picker fallback.

**Can a PWA run code in the background on a schedule?**
Only in limited ways: Periodic Background Sync (Chromium, installed apps, browser-chosen timing) and push messages. For guaranteed schedules, send push from your server.

**What is the biggest iOS difference?**
No install prompt, push only for home-screen apps, and storage that Safari may clear for sites not used recently unless the app is installed. Test on a real device.

---

## Unverified / changes fast
- PWABuilder as the current Microsoft Store route; Partner Center fees.
- TWA/Bubblewrap tooling; iOS App Store policy for wrapped web apps.
- `vite-plugin-pwa` maintenance; `file_handlers` support; store billing rules for PWAs.
- Search budget ran out before this note's platform facts could be re-checked in 2026-11.
- Play Console closed-testing requirement (12 testers, 14 days) for new personal accounts.
- Lighthouse PWA category removal (version 12); iOS ITP 7-day storage cap details.
- `file_handlers`, `launch_handler` and Window Controls Overlay support outside Chromium.

## Real-world references
- [[Template - Vite React SPA]] — the AI Build Kit starter for a Vite front end.
- [[Template - Next.js SaaS App]] — when the PWA grows accounts and billing.
- [[Reference Repos - Websites and Web Apps]] — Excalidraw, Squoosh and other PWAs to study.
- [[Cookbook - React and Frontend Recipes]] — front-end patterns used here.
- [[Platform Policies and Guidelines Directory]] — store rules for packaged web apps.
- MDN Progressive web apps: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps
- vite-plugin-pwa docs: https://vite-pwa-org.netlify.app/
- Pwned Passwords range API: https://haveibeenpwned.com/API/v3#PwnedPasswords

## Sources
- https://learn.microsoft.com/en-gb/microsoft-edge/progressive-web-apps-chromium/how-to/widgets — PWA widgets in the manifest.
- https://learn.microsoft.com/windows/apps/develop/widgets/web-widget-providers — web widget providers.
- Service worker lifecycle and manifest fields are from MDN/web.dev knowledge, not re-fetched this session (**check** MDN "Using Service Workers" and "Web app manifests").
- https://web.dev/articles/customize-install — `beforeinstallprompt` custom install button (from memory, not re-fetched 2026-12-01).
- https://developer.chrome.com/docs/capabilities/web-apis/file-handling — `file_handlers` and `launchQueue` (from memory).
- https://github.com/web-push-libs/web-push — Node `web-push` library and VAPID usage.
- https://github.com/GoogleChromeLabs/bubblewrap — Trusted Web Activity CLI.

## Related
- [[Web and Desktop Frameworks]] · [[Offline-first and Sync]] · [[Full-stack Starter Template for a Solo Dev]]
- [[Mobile Companion Apps Build Guide]] · [[Overlays, Widgets and Desktop Skins Build Guide]]
- [[Monetisation and Payments]] · [[VAT and Sales Tax for Software Sellers]] · [[App Security Basics]]
- [[Web and SaaS UI References]]
- [[App Types Playbook MOC]]
