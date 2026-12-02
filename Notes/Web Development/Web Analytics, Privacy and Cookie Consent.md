---
created: 2026-11-28
updated: 2026-12-01
tags: [web-development, analytics, privacy, cookies, gdpr, pecr]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Measure a website without creeping on visitors: Plausible, Umami, PostHog and others compared on price and privacy, UK cookie rules after the Data (Use and Access) Act changes of 2026-02-05 (statistics exemption with opt-out), EU consent rules, US state privacy laws and GPC, a consent banner that's actually compliant, and event tracking code."
use-when: ["adding analytics to a landing page, blog or SaaS", "deciding whether you need a cookie banner", "choosing between Plausible, Umami, PostHog and Google Analytics", "tracking download and checkout clicks", "writing the cookies section of a privacy policy"]
stack: [plausible, umami, posthog, google-analytics, javascript]
level: beginner
verified: 2026-11-28
---

# Web Analytics, Privacy and Cookie Consent

> [!summary] TL;DR
> - For a small site, use **cookieless, privacy-first analytics**: **Umami** (Cloud Hobby free: 100,000 events, 1 site; or self-host), **Plausible** (paid from about $9/month, or self-host Community Edition), or **PostHog** (free 1M events/month, also does product analytics, session replay and feature flags).
> - **UK**: since **2026-02-05** the Data (Use and Access) Act lets you set analytics cookies **without consent** if they're only for statistics about your own service, you give clear information, and visitors get a **simple way to object** (opt-out). Third-party analytics that reuse data for their own purposes don't qualify.
> - **EU**: non-essential cookies/local storage still need **opt-in consent** under the ePrivacy rules. Cookieless, aggregate analytics often need no banner, but check per country.
> - **US**: no general cookie-consent law; state privacy laws (California and many others) require a privacy notice and an opt-out of "selling/sharing" (ad tracking), and several require honouring **Global Privacy Control**.
> - A real consent banner has **Accept** and **Reject** equally easy, no pre-ticked boxes, and **nothing non-essential loads before a choice**.
> - Track a handful of **events that map to money** (download, checkout start, sign-up) instead of everything.

## Use this note when
- You're about to paste an analytics snippet into a site.
- You don't know if you need a cookie banner.
- You want download/checkout conversion numbers.

Read instead: [[GDPR and Data Protection for Small Apps]] for lawful basis, retention and data subject rights, [[Analytics and Metrics for a Paid Desktop App]] for in-app telemetry and revenue metrics, [[Analytics Crash Reporting and Experiments]] for mobile/app analytics and A/B tests.

## Tool comparison (checked 2026-11)

| Tool | Cookies? | Free option | Paid entry | Hosting | Good for |
|---|---|---|---|---|---|
| **Umami** | No (cookieless by default) | Cloud Hobby $0: 100,000 events, 1 website, 6 months retention; self-host free (MIT) | Pro about $20/month for 1M events | EU/US cloud or self-host (Postgres) | Simple, free, privacy-first |
| **Plausible** | No | 30-day trial; self-hosted Community Edition (AGPL) | From about $9/month for 10k pageviews (**unverified** current price) | EU (Germany) cloud | Polished dashboards, goals, revenue goals |
| **PostHog** | Yes by default; can run cookieless (`persistence: "memory"`) | 1M events/month, 5k session replays, 1M feature-flag requests | Usage-based beyond free | US or EU cloud, or self-host | Funnels, retention, replay, flags, surveys |
| **Fathom** | No | Trial | Paid from about $15/month (**unverified**) | EU-isolated infra | Simple, paid |
| **Cloudflare Web Analytics** | No | Free | — | Cloudflare | Basic page views on Cloudflare sites |
| **Vercel Web Analytics** | No | Included limits on Hobby | Pro add-on | Vercel | Vercel-hosted sites |
| **Google Analytics 4** | Yes | Free | — | Google | Ad integration; heaviest privacy burden; needs consent in EU and often UK |

Pick: **Umami** for free and simple, **Plausible** if you'll pay for polish, **PostHog** when the site is a SaaS and you need funnels, replay and flags.

## The rules (UK, EU, US)

### UK: PECR as amended by the Data (Use and Access) Act 2025
- The cookie changes came into force on **2026-02-05**; the rest of DUAA's data protection changes finished commencing on **2026-06-19**.
- **New consent exemptions** for storage/access that is for:
  - **Statistical purposes**: collecting information about how *your* service is used, to improve it.
  - **Appearance/functionality**: remembering preferences like theme or language.
  - Security, fraud prevention, and emergency assistance.
- **Conditions for the statistics exemption** (summary — **check the ICO's final guidance**): you must give clear and comprehensive information about the cookies, and offer a **simple, free way to object**; the analytics provider must not combine the data with other data or use it for its own purposes.
- **Not exempt**: advertising, cross-site tracking, remarketing pixels, session replay that captures personal data (**unverified** classification), and analytics vendors who reuse data. Many Google Analytics setups need features turned off to fit, and advertising features never fit.
- Fines for PECR breaches now align with UK GDPR levels (up to £17.5m or 4% of turnover).

### EU: ePrivacy + GDPR
- Storing or reading anything on the device that isn't **strictly necessary** needs **prior opt-in consent**. Analytics cookies are not strictly necessary in most countries.
- Some regulators (for example France's CNIL) exempt tightly configured audience measurement; others don't. Cookieless, aggregate tools like Plausible/Umami are widely used without banners, but that's a judgement call per country, not a guarantee.
- If you collect IP addresses or other personal data, GDPR still applies even without cookies (lawful basis: usually legitimate interests, documented).

### US: state privacy laws, no general cookie-consent rule
- There is no federal cookie-consent law. State privacy laws (California CCPA/CPRA and a growing list of others) apply above revenue or data-volume thresholds that many small sites don't reach — check them anyway.
- Where they apply, they ask for a privacy notice and a way to **opt out of "sale" or "sharing"** of personal data, which includes cross-context advertising pixels; California and several other states require honouring **Global Privacy Control** as that opt-out.
- Session replay and chat widgets have drawn class actions under state wiretap laws (e.g. California's CIPA); disclose them clearly or skip them.
- Cookieless first-party analytics with a privacy notice is generally fine.

### What this means in practice

| Your setup | UK | EU | US |
|---|---|---|---|
| Umami/Plausible cookieless, no personal data | No banner needed; mention it in the privacy notice; offer an opt-out link | Usually no banner (check country) | Privacy notice |
| PostHog cookieless (`memory` persistence), no replay | Statistics exemption likely, with info + opt-out | Usually still safest to ask | Privacy notice |
| PostHog with cookies + session replay | Consent | Consent | Clear disclosure; mask inputs (wiretap-law risk) |
| GA4 with ads/Google Signals | Consent | Consent | Notice + opt-out of sale/sharing; honour GPC |
| Marketing pixels (Meta, TikTok, X) | Consent | Consent | Notice + opt-out of sale/sharing; honour GPC |
| Theme/language preference in `localStorage` | Exempt (functionality) | Strictly necessary (if user-requested) |
| Login session cookie | Strictly necessary | Strictly necessary |

## Code

Not run — check before use.

### Umami
```html
<script defer src="https://cloud.umami.is/script.js" data-website-id="YOUR_UMAMI_WEBSITE_ID"
        data-domains="example.com" data-do-not-track="true"></script>
```
Events from HTML attributes (no JS):
```html
<a href="/downloads/latest" data-umami-event="download_click" data-umami-event-location="hero">Download</a>
```
Or from JS: `window.umami?.track("checkout_start", { plan: "pro" })`.

### Plausible
```html
<script defer data-domain="example.com" src="https://plausible.io/js/script.outbound-links.file-downloads.tagged-events.js"></script>
<script>window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments) };</script>
```
```html
<a href="/buy" class="plausible-event-name=checkout_start plausible-event-plan=pro">Get Pro</a>
```
Plausible has been moving to a per-site script snippet; **copy the current snippet from your dashboard**.

### PostHog (cookieless start, upgrade on consent)
```ts
// lib/posthog.ts
import posthog from "posthog-js";

export function initAnalytics() {
  posthog.init(import.meta.env.PUBLIC_POSTHOG_KEY ?? "YOUR_POSTHOG_PROJECT_KEY", {
    api_host: "https://eu.i.posthog.com",
    persistence: "memory",              // no cookies/localStorage until consent
    person_profiles: "identified_only",
    capture_pageview: "history_change",
    disable_session_recording: true,
    respect_dnt: true,
  });
}

export function onConsentGranted() {
  posthog.set_config({ persistence: "localStorage+cookie" });
  posthog.startSessionRecording();
}
export function onConsentRevoked() {
  posthog.reset();
  posthog.set_config({ persistence: "memory" });
  posthog.stopSessionRecording();
}
```
The PostHog project key is a public, write-only key — fine in client code; the personal API key is secret and stays server-side.

### Opt-out link (UK statistics exemption)
```html
<p>We count visits with Umami, without cookies. <button id="analytics-optout">Don't count my visits</button></p>
<script>
  // Umami honours this localStorage flag (check current docs for the key name)
  document.getElementById("analytics-optout")?.addEventListener("click", () => {
    try { localStorage.setItem("umami.disabled", "1"); } catch {}
    alert("Done. This browser won't be counted.");
  });
</script>
```

### Minimal compliant consent banner (for when you do need consent)
```html
<div id="consent" role="dialog" aria-labelledby="consent-title" aria-describedby="consent-desc" hidden
     class="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-xl bg-slate-900 p-5 text-white shadow-xl">
  <h2 id="consent-title" class="font-semibold">Cookies</h2>
  <p id="consent-desc" class="mt-1 text-sm">We'd like to use analytics cookies and session replay to improve the site. Nothing is shared for advertising.
    <a href="/privacy#cookies" class="underline">Details</a></p>
  <div class="mt-4 flex gap-3">
    <button data-consent="reject" class="rounded-lg border border-white/40 px-4 py-2">Reject</button>
    <button data-consent="accept" class="rounded-lg bg-white px-4 py-2 text-slate-900">Accept</button>
  </div>
</div>
<script type="module">
  const KEY = "consent-v1";
  const el = document.getElementById("consent");
  let saved = null; try { saved = localStorage.getItem(KEY); } catch {}
  if (!saved) el.hidden = false;
  else if (saved === "accept") loadOptional();

  el.addEventListener("click", (e) => {
    const choice = e.target.closest("[data-consent]")?.dataset.consent;
    if (!choice) return;
    try { localStorage.setItem(KEY, choice); } catch {}
    el.hidden = true;
    if (choice === "accept") loadOptional();
  });

  function loadOptional() {
    // Load or upgrade non-essential tools ONLY here
    import("/js/analytics-consented.js").catch(() => {});
  }
  // Footer link "Cookie settings" should call: localStorage.removeItem(KEY); location.reload();
</script>
```
Rules the banner must meet: Reject as prominent as Accept; no "by continuing to browse you agree"; no pre-ticked boxes; withdrawal as easy as giving consent ("Cookie settings" link in the footer); record of consent kept (the stored choice + version). Storing the choice itself is strictly necessary.

For bigger needs, consent platforms (Cookiebot, Usercentrics, CookieYes, Klaro, Osano) handle Google Consent Mode v2 and records — they cost money and add JS weight.

## What to track
| Event | Properties | Why |
|---|---|---|
| `download_click` | `location`, `os` | Top of funnel for desktop apps |
| `checkout_start` | `plan` | Purchase intent |
| `purchase` | `plan`, `value` (server-side from webhook) | Revenue — don't trust client |
| `signup` | `method` (email/passkey/discord) | SaaS funnel |
| `cta_click` | `location` | Which section converts |
| `docs_search` | `query` (no personal data) | What users can't find |
| `outbound` | `url` | Steam/Store/Discord clicks |
Use **UTM tags** on links you post (Reddit, YouTube description, Discord) to see which channel works: `?utm_source=reddit&utm_medium=post&utm_campaign=launch`.

## Decision guide
| Situation | Do |
|---|---|
| Landing page + blog, want zero hassle | Umami Cloud Hobby or Plausible, no banner (UK, US; usually EU), opt-out link |
| SaaS with funnels | PostHog EU cloud, cookieless until consent |
| Selling ads/remarketing | GA4/pixels behind a proper consent banner (or don't) |
| Strong privacy brand (security tools, health, journaling or habit apps) | Self-hosted Umami/Plausible, publish exactly what you collect |
| Large EU audience | Consent for anything with cookies; legal check |

## Checklist
- [ ] Analytics tool picked; script loads with `defer`; doesn't hurt LCP/INP
- [ ] Privacy notice lists every tool, what it collects, retention, and the opt-out
- [ ] No non-essential cookies/storage before consent where consent is needed
- [ ] Banner (if needed): equal Accept/Reject, settings link in footer, consent versioned
- [ ] Key events tracked; purchases recorded server-side
- [ ] IP anonymisation / no raw IP storage; data region chosen (EU if possible)
- [ ] DPA (data processing agreement) accepted with the analytics vendor
- [ ] Your own visits excluded

## Quick reference
| Term | Meaning |
|---|---|
| PECR | UK rules on cookies and electronic marketing |
| DUAA | Data (Use and Access) Act 2025 — amended PECR in 2026 |
| ePrivacy Directive | EU cookie rule (Article 5(3)) |
| Strictly necessary | Needed for the service the user asked for (login, cart, consent choice) |
| Consent Mode v2 | Google's signals for ads/analytics consent state |
| DNT / GPC | Browser privacy signals; honour them as a courtesy (GPC has legal force in some US states) |

## Server-side events (purchases, activations)
Client events are blocked by ad blockers (often 20–40% of a technical, gaming audience — **unverified** figure) and can be faked. Record money events from the server.

Not run — check before use.
```ts
// lib/umami-server.ts — send an event to Umami from a webhook handler
export async function umamiEvent(name: string, data: Record<string, string | number>, url = "/checkout/success") {
  await fetch(`${process.env.UMAMI_HOST}/api/send`, {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 (server-event)" }, // Umami drops requests without a UA
    body: JSON.stringify({
      type: "event",
      payload: { website: process.env.UMAMI_WEBSITE_ID, hostname: "streakly.example", url, name, data },
    }),
  });
}
// in the payment webhook, after verifying the signature:
// await umamiEvent("purchase", { plan: "pro_lifetime", value: 29, currency: "GBP" });
```
PostHog's equivalent is `posthog-node` (`client.capture({ distinctId: "server", event: "purchase", properties: { … } })`). Do not send emails, names or licence keys as properties.

## Self-hosting Umami (privacy-brand option)
```yaml
# docker-compose.yml on a small VPS. Not run — check before use.
services:
  umami:
    image: ghcr.io/umami-software/umami:postgresql-latest
    environment:
      DATABASE_URL: postgresql://umami:${UMAMI_DB_PASSWORD}@db:5432/umami
      APP_SECRET: ${UMAMI_APP_SECRET}
    ports: ["127.0.0.1:3000:3000"]       # put Caddy in front for HTTPS
    depends_on: [db]
    restart: unless-stopped
  db:
    image: postgres:17-alpine
    environment: { POSTGRES_DB: umami, POSTGRES_USER: umami, POSTGRES_PASSWORD: "${UMAMI_DB_PASSWORD}" }
    volumes: ["umami-db:/var/lib/postgresql/data"]
    restart: unless-stopped
volumes: { umami-db: {} }
```
Change the default admin login on first start, back up the Postgres volume, and update monthly. Serve it at `stats.example.com`. Image tag names change between Umami majors — **check the Umami install docs**. See [[Deploying Backends Docker PaaS and VPS]].

## Honouring browser privacy signals
```ts
// Skip analytics entirely when the visitor asks not to be tracked
const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
const dnt = navigator.doNotTrack === "1";
let optedOut = false; try { optedOut = localStorage.getItem("umami.disabled") === "1"; } catch {}
if (!gpc && !dnt && !optedOut) {
  const s = document.createElement("script");
  s.defer = true; s.src = "https://stats.example.com/script.js";
  s.dataset.websiteId = "YOUR_UMAMI_WEBSITE_ID";
  document.head.append(s);
}
```
GPC has legal force under some US state laws (California's CCPA regulations) for "sale/sharing" — you are not selling data, but honouring it is cheap goodwill.

## Prerendering and analytics
Pages prerendered by Speculation Rules or `<ClientRouter />` prefetch can count a view the visitor never saw. Modern Umami/Plausible scripts wait for `document.prerendering` to end; for your own beacons:
```ts
const whenVisible = (fn: () => void) =>
  (document as Document & { prerendering?: boolean }).prerendering
    ? document.addEventListener("prerenderingchange", fn, { once: true })
    : fn();
whenVisible(() => window.umami?.track("pricing_view"));
```

## Privacy notice section (template)
```markdown
## Analytics
We use Umami, hosted by us in the EU, to count page views and a few clicks (for example "Download" and "Buy").
- It does not use cookies or store anything on your device.
- It does not collect your IP address in a form that identifies you, and it never builds a profile of you.
- Data is kept for 12 months, then deleted.
- To stop being counted in this browser, use the "Don't count my visits" button on this page. We also honour Do Not Track and Global Privacy Control.
Lawful basis (UK/EU GDPR): legitimate interests in understanding how our site is used.
```
Keep it true: if you add PostHog, replay or a pixel later, update this text the same day.

## Funnel from page view to paying user
| Step | Measured where | Event |
|---|---|---|
| Visit landing page | Site analytics | pageview `/` with UTM |
| Click Download | Site analytics | `download_click {os, arch}` |
| Install and first launch | App telemetry (opt-in) | `first_launch` |
| Start trial / use Pro feature | App telemetry | `pro_feature_used` |
| Purchase | Payment webhook → server event | `purchase {plan, value}` |

Site analytics and app telemetry are separate systems; join them only in aggregate (week by week, by campaign), not per person, unless you have consent. See [[Analytics and Metrics for a Paid Desktop App]].

## Worked example
**Goal:** analytics for the website of Streakly, an example habit-tracker app whose pitch is "your habits stay private", that match that promise: no cookies, no banner, no third parties, real conversion numbers.

Not run — check before use.

**Step 1 — choose.** Self-hosted Umami at `stats.streakly.example` (or Umami Cloud in the EU or US region if you do not want to run a VPS). No PostHog, no session replay, no pixels — for a privacy-first product the story "we cannot see you" is worth more than heatmaps.

**Step 2 — load it respectfully** with the GPC/DNT/opt-out loader above, in the Astro base layout, after the main content (`defer`). Add `stats.streakly.example` to the CSP `script-src` and `connect-src`.

**Step 3 — events in HTML, no extra JS.**
```astro
<a href={appStoreUrl} data-umami-event="store_click" data-umami-event-location="hero" data-umami-event-store="app_store">Download on the App Store</a>
<a href={checkoutUrl} data-umami-event="checkout_start" data-umami-event-plan="pro_yearly">Get Pro — $19.99/year</a>
```

**Step 4 — purchases from the webhook** using `umamiEvent("purchase", …)` after signature verification ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).

**Step 5 — campaign links.** Every link you post carries UTMs: Reddit launch `?utm_source=reddit&utm_medium=post&utm_campaign=v2-launch`, YouTube review `?utm_source=youtube&utm_medium=video&utm_campaign=reviewer-name`. Umami shows them under UTM.

**Step 6 — the opt-out and notice.** Put the template above on `/privacy#analytics` with the opt-out button, and link "Privacy" in the footer of every page. Under UK PECR as amended (2026-02-05) a cookieless first-party setup with information and an opt-out needs no banner; for the EU it is the widely used no-banner configuration (check country guidance if EU traffic is large); for US visitors the privacy notice covers it.

**Step 7 — weekly review.** Conversion = `purchase` ÷ unique visitors; store-click rate = `store_click` ÷ visitors on `/`. Compare by UTM source. Change one thing on the page at a time.

**Step 8 — retention.** Set Umami to delete data older than 12 months (or run a monthly SQL delete) so the notice stays true.

## Pitfalls
- **Proxying analytics through your own domain to dodge ad blockers** without saying so — legal grey area and a trust problem for a privacy brand. If you proxy, disclose it.
- **Counting prerendered page views** — check `document.prerendering` for custom beacons.
- **Event properties containing licence keys or emails** — that is personal data in your analytics; use opaque ids.
- **Loading GA4 or pixels before the banner choice.** The most common violation.
- **"Accept" button big and green, "Manage settings" tiny and grey** — regulators call this a dark pattern.
- **Assuming the UK exemption covers any analytics vendor** — not if they reuse data for their own purposes.
- **Session replay recording form fields** — mask inputs, or don't run replay on account pages.
- **Tracking personal data in event properties** (emails, licence keys). Use internal ids.
- **Ad blockers** block many analytics scripts; proxy via your own domain only if the vendor supports it and your privacy notice says so.

## FAQ
**Do I need a cookie banner for Umami or Plausible in the UK?** Usually no: they are cookieless, and since 2026-02-05 even statistics cookies can be exempt with clear information and an opt-out. You still need a privacy notice.

**Is Google Analytics 4 ever OK without consent in the UK?** Only if configured strictly for your own statistics with Google not reusing the data — hard to guarantee. Assume consent is needed in the UK and EU (and an opt-out plus GPC handling in US states if ad features are on); for an app-selling site a cookieless tool is simpler.

**How do I exclude my own visits?** Use the opt-out button in your own browsers, or a filter by hostname/IP in self-hosted setups.

**How accurate are cookieless unique-visitor counts?** Approximate: they use a daily rotating hash, so a returning visitor tomorrow counts as new. Good for trends and conversion rates, not exact people counts.

**Where should conversion tracking live?** Clicks in site analytics, money in the payment provider and webhook events. The payment dashboard is the source of truth for revenue.

**Do A/B tests need consent?** If they store an identifier on the device, generally yes in the EU; under the UK statistics/functionality exemptions it depends on purpose. A server-side split by URL (two landing variants linked from different campaigns) avoids the question.

**What about Steam or Microsoft Store traffic?** Measure outbound clicks with an `outbound` event and use the store's own UTM-like campaign links (Steam UTM analytics) to close the loop ([[Where to Sell Desktop Software]]).

**Does honouring DNT matter legally?** Not in the UK/EU, but it costs nothing and fits a privacy brand. GPC has legal weight in some US states.

## What great looks like
- [ ] **A written tracking plan** (below) lists every event, its properties, why it exists and who looks at it; nothing is tracked "just in case".
- [ ] **Events are typed in code** so a typo cannot create a new event name, and properties never contain personal data.
- [ ] **Money events come from the server** (webhooks), clicks from the browser; the payment provider remains the revenue source of truth.
- [ ] **The privacy notice matches reality** — every tool, what it collects, where, how long, and how to opt out — and is updated in the same pull request as any tracking change.
- [ ] **Consent (where needed) is real**: nothing non-essential loads before a choice, Reject is as easy as Accept, the choice is stored with a version and can be changed from the footer.
- [ ] **Browser privacy signals are honoured** (GPC at minimum; DNT as a courtesy).
- [ ] **Analytics never hurts performance**: script under ~5 KB, `defer`, no layout shift, no long tasks.
- [ ] **Someone reviews a short dashboard weekly** (visitors by source, key conversion rates, top pages, failed searches) and acts on one thing.

## A tracking plan template
| Event | Fired when | Properties (no personal data) | Question it answers | Owner |
|---|---|---|---|---|
| `cta_click` | Primary CTA clicked | `location` (hero/pricing/footer), `variant` | Which section converts? | Marketing |
| `signup_start` | Sign-up form opened | `method` | Is the form scaring people off? | Product |
| `signup_complete` | Account created (server) | `method`, `plan` | Funnel completion | Product |
| `checkout_start` | Checkout opened | `plan`, `billing` | Purchase intent | Revenue |
| `purchase` | Webhook verified (server) | `plan`, `value`, `currency` | Revenue by source | Revenue |
| `docs_search_no_results` | Docs search returns 0 hits | `query` (trimmed, max 60 chars) | What docs are missing? | Docs |
| `error_shown` | User-facing error rendered | `code` | Which errors hurt users most? | Engineering |

Naming rules: `object_action` in snake_case, past-tense meaning, at most ~20 events for a small product, properties as low-cardinality enums wherever possible.

## Typed tracking wrapper
Not run — check before use.
```ts
// lib/track.ts — one place for all client events; swap vendors without touching components
type Events = {
  cta_click: { location: "hero" | "pricing" | "footer"; variant?: string };
  checkout_start: { plan: "pro_monthly" | "pro_yearly" | "lifetime" };
  signup_start: { method: "email" | "passkey" | "google" | "discord" };
  docs_search_no_results: { query: string };
  error_shown: { code: string };
};

declare global { interface Window { umami?: { track: (name: string, data?: object) => void } } }

export function track<K extends keyof Events>(name: K, props: Events[K]) {
  try {
    if (navigator.globalPrivacyControl || localStorage.getItem("analytics-opt-out") === "1") return;
    const safe = Object.fromEntries(Object.entries(props).map(([k, v]) => [k, typeof v === "string" ? v.slice(0, 60) : v]));
    window.umami?.track(name, safe);        // or posthog.capture(name, safe)
  } catch { /* analytics must never break the page */ }
}
// track("cta_click", { location: "hero" });          ✓
// track("cta_clik", { location: "hero" });           ✗ compile error
```

## Page views in client-routed apps
Single-page navigation does not reload the page, so some tools miss page views.
- **Umami** and **Plausible** scripts track History API changes automatically.
- **PostHog**: set `capture_pageview: "history_change"` (newer SDKs) or capture `$pageview` on route change yourself.
- **Next.js App Router**: if a vendor needs manual page views, use a small client component with `usePathname()` + `useSearchParams()` inside `<Suspense>` and send one event per change.
- **Astro view transitions / `<ClientRouter />`**: listen for `astro:page-load` to send a page view after each client-side navigation.
- Never send full URLs with query strings that may contain emails, tokens or search terms with personal data; strip or allow-list parameters (`utm_*`, `ref`).

## Google Consent Mode v2 (only if you use Google tags)
If a site uses GA4 or Google Ads in the UK/EEA, Google expects consent signals. Set defaults to denied **before** any Google tag loads, then update after the user's choice.

Not run — check before use.
```html
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){ dataLayer.push(arguments); }
  gtag("consent", "default", {
    ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
    analytics_storage: "denied", functionality_storage: "granted", security_storage: "granted",
    wait_for_update: 500,
  });
</script>
<!-- then the gtag.js loader -->
<script>
  // Call after the banner choice (and on later visits from the stored choice)
  function applyConsent({ analytics, ads }) {
    gtag("consent", "update", {
      analytics_storage: analytics ? "granted" : "denied",
      ad_storage: ads ? "granted" : "denied",
      ad_user_data: ads ? "granted" : "denied",
      ad_personalization: ads ? "granted" : "denied",
    });
  }
</script>
```
"Advanced" consent mode still sends cookieless pings before consent; whether that is acceptable is a legal judgement per market — "basic" mode (no tags until consent) is the conservative choice in the EU. For most small product sites, a cookieless analytics tool avoids all of this.

## Storing the consent choice
```ts
// lib/consent.ts — versioned so a policy change re-asks. Not run — check before use.
type Consent = { v: 3; analytics: boolean; marketing: boolean; at: string };
const KEY = "consent";
export function readConsent(): Consent | null {
  try { const c = JSON.parse(localStorage.getItem(KEY) ?? "null"); return c?.v === 3 ? c : null; } catch { return null; }
}
export function saveConsent(c: Omit<Consent, "v" | "at">) {
  const full: Consent = { v: 3, ...c, at: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify(full));
  document.dispatchEvent(new CustomEvent("consent-change", { detail: full }));
  return full;
}
```
Storing the consent choice itself is strictly necessary and needs no consent. If you must prove consent (larger sites), also log the choice server-side with a random id, timestamp and banner version — no IP or user identity.

## A weekly dashboard that fits on one screen
| Metric | Definition | Watch for |
|---|---|---|
| Visitors by source | Unique visitors grouped by `utm_source` / referrer | Which channel to invest in |
| CTA rate | `cta_click` ÷ visitors on landing pages | Copy/hero changes |
| Checkout start rate | `checkout_start` ÷ visitors on `/pricing` | Price/plan clarity |
| Checkout completion | `purchase` ÷ `checkout_start` | Payment friction, tax surprises |
| Sign-up completion (SaaS) | `signup_complete` ÷ `signup_start` | Form friction |
| Top failed docs searches | `docs_search_no_results` by query | Pages to write |
| Core Web Vitals p75 | From the vitals beacon | Regressions ([[Web Performance and Core Web Vitals]]) |

## Second worked example: an indie game's website → Steam funnel
**Goal:** the website for an example indie roguelike in development: drive Steam wishlists, demo downloads, newsletter sign-ups and Discord joins, and know which posts and creators send people who actually wishlist. Steam and launch strategy: [[Steam Tools Build Guide]] and [[Building an Audience Before Launch]].

Not run — check before use.

**Step 1 — what can be measured where.**
| Step | Measured by |
|---|---|
| Visit from a TikTok, Reddit post or creator video | Site analytics (UTM on every link) |
| Click "Wishlist on Steam" | Site analytics `outbound` / `cta_click` |
| Actually wishlists | Steam's UTM analytics (Steamworks → UTM Analytics) for links that carry UTM parameters to the store page |
| Plays the demo | Steam demo stats; in-game opt-in telemetry |
| Joins Discord / newsletter | Invite link with a unique code per source; newsletter tool's source field |

**Step 2 — link structure.** Website buttons link to the Steam store with the same UTMs the visitor arrived with, so Steam's UTM report attributes wishlists to the original campaign:
```ts
// Carry utm_* from the landing URL onto the Steam link (no personal data involved)
const params = new URLSearchParams(location.search);
const steam = new URL("https://store.steampowered.com/app/YOUR_APP_ID/");
for (const [k, v] of params) if (k.startsWith("utm_")) steam.searchParams.set(k, v.slice(0, 60));
document.querySelectorAll<HTMLAnchorElement>("a[data-steam]").forEach((a) => (a.href = steam.href));
```

**Step 3 — tool choice.** Cookieless Umami or Plausible: gaming audiences use ad blockers heavily, so treat site numbers as a lower bound and rely on Steam's own reports for wishlists. No pixels unless you run paid ads, and then only behind consent.

**Step 4 — per-creator codes.** Each creator gets a short link (`/go/creator-name` → 302 to the landing page with `utm_source=youtube&utm_campaign=creator-name`) so their audience's wishlists show up separately in Steam's UTM report.

**Step 5 — newsletter.** Double opt-in, a separate unticked box for marketing, and the source stored with the subscription. Under UK PECR and EU rules, marketing email needs consent; CAN-SPAM in the US needs an unsubscribe in every email.

**Step 6 — read the funnel monthly.** Visits → wishlist clicks → Steam-reported wishlists by campaign. Cut channels with clicks but no wishlists; double down where creators convert.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| Adding GA4 + Meta Pixel to every site by default | Cookieless first-party analytics unless ads require more |
| Loading tags before the consent choice | Default denied / no tags until choice |
| "Accept all" prominent, "Reject" hidden in settings | Equal prominence |
| Tracking emails, names or licence keys in event properties | Opaque ids, enums, trimmed strings |
| Revenue from client-side `purchase` events | Server-side from verified webhooks |
| Sending full URLs with sensitive query strings | Strip or allow-list parameters |
| 80 events nobody reads | A tracking plan with ~10–20 events tied to questions |
| Proxying analytics to dodge ad blockers without telling users | Disclose it in the privacy notice, or do not proxy |
| Assuming a cookieless tool means "no privacy notice" | A notice is still needed |
| Session replay on account and checkout pages | Do not record them, or mask all inputs |

## More FAQ
**Does a server-log based approach (no client script) count as analytics?** Yes, and it avoids ad-blocker gaps and device storage entirely. Hosts like Cloudflare and Netlify offer log-based analytics; you still need a privacy notice, and IP addresses in logs are personal data under UK/EU GDPR (keep short retention).

**How long should analytics data be kept?** Long enough to compare seasons — 12–25 months is common for aggregate data. Raw event data with any identifiers should be shorter. State the period in the notice and enforce it.

**Is fingerprinting a way around consent?** No. Regulators treat fingerprinting as "access to information on the device" needing consent in the EU/UK, and it breaks user trust everywhere.

**Can analytics run inside a desktop app's embedded web view?** Treat it as app telemetry: opt-in, documented, and sent to your own endpoint ([[Analytics and Metrics for a Paid Desktop App]]).

**What should a Discord bot or Roblox game track?** Command or feature usage counts and errors, aggregated, with no message content — see [[Discord Bot Monetisation and Growth]] and the Roblox analytics notes in [[Roblox Development MOC]].

## Unverified / changes fast
- Umami `/api/send` payload shape and UA requirement: as in Umami v2 docs; **unverified** for the current major.
- Umami Docker image tags: **unverified**.
- Ad-blocker share for gaming/technical audiences: **unverified** estimate.
- Exact DUAA statistics-exemption conditions and the ICO's final guidance wording: **unverified** — read the ICO guidance on storage and access technologies before relying on it.
- Plausible and Fathom prices: **unverified**.
- Umami Cloud Hobby limits (100,000 events, 1 site) from the 2026-09 pricing page via a secondary source: **unverified**.
- Whether session replay can ever fit the UK statistics exemption: **unverified**; assume consent.
- EU ePrivacy Regulation remains unadopted (**unverified** status 2026-11).
- PostHog `capture_pageview: "history_change"` option name: **unverified** for the current SDK.
- Google Consent Mode v2 parameter names and "basic vs advanced" behaviour: from Google's docs as remembered, **unverified** 2026-12-01.
- Steamworks UTM Analytics availability and report fields: **unverified**.
- `navigator.globalPrivacyControl` property support: Firefox, Brave and some extensions; not Chrome by default (**unverified** 2026-12-01).

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — Plausible and Umami are open source; read their trackers.
- [[Platform Policies and Guidelines Directory]] — ICO, EDPB and platform privacy rules.
- [[Template - Astro Marketing Site]] — starter with the analytics loader and privacy page.
- [[Analytics and Metrics for a Paid Desktop App]] — the app-side half of the funnel.
- [[GDPR and Data Protection for Small Apps]] — lawful basis, retention and records.
- ICO storage and access technologies guidance: https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/ — UK cookie rules.
- Umami docs: https://umami.is/docs — install, events, API.
- Global Privacy Control: https://globalprivacycontrol.org — the signal and its legal status.
- [[Steam Tools Build Guide]] and [[Building an Audience Before Launch]] — the game-side context for the Steam funnel example.
- [[Discord Bot Monetisation and Growth]] — measuring growth for a bot without tracking message content.

## Sources
- https://umami.is/docs — server-side `/api/send` (from memory, **unverified** 2026-11-28)
- https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/02/statement-on-the-commencement-of-the-data-use-and-access-act-duaa — commencement (checked 2026-11)
- https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/one-year-on-marking-the-12-month-commencement-of-the-data-use-and-access-act/ — fully commenced 2026-06-19 (checked 2026-11)
- https://www.stevens-bolton.com/insights/102mqbh/the-duaa-cookies-what-is-changing-and-what-you-need-to-know/ — cookie changes from 2026-02-05, statistics exemption (checked 2026-11)
- https://marketinglaw.osborneclarke.com/advertising-regulation/new-exceptions-explained-in-ico-final-guidance-on-storage-and-access-technologies-could-online-advertising-be-next/ — limits on third-party analytics (checked 2026-11)
- https://umami.is/pricing — Hobby/Pro plans (checked 2026-11 via secondary source)
- https://posthog.com/pricing — 1M events free (checked 2026-11)
- https://plausible.io/docs — script and events
- https://developers.google.com/tag-platform/security/guides/consent — Consent Mode v2 parameters (checked from memory 2026-12-01, **unverified**)
- https://partner.steamgames.com/doc/marketing/utm_analytics — Steam UTM analytics (checked from memory, **unverified**)
- https://globalprivacycontrol.org — GPC signal (checked from memory)

## Related
- [[Web Development MOC]] · [[GDPR and Data Protection for Small Apps]] · [[Analytics and Metrics for a Paid Desktop App]]
- [[Analytics Crash Reporting and Experiments]] · [[Landing Pages That Sell an App]] · [[Legal and Ops for Indie Software]] · [[Dark Patterns and Ethical Monetization]]
