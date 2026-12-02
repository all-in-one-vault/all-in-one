---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, mobile-trends, market]
source: claude-chat
cssclasses: [sec-psych]
type: reference
summary: "The shape of the mobile games market in 2025-2026 (flat IAP, falling downloads, hybrid-casual growth, 4X money, live ops templating, web shops after the Epic rulings, honest ad creatives) and what each trend means for a small team building a mobile game, a Roblox game or a companion app."
use-when: ["choosing a mobile game genre", "planning live ops or a season pass", "deciding whether to sell via a web shop", "remixing a mobile hit onto Roblox", "understanding what players now expect from F2P games"]
stack: [mobile, game-design, monetisation]
level: intermediate
verified: 2026-11-28
---

# Mobile Game Trends 2025–2026

> [!summary] TL;DR
> - The market is mature: **IAP ~$82B in 2025 (+1.4%)** while **downloads fell ~7%**. Growth comes from keeping and monetising existing players, not new installs.
> - **Hybrid-casual** (simple ad-friendly core + mid-core meta) is the one segment with real IAP growth (~+20%). **4X strategy** (Last War, Whiteout Survival, Kingshot) is where the big money is. Casual is flat to falling.
> - **Live ops is table stakes**: ~89 events per game per month by late 2025, templated systems, season passes everywhere. But 78% of top-1000 live ops games still declined in revenue 1H'24 → 1H'25.
> - **Web shops** (direct-to-consumer) became more attractive after US court rulings against Apple (2025) and Google; check current store rules before linking out.
> - Your competition is **short video and short drama**, not just other games. Sessions must deliver value fast.
> - For a small dev: hybrid-casual on mobile, or remix mobile hits onto Roblox where distribution is free.

## Use this note when

- You are choosing a mobile genre or deciding mobile vs Roblox.
- You are planning events, passes or a web shop.
- **Read instead:** retention mechanics → [[Retention Mechanics That Work]]; Roblox-specific audience → [[Roblox Audience and Virality]]; store submission → [[Shipping to the App Stores]]; payments → [[Monetisation and Payments]]; engine choice → [[Game Engine Picker]].

## Market shape

- **Sensor Tower State of Gaming 2026 (2025 data)**: mobile game IAP ~**$82B** (+1.4% YoY) while downloads fell ~7%. Roughly 52B game downloads. The App Store took ~$52.5B of game revenue, more than Google Play and Steam combined (9to5Mac summary).
- **H1 2026**: one outlet reports worldwide mobile game IAP dipped ~2% YoY to ~$40B (single source, so treat as **unverified**).
- **Deconstructor of Fun, State of Mobile 2026**: non-game apps out-earned games in IAP in 2025 ($85.6B vs $81.8B), driven by subscriptions and AI assistants (ChatGPT ~$3.4B IAP). Social media takes 60%+ of mobile time. Games compete for attention with short video and short drama.

**Psychology reading:** players have more choice and less patience. The bar for the first minute keeps rising ([[First-Time User Experience]]), and loyalty goes to games that respect time (clear sessions, fair monetisation, regular content).

## Genre trends

| Segment | 2025 direction | Why players like it |
|---|---|---|
| **Hybrid-casual** | The only segment with meaningful IAP growth (~+20%, ~$4.2B). Top titles now beat top-25 casual on D7 | Easy to start, long-term goals |
| **Hypercasual** | Still leads downloads (~22B); engagement up; viable again as higher CPMs lift ad revenue | Zero learning, instant fun |
| **Traditional casual** | Revenue declined. Royal Match still leads; Gossip Harbour (merge) a challenger | Familiar, relaxing ("Serious Fun") |
| **4X strategy** | Drove the 2025 surge: Last War, Whiteout Survival, Kingshot. Chinese publishers dominate | Power, Competition, alliances (Community) |
| **Puzzle "pure loop"** | Block Blast!, Mahjong-style games win with very clear session loops and honest ad creatives | Short, satisfying, no pressure |

**Hybrid-casual recipe:** simple, ad-friendly core (runner, merge, puzzle, idle arcade) + a mid-core meta (collection, base/renovation, power progression, clans). Monetised with IAP plus rewarded video, using interstitials sparingly. See [[Core Loops, Progression and Rewards]].

## Live ops trends

- More events: AppMagic counted the average events per game rising from ~73 to ~89 per month across 2025.
- **Templated live ops**: reusable event systems across a portfolio rather than bespoke one-offs (Balancy, via PocketGamer.biz). Plus personalisation and AI.
- **Battle/season passes** are now a cross-genre staple: daily/weekly tasks fill the gaps between content drops.
- Seasonal beats: Halloween, Christmas, Valentine's. ~30% of titles ran Black Friday events.
- Web shops (direct-to-consumer stores) keep growing in ads/activity. Detailed 2026 data was gated (gap).
- Sensor Tower: 78% of top-1000 live ops games declined in revenue from 1H'24 to 1H'25. Live ops is necessary but not sufficient.

### Event types worth templating

| Template | Psychology | Cadence |
|---|---|---|
| Points race / leaderboard | Competition, goal-gradient | Weekly |
| Collection event (collect N tokens for a reward track) | Completion, endowed progress | Every 1–2 weeks |
| Co-op/alliance goal | Relatedness | Monthly |
| Limited cosmetic season | Scarcity (honest, announced) | Seasonal |
| Double-XP weekend | Present bias, appointment | Monthly |
| Comeback/welcome-back event | Lowers shame of returning | Always on for lapsed users |

## Web shops and store rules

- In 2025 a US court ruled Apple must allow apps to link to outside purchases without its commission (Epic v. Apple, April 2025); Google also changed US rules on outside links after its Epic case (late 2025). The EU's DMA has allowed alternative app distribution since 2024. Details and fees differ by country and keep changing (**verify before building**).
- Psychology: web shops add friction (leaving the game, typing details). Publishers offset it with web-only bonuses. Keep prices honest and show the same real-money value as in-app.
- For a small team, the store's own IAP is usually simpler until revenue justifies a web shop.

## UA and ads

- Video dominates. Playables and rewarded video are growing. Meta regained share over TikTok/YouTube (Deconstructor of Fun).
- Creative fatigue is fast, so you need many cheap creatives and quick iteration.
- **Honest creatives win trust**: the puzzle hits used ads that show the real game. Misleading "fake gameplay" ads have been ruled against by the UK Advertising Standards Authority (e.g. rulings against mobile game ads in 2020; **specific cases not re-checked**) and they hurt D1 because players feel tricked.
- Rewarded ads: players accept them when **they choose** to watch and the reward is fair. Forced interstitials after every level are a top complaint ([[App User Preferences and Reviews]]).

## What it means for a small dev

- Pure hypercasual is a volume game; hybrid-casual (simple core + meta) is where small teams can still win.
- Roblox is a separate market with its own benchmarks. Mobile genre hits get *remixed* onto Roblox. Idle arcade, 4X and coin-looter templates were flagged by Naavik as under-served there. See [[Roblox Audience and Virality]].
- Plan live ops from day one: event templates, a pass, seasonal hooks.
- **Desktop/web companion apps** for mobile games (build planners, trackers, overlays) ride the same trends: players of 4X and gacha games are heavy users of companion tools ([[Mobile Companion Apps Build Guide]], [[Gaming Companion and Creator Economy Teardowns]]).

## Applying the trends by platform

| Trend | Mobile game | Roblox game | Web/desktop app |
|---|---|---|---|
| Hybrid-casual meta | Merge/idle core + base | Simulator + walkable base | Simple core tool + saved library |
| Season pass | Free + paid track | Free track + game pass | Not needed; use changelog + roadmap |
| Templated events | Event system with config | ModuleScript event templates | Feature flags for promos ([[Configuration and Feature Flags]]) |
| Honest ads | Real gameplay creatives | Real-gameplay thumbnails | Real screenshots on store page ([[App Store Optimisation]]) |
| Rewarded ads | Opt-in, capped | Rewarded video ads only player-initiated, rate-limited | Avoid ads in paid utilities |

## Metrics to watch

- **CPI** (cost per install) vs **LTV** ([[Engagement Metrics and Benchmarks]]): only buy users if D7 ROAS trends toward break-even.
- **ROAS D7/D30**: return on ad spend by cohort.
- **Event participation %** and **event-week retention lift**.
- **Pass purchase rate** and **pass completion rate** (if most buyers don't finish, the pass is too grindy).
- **Ad impressions per DAU** and the uninstall rate after ad-heavy sessions.

## Why these trends work on players (the research underneath)

The market numbers above are the "what". This section is the "why", so an AI can tell which trend will carry over to a new game and which is just money chasing money.

| Trend | Psychology mechanism | Named research (year) | What it predicts |
|---|---|---|---|
| Hybrid-casual (easy core + deep meta) | Low entry cost (Fogg's ability), then long-term **competence** goals (SDT) | Fogg, *Tiny Habits* (2019); Ryan, Rigby and Przybylski, "The Motivational Pull of Video Games", *Motivation and Emotion* (2006) | Games that are easy to start but give a visible mastery or collection path keep players past D7 |
| 4X money | **Power and competition** motivations plus alliance relatedness; spending buys status inside a social group | Quantic Foundry gamer motivation data (Yee, 2015 onward); Hamari et al., "Why do players buy in-game content?", *Computers in Human Behavior* 68 (2017) | Spending is concentrated in a small group who compete socially; a solo dev cannot run the alliance live ops this needs |
| Pure-loop puzzle (Block Blast!) | Short closure loops; the **Zeigarnik / Ovsiankina** pull of an unfinished board; no punishment for stopping | Ovsiankina (1928) on resuming interrupted tasks; Csikszentmihalyi's flow (1990) | Sessions that end cleanly and are easy to resume beat sessions that guilt you into staying |
| Season and battle passes | **Goal gradient** (effort speeds up near a goal) and **endowed progress** | Kivetz, Urminsky and Zheng, *Journal of Marketing Research* (2006); Nunes and Drèze, *Journal of Consumer Research* (2006) | Pass completion is the health metric. If buyers don't finish, the gradient is too steep and buyers feel cheated |
| Live ops event density | Novelty and **variable reward**, plus **appointment** mechanics | Eyal, *Hooked* (2014); Hopson, "Behavioral Game Design", Gamasutra (2001) | More events lift short-term activity, but 78% of top live-ops games still declined, so events can't save a weak core |
| Honest ad creatives | **Expectation match**: the first session confirms or breaks the promise in the ad; broken promises trigger reactance and uninstall | Brehm's reactance theory (1966); ASA rulings on misleading game ads | Fake-gameplay ads buy cheap installs and lose them on D1 |
| Short video as a competitor | **Attention economy**: users compare your first minute with a feed that gives a reward every few seconds | Doherty threshold (Doherty and Thadani, IBM, 1982) for responsiveness; Sensor Tower/Deconstructor of Fun time-share data | The first meaningful reward must arrive in under a minute |

### Paying players are a minority, and that's normal

Across F2P, a small share of players pay. Hamari et al. (2017, survey of 519 players) found the top purchase motivations were things like unobstructed play, social reasons, economic rationale (a good deal) and indulging the hobby, not compulsion. That's the ethical opening: sell **convenience, cosmetics and identity**, and you sell what most payers say they want. The dark side is the "whale" model. Research on loot boxes (Zendle and Cairns, *PLOS ONE*, 2018, n = 7,422) found a link between loot box spending and problem-gambling severity. A UK study of gamers (Close et al., *Computers in Human Behavior*, 2021) found that a small share of high spenders produced a large share of loot box revenue and were more likely to show problem-gambling symptoms (**exact percentages not re-checked**). If your revenue depends on a few people spending far more than they planned, you have a harm problem, and now a legal one ([[Dark Patterns and the Law - Regulation Tracker]]).

### Loot box rules that shape 2026 mobile design

- **Brazil**: the Digital ECA (Law 15.211/2025) took effect on 2026-03-17. The implementing decree requires games with loot boxes to verify age or ship a version without loot boxes for children and teens, tied to the age rating. Law-firm summaries say administrative sanctions start in November 2026 and formal compliance checks in January 2027 (secondary sources, checked 2026-11-28).
- **UK**: no gambling-law change. The industry's own loot box principles (Ukie, July 2023) rely on parental controls and odds disclosure. Academic checks (Leon Xiao and colleagues, 2023–2025) repeatedly found incomplete compliance (**from knowledge**).
- **EU**: the Commission adopted its Digital Fairness Act proposal on 2026-11-11. Reported measures cover addictive design and virtual currencies. It's a proposal, not law yet ([[Dark Patterns and the Law - Regulation Tracker]]).
- **Stores**: Apple and Google both require odds disclosure for paid random items (Apple App Review Guideline 3.1.1; Google Play's payments policy, from knowledge).

## Web shops after Epic v. Apple: the 2025–2026 timeline

This replaces guesswork about link-outs with the sequence as reported (secondary sources, checked 2026-11-28):

| Date | Event | What it meant for developers |
|---|---|---|
| 2025-04-30 | District court (Judge Yvonne Gonzalez Rogers) found Apple in contempt of the 2021 injunction and barred any commission on link-out purchases in the US | US iOS apps could link to web shops with no Apple fee; many big publishers launched web stores |
| 2025-12 | Ninth Circuit largely upheld the contempt finding but said a total commission ban was too broad; Apple may charge a fee tied to costs "genuinely and reasonably necessary" for link-outs; rate sent back to the district court | A future US link-out fee is possible; the rate is not set |
| 2026-04 | Ninth Circuit reversed its own stay, so the no-commission injunction is active while the fee is decided | Link-out with no Apple fee was allowed again in the US at that point |
| 2026 | Apple petitioned the US Supreme Court (docket No. 25-1311). Sources disagree on whether cert was granted | **Unverified**: check the docket before planning |

Outside the US, rules differ: the EU DMA (alternative payments and stores with their own fee terms), Japan's Mobile Software Competition Act (fully in force December 2025, from knowledge), and South Korea's alternative-billing law. A small dev should treat a web shop as a later optimisation, not a launch feature.

**Web shop psychology checklist:**
- Show the same real-money value as in-app; a web-only bonus is fine, a web-only "discount" that's actually the normal price is a fake reference price (a dark pattern under CMA guidance).
- One-tap return to the game after purchase. Every extra screen loses buyers.
- Clear receipts and a visible refund route; trust drops when the store looks unfamiliar.
- Age gating and parental controls carry over: a child buying on the web bypasses the store's Ask to Buy, which regulators will notice.

## Worked example

**Remixing a hybrid-casual mobile loop into an example Roblox simulator, with templated live ops.**

Say you're building a Roblox simulator (collect → upgrade → rebirth). Mobile's hybrid-casual recipe maps onto it: the "core" is a 20–40 second collect run, and the "meta" is a pet index plus a base you decorate.

**1. Core and meta split (design doc):**

| Layer | Mobile hybrid-casual equivalent | Roblox simulator version | Target |
|---|---|---|---|
| Core (seconds) | Merge or runner level | Collect run in a zone, auto-sell at the pad | First reward under 30 s |
| Session (minutes) | Clear 3–5 levels | Buy 1–2 upgrades, hatch one egg | 8–12 min median session |
| Meta (days) | Renovate a home | Fill the pet index, upgrade the base | Index 30% filled by D7 for engaged players |
| Social (weeks) | Clan | Friend boost, group-joined bonus | 20%+ of sessions with a friend in server |

**2. Event template (one ModuleScript config, many events):**

Not run — check before use.

```lua
-- EventTemplates.lua (config only; server reads it, client displays it)
return {
	CollectionWeek = {
		kind = "collection",          -- collect tokens, fill a reward track
		durationHours = 7 * 24,
		tokenDropChance = 0.08,       -- per collect action, server-side roll
		track = { 10, 25, 50, 100, 200 }, -- tokens needed per reward step
		freeTrack = true,             -- every step reachable without paying
		announceHoursBefore = 48,     -- honest scarcity: announced, with end date
	},
	DoubleXPWeekend = {
		kind = "multiplier",
		durationHours = 48,
		multiplier = 2,
	},
	WelcomeBack = {
		kind = "returner",
		inactiveDaysToQualify = 7,
		rewardSteps = { "Boost30m", "Egg", "Boost60m" }, -- given over 3 logins
	},
}
```

**3. Events to track (Roblox `AnalyticsService` custom events, or your own logger):**

| Event | Fired when | Question it answers |
|---|---|---|
| `event_seen` | Player opens the event panel | Is the event discoverable? |
| `event_token_gained` | Token awarded | Is the drop rate fair? |
| `event_step_claimed` (step n) | Reward step claimed | Where on the track do people stall? |
| `event_completed` | Last step claimed | Completion rate (aim: 25–40% of event participants) |
| `returner_reward_claimed` | Welcome-back step claimed | Do lapsed players stay after the event? |

**4. Reading the result after one event:**
- Participation (players who gained ≥1 token / DAU) under 30% → the event is hidden or the first step is too far away.
- Completion under 15% → the track is too steep; cut the last step by a third.
- D7 retention of the event week vs a normal week: a lift of 1–3 points is a good result; no lift means the event entertained existing players but didn't change behaviour.
- Robux per DAU rising while completion falls → people are paying to finish a grind. That's the warning sign in [[Dark Patterns and Ethical Monetization]].

**5. Honest thumbnail test:** Run two thumbnails, one showing a real gameplay moment and one stylised. Use Roblox's thumbnail personalisation or experiment tooling where available ([[Discovery and the Algorithm]]). Keep the one that gives the better **play-through rate and D1**, not just more clicks.

## Benchmarks a mobile game is judged against (2026)

| Metric | Median game | Top 25% | Source |
|---|---|---|---|
| D1 retention | ~22% | ~26–30% (reports differ) | GameAnalytics 2025/2026 mobile benchmarks |
| D7 retention | ~3.4–4% | ~6–7% | same |
| D28/D30 retention | under 3% for 75% of games; median ~0.7–0.8% | ~1.6–1.8% | same |
| Session length | — | ~5 min | same (top-quartile figures) |

The old "40/20/10" D1/D7/D30 rule is now a top-decile target. Full table and caveats in [[Engagement Metrics and Benchmarks]].

## Soft launch: KPI gates before spending on growth

A soft launch releases the game in a few markets to measure retention and monetisation before global launch. Typical practice (not a standard): one or two cheaper-UA English-speaking or tier-2 markets for retention, then a higher-value market for monetisation. Gates are rules of thumb; set them against the genre.

| Phase | Length | Gate to pass | If it fails |
|---|---|---|---|
| Technical | 1–2 weeks | Crash-free sessions 99.5%+, load under ~10 s on a low-end Android, no blocker bugs | Fix before any UA |
| Retention | 3–6 weeks | D1 at or above genre top-25% (~30% for casual/hybrid-casual), D7 ~7%+, rising cohort to cohort | Rework FTUE and core loop; don't scale |
| Monetisation | 4–8 weeks | Payer conversion, ARPDAU and D7 ROAS trending toward the payback target you set | Rework offers and economy; check ethics guardrails |
| Scale | ongoing | CPI below predicted LTV with margin | Stop UA; keep organic |

## Ads and offers: starting numbers that respect players

| Item | Starting value | Why |
|---|---|---|
| Interstitials in first sessions | None in session 1; none in the first ~3 levels or 5 minutes | First impression; top complaint in reviews |
| Interstitial frequency after that | At most one per ~3 minutes or per 2–3 levels, never mid-action | Forced ads drive 1-star reviews |
| Rewarded video cap | 5–10 per day per player, player-initiated only | Prevents grinding ads; fairer to kids |
| First IAP offer | After the first meaningful win or level 5–10, never on launch | Value before ask |
| Starter pack | Shown once in the first days, with real item values | Fake "worth" prices are a dark pattern |
| Season pass | 4–8 weeks, free track with real rewards | Completion is the health metric |
| Pop-up offers per session | At most 1 automatic offer per session | Offer fatigue and pressure |

### Code: ad pacing guard (C#)

Not run — check before use. Engine-agnostic logic for Unity, Godot C# or .NET; call `CanShowInterstitial` before any ad SDK call.

```csharp
using System;

public sealed class AdPacing
{
    private readonly TimeSpan _minGap = TimeSpan.FromMinutes(3);
    private const int RewardedDailyCap = 8;
    private const int ProtectedSessions = 1;     // no interstitials in the first session
    private const int ProtectedLevels = 3;

    private DateTime _lastInterstitialUtc = DateTime.MinValue;
    private int _rewardedToday;
    private DateTime _rewardedDay = DateTime.UtcNow.Date; // DateTime, not DateOnly, so it also compiles on Unity's .NET profile

    public bool CanShowInterstitial(int sessionNumber, int levelsCompleted, bool isMidAction, bool isMinor)
    {
        if (isMinor) return false;                       // stricter default for minors
        if (sessionNumber <= ProtectedSessions) return false;
        if (levelsCompleted < ProtectedLevels) return false;
        if (isMidAction) return false;
        return DateTime.UtcNow - _lastInterstitialUtc >= _minGap;
    }

    public void OnInterstitialShown() => _lastInterstitialUtc = DateTime.UtcNow;

    public bool CanOfferRewarded()
    {
        var today = DateTime.UtcNow.Date;
        if (today != _rewardedDay) { _rewardedDay = today; _rewardedToday = 0; }
        return _rewardedToday < RewardedDailyCap;
    }

    public void OnRewardedCompleted() => _rewardedToday++;
}
```

## Age signals and kids on mobile in 2026

- **App-store age laws (US):** Texas's App Store Accountability Act is in effect while litigation continues (Fifth Circuit stayed the injunction in mid-2026); Utah's compliance date moved to 2027-05-06 and Alabama's law starts 2027-01-01. Stores verify age and pass age categories to developers, who must respect them ([[Dark Patterns and the Law - Regulation Tracker]]).
- **Store APIs:** Apple's Declared Age Range API and Google Play's Age Signals API (names from knowledge; check current docs) let an app read an age range with the user's or parent's permission. Use them to switch off paid randomness, targeted ads and engagement nudges for minors.
- **EU:** the DSA Article 28 guidelines (July 2025) apply to online platforms; games with UGC or chat should default minors to no streak or push pressure and restrict loot boxes and intermediate currencies.
- **COPPA (US under-13s):** ad SDKs that use persistent identifiers need verifiable parental consent; use contextual ads or no ads for child audiences.

## Second worked example: a hybrid-casual mobile game's first season

**Game:** a merge-and-renovate hybrid-casual game (iOS and Android), small team, soft-launched in two markets.

| Week | Focus | Measure | Gate |
|---|---|---|---|
| 1–2 | FTUE: first merge in 5 s, first room item placed in 60 s, no ads in session 1 | Funnel: install → first merge → first item → session 2 | 85%+ reach first item |
| 3–4 | Meta: room renovation with 20 items per room, first room done in ~1 day of play | D1, D7, rooms completed | D1 ≥ 30%, D7 ≥ 7% |
| 5–6 | Live ops template: weekly collection event (token track with free steps), welcome-back event | Event participation, completion | Participation 30%+, completion 25–40% |
| 7–8 | Monetisation: no-ads pass, starter pack with real values, 6-week season pass with free track | Payer conversion, pass completion, refunds | Pass completion 50%+ of buyers |
| 9+ | Decide: scale UA only if predicted LTV beats CPI with margin | ROAS D7/D30 by cohort | Written go / no-go |

Ethics guardrails throughout: no loot boxes (direct-buy decorations only), minors detected via store age signals get no interstitials and no targeted ads, purchase-after-fail prompts disabled, and offers use server-side end dates.

## What great looks like (mobile game launch checklist)

- [ ] Genre chosen with a written core + meta split and target motivations
- [ ] FTUE funnel instrumented; no ads or offers in session 1
- [ ] Soft-launch gates written before launch (retention, monetisation, technical)
- [ ] Live ops template system and a 12-week event calendar
- [ ] Ad pacing caps in code; rewarded ads opt-in and capped
- [ ] Odds and pity disclosed for any paid random item, or no paid randomness at all
- [ ] Store age signals read; minors get stricter defaults
- [ ] Honest store screenshots and ad creatives showing real gameplay

## Common AI mistakes with mobile game strategy

- **Recommending 4X or gacha economics to a solo developer.** They need large live-ops and UA budgets.
- **Quoting "40/20/10" as normal.** Medians are far lower; use the 2026 table.
- **Front-loading interstitials** "to improve ARPDAU". It kills D1 and reviews.
- **Treating web shops as a launch feature.** Store rules were still changing in 2026.
- **Ignoring age signals** now that some US states require app-store age verification.
- **Fake-gameplay ad creatives.** Cheap installs that churn on D1, and an advertising-standards risk.

## Pitfalls

- **Copying a 4X monetisation model as a solo dev.** Fix: 4X needs big UA budgets and live ops teams; pick hybrid-casual or Roblox.
- **Interstitial overload.** Fix: rewarded-first; cap interstitials; none in the first sessions.
- **One-off events.** Fix: build a configurable template once.
- **Fake ads.** Fix: show real gameplay; misleading ads raise CPI-adjusted churn.
- **Ignoring short-video competition.** Fix: sessions that deliver a satisfying beat in under a minute.

## Checklist

- [ ] Genre chosen with a clear core + meta split
- [ ] Event template system planned before launch
- [ ] Season pass with a meaningful free track
- [ ] Ads: rewarded, opt-in, capped; no interstitials in session 1
- [ ] Store rules for external links checked for each target country
- [ ] CPI vs LTV model before any paid UA

## FAQ

**Should a solo dev make a mobile game or a Roblox game in 2026?**
For most solo devs, Roblox. Distribution is free through the discovery system, and mobile installs cost money while downloads are falling. Mobile makes sense if you already have an audience or a hybrid-casual idea you can test cheaply. See [[Roblox Audience and Virality]] and [[What to Build - Small Dev Takeaways]].

**Is hybrid-casual just hypercasual with IAP?**
No. It's a simple core that hypercasual players understand, plus a meta layer (collection, base, power) that gives a reason to come back. The meta is what turns ad revenue into IAP and lifts D7.

**How many events should I run?**
Big mobile games run about 89 a month, which needs a team. A solo dev can run one rotating template a week (collection, double XP, leaderboard) plus a permanent welcome-back event. Consistency beats volume.

**Do battle passes work in small games?**
Yes, if the free track is real and the pass can be finished with normal play. Track pass completion. If most buyers don't finish, cut the grind before the next season.

**Should I add a web shop now that link-outs are allowed in the US?**
Not at launch. The rules were still moving through the courts in 2026, and a web shop adds friction, support and tax work. Revisit once in-app revenue is steady.

**Are rewarded ads ethical?**
They can be. The player chooses to watch, the reward is fair, and there's a daily cap. Forced interstitials, especially in the first sessions, are what players hate ([[App User Preferences and Reviews]]).

**Can I use loot boxes?**
Only with odds shown, a pity system, and age gating where the law requires it (Brazil since 2026-03). On Roblox, paid random items have their own rules ([[Monetisation Policy, Safety and Age Rules]]). Direct-purchase cosmetics are the safer design.

**Which numbers in this note are solid?**
The Sensor Tower 2025 totals and the AppMagic event count are from published summaries. The H1 2026 dip and anything about the Supreme Court are flagged below.

**What D1 should a soft launch hit before scaling?**
At or above your genre's top quartile; for casual and hybrid-casual that is around 30% D1 and 7% D7 on 2026 benchmarks. Below the median (~22% D1), fix the game before buying users.

**How many ads is too many?**
As a starting point: no interstitials in the first session or first few levels, then at most one every ~3 minutes and never mid-action; rewarded video capped at 5–10 a day and always player-initiated.

## Unverified / changes fast

- Soft-launch gates and ad pacing values are practitioner rules of thumb, not published standards.
- Apple Declared Age Range and Google Play Age Signals API names are from knowledge; check current docs.
- US app-store age-law status (Texas in effect during litigation; Utah 2027-05-06; Alabama 2027-01-01) checked via secondary sources 2026-12-01.
- H1 2026 IAP dip is single-sourced.
- App store external-link rules (US, EU, Japan, others) changed several times in 2025–2026; check current guidelines.
- ASA game-ad rulings cited from memory.
- Epic v. Apple: whether the Supreme Court granted Apple's petition (No. 25-1311) is **unverified**; sources conflicted on 2026-11-28. The district court had not set a link-out fee rate as of the sources found.
- Brazil loot box sanctions timetable comes from law-firm summaries, not the decree text.
- Close et al. (2021) percentages and Xiao compliance findings are from knowledge.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: Schell's *The Art of Game Design* for loop and economy lenses; the $100M Offers caveat on fake scarcity.
- [[Talks, Courses and Channels Worth Your Time]]: GDC talks on game feel and postmortems.
- [[Platform Policies and Guidelines Directory]]: Apple, Google Play and Roblox policy links for paid random items and external purchases.
- Hamari, J. et al. (2017), "Why do players buy in-game content? An empirical study on concrete purchase motivations", *Computers in Human Behavior* 68: https://doi.org/10.1016/j.chb.2016.11.045 (DOI from knowledge).
- Zendle, D. and Cairns, P. (2018), "Video game loot boxes are linked to problem gambling", *PLOS ONE*: https://doi.org/10.1371/journal.pone.0206767 (DOI from knowledge).
- Sensor Tower, State of Gaming 2026: https://sensortower.com/blog/state-of-gaming-2026
- Supreme Court docket 25-1311 (Apple v. Epic): https://www.supremecourt.gov/docket/docketfiles/html/public/25-1311.html
- Mayer Brown on Brazil's ECA Digital enforcement (2026-04-23): https://www.mayerbrown.com/en/insights/publications/2026/04/enforcement-of-brazils-eca-digital-introduces-new-obligations-for-companies

## Sources

- https://sensortower.com/blog/state-of-gaming-2026
- https://sensortower.com/press/press-release-sensor-tower-state-of-gaming-gaming-drove-52-billion-downloads-82b-iap-revenue-on-mobile-and-12b-premium-revenue-on-steam
- https://gamedevreports.substack.com/p/sensor-tower-state-of-gaming-2026
- https://gameworldobserver.com/2026/01/21/in-2025-the-revenue-of-the-mobile-gaming-market-grew-but-only-slightly-analysis
- https://respawn.outlookindia.com/gaming/gaming-news/mobile-gaming-iap-revenue-drops-2-as-ad-spend-surges-in-2026
- https://9to5mac.com/2026/02/25/app-store-gaming-revenue-hit-52-5b-in-2025-topping-google-play-and-steam-combined-report/
- https://www.deconstructoroffun.com/blog/2026/2/2/state-of-mobile-2026
- https://gamedevreports.substack.com/p/appmagic-mobile-live-ops-in-2025
- https://www.pocketgamer.biz/2026-live-ops-trends-templatisation-personalisation-and-ai
- https://sensortower.com/blog/top-grossing-mobile-games-live-ops-strategies-2025-report
- https://unity.com/glossary/hybrid-gaming
- https://www.adjust.com/blog/5-profit-driving-benefits-of-hybrid-casual-games/
- https://naavik.co/digest/predicting-the-next-big-hits-on-roblox/
- Epic v. Apple injunction ruling (2025-04-30) and Google Play US policy changes (2025-10): from knowledge, not re-checked 2026-11
- Epic v. Apple appeal timeline (checked 2026-11-28, secondary): https://9to5mac.com/2025/12/11/apple-defeats-ban-on-charging-commission-on-linked-out-purchases-from-ios-apps/ · https://www.macrumors.com/2026/04/29/epic-games-wins-reversal-app-store-fee-battle/ · https://www.fenwick.com/insights/publications/ninth-circuit-largely-upholds-ruling-in-epic-v-apple
- Brazil Digital ECA and loot boxes (checked 2026-11-28): https://www.bakermckenzie.com/en/insight/publications/2026/03/brazil-regulates-the-children-and-adolescents-online-safety-act · https://iapp.org/news/a/brazil-s-digital-eca-rethinking-monetization-and-design-in-games
- EU Digital Fairness Act proposal adopted 2026-11-11 (checked 2026-11-28): https://www.bakermckenzie.com/en/insight/publications/2026/11/european-union-the-eu-digital-fairness-act-proposal
- https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game and https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks (retention benchmarks; checked 2026-12-01)
- https://fpf.org/blog/comparing-enacted-app-store-accountability-acts/ and https://npr.org/2026/07/06/nx-s1-5883978/supreme-court-texas-app-store-minors (US app-store age laws; checked 2026-12-01)
- Research citations in "Why these trends work" (Ryan/Rigby/Przybylski 2006, Kivetz 2006, Nunes and Drèze 2006, Ovsiankina 1928, Brehm 1966, Close et al. 2021): from knowledge

## Related

- [[Player & User Psychology MOC]]
- [[Engagement Metrics and Benchmarks]] · [[Retention Mechanics That Work]] · [[Roblox Audience and Virality]]
- [[Monetisation and Payments]] · [[Shipping to the App Stores]] · [[Marketing an Indie Game]]
- [[Mobile Companion Apps Build Guide]] · [[Gaming Companion and Creator Economy Teardowns]]
- [[Mobile Ad Monetisation]] · [[Dark Patterns and the Law - Regulation Tracker]] · [[Sleek Mobile App UI References]]
