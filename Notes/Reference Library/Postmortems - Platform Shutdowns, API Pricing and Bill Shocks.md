---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, postmortems, platform-risk, pricing, hosting, cloud-costs, shutdowns, saas]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "16 cases where a product was hurt not by its own bug but by a provider's shutdown, price change or surprise bill, with dates, what happened and what to do instead: bill shocks (Netlify $104K DDoS bill 2024, Cara's ~$96K-a-week Vercel bill 2024, AWS S3 charges for unauthorised requests until 2024-05-13), free tiers and services ending (Heroku 2022, PlanetScale Hobby 2024, Fauna 2025, Glitch 2025, Firebase Dynamic Links 2025, Parse 2017, Lemon Squeezy 2026), API pricing changes (Twitter/X 2023, Reddit and Apollo 2023, Google Maps 2025), with an exit-plan template, a spend-guard code pattern and a checklist."
use-when: ["choosing a host, database, payment provider or third-party API for a new product", "setting budgets, spend caps and alerts before launch", "writing an exit plan for a critical dependency", "deciding whether to build a product on top of another company's API", "responding to a provider's shutdown or price-change notice"]
stack: [cloud, serverless, hosting, saas, payments, api]
level: intermediate
---

# Postmortems - Platform Shutdowns, API Pricing and Bill Shocks

> [!summary] TL;DR
> - **Usage-based hosting can bill you for an attack.** A free-tier static site on Netlify was billed about **$104,500** after a DDoS (February 2024; waived after it went viral). Cara's surge from about 40,000 to 650,000 users in a week produced a Vercel functions bill reported at **~$96,000–$98,000** (June 2024). Until **2024-05-13**, AWS S3 charged bucket owners for unauthorised requests that returned 403. **Set spend caps and alerts on day one**, put a CDN or rate limit in front of anything metered, and know each provider's policy on attack traffic.
> - **Free tiers and whole services end, usually with 4–12 weeks' notice.** Heroku free dynos (2022-11-28), PlanetScale Hobby (announced 2024-03-06, retired 2024-04-08), Fauna (service off 2025-05-30, data deleted), Glitch hosting (2025-07-08), Firebase Dynamic Links (2025-08-25), Parse (2017), Lemon Squeezy closed to new stores (2026-11-16). **Prefer standard, portable tech** (Postgres, S3-compatible storage, Docker) and keep a tested export.
> - **A product built on someone else's API has their pricing as a kill switch.** Reddit's API price ($0.24 per 1,000 calls, per coverage) would have cost Apollo about **$20 million a year**; it shut on **2023-06-30**. Twitter/X ended free API access in early 2023 and third-party clients died. Google Maps replaced its $200 monthly credit with per-SKU free usage on **2025-03-01**, raising some bills and lowering others.
> - **The fix pattern is the same every time:** a dependency register with exit plans ([[Platform Risk - Surviving API, Policy and Store Changes]]), budgets with hard caps, data you can export, and an abstraction only where the risk score justifies it.

## Use this note when
- You are choosing infrastructure, a payment provider or a data API.
- You are about to launch and haven't set spend limits.
- A provider has emailed about a shutdown, price change or "your usage exceeded".

Read something else when:
- The method (risk register, watch list, response playbook) → [[Platform Risk - Surviving API, Policy and Store Changes]].
- Your own outages and data loss → [[Postmortems - Outages, Data Loss and Bad Deploys]].
- Discord-specific changes → [[Postmortems - Discord Bots and Platform Changes]].
- Game engine and store business failures (Unity Runtime Fee, Concord) → [[Postmortems - Game Launches, Live Ops and Economy Failures]].
- AI API cost control → [[Keys, Cost Control and Abuse Prevention for Paid Apps]].
- Choosing hosts → [[Deploying Backends Docker PaaS and VPS]], [[Hosting and Deploying Websites]], [[Choosing a Backend as a Solo Dev]].

## How an AI should use this note
- **When recommending a host or service:** name its spend-cap options and its exit path, citing the matching case here.
- **When generating infrastructure code:** include budget alerts and rate limits in the same change, not "later".
- **When a user reports a shutdown notice:** use the response steps in Part B's lessons and the exit-plan template.
- **Cite carefully:** each entry says whether it rests on the company's own statement, the vault's checked notes, or news coverage (confirmed 2026-12-01 unless marked).

## Contents
- Part A — Bill shocks (A1–A4)
- Part B — Free tiers and services shutting down (B1–B7)
- Part C — API pricing that ended products (C1–C3)
- Patterns, exit-plan template, spend-guard code, checklist, worked examples

---

## Part A — Bill shocks

### A1. Netlify: $104,500 for a DDoS on a free static site (February 2024)
- **What happened:** a developer's small static site on Netlify's free plan was hit by a DDoS that generated huge bandwidth; Netlify billed about **$104,500**. Support first offered to reduce it to about 5% (around $5,000). After the story spread on Reddit and Hacker News, Netlify's CEO said the bill would be **waived** and that policies would be reviewed. Netlify's stated practice was to let free sites keep serving during spikes and waive charges afterwards rather than shut them down.
- **Root cause:** metered bandwidth with **no hard cap** on the account, no attack-traffic exemption by default, and a large static file that made each request expensive.
- **Lessons:**
  - Before launch, find the provider's **spend cap** or "pause when over budget" setting; if none exists, that is a risk you're accepting.
  - Put large files behind a CDN with rate limiting or on storage with free egress; avoid serving big downloads from metered function/edge hosting.
  - Don't count on viral outrage to get a bill waived.
- **Sources:** Netlify Support Forums thread "I am the OP of that $104K bill post..." and news coverage (Gigazine 2024-02-28), via search 2026-12-01; the CEO's comments are from Hacker News as reported.

### A2. Cara on Vercel: ~$96,000 in a week of viral growth (June 2024)
- **What happened:** the artist platform Cara grew from about **40,000 to 650,000 users in a week** as artists left Meta's platforms. Its Vercel **functions** bill was reported at about **$96,000–$98,280** for that period; Vercel said function usage peaked at **56 million invocations per day** (2024-06-03) and that warnings had been sent and no budget limit set.
- **Root cause:** a serverless architecture where every request hit functions (not cache), pricing per invocation and duration, and no spend limit.
- **Lessons:**
  - Viral growth is a cost event. Model cost per active user **before** a launch ([[Pricing Models for Desktop Utilities]] for the margin habit) and set a spend limit you can live with.
  - Cache aggressively; make reads static where possible; move heavy work to fixed-price compute when traffic is steady.
  - The provider's warnings are useless if they go to an unread inbox; route billing alerts to the same place as outage alerts.
- **Sources:** InfoQ (2024-06) and other coverage via search 2026-12-01; the final settlement for Cara was **not found**.

### A3. AWS S3 charged for unauthorised requests (until 2024-05-13)
- **What happened:** S3 billed bucket owners for requests that returned **403 Access Denied**, including requests from strangers. A developer reported a large bill on a new, empty, private bucket because a widely used tool had the same bucket name as a default and sent it millions of requests. AWS announced on **2024-05-13** that owners would no longer pay for 403s from outside their account or organisation, applied across S3 over the following weeks (completed by 2024-08).
- **Root cause:** request pricing that didn't distinguish the owner's traffic from anyone else's; guessable bucket names.
- **Lessons:**
  - Use **unguessable resource names** (random suffix) for buckets and endpoints.
  - Same-account 403s, custom error documents and redirects are still billable per the AWS change notes; review what remains chargeable on your provider.
  - Set billing alarms at small thresholds (e.g. 2× normal daily spend).
- **Sources:** AWS "What's New" posts (2024-05 and 2024-08) and The Register (2024-05-01), via search 2026-12-01.

### A4. AI API cost spikes (pattern)
- **What happens:** a public endpoint that calls a paid model without per-user limits is abused, or a loop calls it repeatedly. The bill arrives at month end.
- **Lessons:** server-side keys only, per-user quotas, daily hard caps, and the spend guard below. Covered in depth in [[Keys, Cost Control and Abuse Prevention for Paid Apps]] and [[Observability and Usage-Cost Reporting for AI Calls]].
- **Sources:** pattern; no single incident cited.

## Part B — Free tiers and services shutting down

### B1. Heroku removes free dynos and free Postgres (2022-11-28)
- **What happened:** Heroku ended its free plans on **2022-11-28**. Countless tutorials, hobby apps and Discord bots ran there; one-click deploy buttons in many repos stopped making sense.
- **Lessons:** a free tier is marketing, not infrastructure. Keep apps in Docker so they move to any container host ([[Deploying Backends Docker PaaS and VPS]]).
- **Sources:** [[Platform Risk - Surviving API, Policy and Store Changes]] (date from general knowledge there).

### B2. PlanetScale retires its Hobby plan (announced 2024-03-06, retired 2024-04-08)
- **What happened:** the serverless MySQL provider stopped creating Hobby databases on 2024-03-06 and put un-upgraded databases to sleep on **2024-04-08** (they could be woken briefly to export). The cheapest paid plan was reported at **$39/month**. The same day, the company announced layoffs. Developers called it a "rug pull" because the free tier had been a growth engine.
- **Lessons:**
  - Check whether a free tier is **core to the business model** or a growth expense that can be cut.
  - Keep your schema and data in a form that imports elsewhere (standard MySQL/Postgres dumps); avoid proprietary features you can't replace.
- **Sources:** PlanetScale docs "Hobby plan deprecation FAQ", The Register (2024-03-11), Smashing Magazine (2024-04), via search 2026-12-01.

### B3. Fauna shuts down its database service (2025-05-30)
- **What happened:** Fauna announced in **March 2025** that it would end its service. It ran two short "brownouts" (temporary query limits) to warn remaining users, switched off on **2025-05-30 at 12:00 Pacific**, and deleted all accounts and data afterwards. It said it would open-source its core technology, which wasn't ready by the shutdown date.
- **Root cause (for customers):** a proprietary database with its own query language (FQL) and no drop-in replacement; ~10 weeks to migrate.
- **Lessons:**
  - **Proprietary query languages are the most expensive lock-in**: migration means rewriting every query.
  - Brownouts are a good practice to copy when you retire your own APIs ([[Sunsetting a Single Feature - Deprecation Without Losing Users]]).
  - Keep regular exports in a neutral format even when the provider seems healthy ([[Backups and Disaster Recovery]]).
- **Sources:** Fauna "Service End of Life FAQ", status.fauna.com, The Register (2025-03-24), InfoQ (2025-03), via search 2026-12-01.

### B4. Glitch ends project hosting (2025-07-08)
- **What happened:** Glitch announced on 2025-05-22 that it would stop hosting projects and close profiles on **2025-07-08**; Pro subscriptions stopped and were refunded; dashboards stayed open for downloads and redirects into early 2026.
- **Lessons:** educational and hobby platforms are especially fragile; download your projects and set redirects before the deadline.
- **Sources:** Glitch blog, The Register (2025-05-23), via search 2026-12-01.

### B5. Firebase Dynamic Links shut down (2025-08-25)
- **What happened:** Google's deep-link service stopped on **2025-08-25** after a deprecation period; apps had to move to Universal Links/App Links and their own or third-party deferred deep linking.
- **Lessons:** links printed on posters, emails and QR codes outlive services; **use your own domain** for links so you can change the backend without breaking them.
- **Sources:** [[Push Notifications and Deep Links]] (vault note).

### B6. Parse shuts down (2016–2017)
- **What happened:** Facebook announced in January 2016 that Parse, a popular mobile backend, would close; it shut in January 2017 after a year's notice, and released Parse Server as open source.
- **Lessons:** a year's notice and an open-source exit made it survivable; that is the standard to look for in a provider's track record.
- **Sources:** from general knowledge; dates **unverified** on 2026-12-01.

### B7. Lemon Squeezy closes to new stores (2026-11-16)
- **What happened (per the vault's checked notes):** the merchant of record (acquired by Stripe in 2024) closed new sign-ups on **2026-11-16** and stops taking payments on **2027-03-31**. Sellers must move payments, subscriptions and licence keys.
- **Lessons:** own your **customer list, entitlements and licence keys** in your database; a payment provider should be swappable ([[In-App Licensing Engineering]], [[Payments Backend Deep Dive - Stripe Paddle and Polar]]).
- **Sources:** [[Platform Risk - Surviving API, Policy and Store Changes]] and [[Where to Sell Desktop Software]].

## Part C — API pricing that ended products

### C1. Reddit API pricing and Apollo (2023-06-30)
- **What happened:** Reddit introduced paid API access in 2023. Apollo's developer estimated the new price (reported as **$0.24 per 1,000 API calls**) would cost about **$20 million a year**; Apollo, Sync, RIF and others shut on or around **2023-06-30**. Thousands of subreddits went dark in protest. Reddit disputed parts of the developer's account.
- **Lessons:**
  - If 100% of your product depends on one API you don't pay a contract for, you don't have a business, you have a permission.
  - Model your cost at the provider's **likely** price, not today's free tier.
- **Sources:** TechCrunch (2023-06-08), MacRumors, Wikipedia "Apollo (app)", via search 2026-12-01.

### C2. Twitter/X ends free API access (2023)
- **What happened:** in early 2023 Twitter cut off third-party clients (Tweetbot, Twitterrific) and replaced free API access with paid tiers; many bots and tools closed.
- **Lessons:** the same as C1; plus: features that post to social networks should be optional integrations, not the core.
- **Sources:** [[Platform Risk - Surviving API, Policy and Store Changes]] (from general knowledge there; exact tier prices not re-checked).

### C3. Google Maps Platform pricing change (2025-03-01)
- **What happened:** Google replaced the **$200 monthly credit** with **free monthly usage per Core Services SKU** by tier (Google's FAQ: 10,000 billable events for Essentials SKUs, 5,000 for Pro, 1,000 for Enterprise; Map Tiles API 100,000), and extended volume discounts. Apps whose usage fitted inside the old credit across many SKUs could see bills rise; others fell.
- **Lessons:** re-run your cost model whenever a provider changes its **pricing structure**, not just its prices; cap per-SKU usage with quotas in the cloud console.
- **Sources:** Google Maps Platform "March 2025 changes" and billing FAQ, via search 2026-12-01.

---

## Patterns across all of these

| Pattern | Cases | Guard |
|---|---|---|
| Metered pricing with no cap | A1, A2, A3, A4 | Spend caps, budgets, alerts, CDN/rate limits, unguessable names |
| Free tier treated as infrastructure | B1, B2, B4 | Budget for paid hosting; Docker; standard databases |
| Proprietary tech with no replacement | B3, B5 | Prefer standards (SQL, S3 API, your own domain) |
| Provider owns your customer relationship | B7, C1, C2 | Own customer list, entitlements, keys |
| Pricing structure changes | C1, C3 | Cost model per user; re-run on every pricing email |
| Short notice | B2 (~5 weeks), B3 (~10 weeks), B4 (~7 weeks) | Exit plan written **before** the notice |

## Response playbook: the first 72 hours after a notice or a bill

| Hour | Shutdown or free-tier end | Price or structure change | Surprise bill |
|---|---|---|---|
| 0–4 | Read the notice in full; note the deadline, data deletion date and export tools | Export last 3 months of usage per SKU | Turn on caps or kill switches; stop the traffic (block, cache, take the file down) |
| 4–24 | Run a full export and a test restore elsewhere | Apply new prices to usage; find the top 3 cost drivers | Collect logs proving attack or abnormal traffic; open a support ticket with them |
| 24–48 | Pick the destination; estimate migration in days; tell users if anything will change | Decide: absorb, optimise, switch vendor, or change your own pricing ([[Post-Launch Updates and Pricing Changes]]) | Fix the root cause (CDN, rate limit, private names, budget alerts) |
| 48–72 | Start migration on a branch; set a cut-over date well before the provider's | Implement quick optimisations (caching, quotas) | Write a short postmortem ([[Incident Management for Solo Products - Severity, Status Updates and Postmortems]]) |

## Cost-control features to look for in any provider

| Feature | Why it matters | Cases |
|---|---|---|
| Hard spend cap that pauses service | Turns a bill shock into an outage you choose | A1, A2 |
| Budget alerts at custom thresholds | Early warning | A1–A4 |
| Per-API or per-SKU quotas | Limits one runaway feature | C3, A4 |
| Attack-traffic or abuse-credit policy in writing | Predictable outcome after a DDoS | A1, A3 |
| Data export in a standard format | Exit path | B2, B3 |
| Public deprecation policy with minimum notice | Planning time | B2–B6 |
| Usage dashboard with daily granularity | Find the cause quickly | A2, C3 |

If a provider lacks the first two, add the app-level guard below and keep the dependency's criticality low.

## Exit-plan template (one per critical dependency)

```yaml
# docs/dependencies/database.yaml
dependency: "Managed Postgres (provider X)"
criticality: 5          # 1-5: 5 = product stops without it
switch_time_weeks: 1
data_export:
  method: "pg_dump nightly to S3-compatible storage in a second provider"
  last_tested_restore: 2026-11-20
standard_interfaces: ["PostgreSQL 16 wire protocol", "no provider-only extensions"]
alternatives: ["provider Y managed Postgres", "self-hosted on a VPS"]
spend_controls:
  monthly_budget_usd: 150
  alert_at: [50, 80, 100]   # percent
  hard_cap: "provider supports a hard cap: no; app-level guard: yes"
watch: ["provider status page", "provider changelog RSS", "billing emails -> #alerts"]
owner: "on-call engineer"
review_every: "quarter"
```

Keep these files next to the code, review them quarterly, and link them from the risk register in [[Platform Risk - Surviving API, Policy and Store Changes]].

## Code: app-level spend guard for metered operations (TypeScript)

Not run — check before use. Node 20+, `ioredis` 5.x. The guard counts units of cost (bandwidth bytes, function-heavy requests, paid API calls) per day globally and per user, and trips a kill switch when a daily cap is reached. It complements, not replaces, provider budgets.

```ts
// src/spendGuard.ts
import Redis from "ioredis";

const redis = new Redis(process.env.REDIS_URL!);

type Meter = "egress_mb" | "ai_tokens" | "maps_calls" | "heavy_requests";

const DAILY_CAP: Record<Meter, number> = {
  egress_mb: 50_000,       // ~50 GB/day before the guard trips
  ai_tokens: 5_000_000,
  maps_calls: 20_000,
  heavy_requests: 500_000,
};
const PER_USER_DAILY_CAP: Partial<Record<Meter, number>> = {
  ai_tokens: 200_000,
  maps_calls: 500,
};

function dayKey(): string {
  return new Date().toISOString().slice(0, 10); // UTC day
}

export class SpendLimitError extends Error {
  constructor(public meter: Meter, public scope: "global" | "user") {
    super(`spend limit reached for ${meter} (${scope})`);
  }
}

/** Throws if the action is disabled or would exceed a cap; otherwise records usage. */
export async function chargeOrThrow(meter: Meter, units: number, userId?: string): Promise<void> {
  if (await redis.get(`kill:${meter}`)) throw new SpendLimitError(meter, "global");

  const day = dayKey();
  const globalKey = `spend:${day}:${meter}`;
  const userKey = userId ? `spend:${day}:${meter}:u:${userId}` : null;

  const tx = redis.multi().incrbyfloat(globalKey, units).expire(globalKey, 60 * 60 * 48);
  if (userKey) tx.incrbyfloat(userKey, units).expire(userKey, 60 * 60 * 48);
  const results = await tx.exec();
  if (!results) throw new Error("redis transaction failed");

  const globalTotal = Number(results[0][1]);
  const userTotal = userKey ? Number(results[2][1]) : 0;

  if (globalTotal > DAILY_CAP[meter]) {
    // Trip the kill switch until the end of the UTC day and alert a human.
    const secondsLeft = 86_400 - Math.floor((Date.now() / 1000) % 86_400);
    await redis.set(`kill:${meter}`, "1", "EX", secondsLeft);
    await alert(`Spend guard tripped: ${meter} = ${globalTotal} (cap ${DAILY_CAP[meter]})`);
    throw new SpendLimitError(meter, "global");
  }
  const userCap = PER_USER_DAILY_CAP[meter];
  if (userKey && userCap !== undefined && userTotal > userCap) {
    throw new SpendLimitError(meter, "user");
  }
  if (globalTotal > DAILY_CAP[meter] * 0.8) {
    await alertOnce(`spend80:${day}:${meter}`, `Spend at 80%: ${meter} = ${globalTotal}`);
  }
}

async function alert(message: string) {
  // Send to the same channel as outage alerts (webhook URL from env, never hard-coded).
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url) return console.error(message);
  await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: message }) })
    .catch((e) => console.error("alert failed", e));
}

async function alertOnce(key: string, message: string) {
  const first = await redis.set(key, "1", "EX", 60 * 60 * 48, "NX");
  if (first) await alert(message);
}

/** Manual switch for incidents: `await setKillSwitch("egress_mb", true)`. */
export async function setKillSwitch(meter: Meter, on: boolean) {
  if (on) await redis.set(`kill:${meter}`, "1");
  else await redis.del(`kill:${meter}`);
}
```

Use it around the expensive call (`await chargeOrThrow("ai_tokens", estimatedTokens, user.id)`), and map `SpendLimitError` to a friendly "temporarily unavailable" or "daily limit reached" message. Pick caps from your cost model: cap = what you can afford to lose in a day.

## Checklist distilled from these incidents
- [ ] Every metered provider has a budget alert at 50/80/100% routed to the alerts channel (A1–A3).
- [ ] Hard spend caps are on where the provider offers them; an app-level guard covers the rest (A1, A2, A4).
- [ ] Large downloads and media are on a CDN or low-egress storage, not metered functions (A1).
- [ ] Public, cacheable pages are static or cached (A2).
- [ ] Resource names (buckets, endpoints) are unguessable (A3).
- [ ] No critical dependency is a free tier without a paid plan you've priced (B1, B2, B4).
- [ ] Databases are standard (Postgres/MySQL/SQLite) or have a tested export to one (B2, B3).
- [ ] Links you print or email use your own domain (B5).
- [ ] Customer list, entitlements and licence keys live in your database (B7).
- [ ] Products built on a third-party API have a cost model at a paid price and a plan B (C1–C3).
- [ ] Each critical dependency has an exit-plan file reviewed quarterly.

## Worked example: a mobile companion app's backend after a pricing email
**Situation:** a fitness app's backend uses a managed NoSQL database with a proprietary query API and a maps API for route display. The maps provider announces a pricing-structure change for next quarter.

1. **Cost model:** usage per SKU exported from the console; new prices applied: +60% for route maps.
2. **Mitigation:** static map images cached per route (they rarely change); per-user daily quota for interactive maps; spend guard on `maps_calls`.
3. **Exit plan written** for the database (B3's lesson): nightly export to JSON in object storage, a mapping document from each collection to Postgres tables, and a one-week migration estimate.
4. **Communication:** no user-facing change needed; a note in the changelog.

## Second worked example: an indie game's download and patch hosting
**Situation:** a small PC game hosts its launcher patches and a 2 GB demo on a usage-billed edge platform ([[Template - GitHub Actions Release Pipeline for a Windows App]]).

1. **Risk (A1, A2):** a streamer features the demo; downloads could cost thousands overnight.
2. **Fix:** the demo moves to Steam/itch.io distribution; patches to object storage with free or cheap egress behind a CDN; download URLs signed and rate-limited.
3. **Budget:** alerts at $20/$50/$100 per day; spend guard counts `egress_mb` for any remaining direct downloads.
4. **Exit:** patch manifests reference a domain the studio owns, so the storage provider can change without a client update ([[Postmortems - Supply Chain and Update Failures]] for signing).

## Common AI mistakes in infrastructure advice

| Mistake | Fix |
|---|---|
| Recommending a free tier as production hosting | Name the paid plan and its price; Docker for portability |
| Generating serverless code with no caching or limits | Cache headers, rate limits, budgets in the same change |
| Choosing a proprietary database for a small app "because it's easy" | Postgres or SQLite unless there's a strong reason |
| Using public, guessable bucket names | Random suffixes; private by default |
| Building the whole product on one free third-party API | Cost model at paid prices; plan B |
| Storing subscriptions only in the payment provider | Entitlements table in your DB |
| "We'll add billing alerts later" | Alerts before the first deploy |

## FAQ
**Which hosts let me set a hard cap?** It changes; check each provider's billing docs for "spend limit", "budget" and "pause". Where only alerts exist, add the app-level guard.

**Will a provider waive a surprise bill?** Sometimes (Netlify did after publicity). Ask support promptly with logs showing attack traffic, but plan as if they won't.

**How much notice do shutdowns give?** In these cases: about 5 weeks (PlanetScale Hobby), 7 weeks (Glitch), 10 weeks (Fauna), a year (Parse). Your exit should fit in the shortest.

**Is self-hosting the answer?** Sometimes; it trades bill shocks for operations work. A VPS with Docker and backups is a reasonable middle ground for small products ([[Deploying Backends Docker PaaS and VPS]]).

## Pitfalls
- **Alerts to an unread inbox.** Route billing alerts like outages.
- **Testing exports but never restores.** An untested backup is a hope ([[Backups and Disaster Recovery]]).
- **Abstraction everywhere.** Wrap only high-risk dependencies; over-abstraction costs more than it saves for small apps.
- **Ignoring pricing-structure emails** because "prices didn't go up".

## Unverified / changes fast
- Parse dates (B6) and Twitter/X API details (C2) are from general knowledge.
- Cara's final settlement with Vercel was not found; reported amounts vary ($96K–$98K).
- Netlify's current spend-cap features were not checked on 2026-12-01.
- Google Maps free-usage numbers per tier are from Google's FAQ as summarised by search; check the pricing page before relying on them.
- Provider policies on attack traffic change; re-check before launch.

## Real-world references
- [[Platform Risk - Surviving API, Policy and Store Changes]] — the method and a history table that this note expands.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — UniSuper's deleted cloud (2024) and other provider failures.
- [[Reference Repos - SaaS Starters and Boilerplates]] — starters that assume a host; check exit paths.

## Sources
- Netlify Support Forums "I am the OP of that $104K bill post..." and "Netlify billing horror story"; Gigazine 2024-02-28 — via search 2026-12-01.
- InfoQ "Vercel serverless scale expenses" (2024-06) and other coverage of Cara — via search 2026-12-01.
- AWS What's New "Amazon S3 will no longer charge for several HTTP error codes" (2024-05) and follow-up (2024-08); The Register 2024-05-01 — via search 2026-12-01.
- PlanetScale "Hobby plan deprecation FAQ"; The Register 2024-03-11; Smashing Magazine "The End Of The Free Tier" (2024-04) — via search 2026-12-01.
- Fauna "Service End of Life FAQ", status.fauna.com, The Register 2025-03-24 — via search 2026-12-01.
- Glitch blog and The Register 2025-05-23 — via search 2026-12-01.
- TechCrunch 2023-06-08, MacRumors, Wikipedia "Apollo (app)" — via search 2026-12-01.
- Google Maps Platform "March 2025 changes" and billing FAQ — via search 2026-12-01.
- Vault notes: [[Platform Risk - Surviving API, Policy and Store Changes]] (Heroku, Twitter, Lemon Squeezy dates), [[Push Notifications and Deep Links]] (Dynamic Links date), [[Where to Sell Desktop Software]].

## Related
- [[Platform Risk - Surviving API, Policy and Store Changes]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[Deploying Backends Docker PaaS and VPS]] · [[Backups and Disaster Recovery]]
- [[Postmortems - Outages, Data Loss and Bad Deploys]] · [[Postmortems - Discord Bots and Platform Changes]] · [[Postmortems - Game Launches, Live Ops and Economy Failures]]
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[In-App Licensing Engineering]] · [[Reference Library MOC]]
