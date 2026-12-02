---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, landing-page, conversion, copywriting, selling]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "How to build (not just plan) a landing page that sells a desktop app, game or tool: section order, copy formulas, hero video specs, an OS-aware download button, a pricing table component, trust signals for signed Windows installers, and what to measure."
use-when: ["building the website for an app, tool or game", "writing the hero, features, pricing and FAQ copy", "adding a download button that picks the right installer", "making a pricing table with monthly/yearly or one-time prices", "improving a landing page that gets visits but no downloads"]
stack: [astro, html, tailwindcss, react]
level: beginner
verified: 2026-11-28
---

# Landing Pages That Sell an App

> [!summary] TL;DR
> - One page, one goal: **Download** (free app) or **Buy** (paid). Every section either explains the outcome, removes a fear, or repeats the button.
> - Order: **Hero (outcome + demo + CTA) → trust strip → problem → 3–5 features with clips → proof → pricing → FAQ → final CTA → footer**. The section-by-section copy template is in [[Marketing a PC Utility]].
> - The hero demo is a **5–10 s muted looping video under ~3 MB** with a poster image (the poster is your LCP).
> - Under the download button state **OS, size, version, "signed installer", "no account needed"**. Link SHA-256 hashes and a VirusTotal report for Windows tools.
> - Build it in **Astro** (static, near-zero JS), track `download_click` and `checkout_start`, and fix the biggest drop-off first.

## Use this note when
- You are turning a landing-page plan into a real page.
- A page converts poorly and you need a checklist of what to fix.
- You need components: download button, pricing table, FAQ, feature row.

Read instead: [[Marketing a PC Utility]] for the copy template, demo assets and launch calendar; [[Where to Sell Desktop Software]] for checkout/merchant-of-record choice; [[Pricing Models for Desktop Utilities]] and [[Free vs Pro Feature Splits]] for what to charge; [[Web and SaaS UI References]] for visual inspiration.

## Anatomy and purpose

| Section | Job | Build notes |
|---|---|---|
| **Nav** | Logo, 3–4 links, one CTA button | Sticky but slim; mobile disclosure menu |
| **Hero** | Outcome headline, one-line how, CTA, demo | `<h1>` ≤ 10 words; video with poster; CTA visible without scrolling on a phone |
| **Trust strip** | Remove fear fast | "Signed by …", store badges, hardware/platform logos (only with permission/trademark rules), "No telemetry by default" |
| **Problem** | Name the pain in their words | 2–3 sentences, maybe a before/after still |
| **Features** | 3–5 rows: benefit title, one sentence, 3 s clip | Alternate image left/right on desktop; stack on mobile |
| **How it works / safety** | Answer the number-one objection (e.g. "is it safe with games?", "where is my data?") | Honest, specific; link to a docs page |
| **Social proof** | Quotes, ratings, counts | Real people with permission; no invented numbers |
| **Pricing** | Free vs Pro, price, refund policy | Table with one highlighted plan |
| **FAQ** | Objections | `<details>` accordions; also good for SEO |
| **Final CTA** | Catch scrollers | Repeat headline + button |
| **Footer** | Legal + contact | Privacy, terms/EULA, refunds, company name/address, press kit, changelog |

## Copy formulas
- **Headline** = outcome for the user, not the feature: "Every app on the right speakers, automatically." not "Advanced audio endpoint manager".
- **Subhead** = how + who: "Per-app audio devices that switch when you open Discord, a game or Spotify. Any headset or speakers."
- **CTA** = verb + what they get: "Download free for Windows", "Get Pro – $5.99 once". Avoid "Submit", "Learn more" as the main button.
- **Feature title** = benefit; **body** = mechanism: "Never open the sound menu again — AudioTray detects the app and switches the output."
- **Microcopy under CTA**: "Windows 10/11 · 6 MB · v1.4.2 · Signed installer · No account".
- Write at a reading age of about 12; short sentences; British or American spelling consistently.
- Every claim true for your implementation, especially safety claims (anti-cheat, privacy).

## Hero media spec
| Asset | Spec |
|---|---|
| Loop video | 5–10 s, muted, 1280×720 or 1920×1080, H.264 MP4 + AV1/VP9 WebM, ≤ 3 MB |
| Poster | AVIF/WebP still of the best frame, ≤ 150 KB, same aspect ratio |
| Screenshot | Real UI at 1× and 2×, consistent window chrome, dark/light matching the page |
| OG image | 1200×630 (see [[SEO and Metadata]]) |

Not run — check before use.

```html
<video class="aspect-video w-full rounded-xl shadow-2xl"
  autoplay muted loop playsinline preload="metadata"
  poster="/img/hero-poster.avif" width="1280" height="720"
  aria-label="A user opens Discord and AudioTray moves its sound to the headset, shown by an on-screen device label">
  <source src="/video/hero.av1.webm" type='video/webm; codecs="av01.0.05M.08"'>
  <source src="/video/hero.h264.mp4" type="video/mp4">
</video>
```
Respect reduced motion: pause the video when `prefers-reduced-motion: reduce` and show a play button (autoplay content over 5 s needs a pause control under WCAG 2.2.2).

```js
// Pause autoplay videos for reduced-motion users
if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll("video[autoplay]").forEach((v) => { v.removeAttribute("autoplay"); v.pause(); v.controls = true; });
}
```

## Component: OS-aware download button (Astro)

```astro
---
// src/components/DownloadButton.astro
interface Props { version: string; sizeMb: number }
const { version, sizeMb } = Astro.props;
const winUrl = `/downloads/AudioTray-Setup-${version}.exe`;
---
<div class="download" data-version={version}>
  <a id="dl-primary" href={winUrl} class="btn-primary text-lg" data-os="windows"
     data-event="download_click">
    Download free for Windows
  </a>
  <p class="mt-2 text-sm opacity-80">
    Windows 10/11 (x64) · {sizeMb} MB · v{version} · Signed installer · No account needed
  </p>
  <p class="text-sm">
    <a href="/download#all">Other versions</a> ·
    <a href="/download#verify">SHA-256 &amp; VirusTotal</a> ·
    <code>winget install YourPublisher.AudioTray</code>
  </p>
  <p id="dl-other-os" class="mt-2 hidden text-sm">
    AudioTray is a Windows app. <a href="/notify">Email me if a Mac version ships</a>.
  </p>
</div>

<script>
  // Progressive enhancement: the link already works without JS
  const ua = navigator.userAgent;
  const isWindows = /Windows/i.test(ua);
  const isMobile = /Android|iPhone|iPad/i.test(ua);
  if (!isWindows) {
    document.getElementById("dl-other-os")?.classList.remove("hidden");
    const btn = document.getElementById("dl-primary");
    if (btn && isMobile) {
      btn.textContent = "Send me the download link";
      btn.setAttribute("href", "/remind");   // most visitors from Reddit/TikTok are on phones
    }
  }
</script>
```
Notes:
- **Phones are often the biggest traffic source** for gaming tools (Reddit, TikTok, Discord). Offer "email me the link" or a QR code instead of a dead download.
- Host big installers on R2/S3/GitHub Releases, not your site host (see [[File Storage and CDNs]]).
- Keep a stable `/download/latest` redirect that your app, README and videos can link to forever.

## Component: pricing table (Astro + a small React island for the toggle, or pure HTML)

```astro
---
// src/components/Pricing.astro
const plans = [
  { name: "Free", price: "$0", note: "forever", cta: "Download free", href: "/download", features: ["Quick device switcher", "2 per-app rules", "1 hotkey"], highlight: false },
  { name: "Pro", price: "$5.99", note: "one-time · 3 PCs", cta: "Get Pro", href: "/buy", features: ["Unlimited per-app rules", "Per-device volume memory", "Unlimited hotkeys", "Work / gaming profiles", "Priority support"], highlight: true },
];
---
<section id="pricing" aria-labelledby="pricing-title" class="mx-auto max-w-4xl px-4 py-20">
  <h2 id="pricing-title" class="text-center text-3xl font-bold">Simple pricing</h2>
  <div class="mt-10 grid gap-6 md:grid-cols-2">
    {plans.map((p) => (
      <article class:list={["rounded-2xl border p-8", p.highlight && "border-brand-500 ring-2 ring-brand-500"]}>
        {p.highlight && <p class="mb-2 text-sm font-semibold text-brand-500">Most popular</p>}
        <h3 class="text-xl font-semibold">{p.name}</h3>
        <p class="mt-4"><span class="text-4xl font-bold">{p.price}</span> <span class="opacity-70">{p.note}</span></p>
        <ul class="mt-6 space-y-2">
          {p.features.map((f) => <li class="flex gap-2"><span aria-hidden="true">✓</span>{f}</li>)}
        </ul>
        <a href={p.href} class:list={["mt-8 block text-center", p.highlight ? "btn-primary" : "btn-secondary"]}
           data-event={p.highlight ? "checkout_start" : "download_click"}>{p.cta}</a>
      </article>
    ))}
  </div>
  <p class="mt-6 text-center text-sm opacity-80">30-day refund, no questions asked. Prices include VAT where applicable; US sales tax is added at checkout where required.</p>
</section>
```
Pricing rules that help:
- Show the **total price** the buyer pays: UK/EU consumers expect VAT-inclusive prices; US buyers usually see sales tax added at checkout — see [[VAT and Sales Tax for Software Sellers]].
- Highlight one plan; for subscriptions show yearly as "2 months free", not a confusing per-month-billed-yearly figure.
- Put the refund policy right under the buttons.

## Component: FAQ (no JS)
```astro
---
const faqs = [
  { q: "Is it safe with games and anti-cheat?", a: "It switches devices through the same Windows audio APIs the Sound settings use. It never reads or injects into game processes." },
  { q: "Does it lower FPS?", a: "No. It only reacts when the foreground app changes and uses almost no CPU." },
  { q: "Can I move my licence to a new PC?", a: "Yes. Deactivate in the app or from your account page." },
];
---
<section aria-labelledby="faq-title" class="mx-auto max-w-3xl px-4 py-16">
  <h2 id="faq-title" class="text-3xl font-bold">FAQ</h2>
  {faqs.map((f) => (
    <details name="faq" class="border-b py-4">
      <summary class="cursor-pointer text-lg font-medium">{f.q}</summary>
      <p class="mt-2">{f.a}</p>
    </details>
  ))}
</section>
```

## Trust signals for downloadable software
| Signal | How |
|---|---|
| Signed installer | Azure Artifact Signing or OV cert; say "Signed by Your Name Ltd" — see [[Code Signing and SmartScreen]] |
| SmartScreen honesty | On the download page: "New releases can show a SmartScreen notice for a few days — here's what it looks like and why" with a screenshot |
| Hashes | SHA-256 for each file on `/download#verify` |
| VirusTotal | Link the report for each release (expect a few false positives on new tools; explain) |
| Store listings | Microsoft Store, Steam, winget badges |
| Privacy | "No account. No telemetry by default." — only if true; link the privacy policy |
| Alive | "Last updated" + changelog link |
| Real human | Your name/company, contact email, Discord |

## Measure
| Event | Fired when |
|---|---|
| `page_view` | Automatic |
| `cta_click` (with `location`: hero/pricing/footer) | Any CTA clicked |
| `download_click` | Download link clicked |
| `checkout_start` | Buy button clicked |
| `purchase` | From the payment provider webhook (server side) |
| `video_play` | Hero video played (if click-to-play) |

Conversion to watch: **visit → download_click** (good free tools: often 10–30% on targeted traffic, **unverified** benchmark) and **download → first run** (needs in-app telemetry with consent, see [[Analytics and Metrics for a Paid Desktop App]]). Set up events in [[Web Analytics, Privacy and Cookie Consent]].

## Decision guide
| Situation | Do |
|---|---|
| Free app, upsell later | Primary CTA = Download free; Pro mentioned in pricing |
| Paid only, trial in app | Primary CTA = "Try free for 14 days" (download); secondary "Buy" |
| Game | Primary CTA = Steam wishlist button (embed widget) + trailer first |
| SaaS | Primary CTA = "Start free" → sign-up; show product UI, not stock photos |
| Very little proof yet | Show the product working (video) and your changelog; skip fake logos |

## Checklist
- [ ] Headline says the outcome; subhead says how/who
- [ ] CTA visible above the fold on a 390 px wide phone
- [ ] Hero video ≤ 3 MB with poster; reduced-motion handled
- [ ] Download microcopy: OS, size, version, signed, no account
- [ ] Mobile visitors get a useful action (email link/QR)
- [ ] Prices tax-correct per region (VAT-inclusive for UK/EU) with refund policy nearby
- [ ] FAQ covers safety, performance, licence moves, refunds
- [ ] Hashes + signing info on the download page
- [ ] Privacy, terms, refunds, contact and company details in footer
- [ ] OG image, title, description set
- [ ] Events tracked; Core Web Vitals pass

## Quick reference
| Element | Target |
|---|---|
| Headline | ≤ 10 words |
| Hero video | 5–10 s, ≤ 3 MB |
| Features | 3–5 |
| FAQ | 5–10 questions |
| Page weight | < 1 MB first load (excluding video) |
| CTAs | Same action repeated 3× (hero, pricing, footer) |

## Wiring the Buy button (merchant of record overlay)
Lemon Squeezy is closing (no new stores from 2026-11-16, no payments after 2027-03-31 — [[Where to Sell Desktop Software]]). For a new site, Paddle or Polar are the usual merchant-of-record picks; both offer an overlay checkout launched from a plain button.

Not run — check before use.
```astro
<button class="btn-primary" data-paddle-price="pri_YOUR_PRICE_ID" data-umami-event="checkout_start" data-umami-event-plan="pro">
  Get Pro — <span data-price-for="pri_YOUR_PRICE_ID">$29</span> once
</button>

<script>
  // Paddle.js v2 (Paddle Billing). Client-side token is public by design; set it per environment.
  import { initializePaddle } from "@paddle/paddle-js";
  const paddle = await initializePaddle({
    environment: import.meta.env.PUBLIC_PADDLE_ENV === "sandbox" ? "sandbox" : "production",
    token: import.meta.env.PUBLIC_PADDLE_CLIENT_TOKEN,
  });

  // Show the visitor's local, tax-inclusive price (falls back to the base-currency text in the HTML)
  const ids = [...document.querySelectorAll<HTMLElement>("[data-price-for]")].map((el) => el.dataset.priceFor!);
  paddle?.PricePreview({ items: ids.map((priceId) => ({ priceId, quantity: 1 })) }).then((res) => {
    for (const li of res.data.details.lineItems) {
      const el = document.querySelector(`[data-price-for="${li.price.id}"]`);
      if (el) el.textContent = li.formattedTotals.total;
    }
  }).catch(() => {});

  document.querySelectorAll<HTMLButtonElement>("[data-paddle-price]").forEach((b) =>
    b.addEventListener("click", () => paddle?.Checkout.open({ items: [{ priceId: b.dataset.paddlePrice!, quantity: 1 }] })),
  );
</script>
```
- The licence is issued by your verified webhook, not by the browser ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).
- Add the provider's domains to the CSP (`script-src`, `frame-src`, `connect-src`) or the overlay silently fails.
- Keep the plain `$29` (or your base currency) in HTML so the price shows with JS blocked; local currency is an enhancement ([[Localising the Store Page and Pricing]]).
- Paddle.js method names (`initializePaddle`, `PricePreview`, `Checkout.open`) are from its v2 docs — **unverified** against the current SDK.

## "Email me the link" for phone visitors
Most traffic from TikTok, Reddit and Discord arrives on phones, but the app is for Windows. Capture intent instead of losing it.
```ts
// src/actions/index.ts (Astro Action) — sends one email, stores nothing else. Not run — check before use.
remindDownload: defineAction({
  accept: "form",
  input: z.object({ email: z.email(), website: z.string().max(0).optional() }),
  handler: async ({ email, website }, ctx) => {
    if (website) return { ok: true };                       // honeypot
    const ip = ctx.request.headers.get("cf-connecting-ip") ?? "unknown";
    if (!(await rateLimit(`remind:${ip}`, { limit: 3, windowSec: 3600 }))) return { ok: true };
    await sendEmail(email, "Your AudioTray download link", "Open this on your PC: https://audiotray.example/download");
    return { ok: true };
  },
}),
```
This is a transactional email the user asked for, not marketing — do not add them to a newsletter unless they tick a separate, unticked box (UK PECR and EU ePrivacy rules; in the US, CAN-SPAM still requires an unsubscribe link on marketing email).

## Security-product landing page: extra sections
A security product (2FA authenticator, file encryptor, password manager) sells trust, so it needs sections a utility does not:

| Section | Content |
|---|---|
| **How your data is protected** | Plain-English diagram, e.g. passphrase → key derivation (Argon2id) → AES-256-GCM data on your device; "we never see your passphrase" |
| **Where your data lives** | Local by default; optional sync and where the server is (e.g. EU, UK or US region) |
| **Audits and openness** | Audit report link with date, open-source components, bug bounty or `security.txt` |
| **Import from** | Names of the tools people switch from (e.g. Google Authenticator export, KeePass or browser CSV) — the switching cost is the biggest objection |
| **What happens if you lose the passphrase** | Honest: "We can't recover it. Here's how the recovery kit works." |
| **What happens if we go away** | Export formats, offline use forever for paid licences |
See [[Selling a Security App]].

## Testing changes without dark patterns
- Change **one** thing at a time (headline, hero media, CTA copy) and compare two-week periods by traffic source, or run a server-side split by linking two campaign URLs to two variants.
- Small sites rarely reach statistical significance on 1–2% conversion differences; look for big effects (> 30% relative) and qualitative feedback (ask five people to "find the price and tell me what you'd get").
- Never test fake scarcity, hidden prices or pre-ticked add-ons — they breach consumer protection law in many markets (UK DMCC Act 2024 regime, in force from 2025-04; EU Unfair Commercial Practices Directive; US FTC rules) — see [[Dark Patterns and Ethical Monetization]].

## Worked example
**Goal:** build the landing page for AudioTray, an example Windows tray tool that switches audio devices per app, in Astro 7: headline to purchase on one static page plus `/pricing` and `/download`.

Not run — check before use.

**Step 1 — write the copy first** (in a Markdown file, before any code):
- Headline (≤ 10 words): "Every app on the right speakers. Automatically."
- Subhead: "A tiny Windows tray tool that switches audio devices per app — headset for Discord, speakers for Spotify."
- CTA: "Download free for Windows" · secondary "See Pro features".
- Microcopy: "Windows 10/11 · 6 MB · v1.4.2 · Signed by YOUR_COMPANY Ltd · No account needed".

**Step 2 — section components.** `Hero.astro`, `TrustStrip.astro`, `Problem.astro`, `Features.astro`, `HowItWorks.astro`, `Pricing.astro`, `Faq.astro`, `FinalCta.astro` — each a static Astro component; only the price preview and checkout scripts run JS.

**Step 3 — hero media.** A 10 s silent loop: the user opens Discord and a tray toast says "Headset"; a game starts and the toast says "Speakers". Sound can't carry a muted loop, so the device name is shown on screen. Poster still as LCP (see [[Web Performance and Core Web Vitals]]); use obvious placeholder names in any visible chat or library ("demo@example.com").

**Step 4 — "How it works".** Three short lines with a small diagram: uses the standard Windows audio APIs, needs no admin rights, never touches game processes; link a docs page with the details. No vague "AI-powered" claims.

**Step 5 — pricing.** Free (device switcher, 2 per-app rules) vs Pro (unlimited rules, profiles, volume memory) with the Paddle overlay above. Tax-correct prices per region, 30-day refund line under the buttons, "one-off licence, updates for 1 year" spelled out.

**Step 6 — FAQ** covering: games and anti-cheat, CPU use, Bluetooth headsets, licence moves, refunds, what happens if the company stops.

**Step 7 — download page.** Signed installer, SHA-256, winget command, SmartScreen explanation, and "We will never email you an installer attachment" (anti-phishing).

For a security product, add the trust sections from the table above (data protection diagram with exact KDF parameters, audits, import, recovery) and show unlock footage with obvious placeholder data.

**Step 8 — measure and iterate.** `download_click`, `checkout_start`, server-side `purchase`; compare by UTM source weekly ([[Web Analytics, Privacy and Cookie Consent]]). First fix the biggest drop-off: usually visitors → download (copy/hero) or checkout start → purchase (price shock, payment methods).

## Pitfalls
- **Wiring checkout to Lemon Squeezy in a new build** — it stops taking payments on 2027-03-31. Pick Paddle, Polar, Stripe Managed Payments or another MoR.
- **"Military-grade encryption" on a security product** — meaningless and a red flag to the experts who recommend tools. State the algorithms.
- **Demo footage showing realistic personal data (passwords, emails, names)** — looks like a leak in screenshots. Use obvious placeholders.
- **Feature lists without outcomes** — users don't care about "WMI integration".
- **Stock photos or abstract 3D blobs instead of the product.** Show the real UI and result.
- **Dead download button on phones.**
- **Fake urgency** ("Only 3 licences left!") and fake reviews — dark patterns, and illegal under consumer law in the UK, EU and US (the FTC bans fake reviews) (see [[Dark Patterns and Ethical Monetization]]).
- **Using hardware, platform or game logos** in a way that implies endorsement — check trademark guidelines.
- **Hiding the price** until checkout. It kills trust for small tools.
- **Heavy animation hurting LCP/INP** — see [[Animation and Cool Effects on the Web]].

## FAQ
**One long page or several pages?** One long landing page for the pitch, plus `/pricing`, `/download`, `/docs` and trust pages for people who want detail. Search and ads land on the specific pages.

**Free download or "Buy" as the main button?** Free download if there is a free tier or trial; the app then does the selling. Paid-only tools lead with a trial download and a clear price.

**Do I need testimonials at launch?** No. Show the product working, the changelog, your name and a refund policy. Add real quotes (with permission) as they come in.

**Should the price be on the home page?** Yes, at least the starting price. Hidden prices make small-tool buyers leave.

**How do I show the price in the visitor's currency?** Use your merchant of record's price-preview API in the browser with your base-currency price as the HTML fallback, or a separate localised page per market ([[Localising the Store Page and Pricing]]).

**Is it OK to use hardware or platform logos (Logitech, Discord, Spotify) on the site?** Only within their trademark guidelines and without implying endorsement; plain text "Works with any USB or Bluetooth headset" is safer.

**What if my app triggers SmartScreen?** Say so on the download page with a screenshot and explanation, and sign the installer ([[Code Signing and SmartScreen]]). Hiding it causes more support tickets than explaining it.

**Where do Windows users expect the download?** A big button, a direct `.exe` (not a zip) for the installer, and a portable zip as a secondary option. winget for power users.

## What great looks like
A landing page is ready to ship when a stranger can pass this test on a phone in under ten seconds, and the build passes the technical checks:
- [ ] **5-second test:** shown the hero for five seconds, a stranger can say what the product does, who it is for and what the button does.
- [ ] **One primary action**, repeated at hero, after pricing and at the end; secondary actions are visually quieter.
- [ ] **Real product visible above the fold** (screenshot, loop or interactive demo), not stock art.
- [ ] **Every claim is specific and true** ("switches in under 50 ms", "no account needed"), with numbers dated where they change.
- [ ] **Price visible** without clicking through; tax and refund terms near the button.
- [ ] **Visual rhythm**: a consistent spacing scale (e.g. sections 96–128 px apart on desktop, 64–80 px on phones), one type scale, one accent colour, max 2 font weights per family in use.
- [ ] **Mobile first**: CTA in the first screen at 390×844, tap targets ≥ 44 px, no horizontal scroll, sticky CTA only after the hero scrolls away.
- [ ] **Fast and stable**: LCP ≤ 2.0 s and CLS ≤ 0.05 on mobile field data, under 1 MB first load excluding video.
- [ ] **Accessible**: contrast passes in both themes, video pausable, headings in order, alt text on product shots.
- [ ] **Measured**: CTA clicks by location, checkout start, server-side purchase, all segmented by source.

## Sleek layout recipes (Astro + Tailwind v4)
These use the semantic tokens from [[Tailwind CSS v4 and Component Libraries]]. Patterns seen across polished product sites are collected in [[Sleek Landing Page and Marketing Site References]].

Not run — check before use.

**Hero: headline left, product right, soft glow behind.**
```astro
---
// src/components/Hero.astro
import { Picture } from "astro:assets";
import shot from "../assets/app-main-window.png";
---
<section class="relative isolate overflow-hidden">
  <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 -top-40 -z-10 h-[36rem]
       bg-[radial-gradient(50%_60%_at_70%_30%,color-mix(in_oklch,var(--primary)_35%,transparent),transparent_70%)] blur-2xl"></div>
  <div class="container grid items-center gap-12 py-16 lg:grid-cols-[1fr_1.15fr] lg:py-28">
    <div>
      <p class="mb-4 inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-sm text-muted-foreground">
        <span class="size-1.5 rounded-full bg-success"></span> v2.4 — now with profiles
      </p>
      <h1 class="text-hero font-bold text-balance">Every app on the right speakers. Automatically.</h1>
      <p class="mt-5 max-w-[42ch] text-lede text-muted-foreground text-pretty">
        A tiny Windows tray tool that switches audio per app — headset for Discord, speakers for Spotify.
      </p>
      <div class="mt-8 flex flex-wrap items-center gap-3">
        <a href="/download" class="inline-flex h-12 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition hover:-translate-y-0.5 motion-reduce:transition-none">Download free for Windows</a>
        <a href="#features" class="inline-flex h-12 items-center rounded-xl px-4 font-medium hover:bg-muted">See how it works</a>
      </div>
      <p class="mt-3 text-sm text-muted-foreground">Windows 10/11 · 6 MB · Signed installer · No account</p>
    </div>
    <div class="relative">
      <div class="rounded-2xl border bg-card p-2 shadow-2xl ring-1 ring-black/5 dark:ring-white/10">
        <Picture src={shot} formats={["avif", "webp"]} widths={[640, 960, 1440]} sizes="(min-width: 1024px) 55vw, 100vw"
                 loading="eager" fetchpriority="high" class="rounded-xl" alt="AudioTray tray menu with Discord routed to the headset and Spotify to the speakers" />
      </div>
    </div>
  </div>
</section>
```
`text-balance` on headings and `text-pretty` on paragraphs avoid lonely last words; both are Baseline CSS (`text-wrap`).

**Logo/“works with” strip as a gentle marquee, paused for reduced motion.**
```astro
<div class="group relative overflow-hidden py-6 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
  <ul class="flex w-max animate-[marquee_40s_linear_infinite] gap-12 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
    {[...items, ...items].map((it, i) => <li aria-hidden={i >= items.length ? "true" : undefined} class="text-muted-foreground">{it}</li>)}
  </ul>
</div>
<style>@keyframes marquee { to { transform: translateX(-50%); } }</style>
```
Duplicate the list for a seamless loop and hide the copy from screen readers. Text names ("Any USB headset", "Bluetooth", "Discord", "Steam") avoid trademark-logo issues.

**Feature rows that alternate on desktop and stack on phones.**
```astro
{features.map((f, i) => (
  <section class="container grid items-center gap-10 py-16 md:grid-cols-2">
    <div class={i % 2 ? "md:order-2" : ""}>
      <h2 class="text-3xl font-semibold tracking-tight text-balance">{f.title}</h2>
      <p class="mt-3 text-muted-foreground">{f.body}</p>
    </div>
    <video class="aspect-video w-full rounded-xl border" muted loop playsinline preload="none" poster={f.poster}
           data-autoplay-visible aria-label={f.videoLabel}><source src={f.video} type="video/mp4" /></video>
  </section>
))}
<script>
  // Play feature clips only while visible, and never for reduced-motion users
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target as HTMLVideoElement;
    if (e.isIntersecting && !reduce) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
  }), { threshold: 0.5 });
  document.querySelectorAll("video[data-autoplay-visible]").forEach((v) => io.observe(v));
</script>
```

**Testimonial wall with CSS columns (no JS masonry).**
```html
<div class="columns-1 gap-6 sm:columns-2 lg:columns-3 [&>figure]:mb-6 [&>figure]:break-inside-avoid">
  <figure class="rounded-xl border bg-card p-6">
    <blockquote class="text-pretty">"Finally stopped digging through the sound menu before every match."</blockquote>
    <figcaption class="mt-4 text-sm text-muted-foreground">— Real name or handle, with permission</figcaption>
  </figure>
</div>
```

**Sticky mobile CTA that appears after the hero.**
```html
<div id="sticky-cta" class="fixed inset-x-3 bottom-3 z-40 translate-y-24 rounded-2xl border bg-popover/95 p-3 shadow-xl backdrop-blur transition md:hidden motion-reduce:transition-none"
     style="padding-bottom: max(0.75rem, env(safe-area-inset-bottom))">
  <a href="/download" class="flex h-12 items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground">Download free</a>
</div>
<script>
  const bar = document.getElementById("sticky-cta")!;
  new IntersectionObserver(([e]) => bar.classList.toggle("translate-y-24", e.isIntersecting))
    .observe(document.querySelector("section")!);   // the hero
</script>
```
Do not let the sticky bar cover focused elements (WCAG 2.4.11): add `scroll-padding-bottom: 5rem` to `html` on phones.

## Section rhythm and type scale
| Element | Phone | Desktop |
|---|---|---|
| Hero `h1` | 40–44 px, line-height 1.05, tracking −0.02 to −0.03 em | 56–72 px |
| Section `h2` | 28–32 px | 36–44 px |
| Body | 16–17 px, line-height 1.6 | 17–18 px |
| Lede under h1 | 18 px | 20–22 px |
| Space between sections | 64–80 px | 96–128 px |
| Max text width | 60–70 characters | same |

Keep one accent colour for actions only; if everything is coloured, nothing is a button. See [[Visual Design Fundamentals]] and [[UI Trends 2025-2026]].

## SaaS landing page differences
- **CTA = "Start free"** → sign-up, with "No credit card required" if true. A secondary "Book a demo" only for B2B.
- **Show the logged-in product** in the hero: a real dashboard screenshot inside a browser frame, with 2–3 annotations pointing at the outcome ("Uptime by region, updated every 30 s").
- **Interactive demo** (a sandboxed read-only version of the app) beats a video for complex tools; load it on click so it does not hurt LCP.
- **Pricing**: monthly/yearly toggle with the yearly saving stated in money, per-seat maths spelled out, and a "What happens when I hit the limit?" answer.
- **Security and compliance strip** for B2B: SSO, data region, encryption, a security page — only claims that are true today.

## Second worked example: a mobile app's landing page
**Goal:** the landing page for an example iOS/Android habit app. Most visitors arrive on phones from social media; some on desktop from search. The page must route each to the right store with minimum friction. Mobile store rules and ASO: [[Shipping to the App Stores]] and [[App Store Optimisation]].

Not run — check before use.

**Step 1 — device-aware primary CTA.** On iPhone show the App Store badge first, on Android the Google Play badge first, on desktop show both plus a QR code. Detect with `navigator.userAgentData?.platform` / user-agent fallback **in a small script**, and render both badges in the HTML so nothing breaks without JS.
```astro
<div class="flex flex-wrap items-center gap-3" data-store-ctas>
  <a data-store="ios" href="https://apps.apple.com/app/idYOUR_APP_ID?ct=landing&pt=YOUR_PROVIDER_TOKEN" aria-label="Download on the App Store">
    <img src="/badges/app-store.svg" alt="" width="150" height="50" /></a>
  <a data-store="android" href="https://play.google.com/store/apps/details?id=com.example.habits&referrer=utm_source%3Dlanding" aria-label="Get it on Google Play">
    <img src="/badges/google-play.svg" alt="" width="168" height="50" /></a>
</div>
<script>
  const ua = navigator.userAgent;
  const first = /iPhone|iPad|iPod/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : null;
  if (first) { const box = document.querySelector("[data-store-ctas]")!; box.prepend(box.querySelector(`[data-store="${first}"]`)!); }
</script>
```
Use the official badge artwork unmodified, per Apple's and Google's badge guidelines.

**Step 2 — Smart App Banner on iOS** for returning users who already have the app: `<meta name="apple-itunes-app" content="app-id=YOUR_APP_ID">`. It also offers "Open" when installed.

**Step 3 — QR code for desktop visitors** that points to a single `/get` URL which redirects by device to the right store (server-side redirect on user agent, 302). One QR works for everyone, and campaign parameters survive.

**Step 4 — hero media in a phone frame.** A 6–8 s portrait loop of the core action (tick a habit, streak animation) inside a CSS device frame (`aspect-[9/19.5] rounded-[2.5rem] border-[10px] border-foreground/90`). Poster still as the LCP. Keep status-bar time realistic (09:41 is the convention) and data obviously fictional.

**Step 5 — proof that matters for apps.** Store rating with count (only if real and current), "Editors' Choice" only if awarded, a few reviews quoted with permission, and the privacy label summary ("Data not linked to you").

**Step 6 — measurement across the store gap.** Web analytics sees the badge click; installs happen in the store. Use Apple's campaign tokens (`pt`, `ct`) and Google Play's `referrer` parameter to attribute installs to the landing page, and compare with App Store Connect / Play Console acquisition reports.

**Step 7 — deep links for existing users.** "Open your streaks" links use universal links / app links so installed users jump into the app, and fall back to the landing page when not installed.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| Generic headline ("The ultimate solution for…") | Outcome for a specific user in ≤ 10 words |
| Three CTAs with equal weight in the hero | One primary, one quiet secondary |
| Stock photos, abstract 3D blobs, fake dashboards | Real product UI and footage |
| Invented testimonials, ratings or "trusted by" logos | Only real, permitted proof; otherwise show the product and changelog |
| Hero as a CSS background image or a lazy-loaded image | `<Picture loading="eager" fetchpriority="high">` |
| Autoplaying every clip on load | Play when visible; respect reduced motion |
| Hidden price, "Contact us" for a $10 tool | Price on the page |
| Gradient text and glow on every heading | One signature effect; the rest calm |
| Mobile CTA below three screens of copy | CTA in the first screen at 390 px wide |
| Rebuilding Apple/Google store badges with CSS | Official badge files, unmodified |
| Using "Download" for a SaaS sign-up | Verb that matches the action: "Start free" |

## More FAQ
**How long should the page be?** Long enough to answer the top objections: typically hero + 3–5 features + proof + pricing + FAQ. Cheap, simple tools can be short; expensive or trust-heavy products (security, B2B) need more.

**Dark or light design?** Match the product's own UI and audience (gaming and developer tools skew dark; consumer and B2B skew light). Offer both if the product does, and keep screenshots matching the page theme.

**Should a landing page have a nav menu?** A slim one (Features, Pricing, Docs, Download/Sign in). Ad-specific landing pages can drop the nav to focus on one action.

**Is an interactive 3D hero worth it?** Only if it shows the product (a game world, a 3D tool). Otherwise it costs LCP and battery for little conversion gain; see [[Animation and Cool Effects on the Web]].

**What converts better: video or screenshot?** For tools whose value is a before/after or a motion (switching, automating), a short loop. For dashboards and documents, a sharp annotated screenshot. Test with real visitors.

## Unverified / changes fast
- Paddle.js v2 API names and the `PricePreview` response shape: **unverified**.
- DMCC Act 2024 consumer-protection regime commencement (2025-04): **unverified** date.
- Conversion benchmarks are rough and vary hugely by traffic source: **unverified**.
- Merchant-of-record availability changes (the vault notes Lemon Squeezy is closing) — check [[Where to Sell Desktop Software]] before wiring checkout.
- `winget` ID format example is illustrative.
- Apple campaign link parameters (`pt` provider token, `ct` campaign) and Play `referrer` attribution behaviour: from store docs as remembered, **unverified** 2026-12-01.
- Typography and spacing ranges in "Section rhythm" are common practice, not a standard.

## Real-world references
- [[Indie Desktop App Case Studies]] — real indie app sites and what converted.
- [[Gaming Utility Teardowns]] and [[Password Manager Teardowns]] — competitor sites and pages to learn from.
- [[Screen Blueprints - Common App and Web Screens]] — landing, pricing and download layouts.
- [[Template - Astro Marketing Site]] — Build Kit starter containing these components.
- [[Reusable Feature Blueprints]] — download button, pricing and FAQ blueprints.
- Paddle developer docs: https://developer.paddle.com — Paddle.js overlay checkout and price previews.
- web.dev Optimize LCP: https://web.dev/articles/optimize-lcp — hero media.
- GOV.UK Content design guidance: https://www.gov.uk/guidance/content-design/writing-for-gov-uk — plain-English writing rules that work for landing copy.
- [[Sleek Landing Page and Marketing Site References]] — polished marketing sites to compare against.
- [[App Store Optimisation]] — the store listing the mobile landing page hands off to.

## Sources
- Internal: [[Where to Sell Desktop Software]] — Lemon Squeezy shutdown dates (vault note, checked 2026-11-28)
- https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide — autoplay pause requirement (checked 2026-11)
- https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video — video attributes
- https://web.dev/articles/optimize-lcp — poster as LCP (checked 2026-11)
- Internal: [[Marketing a PC Utility]] — copy template and demo specs
- https://developer.apple.com/documentation/webkit/promoting-apps-with-smart-app-banners — `apple-itunes-app` meta tag (checked from memory 2026-12-01)
- https://developer.apple.com/app-store/marketing/guidelines/ — App Store badge usage (checked from memory)
- https://partnermarketinghub.withgoogle.com/brands/google-play/ — Google Play badge guidelines (checked from memory, **unverified** URL)
- https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap — `balance` / `pretty` (checked from memory)

## Related
- [[Web Development MOC]] · [[Marketing a PC Utility]] · [[Where to Sell Desktop Software]] · [[Pricing Models for Desktop Utilities]]
- [[Free vs Pro Feature Splits]] · [[Code Signing and SmartScreen]] · [[Launch Plan Template]] · [[Selling Apps MOC]]
- [[SEO and Metadata]] · [[Web Analytics, Privacy and Cookie Consent]] · [[UI Patterns That Keep Users]]
