---
created: 2026-12-02
updated: 2026-12-02
tags: [examples]
source: claude-chat
cssclasses: [sec-buildkit]
type: moc
summary: "Four finished mini projects built only by following vault notes (Astro landing page + waitlist, discord.js Components V2 bot, Python Typer + Rich CLI, Phaser 4 arcade game), each with full source, test results and screenshots."
use-when: ["you want proof the vault's notes produce working software", "you want a finished reference project to copy from before starting a new one", "checking what a polished result of a template note looks like"]
---

# Examples Gallery

> [!summary] TL;DR
> - Four small but finished projects in `Examples/`, each built **only** from the notes listed with it, then run, tested and screenshotted on **2026-12-02** (Windows 11, Node 26.13.1, Python 3.15.0).
> - Each folder has full source, a README (notes followed, how to run, what was and wasn't tested) and a `screenshots/` folder. Dependencies and build output were deleted to keep the vault small: run `pnpm install` / `uv sync` first.
> - Mistakes found in the notes while building were fixed in those notes (see "What building these taught the vault" below).

## 1. Orbitask — landing page + waitlist (Astro 7 + Tailwind v4)
![[example-landing-desktop.png]]
![[example-landing-phone.png|260]]

**What it shows:** a sleek dark/light marketing page with a working waitlist (Zod-validated email, honeypot, rate limit, JSON store, pending/error/success/already-joined states, no-JS fallback), a themed HTML mock of the product, a styled 404 and a privacy page. 10/10 Playwright checks pass, including axe in both themes and no horizontal scroll at 320 px.

**Notes used:** [[Build a Website Start to Finish]] · [[Template - Astro Marketing Site]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Premium UI Polish Pass - Checklist per Platform]]
**Source:** [[landing-waitlist/README|Examples/landing-waitlist]]

## 2. Orbit Helper — Discord bot (discord.js 14.28 + TypeScript)
![[example-discord-poll.png]]
![[example-discord-profile.png]]

**What it shows:** Components V2 `/poll` with live bars and an End poll button, `/remind` stored on disk so it survives restarts (with a Cancel button), ephemeral `/profile` cards with avatar alt text, and human error messages. 22 unit tests pass. **The images are labelled previews**: the bot's real message JSON rendered in a Discord-like page, because the bot was not connected to Discord.

**Notes used:** [[Template - Discord Bot]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bots Build Guide]] · [[Premium UI Polish Pass - Checklist per Platform]]
**Source:** [[discord-bot/README|Examples/discord-bot]]

## 3. repocheck — project health checker (Python 3.15, Typer + Rich)
![[example-cli-check-fail.png]]
![[example-cli-check-pass.png]]

**What it shows:** a CLI that scores a project folder (README, licence, tests, CI, lockfile, secret files not git-ignored, big files, TODOs), prints an outcome line, a status table and a "Fix next" list, or `--json`; exit codes 0/1/2 and `--strict` for CI. 15 tests, ruff and mypy strict clean; the wheel runs through `uvx`. Screenshots are Rich `save_svg` output turned into PNG with Playwright.

**Notes used:** [[Template - Python CLI Package]] · [[Terminal and TUI Interface Design]] · [[CLI Tools Build Guide]]
**Source:** [[cli-tool/README|Examples/cli-tool]]

## 4. Comet Catcher — one-screen arcade game (Phaser 4 + Vite + TypeScript)
![[example-game-play.png]]
![[example-game-hit.png]]

**What it shows:** catch stars, dodge meteors, chain a combo multiplier. Juice from the notes: trauma screen shake, 90 ms hit-stop, particle bursts, squash and stretch, number pops, counter count-up, pitch-varied synthesised sounds, a limited flash, and toggles for shake (off by default under reduced motion) and sound. No asset files at all. Played by a demo autopilot for the screenshots with no console errors.

**Notes used:** [[Browser Games with Phaser 4 and HTML5 Canvas]] · [[Game Feel and Juice]] · [[Premium UI Polish Pass - Checklist per Platform]]
**Source:** [[web-game/README|Examples/web-game]]

## How to use these
- **Starting something similar:** copy the folder, then follow the template note it came from; the README lists every note it used.
- **Reviewing AI-built work:** compare against the "Tested on" section of each README: it says what was checked and what wasn't.
- **Re-making screenshots:** every project has a script (`pnpm screenshots` or `scripts/capture.py`). Playwright is pinned to 1.64.1 because that matches the Chromium already installed on the build machine; with a newer Playwright run `npx playwright install chromium` first.

## What building these taught the vault (fixed in the notes, 2026-12-02)
- [[Template - Astro Marketing Site]]: a server route that imports `node:*` or uses `process` fails `astro check` until `@types/node` is added; the Cloudflare adapter has no writable disk, so a waitlist needs KV/D1 (or the Node adapter for local runs).
- [[What Makes a UI Feel Sleek - Patterns and Recipes]]: the muted grey `#71717A` passes 4.5:1 on `#FAFAFA` but fails (4.32:1) on a tinted glass header; use the secondary text colour there.
- [[Template - Python CLI Package]]: ran on Python 3.15.0 too; ruff's `S105` flags an enum member `PASS = "pass"`; `app(args, standalone_mode=False)` returns the exit code; Rich's `save_svg` has no width/height, so size it before screenshotting.
- [[Template - Discord Bot]]: `logger.ts` imports `env.ts`, so unit-tested modules must not import the logger (env validation exits the test run). [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]: the CV2 builder code now type-checks on 14.28.1.
- [[Browser Games with Phaser 4 and HTML5 Canvas]]: Phaser 4 types `physics.add.image().body` as nullable; `Graphics.clear()` resets the fill style; pnpm 12 lists phaser as "awaiting approval: skills"; on Windows, start `vite preview` without a shell or a stale server keeps serving old builds to screenshot scripts.

## Related
- [[App Building Hub]] · [[AI Build Kit MOC]] · [[Starters Index]] · [[Definition of Done Checklists per App Type]]
