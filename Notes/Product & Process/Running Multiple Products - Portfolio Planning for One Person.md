---
created: 2026-12-01
updated: 2026-12-01
tags: [product, portfolio, planning, focus, maintenance]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How one person runs several apps, bots, games or tools at once without stalling all of them: portfolio roles (grow, sustain, maintain, incubate, sunset review), a monthly hours budget with a maintenance floor per product, the yearly platform obligations each product type carries, shared infrastructure that lowers cost per product, a quarterly portfolio review, money and business-structure notes for UK / US / EU, a tested portfolio script, and worked examples for a mixed bot-tool-Roblox portfolio and a three-app mobile studio."
use-when: ["running two or more live products alone", "deciding which product gets this month's hours", "starting a new product while others are live", "planning the maintenance work each product needs every year", "choosing what to sell, hand over or shut down in a portfolio"]
stack: [python, github, obsidian]
level: intermediate
verified: 2026-12-01
---

# Running Multiple Products - Portfolio Planning for One Person

> [!summary] TL;DR
> - **One product grows at a time.** Give exactly one product the **grow** role per quarter (about half the hours). Others **sustain** (small improvements), **maintain** (keep alive only), **incubate** (one new bet, time-boxed) or go to **sunset review**.
> - **Every live product has a maintenance floor**: dependency updates, store and API rule changes, certificates, support. Budget it first (2–4 hours a month per simple product, more for bots and live games), then split what's left.
> - **Know the yearly obligations**: Google Play target-API deadline, Apple SDK minimums, Discord API and intent changes, Chrome extension policies, Roblox policy updates, code-signing renewals, tax and data-protection admin. Put them in one calendar.
> - **Share infrastructure** to cut cost per product: one merchant-of-record account, one licence system, one support inbox with tags, one analytics set-up, one release pipeline template, one status page.
> - **Review quarterly** with numbers: net revenue per hour, trend, users, support load and strategic fit. Products with low revenue, few users and a falling trend get a written decision: improve, sell, hand over or shut down.
> - **Money and structure**: concentration risk matters (one platform rule change can remove most income); in the UK one sole trader can run several trades, in the US one LLC or several, in the EU it varies.

## Use this note when

- You run (or are about to run) more than one product.
- Every product is "almost there" and none moves.
- A new idea tempts you while older products need care.

Read instead:
- One product's weekly rhythm → [[Solo Dev Weekly Operating System]].
- Prioritising inside one product → [[Prioritisation Frameworks]].
- Focus, hours and burnout → [[Focus, Time and Burnout for Part-Time Devs]].
- Finishing or killing a single project → [[Finishing, Shipping and Killing Projects]].
- Selling a product → [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]].

## 1. Why portfolios stall

| Symptom | Cause | Fix |
|---|---|---|
| Every product gets a few hours; none ships anything meaningful | Even split of time | One grow product per quarter |
| Maintenance emergencies eat the month | Obligations not planned | Maintenance floor + obligations calendar |
| New ideas keep starting | Novelty beats maintenance | One incubate slot, time-boxed, with a kill date |
| Support for old products interrupts new work | No support windows or self-service | Batched support, FAQ, macros |
| Revenue concentrated in one product on one platform | No risk view | Concentration check in the quarterly review |
| Context switching | Different stacks per product | Shared stack and templates |

## 2. Portfolio roles

| Role | Share of hours | What happens | Exit from the role |
|---|---|---|---|
| **Grow** | ~50–55% | Roadmap features, marketing, experiments | Quarterly review picks a new grow product |
| **Sustain** | ~10–15% each | Small improvements, fixes, light marketing | Trend falls → maintain |
| **Maintain** | Floor only | Dependencies, store/API compliance, critical bugs, support | No users or revenue → sunset review |
| **Incubate** | ~15% (one only) | A new product to a validation gate | Gate passed → becomes a portfolio product; failed → stop |
| **Sunset review** | Floor until decided | Decide: improve, sell, hand over, shut down | Decision recorded and executed |

The roles are reviewed **quarterly**, not weekly. Changing the grow product every week is the same as having none.

## 3. The hours budget

1. **Total hours available** next month, honestly (see the time audit in [[Focus, Time and Burnout for Part-Time Devs]]).
2. **Subtract maintenance floors** for each live product.
3. **Split the rest** by role shares.
4. **Protect** the grow product's hours as maker blocks.

Maintenance floor by product type (starting points; adjust with your own data):

| Product type | Floor (hours/month) | What it covers |
|---|---|---|
| Windows tray tool / desktop utility | 2–3 | Dependency and .NET updates, Windows changes, support, signing renewals |
| Browser extension | 2–3 | Browser API changes, store policy reviews, permission audits |
| CLI tool | 1–2 | Dependency bumps, issues, release |
| Discord bot | 4–8 | Uptime, API changes, intents, shard growth, abuse handling, support server |
| SaaS / web app | 4–8 | Security updates, uptime, backups, billing issues, support |
| Mobile app | 3–6 | OS releases, SDK minimums, store reviews, crash fixes |
| Roblox experience | 4–10 | Live-ops cadence, exploit fixes, policy and age-rating changes |
| Premium PC game (post-launch) | 2–6 | Patches, store sales setup, community |

## 4. Yearly platform obligations calendar

Put every product's obligations in one calendar with reminders a month ahead. Dates shift each year; confirm with the platform.

| Obligation | Applies to | When (typical) | Check |
|---|---|---|---|
| Google Play target API level requirement | Android apps | Each year, usually with an end-of-August deadline for updates | Play Console policy page |
| Apple minimum SDK / Xcode for uploads | iOS/macOS apps | Each spring after the autumn OS release | Apple developer news |
| Apple and Google developer programme renewals / verification | Mobile | Yearly (Apple membership) / ongoing (Google verification) | Accounts |
| Code-signing certificate renewal | Desktop apps | Certificate expiry (often 1–3 years); Azure Trusted Signing monthly billing | Certificate dates |
| Discord API version and policy changes, privileged-intent review at growth thresholds | Bots | As announced; review at 10,000 users (since 2026-06-10) | Discord developer changelog ([[Discord Bot Architecture and Scaling]]) |
| Chrome Web Store policy updates, Manifest V3 changes | Extensions | As announced | Chrome developer blog |
| Roblox policy and age-rating questionnaires, monetisation rules | Roblox | As announced; several changes in 2025–2026 | [[Roblox Platform Changes and Roadmap 2025-2027]] |
| Steam tax interview / bank details, Steam sale submissions | Steam products | Before seasonal sales; on W-8 expiry | Steamworks |
| Domain and TLS renewals | Everything with a website | Yearly | Registrar |
| Privacy policy review; data protection fee (UK ICO) | Products with personal data | Yearly | [[GDPR and Data Protection for Small Apps]] |
| Tax returns and payments on account | All | UK: 31 January / 31 July; US: April 15 + quarterly estimates; EU: by country | [[UK Tax and Business Basics for Selling Software]] |
| Dependency and licence audit | All | Quarterly | [[Dependency and Supply-Chain Hygiene]] |

## 5. Shared infrastructure

| Shared piece | Saves | Notes |
|---|---|---|
| One merchant-of-record account with several products | Tax, payouts, one dashboard | Most MoRs support many products per account ([[Payment Providers Compared - Fees Table]]) |
| One licence system with product IDs | One key format, one server | [[Licence Server and Activation Backend]] |
| One support inbox with per-product tags and macros | Context switching | [[Customer Support and Refunds Playbook]] |
| One analytics approach (same event names where possible) | Comparable metrics | [[Product Metrics for Solo Builders]] |
| One release pipeline template | Repeatable releases | [[Template - GitHub Actions Release Pipeline for a Windows App]] |
| One status page with components per product | Incident comms | [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]] |
| One website with product pages | SEO, cross-links | A product family page helps cross-selling |
| One shared component/library repo | UI consistency, fewer bugs | Only when two or more products really use it |
| One stack per product type | Less relearning | e.g. all desktop tools in .NET/WPF, all bots in TypeScript |

Shared infrastructure has a cost: a broken shared licence server breaks every product. Monitor shared pieces most closely.

## 6. The quarterly portfolio review

Prepare a table with the last 90 days per product:

| Product | Stage | Net revenue (90d) | Build hours | Support hours | Net revenue per hour | Trend vs previous 90d | Active users | Strategic fit (1–5) | Current role |
|---|---|---|---|---|---|---|---|---|---|

Questions:
1. Which product most deserves the **grow** role next quarter? (Highest upside, not highest current revenue.)
2. Which sustain products' trend fell? Move to maintain?
3. Which products meet the **sunset review** trigger (low revenue, few users, falling trend, or no fit)?
4. Is the incubate product at its gate? Pass or stop.
5. **Concentration:** what share of revenue comes from one platform? If over ~70%, what would a rule change do?
6. What shared infrastructure failed or cost time?
7. What one obligation is coming next quarter for each product?

Record decisions with dates in each project note ([[Solo Dev Weekly Operating System]] has the project-note template).

## 7. Code: portfolio roles and hours

Run on 2026-12-01 with Python 3.15.0; actual output below. The thresholds are heuristics to start a conversation in the review, not rules.

```python
"""Portfolio review for one person running several products.
Input: one row per product with stage, last-90-day net revenue, build hours,
support hours, and a trend. Output: revenue per hour, a suggested role
(grow / sustain / maintain / sunset review) and an hours budget for next month.
Python 3.10+, standard library only. Heuristics, not truth: the review decides.
"""
from dataclasses import dataclass

MONTH_HOURS = 40          # total product hours available next month
MAINTAIN_FLOOR = 2        # hours/month any live product needs (deps, store rules, support)

@dataclass
class Product:
    name: str
    stage: str            # "pre-launch", "live"
    net_90d: float        # net revenue after fees and refunds, home currency
    build_h_90d: float
    support_h_90d: float
    trend: float          # change in net revenue vs previous 90 days (0.15 = +15 %)
    users_90d: int        # active users / servers / players
    strategic: bool = False   # the bet you have chosen to grow, decided in the quarterly review

def role(p: Product) -> str:
    if p.strategic:
        return "grow"
    if p.stage == "pre-launch":
        return "incubate"
    hours = p.build_h_90d + p.support_h_90d
    rph = p.net_90d / hours if hours else float("inf")
    if p.net_90d < 50 and p.users_90d < 100 and p.trend <= 0:
        return "sunset review"
    if p.trend >= 0.10 and rph >= 25:
        return "sustain+"
    if rph >= 15:
        return "sustain"
    return "maintain"

SHARE = {"grow": 0.55, "incubate": 0.15, "sustain+": 0.12, "sustain": 0.08, "maintain": 0.0, "sunset review": 0.0}

def plan(products):
    roles = {p.name: role(p) for p in products}
    floors = {p.name: MAINTAIN_FLOOR for p in products if p.stage == "live"}
    left = MONTH_HOURS - sum(floors.values())
    weights = {n: SHARE[r] for n, r in roles.items()}
    wsum = sum(weights.values()) or 1
    budget = {n: round(floors.get(n, 0) + left * w / wsum, 1) for n, w in weights.items()}
    return roles, budget

if __name__ == "__main__":
    ps = [
        Product("Clipboard tray tool", "live", 2400, 30, 12, 0.04, 3100),
        Product("Moderation Discord bot", "live", 3900, 60, 35, 0.22, 2200, strategic=True),
        Product("Recipe web app", "live", 30, 6, 2, -0.30, 60),
        Product("Roblox obby", "live", 610, 20, 4, 0.12, 9000),
        Product("Habit tracker (Expo)", "pre-launch", 0, 25, 0, 0.0, 40),
    ]
    roles, budget = plan(ps)
    print(f"{'product':<24}{'net/hr':>8}  {'role':<14}{'hours next month':>17}")
    for p in ps:
        hrs = p.build_h_90d + p.support_h_90d
        rph = f"{p.net_90d / hrs:,.0f}" if hrs else "-"
        print(f"{p.name:<24}{rph:>8}  {roles[p.name]:<14}{budget[p.name]:>17}")
    print(f"total {sum(budget.values()):.1f} of {MONTH_HOURS} h")
```

```text
product                   net/hr  role           hours next month
Clipboard tray tool           57  sustain                     4.8
Moderation Discord bot        41  grow                       21.6
Recipe web app                 4  sunset review               2.0
Roblox obby                   25  sustain+                    6.3
Habit tracker (Expo)           0  incubate                    5.3
total 40.0 of 40 h
```

Reading it:
- The Discord bot is the chosen grow product, so it gets about half the hours even though the tray tool earns more per hour. Grow is about upside.
- The recipe web app hits the sunset-review trigger (tiny revenue, few users, falling). It keeps its 2-hour floor until a decision is written.
- A real review would also check the bot's maintenance floor (bots need more than 2 hours); set per-product floors in your copy.

## 8. Money, risk and business structure

### Concentration risk

| Risk | Example | Mitigation |
|---|---|---|
| Platform rule change | Store fee change, API removal, policy ban | Sell through more than one channel where possible; own the customer email list |
| Payment provider exit | A provider closing to new stores (as happened with Lemon Squeezy in 2026) | Licence system independent of the provider ([[Licensing and Anti-Piracy]]) |
| Single-product dependence | 80% of income from one bot | Grow a second product only when the first is stable |
| Seasonal income | Roblox events, Steam sales | Cash buffer of 3–6 months of costs |

### Structure side by side

| | UK | US | EU |
|---|---|---|---|
| Several products as one person | One sole trader can carry on several trades; they may be one trade or separate trades for tax (affects losses and allowances; ask an accountant) | One sole proprietorship can file one Schedule C per business; an LLC can hold many products | Usually one self-employed registration covering activities; some countries need each activity registered |
| Limited liability | One Ltd holding all products is common | One LLC for all, or separate LLCs for risky products | GmbH/SARL/BV etc.; cost and admin higher than UK Ltd |
| Bookkeeping | Tag income and costs per product even if one trade | Same; separate Schedule Cs if separate businesses | Same |
| Selling one product later | Asset sale out of the business | Asset sale; separate LLC makes a share sale possible | Depends on structure |

Tag every transaction with a product code from day one. It makes the quarterly review possible and makes selling one product later much easier.

## Decision guide: what to do with a sunset-review product

| If the product… | Then… | Read |
|---|---|---|
| Makes steady profit but takes hours you need elsewhere | Sell it | [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]] |
| Has loyal users but little revenue | Hand over to a maintainer or open-source it | [[Finishing, Shipping and Killing Projects]] · [[Open Source, Closed Source and Licences]] |
| Has a fixable activation or retention problem, and fits the portfolio | Give it one quarter as the grow product with a measurable goal | [[Customer Research After Launch - Research Ops for One Person]] |
| Runs on a platform that is closing or changing badly | Shut down with notice and refunds where owed | [[Finishing, Shipping and Killing Projects]] |
| Costs almost nothing and harms nothing | Leave on maintain, but cut its floor (fewer platforms, no new features) | — |
| Has personal data and no time for security updates | Shut down or hand over; unmaintained products holding data are a liability | [[GDPR and Data Protection for Small Apps]] |

Write the decision, the date and the reason in the project note. A product left in sunset review for two quarters has, in practice, been decided by default.

## 9. Adding a new product to a portfolio

Gate before starting a new product while others are live:

- [ ] The grow product hit its quarter's goal, or the quarterly review chose to switch.
- [ ] The new idea passed validation ([[Validating App Ideas]]).
- [ ] It uses the shared stack and infrastructure, or there is a written reason not to.
- [ ] The incubate slot is free (only one at a time).
- [ ] Its maintenance floor after launch fits next year's hours.
- [ ] A kill date for the incubation is in the calendar.

## 10. Support across a portfolio

Support is the cost that grows quietly with every product. Plan it like a product of its own.

| Lever | What to do | Effect |
|---|---|---|
| **One inbox, tagged per product** | Route every product's support address and contact form to one inbox; tag on arrival | One place to check; per-product counts for the review |
| **Response targets per role** | Grow: same or next day. Sustain: within 2 working days. Maintain: within 5 working days. State them on each support page | Honest expectations; no guilt about slower replies on maintain products |
| **Saved replies (macros)** | One set per product plus shared ones (refunds, licence recovery, "we've noted this") | 30–60% of replies become one click ([[Customer Support and Refunds Playbook]]) |
| **Self-service first** | FAQ, known-issues page, licence recovery page, status page | Fewer tickets per user |
| **Batching** | Two fixed support windows a week (e.g. Tuesday and Friday evenings) except SEV1/SEV2 | Protects maker blocks |
| **Community help** | Discord support channels with helpful-member roles for bots and games | Users answer each other; you moderate |
| **Hand-off** | A part-time contractor or community moderator for first-line support | Frees hours once support exceeds ~4–6 hours a week |

When to hire help (heuristics):
- Support plus maintenance floors take more than about a third of your monthly product hours for two months in a row.
- Response targets are missed regularly on the grow product.
- One product's revenue covers the cost of a few hours of help a week with margin.

What to hand off first: licence recovery and refund requests with clear rules, first-line triage with macros, community moderation. Keep for yourself: anything touching code, data access or money decisions until trust and processes are proven. Give helpers the least access they need ([[Working with Collaborators and Freelancers]]).

## 11. Cross-promotion and product families

| Approach | Fits | Watch out for |
|---|---|---|
| **Family website** ("Tools by {studio}") with one page per product | Desktop tools, extensions, CLIs | Each product still needs its own clear landing page |
| **"More from this developer"** in About or Help menus | Desktop and mobile apps | Keep it out of the main workflow; no pop-ups |
| **Shared newsletter** with a section per product | Products with overlapping audiences | People subscribed for one product; let them choose topics |
| **Bundle pricing** | Products bought by the same people | Bundle maths in [[Bundles and Sales Events]] |
| **Cross-promotion in Discord bots** | Bots serving the same server owners | Discord rules on unsolicited messages; never DM members to advertise |
| **Roblox cross-promotion** | Games for the same players | Roblox rules on links and promotions; use in-experience teleports or groups only where allowed |

Rule: cross-promote only where the audiences genuinely overlap. A Roblox audience and a B2B SaaS audience don't.

## 12. Quarterly portfolio review template

```markdown
# Portfolio review — {YYYY} Q{n} — {date}

## Numbers (last 90 days)
| Product | Role | Net revenue | Build h | Support h | Net/hour | Trend | Users | Fit 1–5 |
|---|---|---|---|---|---|---|---|---|

## Concentration
- Largest product share of revenue: {x}%
- Largest platform share of revenue: {y}% ({platform})
- What happens if that platform changes fees or rules? {one line}

## Decisions
- Grow next quarter: {product} — goal: {one measurable outcome}
- Sustain: {products}
- Maintain: {products}
- Incubate: {product} — gate: {criteria} — kill date: {date}
- Sunset review: {product} → decision: improve / sell / hand over / shut down — by {date}

## Obligations next quarter
| Date | Product | Obligation |
|---|---|---|

## Shared infrastructure
- Failures or time sinks: …
- One improvement: …

## Hours plan for next month
(paste portfolio.py output, adjusted)
```

Keep each review in `Projects/` (or your project folder) with the date in the file name, so decisions and their reasons are traceable a year later.

## 13. Signals that a product should change role mid-quarter

Roles are quarterly, but some events justify an early change:

| Event | Change |
|---|---|
| A platform policy threatens a product's core feature | Pull hours to it as a temporary grow product until compliant |
| A SEV1 repeats on a maintain product | Temporary sustain budget to fix the cause |
| The grow product hits its quarter goal early | Bank the hours or start the next roadmap item; don't start a new product |
| An acquisition offer arrives for a product | Treat as a sunset-review decision with numbers ([[Selling Your App or Software Business - Valuation, Marketplaces and Handover]]) |
| Burn-out signs | Cut every product to floors for two weeks ([[Focus, Time and Burnout for Part-Time Devs]]) |

## What great looks like

- [ ] Every product has a role, reviewed quarterly.
- [ ] Monthly hours budget with maintenance floors first.
- [ ] One obligations calendar covering every product's platform deadlines, renewals and tax dates.
- [ ] Shared MoR, licence system, support inbox and release template where they fit.
- [ ] Revenue and costs tagged per product.
- [ ] Sunset-review products have a written decision and date.
- [ ] Concentration risk checked each quarter.
- [ ] Only one incubating product, with a kill date.

## Worked example 1: a bot, a tray tool, a Roblox game and two side projects

- Portfolio as in the script: moderation Discord bot (grow), clipboard tray tool (sustain), Roblox obby (sustain+), recipe web app (sunset review), habit tracker in Expo (incubate).
- Hours: 40 a month around a day job.
- Calendar for Q1 2027: Discord intent review if the bot crosses 10,000 servers' users; Roblox policy check; code-signing renewal for the tray tool in February; UK Self Assessment on 31 January (or US quarterly estimate on January 15, or the EU country's deadline).
- Decision on the recipe app: open-source and hand over to a contributor (see [[Finishing, Shipping and Killing Projects]]), freeing its 2-hour floor.
- Shared pieces: one MoR account sells the tray tool and the bot's yearly plans; one support inbox with tags `bot`, `tray`, `roblox`; one status page with three components.
- Result after the quarter: bot premium MRR up, tray tool steady with one release, Roblox obby ran one event; habit tracker reached its validation gate and passed.

## Worked example 2: a three-app mobile studio

- Products: a habit tracker (subscription), a workout log (one-time unlock), a pomodoro timer (ads + remove-ads IAP). All Expo apps sharing one component library.
- Obligations: each app needs the yearly Android target-API update and Apple SDK minimum; doing all three in one "platform week" every August saves hours versus three separate scrambles.
- Review: the pomodoro timer earns little per hour and its ad income fell; it moves to maintain, with ads removed to cut SDK maintenance and privacy work ([[Mobile Ad Monetisation]]).
- Grow: the habit tracker (highest retention and subscription upside).
- Structure: a UK seller runs all three as one sole-trader business with product tags; a US seller uses one LLC; an EU seller registers one self-employed activity and tags products.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Splitting time evenly | Nothing grows | One grow product |
| Forgetting maintenance in estimates | Emergencies eat the plan | Floors first |
| Recommending a new stack per product | Context-switch cost | Shared stack per product type |
| Ranking only by revenue | Ignores upside and fit | Use trend, users and strategic fit too |
| Treating a stalled product as free to keep | Floors, risk and attention cost | Sunset review with a decision |
| Ignoring platform deadlines | App removals, broken bots | Obligations calendar |

## FAQ

**How many products can one person run?**
It depends on floors: three or four simple tools are manageable; two live services (bot + SaaS) can fill a part-time week on their own.

**Should the highest earner always be the grow product?**
No. Grow the product with the best upside per hour; sustain the cash cow.

**What if two products share most of their code?**
Treat the shared library as infrastructure with its own small budget and tests.

**When do I hire help?**
When support or maintenance floors exceed what you can do in the hours you have, a part-time contractor for support or ops is often the first hire ([[Working with Collaborators and Freelancers]]).

**Do I need a separate company per product?**
Usually not at small scale. Tag products in the books; consider separate entities for high-risk products or before selling one.

## Pitfalls

- **Incubating two things at once.**
- **No obligations calendar:** one missed target-API deadline blocks app updates.
- **Shared infrastructure with no monitoring.**
- **Letting a sunset-review product sit for quarters.**
- **Cross-promoting irrelevant products** in each app's UI.
- **Not tagging revenue per product,** then guessing in the review.

## Unverified / changes fast

- Platform obligation dates (Google Play target API deadline, Apple SDK minimum dates) shift yearly; not re-checked on 2026-12-01.
- Discord privileged-intent review at 10,000 users since 2026-06-10: as recorded in [[Product & Process MOC]] (re-checked there on 2026-12-01).
- UK "one trade or several trades" treatment depends on facts; ask an accountant.
- Maintenance floors are starting points from experience, not measured benchmarks.

## Real-world references

- [[Solo Dev Weekly Operating System]] — weekly rhythm and project notes.
- [[Weekly and Monthly Review Template]] — monthly and quarterly review prompts.
- [[Indie Desktop App Case Studies]] — developers running product families.
- [[Roadmaps and Release Planning]] — Now/Next/Later per product.

## Sources

- No new web claims in this note; platform obligations reference the linked notes and each platform's own documentation pages (checked in those notes, 2026-11).

## Related

- [[Product & Process MOC]]
- [[Solo Dev Weekly Operating System]]
- [[Prioritisation Frameworks]]
- [[Focus, Time and Burnout for Part-Time Devs]]
- [[Finishing, Shipping and Killing Projects]]
- [[Weekly and Monthly Review Template]]
- [[Roadmaps and Release Planning]]
- [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]]
- [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]]
- [[Customer Research After Launch - Research Ops for One Person]]
- [[Platform Risk - Surviving API, Policy and Store Changes]] — dependency register and deadline calendar per product
- [[Technical Debt Budgeting and Refactoring Plans for Solo Products]] — maintenance floors as a debt budget
