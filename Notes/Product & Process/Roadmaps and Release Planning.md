---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, roadmap, releases]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How a solo developer plans what ships after the MVP: Now/Next/Later public roadmap, private version plan with exit criteria, release cadences, solo Shape Up cycles, release and QA gates (G0–G5), roadmap templates for desktop apps, mobile apps, web/SaaS, Discord bots, indie games and Roblox experiences, staged rollouts, a year plan in real hours, and worked examples for a web app and a Discord bot."
use-when: ["planning the next few versions of an app or game", "writing a public roadmap", "choosing how often to release", "turning a backlog into versions 0.1 to 1.0", "users keep asking 'when is X coming?'"]
level: intermediate
---

# Roadmaps and Release Planning

> [!summary] TL;DR
> - Use **Now / Next / Later** (plus **Not planned**). Only **Now** has a version number; nothing public has a date.
> - Plan versions as **themes with an appetite** ("0.3 — Import, 2 weeks"), not as lists of 20 features.
> - Pick a **cadence**: *when ready* (early 0.x), a **release train** (every 2–4 weeks, ship whatever's done), or **seasonal/live-ops** (games, Roblox updates).
> - Solo **Shape Up**: a 4–6 week bet, then a **cool-down week** for bugs, feedback and rest; pick the next bet at the monthly review.
> - Keep a **public changelog** page next to the roadmap: it proves the roadmap moves.

## Use this note when
- The MVP is out (or nearly) and you need to decide what comes after.
- You want a roadmap page for users or a Discord pin.
- You're choosing a release rhythm.

Read something else if: cutting the first version → [[MVP Scoping and Estimation]]; ranking items → [[Prioritisation Frameworks]]; version numbers and notes → [[Versioning, Changelogs and Release Notes]]; post-launch price or plan changes → [[Post-Launch Updates and Pricing Changes]]; game live-ops in depth → [[Retention Mechanics That Work]].

## 1. Roadmap formats

| Format | What it shows | Good for | Risk |
|---|---|---|---|
| **Now / Next / Later** | Order and confidence, no dates | Solo products, public pages | People still ask "when?" |
| **Theme roadmap** | Problems you'll work on ("Faster setup", "Sharing") | Communicating direction | Vague if themes are fuzzy |
| **Timeline (Gantt)** | Dates per item | Fixed external deadlines (an event, a store feature) | Every slip is a broken promise |
| **Version plan** | Which version gets which theme | Your private planning | Over-planning far versions |

Sensible solo default: **private version plan + public Now/Next/Later**.

## 2. Now / Next / Later template

```markdown
# <Product> roadmap   (updated 2026-11-27)

## Now — building (0.4)
- **Sharing**: share a recipe with a link.

## Next — planned
- Servings scaler
- Import/export as JSON

## Later — ideas, may change
- Shopping list from a recipe
- Offline cook mode

## Not planned (and why)
- Native mobile apps — the web app installs as a PWA; one-person project
- Social feed — recipes stay private by design

Vote or suggest: <feedback board link>   ·   What shipped: <changelog link>
```

Rules:
- **Now** = 1 theme (2 max). **Next** = 3–5 items. **Later** = anything, clearly labelled "may change".
- **No dates in public.** Say "Now", "Next", "Later".
- Move items **between** columns at the monthly review, not ad hoc.
- Link every item to its feedback-board post so voters get notified.

## 3. Version plan (private): 0.1 → 1.0

Plan each version as **one theme + an appetite + an exit criterion**.

| Version | Theme | Appetite | Exit criterion (ship when…) |
|---|---|---|---|
| 0.1 | Core job works for me | 3 weeks | I use it daily for a week |
| 0.2 | First testers | 2 weeks | 5 testers installed, no P0 bugs |
| 0.3 | Setup takes < 2 min | 2 weeks | Activation ≥ 60% of testers |
| 0.4 | Sharing | 3 weeks | A shared link opens the recipe for a logged-out visitor on phone and desktop |
| 0.5 | Release readiness | 2 weeks | Signed installer, auto-update, store page |
| 1.0 | Public launch | 1 week + launch | Ship checklist passes ([[Finishing, Shipping and Killing Projects]]) |
| 1.x | Feedback-driven | Monthly bets | RICE top items ([[Prioritisation Frameworks]]) |

Only plan 2–3 versions in detail; beyond that, just themes.

### Story map slicing
Lay the user journey left to right, stories under each step, then draw lines for releases:

```text
Journey:   Sign up → Add recipe → Cook → Adjust → Share
           ───────────────────────────────────────────────────
0.1        email    paste link  card    —        —
0.3        Google   auto-import cook mode scaler  —
0.4        —        —           —       —        share link
1.x        —        photo/OCR   timers  units    household lists
```

Each row must be usable end to end — that's the vertical-slice rule applied to versions ([[MVP Scoping and Estimation]]).

## 4. Release cadence

| Cadence | How | Good for | Watch out |
|---|---|---|---|
| **When ready** | Ship when the version's exit criterion passes | 0.x, small testers group | Can drift without a deadline |
| **Release train** | Fixed dates (e.g. every 2nd Sunday); whatever's done ships, unfinished waits | Steady 1.x apps | Needs feature flags or branches for unfinished work ([[Configuration and Feature Flags]]) |
| **Seasonal / live-ops** | Content drops on a calendar (events, seasons, weekly updates) | Games, Roblox experiences | Burnout; plan cool-downs |
| **Continuous** | Every merged change deploys | Websites, web apps | Need good tests and rollback |

**Solo defaults:**
- Desktop utility: when ready during 0.x, then a **monthly train** for 1.x, with patch releases any time for P0/P1 bugs.
- Website / web app: continuous deploys, user-visible changes batched into a monthly changelog post.
- Roblox game: regular content updates are common in the genre; pick a rhythm you can sustain (e.g. every 2 weeks) and announce it ([[Roblox Platform Changes and Roadmap 2025-2027]], [[Trending Genres and Top Games 2025-2026]]).

## 5. Solo Shape Up cycle

Shape Up (Basecamp) uses fixed-length cycles with variable scope: small batches of 1–2 weeks and big batches of 6 weeks for a small team, followed by cool-down, with a betting table that picks the next work and a circuit breaker that stops unfinished work rather than extending it.

**Solo version:**

```text
Week 1–4 (or 1–6): BET — one theme, scope flexes, no new ideas added
Week 5 (or 7):     COOL-DOWN — bugs, feedback replies, small polish, docs, rest
Monthly review:    BETTING — pick the next bet from shaped pitches
```

**Pitch template (shape before you bet):**

```markdown
## Pitch — <theme>
Problem: <with feedback links>
Appetite: <2 / 4 / 6 weeks>
Solution sketch: <bullets or a fat-marker sketch>
Rabbit holes: <unknowns to spike first>
No-gos: <what we won't do in this bet>
```

At the end of the bet, **ship what's done, cut the rest** — the circuit breaker. If the theme still matters, re-pitch it; don't roll it over automatically.

## 6. Talking about dates

| Audience | Say |
|---|---|
| Public roadmap | "Now / Next / Later" — no dates |
| Paying users asking about a specific feature | "It's in Next. I'll post in `#announcements` when it's in beta." |
| Pre-order / founder buyers | A **ship-by date with a refund promise**, set at the pessimistic estimate ([[Validating App Ideas]]) |
| Platform deadline (store event, holiday) | A date, with the scope you'll cut to hit it |
| Yourself | Appetite + exit criterion |

When something slips: say so early, say what you cut, give the new order (not a new date).

## 7. Public changelog page

A web page (or GitHub Releases, or an itch.io devlog) listing releases newest first, in user language, generated from or matching CHANGELOG.md ([[Versioning, Changelogs and Release Notes]]).

```markdown
# What's new in <Product>

## 0.4 — Sharing (2026-12-14)
Share any recipe with a link. Everything else you save stays private.
- Fixed: images missing for recipes from some sites.

## 0.3 — Faster import (2026-11-30)
Paste a link and the recipe card is ready in about three seconds.
```

Link it from the app's Help menu, the roadmap, the store page and the Discord announcements channel. It turns "is this abandoned?" into "this ships every few weeks".

## 8. Tools

| Need | Tool |
|---|---|
| Private version plan | A note in `Projects/` or GitHub milestones ([[Solo Planning and Task Management]]) |
| Public roadmap | A page on your site, a pinned Discord post, GitHub Projects (public), or a voting board with a roadmap view (Canny, Fider) |
| Public changelog | GitHub Releases, a docs-site page, itch.io devlog |

## 9. A 12-month outline in real hours

Roadmaps fail when they're planned in ideal weeks. Start from the hours you'll actually have ([[Focus, Time and Burnout for Part-Time Devs]]) and fit bets into them.

```markdown
## Year plan — <product> — <year>
Effective hours available: <weekly hours × working weeks × 0.7> = __ h
Fixed costs: support 15% (__ h), maintenance/compat 10% (__ h)
Left for bets: __ h  →  __ bets of ~<30–40> h each

| Quarter | Bet(s) | Hours | Exit criterion | Known calendar constraints |
|---|---|---|---|---|
| Q1 | | | | exams / holidays / platform events |
| Q2 | | | | |
| Q3 | | | | |
| Q4 | | | | Black Friday, Christmas sale, winter events |
```

If the bets don't fit, cut bets — don't shrink support and maintenance to make room. A product with unanswered support looks abandoned faster than one with fewer features.

## 10. Calendar dates worth planning around

Dates and events move; confirm each year (**unverified** list for 2027 planning).

| When (typical) | Event | Matters for |
|---|---|---|
| Late Nov | Black Friday / Cyber Monday | Discounts on paid utilities ([[Bundles and Sales Events]]) |
| Late Dec | Christmas holidays, Steam Winter Sale | Roblox traffic peaks; desktop sales |
| Feb, Jun, Oct | Steam Next Fest (demo festivals) | Games with a Steam page |
| Late Jun–early Jul | Steam Summer Sale | Steam products |
| School holidays (dates differ: UK half-terms, US spring break, EU summer) | More young players online | Roblox updates and events |
| Oct (Halloween), Dec (winter) | Seasonal events | Roblox live-ops themes |
| Windows feature update (yearly) | New Windows release in autumn | Compatibility testing of desktop utilities |
| Major iOS / Android releases (usually Sep–Oct) | API, permission and store-rule changes | Mobile apps and PWAs ([[Mobile Testing in Depth]]) |

## 11. Shipping unfinished work safely (flags and branches)

A release train only works if unfinished features can ride along switched off.

| Technique | Solo set-up | Use for |
|---|---|---|
| **Feature flag in settings file** | `"features": { "sharedLists": false }`, read at startup | Hiding a half-done UI |
| **Beta channel flag** | Update feed `beta` vs `stable`; testers opt in | Letting testers try it ([[Running a Beta Programme End to End]]) |
| **Short-lived branch** | One branch per bet, merged weekly behind a flag | Avoiding a month-long divergence |
| **Roblox: attribute or config module** | `Config.Features.Trading = false` checked server-side | Pre-shipping event content and switching it on live |

Delete each flag within one or two releases of turning it on for everyone; stale flags turn into bugs ([[Configuration and Feature Flags]]).

## 12. Roblox live-ops calendar template

```markdown
## Live-ops — <game> — <quarter>
Cadence: content update every 2 weeks (Sat 16:00 UTC — pick a slot that suits your players' time zones), hotfixes any time
| Date | Update | Type | Content | Prep starts |
|---|---|---|---|---|
| <date> | U12 | Content | 3 new fish, new area | 2 weeks before |
| <date> | U13 | Event | Halloween — limited lure, event currency | 4 weeks before |
| <date> | — | Cool-down | Bugs, balance, analytics review | — |
Rules: no new systems in event updates; every 3rd slot is a cool-down.
```

Plan event content a month ahead and pre-ship it behind a flag so the live switch is a config change, not a rushed publish ([[Analytics, Live Ops and Events]]).

## 13. Release and QA gates

A gate is a short list of yes/no checks that must all pass before work moves on. Gates stop the two classic solo failures: building on an unvalidated idea, and shipping a release nobody tested on a real device. Each gate takes 10–30 minutes; write the result in the project note with the date.

| Gate | Between | Must all be true |
|---|---|---|
| **G0 — Worth specifying** | Idea → spec | Evidence from people other than you; a one-sentence promise; kill criteria written ([[Validating App Ideas]]) |
| **G1 — Ready to build** | Spec → build | Spec rubric ≥ 14/20; Won't list ≥ 3; ACs testable; riskiest slice spiked; appetite and circuit breaker set ([[One-Page Spec Template]]) |
| **G2 — Feature complete** | Build → stabilise | Every Must AC passes (automated or manual with notes); no known data-loss bug; flags off for unfinished work |
| **G3 — Release candidate** | Stabilise → release | Zero P0/P1 open; clean install + upgrade from previous version tested; tested on min-spec device/OS; crash reporting on; CHANGELOG + release notes written; rollback plan ready ([[Release Readiness Checklist - Any App]]) |
| **G4 — Staged rollout healthy** | Small ring → everyone | Crash-free rate at or above the previous release; no new P0/P1 from the first ring; support inbox normal |
| **G5 — Done** | Release → next bet | 72-hour watch finished; retro written; roadmap and changelog page updated ([[Finishing, Shipping and Killing Projects]]) |

### QA checks per release type

| Release | Minimum QA before G3 |
|---|---|
| Patch (bug fix only) | Regression test for the bug; smoke test of the 3 core flows; upgrade test |
| Minor (new feature) | All ACs of the feature; smoke test; upgrade test with real old data; accessibility pass on new screens |
| Major / breaking | All of the above + data migration on a copy of real data + backup/restore test + beta ring for ≥ 1 week |
| Roblox content update | Private server test with 2+ players; DataStore migration tested on a test place; mobile layout check; monetisation products tested in Studio test mode |
| Discord bot update | Run in a private test server; permission-missing paths; slash commands re-registered; rate-limit behaviour under a burst |

A smoke test is a written list of 5–10 steps that exercise the core job end to end, done by hand on a real device in under 10 minutes. Keep it in the repo as `docs/SMOKE.md` so an AI agent can also follow it with UI automation where possible ([[Beta Testing and Manual QA]], [[Solo Developer Testing Strategy]]).

### Staged rollouts by platform

| Platform | Mechanism | Solo default |
|---|---|---|
| Desktop (own updater) | Beta channel feed, then stable; some updaters support percentage rollout | Beta channel 3–7 days, then stable ([[Auto-Update Options]]) |
| Microsoft Store | Package flights to selected groups; gradual rollout of submissions | Flight to testers first (check current Partner Center options) |
| Google Play | Internal → closed → open testing tracks; staged production rollout by percentage | 10% → 50% → 100% over a week if crash rate holds |
| Apple App Store | TestFlight; phased release for automatic updates over 7 days | Use phased release for anything touching data |
| Web / SaaS | Feature flags, preview deploys, percentage flags | Flag on for yourself → beta users → everyone |
| Roblox | Publish to a test place first; feature flags in a config module; private servers for testers | Pre-ship behind a server-side flag, switch on at the announced time |
| Discord bot | A second "canary" bot application on a few test servers; then the main bot | Canary for 2–3 days for risky changes |
| Steam | Beta branches (optionally password-protected), then default branch | Public beta branch for big updates |

Platform details change; confirm in each store's documentation before relying on a specific percentage or day count (**unverified** here beyond general knowledge).

## 14. Roadmap templates by product type

Each template lists the usual phases in order, what each phase proves, and the exit criterion. Copy the one that matches and edit the numbers.

### Desktop utility (Windows-first)
| Phase | Proves | Exit criterion |
|---|---|---|
| 0.1 private | Core job works on your machine | Used daily for a week |
| 0.2–0.4 testers | Works on other people's hardware | 5–20 testers, no P0, crash-free sessions ≥ 99% |
| 0.5 release readiness | Can be installed and trusted | Signed installer, auto-update, SmartScreen behaviour checked ([[Code Signing and SmartScreen]]) |
| 1.0 launch | People pay or keep using it | Launch plan done ([[Launch Plan Template]]) |
| 1.x monthly train | Retention and revenue grow | Monthly review metrics |

### Mobile app
| Phase | Proves | Exit criterion |
|---|---|---|
| Internal build | Core loop on real phones (both OSes if targeted) | Smoke test passes on 3+ devices |
| Closed testing / TestFlight | Onboarding and permissions work for strangers | Activation ≥ target; no store-policy blockers ([[Shipping to the App Stores]]) |
| Store launch (phased) | Store listing converts | Crash-free users ≥ previous; rating ≥ 4.0 after 20 reviews |
| Retention bets | Users come back | D7/D30 targets ([[Product Metrics for Solo Builders]]) |
| Platform season | Works on the new OS release | Tested on OS betas before the autumn release |

### Web app / SaaS
| Phase | Proves | Exit criterion |
|---|---|---|
| Waitlist + landing page | Demand | Sign-up rate target ([[Landing Pages That Sell an App]]) |
| Private beta | Core job and activation | ≥ 40% of invitees reach the aha moment |
| Paid beta | Willingness to pay | First 10 paying customers |
| Public launch | Acquisition channel works | One repeatable channel with known cost per signup |
| Expansion | Retention and expansion revenue | Net revenue retention, churn under target |

### Discord bot
| Phase | Proves | Exit criterion |
|---|---|---|
| Test server | Commands work and fail safely | All ACs + permission-missing paths |
| 5–20 friendly servers | Real communities keep it | Servers still active after 2 weeks; command usage per server |
| Public listing | Discovery works | Listed on bot directories; app directory listing if eligible ([[Discord Bot Monetisation and Growth]]) |
| Verification and intents | Can keep growing | App verification has long applied around 100 servers (check the current Developer Portal rule). Privileged intents: since 2026-06-10 review is needed once more than 10,000 unique users can see the app across its servers, and granted access is re-reviewed yearly (Discord docs, checked 2026-12-01). Plan both before they block growth |
| Premium | Willingness to pay | Premium features that cost you money (storage, compute) or save admins time ([[Discord Bot Monetisation and Growth]]) |
| Scale | Stays up | Sharding/hosting plan before it's needed ([[Discord Bot Architecture and Scaling]]) |

### Indie game (Steam or itch.io)
| Phase | Proves | Exit criterion |
|---|---|---|
| Prototype | The core loop is fun | Strangers ask to keep playing |
| Vertical slice | One level/run at final quality | Trailer-ready footage |
| Store page ("Coming soon") | Market interest | Wishlist rate tracked; page live well before launch (Steam requires a minimum "Coming soon" period — check Steamworks docs) |
| Demo + festival | Players finish the demo | Demo playtime and wishlist conversion ([[Marketing an Indie Game]]) |
| Early Access or 1.0 | Players pay and review well | Review score; refund rate |
| Updates | Long tail | Patch cadence, sale calendar ([[Publishing Indie Games]]) |

### Roblox experience
| Phase | Proves | Exit criterion |
|---|---|---|
| Grey-box loop | The 30 seconds of fun | Friends replay unprompted |
| Private test (friends, group) | Saving, servers and mobile UI hold up | No data loss in 20 rejoin tests; 30+ fps on a low-end phone |
| Soft launch (small ad spend or sponsored test) | Retention | D1 and session-length targets ([[Analytics, Live Ops and Events]]) |
| Content cadence | Players return for updates | Update-day concurrent users vs baseline |
| Events and monetisation tuning | Sustainable revenue | Revenue per visit, payer conversion within policy ([[Monetisation Policy, Safety and Age Rules]]) |

If D1 retention is far below target at soft launch, fix the loop before adding content — content does not rescue a weak loop ([[Discovery and the Algorithm]]).

## 15. What great looks like (a roadmap an AI can execute from)

- [ ] Public Now/Next/Later/Not planned, dated "updated", with no delivery dates.
- [ ] Private plan: next 2–3 versions, each = theme + appetite + exit criterion + gate list.
- [ ] Every Now item links to a spec or pitch; every Next item to a feedback thread or metric.
- [ ] Cadence written down, including where cool-downs fall.
- [ ] Support and maintenance hours reserved before bets are counted.
- [ ] Platform constraints on the calendar (OS releases, store reviews, events, school holidays across regions).
- [ ] Each release has a rollout ring plan and a rollback plan.
- [ ] Feature flags listed with the version that removes them.

## 16. Common AI mistakes when drafting roadmaps

| Mistake | Fix |
|---|---|
| Dated Gantt for a solo side project | "Now/Next/Later publicly; appetites privately." |
| Quarter-by-quarter feature lists with no exit criteria | "Each version: one theme, appetite, exit criterion." |
| No time for support, bugs or platform updates | "Reserve 25% for support and maintenance first." |
| Generic SaaS phases applied to a game or bot | Use the product-type templates in section 14 |
| Invented platform rules (review times, thresholds) | "Mark platform rules UNVERIFIED with the doc to check." |
| Every request from feedback lands in Next | "Next has 3–5 items; the rest go to Later or Not planned with a reason." |

## Decision guide

| Situation | Do |
|---|---|
| "When is X coming?" asked weekly | Publish Now/Next/Later; link it |
| Version plan has 10 future versions | Keep 2–3; collapse the rest into themes |
| A bet is 80% done at its end | Ship the 80%, re-pitch the rest |
| Release train date, feature unfinished | Ship without it (behind a flag) |
| Burnt out from weekly game updates | Switch to fortnightly; announce it |
| Year plan doesn't fit the hours | Cut bets, keep support and maintenance time |
| Seasonal event coming | Pre-ship behind a flag; plan 4 weeks ahead |

## Worked example

**Pantry (a hypothetical recipe web app with a paid tier) — first half of 2027, planned 2026-11-30.**

**Hours:** 8 h/week × 22 working weeks (Jan–Jun, minus exams and a holiday) × 0.7 = **~123 h**. Support 15% (18 h) + maintenance 10% (12 h) → **93 h for bets** → about three bets of ~30 h.

**Private version plan:**

| Version | Theme | Appetite | Exit criterion | Target window |
|---|---|---|---|---|
| 1.1 | Shared lists | 4 weeks + cool-down | Two accounts edit one shopping list for 10 beta households, no P0/P1 | Jan |
| 1.2 | Import in 3 seconds | 3 weeks + cool-down | Activation ≥ 60% (from 51%), import works on the 50 most-used recipe sites | Feb–Mar |
| 1.3 | Offline cook mode | 4 weeks (after a 1-session spike) | Saved recipes open with no signal on iOS Safari + Android Chrome; clear message when a recipe isn't cached | Apr–May |
| — | Meal-planner decision | Fake-door data only | ≥ 8% click rate → shape a pitch for H2 | Jun review |

**Cadence:** monthly release train (first Sunday), patch releases any time for P0/P1; beta channel gets builds weekly during a bet.

**Pitch — 1.1 Shared lists:**

```markdown
## Pitch — Shared shopping lists
Problem: 18 distinct users asked (6 paying) — "my partner can't see the list"
         (feedback log links). Top blocker in the PMF survey's "somewhat" group.
Appetite: 4 weeks (≈ 12 sessions)
Solution sketch: a list gets a "Share" button (invite by link); ticked state stored
                 per item on the server; the list shows who ticked what.
Rabbit holes: two people ticking the same item at once (spike day 1);
              invite links leaking (expire after 7 days; owner can revoke).
No-gos: comments, chat, public recipe pages.
```

**Public roadmap page (updated 2026-11-30):**

```markdown
# Pantry roadmap   (updated 2026-11-30)
## Now — building (1.1)
- **Shared shopping lists**: share a list with your household and tick items together.
## Next — planned
- Faster import from the most popular recipe sites
- Offline cook mode
## Later — ideas, may change
- Meal planner (exploring — tell us if you want it)
- Nutrition estimates
## Not planned (and why)
- Native iOS / Android apps — Pantry installs as a PWA; one-person project
- Public recipe pages or a social feed — Pantry is private by design
Vote or suggest: discord.gg/<invite> #ideas · What's new: pantry.example/changelog
```

**Calendar constraints noted:** New Year healthy-eating resolutions bring the busiest sign-up weeks, so 1.1 targets early January; browser updates in spring (re-test PWA install), exam weeks in May (pause bets, maintenance only); Steam isn't used so its sales don't matter; Black Friday 2027 noted for H2 (annual-plan discount).

### Worked example 2 — Discord bot roadmap (hypothetical "QuestBoard", a server quests and XP bot)

Planned 2026-12-01; the bot is in 14 friendly servers.

| Version | Theme | Appetite | Exit criterion | Gates |
|---|---|---|---|---|
| 0.4 | Reliable XP | 2 weeks | No duplicate XP after restarts; per-server config survives deploys | G2, G3; canary bot 3 days |
| 0.5 | Public listing | 2 weeks + cool-down | Listed on 2 bot directories; `/help` and privacy page live; verification application started | G3 |
| 0.6 | Quest templates | 4 weeks | 30% of servers create a quest in week 1 after install | G1 pitch first |
| 1.0 | Premium | 4 weeks | 3% of active servers start a premium trial; cancel flow tested | G3 + payments test |

**Calendar:** verification and privileged-intent review can take time, so the application goes in during 0.5, before the server-count verification rule or the 10,000-user intent threshold becomes urgent. QuestBoard avoids privileged intents entirely (slash commands and reactions only), which removes one review. Winter holidays mean busier servers in late December — 0.4 ships before 2026-12-20, then a cool-down over the holidays rather than a risky deploy.

**Public roadmap (pinned in the support server):**

```markdown
# QuestBoard roadmap   (updated 2026-12-01)
## Now — building
- Reliable XP: no more lost or doubled XP after restarts
## Next — planned
- Quest templates (daily, weekly, event)
- Server leaderboard page
## Later — ideas, may change
- Seasonal passes · cross-server events
## Not planned (and why)
- Economy/gambling games — not what QuestBoard is for, and rules on chance-based rewards keep changing
- Reading message content — QuestBoard works from slash commands and reactions only
Suggest: #ideas · What's new: #changelog
```

**Rollout:** each release goes to a second bot application ("QuestBoard Canary") in the support server and 3 volunteer servers for 2–3 days, watching error logs and command failure rates, then to the main bot. Rollback = redeploy the previous container tag; database migrations are additive only during 0.x so rollback never needs a down-migration. Build details: [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]], [[Discord Bot Features That Make a Great Bot]].

## Pitfalls
- **Dates on public roadmaps.** Every slip costs trust.
- **Roadmap as wishlist.** If everything is "Next", nothing is.
- **Never updating it.** A stale roadmap looks like an abandoned product. Add "updated <date>".
- **Rolling unfinished bets forward** automatically — that's how a 4-week bet becomes 4 months.
- **Live-ops without cool-downs.** Games burn out solo devs fast.

- **No gates.** "Feels ready" is not a release criterion; write the G3 list once and reuse it.
- **Big-bang releases.** Shipping a data-touching change to everyone at once removes your chance to catch it early. Use a ring.
- **Ignoring platform thresholds.** Discord verification, store review and certificate waits arrive on their schedule, not yours; put them on the roadmap.

## Checklist
- [ ] Private version plan for the next 2–3 versions, each with theme, appetite, exit criterion
- [ ] Public Now/Next/Later/Not planned page with "updated" date
- [ ] Cadence chosen and written in the project note
- [ ] Public changelog linked from the app and roadmap
- [ ] Roadmap reviewed monthly
- [ ] Year outline built from real hours, with support and maintenance reserved
- [ ] Calendar constraints (exams, sales, events, OS updates) marked
- [ ] Feature flags listed with a removal version

## FAQ

**Should my roadmap be public?**
Yes, as Now/Next/Later/Not planned without dates. It cuts "when is X coming?" questions and shows the product is alive. Keep the version plan with dates and appetites private.

**How far ahead should I plan?**
Two or three versions in detail, themes for the rest of the year, nothing beyond. Solo plans past six months are guesses.

**What if a user pays specifically for a roadmap item?**
Don't take money for a specific future feature unless you're doing a founder/pre-sale with a ship-by date and a refund promise ([[Validating App Ideas]]). Otherwise sell what exists today.

**How often should a desktop utility release?**
When ready during 0.x, then about monthly for 1.x with patch releases any time for serious bugs. Monthly is frequent enough to look alive and slow enough to test properly.

**How often should a Roblox game update?**
Many active games update weekly or fortnightly, but pick a rhythm you can sustain for months; every third slot as a cool-down protects you. Consistency matters more than frequency (**unverified** whether the algorithm rewards a specific cadence).

**What do I do when a bet runs out of time?**
Ship what's done (behind a flag if needed), cut the rest, and re-pitch it at the next review if it still matters. Never roll it over automatically.

**Is a roadmap tool (Canny, Productboard) worth it?**
Not at solo scale. A website page, a pinned Discord post and GitHub milestones cover it; a voting board helps only once you have hundreds of active users.

**Do I really need gates as a solo developer?**
Yes, short ones. They're how future-you (or an AI agent) knows a release was checked, and they turn "I think it's fine" into a list. Ten minutes at G3 is cheaper than a weekend of rollback.

**What's the smallest useful staged rollout?**
A beta channel or test build that 5–20 people get a few days earlier. For bots, a canary bot application; for Roblox, a test place and a server-side flag.

**How do I roadmap a game differently from an app?**
Games prove fun first (prototype, vertical slice), then market interest (store page, demo), then content cadence. Apps prove the core job, then activation, then retention and payment. Use the matching template in section 14.

## Unverified / changes fast
- Typical update cadences for Roblox games and live games vary by genre and change with platform algorithms; treat cadence suggestions as starting points.
- Event calendar in section 10 (Steam festival months, sale windows, Windows release timing) shifts yearly; confirm dates for the year you plan.

- Staged-rollout mechanics (percentages, Apple's 7-day phased release, Microsoft Store flights, Steam beta branches) are from general knowledge, not re-checked in this pass; confirm in each platform's docs. Discord's 100-server app verification rule comes from older (2020) help posts — the privileged-intent threshold was re-checked (10,000 unique users, from 2026-06-10) but the server-count verification rule was not.
- Steam's minimum "Coming soon" period before release is stated from general knowledge; check current Steamworks rules.

## Real-world references
- [[Indie Desktop App Case Studies]] — release cadences and roadmaps of small paid apps.
- [[Architecture Case Studies - Games and Roblox]] — how live games structure updates.
- [[Post-Launch Updates and Pricing Changes]] — what to tell users when plans change.
- [[Release Readiness Checklist - Any App]] — Build Kit gate for each train.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — Build Kit pipeline that makes monthly trains cheap.
- Shape Up — https://basecamp.com/shapeup
- Steamworks, Steam Next Fest — https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest (festival rules and dates).
- Janna Bastow (ProdPad), originator of the Now/Next/Later roadmap — search "ProdPad Now Next Later roadmap" for her write-ups (no URL checked).

## Sources
- https://docs.discord.com/developers/gateway/getting-started-with-privileged-intent-review — privileged intent review now user-based: apps seen by more than 10,000 unique users must apply; changed 2026-06-10; yearly re-review (checked 2026-12-01)
- https://basecamp.com/shapeup/1.2-chapter-03 — appetite, small and big batches (checked 2026-11)
- https://basecamp.com/shapeup/2.2-chapter-08 — betting table and circuit breaker
- https://basecamp.com/shapeup/3.7-conclusion — cycle summary
- Now/Next/Later format and templates synthesised for this vault.

## Related
- [[Localisation Planning as a Roadmap Item]] — languages as a versioned theme
- [[MVP Scoping and Estimation]]
- [[Prioritisation Frameworks]]
- [[Versioning, Changelogs and Release Notes]]
- [[User Feedback Loops and Building in Public]]
- [[Weekly and Monthly Review Template]] — betting happens monthly
- [[Feature Flags and Kill Switches as a Release Process]] — flag lifecycle, rollout ladder and kill switches behind the G3–G4 gates
- [[Technical Debt Budgeting and Refactoring Plans for Solo Products]] — the debt budget and cleanup cycles to put on the roadmap
- [[Product & Process MOC]]

- [[Release Readiness Checklist - Any App]] — the long G3 list
- [[Beta Testing and Manual QA]] — smoke tests and manual QA
- [[Discord Bot Monetisation and Growth]] · [[Publishing Indie Games]] — phase details for bots and games

