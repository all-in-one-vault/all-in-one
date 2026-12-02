---
created: 2026-12-02
updated: 2026-12-02
tags: [prompts, launch, marketing, pricing, support, selling]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "Copy-paste prompts for shipping and growing: store listings, landing page copy, pricing, a launch plan, Discord server setup, TikTok and YouTube marketing for Roblox games and apps, support replies and changelogs, each pointing the AI at the vault notes it must follow and keeping UK, US and EU rules side by side."
use-when: ["writing a store listing or landing page", "choosing a price or a free vs paid split", "planning a launch week", "setting up a Discord community server", "planning short-form video marketing for a Roblox game or app", "answering support emails or writing a changelog"]
stack: [claude-code, cursor, copilot]
level: beginner
verified: 2026-12-02
---

# Prompt Library — Launch, Grow and Sell Prompts

> [!summary] TL;DR
> - These prompts turn the vault's selling and marketing notes into drafts you edit, not text you post unread. **You publish; the AI drafts.**
> - Each prompt gives the AI the facts it needs (`<what it does>`, `<audience>`, `<price>`, `<region>`) and names the vault notes that hold the rules.
> - Law, tax and store rules differ by country. Prompts ask for **UK, US and EU** treatment side by side and mark anything the AI is not sure of as "check".
> - No fake reviews, no invented numbers, no dark patterns. Prompts forbid them and point to [[Dark Patterns and the Law - Regulation Tracker]].
> - For coding prompts see [[Prompt Library - Build, Review and Fix Prompts]]; for project start see [[Prompt Library - Kickoff Prompts per Project Type]].

> [!info] A helping hand, not a script
> These prompts and tracks are optional shortcuts for common projects. Edit them freely. Building something that isn't listed? Skip them: use the reading paths in [[AI Reference Guide]] and search the vault. The AI should keep thinking for itself, combine notes from any section, and depart from a prompt when the project needs something different.

## Use this note when
- The product works (or a beta does) and you need words, prices, plans or replies.
- You need the strategy behind a prompt: read [[Launch Plan Template]], [[Landing Pages That Sell an App]] or [[Selling Apps MOC]] directly.

## How to use these with Claude Code, Cursor and Copilot
- These prompts need the vault notes and your product facts, not your code. Any chat tool works; in Claude Code, Cursor or Copilot give it the vault folder (see [[Prompt Library - Kickoff Prompts per Project Type]]) and ask it to save drafts into the project's `marketing/` or `docs/` folder.
- Keep a `marketing/facts.md` in your project with the product's real facts (features, price, platforms, support email, privacy policy URL). Point every prompt at it so the AI does not invent features.
- Read every draft aloud before posting. Check claims, prices and dates yourself.

Common placeholders: `<project name>`, `<what it does>`, `<audience>`, `<platforms>`, `<price>`, `<region>` (UK, US, EU or several), `<launch date>`, `<vault path>`, `<facts file>` (for example `marketing/facts.md`).

The shared rules block (already inside every prompt below):

```text
Rules: The vault at <vault path> is my reference vault; read and cite it, and save new lessons to its My Notes folder. Use only facts from <facts file>; if something is missing, ask or write [CHECK]. No invented reviews, user counts, awards or quotes. No fake urgency, hidden costs or pre-ticked boxes. Plain words, short sentences. Save drafts in this project, not in the vault.
```

## A. Store and web

### A1. Store listing (app stores, Microsoft Store, Steam, Chrome Web Store, Roblox)
When to use: writing or rewriting a store page.

```text
Write the store listing for <project name> on <store>. What it does: <what it does>. Audience: <audience>. Platforms: <platforms>. Price: <price>.

Rules: The vault at <vault path> is my reference vault; read and cite it, and save new lessons to its My Notes folder. Use only facts from <facts file>; write [CHECK] if something is missing. No invented reviews or numbers. Save drafts in this project.

Read first: "App Store Optimisation", "Shipping to the App Stores", "Store Listing and Screenshots for a Gaming Utility" (structure works for any utility), "Mockup, Screenshot and Trailer Tools", "Localising the Store Page and Pricing". For Roblox, also "Discovery and the Algorithm". For extensions and plugins, "Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma".

Give me:
1. Title and subtitle within the store's character limits (state the limits you used and mark them [CHECK]).
2. Short description, then long description with a scannable feature list.
3. 5–8 screenshot captions in order, each one benefit, max 6 words.
4. Keywords or tags.
5. A list of store-policy risks in this text (claims, trademarks, data use) and how to fix them.
```

### A2. Landing page copy
When to use: the website that sells or explains the product.

```text
Write landing page copy for <project name>. What it does: <what it does>. Audience: <audience>. Price: <price>. Main call to action: <download | start trial | add to Discord | play on Roblox>.

Rules: The vault at <vault path> is my reference vault. Use only facts from <facts file>; [CHECK] for gaps. No invented testimonials or numbers. Save drafts in this project.

Read first: "Landing Pages That Sell an App", "Sleek Landing Page and Marketing Site References", "SEO and Metadata", "Behavioural Science Cheat Sheet for Product Design", "Dark Patterns and the Law - Regulation Tracker".

Give me, section by section: hero (3 headline options, one subline, button text), problem, how it works in 3 steps, features as benefits, proof (only real proof; leave a placeholder if none), pricing block, FAQ (6 questions people really ask), final call to action, footer links (privacy, terms, contact). Also: page title and meta description within normal search length.
```

### A3. Pricing
When to use: choosing a price, free vs paid split, or subscription vs one-time.

```text
Help me price <project name>. What it does: <what it does>. Audience: <audience>. Costs per user per month (hosting, AI calls, fees): <costs>. Competitors and their prices: <list>. I sell in <region>.

Rules: The vault at <vault path> is my reference vault. Use only the facts I give; mark guesses as guesses. This is not financial or tax advice; flag anything I should check with an accountant.

Read first: "Free vs Pro Feature Splits", "Pricing Models for Desktop Utilities", "Subscriptions vs One-Time vs Lifetime Deals", "Payment Providers Compared - Fees Table", "VAT and Sales Tax for Software Sellers", "Pricing Experiments and A-B Tests for a Solo Product". Roblox: "Pricing Robux Products and DevEx Maths" and "Monetisation Policy, Safety and Age Rules". SaaS: "Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning". Mobile: "In-app Purchases and Subscriptions" and "Store Fees and Alternative Distribution 2026".

Give me:
1. Two or three pricing models that fit, with pros and cons.
2. A recommended free tier and paid tier, feature by feature.
3. Price points with what I keep after store or payment fees, and how VAT/sales tax is handled for UK, US and EU buyers (side by side; mark what needs checking).
4. A simple experiment to test the price after launch.
```

## B. Launch

### B1. Launch plan
When to use: 2–6 weeks before release.

```text
Make a launch plan for <project name>, launching on <launch date> on <platforms>. Audience: <audience>. Where they hang out: <communities, sites>. My time: <hours per week>. Budget: <budget>.

Rules: The vault at <vault path> is my reference vault. Use only facts from <facts file>. Follow each community's self-promotion rules; never suggest vote rings, fake accounts or buying reviews.

Read first: "Launch Plan Template", "Building an Audience Before Launch", "Running a Beta Programme End to End", "User Feedback Loops and Building in Public", "Release Readiness Checklist - Any App". Game: "Marketing an Indie Game" or "Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors". Utility: "Marketing a PC Utility". Bot: "Discord Bot Monetisation and Growth".

Give me a dated plan from today to 4 weeks after launch: each item with date, channel, task, asset needed, and "done when". Include launch-day hour-by-hour steps, what to measure (and where), and a rollback note if the release breaks.
```

### B2. Discord community server setup
When to use: a home for players or users (not the bot itself).

```text
Design a Discord community server for <project name> (<game | app | bot>). Audience: <audience> (state if under 18s are likely). Team size: <number> moderators.

Rules: The vault at <vault path> is my reference vault. Follow Discord's community guidelines and minimum age rules; mark anything unsure as [CHECK].

Read first: "Building a Roblox Community - Groups, Discord and Update Cadence", "Community and Moderation Psychology", "Discord Bot Features That Make a Great Bot" (for bots to add), "Designing for Children and Teens - Developmental Psychology" if young users are likely.

Give me: categories and channels with purpose and who can post; roles and permissions (least privilege); onboarding questions and rules channel text; verification and anti-raid settings; which bots to add and why; a moderation playbook (warn, timeout, ban, appeal) and how mods log actions; a weekly content rhythm (updates, polls, events) that fits <hours per week>.
```

### B3. TikTok, YouTube Shorts and YouTube marketing (Roblox game)
When to use: growing a Roblox experience with short videos and creators.

```text
Plan short-form video marketing for my Roblox game <project name>. Genre: <genre>. Core hook: <the moment players love>. Update cadence: <how often>. Budget: <budget>.

Rules: The vault at <vault path> is my reference vault. Follow Roblox and platform rules on ads and sponsorships, disclose paid content, and keep content suitable for the game's age rating. No misleading thumbnails or fake gameplay.

Read first: "Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors", "Roblox Audience and Virality", "Discovery and the Algorithm", "Analytics, Live Ops and Events", "Making a Roblox Trend Game Fast" (if trend-based), "Affiliate and Creator Partnerships".

Give me: 10 video ideas (hook in the first 2 seconds, what is shown, caption, sound idea); a 4-week posting calendar; how to record clean footage in Studio and live servers; a creator outreach message template and a list of creator sizes to target; what to track (visits, CCU, retention, conversion from video) and when to stop or double down.
```

### B4. TikTok and YouTube marketing (app, tool or indie game)
When to use: growing an app, desktop tool, bot or PC game with video.

```text
Plan video marketing for <project name>. What it does: <what it does>. Audience: <audience>. The "wow" moment: <the 5-second demo that makes people want it>. Budget: <budget>.

Rules: The vault at <vault path> is my reference vault. Use only facts from <facts file>. Disclose sponsorships under the rules for UK (ASA/CMA), US (FTC) and EU viewers; mark anything unsure as [CHECK]. No fake before/after or invented results.

Read first: "Marketing a PC Utility" or "Marketing an Indie Game", "Building an Audience Before Launch", "Affiliate and Creator Partnerships", "Mockup, Screenshot and Trailer Tools", "User Feedback Loops and Building in Public".

Give me: 10 short video scripts (hook line, screen actions, caption, call to action); one 60–90 second YouTube demo script; a 30-day posting calendar across TikTok, YouTube Shorts and one long-form video; how to capture crisp screen recordings; what to measure and the decision rule for continuing.
```

## C. After launch

### C1. Support replies
When to use: answering emails, tickets or Discord support messages.

```text
Draft a reply to this support message for <project name>:
<message>

Context: <facts file>, refund policy: <policy>, known issues: <list>.

Rules: The vault at <vault path> is my reference vault. Follow "Customer Support and Refunds Playbook". Do not promise dates or features I have not confirmed. Do not ask for passwords or full card numbers. Respect statutory refund rights where the customer lives (UK, EU and US differ; mark [CHECK] if unsure).

Give me: a reply under 150 words (friendly, specific, one clear next step), an internal note (category, bug or not, priority), and, if it is a bug, a reproduction checklist to file.
```

### C2. Support macros (saved replies)
When to use: you keep writing the same answer.

```text
Write 10 saved replies for <project name> covering: install problems, licence or purchase not working, refund request, feature request, bug report acknowledgement, "is it safe / why does antivirus flag it", account deletion, data export, price question, and a polite close for abusive messages.

Rules: The vault at <vault path> is my reference vault. Use "Customer Support and Refunds Playbook", "Antivirus False Positives" (if desktop), "GDPR and Data Protection for Small Apps" (deletion and export). Facts only from <facts file>. Each reply under 120 words with [placeholders] for names and links.
```

### C3. Changelog and release notes
When to use: every release.

```text
Write the changelog entry and release notes for <project name> version <version>, released <date>.
Commits and merged changes since the last release:
<git log --oneline output or PR list>

Rules: The vault at <vault path> is my reference vault. Follow "Versioning, Changelogs and Release Notes" (Keep a Changelog sections: Added, Changed, Deprecated, Removed, Fixed, Security). Do not include internal refactors unless users notice them.

Give me:
1. CHANGELOG.md entry.
2. User-facing release notes (store "What's new", max 500 characters; mark the store limit [CHECK]).
3. A Discord or social announcement under 80 words.
4. Whether the version number should be a major, minor or patch bump under semantic versioning, and why.
```

### C4. Post-launch review
When to use: 2–4 weeks after launch.

```text
Help me review the launch of <project name>. Data: <installs, visits, conversion, retention, revenue, refunds, top support topics, reviews>.

Rules: The vault at <vault path> is my reference vault. Use "Product Metrics for Solo Builders", "Customer Research After Launch - Research Ops for One Person", "Post-Launch Updates and Pricing Changes", "Weekly and Monthly Review Template".

Give me: what worked, what did not, the three biggest problems with evidence, the next 30 days as a prioritised list, and one experiment to run. Mark any conclusion the data cannot support.
```

## Pitfalls

| Mistake | Fix |
|---|---|
| Posting AI copy without reading it | Check every claim against your facts file; read it aloud. |
| AI invents features, numbers or quotes | The rules block forbids it; keep `<facts file>` current. |
| One price and tax answer for every country | Prompts ask for UK, US and EU side by side; confirm with [[VAT and Sales Tax for Software Sellers]] and a professional. |
| Undisclosed sponsorships or creator deals | Disclose; see [[Affiliate and Creator Partnerships]]. |
| Launch plan with no measurement | B1 asks what to measure and where; set it up before launch day. |
| Support replies promising fixes or dates | C1 forbids it; say "we are looking into it" until confirmed. |

## Unverified / changes fast
- Store character limits, creator disclosure rules and platform guidelines change often; the prompts tell the AI to mark them [CHECK]. Confirm on the store's or regulator's own page before publishing.
- Fees, tax thresholds and Roblox DevEx rates live in the linked notes; check their `verified:` dates.

## Sources
- Vault notes named in each prompt (read 2026-12-02).
- Keep a Changelog (keepachangelog.com) and Semantic Versioning (semver.org), as summarised in [[Versioning, Changelogs and Release Notes]].

## Related
- [[Prompts and Tracks MOC]]
- [[Prompt Library - Kickoff Prompts per Project Type]] · [[Prompt Library - Build, Review and Fix Prompts]]
- [[Selling Apps MOC]] · [[Launch Plan Template]] · [[Landing Pages That Sell an App]] · [[Customer Support and Refunds Playbook]]
- [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]] · [[Marketing a PC Utility]] · [[Marketing an Indie Game]]
