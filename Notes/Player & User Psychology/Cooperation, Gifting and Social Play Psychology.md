---
created: 2026-12-01
updated: 2026-12-01
tags: [psychology, cooperation, co-op, gifting, reciprocity, guilds, teams, social-play]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "The psychology of playing and using things together (relatedness, interdependence, reciprocity, belonging, prosocial helping, social obligation) and how to design co-op play, teams, guilds and clans, gifting, help requests, shared goals and asynchronous helping without guilt-pressure or spam, with starting numbers, a capped help-request system (TypeScript), a server-wide community goal (Luau), Roblox and platform gifting rules for minors, and examples for a mobile puzzle game's teams and a Discord server goal."
use-when: ["adding co-op, teams, clans, guilds or parties to a game", "designing gifting, help requests, lives-sharing or 'send to a friend' features", "building community goals or server-wide events", "making an app social without leaderboards (buddies, accountability partners, shared lists)", "checking gifting and social features are safe for children"]
stack: [typescript, luau, roblox, discord-js, sql]
level: intermediate
verified: 2026-12-01
---

# Cooperation, Gifting and Social Play Psychology

> [!summary] TL;DR
> - **Relatedness is one of the three core needs** (Self-Determination Theory) and social play predicts retention better than most solo mechanics: players with friends in a game stay much longer (industry-wide pattern, gk). Cooperation feeds relatedness without the losers that competition creates.
> - **Good co-op needs interdependence:** players must need each other (complementary roles, shared goals, revive mechanics), not just play side by side. Positive interdependence is the most replicated finding in cooperative-learning research (Johnson & Johnson, gk).
> - **Gifts work through reciprocity** — but obligation turns into guilt and spam. Cap requests, make giving free and one-tap, never punish not giving, and never let gifts expose children to strangers or money transfers (Roblox limits Robux gifting to eligible over-18s, 2025-04-14, v).
> - **Teams and guilds:** 5–50 active members is the sweet spot for a guild (small enough to know names); give them a shared goal per week, a place to talk, and tools for leaders. Mobile hits like Royal Match use team help (lives) as the core social loop ([[Mobile Game Teardowns]]).
> - **Community goals** ("the server caught 1,000,000 fish") unite everyone, including weak players; show individual contribution as thanks, not as a ranking.
> - **Apps can be cooperative too:** accountability buddies, shared lists and family plans, "send a hug" reactions, group challenges — usually healthier than leaderboards for habits ([[Competition, Leaderboards and Social Comparison]]).

## Use this note when

- You're adding co-op, parties, teams, clans or guilds.
- You're designing gifting, helping, "ask friends for lives", referral gifts or "send a coffee" style features.
- You want server-wide or community goals and events.
- You want an app to feel social without ranking people.
- **Read instead:** competition and leaderboards → [[Competition, Leaderboards and Social Comparison]]; toxicity, griefing and moderation → [[Community and Moderation Psychology]]; virality and invites → [[Roblox Audience and Virality]]; Roblox parties and invites code → [[Social Features - Invites, Parties and Friends in Roblox]]; trading → [[Trading System Walkthrough]]; children's rules → [[Designing for Children and Teens - Developmental Psychology]].

---

## 1. The psychology of doing things together

| Concept | What it says | Design meaning |
|---|---|---|
| **Relatedness (SDT)** | People need to feel connected and cared for (Deci & Ryan) | Social features satisfy a core need, not just "engagement" |
| **Positive interdependence** | Groups cooperate when each member's success depends on others (Deutsch 1949; Johnson & Johnson) | Roles, shared goals, combined rewards |
| **Reciprocity** | We feel obliged to return favours (Gouldner 1960; Cialdini) | Gifts and help invite return visits |
| **Social facilitation** | Others' presence boosts performance on easy/known tasks, hurts on hard/new ones (Zajonc 1965) | Co-op in familiar content; solo practice for new skills |
| **Social loafing** | People try less when individual effort is invisible (Latané et al. 1979) | Show individual contributions (as thanks) |
| **Belonging and group identity** | Group membership becomes part of identity (Tajfel & Turner) | Team names, colours, emblems |
| **Dunbar layers** | Stable relationships cluster at ~5, ~15, ~50, ~150 (Dunbar; debated) | Party 2–5, squad up to ~15, guild 20–50, community 150+ |
| **Warm glow / prosocial motivation** | Helping feels good in itself (Andreoni 1990) | Let people help strangers anonymously |
| **Shared experience amplification** | Experiences are more intense when shared (Boothby et al. 2014) | Watch, play or celebrate together moments |
| **Guilt and obligation** | Social debt can feel like pressure | Cap and soften requests; no public "you didn't help" |

### 1.1 Cooperation vs competition

| Aspect | Cooperation | Competition |
|---|---|---|
| Who feels good | Everyone in a winning group, often weak players too | Mostly winners |
| Risk | Free riders; obligation fatigue | Toxicity; demotivated losers |
| Best for | Mixed skill groups, friends, children, habits | Skilled peers, esports, short sessions |
| Good mix | Cooperate within a team, compete between teams (team leagues, guild wars) | — |

Research on "co-opetition" in games (gk) suggests team-vs-team formats keep the energy of competition while sharing losses within the team.

---

## 2. Co-op design

### 2.1 Levels of interdependence

| Level | Example | Strength of bond |
|---|---|---|
| Parallel play (same place, separate goals) | Many simulators | Weak |
| Shared reward (both get loot) | Party XP bonus | Weak–moderate |
| Shared goal (beat the boss together) | Raids, co-op obbies | Moderate |
| Complementary roles (healer, tank, builder) | MMOs, Overcooked, Deep Rock Galactic | Strong |
| Required cooperation (two-person puzzles) | It Takes Two, rope obbies | Very strong (and fragile if partner leaves) |
| Rescue/revive | Left 4 Dead, battle royale squads | Strong emotional moments |

### 2.2 Starting numbers

| Parameter | Starting value |
|---|---|
| Party size | 2–4 (casual), 4–5 (shooters), up to 8 (party games) |
| Party XP/drop bonus | +10–20% when grouped with friends (encourages grouping without making solo pointless) |
| Revive window | 10–30 s, with a visible timer |
| Required-co-op content share | ≤ 20% of content; always a solo path or matchmaking fallback |
| Partner disconnect handling | AI takeover or solo scaling within 10 s |
| Shared loot rule | Individual loot per player (no ninja-looting) |
| Matchmaking wait before fallback | 30–60 s, then offer solo or bots |

### 2.3 Helping strangers (asynchronous co-op)

Some of the most loved social features have no chat at all: Dark Souls messages and summon signs, Journey's anonymous companion, Death Stranding's shared structures, Wordle-style shared puzzles (gk). They work because:
- helping is **anonymous and low-cost**, giving warm glow without social risk;
- **feedback** reaches the helper ("Your ladder was used by 312 players") — the "likes" in Death Stranding are pure thanks;
- **no chat** means no toxicity and fewer child-safety risks.

Copy it in apps: "Your tip helped 48 people", "12 people used your template".

---

## 3. Gifting

### 3.1 Why gifting works

- **Reciprocity:** receiving a gift creates a mild urge to return it and to come back.
- **Identity and relatedness:** choosing a gift expresses care.
- **Re-engagement:** a gift is a legitimate reason to notify a lapsed friend ("Sam sent you 5 lives").

### 3.2 Gifting patterns

| Pattern | Example | Risk | Safer design |
|---|---|---|---|
| Free daily gift to friends | Lives, energy, coins in mobile games | Spam, guilt | Cap sends/receives per day; batch notifications |
| Request help | "Ask friends for lives" (Candy Crush era) | Social spam on Facebook historically | In-game teams only; one request per hour |
| Buy a gift for someone | Steam gifts, Fortnite gifting, Discord Nitro gift | Fraud, scams, child spending | Friend-for-N-days rule; age checks; refunds |
| Send currency | Roblox Robux gifting (18+ eligible) | Money laundering, grooming, scams | Age gates, limits, parent approval |
| Team help (one tap) | Royal Match team lives | Low | Already safe: capped, in-team, no chat needed |
| Referral gift | "Give £10, get £10" | Incentivised spam | Cap rewards; disclose incentive |

### 3.3 Platform rules (checked 2026-12-01)

- **Roblox:** from **2025-04-14**, eligible players **over 18** can gift and request Robux to and from other eligible players (v: Roblox news timeline as seen in search results). Later reports describe a "Send Robux" feature tied to Roblox Plus with age checks, parent approvals and monthly limits (3p; date reported as 2026-04-30, **unverified**). Item gifting between friends is not a general platform feature (developer forum requests; **unverified**). In-experience gifting of developer products to other players must follow Roblox's monetisation rules ([[Monetisation Policy, Safety and Age Rules]]).
- **Fortnite:** gifting from the Item Shop requires being friends for a minimum period and 2FA (gk; check current Epic rules).
- **Steam:** gifts go to friends' libraries or are refunded if declined (gk).
- **Discord:** Nitro gifts as links; scam gift links ("free Nitro") are a top phishing vector — your bot should never post look-alike gift links (gk).

### 3.4 Gifting and minors

| Do | Don't |
|---|---|
| Free, capped gifts between accepted friends | Gifts from strangers to children |
| Parent-visible gift history | Real-money gifts or currency transfers for under-18s |
| Gift only items (not currency) for younger bands | "Your friends need you" guilt notifications |
| Report button on any gift | Gift chat with free text for young age bands |

Gifting from adults to children is a known grooming pattern (gk); age-gate and restrict.

---

## 4. Teams, guilds and clans

### 4.1 What makes a guild work

| Need | Feature |
|---|---|
| Identity | Name, tag, emblem, colours, motto (filtered) |
| A reason to gather | Weekly shared goal (guild quest, boss, points target) |
| Communication | Guild chat or a Discord link; for minors, preset messages |
| Leadership tools | Roles, invite/kick, join requirements, announcements |
| Fair rewards | Rewards for all members who contributed above a small floor |
| Recognition | "Top helper this week", thanks reactions |
| Health | Inactive-member cleanup, leader handover when a leader goes inactive |

### 4.2 Starting numbers

| Parameter | Value |
|---|---|
| Guild size cap | 30–50 (casual mobile 30 is common, gk) |
| Weekly shared goal | Achievable if ~60% of members play 3 days a week |
| Minimum contribution for reward | Low (e.g. 1–2 actions) so casual members aren't excluded |
| Leader auto-handover | After 7–14 days inactive, to the most active officer |
| Inactive kick suggestion | After 14–30 days (leader decides) |
| Help requests per member | 1 per 30–60 minutes for lives/energy |
| Gift sends per day | 5–20; receives per day 5–20 (both capped) |

### 4.3 Matchmaking players into teams

New players without friends need a team in the first day or two (gk; many mobile games recommend a team at level ~10–20). Recommend teams by language, time zone, activity level and open slots; avoid placing new players into dead teams (filter by active members in the last 3 days).

---

## 5. Community goals

**Pattern.** Everyone on a server (or the whole game) works toward one big number; a reward unlocks for all when it's hit.

**Why it works.** Shared identity ("we did it"), weak players contribute meaningfully, natural event marketing, reason to return.

**Design rules.**
- Goal should be reachable with normal play in the event window (simulate with last week's numbers; aim for completion at ~70% of the window).
- Show progress live and personal contribution as thanks ("You added 230 fish").
- Tiered milestones (25/50/75/100%) with small rewards at each.
- Reward everyone who contributed at least once; no "top contributor only" rewards for the main prize.
- If the goal looks like failing, extend or add a stretch-help mechanic rather than letting everyone feel they lost.

---

## 6. Social features in apps (non-games)

| Feature | Example | Psychology | Notes |
|---|---|---|---|
| Accountability buddy | Habit apps, Strava clubs | Commitment; relatedness | Opt-in; a buddy sees only what you share |
| Shared lists / family plans | Grocery lists, Todoist shared projects, Spotify Family | Cooperation; care | Clear permissions |
| Kudos / reactions | Strava Kudos | Low-cost warm glow | No dislike button |
| Group challenges | Fitness apps "team step challenge" | Interdependence | Team-vs-goal, not person-vs-person |
| Thank-you signals | "Your answer helped 40 people" | Prosocial feedback | Great for Q&A and templates |
| Co-working / body doubling | Focus apps with silent shared rooms | Social facilitation | Camera optional |

---

## 7. Code: capped help-request system (TypeScript + SQL)

Not run — check before use. Team members can request help (e.g., lives); teammates send it with one tap. Caps on requests, sends and receives prevent spam and obligation overload.

```sql
create table help_requests (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null,
  requester   uuid not null,
  kind        text not null,                -- 'lives', 'energy', 'card'
  needed      smallint not null default 5,
  received    smallint not null default 0,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '8 hours'
);
create table help_sends (
  request_id  uuid not null references help_requests(id) on delete cascade,
  helper      uuid not null,
  created_at  timestamptz not null default now(),
  primary key (request_id, helper)          -- one send per helper per request
);
create index help_sends_helper_day on help_sends (helper, created_at);
```

```ts
// help.ts
import { Pool } from "pg";
const db = new Pool();

export const HELP_RULES = {
  requestCooldownMin: 45,     // one open request per 45 minutes
  maxSendsPerDay: 20,         // a helper can send 20 times a day
  maxReceivesPerDay: 15,      // a player can get at most 15 helps a day
  helperReward: { coins: 10, dailyCap: 100 }, // small thanks for helping, capped
};

export async function createRequest(teamId: string, userId: string, kind: string) {
  const { rows } = await db.query(
    `select 1 from help_requests where requester = $1 and created_at > now() - make_interval(mins => $2)`,
    [userId, HELP_RULES.requestCooldownMin]);
  if (rows.length) return { ok: false, reason: "You can ask again soon." };
  const r = await db.query(
    `insert into help_requests (team_id, requester, kind) values ($1, $2, $3) returning id`, [teamId, userId, kind]);
  return { ok: true, id: r.rows[0].id as string };
}

export async function sendHelp(requestId: string, helperId: string) {
  const client = await db.connect();
  try {
    await client.query("begin");
    const req = (await client.query(
      `select * from help_requests where id = $1 and expires_at > now() for update`, [requestId])).rows[0];
    if (!req) throw new Error("Request expired");
    if (req.requester === helperId) throw new Error("Can't help yourself");
    if (req.received >= req.needed) throw new Error("Already full");

    const sentToday = Number((await client.query(
      `select count(*) from help_sends where helper = $1 and created_at > now() - interval '1 day'`, [helperId])).rows[0].count);
    if (sentToday >= HELP_RULES.maxSendsPerDay) throw new Error("You've helped a lot today, thank you!");

    const gotToday = Number((await client.query(
      `select coalesce(sum(received),0) as n from help_requests where requester = $1 and created_at > now() - interval '1 day'`,
      [req.requester])).rows[0].n);
    if (gotToday >= HELP_RULES.maxReceivesPerDay) throw new Error("They've had plenty of help today");

    await client.query(`insert into help_sends (request_id, helper) values ($1, $2)`, [requestId, helperId]);
    await client.query(`update help_requests set received = received + 1 where id = $1`, [requestId]);
    await client.query("commit");
    // Outside the transaction: grant 1 life to requester, small capped thanks to helper, batch a notification.
    return { ok: true, requester: req.requester as string, kind: req.kind as string };
  } catch (e) {
    await client.query("rollback");
    return { ok: false, reason: (e as Error).message };
  } finally {
    client.release();
  }
}
```

**Notification rule:** never notify for each help; send one batched message ("4 teammates sent you lives") at most every 2 hours, and respect quiet hours ([[Notifications, Interruptions and Attention Psychology]]).

---

## 8. Code: server-wide community goal (Luau)

Not run — check before use. Uses MemoryStore for a cross-server counter ([[MemoryStore and MessagingService]]). MemoryStore sorted maps and quotas change; check current limits.

```lua
--!strict
-- ServerScriptService/CommunityGoal.lua
local MemoryStoreService = game:GetService("MemoryStoreService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")

local GOAL_ID = "fish_week_2026_49"
local TARGET = 1_000_000
local MILESTONES = { 0.25, 0.5, 0.75, 1.0 }

local map = MemoryStoreService:GetSortedMap("CommunityGoals")
local Update = ReplicatedStorage.Remotes.CommunityGoalUpdate :: RemoteEvent

local localPending = 0               -- batch increments to save quota
local contributions: { [number]: number } = {}

local CommunityGoal = {}

function CommunityGoal.add(player: Player, amount: number)
	if amount <= 0 then return end
	localPending += amount
	contributions[player.UserId] = (contributions[player.UserId] or 0) + amount
end

local function flush()
	if localPending == 0 then return end
	local toAdd = localPending
	localPending = 0
	local ok, newTotal = pcall(function()
		return map:UpdateAsync(GOAL_ID, function(old: number?)
			return (old or 0) + toAdd
		end, 8 * 24 * 3600)
	end)
	if not ok then
		localPending += toAdd    -- retry next flush
		return
	end
	local total = newTotal :: number
	for _, p in Players:GetPlayers() do
		Update:FireClient(p, { total = total, target = TARGET, mine = contributions[p.UserId] or 0 })
	end
	for _, m in MILESTONES do
		if total >= TARGET * m then
			-- grant milestone reward once per player via their profile (idempotent: store claimed milestones)
		end
	end
end

task.spawn(function()
	while true do
		task.wait(15)            -- flush every 15 s per server
		flush()
	end
end)

game:BindToClose(flush)
return CommunityGoal
```

UI: a big progress bar in the lobby, milestone markers, "You added 230" in small text. No per-player ranking for the main reward.

---

## 9. Social design by product type (quick reference)

| Product | Best first social feature | Second step | Avoid |
|---|---|---|---|
| Roblox simulator / tycoon | Friend join bonus (+10–20%) and a server-wide goal | Party quests; trading with escrow | Paid gifting for young players; forced invites |
| Roblox obby | Co-op stages with a solo path (rope, carry, button-door) | Checkpoint sharing ("Help a friend skip a stage once") | Required 2-player stages with no fallback |
| Mobile puzzle game | Team help (lives) and a team chest | Team vs team weekly events | Facebook-style request spam |
| Mobile action/PvP | Squads with role picks and revive | Clan wars | Public blame stats in team modes |
| Indie co-op PC game | Drop-in/drop-out co-op; ping system for wordless communication | Shared base or hub | Voice chat as the only communication |
| Discord bot | Server goals and `/thanks` reputation | Group events with opt-in roles | Individual leaderboards as the only view |
| Habit / fitness app | Accountability buddy and kudos | Group challenges (team vs goal) | Public ranking of private health data |
| Learning app | Study groups with shared decks | Live group quizzes in accuracy mode | Speed-only public leaderboards for children |
| Productivity / SaaS | Shared workspaces, comments, mentions | Templates others can use ("used by 40 people") | Activity feeds that create pressure to look busy |
| Browser extension | Shared lists or collections (opt-in links) | Crowdsourced data with thanks counts (SponsorBlock-style) | Social features that need broad permissions |

### 9.1 A ping system: cooperation without chat

Wordless communication (pings) lets strangers and children cooperate safely. Apex Legends' ping system is the reference design (gk): one button marks a location, enemy or item with context-aware voice lines. Minimum version for any co-op game:

| Ping | Trigger | Shows | Lifetime |
|---|---|---|---|
| "Go here" | Tap on ground | Marker + distance | 10 s |
| "Look" / "Enemy" | Tap on enemy | Red marker following target | 6 s |
| "Need help" | Hold button | Icon over the player + sound | Until helped or 15 s |
| "Thanks" | Quick wheel | Short emote | 3 s |

Rate-limit pings (for example 5 per 5 seconds) to stop spam, and let players mute a teammate's pings.

---

## Decision guide

| If… | Do this |
|---|---|
| Solo players churn early | Offer a team/party in the first 1–2 days; party bonus +10–20% |
| Help requests feel spammy | Cooldowns, daily caps, batched notifications |
| Guilds die | Weekly shared goal, leader auto-handover, inactive cleanup, recommend active teams |
| Weak players feel useless | Community goals and support roles; contributions shown as thanks |
| Toxic team blame | Remove public individual scores in team modes; add quick positive pings ("Thanks!") |
| Audience includes children | Friend-only gifting, no currency transfer, preset chat, parent visibility |
| App wants social without rankings | Buddies, kudos, shared lists, group challenges |

---

## What great looks like

- [ ] A social option offered in the **first or second session**, never forced.
- [ ] Co-op content has a **solo or matchmaking fallback**; disconnects handled within 10 s.
- [ ] Gifts/help are **free, one-tap, capped** and **batched** in notifications.
- [ ] **No penalty or shame** for not helping; no "X didn't help you" messages.
- [ ] Individual contributions shown **as thanks**, not as a ranking, in shared goals.
- [ ] Guilds have identity, a weekly goal, leader tools and **inactive-leader handover**.
- [ ] Gifting with money is **age-gated** and limited; children can't receive gifts from strangers.
- [ ] Reporting available on every social surface ([[Community and Moderation Psychology]]).
- [ ] Measured: share of players in a party/team, retention of social vs solo players, help-request completion rate.

---

## Worked example: team help in a mobile puzzle game

**Situation.** A match-3 style game; players run out of lives and leave. A leaderboard exists but only top players use it.

**Changes.**
1. **Teams unlock at level 15** with a recommended team list (same language, active in the last 3 days, open slots).
2. **Lives help** (recipe in section 7): request every 45 minutes, up to 5 lives per request; helpers get 10 coins per help (daily cap 100).
3. **Weekly team chest**: team earns stars together; chest tiers at 25/50/75/100% of target; every member with ≥ 5 stars gets the tier rewards.
4. **Team vs team** weekly event (cooperate inside, compete between teams of similar activity).
5. **Notifications**: one batched "Your team sent you 4 lives" push maximum every 2 hours, quiet hours 21:00–08:00 local by default.

**Measure.** D30 retention of team members vs similar non-team players (expect a gap; confirm with a holdout if possible since team joiners self-select), help-request completion rate (target > 70%), uninstalls after help notifications (should not rise). See [[Engagement Metrics and Benchmarks]].

---

## Worked example 2: a Discord server community goal

**Situation.** A fishing-minigame bot; individual leaderboards make most members give up after a day.

**Changes.**
1. Weekly **server goal**: "Catch 20,000 fish this week" (set from last week's total × 1.1).
2. `/goal` shows a progress bar, milestones and "You've added 312 fish — thanks!" (ephemeral).
3. Milestone rewards for everyone who caught ≥ 1 fish: 25% = bait pack, 50% = rod skin, 100% = a server-wide 2× weekend.
4. **Help mechanic**: `/gift bait @member` (free, 3 per day, only to members who've been in the server 7+ days) — reciprocity without currency trading.
5. Leaderboard kept but moved to `/top` and reset weekly; the default view is the shared goal ([[Competition, Leaderboards and Social Comparison]]).

**discord.js sketch (goal command).** Not run — check before use.

```ts
import { ChatInputCommandInteraction, MessageFlags } from "discord.js";

function bar(fraction: number, width = 20): string {
  const filled = Math.round(Math.min(1, fraction) * width);
  return "█".repeat(filled) + "░".repeat(width - filled);
}

export async function handleGoal(i: ChatInputCommandInteraction, getGoal: (guildId: string) => Promise<{ total: number; target: number; mine: number }>) {
  if (!i.guildId) return i.reply({ content: "Use this in a server.", flags: MessageFlags.Ephemeral });
  const g = await getGoal(i.guildId);
  const pct = g.total / g.target;
  const milestones = [0.25, 0.5, 1].map(m => `${pct >= m ? "✅" : "⬜"} ${Math.round(m * 100)}%`).join("  ");
  await i.reply({
    content: `**Server goal: ${g.target.toLocaleString()} fish**\n\`${bar(pct)}\` ${Math.floor(pct * 100)}%\n${milestones}\n` +
             (g.mine > 0 ? `You've added **${g.mine}** fish this week. Thank you!` : `Catch a fish with /fish to help.`),
    flags: MessageFlags.Ephemeral,
  });
}
```

Accessibility: the bar is decorative; the percentage in text carries the meaning. See [[Discord Bot Features That Make a Great Bot]].

---

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| "Invite 5 friends to unlock" gates | Coercive; spam; many users have no friends playing | Optional bonuses; matchmaking for strangers |
| Unlimited gift sends | Spam and botting | Daily caps on both send and receive |
| A notification per gift | Notification fatigue, uninstalls | Batch, cap, quiet hours |
| Required co-op with no fallback | Stuck when a partner leaves | Solo scaling or AI partner |
| Rewarding only the top contributor | Others feel their help didn't count | Reward all contributors above a small floor |
| Currency gifting for all ages | Scams, grooming, laundering | Age-gate, friend-only, limits, or items only |
| Public "didn't contribute" lists | Shame and toxicity | Private nudges at most |
| Treating guild chat as optional safety-wise | Chat is where harm happens | Filtering, reporting, age-appropriate chat modes |

## FAQ

**Do social players really retain better, or are they just more engaged people?** Both; players who join teams self-select. Use holdout tests (offer the feature to a random half) to measure the causal effect.

**What's the best party size?** 2–4 for casual co-op. Bigger groups need roles and leaders.

**Should gifts cost the giver?** Small or free. Costly gifts create stronger obligation and more pressure; keep the default free and optional premium gifts limited and age-gated.

**How do I stop "gift farming" alt accounts?** Account age, friendship age, and play-time requirements before gifting; caps per recipient.

**Are guilds worth it for a small game?** Start with parties and a community goal; add guilds when you have enough daily players to fill teams (several thousand DAU, gk).

**Can apps use co-op?** Yes: buddies, shared lists, team challenges, "helped N people" feedback. They are often healthier than leaderboards.

## Pitfalls

- Dead guilds make new members quit; recommend only active teams.
- Co-op content balanced for groups is too hard solo; scale it.
- Social obligation can drive unhealthy play (logging in only to not let the team down); keep team goals achievable with moderate play ([[Digital Wellbeing and Healthy Engagement Design]]).
- Cross-region teams struggle with event times; group by time zone.
- Free-text guild names and mottos need filtering (Roblox `TextService` filtering is mandatory for user text).

## Unverified / changes fast

- Research citations (Deutsch, Johnson & Johnson, Gouldner, Zajonc, Latané, Tajfel & Turner, Dunbar, Andreoni, Boothby et al.) are from general knowledge, not re-checked on 2026-12-01.
- Roblox Robux gifting for eligible over-18s (2025-04-14) is from Roblox's news timeline as seen in search results; the 2026 "Send Robux"/Roblox Plus details are third-party and **unverified**.
- Fortnite, Steam and Discord gifting rules are general knowledge; check current terms.
- Guild-size and "teams at level 10–20" numbers are industry rules of thumb (gk).

## Real-world references

- [[Mobile Game Teardowns]] — Royal Match team help; Monopoly GO sticker trading.
- [[Gaming and Social App Teardowns]] — Discord, Among Us, Fortnite squads.
- [[Messaging and Community Platform Teardowns]] — where community lives.
- [[Discord Bot Teardowns - What the Top Bots Do Right]] — server-wide engagement.
- [[Talks, Courses and Channels Worth Your Time]] — GDC talks on social design.

## Sources

- Roblox Robux gifting: Roblox news timeline entry for 2025-04-14 as seen via search (corp.roblox.com); gameranx.com and orcz.com coverage; devforum.roblox.com gifting request thread (checked 2026-12-01).
- Research from knowledge: Deci & Ryan (SDT); Johnson & Johnson (cooperative learning); Gouldner (1960); Zajonc (1965); Latané, Williams & Harkins (1979); Boothby, Clark & Bargh (2014) *Psychological Science*; Andreoni (1990) *Economic Journal*.

## Related

- [[Player & User Psychology MOC]] · [[Player Motivation Models]] · [[Competition, Leaderboards and Social Comparison]] · [[Community and Moderation Psychology]]
- [[Retention Mechanics That Work]] · [[Roblox Audience and Virality]] · [[Collection, Customisation and Ownership Psychology]] · [[Notifications, Interruptions and Attention Psychology]]
- [[Social Features - Invites, Parties and Friends in Roblox]] · [[Trading System Walkthrough]] · [[Marketplace and E-commerce Teardowns]]
