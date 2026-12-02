---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, css, html, browser-support]
source: claude-chat
cssclasses: [sec-webdev]
type: reference
summary: "The modern CSS and HTML features worth using in late 2026 (container queries, :has(), nesting, cascade layers, OKLCH, subgrid, @starting-style, popover, view transitions, anchor positioning, scroll-driven animations) with Baseline status, code and fallbacks."
use-when: ["writing CSS for a new site without a framework", "replacing JavaScript with native CSS or HTML", "checking whether a CSS feature is safe to ship", "building tooltips, menus, dialogs or page transitions"]
stack: [css, html]
level: intermediate
verified: 2026-11-28
---

# Modern HTML and CSS Features

> [!summary] TL;DR
> - **Safe everywhere (Baseline widely or newly available):** container queries, `:has()`, native nesting, cascade layers, subgrid, OKLCH and `color-mix()`, `light-dark()`, `@starting-style`, `text-wrap: balance`, popover, `<dialog>`, same-document view transitions.
> - **Newly Baseline in 2026:** CSS **anchor positioning** (Firefox 147, 2026-01, still partial in places) and **scroll-driven animations** (Firefox 159, reported 2026-10). Ship them with a fallback for one more year.
> - **Still not everywhere:** cross-document view transitions (Firefox partial), customizable `<select>` (`appearance: base-select`, Chromium-led), `field-sizing`, `interpolate-size`.
> - Rule of thumb: if it is **Baseline widely available**, use it freely; **newly available**, use it with `@supports`; **limited**, treat as progressive enhancement only.
> - Check https://web.dev/baseline and caniuse.com before relying on any row below.

## Use this note when
- You want less JavaScript: menus, tooltips, modals and transitions can now be HTML + CSS.
- You are writing a design system's base CSS (see [[Design Systems and Tokens]]).
- A Tailwind utility you need maps to a modern CSS feature and you want to know if it will work.

Read instead: [[Tailwind CSS v4 and Component Libraries]] for utility classes, [[Animation and Cool Effects on the Web]] for motion libraries, [[Web Accessibility WCAG 2.2 AA]] for focus and contrast rules.

## What "Baseline" means
Baseline is the shared label from the W3C WebDX group. **Newly available** = works in the latest Chrome, Edge, Firefox and Safari. **Widely available** = has been newly available for 30 months, so older devices have it too. Use the label, not "Chrome supports it".

## Support table (checked 2026-11)

| Feature | Status | Since (approx.) | Fallback needed? |
|---|---|---|---|
| Size container queries `@container` | Widely | 2023 | No |
| `:has()` parent selector | Widely available from mid-2026 | 2023-12 | No |
| Native CSS nesting | Widely available from mid-2026 | 2023-12 | No (for build-free CSS) |
| Cascade layers `@layer` | Widely | 2022 | No |
| Subgrid | Widely available from 2026-03 | 2023-09 | No |
| `oklch()`, `oklab()`, `color-mix()` | Widely / newly | 2023 | Optional hex fallback |
| `light-dark()` | Newly → widely late 2026 | 2024-05 | Optional |
| `@starting-style` (animate from `display: none`) | Newly | 2024-08 | Degrades to no animation |
| `transition-behavior: allow-discrete` | Newly | 2024-08 | Degrades |
| `text-wrap: balance` / `pretty` | balance newly; pretty **limited** | 2024 | Harmless |
| Popover API (`popover`, `popovertarget`) | Newly → widely 2026-10 | 2024-04 | No |
| `<dialog>` + `showModal()` | Widely | 2022 | No |
| Invoker commands (`command`, `commandfor`) | **Newly, unverified** (Safari 26.2?) | 2025-12 | Use JS fallback |
| Same-document View Transitions | Newly | 2025-10 (Firefox 144) | Degrades to instant |
| Cross-document View Transitions (`@view-transition`) | **Limited** (Firefox partial) | Chrome 126, Safari 18.2 | Degrades to normal navigation |
| Anchor positioning (`anchor-name`, `position-anchor`, `position-area`) | **Newly** from Firefox 147 (2026-01); caniuse marks Firefox partial | 2026-01 | Yes: `@supports` |
| Scroll-driven animations (`animation-timeline: scroll()/view()`) | **Newly** from Firefox 159 (reported 2026-10) | 2026-10 | Yes: `@supports` |
| `@scope` | **Newly, unverified** | 2025-12? | Use classes |
| Customizable `<select>` (`appearance: base-select`) | **Limited** | Chrome 135 | Yes |
| `field-sizing: content` | **Limited** | Chrome 123 | Yes |
| `interpolate-size: allow-keywords` (animate to `auto`) | **Limited** | Chrome 129 | Degrades |

## Core features with code

Not run — check before use.

### Cascade layers: stop specificity wars
```css
/* Order = priority, lowest first. Unlayered CSS beats all layers. */
@layer reset, tokens, base, components, utilities;

@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; }
  img, svg, video { display: block; max-width: 100%; height: auto; }
}

@layer tokens {
  :root {
    color-scheme: light dark;
    --bg: light-dark(oklch(98% 0.01 260), oklch(16% 0.02 260));
    --fg: light-dark(oklch(20% 0.02 260), oklch(95% 0.01 260));
    --accent: oklch(68% 0.19 150);          /* a green similar to #22C55E */
    --accent-hover: color-mix(in oklch, var(--accent), black 15%);
    --radius: 0.75rem;
    --space: clamp(1rem, 2vw + 0.5rem, 2rem);
  }
}

@layer base {
  body { background: var(--bg); color: var(--fg); font: 1rem/1.6 system-ui, sans-serif; }
  h1, h2, h3 { text-wrap: balance; line-height: 1.15; }
  p { text-wrap: pretty; }
  :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
}
```

### Nesting and `:has()`
```css
@layer components {
  .card {
    padding: var(--space);
    border-radius: var(--radius);
    background: color-mix(in oklch, var(--bg), var(--fg) 5%);

    & h3 { margin-block: 0 0.5rem; }
    &:hover { outline: 1px solid var(--accent); }

    /* A card that contains an image switches to a two-column layout */
    &:has(img) { display: grid; grid-template-columns: 8rem 1fr; gap: 1rem; }
  }

  /* Form-level styling from a child state: no JS */
  form:has(:user-invalid) button[type="submit"] { opacity: 0.6; }
}
```

### Container queries: components that fit their slot
```css
.product-grid { container-type: inline-size; container-name: grid; }

.product { display: grid; gap: 0.75rem; }

@container grid (width > 40rem) {
  .product { grid-template-columns: 1fr 1fr; }
}

/* Container query units: font scales with the container, not the viewport */
.product h3 { font-size: clamp(1rem, 4cqi, 1.5rem); }
```

### Subgrid: line up card contents across a row
```css
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: 1.5rem; }
.cards > article {
  display: grid;
  grid-row: span 3;                 /* title, body, button */
  grid-template-rows: subgrid;      /* rows shared with siblings */
}
```

### Popover + `@starting-style`: a menu with no JavaScript
```html
<button popovertarget="menu" aria-haspopup="true">Menu</button>
<nav id="menu" popover>
  <a href="/features">Features</a>
  <a href="/pricing">Pricing</a>
  <a href="/download">Download</a>
</nav>
```
```css
[popover] {
  opacity: 0; translate: 0 -0.5rem;
  transition: opacity .2s, translate .2s, overlay .2s allow-discrete, display .2s allow-discrete;
}
[popover]:popover-open { opacity: 1; translate: 0 0; }
@starting-style { [popover]:popover-open { opacity: 0; translate: 0 -0.5rem; } }

@media (prefers-reduced-motion: reduce) { [popover] { transition: none; } }
```
The popover gets light-dismiss (click outside, Esc) and top-layer stacking for free.

### `<dialog>` for modals
```html
<dialog id="buy" aria-labelledby="buy-title">
  <h2 id="buy-title">Get Pro</h2>
  <form method="dialog"><button>Close</button></form>
</dialog>
<button onclick="document.getElementById('buy').showModal()">Buy</button>
```
`showModal()` traps focus, makes the rest of the page inert and closes on Esc.

### Anchor positioning with a fallback
```css
.tip-trigger { anchor-name: --tip; }
.tooltip { position: absolute; }          /* fallback: placed by JS or below the trigger */

@supports (position-anchor: --tip) {
  .tooltip {
    position: fixed;
    position-anchor: --tip;
    position-area: top;                    /* centred above the trigger */
    position-try-fallbacks: flip-block;    /* flip below if no room */
    margin-bottom: 0.5rem;
  }
}
```

### View transitions
Same-document (SPA or JS-driven DOM changes):
```js
function switchTab(render) {
  if (!document.startViewTransition) return render();
  document.startViewTransition(() => render());
}
```
Cross-document (multi-page sites like Astro, where supported):
```css
@view-transition { navigation: auto; }
.site-logo { view-transition-name: logo; }   /* morphs between pages */
@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }
```

### Scroll-driven reveal (progressive enhancement)
```css
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .reveal {
      animation: fade-up linear both;
      animation-timeline: view();
      animation-range: entry 0% cover 30%;
    }
  }
}
@keyframes fade-up { from { opacity: 0; translate: 0 2rem; } to { opacity: 1; translate: 0 0; } }
```

## Modern HTML you should be using
| Element / attribute | Use for |
|---|---|
| `<dialog>` | Modals and confirm boxes |
| `popover`, `popovertarget` | Menus, tooltips, toasts |
| `<details>` / `<summary>` (with `name=""` for exclusive accordions) | FAQ accordions with no JS |
| `loading="lazy"`, `fetchpriority="high"`, `decoding="async"` on `<img>` | Performance (see [[Web Performance and Core Web Vitals]]) |
| `<picture>` + `srcset` + `sizes` | Responsive images, AVIF/WebP |
| `inputmode`, `autocomplete`, `enterkeyhint` | Better mobile forms |
| `inert` | Disable a region (e.g. behind a custom drawer) |
| `<search>` | Landmark for search forms |
| `hidden="until-found"` | Collapsed content that browser find-in-page can open |

## Decision guide

| If you need... | Use | Not |
|---|---|---|
| A component that adapts to its column | Container query | Media query |
| Style a parent based on a child | `:has()` | JS class toggling |
| Dropdown/menu | `popover` | A JS library |
| Modal | `<dialog>.showModal()` | A div with `z-index: 9999` |
| Tooltip pinned to a button | Anchor positioning + `@supports` fallback | Floating UI (unless you need older browser parity) |
| Page transition on a static site | Cross-document view transitions (progressive) | A SPA rewrite |
| Scroll reveal | Scroll-driven animation in `@supports`, or IntersectionObserver | A scroll event listener |
| Theme colours | OKLCH tokens + `light-dark()` | Hard-coded hex per theme |

## Checklist
- [ ] `@layer` order declared once at the top
- [ ] Colour tokens in OKLCH, dark mode via `color-scheme` + `light-dark()`
- [ ] `:focus-visible` style present and high contrast
- [ ] Every animation wrapped in `prefers-reduced-motion` checks
- [ ] Newly-Baseline features wrapped in `@supports`
- [ ] Tested in Firefox and Safari, not just Chrome

## Quick reference
| Thing | Syntax |
|---|---|
| Container | `container-type: inline-size;` |
| Container query | `@container (width > 30rem) { }` |
| Container units | `cqi`, `cqb`, `cqw`, `cqh` |
| Mix colours | `color-mix(in oklch, red, blue 30%)` |
| Relative colour | `oklch(from var(--accent) calc(l - 0.1) c h)` |
| Fluid size | `clamp(1rem, 2.5vw, 1.5rem)` |
| Logical props | `margin-inline`, `padding-block`, `inset-inline-start` |
| Dynamic viewport | `100dvh` (not `100vh`) on mobile |

## More features worth knowing (late 2026)

These are a step past the core list. Most are fine as progressive enhancement; a few are Chromium-only.

| Feature | What it does | Status 2026-11 | Use it? |
|---|---|---|---|
| `@property` | Registers a typed custom property (`<color>`, `<length>`, `<angle>`) so it can animate | Baseline newly since 2024-07 (Firefox 128) | Yes — gradient and conic animations |
| Relative colour syntax `oklch(from …)` | Derive hover/border shades from one token | Baseline newly (2024, Safari 18) | Yes |
| `@scope (.card) to (.slot)` | Styles that apply inside a component but stop at a "donut hole" | Firefox reportedly 146 (2025-12) — **unverified** | Only with a class-based fallback |
| `@container style(--variant: compact)` | Query a custom property value on the container | Chrome 111+, Safari 18+, Firefox not yet — **limited** | Enhancement only |
| Scroll-state queries `@container scroll-state(stuck: top)` | Style a sticky header only while it is stuck | Chrome 133+ — **limited** | Enhancement only |
| `text-box: trim-both cap alphabetic` | Trims the extra space above caps and below the baseline, so buttons centre text exactly | Chrome 133, Safari 18.2; not Firefox — **limited** | Harmless if ignored |
| `::details-content` | Style (and animate) the body of `<details>` | Chrome 131+, others **unverified** | Enhancement |
| `interpolate-size: allow-keywords` + `calc-size()` | Animate height to `auto` (accordions) | Chrome 129+ — **limited** | Enhancement |
| `if()`, `sibling-index()`, typed `attr()` | Inline conditionals, stagger delays by index, read numbers from attributes | Chrome 133–138 only — **limited** | Not for production layout |
| `reading-flow` | Make tab order follow visual grid/flex order | Chrome 137+ — **limited** | Watch; fixes a real WCAG issue |

### Feature detection patterns
Not run — check before use.
```css
/* Detect selectors, not just properties */
@supports selector(:has(a)) { .nav:has(.is-open) { background: var(--bg); } }

/* Detect a whole feature by one of its properties */
@supports (anchor-name: --a) { /* anchor positioning on */ }
@supports (animation-timeline: view()) { /* scroll-driven on */ }
@supports (appearance: base-select) { select { appearance: base-select; } }

/* Register an animatable angle for a rotating border glow */
@property --angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
.glow {
  border: 2px solid transparent;
  background:
    linear-gradient(var(--bg), var(--bg)) padding-box,
    conic-gradient(from var(--angle), oklch(70% 0.19 150) /* ~ #22C55E */, transparent 40%) border-box;
  animation: spin 4s linear infinite;
}
@keyframes spin { to { --angle: 360deg; } }
@media (prefers-reduced-motion: reduce) { .glow { animation: none; } }
```

```js
// The same checks from JavaScript, e.g. to load a polyfill only when needed
if (!CSS.supports('anchor-name: --a')) {
  import('@oddbird/css-anchor-positioning'); // polyfill package name — check it is still maintained
}
```

### What Tailwind v4 and Lightning CSS assume
- Tailwind CSS v4.x (v4.3.x is current as of 2026-11) targets **Safari 16.4+, Chrome 111+, Firefox 128+** because it relies on `@property`, cascade layers and `color-mix()`. If you must support older browsers, stay on Tailwind v3.4 — v4 has no legacy mode.
- Lightning CSS (used by Tailwind v4 and optionally by Vite 8) lowers nesting and some colour syntax for older targets set in your `browserslist`, but it **cannot** polyfill behaviour such as `:has()`, container queries or anchor positioning. Only syntax gets lowered.
- Astro 7's new Rust compiler may serialise colours and `url()` quotes differently in its CSS output. The look should not change, but visual-diff snapshots can churn after the upgrade (see [[Static Sites, Docs and Blogs]]).

### Edge cases that bite
- **Container queries need a containment parent.** An element cannot query itself; put `container-type` on the wrapper. `container-type: size` also collapses height to zero unless you give it a height — use `inline-size` 95% of the time.
- **`:has()` performance.** Very broad selectors like `body:has(.x)` re-evaluate on every DOM change. Keep the subject close (`.card:has(> img)`).
- **Nesting and `&` with element selectors.** `& p` works everywhere now, but the old rule that a nested selector could not start with a letter has gone only in browsers from 2023-12 onward; build tools still lower it for older targets.
- **Cascade layers and `!important`.** Importance reverses layer order: an `!important` in `reset` beats an `!important` in `utilities`. Avoid `!important` in layered code.
- **Popover and `position: fixed` parents.** Popovers live in the top layer, so `overflow: hidden` on ancestors does not clip them — good — but CSS transforms on ancestors no longer affect them either.
- **`<dialog>` scroll lock.** `showModal()` does not stop the page behind from scrolling on every browser. Add `html:has(dialog[open]) { overflow: hidden; }`.

## Worked example
**Goal:** the features and download section of the landing page for SnapTray, an example Windows screenshot tool with automatic redaction (`/` and `/download`), built with plain modern CSS inside an Astro 7 site, zero client-side framework.

Not run — check before use.

**Step 1 — tokens and layers.** Reuse the `@layer` block from above; set the brand accent to a vivid magenta-to-cyan pair so the highlight colour used in the product's annotations matches the site.
```css
@layer tokens {
  :root {
    --brand-a: oklch(65% 0.27 330);   /* close to #E11DCA */
    --brand-b: oklch(78% 0.15 200);   /* close to #22D3EE */
    --brand-a-soft: oklch(from var(--brand-a) l c h / 0.15);
  }
}
```

**Step 2 — a feature grid that adapts to its slot.** The same `<FeatureCard>` sits in a three-column home grid and a one-column docs sidebar.
```astro
---
// src/components/FeatureCard.astro
const { title, icon } = Astro.props;
---
<article class="feature">
  <img src={icon} alt="" width="40" height="40" />
  <h3>{title}</h3>
  <p><slot /></p>
</article>
<style>
  .feature { display: grid; gap: .5rem; padding: var(--space); border-radius: var(--radius);
             background: var(--brand-a-soft); }
  @container (width > 22rem) {
    .feature { grid-template-columns: 40px 1fr; column-gap: 1rem; }
    .feature img { grid-row: span 2; }
  }
</style>
```
Wrap the grid with `container-type: inline-size` in the page.

**Step 3 — before/after redaction slider.** One range input moves a clip on the "after" screenshot. The only JavaScript is one line that copies the value to a custom property.
```html
<figure class="compare" style="--pos: 50%">
  <img src="/shots/redact-before.avif" alt="A screenshot of an inbox with email addresses visible" width="1280" height="720" />
  <img class="after" src="/shots/redact-after.avif" alt="The same screenshot with the addresses blurred automatically" width="1280" height="720" />
  <label class="sr-only" for="pos">Compare before and after</label>
  <input id="pos" type="range" min="0" max="100" value="50"
         oninput="this.parentElement.style.setProperty('--pos', this.value + '%')" />
</figure>
<style>
  .compare { position: relative; display: grid; }
  .compare > * { grid-area: 1 / 1; }
  .compare .after { clip-path: inset(0 calc(100% - var(--pos)) 0 0); }
  .compare input { align-self: end; margin: 1rem; accent-color: var(--brand-b); }
</style>
```
If you add a strict CSP (see [[Web Security - OWASP Top 10 2025, CSP and Headers]]) the inline `oninput` breaks; move it into a bundled `<script>` with `addEventListener`.

**Step 4 — the download menu with popover + anchor positioning.** Windows x64 installer, Windows ARM64 installer and the portable zip in one button.
```html
<button class="dl" popovertarget="dl-menu" style="anchor-name: --dl">Download for Windows</button>
<div id="dl-menu" popover>
  <a href="/download/snaptray-setup-x64.exe">Installer (x64)</a>
  <a href="/download/snaptray-setup-arm64.exe">Installer (ARM64)</a>
  <a href="/download/snaptray-portable.zip">Portable .zip</a>
</div>
<style>
  #dl-menu { margin: 0; inset: auto; }               /* fallback: centred by the UA */
  @supports (position-anchor: --dl) {
    #dl-menu { position-anchor: --dl; position-area: bottom span-right; position-try-fallbacks: flip-block; }
  }
</style>
```
The OS-detection logic for the main button lives in [[Landing Pages That Sell an App]].

**Step 5 — FAQ with exclusive accordions and find-in-page.**
```html
<details name="faq"><summary>Does redaction happen on my PC?</summary>
  <p>Yes. Text detection and blurring run locally; nothing is uploaded unless you choose to share.</p></details>
<details name="faq"><summary>Does it work with several monitors?</summary>
  <p>Yes, including monitors with different scaling. See the docs for details.</p></details>
```
Browsers that support `name` on `<details>` close the others automatically; older ones just let several stay open.

**Step 6 — cross-page transitions.** Add `@view-transition { navigation: auto; }` and name the logo and the hero screenshot so they morph from `/` to `/download`. Firefox users get a normal navigation.

**Step 7 — test.** Open the page in Firefox and Safari (or Playwright WebKit), turn on "reduce motion" in the OS, zoom to 200% and resize the sidebar to check the container query.

## Pitfalls
- **`100vh` on phones** jumps when the address bar hides. Use `100dvh` or `100svh`.
- **Animating `display: none`** without `@starting-style` and `allow-discrete` does nothing.
- **Popover is not a modal.** It doesn't trap focus. Use `<dialog>` for anything that needs a decision.
- **Unlayered third-party CSS beats your layers.** Import vendor CSS into a layer: `@import url(vendor.css) layer(vendor);`.
- **Relying on caniuse "supported" for anchor positioning** — Firefox is marked partial; test `position-try` flips.
- **Forgetting reduced motion** for view transitions and scroll animations (WCAG 2.3.3, and it makes some people ill).

## FAQ
**Can I drop media queries entirely now?** No. Use media queries for page-level layout and user preferences (`prefers-reduced-motion`, `prefers-color-scheme`, `hover`), and container queries for components that move between slots.

**Is `:has()` safe on a site whose visitors may use old PCs?** Yes. It has worked in every evergreen browser since 2023-12; the risk is only very old Firefox ESR or Windows 7-era browsers, which cannot run your app anyway.

**Popover or `<dialog>` for the "Buy Pro" box?** `<dialog>` with `showModal()`, because a purchase is a decision that needs focus trapping and an inert background. Use popover for menus, tooltips and toasts.

**Do I still need Floating UI for tooltips?** Only if you need identical placement in every browser right now. Anchor positioning is Baseline newly available from 2026-01, so ship it inside `@supports` and accept a plainer fallback.

**Will view transitions slow the site down?** They add almost no JavaScript, but large snapshot areas cost GPU time on low-end phones. Name only a few elements and keep durations under 300 ms (see [[Web Performance and Core Web Vitals]]).

**OKLCH or hex for brand colours?** Store tokens in OKLCH so lightness steps look even and `color-mix()` behaves, and keep the hex (for example `#E11DCA`) in the design file and in comments for people.

**Does Tailwind v4 already use these features?** Yes: it emits cascade layers, `@property`, `color-mix()` and OKLCH colours, and has variants for container queries (`@container`, `@md:`), `has-*`, `starting:` and `not-*`. See [[Tailwind CSS v4 and Component Libraries]].

**How do I know when a "newly available" feature becomes safe without `@supports`?** When Baseline marks it widely available (30 months after newly). Check web.dev/baseline or the MDN compatibility table, not a blog post.

## What great looks like
- [ ] **Layouts are intrinsic**: components size from their content and container (`minmax`, `auto-fit`, `clamp`, container queries), with few or no fixed pixel widths and only 2–3 page-level breakpoints.
- [ ] **Nothing breaks at 320 px or at 200% zoom**; long words and URLs wrap (`overflow-wrap: anywhere` on user content).
- [ ] **One reset/base layer**, one tokens layer, components, utilities — declared order at the top; no `!important` outside utilities.
- [ ] **Themes via `color-scheme` + tokens**; form controls, scrollbars and `accent-color` follow the theme.
- [ ] **Every newly-Baseline feature sits inside `@supports`** with an acceptable fallback, verified in Firefox and Safari.
- [ ] **Logical properties** (`margin-inline`, `inset-inline-start`) so RTL languages work by changing `dir` ([[Localisation Layout - RTL and Text Expansion]]).
- [ ] **No layout shift**: media has `aspect-ratio` or dimensions; fonts have metric-matched fallbacks.
- [ ] **Motion respects `prefers-reduced-motion`**, and hover-only interactions have `:focus-visible` and touch equivalents (`@media (hover: hover)`).

## A modern base layer
Not run — check before use.
```css
@layer reset, tokens, base, layouts, components, utilities;

@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
  * { margin: 0; }
  html { -webkit-text-size-adjust: none; text-size-adjust: none; color-scheme: light dark; }
  body { min-height: 100dvh; line-height: 1.6; -webkit-font-smoothing: antialiased; }
  img, picture, video, canvas, svg { display: block; max-width: 100%; height: auto; }
  input, button, textarea, select { font: inherit; color: inherit; }
  p, h1, h2, h3, h4, h5, h6 { overflow-wrap: break-word; }
  h1, h2, h3 { line-height: 1.15; text-wrap: balance; }
  p { text-wrap: pretty; }
  :target { scroll-margin-block: 5rem; }
}

@layer tokens {
  :root {
    --bg: light-dark(oklch(99% 0.005 260), oklch(16% 0.02 260));
    --fg: light-dark(oklch(22% 0.03 260), oklch(95% 0.01 260));
    --muted: light-dark(oklch(48% 0.02 260), oklch(72% 0.02 260));
    --surface: light-dark(oklch(97% 0.008 260), oklch(21% 0.02 260));
    --line: light-dark(oklch(90% 0.01 260), oklch(30% 0.02 260));
    --accent: oklch(62% 0.19 265);
    --accent-hover: oklch(from var(--accent) calc(l - 0.06) c h);   /* relative colour */
    --radius: 0.75rem;
    --space-s: clamp(0.75rem, 0.6rem + 0.5vw, 1rem);
    --space-m: clamp(1.25rem, 1rem + 1vw, 2rem);
    --space-l: clamp(3rem, 2rem + 4vw, 7rem);
  }
  :root[data-theme="light"] { color-scheme: light; }
  :root[data-theme="dark"]  { color-scheme: dark; }
}

@layer base {
  body { background: var(--bg); color: var(--fg); font-family: "Inter Variable", "Inter Fallback", system-ui, sans-serif; accent-color: var(--accent); }
  a { color: var(--accent); text-underline-offset: 0.2em; }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  ::selection { background: color-mix(in oklch, var(--accent), transparent 70%); }
}
```
`light-dark()` reads the computed `color-scheme`, so one attribute on `<html>` switches every token, form control and scrollbar together.

## Layout recipe library (plain CSS)
These are intrinsic layout primitives: small, composable classes that cover most page and component layouts. Not run — check before use.

```css
@layer layouts {
  /* Stack: vertical rhythm between children */
  .stack { display: flex; flex-direction: column; gap: var(--gap, var(--space-s)); }

  /* Cluster: inline items that wrap (tags, buttons, nav links) */
  .cluster { display: flex; flex-wrap: wrap; gap: var(--gap, 0.75rem); align-items: center; }

  /* Sidebar: side panel + main that stack when main would get narrower than 60% — no media query */
  .with-sidebar { display: flex; flex-wrap: wrap; gap: var(--gap, var(--space-m)); }
  .with-sidebar > :first-child { flex-basis: var(--side, 16rem); flex-grow: 1; }
  .with-sidebar > :last-child { flex-basis: 0; flex-grow: 999; min-inline-size: 60%; }

  /* Switcher: row of equal items that becomes a column below a threshold */
  .switcher { display: flex; flex-wrap: wrap; gap: var(--gap, var(--space-s)); }
  .switcher > * { flex-grow: 1; flex-basis: calc((var(--threshold, 40rem) - 100%) * 999); }

  /* Auto grid: as many columns as fit, never narrower than --min */
  .auto-grid { display: grid; gap: var(--gap, var(--space-m));
    grid-template-columns: repeat(auto-fill, minmax(min(var(--min, 16rem), 100%), 1fr)); }

  /* Center: readable measure with gutters */
  .center { box-sizing: content-box; max-inline-size: var(--measure, 70ch); margin-inline: auto; padding-inline: var(--space-s); }

  /* Full-bleed content column with breakout */
  .content { display: grid; grid-template-columns: [full-start] minmax(var(--space-s), 1fr) [content-start] min(70ch, 100% - 2 * var(--space-s)) [content-end] minmax(var(--space-s), 1fr) [full-end]; }
  .content > * { grid-column: content; }
  .content > .full-bleed { grid-column: full; }

  /* Cover: vertically centred hero that fills the viewport, header/footer pinned */
  .cover { display: flex; flex-direction: column; min-block-size: 100dvh; padding: var(--space-s); }
  .cover > .cover-main { margin-block: auto; }

  /* Frame: fixed aspect ratio media */
  .frame { aspect-ratio: var(--ratio, 16 / 9); overflow: hidden; }
  .frame > img, .frame > video { inline-size: 100%; block-size: 100%; object-fit: cover; }

  /* Reel: horizontal scroll-snap carousel without JS */
  .reel { display: grid; grid-auto-flow: column; grid-auto-columns: min(80%, 22rem); gap: var(--space-s);
    overflow-x: auto; overscroll-behavior-inline: contain; scroll-snap-type: inline mandatory; scroll-padding-inline: var(--space-s); }
  .reel > * { scroll-snap-align: start; }

  /* App shell: header / sidebar / main / footer with named areas */
  .app-shell { display: grid; min-block-size: 100dvh;
    grid-template: "header header" auto "nav main" 1fr "nav footer" auto / minmax(12rem, 16rem) 1fr; }
  .app-shell > header { grid-area: header; position: sticky; top: 0; z-index: 10; }
  .app-shell > nav { grid-area: nav; position: sticky; top: 3.5rem; block-size: calc(100dvh - 3.5rem); overflow-y: auto; }
  .app-shell > main { grid-area: main; min-inline-size: 0; }   /* min-inline-size: 0 stops wide tables overflowing */
  .app-shell > footer { grid-area: footer; }
  @media (width < 48rem) {
    .app-shell { grid-template: "header" auto "main" 1fr "footer" auto / 1fr; }
    .app-shell > nav { display: none; }   /* replaced by a drawer (<dialog>) on phones */
  }
}
```
Usage: `<div class="with-sidebar" style="--side: 18rem">`, `<ul class="auto-grid" style="--min: 14rem">`. Each primitive is a few lines, has no breakpoints except the app shell, and nests inside the others. These patterns are from the "Every Layout" approach (Pickering and Bell) — see Sources.

**Reel accessibility:** give the scroller `tabindex="0"`, `role="region"` and an `aria-label` so keyboard users can scroll it, and add Previous/Next buttons that call `scrollBy({ left: ±el.clientWidth, behavior: "smooth" })` for people who cannot swipe.

**Masonry:** native CSS masonry was standardised as `display: grid-lanes` and is shipping first in Safari; check support before use and fall back to CSS columns (`columns: 3 18rem`) or the auto grid (**unverified** status 2026-12-01).

## Customizable `<select>` (progressive)
```css
@supports (appearance: base-select) {
  select, ::picker(select) { appearance: base-select; }
  select { border: 1px solid var(--line); border-radius: var(--radius); padding: 0.5rem 0.75rem; background: var(--surface); }
  ::picker(select) { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); box-shadow: 0 12px 32px rgb(0 0 0 / 0.2); }
  option:checked { font-weight: 600; }
  option::checkmark { color: var(--accent); }
}
```
Browsers without support show the normal native select, which is fully accessible — the ideal fallback.

## Hover, touch and pointer
```css
@media (hover: hover) and (pointer: fine) {
  .card:hover { translate: 0 -2px; box-shadow: 0 10px 30px rgb(0 0 0 / 0.12); }
}
@media (pointer: coarse) {
  .icon-button { min-inline-size: 44px; min-block-size: 44px; }
}
```
Hover-only reveals (actions appearing on hover) must also appear on `:focus-within`, and be visible by default on touch devices.

## Second worked example: app-like CSS for a desktop tool built with web tech
**Goal:** the settings window of an example Windows/macOS clipboard tool built with Tauri 2 and plain HTML/CSS (no UI framework), which should feel native rather than "a web page in a box". Shell and packaging: [[Template - Tauri 2 Desktop App]]; desktop layout conventions: [[App Layout Patterns - Dashboards, Settings and Tray Popups]].

Not run — check before use.

**Step 1 — system look.** Use the OS font stack and colours: `font-family: system-ui, "Segoe UI Variable", -apple-system, sans-serif;`, `color-scheme: light dark` so native controls and scrollbars match the OS theme, and `accent-color` for checkboxes and radios. On Windows, read the user's accent colour from the Rust side and set `--accent` at start-up.

**Step 2 — custom title bar** with a drag region:
```html
<header class="titlebar" data-tauri-drag-region>
  <span class="title" data-tauri-drag-region>ClipKeep Settings</span>
  <div class="window-controls"><!-- min/max/close buttons wired to the Tauri window API --></div>
</header>
```
```css
.titlebar { display: flex; align-items: center; block-size: 2.25rem; padding-inline: 0.75rem; user-select: none; }
.window-controls button { inline-size: 2.75rem; block-size: 100%; }
.window-controls button.close:hover { background: #C42B1C; color: white; }   /* Windows close-button red */
```

**Step 3 — two-pane settings layout** with the `.with-sidebar` primitive: a navigation list on the left (General, Shortcuts, Privacy, Sync, About) and the panel on the right. At narrow window widths it stacks automatically — no media query needed.

**Step 4 — app behaviour, not document behaviour.**
```css
html, body { block-size: 100%; overflow: hidden; }                 /* the window never scrolls; panels do */
body { user-select: none; cursor: default; }                         /* labels are not selectable text */
input, textarea, .selectable { user-select: text; cursor: auto; }
.panel { overflow-y: auto; scrollbar-gutter: stable; }               /* no layout jump when a scrollbar appears */
a:not([href^="http"]) { color: inherit; text-decoration: none; }
```
Disable the default context menu outside text fields in JavaScript, and never disable zoom shortcuts globally — keep `Ctrl +` working for accessibility or provide a text-size setting.

**Step 5 — shortcut recorder.** A `<button>` that captures the next key combination and renders it as `<kbd>` chips; it must be operable by keyboard and announce the recorded combo in a live region.

**Step 6 — high contrast and reduced motion.** Test with a Windows contrast theme (forced colours): borders made from `box-shadow` vanish, so use real borders or add `@media (forced-colors: active)` rules ([[Web Accessibility WCAG 2.2 AA]]).

**Step 7 — check against native apps.** Put the window next to the OS Settings app at 100% and 150% scaling: font size, control heights (32–36 px on Windows 11), corner radius (4–8 px) and focus rings should look at home ([[Platform Design Languages]]).

## Common AI mistakes
| Mistake | Fix |
|---|---|
| Fixed `width: 1200px` containers and pixel breakpoints everywhere | `max-inline-size`, `min()`, `clamp()`, auto-fit grids, container queries |
| `100vh` for full-height mobile layouts | `100dvh` / `100svh` |
| Media queries for component layout | Container queries |
| `z-index: 9999` modals and dropdowns | `<dialog>` and `popover` (top layer) |
| `margin-left` / `left` in components | Logical properties |
| Hover-only reveal of actions | Also on `:focus-within`; visible on touch |
| `outline: none` with nothing replacing it | `:focus-visible` outline |
| Using a newly-Baseline feature without `@supports` | Wrap it; ship a fallback |
| Carousels built with JS libraries for simple swipe rows | Scroll-snap reel + two buttons |
| Hex colours duplicated per theme | OKLCH tokens + `light-dark()` |
| Forgetting `min-width: 0` on grid/flex children holding tables or code | Add `min-inline-size: 0` |

## More FAQ
**Should I use a CSS framework or these primitives?** Either. Tailwind gives you the same primitives as utilities; the plain-CSS versions suit build-free sites, Astro components and desktop shells, and teach what Tailwind classes compile to.

**How many breakpoints does a site need?** Usually two or three page-level ones (around 40rem, 64rem, 80rem). Components adapt with container queries and intrinsic sizing.

**`rem` or `px`?** `rem` for type, spacing and layout widths so user font-size preferences scale the page; `px` for hairline borders and shadows.

**How do I stop horizontal scroll on phones?** Find the overflowing element with `* { outline: 1px solid red }` in DevTools, then fix its fixed width, long unbroken text (`overflow-wrap: anywhere`), or a grid child missing `min-inline-size: 0`. Avoid `overflow-x: hidden` on `body` as a cover-up; it breaks `position: sticky`.

**Is `scrollbar-gutter: stable` worth it?** Yes on app-like panels and pages whose height changes (tabs, filters): it reserves the scrollbar space so content does not jump sideways.

## Unverified / changes fast
- `@scope` in Firefox 146, `::details-content` outside Chromium, and the Chrome versions listed for `if()`, `sibling-index()`, `text-box` and scroll-state queries: from memory, **unverified** 2026-11-28.
- Tailwind v4.3.x as current and its browser floor (Safari 16.4, Chrome 111, Firefox 128): checked 2026-11-28 via Tailwind blog/search; patch numbers change monthly.
- Scroll-driven animations in Firefox 159 by default comes from web.dev's 2026-10 roundup; caniuse snapshots disagreed. **Unverified** on a real Firefox build.
- Anchor positioning partial support in Firefox (some properties full from 151): **unverified** detail.
- `@scope` and invoker commands Baseline dates: **unverified**.
- Cross-document view transitions in Firefox: partial, **unverified** what is missing.
- CSS masonry as `display: grid-lanes` and Safari-first shipping: from 2025 WebKit/CSSWG announcements as remembered, **unverified** 2026-12-01.
- `::picker(select)` and `option::checkmark` pseudo-elements: Chromium-led, **unverified** in other engines.
- Tauri `data-tauri-drag-region` attribute behaviour on Tauri 2.x: **unverified**.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — open-source sites (shadcn/ui, Excalidraw, Plausible) to see modern CSS used at scale.
- [[Template - Astro Marketing Site]] — the Build Kit starter these snippets drop into.
- [[Cookbook - React and Frontend Recipes]] — dialog, popover and theme-toggle recipes in React form.
- [[Standards, RFCs and Specs Every App Developer Meets]] — where CSS and HTML specs and WCAG sit.
- [[Official Documentation Directory]] — MDN, web.dev and browser release-note links in one place.
- MDN CSS reference: https://developer.mozilla.org/en-US/docs/Web/CSS — per-property compatibility tables.
- web.dev Baseline: https://web.dev/baseline — the "newly/widely available" source of truth.
- Chrome for Developers, CSS and UI: https://developer.chrome.com/docs/css-ui — anchor positioning, view transitions and scroll-driven animation guides.
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] — layouts the recipe library implements.
- [[Template - Tauri 2 Desktop App]] — the shell for the desktop-tool example.

## Sources
- https://tailwindcss.com/blog/tailwindcss-v4-3 — v4.3 released 2026-05-08 (checked 2026-11-28)
- https://docs.astro.build/en/guides/upgrade-to/v7/ — Rust compiler CSS serialisation note (checked 2026-11-28)
- https://web.dev/blog/web-platform-01-2026 — Firefox 147 ships anchor positioning (checked 2026-11)
- https://caniuse.com/css-anchor-positioning — Firefox partial support note (checked 2026-11)
- https://web.dev/blog/web-platform-10-2026 — Firefox 159 scroll-driven animations, Baseline newly (checked 2026-11)
- https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available — Baseline 2025-10 (checked 2026-11)
- https://caniuse.com/cross-document-view-transitions — Firefox partial (checked 2026-11)
- https://developer.chrome.com/docs/css-ui/anchor-positioning-api — anchor syntax (checked 2026-11)
- https://web.dev/baseline — Baseline definitions
- https://every-layout.dev — intrinsic layout primitives (Stack, Cluster, Sidebar, Switcher, Cover, Frame, Reel) (checked from memory 2026-12-01)
- https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark — `light-dark()` (checked from memory)
- https://developer.chrome.com/blog/a-customizable-select — `appearance: base-select` (checked from memory, **unverified**)
- https://webkit.org/blog/ — CSS grid-lanes (masonry) announcements (checked from memory, **unverified**)

## Related
- [[Web Development MOC]] · [[Tailwind CSS v4 and Component Libraries]] · [[Animation and Cool Effects on the Web]]
- [[Design Systems and Tokens]] · [[Visual Design Fundamentals]] · [[Colour & Palette Tools]]
- [[Web Accessibility WCAG 2.2 AA]] · [[Web Performance and Core Web Vitals]]
