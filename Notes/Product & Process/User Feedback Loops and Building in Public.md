---
created: 2026-11-27
updated: 2026-12-02
verified: 2026-11-27
tags: [software, process, feedback]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How a solo dev collects, logs, reads and answers user feedback after launch: channels and voting boards (Canny, Fider, GitHub, Discord), in-app feedback, post-launch interview script, survey templates (day-7, uninstall, PMF, NPS), a feedback log, closing the loop, handling negative feedback and a sustainable build-in-public routine."
use-when: ["setting up feedback channels for a released app or game", "writing a user survey or uninstall survey", "interviewing existing users", "turning a pile of requests into themes", "building in public without losing build time"]
level: beginner
---

# User Feedback Loops and Building in Public

> [!summary] TL;DR
> - The loop is **collect → log → group → decide → build → tell them**. Most solo devs skip log, group and tell; "tell them" is what keeps people reporting.
> - **One primary channel + an in-app feedback button** (pre-filled with version and OS). More channels = more places to check.
> - **Requests are solutions; look for the problem.** Count people, not messages; weigh paying users and churn reasons higher.
> - Use short, specific **surveys** (day-7, uninstall, PMF, NPS) and a few **post-launch interviews** using Mom Test rules.
> - **Build in public** on a fixed small budget (e.g. one post a week, 30 minutes), aimed at your *users*, not other devs.

## Use this note when
- Your app or game has users (even five) and feedback is starting to arrive.
- You want to set up Discord, a voting board or an in-app feedback form.
- You want to share progress publicly without it eating your build time.

Read something else if: pre-launch waitlists and devlogs → [[Building an Audience Before Launch]]; support tickets and refunds → [[Customer Support and Refunds Playbook]]; usage metrics → [[Product Metrics for Solo Builders]] and [[Analytics and Metrics for a Paid Desktop App]]; pre-build interviews → [[Validating App Ideas]]; app-store review patterns → [[App User Preferences and Reviews]].

## The loop

```
 Collect ──► Log ──► Group ──► Decide ──► Build ──► Tell them
    ▲                                                 │
    └───────── users trust that feedback matters ◄────┘
```

Most solo devs collect and build, but skip **Log**, **Group** and **Tell them**. The last step is what makes people keep reporting.

## 1. Collection channels

| Channel | Best for | Cost | Watch out |
|---|---|---|---|
| **In-app feedback button** (opens a form or email with version + OS pre-filled) | Bugs, quick ideas | Low | Make it one click; include diagnostics with consent |
| **Email** | Paying customers, private issues | Low | Hard to share publicly |
| **Discord server** | Games, community tools, fast chat | Medium (moderation, time sink) | Ideas get lost in scroll — use a forum channel and pin rules |
| **GitHub Issues / Discussions** | Open-source and dev audiences | Low | Non-technical users won't sign up |
| **Feature-voting board** (Canny, Fider, etc.) | Ranking requests | Low–medium | Votes ≠ revenue; loud minorities |
| **Public roadmap** | Showing direction, reducing "when is X coming?" | Low | Don't promise dates |
| **Short surveys** (after day 7, after an update) | Specific questions | Low | Ask about past behaviour, not wishes ([[Validating App Ideas]]) |
| **Store reviews** | Public signal, ASO | Low | Reply politely; don't argue ([[App Store Optimisation]]) |

Pick **one primary** channel plus the in-app button.

### Feature voting options

| Tool | Model | Notes (2026-11) |
|---|---|---|
| **Fider** | Open source, self-hostable | Statuses and tags; self-hosting needs Postgres |
| **Canny** | Hosted | Third-party 2026 summaries describe a free tier limited to about **25 tracked users**, paid plans from about **$19/month** with "Powered by Canny" on lower tiers (**unverified** — check canny.io/pricing) |
| **GitHub Discussions** with reactions | Free | If your audience is on GitHub |
| **Discord forum channel** sorted by reactions | Free | Rough but fine for games |
| **A Tally/Google Form + Obsidian log** | Free | Fine below ~100 requests |

### In-app feedback button (what to pre-fill)

```text
Subject: [<App> <version>] Feedback
---
App version: 0.3.1 (build 412)
OS: Windows 11 23H2 x64
Hardware: <device / driver>   ← only if relevant, with consent
Log attached: yes/no (user ticks)
---
What were you trying to do?
What happened?
```

Never attach logs or diagnostics without the user seeing what's included ([[GDPR and Data Protection for Small Apps]]).

### Discord setup for a small product
- Channels: `#announcements` (read-only), `#help` (forum), `#bugs` (forum, template pinned), `#ideas` (forum, react to vote), `#showcase`, `#general`.
- Pin the bug template ([[Solo Planning and Task Management]]) and a "how I decide" post.
- Set office hours ("I reply Tue and Sun") to avoid being on call. Moderation and safety: [[Roblox Audience and Virality]] covers younger audiences for Roblox games.

## 2. The feedback log (in your notes)

One note per product: `Feedback — <product>`.

```markdown
| Date | Who (handle/segment) | Channel | Raw quote (short) | Type | Theme | Status |
|---|---|---|---|---|---|---|
| 2026-11-27 | paid user | Discord | "import fails with Arena export" | bug | import | fixed 0.3.1 |
| 2026-11-27 | free user | in-app | "wish there was dark mode" | request | theming | backlog |
```

Weekly (during [[Weekly and Monthly Review Template|the review]]):
1. Tag each new row with a **theme**.
2. Count themes; weigh **paying users and churn reasons** higher than free-user wishes.
3. Promote top themes to the backlog and score them with [[Prioritisation Frameworks]].

Types: `bug`, `request`, `confusion` (UX/docs problem), `praise`, `churn` (why they left), `price`.

## 3. How to read feedback
- **Requests are solutions; look for the problem.** "Add a CSV export" might mean "I need to share my deck with a friend".
- **Ask "what were you trying to do?"** before saying yes or no.
- **Count people, not messages.** One person posting five times is one vote.
- **Silence is data.** If nobody mentions a feature, it may not matter — or nobody found it (check analytics).
- **Confusion is a bug.** Three people asking how to do something = onboarding or docs fix ([[Documentation for Solo Products]]).
- **Say no kindly and publicly:** a "Not planned" status with a one-line reason saves repeat requests.

## 4. Post-launch interviews (20 minutes)

Same Mom Test rules as before building: their life, past specifics, listen ([[Validating App Ideas]]). Interview 3–5 users a quarter, mixing happy users, new users and people who stopped.

```markdown
## User interview — <handle> — <date> — segment: paid / free / churned
1. How did you first hear about <app>? What were you trying to fix?
2. Walk me through the last time you used it.
3. What do you use alongside it? What do you still do by hand?
4. What almost stopped you from starting / paying?
5. If <app> disappeared tomorrow, what would you do instead?
6. What's the most annoying thing about it?
7. Who else do you know who should try it?
Facts:
Problems (with frequency):
Quotes worth keeping:
Follow-up promised:
```

## 5. Survey templates

Keep every survey under 2 minutes. One open question beats ten ratings.

**Day-7 survey (shown once, in-app or by email):**

```text
1. What did you hope <app> would do for you? (open)
2. Has it done that so far?  Yes / Partly / No
3. What's the one thing that would make it more useful? (open)
4. May I contact you about your answer?  Yes (email) / No
```

**Uninstall / cancel survey (one question + optional text):**

```text
Sorry to see you go. What's the main reason?
( ) It didn't do what I needed   ( ) Too hard to set up   ( ) Bugs / crashes
( ) Too expensive                ( ) I found something else: ____
( ) I only needed it once        ( ) Other: ____
Anything else? (optional)
```

**Product-market-fit survey (Sean Ellis):**

```text
How would you feel if you could no longer use <app>?
( ) Very disappointed  ( ) Somewhat disappointed  ( ) Not disappointed  ( ) I no longer use it
What's the main benefit you get from <app>?
What type of person would benefit most from <app>?
How could we improve <app> for you?
```
Ellis's commonly cited benchmark is **40%+ "very disappointed"**; needs dozens of active users to mean much ([[Product Metrics for Solo Builders]]).

**NPS question (Bain):** "How likely are you to recommend <app> to a friend? 0–10", then "What's the main reason for your score?". NPS = % promoters (9–10) − % detractors (0–6). The follow-up text is more useful than the number for a small app.

## 6. Close the loop
- Reply within a few days, even if it's "logged, thanks".
- When you ship something someone asked for, **tell them directly** and thank them in the release notes ([[Versioning, Changelogs and Release Notes]]).
- Mark voting-board items "Shipped" and link the release.
- Post a monthly "You asked, we shipped" round-up.

**Reply templates:**

```text
Logged — thanks! I've added it under "<theme>". Quick question so I get it
right: what were you trying to do when you hit this?
```

```text
Shipped in 0.4 🎉 — you asked for <thing> on <date>. Thanks for the idea.
Let me know if it works the way you hoped.
```

## 7. Handling negative feedback
- Wait an hour before replying to anything that stings.
- Thank, restate the problem, say what happens next. Never argue in public.
- Separate tone from content: an angry bug report is still a bug report.
- For store reviews, reply with the fix version once it ships; many stores let users update their rating.
- Abuse is not feedback: mute, ban, move on.

## 8. Public roadmap

Three columns, **no dates** (full planning in [[Roadmaps and Release Planning]]):

```markdown
## Now (building)
- Deck import from more formats
## Next (planned)
- Stats dashboard
## Later (ideas, may change)
- Cloud sync
## Not planned (and why)
- Trading marketplace — out of scope for a solo project
```

## 9. Building in public

Sharing progress publicly (devlogs, screenshots, numbers) as you build. Done well, it gives you accountability, early testers, and a launch audience. Done badly, it eats your build time.

**What to share (rotate):**
- A GIF of something that works now (the single best format for games and UI).
- A decision and why ("cutting cloud sync from v1 — here's the reasoning").
- A problem you're stuck on — people love to help.
- Real numbers (sign-ups, sales, hours) if you're comfortable.
- A lesson learned or a mistake.
- A before/after of a UI change ([[UI Design MOC]]).

**Sustainable cadence for limited hours:**
- **One post per week** after the weekly review, reusing what you wrote there. Batch-write; don't live-tweet.
- One home base (a devlog page, newsletter, or itch.io devlog) + 1 platform where your *users* are (a subreddit, Discord, X/Bluesky, TikTok for games). Developer audiences rarely buy consumer apps.
- Time-box it: e.g. 30 minutes a week. If it runs over, post less.

**Watch-outs:**
- Building in public can feel like progress without shipping. The post is about the work, not instead of it.
- Don't share security details, customer data, or anything you'd regret if a competitor read it.
- Validation from other devs ("cool!") isn't market validation.
- Burnout risk: public metrics can hurt on bad weeks. You can pause ([[Focus, Time and Burnout for Part-Time Devs]]).
- Check each community's self-promotion rules before posting.

**Weekly post template:**

```markdown
Week <n> of <project>:
✅ shipped: <one thing, with GIF>
🤔 decided: <one decision + why>
🧱 stuck on: <one problem — ideas welcome>
👉 next week: <one goal>
<link to waitlist / download / feedback>
```

## 10. Feedback from Roblox players

Roblox audiences are young, mostly on phones, and won't fill in forms. Feedback works differently:

| Source | How | Notes |
|---|---|---|
| **Behaviour** | Funnel events, retention, where players quit ([[Analytics, Live Ops and Events]]) | Your most honest feedback |
| **In-game feedback button** | A small UI that sends a category + short text to a server-side log (rate-limited, filtered with `TextService` before storing or showing) | Never show raw player text to others unfiltered |
| **Community group / Discord** | Announcements, polls, bug-report forum | Roblox restricts off-platform links and social features by age; check current rules before linking Discord in-game (**unverified** for late 2026; see [[Monetisation Policy, Safety and Age Rules]]) |
| **Comments under YouTube/TikTok clips** | What players find fun or unfair | Good for balance and trend ideas |
| **Playtests with friends** | Watch silently, note confusion | Best for the first 5 minutes |

Safety: don't collect personal data from players, don't DM minors, and moderate any community space ([[Community and Moderation Psychology]], [[Admin, Moderation and Reporting Tools]]).

## 11. Grouping themes with an AI assistant

Paste the month's log rows (no emails or personal data) and ask for themes; then check the counts yourself.

```text
Here are this month's feedback rows (date, segment, channel, paraphrase, type).
Group them into themes. For each theme give: number of DISTINCT people,
how many are paying, example paraphrases (max 2), and the underlying problem
(not the requested solution). List "confusion" items separately as possible
docs/onboarding fixes. Don't merge themes that have different underlying problems.
```

Typical mistake to correct: the AI merges "thread moderation" and "raid threshold" into "moderation issues" — different problems, different fixes. Keep themes narrow.

## 12. Replying to store reviews

| Review | Reply template |
|---|---|
| Bug, angry | "Sorry — that's on me. It's fixed in 1.0.1 (out today). If it still happens, Help → Send feedback reaches me directly." |
| Missing feature | "Thanks! Thread moderation is in beta now and lands in 1.1. I'll reply here when it's out." |
| Misunderstanding | "ModMate can only act on members whose roles sit below its own — Server Settings → Roles, drag ModMate up. This guide shows it: <link>." |
| Praise | "Thank you — glad it helps. If you have a minute, tell me what kind of server you run." |
| Refund demand in review | "Sorry it didn't work out — email support@… and I'll refund you today, no questions." |

Reply within a few days, never argue, and come back to update when you ship the fix.

## 13. Trace feedback to releases

Keep the chain visible so "tell them" is easy: **feedback row → issue → PR → changelog line → reply**.

```markdown
| Feedback rows | Issue | Shipped in | Told? |
|---|---|---|---|
| 18 people (thread moderation) | #41 | 1.1.0 | Discord post + 6 direct replies + changelog thanks |
| 4 people (role order) | #38 | 1.0.2 | FAQ updated, replies sent |
```

Release notes can thank by handle when users agree ("Thanks to kai and 17 others for asking") — see [[Versioning, Changelogs and Release Notes]].

## 14. Triage rules (every admin slot)

Decide what each item is before deciding what to do. One pass, no deep work.

| Item looks like | Type | Action within the slot | Goes to |
|---|---|---|---|
| "It crashed / lost my data / charged twice" | Bug P0–P1 | Reply with a holding message and what to try; ask for version + steps | Board, top of Backlog or a patch |
| "It doesn't do X right" with repro | Bug P2–P3 | Thank, confirm, give the issue link | Backlog with severity |
| "How do I…?" | Confusion | Answer; note the question | FAQ/docs or onboarding card when it repeats 3× |
| "Please add X" | Request | Ask "what were you trying to do when you wanted X?" | Feedback log (problem, not solution) |
| "I'm leaving because…" | Churn reason | Thank, ask one follow-up, no persuasion | Log, weighted high |
| Praise | Praise | Thank; ask permission to quote | Testimonials file |
| Abuse, spam, scams | Abuse | Moderate per server rules; don't argue | Moderation log |

Response-time targets for one person (pick, publish, keep): bug P0 within 24 h, everything else within 48–72 h, store reviews within a week. Silence is the most common reason feedback stops.

## 15. In-app "Send feedback" link (desktop, web or Electron)

Pre-fill what you'll need (version, OS, a short anonymous context) and nothing personal. This builds a GitHub new-issue link with a template; the same idea works for a form URL or `mailto:`. **Not run — check before use** (`URLSearchParams` and GitHub's `template`/`title`/`body` query parameters are standard, but confirm your template file name).

```typescript
// feedbackLink.ts — opens a pre-filled bug report; no personal data in the URL.
export interface AppContext {
  appVersion: string;      // e.g. "1.4.2"
  os: string;              // e.g. "Windows 11 24H2" — coarse, not a device ID
  locale?: string;         // e.g. "en-GB"
  lastErrorCode?: string;  // e.g. "IMPORT_PARSE_FAILED" — a code, never a message with file paths
}

export function buildFeedbackUrl(repo: string, ctx: AppContext, kind: "bug" | "idea"): string {
  const body = [
    "**What happened / what would help?**",
    "",
    "",
    "**Steps (for bugs)**",
    "1. ",
    "",
    "---",
    `Version: ${ctx.appVersion}`,
    `OS: ${ctx.os}`,
    ctx.locale ? `Locale: ${ctx.locale}` : "",
    ctx.lastErrorCode ? `Last error code: ${ctx.lastErrorCode}` : "",
  ].filter((line, i, all) => line !== "" || all[i - 1] !== "").join("\n");

  const params = new URLSearchParams({
    template: kind === "bug" ? "bug_report.yml" : "feature_request.yml",
    title: kind === "bug" ? "[Bug] " : "[Idea] ",
    body,
  });
  return `https://github.com/${repo}/issues/new?${params.toString()}`;
}
```

Rules: never put email addresses, usernames, file paths or log contents in the URL (URLs end up in browser history and server logs); attach logs only when the user chooses to, through the form itself. For users without GitHub accounts, point the same pre-fill at a form or a Discord channel instead ([[Documentation for Solo Products]], [[Customer Support and Refunds Playbook]]).

## 16. From a feedback theme to a shipped change

```text
Theme: <name> — <n> distinct people (<p> paying). Underlying problem: <…>.
Evidence: <log rows / interview notes>.
1. Write a feature mini-spec (One-Page Spec Template format): story, In, Won't,
   acceptance criteria in EARS with ids, appetite in sessions.
2. Propose the smallest solution that removes the problem for most of these people.
3. Draft the "you asked, we built it" reply for when it ships (2 sentences).
No code yet.
```

Then: mini-spec → card → build → release notes → reply to everyone in the theme with a link. Track it in the log's "Closed with" column so the monthly review can count closed loops ([[One-Page Spec Template]], [[Versioning, Changelogs and Release Notes]]).

## 17. What great looks like (a feedback loop)

- [ ] One primary channel and an in-app link, both visible within two clicks.
- [ ] Every item logged with date, segment, channel, problem paraphrase, type.
- [ ] Response-time targets published and met for 4 weeks running.
- [ ] Themes counted in distinct people; paying and churned weighted separately.
- [ ] Every shipped change from feedback gets a reply to the people who asked.
- [ ] Monthly: top 3 themes reviewed; confusion items turned into docs or onboarding fixes.
- [ ] Public posts are about users' results, not just your progress.

## 18. Worked example 2 — mobile app store reviews into the loop

Streakly (habit tracker) one month after launch: 46 store reviews (average 4.1), 31 in-app feedback submissions, 9 emails.

| Theme | Distinct people | Source mix | Underlying problem | Decision |
|---|---|---|---|---|
| "Reminders didn't fire" | 14 | 9 reviews (1–2 stars), 5 in-app | Android battery optimisation delays alarms on some phones | P1: in-app check + guide screen; reply to each review after the fix |
| "Lost my streak because I was ill" | 11 | 6 in-app, 5 reviews | Streak loss feels unfair | Next bet: one streak freeze per week |
| "Want a widget" | 8 | in-app | Wants a glanceable reminder | Already in Next; reply with roadmap link |
| "How do I reorder habits?" | 6 | email, in-app | Drag handle not discoverable | Confusion → visible handle + FAQ |

After the reminders fix shipped (1.0.3), replies to the 9 negative reviews pointed to the fix; 4 reviewers raised their rating within two weeks. Store reply guidance: section 12 above and [[App Store Optimisation]]. Battery and alarm details: [[Push Notifications and Deep Links]].

## 19. Common AI mistakes with feedback

| Mistake | Fix |
|---|---|
| Counts messages, not people | "Count distinct people per theme; show the count" |
| Merges different problems into one vague theme | "Don't merge themes with different underlying problems" (section 11) |
| Turns every request into a feature card | Triage table first; log requests as problems |
| Drafts defensive or over-promising replies | "Acknowledge, give the next step, no dates, no blame" |
| Pastes personal data into prompts or public posts | Strip emails and handles before pasting; quote only with permission |
| Writes build-in-public posts aimed at developers | "Write for users: the problem it solves, a GIF, one call to action" |

## Pitfalls
- **Five channels, none checked.** One primary channel.
- **Building the loudest request.** Count people; check it fits the promise.
- **Surveys about the future** ("would you pay for…"). Ask about the past.
- **Never saying no.** The backlog becomes everyone's wishlist.
- **Collecting diagnostics silently.** Privacy and trust problem.
- **Posting to devs only.** Your buyers are gamers, students or creators.

- **Pre-filling personal data.** Feedback links that include emails, file paths or logs leak data into URLs and public issues.
- **No response-time promise.** Users stop reporting when replies are random.

## Worked example

**ModMate (a hypothetical Discord moderation bot), November 2026 — one month through the loop.** Primary channel: the bot's support Discord server (forum channels for help, bugs, ideas). The `/feedback` command opens a short form.

**Log excerpt (8 of 62 rows):**

| Date | Who | Channel | Raw (short) | Type | Theme | Status |
|---|---|---|---|---|---|---|
| 11-02 | paid | Discord | "can it watch threads too?" | request | threads | #41 |
| 11-04 | free | /feedback | "doesn't delete anything from some members" | confusion | role-order | FAQ + #38 |
| 11-06 | paid | email | "raid mode switched on during our event" | bug? | raid-threshold | #45 spike |
| 11-09 | free | bot-list review | "$5 a month for a mod bot?" | price | price | no action |
| 11-12 | paid | Discord | "need rules per thread for our support forum" | request | threads | #41 |
| 11-15 | churned | removal survey | "Too hard to set up" | churn | onboarding | #46 |
| 11-20 | free | Discord | "custom embed colours pls" | request | theming | backlog |
| 11-26 | paid | Discord | "love it, set and forget" | praise | — | — |

**Theme counts (distinct people):**

| Theme | People | Paying | Decision |
|---|---|---|---|
| threads | 18 | 6 | Now (1.1) |
| role-order confusion | 9 | 2 | Shipped warning in 1.0.2; FAQ |
| onboarding / setup | 7 (incl. 4 removal answers) | 0 | Next (guided `/setup`, 1.2) |
| raid-threshold | 4 | 3 | Spike, then Next |
| theming | 5 | 1 | Later |
| price | 3 | 0 | No change; watch refund rate |

**Interviews (3 this month):** one paid server owner with a busy support forum, one new server, one churned. The churned server had ModMate's role at the bottom of the list, saw nothing happen and removed the bot within 10 minutes — the single most useful 20 minutes of the month; it confirmed #38 and #46.

**Close the loop:**

```text
(To the 9 role-order reporters, 2026-11-24)
Fixed-ish in 1.0.2 🎉 — ModMate now tells you in the mod log when its role is too
low to act, and links the two-step fix. Thanks for reporting it; it's the most
common setup problem and you helped me find it.
```

**Building-in-public post (week 48, 25 minutes):**

```markdown
Week 48 of ModMate:
✅ shipped: 1.0.2 — warns when its role is too low to moderate someone (GIF)
🤔 decided: no message storage, ever — messages are checked in memory by design
🧱 stuck on: rate limits when raid mode edits 200+ channels — anyone run a server that big?
👉 next week: thread moderation beta
modmate.example · Discord: #ideas
```

Posted in the ModMate support server, a bot-developer subreddit's self-promo thread (following its rules) and Bluesky. The "stuck on" line found two testers with 300-channel servers.

## Checklist
- [ ] In-app feedback button with version/OS pre-filled
- [ ] One primary channel chosen and linked everywhere
- [ ] Feedback log note created, themes tagged weekly
- [ ] Day-7 and uninstall surveys set up
- [ ] Public roadmap with Not planned section
- [ ] "Tell them" step in the release routine
- [ ] Build-in-public time box set
- [ ] Store-review reply templates ready
- [ ] Feedback → issue → release → reply chain visible
- [ ] Roblox: player feedback filtered and stored safely; no personal data

## FAQ

**How much feedback is enough to act on?**
A theme from 3+ distinct people (or 1–2 paying users with a clear problem) is worth scoring. A single report of a crash or data loss is enough on its own.

**Discord or email as the main channel?**
Discord for games and community-heavy tools; email (plus an in-app button) for paid utilities and privacy-sensitive apps. Pick one and point everything at it.

**Should I use a voting board?**
Only once requests outgrow a Discord forum or a log note — roughly 100+ requests. Votes tell you popularity, not value, so still weigh paying users and churn reasons.

**How many user interviews should I do after launch?**
Three to five a quarter, mixing happy, new and churned users. Churned users are the hardest to book and the most useful.

**What should I never share when building in public?**
Security details (especially for a security or payments app), customer data, private messages, and anything a competitor could use against you. Revenue numbers are optional.

**Does building in public actually bring buyers?**
Only if you post where your users are (gamers, Roblox players), not just to other developers. It's a slow audience-builder, best paired with a launch plan ([[Building an Audience Before Launch]], [[Marketing a PC Utility]]).

**How do I handle a feature request that conflicts with the product's promise?**
Say no kindly, publicly, with a one-line reason, and add it to "Not planned". Offer a workaround if there is one.

**Should feedback go to GitHub issues or a private inbox?**
Bugs with repro steps suit public issues (others can +1 them). Anything with personal details, payments or security goes to a private inbox. Offer both, clearly labelled.

**How do I handle feedback from a Discord bot's users who aren't my customers (server members)?**
Server admins are the customers; members are users. Log both, but weight admin feedback for configuration and member feedback for command UX ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).

## Unverified / changes fast
- Canny pricing and free-tier limits (third-party 2026 summaries, not the official page).
- Fider hosting options and pricing not re-checked.
- Platform self-promotion rules (Reddit, Discord servers) vary and change.
- Roblox rules on off-platform links and social features by age change; check current policy.

## Real-world references
- [[App User Preferences and Reviews]] — what users praise and complain about in reviews.
- [[Indie Desktop App Case Studies]] — small products that grew through feedback and building in public.
- [[Blogs, Newsletters and Communities]] — where indie devs share progress.
- [[Community and Moderation Psychology]] — running a Discord without burning out.
- [[Customer Support and Refunds Playbook]] — support side of the loop.
- [[Reading List - Books for App and Game Developers]] — includes The Mom Test (Rob Fitzpatrick).
- Fider — https://fider.io/ (open-source feedback board).
- The Mom Test site — https://www.momtestbook.com/

## Sources
- https://openalternative.co/fider — Fider overview
- https://dev.to/ericwoooo_kr/i-used-canny-productboard-and-a-self-hosted-alternative-to-decide-what-to-build-heres-what-4p2g — voting-board comparison
- https://www.hostinger.com/vps/docker/fider — Fider self-hosting
- https://www.capterra.com/p/161103/Canny/pricing/ — Canny pricing summary (2026, third party)
- https://formbricks.com/blog/canny-pricing — Canny tracked-user pricing (2026, third party)
- https://nps.bain.com/about/measuring-your-net-promoter-score/ — NPS calculation (checked 2026-11)
- https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/ — PMF survey in practice

## Related
- [[Running a Discord Community - Moderation, Events, Engagement and Growth]] — feedback and bug forums with status tags on Discord
- [[Running a Beta Programme End to End]] — structured feedback before launch
- [[Product Metrics for Solo Builders]] — NPS, PMF, retention numbers
- [[Roadmaps and Release Planning]] — public roadmap in depth
- [[Prioritisation Frameworks]] — scoring themes
- [[Customer Research After Launch - Research Ops for One Person]] — planned interviews, usability tests and a research repository after launch
- [[Building an Audience Before Launch]]
- [[Customer Support and Refunds Playbook]]
- [[Product & Process MOC]]

- [[App Store Optimisation]] — replying to reviews and ratings
- [[Customer Support and Refunds Playbook]] — the support half of the loop

