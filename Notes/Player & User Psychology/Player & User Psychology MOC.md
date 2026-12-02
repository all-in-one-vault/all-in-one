---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, moc]
source: claude-chat
cssclasses: [sec-psych]
type: moc
summary: "Map of the Player & User Psychology section: why people play and keep using apps, first sessions, loops, habits and streaks, retention, metrics (including desktop-utility retention), accessibility, AI trust, community and moderation, culture and localisation, audiences, market trends, reviews, dark patterns and the law, difficulty and flow, leaderboards and competition, designing for children and teens, churn and win-back, collection and ownership, cooperation and gifting, notifications and attention, digital wellbeing, with reading orders for Roblox games, web apps and desktop utilities."
use-when: ["starting any game or app and needing the psychology notes in the right order", "finding the note that answers a motivation, retention, metrics or ethics question", "briefing an AI assistant on which psychology notes to read"]
level: beginner
verified: 2026-11-28
---

# Player & User Psychology MOC

> [!summary] TL;DR
> - Start with [[What to Build - Small Dev Takeaways]] for the one-page answer, then run [[Motivation Design Checklist for Apps and Games]] on your plan.
> - The theory lives in [[Player Motivation Models]], [[Core Loops, Progression and Rewards]] and [[Behavioural Science Cheat Sheet for Product Design]].
> - Retention work: [[First-Time User Experience]] → [[Retention Mechanics That Work]] → [[Habit and Streak Design]], measured with [[Engagement Metrics and Benchmarks]].
> - Never ship monetisation without reading [[Dark Patterns and Ethical Monetization]] and [[Dark Patterns and the Law - Regulation Tracker]].
> - Facts current to 2026-11-27; many market numbers come from secondary coverage and are flagged in each note.
> - **2026-11-28 expansion:** every note now has a `## Worked example` applied to sample projects (Roblox simulators, Discord bots, habit and workout mobile apps, recipe and notes web apps, tray tools such as screenshot, clipboard and audio utilities), a `## FAQ` and a `## Real-world references` list. Fast-changing law (EU DFA adopted as a proposal 2026-11-11, FTC click-to-cancel ANPRM, COPPA 2026-04-22, UK subscriptions spring 2027, Brazil loot box decree) was re-checked.
> - **2026-12-01 expansion:** every note gained a "What great looks like" acceptance checklist, a second worked example in a different project type (Discord bots, mobile apps, browser extension, web comments, obby, hybrid-casual game), "Common AI mistakes", tuned starting numbers (timers, reward schedules, pity maths, soft-launch gates, ad pacing) and more code. New benchmark tables (Roblox median D1 ~10% / D7 ~1.6%; mobile median D1 ~22%; Adjust all-app D1 ~26%). Legal re-check: EU DSA Art. 28 minors guidelines (streaks, autoplay, push off by default for minors; loot boxes restricted), Ofcom children's codes (2025-07-25), US app-store age laws (Texas in effect during appeal; Utah 2027-05-06), Discord teen-by-default (global rollout from 2026-09-22), EU AI Act Art. 50 (applies 2026-08-02). One correction: a rebirth option in the cost-curve example failed when simulated.
> - **2026-12-01 new notes:** [[Difficulty, Flow and Frustration Design]] (challenge curves, failure cost, DDA, rage-quit funnels), [[Competition, Leaderboards and Social Comparison]] (near-me boards, weekly leagues, ranked design), [[Designing for Children and Teens - Developmental Psychology]] (age-band defaults, Roblox 2026 age groups), [[Churn, Lapsed Users and Win-back Psychology]] (exit surveys, honest cancel flows, welcome-back design).
> - **2026-12-01 new notes (second batch):** [[Collection, Customisation and Ownership Psychology]] (endowment/IKEA effects, sets and pity simulation run 2026-12-01), [[Cooperation, Gifting and Social Play Psychology]] (interdependence, capped help requests, community goals, gifting rules for minors), [[Notifications, Interruptions and Attention Psychology]] (interruption cost, permission priming, notification budget scheduler), [[Digital Wellbeing and Healthy Engagement Design]] (stopping cues, break reminders, wellbeing metrics, Roblox and Instagram teen limits).
> - Books, talks and policy links behind these notes: [[Reference Library MOC]].

## Use this note when

- You need to find the right psychology note quickly.
- An AI assistant is about to plan a game or app and needs a reading list.
- **Read instead:** UI specifics → [[UI Design MOC]]; Roblox engineering → [[Roblox Development MOC]]; real app examples → [[App Teardowns MOC]]; the vault-wide build process → [[App Building Hub]].

## Start here (in this order)

1. [[What to Build - Small Dev Takeaways]]: the whole section as decisions, plus an 8-week plan.
2. [[Motivation Design Checklist for Apps and Games]]: the scored audit and the motivation brief template.
3. [[Player Motivation Models]]: who you are building for and why it feels good.
4. [[Core Loops, Progression and Rewards]]: the loop, rewards and progression.
5. [[First-Time User Experience]]: the first 5 minutes.
6. [[Retention Mechanics That Work]]: reasons to come back.
7. [[Dark Patterns and Ethical Monetization]]: the line you don't cross.

## All notes

### Why people play and use things

- [[Player Motivation Models]]: Bartle, Quantic Foundry's 12 motivations, Self-Determination Theory, Lazzaro's Four Keys, Octalysis, Fogg (B = MAP), Hexad and MDA; a motivation → mechanics → starting-numbers table; a shippable needs satisfaction/frustration survey; trivia Discord bot example.
- [[Behavioural Science Cheat Sheet for Product Design]]: about 30 named effects (now including implementation intentions, fresh start, temptation bundling, labour illusion) with evidence strength, ethical vs dark versions, tuned parameter starting values, a "nudge registry" (TypeScript) and the four persuasion-vs-manipulation tests; study-buddy Discord bot example.
- [[Core Loops, Progression and Rewards]]: loop layers, MDA, cost curves and rebirths (with a Python simulation run 2026-12-01), reward schedules and pity maths, loop recipes with numbers for ten product types, a reward-table template, economy sinks; Discord economy-bot inflation fix.

- [[Difficulty, Flow and Frustration Design]]: flow channel, saw-tooth curves, good vs bad frustration, failure-cost budget, per-step wall/confusion funnel (Python), generosity defaults, assist modes, help-only DDA (Luau), hint ladder (TypeScript), difficulty in apps; obby stage-14 wall and mobile puzzle hard-level examples.
- [[Collection, Customisation and Ownership Psychology]]: endowment, IKEA effect and psychological ownership, collection structures and starting numbers, duplicate-protection simulation (Python, run 2026-12-01), fair rarity sources, profile-cosmetics schema (TypeScript), collection log with set bonuses (Luau); Roblox pet collection book and Discord profile-card examples.
- [[Cooperation, Gifting and Social Play Psychology]]: relatedness, interdependence, reciprocity, Dunbar layers, co-op levels and starting numbers, asynchronous helping, gifting patterns and platform rules (Roblox Robux gifting 18+), guild design, capped help requests (TypeScript/SQL), community goal (Luau MemoryStore), ping system; mobile puzzle team help and Discord server-goal examples.
- [[Competition, Leaderboards and Social Comparison]]: social comparison and the N-effect, board types, Duolingo-style bucketed leagues (TypeScript), hidden rating vs visible rank, ranked anxiety, fairness and cheating, near-me board (Luau) and percentile SQL, Discord bot boards; fishing-simulator and study-bot examples.

### Getting and keeping users

- [[First-Time User Experience]]: Roblox FTUE principles, a timed first-session script across games, web apps, utilities and bots, adaptive stuck-hint code, activation, funnel logging (Luau and TypeScript), onboarding when children may use it; mobile workout-app example.
- [[Retention Mechanics That Work]]: which mechanic moves D1, D2–7, D8–30; tuning numbers for dailies, timers, passes, events and notifications; Roblox's 28-day discovery signals; minors' defaults under the EU DSA guidelines; forgiving daily reward in Luau and discord.js; Discord weekly-ritual example.
- [[Habit and Streak Design]]: habit science (Lally, Wood, Fogg, Eyal), streak options, edge cases (DST, travel, offline) with Vitest tests, kind-copy table, streaks and minors in 2026, streak code in TypeScript and Luau; reading-habit browser extension example.
- [[Accessibility as Motivation and Retention]]: why settings keep players (SDT, curb-cut effect), Ubisoft subtitle data, TLOU2, Forza, guidelines (GAG, XAG, WCAG), mobile (SwiftUI/Compose) and Discord bot accessibility, cognitive accessibility, acceptance targets; Roblox obby accessibility pass.
- [[Community and Moderation Psychology]]: online disinhibition, Riot's toxicity research, griefing, Ostrom-style sanctions, Discord engagement patterns and 2026 teen defaults, graduated-sanctions bot code, community-health measurement plan, Roblox filtering and BanAsync; web-app comments example.

- [[Notifications, Interruptions and Attention Psychology]]: interruption cost and attention research, value-to-interruption score, channels, permission priming (Expo), caps/quiet hours/back-off, per-user notification budget scheduler (TypeScript), notification inventory template, minors' defaults; habit-app reminders and Discord events-bot examples.
- [[Digital Wellbeing and Healthy Engagement Design]]: harmonious vs obsessive passion, gaming disorder, stopping cues and safer mechanics, control features, Roblox parental screen-time and Instagram teen limits, session-shape SQL, break reminder (Luau), "done for today" set (React), feature wellbeing review and statement template; Roblox late-night and short-video feed examples.
- [[Churn, Lapsed Users and Win-back Psychology]]: churn taxonomy, psychology of quitting, one-tap exit surveys, churn-risk SQL, cancel/pause flows that pass UK/EU/US rules (TypeScript state machine), welcome-back design (Luau), win-back cadence, involuntary churn; recipe SaaS and Discord bot removal examples.

### Trust and AI

- [[AI Features and User Trust Psychology]]: trust calibration, misuse/disuse, automation bias, algorithm aversion, explanations that backfire, undo and control, anthropomorphism, privacy fears, AI action log with undo (TypeScript), EU AI Act Art. 50 timing after the Omnibus, AI chat with minors; Discord thread-summariser example.

### Ethics and law

- [[Dark Patterns and Ethical Monetization]]: Brignull and Zagal taxonomies, grey areas, Roblox paid-random-item and Kids/Select rules, FTC cases, UK/EU/US side-by-side table, ethical monetisation numbers, odds/pity CI checks and Playwright dark-pattern tests; Discord economy-bot premium example.
- [[Dark Patterns and the Law - Regulation Tracker]]: US (FTC, ROSCA, COPPA, click-to-cancel, state app-store and design-code laws), EU (UCPD, DSA Art. 25 and 28 guidelines, CPC principles, DFA proposal), UK (DMCC, Children's Code, Ofcom children's codes), Brazil, Belgium, Australia, Korea, platforms (Roblox, Discord); children's-design side-by-side table; pet-egg game compliance example.

### Audiences and markets

- [[Designing for Children and Teens - Developmental Psychology]]: cognitive, social and motor development by age, an age-band defaults table (under 6 / 6–8 / 9–12 / 13–17), rewards, social, money and notifications for minors, Roblox 2026 age groups, UK/EU/US summary, age-band config (TypeScript), parental gate (React Native), PolicyService defaults (Luau); Roblox pet game and kids' reading app examples.

- [[Roblox Audience and Virality]]: 2025–2026 DAU and age split, Kids/Select tiers, Roblox retention benchmarks, Roblox-specific engagement patterns with numbers, AnalyticsService instrumentation code, virality playbook; co-op rope obby example.
- [[Mobile Game Trends 2025-2026]]: market shape, hybrid-casual, 4X, live ops, web shops, honest ads, 2026 benchmarks, soft-launch KPI gates, ad pacing (C#), store age signals; merge-game first-season example.
- [[App User Preferences and Reviews]]: 1-star vs 5-star drivers, rating prompt APIs (C#, Swift, Kotlin), review theme tagger (Python), Kano/NPS/CSAT methods, fake-review law; Discord bot reputation example.
- [[Localisation and Cultural Differences in Motivation]]: Roblox growth regions, culture models with limits, individual vs group framing, colour/number/gesture table, regional pricing, data-consent ages by region, two-slot event timing table, Discord command localisation; multilingual Discord bot example.

### Measuring

- [[Engagement Metrics and Benchmarks]]: definitions, benchmarks for mobile, PC, Roblox, all apps and subscriptions, Discord bot metrics, a measurement-plan template, healthy-engagement (wellbeing) signals, cohort/L28/D2–7 SQL, A/B sample-size code (checked in Python); community bot monthly review.
- [[Measuring Retention for Desktop Utilities]]: alive/engaged/value-delivered retention, ID-less update-check counting, an ID-less ping endpoint (Cloudflare Worker), proxies, cohort SQL, baselines with error bars; browser-extension retention example.

## If you are building X, read A → B → C

| Building | Read in this order |
|---|---|
| **Roblox simulator / tycoon** | [[Roblox Audience and Virality]] → [[Core Loops, Progression and Rewards]] → [[First-Time User Experience]] → [[Retention Mechanics That Work]] → [[Dark Patterns and Ethical Monetization]] → [[Engagement Metrics and Benchmarks]] |
| **Roblox game for young kids** | [[Designing for Children and Teens - Developmental Psychology]] → [[Dark Patterns and Ethical Monetization]] → [[Roblox Audience and Virality]] (account tiers) → [[Dark Patterns and the Law - Regulation Tracker]] → [[Habit and Streak Design]] |
| **Obby, platformer or puzzle game** | [[Difficulty, Flow and Frustration Design]] → [[Core Loops, Progression and Rewards]] → [[Competition, Leaderboards and Social Comparison]] (speedrun boards) → [[Engagement Metrics and Benchmarks]] |
| **Leaderboards, leagues or ranked mode** | [[Competition, Leaderboards and Social Comparison]] → [[Player Motivation Models]] → [[Community and Moderation Psychology]] → [[Designing for Children and Teens - Developmental Psychology]] (if minors) |
| **Subscription app losing users** | [[Churn, Lapsed Users and Win-back Psychology]] → [[Retention Mechanics That Work]] → [[Dark Patterns and the Law - Regulation Tracker]] (cancel rules) → [[Engagement Metrics and Benchmarks]] |
| **Desktop or gaming utility (tray tool, audio switcher, overlay)** | [[App User Preferences and Reviews]] → [[First-Time User Experience]] (desktop playbook) → [[Player Motivation Models]] (competence/autonomy) → [[Measuring Retention for Desktop Utilities]] → [[Motivation Design Checklist for Apps and Games]] |
| **Discord bot** | [[Community and Moderation Psychology]] → [[First-Time User Experience]] (bot setup example) → [[Retention Mechanics That Work]] (weekly rituals, `/daily`) → [[Engagement Metrics and Benchmarks]] (bot metrics) → [[Dark Patterns and Ethical Monetization]] (premium without paywalling free features); build side: [[Discord Bot Features That Make a Great Bot]] |
| **Browser extension** | [[First-Time User Experience]] → [[Habit and Streak Design]] (reading-habit example) → [[Measuring Retention for Desktop Utilities]] (extension retention) → [[App User Preferences and Reviews]] |
| **Anything children may use** | [[Dark Patterns and the Law - Regulation Tracker]] (children's-design table) → [[Motivation Design Checklist for Apps and Games]] (section J) → [[Retention Mechanics That Work]] (minors' defaults) → [[AI Features and User Trust Psychology]] (AI chat with minors) |
| **Security app (2FA app, password manager, encryptor)** | [[App User Preferences and Reviews]] → [[Behavioural Science Cheat Sheet for Product Design]] (defaults) → [[Dark Patterns and Ethical Monetization]] (no fear upsells) → [[First-Time User Experience]] (import first) → [[AI Features and User Trust Psychology]] (if adding AI) |
| **Web app / SaaS** | [[First-Time User Experience]] → [[Habit and Streak Design]] → [[Engagement Metrics and Benchmarks]] → [[Dark Patterns and the Law - Regulation Tracker]] (trials, cancel) |
| **Habit / learning app** | [[Habit and Streak Design]] → [[Player Motivation Models]] → [[Retention Mechanics That Work]] → [[Behavioural Science Cheat Sheet for Product Design]] |
| **Mobile game** | [[Mobile Game Trends 2025-2026]] → [[Core Loops, Progression and Rewards]] → [[Retention Mechanics That Work]] → [[Engagement Metrics and Benchmarks]] → [[Dark Patterns and the Law - Regulation Tracker]] |
| **Roblox game going global** | [[Localisation and Cultural Differences in Motivation]] → [[Accessibility as Motivation and Retention]] → [[Community and Moderation Psychology]] → [[Roblox Audience and Virality]] |
| **Any app with an AI feature** | [[AI Features and User Trust Psychology]] → [[UX Patterns for AI Features]] → [[AI Feature Ideas Users Love and Hate]] |
| **Anything with chat, trading or a Discord** | [[Community and Moderation Psychology]] → [[Monetisation Policy, Safety and Age Rules]] → [[Discord Bots Build Guide]] |
| **Pets, cards, skins or any collectible** | [[Collection, Customisation and Ownership Psychology]] → [[Core Loops, Progression and Rewards]] (pity maths) → [[Dark Patterns and Ethical Monetization]] → [[Badges, Achievements and Collection Logs in Roblox]] |
| **Co-op, teams, guilds or gifting** | [[Cooperation, Gifting and Social Play Psychology]] → [[Community and Moderation Psychology]] → [[Competition, Leaderboards and Social Comparison]] (team vs team) → [[Designing for Children and Teens - Developmental Psychology]] (gifting and minors) |
| **Push, email or bot notifications** | [[Notifications, Interruptions and Attention Psychology]] → [[Habit and Streak Design]] (reminders) → [[Churn, Lapsed Users and Win-back Psychology]] (win-back cadence) → [[Push Notifications and Deep Links]] |
| **Feeds, autoplay, energy timers or long sessions** | [[Digital Wellbeing and Healthy Engagement Design]] → [[Dark Patterns and Ethical Monetization]] → [[Engagement Metrics and Benchmarks]] (healthy-engagement signals) → [[Dark Patterns and the Law - Regulation Tracker]] |
| **Anything with a shop, eggs or subscription** | [[Dark Patterns and Ethical Monetization]] → [[Dark Patterns and the Law - Regulation Tracker]] → [[Motivation Design Checklist for Apps and Games]] (section F) |

## What's new in each note (2026-11-28)

| Note | Added on 2026-11-28 |
|---|---|
| [[What to Build - Small Dev Takeaways]] | Evidence-strength table for every takeaway; worked 8-week plan for an example audio-switcher tray app; DFA adoption update |
| [[Motivation Design Checklist for Apps and Games]] | Clipboard-tool and Discord-bot briefs; evidence table; optional Section I (accessibility and wellbeing); how to run the audit with an AI; scored simulator audit |
| [[Player Motivation Models]] | 2009–2024 research (harmonious vs obsessive passion, playtime and wellbeing telemetry studies, BANGS); Fogg/SDT debug of plan creation in a workout app |
| [[Core Loops, Progression and Rewards]] | Reward research beyond Skinner; modelled cost curve and rebirth multiplier for the simulator, with Luau cost module |
| [[Behavioural Science Cheat Sheet for Product Design]] | Nudge meta-analysis debate (Mertens 2022, Maier 2022, DellaVigna and Linos 2022), sludge, vulnerable users; ethical recipe-saving habit design for a web app |
| [[First-Time User Experience]] | Tutorial research (Andersen 2012, cognitive load, expertise reversal, Doherty threshold); step-by-step Discord moderation bot FTUE |
| [[Retention Mechanics That Work]] | Fresh start effect, habit timing, notification load, overjustification; Duolingo Q3 2026; simulator D8–28 fix |
| [[Habit and Streak Design]] | Singh et al. 2024 habit review, implementation intentions, broken-streak research; simulator play-days streak vs a clipboard tool (no streak) |
| [[Engagement Metrics and Benchmarks]] | HEART framework, Goodhart's law, Wilson confidence intervals (TypeScript); weekly simulator metrics review |
| [[Measuring Retention for Desktop Utilities]] | ID-less clipboard-tool cohort table with margins and channel-mix reading |
| [[App User Preferences and Reviews]] | Research on developer replies and service recovery; fake review and review-gating law (FTC rule, DMCC Act); Microsoft Store review plan for a clipboard tool |
| [[Accessibility as Motivation and Retention]] | European Accessibility Act, CVAA and store tags; accessibility pass for an example focus-timer tray app |
| [[Community and Moderation Psychology]] | Safe trading and Discord launch plan for the simulator |
| [[AI Features and User Trust Psychology]] | AI disclosure rules (EU AI Act Art. 50 direction); data-driven promotion from "suggest" to "act" for screenshot blur suggestions |
| [[Dark Patterns and Ethical Monetization]] | Prevalence and effectiveness research (Mathur 2019, Di Geronimo 2020, Luguri and Strahilevitz 2021); egg shop audit and rebuild |
| [[Dark Patterns and the Law - Regulation Tracker]] | 2026 change log (FTC ANPRM, Brazil decree, UK spring 2027, COPPA date, DFA adopted); UK/EU/US subscription requirements map for a recipe web app |
| [[Localisation and Cultural Differences in Motivation]] | Q3 2026 regional growth (India, Japan, Saudi Arabia); Brazil and Japan launch plan for the simulator |
| [[Roblox Audience and Virality]] | Sharing psychology (Berger STEPPS, Berger and Milkman 2012), K-factor; age-banded chat; Shiny moment and friend loop |
| [[Mobile Game Trends 2025-2026]] | Why each trend works on players; loot box rules; Epic v. Apple 2025–2026 timeline; hybrid-casual remix onto Roblox |

## What's new in each note (2026-12-01)

| Note | Added on 2026-12-01 |
|---|---|
| [[Roblox Audience and Virality]] | Acceptance checklist; Roblox retention benchmarks; engagement-pattern table with numbers; AnalyticsService and invite code; co-op obby example |
| [[Behavioural Science Cheat Sheet for Product Design]] | Eight more effects; parameter starting values; nudge registry code; four manipulation tests; study-buddy Discord bot |
| [[What to Build - Small Dev Takeaways]] | Discord bot picking; benchmarks per product; go/no-go gates; UK/EU/US legal floor; onboarding-bot 8-week plan |
| [[Engagement Metrics and Benchmarks]] | All-app benchmarks; Discord bot metrics; measurement-plan template; wellbeing signals; L28/D2–7 SQL; sample-size code; bot monthly review |
| [[App User Preferences and Reviews]] | Acceptance checklist; Swift/Kotlin prompts; review tagger; Kano/NPS methods; Discord bot reputation example |
| [[Motivation Design Checklist for Apps and Games]] | Discord and mobile quick passes; section J (children and law); YAML audit + scoring script + AI audit prompt; habit-app scoring |
| [[Retention Mechanics That Work]] | Discord playbook and `/daily` code; tuning table; minors in 2026; Discord ritual example; acceptance checklist |
| [[First-Time User Experience]] | Timed first-session script; stuck-hint code; children's onboarding; mobile workout-app example |
| [[Habit and Streak Design]] | Edge cases and Vitest tests (DST); kind-copy table; streaks and minors; reading-habit extension example |
| [[Player Motivation Models]] | Hexad and MDA; motivation → mechanics numbers; needs survey + scoring code; trivia bot example |
| [[Dark Patterns and Ethical Monetization]] | UK/EU/US table; monetisation numbers; odds/pity checks and Playwright tests; economy-bot premium example |
| [[Dark Patterns and the Law - Regulation Tracker]] | 2026-12-01 additions (DSA Art. 28 guidelines, Ofcom codes, US app-store and design-code laws, Discord); children's-design table; pet-egg compliance example |
| [[Community and Moderation Psychology]] | Discord engagement patterns and 2026 context; sanctions bot code; health metrics; web comments example |
| [[Mobile Game Trends 2025-2026]] | Benchmarks; soft-launch gates; ad pacing table and C#; age signals; merge-game season plan |
| [[Accessibility as Motivation and Retention]] | Mobile and Discord accessibility; cognitive accessibility; acceptance targets; obby accessibility pass |
| [[Core Loops, Progression and Rewards]] | Python curve simulation (and a correction); loop recipes; reward table; economy-bot inflation fix |
| [[AI Features and User Trust Psychology]] | AI Act Art. 50 timing; AI chat with minors; action log code; Discord summariser example |
| [[Measuring Retention for Desktop Utilities]] | ID-less ping endpoint; browser-extension retention example; acceptance checklist |
| [[Localisation and Cultural Differences in Motivation]] | Discord localisation code; consent ages by region; event time-zone table; multilingual bot example |

## Reference Library pointer

For the books, talks, regulator pages and platform policies these notes cite, go to [[Reference Library MOC]], especially:
- [[Reading List - Books for App and Game Developers]]: Schell, Krug, Norman, *Laws of UX*, *The Mom Test*, *Shape Up*, and the caveat on scarcity tactics in *$100M Offers*.
- [[Talks, Courses and Channels Worth Your Time]]: GDC design and juice talks, RDC talks.
- [[Platform Policies and Guidelines Directory]]: Roblox, Apple, Google, Microsoft Store, Discord, ICO, CMA, DMCC Act and Online Safety Act links.
- [[Blogs, Newsletters and Communities]]: where benchmark reports and design writing get summarised.

## Linked notes in other sections

- [[Laws of UX]] · [[Game Feel and Juice]] · [[Game Menus Inventory Shop and Onboarding]] (UI Design)
- [[Onboarding Patterns That Work]] · [[UI Patterns That Keep Users]] · [[Paywalls and Upgrade Prompts in Desktop Apps]] · [[Feature Ideas Bank]] (App Teardowns)
- [[Discovery and the Algorithm]] · [[Monetisation Policy, Safety and Age Rules]] · [[Monetisation]] · [[Trending Genres and Top Games 2025-2026]] (Roblox Development)
- [[Retention Onboarding and Push]] · [[Analytics Crash Reporting and Experiments]] (App Development)
- [[Analytics and Metrics for a Paid Desktop App]] · [[Pricing Models for Desktop Utilities]] (Selling Apps)
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Monetisation and Growth]] · [[Discord Bot Security, Permissions and Abuse Prevention]] (App Types Playbook)
- [[Sleek Game and Roblox UI References]] · [[Sleek Mobile App UI References]] (UI References)

## Notes on sources

- Many 2026 figures come from secondary coverage of gated reports (Sensor Tower, GameAnalytics, Roblox shareholder letters). Notes flag these. Verify against primary PDFs before quoting publicly.
- Numbers marked "unverified" or "indicative" should not drive big decisions on their own.
- During the 2026-11-27 rewrite the web-search budget ran out part-way; claims added from background knowledge are marked "from knowledge" in each note's Sources. The five notes added 2026-11-28 used a few searches; research citations in them are mostly from knowledge and marked so.

## Remaining gaps

- **Primary-source checks** still needed: EU DFA final text, PEGI/IARC rating changes, COPPA amended-rule deadline, UK subscription rules start date.
- **ARPDAU and mobile payer conversion 2026**: still no primary benchmark; secondary figures are flagged unverified in [[Measuring Retention for Desktop Utilities]].
- **Desktop utility retention benchmarks**: none public; [[Measuring Retention for Desktop Utilities]] explains how to set your own.
- **Regional Roblox audience sizes** for Indonesia and Brazil (2026): not found.
- Filled on 2026-12-01: difficulty and flow, leaderboards and competition, children's and teens' developmental psychology, churn and win-back; second batch: collection and ownership, cooperation and gifting, notifications and attention, digital wellbeing.
- Still open after the second batch: narrative and curiosity psychology (story, mystery, exploration), pricing and purchase psychology from the buyer's side (anchoring, bundles, virtual-currency framing — partly in [[Pricing Robux Products and DevEx Maths]] and [[Pricing Models for Desktop Utilities]]), playtesting and player-research methods (partly in [[Game Testing and QA]]), primary sources for US state minors' feed/notification laws.
- Filled on 2026-11-28: accessibility as motivation, AI trust psychology, community and moderation, localisation and culture, desktop retention measurement.
- Re-checked 2026-11-28 (secondary sources): COPPA amended-rule compliance date 2026-04-22 confirmed; UK subscription regime now targeted for spring 2027; EU DFA proposal adopted by the Commission 2026-11-11 (COM(2026) 1100), final text still to be negotiated; Brazil's decree allows age verification or a loot-box-free version. Still open: the DFA's adopted wording on loot boxes, whether the US Supreme Court took Apple's Epic appeal, EU AI Act Article 50 timing, and PEGI/IARC changes.
- Many research citations added on 2026-11-28 are from knowledge and are marked so in each note's Unverified section.
- Re-checked 2026-12-01 (secondary sources): EU AI Act Art. 50 applies from 2026-08-02 (Omnibus grace to 2026-12-02 only for Art. 50(2) marking); DSA Art. 28 guidelines content; Texas app-store law in effect during litigation. Still open: official texts of the DSA guidelines and the DFA, Nebraska design-code date, Louisiana app-store law status, Roblox AnalyticsService event caps, and primary GameAnalytics Roblox report figures.

## Sources

- Each note lists its own sources. Section-level: https://create.roblox.com/docs/production/promotion/discovery, https://gamedevreports.substack.com/p/gameanalytics-key-roblox-and-roblox, https://thenextweb.com/news/eu-digital-fairness-act-loot-boxes-dark-patterns (all checked 2026-11).

## Related

- [[Home]] · [[App Building Hub]] · [[Note Standard - AI Reference Format]]
- [[UI Design MOC]] · [[Roblox Development MOC]] · [[App Teardowns MOC]]
