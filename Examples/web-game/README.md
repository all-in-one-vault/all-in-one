---
created: 2026-12-02
updated: 2026-12-02
tags: [examples, gamedev, phaser]
source: claude-chat
cssclasses: [sec-buildkit]
type: example
summary: "Example project: Comet Catcher, a one-screen Phaser 4 + Vite + TypeScript arcade game with juice (trauma shake, hit-stop, particles, squash, number pops, pitch-varied synth SFX) and accessibility toggles."
use-when: ["you want a finished reference for a small web game", "checking how the Phaser and game-feel notes turn into real code"]
---

# Comet Catcher — one-screen arcade game (example)

Move the ship, catch falling stars, dodge meteors. Catches chain into a combo multiplier (×2 every 5, up to ×5); three hits and it's over. All art is drawn in code and all sounds are synthesised, so there are **no asset files or licences** to track. Part of the [[Examples Gallery]].

![Gameplay: a catch with sparks and a +20 pop](screenshots/example-game-play.png)

| Menu | Meteor hit (flash, debris, blink) | Game over |
|---|---|---|
| ![Menu](screenshots/example-game-menu.png) | ![Hit moment](screenshots/example-game-hit.png) | ![Game over with count-up and new best](screenshots/example-game-over.png) |

Phone portrait (`screenshots/example-game-phone.png`): `Scale.FIT` letterboxes the 16:9 game, as the note's table says; a portrait layout would need its own 720×1280 size.

## Vault notes it follows
- [[Browser Games with Phaser 4 and HTML5 Canvas]] — Vite + TS setup, `base: "./"`, `Scale.FIT` + `CENTER_BOTH`, a start screen that unlocks audio, HUD in its own scene (shake never moves the UI), `visibilitychange` sleeps the loop and audio, versioned save with try/catch, pooled groups, keyboard (arrows + WASD) and touch.
- [[Game Feel and Juice]] — control feel (snappy acceleration, faster braking, banking), trauma shake (trauma², linear decay 1.5/s, smooth noise, max 14 px/2.5°), 90 ms hit-stop on hits only, particle bursts, 1.2/0.83 squash, number pops, counter count-up + bump, ±8 % pitch variance with pitch rising per combo, intensity tiers (catches never shake; hits and game over do), flash limited to 2 per second, shake toggle defaulting off under reduced motion.
- [[Premium UI Polish Pass - Checklist per Platform]] (game list) — pause from anywhere, sound on every action, shake toggle.

## Controls
← → or A D move · drag on touch · M mute · S screen shake on/off · P or Esc pause. `?demo&autostart` plays itself (used for screenshots); add `&reckless` to stop dodging.

## Run it
```bash
pnpm install        # Node 22+; pnpm 12 (it lists phaser under "awaiting approval: skills"; nothing to approve for the game to work)
pnpm dev            # http://localhost:5173
pnpm test           # Vitest: trauma, pitch, combo, spawn curve
pnpm build          # tsc --noEmit + vite build → dist/ (zip it for itch.io)
pnpm screenshots    # needs a build; serves dist/, plays the demo, saves PNGs, fails on console errors
```

## Tested on 2026-12-02
Windows 11, Node 26.13.1, Phaser 4.2.1, Vite 8.4.1, TypeScript 6.0.3, Playwright 1.64.1 (Chromium 1248).
- `pnpm build` clean (one 1.38 MB JS chunk, 362 KB gzipped — mostly Phaser). **`pnpm test` 5/5 passed.**
- `pnpm screenshots`: menu, demo gameplay to a 7-catch combo, a meteor hit, game over after three hits, phone portrait; **no console errors**.
- Found while testing: Phaser 4 types `physics.add.image().body` as nullable (needs a cast under `strict`); `Graphics.clear()` resets the fill colour, so the next shape drew black until the fill was set again.
- **Not tested:** audio by ear (headless), real touch devices, gamepads, Safari/Firefox, frame time on a mid-range phone.
