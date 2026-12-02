---
created: 2026-12-02
updated: 2026-12-02
tags: [discord, community, blueprint, template]
source: claude-chat
cssclasses: [sec-product]
type: template
summary: "Five ready-to-copy Discord server layouts — app/software product, Roblox game, creator/YouTuber, open-source project and a free learning-resource (download, course or guide) community — each with categories, channels and topics, roles, permission notes, onboarding questions, rules additions and a welcome message."
use-when: ["starting a Discord server and wanting a proven layout to copy", "an AI assistant needs a concrete channel and role plan to build from", "restructuring a server for a product, game, creator, open-source or learning community", "writing channel topics, onboarding questions and welcome text quickly"]
stack: [discord, community]
level: beginner
verified: 2026-12-02
---

# Discord Server Blueprints - Product, Game, Creator and Learning Communities

> [!summary] TL;DR
> - Five blueprints below, each ready to build in about an hour: **A. App / software product**, **B. Roblox game**, **C. Creator / YouTuber**, **D. Open-source project**, **E. Free learning resource** (a free download, course, template pack or guide that gets updated).
> - All share the same spine: **START HERE → COMMUNITY → HELP (forums) → FEEDBACK (forums) → EVENTS → STAFF**. Interest categories appear only when a member picks them in Onboarding.
> - Every blueprint meets Discord's Onboarding rule (**7+ default channels, 5+ where `@everyone` can send**) without padding.
> - Copy the base rules from [[Discord Onboarding, Rules, AutoMod and Safety Settings]] and add the blueprint's extra lines.
> - Start with the **Day-1** channels only; the **Later** column says when to add the rest.

## Use this note when
- You know what kind of community you are building and want a layout instead of a blank page.
- An AI assistant is about to build a server and needs a spec to follow (pair with [[Setting Up a Discord Server with an AI Assistant]]).

How the blueprints were made: they follow Discord's own 2026 game-community guide (read-only rules and announcements, forums for feedback and bugs, private dev/admin channels, small start), the forum/tag limits in Discord's API docs (20 tags per forum), and patterns from [[Building a Roblox Community - Groups, Discord and Update Cadence]] and [[Community and Moderation Psychology]].

---

## Shared conventions (apply to every blueprint)

| Convention | Setting |
|---|---|
| Read-only | `@everyone`: Send Messages ✗, Create Threads ✗, Add Reactions ✓ |
| Private | `@everyone`: View Channel ✗; allowed roles: View ✓ |
| Forum defaults | Require tags ✓; default sort "Latest activity"; post guidelines filled; default reaction 👍 on feedback |
| Staff category | `#staff-chat`, `#mod-log`, `#automod-alerts`, `#discord-updates`, `staff-voice`; private to Moderator/Admin/Team |
| Roles with no permissions | Interest roles and ping roles; they only unlock channels or receive mentions |
| Ping roles | "Allow anyone to @mention" off; only staff mention them |
| Default notifications | Only @mentions |
| Safety | Verification Medium, explicit filter all members, 2FA for moderation, AutoMod starter set |

Base permission matrix: see section 7 of [[Discord Server Setup - Channels, Categories, Roles and Permissions]].

---

## A. App / software product

For a desktop app, mobile app, SaaS, browser extension or CLI with users who need help and want to shape the roadmap.

### Channels
| Category | Channel (type) | Topic (copy-paste) | Day 1? |
|---|---|---|---|
| START HERE | `#rules` (text, read-only) | Read before posting. Breaking rules leads to removal. | ✓ |
| | `#announcements` (announcement) | Releases, outages and important news. Follow to get it in your server. | ✓ |
| | `#faq` (text, read-only → Server Guide resource) | Answers to the most common questions. Check here first. | ✓ |
| | `#status` (announcement) | Incidents and maintenance. | Later (when you have uptime to report) |
| COMMUNITY | `#general` (text) | Chat about {Product} and what you use it for. | ✓ |
| | `#introductions` (text) | Say hi: what you do and how you use {Product}. | ✓ |
| | `#show-your-setup` (media) | Screenshots of your workflows, setups and results. | ✓ |
| | `#off-topic` (text) | Anything else, within the rules. | Later (when `#general` is busy) |
| HELP | `#help` (forum) | One post per question. Include version, OS and what you tried. Mark Solved. | ✓ |
| | `#integrations-help` (forum) | API, plugins and integrations. | Later |
| FEEDBACK | `#feature-requests` (forum) | One idea per post. Search first, then 👍 instead of duplicating. | ✓ |
| | `#bug-reports` (forum) | Steps, expected vs actual, version, OS, screenshot/log. | ✓ |
| | `#beta` (text, private to Beta role) | Early builds and test missions. Don't share outside. | Later (first beta) |
| EVENTS | `office-hours` (voice) | Monthly Q&A with the team. | ✓ |
| STAFF | standard set | | ✓ |

Forum tags:
- `#help`: `Install`, `Account/Billing`, `Sync`, `Performance`, `How-to`, `Solved`, `Needs info`.
- `#feature-requests`: `Idea`, `Under review`, `Planned`, `Shipped`, `Won't do`, `Duplicate`.
- `#bug-reports`: `Needs repro`, `Confirmed`, `Fixed in next release`, `Fixed`, `Not a bug`, platform tags `Windows`, `macOS`, `Linux`, `iOS`, `Android`, `Web`.

### Roles
`Admin`, `Moderator`, `{Product} Team`, `Helper`, `Beta Tester`, `Pro user` (optional, via Linked Roles or manual), ping roles `Release notes`, `Status alerts`.

### Onboarding
```text
Q1 (pre-join, multi): What brings you here?  Getting help → #help | Feature ideas → #feature-requests | Reporting a bug → #bug-reports | Chatting with other users → #general, #show-your-setup
Q2 (pre-join, multi): Which platform do you use?  Windows | macOS | Linux | iOS | Android | Web   (roles used for tagging and targeted pings; no permissions)
Q3 (post-join, multi): Pings?  Release notes | Status alerts | Beta invitations (→ Beta interest role; staff grant Beta Tester)
```
Default channels: rules, announcements, faq, general, introductions, show-your-setup, help, feature-requests, bug-reports, office-hours (≥5 sendable ✓).

### Rules additions
```text
- Never post licence keys, account emails, invoices or logs containing personal data. Staff will never ask for your password.
- Billing and account problems go to {support email / ticket}, not public channels.
- Don't share beta builds or screenshots marked confidential.
```

### Welcome message
```text
Welcome to the {Product} community!
• Stuck? Post in #help (one question per post, add a tag).
• Found a bug? #bug-reports with steps to reproduce.
• Got an idea? #feature-requests — upvote others with 👍.
Release notes land in #announcements. The team hosts office hours monthly — see Events at the top.
```

---

## B. Roblox game

Players are mostly 13–17 (Roblox audience; Discord's minimum is 13 in most countries). Follow Roblox's rule that you **can't link Discord inside the experience** — use the game page Social Links (age-checked 13+). See [[Building a Roblox Community - Groups, Discord and Update Cadence]].

### Channels
| Category | Channel (type) | Topic | Day 1? |
|---|---|---|---|
| START HERE | `#rules` (read-only) | Rules for this server. Roblox and Discord rules apply too. | ✓ |
| | `#announcements` (announcement) | Updates, events and maintenance. | ✓ |
| | `#update-log` (announcement) | Full patch notes for every update. | ✓ |
| | `#codes` (read-only) | Active codes. Codes are posted only here and in-game. | ✓ |
| COMMUNITY | `#general` | Chat about {Game}. | ✓ |
| | `#screenshots-and-clips` (media) | Your best moments. No exploits. | ✓ |
| | `#trading` (forum, tags Offering / Looking for / Done) | Trade posts only. Never trade outside Roblox's trade system. | Later (if the game has trading) |
| | `#off-topic` | Non-game chat. | Later |
| HELP | `#game-help` (forum) | Stuck or confused? One question per post. | ✓ |
| FEEDBACK | `#suggestions` (forum) | Ideas for the game. Upvote with 👍. | ✓ |
| | `#bug-reports` (forum) | Device, what happened, server time, screenshot/video. | ✓ |
| | `#exploit-reports` (forum, posts visible to staff only? see note) | Report cheaters with video. | Later |
| EVENTS | `game-night` (voice) | Play with the devs and community. | ✓ |
| TESTERS | `#tester-chat`, `#test-bugs` (private to Tester) | Private test builds. No leaks. | Later |
| STAFF | standard set + `#dev-chat` | | ✓ |

Note on exploit reports: forums can't hide one member's post from others. For private reports use a **ticket bot** (see the bots note) so exploit methods aren't spread.

Forum tags: `#suggestions` — `Gameplay`, `Items`, `Map`, `UI`, `Event`, `Under review`, `Added`, `Not planned`. `#bug-reports` — `PC`, `Mobile`, `Console`, `Tablet`, `Needs video`, `Confirmed`, `Fixed`.

### Roles
`Admin`, `Moderator`, `Developer`, `Tester`, `Content Creator` (YouTubers/TikTokers who make videos about the game), `Group Member` (optional, via a bot that checks the Roblox Community), ping roles `Update ping`, `Event ping`, `Code ping`.

### Onboarding
```text
Q1 (pre-join, single): What device do you play on?  PC | Mobile | Tablet | Console
Q2 (pre-join, multi): What are you here for?  Updates & codes → #update-log, #codes | Help → #game-help | Ideas & bugs → #suggestions, #bug-reports | Trading → #trading
Q3 (post-join, multi): Pings?  Updates | Events | New codes
```

### Rules additions
```text
- No scams, "free Robux", account selling or trading outside Roblox's official trade system.
- No exploiting, cheat links or leaked builds. Report exploiters in {ticket} with video.
- Never share your Roblox password, cookie (.ROBLOSECURITY) or 2-step codes. Staff will never ask.
- Keep everything suitable for 13-year-olds.
```

### Welcome message
```text
Welcome to the official {Game} Discord! 🎮
• Codes: #codes (only official ones — anything else is a scam).
• Update notes: #update-log.
• Bug? #bug-reports with your device and a clip.
Never give anyone your password or "cookie" — staff will never ask.
```

---

## C. Creator / YouTuber / streamer

Fans want to hang out with each other and occasionally with the creator. The creator has little time; the server must run without them.

### Channels
| Category | Channel (type) | Topic | Day 1? |
|---|---|---|---|
| START HERE | `#rules` (read-only) | Rules. Be kind; this is a fan space. | ✓ |
| | `#announcements` (announcement) | New videos, streams and news. | ✓ |
| | `#new-uploads` (announcement, feed bot) | Auto-posted when a new video/stream goes live. | ✓ |
| COMMUNITY | `#general` | Talk with other fans. | ✓ |
| | `#introductions` | Say hi. | ✓ |
| | `#video-discussion` (forum, one post per video) | Discuss each video in its own post. | ✓ |
| | `#fan-art` (media) | Your art and edits. Credit sources; no AI art passed off as hand-made. | ✓ |
| | `#memes` (media) | Keep it within the rules. | Later |
| | `#suggestions` (forum) | Video ideas and series requests. | ✓ |
| EVENTS | `watch-party` (voice), `Stage` (creator Q&A) | Premieres, Q&As. | ✓ |
| SUPPORTERS | `#supporters-lounge`, `#behind-the-scenes` (private to Supporter/Member roles) | For channel members/subscribers. | Later (if paid tier) |
| STAFF | standard set | | ✓ |

### Roles
`Creator`, `Admin`, `Moderator`, `Editor/Team`, `Supporter` (via YouTube/Twitch/Patreon integration or Server Subscriptions — **check what's available in your country**), `Artist` (awarded), ping roles `Uploads`, `Live`, `Events`.

### Onboarding
```text
Q1 (pre-join, multi): What do you enjoy most?  {Series 1} | {Series 2} | Streams | Shorts   (roles; unlock per-series forum tags or channels if large)
Q2 (pre-join, multi): What will you do here?  Chat → #general | Share art → #fan-art | Suggest videos → #suggestions
Q3 (post-join, multi): Notify me about  New uploads | Going live | Events
```

### Rules additions
```text
- Don't DM the creator or team; use #suggestions or {business email} for business.
- No doxxing or sharing anyone's location, school or personal accounts (including the creator's).
- Credit artists; reposting others' art without credit is removed.
```

### Welcome message
```text
Hey, welcome in! 👋 This is the {Creator} community.
• New videos auto-post in #new-uploads.
• Talk about each video in #video-discussion.
• Share your art in #fan-art.
Pick your pings in Channels & Roles so you only hear about what you care about.
```

---

## D. Open-source project

Contributors and users; GitHub is the source of truth. Discord is for quick help, coordination and community.

### Channels
| Category | Channel (type) | Topic | Day 1? |
|---|---|---|---|
| START HERE | `#rules` (read-only; include Code of Conduct link) | Our Code of Conduct applies here: {link}. | ✓ |
| | `#announcements` (announcement) | Releases and project news. | ✓ |
| | `#releases` (announcement, GitHub/RSS feed) | Auto-posted release notes. | ✓ |
| | `#links` (read-only resource page) | Repo, docs, issue tracker, contributing guide. | ✓ |
| COMMUNITY | `#general` | General project chat. | ✓ |
| | `#showcase` (forum) | Projects built with {Project}. | ✓ |
| HELP | `#help` (forum) | Usage questions. Bugs → GitHub issues. Include version and a minimal example. | ✓ |
| CONTRIBUTE | `#contributing` | Getting started, good first issues, PR help. | ✓ |
| | `#dev` | Design discussions; decisions go to GitHub. | ✓ |
| | `#rfc` (forum) | Larger proposals before an RFC/issue. | Later |
| | `#i18n` / `#docs` | Translation and documentation work. | Later |
| EVENTS | `community-call` (voice/stage) | Monthly community call; notes posted after. | Later |
| STAFF | `#maintainers` (private), `#security` (private — and point reporters to GitHub private vulnerability reporting) | | ✓ |

Forum tags: `#help` — `Install`, `Config`, `API`, `Plugin`, `Solved`, `Moved to GitHub`.

### Roles
`Maintainer`, `Core Contributor`, `Contributor` (via Linked Roles with GitHub connection, or a bot that checks merged PRs), `Moderator`, `Helper`, `Sponsor` (optional), ping roles `Releases`, `Community call`.

### Onboarding
```text
Q1 (pre-join, multi): How do you use {Project}?  Using it → #help, #showcase | Contributing code → #contributing, #dev | Docs/translation → #docs, #i18n
Q2 (pre-join, multi): Which area?  Core | CLI | Plugins | Docs (roles used for pings by area)
Q3 (post-join, multi): Pings?  Releases | Community calls | Good first issues
```

### Rules additions
```text
- The Code of Conduct applies: {link}. Report violations to {conduct email} or moderators.
- Security issues: never post them publicly. Use {GitHub private vulnerability reporting link} or {security email}.
- Decisions are recorded on GitHub; Discord chat isn't a spec.
```

### Welcome message
```text
Welcome to {Project}! 
• Using it? Ask in #help (bugs → GitHub issues).
• Want to contribute? Start in #contributing — "good first issue" labels are a good start.
• Releases auto-post in #releases.
Our Code of Conduct applies everywhere: {link}.
```

---

## E. Free learning-resource community (download, course, template pack or guide)

For a free resource people download or follow — a course, a template or notes pack, a guide, a toolkit — that gets **new versions**. Members come to learn, ask topic-specific questions, report mistakes in the resource and show what they built with it.

### Channels
| Category | Channel (type) | Topic | Day 1? |
|---|---|---|---|
| START HERE | `#rules` (read-only) | Rules for learning together. | ✓ |
| | `#announcements` (announcement) | New versions, big changes and events. Follow it. | ✓ |
| | `#changelog` (announcement) | Every version's changes, with a link to the full changelog. | ✓ |
| | `#get-the-resource` (read-only → Server Guide resource page) | Official download link, install/setup steps, system requirements, licence summary. Only trust links posted here. | ✓ |
| | `#faq` (read-only → resource page) | Common questions about setup and use. | ✓ |
| COMMUNITY | `#general` | Chat about learning and building. | ✓ |
| | `#introductions` | What are you learning or building? | ✓ |
| | `#wins` (text) | Finished a module or shipped something? Share it. | Later |
| HELP | `#help-{topic-1}` (forum) | Questions about {topic 1}. One post per question; say which version you have. | ✓ |
| | `#help-{topic-2}` (forum) | Questions about {topic 2}. | ✓ |
| | `#help-{topic-3}` … (forum) | One forum per major topic — start with 3–4, split later. | Later |
| | `#setup-help` (forum) | Problems downloading, installing or opening the resource. | ✓ |
| SHOWCASE | `#showcase` (forum or media) | What you made with the resource. Say what feedback you want. | ✓ |
| FEEDBACK | `#resource-feedback` (forum) | Mistakes, missing topics, ideas and outdated info in the resource itself. | ✓ |
| | `#site-or-tool-bugs` (forum) | Bugs in any tool, plugin or site that ships with the resource. | Later |
| RESOURCES | `#community-resources` (forum) | Links, tutorials and tools members recommend — one per post with why it's good. | Later |
| EVENTS | `study-room` (voice) | Co-working and study sessions. | ✓ |
| | `Stage` | Release walkthroughs and Q&As. | Later |
| STAFF | standard set + `#feedback-triage` | | ✓ |

### `#resource-feedback` forum setup (the heart of this blueprint)
| Setting | Value |
|---|---|
| Tags (require 1+) | `Mistake`, `Missing topic`, `Idea`, `Outdated`, then status tags `Confirmed`, `Fixed in next version`, `Fixed`, `Won't change` |
| Post guidelines | `Title: the page/lesson/section name + a few words. Body: what's wrong or missing, what it should say, and a source link if you have one. One issue per post.` |
| Default reaction | 👍 ("me too") |
| Sort | Latest activity |
| Closing | When fixed: set `Fixed`, reply "Fixed in v{x.y} — see #changelog", lock after 7 days |

If the resource itself has a "report a problem" or "suggest a fix" button, make the button copy the section name and open this forum's link; the post title convention above then matches what the button copies.

### Update / announcement flow per version
1. Publish the new version and its changelog (see [[Versioning, Changelogs and Release Notes]]).
2. Post in `#changelog`: version, date, 3–6 highlights, "fixed thanks to" credits for feedback posters (with their consent), link to the full changelog.
3. Crosspost to `#announcements` (Publish button so following servers receive it) with ping `Update ping` only for minor/major versions.
4. Update `#get-the-resource` (link + version + checksum if a download).
5. Re-tag the fixed `#resource-feedback` posts `Fixed` and reply with the version.
6. Optional: a 20-minute Stage or voice walkthrough of what's new within a week.

### Roles
`Admin`, `Moderator`, `Maintainer` (people who edit the resource), `Helper` (per topic optional), `Contributor` (feedback accepted into a release), interest roles per topic (`{Topic 1}`, `{Topic 2}`, …), level roles `Beginner` / `Intermediate` / `Advanced` (self-chosen, no permissions), ping roles `Update ping`, `Events ping`.

### Onboarding
```text
Q1 (pre-join, multi): What do you want to learn or build?   {Topic 1} → #help-{topic-1} | {Topic 2} → #help-{topic-2} | {Topic 3} → #help-{topic-3} | Not sure yet → #general
Q2 (pre-join, single): How experienced are you?   Beginner | Intermediate | Advanced
Q3 (pre-join, multi): What will you do here?   Ask questions → #setup-help | Share what I made → #showcase | Improve the resource → #resource-feedback
Q4 (post-join, multi): Pings?   New versions | Study sessions and events
```
Default channels: rules, announcements, changelog, general, introductions, setup-help, showcase, resource-feedback, study-room (≥5 sendable ✓). Resource pages in the Server Guide: `#get-the-resource`, `#faq`.

### Rules additions
```text
- Only download the resource from the link in #get-the-resource. Report re-uploads or modified copies.
- Follow the resource's licence when you share or reuse it (summary in #get-the-resource).
- Ask in the help forum for your topic; say which version you have.
- Don't post paid "done-for-you" services or homework-for-hire.
- Feedback about the resource goes in #resource-feedback, one issue per post.
```

### Welcome message
```text
Welcome! 🎓 This server is for people using {Resource} to learn and build.
1. Get the latest version from #get-the-resource (the only official link).
2. Stuck? Ask in the help forum for your topic — one question per post.
3. Spotted a mistake or missing topic? Post it in #resource-feedback.
New versions are announced in #changelog. Share what you make in #showcase!
```

---

## Blueprint comparison

| | A. Product | B. Roblox game | C. Creator | D. Open source | E. Learning resource |
|---|---|---|---|---|---|
| Main job | Support + roadmap | Updates + players | Fans together | Help + contributors | Learning + resource quality |
| Key forum | `#help` | `#bug-reports` | `#video-discussion` | `#help` | `#resource-feedback` + topic help |
| Feed | Release notes | Update log | New uploads | GitHub releases | Changelog |
| Gate by onboarding | Platform | Device | Series | Area | Topic + level |
| Typical age | Adults + teens | Mostly teens | Mixed | Mostly adults | Mixed, many students |
| Special risk | Personal data in logs | Scams, exploit spreading | Doxxing, parasocial DMs | Security reports in public | Fake download links |

## What great looks like
- [ ] Day-1 channel count 10–16; every channel has the topic from the blueprint.
- [ ] Onboarding meets 7/5 defaults with real channels, not filler.
- [ ] Each blueprint's special risk has a rule and an AutoMod or permission answer.
- [ ] Feedback forums have status tags and someone owns triage weekly.
- [ ] Feed channel posts automatically; humans add context in announcements.
- [ ] "Later" channels are added only when the trigger happens, and announced.

## Worked example 1: blueprint A for a password-manager browser extension
- Product category = security, so rules add "never paste vault exports, master passwords or recovery codes"; AutoMod keyword rule blocks common secret patterns (long base64 strings, `-----BEGIN`), and `#help` post guidelines say "redact before posting".
- Platform question uses browsers (Chrome, Firefox, Edge, Safari) instead of OS.
- `#status` added on day 1 because sync outages matter to users.

## Worked example 2: blueprint E for a free 8-week data-science course
- Topics: Python basics, pandas, visualisation, machine learning → four help forums; Q1 maps to them.
- Q2 experience level helps helpers answer at the right depth.
- `#resource-feedback` tags as above; a weekly 30-minute triage by the maintainer; fixes ship in a fortnightly version with a `#changelog` post crediting contributors.
- Study room voice runs Tuesdays and Saturdays; attendance tracked in Insights' voice section.
- After 6 weeks the visualisation forum had 4 posts — merged into pandas help ("Data handling and charts").

## Common AI mistakes

AI assistants setting up a server often...

| Mistake | Why it hurts | Do this instead |
|---|---|---|
| Build every "Later" channel on day one | Empty channels; dead feel | Day-1 only; add on trigger |
| Copy the Roblox blueprint for adults' SaaS (or vice versa) | Wrong risks and tone | Pick by audience and main job |
| Use one `#feedback` text channel for everything | Mistakes, ideas and bugs mixed and lost | Forum with type + status tags |
| Put download links in many places | Old links survive; fake links blend in | One official link channel |
| Mention a specific vault, brand or product in a generic template | Templates should be reusable | Placeholders like `{Resource}` |
| Forget teen audience rules for game servers | Safety and platform-policy problems | Teen-safe rules; no in-game Discord links on Roblox |

## FAQ
**Can I mix two blueprints?** Yes — e.g. a creator who also ships a product: use C plus A's HELP and FEEDBACK categories.

**Should help be one forum or many?** One until it gets more than ~20 posts a week or topics need different helpers; then split by topic.

**Do I need a separate `#changelog` and `#announcements`?** For frequently updated resources yes: changelog for every version, announcements for things everyone should see.

## Pitfalls
| Pitfall | Fix |
|---|---|
| Forum tags hit the 20 limit | Split type tags and status tags across two forums, or drop rare tags |
| Feed bot posts flood announcements | Separate feed channel; humans crosspost highlights |
| Interest categories hidden and nobody finds them | Mention "Channels & Roles" in the welcome message and to-dos |

## Unverified / changes fast
- Integrations for paid supporter roles (YouTube memberships, Twitch subs, Patreon) and Server Subscriptions availability vary by country and change — **unverified** for 2026.
- Roblox Social Links age gate (13+ age-checked, since 2026-02-23) comes from the Roblox community note; re-check before launch.

## Real-world references
- Discord's 2026 game-community guide (channel spine and permissions used in all five blueprints).
- Open-source communities that run Discord help forums with "solved" tags and GitHub-linked roles.

## Sources
- Discord Developer Docs, "How do I create a community for my game?" (checked 2026-12-02).
- Discord Developer Docs, Channel resource (forum tag limits; checked 2026-12-02).
- Discord Developer Docs, Guild resource (onboarding 7/5 constraint; checked 2026-12-02).
- Discord change log (role-granting invites, 2026-01-13; checked 2026-12-02).

## Related
- [[Discord Server Setup - Channels, Categories, Roles and Permissions]]
- [[Discord Onboarding, Rules, AutoMod and Safety Settings]]
- [[Running a Discord Community - Moderation, Events, Engagement and Growth]]
- [[Discord Bots for Your Own Server - Which to Add and How to Set Them Up]]
- [[Setting Up a Discord Server with an AI Assistant]]
- [[Building a Roblox Community - Groups, Discord and Update Cadence]]
- [[Documentation for Solo Products]]
- [[Versioning, Changelogs and Release Notes]]
- [[Open Source, Closed Source and Licences]]
- [[Product & Process MOC]]
