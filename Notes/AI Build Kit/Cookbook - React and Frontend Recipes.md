---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, cookbook, react, frontend, typescript]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "60 paste-ready React 19 + TypeScript recipes: TanStack Query v5 fetching, mutations, optimistic updates and infinite lists; React Hook Form + Zod; dialog modals and toasts; theme toggle with no flash; storage and media-query hooks; hotkeys; error boundaries and Suspense; accessible tabs; Tailwind v4 patterns; Motion animations; file upload with progress; plus URL-synced filters, an accessible combobox, View Transitions, real-user Web Vitals and a hosted-checkout buy button."
use-when: ["building a React single-page app or dashboard with Vite", "fetching and caching server data with TanStack Query", "writing a validated form with React Hook Form and Zod", "adding a modal, toast, theme toggle or keyboard shortcut", "animating UI with Motion or uploading files with a progress bar"]
stack: [typescript, react, vite, tanstack-query, react-hook-form, zod, tailwind, motion]
level: intermediate
---

# Cookbook - React and Frontend Recipes

> [!summary] TL;DR
> - Stack: **Vite + React 19 + TypeScript strict + Tailwind v4**, server data in **TanStack Query v5**, forms in **React Hook Form + Zod**, animation with **Motion** (`motion/react`).
> - Server state goes in TanStack Query, never in `useState` + `useEffect` fetches. UI state stays local. Shared client state only if you truly need it.
> - Use the platform: native `<dialog>` for modals, `<details>` for accordions, `useSyncExternalStore` for storage and media queries.
> - Every interactive thing must work with a keyboard and show a visible focus ring. Respect `prefers-reduced-motion`.
> - Upload progress needs `XMLHttpRequest`; `fetch` still has no reliable upload progress in browsers.
> - **5 recipes added later on 2026-11-28 are not type-checked:** see [[#More recipes (added 2026-11-28, not type-checked)]].

## Use this note when
- You are building browser UI in React and want a correct, typed snippet for a common job.
- Wrong note? Concepts and architecture: [[TypeScript and React Patterns for Websites]] and [[Data Fetching and State on the Web]]. Form theory: [[Forms and Validation with React Hook Form and Zod]]. Styling system: [[Tailwind CSS v4 and Component Libraries]]. Bigger effects: [[Animation and Cool Effects on the Web]]. Node-side code: [[Cookbook - TypeScript and Node Everyday Tasks]].

## Contents
1. [[#Setup]] (3)
2. [[#Data fetching with TanStack Query]] (9)
3. [[#Forms]] (6)
4. [[#Reusable hooks]] (6)
5. [[#Theme toggle]] (3)
6. [[#Modals, toasts and shortcuts]] (5)
7. [[#Accessible components]] (4)
8. [[#Errors and Suspense]] (3)
9. [[#Tailwind patterns]] (4)
10. [[#Animation with Motion]] (5)
11. [[#Files and uploads]] (3)
12. [[#Big lists and slow renders]] (2)
13. [[#React 19 extras]] (2)
14. [[#More recipes (added 2026-11-28, not type-checked)]] (5): [[#Filters synced to the URL]] · [[#Accessible combobox]] · [[#View Transitions for theme and page changes]] · [[#Report Core Web Vitals from real users]] · [[#Buy button that opens hosted checkout]]

---

## Setup

### New Vite + React + Tailwind project
Use when starting a client-side React app.

Checked on Node 26, 2026-11-28 (run; create-vite 9.4.0).
```bash
npm create vite@latest my-app -- --template react-ts
cd my-app
npm i @tanstack/react-query zod react-hook-form @hookform/resolvers motion clsx tailwind-merge
npm i -D tailwindcss @tailwindcss/vite @tanstack/react-query-devtools
```

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({ plugins: [react(), tailwindcss()] });
```

Built with Vite 8.4.0 and Tailwind 4.3.5 on Node 26, 2026-11-28 (not run in a browser).
```css
/* src/index.css */
@import "tailwindcss";
```
- Need SSR, SEO or server actions? Use a framework instead; see [[Choosing a Web Stack in 2026]].
- Turn on `noUncheckedIndexedAccess` in `tsconfig.app.json` as well as `strict`. The create-vite 9.4 template has no `strict` line because TypeScript 7 (the template's `~7.0.2`) is strict by default. It does set `noUnusedLocals`, so an unused import is a build error.
- In a script or CI, add `--no-interactive` to the `npm create vite` line so it doesn't stop at a prompt.

### Query client and providers
Use when wiring TanStack Query into the app root.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
// src/main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});

const root = document.getElementById("root");
if (!root) throw new Error("#root missing");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>,
);
```
- Create the `QueryClient` outside components, or it is rebuilt on every render and the cache is lost.
- StrictMode runs effects twice in dev on purpose. Code that breaks under it is buggy.

### Typed fetch helper for the browser
Use when every request should check status, honour abort, and validate JSON.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
// src/lib/api.ts
import type { z } from "zod";

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function api<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init.headers },
    credentials: "same-origin",
  });
  if (!res.ok) throw new ApiError(res.status, (await res.text().catch(() => "")) || res.statusText);
  if (res.status === 204) return schema.parse(undefined);
  return schema.parse(await res.json());
}
```
- Never put API secrets in frontend code or `VITE_` env vars; everything in the bundle is public. Call your own backend instead.

---

## Data fetching with TanStack Query

### Basic query
Use when showing server data with loading and error states.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "./lib/api";

const Todo = z.object({ id: z.string(), title: z.string(), done: z.boolean() });
const TodoList = z.array(Todo);
export type Todo = z.infer<typeof Todo>;

export function Todos() {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["todos"],
    queryFn: ({ signal }) => api("/api/todos", TodoList, { signal }),
  });

  if (isPending) return <p aria-busy="true">Loading…</p>;
  if (isError) return <p role="alert">Failed: {error.message} <button onClick={() => void refetch()}>Retry</button></p>;
  return <ul>{data.map((t) => <li key={t.id}>{t.title}</li>)}</ul>;
}
```
- v5 renamed `isLoading` (first load) to `isPending`; `isLoading` now means pending and fetching.
- Pass `signal` so leaving the page cancels the request.

### Query key factory with queryOptions
Use when the same query is used in several places (hooks, prefetch, invalidation).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { queryOptions } from "@tanstack/react-query";

export const todoQueries = {
  all: () => ["todos"] as const,
  list: (filter: "all" | "open" | "done") =>
    queryOptions({
      queryKey: [...todoQueries.all(), "list", filter] as const,
      queryFn: ({ signal }) => api(`/api/todos?filter=${filter}`, TodoList, { signal }),
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...todoQueries.all(), "detail", id] as const,
      queryFn: ({ signal }) => api(`/api/todos/${encodeURIComponent(id)}`, Todo, { signal }),
      staleTime: 60_000,
    }),
};

// usage
const { data } = useQuery(todoQueries.list("open"));
```
- Invalidating `todoQueries.all()` refreshes every list and detail because keys match by prefix.

### Mutation that refreshes the list
Use when creating, editing or deleting data.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useAddTodo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (title: string) =>
      api("/api/todos", Todo, { method: "POST", body: JSON.stringify({ title }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: todoQueries.all() }),
  });
}

function AddButton() {
  const add = useAddTodo();
  return (
    <button disabled={add.isPending} onClick={() => add.mutate("New task")}>
      {add.isPending ? "Adding…" : "Add"}
    </button>
  );
}
```
- Return the `invalidateQueries` promise from `onSuccess` so `isPending` stays true until fresh data arrives.

### Optimistic update with rollback
Use when the UI should change instantly (toggles, likes) and undo on failure.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
export function useToggleTodo() {
  const qc = useQueryClient();
  const key = todoQueries.list("all").queryKey;
  return useMutation({
    mutationFn: (t: Todo) =>
      api(`/api/todos/${t.id}`, Todo, { method: "PATCH", body: JSON.stringify({ done: !t.done }) }),
    onMutate: async (t) => {
      await qc.cancelQueries({ queryKey: key });          // stop in-flight refetch overwriting us
      const previous = qc.getQueryData(key);
      qc.setQueryData(key, (old) => old?.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
      return { previous };
    },
    onError: (_err, _t, context) => {
      if (context?.previous) qc.setQueryData(key, context.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: todoQueries.all() }),
  });
}
```
- Typed `setQueryData` works because the key came from `queryOptions`.
- Tell the user when a rollback happens (toast), or the change silently "un-does" itself.

### Infinite list with auto-load
Use when loading pages as the user scrolls (feeds, logs).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

const Page = z.object({ items: z.array(Todo), nextCursor: z.string().nullable() });

export function Feed() {
  const q = useInfiniteQuery({
    queryKey: ["feed"],
    queryFn: ({ pageParam, signal }) =>
      api(`/api/feed?cursor=${encodeURIComponent(pageParam ?? "")}`, Page, { signal }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor, // null = no more pages
  });

  const sentinel = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = q;
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) void fetchNextPage();
    }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <>
      <ul>{q.data?.pages.flatMap((p) => p.items).map((t) => <li key={t.id}>{t.title}</li>)}</ul>
      <div ref={sentinel} />
      {hasNextPage && <button onClick={() => void fetchNextPage()} disabled={isFetchingNextPage}>Load more</button>}
    </>
  );
}
```
- Keep a "Load more" button as well as auto-load; it helps keyboard users and is a fallback.
- For thousands of rows, combine with the virtual list recipe below.

### Dependent query
Use when one request needs the result of another.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { skipToken, useQuery } from "@tanstack/react-query";

const user = useQuery({ queryKey: ["me"], queryFn: () => api("/api/me", User) });
const projects = useQuery({
  queryKey: ["projects", user.data?.id],
  queryFn: user.data ? () => api(`/api/users/${user.data.id}/projects`, ProjectList) : skipToken,
});
```
- `skipToken` (v5) is the type-safe alternative to `enabled: false`.

### Prefetch on hover or focus
Use when making detail pages feel instant.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
function TodoLink({ id, title }: { id: string; title: string }) {
  const qc = useQueryClient();
  const prefetch = () => void qc.prefetchQuery(todoQueries.detail(id));
  return <a href={`/todos/${id}`} onMouseEnter={prefetch} onFocus={prefetch}>{title}</a>;
}
```

### Search box that keeps old results
Use when results should not flash empty while typing.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { keepPreviousData, useQuery } from "@tanstack/react-query";

function Search() {
  const [text, setText] = useState("");
  const term = useDebouncedValue(text, 300);
  const q = useQuery({
    queryKey: ["search", term],
    queryFn: ({ signal }) => api(`/api/search?q=${encodeURIComponent(term)}`, TodoList, { signal }),
    enabled: term.length >= 2,
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search" />
      <div style={{ opacity: q.isPlaceholderData ? 0.6 : 1 }}>{q.data?.map((t) => <p key={t.id}>{t.title}</p>)}</div>
    </>
  );
}
```

### Suspense query
Use when you want loading and errors handled by `<Suspense>` and an error boundary.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { QueryErrorResetBoundary, useSuspenseQuery } from "@tanstack/react-query";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";

function TodoDetail({ id }: { id: string }) {
  const { data } = useSuspenseQuery(todoQueries.detail(id)); // data is never undefined
  return <h1>{data.title}</h1>;
}

export function TodoPage({ id }: { id: string }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary onReset={reset} fallbackRender={({ resetErrorBoundary }) => (
          <p role="alert">Could not load. <button onClick={resetErrorBoundary}>Try again</button></p>
        )}>
          <Suspense fallback={<p>Loading…</p>}>
            <TodoDetail id={id} />
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
```
- Two sibling suspense queries in one component run one after the other (waterfall). Use `useSuspenseQueries` or prefetch both.

---

## Forms

### React Hook Form with Zod
Use when building any validated form.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const SignUp = z.object({
  email: z.email("Enter a valid email"),
  name: z.string().trim().min(1, "Name is required").max(80),
  age: z.number({ error: "Enter a number" }).int().min(13, "You must be 13 or over"),
});
type SignUp = z.infer<typeof SignUp>;

export function SignUpForm({ onDone }: { onDone: (v: SignUp) => Promise<void> }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignUp>({
    resolver: zodResolver(SignUp),
    defaultValues: { email: "", name: "" },
  });

  return (
    <form onSubmit={handleSubmit(onDone)} noValidate>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby="email-err" {...register("email")} />
      {errors.email && <p id="email-err" role="alert">{errors.email.message}</p>}

      <label htmlFor="name">Name</label>
      <input id="name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
      {errors.name && <p role="alert">{errors.name.message}</p>}

      <label htmlFor="age">Age</label>
      <input id="age" type="number" inputMode="numeric" {...register("age", { valueAsNumber: true })} />
      {errors.age && <p role="alert">{errors.age.message}</p>}

      <button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Sign up"}</button>
    </form>
  );
}
```
- `@hookform/resolvers` v5+ is needed for Zod 4. If the schema transforms values, type the form as `useForm<z.input<typeof S>, unknown, z.output<typeof S>>`.
- Validate again on the server. Client validation is for UX only.

### Show server errors on fields
Use when the API rejects a value (email taken).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
const { setError, handleSubmit, formState: { errors } } = useForm<SignUp>({ resolver: zodResolver(SignUp) });

const onSubmit = handleSubmit(async (values) => {
  try {
    await api("/api/signup", z.object({ id: z.string() }), { method: "POST", body: JSON.stringify(values) });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) setError("email", { message: "That email is already registered" }, { shouldFocus: true });
    else setError("root.server", { message: "Something went wrong. Try again." });
  }
});

// in JSX
{errors.root?.server && <p role="alert">{errors.root.server.message}</p>}
```

### Dynamic list of fields
Use when users add or remove rows (line items, players, links).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useFieldArray, useForm } from "react-hook-form";

const Invoice = z.object({
  lines: z.array(z.object({ item: z.string().min(1), qty: z.number().int().min(1) })).min(1, "Add at least one line"),
});
type Invoice = z.infer<typeof Invoice>;

export function InvoiceForm() {
  const { control, register, handleSubmit, formState: { errors } } = useForm<Invoice>({
    resolver: zodResolver(Invoice),
    defaultValues: { lines: [{ item: "", qty: 1 }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });

  return (
    <form onSubmit={handleSubmit(console.log)}>
      {fields.map((f, i) => (
        <fieldset key={f.id}>
          <legend className="sr-only">Line {i + 1}</legend>
          <input aria-label={`Item ${i + 1}`} {...register(`lines.${i}.item`)} />
          <input aria-label={`Quantity ${i + 1}`} type="number" {...register(`lines.${i}.qty`, { valueAsNumber: true })} />
          <button type="button" onClick={() => remove(i)}>Remove</button>
        </fieldset>
      ))}
      {errors.lines?.root && <p role="alert">{errors.lines.root.message}</p>}
      <button type="button" onClick={() => append({ item: "", qty: 1 })}>Add line</button>
      <button type="submit">Save</button>
    </form>
  );
}
```
- Use `f.id` as the key, never the index, or inputs swap values when rows are removed.

### Wrap a third-party input with Controller
Use when a component does not expose a native input (date pickers, selects, sliders).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { Controller } from "react-hook-form";

<Controller
  control={control}
  name="volume"
  render={({ field, fieldState }) => (
    <>
      <Slider value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} ref={field.ref} aria-label="Volume" />
      {fieldState.error && <p role="alert">{fieldState.error.message}</p>}
    </>
  )}
/>
```

### Form action with useActionState
Use when a simple form posts to an async function and you want pending state without a form library.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useActionState } from "react";

type State = { error: string | null; ok: boolean };

async function subscribe(_prev: State, formData: FormData): Promise<State> {
  const email = String(formData.get("email") ?? "");
  if (!email.includes("@")) return { error: "Enter a valid email", ok: false };
  const res = await fetch("/api/subscribe", { method: "POST", body: formData });
  return res.ok ? { error: null, ok: true } : { error: "Could not subscribe", ok: false };
}

export function Newsletter() {
  const [state, action, isPending] = useActionState(subscribe, { error: null, ok: false });
  return (
    <form action={action}>
      <input name="email" type="email" required aria-label="Email" />
      <button disabled={isPending}>{isPending ? "Joining…" : "Join"}</button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.ok && <p role="status">Thanks, you're in.</p>}
    </form>
  );
}
```
- React resets uncontrolled form fields after a successful action. Return the values in state if you need to keep them.

### Submit on Ctrl+Enter in a textarea
Use when chat boxes or comment fields should submit from the keyboard.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
<textarea
  onKeyDown={(e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit(); // runs validation and onSubmit, unlike .submit()
    }
  }}
/>
```

---

## Reusable hooks

### useLocalStorage synced across tabs
Use when persisting small UI preferences.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { useCallback, useMemo, useSyncExternalStore } from "react";

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // private mode or blocked storage
  }
}

export function useLocalStorage<T>(key: string, fallback: T) {
  const raw = useSyncExternalStore(subscribe, () => readRaw(key), () => null);
  const value = useMemo<T>(() => {
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);

  const setValue = useCallback((next: T | ((prev: T) => T)) => {
    const prevRaw = readRaw(key);
    const prev = prevRaw === null ? fallback : (JSON.parse(prevRaw) as T);
    const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
    try {
      localStorage.setItem(key, JSON.stringify(resolved));
    } catch {
      /* quota or blocked: keep going */
    }
    window.dispatchEvent(new StorageEvent("storage", { key })); // same-tab update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return [value, setValue] as const;
}
```
- The snapshot is the raw string, so React compares a primitive and does not loop.
- Validate parsed data with Zod if old versions of your app stored a different shape.

### useMediaQuery
Use when layout or behaviour depends on screen size or user preferences.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { useCallback, useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((cb: () => void) => {
    const mql = window.matchMedia(query);
    mql.addEventListener("change", cb);
    return () => mql.removeEventListener("change", cb);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
const isWide = useMediaQuery("(min-width: 64rem)");
```
- Prefer CSS breakpoints for pure layout. Use this hook only when behaviour (not style) changes.

### useDebouncedValue
Use when a value should settle before triggering work (search).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}
```

### useOnClickOutside
Use when closing popovers and menus.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { useEffect, useRef, type RefObject } from "react";

export function useOnClickOutside<T extends HTMLElement>(ref: RefObject<T | null>, handler: (e: PointerEvent) => void): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = ref.current;
      if (el && !el.contains(e.target as Node)) handlerRef.current(e);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [ref]);
}
```
- Also close on Escape. For full popovers, the native `popover` attribute handles both.

### useInterval
Use when polling or ticking with a callback that sees fresh state.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { useEffect, useRef } from "react";

export function useInterval(callback: () => void, ms: number | null): void {
  const saved = useRef(callback);
  useEffect(() => {
    saved.current = callback;
  }, [callback]);
  useEffect(() => {
    if (ms === null) return;
    const id = setInterval(() => saved.current(), ms);
    return () => clearInterval(id);
  }, [ms]);
}
```
- Pass `null` to pause. For polling server data, use `refetchInterval` in TanStack Query instead.

### useCopyToClipboard
Use when a button copies a link or code.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { useCallback, useState } from "react";

export function useCopy(resetMs = 1500) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), resetMs);
      return true;
    } catch {
      return false; // needs HTTPS and a user gesture
    }
  }, [resetMs]);
  return { copied, copy };
}
```

---

## Theme toggle

### No-flash theme script
Use when the page must render in the right theme before React loads.

Not run — check before use.
```html
<!-- index.html, inside <head>, before CSS -->
<script>
  (function () {
    try {
      var t = localStorage.getItem("theme"); // "light" | "dark" | "system" | null
      var dark = t === "dark" || ((t === null || t === "system") && matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.classList.toggle("dark", dark);
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
    } catch (e) {}
  })();
</script>
```
- A strict Content Security Policy blocks inline scripts. Add a hash for this script; see [[Web Security - OWASP Top 10 2025, CSP and Headers]].

### Theme hook with system preference
Use when offering Light / Dark / System.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useEffect, useState } from "react";

export type Theme = "light" | "dark" | "system";

function readTheme(): Theme {
  try {
    const t = localStorage.getItem("theme");
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(readTheme);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && mql.matches);
      document.documentElement.classList.toggle("dark", dark);
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
    };
    apply();
    try {
      localStorage.setItem("theme", theme);
    } catch { /* ignore */ }
    if (theme !== "system") return;
    mql.addEventListener("change", apply);
    return () => mql.removeEventListener("change", apply);
  }, [theme]);

  return [theme, setTheme] as const;
}

export function ThemeSelect() {
  const [theme, setTheme] = useTheme();
  return (
    <label>
      Theme{" "}
      <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
```
- Store the raw string (not JSON) so the inline script can read it.

### Tailwind v4 class-based dark mode
Use when `dark:` utilities should follow the `.dark` class instead of the OS setting.

Built with Vite 8.4.0 and Tailwind 4.3.5 on Node 26, 2026-11-28 (not run in a browser).
```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --color-surface: oklch(0.99 0 0);
  --color-ink: oklch(0.2 0 0);
}
.dark {
  --color-surface: oklch(0.18 0 0);
  --color-ink: oklch(0.95 0 0);
}
```

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
<div className="bg-surface text-ink dark:shadow-none">…</div>
```
- With token variables flipping under `.dark`, most components need no `dark:` classes at all. Token sets: [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

---

## Modals, toasts and shortcuts

### Modal with native dialog
Use when you need an accessible modal (focus trap, Escape, backdrop) with little code.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useEffect, useId, useRef, type ReactNode } from "react";

type ModalProps = { open: boolean; onClose: () => void; title: string; children: ReactNode };

export function Modal({ open, onClose, title, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}                                         // Escape and d.close() both land here
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} // backdrop click
      className="rounded-xl p-0 backdrop:bg-black/50"
    >
      <div className="p-6">
        <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
        {children}
        <button onClick={onClose} className="mt-4">Close</button>
      </div>
    </dialog>
  );
}
```
- The inner `div` carries the padding. If the dialog had padding, clicks on it would count as backdrop clicks.
- `showModal()` traps focus, makes the rest inert, and returns focus to the trigger on close.

### Toasts with sonner
Use when you want good-looking notifications in two lines.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { Toaster, toast } from "sonner";

// once, near the root
<Toaster position="bottom-right" richColors closeButton />

// anywhere
toast.success("Saved");
toast.error("Could not save", { description: "Check your connection." });
toast.promise(saveSettings(), { loading: "Saving…", success: "Saved", error: "Save failed" });
```
- Don't put the only copy of important information in a toast; it disappears.

### Minimal toast with no dependency
Use when you want a tiny, accessible status message system.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { createContext, use, useCallback, useState, type ReactNode } from "react";

type Toast = { id: number; text: string };
const ToastCtx = createContext<((text: string) => void) | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  return (
    <ToastCtx value={push}>
      {children}
      <div role="status" aria-live="polite" className="fixed bottom-4 right-4 flex flex-col gap-2">
        {toasts.map((t) => <div key={t.id} className="rounded bg-neutral-900 px-4 py-2 text-white">{t.text}</div>)}
      </div>
    </ToastCtx>
  );
}

export function useToast() {
  const push = use(ToastCtx);
  if (!push) throw new Error("useToast must be inside ToastProvider");
  return push;
}
```
- `<ToastCtx value>` as a provider and `use(Context)` are React 19. On React 18 use `<ToastCtx.Provider>` and `useContext`.
- The live region must exist before messages are added, which is why it always renders.

### Keyboard shortcut hook
Use when adding shortcuts like Ctrl/Cmd+K or "/" to focus search.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { useEffect, useRef } from "react";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

export function useHotkey(combo: string, handler: (e: KeyboardEvent) => void, opts: { inInputs?: boolean } = {}): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const inInputs = opts.inInputs ?? false;

  useEffect(() => {
    const parts = combo.toLowerCase().split("+");
    const key = parts[parts.length - 1];
    const wantMod = parts.includes("mod");
    const wantShift = parts.includes("shift");
    const wantAlt = parts.includes("alt");

    function onKeyDown(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (!inInputs && t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const mod = isMac ? e.metaKey : e.ctrlKey;
      if (mod !== wantMod || e.shiftKey !== wantShift || e.altKey !== wantAlt) return;
      if (e.key.toLowerCase() !== key) return;
      e.preventDefault();
      handlerRef.current(e);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [combo, inInputs]);
}

// usage
useHotkey("mod+k", () => setPaletteOpen(true), { inInputs: true });
useHotkey("/", () => searchRef.current?.focus());
```
- Shift changes `e.key` (Shift+/ is `?`). Register `"shift+?"` or compare `e.code` for layout-independent keys.
- Don't override browser shortcuts users rely on (Ctrl+W, Ctrl+T). Show shortcuts in tooltips or a help dialog.

### Confirm before destructive actions
Use when deleting or discarding.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
function DeleteButton({ onConfirm }: { onConfirm: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Delete</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Delete this project?">
        <p>This cannot be undone.</p>
        <button autoFocus onClick={() => setOpen(false)}>Cancel</button>
        <button className="text-red-600" onClick={() => { setOpen(false); onConfirm(); }}>Delete</button>
      </Modal>
    </>
  );
}
```
- Focus the safe choice (Cancel). For reversible deletes, an "Undo" toast is kinder than a dialog.

---

## Accessible components

### Tabs with arrow-key navigation
Use when building a tab strip.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useId, useRef, useState, type ReactNode } from "react";

export function Tabs({ tabs }: { tabs: { label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label="Sections">
        {tabs.map((t, i) => (
          <button
            key={t.label}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            id={`${base}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${base}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.label} role="tabpanel" id={`${base}-panel-${i}`} aria-labelledby={`${base}-tab-${i}`} hidden={i !== active} tabIndex={0}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
```
- If it changes the URL, it's navigation, not tabs: use links.
- Libraries with tested ARIA: Radix, React Aria, Base UI. See [[Web Accessibility WCAG 2.2 AA]].

### Accordion with details and summary
Use when content can collapse, with zero JavaScript.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
<div className="divide-y">
  {faqs.map((f) => (
    <details key={f.q} name="faq" className="group py-3">
      <summary className="cursor-pointer list-none font-medium">
        {f.q}
        <span aria-hidden className="ml-2 inline-block transition group-open:rotate-90">›</span>
      </summary>
      <p className="mt-2">{f.a}</p>
    </details>
  ))}
</div>
```
- The shared `name` attribute makes only one open at a time (exclusive accordion) in current browsers.

### Skip link and visible focus
Use when a page has a header or nav before the main content.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
<a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
  Skip to content
</a>
<header>…</header>
<main id="main" tabIndex={-1}>…</main>
```

Built with Vite 8.4.0 and Tailwind 4.3.5 on Node 26, 2026-11-28 (not run in a browser).
```css
:focus-visible { outline: 2px solid var(--color-ink); outline-offset: 2px; }
```
- Never use `outline: none` without a replacement focus style.

### Icon button with a label
Use when a button shows only an icon.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
<button type="button" aria-label="Close" className="size-11 rounded-full grid place-items-center">
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" /></svg>
</button>
```
- 44 by 44 px (`size-11`) meets the touch target guidance; WCAG 2.2 AA minimum is 24 by 24.

---

## Errors and Suspense

### Error boundary with react-error-boundary
Use when one broken widget must not blank the whole page.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { ErrorBoundary, type FallbackProps } from "react-error-boundary";

function Fallback({ error, resetErrorBoundary }: FallbackProps) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div role="alert">
      <p>Something went wrong: {message}</p>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  );
}

<ErrorBoundary FallbackComponent={Fallback} onError={(e, info) => logError(e, info.componentStack)} resetKeys={[userId]}>
  <Dashboard userId={userId} />
</ErrorBoundary>
```
- Boundaries catch render errors only, not errors in event handlers or async code. Catch those yourself and show a toast.
- `logError` is your own reporting function. Don't call it `reportError`: that is a browser global that takes one argument, so `reportError(e, stack)` fails to type-check.

### Error boundary with no dependency
Use when you don't want the package.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { fallback: (error: Error, reset: () => void) => ReactNode; children: ReactNode };
type State = { error: Error | null };

export class Boundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error(error, info.componentStack);
  }

  reset = (): void => this.setState({ error: null });

  override render(): ReactNode {
    return this.state.error ? this.props.fallback(this.state.error, this.reset) : this.props.children;
  }
}
```

### Lazy-load a route or heavy component
Use when a page or chart library should not be in the first bundle.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { lazy, Suspense } from "react";

const Settings = lazy(() => import("./pages/Settings")); // file must `export default`
const Chart = lazy(() => import("./Chart").then((m) => ({ default: m.Chart }))); // named export

<Suspense fallback={<div className="h-64 animate-pulse rounded bg-neutral-200" />}>
  {tab === "settings" ? <Settings /> : <Chart />}
</Suspense>
```
- Size the fallback like the real content to avoid layout shift. See [[Web Performance and Core Web Vitals]].

---

## Tailwind patterns

### cn() helper
Use when merging class names with conditional and override support.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
// src/lib/cn.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

cn("px-4 py-2", isActive && "bg-blue-600", className); // later "px-2" in className wins over "px-4"
```
- Use `tailwind-merge` v3 with Tailwind v4.

### Variant components with cva
Use when a component has sizes and styles (buttons, badges).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        primary: "bg-blue-600 text-white hover:bg-blue-700",
        secondary: "bg-neutral-100 text-neutral-900 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-100",
        ghost: "hover:bg-neutral-100 dark:hover:bg-neutral-800",
        danger: "bg-red-600 text-white hover:bg-red-700",
      },
      size: { sm: "h-8 px-3 text-sm", md: "h-10 px-4", lg: "h-12 px-6 text-lg" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof button>;

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(button({ variant, size }), className)} {...props} />;
}
```
- Default `type="button"` stops accidental form submits.
- In React 19, `ref` is a normal prop, so `ComponentProps<"button">` already includes it; no `forwardRef`.

### Responsive card grid with no breakpoints
Use when cards should fill the row at any width.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
<ul className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">
  {items.map((i) => (
    <li key={i.id} className="rounded-xl border p-4 shadow-sm hover:shadow-md transition-shadow">{i.title}</li>
  ))}
</ul>
```

### Container queries
Use when a component's layout should depend on its own width, not the screen.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
<div className="@container">
  <article className="flex flex-col gap-3 @md:flex-row @md:items-center">
    <img src={src} alt="" className="aspect-video w-full rounded @md:w-48" />
    <div>…</div>
  </article>
</div>
```
- Container queries are built into Tailwind v4; v3 needed a plugin.

---

## Animation with Motion

### Fade and slide in
Use when content appears (cards, panels).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { motion } from "motion/react";

<motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: "easeOut" }}>
  Hello
</motion.div>
```
- The package is `motion` (formerly `framer-motion`); import from `motion/react`.

### Exit animations with AnimatePresence
Use when something animates out before it unmounts (toasts, modals, list items).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { AnimatePresence, motion } from "motion/react";

<AnimatePresence>
  {isOpen && (
    <motion.div
      key="panel"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.15 }}
    />
  )}
</AnimatePresence>
```
- The direct child needs a stable `key`, and the condition must be inside `AnimatePresence`, not around it.

### Animate list reorder with layout
Use when items move (sorting, filtering, drag).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
<ul>
  <AnimatePresence initial={false}>
    {sorted.map((item) => (
      <motion.li key={item.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        {item.title}
      </motion.li>
    ))}
  </AnimatePresence>
</ul>
```

### Press and hover feedback
Use when buttons should feel springy.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
<motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={{ type: "spring", stiffness: 400, damping: 25 }}>
  Play
</motion.button>
```

### Respect reduced motion everywhere
Use when shipping any animation.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { MotionConfig } from "motion/react";

<MotionConfig reducedMotion="user">
  <App />
</MotionConfig>
```

Built with Vite 8.4.0 and Tailwind 4.3.5 on Node 26, 2026-11-28 (not run in a browser).
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```
- `reducedMotion="user"` turns off transform and layout animations but keeps opacity fades, which is usually right.

---

## Files and uploads

### Upload with a progress bar
Use when users upload big files and need feedback.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
export function uploadFile(url: string, file: File, onProgress: (pct: number) => void, signal?: AbortSignal): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(xhr.response) : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}
```

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
function Uploader() {
  const [pct, setPct] = useState<number | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) return toast.error("Max 50 MB");
    ctrl.current = new AbortController();
    setPct(0);
    try {
      await uploadFile("/api/upload", file, setPct, ctrl.current.signal);
      toast.success("Uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setPct(null);
    }
  }
  return (
    <div>
      <label className="cursor-pointer rounded border px-4 py-2">
        Choose file <input type="file" className="sr-only" onChange={onChange} />
      </label>
      {pct !== null && (
        <>
          <progress value={pct} max={100} aria-label="Upload progress" /> {pct}%
          <button onClick={() => ctrl.current?.abort()}>Cancel</button>
        </>
      )}
    </div>
  );
}
```
- Don't set `content-type` yourself for `FormData`; the browser adds the boundary.
- Check type and size on the server too. For very large files, upload straight to storage with a presigned URL.

### Drag-and-drop drop zone
Use when files can be dropped onto an area.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
function DropZone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]); }}
      className={cn("rounded-xl border-2 border-dashed p-8 text-center", over && "border-blue-500 bg-blue-50")}
    >
      <p>Drop files here, or</p>
      <label className="underline cursor-pointer">
        browse <input type="file" multiple className="sr-only" onChange={(e) => onFiles([...(e.target.files ?? [])])} />
      </label>
    </div>
  );
}
```
- Always include the file input too; drag-and-drop alone fails keyboard and many touch users.

### Image preview with cleanup
Use when showing a chosen image before upload.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u); // free memory
  }, [file]);
  return url ? <img src={url} alt={`Preview of ${file.name}`} className="max-h-48 rounded" /> : null;
}
```

---

## Big lists and slow renders

### Virtualised list
Use when rendering thousands of rows.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useVirtualizer } from "@tanstack/react-virtual";
import { useRef } from "react";

export function BigList({ rows }: { rows: string[] }) {
  const parentRef = useRef<HTMLDivElement>(null);
  const v = useVirtualizer({ count: rows.length, getScrollElement: () => parentRef.current, estimateSize: () => 40, overscan: 8 });

  return (
    <div ref={parentRef} className="h-[480px] overflow-auto">
      <div style={{ height: v.getTotalSize(), position: "relative" }}>
        {v.getVirtualItems().map((item) => (
          <div
            key={item.key}
            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: item.size, transform: `translateY(${item.start}px)` }}
          >
            {rows[item.index]}
          </div>
        ))}
      </div>
    </div>
  );
}
```
- Ctrl+F in the browser cannot find rows that aren't rendered. Provide your own search.
- Under ~500 simple rows, plain rendering is usually fine.

### Keep typing fast with useDeferredValue
Use when filtering a big list on every keystroke feels laggy.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { memo, useDeferredValue, useState } from "react";

const Results = memo(function Results({ query, items }: { query: string; items: string[] }) {
  const q = query.toLowerCase();
  return <ul>{items.filter((i) => i.toLowerCase().includes(q)).map((i) => <li key={i}>{i}</li>)}</ul>;
});

export function Filter({ items }: { items: string[] }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter" />
      <div style={{ opacity: query !== deferred ? 0.6 : 1 }}>
        <Results query={deferred} items={items} />
      </div>
    </>
  );
}
```
- `memo` is required, or the slow list re-renders with the urgent update anyway (unless the React Compiler is on).

---

## React 19 extras

### Optimistic UI with useOptimistic
Use when a form action should show its result before the server replies.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { useOptimistic } from "react";

type Msg = { id: string; text: string; sending?: boolean };

export function Chat({ messages, send }: { messages: Msg[]; send: (text: string) => Promise<void> }) {
  const [optimistic, addOptimistic] = useOptimistic(messages, (state, text: string) => [
    ...state,
    { id: `temp-${state.length}`, text, sending: true },
  ]);

  async function action(formData: FormData) {
    const text = String(formData.get("text") ?? "").trim();
    if (!text) return;
    addOptimistic(text);
    await send(text); // parent updates `messages` when done
  }

  return (
    <>
      <ul>{optimistic.map((m) => <li key={m.id} className={m.sending ? "opacity-60" : ""}>{m.text}</li>)}</ul>
      <form action={action}>
        <input name="text" aria-label="Message" />
        <button>Send</button>
      </form>
    </>
  );
}
```
- Calls outside a form action must be wrapped in `startTransition(() => { ... })`; import it from `react` only when you use it (unused imports fail the Vite template's build).
- If you already use TanStack Query, the mutation recipe above is simpler to reason about.

### Read a promise or context with use
Use when a parent starts a fetch and a child should suspend on it.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```tsx
import { use } from "react";

function Profile({ userPromise }: { userPromise: Promise<{ name: string }> }) {
  const user = use(userPromise); // suspends until resolved
  return <p>{user.name}</p>;
}

// Create the promise once (in a loader, a ref, or state), not on every render.
```
- The parent renders it inside `<Suspense fallback={…}>`. `Suspense` is imported there, not in this file.
- Creating a new promise inside the component on each render loops forever. In a client-only Vite app, TanStack Query's `useSuspenseQuery` is the safer choice.

---

## More recipes (added 2026-11-28, not type-checked)

Added after the build check below. Same stack and style, **not type-checked or run**.

### Filters synced to the URL
Use when filters, search or tabs should survive a refresh and be shareable as a link, without a router.

Not run — check before use.
```tsx
import { useCallback, useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  window.addEventListener("urlchange", onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener("urlchange", onChange);
  };
}

export function useSearchParam(name: string, fallback = ""): [string, (next: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(name) ?? fallback,
    () => fallback, // server render
  );

  const setValue = useCallback(
    (next: string) => {
      const url = new URL(window.location.href);
      if (next === "" || next === fallback) url.searchParams.delete(name);
      else url.searchParams.set(name, next);
      window.history.replaceState(window.history.state, "", url); // replace: don't flood Back with every keystroke
      window.dispatchEvent(new Event("urlchange"));
    },
    [name, fallback],
  );

  return [value, setValue];
}

// const [status, setStatus] = useSearchParam("status", "all");
// const [q, setQ] = useSearchParam("q");
```
- Use `pushState` instead of `replaceState` for changes the user expects Back to undo (switching tabs).
- With TanStack Router, React Router or Next.js, use their search-param APIs instead; they also validate types.
- Validate values you read (`z.enum(["all", "active", "revoked"]).catch("all").parse(status)`): users edit URLs.

### Accessible combobox
Use when picking from a long list by typing (game picker, country, product), following the WAI-ARIA combobox pattern.

Not run — check before use.
```tsx
import { useId, useState, type KeyboardEvent } from "react";

type ComboboxProps<T> = {
  label: string;
  items: readonly T[];
  getKey: (item: T) => string;
  getLabel: (item: T) => string;
  onSelect: (item: T) => void;
};

export function Combobox<T>({ label, items, getKey, getLabel, onSelect }: ComboboxProps<T>) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const q = query.trim().toLowerCase();
  const matches = items.filter((item) => getLabel(item).toLowerCase().includes(q)).slice(0, 50);
  const listId = `${id}-list`;

  function choose(index: number): void {
    const item = matches[index];
    if (item === undefined) return;
    onSelect(item);
    setQuery(getLabel(item));
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, matches.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && open && active >= 0) {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div className="relative">
      <label htmlFor={`${id}-input`} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={`${id}-input`}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className="w-full rounded border px-2 py-1"
      />
      {open && matches.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded border bg-white shadow dark:bg-neutral-900">
          {matches.map((item, i) => (
            <li
              key={getKey(item)}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault(); // keep focus in the input so blur doesn't close the list first
                choose(i);
              }}
              className={i === active ? "bg-blue-600 px-2 py-1 text-white" : "px-2 py-1"}
            >
              {getLabel(item)}
            </li>
          ))}
        </ul>
      )}
      <p className="sr-only" aria-live="polite">
        {open ? `${matches.length} results` : ""}
      </p>
    </div>
  );
}
```
- Focus stays in the input; `aria-activedescendant` tells screen readers which option is highlighted. Don't move DOM focus into the list.
- For async results, feed `items` from a TanStack Query search ([[#Search box that keeps old results]]).
- Need multi-select, grouping or virtualised options? Use a tested library (React Aria `ComboBox`, Headless UI `Combobox`) rather than growing this one. Behaviour spec: [[UI Component Behaviour Specs - Inputs and Selection]].

### View Transitions for theme and page changes
Use when a theme toggle or tab/page swap should cross-fade instead of snapping, in browsers that support it.

Not run — check before use.
```ts
import { flushSync } from "react-dom";

export function withViewTransition(update: () => void): void {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!("startViewTransition" in document) || reduceMotion) {
    update();
    return;
  }
  // flushSync makes React commit the DOM change inside the transition callback.
  document.startViewTransition(() => {
    flushSync(update);
  });
}

// withViewTransition(() => setTheme(next));
```
```css
/* Keep it short; the default is a 250 ms cross-fade. */
::view-transition-old(root),
::view-transition-new(root) {
  animation-duration: 200ms;
}
```
- Same-document transitions are in Chromium (111+), Safari (18+) and Firefox (**unverified** version); the fallback just updates instantly.
- Give elements a `view-transition-name` (unique per page) to animate them separately, e.g. a card expanding into a detail view.
- React's own `<ViewTransition>` component was experimental in React 19.x (**unverified** status); this helper works with any version.

### Report Core Web Vitals from real users
Use when you want field data (what real visitors experience) for LCP, INP and CLS on a landing or app page.

Not run — check before use.
```ts
// src/lib/vitals.ts — call once from main.tsx
import { onCLS, onINP, onLCP, type Metric } from "web-vitals";

function send(metric: Metric): void {
  const body = JSON.stringify({
    name: metric.name,          // "LCP" | "INP" | "CLS"
    value: metric.value,        // ms for LCP/INP, unitless for CLS
    rating: metric.rating,      // "good" | "needs-improvement" | "poor"
    id: metric.id,
    page: window.location.pathname,
    navigationType: metric.navigationType,
  });
  // sendBeacon survives page unload; fall back to keepalive fetch.
  if (!navigator.sendBeacon("/api/vitals", body)) {
    void fetch("/api/vitals", { method: "POST", body, keepalive: true }).catch(() => {});
  }
}

export function reportWebVitals(): void {
  onLCP(send);
  onINP(send);
  onCLS(send);
}
```
- Thresholds (75th percentile): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. See [[Performance Budgets and Measurement Recipes]] and [[Web Performance and Core Web Vitals]].
- web-vitals v5 dropped `onFID` (FID was replaced by INP in 2024).
- Ask for consent first if you store anything that identifies a visitor; aggregated, anonymous metrics usually don't need it, but check the rules where your visitors are (EU/UK GDPR and ePrivacy/PECR in Europe, state privacy laws such as the CCPA in the US) for your setup ([[Web Analytics, Privacy and Cookie Consent]] · [[GDPR and Data Protection for Small Apps]]).

### Buy button that opens hosted checkout
Use when selling an app: your backend creates a checkout session (Stripe, Paddle, Lemon Squeezy) and the browser goes to the provider's hosted page.

Not run — check before use.
```tsx
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "./lib/api";

const CheckoutReply = z.object({ url: z.url() });
const ALLOWED_HOSTS = new Set(["checkout.stripe.com", "buy.paddle.com"]); // your provider's hosts

export function BuyButton({ plan }: { plan: "pro" | "lifetime" }) {
  const checkout = useMutation({
    mutationFn: () =>
      api("/api/checkout", CheckoutReply, { method: "POST", body: JSON.stringify({ plan }) }),
    onSuccess: ({ url }) => {
      if (!ALLOWED_HOSTS.has(new URL(url).host)) throw new Error("Unexpected checkout host");
      window.location.assign(url);
    },
  });

  return (
    <div>
      <button
        type="button"
        onClick={() => checkout.mutate()}
        disabled={checkout.isPending}
        className="rounded bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-60"
      >
        {checkout.isPending ? "Opening checkout…" : plan === "pro" ? "Buy Pro" : "Buy lifetime"}
      </button>
      {checkout.isError && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          Couldn't start checkout. Please try again.
        </p>
      )}
    </div>
  );
}
```
- Prices and plan IDs live on the server; the browser only sends the plan name. Never trust a price from the client.
- The licence is granted from the provider's webhook, not from the success page (users can open that URL directly). See the idempotent webhook recipe in [[Cookbook - TypeScript and Node Everyday Tasks]].
- Buyers in the UK, EU and many US states: a merchant-of-record (Paddle, Lemon Squeezy) handles VAT and sales tax for you; Stripe alone needs Stripe Tax or your own tax handling.

## Build check (2026-11-28)
**How:** the setup recipe was run (`npm create vite@latest -- --template react-ts`, create-vite 9.4.0), and then both `npm i` lines plus sonner, react-error-boundary, class-variance-authority and @tanstack/react-virtual. `tsconfig.app.json` got `strict` and `noUncheckedIndexedAccess` as the note says. Every `ts`/`tsx` block was copied, unchanged, into its own file named after the recipe (`28-modal-with-native-dialog.tsx` and so on). Fragments got wrapper lines only: imports of the earlier recipe they use, stand-ins such as `declare const isOpen: boolean`, `export { … }` so the template's `noUnusedLocals` doesn't flag demo components, and a `<>…</>` around the bare skip-link JSX. Then `tsc --noEmit` with TypeScript 7.0.2. The recipe's `vite.config.ts`, `main.tsx`, the four CSS blocks and the theme script went into a small app that renders 13 of the components, and `npm run build` (`tsc -b && vite build`) passed. Versions: React 19.3.1, Vite 8.4.0, @vitejs/plugin-react 6.3.0, TanStack Query 5.108.4, React Hook Form 7.92.0, @hookform/resolvers 7.0.9, zod 4.6.7, Motion 14.14.0, sonner 2.0.8, react-error-boundary 6.1.6, Tailwind 4.3.5, tailwind-merge 3.7.1, @tanstack/react-virtual 3.14.28.

**Counts:** 55 recipes, 61 code blocks. All 55 TypeScript blocks type-check, so 54 recipes are checked. 1 recipe is unchecked: No-flash theme script, which is HTML. It was bundled into `index.html` but never run. Nothing was run in a browser.

**Fixes:**
- Error boundary with react-error-boundary: `reportError(e, …)` became `logError(e, …)`. `reportError` is the browser's global and takes one argument, so it failed with "Expected 1 arguments, but got 2".
- Optimistic UI with useOptimistic: removed the unused `startTransition` import. The Vite template's `noUnusedLocals` makes it a build error.
- Read a promise or context with use: removed the unused `Suspense` import for the same reason, and added a bullet saying the parent wraps the component in `<Suspense>`.
- Setup: added bullets on `--no-interactive` for scripted runs and on TypeScript 7 being strict by default.
- Confirmed against the installed types: `FallbackProps.error` is `unknown` in react-error-boundary 6.1.6, so the `instanceof Error` check is needed. In TanStack Query 5.108 `onMutate` is `(variables, context)`, and the third `onError` argument is what `onMutate` returned. The optimistic recipe compiles as written.

**Still unverified:** how the recipes behave at runtime (see below), Safari support for `<details name>` and `closedby`, and the full Tailwind class output beyond a spot check of the built CSS.

## Worked example

**Goal:** the account page on an example licence website for a paid desktop app: show the user's licence, list their activated PCs with a filter that survives refresh, let them deactivate a PC, and offer an upgrade.

1. **Data.** [[#Query key factory with queryOptions]] for `licence` and `activations`; [[#Typed fetch helper for the browser]] with Zod schemas so an API change fails loudly.
2. **Filter.** [[#Filters synced to the URL]] for `?status=active` and `?q=`; [[#useDebouncedValue]] on the search text.
3. **Deactivate.** [[#Optimistic update with rollback]] removes the row at once; [[#Confirm before destructive actions]] first; [[#Toasts with sonner]] for "PC removed" with an Undo.
4. **Upgrade.** [[#Buy button that opens hosted checkout]], shown only when `licence.plan === "pro"` to offer lifetime.
5. **States.** Loading skeleton, empty state ("No PCs activated yet — enter your key in the app"), and an [[#Error boundary with react-error-boundary]] around the page.
6. **Accessibility.** Every icon button labelled ([[#Icon button with a label]]); toasts are announced; the list works with Tab and Enter.
7. **Measure.** [[#Report Core Web Vitals from real users]] on this page; target INP ≤ 200 ms.

Page skeleton (Not run — check before use.):
```tsx
import { useQuery } from "@tanstack/react-query";
import { useSearchParam } from "./hooks/use-search-param";
import { activationsQuery, licenceQuery } from "./queries";
import { ActivationRow } from "./activation-row";
import { BuyButton } from "./buy-button";

export function AccountPage() {
  const [status, setStatus] = useSearchParam("status", "active");
  const licence = useQuery(licenceQuery());
  const activations = useQuery(activationsQuery({ status }));

  if (licence.isPending) return <p aria-busy="true">Loading your licence…</p>;
  if (licence.isError) throw licence.error; // caught by the page's error boundary

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Your licence</h1>
      <p>Plan: {licence.data.plan} · PCs: {activations.data?.length ?? "…"} of {licence.data.machineLimit}</p>
      {licence.data.plan === "pro" && <BuyButton plan="lifetime" />}

      <label className="block">
        Show
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="ml-2 rounded border px-2 py-1">
          <option value="active">Active PCs</option>
          <option value="all">All, including removed</option>
        </select>
      </label>

      {activations.data?.length === 0 ? (
        <p>No PCs activated yet. Enter your key in the app to activate one.</p>
      ) : (
        <ul className="divide-y rounded border">
          {activations.data?.map((a) => <ActivationRow key={a.machineHash} activation={a} />)}
        </ul>
      )}
    </main>
  );
}
```

## What great looks like
Added 2026-12-01. A component built from these recipes is "done" when:

- [ ] It renders every state: loading (skeleton in the real layout), empty (with a next action), error (with retry), partial, success.
- [ ] Server data comes from TanStack Query (or the framework's loader), not `useEffect` fetches.
- [ ] Forms validate with Zod, show errors inline linked by `aria-describedby`, focus the first error, and prevent double submits.
- [ ] Keyboard and screen reader use works: labels, roles, focus trap in dialogs, Esc to close, focus restored on close.
- [ ] Motion respects `prefers-reduced-motion`; durations 100–250 ms.
- [ ] No layout shift (images sized, skeletons match).
- [ ] Tested with Testing Library by role and text, not by class names or implementation details.
- [ ] Uses design tokens; passes [[Premium UI Polish Pass - Checklist per Platform]] (web section).
- [ ] React 19 APIs used where they simplify (`useActionState`, `useOptimistic`, `use`), with the React Compiler-friendly rule: no mutation of props or state.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `useEffect` to derive state from props | Extra renders, stale values | Compute during render or `useMemo` |
| `useEffect` + `fetch` without abort | Race conditions, setState after unmount | TanStack Query or an `AbortController` |
| Building modals with a `div` and no focus management | Keyboard users trapped or lost | `<dialog>` or a headless library (Radix, React Aria) |
| `onClick` on a `div` | Not keyboard accessible | `<button>` |
| Index keys | Wrong state after reorder | Stable ids |
| Class-component or pre-hooks examples | Outdated patterns | Function components and hooks |
| `forwardRef` boilerplate in React 19 code | Unneeded | `ref` is a regular prop in React 19 |
| Spinner for every fetch | Flicker | Skeletons and delayed spinners |

## Pitfalls
- **Fetching in `useEffect` with `useState`.** Race conditions, no cache, no retries. Use TanStack Query.
- **Copying props or query data into state.** It goes stale. Derive during render instead.
- **Index as `key`.** Breaks inputs and animations when lists change. Use stable IDs.
- **Missing labels.** Every input needs a `<label>` or `aria-label`; placeholder text is not a label.
- **Secrets in the bundle.** Anything in `import.meta.env.VITE_*` ships to every visitor.
- **Div buttons.** `<div onClick>` cannot be focused or pressed with Enter/Space. Use `<button>`.
- **Animations that ignore reduced motion.** Wrap the app in `MotionConfig reducedMotion="user"`.
- **Objects as hook dependencies.** A new object each render re-runs the effect every time. Depend on primitives.
- **Granting the purchase on the success page.** Anyone can open that URL. Grant from the provider's signed webhook.
- **Hand-rolled comboboxes without ARIA.** Screen readers announce nothing. Use the pattern in [[#Accessible combobox]] or a tested library.

## FAQ

**Vite SPA or Next.js?** Vite for tools, dashboards and anything behind a login where SEO doesn't matter; Next.js (or Astro for mostly static) when pages must be indexed or rendered on the server. See [[Choosing a Web Stack in 2026]].

**Do I still need `useMemo`/`useCallback`?** Less with the React Compiler on; without it, only for expensive calculations or values passed to memoised children and effect dependencies. Measure with React DevTools Profiler first.

**Redux, Zustand or Context for shared state?** Server data → TanStack Query. Small shared UI state → Context or Zustand. Redux Toolkit only when a team already uses it or you need its devtools for complex flows.

**How do I stop the theme flashing on load?** The inline script in [[#No-flash theme script]] runs before React and sets the class on `<html>`.

**shadcn/ui or a component library?** shadcn/ui copies Radix-based components into your repo, so you own and restyle them; good with Tailwind v4. A full library (MUI, Mantine) is faster for admin dashboards that don't need a custom look.

**How do I test these components?** Vitest + Testing Library for behaviour (query by role and label, not class names), Playwright for flows like checkout. See [[End-to-End Web Testing with Playwright]].

**Where do API keys go?** On your server. Anything in the bundle, including `VITE_*` env vars, is public.

**Which recipes are verified?** 54 of the original 55 type-check and the app built with Vite 8 (nothing ran in a browser); the 5 newer ones haven't been type-checked. See [[#Build check (2026-11-28)]].

## Unverified / changes fast
- Package versions move fast. The ones checked on 2026-11-28 are listed in the Build check; run `npm view <pkg> version` before pinning.
- Runtime behaviour in a browser (dialog focus, infinite-scroll observer, upload progress, cross-tab storage events, the no-flash theme script) — **unverified**: only type-checked and bundled.
- `<details name>` exclusive accordions and `dialog closedby` support across all browsers — **unverified** for Safari.
- React Compiler adoption may make `memo`/`useCallback` advice unnecessary — check whether the project enables it.
- The five recipes in [[#More recipes (added 2026-11-28, not type-checked)]] are **unverified**. Firefox's View Transitions support version, React `<ViewTransition>` status, and web-vitals v5 API names should be checked before use.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — open-source React apps to copy structure from.
- [[Screen Blueprints - Common App and Web Screens]] — what account, pricing and settings pages should contain.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — modal, toast, tabs and table behaviour.
- [[UI Component Behaviour Specs - Inputs and Selection]] — combobox, select and form input behaviour.
- WAI-ARIA Authoring Practices: combobox pattern — https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
- web-vitals library — https://github.com/GoogleChrome/web-vitals
- View Transition API on MDN — https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
- bulletproof-react (project structure reference) — https://github.com/alan2207/bulletproof-react

## Sources
- TanStack Query v5 docs, https://tanstack.com/query/latest/docs/framework/react/overview — `queryOptions`, `skipToken`, optimistic updates, infinite queries (from knowledge, not re-checked 2026-11).
- React docs, https://react.dev/reference/react — `useActionState`, `useOptimistic`, `use`, `useSyncExternalStore`, `useDeferredValue` (from knowledge).
- React Hook Form docs, https://react-hook-form.com/docs — `useFieldArray`, `setError`, `Controller` (from knowledge).
- Tailwind CSS v4 docs, https://tailwindcss.com/docs/dark-mode — `@custom-variant dark`, container queries (from knowledge).
- Motion docs, https://motion.dev/docs/react — `motion/react`, `AnimatePresence`, `MotionConfig reducedMotion` (from knowledge).
- MDN `<dialog>` and `XMLHttpRequest.upload`, https://developer.mozilla.org — focus behaviour and upload progress (from knowledge).

## Related
- [[TypeScript and React Patterns for Websites]]
- [[Data Fetching and State on the Web]]
- [[Forms and Validation with React Hook Form and Zod]]
- [[Tailwind CSS v4 and Component Libraries]]
- [[Animation and Cool Effects on the Web]]
- [[Web Accessibility WCAG 2.2 AA]]
- [[Web Performance and Core Web Vitals]]
- [[Build a Website Start to Finish]]
- [[Cookbook - TypeScript and Node Everyday Tasks]]
- [[Note Standard - AI Reference Format]]
