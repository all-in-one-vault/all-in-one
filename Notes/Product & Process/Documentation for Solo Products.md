---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, process, documentation]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "The minimum documentation that saves a solo dev support time and sells the product: the documentation ladder, README / FAQ / troubleshooting / SECURITY templates, Diátaxis doc types, in-app help, docs-site choice (Docusaurus, Starlight, MkDocs/Zensical status in 2026) and habits that keep docs current."
use-when: ["writing a README for an app, tool or game", "the same support question keeps arriving", "choosing a docs site generator", "writing in-app help, empty states and error messages", "documenting for future you and for AI agents"]
level: beginner
---

# Documentation for Solo Products

> [!summary] TL;DR
> - Climb the **ladder** only as needed: README → in-app help → FAQ/user guide → docs site.
> - Use the four **Diátaxis** types — tutorial, how-to, reference, explanation — and don't mix them on one page.
> - The docs most users actually see are **empty states, error messages and "What's new"**. Write those first.
> - Docs site picks (2026-11): **Docusaurus** (React) or **Starlight** (Astro, still 0.x). **Material for MkDocs** entered maintenance mode on 2025-11-05; its team's successor is **Zensical** (MIT).
> - Keep docs **in the repo**, change them in the same PR as the feature, and turn every 2-minute support reply into an FAQ entry.

## Use this note when
- You're about to publish a repo, store page or download page.
- Support questions repeat and eat your sessions.
- You're choosing tooling for a docs site.

Read something else if: you need support processes and refund rules → [[Customer Support and Refunds Playbook]]; you need release notes → [[Versioning, Changelogs and Release Notes]]; you need API/SDK docs → [[Designing APIs and SDKs]]; you need onboarding UX → [[First-Time User Experience]] and [[Onboarding Patterns That Work]].

## The documentation ladder

Add a rung only when the one below stops being enough.

| Rung | When | Effort |
|---|---|---|
| 1. **README** | Always (even closed-source: a public "about" page) | 1–2 h |
| 2. **In-app help** (empty states, tooltips, first-run tips) | Any app with UI | Ongoing, small |
| 3. **User guide / FAQ page** | When the same question arrives 3 times | Half a day |
| 4. **Docs site** | Many features, plugins/API, or open-source contributors | 1–2 days setup |

## 1. README template

```markdown
# <Name>
<One-sentence promise.> <Screenshot or GIF>

## Features
- <3–6 user benefits>

## Install
<Download link / store link / package command>. Requirements: <OS, versions>.

## Quick start
1. …
2. …
3. You should now see …

## FAQ / Troubleshooting
- **<Most common problem>** — fix.

## Privacy
<What data is stored, where, and whether anything leaves the device.> Full policy: <link>

## Support & feedback
<Discord / email / issues link> — see [roadmap](…)

## Changelog
See CHANGELOG.md.

## Licence
<Licence name> — see LICENSE.
```

Tip: write the Quick start on a clean machine and follow it literally. Every step you skip "because it's obvious" is a support email.

### Other repo files worth having

| File | Contents | When |
|---|---|---|
| `LICENSE` | Full licence text | Always for public repos ([[Open Source, Closed Source and Licences]]) |
| `CHANGELOG.md` | Keep a Changelog format | From the first release |
| `SECURITY.md` | How to report vulnerabilities privately | Any app that stores secrets, accounts or payments |
| `CONTRIBUTING.md` | How to build, test, submit PRs, code style | Open source with contributors |
| `CODE_OF_CONDUCT.md` | Community rules | Public community |
| `CLAUDE.md` / `AGENTS.md` | Rules for AI agents | If you use agents ([[Writing Specs for AI Coding Agents]]) |
| `docs/DECISIONS.md` | Why things are the way they are | Always; future you will thank you ([[Architecture Decision Records]]) |

**SECURITY.md template:**

```markdown
# Security policy
Please report vulnerabilities privately to security@<yourdomain> (or GitHub's
"Report a vulnerability" button). Do not open a public issue.
I'll reply within <5> days and aim to ship a fix within <30> days for serious issues.
Supported versions: the latest minor release only.
```

## 2. Diátaxis: four kinds of docs

The **Diátaxis** framework splits documentation by what the reader needs. Canonical (Ubuntu) adopted it as a documentation standard.

| Type | Reader is… | Solo-dev example |
|---|---|---|
| **Tutorial** (learning-oriented) | New, wants to learn by doing | "Your first deck in 5 minutes" |
| **How-to guide** (goal-oriented) | Has a task | "How to import from Moxfield export" |
| **Reference** (information-oriented) | Looking up a fact | Settings list, keyboard shortcuts, file format |
| **Explanation** (understanding-oriented) | Wants the "why" | "How sync conflicts are handled" |

Don't mix them: a tutorial that stops to explain every option loses beginners; a reference page full of story wastes experts' time. Readers don't move through them in a fixed order.

Minimum for a small paid app: **1 tutorial, 5–10 how-tos (your top support questions), 1 reference page (settings + shortcuts).** Explanation only where people get confused.

### How-to template

```markdown
# How to <do the task>
Works in: <version>+
1. Open **Settings → Reminders**.
2. Click **Add reminder** and pick a time.
3. Set **Repeat** to the days you want.
You should now see <result>.
**Didn't work?** <most common cause> → <fix>.
```

### FAQ / troubleshooting entry template

```markdown
### <Symptom in the user's words: "My reminder didn't go off">
**Why:** <one sentence cause>
**Fix:** <steps>
**Still stuck?** Send the log (Help → Open log folder) to <support link>.
```

Windows-utility FAQs to write early: antivirus warnings ([[Antivirus False Positives]]), SmartScreen ([[Code Signing and SmartScreen]]), anti-cheat safety for anything gamers run ([[Anti-Cheat Compatibility Checklist]]), "does it work with my hardware?".

## 3. In-app help (the docs most people actually see)
- **Empty states** that teach: "No decks yet — paste a list or click New Deck."
- **First-run checklist** of 3 steps, dismissible.
- **Tooltips** on icon-only buttons.
- **Error messages that say what to do**: "Couldn't read file — is it a .txt deck list? Learn more".
- **A Help menu** linking the guide, the changelog, the feedback channel and "Open log folder".
- **"What's new" on update**, using the release notes from [[Versioning, Changelogs and Release Notes]].
- **Keyboard shortcut sheet** (`?` or `Ctrl+/`) for power users.

### Error message formula

```text
<What happened> + <why, if known> + <what to do next> [+ link]
Bad:  "Error 0x80070005"
Good: "Couldn't save your rules — Windows blocked access to the folder.
       Try running once as admin, or choose another folder. Learn more"
```

See [[Error Handling Result Types and Resilience]] for the code side.

## 4. Docs sites: Docusaurus vs Starlight vs MkDocs / Zensical

| | **Docusaurus** | **Starlight** | **Material for MkDocs** | **Zensical** |
|---|---|---|---|---|
| Built on | React | Astro | Python (MkDocs) | New generator from the Material team |
| Content | Markdown/MDX, React components | Markdown/MDX | Markdown | Markdown; aims to build existing MkDocs projects with minimal changes |
| Good for | JS/React devs, versioned docs, blog | Fast static docs, modern defaults | Existing Python/MkDocs sites | New sites from the Material team |
| Status (2026-11) | Mature, widely used | Pre-1.0; 0.41 listed in Astro's 2026-06 roundup | **Maintenance mode** since 2025-11-05; critical fixes and security updates announced through about 2026-11-05 (other sources say later) | Open source (MIT); younger, plugin ecosystem still catching up |

All of these produce static sites you can host free on GitHub Pages, Netlify, Cloudflare Pages or Vercel.

**Simplest choices:**
- Already in the JS ecosystem → Docusaurus or Starlight.
- Existing MkDocs site → keep it for now; plan a move to Zensical or another generator, since Material for MkDocs fixes are ending.
- Want zero build tooling → keep docs as Markdown in the repo, or a single "Help" page on your site.
- Obsidian user → you could publish a folder of your vault (Obsidian Publish or a static-site generator), but keep private notes out.

## 5. Screenshots and GIFs
- One hero GIF (5–10 s) of the core job beats ten screenshots.
- Capture at 100% scaling, light and dark if you support both; crop to the relevant area.
- Name files by what they show (`import-paste-list.gif`), store them in `docs/img/`.
- Re-take screenshots when UI changes; stale screenshots generate support emails.
- Tools: [[Screen Capture and Recording Tools Build Guide]] lists capture apps; ShareX and the Windows Snipping Tool cover most needs.

## 6. Keeping docs alive
- Docs live **in the repo** (`/docs`), changed in the same PR as the feature.
- Add "docs updated?" to your PR and release checklists.
- Every support reply that took more than 2 minutes → becomes a how-to or FAQ entry; reply with the link next time.
- Date your pages or show the version they apply to.
- Once a quarter, follow your own Quick start on a clean machine.
- AI agents can draft docs from code and the changelog — review for invented features.

### Docs review routine (per release, 15 minutes)

| Check | How | Fix if failing |
|---|---|---|
| New settings documented | Diff the settings reference page against the settings class / config schema | Add the row: name, default, range, what it does |
| Screenshots current | Open each page that shows the changed screen | Re-capture at 100% scaling; same crop as before |
| "What's new" written | Release notes exist in plain English, top 3 changes first | Draft from the changelog, then rewrite for users |
| Removed features gone from docs | Search docs for the old feature name | Delete or mark "removed in x.y" |
| FAQ still true | Re-read the top 5 FAQ entries | Update or delete stale answers |
| Links work | Run a link checker (`lychee`, or the docs generator's broken-link check) | Fix or remove |

## 7. Writing style that cuts support load

Plain, scannable writing is the cheapest support you will ever buy. Rules that work for small products:

| Rule | Example | Why |
|---|---|---|
| Use the UI's exact words in **bold** | "Click **Add habit**" not "add a new habit entry" | Readers scan for the label on screen |
| One action per numbered step | 1. Open **Settings**. 2. Click **Rules**. | Mixed steps get skipped |
| End steps with the expected result | "You should now see the game in the list." | Users know they succeeded |
| Lead with the task, not the feature | "Get a reminder every morning" not "The Scheduler" | Matches how people search |
| Write symptoms in the user's words | "My reminder didn't go off" | That's what they type into search |
| Short sentences, 15–20 words | — | Easier for non-native readers and translators |
| Avoid "simply", "just", "easy" | — | It's not simple if they're reading the docs |
| British or American spelling, pick one | "colour" or "color" throughout | Consistency; search hits |
| Version-stamp pages | "Works in 1.2+" | Stops old-version confusion |

**Reading level:** aim for roughly a 12-year-old reading age for user docs (the UK government's GOV.UK style guide and the US plainlanguage.gov guidelines push similar plain English). Run a draft through a readability checker if unsure; Hemingway-style tools flag long sentences.

**Alt text and captions:** every screenshot gets alt text describing what it shows ("Habit list with three habits and their streaks"). It helps screen-reader users and makes images searchable. See [[Accessibility as a Product Requirement]].

## 8. Docs for future you and for AI agents

Solo products have two extra readers: **you in six months** and **the AI agent** that edits the code. They need different docs from users.

| Doc | Reader | Contents | Where |
|---|---|---|---|
| `CLAUDE.md` / `AGENTS.md` | AI coding agents | Stack, commands, conventions, don'ts, gotchas | Repo root ([[Writing Specs for AI Coding Agents]], [[CLAUDE.md and AGENTS.md Templates per Project Type]]) |
| `docs/DECISIONS.md` or ADRs | Future you, agents | Why X over Y, date, what would change the decision | `docs/` ([[Architecture Decision Records]]) |
| `docs/RELEASING.md` | Future you | Exact release steps: version bump, build, sign, upload, announce | `docs/` |
| `docs/ARCHITECTURE.md` | Agents, contributors | One diagram, the main modules, data flow, where state lives | `docs/` |
| `docs/KNOWN-ISSUES.md` | Support, future you | Bugs you can't fix yet, workarounds, affected versions | `docs/`, mirrored in the public FAQ |

AGENTS.md became one of the founding projects of the Linux Foundation's **Agentic AI Foundation** (announced 2025-12-09, alongside MCP and goose), so it is a reasonable cross-tool default; Claude Code reads `CLAUDE.md`, and many teams keep one file and point the other at it.

**RELEASING.md template:**

```markdown
# Releasing <Name>
1. Update CHANGELOG.md: move [Unreleased] items under the new version + date.
2. Bump version in <file> (SemVer: patch = fixes, minor = features).
3. `dotnet publish -c Release -r win-x64` (or your build command).
4. Sign the installer (see docs/SIGNING.md). Verify the signature.
5. Upload to <store / site>. Update the download link.
6. Post release notes: site changelog, Discord #announcements, store "What's new".
7. Tag the commit `v<version>` and push the tag.
8. Watch crash reports and support for 72 hours.
```

## 9. Measuring whether docs work

You don't need analytics on docs pages to know if they work. Track three cheap signals in the monthly review ([[Weekly and Monthly Review Template]]):

| Signal | How to get it | Healthy direction |
|---|---|---|
| **Support tickets per 100 new users** | Count tickets ÷ installs (or sales) × 100 | Falls as FAQ grows |
| **Repeat questions** | Tag tickets with the FAQ entry you replied with | Few untagged repeats |
| **Search terms with no result** | Docs site search analytics (Algolia DocSearch, Pagefind logs) or a "Was this helpful?" widget | Add a page for every recurring miss |

Rule of thumb from support teams: a well-linked FAQ deflects a large share of "how do I" questions, but not bug reports. If tickets per 100 users don't fall after you add FAQ entries, the problem is the product (fix the UX), not the docs.

## 10. ARCHITECTURE.md that agents can use

Agents explore code faster and guess less when one short file explains the shape of the system. Keep it under ~150 lines and update it in the same PR as structural changes.

```markdown
# Architecture — <Name>   (updated 2026-12-01)
## One-paragraph overview
<What runs where: e.g. "WPF tray app + background worker process; local SQLite; no server.">
## Modules
| Folder | Responsibility | Depends on | Must not depend on |
|---|---|---|---|
| src/Core | Domain logic, pure | — | UI, OS APIs |
| src/Platform | OS calls (audio, hotkeys) behind interfaces | Core | UI |
| src/App | Views + view models | Core, Platform | — |
## Data
- Where state lives (files, DB tables, DataStore keys) and its schema version.
- Migrations: where they are and how they run.
## Flows (the 3 that matter)
1. Start-up: …  2. Core action: …  3. Save/sync: …
## Invariants (never break these)
- All currency changes happen on the server. / Settings writes are atomic (temp + rename).
## Where to start for common changes
- New setting → src/App/Settings + SettingsSchema + test
```

The "Invariants" and "Must not depend on" columns are what stop agents from making plausible-but-wrong changes. Link it from CLAUDE.md rather than importing it, so it loads only when needed ([[Writing Specs for AI Coding Agents]], [[Modularity and Dependency Management]]).

## 11. Docs for AI readers of your product (llms.txt)

Users increasingly ask assistants how to use a product. A proposed convention, **`/llms.txt`** at the root of a docs site, gives models a short Markdown index of the most useful pages (proposal at llmstxt.org; adoption varies — **unverified** how many assistants read it). Cheap to add to a docs site:

```markdown
# <Name>
> <One-sentence promise.>
## Docs
- [Quick start](https://example.com/docs/quick-start.md): install and first use in 2 minutes
- [Commands](https://example.com/docs/commands.md): every command with options
- [FAQ](https://example.com/docs/faq.md): common problems and fixes
## Optional
- [Changelog](https://example.com/changelog.md)
```

Plain, current, factual docs help both people and models; outdated pages get repeated back to your users as wrong answers.

## 12. Docs by product type

| Product | The docs that matter most | Tip |
|---|---|---|
| Discord bot | `/help` with categories, a command reference page, a permissions page ("why the bot needs X"), privacy policy | Generate the command reference from the command definitions so it never drifts (code below) |
| CLI | `--help` for every command, a README quick start, man page or docs page per command | Test the README commands in CI by running them |
| Browser extension | Options-page help text, a single "how it works" page, a permissions explanation for the store listing | Store reviewers read the permission justification |
| Roblox game | In-game first-time experience, clear UI labels, a codes/updates board, group wall posts | Most players never read off-platform docs ([[First-Time User Experience]]) |
| Mobile app | Onboarding, empty states, permission-priming screens, a help page | Help must work offline if the app does |
| Desktop app | Tooltips, settings descriptions, FAQ, troubleshooting with log location | Show the log folder path in the About dialog |
| Web app / SaaS | Docs site, in-app links to the relevant doc, status page | Link each error message to its doc page |

### Discord bot: generate the command reference

**Not run — check before use** (discord.js v14 `SlashCommandBuilder` produces JSON via `toJSON()`; option `type` numbers follow Discord's application command option types).

```typescript
// scripts/gen-commands-doc.ts — writes docs/commands.md from the bot's command definitions
import { writeFileSync } from "node:fs";
import { commands } from "../src/commands/index.js"; // array of { data: SlashCommandBuilder, ... }

const typeNames: Record<number, string> = {
  1: "subcommand", 2: "subcommand group", 3: "text", 4: "integer", 5: "true/false",
  6: "user", 7: "channel", 8: "role", 9: "user or role", 10: "number", 11: "file",
};

const lines = ["# Commands", "", "_Generated from the bot's command definitions. Do not edit by hand._", ""];
for (const cmd of commands) {
  const json = cmd.data.toJSON();
  lines.push(`## /${json.name}`, "", json.description, "");
  const opts = json.options ?? [];
  if (opts.length) {
    lines.push("| Option | Type | Required | Description |", "|---|---|---|---|");
    for (const o of opts) {
      lines.push(`| \`${o.name}\` | ${typeNames[o.type] ?? o.type} | ${"required" in o && o.required ? "yes" : "no"} | ${o.description} |`);
    }
    lines.push("");
  }
}
writeFileSync("docs/commands.md", lines.join("\n"));
console.log(`Wrote ${commands.length} commands to docs/commands.md`);
```

Run it in CI and fail the build if `docs/commands.md` changed but wasn't committed (`git diff --exit-code docs/commands.md`). Command UX: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## 13. What great looks like (product docs)

- [ ] A new user can install and do the core job from the README or quick start alone (tested on a clean machine).
- [ ] Every error message says what happened and what to do, and links to help where useful.
- [ ] FAQ entries are written in the user's words and cover the top 10 support questions.
- [ ] Reference docs (commands, settings, flags) are generated or checked against the code.
- [ ] Docs change in the same PR as the feature; release routine includes a docs check.
- [ ] Privacy, permissions and data-deletion pages exist where the platform expects them.
- [ ] CLAUDE.md, ARCHITECTURE.md and DECISIONS.md are current enough that an agent's first plan is usually right.

## 14. Common AI mistakes with docs

| Mistake | Fix |
|---|---|
| Documents features that don't exist or behave differently | "Only document behaviour you can point to in code or tests; cite the file" |
| Marketing tone in reference docs | Diátaxis: reference is dry and complete; tone goes in landing pages |
| Long READMEs that bury the quick start | Quick start in the first screen; details below |
| Stale screenshots after UI changes | Screenshot list in the release routine; regenerate with UI automation where possible |
| Inventing CLI flags or command options in examples | Generate references from code; run README commands in CI |
| Copies internal names (class names) into user docs | "User words only; no internal names" |

Drift check prompt:

```text
Compare docs/ (user docs) with the code and tests. For each documented command,
setting, flag or behaviour: exists? matches? List undocumented user-facing behaviour.
Report as a table; change nothing.
```

## Decision guide

| Situation | Do |
|---|---|
| First public release | README + 3 FAQ entries + in-app empty states |
| Same question 3× | Add a how-to or FAQ, link it in replies |
| 20+ how-tos or a plugin API | Docs site |
| Security app | SECURITY.md + "how your data is protected" explanation page |
| Open source with contributors | CONTRIBUTING.md + build instructions tested on a clean machine |

## Worked example

**Product:** ModMate 1.0 (a hypothetical Discord moderation bot) — deletes spam and handles join raids for small servers. Free up to 500 members, paid Pro plan above that, closed source. 2026-11-28.

**Docs plan (rungs 1–3, no docs site yet):**

| Rung | Pages | Effort | Status |
|---|---|---|---|
| README / "About" page on the website | 1 | 2 h | Done |
| In-bot help | `/setup` walkthrough, `/help` embed, 6 command descriptions, 8 error messages | 4 h | Done |
| FAQ / user guide page | 1 tutorial, 6 how-tos, 1 settings reference, 8 FAQ entries | 1 day | In progress |
| Docs site | — | — | Not until 20+ how-tos |

**Filled README (public "about" section of the site):**

```markdown
# ModMate
Keeps small Discord servers free of spam and raids — automatically. ![demo](img/raid-mode.gif)

## Features
- Deletes scam links and phrases you choose, and logs every action
- Raid mode: slows chat and alerts moderators when many accounts join at once
- Slash commands only; set up in under 2 minutes
- Mod-log channel so your team sees what the bot did and why

## Add it to your server
Invite link: modmate.example/invite.
Requirements: Manage Messages and Manage Channels permissions; the ModMate role must sit
above the roles it moderates.

## Quick start
1. Invite ModMate and keep the suggested permissions ticked.
2. Run **/setup** and pick a mod-log channel.
3. Run **/rule add** and type a phrase to block.
4. Post that phrase from a test account. You should see it deleted and logged within 2 seconds.

## FAQ / Troubleshooting
- **ModMate ignores someone's messages** — see FAQ: role order and permissions.
- **Can it read our DMs?** — no. It only sees channels it has access to on servers that invited it.

## Privacy
Rules and settings are stored per server. Messages are checked in memory and not stored,
except the short excerpt shown in your mod log.

## Support & feedback
Support server: #help · Email: support@modmate.example · Roadmap: modmate.example/roadmap

## Pricing
Free for servers up to 500 members; Pro plan for larger servers.
```

**FAQ entries written from the first 30 support tickets (most frequent first):**

| # | Symptom (user's words) | Tickets | Page |
|---|---|---|---|
| 1 | "Slash commands don't show up" | 7 | FAQ: re-invite with the commands scope |
| 2 | "Nothing happens when someone posts a banned word" | 6 | How-to: check ModMate's role is above the member's role |
| 3 | "It deleted a message it shouldn't have" | 4 | FAQ: how matching works and the allow-list |
| 4 | "Can it read our private channels?" | 4 | Explanation: what ModMate can see |
| 5 | "Does it work in threads?" | 3 | How-to: thread moderation (1.1+) |
| 6 | "The bot went offline" | 3 | FAQ: status page and outage notices |
| 7 | "How do I move Pro to another server?" | 2 | How-to: transfer a subscription |
| 8 | "Raid mode switched on during our event" | 1 | FAQ: raising the raid threshold |

**One FAQ entry, finished:**

```markdown
### Nothing happens when someone posts a banned word
**Why:** ModMate's role is below that member's highest role, so Discord won't let
the bot delete their messages.
**Fix:**
1. Open **Server Settings → Roles**.
2. Drag **ModMate** above the roles it should moderate, then click **Save Changes**.
3. Run **/rule test** with the phrase to confirm.
**Still stuck?** Run **/diagnose** and send the result to support.
Works in: 1.0+
```

**Result after 30 days (from the monthly review):** tickets per 100 new servers fell from 14 to 6; rows 1, 2 and 6 now get a link reply in under a minute. Row 2 also triggered a product fix: 1.1 posts "I can't moderate @Role — move my role above it" in the mod log the first time it fails — the best FAQ entry is the one the product makes unnecessary.

### Worked example 2 — CLI tool docs (imgshrink)

- `imgshrink --help` lists every flag with a one-line description and an example; generated from the flag definitions so it can't drift.
- README: one-line promise, install (download binary or package manager), a 3-command quick start, exit codes table, "Safety: never overwrites originals" section, link to the changelog.
- CI job runs every command in the README's quick start against `testdata/` and fails if the exit code isn't 0 — the README is tested like code.
- FAQ seeded from the first week's issues: "HEIC files are skipped" (with the stderr message users see), "Why is output larger than input for some PNGs?".
- `docs/RELEASING.md` lists the cross-compile, checksum and release-notes steps used in [[Finishing, Shipping and Killing Projects]] (example C).

See [[CLI Tools Build Guide]] for flag and exit-code conventions.

## Pitfalls
- **Docs site before README.** Weeks of tooling for three pages.
- **Mixed doc types.** A tutorial full of reference tables.
- **Screenshots that don't match the app.**
- **Error codes without actions.**
- **Private notes published** from the vault by accident. Publish from a separate folder.
- **Choosing a generator in maintenance mode** for a new site without a migration plan.

- **Hand-maintained reference docs.** Command, flag and settings references drift; generate or test them.
- **No ARCHITECTURE.md.** Agents (and future you) re-derive the structure every session and guess invariants wrong.

## Checklist
- [ ] README with promise, GIF, install, quick start, FAQ, privacy, support, licence
- [ ] LICENSE and CHANGELOG present
- [ ] SECURITY.md for anything handling secrets
- [ ] Empty states and error messages reviewed
- [ ] Help menu: guide, changelog, feedback, log folder
- [ ] Quick start tested on a clean machine
- [ ] RELEASING.md and CLAUDE.md / AGENTS.md exist for future you and agents
- [ ] Every screenshot has alt text
- [ ] Top 5 support questions each have a linkable FAQ entry

## FAQ

**Do I need a docs site for my first release?**
No. A README (or website "about" section), good in-app help and a single FAQ page cover most small apps. Move to a docs site when you pass about 20 how-tos, add a plugin/API, or get contributors.

**Which docs generator should a new project pick in late 2026?**
In a JS/TS stack, Docusaurus (mature, 3.x) or Starlight (Astro, fast, still pre-1.0 — **unverified** whether it has reached 1.0). Avoid starting new sites on Material for MkDocs, which is in maintenance mode; its team points new work at Zensical.

**Should docs live in the repo or in a wiki/Notion?**
In the repo (`/docs`), so they change in the same pull request as the code and AI agents can read them. A wiki drifts because nobody updates it when shipping.

**Can an AI write my docs?**
It can draft them well from code, the changelog and support tickets. Review every claim: agents invent settings, menu paths and features that don't exist. Follow the steps on the real app before publishing.

**How do I write docs for a closed-source paid app?**
The same ladder applies; the README becomes a public "about" or help page on your site. Keep a private `docs/` in the repo for RELEASING, decisions and known issues.

**What belongs in a SECURITY.md for a security app (2FA, encryption, payments)?**
A private reporting channel, response time, supported versions, and a link to a "how your data is protected" explanation page. See [[Security Apps MOC]] and [[Selling a Security App]] for what buyers expect.

**How many FAQ entries should I start with?**
Three to eight, written from real questions (beta feedback, Discord, Reddit threads about similar tools). Don't invent questions nobody asked.

**Do Roblox games need documentation?**
Players don't read docs, so put the help inside the game: tutorial steps, tooltips and a short "How to play" panel. Keep a Discord FAQ channel and a developer `docs/` for your own systems ([[Roblox Development MOC]]).

**Is llms.txt worth adding?**
For a docs site, it's a few minutes and harmless. Treat it as a bonus, not a substitute for clear pages; adoption by assistants is uneven.

**How long should ARCHITECTURE.md be?**
One screen to two: modules, data, three key flows, invariants. If it needs more, link to ADRs for the reasons behind decisions.

## Unverified / changes fast
- Material for MkDocs support end date: the project's announcement said critical fixes through 2026-11-05 (now passed); a later package release notice (mkdocs-material 9.8.0) lists 2027-05-05. Check the project before relying on either. (re-checked 2026-11-28)
- Docusaurus current stable: 3.10.x per the project changelog (checked 2026-11-28; minor versions move often).
- MkDocs 2.0 is in pre-release and, per the Material team (2026-02), will break existing Material projects; community forks (MaterialX, ProperDocs) exist — **unverified** how well they are maintained.
- Starlight's exact current version (0.41 seen in 2026-06; may be later) and whether it has reached 1.0.
- Zensical maturity and plugin compatibility change quickly.

- llms.txt is a community proposal (llmstxt.org); which assistants and crawlers read it is not confirmed.
- discord.js `toJSON()` output shape and option type numbers in the generator script are from general knowledge; check against the discord.js and Discord API docs.

## Real-world references
- [[Reading List - Books for App and Game Developers]] — books on technical writing and product craft.
- [[Blogs, Newsletters and Communities]] — where docs-heavy indie products share their support setups.
- [[Official Documentation Directory]] — examples of well-structured platform docs to imitate.
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] — Build Kit templates for the agent-facing docs.
- [[Release Readiness Checklist - Any App]] — Build Kit checklist that includes docs and release notes.
- Diátaxis — https://diataxis.fr/ (the four doc types, with examples).
- GOV.UK style guide — https://www.gov.uk/guidance/style-guide (plain-English rules that suit user docs).
- Google developer documentation style guide — https://developers.google.com/style (reference for wording, UI labels, procedures).

## Sources
- https://diataxis.fr/ — Diátaxis types
- https://www.diataxis.fr/start-here/ — Diátaxis overview
- https://ubuntu.com/blog/diataxis-a-new-foundation-for-canonical-documentation — Canonical adoption
- https://docusaurus.io/docs — Docusaurus
- https://squidfunk.github.io/mkdocs-material/blog/2025/11/05/zensical/ — Zensical announcement, Material maintenance (checked 2026-11)
- https://github.com/squidfunk/mkdocs-material/issues/8523 — maintenance period and fixes through 2026-11-05 (checked 2026-11)
- https://astro.build/blog/whats-new-june-2026/ — Starlight 0.41 (checked 2026-11)
- https://blog.logrocket.com/starlight-vs-docusaurus-building-documentation — comparison
- https://docusaurus.io/changelog — Docusaurus 3.10.x current stable (checked 2026-11-28)
- https://squidfunk.github.io/mkdocs-material/blog/2026/02/18/mkdocs-2.0 — MkDocs 2.0 pre-release and its impact on Material (checked 2026-11-28)
- https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation — AGENTS.md as an AAIF founding project, 2025-12-09 (checked 2026-11-28)

## Related
- [[Customer Support and Refunds Playbook]]
- [[Versioning, Changelogs and Release Notes]]
- [[First-Time User Experience]]
- [[Open Source, Closed Source and Licences]]
- [[Product & Process MOC]]

- [[Modularity and Dependency Management]] — what ARCHITECTURE.md describes
- [[First-Time User Experience]] — docs users actually see in games and apps

