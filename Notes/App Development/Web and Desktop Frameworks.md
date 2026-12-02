---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, web, desktop]
source: claude-chat
cssclasses: [sec-appdev]
type: reference
summary: "How web apps, PWAs and cross-platform desktop shells fit into app building as of 2026-11: Next.js 16.4 setup for the web half of an app, PWA limits, and Tauri 2.12 vs Electron 45 with capability files, preload scripts, updaters and CI, plus a decision table."
use-when: ["adding a web app, marketing site or API routes alongside a mobile app", "deciding whether a PWA is enough instead of a store app", "choosing Tauri or Electron for a cross-platform desktop app", "setting up Tauri capabilities, IPC and the updater", "hardening an Electron app"]
stack: [nextjs, react, pwa, tauri, rust, electron, vite, typescript]
level: intermediate
verified: 2026-11-28
---

# Web and Desktop Frameworks

> [!summary] TL;DR
> - **Versions (2026-11):** Next.js **16.4** (2026-10-06), Tauri **2.12** (2026-09-26), Electron **45** (2026-10-20; only 45, 44 and 43 supported; Electron 46 tentatively 2027-01-05).
> - **In an app product, the web half usually does four jobs:** marketing site + pricing, web app/sign-up funnel, API routes (AI proxy, webhooks), and legal pages (privacy, terms, web account deletion). Next.js covers all four in one deploy.
> - **PWAs** are great for validation (no review, instant deploys) but iOS web push only works for Home Screen web apps and device APIs are limited.
> - **Desktop:** Tauri 2 for small, light utilities (few-MB installers, Rust core, also mobile); Electron for identical Chromium everywhere and Node APIs, at 80–200 MB+ and higher RAM. Windows-only utilities that touch displays, drivers or the tray: native .NET (see [[Windows Desktop Stack Picks]]).
> - **Security:** Server Actions/Route Handlers are public endpoints; Tauri commands must be granted in capability files; Electron needs context isolation, no Node in renderers, and fuses.

## Use this note when
- You're adding the web or desktop side to a mobile-first product, or choosing a desktop shell.
- **Read instead:** [[Web Apps and PWAs Build Guide]] for building a web app end to end; [[Desktop App Engineering MOC]] for Windows signing, SmartScreen, installers and tray apps; [[Packaging and Installers]], [[Auto-Update Options]] and [[Code Signing and SmartScreen]] for distribution; [[Choosing an App Stack]] for the decision overview; [[Rust for App Developers]] for Tauri's Rust side.

## Version snapshot (checked 2026-11-27)

| Project | Latest | Date | Notes |
|---|---|---|---|
| Next.js | **16.4** | 2026-10-06 | Lazy compilation, smaller Turbopack output, React 19.3 features. Monthly scheduled security releases since 2026-07 |
| Tauri | **2.12** | 2026-09-26 | 2.12.x patch releases since; plugins need Rust 1.90+ |
| Electron | **45** | 2026-10-20 | Chromium M156, Node 24.22. Electron 46 is tentatively due 2027-01-05 |
| Electron 44 | – | 2026-08-24 | The earlier "Electron 44 went stable on 2026-08-25, unverified" is now checked: the official schedule says **2026-08-24** |

Electron supports only the latest three stable majors, so on 2026-11-27 that's 45, 44 and 43. Electron 42 reached end of life on 2026-10-20.

## Web

| Framework | Use it for | Notes |
|---|---|---|
| **Next.js 16** | Full-stack React apps, SaaS, SEO | Most used meta-framework, though State of JS 2025 shows satisfaction falling |
| **SvelteKit** | Smaller bundles, simpler mental model | Well liked. No 2025 satisfaction figure found (2024 "would use again" was about 90%) |
| **Astro** | Content sites, marketing pages, docs | Highest satisfaction in State of JS 2025 |
| **Vite + React/Vue** | Single-page apps, dashboards, Tauri/Electron front-ends | No server-side rendering by default; the usual front-end for desktop shells |
| **Expo Router (web)** | Sharing screens between the mobile app and a web version | SSR and data loaders stable in SDK 58; good for "the app, in a browser", weaker for content SEO |

### What the web half of an app product needs

| Page / route | Why | Required by |
|---|---|---|
| Landing + pricing | Store listings link here; ads and creators send traffic here | Marketing |
| Privacy policy, terms | App Store Connect and Play Console require URLs | Both stores |
| Support / contact | Required support URL on iOS | Apple |
| Web account-deletion page | Users can request deletion without reinstalling | Google Play |
| `/.well-known/apple-app-site-association`, `/.well-known/assetlinks.json` | Universal Links / App Links | Deep links (see [[Push Notifications and Deep Links]]) |
| `/api/chat` and other AI routes | Keep LLM keys off devices | Security (see [[Building with AI]]) |
| `/api/webhooks/*` | RevenueCat, Stripe, Apple, Google events | Payments (see [[Backend Services and Auth]]) |
| Web checkout (optional) | Stripe for web/desktop/US link-outs | See [[Store Fees and Alternative Distribution 2026]] |

### Next.js 16 details
- **Released 2025-10-21.** Turbopack is the default bundler for `next dev` and `next build` (use `--webpack` to opt out).
- **Cache Components:** explicit caching with the `"use cache"` directive replaces the old implicit App Router caching. It was opt-in in 16.0. `create-next-app` now offers it in its recommended defaults, and the team says it becomes the default in Next.js 17.
- **16.2 (2026-03):** a stable Adapter API for deploying outside Vercel, and `AGENTS.md` in new projects.
- **16.3 (2026-08):** Instant Navigations (SPA-like responsiveness), faster dev server and builds.
- **16.4 (2026-10):** lazy compilation and smaller Turbopack output.
- **Linting:** since 16, `next build` no longer runs the linter. Run ESLint or Biome yourself in CI.
- **Security cadence:** several critical React Server Components advisories landed in 2025-12 and through 2026. Next.js now publishes a scheduled security release each month, so budget a monthly upgrade.

#### Hello world to production (Next.js)
1. **Create:** `npx create-next-app@latest my-app --yes`. The defaults are TypeScript, Tailwind, ESLint, App Router, Turbopack, the `@/*` import alias and an `AGENTS.md` for coding agents. Node **20.9+** is required.
2. **Structure:** the App Router maps folders to routes. Keep non-route code outside `app/` (template below).
3. **Data:** fetch in Server Components. Mutate with Server Actions or Route Handlers. Validate every input with Zod, because Server Actions are public HTTP endpoints.
4. **State:** URL search params for shareable UI state, React state for local UI, Zustand only for cross-component client state, TanStack Query if you have heavy client-side fetching.
5. **Auth:** Supabase Auth, Clerk or Better Auth (see [[Backend Services and Auth]]). Check auth inside each Server Action and Route Handler, not only in middleware.
6. **Tests:** Vitest for units, Playwright for E2E.
7. **Deploy:** Vercel is the default path. Self-hosting is supported through `next start`, Docker, or the 16.2 adapters (for example OpenNext). See [[Deploying Backends Docker PaaS and VPS]].
8. **Upgrade:** `npx next upgrade`. Upgrading also refreshes the docs bundled in `node_modules/next/dist/docs/`, which coding agents can read.

```text
my-app/
├─ app/
│  ├─ layout.tsx            # root layout (<html>, <body>, providers)
│  ├─ page.tsx              # /
│  ├─ (marketing)/pricing/page.tsx
│  ├─ (marketing)/privacy/page.tsx, terms/page.tsx, delete-account/page.tsx
│  ├─ (app)/dashboard/page.tsx
│  ├─ api/chat/route.ts     # Route Handler (e.g. the AI proxy in [[Building with AI]])
│  └─ api/webhooks/revenuecat/route.ts
├─ public/.well-known/      # apple-app-site-association, assetlinks.json
├─ components/
├─ lib/                     # db.ts, auth.ts, ratelimit.ts, validators.ts
├─ tests/e2e/               # Playwright
├─ AGENTS.md
└─ next.config.ts
```

Not run — check before use.
```ts
// app/actions.ts: a Server Action with validation and an auth check
"use server";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";

const NewNote = z.object({ title: z.string().min(1).max(200) });

export async function createNote(formData: FormData) {
  const user = await getUser();                       // never trust the client
  if (!user) throw new Error("Unauthorised");
  const { title } = NewNote.parse({ title: formData.get("title") });
  await db.note.create({ data: { title, userId: user.id } });
}
```

Serving the Apple association file without an extension needs an explicit content type:

Not run — check before use.
```ts
// next.config.ts
import type { NextConfig } from "next";
const config: NextConfig = {
  async headers() {
    return [{
      source: "/.well-known/apple-app-site-association",
      headers: [{ key: "Content-Type", value: "application/json" }],
    }];
  },
};
export default config;
```

Not run — check before use.
```yaml
# .github/workflows/web.yml
name: web
on: [pull_request]
jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm run lint          # next build no longer lints for you
      - run: npx tsc --noEmit
      - run: npx vitest run
      - run: npm run build
      - run: npx playwright install --with-deps && npx playwright test
```

### PWA notes
- A PWA needs no store review and deploys instantly, so it is a good way to validate an idea (see [[Indie Dev Playbook]]).
- **Needs:** a web app manifest (name, icons, `display: "standalone"`, `start_url`), HTTPS, and a service worker for offline caching and push.
- **Limits:** device APIs are weaker (no Bluetooth/NFC on iOS, limited background work), and on iOS web push only works for web apps added to the Home Screen. Installation prompts differ by browser.
- **Store presence later:** wrap it (Trusted Web Activity on Android via Bubblewrap; iOS wrappers risk guideline 4.2 "minimum functionality" rejections) or port it to Expo (Expo Router can share routes with the web).

Not run — check before use.
```json
// public/manifest.webmanifest
{
  "name": "LoadoutPal",
  "short_name": "LoadoutPal",
  "start_url": "/app",
  "display": "standalone",
  "background_color": "#101418",
  "theme_color": "#101418",
  "icons": [
    { "src": "/icons/192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
```

## Desktop

### Tauri 2 vs Electron

| | Tauri 2 | Electron |
|---|---|---|
| Engine | OS webview (WebView2 / WKWebView / WebKitGTK) | Bundled Chromium + Node |
| Backend language | Rust | JS/TS (Node) |
| Installer size | Usually a few MB (one test: 3.2 MB hello world, 8.6 MB for a 6-window app) | Usually 80–200 MB+ (same test: 85 MB / 244 MB) |
| Idle memory | Lower in most benchmarks (e.g. 42 MB vs 168 MB) | Higher |
| Rendering consistency | Varies by OS webview | Identical everywhere |
| Mobile targets | iOS + Android (official since 2.0) | No |
| Security model | Capabilities/permissions per window; IPC commands must be allowed explicitly | Context isolation, sandbox and fuses; you have to harden it |
| Updater | Official updater plugin with signed manifests | `autoUpdater` / electron-updater, Squirrel on Windows |
| Maturity | Growing (2.12 in 2026-09) | Very mature (VS Code, Slack, etc.) |

**Caveats on the numbers:**
- Benchmarks vary a lot by app and test. One Tauri GitHub issue found WebKit-based webviews using *more* memory than Electron in some tests. Treat size and RAM figures as indicative only.

**Tauri pain points:**
- On Linux, WebKitGTK can show anything from blank windows to subtle rendering bugs (often with NVIDIA GPUs). Tauri's docs suggest disabling the DMABUF renderer as a workaround.
- Webview versions differ on users' machines.
- Budget real cross-OS testing if you depend on Chromium-only APIs or heavy WebGL/canvas.

**Tauri mobile:**
- Official support since 2.0. The team admitted mobile plugin coverage lagged desktop at launch; plugins are written in Kotlin and Swift (see [[Mobile Frameworks]]).
- Building for iOS needs a Mac with Xcode. Tauri mobile is one route to a phone companion for a desktop app (see [[Cross-platform Companion Apps]]).

**Other desktop options:** Wails (Go + webview), Flutter desktop, .NET MAUI / Avalonia (C#), Electrobun (Bun-based, newer). For Windows-only gaming utilities, see [[Windows Desktop Stack Picks]].

#### Hello world to production (Tauri 2)
1. **Create:** `npm create tauri-app@latest` (or `pnpm create tauri-app`, or `cargo create-tauri-app`). Pick a Vite + React/TS front-end.
2. **Run:** `npm run tauri dev`.
3. **Structure:** front-end in `src/`, Rust in `src-tauri/` (template below).
4. **IPC:** expose Rust functions as `#[tauri::command]`, call them from JS with `invoke`. Only commands you register and grant in a capability file are callable.
5. **State:** front-end state as in any Vite app (Zustand / TanStack Query). Long-lived native state goes in Rust `State<T>`.
6. **Tests:** Vitest for the front-end, `cargo test` for commands, WebDriver-based E2E if needed.
7. **Ship:** `npm run tauri build` makes the installers. Sign them, and use the updater plugin with signed update manifests. On Windows, see [[Code Signing and SmartScreen]] and [[Auto-Update Options]].
8. **CI:** build on each OS in a matrix (the official `tauri-action` exists for GitHub Actions). You can't cross-compile a signed macOS app from Windows.

```text
my-tauri-app/
├─ src/                        # web front-end (Vite + React/TS)
├─ src-tauri/
│  ├─ src/main.rs, lib.rs      # commands, plugins, app setup
│  ├─ capabilities/default.json# which windows may call which permissions
│  ├─ icons/
│  ├─ Cargo.toml
│  └─ tauri.conf.json          # identifier, windows, bundle, updater
└─ package.json
```

Not run — check before use.
```rust
// src-tauri/src/lib.rs
use std::sync::Mutex;
use tauri::State;

#[derive(Default)]
struct AppState { profile: Mutex<String> }

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {name}!")
}

#[tauri::command]
fn set_profile(state: State<'_, AppState>, name: String) -> Result<(), String> {
    if name.len() > 60 { return Err("name too long".into()); }   // validate IPC input like any API
    *state.profile.lock().map_err(|_| "lock poisoned")? = name;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![greet, set_profile])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

Not run — check before use.
```ts
// src/App.tsx
import { invoke } from "@tauri-apps/api/core";
const msg = await invoke<string>("greet", { name: "World" });
await invoke("set_profile", { name: "Focus" });
```

A capability file granting only what the main window needs (permission names vary per plugin; check each plugin's docs):

Not run — check before use.
```json
// src-tauri/capabilities/default.json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Main window permissions",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "updater:default",
    "notification:default"
  ]
}
```

Checking for updates from the front-end:

Not run — check before use.
```ts
import { check } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";

export async function updateIfAvailable() {
  const update = await check();                 // reads the signed manifest from your endpoints in tauri.conf.json
  if (!update) return;
  await update.downloadAndInstall();            // signature verified with the public key in tauri.conf.json
  await relaunch();
}
```

### Electron quick notes
- Use **Electron Forge** to scaffold and package.
- Keep `contextIsolation` on and `nodeIntegration` off. Expose a narrow API through a preload script.
- Use **fuses** to switch off features you don't use (for example running as plain Node).
- Plan for an upgrade every few months: only three majors are supported at a time.

Not run — check before use.
```ts
// preload.ts: expose a tiny, typed API instead of Node
import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("api", {
  setProfile: (name: string) => ipcRenderer.invoke("profile:set", name),
  onStats: (cb: (s: { fps: number }) => void) => {
    const listener = (_e: unknown, s: { fps: number }) => cb(s);
    ipcRenderer.on("stats", listener);
    return () => ipcRenderer.removeListener("stats", listener);
  },
});

// main.ts
import { app, BrowserWindow, ipcMain } from "electron";
app.whenReady().then(() => {
  const win = new BrowserWindow({
    webPreferences: { preload: `${__dirname}/preload.js`, contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  ipcMain.handle("profile:set", (_e, name: unknown) => {
    if (typeof name !== "string" || name.length > 60) throw new Error("invalid");
    // apply profile...
  });
  win.loadFile("index.html");
});
```

**Electron hardening checklist:** context isolation on; sandbox on; no `nodeIntegration`; validate every IPC message; CSP in the HTML; `setWindowOpenHandler` to block or send new windows to the system browser; fuses `RunAsNode` and `EnableNodeOptionsEnvironmentVariable` off; keep Electron within the three supported majors.

## Decision table

| Need | Pick |
|---|---|
| SEO + app in one codebase | Next.js |
| Content/marketing site | Astro |
| Mobile app's web version with shared screens | Expo Router web |
| Tiny, fast desktop utility (game overlay helper, tray tool) | Tauri 2 |
| Desktop app that needs identical Chromium, heavy WebGL or Node libraries | Electron |
| Windows-only utility with display/GPU/driver access | Native .NET (see [[Windows Desktop Stack Picks]]) |
| Desktop app plus a phone companion from one codebase | Tauri 2 (desktop + mobile), or Electron + an Expo app sharing a TS package |
| Validate an idea this week | Next.js or Vite PWA |

## Worked example

**Goal:** the web half for an example product: a Windows screenshot-and-annotate tray tool (native .NET, see [[Windows Desktop Stack Picks]]) plus its Expo phone companion. One Next.js 16.4 deploy does five jobs.

| Route | Job |
|---|---|
| `/`, `/pricing`, `/download` | Marketing, pricing in local currency (USD, EUR, GBP…), signed installer download links |
| `/privacy`, `/terms`, `/support` | Store-required URLs for the phone app |
| `/.well-known/apple-app-site-association`, `/.well-known/assetlinks.json` | Universal/App Links for `/release/*` and pairing links |
| `/api/checkout`, `/api/webhooks/stripe` | Desktop Pro licence sale (or a merchant of record) |
| `/api/licence/validate` | Optional online check for the desktop app |

**Step 1 — scaffold.** `npx create-next-app@latest snaptool-web --yes` (Node 20.9+). Add the `headers()` config above for the AASA file.

**Step 2 — issue a signed licence on payment.** The Stripe webhook (verified on the raw body, idempotent — see [[Backend Services and Auth]]) creates a licence payload and signs it with an ECDSA P-256 private key held only in server env. The desktop app verifies it offline with the public key, so a licence works without the server being up.

Not run — check before use.

```ts
// lib/licence.ts — server only
import { createPrivateKey, sign } from "node:crypto";

const key = createPrivateKey(process.env.LICENCE_SIGNING_KEY_PEM!);   // PKCS#8 PEM, P-256

export type Licence = { v: 1; email_hash: string; tier: "pro"; issued: string; seats: number };

export function signLicence(l: Licence): string {
  const payload = Buffer.from(JSON.stringify(l), "utf8");
  const sig = sign("sha256", payload, key);                       // DER-encoded ECDSA signature
  return `${payload.toString("base64url")}.${sig.toString("base64url")}`;
}
```

Not run — check before use.

```csharp
// Desktop (.NET 10): verify offline with the embedded public key
using System.Security.Cryptography;
using System.Text;

public static bool VerifyLicence(string licence, string publicKeyPem, out string json)
{
    json = "";
    var parts = licence.Split('.');
    if (parts.Length != 2) return false;
    var payload = Base64UrlDecode(parts[0]);
    var sig = Base64UrlDecode(parts[1]);
    using var ecdsa = ECDsa.Create();
    ecdsa.ImportFromPem(publicKeyPem);
    var ok = ecdsa.VerifyData(payload, sig, HashAlgorithmName.SHA256, DSASignatureFormat.Rfc3279DerSequence);
    if (ok) json = Encoding.UTF8.GetString(payload);
    return ok;
}

static byte[] Base64UrlDecode(string s)
{
    s = s.Replace('-', '+').Replace('_', '/');
    return Convert.FromBase64String(s.PadRight(s.Length + (4 - s.Length % 4) % 4, '='));
}
```

Licence design (seats, revocation, offline grace) is covered in [[In-App Licensing Engineering]] and [[Licensing and Anti-Piracy]].

**Step 3 — downloads.** `/download` links to the signed installer and shows the SHA-256; the desktop app's updater reads a signed manifest, never a plain JSON file (see [[Secure Auto-Update and Supply-Chain Safety]] and [[Code Signing and SmartScreen]]).

**Step 4 — keep it cheap and safe.** Static marketing pages (no per-user caching), `"use cache"` only for public data like the changelog, monthly Next.js security upgrade on the calendar, CI from the workflow above.

**Step 5 — why not Tauri or Electron for the desktop app here?** The screenshot tool needs Windows capture APIs (`Windows.Graphics.Capture`), global hotkeys and a tiny tray footprint; native .NET does that best. Tauri or Electron make sense for a *new* cross-platform desktop product, not for this one.

## What great looks like

**Web half of an app product:**
- [ ] Lighthouse mobile ≥ 90 for performance and accessibility on the landing and pricing pages; LCP < 2.5 s, INP < 200 ms, CLS < 0.1.
- [ ] Store badges, deep links and the app's own screenshots on the landing page; Smart App Banner meta tag (`apple-itunes-app`) on iOS Safari.
- [ ] Privacy, terms, support and account-deletion pages reachable in two clicks from the footer, written in plain language, dated.
- [ ] Every Server Action and Route Handler validates input, checks auth and rate-limits; webhooks verify signatures on the raw body.
- [ ] OpenGraph images and titles per page so shared links look good in Discord, iMessage, Slack and social apps.

**Desktop shell (Tauri or Electron):**
- [ ] Installer signed on each OS; notarised on macOS; updates signed and verified; first-run shows no security warnings.
- [ ] Follows the system light/dark theme and accent; remembers window size/position; works on multiple monitors with different DPI.
- [ ] Full keyboard support: menu accelerators (`Ctrl/Cmd+,` for settings, `Ctrl/Cmd+Q` / `Alt+F4`), visible focus rings, tab order.
- [ ] Screen-reader names on every control (the webview exposes ARIA to UIA/NSAccessibility — test it).
- [ ] Idle CPU ~0% and memory stable over an hour in the tray; no polling loops.
- [ ] Single instance: a second launch focuses the existing window (or passes the deep link to it).
- [ ] The look matches [[Sleek Desktop App UI References]]: native title bar or a well-behaved custom one with drag regions and snap layouts on Windows 11.

## Tauri 2: tray, single instance and autostart

Most small desktop utilities need the same three things. Plugin and API names follow Tauri 2 docs as generally known; check current versions.

Not run — check before use.

```rust
// src-tauri/src/lib.rs — tray icon, single instance, start-at-login
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, TrayIconBuilder, TrayIconEvent},
    Manager,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Must be registered first: a second launch focuses the existing window
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_window_state::Builder::default().build()) // remembers size/position
        .setup(|app| {
            let open = MenuItem::with_id(app, "open", "Open", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quit])?;
            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("Focus Timer")
                .menu(&menu)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "open" => { if let Some(w) = app.get_webview_window("main") { let _ = w.show(); let _ = w.set_focus(); } }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, .. } = e {
                        if let Some(w) = tray.app_handle().get_webview_window("main") { let _ = w.show(); let _ = w.set_focus(); }
                    }
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            // Close button hides to tray instead of quitting
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                let _ = window.hide();
                api.prevent_close();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

Start-at-login must be **opt-in** in settings (store reviewers and users dislike apps that add themselves silently).

## Electron: fuses and Forge config

Not run — check before use.

```ts
// forge.config.ts (fragment) — flip fuses at package time
import { FusesPlugin } from "@electron-forge/plugin-fuses";
import { FuseV1Options, FuseVersion } from "@electron/fuses";

export default {
  packagerConfig: { asar: true, osxSign: {}, osxNotarize: { /* from CI secrets */ } },
  plugins: [
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};
```

## Desktop store distribution (optional)

| Store | Fit | Notes |
|---|---|---|
| Microsoft Store | Windows Tauri/Electron/.NET apps | MSIX packaging; Store signs the package, so no SmartScreen warnings for Store installs; Win32 apps can also be listed with their own installer (general knowledge) |
| Mac App Store | Sandboxed apps only | App Sandbox entitlements limit global hotkeys, accessibility APIs and helper processes; many utilities ship outside the store with notarisation instead |
| Snap / Flatpak | Linux | Flathub for discovery; WebKitGTK issues apply to Tauri |
| Steam | Game tools and companions | Steamworks rules; see [[Steam Tools Build Guide]] |

## Second worked example — a cross-platform game mod manager (Tauri 2)

**App:** an example open-source mod manager for an indie game on Windows, macOS and Linux. Needs: list mods from a folder, download from a mod site's official API, enable/disable by moving files, show a changelog, auto-update itself.

| Decision | Choice | Why |
|---|---|---|
| Shell | Tauri 2 | Small download for a free tool, Rust file operations, three OSes |
| Front-end | Vite + React + TanStack Query | Lists, progress bars, settings; no SSR needed |
| File access | Rust commands with path allow-listing to the game's mod folder | Never let the webview pass arbitrary paths ([[Game Mods and Modding Tools Build Guide]]) |
| Downloads | Rust `reqwest` streaming to a temp file, SHA-256 check, then move | Atomic installs, resumable |
| Updates | Tauri updater with signed manifest on GitHub Releases | Users get fixes without reinstalling |
| UI polish | System theme, compact list rows, drag-and-drop zip install, keyboard navigation | Matches [[Sleek Desktop App UI References]] |

Path guard for every file command:

Not run — check before use.

```rust
use std::path::{Path, PathBuf};

fn inside_mods_dir(mods_root: &Path, requested: &str) -> Result<PathBuf, String> {
    let root = mods_root.canonicalize().map_err(|e| e.to_string())?;
    let candidate = root.join(requested);
    // canonicalize resolves `..` and symlinks; the file must exist for this to succeed
    let resolved = candidate.canonicalize().map_err(|_| "not found".to_string())?;
    if !resolved.starts_with(&root) {
        return Err("path outside mods folder".into());
    }
    Ok(resolved)
}
```

Respect the game's EULA and the mod site's API terms; never bypass DRM or anti-cheat ([[Anti-Cheat Compatibility Checklist]]).

## Common AI mistakes with web and desktop shells

| Mistake | Fix |
|---|---|
| Enables `nodeIntegration: true` "to make `require` work" in Electron | Preload + `contextBridge` with a narrow API |
| Grants Tauri `fs:default` / broad scopes for convenience | Specific commands in Rust with path checks; minimal capabilities |
| Puts API keys in the desktop app or a `NEXT_PUBLIC_` variable | Server routes hold keys |
| Uses `"use cache"` on a page that reads cookies | Cache only public data; key per user or don't cache |
| Skips code signing "for now" | Unsigned builds get SmartScreen/Gatekeeper warnings and broken updates |
| Uses Electron for a 2-window tray utility | Tauri or native; Electron's RAM cost is per window |
| Serves the AASA from `public/` without the content-type header | Header config or a Route Handler |
| Polls the server every second from a tray app | Push/websocket or long intervals with backoff |

## Pitfalls
- **Server Actions and Route Handlers are public endpoints.** Validate and authorise inside each one.
- **`"use cache"` with per-user data** can leak one user's data to another if you cache something that depends on cookies or headers. Keep user-specific reads uncached, or key them correctly.
- **Next.js security releases are monthly now.** Pin a reminder to upgrade.
- **Tauri capabilities:** a command that works in dev but fails in a built app is usually a missing permission in `capabilities/`.
- **Electron:** a large installer isn't the only cost. Each window is a Chromium renderer, so RAM adds up quickly.
- **Unsigned desktop installers** trigger SmartScreen and Gatekeeper warnings that kill conversion.
- **Updater without signature checks** is a remote-code-execution hole (see [[Secure Auto-Update and Supply-Chain Safety]]).
- **AASA served as a download or redirect** breaks Universal Links; set the content type explicitly.

## Checklist
- [ ] Web: privacy, terms, support and web deletion pages live; `.well-known` files served correctly.
- [ ] Web CI runs lint, typecheck, tests, build, E2E.
- [ ] Monthly Next.js upgrade reminder.
- [ ] Desktop: installers signed; updater with signed manifests; capabilities minimal (Tauri) or hardening checklist done (Electron).
- [ ] Cross-OS test matrix run for Tauri (WebView2, WKWebView, WebKitGTK).
- [ ] Licence signing key only in server env; public key embedded in the desktop app; key rotation plan written down.

## FAQ

**Do I need a website if I only ship a mobile app?**
Yes: both stores need privacy and support URLs, Google Play needs a web account-deletion page, and Universal/App Links need `.well-known` files on your domain.

**Next.js or Astro for the marketing site?**
Astro for content-only sites; Next.js when the same deploy also hosts API routes, webhooks and a signed-in web app.

**Is a PWA enough instead of a store app?**
For validation and tools that don't need device APIs or store discovery, often yes. iOS web push only works for Home Screen web apps, and store wrappers risk "minimum functionality" rejections.

**Tauri or Electron for a new desktop app?**
Tauri for small, light utilities and when you also want mobile; Electron for identical Chromium, heavy WebGL or Node libraries. Windows-only utilities touching displays or drivers should be native .NET.

**How often must I upgrade Next.js and Electron?**
Next.js publishes scheduled security releases monthly; Electron supports only three majors (45, 44, 43 on 2026-11-28), so roughly every few months.

**Can I host Next.js outside Vercel?**
Yes: `next start`, Docker, or the stable Adapter API (16.2+), for example via OpenNext.

**How should a desktop app check its licence?**
Verify a signed licence offline with an embedded public key, and optionally check online for revocation. Never trust a plain JSON "pro: true" file.

**Does Tauri's updater need signing?**
Yes. Its updater verifies signed manifests with the public key in `tauri.conf.json`; an updater without signature checks is a remote-code-execution risk.

**How do I make a Tauri or Electron app feel native rather than "a website in a window"?**
Follow the system theme and fonts, use native menus and the tray, remember window state, support keyboard shortcuts, avoid web-style hover-heavy UI and loading spinners on local actions. See [[Sleek Desktop App UI References]] and [[App Layout Patterns - Dashboards, Settings and Tray Popups]].

**Should the landing page show desktop and phone together?**
Yes for companion products: one hero image with both devices, then separate download sections. Keep store badges official and unmodified.

**Can one Next.js app also serve the API for a Discord bot or mobile app?**
Yes for request/response APIs and webhooks. A Discord bot's gateway connection needs a long-running process elsewhere ([[Discord Bot Architecture and Scaling]]).

## Unverified / changes fast
- Tauri permission identifiers (`updater:default`, `notification:default`) per plugin version.
- Benchmark size and RAM numbers.
- Next.js 17 timing and whether Cache Components become default.
- Electron 46 date (tentative).
- `ECDsa.ImportFromPem` and `DSASignatureFormat` usage matches .NET 10/11 APIs (present since .NET 5, not re-checked).
- Tauri plugin names (`single-instance`, `autostart`, `window-state`) and tray API shape, and Electron Forge fuse option names, are general knowledge (not re-checked 2026-12-01).
- Microsoft Store and Mac App Store notes are general knowledge.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — Next.js and other web app repos to study.
- [[Reference Repos - Windows Desktop Apps]] — native and Electron/Tauri desktop apps.
- [[Architecture Case Studies - Web, Backend and SaaS]] — how product sites, APIs and apps fit together.
- [[Postmortems - Supply Chain and Update Failures]] — why signed updates and pinned dependencies matter.
- Next.js docs: https://nextjs.org/docs
- Tauri 2 docs: https://v2.tauri.app/
- Electron security checklist: https://www.electronjs.org/docs/latest/tutorial/security
- Electron release schedule: https://releases.electronjs.org/schedule

## Sources
- https://nextjs.org/blog/next-16 (checked 2026-11)
- https://nextjs.org/docs/app/building-your-application/upgrading/version-16 (2026-11)
- https://nextjs.org/blog/next-16-4 (2026-11)
- https://nextjs.org/blog (2026-11)
- https://nextjs.org/docs/app/getting-started/installation (2026-11)
- https://www.infoq.com/news/2025/12/nextjs-16-release (2026-11)
- https://2025.stateofjs.com/en-US/libraries/meta-frameworks/ (2026-11)
- https://www.infoq.com/news/2026/03/state-of-js-survey-2025 (2026-11)
- https://dev.to/devtoolpicks/tauri-vs-electron-for-indie-hackers-in-2026-honest-comparison-o0e (2026-11)
- https://betterstack.com/community/guides/scaling-nodejs/tauri-vs-electron-vs-deno-vs-electrobun/ (2026-11)
- https://dev.to/gethopp/tauri-vs-electron-performance-bundle-size-and-the-real-trade-offs-1el4 (2026-11)
- https://tech-insider.org/tauri-vs-electron-2026/ (2026-11)
- https://github.com/tauri-apps/tauri/issues/5889 (2026-11)
- https://v2.tauri.app/develop/debug/linux-graphics/ (2026-11)
- https://v2.tauri.app/blog/tauri-20/ (2026-11)
- https://v2.tauri.app/blog/tauri-2-0-0-release-candidate/ (2026-11)
- https://v2.tauri.app/blog/ (2026-11)
- https://v2.tauri.app/start/create-project/ (2026-11)
- https://tauri.app/release/core/ — 2.12.x (2026-11)
- https://v2.tauri.app/develop/plugins/develop-mobile/ (2026-11)
- https://www.electronjs.org/docs/latest/tutorial/electron-timelines (2026-11)
- https://releases.electronjs.org/schedule (2026-11)

- https://v2.tauri.app/plugin/ (plugin list; general knowledge, not re-fetched)
- https://www.electronjs.org/docs/latest/tutorial/fuses (general knowledge, not re-fetched)

## Related
- [[Sleek Desktop App UI References]] · [[Sleek Landing Page and Marketing Site References]] · [[Template - Tauri 2 Desktop App]] · [[Template - Electron App]] · [[Game Mods and Modding Tools Build Guide]]
- [[Choosing an App Stack]] · [[Mobile Frameworks]] · [[Backend Services and Auth]] · [[Full-stack Starter Template for a Solo Dev]] · [[Cross-platform Companion Apps]] · [[Web Apps and PWAs Build Guide]] · [[Desktop App Engineering MOC]] · [[Windows Desktop Stack Picks]] · [[Auto-Update Options]] · [[App Development MOC]]
