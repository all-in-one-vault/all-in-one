---
created: 2026-11-27
updated: 2026-12-02
verified: 2026-12-01
tags: [software, process, moc]
source: claude-chat
cssclasses: [sec-product]
type: moc
summary: "Map of the Product & Process section — the process layer for going from idea to a shipped, high-quality product with an AI coding agent: validation, spec and acceptance criteria, MVP scope with estimates, plan-build-verify loops, release and QA gates (G0–G5), roadmaps for apps, games, Roblox experiences and Discord bots, post-launch iteration, customer research, incident handling, competitor positioning, multi-product portfolios, technical-debt budgets, feature flags and kill switches, single-feature sunsets and platform risk. Lists every note with a one-line summary, a start-here order and build paths."
use-when: ["starting a new app, tool, website or game and wanting the process", "briefing an AI coding agent on how a solo builder plans and ships", "looking for a template (spec, changelog, review, roadmap, survey)", "deciding what to read before validating, scoping, releasing or killing a project"]
level: beginner
---

# Product & Process MOC

> [!summary] TL;DR
> - This section is the **process** side of building: ideas → validation → spec → scope → plan → build with AI → release → feedback → metrics → roadmap → finish or kill.
> - **For AI assistants:** before building anything, read [[One-Page Spec Template]] and [[Writing Specs for AI Coding Agents]], then work in small verified slices per [[Working with AI Coding Assistants]].
> - Every note has copyable templates; the **weekly and monthly reviews** hold the system together.
> - Stopping a project on purpose is part of the process, not a failure of it.
> - **Gates G0–G5** (worth specifying → ready to build → feature complete → release candidate → rollout healthy → done) tie the notes together; they live in [[Roadmaps and Release Planning]].
> - Most notes now have a **"What great looks like"** checklist an AI can verify its output against, a **"Common AI mistakes"** table, and tested scripts where code helps (forecast, RICE, cohorts, changelog cut, localisation check, sample size).

## Use this note when
- You don't know which Product & Process note you need.
- You're an AI assistant about to plan or build something with this vault.

For the business side see [[Indie Dev Playbook]] and [[Launch Plan Template]]; for scoring ideas and borrowing features see [[App Idea Evaluator]] and [[Feature Ideas Bank]]; for the wider hub see [[App Building Hub]].

## The path

```
Find idea → Validate → Name → Spec → Scope MVP → Plan weekly → Build (with AI) → Release → Feedback → Metrics → Prioritise → Roadmap → … → Finish or kill
                                      ↑                                                                                  │
                                      └──────────────────────── weekly, monthly & quarterly reviews ◄────────────────────┘
```

## Idea to shipped: the path with gates (for an AI agent and the person driving it)

| Stage | Gate to pass | Read | Output file |
|---|---|---|---|
| Idea | Five-minute filter | [[Finding App Ideas]] | Idea card |
| Validate | **G0** worth specifying | [[Validating App Ideas]] | Validation decision record |
| Spec | **G1** ready to build (rubric ≥ 14/20, state coverage walked) | [[One-Page Spec Template]] | `docs/SPEC.md` |
| Scope + estimate | P85 date inside the appetite | [[MVP Scoping and Estimation]] | MoSCoW table, slices, forecast |
| Agent pack | Spec quality bar passes | [[Writing Specs for AI Coding Agents]] | CLAUDE.md/AGENTS.md, PLAN.md, TASKS.md |
| Board | Cards meet definition of ready | [[Solo Planning and Task Management]] | Issues / board |
| Build loop | Evidence ladder rung per task | [[Working with AI Coding Assistants]] · [[Solo Dev Weekly Operating System]] | Small reviewed PRs, NEXT.md |
| Beta | Exit criteria met | [[Running a Beta Programme End to End]] | Beta brief, missions |
| Release | **G2–G3** feature complete, release candidate | [[Finishing, Shipping and Killing Projects]] · [[Versioning, Changelogs and Release Notes]] | Ship checklist, CHANGELOG, notes |
| Rollout | **G4** rollout healthy | [[Roadmaps and Release Planning]] | Ring plan, 72-hour watch |
| Iterate | **G5** done; iterate / focus / maintain / kill call | [[User Feedback Loops and Building in Public]] · [[Product Metrics for Solo Builders]] · [[Prioritisation Frameworks]] · [[Weekly and Monthly Review Template]] | Retro, roadmap update |

## Notes

### 1. Idea to plan
- [[Finding App Ideas]] — friction log, pain-point mining, boring niches, where to look per product type (bots, Roblox, extensions, CLIs, plugins), platform-shift ideas, five-minute filter, AI mining prompt and mistakes, worked examples for a desktop tool and a Roblox game.
- [[Validating App Ideas]] — evidence ladder, Mom Test and JTBD switch interviews, smoke tests, fake doors, pre-sales, validation per product type, what AI can and can't tell you, a decision record, worked examples for a desktop tool and a Discord bot.
- [[Naming Your App and Brand Basics]] — name types, scoring sheet, trademark checks (UK IPO, USPTO $350/class confirmed, EUIPO), naming rules per product type, a registry-check script, AI brainstorm prompt, press kit, worked examples incl. a Discord bot.
- [[One-Page Spec Template]] — ten-heading PRD-lite, INVEST stories, Given/When/Then and EARS criteria, a state-coverage checklist (empty, error, offline, permissions, abuse…), extra sections per product type, quality bar, spec → agent-pack prompt, filled web app, Discord bot, Roblox and browser-extension specs.
- [[MVP Scoping and Estimation]] — MoSCoW by effort, scope cutting, vertical slices, appetite and circuit breaker, three-point estimates, a tested Monte Carlo forecast (P50/P85), reference session counts per feature and MVP sizes per product type, worked examples for a mobile app and a Roblox simulator.
- [[Prioritisation Frameworks]] — RICE, ICE, Kano, value-vs-effort, bug severity × frequency, a tested RICE script that flags guessed reach, opportunity solution trees, post-launch stream split (quality → activation → retention → growth), worked examples incl. a Roblox update.
- [[Competitor Research and Positioning for a New Product]] — *new 2026-12-01*: five kinds of alternatives and where to find them per platform, competitor card, feature/pricing matrix, 15-minute onboarding teardown, tested review-mining script, choosing a gap, positioning statement and pitch, comparison-page rules (UK/US/EU), what you may copy, clipboard-tool and Discord moderation-bot examples.
- [[Accessibility as a Product Requirement]] — targets per product type (incl. mobile, Discord bots, extensions, CLIs), spec section, criteria library, axe + Playwright CI test, rules for briefing agents on accessible UI, audits, statement, Discord bot example.

### 2. Doing the work
- [[Solo Planning and Task Management]] — WIP-limited board, tool choice, labels and P0–P3 meanings, definition of ready, card quality rubric for AI-written cards, spec → board prompt and issue script, review-lane limits, Discord bot board example.
- [[Solo Dev Weekly Operating System]] — rituals and files, a 90-minute agent card session, idea-to-shipped mapped onto weeks, pre/post-launch time splits, Roblox live-ops, Discord bot and mobile weeks, weekly scorecard.
- [[Working with AI Coding Assistants]] — plan → build → verify loop with stop rules, evidence ladder for "done", quality bar per task, lifecycle prompt pack, debugging and recovery, parallel agents, review checklist, Discord bot and Roblox (Rojo) worked examples.
- [[Writing Specs for AI Coding Agents]] — SPEC/PLAN/TASKS, CLAUDE.md template (AGENTS.md fallback and 200-line guidance confirmed in Claude Code docs), path-scoped rules, hooks that enforce boundaries, spec quality bar, EARS rewrites, filled examples for desktop, web, Roblox, Discord bot, CLI and Expo.
- [[Focus, Time and Burnout for Part-Time Devs]] — time audit, maker blocks, schedules, start/stop rituals, AI-agent focus traps, bounded sprints, being on call for a live product alone, burn-out signs, Roblox live-ops-in-term-time example.
- [[Running Multiple Products - Portfolio Planning for One Person]] — *new 2026-12-01*: portfolio roles (grow/sustain/maintain/incubate/sunset review), maintenance floors, yearly platform-obligations calendar, shared infrastructure, support across products and when to hire help, quarterly review template, tested hours-budget script, UK/US/EU structure notes, bot-tool-Roblox and three-app mobile examples.
- [[Technical Debt Budgeting and Refactoring Plans for Solo Products]] — *new 2026-12-01*: debt types incl. AI-generated and flag debt, interest/risk/principal, DEBT.md register, tested ranking script that fits debt into an hours budget, budget models per stage, refactoring plan template (characterisation tests, parallel change, strangler fig), agent guardrails, Renovate/Dependabot cadence, refactor-or-rewrite guide, UK/US/EU money side, Discord bot and Roblox examples.
- [[Platform Risk - Surviving API, Policy and Store Changes]] — *new 2026-12-01*: dependency kinds, risk register with a tested scoring + deadline-calendar (.ics) script, watch feeds per platform, response playbook by change type, suspension preparedness, P2B notice rules (UK/EU), DMA and UK SMS designations of Apple and Google (2025-10-22), US court rulings, history of platform shocks, AI SaaS and Roblox examples.
- [[Working with Collaborators and Freelancers]] — finding people, brief, IP assignment and moral rights (UK, US, EU), revenue share, payments, access, acceptance criteria per deliverable, contractors + AI agents in one repo, onboarding checklist, a Discord bot dashboard contract. Not legal advice.

### 3. Shipping and after
- [[Versioning, Changelogs and Release Notes]] — SemVer, CalVer, version numbers per platform, Keep a Changelog 2.0.0, Conventional Commits, a tested changelog-cut script, release-note quality bar and channel lengths, Chrome extension example.
- [[Feature Flags and Kill Switches as a Release Process]] — *new 2026-12-01*: five flag types and lifetimes, flag registry with expiry, rollout ladder with go/no-go checks and sticky bucketing, kill-switch design and runbooks per platform, OpenFeature and signed remote-config code, tool choice, store and privacy limits (Apple 2.3.1/2.5.2, MV3 remote code, UK/EU device-storage rules), tested flag-audit script for CI, Expo app and browser-extension examples.
- [[Sunsetting a Single Feature - Deprecation Without Losing Users]] — *new 2026-12-01*: cost/value worksheet, decision guide, deprecation ladder (announce → hide → warn → read-only → remove → delete data), notice periods by plan type, UK/US/EU law on removing paid features (EU DCD Art. 19 30-day exit, CRA 2015 grey list, FTC Act s.5), message templates incl. Discord stubs and API Deprecation/Sunset headers, tested impact-and-timetable script, SaaS integration and desktop lifetime-licence examples.
- [[Roadmaps and Release Planning]] — Now/Next/Later, version plans with exit criteria, cadences, solo Shape Up, release and QA gates G0–G5, staged rollouts per platform, roadmap templates for desktop, mobile, SaaS, Discord bots, indie games and Roblox, Discord bot roadmap example.
- [[Localisation Planning as a Roadmap Item]] — levels L0–L4, triggers, language scorecard, i18n readiness, costs, safe LLM drafts, a tested placeholder/length checker for CI, localisation per product type (Discord, Roblox, extensions, mobile, CLI).
- [[Running a Beta Programme End to End]] — beta brief, recruiting, NDA choice, channels per platform (Play closed-test rule re-checked), exit criteria as a release gate, weekly missions, product-specific betas (canary bots, test places), AI triage prompt, Roblox private-test example.
- [[Documentation for Solo Products]] — documentation ladder, README/FAQ templates, Diátaxis, in-app help, docs sites, ARCHITECTURE.md for agents, llms.txt, docs per product type, a Discord command-reference generator, CLI docs example.
- [[Open Source, Closed Source and Licences]] — licences compared, licence choice per product type, AI-generated code authorship by region, licence allow-list in CI, CLA vs DCO, EULA, notices, AGPL open-core Discord bot example.
- [[Customer Research After Launch - Research Ops for One Person]] — *new 2026-12-01*: question backlog, consented panel recruited by behaviour segment, method picker, interview/usability/churn scripts, privacy and incentives (UK/US/EU), research repository, evidence rule (3 people, 2 segments) with a tested recruit-and-tally script, AI synthesis guardrails, desktop-tool and Roblox examples.
- [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]] — *new 2026-12-01*: SEV1–4 with product-type examples, detection sources, first-15-minutes runbook, rollback per platform, status templates and timing, breach/vulnerability reporting (72-hour GDPR, US state laws, EU CRA from 2026-09-11), blameless postmortem, tested timeline script, Discord status-post helper, bot and SaaS examples.
- [[User Feedback Loops and Building in Public]] — channels, feedback log, triage rules and response targets, privacy-safe in-app feedback link, theme → spec → reply loop, surveys, building in public, mobile store-review example.
- [[Product Metrics for Solo Builders]] — North Star, AARRR, activation, cohorts, NPS, PMF survey, metrics per product type, a tracking plan template, a tested cohort-retention script, small-number caveats, Discord bot metrics example.
- [[Pricing Experiments and A-B Tests for a Solo Product]] — detectable effects (tested sample-size script), ABA tests, peeking, Bayesian calculator, Van Westendorp, UK/EU/US legal limits, tests per product type, Discord bot premium example.
- [[Finishing, Shipping and Killing Projects]] — three levels of done, last-20% lists, "shipped well" quality bar, polish pass, ship checks per product type, release prep with an agent, 72-hour watch, rollback, maintenance, kill criteria, CLI 1.0 example.

### 5. Community (Discord servers) — *new 2026-12-02*
- [[Discord Server Setup - Channels, Categories, Roles and Permissions]] — enabling Community, channel types (text, announcement, forum, media, stage, voice), category design and sizing, role hierarchy, how overwrites are calculated, a copy-paste permission matrix, private staff area, server-settings checklist with desktop click paths.
- [[Discord Onboarding, Rules, AutoMod and Safety Settings]] — Onboarding (7 default channels / 5 sendable, questions → roles and channels, Server Guide), Rules Screening, verification levels, explicit media filter, AutoMod rules with exact API limits and starter word lists, raid runbook and security actions, 2FA for moderation, 2026 teen-by-default implications.
- [[Running a Discord Community - Moderation, Events, Engagement and Growth]] — mod team and escalation ladder, mod log and appeals, forums for help/feedback/bugs/showcase, events and Stage, rituals, Server Insights benchmarks, Discovery and the late-2026 Web Presence pages, boosts, server subscriptions with UK/US/EU tax pointers, promotion and reviving a dead server.
- [[Discord Server Blueprints - Product, Game, Creator and Learning Communities]] — five copy-ready layouts (app/software product, Roblox game, creator, open-source project, free learning resource) with channels and topics, roles, onboarding questions, rules additions and welcome messages.
- [[Discord Bots for Your Own Server - Which to Add and How to Set Them Up]] — native features vs bots, bot categories, safe invite and role placement, least-privilege permission sets, security risks (over-permissioned bots, QR/OAuth scams, webhook leaks), monthly audit, when to build your own.
- [[Setting Up a Discord Server with an AI Assistant]] — interview, fill-in server spec, who does what (AI vs person: logins, 2FA, CAPTCHAs, agreements, payments), build order with checkpoints, a bot-based builder script, pre-launch checklist, what bots and the API can and cannot do.

### 4. Rhythm
- [[Weekly and Monthly Review Template]] — weekly, monthly, quarterly and yearly reviews, a monthly quality table, the iterate / focus / maintain / kill call, AI drafting prompts with guardrails, release retro, Discord bot weekly review example.

### Added on 2026-12-01 (process-layer expansion)

Every note gained a **"What great looks like"** checklist, a **"Common AI mistakes"** table, new FAQ and pitfalls, and a second (or third) worked example in a different product type — rotating across Discord bots, Roblox games, browser extensions, CLIs, mobile apps and web apps. Scripts marked "run" were executed on 2026-12-01 with Python 3.15: Monte Carlo ship-date forecast ([[MVP Scoping and Estimation]]), RICE ranking ([[Prioritisation Frameworks]]), cohort retention ([[Product Metrics for Solo Builders]]), changelog cut ([[Versioning, Changelogs and Release Notes]]), localisation checker ([[Localisation Planning as a Roadmap Item]]) and pricing sample size ([[Pricing Experiments and A-B Tests for a Solo Product]]). Facts re-checked: Claude Code AGENTS.md fallback, 200-line CLAUDE.md guidance and hooks; Discord privileged-intent review (10,000 users since 2026-06-10); Google Play closed-test rule; USPTO 2025 fees.

### What every note contains (2026-11-28 expansion)
Every reference note in this section has a **Worked example** applied to hypothetical sample projects, spread across product types: Windows tray tools (a clipboard-history tool, a screenshot tool, a focus timer, an audio-routing idea), a habit-tracker mobile app (Expo), a recipe web app, Discord moderation and economy bots, a Godot roguelite on Steam, a file encryptor and 2FA authenticator where the topic is security, and Roblox games such as "Steal a Fish". Each note also has an **FAQ** of 6–10 real questions, and **Real-world references** pointing to Reference Library notes, AI Build Kit notes and primary sources. Additions per note:

| Note | Added on 2026-11-28 |
|---|---|
| [[Finding App Ideas]] | Five-minute filter, idea lanes (utilities, security, mobile, bots, Roblox), AI mining prompt, an audio-routing tool's mining session and idea card |
| [[Validating App Ideas]] | Roblox validation ladder, in-product fake doors, UK/EU/US pre-sale notes, full validation of the audio-routing idea with pass marks |
| [[Naming Your App and Brand Basics]] | Roblox naming, UK/US/EU studio and company names, rename checklist, a screenshot tool's naming worked through (UK IPO £205 + £60 confirmed; USPTO and EUIPO fees listed) |
| [[One-Page Spec Template]] | Spec review rubric, lifecycle and decision log, a recipe web-app spec, filled feature mini-spec (Discord bot raid mode) and Roblox game spec |
| [[MVP Scoping and Estimation]] | Estimating with AI agents, game MVP layers, estimate-tracking sheet, a habit-tracker app's scope and estimate |
| [[Prioritisation Frameworks]] | Work-type split, multi-product prioritising, AI pre-scoring prompt, a Godot roguelite's monthly scoring |
| [[Accessibility as a Product Requirement]] | WCAG 3 status re-checked (draft 2026-09-10), a focus-timer 1.1 spec section, criteria and audit table |
| [[Solo Planning and Task Management]] | Cards as agent tasks with `gh` commands, board layouts per project type, hygiene, a clipboard tool's GitHub Projects set-up |
| [[Solo Dev Weekly Operating System]] | NEXT.md / project-note / feedback-row templates, multi-product weeks, inbox triage rules, automations, a filled week |
| [[Working with AI Coding Assistants]] | Agents by project type, cost control, a full brief → plan → review → commit example |
| [[Writing Specs for AI Coding Agents]] | Spec Kit command names (2026), agent interview prompt, anti-patterns, drift check, complete habit-tracker (Expo) agent pack |
| [[Focus, Time and Burnout for Part-Time Devs]] | Yearly hours maths, support tax, AI-agent focus traps, energy task menu, help lines (UK, US, EU), filled time audit |
| [[Working with Collaborators and Freelancers]] | AI vs asset vs freelancer table, filled Android-widget contract brief and outcome |
| [[Versioning, Changelogs and Release Notes]] | Single-source version in .NET CI, Roblox versioning, What's-new rules, a clipboard tool's 1.1.0 release pack |
| [[Roadmaps and Release Planning]] | 12-month outline in real hours, calendar dates, flags and branches, Roblox live-ops calendar, a recipe web app's H1 2027 plan |
| [[Localisation Planning as a Roadmap Item]] | Safe LLM-draft workflow, a Steam roguelite's language scorecard and German plan |
| [[Running a Beta Programme End to End]] | A clipboard tool's 1.1 feature beta: brief, coverage matrix, focused asks, funnel, close-out |
| [[Documentation for Solo Products]] | Docs review routine, writing style, docs for agents and future you, measuring docs, a Discord bot's docs set |
| [[Open Source, Closed Source and Licences]] | EULA essentials (UK, EU, US), third-party notices, licence notes per stack, licence decisions for example products |
| [[User Feedback Loops and Building in Public]] | Roblox player feedback, AI theme grouping, store-review replies, traceability, a month of Discord bot feedback |
| [[Product Metrics for Solo Builders]] | Small-number (Wilson) ranges, metrics without telemetry, Roblox metrics, a screenshot tool's event schema and read-out |
| [[Pricing Experiments and A-B Tests for a Solo Product]] | DMCC subscription-regime timing (expected 2027-01, **unverified**); US and EU rows added 2026-11-30 |
| [[Finishing, Shipping and Killing Projects]] | Last-20% hours, rollback runbook, handover options, a screenshot tool's 1.0 ship + a Roblox kill post-mortem |
| [[Weekly and Monthly Review Template]] | Release retro, money check (UK, US, EU lines), Roblox review lines, question bank, a filled November review |

## AI Build Kit and Reference Library pointers

Use these alongside this section when building:

| Need | AI Build Kit | Reference Library |
|---|---|---|
| Turning a spec into agent work | [[AI Task Brief and Acceptance Criteria Templates]] · [[Agentic Coding Workflow - Plan, Build, Verify]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]] · [[Giving AI the Right Context]] | [[Reference Repos - Developer Tools, Editors and AI Apps]] |
| Reviewing what the agent wrote | [[Reviewing AI-Generated Code Checklist]] · [[Secure Coding Quick Checks by Stack]] | [[Postmortems - Supply Chain and Update Failures]] |
| "Done" and release gates | [[Definition of Done Checklists per App Type]] · [[Release Readiness Checklist - Any App]] · [[Template - GitHub Actions Release Pipeline for a Windows App]] | [[Postmortems - Outages, Data Loss and Bad Deploys]] |
| Estimating features | [[Reusable Feature Blueprints]] · [[Numbers Every Developer Should Know]] | [[Architecture Case Studies - Desktop, Editors and Security Apps]] · [[Architecture Case Studies - Games and Roblox]] |
| Starting a project | [[Template - WPF Tray Utility]] · [[Template - Roblox Rojo Project]] · [[Template - Astro Marketing Site]] · [[Template - Expo Mobile App]] · [[Template - Discord Bot]] | [[Reference Repos - Windows Desktop Apps]] · [[Reference Repos - Roblox and Luau]] |
| Repo hygiene | [[Git Conventions and Templates]] · [[Dependency and Supply-Chain Hygiene]] | [[Standards, RFCs and Specs Every App Developer Meets]] |
| Learning and inspiration | — | [[Reading List - Books for App and Game Developers]] · [[Blogs, Newsletters and Communities]] · [[Talks, Courses and Channels Worth Your Time]] · [[Indie Desktop App Case Studies]] |
| Hubs | [[AI Build Kit MOC]] | [[Reference Library MOC]] |

## Start here
1. **New idea?** → [[Finding App Ideas]] → [[Validating App Ideas]] → [[App Idea Evaluator]].
2. **Committed?** → [[Naming Your App and Brand Basics]] → [[One-Page Spec Template]] → [[MVP Scoping and Estimation]] → [[Solo Planning and Task Management]].
3. **Building with Claude Code?** → [[Writing Specs for AI Coding Agents]] → [[Working with AI Coding Assistants]].
4. **Every week** → [[Solo Dev Weekly Operating System]] → [[Weekly and Monthly Review Template]].
5. **About to release** → [[Roadmaps and Release Planning]] (gates G2–G4) → [[Versioning, Changelogs and Release Notes]] → [[Finishing, Shipping and Killing Projects]] → [[Launch Plan Template]].
6. **After launch** → [[User Feedback Loops and Building in Public]] → [[Product Metrics for Solo Builders]] → [[Prioritisation Frameworks]] (post-launch streams) → [[Weekly and Monthly Review Template]] (iterate / focus / maintain / kill).

## If you are doing X, read A → B → C

| Doing | Read in order |
|---|---|
| Building a desktop utility (tray tool, clipboard manager, screenshot tool) | [[One-Page Spec Template]] → [[MVP Scoping and Estimation]] → [[Writing Specs for AI Coding Agents]] → [[Tray Utilities and Background Helpers Build Guide]] → [[Desktop App Release Checklist]] |
| Building a mobile app (habit tracker, workout log) | [[One-Page Spec Template]] → [[MVP Scoping and Estimation]] (habit-tracker example) → [[Writing Specs for AI Coding Agents]] (Expo agent pack) → [[Mobile App Build Walkthrough with Expo]] → [[Running a Beta Programme End to End]] |
| Building a Discord bot | [[Validating App Ideas]] (bot example) → [[One-Page Spec Template]] (raid-mode mini-spec) → [[Writing Specs for AI Coding Agents]] (reminders slice) → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] → [[Roadmaps and Release Planning]] (bot roadmap, canary rollout) → [[Product Metrics for Solo Builders]] (bot metrics) |
| Building a security app (authenticator, file encryptor) | [[Validating App Ideas]] → [[One-Page Spec Template]] → [[TOTP Authenticator Build Guide]] → [[Open Source, Closed Source and Licences]] → [[Documentation for Solo Products]] (SECURITY.md) |
| Making a Roblox game | [[Finding App Ideas]] (comment mining) → [[One-Page Spec Template]] (game variant) → [[MVP Scoping and Estimation]] (simulator estimate) → [[Working with AI Coding Assistants]] (Rojo example) → [[Running a Beta Programme End to End]] (private test) → [[Roadmaps and Release Planning]] (Roblox template, live-ops) → [[Roblox Development MOC]] |
| Making a website or landing page | [[Validating App Ideas]] (smoke test) → [[Writing Specs for AI Coding Agents]] (website example) → [[Web Apps and PWAs Build Guide]] |
| Selling an app | [[Validating App Ideas]] → [[Naming Your App and Brand Basics]] → [[Product Metrics for Solo Builders]] → [[Selling Apps MOC]] |
| Open-sourcing a tool or plugin | [[Open Source, Closed Source and Licences]] → [[Documentation for Solo Products]] → [[User Feedback Loops and Building in Public]] |
| Deciding what to build next in a live product | [[User Feedback Loops and Building in Public]] → [[Product Metrics for Solo Builders]] → [[Prioritisation Frameworks]] → [[Roadmaps and Release Planning]] |
| Entering a crowded market | [[Competitor Research and Positioning for a New Product]] → [[Validating App Ideas]] → [[Naming Your App and Brand Basics]] → [[One-Page Spec Template]] |
| Running several products | [[Running Multiple Products - Portfolio Planning for One Person]] → [[Solo Dev Weekly Operating System]] → [[Weekly and Monthly Review Template]] → [[Finishing, Shipping and Killing Projects]] |
| Preparing for (or in) an outage | [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]] → [[Observability Logs Metrics Traces and Uptime]] → [[Backups and Disaster Recovery]] |
| Learning why users stall or churn | [[Product Metrics for Solo Builders]] → [[Customer Research After Launch - Research Ops for One Person]] → [[Prioritisation Frameworks]] |
| Selling or handing over a product | [[Finishing, Shipping and Killing Projects]] → [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]] |
| Code getting slower to change / planning maintenance | [[Technical Debt Budgeting and Refactoring Plans for Solo Products]] → [[Refactoring Legacy Code Safely]] → [[Dependency and Supply-Chain Hygiene]] → [[Roadmaps and Release Planning]] |
| Releasing a risky feature gradually | [[Feature Flags and Kill Switches as a Release Process]] → [[Configuration and Feature Flags]] → [[Roadmaps and Release Planning]] (G3–G4) → [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]] |
| Removing one feature | [[Sunsetting a Single Feature - Deprecation Without Losing Users]] → [[Feature Flags and Kill Switches as a Release Process]] → [[Post-Launch Updates and Pricing Changes]] → [[Legal and Ops for Indie Software]] |
| Building on a store, Discord, Roblox or an AI API | [[Platform Risk - Surviving API, Policy and Store Changes]] → [[Store Fees and Alternative Distribution 2026]] → [[Platform Policies and Guidelines Directory]] → [[Running Multiple Products - Portfolio Planning for One Person]] |
| Stuck at 90% | [[Finishing, Shipping and Killing Projects]] → [[MVP Scoping and Estimation]] (cutting) → [[Focus, Time and Burnout for Part-Time Devs]] |
| Setting or changing a price | [[Pricing Models for Desktop Utilities]] → [[Pricing Experiments and A-B Tests for a Solo Product]] → [[Post-Launch Updates and Pricing Changes]] |
| Running a beta before 1.0 | [[Running a Beta Programme End to End]] → [[Beta Testing and Manual QA]] → [[Finishing, Shipping and Killing Projects]] |
| Commissioning art, audio or code | [[Working with Collaborators and Freelancers]] → [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] |
| Making accessibility part of the plan | [[One-Page Spec Template]] → [[Accessibility as a Product Requirement]] → [[Accessibility Testing for Windows Apps]] |
| Adding languages after 1.0 | [[Localisation Planning as a Roadmap Item]] → [[Localisation for Desktop Apps]] → [[App Store Optimisation]] |
| Building a browser extension | [[One-Page Spec Template]] (TabNap spec) → [[Versioning, Changelogs and Release Notes]] (extension versions) → [[Browser Extensions Build Guide]] |
| Building a CLI tool | [[Writing Specs for AI Coding Agents]] (CLI brief) → [[Finishing, Shipping and Killing Projects]] (CLI 1.0) → [[Documentation for Solo Products]] (CLI docs) → [[CLI Tools Build Guide]] |
| Setting up or running a Discord community server | [[Setting Up a Discord Server with an AI Assistant]] → [[Discord Server Blueprints - Product, Game, Creator and Learning Communities]] → [[Discord Server Setup - Channels, Categories, Roles and Permissions]] → [[Discord Onboarding, Rules, AutoMod and Safety Settings]] → [[Discord Bots for Your Own Server - Which to Add and How to Set Them Up]] → [[Running a Discord Community - Moderation, Events, Engagement and Growth]] |
| Losing motivation | [[Focus, Time and Burnout for Part-Time Devs]] → [[Weekly and Monthly Review Template]] → [[Finishing, Shipping and Killing Projects]] (kill check) |

## Templates in this section

| Template | Note |
|---|---|
| Friction log, mining session, idea card | [[Finding App Ideas]] |
| Mom Test and switch interview scripts, smoke-test worksheet, founder offer | [[Validating App Ideas]] |
| Name check, scoring sheet, press kit | [[Naming Your App and Brand Basics]] |
| One-page spec, feature mini-spec, game core loop | [[One-Page Spec Template]] |
| CLAUDE.md, SPEC additions, task brief, acceptance test | [[Writing Specs for AI Coding Agents]] |
| Bug report (issue form + Markdown), feature request, card | [[Solo Planning and Task Management]] |
| RICE table, Kano survey, saying-no replies | [[Prioritisation Frameworks]] |
| Changelog, release notes (Discord, store, email) | [[Versioning, Changelogs and Release Notes]] |
| Now/Next/Later roadmap, pitch, public changelog | [[Roadmaps and Release Planning]] |
| README, SECURITY.md, how-to, FAQ entry | [[Documentation for Solo Products]] |
| Day-7, uninstall, PMF and NPS surveys; interview script | [[User Feedback Loops and Building in Public]] |
| Activation definition, cohort table, monthly metrics block | [[Product Metrics for Solo Builders]] |
| Ship checklist, release watch, sunset notice, post-mortem | [[Finishing, Shipping and Killing Projects]] |
| Weekly, monthly, quarterly reviews | [[Weekly and Monthly Review Template]] |
| Experiment brief, price test log, Van Westendorp script | [[Pricing Experiments and A-B Tests for a Solo Product]] |
| Beta brief, sign-up form, coverage matrix, Discord layout, invite/update/closing messages | [[Running a Beta Programme End to End]] |
| Freelance brief, one-page agreement outline | [[Working with Collaborators and Freelancers]] |
| Spec accessibility section, acceptance criteria, audit table, accessibility statement | [[Accessibility as a Product Requirement]] |
| Language scorecard, translator brief, localisation roadmap item | [[Localisation Planning as a Roadmap Item]] |
| Time audit, session note, pause notice, break plan | [[Focus, Time and Burnout for Part-Time Devs]] |
| Five-minute idea filter, AI mining prompt | [[Finding App Ideas]] |
| Spec review rubric, decision log | [[One-Page Spec Template]] |
| Estimate-vs-actual sheet | [[MVP Scoping and Estimation]] |
| Rename checklist | [[Naming Your App and Brand Basics]] |
| Agent-ready card, Dataview "Doing" query | [[Solo Planning and Task Management]] |
| NEXT.md, project note, feedback row, inbox triage rules | [[Solo Dev Weekly Operating System]] |
| Year plan in real hours, live-ops calendar | [[Roadmaps and Release Planning]] |
| RELEASING.md, docs review routine | [[Documentation for Solo Products]] |
| Short EULA, THIRD-PARTY-NOTICES | [[Open Source, Closed Source and Licences]] |
| Rollback runbook, handover note | [[Finishing, Shipping and Killing Projects]] |
| Release retro, monthly money check | [[Weekly and Monthly Review Template]] |
| Store-review replies, feedback traceability table | [[User Feedback Loops and Building in Public]] |
| Spec interview prompt, drift-check prompt | [[Writing Specs for AI Coding Agents]] |
| Version-from-tag CI snippet, Roblox update log | [[Versioning, Changelogs and Release Notes]] |
| Release and QA gates G0–G5, staged-rollout table, roadmap per product type | [[Roadmaps and Release Planning]] |
| Spec quality bar, hook that blocks protected files, Discord and CLI briefs | [[Writing Specs for AI Coding Agents]] |
| Evidence ladder, lifecycle prompt pack, debugging prompt | [[Working with AI Coding Assistants]] |
| State-coverage checklist, spec → agent-pack prompt | [[One-Page Spec Template]] |
| Monte Carlo forecast script, reference estimates | [[MVP Scoping and Estimation]] |
| Definition of ready, card rubric, tasks → issues script | [[Solo Planning and Task Management]] |
| Tracking plan, cohort script | [[Product Metrics for Solo Builders]] |
| Beta exit criteria, weekly mission | [[Running a Beta Programme End to End]] |
| Validation decision record | [[Validating App Ideas]] |
| ARCHITECTURE.md, llms.txt, command-reference generator | [[Documentation for Solo Products]] |
| Deliverable acceptance criteria, contractor onboarding | [[Working with Collaborators and Freelancers]] |
| Competitor card, feature matrix, onboarding teardown, positioning statement, review-mining script | [[Competitor Research and Positioning for a New Product]] |
| Research question backlog, interview/usability/churn scripts, research plan, recruit-and-tally script | [[Customer Research After Launch - Research Ops for One Person]] |
| Portfolio roles, obligations calendar, quarterly portfolio review, hours-budget script | [[Running Multiple Products - Portfolio Planning for One Person]] |
| INCIDENT.md runbook, status templates, breach decision steps, postmortem, timeline script | [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]] |
| DEBT.md register, refactor plan, characterisation test, Renovate/Dependabot configs, debt-ranking script | [[Technical Debt Budgeting and Refactoring Plans for Solo Products]] |
| Flag registry, rollout log, kill-switch runbook, spec release section, flag-audit script | [[Feature Flags and Kill Switches as a Release Process]] |
| Feature-removal worksheet, announcement/in-app/Discord/API deprecation messages, impact-and-timetable script | [[Sunsetting a Single Feature - Deprecation Without Losing Users]] |
| Platform dependency register, watch list, change-response playbook, user message, risk-scoring + .ics script | [[Platform Risk - Surviving API, Policy and Store Changes]] |

## Related sections
- [[Indie Dev Playbook]] · [[Building with AI]] · [[AI Coding Assistant Workflow]] · [[Building an Audience Before Launch]] · [[Post-Launch Updates and Pricing Changes]] · [[Customer Support and Refunds Playbook]] · [[Legal and Ops for Indie Software]] · [[Testing & Quality MOC]] · [[Software Architecture MOC]]

## Remaining gaps (candidates for future notes)
- The five gaps listed on 2026-11-27 (pricing experiments, beta programme, collaborators, accessibility in specs, localisation planning) were filled on 2026-11-28.
- Possible next: **customer interviews after launch at scale** (research ops for one person), **selling a product or handing it over** (acquisition marketplaces, transfer checklist).
- 2026-11-28: handover options and a handover note now live in [[Finishing, Shipping and Killing Projects]] (section 10); a full "selling the business" note is still a gap. Other gaps: **support operations at scale** (macros, SLAs, when to hire help) and **a combined multi-product portfolio plan**.
- 2026-12-01: filled — research after launch ([[Customer Research After Launch - Research Ops for One Person]]), portfolio plan with support-at-scale and when to hire help ([[Running Multiple Products - Portfolio Planning for One Person]]), selling the business (in the Selling section: [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]]), plus two new gaps closed: incidents ([[Incident Management for Solo Products - Severity, Status Updates and Postmortems]]) and competitor research ([[Competitor Research and Positioning for a New Product]]). Possible next: **technical-debt budgeting and refactoring plans for solo products**, **feature flags and kill switches as a process**, **sunsetting a single feature (not the whole product)**.
- 2026-12-01 (second pass): filled — [[Technical Debt Budgeting and Refactoring Plans for Solo Products]], [[Feature Flags and Kill Switches as a Release Process]], [[Sunsetting a Single Feature - Deprecation Without Losing Users]], plus a new gap closed: [[Platform Risk - Surviving API, Policy and Store Changes]]. Possible next: **dogfooding and bug-bash routines for one person**, **product strategy one-pager and yearly bets**, **support operations with macros and SLAs (deeper than the portfolio note)**.
- 2026-12-02: new community sub-section — six Discord server notes (setup, onboarding and safety, running and growth, blueprints, bots for your own server, AI-assisted setup). Discord help-centre pages blocked automated fetching, so several click paths and limits are marked **unverified** in those notes.

## Unverified / changes fast
- Re-checked 2026-12-01: Claude Code memory docs (AGENTS.md read when no CLAUDE.md exists, v2.1.277+; CLAUDE.md under 200 lines; `.claude/rules/` path scoping), Claude Code hooks (exit code 2), Discord privileged-intent review threshold (10,000 unique users since 2026-06-10), Google Play closed testing (12 testers, 14 days), USPTO base fee ($350 per class). Discord's server-count app-verification rule was not re-checked.
- Tool limits and versions cited in the linked notes (Linear Free plan, Canny pricing, Starlight version, Material for MkDocs support dates, Claude Code AGENTS.md fallback, USPTO fees) were checked 2026-11 and change often; see each note's own section.
- Re-checked 2026-11-28: UK IPO fees (£205 + £60), Keep a Changelog 2.0.0 (2026-06-07), WCAG 3 still a draft (2026-09-10), AGENTS.md under the Agentic AI Foundation (2025-12-09), Spec Kit `/speckit.*` command names, Docusaurus 3.10.x, Material for MkDocs end-of-support dates (conflicting), DMCC subscription regime timing (conflicting; January 2027 most recent).
- New on 2026-11-28: Roblox Price Optimization rules, TestFlight / Play closed-testing limits, Fiverr and Upwork fees, Steam survey language shares and translation rates; see each note's own section.

## Sources
- See the Sources section of each linked note; this MOC adds no new claims.
