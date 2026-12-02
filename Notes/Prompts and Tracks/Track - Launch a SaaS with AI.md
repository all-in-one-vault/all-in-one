---
created: 2026-12-02
updated: 2026-12-02
tags: [track, saas, web-app, nextjs, payments, ai-coding]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "A phase-by-phase track for building and launching a small paid SaaS web app with an AI coding agent: seven phases from validation to launch, each with a copy-paste session prompt, a realistic agent time estimate, the human-only steps (user interviews, hosting, payment provider approval, legal pages, going live), a check gate and stuck tips; about 1–2 weeks including user tests and payment approval."
use-when: ["building a paid web app with Claude Code, Cursor or Copilot", "you want one agent session per phase with proof before moving on", "you need to know which SaaS steps only a human can do"]
stack: [nextjs, typescript, tailwind, postgresql, better-auth, stripe, paddle, playwright]
level: intermediate
verified: 2026-12-02
---

# Track — Launch a SaaS with AI

> [!summary] TL;DR
> - **Realistic total:** about **1–2 weeks**, most of it waiting on users and payment-provider approval (7 phases, roughly 15–22 hours of agent work and 8–12 hours of yours).
> - **Who:** builders who can read TypeScript and want a small paid web product, with the agent writing most of the code.
> - **Stack:** Next.js + TypeScript + Tailwind v4, PostgreSQL, Better Auth (or Clerk), a merchant of record or Stripe, Playwright, from `Starters/nextjs-saas-app` / [[Template - Next.js SaaS App]]. **Alternatives:** SvelteKit (`Starters/sveltekit-3-app`), FastAPI (`Starters/python-fastapi-service`) or ASP.NET Core (`Starters/aspnet-core-api`) backends.
> - **Charge at launch.** A small paid plan tells you if the product is wanted.
> - Before phase 1, connect the vault's MCP tools with [[AI Tools Setup]].

> [!info] A helping hand, not a script
> This track is one good route, not the only one. Skip, merge, reorder or change phases to fit the project; the session prompts are starting points to edit, not rules. The agent should still use its own judgement, read whatever other notes the work needs (search the vault or [[AI Index]]), and say when a different approach is better.

## Use this note when
- You want a SaaS built by an agent in checkable steps. Marketing site only? Use the landing site prompt in [[Prompt Library - Kickoff Prompts per Project Type]].
- For the reference reading path, see the Web app / SaaS section of [[AI Reference Guide]].

## Who it's for and prerequisites
- **For:** solo builders and small teams turning a script, spreadsheet or service into a product.
- **AI tool:** Claude Code, Cursor or Copilot agent mode with the vault's MCP tools ([[AI Tools Setup]]).
- **Installed:** Node LTS, pnpm, Git, Docker Desktop (local PostgreSQL and Playwright).
- **Accounts:** GitHub, a host, a domain, an email-sending service, and a payment provider (apply early: approval can take days).
- **Business setup:** differs in the UK, US and EU; read [[Legal and Ops for Indie Software]] and [[VAT and Sales Tax for Software Sellers]]. A merchant of record handles most sales tax.

## Stack and alternatives

| Part | Assumed | Alternatives |
|---|---|---|
| Framework | Next.js (`Starters/nextjs-saas-app`) | SvelteKit (`Starters/sveltekit-3-app`), Vite SPA + API (`Starters/vite-react-spa`) |
| Backend | Next.js server code + PostgreSQL | FastAPI, ASP.NET Core, Hono on Workers (`Starters/cloudflare-workers-hono-api`) |
| Auth | Better Auth or Clerk ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]) | [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] |
| Payments | Merchant of record or Stripe ([[Payment Providers Compared - Fees Table]]) | [[Payments Backend Deep Dive - Stripe Paddle and Polar]] |
| Hosting | PaaS or small VPS with Docker | [[Hosting and Deploying Websites]] |

> [!tip] How to run a phase
> 1. **One phase per agent session**; start fresh each time.
> 2. **Paste the phase prompt first**, approve the plan, then let it build.
> 3. **Require the proof** (test output, Playwright report, screenshots, command output).
> 4. **Do the "You do this" steps** yourself: accounts, keys into `.env`, user tests, going live.
> 5. **Tick the gate**; fails get fixed in the same session.
> 6. **Commit after each phase.**

Placeholders: `<vault path>`, `<project name>`, `<one-sentence idea>`, `<audience>`, `<region>`.

---

## Phase 1 — Validate and set up
**Goal:** problem confirmed by real users, spec and price written, project running locally, waitlist live.
**Time:** ~1–1.5 h of agent work + ~2–3 h of yours (talking to users).

> [!todo] You do this
> - Talk to at least five target users about the problem; paste their words into `docs/interviews.md`.
> - Copy `Starters/nextjs-saas-app` (and `Starters/astro-marketing-site` for the waitlist) out of the vault.
> - Buy the domain; apply for the payment provider account now.

```text
Project: <project name>, a SaaS web app. Idea: <one-sentence idea>. Audience: <audience>. I sell in <region>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Use the all-in-one-vault MCP tools (get_reading_path, get_note, search_notes) if connected; otherwise open the files. Read frontmatter and TL;DR first. Project notes go in this repo's CLAUDE.md and docs/. Secrets only in .env.

Read: "AI Reference Guide" (Web app path, Hard rules), "Validating App Ideas", "Competitor Research and Positioning for a New Product", "One-Page Spec Template", "MVP Scoping and Estimation", "Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning", "Landing Pages That Sell an App".
Start from: Starters/nextjs-saas-app ("Template - Next.js SaaS App"). Create CLAUDE.md from the Next.js section of "CLAUDE.md and AGENTS.md Templates per Project Type".

Build: docs/spec.md from docs/interviews.md (one core job, 3–5 v1 features, "not in v1"); docs/pricing.md (free/paid split, starting price, fees, UK/US/EU tax handling marked [CHECK] where unsure); docs/plan.md for phases 2–7 of "Track - Launch a SaaS with AI"; a waitlist page from Starters/astro-marketing-site with consent wording.
Proof before stopping: app running locally (command output), typecheck/lint/test output, the docs, waitlist build output.
```

**Check gate**
- [ ] Five real users described the problem; spec cites them
- [ ] Price and free/paid split written
- [ ] App runs locally; typecheck, lint and tests pass
- [ ] Waitlist page live with consent
- [ ] Committed

**If the agent gets stuck:** scope too big → [[MVP Scoping and Estimation]]. Starter errors → [[Errors and Fixes - TypeScript, Node and Web Builds]].

---

## Phase 2 — Auth, data and staging
**Goal:** sign up, sign in, reset and sign out work on a deployed staging site with a real database.
**Time:** ~2–3 h of agent work + ~1 h of yours.

> [!todo] You do this
> - Create the hosting project, staging database and email-sending account; put their keys into `.env` and the host's secrets yourself.
> - Set up DNS for the email domain (SPF, DKIM, DMARC).

```text
Phase 2 of "Track - Launch a SaaS with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Web Auth - Sessions, Better Auth, Clerk and Passkeys", "Schema Design Indexes and Migrations", "Databases SQL Engines and NoSQL", "Transactional Email for Apps", "Deploying Backends Docker PaaS and VPS"; "Multi-Tenant and Team Accounts" if v1 has teams.

Build: auth (sign up, verify email, sign in, reset, sign out); the data model with migrations, every row owned by a user or team; one server-only data-access module with owner/tenant filters; env validation at build and start; CI deploying main to staging.
Constraints: every Server Action and Route Handler re-checks the session and access to the object; nothing secret in NEXT_PUBLIC_*.
Proof before stopping: migration output; a test proving user A cannot read user B's data; CI deploy log; staging URL.
```

**Check gate**
- [ ] Auth flows work on staging; verification email arrives (not in spam)
- [ ] Data access goes through one server-only module with owner filters
- [ ] Cross-user access test passes
- [ ] Env vars validated; no secrets in public vars
- [ ] Committed

**If the agent gets stuck:** auth edge cases → [[Auth Protocols OAuth OIDC JWT and Passkeys]]. Deploy failures → [[Deploying Backends Docker PaaS and VPS]].

---

## Phase 3 — Core feature
**Goal:** a new user reaches the core result in under 5 minutes.
**Time:** ~3–5 h of agent work + ~2 h of yours (watching users).

> [!todo] You do this
> - Invite 3–5 waitlist users to staging and watch at least two use it (screen share). Write where they got stuck in `docs/usertest-1.md`.

```text
Phase 3 of "Track - Launch a SaaS with AI" for <project name>. Read docs/spec.md.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Data Fetching and State on the Web", "Forms and Validation with React Hook Form and Zod", "Sleek SaaS and Web App UI References", "Dashboard and Settings Screen References", "Design Tokens Starter Kit - CSS, Tailwind and XAML", "Component State Matrix", "Onboarding Patterns That Work". Use prompts A1–A3 from "Prompt Library - Build, Review and Fix Prompts" for each slice.

Build: the core job as slices; first-run onboarding to the first success; design tokens for colour, type and spacing.
Constraints: same Zod schema validates client and server; every page has loading, empty, error and not-found states; forms show pending state and block double submit.
Proof before stopping: test output; a Playwright run of sign up -> core result; screenshots of each state for the main screen.
```

**Check gate**
- [ ] Sign-up to core result in under 5 minutes (timed with a real user)
- [ ] Loading, empty, error and not-found states on every page
- [ ] Forms validate on client and server with one schema
- [ ] User-test notes recorded and top issues listed
- [ ] Committed

**If the agent gets stuck:** state bugs → [[Data Fetching and State on the Web]]. UI looks generic → prompt B5 in [[Prompt Library - Build, Review and Fix Prompts]].

---

## Phase 4 — Payments and account settings
**Goal:** pay, upgrade, downgrade, cancel and delete account all work in test mode.
**Time:** ~2–3 h of agent work + ~1 h of yours.

> [!todo] You do this
> - Finish payment-provider onboarding (business details, tax info, payout account) yourself; create products and prices; put **test-mode** keys and the webhook secret in `.env`.
> - Run test purchases yourself with the provider's published test cards.

```text
Phase 4 of "Track - Launch a SaaS with AI" for <project name>. Provider: <provider>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Payments Backend Deep Dive - Stripe Paddle and Polar", "Webhooks Receiving and Sending Reliably", "Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning", "GDPR and Data Protection for Small Apps", "Lifecycle Emails for Paying Customers - Onboarding, Upgrade, Renewal and Win-back", "Dark Patterns and the Law - Regulation Tracker".

Build: checkout, customer portal, webhook handler, plan gating on the server, account settings (change email, export data, delete account that also cancels billing), welcome/receipt/failed-payment emails.
Constraints: billing state only from verified webhooks (raw body, signature checked, idempotent by event id), never from the redirect URL; cancel as easy as sign-up.
Proof before stopping: webhook handler tests including replayed and out-of-order events; Playwright covering upgrade, downgrade and cancel in test mode; a free user calling a paid endpoint gets 403.
```

**Check gate**
- [ ] Billing state comes only from verified, idempotent webhooks
- [ ] Paid features enforced on the server
- [ ] Export and delete account work; delete cancels billing
- [ ] Emails send with plain-text versions
- [ ] Committed

**If the agent gets stuck:** duplicate webhooks → [[Webhooks Receiving and Sending Reliably]]. Fraud or card testing → [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]].

---

## Phase 5 — Security and tests
**Goal:** no security blockers; Playwright suite in CI.
**Time:** ~2–3 h of agent work + ~45 min of yours.

> [!todo] You do this
> - Read the security findings yourself and decide on anything marked "needs decision".

```text
Phase 5 of "Track - Launch a SaaS with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Web Security - OWASP Top 10 2025, CSP and Headers", "API Security Hardening Checklist", "Secure Coding Quick Checks by Stack", "Dependency and Supply-Chain Hygiene", "End-to-End Web Testing with Playwright". Run prompts B2 (security) and D1 (tests) from "Prompt Library - Build, Review and Fix Prompts".

Build: fix blockers; security headers and CSP; rate limits on auth and expensive endpoints; Playwright for sign-up, core job, upgrade, downgrade, cancel and delete account, running in CI.
Proof before stopping: findings table before and after; CI run with the Playwright report; dependency audit output.
```

**Check gate**
- [ ] Security review has no blockers
- [ ] Headers, CSP and rate limits in place
- [ ] Playwright covers sign-up, upgrade, downgrade, cancel and delete, green in CI
- [ ] Committed

**If the agent gets stuck:** CSP breaking scripts → [[Web Security - OWASP Top 10 2025, CSP and Headers]]. Flaky e2e → [[End-to-End Web Testing with Playwright]].

---

## Phase 6 — Polish, accessibility, performance, monitoring
**Goal:** premium-feeling, accessible, fast and monitored.
**Time:** ~2–3 h of agent work + ~1 h of yours.

> [!todo] You do this
> - Use the app with keyboard only, and on your phone.
> - Create the error-tracking and uptime accounts; put keys into the host's secrets.
> - Restore one database backup.

```text
Phase 6 of "Track - Launch a SaaS with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Premium UI Polish Pass - Checklist per Platform" (universal 12 and Web app list), "Web Accessibility WCAG 2.2 AA", "Web Performance and Core Web Vitals", "Observability Logs Metrics Traces and Uptime", "Backups and Disaster Recovery", "Definition of Done Checklists per App Type" (section 2, Web app). Run prompts B3, B4 and B5 from "Prompt Library - Build, Review and Fix Prompts".

Build: fixes from the three passes; error tracking; uptime checks; automated backups.
Constraints: tokens only (no raw hex in components); keep behaviour the same.
Proof before stopping: polish, accessibility and Web app DoD tables as pass/fail; Lighthouse or web-vitals numbers before and after; a test error visible in the tracker.
```

**Check gate** (Web polish list and template What great looks like)
- [ ] Layout holds at 320 px; focus rings visible; double-submit impossible
- [ ] Dark mode follows the system with a saved override
- [ ] LCP < 2.5 s, INP < 200 ms, CLS < 0.1 on a mid-range phone
- [ ] Styled 404 and 500 pages, page titles, Open Graph image
- [ ] Error tracking, uptime alerts and a tested backup restore
- [ ] Committed

**If the agent gets stuck:** slow pages → [[Performance Budgets and Measurement Recipes]]. Contrast or focus issues → [[Accessibility Checklist]].

---

## Phase 7 — Launch
**Goal:** live, taking real payments, launch plan running, support ready.
**Time:** ~1–1.5 h of agent work + ~2–3 h of yours.

> [!todo] You do this
> - Review and publish the privacy policy, terms, refund policy and cookie banner (if non-essential cookies), checking UK, EU and US requirements that apply to you.
> - Switch payments to **live mode**, make one real purchase yourself and refund it.
> - Email the waitlist, post your launch, and monitor errors for the day.

```text
Phase 7 of "Track - Launch a SaaS with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Release Readiness Checklist - Any App" (core and Website / web app add-on), "Legal and Ops for Indie Software", "Web Analytics, Privacy and Cookie Consent", "Launch Plan Template", "Customer Support and Refunds Playbook". Use prompts A2, B1, C2 and C3 from "Prompt Library - Launch, Grow and Sell Prompts".

Build: sales page from the waitlist page; drafts of privacy, terms and refund pages marked [CHECK] where law differs by region; dated launch plan; 10 support macros; v1.0.0 changelog; Release Readiness as a pass/fail table.
Constraints: no invented testimonials or numbers; no dark patterns in pricing or cancellation.
Proof before stopping: the filled checklist; build output of the sales page; drafts saved in docs/.
```

**Check gate (final launch checklist)**
- [ ] Release Readiness core list and web add-on pass; Web app release-level DoD passes
- [ ] Paid features enforced on the server; webhooks idempotent
- [ ] Legal pages live and linked in the footer
- [ ] Live payment and refund tested
- [ ] Monitoring, backups and support email in place
- [ ] `v1.0.0` tagged with changelog

**If the agent gets stuck:** tax questions → [[VAT and Sales Tax for Software Sellers]], [[US Sales Tax Deep Dive for Selling Direct]]. Hosting bill shocks → [[Postmortems - Platform Shutdowns, API Pricing and Bill Shocks]].

---

## Doing it without an AI?
Follow the same seven phases. Each phase prompt doubles as a task list: read the named notes, build what it lists, and produce the same proof before ticking the gate. Expect about 6–8 weeks part-time.

## Matching kickoff prompt
Phase 1's prompt is the short form. The full one is **"4. Web app / SaaS"** in [[Prompt Library - Kickoff Prompts per Project Type]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Building before talking to users | Phase 1 and phase 3 both need real users. |
| Paywall only in the UI | Check the plan on every server call. |
| Trusting the checkout redirect | Billing state only from verified webhooks. |
| Applying for payments at launch | Apply in phase 1. |
| No account deletion | Needed under GDPR (UK/EU) and some US state laws. |

## Unverified / changes fast
- Payment provider fees, country availability and tax rules change; check the linked notes' `verified:` dates.
- Time estimates assume one core job and one paid plan.

## Sources
- Vault notes linked above and `Starters/nextjs-saas-app` (read 2026-12-02).

## Related
- [[Prompts and Tracks MOC]] · [[Prompt Library - Kickoff Prompts per Project Type]] · [[Prompt Library - Launch, Grow and Sell Prompts]]
- [[Web Development MOC]] · [[Backend & Data MOC]] · [[Selling Apps MOC]] · [[Starters Index]]
