---
created: 2026-12-02
updated: 2026-12-02
tags: [discord, community, moderation, events, growth, metrics]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How to run a Discord community after setup: mod team, escalation ladder and mod log, ban/timeout policy, events and Stage, forums for help/feedback/showcase, weekly rituals, Server Insights metrics and benchmarks, Server Discovery and the 2026 Web Presence pages, boosts, server subscriptions with UK/US/EU tax pointers, verified/official programs, promotion (TikTok, invites, vanity URL) and how to stop a server dying."
use-when: ["recruiting and organising moderators", "writing a ban/timeout policy and mod log", "planning recurring events and rituals", "reading Server Insights and deciding what to change", "growing a server via TikTok, invites, Discovery or a vanity URL", "considering boosts or paid server subscriptions"]
stack: [discord, community]
level: intermediate
verified: 2026-12-02
---

# Running a Discord Community - Moderation, Events, Engagement and Growth

> [!summary] TL;DR
> - **Moderation is a system, not a mood:** written escalation ladder (note → warning → timeout → kick → ban), every action logged with a reason in `#mod-log`, serious harm reported to Discord (dis.gd/report). One moderator per ~1,000 members who actually chat, never fewer than two.
> - **Rituals beat features.** A weekly thread (what are you working on?), a monthly event (AMA, showcase, office hours) and a predictable update post keep a server alive. Discord's own guide suggests about **one well-run event per month** for game communities.
> - **Measure with Server Insights** (Discord's 2026 game guide: available at **500 members**). Track visitors, communicators and **new-member retention after one week**; Discord's benchmark is ~**30% communicators**, with a target of ~50% of members visiting and ~50% of visitors talking.
> - **Discovery** needs **1,000+ members, 8+ weeks old** and safety/activity requirements; since **2026-11-16** every Discoverable server gets a **Server Web Page**, and public-channel messages may appear on the web from mid-December 2026 unless admins opt out (Server Settings → Web Presence).
> - **Boosts:** levels at **2 / 7 / 14** Boosts; vanity URL at level 3 (or via official/verified game communities). Paid **server subscriptions** exist with a 90/10 split at launch; 2026 eligibility details are **unverified** — check Discord's creator support pages.
> - **Dead servers die from silence, not from size.** Fewer channels, a host who posts first, fast answers in help, and pruning channels nobody uses.

## Use this note when
- The server is built ([[Discord Server Setup - Channels, Categories, Roles and Permissions]]) and safety is on ([[Discord Onboarding, Rules, AutoMod and Safety Settings]]); now it has to work every week.
- You're recruiting moderators, handling a conflict, planning events, reading metrics or trying to grow.

---

## 1. The moderation system

### Team shape
| Size (members who chat weekly) | Team | Notes |
|---|---|---|
| < 200 | Owner + 1–2 moderators | Owner still sets tone daily |
| 200–2,000 | 3–6 moderators, 2–5 helpers | Cover your members' main time zones |
| 2,000–20,000 | Head mod + 8–15 mods + helpers; a bot for logging/tickets | Weekly mod sync; written handbook |
| 20,000+ | Mod teams per area (support, events, safety), trial mods, rotations | Consider Discord's resources for large communities and professional tooling |

### Recruiting
- Pick people who are **already helpful**, calm in arguments and active in your quiet hours. Avoid people who ask for the role.
- **Trial period** of 2–4 weeks with a "Trial Mod" role (timeout + manage messages only).
- Require **2FA** and Developer Mode; read the handbook; agree to the confidentiality of staff channels.
- Never give moderators Administrator, Manage Server, Manage Roles or Manage Webhooks (Discord's game guide recommends a Moderator role without channel, server or webhook management).

### Escalation ladder (copy into `#mod-handbook`)
| Step | When | Action | Logged? |
|---|---|---|---|
| 0. Nudge | Off-topic, minor tone issue | Friendly public reply or move to the right channel | No |
| 1. Note | Repeated minor issue | Short DM-free reply citing the rule | Optional |
| 2. Warning | Clear rule break | Warning with rule number (bot `/warn` or manual) | **Yes** |
| 3. Timeout | Repeat or heated behaviour | Native Timeout 1 h → 1 day → 1 week (max 28 days) | **Yes** |
| 4. Kick | Rarely useful (they can rejoin) | Use for bots or accounts that need to re-onboard | **Yes** |
| 5. Ban | Repeat after timeouts, or severe | Ban with reason; delete messages only if spam/harmful | **Yes** |
| Skip to ban + report | Spam bots, scams, doxxing, threats, sexual content involving minors, hate raids | Ban, report to Discord, **don't** investigate off-platform | **Yes** |

Discord's own advice (2026 game guide and community articles): warn or timeout for most violations; reserve immediate bans for spammers, disturbing content and clear disruptors; **report before deleting** (deleted messages can't be recovered even by Discord); copy IDs before a ban that deletes messages; always record a ban reason.

### Mod log format
Post every logged action in `#mod-log` (or let a logging bot post and add the reason):
```text
Action: Timeout 24h
User: username (ID 123456789012345678)
Rule: 2 (respect)
Evidence: message link(s) / screenshot in thread
Context: second warning this week; first was 2026-11-28 (link)
Moderator: @modname
```

### Appeals
- One path, written in the rules: a ticket, a form, or "DM @Head Mod".
- A different moderator reviews; reply within 7 days; log the outcome.
- Banned users can't open tickets in your server — use an external form (e.g. a simple web form) or a separate appeals server for big communities.

### Things moderators must never do
- Ask anyone for personal information, ID, age proof or photos.
- Move a safety issue into private DMs or another platform.
- Share screenshots of staff discussion publicly.
- Use mod powers in arguments they're part of — hand off to another mod.

Report serious harm to Discord: **dis.gd/report** (harassment and harm), **dis.gd/support** (general), and law enforcement where someone is in danger.

## 2. Forums: help, feedback, bugs, showcase

| Forum | Tags (≤20 per forum, ≤5 per post) | Guidelines text (post guidelines, up to 4,096 chars) | Who closes |
|---|---|---|---|
| `#help` | Topic tags + `Solved`, `Needs info` | "Title = your question. Include what you tried, versions, screenshots. Mark Solved when done." | Asker or Helper |
| `#feedback` / `#ideas` | `Idea`, `Under review`, `Planned`, `Done`, `Won't do` | "One idea per post. Search first; upvote with 👍 instead of duplicating." | Team |
| `#bug-reports` | `Bug`, `Needs repro`, `Confirmed`, `Fixed in x.y`, `Not a bug` | "Steps to reproduce, expected vs actual, version, platform, screenshot or log." | Team |
| `#showcase` (media or forum) | Type tags (`Project`, `Art`, `Video`, `WIP`) | "Show what you made. Say what feedback you want." | — |
| `#resources` | Topic tags | "Links with one line on why they're good." | Mods |

Habits that make forums work:
- **Default reaction** 👍 on feedback for lightweight voting; sort by latest activity.
- **Close the loop:** when something ships, change its tag to `Done` and reply with the version and a link to the changelog. This is the single biggest driver of continued feedback (see [[User Feedback Loops and Building in Public]]).
- **Pin a "How to ask" post** in `#help` and an FAQ post that links to the top 10 answered posts.
- Archive (lock) solved posts after a week of no activity.

## 3. Events and Stage

| Event type | Channel | Length | Cadence | Notes |
|---|---|---|---|---|
| AMA / dev Q&A | Stage (adult speakers) or voice | 45–60 min | Monthly | Collect questions in a forum post beforehand |
| Office hours | Voice | 60 min | Weekly or fortnightly | Same day/time every week |
| Showcase night | Stage/voice + `#showcase` | 60 min | Monthly | Members present; host keeps it moving |
| Co-working / study session | Voice (video optional) | 1–2 h | Weekly | Low effort, high retention |
| Game night / challenge | Voice + text | 1–2 h | Fortnightly | Prize = role or shout-out, not money |
| Launch / update stream | Stage | 30 min | Per release | Announce with Discord timestamps |

Creating an event: **Events** (top of the channel list) → **Create Event** → choose Stage, Voice or Somewhere Else (external link) → title, start time, description, cover image → Create → share the event link in `#announcements` and ping the `Events ping` role.

Tips:
- Use Discord timestamps in posts: `<t:1767283200:F>` shows each member's local time (replace the number with the Unix time).
- **Stage speakers must be age-assured adults** under the 2026 teen-default settings; for teen-heavy servers use voice channels with push-to-talk.
- Record a summary afterwards in a forum post (questions + answers) — that's the content people who missed it read.
- Since 2026-02-23 bots need **Create Events** permission (not just Manage Events) to create scheduled events (Discord API change log).

## 4. Rituals and engagement

| Ritual | Channel | Owner | Why it works |
|---|---|---|---|
| "What are you working on this week?" thread every Monday | `#general` or a forum | Host or bot | Gives quiet members an easy first post |
| Weekly "wins" thread on Friday | `#general` | Host | Celebrating progress keeps people coming back |
| Monthly showcase spotlight | `#announcements` | Team | Recognition → status → contribution |
| Changelog post per release | `#announcements` | Team | Shows the product is alive |
| New-member welcome by a human within 24 h | `#introductions` | Helpers | The first reply is the biggest retention lever |
| Monthly "state of the server" post | `#announcements` | Owner | Transparency; announce channel changes |

Engagement rules:
- **Host posts first.** Seed every new channel and every ritual thread yourself.
- **Answer in help within hours, not days.** A median first reply under 4 hours is a good target for small servers.
- **Recognise contributors** with roles (`Helper`, `Contributor`) and public thanks; avoid cash rewards for posting (it attracts low-effort spam).
- **No engagement bait:** XP grinding, "spam to level up" or daily ping streaks lower quality. If you use levels, reward helpfulness or give small cosmetic perks (see [[Habit and Streak Design]] and [[Dark Patterns and Ethical Monetization]]).

## 5. Metrics: Server Insights

Server Settings → **Server Insights** (Community servers; Discord's 2026 game guide says it unlocks at **500 members**).

| Metric | Definition (Discord, "Understanding Server Insights") | Healthy target |
|---|---|---|
| Visitors | Members who opened a channel | ~50% of members per week |
| Communicators | Members who posted in text or spoke in voice | ~30% of members (Discord benchmark); ~50% of visitors |
| New-member retention | % of new members who return after one week | Rising month on month; compare cohorts after onboarding changes |
| Join sources | Invites, Discovery, vanity URL, etc. | Know which link brings members who stay |
| Top channels | Messages / readers per channel | Prune or merge the bottom third every quarter |
| Voice | Speaking minutes, top voice channels | Event attendance |

Add your own numbers (spreadsheet or bot):
- Median time to first reply in `#help`; % of help posts marked Solved.
- Feedback posts → `Done` per month (shows the loop closes).
- Mod actions per 1,000 active members (rising = culture or spam issue).

Monthly review questions (fits [[Weekly and Monthly Review Template]]):
1. Did new-member retention go up or down? What changed in onboarding?
2. Which channels had fewer than 10 messages this month? Merge or archive them.
3. Which join source brought members who stayed?
4. Are help questions answered faster than last month?

## 6. Discovery, Web Presence and official programs

### Server Discovery (checked 2026-12-02)
- Eligibility: **at least 1,000 members**, **at least 8 weeks old**, and Discord's activity and safety requirements (Discord blog 2026-10-27; help article "Enabling Server Discovery"). Third-party guides add a description, tags and 2FA for moderators — set them anyway.
- Path: Server Settings → **Discovery** → when all checks are green, **Enable Discovery**; add description, category, tags and a banner.

### Web Presence (new in late 2026)
From Discord's blog "Making content from Discoverable servers easier to discover" (2026-10-27):
- From **2026-11-16** every Discoverable server has a **Server Web Page** with a description and possibly **Channel Summaries** (automated summaries of active public channels admins choose).
- From **mid-December 2026** messages from selected public channels can appear on the Server Web Page and in **web search** (no usernames or avatars; messages before mid-December 2026 excluded; teens excluded until adult).
- Admin control: **Server Settings → Web Presence** — choose channels or opt everything out. Default: public channels on.
- Members: User Settings → Data and Privacy → "Show my message content from Discoverable channels on web pages" (off by default in the EU, UK, Canada, Brazil, Australia and South Korea; on elsewhere).
- Decide deliberately: help forums on the web can bring search traffic; personal chat channels should be opted out. Update your rules to mention it.

### Official / verified programs
- **Discord Official game communities / Verified:** Discord's "Become Discord Official" page (2026) describes claiming a game via the Developer Portal: a Developer Team, the game on **Steam** with the server's invite on the store page, and the claimant must be the server owner. Benefits listed in Discord's docs: verification, a **vanity URL**, discovery priority, custom splash and control of the game's Discord profile.
- **Partner Program:** not mentioned on Discord's current official pages checked 2026-12-02; it has been closed to new applications for years according to community reports — **unverified**. Don't plan around it.
- Non-game brands, creators and education: no public application path was found in 2026 docs — **unverified**.

## 7. Boosts and perks

| Level | Boosts needed (Discord help centre, 2026) | Notable perks (third-party summaries; check in-app) |
|---|---|---|
| 1 | 2 | More emoji/sticker slots, better audio, animated icon, invite splash |
| 2 | 7 | Server banner, more slots, larger uploads, role icons (**unverified** exact level) |
| 3 | 14 | **Vanity URL**, most slots, highest audio, biggest uploads |
| Per-perk (2026) | 3 Boosts per perk | **Server Tags**, **Enhanced Role Styles** can be unlocked without reaching a level; admins allocate |

Voice bitrate caps from the API docs: 96 kbps (no boost), 128 kbps (level 1), 256 kbps (level 2), 384 kbps (level 3).

Advice: never pressure members to boost; thank boosters with a role colour and a `#boosters` lounge at most. Plan your server so nothing essential needs boosts.

## 8. Server subscriptions and money

What exists (check current terms before promising anything):
- **Server Subscriptions**: monthly paid tiers that grant roles and private channels. At launch (2022–2023) Discord announced a **90/10** split (creator keeps 90%) and US-first availability; Apple takes a cut on iOS-initiated purchases (press reports).
- **Server Shop** (one-off purchases of roles/downloads) — availability and fees **unverified** for 2026.
- 2026 eligibility (owner age 18+, 2FA, verified email/phone, account in good standing, country list, server size) — reported by third-party sites; Discord's creator support pages could not be fetched on 2026-12-02. **Unverified.**

Before turning it on:
- Paid tiers must add **extras**, never remove what the free community had. Taking away free help to sell it back is the fastest way to kill trust.
- Write what subscribers get in one table; deliver it every month.
- Refund and cancellation behaviour follows Discord's terms; point people there.

### Tax pointers (not tax advice; see the Selling Apps notes)
| Region | Pointers |
|---|---|
| UK | Payout income is self-employment/trading income; the £1,000 trading allowance and Self Assessment registration rules apply ([[UK Tax and Business Basics for Selling Software]]). Platforms report seller income to HMRC under the digital-platform reporting rules (from 2024 data) |
| US | Income reported on your return; platforms may issue a 1099-K/1099 depending on thresholds and their payout processor; a W-9 is usually required ([[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]]) |
| EU | Self-employment income under national rules; platforms report sellers under **DAC7**. Whether Discord collects VAT as marketplace for subscriptions is **unverified** — check Discord's creator terms and [[VAT and Sales Tax for Software Sellers]] |

## 9. Promotion and growth

| Channel | How | Watch out |
|---|---|---|
| **TikTok / Shorts / Reels** | Short clips showing what members make or learn; put the invite in your profile link, not in every caption | TikTok may limit external links for some accounts; Roblox games can't link Discord in-game (see [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]) |
| Product / game / website | "Join the community" in-app menu, README, docs footer, store page | Use a **permanent** invite or vanity URL — expiring links break |
| Role-granting invites | Since 2026-01-13 invites can **assign roles** on join (Invite to Channel → Edit Invite Link → Roles) | Great for "came from YouTube" or "beta tester" tracking |
| Targeted invites | Invites restricted to specific user IDs (API change log 2026-01/2026-09) | For private betas |
| Vanity URL | `discord.gg/yourname` at Boost level 3 or as an official game community | Pick it early; tell people the exact spelling |
| Discovery | After 1,000 members and 8 weeks | Listing description is your ad |
| Partnerships with other servers | Announcement channel **Follow**, joint events | Avoid "ad-swap" spam channels |
| Server listing sites | Optional | Low-quality traffic; many joins never talk |

Invite hygiene: one permanent invite per source (TikTok, website, YouTube, newsletter) so Insights and the Invites page show which source works. Delete invites you don't use (User Management → Invites).

Growth anti-patterns: buying members, giveaways that require joining (attract bots and leavers), mass DM advertising (against Discord's rules), "invite 5 friends to unlock".

## 10. Avoiding a dead server

Symptoms: last message in `#general` days ago; help questions unanswered; many channels with single-digit messages; announcements only.

Fixes, in order:
1. **Cut channels** to the minimum; merge topic chats into one.
2. **Host daily for two weeks:** one question or prompt per day in `#general`.
3. **Answer every help post** within a day (even "looking into it").
4. **Start one weekly ritual** and one monthly event, and keep them for 8 weeks before judging.
5. **Recruit 3–5 helpers** from the most active members; give them a role and a staff-lite channel.
6. **Bring value from outside:** post your changelog, tutorials, and behind-the-scenes clips first in Discord.
7. If nothing changes after 8–12 weeks, decide: shrink to a smaller support-only server, merge with another community, or archive with a clear message (see [[Finishing, Shipping and Killing Projects]]).

## What great looks like
- [ ] Written escalation ladder and mod log; every ban has a reason and evidence link.
- [ ] Appeals path exists and is used.
- [ ] Help forum: median first reply under 4 hours; most posts tagged Solved.
- [ ] Feedback tags change to `Done` with a changelog link when shipped.
- [ ] One weekly ritual and one monthly event run on schedule for 3+ months.
- [ ] Insights reviewed monthly; communicators around 30% or rising.
- [ ] Channels with no activity merged or archived each quarter.
- [ ] Web Presence choices made deliberately once Discoverable.
- [ ] One permanent invite per marketing source; stale invites deleted.
- [ ] Paid perks (if any) add value without taking anything free away.

## Worked example 1: a SaaS product community at 1,200 members
- Problem: Insights shows 12% communicators; help median reply 19 hours.
- Changes: merged 6 topic chats into `#general`; turned `#support` text into a `#help` forum with tags; added 4 Helpers with Manage Threads in help; started "Ship Friday" changelog posts and monthly office hours in voice.
- After 8 weeks: communicators 24%, help median 3 hours, 70% posts Solved. Discovery eligibility reached at 8 weeks → listed with a help-forum-heavy Web Presence (help forums opted in, `#off-topic` opted out).

## Worked example 2: a YouTuber's fan server at 9,000 members
- Risk: mass joins after each video; scam-link waves; a toxic minority.
- Mod system: 10 mods across 3 time zones; `Trial Mod` path; ticket bot for appeals; logging bot posts to `#mod-log`.
- Rituals: "video premiere watch party" in voice (Stage needs adult speakers, so the creator speaks and chat runs in text), monthly fan-art showcase in a media channel, weekly poll.
- Money: considered server subscriptions; chose a single `Supporter` tier (behind-the-scenes channel + monthly voice hangout). Free channels unchanged. Checked eligibility and tax in the owner's country before enabling.

## Common AI mistakes

AI assistants setting up a server often...

| Mistake | Why it hurts | Do this instead |
|---|---|---|
| Suggest giveaways and "invite 5 friends" to grow | Bots and leavers; can break Discord rules | Content-led growth and permanent invites per source |
| Make every new mod an Admin | Escalation and takeover risk | Moderator role without server/roles/webhooks |
| Treat Discord as a support SLA tool without forums | Answers vanish | Help forums with tags and Solved status |
| Promise Discovery or Partner status | Discovery has thresholds; Partner is not an open path | Say what's required; mark unknowns |
| State subscription eligibility or fees as fact | Rules vary by country and change | Point to Discord's creator support pages |
| Schedule Stage events with teen speakers | Stage speaking needs age-assured adults (2026) | Voice channel or adult speakers |
| Measure success by member count | Joins without talking = dead server | Communicators %, retention, help reply time |
| Ignore Web Presence | Public messages may appear on the web | Choose channels deliberately |

## FAQ

**How many moderators do I need?** At least two from day one, then roughly one per 1,000 weekly active members, covering your main time zones.

**Should I delete old messages after a ban?** Only for spam or harmful content; otherwise keep them as context. Report first, then delete.

**Do events really matter for a support server?** A monthly office-hours voice session doubles as user research and builds trust; yes.

**Can I make the server pay-only?** Possible with subscriptions on some setups, but you lose the free funnel. Most communities keep the core free.

## Pitfalls
| Pitfall | Fix |
|---|---|
| Mods enforce differently | Handbook + examples per rule; weekly mod sync |
| Burned-out owner | Rotate on-call; quiet hours; see [[Focus, Time and Burnout for Part-Time Devs]] |
| Too many pings | One opt-in ping role per type; no @everyone except launches |
| Event nobody attends | Announce a week ahead with timestamps; reminder 1 hour before; same slot each time |
| Feedback forum becomes a graveyard | Weekly triage: tag every post; reply to top-voted |

## Unverified / changes fast
- Server-subscription eligibility, countries, fees and payout thresholds in 2026 — **unverified** (Discord creator support pages blocked to fetching on 2026-12-02).
- Partner Program status — **unverified**.
- Boost level perk details beyond the 2/7/14 thresholds and the voice bitrates — from third-party summaries; check the in-app Boost page.
- Moderator Academy: Discord's "Keeping Your Server Safe" article still points to it for bot recommendations, but it is not linked from Discord's current community hub; current availability **unverified**.
- Platform tax reporting (HMRC rules, DAC7, US 1099-K thresholds) changes yearly — check the Selling Apps notes' verified dates.

## Real-world references
- Discord community hub articles (2026 list): *Using Insights to Improve Community Growth and Engagement*, *Understanding Event Metrics*, *Getting the Most Out of Stage Channels*, *Growing Your Server Community Through Member Referrals*, *Community Partnerships*, *Developing Server Rules*.
- Discord developer case studies (Marvel Rivals, Wuthering Waves, Battlefield 6 and others on discord.com/developer-case-studies) — how large game communities structure events and feedback.

## Sources
- Discord Developer Docs, game-community guide (escalation advice, events, ~1 event per month, Insights at 500 members, claim your game benefits; checked 2026-12-02).
- Discord, "Understanding Server Insights" (2024-03-15, current): visitors, communicators, retention definitions and the 30% benchmark (checked 2026-12-02).
- Discord blog, "Making content from Discoverable servers easier to discover" (2026-10-27): Discovery eligibility, Server Web Pages, Channel Summaries, Web Presence settings (checked 2026-12-02).
- Discord, "Become Discord Official" (claiming a game, six steps; checked 2026-12-02).
- Discord Developer Docs change log (role-granting invites 2026-01-13, target-user invites 2026-09-18, Create Events permission 2026-02-23; checked 2026-12-02).
- Discord Developer Docs, Guild resource (premium tiers, voice bitrate caps; checked 2026-12-02).
- Discord help centre "Server Boosting" (2/7/14, 3 Boosts per extra perk) — search snippet, 2026-12-02.
- Press reports on Server Subscriptions launch (90/10 split) — 2022–2023 coverage; current terms **unverified**.

## Related
- [[Discord Server Setup - Channels, Categories, Roles and Permissions]]
- [[Discord Onboarding, Rules, AutoMod and Safety Settings]]
- [[Discord Server Blueprints - Product, Game, Creator and Learning Communities]]
- [[Discord Bots for Your Own Server - Which to Add and How to Set Them Up]]
- [[Setting Up a Discord Server with an AI Assistant]]
- [[Community and Moderation Psychology]]
- [[Engagement Metrics and Benchmarks]]
- [[User Feedback Loops and Building in Public]]
- [[Building an Audience Before Launch]]
- [[Building a Roblox Community - Groups, Discord and Update Cadence]]
- [[Versioning, Changelogs and Release Notes]]
- [[Product & Process MOC]]
