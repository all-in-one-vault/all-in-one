---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, pwa, service-worker, offline, manifest]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Turn a website into an installable, offline-capable app: web app manifest fields, service worker caching strategies, vite-plugin-pwa and Serwist setups, install prompts per browser, iOS limits, web push, update flow, storage, and shipping a PWA to the Microsoft Store and Google Play."
use-when: ["making a web tool installable on Windows, Android or iOS", "adding offline support or caching to a site", "choosing between a PWA and a desktop app", "publishing a PWA to the Microsoft Store or Play Store", "a PWA shows stale content after deploys"]
stack: [pwa, service-worker, workbox, vite-plugin-pwa, serwist, indexeddb]
level: intermediate
verified: 2026-11-28
---

# PWAs and Installable Web Apps

> [!summary] TL;DR
> - A PWA = **HTTPS + a web app manifest + a service worker**. It installs with its own window and icon on Windows, ChromeOS, Android and (via Add to Home Screen) iOS/iPadOS and macOS Safari.
> - Use a plugin, not a hand-written service worker: **vite-plugin-pwa** (Vite/Astro/SvelteKit) or **Serwist** (Next.js). Both wrap Workbox.
> - Caching: **precache** the app shell; **stale-while-revalidate** for assets; **network-first** for HTML/API; never cache authenticated API responses blindly.
> - Show your own **Install** button on Chromium (`beforeinstallprompt`); on iOS show instructions (Share → Add to Home Screen). Web push works on iOS 16.4+ **only for installed** PWAs.
> - Ship a clear **"New version — reload"** prompt; stale service workers are the most common PWA bug.

## Use this note when
- Your tool (timer, tracker, calculator, overlay helper, companion app) doesn't need deep OS access.
- You want offline support for a web app.
- You want a Store listing without writing a native app.

Read instead: [[Web Apps and PWAs Build Guide]] for a tiny build-from-scratch example and monetisation ideas, [[Offline-first and Sync]] for syncing data, [[Windows Desktop Stack Picks]] when you need hotkeys, system APIs or process access (tray tools, overlays and system utilities need native code).

## PWA vs desktop app

| Need | PWA | Desktop (WPF/WinUI/Tauri/Electron) |
|---|---|---|
| Install without SmartScreen/signing | Yes | Needs code signing |
| Global hotkeys, tray, start with Windows | No (limited) | Yes |
| Change display settings / GPU APIs / read processes | No | Yes |
| Offline | Yes (service worker) | Yes |
| File system | File System Access API (Chromium), OPFS everywhere | Full |
| Push notifications | Yes (iOS only when installed) | Yes |
| One codebase for phone + PC | Yes | Partly (Tauri mobile, MAUI) |

## The manifest

Not run — check before use.

```json
{
  "id": "/",
  "name": "Session Tracker",
  "short_name": "Sessions",
  "description": "Track gaming sessions and breaks.",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "display_override": ["window-controls-overlay", "standalone"],
  "orientation": "any",
  "background_color": "#0F172A",
  "theme_color": "#0F172A",
  "lang": "en-GB",
  "categories": ["games", "productivity"],
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "screenshots": [
    { "src": "/shots/wide.png", "sizes": "1920x1080", "type": "image/png", "form_factor": "wide", "label": "Dashboard" },
    { "src": "/shots/narrow.png", "sizes": "1080x1920", "type": "image/png", "form_factor": "narrow", "label": "Timer" }
  ],
  "shortcuts": [
    { "name": "Start session", "url": "/start", "icons": [{ "src": "/icons/play-96.png", "sizes": "96x96" }] }
  ]
}
```
```html
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0F172A">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png">
<meta name="apple-mobile-web-app-title" content="Sessions">
```
- `screenshots` with `form_factor` give Chromium the richer install dialog.
- Maskable icon: keep the logo inside the central 80% "safe zone".
- `id` keeps the app identity stable if `start_url` changes.

## Caching strategies

| Strategy | What | Use for |
|---|---|---|
| **Precache** | Download at install, versioned | App shell: HTML shell, JS, CSS, icons, fonts |
| **Cache first** | Serve cache, fetch if missing | Hashed static assets, fonts |
| **Stale-while-revalidate** | Serve cache, update in background | Images, non-critical JSON |
| **Network first** (with timeout) | Try network, fall back to cache | HTML pages, API GETs that may go offline |
| **Network only** | Never cache | Auth, payments, POST/PUT, personal data |

## Setup A: Vite + vite-plugin-pwa
```bash
npm install -D vite-plugin-pwa
```
```ts
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",                  // ask the user before updating
      includeAssets: ["icons/*.png", "fonts/*.woff2"],
      manifest: false,                         // we ship public/manifest.webmanifest ourselves
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          { urlPattern: ({ url }) => url.pathname.startsWith("/api/public/"),
            handler: "NetworkFirst", options: { cacheName: "api", networkTimeoutSeconds: 3, expiration: { maxEntries: 50, maxAgeSeconds: 86400 } } },
          { urlPattern: ({ request }) => request.destination === "image",
            handler: "StaleWhileRevalidate", options: { cacheName: "images", expiration: { maxEntries: 100 } } },
        ],
      },
    }),
  ],
});
```
```tsx
// src/UpdatePrompt.tsx
import { useRegisterSW } from "virtual:pwa-register/react";

export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], offlineReady: [offlineReady], updateServiceWorker } = useRegisterSW();
  if (!needRefresh && !offlineReady) return null;
  return (
    <div role="status" className="fixed bottom-4 left-4 rounded-lg bg-slate-900 p-4 text-white">
      {needRefresh ? (
        <>New version available. <button onClick={() => updateServiceWorker(true)}>Reload</button>{" "}
          <button onClick={() => setNeedRefresh(false)}>Later</button></>
      ) : "Ready to work offline."}
    </div>
  );
}
```
Add `"types": ["vite-plugin-pwa/react"]` (or a `/// <reference types="vite-plugin-pwa/react" />`) for the virtual module types. Astro: `@vite-pwa/astro`; SvelteKit: `@vite-pwa/sveltekit`.

## Setup B: Next.js + Serwist
```bash
npm install @serwist/next && npm install -D serwist
```
```ts
// next.config.ts
import withSerwistInit from "@serwist/next";
const withSerwist = withSerwistInit({ swSrc: "app/sw.ts", swDest: "public/sw.js", disable: process.env.NODE_ENV === "development" });
export default withSerwist({ /* your Next config */ });
```
```ts
// app/sw.ts
import { defaultCache } from "@serwist/next/worker";
import { Serwist, type PrecacheEntry } from "serwist";
declare const self: ServiceWorkerGlobalScope & { __SW_MANIFEST: (PrecacheEntry | string)[] };

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: false,          // let the UI prompt for updates
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: defaultCache,
  fallbacks: { entries: [{ url: "/offline", matcher: ({ request }) => request.destination === "document" }] },
});
serwist.addEventListeners();
```
Serwist with Turbopack builds may need extra config; **check Serwist's Next.js 16 docs** (`@serwist/turbopack` or webpack build). Next.js also documents a manual PWA guide (manifest via `app/manifest.ts`, hand-written `sw.js`).

## Install button
```ts
// install.ts — Chromium (Chrome, Edge, Samsung Internet). Safari and Firefox desktop don't fire this event.
let deferred: (Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }) | null = null;
const btn = document.getElementById("install") as HTMLButtonElement | null;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e as typeof deferred;
  btn?.removeAttribute("hidden");
});
btn?.addEventListener("click", async () => {
  if (!deferred) return;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null; btn.hidden = true;
  console.log("install", outcome);            // send to analytics
});
window.addEventListener("appinstalled", () => { btn?.setAttribute("hidden", ""); });

// iOS: show instructions instead
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const isStandalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
if (isIOS && !isStandalone) document.getElementById("ios-install-help")?.removeAttribute("hidden");
```

## Platform notes (checked 2026-11)
| Platform | Install | Notes |
|---|---|---|
| Windows (Chrome/Edge) | Install icon in address bar, or your button | Appears in Start menu, taskbar; window controls overlay; Edge sidebar |
| Android (Chrome) | Install prompt / menu | Can be wrapped as a Trusted Web Activity for Play |
| iOS/iPadOS Safari | Share → Add to Home Screen (also from other browsers on recent iOS, **unverified**) | No `beforeinstallprompt`; push needs install; storage can be evicted if unused for weeks |
| macOS Safari 17+ | File → Add to Dock | Works without the manifest too |
| Firefox desktop | No install (except via extensions) | Service worker/offline still works |

Apple dropped and then restored home-screen web apps in the EU in 2024 under the DMA; check the current EU status if that's your market (**unverified** for 2026).

## Push notifications (short version)
1. Ask permission **after** a user action ("Notify me when my timer ends") — never on page load.
2. `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID_PUBLIC_KEY })`.
3. Store the subscription server-side; send with the `web-push` library using your **VAPID private key from an env var**.
4. Handle `push` and `notificationclick` in the service worker.

## Storage
| API | Use | Limits |
|---|---|---|
| IndexedDB (via `idb` or Dexie) | Structured data, offline queue | Large (a share of disk); can be evicted |
| OPFS (Origin Private File System) | Fast private files, SQLite WASM | Same quota |
| Cache Storage | HTTP responses (service worker) | Same quota |
| `localStorage` | Tiny prefs only | ~5 MB, synchronous |
Call `await navigator.storage.persist()` after the user saves important data, and offer export/backup.

## Store distribution
- **Microsoft Store**: package with **PWABuilder** (pwabuilder.com) → MSIX → Partner Center. No code signing cert needed; Microsoft signs Store packages. Developer account for individuals has been free since 2024–2025 (**unverified** still free).
- **Google Play**: **Trusted Web Activity** via Bubblewrap or PWABuilder; needs Digital Asset Links (`/.well-known/assetlinks.json`). Play's 12-tester/14-day rule applies to new personal accounts (see [[Shipping to the App Stores]]).
- **Apple App Store**: a pure web wrapper is likely rejected under guideline 4.2 (minimum functionality); add native value or skip.

## Checklist
- [ ] HTTPS, manifest linked, 192 + 512 + maskable icons, screenshots
- [ ] Service worker via plugin; app shell precached; API strategy chosen per route
- [ ] Authenticated/personal responses **not** cached (or cached per user and cleared on logout)
- [ ] Offline page/fallback works (test DevTools → Network → Offline)
- [ ] Update prompt shown; no infinite stale versions
- [ ] Install button (Chromium) + iOS instructions
- [ ] Lighthouse/DevTools Application panel shows the manifest as installable
- [ ] Storage persistence requested where data matters; export available
- [ ] Push only on user action

## Quick reference
| Need | API |
|---|---|
| Detect installed | `matchMedia("(display-mode: standalone)")` |
| App badge | `navigator.setAppBadge(3)` / `clearAppBadge()` |
| Share | `navigator.share({ title, url })` |
| Open files | `"file_handlers"` in manifest (Chromium) |
| Custom URL scheme | `"protocol_handlers"` (Chromium) |
| Wake lock (timers) | `navigator.wakeLock.request("screen")` |
| Background sync | Workbox `BackgroundSyncPlugin` (Chromium) |

## Setup C: Astro 7 + @vite-pwa/astro
Not run — check before use.
```bash
pnpm add -D @vite-pwa/astro
```
```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import AstroPWA from "@vite-pwa/astro";

export default defineConfig({
  site: "https://skyhop.example",
  integrations: [
    AstroPWA({
      registerType: "prompt",
      scope: "/lab/",                        // only the tool is a PWA, not the marketing site
      base: "/lab/",
      manifest: {
        id: "/lab/", name: "SkyHop Level Lab", short_name: "Level Lab",
        start_url: "/lab/", scope: "/lab/", display: "standalone",
        background_color: "#0B0F19", theme_color: "#0B0F19",
        icons: [
          { src: "/lab/icons/192.png", sizes: "192x192", type: "image/png" },
          { src: "/lab/icons/512.png", sizes: "512x512", type: "image/png" },
          { src: "/lab/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["lab/**/*.{html,js,css,svg,png,avif,woff2}"],
        navigateFallback: "/lab/",
        navigateFallbackAllowlist: [/^\/lab\//],
      },
    }),
  ],
});
```
- Astro 7 runs on **Vite 8** (Rolldown-based). Use a vite-plugin-pwa / `@vite-pwa/astro` release that lists Vite 8 support in its peer dependencies — **unverified** which minimum version that is; check `npm view @vite-pwa/astro peerDependencies`.
- Scoping the PWA to `/lab/` keeps the service worker away from the marketing pages, so a stale cache can never hide a new price or download link.
- With Astro's `<ClientRouter />`, register the service worker once in the layout, not per page.

## Windows integration features (Chromium/Edge)
| Manifest member | What it does on Windows | Status |
|---|---|---|
| `protocol_handlers` | Registers `web+skyhop://` links to open the PWA | Chromium; scheme must start with `web+` unless it is a safelisted scheme |
| `file_handlers` | "Open with" for file types (e.g. `.skylevel`) | Chromium desktop |
| `launch_handler` `{ "client_mode": "focus-existing" }` | Reuse the open window instead of a new one | Chromium |
| `share_target` | Appear in the Windows/Android share sheet | Chromium (Android mainly) |
| `display_override: ["window-controls-overlay"]` | Draw into the title bar area | Chromium desktop |
| `edge_side_panel` | Pin in Edge's sidebar | Edge only |
| `widgets` | Windows Widgets board | Edge, experimental — **unverified** current status |

A desktop app or game can register its own custom URI scheme (`skyhop://`) through the installer, and a web page can link to it — that is how the web Level Lab hands a level to the installed game in the worked example below. Browsers show a confirmation prompt before opening an external app.

## PWAs and security products
A security app's web client as a PWA (a password manager's web vault such as Bitwarden's, an end-to-end encrypted notes app, an authenticator's web view) is possible but raises the bar:
- **Never cache decrypted data** in Cache Storage or IndexedDB. Cache only the app shell; keep the encrypted data blob and decrypt in memory.
- **The service worker is code you serve on every visit.** A compromised deploy can ship a malicious worker that persists. Use a strict CSP. Subresource Integrity cannot cover the worker itself, so protect the deploy pipeline (signed commits, protected branches, 2FA) — see [[Web Security - OWASP Top 10 2025, CSP and Headers]].
- **Clear on logout:** `caches.delete()` for any user caches, IndexedDB `deleteDatabase`, and `navigator.serviceWorker` message to drop in-memory state.
- **Auto-lock:** lock after idle using the Idle Detection API (Chromium, permission-gated) or a simple inactivity timer.
For a small team, a native app (plus a browser extension where autofill is needed) is usually the safer first security product ([[Browser Extension Autofill and Pitfalls]]).

## Testing a PWA
- DevTools → Application: manifest errors, installability, service worker status, "Update on reload", "Offline", storage usage and "Clear site data".
- Lighthouse no longer has a separate PWA category (removed in Lighthouse 12, 2024); use the Application panel and the manifest checks instead.
- Playwright (Chromium) can test offline mode: `await context.setOffline(true)` after the service worker is active (`await page.evaluate(() => navigator.serviceWorker.ready)`).

## Worked example
**Goal:** add an installable **Level Lab** at `/lab/` to the website of SkyHop, an example Godot platformer: players browse community-made levels, preview each one, save favourites offline, and click "Play in SkyHop" to open the installed game with that level.

Not run — check before use.

**Step 1 — decide what is PWA and what is not.** Only `/lab/` gets a manifest and service worker. Landing, pricing and download stay plain static pages (Setup C above).

**Step 2 — preview without the game engine.** Each level ships a pre-rendered thumbnail and a few stats in JSON at build time, so the page needs no game code:
```astro
---
// src/pages/lab/index.astro
import levels from "../../data/levels.json";   // [{ id, name, author, difficulty: 1..5, minVersion }]
---
<ul class="grid gap-6 md:grid-cols-3">
  {levels.map((l) => (
    <li class="level">
      <img src={`/lab/thumbs/${l.id}.avif`} alt={`${l.name}, a level by ${l.author}`} width="640" height="360" loading="lazy" />
      <h2>{l.name}</h2>
      <p>Difficulty {l.difficulty}/5 · needs SkyHop {l.minVersion}+</p>
      <button data-save={l.id}>Save offline</button>
      <a href={`skyhop://level/import?id=${encodeURIComponent(l.id)}`}>Play in SkyHop</a>
    </li>
  ))}
</ul>
```
Label community levels clearly as player-made and show the minimum game version, so a click never opens a level the installed game can't load.

**Step 3 — favourites in IndexedDB.**
```ts
// src/lib/favs.ts
import { openDB } from "idb";
const db = openDB("level-lab", 1, { upgrade: (d) => d.createObjectStore("favs", { keyPath: "id" }) });
export const saveFav = async (p: { id: string; name: string }) => (await db).put("favs", p);
export const listFavs = async () => (await db).getAll("favs");
```
Call `navigator.storage.persist()` after the first save so the browser is less likely to evict it.

**Step 4 — the desktop side.** The game's installer registers `skyhop://` in `HKCU\Software\Classes\skyhop` pointing at `SkyHop.exe "%1"`; the game parses the URL, fetches the level JSON from `https://skyhop.example/lab/levels/<id>.json`, validates it (size limits, known tile ids, no scripts), and asks the player to confirm before importing. Treat every field as untrusted input ([[Godot 4 Crash Course]], [[Build a Small Game Start to Finish in Godot]]).

**Step 5 — update prompt.** Use the `UpdatePrompt` pattern above (`registerType: "prompt"`); a new level list ships with each deploy and players see "New levels available — reload".

**Step 6 — install UX.** Show "Install Level Lab" only after a user saves a favourite (Chromium `beforeinstallprompt`), and iOS instructions on iPhone. Do not prompt on first visit.

**Step 7 — test offline.** Load `/lab/`, save two favourites, go offline in DevTools, reload: the page and favourites load; "Play in SkyHop" still works because the game fetches the level when online, or reads it from its own cache.

## Pitfalls
- **One service worker scoped to the whole marketing site** — a caching bug can hide new prices and download links. Scope PWAs to the tool's path.
- **Using an old vite-plugin-pwa with Astro 7 / Vite 8** — check peer dependencies before upgrading.
- **Custom URI links that pass raw settings to a native app** — the app must validate and confirm, or any web page can push content or settings into it.
- **`skipWaiting` + `clientsClaim` with no prompt** — the page swaps code mid-session and breaks. Prompt, or only skip waiting on navigation.
- **Caching `index.html` cache-first forever** — users never see new deploys.
- **Service worker on `localhost` hiding your changes** — tick "Update on reload" in DevTools or disable in dev.
- **Serving `sw.js` with long cache headers** — set `Cache-Control: no-cache` on the service worker file.
- **Promising iOS push to non-installed users** — it won't work.
- **Storing secrets or tokens in Cache Storage/IndexedDB** — readable by any XSS.

## FAQ
**Can the app itself be a PWA?** Depends on what it touches. A habit tracker, recipe app or small web-exported game can be; a tray utility that needs hotkeys, system settings or process access can't, so the PWA can only be a companion (presets, levels, docs, account).

**Do PWAs still need code signing on Windows?** No; installing a PWA from Edge or Chrome needs no certificate. Store packages built with PWABuilder are signed by Microsoft.

**Is Lighthouse's PWA score gone?** Yes, Lighthouse removed the PWA category in version 12 (2024). Use DevTools' Application panel and manifest warnings.

**Will my PWA work on iPhone?** Yes as a home-screen web app with offline support; no install prompt, push only after install, and storage may be evicted after weeks without use.

**How do I force everyone onto a new version?** You cannot force it instantly; the new worker activates when old tabs close or the user accepts the prompt. For urgent fixes, call `registration.update()` on load and skip waiting after the user accepts.

**Should a marketing site have a service worker at all?** Usually no. It adds update risk for little gain; CDN caching already makes static pages fast.

**What is the safest way to "unregister" a broken service worker?** Deploy a new `sw.js` that calls `self.registration.unregister()` and clears caches, or send `Clear-Site-Data: "cache", "storage"` on a page — test it first; it wipes user data too.

**Can a PWA read the game library or running processes?** No. That needs a native app or an extension with native messaging.

## What great looks like
A PWA is production-grade when:
- [ ] **Installs cleanly** on Chrome/Edge desktop, Android Chrome and iOS Safari, with a correct name, maskable icon, theme colour and no white flash on launch (manifest `background_color` matches the app background).
- [ ] **Launches offline to something useful** — the app shell plus the user's last data, never the browser's dinosaur page. Offline state is visible ("Offline — changes will sync") and nothing pretends to have saved when it has not.
- [ ] **Updates predictably**: a new deploy is picked up within one session, the user is told, and no tab runs mixed old/new code.
- [ ] **Feels native on phones**: safe-area insets respected, no 300 ms tap delay, no accidental pinch-zoom on inputs (16 px minimum input font), overscroll behaviour set, standalone mode hides browser-only UI such as "Install" buttons.
- [ ] **No private data in shared caches**, and logout clears caches, IndexedDB and in-memory state.
- [ ] **Push is opt-in after a clear user action**, every notification is actionable, and there is an in-app way to turn categories off.
- [ ] **Storage is durable** where it matters (`navigator.storage.persist()`), with export/import or server sync as the backup.
- [ ] **Tested** in DevTools Application panel, on a real iPhone and a real Android device, offline and on a flaky network.

## Native-feel details for phones
Not run — check before use.
```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
```
```css
/* Respect notches and home indicators in standalone mode */
.app-header { padding-top: max(0.75rem, env(safe-area-inset-top)); }
.tab-bar    { padding-bottom: max(0.5rem, env(safe-area-inset-bottom)); position: fixed; inset-inline: 0; bottom: 0; }

/* Behave like an app, not a document */
html { -webkit-tap-highlight-color: transparent; overscroll-behavior-y: none; }   /* no pull-to-refresh bounce in the shell */
input, select, textarea { font-size: max(16px, 1rem); }                          /* iOS zooms on inputs under 16px */
button, a { touch-action: manipulation; }                                         /* no double-tap zoom delay */

/* Hide "Install" and "Open in app" UI once installed */
@media (display-mode: standalone) { .install-cta { display: none; } }
```
- Use `100dvh` (or `min-h-dvh`) rather than `100vh` for full-height layouts; mobile browser toolbars change the viewport.
- Long-press menus and text selection: leave them on for content, turn off (`user-select: none`) only on game-like controls.
- Haptics: `navigator.vibrate(10)` works on Android Chrome, not on iOS Safari — treat it as a bonus.

## Offline outbox: queue writes and replay them
Background Sync is Chromium-only, so a portable PWA keeps its own outbox in IndexedDB and replays it when the app is online again.

Not run — check before use.
```ts
// src/lib/outbox.ts
import { openDB } from "idb";

type Job = { id: string; url: string; method: "POST" | "PATCH" | "DELETE"; body: unknown; createdAt: number };
const db = openDB("outbox", 1, { upgrade: (d) => d.createObjectStore("jobs", { keyPath: "id" }) });

export async function enqueue(job: Omit<Job, "id" | "createdAt">) {
  const full: Job = { ...job, id: crypto.randomUUID(), createdAt: Date.now() };
  await (await db).put("jobs", full);
  void flush();
  return full.id;                      // send this id as an idempotency key so replays never double-apply
}

let flushing = false;
export async function flush() {
  if (flushing || !navigator.onLine) return;
  flushing = true;
  try {
    const jobs = (await (await db).getAll("jobs")).sort((a, b) => a.createdAt - b.createdAt);
    for (const job of jobs) {
      const res = await fetch(job.url, {
        method: job.method,
        headers: { "content-type": "application/json", "idempotency-key": job.id },
        body: JSON.stringify(job.body),
      }).catch(() => null);
      if (!res) break;                                     // still offline: stop, keep order
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
        await (await db).delete("jobs", job.id);           // done, or permanently rejected (surface to the user)
      } else break;                                        // 5xx / 429: retry later
    }
  } finally { flushing = false; }
}

addEventListener("online", () => void flush());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void flush(); });
```
The server must treat `idempotency-key` as "apply once" (store processed keys for a day). For conflict handling between devices see [[Offline-first and Sync]].

## Web push end to end
Not run — check before use.
```bash
npx web-push generate-vapid-keys      # store the private key as VAPID_PRIVATE_KEY in the host's env, never in the repo
npm i web-push
```
```ts
// client: subscribe after a user clicks "Remind me"
export async function subscribeToReminders() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return { ok: false, reason: "unsupported" };
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { ok: false, reason: permission };
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: import.meta.env.VITE_VAPID_PUBLIC_KEY,   // public key is safe to ship
  });
  await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub) });
  return { ok: true };
}
```
```ts
// server (Node): send one notification; delete subscriptions that are gone
import webpush from "web-push";
webpush.setVapidDetails("mailto:push@example.com", process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);

export async function notify(sub: webpush.PushSubscription, payload: { title: string; body: string; url: string }) {
  try {
    await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 3600, urgency: "normal" });
  } catch (err: any) {
    if (err?.statusCode === 404 || err?.statusCode === 410) await deleteSubscription(sub.endpoint);   // expired
    else throw err;
  }
}
```
```ts
// service worker: show it, and focus/open the right page on click
self.addEventListener("push", (event: PushEvent) => {
  const data = event.data?.json() ?? { title: "Update", body: "", url: "/" };
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body, icon: "/icons/icon-192.png", badge: "/icons/badge-72.png", data: { url: data.url }, tag: data.tag,
  }));
});
self.addEventListener("notificationclick", (event: NotificationEvent) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url ?? "/", self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const open = all.find((c) => c.url === url);
    return open ? open.focus() : self.clients.openWindow(url);
  })());
});
```
iOS needs the app installed to the home screen, a user gesture before `requestPermission()`, and a notification shown for every push (silent pushes are not allowed with `userVisibleOnly`).

## Next.js 16 without Serwist: manifest route + tiny worker
For a site that only needs installability and an offline page, the built-in metadata route is enough.
```ts
// app/manifest.ts — Not run — check before use.
import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Squad Planner", short_name: "Squad", start_url: "/?source=pwa", display: "standalone",
    background_color: "#0B1120", theme_color: "#0B1120",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
```
Serve `public/sw.js` with `Cache-Control: no-cache, no-store, must-revalidate` (set in `next.config.ts` `headers()`), register it from a small client component, and cache only `/offline` plus static assets in it.

## SvelteKit 3 service workers
SvelteKit builds `src/service-worker.(js|ts)` automatically. **SvelteKit 3 removed the `$service-worker` module**; the build/file lists and version now come from `$app/env`, `$app/manifest` and `$app/paths` (per the migration guide, 2026-12-01). Old tutorials importing `{ build, files, version } from "$service-worker"` will not compile — run `npx sv migrate sveltekit-3` and check the new export names in the service-worker docs (**unverified** exact names). `@vite-pwa/sveltekit` remains an option if you prefer Workbox.

## Update strategies compared
| Strategy | How | Good for | Risk |
|---|---|---|---|
| Prompt ("New version — reload") | `registerType: "prompt"`, `skipWaiting` on accept | Apps with unsaved state (editors, forms) | Users who never click stay old; add a nudge after N days |
| Update on next navigation | Check `registration.waiting` on route change, then skip waiting + reload | Multi-page tools with no long-lived state | A reload at an odd moment |
| Auto-update silently | `registerType: "autoUpdate"` | Content sites, read-only apps | Mid-session code swap if combined with `clientsClaim` |
| Kill switch | Deploy a worker that unregisters itself and clears caches | Recovering from a broken worker | Wipes offline data — warn first |

Call `registration.update()` when the app becomes visible after more than an hour hidden, so long-open installed apps notice deploys.

## Second worked example: a phone-first team organiser
**Goal:** an example "Squad Planner" for amateur sports teams: captains post fixtures, players tap In/Out, everyone gets a reminder the evening before. Most use is on phones at the pitch with bad signal. A native app is overkill; a PWA (Vite + React + vite-plugin-pwa, API on a small Node server) fits. Compare with the native route in [[Mobile Companion Apps Build Guide]].

Not run — check before use.

**Step 1 — offline model.** Fixtures and the squad list are cached with `NetworkFirst` (3 s timeout) so the latest data shows when online and the last copy when not. In/Out taps go through the **outbox** above, so they work in a car park with no signal and replay later; the UI marks them "Pending" until the server confirms.

**Step 2 — install moment.** Ask to install only after the player has responded to a fixture once ("Add Squad Planner to your home screen so reminders work"). On iPhone show the Share → Add to Home Screen sheet as an illustrated two-step guide, because push only works once installed there.

**Step 3 — reminders.** The server runs a daily job at 18:00 in each team's time zone and sends web push to players who have not answered. Notifications carry `tag: fixture-<id>` so a second reminder replaces the first instead of stacking.

**Step 4 — native feel.** Bottom tab bar with safe-area padding, `min-h-dvh` screens, 48 px touch targets, `overscroll-behavior: none` on the shell, haptic tick on Android when tapping In/Out.

**Step 5 — privacy.** Phone numbers are never cached in the service worker; the squad list in IndexedDB holds first names and initials only. Logout clears IndexedDB, Cache Storage and the outbox ([[GDPR and Data Protection for Small Apps]]).

**Step 6 — store presence (optional).** Package for Google Play as a TWA with Bubblewrap so players can find it in the store; skip the Apple App Store unless native features are added.

**Step 7 — test matrix.** Android Chrome installed + not installed, iPhone Safari installed, desktop Edge; airplane mode on the pitch page; a deploy while the app is open (update prompt appears, In/Out queue survives the reload).

## Common AI mistakes
| Mistake | Do instead |
|---|---|
| Writing a service worker by hand with a cache-everything `fetch` handler | Use vite-plugin-pwa / Serwist; choose a strategy per route |
| `skipWaiting()` + `clientsClaim()` with no prompt in an app with forms | Prompt, or update only on navigation |
| Caching `/api/*` responses that include user data in a shared cache name | Network-only for personal data, or per-user caches cleared on logout |
| Calling `Notification.requestPermission()` on page load | Ask after a clear user action that explains the benefit |
| Showing an "Install" button on iOS that does nothing | Detect iOS and show Share → Add to Home Screen instructions |
| Treating `navigator.onLine === true` as "the server is reachable" | It only means a network exists; handle fetch failures anyway |
| Importing `$service-worker` in SvelteKit 3 | Removed in v3; use the `$app/*` modules from the migration guide |
| Forgetting `Cache-Control: no-cache` on `sw.js` | Browsers then check for updates less often |

## More FAQ
**Does a PWA need a backend?** No. A fully offline tool (calculator, timer, local notes) can live entirely in IndexedDB/OPFS and be hosted as static files. Add a backend only for sync, sharing or push.

**How big can the precache be?** Keep the precache to the app shell (typically under 2–3 MB). Put large media in runtime caches with an expiration plugin; a 100 MB precache makes every install and update slow.

**Can a PWA run a game?** Yes for web-exported games (Godot, Phaser, Three.js): precache the engine and assets for offline play, lock orientation via the manifest, and use the Fullscreen and Gamepad APIs. Very large games should stream assets instead of precaching them.

**Is OPFS + SQLite WASM ready for real apps?** It works in all current engines for private, origin-scoped storage and is fast with the synchronous access handle in a worker. Still back data up to a server or an export; browsers can evict it.

**Do PWAs get app-store-style reviews or ratings?** Only when wrapped and listed in a store (Microsoft Store, Play). On the web, collect feedback in-app instead.

## Unverified / changes fast
- `@vite-pwa/astro` / vite-plugin-pwa Vite 8 support version: **unverified**.
- Edge `widgets` manifest member status: **unverified**.
- Lighthouse 12 PWA category removal (2024): from memory, **unverified**.
- Serwist + Next.js 16 Turbopack setup details: **unverified**.
- iOS install from non-Safari browsers and EU PWA status: **unverified** for 2026.
- Microsoft Store free individual developer accounts: **unverified** still current.
- `display_override`/`window-controls-overlay` support beyond Chromium: limited.
- SvelteKit 3 service-worker replacement module names (`$app/env`, `$app/manifest`, `$app/paths` exports): from the migration guide summary 2026-12-01; exact export names **unverified**.
- iOS `apple-mobile-web-app-status-bar-style` behaviour on the newest iOS: **unverified**.
- OPFS synchronous access handle support across all engines: believed Baseline, **unverified** 2026-12-01.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — Excalidraw (a well-known offline-capable PWA) and other installable web apps.
- [[Reference Repos - Security and Password Apps]] — Bitwarden web vault for how a security SPA handles caching and locking.
- [[Template - Vite React SPA]] — Build Kit SPA starter to which vite-plugin-pwa is added.
- [[Template - Astro Marketing Site]] — where a scoped `/lab/` PWA sits beside static pages.
- [[Web Apps and PWAs Build Guide]] — app-type playbook for PWAs.
- web.dev Learn PWA: https://web.dev/learn/pwa — full course.
- MDN Web app manifest: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest — all members with support tables.
- PWABuilder docs: https://docs.pwabuilder.com — Microsoft Store and Play packaging.
- [[Mobile Companion Apps Build Guide]] — when a phone companion should be native instead of a PWA.
- [[Discord Activities, User Apps and the Embedded App SDK]] — another way to ship a web app inside a platform without an app store.

## Sources
- https://docs.astro.build/en/guides/upgrade-to/v7/ — Astro 7 on Vite 8 (checked 2026-11-28)
- https://web.dev/learn/pwa — PWA fundamentals (checked 2026-11)
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps — manifest members, service workers (checked 2026-11)
- https://vite-pwa-org.netlify.app — vite-plugin-pwa (checked 2026-11)
- https://serwist.pages.dev — Serwist for Next.js (checked 2026-11)
- https://nextjs.org/docs/app/guides/progressive-web-apps — Next.js PWA guide
- https://docs.pwabuilder.com — Store packaging
- https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ — iOS 16.4 web push for installed apps
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — `$service-worker` removed in SvelteKit 3 (checked 2026-12-01)
- https://github.com/web-push-libs/web-push — VAPID key generation and `sendNotification` (checked from memory, **unverified** current API)
- https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest — `app/manifest.ts` (checked 2026-11)

## Related
- [[Web Development MOC]] · [[Web Apps and PWAs Build Guide]] · [[Offline-first and Sync]] · [[Shipping to the App Stores]]
- [[Windows Desktop Stack Picks]] · [[Choosing a Web Stack in 2026]] · [[Web Security - OWASP Top 10 2025, CSP and Headers]]
