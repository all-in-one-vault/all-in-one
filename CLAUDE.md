# How AI assistants use this vault

This folder is the **All-in-One** Obsidian vault: a reference library for building apps, programs, websites,
tools, bots and Roblox games. If you are an AI assistant (Claude Code, Cursor, etc.) helping someone build
something, use it like this.

## This copy belongs to the person using it
- It's their own private copy: nothing added or changed here reaches anyone else's vault.
- **Read and cite freely.** Add notes, lessons, fixes and project plans when they ask, or when something worth
  keeping comes up while building (say what you saved). Put new notes in `My Notes/` unless they choose another
  place; that folder is easy to carry over when they update to a new version.
- Edit or delete the original notes only when they ask you to. Follow [[Note Standard - AI Reference Format]]
  for anything you add, and never store passwords, keys, tokens or other secrets in the vault.
- If a shared note looks wrong or out of date, fix it in their copy if they want, and tell them so they can
  suggest the fix to the vault's maintainers too (see `Start Here.md`).

## Before building
- Use the vault as a knowledge source, not a script: think for yourself, combine notes from any section, and depart from templates, prompts, tracks or default choices whenever the project needs something different (say why). Building something no reading path or track covers? Search the vault for each part of it (UI, data, auth, testing, selling...) and build from those notes.
0. If the `all-in-one-vault` MCP tools are connected (see `AI Tools/AI Tools Setup.md`), use them: `get_reading_path` → `search_notes` → `get_note`. Otherwise read the files as below.
1. Read `Start Here.md`, then `Notes/AI Reference Guide.md`. Follow the reading path for the kind of thing being built.
2. Use `AI Index.md` (one line per note: title, summary, use-when) to find any other note.
   Read a note's frontmatter `summary` and its TL;DR first; read the rest only if it's relevant.
3. Start new projects from a runnable folder in `Starters/` (see `Starters/Starters Index.md`) or the templates in `Notes/AI Build Kit/`, follow its coding conventions and
   definition-of-done checklists, and look up errors in its "Errors and Fixes" notes.
4. For real examples and authoritative facts, use `Notes/Reference Library/` (open-source repos to study —
   check the licence before copying code — official docs, standards, platform policies, case studies,
   postmortems, algorithms and UI component specs). Cite the source link when you rely on one.
5. Check anything listed under "Unverified / changes fast" and anything with a price, version or policy
   before relying on it. Each note's `verified:` date says when it was last checked.
6. Ask the person what they're building, for which platforms, in which languages, and where they live and
   sell (tax and privacy rules differ by country). The examples in the notes are varied on purpose; none of them is the main project.
7. Never paste passwords, API keys or other secrets into code or notes; use placeholders and environment variables.
8. Ready-made prompts and day-by-day plans are in `Notes/Prompts and Tracks/`; finished example projects are in `Examples/`.
