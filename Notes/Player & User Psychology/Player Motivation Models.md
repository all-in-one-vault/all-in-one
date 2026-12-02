---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, motivation]
source: claude-chat
cssclasses: [sec-psych]
type: concept
summary: "The main models of why people play games and keep using apps (Bartle, Quantic Foundry, Self-Determination Theory, Lazzaro, Octalysis, Fogg) and how to turn each into concrete features for a desktop app, a web app or a Roblox game."
use-when: ["deciding who a game or app feature is for", "choosing 2-3 target motivations before designing a core loop", "checking whether a feature feels good or feels like a chore", "explaining why a retention feature is ethical or manipulative"]
stack: [game-design, product-design, roblox]
level: intermediate
verified: 2026-11-28
---

# Player Motivation Models

> [!summary] TL;DR
> - Use **Self-Determination Theory (SDT)** as the main test: a feature that adds real choice (autonomy), visible growth (competence) and connection (relatedness) keeps people coming back in a healthy way.
> - Use **Quantic Foundry's 12 motivations** to describe your audience. Pick 2–3 motivations and serve them well. Do not try to please all 12.
> - Use **Bartle's four types** only as a quick "is there anything here for an explorer / socialiser?" checklist. It was made for MUDs and is weak for segmenting players.
> - Use the **Fogg model (B = MAP)** to debug why a behaviour is not happening: is it motivation, ability (too hard) or a missing prompt?
> - **Octalysis** names the "black hat" drives (scarcity, loss, unpredictability). They work fast but feel bad over time and sit near the legal line. See [[Dark Patterns and Ethical Monetization]].
> - Roblox play is social by default, so relatedness features (co-op, trading, gifting) pay off more there than in most mobile games.

## Use this note when

- You are about to design a core loop and need to know *who* it is for. Read this first, then [[Core Loops, Progression and Rewards]].
- You want to sanity-check a feature idea ("will anyone care about this?").
- You need words to explain why a streak or timer feels manipulative. Pair with [[Behavioural Science Cheat Sheet for Product Design]].
- **Read instead:** for how to keep players day to day, [[Retention Mechanics That Work]] and [[Habit and Streak Design]]. For a printable list, [[Motivation Design Checklist for Apps and Games]].

## 1. Bartle's player types (1996)

Richard Bartle wrote "Hearts, Clubs, Diamonds, Spades: Players Who Suit MUDs" (Journal of MUD Research, 1996), based on long arguments among players of MUD1, a text-based multiplayer world.

| Type | Suit | Wants | Acts on |
|---|---|---|---|
| Achievers | Diamonds | Goals, points, levels, measurable progress | The world |
| Explorers | Spades | Secrets, map edges, how systems work | Interacting with the world |
| Socialisers | Hearts | Other players, chat, belonging | Interacting with players |
| Killers | Clubs | Acting on other players, competition, dominance | Players |

The two axes are **acting vs interacting** and **players vs world**.

- Bartle later expanded it to **8 types** by adding an implicit/explicit axis in *Designing Virtual Worlds* (2003): for example Achievers split into Planners and Opportunists, Explorers into Scientists and Hackers, Socialisers into Friends and Networkers, Killers into Politicians and Griefers.
- He has warned many times against using the model far outside MUDs/MMOs. It was never validated by survey data.
- Good use: a quick checklist ("does my obby have anything for an explorer? Hidden rooms? Badges for secrets?").
- Bad use: personality-test style segmentation, marketing personas, matchmaking.

## 2. Quantic Foundry Gamer Motivation Model

Built by Nick Yee and Jason Vandenberghe (founded 2015) from factor analysis of survey data. The company now describes its dataset as 2M+ gamers. It grew out of Yee's earlier academic work (Yee 2006, "Motivations for play in online games", which found three components: Achievement, Social, Immersion).

12 motivations in 6 pairs:

| Group | Motivations | Example games |
|---|---|---|
| Action | Destruction, Excitement | Doom, Fortnite, Roblox "steal" games |
| Social | Competition, Community | League of Legends, Brookhaven RP |
| Mastery | Challenge, Strategy | Dark Souls, Civilization, tower defence |
| Achievement | Completion, Power | Pokémon, Pet Simulator 99, idle tycoons |
| Immersion | Fantasy, Story | Skyrim, Adopt Me roleplay, visual novels |
| Creativity | Design, Discovery | Minecraft, Dress to Impress, Bloxburg |

The pairs cluster into three higher-level groups: **Action–Social**, **Mastery–Achievement**, **Immersion–Creativity**.

- Each player scores high/low on **every** motivation. They are facets, not boxes.
- Their GDC 2021 talk split motivations into "universals" (broadly liked by most gamers) vs "differentiators" (what actually separates audiences). Design the differentiators deliberately, because those are what make your audience pick you over a similar game.
- Quantic Foundry's public blog has repeatedly reported that **Competition is the motivation that drops most with age**, and that Completion and Fantasy rank relatively higher among women than men. Exact numbers vary by post (**unverified** here).
- A 2026 paid report tracks 11 years of motivation change (details not public; not summarised here).
- The free profile survey at quanticfoundry.com is a good way to sanity-check your own taste against your target audience. Developers often build for their own profile by accident.

**Roblox reading:** simulators/tycoons lean Completion + Power; obbies Challenge; roleplay (Brookhaven) Community + Fantasy + Design; "steal" games Competition + Excitement; Grow a Garden mixes Completion (mutations, rare seeds) with Community (trading, gifting). See [[Roblox Audience and Virality]].

## 3. Self-Determination Theory (SDT)

Edward Deci and Richard Ryan built SDT from the 1970s onward (overview book 1985). It says people are most driven, and feel best, when three basic needs are met. Ryan, Rigby & Przybylski (2006, *Motivation and Emotion* 30) applied it to games and measured it with the **PENS** (Player Experience of Need Satisfaction) questionnaire, which also adds *intuitive controls* and *presence/immersion*. Rigby & Ryan's book *Glued to Games* (2011) is the readable version.

- **Autonomy**: meaningful choice. Build paths, cosmetics, play styles, *opt-in* goals, the ability to say no.
- **Competence**: feeling capable and growing. Clear feedback, fair difficulty, visible mastery. See [[Core Loops, Progression and Rewards]].
- **Relatedness**: connection. Co-op, trading, gifting, shared events, guilds, being seen by others.

Ryan's own caveat in the 2006 press coverage: "not all video games are created equal" at meeting these needs.

### The overjustification warning

SDT research (Deci 1971; Lepper, Greene & Nisbett 1973 with children and marker pens) found that paying people for something they already enjoy can *lower* their interest once the reward stops. In product terms: if you attach coins to an activity players already love (building, chatting), they may start doing it only for the coins. Reward the **hard or boring parts**, and leave intrinsically fun parts alone or reward them with recognition (badges, showcases), not currency.

**Practical SDT test for any feature:**
1. Does it add a real choice, or only a forced chore? (autonomy)
2. Does the user clearly see they got better? (competence)
3. Is it better with a friend? (relatedness)

Extrinsic pressure (FOMO timers, nagging popups, guilt notifications) can erode autonomy. That is the line between good retention and [[Dark Patterns and Ethical Monetization]].

## 4. Lazzaro's Four Keys to Fun (2004)

Nicole Lazzaro (XEODesign) observed players' emotions and named four kinds of fun:

| Key | Emotion | Feature examples |
|---|---|---|
| Hard Fun | Fiero (triumph after struggle) | Boss fights, hard obby stages, speedrun timers |
| Easy Fun | Curiosity, wonder | Exploration, physics toys, secrets |
| Serious Fun | Relaxation, purpose ("I feel better") | Gardening, tidying, Duolingo lessons |
| People Fun | Amusement, social bonding | Emotes, trading, party games |

Games that hit three or four keys tend to have broader appeal. Serious Fun is the one productivity apps can borrow most easily.

## 5. Octalysis (Yu-kai Chou)

Eight "core drives", split into **white hat** (feel good, sustainable) and **black hat** (urgent, can feel bad):

| Drive | Hat | Example |
|---|---|---|
| Epic Meaning & Calling | White | Wikipedia editors, "save the village" |
| Development & Accomplishment | White | Levels, badges, progress bars |
| Empowerment of Creativity & Feedback | White | Builders, Lego, Minecraft |
| Ownership & Possession | Mixed | Collections, bases, inventory |
| Social Influence & Relatedness | Mixed | Friends, leaderboards, gifting |
| Scarcity & Impatience | Black | Timers, limited items, energy |
| Unpredictability & Curiosity | Black | Loot drops, egg hatches |
| Loss & Avoidance | Black | Streak loss, decaying crops |

Chou's own advice is to use black hat drives sparingly and let white hat drives carry the long term. Black hat drives are also the ones regulators target (false scarcity is on the EU Digital Fairness Act blacklist; paid unpredictability is covered by loot-box rules). See [[Dark Patterns and the Law - Regulation Tracker]].

## 6. Fogg Behavior Model (B = MAP)

BJ Fogg (Stanford Behavior Design Lab, 2009; book *Tiny Habits*, 2019): a **B**ehaviour happens when **M**otivation, **A**bility and a **P**rompt come together at the same moment.

- If users "want to but don't": raise **ability** (fewer steps, defaults, one-click). This is usually cheaper than raising motivation.
- If users "can but don't": check the **prompt** (is there a cue at the right time?).
- Motivation is unreliable and spiky, so design for low-motivation days.
- Ties directly to the Hook model's "action" step ([[Core Loops, Progression and Rewards]], [[Habit and Streak Design]]).

## 7. What newer research adds (2009–2024)

| Research | Finding | Design meaning |
|---|---|---|
| Przybylski, Weinstein, Ryan and Rigby, "Having versus wanting to play", *CyberPsychology & Behavior* (2009) | **Harmonious** passion (play fits life) was linked to positive outcomes; **obsessive** passion (feeling compelled) to worse wellbeing, using Vallerand's dualistic model of passion | Measure "want to" vs "have to". Mechanics that create "have to" (harsh streaks, decaying crops) push toward obsessive engagement |
| Johannes, Vuorre and Przybylski, *Royal Society Open Science* (2021), telemetry from Animal Crossing: New Horizons and Plants vs. Zombies: Battle for Neighborville | Actual playtime had a **small positive** relationship with wellbeing; need satisfaction mattered more than hours | Hours played isn't the problem or the goal; how play feels is |
| Vuorre, Johannes, Magnusson and Przybylski, *Royal Society Open Science* (2022), 38,935 players across 7 games, 6 weeks of telemetry | Playtime had **no meaningful causal effect** on wellbeing either way; intrinsic motivation predicted better wellbeing and extrinsic ("I feel I have to") worse | Optimise for intrinsic reasons to play, not raw time |
| Tyack and Mekler, "Self-Determination Theory in HCI Games Research", CHI 2020 | Review found many games studies use SDT loosely (picking one need, skipping measurement) | Measure all three needs, and use a validated scale |
| Ballou et al., Basic Needs in Games Scale (BANGS), 2024 (from knowledge) | Newer scale measuring both **satisfaction and frustration** of autonomy, competence and relatedness in games | Ask about frustration too: "I felt pressured", "I felt incompetent", "I felt lonely" |
| Ryan and Deci, *Self-Determination Theory* (Guilford, 2017) | The full current statement of SDT, including need frustration and its link to ill-being | Removing frustration (unfair losses, forced choices, being ignored) matters as much as adding satisfaction |

**The big shift:** older design talk treated engagement time as success. The 2021–2022 telemetry studies say time on its own tells you little about whether players are better off. For an ethical product, the target is high need satisfaction and low need frustration, with playtime as a side effect.

## 8. Two more frameworks worth knowing

**Hexad user types (gamified apps).** Andrzej Marczewski's Hexad describes six user types for gamified systems: Philanthropists (purpose), Socialisers (relatedness), Free Spirits (autonomy), Achievers (competence), Players (rewards) and Disruptors (change). Tondello et al. (CHI PLAY 2016) built and validated a 24-item survey for it, and later studies linked types to preferred game elements (from knowledge). It is the most useful model for **non-game apps with gamification** (learning, fitness, community bots) because it was built for them rather than for MUDs.

| Hexad type | Core drive | Elements that fit | Bot / app example |
|---|---|---|---|
| Philanthropist | Purpose | Helping others, knowledge sharing, gifting | "Helper" role for members who answer questions |
| Socialiser | Relatedness | Teams, social comparison, shared goals | Server-wide weekly goal |
| Free Spirit | Autonomy | Exploration, customisation, unlockable choices | Custom profile cards, choose your own challenges |
| Achiever | Competence | Challenges, levels, certificates | Skill quests with clear criteria |
| Player | Extrinsic rewards | Points, badges, prizes | XP and cosmetic rewards (keep modest; overjustification) |
| Disruptor | Change | Voting, feedback, anonymous suggestions | `/suggest` with public voting |

**MDA (Mechanics → Dynamics → Aesthetics).** Hunicke, LeBlanc and Zubek (2004) separate what you build (mechanics: rules, data), what happens when people play (dynamics: trading, rushing, griefing) and what players feel (aesthetics: fellowship, challenge, discovery, expression and so on). Designers work from mechanics outward; players experience from aesthetics inward. Use it to ask: "Which feeling am I aiming for, and which dynamic will this mechanic actually produce?" A steal mechanic aimed at "fellowship" can produce griefing dynamics.

## Motivation → mechanics → starting numbers

A planning table an AI can use to turn a chosen motivation into tuned features. Numbers are starting values to test.

| Motivation | Mechanics | Starting tuning | Ethical guardrail |
|---|---|---|---|
| Completion | Index/collection with silhouettes, set bonuses | 20–40 items per set; first set completable in 1–3 sessions; rarest item ≤ 1% only if free to earn | No completion that needs paid randomness |
| Power | Upgrades, multipliers, rebirth | Each upgrade +10–25%; first rebirth at 30–60 min; rebirth multiplier 1.5–2× | Free path to all power |
| Challenge | Skill stages, bosses, time trials | 3–5 attempts per new hard stage on average; checkpoints every 30–90 s | No paid skips aimed at minors |
| Strategy | Builds, loadouts, tower placement | 3–5 meaningful choices per run | Show stats; no hidden modifiers |
| Competition | Leaderboards, ranked modes, raids | Seasonal reset every 2–4 weeks; brackets of 50–100 similar players | Opt-in PvP for younger audiences; no pay-to-win |
| Community | Co-op, trading, guilds, gifting | Co-op bosses for 2–6 players; gifting with a daily cap | Trade confirmations; scam protection |
| Design | Avatar, base or outfit customisation | New cosmetic every 1–2 weeks | Earnable as well as purchasable cosmetics |
| Discovery | Secrets, hidden badges, lore | 1 secret per area; hints after 10+ minutes in the area | — |
| Fantasy / Story | Roles, narrative quests | Quest chains of 3–5 steps | — |
| Excitement | Fast rounds, random events | Rounds of 2–5 minutes; an event every 5–10 minutes | No gambling-like paid randomness |

## A short motivation survey you can ship (needs satisfaction and frustration)

Not a validated scale: these items are adapted in the spirit of PENS and BANGS. For research-grade results, use the published wording. Ask a 10% sample after session 3, max once per user per month.

```json
{
  "scale": "1 = strongly disagree … 7 = strongly agree",
  "items": [
    { "id": "aut_sat", "need": "autonomy",    "type": "satisfaction", "text": "I could play the way I wanted." },
    { "id": "aut_fru", "need": "autonomy",    "type": "frustration",  "text": "I felt pushed to do things I didn't want to do." },
    { "id": "com_sat", "need": "competence",  "type": "satisfaction", "text": "I felt I was getting better." },
    { "id": "com_fru", "need": "competence",  "type": "frustration",  "text": "I felt stuck or useless." },
    { "id": "rel_sat", "need": "relatedness", "type": "satisfaction", "text": "I felt connected to other people while playing." },
    { "id": "rel_fru", "need": "relatedness", "type": "frustration",  "text": "I felt left out or ignored." },
    { "id": "have_to", "need": "passion",     "type": "frustration",  "text": "I played because I felt I had to, not because I wanted to." }
  ]
}
```

```ts
// Not run — check before use. Average per need; flag frustration ≥ 4.5 as a warning.
type Answer = { id: string; need: string; type: "satisfaction" | "frustration"; value: number };

export function summarise(answers: Answer[]) {
  const sums = new Map<string, { total: number; n: number }>();
  for (const a of answers) {
    const key = `${a.need}:${a.type}`;
    const s = sums.get(key) ?? { total: 0, n: 0 };
    s.total += a.value;
    s.n += 1;
    sums.set(key, s);
  }
  const means: Record<string, number> = {};
  for (const [key, s] of sums) means[key] = s.total / s.n;
  const warnings = Object.entries(means)
    .filter(([key, mean]) => key.endsWith(":frustration") && mean >= 4.5)
    .map(([key]) => `High ${key.split(":")[0]} frustration`);
  return { means, warnings }; // e.g. means["competence:satisfaction"] = 5.4
}
```

Track the averages per release. Rising "have to" or autonomy frustration after a monetisation or streak change is an early warning that reviews and churn will follow.

## Applying the models by platform

| Need / motivation | Desktop utility (screenshot tool, clipboard manager, audio switcher) | Web app / SaaS | Roblox game |
|---|---|---|---|
| Autonomy | Per-app rules, hotkeys you choose, themes, "never nag me" setting | Custom dashboards, templates, opt-out of emails | Build paths, cosmetics, choose zone order, opt-in PvP |
| Competence | Live before/after preview of an annotation; an honest "issues to fix" list rising to zero (like 1Password Watchtower) | Progress checklist, "you saved 3 h this week" | Visible stat growth, rebirth multipliers, skill-based obby stages |
| Relatedness | Share a preset code, shared team snippets | Team spaces, comments, shared links | Co-op plots, trading, gifting, friend join bonus |
| Completion | "All your apps have a rule" | Setup 100% | Pet index, badge walls |
| Discovery | "Did you know: Ctrl+Shift+V pastes as plain text" tips | Feature tips after real use | Secret rooms, hidden badges |
| Competition | Rarely fits; avoid | Leaderboards only if opt-in | Leaderboards, raids, steal mechanics |

## Decision guide

| If your target is… | Lead with… | Avoid… |
|---|---|---|
| Young Roblox players (under 13) | Completion, Design, Community, Easy Fun | Heavy Competition, pressure timers, paid randomness |
| Teens/young adults on Roblox | Competition, Excitement, humour, show-off cosmetics | Grind walls without skill |
| Adults using a utility | Competence (it just works), Autonomy (control) | Gamification for its own sake (badges in a clipboard manager feel silly) |
| Learners / habit apps | Serious Fun, Competence, soft streaks | Shame and guilt prompts |
| Social/creator apps | Relatedness, Design | Vanity metrics that cause anxiety |

## Measuring motivation fit

- **Feature adoption by cluster:** tag each feature with the motivation it serves, then compare adoption and D7 retention of users who used it vs not.
- **Short in-product survey** (3–5 PENS-style items, 1–7 scale): "I felt free to play the way I wanted", "I felt competent", "I felt connected to other players". Run on a small sample after session 3.
- **Behaviour proxies:** trading/gifting rate (relatedness), settings changed (autonomy), level-ups per session (competence).
- **Retention by first feature used:** users whose first meaningful action matches your target motivation should retain better. If not, your target is wrong.
- **Need frustration items** (from BANGS-style scales): "I felt pressured to play", "I felt stupid", "I felt left out". Rising frustration warns you before reviews do.

## Worked example

**Using SDT and B = MAP to debug an example workout mobile app (Flutter), where installs are high but planned workouts are few.**

**The symptom (week 2 analytics, consented users only):** 1,000 installs; 82% logged a quick workout; only 31% created a weekly plan; 22% completed a planned workout (the activation event).

**Step 1: Fogg diagnosis — which part of B = MAP is missing?**

| Question | Evidence | Verdict |
|---|---|---|
| Motivation: do they want plans? | Reviews and the community Discord ask for "a plan I can repeat"; 82% logged a workout | Present |
| Ability: is it easy? | Median 2 min 40 s from "New plan" to saved plan; 3 screens; users must type exercise names | **Weak** |
| Prompt: are they cued at the right moment? | No prompt after a logged workout that could become a plan | **Missing** |

**Step 2: Fixes, tagged with the need they serve.**

| Fix | Need | Detail |
|---|---|---|
| After a logged workout, show: "Repeat this every Mon and Thu?" with one button | Competence + prompt | The cue arrives when motivation is highest; ties to implementation intentions in [[Habit and Streak Design]] |
| Exercise picker with recent and popular exercises and icons | Ability | No typing |
| Plans editable from the home-screen widget, not only the main screen | Autonomy | Control where the user already is |
| Progress chart (volume or time per week) on the plan screen | Competence | Visible progress is the reward |
| A "Don't suggest plans" option on the prompt | Autonomy | Saying no is a real choice; reduces annoyance |
| Optional plan share code ("Paste a friend's 3-day plan") | Relatedness (light) | Small, optional, fits gym friends and clubs |

**Step 3: Events to track.**

| Event | Property | Target |
|---|---|---|
| `plan_prompt_shown` | workout type | — |
| `plan_prompt_accepted` / `_never` | — | Accept 40%+; "never" under 10% |
| `plan_created` | source: prompt / template / manual | Template + prompt 80% of creations |
| `first_planned_workout_done` | time since install | 22% → 45% of installs by day 7 |
| `plan_share_imported` | — | Watch only; no target |

**Step 4: Check for need frustration.** Add one optional question after the 20th logged workout: "The app gets in my way" (agree/disagree). If agreement rises after the prompt change, cap the prompt to once per workout type.

**Result to look for:** activation rises without an increase in uninstalls in the first 3 days. That means the fix added ability and a prompt without nagging.

## Second worked example: motivations for a trivia Discord bot

**Product:** a trivia bot for community servers. Two audiences: server owners (install, configure) and members (play).

1. **Owner motivations:** Competence (the server feels lively and I can see it), Autonomy (my categories, my schedule). Feature: a scheduler (`/trivia schedule weekly Fri 19:00`) and a monthly activity recap.
2. **Member motivations (Quantic Foundry terms):** Competition + Community + Discovery. Features: fast 10-question rounds (about 3 minutes), a server leaderboard that resets monthly, team mode, and a "fun fact" after each answer.
3. **Hexad check:** Philanthropists get `/trivia submit` to add questions (reviewed by mods); Disruptors get voting on next week's category; Free Spirits pick categories in solo practice.
4. **SDT test per feature:** team mode (relatedness ✓), category choice (autonomy ✓), per-member accuracy chart (competence ✓). The planned "daily login bonus" fails the test: it adds no choice, growth or connection, so it's dropped.
5. **MDA check:** a speed bonus (mechanic) could produce answer-sniping by bots (dynamic) and frustration (aesthetic). Fix: speed bonus capped and human-paced (no points for answers under 1.5 s).
6. **Survey:** after the 5th round, a 3-item ephemeral survey (competence satisfaction, relatedness satisfaction, "have to"). Target: competence ≥ 5.0, "have to" ≤ 3.0.
7. **Metrics:** rounds per active server per week, distinct players per round, share of rounds in team mode, monthly leaderboard participation. See [[Discord Bot Features That Make a Great Bot]] for build patterns.

## Common AI mistakes with motivation models

- **Treating Bartle types as personalities** and building personas around them.
- **Listing all 12 Quantic Foundry motivations** as targets. Pick 2–3.
- **Adding currency to intrinsically fun actions** (chatting, building), which risks overjustification.
- **Assuming engagement time equals satisfaction.** The 2021–2022 telemetry studies say it doesn't; measure needs.
- **Gamifying owner-facing tools.** Server owners and utility users want competence and control.
- **Ignoring frustration.** Satisfaction surveys alone miss the pressure that predicts churn.

## Pitfalls

- **Labelling individual players as "a Killer".** Fix: treat types as features of a design, not personalities.
- **Trying to serve all 12 motivations.** Fix: pick 2–3 and make them excellent.
- **Rewarding fun activities with currency** (overjustification). Fix: reward chores, give recognition for creative work.
- **Gamifying adult utilities.** Fix: competence in a utility means speed and reliability, not badges.
- **Designing for your own motivation profile.** Fix: take the Quantic Foundry survey and compare to your audience.
- **Leaning on black hat drives for retention.** Fix: use scarcity/loss as seasoning, never the main course.

## Checklist

- [ ] Wrote down the 2–3 target motivations before designing the loop
- [ ] Every major feature passes the 3-question SDT test
- [ ] At least one feature for explorers (secrets, depth) and one for socialisers
- [ ] No currency rewards attached to activities players already enjoy
- [ ] Black hat drives (timers, loss) are optional or forgiving
- [ ] Tracking adoption and retention per motivation-tagged feature
- [ ] At least one question about need frustration ("I felt pressured") in playtest surveys

## FAQ

**Which model should I use if I only have time for one?**
SDT. Ask the three questions (real choice, visible growth, better with others) of every feature. Use Quantic Foundry to describe a game audience and Fogg to debug a missing behaviour.

**Is Bartle's model wrong?**
It's a useful lens from MUDs, not a validated segmentation. Use it as a checklist, never to label players.

**How do motivations differ for a utility vs a game?**
Utility users want competence (it works and I can see the result) and autonomy (I'm in control). Games add relatedness, challenge, completion and fantasy.

**Are long play sessions bad for players?**
Large telemetry studies (2021–2022) found playtime itself had little effect on wellbeing. Feeling compelled ("I have to") was linked to worse wellbeing. Design for wanting, not having to.

**How do I find my audience's motivations without a big survey?**
Use the free Quantic Foundry profile on a few target players, watch what they do first in playtests, and compare retention by first feature used.

**Are Octalysis "black hat" drives always bad?**
No, but they're seasoning. Scarcity, loss and unpredictability work fast and wear out goodwill. They're also what regulators look at ([[Dark Patterns and the Law - Regulation Tracker]]).

**What motivates young Roblox players most?**
Completion, design and self-expression, community and easy fun. See the decision guide above and [[Roblox Audience and Virality]].

**Can I measure SDT in my game?**
Yes: a 3–6 item survey on a sample after session 3, using items adapted from PENS or BANGS. Use published wording if you want comparable results.

**Which model fits a gamified non-game app or a Discord bot?**
Hexad, because it was designed and validated for gamified systems. Combine it with the SDT three-question test.

**How do I turn a motivation into numbers?**
Use the "Motivation → mechanics → starting numbers" table, then test. For example, Completion → a 20–40 item index whose first set finishes in 1–3 sessions.

## Unverified / changes fast

- Hexad (Marczewski; Tondello et al. 2016) and MDA (Hunicke, LeBlanc and Zubek 2004) details are from knowledge, not re-checked 2026-12-01.
- The starting numbers in the motivation → mechanics table are practitioner rules of thumb.
- The survey items are adapted, not a validated scale.
- Quantic Foundry sample size ("2M+") and age/gender findings are company-reported; the 2026 trend report is paywalled.
- Exact PENS item wording varies between versions; use the published scale if you need valid research results.
- Octalysis is a practitioner framework, not peer-reviewed research.
- Section 7 citations (Przybylski et al. 2009, Johannes et al. 2021, Vuorre et al. 2022, Tyack and Mekler 2020, BANGS 2024) are from knowledge and were not re-checked 2026-11-28.
- The worked example's telemetry numbers are illustrative.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: Schell's *The Art of Game Design* (the player and experience lenses).
- [[Talks, Courses and Channels Worth Your Time]]: GDC design talks.
- [[Gaming Utility Teardowns]]: what competing utilities do for competence and control.
- Rigby, S. and Ryan, R. (2011), *Glued to Games: How Video Games Draw Us In and Hold Us Spellbound*, Praeger.
- Ryan, R. and Deci, E. (2017), *Self-Determination Theory: Basic Psychological Needs in Motivation, Development, and Wellness*, Guilford Press.
- Vuorre, M. et al. (2022), "Time spent playing video games is unlikely to impact well-being", *Royal Society Open Science* 9(7): https://doi.org/10.1098/rsos.220411 (DOI from knowledge)
- Quantic Foundry, Gamer Motivation Model: https://quanticfoundry.com/
- Bartle, R. (1996), "Hearts, Clubs, Diamonds, Spades: Players Who Suit MUDs": https://mud.co.uk/richard/hcds.htm (URL from knowledge)

## Sources

- https://en.wikipedia.org/wiki/Bartle_taxonomy_of_player_types (Bartle 1996 types and 8-type extension; checked 2026-11)
- https://code.tutsplus.com/bartles-taxonomy-of-player-types-and-why-it-doesnt-apply-to-everything--gamedev-4173a (limits of Bartle)
- https://quanticfoundry.com/ (12 motivations, free survey)
- https://quanticfoundry.com/2015/07/20/how-we-developed-the-gamer-motivation-profile-v2/ (method)
- https://quanticfoundry.com/wp-content/uploads/2021/07/GDC-2021-Slides-Universals-vs-Differentiators-Quantic-Foundry.pdf (universals vs differentiators)
- https://medium.com/ironsource-levelup/a-closer-look-into-the-12-gamer-motivations-8d156ff0151a (summary of motivations)
- https://www.doi.org/10.1007/S11031-006-9051-8 (Ryan, Rigby & Przybylski 2006)
- https://www.rochester.edu/news/printable.php?id=2719 (press release, Ryan quote)
- https://sciencedaily.com/releases/2006/12/061226134706.htm (coverage of the 2006 study)
- https://behaviormodel.org/ (Fogg Behavior Model, B = MAP; from knowledge, not re-checked 2026-11)
- https://yukaichou.com/gamification-examples/octalysis-complete-gamification-framework/ (Octalysis; from knowledge, not re-checked 2026-11)
- https://xeodesign.com/xeodesign_whyweplaygames.pdf (Lazzaro, Four Keys to Fun; from knowledge, not re-checked 2026-11)
- Hunicke, R., LeBlanc, M. and Zubek, R. (2004), "MDA: A Formal Approach to Game Design and Game Research", AAAI Workshop on Challenges in Game AI (from knowledge)
- Tondello, G. et al. (2016), "The Gamification User Types Hexad Scale", CHI PLAY 2016 (from knowledge)
- https://www.gamified.uk/user-types/ (Marczewski's Hexad; URL from knowledge)

## Related

- [[Player & User Psychology MOC]]
- [[Core Loops, Progression and Rewards]] · [[Retention Mechanics That Work]] · [[Habit and Streak Design]]
- [[Behavioural Science Cheat Sheet for Product Design]] · [[Motivation Design Checklist for Apps and Games]]
- [[What to Build - Small Dev Takeaways]] · [[Laws of UX]] · [[Feature Ideas Bank]]
- [[Accessibility as Motivation and Retention]] · [[Localisation and Cultural Differences in Motivation]] · [[AI Features and User Trust Psychology]]
- [[Discord Bot Features That Make a Great Bot]] · [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]
