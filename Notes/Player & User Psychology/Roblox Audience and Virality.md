---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, roblox, audience]
source: claude-chat
cssclasses: [sec-psych]
type: reference
summary: "Who plays Roblox in 2025-2026 (DAU by quarter, age split, regions, new Kids/Select account tiers), what they want (self-expression, social play, memes), why games like Grow a Garden and Steal a Brainrot went viral, and a step-by-step virality and audience playbook that fits the June 2026 discovery and safety rules."
use-when: ["planning a Roblox game and its target age", "deciding which trend or genre to remix", "designing social or viral features for Roblox", "checking whether a game will be visible to under-16 accounts", "quoting Roblox audience numbers"]
stack: [roblox, luau, game-design]
level: intermediate
verified: 2026-11-28
---

# Roblox Audience and Virality

> [!summary] TL;DR
> - Roblox had **~138M average DAU in Q3 2026** (−9% YoY after a huge 2025, +12% QoQ). Fastest growth: India (+37%) and Japan (+33%).
> - Among age-checked users, **18+ is ~29% globally (37% in the US)** and growing fastest; about a third are under 13. Design **safe for kids by default, fun for teens and young adults**.
> - Since June 2026, **Roblox Kids (5–8)** and **Select (9–15)** accounts only see games that pass maturity labelling; social hangouts and free-form drawing games are excluded by default. If your audience is young, that eligibility is your reach.
> - Viral formula of 2025–2026: **remix a proven F2P loop + meme/trend skin + social conflict or co-op + short timers + big weekly events**, shipped in days.
> - Virality without retention no longer sticks: discovery now ranks on **28-day retention (D1, D2–7, D8–28)** of organic players and counts co-play days.
> - Median session is ~10 min: the loop must pay off within minutes.
> - Roblox retention is far below mobile: median game ~10% D1 / 1.6% D7, top 1% ~22% / 9% (GameAnalytics data, secondary). Target 12%+ D1 for a new game, ~15%+ organic before scaling ads, 20%+ is top tier (under ~8%: fix onboarding); instrument with `AnalyticsService` funnels from day one.

## Use this note when

- You are picking a Roblox game idea or target age.
- You want to design social sharing, invites or event spikes.
- You need audience numbers for a pitch or plan.
- **Read instead:** what's trending by genre → [[Trending Genres and Top Games 2025-2026]]; discovery mechanics → [[Discovery and the Algorithm]]; safety and monetisation rules → [[Monetisation Policy, Safety and Age Rules]]; benchmarks → [[Engagement Metrics and Benchmarks]].

## Audience size (company reports, via press coverage)

| Period | Avg DAU | Notes |
|---|---|---|
| Q4 2025 | ~144M | +69% YoY. FY2025 bookings $6.8B (+55%) |
| Q1 2026 | 132M | cited in Roblox's June 2026 discovery post |
| Q2 2026 | 123M | |
| Q3 2026 | 138M | −9% YoY, +12% QoQ. ~34B hours. 30M monthly unique payers (−16% YoY), bookings per payer +5% |

The 2026 dip is framed by Roblox as lapping the huge 2025 growth. Fastest DAU growth in Q3 2026 was in India (+37%) and Japan (+33%). Growth regions mean: localise UI text (Roblox auto-translation helps), keep data use light, and test on cheap Android phones.

## Age split (only age-checked users)

- **Jan 31 2026 snapshot** (Q4 2025 letter, 45% of DAUs age-checked): **35% under 13 · 38% 13–17 · 27% 18+**.
- **Q3 2026**: 18+ = **29%** of global age-checked DAUs and **37%** in the US (up from 27% / 33% in Q2). 64% of global DAUs were age-checked.
- 18+ is the fastest-growing cohort and monetises noticeably higher. Reported as ~40% higher (Q4 2025 call) and "more than 50% above" younger users in the US (Q3 2026). Wording varies, so verify in the letters.
- The CEO estimated ~30% of US 13–17-year-olds use Roblox daily (Q3 2026 call, secondary coverage).

⚠️ Age figures come from secondary write-ups of shareholder letters. Check the primary PDFs before quoting.

**Design implication:** you are designing for a mixed audience. Kid-safe by default, but teens and young adults are the majority of age-checked users and the best spenders. They respond to style, competition, humour and memes.

## Account tiers and what they mean for reach (2026)

| Account | Ages | Can see | Communication |
|---|---|---|---|
| Roblox Kids | 5–8 | Minimal or Mild labelled games | All off by default |
| Roblox Select | 9–15 | Up to Moderate | Default settings unchanged |
| Standard | 16+ | Everything allowed for their age | Age-banded chat |
| Not age-checked | any | Limited game access | None |

- To be eligible for Kids/Select, the creator needs ID verification, 2-step verification and an active Roblox Plus subscription; games are labelled automatically from 16+ players' behaviour and reports.
- Excluded by default: sensitive-issue games, **social hangouts**, **free-form drawing**. From 2026-08-25, autoplaying reward-for-viewing media feeds also exclude a game.
- Chat is age-banded (<9, 9–12, 13–15, 16–17, 18–20, 21+). Do not design core mechanics that require chat; younger players may not have it.
- Parents can block or approve specific games through age 15.

## What they do and like

- Roblox's 2025 Replay report: the most-searched experiences were **Brookhaven, Grow a Garden, Steal a Brainrot**. Searches surged for meme and culture moments ("67", KPop Demon Hunters, Squid Game, Y2K, Hello Kitty).
- 274M daily avatar updates. Ipsos survey of US Gen Z users: 47% change avatars to express creativity, 38% to try a new identity. **Self-expression is a core motivation**.
- GameAnalytics (500+ Roblox games >1M MAU, Aug 2025–Jul 2026): median session ~**9.8 min**, ~1.56 sessions/day per game. Short sessions are normal, so design for drop-in play.
- Motivation reading (Quantic Foundry lens, see [[Player Motivation Models]]): Community + Design (roleplay, dress-up), Completion + Power (simulators, pets), Competition + Excitement (steal/raid, fighting), Challenge (obbies), Fantasy (anime and meme worlds).

## Why Roblox games go viral

1. **Remix proven mobile/F2P loops**: Naavik: Grow a Garden ≈ FarmVille/Hay Day, Brookhaven ≈ Second Life, Adopt Me ≈ virtual pets, Dress to Impress ≈ mobile fashion games. Then rebuild them as walkable, social, show-off-able spaces.
2. **Social by default**: friends join friends. Co-play is a long-term value signal in discovery. Steal/raid mechanics (stealing crops or brainrots) create drama between players.
3. **Meme timing**: Steal a Brainrot rode the "Italian brainrot" meme (widely reported; not sourced below). Trend searches spike fast and fade fast, so ship in days, not months.
4. **Time-gated check-ins**: Grow a Garden's seed shop restocks every 5 minutes. Rare-stock alerts get shared, and veterans gift newcomers.
5. **Big weekly events**: "Admin Abuse" events and the Aug 2025 "Admin War" pushed Roblox to ~47.4M concurrent users. Steal a Brainrot later passed ~25M CCU (Oct 2025).
6. **Fast, small creators**: Grow a Garden was made by a teenager. Two Q3 2026 top-20 games (Break, Steal an Egg) were reportedly made almost entirely with AI.
7. **Discovery now rewards retention**: since June 2026, Recommended For You uses 28-day retention (D1, D2–7, D8–28) plus play-through, session quality and spend. Ad-acquired users are excluded from ranking signals. Thumbnail clickbait helps less than it did.
8. **Content creators amplify**: YouTube and TikTok creators drive spikes, especially around updates, codes and rare drops. Shareable "moments" (a mutation, a steal, a rare hatch) are free marketing.

Caveat: analysts (TD Cowen) questioned bot traffic around Grow a Garden. Roblox said its analysis showed genuine popularity. Treat as unresolved.

## Case study cheat-sheet

| Game | Loop | Viral hook | Motivations |
|---|---|---|---|
| Grow a Garden | plant → wait → harvest → sell → rarer seeds | 5-min restocks, mutations, trading, events | Completion, Community |
| Steal a Brainrot | buy meme units → earn → steal others' / defend base | meme IP, PvP drama, admin events | Competition, Excitement, humour |
| Brookhaven RP | free roleplay, houses, cars | self-expression, social play with friends | Community, Fantasy, Design |
| Dress to Impress | themed outfit → vote | fashion + judging, highly shareable | Design, Competition |
| Adopt Me | adopt → raise → trade pets | trading economy, limited pets | Completion, Community |
| 99 Nights in the Forest (2025) | co-op survival over in-game nights | friends-together horror, streamable tension (**peak figures unverified**) | Excitement, Community |

## Virality playbook (step by step)

1. **Pick the loop** from a proven F2P genre and write it in one sentence.
2. **Pick the skin** from a live trend (meme, show, season). Check the trend is not trademark-risky (no using brands or IP you don't own).
3. **Add a social twist**: raid/steal, co-op boss, trading, judging, gifting. It must be fun with a friend in the first session.
4. **Create shareable moments**: rare outcomes with big visuals and a server-wide announcement ("X hatched a Mythic!").
5. **Ship small and fast**: playable in days; update weekly.
6. **Schedule events** at fixed times (weekend), announce in-game and on your community (Roblox group, Discord for 13+).
7. **Invites**: `SocialService:PromptGameInvite` after a fun moment, a friend join bonus for both sides. Never "invite N friends to unlock" (a social dark pattern).
8. **Watch the signals**: play-through rate, D1, D2–7, co-play days, CCU at events. Fix retention before buying ads.

## Measuring virality on Roblox

| Metric | Meaning |
|---|---|
| Invite prompts shown → accepted | Invite funnel |
| % sessions with a friend present (co-play) | Social stickiness; a discovery signal |
| CCU peak per event vs baseline | Event pull |
| New users from Home vs search vs friends | Which channel works |
| D1 of friend-joined vs solo new players | Friend-joined players usually retain better (verify in your data) |

## The psychology of sharing (why some moments spread)

Virality on Roblox is word of mouth inside friend groups, plus creator videos. Research on why people share fits it well.

| Principle | Research | Roblox version |
|---|---|---|
| **Social currency**: people share what makes them look good | Jonah Berger, *Contagious* (2013), STEPPS model (Social currency, Triggers, Emotion, Public, Practical value, Stories) | A Mythic hatch, a rare mutation, a winning outfit |
| **High-arousal emotion** spreads more than low-arousal | Berger and Milkman, "What Makes Online Content Viral?", *Journal of Marketing Research* (2012): awe, anger and anxiety drove sharing of NYT articles more than sadness | A steal right before a timer ends; a co-op horror jump scare |
| **Public visibility** creates imitation | Berger (2013) "Public" principle; social proof (Cialdini, *Influence*, 1984) | Server-wide announcements, visible pets and auras, leaderboards in the lobby |
| **Triggers** bring people back | Berger (2013): frequent environmental cues beat one-off hype | Fixed restock times, weekend events, "Admin Abuse" at a set hour |
| **Practical value** | Berger (2013) | Codes, trading values, "best seed to buy" guides made by creators |
| **Relatedness** keeps people | Self-Determination Theory (Deci and Ryan; Przybylski, Rigby and Ryan, 2010 review in *Review of General Psychology*) | Playing with friends is the motive, the game is the venue |

**Viral coefficient (K-factor).** K = invites sent per user × invite acceptance rate. K above 1 means each player brings more than one more, which almost never lasts. On Roblox, a K of 0.2–0.4 combined with good discovery retention is a strong result (**rule of thumb, not a published Roblox benchmark**). Measure it as `friend_joins / active_players` per day.

**Why a fun-with-friends first session matters more on Roblox than elsewhere:** since January 2026, chat on Roblox needs an age check (facial age estimation, or ID for 13+). Users are placed in six age bands (under 9, 9–12, 13–15, 16–17, 18–20, 21+) and by default chat only with neighbouring bands unless they're Trusted Connections. Chat is off by default for under-9s without parental consent. So social play must work through **actions** (follow, trade, gift, co-op, emote), not text.

## Worked example

**Adding a shareable moment and friend loop to an example Roblox simulator, measured against the 28-day discovery signals.**

Starting point: the simulator has 3,000 DAU, D1 22%, D7 6%, co-play 12% of sessions, median session 9 min.

**1. Shareable moment.** Add a "Shiny" mutation (1 in 400 hatches, shown in odds UI). On a Shiny:
- 1.2 s camera zoom, particles and sound for the hatcher.
- Server announcement: "PlayerName hatched a Shiny Dragon!" (display name, filtered via `TextService` where text is user-made).
- A "Show off" button that opens Roblox's screenshot/capture flow where available, or puts the pet on a lobby pedestal for 10 minutes.

**2. Friend loop.**
- After the first Shiny or first rebirth (a high-emotion moment), call `SocialService:PromptGameInvite` once per session at most.
- Friend joins: both players get a 15-minute 1.25× boost. No "invite 5 friends to unlock" gates.
- Co-op boss every 30 minutes on a server clock, beatable by 2+ players.

**3. Events to track:**

| Event | Properties | Target after 4 weeks |
|---|---|---|
| `shiny_hatched` | pet, zone | (rate check: ~0.25% of hatches) |
| `showoff_used` | source | 30%+ of Shiny hatchers |
| `invite_prompt_shown` / `invite_sent` | trigger moment | Sent rate 8–15% of prompts |
| `friend_joined` | inviter id (hashed) | K-factor 0.15 → 0.25 |
| `coop_boss_joined` | party size | 25% of sessions |
| `session_start` with `friend_in_server` | true/false | Co-play 12% → 20% |

**4. Read-out against discovery:** compare D1 and D2–7 of friend-joined new players with solo new players. If friend-joined D1 is clearly higher (say 30% vs 20%), invest in co-op; if not, the friend loop is cosmetic. Don't count ad-acquired users; discovery ranking ignores them anyway.

**5. Kid-safety pass:** the show-off pedestal shows only the pet and display name. No free text, no user drawings, no reward for watching media, so the game stays eligible for Select accounts.

## What great looks like (acceptance checklist for a Roblox game's social and retention design)

An AI designing a Roblox experience can check its plan against these. Each line is testable in Studio or in the Analytics dashboard.

| # | Check | Pass condition |
|---|---|---|
| 1 | First payoff | A new player earns, hatches, wins or builds something visible within **60 seconds** of spawning, with no menu reading required |
| 2 | Chat-free social | Every social feature (trade, gift, co-op, emote, show-off) works with chat disabled |
| 3 | Friend value | Playing with a friend is measurably better (shared boss, shared base, party bonus) but solo is never blocked |
| 4 | Shareable moment | At least one rare, visually loud event per ~10–20 minutes of play that is announced server-wide |
| 5 | Return reason | A visible reason to come back tomorrow (restock timer, daily reward, crop growing, weekly event) shown before the player leaves |
| 6 | Session fit | The core loop completes a full cycle in 3–5 minutes so a 10-minute session feels complete |
| 7 | Age eligibility | No social-hangout-only spaces, free-form drawing or reward-for-viewing feeds if Kids/Select reach matters |
| 8 | Paid randomness | Odds shown before purchase for anything random bought with Robux, `PolicyService` checked, fails closed |
| 9 | Instrumentation | Onboarding funnel, economy and custom events logged from day one (code below) |
| 10 | Honest urgency | Every timer is real; no "only 2 left" unless stock is actually shared and finite |

## Retention benchmarks for Roblox (and why they look low)

Roblox's own dashboard compares you to "similar experiences" and does not publish public medians. The best public numbers come from GameAnalytics, which tracks Roblox games using its SDK.

| Metric | Median Roblox game | Top 1% Roblox game | Source |
|---|---|---|---|
| D1 retention | ~10% | ~22% | GameAnalytics data, via secondary write-up (verify in the report) |
| D7 retention | ~1.6% | ~9% | same |
| D30 retention | ~0.5% | ~4.7% | same |
| Median session | ~10 min (500+ games over 1M MAU) | 19+ min games tend to be hits | GameAnalytics 2025 Roblox report |

How to read these:
- **Roblox retention is lower than mobile** (mobile median D1 is ~22%, see [[Engagement Metrics and Benchmarks]]) because trying a Roblox game costs one click. Players sample many games per day. Compare against Roblox numbers only.
- GameAnalytics calls the often-quoted "20% D1 is good, 40% is excellent" figures **inflated**, because they come from small samples of successful games.
- Session-length bands in the 2025 report: **0–6 minutes is fragile**; 19+ minutes is where hits sit, with about 2 sessions a day at the median. If sessions are under 6 minutes, fix the first five minutes before anything else.
- Practical targets for a new small game: D1 **12%+** (beats median), D7 **3%+**, session **12+ min**; hold organic D1 at **~15%+** before scaling ads; under ~8% D1, fix onboarding first. A top-tier target is D1 20%+, D7 8%+. (Same ladder used in [[What to Build - Small Dev Takeaways]], [[Engagement Metrics and Benchmarks]] and [[Discovery and the Algorithm]].)

## Roblox-specific engagement patterns (what works on this platform in particular)

| Pattern | How it works | Numbers that tend to work | Ethical guardrail |
|---|---|---|---|
| **Restock timers** | Shared shop refreshes on a global clock (Grow a Garden: every 5 min) | 5 min for seeds/common items; 1 h for rare; 24 h for daily | Restock contents visible in advance or shown with odds; no paid "restock now" aimed at kids |
| **Offline progress** | Crops, tycoon income or pets keep working while away | Cap at 8–12 hours so returning once a day is enough | Never make it decay or "die" if the player misses a day |
| **Admin / weekly events** | A dev-run live event at a fixed weekly time | Same weekday and hour each week, announced 2–3 days ahead; 30–60 min long | Event rewards earnable for free; no "must be online" exclusives that children can't attend across time zones, or repeat the event at a second time slot |
| **Rebirth / prestige** | Reset progress for a permanent multiplier | First rebirth at 30–60 min of play; each next one ~1.5–2× longer | Show what is kept and lost before confirming |
| **Codes** | Text codes from social channels give small rewards | One code per update; reward worth ~10–20 min of play | Codes never require following a third-party account to see them |
| **Group join reward** | Small reward for joining the creator's Roblox group | One-off cosmetic or small currency | Optional; never gate core content |
| **Server-wide luck boosts** | A paid or event boost affects everyone in the server | 15–30 min duration | If paid, show odds change; Roblox treats paid luck as part of paid random item rules |
| **Private servers** | Friends play together without strangers | Free or low-price private servers raise co-play | Fine; also helps parents feel safe |
| **Experience notifications** | Opt-in notifications ("Your garden is ready") via `ExperienceNotificationService` and the Open Cloud notification API | At most 1 per day per player; only for things the player started | Opt-in prompt only after the player has seen a benefit |
| **Subscriptions** | Experience subscriptions (monthly perks) | One tier, clear perks, cancel in Roblox settings | No "streak lost if unsubscribed"; perks additive, not core power |

## Instrumenting a Roblox game (copy-paste)

Roblox's built-in analytics (Creator Dashboard → Analytics) records retention, engagement and monetisation automatically. Custom funnels and economy events need `AnalyticsService`.

```lua
-- ServerScriptService/Analytics.server.lua
-- Not run — check before use. Uses AnalyticsService funnel, economy and custom events.
local AnalyticsService = game:GetService("AnalyticsService")
local Players = game:GetService("Players")

local Analytics = {}

-- Onboarding funnel: call each step once per player, in order (1, 2, 3 ...).
local ONBOARDING_STEPS = {
	"Spawned",            -- 1
	"FirstAction",        -- 2: planted / clicked / hatched
	"FirstReward",        -- 3
	"FirstUpgradeBought", -- 4
	"FirstRebirthOrGoal", -- 5
}
local reached: {[Player]: number} = {}

function Analytics.onboardingStep(player: Player, step: number)
	if (reached[player] or 0) >= step then return end
	reached[player] = step
	AnalyticsService:LogOnboardingFunnelStepEvent(player, step, ONBOARDING_STEPS[step])
end

-- Economy: log every source and sink of soft currency.
function Analytics.coins(player: Player, amount: number, balanceAfter: number, isSource: boolean, itemSku: string)
	AnalyticsService:LogEconomyEvent(
		player,
		if isSource then Enum.AnalyticsEconomyFlowType.Source else Enum.AnalyticsEconomyFlowType.Sink,
		"Coins",
		amount,
		balanceAfter,
		if isSource then Enum.AnalyticsEconomyTransactionType.Gameplay.Name else Enum.AnalyticsEconomyTransactionType.Shop.Name,
		itemSku
	)
end

-- Social and virality signals.
function Analytics.custom(player: Player, eventName: string, value: number?)
	AnalyticsService:LogCustomEvent(player, eventName, value or 1)
end

Players.PlayerAdded:Connect(function(player)
	Analytics.onboardingStep(player, 1)
	-- Co-play signal: is a friend already in this server?
	task.spawn(function()
		for _, other in Players:GetPlayers() do
			if other ~= player then
				local ok, isFriend = pcall(player.IsFriendsWith, player, other.UserId)
				if ok and isFriend then
					Analytics.custom(player, "JoinedWithFriendPresent")
					break
				end
			end
		end
	end)
end)

Players.PlayerRemoving:Connect(function(player)
	reached[player] = nil
end)

return Analytics
```

Custom event names count against a per-experience limit (check the current cap on the Creator Hub). Use a small fixed set of names and put variable detail in custom fields, not in the event name.

```lua
-- Client: friend invite after a high-emotion moment (once per session).
-- Not run — check before use.
local SocialService = game:GetService("SocialService")
local Players = game:GetService("Players")
local player = Players.LocalPlayer
local invitedThisSession = false

local function promptInviteAfterMoment(momentName: string)
	if invitedThisSession then return end
	local ok, canInvite = pcall(SocialService.CanSendGameInviteAsync, SocialService, player)
	if not (ok and canInvite) then return end
	invitedThisSession = true
	local options = Instance.new("ExperienceInviteOptions")
	options.PromptMessage = "Play with a friend: you both get a 15-minute boost"
	options.LaunchData = momentName -- lets you attribute which moment drove the invite
	SocialService:PromptGameInvite(player, options)
end
```

## Second worked example: an obby that leans on co-op instead of memes

**Goal:** a "two-player rope obby" for ages 9+ that must stay Select-eligible and reach D1 12%.

1. **Loop (one sentence):** two players are tied by a rope; they jump through stages together; finishing a world unlocks cosmetics for both.
2. **Solo fallback:** if no partner joins within 20 seconds, pair with a friendly NPC "rope buddy" that follows the player's path. Solo is never blocked.
3. **Pacing:** stage 1 clears in 40–60 seconds; each world has 10 stages (~8–10 minutes), matching the ~10-minute median session.
4. **Shareable moment:** a "perfect sync" jump (both players land within 0.2 s) triggers slow motion and a server banner. Target rate: about one per world.
5. **Return reason:** a daily "rope skin" from a free spin with odds shown; a weekly world released every Friday 17:00 UTC with a second showing on Saturday 09:00 UTC for other time zones.
6. **Friend loop:** after the first world clear, one invite prompt; when a friend joins, both start at the friend's furthest world. No unlock depends on invites.
7. **Safety:** no free text; pairing with strangers uses quick-chat emotes only; partner can be swapped with one button if a player is griefing.
8. **Measures after 2 weeks:** onboarding step 2 (first stage cleared) above 85% of spawns; D1 friend-paired vs solo; perfect-sync rate; weekly world CCU vs weekday baseline. Kill or rework the rope mechanic if paired D1 is not higher than solo.

## Common AI mistakes when designing for Roblox

- **Using mobile benchmarks.** Saying "aim for 40% D1" on Roblox sets an impossible target. Use the Roblox table above.
- **Designing chat-dependent features.** Many players can't chat. Default to actions.
- **Forgetting `PolicyService`.** Any paid random item, trading of paid items or external links must check `PolicyService:GetPolicyInfoForPlayerAsync` and fail closed.
- **Fake scarcity in shops.** "Only 3 left!" on an infinite item is a dark pattern under EU and UK law and erodes trust ([[Dark Patterns and the Law - Regulation Tracker]]).
- **Invite gates.** "Invite 3 friends to unlock" spams children's friend lists and is a social dark pattern.
- **Timers that punish absence.** Wilting crops or decaying pets push kids to log in out of fear; use caps on offline gains instead.
- **Ignoring time zones.** A weekly event at one hour excludes whole regions (India and Japan are the fastest-growing markets).
- **Logging everything as custom events.** Hitting the event-name cap breaks dashboards; use funnels and economy events where they fit.

 Fix: the trend gets the click, the loop gets D7.
- **Social features that require chat.** Fix: emotes, gestures, trades and co-op that work with chat off.
- **Designing a social hangout for kids.** Fix: hangouts are excluded from Kids/Select by default; give the space a game loop.
- **Using others' IP.** Fix: parody the vibe, not the trademark.
- **Bots inflating numbers.** Fix: filter idle accounts before trusting CCU.
- **Spending on ads before D1 is healthy.** Fix: ad users don't count toward discovery signals anyway.

## Checklist

- [ ] Target age decided; game passes maturity labelling for that age
- [ ] Core loop from a proven genre + trend skin + social twist
- [ ] Fun without chat
- [ ] Shareable rare moment with a server-wide announcement
- [ ] Invite prompt after a fun moment; friend join bonus
- [ ] Weekly event template and calendar
- [ ] Creator eligibility done (ID verification, 2SV, Roblox Plus) if targeting under-16s

## FAQ

**Is Roblox still growing?**
DAU fell 9% year on year in Q3 2026 (138M) for the first time, but rose 12% on the quarter and is up about 55% over two years. Growth has moved to India, Japan and Saudi Arabia, while the US and Canada fell (secondary reports).

**What age should I design for?**
Kid-safe by default, with style and humour that teens and young adults like. Among age-checked users, under-13s are about a third and 18+ is about 29% globally.

**Will my game be visible to Roblox Kids and Select accounts?**
Only if it passes maturity labelling and isn't excluded by type (social hangouts, free-form drawing, reward-for-viewing feeds), and you meet creator eligibility (ID verification, 2SV, Roblox Plus). See [[Monetisation Policy, Safety and Age Rules]].

**Can I rely on chat for social features?**
No. Chat needs an age check and is limited to neighbouring age bands. Build social play from actions: trading, gifting, co-op, emotes.

**How fast do I need to ship a trend game?**
Days to a couple of weeks. Meme searches spike and fade fast. Have a loop template ready and swap the skin ([[Trending Genres and Top Games 2025-2026]]).

**Does buying ads help discovery?**
Not directly. Since June 2026, users acquired through ads are excluded from ranking signals. Ads can test a game's retention, but they don't rank it.

**What's a good co-play rate?**
No public benchmark was found. Track the share of sessions with a friend in the server and aim to raise it over time. Friend-joined players should retain better than solo players in your own data.

**Is it OK to parody a meme?**
Parody the vibe and the jokes. Don't use trademarks, show names or characters you don't own. IP takedowns can remove a viral game overnight.

**What D1 retention should a new Roblox game aim for?**
Beat the median first: about 10% D1 and 1.6% D7 (GameAnalytics data). 12%+ D1 is a good start; ~15%+ organic before scaling ads; 20%+ is top-tier. Don't compare with mobile games, where trying a game costs an install.

**Are restock timers and events manipulative?**
Not by themselves. They become manipulative when missing them costs something already earned (crops dying), when paid skips target children, or when scarcity is fake. Give a reason to return, not a fear of leaving.

**Should I send experience notifications?**
Only opt-in, only about something the player started (crop ready, event starting), at most once a day. Ask for opt-in after the player has had a good session, not on first join.

**How do I make an event fair across time zones?**
Run it twice (for example Friday 17:00 UTC and Saturday 09:00 UTC) or make the reward earnable for 48 hours after the live moment.

## Unverified / changes fast

- Roblox retention medians (D1 ~10%, D7 ~1.6%, D30 ~0.5%; top 1% D1 ~22%) come from a secondary summary of GameAnalytics data; the primary report was not read on 2026-12-01.
- `AnalyticsService` method signatures and the custom-event name cap change; check the Creator Hub before shipping the code above.
- Age and DAU figures come from secondary coverage of shareholder letters; quarterly numbers change.
- Kids/Select eligibility rules and the IARC switch may change; re-check the Creator Hub.
- 99 Nights in the Forest peak numbers and AI-made game claims are from press coverage.
- K-factor targets are a rule of thumb, not a Roblox benchmark. Berger and Milkman (2012) and Berger (2013) are cited from knowledge.
- Chat age bands checked 2026-11-28 against Roblox newsroom and press; Roblox says bands may vary by region.

## Real-world references

- [[Platform Policies and Guidelines Directory]]: Roblox Community Standards and creator policy links.
- [[Architecture Case Studies - Games and Roblox]]: how big Roblox games are built.
- [[Talks, Courses and Channels Worth Your Time]]: Roblox Developers Conference (RDC) talks and Roblox YouTube channels.
- Roblox, "Age checks required to chat" (2026-01): https://about.roblox.com/newsroom/2026/01/roblox-age-checks-required-to-chat
- Roblox Creator Hub, Discovery: https://create.roblox.com/docs/production/promotion/discovery
- Roblox investor relations (shareholder letters): https://ir.roblox.com
- Berger, J. and Milkman, K. (2012), "What Makes Online Content Viral?", *Journal of Marketing Research* 49(2): https://doi.org/10.1509/jmr.10.0353 (DOI from knowledge)
- Berger, J. (2013), *Contagious: Why Things Catch On*, Simon & Schuster.

## Sources

- https://s27.q4cdn.com/984876518/files/doc_financials/2025/q4/Q4-2025-Shareholder-Letter.pdf
- https://gamesbeat.com/roblox-stock-rises-20-after-earnings-daily-active-users-up-69-in-q4/
- https://gamesbeat.com/roblox-grows-revenues-in-q3-by-16-but-stock-falls-in-after-hours-trading/ (Q3 2026 figures re-checked 2026-11-28; also https://www.ggrecon.com/articles/roblox-daily-players-fall-q3-2026/)
- https://techcrunch.com/2026/01/07/roblox-now-requires-all-users-globally-to-complete-age-checks-to-access-chat/ (age bands, checked 2026-11-28)
- https://www.mediapost.com/publications/article/419134/q3-roblox-boosts-revenue-bets-on-ai-game-creatio.html
- https://massivelyop.com/2026/10/30/roblox-marks-a-rise-in-revenue-more-gen-ai-games-and-a-chase-for-over-18-users-in-third-quarter-earnings-report/
- https://about.roblox.com/newsroom/2026/06/optimizing-discovery-great-games-reach-millions-players-roblox
- https://create.roblox.com/docs/production/promotion/discovery (checked 2026-11)
- https://about.roblox.com/en-au/newsroom/2026/04/introducing-roblox-kids-and-select-accounts (account tiers; checked 2026-11)
- https://devforum.roblox.com/t/roblox-kids-and-select-new-restrictions-on-reward-driven-media-feeds/4829188
- https://about.roblox.com/newsroom/2025/12/roblox-replay-decoded-search-style
- https://www.ipsos.com/en-us/2025-user-behavior-self-expression-roblox-waves-1-2
- https://gamedevreports.substack.com/p/gameanalytics-key-roblox-and-roblox
- https://naavik.co/digest/predicting-the-next-big-hits-on-roblox/
- https://fortune.com/2025/07/30/roblox-video-game-grow-a-garden-viral-summer-hit/
- https://www.pocketgamer.biz/robloxs-peak-concurrent-user-count-hits-record-474m-as-steal-a-brainrot-and-grow-a-garden-compete
- https://www.pocketgamer.biz/robloxs-steal-a-brainrot-becomes-first-game-to-surpass-25m-concurrent-players
- https://www.gamesradar.com/games/mmo/with-21-million-concurrent-players-roblox-hit-grow-a-garden-is-bigger-than-half-of-steam-combined-but-players-are-already-flooding-another-far-weirder-competitor
- https://www.gameanalytics.com/reports/2025-roblox-report (session bands, maturity ladder; data to July 2025; checked 2026-12-01 via search summary)
- https://create.roblox.com/docs/production/analytics/retention (Roblox retention dashboard; similar-experience benchmarks are not a discovery signal)
- https://create.roblox.com/docs/production/analytics/get-started (AnalyticsService funnels, economy and custom events)

## Related

- [[Player & User Psychology MOC]]
- [[Trending Genres and Top Games 2025-2026]] · [[Discovery and the Algorithm]] · [[Monetisation Policy, Safety and Age Rules]]
- [[Retention Mechanics That Work]] · [[Dark Patterns and Ethical Monetization]] · [[Engagement Metrics and Benchmarks]]
- [[Roblox Development MOC]] · [[Roblox UI References]]
- [[Localisation and Cultural Differences in Motivation]] · [[Community and Moderation Psychology]]
- [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] · [[Analytics, Live Ops and Events]] · [[Building a Roblox Community - Groups, Discord and Update Cadence]] · [[Sleek Game and Roblox UI References]]
