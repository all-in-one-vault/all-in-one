---
created: 2026-12-02
updated: 2026-12-02
tags: [discord, community, server-setup, permissions, roles]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How to build the skeleton of a Discord community server in 2026: turning on Community, choosing channel types (text, announcement, forum, media, stage, voice), designing categories, a role hierarchy, permission overwrites with a copy-paste permission matrix, private staff areas, and a server-settings checklist with desktop click paths."
use-when: ["creating a new Discord server for a product, game, creator or learning community", "turning an existing server into a Community server", "designing roles and channel permissions so members cannot see or break staff areas", "auditing a messy server whose permissions nobody understands", "guiding someone click by click through Discord server settings"]
stack: [discord, community]
level: beginner
verified: 2026-12-02
---

# Discord Server Setup - Channels, Categories, Roles and Permissions

> [!summary] TL;DR
> - **Turn on Community first** (Server Settings → Enable Community). It unlocks Announcement channels, Onboarding, Server Guide, Server Insights, Discovery, stage channels and the welcome screen, and it forces the safety basics (verification level, explicit media filter, a rules channel).
> - **Start small:** 4–6 categories and 10–18 channels. Empty channels make a server feel dead. Add a channel only when people already talk about that topic somewhere else.
> - **Use the right channel type:** Announcement for news people can follow, **Forum** for help, feedback, bugs and showcase (tags, one thread per topic), Media for image/video galleries, Stage for talks and AMAs, Voice for hangouts.
> - **Permissions live on roles; channel overwrites are exceptions.** Keep `@everyone` minimal, grant by role, and use a handful of category-level overwrites (read-only news, private staff). Never give **Administrator** to moderators or bots.
> - **Role order is power order.** A role can only manage roles below it. Put bots' roles just above the roles they must assign, not at the top.
> - Test every change with **Server Settings → Roles → (role) → View Server As Role** before inviting anyone.

## Use this note when
- You are building a new server and want a structure that will still work at 5,000 members.
- You inherited a server and need to understand why someone can (or cannot) see a channel.
- An AI assistant is guiding a person through the Discord desktop app and needs exact settings and safe defaults.

Read instead:
- Onboarding questions, rules screening, AutoMod and raid settings → [[Discord Onboarding, Rules, AutoMod and Safety Settings]].
- Day-to-day moderation, events, metrics and growth → [[Running a Discord Community - Moderation, Events, Engagement and Growth]].
- Ready-made layouts per community type → [[Discord Server Blueprints - Product, Game, Creator and Learning Communities]].
- Bots → [[Discord Bots for Your Own Server - Which to Add and How to Set Them Up]].
- An AI walking someone through the whole build → [[Setting Up a Discord Server with an AI Assistant]].

---

## 1. Concepts in one table

| Thing | What it is | Key limits and facts (checked 2026-12-02) |
|---|---|---|
| Server (guild) | The community space. One **owner**; ownership can be transferred | Only the owner can delete the server or turn on "require 2FA for moderation" |
| Category | A folder of channels with shared permissions | Up to **50 channels per category** (Discord API docs) |
| Channel | Where talk happens; has a type | Name 1–100 characters; topic up to 1,024 characters (4,096 for forum and media) |
| Thread | A sub-conversation in a text, announcement or forum channel | Auto-archive after 1 hour, 24 hours, 3 days or 1 week of inactivity |
| Role | A named bundle of permissions plus colour, icon and position | Order matters: you can only edit roles below your highest role |
| `@everyone` | The base role every member has | Its permissions are the floor for everybody |
| Permission overwrite | A per-channel or per-category allow / deny for a role or member | Overrides the role's server-wide permissions in that channel only |
| Slowmode | Minimum seconds between messages per member | 0 to 21,600 seconds (6 hours) |
| Forum tags | Labels on forum posts | Up to **20 tags per forum**, up to **5 tags per post**, tag names up to 20 characters |

## 2. Turn on Community (do this first)

### Why
A "Community server" is a normal server with extra public-community features. Discord's own game-community guide (docs.discord.com, checked 2026-12-02) lists what it unlocks: **Announcement channels, Community Onboarding, Server Discovery, Server Insights**. The API docs add the **welcome screen, Membership/Rules Screening and stage channels**. Turning it on does not change how existing channels work.

### Click path (desktop app)
1. Click the **server name** at the top of the channel list → **Server Settings**.
2. In the left menu, under **Community**, click **Enable Community** (on some builds the entry reads "Community" → **Get Started**).
3. **Step 1 – Safety checks.** Accept the minimums:
   - **Verification level:** at least "Low" (verified email). "Medium" is a better default for public servers.
   - **Explicit media content filter:** scan media from **all members**.
4. **Step 2 – Set up basics.** Pick (or let Discord create) a **rules / guidelines channel** and a **community updates channel**. The updates channel receives messages from Discord about Community features; make it a private staff channel (`#discord-updates` in your staff category).
5. **Step 3 – Finishing touches.** Accept the two suggestions (as offered in the wizard): default notifications set to **Only @mentions**, and **remove moderation permissions from `@everyone`**. Tick the agreement to Discord's Community Guidelines and click **Finish Setup**.

> [!warning] Rules for AI helpers
> Accepting Discord's Community Guidelines is a click the **server owner** should make, after reading them. An assistant can point to the checkbox; it should not tick agreements on the person's behalf.

### What changes after enabling
| New option | Where | Use it for |
|---|---|---|
| Announcement channel type | Create Channel → Announcement | `#announcements`, `#changelog`; other servers can **Follow** it |
| Onboarding and Server Guide | Server Settings → Onboarding | Questions that hand out roles and channels; welcome message; to-dos |
| Server Insights | Server Settings → Server Insights | Growth, engagement, retention (Discord's 2026 game guide says Insights unlock at **500 members**) |
| Discovery | Server Settings → Discovery | Listing in Discord's public directory (needs 1,000+ members and 8+ weeks; see the running note) |
| Stage channels | Create Channel → Stage | Talks, AMAs, launch streams |
| Web Presence (2026) | Server Settings → Web Presence | For Discoverable servers only: choose which public channels may appear on the Server Web Page and in web search |

## 3. Channel types and when to use each

| Type | Best for | Avoid for | Settings to set |
|---|---|---|---|
| **Text** | Open chat (`#general`, topic chats), bot commands | Anything where answers must be findable later | Topic, slowmode (0–5 s for busy chat), thread auto-archive 1 week |
| **Announcement** (Community only) | Official news, releases, changelog | Discussion (lock it; discuss in a forum post or `#general`) | `@everyone`: Send Messages **deny**, Add Reactions allow, Create Public Threads allow (optional) |
| **Forum** | Help per topic, feedback, bug reports, suggestions, showcase, FAQs | Fast chit-chat | Tags (≤20), **Require tags** on, post guidelines (topic up to 4,096 chars), default sort "Latest activity", default reaction (e.g. a thumbs up for voting), layout list or gallery |
| **Media** | Screenshots, art, clips, builds (gallery look) | Text-heavy posts | Tags, "Hide media download options" if creators want it, require tags |
| **Stage** | Talks, AMAs, Q&A, launch events with listeners | Casual hangouts | Speakers = staff/guests role; audience listens; **only age-assured adults can speak on stage** under Discord's 2026 teen-default settings |
| **Voice** | Hangouts, co-working, gaming, office hours | Large one-to-many talks | User limit, region auto, video allowed or not, text-in-voice chat |
| **Category** | Grouping and shared permissions | Being a "channel" by itself | Category permissions; keep child channels **synced** unless they truly differ |

Rules of thumb:
- **Forum over text for anything that needs an answer.** Each question becomes its own post with a title, tags and status, so people can search and nothing scrolls away.
- **One chat channel per real conversation stream.** If two chats would have the same people talking about the same things, merge them.
- **Read-only beats pinned messages** for rules, FAQs and links. Read-only channels can also become **Server Guide resource pages** (see the onboarding note).

## 4. Category design

### The default skeleton (adapt the names)
| # | Category | Channels | Visibility |
|---|---|---|---|
| 1 | **START HERE** | `#welcome` (or Server Guide), `#rules`, `#announcements`, `#faq`, `#roles` (only if not using Onboarding) | Everyone reads, staff posts |
| 2 | **COMMUNITY** | `#general`, `#introductions`, `#off-topic`, `#media` or `#showcase` | Everyone |
| 3 | **HELP / SUPPORT** | `#help` (forum), per-topic forums when volume justifies it | Everyone |
| 4 | **FEEDBACK** | `#feedback` or `#suggestions` (forum), `#bug-reports` (forum) | Everyone |
| 5 | **EVENTS / VOICE** | `Stage`, `Lounge` voice, `Co-working` voice | Everyone |
| 6 | **STAFF** | `#staff-chat`, `#mod-log`, `#automod-alerts`, `#discord-updates`, `#staff-voice` | Staff only |
| 7 | **INTEREST AREAS** (optional) | One category per opted-in interest; hidden until a member picks it in Onboarding | Interest role only |

### Naming
- Lowercase with hyphens for channels (`#bug-reports`), uppercase or Title Case for categories. Emojis in names are fine for scanning, but keep the **words first** for screen readers and search: `#help-roblox` reads better than `#🎮┃help┃roblox`.
- Put a **one-line topic** on every channel saying what goes there and what does not.
- Order categories by how often a new member needs them: start → chat → help → feedback → events → staff at the bottom.

### Sizing guide
| Expected active members | Categories | Channels | Notes |
|---|---|---|---|
| Under 100 | 4–5 | 8–12 | One `#help` forum with tags, one chat channel |
| 100–2,000 | 5–7 | 12–25 | Split help into per-topic forums; add events and voice |
| 2,000+ | 7–10 | 25–45 | Interest categories gated by Onboarding; language channels; more mod tooling |

## 5. Roles

### Role hierarchy template (top = most powerful)
| Position | Role | Who | Permissions (server level) | Notes |
|---|---|---|---|---|
| 1 | *(owner, not a role)* | Owner | Everything | Keep a **separate** backup admin account? No — keep one owner, use 2FA and backup codes |
| 2 | `Admin` | 1–2 trusted people | Manage Server, Manage Roles, Manage Channels, View Audit Log, Manage Webhooks, all moderation | **No Administrator permission** unless essential |
| 3 | `Moderator` | Mod team | Kick, Ban, Timeout (Moderate Members), Manage Messages, Manage Threads, View Audit Log, Move/Mute Members | No Manage Server/Roles/Channels/Webhooks (Discord's game guide recommends exactly this) |
| 4 | `Helper` / `Support` | Trusted regulars | Manage Threads (to close/lock help posts), Manage Messages only in help forums (via channel overwrite) | A promotion path, not a power role |
| 5 | Bot roles | Each bot's managed role | Only what the bot needs | Place **just above** roles the bot must assign; never above Moderator unless it must act on mods |
| 6 | `Team` / `Developer` / `Creator` | The product or content team | Same as members plus Mention @everyone in announcements via overwrite | Colour + display separately so members see staff |
| 7 | `Contributor`, `Supporter`, `Booster` (auto), `Subscriber` | Earned or paid | Cosmetic + access to perk channels | Boosters get Discord's automatic Server Booster role |
| 8 | Interest roles | Self-chosen in Onboarding | **No permissions** — used only for channel access and pings | e.g. `Roblox`, `Web`, `Mobile` |
| 9 | Ping roles | Opt-in notifications | No permissions; **Allow anyone to @mention** off; staff mention them | e.g. `Updates ping`, `Events ping` |
| 10 | `Muted`? | — | **Don't create** — use Discord's built-in **Timeout** | Legacy pattern; timeouts are native since 2021 |
| 11 | `@everyone` | All members | View Channels, Send Messages, Send Messages in Threads, Create Public Threads, Embed Links, Attach Files, Add Reactions, Use External Emoji, Read Message History, Connect, Speak, Video, Use Voice Activity, Use Application Commands | **Off:** Mention @everyone, Manage anything, Create Invite (optional), Use External Apps (optional, see below) |

### Role settings worth knowing
- **Display role members separately from online members** – on for staff roles so people can find a moderator.
- **Allow anyone to @mention this role** – off for everything except perhaps `Helper` (so members can call for help).
- **Role icons** and **Enhanced Role Styles** (gradient colours) are Server Boost perks; Server Tags and Enhanced Role Styles can be unlocked with 3 Boosts per perk outside the level system (Discord help centre via search, 2026-12-02).
- **Linked Roles** (Server Settings → Roles → role → Links) can require a connected account (e.g. a verified YouTube or GitHub connection) — useful for "Verified creator" or "Contributor" roles.
- `Use External Apps` lets members use **user-installed apps** (apps they added to their own account) in your channels. Leave it on for small servers; turn it off in announcement and staff channels, or server-wide if user apps are being abused. Messages from user apps are shown ephemerally to others when this is off (**unverified** exact behaviour; test it).

## 6. How permissions are calculated

Discord's algorithm (developer docs, "Permissions", and the community article "Permissions on Discord", checked 2026-12-02):

1. **Base permissions** = `@everyone` role permissions **OR** every role the member has. If any role has **Administrator**, the member has everything and **channel overwrites are ignored**.
2. In a channel, apply overwrites in this order, each layer replacing the previous one where it sets something:
   1. The channel's `@everyone` overwrite (deny, then allow).
   2. **All of the member's role overwrites together**: denies are applied, then allows. If one role says deny and another says allow, **allow wins**.
   3. The **member-specific overwrite** (deny, then allow) — the most specific, wins over everything.
3. **Implicit rules:** no View Channel → no other permission in that channel matters. No Send Messages → no mentions, no attachments. In voice, no Connect → can't join.

Practical consequences:
- To make a channel private: **deny View Channel for `@everyone`**, **allow View Channel for the roles** that should see it.
- To make a channel read-only: **deny Send Messages (and Create Threads) for `@everyone`**, allow Send Messages for staff.
- A "mute" deny on a role is beaten by an allow on another role the member has. That is why Discord recommends **Timeout** for punishments instead of mute roles.
- A member overwrite is invisible at a glance. Avoid them except for one-off guests; use a role.

### Category sync
A channel created inside a category starts **synced** with the category's permissions. Editing the channel's permissions **un-syncs** it (Discord shows "Permissions not synced" in the channel's settings). Keep channels synced and put exceptions on the category whenever possible; re-sync with **Edit Channel → Permissions → Sync Now**.

### Dangerous permissions (grant to as few people as possible)
| Permission | Why it is dangerous |
|---|---|
| Administrator | Bypasses every channel overwrite; can do everything except owner-only actions |
| Manage Server | Change name, invites, safety settings, Onboarding, integrations |
| Manage Roles | Grant any permission it holds to any role below it — a path to escalation |
| Manage Channels | Delete channels, rewrite overwrites |
| Manage Webhooks | Create webhooks that post as anyone (names and avatars) — a phishing tool |
| Ban / Kick Members | Mass removal |
| Manage Messages | Delete anyone's messages; pin |
| Mention @everyone, @here and All Roles | Mass pings are the classic compromised-account spam vector |
| Create Expressions / Manage Expressions | Emoji/sticker vandalism |

Discord's community article lists Administrator, Manage Server, Manage Channels, Manage Roles, Manage Messages, Kick Members and Ban Members as the permissions that are **disabled for accounts without 2FA** when the server requires 2FA for moderation. Turn that on (see the safety note).

## 7. Permission matrix template (copy and fill in)

Legend: **✓** allow, **✗** deny, **·** inherit (not set), **R** read-only (View + Read History allowed, Send denied).

| Category / channel | @everyone | Member (verified) | Interest role | Helper | Moderator | Team | Bots |
|---|---|---|---|---|---|---|---|
| START HERE (category) | View ✓, Send ✗ | · | · | · | Send ✓ | Send ✓ | per bot |
| `#rules` | R | · | · | · | Send ✓ | Send ✓ | · |
| `#announcements` (announcement) | R, Add Reactions ✓ | · | · | · | Send ✓ | Send ✓, Mention @everyone ✓ | Feed bot: Send ✓ |
| COMMUNITY (category) | View ✓, Send ✓ | · | · | · | · | · | · |
| HELP (category, forums) | View ✓, Create Posts ✓ | · | · | Manage Threads ✓ | Manage Threads ✓, Manage Messages ✓ | · | · |
| Interest category (e.g. ROBLOX) | View ✗ | · | View ✓ | View ✓ | View ✓ | View ✓ | · |
| FEEDBACK (forums) | View ✓, Create Posts ✓ | · | · | Manage Threads ✓ | Manage Threads ✓ | Manage Threads ✓ | · |
| EVENTS (stage/voice) | View ✓, Connect ✓ | · | · | · | Mute/Move ✓ | Stage moderator | · |
| STAFF (category) | View ✗ | · | · | View ✓ (only `#staff-chat`) | View ✓ | View ✓ | Log bot: View ✓, Send ✓ |
| `#mod-log`, `#automod-alerts` | View ✗ | · | · | ✗ | View ✓, Send ✗ | View ✓ | Log/AutoMod: Send ✓ |

How to apply it:
1. Set server-level role permissions first (section 5).
2. Set **category** overwrites from the matrix; leave channels synced.
3. Add channel-level overwrites only where the matrix differs from its category.
4. Check each role with **View Server As Role**.

If you also use a "Member (verified)" role from a verification step, swap `@everyone` → "View ✗" on most categories and grant View on the verified role. With Discord's native Onboarding and Rules Screening you usually **don't need** a verified role (see the safety note).

## 8. Private staff area

- Category **STAFF**: deny View Channel for `@everyone`; allow for Moderator, Admin, Team.
- Channels: `#staff-chat` (talk), `#mod-log` (every action with reason — human-written or bot), `#automod-alerts` (AutoMod "send alert" target), `#discord-updates` (Community updates channel), `#staff-voice`.
- Add a `#mod-handbook` or pinned post with: rules interpretation, escalation ladder, ban/timeout table, report links (dis.gd/report for harm, dis.gd/support for general).
- Turn **Developer Mode** on for all staff (User Settings → Advanced → Developer Mode; Discord's safety article says Settings → Appearance on some builds) so they can right-click → Copy User ID / Copy Message Link for evidence.

## 9. Server settings checklist (click paths)

Open **Server name → Server Settings**. Labels below match the 2026 desktop app as far as checked; Discord renames sections occasionally, so search the settings list (there is a search box at the top of the left menu) if one is missing.

| Area | Setting | Recommended value |
|---|---|---|
| Overview | Server name, icon (512×512 PNG), banner (Boost level 2) | Short, searchable name |
| Overview | **System Messages channel** | A low-traffic channel or none; turn off "Send a random welcome message" if Onboarding handles welcomes; keep "Prompt members to reply to welcome messages with a sticker" off for big servers |
| Overview | **Default Notification Settings** | **Only @mentions** |
| Overview | Inactive channel | AFK voice channel, 5–15 minutes (optional) |
| Roles | Hierarchy, permissions, display separately | Per section 5 |
| Emoji / Stickers / Soundboard | Custom expressions | Name them clearly; a few good ones beat 50 random |
| Safety Setup → **DM and Spam Protection** | Verification level, explicit media filter, DM spam filter | Medium (or High during attacks); filter all members |
| Safety Setup → **Raid Protection and CAPTCHA** | Raid alerts, CAPTCHA for suspicious joiners | On; alerts to `#automod-alerts` |
| Safety Setup → **Permissions** | Remove risky `@everyone` permissions; **Require 2FA for moderator actions** | On (owner must have 2FA) |
| Safety Setup / **AutoMod** | Rules | See the safety note |
| Audit Log | — | Check after every big change |
| Integrations | Webhooks, bots, followed channels; **per-command permissions** for each app | Remove unused; restrict mod commands to Moderator |
| Community → Overview | Rules channel, updates channel, server description, primary language | Fill all |
| Onboarding | Default channels, questions, Server Guide | See the onboarding note |
| Server Insights | — | Review weekly once available |
| Discovery / Web Presence | Listing and public pages | Only when eligible and intended |
| Invites (User Management → Invites) | Active invites, **Pause Invites** | Delete stale invites; one permanent invite for marketing |
| Custom Invite Link | Vanity URL | Boost level 3 (or verified/official servers) |
| Members (User Management → Members) | Search, filter by join date or role, bulk actions | Used during raids |
| Widget | Server widget | Off unless you embed it on a site |
| Server Template | Make a template | Snapshot your structure after setup (copies channels, roles, permissions; not messages or members) |

## 10. Step by step: build the skeleton in 45 minutes

1. **Create the server**: left rail **+** (Add a Server) → **Create My Own** → **For a club or community** → name + icon → Create. (Or **Join / Use a template** if you have a server template link.)
2. Delete the default `#general` text and voice channels only after you create your own — or rename them.
3. **Create roles** (Server Settings → Roles → Create Role) top-down: Admin, Moderator, Helper, Team, interest roles, ping roles. Set permissions per section 5. Drag to order.
4. **Fix `@everyone`** (Roles → @everyone): turn off Mention @everyone, Manage Expressions, Create Expressions, Create Events (members), Create Invite (optional).
5. **Create categories** (right-click empty space in the channel list → Create Category, or **+** next to a category). Set **private** on STAFF and interest categories in the creation dialog, choosing which roles can see them.
6. **Create channels** inside each category (**+** next to the category name → choose type → name → Create). Add topics (Edit Channel → Overview → Channel Topic).
7. **Enable Community** (section 2), selecting `#rules` and `#discord-updates`.
8. Convert `#announcements` to an Announcement channel if it was created as text: Edit Channel → Overview → **Announcement Channel** toggle.
9. **Forums**: add tags (Edit Channel → Tags), **Require people to tag their posts**, post guidelines, default reaction emoji, sort order.
10. Apply the **permission matrix** on categories; check sync status.
11. **Safety settings**, AutoMod, Onboarding (safety/onboarding note).
12. **Test** with View Server As Role for each role, and with a second test account on a phone.
13. **Server Settings → Server Template → Generate Template** to save a backup of the structure.

## What great looks like
- [ ] Community is on; rules and updates channels set; default notifications are @mentions only.
- [ ] New members see fewer than 20 channels on day one; every channel has a topic.
- [ ] Help, feedback and bugs are **forums** with required tags and post guidelines.
- [ ] Announcements are read-only and followable; mass-ping permission sits only with staff.
- [ ] No human or bot except the owner has Administrator; 2FA required for moderation.
- [ ] Staff category invisible to members (checked with View Server As Role).
- [ ] Bot roles sit just above the roles they manage, with only the permissions they use.
- [ ] Channels are synced to categories except for documented exceptions.
- [ ] A server template link is saved as a structural backup.
- [ ] Interest roles have no permissions; they only unlock channels and pings.

## Worked example 1: a small app's support server (expected 300 members)

**Goal:** answer support questions fast, collect feedback, post releases.

- Categories: START HERE (`#rules`, `#announcements`, `#faq`), COMMUNITY (`#general`, `#showcase`), SUPPORT (`#help` forum, tags: Windows, macOS, Billing, Bug?, Solved), FEEDBACK (`#feature-requests` forum with tags Planned / Under review / Done / Won't do, `#bug-reports` forum with tags Confirmed / Needs info / Fixed), STAFF.
- Roles: Admin (founder), Moderator (2 volunteers), Helper (power users), App Team, `Release ping`.
- Overwrites: START HERE read-only; Helper gets Manage Threads on SUPPORT so they can close posts; STAFF private.
- Result: 14 channels, 6 roles. The `Solved` tag plus "Manage Threads" for Helpers means a question is marked and closed without a moderator.

## Worked example 2: a game studio server split by platform (expected 5,000 members)

- Onboarding question "Which platform do you play on?" gives `PC`, `Console`, `Mobile` roles. Each role unlocks a hidden category (`PC`, `CONSOLE`, `MOBILE`) containing a chat channel and a platform `#help` forum.
- `@everyone` has View denied on those categories; each platform role has View allowed. A player on two platforms picks both.
- Shared categories stay visible to all: news, general chat, LFG forum, events stage.
- A `Playtester` role (granted by staff) unlocks a private `PLAYTEST` category with a `#playtest-bugs` forum; that category also denies **Create Invite** and the rules say no leaks.
- Bot placement: the role-assignment bot role sits above `PC/Console/Mobile/Playtester` but below `Moderator`, with only Manage Roles + View + Send.

## Common AI mistakes

AI assistants setting up a server often...

| Mistake | Why it hurts | Do this instead |
|---|---|---|
| Create 40+ channels on day one | The server looks empty; messages are spread thin | 10–18 channels; add when demand appears |
| Give moderators or bots **Administrator** "to be safe" | One stolen token or account = server wiped | Grant specific permissions; 2FA for moderation |
| Build a "Muted" role | Allows on other roles beat its denies; extra upkeep | Use native **Timeout** |
| Use text channels for help and bugs | Answers scroll away; duplicates pile up | Forum channels with required tags |
| Put the bot role at the top of the list | Bot can manage (and be abused to edit) staff roles | Just above the roles it must assign |
| Set overwrites on every channel | Un-synced channels drift; nobody can predict access | Category overwrites; channels synced |
| Use member-specific overwrites for staff | Hidden, forgotten after staff leave | Always use a role |
| Forget `@everyone`'s Mention @everyone permission | Any compromised account pings thousands | Off for `@everyone` |
| Assume a setting's location from old guides ("Moderation tab") | Labels moved to **Safety Setup** in recent builds | Use the settings search box; check on screen |
| Tick "I agree" boxes for the owner | The owner is accountable for the server | Point to the box; the owner clicks |

## FAQ

**Do I need Community turned on for a private friend server?** No. Turn it on when you want Onboarding, Announcement channels, Insights or a public audience.

**Can I turn Community off later?** Yes (Community → Overview → Disable Community), but Announcement channels convert back and onboarding is lost. Avoid flip-flopping.

**How many roles and channels can a server have?** Discord's public docs checked on 2026-12-02 state the 50-channels-per-category limit but no longer list a server-wide role or channel cap; the long-standing figures of 250 roles and 500 channels are **unverified** for 2026.

**Should every member get a "Member" role after verification?** Only if you use a third-party verification gate. Native Rules Screening + Onboarding make a separate role optional.

**Where should a bot post logs?** A private staff channel where only the bot can send and staff can read.

## Pitfalls
| Pitfall | Fix |
|---|---|
| Channel accidentally public after moving it into a new category | Moving a channel can sync it to the new category; re-check permissions after every move |
| Members can't post in a forum | Forums need **Create Posts** (Send Messages) and **Send Messages in Threads** |
| Announcement channel not followable | It must be the Announcement type (Community required) |
| Moderators can't time out someone | Their highest role must be above the target's highest role, and they need Moderate Members |
| Role colour not showing | The highest **coloured** role wins; reorder roles |
| Interest role shows everyone's interest in the member list | Turn off "Display separately" for interest roles |

## Unverified / changes fast
- Exact labels of the Enable Community wizard steps ("Finishing touches" suggestions) — from memory of the wizard; Discord's support article could not be fetched (HTTP 403) on 2026-12-02. **Unverified.**
- Server-wide limits of 250 roles and 500 channels — **unverified** for 2026.
- Developer Mode location (Advanced vs Appearance) differs between Discord's own pages.
- Behaviour of user-installed apps when **Use External Apps** is off — **unverified**; test before relying on it.
- Boost-perk pricing (3 Boosts per extra perk) came from a Discord help-centre snippet via search, not a full page read.
- Discord rearranges Server Settings often; the categories in section 9 were confirmed for Safety Setup, Onboarding, Roles → View Server As Role, Web Presence and User Management → Members.

## Real-world references
- Discord's own game-community setup guide (channel list, roles, overwrites) — the closest thing to an official blueprint.
- Discord "Community" hub articles: *Channel Categories and Names*, *Permissions on Discord*, *Developing Server Rules*.
- Large open-source project servers (for example language and framework communities) that use forum channels per topic with "solved" tags — browse a few via Discovery to compare layouts.

## Sources
- Discord Developer Docs, "How do I create a community for my game?" — docs.discord.com/developers/game-development/how-to-create-a-community-for-your-game (Community unlocks, channels, roles, overwrites, View Server As Role, Insights at 500 members; checked 2026-12-02).
- Discord Developer Docs, Channel resource — docs.discord.com/developers/resources/channel (channel types, 20 forum tags, 5 applied tags, 50 per category, topic lengths, slowmode, archive durations; checked 2026-12-02).
- Discord Developer Docs, Guild resource — docs.discord.com/developers/resources/guild (COMMUNITY feature unlocks, verification levels, explicit filter levels, MFA level; checked 2026-12-02).
- Discord, "Permissions on Discord" — discord.com/community/permissions-on-discord-discord (override order, allow-wins rule, dangerous permissions disabled without 2FA, Administrator advice; checked 2026-12-02).
- Discord blog, "Making content from Discoverable servers easier to discover" (2026-10-27) — Web Presence settings.
- Discord help-centre article "Enabling Your Community Server" (360047132851) — seen only as search snippets; direct fetch blocked on 2026-12-02.

## Related
- [[Discord Onboarding, Rules, AutoMod and Safety Settings]]
- [[Running a Discord Community - Moderation, Events, Engagement and Growth]]
- [[Discord Server Blueprints - Product, Game, Creator and Learning Communities]]
- [[Discord Bots for Your Own Server - Which to Add and How to Set Them Up]]
- [[Setting Up a Discord Server with an AI Assistant]]
- [[Building a Roblox Community - Groups, Discord and Update Cadence]]
- [[Community and Moderation Psychology]]
- [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Messaging and Community Platform Teardowns]]
- [[Product & Process MOC]]
