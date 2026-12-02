---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, mvp]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How one person scopes a first version and estimates it honestly: MoSCoW by effort (Musts ≤ 60%), scope-cutting questions, MVP types, vertical slices, Shape Up appetite and circuit breaker, three-point estimates and a runnable Monte Carlo forecast, reference session counts for common features and MVP sizes per product type, AI-era estimating, and worked examples for a mobile app and a Roblox simulator."
use-when: ["deciding what goes in version 0.1 or 1.0", "a spec is too big for the time you have", "estimating how long a solo project will take", "planning build order as vertical slices", "noticing you are building infrastructure nobody asked for"]
level: intermediate
---

# MVP Scoping and Estimation

> [!summary] TL;DR
> - **MoSCoW by effort**: keep Must-haves to about **60% of the effort**, with Shoulds and Coulds as the overrun buffer you drop when things slip.
> - Cut **breadth, not quality**: prefer manual, fixed, local and borrowed solutions in v0.1.
> - Build **vertical slices** (UI + logic + storage) so something runs after week 1.
> - Use **appetite** (time it's worth) instead of estimates: fixed time, variable scope. When the appetite runs out, cut or kill — don't silently extend (Shape Up's **circuit breaker**).
> - Estimate in **sessions**, multiply by your **personal fudge factor** (start at 2×), and add ~20% **release tax**.

## Use this note when
- You have a [[One-Page Spec Template|one-page spec]] and need to decide what's in the first release.
- Your Must list is longer than your calendar.
- You're about to start a big system and want to check you need it.

Read something else if: you need to rank a backlog → [[Prioritisation Frameworks]]; you need store-launch must-haves (paywall, analytics, privacy) → [[Indie Dev Playbook]]; you're scoping a game jam → [[Scope Control and Game Jams]]; you're planning the release calendar → [[Roadmaps and Release Planning]].

## 1. What an MVP is (and isn't)

A **minimum viable product** is the smallest thing that delivers the core job well enough that a real user would keep using it — and that teaches you something. It is not a buggy version of the full product.

| MVP type | What you build | Good for |
|---|---|---|
| **Single-feature** | Only the core job, polished | Desktop utilities, plugins |
| **Concierge** | You do the work by hand for the first users | Services, setup-heavy tools |
| **Wizard of Oz** | Looks automatic, you do it behind the scenes | Testing AI or matching features before building |
| **Grey-box prototype** | Core loop with placeholder art | Games |
| **Piecemeal** | Glue existing tools (forms, sheets, Zapier, a Discord bot) | Validating workflows |
| **Plugin first** | Build inside a host app before going standalone | Obsidian, Stream Deck, browser |

## 2. MoSCoW for a solo dev

MoSCoW sorts requirements into **Must / Should / Could / Won't (this time)**. It comes from DSDM, and the Agile Business Consortium's guidance adds a rule most people forget: keep **Must-haves to no more than about 60% of the effort**, with a pool of Could-haves around 20%. The point is that Shoulds and Coulds are your contingency — when things overrun, you drop them and still ship the Musts. The split is measured in **effort**, not in number of items.

| Bucket | Test question | Solo rule of thumb |
|---|---|---|
| **Must** | Without this, is the release useless or unsafe? | ≤ 60% of your appetite |
| **Should** | Painful to leave out, but there's a workaround? | ~20% |
| **Could** | Nice, small, easy to drop? | ~20% |
| **Won't** | Tempting, but not this version | Unlimited — park here freely |

**Worked example — a deck-tracking companion app, appetite 40 hours:**

| Item | Bucket | Est. hours |
|---|---|---|
| Add/edit cards in a deck | Must | 8 |
| Local save/load | Must | 4 |
| Search cards by name | Must | 6 |
| Import from a text list | Must | 5 |
| Deck stats (curve chart) | Should | 5 |
| Dark mode | Should | 3 |
| Share deck as image | Could | 4 |
| Keyboard shortcuts | Could | 3 |
| Cloud sync, accounts, trading | Won't | — |

Musts = 23 h (57.5%). Shoulds + Coulds = 15 h of buffer. If import turns out to take 12 h, dark mode and sharing go — release still happens.

**Worked example — a bookings SaaS v1 for small salons, appetite 8 weeks of evenings (~64 h):**

| Item | Bucket | Est. h |
|---|---|---|
| Sign-in via a hosted auth provider, password reset | Must | 6 |
| Per-business data isolation (every query scoped to the tenant) | Must | 6 |
| Services, opening hours and booking calendar | Must | 10 |
| Public booking page with double-booking protection | Must | 6 |
| Email confirmation to customer and owner | Must | 3 |
| Daily backup and data export | Must | 3 |
| Payments for deposits (Stripe Checkout) | Should | 6 |
| SMS reminders | Should | 5 |
| Staff accounts with roles | Could | 6 |
| Themes | Could | 2 |
| Mobile app, marketplace listing, multi-location | Won't | — |

Musts = 34 h (53%). Security and data-safety work is never a Could — it moves to Must or the feature is cut. See [[Template - Next.js SaaS App]] and [[Architecture Case Studies - Web, Backend and SaaS]].

## 3. Cutting scope without losing the product

Ask these, in order, of every Must:
1. **Can it be manual?** (You email licence keys by hand for the first 20 buyers.)
2. **Can it be fixed instead of configurable?** (One theme, one export format.)
3. **Can it be a file instead of a server?** (Local JSON beats a backend for v0.1.)
4. **Can someone else's tool do it?** (Payments via a store; feedback via a form; docs via a README.)
5. **Can it wait for a user to ask?** If nobody asks after launch, you saved the time.
6. **Can it be one platform?** (Windows only; Roblox PC + mobile but not console.)
7. **Can the happy path ship first?** Handle the top error cases; log the rest.

Rule: **cut breadth, not quality.** Fewer features, each finished and polished, beats many half-done ones.

### Scope-cutting rules (hard limits)
- **Nothing in the Must list without a user story.**
- **No accounts in v0.1** unless the core job needs a server.
- **No settings screen with more than ~8 options** in v0.1; pick sensible defaults.
- **One platform, one language, one input method** for the first release (add others in 0.x).
- **A feature that needs its own spec page is a separate version.**
- **Every new idea during the build goes to Won't first.** Promote only at the monthly review.

## 4. Vertical slices

Build thin end-to-end strips (UI → logic → storage) instead of horizontal layers (all the database, then all the UI).

```
 Horizontal (risky)            Vertical slices (safe)
 ┌──────────── UI ─────┐       ┌───┐┌───┐┌───┐
 ├──────── Logic ──────┤       │ S1││ S2││ S3│   each slice:
 ├─────── Storage ─────┤       │   ││   ││   │   UI + logic + storage
 └─────────────────────┘       └───┘└───┘└───┘   usable on its own
 nothing works until the end   something works after week 1
```

Slice plan for the deck app:
- **S1:** create one deck with typed card names, saved to disk. (Ugly, but end-to-end.)
- **S2:** card search from a bundled list.
- **S3:** import from text.
- **S4:** stats chart.

Slice plan for a Discord moderation bot:
- **S1:** bot connects and deletes messages containing one hard-coded banned phrase.
- **S2:** per-server rule list saved to SQLite, loaded on start.
- **S3:** `/rule add` and `/rule remove` slash commands for moderators.
- **S4:** mod-log channel, restart on crash, hosted on a small VPS ([[Discord Bots Build Guide]]).

Each slice ends in a working build you can run (and ideally give to a tester). Slices also make great AI-assistant tasks and small PRs ([[Working with AI Coding Assistants]], [[Writing Specs for AI Coding Agents]]). For games, slice 1 is the core loop with grey boxes; art and menus come later.

**Riskiest slice first.** If one slice depends on an API you've never used (native audio or Bluetooth calls, anti-cheat-sensitive hooks, a payments SDK), do a **spike** on it in week 1. If it fails, the project changes before you've built the UI.

## 5. Estimation for one person

Solo estimates are usually wrong because of interruptions, unknowns and the boring last 20% (installers, settings, edge cases, store pages).

### Use appetite instead of estimates
Basecamp's *Shape Up* flips the question: rather than "how long will this take?", decide "how much time is this worth?" — the **appetite** — then shape the solution to fit. In their words, estimates start with a design and end with a number; appetites start with a number and end with a design. Time is fixed; scope flexes.

Shape Up uses two sizes for a small team (one designer, one or two programmers): a **small batch** of one or two weeks, and a **big batch** of a full six-week cycle. It also uses a **circuit breaker**: if work isn't done by the end of its cycle, it doesn't automatically get more time — you stop and re-think.

**Solo translation:**

| Shape Up | Solo part-time version |
|---|---|
| Small batch (1–2 weeks, team) | 2–4 sessions |
| Big batch (6 weeks, team) | 4–6 calendar weeks of evenings |
| Cool-down between cycles | 1 week of bugs, feedback, rest, small polish |
| Betting table | Monthly review picks the next bet ([[Weekly and Monthly Review Template]]) |
| Circuit breaker | Appetite runs out → cut scope or kill, never silently extend |
| Rabbit holes | List unknowns in the spec's "risks"; spike them first |

### Practical estimating routine
1. Break the work into slices of ≤ 1 session (2–3 h). If you can't, you don't understand it yet — do a **spike** (time-boxed experiment, e.g. 90 min) first.
2. Estimate each in sessions, not hours.
3. Multiply the total by your **personal fudge factor**: actual ÷ estimated from your last 3 projects (track it in the [[Weekly and Monthly Review Template|monthly review]]). Start with 2× if you have no data.
4. Add a fixed **"release tax"** of ~20% for packaging, store/itch page, docs, and the release checklist ([[Finishing, Shipping and Killing Projects]]). (Rule of thumb, not a sourced figure.)
5. Compare to the appetite. Over? Cut with section 3 before starting.

### Three-point estimates for risky items
For anything uncertain, write three numbers: **optimistic (O)**, **most likely (M)**, **pessimistic (P)**. The classic PERT weighted mean is **(O + 4M + P) ÷ 6**.

| Item | O | M | P | (O+4M+P)/6 |
|---|---|---|---|---|
| Import from text | 1 | 2 | 6 | 2.5 sessions |
| Payment webhooks (retries, duplicate events) | 1 | 3 | 10 | 3.8 sessions |

A big gap between M and P means: spike it first.

### Worked estimate

```markdown
Slices: S1 2, S2 3, S3 2, S4 1, S5 2 = 10 sessions
× fudge factor 1.8 = 18 sessions
+ release tax 20% = 21.6 → 22 sessions
Available: 3 sessions/week × 6 weeks = 18 sessions
Over by 4 → move S5 (stats) to Should and drop dark mode → 17 sessions ✔
```

## 6. Avoiding over-engineering

Signs you're over-engineering:
- Writing a plugin system, theming engine, or "framework" before there's a second use case.
- Choosing microservices, Kubernetes, or a custom backend for an app with zero users.
- Abstracting code after one occurrence (wait for three).
- Building accounts and sync when local files work.
- Optimising performance you haven't measured.
- Supporting every OS, language and screen size in v0.1.

Guardrails:
- **YAGNI ("you aren't gonna need it")**: build for today's spec; write tomorrow's idea in the Won't list.
- **Boring tech**: the stack you already know ships fastest ([[Choosing an App Stack]]).
- **Delete-ability**: prefer code that's easy to throw away over code that's "future-proof".
- **One new thing per project**: new language *or* new engine *or* new architecture — never all three.
- **Ask the AI for the simplest version** and reject its extra layers in review.
- See [[Architecture Styles for Small Apps]] and [[Architecture Anti-Patterns Checklist]].

## 7. Estimating when an AI agent writes most of the code

Agents make **typing** cheap but leave **deciding, reviewing, testing and integrating** at human speed. Estimate those, not the code.

| Work type | Agent speed-up (rough, **unverified**) | Why |
|---|---|---|
| Boilerplate UI, CRUD, settings screens | Large (2–4×) | Well-known patterns, easy to check |
| Tests for existing code | Large | Mechanical, quick to verify by running |
| Platform/driver APIs (Win32 audio, Bluetooth, USB/HID, vendor SDKs) | Small or negative | Agents invent signatures; you debug against hardware |
| Security-critical code (crypto, licence checks) | None — review cost rises | Every line needs careful human review ([[Reviewing AI-Generated Code Checklist]]) |
| Roblox networking and DataStores | Moderate | Patterns are known; exploits and data loss need careful review |
| Packaging, signing, store pages | Small | Mostly accounts, waiting and manual steps |

**Agent-era estimating routine:** for each slice, estimate (a) brief-writing time (15–30 min), (b) review + manual test time (usually ≥ the time you'd have spent on the trickiest 30% of the code), (c) a rework buffer of one extra session for anything touching hardware or security. Keep tracking your fudge factor — it changes when you start using agents, so reset it after three projects.

## 8. Scoping a game MVP (Roblox and small engines)

Game MVPs are about **one loop being fun**, not content volume.

| Layer | MVP (week 1–2) | v1 (public) | Later |
|---|---|---|---|
| Core loop | Grey-box verb + reward, playable in 30 s | Juice, sounds, feedback ([[Game Feel and Juice]]) | Variants |
| Progression | One upgrade track | 2–3 tracks, rebirth if the genre expects it | Seasons, events |
| Content | 1 map / 5 items | 3 areas / 20–30 items | Weekly drops |
| Data | Saves one currency safely | Full profile with session locking | Migrations |
| Social | Players can see each other | Leaderboard, trading or co-op if core | Guilds |
| Monetisation | None | 2–3 game passes, a few dev products within policy ([[Monetisation Policy, Safety and Age Rules]]) | Limited items |
| UI | Placeholder | Mobile-first HUD and shop ([[UI Development]]) | Polish |

**Roblox cut rule:** if a feature doesn't make the first 5 minutes more fun or the first day more rewarding, it's not v1. Test D1 retention with a small ad budget or friends before building content ([[Analytics, Live Ops and Events]]).

## 9. Estimate tracking sheet

Track estimate vs actual per slice; it is the only way to learn your fudge factor.

```markdown
| Slice | Est. sessions | Actual | Ratio | Why different |
|---|---|---|---|---|
| S1 tray + timer | 2 | 3 | 1.5 | Toast notifications needed an app ID |
| S2 app watch | 3 | 4 | 1.33 | WMI events laggy; switched to polling |
| S3 settings UI | 2 | 2 | 1.0 | Agent did most of it |
| Total | 7 | 9 | 1.29 | |
Running fudge factor (last 3 projects): 1.8 → 1.6
```

## 10. What great looks like (a scope an AI or a person can build from)

- [ ] Appetite stated in calendar weeks **and** sessions per week (for example "6 weeks × 3 sessions").
- [ ] Every Must has a user story and a one-line "done" check.
- [ ] Musts ≤ ~60% of estimated effort; Shoulds and Coulds listed in the order they get dropped.
- [ ] Slices are vertical, each ends in a runnable build, riskiest first, each ≤ 1–2 sessions.
- [ ] Every slice with a pessimistic estimate ≥ 3× its most-likely has a spike scheduled in week 1.
- [ ] Estimate = slices × fudge factor × release tax, and a P85 date (not only the average).
- [ ] The release tax line lists real items: installer/signing, store page, privacy text, crash reporting, release checklist.
- [ ] Circuit breaker written as "If `<signal>` by `<date>`, then `<cut or kill>`."
- [ ] Won't list holds accounts, sync, settings sprawl and second platforms unless the core job needs them.

## 11. Reference estimates for common features

Starting points for one experienced part-time developer, in **sessions of ~2.5 h**, with an AI agent doing much of the typing and the developer reviewing. They are **rules of thumb, not measured figures** — replace them with your own tracking sheet numbers after one project. The range runs from "has done it before" to "first time with this platform".

| Feature | Sessions | What drives the high end |
|---|---|---|
| Local settings screen (≤ 8 options) saved to a file | 1–2 | Validation, migration of old settings |
| Hosted auth (sign-in, reset, sign-out) via a provider | 2–4 | Email deliverability, account deletion flow |
| Stripe/Paddle checkout + webhook that grants access | 3–6 | Idempotent webhooks, refunds, test vs live modes |
| Licence key check in a desktop app (offline grace) | 2–5 | Clock tampering, machine limits ([[In-App Licensing Engineering]]) |
| Windows installer + code signing + first signed build | 2–6 | Certificate purchase and validation wait, SmartScreen ([[Code Signing and SmartScreen]]) |
| Auto-update (existing framework) | 2–4 | Rollback, delta updates, channel switching ([[Auto-Update Options]]) |
| Crash reporting + privacy opt-in | 1–2 | Symbol upload, PII scrubbing |
| Import from CSV/JSON with errors reported per row | 2–3 | Encoding, huge files, partial failure |
| Local notifications on mobile | 2–4 | OEM battery savers, permission prompts |
| Remote push notifications (with backend) | 3–6 | Token refresh, per-platform setup |
| Discord bot slash command with SQLite storage | 1–2 | Permission checks, rate limits |
| Discord bot dashboard (OAuth2 sign-in + one settings page) | 4–8 | Guild permission checks, session security |
| Chrome MV3 extension popup + storage + one content script | 2–4 | Service-worker lifecycle, store review |
| CLI command with flags, help text and tests | 1–2 | Cross-platform paths, signal handling |
| Roblox currency saved with session locking (ProfileStore) | 1–3 | BindToClose, migration, teleports |
| Roblox shop: game pass + dev product + receipt handling | 2–4 | Idempotent ProcessReceipt, policy checks |
| Roblox mobile HUD for one screen | 1–3 | Safe areas, scaling, touch targets |
| Store listing (screenshots, copy, privacy labels) | 1–3 | Review rejections, localisation |
| Landing page with waitlist | 1–2 | Copy, legal pages, analytics consent |

### Typical MVP sizes by product type

| Product | Smallest honest MVP | Typical total (sessions, incl. release tax) |
|---|---|---|
| CLI tool | One command doing the core job, tests, README, release binaries | 4–8 |
| Browser extension | One feature, popup, settings, store listing | 6–12 |
| Discord bot | 3–5 commands, per-server config, hosting, privacy note | 8–16 |
| Desktop tray utility | Core job, settings, installer, signing, update check | 12–24 |
| Mobile app (local data) | Core job, onboarding, store builds and listing | 12–24 |
| Web app / SaaS | Auth, core job, payments, backups, legal pages | 20–40 |
| Roblox simulator | Core loop, save, one upgrade track, shop, mobile HUD | 15–30 |
| Small indie game (engine) | One polished level loop, menus, settings, store page | 30–60+ |

If your estimate lands well below the range, check the release tax and the unhappy paths. If it lands far above, cut breadth.

## 12. Forecast a date range instead of one number

Single-number estimates hide risk. A small Monte Carlo simulation turns three-point estimates plus your own history of over-runs into a range: "50% chance by week 7, 85% by week 10". Promise the P85 date publicly and plan against P50 privately.

```python
# forecast.py — Monte Carlo ship-date forecast from three-point slice estimates
# and your own history of actual/estimate ratios. Standard library only.
import random
import statistics

# (name, optimistic, most_likely, pessimistic) in sessions
slices = [
    ("S1 core loop grey-box", 2, 3, 6),
    ("S2 save currency (ProfileStore)", 1, 2, 4),
    ("S3 upgrade track + shop UI", 2, 3, 5),
    ("S4 mobile HUD", 1, 2, 3),
    ("S5 game passes + receipts", 1, 2, 5),
]
# actual/estimate ratios from past slices (your estimate tracking sheet)
history_ratios = [1.0, 1.2, 1.5, 1.3, 0.9, 2.0, 1.4]
release_tax = 1.20
sessions_per_week = 3
runs = 20_000

random.seed(42)
totals = []
for _ in range(runs):
    t = sum(random.triangular(o, p, m) for _, o, m, p in slices)
    t *= random.choice(history_ratios)  # bootstrap your own bias
    totals.append(t * release_tax)

totals.sort()
def pct(q):
    return totals[int(q * (runs - 1))]

print(f"mean {statistics.mean(totals):.1f} sessions")
for q in (0.5, 0.7, 0.85, 0.95):
    s = pct(q)
    print(f"P{int(q*100)}: {s:5.1f} sessions = {s / sessions_per_week:4.1f} weeks at {sessions_per_week}/week")
```

Run on 2026-12-01 with Python 3.15 (`python -I forecast.py`); output:

```text
mean 22.3 sessions
P50:  21.4 sessions =  7.1 weeks at 3/week
P70:  24.5 sessions =  8.2 weeks at 3/week
P85:  28.8 sessions =  9.6 weeks at 3/week
P95:  35.0 sessions = 11.7 weeks at 3/week
```

Notes: `random.triangular(low, high, mode)` takes the mode last. Multiplying by one sampled history ratio per run assumes your bias affects the whole project, which is usually closer to the truth than sampling per slice. With fewer than 5 history ratios, use `[1.0, 1.5, 2.0]`.

## 13. Common AI mistakes when scoping and estimating

| Mistake | What it looks like | Fix |
|---|---|---|
| Team-sized estimates | "2 sprints with a designer and 2 engineers" | "One part-time developer, sessions of 2.5 h, AI-assisted." |
| No release tax | Plan ends at "feature complete" | Ask for a separate "release work" slice list |
| Horizontal plan | "Week 1: database schema; week 2: API" | "Vertical slices only, each runnable" |
| Over-optimistic agent maths | "With AI this takes 2 days" | Estimate review + manual test + rework explicitly (section 7) |
| Every idea becomes a Must | 14 Musts | "Musts ≤ 60% of effort; justify each with a story" |
| Ignores platform waits | No time for store review, certificate validation, asset moderation | Add calendar-time buffers, not just work sessions |
| Point estimate only | "11 sessions" | "Give O/M/P per slice and a P85" |

Prompt that avoids most of these:

```text
Scope <product> for one part-time developer: appetite <n> weeks × <m> sessions of 2.5 h.
Output: MoSCoW table with session estimates (O/M/P for anything uncertain), Musts ≤ 60%
of effort, vertical slices in build order (riskiest first, each runnable), a release-tax
list, spikes for any item with P ≥ 3× M, and a circuit breaker. No team roles. No
features without a user story. Put anything else in Won't.
```

## Decision guide

| Situation | Do |
|---|---|
| Musts > 60% of appetite | Run the 7 cutting questions; move items to Should |
| One slice has a P estimate 3× its M | Spike it first, before UI work |
| Appetite runs out, 80% done | Cut remaining Shoulds, ship what works |
| Appetite runs out twice | Kill or reshape ([[Finishing, Shipping and Killing Projects]]) |
| Tempted to add accounts/sync | Won't list; ask again after 50 real users |
| New platform request mid-build | Won't list; note who asked |
| Slice touches hardware or security APIs | Add a rework session; don't count on agent speed-up |
| Game idea | Grey-box the core loop first; content comes after D1 retention |

## Worked example

**Product:** Streakly v0.1 — a habit-tracker mobile app built with Expo, from a developer who already has the [[Template - Expo Mobile App]] build pipeline working. Appetite: **6 calendar weeks × 3 sessions = 18 sessions** (one session ≈ 2.5 h).

**MoSCoW by effort:**

| Item | Bucket | Est. sessions |
|---|---|---|
| Daily reminder notification per habit (expo-notifications) | Must | 2 |
| Tick today's habits; streak calculation | Must | 2 |
| Habit editor (name, days of week) saved locally (SQLite) | Must | 2 |
| Home list and one-screen onboarding | Must | 1 |
| Graceful "notifications are off" message with a link to settings | Must | 1 |
| Store builds via EAS (reuse template pipeline) | Must | 1 |
| Home-screen widget | Should | 2 |
| Streak freeze (one missed day allowed) | Should | 1 |
| CSV export | Could | 1 |
| Themes | Could | 1 |
| Accounts, cloud sync, social challenges | Won't | — |

Musts = 9 of 14 estimated sessions = **64%** → over the 60% guide. Cut: store builds reuse the template pipeline exactly (1 → 0.5), "notifications off" message becomes a fixed text with a link (1 → 0.5). Musts = 8 / 13 = **62%** — accepted with a note, because the pipeline reuse is low-risk.

**Three-point for the risky item:**

| Item | O | M | P | PERT |
|---|---|---|---|---|
| Reliable local reminders on real phones (battery savers, permission prompts, exact-alarm rules) | 1 | 2 | 7 | 2.7 sessions |

Gap between M and P is large → **spike first**: 90 minutes in week 1 scheduling daily reminders on 3 Android phones and 1 iPhone, plus 2 testers' phones ([[Mobile App Build Walkthrough with Expo]], [[Mobile Testing in Depth]]).

**Estimate:**

```markdown
Slices: S1 reminders 2.7 (PERT), S2 tick + streak 2, S3 habit editor 2,
        S4 home/onboarding 1, S5 messages + store builds 1, S6 widget 2 = 10.7 sessions
× fudge factor 1.6 = 17.1
+ release tax 20% = 20.5 sessions
Available: 18 sessions
Over by 2.5 → widget (S6) moves to 0.2 → 10.7 − 2 = 8.7 × 1.6 × 1.2 = 16.7 ✔
```

**Slices (each a runnable build):** S1 test build schedules a daily reminder that opens the app · S2 tick a hard-coded habit and see the streak · S3 habit editor · S4 home/onboarding · S5 messages, store builds, store listing.

**Circuit breaker written in the spec:** "If S1 shows reminders dropped on more than 1 of 5 test phones, stop and reshape: ship v0.1 as an in-app checklist without reminders and re-test notifications for 0.2."

**Actuals after week 3:** S1 took 3 sessions (one Android phone's battery saver delayed reminders until the app asked for exact-alarm permission); S2 and S3 on estimate. Fudge factor on track; ship date unchanged.

### Worked example 2 — Roblox simulator MVP ("Steal a Fish")

From the spec in [[One-Page Spec Template]] (example B). Appetite: 3 weeks of evenings + 2 weekends ≈ **12 sessions**, plus a held-back week. The developer has shipped one Roblox game before.

| Item | Bucket | O / M / P sessions |
|---|---|---|
| Fishing minigame (cast, bite, reel) grey-box | Must | 2 / 3 / 6 |
| Currency + fish inventory saved via ProfileStore | Must | 1 / 2 / 4 |
| Aquarium income tick (server-side) | Must | 1 / 1 / 2 |
| Steal action with server checks + 60 s lock | Must | 1 / 2 / 4 |
| Mobile HUD (cast button, coins, inventory) | Must | 1 / 2 / 3 |
| 2 game passes + 1 dev product with receipt handling | Should | 1 / 2 / 5 |
| Rebirth | Should | 1 / 1 / 2 |
| Leaderboard | Could | 1 / 1 / 2 |
| Weather events | Could | 1 / 2 / 3 |
| Trading, pets, guilds | Won't | — |

PERT Musts ≈ 3.3 + 2.2 + 1.2 + 2.2 + 2.0 = **10.9 sessions** — nearly the whole 12-session appetite, far above 60%. Cuts:
- The fishing minigame becomes **one tap-and-timing bar** instead of cast-and-reel physics (P drops from 6 to 3).
- The steal lock is a fixed 60 s with no shields or upgrades.
- Monetisation moves to the first update; the private test runs without purchases.

After cuts, Musts ≈ 8.5 sessions and Shoulds (rebirth only) ≈ 1.2. Running the section 12 script with these slices and the history ratios from the previous game gives a range whose P85 the held-back week is meant to cover — re-run it with your own numbers rather than trusting this summary. **Spike in session 1:** the timing bar feel on a phone, judged by 3 friends ("would you do this 50 times?"). **Circuit breaker:** "If the private test's average session is under 6 minutes, stop adding content and redesign the core loop."

Release tax items listed explicitly: thumbnail and icon, game page text, private test with 10+ players, a BindToClose test with 20 forced shutdowns, maturity/content questionnaire, analytics events ([[Thumbnails, Icons and the Game Page]], [[Analytics, Live Ops and Events]]).

## Pitfalls
- **Counting items, not effort.** Four small Musts and one huge one is not "balanced".
- **Calling security or data safety a Could.** It's a Must or the feature is cut.
- **Horizontal building.** A month of database code with no runnable app kills motivation.
- **Silent extension.** "One more week" five times in a row. Use the circuit breaker.
- **Estimating in hours with no fudge factor.** Your first estimates will be about half the real time.
- **MVP as an excuse for broken.** Minimum scope, not minimum quality.

- **Ignoring calendar waits.** Store review, certificate validation, payment-provider approval and asset moderation take days you can't work through. Start them early, in parallel with build work.
- **One-number promises.** Saying a single date out loud turns an estimate into a commitment. Share a P85 date or a range.
- **Reference numbers taken as truth.** The tables in section 11 are starting points; your tracking sheet beats them after one project.

## Checklist
- [ ] Appetite written in the spec
- [ ] Musts ≤ ~60% of estimated effort
- [ ] Won't list has every tempting idea
- [ ] Slices listed, each runnable on its own
- [ ] Riskiest slice spiked first
- [ ] Fudge factor and release tax applied
- [ ] Total ≤ available sessions
- [ ] Circuit breaker written in the spec
- [ ] Estimate-vs-actual sheet started

## FAQ

**How small should an MVP be?**
Small enough to ship in one appetite (usually 4–8 calendar weeks of part-time work) and still do the core job end to end. If it can't be described in one user story with a clear "done", it's too big.

**What if the Musts alone exceed the appetite?**
Run the seven cutting questions; if they're still over, the idea needs a smaller promise or a bigger appetite decided on purpose. Never silently extend — that's what the circuit breaker is for.

**Should I estimate in hours, sessions or story points?**
Sessions. Solo devs think in "evenings" and "Saturday mornings", and sessions absorb start-up cost. Story points add ceremony without a team to calibrate against.

**How do I estimate work I've never done before?**
Spike it: a time-boxed experiment (60–120 min) that answers the one question you're unsure about. Estimate after the spike, using three-point estimates for what's still unknown.

**Do AI agents make my estimates shorter?**
For boilerplate, yes; for hardware APIs, security and integration, barely. Estimate review and testing time explicitly and reset your fudge factor after you change tools (section 7).

**Is a paid MVP okay if it's missing features?**
Yes, if what's there is stable and the store page is honest about what it does. Missing features are fine; data loss, crashes and misleading copy are not ([[Finishing, Shipping and Killing Projects]]).

**How do I scope a Roblox game MVP?**
One fun loop in grey-box, one safe currency save, one upgrade track. Test with real players before adding content (section 8 and [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]).

**What's a P85 date and why use it?**
The date by which 85% of simulated outcomes finish. It's a sensible public promise for a solo project: late about one time in seven, rather than one time in two for an average-based date.

**How do I estimate store-review and approval waits?**
As calendar time in parallel, not as work sessions. Start the slow ones (developer accounts, certificates, payment-provider approval, listing review) in week 1 of the build. Review times change; check the store's own pages ([[Shipping to the App Stores]], [[Where to Sell Desktop Software]]).

**Should the MVP include payments?**
If willingness to pay is the main thing to learn, yes — even a single price via a merchant of record. If you're testing whether the core job works at all, a free beta first is fine; plan payments as slice one of the next version.

## Unverified / changes fast
- The ~20% release tax and 2× starting fudge factor are rules of thumb, not sourced figures.
- Agent speed-up ranges in section 7 are rough impressions, not measured benchmarks; they change as tools improve.
- PERT weights are a standard convention; they assume a rough distribution, not a measured one.

- The reference estimates in section 11 and MVP sizes per product type are rules of thumb from common solo-project experience, not measured data; replace them with your own tracking numbers.

## Real-world references
- [[Reading List - Books for App and Game Developers]] — includes Shape Up and estimation classics.
- [[Indie Desktop App Case Studies]] — how small apps scoped their first versions.
- [[Architecture Case Studies - Games and Roblox]] — what successful games put in v1.
- [[Reusable Feature Blueprints]] — Build Kit: typical effort for common features.
- [[AI Task Brief and Acceptance Criteria Templates]] — Build Kit: turn slices into agent tasks.
- Shape Up (free book) — https://basecamp.com/shapeup
- Steve McConnell, *Software Estimation: Demystifying the Black Art* (Microsoft Press, 2006) — cone of uncertainty, estimate vs target.
- Agile Business Consortium, MoSCoW — https://www.agilebusiness.org/?p=1907

## Sources
- https://www.agilebusiness.org/?p=1907 — Agile Business Consortium, MoSCoW prioritisation and the 60% guidance
- https://digitalcommunications.wp.st-andrews.ac.uk/2016/08/05/moscow-prioritisation-is-on-effort/ — MoSCoW is measured on effort
- https://basecamp.com/shapeup/0.3-chapter-01 — Shape Up introduction
- https://basecamp.com/shapeup/1.2-chapter-03 — appetite, small batch and big batch (checked 2026-11)
- https://basecamp.com/shapeup/2.2-chapter-08 — betting and the circuit breaker
- https://basecamp.com/shapeup/3.7-conclusion — summary of fixed time, variable scope

- Python standard library docs, `random.triangular(low, high, mode)` — argument order used in the forecast script; script run 2026-12-01 with Python 3.15, output shown in section 12.

## Related
- [[Accessibility as a Product Requirement]] — budgeting accessibility inside UI stories
- [[One-Page Spec Template]] → this note → [[Prioritisation Frameworks]] → [[Solo Planning and Task Management]]
- [[Roadmaps and Release Planning]] — sequencing versions after the MVP
- [[Scope Control and Game Jams]] — scope for games
- [[Writing Specs for AI Coding Agents]] — slices as agent tasks
- [[Product & Process MOC]]

- [[Publishing Indie Games]] · [[Shipping to the App Stores]] — calendar waits for the release tax
- [[Reusable Feature Blueprints]] — feature building blocks behind the reference estimates

