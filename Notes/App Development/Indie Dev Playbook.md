---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, indie]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "A solo or small-team path from personal tool to paid mobile app in 2026: market reality, validation questions and checklist, MVP scope, a 12-week part-time plan, launch channels with what to expect, launch-day and post-launch checklists, metrics to watch weekly, and when to pivot or kill."
use-when: ["turning a personal tool into a product people pay for", "planning the weeks from idea to launch", "choosing launch channels for a mobile app or gaming utility", "deciding what to do after launch when growth is slow", "deciding whether to keep going or kill a project"]
stack: [expo, supabase, revenuecat, posthog]
level: beginner
verified: 2026-11-28
---

# Indie Dev Playbook

> [!summary] TL;DR
> - **2026 market:** about 14.7K new subscription apps launch per month; apps launched in 2025 or later earn ~3% of subscription revenue; Apple's 4.3 rules (2026-06) reject undifferentiated clones. **Differentiation and distribution matter more than build speed.**
> - **Validate before coding:** landing page + price, 10–20 conversations, a named community you're already in. "Everyone" is not an audience.
> - **MVP:** one core job, 4–8 weeks, with onboarding → paywall, analytics, crash reporting, restore purchases, privacy policy and in-app account deletion from day one.
> - **Start Google's 14-day closed test early**: it's the longest fixed wait in the plan.
> - **Launch = start of distribution.** Pick 2–3 channels and go deep; ASO, content and community compound, a Product Hunt spike fades.
> - Expect the first app might fail; several indie portfolios succeeded on app #2 or later.

## Use this note when
- You've built something for yourself and wonder whether to sell it, or you're planning a launch.
- **Read instead:** [[Finding App Ideas]], [[Validating App Ideas]] and [[App Idea Evaluator]] for idea work; [[MVP Scoping and Estimation]] and [[Scope Control and Game Jams]] for scope; [[Launch Plan Template]] and [[Building an Audience Before Launch]] for launch prep; [[Selling Apps MOC]] for desktop selling (licensing, stores, VAT); [[Finishing, Shipping and Killing Projects]] and [[Focus, Time and Burnout for Part-Time Devs]] for the human side.

Most evidence here is founders' own accounts (Indie Hackers, HN, DEV, Apple forums), so treat it as patterns, not proof.

## The market in 2026

- **Supply exploded:** about 14.7K new subscription apps launched per month by 2026-01, up from about 2K in 2022.
- **Late entrants struggle:** apps launched in 2025 or later earn only about 3% of subscription revenue.
- **Winners pull away:** the top quartile grew MRR 80%+ while the bottom quartile shrank (RevenueCat SOSA 2026).
- **Apple is removing clones:** 4.3 spam rules (2026-06) reject undifferentiated utility apps such as flashlights, wallpapers and simple timers.
- **Fees fell for small devs:** Apple 15% (Small Business Program), Google 10% + 5% billing in the US/EEA/UK, and US web link-outs at 0% Apple commission until a court sets a fee (see [[Store Fees and Alternative Distribution 2026]]).

**Implication:** differentiation and distribution matter more than build speed.

> [!note] Fee detail (checked 2026-11-28)
> Google's 2026 restructure (announced 2026-03, tied to the Epic settlement; detailed 2026-06) split fees into a **5% billing fee** (only if you use Play Billing; EEA, UK, US) plus a **service fee**: 10% on the first $1M of yearly earnings and on all auto-renewing subscriptions; above $1M, one-off purchases follow a rate card (20% on new installs, ~15% in the optional programmes). Rollout: EEA/UK/US 2026-06-30, Australia by 2026-09-30, Korea/Japan by 2026-12-31, rest of world by 2027-09-30. So for a small dev, "10% + 5%" holds for both subscriptions and one-off unlocks. Full detail: [[Store Fees and Alternative Distribution 2026]].

## Unit economics on the back of an envelope

Before building, check the numbers can work. Example for a 2.99/month Pro tier in two regions (illustrative figures, not benchmarks; EU works like the UK column with your buyer's country VAT rate):

| Line | UK example | US example | Notes |
|---|---|---|---|
| Shelf price | £2.99 incl. 20% VAT | $2.99 (sales tax added on top where it applies) | Stores collect and remit VAT / sales tax for you |
| Price ex tax | ~£2.49 (£2.99 ÷ 1.2) | $2.99 | |
| Store cut (15% Apple SBP / ~15% Google subs incl. billing) | ~£0.37 | ~$0.45 | Check current rates per store |
| RevenueCat | 0 | 0 | Free until $2,500 monthly tracked revenue, then 1% |
| Your net per paying user per month | ~£2.12 | ~$2.54 | Before income tax |
| Paying users needed for 500/month | ~236 | ~197 | |
| At 3% install → paid conversion | ~7,900 installs | ~6,600 installs | Conversion varies a lot by category |

If the install number looks impossible for your channels, change the plan *before* coding: higher price, annual plan, a B2B angle, or bundle it with the desktop licence (see [[Mobile Companion App Selling Tied to a Desktop Licence]]).

## Time budget for a part-time solo dev

| Activity | Share of weekly hours | Why |
|---|---|---|
| Building | 50–60% | The product |
| Distribution (posts, community, content, ASO) | 25–30% | Without it nobody finds the product |
| Support, reviews, admin | 10–15% | Grows after launch; keep it boxed |
| Learning | 5–10% | Only what the next feature needs |

Track it for two weeks. Most solo devs discover distribution is near 0%.

## From personal tool to product

You build apps for yourself first. That's a real advantage (you are user #1), but a tool you love isn't automatically something others will pay for. Before turning one into a product:

| Question | Good sign | Warning sign |
|---|---|---|
| Who else has this problem? | You can name a community (subreddit, Discord, forum) where people complain about it | "Everyone" |
| What do they use today? | Spreadsheets, hacks, or a clunky paid tool | A polished free app with great reviews |
| Would they pay? | People ask "is this available?" or "can I pay for this?" | Only praise, no intent |
| Can you reach them? | You're already in the community | You'd need paid ads from day one |
| Is it allowed? | Uses official APIs, no game-memory reading, no ToS violations | Depends on scraping or anything that could be called cheating |

**Applied to some example project types:**

| Project | Who pays | Where they are | Risk to check |
|---|---|---|---|
| Windows tray tool (focus timer, clipboard history) + phone remote | People who work at a PC all day | Productivity subreddits, study and work Discords | Windows versions, firewall prompts, a free built-in alternative |
| Habit or workout tracker (mobile) | Self-improvers, gym-goers | Fitness subreddits, TikTok/Shorts, creators | Crowded category; health-data privacy rules |
| Discord bot (moderation, economy) | Server owners | Bot lists, the bot's own support server | Discord API changes and verification rules |
| Gaming companion / loadout planner | Players of one specific game | That game's community | Publisher ToS and IP; game updates breaking data |
| Roblox game | Roblox players | Roblox discovery | Different playbook: [[Roblox Audience and Virality]] |

## 1. Pick and validate

- **Find a niche** you understand or belong to, with a painful, recurring problem. "AI wrapper for X" alone is not a moat.
- **Validate before coding** (the first lesson in several post-mortems):
  - a landing page + waitlist;
  - answering questions in niche communities;
  - a fake-door paywall price test;
  - 10–20 user conversations.
- **Check the competition** in store search. If the top results are polished and well reviewed, find an angle (a specific audience, workflow or platform).
- **Plan monetisation from day 1.** One HN Show post regretted starting with ads and switched to subscriptions.

**Validation checklist:**
- [ ] One-sentence promise written ("BuildPal helps [who] [do what] without [pain]").
- [ ] Landing page live with an email capture and a price shown.
- [ ] 50+ sign-ups or 10 conversations with people who'd pay.
- [ ] 3 competitors listed, with what you'd do differently.
- [ ] Model chosen (subscription, lifetime, freemium) and a target price.

**Conversation script (5 questions, no pitching):**
1. When did you last run into [problem]? Walk me through it.
2. What did you do about it?
3. What did that cost you (time, money, frustration)?
4. What have you tried? What did you like or hate?
5. If something fixed this, what would it have to do on day one?

## 2. Scope the MVP

- One core job, done well. Aim for 4–8 weeks of build time.
- Use the stack you already know (see [[Choosing an App Stack]] and [[Full-stack Starter Template for a Solo Dev]]); the full Expo build order is in [[Mobile App Build Walkthrough with Expo]].
- Use a hosted backend (see [[Backend Services and Auth]]) and an AI coding agent with a spec-first loop (see [[Building with AI]]).
- **Must have at launch:**
  - onboarding → paywall funnel;
  - analytics and crash reporting;
  - restore purchases;
  - privacy policy and in-app account deletion;
  - basic security hygiene (no secrets in the app, see [[App Security Basics]]).
- **Cut** social features, multi-platform polish and settings sprawl.
- **Budget launch admin time:**
  - Google's 12-tester / 14-day closed test for new personal accounts;
  - Apple Beta App Review;
  - see [[Shipping to the App Stores]].

| Keep in v1 | Cut from v1 |
|---|---|
| The single core loop | Social feed, comments, friends |
| Offline basics if your users play/work offline | Real-time collaboration |
| One paywall placement | Five pricing tiers |
| One platform done well, or both if Expo makes it cheap | Desktop app *and* mobile *and* web at once |
| Sign in with Apple + one other | Every login provider |
| Light/dark mode | Custom themes |

## A 12-week plan (part-time, ~10 h/week)

| Weeks | Focus | Done when |
|---|---|---|
| 1–2 | Validate | Landing page, waitlist, 10 conversations, price picked |
| 3 | Set up | Repo from the starter template; dev builds on both phones; CI green; developer accounts opened (Apple + Play) |
| 4–7 | Build the core loop | The "aha" flow works with real data; offline basics; analytics events in |
| 8 | Monetise | RevenueCat products, paywall, webhook → entitlements; restore works |
| 9 | Beta | TestFlight external + Play closed track (start the 14-day clock **now**, or earlier if you can) |
| 10 | Polish | Fix the top 5 beta issues; screenshots and listing; privacy labels |
| 11 | Submit | Store review; launch posts drafted; press/creator list ready |
| 12 | Launch | Ship; reply to everything; watch funnel and crashes daily |

## 3. Launch channels

| Channel | What to expect | How to do it well |
|---|---|---|
| **Product Hunt** | A one-day spike (one guide says about 1K–5K visits), not lasting growth | Coming-soon page, launch midweek, reply to every comment |
| **Reddit** | High-intent niche users, harsh on self-promotion | Participate for weeks first and share experiences, not pitches. Follow each subreddit's rules |
| **TikTok / short video** | The most-cited organic upside for consumer apps | Story and problem-first hooks, post consistently. Plain feature demos die fast |
| **Hacker News (Show HN)** | Dev and tool audiences, candid feedback | Be technical and honest. Answer the critics |
| **ASO + Apple Search Ads** | Steady compounding discovery | Long-tail keywords. Small ASA budgets help, per indie reports (see [[App Store Optimisation]]) |
| **Build in public / content** | Lasting traffic | Articles about how you built it often outlast the launch spike (see [[User Feedback Loops and Building in Public]]) |
| **Game communities** (for gaming utilities) | Discord servers, subreddits, creators who cover the game | Ask moderators first; offer creators free Pro codes (see [[Affiliate and Creator Partnerships]]) |
| **YouTube tutorials** | Slow, long-lived discovery for tools | "How to fix X in [game]" videos that solve the problem with your app |

**General advice:**
- Start marketing during the TestFlight/beta stage, not after release.
- Pick **2–3 channels** and go deep instead of spreading thin.

**Launch post template (Reddit / Discord, adapt to each community's rules):**

```text
Title: I made a free [what it does] for [community] after [your story]
Body:
- The problem I kept hitting (2 sentences, specific)
- What I built (1 sentence + GIF/video)
- What's free, what's paid, and why (be upfront)
- What I'd love feedback on (1 question)
- Link (only if the rules allow)
```

**Launch-day checklist:**
- [ ] App live on both stores (or one, deliberately) and the website updated with store badges.
- [ ] Posts scheduled for your 2–3 channels, with a short demo video.
- [ ] Crash and funnel dashboards open; alerts on.
- [ ] A support inbox and an FAQ page.
- [ ] A small "launch" promotional text (iOS) – not a price in screenshots (2.3.14).

## 4. After launch

- **Watch the funnel weekly:** store conversion → onboarding completion → paywall → trial → paid → D30.
- **Run one experiment at a time:** paywall, price, then screenshots (see [[Monetisation and Payments]]).
- **Expect volatility:** one indie dev's revenue swung from $9K to $1.5K/mo after a competitor copied the app. Platform and competition risk are real, so diversify.
- **Portfolio approach:** several founders built $15K+/mo from multiple small apps. HabitKit's maker succeeded on app #2 after app #1 flopped.
- **Weekly ritual (1 hour):** check crashes, reviews, the funnel and AI spend; pick one thing to improve; ship at least every two weeks (see [[Weekly and Monthly Review Template]]).

### Weekly numbers

| Number | Where | Action if bad |
|---|---|---|
| Product page conversion | App Store Connect / Play Console | Screenshots, icon, first-frame message |
| Onboarding completion | PostHog funnel | Cut screens, faster aha |
| Paywall view → trial | RevenueCat / PostHog | Placement, plans, trial test |
| Trial → paid | RevenueCat | Value during trial, reminder push |
| D7 / D30 retention | PostHog | Core loop, reminders, widgets (see [[Retention Onboarding and Push]]) |
| Crash-free sessions | Sentry | Fix top issue first |
| Ratings average and count | Stores | Review prompt timing, fix complaints |
| Support tickets themes | Inbox | Roadmap input |

## Decision guide: keep, pivot or kill (after ~3 months live)

| Signal | Decision |
|---|---|
| Growing revenue, retention stable | Keep; double down on the channel that works |
| Users love it, few pay | Revisit the paywall and price; maybe a different model (lifetime, B2B) |
| Many installs, poor D7 | Fix the core loop before marketing more |
| Few installs, good retention | Distribution problem: ASO, content, community |
| Little use, little revenue, no clear fix | Kill or archive; keep the code for the next app (see [[Finishing, Shipping and Killing Projects]]) |
| Platform rule change threatens the model | Diversify (web checkout, desktop, other store) |

## Worked example

**Product:** "Focus Remote", a phone companion for an example Windows focus-timer tray tool. It starts, pauses and extends focus sessions on the PC from the phone and shows the time left on the lock screen. The desktop app is already sold with a licence key.

**Step 1 — validate (weeks 1–2).**
- One-sentence promise: "Focus Remote lets you start and check a focus session from your phone without leaving the app you're working in."
- Post a 20-second screen recording in two study/productivity Discords where the desktop app already has users (moderators asked first). Ask one question: "Would you use this, and would you pay $1.99 once or want it bundled with Pro?"
- Results that would count as a go: 30+ replies, at least 10 saying they'd pay or that bundling would make them upgrade. Most want it bundled → **decision:** the phone app is free to download; remote control unlocks with a desktop Pro licence or a $1.99 one-off in-app purchase (local price tiers elsewhere).

**Step 2 — scope (week 3).**

| In v1 | Out of v1 |
|---|---|
| LAN pairing by QR code | Remote control over the internet |
| Start, pause and extend sessions | Editing timer presets on the phone |
| Licence check against the desktop app | Accounts and cloud sync |
| One paywall screen | Subscriptions |
| Android first (most of the audience, per the Discord poll) | iOS until Android proves demand |

**Step 3 — build (weeks 4–8).** Expo SDK 58 app from [[Mobile App Build Walkthrough with Expo]]; pairing from [[Cross-platform Companion Apps]]; purchases via RevenueCat with one non-consumable. Start the Play closed test in week 6 with 12+ Discord testers so the 14-day clock runs during the build.

**Step 4 — licence check without a backend.** The desktop app already validates its licence. The phone asks the paired PC "is Pro active?" over the authenticated LAN channel, so no new server is needed.

Not run — check before use.

```csharp
// Desktop side (ASP.NET Core minimal API inside the tray app), LAN-only endpoint
app.MapGet("/api/entitlement", (HttpContext ctx, ILicenceService licence, IPairingStore pairing) =>
{
    // Pairing token sent as a bearer token; rejected if unknown or revoked
    var token = ctx.Request.Headers.Authorization.ToString().Replace("Bearer ", "");
    if (!pairing.IsValid(token)) return Results.Unauthorized();
    return Results.Ok(new { pro = licence.IsProActive, expires = licence.ExpiresUtc });
});
```

The phone unlocks remote control if `pro` is true **or** RevenueCat reports the `remote_unlock` entitlement.

**Step 5 — launch (weeks 9–12).** Channels: (1) the desktop app's own "What's new" panel and update notes — the cheapest channel, since every user already works on that PC; (2) the two Discords; (3) one "Control your focus timer from your phone" YouTube short. Product Hunt skipped (wrong audience).

**Other product types, same playbook (short versions):**
- **Roblox simulator:** validate with a playable prototype shared in a few Roblox Discords; launch channel is Roblox discovery plus short-form video; the money metric is paying users per DAU from game passes and developer products, not store conversion (see [[Roblox Development MOC]]).
- **CLI tool or developer utility:** validate with a README and a Show HN or subreddit post; distribution through GitHub stars, package registries and docs; monetise with a paid "pro" licence or hosted tier.
- **Small SaaS:** validate with a landing page and a waitlist with a visible price; launch on niche communities and SEO content; track trial → paid and monthly churn.

**Step 6 — read the numbers at day 30.** Watch: desktop users who open the "Get the phone app" link → installs → paired → used remote 3+ times in week 1 → purchases or Pro upgrades. If pairing completion is under 50%, fix pairing before anything else.

## What great looks like (launch-ready bar for an indie app)

"Works on my phone" is not launch-ready. Before the launch posts go out, check:

| Area | Bar | Note to read |
|---|---|---|
| First session | A stranger reaches the "aha" in ≤ 60 s without help (watch 3 people try it) | [[Retention Onboarding and Push]] |
| Look and feel | Consistent spacing and type scale, one accent colour, dark mode, real empty states, no default system blue buttons everywhere | [[Sleek Mobile App UI References]], [[UI Review Checklist]] |
| Speed | Cold start ≤ 2 s on a mid-range Android phone; no list jank | [[Performance and App Size]] |
| Accessibility | VoiceOver/TalkBack can complete the core loop; largest text size works | [[Mobile Accessibility and Localisation for Expo and Flutter]] |
| Money | Buy, restore, cancel and expired-trial states tested on both stores; prices localised by the store tiers | [[In-app Purchases and Subscriptions]] |
| Trust | Privacy policy, support email, account deletion, honest privacy labels, no dark patterns | [[Shipping to the App Stores]] |
| Quality signals | Crash-free ≥ 99.5% in beta; zero known crash on the main path | [[Analytics Crash Reporting and Experiments]] |
| Listing | 3 strong screenshots, subtitle with the promise, keywords researched | [[App Store Optimisation]] |
| Operations | Support inbox, canned replies, a status/FAQ page, a release checklist | [[Customer Support and Refunds Playbook]] |

### The polish budget

Reserve **about 20% of build time** for polish that users notice in the first minute: transitions between screens, haptics on success, skeleton loading, empty-state copy and art, a custom app icon with dark/tinted variants, good error messages, and a "What's new" sheet. Indie apps that feel premium earn better ratings, and ratings feed both store ranking and featuring.

## Platform risk register

Write this table into the project note at the start and review it monthly.

| Risk | Example | Mitigation |
|---|---|---|
| Store policy change | Guideline rewrites in 2026 (spam 4.3, Live Activities 4.5.3, creative assets 2.3.14) | Read Apple developer news and Play policy updates monthly; keep the app differentiated |
| Upload requirements | Xcode 26 SDK from 2026-04-28; Android API 36 and Play Billing Library 8+ from 2026-08-31 | Upgrade the stack at least twice a year ([[Shipping to the App Stores]]) |
| Third-party API change | A game publisher, Discord or Reddit changes its API terms | Use official APIs; cache; have a degraded mode |
| Copycat | A larger developer clones the app | Community, brand, speed of updates, data the user has invested |
| Single channel | One subreddit or creator drives all installs | Build 2–3 channels; owned email list |
| Account suspension | Policy strike or payment dispute | Clean metadata, accurate privacy forms, 2FA, respond to emails from the stores fast |
| Age and state laws | US state app-store age laws (Texas SB 2420 and others) with Apple's Declared Age Range and Google's Play Age Signals APIs | Check if your app's audience or content triggers obligations ([[App Security Basics]] FAQ) |
| Bus factor of one | You get ill or busy | Automated builds, documented release steps, this vault as memory |

## Second worked example — a premium iOS-only journaling app (no backend)

**Product:** an example private journaling app in SwiftUI. Selling point: no account, no server, entries never leave the device except in the user's own iCloud backup. Pricing: free for 30 entries, then a one-off **Lifetime** unlock or a yearly plan for extra themes and export formats.

**Why iOS-only and native:** the audience (people paying for calm, private writing tools) skews iOS in many markets, and the premium feel relies on native typography, haptics, widgets and Lock Screen journaling prompts. Android can follow if demand appears.

| Week | Work |
|---|---|
| 1–2 | Validate: a waitlist page with a price, posts in two journaling communities, 10 conversations about current tools |
| 3–6 | Build with SwiftData + CloudKit-backed sync (optional, user's own iCloud), Face ID lock, export to Markdown/PDF |
| 7 | StoreKit 2 paywall: `SubscriptionStoreView` for the yearly plan plus a non-consumable Lifetime product; no backend needed because StoreKit 2 verifies signed transactions on device |
| 8 | Polish: daily prompt widget, Lock Screen widget, App Intents ("New entry"), accessibility pass, localisation for 3 languages |
| 9–10 | TestFlight with 30 readers from the waitlist; fix top issues |
| 11 | Submit with privacy label "Data Not Collected" (true only if no analytics SDK; use App Store Connect metrics and MetricKit instead) |
| 12 | Launch: waitlist email, two communities, one short video; nominate for featuring via App Store Connect |

**Numbers to watch:** product page conversion, entries written in week 1 (activation = 3 entries), paywall views at the 30-entry limit, Lifetime vs yearly split, refund requests.

**Trade-offs accepted:** no cross-platform reach; no server-side analytics (fewer insights, more trust); support burden for iCloud sync questions (write an FAQ).

## Common AI mistakes when planning an indie launch

| Mistake | Fix |
|---|---|
| Plans 6 months of features before any validation | 2 weeks of validation, MVP of one core job |
| Suggests "post on Product Hunt" as the whole launch | Choose 2–3 channels where the users already are |
| Prices at $0.99 "to get users" | Test higher prices; annual plans; lifetime for tools |
| Ignores the Play 14-day closed test | Start it during the build |
| Assumes AI features are the differentiator | The differentiator is the audience and the workflow; AI is a feature with a cost per user |
| Writes marketing copy with superlatives and fake social proof | Specific, honest claims; real testimonials only |
| Leaves admin (tax, terms, privacy) to launch week | Week 3 checklist item |
| Builds for iOS and Android and web and desktop at once | One platform done well, then expand |

## Pitfalls
- **Building for months in silence.** Start the audience during the build.
- **Launching on every channel at once.** Spread thin, learn nothing.
- **Pricing too low.** Higher-priced apps earn about 3× the LTV (SOSA); test up, not down.
- **Copying a top app's features.** 4.3 rejections and no reason to switch.
- **Ignoring reviews.** Public replies show the app is maintained.
- **Burnout.** Part-time devs need a sustainable pace; plan rest weeks (see [[Focus, Time and Burnout for Part-Time Devs]]).
- **Forgetting existing users are a channel.** If you already sell a desktop app, its update notes and settings screen beat any cold launch channel.
- **Ignoring tax and admin.** App income is taxable almost everywhere: for example UK sole traders register for Self Assessment once trading income passes the £1,000 trading allowance, US developers report it on Schedule C, and EU countries have their own self-employment registration (thresholds **unverified** for 2026–27). Keep store payout reports.
- **Skipping the unit-economics check.** If the installs needed are 10× what your channels can deliver, no amount of polish fixes it.

## FAQ

**How do I know an idea is validated enough to start building?**
When people you didn't already know have shown intent: sign-ups with a price visible, pre-orders, or "can I pay for this?" messages. Praise alone doesn't count. See [[Validating App Ideas]].

**Subscription or one-off price for a small utility?**
Subscriptions fit ongoing value (sync, content, AI costs); a one-off or lifetime price fits a tool that just works. Many indies offer both. [[Monetisation and Payments]] has the decision table.

**Should I launch on iOS and Android at once?**
Only if your stack makes it cheap (Expo, Flutter) and your audience is on both. Otherwise launch where most of your audience is and add the other later.

**How long does Google's closed test take?**
New personal Play developer accounts need at least 12 testers opted in for 14 continuous days before applying for production access. Start it during the build; see [[Shipping to the App Stores]].

**Is Product Hunt worth it for a gaming utility?**
Usually not; the audience is makers and tech workers. Game Discords, subreddits and creators fit better.

**When should I quit a project?**
After about 3 months live with no clear signal in installs, retention or revenue and no obvious fix. Use the keep/pivot/kill table and archive the code for reuse.

**Do I need a company to sell apps?**
Usually not; in the UK, US and most EU countries you can publish as an individual (sole trader / sole proprietor). A company (Ltd, LLC, GmbH…) changes the name shown on the store, your liability and your tax setup. Check with a local accountant; see [[Selling Apps MOC]].

**How much should I spend on ads at launch?**
Nothing until organic conversion and retention look healthy; then small Apple Search Ads tests on exact keywords. See [[App Store Optimisation]].

**How do I get featured by Apple or Google?**
Submit the App Store Connect featuring nomination 2–3 months before a launch or big update; build something that uses new OS features well (widgets, App Intents, Live Activities used properly), with strong accessibility and localisation. Google Play featuring depends on quality signals (vitals, ratings) and its own nomination channels. Nothing is guaranteed.

**How often should I ship updates after launch?**
Every 2–4 weeks in the first three months: users and reviewers notice an active app, and Apple's 2026 guideline changes allow removal of apps that look abandoned or attract no users.

**Can a one-person app look as polished as a big company's?**
Yes, if the scope is small. Spend the polish budget on the main flow, use platform components, and compare each screen with [[Sleek Mobile App UI References]].

## Unverified / changes fast
- Founder revenue stories are self-reported.
- Product Hunt traffic ranges come from one guide.
- Market stats come from a vendor report (RevenueCat SOSA 2026).
- Unit-economics and worked-example numbers are illustrative.
- Google's above-$1M rate card (shown only as images in the 2026-06 post); UK, US and EU tax thresholds.
- US link-out commission: the Ninth Circuit (2025-12) allowed Apple to seek a reasonable fee on external purchase links and sent the amount back to the district court (2026-04); no final rate found as of 2026-12-01. Treat "0%" as temporary.
- Upload requirements (Xcode 26 SDK, API 36, Play Billing Library 8) re-checked 2026-12-01 via search snippets.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — store rules that shape launch timing.
- [[Blogs, Newsletters and Communities]] — indie communities to learn from and launch in.
- [[Talks, Courses and Channels Worth Your Time]] — founder talks and channels.
- RevenueCat State of Subscription Apps: https://www.revenuecat.com/state-of-subscription-apps-2026/
- Apple App Store Small Business Program: https://developer.apple.com/app-store/small-business-program/
- Google Play app testing requirements for new personal accounts: https://support.google.com/googleplay/android-developer/answer/14151465
- Android Developers Blog, "A new era for choice and openness" (2026-03): https://android-developers.googleblog.com/2026/03/a-new-era-for-choice-and-openness.html

## Sources
- https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026 (checked 2026-11)
- https://saastr.com/the-top-10-learnings-from-revenuecats-state-of-subscription-apps-how-115000-mobile-apps-deliver-16b-in-revenue-whats-working-whats-quietly-killing-growth (2026-11)
- https://macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps/ (2026-11)
- https://hn.svelte.dev/item/43201194 (2026-11)
- https://hackernoon.com/lessons-from-my-first-profitable-ios-app-%241400-in-90-days (2026-11)
- https://www.indiehackers.com/post/making-9k-mo-with-a-mobile-app-until-platform-risk-took-its-toll-jChJ6O2CpPMaLCa4NypB (2026-11)
- https://indiehackers.com/post/tech/building-a-mobile-app-portfolio-to-15k-mo-5jpsSF0k2OZKIntPYgTT (2026-11)
- https://www.indiehackers.com/post/writing-code-was-easy-getting-the-first-100-users-not-so-much-here-is-my-2026-launch-guide-76792a7164 (2026-11)
- https://www.indiehackers.com/post/solo-dev-here-nobody-using-my-app-how-do-you-actually-do-marketing-4e4bfad079 (2026-11)
- https://dev.to/hiyoyok/product-hunt-launch-for-an-indie-mac-app-what-i-did-and-what-happened-5d6f (2026-11)
- https://dev.to/kanta13jp1/indie-dev-launch-strategy-getting-traction-on-producthunt-hackernews-and-reddit-18g6 (2026-11)
- https://dev.to/ahmet_saridag_9232a4f1a24/best-marketing-channels-for-indie-developers-that-actually-move-the-needle-155m (2026-11)
- https://www.producthunt.com/p/self-promotion/i-got-300-users-from-two-reddit-posts-here-s-what-worked (2026-11)
- https://appfigures.com/resources/guides/your-first-1000-users (2026-11)
- https://developer.apple.com/forums/thread/800398 (2026-11)
- https://support.google.com/googleplay/android-developer/answer/14151465?hl=en (2026-11)
- https://android-developers.googleblog.com/2026/03/a-new-era-for-choice-and-openness.html — 5% billing + service fee split, rollout dates (checked 2026-11-28)
- https://www.revenuecat.com/pricing — free to $2,500 MTR then 1% (2026-11-28)

- https://www.macrumors.com/2025/12/11/apple-app-store-fees-external-payment-links/ — appeals ruling on link-out fees (2026-12-01)
- https://www.macrumors.com/2026/04/29/epic-games-wins-reversal-app-store-fee-battle/ — case back to district court (headline, 2026-12-01)
- https://support.google.com/googleplay/android-developer/answer/16561298 — API 36 from 2026-08-31 (2026-12-01)

## Related
- [[Sleek Mobile App UI References]] · [[UI Review Checklist]] · [[Customer Support and Refunds Playbook]] · [[Discord Bot Monetisation and Growth]]
- [[Choosing an App Stack]] · [[Full-stack Starter Template for a Solo Dev]] · [[Mobile App Build Walkthrough with Expo]] · [[Monetisation and Payments]] · [[App Store Optimisation]] · [[Retention Onboarding and Push]] · [[App Dev Learning Resources]] · [[Validating App Ideas]] · [[Launch Plan Template]] · [[What to Build - Small Dev Takeaways]] · [[Selling Apps MOC]] · [[App Development MOC]]
