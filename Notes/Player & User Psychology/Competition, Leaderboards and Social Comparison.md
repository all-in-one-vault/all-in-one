---
created: 2026-12-01
updated: 2026-12-01
tags: [psychology, leaderboards, competition, ranked, social]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "How to design leaderboards, leagues, ranks and social comparison that motivate most users instead of only the top 1%: comparison psychology, board types (global, friends, relative, bucketed leagues, seasonal), ranked-mode anxiety, visible rank vs hidden skill rating, cooperation vs competition, cheating and fairness, with Luau, TypeScript and SQL code and Roblox and Discord bot examples."
use-when: ["adding a leaderboard, league or ranked mode to a game, app or Discord bot", "a global leaderboard is demotivating new players", "designing Duolingo-style weekly leagues or seasonal ranks", "choosing between Elo/Glicko ratings and a visible rank ladder", "deciding whether to make a feature competitive or cooperative"]
stack: [roblox, luau, typescript, sql, discord-js]
level: intermediate
verified: 2026-12-01
---

# Competition, Leaderboards and Social Comparison

> [!summary] TL;DR
> - **A single global leaderboard motivates the top ~1% and demotivates everyone else.** Most players should see a board where they can realistically move up: friends, "players near you", or a small bucketed league (about 20–50 people).
> - **Weekly leagues with promotion and demotion** (Duolingo-style) are the strongest general-purpose pattern: small groups, a fresh start each week, a clear target ("top 10 move up").
> - **Separate the visible rank from the hidden skill rating.** Use Glicko-2/TrueSkill/Elo for matchmaking, and show a friendlier rank that mostly goes up, with loss protection at low tiers.
> - **Competition works for people motivated by achievement and status; cooperation works for more people.** Offer team or community goals alongside rankings, and never make ranking the only path to rewards.
> - **Fairness first:** server-authoritative scores, outlier checks, and separate boards for paid boosts and assists. A cheated board destroys the motivation of everyone below the cheater.
> - **Watch the harms:** ranking anxiety, burnout from "grinding to keep my spot", and children comparing themselves publicly. Offer opt-outs and hide exact ranks where they add stress.

## Use this note when

- You are adding any leaderboard: high score, speedrun, XP, messages sent in a Discord server, steps walked, lessons done.
- You are building a ranked mode or matchmaking and need the rank ladder and loss rules.
- A leaderboard exists and engagement dropped, or new users say "I can never catch up".
- You are deciding between competitive and cooperative designs for a feature.
- **Read instead:** storage and code for Roblox global boards → [[Global Leaderboards with OrderedDataStore]]; motivation types → [[Player Motivation Models]]; retention mechanics in general → [[Retention Mechanics That Work]]; anti-cheat engineering → [[Common Roblox Exploits and How to Stop Them]]; the UI of leaderboards → [[UI Patterns That Keep Users]] (paginated leaderboard pattern).

## 1. The psychology

### 1.1 Social comparison theory

Festinger (1954) proposed that people evaluate themselves by comparing with others, especially when no objective standard exists.

| Comparison | Effect | Design use |
|---|---|---|
| **Upward, close** (someone slightly better) | Motivating: "I can reach that" | Show the next 1–3 people above you and the gap |
| **Upward, far** (top of a global board) | Often demotivating: "I'll never get there" | Show it as aspiration, not as the default view |
| **Downward** (someone slightly worse) | Feels good; reduces effort if overused | Show a few below you for safety, not as the focus |
| **Self-comparison** (you vs past you) | Motivating for most people, no losers | "Personal best", weekly progress charts |

Garcia, Tor and Schiff (2013) describe the **"N-effect"**: competitors try less hard as the number of competitors grows. A race against 10 people feels winnable; against 10,000 it does not. This is the strongest argument for small boards.

### 1.2 Who likes competition

From [[Player Motivation Models]]: Quantic Foundry's "Competition" motivation is one of the most variable between players and is lower on average for women and older players in their published data (gk). Bartle's "Killers" and "Achievers" respond to rankings; "Socialisers" and "Explorers" much less. In Self-Determination Theory terms, rankings feed **competence** when progress is visible and achievable, and undermine **autonomy** and **relatedness** when they feel compulsory or set people against friends.

**Implication:** make competition *available*, not *mandatory*. Rewards that matter should be reachable without ranking high.

### 1.3 Status, loss aversion and the fear of dropping

- **Status** is a strong motivator (Octalysis "social influence"). Visible tiers (Bronze → Diamond) and badges give status without requiring #1.
- **Loss aversion** makes demotion feel about twice as bad as promotion feels good. Use it carefully: the threat of demotion drives engagement in leagues, but harsh demotion causes quitting.
- **Endowed progress:** placing new users in a tier with a partly filled bar increases effort (Nunes and Drèze 2006).

### 1.4 Competition vs cooperation

Meta-analyses in education (Johnson and Johnson, many studies since the 1980s) found cooperative goal structures generally produce higher achievement and better relationships than competitive or individual ones (from knowledge). In games, cooperative goals (raids, community events, server-wide progress bars) retain socialisers that rankings lose.

| Design | Best for | Risk |
|---|---|---|
| Individual ranking | Achievers, competitive players | Demotivates the majority; cheating incentive |
| Team vs team | Social + competitive players | Toxicity toward weak teammates |
| Cooperative community goal | Most people | Free-riding; needs visible individual contribution |
| Self-competition (personal bests) | Everyone | Less social buzz |
| Mixed (team score made of personal bests) | Broad audiences | More UI to explain |

## 2. Leaderboard types

| Type | What it shows | Who it motivates | Example (gk) |
|---|---|---|---|
| Global all-time | Top N ever | The top 0.1–1% | Arcade high scores |
| Global seasonal/weekly | Top N this period | Active top players; fresh starts help | Many Roblox games' weekly boards |
| Friends | You among friends | Most players; social | Mobile games with friend lists, Strava segments among followers |
| **Relative ("near me")** | ± 3–5 places around you | Everyone; shows a reachable target | Many mobile games' "your rank" view |
| **Bucketed league** | You among ~20–50 similar players | Most players; small N | Duolingo leagues |
| Percentile | "Top 12%" | Players far from the top | Fitness apps, Chess.com percentile (gk) |
| Category/niche | Best at one thing (fastest stage 7, most fish of type X) | Specialists; many chances to be #1 | Speedrun categories, Steam achievements % |
| Guild/clan/server | Groups compete | Socialisers + competitors | Clash of Clans clan wars |

**Default recommendation:** relative or bucketed by default, global as a separate tab, plus a personal-best view. Add category boards cheaply to give many players a "best at something" moment.

### 2.1 Bucketed weekly leagues (the Duolingo pattern)

Duolingo publicly describes weekly leagues where learners compete in groups and the top performers move up a league while the bottom move down; the top 10 in Diamond can qualify for the Diamond Tournament (Duolingo blog). Third-party guides report about 30 people per group and promotion counts that shrink as tiers rise (unverified details).

Design parameters (starting values):

| Parameter | Start value | Notes |
|---|---|---|
| Group size | 30 | 20–50 works; smaller = more "winnable" |
| Season length | 7 days, ending at a fixed UTC time | Show local time; see the time-zone table in [[Localisation and Cultural Differences in Motivation]] |
| Promotion | Top 7–10 of 30 (lower tiers more generous) | New players should promote in their first week |
| Demotion | Bottom 3–5 of 30, none in the first 2 tiers | Never demote out of the starting tier |
| Matching | By tier, then by join time or recent activity | Put active players with active players to avoid "ghost" groups |
| Inactive players | Remove after 1 week of zero activity | Ghosts make leagues feel dead |
| Rewards | Cosmetic + small currency; tier badge | Avoid big power rewards |

Psychology checks:
- Most people in a group should have a realistic chance of promotion in their first two weeks.
- Show "XP needed to reach the promotion zone" rather than the gap to #1.
- Let people opt out of leagues. Duolingo offers a way to hide or leave leaderboards in settings (gk; check current UI).

### 2.2 TypeScript: assign players to league groups

Not run — check before use.

```ts
// leagues.ts — weekly bucketing with promotion/demotion.
export type Tier = 0 | 1 | 2 | 3 | 4 | 5; // 0 = Bronze ... 5 = Diamond

export interface Member {
  userId: string;
  tier: Tier;
  weeklyScore: number;
  activeDaysLast14: number;
}

export interface Group { id: string; tier: Tier; members: string[] }

const GROUP_SIZE = 30;
const PROMOTE: Record<Tier, number> = { 0: 10, 1: 10, 2: 8, 3: 7, 4: 7, 5: 0 };
const DEMOTE: Record<Tier, number>  = { 0: 0, 1: 0, 2: 5, 3: 5, 4: 5, 5: 5 };

export function buildGroups(members: Member[], weekId: string): Group[] {
  const groups: Group[] = [];
  const byTier = new Map<Tier, Member[]>();
  for (const m of members) {
    if (m.activeDaysLast14 === 0) continue; // drop ghosts
    const list = byTier.get(m.tier) ?? [];
    list.push(m);
    byTier.set(m.tier, list);
  }
  for (const [tier, list] of byTier) {
    // Sort by activity so active players share groups.
    list.sort((a, b) => b.activeDaysLast14 - a.activeDaysLast14);
    for (let i = 0; i < list.length; i += GROUP_SIZE) {
      const slice = list.slice(i, i + GROUP_SIZE);
      // Fold a tiny last group into the previous one.
      if (slice.length < GROUP_SIZE / 3 && groups.length && groups[groups.length - 1].tier === tier) {
        groups[groups.length - 1].members.push(...slice.map(m => m.userId));
      } else {
        groups.push({ id: `${weekId}-${tier}-${i / GROUP_SIZE}`, tier, members: slice.map(m => m.userId) });
      }
    }
  }
  return groups;
}

export function settleGroup(group: Group, scores: Map<string, number>): Map<string, Tier> {
  const ranked = [...group.members].sort((a, b) => (scores.get(b) ?? 0) - (scores.get(a) ?? 0));
  const next = new Map<string, Tier>();
  const scaledPromote = Math.round(PROMOTE[group.tier] * ranked.length / GROUP_SIZE);
  const scaledDemote = Math.round(DEMOTE[group.tier] * ranked.length / GROUP_SIZE);
  ranked.forEach((userId, idx) => {
    const score = scores.get(userId) ?? 0;
    let tier = group.tier;
    if (idx < scaledPromote && score > 0 && tier < 5) tier = (tier + 1) as Tier;
    else if (idx >= ranked.length - scaledDemote && tier > 0) tier = (tier - 1) as Tier;
    next.set(userId, tier);
  });
  return next;
}
```

Note the `score > 0` rule: nobody promotes for doing nothing in a half-empty group.

## 3. Ranked modes: hidden rating vs visible rank

### 3.1 Rating systems

| System | Strength | Notes |
|---|---|---|
| Elo | Simple; one number | Slow for new players; no uncertainty |
| Glicko-2 | Adds rating deviation (uncertainty) and volatility | Good default for 1v1; new players move fast |
| TrueSkill / TrueSkill 2 (Microsoft) | Teams and free-for-all | Patented/licensing questions for TrueSkill; check before use (unverified) |
| OpenSkill (open source, Weng-Lin) | Team support, permissive licence | Popular alternative to TrueSkill (gk) |

### 3.2 Visible rank design

The visible rank is a **motivation system**, not a measurement. Common patterns (gk, many competitive games):

- **Placement matches** (5–10) before showing a rank; place slightly *below* estimated skill so the first visible change is up.
- **Divisions with points** (e.g., Gold III, 0–100 points). Wins give points; losses take fewer points at low tiers.
- **Demotion protection:** you can't drop a tier on the first loss after promotion; Bronze/Iron has no demotion.
- **Win streak bonuses**, and **loss forgiveness** when a teammate leaves.
- **Seasonal soft reset:** compress ratings toward the mean at season start so everyone climbs again (fresh start effect).
- **Decay** only at the very top, to stop rank camping; never decay casual tiers.

### 3.3 Ranked anxiety

"Ranked anxiety" is widely reported among players of competitive games: people avoid ranked play for fear of losing rank (gk, community surveys and press). Mitigations:

| Cause | Mitigation |
|---|---|
| Fear of losing points | Loss protection at low tiers; show "performance" feedback, not only win/loss |
| Fear of letting teammates down | Solo queue; role-based scoring; mute/report tools |
| Rank as identity | Hide exact rank from others by default; show tier only |
| Session length | Allow short matches; avoid penalties for one-match sessions |
| Toxicity | See [[Community and Moderation Psychology]] |

## 4. Fairness, cheating and boards that stay meaningful

1. **Server-authoritative scores.** On Roblox, the server computes scores; never accept a score from a RemoteEvent ([[Client-Server Architecture and Remote Security]]).
2. **Plausibility checks:** a speedrun faster than the theoretical minimum, XP gained faster than possible per minute, or a score jump of 50× the player's history should be held for review, not published.
3. **Separate boards** for paid boosts (2× XP passes), assists, alt accounts and bots. A board where spending buys rank is "pay to win" by definition.
4. **Shadow boards for flagged players:** show the cheater their own score on the board; hide it from others while reviewing. This avoids arms races (gk practice).
5. **Ties:** break by time achieved (earlier wins), and show "tied" honestly.
6. **Privacy:** display names only; let users hide from public boards; for children, consider no public boards at all (section 6).

### 4.1 Luau: "near me" board from an OrderedDataStore

Not run — check before use. Assumes a weekly OrderedDataStore keyed by `UserId` with integer scores. Reading many pages is expensive; cache the result for 60–120 s on each server and respect DataStore request budgets (see [[Global Leaderboards with OrderedDataStore]]).

```lua
--!strict
-- ServerScriptService/NearMeBoard.lua
local DataStoreService = game:GetService("DataStoreService")

local PAGE_SIZE = 100
local MAX_PAGES = 10 -- only search the top 1,000 for "near me"; beyond that show percentile

local NearMeBoard = {}

export type Entry = { userId: number, score: number, rank: number }

function NearMeBoard.Get(weekKey: string, userId: number, window: number): ({ Entry }, number?)
	local store = DataStoreService:GetOrderedDataStore("Weekly_" .. weekKey)
	local ok, pages = pcall(function()
		return store:GetSortedAsync(false, PAGE_SIZE)
	end)
	if not ok then
		return {}, nil
	end

	local all: { Entry } = {}
	local myIndex: number? = nil
	for pageNum = 1, MAX_PAGES do
		local page = pages:GetCurrentPage()
		for _, item in page do
			local entry: Entry = { userId = tonumber(item.key) :: number, score = item.value, rank = #all + 1 }
			table.insert(all, entry)
			if entry.userId == userId then
				myIndex = #all
			end
		end
		if pages.IsFinished or myIndex then
			break
		end
		local advOk = pcall(function()
			pages:AdvanceToNextPageAsync()
		end)
		if not advOk then
			break
		end
	end

	if not myIndex then
		return {}, nil -- caller shows percentile or "keep playing to enter the top 1,000"
	end
	local first = math.max(1, myIndex - window)
	local last = math.min(#all, myIndex + window)
	local slice = table.move(all, first, last, 1, {})
	return slice, myIndex
end

return NearMeBoard
```

For players outside the top 1,000, show a personal best and "You beat 63% of players this week" computed from a sampled score histogram that you update hourly, rather than paging the whole store.

### 4.2 SQL: percentile and near-me for a web app or bot (PostgreSQL)

Not run — check before use.

```sql
-- weekly_scores(user_id text, week_id text, score int, updated_at timestamptz)
-- Index: CREATE INDEX ON weekly_scores (week_id, score DESC, updated_at);

-- WRONG (kept as a warning): WHERE runs before the window function,
-- so the window sees only this user's row and pct_below is always 0.
SELECT user_id, score,
       percent_rank() OVER (ORDER BY score) AS pct_below
FROM weekly_scores
WHERE week_id = $1
  AND user_id = $2;

-- Correct version with a CTE so the window sees everyone
WITH ranked AS (
  SELECT user_id, score,
         rank() OVER (ORDER BY score DESC, updated_at ASC) AS pos,
         percent_rank() OVER (ORDER BY score) AS pct_below
  FROM weekly_scores
  WHERE week_id = $1
)
SELECT * FROM ranked
WHERE pos BETWEEN (SELECT pos FROM ranked WHERE user_id = $2) - 3
              AND (SELECT pos FROM ranked WHERE user_id = $2) + 3
ORDER BY pos;
```

The first query is a deliberate example of a common mistake: filtering to one user in the same query makes the window function see only that row. The CTE version is correct.

## 5. Leaderboards in Discord bots and communities

Leaderboards are one of the most-used features in Discord bots (levelling bots like MEE6 and Arcane, economy bots) — see [[Discord Bot Teardowns - What the Top Bots Do Right]].

| Problem | Fix |
|---|---|
| XP for messages rewards spam | Cooldown (e.g., XP at most once per 60 s), minimum length, no XP in bot channels |
| The same 5 people top the board forever | Monthly or seasonal boards; "most improved"; category boards (helpful answers, event wins) |
| New members feel invisible | Show "your rank this month" in `/rank`, not just the global top 10 |
| Moderators and bots on the board | Exclude roles from ranking |
| Status anxiety in support servers | Let admins turn off public leaderboards; keep private `/rank` |
| Role rewards for rank | Reward level thresholds (absolute), not rank position (relative), so rewards don't vanish when others overtake you |

**Rule of thumb:** reward **absolute thresholds** (reach level 10 → role) for everyone, and use **relative rank** only for cosmetic or bragging rights. Relative-only rewards create zero-sum feelings among friends in a small community.

## 6. Children, teens and comparison

- Public comparison is more sensitive for younger users; adolescents are especially sensitive to peer evaluation (see [[Designing for Children and Teens - Developmental Psychology]]).
- The EU's DSA Article 28 guidelines for minors (2025) push platforms toward safer defaults for minors; see [[Dark Patterns and the Law - Regulation Tracker]] for what they say about engagement features.
- On Roblox, many experiences have young audiences; public global boards with display names are standard and allowed, but consider **friend and server boards by default** and avoid rewarding long daily grinding with rank positions.
- Never show exact rank of children to strangers in apps that are not games (education apps, fitness apps for teens). Use self-comparison and class/team goals instead.

## 7. Competition in apps that aren't games

| App | Competitive element | Safer alternative |
|---|---|---|
| Fitness | Step leaderboards among friends | Personal records; team step goals |
| Learning | Weekly leagues | Personal streak + class goal |
| Productivity | "Top contributors" | Team velocity; personal weekly summary |
| Open-source / dev tools | Contributor rankings | "First contribution" badges; thank-you feeds |
| Sales/CRM | Sales leaderboards | Percent of personal target |

Workplace leaderboards can raise short-term output but increase stress and gaming of metrics (Goodhart's law; see [[Engagement Metrics and Benchmarks]]). Use them sparingly and never as the only feedback.

## Decision guide

| If... | Then... |
|---|---|
| You have fewer than ~200 weekly active users | Skip global boards; use friends and personal bests. Boards look dead with few entries |
| Most users never appear on the board | Add near-me and percentile views; add category boards |
| Top players are far ahead after month 1 | Weekly/seasonal resets; leagues |
| Players compete in teams | Team leaderboard + individual contribution, not individual ranks inside the team |
| Your audience includes many children | Friends/server boards by default; no public exact ranks outside games; no rank-only rewards |
| You sell XP or score boosts | Separate the boosted board or don't count boosts toward rank |
| Players avoid ranked | Loss protection, placement below estimate, soft resets, solo queue |
| You need a skill rating | Glicko-2 or OpenSkill for matchmaking; separate visible rank |

## What great looks like

- [ ] Default leaderboard view shows the player's own position and the 3–5 players around them.
- [ ] At least one board resets weekly or per season.
- [ ] Group sizes for leagues are 20–50 and new users can promote in week one.
- [ ] Meaningful rewards come from absolute thresholds; rank-only rewards are cosmetic.
- [ ] Scores are computed on the server, with plausibility checks and a review queue.
- [ ] Paid boosts, assists and bots are excluded from or marked on boards.
- [ ] Users can hide themselves from public boards; children's defaults are friend/server only.
- [ ] Ranked modes have placement, low-tier loss protection, and seasonal soft resets.
- [ ] A cooperative goal exists for players who don't care about ranking.

## Worked example: a Roblox fishing simulator's leaderboards

**Current state:** one global all-time "Biggest Catch" board in the lobby. Analytics: 95% of players are never within the top 1,000; the board's top 10 hasn't changed in 3 months, two entries are exploiters.

**Redesign:**

| Board | Scope | Reset | Reward |
|---|---|---|---|
| Server board (in-world) | Players in this server, this session | Per server | None; social buzz |
| **Weekly league** (30 players, 5 tiers) | Fish caught (weighted by rarity) | Monday 00:00 UTC | Tier badge, rod skin per tier |
| Friends board (in menu) | Friends in the experience | Weekly | None |
| Category boards | Biggest of each of 12 fish species | Monthly | Title "Pike King" etc. |
| Global hall of fame | Biggest catch ever | Never | Name on a lobby trophy |
| **Community goal** | Server-wide "catch 1,000,000 fish this weekend" | Event | Everyone who contributed ≥10 fish gets a bait pack |

**Fairness:** catches are rolled on the server; the client only plays the reel animation. A plausibility check rejects >40 catches/minute. Exploiter entries removed; flagged players get a shadow board. The "2× Luck" game pass applies to rarity rolls, so league scoring uses fish *count* weighted by a capped rarity factor, and pass holders get a small icon. Children: friends board is the menu default; global boards remain in the lobby (genre norm).

**Measure:** share of players who see themselves move up at least once a week (target > 50%), D7 retention for league participants vs non-participants, and complaints about "pay to win".

## Worked example 2: a study-group Discord bot with weekly leagues

**Situation.** A study-focused Discord server uses a bot that tracks Pomodoro sessions. A global "hours studied" board caused complaints: "it makes me anxious", "people leave timers running".

**Redesign:**

1. **Default `/rank` shows personal progress:** this week vs last week, current streak, total.
2. **Opt-in league:** `/league join` puts the member in a group of 20 with similar weekly hours (bucket by last 4-week average). Leagues end Sunday 20:00 in the server's chosen time zone.
3. **Anti-gaming:** a session only counts if the user responds to a mid-session check-in button (one tap) for sessions over 50 minutes; idle voice users don't earn.
4. **Absolute rewards:** roles at 10, 50, 100 hours total, for everyone.
5. **Cooperative goal:** server-wide "1,000 hours in exam month" bar posted weekly.
6. **Wellbeing:** the bot never DMs about falling rank; it posts the weekly league result once in a channel; members can `/league leave` any time.

**Code hook (discord.js v14, not run — check before use):**

```ts
import { SlashCommandBuilder, ChatInputCommandInteraction, MessageFlags } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("rank")
  .setDescription("Your study progress this week");

export async function execute(i: ChatInputCommandInteraction, db: {
  weekHours(userId: string, guildId: string, offsetWeeks: number): Promise<number>;
  leagueStanding(userId: string, guildId: string): Promise<{ pos: number; size: number; toPromote: number } | null>;
}) {
  const guildId = i.guildId!;
  const [thisWeek, lastWeek, league] = await Promise.all([
    db.weekHours(i.user.id, guildId, 0),
    db.weekHours(i.user.id, guildId, 1),
    db.leagueStanding(i.user.id, guildId),
  ]);
  const delta = thisWeek - lastWeek;
  const lines = [
    `This week: **${thisWeek.toFixed(1)} h** (${delta >= 0 ? "+" : ""}${delta.toFixed(1)} h vs last week)`,
    league
      ? `League: #${league.pos} of ${league.size}` +
        (league.toPromote > 0 ? ` — ${league.toPromote.toFixed(1)} h to the promotion zone` : " — in the promotion zone")
      : "Not in a league. Use /league join if you want one.",
  ];
  await i.reply({ content: lines.join("\n"), flags: MessageFlags.Ephemeral });
}
```

The reply is ephemeral, so personal standing is private by default.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Building only a global top-10 board | Motivates almost nobody | Near-me, leagues, percentiles, categories |
| Accepting the score from the client | Instant cheating | Server computes and validates |
| Rank-position role rewards in a small community | Zero-sum, friends lose roles to each other | Absolute thresholds |
| One rating number used for both matchmaking and display | Losses feel brutal; new players stuck | Hidden Glicko/OpenSkill + visible rank |
| Never resetting | Top locked forever | Weekly/seasonal resets |
| Paging an entire OrderedDataStore every request | DataStore budget errors | Cache, cap pages, use percentiles |
| Leaderboard window function filtered too early in SQL | Wrong ranks | CTE first, filter after |
| Public boards on by default in children's education apps | Comparison stress | Self-comparison, team goals |

## FAQ

**How big should a league group be?** 20–50. Thirty is a good start.

**Should I show the gap to first place?** Show the gap to the next person and to the promotion zone. Show first place only as aspiration.

**Elo or Glicko-2?** Glicko-2 for 1v1 because it tracks uncertainty; OpenSkill for teams if you want an open-source option.

**How often should boards reset?** Weekly for activity boards, per season (6–12 weeks) for ranked, never for a hall of fame.

**Do leaderboards increase retention?** They can for competitive players; well-designed leagues are credited with engagement gains at Duolingo (company statements, gk). For many audiences, cooperative goals do as much with less harm. Test it.

**What if my game has few players?** Use friends and personal bests until you have enough players to fill groups; fake bot players on leaderboards are deceptive unless clearly labelled.

**Should paying players appear on boards?** Yes, but score must come from play. If a purchase multiplies score, separate the board or mark it.

**How do I handle ties?** Earlier achievement wins; display ties honestly.

## Pitfalls

- **Dead boards:** a board with 12 entries looks like a dead game. Hide it until it has enough players.
- **Ghost groups in leagues:** inactive users fill groups and make winning meaningless. Filter by recent activity.
- **Burnout loops:** if the only way to keep a tier is daily grinding, players burn out. Cap weekly points from repetitive actions.
- **Toxicity in team ranked:** blame games. Provide mute, report and performance-based (not only win-based) points.
- **Leaderboard as the main retention lever for casual audiences:** most of them don't care.
- **Time-zone unfairness:** fixed reset times favour some regions; rotate or use local resets for weekly personal goals.

## Unverified / changes fast

- Duolingo league details: the blog confirms leagues and that the top 10 in Diamond qualify for the tournament; group size (~30) and per-tier promotion counts come from third-party guides (checked 2026-12-01, **unverified**).
- Quantic Foundry gender/age differences on competition are recalled from their public blog posts (gk).
- TrueSkill licensing status is **unverified**; check Microsoft's terms before use.
- Ranked-mode patterns (placements, demotion protection) are general knowledge from many games, not a single source.

## Real-world references

- [[Discord Bot Teardowns - What the Top Bots Do Right]] — levelling and economy boards in practice.
- [[Consumer and Cool App Teardowns]] — Duolingo leagues, Strava segments.
- [[Gaming and Social App Teardowns]] — Steam achievements and global percentages.
- [[Reading List - Books for App and Game Developers]] — game design books with ranking chapters.

## Sources

- https://blog.duolingo.com/duolingo-leagues-leaderboards/ — leagues, Diamond tournament top-10 qualification (checked 2026-12-01).
- https://lingoly.io/duolingo-leagues-in-order/ and https://wegotthiscovered.com/fyi/all-duolingo-leagues-explained/ — third-party promotion counts (checked 2026-12-01, unverified).
- Festinger, L. "A theory of social comparison processes" (1954) — from knowledge.
- Garcia, S. M., Tor, A. and Schiff, T. M. "The psychology of competition: a social comparison perspective", *Perspectives on Psychological Science* (2013) — N-effect (from knowledge).
- Nunes, J. C. and Drèze, X. "The endowed progress effect" (2006) — from knowledge.
- Glickman, M. "Example of the Glicko-2 system" (glicko.net) — rating system (from knowledge).
- Johnson, D. W. and Johnson, R. T. on cooperative learning — from knowledge.

## Related

- [[Player Motivation Models]] · [[Retention Mechanics That Work]] · [[Habit and Streak Design]] · [[Community and Moderation Psychology]]
- [[Difficulty, Flow and Frustration Design]] · [[Designing for Children and Teens - Developmental Psychology]]
- [[Global Leaderboards with OrderedDataStore]] · [[UI Patterns That Keep Users]] · [[Discord Bot Features That Make a Great Bot]]
- [[Dark Patterns and Ethical Monetization]] · [[Engagement Metrics and Benchmarks]]
- [[Player & User Psychology MOC]]
- [[Cooperation, Gifting and Social Play Psychology]] (the cooperative alternative) · [[Collection, Customisation and Ownership Psychology]]
