---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, teardown, mobile-games, free-to-play, live-ops]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of top-grossing and most-played mobile games (Royal Match, Candy Crush Saga, Monopoly GO, Pokémon TCG Pocket, Clash Royale, Brawl Stars, Block Blast, Whiteout Survival/Last War, Subway Surfers) with 2025 revenue signals, core loops, live-ops calendars, monetisation and ad models, FTUE beats, what to steal and what to avoid, a mobile game quality bar, a Unity C# event-calendar recipe and the patterns applied to a Roblox game and an indie puzzle game."
use-when: ["designing a mobile game's core loop, meta and live ops", "choosing between IAP, ads or hybrid monetisation for a mobile or Roblox game", "copying a proven event or collection mechanic ethically", "planning the first 10 minutes of a mobile game", "porting a mobile hit pattern to Roblox or an indie PC game"]
stack: [unity, csharp, godot, roblox, ios, android]
level: intermediate
---

# Mobile Game Teardowns

> [!summary] TL;DR
> - **Mobile hits separate a tiny, satisfying core (one match, one board, one 3-minute battle) from a deep meta** (decorating, collecting, upgrading, ranking). The core keeps sessions short; the meta keeps players for months.
> - **Live ops is the product.** Monopoly GO runs overlapping events almost every day; Royal Match layers streak events, team chests and seasonal passes. A small team can copy the *calendar shape* with 3 rotating event types.
> - **Money signals (2025, third-party estimates):** Monopoly GO passed **$6 billion** lifetime player spend in 2025 and was earning about **$200 million a month**; Royal Match earned roughly **$790–810 million** in H1 2025; Pokémon TCG Pocket passed **$1 billion** in about 200 days after launch.
> - **The best-loved mechanics are generous and social** (free daily packs in Pokémon TCG Pocket, team help in Royal Match, sticker trading in Monopoly GO); the most criticised are friction-to-sell (trade tokens in TCG Pocket, removed in 2025 after backlash) and paid randomness.
> - **For a solo or small team:** copy hybrid-casual (Block Blast, Subway Surfers) for ads, or puzzle + light meta (Royal Match style) for IAP; don't copy 4X spending depth.
> - Read [[Mobile Game Trends 2025-2026]] for the market and [[Dark Patterns and Ethical Monetization]] before copying any monetisation.

## Use this note when

- You are designing a mobile game (or a Roblox game that plays like one) and want proven loops to study.
- You need to decide between ads, IAP and hybrid monetisation.
- You are planning a live-ops calendar or event system.
- **Read instead:** the market and trend picture → [[Mobile Game Trends 2025-2026]]; mobile game UI screens → [[Mobile Game UI References]]; ad mediation and placement → [[Mobile Ad Monetisation]]; IAP plumbing → [[In-app Purchases and Subscriptions]]; Roblox games → [[Gaming and Social App Teardowns]] (games section); juice and polish → [[Game Feel and Juice]].

**Block order:** What it is · Who plays · Business model & numbers · Core loop · Meta · Hook features (with psychology) · Live ops · FTUE · UI look · Tech (gk) · What to steal · What to avoid. Marks: (v) official page, (3p) third-party estimate, (gk) general knowledge, **unverified**. Revenue figures are app-store spend estimates from analytics firms, not company accounts.

---

## Comparison table

| Game | Genre | Session | Money model | 2025 signal (3p) | Top hook | Main criticism |
|---|---|---|---|---|---|---|
| Royal Match (Dream Games) | Match-3 + decorating | 2–5 min | IAP (coins, boosters, pass); no forced ads (gk) | ~$790–810M player spend H1 2025; top-grossing casual game June 2025 | Fast, polished levels; King's tasks; team chests | Hard-level spikes |
| Candy Crush Saga (King) | Match-3 | 2–5 min | IAP + lives; some ads (gk) | Still a top earner (gk) | Thousands of levels; social map | Lives/energy friction |
| Monopoly GO (Scopely) | Dice-roll board + collection | 1–10 min | IAP (dice, packs); events | **$6B lifetime** in 2025; ~$200M/month | Sticker albums + overlapping events | Event intensity; randomness |
| Pokémon TCG Pocket (Creatures/DeNA) | Card collecting + light battles | 1–5 min | IAP (pack hourglasses, premium pass) | **>$1B in ~200 days** after Oct 2024 launch | Free daily packs + "wonder pick" + flair | Trade tokens (removed 2025) |
| Clash Royale (Supercell) | Real-time 1v1 card battler | 3–4 min | IAP (pass, gems, cosmetics) | Revived in 2025 per press (3p) | Short, tense PvP; trophy road | Card-level pay-to-progress |
| Brawl Stars (Supercell) | Team arena shooter | 2–3 min | IAP (pass, skins, brawlers) | Big 2024–2025 resurgence (gk) | Many modes; brawler collection; creator codes | Monetisation complexity |
| Block Blast (Hungry Studio) | Block puzzle (hybrid-casual) | 1–10 min | Ads (interstitial + rewarded) + some IAP (gk) | Among the most downloaded games 2024–2025 (3p) | Simple, endless, satisfying clears | Ad frequency |
| Whiteout Survival / Last War | 4X strategy | Many short check-ins | Heavy IAP | Among top grossers 2024–2025 (3p) | Base building + alliances; ads that show a mini-game | Misleading ads; extreme spend depth |
| Subway Surfers (SYBO) | Endless runner | 1–3 min | Ads + IAP (gk) | Still a top download (gk) | Instant fun; world tour updates | Ads |

---

## Royal Match

**What it is.** A match-3 game where you help King Robert restore a castle (gk). Built by Dream Games (Istanbul), founded by former Peak Games staff.

**Who plays.** Broad casual audience, many adults 25–55 (gk).

**Business model & numbers (3p).** IAP: coins (for boosters and extra moves), bundles, a seasonal pass (Royal Pass). Estimates put H1 2025 player spend at about **$788–813 million** (AppMagic-based reports, up ~15% year over year), and it was the top-grossing casual mobile game worldwide in June 2025 (~$117M IAP that month). Reported to avoid interstitial ads (gk).

**Core loop.** Play a level (2–5 min) → win stars → spend stars on castle tasks → unlock next area → repeat.

**Meta.** Castle areas, collections, team (clan), events.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Extremely fast animations and short levels | Low friction; "one more" | Flow; low effort |
| Clear "Hard" / "Super Hard" level labels | Sets expectations; makes wins feel big | Attribution; challenge |
| Win streak boosters (start with power-ups after consecutive wins) | Rewards continuing; loss aversion on the streak | Endowment; loss aversion |
| Team chests and lives sharing | Social cooperation | Relatedness; reciprocity |
| King's Nightmare / bonus mini-modes | Variety | Novelty |
| Limited-time events (races, collect X) | Fresh goals every few days | Goal gradient; scarcity |

**Live ops (gk).** Rotating events every few days: collection races against other players, team events, seasonal pass, special-level events.

**FTUE (gk).** Straight into a level within seconds; first levels are near-impossible to lose; castle task introduced after a few wins; team features unlocked later.

**UI look.** Bright, high-saturation art; big tactile buttons; bouncy, short animations; a single clear "Level X" play button on the home screen.

**What to steal.**
- **Speed as a feature**: cut every transition to under ~300 ms. **M**.
- **Win-streak power-ups**: a small benefit for consecutive wins, lost on a loss (keep it gentle). **S**.
- **Labelled hard levels**. **S**. See [[Difficulty, Flow and Frustration Design]].
- **Team help** (send lives) as the first social feature. **M**.

**What to avoid.** Using hard-level spikes purely as monetisation walls; measure fail-to-quit.

---

## Candy Crush Saga

**What it is.** The defining match-3 (King, 2012) with thousands of levels on a saga map.

**Business model (gk).** IAP: boosters, extra moves, lives; gold bars; some ads; seasonal pass.

**Core loop.** Map → level → win/fail → lives regenerate over time.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Saga map with friends' avatars on levels | See where friends are | Social comparison (close, upward) |
| Lives (5, regenerate ~30 min each, gk) | Natural session end; return trigger | Appointment mechanic |
| Asking friends for lives | Social spread | Reciprocity |
| Huge content library | Always more | Completion drive |
| Sugar-crush celebration at level end | Juice | Delight |

**What to steal.** The **map with friends' positions** — it's a near-me leaderboard in disguise (see [[Competition, Leaderboards and Social Comparison]]). **M**.

**What to avoid.** Hard energy gates in 2026: players and regulators are less tolerant; prefer soft limits.

---

## Monopoly GO

**What it is.** A Monopoly-themed dice game: roll to move around a board, earn money, build landmarks, attack/heist other players, collect sticker albums (Scopely/Hasbro, launched 2023).

**Business model & numbers (3p).** IAP for dice rolls, packs and event boosts. Sensor Tower: passed **$6 billion** lifetime player spending during 2025, in record time; Scopely said it still earned about **$200 million per month**. One ranking put H1 2025 at ~$683M (sources vary by method).

**Core loop.** Roll dice (multiplier choice) → land on tiles → earn cash / shutdown / heist → build landmarks → next board.

**Meta.** Sticker albums (sets across a season), events, tournaments, partner events.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Roll multiplier** (×1 to ×1,000+) | Risk/reward choice; big moments | Agency; variable reward |
| Sticker albums with trading among friends | Collection + social trading; Facebook groups form around it | Completion; reciprocity |
| Overlapping events (tournaments, partner events, racing) | Always something urgent | Goal gradient; FOMO |
| Shutdowns and heists on friends | Light social conflict | Social status |
| Golden sticker trading events | Scarcity drives social spikes | Scarcity |
| Dice regenerate over time + free dice links | Return triggers; social media posts | Appointment; reciprocity |

**Live ops (gk).** Multiple concurrent events with hour-level schedules; event milestones give dice; tournaments are short (hours). It's the extreme end of live ops intensity.

**What to steal.**
- **Collection albums with duplicates you can trade** to friends. **M–L**. Players form communities to trade (free marketing).
- **A risk dial** the player controls (multiplier), as long as it's not paid randomness. **S–M**.

**What to avoid.** Event intensity that makes players feel they must check in hourly; for minors this conflicts with 2025–2026 guidance (see [[Dark Patterns and the Law - Regulation Tracker]]). Paid packs with random stickers: clear odds, and avoid for children.

---

## Pokémon TCG Pocket

**What it is.** A mobile collecting game for digital Pokémon cards with light battles (Creatures Inc. and DeNA, launched October 2024).

**Business model & numbers (3p).** IAP for pack hourglasses and a premium pass. Reported to pass **$1 billion** in about 200 days; first-half-year figures are reported differently by different firms ($488M H1 2025 in one ranking; $915M in its first half-year in another — different windows).

**Core loop.** Open 2 free packs a day (timers) → see card reveal → add to collection → build decks → battle (optional).

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Free daily packs** with a tactile tear animation | Daily habit; anticipation | Variable reward; habit cue |
| Full-art "immersive" cards with 3D parallax | The card itself is the reward | Aesthetics; delight |
| Wonder Pick (pick a random card from someone else's opened pack) | Social content without chat | Curiosity; social proof |
| Collection book with completion percent | Completion drive | Zeigarnik effect |
| Light, fast battles | Use for cards, not a grind | Competence |

**The trade token story (3p).** Trading launched in January 2025 with "trade tokens" earned by discarding cards; players hated it. Developers announced in March 2025 that trade tokens would be removed; trades were paused from **2025-07-24** and the reworked system launched **2025-07-29**, using **Shinedust** instead and converting tokens; a wishlist feature was added. Token exchange in the shop runs until **2026-07-30** per Bulbapedia.

**Lesson.** A feature people wanted (trading) was wrapped in friction designed to protect pack sales. The backlash cost goodwill for months. **If friction exists only to sell more, players notice.**

**What to steal.**
- **Two free openings a day** with a satisfying reveal. **M**.
- **Wonder Pick-style social content** that needs no chat (great for young audiences). **M**.
- **Make the collectible beautiful**; the reveal is the reward.

**What to avoid.** Artificial friction on social features; trade restrictions that feel designed to sell packs.

---

## Clash Royale

**What it is.** Real-time 1v1 card battler on a small arena; 3-minute matches (Supercell, 2016).

**Business model (gk).** IAP: Pass Royale, gems, cosmetics (tower skins, emotes), card upgrades.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| 3-minute matches with double elixir at the end | Short, tense, decisive | Flow; peak-end |
| Trophy road with rewards along the way | Visible progression even through losses | Goal gradient |
| Emotes (no chat with opponents) | Expression without toxicity | Relatedness; safety |
| Clans with card requests/donations | Daily social habit | Reciprocity |
| Seasonal arenas and balance changes | Meta shifts keep it fresh | Novelty |

**What to steal.** **Emotes instead of chat** for PvP (works for children and reduces toxicity), **clan donations** as a daily ritual, and **trophy roads** that reward climbing. **M**.

**What to avoid.** Card levels that let spenders beat better players; players call it pay-to-win (gk). If skill is the product, keep power purchasable only slowly or not at all.

---

## Brawl Stars

**What it is.** Team arena shooter with many 2–3 minute modes (Supercell, global 2018).

**Business model (gk).** Brawl Pass, skins, brawlers; creator codes share revenue with content creators.

**Hook features.** Many modes rotating on a schedule (variety without overload), brawler collection with distinct identities, **Supercell Creator Codes** (players enter a creator's code; the creator gets a share of purchases), ranked mode, frequent big updates with animated trailers.

**What to steal.**
- **Creator codes**: pay creators a share of purchases from their audience; it aligns YouTubers/TikTokers with your game. On Roblox, compare affiliate links and creator programmes in [[Gaming Companion and Creator Economy Teardowns]]. **M**.
- **Mode rotation** on a visible schedule. **S–M**.

**What to avoid.** Too many currencies; Supercell itself simplified Brawl Stars' economy in past updates (gk).

---

## Block Blast

**What it is.** A Tetris-like block placement puzzle on an 8×8 grid; no time pressure (Hungry Studio).

**Business model (gk).** Mostly ads (interstitial between games, rewarded ads for continues), some IAP to remove ads.

**Hook features.** No timer (relaxing), satisfying multi-line clear combos with sound and screen effects, instant restart, playable offline, playable one-handed.

**What to steal.** For a small team: **one perfect mechanic + juice + instant restart + ads with remove-ads IAP**. This is the hybrid-casual recipe from [[Mobile Game Trends 2025-2026]]. **S–M**.

**What to avoid.** Interstitials after every round; use caps (see the ad pacing table in the trends note and [[Mobile Ad Monetisation]]).

---

## Whiteout Survival and Last War (4X)

**What they are.** 4X strategy games (Century Games; FirstFun) with base building, heroes, alliances and server-wide wars (gk).

**Business model.** Very deep IAP (packs, hero shards, speed-ups), VIP levels; among top grossers in 2024–2025 (3p).

**Notable marketing pattern.** Ads show a simple puzzle or runner mini-game ("pull the pin", "gate runner") that is only a small part of the actual game (gk). The UK ASA and other regulators have ruled against misleading game ads in the past (gk); app stores also police this.

**What to steal.** **Alliance mechanics** (help timers, shared goals) as a social glue. **L**.

**What to avoid.** Misleading ads, and spend depth that has no ceiling. Not a model for small teams or young audiences.

---

## Subway Surfers

**What it is.** Endless runner (SYBO, 2012), still among the most downloaded games (gk).

**Hook features.** Instant play, three lanes, swipes, hoverboard "second chance", **World Tour** updates that move the setting to a new city regularly (cheap novelty), characters and boards to collect.

**What to steal.** **Cheap re-skins as events** (new city, new palette, new collectibles) to refresh an evergreen core. **S–M**.

---

## Cross-cutting patterns

| Pattern | Seen in | Effort | Ethical guardrail |
|---|---|---|---|
| Short core + deep meta | Royal Match, Candy Crush, TCG Pocket | M | Meta progress from play, not only purchases |
| Free daily reward with a reveal | TCG Pocket, many | S | Forgiving if missed |
| Collection albums | Monopoly GO, TCG Pocket | M–L | Odds shown; no paid random for minors |
| Team/clan help | Royal Match, Clash Royale | M | Moderation; emotes over chat for kids |
| Overlapping events | Monopoly GO | L | Avoid hourly pressure; quiet hours |
| Win streak benefits | Royal Match | S | Gentle; no paid streak protection pressure |
| Creator codes | Brawl Stars | M | Disclose sponsorship |
| Hybrid ads + remove-ads IAP | Block Blast, Subway Surfers | S | Ad caps; no ads for children's audiences with personalisation |
| Emotes not chat | Clash Royale | S | Great default for mixed ages |
| Cheap themed re-skins | Subway Surfers | S–M | — |

## First 10 minutes compared (FTUE beat sheets, gk)

| Minute | Royal Match / Candy Crush | Pokémon TCG Pocket | Clash Royale / Brawl Stars | Block Blast / Subway Surfers |
|---|---|---|---|---|
| 0:00–0:10 | Splash → first board already playable | Short intro → first pack opening | Short tutorial match vs bot | Board/run starts immediately |
| 0:10–1:00 | Two near-unlosable levels; big celebrations | Card reveal, collection book shown | Win the tutorial match | First combo/score; restart button visible |
| 1–3 min | First meta task (spend stars) | Second pack; Wonder Pick introduced | Trophy road and first chest | High score shown; first ad usually **not** yet |
| 3–5 min | Boosters introduced as gifts | Deck building prompt; first battle vs AI | Real matchmaking vs similar new players/bots | First interstitial after several rounds (genre norm) |
| 5–10 min | Daily goals, first event teaser | Missions list; next free pack timer | Clan invite prompt, pass preview | Characters/skins shop shown, no pressure |

**Common thread:** the player *does the core action* within seconds, wins early, and meets the meta only after a few wins. Monetisation is visible but not pushed in minutes 0–5. Compare with the Roblox first 60 seconds in [[Onboarding Patterns That Work]].

## Live-ops cadence compared (gk)

| Game | Event length | Overlap | Pass length | Content cost |
|---|---|---|---|---|
| Monopoly GO | Hours to days | Many at once | Album season ~ weeks | High (art + tuning) |
| Royal Match | 1–7 days | 2–4 at once | ~1 month | Medium |
| TCG Pocket | Weekly events; new sets roughly monthly | Few | ~1 month | High (cards) |
| Clash Royale / Brawl Stars | Rotating modes daily/weekly; seasons | Few | ~1 month | Medium–high |
| Subway Surfers | World Tour every few weeks (gk) | One | Season | Low–medium (re-skin) |

**Small-team rule of thumb:** one event at a time, 3 event *templates* that reuse systems (race, collect, team goal), a monthly pass only if you can ship a new reward track every month without crunch.

## What great looks like (mobile game quality bar)

1. First interaction within **5 seconds** of the first launch; first win within 60 seconds.
2. Transitions under ~300 ms; no loading screen between levels.
3. Every action has juice (sound, particles, haptics) — see [[Game Feel and Juice]].
4. A session can end naturally within 3–5 minutes without losing progress.
5. Monetisation never blocks the first 10 minutes; odds disclosed for any random purchase.
6. Ads (if any) are capped, never interrupt a level, and a remove-ads purchase exists.
7. Social features work without chat (emotes, help requests).
8. Live ops has a visible calendar; events never require hourly check-ins.
9. Works offline for the core loop where possible.
10. Clear refund, age and privacy information; minors' defaults per [[Designing for Children and Teens - Developmental Psychology]].

## Build recipe: a rotating event calendar (Unity, C#)

Not run — check before use. Server time should come from your backend; device time can be changed by players.

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

public enum EventKind { CollectionRace, TeamChest, DoubleRewards }

[Serializable]
public class LiveEvent
{
    public string Id;
    public EventKind Kind;
    public DateTime StartUtc;
    public DateTime EndUtc;
    public bool IsActive(DateTime nowUtc) => nowUtc >= StartUtc && nowUtc < EndUtc;
}

public static class EventCalendar
{
    // A repeating 14-day cycle of three event types with gaps (no "always on" pressure).
    // Day offsets: [start, length in days]
    static readonly (EventKind kind, int startDay, int lengthDays)[] Cycle =
    {
        (EventKind.CollectionRace, 0, 3),
        (EventKind.DoubleRewards,  4, 2),
        (EventKind.TeamChest,      7, 4),
        (EventKind.CollectionRace, 11, 2),
    };

    public static readonly DateTime CycleEpochUtc = new DateTime(2026, 1, 5, 10, 0, 0, DateTimeKind.Utc); // a Monday 10:00 UTC
    const int CycleDays = 14;

    public static List<LiveEvent> EventsAround(DateTime nowUtc, int cyclesAhead = 1)
    {
        var list = new List<LiveEvent>();
        int cycleIndex = (int)Math.Floor((nowUtc - CycleEpochUtc).TotalDays / CycleDays);
        for (int c = cycleIndex - 1; c <= cycleIndex + cyclesAhead; c++)
        {
            var cycleStart = CycleEpochUtc.AddDays(c * CycleDays);
            foreach (var (kind, startDay, lengthDays) in Cycle)
            {
                var start = cycleStart.AddDays(startDay);
                list.Add(new LiveEvent
                {
                    Id = $"{kind}-{start:yyyyMMdd}",
                    Kind = kind,
                    StartUtc = start,
                    EndUtc = start.AddDays(lengthDays),
                });
            }
        }
        return list.OrderBy(e => e.StartUtc).ToList();
    }

    public static LiveEvent Current(DateTime serverNowUtc) =>
        EventsAround(serverNowUtc).FirstOrDefault(e => e.IsActive(serverNowUtc));

    public static LiveEvent Next(DateTime serverNowUtc) =>
        EventsAround(serverNowUtc).FirstOrDefault(e => e.StartUtc > serverNowUtc);
}
```

Show "Next event: Team Chest in 2 days" on the home screen. The gaps are deliberate: they give players permission to take a break.

## Worked example: Royal Match and TCG Pocket patterns in a Roblox puzzle-collect game

**Idea:** a Roblox game where players solve short tile puzzles to earn card packs of cute creatures; ages mostly 9–14.

| Steal | From | Roblox spec |
|---|---|---|
| Short levels, instant restart | Royal Match | 60–120 s puzzle boards; failure restarts in 1 s |
| Labelled hard levels + free booster | Royal Match | Every 10th level is "Hard", gives a free hint |
| Two free packs a day with a reveal | TCG Pocket | Pack opening with card flip, rarity glow, sound; timers 12 h each; missed packs bank up to 2 |
| Collection book with completion | TCG Pocket | Book UI per set; completion rewards cosmetic frames |
| Emotes not chat for co-op | Clash Royale | Many players can't chat after Roblox age checks; quick emotes in co-op puzzles |
| Rotating events with gaps | Monopoly GO (toned down) | The 14-day calendar above, ported to Luau using `os.time()` on the server |

**Monetisation:** game pass for an extra daily pack slot; developer products for **specific** creature bundles shown in full (no paid random packs, given Roblox's paid random item rules and the young audience). See [[Monetisation Policy, Safety and Age Rules]].

## Worked example 2: an indie premium puzzle game on Steam and mobile

**Idea:** a premium ($4.99) block-puzzle game with a 120-level campaign and a daily puzzle; no IAP on PC; mobile has a free demo of 20 levels and a one-time unlock.

| Steal | From | Spec |
|---|---|---|
| One perfect mechanic + juice | Block Blast | Satisfying line clears with layered audio and screen shake |
| No timer, relaxing pace | Block Blast | Optional "zen" mode with no fail |
| Daily puzzle + share | Wordle ([[Gaming and Social App Teardowns]]) | Spoiler-free emoji share grid |
| Cheap themed updates | Subway Surfers | Free seasonal palette and level pack every 3 months |
| Friends' positions on the map | Candy Crush | Steam friends' best scores shown on level nodes |

**Why premium:** for a small team, a one-time price avoids the live-ops treadmill. See [[Monetisation for Premium PC Games]] and [[Publishing Indie Games]].

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Copying Monopoly GO's event density for a 1-person team | Can't sustain content; burnout | 3 event types on a fixed cycle with gaps |
| Paid random packs in a game for kids | Platform rules and law | Specific items; free randomness in play |
| Energy timers blocking the first session | Kills D1 | No gates before the first 10–15 minutes |
| Interstitial after every round | Uninstalls; poor reviews | Caps and rewarded ads; remove-ads IAP |
| Device time for events | Players change the clock | Server time |
| Chat-dependent co-op | Many young players can't chat | Emotes, pings |
| 4X-style spend depth in a casual game | Feels predatory | Spending ceilings; cosmetics |
| Misleading "mini-game" ads | Store and ad-regulator action | Show real gameplay |

## Pitfalls

- **Copying the meta before the core is fun.** Test the 3-minute core alone first.
- **Too many currencies.** Two (soft + hard) is plenty for most games.
- **Events without new content** feel like chores.
- **Ignoring the ad SDK's privacy settings** for children and EU/UK users ([[Mobile Ad Monetisation]]).
- **Soft-launch skipped.** Test retention gates in a few markets first ([[Mobile Game Trends 2025-2026]] soft-launch table).

## FAQ

**IAP or ads for a first mobile game?** Ads + remove-ads IAP for hybrid-casual; IAP only works if you have a deep meta and live ops.

**How many events should run at once?** For a small team, one at a time with gaps. Large studios run several.

**Are collection albums okay?** Yes when cards come from play and any paid random purchase shows odds — and not for children.

**What made Pokémon TCG Pocket so successful?** Brand, beautiful cards, free daily packs, fast battles and social features without chat (gk analysis).

**Should I add PvP?** Only if matches are short and matchmaking is fair; otherwise asynchronous competition (leaderboards, ghosts) is easier.

**How do I port a mobile hit to Roblox?** Keep the core and the reveal moments; replace paid randomness with specific items or game passes; use emotes; design for a younger audience.

## Unverified / changes fast

- All revenue figures are third-party estimates (Sensor Tower, AppMagic, Appfigures) reported in 2025 press; methods differ.
- Royal Match ad policy, Candy Crush life timers, Block Blast monetisation, 4X ad practices and Supercell details are general knowledge as of 2026-12-01.
- TCG Pocket trade-system dates come from press and Bulbapedia; details of higher-rarity trading rules after July 2025 are **unverified**.
- Clash Royale's 2025 revival is from press headlines (3p), not verified in detail.

## Real-world references

- [[Mobile Game Trends 2025-2026]] — benchmarks, soft-launch gates, ad pacing.
- [[Mobile Game UI References]] — screens from these genres.
- [[Reference Repos - Godot, Unity and Indie Games]] — open-source games to study.
- [[Architecture Case Studies - Games and Roblox]] — live-ops and backend structure.

## Sources

- https://sensortower.com/blog/monopoly-go-app-revenue-milestone — Monopoly GO $6B lifetime, ~$200M/month (3p, checked 2026-12-01).
- https://www.scopely.com/en/news/sensor-tower-scopelys-monopoly-go-hit-6-billion-revenue-milestone-in-2025-in-record-time — milestone (checked 2026-12-01).
- https://gamedevreports.substack.com/p/weekly-gaming-reports-recap-september-7f2 — Royal Match H1 2025 ~$788M (3p, checked 2026-12-01).
- https://respawn.outlookindia.com/amp/story/gaming/gaming-news/honor-of-kings-tops-highest-grossing-mobile-games-of-2025 — H1 2025 rankings (3p, checked 2026-12-01).
- https://www.statista.com/statistics/1265335/top-grossing-casual-gaming-titles — Royal Match June 2025 (3p, checked 2026-12-01).
- https://www.pocketgamer.biz/tags/milestone/?page=2 — TCG Pocket $1B in ~200 days (3p, checked 2026-12-01).
- https://www.nintendolife.com/news/2025/03/pokemon-tcg-pocket-update-to-remove-trade-tokens-following-player-feedback and https://bulbapedia.bulbagarden.net/wiki/Trade_token — trade token removal and dates (3p, checked 2026-12-01).

## Related

- [[App Teardowns MOC]] · [[Gaming and Social App Teardowns]] · [[Consumer and Cool App Teardowns]] · [[Feature Ideas Bank]]
- [[Mobile Game Trends 2025-2026]] · [[Core Loops, Progression and Rewards]] · [[Retention Mechanics That Work]] · [[Difficulty, Flow and Frustration Design]]
- [[Mobile Ad Monetisation]] · [[In-app Purchases and Subscriptions]] · [[Mobile Game UI References]] · [[Game Feel and Juice]]
- [[Dark Patterns and Ethical Monetization]] · [[Designing for Children and Teens - Developmental Psychology]]
