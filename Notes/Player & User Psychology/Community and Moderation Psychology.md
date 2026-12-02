---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [psychology, community, moderation, discord, roblox, safety]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "Why online communities turn toxic and how to keep them healthy: the online disinhibition effect, 'anyone can become a troll' (Cheng 2017), Riot's finding that most toxicity comes from ordinary players having a bad day, griefing types, norms and Ostrom-style graduated sanctions, reporting and positive-play systems (honor, endorsements, restricted chat), Discord server setup and AutoMod, and Roblox community safety (filtering, age-checked chat, Sentinel, BanAsync) with Luau code."
use-when: ["setting up a Discord server for an app or game", "designing chat, trading or PvP in a Roblox game without griefing", "building report, mute and ban tools", "adding positive-play rewards like endorsements or commendations", "writing community rules and choosing moderators", "filtering user or AI text in a Roblox experience"]
stack: [discord, roblox, luau, community]
level: intermediate
---

# Community and Moderation Psychology

> [!summary] TL;DR
> - Most bad behaviour comes from **ordinary people on a bad day**, not a few trolls. Riot found consistently toxic players produced only about **5%** of toxicity in League of Legends. Banning trolls alone doesn't fix a community; **norms, design and fast feedback** do.
> - Toxicity is contagious: seeing trolling plus a bad mood roughly doubles the chance someone trolls (Cheng et al., 2017). Clean up visible bad posts fast, pin good examples, and design calm-down points.
> - Design out harm before moderating it: **restricted or opt-in communication, safe zones, opt-in PvP, base protection, trade confirmations, no public shaming.**
> - Sanctions work best when **fast, explained, graduated and reversible** (Ostrom's commons principles; Riot's reform cards). Tell reporters when action was taken.
> - Reward the good: endorsements (Overwatch), honor (League), gifting, helper roles. Positive systems shift norms more cheaply than punishment.
> - Roblox: all player-visible text from players **must** go through Roblox filtering (`TextChatService` does chat; use `TextService:FilterStringAsync` for signs, pet names, AI output). Since January 2026, chat requires a facial age check and chat is grouped by age band. Use `Players:BanAsync` for experience bans.

## Use this note when

- You are starting a Discord, forum or in-game community.
- You are designing any feature where players affect each other (chat, trading, PvP, building, voting).
- **Read instead:** building a Discord bot → [[Discord Bots Build Guide]]; Roblox safety and monetisation rules → [[Monetisation Policy, Safety and Age Rules]]; user feedback channels → [[User Feedback Loops and Building in Public]]; support process → [[Customer Support and Refunds Playbook]]; social virality → [[Roblox Audience and Virality]].

## Why people behave badly online

### The online disinhibition effect (Suler, 2004)

John Suler listed six factors that loosen normal restraint online:

1. **Dissociative anonymity**: "you don't know me".
2. **Invisibility**: no one sees my face.
3. **Asynchronicity**: I don't see the immediate reaction.
4. **Solipsistic introjection**: the other person becomes a voice in my head.
5. **Dissociative imagination**: "it's just a game".
6. **Minimisation of authority**: no one in charge is visible.

Each one points to a design counter: visible identity or reputation (1, 2), visible reactions (3), human cues such as avatars and names (4), reminders that real people are here (5), and visible moderators and rules (6).

### Anyone can become a troll (Cheng et al., CSCW 2017)

Cheng, Bernstein, Danescu-Niculescu-Mizil and Leskovec ran an experiment and analysed CNN.com comments. **Negative mood** (from a hard task, or time of day: late night and Mondays) and **seeing others' troll comments** both raised trolling, and together they roughly doubled it compared with neither. Trolling spreads through threads.

**Implication:** visible bad behaviour breeds more. Remove it quickly, collapse it, or hold first posts for review. Peak-hour and late-night moderation coverage matters.

### Riot Games' research (2012–2015)

Riot's player behaviour team, led by Jeffrey Lin, studied League of Legends chat:

- The most persistently toxic players produced only about **5%** of toxicity (Scientific American, Nature 2015 coverage). Reports put the share from "neutral and positive players having a bad day" at about **87%** (secondary figure).
- **Fast, specific feedback** improved behaviour: "reform cards" showing the exact chat lines that got a penalty, and penalties delivered soon after the match, led many penalised players to improve.
- **Defaults matter**: turning cross-team chat off by default (opt-in) cut negative chat sharply while positive chat stayed about the same (Riot GDC 2013 talk; exact percentages **unverified**).
- **Priming experiments**: loading-screen tips and colours changed behaviour by small but measurable amounts (the "Optimus experiment", reported at GDC).

### Norms and social proof

- **Descriptive norms** (what people do) beat **injunctive norms** (what you're told to do) when they conflict. Cialdini's Petrified Forest study (2003): a sign saying many visitors steal wood **increased** theft. Don't announce "so many people are breaking the rules".
- **Broken-windows logic** in communities: small unaddressed disorder (spam, off-topic slurs) signals that nobody cares.
- **Newcomers learn norms from the first things they see.** Kraut and Resnick's "Building Successful Online Communities" (2012) recommends showing newcomers examples of good contributions, giving them a safe place to start, and having veterans welcome them.

### Griefing

Griefing is play aimed at ruining others' experience. Foo and Koivisto (2004) grouped it into **harassment**, **power imposition** (killing weaker players, spawn camping), **scamming** (trade tricks) and **greed play** (exploiting rules for gain regardless of others). Bartle's "killers" ([[Player Motivation Models]]) enjoy acting on other players; give that drive a consensual outlet (PvP arenas, opt-in duels) instead of open fields of victims.

### Commons governance (Ostrom, 1990)

Elinor Ostrom's design principles for lasting shared resources map well onto communities:

| Ostrom principle | Community version |
|---|---|
| Clear boundaries | Clear who's a member and what the space is for |
| Rules fit local conditions | Rules written for this community, not copied |
| Members help make rules | Rule-change channel or polls for veterans |
| Monitoring by accountable people | Visible mods, mod log |
| **Graduated sanctions** | Warning → timeout → kick → ban |
| Cheap conflict resolution | Appeal channel or form |
| Right to organise | Community-run events allowed |

## Design out harm first

Cheaper and more reliable than moderation:

- **Restricted communication**: Journey (2012) had no text or voice, only a musical chirp; players describe strangers as kind. Dark Souls messages use a fixed vocabulary. Rocket League's quick chat. Restricted vocabularies keep social presence without abuse.
- **Opt-in channels**: cross-team chat off by default; voice off by default for younger players.
- **Consent for player-vs-player harm**: PvP toggles, duel requests, safe zones around spawns and shops.
- **Ownership and protection**: base plots only editable by owner and invited friends; build permissions.
- **Trade safety**: two-step confirmation showing both sides' final items, a short lock timer before confirm, value warnings for very uneven trades, trade history.
- **No public losing spotlight**: avoid kill feeds that name and shame new players; avoid leaderboards of "worst".
- **Rate limits**: chat slow-down in busy servers; limits on friend requests and invites.
- **Calm-down beats**: rounds end with a neutral lobby, not instant re-queue into the same opponent.

## Reporting, sanctions and feedback

### Reporting UX

- Report from the context (the message, the player card) in two taps, with categories.
- Capture evidence automatically (message IDs, server, timestamp, last N chat lines) so you don't rely on screenshots.
- **Close the loop**: "Thanks, we took action on a player you reported." Riot, Blizzard and others added such notifications; they increase trust in reporting (claim from press coverage, **unverified** as a measured effect).
- Guard against **weaponised reporting** (mass reports on someone a group dislikes): weight reports by reporter accuracy, deduplicate by group, require human review for bans.

### Sanctions

- **Graduated**: warning → mute/timeout → temporary ban → permanent ban. Severe harm (grooming, threats, doxxing, hate) skips steps.
- **Fast**: closer to the act means more learning.
- **Specific**: show what rule and what message.
- **Path back**: appeal route; the record decays after good behaviour.
- **Shadow mutes** (the user doesn't know they're muted) stop attention-seekers but feel unfair if exposed; use sparingly and for spam.

### Positive play systems

| System | Example | Effect |
|---|---|---|
| **Endorsements / commendations** | Overwatch endorsements (2018): Sportsmanship, Good Teammate, Shot Caller | Blizzard reported fewer matches with abusive chat after launch (figures **unverified**) |
| **Honor levels** | League of Legends Honor (2017), rewards for staying honourable | Rewards long-term good standing |
| **Gifting** | Gift items or currency to friends | Builds reciprocity and relatedness |
| **Helper roles** | Discord "Helper" role, mentor badges in game | Status for good behaviour |
| **Co-op goals** | Server-wide goals, community events | Shared identity, "us" not "me vs you" |

Rules for positive systems: rewards should be **social** (badges, recognition) more than **material** (to avoid farming), endorsements limited per match, no self-endorsement, decay over time so status reflects recent behaviour.

## Discord for a solo dev

### Server structure

- `announcements` (read-only, follows), `changelog` (read-only), `rules` (with membership screening), `general`, `help` as a **Forum channel** with tags (bug, question, feature request), `showcase`, `off-topic`, a private `mod-log`, and a `beta` channel gated by role.
- Use **Onboarding** (questions that assign roles and channels) so newcomers land in the right place.
- Keep channel count low at the start. Empty channels make a server feel dead.

### Built-in tools

- **AutoMod**: keyword filters with custom lists, spam detection, mention-spam limits, block links in `general` for new members; actions block, alert to `mod-log`, or time out.
- **Verification level** (email, account age, phone) and **membership screening** (accept rules first).
- **Slow mode** per channel; **timeouts** up to 28 days; role permissions so only mods can ping `@everyone`.
- **Audit log** and a mod-log channel for every action.

### Scams that target your users

- **Impersonation**: fake "developer" or "support" accounts DM users with "free licence", "update required" links or "I accidentally reported you" scams. Post a pinned rule: "Staff will never DM you first. We never ask for licence keys, passwords or payment details." For any security app (2FA app, password manager) this line is essential ([[Selling a Security App]]).
- Block lookalike invites and file attachments from new members.

### Moderators

- Pick mods from regulars who already help, not people who ask for power.
- Write a short mod handbook: tone, sanctions ladder, when to escalate.
- Don't be the only mod in more than ~200 active members. Burnout is real ([[Focus, Time and Burnout for Part-Time Devs]]).
- A community should not be your only support channel: offer email or a form too.

### Law

Discord is the service provider for your server; you're bound by Discord's Terms and Community Guidelines. If you run **your own** user-to-user chat in a desktop or web app with UK users, the UK Online Safety Act 2023 may apply to you directly (risk assessments, reporting tools, child safety duties). Scope for tiny services is **unverified** here; check Ofcom's guidance before adding chat.

## Roblox community safety

### Platform layers (what Roblox does for you)

- **Text filtering**: `TextChatService` filters chat automatically. Any other text a player creates that other players see (sign text, pet names, guild names, bios) must be filtered by you with `TextService`.
- **Age-checked chat**: Roblox began facial age estimation (vendor Persona, images deleted after processing) in November 2025; Roblox told Ofcom that from January 2026 all users globally need an age check to chat. Users are placed in bands (under 9, 9–12, 13–15, 16–17, 18–20, 21+) and chat mainly within similar bands unless they are **Trusted Connections**. Chat is off by default for under-9s without parental consent.
- **Account tiers**: Roblox Kids (5–8) and Select (9–15) restrict content and communication further ([[Roblox Audience and Virality]]).
- **Sentinel**: an AI system that looks for early signs of child endangerment in chat (one-minute snapshots, contrastive learning), running since late 2024 and open-sourced in August 2025; flagged cases go to human investigators.
- **Voice**: age-gated and ML-moderated (from knowledge).

### What you must build

- Filter all player-created text shown to others, plus any **AI-generated** text ([[AI Features and User Trust Psychology]]).
- In-experience mute and block buttons on player cards.
- Server-side validation for trades and building permissions ([[Client-Server Architecture and Remote Security]]).
- Experience bans for repeat griefers with `Players:BanAsync`.
- No off-platform links or pressure to move to other apps; Roblox rules forbid directing users off-platform in many cases ([[Monetisation Policy, Safety and Age Rules]]).

### Code: filtering custom text and banning (Luau)

Not run in Studio; check the API reference for current signatures.

```lua
--!strict
local TextService = game:GetService("TextService")
local Players = game:GetService("Players")

-- Filter text one player wrote (e.g. a pet name) before showing it to everyone.
local function filterForEveryone(text: string, fromPlayer: Player): string?
	local ok, result = pcall(function()
		return TextService:FilterStringAsync(text, fromPlayer.UserId, Enum.TextFilterContext.PublicChat)
	end)
	if not ok then
		warn("Filter failed:", result)
		return nil -- show nothing rather than unfiltered text
	end
	local ok2, filtered = pcall(function()
		return (result :: TextFilterResult):GetNonChatStringForBroadcastAsync()
	end)
	if not ok2 then
		return nil
	end
	return filtered :: string
end

-- Temporary experience ban for repeated griefing (applies across the universe).
local function tempBan(userId: number, days: number, reason: string)
	local ok, err = pcall(function()
		Players:BanAsync({
			UserIds = { userId },
			ApplyToUniverse = true,
			Duration = days * 24 * 60 * 60, -- seconds; -1 = permanent
			DisplayReason = "You were banned for " .. days .. " days: " .. reason,
			PrivateReason = "Auto: 3 confirmed griefing reports",
			ExcludeAltAccounts = false,
		})
	end)
	if not ok then
		warn("BanAsync failed:", err)
	end
end
```

Notes:
- Fail closed: if filtering errors, show nothing.
- Never filter on the client only; filter on the server.
- Keep `DisplayReason` short and specific: it is the "reform card".

### Roblox design patterns against griefing

- Spawn and shop safe zones with no damage or pushing.
- Plot ownership with friend permissions; reset tools only for owners.
- Opt-in PvP flag with a visible icon.
- Vote-kick only with a minimum player count and a cooldown; groups abuse it otherwise.
- Trade window with final-confirm countdown and server-side item checks.

## Discord engagement patterns that keep a community healthy

Discord communities live or die by rhythm and newcomer experience. Patterns that work, with starting numbers:

| Pattern | How | Starting numbers | Watch out |
|---|---|---|---|
| **Newcomer path** | Onboarding questions → 1–3 starter channels → an #introductions prompt | Newcomer's first message within 24 h: aim 30%+ | Too many channels; new members see a dead server |
| **Recurring rituals** | Weekly game night, monthly showcase, dev Q&A, changelog posts | 1 weekly + 1 monthly event, same day and time | Burnout if the developer runs everything; rotate hosts |
| **Visible responsiveness** | Staff reply to #help forum posts | First reply within 24 h on 90% of posts | Staff answering everything prevents peer helpers emerging |
| **Peer helpers** | "Helper" role for members with many accepted answers | Invite after ~10 helpful answers | Material rewards get farmed; keep it social |
| **Feedback loop** | Forum channel for suggestions with tags and "planned / shipped" status | Close the loop on shipped suggestions in the changelog | Promising everything |
| **Healthy XP/levelling** | Optional levelling bot with XP cooldown (e.g. 60 s) and no XP in spam-prone channels | Cosmetic roles at a few milestones | XP farming; level-gated channels that exclude newcomers |
| **Calm moderation** | AutoMod + slow mode in hot channels + timeouts | Slow mode 10–30 s during events | Public call-outs |

### Discord's 2026 safety context

- **Minimum age 13** (higher in some countries). Since 2026, Discord applies **teen-appropriate defaults** to all accounts unless the user is age-assured as an adult; a global age-assurance rollout started on **2026-09-22** (press reports). Age-restricted channels and some settings need age assurance. Design communities that work for teens by default.
- **UK:** Ofcom's Protection of Children Codes under the Online Safety Act came into force on **2025-07-25**. Discord carries the platform duties, but a community you run off-platform (your own forum, in-app chat) may bring duties to you.
- **EU:** the DSA Article 28 guidelines (July 2025) push platforms toward safe defaults for minors (no streak and notification pressure, private-by-default accounts).

### Code: graduated sanctions for a Discord moderation bot (TypeScript, discord.js v14)

Not run — check before use. Applies warning → 10 min timeout → 24 h timeout → kick, stores strikes that decay after 30 days, and tells the member exactly which rule and message caused it (the "reform card").

```ts
import { GuildMember, EmbedBuilder, TextChannel } from "discord.js";

const LADDER = [
  { action: "warn" as const },
  { action: "timeout" as const, ms: 10 * 60_000 },
  { action: "timeout" as const, ms: 24 * 60 * 60_000 },
  { action: "kick" as const },
];
const STRIKE_DECAY_MS = 30 * 24 * 60 * 60_000;

export interface StrikeStore {
  // Returns active strikes (not yet decayed) for this member.
  activeStrikes(guildId: string, userId: string, since: number): Promise<number>;
  addStrike(guildId: string, userId: string, rule: string, messageExcerpt: string, at: number): Promise<void>;
}

export async function sanction(
  member: GuildMember, rule: string, messageExcerpt: string, store: StrikeStore, modLog: TextChannel
) {
  const now = Date.now();
  const prior = await store.activeStrikes(member.guild.id, member.id, now - STRIKE_DECAY_MS);
  const step = LADDER[Math.min(prior, LADDER.length - 1)];
  await store.addStrike(member.guild.id, member.id, rule, messageExcerpt, now);

  const reason = `Rule: ${rule}. Message: "${messageExcerpt.slice(0, 120)}"`;
  const card = new EmbedBuilder()
    .setTitle("A moderator action was applied")
    .setDescription(`${reason}\nThis strike expires in 30 days. To appeal, use /appeal in the server.`);

  // Tell the member first (DMs may be closed; ignore failures).
  await member.send({ embeds: [card] }).catch(() => undefined);

  if (step.action === "timeout") await member.timeout(step.ms, reason);
  if (step.action === "kick") await member.kick(reason);

  await modLog.send(`${step.action.toUpperCase()} ${member.user.tag} (${member.id}) — ${reason} — prior strikes: ${prior}`);
}
```

Severe harms (threats, grooming, doxxing, hate) skip the ladder: remove, ban and report to Discord Trust & Safety. Permissions needed: Moderate Members and Kick Members only, never Administrator ([[Discord Bot Security, Permissions and Abuse Prevention]]).

## Measuring community health (a measurement plan)

| Metric | Definition | Healthy direction / starting target |
|---|---|---|
| Newcomer activation | % of new members who post within 24 h (or within 7 days) | 30%+ in 24 h for a focused server |
| Newcomer retention | % of new members who post again in days 8–30 | Rising month on month |
| Response time | Median time to first reply in #help | Under 24 h; under 2 h for paid products |
| Peer answer share | % of #help threads answered by non-staff | Rising toward 50%+ |
| Removal rate | Messages removed by AutoMod or mods ÷ all messages | Low and stable; spikes = raids or a norm problem |
| Repeat offender rate | Members with 2+ strikes ÷ members with any strike | Under ~10%: sanctions are teaching |
| Report closure time | Median time from report to decision | Under 24 h |
| Mod load | Actions per moderator per week | Watch for burnout; add mods when rising |
| Sentiment of new threads | Share tagged as complaint vs question vs showcase | Showcase and question growing |

For a Roblox game, add: trade report rate, mute/block rate per 1,000 sessions, and `BanAsync` appeals overturned (a high overturn rate means automation is too harsh).

## Second worked example: comments in a web app (recipe-sharing site)

**Situation:** a recipe-sharing web app adds comments under recipes. Users include teens. The team is two people.

1. **Design out harm:** comments only from accounts older than 24 hours; first comment from each new account held for review; links in comments disabled for accounts under 7 days old; no anonymous comments.
2. **Norm-setting:** each recipe shows the two most helpful comments first ("Tried with oat milk, worked great"), which sets a descriptive norm of useful feedback. A short prompt above the box: "Share what you changed or how it turned out."
3. **Reporting:** "Report" in the comment menu with 4 categories; evidence (comment id, text, author) captured automatically; reporter told "Thanks, we'll review it" and later "We removed a comment you reported."
4. **Automation:** a text-classification API flags toxicity for review rather than auto-deleting (false positives on cooking words like "beat", "kill the heat" are common). Rate limit: 5 comments per 10 minutes per account.
5. **Sanctions:** comment hidden → 24 h comment lock → 7-day lock → account suspension, each with the rule and the text shown.
6. **Law:** with UK users, user-to-user comments bring Online Safety Act duties (illegal-content and, if children are likely users, children's risk assessment). Write a short risk assessment, keep reporting easy, and act on reports promptly. Check Ofcom's guidance for small services.
7. **Measure:** comments per 1,000 recipe views, share of comments reported (target under 0.5%), median review time (under 24 h), repeat offenders.

## What great looks like (community acceptance checklist)

- [ ] Harmful interactions designed out first (defaults, safe zones, quick chat, trade locks, new-account limits)
- [ ] Rules: under 10, positive, specific, shown at join and linked from every report
- [ ] Reporting in context in ≤ 2 taps, evidence captured automatically, reporter told the outcome
- [ ] Graduated, explained, decaying sanctions with an appeal route; severe harms skip the ladder
- [ ] Positive-play recognition (helpers, endorsements, showcases) that is social, capped and non-farmable
- [ ] All user and AI text filtered server-side where the platform requires it (Roblox), fail closed
- [ ] Health metrics on a dashboard: newcomer activation, response time, removal rate, repeat offenders
- [ ] A moderator plan and handbook before the community passes ~200 active members

## Common AI mistakes with communities

- **Defaulting to ban-heavy moderation.** Most harm comes from ordinary users; design and fast feedback do more.
- **Auto-deleting on keyword matches without review.** False positives drive away good members; flag first.
- **Building bots that require Administrator.** Ask for the exact permissions needed.
- **XP for every message.** It rewards spam; add cooldowns and channel exclusions.
- **Announcing bans publicly** as deterrence. It spreads a norm of misbehaviour.
- **Forgetting the law for off-platform chat.** Your own chat or comments can bring UK Online Safety Act duties.

## Worked example

**Launching trading in an example Roblox simulator plus a 13+ Discord server, without a scam wave.**

Trading is the feature most likely to create both community (gifting, swapping duplicates) and harm (scams, pressure on younger players). Riot's research says most bad moments come from ordinary players, so design and defaults do most of the work.

**1. Trading design (in game):**

| Rule | Why | Detail |
|---|---|---|
| Two-step trade window with a 3-second "Confirm" lock after any change | Stops last-second swaps (classic scam) | Any item change resets both confirms |
| Item value hints from the game itself (rarity, not market price) | Reduces "value scams" on young players | Shown as rarity icon + text, never colour alone |
| Trades only between players in the same server, from the player card | No off-platform trade deals | No free-text trade notes; quick-chat phrases only ("Want this?", "No thanks") |
| Unlock trading after 2 hours of total play and one rebirth | Raises the cost of throwaway scam accounts | Explained in the UI ("Trading unlocks at Rebirth 1") |
| Daily limit of 20 trades, and a "gift" option with no return item | Limits farming and makes kindness easy | Gifts show a small thank-you emote |
| `PolicyService` `IsPaidItemTradingAllowed` checked | Some regions restrict trading paid random items | Fail closed: paid-random-origin items untradeable if the check fails |
| Trade log kept server-side for 30 days | Evidence for reports and rollbacks | Item ids, timestamps, user ids |

**2. Reporting and sanctions:**
- "Report trade" on the trade history screen captures the trade log automatically; reporter sees "Thanks, we've received this" and later "Action taken" (no details).
- Ladder: warning → 24 h trade lock → 7-day trade lock → `BanAsync` from the experience for repeat confirmed scams (with a reason string the player sees).
- Positive play: "Helpful trader" endorsement after 10 completed trades with no reports, cosmetic only, capped at one per trading partner per week.

**3. Discord (13+, linked from the Roblox group, not from in-game for under-13s):**
- Onboarding questions route people to channels; AutoMod blocks invite links, "free Robux" phrases and external links in trade channels.
- Pinned rule in every channel: "Staff never DM you first and never ask for your password or cookie."
- Slow mode of 30 s in trading talk; no trading of in-game items for real money or Robux outside the game.
- Two volunteer moderators recruited from long-term players once the server passes about 500 members, with a one-page handbook.

**4. Events to track:**

| Event | Property | Healthy sign |
|---|---|---|
| `trade_completed` | items count, gift true/false | Gifts 10%+ of trades |
| `trade_cancelled_after_change` | — | Shows the confirm lock catching swaps |
| `trade_reported` | reason | Under 1% of trades |
| `trade_sanction_applied` | ladder step | Most stop at warning |
| `endorsement_given` | — | Rising; no spike from one account |
| Discord AutoMod hits | rule | Spikes show raids early |

**Target after a month:** trade reports under 1% of trades, repeat offenders under 10% of sanctioned players, and co-play sessions rising (trading should add relatedness).

## Pitfalls

- **Ban-only moderation.** Doesn't touch the 90%+ of bad moments from ordinary players. Fix: norms, design and fast feedback.
- **Announcing how bad things are.** A descriptive norm of misbehaviour. Fix: highlight good behaviour, act quietly on bad.
- **Slow removal of visible toxicity.** It spreads. Fix: AutoMod, review queues, peak-hour cover.
- **Material rewards for "good behaviour".** Farmed. Fix: social and cosmetic recognition with limits.
- **Opaque bans.** Users can't learn and appeal angrily. Fix: say which rule and what content.
- **Unfiltered custom text on Roblox.** Policy violation and safety risk. Fix: `TextService` on the server, fail closed.
- **Vote-kick and report systems without abuse protection.** Fix: thresholds, cooldowns, human review for bans.
- **Solo moderation of a growing server.** Fix: recruit helpers early, write a mod handbook.
- **Users scammed by impersonators.** Fix: pinned "we never DM first" rule; staff role colour and badge.

## Checklist

- [ ] Communication defaults: opt-in where harm is likely; restricted chat or quick chat considered
- [ ] Safe zones, opt-in PvP, build permissions and safe trading in place
- [ ] Rules written short, positive and specific; shown at join
- [ ] Report button in context, evidence captured, reporter told when action is taken
- [ ] Graduated sanctions with reasons and an appeal route
- [ ] Positive-play system (endorsements, helper roles, gifting) with limits
- [ ] Discord: onboarding, AutoMod, verification, slow mode, mod-log, "we never DM first" rule
- [ ] Roblox: all custom and AI text filtered server-side; mute/block on player cards; `BanAsync` ladder
- [ ] Moderator plan beyond yourself once the community grows

## FAQ

**Do I need a Discord server at launch?**
No. Start with the Roblox group or a simple feedback form. Open Discord when you have enough players to keep it active and time to moderate it, and make it 13+ (Discord's minimum age).

**What's the cheapest thing that cuts toxicity?**
Design defaults: opt-in PvP, safe zones, quick chat instead of free text, and fast removal of visible bad behaviour. Riot found most toxicity comes from ordinary players having a bad moment, so prevention beats bans.

**Do I have to filter text on Roblox?**
Yes. All player-made text shown to others (pet names, signs, trade notes) and any AI-generated text must go through `TextService` filtering on the server. Fail closed if filtering errors.

**Should I reward good behaviour with currency?**
Prefer social and cosmetic recognition with limits. Currency rewards get farmed and can crowd out real kindness (overjustification).

**How do I stop trading scams?**
Confirm locks that reset on change, same-server trading only, no free-text deals, unlock after some play time, a trade log for reports, and a clear "staff never DM first" rule.

**Does the UK Online Safety Act apply to my game?**
Possibly, if your own service lets users share content with each other, even if small. On Roblox, the platform carries most duties, but your Discord and any website you run are yours. Check Ofcom's guidance.

**How public should bans be?**
Tell the banned player the rule and the content. Don't announce bans to the community; that spreads a norm of misbehaviour.

**When do I need moderators?**
When you can't review reports within a day, or before a big update or event. Recruit from long-term, trusted players and give them a short handbook.

**How do I make a new Discord server feel alive?**
Few channels, onboarding that routes people to 1–3 starter channels, a weekly ritual at a fixed time, and fast replies in #help. Invite peer helpers once some members are answering questions.

**What permissions should a moderation bot have?**
Only what it uses: typically Manage Messages, Moderate Members (timeouts) and Kick/Ban Members if it kicks or bans. Never Administrator.

## Unverified / changes fast

- Discord's teen-by-default rollout dates (announced 2026-02-09, delayed 2026-02-24, global rollout from 2026-09-22) are from press coverage checked 2026-12-01.
- discord.js v14 `member.timeout()` and `EmbedBuilder` usage as known on 2026-12-01; check the docs.
- Community health starting targets are rules of thumb.
- Riot's "87% from neutral or positive players" figure (secondary); Riot's cross-team chat percentages.
- Overwatch endorsement impact numbers.
- Roblox age-check rollout details, age bands and regional variations (they vary by local law).
- Discord feature names and limits (AutoMod rules count, timeout maximum) change.
- UK Online Safety Act duties for very small services.
- Worked example targets (report rate under 1%) are illustrative, not a published benchmark.

## Real-world references

- [[Admin, Moderation and Reporting Tools]]: building moderation tools on Roblox.
- [[Trading System Walkthrough]]: the trading system build in detail.
- [[Platform Policies and Guidelines Directory]]: Discord, Roblox and Online Safety Act policy links.
- [[Blogs, Newsletters and Communities]]: community etiquette notes (Reddit, Hacker News).
- Suler, J. (2004), "The Online Disinhibition Effect", *CyberPsychology & Behavior* 7(3): https://doi.org/10.1089/1094931041291295 (DOI from knowledge)
- Cheng, J. et al. (2017), "Anyone Can Become a Troll: Causes of Trolling Behavior in Online Discussions", CSCW 2017: https://doi.org/10.1145/2998181.2998213 (DOI from knowledge)
- Ostrom, E. (1990), *Governing the Commons*, Cambridge University Press.
- Ofcom, Online safety: https://www.ofcom.org.uk/online-safety

## Sources

- https://www.scientificamerican.com/article/can-a-video-game-company-tame-toxic-behavior/: Riot research, ~5% of toxicity from most toxic players (seen in search 2026-11-28).
- https://www.gamedeveloper.com/design/gdc-riot-experimentally-investigates-online-toxicity: Riot GDC experiments (seen in search 2026-11-28).
- https://kotaku.com/league-of-legends-neverending-war-on-toxic-behavior-1636894289: Riot behaviour programmes, 87% figure (seen in search 2026-11-28).
- https://about.roblox.com/newsroom/2025/08/open-sourcing-roblox-sentinel-preemptive-risk-detection: Sentinel (seen 2026-11-28).
- https://about.roblox.com/newsroom/2025/11/roblox-requires-age-checks-limits-minor-and-adult-chat: age checks and age-banded chat (seen 2026-11-28).
- https://www.ofcom.org.uk/siteassets/resources/documents/online-safety/protecting-children/project-mercury/roblox-response.pdf: Roblox to Ofcom, global age check for chat from January 2026 (seen in search 2026-11-28).
- https://about.roblox.com/newsroom/2025/09/roblox-to-expand-age-estimation-to-all-users (seen in search 2026-11-28).
- https://create.roblox.com/docs/reference/engine/classes/TextService and https://create.roblox.com/docs/reference/engine/classes/Players: FilterStringAsync, BanAsync (from knowledge, not re-checked).
- Suler, J. (2004). The Online Disinhibition Effect. CyberPsychology and Behavior 7(3) (from knowledge).
- Cheng, J. et al. (2017). Anyone Can Become a Troll. CSCW (from knowledge).
- Foo, C. Y. and Koivisto, E. (2004). Defining grief play in MMORPGs (from knowledge).
- Ostrom, E. (1990). Governing the Commons (from knowledge).
- Kraut, R. and Resnick, P. (2012). Building Successful Online Communities, MIT Press (from knowledge).
- Cialdini, R. (2003). Crafting normative messages to protect the environment (Petrified Forest) (from knowledge).
- https://support.discord.com: Discord help centre articles on AutoMod, Onboarding, verification levels and timeouts (from knowledge, not re-checked).
- https://discord.com/press-releases/discord-launches-teen-by-default-settings-globally and https://techcrunch.com/2026/02/09/discord-to-roll-out-age-verification-next-month-for-full-access-to-its-platform/ (Discord teen-by-default; checked 2026-12-01)
- https://thenextweb.com/news/discord-global-age-checks-teen-default (global rollout from 22 September; checked 2026-12-01)
- https://www.whitecase.com/insight-alert/uk-online-safety-act-protection-children-codes-come-force (Ofcom children's codes, 2025-07-25)

## Related

- [[Discord Bots Build Guide]] · [[User Feedback Loops and Building in Public]] · [[Customer Support and Refunds Playbook]]
- [[Monetisation Policy, Safety and Age Rules]] · [[Roblox Audience and Virality]] · [[Client-Server Architecture and Remote Security]]
- [[Player Motivation Models]] · [[Behavioural Science Cheat Sheet for Product Design]] · [[Retention Mechanics That Work]]
- [[AI Features and User Trust Psychology]] · [[Player & User Psychology MOC]]
- [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Building a Roblox Community - Groups, Discord and Update Cadence]]
