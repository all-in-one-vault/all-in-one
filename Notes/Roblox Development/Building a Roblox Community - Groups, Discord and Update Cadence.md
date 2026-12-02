---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, community, discord, groups, live-ops, moderation]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How to build and run a community around a Roblox game in late 2026: setting up a Roblox Community (formerly Group) with roles and permissions, a Discord server structure that scales, moderation and safety, update logs, codes, experience events, listening to players, and a sustainable update cadence — with strict-Luau code for community-member perks and an in-game update log."
use-when: ["setting up a Roblox community (group) for a game or studio", "creating a Discord server for a Roblox game", "planning update logs, codes and events", "moderating a growing player community safely", "deciding how often to update and how to collect player feedback"]
stack: [roblox, luau]
level: beginner
---

# Building a Roblox Community - Groups, Discord and Update Cadence

> [!summary] TL;DR
> - **Roblox Community** (renamed from "Group" at RDC 2024; the APIs still say `Group`) is home base: own the game under it, set roles (Owner, Admin, Moderator, Tester, Member) with the least permissions needed, and use it for announcements, events and member perks. It is the one community you can always point to from inside the game.
> - **Discord** is for your most engaged players and testers. It's off-platform: you **can't link it inside the game**, and game-page social links show only to **age-checked 13+** users (since 23 Feb 2026). Structure it around announcements, update logs, codes, bug reports and suggestions; turn on AutoMod and a verification level from day one.
> - **Moderation is safety work**: never ask players for personal information, ban scams and "free Robux" posts, escalate child-safety issues to Roblox and Discord, and give moderators written rules.
> - **Cadence**: pick a regular update slot (weekly for live games, every 2 weeks for solo devs) and keep it. Each update = in-game "What's new", game-page description, community announcement, Discord post, and often a code or event.
> - **Listen with data first, opinions second**: analytics show what players do; Discord shows what the loudest players want. Both matter; neither alone is the truth.

## Use this note when
- Your game has (or is about to have) players who want to follow it.
- You need a Discord layout, moderation rules or an update routine.
- Read instead: [[Analytics, Live Ops and Events]] for promo code code, timed events and the four-week live-ops calendar; [[Admin, Moderation and Reporting Tools]] for in-game moderation; [[Community and Moderation Psychology]] for the psychology of communities; [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]] for growth.

## Part 1 — The Roblox Community (group)

### Why use one
- **Own the game under the community**, not your personal account, once more than one person works on it. Permissions, revenue and the game survive team changes. (For all-ages publishing, the community owner must meet the requirements — ID verification, 2-Step Verification, Plus/Premium or the fee; see [[Your First Roblox Game in a Weekend]].)
- **On-platform**: you can mention and link it in your game description and in-game ("Join our community for a 10% coin bonus").
- **Perks**: check membership or rank on the server to give in-game bonuses or tester access (code below).
- **Events**: experience events created by a community admin appear under the community page's Events tab.
- **Revenue**: community funds can pay team members (one-time and recurring payouts — exact rules **unverified**, check Creator Hub).

### Setup checklist
1. **Name** matching the game or studio; **emblem** consistent with the game icon (see [[Thumbnails, Icons and the Game Page]]).
2. **Description**: one line on the game, update day ("Updates every Saturday"), rules link.
3. **Roles** (least privilege):

| Role | Who | Permissions |
|---|---|---|
| Owner | One trusted account with 2-Step Verification | Everything; never shared |
| Admin / Lead dev | Co-founders | Manage game, configure experiences, spend funds only if needed |
| Developer | Scripters, builders | Edit experiences (Team Create), no funds, no role management |
| Moderator | Trusted community members | Moderate community posts; in-game moderation through your own admin system |
| Tester | Volunteers | Access to the test place; nothing else |
| Member | Everyone | Default |

4. **Security**: every account with game or funds access uses 2-Step Verification; no shared passwords; remove permissions as soon as someone leaves. Never give a "helper" the Owner account.
5. **Auto-accept** joins (most games) or manual (small tester groups).

### What to post there
- Update announcements (short, with the date and what's new).
- Codes for members.
- Event times (in UTC and a couple of major timezones).
- Calls for testers.

## Part 2 — Discord

### Ground rules for a Roblox game Discord
- Discord's own minimum age is 13 in most countries; your server must follow Discord's rules too.
- **Teen-by-default (2026):** Discord announced on 2026-02-09 that all accounts get teen-appropriate settings unless the user is age-assured as an adult; after a delay, the global age-assurance rollout started on **2026-09-22** (press reports; Discord says most users are age-grouped without ID or a selfie). Assume most of your Roblox players' Discord accounts have teen defaults: keep the server suitable for 13–17, don't rely on age-restricted channels for normal content, and don't ask members to verify their age with you. See [[Community and Moderation Psychology]].
- **No linking Discord inside the game** (signs, UI, chat prompts). Put it in the game page **Social Links** section (shown only to age-checked 13+) and on your video channels.
- The **Discord Social SDK integration for Roblox** is available only to select developers (per Discord's FAQ, 2026-11) — don't build around it unless you're in the program.

### Server structure that scales

| Category | Channels | Notes |
|---|---|---|
| Start here | `welcome`, `rules`, `roles` | Onboarding questions assign roles (platform, notification pings) |
| News | `announcements`, `update-log`, `codes`, `events` | Read-only; staff post; use announcement channels so others can follow |
| Community | `general`, `media` (screenshots/clips), `trading` (only if the game has trading), `off-topic` | Slow mode on busy channels |
| Help | `help` (forum channel), `bug-reports` (forum with tags: open/confirmed/fixed), `suggestions` (forum with votes) | Forums keep threads organised |
| Testers | `test-builds`, `tester-feedback` | Private; role-gated |
| Staff | `mod-chat`, `mod-log`, `dev` | Private |

### Safety settings
- **Verification level** at least "verified email"; consider higher during raids.
- **AutoMod**: block scam phrases ("free robux", "nitro gift"), links in new-member channels, mention spam.
- Disable `@everyone` for members; limit who can post images in the first days of membership.
- Bots: a moderation/logging bot and, optionally, a Roblox account verification bot. Only use well-known bots and give them minimum permissions. Never give a bot your Roblox cookie or API keys with broad scopes.

### Moderation rules (write them down)
1. No asking for or sharing personal information (age, school, location, real names, photos). This matters doubly with many under-18 users.
2. No scams, account trading, item trading for real money, or "free Robux".
3. No harassment, hate or sexual content; follow Discord's guidelines and Roblox's Community Standards in spirit.
4. Report child-safety concerns to Discord Trust & Safety and Roblox, and remove the content. Don't investigate privately or contact the people involved off-platform.
5. Staff never DM members first; tell members "staff will never DM you asking for your account".
6. Every ban/timeout logged in `mod-log` with a reason.

### Moderator team
- Pick moderators from steady, kind regulars, not the loudest fans.
- 1 active moderator per ~500–1,000 active members is a common rule of thumb (**unverified**; depends on timezone spread).
- Moderators don't get game permissions or Robux access. Separate the roles.

## Part 3 — Update logs and cadence

### Pick a slot and keep it
| Team | Suggested cadence |
|---|---|
| Solo, new game | Every 2 weeks, same day |
| Solo, growing game | Weekly small update, monthly big one |
| Small team, live game | Weekly (the norm for top games) + seasonal events |

A predictable slot ("Saturdays 15:00 UTC") makes players return at that time — a free spike in concurrent players and co-play. Grow a Garden's co-developer described weekly updates as standard practice ([[Discovery and the Algorithm]]).

### The update checklist (each release)
1. **Build** tested on phone and with 2+ players in Studio; data migrations checked ([[DataStores, Session Locking and ProfileStore]]).
2. **Ship** with a soft shutdown so players migrate without losing progress ([[Analytics, Live Ops and Events]]).
3. **In-game "What's new"** popup once per version (code below).
4. **Game page**: description first lines updated with date; event thumbnail if relevant.
5. **Community announcement** + Discord `update-log` post (same text).
6. **Code** for the update (optional; announce in description, community and Discord — not as an off-platform link in-game).
7. **Experience event** for timed content: up to 10 ongoing/upcoming events show on the game page; players who opt in get a Roblox notification when it starts.
8. **Clip** of the new thing for short-form video.
9. **Watch metrics** for 72 hours: crashes, D1 of new players, session length, revenue.

### Update log format
```
Update 14 — Winter Seeds (2026-11-28)
NEW
- 6 winter seeds, including the rare Frost Melon (0.5% in the Moon Shower event)
- Snowball fights in the town square
CHANGES
- Watering can now waters 3 plants at once
FIXES
- Fixed plants disappearing after rejoining on mobile
CODE: WINTER14 (2 free seed packs, until 2026-12-12)
```
Keep the same format every time. Say numbers honestly (odds for anything paid and random).

### Codes
- Codes are a reason to follow your community and come back. Keep rewards small and non-paid (seed packs, boosts), with an expiry date.
- One code per update; a milestone code ("100K likes"); creator codes for YouTubers.
- Server-validated redemption, once per player, saved in the profile — the full code is in [[Analytics, Live Ops and Events]].

### Events
- **Weekly event** at a fixed time (weather, admin-style event, double XP hour).
- **Seasonal** events (Halloween, winter, summer) with limited cosmetics.
- **Community milestones**: "When the community hits 50,000 members, everyone gets…" — achievable, honest, delivered.
- Use **server time** for events so every server agrees ([[Analytics, Live Ops and Events]]).

## Part 4 — Listening to players

| Source | Good for | Watch out |
|---|---|---|
| Analytics (funnels, retention, economy) | What players actually do | Doesn't say *why* |
| Discord suggestions (with votes) | Ideas, priorities of engaged players | Over-represents veterans |
| Bug report forum | Reproducible bugs with tags | Duplicates; ask for device + steps |
| In-game feedback button | Opinions of casual players who never join Discord | Filter text; never ask personal info |
| Tester group | Pre-release problems | Testers become experts; also test with fresh players |
| Watching players (streams, friend tests) | Confusion in the first 5 minutes | Small samples |

Rules:
- **Reply visibly** ("Planned", "Not planned, because…", "Fixed in Update 14") — players stay when they feel heard.
- **Close the loop** in update logs: "Suggested by the community: …".
- **Don't promise dates** you can't keep.
- When the community and data disagree (e.g. veterans want harder content but new-player D1 is the problem), say so publicly and do both in order.

## Worked example

**Community-member perks, tester access and an in-game "What's new".** On join, the server checks membership and rank in your community (inside `pcall`, because the call can fail or yield). Members get a 10% coin bonus applied on the server; testers (rank ≥ 50) get a tester attribute that your teleport code checks before sending them to the test place. The update log is a server-side table; the client shows it if the player hasn't seen this version and tells the server when it's dismissed (validated remote), so it shows once per version.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/CommunityPerks (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local COMMUNITY_ID = 0 -- YOUR_COMMUNITY_ID
local TESTER_RANK = 50
local MEMBER_COIN_BONUS = 0.10

local CURRENT_VERSION = 14
local UPDATE_LOG = {
	version = CURRENT_VERSION,
	title = "Update 14 — Winter Seeds",
	lines = {
		"6 winter seeds, including the rare Frost Melon",
		"Snowball fights in the town square",
		"Watering can now waters 3 plants at once",
	},
}

local remotes = Instance.new("Folder")
remotes.Name = "CommunityRemotes"
remotes.Parent = ReplicatedStorage
local getUpdateLog = Instance.new("RemoteFunction")
getUpdateLog.Name = "GetUpdateLog"
getUpdateLog.Parent = remotes
local markSeen = Instance.new("RemoteEvent")
markSeen.Name = "MarkUpdateSeen"
markSeen.Parent = remotes

-- Placeholder profile store; replace with your ProfileStore data.
local lastSeenVersion: { [Player]: number } = {}
local lastMarkCall: { [Player]: number } = {}

local function checkCommunity(player: Player)
	local okMember, isMember = pcall(function()
		return player:IsInGroup(COMMUNITY_ID)
	end)
	local okRank, rank = pcall(function()
		return player:GetRankInGroup(COMMUNITY_ID)
	end)
	-- Fail closed: if the check errors, no perk this session (it's a bonus, not core).
	player:SetAttribute("CommunityMember", okMember and isMember == true)
	player:SetAttribute("Tester", okRank and typeof(rank) == "number" and (rank :: number) >= TESTER_RANK)
end

-- Move this into your economy module and call it whenever coins are granted (server only).
local function applyMemberBonus(player: Player, amount: number): number
	if player:GetAttribute("CommunityMember") == true then
		return math.floor(amount * (1 + MEMBER_COIN_BONUS))
	end
	return amount
end

Players.PlayerAdded:Connect(function(player)
	task.spawn(checkCommunity, player)
	lastSeenVersion[player] = 0 -- load from the profile in a real game
end)

Players.PlayerRemoving:Connect(function(player)
	-- Save lastSeenVersion[player] into the profile here.
	lastSeenVersion[player] = nil
	lastMarkCall[player] = nil
end)

getUpdateLog.OnServerInvoke = function(player: Player)
	local seen = lastSeenVersion[player] or 0
	if seen >= CURRENT_VERSION then
		return nil -- nothing new
	end
	return UPDATE_LOG
end

markSeen.OnServerEvent:Connect(function(player: Player, rawVersion: unknown)
	local now = os.clock()
	if now - (lastMarkCall[player] or 0) < 1 then
		return
	end
	lastMarkCall[player] = now
	if typeof(rawVersion) ~= "number" then
		return
	end
	local version = math.floor(rawVersion :: number)
	-- Only accept the real current version; clients can't mark future versions.
	if version ~= CURRENT_VERSION then
		return
	end
	lastSeenVersion[player] = version
end)
```

Notes:
- In real code, `applyMemberBonus` lives in your economy module; it's shown here so the whole perk is in one place.
- `IsInGroup` and `GetRankInGroup` results are cached per server session by Roblox; a player who joins the community mid-session may need to rejoin (the in-game message should say so). Roblox has been adding `Async` versions of yielding methods — if your Studio flags these as deprecated, use the suggested replacement.
- The perk is small and server-side. Never gate core gameplay behind joining a community.

## What great looks like

| Area | Quality bar |
|---|---|
| Home base | Game owned by the Roblox community; community description states the update slot; every update announced there the same hour it ships |
| Discord | New member reaches `rules` → role picker → `announcements` in under 30 seconds; AutoMod blocks the top scam phrases; bug reports are forum posts with status tags |
| Safety | Written rules pinned; moderators trained on the child-safety escalation path; no staff DMs; mod actions logged with reasons |
| Cadence | Same slot for 8+ updates in a row; every update has an in-game "What's new", a dated description line and a clip |
| Loop | Top 5 suggestions answered publicly each update; "suggested by the community" credited in logs |
| Re-engagement | Opt-in experience notifications for events, sent only when something actually happens (no daily spam) |
| Health numbers | Tracked monthly: community members, Discord weekly active members, share of DAU who are community members, bug report median time to "confirmed" |

## Experience notifications (on-platform re-engagement)

Roblox lets an experience ask a player to opt in to notifications, then send them from your backend through Open Cloud. This is the on-platform way to say "the Moon Shower starts in 10 minutes" without Discord.

How it fits together (Creator Docs "Experience notifications", checked 2026-12-01):
1. In-game, at a natural moment (after the player enjoyed an event, not on first join), call `ExperienceNotificationService:CanPromptOptInAsync()` in `pcall`; only if it returns true call `PromptOptIn()`. `OptInPromptClosed` fires when the prompt closes. The prompt text is standard (can't be customised), only shows to users **13+**, and won't show if the player already opted in or saw the prompt for your game in the **last 30 days**.
2. Create a **notification string** in the Creator Dashboard (max **99 characters**, parameters like `{numRaces}`, `{experienceName}` allowed; the game title is used as the title). Its asset id is the `messageId`.
3. Send from a game server with the Creator Store package `OpenCloud.V2.UserNotification` (`createUserNotification(userId, notification)`) or from a backend through the Open Cloud user-notifications API. Payload: `messageId`, `type = "MOMENT"` (only type), optional `parameters`, `joinExperience.launchData` (max **200 bytes**, read with `Player:GetJoinData()`), `analyticsData.category`.
4. Limits: **one notification per user per day per experience**, plus an aggregate daily cap per user; delivery isn't guaranteed and reach depends on engagement. Eligibility: game has **100+ visits**, isn't under moderation, recipients opted in and 13+.
5. Rules: content must be personalised and based on real in-game activity, prompt an immediate action, no generic ads, no false urgency or "free" rewards that need a purchase, and the game must **not require** opting in to play or progress.

RDC 2026 also announced **developer push notifications** (late 2026) for async, turn-based play ("it's your turn"), opt-in only (checked 2026-12-01).

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/NotificationOptIn.client.luau
-- Ask once, after the player has finished their first event.
local ExperienceNotificationService = game:GetService("ExperienceNotificationService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local eventFinished = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("EventFinished") :: RemoteEvent
local asked = false

eventFinished.OnClientEvent:Connect(function()
	if asked then
		return
	end
	asked = true
	local ok, canPrompt = pcall(function()
		return ExperienceNotificationService:CanPromptOptInAsync()
	end)
	if ok and canPrompt then
		pcall(function()
			ExperienceNotificationService:PromptOptIn()
		end)
	end
end)
```

Rules: never reward opting in (it must be a free choice), never prompt on first join, and send only real, timely notices.

## Second worked example: a Discord bot that ships the update log everywhere

A small team wants one command to post the update log to Discord **and** show a toast in every live server. The bot (discord.js v14, Node 20+) posts an embed and calls Open Cloud MessagingService; the game listens and shows a system message.

Not run — check before use. Uses a scoped Open Cloud key with only the `universe-messaging-service:publish` permission for this universe, kept in an environment variable. Endpoint `POST /cloud/v2/universes/{universe_id}:publishMessage`, body `{ topic, message }`; topic max 80 characters, message max 1,024 characters; rate limits shared with in-game `PublishAsync` (Messaging usage guide, checked 2026-12-01).

```js
// bot/commands/update.js — /update number:<int> title:<string> notes:<string>
import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } from "discord.js";

const UNIVERSE_ID = process.env.ROBLOX_UNIVERSE_ID;
const OC_KEY = process.env.ROBLOX_OPEN_CLOUD_KEY; // never hard-code

export const data = new SlashCommandBuilder()
  .setName("update")
  .setDescription("Post an update log and announce it in live servers")
  .addIntegerOption(o => o.setName("number").setDescription("Update number").setRequired(true))
  .addStringOption(o => o.setName("title").setDescription("Title").setRequired(true).setMaxLength(60))
  .addStringOption(o => o.setName("notes").setDescription("Lines separated by ;").setRequired(true).setMaxLength(900))
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

export async function execute(interaction) {
  const n = interaction.options.getInteger("number");
  const title = interaction.options.getString("title");
  const lines = interaction.options.getString("notes").split(";").map(s => s.trim()).filter(Boolean);

  const embed = new EmbedBuilder()
    .setTitle(`Update ${n} — ${title}`)
    .setDescription(lines.map(l => `• ${l}`).join("\n"))
    .setTimestamp(new Date());

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const channel = await interaction.client.channels.fetch(process.env.UPDATE_LOG_CHANNEL_ID);
  await channel.send({ embeds: [embed] });

  // Open Cloud v2 publishMessage — check the current endpoint in the Open Cloud reference.
  const res = await fetch(`https://apis.roblox.com/cloud/v2/universes/${UNIVERSE_ID}:publishMessage`, {
    method: "POST",
    headers: { "x-api-key": OC_KEY, "content-type": "application/json" },
    body: JSON.stringify({ topic: "Announcements", message: JSON.stringify({ v: n, title }) }),
  });
  await interaction.editReply(res.ok ? "Posted and announced in-game." : `Discord posted; Roblox returned ${res.status}.`);
}
```

```lua
--!strict
-- ServerScriptService/Announcements.server.luau — show the announcement in every server
local MessagingService = game:GetService("MessagingService")
local HttpService = game:GetService("HttpService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local announce = Instance.new("RemoteEvent")
announce.Name = "Announce"
announce.Parent = ReplicatedStorage

local ok, err = pcall(function()
	MessagingService:SubscribeAsync("Announcements", function(msg)
		local decoded: any
		local okDecode = pcall(function()
			decoded = HttpService:JSONDecode(msg.Data)
		end)
		if not okDecode or typeof(decoded) ~= "table" then
			return
		end
		local v, title = decoded.v, decoded.title
		if typeof(v) ~= "number" or typeof(title) ~= "string" then
			return
		end
		-- Plain, fixed format; title comes from staff via the bot, still length-capped.
		announce:FireAllClients(("Update %d is live: %s — rejoin to play it!"):format(v, string.sub(title, 1, 60)))
	end)
end)
if not ok then
	warn("Announcement subscribe failed:", err)
end
```

The client shows the text with `TextChannel:DisplaySystemMessage` from `TextChatService` or a toast. Never put a Discord invite in that message — in-game off-platform links are not allowed. For the full bot setup see [[Discord Bots Build Guide]], [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Discord Bot Features That Make a Great Bot]].

Note: game servers posting **directly** to Discord webhooks has been blocked or rate-limited by Discord in the past and proxying it can break Discord's terms (**unverified** current status). Send game → Discord events through your own backend or skip them; Discord → game (above) through Open Cloud is the clean direction.

## Common AI mistakes
- **Putting a Discord invite on an in-game sign, UI or chat message.** Not allowed; use the game page Social Links.
- **Gating gameplay or rewards behind joining Discord.** Discord membership can't be verified safely and pushes under-13s off-platform. Community perks only, checked with `IsInGroup`.
- **Using a Roblox account cookie in a bot** to rank users. Use Open Cloud group APIs with a scoped key, or do it by hand.
- **Spamming notifications** every day. Send only for real events; opt-in must be free.
- **Writing moderation rules that ask for ages or real names** to "verify" people. Never collect personal data.
- **Announcing event times only in one timezone.** Use UTC plus 2–3 major zones, or Discord's `<t:UNIX:F>` timestamps which show local time.

## Checklist
- [ ] Game owned by a community once more than one person works on it
- [ ] Roles with least privilege; every privileged account has 2-Step Verification
- [ ] Community description has update day and rules
- [ ] Discord: rules, onboarding roles, read-only news channels, forum channels for bugs/suggestions
- [ ] AutoMod scam filters and a verification level on
- [ ] Written moderation rules; mod log; staff never DM first
- [ ] No Discord links in-game; Social Links set on the game page
- [ ] Fixed update slot announced; update log template ready
- [ ] In-game "What's new" once per version
- [ ] Codes server-validated, once per player, with expiry
- [ ] Feedback sources reviewed weekly; visible replies to top suggestions

## Pitfalls

| Pitfall | Fix |
|---|---|
| Game owned by a personal account of one team member | Move to a community; set roles |
| Shared Owner login | One owner with 2-Step Verification; others get roles |
| "Join our Discord" sign in the lobby | Not allowed; use the game page and community |
| Moderators with Robux or game access | Separate moderation from development permissions |
| Discord with no AutoMod | Scam links appear within days of growth |
| Promising update dates and missing them | Promise the slot, not the feature |
| Listening only to Discord veterans | Compare with analytics and new-player funnels |
| Codes that give paid items or huge boosts | Small, non-paid rewards with expiry |
| Asking players their age or location | Never; use Roblox's age/policy systems |
| Joining the community required to play | Perks only; never gate core gameplay |

## FAQ

**Are Roblox groups and communities the same thing?**
Yes. Roblox renamed Groups to Communities (announced around RDC 2024). The Luau APIs still use "Group" (`IsInGroup`, `GetRankInGroup`, `GroupService`).

**Can I put my Discord link in my game?**
No — not in the experience. Use the game page Social Links (shown to age-checked 13+ users since 23 Feb 2026) and your off-platform channels.

**Should my game be owned by a community or my account?**
A community once you have collaborators or plan to. It makes permissions and revenue sharing cleaner. The community owner must meet publishing requirements for all-ages audiences.

**How often should I update?**
Weekly is the norm for top live games; every 2 weeks is fine for a solo developer. Consistency matters more than size.

**How do I stop scams in my Discord?**
AutoMod keyword and link rules, a verification level, slow mode, no DMs from staff, and a pinned warning. Ban fast and log it.

**Do codes help retention?**
They give players a reason to follow your announcements and return on update day. Keep rewards modest so they don't break the economy.

**How do I give community members a bonus?**
Check membership on the server with `IsInGroup` in a `pcall` and apply the bonus in your server economy code (example above).

**How do I collect feedback from players who never join Discord?**
An in-game feedback button (filtered text, no personal info), analytics funnels, and watching fresh players play.

**Can my game send players a notification when an event starts?**
Yes, to players who opted in: Experience Notifications via Open Cloud. Ask after a good moment, never reward opting in, and send only real events.

**Can a Discord bot announce things inside my game?**
Yes, through Open Cloud MessagingService (publish) and a server-side `SubscribeAsync` listener, as in the second example. Keep messages fixed-format and staff-only.

**How do I handle a raid or scam wave in Discord?**
Raise the verification level, turn on slow mode, pause invites, ban by pattern with the moderation bot, post a pinned warning, then roll back the settings after 24–48 hours.

## Unverified / changes fast
- Experience Notifications: rules above checked 2026-12-01; the raw HTTP endpoint isn't on that page (see the Open Cloud notifications guide).
- Developer push notifications (RDC 2026, late 2026) — rollout **unverified**.
- Community payout rules (one-time/recurring, holding periods) — check Creator Hub.
- Whether Roblox has replaced `IsInGroup`/`GetRankInGroup` with `Async` versions — check the API reference.
- Which social link types the game page supports in late 2026 (Discord, YouTube, X, Twitch, etc.) — check the Social Links settings.
- Moderator-to-member ratio is a rule of thumb.
- Discord Social SDK availability for Roblox games ("select developers" per Discord's FAQ).
- Discord teen-by-default dates (announced 2026-02-09, delayed 2026-02-24, global rollout from 2026-09-22) are from Discord's press release and press coverage, checked 2026-12-01.

## Real-world references
- [[Analytics, Live Ops and Events]] — promo codes, timed events, soft shutdowns, live-ops calendar
- [[Admin, Moderation and Reporting Tools]] — in-game admin, bans, reports
- [[Community and Moderation Psychology]] — why communities stay healthy or go toxic
- [[Monetisation Policy, Safety and Age Rules]] — link rules, age bands
- Study: the community pages and Discord servers of a few top games (layout of announcement, update-log and bug-report channels).

## Sources
- https://devforum.roblox.com/t/introducing-roblox-communities/3268307 — Groups renamed Communities (search result, 2026-11)
- https://create.roblox.com/docs/production/promotion/experience-events — up to 10 events, opt-in notifications, community Events tab (search result, 2026-11)
- https://support.discord.com/hc/fr/articles/40758571676951-Discord-Social-SDK-Integration-for-Roblox-Games-FAQ — Discord Social SDK for Roblox, select developers (search result, 2026-11)
- https://create.roblox.com/docs/production/publishing/kids-and-select — community owner must meet requirements (checked 2026-11)
- Social links 13+ age-check rule (23 Feb 2026): [[Monetisation Policy, Safety and Age Rules]] (its sources)
- https://create.roblox.com/docs/cloud/guides/usage-messaging — v2 `publishMessage`, `universe-messaging-service:publish` scope, 80/1,024-character limits (checked 2026-12-01 via search)
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — developer push notifications and pre-set Quick Words (late 2026) (checked 2026-12-01)
- https://discord.com/press-releases/discord-launches-teen-by-default-settings-globally and https://thenextweb.com/news/discord-global-age-checks-teen-default — Discord teen-by-default and global age checks (checked 2026-12-01)
- https://create.roblox.com/docs/cloud-services/experience-notifications — `CanPromptOptInAsync`/`PromptOptIn`, 13+, 30-day re-prompt rule, 99-char strings, `MOMENT` type, 200-byte launch data, 1 per user per day, 100-visit eligibility, content rules (checked 2026-12-01)

## Related
- [[Social Features - Invites, Parties and Friends in Roblox]]
- [[Roblox Development MOC]]
- [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]
- [[Analytics, Live Ops and Events]]
- [[Admin, Moderation and Reporting Tools]]
- [[Making a Roblox Trend Game Fast]]
- [[Your First Roblox Game in a Weekend]]
- [[Discord Bots Build Guide]]
- [[Discord Bot Features That Make a Great Bot]]
- [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Open Cloud and External Tools for Roblox]]
