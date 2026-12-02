---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, security, owasp, csp, xss, csrf, cors, headers]
source: claude-chat
cssclasses: [sec-webdev]
type: checklist
summary: "Website security for a solo dev: the OWASP Top 10:2025 mapped to concrete web fixes, a working Content-Security-Policy (static and nonce-based for Next.js), CSRF/XSS/CORS rules, security headers, secrets handling and npm supply-chain hygiene."
use-when: ["shipping any site with forms, logins or payments", "adding a Content-Security-Policy", "configuring CORS for an API used by a website or desktop app", "reviewing a Next.js/Astro app before launch", "hardening against npm supply-chain attacks"]
stack: [nextjs, astro, nodejs, http-headers, csp, npm]
level: intermediate
verified: 2026-11-28
---

# Web Security — OWASP Top 10:2025, CSP and Headers

> [!summary] TL;DR
> - **OWASP Top 10:2025**: A01 Broken Access Control (now includes SSRF), A02 Security Misconfiguration, A03 **Software Supply Chain Failures** (new), A04 Cryptographic Failures, A05 Injection, A06 Insecure Design, A07 Authentication Failures, A08 Software or Data Integrity Failures, A09 Security Logging and Alerting Failures, A10 **Mishandling of Exceptional Conditions** (new).
> - Biggest real risk for a solo web dev: **missing authorisation checks in Server Actions/API routes**, **leaked secrets**, and **a compromised npm package**.
> - Ship a **CSP** (`default-src 'self'`, `frame-ancestors 'none'`, nonces for scripts if you need inline), plus **HSTS, nosniff, Referrer-Policy, Permissions-Policy**.
> - **CSRF**: SameSite=Lax cookies + Origin checks (Next.js Server Actions check Origin for you). **XSS**: never inject raw HTML without DOMPurify. **CORS**: allow-list exact origins, never `*` with credentials.
> - Secrets live in host env vars, never in `NEXT_PUBLIC_`/`PUBLIC_`/`VITE_` variables or the repo.

## Use this note when
- Before launching anything with user input, accounts or money.
- Adding headers to a host or framework config.
- Your desktop app or game calls your website's API.

Read instead: [[API Security Hardening Checklist]] for API-specific controls (OWASP API Top 10), [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] for login security, [[Secure Auto-Update and Supply-Chain Safety]] for signing downloads, [[Security Mistakes, Incidents and Threat Model]] for threat modelling.

## OWASP Top 10:2025 → web fixes

| # | Category | What it looks like on a website | Fix |
|---|---|---|---|
| A01 | Broken Access Control (incl. SSRF) | `/api/invoices/123` returns anyone's invoice; Server Action edits another user's row; URL-fetch feature hits `169.254.169.254` | Check ownership on **every** read/write (`where: { id, userId: session.user.id }`); deny by default; validate and allow-list outbound URLs |
| A02 | Security Misconfiguration | Debug mode in prod, open S3/R2 bucket, default admin password, missing headers, verbose errors | Headers below, private buckets + presigned URLs, separate prod config |
| A03 | Software Supply Chain Failures | Malicious npm update steals env vars in CI; abandoned dependency | Lockfile + `npm ci`, minimal deps, Dependabot/Renovate with delay, 2FA on npm/GitHub, pin Actions by SHA |
| A04 | Cryptographic Failures | HTTP pages, weak password hashing, secrets in client bundle | HTTPS + HSTS, library hashing (Argon2id/scrypt), secrets server-only |
| A05 | Injection (SQL, XSS, command) | String-built SQL, `dangerouslySetInnerHTML` with user input, `exec(userInput)` | ORM/parameterised queries, auto-escaping, DOMPurify, never shell out with input |
| A06 | Insecure Design | Unlimited free trials by changing email, coupon reuse, no rate limits | Threat-model money/abuse paths; limits and idempotency |
| A07 | Authentication Failures | Credential stuffing, no rate limit, session never expires | Auth library, rate limits, MFA, passkeys |
| A08 | Software or Data Integrity Failures | Unsigned update files, unverified webhooks, CDN script swapped | Verify webhook signatures, SRI on third-party scripts, sign downloads |
| A09 | Security Logging and Alerting Failures | Nobody notices 10,000 failed logins | Log auth events, admin actions, payment events; alert on spikes |
| A10 | Mishandling of Exceptional Conditions | Error path skips auth check, "fail open" when a service is down, stack traces to users | Fail closed, central error handling, generic messages to users |

## Security headers

| Header | Value | Why |
|---|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Force HTTPS for 2 years |
| `Content-Security-Policy` | See below | Stop XSS and data exfiltration |
| `X-Content-Type-Options` | `nosniff` | Stop MIME sniffing |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Don't leak full URLs |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), browsing-topics=()` | Turn off unused powerful APIs |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolate your window from popups |
| `X-Frame-Options` | `DENY` (legacy; CSP `frame-ancestors` supersedes) | Clickjacking |

### Static CSP (Astro/HTML sites with no inline scripts)
```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://plausible.io; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests
```
Astro 6 has a stable **CSP API** that hashes its own inline scripts/styles automatically (`security.csp` in `astro.config.mjs`) — **check the docs for the exact option shape**.

Roll out safely: send `Content-Security-Policy-Report-Only` first, watch the console/report endpoint for a week, then enforce.

## Next.js 16: headers and nonce-based CSP

Not run — check before use.

```ts
// next.config.ts — static headers for every route
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const config: NextConfig = {
  poweredByHeader: false,
  async headers() { return [{ source: "/(.*)", headers: securityHeaders }]; },
};
export default config;
```
```ts
// proxy.ts — per-request nonce CSP (pages become dynamic; static pages can use a hash-free policy instead)
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [{ source: "/((?!api|_next/static|_next/image|favicon.ico).*)", missing: [{ type: "header", key: "next-router-prefetch" }] }],
};
```
Read the nonce in a Server Component with `(await headers()).get("x-nonce")` and pass it to `<Script nonce={nonce}>` for third-party scripts. Next.js applies the nonce to its own scripts when it sees the CSP header.

## CSRF
- **SameSite=Lax** (or Strict) session cookies stop most cross-site form posts.
- **Next.js Server Actions** only accept POST and compare the `Origin` header with the host; behind a proxy set `serverActions.allowedOrigins` in `next.config.ts`.
- **Custom API routes that use cookies**: check `Origin`/`Sec-Fetch-Site` on state-changing requests:
  ```ts
  export function assertSameOrigin(req: Request) {
    const origin = req.headers.get("origin");
    const site = req.headers.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") throw new Response("Forbidden", { status: 403 });
    if (origin && new URL(origin).host !== new URL(req.url).host) throw new Response("Forbidden", { status: 403 });
  }
  ```
- Never change state on `GET`.

## XSS
- React, Svelte, Vue and Astro escape `{value}` by default. The holes are: `dangerouslySetInnerHTML`, `set:html` (Astro), `{@html}` (Svelte), `v-html`, `href={userUrl}` (`javascript:` URLs), and Markdown rendered with raw HTML.
- Sanitise user HTML:
  ```ts
  import DOMPurify from "isomorphic-dompurify";
  const safe = DOMPurify.sanitize(userHtml, { USE_PROFILES: { html: true } });
  ```
- Validate URLs: `new URL(u)` and allow only `https:`/`mailto:`.
- JSON in `<script>` tags: escape `<` (`JSON.stringify(data).replace(/</g, "\\u003c")`).

## CORS (when your desktop app, game or another site calls your API)
```ts
// app/api/scores/route.ts
const ALLOWED = new Set(["https://example.com", "https://app.example.com"]);

function cors(origin: string | null) {
  const h = new Headers({ Vary: "Origin" });
  if (origin && ALLOWED.has(origin)) {
    h.set("Access-Control-Allow-Origin", origin);
    h.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    h.set("Access-Control-Allow-Headers", "content-type, authorization");
    h.set("Access-Control-Max-Age", "600");
  }
  return h;
}
export function OPTIONS(req: Request) { return new Response(null, { status: 204, headers: cors(req.headers.get("origin")) }); }
export async function POST(req: Request) {
  const headers = cors(req.headers.get("origin"));
  // ... validate + authorise
  return Response.json({ ok: true }, { headers });
}
```
- CORS is a **browser** rule. Native desktop apps and scripts ignore it, so CORS is never authentication. Your API still needs auth and rate limits.
- Never reflect any origin with `Access-Control-Allow-Credentials: true`.

## Webhooks (Stripe, Paddle, Lemon Squeezy, RevenueCat)
- Verify the **signature** with the provider SDK using the **raw body**; reject old timestamps; make handlers **idempotent** (store event ids).
- See [[Monetisation and Payments]].

## Secrets
- `.env.local` in `.gitignore`; `.env.example` with placeholders committed.
- Only variables with a public prefix reach the browser: `NEXT_PUBLIC_`, `PUBLIC_` (Astro), `VITE_`. Treat every public var as published.
- `import "server-only"` in modules that read secrets.
- Rotate any key that was ever committed — removing the commit is not enough.
- Enable GitHub secret scanning + push protection.

## Supply chain (A03)
- Commit the lockfile; install with `npm ci` / `pnpm install --frozen-lockfile` in CI.
- Turn on 2FA for npm and GitHub. Use **npm trusted publishing** if you publish packages.
- Delay brand-new versions: Renovate `minimumReleaseAge: "3 days"` or pnpm's `minimumReleaseAge` setting (**check current option name**).
- Pin GitHub Actions to a commit SHA; give workflows least-privilege `permissions:`.
- Prefer fewer, popular, maintained dependencies; `npm audit` / `pnpm audit` in CI; Socket or similar for install-script alerts.
- Use **SRI** for any script loaded from a third-party CDN:
  ```html
  <script src="https://cdn.example.net/lib.min.js" integrity="sha384-REPLACE_WITH_REAL_HASH" crossorigin="anonymous"></script>
  ```
- Follow Next.js/React security releases monthly (React Server Components had critical advisories in 2025-12 and through 2026).

## Pre-launch checklist
- [ ] Every Server Action / API route: validate input (Zod) → authenticate → **authorise ownership**
- [ ] Rate limits on login, signup, contact, any costly endpoint (AI calls, emails)
- [ ] Security headers + CSP (report-only first) — scan with Mozilla Observatory / securityheaders.com
- [ ] Cookies: HttpOnly, Secure, SameSite
- [ ] No secrets in client bundle (search build output for `sk_`, `key`, `secret`)
- [ ] Errors: generic to users, detailed in logs; fail closed
- [ ] Dependencies audited; lockfile committed; Dependabot/Renovate on
- [ ] Webhooks signature-verified and idempotent
- [ ] File uploads: size/type limits, stored in private bucket, served from separate domain (see [[File Storage and CDNs]])
- [ ] Logging and alerts for auth failures and admin actions
- [ ] `security.txt` at `/.well-known/security.txt` with a contact

## Quick reference
| Attack | One-line defence |
|---|---|
| IDOR / BOLA | Scope every query by `userId` from the session |
| SQLi | Parameterised queries / ORM |
| XSS | Auto-escape + CSP + DOMPurify for HTML |
| CSRF | SameSite cookies + Origin check |
| Clickjacking | `frame-ancestors 'none'` |
| SSRF | Allow-list hosts, block private IP ranges, no redirects |
| Open redirect | Only redirect to relative paths or an allow-list |
| Brute force | Rate limit + lockout/backoff + MFA |

## Astro CSP API (stable since Astro 6, still in Astro 7)
Not run — check before use.
```js
// astro.config.mjs — Astro hashes its own inline <script>/<style> and emits a CSP <meta> per page
import { defineConfig } from "astro/config";
export default defineConfig({
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "connect-src 'self' https://plausible.io",
        "frame-src https://challenges.cloudflare.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      scriptDirective: { resources: ["'self'", "https://challenges.cloudflare.com", "https://plausible.io"] },
      styleDirective: { resources: ["'self'"] },
    },
  },
});
```
- The policy is delivered as a `<meta http-equiv="Content-Security-Policy">` tag, which **cannot** carry `frame-ancestors`, `report-uri`/`report-to` or `sandbox`. Send those as real headers from `_headers` / the host, alongside the meta policy. Two policies combine as "both must allow".
- Option names (`directives`, `scriptDirective.resources`, `styleDirective`) are as documented for Astro 6 — **unverified** for v7; check the "Content Security Policy" page in the Astro configuration reference.
- Astro 7's Rust compiler changes CSS serialisation slightly; hashes are regenerated each build, so nothing to maintain by hand.

## CSP reporting
```text
Reporting-Endpoints: csp="https://example.com/api/csp-report"
Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self'; report-to csp
```
```ts
// app/api/csp-report/route.ts — accept, rate-limit and log; never echo back
export async function POST(req: Request) {
  const text = (await req.text()).slice(0, 10_000);      // cap size
  console.warn("csp-report", text);                       // ship to your log tool
  return new Response(null, { status: 204 });
}
```
Reports are noisy (browser extensions inject scripts). Filter by `blockedURL`/`effectiveDirective` and look for your own origins first. `report-uri` is deprecated but still the only option in some browsers — send both if you want full coverage (**unverified** current Firefox/Safari `report-to` support).

## Trusted Types (Chromium; Firefox and Safari in progress)
`Content-Security-Policy: require-trusted-types-for 'script'` makes `innerHTML = string` throw unless the string came from a policy you defined (e.g. one that runs DOMPurify). It is the strongest DOM-XSS defence, but third-party scripts often break. Try it in report-only on a dashboard, not first on the marketing site. Safari support arrived in 2025-2026 per reports — **unverified**.

## Verifying a payment webhook (Paddle Billing example)
Lemon Squeezy stops new stores from 2026-11-16 and payments on 2027-03-31 ([[Where to Sell Desktop Software]]), so this example uses Paddle Billing; the pattern is the same for Polar, Stripe or any provider.

Not run — check before use.
```ts
// app/api/webhooks/paddle/route.ts
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const raw = await req.text();                                     // raw body, before JSON.parse
  const header = req.headers.get("paddle-signature") ?? "";         // "ts=1700000000;h1=abc..."
  const parts = Object.fromEntries(header.split(";").map((kv) => kv.split("=") as [string, string]));
  const ts = Number(parts.ts);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) return new Response("stale", { status: 401 });  // replay window
  const digest = createHmac("sha256", process.env.PADDLE_WEBHOOK_SECRET ?? "").update(`${parts.ts}:${raw}`).digest("hex");
  const sig = parts.h1 ?? "";
  const ok = sig.length === digest.length && timingSafeEqual(Buffer.from(sig), Buffer.from(digest));
  if (!ok) return new Response("bad signature", { status: 401 });

  const event = JSON.parse(raw) as { event_id: string; event_type: string; data: { id: string } };
  const fresh = await db.webhookEvent.createMany({ data: [{ key: event.event_id }], skipDuplicates: true });
  if (fresh.count === 0) return new Response("duplicate", { status: 200 });   // idempotent

  // switch (event.event_type) { case "transaction.completed": issue licence … }
  return new Response("ok", { status: 200 });
}
```
The official `@paddle/paddle-node-sdk` has `paddle.webhooks.unmarshal(raw, secret, signature)` which does the same checks — prefer it. Stripe uses `stripe.webhooks.constructEvent(raw, sig, secret)` with timestamp tolerance; Lemon Squeezy (while it runs) used a hex HMAC-SHA256 of the raw body in `X-Signature`. Always the raw body, constant-time compare, replay window, idempotency store. See [[Payment Providers Compared - Fees Table]].

## `security.txt`
```text
# public/.well-known/security.txt  (RFC 9116)
Contact: mailto:security@example.com
Expires: 2027-11-28T00:00:00.000Z
Preferred-Languages: en
Policy: https://example.com/security#disclosure
Canonical: https://example.com/.well-known/security.txt
```
`Expires` is required and must be under a year ahead; put a calendar reminder to renew it.

## Supply-chain settings that exist in 2026
```yaml
# pnpm-workspace.yaml (pnpm 12). Not run — check before use.
minimumReleaseAge: 4320          # minutes (3 days) before a newly published version can be installed
allowBuilds:                      # only these packages may run install/build scripts
  esbuild: true
  sharp: true
```
- `minimumReleaseAge` has existed in pnpm since 10.16 (2025-09); `allowBuilds` is the pnpm 12 way to opt packages into lifecycle scripts (replacing `onlyBuiltDependencies`) — exact pnpm 12 syntax **unverified**; run `pnpm help` or read the pnpm 12 release notes.
- Renovate: `"minimumReleaseAge": "3 days"` plus `"internalChecksFilter": "strict"` holds PRs until the age is met.
- The 2025-09 "Shai-Hulud" npm worm and the chalk/debug account takeover both spread through `postinstall` scripts and stolen tokens — the reason pnpm now blocks build scripts by default. See [[Postmortems - Supply Chain and Update Failures]] and [[Dependency and Supply-Chain Hygiene]].

## DNS and domain hygiene
- **Dangling CNAMEs** (a `docs` CNAME pointing at a deleted Netlify/Vercel/GitHub Pages site) let attackers claim the subdomain and serve phishing on your domain. Delete DNS records when you delete a project.
- **CAA records** limit which CAs can issue certificates; **DNSSEC** (one click at Cloudflare) stops DNS spoofing.
- Watch **lookalike domains** (`vau1t.example`) with certificate-transparency alerts (crt.sh, or a free monitor) — security products are prime phishing targets.

## Worked example
**Goal:** harden the Astro 7 site of OTPKeep, an example 2FA authenticator app for Windows, before launch. The site holds no user secrets, but it is the thing attackers will clone to phish users and the place a poisoned installer link would do the most damage.

Not run — check before use.

**Step 1 — threat list (10 minutes).** (a) Attacker swaps the download link or file → users install malware. (b) XSS on the site → fake "enter your backup passphrase" or "scan this QR code to restore" prompt. (c) Webhook forged → free Pro licences. (d) Subdomain takeover → phishing on our domain. (e) Leaked CI token → all of the above.

**Step 2 — CSP.** Turn on Astro's `security.csp` with the directives above. Add in `public/_headers`:
```text
/*
  Content-Security-Policy: frame-ancestors 'none'; report-to csp
  Reporting-Endpoints: csp="https://otpkeep.example/api/csp-report"
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()
  Cross-Origin-Opener-Policy: same-origin
```
No third-party scripts except Turnstile on `/support` and the analytics script; no chat widget, no tag manager.

**Step 3 — downloads.** Installers on R2 under versioned paths, signed with the code-signing certificate, SHA-256 published on `/download` and in the release notes, and the same hash checked by the auto-updater ([[Secure Auto-Update and Supply-Chain Safety]]). The R2 bucket has no public write; uploads only from the release workflow with a scoped token.

**Step 4 — webhooks.** The licence webhook uses the verified handler above; the licence is issued only on a completed transaction, and refunds or chargebacks revoke it.

**Step 5 — CI and accounts.** GitHub: 2FA with a hardware key, branch protection on `main`, Actions pinned by SHA, `permissions: contents: read` by default. Registrar, Cloudflare, payment provider and email provider: unique passwords in a password manager and hardware-key 2FA.

**Step 6 — DNS.** DNSSEC on, CAA limited to the CAs your host uses, no wildcard records, quarterly check for dangling CNAMEs.

**Step 7 — publish trust pages.** `/security` (architecture summary, encryption, audit status), `/.well-known/security.txt`, and a "We will never ask for your backup passphrase or a 2FA code" line in the footer of emails and the support page.

**Step 8 — scan.** Mozilla Observatory and securityheaders.com should score A or better; run `pnpm audit --prod` and a link check that every download URL returns the expected hash.

## Pitfalls
- **Relying on a `<meta>` CSP for `frame-ancestors`** — browsers ignore it there. Send it as a header.
- **Parsing the webhook body as JSON before verifying** — the re-serialised body no longer matches the signature.
- **Deleting a hosting project but leaving its CNAME** — subdomain takeover.
- **Trusting `proxy.ts`/middleware as the auth wall** — Server Actions are separately reachable.
- **`'unsafe-inline'` in `script-src`** — makes CSP almost useless against XSS. Use nonces or hashes.
- **Putting an API key in `NEXT_PUBLIC_*` "just for testing"** — it ships to every visitor. See [[Keys, Cost Control and Abuse Prevention for Paid Apps]].
- **`Access-Control-Allow-Origin: *` on an authenticated API** — and thinking it's the auth.
- **Returning stack traces** in API errors (A10).
- **Upgrading everything the hour a new version drops** — that's when poisoned releases bite. Wait a few days unless it's a security fix.

## FAQ
**Does a static Astro site need security work at all?** Yes, less than an app: headers and CSP, safe third-party scripts, protected downloads, DNS hygiene, and secured accounts at the host, registrar and GitHub.

**Nonce or hash CSP?** Hashes for static pages (Astro computes them); nonces for server-rendered pages where inline scripts change per request (Next.js `proxy.ts`). A nonce forces dynamic rendering in Next.js.

**Is `style-src 'unsafe-inline'` acceptable?** It is a much smaller risk than in `script-src` and often needed for frameworks and Tailwind-generated inline styles. Remove it when your stack allows hashed styles.

**How do I stop someone cloning my site to phish users?** You cannot stop copying, but HSTS preload, a memorable domain, certificate-transparency monitoring, and telling users where downloads come from all help. Report clones to the host and registrar quickly.

**Do I need a WAF?** Not for a static site. For an API with logins, Cloudflare's free managed rules and rate limiting are cheap insurance.

**What is the minimum for a contact form endpoint?** Validate with Zod, rate-limit per IP, spam checks, never reflect input into HTML emails unescaped, and generic error messages.

**Should I run `npm audit fix --force`?** No; it can jump major versions. Read the advisory, update the specific package, and run tests.

**Where do I report a vulnerability in someone else's package?** Use the project's `SECURITY.md` or GitHub private advisory; never a public issue.

## What great looks like
- [ ] **Every entry point is listed** (pages, Server Actions, route handlers, webhooks, cron jobs, admin tools) and each one has: input validation, authentication, authorisation scoped to the caller, rate limit, and a test for "another user cannot do this".
- [ ] **Headers score A+** on Mozilla Observatory; CSP enforced (not report-only) with no `'unsafe-inline'` in `script-src`.
- [ ] **No secret in the client bundle or the repo history**: `rg -n "sk_live|whsec_|BEGIN PRIVATE KEY" dist .next` returns nothing; GitHub push protection on.
- [ ] **Outbound requests are safe**: user-supplied URLs go through an SSRF guard; redirects only to relative paths or an allow-list.
- [ ] **Uploads are isolated**: private bucket, presigned URLs, served from a separate domain with `Content-Disposition: attachment` for non-images.
- [ ] **Supply chain is controlled**: lockfile, release-age delay, build scripts allow-listed, Actions pinned by SHA, minimal token scopes.
- [ ] **Abuse is expected**: limits on anything that costs money (emails, SMS, AI calls, image processing) per user, per IP and globally, with alerts.
- [ ] **Logs answer "who did what, when"** for auth events, admin actions, payments and permission changes — without logging secrets, tokens or full card/ID numbers.
- [ ] **An incident plan exists**: how to rotate every secret, revoke sessions, roll back a deploy and contact users ([[Security Mistakes, Incidents and Threat Model]]).

## Rate limiting that works on serverless
In-memory counters reset on every cold start and are per instance. Use a shared store.

Not run — check before use.
```ts
// lib/ratelimit.ts — Upstash Redis sliding window (works on Vercel, Netlify, Cloudflare)
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();     // UPSTASH_REDIS_REST_URL / _TOKEN from host env
const limiters = {
  login:   new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(5, "10 m"),  prefix: "rl:login" }),
  contact: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(5, "1 h"),   prefix: "rl:contact" }),
  ai:      new Ratelimit({ redis, limiter: Ratelimit.tokenBucket(20, "1 h", 20), prefix: "rl:ai" }),
};

export async function limit(kind: keyof typeof limiters, key: string) {
  const r = await limiters[kind].limit(key);
  return { ok: r.success, retryAfter: Math.max(0, Math.ceil((r.reset - Date.now()) / 1000)) };
}
// In a handler: const { ok, retryAfter } = await limit("login", `${ip}:${email.toLowerCase()}`);
// if (!ok) return new Response("Too many attempts", { status: 429, headers: { "Retry-After": String(retryAfter) } });
```
- Key by **both** IP and account (credential stuffing rotates IPs; one IP can be a whole office).
- On Cloudflare, the built-in Rate Limiting rules or the Workers rate-limit binding avoid an extra service.
- Getting the client IP: trust only the header your host sets (`cf-connecting-ip` on Cloudflare, `x-real-ip`/the first `x-forwarded-for` entry on Vercel/Netlify). Behind your own proxy, configure which hops are trusted.

## SSRF guard for user-supplied URLs
Features like "check my website", link previews, webhooks-to-user-URLs and image-from-URL import fetch attacker-chosen addresses. Resolve the host, block private ranges, and do not follow redirects blindly.

Not run — check before use.
```ts
// lib/safe-fetch.ts — Node runtime
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const blocked = [
  /^0\./, /^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^::1$/, /^f[cd]/i, /^fe80:/i, /^::ffff:(10|127|169\.254|192\.168)\./i,
];
const isPrivate = (ip: string) => blocked.some((r) => r.test(ip));

export async function safeFetch(raw: string, init: RequestInit = {}, hops = 0): Promise<Response> {
  const url = new URL(raw);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only http(s) URLs");
  if (url.username || url.password) throw new Error("No credentials in URLs");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivate(a.address))) throw new Error("Blocked address");
  const res = await fetch(url, { ...init, redirect: "manual", signal: AbortSignal.timeout(5000) });
  if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
    if (hops >= 3) throw new Error("Too many redirects");
    return safeFetch(new URL(res.headers.get("location")!, url).href, init, hops + 1);   // re-check every hop
  }
  return res;
}
```
This still has a DNS-rebinding gap (the address can change between lookup and connect). For high-risk features, pin the resolved IP with a custom agent (undici `connect` option) or run fetches from an isolated worker with no access to internal networks.

## Safe redirects after login
```ts
// Only allow same-site relative paths: "/dashboard?tab=2" yes; "//evil.com", "https://evil.com", "/\\evil.com" no
export function safeNext(next: string | null, fallback = "/dashboard") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  try { const u = new URL(next, "https://placeholder.invalid"); return u.host === "placeholder.invalid" ? u.pathname + u.search + u.hash : fallback; }
  catch { return fallback; }
}
```

## SvelteKit 3 security settings
- **CSRF:** SvelteKit checks the `Origin` of form submissions. `csrf.checkOrigin` was removed in v3; allow extra origins with `csrf.trustedOrigins` in the `sveltekit()` plugin options. Do not add `*`.
- **Redirects** to external URLs now require `{ external: true }` or an allow-list — an open-redirect guard by default.
- **Secrets:** server-only values come from `$app/env/private` (the `$env/*` modules are deprecated); importing a private module into client code fails the build.
- **CSP:** SvelteKit can generate nonces/hashes for its own inline scripts via the `csp` option (`mode: "auto"`); in v3 it moves with the other options into the Vite plugin config. Add other headers in `hooks.server.ts` (`response.headers.set(...)` inside `handle`).
- **Cookies** use cookie v2 with a default `path` of `/` in v3 — re-check `path` on any cookie that relied on the old default.

## Uploaded files and user content
- Store in a **private bucket**; serve through short-lived signed URLs or from a **separate domain** (`usercontent.example.net`) so a malicious HTML/SVG upload cannot run script on your main origin.
- Send `Content-Disposition: attachment` for anything that is not a safe image, and `X-Content-Type-Options: nosniff` always.
- **SVG is code.** Either reject SVG uploads, sanitise with DOMPurify's SVG profile, or rasterise to PNG on upload.
- Re-encode images (sharp) to strip metadata (GPS in photos) and malformed payloads.
- Limit size before reading the whole body; scan archives for zip bombs (entry count and expanded size limits).

## AI features: new abuse paths
- **Cost abuse:** every LLM call costs money. Require sign-in, rate-limit per user and per day, cap tokens per request, and set provider-side spend limits ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
- **Prompt injection:** treat model output as untrusted input. Never let it call tools that change data or send messages without server-side authorisation checks and, for risky actions, user confirmation.
- **Data leaks:** do not put other users' data or secrets in the prompt context; filter what retrieval returns by the caller's permissions.
- See [[AI-Powered Apps MOC]] for the full picture.

## Second worked example: the web API behind a CLI tool
**Goal:** an example developer CLI (`deployctl`) talks to a web API for login, API tokens, project data and opt-in telemetry. The CLI runs on users' machines, in CI and in scripts, so CORS and cookies do not apply; tokens and rate limits do. CLI-side guidance: [[CLI Tools Build Guide]].

Not run — check before use.

**Step 1 — login without passwords in the terminal.** `deployctl login` uses the device-code pattern (RFC 8628): the CLI shows a code and opens `https://example.com/device`; the signed-in user approves; the CLI polls and receives a token. The same flow is described in [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].

**Step 2 — token design.**
| Property | Choice |
|---|---|
| Format | Prefixed random string: `dctl_` + 32 bytes base62, with a checksum so secret scanners (GitHub push protection) can detect leaks |
| Storage (server) | SHA-256 hash only; show the full token once |
| Storage (client) | OS keychain (`keytar`-style or the platform's credential store); `DEPLOYCTL_TOKEN` env var for CI |
| Scope | Per token: `read:projects`, `deploy`, `admin`; CI tokens default to `deploy` on one project |
| Lifetime | Interactive: 90 days sliding; CI: explicit expiry chosen at creation, max 1 year |
| Revocation | Dashboard list with last-used time and IP region; revoke instantly |

**Step 3 — every API route** authenticates the bearer token (constant-time lookup by hash), checks scope and project membership, and rate-limits per token and per account. Error bodies are JSON with a stable `code` (`token_expired`, `rate_limited`) so the CLI can print helpful messages.

**Step 4 — telemetry is opt-in and minimal.** First run asks; `DEPLOYCTL_TELEMETRY=0` and `--no-telemetry` always win; events contain command name, version, OS and duration — never paths, arguments, environment variables or project names. Publish the event schema on the docs site ([[Web Analytics, Privacy and Cookie Consent]]).

**Step 5 — update checks** hit a static JSON file on the CDN (cached five minutes) with version and SHA-256; the CLI verifies the hash and signature before replacing itself ([[Secure Auto-Update and Supply-Chain Safety]]).

**Step 6 — leak response.** If a token is pushed to a public repo, GitHub's secret-scanning partner program (or your own scanner) calls a webhook; the API revokes it and emails the owner. Building the prefix and checksum in on day one makes this possible later.

**Step 7 — abuse.** Per-plan limits on deploys and API calls, a global circuit breaker on expensive endpoints, and alerts when one account suddenly uses 100× its normal volume (stolen token).

## Common AI mistakes
| Mistake | Fix |
|---|---|
| `Access-Control-Allow-Origin: *` + credentials "to fix CORS" | Allow-list exact origins; CORS is not auth |
| Checking `session` but not ownership | Scope every query by user/org from the session |
| `script-src 'unsafe-inline'` to make the CSP "work" | Nonces (dynamic) or hashes (static) |
| In-memory rate limiting on serverless | Shared store (Redis, KV, DB) or the host's rate limiting |
| `redirect(searchParams.get("next"))` | `safeNext()` allow-list |
| `fetch(userUrl)` on the server | SSRF guard |
| Verifying webhooks after `JSON.parse` | Raw body first, then parse |
| Logging full request bodies (passwords, tokens) | Allow-list logged fields; redact |
| Storing API tokens in plain text in the DB | Store a hash; show once |
| `npm audit fix --force` as "security" | Read advisories; update specific packages |
| `svelte.config.js` `csrf.checkOrigin: false` copied into SvelteKit 3 | Removed; use `csrf.trustedOrigins` |

## More FAQ
**Is a WAF or bot-protection product enough?** No. It reduces noise and blocks known-bad traffic, but authorisation bugs, leaked secrets and logic flaws pass straight through. Fix the app first.

**How often should secrets be rotated?** On any suspicion of exposure immediately; otherwise when people with access leave and on a schedule for high-value keys (yearly at least). Design for rotation: support two valid keys during the switch.

**Do I need penetration testing?** Before handling payments, health or sensitive personal data at scale, or when enterprise customers ask. Before that, OWASP ASVS Level 1 as a self-review checklist plus automated scanners (ZAP baseline in CI) catch the common issues.

**What about `Cross-Origin-Embedder-Policy`?** Only needed for cross-origin isolation (`SharedArrayBuffer`, high-resolution timers), e.g. threaded WebAssembly games. It breaks third-party embeds that do not send CORP/CORS headers, so enable it only on the pages that need it.

**Is HTTPS enough to protect API tokens in a desktop app or CLI?** HTTPS protects them in transit. On the device, store them in the OS credential store, scope them narrowly, and make them revocable — anything on a user's machine can be extracted by malware running as that user.

## Unverified / changes fast
- Astro CSP option names and meta-tag delivery details for Astro 7: **unverified**.
- pnpm 12 `allowBuilds` syntax and `minimumReleaseAge` units: **unverified** against pnpm 12 docs.
- Trusted Types support outside Chromium: **unverified**.
- Paddle `Paddle-Signature` format (`ts=…;h1=…`, HMAC-SHA256 over `ts:body`) and SDK method name: as documented in 2025, **unverified** 2026-11-28.
- OWASP Top 10:2025 final publication date (some sources say 2026-01): **unverified**; category list confirmed by multiple sources.
- Astro 6 CSP config keys and Next.js nonce mechanics: check current docs.
- pnpm/Renovate "minimum release age" option names: **unverified**.
- `@upstash/ratelimit` API (`slidingWindow`, `tokenBucket`, `reset` field): **unverified** for the current major.
- SvelteKit 3 CSP option location (`csp` in the `sveltekit()` plugin options): inferred from "all `kit.*` options move to the plugin" in the migration guide, **unverified** in detail.
- GitHub secret-scanning partner program requirements for custom token formats: **unverified**.

## Real-world references
- [[Postmortems - Security Breaches in Password Managers and Auth]] — breaches at password managers and auth vendors, with lessons for the website side.
- [[Postmortems - Supply Chain and Update Failures]] — npm worms, poisoned updates and what stopped them.
- [[Standards, RFCs and Specs Every App Developer Meets]] — CSP Level 3, RFC 9116 (`security.txt`), HSTS RFC 6797.
- [[Secure Coding Quick Checks by Stack]] and [[Dependency and Supply-Chain Hygiene]] — Build Kit checklists.
- [[Template - Astro Marketing Site]] and [[Template - Next.js SaaS App]] — starters with these headers pre-set.
- OWASP Top 10:2025: https://owasp.org/Top10/2025/ — category pages.
- MDN Content-Security-Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy — directive reference.
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org — CSP, CSRF, XSS, SSRF guidance.
- [[CLI Tools Build Guide]] — the CLI side of the token example.
- [[AI-Powered Apps MOC]] — security for LLM features.

## Sources
- https://docs.astro.build/en/guides/upgrade-to/v7/ — no CSP breaking changes listed for v7 (checked 2026-11-28)
- https://owasp.org/Top10/2025/0x00_2025-Introduction/ — Top 10:2025 list (checked 2026-11)
- https://blog.qualys.com/qualys-insights/2026/06/15/what-changed-in-owasp-top-10-2025-and-recommendations-for-each-category — category changes (checked 2026-11)
- https://www.theregister.com/2025/11/11/new_owasp_top_ten_broken/ — A01 includes SSRF, new categories (checked 2026-11)
- https://nextjs.org/docs/app/guides/content-security-policy — nonce CSP in Next.js (checked 2026-11)
- https://astro.build/blog/astro-6 — stable CSP API (checked 2026-11)
- https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP — CSP reference
- https://cheatsheetseries.owasp.org — CSRF, XSS, SSRF cheat sheets
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — `csrf.checkOrigin` removed (use `trustedOrigins`), external redirects need `{ external: true }`, cookie v2 default path `/`, `$env/*` deprecated (checked 2026-12-01)
- https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — SSRF defences (checked from memory)
- https://datatracker.ietf.org/doc/html/rfc8628 — device authorization grant
- https://github.com/upstash/ratelimit-js — serverless rate limiting (checked from memory, **unverified**)

## Related
- [[Embeddable Widgets and Script Snippets for Other Websites]] (postMessage, frame-ancestors, third-party embeds) (added 2026-12-01)
- [[Rich Text and Markdown Editors on the Web]] (added 2026-12-01)
- [[Web Development MOC]] · [[API Security Hardening Checklist]] · [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Security Mistakes, Incidents and Threat Model]] · [[Hosting and Deploying Websites]]
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]]
