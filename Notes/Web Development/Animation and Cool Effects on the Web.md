---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, animation, motion, gsap, threejs, shaders, effects]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Make a site feel 'cool' without wrecking speed or accessibility: CSS transitions and scroll-driven animations, Motion for React, GSAP (all plugins free since 2025), Lenis, Lottie/Rive, Three.js/React Three Fiber and shaders, plus tasteful glassmorphism and neon recipes and a performance/reduced-motion rulebook."
use-when: ["adding animation or a wow effect to a landing page or portfolio", "choosing between CSS, Motion and GSAP", "adding a 3D model or shader background", "making a gaming-style neon or glass UI", "an animated page is janky or fails Core Web Vitals"]
stack: [css, motion, gsap, threejs, react-three-fiber, lottie, rive, webgl, webgpu]
level: intermediate
verified: 2026-11-28
---

# Animation and Cool Effects on the Web

> [!summary] TL;DR
> - Use the **lightest tool that works**: CSS transitions/keyframes → CSS scroll-driven animations and view transitions → **Motion** (React, `motion/react`, v14) → **GSAP** (timelines, ScrollTrigger, SplitText — **free for commercial use since 3.13 in 2025** under Webflow's standard licence) → **Three.js / React Three Fiber** for real 3D.
> - Only animate **`transform` and `opacity`** (and `filter` sparingly). Never animate `width/height/top/left` for motion.
> - Every effect needs a **`prefers-reduced-motion`** path, and the hero must still be readable before any JS runs (LCP).
> - Gaming look done tastefully: **one** accent glow colour, glass panels with enough contrast, motion that responds to the user (hover/scroll), not constant noise.
> - Load 3D and heavy libraries **lazily** (on visible/idle) and cap device pixel ratio.

## Use this note when
- A portfolio, game site or app landing page needs to look premium.
- You're picking an animation library.
- Lighthouse/INP got worse after adding effects.

Read instead: [[Motion and Micro-interactions]] for durations/easing theory, [[Game Feel and Juice]] for game UI juice, [[Shaders and VFX Basics]] for shader maths, [[Web Performance and Core Web Vitals]] for measuring cost.

## Tool picker

| Tool | Size (approx., min+gz) | Best for | Licence |
|---|---|---|---|
| CSS transitions/keyframes | 0 | Hovers, entrances, loaders | — |
| CSS scroll-driven animations (`animation-timeline`) | 0 | Scroll reveals, progress bars, parallax | Baseline newly 2026-10 (Firefox 159) — use `@supports` |
| View Transitions API | 0 | Page/tab morphs | Same-document Baseline; cross-document partial |
| **Motion** (`motion`, `motion/react`) | ~5–35 KB depending on features | React UI animation, layout animations, gestures, exit animations | MIT |
| **GSAP** + ScrollTrigger/SplitText/MorphSVG | ~25 KB core + plugins | Complex timelines, scroll storytelling, text effects | Free "no charge" standard licence (not OSI open source); restriction on competing no-code animation tools |
| **Lenis** | ~3 KB | Smooth scrolling synced with GSAP/Motion | MIT |
| **Lottie** (`@lottiefiles/dotlottie-web`) | ~ varies | Designer-made vector animations from After Effects | MIT player |
| **Rive** | Runtime ~ 100s of KB (WASM) | Interactive state-machine animations (buttons, mascots) | Runtime MIT; editor paid tiers |
| **Three.js** | ~150 KB+ | 3D scenes, models, particles | MIT |
| **React Three Fiber** + drei | Three.js + small | 3D in React | MIT |
| **OGL / raw WebGL** | ~10–30 KB | Single shader backgrounds | MIT |

Sizes are rough (**unverified**); check bundlephobia/pkg-size for your imports.

## Performance and accessibility rules
1. **Compositor-only properties**: `transform`, `opacity`. `filter: blur()` and `backdrop-filter` are expensive on large areas and low-end phones.
2. **`will-change: transform`** only on elements about to animate, and remove after.
3. **Reduced motion**: replace movement with fades or nothing.
   ```css
   @media (prefers-reduced-motion: reduce) {
     *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
   }
   ```
4. **No flashing** more than 3 times per second; avoid full-screen strobing neon.
5. **Don't hijack scroll** speed in a way that breaks keyboard, screen reader or trackpad users. Lenis is fine with defaults; test with keyboard.
6. **Content first**: text visible without JS; effects are an enhancement.
7. **Pause off-screen**: stop WebGL render loops and videos when not visible (IntersectionObserver / `frameloop="demand"`).

## CSS recipes

Not run — check before use.

### Entrance stagger with pure CSS
```css
.stagger > * { opacity: 0; translate: 0 12px; animation: rise .5s cubic-bezier(.2,.7,.2,1) forwards; }
.stagger > *:nth-child(2) { animation-delay: .08s; }
.stagger > *:nth-child(3) { animation-delay: .16s; }
.stagger > *:nth-child(4) { animation-delay: .24s; }
@keyframes rise { to { opacity: 1; translate: 0 0; } }
@media (prefers-reduced-motion: reduce) { .stagger > * { animation: none; opacity: 1; translate: none; } }
```

### Scroll progress bar (scroll-driven)
```css
.progress { position: fixed; inset: 0 0 auto; height: 3px; background: #22C55E; transform-origin: 0 50%; scale: 0 1; }
@supports (animation-timeline: scroll()) {
  .progress { animation: grow linear both; animation-timeline: scroll(root); }
}
@keyframes grow { to { scale: 1 1; } }
```

### Tasteful glassmorphism
```css
.glass {
  background: color-mix(in oklch, #0F172A, transparent 35%);
  backdrop-filter: blur(14px) saturate(140%);
  -webkit-backdrop-filter: blur(14px) saturate(140%);
  border: 1px solid color-mix(in oklch, white, transparent 88%);
  border-radius: 1rem;
  box-shadow: 0 10px 30px -10px rgb(0 0 0 / 0.5);
}
/* Contrast safety: text on glass must still hit 4.5:1 over the brightest background behind it */
@supports not (backdrop-filter: blur(1px)) { .glass { background: #0F172A; } }
```

### Neon accent (one colour, used sparingly)
```css
:root { --neon: oklch(80% 0.2 160); } /* minty green, similar to #34D399 */
.neon-text { color: white; text-shadow: 0 0 6px var(--neon), 0 0 18px color-mix(in oklch, var(--neon), transparent 40%); }
.neon-border { border: 1px solid var(--neon); box-shadow: 0 0 0 1px color-mix(in oklch, var(--neon), transparent 50%), 0 0 24px -4px var(--neon); }
.neon-border:hover { box-shadow: 0 0 0 1px var(--neon), 0 0 36px -2px var(--neon); transition: box-shadow .2s; }
```
Keep body text plain (no glow) for readability; glow headings, borders and focus states only.

### Animated gradient border (cheap, no JS)
```css
@property --angle { syntax: "<angle>"; initial-value: 0deg; inherits: false; }
.ring { border: 2px solid transparent; border-radius: 1rem;
  background: linear-gradient(#0F172A, #0F172A) padding-box,
              conic-gradient(from var(--angle), #22C55E, #06B6D4, #A855F7, #22C55E) border-box;
  animation: spin 6s linear infinite; }
@keyframes spin { to { --angle: 360deg; } }
@media (prefers-reduced-motion: reduce) { .ring { animation: none; } }
```

### Cursor spotlight on cards
```css
.spot { position: relative; overflow: hidden; }
.spot::before { content: ""; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(300px circle at var(--x, 50%) var(--y, 50%), rgb(255 255 255 / .08), transparent 60%); }
```
```js
document.querySelectorAll(".spot").forEach((el) => el.addEventListener("pointermove", (e) => {
  const r = el.getBoundingClientRect();
  el.style.setProperty("--x", `${e.clientX - r.left}px`);
  el.style.setProperty("--y", `${e.clientY - r.top}px`);
}));
```

## Motion (React)
```bash
npm install motion
```
```tsx
"use client";
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform } from "motion/react";

export function FeatureCard({ title, children }: { title: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      whileHover={reduce ? undefined : { y: -4 }}
      className="rounded-2xl border p-6">
      <h3 className="text-xl font-semibold">{title}</h3>
      {children}
    </motion.article>
  );
}

export function Parallax({ children }: { children: React.ReactNode }) {
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], [0, -120]);
  return <motion.div style={{ y }}>{children}</motion.div>;
}

export function Toast({ show, text }: { show: boolean; text: string }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
          className="fixed bottom-6 right-6 rounded-lg bg-black px-4 py-2 text-white">{text}</motion.div>
      )}
    </AnimatePresence>
  );
}
```
Motion v14 has no breaking changes for React vs v12/13; import from `motion/react` (the old `framer-motion` package re-exports). To cut bundle size use `LazyMotion` + `m` components.

## GSAP + ScrollTrigger + SplitText
```bash
npm install gsap @gsap/react
```
```tsx
"use client";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

export function StoryHero() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const split = SplitText.create(".hero-title", { type: "words,chars" });
      gsap.from(split.chars, { yPercent: 120, opacity: 0, stagger: 0.02, duration: 0.6, ease: "power3.out" });
      gsap.timeline({ scrollTrigger: { trigger: ".pin", start: "top top", end: "+=150%", scrub: true, pin: true } })
        .to(".before", { clipPath: "inset(0 100% 0 0)" })
        .to(".caption", { opacity: 1 }, "<50%");
      return () => split.revert();
    });
  }, { scope: root });

  return (
    <div ref={root}>
      <h1 className="hero-title text-6xl font-black">Hop across the sky.</h1>
      <section className="pin relative h-screen">
        <img className="absolute inset-0 h-full w-full object-cover" src="/img/after.avif" alt="SkyHop's sky biome at sunset" />
        <img className="before absolute inset-0 h-full w-full object-cover" src="/img/before.avif" alt="" style={{ clipPath: "inset(0 0 0 0)" }} />
        <p className="caption absolute bottom-10 left-10 opacity-0">Sky biome</p>
      </section>
    </div>
  );
}
```
`useGSAP` cleans up on unmount; `gsap.matchMedia()` gives the reduced-motion branch. All formerly "Club" plugins (SplitText, MorphSVG, ScrollSmoother, DrawSVG...) install from the normal `gsap` package.

## 3D with React Three Fiber
```bash
npm install three @react-three/fiber @react-three/drei
```
```tsx
"use client";
import { Canvas } from "@react-three/fiber";
import { Environment, Float, OrbitControls, useGLTF } from "@react-three/drei";
import { Suspense } from "react";

function Model() {
  const { scene } = useGLTF("/models/controller.glb");   // compress with gltf-transform / Draco / Meshopt
  return <primitive object={scene} scale={1.4} />;
}

export function Hero3D() {
  return (
    <div className="h-[60vh]" aria-hidden="true">          {/* decorative; real content is text elsewhere */}
      <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 4], fov: 40 }} frameloop="demand" gl={{ antialias: true, powerPreference: "high-performance" }}>
        <Suspense fallback={null}>
          <Float speed={1.2} rotationIntensity={0.4}><Model /></Float>
          <Environment preset="city" />
        </Suspense>
        <OrbitControls enableZoom={false} autoRotate autoRotateSpeed={0.6} />
      </Canvas>
    </div>
  );
}
```
Load it lazily so it doesn't block LCP:
```tsx
// Next.js
import dynamic from "next/dynamic";
const Hero3D = dynamic(() => import("./hero-3d").then((m) => m.Hero3D), { ssr: false, loading: () => <img src="/img/hero-3d-poster.avif" alt="" /> });
```
```astro
<!-- Astro island: only loads when scrolled into view -->
<Hero3D client:visible />
```
Notes: `frameloop="demand"` with `autoRotate` may need `invalidate()` calls or `frameloop="always"`; check drei docs. Keep GLB under ~2 MB; textures as KTX2.

## Shader background (no library)
```html
<canvas id="bg" class="fixed inset-0 -z-10 h-full w-full" aria-hidden="true"></canvas>
<script type="module">
  const c = document.getElementById("bg"), gl = c.getContext("webgl");
  if (gl && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
    const fs = `precision mediump float; uniform vec2 r; uniform float t;
      void main(){ vec2 uv = gl_FragCoord.xy / r;
        float w = sin(uv.x*6.0 + t*0.4) * 0.5 + sin(uv.y*4.0 - t*0.3) * 0.5;
        vec3 a = vec3(0.06,0.09,0.16), b = vec3(0.13,0.77,0.37), d = vec3(0.02,0.71,0.83);
        vec3 col = mix(a, mix(b, d, uv.x), smoothstep(-0.2, 1.2, w) * 0.35);
        gl_FragColor = vec4(col, 1.0); }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t");
    let visible = true; document.addEventListener("visibilitychange", () => (visible = !document.hidden));
    const dpr = Math.min(devicePixelRatio, 1.5);
    (function frame(ms) {
      if (visible) {
        const w = c.clientWidth * dpr, h = c.clientHeight * dpr;
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
        gl.uniform2f(uR, w, h); gl.uniform1f(uT, ms / 1000); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      requestAnimationFrame(frame);
    })(0);
  }
</script>
```
WebGPU is available in current Chrome/Edge, Safari 26 and Firefox (Windows first) — Three.js's `WebGPURenderer` falls back to WebGL. Use WebGL unless you need compute (**unverified** exact Firefox platform coverage).

## Decision guide
| Want | Use |
|---|---|
| Hover/press feedback | CSS transitions |
| Fade/slide in on scroll | CSS scroll-driven (`@supports`) or Motion `whileInView` |
| Shared element / layout animation in React | Motion `layout`, `layoutId` |
| Pinned scroll story, scrubbed timelines | GSAP ScrollTrigger |
| Fancy headline letter animation | GSAP SplitText |
| Designer animation from After Effects | Lottie (dotLottie) |
| Interactive mascot/button with states | Rive |
| Rotating 3D product/controller | React Three Fiber + drei |
| Ambient animated background | CSS gradient or a tiny shader |
| Page transitions on a static site | View Transitions |

## Checklist
- [ ] Hero readable and LCP fine with JS disabled
- [ ] Only transform/opacity animated in loops
- [ ] Reduced-motion path for every effect (tested with the OS setting)
- [ ] Heavy libs/3D lazy-loaded; DPR capped; loops pause off-screen/tab hidden
- [ ] Text on glass/neon passes contrast
- [ ] No flashing > 3/s
- [ ] INP still ≤ 200 ms on a mid-range phone
- [ ] GSAP licence restrictions read if building an animation *tool*

## Quick reference
| Easing | Use |
|---|---|
| `cubic-bezier(.2,.7,.2,1)` | UI entrances (fast out, soft land) |
| `ease-in` | Exits |
| Spring (stiffness 200–400, damping 20–30) | Playful UI, drag |
| Durations | 150–250 ms micro, 300–500 ms entrances, ≤ 1 s storytelling |

## Effects on an Astro site without React
Most of an example sites are Astro with little or no React. Motion and GSAP both have plain-JS APIs that run in an Astro `<script>` (bundled, deduplicated, `type="module"` by default).

Not run — check before use.
```astro
<section class="features">
  <article class="card">…</article><article class="card">…</article><article class="card">…</article>
</section>
<script>
  import { animate, inView, stagger } from "motion";       // vanilla Motion (~ a few KB for these imports)
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) {
    inView(".features", (el) => {
      animate(el.querySelectorAll(".card"), { opacity: [0, 1], y: [24, 0] }, { delay: stagger(0.08), duration: 0.5, ease: [0.2, 0.7, 0.2, 1] });
    }, { margin: "-80px" });
  }
</script>
<style>
  /* Visible by default: if JS fails or reduced motion is on, the cards are simply there */
  .card { opacity: 1; }
</style>
```
Avoid a "hidden until JS runs" initial state (`opacity: 0` in CSS) unless you also add a `<noscript>` fallback; otherwise a JS error means an empty page.

```astro
<script>
  import gsap from "gsap";
  import { ScrollTrigger } from "gsap/ScrollTrigger";
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.to(".pin .before", { clipPath: "inset(0 100% 0 0)", ease: "none",
      scrollTrigger: { trigger: ".pin", start: "top top", end: "+=120%", scrub: true, pin: true } });
  });
  // With Astro's <ClientRouter /> (SPA-style navigation), re-run on astro:page-load and kill on astro:before-swap
  document.addEventListener("astro:before-swap", () => ScrollTrigger.getAll().forEach((t) => t.kill()));
</script>
```

### Astro view transitions in v7
- **Native cross-document** (`@view-transition { navigation: auto; }` in CSS) needs no JS and is the lightest option; Firefox users just get a normal page load.
- **`<ClientRouter />`** from `astro:transitions` (the v5+ name for the old `<ViewTransitions />`) gives SPA-style navigation with animations in every browser, at the cost of a small router script and the need to re-initialise scripts on `astro:page-load`.
- Astro 7 **removed** the internal `TRANSITION_*` constants and helpers such as `isTransitionBeforeSwapEvent()` and `createAnimationScope()`; listen for event names (`astro:before-preparation`, `astro:after-swap`, `astro:page-load`) directly.
- Directives still work: `transition:name="hero-shot"`, `transition:animate="fade"`, `transition:persist` (keep a playing video across pages).

## Lottie and Rive snippets
```ts
// dotLottie (web player). Not run — check before use.
import { DotLottie } from "@lottiefiles/dotlottie-web";
const canvas = document.querySelector<HTMLCanvasElement>("#mascot")!;
const player = new DotLottie({
  canvas, src: "/anim/mascot.lottie",
  autoplay: !matchMedia("(prefers-reduced-motion: reduce)").matches, loop: true,
});
new IntersectionObserver(([e]) => (e?.isIntersecting ? player.play() : player.pause())).observe(canvas);
```
```ts
// Rive with a state machine input (e.g. button hover). Not run — check before use.
import { Rive } from "@rive-app/canvas";
const r = new Rive({
  src: "/anim/toggle.riv", canvas: document.querySelector("#toggle") as HTMLCanvasElement,
  stateMachines: "Toggle", autoplay: true,
  onLoad: () => { r.resizeDrawingSurfaceToCanvas(); },
});
// const on = r.stateMachineInputs("Toggle").find((i) => i.name === "isOn"); on.value = true;
```
Give `<canvas>` an `aria-label` (or `aria-hidden="true"` if purely decorative), and keep `.lottie` files under ~100 KB.

## Effect budget for a landing page
| Effect | Budget | Notes |
|---|---|---|
| CSS hovers, entrances | Unlimited (they're free) | Stay on transform/opacity |
| One scroll story (GSAP pin) | 1 per page | Must work with keyboard and stop for reduced motion |
| Motion/GSAP JS | ≤ 40 KB gzipped | Import only what you use |
| 3D canvas | 1 per page, lazy, ≤ 2 MB assets | Poster image first; pause when off-screen |
| Shader background | ≤ 2 ms GPU per frame on an integrated GPU | Cap DPR at 1.5; render at half resolution if needed |
| Video background | ≤ 3 MB, muted, `playsinline`, poster | Not on Save-Data |

## Testing motion
```ts
// Playwright: the page must work with reduced motion. Not run — check before use.
import { test, expect } from "@playwright/test";
test("hero is visible with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".card").first()).toHaveCSS("opacity", "1");
});
```
Also record a DevTools Performance trace on a 4× CPU slowdown while scrolling: frames should stay under 16 ms and no long tasks should appear during the scroll story.

## Worked example
**Goal:** a signature "world comes alive" effect for the landing page of SkyHop, an example Godot platformer: as you scroll the hero, a muted level screenshot gains colour, the headline gets a subtle neon glow, and a pinned section reveals the game's three biomes — all in Astro, no React.

Not run — check before use.

**Step 1 — the base is static and complete.** The hero `<Picture>` (LCP), headline, sub-headline and Download button render with no JS. Effects only enhance.

**Step 2 — saturation on scroll with zero JS** (scroll-driven, progressive):
```css
.hero-shot { filter: saturate(0.6); }                 /* fallback: a gently desaturated still */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .hero-shot { animation: come-alive linear both; animation-timeline: view(); animation-range: exit-crossing 0% exit-crossing 60%; }
  }
}
@keyframes come-alive { from { filter: saturate(0.6); } to { filter: saturate(1.6); } }
```
`filter` on one image is acceptable; do not animate filters on full-page layers. Browsers without scroll timelines (older Safari/Firefox) see the still.

**Step 3 — headline glow** using the neon recipe above on the `<h1>` only, colour picked from the brand (`#E11DCA`), with body text plain.

**Step 4 — pinned biome reveal** with the vanilla GSAP snippet above: three screenshots (Forest / Desert / Sky) revealed with `clip-path` as you scroll a 120% pinned section. Under reduced motion, show the three images side by side with captions instead (a CSS grid that is the default; GSAP only adds the pin when allowed).

**Step 5 — card entrances** with vanilla Motion `inView` + `stagger`, cards visible by default.

**Step 6 — page transitions** with native `@view-transition` and `view-transition-name: hero-shot` on the hero image and on the `/download` page's screenshot so it morphs.

**Step 7 — measure.** Lighthouse mobile: LCP unchanged (still the hero image), TBT under 150 ms; check INP with the attribution beacon from [[Web Performance and Core Web Vitals]]. Run the reduced-motion Playwright test.

**Step 8 — ship one effect at a time.** If the bounce rate or wishlist clicks get worse after an effect ships (check analytics after a week), remove it — the product, not the page, should be the show.

## Pitfalls
- **Content hidden with `opacity: 0` until JS animates it in** — a script error or blocked CDN leaves a blank page. Default to visible.
- **Using `<ClientRouter />` and forgetting to re-init scripts** on `astro:page-load` — effects work on the first page only.
- **Astro 7 upgrade breaks custom transition code** that imported `TRANSITION_*` constants or `createAnimationScope()` — they were removed; use event names.
- **Animating everything** — motion becomes noise; reserve it for meaning.
- **Scroll-jacking** that breaks anchor links, find-in-page and keyboard.
- **Huge `backdrop-filter` areas** on mobile — jank. Use solid fallbacks on small screens.
- **3D model as the LCP** — use a poster image, load the canvas later.
- **Registering GSAP plugins in a Server Component file** — keep GSAP in `"use client"` modules.
- **Forgetting cleanup** of ScrollTriggers on route change (use `useGSAP` / `ctx.revert()`).

## FAQ
**Motion or GSAP for a mostly static Astro site?** Vanilla Motion (`animate`, `inView`, `scroll`) for small entrances; GSAP when you need pinned, scrubbed timelines or SplitText. Do not ship both.

**Is GSAP really free for a commercial app site?** Yes, since GSAP 3.13 (2025) all plugins are free under the standard "no charge" licence. The restriction is on building a competing no-code animation tool, not on using it in your marketing site.

**Do animations hurt SEO?** Not directly; they hurt when they delay LCP, cause layout shift, or hide content behind JS. Keep the content in HTML and visible.

**How do I make a "wow" hero without a 3D model?** A high-quality product screenshot with a scroll-driven saturation/parallax effect, a short muted demo video, or a light shader gradient behind it. All cost far less than Three.js.

**What does reduced motion mean in practice?** Replace movement (slides, parallax, zooms, auto-playing loops) with instant changes or gentle fades. Colour changes and opacity fades are usually fine.

**Can Lottie replace a demo video?** For UI explainer animations, yes, and it is smaller and crisp at any size. For showing the real app working, a video is more convincing.

**Why does my backdrop-filter blur stutter on laptops?** Large blurred areas are re-rendered on every scroll frame, especially on integrated GPUs. Shrink the area, reduce blur radius, or use a solid translucent fallback on small screens.

**Should effects run while the tab is hidden?** No. `requestAnimationFrame` pauses automatically in hidden tabs, but timers and video do not — pause them on `visibilitychange`.

## What great looks like
- [ ] **Every animation has a job**: feedback (press, save), orientation (where did this come from), continuity (page/list changes) or delight in one signature moment — never constant motion for its own sake.
- [ ] **Motion tokens** (durations, easings) are defined once and reused, so the site moves with one personality.
- [ ] **60 fps on a mid-range phone**: only `transform`/`opacity` in loops; no long tasks during scroll; DevTools Performance shows no layout or paint storms.
- [ ] **Reduced motion** is designed, not just disabled: movement becomes fades or instant changes, and nothing important is lost.
- [ ] **Content is visible without JavaScript**, and an effect failing to load never hides text or buttons.
- [ ] **Interruptible**: hovering out, clicking again or navigating mid-animation does not leave broken states.
- [ ] **Exit animations are short** (about 60–75% of the entrance duration) so the UI never feels sluggish.
- [ ] **Accessible**: focus is not lost during transitions, animated counters do not spam screen readers, nothing flashes more than three times a second.

## Motion tokens
```css
:root {
  --dur-1: 120ms;   /* press, toggle */
  --dur-2: 200ms;   /* hover, small reveals */
  --dur-3: 320ms;   /* dialogs, panels */
  --dur-4: 500ms;   /* page-level, storytelling */
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);      /* entrances */
  --ease-in: cubic-bezier(0.55, 0, 1, 0.45);       /* exits */
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);   /* moves between two places */
  --ease-spring: linear(0, 0.38 9%, 0.83 19%, 1.03 28%, 1.07 34%, 1.02 47%, 0.99 60%, 1);  /* CSS linear() spring approximation */
}
@media (prefers-reduced-motion: reduce) { :root { --dur-1: 0ms; --dur-2: 0ms; --dur-3: 0ms; --dur-4: 0ms; } }
```
`linear()` easing is Baseline and lets CSS approximate springs and bounces without JavaScript. In Tailwind v4, expose these as `--ease-*` and `--animate-*` theme variables.

## Recipe library
Not run — check before use.

**Dialog that animates in and out (no JS animation library).**
```css
dialog {
  opacity: 0; translate: 0 12px; scale: 0.98;
  transition: opacity var(--dur-3) var(--ease-out), translate var(--dur-3) var(--ease-out), scale var(--dur-3) var(--ease-out),
              overlay var(--dur-3) allow-discrete, display var(--dur-3) allow-discrete;
}
dialog[open] { opacity: 1; translate: 0 0; scale: 1; }
@starting-style { dialog[open] { opacity: 0; translate: 0 12px; scale: 0.98; } }
dialog::backdrop { background: rgb(0 0 0 / 0); transition: background var(--dur-3), overlay var(--dur-3) allow-discrete, display var(--dur-3) allow-discrete; }
dialog[open]::backdrop { background: rgb(0 0 0 / 0.5); }
@starting-style { dialog[open]::backdrop { background: rgb(0 0 0 / 0); } }
```

**Accordion that animates to `auto` height** — the grid-rows trick works everywhere today; `interpolate-size` is the future.
```css
.acc-panel { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--dur-3) var(--ease-out); }
.acc-panel > div { overflow: hidden; }
.acc[aria-expanded="true"] + .acc-panel { grid-template-rows: 1fr; }
/* Progressive: native <details> with interpolate-size where supported */
@supports (interpolate-size: allow-keywords) {
  :root { interpolate-size: allow-keywords; }
  details::details-content { block-size: 0; overflow: clip; transition: block-size var(--dur-3) var(--ease-out), content-visibility var(--dur-3) allow-discrete; }
  details[open]::details-content { block-size: auto; }
}
```

**Skeleton shimmer** that stops for reduced motion and does not repaint the whole page.
```css
.skeleton { position: relative; overflow: hidden; background: var(--surface); border-radius: var(--radius); }
.skeleton::after {
  content: ""; position: absolute; inset: 0; translate: -100% 0;
  background: linear-gradient(90deg, transparent, color-mix(in oklch, var(--fg), transparent 92%), transparent);
  animation: shimmer 1.4s infinite;
}
@keyframes shimmer { to { translate: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .skeleton::after { animation: none; } }
```

**Count-up number** that is accessible (screen readers get the final value once).
```ts
export function countUp(el: HTMLElement, to: number, ms = 900) {
  el.setAttribute("aria-label", to.toLocaleString());            // read the final number, not every frame
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = to.toLocaleString(); return; }
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(to * eased).toLocaleString();
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
```
Use `font-variant-numeric: tabular-nums` so the width does not wobble.

**Pointer tilt card** (desktop only, cheap).
```ts
document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
  if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(800px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
  });
  card.addEventListener("pointerleave", () => { card.style.transform = ""; });
});
```
Add `transition: transform var(--dur-2) var(--ease-out)` so leaving eases back. Keep tilt under ~6° — more looks cheap and hurts readability.

**List reorder and add/remove in React with Motion.**
```tsx
"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function TaskList({ tasks }: { tasks: { id: string; title: string }[] }) {
  const reduce = useReducedMotion();
  return (
    <ul>
      <AnimatePresence initial={false}>
        {tasks.map((t) => (
          <motion.li key={t.id} layout={!reduce}
            initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -16, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}>
            {t.title}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
```

**Same-document view transition for any DOM change** (filters, tabs) without a library:
```ts
function update(change: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  document.startViewTransition(change);
}
// update(() => renderFilteredGrid(filter));   give grid items unique view-transition-name values (or view-transition-name: match-element where supported)
```

**SvelteKit page transitions with the View Transitions API** (the documented `onNavigate` pattern):
```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import { onNavigate } from "$app/navigation";
  let { children } = $props();
  onNavigate((navigation) => {
    if (!document.startViewTransition) return;
    return new Promise((resolve) => {
      document.startViewTransition(async () => { resolve(); await navigation.complete; });
    });
  });
</script>
{@render children()}
```
React has an experimental `<ViewTransition>` component in canary/experimental channels; check whether your React 19.x release includes it before relying on it (**unverified**).

## Second worked example: a live-event page for a Roblox experience
**Goal:** a page for an example Roblox experience's weekend event: countdown to start, what's new, active codes with copy buttons, and a celebratory moment when the event goes live — fun and "game-like", but fast on phones and calm for reduced-motion users. In-game UI style belongs to [[Roblox UI References]]; this is the website.

Not run — check before use.

**Step 1 — static first.** Astro page with the event start time as an ISO string in the HTML (`<time datetime="2026-12-05T17:00:00Z">`), formatted to the visitor's time zone with `Intl.DateTimeFormat` in a tiny script. Without JS the UTC time still shows.

**Step 2 — countdown that does not burn the CPU.**
```ts
const end = Date.parse(document.querySelector("time[data-countdown]")!.getAttribute("datetime")!);
const out = document.getElementById("countdown")!;
function tick() {
  const s = Math.max(0, Math.floor((end - Date.now()) / 1000));
  out.textContent = `${Math.floor(s / 86400)}d ${Math.floor(s / 3600) % 24}h ${Math.floor(s / 60) % 60}m ${s % 60}s`;
  if (s === 0) return goLive();
  setTimeout(tick, 1000 - (Date.now() % 1000));     // align to the second; no rAF needed for 1 Hz updates
}
tick();
```
The countdown element is **not** a live region (it would announce every second); provide a separate "Starts Saturday 17:00 your time" sentence for screen readers.

**Step 3 — flip digits with CSS only.** Each digit change toggles a class that runs a 200 ms `rotateX` keyframe on the digit (transform only). Under reduced motion the digits just change.

**Step 4 — the go-live moment.** `goLive()` swaps the countdown for a "Play now" button (deep link to the experience) and fires a short confetti burst using a small canvas library loaded on demand — skipped entirely under `prefers-reduced-motion` and when the tab is hidden. One burst, under two seconds, no sound.

**Step 5 — codes with satisfying copy feedback.**
```html
<button class="code" data-code="WINTER26" aria-describedby="copy-status">WINTER26 <span aria-hidden="true">⧉</span></button>
<p id="copy-status" class="sr-only" aria-live="polite"></p>
```
On click: `navigator.clipboard.writeText(code)`, add a class that scales the chip to 0.96 and back with `--ease-spring`, swap the icon to a tick for 1.5 s, and announce "Code WINTER26 copied". Expired codes are shown struck through **with** the word "Expired" (not colour alone).

**Step 6 — game-styled but readable.** Chunky rounded display font for headings only, body in a system or variable sans; bright accent on dark with text passing 4.5:1; one glowing element (the Play button), not ten ([[Dark Mode, Glass and Neon Styles Done Right]]).

**Step 7 — measure on a cheap Android phone.** LCP is the event key art (AVIF, eager, high priority); the confetti library is not in the initial bundle; INP on the copy buttons stays under 100 ms.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| `transition: all` | List the properties (`transition: opacity …, translate …`) |
| Animating `height`, `top`, `left`, `box-shadow` in loops | `transform`/`opacity`; pre-render shadows on a pseudo-element and fade its opacity |
| Elements start at `opacity: 0` in CSS and wait for JS | Visible by default; JS adds the "from" state just before animating |
| Reduced motion = remove all feedback | Keep fades and state changes; remove movement |
| Live region on a ticking countdown or counter | Static label for screen readers; announce only meaningful changes |
| GSAP and Motion and Lottie on one landing page | Pick one library per page |
| `setInterval(…, 16)` for animation | `requestAnimationFrame`, or CSS |
| Scroll listeners doing layout reads on every event | Scroll-driven CSS or IntersectionObserver |
| Infinite animations with no pause | Pause off-screen and on `visibilitychange`; offer a pause control for anything > 5 s (WCAG 2.2.2) |
| Exit animations as long as entrances | Exits ~60–75% of entrance duration |

## More FAQ
**How long should UI animations be?** 100–200 ms for direct feedback, 200–350 ms for panels and dialogs, up to ~500 ms for page-level moves. Longer than that feels slow unless it is storytelling the user chose to scroll through.

**Springs or easing curves?** Springs feel natural for things users drag or toggle and handle interruption well (Motion). Curves are simpler and fine for entrances. CSS `linear()` can approximate springs without JS.

**Are view transitions accessible?** They are visual only; focus and the accessibility tree update normally. Keep them short, avoid big zooms, and disable them under reduced motion.

**What is the cheapest "premium" effect?** Good typography with `text-wrap: balance`, a subtle radial gradient behind the hero, crisp product shots with a 1 px ring and soft shadow, and 200 ms hover lifts on cards. No library needed.

**How do I test animation jank on a fast PC?** DevTools Performance with 6× CPU throttling, the Rendering panel's "Frame rendering stats" and "Paint flashing", and a real low-end Android phone over USB debugging.

## Unverified / changes fast
- Vanilla Motion API names (`animate`, `inView`, `stagger` from `"motion"`) and bundle sizes: **unverified** for the latest Motion major.
- `@lottiefiles/dotlottie-web` and `@rive-app/canvas` constructor options: **unverified** for current versions.
- Astro 7 removed transition internals: confirmed in the v7 upgrade guide (checked 2026-11-28).
- Library sizes are approximate.
- Motion latest version (14.14.0 seen) and API additions such as `AnimateView` (needs React 19.3): **unverified** details.
- GSAP licence wording on competing no-code tools: **unverified**; read the standard licence.
- WebGPU availability per browser/OS: **unverified** for Firefox on macOS/Linux.
- Scroll-driven animations in Firefox 159: see [[Modern HTML and CSS Features]].
- React `<ViewTransition>` component availability in stable React 19.3: **unverified** 2026-12-01.
- `view-transition-name: match-element` support: Chromium-first, **unverified** elsewhere.
- `::details-content` + `interpolate-size` accordion: Chromium-led, **unverified** in Firefox/Safari.
- The `linear()` spring stop values are an approximation; generate exact ones with a linear-easing generator tool.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — open-source sites using Motion, GSAP and R3F to study.
- [[Reference Repos - Godot, Unity and Indie Games]] — for web-game style effects and juice.
- [[Template - Astro Marketing Site]] — starter where these vanilla snippets drop in.
- [[Cookbook - React and Frontend Recipes]] — Motion recipes for React islands.
- [[Performance Budgets and Measurement Recipes]] — frame-time and JS budgets.
- GSAP docs: https://gsap.com/docs/v3/ — ScrollTrigger, SplitText, matchMedia.
- Motion docs: https://motion.dev/docs — vanilla and React APIs.
- MDN scroll-driven animations: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll-driven_animations — timelines and ranges.
- [[Roblox UI References]] and [[Dark Mode, Glass and Neon Styles Done Right]] — visual language for the game event page.
- [[Motion and Micro-interactions]] — timing and easing theory behind the tokens.

## Sources
- https://docs.astro.build/en/guides/upgrade-to/v7/ — `astro:transitions` internals removed (checked 2026-11-28)
- https://webflow.com/blog/gsap-becomes-free — GSAP 100% free incl. plugins (checked 2026-11)
- https://gsap.com/community/standard-license/ — standard "no charge" licence (checked 2026-11)
- https://motion.dev/docs/react-upgrade-guide — Motion v14, `motion/react` (checked 2026-11)
- https://web.dev/blog/web-platform-10-2026 — scroll-driven animations Baseline (checked 2026-11)
- https://r3f.docs.pmnd.rs — React Three Fiber (checked 2026-11)
- https://threejs.org/docs — Three.js, WebGPURenderer
- https://svelte.dev/blog/view-transitions — `onNavigate` + View Transitions pattern for SvelteKit (checked from memory 2026-12-01)
- https://developer.mozilla.org/en-US/docs/Web/CSS/easing-function/linear — `linear()` easing (checked from memory)
- https://developer.chrome.com/blog/entry-exit-animations — `@starting-style`, `allow-discrete`, `overlay` (checked from memory)
- https://motion.dev/docs/react-animate-presence — `AnimatePresence`, `layout` (checked from memory, **unverified** current API)

## Related
- [[Browser Games with Phaser 4 and HTML5 Canvas]] (added 2026-12-01)
- [[Web Development MOC]] · [[Motion and Micro-interactions]] · [[Game Feel and Juice]] · [[Shaders and VFX Basics]]
- [[Modern HTML and CSS Features]] · [[Web Performance and Core Web Vitals]] · [[UI Trends 2025-2026]] · [[Landing Pages That Sell an App]]
