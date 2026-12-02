---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, idea-evaluation]
source: claude-chat
cssclasses: [sec-teardowns]
type: checklist
summary: "A 0–100 scorecard for a new app idea built from what the teardowns show works (one painful job, time to wow, frequency, trust, hooks, paid line, channel, platform risk), with red flags, verdict bands, scoring anchors, per-product-type readings (Roblox, Discord bot, mobile, extension, CLI, security), five worked examples, a tested Python score calculator, a premium-and-sticky second pass, a quality bar, common AI mistakes and a copyable template."
use-when: ["deciding whether an app idea is worth building", "comparing several ideas against each other", "finding the weakest part of an idea before building", "mapping an idea to Feature Ideas Bank features and a money model"]
level: beginner
---

# App Idea Evaluator

> [!summary] TL;DR
> - Score 13 criteria 0–3 with weights; **one painful job (×4)** and **time to wow (×4)** matter most.
> - **75–100 build it**, 55–74 reshape the weakest two criteria, 35–54 side project, under 35 drop.
> - **Kill flags override the score:** game injection near anti-cheat, or core value needing a server you can't run.
> - **Platform risk** is the silent killer for Windows gaming tools — NVIDIA App, Game Bar and PowerToys ship a lot free.
> - Worked examples: Discord moderation bot (**79, build**), habit-tracker mobile app (**62–65, reshape**), AI clip-maker for Roblox (**45, side project**).
> - Map every idea to the [[Feature Ideas Bank]] starter pack before writing code.
> - New (2026-12-01): section K reinterprets each criterion for Roblox games, Discord bots, mobile apps, extensions, CLIs and security tools; examples 4–5 score a Roblox simulator (**71 → 76**) and a browser extension (**66, reshape**); section N is a score calculator; section O checks whether the product will feel premium and sticky.

## Use this note when
- You have an idea (or several) and need a quick, honest verdict.
- You want to see which part of an idea is weakest before you build.
- **Read instead:** [[Validating App Ideas]] for talking to users and testing demand; [[Finding App Ideas]] to generate ideas; [[MVP Scoping and Estimation]] once you've decided to build; [[What to Build - Small Dev Takeaways]] for audience insight.

A scoring checklist for a new app idea, built from what the teardowns show actually keeps users and earns money. Score the idea, see which [[Feature Ideas Bank]] features it can use, and decide build / reshape / drop. Pricing follow-ups: [[Paywalls and Upgrade Prompts in Desktop Apps]], [[Pricing Models for Desktop Utilities]]; launch: [[Launch Plan Template]], [[Marketing a PC Utility]].

The weights are a judgement call drawn from the teardowns, not a validated model. Use the score to compare ideas against each other, not as a prediction.

---

## How to use it

1. Write the idea in one sentence: *"For [who], [app] does [one painful job] in [how fast / how easily]."*
2. Score each criterion 0–3 (0 = no, 1 = weak, 2 = solid, 3 = exceptional). Multiply by the weight.
3. Fill in the **feature map** (section C) from the bank.
4. Check the **red flags** (section D). Any red flag marked "kill" ends the idea unless you can design it out.
5. Read the verdict band (section E).

---

## A. Core scorecard (max 100)

| # | Criterion | Question | Weight | Evidence from teardowns |
|---|---|---|---|---|
| 1 | **One painful job** | Is there one job people already struggle with weekly or more? | ×4 | Paid utilities win on one job done instantly (CleanShot, Magnet, f.lux) |
| 2 | **Time to wow** | Can a new user see the result in under 5 minutes (and well inside Steam's 2-hour refund window)? | ×4 | Lossless Scaling's "download FPS" moment; Duolingo first lesson before sign-up |
| 3 | **Frequency** | Will it be used daily, or run constantly in the background? | ×3 | Raycast/Everything daily habit; f.lux always on |
| 4 | **Speed advantage** | Can it be noticeably faster than the alternative (<100 ms responses)? | ×2 | Superhuman, Everything, Notion's speed complaints |
| 5 | **Trust fit** | Can it work local-first, without an account, with minimal permissions? | ×2 | Obsidian, NVIDIA App optional login, Bartender 7 permissions |
| 6 | **Habit hook** | Is there a natural streak, score, or "issues to clear" loop? | ×2 | Duolingo streak + freeze, Watchtower, Todoist Karma |
| 7 | **Share hook** | Does it produce something people want to show (clip, card, setup, recap)? | ×2 | Medal links, Wrapped, Rainmeter setups |
| 8 | **Community content potential** | Could users make and share presets/skins/plugins? | ×2 | Wallpaper Engine Workshop, Rainmeter `.rmskin`, Raycast Store |
| 9 | **Clear paid line** | Is there an obvious Pro line (limits, cloud, cosmetics, convenience) that doesn't cripple free? | ×2 | Raycast 3-month clipboard, Obsidian Sync, Nitro cosmetics |
| 10 | **Solo-buildable v1** | Can v1 ship in ≤6 weeks with mostly S/M features? | ×2 | see section C effort totals |

Max = 3 × (4+4+3+2+2+2+2+2+2+2) = 3 × 25 = **75**. Add section B (max 25) for **100**.

## B. Market and channel (max 25)

| # | Criterion | Question | Weight |
|---|---|---|---|
| 11 | **Channel** | Is there a store or community where buyers already browse (Steam, Microsoft Store, Setapp, a subreddit, Decky store)? | ×3 |
| 12 | **Competitor gap** | Is the leader paywalling, bloated, slow or disliked on something you can make free/better? (Clipchamp's free captions vs CapCut) | ×3 |
| 13 | **Platform risk** | Low risk of the OS/GPU vendor shipping it for free next year? (score 3 = low risk) | ×2 |

Max = 3 × 8 = 24, plus **1 point** if you personally use the app daily (founder-fit) → 25.

---

## C. Feature map (pick from the bank)

For each layer, list the bank features you'd use and their effort. Aim for v1 ≈ 4–6 S features + 1–2 M features.

| Layer | Bank section | Pick 2–5 | Effort sum |
|---|---|---|---|
| Must-haves | 1 Speed and control, 7 Trust | e.g. global hotkey (S), tray quick actions (S), pause in fullscreen (S), clean uninstall (S), setup diagnostics (S–M) | |
| Personalisation | 2 Personalisation | e.g. profiles (M), per-app rules (M), themes (S–M) | |
| Habit | 3 Habit and progress | e.g. savings counter (S), achievements (M) | |
| Share | 4 Social and sharing | e.g. share codes (S), share cards (S) | |
| Community (v2+) | 5 Community and content | e.g. JSON import/export (S) → gallery (L) | |
| Onboarding | 6 Onboarding | e.g. health check, hotkey test, land in real work | |
| Delight | 9 Delight and polish | e.g. mode toast (S), undo toast (S) | |
| Money | 10 Monetisation | choose one model | |

Use the **starter pack** for the app type in [[Feature Ideas Bank]] as the default answer.

---

## D. Red flags

| Red flag | Severity | Why (teardown evidence) |
|---|---|---|
| Needs code injection into games or touches anti-cheat-protected processes | **Kill** (or redesign as external overlay) | Bans destroy trust — see [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| Core value only exists with a server you can't afford to run | **Kill for v1** | Sync done badly is worse than none (Obsidian's sync is a paid product for a reason) |
| Value can't be shown without a long setup | High | Lossless Scaling's "does nothing" reviews |
| Claims you can't prove ("boosts FPS 30%") | High | See [[Performance Tweaks - Real vs Placebo]] |
| Must collect sensitive data to work | High for a security brand | Local-only checks are the expected standard (1Password Watchtower) |
| OS or GPU vendor already ships it free and well | High | NVIDIA App, Game Bar, PowerToys cover a lot |
| Only monetisable by ads in a game-adjacent tool | Medium | Medal's ad + resource-use complaints |
| Requires community content to be useful on day one | Medium | Workshops take years; seed it yourself |
| Monetisation would require taking something free away later | Medium | Strava, CapCut, Duolingo backlash |
| Variable cost per user (AI, cloud transcoding) with a flat price | High | AI apps all moved to usage pools/credits (Cursor, Claude, Copilot — see [[AI App Teardowns]]) |
| Depends on a vendor/platform API that can change without notice | Medium | Decky's UI injection, Cursor plan churn, Game Bar SDK age |
| Needs a kernel driver or service with broad access | High for trust | Vendor-suite security and bloat complaints ([[Peripheral and Hardware Suite Teardowns]]) |
| Requires an account for a local feature | Medium | GeForce Experience login wall vs NVIDIA App optional login |

---

## E. Verdict bands

| Total (A+B) | Verdict |
|---|---|
| **75–100** | Build it. Ship v1 in ≤6 weeks with the starter pack. |
| **55–74** | Promising — reshape the weakest two criteria first (usually time-to-wow or the paid line). |
| **35–54** | Side project or feature of another app, not a product. |
| **< 35** | Drop, or keep as a learning exercise. |

Any **Kill** red flag overrides the score.

---

## F. Worked example — "moderation + economy Discord bot"

(Build guide: [[Discord Bots Build Guide]]; template: [[Template - Discord Bot]].)

| # | Criterion | Score (0–3) | × | Points | Note |
|---|---|---|---|---|---|
| 1 | One painful job | 2 | 4 | 8 | Mods of busy servers clear spam, raids and scam links by hand every week |
| 2 | Time to wow | 3 | 4 | 12 | Invite, run `/setup`, watch the first scam link get deleted within minutes |
| 3 | Frequency | 3 | 3 | 9 | Runs constantly in the background |
| 4 | Speed | 2 | 2 | 4 | Must act before members see the message |
| 5 | Trust fit | 2 | 2 | 4 | Needs real permissions; a minimal-permission invite and a public privacy page help |
| 6 | Habit hook | 2 | 2 | 4 | Economy side: daily `/claim` streak for members |
| 7 | Share hook | 3 | 2 | 6 | Every member of every server sees the bot work — the output *is* the share |
| 8 | Community content | 2 | 2 | 4 | Shareable rule and command templates |
| 9 | Clear paid line | 2 | 2 | 4 | Per-server premium: custom branding, higher limits, extra log channels |
| 10 | Solo-buildable | 3 | 2 | 6 | Mostly S/M on discord.js or discord.py |
| 11 | Channel | 3 | 3 | 9 | Discord App Directory, bot lists, server-owner communities |
| 12 | Competitor gap | 2 | 3 | 6 | Big incumbents exist (MEE6, Dyno, Carl-bot) and paywalled features draw complaints (gk) |
| 13 | Platform risk | 1 | 2 | 2 | Discord's built-in AutoMod keeps growing |
| + | Founder uses it daily | — | — | 1 | |
| | **Total** | | | **79** | **Build it** — but differentiate from AutoMod (economy, templates, clear audit trail) |

Feature map: slash-command setup wizard (S), per-server config (M), action log channel (S), undo for automatic actions (S), health check of the bot's permissions (S–M), shareable templates (S), daily streak (S). Money: per-server premium subscription, with the core moderation free.

---

## G. Worked example 2 — "habit-tracker mobile app (Expo)"

(Design: [[Habit and Streak Design]]; build: [[Mobile App Build Walkthrough with Expo]]; market: [[Consumer and Cool App Teardowns]].)

| # | Criterion | Score | × | Points | Note |
|---|---|---|---|---|---|
| 1 | One painful job | 2 | 4 | 8 | People want to keep habits but drop them after a few weeks |
| 2 | Time to wow | 2 | 4 | 8 | First check-in on day one; the payoff only shows after a week |
| 3 | Frequency | 3 | 3 | 9 | Used daily |
| 4 | Speed | 1 | 2 | 2 | Competitors are already quick to check in |
| 5 | Trust fit | 3 | 2 | 6 | Local-first, no account needed |
| 6 | Habit hook | 3 | 2 | 6 | The streak *is* the product |
| 7 | Share hook | 2 | 2 | 4 | Streak and milestone cards |
| 8 | Community content | 0 | 2 | 0 | — |
| 9 | Clear paid line | 2 | 2 | 4 | Unlimited habits, widgets, sync |
| 10 | Solo-buildable | 2 | 2 | 4 | Widgets, notifications and sync add M/L work |
| 11 | Channel | 1 | 3 | 3 | App stores are crowded; search ranking is hard |
| 12 | Competitor gap | 1 | 3 | 3 | Many loved trackers already exist (Streaks, Loop, Habitica) |
| 13 | Platform risk | 2 | 2 | 4 | OS vendors track fitness, not general habits |
| + | Founder uses it daily | — | — | 1 | |
| | **Total** | | | **62** → **65** with a niche angle such as a no-guilt tracker for shift workers (gap 1→2 = +3) | **Reshape** — pick a niche the big trackers serve badly |

## H. Worked example 3 — "AI clip-maker for Roblox creators"

| # | Criterion | Score | × | Points | Note |
|---|---|---|---|---|---|
| 1 | One painful job | 2 | 4 | 8 | Cutting long recordings into shorts is tedious |
| 2 | Time to wow | 2 | 4 | 8 | First clips in minutes, if processing is fast |
| 3 | Frequency | 1 | 3 | 3 | Weekly at best |
| 4 | Speed | 1 | 2 | 2 | Cloud processing waits |
| 5 | Trust fit | 1 | 2 | 2 | Uploads video to a server |
| 6 | Habit hook | 1 | 2 | 2 | Weak |
| 7 | Share hook | 3 | 2 | 6 | Output *is* shareable |
| 8 | Community content | 1 | 2 | 2 | Templates |
| 9 | Clear paid line | 2 | 2 | 4 | Minutes processed |
| 10 | Solo-buildable | 0 | 2 | 0 | Video AI pipeline is L+ with real running costs |
| 11 | Channel | 1 | 3 | 3 | Creator Discords |
| 12 | Competitor gap | 1 | 3 | 3 | Opus Clip and others exist ([[Creator and Streaming Tool Teardowns]]) |
| 13 | Platform risk | 1 | 2 | 2 | Roblox/YouTube could ship it |
| | **Total** | | | **45** (plus a High "variable cost" red flag unless you offer BYOK) | **Side project** — or shrink to an OBS plugin that marks highlights locally |

---

## I. Scoring anchors — what 0, 1, 2 and 3 look like (new)

Scores drift when "2" means different things on different days. Use these anchors.

| # | Criterion | 0 | 1 | 2 | 3 |
|---|---|---|---|---|---|
| 1 | One painful job | Nice-to-have, no one complains today | Annoyance a few times a month | Weekly pain people post about (forum threads, Reddit asks) | Daily pain with people already paying or hacking scripts to fix it |
| 2 | Time to wow | Needs hours of setup or data | 30+ minutes | 5–30 minutes | Under 5 minutes, visible without explanation |
| 3 | Frequency | Once a year | Monthly | Weekly | Daily or always-on |
| 4 | Speed advantage | Slower than the alternative | Same speed | Noticeably faster (2×) | An order of magnitude faster, or instant (<100 ms) |
| 5 | Trust fit | Needs account, cloud and broad permissions | Account needed for core | Optional account; some permissions | Local-only, no account, no admin, no driver |
| 6 | Habit hook | None | Forced (artificial streak) | Natural score or list to clear | Built-in daily loop users already have |
| 7 | Share hook | Nothing to show, or private data | Shareable only with effort | Exportable artefact (code, card) | The output *is* the share (clip, recap) |
| 8 | Community content | None possible | Settings could be shared | Presets/themes worth sharing | A creator economy is plausible (skins, plugins, workshop) |
| 9 | Clear paid line | Only ads or taking free away | Vague "Pro" | Clear limit or cloud line | A paid line users ask for (sync, more slots) |
| 10 | Solo-buildable v1 | Needs a team or L+ infra | 3+ L features | 1–2 L features | All S/M; ≤6 weeks |
| 11 | Channel | No place buyers browse | Generic web/SEO only | One community or store | A store where your category sells (Steam utility tag, Decky store) |
| 12 | Competitor gap | Leader is free and loved | Leader is fine | Leader is paywalled, bloated or slow | Leader is disliked *and* you fix exactly that |
| 13 | Platform risk | OS/vendor ships it now | Vendor version exists but weak | Vendor unlikely within 2 years | Vendor structurally won't (cross-vendor, niche) |

**Calibration trick:** score a known success first (e.g. Lossless Scaling scores ~3 on 1, 2, 3 and 11) and a known flop, then your idea. If your idea outscores Lossless Scaling, you were generous.

## J. Comparing ideas side by side (new)

When choosing between two or three ideas, put them in one table and read the **difference per criterion**, not the totals.

| Criterion | Discord bot | Habit tracker | AI clip-maker | Read |
|---|---|---|---|---|
| Time to wow (×4) | 12 | 8 | 8 | Bot wins first impression |
| Habit hook (×2) | 4 | 6 | 2 | Tracker wins the daily loop |
| Solo-buildable (×2) | 6 | 4 | 0 | Bot ships first |
| Channel (×3) | 9 | 3 | 3 | Only the bot has a directory where users browse |
| Platform risk (×2) | 2 | 4 | 2 | Tracker is least exposed |
| **Total** | **79** | **62–65** | **45** | Ship the bot first, reshape the tracker |

**Sequencing rule:** build the idea with the best *time to wow × channel* first — it earns reviews and cash — then the one with the biggest *painful job* if it needs longer engineering.

---

## K. Reading the criteria for each product type (new, 2026-12-01)

The 13 criteria were written with desktop tools in mind. For other products, keep the weights and swap the *meaning* as below.

| Criterion | Roblox game | Discord bot | Mobile consumer app | Browser extension | CLI / developer tool | Security tool |
|---|---|---|---|---|---|---|
| 1 One painful job | one fun core verb players repeat (collect, steal, dress, survive) | one admin job (tickets, roles, logs) or one member ritual (daily, spawns) | one daily need (track, learn, plan) | one browser annoyance (tabs, forms, reading) | one repeated terminal chore | one risk users feel (lost codes, leaked passwords) |
| 2 Time to wow | fun within **60 s** of spawning, no tutorial wall | `/setup` working in **under 3 minutes** | value before sign-up, under 2 minutes | effect visible on the current tab right after install | `npx`/`pipx` one-liner shows a result | first secured item in under 5 minutes |
| 3 Frequency | daily sessions; timers that bring players back | used in the server every day | daily | every browsing session | every working day | constant background, or weekly check |
| 4 Speed | low-latency actions; instant UI | reply under 1 s; defer for slow work | interactions under 100 ms | no slowdown of page loads | starts in under 300 ms | unlock and autofill instantly |
| 5 Trust fit | fair monetisation, odds shown, no scams in trading | minimal permissions, action log | local-first, optional account | **minimal permissions** with a reason each | no telemetry by default, no sudo | local-only, audited crypto, recovery kit |
| 6 Habit hook | dailies, streaks, offline progress | daily `/claim`, levels | streak + freeze | passive (it just runs) | none needed if it saves time daily | security score to clear |
| 7 Share hook | rare drops, TikTok-able moments | screenshots of funny replies, rank cards | milestone/recap cards | share links | README badges, copyable configs | none with secrets; "all backed up" card at most |
| 8 Community content | UGC builds, trading, codes from creators | config templates, custom commands | templates, routines | rule lists, themes | plugins | import formats |
| 9 Paid line | passes, dev products, cosmetics (see [[Pricing Robux Products and DevEx Maths]]) | premium per server ([[Discord Bot Monetisation and Growth]]) | subscription for sync/insights | pro features, team plan | team/cloud features | family/team plans, cloud |
| 10 Solo-buildable | 4–6 weeks with ready systems | 2–4 weeks | 4–8 weeks | 1–3 weeks | 1–3 weeks | 6–12 weeks (crypto review) |
| 11 Channel | Discover/algorithm, TikTok, YouTubers ([[Discovery and the Algorithm]]) | bot directories, word of mouth between admins | app stores, TikTok | Chrome Web Store / Firefox Add-ons search | GitHub, Hacker News, package registry | app stores, privacy communities |
| 12 Competitor gap | trend twist on a proven genre ([[Making a Roblox Trend Game Fast]]) | incumbent paywalled basics or is slow | incumbent nags or paywalls | incumbent sold out / added tracking | incumbent slow or abandoned | incumbent breached or raised prices |
| 13 Platform risk | Roblox policy and algorithm changes ([[Roblox Platform Changes and Roadmap 2025-2027]]) | Discord API/policy changes, verification at 75+ servers (gk) | store policy, OS features | manifest/API changes, store review | language/tooling churn | OS password managers improving |

## L. Worked example 4 — "garden-growing Roblox simulator with a weather twist"

Idea: *For Roblox players who like idle collecting, a garden game where crops grow in real time and rare weather mutates them, in 60 seconds from spawning.*

| # | Criterion | Score | × | Points | Note |
|---|---|---|---|---|---|
| 1 | One painful job (core verb) | 2 | 4 | 8 | proven verb (plant/harvest), but very crowded since 2025 |
| 2 | Time to wow | 3 | 4 | 12 | free seeds on spawn, first harvest in 30 s |
| 3 | Frequency | 3 | 3 | 9 | offline growth brings players back |
| 4 | Speed | 2 | 2 | 4 | standard |
| 5 | Trust fit | 2 | 2 | 4 | odds shown; trading deferred |
| 6 | Habit hook | 3 | 2 | 6 | timers + dailies |
| 7 | Share hook | 2 | 2 | 4 | rare mutations are clip-worthy |
| 8 | Community content | 1 | 2 | 2 | trading later |
| 9 | Paid line | 2 | 2 | 4 | passes and cosmetics; avoid timer-skip dependence |
| 10 | Solo-buildable | 2 | 2 | 4 | systems exist; content load is the work |
| 11 | Channel | 2 | 3 | 6 | algorithm + TikTok, but needs strong thumbnails and early retention |
| 12 | Competitor gap | 1 | 3 | 3 | the genre leader is huge; the twist must be visibly different |
| 13 | Platform risk | 2 | 2 | 4 | policy risk on paid randomness |
| | Founder-fit | 1 | | 1 | |
| | **Total** | | | **71** | **Reshape** — the twist (criterion 12) is weak |

**Reshape:** make the twist a *different core verb*, not a reskin — e.g. players breed plants with each other (social) or defend gardens from night pests (tension). Re-score 12 → 2 (+3) and 7 → 3 (+2) → **76, build**, if a 2-week prototype hits day-1 retention targets ([[Engagement Metrics and Benchmarks]]).

## M. Worked example 5 — "privacy-first tab-saver browser extension"

| # | Criterion | Score | × | Points | Note |
|---|---|---|---|---|---|
| 1 | One painful job | 2 | 4 | 8 | too many tabs is weekly pain |
| 2 | Time to wow | 3 | 4 | 12 | one click saves and closes all tabs |
| 3 | Frequency | 2 | 3 | 6 | several times a week |
| 4 | Speed | 3 | 2 | 6 | instant, local |
| 5 | Trust fit | 3 | 2 | 6 | no account, `tabs` + `storage` permissions only |
| 6 | Habit hook | 1 | 2 | 2 | none natural |
| 7 | Share hook | 2 | 2 | 4 | share a session as a link list |
| 8 | Community content | 0 | 2 | 0 | — |
| 9 | Paid line | 1 | 2 | 2 | sync is the only obvious line |
| 10 | Solo-buildable | 3 | 2 | 6 | 2 weeks |
| 11 | Channel | 2 | 3 | 6 | store search for "tab manager" |
| 12 | Competitor gap | 2 | 3 | 6 | users distrust extensions that changed owners or added tracking (gk) |
| 13 | Platform risk | 1 | 2 | 2 | browsers keep adding tab groups and saving |
| | **Total** | | | **66** | **Reshape** — weak paid line and platform risk |

**Reshape:** sell to teams ("share a research session") or bundle with a reading list; or accept it as a free trust-builder that leads to a paid product.

## N. Score calculator (copy into any project)

Run with Python 3 on 2026-12-01 (the sample scores print `30/100 -> drop; biggest gains available: competitor_gap, channel, trust`).

```python
# idea_score.py — usage: python idea_score.py  (edit SCORES below)
WEIGHTS = {
    "painful_job": 4, "time_to_wow": 4, "frequency": 3, "speed": 2, "trust": 2,
    "habit": 2, "share": 2, "community": 2, "paid_line": 2, "solo_buildable": 2,
    "channel": 3, "competitor_gap": 3, "platform_risk": 2,
}
SCORES = {k: 0 for k in WEIGHTS}           # fill 0-3 for each
SCORES.update(painful_job=2, time_to_wow=3, frequency=3)
FOUNDER_FIT = 1                              # 0 or 1
KILL_FLAGS = []                              # e.g. ["needs game injection"]

def evaluate(scores, founder_fit=0, kill_flags=()):
    assert all(0 <= v <= 3 for v in scores.values()), "scores must be 0-3"
    total = sum(scores[k] * w for k, w in WEIGHTS.items()) + founder_fit
    lost = sorted(((3 - scores[k]) * w, k) for k, w in WEIGHTS.items())[::-1]
    band = ("build" if total >= 75 else "reshape" if total >= 55
            else "side project" if total >= 35 else "drop")
    if kill_flags:
        band = f"KILL ({', '.join(kill_flags)}) - overrides {band}"
    return total, band, [k for _, k in lost[:3]]

total, band, fix_first = evaluate(SCORES, FOUNDER_FIT, KILL_FLAGS)
print(f"{total}/100 -> {band}; biggest gains available: {', '.join(fix_first)}")
```

"Biggest gains available" lists the criteria where the most weighted points are missing — usually the right ones to reshape first.

## O. Will it feel premium and stay sticky? (second pass after scoring)

A high score says the idea can work; this pass says whether the *product* will be loved. Answer yes/no; three or more "no" answers mean plan more polish before launch.

| Question | Where to fix it |
|---|---|
| Is there **one moment** in the first session worth screenshotting? | [[Delight and Polish Details]] §7 and §14 |
| Does every press answer within 100 ms, and are all empty/error states designed? | [[Delight and Polish Details]] §10, [[Component State Matrix]] |
| Is there a **reason to come back tomorrow** that isn't a nag (timer, daily, streak with freeze, new content)? | [[Feature Ideas Bank]] §3 and §14 |
| Is there **something to show others** (card, clip, rare item, config)? | [[Feature Ideas Bank]] §4 |
| Does the look match a premium reference for this product type? | [[Sleek SaaS and Web App UI References]], [[Sleek Mobile App UI References]], [[Sleek Desktop App UI References]], [[Sleek Game and Roblox UI References]], [[Sleek Landing Page and Marketing Site References]] |
| Is the paid line something users would ask for, not a removed annoyance? | [[Paywalls and Upgrade Prompts in Desktop Apps]], [[Dark Patterns and Ethical Monetization]] |

## P. What a good evaluation looks like (quality bar)

- [ ] The idea is one sentence in the "For ___, ___ does ___ in ___" form.
- [ ] Every row has a one-line **evidence** note (a teardown, a forum thread, a competitor review) — not "feels right".
- [ ] Criteria 1, 2 and 12 were checked by someone other than the idea's author, or against a calibration app (section I).
- [ ] Red flags were checked row by row; any kill flag is stated first.
- [ ] The feature map names real [[Feature Ideas Bank]] rows with effort letters and fits v1 (4–6 S + 1–2 M).
- [ ] The verdict names the **two criteria to reshape** and the cheapest test that would change the score (a prototype, a landing page, 10 user conversations).

## Q. Common AI mistakes when scoring ideas

| Mistake | Fix |
|---|---|
| Giving every criterion 2 ("solid") | use the anchors in section I; force at least two criteria to 0 or 1 if they are honestly weak |
| Treating a popular genre as a painful job | popularity means demand *and* competition; score criterion 12 honestly |
| Counting v2 features in the v1 score | score what ships in v1; list v2 hooks separately |
| Ignoring per-user costs (AI, storage, bandwidth) | add the "variable cost" red flag and a usage-based paid line |
| Copying a hit's scale as evidence ("Grow a Garden hit 21M players") | outliers prove the genre can work, not that a clone will |
| Skipping platform rules (Roblox odds, Discord verification, store policies) | check the platform notes before scoring trust and platform risk |
| Writing a verdict without a next test | every verdict ends with the cheapest experiment that could change it |

## Blank template (copy into a new note)

```
Idea: For ___, ___ does ___ in ___.
A1 One painful job      _ ×4 = __
A2 Time to wow          _ ×4 = __
A3 Frequency            _ ×3 = __
A4 Speed advantage      _ ×2 = __
A5 Trust fit            _ ×2 = __
A6 Habit hook           _ ×2 = __
A7 Share hook           _ ×2 = __
A8 Community content    _ ×2 = __
A9 Clear paid line      _ ×2 = __
A10 Solo-buildable      _ ×2 = __
B11 Channel             _ ×3 = __
B12 Competitor gap      _ ×3 = __
B13 Platform risk       _ ×2 = __
Founder-fit (0/1)            = __
TOTAL                        = __ / 100
Red flags: ___
Feature map (bank): ___
Money model: ___
Verdict: ___
```

## Key takeaways

- The two heaviest criteria are **one painful job** and **time to wow** — they decide whether reviews say "magic" or "does nothing".
- **Trust fit** and **platform risk** matter more for Windows gaming/security tools than for consumer apps.
- Map every idea to the bank's **starter pack** before writing code; if v1 needs L features, reshape it.
- Kill or redesign anything that needs game injection or an unaffordable server.
- Ideas with **variable per-user cost** need a usage-based paid line from day one.

## Worked example

### Steal-and-adapt: raising the habit tracker from 65 towards the "build" band with 3 teardown hooks

The habit tracker (example G, with its niche angle) scored 65. Its weakest criteria were **speed (1)**, **channel (1)**, **community content (0)** and **solo-buildable (2)**. Three hooks from the teardowns plus a channel move, each with the spec that justifies a higher score:

| Hook (source) | Spec | Criterion change | Points |
|---|---|---|---|
| **Everything/Raycast "instant action"** ([[Productivity and Launcher Teardowns]]) | Home-screen and lock-screen widget with one tap per habit; check-in writes to local SQLite and animates in <100 ms; no app launch needed; long-press offers *Skip today (uses a freeze)* | Speed 1 → 2 | +2 |
| **Duolingo-style milestone card** ([[Consumer and Cool App Teardowns]]) | 7/30/100-day card renders the streak count and a calm illustration only — habit names hidden unless the user ticks *Show habit*; 1080×1920 PNG export for stories | Share 2 → 3 | +2 |
| **Ship v1 narrow, no sync** ([[Feature Ideas Bank]] starter pack) | v1 = local-only habits, widget, reminders, two earned freezes, CSV export; cloud sync and social deferred to v2 | Solo-buildable 2 → 3 | +2 |
| **Go where the niche already gathers** | Launch inside one community that matches the niche (a shift-worker forum or subreddit) and target its exact search phrase in the store listing | Channel 1 → 2 | +3 |

**Re-score:** 65 + 2 + 2 + 2 + 3 = **74** — one point under "build". Shareable habit templates ("night-shift recovery pack") would take community content 0 → 1 (+2) and push the total to **76**. Honest result: build only if a short validation round confirms the niche is real; otherwise this stays a crowded-category side project. See [[Habit and Streak Design]] and [[Validating App Ideas]].

## Pitfalls
- **Scoring your own idea generously.** Have someone else score criteria 1, 2 and 12, or score two rival ideas side by side.
- **Treating the score as a forecast.** The weights are judgement, not a validated model; use it to compare.
- **Ignoring platform risk** because the vendor's version is worse today.
- **Counting community content on day one.** Workshops take years; score 8 for v2, not v1.
- **Skipping the red-flag table** — a kill flag beats a high score.
- **Re-scoring after building to justify sunk cost.** Score before, then validate with users ([[Validating App Ideas]]).
- **Adding features to raise the score** — a hook only counts if the spec is concrete and fits v1; otherwise score it for v2.

## FAQ

**Is a score of 70 good enough to start?** It's "reshape": fix the weakest two criteria on paper first, then start. Most ideas move 5–10 points with a narrower v1 and a clearer channel.

**Which criterion should I fix first?** Time to wow, then channel. They are cheap to improve (demo scene, store listing) and decide early reviews.

**How do I score platform risk honestly?** Check what NVIDIA App, Game Bar, PowerToys, Windows Settings and Steam shipped in the last 12 months, and whether your idea is on their roadmap. Cross-vendor or niche ideas score higher.

**Can a Roblox game be scored with this?** Yes — use the Roblox column in section K and worked example 4. In short: swap "clear paid line" for game passes/dev products and "channel" for Discover placement. Use [[Roblox Audience and Virality]] and [[Core Loops, Progression and Rewards]] alongside.

**What if two ideas tie?** Pick the one you would use daily (founder-fit) and the one with the shorter v1; then validate both with a landing page ([[Validating App Ideas]]).

**Should an AI assistant score ideas for me?** It can fill a first draft from the teardowns, but have it cite the evidence per row and re-check criteria 1, 2 and 12 yourself. See [[Working with AI Coding Assistants]].

**How often should I re-score?** Before building, after the first 20 user conversations, and before any big pivot — never after building to justify it.

**How do I score a Discord bot's channel?** Bot directories and admin word of mouth count as a real channel (score 2); a bot that spreads through config templates or server-to-server shares can score 3. See [[Discord Bot Monetisation and Growth]].

**Does a viral hit in the same genre raise my score?** It proves demand (criterion 1) but usually lowers the competitor-gap score (criterion 12). Score both honestly.

**What if the score is high but section O fails?** Build it, but budget a polish week before launch; premium feel decides reviews more than the feature list does.

## Unverified / changes fast
- Section K timings (60 s for Roblox, 3 minutes for bot setup) are recommendations, not measured; Discord's verification threshold (75+ servers) is general knowledge — check Discord's developer docs.
- Worked-example scores are judgement calls (2026-11-30); competitor facts in them come from the linked teardowns and change with prices and releases.
- Scoring anchors (section I) and the re-score in the worked example are judgement, not measured.

## Real-world references
- [[Indie Desktop App Case Studies]] — real solo products to calibrate the scorecard against.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how big the engineering is behind a "simple" idea.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — evidence for the trust-fit and red-flag rows when the idea is a security app.
- [[Reading List - Books for App and Game Developers]] — *The Mom Test* and similar validation reading.
- Steam refunds (2-hour window behind "time to wow"): https://store.steampowered.com/steam_refunds/
- First Round Review on Superhuman's PMF engine: https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/

## Sources

Scoring is derived from the teardown notes and their sources: [[Productivity and Launcher Teardowns]], [[Gaming and Social App Teardowns]], [[Consumer and Cool App Teardowns]], [[Paid Utility Teardowns]], [[Gaming Companion and Creator Economy Teardowns]], [[AI App Teardowns]], [[Peripheral and Hardware Suite Teardowns]], [[Creator and Streaming Tool Teardowns]]. Key external data points:

- https://store.steampowered.com/steam_refunds/
- https://store.steampowered.com/app/993090/Lossless_Scaling/
- https://store.steampowered.com/app/431960/Wallpaper_Engine/
- https://nvidia.com/en-us/geforce/news/nvidia-app-download-and-features
- https://www.raycast.com/pricing
- https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/
- https://cursor.com/help/account-and-billing/pricing — usage pools (checked 2026-11-27)
## Related
- [[App Teardowns MOC]] · [[Feature Ideas Bank]] · [[Paywalls and Upgrade Prompts in Desktop Apps]]
- [[Validating App Ideas]] · [[Finding App Ideas]] · [[MVP Scoping and Estimation]] · [[Prioritisation Frameworks]]
- [[What to Build - Small Dev Takeaways]] · [[Launch Plan Template]] · [[Marketing a PC Utility]]
- [[Discord Bots Build Guide]] · [[Habit and Streak Design]] · [[Mobile App Build Walkthrough with Expo]]
- [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Making a Roblox Trend Game Fast]] · [[Discovery and the Algorithm]] · [[Delight and Polish Details]]
