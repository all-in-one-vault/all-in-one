---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, validation]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "Cheap, honest ways to test whether anyone besides you wants an app or game before building it: evidence ladder, Mom Test and Jobs-To-Be-Done interview scripts, landing-page and fake-door tests with pass marks, pre-sales, prototype tests and a build/reshape/drop table."
use-when: ["deciding whether an idea is worth months of evenings", "writing interview questions that don't invite polite lies", "setting up a landing page or fake-door test", "taking pre-orders or running a paid beta", "reading mixed validation results"]
level: beginner
---

# Validating App Ideas

> [!summary] TL;DR
> - Polite praise is not evidence. **Past behaviour, money spent and commitments** are.
> - Climb the **evidence ladder**: get at least one level-3 signal (interviews show a painful, recurring problem) and one level-5+ signal (people try to pay) before a real build.
> - Interview with **Mom Test** rules: talk about their life, ask about specific past events, listen, end with a commitment. Add a **Jobs-To-Be-Done switch interview** to learn why people changed tools.
> - **Decide the pass mark before** a landing page or fake door goes live, and send targeted traffic.
> - Pre-orders or a paid beta are the strongest pre-build signal; be explicit that the product isn't ready and offer refunds.

## Use this note when
- You have a candidate idea from [[Finding App Ideas]] and want to know if it's worth building.
- You need interview questions, a landing-page plan or a pre-sale offer.
- Results are mixed and you need to decide build / reshape / drop.

Read something else if: you need ideas first → [[Finding App Ideas]]; you want a scored comparison of ideas → [[App Idea Evaluator]]; it's already shipped and you want ongoing feedback → [[User Feedback Loops and Building in Public]]; you want a short version of this → the validation checklist in [[Indie Dev Playbook]].

## The ladder of evidence (weakest → strongest)

| Level | Signal | Cost to you | Trust it? |
|---|---|---|---|
| 1 | Friends say "cool idea" | Nothing | No |
| 2 | Strangers upvote a post | An evening | Barely |
| 3 | Interviews reveal a painful, recurring problem with workarounds | A week of chats | Yes, for the problem |
| 4 | Email sign-ups on a landing page from targeted traffic | A weekend | Some |
| 5 | Clicks on a **price** / "Buy" button (fake door) | A weekend | Good |
| 6 | Pre-orders, deposits, or paid beta | A few weeks | Strong |
| 7 | People keep using a scrappy prototype without you nagging them | A month | Strongest |

Aim to get at least one level 3 and one level 5+ signal before committing to a real build.

## 1. Interviews using The Mom Test

Rob Fitzpatrick's *The Mom Test* is about asking questions that even someone who loves you can't lie about. Summaries consistently give three rules:

1. **Talk about their life, not your idea.** Once you pitch, people judge or flatter.
2. **Ask about specifics in the past, not hypotheticals about the future.** "Would you use…?" invites guesses; "When did this last happen?" gets facts.
3. **Listen more than you talk.**

And one goal: a good conversation ends with a **commitment or next step** (time, reputation, or money), not just compliments.

### Good vs bad questions

| Bad (invites lies) | Good (gets facts) |
|---|---|
| Would you use an app that…? | Tell me about the last time you had to do X. |
| Do you think this is a good idea? | What did you try? What happened? |
| How much would you pay for this? | What are you spending on this now (money or time)? |
| Would you want feature Y? | Why bother? What does it cost you when it goes wrong? |
| Is this a problem for you? | How often does this come up? When was the last time? |
| Would you recommend it? | Who else do you know who deals with this? |
| — | Who else should I talk to about this? |

### Interview script (15 minutes)

```markdown
## Interview — <name/handle> — <date>
Context: how I found them:
1. Walk me through how you do <task> today.
2. When did you last do it? What was annoying?
3. What have you tried to fix it? (tools, scripts, paid apps)
4. What does it cost you when it goes wrong?
5. If you could wave a wand, what would change? (listen; don't pitch)
6. Can I show you something rough in two weeks? / Who else has this problem?

### Facts (past behaviour, money, time)
-
### Emotions / intensity
-
### Commitment offered? (time / intro / money)
-
```

**Warning signs in your notes:** compliments ("love it!"), fluff ("I'd probably…", "I always…", "I would definitely…"), and feature wishlists with no story behind them. Write them down but don't count them as evidence. When you hear fluff, **anchor it**: "When was the last time that happened?"

**Finding interviewees:** reply helpfully to the people you found while mining Reddit/Discord, then ask for 15 minutes. Five to ten conversations usually show whether a pattern exists. Text chat (Discord DM) works if voice is awkward; keep the same questions.

**Message to ask for an interview (copy and adapt):**

```text
Hi <name> — saw your post about <problem> in <place>. I'm a solo dev
looking into this exact problem. Not selling anything — could I ask you
5–6 questions about how you deal with it today? 15 min, text or voice,
whatever's easier. Thanks either way!
```

## 2. Jobs To Be Done: the switch interview

Jobs To Be Done (JTBD) says people "hire" a product to make progress in a situation. Bob Moesta and Chris Spiek's **four forces** model explains when someone switches: the forces pushing them forward must beat the forces holding them back.

| Force | Direction | Listen for | What you do about it |
|---|---|---|---|
| **Push** of the situation | Towards change | "The old way finally broke", "I lost my save again" | Name this pain in your headline |
| **Pull** of the new solution | Towards change | "I saw a friend using…", "It looked so easy" | Show the outcome in the first screenshot |
| **Anxiety** of the new | Against | "Would it work with my headset?", "Is it safe?", "Will anti-cheat ban me?" | FAQ, free trial, refund policy, compatibility list |
| **Habit** of the present | Against | "I've always just used the settings page" | Import, one-click setup, works alongside the old tool |

A **switch interview** walks backwards through a real recent switch ("Tell me about the day you started using <competitor>"). Questions:

```markdown
## Switch interview — <who> — <date>
1. When did you first think "I need something better for this"? What happened?
2. What were you using before? What was wrong with it?
3. What else did you look at? Why not those?
4. What nearly stopped you switching? (cost, setup, fear, time)
5. What was the moment you decided? Where were you?
6. First time using it — what did you expect? What happened?
7. What would make you switch away from it now?

Forces heard:
- Push:
- Pull:
- Anxiety:
- Habit:
```

**Worked example — a habit-tracker app.** Switch interviews with three people who moved from a paper bullet journal to a habit app might show: push = "I missed a week and couldn't see the streak I'd lost", pull = "a friend showed me a home-screen widget that nags them", anxiety = "what if I lose all my history when I change phones?", habit = "the notebook is already on my desk". So the store page leads with never losing a streak, shows the widget in the first screenshot, answers the anxiety with cloud backup and CSV export, and offers a two-minute setup that copies habits from a list. (Illustrative, not real interview data.) See [[Habit and Streak Design]] and [[Retention Mechanics That Work]].

## 3. Landing page test (smoke test)

A one-page site that describes the product as if it exists, with one call to action.

**Page skeleton:**
1. Headline: the outcome in the user's words ("Never dig through sound settings after a headset call again").
2. Three bullets: the pains it removes (use the push forces you heard).
3. A screenshot or mock (Figma or a quick fake is fine).
4. **Price shown**, even if approximate.
5. CTA: "Join the waitlist" or "Get early access".
6. An anxiety answer (one line: "Works on Windows 10/11. No account needed.").
7. Honest footnote: "In development — we'll email you when it's ready."

**Rules that make the result meaningful:**
- **Decide the pass mark before launching** (e.g. "30 sign-ups from 500 targeted visitors"). Without a target, it's just traffic data.
- **Send targeted traffic**: posts in the right community, a small ad aimed at the exact audience. Your friends' visits don't count.
- Track visits → CTA clicks → sign-ups.
- Run it for a fixed period (1–2 weeks), then stop and decide.

### Pass-mark worksheet

```markdown
## Smoke test — <idea> — <dates>
Traffic source(s):
Pass mark (decided before launch): __ sign-ups from __ visitors (= __%)
| Day | Visitors | CTA clicks | Sign-ups | Notes |
|---|---|---|---|---|
Result: pass / fail / unclear
Decision:
```

The pass mark is your own judgement; there is no universal conversion rate. A sensible starting point for a cold, targeted audience is a few per cent of visitors signing up (**unverified rule of thumb**; varies hugely by channel and price).

## 4. Fake door / painted door test

Put a "Buy for $9" (or £9 / €9) or "Pro" button somewhere real (your landing page, or inside an existing free app). Clicking leads to a "not ready yet — want to be notified?" page. You measure how many people try to pay.

- Say clearly on the reveal page that it isn't available yet.
- Use it once per question; don't leave fake doors up for months.
- A famous example cited by several sources: Buffer collected thousands of sign-ups from a landing page before building (exact figures vary by source — unverified).
- Inside an existing app, a fake door can test a **Pro feature** before you build it ([[Free vs Pro Feature Splits]]).

## 5. Pre-sales and paid betas

The strongest pre-build signal is money.

- **Pre-order with refund promise**: "$15 now, $25 at launch, full refund if I don't ship by <date>." Be explicit that the product isn't available yet.
- **Paid beta / founder licence**: early buyers get the scrappy version plus updates.
- **Deposit**: a small fee to reserve a spot.

Check [[Legal and Ops for Indie Software]] and [[Customer Support and Refunds Playbook]] for refund and consumer-law obligations before taking money, and keep the deadline realistic. Use a merchant of record so tax is handled ([[VAT and Sales Tax for Software Sellers]]).

**Founder offer template:**

```markdown
## Founder licence — <product>
- <currency><x> one-time (launch price will be <currency><y>)
- Beta access now, all 1.x updates
- Shipping target: <date>. If I don't ship a usable 1.0 by then, full refund, no questions.
- What works today: <honest list>
- What doesn't yet: <honest list>
```

## 6. Prototype usage test

For games and tools whose value is in the *feel*, build a throwaway in a few evenings and give it to 5 people from your interviews. Watch, don't explain. Do they come back on day 3 without prompting? That beats any survey.

Optional: after a week of real use, ask Sean Ellis's product-market-fit question — "How would you feel if you could no longer use this?" (very disappointed / somewhat disappointed / not disappointed). Ellis's commonly cited benchmark is **40% "very disappointed"** as a sign of fit, but it was built for products with many users; with 5 testers treat it as a conversation starter, not a score. See [[Product Metrics for Solo Builders]].

## 7. Validating a Roblox game idea

Interviews barely work with young players; **behaviour** is the evidence. The ladder for games:

| Level | Test | Cost | Pass signal (set your own; **unverified** starting points) |
|---|---|---|---|
| 1 | Pitch the loop to friends | 0 | Ignore |
| 2 | 30-second GIF/clip of the grey-box loop on TikTok/Shorts | An evening | Comments asking "what game?" |
| 3 | Playtest with 5–10 players, watch silently | A weekend | They play past 10 minutes unprompted |
| 4 | Publish privately-shared test; small sponsored/ads spend | $20–$50 (or local equivalent) | D1 retention in your target range, session ≥ 8–10 min |
| 5 | Players return for an update without you pinging them | 2–4 weeks | D7 holding, first purchases |

Before building content, check the genre is still alive ([[Trending Genres and Top Games 2025-2026]]) and that your twist is visible in the thumbnail. Roblox ad products and their pricing change; check the current Ads Manager docs (**unverified** for late 2026).

## 8. Validating a feature inside an existing product

With an existing user base you can skip landing pages:

| Test | How | Read it |
|---|---|---|
| **In-app fake door** | Menu item "Shared lists (coming soon)" → "Want early access?" | Click rate among active users; sign-ups |
| **Pricing fake door** | "Pro — $4.99 upgrade" button for a planned add-on | Clicks ÷ users who saw it |
| **Concierge** | Do it by hand for 5 users (send them a config file, set it up over Discord) | Do they keep using it? |
| **Beta toggle** | Rough version behind a flag for volunteers | Usage after 1–2 weeks |

Tell people honestly on the reveal screen, and remove the fake door after the test window. See [[Pricing Experiments and A-B Tests for a Solo Product]] for the ethics and consumer-law rules (UK, EU, US).

## 9. Taking money before launch — consumer-law quick notes (UK, EU, US)

Not legal advice; see [[Legal and Ops for Indie Software]]. Rules depend on where the *buyer* lives, not where you live.

| Region | Cancellation right for digital purchases | Misleading-claims enforcement |
|---|---|---|
| **UK** | 14-day cancellation right; lost for digital content supplied immediately only if the buyer **expressly consents** and **acknowledges** losing it (Consumer Contracts Regulations 2013) | The **Digital Markets, Competition and Consumers Act 2024** gave the CMA direct fining powers from 2025-04 |
| **EU** | Same 14-day withdrawal right and consent/acknowledgement mechanism (Consumer Rights Directive 2011/83/EU) | National consumer authorities; Unfair Commercial Practices Directive |
| **US** | No general federal cooling-off right for online digital purchases; card chargebacks and state laws still apply (**unverified** for each state) | FTC Act (deceptive practices); state attorneys general |

- For pre-orders where nothing is supplied yet, assume buyers in every region can cancel and get their money back.
- Be specific about what exists today and what doesn't; misleading claims are a consumer-protection problem everywhere.
- Use a merchant of record (Paddle, Lemon Squeezy and similar) so VAT and sales tax are handled ([[Payment Providers Compared - Fees Table]]).
- Keep pre-sale money as if it might need refunding until you ship.

## 10. Validating other product types

| Product | Cheapest strong signal | Pass signal (starting points, **unverified**) | Watch-out |
|---|---|---|---|
| Discord bot | Run the core feature by hand or with a rough bot in 3–5 servers whose admins asked for it | Admins keep it after 2 weeks; members other than the inviter use it | Admins say yes easily; measure use, not installs ([[Discord Bot Features That Make a Great Bot]]) |
| Browser extension | Fake-door landing page + a bookmarklet or userscript doing the core job | Users install the rough version and ask for updates | Big built-in browser features can make an idea obsolete |
| CLI / developer tool | Post a gist or script solving the problem in a relevant community | Stars/forks matter less than issues and "I use this at work" replies | Developers try free things easily — test willingness to pay separately |
| Desktop utility | Fake-door download page; manual "concierge" version for 5 users | 5%+ of targeted visitors click download (set your own bar) | Platform risk: OS updates may add the feature |
| Mobile app | App-store-style screenshots on a landing page + waitlist; prototype in a no-code tool | Waitlist sign-ups from targeted ads; prototype users come back day 2 | Store search volume is hard to measure in advance ([[App Store Optimisation]]) |
| SaaS / B2B | 10 problem interviews + a paid pilot | One customer pays or signs a letter of intent | Long sales cycles; the user is not always the buyer ([[Selling to Businesses]]) |
| Indie game | Steam/itch page with trailer; wishlist or follow rate | Wishlists per visit and per day trend upward | Wishlists ≠ sales; compare with similar games ([[Marketing an Indie Game]]) |

## 11. Using an AI assistant in validation (and where it can't help)

| Useful | Not evidence |
|---|---|
| Summarising public complaints you collected (forum threads, reviews) into problems, with links | "Simulated customer interviews" or synthetic personas — they repeat what models expect, not what people do |
| Drafting Mom Test interview scripts and spotting leading questions | AI-estimated market sizes without sources |
| Turning interview notes into facts / emotions / commitments | An AI saying the idea is good |
| Writing landing-page variants for a smoke test | Predicted conversion rates |
| Checking competitors' public pricing and feature lists (verify each claim) | Claims about competitors it can't link to |

```text
Here are my notes from <n> interviews (names removed). For each interview, list:
(1) specific past events described, (2) money/time spent on the problem,
(3) workarounds used, (4) commitments offered. Then across interviews: problems
mentioned by 3+ people, with quotes. Flag anything I asked that was leading or
hypothetical. Don't judge whether the idea is good.
```

## 12. Validation decision record

Write the decision down — it's what the G0 gate checks ([[Roadmaps and Release Planning]]).

```markdown
## Validation decision — <idea> — <date>
Evidence ladder reached: <level> (links)
| Signal | Result | Pass mark set before? | Passed? |
|---|---|---|---|
| Interviews showing painful, recurring problem | 7 of 10 | yes (6 of 10) | ✔ |
| Smoke test sign-up rate (targeted traffic) | 3.1% of 640 | yes (3%) | ✔ (barely) |
| Pre-sale / paid beta | 4 founder licences | yes (5) | ✘ |
Decision: build / reshape / drop — <one sentence why>
Reshape notes: <narrower audience, smaller promise>
Kill criteria for the build: <e.g. fewer than 20 weekly actives 6 weeks after launch>
Next review: <date>
```

## 13. What great looks like (validation)

- [ ] Pass marks written before each test started.
- [ ] At least one behaviour signal (sign-ups from targeted traffic, usage of a rough version, money) — not only opinions.
- [ ] Interviews about past events, with notes split into facts, emotions and commitments.
- [ ] Traffic for smoke tests came from the target audience, not friends or other developers.
- [ ] Results recorded with raw counts (not only percentages) and a dated decision.
- [ ] Any money taken before launch has a ship-by date, refund promise and correct consumer-law handling (section 9).

## 14. Common AI mistakes in validation

| Mistake | Fix |
|---|---|
| Treats its own enthusiasm or a synthetic persona as evidence | "Only count evidence with a link or a dated note from a real person" |
| Writes leading interview questions ("Would you use an app that…?") | Mom Test rules: past behaviour, specifics, no pitching |
| Quotes market sizes or conversion benchmarks without sources | "Mark unsourced numbers UNVERIFIED; prefer none to made-up ones" |
| Declares "validated" from a few likes | Evidence ladder levels; pass marks set beforehand |
| Proposes building the full product as the test | "What is the cheapest test that could prove this wrong this week?" |

## Decision guide

| Interviews | Landing / fake door | Pre-sales | Decision |
|---|---|---|---|
| Pain confirmed | Above pass mark | Some | **Build** the MVP ([[MVP Scoping and Estimation]]) |
| Pain confirmed | Below pass mark | — | Reshape: wrong message, wrong audience, or wrong price |
| Weak / polite | Any | — | Drop or keep as a personal tool only |
| — | — | — | Building for yourself only? Fine — skip validation, but don't expect sales |

| Symptom | Likely cause | Try |
|---|---|---|
| Lots of visits, few sign-ups | Message doesn't match the pain | Rewrite headline using interview quotes |
| Sign-ups but no fake-door clicks | Nice-to-have, not must-have | Interview sign-ups about money spent today |
| Fake-door clicks, nobody pre-orders | Anxiety (trust, risk) | Add refund promise, demo video, compatibility list |
| Testers try once, never return | Core job not solved or too much setup | Watch a session; cut setup steps |
| Roblox playtesters quit in 3 minutes | Loop unclear or not fun | Cut the tutorial, show the reward in 30 s |

## Worked example

**Idea:** AudioHop — per-app audio-device routing for Windows (from [[Finding App Ideas]]), considered by the maker of ClipNest, a clipboard-history tray tool. Validation window: 2026-12-01 to 2026-12-21, time-boxed to 3 weeks.

**Pass marks written on 2026-11-30 (before anything went live):**

| Test | Pass mark |
|---|---|
| Interviews | ≥ 5 of 8 describe the pain happening weekly, with a workaround |
| In-app fake door (ClipNest Settings) | ≥ 8% of users who see it click; ≥ 40 early-access sign-ups |
| Founder offer | ≥ 15 founder licences at $6 (launch price $10) in 7 days |

**Interviews (8 — 5 from the mining session, 3 ClipNest users):**

| # | Weekly pain? | Workaround | Money/time spent | Commitment |
|---|---|---|---|---|
| 1 | Yes — daily | Sound settings by hand | Bought a Stream Deck partly for it | Agreed to test |
| 2 | Yes | Taskbar volume flyout | — | Intro to a friend |
| 3 | No — "only one headset, never switch" | — | — | — |
| 4 | Yes | AutoHotkey + an abandoned switcher | Donated to the old tool | Agreed to test |
| 5 | Yes | Sound settings | — | — |
| 6 | Sometimes (Bluetooth only) | Re-pairing | — | — |
| 7 | Yes | Headset's own vendor app | Paid for a "gaming" headset | Agreed to test |
| 8 | Yes | Sound settings | — | Pre-order intent |

Result: 6 of 8 weekly → **pass**. Forces: push = "settings menus are slow, it resets after every call"; pull = "it just remembers, like ClipNest does"; anxiety = "will it fight my headset's own software?"; habit = "I've got used to the flyout".

**Fake door (Settings → "Audio routing — coming soon"), 14 days:**

```markdown
## Smoke test — AudioHop fake door — 2026-12-01 to 2026-12-14
Traffic: ClipNest users who opened Settings (opted-in analytics)
Pass mark: ≥ 8% click; ≥ 40 sign-ups
| Days | Saw it | Clicked | Signed up |
|---|---|---|---|
| 1–7 | 610 | 61 | 29 |
| 8–14 | 540 | 47 | 22 |
Result: 108 / 1,150 = 9.4% click (Wilson ~7.8–11.2%), 51 sign-ups → pass
```

**Founder offer (to the 51 sign-ups, 7 days):**

```markdown
## Founder licence — AudioHop
- $6 one-time (launch price will be $10)
- Beta access from 2027-01-15, all 1.x updates
- Shipping target: 2027-03-31. If no usable 1.0 by then, full refund, no questions.
- Works today: nothing public — a console test tool lists devices and sets per-app output on 5 test PCs
- Doesn't yet: app rules, UI, installer
- Some vendor headset apps override Windows routing; if yours does, refund within 14 days of beta access
```

Result: **19 founder licences** ($114 gross) → pass. Anxiety answer added to the page: "Uses the same per-app output setting Windows already has — AudioHop just remembers and re-applies it."

**Decision (2026-12-22):** Build. Scope and estimate from [[MVP Scoping and Estimation]]; spec written with [[One-Page Spec Template]]; the "will it fight my headset software?" anxiety goes into the FAQ and onboarding copy.

### Worked example 2 — validating a Discord bot idea (scheduled event reminders)

**Idea:** a bot that turns a message like "raid Friday 8pm" into a timezone-aware event with RSVP buttons and reminders, for gaming communities.

1. **Desk check (1 evening):** existing bots and Discord's own scheduled events already cover basics. Complaints found in 12 threads: time zones shown wrong for members abroad, reminders not reaching people, RSVPs scattered across reactions.
2. **Interviews (5 admins, Mom Test):** 4 described a specific missed event in the last month and a workaround (pinned spreadsheet, manual pings). One had paid for a premium bot tier that "still gets time zones wrong".
3. **Concierge test (2 weeks):** the founder ran events by hand for 3 servers using a rough bot that only posted RSVP buttons; reminders were sent manually. 2 servers asked to keep it; members of 1 server asked for a calendar link.
4. **Pass marks set beforehand:** ≥ 3 of 5 interviews with a recent specific pain (passed: 4); ≥ 2 of 3 concierge servers want to keep it (passed: 2); ≥ 1 server admin willing to pay for premium (not tested yet).
5. **Decision (2026-12-01): build, narrowed** — the promise becomes "events that show the right time for every member", with RSVP and reminders; recurring events and calendar sync go to Won't. Willingness to pay is tested later with a premium waitlist button.

Build references: [[Discord Bots Build Guide]], [[Discord Bot UX - Commands, Components V2, Modals and Embeds]], [[Discord Bot Monetisation and Growth]].

## Pitfalls
- **Pitching in interviews.** The moment you describe your idea, the data turns into politeness. Pitch only at the very end, if at all.
- **Interviewing friends and other devs.** They are the wrong audience and too kind.
- **Moving the pass mark after the result.** Write it down before launch.
- **Validating the solution before the problem.** First prove the pain exists (level 3), then test your answer.
- **Taking money without a refund plan.** It's a trust and legal risk.
- **Endless validation.** Validation is a gate, not a hobby. Time-box it to 2–4 weeks.

- **Synthetic evidence.** AI-simulated users and AI market estimates feel like research and are not. Use them to prepare questions, never to decide.
- **Validating with the wrong people.** Other developers praising a consumer app's idea is not evidence about consumers.

## Checklist
- [ ] 5–10 Mom Test interviews logged, facts separated from fluff
- [ ] 2–3 switch interviews (if competitors exist), forces listed
- [ ] Landing page with price and honest "in development" note
- [ ] Pass mark written down before traffic
- [ ] Fake door or pre-sale run for a fixed period
- [ ] Decision recorded in the idea note with date
- [ ] Refund promise and cancellation wording checked for each buyer region (UK / EU / US) before taking money

## FAQ

**How many interviews do I need?**
Five to ten usually show whether a pattern exists. Stop when you can predict what the next person will say; keep going if every conversation surprises you.

**Can I skip validation if I'm building it for myself anyway?**
Yes — just don't expect sales. Validate before you spend on branding, ads or a long build aimed at buyers.

**What's a good landing-page conversion rate?**
There's no universal number; it depends on channel, audience and price. Set your own pass mark before traffic arrives, and compare tests with the same channel.

**Is a waitlist sign-up real demand?**
It's weak-to-medium evidence (level 4). A fake-door click on a price or a pre-order is far stronger. Ask sign-ups about money they spend today.

**How do I validate without an audience?**
Go where the pain is discussed (subreddits, Discords, forums), help first, then ask for interviews. A small targeted ad ($20–$50 or local equivalent) to a landing page is another option.

**Should I use AI to simulate interviews?**
No — an AI can't tell you about its last bad Tuesday. Use it to draft questions, summarise transcripts and spot fluff in your notes.

**How long should validation take?**
Two to four weeks, time-boxed. If it's not clearer by then, change the audience or the promise, or drop it.

**Do pre-orders create legal obligations?**
Yes, in the UK, EU and US alike: be clear about what's delivered and when, honour refunds, and handle cancellation rights properly. Read [[Legal and Ops for Indie Software]] and use a merchant of record.

**Can I validate with AI-generated "user personas"?**
Use them to draft questions and spot assumptions, not as evidence. Only real people's past behaviour and money count.

**How do I validate a Discord bot idea quickly?**
Run the core feature by hand or with a rough bot in a few servers whose admins asked for it, and measure whether members other than the inviter use it after two weeks (section 10 and worked example 2).

## Unverified / changes fast
- Buffer's pre-launch sign-up numbers vary by source (**unverified**).
- No universal landing-page conversion benchmark; any number is a rule of thumb (**unverified**).
- The 40% PMF benchmark is widely cited from Ellis's benchmarking of startups; it is a correlation, not a law.
- Roblox game-validation pass marks and ad products are starting points, not benchmarks.
- The UK / EU / US consumer-law summary in section 9 is general knowledge, not re-checked against legislation on 2026-11-30; the US row varies by state (**unverified**).

## Real-world references
- [[Indie Desktop App Case Studies]] — how small apps validated (or didn't) before building.
- [[Reading List - Books for App and Game Developers]] — The Mom Test, Competing Against Luck and similar.
- [[Gaming Utility Teardowns]] — competitor reviews to mine for push and anxiety forces.
- [[Roblox Audience and Virality]] — what makes a Roblox idea spread, for game validation.
- [[Template - Astro Marketing Site]] — Build Kit starter for a smoke-test landing page.
- The Mom Test — https://www.momtestbook.com/
- Jobs-to-be-Done four forces — https://jobstobedone.org/the-four-forces/
- Consumer Contracts Regulations 2013 (UK) — https://www.legislation.gov.uk/uksi/2013/3134/contents
- Consumer Rights Directive 2011/83/EU — https://eur-lex.europa.eu/eli/dir/2011/83/oj

## Sources
- https://www.shortform.com/blog/what-is-the-mom-test/ — Mom Test rules (checked 2026-11)
- https://mtlynch.io/book-reports/the-mom-test/ — summary and examples
- https://dev.to/sandro_vol/the-mom-test-how-to-talk-to-customers-a-summary-17o2 — summary
- https://jobstobedone.org/the-four-forces/ — four forces, Moesta and Spiek (checked 2026-11)
- https://jobstobedone.org/switch-interview/ — switch interview method (checked 2026-11)
- https://amplitude.com/explore/experiment/fake-door-testing — fake-door tests
- https://userpilot.com/blog/fake-door-testing/ — fake-door tests
- https://www.indiehackers.com/post/use-the-fake-door-test-to-validate-your-saas-product-before-building-it-709eadf520 — indie example
- https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/ — Sean Ellis 40% question in practice (checked 2026-11)

## Related
- [[Pricing Experiments and A-B Tests for a Solo Product]] — Van Westendorp survey for the waitlist
- [[Finding App Ideas]] → this note → [[App Idea Evaluator]] → [[One-Page Spec Template]]
- [[User Feedback Loops and Building in Public]] — interviews after launch
- [[Building an Audience Before Launch]] — turn the waitlist into an audience
- [[Competitor Research and Positioning for a New Product]] — alternatives, review mining and a positioning statement to test
- [[Product Metrics for Solo Builders]] — PMF survey, activation, retention
- [[Product & Process MOC]]

- [[Selling to Businesses]] — validating B2B ideas
- [[Discord Bots Build Guide]] — building after a bot idea passes

