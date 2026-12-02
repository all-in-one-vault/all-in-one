---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, ideas]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "Where a solo builder finds app and game ideas worth testing (own friction, pain-point mining, boring niches, platform add-ons), with copyable friction-log, mining and idea-card templates and a capture system."
use-when: ["looking for the next app or game to build", "turning an annoyance into a product idea", "mining Reddit, reviews or Discord for real pain points", "setting up an idea inbox so ideas stop getting lost", "deciding which raw idea deserves a validation test"]
level: beginner
---

# Finding App Ideas

> [!summary] TL;DR
> - The three reliable sources for a one-person product are **your own friction**, **other people's public complaints**, and **boring, specific niches**. The best ideas sit where two overlap.
> - Mine **complaints, workarounds and "is there an app that…" posts**, not opinions. 2–3 star reviews of competitors are the richest seam.
> - Platform add-ons (Obsidian, Stream Deck, Raycast, Roblox tools, browser extensions) give you a ready audience and a small scope.
> - Capture without judging in one `Idea Inbox`; judge monthly with [[App Idea Evaluator]], then test the winner with [[Validating App Ideas]].
> - Red flags: needs a network effect, you can't say where the users hang out, the only evidence is that *you* think it's cool.

## Use this note when
- You have no current project, or you are about to pick the next one.
- Something keeps annoying you and you wonder if it is a product.
- You want a repeatable way to find pain points instead of waiting for inspiration.

Read something else if: you already have an idea and want to test it → [[Validating App Ideas]]; you want to score several ideas → [[App Idea Evaluator]]; you want features to borrow from popular apps → [[Feature Ideas Bank]]; you want to know what small devs should build in games → [[What to Build - Small Dev Takeaways]].

## The three reliable sources

| Source | Why it works for a solo dev | Main risk |
|---|---|---|
| **Scratch your own itch** | You are user #1, so you test every day for free and know when it is "good enough" | The market may be just you |
| **Pain-point mining** (Reddit, forums, reviews, Discord) | Real people describing real problems in their own words | Loud complainers are not always payers |
| **"Boring" niches** | Little competition from VC-funded teams; buyers care about reliability, not hype | Smaller ceiling, slower word of mouth |

A fourth source deserves its own line if you build utilities, bots, browser extensions or Roblox games:

| **Platform add-ons** (plugins, extensions, companion tools) | The platform brings the users, the distribution and often the payments | The platform can change rules or APIs under you |

The best ideas usually sit where two of these overlap: something that annoys you *and* that strangers already complain about.

## 1. Scratch your own itch

Keep a running **friction log** for two weeks. Each time something on your PC, phone, or in a game annoys you, write one line.

```markdown
## Friction log
- 2026-11-27 — Windows switched my audio output back to the speakers after a headset call (3rd time this week)
- 2026-11-28 — Copied the same 4 folders to a USB stick by hand again
- 2026-11-29 — Couldn't find which save file belongs to which game
- 2026-11-30 — Typed the same Roblox admin command list into a doc for the 5th time
- 2026-12-01 — Lost track of 40 open tabs again; no way to park them by project
```

At the end, look for lines that repeat. Repeated friction = a habit you'd change = something you'd actually use.

**Turning an itch into a product question:**
- Who else has this exact setup or hobby? (Streamers on one headset brand, students on one LMS, modders of one game.)
- What do they use now? A script, a spreadsheet, a paid app they hate, nothing?
- Would *you* have paid a small one-off price (say $5–$20, £5–£20 or €5–€20) for it last month? Be honest.
- Could you describe it in one sentence a stranger understands? ("Sends each app's sound to the right device.")

**Worked example — a Discord moderation bot.** The friction "I delete the same scam-link spam by hand in my game's Discord every morning" repeats daily. Others have it too: small-server moderators ask for lightweight auto-moderation in Discord help channels and bot-list reviews. That itch is the shape of a bot from [[Discord Bots Build Guide]]. The overlap is: own friction + public complaints + a boring, specific niche (one job, for small servers).

## 2. Pain-point mining

You are looking for **complaints, workarounds and requests**, not opinions about ideas.

### Where to look
- **Subreddits for the audience, not for developers.** r/pcgaming, a specific game's subreddit, r/students, hobby subs. Search for phrases like "is there an app that", "I wish", "how do you guys", "alternative to", "so annoying".
- **App store and Steam reviews of competitors.** 2–3 star reviews are gold: people who wanted the product to work and explain what is missing. See [[App User Preferences and Reviews]] for patterns.
- **GitHub issues** on popular open-source tools: long-open feature requests with many thumbs-up reactions. Sort issues by reactions.
- **Discord help channels** of games or tools you use: the same question asked every week is a product.
- **Forum threads with workarounds**: someone posting a 12-step manual process is describing an app.
- **Plugin and extension stores** (Obsidian community plugins, Chrome Web Store, Stream Deck marketplace, Roblox Creator Store): look for popular but abandoned items ("last updated 2 years ago", many open issues). An abandoned tool with users is a validated idea waiting for a maintainer.
- **YouTube comments under tutorials**: "this didn't work for me because…" is a bug list for a product that doesn't exist yet.

### Search phrases that surface pain

| Phrase | What it finds |
|---|---|
| `"is there an app that"` + topic | Unmet needs |
| `"alternative to"` + competitor | Unhappy users of an existing product |
| `"I wish"` / `"why can't"` + tool name | Missing features |
| `"workaround"` / `"script"` + task | People already investing effort |
| `"stopped working"` / `"abandoned"` + plugin | Orphaned markets |
| `"how do you guys"` + chore | Repeated manual processes |

### A mining template (copy per session)

```markdown
## Mining session — <date> — <source>
Time box: 45 min
| Quote (paraphrase) | Link | Pain (1–5) | Workaround today | Would pay? (signal) |
|---|---|---|---|---|
|  |  |  |  |  |

Patterns seen 3+ times:
-
People I could ask for a 15-min chat:
-
```

Signals that the pain is real:
- People describe **what they already tried** (money or time spent).
- The same complaint appears in **different places** from different people.
- Someone has built a **messy workaround** (script, spreadsheet, macro).
- People ask "**is there anything that**…" and the replies are weak.
- Threads are **recent** (this year) and keep reappearing.

Signals that it is noise:
- One angry person, many posts.
- Complaints about price only (they want it free, not better).
- The requested fix is already in the product and they didn't find it (that's an onboarding idea, not a product).

## 3. "Boring" niches

Boring here means: unglamorous, specific, and used by people who need it to just work.

Examples of the *shape* (not validated ideas):
- A tool for one file format, one game's mod format, or one device family.
- A tracker for a hobby with structured data (climbing grades, plant watering, model kits, card collections).
- A desktop utility that removes a repeated chore (renaming, backups, audio switching, hotkeys).
- An add-on for a platform people already pay for (an Obsidian plugin, a Roblox tool, a Stream Deck plugin).

Why boring is good for a solo dev:
- Competitors are often old, ugly or abandoned, so a clean modern version wins on its own.
- Buyers are easier to find (they gather in one subreddit, forum or Discord).
- The scope is naturally small, so you can actually finish ([[Finishing, Shipping and Killing Projects]]).

## 4. Other idea generators

| Method | How | Example |
|---|---|---|
| **Unbundle a big app** | Take one feature a bloated app does badly and make it the whole product | One part of a sound settings panel (per-app output), done well, in the tray |
| **Rebundle** | Combine 3 tools people use together into one | Habit tracker + workout log + rest timer in one mobile app |
| **Port to a new platform** | Popular on one OS/platform, missing on another | A macOS utility with no good Windows equivalent |
| **New capability** | A new API, model or platform feature makes something possible | On-device AI, passkeys, a new Roblox API ([[Roblox Platform Changes and Roadmap 2025-2027]]) |
| **"X for Y"** | A proven pattern applied to a niche | "Duolingo-style streaks for practising guitar" ([[Retention Mechanics That Work]]) |
| **Teardown and improve** | Study a popular app, find the 2–3 star complaints | See [[App Teardowns MOC]] |
| **Game jams** | 48-hour constraint forces small, testable game ideas | See [[Scope Control and Game Jams]] |

## 5. Ideas for games specifically

- Start from a **verb** (jump, merge, steal, build) and a **reward**, not a story. If you can't say the core loop in one sentence, prototype it before anything else ([[Core Loops, Progression and Rewards]]).
- For Roblox, look at what's trending and what twist you can add ([[Trending Genres and Top Games 2025-2026]], [[Roblox Audience and Virality]]).
- Steal the loop, change the theme or one rule. Most hits are a known loop with one fresh twist.

## Capture system

Keep one note, `Idea Inbox`, and never judge ideas while capturing.

```markdown
## Idea Inbox
- [ ] <idea> — source: itch / mined / niche / platform — link — date
```

Once a month, during the [[Weekly and Monthly Review Template|monthly review]]:
1. Move anything still interesting into its own note with the idea card below.
2. Score the top 1–2 with [[App Idea Evaluator]].
3. Run the cheapest test from [[Validating App Ideas]] on the winner.

### Idea card template

```markdown
# Idea: <name>
- Who: <specific person, e.g. "moderator of a 2,000-member game Discord">
- Pain: <in their words, with links>
- How often: <daily / weekly / once>
- Today they: <workaround>
- Evidence count: <n threads / n reviews / n people>
- My unfair advantage: <skill, access, I'm the user>
- Smallest useful version: <one sentence>
- Where they hang out: <subreddit / Discord / store>
- Money signal: <do they pay for anything nearby?>
- Risks: <platform API, anti-cheat, legal>
```

## 6. Five-minute filter (before the full evaluator)

Most raw ideas should die in five minutes, not five weeks. Run each Inbox item through these gates in order; stop at the first "no".

| Gate | Question | Pass if | Typical kill |
|---|---|---|---|
| 1. Person | Can I name a specific person (role + setup) who has this? | Yes, with a place they hang out | "Everyone who uses a computer" |
| 2. Frequency | Does the pain happen at least weekly? | Daily or weekly | Once a year (tax-form helper) |
| 3. Evidence | Have I seen 3+ independent strangers describe it? | Links in the idea card | Only my own friction |
| 4. Money | Do these people already pay for anything nearby? | Hardware, games, Pro tools, Robux, subscriptions | Students who won't pay for anything |
| 5. Scope | Can a useful v1 ship in 40–80 hours? | One core job, no network effect | Needs a backend, accounts, moderation |
| 6. Risk | Can a platform kill it with one policy change? | Uses official APIs; a plan B exists | Relies on an unofficial game API |
| 7. Me | Would I use it every week, and do I have an edge? | Yes to both | No edge, no use |

Ideas that pass all seven go to [[App Idea Evaluator]] for scoring. Ideas that fail gate 3 only go back to the Inbox with a "mine more" tag — they might just need evidence.

## 7. Idea lanes

Common lanes for one-person products include gaming utilities, security tools, desktop productivity tools, mobile apps, bots and Roblox games. Each lane has its own mining grounds and its own built-in risks.

| Lane | Where the pain shows up | Shapes that work | Main risk | Deep notes |
|---|---|---|---|---|
| **Gaming utilities** (display, overlays, profiles) | r/pcgaming, game subreddits, GPU vendor forums, Discord help channels, YouTube "best settings" comments | One setting done per-game; tray tools; companion to a GPU feature | Anti-cheat, driver API changes, vendor apps adding the feature | [[Gaming Utility Apps MOC]], [[Gaming Utility Teardowns]], [[Anti-Cheat Compatibility Checklist]] |
| **Security / privacy tools** | r/privacy, r/Bitwarden, r/1Password, HN threads after breaches | Single-purpose tools (TOTP, secure clipboard, breach check, vault converter) | Trust: buyers need audits and track record | [[Other Security and Privacy App Ideas]], [[Security Apps MOC]] |
| **Productivity / desktop chores** | r/Windows11, r/software, PowerToys GitHub issues, Raycast/Alfred alternatives threads | Unbundled features of PowerToys-style suites, done deeper | Microsoft ships it free in Windows or PowerToys | [[Desktop App Engineering MOC]], [[App Types Playbook MOC]] |
| **Roblox games** | Trending charts, TikTok/YouTube Shorts, game Discords, r/roblox, dev forum | Known loop + one twist; short sessions; social hooks | Trends die in weeks; discovery is algorithmic | [[Trending Genres and Top Games 2025-2026]], [[Discovery and the Algorithm]] |
| **Roblox creator tools** | DevForum, Studio plugin marketplace, creator Discords | Studio plugins, UI kits, asset packs | Roblox ships it natively | [[Studio Workflow, Tooling and Testing]], [[UGC Item Creation and Selling]] |
| **Mobile habit / fitness apps** | App Store and Play 2–3 star reviews, r/getdisciplined, r/fitness | One habit or routine done well; widgets; streaks | Crowded stores; subscription fatigue | [[Habit and Streak Design]], [[Mobile App Build Walkthrough with Expo]] |
| **Discord bots** | Bot-list reviews, server-owner subreddits, Discord help channels | One moderation, economy or utility job for small servers | Discord API or policy changes; free bots with big teams | [[Discord Bots Build Guide]] |

**Watch for "sherlocking":** when the platform owner builds your feature (Windows, PowerToys, Discord, Roblox Studio). Before committing, search the platform's public roadmap and GitHub issues. If a free first-party version is planned, pick a niche the platform won't bother with (per-app, per-device, a specific game, a specific workflow).

## 8. Using an AI assistant to mine faster

An AI with web search can do the first pass of a mining session. You still read the threads yourself before trusting a pattern.

Prompt template (paste into a research-capable assistant):

```text
Find recent (last 12 months) public complaints and requests about <task/tool>
from <audience>. Sources: Reddit, forums, app/Steam reviews, GitHub issues.
For each, give: a short paraphrase (no long quotes), the link, the date,
what they use today, and any sign they would pay.
Group into patterns that appear 3+ times from different people.
Flag anything where the evidence is a single person or one thread.
Do not invent links; if you can't find a source, say so.
```

Then check: open at least 5 of the links, confirm dates and wording, and drop anything the AI paraphrased into a stronger claim than the original. AI summaries tend to overstate demand — they find what you asked for. See [[AI Features and User Trust Psychology]] and [[Giving AI the Right Context]].

## 9. Where to look, by product type

| Product type | Richest seams | What a good signal looks like |
|---|---|---|
| Discord bot | Server-admin communities, bot support servers, "is there a bot that…" posts, 2–3 star reviews on bot directories | Admins describing a manual chore they repeat weekly (role sorting, event pings, ticket triage) |
| Roblox game | Trending genres page, top games' comments and Discord servers, TikTok/Shorts comments ("what game is this?"), dev forum | A popular loop with a frequent complaint you can fix as a twist ([[Trending Genres and Top Games 2025-2026]], [[Making a Roblox Trend Game Fast]]) |
| Browser extension | Chrome Web Store reviews of popular extensions, removed or abandoned extensions with users, Manifest-change fallout | "This stopped working after the update" with thousands of users ([[Browser Extensions Build Guide]]) |
| CLI / developer tool | GitHub issues with many 👍 that maintainers marked "won't fix", shell one-liners people share repeatedly | A recurring script people copy between projects ([[CLI Tools Build Guide]]) |
| Desktop utility | Vendor software complaints (bloat, telemetry, accounts), Windows features removed or changed | People keeping old versions installed to avoid an update ([[Gaming Utility Teardowns]], [[Peripheral and Hardware Suite Teardowns]]) |
| Mobile app | 2–3 star reviews of category leaders; subscription-fatigue complaints | "I'd pay once for just X" |
| Indie game | Genres with loyal players and few recent releases; mechanics players mod into other games | Mods with large download counts for a mechanic no standalone game offers |
| Plugins (Obsidian, VS Code, Stream Deck, Figma, Blender) | Plugin request threads, forum feature requests that the host app declined | A declined core feature request with many votes ([[VS Code and Obsidian Plugins Build Guide]], [[Stream Deck and OBS Plugins Build Guide]]) |

## 10. Platform shifts create ideas

New platform capabilities and policy changes open short windows where small products can win:

- **New APIs or surfaces:** a new widget type, app-store category, Discord feature (activities, user-installable apps), or Roblox system — early, polished entrants get noticed ([[Discord Activities, User Apps and the Embedded App SDK]], [[Roblox Platform Changes and Roadmap 2025-2027]]).
- **Removals and breakages:** a browser extension API change, an OS feature removed, a popular tool going subscription-only or shutting down — users are actively looking for a replacement.
- **AI capability jumps:** tasks that were impossible on-device or too expensive a year ago ([[AI Feature Ideas Users Love and Hate]], [[Local and On-Device Models on Windows]]).

Check the risk side too: a shift that creates the idea can also end it (gate 6 of the five-minute filter).

## 11. What great looks like (an idea card ready for the evaluator)

- [ ] One-sentence problem in the user's words, with 3+ links from different strangers.
- [ ] A named person (role + setup + where they hang out).
- [ ] Frequency (daily/weekly) and what they use today.
- [ ] A money signal (what they already pay for nearby).
- [ ] A v1 scope sentence that fits 40–80 hours.
- [ ] Platform risk noted, with plan B.
- [ ] Your edge in one line (skill, access, audience, or you use it weekly).
- [ ] Passed the five-minute filter on a dated pass.

## 12. Common AI mistakes when generating ideas

| Mistake | Fix |
|---|---|
| Lists generic ideas ("AI note-taking app", "habit tracker") | "Only ideas tied to a linked complaint; no idea without evidence" |
| Invents links or paraphrases into stronger claims | "Do not invent links"; open 5 links yourself (section 8) |
| Proposes ideas that need network effects or big backends | Apply gate 5 (scope) in the prompt |
| Ignores existing free tools that already solve it | "For each idea, list the top 3 existing solutions and why people still complain" |
| Overrates novelty | "Rank by evidence and frequency, not originality" |

## 13. Worked example 2 — a Roblox game idea from comment mining

**Session (90 minutes, 2026-12-01):** read comments on 6 top collect-and-steal games and their community servers.
- Pattern 1 (14 comments, 4 games): "I log off and everything gets stolen" — offline players feel farmed.
- Pattern 2 (9 comments): "all these games look the same" — players want a new theme.
- Pattern 3 (5 comments): "trading is all scams" — but trading is a big build and moderation risk.

**Idea card:** collect-and-steal with a **fair defence twist** (60-second lock after each raid, offline protection that scales with time away) and a fresh theme (fish and aquariums). Person: players 9–15 on phones who play with friends. Frequency: daily sessions in the genre. Money signal: the genre's players already buy passes. v1 scope: one loop, one map, saving, steal + lock (fits the MVP estimate in [[MVP Scoping and Estimation]]). Risk: trend may fade — gate passed only because v1 ships in weeks, not months. Edge: none special; mitigated by speed.

**Five-minute filter:** passed all 7 gates (gate 7 marginal). Next: [[App Idea Evaluator]], then the game-validation ladder in [[Validating App Ideas]] (section 7). Design checks: [[Core Loops, Progression and Rewards]], [[Roblox Audience and Virality]].

## Decision guide

| You have… | Do this next |
|---|---|
| A repeated friction-log entry | Search the phrase table for others with it |
| 3+ independent complaints | Fill an idea card, then score it ([[App Idea Evaluator]]) |
| An abandoned plugin with users | Check the licence; contact the author; consider a successor |
| A cool idea with no evidence | Park it in the Inbox; mine for 45 minutes before thinking more |
| Two ideas tied on score | Pick the one you'd use yourself every week |
| The platform owner might ship it | Narrow to a niche they won't cover, or pick another idea |
| A game idea | Prototype the core loop in a weekend before filling a card |

## Worked example

**Situation (hypothetical, 2026-11-28):** say you've shipped ClipNest, a paid Windows clipboard-history tray tool with ~1,000 users. You want the *next* Windows utility and have two weeks of friction log plus two mining sessions.

**Friction log highlights (repeats only):**

```markdown
- Windows switched the default audio device back after a headset call (6×)
- Couldn't remember which mic each streaming app was set to (3×)
- Copied 2FA codes from phone to PC by hand (9×)
- Renamed a folder of screenshots one by one (5×)
```

**Mining session — 2026-11-20 — r/Windows11 + r/headphones + an open-source audio switcher's GitHub issues (45 min):**

| Quote (paraphrase) | Source type | Pain (1–5) | Workaround today | Would pay? |
|---|---|---|---|---|
| "Wish each app remembered its own output: games to headset, music to speakers" | Reddit thread, 2026-10 | 4 | Sound settings by hand | "Would pay a few dollars" |
| "Default device flips after every Bluetooth reconnect" | GitHub issue, many reactions | 3 | AutoHotkey script | Unclear |
| "Want a hotkey to swap headset/speakers without opening settings" | Reddit, 2026-09 | 4 | None | Bought a Stream Deck for it |
| "Per-app output in Windows settings resets after updates" | Forum thread | 3 | An abandoned switcher tool | Donated to the old tool |
| "Want output to follow which monitor the app is on" | Reddit, 2026-11 | 2 | None | No |

Patterns seen 3+ times: per-app output that sticks; hotkeys for device switching; abandoned tools with users.

**Five-minute filter on the top two:**

| Gate | Per-app audio routing | Phone-to-PC 2FA code copy |
|---|---|---|
| Person | PC user with a headset and speakers | Anyone with a TOTP app |
| Frequency | Daily | Daily |
| Evidence | 4 independent sources | 2 (and Windows Phone Link partly covers it) |
| Money | Buys headsets, Stream Decks | Mixed |
| Scope | 60 h v1: reuse ClipNest's tray shell, hotkeys and settings | Needs phone + PC + secure pairing |
| Risk | Windows audio API quirks (manageable) | Security-critical; trust hurdle |
| Me | Yes — reuses existing code and audience | Partly |
| **Result** | **Pass → evaluator** | Fails Evidence + Scope → back to Inbox |

**Idea card (filled):**

```markdown
# Idea: per-app audio routing (working name "AudioHop")
- Who: PC user who switches between a headset and speakers several times a day
- Pain: output device resets after calls, reconnects and updates (4 sources, links in mining note)
- How often: daily
- Today they: Windows sound settings, AutoHotkey, an abandoned switcher tool
- Evidence count: 4 threads/issues, 1 abandoned tool with donations
- My unfair advantage: ClipNest already has a tray shell, hotkeys and 1,000+ users to ask
- Smallest useful version: remember an output device per app and re-apply it; one swap hotkey
- Where they hang out: r/Windows11, r/headphones, ClipNest Discord
- Money signal: they buy hardware and donated to the old tool
- Risks: Windows audio API changes; Bluetooth quirks; could be a ClipNest Pro feature instead of a new app
```

Next step: score with [[App Idea Evaluator]], then a fake-door test inside ClipNest ("Audio routing — coming soon, want early access?") per [[Validating App Ideas]]. The build side lives in [[Hotkeys, Audio, Input and RGB]] and [[Tray Utilities and Background Helpers Build Guide]].

## Pitfalls
- **Judging while capturing.** Kills the flow; capture everything, judge monthly.
- **Mining developer forums for consumer pain.** Devs complain about dev tools. Go where the end users are.
- **Counting upvotes as demand.** Upvotes cost nothing. Look for workarounds and money spent.
- **Ideas that need a network effect.** Social apps and marketplaces are useless with 10 users. Avoid unless you already own the audience.
- **Building on a revocable API** without a plan B (a game's unofficial API, a platform that bans third-party tools). For gaming utilities, check [[Anti-Cheat Compatibility Checklist]] first.
- **Copying a big app whole.** Copy one painful part of it, done better.

- **Chasing a trend after its peak.** For trend-driven games, check how fast you can ship against how long the trend usually lasts.
- **AI idea lists without evidence.** They look plausible and are rarely grounded in a real complaint.

## Red flags while hunting
- The idea needs a network effect (social app, marketplace) to be useful at all.
- You can't name **where** the users hang out.
- The only evidence is that *you* think it's cool.
- It depends on a platform API that can be revoked or changed at will.
- It is a game idea whose fun you can't describe in one sentence (prototype the core loop first).

## Checklist
- [ ] Friction log running for 2 weeks
- [ ] At least two 45-minute mining sessions logged
- [ ] Idea card filled for the top candidate, with links
- [ ] Scored with [[App Idea Evaluator]]
- [ ] Cheapest validation test chosen ([[Validating App Ideas]])
- [ ] Checked whether the platform owner plans to ship the same feature

## FAQ

**How many ideas should I collect before choosing one?**
Quantity matters less than evidence. Ten Inbox items with two filled idea cards is plenty; pick when one card has 3+ independent sources and passes the five-minute filter.

**Is it fine to build something that already exists?**
Yes — existing competitors prove demand. Win on one painful part (speed, simplicity, a niche, a modern UI, no subscription). Read their 2–3 star reviews to find the gap ([[App User Preferences and Reviews]]).

**Should my next product be a new app or a feature of my current one?**
If the same audience has the pain and your current app already solves half of it (shared code, shared buyers), make it a Pro feature or add-on first. A new app is right when the audience or promise is different. See [[Free vs Pro Feature Splits]].

**Where do I find Windows utility ideas specifically?**
PowerToys GitHub issues sorted by reactions, r/Windows11, r/software, r/pcgaming and abandoned tools on GitHub with many stars and recent "is this dead?" issues. See [[Gaming Utility Teardowns]] for competitor gaps.

**How do I find Roblox game ideas that aren't already saturated?**
Take a trending loop and change one rule or theme, and move fast — trend windows are short. Check [[Trending Genres and Top Games 2025-2026]] and [[Roblox Audience and Virality]], then prototype in a weekend.

**Can I take over an abandoned open-source tool?**
Check its licence first ([[Open Source, Closed Source and Licences]]). Permissive licences (MIT, Apache-2.0) let you fork and sell; GPL means your derivative must stay GPL. Contact the author either way — some will hand over the name and users.

**What if my only idea is something I want for myself?**
Ship it for yourself anyway — it's practice and a portfolio item. Before charging money, look for three strangers with the same pain.

**Are platform add-ons (bots, extensions, plugins) good first products?**
Often the best: the host platform brings the audience, scope is small, and feedback arrives fast. The risk is platform policy — keep to official APIs and have a plan B.

**How many ideas should be in the Inbox before I pick one?**
Quantity doesn't matter; evidence does. Pick when one idea passes the filter with strong links, even if the Inbox has only three.

## Unverified / changes fast
- Which subreddits, Discords and stores are most active changes yearly; re-check before relying on a source.
- Platform rules for add-ons (store policies, API access, anti-cheat) change; check the current policy for the platform you target.

## Real-world references
- [[Indie Desktop App Case Studies]] — how small desktop products found their niche.
- [[Gaming Utility Teardowns]] and [[App Teardowns MOC]] — competitor gaps to mine.
- [[Reading List - Books for App and Game Developers]] — product and idea books (The Mom Test and similar).
- [[Blogs, Newsletters and Communities]] — indie communities where ideas and launches are discussed.
- [[Reusable Feature Blueprints]] — Build Kit: what common features cost to build, useful for gate 5.
- Paul Graham, "How to Get Startup Ideas" — https://paulgraham.com/startupideas.html (notice problems, live in the future, "schlep blindness").
- Microsoft PowerToys issues — https://github.com/microsoft/PowerToys/issues (sort by reactions for Windows pain points).

## Sources
- No web sources were used for this note; it is a synthesis of common indie practice. See [[Validating App Ideas]] for cited material on interviews and tests.

## Related
- [[Validating App Ideas]] — test the idea next
- [[App Idea Evaluator]] — score ideas
- [[Feature Ideas Bank]] — features to borrow
- [[User Feedback Loops and Building in Public]] — interviews and feedback after launch
- [[Naming Your App and Brand Basics]] — once an idea survives, name it
- [[Product & Process MOC]]

- [[Making a Roblox Trend Game Fast]] — the trend-game route from idea to launch
- [[Discord Activities, User Apps and the Embedded App SDK]] — newer Discord surfaces for ideas

