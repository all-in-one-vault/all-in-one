---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, strategy]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "The whole Player & User Psychology section boiled down to decisions a solo dev can act on this month: which Roblox game, web app or desktop utility to build, how to make the first 5 minutes work, which return mechanics to launch with, how to monetise ethically, what numbers to hit, and an 8-week plan."
use-when: ["starting a new Roblox game, web app or desktop utility and wanting the short version", "deciding what to build next", "planning the first 8 weeks after launch", "briefing an AI assistant on player psychology in one page"]
stack: [roblox, web, desktop, mobile]
level: beginner
verified: 2026-11-28
---

# What to Build: Small Dev Takeaways

> [!summary] TL;DR
> - **Roblox:** proven loop + trend skin + social twist + reward in 30 s + timers + weekly events. Retention now drives discovery (D1, D2–7, D8–28, organic only).
> - **Web/desktop apps:** stability and speed first, value before any ask, honest pricing, easy cancel. Utilities retain by working silently every time.
> - **Launch with:** daily reward (forgiving) + a 5–15 min timer + collection index + one weekly event + a social hook (games); activation checklist + opt-in reminders + weekly value recap (apps).
> - **Monetise ethically:** odds shown, real prices, confirmation, no fake urgency, free path to power, kid-safe defaults. This is now policy and increasingly law.
> - **Targets:** Roblox D1: beat the ~10% median, 12%+ is a good start, ~15%+ organic before scaling ads, 20%+ is top tier (top 1% ~22%; GameAnalytics data); under ~8% fix onboarding first. Mobile D1 30%+ is "good"; track activation for apps.
> - Fix one funnel drop per week; small weekly updates beat rare big ones.

## Use this note when

- You want the one-page version before building.
- You are choosing between ideas.
- **Read instead:** the full scored audit → [[Motivation Design Checklist for Apps and Games]]; the evidence → every note linked below; the vault-wide build process → [[App Building Hub]].

The whole folder boiled down to decisions a solo dev or small team can act on this month. Every point links back to its evidence note.

## 1. Pick the game (Roblox)

- **Remix, don't invent**: take a proven loop (farming, idle tycoon, pets, merge, raid/steal, fashion contest, co-op survival) and give it a Roblox-native, social, show-off-able twist. ([[Roblox Audience and Virality]])
- **Ride a trend fast**: meme/IP-adjacent themes spike in searches. Ship a playable version in days, then iterate. Parody the vibe, don't use trademarks.
- **Pick 2–3 motivations** (e.g. Completion + Community + Excitement) and serve them hard. ([[Player Motivation Models]])
- **Under-served Roblox templates** per Naavik: idle arcade, coin-looter, strategy/4X-lite.
- **Pick the age target on purpose**: if you want under-16 reach, the game must pass Kids/Select labelling (no free-form drawing, not a pure hangout, no reward-for-viewing autoplay feeds) and you need ID verification, 2SV and Roblox Plus. ([[Dark Patterns and Ethical Monetization]])

## 1b. Pick the app (web or desktop)

- Build for a **specific, frequent pain** you or a community feel (gamers who switch headset and speakers every session; Discord mods who delete the same scam links every day). ([[Finding App Ideas]], [[Validating App Ideas]])
- Motivations for utilities are **Competence** (it works, I can see the result) and **Autonomy** (I control it). Gamification rarely fits.
- The habit is the trigger the user already has (launching a game, copying text, joining a call). Hook onto it; don't invent a new daily ritual.
- Score the idea with [[App Idea Evaluator]] and check [[Feature Ideas Bank]] for proven features.

## 1c. Pick the Discord bot

- **Serve the server owner first, members second.** Owners install bots; members keep them. A bot that saves a moderator 10 minutes a day stays installed; a novelty bot gets kicked within a week. ([[Discord Bot Features That Make a Great Bot]])
- **Pick one job**: moderation/anti-scam, onboarding/roles, levelling/engagement, games/economy, utility (reminders, polls, music alternatives), or a companion to your own game.
- **Return reason is the server's rhythm**: daily questions, weekly events, game nights, leaderboards that reset monthly. The bot amplifies a community habit rather than inventing one ([[Community and Moderation Psychology]]).
- **Age reality (2026)**: Discord's minimum age is 13 (higher in some countries), and Discord moved all accounts to teen-appropriate defaults, with global age assurance rolling out from 2026-09-22 for anyone who wants adult content or settings. Design bot features that are fine for teens by default.
- Look at what the top bots do in [[Discord Bot Teardowns - What the Top Bots Do Right]] and how they earn in [[Discord Bot Monetisation and Growth]].

## 2. Build the first 5 minutes

- Player does the core action in **<10 s** and gets a reward in **<30 s** (rules of thumb).
- App user sees a real result in **<2 min** (e.g. the first screenshot is annotated and copied; the bot removes its first scam link; the first workout is logged).
- Contextual tutorial only. No popups, shop or daily-reward modal on first join.
- Tease the next unlock before minute 5; end session 1 on a high (peak-end).
- Instrument a funnel: join → first action → first reward → first upgrade → second session. ([[First-Time User Experience]])

## 3. Make it feel good

- Juice pass: tweened UI, particles, rising SFX, number pops, light shake. Test on a cheap phone. ([[Core Loops, Progression and Rewards]], [[Game Feel and Juice]])
- Sessions are ~10 min median on Roblox, so every session must complete *something*.
- Apps: one small delight per success moment (checkmark animation, satisfying toast). ([[Delight and Polish Details]])

## 4. Give reasons to return (launch with these)

**Games**
- Daily reward calendar + soft streak (grace day, freeze/repair). ([[Habit and Streak Design]])
- A 5–15 min restock/rotation or idle-earnings timer.
- Collection index with silhouettes.
- One weekly event slot (template it). Seasonal events on the calendar.
- Co-op or friendly-rivalry hook (gifting, trading, raid/defend, shared plot). ([[Retention Mechanics That Work]])

**Web apps**
- Investment: saved work, templates, history, teammates.
- Opt-in reminder at the user's chosen time; weekly value recap.
- Weekly streak instead of daily for adults.

**Desktop utilities**
- Start with Windows (opt-in), never crash, apply automatically.
- Optional monthly recap ("profiles applied 84 times").
- No streaks or daily rewards.

## 5. Monetise ethically

- **Roblox:** cosmetics, convenience passes, a free-track season pass, honest boosts. Odds shown for anything paid and random. Respect `PolicyService` flags. Show real Robux prices, confirm purchases, no fake discounts or reset timers, no pay prompts after losses. No reward-for-watching feeds (excluded from Roblox Kids & Select). ([[Dark Patterns and Ethical Monetization]], [[Monetisation Policy, Safety and Age Rules]])
- **Desktop utility:** free core + Pro one-time licence or honest subscription with a perpetual fallback; upgrade prompts only at feature boundaries. ([[Pricing Models for Desktop Utilities]], [[Free vs Pro Feature Splits]])
- **Web app:** freemium with a clear limit or a hard paywall with an honest trial; reminder before charging; self-serve cancel.
- **Never:** hidden odds, fake scarcity, confirmshaming, pre-ticked add-ons, hard cancellation. FTC fined Epic, HoYoverse and Amazon for versions of these; the EU's Digital Fairness Act proposal would ban paid loot boxes for minors. ([[Dark Patterns and the Law - Regulation Tracker]])
  - *Update 2026-11-28:* the Commission formally adopted the DFA proposal on 2026-11-11 (COM(2026) 1100). Reported contents cover addictive design, subscriptions, personalised practices and AI-assisted shopping, with fines up to 6% of worldwide turnover. Whether the adopted text keeps a loot box ban for minors in the form trailed earlier is **unverified**; it still has to pass Parliament and Council (forecast late 2027 at the earliest). Brazil already restricts loot boxes for minors since 2026-03-17.

## 6. Measure and iterate

- Weekly: D1, D7, session length, funnel drop-offs, crash/FPS, payer conversion; activation rate for apps.
- Targets on Roblox: beat the median (D1 10%, D7 1.6%). 12%+ D1 is a good start; aim for ~15%+ organic D1 before scaling ads (20%+ is top tier). Ad-acquired users don't count toward Roblox's ranking signals anyway. ([[Engagement Metrics and Benchmarks]])
- Fix the biggest funnel drop, ship, re-measure. Small weekly updates beat rare big ones.
- Pick a North Star (play days per user; profiles auto-applied per week) and guardrails (crash rate, complaints, refunds).

## 7. For non-game apps

- Stability and speed first. Deliver value before asking for permissions, ratings or payment.
- Honest trial with a reminder, easy cancel, annual plan plus a cheap or ad tier.
- Ask for reviews after a success moment, with the native prompt. ([[App User Preferences and Reviews]])
- Privacy: minimum data, opt-in telemetry, especially for security tools.

## 8. Watch the market

- Hybrid-casual is the growth segment on mobile. Plan live ops and a season pass from day one. ([[Mobile Game Trends 2025-2026]])
- Roblox's audience is ageing up: 18+ is the fastest-growing and best-monetising cohort, but ~1/3 of age-checked users are under 13. Design safe-by-default.
- Regulation is moving toward: real prices on virtual currency, no paid randomness for minors, easy cancellation, a switch for compulsive-use features. Build that way now.

## Decision guide

| If you have… | Build… | Because… |
|---|---|---|
| 2–4 weeks, solo, want players fast | Roblox remix game | Free distribution, proven loops, fast iteration |
| A real PC pain you feel daily | Desktop tray utility | Small scope, one-time sales work, loyal users |
| A community you already run or moderate | Discord bot | Users arrive with the server; quick to ship ([[Discord Bots Build Guide]]) |
| A personal routine people track | Habit or workout mobile app | Daily trigger built in; streaks fit ([[Habit and Streak Design]]) |
| A workflow many people share | Web app / PWA | Easy to try, easy to share ([[Web Apps and PWAs Build Guide]]) |
| A mobile game idea | Hybrid-casual, or prototype it on Roblox first | Mobile UA is expensive; Roblox tests the loop cheaply |
| A security idea | Start with a narrow tool (TOTP, breach check) before a full password manager | Trust takes time; scope control ([[Other Security and Privacy App Ideas]]) |

## 8-week plan after launch

| Week | Focus | Exit check |
|---|---|---|
| 1 | Fix crashes and the biggest FTUE drop | Crash-free 99%+, funnel drop halved |
| 2 | First-reward and activation timing | Activation/first reward faster |
| 3 | Daily reasons to return | D2–7 improving |
| 4 | First weekly event (template) | Event-week retention lift |
| 5 | Social hook polish | Co-play/invite rate up |
| 6 | Monetisation pass (ethical checklist) | Payer conversion up, no complaint spike |
| 7 | Content update + changelog | D8–28 holding |
| 8 | Review metrics, decide continue/pivot/kill | Clear decision ([[Finishing, Shipping and Killing Projects]]) |

## One-page checklist

- [ ] Core loop fun in grey-box (or app shows value in 2 min)
- [ ] Reward in first 30 s, next goal always visible
- [ ] Funnel analytics live before launch
- [ ] Daily + streak + timer + index + weekly event (games)
- [ ] Social hook (co-op/trade/gift/raid)
- [ ] Odds disclosure + PolicyService + purchase confirmation
- [ ] Mobile performance pass
- [ ] Weekly update cadence planned for 8 weeks
- [ ] No red flags from [[Motivation Design Checklist for Apps and Games]]

## How strong is the evidence behind each takeaway?

The takeaways above mix research, platform data and practitioner rules of thumb. An AI should weigh them differently.

| Takeaway | Evidence type | Strength | Where it comes from |
|---|---|---|---|
| Competence, autonomy and relatedness predict enjoyment and return play | Peer-reviewed, replicated | **Strong** | Ryan, Rigby and Przybylski (2006); Przybylski, Rigby and Ryan (2010) review; PENS questionnaire studies ([[Player Motivation Models]]) |
| Retention drives Roblox discovery | Platform documentation | **Strong (for Roblox)** | Roblox discovery post, June 2026; Creator Hub discovery docs |
| Roblox median D1 ~10%, D7 ~1.6% | Industry dataset | **Medium** | GameAnalytics Roblox report via secondary coverage ([[Engagement Metrics and Benchmarks]]) |
| Habits take about two months, with huge spread | Systematic review | **Medium** | Lally et al. (2010), median 66 days, range 18–254; Singh et al. (2024) review: medians 59–66 days, individual range 4–335 ([[Habit and Streak Design]]) |
| Streak freezes and grace days reduce churn | Company A/B tests | **Medium** (one company, published by itself) | Duolingo blog posts on streak experiments |
| Reward in 30 s, core action in 10 s | Practitioner guidance | **Weak (rule of thumb)** | Roblox onboarding docs and designer talks; not a measured standard |
| Endowed progress and goal gradient speed completion | Field experiments | **Medium-strong** | Nunes and Drèze (2006) car-wash cards (34% vs 19% completion); Kivetz, Urminsky and Zheng (2006) coffee cards |
| Dark patterns raise short-term conversion and long-term complaints | Experiments plus regulator cases | **Strong for conversion, medium for churn** | Luguri and Strahilevitz, *Journal of Legal Analysis* (2021): mild dark patterns roughly doubled sign-ups and aggressive ones nearly quadrupled them; FTC cases ([[Dark Patterns and Ethical Monetization]]) |
| Small weekly updates beat rare big ones | Practitioner experience | **Weak to medium** | Live-ops coverage (AppMagic event counts); no controlled study |

**How to use this:** follow the strong items as defaults. Treat the weak items as starting values to test against your own funnel. Never cite a rule of thumb as a benchmark in a pitch.

## Worked example

**Applying the one-page plan to an example audio-switcher tray app (Windows) for its first 8 weeks.**

**Step 1: Pick the motivation.** Competence ("sound goes to the right device and I can hear it") and autonomy ("I choose per app"). No streaks, no daily rewards. Hook onto triggers the user already has: launching a game, joining a call, plugging in a headset.

**Step 2: First 5 minutes (target: real result in under 2 minutes).**

| Screen | What happens | Event logged (opt-in telemetry, no IDs) |
|---|---|---|
| Installer finish | "Launch now" ticked; "Start with Windows" unticked, offered later | `install_complete` |
| First run | Lists output devices; one dropdown per device, a "Play test sound" button | `first_run`, `device_count_bucket` |
| Device switched | Output changes instantly; the test sound plays on the new device | `first_switch` (time since first run) |
| "Add an app rule" | Picks from running processes or the Steam library | `first_rule_created` |
| Rule fires | Tray toast: "Valorant → Headset" | `first_auto_switch` = **activation** |
| After 3rd auto-switch | One prompt: "Start with Windows so rules apply automatically?" | `autostart_enabled` |

**Step 3: Targets to set (own baselines; no public benchmark exists, see [[Measuring Retention for Desktop Utilities]]).**
- Activation (first auto-switch within 24 h of install): aim 50%+.
- Median time to first switch: under 60 s.
- 7-day "alive" retention (app ran on 2+ days in the first week): set a baseline in week 1, then try to raise it by 5 points by week 8.
- Crash-free sessions: 99.5%+. An audio tool that cuts sound mid-call or mid-match gets uninstalled and a 1-star review.

**Step 4: Monetisation decision.** Free: manual switching plus 3 app rules. Pro (one-time, about $6–$10 / £5–£9 / €6–€10, test it): unlimited rules, hotkeys, per-app volume presets. The upgrade prompt appears only when the user tries to add a 4th rule, never on launch. See [[Free vs Pro Feature Splits]].

**Step 5: 8-week plan applied.**

| Week | Audio-switcher focus | Exit check |
|---|---|---|
| 1 | Fix crashes across common USB, Bluetooth and HDMI devices; check that nothing touches anti-cheat-protected games ([[Anti-Cheat Compatibility Checklist]]) | Crash-free 99.5%+ |
| 2 | Shorten install → first switch | Median under 60 s |
| 3 | App-rule matching accuracy (games, browsers, call apps) | 90%+ of launches matched |
| 4 | Monthly recap toast ("Rules switched your audio 84 times in November") — opt-in | Recap opened by 20%+ |
| 5 | Review prompt after the 10th successful auto-switch | Rating 4.5+ |
| 6 | Pro boundary copy and price test | Conversion up, refunds flat |
| 7 | Changelog + small feature (per-app volume presets) | Week-4 alive retention holding |
| 8 | Decide continue/pivot/kill | Written decision |

**What not to copy from the Roblox plan:** daily rewards, timers, collection indexes and events. For a utility, reliability is the retention mechanic.

## Benchmarks at a glance (what "good" means per product type)

Use these to set first targets, then replace them with your own week-1 baseline. Full detail and caveats in [[Engagement Metrics and Benchmarks]].

| Product | D1 | D7 | D30 / D28 | Source and caveat |
|---|---|---|---|---|
| Roblox game (median) | ~10% | ~1.6% | ~0.5% | GameAnalytics Roblox data via secondary summary |
| Roblox game (top 1%) | ~22% | ~9% | ~4.7% | same |
| Mobile game (median) | ~22% | ~3.4–4% | under 3% (75% of games) | GameAnalytics 2025/2026 mobile benchmarks |
| Mobile game (top 25%) | ~26–30% | not clearly published | — | same; reports differ |
| All mobile apps (average) | ~26% | ~13% | ~7% | Adjust benchmark page (older, all categories) |
| Subscription app trial → paid | — | — | — | RevenueCat State of Subscription Apps 2026 (see the metrics note for figures) |
| Desktop utility | no public benchmark | — | — | Set your own "alive" retention baseline ([[Measuring Retention for Desktop Utilities]]) |
| Discord bot | no public benchmark | — | — | Track server retention (still installed after 7 and 30 days) and weekly active servers |

## What great looks like: go / no-go gates before scaling

Do not spend on ads, big content or monetisation until a product passes its gate. Gates are rules of thumb; adjust after measuring.

| Gate | Roblox game | Web / mobile app | Desktop utility | Discord bot |
|---|---|---|---|---|
| G1 Activation | 85%+ reach the first reward | 40%+ hit the activation event in session 1 | 50%+ reach first automatic action within 24 h | 60%+ of new servers run a configured command within 24 h |
| G2 Early return | D1 12%+ organic | D1 25%+ (or above your category) | Ran on 2+ days in week 1 for 50%+ | Still installed at day 7 in 70%+ of servers |
| G3 Habit | D7 3%+ and rising | Week-4 retention flat for 3 cohorts (the "smile" flattens) | Week-4 alive retention stable | Weekly active servers growing week on week |
| G4 Ethics | Odds shown, PolicyService, no fake timers | Cancel ≤ 2 clicks, reminder before charge | No nagging, opt-in telemetry | No DM spam, least-privilege permissions |
| G5 Money | Payer rate measured, refunds and complaints flat | Trial → paid measured; refunds under ~5% | Pro conversion measured; refund rate low | Premium per-server conversion measured |

## The 2026 legal floor in one table (UK / EU / US)

Not legal advice; details and sources in [[Dark Patterns and the Law - Regulation Tracker]].

| Topic | UK | EU | US |
|---|---|---|---|
| Fake urgency, fake scarcity, drip pricing | Banned; CMA can fine up to 10% of turnover directly (DMCC Act, since 2025-04-06) | Banned under the UCPD; Digital Fairness Act proposal (2026-11-11) adds a blacklist and 6% fines, not yet law | FTC Section 5 cases; state laws |
| Subscriptions | Existing 14-day cancellation rules; DMCC subscription regime targeted spring 2027 | Consumer Rights Directive; DFA proposal adds a cancel button | ROSCA; click-to-cancel rule vacated 2025-07-08, new FTC rulemaking started 2026; state auto-renewal laws |
| Loot boxes | No ban; industry principles (no sales to under-18s without parental consent) | DSA Art. 28 guidelines (July 2025) ask platforms to restrict loot boxes and intermediate currencies for minors; DFA proposal would ban paid loot boxes for minors | No federal ban; FTC HoYoverse order (2025) as a template |
| Children's design | ICO Children's Code (no nudges to extend use or weaken privacy); Online Safety Act children's codes in force since 2025-07-25 | DSA Art. 28 guidelines: streaks, autoplay and push notifications off by default for minors | COPPA amended rule (compliance 2026-04-22); state design codes (Nebraska, Vermont from 2027) and app-store age laws (Texas in effect during litigation, Utah delayed to 2027-05-06) |

## Second worked example: a server-onboarding Discord bot, first 8 weeks

**Product:** a bot that greets new members, gives them roles from a short quiz, and points them to three starter channels.

| Week | Focus | Exit check |
|---|---|---|
| 1 | `/setup` wizard: pick welcome channel, roles, three starter channels in under 3 minutes | 60%+ of new installs finish setup in 24 h |
| 2 | Member-side flow: button-based role picker, no typing | 50%+ of new members pick a role within 10 minutes of joining |
| 3 | Owner value recap: weekly embed "42 new members, 31 picked roles, 18 posted in #introductions" | Recap kept on by 70%+ of servers |
| 4 | Reliability: rate limits, restarts, permission errors explained in plain words ([[Discord Bot Architecture and Scaling]]) | Error rate under 0.5% of interactions |
| 5 | Moderation safety: anti-raid join-rate limit, scam-link check ([[Discord Bot Security, Permissions and Abuse Prevention]]) | No raid incidents reported |
| 6 | Premium test: custom welcome images and analytics history per server | Conversion measured; free tier unchanged |
| 7 | Listing page and screenshots on bot lists | Install → setup rate holding |
| 8 | Decide continue/pivot/kill | Servers still installed at day 30 above 50% |

**What not to copy from the game plan:** member streaks, daily rewards and leaderboards for the onboarding bot. Its value is quiet usefulness for owners; engagement mechanics belong in community bots with that as the job.

## Common AI mistakes when choosing what to build

- **Applying mobile-game retention targets to Roblox, utilities or bots.** Each has a different baseline; use the table above.
- **Recommending gamification for tools.** Adults using utilities want reliability, not badges.
- **Skipping instrumentation until after launch.** Without the funnel you can't tell which of the 8 weeks' fixes worked.
- **Proposing paid random items without the age and region checks.** Brazil, Roblox policy and the EU direction all point the same way.
- **Planning a large launch instead of weekly increments.** Small, measured changes compound; large launches hide which change helped.
- **Treating a viral spike as product-market fit.** Check D7 and D30 of the spike cohort before investing.

## Pitfalls

- **Building something new and untested.** Fix: remix proven loops; validate app ideas first.
- **Monetising before retention.** Fix: D1/D7 first.
- **Adding game mechanics to a utility.** Fix: reliability is the retention mechanic.
- **Copying mobile F2P tricks to a kids' audience.** Fix: kid-safe defaults; the law is heading there.
- **Big rare updates.** Fix: small weekly ones.
- **Treating rules of thumb as benchmarks.** Fix: use the evidence table above; set your own baseline in week 1.
- **Building three products at once.** Fix: pick one for the 8-week plan; the others wait ([[Focus, Time and Burnout for Part-Time Devs]]).

## FAQ

**I have one free month. Roblox game, desktop tray tool or security app?**
For fast feedback, the Roblox remix game: free distribution and a loop you can test in days. A small tray tool (audio switcher, clipboard history, screenshot tool) is the best one-time-sale product. A security app needs the longest trust-building and security work, so start with a narrow tool such as a 2FA authenticator ([[Other Security and Privacy App Ideas]]).

**Should a utility have gamification at all?**
Almost never. A monthly recap or a "rules applied" count is the most you need. Badges and streaks in a tool feel patronising to adults who just want it to work.

**What numbers tell me to keep going after 8 weeks?**
For Roblox, organic D1 of ~15%+ (20%+ is top tier) and a stable or rising D8–28. For a utility, rising activation, flat or falling uninstalls, and a few unprompted good reviews. If neither moves after two focused fixes, see [[Finishing, Shipping and Killing Projects]].

**When should I start monetising?**
After the loop retains. On Roblox, have ethical passes ready at launch, but don't push them until D1 is healthy. On desktop, ship Pro on day one if the free/pro split is clear; just don't nag.

**Is the 10 s / 30 s / 2 min rule real?**
It's practitioner guidance, not a measured standard. Use it as a target and measure your own time-to-first-reward.

**Do I need legal advice for loot boxes or subscriptions?**
For a small seller anywhere: show odds, avoid paid random items for children, make cancel easy and send renewal reminders. That covers the direction of US, UK, EU and Brazil rules as of 2026-11. See [[Dark Patterns and the Law - Regulation Tracker]] before launching a subscription.

**How do I brief an AI assistant with this note?**
Paste the TL;DR plus the decision guide and tell it which product you're building. Then point it to the matching evidence note from the "Read instead" list.

**Should a Discord bot have streaks and daily rewards?**
Only if engagement is the bot's job (an economy or levelling bot) and the server wants it. Make daily rewards claimable without pings, and let owners turn them off. Utility and moderation bots should not have them.

**Which benchmark should I trust when sources disagree?**
Use the one whose sample matches your product (platform, genre, organic vs paid users), then replace it with your own week-1 baseline. Treat any single number as a range.

## Unverified / changes fast

- Gate values in "go / no-go gates" are rules of thumb, not published standards.
- Discord age-assurance rollout (started 2026-09-22 per press reports) and US state laws (Texas app-store law in effect during appeal; Utah compliance moved to 2027-05-06; Vermont design code 2027-01-01; Nebraska reported July 2026) are from secondary sources checked 2026-12-01.
- Roblox discovery, Kids/Select and policy details change; check the linked Roblox notes.
- "Rules of thumb" timings (10 s, 30 s, 2 min) are practitioner guidance, not measured standards.
- Naavik's under-served template list is from a 2025 analysis.
- DFA contents after adoption (2026-11-11) are from law-firm summaries; the loot box provision is **unverified**.
- Luguri and Strahilevitz effect sizes and Nunes and Drèze percentages are from knowledge.
- The audio-switcher price range and targets in the worked example are suggestions to test, not market data.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: *The Mom Test* (validate first), *Shape Up* (plan in fixed cycles), *Don't Make Me Think*.
- [[Talks, Courses and Channels Worth Your Time]]: GDC design talks and RDC talks.
- [[Indie Desktop App Case Studies]]: what small paid utilities actually earn.
- Roblox Creator Hub, onboarding guidance: https://create.roblox.com/docs/production/game-design/onboarding
- Singh, B. et al. (2024), "Time to Form a Habit", *Healthcare* 12(23):2488: https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/
- Luguri, J. and Strahilevitz, L. (2021), "Shining a Light on Dark Patterns", *Journal of Legal Analysis* 13: https://doi.org/10.1093/jla/laaa006 (DOI from knowledge)
- Baker McKenzie on the DFA proposal (2026-11): https://www.bakermckenzie.com/en/insight/publications/2026/11/european-union-the-eu-digital-fairness-act-proposal

## Sources

- https://naavik.co/digest/predicting-the-next-big-hits-on-roblox/
- https://about.roblox.com/newsroom/2026/06/optimizing-discovery-great-games-reach-millions-players-roblox
- https://create.roblox.com/docs/production/game-design/onboarding
- https://create.roblox.com/docs/production/monetization/paid-random-items
- https://devforum.roblox.com/t/roblox-kids-and-select-new-restrictions-on-reward-driven-media-feeds/4829188
- https://about.roblox.com/en-au/newsroom/2026/04/introducing-roblox-kids-and-select-accounts (checked 2026-11)
- https://gamedevreports.substack.com/p/gameanalytics-key-roblox-and-roblox
- https://www.deconstructoroffun.com/blog/2026/2/2/state-of-mobile-2026
- https://www.revenuecat.com/state-of-subscription-apps-2026/
- https://blog.duolingo.com/improving-the-streak
- https://thenextweb.com/news/eu-digital-fairness-act-loot-boxes-dark-patterns (checked 2026-11)
- https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game (GameAnalytics 2026 mobile/PC benchmarks; checked 2026-12-01)
- https://www.adjust.com/blog/what-makes-a-good-retention-rate/ (all-app retention averages; checked 2026-12-01)
- https://thenextweb.com/news/discord-global-age-checks-teen-default (Discord age checks; checked 2026-12-01)
- https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors (DSA Art. 28 guidelines, July 2025)
- https://fpf.org/blog/comparing-enacted-app-store-accountability-acts/ (US app-store age laws; checked 2026-12-01)

## Related

- [[Player & User Psychology MOC]]
- [[Motivation Design Checklist for Apps and Games]] · [[App Building Hub]] · [[Feature Ideas Bank]]
- [[Tray Utilities and Background Helpers Build Guide]] · [[Discord Bots Build Guide]] · [[Roblox Development MOC]]
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Dark Patterns and the Law - Regulation Tracker]]
