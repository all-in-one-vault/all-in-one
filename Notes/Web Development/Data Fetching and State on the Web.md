---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, state, data-fetching, tanstack-query, zustand]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Where each kind of state should live in a 2026 website: server data (Server Components, Cache Components, TanStack Query v5), mutations (Server Actions + revalidation), URL state (search params, nuqs), and client state (useState, Context, Zustand 5), with code."
use-when: ["deciding how a page loads and refreshes data", "adding caching or revalidation to Next.js 16", "choosing between TanStack Query, SWR and Server Components", "storing filters, tabs or pagination in the URL", "adding global client state like a cart or theme"]
stack: [react, nextjs, tanstack-query, zustand, nuqs, typescript]
level: intermediate
verified: 2026-11-28
---

# Data Fetching and State on the Web

> [!summary] TL;DR
> - Sort state into four buckets: **server data**, **URL state**, **local UI state**, **global client state**. Most bugs come from putting data in the wrong bucket.
> - **Server data**: fetch in Server Components / loaders first. Use **TanStack Query v5** when the browser must poll, paginate infinitely, or work offline.
> - **Mutations**: Server Actions (Next.js) or `action` functions (React Router/SvelteKit), then **revalidate** (`revalidatePath`, `revalidateTag`, `updateTag`).
> - **URL state** for anything shareable (filters, tab, page, search). Use `useSearchParams` or **nuqs** for typed params.
> - **Global client state** (cart, player settings, editor state): **Zustand 5** with selectors. Avoid Redux for small sites.

## Use this note when
- A page shows stale data after a form submit.
- You are about to install three state libraries "just in case".
- Filters reset when someone refreshes or shares a link.

Read instead: [[TypeScript and React Patterns for Websites]] for components, [[Forms and Validation with React Hook Form and Zod]] for the form side, [[API Styles and Realtime]] for WebSockets/SSE, [[Offline-first and Sync]] for local-first data.

## The four buckets

| Bucket | Examples | Lives in | Tool |
|---|---|---|---|
| **Server data** | Products, posts, user profile, licence status | Database, fetched per request or cached | Server Components, loaders, TanStack Query |
| **URL state** | `?q=hdr&sort=new&page=2`, active tab | The address bar | `useSearchParams`, nuqs |
| **Local UI state** | Is this dropdown open? input value | One component | `useState`, `useReducer` |
| **Global client state** | Cart, theme, unsaved editor doc, audio volume | Browser memory (+ localStorage) | Context (rare updates), Zustand (frequent updates) |

Rule: **never copy server data into global client state**. Cache it with the tool that owns server data and read it where needed.

## Server data in Next.js 16

### Fetch in the component
Not run — check before use.
```tsx
// app/blog/page.tsx
import { db } from "@/lib/db";
export default async function Blog() {
  const posts = await db.post.findMany({ where: { published: true }, orderBy: { date: "desc" } });
  return <ul>{posts.map((p) => <li key={p.id}><a href={`/blog/${p.slug}`}>{p.title}</a></li>)}</ul>;
}
```

### Cache Components (`"use cache"`)
Recommended for every app from Next.js 16.4. Enable in config, then mark cached functions or components.
```ts
// next.config.ts
import type { NextConfig } from "next";
export default { cacheComponents: true } satisfies NextConfig;
```
```ts
// lib/posts.ts
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";

export async function getPosts() {
  "use cache";
  cacheLife("hours");          // built-in profiles: seconds, minutes, hours, days, weeks, max
  cacheTag("posts");
  return db.post.findMany({ where: { published: true } });
}
```
Anything not cached and reading request data (`cookies()`, `headers()`, `searchParams`) is dynamic and must sit inside `<Suspense>`.

### Mutate + revalidate
```ts
// app/blog/actions.ts
"use server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const Post = z.object({ title: z.string().min(1).max(120), body: z.string().min(1) });

export async function createPost(formData: FormData) {
  await requireAdmin();                                       // auth inside the action
  const data = Post.parse(Object.fromEntries(formData));
  await db.post.create({ data: { ...data, published: true } });
  updateTag("posts");          // expire + read-your-own-write for this user (Next.js 16)
  revalidatePath("/blog");     // also refresh the route
}
```
`revalidateTag("posts", "max")` marks data stale for everyone with stale-while-revalidate; `updateTag` is for Server Actions where the user must see their own change immediately. (Exact semantics: **check the Next.js 16 caching docs**, this API moved between 15 and 16.)

### Route Handler for clients that are not React
```ts
// app/api/latest-version/route.ts — e.g. your desktop app's update check
export const dynamic = "force-static";
export const revalidate = 300;   // seconds
export async function GET() {
  return Response.json({ version: "1.4.2", url: "https://example.com/download" });
}
```

## Server data in other stacks
| Stack | Read | Write |
|---|---|---|
| SvelteKit | `+page.server.ts` `export const load` | `export const actions = { default: async ({ request }) => {} }` then auto-invalidate |
| React Router v7 | `export async function loader()` + `useLoaderData()` | `export async function action()` — loaders re-run after actions |
| Astro | Frontmatter `await fetch()` at build/request | Astro Actions (`defineAction`) with Zod input |
| Vite SPA | TanStack Query | TanStack Query mutations |

## TanStack Query v5 (client-side server state)
Use it for: SPAs, dashboards that poll, infinite scroll, optimistic UI against a separate API, offline caching.
```tsx
// providers.tsx
"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } },
  }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
```
```tsx
// features/servers/use-servers.ts
"use client";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

type Server = { id: string; name: string; ping: number };

export const serversQuery = queryOptions({
  queryKey: ["servers"],
  queryFn: async (): Promise<Server[]> => {
    const r = await fetch("/api/servers");
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
  refetchInterval: 10_000,                     // live ping list
});

export function useServers() { return useQuery(serversQuery); }

export function useRenameServer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; name: string }) =>
      fetch(`/api/servers/${v.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: v.name }) }),
    onMutate: async (v) => {                    // optimistic update
      await qc.cancelQueries({ queryKey: ["servers"] });
      const prev = qc.getQueryData<Server[]>(["servers"]);
      qc.setQueryData<Server[]>(["servers"], (old) => old?.map((s) => (s.id === v.id ? { ...s, name: v.name } : s)));
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(["servers"], ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ["servers"] }),
  });
}
```
v5 notes: one object argument everywhere, `isPending` (not `isLoading` for "no data yet"), `gcTime` (was `cacheTime`), `useSuspenseQuery` for Suspense.

**SWR** is a lighter alternative with fewer features. Pick one, not both.

## URL state

### Plain Next.js
```tsx
"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function SortSelect() {
  const params = useSearchParams(); const router = useRouter(); const pathname = usePathname();
  return (
    <select value={params.get("sort") ?? "new"}
      onChange={(e) => { const p = new URLSearchParams(params); p.set("sort", e.target.value); router.replace(`${pathname}?${p}`, { scroll: false }); }}>
      <option value="new">Newest</option><option value="popular">Popular</option>
    </select>
  );
}
```
### nuqs (typed, works in Next.js, React Router, Remix, Vite)
```tsx
"use client";
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";

const sorts = ["new", "popular"] as const;
export function useFilters() {
  return useQueryStates({
    q: parseAsString.withDefault(""),
    sort: parseAsStringLiteral(sorts).withDefault("new"),
    page: parseAsInteger.withDefault(1),
  });
}
// const [{ q, sort, page }, setFilters] = useFilters(); setFilters({ page: 2 });
```
Wrap the app in nuqs's adapter (`NuqsAdapter` from `nuqs/adapters/next/app`). **Check the nuqs docs for the current adapter path.**

## Global client state with Zustand 5
```ts
// stores/cart.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

type Item = { sku: string; name: string; price: number; qty: number };
type Cart = {
  items: Item[];
  add: (i: Omit<Item, "qty">) => void;
  remove: (sku: string) => void;
  total: () => number;
};

export const useCart = create<Cart>()(
  persist(
    (set, get) => ({
      items: [],
      add: (i) => set((s) => {
        const found = s.items.find((x) => x.sku === i.sku);
        return { items: found ? s.items.map((x) => (x.sku === i.sku ? { ...x, qty: x.qty + 1 } : x)) : [...s.items, { ...i, qty: 1 }] };
      }),
      remove: (sku) => set((s) => ({ items: s.items.filter((x) => x.sku !== sku) })),
      total: () => get().items.reduce((n, x) => n + x.price * x.qty, 0),
    }),
    { name: "cart-v1" },                    // localStorage key; bump on schema change
  ),
);

// In a component — select only what you need so other changes don't re-render it
// const count = useCart((s) => s.items.length);
```
In Next.js, a module-level store is **shared across requests on the server**. Only use Zustand stores in Client Components, or create a store per request with a provider for SSR data.

## Decision guide
| Need | Use |
|---|---|
| Show data that is the same for everyone | Server Component + `"use cache"` (or static build) |
| Show per-user data | Server Component reading session, inside `<Suspense>` |
| Data changes every few seconds in the browser | TanStack Query `refetchInterval`, or SSE/WebSocket |
| Form submits then list updates | Server Action + `updateTag`/`revalidatePath` |
| Filters/search/pagination | URL params (nuqs) |
| Cart, theme, editor doc | Zustand (persist if needed) |
| Rarely-changing values (theme, locale) | Context |
| Big shared app state with undo/devtools | Zustand with middleware; Redux Toolkit only if a team already knows it |

## Checklist
- [ ] Every piece of state assigned to a bucket
- [ ] No server data duplicated into Zustand/Context
- [ ] Every mutation revalidates the views that show the data
- [ ] Loading and error states exist for every fetch (Suspense + error boundary or `isPending`/`isError`)
- [ ] Shareable state is in the URL
- [ ] Persisted stores have a versioned key

## Quick reference
| Next.js 16 API | Purpose |
|---|---|
| `"use cache"` | Cache a function/component output |
| `cacheLife("hours")` | How long the cache lives |
| `cacheTag("posts")` | Label for targeted invalidation |
| `revalidateTag("posts", "max")` | Mark stale for all (SWR) |
| `updateTag("posts")` | Expire immediately in a Server Action |
| `revalidatePath("/blog")` | Refresh a route |
| `refresh()` (from `next/cache`) | Refresh client router from an action (**unverified** name) |
| `connection()` | Opt a component into dynamic rendering |

## Prefetch on the server, hydrate TanStack Query on the client
When a page needs both a fast first paint and live updates (a status page that polls), prefetch in a Server Component and hand the cache to the browser. No loading spinner on first view, then polling takes over.

Not run — check before use.
```tsx
// app/status/page.tsx — Server Component
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { serversQuery } from "@/features/servers/use-servers";
import { ServerList } from "./server-list"; // "use client", calls useServers()

export default async function StatusPage() {
  const qc = new QueryClient();               // new client per request — never module-level
  await qc.prefetchQuery(serversQuery);
  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <ServerList />
    </HydrationBoundary>
  );
}
```
The `queryFn` must work on the server too, so it needs an absolute URL there (or call the DB function directly in a server-only variant of the options).

## Fetching safely by hand (when a library is overkill)
```ts
// Abort stale requests and handle non-2xx, timeouts and bad JSON in one helper
export async function getJson<T>(url: string, { signal, timeoutMs = 8000 }: { signal?: AbortSignal; timeoutMs?: number } = {}): Promise<T> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const res = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout, headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return (await res.json()) as T;   // validate with a Zod schema at this boundary
}
```
`AbortSignal.timeout()` and `AbortSignal.any()` are Baseline (any() since 2024). In a `useEffect`, create an `AbortController`, pass its signal, and call `abort()` in the cleanup — this kills the "older result wins" race.

## Live data without polling: Server-Sent Events
For one-way updates (download counter, build status, "new version available" banner) SSE is simpler than WebSockets and works through most proxies.
```ts
// app/api/events/route.ts (Next.js) — Node runtime
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const stream = new ReadableStream({
    start(controller) {
      const enc = new TextEncoder();
      const send = (data: unknown) => controller.enqueue(enc.encode(`data: ${JSON.stringify(data)}\n\n`));
      const t = setInterval(() => send({ downloads: Math.floor(Date.now() / 1000) % 10000 }), 5000);
      req.signal.addEventListener("abort", () => { clearInterval(t); controller.close(); });
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" } });
}
```
```ts
// client: const es = new EventSource("/api/events"); es.onmessage = (e) => setCount(JSON.parse(e.data).downloads);
```
Serverless platforms cap request duration (see [[Hosting and Deploying Websites]]), so SSE connections reconnect every few minutes — `EventSource` retries automatically. For two-way or high-volume realtime see [[API Styles and Realtime]].

## Astro 7: data on a mostly static site
- **Build-time fetch** in frontmatter is the default and the cheapest: the HTML is generated once per deploy.
- **Content collections / live collections** load Markdown, JSON or a remote API through a loader with a Zod schema (see [[Static Sites, Docs and Blogs]]).
- **On-demand routes** (`export const prerender = false`) with an adapter run per request.
- **Route caching is stable in Astro 7** (2026-06-22): you can cache on-demand responses, with CDN cache providers for Netlify, Vercel and Cloudflare, configured via `cache` / `routeRules` (moved out of `experimental` in v7). Exact option shapes: **unverified** — read the Astro 7 caching guide before use.
- **Astro Actions** (`defineAction` with a Zod `input`) are the Astro equivalent of Server Actions; call them from a `<form method="POST" action={actions.x}>` or from client JS.
- `@astrojs/db` was **removed in Astro 7**; use `node:sqlite`, Drizzle or a hosted DB if a static site suddenly needs storage.

## Worked example
**Goal:** on the website of SnapTray, an example paid Windows screenshot tool, an **Account → Licence & devices** page (Next.js 16) where a buyer sees their licence, the PCs it is activated on, and can deactivate one. Plus typed filters on the public **Docs search** page.

Not run — check before use.

**Step 1 — sort the state.** Licence and devices = server data, per user, never cached for everyone. Docs search text and section = URL state. "Confirm deactivate" open/closed = local UI state. Nothing needs Zustand.

**Step 2 — read per-user data in a Server Component inside Suspense.**
```tsx
// app/account/page.tsx
import { Suspense } from "react";
import { LicencePanel } from "./licence-panel";
export default function AccountPage() {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-3xl font-bold">Your licence</h1>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted" />}>
        <LicencePanel />
      </Suspense>
    </main>
  );
}
```
```tsx
// app/account/licence-panel.tsx — async Server Component
import { getSession } from "@/lib/auth";
import { getLicenceWithDevices } from "@/lib/licences";
import { DeactivateButton } from "./deactivate-button";

export async function LicencePanel() {
  const session = await getSession();                  // reads cookies → dynamic, so it must be in Suspense
  if (!session) return <p>Please <a href="/login">sign in</a>.</p>;
  const lic = await getLicenceWithDevices(session.user.id);
  return (
    <section>
      <p>Plan: <strong>{lic.plan}</strong> · {lic.devices.length} of {lic.maxDevices} devices</p>
      <ul className="mt-4 divide-y">
        {lic.devices.map((d) => (
          <li key={d.id} className="flex items-center justify-between py-3">
            <span>{d.name} <span className="text-muted-foreground">· last seen {d.lastSeen.toLocaleDateString("en-GB")}</span></span>
            <DeactivateButton deviceId={d.id} deviceName={d.name} />
          </li>
        ))}
      </ul>
    </section>
  );
}
```
`getLicenceWithDevices` reads the licensing provider's API (Paddle, Polar, Keygen — Lemon Squeezy is closing, see [[Where to Sell Desktop Software]]) with a key from `process.env` — never shipped to the browser. See [[Licensing and Anti-Piracy]].

**Step 3 — mutate with a Server Action that checks ownership.**
```ts
// app/account/actions.ts
"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { deactivateDevice, deviceBelongsTo } from "@/lib/licences";

const Input = z.object({ deviceId: z.string().min(1).max(64) });

export async function deactivate(_: unknown, formData: FormData) {
  const session = await getSession();
  if (!session) return { ok: false as const, error: "Signed out" };
  const { deviceId } = Input.parse(Object.fromEntries(formData));
  if (!(await deviceBelongsTo(deviceId, session.user.id))) return { ok: false as const, error: "Not your device" };
  await deactivateDevice(deviceId);
  revalidatePath("/account");            // per-user dynamic page: re-render it
  return { ok: true as const };
}
```

**Step 4 — the client leaf uses `useActionState` and a `<dialog>`** for the confirm step (pattern in [[TypeScript and React Patterns for Websites]]).

**Step 5 — docs search filters in the URL with nuqs.**
```tsx
"use client";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
const sections = ["all", "getting-started", "sync", "security"] as const;
export function useDocsFilters() {
  return useQueryStates(
    { q: parseAsString.withDefault(""), section: parseAsStringLiteral(sections).withDefault("all") },
    { shallow: true, throttleMs: 300 },  // don't hit the server on every keystroke
  );
}
```
Now `/docs/search?q=sync&section=security` can be shared in a support reply, and it survives refresh.

**Step 6 — the desktop app's update check** uses the cached Route Handler pattern above (`revalidate = 300`), so 10,000 app launches cost one origin request per five minutes.

**Step 7 — test the race.** In DevTools throttle to "Slow 4G", type quickly in docs search, and confirm only the latest result renders.

## Pitfalls
- **Caching per-user data with `"use cache"`** — one user's licence could be served to another. Per-user reads stay dynamic (or use `"use cache: private"` if your Next.js version supports it — **unverified**).
- **Module-level `QueryClient` in a Server Component** — shares cache between requests. Create one per request.
- **`fetch` in `useEffect`** without abort or race handling — two quick filter changes show the older result. Use TanStack Query or a loader.
- **Forgetting revalidation** after a mutation, then adding `router.refresh()` everywhere. Tag your caches.
- **Module-level Zustand store holding user data in SSR** — leaks between users. Per-request store or client-only.
- **Huge Context value object** recreated every render — everything below re-renders. Split it.
- **`staleTime: 0` default** in TanStack Query causing refetch storms. Set a sensible default (30 s).
- **Hydration mismatch with persisted stores** — render persisted values after mount (`useEffect` flag) or use `skipHydration`.

## FAQ
**Do I need TanStack Query on a marketing site?** No. Static pages fetch at build time. Add it only for genuinely live, client-driven data.

**Server Actions or a Route Handler?** Server Actions for forms and mutations from your own React UI. Route Handlers for anything else calling you: the desktop app, webhooks from Stripe or Paddle, third parties.

**How long should I cache the update manifest?** Five minutes is a good balance: a new release reaches everyone quickly, and a launch-day spike hits the cache. Purge the CDN on release if you need it instant.

**Why is my page dynamic when I didn't ask it to be?** Something read `cookies()`, `headers()` or `searchParams` outside a cached scope. Move that read into a component inside `<Suspense>` or pass values down.

**Zustand or Context for the theme?** Context (or just a class on `<html>`). Theme changes rarely; Zustand earns its place with frequent updates or many subscribers.

**How do I stop a persisted Zustand store breaking after I change its shape?** Bump `version` in `persist` options and write a `migrate` function, or rename the storage key.

**Is SWR still fine?** Yes for simple read-mostly fetching. Do not mix SWR and TanStack Query in one app.

**Where does offline data for a PWA go?** IndexedDB (via `idb` or Dexie) plus TanStack Query's persister, covered in [[PWAs and Installable Web Apps]] and [[Offline-first and Sync]].

## What great looks like
- [ ] **Each piece of state has one owner** (server cache, URL, component, store) and nothing is mirrored into a second place "for convenience".
- [ ] **First paint has the data** for anything above the fold (server-rendered or prefetched); spinners appear only for secondary or user-triggered data.
- [ ] **Every fetch has loading, empty, error and success states** designed, not just the success state ([[Component State Matrix]]).
- [ ] **Every mutation** validates input on the server, checks authorisation, and refreshes exactly the views that show the changed data.
- [ ] **No request races**: stale responses never overwrite newer ones (abort, query keys, or framework loaders).
- [ ] **Per-user data is never cached in a shared cache**; public data is cached with a known lifetime and an invalidation path (tags).
- [ ] **Shareable state is in the URL**, and back/forward restores it.
- [ ] **Optimistic updates roll back** visibly on failure with a message the user can act on.
- [ ] **Polling stops when the tab is hidden**, and live connections reconnect with backoff.

## Choosing a live-data transport
| Need | Use | Why |
|---|---|---|
| Data changes every few minutes, few users watching | Revalidate on navigation / focus | Zero infrastructure |
| Dashboard numbers every 5–30 s | Polling (`refetchInterval`) with `refetchIntervalInBackground: false` | Simple, cache-friendly, survives proxies |
| Server → browser events (build status, notifications, live counters) | Server-Sent Events | One-way, auto-reconnect, plain HTTP |
| Two-way, low latency (chat, multiplayer cursors, game lobbies) | WebSockets (or a hosted service: Ably, Pusher, PartyKit/Durable Objects, Supabase Realtime) | Bidirectional |
| Many clients editing one document | CRDT (Yjs, Automerge) over WebSocket | Conflict-free merges ([[Offline-first and Sync]]) |

## Next.js 16: loading, error and optimistic UI
Not run — check before use.

**Route-level loading and error boundaries** come from file conventions:
```tsx
// app/dashboard/loading.tsx — shown instantly while the page's async work streams
export default function Loading() {
  return <div className="grid gap-4 p-6">{[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />)}</div>;
}
```
```tsx
// app/dashboard/error.tsx — must be a Client Component
"use client";
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-destructive/40 p-6">
      <h2 className="font-semibold">Could not load the dashboard</h2>
      <p className="text-sm text-muted-foreground">Try again. If it keeps happening, quote error {error.digest ?? "unknown"} to support.</p>
      <button onClick={reset} className="mt-3 underline">Try again</button>
    </div>
  );
}
```
Never render `error.message` from the server to users; production builds replace it with a generic message and a `digest` you can find in logs.

**Optimistic list with `useOptimistic` + a Server Action:**
```tsx
"use client";
import { useOptimistic, useTransition } from "react";
import { toggleTask } from "./actions";            // "use server" action: auth + Zod + revalidate

type Task = { id: string; title: string; done: boolean };

export function TaskList({ tasks }: { tasks: Task[] }) {
  const [optimistic, setOptimistic] = useOptimistic(tasks, (state, id: string) =>
    state.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const [, startTransition] = useTransition();

  return (
    <ul>
      {optimistic.map((t) => (
        <li key={t.id}>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={t.done}
              onChange={() => startTransition(async () => {
                setOptimistic(t.id);
                const res = await toggleTask(t.id);
                if (!res.ok) alert(res.error);      // swap for a toast; the optimistic state reverts when the transition ends
              })} />
            {t.title}
          </label>
        </li>
      ))}
    </ul>
  );
}
```
When the action finishes and the page revalidates, React replaces the optimistic copy with the server's truth.

## Infinite lists with TanStack Query
Not run — check before use.
```tsx
"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

type Page = { items: { id: string; title: string }[]; nextCursor: string | null };

export function Feed() {
  const q = useInfiniteQuery({
    queryKey: ["feed"],
    queryFn: async ({ pageParam }): Promise<Page> => (await fetch(`/api/feed?cursor=${pageParam ?? ""}`)).json(),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
  const sentinel = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const el = sentinel.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && q.hasNextPage && !q.isFetchingNextPage) q.fetchNextPage(); },
      { rootMargin: "400px" });
    io.observe(el); return () => io.disconnect();
  }, [q.hasNextPage, q.isFetchingNextPage, q.fetchNextPage]);

  return (
    <ul aria-busy={q.isFetchingNextPage}>
      {q.data?.pages.flatMap((p) => p.items).map((it) => <li key={it.id}>{it.title}</li>)}
      <li ref={sentinel}>
        {q.hasNextPage ? <button onClick={() => q.fetchNextPage()}>Load more</button> : "You're all caught up"}
      </li>
    </ul>
  );
}
```
Keep a real "Load more" button: keyboard and screen-reader users need it, and it lets people reach the footer. Use **cursor** pagination (`?cursor=<last id>`), not offsets, for feeds that change while being read.

## SvelteKit 3: load, form actions and remote functions
Not run — check before use.
```ts
// src/routes/projects/+page.server.ts
import { fail } from "@sveltejs/kit";
import { z } from "zod";
import { db } from "#lib/server/db";           // SvelteKit 3: $lib → #lib via package.json "imports", explicit extensions may be required

export async function load({ locals }) {
  if (!locals.user) return { projects: [] };
  return { projects: await db.project.findMany({ where: { ownerId: locals.user.id } }) };
}

const Create = z.object({ name: z.string().trim().min(1).max(60) });

export const actions = {
  create: async ({ request, locals }) => {
    if (!locals.user) return fail(401, { error: "Sign in first" });
    const parsed = Create.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { errors: z.flattenError(parsed.error).fieldErrors });
    await db.project.create({ data: { ...parsed.data, ownerId: locals.user.id } });
    return { ok: true };                         // load re-runs automatically after a successful action
  },
};
```
```svelte
<!-- src/routes/projects/+page.svelte -->
<script lang="ts">
  import { enhance } from "$app/forms";
  let { data, form } = $props();
</script>
<form method="POST" action="?/create" use:enhance>
  <label for="name">Project name</label>
  <input id="name" name="name" required aria-invalid={form?.errors?.name ? "true" : undefined} />
  {#if form?.errors?.name}<p>{form.errors.name[0]}</p>{/if}
  <button>Create</button>
</form>
<ul>{#each data.projects as p (p.id)}<li>{p.name}</li>{/each}</ul>
```
- SvelteKit 3 deprecates `invalidateAll` in favour of `refreshAll`, and `$app/stores` is gone (use `$app/state`).
- **Remote functions** (`query`, `command`, `form` exported from `*.remote.ts` files, called like typed RPC from components) are still **experimental** in SvelteKit 3: enable `experimental.remoteFunctions` and `compilerOptions.experimental.async` in the `sveltekit()` plugin options. Inside a remote `query`, `event.url`, `event.params` and `event.route` throw — pass values as arguments. Good for new projects willing to track changes; use `load` + actions for anything that must be stable.

## Second worked example: a live leaderboard for a Roblox experience
**Goal:** a public website for an example Roblox obby showing the top 100 players by best time, updated within a minute, plus each player's stats page. Data originates in Roblox game servers. Roblox-side data rules are in [[Roblox Development MOC]]; here only the web side.

Not run — check before use.

**Step 1 — data flow.** Game servers send finished runs to the website's API with `HttpService:PostAsync`, signing the body with an HMAC secret stored in Roblox's Secrets store (never hard-coded in a script). The API verifies the signature, validates with Zod (time > 0, plausible upper/lower bounds, known course id), rate-limits per server job id, and writes to Postgres. The server, not the client, decides a run is valid — exploiters can fake client-side times.

**Step 2 — reads are public and cacheable.**
```ts
// lib/leaderboard.ts
import { cacheLife, cacheTag } from "next/cache";
export async function getTop100(course: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`board:${course}`);
  return db.run.findMany({ where: { course }, orderBy: { timeMs: "asc" }, take: 100, distinct: ["userId"] });
}
```

**Step 3 — writes expire the tag** in the ingest Route Handler: `revalidateTag(\`board:${course}\`, "max")` after inserting a run that beats the current 100th time. Most runs do not change the board and trigger nothing.

**Step 4 — live feel without WebSockets.** The leaderboard page polls a tiny JSON route every 30 s with TanStack Query (`refetchIntervalInBackground: false`), and an SSE stream announces "New record!" for the top 3 only.

**Step 5 — player pages.** `/players/[userId]` is cached per player with its own tag. Display names and avatars come from Roblox's public APIs, cached for a day; respect Roblox's terms for using player data and offer a removal contact.

**Step 6 — URL state.** Course, time window (`all`, `week`, `today`) and page live in the URL via nuqs so streamers can share `?course=lava&window=week`.

**Step 7 — failure modes.** If ingest is down, game servers queue runs in a `MemoryStore` or retry with backoff and drop after N tries; the board shows "Updated 3 minutes ago" from the newest run's timestamp so stale data is honest.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| `useEffect(() => { fetch(...).then(setData) }, [])` for page data in Next.js | Fetch in a Server Component or loader |
| Copying query results into Zustand/Context | Read from the query cache wherever needed |
| `"use cache"` on a function that reads `cookies()` or the session | Per-user data stays dynamic (or use a private cache if supported) |
| Mutations with no revalidation, then `router.refresh()` everywhere | Tag caches and expire the right tag |
| Offset pagination on a live feed | Cursor pagination |
| Infinite scroll with no "Load more" button | Keep the button for keyboard users and footer access |
| Polling every 1 s "to feel live" | 15–30 s polling or SSE; pause when hidden |
| Trusting the client's score/time in a game leaderboard | Server-side validation and signed server-to-server calls |
| `invalidateAll` / `$app/stores` in SvelteKit 3 code | `refreshAll` / `$app/state` |

## More FAQ
**React Query or Server Components for a logged-in dashboard?** Server Components for the first render of each page; TanStack Query only for widgets that refresh in the browser (live charts, notifications). Many dashboards need no client data library at all.

**How do I handle a slow third-party API on a page?** Cache its result with a tag and a short lifetime, wrap the component in `<Suspense>` so the rest of the page streams first, and set a timeout so a hung API shows a fallback instead of blocking.

**Where should derived values (totals, filtered lists) live?** Compute them during render from the source state (`useMemo` only if expensive). Storing derived values in state creates sync bugs.

**What is the right `staleTime`?** Match how often the data really changes: 30 s for dashboards, minutes for lists, `Infinity` for immutable data (a released version's changelog).

**GraphQL or REST for a small web app?** REST (or Server Actions / remote functions) unless several clients need very different shapes of the same data. See [[API Styles and Realtime]].

## Unverified / changes fast
- Astro 7 route caching option names (`cache`, `routeRules`) and provider setup: from the v7 upgrade guide summary 2026-11-28; details **unverified**.
- `"use cache: private"` availability in Next.js 16.x: **unverified**.
- Next.js 16 caching API names (`updateTag`, `refresh`, `revalidateTag` second argument): **unverified in detail**; confirm in the current docs before use.
- nuqs adapter import paths change between majors.
- TanStack Query v6 status: **unverified**.
- SvelteKit 3 remote functions API shapes (`query`, `command`, `form`, `field.as(...)`): experimental; names from the migration guide 2026-12-01, usage details **unverified**.
- SvelteKit 3 `#lib` import alias details (explicit extensions): from the migration guide; check your project after `sv migrate`.
- Roblox Secrets store usage from game servers (`HttpService:GetSecret`): **unverified** current API; check the Roblox creator docs.

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — how real SaaS products split server and client state.
- [[Reference Repos - Websites and Web Apps]] — Plausible and other dashboards with polling and URL filters.
- [[Template - Next.js SaaS App]] — Build Kit starter with Server Actions, Cache Components and TanStack Query provider.
- [[Template - Vite React SPA]] — SPA starter where TanStack Query owns server state.
- [[Cookbook - React and Frontend Recipes]] — fetch helpers, debounced search and optimistic update recipes.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — cache invalidation and backoff theory.
- TanStack Query SSR guide: https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr — prefetch + HydrationBoundary.
- MDN Server-sent events: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events — EventSource API.
- [[Roblox Development MOC]] — game-side data and HttpService rules for the leaderboard example.

## Sources
- https://docs.astro.build/en/guides/upgrade-to/v7/ — `cache`/`routeRules` stable, `@astrojs/db` removed (checked 2026-11-28)
- https://astro.build/blog/astro-7/ — route caching stable with CDN providers (checked 2026-11-28 via search)
- https://nextjs.org/blog/next-16-4 — Cache Components recommended (checked 2026-11)
- https://nextjs.org/docs/app/getting-started/caching-and-revalidating — caching APIs (checked 2026-11)
- https://tanstack.com/query/latest/docs/framework/react/overview — v5 API (checked 2026-11)
- https://zustand.docs.pmnd.rs — Zustand 5, SSR caveats (checked 2026-11)
- https://nuqs.dev — typed URL state (checked 2026-11)
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — `refreshAll`, `$app/state`, `#lib`, remote functions experimental (checked 2026-12-01)
- https://react.dev/reference/react/useOptimistic — `useOptimistic` (checked from memory, React 19.3 current per GitHub releases 2026-10-14)
- https://tanstack.com/query/latest/docs/framework/react/guides/infinite-queries — `useInfiniteQuery`, `initialPageParam` (checked from memory, **unverified**)

## Related
- [[Data Tables, Filters and Dashboards in React]] (added 2026-12-01)
- [[Web Development MOC]] · [[TypeScript and React Patterns for Websites]] · [[Forms and Validation with React Hook Form and Zod]]
- [[API Styles and Realtime]] · [[Caching and Scaling Just Enough]] · [[Offline-first and Sync]]
