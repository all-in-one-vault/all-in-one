---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, react, typescript, server-components, hooks]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "React 19 + TypeScript patterns for websites in 2026: typed components, composition, Server vs Client Components, Suspense streaming, custom hooks, React 19 form hooks (useActionState, useOptimistic), React Compiler, and the effect mistakes to avoid."
use-when: ["writing React components for a Next.js, React Router or Vite site", "deciding what should be a Server Component vs a Client Component", "typing props, events and refs in TypeScript", "cleaning up useEffect-heavy code"]
stack: [react, typescript, nextjs, vite]
level: intermediate
verified: 2026-11-28
---

# TypeScript and React Patterns for Websites

> [!summary] TL;DR
> - **Default to Server Components** (Next.js App Router, React Router RSC). Add `"use client"` only to the leaf that needs state, effects or browser APIs.
> - Type props with a plain `type Props = { ... }`, extend native elements with `React.ComponentProps<"button">`, and pass `ref` as a normal prop (React 19 — no `forwardRef`).
> - Turn on the **React Compiler** (1.0, stable since 2025-10) and stop hand-writing most `useMemo`/`useCallback`.
> - Forms: use `<form action={fn}>` with **`useActionState`**, **`useFormStatus`** and **`useOptimistic`** instead of hand-rolled loading flags.
> - Most `useEffect` calls in websites are bugs waiting to happen: derive values during render, fetch on the server, and use event handlers for events.

## Use this note when
- You are writing components and want the 2026 way, not 2020 tutorials.
- A page is slow or flickers because everything is a Client Component.
- You need correct TypeScript types for children, events, refs and polymorphic components.

Read instead: [[TypeScript Essentials for Apps]] for the language itself (TS 7), [[Data Fetching and State on the Web]] for TanStack Query/Zustand, [[Forms and Validation with React Hook Form and Zod]] for complex forms.

## Versions (checked 2026-11)
- **React 19.3** (19.3.0 on 2026-09-09; **19.3.1** is the latest, 2026-10-14, with security patch releases 19.2.9 / 19.1.10 / 19.0.9 the same day — GitHub releases, checked 2026-12-01). Next.js 16.4 (2026-10) ships React 19.3 features. React 19.2 (2025-10) added `<Activity>` and `useEffectEvent`. Stay on the newest patch of whichever minor you use: React Server Components have had several security advisories.
- **React Compiler 1.0** stable since 2025-10; `babel-plugin-react-compiler`, supported in Next.js (`reactCompiler: true`) and Vite.
- **TypeScript 7** compiler stable since 2026-07 (see [[TypeScript Essentials for Apps]]).

## Server vs Client Components

| Server Component (default) | Client Component (`"use client"`) |
|---|---|
| Runs on the server at request or build time | Runs on the server for HTML, then **hydrates** in the browser |
| Can be `async`, can read DB/files/secrets | Cannot read secrets |
| Ships **zero** JS for itself | Ships its code + dependencies to the browser |
| No `useState`, `useEffect`, event handlers | Has state, effects, handlers, browser APIs |
| Can render Client Components and pass serialisable props | Can receive Server Components as `children` |

**The pattern:** keep pages and layouts on the server, push interactivity to small leaves.

Not run — check before use.

```tsx
// app/pricing/page.tsx — Server Component (no directive)
import { getPlans } from "@/lib/plans";      // reads DB or a JSON file
import { BillingToggle } from "./billing-toggle";
import { PlanCard } from "./plan-card";

export default async function PricingPage() {
  const plans = await getPlans();
  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-4xl font-bold">Pricing</h1>
      <BillingToggle>
        {plans.map((p) => <PlanCard key={p.id} plan={p} />)}
      </BillingToggle>
    </main>
  );
}
```
```tsx
// app/pricing/billing-toggle.tsx — Client leaf
"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

type Cycle = "monthly" | "yearly";
const CycleContext = createContext<Cycle>("monthly");
export const useCycle = () => useContext(CycleContext);

export function BillingToggle({ children }: { children: ReactNode }) {
  const [cycle, setCycle] = useState<Cycle>("yearly");
  return (
    <CycleContext value={cycle}>
      <div role="group" aria-label="Billing cycle" className="my-6 flex gap-2">
        {(["monthly", "yearly"] as const).map((c) => (
          <button key={c} aria-pressed={cycle === c} onClick={() => setCycle(c)}
            className="rounded-full px-4 py-1 aria-pressed:bg-brand-500 aria-pressed:text-white">
            {c === "yearly" ? "Yearly (2 months free)" : "Monthly"}
          </button>
        ))}
      </div>
      {children}
    </CycleContext>
  );
}
```
`PlanCard` can be a Client Component that calls `useCycle()`, while the list and data stay server-rendered. In React 19 you render `<CycleContext value>` directly (no `.Provider`).

## Typing components

```tsx
import type { ComponentProps, ReactNode } from "react";

// 1. Simple props
type BadgeProps = { tone?: "info" | "success" | "danger"; children: ReactNode };
export function Badge({ tone = "info", children }: BadgeProps) {
  const tones = { info: "bg-sky-100 text-sky-900", success: "bg-green-100 text-green-900", danger: "bg-red-100 text-red-900" };
  return <span className={`rounded px-2 py-0.5 text-sm ${tones[tone]}`}>{children}</span>;
}

// 2. Extend a native element (gets onClick, disabled, type, aria-*, ref...)
type ButtonProps = ComponentProps<"button"> & { variant?: "primary" | "ghost" };
export function Button({ variant = "primary", className = "", ...rest }: ButtonProps) {
  const base = "inline-flex items-center gap-2 rounded-lg px-4 py-2 font-semibold focus-visible:outline-2";
  const v = variant === "primary" ? "bg-brand-500 text-white hover:bg-brand-700" : "hover:bg-black/5";
  return <button className={`${base} ${v} ${className}`} {...rest} />;   // ref passes through in React 19
}

// 3. Discriminated union props: impossible states can't compile
type LinkOrButton =
  | ({ as: "a" } & ComponentProps<"a">)
  | ({ as?: "button" } & ComponentProps<"button">);
export function Action(props: LinkOrButton) {
  if (props.as === "a") { const { as, ...a } = props; return <a {...a} />; }
  const { as, ...b } = props; return <button {...b} />;
}

// 4. Event types
function onChange(e: React.ChangeEvent<HTMLInputElement>) { console.log(e.currentTarget.value); }
function onSubmit(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); }

// 5. Generic list component
type ListProps<T> = { items: T[]; render: (item: T) => ReactNode; getKey: (item: T) => string };
export function List<T>({ items, render, getKey }: ListProps<T>) {
  return <ul>{items.map((i) => <li key={getKey(i)}>{render(i)}</li>)}</ul>;
}
```

## Composition beats configuration
- Prefer `children` and **slots** (`header`, `footer` props of type `ReactNode`) over 15 boolean props.
- **Compound components** (`<Tabs><Tabs.List/><Tabs.Panel/></Tabs>`) share state through context.
- Pass Server Components *into* Client Components as `children` to keep them server-rendered.

## Streaming with Suspense
```tsx
// app/dashboard/page.tsx
import { Suspense } from "react";
export default function Dashboard() {
  return (
    <>
      <h1>Dashboard</h1>
      <Suspense fallback={<div className="h-40 animate-pulse rounded bg-black/5" />}>
        <RecentActivity />   {/* async Server Component; streams in when ready */}
      </Suspense>
    </>
  );
}
async function RecentActivity() {
  const rows = await fetch("https://api.example.com/activity", { cache: "no-store" }).then((r) => r.json());
  return <ul>{rows.map((r: { id: string; text: string }) => <li key={r.id}>{r.text}</li>)}</ul>;
}
```
Next.js also uses `loading.tsx` (Suspense for a whole route) and `error.tsx` (error boundary, must be a Client Component).

## React 19 form hooks
```tsx
"use client";
import { useActionState, useOptimistic } from "react";
import { useFormStatus } from "react-dom";
import { subscribe, type SubscribeState } from "./actions"; // a Server Action

function SubmitButton() {
  const { pending } = useFormStatus();          // reads the parent <form>
  return <button disabled={pending}>{pending ? "Joining…" : "Join waitlist"}</button>;
}

export function Waitlist() {
  const [state, formAction] = useActionState<SubscribeState, FormData>(subscribe, { ok: false });
  return (
    <form action={formAction} className="flex gap-2">
      <label htmlFor="email" className="sr-only">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required />
      <SubmitButton />
      <p aria-live="polite">{state.ok ? "You're on the list." : state.error}</p>
    </form>
  );
}

// Optimistic like button
export function Like({ count, like }: { count: number; like: () => Promise<void> }) {
  const [optimistic, addOptimistic] = useOptimistic(count, (c, n: number) => c + n);
  return (
    <form action={async () => { addOptimistic(1); await like(); }}>
      <button>♥ {optimistic}</button>
    </form>
  );
}
```
The Server Action side, with validation, is in [[Forms and Validation with React Hook Form and Zod]].

## Custom hooks worth having
```tsx
"use client";
import { useEffect, useState, useSyncExternalStore } from "react";

// Media query without hydration mismatch
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => matchMedia(query).matches,
    () => false,                                   // server snapshot
  );
}

// Debounced value (search boxes)
export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
```

## Effects: what to do instead

| You wrote | Do this |
|---|---|
| `useEffect(() => setFull(first + " " + last), [first, last])` | `const full = first + " " + last;` during render |
| `useEffect` to fetch data on mount | Fetch in a Server Component / loader, or TanStack Query |
| `useEffect` to reset state when a prop changes | Give the component a `key={id}` |
| `useEffect` to respond to a click | Put the logic in the `onClick` handler |
| `useEffect` that reads latest props inside a subscription | `useEffectEvent` (React 19.2) |
| `useMemo`/`useCallback` everywhere | React Compiler |
Effects are for **syncing with outside systems**: subscriptions, timers, DOM APIs, analytics.

## Enable the React Compiler
```ts
// next.config.ts
import type { NextConfig } from "next";
const config: NextConfig = { reactCompiler: true };
export default config;
```
```ts
// vite.config.ts
import react from "@vitejs/plugin-react";
export default { plugins: [react({ babel: { plugins: ["babel-plugin-react-compiler"] } })] };
```
Install: `npm i -D babel-plugin-react-compiler` and `eslint-plugin-react-hooks` (latest) so the linter flags code the compiler can't optimise.

> [!warning] Outdated for Vite 8 (checked 2026-11-28)
> The Vite snippet above only works with `@vitejs/plugin-react` 5.x or older. On v6 (Vite 8, Astro 7) see **Correction: React Compiler on Vite 8** below.

## Folder layout for a site
```text
src/ (or app/ in Next.js)
  components/ui/        ← primitives (Button, Dialog) — shadcn lives here
  components/marketing/ ← Hero, FeatureGrid, PricingTable, FAQ
  features/billing/     ← feature folders: components + hooks + actions together
  lib/                  ← db.ts, auth.ts, env.ts, utils.ts (server-only marked)
  hooks/
```
Mark server-only modules: `import "server-only";` at the top of `lib/db.ts` so a Client Component import fails at build time.

## Decision guide
| Question | Answer |
|---|---|
| Does it need `useState`, effects, `window`, or `onClick`? | Client Component leaf |
| Does it read secrets, DB, or big libraries (markdown, syntax highlighting)? | Server Component |
| Shared UI state across distant components? | Context for low-frequency, Zustand for high-frequency (see [[Data Fetching and State on the Web]]) |
| Shareable UI state (filters, tabs)? | URL search params |
| Need memoisation? | Turn on the compiler first; measure before hand-memoising |

## Checklist
- [ ] `"use client"` only on leaves; pages and layouts are Server Components
- [ ] `server-only` import on modules with secrets
- [ ] Props typed, no `any`; native props via `ComponentProps<"el">`
- [ ] Every list has stable `key`s (ids, not indexes)
- [ ] React Compiler on; `eslint-plugin-react-hooks` passing
- [ ] Suspense boundaries around slow data; `error.tsx` for routes
- [ ] No effect that only derives state

## Quick reference
| API | Use |
|---|---|
| `use(promise)` / `use(context)` | Read a promise (in Suspense) or context, even conditionally |
| `useActionState(fn, init)` | Form state + pending from an action |
| `useFormStatus()` | Pending state of the parent form |
| `useOptimistic(state, reducer)` | Instant UI before the server replies |
| `useTransition()` | Mark non-urgent updates (keeps INP low) |
| `useDeferredValue(v)` | Lag a value for heavy renders |
| `useId()` | Stable ids for label/aria pairs |
| `<Activity mode="hidden">` | Keep hidden UI state without rendering cost (19.2) |
| `useEffectEvent(fn)` | Non-reactive event logic used inside effects (19.2) |

## Correction: React Compiler on Vite 8 (2026-11-28)
The `react({ babel: { plugins: [...] } })` snippet above is the **legacy** form. `@vitejs/plugin-react` **v6.0.0** (the line that pairs with Vite 8) removed Babel as a dependency, and the inline `babel` option no longer runs the compiler — reportedly **silently** (the build passes, nothing is optimised). Current setup per the plugin README:

Not run — check before use.
```bash
npm i -D babel-plugin-react-compiler @rolldown/plugin-babel @babel/core
```
```ts
// vite.config.ts — Vite 8 + @vitejs/plugin-react 6.x
import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";

export default defineConfig({
  plugins: [
    babel({ presets: [reactCompilerPreset()] }), // one write-up says this must come BEFORE react()
    react(),
  ],
});
```
- `@vitejs/plugin-react` **6.1** added an experimental `compiler` option that uses a Rust port of the compiler via the optional peer `oxc-transform-react`; Oxc announced React Compiler support on 2026-08-18. Treat it as **unverified** for production until it leaves experimental.
- Astro 7 also runs on Vite 8, so `@astrojs/react` islands follow the same rule — check the integration's docs for its compiler flag rather than passing Babel options.
- Next.js 16 is unaffected: `reactCompiler: true` in `next.config.ts` still works (it uses its own SWC/Babel path).
- **How to confirm it runs:** React DevTools shows a "Memo ✨" badge on compiled components. If no badge appears, the compiler is not running.

## TypeScript settings for a React site (TS 7)
```jsonc
// tsconfig.json — the parts that matter. Not run — check before use.
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["DOM", "DOM.Iterable", "ES2023"],
    "module": "preserve",              // bundler decides; pairs with moduleResolution bundler
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,  // arr[0] is T | undefined — catches real bugs
    "exactOptionalPropertyTypes": true,
    "verbatimModuleSyntax": true,      // forces `import type` for types
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true,
    "paths": { "@/*": ["./src/*"] }
  }
}
```
- TypeScript 7 (the Go-based native compiler, `tsgo`) is npm `latest` as of 2026-11. It is roughly an order of magnitude faster on type-checks. A few older options (`baseUrl`-only path mapping, `moduleResolution: node10`, ES5 target) are removed or deprecated — see [[TypeScript Essentials for Apps]] and [[Errors and Fixes - TypeScript, Node and Web Builds]].
- `exactOptionalPropertyTypes` makes `{ title?: string }` refuse `title: undefined`. It surfaces bugs but some libraries' types fail with it; turn it off if a dependency fights you.
- Next.js generates `next-env.d.ts` and typed routes (`typedRoutes: true` in 16) — commit the config, not generated files.

## More patterns that come up on real sites
**Typed env access (server only).**
```ts
// src/lib/env.ts
import "server-only";
import { z } from "zod";
const Env = z.object({
  DATABASE_URL: z.url(),
  PADDLE_API_KEY: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: z.url(),
});
export const env = Env.parse(process.env); // fails the build/boot with a clear message
```
**`satisfies` for config objects** — keeps literal types and checks the shape:
```ts
const nav = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
] as const satisfies readonly { href: `/${string}`; label: string }[];
```
**Polymorphic `asChild`-style slot without a library** — use `React.cloneElement` sparingly; prefer the `render` prop pattern Base UI uses:
```tsx
type RenderProp = { render?: React.ReactElement<{ className?: string }> };
export function Pill({ render, children }: RenderProp & { children: React.ReactNode }) {
  const className = "rounded-full bg-black/5 px-3 py-1 text-sm";
  return render ? React.cloneElement(render, { className }, children) : <span className={className}>{children}</span>;
}
```
**Error boundaries in plain React (Vite SPA)** — still a class component, or the `react-error-boundary` package (`<ErrorBoundary fallback={…}>`). In Next.js use `error.tsx`.

**`use()` with a promise passed from a Server Component** — start the fetch on the server, pass the promise to a Client Component, unwrap with `use()` inside Suspense. This streams data without a client fetch waterfall.

## Worked example
**Goal:** the `/download` page for SnapTray, an example Windows screenshot tool, in Next.js 16 — server-rendered release info, a small client leaf that picks the right file for the visitor's CPU, and a streamed changelog.

Not run — check before use.

**Step 1 — type the release manifest once.**
```ts
// src/features/releases/types.ts
export type Arch = "x64" | "arm64";
export type Asset = { arch: Arch; kind: "installer" | "portable"; url: string; sizeBytes: number; sha256: string };
export type Release = { version: `${number}.${number}.${number}`; date: string; assets: Asset[]; notesUrl: string };
```

**Step 2 — load it on the server, cached.**
```ts
// src/features/releases/get-latest.ts
import "server-only";
import type { Release } from "./types";

export async function getLatestRelease(): Promise<Release> {
  "use cache";                                    // Next 16 Cache Components; or fetch with next: { revalidate }
  const res = await fetch("https://updates.example.com/snaptray/latest.json");
  if (!res.ok) throw new Error(`manifest ${res.status}`);
  return (await res.json()) as Release;           // validate with Zod in production
}
```

**Step 3 — the page stays a Server Component.**
```tsx
// app/download/page.tsx
import { Suspense } from "react";
import { getLatestRelease } from "@/features/releases/get-latest";
import { DownloadButton } from "@/features/releases/download-button";
import { Changelog } from "@/features/releases/changelog";

export default async function DownloadPage() {
  const release = await getLatestRelease();
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-4xl font-bold">Download SnapTray {release.version}</h1>
      <p className="text-muted-foreground">Windows 10 and 11 · x64 and ARM64</p>
      <DownloadButton assets={release.assets} />
      <Suspense fallback={<p>Loading changelog…</p>}>
        <Changelog url={release.notesUrl} />
      </Suspense>
    </main>
  );
}
```

**Step 4 — the only client code: detect ARM64.**
```tsx
// src/features/releases/download-button.tsx
"use client";
import { useSyncExternalStore } from "react";
import type { Arch, Asset } from "./types";

type UAData = { getHighEntropyValues(h: string[]): Promise<{ architecture?: string; bitness?: string }> };
let detected: Arch = "x64";
const subscribe = (cb: () => void) => {
  const uad = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;
  uad?.getHighEntropyValues(["architecture", "bitness"]).then((v) => {
    detected = v.architecture === "arm" ? "arm64" : "x64";
    cb();
  });
  return () => {};
};

export function DownloadButton({ assets }: { assets: Asset[] }) {
  const arch = useSyncExternalStore(subscribe, () => detected, () => "x64" as Arch);
  const main = assets.find((a) => a.arch === arch && a.kind === "installer") ?? assets[0];
  if (!main) return null;
  const mb = (main.sizeBytes / 1_048_576).toFixed(1);
  return (
    <div className="my-6 space-y-2">
      <a href={main.url} className="inline-flex rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground">
        Download for Windows ({arch}) · {mb} MB
      </a>
      <p className="text-xs text-muted-foreground">SHA-256: <code className="break-all">{main.sha256}</code></p>
    </div>
  );
}
```
`navigator.userAgentData` exists only in Chromium browsers; Firefox and Safari fall back to x64, which is right for most Windows PCs. Always list every asset below the button too.

**Step 5 — stream the changelog** as an async Server Component that fetches Markdown and renders it on the server (no Markdown library shipped to the browser).

**Step 6 — check the boundary.** Run `next build` and read the route table: `/download` should show a small first-load JS figure (the button only). If it jumps, something imported a heavy module into the client leaf.

## Pitfalls
- **Copying the old `react({ babel })` compiler snippet onto Vite 8** — it builds but the compiler never runs. Use `@rolldown/plugin-babel` + `reactCompilerPreset()`.
- **`navigator` access during render** in a Client Component — crashes server rendering. Read it in `useSyncExternalStore` or an effect.
- **`"use client"` at the top of `layout.tsx`** turns the whole tree into client JS. Move it down.
- **Passing functions or class instances from Server to Client Components** — props must be serialisable (Server Actions are the exception).
- **Hydration mismatch** from `Date.now()`, `Math.random()` or `window` checks in render. Use `useSyncExternalStore` with a server snapshot or render in an effect.
- **Context provider at the root re-rendering everything** on each keystroke. Split contexts or use Zustand selectors.
- **Index as key** in lists that reorder — state jumps between rows.
- **Treating Server Actions as private** — they are public POST endpoints. Validate and authorise every one.

## FAQ
**Should a marketing site use React at all?** Usually not for the whole page. Astro with React islands only where needed (pricing toggle, checkout button) ships far less JS; see [[Choosing a Web Stack in 2026]].

**Do I still need `forwardRef`?** No, in React 19 `ref` is a normal prop on function components. `forwardRef` still works but is on the way out.

**Is `useMemo` now pointless?** With the React Compiler running, mostly yes. Keep it for truly expensive work in code the compiler skips (it bails out on rule-breaking code; the ESLint plugin tells you where).

**How do I share types between the site and the Windows app's update server?** Put the JSON shape in a Zod schema in a shared package and generate the TS types from it; the C# side can use a JSON Schema exported from Zod 4 (`z.toJSONSchema`). See [[Data Formats and Serialisation Cheat Sheet]].

**`type` or `interface` for props?** Either; pick one per codebase. `type` handles unions and mapped types, which props often need, so it is the common default.

**Why does a Server Component error say "functions cannot be passed"?** You passed an event handler or class instance across the boundary. Move the handler into the Client Component, or pass a Server Action.

**Can a Client Component import a Server Component?** No — it would become client code. Pass the Server Component in as `children` or another `ReactNode` prop instead.

**Where do I put Zod validation of fetched JSON?** At the boundary where data enters: the server function that fetches it. Then everything downstream trusts the inferred type.

## What great looks like
- [ ] **`next build` (or the Vite build) shows small first-load JS per route**, and every `"use client"` file is a leaf you can justify.
- [ ] **`tsc --noEmit` passes with `strict`** and no `any`, `@ts-ignore` or non-null `!` on data from outside (use Zod at the boundary).
- [ ] **Every Server Action and route handler goes through one wrapper** that authenticates, validates input with Zod and returns a typed result — no ad-hoc copies.
- [ ] **Components have a clear API**: native props passed through, `className` merged with `cn()`, `ref` forwarded by default (React 19), controlled and uncontrolled modes where it makes sense, `data-slot`/`data-state` attributes for styling.
- [ ] **No hydration warnings** in the console on any page.
- [ ] **Loading, empty and error states exist** for every async boundary (`Suspense` + `error.tsx` / error boundary).
- [ ] **Tests**: unit tests for logic, component tests for tricky interactive components, Playwright for the main flows ([[Testing TypeScript, Python and Rust Code]], [[End-to-End Web Testing with Playwright]]).
- [ ] **React Compiler is confirmed running** (Memo badge in DevTools) and `eslint-plugin-react-hooks` reports no violations.

## One wrapper for every Server Action
Repeating "get session → parse → try/catch → return" in every action is where security bugs creep in. Centralise it.

Not run — check before use.
```ts
// lib/action.ts
import "server-only";
import { z } from "zod";
import { getSession } from "@/lib/session";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

export function authedAction<S extends z.ZodType, T>(
  schema: S,
  handler: (input: z.output<S>, ctx: { userId: string }) => Promise<T>,
) {
  return async (_prev: unknown, formData: FormData): Promise<ActionResult<T>> => {
    const session = await getSession();
    if (!session) return { ok: false, error: "Please sign in again." };
    const parsed = schema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
    try {
      return { ok: true, data: await handler(parsed.data, { userId: session.user.id }) };
    } catch (err) {
      console.error(err);                                   // send to your error tracker with a request id
      return { ok: false, error: "Something went wrong. Try again." };   // never leak internals
    }
  };
}
```
```ts
// app/projects/actions.ts
"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { authedAction } from "@/lib/action";

export const renameProject = authedAction(
  z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(60) }),
  async ({ id, name }, { userId }) => {
    const updated = await db.project.updateMany({ where: { id, ownerId: userId }, data: { name } });  // ownership in WHERE
    if (updated.count === 0) throw new Error("not found");
    revalidatePath("/projects");
    return { id, name };
  },
);
```
Libraries such as `next-safe-action` do the same with middleware chains; the point is one audited path.

## Controlled or uncontrolled: support both
Reusable components (tabs, accordions, toggles, search boxes) should work with or without a parent holding the state.
```tsx
"use client";
import { useCallback, useState } from "react";

export function useControllableState<T>({ value, defaultValue, onChange }: { value?: T; defaultValue: T; onChange?: (v: T) => void }) {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const set = useCallback((next: T) => { if (!controlled) setInner(next); onChange?.(next); }, [controlled, onChange]);
  return [current, set] as const;
}

// <Toggle defaultPressed />           uncontrolled
// <Toggle pressed={x} onPressedChange={setX} />   controlled
export function Toggle({ pressed, defaultPressed = false, onPressedChange, ...props }:
  Omit<React.ComponentProps<"button">, "onChange"> & { pressed?: boolean; defaultPressed?: boolean; onPressedChange?: (p: boolean) => void }) {
  const [on, setOn] = useControllableState({ value: pressed, defaultValue: defaultPressed, onChange: onPressedChange });
  return <button type="button" aria-pressed={on} data-state={on ? "on" : "off"} onClick={() => setOn(!on)} {...props} />;
}
```
Style with `data-[state=on]:bg-primary` in Tailwind, the same convention Radix/Base UI/shadcn use, so your components and library components look and behave alike.

## Component tests that catch real bugs
Not run — check before use.
```ts
// toggle.test.tsx — Vitest + Testing Library (+ user-event)
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Toggle } from "./toggle";

test("uncontrolled toggle flips and reports", async () => {
  const onChange = vi.fn();
  render(<Toggle onPressedChange={onChange}>Mute</Toggle>);
  const btn = screen.getByRole("button", { name: "Mute" });
  await userEvent.click(btn);
  expect(btn).toHaveAttribute("aria-pressed", "true");
  expect(onChange).toHaveBeenCalledWith(true);
});

test("keyboard works", async () => {
  render(<Toggle>Mute</Toggle>);
  await userEvent.tab();
  await userEvent.keyboard("[Space]");
  expect(screen.getByRole("button", { name: "Mute" })).toHaveAttribute("aria-pressed", "true");
});
```
Query by role and accessible name (`getByRole`), not by class or test id: the test then also proves the component is accessible. Async Server Components are better tested through Playwright against a running app than in unit tests.

## Same ideas in Svelte 5 (for SvelteKit projects)
| React | Svelte 5 (runes) |
|---|---|
| `useState` | `let count = $state(0)` |
| derived value during render / `useMemo` | `const total = $derived(items.length)` |
| `useEffect` (syncing with outside systems) | `$effect(() => { ... return cleanup })` |
| props with defaults | `let { title, size = "md", ...rest } = $props()` |
| `children` / slots | `{@render children?.()}` with snippets |
| Context | `setContext` / `getContext` (or a typed context helper) |
| `"use client"` islands | Everything hydrates by default; use `+page.server.ts` for server-only code |
| `useRouter().refresh()` / revalidate | `invalidate(url)` / `refreshAll()` (SvelteKit 3; `invalidateAll` deprecated) |
| `usePathname()` | `page.url.pathname` from `$app/state` (SvelteKit 3 removed `$app/stores`) |

The same rules carry over: derive instead of syncing state, fetch on the server (`load`), validate on the server (form actions), keep effects for outside systems.

## Second worked example: a browser extension popup in React + TypeScript
**Goal:** the popup and options page of an example "focus mode" browser extension (blocks distracting sites during a timer), built with WXT + React 19 + Tailwind v4, cross-browser (Chrome MV3, Firefox, Edge). Packaging and store rules: [[Browser Extensions Build Guide]] and [[Template - Chrome MV3 Extension]].

Not run — check before use.

**Step 1 — scaffold.** `npx wxt@latest init focus-ext --template react`. WXT gives file-based entrypoints (`entrypoints/popup/`, `entrypoints/options/`, `entrypoints/background.ts`), HMR and per-browser builds.

**Step 2 — typed storage as the single source of truth.** The popup, options page and background worker are separate JavaScript contexts; shared state lives in `browser.storage`, not React state.
```ts
// utils/settings.ts
import { storage } from "#imports";          // WXT storage helper (auto-import path may differ by version)
import { z } from "zod";

export const Settings = z.object({
  blocked: z.array(z.string().regex(/^[a-z0-9.-]+$/)).max(200).default(["youtube.com", "reddit.com"]),
  minutes: z.number().int().min(5).max(180).default(25),
  endsAt: z.number().nullable().default(null),
});
export type Settings = z.infer<typeof Settings>;
export const settingsItem = storage.defineItem<Settings>("sync:settings", { fallback: Settings.parse({}) });
```
```tsx
// hooks/use-settings.ts — subscribe React to storage so all open popups stay in sync
import { useSyncExternalStore } from "react";
import { settingsItem, type Settings } from "@/utils/settings";

let cache: Settings | null = null;
const subscribe = (cb: () => void) => {
  settingsItem.getValue().then((v) => { cache = v; cb(); });
  return settingsItem.watch((v) => { cache = v; cb(); });   // returns an unwatch function
};
export const useSettings = () => useSyncExternalStore(subscribe, () => cache, () => null);
```

**Step 3 — popup UI constraints.** Popups are about 800×600 px at most and close when they lose focus, so: one primary action ("Start 25-minute focus"), current status, a link to options. No routing library. Every action writes to storage and returns; the background worker does the work.

**Step 4 — the background worker owns side effects.** It watches `settings.endsAt`, updates `declarativeNetRequest` dynamic rules to block the listed domains while a session runs, and uses `browser.alarms` (not `setTimeout`, which dies with the MV3 service worker) to end the session.

**Step 5 — type messages between contexts.** If the popup needs an answer from the background (e.g. "how many blocks today?"), define a discriminated union of message types and a typed `sendMessage` helper, and validate inbound messages in the worker — content scripts and web pages can send messages too.

**Step 6 — CSP and bundle.** Extension pages forbid remote scripts and inline scripts; everything ships in the package. Keep the popup bundle small (it loads on every click): no chart libraries, `lucide-react` per-icon imports, Tailwind CSS only.

**Step 7 — test.** Vitest for `Settings` parsing and rule generation; Playwright with a persistent Chromium context loading the unpacked extension for the popup flow; manual check in Firefox.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| `"use client"` on pages/layouts "to make hooks work" | Move the hook into a small client leaf |
| `forwardRef` boilerplate in new React 19 code | `ref` is a normal prop |
| `<Context.Provider value>` | React 19: `<Context value>` |
| `useEffect` to copy props into state | Derive during render or use `key` to reset |
| `as SomeType` on `await res.json()` | Parse with Zod at the boundary |
| Server Action without auth and validation | One `authedAction` wrapper |
| Reading `window`/`localStorage` during render | `useSyncExternalStore` with a server snapshot, or an effect |
| Index keys for editable/reorderable lists | Stable ids |
| Old Vite `react({ babel })` compiler config on Vite 8 | `@rolldown/plugin-babel` + `reactCompilerPreset()` |
| `$app/stores` / `$:` reactive statements in new Svelte code | Svelte 5 runes and `$app/state` |
| Keeping extension state in popup React state | `browser.storage` + background worker |

## More FAQ
**Should I use React Server Components outside Next.js?** React Router (framework mode) and some newer frameworks support RSC; Vite has an official RSC plugin. For most new projects Next.js is still the most complete RSC host; use plain client React (Vite SPA) when the app is behind a login and needs no SSR.

**How do I type `children` that must be specific components?** You cannot enforce it with TypeScript in a useful way. Use compound components with context, or accept data props (`items={[...]}`) instead of arbitrary children.

**What is `data-slot` in shadcn components?** An attribute on each part (`data-slot="card-header"`) so parents can style children with selectors like `*:data-[slot=card-header]:pb-2` without extra props. Add it to your own components for the same flexibility.

**When is a class component still needed?** Only for error boundaries if you do not use `react-error-boundary` or a framework's `error.tsx`.

**How do I avoid prop drilling without a global store?** Composition first (pass the rendered element down as `children`), then context scoped to the subtree, then a store for frequently-changing shared state.

## Unverified / changes fast
- `@vitejs/plugin-react` v6 compiler setup (`reactCompilerPreset`, `@rolldown/plugin-babel`, plugin order) and the 6.1 `compiler` option: from search results and community write-ups 2026-11-28; confirm against the README.
- TypeScript 7 removed/deprecated options list: **unverified** per option.
- React 19.3 feature list: **unverified** beyond "Next.js 16.4 includes React 19.3 features".
- React Compiler config key names in Vite/Next may change between minors.
- Base UI/React Server Components security advisories: check the React and Next.js security pages monthly.
- WXT `#imports` auto-import path and `storage.defineItem` options: **unverified** for the current WXT major.
- React 19.3 new APIs: not listed here because the release notes were not checked in detail (**unverified**).

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — Next.js and React codebases (shadcn/ui, Excalidraw) to read Server/Client splits in practice.
- [[Template - Next.js SaaS App]] and [[Template - Vite React SPA]] — Build Kit starters with these tsconfig and compiler settings.
- [[Cookbook - React and Frontend Recipes]] and [[Cookbook - TypeScript and Node Everyday Tasks]] — copy-ready hooks and helpers.
- [[Coding Conventions - CSharp, TypeScript and Luau]] — naming and file rules an AI should follow.
- React docs: https://react.dev/reference/react — hooks and APIs.
- React Compiler installation: https://react.dev/learn/react-compiler/installation — current Vite/Next setup.
- `@vitejs/plugin-react` README: https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md — v6 Babel removal and compiler preset.
- [[Browser Extensions Build Guide]], [[Template - Chrome MV3 Extension]] and [[Browser Extension End-to-End Testing]] — the extension side of the second example.

## Sources
- https://react.dev/learn/react-compiler/installation — legacy inline `babel` option only for older plugin versions (checked 2026-11-28)
- https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md — `reactCompilerPreset` with `@rolldown/plugin-babel` (checked 2026-11-28 via search)
- https://oxc.rs/blog/2026-08-18-react-compiler-support — Rust port of React Compiler (checked 2026-11-28 via search)
- https://react.dev/blog — React 19, 19.2 (`<Activity>`, `useEffectEvent`), Compiler 1.0 (checked 2026-11)
- https://nextjs.org/blog/next-16-4 — React 19.3 features in Next.js 16.4 (checked 2026-11)
- https://react.dev/learn/you-might-not-need-an-effect — effect alternatives (checked 2026-11)
- https://nextjs.org/docs/app/getting-started/server-and-client-components — boundaries (checked 2026-11)
- https://github.com/facebook/react/releases — React 19.3.1 latest (2026-10-14), 19.3.0 (2026-09-09) (checked 2026-12-01)
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — `$app/state`, `refreshAll` (checked 2026-12-01)
- https://wxt.dev — WXT framework for extensions (checked from memory, **unverified**)
- https://testing-library.com/docs/queries/about#priority — query priority (`getByRole` first)

## Related
- [[Web Development MOC]] · [[TypeScript Essentials for Apps]] · [[Data Fetching and State on the Web]]
- [[Forms and Validation with React Hook Form and Zod]] · [[Tailwind CSS v4 and Component Libraries]]
- [[Choosing a Web Stack in 2026]] · [[Design Patterns That Matter in Apps]]
