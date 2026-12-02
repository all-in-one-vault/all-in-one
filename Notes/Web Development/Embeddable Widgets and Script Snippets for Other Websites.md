---
created: 2026-12-01
updated: 2026-12-01
tags: [web-development, widgets, embeds, iframe, shadow-dom, web-components, postmessage, third-party-scripts, csp, oembed]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Ship a widget other people paste into their sites (chat bubble, feedback button, booking form, review wall, status badge): iframe vs script + Shadow DOM vs Web Component vs image badge, a tiny async loader snippet with a command queue, versioned CDN bundles, safe postMessage, auto-resize, publishable keys with allowed origins and per-customer frame-ancestors, identity verification for logged-in users, third-party cookie and storage partitioning realities, consent, performance and accessibility — with complete code."
use-when: ["building a widget, badge or snippet that customers embed on their own websites", "choosing between an iframe and a script that renders into the host page", "passing data safely between an embedded iframe and the host page", "authenticating embed requests without exposing secrets", "making an embed that does not break the host site's CSS, performance or privacy compliance"]
stack: [javascript, typescript, web-components, shadow-dom, iframe, vite, hono, cloudflare]
level: intermediate
verified: 2026-12-01
---

# Embeddable Widgets and Script Snippets for Other Websites

> [!summary] TL;DR
> - **Default architecture: a ~2 kB loader script + an iframe for the UI.** The loader adds a launcher button and lazily opens an iframe from your domain. The iframe isolates CSS, JS and cookies-of-your-domain from the host page and is the safest choice for anything with user input or sign-in.
> - **Render directly into the page (Web Component + Shadow DOM)** only for display-only widgets that must inherit layout and SEO (review walls, pricing tables, status pills). Shadow DOM isolates CSS, **not** JavaScript or security.
> - **Image badges** (SVG/PNG from a URL) beat both for "live count" badges: zero JS, works in READMEs, forums and email.
> - **Auth**: the snippet carries a **publishable key** (public by design) that your server checks against the customer's **allowed origins**; the iframe's `frame-ancestors` CSP lists the same origins. Logged-in end users are identified by an **HMAC or JWT minted on the customer's server**, never by a secret in the snippet.
> - **postMessage**: always set an exact `targetOrigin`, always check `event.origin` and `event.source`, and validate the payload shape. Never `"*"` for anything sensitive.
> - **Cookies in iframes are third-party**: Safari and Firefox partition or block them; Chrome still allows them by default in 2026 but use **partitioned cookies (CHIPS)** or token storage scoped to the embed, and the **Storage Access API** when you truly need first-party state.

## Use this note when
- Customers or fans will paste your code into *their* site: support chat, feedback button, newsletter form, booking/calendar widget, review wall, changelog popover, "Play on Roblox" card, Discord server card, status badge.
- Choosing between iframe, script injection, Web Component or a server-rendered image.
- Designing how embeds authenticate and talk to the host page.
- Wrong note? Embedding *other people's* content in your site (YouTube facades, maps): [[Web Performance and Core Web Vitals]] and [[Maps and Location on the Web with MapLibre and Leaflet]]. Your own site's CSP and headers: [[Web Security - OWASP Top 10 2025, CSP and Headers]]. Browser extensions that inject UI into pages: [[Browser Extensions Build Guide]]. Discord's embedded apps (Activities): [[Discord Activities, User Apps and the Embedded App SDK]]. Plugin systems inside your own app: [[Plugin and Extension Architectures]].

## Pick the embed type

| Type | What the customer pastes | Isolation | Good for | Bad for |
|---|---|---|---|---|
| **Image badge** | `<img src="https://badge.example.com/v1/servers/123.svg" alt="…">` | Total (no JS) | Counts, status, version badges in READMEs, forums, email | Anything interactive |
| **Plain iframe** | `<iframe src="https://embed.example.com/forms/abc" …></iframe>` | Strong: separate origin, own CSS/JS | Forms, booking, checkout, chat panels, game embeds | Fitting height to content (needs resize messages), SEO of content |
| **Loader script → iframe** (recommended) | `<script async src="https://cdn.example.com/v1/loader.js" data-key="pk_…"></script>` | Strong for the UI; loader runs in host page | Chat bubbles, feedback buttons, popovers, anything opened on demand | Loader must be tiny and bulletproof — it runs in someone else's page |
| **Script → Shadow DOM / Web Component** | `<script …>` + `<acme-reviews product="x"></acme-reviews>` | CSS only; JS shares the host's global scope and CSP | Display widgets that size naturally with the page, review walls, pricing tables | Sign-in, payments, secrets, anything the host must not read |
| **oEmbed / unfurl** | Just a URL into WordPress, Notion, Discord, Slack | Consumer decides (usually iframe or card) | Shareable content (games, playlists, dashboards) | Custom behaviour |
| **Package (npm)** | `import { Reviews } from "@acme/react"` | None (it is their code) | Developer customers on React/Vue | Non-developers, no-code sites |

Decision guide:

| If the widget… | Use |
|---|---|
| Collects personal data, payments or passwords | **iframe** (host page cannot read inputs) |
| Shows a number or status only | **Image badge** |
| Must sit inline in the content and resize with it, display-only | **Web Component + Shadow DOM** (with server-rendered fallback HTML) |
| Opens on demand (chat, feedback, changelog) | **Loader → launcher button → iframe** |
| Will be pasted into platforms that strip `<script>` (Notion, many forums, Shopify blogs) | **Plain iframe** or **oEmbed** |
| Targets developers | Ship an npm package as well, wrapping the same iframe/API |

## Architecture

```text
Customer's page (https://shop.example)
 ├─ <script async src="https://cdn.widget.dev/v1/loader.js" data-key="pk_live_8fK…">
 │     loader.js (≈2 kB, cached 5 min, no dependencies)
 │       ├─ reads data-* config, creates queue stub window.Acme(...)
 │       ├─ injects launcher button (Shadow DOM) – no network call yet
 │       └─ on click / on idle: injects <iframe src="https://embed.widget.dev/chat?key=pk_…">
 │
 └─ <iframe> (https://embed.widget.dev)  ← your app, your CSP, your cookies (partitioned)
        ├─ talks to https://api.widget.dev with key + origin + optional user token
        └─ postMessage ⇄ loader (resize, open/close, unread count, events)

Your edge/API
 ├─ GET /v1/loader.js      → tiny, versioned, Cache-Control: public, max-age=300
 ├─ GET /v1/app.[hash].js  → immutable, max-age=31536000
 ├─ GET /chat?key=…        → HTML with CSP frame-ancestors <customer's allowed origins>
 └─ POST /api/*            → checks key, Origin header, rate limits, user token
```

Why two script layers: the **loader URL never changes** (customers will never update their snippet), but you can ship new app bundles every day behind it.

## The snippet customers paste

Keep it short, copy-pastable, and safe if pasted twice.

```html
<!-- Acme widget: paste before </body> -->
<script>
  window.Acme = window.Acme || function () { (window.Acme.q = window.Acme.q || []).push(arguments); };
  Acme("init", { key: "pk_live_REPLACE_ME", position: "bottom-right" });
</script>
<script async src="https://cdn.widget.dev/v1/loader.js"></script>
```

The inline stub lets the host page call `Acme("identify", …)` or `Acme("open")` **before** the loader finishes downloading; the loader replays the queue. This is the same pattern Google Analytics, Intercom and Crisp popularised.

For hosts with a strict CSP (no inline scripts), offer a no-inline variant:

```html
<script async src="https://cdn.widget.dev/v1/loader.js" data-key="pk_live_REPLACE_ME" data-position="bottom-right"></script>
```

and document the CSP additions the customer needs:

```text
script-src  https://cdn.widget.dev
frame-src   https://embed.widget.dev
connect-src https://api.widget.dev        (only if the loader itself calls the API)
img-src     https://cdn.widget.dev
```

## The loader (runs in someone else's page — be paranoid)

Rules for code that runs in a host page:
- **No globals** except the one documented function. Wrap everything in an IIFE/module.
- **No dependencies**, no polyfills that patch built-ins, no modifying `Array.prototype` etc.
- **Never throw**: wrap the entry point in `try/catch`; a widget must not break checkout.
- **Idempotent**: the snippet may be pasted twice or loaded by a tag manager late.
- **Do nothing heavy until needed**: inject the iframe on click or `requestIdleCallback`.
- **Respect consent**: set no cookies and make no tracking calls from the host page.

Not run — check before use. TypeScript, built with Vite library mode to a single IIFE (`build.lib.formats: ["iife"]`), target ES2020.

```ts
// src/loader.ts
type Cmd = [string, ...unknown[]];
type Config = { key: string; position?: "bottom-right" | "bottom-left"; locale?: string; color?: string };

declare global {
  interface Window { Acme?: ((...args: unknown[]) => void) & { q?: Cmd[]; loaded?: boolean } }
}

const EMBED_ORIGIN = "https://embed.widget.dev";

(function main() {
  try {
    if (window.Acme?.loaded) return;                 // pasted twice
    const queued: Cmd[] = (window.Acme?.q ?? []) as Cmd[];
    const script = document.currentScript as HTMLScriptElement | null;

    let config: Config | null = script?.dataset.key
      ? { key: script.dataset.key, position: (script.dataset.position as Config["position"]) ?? "bottom-right" }
      : null;
    let frame: HTMLIFrameElement | null = null;
    let identity: { userId: string; userHash: string; name?: string; email?: string } | null = null;
    const listeners: Record<string, Array<(data: unknown) => void>> = {};

    const host = document.createElement("div");
    host.setAttribute("data-acme-widget", "");
    const root = host.attachShadow({ mode: "closed" });

    function render() {
      if (!config || host.isConnected) return;
      const side = config.position === "bottom-left" ? "left" : "right";
      root.innerHTML = `
        <style>
          :host { all: initial; }                    /* stop host CSS inheriting in */
          .btn { position: fixed; ${side}: 20px; bottom: 20px; z-index: 2147483000;
                 width: 56px; height: 56px; border-radius: 50%; border: 0; cursor: pointer;
                 background: var(--acme-color, ${config.color ?? "#4F46E5"}); color: #fff;
                 box-shadow: 0 6px 24px rgb(0 0 0 / .2); font: 600 14px/1 system-ui, sans-serif; }
          .btn:focus-visible { outline: 3px solid #111; outline-offset: 3px; }
          .panel { position: fixed; ${side}: 20px; bottom: 88px; z-index: 2147483000;
                   width: min(400px, calc(100vw - 40px)); height: min(640px, calc(100dvh - 120px));
                   border: 0; border-radius: 16px; box-shadow: 0 12px 48px rgb(0 0 0 / .25);
                   background: #fff; display: none; }
          .panel[data-open] { display: block; }
          @media (max-width: 480px) { .panel { inset: 0; width: 100vw; height: 100dvh; border-radius: 0; } }
        </style>
        <button class="btn" part="launcher" aria-label="Open support chat" aria-expanded="false">?</button>`;
      root.querySelector(".btn")!.addEventListener("click", () => toggle());
      document.body.appendChild(host);
    }

    function ensureFrame(): HTMLIFrameElement {
      if (frame) return frame;
      frame = document.createElement("iframe");
      frame.className = "panel";
      frame.title = "Support chat";
      const url = new URL("/chat", EMBED_ORIGIN);
      url.searchParams.set("key", config!.key);
      if (config!.locale) url.searchParams.set("locale", config!.locale);
      frame.src = url.toString();
      frame.allow = "clipboard-write";               // grant only what the UI needs
      frame.referrerPolicy = "strict-origin";        // your server sees the host origin, not the full URL
      root.appendChild(frame);
      return frame;
    }

    function post(type: string, data?: unknown) {
      frame?.contentWindow?.postMessage({ source: "acme-loader", type, data }, EMBED_ORIGIN);  // exact target
    }

    function toggle(force?: boolean) {
      const f = ensureFrame();
      const open = force ?? !f.hasAttribute("data-open");
      f.toggleAttribute("data-open", open);
      root.querySelector(".btn")!.setAttribute("aria-expanded", String(open));
      if (open) { post("opened"); f.focus(); }
    }

    window.addEventListener("message", (event) => {
      if (event.origin !== EMBED_ORIGIN || event.source !== frame?.contentWindow) return;  // both checks
      const msg = event.data as { source?: string; type?: string; data?: unknown };
      if (msg?.source !== "acme-embed" || typeof msg.type !== "string") return;
      switch (msg.type) {
        case "ready":  if (identity) post("identify", identity); break;
        case "close":  toggle(false); (root.querySelector(".btn") as HTMLButtonElement).focus(); break;
        case "unread": root.querySelector(".btn")!.textContent = Number(msg.data) > 0 ? String(Number(msg.data)) : "?"; break;
      }
      listeners[msg.type]?.forEach((fn) => { try { fn(msg.data); } catch { /* host handler errors stay theirs */ } });
    });

    const api = (cmd: string, ...args: unknown[]) => {
      try {
        switch (cmd) {
          case "init":     config = args[0] as Config; render(); break;
          case "identify": identity = args[0] as typeof identity; post("identify", identity); break;
          case "open":     toggle(true); break;
          case "close":    toggle(false); break;
          case "on":       (listeners[args[0] as string] ??= []).push(args[1] as (d: unknown) => void); break;
          case "shutdown": host.remove(); frame = null; identity = null; break;  // call on host logout
        }
      } catch (e) { console.warn("[acme] command failed", cmd, e); }
    };
    const fn = Object.assign(api, { loaded: true, q: [] as Cmd[] });
    window.Acme = fn;

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render, { once: true });
    else render();
    queued.forEach((c) => api(...(c as [string, ...unknown[]])));
  } catch (e) {
    console.warn("[acme] widget failed to start", e);  // never break the host page
  }
})();
export {};
```

Why `mode: "closed"`: the host page's scripts cannot reach into the launcher's shadow root by accident. It is not a security boundary — anything security-sensitive lives in the iframe.

## The iframe side

Not run — check before use. Runs inside `https://embed.widget.dev/chat`.

```ts
// embed/src/bridge.ts
const params = new URL(location.href).searchParams;
const key = params.get("key") ?? "";
let parentOrigin: string | null = null;     // learned from the server, not from the URL

export async function startBridge(onIdentify: (u: unknown) => void) {
  // Server tells us which origins this key may run on, and which one we were framed from
  // (from the Referer/Origin it saw, checked against the allow-list).
  const res = await fetch(`/api/embed/session?key=${encodeURIComponent(key)}`, { credentials: "include" });
  if (!res.ok) { document.body.textContent = "This widget is not enabled for this site."; return; }
  const { hostOrigin } = (await res.json()) as { hostOrigin: string };
  parentOrigin = hostOrigin;

  window.addEventListener("message", (event) => {
    if (event.origin !== parentOrigin || event.source !== window.parent) return;
    const msg = event.data as { source?: string; type?: string; data?: unknown };
    if (msg?.source !== "acme-loader") return;
    if (msg.type === "identify") onIdentify(msg.data);   // server verifies the hash before trusting it
  });

  send("ready");
  // Keep the parent informed of content height for inline (non-floating) embeds.
  new ResizeObserver(([entry]) => send("resize", Math.ceil(entry.contentRect.height))).observe(document.documentElement);
}

export function send(type: string, data?: unknown) {
  if (parentOrigin) window.parent.postMessage({ source: "acme-embed", type, data }, parentOrigin);
}
```

For **inline** iframes (forms, booking pages), the loader listens for `resize` and sets `iframe.style.height = px + "px"`. Clamp the value (e.g. 100–5,000 px) so a compromised or buggy frame cannot make the host page enormous.

## Server: keys, origins and framing

| Credential | Where it lives | Secret? | What it proves |
|---|---|---|---|
| **Publishable key** `pk_live_…` | In the snippet, visible to anyone | No | Which customer account; nothing else |
| **Allowed origins** | Customer's dashboard settings | — | Which sites may load the widget (checked via `Origin`/`Referer` and enforced with `frame-ancestors`) |
| **Secret key** `sk_live_…` | Customer's server only | Yes | Customer's backend calling your API, minting identity tokens |
| **User identity token** (HMAC hash or short-lived JWT) | Generated on the customer's server per page view, passed via `Acme("identify", …)` | Short-lived | That the customer vouches for this end user |

A publishable key alone **cannot** be protected — anyone can copy it into their own page and fake headers with a script outside a browser. Treat it like a username, and apply: origin checks (stops casual copying in browsers), per-key and per-IP rate limits, and per-plan usage caps. Abuse patterns and limits: [[API Security Hardening Checklist]] and [[API Keys, Personal Access Tokens and Usage Quotas]].

Not run — check before use. Hono 4 on Cloudflare Workers or Node.

```ts
// server/embed.ts
import { Hono } from "hono";
import { cors } from "hono/cors";

type Site = { accountId: string; allowedOrigins: string[]; plan: "free" | "pro"; active: boolean };
declare function findSiteByKey(key: string): Promise<Site | null>;   // cache 60 s
declare function verifyIdentity(accountId: string, userId: string, userHash: string): Promise<boolean>;

export const embed = new Hono();

function originOf(header: string | undefined): string | null {
  try { return header ? new URL(header).origin : null; } catch { return null; }
}

// 1. The iframe document: frame-ancestors restricts which sites may frame it.
embed.get("/chat", async (c) => {
  const site = await findSiteByKey(c.req.query("key") ?? "");
  if (!site?.active) return c.text("Widget not enabled", 404);
  const ancestors = site.allowedOrigins.map((o) => o.replace(/[;,\s]/g, "")).join(" ");
  c.header("Content-Security-Policy",
    `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; ` +
    `connect-src 'self' https://api.widget.dev; frame-ancestors ${ancestors}; base-uri 'none'; form-action 'self'`);
  c.header("Referrer-Policy", "strict-origin");
  // Do NOT also send X-Frame-Options: DENY/SAMEORIGIN — it would block every customer.
  return c.html(await renderChatShell());
});

// 2. Session bootstrap: confirm the host origin is allowed and hand it to the iframe.
embed.get("/api/embed/session", async (c) => {
  const site = await findSiteByKey(c.req.query("key") ?? "");
  const host = originOf(c.req.header("Referer"));          // iframe navigation referer = host page origin (strict-origin)
  if (!site?.active || !host || !site.allowedOrigins.includes(host)) return c.json({ error: "origin_not_allowed" }, 403);
  return c.json({ hostOrigin: host, plan: site.plan });
});

// 3. CORS for API calls made from the iframe (its own origin) – not from host pages.
embed.use("/api/*", cors({ origin: "https://embed.widget.dev", credentials: true }));

embed.post("/api/identify", async (c) => {
  const { key, userId, userHash } = await c.req.json<{ key: string; userId: string; userHash: string }>();
  const site = await findSiteByKey(key);
  if (!site || !(await verifyIdentity(site.accountId, userId, userHash))) return c.json({ error: "bad_identity" }, 401);
  // issue a short-lived, partitioned session for this embed (see cookies section)
  return c.json({ ok: true });
});

declare function renderChatShell(): Promise<string>;
```

### Identity verification (logged-in end users)

The customer's server computes an HMAC of the user ID with their **secret** and puts the result in the page; your server recomputes it.

Not run — check before use. Node 22+/26 on the **customer's** server.

```ts
import { createHmac } from "node:crypto";
// WIDGET_SECRET comes from the customer's env, never from the browser.
export function widgetUserHash(userId: string): string {
  return createHmac("sha256", process.env.WIDGET_SECRET!).update(userId).digest("hex");
}
// In the page template:
// <script>Acme("identify", { userId: "{{user.id}}", userHash: "{{widgetUserHash(user.id)}}", name: "{{user.name}}" })</script>
```

On your side use a constant-time comparison (`crypto.timingSafeEqual`). Better for new designs: a **short-lived JWT** (5–15 min, `aud` = your widget, signed with a per-customer key) so a leaked page cannot impersonate the user forever. Rotate secrets from the dashboard. Call `Acme("shutdown")` on host logout so the next user on a shared computer does not see the previous conversation.

## Cookies and storage inside iframes (2026 reality)

| Browser | Third-party cookies in your iframe | Storage (localStorage, IndexedDB) in your iframe |
|---|---|---|
| Safari (ITP) | Blocked by default | Partitioned per top-level site; can be wiped after 7 days without interaction |
| Firefox (Total Cookie Protection, default) | Partitioned per top-level site | Partitioned |
| Chrome / Edge | Still allowed by default (Google dropped its deprecation plan in 2025); blocked in Incognito and by user setting | Partitioned (storage partitioning shipped 2024) |
| Brave | Blocked/partitioned | Partitioned |

What to do:
- **Design for partitioned state.** A visitor on `shop-a.com` and `shop-b.com` is two different anonymous visitors to your widget. That is usually fine.
- Use **CHIPS partitioned cookies** for the embed session: `Set-Cookie: embed_sid=…; Secure; HttpOnly; SameSite=None; Partitioned; Path=/; Max-Age=86400`. Works in Chrome, Edge and Firefox; Safari partitions storage anyway (**check current Safari CHIPS support**).
- Or keep a session token in memory + `sessionStorage` inside the iframe and send it as an `Authorization` header — no cookies at all.
- Need the user's **real first-party session** on your domain (e.g. "Sign in to comment" with an account on your service)? Use the **Storage Access API** (`document.requestStorageAccess()` after a user click), or open sign-in in a **popup** and post the result back. Never put your sign-in form inside a third-party iframe expecting cookies to work.

## Web Component variant (display-only, inline)

Not run — check before use. Vanilla Custom Element, works in any framework or CMS that allows scripts.

```ts
// src/reviews-element.ts
const css = new CSSStyleSheet();
css.replaceSync(`
  :host { display: block; font: 400 1rem/1.5 var(--acme-font, system-ui, sans-serif); color: var(--acme-text, inherit); }
  .grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); }
  .card { border: 1px solid var(--acme-border, #e5e7eb); border-radius: .75rem; padding: 1rem; background: var(--acme-surface, transparent); }
  .stars { color: var(--acme-accent, #F59E0B); }
`);

class AcmeReviews extends HTMLElement {
  static observedAttributes = ["product"];
  #root = this.attachShadow({ mode: "open" });
  #abort?: AbortController;

  connectedCallback() { this.#root.adoptedStyleSheets = [css]; this.#load(); }
  attributeChangedCallback() { if (this.isConnected) this.#load(); }
  disconnectedCallback() { this.#abort?.abort(); }

  async #load() {
    this.#abort?.abort();
    this.#abort = new AbortController();
    const product = this.getAttribute("product");
    const key = this.getAttribute("key");
    if (!product || !key) return;
    try {
      const res = await fetch(`https://api.widget.dev/v1/reviews?product=${encodeURIComponent(product)}&key=${encodeURIComponent(key)}`,
        { signal: this.#abort.signal });
      const reviews = (await res.json()) as Array<{ author: string; rating: number; text: string }>;
      const grid = document.createElement("div");
      grid.className = "grid";
      for (const r of reviews.slice(0, 12)) {
        const card = document.createElement("article");
        card.className = "card";
        const stars = document.createElement("div");
        stars.className = "stars";
        stars.setAttribute("aria-label", `${r.rating} out of 5`);
        stars.textContent = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
        const text = document.createElement("p"); text.textContent = r.text;        // textContent: no XSS
        const who = document.createElement("footer"); who.textContent = `— ${r.author}`;
        card.append(stars, text, who);
        grid.append(card);
      }
      this.#root.replaceChildren(grid);
    } catch { /* keep any fallback content */ }
  }
}
if (!customElements.get("acme-reviews")) customElements.define("acme-reviews", AcmeReviews);
```

Usage, with server-rendered fallback inside the element for no-JS and SEO:

```html
<acme-reviews product="pro-plan" key="pk_live_REPLACE_ME" style="--acme-accent:#16A34A">
  <a href="https://reviews.widget.dev/acme/pro-plan">Read 128 reviews of Pro</a>
</acme-reviews>
<script type="module" src="https://cdn.widget.dev/v1/reviews.js"></script>
```

Theming: expose **CSS custom properties** (`--acme-*`) and `::part()` names; they pierce the shadow boundary on purpose. Everything else stays isolated. Host-page fonts do inherit through `:host` unless you reset them — decide which you want.

## Image badges (zero JavaScript)

Not run — check before use. Hono route returning SVG; cache at the CDN.

```ts
embed.get("/v1/servers/:id/members.svg", async (c) => {
  const count = await getCachedMemberCount(c.req.param("id"));          // refreshed by a job, never live per request
  const label = "members", value = new Intl.NumberFormat("en", { notation: "compact" }).format(count);
  const w1 = 8 + label.length * 7, w2 = 10 + value.length * 7.5;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w1 + w2}" height="20" role="img" aria-label="${label}: ${value}">
  <rect width="${w1}" height="20" fill="#555"/><rect x="${w1}" width="${w2}" height="20" fill="#5865F2"/>
  <g fill="#fff" font-family="Verdana,sans-serif" font-size="11">
    <text x="6" y="14">${label}</text><text x="${w1 + 5}" y="14">${value}</text></g></svg>`;
  c.header("Content-Type", "image/svg+xml; charset=utf-8");
  c.header("Cache-Control", "public, max-age=300, s-maxage=300");
  c.header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'");   // SVG opened directly can't run script
  return c.body(svg);
});
declare function getCachedMemberCount(id: string): Promise<number>;
```

Escape anything user-controlled you put into an SVG (server names!) — SVG is XML and can carry script when opened directly. GitHub proxies README images through its own camo cache, so expect a few minutes of staleness.

## oEmbed provider (paste a link, get an embed)

Publish discovery in your content pages and an endpoint:

```html
<link rel="alternate" type="application/json+oembed"
      href="https://widget.dev/oembed?url=https%3A%2F%2Fwidget.dev%2Fg%2Fabc&format=json" title="Level Lab: Lava Run">
```

```json
{ "version": "1.0", "type": "rich", "provider_name": "Widget", "title": "Level Lab: Lava Run",
  "html": "<iframe src=\"https://embed.widget.dev/g/abc\" width=\"640\" height=\"360\" loading=\"lazy\" allow=\"fullscreen\" title=\"Lava Run\"></iframe>",
  "width": 640, "height": 360, "thumbnail_url": "https://cdn.widget.dev/g/abc/thumb.jpg" }
```

Consumers (WordPress, Notion, Ghost, many forums) only allow providers on their own allow-lists or via services like Iframely — **check each platform**. Discord and Slack unfurl via Open Graph tags instead; see [[SEO and Metadata]].

## Performance budget for widgets

| Item | Budget |
|---|---|
| Loader script (gzip) | ≤ 3 kB; no framework |
| Work on host page before interaction | 1 small DOM node, 0 network calls beyond the loader |
| Iframe app | Loaded on click or `requestIdleCallback` after `load`; your own budget applies inside |
| Main-thread time on host page | < 10 ms total; never long tasks |
| Fonts | System font stack in the launcher; webfonts only inside the iframe |
| Caching | Loader `max-age=300` (fast fixes), hashed bundles `immutable`, one year |

Customers' Lighthouse and INP scores will blame you. Publish your numbers. Facade pattern and measurement: [[Web Performance and Core Web Vitals]].

## Accessibility checklist for embeds
- Launcher is a real `<button>` with an accessible name and `aria-expanded`.
- Opening moves focus into the iframe/panel; Escape closes and returns focus to the launcher.
- The iframe has a meaningful `title`.
- Floating panels do not cover the host's cookie banner or skip links permanently; on mobile they become full-screen with a visible close button.
- Respect `prefers-reduced-motion` and `prefers-color-scheme` (or a `theme` option).
- Target sizes ≥ 24 px (WCAG 2.5.8). Details: [[Web Accessibility WCAG 2.2 AA]].

## Privacy and consent
- Your widget is usually a **processor** for the customer (UK/EU GDPR); offer a DPA and a sub-processor list. In the US, describe it as a "service provider" under CCPA/CPRA contracts. See [[GDPR and Data Protection for Small Apps]].
- No analytics or non-essential cookies before the host's consent. Offer `Acme("consent", { analytics: true })` and default to off; integrate with common CMPs by listening for their events, or let customers call it.
- Strictly necessary storage for the chat session is generally exempt from consent in the UK/EU (**check** the specific use against ICO/EDPB guidance); analytics are not (UK DUAA 2025 adds limited analytics exemptions — see [[Web Analytics, Privacy and Cookie Consent]]).
- Log host origins, not full URLs (they can contain tokens and emails) — that is why `referrerPolicy = "strict-origin"`.

## Versioning and change management
- `/v1/loader.js` is a **contract**: never break its commands. Add new commands; deprecate old ones with console warnings for ≥ 6 months.
- Ship app bundles behind the loader with content hashes; roll out with a percentage flag ([[Configuration and Feature Flags]]) and a kill switch that renders nothing.
- Keep a public changelog and a status page; customers will email when your widget overlaps their checkout button.
- Test against a **matrix of host pages**: strict CSP, aggressive global CSS (`* { box-sizing: content-box }`, `button { all: unset }`), RTL, zoom 200 %, a Shopify theme, a WordPress theme, a Next.js app with client-side routing (re-run on route change, avoid duplicates).

## What great looks like
- [ ] Snippet is ≤ 5 lines, works pasted twice, works with async/defer and tag managers, and has a no-inline variant for strict CSP.
- [ ] Loader ≤ 3 kB gzip, no globals except one function, never throws into the host page, no network until needed.
- [ ] Sensitive UI in an iframe; `frame-ancestors` lists the customer's allowed origins; no `X-Frame-Options` blocking.
- [ ] postMessage uses exact `targetOrigin`, checks `origin` and `source`, validates payloads; resize values clamped.
- [ ] Publishable key + allowed origins + rate limits; secrets only on customer servers; identity via HMAC/JWT with constant-time checks.
- [ ] Works with third-party cookies blocked (Safari, Firefox, Chrome Incognito); partitioned cookies or header tokens.
- [ ] Accessible launcher and panel, focus management, Escape to close, full-screen on mobile.
- [ ] No tracking before consent; DPA available; host URLs not logged.
- [ ] Versioned loader contract, hashed bundles, kill switch, public changelog.
- [ ] Tested on hostile host CSS, strict CSP, SPA navigation, RTL and 200 % zoom.

## Worked example: support and feedback widget for a SaaS's customers

A B2B helpdesk SaaS lets its customers add a "Help" bubble to their apps.

1. **Dashboard**: customer creates a site → gets `pk_live_…`, adds allowed origins (`https://app.customer.com`, plus a staging origin). Secret `sk_live_…` shown once for identity hashing.
2. **Snippet**: the queue-stub snippet above, plus `Acme("identify", { userId, userHash, email })` rendered by the customer's server for signed-in users.
3. **Loader**: renders the launcher in a closed shadow root; on click injects `https://embed.widget.dev/chat?key=…`.
4. **Iframe**: Vite + React app; on load calls `/api/embed/session` (origin check) and `/api/identify` (HMAC check) and receives a short session in a `Partitioned` cookie. Conversations are tied to `(account, userId)` when identified, or to an anonymous partitioned visitor id otherwise.
5. **Realtime**: SSE from the iframe to your API for new replies; the iframe posts `unread` counts to the loader, which shows a badge on the launcher.
6. **Logout**: customer calls `Acme("shutdown")` in its logout handler.
7. **Abuse**: per-key rate limits (messages/min), per-IP limits for anonymous visitors, Turnstile challenge inside the iframe after N anonymous messages — see [[Forms and Validation with React Hook Form and Zod]].
8. **Data**: you are the processor; customers configure retention; export via the dashboard ([[CSV Import, Export and Bulk Data Operations]]).

## Worked example 2: Discord server card for fan sites and Roblox group pages

A Discord bot developer offers a "server card" that game communities embed on their websites and READMEs: server name, icon, online count, a Join button.

1. **Two embed types**: an **SVG badge** (`/v1/servers/:id/members.svg`) for READMEs and forums, and an **iframe card** (`/v1/servers/:id/card`) for websites that allow iframes.
2. **Data**: the bot (which is in the guild) writes counts to Postgres every 5 minutes via a job; badges read from a 5-minute cache. The guild owner must opt in with `/card enable` so nothing is published without consent — see [[Discord Bot Security, Permissions and Abuse Prevention]].
3. **Iframe card**: static HTML rendered at the edge, `frame-ancestors *` (public, no user data, no inputs), `sandbox`-friendly: customers can embed with `<iframe sandbox="allow-popups allow-popups-to-escape-sandbox" …>` and the Join link uses `target="_blank" rel="noopener"`.
4. **Escaping**: server names and icons are user-controlled → escape in HTML and SVG; proxy icons through your CDN to avoid hotlink and privacy leaks.
5. **Roblox**: a Roblox group or game page cannot run scripts or iframes, but the **SVG/PNG badge URL** can be linked from the group's social links or the community's website; DevForum posts accept images. Keep the badge PNG option for sites that block SVG.
6. **Performance**: the card iframe is < 15 kB, `loading="lazy"`, fixed height (no resize messages needed).

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Puts a secret API key in the snippet | Anyone can view source and use it | Publishable key + allowed origins; secrets only on servers |
| `postMessage(data, "*")` and no `event.origin` check | Any page or frame can read or forge messages | Exact `targetOrigin`; check `origin` and `source`; validate shape |
| Renders the sign-in or payment form directly into the host page | Host scripts can read inputs; host CSS breaks it | iframe on your origin |
| Uses Shadow DOM as a security boundary | Shadow DOM isolates styles only; host JS can still hook `fetch`, events, prototypes | iframe for anything sensitive |
| Sends `X-Frame-Options: SAMEORIGIN` on the embed page | No customer can frame it | CSP `frame-ancestors` with the customer's origins |
| Loader bundles React and loads eagerly | 40–150 kB on every customer page, INP and LCP regressions | Tiny vanilla loader; framework only inside the iframe, loaded on demand |
| Assumes third-party cookies work in the iframe | Broken in Safari/Firefox, Chrome Incognito | Partitioned cookies or header tokens; Storage Access API or popup for real sign-in |
| Adds global CSS (`button { … }`) or global variables | Breaks host sites | Shadow DOM for UI, IIFE for code, one documented global |
| Throws errors at load | Can break the host's other scripts in some setups and fills their error monitoring | `try/catch` at entry, `console.warn` only |
| `innerHTML` with API data in a Web Component | XSS into the customer's site | `textContent` / DOM APIs, or a sanitiser |
| Logs full `Referer` URLs | Leaks tokens, emails, order IDs from customers' URLs | `strict-origin` referrer, log origins only |
| Changes loader commands in place | Every customer's integration breaks silently | Versioned contract, additive changes, deprecation warnings |

## FAQ

**iframe or Shadow DOM for a chat widget?** iframe. Chat has inputs, sessions and file uploads; isolation matters more than seamless styling.

**Can customers style the iframe content?** Pass a limited theme via URL params or postMessage (`{ color, radius, font }`), validated against an allow-list. Never accept raw CSS strings from the host into your app unless it is sanitised and scoped.

**How do I stop someone copying a customer's snippet onto their own site?** Origin allow-lists + `frame-ancestors` stop browsers on other sites. Non-browser abuse is handled by rate limits and usage caps per key; the key is not a secret.

**Should the loader be served from the same domain as the API?** Use a separate cookieless domain or subdomain for static files (`cdn.`) so no cookies are sent and caching is simple.

**What about SPAs that navigate without reloads?** The loader should survive route changes (it lives on `document.body`) and expose `Acme("page", { path })` for page-aware behaviour. Do not re-inject on each navigation.

**How do I let customers trigger the widget from their own button?** Document `Acme("open")` and `Acme("on", "close", fn)`; add `data-acme-open` attribute support via one delegated click listener.

**Do I need a React package?** For developer customers, yes — a thin wrapper (`<AcmeWidget publishableKey=… />`) that inserts the same loader and exposes typed commands. Keep one implementation.

### More FAQ

**Can my iframe go full-screen or use the camera?** Only if the customer's iframe tag grants it via `allow="fullscreen; camera"`, and the host's Permissions-Policy allows it. Ask only for what you need.

**What about Content Security Policy nonces on the host?** Inline snippets fail on strict-CSP sites without the host's nonce. That is why the no-inline `data-*` variant exists; the host adds your domain to `script-src`.

**How do I measure widget usage?** Server-side counts per key (loads, opens, messages) from your API logs; no host-page analytics needed. See [[Observability Logs Metrics Traces and Uptime]].

## Pitfalls
- **`z-index` wars**: use a very high z-index (`2147483000`) on the launcher and panel, but let customers lower it with an option for sites with their own overlays.
- **Host `transform` on `body`** creates a containing block and breaks `position: fixed`. Append to `document.documentElement` or detect and warn.
- **iOS Safari viewport**: use `100dvh`, avoid `100vh`; handle the keyboard covering inputs inside the iframe.
- **`document.currentScript` is null** for module scripts and some tag managers — fall back to `document.querySelector('script[src*="widget.dev/v1/loader.js"]')`.
- **Duplicate custom element definitions** throw — guard with `customElements.get` before `define`.
- **`frame-ancestors` and wildcard subdomains**: `https://*.customer.com` is allowed in CSP, but validate what customers enter (no `*` alone unless the widget is public).
- **Clock-skewed JWTs** from customer servers: allow 60 s leeway.
- **Customer staging/preview URLs** (Vercel preview domains) change every deploy; support a pattern list per site or a separate test key with relaxed origins.

## Unverified / changes fast
- Chrome third-party cookie default (still allowed as of 2026 after Google's 2025 decision; Privacy Sandbox APIs retired) — **check** Chrome's privacy announcements before relying on it.
- Safari support for CHIPS `Partitioned` cookies — **unverified**; Safari partitions/blocks third-party storage regardless.
- Storage Access API behaviour differences (Chrome requires user activation and may auto-grant in related contexts; Safari prompts) — **check MDN** per browser.
- oEmbed consumer allow-lists for WordPress, Notion, Ghost — change often.
- Legal consent exemptions for "strictly necessary" widget storage in UK/EU and the UK DUAA 2025 analytics exemption — **check** ICO/EDPB guidance; not legal advice.

## Real-world references
- **Intercom, Crisp, Zendesk messenger**: queue-stub snippet + launcher + iframe; identity verification via HMAC of the user id.
- **Stripe Elements / Stripe Checkout**: card inputs live in Stripe-origin iframes so the host page never touches card data — the reference model for sensitive embeds.
- **Calendly and Cal.com embeds**: inline iframe with auto-resize messages and popup variants.
- **shields.io**: SVG badge service with CDN caching — the reference for zero-JS badges.
- **Disqus and Giscus**: comment embeds; Giscus uses an iframe and GitHub sign-in in a popup because cookies in iframes are unreliable.
- **YouTube lite embeds**: facade pattern for heavy iframes.

## Sources
- MDN: `Window.postMessage` (origin checks), `<iframe>` (`sandbox`, `allow`, `referrerpolicy`, `loading`), CSP `frame-ancestors`, Shadow DOM, `adoptedStyleSheets`, Custom Elements, Storage Access API, CHIPS / partitioned cookies — stable references, checked from prior knowledge.
- Google Privacy Sandbox blog "Next steps for Privacy Sandbox and tracking protections in Chrome" and press coverage (SecurityWeek, The Register) — Chrome keeps third-party cookies by default; searched 2026-12-01.
- oEmbed specification (oembed.com) — stable.
- OWASP HTML5 Security Cheat Sheet (postMessage, iframe sandboxing) — stable.
- WCAG 2.2 (2.5.8 target size, focus management) — stable.

## Related
- [[Web Development MOC]] · [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Web Performance and Core Web Vitals]] · [[Web Accessibility WCAG 2.2 AA]]
- [[Web Analytics, Privacy and Cookie Consent]] · [[GDPR and Data Protection for Small Apps]] · [[SEO and Metadata]] (Open Graph unfurls)
- [[API Keys, Personal Access Tokens and Usage Quotas]] · [[API Security Hardening Checklist]] · [[Multi-Tenant and Team Accounts]] · [[Node and TypeScript APIs with Hono and Fastify]]
- [[Browser Extensions Build Guide]] · [[Discord Activities, User Apps and the Embedded App SDK]] · [[Plugin and Extension Architectures]] · [[Configuration and Feature Flags]]
- [[Dates, Times, Calendars and Booking UI on the Web]] (booking embeds) · [[Maps and Location on the Web with MapLibre and Leaflet]]
