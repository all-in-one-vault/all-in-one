---
created: 2026-12-02
updated: 2026-12-02
tags: [discord, community, onboarding, automod, safety, moderation]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "Discord's native first-run and safety stack in 2026: Community Onboarding (default channels, role/channel questions, Server Guide, welcome message, to-dos), Rules Screening, verification levels, the explicit media filter, AutoMod rules with exact API limits, raid protection and security actions, DM/spam settings, 2FA for moderation and teen-by-default implications — with copy-paste rules, questions and AutoMod word lists."
use-when: ["setting up Onboarding questions that give members roles and channels", "writing server rules and turning on Rules Screening", "configuring AutoMod keyword, spam, mention-spam and profile rules", "hardening a server against raids, scam links and compromised accounts", "checking what Discord's 2026 teen-default settings mean for a server"]
stack: [discord, community]
level: intermediate
verified: 2026-12-02
---

# Discord Onboarding, Rules, AutoMod and Safety Settings

> [!summary] TL;DR
> - **Onboarding** (Server Settings → Onboarding, desktop only) needs **at least 7 default channels, 5 of which `@everyone` can view and send in**. Add 2–4 short questions that hand out **interest roles** and unlock channels; finish with the **Server Guide** (welcome message, 3–5 to-dos, resource pages).
> - **Rules Screening** makes new members accept your rules before they can talk. Keep rules to 6–10 short, enforceable lines.
> - **Safety baseline:** verification level **Medium**, explicit media filter **all members**, **require 2FA for moderator actions**, raid protection + CAPTCHA on, AutoMod alerts into a private channel, `@everyone` cannot mention everyone.
> - **AutoMod limits (API docs, 2026-12-02):** up to **6 custom keyword rules** (1,000 keywords each, 60 chars, 10 regex of 260 chars, 100 allow-list entries), **1** spam rule, **1** preset-list rule (Profanity, Sexual Content, Slurs), **1** mention-spam rule (up to 50 mentions), **1** member-profile rule. Timeouts up to 4 weeks, only on keyword and mention-spam rules.
> - **During a raid:** Safety Setup / Activity Alerts → **Pause Invites** and **Pause DMs**, raise verification to High, timeout or ban in bulk from Members.
> - **Teen-by-default (2026):** only age-assured adults can enter age-restricted channels or **speak on Stage**; DMs from strangers go to message requests. Design the main server to be fine for 13–17-year-olds.

## Use this note when
- The skeleton of the server exists ([[Discord Server Setup - Channels, Categories, Roles and Permissions]]) and you are configuring the first-run experience and protections.
- A server is being hit by spam, scam links or raids.
- You need ready text: rules, welcome message, onboarding questions, AutoMod lists.

Not this note: day-to-day moderation policy and escalation → [[Running a Discord Community - Moderation, Events, Engagement and Growth]]; moderation bots → [[Discord Bots for Your Own Server - Which to Add and How to Set Them Up]].

---

## 1. The first-run journey you are designing

```text
Invite link → (CAPTCHA if raid suspected) → Onboarding questions → Rules Screening (accept rules)
            → Server Guide (welcome message, to-dos, resources) → channel list filtered by chosen roles
```

The goal (from Discord's own examples and the community psychology notes): a new member should **see a few relevant channels, know where to ask for help, and post something within the first session**. Every extra step costs joins; every missing step costs safety. Aim for under 60 seconds from join to first visible channel.

## 2. Community Onboarding

### Requirements (checked 2026-12-02)
| Requirement | Value | Source |
|---|---|---|
| Server type | Community must be enabled | Discord docs |
| Who can set it up | Manage Server **and** Manage Roles, or Administrator | Discord help centre (search snippet) |
| Where | **Desktop app or browser only** for setup; members can go through it on any device | Discord help centre (search snippet) |
| Default channels | **At least 7**, of which **at least 5** let `@everyone` View **and** Send Messages | Discord API docs (guild onboarding) |
| Modes | *Default*: only default channels count toward the constraint. *Advanced*: default channels **and** channels reachable through questions count | Discord API docs |
| Question types | Multiple choice or dropdown; single- or multi-select; required or optional; "pre-join" (shown during onboarding) or "post-join" (only in **Channels & Roles**) | Discord API docs (`in_onboarding`) |
| Welcome screen (legacy) | Up to 5 highlighted channels | Discord API docs |

Discord documents no maximum number of questions or options in the public API docs; keep it to **2–4 questions with 3–8 options each** anyway.

### Click path
1. **Server Settings → Onboarding** (under Community).
2. **Safety Check** – confirms verification level, explicit media filter and that `@everyone` has no risky permissions. Fix anything it flags.
3. **Default Channels** – tick the channels every new member should see (announcements, rules, general, help forum, introductions, showcase, events…). Must reach 7 / 5.
4. **Questions** – **Add a Question** → title → answers. For each answer pick **roles to assign** and/or **channels to add**, an emoji and an optional description. Set **Required** and **Single/Multiple select**. Toggle **pre-join** for the ones every new member must see.
5. **Server Guide** – write the **welcome message** (from the admin, with an avatar), set **New Member To-Dos** (3–5; each points at a channel and says what to do there), and pick **Resource Pages** (read-only channels such as rules, FAQ, links; they leave the channel list and appear in the guide).
6. **Review** → **Preview** (shows the member view) → **Enable**.

### Writing good questions
| Do | Don't |
|---|---|
| Ask about **interests or goals** ("What are you here for?") | Ask for personal data (age, country, real name, school) |
| Map each answer to **one role + a few channels** | Map answers to nothing (wasted click) |
| Use multi-select for interests | Force a single choice when people have several |
| Put notification opt-ins in a **post-join** question | Opt everyone into pings by default |
| Keep answer titles 1–3 words with a short description | Write long sentences or jokes nobody understands |

### Copy-paste question set (generic)
```text
Q1 (pre-join, required, multi-select): What are you here for?
  - Getting help           → role: none          → channels: #help (forum), #faq
  - Sharing what I made    → role: Creator       → channels: #showcase
  - Giving feedback/ideas  → role: none          → channels: #feedback (forum), #bug-reports (forum)
  - Just hanging out       → role: none          → channels: #general, #off-topic, Lounge (voice)

Q2 (pre-join, optional, multi-select): Which topics interest you?
  - Topic A → role: Topic A → channels: TOPIC A category
  - Topic B → role: Topic B → channels: TOPIC B category
  - Topic C → role: Topic C → channels: TOPIC C category

Q3 (post-join, optional, multi-select): Which pings do you want?
  - Release / update news → role: Updates ping
  - Events and streams    → role: Events ping
  - None, thanks          → (no role)

Q4 (post-join, optional, single-select): How experienced are you?
  - New to this    → role: Beginner    → channels: #start-here-guides
  - Some experience → role: none
  - Experienced    → role: Veteran     → channels: #advanced
```

> [!tip] Why ask experience level?
> It lets helpers answer at the right level and lets you see (in Insights or bot stats) whether the server serves beginners. Never use it to restrict help.

### Copy-paste Server Guide welcome message
```text
Welcome to {Server Name}! 👋
This is the home for {one line: who it's for and what they do here}.

Start here:
1. Read #rules (2 minutes).
2. Ask anything in #help — one post per question, pick a tag.
3. Say hi in #introductions: what you're working on and what you want to learn.

Staff have the {Moderator} role — ping them if something is wrong, or use "Report Message".
Have fun and be kind.
```

### Copy-paste to-dos (Server Guide)
| To-do | Channel | Description |
|---|---|---|
| Introduce yourself | `#introductions` | "Tell us what you're building or here for." |
| Ask your first question | `#help` | "One post per question. Add a tag." |
| Check what's new | `#announcements` | "Follow it to get updates in your own server." |
| Share something you made | `#showcase` | "Screenshots, links, demos — feedback welcome." |
| Pick your topics | Channels & Roles | "Change your interests any time." |

## 3. Rules and Rules Screening

### Rules Screening (formerly "Membership Screening")
Members must click **Agree** to the server rules before they can send messages or react. In recent builds the rules list is edited under **Server Settings → Safety Setup** (or **Onboarding → Safety Check / Rules**) — labels vary; search "rules" in Settings. Discord's Server Guide FAQ says Rules Screening still appears when a new member leaves the guide to visit a channel.

Use it on every public Community server. It doesn't stop determined spammers (that's AutoMod and verification), but it gives you a clear "you agreed to this" for enforcement.

### Rules that work
- 6–10 rules, each **one sentence**, each **enforceable** (a moderator can point to it).
- Open with Discord's own rules: Terms of Service and Community Guidelines apply.
- Say what happens: warnings → timeout → ban, and that serious harm skips steps.
- Say where to report: Report Message / mods / a ticket.

### Copy-paste rules (generic)
```text
1. Follow Discord's Terms of Service and Community Guidelines (discord.com/terms, discord.com/guidelines).
2. Be respectful. No harassment, hate speech, slurs, threats or personal attacks.
3. Keep it safe for everyone 13+. No sexual, gory or shocking content, anywhere (including names and avatars).
4. No spam or self-promotion outside #showcase / #self-promo. No unsolicited DMs or friend requests to advertise.
5. Stay on topic: use the right channel and one forum post per question.
6. Don't share personal information — yours or anyone else's. Never share passwords, tokens or keys.
7. No scams, cheats, pirated content, malware or "free Nitro / free currency" links.
8. Use English in shared channels unless a channel says otherwise. (Edit to your language.)
9. Staff decisions are final in the moment; appeal calmly via {ticket / DM a moderator / appeal form}.
10. Breaking rules leads to a warning, timeout, kick or ban. Serious harm leads to an immediate ban and a report to Discord.

Report problems with right-click → Report Message, or ping @Moderator.
```

## 4. Verification level and explicit media filter

Location: **Server Settings → Safety Setup → DM and Spam Protection** (per Discord's 2026 game-community guide).

| Level | Requirement before a member can talk (cumulative) | Use when |
|---|---|---|
| None | Nothing | Private friend servers only |
| Low | Verified email | Minimum for Community |
| **Medium** | + Registered on Discord for more than 5 minutes | **Default for public servers** |
| High | + Member of **this server** for more than 10 minutes | Raids, spam waves; large public servers |
| Highest | + Verified phone number | Active attack; very large servers. Excludes people without phones |

Members with any role bypass the verification-level wait.

Explicit media content filter: **Scan media from all members** (required for Community). The 2026 teen-default settings add a separate per-user sensitive-content filter that only age-assured adults can switch off — it doesn't replace yours.

Also under DM and Spam Protection (labels may vary): **hide DMs from suspected spammers**, **filter messages from suspected spam accounts**, and member-level DM settings. Turn the server-side spam filters on.

## 5. AutoMod

### Rule types and limits (Discord API docs, checked 2026-12-02)
| Rule (UI name) | API trigger | Max per server | What it checks | Actions available |
|---|---|---|---|---|
| **Custom keyword** ("Block Custom Words") | KEYWORD | **6** | Up to **1,000 keywords** (≤60 chars each), up to **10 regex** (≤260 chars, Rust syntax), allow-list up to **100** | Block message (custom text ≤150 chars), send alert, **timeout (≤4 weeks)** |
| **Spam content** ("Block Suspected Spam Content") | SPAM | 1 | Discord's spam model | Block, alert |
| **Commonly flagged words** | KEYWORD_PRESET | 1 | Presets: **Profanity**, **Sexual Content**, **Slurs**; allow-list up to 1,000 | Block, alert |
| **Mention spam** | MENTION_SPAM | 1 | More than N unique user + role mentions per message (N ≤ **50**); optional raid-protection mode | Block, alert, **timeout** |
| **Member profile** ("Block Words in Member Profile Names") | MEMBER_PROFILE | 1 | Keywords/regex in usernames, nicknames, display names | **Block member interaction** until they change it, alert |

Every rule can **exempt roles and channels** (up to 20 each per API docs — **unverified** exact number) and should **send alerts to `#automod-alerts`**.

Keyword matching: no wildcard = whole word; `word*` = starts with; `*word` = ends with; `*word*` = anywhere (catches inside other words — use sparingly). Case-insensitive.

### Recommended starter configuration
| Rule | Setting |
|---|---|
| Preset lists | Slurs **on** (block + alert), Sexual Content **on**, Profanity **on or off** depending on tone; allow-list words your community uses innocently |
| Spam content | On, block + alert |
| Mention spam | Limit **5** for small servers, **8–10** for large; timeout 1 hour; **raid protection** on |
| Member profile | Slurs and scam words in names (`*nitro*`, `*free robux*`, `*admin*`, `*support*`, `*moderator*`, `*discord staff*`) |
| Keyword rule 1 – Scams | Phrases below; block + alert + timeout 1 day |
| Keyword rule 2 – Invite links | Regex for `discord.gg/` and `discord.com/invite/`; exempt `#self-promo` and staff; block + alert |
| Keyword rule 3 – Personal data | Regex for emails and phone numbers in public channels; block with a friendly message |
| Keyword rule 4 – Community-specific | Spoilers, cheat names, leaked-build words |
| Keyword rules 5–6 | Keep spare for incidents |

### Copy-paste keyword lists (Not run — test in a private channel before use)
```text
# Rule: Scams (whole words and phrases; add your own)
free nitro, nitro giveaway, *steamcommunity.ru*, *discord-gift*, *dlscord*, *discordapp.gift*,
claim your prize, airdrop, *free robux*, robux generator, gift card generator,
dm me for, investment opportunity, *crypto giveaway*, 100x, double your
```
```text
# Rule: Invite links — regex (Rust syntax)
(?i)(discord\.gg|discord(app)?\.com/invite|dsc\.gg)/[a-z0-9-]+
```
```text
# Rule: Personal data — regex (Rust syntax)
(?i)\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b
\+?\d[\d\s().-]{8,}\d
```
Custom block message (≤150 characters): `This message was blocked by AutoMod. If this was a mistake, ask in #help and a moderator will check.`

### AutoMod weaknesses
- It doesn't read images or links' destinations; pair with the explicit media filter and Discord's spam model.
- Regex allow-listed words can let a whole message through (Discord community reports); test edge cases.
- Members can see that something was blocked; scammers adapt spellings. Review `#automod-alerts` weekly and add variants.

## 6. Raids, compromised accounts and security actions

| Tool | Where | What it does |
|---|---|---|
| **Raid Protection and CAPTCHA** | Safety Setup → Raid Protection and CAPTCHA | Detects join raids and DM raids; sends alerts; can require **CAPTCHA** for suspicious new members and restrict them from posting during a detected raid (Discord docs 2026) |
| **Activity Alerts** | Alerts appear in the alerts channel / members' list | Flags unusual join or DM spikes; buttons to act |
| **Security actions** | From an Activity Alert or **Members** tab | **Pause Invites** (no new joins) and **Pause DMs** (between members who aren't friends) for a chosen duration (third-party docs say DM pause max is 24 hours — **unverified**) |
| **Members tab** | User Management → Members | Filter by join date / account age; select many → **Timeout / Kick / Ban** in bulk |
| **Pause Invites** | User Management → Invites | Manual stop of all joins |

### Raid runbook (copy into `#mod-handbook`)
1. **Pause Invites** and **Pause DMs** (Activity Alert or Members → Security Actions).
2. Raise **verification level to High** (or Highest).
3. Turn on **slowmode** (30–120 s) in public text channels.
4. Members tab → filter by **joined in the last hour** → review → bulk **Ban** with "delete message history: last hour".
5. Check `#automod-alerts` and the Audit Log for role or channel changes (compromised staff).
6. Post a calm note in `#announcements`: "We paused invites due to spam. Don't click links in DMs."
7. After 24 hours of calm: un-pause, restore verification level, remove slowmode, write a short log entry.

### Compromised staff account (the most damaging case)
- Signs: sudden mass pings, new webhooks, role changes, channel deletions.
- Owner (or an Admin above them) removes the account's staff roles immediately, deletes new webhooks (Integrations → Webhooks), and checks Audit Log.
- Prevention: **require 2FA for moderation**, no Administrator for staff, no Manage Webhooks for moderators, staff warned never to scan QR codes or run "verification" bots from DMs (Discord's anti-scam guidance).

## 7. 2FA for moderation
- **Server Settings → Safety Setup → Permissions** → **Require 2FA for moderator actions** (owner must have 2FA on their own account).
- Effect (Discord community article): members without 2FA lose Administrator, Manage Server, Manage Channels, Manage Roles, Manage Messages, Kick Members and Ban Members even if their roles grant them.
- Every staff member enables 2FA in **User Settings → My Account → Enable Authenticator App**, and stores backup codes offline. The owner keeps backup codes in a password manager, not in Discord.

## 8. Age and teen-safety settings (2026)

Discord announced "teen-by-default" settings on 2026-02-09 (press release, updated 2026-02-24; global age-assurance rollout moved to the second half of 2026; press reports say it began on 2026-09-22 — **unverified** exact date). For server owners this means:

| Discord default for non-age-assured accounts | What it means for your server |
|---|---|
| Only age-assured adults can access **age-restricted channels, servers and app commands** | Never put core content (rules, help, news) in an age-restricted channel; most members may not see it |
| Only age-assured adults can **speak on Stage** | Speakers at your events must be age-assured adults; plan voice-channel alternatives for teen-heavy communities |
| DMs from people a user may not know go to **Message Requests** | Don't rely on DMing new members; use the Server Guide and channels |
| Sensitive media blurred; only adults can unblur | Showcase images flagged as sensitive will be blurred for many members |
| Friend-request warnings for unknown people | Expect fewer DMs/friend requests between members — good for safety |

Owner rules of thumb:
- Discord's minimum age is 13 in most countries (higher in some). Don't ask members their age; don't collect ID.
- Mark a channel **age-restricted** only if its content truly needs it (Edit Channel → Overview → Age-Restricted Channel). If your server is mostly 18+ content, the whole server needs the age-restricted flag and isn't a fit for a general audience.
- For communities with many teens (Roblox, school, learning), see [[Designing for Children and Teens - Developmental Psychology]] and [[Building a Roblox Community - Groups, Discord and Update Cadence]].

## 9. Step by step (60 minutes)
1. Safety Setup → DM and Spam Protection: verification **Medium**, explicit filter **all members**, spam filters on.
2. Safety Setup → Raid Protection and CAPTCHA: alerts on → channel `#automod-alerts`; CAPTCHA for suspicious joins on.
3. Safety Setup → Permissions: fix flagged `@everyone` permissions; **require 2FA** for moderation.
4. AutoMod: create the rules in section 5; set alert channel; exempt Moderator and Team roles.
5. Rules: post the rules in `#rules`; set up Rules Screening with the same text.
6. Onboarding: default channels → questions → Server Guide → Preview → Enable.
7. Turn off the old "random welcome message" in System Messages if Onboarding covers welcomes.
8. Test with a **second account**: join via invite, go through onboarding, try posting a fake scam phrase and a mass mention in a test channel, check `#automod-alerts`.
9. Write the raid runbook into `#mod-handbook`.

## What great looks like
- [ ] Onboarding takes under 60 seconds and ends with a member seeing 7–15 relevant channels.
- [ ] Every onboarding answer gives a role or channels; no question asks for personal data.
- [ ] Rules are ≤10 lines, posted in `#rules` and in Rules Screening, with a report path.
- [ ] Verification Medium; explicit filter all members; 2FA required for moderation.
- [ ] AutoMod: presets, spam, mention spam, profile names, scam keywords, invite regex — all alerting to a private channel.
- [ ] Raid runbook written and tested once with a staff drill.
- [ ] No core content in age-restricted channels; event speakers know Stage needs age-assured adults.
- [ ] `#automod-alerts` reviewed weekly; false positives added to allow-lists.

## Worked example 1: indie game launch week
A game's server expects 3,000 joins in launch week from a trailer.
- Onboarding Q1 "Platform?" (PC / Console / Mobile → platform roles + platform help forums), Q2 "Want playtest invites?" (post-join → `Playtest ping`), Q3 "Pings?" (Updates / Events).
- Verification **High** for launch week (10-minute wait filters drive-by spam), back to Medium after.
- AutoMod: scam list plus a keyword rule for "key giveaway", "free key", "steam gift"; mention spam limit 6 with raid protection; profile rule blocks names containing the studio name + "support".
- Result to watch in Insights: new-member retention after one week (Discord benchmark: aim for a 30%+ communicator share overall).

## Worked example 2: a free online course's study community
- Onboarding Q1 "Which module are you on?" (Module 1–6 → module roles + module help forums), Q2 "Experience level?" (Beginner / Intermediate / Advanced), Q3 post-join "Pings?" (New lesson released / Live study sessions).
- Server Guide to-dos: introduce yourself; post your first question in your module forum; check the resources page (course links, FAQ).
- Rules add: "No sharing answers to graded exercises" and "Credit others' work when you reuse it".
- AutoMod keyword rule 4 blocks paid "homework help" and essay-mill spam phrases; personal-data regex on in all public channels because many members are students.

## Common AI mistakes

AI assistants setting up a server often...

| Mistake | Why it hurts | Do this instead |
|---|---|---|
| Ask for age, country or real name in Onboarding | Personal data you don't need; teen-safety risk | Ask about interests and goals only |
| Build a reaction-role verification bot instead of Onboarding | Extra bot, extra permissions, worse mobile UX | Native Onboarding + Rules Screening |
| Copy 50 rules from a big server | Nobody reads them; mods can't enforce consistently | 6–10 enforceable lines |
| Use `*word*` wildcards for short words | Blocks innocent words (the "Scunthorpe problem") | Whole-word matching; allow-lists |
| Send AutoMod alerts to a public channel | Shows blocked slurs and scams to everyone | Private `#automod-alerts` |
| Leave verification at None "for growth" | First scam wave arrives within days of going public | Medium; High during events |
| Put the main chat in an age-restricted channel | Most accounts can't enter under 2026 defaults | Keep core channels unrestricted |
| Plan a Stage AMA with teen speakers | Only age-assured adults can speak on Stage | Voice channel or adult speakers |
| Turn on Highest verification permanently | Excludes members without phones | Use it only during attacks |

## FAQ

**Onboarding says I don't have enough default channels.** You need 7 defaults, 5 of them open for `@everyone` to send. Add `#introductions`, `#general`, `#off-topic`, a help forum and `#showcase`, or switch to Advanced mode so channels reachable via questions count.

**Can a bot edit Onboarding?** Yes — the API exposes onboarding (prompts, default channels, mode) to apps with Manage Server + Manage Roles. Native UI is easier for most servers.

**Do I still need a verification bot?** Rarely. Native verification levels, CAPTCHA during raids, Rules Screening and AutoMod cover most needs. Consider a bot only for special gates (e.g. linking a game account), and see the bots note.

**Can I see who skipped onboarding?** Insights has an onboarding/welcome section; bots can read member flags. Don't punish skipping.

## Pitfalls
| Pitfall | Fix |
|---|---|
| Role from an onboarding answer has permissions | Interest roles should have no permissions; access comes from channel overwrites |
| A question grants a channel `@everyone` already sees | No visible effect — remove or make the channel gated |
| Rules in `#rules` differ from Rules Screening text | Keep one source; update both together |
| AutoMod exempts "Member" role that everyone gets | Nothing is filtered; exempt only staff |
| Raid ended, but invites still paused | Put "un-pause" in the runbook with a time |
| Moderators without 2FA suddenly can't ban | Expected after enabling 2FA requirement — they must enable 2FA |

## Unverified / changes fast
- Onboarding setup permissions and "desktop only" — from Discord help-centre snippets (direct fetch blocked, 2026-12-02).
- Exact place of Rules Screening settings in the 2026 UI — **unverified**; search "rules" in Server Settings.
- Security action durations (24-hour maximum for DM pause) — third-party docs, **unverified**.
- Exempt roles/channels per AutoMod rule (20 each) — **unverified**.
- Teen-default rollout start (2026-09-22) — press report, **unverified**; Discord confirms "second half of 2026".
- Discord's newer post "Safer for Teens, Same Discord for Adults" says over 90% of users won't be asked to confirm age; credit cards were added as an age-confirmation option (search snippet, 2026-12-02).

## Real-world references
- Discord's "Community Onboarding Examples" help article (linked from Discord's developer community overview) — screenshots of real onboarding flows.
- Discord's anti-spam / raid / AutoMod safety update blog post — background on raid protection and security actions.
- Large game servers that use platform questions in onboarding (pattern shown in Discord's 2026 game-community case studies on discord.com/community).

## Sources
- Discord Developer Docs, Auto Moderation — docs.discord.com/developers/resources/auto-moderation (trigger types, per-server limits, keyword/regex/allow-list limits, actions, 4-week timeout, presets; checked 2026-12-02).
- Discord Developer Docs, Guild resource — docs.discord.com/developers/resources/guild (onboarding object and 7/5 constraint, modes, prompt types, verification levels, explicit filter levels, MFA level, welcome screen up to 5 channels; checked 2026-12-02).
- Discord Developer Docs, game-community guide (Safety Setup paths, Raid Protection and CAPTCHA, 2FA, AutoMod alerts; checked 2026-12-02).
- Discord, "Permissions on Discord" (permissions disabled without 2FA; checked 2026-12-02).
- Discord, "Keeping Your Server & Community Safe" (Developer Mode, timeout/kick/ban, report links dis.gd/report and dis.gd/support; checked 2026-12-02).
- Discord press release "Discord Launches Teen Default Experience Globally" (2026-02-09, updated 2026-02-24) and Discord Safety article "How Discord Is Building Safer Experiences for Teens" (checked 2026-12-02).
- Discord help-centre articles "Community Onboarding FAQ" (11074987197975), "Server Guide" (13497665141655), "Activity Alerts & Security Actions" (17439993574167), "AutoMod FAQ" (4421269296535) — seen as search snippets only; direct fetch returned HTTP 403 on 2026-12-02.

## Related
- [[Discord Server Setup - Channels, Categories, Roles and Permissions]]
- [[Running a Discord Community - Moderation, Events, Engagement and Growth]]
- [[Discord Server Blueprints - Product, Game, Creator and Learning Communities]]
- [[Discord Bots for Your Own Server - Which to Add and How to Set Them Up]]
- [[Setting Up a Discord Server with an AI Assistant]]
- [[Community and Moderation Psychology]]
- [[Designing for Children and Teens - Developmental Psychology]]
- [[First-Time User Experience]]
- [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]]
- [[Product & Process MOC]]
