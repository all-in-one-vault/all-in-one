---
created: 2026-11-28
updated: 2026-12-08
tags: [vault, changelog]
source: claude-chat
type: guide
summary: "What changed in each version of the All-in-One vault, newest first."
use-when: ["checking which version you have", "seeing what's new after an update"]
level: beginner
---

# 📜 Changelog

Your version is shown at the top of [[Start Here]] and at the bottom of [[Home]]. To update, follow *Updating to a new version* in [[Start Here]].

## v1.2 · 2026-12-08
- **Join the community:** the Discord is live at [discord.gg/qy4UKKuRJv](https://discord.gg/qy4UKKuRJv). The Home button, the badge on the graph and new tabs, and the *Suggest a fix* button all open it now.
- **Fixed:** the *Level up · Craft* cards on [[Home]] showed raw code instead of cards.
- **Fixed:** note titles no longer appear twice at the top of every note.
- **Fixed:** the new-tab screen now shows the real version number.
- **Better Discord notes, tested on a real server:** [[Setting Up a Discord Server with an AI Assistant]] has new pitfalls from a live build (bot role position, AutoMod regex limits); the discord.py moderation walkthrough and the ticket system note have tips from building a full security and support bot in Python.

## v1.1 · 2026-12-02
- **New-version notice:** the vault now tells you when a newer version is released, with a link to download it. It checks GitHub up to twice a day, sends nothing about you and never changes your files. Turn it off, or check by hand, in Settings → All-in-One Community (or the command "Check for a new version of the vault").
- **Your copy is fully yours:** edit any note, add your own, and let your AI save what it learns. New `My Notes` folder for your own notes; copy it across when you update. Nothing you change reaches anyone else.
- **AI tools can save notes:** the MCP server has a new `add_note` tool that saves lessons into `My Notes` (it never overwrites a note unless asked and refuses keys and tokens).
- **On GitHub:** [all-in-one-vault/all-in-one](https://github.com/all-in-one-vault/all-in-one). Suggest fixes and new notes with an issue or pull request; see [[CONTRIBUTING]].

## v1.0 · 2026-11-28
First public release.
- **760+ notes in 22 sections:** Roblox, web, desktop, mobile, indie games, bots and extensions, AI-powered apps, selling, architecture, languages, testing, backend, product, UI design, UI references, player psychology, app teardowns, tools and assets, gaming utilities, security apps, the AI Build Kit and the Reference Library.
- **AI Build Kit:** 31 project templates (including SvelteKit 3, Python FastAPI, discord.py, Discord Activity, Cloudflare Workers, Blazor, Rust CLI, Python CLI, Obsidian, Stream Deck and Avalonia), 460+ code recipes, about 680 error fixes, CLAUDE.md and AGENTS.md templates, a premium UI polish pass and ship checklists.
- **Discord bots (16 notes):** feature catalogue, teardowns of 15 top bots, economy and minigames, levelling, tickets, AI bots, music under DAVE, an OAuth2 dashboard, a large-bot operations runbook, a full discord.py build, command and Components V2 design, architecture and scaling, security, monetisation, Activities and a full tested build walkthrough.
- **Sleek UI references:** written rebuild specs for about 800 reference screens across web, SaaS, landing pages, desktop, mobile, games, Roblox and bot dashboards (layout, colours, type, components and build hints; the screenshots themselves stay out of the shared copy for copyright), plus the patterns that make a UI feel premium.
- **Quality layer in every section:** "What great looks like" checklists, common AI mistakes, second worked examples across project types, and facts re-checked on 2026-12-01.
- **Reference Library:** about 450 open-source repos to study, official docs, standards, store rules, case studies and postmortems.
- **Every note:** a summary, a TL;DR, a worked example, an FAQ, pitfalls, unverified items, sources and real-world references.
- **Roblox:** 17 beginner-to-launch notes, including your first game in a weekend, genre playbooks, pets and eggs, leaderboards, anti-exploit and marketing on TikTok.
- **Connect your AI:** an MCP server (`AI Tools/`) lets Claude Code, Cursor, Claude Desktop and VS Code search and read the vault themselves, plus a Claude Code skill.
- **31 runnable starter projects** in `Starters/` (23 built and tested on 2026-12-02), **4 example projects** with screenshots in `Examples/`.
- **Prompt library and guided tracks:** kickoff, build/review/fix and launch prompts; six phase-by-phase tracks for building with an AI agent (Discord bot, Roblox game, SaaS, mobile app, indie game, Windows desktop tool), each with a session prompt, a 'you do this' list and a check gate per phase.
- **Build maps:** 17 visual canvas flowcharts, one per kind of project.
- **Community:** Join the Discord badge on Home, the graph and new tabs; a *Suggest a fix* button on every note.
- **Licence:** notes CC BY-NC 4.0, code MIT; credits for the bundled theme and plugins.
- **AI tool support:** `CLAUDE.md` and `AGENTS.md` tell AI tools how to use and add to the vault, and [[AI Index]] lists every note in one line each.

## Related
- [[Start Here]] · [[Home]]
