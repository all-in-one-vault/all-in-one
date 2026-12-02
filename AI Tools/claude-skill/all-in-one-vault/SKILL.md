---
name: all-in-one-vault
description: Use the All-in-One vault (a reference library of 700+ notes for building Discord bots, Roblox games, web apps and SaaS, mobile and desktop apps, indie games, browser extensions, CLIs and AI-powered apps) whenever the user asks to plan, build, review, polish, price or launch software, a game or a bot. Covers stack choices, templates, code recipes, error fixes, UI references, testing, security, selling and launch.
---

# Using the All-in-One vault

The vault is the user's own private copy of a reference library. Read and cite it freely. Save new notes and lessons to its `My Notes/` folder (with the `add_note` MCP tool when available) when the user asks or something is worth keeping; edit the original notes only when asked. Never store secrets in it.

## How to find what you need
1. If the `all-in-one-vault` MCP tools are available, use them:
   - `get_reading_path(build_type)` first (e.g. "discord bot", "roblox game", "web app", "mobile app", "windows desktop", "indie game", "browser extension", "cli", "ai feature").
   - `search_notes(query)` for specific topics, then `get_note(title, heading?)`. For long notes read `TL;DR`, then only the sections you need (`What great looks like`, `Worked example`, `Common AI mistakes`, `Pitfalls`).
   - `list_starters()` to find a runnable starter project.
2. Without the MCP tools, read the vault files directly: `Start Here.md`, `Notes/AI Reference Guide.md` (reading paths, default stack choices, hard rules), and `AI Index.md` (one line per note) to find notes by title.

## How to build with it
Use the vault as a knowledge source, not a script: think for yourself, combine notes from any section, and depart from templates, prompts, tracks or default choices whenever the project needs something different (say why). Building something no reading path or track covers? Search the vault for each part of it (UI, data, auth, testing, selling...) and build from those notes.

1. Identify the build type and read its reading path, plus the "Every build (read first)" list in the AI Reference Guide.
2. Use the guide's **Default choices** unless the user asks otherwise; say when you depart from them.
3. Start from the matching `Template - …` note in the AI Build Kit, or copy the folder from `Starters/` when one exists.
4. Follow the section notes for each feature. Check each note's **What great looks like** list and **Common AI mistakes** table before you call a feature done.
5. Before finishing, pass `Definition of Done Checklists per App Type`, `Release Readiness Checklist - Any App` and, for anything with a UI, `Premium UI Polish Pass - Checklist per Platform`.

## Trust rules
- Code labelled **"Not run — check before use"** is a careful sketch: compile, run and test it. Code labelled as run says what ran and when.
- Facts marked **unverified**, and any price, version, limit or policy, can be stale. Check the note's `verified:` date and confirm with the official source before relying on it.
- When the vault and current official docs disagree, follow the docs and tell the user which note looks out of date.
- Prompt ideas for each stage are in `Notes/Prompts and Tracks/` (kickoff, build/review/fix, launch).
