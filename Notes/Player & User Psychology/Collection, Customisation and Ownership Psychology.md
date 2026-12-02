---
created: 2026-12-01
updated: 2026-12-01
tags: [psychology, collection, customisation, ownership, cosmetics, identity, endowment]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "Why people love collecting, customising and owning things in games and apps (endowment and IKEA effects, psychological ownership, completion drive, identity and status signalling), how to design collection books, set bonuses, rarity tiers, cosmetic customisation and profile personalisation that feel rewarding without FOMO or gambling harm, with a duplicate-protection simulation (Python, run 2026-12-01), a Luau collection log with set bonuses, a TypeScript profile-customisation schema, and examples for a Roblox pet game and a Discord bot profile card."
use-when: ["designing pets, cards, skins, badges, stickers or any collectible", "adding avatar, room, profile or theme customisation", "setting rarity tiers, drop rates and duplicate protection", "making users feel an app or game is 'theirs' so they stay", "checking whether limited-time cosmetics cross into FOMO or dark patterns"]
stack: [luau, roblox, typescript, python, discord-js]
level: intermediate
verified: 2026-12-01
---

# Collection, Customisation and Ownership Psychology

> [!summary] TL;DR
> - **People value what they own, made or chose more than identical things they don't** (endowment effect, IKEA effect, psychological ownership). Every minute a user spends customising or collecting raises the cost of leaving — which is good when it reflects real value, and manipulative when it's engineered lock-in.
> - **Collections motivate through visible gaps.** A collection book with silhouettes for missing items, set bonuses and a completion percentage drives far more play than the same items in a flat inventory. Size sets so the last item is reachable: 6–12 items per set, with duplicate protection.
> - **Duplicate protection changes everything.** In a 12-item set with 5% legendaries, the unlucky 1% of players needed ~108 pulls to finish in a simulation (run 2026-12-01); with a "guaranteed new item after 5 duplicates" rule, the 99th percentile fell to ~32 pulls. Bad luck, not rarity, is what makes collectors quit.
> - **Customisation is identity.** Avatars, rooms, profiles and themes let users express who they are (Roblox avatars, Discord profiles, Spotify Wrapped cards). Give meaningful choices early (first 2 minutes), free options that look good, and premium options that are *different*, not *better*.
> - **Status needs scarcity, but scarcity needs honesty.** Rare items signal effort or early support. Fake urgency, rotating paid shops for children, and paid random items without odds cross into dark patterns and, in several places, law ([[Dark Patterns and Ethical Monetization]]).
> - **Never take things away.** Deleting, nerfing or expiring owned items triggers loss aversion at full strength; it is the fastest way to turn collectors into critics.

## Use this note when

- You're designing collectibles: pets, cards, skins, stickers, badges, achievements, fish, plants.
- You're adding avatar, base, room, profile, theme or app-icon customisation.
- You're choosing rarity tiers, drop rates, duplicates and pity.
- You want users to feel an app is "theirs" (personal dashboards, saved setups, presets).
- **Read instead:** reward schedules and economy maths → [[Core Loops, Progression and Rewards]]; paid random items and odds law → [[Dark Patterns and Ethical Monetization]] and [[Dark Patterns and the Law - Regulation Tracker]]; Roblox build code for badges and logs → [[Badges, Achievements and Collection Logs in Roblox]]; avatars on Roblox → [[Avatars, Character Customisation and Layered Clothing]]; pets and eggs code → [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]; inventory UI → [[Game Menus Inventory Shop and Onboarding]].

---

## 1. The psychology

### 1.1 Effects that make ownership powerful

| Effect | What it says | Evidence strength (gk) | Design meaning |
|---|---|---|---|
| **Endowment effect** | People demand more to give up an item than they'd pay to get it (Kahneman, Knetsch & Thaler 1990, mugs study) | Strong in lab; smaller for traders and experienced users | Owned items feel more valuable; trades need fairness checks because both sides over-value |
| **Mere ownership effect** | Things associated with "me" are rated more positively (Beggan 1992) | Moderate | Name things after the user; "your garden", "your deck" |
| **IKEA effect** | People value things they built themselves more (Norton, Mochon & Ariely 2012) | Moderate; strongest when the build is completed | Let users assemble, arrange, name; make building succeed |
| **Psychological ownership** | Feeling "it's mine" comes from control, investing the self, and intimate knowledge (Pierce, Kostova & Dirks 2001) | Strong theory, used in UX research | Give control (arrange, choose), invest effort (customise), and knowledge (stats, history) |
| **Sunk cost** | Past investment makes people continue | Real but often overstated | Don't design to trap people; design so investment keeps paying off |
| **Completion / Zeigarnik / goal gradient** | Unfinished sets nag; effort increases near the goal (Kivetz, Urminsky & Zheng 2006) | Moderate to strong | Show "11/12"; make the last item findable |
| **Set and collection motivation** | Collectors value sets more than the sum of items | Consumer research on collecting (Belk 1995, gk) | Set bonuses; display shelves |
| **Self-expression / identity** | People choose items that signal who they are (Belk 1988, "extended self") | Strong qualitative evidence | Cosmetics, profile themes, titles |
| **Costly signalling / status** | Rare items show effort, skill, money or being early | Strong in economics/biology; applied to games (gk) | Rare items must be visibly rare and fairly earned |
| **Loss aversion** | Losses hurt about twice as much as gains please | Strong (with debate on size) | Never remove owned items; expiry feels like theft |

### 1.2 Why collecting works on different player types

| Motivation (see [[Player Motivation Models]]) | What they collect for | Give them |
|---|---|---|
| Completion (Quantic Foundry) | 100% | Clear checklists, silhouettes, % complete |
| Power | Stats | Set bonuses that matter a bit (not pay-to-win) |
| Design / expression | Looks | Many combinable cosmetics, a dressing room |
| Fantasy / story | Lore | Item descriptions, origin stories |
| Community / social | Showing off, trading | Profiles, display rooms, trade |
| Discovery | Finding hidden things | Secret items, hints, location-based finds |

### 1.3 The dark side

- **Gambling-like collection** (paid random packs, near-miss reveals, "one more pull") overlaps with loot boxes. Belgium treats paid loot boxes as gambling; Brazil's 2026 decree, the EU DFA proposal and UK industry principles all target them; Roblox requires odds disclosure and restricts paid random items for some audiences ([[Dark Patterns and the Law - Regulation Tracker]]).
- **FOMO cosmetics** (rotating shops, "leaving in 2 hours") work on children especially strongly; the EU DSA minors guidelines discourage engagement-pressure features for minors ([[Designing for Children and Teens - Developmental Psychology]]).
- **Lock-in** through customisation (all your setup is in our cloud, no export) is ownership weaponised. Users notice when they try to leave.

---

## 2. Designing collections

### 2.1 Collection structures

| Structure | Example | Best for | Risk |
|---|---|---|---|
| **Flat checklist** | Pokédex, fish book | Discovery games | Long lists feel endless |
| **Sets / albums** | Monopoly GO sticker albums, Pokémon TCG sets | Mid-term goals with set rewards | Last-sticker frustration (needs trading or pity) |
| **Tiers by rarity** | Common → Mythic pets | Status and long-tail goals | Grind; pay-to-skip pressure |
| **Seasonal collections** | Fortnite season cosmetics | Live ops | FOMO; must be honest about availability |
| **Achievements as collection** | Steam achievements, Xbox Gamerscore | Completionists | Grindy achievements feel like chores |
| **Personal record collections** | Strava segments, Letterboxd diary, Spotify Wrapped | Apps (not games) | Needs consistent tracking |
| **Creation collections** | Builds, decks, playlists | Creative users | Needs good display and sharing |

### 2.2 Starting numbers

| Parameter | Starting value | Why |
|---|---|---|
| Items per set | 6–12 | Fits on one screen; completion within days to weeks |
| Sets visible at start | 2–4 (rest hidden or locked) | Avoids overwhelm |
| Rarity tiers | 3–5 | More than 5 blur together |
| Typical rarity spread per set | 50–70% common weight, 20–35% rare, 5–15% top tier | Top tier rare but reachable |
| Duplicate protection | Guarantee a new item after 5–10 duplicates, or let duplicates convert to a currency (5–10 duplicates ≈ 1 chosen item) | Caps the worst-case grind (see 2.3) |
| Set bonus size | 5–15% boost or a unique cosmetic | Noticeable but not mandatory |
| First collectible | Within the first 60 seconds | Starts ownership early ([[First-Time User Experience]]) |
| First set completed | Session 1–3 | Teaches the loop |
| Hardest permanent set | 2–6 weeks for a regular player | Long-term goal without despair |

### 2.3 Duplicate protection: a simulation (Python, run 2026-12-01)

Ran on 2026-12-01 with Python 3 (20,000 simulated players per row). Set: 12 items — 6 commons at 10% each, 4 rares at 7.5% each, 2 legendaries at 5% each. "Pity" = after N duplicates in a row, the next pull is a guaranteed missing item.

```python
import random, statistics
# 12-item set: 6 common (w=60 total), 4 rare (w=30 total), 2 legendary (w=10 total)
def items():
    return [("c%d"%i, 10.0) for i in range(6)] + [("r%d"%i, 7.5) for i in range(4)] + [("l%d"%i, 5.0) for i in range(2)]
def sim(pity_dupes=None, runs=20000, seed=1):
    rng = random.Random(seed)
    its = items(); names=[n for n,_ in its]; w=[x for _,x in its]
    res=[]
    for _ in range(runs):
        owned=set(); dupes=0; n=0
        while len(owned)<len(its):
            n+=1
            pick=rng.choices(names,w)[0]
            if pick in owned:
                dupes+=1
                if pity_dupes and dupes>=pity_dupes:
                    missing=[x for x in names if x not in owned]
                    owned.add(rng.choice(missing)); dupes=0
            else:
                owned.add(pick)
        res.append(n)
    res.sort()
    return statistics.mean(res), res[len(res)//2], res[int(len(res)*0.9)], res[int(len(res)*0.99)]
for p in [None, 10, 5]:
    m,med,p90,p99 = sim(p)
    print(f"pity={p}: mean={m:.1f} median={med} p90={p90} p99={p99}")
```

Output:

| Rule | Mean pulls | Median | 90th percentile | 99th percentile |
|---|---|---|---|---|
| No protection | 42.2 | 38 | 65 | 108 |
| New item after 10 duplicates | 27.6 | 30 | 36 | 39 |
| New item after 5 duplicates | 22.6 | 24 | 28 | 32 |

**Reading it.** Without protection, the unluckiest 1% need almost 3× the median; those are the players who leave angry reviews. A pity rule barely changes the typical player but removes the tail. Design for the 90th–99th percentile, not the average. Pity counters must be disclosed if the item is paid-random (odds disclosure, [[Dark Patterns and Ethical Monetization]]).

### 2.4 The collection screen

- Show **silhouettes** for missing items with a hint where to find them ("Found in the Desert biome at night").
- Show **% complete** per set and overall; show "1 left" sets first.
- **Tap an owned item** → stats, when and where you got it ("Hatched 2026-11-04, egg #1,203"), how many players own it (rarity feels real when it's measured).
- Let users **favourite and display** items (shelf, profile showcase).
- **Never shame** missing items; no red badges on incomplete sets.

---

## 3. Designing customisation

### 3.1 What makes customisation feel meaningful

| Principle | Do | Don't |
|---|---|---|
| Early agency | A meaningful choice in the first 2 minutes (avatar colour, app theme, pet name) | A 20-slider character creator before play |
| Good free defaults | Free options that look great | Ugly defaults to push paid items |
| Combinatorial | Few pieces that combine into many looks | Single locked bundles only |
| Visible to others | Profiles, lobbies, shared links | Customisation nobody sees |
| Reversible | Preview, undo, outfit presets | Purchases you can't preview |
| Different, not better | Premium cosmetics change looks, not power | Paid stats disguised as cosmetics |
| Accessible | Colour-blind-safe palettes, contrast checks on themes | Themes that make text unreadable |

### 3.2 Customisation in apps (not only games)

| App pattern | Example | Ownership driver |
|---|---|---|
| Themes and app icons | Discord Nitro themes, Telegram themes, iOS alternate icons | Self-expression |
| Workspace layout | Obsidian, Notion, Raycast | Control and investment |
| Presets/profiles | Peripheral suites, audio switchers | Intimate knowledge ("my settings") |
| Year-in-review | Spotify Wrapped, Strava, Letterboxd | Identity summary to share ([[Consumer and Cool App Teardowns]]) |
| Profile badges | GitHub achievements, Discord badges | Status and history |
| Naming things | Pet names, plant names, device names | Mere ownership |

### 3.3 Profile customisation schema (TypeScript)

Not run — check before use. A single schema for profile cosmetics in a web app, game companion or Discord bot. Cosmetics are owned items; the profile references them by id, so items can't be faked by editing the profile.

```ts
// profile.ts
export type CosmeticKind = "banner" | "frame" | "badge" | "title" | "colour" | "background";

export type Cosmetic = {
  id: string;
  kind: CosmeticKind;
  name: string;
  rarity: "common" | "rare" | "epic" | "legendary";
  source: "free" | "earned" | "event" | "premium";
  availability: { from: string; until: string | null; returns: "never" | "may-return" | "permanent" }; // be honest
  accessibility?: { minContrast?: number };     // for colours/backgrounds
};

export type Profile = {
  userId: string;
  equipped: Partial<Record<CosmeticKind, string>>;   // cosmetic ids
  showcase: string[];                               // up to 6 favourite collectibles/badges
  pronouns?: string;
  bio?: string;                                     // filtered, length-capped
};

export const LIMITS = { showcase: 6, bio: 190, title: 32 };

export function equip(profile: Profile, owned: Set<string>, catalogue: Map<string, Cosmetic>, cosmeticId: string): Profile {
  const c = catalogue.get(cosmeticId);
  if (!c) throw new Error("Unknown cosmetic");
  if (!owned.has(cosmeticId) && c.source !== "free") throw new Error("Not owned");
  return { ...profile, equipped: { ...profile.equipped, [c.kind]: cosmeticId } };
}

export function setShowcase(profile: Profile, owned: Set<string>, ids: string[]): Profile {
  const unique = [...new Set(ids)].filter(id => owned.has(id)).slice(0, LIMITS.showcase);
  return { ...profile, showcase: unique };
}

// Honest availability label for shop and profile tooltips.
export function availabilityLabel(c: Cosmetic, now = new Date()): string {
  if (c.availability.returns === "permanent") return "Always available";
  if (c.availability.until && new Date(c.availability.until) < now)
    return c.availability.returns === "never" ? "Event exclusive (no longer available)" : "May return in a future event";
  return c.availability.until ? `Available until ${c.availability.until.slice(0, 10)}` : "Available now";
}
```

---

## 4. Rarity and status, done fairly

| Source of rarity | Signals | Fairness | Use |
|---|---|---|---|
| Skill (beat a hard challenge) | Competence | Fair | Titles, frames, trophy items |
| Time/effort (long grind) | Dedication | Fair if grind is enjoyable | Long-term sets |
| Being early (launch, beta) | Loyalty | Fair if stated in advance | Founder badges |
| Event attendance | Community | Fair if events are accessible across time zones | Event cosmetics; consider "may return" |
| Luck (random drops) | Luck | Fair if free and with pity | Collectibles, shinies |
| Money (premium) | Spending | Fair if cosmetic, priced openly, not random | Premium cosmetics |
| Paid luck (paid random) | Spending + luck | Risky; regulated | Avoid, or disclose odds, pity, age-gate |

**Rule:** make the rarity source visible on the item ("Earned by beating Hard mode", "Founder 2026"), so status is legible and nobody assumes it was bought.

---

## 5. Ownership in trading and economies

- **Both sides over-value their items** (endowment effect), so trades stall. Show reference values (recent trade prices, rarity counts) to anchor expectations.
- **Trading creates social ownership** (stories, friendships) but also scams; secure trades with two-step confirm and server escrow ([[Trading System Walkthrough]]).
- **Untradeable "bound" items** protect status items from being bought; tradeable items create markets. Most games mix both.
- **Never devalue owned items silently.** If you must rebalance, compensate (refund currency, a commemorative variant).

---

## 6. Collection and customisation for minors

| Do | Avoid |
|---|---|
| Earnable collectibles with pity | Paid random collectibles (loot boxes) for under-18s |
| Permanent or returning cosmetics | "Last chance" countdowns aimed at children |
| Private-by-default profiles; showcase visible to friends | Public rarity leaderboards of spending |
| Parent-visible spending history ([[Designing for Children and Teens - Developmental Psychology]]) | Peer-pressure messages ("Your friends all have this") |
| Trades only with friends, value-checked | Open trading with strangers for young age bands |

Roblox: follow PolicyService for paid random items and the platform's age-based rules ([[Monetisation Policy, Safety and Age Rules]]).

---

## 7. Luau: collection log with set bonuses

Not run — check before use. Server-side; set data in a shared module; profile persistence through your DataStore wrapper ([[DataStores, Session Locking and ProfileStore]]).

```lua
--!strict
-- ReplicatedStorage/Shared/CollectionSets.lua
export type SetDef = { id: string, name: string, items: { string }, bonus: { kind: string, amount: number }, cosmetic: string? }
return {
	{ id = "desert", name = "Desert Friends", items = { "Camel", "Scorpion", "Fennec", "Lizard", "Vulture", "Sandworm" },
	  bonus = { kind = "coins_mult", amount = 0.05 }, cosmetic = "DesertFrame" },
	{ id = "ocean", name = "Ocean Pals", items = { "Crab", "Turtle", "Seal", "Octopus", "Shark", "Whale" },
	  bonus = { kind = "speed_mult", amount = 0.05 }, cosmetic = "WaveTrail" },
} :: { SetDef }
```

```lua
--!strict
-- ServerScriptService/CollectionService.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Sets = require(ReplicatedStorage.Shared.CollectionSets)
local Data = require(script.Parent.PlayerData) -- getProfile(player): { Discovered: {[string]: number}, CompletedSets: {[string]: boolean}, Cosmetics: {[string]: boolean} }
local Notify = ReplicatedStorage.Remotes.CollectionNotify :: RemoteEvent

local CollectionService = {}

-- Call when a player first obtains an item (hatch, catch, craft...).
function CollectionService.discover(player: Player, itemId: string)
	local prof = Data.getProfile(player)
	if not prof then return end
	if prof.Discovered[itemId] then return end          -- duplicates don't re-trigger
	prof.Discovered[itemId] = os.time()                  -- when: shown in the item card

	for _, set in Sets do
		if prof.CompletedSets[set.id] then continue end
		local have = 0
		for _, id in set.items do
			if prof.Discovered[id] then have += 1 end
		end
		if table.find(set.items, itemId) then
			Notify:FireClient(player, { kind = "progress", set = set.name, have = have, total = #set.items, item = itemId })
		end
		if have == #set.items then
			prof.CompletedSets[set.id] = true
			if set.cosmetic then prof.Cosmetics[set.cosmetic] = true end
			Notify:FireClient(player, { kind = "set_complete", set = set.name, bonus = set.bonus, cosmetic = set.cosmetic })
		end
	end
end

-- Multipliers from completed sets, applied by the economy code.
function CollectionService.bonus(player: Player, kind: string): number
	local prof = Data.getProfile(player)
	if not prof then return 0 end
	local total = 0
	for _, set in Sets do
		if prof.CompletedSets[set.id] and set.bonus.kind == kind then total += set.bonus.amount end
	end
	return math.min(total, 0.5)   -- cap stacking
end

return CollectionService
```

Client: show the set progress toast ("Desert Friends 5/6"), and a celebration with the new frame on completion ([[Delight and Polish Details]]). Award a Roblox badge for each completed set if you want it on the player's profile ([[Badges, Achievements and Collection Logs in Roblox]]).

---

## Decision guide

| If… | Do this |
|---|---|
| Players stop collecting mid-set | Check the 90th-percentile time to complete; add pity or duplicate conversion |
| Nobody uses customisation | Make it visible to others (lobby, profile, share card) and offer it in the first session |
| Premium cosmetics outsell everything and players complain | Check free options are good; add earnable cosmetics of similar quality |
| Event items cause FOMO complaints | Label "may return" honestly; bring popular items back in later events |
| Collections feel endless | Split into sets of 6–12; show "almost done" sets first |
| App (not game) users churn | Add ownership: presets, naming, a personal stats page, a yearly recap; make export easy |
| Audience includes children | No paid random items; permanent or returning cosmetics; friend-only trades |

---

## What great looks like

- [ ] First owned/customised thing within **60 seconds** (name, colour, first item).
- [ ] Collection screen with **silhouettes, hints, % complete** and per-item history.
- [ ] Sets of **6–12** items; worst-case (p99) completion time checked by simulation.
- [ ] **Duplicate protection** (pity or conversion) on every random source, disclosed if paid.
- [ ] Free cosmetics that look good; premium ones that are **different, not stronger**.
- [ ] Rarity source shown on every rare item.
- [ ] Customisation **visible to others** in at least one place.
- [ ] **No removal** of owned items; compensation for rebalances.
- [ ] Honest availability labels on limited items.
- [ ] Export or portability for user-created setups in apps.
- [ ] Minors: no paid random items, friend-only trades, parent-visible spending.

---

## Worked example: a Roblox pet game's collection book

**Situation.** Players hatch pets but stop after 2–3 days. Pets are in a flat inventory of 60 entries; legendaries are 0.5%; no duplicate handling.

**Changes.**
1. Group 60 pets into **8 regional sets** (6–9 pets each) with a 5% set bonus (capped at 50% total) and a unique frame cosmetic.
2. Collection book with silhouettes and "Found in…" hints; "almost done" sets sorted first.
3. **Duplicate conversion:** each duplicate gives Pet Dust; 8 dust = choose any missing common/rare from a set you've started (legendaries excluded but get pity: guaranteed after 120 hatches from that egg, disclosed on the egg).
4. Item cards show hatch date and "owned by 3.2% of players" (computed daily).
5. **Showcase shelf** in the player's plot shows 6 favourite pets to visitors.
6. Free egg path covers all sets; Robux eggs are faster but not exclusive (no paid-only pets).

**Measure.** D3 and D7 retention, sets completed per player, % of players at ≥1 completed set by day 3 (target 50%+), and complaint keywords ("never get", "rigged") in feedback ([[Engagement Metrics and Benchmarks]]).

---

## Worked example 2: Discord bot profile cards

**Situation.** A levelling bot's `/rank` card is identical for everyone; servers say members don't care about levels.

**Changes.**
1. **Profile cosmetics**: banner backgrounds, frames, accent colours, a title. Free set of 8 good-looking options; earned ones at level milestones (10, 25, 50); event ones for server events; premium ones (cosmetic only) for supporters.
2. **Showcase**: 3 badges of the member's choice on the card (e.g. "Helped 50 newcomers", "Event 2026 Winter").
3. **Rarity legible**: each badge's tooltip in `/badges` says how it was earned and how many members have it.
4. Card colours checked for contrast against text automatically (reject a background if contrast < 4.5:1, [[Accessibility as Motivation and Retention]]).
5. No paid random boxes; event cosmetics marked "may return".

**discord.js sketch (equip command).** Not run — check before use.

```ts
import { ChatInputCommandInteraction, MessageFlags } from "discord.js";
import { equip, type Profile, type Cosmetic } from "./profile";

export async function handleEquip(i: ChatInputCommandInteraction, load: (u: string) => Promise<{ profile: Profile; owned: Set<string> }>,
                                  save: (p: Profile) => Promise<void>, catalogue: Map<string, Cosmetic>) {
  const id = i.options.getString("cosmetic", true);
  const { profile, owned } = await load(i.user.id);
  try {
    const next = equip(profile, owned, catalogue, id);
    await save(next);
    await i.reply({ content: `Equipped **${catalogue.get(id)!.name}**. Check it with /rank.`, flags: MessageFlags.Ephemeral });
  } catch (e) {
    const c = catalogue.get(id);
    const hint = c?.source === "earned" ? "Keep chatting to unlock it." : c?.source === "event" ? "This one came from an event." : "";
    await i.reply({ content: `You don't own that yet. ${hint}`, flags: MessageFlags.Ephemeral });
  }
}
```

Use an autocomplete that only lists owned cosmetics to avoid the error path ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]). For the levelling side, see [[Discord Levelling, XP and Leaderboards Build]].

---

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| One giant flat collection | Endless, no mid-term goals | Sets of 6–12 with set rewards |
| Rarity tuned by the mean only | Unlucky players quit | Simulate p90/p99; add pity |
| Premium cosmetics with stat boosts | Pay-to-win; resentment | Cosmetic-only premium; earnable equivalents |
| Fake scarcity ("only 3 left!" on digital items) | Deceptive; illegal in places | Real limits only, stated up front |
| Removing items in a rebalance | Loss aversion; trust collapse | Keep items, add compensation or variants |
| Customisation only in a hidden menu | No one sees it, no one cares | Show it in lobbies, profiles, share cards |
| Paid random collectibles for a young audience | Gambling-like; regulated | Earned collectibles; direct-purchase cosmetics |
| Themes without contrast checks | Unreadable text | Contrast validation on every theme |

## FAQ

**Is the endowment effect real or a lab artefact?** Robust in many studies, weaker for experienced traders and when items are clearly for exchange. Treat it as a tendency, not a law.

**How rare should the rarest item be?** Rare enough to be special, findable enough to be a goal: commonly 0.1–1% per pull for top tier, with pity. Above 1-in-1,000 without pity, most players will never see it.

**Should cosmetics be tradeable?** Tradeable cosmetics create markets and stories but also scams and real-money trading. Bind status items (achievements); allow trading of collectibles with server checks.

**Does customisation improve retention?** Customisation correlates with retention in many games (gk); causality is hard to prove. It reliably increases attachment when others can see it.

**How do apps use ownership without being manipulative?** Ownership that reflects real value (your setup, your history, your creations) plus easy export. Manipulation is when leaving means losing something you made.

**Are collection logs OK for kids?** Yes, earned collections are one of the healthiest motivators for children; avoid paid randomness and countdown pressure.

## Pitfalls

- Duplicate floods without use (100 copies of a common): give duplicates a purpose (dust, fusion, gifting).
- Collection progress lost on data errors destroys trust; collections must save reliably and be recoverable.
- Too many cosmetic slots dilute each; start with 3–4 kinds.
- Rarity percentages that differ from what players observe lead to "rigged" accusations; publish and test them ([[Dark Patterns and Ethical Monetization]] has odds tests).
- Event-exclusive items in time zones that never see the event; schedule twice ([[Localisation and Cultural Differences in Motivation]]).

## Unverified / changes fast

- Research citations (Kahneman et al. 1990, Norton et al. 2012, Pierce et al. 2001, Belk 1988/1995, Kivetz et al. 2006, Beggan 1992) are from general knowledge; not re-checked on 2026-12-01.
- "Customisation correlates with retention" is general industry knowledge, **unverified** with a primary study.
- Regulatory points on loot boxes summarise [[Dark Patterns and the Law - Regulation Tracker]]; check it for dates.
- The simulation (section 2.3) was run on 2026-12-01; its numbers apply only to the stated set and weights.

## Real-world references

- [[Gaming and Social App Teardowns]] — Pet Simulator 99, Adopt Me!, Fortnite cosmetics.
- [[Mobile Game Teardowns]] — Monopoly GO albums, Pokémon TCG Pocket.
- [[Consumer and Cool App Teardowns]] — Spotify Wrapped and Letterboxd as identity collections.
- [[Design and Creative Tool Teardowns]] — IKEA effect in creative tools (templates, replay).
- [[Reading List - Books for App and Game Developers]].

## Sources

- Simulation: Python 3, run locally 2026-12-01 (code above).
- Research from knowledge: Kahneman, Knetsch & Thaler (1990) *J. Political Economy*; Norton, Mochon & Ariely (2012) *J. Consumer Psychology*; Pierce, Kostova & Dirks (2001) *Academy of Management Review*; Belk (1988) *J. Consumer Research*; Kivetz, Urminsky & Zheng (2006) *J. Marketing Research*.
- Legal context: see the Sources of [[Dark Patterns and the Law - Regulation Tracker]].

## Related

- [[Player & User Psychology MOC]] · [[Core Loops, Progression and Rewards]] · [[Player Motivation Models]] · [[Behavioural Science Cheat Sheet for Product Design]]
- [[Dark Patterns and Ethical Monetization]] · [[Designing for Children and Teens - Developmental Psychology]] · [[Cooperation, Gifting and Social Play Psychology]]
- [[Badges, Achievements and Collection Logs in Roblox]] · [[Avatars, Character Customisation and Layered Clothing]] · [[Feature Ideas Bank]]
