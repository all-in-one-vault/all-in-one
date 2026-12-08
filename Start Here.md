---
created: 2026-11-28
updated: 2026-12-02
tags: [vault, start]
source: claude-chat
type: guide
summary: "Welcome page: what this vault is, how to find your way around, how to use it with an AI assistant, and the first-time setup."
use-when: ["opening the vault for the first time", "showing someone how to use the vault", "an AI assistant needs to know how the vault works"]
level: beginner
---

# 🚀 Start Here

**Version:** <!--aio-version-->v1.2 · 2026-12-08<!--/aio-version--> · see [[Changelog]] for what's new.

> [!summary] Welcome, builder
> - This vault is a **free, giant knowledge base for making things**: apps, programs, websites, tools, bots and Roblox games. It covers ideas, design, code, testing, shipping and selling.
> - It works **on its own** (read it like a wiki) and **with AI** (point Claude Code, Cursor or another AI tool at this folder and it can look up the right notes as it builds).
> - Every note follows the same layout: a summary and a TL;DR at the top, then the details, a worked example, an FAQ, pitfalls and sources.

## 1. First-time setup (2 minutes)
1. **Open the folder as a vault** in [Obsidian](https://obsidian.md) (free): *Open folder as vault* → pick this folder.
2. When Obsidian asks, choose **Trust author and enable plugins**. The look (space theme, coloured sections, glowing graph, folder icons) comes from the included theme, CSS snippets and plugins:
   - Theme: **Nebula**. CSS snippets: the `*-galaxy.css` files in `.obsidian/snippets`.
   - Plugins: **Homepage** (opens [[Home]] on launch), **Iconize** (folder icons), **Style Settings**, **New 3D Graph**, **All-in-One Rainbow Threads** (colours the graph's links) and **All-in-One Community** (the Discord badge, the *Suggest a fix* button and the new-version notice). Credits: [[Credits and Licences]].
3. If something looks plain, go to *Settings → Appearance*: check the theme is **Nebula** and the CSS snippets are switched on. Then reload Obsidian (*Ctrl/Cmd + P → "Reload app without saving"*).
4. Open the **graph view** (*Ctrl/Cmd + G*) to see every section as its own coloured galaxy. For the 3D version, use *Ctrl/Cmd + P → "New 3D Graph: Open 3d graph"*.

## 2. Find your way around
| I want to… | Go to |
|---|---|
| Make my first Roblox game | [[Your First Roblox Game in a Weekend]] → [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] |
| Build a bigger Roblox game | [[Roblox Development MOC]] → [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] → [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] |
| Get players for my Roblox game | [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]] → [[Thumbnails, Icons and the Game Page]] |
| Build a website | [[Web Development MOC]] → [[Build a Website Start to Finish]] |
| Make a desktop app | [[Desktop App Engineering MOC]] → [[From Zero to Shipped Walkthrough]] |
| Make a mobile app | [[App Development MOC]] → [[Mobile App Build Walkthrough with Expo]] |
| Make an indie game | [[Game Engines & Gamedev MOC]] → [[Build a Small Game Start to Finish in Godot]] |
| Build a great Discord bot | [[Discord Bot Features That Make a Great Bot]] → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] → [[Template - Discord Bot]] or [[Template - discord.py Bot]] |
| Make my app look sleek and premium | [[What Makes a UI Feel Sleek - Patterns and Recipes]] → [[Premium UI Polish Pass - Checklist per Platform]] → [[UI References MOC]] |
| Make a bot, extension, CLI or plugin | [[App Types Playbook MOC]] |
| Start from a ready-made project | [[AI Build Kit MOC]] (31 templates, file by file) |
| Fix an error | The **Errors and Fixes** notes in [[AI Build Kit MOC]] |
| Find real examples to learn from | [[Reference Library MOC]] |
| Decide what to build | [[Finding App Ideas]] → [[Validating App Ideas]] → [[Feature Ideas Bank]] |
| Sell what I made | [[Selling Apps MOC]] |
| See everything | [[AI Index]] (one line per note) or [[Home]] |

## 3. Use it with an AI assistant
- **Best: connect the vault's search tools.** Follow [[AI Tools Setup]] (2 minutes) so Claude Code, Cursor, Claude Desktop or VS Code can search and read notes themselves. Claude Code users can also install the included skill.
- **Prompts ready to paste:** [[Prompts and Tracks MOC]] has kickoff, build/review/fix and launch prompts for every kind of project.
- **Claude Code / Cursor / Copilot / Windsurf:** open your project, then add this vault folder to the workspace (or copy it next to your project). Tell the AI:
  > *"Read `Start Here.md` and `Notes/AI Reference Guide.md` in the vault, then help me build ___. Follow the matching template and checklists."*
- **Chat apps (Claude, ChatGPT):** paste or upload the notes that matter. Start with [[AI Reference Guide]], then the notes its reading path lists for your project.
- The AI should check anything marked **unverified** and anything with a price, version or policy before relying on it. The `verified:` date at the top of each note says when it was last checked.
- `CLAUDE.md` (for Claude Code) and `AGENTS.md` (for Cursor, Copilot, Codex, Windsurf and others) tell your AI how to use the vault, and that it must only read it.

## 4. Tools that come with the vault
- 📦 **Starter projects** ([[Starters Index]]): copy a folder and run it — Discord bots, Roblox (Rojo), Next.js, Astro, SvelteKit, Expo, Flutter, Godot, Unity, Tauri, Electron, WPF, Avalonia, CLIs, extensions and more.
- 🧭 **Guided tracks**: phase-by-phase plans for building with an AI agent, like [[Track - Ship a Discord Bot with AI]] or [[Track - Build Your First Roblox Game with AI]] (all in [[Prompts and Tracks MOC]]).
- 🗺️ **Build maps** ([[Build Maps]]): visual flowcharts of what to read, in order, for each kind of project.
- 🖼️ **Examples** ([[Examples Gallery]]): small finished projects built only from the vault, with screenshots.
- 💬 **Suggest a fix**: every note has a small button (bottom right) that copies the note's name and opens the Discord, so you can report a mistake or idea in seconds.

## 5. Good to know
- **Examples:** notes use many different kinds of project to show ideas (Roblox games, Discord bots, habit apps, SaaS tools, desktop tools, indie games, extensions and CLIs). None of them is the "main" project; swap in your own.
- **Code:** code blocks say whether they were compiled, run or tested. "Not run — check before use" means it's a careful sketch, so test it before shipping.
- **Not advice:** the selling, tax and legal notes are general information, not legal or financial advice. They compare regions (such as the UK, US and EU) rather than assuming one country. Check the rules where you live.
- **Dates:** facts were researched in November 2026. Tech moves fast, so re-check versions, prices and store rules.
- **Your copy is yours, and it's private.** Edit any note, add your own, and let your AI save what it learns. Nothing you add or change ever reaches anyone else's vault. Put your own notes in the `My Notes` folder so they're easy to keep when you update. Want a fix in the shared vault for everyone? Suggest it in the Discord or on GitHub.
- **Found a mistake or have an idea that would help everyone?** Suggest it in the Discord, or on [GitHub](https://github.com/all-in-one-vault/all-in-one) with an issue or pull request (see [[CONTRIBUTING]]). Only the maintainer merges changes; good additions go into the next version for all users.

## 6. Community
- **[Join the Discord](https://discord.gg/qy4UKKuRJv)** to share what you build, ask questions, suggest notes and get updates. The badge on the graph and new-tab screens links there too.
- **Licence:** notes are CC BY-NC 4.0 (share with credit, don't sell); code is MIT (use it in your own products). See [[LICENSE]] and [[Credits and Licences]].

## 7. Updating to a new version
New versions are announced in the Discord and published on [GitHub](https://github.com/all-in-one-vault/all-in-one/releases). The vault also tells you itself: when a newer version is out, a notice appears with a link to it (it checks GitHub up to twice a day, sends nothing about you, and never changes your files). Turn it off or check by hand in Settings → All-in-One Community. Your version number is at the top of this page, and [[Changelog]] lists what changed in each one.
1. Download the new zip.
2. Close Obsidian.
3. Rename the old vault folder to something like `All-in-One (old)`.
4. Unzip the new version where the old one was, then copy the `My Notes` folder from the old vault into the new one.
5. Open Obsidian. If it can't find the vault, choose *Open folder as vault* and pick the new folder.

Things to know:
- **Your own notes come with you** only if you copy `My Notes` across (step 4). Changes you made to the original notes are replaced by the new version, so put anything you want to keep in `My Notes`.
- **Obsidian settings reset to the defaults:** theme, snippets, plugins and graph colours. If you changed any of them, change them again after updating.
- **AI tools need nothing extra.** If your project's workspace points at the vault folder, it picks up the new notes automatically. If the folder name changed, point it at the new folder.

## Related
- [[Home]] · [[Changelog]] · [[AI Reference Guide]] · [[App Building Hub]] · [[Note Standard - AI Reference Format]] · [[AI Index]]
