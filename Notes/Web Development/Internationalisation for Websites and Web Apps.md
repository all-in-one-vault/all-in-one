---
created: 2026-12-01
updated: 2026-12-01
tags: [web-development, i18n, localisation, astro, nextjs, sveltekit, seo]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Ship a website or web app in several languages: URL strategy, locale detection, message formats (ICU plurals), Astro 7 built-in i18n, next-intl 4 for Next.js 16, Paraglide JS 2 for Vite/SvelteKit/Astro, Intl formatting for dates, numbers and money, hreflang and sitemaps, RTL CSS, translation workflow and CI checks."
use-when: ["adding a second language to a marketing site or docs", "localising a Next.js, SvelteKit or Astro app", "choosing between next-intl, Paraglide and Astro i18n", "formatting dates, money and plurals correctly per locale", "setting up hreflang and localised sitemaps", "building a translation workflow with CI checks"]
stack: [astro, nextjs, sveltekit, react, typescript, next-intl, paraglide-js, intl]
level: intermediate
verified: 2026-12-01
---

# Internationalisation for Websites and Web Apps

> [!summary] TL;DR
> - **URL per language** (`/de/pricing`, not a cookie-only switch). Search engines index URLs, and people share them. Use `/en/`-less root for the default language only if you will never change the default.
> - **Pick by stack**: Astro 7 built-in `i18n` routing + a small typed dictionary for content sites; **next-intl 4** for Next.js 16 App Router apps; **Paraglide JS 2** (compiler, tree-shaken, typed message functions) for SvelteKit 3, Vite SPAs and Astro islands.
> - **Never concatenate strings or hand-roll plurals.** Use ICU MessageFormat (`{count, plural, one {# item} other {# items}}`) and the built-in `Intl.*` APIs for dates, numbers, money, lists and relative time.
> - **Detect, suggest, don't force**: read `Accept-Language` once to *suggest* a language; the user's explicit choice (cookie + URL) always wins; never auto-redirect search bots.
> - **SEO**: every localised page gets `<html lang>`, a self-canonical, a full reciprocal `hreflang` set including `x-default`, and appears in the sitemap with alternates.
> - **CI**: fail the build on missing keys, unused keys, placeholder mismatches and pseudo-locale overflow. Translation memory lives in the repo as JSON, not in a spreadsheet.

## Use this note when
- A site or app needs a second (or tenth) language.
- Choosing an i18n library for Astro, Next.js, SvelteKit or a Vite React SPA.
- Dates, prices, plurals or sorting look wrong for non-English users.
- Setting up hreflang, localised slugs and sitemaps.
- Wrong note? Mobile apps: [[Mobile Accessibility and Localisation for Expo and Flutter]]. Desktop apps: [[Localisation for Desktop Apps]]. Roblox games: [[Localisation of Roblox Games]]. Layout effects of long text and RTL: [[Localisation Layout - RTL and Text Expansion]]. Deciding *whether* and *which* languages to do: [[Localisation Planning as a Roadmap Item]]. Translation tools and services: [[Localisation and Translation Tools]]. Store page and pricing localisation: [[Localising the Store Page and Pricing]].

## Words that get mixed up

| Term | Means | Example |
|---|---|---|
| **i18n** (internationalisation) | Making the code *able* to show any language and format | Strings in message files, `Intl` formatting, RTL-safe CSS |
| **l10n** (localisation) | Actually producing a language version | German translations, German legal pages, EUR prices |
| **Locale** | Language + optional region/script, BCP 47 tag | `en`, `en-GB`, `pt-BR`, `zh-Hant`, `sr-Latn` |
| **Pseudo-locale** | Fake language that stretches and accents text to catch bugs | `[Ŝéţţîñĝš ~~~~~~]` |
| **Fallback chain** | Where a missing message comes from | `de-AT` → `de` → `en` |
| **ICU MessageFormat** | Standard syntax for plurals, select and placeholders | `{count, plural, one {# file} other {# files}}` |

Use **BCP 47** tags everywhere (`en-GB`, not `en_GB` or `english`). The same tag goes into `<html lang>`, `hreflang`, `Intl` constructors and your database.

## Decision guide: URL and locale strategy

| Strategy | URL | Good for | Avoid when |
|---|---|---|---|
| **Path prefix** (default) | `example.com/de/preise` | Almost everything: one domain, one certificate, one analytics property, easy hreflang | Never really wrong |
| Path prefix, default unprefixed | `example.com/pricing` + `/de/preise` | Existing English site adding languages without breaking URLs | You might change the default language later |
| Subdomain | `de.example.com` | Separate teams/hosting per market | Small teams: splits domain authority and cookies |
| Country domain (ccTLD) | `example.de` | Strong local trust, legal entity per country | Solo/indie: cost, renewals, separate SEO |
| Query string | `?lang=de` | Internal tools only | Public pages: weak SEO signal, messy caching |
| Cookie / header only | same URL for all languages | Logged-in app UI where pages are not indexed | Public pages: Google crawls mostly from US IPs without `Accept-Language`, so other languages never get indexed |

**Rule:** public pages use a path prefix. Logged-in app screens may use the user's saved preference (profile setting) with no prefix, because they are not indexed.

### Localised slugs or not?
- **Marketing pages**: localised slugs (`/de/preise`) help click-through a little and look native. Keep a mapping table (route id → slug per locale) so the language switcher can find the equivalent page.
- **Docs and blogs**: translate slugs only if every article is translated; otherwise keep the English slug under the locale prefix (`/de/docs/getting-started`) to keep the switcher simple.
- **App routes**: never localise (`/de/settings/billing` is fine, or just `/settings/billing` with preference-based language).

## Locale detection done right

Order of precedence (first match wins):
1. **Locale in the URL** — the page the user asked for.
2. **Explicit choice cookie** (`NEXT_LOCALE`, `PARAGLIDE_LOCALE`, or your own `lang`), set only when the user picks from the switcher.
3. **User profile setting** (logged-in apps).
4. **`Accept-Language` header** — only to *redirect the bare root* (`/`) or to show a dismissible banner ("This page is available in Deutsch").
5. **Default locale.**

Rules:
- Never redirect a URL that already has a locale prefix based on `Accept-Language`. A German speaker who opens `/en/pricing` from a shared link wants English.
- Never use IP geolocation to pick language. Language ≠ country (Switzerland, Belgium, Canada, India, the US). Use geolocation, if at all, only for currency or legal defaults.
- Root redirect should be **302/307** (temporary), not 301, because the target depends on the visitor.
- Give the language switcher a `lang` attribute per option and show each language in its own name: "Deutsch", "Español", "日本語", not "German".
- Do **not** use flags for languages (Spanish is not Spain; English is not the UK). Flags are fine for *countries* in a shipping selector.

## The message format: ICU, not string concatenation

Bad (breaks in almost every other language):

```ts
// Not run — check before use. (Anti-pattern shown on purpose.)
const label = count + " " + (count === 1 ? "item" : "items") + " in " + folder;
```

Good (ICU MessageFormat in a message file):

```json
{
  "cart_items": "{count, plural, =0 {Your cart is empty} one {# item in {folder}} other {# items in {folder}}}",
  "invited_by": "{gender, select, female {She invited you} male {He invited you} other {They invited you}}",
  "last_seen": "Last seen {when}"
}
```

Plural categories differ per language: English has `one`/`other`; Polish has `one`/`few`/`many`/`other`; Arabic has six; Japanese has only `other`. Your library reads CLDR plural rules so translators only fill the categories their language uses. Check yours with `new Intl.PluralRules("pl").resolvedOptions().pluralCategories`.

### Message key conventions
- Keys describe **meaning and location**, not English text: `pricing.hero.title`, `cart.items`, `errors.network`. English text changes; keys should not.
- One message per sentence. Don't split a sentence around a link; use rich-text tags instead: `"Read our <link>privacy policy</link>."`
- Give translators context: a `description` field or a sibling `messages/en.context.json`. "Save" (button, verb) and "Save" (discount, noun) are different keys.
- Never put HTML in messages except via the library's rich-text tags. Raw HTML in translations is an XSS path if translations ever come from a vendor or community.

## `Intl`: formatting without a library

All evergreen browsers and Node 20+ ship full ICU data. Use the built-ins before adding date-fns or moment.

```ts
// lib/format.ts — Not run — check before use.
export function formatters(locale: string, timeZone?: string) {
  return {
    date: (d: Date | number) =>
      new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone }).format(d),
    dateTime: (d: Date | number) =>
      new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone }).format(d),
    money: (amountMinor: number, currency: string) => {
      const digits = new Intl.NumberFormat(locale, { style: "currency", currency }).resolvedOptions()
        .maximumFractionDigits ?? 2;
      return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amountMinor / 10 ** digits);
    },
    number: (n: number) => new Intl.NumberFormat(locale).format(n),
    compact: (n: number) => new Intl.NumberFormat(locale, { notation: "compact" }).format(n),
    percent: (ratio: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(ratio),
    relative: (date: Date, now = new Date()) => {
      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
      const diffSec = Math.round((date.getTime() - now.getTime()) / 1000);
      const units: [Intl.RelativeTimeFormatUnit, number][] = [
        ["year", 31536000], ["month", 2592000], ["week", 604800],
        ["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1],
      ];
      for (const [unit, sec] of units) {
        if (Math.abs(diffSec) >= sec || unit === "second") return rtf.format(Math.round(diffSec / sec), unit);
      }
      return "";
    },
    list: (items: string[]) => new Intl.ListFormat(locale, { style: "long", type: "conjunction" }).format(items),
    languageName: (tag: string) => new Intl.DisplayNames([tag], { type: "language" }).of(tag) ?? tag,
    regionName: (code: string) => new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code,
    compare: new Intl.Collator(locale, { sensitivity: "base", numeric: true }).compare,
  };
}
```

What each one fixes:

| API | Fixes | Example output |
|---|---|---|
| `DateTimeFormat` | Day/month order, month names, 12/24 h | `en-US` "Dec 1, 2026", `en-GB` "1 Dec 2026", `de` "01.12.2026" |
| `NumberFormat` currency | Symbol position, decimal comma, minor units | `de` "1.234,50 €", `en-IE` "€1,234.50", `ja` JPY with 0 decimals |
| `RelativeTimeFormat` | "3 days ago", "yesterday" | `fr` "hier" |
| `ListFormat` | "A, B, and C" vs "A, B y C" | Oxford comma only where it belongs |
| `PluralRules` | Which plural form | `pl` 2 → `few`, 5 → `many` |
| `Collator` | Sorting names with accents, numbers in strings | "file2" before "file10" |
| `DisplayNames` | Language and country names in the user's language | `Intl.DisplayNames(["de"],{type:"region"}).of("US")` → "Vereinigte Staaten" |
| `Segmenter` | Word/grapheme splitting for truncation and counting | Truncating emoji and Thai text safely |

### Money rules
- Store money as **integer minor units + ISO 4217 currency** (`1999`, `"EUR"`). Currency is a business decision, not a display decision: never convert the currency because the language changed.
- Show tax-inclusive prices where the market expects it (UK and EU consumer prices include VAT; US prices usually exclude sales tax). See [[Localising the Store Page and Pricing]] and [[Payments Backend Deep Dive - Stripe Paddle and Polar]].
- Merchant-of-record checkouts (Paddle, Polar, Lemon Squeezy) localise the checkout for you; don't fight them, but make the page price match what checkout will show.

### Time zones
- Store instants in UTC (`timestamptz`). Format in the **user's time zone** (profile setting, or `Intl.DateTimeFormat().resolvedOptions().timeZone` in the browser).
- During SSR the server does not know the user's zone. Either render dates on the client, render an absolute UTC string and hydrate, or store the zone in the profile/cookie. Mismatched server/client formatting causes **hydration errors** in React.
- Pass an explicit `timeZone` to every server-side formatter. `Intl` uses the server's zone (often UTC) otherwise.

## Library picker

| Library | Stack | Model | Bundle impact | Strengths | Weak spots |
|---|---|---|---|---|---|
| **Astro 7 built-in `i18n`** + typed dictionary | Astro | Routing helpers only; you bring messages | Zero runtime for static pages | Locale routing, `getRelativeLocaleUrl`, fallback, domains | No message format; add a tiny ICU helper or Paraglide for islands |
| **next-intl 4** | Next.js 16 App Router | Runtime ICU messages, Server Component support, middleware/proxy routing | Messages loaded per request on server; pass only needed namespaces to client | Typed keys, `Link`/`redirect` helpers, rich text, formatters, static rendering support | Next.js only; must wire middleware (Next 16 calls it `proxy.ts`) |
| **Paraglide JS 2** (inlang) | Vite, SvelteKit 3, Astro, React SPAs, Next.js (no adapter needed in v2) | **Compiler**: each message becomes a typed function; unused messages tree-shaken | Smallest client bundles | Type-safe params, `paraglideMiddleware` with AsyncLocalStorage, URL strategies | Newer; message syntax is a subset unless you use the ICU plugin |
| **i18next + react-i18next** | Any React | Runtime JSON, huge plugin ecosystem | Larger | Mature, backends, namespaces, works in React Native too | Plurals use `_one`/`_other` suffix keys, not ICU, unless you add i18next-icu |
| **FormatJS / react-intl** | Any React | Runtime ICU | Medium | Reference ICU implementation, extraction CLI | More boilerplate than next-intl in Next.js |
| **Lingui 5** | React, Vite, Next.js | Macros + compiled catalogs (PO or JSON) | Small | Writes source text inline (`<Trans>`), extraction to PO for translators | Macro build step; Babel/SWC plugin config |

**Default picks:**
- Content site on Astro → Astro `i18n` + content collections per locale + a 20-line typed `t()` for UI chrome.
- Next.js 16 app → next-intl 4.
- SvelteKit 3, Vite SPA, or anything where client bundle size matters → Paraglide JS 2.
- A product with a React Native or Expo app sharing strings with the web → i18next (same library both sides) or Lingui.

## Recipe 1: Astro 7 static site in three languages

Not run — check before use.

```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://example.com",
  i18n: {
    locales: ["en", "de", "es"],
    defaultLocale: "en",
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
    fallback: { es: "en" }, // missing Spanish pages show English content at /es/...
  },
  integrations: [
    sitemap({
      i18n: { defaultLocale: "en", locales: { en: "en", de: "de", es: "es" } },
    }),
  ],
});
```

Folder layout:

```text
src/
  i18n/
    ui.ts            # UI chrome strings per locale
    routes.ts        # route id -> slug per locale
  content/
    blog/en/first-post.md
    blog/de/erster-beitrag.md
  pages/
    index.astro      # redirects "/" to the best locale (or a chooser page)
    [lang]/index.astro
    [lang]/pricing.astro
```

```ts
// src/i18n/ui.ts — Not run — check before use.
export const languages = { en: "English", de: "Deutsch", es: "Español" } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = "en";

const ui = {
  en: {
    "nav.pricing": "Pricing",
    "nav.docs": "Docs",
    "cta.download": "Download for Windows",
    "footer.rights": "All rights reserved.",
  },
  de: {
    "nav.pricing": "Preise",
    "nav.docs": "Dokumentation",
    "cta.download": "Für Windows herunterladen",
    "footer.rights": "Alle Rechte vorbehalten.",
  },
  es: {
    "nav.pricing": "Precios",
    "nav.docs": "Documentación",
    "cta.download": "Descargar para Windows",
  },
} as const satisfies Record<Lang, Partial<Record<string, string>>>;

type Key = keyof (typeof ui)["en"];

export function useTranslations(lang: Lang) {
  return (key: Key): string => (ui[lang] as Record<string, string>)[key] ?? ui[defaultLang][key];
}

export function isLang(x: string | undefined): x is Lang {
  return !!x && x in languages;
}
```

```astro
---
// src/pages/[lang]/pricing.astro — Not run — check before use.
import { getRelativeLocaleUrl } from "astro:i18n";
import Base from "../../layouts/Base.astro";
import { languages, useTranslations, type Lang } from "../../i18n/ui";

export function getStaticPaths() {
  return Object.keys(languages).map((lang) => ({ params: { lang } }));
}
const lang = Astro.params.lang as Lang;
const t = useTranslations(lang);
const alternates = Object.keys(languages).map((l) => ({
  hreflang: l,
  href: new URL(getRelativeLocaleUrl(l, "pricing"), Astro.site).href,
}));
---
<Base lang={lang} title={t("nav.pricing")} alternates={alternates}>
  <h1>{t("nav.pricing")}</h1>
</Base>
```

```astro
---
// src/layouts/Base.astro (head part) — Not run — check before use.
const { lang, title, alternates = [] } = Astro.props;
const canonical = new URL(Astro.url.pathname, Astro.site).href;
const xDefault = alternates.find((a) => a.hreflang === "en")?.href;
---
<html lang={lang} dir={lang === "ar" || lang === "he" ? "rtl" : "ltr"}>
  <head>
    <meta charset="utf-8" />
    <title>{title}</title>
    <link rel="canonical" href={canonical} />
    {alternates.map((a) => <link rel="alternate" hreflang={a.hreflang} href={a.href} />)}
    {xDefault && <link rel="alternate" hreflang="x-default" href={xDefault} />}
  </head>
  <body><slot /></body>
</html>
```

Root page: either a tiny language chooser (best for static hosting, no server) or a host-level redirect rule. On Cloudflare Pages/Netlify you can redirect `/` by `Accept-Language` with an edge function; keep it a 302 and skip it for bots (or don't do it at all and serve the default language at `/en/` with a banner).

## Recipe 2: Next.js 16 app with next-intl 4

Not run — check before use. File names follow next-intl's App Router "with i18n routing" setup; Next.js 16 renamed `middleware.ts` to `proxy.ts`, so check the current next-intl docs for which file name its examples use.

```ts
// src/i18n/routing.ts
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "de", "fr", "ja"],
  defaultLocale: "en",
  localePrefix: "always",          // "as-needed" hides /en
  localeDetection: true,           // root redirect by cookie/Accept-Language
  pathnames: {
    "/": "/",
    "/pricing": { en: "/pricing", de: "/preise", fr: "/tarifs", ja: "/pricing" },
    "/settings/billing": "/settings/billing", // app routes not localised
  },
});
```

```ts
// src/i18n/navigation.ts
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
```

```ts
// src/proxy.ts (Next.js 16; was middleware.ts)
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);
export const config = {
  // Skip API routes, Next internals and files with an extension
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
```

```ts
// src/i18n/request.ts
import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: "UTC", // replace with the user's zone from profile/cookie for logged-in pages
  };
});
```

```ts
// next.config.ts
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
const withNextIntl = createNextIntlPlugin();
const config: NextConfig = {};
export default withNextIntl(config);
```

```tsx
// src/app/[locale]/layout.tsx
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale); // enables static rendering
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
```

```tsx
// src/app/[locale]/pricing/page.tsx — Server Component
import { getTranslations, setRequestLocale, getFormatter } from "next-intl/server";
import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { getPathname } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  const languages = Object.fromEntries(
    routing.locales.map((l) => [l, getPathname({ locale: l, href: "/pricing" })]),
  );
  return {
    title: t("meta.title"),
    description: t("meta.description"),
    alternates: {
      canonical: getPathname({ locale, href: "/pricing" }),
      languages: { ...languages, "x-default": getPathname({ locale: "en", href: "/pricing" }) },
    },
  };
}

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pricing");
  const format = await getFormatter();
  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("seats", { count: 3 })}</p>
      <p>{format.number(19, { style: "currency", currency: "EUR" })}</p>
      <p>{t.rich("terms", { link: (chunks) => <a href="/terms">{chunks}</a> })}</p>
    </main>
  );
}
```

```json
// messages/en.json
{
  "pricing": {
    "meta": { "title": "Pricing", "description": "Simple plans for teams of any size." },
    "title": "Pricing",
    "seats": "{count, plural, one {# seat} other {# seats}} included",
    "terms": "By subscribing you agree to the <link>terms</link>."
  }
}
```

Typed keys: add a `global.d.ts` that declares next-intl's `AppConfig` with `Messages: typeof import("../messages/en.json")` and `Locale: (typeof routing.locales)[number]` (check the next-intl 4 "TypeScript augmentation" doc for the exact interface name). Then `t("pricing.titel")` is a compile error.

Client components: `useTranslations("pricing")` works inside `NextIntlClientProvider`. To keep client bundles small, pass only the namespaces the client needs (`<NextIntlClientProvider messages={pick(messages, ["cart"])}>`).

## Recipe 3: SvelteKit 3 or Vite with Paraglide JS 2

Not run — check before use. `npx @inlang/paraglide-js init` creates `project.inlang/settings.json`, `messages/en.json` and wires the Vite plugin.

```ts
// vite.config.ts
import { sveltekit } from "@sveltejs/kit/vite";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    sveltekit(),
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/lib/paraglide",
      strategy: ["url", "cookie", "preferredLanguage", "baseLocale"], // unverified option names; check docs
    }),
  ],
});
```

```json
// messages/en.json
{
  "$schema": "https://inlang.com/schema/inlang-message-format",
  "greeting": "Hello {name}!",
  "cart_count": "You have {count} items"
}
```

```ts
// src/hooks.server.ts — SvelteKit 3
import type { Handle } from "@sveltejs/kit";
import { paraglideMiddleware } from "$lib/paraglide/server";

export const handle: Handle = ({ event, resolve }) =>
  paraglideMiddleware(event.request, ({ request, locale }) => {
    event.request = request;
    return resolve(event, {
      transformPageChunk: ({ html }) => html.replace("%lang%", locale),
    });
  });
```

```svelte
<!-- src/routes/+page.svelte -->
<script lang="ts">
  import { m } from "$lib/paraglide/messages.js";
  import { getLocale, setLocale, locales } from "$lib/paraglide/runtime";
  let { data } = $props();
</script>

<h1>{m.greeting({ name: data.user.name })}</h1>
<nav aria-label="Language">
  {#each locales as l}
    <button lang={l} aria-current={l === getLocale()} onclick={() => setLocale(l)}>{l}</button>
  {/each}
</nav>
```

Each `m.*` call is a plain function; the bundler drops every message a page doesn't import. Paraglide's default plural support is limited; for ICU plurals enable the inlang ICU/MessageFormat plugin or use its "variants" syntax (check current docs).

## Content and CMS: translating more than UI strings

| Content type | Where it lives | How to translate |
|---|---|---|
| UI chrome (buttons, nav, errors) | `messages/<locale>.json` | Translation platform or PRs, keyed |
| Marketing pages | Message files *or* MDX per locale | Per-locale files when layout differs per language |
| Blog / docs | `content/<collection>/<locale>/*.md` | Translate only evergreen posts; mark `translatedFrom` + source commit hash in frontmatter so stale translations are detectable |
| Legal pages (privacy, terms) | Per locale, reviewed by a lawyer for that market | Never machine-translate without review; state which language prevails |
| User-generated content | Database | Don't auto-translate on write. Optional "Translate" button calling an MT API at read time, with the original visible |
| Emails | Templates per locale | Send in the user's saved locale, not the server's; see [[Transactional Email for Apps]] |
| Images with text | Per-locale asset or text overlaid in HTML | Prefer HTML text over images; it is accessible and translatable |

For a docs site, Starlight has built-in multilingual support with per-locale folders and UI translations; see [[Static Sites, Docs and Blogs]].

## SEO for multilingual sites

Checklist per localised page:
- `<html lang="de">` matches the content language.
- `<link rel="canonical">` points to **itself**, never to the English version. Cross-language canonicals tell Google to drop the translation.
- `hreflang` alternates for **every** language version, **including itself**, plus `x-default` (usually the English or chooser page). The set must be reciprocal: if `/de/preise` lists `/fr/tarifs`, `/fr/tarifs` must list `/de/preise`.
- Use language (`de`) or language-region (`de-AT`) codes. Region-only (`at`) is invalid.
- Translate `<title>`, meta description, OG title/description and OG image text.
- Sitemap lists every URL with `xhtml:link` alternates (the Astro sitemap integration and Next.js `alternates.languages` in `sitemap.ts` both support this).
- Don't block crawling of other language folders, and don't auto-redirect Googlebot.
- Machine-translated pages with no review are treated as low-value content by Google's spam policies when produced at scale for ranking; review at least the top pages. See [[SEO and Metadata]].

```ts
// app/sitemap.ts (Next.js 16) — Not run — check before use.
import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getPathname } from "@/i18n/navigation";

const base = "https://example.com";
const pages = ["/", "/pricing"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.flatMap((href) =>
    routing.locales.map((locale) => ({
      url: base + getPathname({ locale, href }),
      lastModified: new Date(),
      alternates: {
        languages: Object.fromEntries(routing.locales.map((l) => [l, base + getPathname({ locale: l, href })])),
      },
    })),
  );
}
```

## RTL, fonts and layout

- Set `dir="rtl"` on `<html>` for Arabic, Hebrew, Persian, Urdu. Compute it: `new Intl.Locale(tag).getTextInfo?.().direction` (Chromium/Safari; fall back to a list).
- Use **logical properties** everywhere: `margin-inline-start`, `padding-inline`, `inset-inline-end`, `text-align: start`, `border-start-start-radius`. Tailwind v4 has `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, and `rtl:` / `ltr:` variants.
- Mirror directional icons (arrows, chevrons, "back") with `rtl:-scale-x-100`; don't mirror logos, media controls' play icon, checkmarks or numbers.
- Numbers, code, URLs and English brand names inside RTL text: wrap in `<bdi>` or `dir="ltr"` spans to stop punctuation jumping.
- Fonts: system font stacks cover most scripts. If you self-host a brand font, add script-specific fallbacks (`"Noto Sans Arabic"`, `"Noto Sans JP"`) and subset per locale with `unicode-range` so Latin visitors don't download CJK glyphs (CJK fonts are several MB).
- Text expansion: German and Finnish run ~30% longer than English; short UI labels can double. Design buttons to wrap or grow, never fixed width. See [[Localisation Layout - RTL and Text Expansion]].
- Line breaking for Japanese/Chinese: `word-break: keep-all` or `line-break: strict` for headings; test with real text, not lorem ipsum.

## Translation workflow

```text
dev adds key in en.json ──► CI checks (missing/unused/placeholders) ──► sync to TMS (Crowdin, Lokalise, Tolgee, Weblate, inlang Fink)
        ▲                                                                        │
        └──────────── PR with translated JSON (bot) ◄── translators / MT + review ◄┘
```

| Step | Tooling options | Notes |
|---|---|---|
| Source of truth | JSON in Git | Reviewable diffs; never edit translations only in a TMS UI without syncing |
| TMS | Crowdin, Lokalise, Phrase, Tolgee (OSS), Weblate (OSS, free for libre projects), inlang Fink | Pick one with a GitHub integration that opens PRs |
| Machine translation | DeepL API, Google Cloud Translation, LLMs with a glossary | Always human review for legal, pricing, onboarding; keep a **glossary** (product names never translated) |
| Community translation | Weblate, Crowdin community projects | Moderation needed; same XSS rule: no raw HTML in strings |
| Screenshots/context | Crowdin/Lokalise in-context editors, Storybook stories per locale | Context reduces wrong translations more than anything else |

### LLM translation, safely
- Give the model the glossary, the ICU rules ("keep `{placeholders}` and `#` exactly, keep `<tags>`"), the target locale's formality (German *Sie* vs *du*, French *vous*), and the key's context.
- Validate output with the same CI checks as human work: placeholder parity, valid ICU syntax, max length per key.
- Store `machine: true` metadata so human reviewers can find unreviewed strings.

## CI checks (copy-paste)

Not run — check before use. Node 22+/24, no dependencies except `@formatjs/icu-messageformat-parser` for syntax validation.

```ts
// scripts/check-i18n.ts — run with: node --experimental-strip-types scripts/check-i18n.ts (Node 22.6+) or plain node on Node 24+
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";

const dir = "messages";
const base = "en";
const flatten = (o: Record<string, unknown>, p = ""): Record<string, string> =>
  Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = p ? `${p}.${k}` : k;
    if (k.startsWith("$")) return acc;
    if (typeof v === "string") acc[key] = v;
    else if (v && typeof v === "object") Object.assign(acc, flatten(v as Record<string, unknown>, key));
    return acc;
  }, {});

function argNames(msg: string): Set<string> {
  const out = new Set<string>();
  const walk = (els: MessageFormatElement[]) => {
    for (const el of els) {
      if ("value" in el && el.type !== TYPE.literal && el.type !== TYPE.pound) out.add(String(el.value));
      if ("options" in el) for (const opt of Object.values(el.options)) walk(opt.value);
      if ("children" in el) walk(el.children);
    }
  };
  walk(parse(msg, { ignoreTag: false }));
  return out;
}

const load = (l: string) => flatten(JSON.parse(readFileSync(join(dir, `${l}.json`), "utf8")));
const locales = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""));
const source = load(base);
let errors = 0;

for (const locale of locales.filter((l) => l !== base)) {
  const target = load(locale);
  for (const key of Object.keys(source)) {
    if (!(key in target)) { console.warn(`[${locale}] missing: ${key}`); continue; } // warn: fallback covers it
    try {
      const a = argNames(source[key]);
      const b = argNames(target[key]);
      const missing = [...a].filter((x) => !b.has(x));
      const extra = [...b].filter((x) => !a.has(x));
      if (missing.length || extra.length) {
        console.error(`[${locale}] ${key}: placeholder mismatch (missing ${missing}, extra ${extra})`);
        errors++;
      }
    } catch (e) {
      console.error(`[${locale}] ${key}: invalid ICU syntax: ${(e as Error).message}`);
      errors++;
    }
  }
  for (const key of Object.keys(target)) {
    if (!(key in source)) { console.error(`[${locale}] orphan key: ${key}`); errors++; }
  }
}
process.exit(errors ? 1 : 0);
```

Also worth adding:
- **Unused keys**: grep the source for each key (or use the library's extractor: `formatjs extract`, `lingui extract`, i18next-parser).
- **Pseudo-locale build**: generate `messages/en-XA.json` that wraps every string in brackets, accents letters and pads by 40%; run Playwright screenshots in that locale to catch truncation and hard-coded strings. See [[End-to-End Web Testing with Playwright]].
- **Hard-coded string lint**: `eslint-plugin-i18next` (`no-literal-string`) or the Lingui/FormatJS ESLint plugins, set to warn in JSX text.

## What great looks like
- [ ] Every public page URL contains its locale; the switcher keeps the user on the equivalent page.
- [ ] `<html lang>` and `dir` are correct on every page, including error pages.
- [ ] Self-canonical + reciprocal `hreflang` + `x-default`; sitemap includes alternates.
- [ ] No string concatenation for sentences; every count uses ICU plurals; every date, number and price goes through `Intl`.
- [ ] Explicit user choice persists (cookie/profile) and beats `Accept-Language`; no IP-based language.
- [ ] Root redirect is 302/307 and bots are never bounced between languages.
- [ ] Logical CSS properties only; RTL screenshot test passes; long-text pseudo-locale shows no clipping.
- [ ] CI fails on placeholder mismatches, invalid ICU and orphan keys.
- [ ] Emails, push notifications and PDFs use the recipient's saved locale and time zone.
- [ ] Legal pages per market are reviewed, not just machine-translated.
- [ ] Client bundles ship only the current locale's messages (namespaces or compiled functions).

## Worked example: Windows utility marketing site in EN/DE/JA (Astro 7)

Goal: a download site for a PC utility, in English, German and Japanese, static on Cloudflare.

1. `astro.config.mjs` with `locales: ["en","de","ja"]`, `prefixDefaultLocale: true`, `fallback: { ja: "en" }` for docs pages that are not translated yet.
2. `src/i18n/ui.ts` holds ~60 UI strings. `routes.ts` maps `pricing → { en: "pricing", de: "preise", ja: "pricing" }`; a `[lang]/[...slug].astro` page resolves slugs through the map, so the switcher can link `/de/preise` ↔ `/ja/pricing`.
3. Root `/index.astro` is a language chooser with three big links (works with no server); a `_redirects` rule is skipped deliberately to keep crawlers simple.
4. Prices: the product sells through a merchant of record; the page shows `formatters(lang).money(1999, "USD")` for `en`, EUR for `de`, JPY for `ja`, matching the checkout's localised price list. JPY has 0 minor digits, handled by `resolvedOptions().maximumFractionDigits`.
5. Japanese font: system stack `"Hiragino Sans", "Yu Gothic UI", "Noto Sans JP", sans-serif`; no web font for JA, so no multi-MB download.
6. SEO: Base layout emits self-canonical, three alternates and `x-default` → `/en/`. Sitemap integration emits alternates.
7. Changelog: release notes stay English-only under every locale with a visible "English only" label (`<span lang="en">`), instead of machine-translating each release.
8. CI: `check-i18n.ts` + a Playwright run that screenshots `/de/` and `/ja/` home and pricing at 375 px and 1280 px.

Result: three locales, zero client JS for i18n, ~40 KB HTML per page, every page indexable in its own language.

## Worked example 2: Discord bot dashboard (Next.js 16 + next-intl) with per-guild language

A Discord bot has a web dashboard; guild admins pick the language the *bot* speaks in their server, and each admin picks their own *dashboard* language.

- **Two separate settings.** `users.locale` (dashboard UI, defaults from Discord's `locale` field on the OAuth user object) and `guilds.locale` (bot messages in that server). Never conflate them.
- Dashboard routes are app routes (`/dashboard/[guildId]/settings`) and are not indexed, so next-intl runs with `localePrefix: "never"` for the app segment and reads the locale from the user profile in `getRequestConfig`; the public marketing pages under `[locale]` keep prefixes.
- Bot replies use the same ICU message files from a shared package (`packages/messages`) so the dashboard preview of "Welcome {user} to {server}!" renders exactly what the bot will send. The bot formats with `IntlMessageFormat` from `intl-messageformat` using the guild locale. Discord slash commands also support `name_localizations` and `description_localizations` per Discord locale code; generate those from the same files. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].
- Discord locale codes (`en-US`, `es-ES`, `pt-BR`, `zh-CN`) are BCP 47-like; map them to your supported list with a fallback (`es-419` → `es`).
- Moderation strings (ban reasons, audit log text) are stored in the language they were written in; don't re-translate history when a guild switches language.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| `count === 1 ? "item" : "items"` | Fails in Polish, Russian, Arabic, Welsh | ICU plural message or `Intl.PluralRules` |
| `t("hello") + name + t("welcome")` | Word order differs per language | One message with `{name}` placeholder |
| Language detected from IP or country | Language ≠ country | URL → explicit choice → `Accept-Language` |
| Auto-redirect every request by `Accept-Language` | Breaks shared links, hides pages from Google | Redirect only bare `/`, 302, never prefixed URLs |
| Canonical on `/de/page` pointing to `/en/page` | Google drops the German page | Self-canonical per locale |
| hreflang missing self or not reciprocal | Google ignores the whole set | Generate the full set from one config |
| Flags in the language switcher | Languages aren't countries | Native language names |
| `toLocaleDateString()` with no locale or zone on the server | Uses server locale/UTC; hydration mismatch | Pass locale and `timeZone` explicitly |
| `margin-left`/`left:` in components | Broken in RTL | Logical properties, Tailwind `ms-`/`me-`/`start-` |
| Loading all locales' JSON into the client bundle | Bloat grows with each language | Per-locale dynamic import, namespaces or Paraglide |
| Translating the price by converting currency at display time | Legal and checkout mismatch | Currency is a business setting; price lists per currency |
| HTML strings in translations rendered with `dangerouslySetInnerHTML` | XSS from vendor/community translations | Rich-text tags (`t.rich`, `<Trans>`) |

## FAQ

**Should the default language have a prefix?** Yes for new sites (`/en/`). It makes every locale symmetrical, simplifies middleware and lets you change the default later. Keep it unprefixed only to preserve existing English URLs.

**Do I need separate domains for SEO?** No. Path prefixes with correct hreflang rank fine. ccTLDs help mainly with local trust in some markets.

**How many languages first?** Look at analytics and store data. For PC software and games, German, French, Spanish, Brazilian Portuguese, Japanese, Simplified Chinese and Russian are common early picks; Steam's own language stats are a good signal for games. See [[Localisation Planning as a Roadmap Item]].

**Translate the whole site or just key pages?** Home, pricing, download, onboarding and checkout first. Docs can fall back to English with a banner.

**How do I handle a language with no translation for a key?** Fall back to the base language at runtime (all libraries do this) but log/report missing keys in CI so they are visible.

**Can I let users pick a different date format from their language?** Yes: store `locale` (language) and optionally `regionalFormat` (e.g. `en-GB` for an English speaker in Europe). Pass `regionalFormat` to `Intl.*` and `locale` to messages.

## Pitfalls
- **Hydration mismatch from dates and numbers.** Server formats in UTC/en, client in local zone. Fix: same locale + time zone on both, or format on client only, or `suppressHydrationWarning` on a single `<time>` element as a last resort.
- **Static export with middleware-based routing.** Next.js `output: "export"` cannot run middleware/proxy; next-intl then needs a static-friendly setup (prefixes always, client-side root redirect). Check its static export docs.
- **Caching keyed only on path.** If your CDN caches `/` and you vary by `Accept-Language`, add `Vary: Accept-Language` or (better) don't vary `/` at all.
- **Search inside the site** must index each locale separately (Pagefind supports multilingual indexes by `lang` attribute).
- **Sorting user lists with `<`** gives byte order. Use `Intl.Collator`.
- **Truncating with `slice()`** cuts emoji and combining characters. Use `Intl.Segmenter` by grapheme.
- **Uppercasing**: `"i".toUpperCase()` in Turkish should be "İ"; use `toLocaleUpperCase(locale)` or avoid `text-transform: uppercase` for critical text (CSS uses the element's `lang`, so set it).
- **Form validation**: names don't have first/last in every culture; postcodes and phone formats vary. Use one "Full name" field and libphonenumber-js for phones. See [[Forms and Validation with React Hook Form and Zod]] and [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]].

## Unverified / changes fast
- next-intl 4.x exact file names for Next.js 16 (`proxy.ts` vs `middleware.ts`) and the TypeScript augmentation interface name: **check next-intl docs** (4.0 announced 2025-03-12; later 4.x minors exist).
- Paraglide JS 2 `strategy` option names and plural/variant syntax: **unverified** beyond the README (2.21.0 README checked 2026-12-01: `paraglideVitePlugin({ project, outdir })`, `paraglideMiddleware`, `getLocale`, `setLocale`, `locales`, `m.key({ params })`).
- Astro 7 `i18n` option names (`routing.prefixDefaultLocale`, `redirectToDefaultLocale`, `fallback`, `astro:i18n` helpers) carried from Astro 4–6 docs; **re-check** against Astro 7 docs.
- `Intl.Locale.prototype.getTextInfo` support (Firefox status) — **check MDN/Baseline**.
- Lingui 5 and i18next current majors — not re-checked on 2026-12-01.

## Real-world references
- Astro docs site and Starlight: per-locale folders, fallback content banners.
- MDN Web Docs: path-prefixed locales (`/en-US/`, `/de/`), "this page was translated from English" banners with source-date tracking.
- Stripe docs and marketing site: locale prefixes and native-name language picker.
- Discord: client language independent of server language; slash command localisations per Discord locale.

## Sources
- Paraglide JS README (unpkg, `@inlang/paraglide-js@2.21.0`) — API names `paraglideVitePlugin`, `paraglideMiddleware`, `m.*` functions; checked 2026-12-01.
- npm notice on `@inlang/paraglide-next` — adapter deprecated; Paraglide 2 needs no Next.js adapter; checked 2026-12-01.
- next-intl.dev blog "next-intl 4.0" (2025-03-12) — typed locales, ESM-only; checked 2026-12-01.
- MDN `Intl` reference (DateTimeFormat, NumberFormat, PluralRules, RelativeTimeFormat, ListFormat, Collator, Segmenter, DisplayNames) — general behaviour; not re-checked per browser on 2026-12-01.
- Google Search Central "Tell Google about localized versions of your page" — hreflang rules (self + reciprocal + x-default); from prior vault research, not re-fetched.
- Unicode CLDR plural rules — plural categories per language.

## Related
- [[Web Development MOC]] · [[Choosing a Web Stack in 2026]] · [[SEO and Metadata]] · [[Static Sites, Docs and Blogs]]
- [[Data Fetching and State on the Web]] · [[Forms and Validation with React Hook Form and Zod]] · [[Tailwind CSS v4 and Component Libraries]]
- [[Localisation Layout - RTL and Text Expansion]] · [[Localisation and Translation Tools]] · [[Localisation Planning as a Roadmap Item]] · [[Localising the Store Page and Pricing]]
- [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Localisation for Desktop Apps]] · [[Localisation of Roblox Games]]
- [[Transactional Email for Apps]] · [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] · [[End-to-End Web Testing with Playwright]]
