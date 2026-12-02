---
created: 2026-12-01
updated: 2026-12-02
tags: [web-development, gamedev, phaser, canvas, webgl, vite, typescript, html5-games]
source: claude-chat
cssclasses: [sec-webdev]
type: walkthrough
summary: "Build and ship a 2D browser game: engine picker (Phaser 4, PixiJS 8, Kaplay, Excalibur, Three.js, Godot web export), a Vite + TypeScript Phaser 4 project with scenes, arcade physics, input, responsive scaling and DPR, asset atlases, audio unlock, saves, a plain-canvas fixed-timestep loop, performance budgets, mobile touch controls, and publishing to itch.io, web portals, a PWA or a Discord Activity."
use-when: ["making a 2D game or interactive toy that runs in the browser", "choosing between Phaser, PixiJS, Kaplay, Three.js or a Godot web export", "setting up Phaser 4 with Vite and TypeScript", "fixing blurry canvas, wrong scaling or no sound on mobile", "publishing an HTML5 game to itch.io, Poki, CrazyGames or as a Discord Activity"]
stack: [phaser, typescript, vite, canvas, webgl, pixijs, pwa]
level: intermediate
verified: 2026-12-01
---

# Browser Games with Phaser 4 and HTML5 Canvas

> [!summary] TL;DR
> - **2D game with physics, scenes, tilemaps → Phaser 4** (4.0 "Caladan" released 2026-04-10; 4.2.x by July 2026; API almost identical to Phaser 3). **Rendering-only 2D, you build the game layer → PixiJS 8.** **Tiny jam game / teaching → Kaplay.** **3D → Three.js or Babylon.js.** Already in Godot → **Godot web export** (bigger download, slower start).
> - Project: **Vite + TypeScript**, one scene per screen (Boot → Preload → Menu → Game → UI overlay), assets in **texture atlases**, audio as **OGG + M4A** (or WebM/Opus + M4A) pairs.
> - Make it crisp and responsive: Phaser `Scale.FIT` (or `RESIZE` for full-screen UIs), `pixelArt: true` for pixel art, CSS `image-rendering: pixelated`, and respect `devicePixelRatio` for plain canvas.
> - **Audio only starts after a user gesture**; put a "Click to play" screen first. Pause on `visibilitychange`.
> - Fixed timestep for game logic, render with interpolation; keep the main thread under ~8 ms per frame on mid phones. First load under ~5 MB for portals.
> - Ship to **itch.io** first (free, HTML5 zip upload), then portals (Poki, CrazyGames — their SDKs for ads/saves), a **PWA** for installs, or a **Discord Activity** for social play.

## Use this note when
- Building a web game, a playable demo for a Steam page, a game-jam entry, or an interactive toy on a landing page.
- Choosing a JavaScript game engine.
- Fighting blurry canvases, broken scaling, silent audio on iOS, or stutter.
- Wrong note? Engine choice across all platforms: [[Game Engine Picker]]. Generic game architecture: [[Game Architecture - Loop, Systems and ECS]] and [[Game Programming Patterns]]. Godot full build: [[Build a Small Game Start to Finish in Godot]]. Multiplayer: [[Multiplayer Netcode]]. Discord embedded games: [[Discord Activities, User Apps and the Embedded App SDK]]. Decorative web animation (not games): [[Animation and Cool Effects on the Web]].

## Engine picker

| Engine | Kind | Rendering | Size (min+gz, approx.) | Best for | Watch out |
|---|---|---|---|---|---|
| **Phaser 4** | Full 2D framework | WebGL (new renderer in v4), Canvas fallback | ~350 KB+ (tree-shaking limited) | Platformers, shooters, puzzle, arcade, tilemap RPGs | Large API; some v3 plugins need updates |
| **PixiJS 8** | 2D renderer + scene graph | WebGPU/WebGL | ~150–250 KB | Custom engines, card games, UI-heavy games, visual toys | No physics, scenes or audio built in (add Matter.js/Rapier, @pixi/sound) |
| **Kaplay** (Kaboom successor) | Small 2D framework | WebGL | small | Jams, prototypes, teaching | Less suited to large projects |
| **Excalibur** | TS-first 2D engine | WebGL | medium | TS developers wanting an ECS-ish engine | Smaller community |
| **Three.js** | 3D library | WebGL/WebGPU | ~150 KB+ | 3D toys, product viewers, simple 3D games | You build the game layer (physics: Rapier) |
| **Babylon.js** | 3D engine | WebGL/WebGPU | large | Full 3D games, editor, physics | Bigger download |
| **PlayCanvas** | 3D engine + cloud editor | WebGL/WebGPU | medium | Team 3D web games, ads | Editor is a hosted service |
| **Godot 4 web export** | Full engine | WebGL 2 | 20–40 MB+ (wasm) | Teams already in Godot | Slow first load; C# web export limited — check current status |
| **Unity WebGL** | Full engine | WebGL/WebGPU | large | Existing Unity games | Large builds, mobile browser weak |
| **Plain Canvas 2D** | No engine | Canvas 2D | 0 KB | Tiny games, learning, a hero-section toy | You write everything |

Decision:
- Want to ship a 2D game fast and in a browser first → **Phaser 4**.
- Game is mostly UI, cards, board, or you want full control → **PixiJS 8** + your own state machine.
- 3D → **Three.js** (small) or **Babylon.js** (batteries included).
- Need native PC/console builds too → build in Godot/Unity and treat web as a demo export. See [[Game Engine Picker]].

## Project setup: Phaser 4 + Vite + TypeScript

Not run — check before use. Node 24 LTS, Vite 8 assumed; Phaser publishes a Vite template (`npm create @phaserjs/game@latest`) that is the fastest start.

```bash
npm create vite@latest orb-dash -- --template vanilla-ts
cd orb-dash
npm i phaser@^4
npm i -D vite typescript
```

```text
orb-dash/
  index.html
  public/
    assets/
      atlas/sprites.png, sprites.json        # TexturePacker / free-tex-packer output
      audio/jump.ogg, jump.m4a, music.ogg, music.m4a
      tilemaps/level1.json                   # Tiled export
      fonts/press-start.woff2
  src/
    main.ts
    config.ts
    scenes/Boot.ts, Preload.ts, Menu.ts, Game.ts, Hud.ts, GameOver.ts
    objects/Player.ts, Coin.ts
    systems/save.ts, audio.ts, input.ts
  vite.config.ts
```

```ts
// vite.config.ts
import { defineConfig } from "vite";
export default defineConfig({
  base: "./",                     // relative paths so the zip works on itch.io and portals
  build: { target: "es2022", assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
});
```

```html
<!-- index.html -->
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Orb Dash</title>
    <style>
      html, body { margin: 0; height: 100%; background: #0b0f1a; overscroll-behavior: none; }
      #game { width: 100vw; height: 100dvh; display: grid; place-items: center; touch-action: none; }
      canvas { image-rendering: pixelated; } /* only for pixel-art games */
    </style>
  </head>
  <body>
    <div id="game"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

```ts
// src/main.ts — Not run — check before use. Phaser 4 keeps the v3 config shape.
import Phaser from "phaser";
import { Boot } from "./scenes/Boot";
import { Preload } from "./scenes/Preload";
import { Menu } from "./scenes/Menu";
import { Game } from "./scenes/Game";
import { Hud } from "./scenes/Hud";
import { GameOver } from "./scenes/GameOver";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,                // WebGL, falls back to Canvas
  parent: "game",
  backgroundColor: "#0b0f1a",
  pixelArt: true,                   // nearest-neighbour sampling, no anti-aliasing
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,         // keep aspect ratio, letterbox
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 480,                     // logical resolution
    height: 270,                    // 16:9; scales up crisply by integer factors at 1080p
  },
  physics: {
    default: "arcade",
    arcade: { gravity: { x: 0, y: 900 }, debug: import.meta.env.DEV },
  },
  input: { gamepad: true, activePointers: 3 },
  audio: { disableWebAudio: false },
  fps: { target: 60, smoothStep: true },
  scene: [Boot, Preload, Menu, Game, Hud, GameOver],
};

const game = new Phaser.Game(config);

// Pause everything when the tab is hidden (saves battery; required by most portals)
document.addEventListener("visibilitychange", () => {
  if (document.hidden) game.loop.sleep();
  else game.loop.wake();
});

export default game;
```

### Scenes

```ts
// src/scenes/Preload.ts — Not run — check before use.
import Phaser from "phaser";

export class Preload extends Phaser.Scene {
  constructor() { super("Preload"); }

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 100, height / 2, 0, 8, 0x7cf7ff).setOrigin(0, 0.5);
    this.add.rectangle(width / 2, height / 2, 204, 12).setStrokeStyle(1, 0xffffff);
    this.load.on("progress", (p: number) => (bar.width = 200 * p));

    this.load.setPath("assets/");
    this.load.atlas("sprites", "atlas/sprites.png", "atlas/sprites.json");
    this.load.tilemapTiledJSON("level1", "tilemaps/level1.json");
    this.load.image("tiles", "atlas/tiles.png");
    this.load.audio("jump", ["audio/jump.ogg", "audio/jump.m4a"]);
    this.load.audio("music", ["audio/music.ogg", "audio/music.m4a"]);
  }

  create() {
    this.anims.create({
      key: "run",
      frames: this.anims.generateFrameNames("sprites", { prefix: "player/run_", start: 0, end: 5, zeroPad: 2 }),
      frameRate: 12,
      repeat: -1,
    });
    this.anims.create({ key: "idle", frames: [{ key: "sprites", frame: "player/idle_00" }] });
    this.scene.start("Menu");
  }
}
```

```ts
// src/scenes/Menu.ts — the "click to start" screen also unlocks audio
import Phaser from "phaser";

export class Menu extends Phaser.Scene {
  constructor() { super("Menu"); }
  create() {
    const { width, height } = this.scale;
    this.add.text(width / 2, height / 2 - 30, "ORB DASH", { fontFamily: "monospace", fontSize: "32px", color: "#7cf7ff" }).setOrigin(0.5);
    const start = this.add.text(width / 2, height / 2 + 20, "Press any key / tap to start", { fontFamily: "monospace", fontSize: "12px" }).setOrigin(0.5);
    this.tweens.add({ targets: start, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });

    const go = () => {
      if (this.sound.locked) this.sound.unlock();     // Web Audio resume after gesture
      this.scene.start("Game", { level: "level1" });
      this.scene.launch("Hud");                       // UI in its own scene, drawn on top
    };
    this.input.keyboard?.once("keydown", go);
    this.input.once("pointerdown", go);
  }
}
```

```ts
// src/scenes/Game.ts — Not run — check before use.
import Phaser from "phaser";
import { loadSave, writeSave } from "../systems/save";

export class Game extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private coins!: Phaser.Physics.Arcade.Group;
  private score = 0;
  private touch = { left: false, right: false, jump: false };
  private coyoteMs = 0;
  private jumpBufferMs = 0;
  private touchJumpWasDown = false;

  constructor() { super("Game"); }

  create(data: { level: string }) {
    const map = this.make.tilemap({ key: data.level });
    const tiles = map.addTilesetImage("tiles", "tiles")!;
    const ground = map.createLayer("Ground", tiles, 0, 0)!;
    ground.setCollisionByProperty({ collides: true });

    const spawn = map.findObject("Objects", (o) => o.name === "spawn")!;
    this.player = this.physics.add.sprite(spawn.x!, spawn.y!, "sprites", "player/idle_00");
    this.player.setCollideWorldBounds(true).setSize(10, 14).setOffset(3, 2);
    this.physics.add.collider(this.player, ground);

    this.coins = this.physics.add.group({ allowGravity: false, immovable: true });
    map.filterObjects("Objects", (o) => o.type === "coin")?.forEach((o) =>
      this.coins.create(o.x!, o.y!, "sprites", "coin_00"),
    );
    this.physics.add.overlap(this.player, this.coins, (_p, coin) => {
      (coin as Phaser.Physics.Arcade.Sprite).disableBody(true, true);
      this.score += 10;
      this.events.emit("score", this.score);             // HUD scene listens
    });

    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12).setDeadzone(40, 30);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.createTouchControls();

    const save = loadSave();
    this.events.emit("best", save.best);
  }

  update(_time: number, deltaMs: number) {
    const body = this.player.body;
    const left = this.cursors.left.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.touch.right;
    const jumpPressed = Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.cursors.space!) || this.consumeTouchJump();

    // Horizontal movement with acceleration feels better than instant velocity
    const accel = 1200, maxSpeed = 140, drag = 1400;
    if (left) body.setAccelerationX(-accel);
    else if (right) body.setAccelerationX(accel);
    else { body.setAccelerationX(0); body.setDragX(drag); }
    body.setMaxVelocityX(maxSpeed);
    if (left || right) this.player.setFlipX(left);

    // Coyote time (jump shortly after leaving a ledge) and jump buffering (press slightly before landing)
    const onGround = body.blocked.down;
    this.coyoteMs = onGround ? 100 : Math.max(0, this.coyoteMs - deltaMs);
    this.jumpBufferMs = jumpPressed ? 120 : Math.max(0, this.jumpBufferMs - deltaMs);
    if (this.jumpBufferMs > 0 && this.coyoteMs > 0) {
      body.setVelocityY(-330);
      this.sound.play("jump", { volume: 0.5 });
      this.jumpBufferMs = 0;
      this.coyoteMs = 0;
    }
    // Variable jump height: release early to cut the jump
    if (!this.cursors.up.isDown && !this.touch.jump && body.velocity.y < -120) body.setVelocityY(-120);

    this.player.anims.play(Math.abs(body.velocity.x) > 10 && onGround ? "run" : "idle", true);

    if (this.player.y > this.physics.world.bounds.height - 4) this.gameOver();
  }

  private gameOver() {
    writeSave({ best: Math.max(loadSave().best, this.score) });
    this.scene.stop("Hud");
    this.scene.start("GameOver", { score: this.score });
  }

  private createTouchControls() {
    if (!this.sys.game.device.input.touch) return;
    const { width, height } = this.scale;
    const mk = (x: number, label: string, key: keyof typeof this.touch) => {
      const b = this.add.circle(x, height - 36, 22, 0xffffff, 0.15).setScrollFactor(0).setInteractive();
      this.add.text(x, height - 36, label, { fontSize: "16px" }).setOrigin(0.5).setScrollFactor(0);
      b.on("pointerdown", () => (this.touch[key] = true));
      b.on("pointerup", () => (this.touch[key] = false));
      b.on("pointerout", () => (this.touch[key] = false));
    };
    mk(40, "◀", "left");
    mk(100, "▶", "right");
    mk(width - 50, "▲", "jump");
  }

  private consumeTouchJump() {
    // Edge-detect touch jump so holding doesn't re-trigger
    const pressed = this.touch.jump && !this.touchJumpWasDown;
    this.touchJumpWasDown = this.touch.jump;
    return pressed;
  }
}
```

```ts
// src/scenes/Hud.ts — separate scene so the camera doesn't move the UI
import Phaser from "phaser";
export class Hud extends Phaser.Scene {
  constructor() { super("Hud"); }
  create() {
    const score = this.add.text(8, 6, "0", { fontFamily: "monospace", fontSize: "12px" });
    const best = this.add.text(8, 20, "", { fontFamily: "monospace", fontSize: "10px", color: "#9aa4b2" });
    const game = this.scene.get("Game");
    game.events.on("score", (s: number) => score.setText(String(s)));
    game.events.on("best", (b: number) => best.setText(`best ${b}`));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { game.events.off("score"); game.events.off("best"); });
  }
}
```

### Saves

```ts
// src/systems/save.ts — Not run — check before use.
type Save = { v: 1; best: number; muted: boolean; unlocked: string[] };
const KEY = "orb-dash.save";
const DEFAULT: Save = { v: 1, best: 0, muted: false, unlocked: ["level1"] };

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    const data = JSON.parse(raw);
    return data?.v === 1 ? { ...DEFAULT, ...data } : { ...DEFAULT };   // migrate here when v changes
  } catch {
    return { ...DEFAULT };   // private mode, quota, sandboxed iframe on a portal
  }
}

export function writeSave(patch: Partial<Save>) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...loadSave(), ...patch })); } catch { /* ignore */ }
}
```

- `localStorage` is ~5 MB per origin, synchronous, and **can be wiped** (Safari's 7-day storage cap for sites without user interaction, private mode, portal iframes on a different origin). For anything precious, offer cloud saves through your backend or the portal's SDK. See [[Save Systems and Settings Menus]] and [[Game Backends beyond Roblox]].
- Use IndexedDB (via `idb-keyval`) for larger saves or replays.
- Version the save shape from day one.

## Plain canvas: a correct game loop

When an engine is overkill (a hero-section toy, a tiny jam game). Fixed timestep logic + interpolated rendering + DPR-aware canvas. Not run — check before use.

```ts
// toy.ts
const canvas = document.querySelector<HTMLCanvasElement>("#toy")!;
const ctx = canvas.getContext("2d", { alpha: false })!;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);    // cap at 2 for performance
  const { width, height } = canvas.getBoundingClientRect();
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);                    // draw in CSS pixels
}
new ResizeObserver(resize).observe(canvas);

type State = { x: number; y: number; vx: number; vy: number };
let prev: State = { x: 50, y: 50, vx: 120, vy: 80 };
let curr: State = { ...prev };

const STEP = 1 / 120;           // physics at 120 Hz regardless of display rate
let acc = 0;
let last = performance.now();
let running = true;

function update(s: State, dt: number): State {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  let { x, y, vx, vy } = s;
  x += vx * dt; y += vy * dt;
  if (x < 10 || x > w - 10) vx = -vx;
  if (y < 10 || y > h - 10) vy = -vy;
  return { x: Math.min(Math.max(x, 10), w - 10), y: Math.min(Math.max(y, 10), h - 10), vx, vy };
}

function render(alpha: number) {
  const x = prev.x + (curr.x - prev.x) * alpha;   // interpolate between physics states
  const y = prev.y + (curr.y - prev.y) * alpha;
  ctx.fillStyle = "#0b0f1a";
  ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  ctx.fillStyle = "#7cf7ff";
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
}

function frame(now: number) {
  if (!running) return;
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;     // avoid spiral of death after a tab switch or breakpoint
  acc += dt;
  while (acc >= STEP) { prev = curr; curr = update(curr, STEP); acc -= STEP; }
  render(acc / STEP);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

document.addEventListener("visibilitychange", () => {
  running = !document.hidden;
  if (running) { last = performance.now(); requestAnimationFrame(frame); }
});

// Respect reduced motion on decorative toys
if (matchMedia("(prefers-reduced-motion: reduce)").matches) { running = false; render(0); }
```

Why fixed timestep: physics with variable `dt` behaves differently at 60 Hz, 120 Hz and 144 Hz displays (jump heights change, collisions tunnel). See [[Game Architecture - Loop, Systems and ECS]] and [[Physics and Collision Basics]].

## Scaling and resolution

| Game style | Phaser scale mode | Logical size | Notes |
|---|---|---|---|
| Pixel art | `FIT` + `pixelArt: true` | 320×180, 384×216, 480×270, 640×360 | 16:9 sizes that scale by integer factors to 1080p/1440p; letterbox the rest |
| Vector/HD 2D | `FIT` | 1280×720 or 1920×1080 | Assets at 2× for phones with DPR 3 if budget allows |
| Full-screen UI game (idle, card) | `RESIZE` | window size | Lay out UI from `this.scale.width/height` on `resize` events |
| Portrait mobile game | `FIT` | 720×1280 | Lock orientation in the PWA manifest; show "rotate" overlay otherwise |

- Fullscreen: `this.scale.startFullscreen()` must run inside a pointer/key handler. iPhone Safari only supports fullscreen for video elements — installable PWA (`display: fullscreen`) is the workaround.
- Safe areas on notched phones: `viewport-fit=cover` + CSS `env(safe-area-inset-*)` padding on the container; keep touch buttons inside.
- Blurry text in WebGL: render text at 2× font size and scale 0.5, or use bitmap fonts (`this.load.bitmapFont`), which are crisp and fast.

## Assets

| Asset | Format | Tooling |
|---|---|---|
| Sprites | PNG atlas + JSON (hash or array) | TexturePacker, free-tex-packer, Aseprite export |
| Backgrounds | WebP/AVIF for photos; PNG for pixel art | Squoosh, sharp |
| Tilemaps | Tiled JSON (embed tilesets or export them alongside) | Tiled, LDtk (needs a loader) |
| Audio SFX | OGG/Opus + M4A/AAC fallback, 44.1/48 kHz mono, short | Audacity, ffmpeg |
| Music | OGG/Opus 96–128 kbps stereo + M4A; stream/lazy-load after menu | ffmpeg |
| Fonts | Bitmap font (BMFont XML/PNG) or WOFF2 | BMFont, Hiero, msdf-bmfont |

Rules:
- One atlas per scene/world, max 2048×2048 (4096 ok on desktop) — fewer texture swaps means fewer draw calls.
- Preload only what the menu and first level need; load later levels in the background (`this.load.start()` in a running scene).
- Hash file names (`sprites.3f9a.png`) and cache forever; Vite does this for imported assets. Files in `public/` are not hashed — add a version folder.
- Asset licences: keep a `CREDITS.md` with source and licence for each asset. See [[Tools & Assets MOC]].

## Audio

- Browsers block audio until a user gesture (click, tap, key). Show a start screen; call `this.sound.unlock()` (Phaser) or `audioContext.resume()` in the handler.
- iOS: the hardware silent switch mutes Web Audio unless you use an audio session trick; don't fight it, just show volume controls.
- Separate **music** and **SFX** volume sliders and a mute toggle, saved in the save file. Mute when the tab hides.
- Limit concurrent instances of the same SFX (Phaser `this.sound.add(key, { maxInstances })` or manual pooling) to avoid clipping.
- Portals require pausing audio during ads; their SDK fires events for it.

## Input

| Input | Phaser API | Notes |
|---|---|---|
| Keyboard | `createCursorKeys()`, `addKeys("W,A,S,D,SPACE")`, `JustDown` | Support arrows **and** WASD; let players rebind if the game is long |
| Pointer/touch | `this.input.on("pointerdown")`, `setInteractive()` | `touch-action: none` on the container stops page scroll/zoom |
| Gamepad | `input: { gamepad: true }`, `this.input.gamepad.pad1` | Standard mapping; buttons only readable after a button press on some browsers |
| Virtual joystick | Rex plugins or a small custom stick | Place within thumb reach; make it relative (appears where the thumb lands) |

Prevent the page from stealing keys: call `event.preventDefault()` for arrow keys and space (Phaser's keyboard plugin captures keys you add by default), or the page scrolls in an iframe.

## Performance budget

| Budget | Target |
|---|---|
| First load (portal/itch) | ≤ 5 MB to menu; ≤ 20 MB total for a small game |
| Time to interactive menu | < 3 s on 4G mid phone |
| Frame time | ≤ 16.7 ms at 60 Hz; aim ≤ 8 ms for logic+render on mid phones |
| Draw calls | < 100 per frame for mobile WebGL (use atlases, batch) |
| GC pressure | No allocations per frame in hot loops (pool bullets/particles) |
| Memory | < 300 MB on mobile Safari (it kills tabs above that) |

Techniques:
- **Object pools** for bullets, enemies, particles: `this.physics.add.group({ maxSize: 100, classType: Bullet })` and `group.get()`.
- Turn off physics bodies off-screen; cull with camera bounds.
- Avoid `Graphics` redraws every frame; render once to a texture (`generateTexture`).
- Profile with Chrome DevTools Performance panel (CPU throttle 4×) and Phaser's debug FPS; test on a real mid-range Android and an iPhone.
- `requestAnimationFrame` is throttled in background tabs and in iframes off screen; never rely on it for timers that matter (use timestamps).

## Accessibility and settings for web games
- Remappable keys, hold-vs-toggle options, colour-blind-safe palettes (don't use only red/green for team or danger), subtitle captions for important audio cues, screen-shake and flash toggles (respect `prefers-reduced-motion` as a default), adjustable game speed for difficulty.
- The HTML around the canvas (menus, settings) can be real DOM, which is more accessible than canvas UI: Phaser's `this.add.dom()` or overlay HTML. See [[Game UI Implementation in Engines]] and [[Web Accessibility WCAG 2.2 AA]] (browser-game menus example).

## Publishing

| Where | How | Money | Notes |
|---|---|---|---|
| **itch.io** | Upload a zip with `index.html` at root, "This file will be played in the browser", set viewport size, enable fullscreen button | Pay-what-you-want, donations, paid downloads | Best first home for jams and demos; relative paths (`base: "./"`) |
| **Newgrounds** | Upload HTML5 zip | Ad revenue share, supporter | Strong game community |
| **Poki** | Apply; integrate Poki SDK (ads, `gameplayStart/Stop`) | Ad revenue share | Strict size/performance requirements, review — check current terms |
| **CrazyGames** | Developer portal; CrazyGames SDK (ads, user accounts, cloud saves) | Ad revenue share | Basic launch then full launch based on metrics — check current terms |
| **Your own site** | Static host (Cloudflare/Netlify) | Your own (Stripe/Paddle for unlocks) | Add a PWA manifest for install; see [[PWAs and Installable Web Apps]] and [[Hosting and Deploying Websites]] |
| **Discord Activity** | Embedded App SDK, iframe in voice channels, OAuth via Discord | Discord monetisation (check availability) | Social multiplayer; strict CSP and URL mapping; see [[Discord Activities, User Apps and the Embedded App SDK]] |
| **Steam (via wrapper)** | Electron/Tauri/NW.js wrapper or rebuild in a native engine | Steam sales | Wrappers work but add size; see [[Publishing Indie Games]] |
| **Mobile stores** | Capacitor wrapper | IAP/ads | Store review may reject thin web wrappers; add native value |

Portal checklist: no external links without portal approval, no own ads, audio pauses on ad events, game pauses on `visibilitychange`, works in an iframe (no `top.location` tricks), saves tolerate storage loss, loads under size limits. Always re-read each portal's current developer requirements.

## What great looks like
- [ ] Start screen that unlocks audio; game pauses and mutes when the tab hides.
- [ ] Crisp rendering at every window size (integer scaling for pixel art; DPR-aware canvas).
- [ ] Fixed-timestep or engine physics with capped `dt`; identical feel at 60/120/144 Hz.
- [ ] Keyboard (arrows + WASD), gamepad and touch all work; touch controls sit inside safe areas.
- [ ] First load ≤ 5 MB to a playable menu; later assets streamed.
- [ ] Atlases, pooled objects, no per-frame allocations in hot paths; 60 fps on a mid Android.
- [ ] Versioned save with try/catch around storage; settings (volume, controls, accessibility) persist.
- [ ] Works inside an iframe with relative paths (itch.io, portals).
- [ ] Credits file lists every asset licence.
- [ ] Reduced-motion and flash/shake toggles; colour isn't the only signal.
- [ ] Tested in Chrome, Firefox, Safari (macOS + iOS) and Android Chrome.

## Worked example: "Orb Dash" jam platformer to itch.io in 48 hours

1. **Hour 0–2**: Vite + Phaser 4 template, scenes as above, logical 480×270, `pixelArt: true`. Placeholder squares for player and tiles.
2. **Hour 2–10**: Movement feel first — acceleration, drag, coyote time (100 ms), jump buffer (120 ms), variable jump height. A movement test room in Tiled.
3. **Hour 10–24**: Three levels in Tiled (collision via tile property `collides`), coins as object layer, hazards, checkpoints. Camera deadzone and lerp.
4. **Hour 24–34**: Art pass in Aseprite → atlas; SFX from a CC0 pack and a jsfxr generator; music loop as OGG + M4A.
5. **Hour 34–40**: HUD scene, pause menu (Esc / P), settings with volume and reduced-shake toggles, best score save.
6. **Hour 40–44**: Touch controls; test on phone over LAN (`vite --host`). Fix: page scrolled on swipe → `touch-action: none`; audio silent → missing unlock on first tap.
7. **Hour 44–48**: `vite build`, zip `dist/` contents (not the folder), upload to itch.io as HTML5, viewport 960×540, fullscreen button on, "mobile friendly" ticked. Jam page with GIF, controls and credits.

Size: 1.8 MB total (atlas 300 KB, music 1.1 MB, Phaser ~ 350 KB gz). Post-jam: add a PWA manifest and a second world, then a Steam demo decision. See [[Scope Control and Game Jams]].

## Worked example 2: multiplayer trivia game as a Discord Activity (PixiJS 8 + Colyseus-style room server)

A card-style trivia game played in a Discord voice channel.

- **Rendering**: PixiJS 8 because the game is mostly animated cards and UI, no physics. DOM overlay for the question text (better for long text, translation and accessibility).
- **Shell**: Discord Embedded App SDK handles OAuth and participants; the Activity runs in an iframe on Discord's proxy domain, so every external URL (API, WebSocket) must be mapped in the Developer Portal's URL mappings and called via the proxied path.
- **Server**: authoritative room server (Node + WebSocket) keyed by the voice channel's instance id; clients send answers, server scores and broadcasts state at 10 Hz. Never trust client timing for scoring. See [[Multiplayer Netcode]] and [[API Styles and Realtime]].
- **Scaling**: Activity viewport changes between desktop, mobile and the PiP mini view; layout uses Pixi containers that re-layout on `resize`, and the PiP view shows only the timer and score.
- **Saves**: per-user stats on the server keyed by Discord user id; nothing important in localStorage.
- **Discord-specific**: test on mobile Discord clients early; they are the most constrained.

## Common AI mistakes

| Mistake | Effect | Fix |
|---|---|---|
| Using `dt`-scaled physics without a cap | Teleporting after tab switch | Cap `dt` (0.25 s) or fixed timestep |
| Playing music in `create()` before any input | Silent game, console warning | Start screen + `sound.unlock()` |
| Canvas sized by CSS only | Blurry on high-DPR screens | Set `canvas.width = cssWidth * dpr` and scale context |
| `Scale.RESIZE` for a pixel-art game | Non-integer scaling shimmer | `FIT` with logical resolution |
| Absolute asset paths (`/assets/...`) | 404 inside itch.io/portal subfolders | `base: "./"` and relative paths |
| Loading every level's assets in Preload | Long first load | Load per level / in background |
| Creating new bullets each shot | GC stutter | Pools via `group.get()` |
| UI text inside the moving world camera | HUD scrolls away | Separate HUD scene or `setScrollFactor(0)` |
| Phaser 3 plugin assumed to work in Phaser 4 unchanged | Runtime errors in renderer-specific plugins | Check plugin v4 support; most core API is the same |
| `localStorage` without try/catch | Crash in private mode / sandboxed iframes | Wrap and fall back |
| Keyboard-only controls | Unplayable on phones (a big share of web traffic) | Touch controls or "desktop only" notice |

## FAQ

**Phaser 3 or 4 for a new game?** Phaser 4. The public API is nearly the same; the renderer is new. Use 3.x only if you depend on a plugin not yet ported.

**Can a browser game be multiplayer?** Yes: WebSockets or WebRTC data channels with an authoritative server; turn-based is easiest. See [[Multiplayer Netcode]].

**WebGPU yet?** PixiJS 8, Three.js and Babylon.js support WebGPU with WebGL fallback. For 2D games WebGL 2 is still the safe default.

**How do I monetise?** Portals (ad revenue share), itch.io pay-what-you-want, a paid desktop version on Steam with the web build as a demo, or unlocks via Stripe/Paddle on your own site. See [[Monetisation for Premium PC Games]] and [[Marketing an Indie Game]].

**Can I protect my code?** Not really — it's JavaScript in the user's browser. Minify, keep secrets and scoring on the server, and accept that clones happen; speed and community matter more.

## Pitfalls
- **Phaser 4 typings: `physics.add.image(...).body` is nullable** under `strict` (seen on 4.2.1, 2026-12-02). Type the object as `SpriteWithDynamicBody` (as the Game scene above does) or cast once: `const bodyOf = (o: Phaser.Physics.Arcade.Image) => o.body as Phaser.Physics.Arcade.Body`.
- **`Graphics.clear()` resets the fill style** too: when drawing several textures with one Graphics object and `generateTexture`, call `fillStyle()` again after every `clear()`, or the next shape comes out black.
- **pnpm 12 lists `phaser` under "awaiting approval: skills"** after install (4.2.1 ships a `skills/` folder). The game builds and runs without approving anything.
- **Screenshot/CI scripts on Windows:** start `vite preview` with `spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", ...])`, not `npx ... { shell: true }`: killing a shell child leaves Vite running on the port, and the next run silently screenshots the old server. Worked example: Comet Catcher in [[Examples Gallery]].
- **iOS Safari memory**: large atlases (4096² RGBA = 64 MB of GPU memory each) crash tabs. Keep atlases 2048² on mobile.
- **Audio format**: Safari doesn't play OGG Vorbis on older versions; always provide M4A/AAC fallback.
- **Iframes and focus**: on portals the game must be clicked to receive keyboard focus; show "click to focus" when `document.hasFocus()` is false.
- **Background tabs**: `requestAnimationFrame` stops, `setTimeout` is throttled to 1 s+; timers based on frame counts drift.
- **Context loss**: WebGL contexts can be lost on mobile; Phaser handles restore, plain WebGL code must listen for `webglcontextlost`.
- **Ad blockers** break portal SDK loading; make the game work if the SDK fails to load.

## Unverified / changes fast
- Phaser 4 latest version: 4.2.1 "Giedi" (2026-07-09); npm still showed 4.2.1 on 2026-12-02 — **check npm** before pinning.
- Phaser 4 config options identical to v3 (`pixelArt`, `roundPixels`, `fps.smoothStep`) — assumed from "API almost identical" migration note; **check v4 docs** for renamed options.
- Bundle sizes in the engine table are approximate and **unverified** for current versions.
- Poki and CrazyGames requirements, revenue share and SDK APIs — **not checked** on 2026-12-01.
- Godot 4 C# web export status — **check Godot docs**.
- Discord Activity monetisation availability — **check Discord developer docs**.

## Real-world references
- Phaser examples site and Phaser's official Vite/TypeScript templates.
- Vampire Survivors began as a web-tech (Phaser) game before engine ports — an example of a browser-tech game shipping commercially.
- itch.io HTML5 game jam entries (GMTK, Ludum Dare) for scope and polish benchmarks.
- PixiJS showcase for card/UI-heavy games.

## Sources
- phaser.io download list — v4.0.0 "Caladan" 2026-04-10, v4.1.0 "Salusa" 2026-04-30, v4.2.0 2026-06-19, v4.2.1 2026-07-09; checked 2026-12-01.
- Phaser v4 RC7 migration news (2026-03) — "public API almost identical to v3"; checked via search 2026-12-01.
- Phaser v4.0.0 changelog — new WebGL renderer; checked via search 2026-12-01.
- MDN: Autoplay guide for media and Web Audio APIs; `devicePixelRatio`; Page Visibility API — general behaviour.
- Glenn Fiedler, "Fix Your Timestep!" — fixed timestep with interpolation.

## Related
- [[Web Development MOC]] · [[Choosing a Web Stack in 2026]] · [[Animation and Cool Effects on the Web]] · [[PWAs and Installable Web Apps]] · [[Web Performance and Core Web Vitals]] · [[Hosting and Deploying Websites]]
- [[Game Engine Picker]] · [[Game Architecture - Loop, Systems and ECS]] · [[Game Programming Patterns]] · [[Physics and Collision Basics]] · [[Tilemaps and Level Design Workflow]] · [[Save Systems and Settings Menus]] · [[Game UI Implementation in Engines]]
- [[Multiplayer Netcode]] · [[Game Backends beyond Roblox]] · [[Discord Activities, User Apps and the Embedded App SDK]]
- [[Scope Control and Game Jams]] · [[Publishing Indie Games]] · [[Marketing an Indie Game]] · [[Shaders and VFX Basics]]
