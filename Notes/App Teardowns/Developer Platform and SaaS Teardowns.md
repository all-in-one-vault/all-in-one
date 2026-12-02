---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, teardown, developer-experience, saas, api]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of developer platforms and dev-facing SaaS loved for their developer experience (Stripe, Vercel, Supabase, GitHub, Tailwind CSS and shadcn/ui, Postman vs Bruno, Resend, Clerk) with 2026 free-tier limits and prices, time-to-first-success, docs and CLI patterns, pricing traps, a DX quality bar, recipes for an API key page, idempotent webhooks and a copy-paste quickstart, applied to a Roblox Open Cloud tool and a Discord bot API."
use-when: ["building an API, SDK, CLI or developer tool that other developers will adopt", "designing docs, quickstarts, API keys or a dashboard for developers", "choosing a free tier and usage pricing for a dev product", "picking hosting, database or auth for a solo SaaS and wanting to know the traps", "making a bot, plugin or game API that third parties integrate with"]
stack: [typescript, nextjs, postgres, rest, cli, stripe, vercel, supabase]
level: intermediate
---

# Developer Platform and SaaS Teardowns

> [!summary] TL;DR
> - **Developer products win on time-to-first-success (TTFS).** Stripe's test-mode charge, Vercel's "import repo → live URL", Supabase's "new project → table → auto API" all deliver a working result in minutes. Measure TTFS and design the first page of docs around it.
> - **Docs are the UI.** Copy-paste code with the user's own test keys filled in (Stripe), language tabs, a working quickstart per framework, and errors that link to the fix.
> - **Free tiers grow adoption but carry traps:** Vercel Hobby is non-commercial only; Supabase Free pauses projects after a week of low activity and allows 2 active projects; usage bills surprise people. Publish limits and offer spend caps.
> - **Prices checked 2026-12-01:** Vercel Pro **$20/month** with a $20 usage credit; Supabase Pro **from $25/month**, Team from **$599/month**; Figma-style seat pricing is the norm for collaboration tools.
> - **Open source plus a hosted service** (Supabase, Bruno vs Postman, shadcn/ui's copy-into-your-repo model) earns trust and community; the business is hosting, scale and team features.
> - Steal for your own APIs (bot APIs, game APIs, plugin SDKs): test keys, idempotency keys, signed webhooks with retries, a CLI that logs in with a browser, and a changelog.

## Use this note when

- You are building something other developers will integrate: a public API, an SDK, a bot API, a Roblox Open Cloud tool, a plugin platform, a CLI.
- You are designing docs, onboarding, dashboards, API keys or pricing for a developer audience.
- You are choosing platforms for a solo SaaS and want to know where the limits and traps are.
- **Read instead:** API design principles → [[Designing APIs and SDKs]]; billing mechanics → [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]]; a full SaaS template → [[Template - Next.js SaaS App]]; CLI build → [[CLI Tools Build Guide]]; architecture case studies → [[Architecture Case Studies - Web, Backend and SaaS]]; AI developer tools (Cursor, Copilot, Claude Code) → [[AI App Teardowns]]; Linear → [[Productivity and Launcher Teardowns]].

**Block order:** What it is · Who uses it · Business model & price · First-success path · Hook features (with psychology) · Docs/CLI/dashboard · What users complain about · What to steal · What to avoid. Marks: (v) official page checked 2026-12-01, (3p) third-party, (gk) general knowledge, **unverified**.

---

## Comparison table

| Product | Job | Free tier (2026-12) | Paid entry | TTFS path | Top DX hook | Common complaint |
|---|---|---|---|---|---|---|
| Stripe | Payments | No monthly fee; per-transaction pricing (gk) | Per transaction | Test-mode payment in minutes | Docs with your test keys inline; test cards; CLI webhooks | Complexity at scale; disputes/holds |
| Vercel | Frontend hosting | Hobby free, **non-commercial only** (v) | Pro **$20/mo** + $20 credit (v) | Import Git repo → live URL | Preview deployment per PR | Usage bills; Hobby limits |
| Supabase | Postgres + auth + storage | 2 active projects, 500 MB DB, 50k MAU, 1 GB storage, 5 GB egress; **paused after 1 week inactive** (v) | Pro **from $25/mo**; Team from $599/mo (v) | New project → table → REST/JS client | It's just Postgres; open source | Free-project pausing; RLS learning curve |
| GitHub | Code hosting + CI | Generous free (gk) | Per seat (gk) | Create repo → push → Actions | Actions marketplace; PR flow | Actions minutes; outages (gk) |
| Tailwind CSS + shadcn/ui | Styling + components | Free, open source | Tailwind Plus paid templates (gk) | Copy a component into your repo | You own the code | Class soup; upgrade churn |
| Postman vs Bruno | API clients | Postman free with limits; Bruno open source (gk) | Postman per seat (gk) | Paste a request → send | Bruno: collections as files in Git | Postman: cloud-only push (gk) |
| Resend | Transactional email | Free tier (gk, limits **unverified**) | Usage tiers (gk) | Domain verify → send in one call | React Email templates | Deliverability setup (DNS) |
| Clerk | Auth | Free tier by MAU (gk, **unverified**) | Usage + features (gk) | Drop-in `<SignIn />` | Prebuilt UI components | Vendor lock-in; pricing at scale |

---

## Stripe

**What it is.** Payments infrastructure: card payments, subscriptions (Billing), invoicing, Connect for marketplaces, tax, fraud tools (gk).

**Who uses it.** From solo developers to large companies; the default choice for web SaaS in the UK, EU and US (gk).

**Business model.** Per-transaction fees plus paid products (Billing, Tax, Radar extras); no monthly fee for core payments (gk; check stripe.com/pricing per country — fees differ for UK, EU and US cards).

**First-success path.** Sign up → test mode is on by default → docs show code with **your test API key already filled in** when signed in → run a checkout with test card `4242 4242 4242 4242` → see the payment in the dashboard.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Test mode as a full parallel world | Safe experimentation | Safety; competence |
| Docs with personalised keys and language tabs | Copy, paste, works | Reduced effort |
| Stripe CLI `stripe listen --forward-to` for local webhooks | Removes the hardest local-dev step | Relief |
| Idempotency keys on POST requests | Safe retries; no double charges | Trust |
| Request logs in the dashboard with full bodies | Debug without guessing | Control |
| Hosted Checkout and Customer Portal | Ship billing without building UI | Effort reduction |
| API versioning pinned per account | Upgrades never break you silently | Trust |

**Docs/CLI/dashboard.** Three-column docs (explanation, code, response), interactive quickstarts per framework, a dashboard "Developers" area with keys, webhooks, logs and events.

**What users complain about (gk).** Account reviews and payout holds for new or risky businesses; complexity of Billing for usage pricing; fees vs alternatives.

**What to steal.**
- **Test and live keys** with clear prefixes (`sk_test_`, `sk_live_` pattern) so leaks and mix-ups are obvious. **S**.
- **Personalised docs** (inject the signed-in user's test key into snippets). **M**.
- **Idempotency keys** on all mutating endpoints. **M**. Recipe below.
- **Request log viewer** in your dashboard. **M**.
- **Pinned API versions** per account. **M–L**.

**What to avoid.** Opaque account holds — if your platform can restrict users, explain why and what to do.

---

## Vercel

**What it is.** Frontend cloud: Git-connected deploys, preview URLs per branch/PR, serverless and edge functions, Next.js stewardship (gk).

**Business model & price (v, checked 2026-12-01).** Hobby is free and restricted to **non-commercial, personal use**; exceeding Hobby limits generally means waiting until the 30-day window resets. Pro is **$20/month** and includes a **$20 usage credit** across resources. Examples from the docs: Hobby includes 100 GB/month data transfer; Pro includes 1 TB/month. Check the full limits table — it changes.

**First-success path.** "Import Git repository" → framework auto-detected → deploy → live URL in about a minute (gk).

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Preview deployment per PR, with a comment link | Review real UI, not screenshots | Social proof; collaboration |
| Zero-config framework detection | No YAML | Reduced effort |
| Instant rollback to any deployment | Fear of deploying drops | Safety |
| Templates gallery | Start from working code | Endowed progress |
| v0 / AI tooling integration (gk) | Generate UI and deploy | Novelty |

**What users complain about (gk).** Surprise bills from bandwidth or function usage, especially on viral spikes; Hobby's commercial-use restriction; lock-in to platform features.

**What to steal.**
- **Preview links per change** (for any product that renders something: themes, bots' dashboards, Roblox place versions via screenshots). **M**.
- **Instant rollback** button. **M**.
- **Spend controls**: let users set a hard cap and alerts. **M**. (Vercel added spend management features; check current docs.)

**What to avoid.** A free tier whose licence (non-commercial) users discover only when they start earning; say it on the signup page.

---

## Supabase

**What it is.** Open-source backend platform on Postgres: database, auto-generated REST and GraphQL, auth, storage, edge functions, realtime (gk).

**Business model & price (v, checked 2026-12-01).** Free: **2 active projects**, **500 MB** database, **50,000 MAU**, **5 GB** egress, **1 GB** file storage, and projects are **paused after 1 week of inactivity** (restorable; the docs mention a restore window). Pro: **from $25/month**, 8 GB database per project included, 100,000 MAU, 250 GB egress, 100 GB storage, never paused; extra projects from $10/month. Team: **from $599/month**.

**First-success path.** New project → table editor → insert rows → copy the JS client snippet → query from the browser in minutes.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| "It's just Postgres" | No lock-in fear; SQL skills transfer | Trust; autonomy |
| Open source + self-hostable | Exit option | Trust |
| Auto APIs from the schema | Instant backend | Reduced effort |
| Row Level Security (RLS) | Secure-by-design for client access | Competence (once learned) |
| Launch Weeks (themed release weeks) | Marketing rhythm and excitement | Novelty; community |

**What users complain about.** Free-project pausing (so common that keep-alive scripts and extensions exist, 3p); RLS mistakes exposing data when disabled (gk); egress costs at scale.

**What to steal.**
- **Exit option as a trust feature**: open formats, self-host path, export. **M–L**.
- **Launch weeks**: batch announcements into one themed week. **S** (marketing).
- **Secure defaults with loud warnings**: the dashboard warns about tables without RLS (gk). **S–M**.

**What to avoid.** Pausing without clear, repeated warning; if you pause free resources, email first and make restore one click.

---

## GitHub

**What it is.** Git hosting, pull requests, issues, Actions CI/CD, Packages, Codespaces, Copilot (gk).

**Hook features (gk).** The pull request as the unit of collaboration; Actions marketplace (reusable steps); README rendering; stars as social proof; contribution graph (a habit loop); Dependabot.

**What to steal.**
- **A marketplace of reusable steps/plugins** with versioned references (`uses: org/action@v4`) — the plugin-ecosystem pattern ([[Plugin and Extension Architectures]]). **L**.
- **Stars-like lightweight social proof** for community content (scripts, themes, bot templates). **S**.
- **Bot-friendly APIs and webhooks**: GitHub Apps with fine-grained permissions are a good model for Discord-bot-like permission scopes. **M**.

**What to avoid.** The contribution graph can push unhealthy "green square" streaks (gk); if you add activity graphs, avoid streak pressure ([[Habit and Streak Design]]).

---

## Tailwind CSS and shadcn/ui

**What they are.** Tailwind: utility-first CSS framework (v4 released in 2025, gk). shadcn/ui: a collection of React components you **copy into your project** via a CLI rather than install as a dependency (gk).

**Business model.** Tailwind is open source; the company sells premium templates and UI kits (Tailwind Plus, gk). shadcn/ui is free; the creator works at Vercel (gk).

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Copy-into-repo components (shadcn) | You own and edit the code; no version lock | Autonomy; IKEA effect |
| CLI `add button` | Fast, scoped adoption | Reduced effort |
| Design tokens as CSS variables / theme | Easy re-theming | Ownership |
| Docs show the rendered component and the code side by side | Instant understanding | Clarity |

**What to steal.** For any SDK or template kit: **a CLI that scaffolds code into the user's repo** (they own it) instead of opaque packages, when customisation matters. See [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]. **M**.

**What to avoid.** Breaking class names or config formats between major versions without codemods; Tailwind v3 → v4 migration needed effort (gk).

---

## Postman vs Bruno

**What they are.** API clients for sending HTTP requests and organising collections. Postman is the incumbent with cloud workspaces; Bruno is open source and stores collections as plain files in your repo (gk).

**The story (gk).** Postman pushed users towards cloud accounts and removed or limited the offline Scratch Pad (2023), which pushed many developers to Bruno, Insomnia alternatives and Hoppscotch. Lesson: **forcing accounts on a tool people used offline creates an opening for competitors**.

**What to steal.** **Files in Git as the storage format** for anything developers configure (bot command configs, game data tables, API collections). Diffable, reviewable, no lock-in. **M**.

**What to avoid.** Moving free local features behind sign-in.

---

## Resend

**What it is.** Transactional email API built around developer experience, with React Email for templates (gk).

**Hook features (gk).** Send an email in one API call; a clear domain-verification screen that shows each DNS record (SPF, DKIM, DMARC) with copy buttons and live status; React-based templates; logs per email.

**What to steal.** **DNS/config verification UI with live checks** — for any product that needs setup outside your app (custom domains, Discord bot permissions, Roblox API keys), show each requirement with a status light and a "check again" button. **S–M**.

**What to avoid.** Hiding deliverability problems; show bounces and complaints prominently.

---

## Clerk

**What it is.** Hosted authentication and user management with prebuilt UI components for React/Next.js and others (gk).

**Hook features (gk).** `<SignIn />` and `<UserButton />` components that work in minutes; organisations (multi-tenant) built in; dashboard with users and sessions.

**What to steal.** **Prebuilt, themeable UI components** for the hardest part of your integration (for a bot platform: a "connect your server" component; for a game API: a "link your Roblox account" button). **M**.

**What to avoid.** Pricing that jumps sharply at a user-count threshold; publish a calculator.

---

## Cross-cutting DX patterns

| Pattern | Seen in | Build note |
|---|---|---|
| Test/sandbox mode separate from live | Stripe | Prefixed keys, separate data |
| Personalised, copy-paste docs | Stripe | Inject the signed-in user's test key; never live keys |
| One-command local tunnel for webhooks | Stripe CLI | Or document ngrok/Cloudflare Tunnel |
| Preview per change | Vercel | Ephemeral environments per PR |
| Instant rollback | Vercel | Keep previous builds addressable |
| Open source core, paid hosting | Supabase, Bruno | Licence choice matters (MIT/Apache vs AGPL) |
| Files-in-Git config | Bruno, GitHub Actions | YAML/JSON with schema |
| Setup checklist with live status | Resend, Vercel domains | Poll and show green/red per item |
| Prebuilt components | Clerk, shadcn | Themeable; or copy-in |
| Clear free-tier limits + spend caps | Supabase (pausing is documented), Vercel (spend management) | Show usage meters in dashboard |
| Changelog + versioned APIs | Stripe, GitHub | Dated versions, migration guides |
| Status page | All | Public incident history |

## Pricing models for developer products (decision guide)

| Model | Seen in | Good when | Watch out for |
|---|---|---|---|
| Per transaction / percentage | Stripe | Your value scales with the user's money | Users with thin margins feel it most; publish fees per region (UK, EU, US cards differ) |
| Flat platform fee + usage credit | Vercel Pro ($20 + $20 credit) | Predictable base, variable infra cost | Surprise overages; needs meters and caps |
| Tiered by resources (DB size, MAU, egress) | Supabase | Infra-heavy products | Free-tier abuse; pausing policies |
| Per seat | GitHub, Slack, Figma | Collaboration value | Teams share accounts; seat creep resentment |
| Per active user (MAU) | Auth providers (Clerk, gk) | Value tracks end users | Price cliffs at thresholds |
| Open source + paid cloud | Supabase, Bruno | Trust-sensitive developer audiences | Self-hosters never pay; plan for that |
| Paid templates/kits | Tailwind Plus (gk) | Free core with huge adoption | Low recurring revenue |

**For a solo developer product:** a generous free tier with hard limits (never surprise bills), one paid plan with a usage allowance and an optional hard cap, and a clear "contact us" for bigger customers. Billing implementation: [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]]; pricing tests: [[Pricing Experiments and A-B Tests for a Solo Product]].

## Measuring time-to-first-success (TTFS)

1. **Define the success event** precisely: "first 2xx response from a live API call with the user's key" or "first deploy reaching `READY`".
2. **Log signup time and success time** server-side per account; report median and p75 TTFS weekly, split by signup source and language/framework chosen in the quickstart.
3. **Watch five fresh developers** try the quickstart with no help (screen share, think aloud). Every pause is a docs bug.
4. **Track drop-off steps:** signup → key created → first request (any status) → first success. A big gap between "first request" and "first success" means errors are confusing — improve error messages and link each code to a fix.
5. **Set a budget:** median TTFS under 5 minutes; if a change pushes it over, treat it like a performance regression.

Example SQL (PostgreSQL, not run — check before use):

```sql
SELECT date_trunc('week', a.created_at) AS cohort_week,
       percentile_cont(0.5)  WITHIN GROUP (ORDER BY extract(epoch FROM (s.first_success - a.created_at)) / 60) AS ttfs_p50_min,
       percentile_cont(0.75) WITHIN GROUP (ORDER BY extract(epoch FROM (s.first_success - a.created_at)) / 60) AS ttfs_p75_min,
       count(*) FILTER (WHERE s.first_success IS NULL)::float / count(*) AS never_succeeded
FROM accounts a
LEFT JOIN (
  SELECT account_id, min(ts) AS first_success
  FROM api_requests WHERE status BETWEEN 200 AND 299 AND key_mode = 'live'
  GROUP BY account_id
) s ON s.account_id = a.id
GROUP BY 1 ORDER BY 1;
```

## What great looks like (DX quality bar)

1. **TTFS under 5 minutes** from signup to the first working API call, measured with fresh users.
2. A quickstart per top framework, each **copy-paste runnable**.
3. Test/sandbox mode with obviously different keys.
4. Every error response has a code, a human message and a docs link.
5. Idempotency on mutating endpoints; signed webhooks with retries and a replay button.
6. Usage meters in the dashboard and optional hard spend caps.
7. Free-tier limits and licence terms visible **before** signup.
8. API versions pinned; changelog with dates; deprecations announced months ahead.
9. Export of all user data; no lock-in surprises.
10. Public status page and incident write-ups.

## Build recipe: idempotent POST endpoint (TypeScript, Hono + Postgres)

Not run — check before use. Stores the first response for an `Idempotency-Key` for 24 hours.

```ts
import { Hono } from "hono";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL!);
const app = new Hono();

/*
CREATE TABLE idempotency (
  account_id text NOT NULL,
  key text NOT NULL,
  request_hash text NOT NULL,
  status int,
  body jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, key)
);
*/

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Buffer.from(buf).toString("hex");
}

app.post("/v1/orders", async (c) => {
  const accountId = c.get("accountId" as never) as string; // set by your auth middleware
  const key = c.req.header("Idempotency-Key");
  const raw = await c.req.text();
  if (!key) return c.json({ error: { code: "idempotency_key_required", doc: "https://example.com/docs/idempotency" } }, 400);

  const hash = await sha256(raw);
  // Reserve the key; if it exists, return the stored result.
  const inserted = await sql`
    INSERT INTO idempotency (account_id, key, request_hash)
    VALUES (${accountId}, ${key}, ${hash})
    ON CONFLICT DO NOTHING
    RETURNING key`;
  if (inserted.length === 0) {
    const [row] = await sql`SELECT request_hash, status, body FROM idempotency WHERE account_id = ${accountId} AND key = ${key}`;
    if (row.request_hash !== hash) {
      return c.json({ error: { code: "idempotency_key_reused", message: "Same key, different request body." } }, 422);
    }
    if (row.status == null) {
      return c.json({ error: { code: "request_in_progress" } }, 409);
    }
    return c.json(row.body, row.status);
  }

  // Do the real work once.
  const order = { id: crypto.randomUUID(), ...JSON.parse(raw) };
  // ... insert order ...
  await sql`UPDATE idempotency SET status = 201, body = ${sql.json(order)} WHERE account_id = ${accountId} AND key = ${key}`;
  return c.json(order, 201);
});

export default app;
```

Delete rows older than 24 h with a scheduled job.

## Build recipe: signed webhooks with retries (sender side, TypeScript)

Not run — check before use.

```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function sign(secret: string, timestamp: number, body: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

// Receiver-side check (give this to your users in docs):
export function verify(secret: string, header: string, body: string, toleranceSec = 300): boolean {
  // header format: t=1733040000,v1=hexsig
  const parts = Object.fromEntries(header.split(",").map(p => p.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = Buffer.from(sign(secret, t, body), "hex");
  const got = Buffer.from(parts.v1 ?? "", "hex");
  return expected.length === got.length && timingSafeEqual(expected, got);
}

const BACKOFF_MIN = [1, 5, 30, 120, 360, 720]; // retry schedule in minutes (~20 h total)

export async function deliver(url: string, secret: string, event: object, attempt = 0): Promise<"ok" | "retry" | "dead"> {
  const body = JSON.stringify(event);
  const t = Math.floor(Date.now() / 1000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-signature": `t=${t},v1=${sign(secret, t, body)}` },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return "ok";
  } catch { /* network error → retry */ }
  return attempt + 1 < BACKOFF_MIN.length ? "retry" : "dead"; // caller re-queues with BACKOFF_MIN[attempt]
}
```

Show deliveries, failures and a **"Resend"** button in your dashboard, like Stripe's event log.

## Worked example: a Roblox Open Cloud leaderboard export tool

**Idea:** a small SaaS that lets Roblox developers export DataStore/OrderedDataStore leaderboards to a website widget and Discord, using Roblox Open Cloud API keys (see [[Open Cloud and External Tools for Roblox]]).

| Steal | From | Spec |
|---|---|---|
| TTFS < 5 min | Stripe/Vercel | Signup → paste Universe ID → create Open Cloud key with a guided checklist (exact scopes listed) → live widget preview |
| Setup checklist with live status | Resend | Rows: "API key valid", "Scope: ordered-data-stores read", "Universe reachable", each with a status light and "check again" |
| Test mode | Stripe | Demo universe with fake data so people can try before creating keys |
| Preview per change | Vercel | Widget theme changes show a preview URL to share in Discord before publishing |
| Usage meters + spend cap | Supabase/Vercel | Requests per day graph; free tier 10k widget views/day; hard cap option |
| Files-in-Git config | Bruno | Widget config exportable as JSON |

**Security:** store Roblox API keys encrypted at rest; never show them again after creation; allow rotation. See [[API Security Hardening Checklist]].

## Worked example 2: a Discord bot with a public API for server owners

**Idea:** a community bot exposes an API so server owners can pull member stats and push announcements from their own tools.

1. **Keys per server** with `test_`/`live_` style prefixes; test keys hit a sandbox guild with fake members.
2. **Docs quickstart** in TypeScript, Python and curl, with the user's test key injected when logged into the dashboard.
3. **Idempotency keys** on "post announcement" so retries never double-post.
4. **Signed webhooks** for events (member joined, level up) with the retry schedule above and a delivery log.
5. **Rate limits** documented with headers (`X-RateLimit-Remaining`), and error bodies that link to docs; Discord's own rate limits are the upstream constraint (see [[Discord Bot Architecture and Scaling]]).
6. **Changelog and versioned paths** (`/v1/`), with deprecations announced 90 days ahead in the support server.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Docs examples that don't run | Destroys TTFS | Test every snippet in CI |
| One key type for test and live | Accidental live actions; leaks | Separate prefixed keys |
| Webhooks without signatures | Spoofing | HMAC with timestamp |
| No idempotency on payments/posts | Double charges/posts on retries | Idempotency keys |
| Hiding free-tier limits | Angry users later | Publish limits, meters, caps |
| Building on Vercel Hobby for a commercial product | Breaks terms | Pro or another host |
| Leaving Supabase RLS off "for now" | Data exposure | RLS on from day one |
| Breaking API changes in place | Integrations fail | Versioning + changelog |

## Pitfalls

- **Usage pricing surprises** for your users become your support load; build alerts.
- **Free-tier abuse** (crypto mining, spam) forces limits; plan verification and quotas.
- **Docs drift** after API changes; generate references from OpenAPI ([[Code Generation - Source Generators, Schemas and API Clients]]).
- **Single region** hosting for a global developer audience; latency complaints.
- **Ignoring Windows developers** in CLI install instructions.

## FAQ

**What's a good TTFS target?** Under 5 minutes for a first API call; under 15 minutes for a meaningful integration.

**Should my developer product be open source?** It builds trust and community; the business moves to hosting, scale and teams. Choose the licence deliberately.

**Is Vercel Hobby fine for a side project with ads?** Ads make it commercial; Hobby is for non-commercial personal use per Vercel's docs.

**Will Supabase Free work for a production app?** It pauses after a week of low activity and has small limits; fine for prototypes, use Pro for production.

**How do I make docs "personalised" safely?** Only inject test keys, only for the signed-in user, never cache the page publicly.

**Do I need a CLI?** If users run local development or deploy from terminals, yes; login via browser (device flow) is the expected pattern ([[CLI Tools Build Guide]]).

## Unverified / changes fast

- Vercel and Supabase limits/prices checked on official pages 2026-12-01; they change often.
- Stripe fees, Resend and Clerk free tiers and prices are **unverified** (gk).
- Postman Scratch Pad history and Tailwind v4 details are gk.
- GitHub pricing and Actions minutes are gk.

## Real-world references

- [[Architecture Case Studies - Web, Backend and SaaS]] · [[Reference Repos - Backends and APIs]] · [[Reference Repos - Developer Tools, Editors and AI Apps]]
- Supabase source: https://github.com/supabase/supabase
- Bruno source: https://github.com/usebruno/bruno
- shadcn/ui source: https://github.com/shadcn-ui/ui

## Sources

- https://vercel.com/docs/plans/hobby and https://vercel.com/pricing — Hobby non-commercial, limits; Pro $20 + $20 credit (checked 2026-12-01).
- https://supabase.com/pricing — Free and Pro limits, Team price (checked 2026-12-01).
- https://supabase.com/docs/guides/platform/free-project-pausing — pausing after low activity, restore window (checked 2026-12-01).
- Stripe, GitHub, Tailwind, shadcn/ui, Postman/Bruno, Resend, Clerk details — from knowledge (gk).

## Related

- [[App Teardowns MOC]] · [[Feature Ideas Bank]] · [[Onboarding Patterns That Work]] · [[Paywalls and Upgrade Prompts in Desktop Apps]]
- [[Designing APIs and SDKs]] · [[Template - Next.js SaaS App]] · [[CLI Tools Build Guide]] · [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]]
- [[AI App Teardowns]] · [[Productivity and Launcher Teardowns]] · [[Browser Extension Teardowns]] · [[Messaging and Community Platform Teardowns]]
