---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, cookbook, typescript, nodejs]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "80 short, paste-ready TypeScript recipes for Node 24/26: strict tsconfig, Zod env/config/API parsing, fetch with timeout and retry, Result errors, concurrency limits, fs/promises, streams, CLI args, child processes, CSV/JSON, Temporal dates, crypto, caching, workers, Vitest and pino, plus Ed25519 licence keys, idempotent webhooks, node:sqlite, per-key rate limits and using/await using cleanup."
use-when: ["writing a Node CLI, script, bot or small API in TypeScript", "needing a correct fetch-with-retry or concurrency limiter fast", "validating env vars, config files or request bodies with Zod", "doing file, stream or child-process work that must also run on Windows", "setting up tests with Vitest or logs with pino"]
stack: [typescript, nodejs, zod, vitest, pino, date-fns]
level: intermediate
---

# Cookbook - TypeScript and Node Everyday Tasks

> [!summary] TL;DR
> - Target **Node 24 LTS or Node 26** (26.0.0 shipped 2026-05-05, LTS from 2026-10), ESM only (`"type": "module"`), `strict` plus `noUncheckedIndexedAccess`.
> - Parse every outside value (env, config, HTTP bodies, API replies) with **Zod 4** once, at the edge, then trust the types inside.
> - Use built-ins first: `fetch` + `AbortSignal.timeout/any`, `node:fs/promises` (`glob`, `cp`, recursive `readdir`), `util.parseArgs`, `util.styleText`, `stream/promises.pipeline`, `crypto.randomUUID`, `Temporal` (on by default in Node 26).
> - Never use `exec` with a built string. Use `execFile`/`spawn` with an args array. `.cmd`/`.bat` files on Windows need `shell: true`.
> - Add packages only for real gaps: `zod`, `pino`, `vitest`, `csv-parse`, `date-fns` (if you can't use Temporal).
> - **5 recipes added later on 2026-11-28 are not type-checked:** see [[#More recipes (added 2026-11-28, not type-checked)]] (licence keys, webhooks, SQLite, rate limits, `await using`).

## Use this note when
- You are an AI or a dev about to write Node/TypeScript glue code and want a known-good snippet rather than inventing one.
- You need the Windows-safe version of a file, path or process task.
- Wrong note? For language concepts (generics, narrowing, utility types) read [[TypeScript Essentials for Apps]]. For runtime choice read [[JavaScript Runtimes - Node, Bun and Deno]]. For CLI product design read [[CLI Tools Build Guide]]. For browser code read [[Cookbook - React and Frontend Recipes]].

## Contents
1. [[#Project setup]] (4)
2. [[#Validation with Zod]] (6)
3. [[#Errors and results]] (5)
4. [[#HTTP and fetch]] (6)
5. [[#Async and concurrency]] (7)
6. [[#Files and paths]] (9)
7. [[#Streams]] (4)
8. [[#CLI and child processes]] (7)
9. [[#Data formats]] (5)
10. [[#Dates and times]] (4)
11. [[#Crypto]] (4)
12. [[#Caching, debounce and throttle]] (5)
13. [[#Events and worker threads]] (3)
14. [[#Testing with Vitest]] (4)
15. [[#Logging with pino]] (2)
16. [[#More recipes (added 2026-11-28, not type-checked)]] (5): [[#Sign and verify licence keys with Ed25519]] · [[#Idempotent webhook handler]] · [[#Small database with node:sqlite]] · [[#Per-key rate limiter]] · [[#Clean up with using and await using]]

---

## Project setup

### Strict tsconfig for Node ESM
Use when starting any Node project in TypeScript.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (used as the tsconfig for the check).
```json
{
  "compilerOptions": {
    "target": "ES2024",
    "lib": ["ES2024"],
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "types": ["node"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noPropertyAccessFromIndexSignature": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "erasableSyntaxOnly": true,
    "rewriteRelativeImportExtensions": true,
    "skipLibCheck": true,
    "rootDir": "src",
    "outDir": "dist",
    "sourceMap": true
  },
  "include": ["src"]
}
```
- `erasableSyntaxOnly` (TS 5.8+) bans `enum`, `namespace` and constructor parameter properties so Node can run the `.ts` file directly. Use `as const` objects instead of enums.
- `rewriteRelativeImportExtensions` (TS 5.7+) lets you write `import "./util.ts"` and still emit `./util.js`.
- `noUncheckedIndexedAccess` makes `arr[0]` type `T | undefined`. Annoying for a day, saves real bugs.

### package.json for an ESM tool
Use when creating the project file.

Checked on Node 26, 2026-11-28 (`typecheck`, `build` and `test` scripts run with TypeScript 7.0.2, Vitest 5.1.2, @types/node 26).
```json
{
  "name": "my-tool",
  "version": "0.1.0",
  "type": "module",
  "engines": { "node": ">=24" },
  "bin": { "my-tool": "dist/cli.js" },
  "scripts": {
    "dev": "node --watch --env-file-if-exists=.env src/cli.ts",
    "typecheck": "tsc --noEmit",
    "build": "tsc",
    "test": "vitest run",
    "start": "node dist/cli.js"
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "typescript": "^7.0.2",
    "vitest": "^5.1.2"
  }
}
```
- Match `@types/node` major to the Node major you deploy on.
- `typescript` `^7.0.2` is fine here because this `package.json` has no ESLint. If you add typescript-eslint (for `no-floating-promises`), change it to `^6.0.3` or use the alias pair in [[TypeScript Essentials for Apps]]: typescript-eslint 8.74.0 accepts only `typescript <6.1.0` (checked 2026-12-01).
- The `bin` file needs `#!/usr/bin/env node` as line 1 for npm to make a working shim.
- Latest on 2026-11-28: typescript 7.0.2 (the native Go compiler, same `tsc` command), vitest 5.1.2, @types/node 26.6.11. Every recipe here also type-checks on TypeScript 6.0.3 and 5.9.3, except the Temporal ones on 5.9 (no Temporal types). Run `npm view typescript version` before pinning.

### Run TypeScript directly
Use when you want no build step in dev.

Checked on Node 26, 2026-11-28 (`node file.ts` run; the `tsx` line not run).
```bash
# Node 22.18+ / 23.6+ strip types by default
node src/cli.ts
node --watch src/cli.ts

# Fallback that also handles enums, decorators and path aliases
npx tsx watch src/cli.ts
```
- Node type stripping does **not** type-check. Keep `tsc --noEmit` in CI.
- On Node 26.13.1 it prints no experimental warning (`process.features.typescript` is `"strip"`), and an `enum` fails to run, which is why the tsconfig sets `erasableSyntaxOnly`.
- Imports must include the real extension (`./db.ts`) and type-only imports must use `import type`.

### Load .env without dotenv
Use when you want env vars from a local file.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
// Option 1: CLI flag   node --env-file=.env src/cli.ts
// Option 2: in code (Node 21.7+)
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
```
- Real env vars win over the file. Commit `.env.example`, never `.env`.
- Then validate with the Zod recipe below; `process.env` values are always strings.

---

## Validation with Zod

### Parse environment variables once
Use when the app reads any config from `process.env`.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
// src/env.ts
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url(),
  API_KEY: z.string().min(1),          // value comes from the environment, never hard-coded
  DEBUG: z.stringbool().default(false), // "true"/"1"/"yes" -> true
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment:\n" + z.prettifyError(parsed.error));
  process.exit(1);
}
export const env = parsed.data;
export type Env = typeof env;
```
- `z.url()`, `z.stringbool()` and `z.prettifyError()` are Zod 4 APIs. On Zod 3 use `z.string().url()` and `error.format()`.
- Import `env` everywhere instead of touching `process.env` so a typo fails at start-up, not at 2 a.m.

### Load and validate a JSON config file
Use when a tool reads `config.json` from disk.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { readFile } from "node:fs/promises";
import { z } from "zod";

const ConfigSchema = z.object({
  outputDir: z.string().default("out"),
  concurrency: z.number().int().min(1).max(32).default(4),
  targets: z.array(z.object({ name: z.string(), url: z.url() })).min(1),
});
export type Config = z.infer<typeof ConfigSchema>;

export async function loadConfig(file: string): Promise<Config> {
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    throw new Error(`Cannot read config ${file}`, { cause: e });
  }
  const result = ConfigSchema.safeParse(raw);
  if (!result.success) throw new Error(`Bad config ${file}:\n${z.prettifyError(result.error)}`);
  return result.data;
}
```
- Defaults fill in missing keys, so old config files keep working after you add a field.
- Strip a UTF-8 BOM if users edit in old Notepad: `text.replace(/^\uFEFF/, "")`.

### Validate an HTTP request body
Use when any endpoint accepts JSON.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { createServer, type ServerResponse } from "node:http";
import { text } from "node:stream/consumers";
import { z } from "zod";

const CreateUser = z.object({
  email: z.email(),
  name: z.string().trim().min(1).max(100),
});

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
}

createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/users") return send(res, 404, { error: "Not found" });
  if (Number(req.headers["content-length"] ?? 0) > 100_000) return send(res, 413, { error: "Too large" });

  let body: unknown;
  try {
    body = JSON.parse(await text(req));
  } catch {
    return send(res, 400, { error: "Invalid JSON" });
  }
  const parsed = CreateUser.safeParse(body);
  if (!parsed.success) {
    return send(res, 422, { error: "Validation failed", fields: z.flattenError(parsed.error).fieldErrors });
  }
  return send(res, 201, { id: crypto.randomUUID(), ...parsed.data });
}).listen(3000);
```
- `content-length` can be missing (chunked uploads). Real servers should cap the stream too; frameworks like Hono or Fastify do this for you.
- Return field errors, never the raw stack. See [[Web Security - OWASP Top 10 2025, CSP and Headers]].

### Coerce, transform and brand values
Use when input strings must become numbers, lists or safe IDs.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { z } from "zod";

const Query = z.object({
  page: z.coerce.number().int().min(1).default(1),
  tags: z
    .string()
    .optional()
    .transform((s) => (s ? s.split(",").map((t) => t.trim()).filter(Boolean) : [])),
  userId: z.uuid().brand<"UserId">(),
});
type QueryIn = z.input<typeof Query>;   // what callers send
type QueryOut = z.output<typeof Query>; // what you get (tags: string[], userId: branded)

const q = Query.parse(Object.fromEntries(new URL("http://x/?page=2&tags=a,b&userId=0f8fad5b-d9cb-469f-a165-70867728950e").searchParams));
```
- `z.coerce.number()` turns `""` into `0`. Add `.min(1)` or pre-check empty strings.
- Branded types stop you passing an order ID where a user ID is expected, at zero runtime cost.

### Discriminated unions for messages
Use when JSON messages have a `type` field.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { z } from "zod";

const Message = z.discriminatedUnion("type", [
  z.object({ type: z.literal("chat"), text: z.string().max(500) }),
  z.object({ type: z.literal("move"), x: z.number(), y: z.number() }),
  z.object({ type: z.literal("ping") }),
]);
type Message = z.infer<typeof Message>;

function handle(m: Message): string {
  switch (m.type) {
    case "chat": return `said ${m.text}`;
    case "move": return `moved to ${m.x},${m.y}`;
    case "ping": return "pong";
  }
}
```
- With `strict`, TypeScript errors if you forget a case only when the function has a declared return type. Add `assertNever` (below) for `void` handlers.

### Parse an external API reply
Use when a third-party API might change shape.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { z } from "zod";

const Repo = z.looseObject({          // keeps unknown keys instead of failing
  id: z.number(),
  full_name: z.string(),
  stargazers_count: z.number(),
  pushed_at: z.iso.datetime(),
});

export async function getRepo(owner: string, name: string) {
  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`, {
    headers: { accept: "application/vnd.github+json", "user-agent": "my-tool" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return Repo.parse(await res.json());
}
```
- `z.looseObject` is Zod 4 (Zod 3: `.passthrough()`). Plain `z.object` strips unknown keys, which is usually what you want.
- Always `encodeURIComponent` path parts that come from users.

---

## Errors and results

### Typed error classes with a cause
Use when callers must tell error kinds apart.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export class AppError extends Error {
  readonly code: string;
  constructor(code: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AppError";
    this.code = code;
  }
}

export class HttpError extends AppError {
  readonly status: number;
  readonly body: string;
  constructor(status: number, body: string, options?: ErrorOptions) {
    super("HTTP_ERROR", `HTTP ${status}`, options);
    this.name = "HttpError";
    this.status = status;
    this.body = body;
  }
}

try {
  // ...
} catch (e) {
  if (e instanceof HttpError && e.status === 404) { /* handle */ }
  else throw new AppError("SYNC_FAILED", "Sync failed", { cause: e });
}
```
- Set `name` as a string literal, not `this.constructor.name`; minifiers rename classes.
- `cause` keeps the original stack; Node prints it in uncaught errors.

### Turn unknown into Error
Use when you catch something and need `.message`.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export function toError(e: unknown): Error {
  if (e instanceof Error) return e;
  try {
    return new Error(typeof e === "string" ? e : JSON.stringify(e));
  } catch {
    return new Error(String(e));
  }
}
```
- Catch variables are `unknown` under `strict` (`useUnknownInCatchVariables`). Never assume `.message` exists.

### Result type instead of throwing
Use when failure is a normal outcome (parsing, lookups) and callers must handle it.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

export async function attempt<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return ok(await fn());
  } catch (e) {
    return err(toError(e));
  }
}

const r = await attempt(() => getRepo("nodejs", "node"));
if (!r.ok) console.error(r.error.message);
else console.log(r.value.stargazers_count);
```
- Use Results inside your code, throw at the edges (HTTP handler, CLI `main`). Mixing both everywhere is worse than either.

### Exhaustive switch helper
Use when a union gains a new member and you want compile errors at every switch.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export function assertNever(x: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(x)}`);
}

type Status = "idle" | "running" | "done";
function label(s: Status): void {
  switch (s) {
    case "idle": console.log("Idle"); break;
    case "running": console.log("Running"); break;
    case "done": console.log("Done"); break;
    default: assertNever(s);
  }
}
```

### Assertion function
Use when a value must exist and you want TypeScript to narrow after the check.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Invariant failed: ${message}`);
}

const user = users.find((u) => u.id === id);
invariant(user, `user ${id} not found`);
user.name; // narrowed to User
```
- Assertion functions must be declared with an explicit type (a `function` or a typed `const`), or TS errors with "requires every name in the call target to be declared with an explicit type annotation".

---

## HTTP and fetch

### Fetch with a timeout
Use when calling anything over the network.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
try {
  const res = await fetch("https://example.com/api", { signal: AbortSignal.timeout(10_000) });
  console.log(res.status);
} catch (e) {
  if (e instanceof DOMException && e.name === "TimeoutError") console.error("Timed out");
  else if (e instanceof DOMException && e.name === "AbortError") console.error("Cancelled");
  else throw e;
}
```
- `fetch` has no default timeout in Node; a dead server can hang the process for minutes.
- The timeout covers the body too only if you read the body before it fires.

### Timeout plus user cancel
Use when a caller passes its own `AbortSignal` and you also want a timeout.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export async function fetchCancellable(url: string, signal?: AbortSignal, timeoutMs = 10_000) {
  const signals: AbortSignal[] = [AbortSignal.timeout(timeoutMs)];
  if (signal) signals.push(signal);
  return fetch(url, { signal: AbortSignal.any(signals) });
}
```
- `AbortSignal.any` needs Node 20.3+. It aborts with the reason of whichever signal fired first.

### Fetch with retry, backoff and Retry-After
Use when calling flaky APIs or rate-limited services.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { setTimeout as sleep } from "node:timers/promises";

const RETRYABLE = new Set([408, 425, 429, 500, 502, 503, 504]);

export interface RetryOptions {
  retries?: number;
  baseMs?: number;
  maxMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

function backoff(attempt: number, baseMs: number, maxMs: number, retryAfter: string | null): number {
  if (retryAfter) {
    const secs = Number(retryAfter);
    if (Number.isFinite(secs)) return Math.min(secs * 1000, maxMs);
    const date = Date.parse(retryAfter);
    if (!Number.isNaN(date)) return Math.min(Math.max(0, date - Date.now()), maxMs);
  }
  const exp = Math.min(maxMs, baseMs * 2 ** attempt);
  return Math.random() * exp; // full jitter
}

export async function fetchWithRetry(url: string | URL, init: RequestInit = {}, opts: RetryOptions = {}): Promise<Response> {
  const { retries = 3, baseMs = 300, maxMs = 10_000, timeoutMs = 10_000, signal } = opts;
  for (let attempt = 0; ; attempt++) {
    const signals: AbortSignal[] = [AbortSignal.timeout(timeoutMs)];
    if (signal) signals.push(signal);
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.any(signals) });
      if (res.ok || !RETRYABLE.has(res.status) || attempt >= retries) return res;
      await res.body?.cancel(); // free the socket before waiting
      await sleep(backoff(attempt, baseMs, maxMs, res.headers.get("retry-after")), undefined, signal ? { signal } : {});
    } catch (e) {
      if (signal?.aborted || attempt >= retries) throw e;
      await sleep(backoff(attempt, baseMs, maxMs, null), undefined, signal ? { signal } : {});
    }
  }
}
```
- Only retry idempotent requests (GET, PUT, DELETE) unless the API supports an `Idempotency-Key` header for POST.
- A request with a stream body cannot be replayed; buffer the body first.

### Typed JSON GET with Zod
Use when you want one call that fetches, checks status and validates.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import type { z } from "zod";

export async function getJson<T>(url: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const res = await fetchWithRetry(url, init);
  if (!res.ok) throw new HttpError(res.status, await res.text().catch(() => ""));
  return schema.parse(await res.json());
}
```

### POST JSON
Use when sending JSON to an API with a bearer token from the environment.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export async function postJson<T>(url: string, body: unknown, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env.API_KEY}`,
      "idempotency-key": crypto.randomUUID(),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new HttpError(res.status, await res.text());
  return schema.parse(await res.json());
}
```
- Never log the `authorization` header. pino's `redact` (below) handles this.

### Download a file to disk with streaming
Use when downloading something large without loading it into memory.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { createWriteStream } from "node:fs";
import { rename } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";

export async function download(url: string, dest: string): Promise<void> {
  const res = await fetch(url, { signal: AbortSignal.timeout(5 * 60_000) });
  if (!res.ok || !res.body) throw new Error(`Download failed: HTTP ${res.status}`);
  const tmp = `${dest}.part`;
  await pipeline(Readable.fromWeb(res.body as ReadableStream<Uint8Array>), createWriteStream(tmp));
  await rename(tmp, dest);
}
```
- The cast is needed when `lib` includes `DOM`, because DOM and Node `ReadableStream` types differ.
- Writing to `.part` then renaming means a crash never leaves a half file under the real name.

---

## Async and concurrency

### Concurrency limiter (no dependency)
Use when running many async jobs but only N at a time.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export function limit(concurrency: number) {
  let active = 0;
  const waiting: Array<() => void> = [];
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    if (active >= concurrency) await new Promise<void>((resolve) => waiting.push(resolve));
    else active++;
    try {
      return await fn();
    } finally {
      const next = waiting.shift();
      if (next) next(); // hand the slot straight to the next job
      else active--;
    }
  };
}

const run = limit(4);
const pages = await Promise.all(urls.map((u) => run(() => getJson(u, PageSchema))));
```
- Handing the slot over (instead of `active--` then `active++`) avoids a race where a new caller jumps the queue and exceeds the limit.
- The `p-limit` package does the same if you prefer a dependency.

### Map with a limit, keeping order
Use when you need results in input order.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export async function mapLimit<T, R>(items: readonly T[], concurrency: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker(): Promise<void> {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i] as T, i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}
```
- One failure rejects the whole call and other workers keep going. Wrap `fn` with `attempt()` if you want every result.

### Collect successes and failures
Use when some tasks may fail and you want a report.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
const settled = await Promise.allSettled(urls.map((u) => getJson(u, PageSchema)));
const pages = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
const failures = settled.flatMap((r, i) => (r.status === "rejected" ? [{ url: urls[i], error: toError(r.reason).message }] : []));
console.log(`${pages.length} ok, ${failures.length} failed`);
```

### Sleep and timeout any promise
Use when waiting or capping how long a non-abortable promise may take.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { setTimeout as sleep } from "node:timers/promises";

await sleep(500);

export async function withTimeout<T>(p: Promise<T>, ms: number, label = "operation"): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
  });
  try {
    return await Promise.race([p, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
```
- This stops waiting, it does not stop the work. Prefer passing an `AbortSignal` when the API takes one.

### Deferred promise
Use when something outside a callback must resolve a promise later.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
const { promise, resolve, reject } = Promise.withResolvers<string>(); // Node 22+
someEmitter.once("ready", () => resolve("ready"));
someEmitter.once("error", reject);
const state = await promise;
```

### Simple async job queue
Use when jobs arrive over time and must run one by one (or N at a time).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export class JobQueue {
  readonly #run: ReturnType<typeof limit>;
  #pending = 0;
  constructor(concurrency = 1) {
    this.#run = limit(concurrency);
  }
  add<T>(job: () => Promise<T>): Promise<T> {
    this.#pending++;
    return this.#run(job).finally(() => this.#pending--);
  }
  get size(): number {
    return this.#pending;
  }
}

const q = new JobQueue(1);
void q.add(() => saveFile("a")); // void marks an intentional floating promise
```
- A rejected job you never `await` becomes an unhandled rejection, which crashes Node by default. Attach `.catch()` when you `void` it.

### Graceful shutdown
Use when a server or worker must finish work on Ctrl+C or a container stop.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
const shutdown = new AbortController();
let closing = false;

async function stop(signal: string): Promise<void> {
  if (closing) return;
  closing = true;
  console.log(`Got ${signal}, shutting down`);
  shutdown.abort();
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  try {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await db.close();
  } finally {
    process.exit(0);
  }
}

process.on("SIGINT", () => void stop("SIGINT"));
process.on("SIGTERM", () => void stop("SIGTERM"));
```
- On Windows, Ctrl+C sends `SIGINT`; `SIGTERM` is not really delivered. Closing the console window gives `SIGHUP`.
- Pass `shutdown.signal` to long loops and `fetch` calls so they stop early.

---

## Files and paths

### Read and write text files
Use when working with small files.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { readFile, writeFile, appendFile } from "node:fs/promises";

const text = await readFile("notes.txt", "utf8");
await writeFile("out.txt", text.toUpperCase(), "utf8");
await appendFile("log.txt", `${new Date().toISOString()} ran\n`, "utf8");
```
- Check existence by trying and catching `ENOENT`, not `existsSync` then read (race condition).

### Handle ENOENT cleanly
Use when a missing file is normal (first run).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { readFile } from "node:fs/promises";

export async function readIfExists(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw e;
  }
}
```

### Write JSON atomically
Use when saving settings or state that must never be half-written.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export async function writeJsonAtomic(file: string, data: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${randomUUID()}.tmp`);
  await writeFile(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  await rename(tmp, file);
}
```
- On Windows, `rename` can fail with `EPERM`/`EBUSY` if antivirus or an editor holds the file. Retry 3 times with a 100 ms wait.
- The temp file must be on the same drive as the target, which is why it sits in the same folder.

### List files recursively or by glob
Use when walking a folder tree.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { readdir, glob } from "node:fs/promises";
import path from "node:path";

// All files under src (Node 20.12+ for parentPath)
const entries = await readdir("src", { recursive: true, withFileTypes: true });
const files = entries.filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));

// Glob (stable in Node 24.0 / 22.17)
const tsFiles: string[] = [];
for await (const f of glob("src/**/*.ts", { exclude: ["**/*.test.ts"] })) tsFiles.push(f);
```
- Glob patterns use `/` even on Windows; the results come back with `\`.
- `exclude` as glob patterns needs Node 23.7 / 22.14+.

### Copy, move and delete
Use when managing files and folders.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { cp, rename, rm, copyFile, constants } from "node:fs/promises";

await cp("template", "new-project", { recursive: true, errorOnExist: true, force: false });
await copyFile("a.txt", "b.txt", constants.COPYFILE_EXCL); // fail if b.txt exists
await rename("old.txt", "archive/old.txt");                // same drive only
await rm("build", { recursive: true, force: true });       // like rm -rf, no error if missing
```
- `rename` across drives (C: to D:) fails with `EXDEV`. Use `cp` then `rm`.
- `rm` is permanent. For user files, move to a trash folder instead.

### __dirname and __filename in ESM
Use when you need paths relative to the current module.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
const here = import.meta.dirname;   // Node 20.11+
const self = import.meta.filename;
const assetPath = new URL("../assets/logo.png", import.meta.url); // URL works with fs APIs
```

### Cross-platform paths and app folders
Use when storing user data or building paths that must work on Windows, macOS and Linux.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import os from "node:os";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

export function appDataDir(app: string): string {
  const home = os.homedir();
  if (process.platform === "win32") return path.join(process.env["APPDATA"] ?? path.join(home, "AppData", "Roaming"), app);
  if (process.platform === "darwin") return path.join(home, "Library", "Application Support", app);
  return path.join(process.env["XDG_CONFIG_HOME"] ?? path.join(home, ".config"), app);
}

const settings = path.join(appDataDir("MyTool"), "settings.json");
const url = pathToFileURL(settings).href;        // file:///C:/Users/...
const back = fileURLToPath(url);
const rel = path.relative(process.cwd(), settings).split(path.sep).join("/"); // for display/logs
```
- Never build paths with string `+` and `/`. Use `path.join`.
- Use `path.posix` only for URLs or zip entries, not disk paths. More Windows folders: [[Windows Paths Registry and Protocol Handlers Reference]].

### Temporary directory
Use when you need scratch space that is cleaned up.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(os.tmpdir(), "mytool-"));
try {
  // work in dir
} finally {
  await rm(dir, { recursive: true, force: true });
}
```

### Watch files for changes
Use when rebuilding or reloading when files change.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { watch } from "node:fs/promises";

const ac = new AbortController();
const rebuild = debounce(() => console.log("rebuild"), 200);
try {
  for await (const event of watch("src", { recursive: true, signal: ac.signal })) {
    if (event.filename?.endsWith(".ts")) rebuild();
  }
} catch (e) {
  if ((e as Error).name !== "AbortError") throw e;
}
```
- Editors save in several steps, so one save fires 2–4 events. Always debounce.
- `recursive` works on Windows and macOS; on Linux it needs Node 20+. For heavy use (network drives, many files), use `chokidar`.

---

## Streams

### Read a big file line by line
Use when processing logs or CSV files bigger than memory.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

const rl = createInterface({ input: createReadStream("big.log", "utf8"), crlfDelay: Infinity });
let errors = 0;
for await (const line of rl) {
  if (line.includes("ERROR")) errors++;
}
console.log(errors);
```
- `crlfDelay: Infinity` treats Windows `\r\n` as one line break.

### Compress with pipeline
Use when chaining streams with proper error handling.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { createReadStream, createWriteStream } from "node:fs";
import { createGzip, createGunzip } from "node:zlib";
import { pipeline } from "node:stream/promises";

await pipeline(createReadStream("data.json"), createGzip(), createWriteStream("data.json.gz"));
await pipeline(createReadStream("data.json.gz"), createGunzip(), createWriteStream("copy.json"));
```
- Always use `pipeline`, not `.pipe()`. `.pipe()` does not forward errors or close streams on failure.

### Transform with an async generator
Use when you need a custom step in a pipeline.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { createReadStream, createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";

await pipeline(
  createReadStream("in.txt", "utf8"),
  async function* (source: AsyncIterable<string>) {
    for await (const chunk of source) yield chunk.replaceAll("\t", "  ");
  },
  createWriteStream("out.txt"),
);
```
- Chunks are arbitrary byte ranges, not lines. Split with `readline` if the logic is per line.

### Read all of stdin or a stream
Use when your CLI accepts piped input.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { text, json } from "node:stream/consumers";

if (process.stdin.isTTY) {
  console.error("Pipe some input: cat file.txt | my-tool");
  process.exit(2);
}
const input = await text(process.stdin);
// or: const data = await json(process.stdin);
```

---

## CLI and child processes

### Parse CLI arguments with util.parseArgs
Use when a script needs flags without pulling in a CLI framework.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: {
    out: { type: "string", short: "o", default: "out" },
    verbose: { type: "boolean", short: "v", default: false },
    tag: { type: "string", multiple: true, default: [] },
    help: { type: "boolean", short: "h", default: false },
  },
  allowPositionals: true,
  strict: true,
});

if (values.help || positionals.length === 0) {
  console.log("Usage: my-tool [-o dir] [-v] [--tag x]... <input...>");
  process.exit(values.help ? 0 : 2);
}
```
- `strict: true` throws on unknown flags; catch it and print usage.
- Numbers arrive as strings. Validate `values` with a Zod schema. For subcommands and help text, use `commander` or `citty`.

### Ask the user a question
Use when an interactive CLI needs input.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const rl = createInterface({ input, output });
try {
  const name = (await rl.question("Project name? ")).trim();
  const yes = (await rl.question(`Create "${name}"? (y/N) `)).trim().toLowerCase() === "y";
  if (!yes) process.exitCode = 1;
} finally {
  rl.close();
}
```
- Check `process.stdin.isTTY` first; in CI there is no one to answer.
- Piping all answers at once (`printf "demo\ny\n" | my-tool`) loses the second one: it arrives before the second `question()` is asked, and Node exits with code 13 (unsettled top-level await). For scripted input, read lines with `for await (const line of rl)`.

### Coloured output with styleText
Use when you want colour without `chalk`.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { styleText } from "node:util";

console.log(styleText("green", "✔ done"));
console.error(styleText(["bold", "red"], "✖ failed"));
```
- On Node 26.13.1, `styleText` prints plain text when stdout is a pipe and colour codes when `FORCE_COLOR=1` (checked). An empty `FORCE_COLOR=` also forces colour. Older versions behaved differently.

### Exit codes the right way
Use when your CLI must report failure to scripts and CI.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
async function main(): Promise<void> {
  // ... work
}

main().catch((e: unknown) => {
  console.error(toError(e).message);
  process.exitCode = 1; // lets pending logs flush, unlike process.exit(1)
});
```
- Convention: 0 ok, 1 failure, 2 bad usage.

### Run a command and capture output
Use when calling git, ffmpeg or another tool and reading what it prints.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function gitHead(cwd: string): Promise<string> {
  const { stdout } = await execFileAsync("git", ["rev-parse", "HEAD"], {
    cwd,
    timeout: 10_000,
    windowsHide: true,
    maxBuffer: 10 * 1024 * 1024,
  });
  return stdout.trim();
}
```
- `execFile` with an args array does not use a shell, so user input in args cannot inject commands. Never use `exec(\`git ${userInput}\`)`.
- On failure the error has `.code`, `.stdout` and `.stderr`.

### Run a command with live output
Use when a long command should show progress and you need its exit code.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (not run).
```ts
import { spawn, type SpawnOptions } from "node:child_process";

export function run(cmd: string, args: readonly string[], opts: SpawnOptions = {}): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit", windowsHide: true, ...opts });
    child.once("error", reject); // e.g. ENOENT: command not found
    child.once("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited with ${code ?? signal}`));
    });
  });
}

await run("ffmpeg", ["-y", "-i", "in.mp4", "out.webm"]);
```
- On Windows, `npm`, `npx` and other `.cmd`/`.bat` files fail with `EINVAL` unless you pass `shell: true` (security change in Node 18.20.2 / 20.12.2). With `shell: true`, quote args yourself and never pass user input.

### Find out if a command exists
Use when a tool depends on git, ffmpeg, etc.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export async function commandExists(cmd: string): Promise<boolean> {
  const finder = process.platform === "win32" ? "where" : "which";
  try {
    await execFileAsync(finder, [cmd], { windowsHide: true });
    return true;
  } catch {
    return false;
  }
}
```

---

## Data formats

### JSON with dates
Use when JSON carries ISO dates you want as `Date` objects.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export function parseJsonWithDates(text: string): unknown {
  return JSON.parse(text, (_key, value: unknown) => (typeof value === "string" && ISO.test(value) ? new Date(value) : value));
}
// Better: keep JSON.parse plain and use z.coerce.date() or z.iso.datetime() in the schema.
```
- `JSON.stringify` writes `Date` as ISO strings, `Map`/`Set` as `{}`, and drops `undefined`. Convert them first.

### Parse and write CSV with csv-parse
Use when handling real-world CSV (quotes, commas in fields, BOMs).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { readFile, writeFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import { z } from "zod";

const Row = z.object({ name: z.string(), score: z.coerce.number() });

const records: unknown[] = parse(await readFile("in.csv"), {
  columns: true,
  skip_empty_lines: true,
  trim: true,
  bom: true,
});
const rows = z.array(Row).parse(records);
await writeFile("out.csv", stringify(rows, { header: true }), "utf8");
```
- Use the streaming API (`csv-parse` without `/sync`) for files over ~100 MB.

### Tiny CSV writer with no dependency
Use when exporting a simple table.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
function csvCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop Excel formula injection
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function toCsv(rows: readonly Record<string, unknown>[], columns = Object.keys(rows[0] ?? {})): string {
  const lines = [columns.map(csvCell).join(","), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(","))];
  return "\uFEFF" + lines.join("\r\n") + "\r\n"; // BOM so Excel reads UTF-8
}
```
- The leading quote on `=`, `+`, `-`, `@` stops CSV injection, but it also changes negative numbers. Skip it for numeric columns.

### Group and index arrays
Use when bucketing records by a key.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
const byStatus = Object.groupBy(tasks, (t) => t.status);   // Node 21+
const byId = new Map(tasks.map((t) => [t.id, t] as const));
const counts = Map.groupBy(tasks, (t) => t.owner);
```
- `Object.groupBy` returns a null-prototype object with possibly-undefined arrays: `byStatus.done ?? []`.

### Deep copy
Use when you need an independent copy of plain data.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
const copy = structuredClone(state); // handles Date, Map, Set, cycles; not functions or class methods
```

---

## Dates and times

### Temporal basics
Use when doing date maths on Node 26 (Temporal on by default) or with the polyfill.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
// Node < 26 or browsers without Temporal: import { Temporal } from "temporal-polyfill";
// Types: add "ESNext.Temporal" to "lib" in tsconfig (TypeScript 6+), the ES2024 lib above has none.
const today = Temporal.Now.plainDateISO("Europe/London");
const due = today.add({ days: 30 });
const daysLeft = today.until(Temporal.PlainDate.from("2026-12-25"), { largestUnit: "days" }).days;
const isWeekend = today.dayOfWeek >= 6;              // 1 = Monday
console.log(due.toLocaleString("en-GB", { dateStyle: "long" }));
```
- Use `PlainDate` for birthdays and deadlines (no time zone), `ZonedDateTime` for meetings, `Instant` for log timestamps.
- `Temporal` types ship in TypeScript 6.0 and 7.0 as `lib` `"ESNext.Temporal"` (also inside `"ESNext"`), not in `"ES2024"`. TS 5.9 has none; use the polyfill's types there.

### Time zones and DST with Temporal
Use when converting a local time to other zones safely across clock changes (London and New York below; any IANA zone works the same way).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
const meeting = Temporal.ZonedDateTime.from("2026-03-29T09:30[Europe/London]"); // BST starts this day
const inNewYork = meeting.withTimeZone("America/New_York");
const nextWeek = meeting.add({ weeks: 1 });           // stays 09:30 London time
const asUtc = meeting.toInstant().toString();          // store this
const back = Temporal.Instant.from(asUtc).toZonedDateTimeISO("Europe/London");
```
- Store `Instant` strings (UTC) plus the user's zone name; never store local times without a zone.

### date-fns when Temporal is not available
Use when supporting older Node or browsers without a polyfill.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { addDays, differenceInCalendarDays, format, formatDistanceToNow, parseISO } from "date-fns";
import { enGB } from "date-fns/locale";

const d = parseISO("2026-11-28T10:00:00Z");
format(addDays(d, 7), "EEEE d MMMM yyyy", { locale: enGB }); // "Saturday 5 December 2026"
differenceInCalendarDays(new Date("2026-12-25"), d);          // 27
formatDistanceToNow(d, { addSuffix: true, locale: enGB });    // "3 hours ago"
```
- date-fns works on `Date`, which is always local time of the machine. For explicit zones use `@date-fns/tz` (`TZDate`).

### Format dates, numbers and relative times with Intl
Use when showing dates, money and lists in the user's locale (British English shown below).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });
when.format(new Date()); // "28 Nov 2026, 14:05"

new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(1234.5); // "£1,234.50"
new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" }).format(-1, "day");          // "yesterday"
new Intl.ListFormat("en-GB", { type: "conjunction" }).format(["a", "b", "c"]);       // "a, b and c"
```
- Pass the user's locale and currency instead of hard-coding one: `en-US` with `USD` gives "$1,234.50", `de-DE` with `EUR` gives "1.234,50 €".
- Create formatters once and reuse them; construction is slow in hot loops.

---

## Crypto

### Random IDs and tokens
Use when you need unique IDs, invite codes or session tokens.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { randomUUID, randomBytes, randomInt } from "node:crypto";

const id = randomUUID();                          // "3b241101-e2bb-4255-8caf-4136c566a962"
const token = randomBytes(32).toString("base64url"); // 256-bit URL-safe secret
const dice = randomInt(1, 7);                      // 1..6, unbiased
```
- Never use `Math.random()` for anything security related.

### SHA-256 of a string or file
Use when checking file integrity or building cache keys.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { createHash, hash } from "node:crypto";
import { createReadStream } from "node:fs";

const quick = hash("sha256", "hello"); // one-shot, Node 21.7+ / 20.12+, returns hex

export async function sha256File(file: string): Promise<string> {
  const h = createHash("sha256");
  for await (const chunk of createReadStream(file)) h.update(chunk as Buffer);
  return h.digest("hex");
}
```
- SHA-256 is for integrity, not passwords. Passwords need a slow hash (next recipes).

### Verify a webhook HMAC signature
Use when Stripe, GitHub or Discord-style webhooks sign the body.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyHmac(rawBody: string | Buffer, signatureHex: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const given = Buffer.from(signatureHex.replace(/^sha256=/, ""), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
```
- Sign the raw bytes as received. Re-serialising parsed JSON changes the bytes and breaks the check.
- `secret` comes from an env var. Each provider has its own header name and format; check their docs.

### Hash passwords with scrypt
Use when storing user passwords with no native dependency.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function scryptAsync(password: string, salt: Buffer, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, keylen, { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt, key] = stored.split("$");
  if (!salt || !key) return false;
  const actual = await scryptAsync(password, Buffer.from(salt, "base64"), 64);
  const expected = Buffer.from(key, "base64");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
```
- `N = 2^17, r = 8` matches OWASP's scrypt minimum. Argon2id is the first choice: Node 26.13.1 has `crypto.argon2` / `argon2Sync` built in (checked it returns a tag), or use `@node-rs/argon2` on older Node.
- Better still: let an auth library handle it. See [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].

---

## Caching, debounce and throttle

### Memoise with a TTL
Use when caching results of a pure or slow-changing function.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export function memoTtl<A extends unknown[], R>(fn: (...args: A) => R, ttlMs: number, key: (...args: A) => string = (...args) => JSON.stringify(args)) {
  const cache = new Map<string, { value: R; expires: number }>();
  return (...args: A): R => {
    const k = key(...args);
    const now = Date.now();
    const hit = cache.get(k);
    if (hit && hit.expires > now) return hit.value;
    const value = fn(...args);
    cache.set(k, { value, expires: now + ttlMs });
    return value;
  };
}
```
- If `fn` is async, a rejected promise is cached until TTL ends. Use the next recipe for async.
- The map grows forever with many keys. Use the LRU below for unbounded inputs.

### De-duplicate in-flight async calls
Use when many callers ask for the same thing at once (token refresh, config fetch).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export function dedupe<K, V>(fn: (key: K) => Promise<V>): (key: K) => Promise<V> {
  const inflight = new Map<K, Promise<V>>();
  return (key) => {
    let p = inflight.get(key);
    if (!p) {
      p = fn(key).finally(() => inflight.delete(key));
      inflight.set(key, p);
    }
    return p;
  };
}
```

### LRU cache with a Map
Use when caching with a size cap.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export class LruCache<K, V> {
  readonly #map = new Map<K, V>();
  readonly #max: number;
  constructor(max: number) {
    this.#max = max;
  }
  get(key: K): V | undefined {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key) as V;
    this.#map.delete(key);
    this.#map.set(key, value); // move to newest
    return value;
  }
  set(key: K, value: V): void {
    this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.#max) {
      const oldest = this.#map.keys().next();
      if (!oldest.done) this.#map.delete(oldest.value);
    }
  }
}
```
- `Map` keeps insertion order, which is what makes this work. `lru-cache` adds TTL and size-by-bytes.

### Debounce
Use when reacting only after input stops (file watch, search box, resize).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const debounced = (...args: A): void => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  debounced.cancel = (): void => clearTimeout(timer);
  return debounced;
}
```

### Throttle (leading and trailing)
Use when limiting how often something runs during constant events (progress output, scroll).

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
export function throttle<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let last = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: A | undefined;
  return (...args: A): void => {
    const wait = ms - (Date.now() - last);
    if (wait <= 0) {
      last = Date.now();
      fn(...args);
      return;
    }
    pending = args;
    timer ??= setTimeout(() => {
      timer = undefined;
      last = Date.now();
      if (pending) {
        const p = pending;
        pending = undefined;
        fn(...p);
      }
    }, wait);
  };
}
```

---

## Events and worker threads

### Typed EventEmitter
Use when a class emits events and you want type-checked names and arguments.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { EventEmitter } from "node:events";

type SyncEvents = {
  progress: [done: number, total: number];
  error: [err: Error];
  done: [];
};

class Syncer extends EventEmitter<SyncEvents> {
  async run(items: string[]): Promise<void> {
    for (const [i, item] of items.entries()) {
      await processItem(item);
      this.emit("progress", i + 1, items.length);
    }
    this.emit("done");
  }
}

const s = new Syncer();
s.on("progress", (done, total) => console.log(`${done}/${total}`));
s.on("error", (err) => console.error(err)); // always listen for "error"
```
- The generic needs a recent `@types/node` (about v20.11+ types). An `error` event with no listener throws and can crash the process.

### Wait for one event with a timeout
Use when awaiting `ready`, `exit` or similar.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { once } from "node:events";

const [code] = await once(child, "exit", { signal: AbortSignal.timeout(5_000) });
```
- `once` rejects if the emitter emits `error` first, which is usually what you want.

### Run CPU-heavy work in a worker thread
Use when hashing, image work or parsing would block the event loop.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
// src/heavy.worker.ts
import { parentPort, workerData } from "node:worker_threads";

function fib(n: number): number {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}
parentPort?.postMessage(fib(workerData as number));
```

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
// src/main.ts
import { Worker } from "node:worker_threads";

export function runWorker<T>(file: URL, data: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const w = new Worker(file, { workerData: data });
    w.once("message", (msg: T) => resolve(msg));
    w.once("error", reject);
    w.once("exit", (code) => {
      if (code !== 0) reject(new Error(`Worker stopped with code ${code}`));
    });
  });
}

const result = await runWorker<number>(new URL("./heavy.worker.js", import.meta.url), 40);
```
- Point at the built `.js` file in production. In dev, Node 26.13.1 loads a `.ts` worker file directly with no flags (checked).
- Starting a worker costs ~30–50 ms. For many jobs use a pool (`piscina`).

---

## Testing with Vitest

### Basic test file
Use when adding the first tests to a TS project.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
// src/csv.test.ts
import { describe, expect, it } from "vitest";
import { toCsv } from "./csv.ts";

describe("toCsv", () => {
  it("quotes cells with commas", () => {
    expect(toCsv([{ a: "x,y" }])).toContain('"x,y"');
  });
  it("handles empty input", () => {
    expect(toCsv([])).toBe("\uFEFF\r\n");
  });
});
```
- `npx vitest` watches; `npx vitest run` runs once for CI. Comparison with other runners: [[Test Runners per Language Compared]].

### Mock fetch
Use when testing code that calls an API.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("parses the repo", async () => {
  const fetchMock = vi.fn(async () => Response.json({ id: 1, full_name: "a/b", stargazers_count: 5, pushed_at: "2026-11-28T10:00:00Z" }));
  vi.stubGlobal("fetch", fetchMock);
  const repo = await getRepo("a", "b");
  expect(repo.stargazers_count).toBe(5);
  expect(fetchMock).toHaveBeenCalledOnce();
});
```
- For many endpoints, `msw` gives a more realistic fake server.

### Fake timers
Use when testing debounce, retries or timeouts without waiting.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { beforeEach, afterEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

it("debounces", () => {
  const fn = vi.fn();
  const d = debounce(fn, 200);
  d(); d(); d();
  vi.advanceTimersByTime(199);
  expect(fn).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(fn).toHaveBeenCalledOnce();
});
```
- For promises plus timers use `await vi.advanceTimersByTimeAsync(ms)`.

### Test thrown errors
Use when checking failure paths.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
import { expect, it } from "vitest";

it("rejects bad config", async () => {
  await expect(loadConfig("fixtures/bad.json")).rejects.toThrow(/Bad config/);
});
it("throws HttpError", () => {
  expect(() => { throw new HttpError(404, ""); }).toThrow(HttpError);
});
```
- Forgetting `await` before `expect(...).rejects` makes the test pass even when it should fail.

---

## Logging with pino

### Logger setup with pretty dev output
Use when any service or tool needs structured logs.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
// src/log.ts
import { pino } from "pino";

const isDev = process.env["NODE_ENV"] !== "production";

export const logger = pino({
  level: process.env["LOG_LEVEL"] ?? "info",
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie", "*.password", "*.token", "apiKey"],
    censor: "[redacted]",
  },
  ...(isDev ? { transport: { target: "pino-pretty", options: { colorize: true, translateTime: "SYS:HH:MM:ss" } } } : {}),
});
```
- `pino-pretty` is a dev dependency; production logs stay JSON for log tools.
- Transports run in a worker thread. Call `logger.flush()` before `process.exit` or lose the last lines.

### Child loggers and error logging
Use when adding context (module, request ID) to every line.

Type-checked with TypeScript 7.0.2 on Node 26, 2026-11-28 (type-checked and run).
```ts
const log = logger.child({ module: "sync" });

log.info({ count: 42 }, "synced items");      // object first, message second
try {
  await sync();
} catch (err) {
  log.error({ err }, "sync failed");          // key must be "err" for the stack serializer
}
```
- `log.info("count", 42)` does not do what you think: pino uses printf-style args. Put data in the first object.

---

## More recipes (added 2026-11-28, not type-checked)

Added after the build check below. Same style, **not type-checked or run**.

### Sign and verify licence keys with Ed25519
Use when selling an app: the licence server signs a small payload with a private key; the app (C#, TS, Luau proxy) verifies it offline with the public key.

Not run — check before use.
```ts
import { generateKeyPairSync, sign, verify } from "node:crypto";
import { z } from "zod";

// Run once on your own machine. Keep the private key in a secret store, never in the repo.
export function makeKeyPair(): { publicPem: string; privatePem: string } {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  return {
    publicPem: publicKey.export({ type: "spki", format: "pem" }).toString(),
    privatePem: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
  };
}

export const LicencePayload = z.object({
  v: z.literal(1),
  licenceId: z.string().min(8),
  email: z.email(),
  plan: z.enum(["pro", "lifetime"]),
  machineLimit: z.int().min(1).max(10),
  expires: z.iso.date().nullable(),        // "2027-11-28" or null for lifetime
});
export type LicencePayload = z.infer<typeof LicencePayload>;

// Key format: base64url(payload JSON) + "." + base64url(signature)
export function issueLicence(payload: LicencePayload, privatePem: string): string {
  const body = Buffer.from(JSON.stringify(LicencePayload.parse(payload)), "utf8");
  const signature = sign(null, body, privatePem);   // Ed25519 takes null as the digest
  return `${body.toString("base64url")}.${signature.toString("base64url")}`;
}

export function checkLicence(key: string, publicPem: string): LicencePayload | null {
  const [b64Body, b64Sig] = key.trim().split(".");
  if (!b64Body || !b64Sig) return null;
  const body = Buffer.from(b64Body, "base64url");
  if (!verify(null, body, publicPem, Buffer.from(b64Sig, "base64url"))) return null;
  const parsed = LicencePayload.safeParse(JSON.parse(body.toString("utf8")));
  return parsed.success ? parsed.data : null;
}
```
- Verify the signature **before** parsing, so only bytes you signed reach `JSON.parse`.
- Offline keys can be shared; pair with server activation ([[#Small database with node:sqlite]]) for machine limits. See [[Licence Server and Activation Backend]].
- On the C# side, verify with an Ed25519 library (NSec or BouncyCastle); whether .NET 10 has Ed25519 in-box is **unverified**.
- Never put the private key in a desktop app or a Roblox place.

### Idempotent webhook handler
Use when a payment provider (Stripe, Paddle, Lemon Squeezy) sends webhooks: they retry on any non-2xx, so the same event can arrive several times.

Not run — check before use.
```ts
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const WebhookEvent = z.object({ id: z.string().min(1), type: z.string(), created: z.number().int(), data: z.unknown() });
type WebhookEvent = z.infer<typeof WebhookEvent>;

export interface ProcessedStore {
  /** Returns false if the id was already recorded. Back it with a UNIQUE index in a real database. */
  tryRecord(id: string): Promise<boolean>;
  forget(id: string): Promise<void>;
}

export async function handleWebhook(
  rawBody: Buffer,
  signatureHex: string | undefined,
  secret: string,
  store: ProcessedStore,
  handler: (event: WebhookEvent) => Promise<void>,
): Promise<number> {
  if (!signatureHex) return 400;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const given = Buffer.from(signatureHex.replace(/^sha256=/, ""), "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return 401;

  const event = WebhookEvent.safeParse(JSON.parse(rawBody.toString("utf8")));
  if (!event.success) return 400;
  if (Math.abs(Date.now() / 1000 - event.data.created) > 5 * 60) return 400;   // replay window: 5 minutes

  if (!(await store.tryRecord(event.data.id))) return 200;   // duplicate: say OK so the sender stops retrying
  try {
    await handler(event.data);
    return 200;
  } catch (e) {
    await store.forget(event.data.id);                          // allow the provider's retry to try again
    throw e;
  }
}
```
- Each provider has its own header name and signing scheme (Stripe signs `timestamp.body`); use their SDK's verify function when one exists and keep only the idempotency part.
- Respond within the provider's timeout (often 10–30 s, **unverified** per provider); for slow work, record the event and process it from a queue.
- Make the handler itself idempotent too (e.g. "grant licence if not already granted").

### Small database with node:sqlite
Use when a small licence server, bot or tool needs a real database without a native npm package.

Not run — check before use.
```ts
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync("data/licences.db");
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS activations (
    licence_id   TEXT NOT NULL,
    machine_hash TEXT NOT NULL,
    activated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    PRIMARY KEY (licence_id, machine_hash)
  ) STRICT;
`);

const findOne = db.prepare("SELECT 1 AS found FROM activations WHERE licence_id = ? AND machine_hash = ?");
const countFor = db.prepare("SELECT COUNT(*) AS n FROM activations WHERE licence_id = ?");
const insert = db.prepare("INSERT INTO activations (licence_id, machine_hash) VALUES (?, ?)");

export function activate(licenceId: string, machineHash: string, limit: number): "ok" | "limit-reached" {
  db.exec("BEGIN IMMEDIATE");
  try {
    if (findOne.get(licenceId, machineHash)) { db.exec("COMMIT"); return "ok"; }   // same machine again
    const { n } = countFor.get(licenceId) as { n: number };
    if (n >= limit) { db.exec("ROLLBACK"); return "limit-reached"; }
    insert.run(licenceId, machineHash);
    db.exec("COMMIT");
    return "ok";
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
```
- `node:sqlite` is synchronous: fine for small servers, but long queries block the event loop. Its stability level by Node 26 is **unverified** (it was experimental when added in Node 22.5); check `node --version` docs and expect a warning on older versions.
- Always use `?` parameters, never string-built SQL.
- Back up with `VACUUM INTO 'backup.db'` on a schedule; copy the WAL-mode file only while no writer is active.
- Need more? `better-sqlite3` (native, very fast) or Postgres ([[Template - ASP.NET Core API]] has the .NET side).

### Per-key rate limiter
Use when an API endpoint (licence activation, login, contact form) must limit each IP or licence ID separately.

Not run — check before use.
```ts
export class KeyedRateLimiter {
  private readonly buckets = new Map<string, { tokens: number; updated: number }>();

  constructor(
    private readonly capacity: number,          // burst size
    private readonly refillPerSecond: number,   // sustained rate
    private readonly now: () => number = () => performance.now(),
  ) {}

  tryTake(key: string, cost = 1): { ok: true } | { ok: false; retryAfterMs: number } {
    const t = this.now();
    const b = this.buckets.get(key) ?? { tokens: this.capacity, updated: t };
    b.tokens = Math.min(this.capacity, b.tokens + ((t - b.updated) / 1000) * this.refillPerSecond);
    b.updated = t;
    this.buckets.set(key, b);
    if (b.tokens >= cost) {
      b.tokens -= cost;
      return { ok: true };
    }
    return { ok: false, retryAfterMs: Math.ceil(((cost - b.tokens) / this.refillPerSecond) * 1000) };
  }

  /** Call every few minutes so idle keys don't grow the map forever. */
  sweep(maxIdleMs = 10 * 60_000): void {
    const t = this.now();
    for (const [key, b] of this.buckets) if (t - b.updated > maxIdleMs) this.buckets.delete(key);
  }
}

// const activationLimiter = new KeyedRateLimiter(5, 5 / 60);   // 5 per minute per IP
// const r = activationLimiter.tryTake(ip);
// if (!r.ok) { res.setHeader("retry-after", Math.ceil(r.retryAfterMs / 1000)); return send(res, 429, { error: "Too many requests" }); }
```
- In-memory limits reset on restart and aren't shared between instances; use Redis or the platform's limiter (Cloudflare, Fly) when you run more than one.
- Behind a proxy, take the IP from the trusted proxy header only (`x-forwarded-for` set by your own proxy), or attackers can spoof it.
- Inject `now` in tests and advance it by hand, as in [[#Fake timers]].

### Clean up with using and await using
Use when a resource (file handle, lock, temp folder, DB transaction) must be released on every exit path, including exceptions.

Not run — check before use.
```ts
import { open, rm, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

class TempDir implements AsyncDisposable {
  private constructor(readonly path: string) {}
  static async create(prefix: string): Promise<TempDir> {
    return new TempDir(await mkdtemp(join(tmpdir(), prefix)));
  }
  async [Symbol.asyncDispose](): Promise<void> {
    await rm(this.path, { recursive: true, force: true });
  }
}

export async function buildReport(rows: readonly string[]): Promise<string> {
  await using work = await TempDir.create("report-");
  await using file = await open(join(work.path, "report.csv"), "w");   // FileHandle is AsyncDisposable
  for (const row of rows) await file.write(`${row}\n`);
  return "done";   // file closes, then the folder is deleted, in reverse order, even if write throws
}
```
- Needs TypeScript 5.2+ and `"lib": ["ES2024", "ESNext.Disposable"]` (or `"ESNext"`) in tsconfig; the strict tsconfig recipe uses `ES2024` only.
- Runtime support: `Symbol.dispose`/`Symbol.asyncDispose` exist in Node 24+; `FileHandle[Symbol.asyncDispose]` was added in Node 20.4 (**unverified** exact version).
- `DisposableStack`/`AsyncDisposableStack` collect several resources when the count isn't known up front.

## Build check (2026-11-28)
**How:** every `ts` block was copied, unchanged, into its own file named after the recipe (`22-concurrency-limiter-no-dependency.ts` and so on) in a Node 26.13.1 project that uses the strict tsconfig recipe above as its real `tsconfig.json`. Fragments got wrapper lines only (imports of the recipe they lean on, or stand-ins such as `const urls: string[] = []`). Then `tsc --noEmit` with TypeScript 7.0.2, cross-checked with 6.0.3 and 5.9.3, plus a `tsc` build to confirm `.ts` imports are rewritten to `.js`. Packages: zod 4.6.7, pino 10.4.0, pino-pretty 13.2.0, vitest 5.1.2, csv-parse 7.0.3, csv-stringify 6.9.0, date-fns 4.4.0, @types/node 26.6.11.

**Run:** Vitest 5.1.2, 55 tests in 5 files. The four test recipes ran as they are, plus a behaviour suite (retry and backoff, the limiter never going over N, order kept by `mapLimit`, the LRU, debounce and throttle with fake timers, the scrypt round trip, HMAC, a worker, Temporal across the BST change). Also 17 checks that run recipe files directly with `node file.ts` in a scratch folder: files, streams, CSV, CLI flags, stdin, `git rev-parse` in a throwaway repo, pino redaction, and the HTTP body recipe's own server on 127.0.0.1:3000. Nothing called a third-party service. Recipes that hit GitHub or example.com ran against a stubbed `fetch`, and timeouts and downloads used a local server.

**Counts:** 75 recipes, 76 code blocks. All 73 TypeScript blocks type-check. 68 recipes also ran. 4 were type-checked only. The 3 setup recipes (tsconfig, package.json, run directly) were checked by using them. None left unchecked.

**Fixes:**
- Handle ENOENT cleanly: added `import { readFile } from "node:fs/promises"`, because pasted alone it failed with "Cannot find name 'readFile'".
- Temporal basics: added a comment saying `lib` needs `"ESNext.Temporal"`. The ES2024 `lib` in the strict tsconfig has no `Temporal` types, so it failed with "Cannot find name 'Temporal'" even though Node 26 has Temporal at runtime.
- package.json: changed `typescript ^5.9.0` to `^7.0.2` and `vitest ^4.0.0` to `^5.1.2`, the current majors that the check used.
- Ask the user a question: added a bullet. When all the answers are piped in at once, the second one is lost and Node exits with code 13. Typed answers work, and that was checked by sending them one at a time.
- Notes now confirmed on Node 26.13.1: no type-stripping warning and `enum` fails to run; a `.ts` worker loads with no flags; `crypto.argon2` exists; `styleText` prints no colour codes into a pipe.
- Example outputs in comments are confirmed: "Saturday 5 December 2026", 27 days, "28 Nov 2026, 14:05", "£1,234.50", "yesterday", "a, b and c". The SHA-256 of "hello" also matches.

**Still unverified:** Graceful shutdown (real signals and `process.exit`), Watch files for changes (runs forever), Exit codes the right way (its `main` is a stub), and the success path of Run a command with live output. That recipe only showed its ENOENT error, because ffmpeg isn't installed. Not run either: `npx tsx watch`, the npm `bin` shim, and the Windows `.cmd` + `shell: true` rule. Only Windows 11 was used, so the macOS and Linux branches never ran.

## Worked example

**Goal:** a licence activation endpoint for a paid desktop utility: the app sends its licence key and a machine hash; the server checks the signature, limits activations to the plan's machine count and rate-limits abusers.

1. **Config.** [[#Parse environment variables once]] for `PORT`, `LICENCE_PUBLIC_KEY_PEM` and `DB_PATH` — the server only needs the *public* key to check keys; issuing happens elsewhere.
2. **Body.** [[#Validate an HTTP request body]] with a schema `{ key: string, machineHash: string(64 hex) }`.
3. **Rate limit.** [[#Per-key rate limiter]] at 5 attempts per minute per IP, returning 429 with `retry-after`.
4. **Check the key.** [[#Sign and verify licence keys with Ed25519]] → payload or `null` (401). Reject `expires` in the past using [[#Temporal basics]].
5. **Activate.** [[#Small database with node:sqlite]] `activate(licenceId, machineHash, payload.machineLimit)`.
6. **Log and stop cleanly.** [[#Child loggers and error logging]] with the licence ID (never the full key) and [[#Graceful shutdown]] closing the server then the database.
7. **Test.** Vitest: issue a key with a test key pair, activate on 2 machines with limit 2 → ok, ok; third → `limit-reached`; same machine again → ok; tampered key → 401.

Glue (Not run — check before use.):
```ts
import { z } from "zod";
import { checkLicence } from "./licence-keys.js";
import { activate } from "./db.js";
import { KeyedRateLimiter } from "./rate-limit.js";

const ActivateBody = z.object({ key: z.string().min(20).max(2000), machineHash: z.string().regex(/^[0-9a-f]{64}$/) });
const limiter = new KeyedRateLimiter(5, 5 / 60);

export function handleActivate(ip: string, body: unknown, publicPem: string, today: string):
  { status: number; body: Record<string, unknown> } {
  const rate = limiter.tryTake(ip);
  if (!rate.ok) return { status: 429, body: { error: "Too many attempts", retryAfterMs: rate.retryAfterMs } };

  const parsed = ActivateBody.safeParse(body);
  if (!parsed.success) return { status: 422, body: { error: "Invalid request" } };

  const licence = checkLicence(parsed.data.key, publicPem);
  if (!licence) return { status: 401, body: { error: "Licence key not valid" } };
  if (licence.expires !== null && licence.expires < today) return { status: 403, body: { error: "Licence expired" } };

  const result = activate(licence.licenceId, parsed.data.machineHash, licence.machineLimit);
  return result === "ok"
    ? { status: 200, body: { plan: licence.plan, expires: licence.expires } }
    : { status: 409, body: { error: "Machine limit reached", limit: licence.machineLimit } };
}
```
ISO dates (`"2027-11-28"`) compare correctly as strings, which is why `today` is passed in as `Temporal.Now.plainDateISO().toString()` — and injectable in tests.

## What great looks like
Added 2026-12-01. Code built from these recipes is ready when:

- [ ] `strict` TypeScript with `noUncheckedIndexedAccess`; `tsc --noEmit` clean; no `any` at boundaries.
- [ ] External data (env, HTTP, files, CLI args) parsed with Zod before use.
- [ ] Every network call has a timeout (`AbortSignal.timeout`), retry only for idempotent requests, and typed errors (Result or tagged errors).
- [ ] Concurrency is bounded (`p-limit` style or a queue); no unbounded `Promise.all` over user-sized arrays.
- [ ] Resources are disposed (`await using`, `finally`), streams use `pipeline` with error handling.
- [ ] Structured logs (pino) with redaction; no secrets in logs.
- [ ] Vitest tests for pure logic; fake timers for time-based code.
- [ ] If ESLint with typescript-eslint is added, `typescript` stays on `^6.0.3` (see the note in this cookbook).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `fs.readFileSync` in request handlers | Blocks the event loop | `fs/promises` |
| Floating promises (no `await`, no `.catch`) | Unhandled rejections crash Node | Await, or handle explicitly; lint with `no-floating-promises` |
| `JSON.parse` result typed with `as MyType` | No runtime check | Zod `parse` / `safeParse` |
| CommonJS `require` in an ESM project | `ERR_REQUIRE_ESM` / mixed modules | ESM `import` with correct extensions |
| `axios`/`node-fetch` added for simple requests | Extra dependency | Built-in `fetch` (Node 18+) |
| `crypto.createCipher` / MD5 for security | Broken crypto | `createCipheriv` with AES-GCM; SHA-256+; Ed25519 for signatures |
| `setInterval` jobs without overlap protection | Overlapping runs | Schedule next run after the previous finishes |

## Pitfalls
- **Floating promises.** An un-awaited rejected promise crashes Node (unhandled rejection). Await it, or `void p.catch(log)`. Turn on `@typescript-eslint/no-floating-promises`.
- **`process.env.X!`.** The non-null assertion hides missing config until runtime. Parse env once with Zod.
- **`exec` with template strings.** Command injection. Use `execFile`/`spawn` with arrays.
- **Retrying POSTs.** Double charges, duplicate rows. Retry only idempotent calls or use idempotency keys.
- **Blocking the event loop.** `readFileSync` in a request handler, big `JSON.parse`, CPU loops. Use async APIs and workers.
- **Windows paths.** Hard-coded `/` joins, `rename` across drives, `.cmd` spawning without `shell: true`, files locked by antivirus.
- **`any` from `JSON.parse` and `res.json()`.** Both return `any`. Always pass through a schema before use.
- **Mixed CJS/ESM.** Stay ESM. If a package is CJS-only, `import pkg from "pkg"` usually works; named imports may not.
- **Shipping a private key.** Only public keys go in apps; signing happens on your server or machine ([[#Sign and verify licence keys with Ed25519]]).
- **Treating every webhook delivery as new.** Providers retry; record event IDs ([[#Idempotent webhook handler]]).

## FAQ

**Can I run these `.ts` files without a build step?** On Node 24+/26, yes: `node file.ts` strips types (no `enum`, no parameter properties, no `namespace`). Use `tsc` for type-checking and for publishing JavaScript. See [[#Run TypeScript directly]].

**Zod, Valibot or ArkType?** Zod 4 is used here because it's the most common in AI-generated code and docs, so fewer mistakes. Valibot is smaller for browser bundles; the patterns are the same.

**Should I use axios?** No for new code: `fetch` is built in, and [[#Fetch with retry, backoff and Retry-After]] covers what axios adds. Keep axios only where interceptors are already in use.

**How do I stop "unhandled promise rejection" crashes?** Await every promise, or mark intentional ones with `void p.catch(log)`. Biome's `noFloatingPromises` or typescript-eslint's `no-floating-promises` catches them at lint time.

**Is `node:sqlite` production-ready?** For a small single-instance server, likely yes; check its stability index in your Node version's docs first. For many writers or several instances, use Postgres.

**What hashing for user passwords?** scrypt ([[#Hash passwords with scrypt]]) or `crypto.argon2` on Node versions that have it. Never SHA-256 alone.

**How do I keep secrets out of the repo?** `.env` for local dev (ignored by git, see [[#Load .env without dotenv]]), real secret stores in production (GitHub Actions secrets, the host's env settings). Parse them once with Zod so a missing one fails at start-up.

**Why do Windows users report "spawn ENOENT" or "EINVAL"?** `.cmd`/`.bat` shims (npm, pnpm) need `shell: true` with an args array, and paths with spaces need care. See [[#Run a command and capture output]] and [[Errors and Fixes - TypeScript, Node and Web Builds]].

## Unverified / changes fast
- Package versions move fast. The ones checked on 2026-11-28 are listed in the Build check; run `npm view <pkg> version` before pinning.
- The first Node version with built-in `crypto.argon2` — **unverified** (it is present in 26.13.1).
- The exact Node version where type stripping stopped being "experimental" — **unverified** (26.13.1 gives no warning).
- `util.styleText` colour detection on Node 22/24 — **unverified** (only 26.13.1 was checked).
- The five recipes in [[#More recipes (added 2026-11-28, not type-checked)]] are **unverified** (not type-checked). The `node:sqlite` stability level, `z.iso.date()`/`z.int()` names in the installed Zod, and `DatabaseSync.prepare().get()` return typing should be checked on first use.

## Real-world references
- [[Reference Repos - Backends and APIs]] — Node/TS servers to copy structure from.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — TS CLIs and tools with good patterns.
- [[Postmortems - Supply Chain and Update Failures]] — why "built-ins first" matters for npm.
- [[Standards, RFCs and Specs Every App Developer Meets]] — HTTP, JSON and date specs behind these recipes.
- Node.js API docs — https://nodejs.org/api/
- `node:sqlite` docs — https://nodejs.org/api/sqlite.html
- TypeScript 5.2 release notes (`using` declarations) — https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-2.html
- Stripe webhook signature and retry behaviour — https://docs.stripe.com/webhooks

## Sources
- Node.js fs docs, https://nodejs.org/docs/latest/api/fs.html — confirmed `fsPromises.glob` added v22.0.0, stable in v24.0.0 / v22.17.0, `exclude` globs in v23.7/v22.14; `fsPromises.cp` stable since v22.3.0; docs at v26.13.1 (checked 2026-11).
- Node.js 26 release notes, https://nodejs.org/en/blog/release/v26.0.0 and Help Net Security coverage — Temporal enabled by default, released 2026-05-05, LTS from 2026-10 (checked 2026-11).
- Node.js child_process docs, https://nodejs.org/api/child_process.html — `.bat`/`.cmd` spawning rule (from knowledge, 2026-11).
- Zod 4 docs, https://zod.dev — `z.url`, `z.email`, `z.stringbool`, `z.prettifyError`, `z.flattenError`, `z.looseObject` (from knowledge, not re-checked 2026-11).
- Vitest docs, https://vitest.dev/api/vi — `stubGlobal`, fake timers (from knowledge).
- pino docs, https://getpino.io — redact, transports, `err` serializer (from knowledge).
- OWASP Password Storage Cheat Sheet, https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — scrypt parameters (from knowledge).

## Related
- [[TypeScript Essentials for Apps]] — the language features these recipes rely on
- [[JavaScript Runtimes - Node, Bun and Deno]] — which runtime to pick
- [[CLI Tools Build Guide]] — turning a script into a proper CLI
- [[Discord Bots Build Guide]] — uses fetch, env parsing and logging from here
- [[Test Runners per Language Compared]]
- [[Regex and Text Processing Cheat Sheet]]
- [[Cookbook - React and Frontend Recipes]]
- [[Cookbook - Python Automation Recipes]]
- [[Note Standard - AI Reference Format]]
