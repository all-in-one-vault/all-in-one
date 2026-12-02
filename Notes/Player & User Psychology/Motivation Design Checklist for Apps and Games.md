---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, checklist, motivation]
source: claude-chat
cssclasses: [sec-psych]
type: checklist
summary: "A printable, scored checklist an AI or developer runs before and after building a desktop utility, web app or Roblox game: target motivations, first session, core loop, return reasons, social, monetisation ethics, kids' safety and metrics, with a one-page motivation brief template and red flags."
use-when: ["starting a new app or game and planning its psychology", "reviewing a design before launch", "auditing an existing app with weak retention", "briefing an AI assistant on how a product should feel"]
stack: [roblox, web, desktop, mobile]
level: beginner
verified: 2026-11-28
---

# Motivation Design Checklist for Apps and Games

> [!summary] TL;DR
> - Fill in the **motivation brief** (below) before building: who, which 2–3 motivations, the activation event, the reason to return tomorrow, and what you will never do.
> - Run the **scored checklist** (0 = missing, 1 = partly, 2 = done) at design time and again before launch. Aim for 80%+ in every section; any red flag is a blocker.
> - Utilities, web apps and games need **different** answers: a tray utility retains by reliability; a Roblox simulator retains by loops, timers and friends.
> - Ethics and law are part of the checklist, not an appendix: odds, real prices, easy cancel, kid-safe defaults.

## Use this note when

- You (or an AI assistant) are about to plan or build anything user-facing.
- You need a quick audit of an existing product.
- **Read instead:** the theory behind each item → [[Player Motivation Models]], [[Core Loops, Progression and Rewards]], [[Behavioural Science Cheat Sheet for Product Design]]; the action plan for Roblox → [[What to Build - Small Dev Takeaways]].

## Step 1: The motivation brief (template)

Copy this into the project note in `Projects/` before building.

```markdown
## Motivation brief
- Product: (one line)
- Platform: desktop utility / web app / Roblox game / mobile
- Target users and age range:
- Top 2–3 motivations (Quantic Foundry or SDT terms):
- Core loop in one sentence:
- Activation event (the action that predicts staying):
- Time to value target (seconds/minutes):
- Reason to return in 10 min / tomorrow / this weekend:
- Social hook (if any):
- How it makes money:
- What we will never do (dark patterns ruled out):
- North Star metric + 3 guardrails:
```

### Example: clipboard-history tray tool

- Motivations: Competence (I never lose a copied thing), Autonomy (control over what is kept).
- Core loop: copy as usual → need something from earlier → hotkey → paste from history.
- Activation: 3 pastes from history on day one. TTV target: under 2 minutes.
- Return reasons: none needed daily; copying already happens. Weekly: nothing — reliability is the reason.
- Never: nag screens, storing items marked private by password managers, telemetry by default.
- North Star: pastes from history per active install per week. Guardrails: crash rate, idle CPU, uninstall rate, privacy complaints.

### Example: Roblox pet simulator

- Motivations: Completion, Power, Community.
- Core loop: collect coins → hatch eggs → equip pets → collect faster.
- Activation: first upgrade + first hatch in session 1. TTV: reward in 30 s.
- Return: 10-min restock, daily reward with grace day, weekend event.
- Social: trading + co-op boss + friend join bonus.
- Never: hidden odds, paid-only power, pay prompts after losses, fake timers.
- North Star: play days per user (D2–7). Guardrails: crash rate, refund-like complaints, purchase-after-loss rate.

### Example: web habit app

- Motivations: Competence, Serious Fun, light Relatedness.
- Activation: 3 check-ins in 7 days. Return: reminder at chosen time, weekly streak.
- Never: guilt notifications, hard-to-cancel subscription.

### Example: Discord moderation bot

- Motivations (of the server admins): Competence (the server stays clean and I can see it), Autonomy (my rules, my thresholds), light Relatedness (mods share one log).
- Core loop: member posts → bot checks rules → bad message removed and logged → mods review the log.
- Activation: first automatic action logged in a real channel within 3 days of the invite.
- TTV target: setup and a safe test done in under 5 minutes.
- Return reasons: the server's own traffic does the work. Weekly: an opt-in summary ("12 scam links removed, 0 appeals").
- Never: fear-based upsells ("your server will be raided!"), locking existing free features behind premium, asking for Administrator, DMing members without consent.
- North Star: correct automatic actions per active server per week. Guardrails: false-positive reports, undo rate, servers kicking the bot.

## Why these items are on the list (the evidence in one table)

| Section | Key items | Main evidence | Note with detail |
|---|---|---|---|
| A Audience | 2–3 motivations, SDT test | Ryan, Rigby and Przybylski (2006): competence, autonomy and relatedness satisfaction predicted enjoyment and intention to keep playing; Quantic Foundry's motivation model (Yee, 2015 onward, 1M+ survey responses reported) | [[Player Motivation Models]] |
| B First session | Fast value, no early shop | Mobile and Roblox data show most churn happens in the first session or day; Roblox onboarding guidance | [[First-Time User Experience]] |
| C Loop | Visible next goal, pity | Goal-gradient (Kivetz et al., 2006); variable-ratio schedules (Ferster and Skinner, 1957); pity limits to cap bad luck | [[Core Loops, Progression and Rewards]] |
| D Return | Forgiving streaks, opt-in reminders | Lally et al. (2010) habit study: missing one day did not hurt habit formation; Duolingo streak freeze tests | [[Habit and Streak Design]] |
| E Social | Works without chat, no invite-to-unlock | Relatedness in SDT; Roblox chat age checks since January 2026 | [[Community and Moderation Psychology]] |
| F Monetisation | Odds, real price, no fake urgency | Luguri and Strahilevitz (2021) dark-pattern experiments; FTC v. Epic (2022, $245M refunds for dark patterns); CMA online choice architecture paper (2022) | [[Dark Patterns and Ethical Monetization]] |
| G Measurement | Cohorts, guardrails | Standard product analytics practice | [[Engagement Metrics and Benchmarks]] |
| H Trust | Prompt after success, opt-in telemetry | Store rating-prompt rules (Apple caps the system prompt at 3 times per 365 days) | [[App User Preferences and Reviews]] |

## Section I (optional): Accessibility and wellbeing

Add this section for games and anything used for long sessions. Score it like the others (5 items, max 10).

- [ ] Text scales, subtitles on by default (games with voice), colour is never the only signal ([[Accessibility as Motivation and Retention]])
- [ ] Reduce-motion and photosensitivity-safe effects (no full-screen flashes above 3 per second, the WCAG 2.3.1 threshold)
- [ ] Controls remappable or simple enough for one hand on mobile
- [ ] Optional session reminders or a "take a break" option for long-play games; no penalties for stopping
- [ ] Notifications respect quiet hours and the OS focus mode

**Why wellbeing belongs here:** the EU's Digital Fairness Act proposal (adopted by the Commission 2026-11-11) reportedly targets addictive design, and the UK Online Safety Act children's codes push services towards safer defaults for minors. Building a stop-friendly product now avoids a rebuild later.

## How to run the audit with an AI assistant

1. Paste the motivation brief and a short description of each screen (or screenshots).
2. Ask the assistant to score each item 0/1/2 **with one sentence of evidence per score**. A score without evidence counts as 0.
3. Ask it to list red flags first, then the three lowest-scoring sections.
4. Fix the red flags before anything else. Then fix the single biggest gap per section.
5. Re-score after launch with real numbers. Design-time scores are guesses; post-launch scores use funnel data.

## Step 2: Scored checklist

Score each item 0, 1 or 2. Items marked **(RF)** are red flags: a 0 there blocks launch.

### A. Audience and motivation

- [ ] Target users and age range written down
- [ ] 2–3 target motivations chosen, not 12
- [ ] Each major feature tagged with the motivation it serves
- [ ] Every feature passes the SDT test: real choice, visible growth, better with others (where relevant)
- [ ] Not designed only for my own taste (checked against target audience)

### B. First session (see [[First-Time User Experience]])

- [ ] Core action reachable within ~10 s (game) or first visible result within ~2 min (app)
- [ ] First reward/result within ~30 s (game)
- [ ] Contextual, skippable tutorial; no text walls
- [ ] **(RF)** No shop, paywall or daily popup before first value
- [ ] Activation event defined and tracked
- [ ] Session 1 ends on a high + a tease for next time
- [ ] Runs well on low-end hardware (cheap phone / old PC)

### C. Core loop and progression (see [[Core Loops, Progression and Rewards]])

- [ ] Core loop fun in grey-box
- [ ] Next goal always visible, with progress bar
- [ ] Fixed + variable rewards mixed (games); predictable behaviour (utilities)
- [ ] Pity limit on random rewards
- [ ] Cost curve modelled; reset/rebirth before the wall
- [ ] Economy has sinks as well as sources
- [ ] Juice pass done, with reduce-motion option

### D. Reasons to return (see [[Retention Mechanics That Work]], [[Habit and Streak Design]])

- [ ] A reason for 10 minutes, tomorrow and this weekend (games/habit apps)
- [ ] Streaks forgiving (grace day, freeze, best streak shown)
- [ ] **(RF)** Missing a day never costs core progress
- [ ] Notifications opt-in, personal, max ~1/day, stop after inactivity
- [ ] Investment: users build or save something that makes the product better for them
- [ ] Update cadence planned (e.g. weekly for 8 weeks)
- [ ] Utilities: auto-start is opt-in; no daily rewards or streaks

### E. Social (see [[Roblox Audience and Virality]])

- [ ] At least one social hook (co-op, trade, gift, share)
- [ ] Works without chat (kids may have chat off)
- [ ] **(RF)** No "invite N friends to unlock" mechanics
- [ ] Shareable moment (rare outcome, before/after, result card)
- [ ] Safety: reporting, no off-platform chat prompts for minors

### F. Monetisation and ethics (see [[Dark Patterns and Ethical Monetization]], [[Dark Patterns and the Law - Regulation Tracker]])

- [ ] **(RF)** Odds shown before purchase for every paid random item (incl. luck boosts, pity)
- [ ] **(RF)** Real-money price visible; at most one premium currency layer
- [ ] Confirmation step on purchases; buy and close buttons not swapped
- [ ] **(RF)** No fake discounts, fake scarcity or resetting countdowns
- [ ] No pay prompts after a loss or death
- [ ] Free path to all power-affecting content
- [ ] Trials remind before charging; cancel is as easy as sign-up
- [ ] No confirmshaming; no pre-ticked add-ons or installer bundles
- [ ] Roblox: `PolicyService` checked, fail closed
- [ ] Kids: assume a child may be playing; no paid randomness for restricted users

### G. Measurement (see [[Engagement Metrics and Benchmarks]])

- [ ] Funnel events for every onboarding step
- [ ] D1/D7/D30 cohort chart by version, platform, source (definition labelled)
- [ ] North Star + guardrails (crash rate, refund/complaint rate, idle CPU for utilities)
- [ ] A/B test or before/after plan for each major change
- [ ] Analytics consent handled (EU/UK)

### H. Reviews and trust (see [[App User Preferences and Reviews]])

- [ ] Rating prompt after success moments only, native API
- [ ] Clear privacy explanation; telemetry opt-in for privacy-sensitive tools
- [ ] Support contact visible; reply process for low reviews
- [ ] Changelog for updates; no surprise ads/paywalls

### Scoring

| Section | Items | Max | Your score |
|---|---|---|---|
| A Audience | 5 | 10 | |
| B First session | 7 | 14 | |
| C Loop | 7 | 14 | |
| D Return | 7 | 14 | |
| E Social | 5 | 10 | |
| F Monetisation | 10 | 20 | |
| G Measurement | 5 | 10 | |
| H Trust | 4 | 8 | |
| I Accessibility and wellbeing (optional) | 5 | 10 | |
| J Children and legal floor (if minors may use it) | 6 | 12 | |

Mark "n/a" where a section truly does not apply (e.g. E for a single-user utility) and score out of the rest. Target: 80%+ in each applicable section and zero red flags.

## Platform-specific quick passes

### Desktop utility (tray app, security app, gaming tool)

- [ ] Value in under 2 minutes from install, with a visible before/after
- [ ] Shows where it lives (tray tooltip or one-time notification)
- [ ] Idle CPU near 0%, RAM small; no FPS cost for gaming tools
- [ ] Anti-cheat safe ([[Anti-Cheat Compatibility Checklist]])
- [ ] No nags; upgrade prompts only at feature boundaries ([[Paywalls and Upgrade Prompts in Desktop Apps]])
- [ ] Settings exportable (investment that the user owns)
- [ ] Security apps (2FA, password managers): free core security, no fear-based upsells ([[Accessibility and UX of Security Apps]])

### Web app / SaaS

- [ ] Template or sample data instead of empty states
- [ ] Sign-up delayed until there is something to save
- [ ] Setup checklist with endowed progress
- [ ] Weekly value digest (opt-in), not marketing spam
- [ ] Self-serve cancel and data export

### Roblox game

- [ ] Spawn facing the core action; streaming on; mobile controls
- [ ] Daily reward + timer + index + weekly event + social hook
- [ ] Odds UI with labelled "Odds" button; boosts with numbers
- [ ] Maturity labelling suits target age; no free-form drawing or pure hangout if targeting Kids/Select
- [ ] Discovery signals watched: play-through, D1, D2–7, D8–28, co-play days ([[Discovery and the Algorithm]])

### Discord bot

- [ ] Setup finishes in under 5 minutes with a "test it" button ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]])
- [ ] Least-privilege permissions; explains each one; never asks for Administrator ([[Discord Bot Security, Permissions and Abuse Prevention]])
- [ ] Engagement features (XP, daily, leaderboards) can be switched off per server and per channel
- [ ] No unsolicited DMs; reminders opt-in, max 1 per day
- [ ] Teen-safe by default (Discord defaults all accounts to teen settings unless age-assured); no gambling-like games with purchasable currency
- [ ] Existing free features never moved behind premium ([[Discord Bot Monetisation and Growth]])

### Mobile app or game

- [ ] Permission pre-prompts explain the benefit before the OS dialog
- [ ] ATT / tracking asked only if you actually use cross-app tracking
- [ ] Push opt-in after first value, not on first launch
- [ ] Widgets or quick actions for the core action (habit apps)
- [ ] Store rating prompt after success moments only ([[App User Preferences and Reviews]])

## Section J (required if minors may use it): children and the 2026 legal floor

Score 0/1/2 like the others (6 items, max 12). Any 0 marked **(RF)** blocks launch in the affected region. Not legal advice; details in [[Dark Patterns and the Law - Regulation Tracker]].

- [ ] **(RF)** Age assumption written down: "children may use this" unless you have real age assurance
- [ ] **(RF)** No paid random items for minors or for unverified users where required (Brazil since 2026-03-17; EU DSA Art. 28 guidelines ask platforms to restrict them; Roblox `PolicyService`)
- [ ] Engagement features that drive excess use (streaks, autoplay, push notifications) **off by default for minors** (EU DSA Art. 28 guidelines, July 2025; UK ICO Children's Code nudge standard)
- [ ] Privacy defaults high for minors: no profiling for ads, minimal data, location off (ICO Children's Code; amended US COPPA Rule compliance from 2026-04-22 for under-13s)
- [ ] Real-money price shown for any virtual currency; parent controls respected (CPC virtual currency principles 2025; DFA proposal direction)
- [ ] User-to-user features (chat, UGC) have reporting and safe defaults (UK Online Safety Act children's codes in force since 2025-07-25)

| Region | Main sources for section J |
|---|---|
| UK | ICO Age Appropriate Design Code (15 standards incl. nudge techniques); Online Safety Act children's codes (Ofcom, since 2025-07-25); DMCC Act consumer enforcement |
| EU | DSA Art. 25 (no deceptive interfaces) and Art. 28 + 2025 guidelines on minors; UCPD Annex I (direct exhortations to children to buy); GDPR Art. 8; DFA proposal (2026-11-11) |
| US | COPPA + amended rule (2026-04-22); FTC Section 5 (Epic, HoYoverse orders); state design codes and app-store age laws (patchwork, much of it in litigation) |

## A machine-readable version (for AI-run audits)

Keep the checklist as data so an assistant can score it consistently and a script can total it.

```yaml
# motivation-audit.yaml — Not run — check before use.
product: "Example pet simulator"
platform: roblox
minors_possible: true
sections:
  B_first_session:
    - id: B1
      text: "Core action reachable within ~10 s"
      score: 2
      evidence: "Playtest median 7 s from spawn to first click"
    - id: B4
      text: "No shop, paywall or daily popup before first value"
      red_flag: true
      score: 0
      evidence: "Daily reward modal opens on first join"
  J_children:
    - id: J2
      text: "No paid random items for minors / unverified users where required"
      red_flag: true
      score: 2
      evidence: "PolicyService ArePaidRandomItemsRestricted checked; eggs hidden when true"
```

```python
# score_audit.py — Not run — check before use. Usage: python score_audit.py motivation-audit.yaml
import sys, yaml  # pip install pyyaml

data = yaml.safe_load(open(sys.argv[1], encoding="utf-8"))
blockers = []
for name, items in data["sections"].items():
    scored = [i for i in items if i.get("score") is not None and i.get("score") != "n/a"]
    if not scored:
        continue
    total = sum(i["score"] for i in scored)
    pct = 100 * total / (2 * len(scored))
    flag = "" if pct >= 80 else "  <- below 80%"
    print(f"{name:20} {total}/{2*len(scored)}  {pct:5.1f}%{flag}")
    for i in scored:
        if i.get("red_flag") and i["score"] == 0:
            blockers.append(f'{i["id"]}: {i["text"]} ({i.get("evidence", "no evidence")})')
        if not i.get("evidence"):
            print(f'  warning: {i["id"]} has no evidence; treat score as 0')

print("\nRED FLAGS (block launch):" if blockers else "\nNo red flags.")
for b in blockers:
    print(" -", b)
```

### Prompt for an AI-run audit (copy-paste)

```text
You are auditing a product against the Motivation Design Checklist.
Inputs: the motivation brief, screen descriptions, and (if any) funnel numbers.
For every item: give a score 0/1/2 and ONE sentence of evidence quoting the input.
If the input has no evidence for an item, score 0 and say "no evidence".
List red flags first. Then the three lowest sections, each with the single highest-impact fix.
Assume children may use the product unless the brief says real age assurance exists.
Do not invent metrics. Do not recommend dark patterns (fake urgency, hidden odds, invite gates,
punitive streaks, confirmshaming), even if they would raise a number.
Output as YAML matching motivation-audit.yaml.
```

## Red flags (stop and fix)

| Red flag | Why |
|---|---|
| Hidden odds on paid random items | Roblox policy, Apple/Google rules, FTC HoYoverse case |
| Fake urgency/scarcity/discounts | Banned under EU/UK consumer law; Sydney study names it |
| Hard cancellation | FTC Amazon case ($2.5B); ROSCA; EU DFA proposal |
| Lose-everything streaks | Churn spike and anxiety, worst for kids |
| Pay-to-win aimed at minors | Brazil ban; EU DFA proposal; ratings damage |
| Telemetry without consent | GDPR; review damage in privacy-sensitive tools |
| Invite-to-unlock | Social dark pattern; spam |

## Worked example

**Scoring an example Roblox pet simulator two weeks before launch.**

The brief is the "Roblox pet simulator" example above. Scores come from a playtest with 6 players (ages 11–16 with parental OK, plus 2 adults) and the build's funnel log.

| Section | Score / max | % | Evidence (one line each) |
|---|---|---|---|
| A Audience | 9 / 10 | 90% | Motivations tagged per feature; one feature (emote wheel) serves nothing → scored 1 |
| B First session | 10 / 14 | 71% | Median first reward 41 s (target 30 s); daily reward modal pops on first join → **red flag** |
| C Loop | 12 / 14 | 86% | Cost curve modelled to rebirth 3; no reduce-motion toggle yet |
| D Return | 11 / 14 | 79% | Streak has a grace day; no weekend event built yet |
| E Social | 8 / 10 | 80% | Trading works without chat; no shareable moment yet |
| F Monetisation | 16 / 20 | 80% | Odds shown; luck boost shows "x2" but not the resulting odds → **red flag** |
| G Measurement | 7 / 10 | 70% | Funnel events exist; no D1 cohort split by source |
| H Trust | 6 / 8 | 75% | No changelog in game |
| I Accessibility (optional) | 5 / 10 | 50% | No text scaling; flashes on Mythic hatch too strong |

**Red flags to fix before launch:**
1. Daily reward modal on first join: move it to the second session, show only a small HUD badge in session 1.
2. Luck boost odds: show "Legendary 0.5% → 1.0%" on the boost button and in the egg odds panel ([[Monetisation Policy, Safety and Age Rules]]).

**Next fixes (biggest gap per section):**
- B: spawn players facing the first coin cluster; target first reward under 30 s. Track `first_reward` time from `PlayerAdded`.
- G: add `join_source` to every funnel event so D1 can be split by Home, search and friend joins.
- I: replace the full-screen white flash with a radial burst and add a reduce-motion setting.

**Events added because of the audit:**

| Event | Property | Why |
|---|---|---|
| `first_reward` | seconds since join | Section B target |
| `daily_reward_seen` | session number | Confirms the modal now waits for session 2 |
| `boost_odds_viewed` | egg id | Shows whether players read the odds |
| `settings_reduce_motion` | on/off | Shows demand for the setting |

Re-score after 2 weeks live: if B rises above 80% and D1 improves, the audit paid off. If D1 doesn't move, look at the loop (C) next, not more onboarding.

## Second worked example: scoring a mobile habit app before launch

**Product:** a mobile habit tracker (iOS and Android) for adults and older teens, freemium with an annual plan.

| Section | Score / max | % | Evidence |
|---|---|---|---|
| A Audience | 8 / 10 | 80% | Motivations: Competence, Autonomy; no feature tagged for teens specifically |
| B First session | 10 / 14 | 71% | Push permission requested on first launch → scored 0; first check-off at 70 s |
| C Loop | 12 / 14 | 86% | Weekly goal ring with progress; no variable rewards (fine for this product) |
| D Return | 9 / 14 | 64% | Streak resets to 0 with no freeze → **red flag** (missing a day costs core progress) |
| E Social | n/a | — | Single-user app |
| F Monetisation | 14 / 20 | 70% | Trial reminder exists; cancel requires email to support → **red flag** |
| G Measurement | 8 / 10 | 80% | Funnel exists; no wellbeing signal |
| H Trust | 6 / 8 | 75% | Review prompt on day 1 → move to after 7-day streak |
| J Children | 8 / 12 | 67% | Teens possible: reminders on by default for all → off by default for under-18s |

**Fixes before launch:** (1) one free streak freeze per week and "best streak" kept forever ([[Habit and Streak Design]]); (2) in-app cancel via the store's subscription page link, two taps; (3) push permission asked after the first habit is created, with a pre-prompt; (4) reminders default off for users who say they are under 18; (5) add a weekly "Was this helpful?" yes/no as a wellbeing signal.

## Common AI mistakes when running this checklist

- **Scoring from the brief alone.** A plan isn't evidence; score 1 at most until there is a playtest or data.
- **Marking every section applicable.** Social and daily-return sections often don't fit utilities; mark n/a.
- **Averaging over red flags.** One red flag blocks launch regardless of the percentage.
- **Forgetting section J.** If children could plausibly use the product, it applies, even if the target is adults.
- **Proposing fixes that add pressure** (timers, streak penalties) to raise section D. Raise D with value and forgiving mechanics instead.

## Pitfalls

- **Ticking boxes without data.** Fix: re-score after launch using real funnel and retention numbers.
- **Treating the checklist as a feature list.** Fix: n/a is a valid answer; a utility doesn't need events or streaks.
- **Skipping the brief.** Fix: the brief is what keeps an AI assistant's suggestions on target.
- **Scoring your own work generously.** Fix: require one line of evidence per score, or have a playtester score sections B and E.
- **Averaging away a red flag.** Fix: a red flag blocks launch even if the section scores 90%.

## FAQ

**Do I need to fill every section for a utility?**
No. Mark E (social) and often D (return) as n/a for a tray utility and score out of the rest. A clipboard tool's or audio switcher's "return" is reliability, which sits under B and H.

**What's the fastest useful version of this checklist?**
The motivation brief plus the red flags table. That takes 15 minutes and stops the worst mistakes.

**How often should I re-run it?**
Before building, two weeks before launch, and after each big update or monetisation change.

**What counts as a "motivation"?**
Use Quantic Foundry's 12 (Destruction, Excitement, Competition, Community, Challenge, Strategy, Completion, Power, Fantasy, Story, Design, Discovery) for games, and SDT's competence, autonomy and relatedness for apps. See [[Player Motivation Models]].

**Is 80% a magic number?**
No. It's a practical bar that says "no big gaps". A 70% section with a clear plan beats an 85% section scored by guesswork.

**Can an AI assistant use this checklist to review my game?**
Yes. Give it the brief and screen descriptions, ask for evidence per score, and treat its scores as a first pass. It can't see your funnel data unless you paste it.

**Where do Roblox-specific rules live?**
[[Monetisation Policy, Safety and Age Rules]] for odds and age rules, [[Discovery and the Algorithm]] for ranking signals.

**Does section J apply to a game rated for adults?**
If children can plausibly reach it (no real age assurance, a free download, a popular platform), regulators judge it as likely to be accessed by children. Score J unless you have real age checks.

**Can a script replace the human review?**
No. The YAML and script keep scoring consistent and catch missing evidence, but someone must check the evidence is true.

## Unverified / changes fast

- Section J legal references were checked against secondary sources on 2026-12-01 (EU DSA Art. 28 guidelines July 2025; Ofcom children's codes 2025-07-25; COPPA 2026-04-22); the US state patchwork changes monthly.
- Platform policies referenced (Roblox Kids/Select, store rules) change often; follow the linked notes for current details.
- Apple's 3-prompts-per-365-days limit and the WCAG 3-flashes threshold are from knowledge; check the current docs.
- The worked example's scores are illustrative, not from a real playtest.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: *The Art of Game Design* (lenses work like this checklist), *Don't Make Me Think*.
- [[Platform Policies and Guidelines Directory]]: Roblox, Apple, Google and UK regulator pages for section F.
- [[Screen Blueprints - Common App and Web Screens]]: onboarding, paywall and settings screen layouts.
- Quantic Foundry, Gamer Motivation Model: https://quanticfoundry.com/gamer-motivation-model/ (from knowledge)
- Ryan, R., Rigby, C.S. and Przybylski, A. (2006), "The Motivational Pull of Video Games: A Self-Determination Theory Approach", *Motivation and Emotion* 30: https://doi.org/10.1007/s11031-006-9051-8 (DOI from knowledge)
- CMA (2022), Online choice architecture: https://www.gov.uk/government/publications/online-choice-architecture-how-digital-design-can-harm-competition-and-consumers
- Game Accessibility Guidelines: https://gameaccessibilityguidelines.com

## Sources

- This checklist consolidates the evidence in the linked notes; see their `## Sources` sections.
- https://create.roblox.com/docs/production/game-design/onboarding (FTUE principles)
- https://create.roblox.com/docs/production/monetization/paid-random-items (odds policy)
- https://about.roblox.com/en-au/newsroom/2026/04/introducing-roblox-kids-and-select-accounts (Kids/Select; checked 2026-11)
- https://blog.duolingo.com/improving-the-streak (forgiving streaks)
- https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors (DSA Art. 28 guidelines; checked 2026-12-01)
- https://www.whitecase.com/insight-alert/uk-online-safety-act-protection-children-codes-come-force (Ofcom children's codes in force 2025-07-25)
- https://discord.com/press-releases/discord-launches-teen-by-default-settings-globally (Discord teen-by-default)

## Related

- [[Player & User Psychology MOC]]
- [[What to Build - Small Dev Takeaways]] · [[Player Motivation Models]] · [[First-Time User Experience]]
- [[UI Review Checklist]] · [[Accessibility Checklist]] · [[App Idea Evaluator]] · [[One-Page Spec Template]]
- [[App Building Hub]] · [[Feature Ideas Bank]]
- [[Dark Patterns and the Law - Regulation Tracker]] · [[Discord Bot Features That Make a Great Bot]]
