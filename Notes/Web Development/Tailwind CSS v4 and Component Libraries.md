---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, tailwind, css, components, shadcn]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "How to set up and theme Tailwind CSS v4 (CSS-first @theme config) and pick a component layer: shadcn/ui (Base UI default since 2026-07), Radix, Base UI, React Aria or daisyUI, with full config files."
use-when: ["adding Tailwind to Astro, Next.js or Vite", "migrating a tailwind.config.js project to v4", "theming a site with brand colours and dark mode", "choosing between shadcn/ui, daisyUI and headless libraries"]
stack: [tailwindcss, shadcn-ui, radix, base-ui, react-aria, daisyui, react]
level: intermediate
verified: 2026-12-01
---

# Tailwind CSS v4 and Component Libraries

> [!summary] TL;DR
> - **Tailwind v4** (4.0 in 2025-01; **4.3.5** is the latest release, 2026-11-06, confirmed on GitHub releases 2026-12-01) is configured **in CSS**: `@import "tailwindcss";` plus an `@theme { }` block. No `tailwind.config.js` needed.
> - Install with the **Vite plugin** (`@tailwindcss/vite`) for Astro/Vite/SvelteKit, **PostCSS** (`@tailwindcss/postcss`) for Next.js, or the **webpack plugin** added in 4.2.
> - **shadcn/ui** copies component source into your repo. Since **2026-07-02** new projects default to **Base UI** primitives; Radix is still fully supported (`--base radix`), and React Aria is an option.
> - Want ready-made class names with no React? **daisyUI 5** (`@plugin "daisyui";`). Want full control? **Base UI** or **React Aria** headless + your own Tailwind classes.
> - Put brand colours in OKLCH tokens once, map them in `@theme`, and dark mode becomes one variable swap.

## Use this note when
- You are styling a new site and want the standard 2026 setup.
- A tutorial shows `tailwind.config.js` with `content: [...]` and you are on v4.
- You need accessible dialogs, menus, comboboxes and tabs without writing them from scratch.

Read instead: [[Modern HTML and CSS Features]] for the raw CSS features Tailwind compiles to, [[Design Systems and Tokens]] for naming tokens, [[Web and SaaS UI References]] for what good SaaS UI looks like.

## What changed in v4 (vs v3)
| v3 | v4 |
|---|---|
| `tailwind.config.js` with `theme.extend` | `@theme { --color-brand: ...; }` in CSS |
| `content: ["./src/**/*.tsx"]` | Automatic source detection (respects `.gitignore`); add paths with `@source` |
| `@tailwind base; @tailwind components; @tailwind utilities;` | `@import "tailwindcss";` |
| `darkMode: "class"` | `@custom-variant dark (&:where(.dark, .dark *));` |
| Plugins in JS config | `@plugin "package-name";` in CSS |
| Custom utilities via plugin | `@utility name { ... }` |
| PostCSS + autoprefixer | Built-in (Lightning CSS); autoprefixer not needed |
| Colours in RGB/HSL | Default palette in OKLCH |
| Browsers: older ones OK | Needs Safari 16.4+, Chrome 111+, Firefox 128+ |

v4.1 added text-shadow and mask utilities; v4.2 (2026-02-18) added a first-class webpack plugin, four new default colour palettes and more logical-property utilities.

## Setup

Not run — check before use.

### Vite / Astro / SvelteKit
```bash
npm install tailwindcss @tailwindcss/vite
```
```ts
// vite.config.ts  (Astro: put the plugin in astro.config.mjs → vite.plugins)
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```
```js
// astro.config.mjs — or just run: npx astro add tailwind
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  vite: { plugins: [tailwindcss()] },
});
```

### Next.js 16 (PostCSS)
`create-next-app --yes` already does this. Manually:
```bash
npm install tailwindcss @tailwindcss/postcss
```
```js
// postcss.config.mjs
export default { plugins: { "@tailwindcss/postcss": {} } };
```

### The main stylesheet (any framework)
```css
/* src/styles/global.css  (Next.js: app/globals.css) */
@import "tailwindcss";

/* Optional: scan a package that ships Tailwind classes */
@source "../node_modules/@my-org/ui";

/* Class-based dark mode, toggled by <html class="dark"> */
@custom-variant dark (&:where(.dark, .dark *));

/* 1. Raw brand tokens (light) */
:root {
  --brand-50:  oklch(97% 0.02 150);
  --brand-500: oklch(68% 0.19 150);   /* similar to #22C55E */
  --brand-700: oklch(50% 0.15 150);
  --surface:   oklch(99% 0 0);
  --ink:       oklch(21% 0.02 260);   /* similar to #0F172A */
}
/* 2. Dark overrides */
.dark {
  --surface: oklch(17% 0.02 260);
  --ink:     oklch(96% 0.01 260);
}

/* 3. Expose tokens as Tailwind utilities: bg-brand-500, text-ink, bg-surface ... */
@theme inline {
  --color-brand-50:  var(--brand-50);
  --color-brand-500: var(--brand-500);
  --color-brand-700: var(--brand-700);
  --color-surface:   var(--surface);
  --color-ink:       var(--ink);
}

/* 4. Static theme values */
@theme {
  --font-display: "Inter Variable", ui-sans-serif, system-ui, sans-serif;
  --radius-card: 1rem;
  --breakpoint-3xl: 120rem;
  --animate-fade-up: fade-up 0.4s ease-out both;
  @keyframes fade-up { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
}

/* 5. A custom utility */
@utility glass {
  background: color-mix(in oklch, var(--surface), transparent 30%);
  backdrop-filter: blur(16px) saturate(140%);
  border: 1px solid color-mix(in oklch, var(--ink), transparent 88%);
}

/* 6. Component-level classes when you really need them */
@layer components {
  .btn-primary { @apply inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2; }
}
```
`@theme inline` makes the utility reference the variable (so `.dark` overrides work). Plain `@theme` bakes the value in.

### Dark mode toggle without a flash
```html
<!-- In <head>, before CSS paints -->
<script>
  try {
    const t = localStorage.getItem("theme");
    const dark = t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", dark);
  } catch {}
</script>
```

## Component libraries

| Library | What it is | Styling | Best for |
|---|---|---|---|
| **shadcn/ui** | CLI that copies component source (Button, Dialog, Command, Data Table...) into `components/ui` | Tailwind + CSS variables | React apps and SaaS dashboards where you want to own the code |
| **Base UI** (`@base-ui/react`) | Headless, accessible primitives from the Radix/MUI/Floating UI people; shadcn's default base since 2026-07-02 | Bring your own | Custom design systems |
| **Radix Primitives** | Headless accessible primitives; shadcn's original base | Bring your own | Existing shadcn projects; huge example base |
| **React Aria** (Adobe) | Hooks + components with the strongest a11y and i18n | Bring your own (has Tailwind starter) | Complex widgets: date pickers, comboboxes, drag-and-drop |
| **daisyUI 5** | Tailwind plugin with semantic classes (`btn`, `card`, `modal`) and themes | Pure CSS | Astro/HTML sites, any framework, fast prototypes |
| **Headless UI** | Tailwind Labs' headless set | Bring your own | Small React/Vue sets |
| **Starlight / Astro components** | Docs UI | Built-in | Docs sites ([[Static Sites, Docs and Blogs]]) |

### shadcn/ui setup
Not run — check before use.
```bash
# New project: Base UI is pre-selected; pass --base radix to keep Radix
npx shadcn@latest init
npx shadcn@latest init --base radix

# Add components (copied into components/ui/)
npx shadcn@latest add button card dialog dropdown-menu input label form sonner

# Browse blocks (login pages, dashboards, pricing sections)
npx shadcn@latest add login-03
```
shadcn's theme uses variables such as `--background`, `--foreground`, `--primary`, `--primary-foreground`, `--muted`, `--border`, `--ring`, `--radius`, defined in `:root` and `.dark` in OKLCH and mapped through `@theme inline`. Change those, not the component files, to rebrand.

```tsx
// Using a shadcn button + dialog (Base UI or Radix underneath, same API surface in your code)
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function UpgradeDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button />}>Upgrade to Pro</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Pro features</DialogTitle></DialogHeader>
        <p className="text-muted-foreground">Unlimited profiles, hotkeys and cloud sync.</p>
      </DialogContent>
    </Dialog>
  );
}
```
Note: Base UI uses a `render` prop where Radix used `asChild`. If your project is Radix-based, write `<DialogTrigger asChild><Button>…</Button></DialogTrigger>`. **Check which base your `components.json` says before copying examples.**

### daisyUI 5 setup
```bash
npm install -D daisyui@latest
```
```css
@import "tailwindcss";
@plugin "daisyui" { themes: light --default, dark --prefersdark, synthwave; }
```
```html
<button class="btn btn-primary">Download</button>
<div class="card bg-base-200 shadow-xl"><div class="card-body">…</div></div>
```

## Decision guide

| Situation | Pick |
|---|---|
| React SaaS dashboard | shadcn/ui (Base UI default) |
| Already on shadcn with Radix | Stay on Radix; no migration needed |
| Astro marketing site, mostly static | Tailwind + a few hand-written components; daisyUI if you want speed |
| Heavy forms, date ranges, tables with keyboard support | React Aria (or shadcn + TanStack Table) |
| Gaming-style neon/glass look | Tailwind custom `@utility` classes + tokens (see [[Animation and Cool Effects on the Web]]) |
| No build step | Plain CSS with layers (see [[Modern HTML and CSS Features]]) |

## Checklist
- [ ] One stylesheet with `@import "tailwindcss";` imported once in the root layout
- [ ] Brand tokens defined once in OKLCH; `@theme inline` mapping
- [ ] Dark mode variant + no-flash script
- [ ] Focus rings visible on every interactive component (`focus-visible:`)
- [ ] `prettier-plugin-tailwindcss` (or Biome sorting) so class order stays stable
- [ ] Checked `components.json` base (Base UI vs Radix) before pasting examples

## Quick reference
| Want | v4 syntax |
|---|---|
| Arbitrary value | `w-[37rem]`, `bg-(--brand-500)` (v4 shorthand for `var()`) |
| Container query | `@container` on parent, `@md:grid-cols-2` on child |
| `:has()` | `has-[img]:grid` |
| Group/peer | `group-hover:opacity-100`, `peer-invalid:text-red-600` |
| Starting style | `starting:opacity-0` |
| Not | `not-hover:opacity-80` |
| 3D | `rotate-x-12`, `perspective-distant` |
| Gradient | `bg-linear-to-r from-brand-500 to-cyan-400`, `bg-radial`, `bg-conic` |
| Text shadow (4.1+) | `text-shadow-lg` |
| Mask (4.1+) | `mask-b-from-50%` |

## What v4.3 added (2026-05-08) and current patch level
- **v4.3.0** (2026-05-08): first-party **scrollbar utilities** (`scrollbar-thin`, `scrollbar-none`, scrollbar colour utilities mapping to `scrollbar-width` / `scrollbar-color`), **`zoom-*` utilities** for the CSS `zoom` property, and a more flexible **`@variant`** inside your own CSS (nest variants, use them in `@utility`). Third-party write-ups also mention `font-features-*` — **unverified**.
- **Patches:** **v4.3.5 on 2026-11-06** (perf fix for many functional variants, `color-mix()` and CSS comment handling; release confirmed on GitHub 2026-12-01, change list from a release tracker). Check `npm view tailwindcss version` before pinning.
- **Support policy:** Tailwind only supports the latest minor. 4.2 stopped getting fixes when 4.3 shipped (endoflife.date), so keep `^4.3.0` and update monthly.

```css
/* v4.3 scrollbar + variant usage. Not run — check before use. */
.log-panel { @apply scrollbar-thin; scrollbar-color: var(--brand-500) transparent; }

@utility card-hover {
  transition: translate .15s;
  @variant hover { translate: 0 -2px; }
  @variant motion-reduce { transition: none; }
}
```

## Migrating a v3 project
Not run — check before use.
```bash
# Official codemod: updates deps, converts tailwind.config.js to @theme, renames classes
npx @tailwindcss/upgrade
# needs Node 20+; run on a clean git branch so you can diff the result
```
Class renames the codemod handles (check the diff anyway):

| v3 | v4 |
|---|---|
| `shadow-sm` / `shadow` | `shadow-xs` / `shadow-sm` (scale shifted one step) |
| `rounded-sm` / `rounded` | `rounded-xs` / `rounded-sm` |
| `blur-sm` / `blur` | `blur-xs` / `blur-sm` |
| `outline-none` | `outline-hidden` (new `outline-none` really sets `outline-style: none`) |
| `ring` (3px, blue) | `ring-3`; default `ring` is now 1px `currentColor` |
| `bg-opacity-50` | `bg-black/50` (opacity modifiers) |
| `flex-shrink-0` / `flex-grow` | `shrink-0` / `grow` |
| `!flex` (important prefix) | `flex!` (suffix) |
| Default border colour gray-200 | `currentColor` — add a base rule if you relied on gray |

Things the codemod cannot do: dynamic class strings built at runtime, JS plugins with no v4 equivalent, and `theme()` calls inside JS. Search for `theme(` and `resolveConfig` and replace with CSS variables (`var(--color-brand-500)`), which are now always emitted.

### Monorepos and shared UI packages
- Source detection only scans the app that imports Tailwind. A shared `packages/ui` needs `@source "../../packages/ui/src";` in the app's stylesheet.
- Ship tokens from the shared package as a CSS file (`@import "@acme/ui/theme.css";`) that contains only `@theme` blocks, so every app gets the same utilities. See [[Template - TypeScript Monorepo]].
- With pnpm 12, Tailwind's native `@tailwindcss/oxide` binary is a dependency with a build/postinstall step; if install warns that builds were skipped, add it (and `esbuild`, `sharp` if used) to `allowBuilds` in `pnpm-workspace.yaml` — exact key behaviour **unverified** per package.

### Class sorting and linting
- **Prettier:** `prettier-plugin-tailwindcss`; point it at the CSS entry with `"tailwindStylesheet": "./src/styles/global.css"` in `.prettierrc` (v4 has no JS config to read).
- **Biome 2.6:** `"preset": "recommended"` plus the nursery `useSortedClasses` rule sorts classes in `class`/`className` and `clsx()` calls — rule name and status **unverified** for 2.6; check `biome explain useSortedClasses`.
- **Merging classes in components:** `clsx` + `tailwind-merge` v3 (the v3 line supports Tailwind v4 class names) behind a `cn()` helper, which is what shadcn generates in `lib/utils.ts`.

## Worked example
**Goal:** brand the website of Streakly, an example habit-tracker app (landing, pricing, help), with Tailwind v4 + shadcn/ui on Next.js 16, dark-first, with a calm, focused palette.

Not run — check before use.

**Step 1 — create and add Tailwind + shadcn.**
```bash
npx create-next-app@latest streakly-site --yes   # TS, App Router, Tailwind v4, ESLint
cd streakly-site
npx shadcn@latest init                            # Base UI base, writes components.json + app/globals.css tokens
npx shadcn@latest add button card badge tabs accordion dialog sonner
```

**Step 2 — replace the generated colour tokens with the brand.** Keep shadcn's variable names; only change values.
```css
/* app/globals.css (excerpt) */
:root {
  --background: oklch(99% 0.003 250);
  --foreground: oklch(22% 0.03 255);        /* ~ #111827 */
  --primary: oklch(55% 0.17 255);           /* ~ #2563EB calm blue */
  --primary-foreground: oklch(98% 0 0);
  --muted: oklch(96% 0.01 255);
  --muted-foreground: oklch(48% 0.02 255);
  --border: oklch(91% 0.01 255);
  --ring: oklch(55% 0.17 255);
  --success: oklch(65% 0.15 155);           /* "habit done" green */
  --radius: 0.75rem;
}
.dark {
  --background: oklch(16% 0.02 255);
  --foreground: oklch(96% 0.01 255);
  --primary: oklch(70% 0.14 255);
  --muted: oklch(22% 0.02 255);
  --muted-foreground: oklch(72% 0.02 255);
  --border: oklch(30% 0.02 255);
}
@theme inline {
  --color-success: var(--success);
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
}
```
Load Inter with `next/font/google` (`variable: "--font-inter"`) so the font is self-hosted and does not hit Google at runtime — this matters for a product that promises privacy (see [[Web Analytics, Privacy and Cookie Consent]]).

**Step 3 — a pricing card built from shadcn parts.**
```tsx
// components/pricing-card.tsx
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Plan = { name: string; price: string; period: string; features: string[]; featured?: boolean; href: string };

export function PricingCard({ plan }: { plan: Plan }) {
  return (
    <Card className={cn("flex flex-col", plan.featured && "border-primary shadow-lg ring-1 ring-primary")}>
      <CardHeader>
        {plan.featured && <Badge className="w-fit">Most popular</Badge>}
        <CardTitle className="text-xl">{plan.name}</CardTitle>
        <p className="text-4xl font-bold tabular-nums">
          {plan.price}<span className="text-base font-normal text-muted-foreground">/{plan.period}</span>
        </p>
      </CardHeader>
      <CardContent className="grow">
        <ul className="space-y-2 text-sm">
          {plan.features.map((f) => (
            <li key={f} className="flex gap-2"><span aria-hidden className="text-success">✓</span>{f}</li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button className="w-full" variant={plan.featured ? "default" : "outline"} render={<a href={plan.href} />}>
          Choose {plan.name}
        </Button>
      </CardFooter>
    </Card>
  );
}
```
`render={<a … />}` is the Base UI pattern; on a Radix base use `asChild` and put the `<a>` inside.

**Step 4 — responsive grid with a container query, not a breakpoint.**
```tsx
<section className="@container">
  <div className="grid gap-6 @3xl:grid-cols-3">{plans.map((p) => <PricingCard key={p.name} plan={p} />)}</div>
</section>
```

**Step 5 — dark-first.** Add `className="dark"` to `<html>` by default and the no-flash script from above (or `next-themes`), so the page never flashes white for a user at night.

**Step 6 — verify.** Run Lighthouse and axe: check `muted-foreground` on `muted` passes 4.5:1 in both themes ([[Web Accessibility WCAG 2.2 AA]]), and check the CSS file size stays under ~30 KB gzipped ([[Web Performance and Core Web Vitals]]).

## Pitfalls
- **Not adding `@source` for a shared package** — its classes silently vanish in production builds.
- **Pinning an old minor** (e.g. 4.2.x) — it gets no more fixes once a new minor ships.
- **Running the v3→v4 codemod on a dirty tree** — you cannot review its class renames.
- **Copying v3 config** (`tailwind.config.js` with `content`) into a v4 project. It is ignored unless you add `@config "./tailwind.config.js";`.
- **Using `@theme` (not `inline`) for variables that change in dark mode** — the value is frozen.
- **Dynamic class names** like `` `bg-${color}-500` `` are not detected. Use a lookup object with full class strings.
- **Old browsers**: v4 needs Safari 16.4+. If you must support older iOS, stay on v3.4.
- **Mixing Radix `asChild` examples into a Base UI project** — props differ (`render`).
- **Over-applying `@apply`** until you have rewritten Bootstrap. Prefer components in React/Astro files.

## FAQ
**Do I need `tailwind.config.js` at all in v4?** No. Everything lives in CSS (`@theme`, `@plugin`, `@utility`, `@source`). Keep a JS config only for a legacy plugin, loaded with `@config`.

**Tailwind or plain CSS for an Astro marketing site?** Tailwind is faster to write and keeps CSS small because only used classes ship. Plain CSS with layers ([[Modern HTML and CSS Features]]) is fine for a five-page site if you prefer it.

**shadcn/ui on Astro?** It works inside React islands (`npx astro add react`, then shadcn init with the Astro template), but every component ships React to the browser. For static sections use Astro components with the same Tailwind tokens.

**Base UI or Radix for a new shadcn project?** Base UI, the default since 2026-07-02, unless you depend on many Radix-based third-party blocks. Both are accessible; the main code difference is `render` vs `asChild`.

**How do I share colours with the Windows app?** Export the OKLCH tokens to hex in one JSON file and generate both the CSS and the XAML/WPF resource dictionary from it — see [[Design Systems and Tokens]].

**Why are my custom colours not working in dark mode?** You used `@theme` instead of `@theme inline`, so the value was frozen at build time.

**Is daisyUI fine for a paid product site?** Yes for speed, but its themes look familiar; override the theme colours and radius so the site does not look like a template.

**Which Tailwind version should an AI assume?** v4.3.x (2026-11). If a snippet uses `@tailwind base` or `tailwind.config.js` `content`, it is v3 and needs converting.

## What great looks like
A Tailwind + component-library build is "done" when every item below can be checked in the code or the browser:
- [ ] **One token source.** Colours, radius, fonts and motion durations live in `:root` / `.dark` variables and one `@theme inline` map. No hex values in component files (search `#[0-9a-fA-F]{3,6}` in `src/components` returns nothing but SVG).
- [ ] **Semantic names, not palette names, in components.** `bg-primary`, `text-muted-foreground`, `border-border`, not `bg-blue-600`. Rebranding is a token edit.
- [ ] **Every interactive element has hover, focus-visible, active, disabled and (where relevant) loading and error states** — see [[Component State Matrix]].
- [ ] **Variants are typed.** Buttons, badges and alerts use `cva` (or `tailwind-variants`) so `variant="destructive" size="sm"` autocompletes and wrong values fail type-checking.
- [ ] **Both themes pass contrast.** Body text 4.5:1, large text and UI borders that carry meaning 3:1, checked for light and dark ([[Web Accessibility WCAG 2.2 AA]]).
- [ ] **Layouts use container queries for components and media queries only for page shells.**
- [ ] **CSS output is small.** Production CSS under ~30 KB gzipped for a marketing site, under ~60 KB for a dashboard. If larger, look for `@source` scanning `node_modules` or a giant safelist.
- [ ] **No layout shift from theme or fonts**: no-flash theme script, `next/font` or Astro Fonts API.
- [ ] **Class order is machine-sorted** (Prettier plugin or Biome) and long class lists are split into variants, not copy-pasted.

## Token architecture that scales
Three layers keep a design system sane. Components only ever use layer 2 or 3.

| Layer | Example | Lives in | Changes when |
|---|---|---|---|
| 1. Primitive | `--blue-600: oklch(55% 0.17 255)` | `:root` | The palette is redesigned |
| 2. Semantic | `--primary: var(--blue-600)`, `--destructive`, `--surface-raised` | `:root` and `.dark` | Theme switches (light/dark/brand) |
| 3. Component (optional) | `--sidebar-width: 16rem`, `--button-radius` | Component CSS or `@theme` | One component is tuned |

Not run — check before use.
```css
/* app/globals.css — a complete shadcn-compatible token set plus extras most sites need */
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.55 0.17 255);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.50 0 0);        /* keep >= 4.5:1 on --background */
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.3);
  --success: oklch(0.62 0.15 155);
  --warning: oklch(0.80 0.15 85);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.55 0.17 255);
  --chart-1: oklch(0.65 0.20 40);
  --chart-2: oklch(0.60 0.12 185);
  --chart-3: oklch(0.40 0.07 230);
  --ease-out-quint: cubic-bezier(0.22, 1, 0.36, 1);
}
.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.205 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.70 0.14 255);
  --primary-foreground: oklch(0.145 0 0);
  --secondary: oklch(0.27 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.27 0 0);
  --muted-foreground: oklch(0.72 0 0);
  --accent: oklch(0.27 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.70 0.19 22);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.70 0.14 255);
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --ease-snappy: var(--ease-out-quint);
}

@theme {
  /* Fluid type: one step scales between phone and desktop without breakpoints */
  --text-hero: clamp(2.5rem, 1.6rem + 4vw, 4.5rem);
  --text-hero--line-height: 1.05;
  --text-hero--letter-spacing: -0.03em;
  --text-lede: clamp(1.125rem, 1rem + 0.5vw, 1.375rem);
  --text-lede--line-height: 1.5;
}

@layer base {
  * { @apply border-border outline-ring/50; }
  body { @apply bg-background text-foreground antialiased; }
  :focus-visible { @apply outline-2 outline-offset-2 outline-ring; }
}

/* v4 removed the container config: define the container you want */
@utility container {
  margin-inline: auto;
  padding-inline: 1rem;
  max-width: 80rem;
  @variant sm { padding-inline: 1.5rem; }
}
```
Use it as `text-hero`, `text-lede`, `ease-snappy`, `rounded-xl`, `bg-card`, `text-success`.

### Extra brand themes with one attribute
For white-label dashboards or per-game colour schemes, add more themes as attribute selectors; `@theme inline` keeps working because it only references variables.
```css
[data-theme="ember"] { --primary: oklch(0.68 0.19 40); --ring: oklch(0.68 0.19 40); }
[data-theme="mint"]  { --primary: oklch(0.72 0.14 165); --ring: oklch(0.72 0.14 165); }
```
`<div data-theme="ember">…</div>` re-themes a subtree (a preview card in a theme picker) without touching the rest of the page.

## Typed variants with `cva`
shadcn's own components use `class-variance-authority`. Write your own components the same way so variants are typed and merged correctly.

Not run — check before use.
```tsx
// components/ui/status-badge.tsx
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";   // or: import { cn } from "cn" (shadcn's standalone package since 2026-09)

const badge = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums transition-colors",
  {
    variants: {
      tone: {
        neutral: "border-border bg-muted text-muted-foreground",
        success: "border-success/30 bg-success/10 text-success",
        warning: "border-warning/40 bg-warning/15 text-foreground",
        danger:  "border-destructive/30 bg-destructive/10 text-destructive",
      },
      pulse: { true: "before:size-1.5 before:rounded-full before:bg-current before:animate-pulse before:content-['']", false: "" },
    },
    defaultVariants: { tone: "neutral", pulse: false },
  },
);

type Props = React.ComponentProps<"span"> & VariantProps<typeof badge>;
export function StatusBadge({ className, tone, pulse, ...props }: Props) {
  return <span data-slot="status-badge" className={cn(badge({ tone, pulse }), className)} {...props} />;
}
// <StatusBadge tone="success" pulse>Online</StatusBadge>
```
Rules: put layout (margin, width) on the caller via `className`, not in the variant; keep colour and shape in the variant. `cn()` (tailwind-merge) makes `className="px-4"` override the variant's `px-2.5` instead of both applying.

### Loading button that does not jump
```tsx
// Keeps the label in place so the button width never changes while pending. Not run — check before use.
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} className="relative">
      <span className={pending ? "invisible" : undefined}>{children}</span>
      {pending && <Loader2 aria-hidden className="absolute size-4 animate-spin" />}
      <span className="sr-only" aria-live="polite">{pending ? "Saving" : ""}</span>
    </Button>
  );
}
```

## Layout recipes in Tailwind v4
Not run — check before use.

**1. App shell: sidebar + sticky header + scrolling content** (dashboards, admin panels).
```tsx
<div className="grid min-h-dvh lg:grid-cols-[16rem_1fr]">
  <aside className="hidden border-r bg-card lg:block">
    <nav aria-label="Main" className="sticky top-0 flex h-dvh flex-col gap-1 overflow-y-auto p-3">…</nav>
  </aside>
  <div className="flex min-w-0 flex-col">                      {/* min-w-0 stops wide tables blowing out the grid */}
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">…</header>
    <main id="main" className="flex-1 p-4 lg:p-8">…</main>
  </div>
</div>
```
With shadcn, `npx shadcn@latest add sidebar` gives `SidebarProvider`, `Sidebar`, `SidebarInset` and `SidebarTrigger` that already handle collapse-to-icons, mobile sheet and the keyboard shortcut.

**2. Readable article with full-bleed breakouts** (blogs, docs, changelogs).
```tsx
<article className="grid grid-cols-[1fr_min(65ch,calc(100%-2rem))_1fr] [&>*]:col-start-2">
  <h1 className="text-hero font-bold">…</h1>
  <p>…</p>
  <figure className="col-span-full! bg-muted py-8">…full-width screenshot…</figure>
</article>
```

**3. Bento feature grid** (landing pages) that collapses cleanly.
```tsx
<section className="@container">
  <div className="grid auto-rows-[minmax(11rem,auto)] gap-4 @2xl:grid-cols-3">
    <div className="rounded-xl border bg-card p-6 @2xl:col-span-2 @2xl:row-span-2">Hero feature</div>
    <div className="rounded-xl border bg-card p-6">Feature</div>
    <div className="rounded-xl border bg-card p-6">Feature</div>
    <div className="rounded-xl border bg-card p-6 @2xl:col-span-3">Wide feature</div>
  </div>
</section>
```

**4. Auto-fit card grid with no breakpoints.**
```tsx
<ul className="grid grid-cols-[repeat(auto-fill,minmax(min(18rem,100%),1fr))] gap-6">…</ul>
```

**5. Sticky table header + horizontal scroll that keeps the page from scrolling sideways.**
```tsx
<div className="relative max-h-[70dvh] overflow-auto rounded-lg border">
  <table className="w-full text-sm">
    <thead className="sticky top-0 bg-muted/95 backdrop-blur">…</thead>
    <tbody className="[&_tr:nth-child(even)]:bg-muted/40">…</tbody>
  </table>
</div>
```

**6. Centred auth card with a decorative background that never steals focus.**
```tsx
<main className="relative grid min-h-dvh place-items-center overflow-hidden p-4">
  <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklch,var(--primary)_25%,transparent),transparent)]" />
  <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-xl">…</div>
</main>
```

## Second worked example: a Discord bot dashboard
**Goal:** the web dashboard for an example moderation and levelling Discord bot: sign in with Discord, pick a server, edit settings (welcome message, log channel, level-up rewards). Next.js 16 + Tailwind v4 + shadcn (Base UI). Bot architecture and permissions are in [[Discord Bot Architecture and Scaling]] and [[Discord Bot Security, Permissions and Abuse Prevention]].

Not run — check before use.

**Step 1 — scaffold and pull in the blocks.**
```bash
npx create-next-app@latest botdash --yes
cd botdash
npx shadcn@latest init
npx shadcn@latest add sidebar card switch select input textarea label tabs badge skeleton sonner avatar dropdown-menu
```

**Step 2 — a Discord-adjacent theme without copying Discord.** Use a neutral dark surface and the bot's own brand colour; Discord's trademark guidelines do not allow presenting your site as Discord. Brand via tokens only:
```css
.dark { --primary: oklch(0.66 0.17 275); --background: oklch(0.18 0.01 270); --card: oklch(0.22 0.01 270); }
```

**Step 3 — server picker as a responsive grid of cards** (layout recipe 4), each card showing the guild icon, name and a `StatusBadge` (`tone="success"` when the bot is in the server, `"neutral"` with an "Invite" button when not). Guild icons come from Discord's CDN, so add `cdn.discordapp.com` to `images.remotePatterns` in `next.config.ts` and to `img-src` in the CSP.

**Step 4 — the settings page uses the app shell** (recipe 1) with the shadcn `Sidebar` listing sections (General, Moderation, Levels, Logs) and `Tabs` inside each section. Each settings group is a `Card` with a `Switch` in the header so a whole module can be turned off.

**Step 5 — save bar pattern.** Instead of a Save button per card, show a sticky bottom bar only when the form is dirty, like the official Discord client and many top bot dashboards ([[Discord Bot Teardowns - What the Top Bots Do Right]]):
```tsx
<div role="region" aria-label="Unsaved changes"
     className={cn("fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-2xl items-center justify-between gap-4 rounded-xl border bg-popover p-3 shadow-2xl transition-all duration-200 ease-snappy",
       dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")}>
  <p className="text-sm">You have unsaved changes.</p>
  <div className="flex gap-2"><Button variant="ghost" onClick={reset}>Reset</Button><SubmitButton pending={pending}>Save</SubmitButton></div>
</div>
```
Use `motion-reduce:transition-none` on the bar for users who prefer reduced motion.

**Step 6 — server-side authorisation.** Every Server Action checks that the signed-in user has the Manage Server permission on that guild (fetched from Discord with the user's token, cached briefly) before writing. Hiding the page is not authorisation.

**Step 7 — empty and loading states.** `Skeleton` cards matching the final layout while guilds load; an empty state with "Invite the bot to a server" when the user manages none ([[Illustration and Empty-State Art Direction]]).

**Step 8 — verify.** Keyboard through the sidebar and save bar; check `muted-foreground` on `card` in dark mode passes 4.5:1; confirm production CSS is under ~60 KB gzipped.

## Common AI mistakes with Tailwind v4 and shadcn
| Mistake | Fix |
|---|---|
| Generating `tailwind.config.js` with `content` and `@tailwind base` | v4: `@import "tailwindcss";` and `@theme` in CSS |
| `bg-blue-600 text-white` inside shared components | Use semantic tokens (`bg-primary text-primary-foreground`) |
| Building class names from strings (`` `text-${tone}-600` ``) | Map each value to a full literal class string |
| Copying Radix `asChild` code into a Base UI project (or the reverse) | Read `components.json` first; Base UI uses `render` |
| Editing files in `components/ui` for a brand change | Change tokens; edit component files only for behaviour |
| `outline-none` on focusable elements with no replacement | Keep `focus-visible:` rings; v4 `outline-hidden` is for when another visible indicator exists |
| Using `h-screen` for full-height mobile layouts | `min-h-dvh` (dynamic viewport) so mobile browser bars do not cut content |
| Adding `container mx-auto` and expecting v3 padding/centering config | Define `@utility container` as above |
| Inventing shadcn component names (e.g. `DataGrid`) | Check the registry: `npx shadcn@latest search` or the docs list |
| Arbitrary values everywhere (`p-[13px]`, `text-[#333]`) | Add a token or use the scale; arbitrary values hide design drift |
| Animating `width`/`height`/`top` with transitions | Animate `transform` and `opacity` (`translate-*`, `scale-*`) |

## More FAQ
**`cva` or `tailwind-variants`?** Either. `cva` is what shadcn ships, so it keeps your components consistent with copied ones. `tailwind-variants` adds slots (several elements per component) and built-in merging, which suits bigger design systems.

**What is the standalone `cn` package?** Since 2026-09 shadcn components import `cn` from a package named `cn`, a drop-in for `twMerge(clsx(...))`. Old `lib/utils.ts` keeps working; `npx shadcn@latest migrate cn` moves a project over.

**How do I keep a marketing site (Astro) and an app (Next.js) visually identical?** Put the token CSS (`:root`, `.dark`, `@theme inline`) in a shared package and `@import` it in both apps, plus `@source` for any shared component folder. Components differ (Astro vs React); tokens and utility names are the same.

**How many shadows, radii and colours should a site have?** Typically 3 shadow levels, 3–4 radii derived from one `--radius`, one brand hue with 2–3 tints, neutrals, and success/warning/destructive. More than that usually means drift, not design.

**Is `@apply` bad?** No, but keep it for base styles and third-party markup you cannot add classes to (Markdown output, CMS HTML). For your own components, a component file with classes is clearer. For Markdown, `@tailwindcss/typography` (`prose`) is the usual answer.

**How do I style Markdown or CMS content?** `npm i -D @tailwindcss/typography`, then `@plugin "@tailwindcss/typography";` in CSS and `<article class="prose dark:prose-invert max-w-none">`. Override colours with the plugin's CSS variables so they follow your tokens.

**Can I use shadcn with Vue or Svelte?** Community ports exist (shadcn-vue, shadcn-svelte) and follow the same copy-the-source idea; they track the React version with a delay, so check their docs for Tailwind v4 and base-library support.

## Unverified / changes fast
- v4.3.5 on 2026-11-06: now confirmed on the GitHub releases page (2026-12-01). Re-check before pinning; patches ship every few weeks.
- Class rename table is from the v4 upgrade guide as remembered; re-check `shadow`/`rounded` steps against the docs before a bulk find-and-replace.
- Biome `useSortedClasses` rule status in 2.6: **unverified**.
- Exact names of the four new palettes in 4.2: **unverified**.
- shadcn `render` vs `asChild` details per component: check the docs for the base you chose.
- daisyUI 5 theme syntax: **unverified** for the latest minor.
- shadcn standalone `cn` package (2026-09) and `migrate cn` command: from the shadcn changelog 2026-12-01; exact CLI flags **unverified**.
- shadcn-vue / shadcn-svelte Tailwind v4 status: **unverified**.
- The token values in "Token architecture" follow shadcn's default neutral theme as remembered; generate a fresh set with `npx shadcn@latest init` and compare.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — shadcn/ui and other Tailwind-based repos to read real component code.
- [[Template - Next.js SaaS App]] — Build Kit starter with Tailwind v4 + shadcn wired up.
- [[Template - Astro Marketing Site]] — the static-site variant with `@tailwindcss/vite`.
- [[Cookbook - React and Frontend Recipes]] — `cn()` helper, theme toggle and component recipes.
- [[Screen Blueprints - Common App and Web Screens]] — pricing, login and settings layouts to build with these classes.
- Tailwind docs: https://tailwindcss.com/docs — install guides, `@theme`, upgrade guide.
- shadcn/ui docs: https://ui.shadcn.com/docs — CLI, theming, base selection.
- Base UI: https://base-ui.com — primitive APIs and `render` prop.
- [[Sleek SaaS and Web App UI References]] and [[Sleek Landing Page and Marketing Site References]] — what polished Tailwind-era products look like.
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — matching a bot dashboard's wording to the bot's in-chat UX.

## Sources
- https://tailwindcss.com/blog/tailwindcss-v4-3 — v4.3 (2026-05-08): scrollbar, zoom, `@variant` (checked 2026-11-28)
- https://releasebot.io/updates/tailwind — v4.3.5 listed 2026-11-06 (checked 2026-11-28)
- https://endoflife.date/tailwind-css — only latest minor supported (checked 2026-11-28)
- https://tailwindcss.com/blog/tailwindcss-v4 — v4 CSS-first config, browser floor (checked 2026-11)
- https://tailwindcss.com/blog/tailwindcss-v4-1 — text shadows, masks (checked 2026-11)
- https://infoq.com/news/2026/04/tailwind-css-4-2-webpack — 4.2 webpack plugin, new palettes (checked 2026-11)
- https://releases.sh/tailwind-css/tailwind-css.md — 4.3.1 on 2026-06-12 (checked 2026-11)
- https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default — Base UI default from 2026-07-02 (checked 2026-11)
- https://ui.shadcn.com/docs/changelog/2026-03-cli-v4 — `--base` flag (checked 2026-11)
- https://ui.shadcn.com/docs/changelog/2026-07-react-aria — React Aria as a base (checked 2026-11)
- https://github.com/tailwindlabs/tailwindcss/releases — v4.3.5 (06 Nov) is the latest release; v4.3.4 02 Nov (checked 2026-12-01)
- https://ui.shadcn.com/docs/changelog — 2026 entries incl. standalone `cn` (2026-09), Base UI default (2026-07) (checked 2026-12-01)
- https://ui.shadcn.com/docs/changelog/2026-09-cn — `import { cn } from "cn"`, `shadcn migrate cn` (checked 2026-12-01)
- https://tailwindcss.com/docs/upgrade-guide — `container` config removed, use `@utility` (checked 2026-12-01 from memory of v4 guide, **unverified** wording)

## Related
- [[Web Development MOC]] · [[Modern HTML and CSS Features]] · [[TypeScript and React Patterns for Websites]]
- [[Design Systems and Tokens]] · [[UI Trends 2025-2026]] · [[Web and SaaS UI References]] · [[Fonts & Typography]] · [[Icon Libraries]]
