---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [buildkit, template, stream-deck, elgato, plugin, typescript, rollup, vitest]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete, build-checked Elgato Stream Deck plugin skeleton on SDK 3 (`@elgato/streamdeck` 3.0.7, `@elgato/cli` 1.10.6, Node 24 runtime, Stream Deck 7.1+): manifest with SDKVersion 3 that passes `streamdeck validate`, a multi-instance focus-timer key with long-press reset, a pure tested state machine, property inspector, Rollup build with noise filtering, pack to `.streamDeckPlugin`, CLAUDE.md and Maker Console release steps."
use-when: ["starting a new Stream Deck plugin", "an AI needs the exact layout, manifest and SDK 3 patterns for a Stream Deck action", "a key needs per-instance timers, long press or live titles", "packaging a Stream Deck plugin and checking it passes validation", "connecting a desktop app or game tool to Stream Deck keys"]
stack: [stream-deck, elgato, typescript, nodejs, rollup, vitest, npm]
level: beginner
---

# Template - Stream Deck Plugin

> [!summary] TL;DR
> - **Versions (npm, 2026-12-01):** `@elgato/streamdeck` `3.0.7` (runtime dependency), `@elgato/cli` `1.10.6`, `rollup` `4.69.2` + `@rollup/plugin-typescript` `12.3.1` / `-node-resolve` `16.0.3` / `-commonjs` `29.0.3` / `-terser` `1.0.2`, `typescript` `6.0.3`, `vitest` `5.1.2`, `@types/node` `24.x` (the plugin runs on Stream Deck's bundled **Node 24**).
> - **Build check (2026-12-01, Windows 11, Node 26 for tooling):** `tsc --noEmit` clean, `vitest` **3 passed**, Rollup built `bin/plugin.js` (78 KB minified), **`streamdeck validate` passed** with `"SDKVersion": 3` and `"Software": {"MinimumVersion": "7.1"}`, and `streamdeck pack` produced a 28 KB `.streamDeckPlugin`. **Not loaded into the Stream Deck app** (no device or app in the build environment).
> - **Fixed rules:** one `SingletonAction` per action type, **state keyed by `ev.action.id`** (the same action can be on many keys), narrow with `ev.action.isKey()` before key-only calls, clear timers in `onWillDisappear`, pure logic in its own module with tests.
> - **SDK 3 behaviour to remember:** `Action` is a union (key / dial / Neo infobar); `onDidReceiveSettings` fires only when the property inspector changes settings; settings generics come from `SingletonAction<Settings>`.
> - Guide with OBS scripts, dials, SVG key images and publishing detail: [[Stream Deck and OBS Plugins Build Guide]]. Sibling templates: [[Template - VS Code Extension]], [[Template - Obsidian Plugin]], [[Template - WPF Tray Utility]] (a desktop app a plugin can talk to).

## Use this note when
- You're building a Stream Deck action (a key, dial or Neo action) in TypeScript.
- An AI is about to "make a Stream Deck plugin": give it this tree, the manifest and the CLAUDE.md rules so it handles multiple key instances and cleanup properly.
- Read instead: should this be a plugin, OBS script or app feature → [[Stream Deck and OBS Plugins Build Guide]]; gaming overlays and macro tools → [[Gaming Utility Apps MOC]]; anti-cheat implications of automation keys → [[Anti-Cheat Compatibility Checklist]].

## Decision guide

| If… | Then |
|---|---|
| A key that does something on press (toggle, launch, send a request) | This template's shape; one action class |
| Live data on the key (timer, CPU, stream status) | Per-instance interval keyed by `action.id`, cleared on `onWillDisappear` |
| Stream Deck + dials / touch strip | `"Controllers": ["Encoder"]` + `onDialRotate`, `setFeedback` (see guide) |
| Talk to your own desktop app | Local WebSocket or named pipe to the app; the plugin is a thin client ([[IPC and Background Workers]]) |
| Talk to a web API | `fetch` from the plugin (Node 24 has it); keys in global settings, not hard-coded |
| Heavy or native work (audio devices, window control) | Do it in a companion app; Stream Deck plugins run in a sandboxed Node process you don't control |
| Settings per key | `ev.action.setSettings` + property inspector |
| Settings for the whole plugin (account, API key) | `streamDeck.settings.setGlobalSettings` |

## File tree

Build-checked on 2026-12-01.

```text
focus-timer/
├── package.json
├── package-lock.json
├── tsconfig.json
├── rollup.config.mjs
├── CLAUDE.md                                 # agent rules (below)
├── src/
│   ├── plugin.ts                             # register actions, connect
│   ├── timer-logic.ts                        # pure state machine (tested)
│   └── actions/
│       └── focus-timer.ts                    # SingletonAction: events -> state -> title
├── tests/
│   └── timer-logic.test.ts
└── com.example.focustimer.sdPlugin/          # what ships; folder name = plugin UUID + .sdPlugin
    ├── manifest.json
    ├── bin/plugin.js                         # Rollup output (+ bin/package.json {"type":"module"})
    ├── ui/timer.html                         # property inspector
    └── imgs/
        ├── plugin/marketplace.png, marketplace@2x.png, category-icon.png, category-icon@2x.png
        └── actions/timer/icon.png, icon@2x.png, key.png, key@2x.png
```

## Create, build, test, pack

Ran on 2026-12-01 (except `link`/`restart`, which need the Stream Deck app).

```bash
mkdir focus-timer && cd focus-timer
# create package.json (below), then:
npm install @elgato/streamdeck@3.0.7
npm install --save-dev @elgato/cli@1.10.6 rollup@4 @rollup/plugin-typescript@12 \
  @rollup/plugin-node-resolve@16 @rollup/plugin-commonjs@29 @rollup/plugin-terser@1 \
  tslib typescript@6.0.3 vitest@5 @types/node@24
npm run check            # typecheck + tests + build + streamdeck validate
npm run pack             # dist/com.example.focustimer.streamDeckPlugin

# With the Stream Deck app installed (not run here):
npx streamdeck dev                                        # enable developer mode once
npx streamdeck link com.example.focustimer.sdPlugin       # symlink into the app's plugin folder
npm run watch                                             # rebuild + restart the plugin on save
```

`streamdeck create` is an interactive wizard that generates a similar layout; this template is the hand-checked result with tests added. The CLI also offers `list`, `stop`, `unlink` and `config`.

## Files

### package.json

Build-checked on 2026-12-01.

```json
{
  "name": "focus-timer-streamdeck",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "rollup -c",
    "watch": "rollup -c -w --watch.onEnd=\"streamdeck restart com.example.focustimer\"",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "validate": "streamdeck validate com.example.focustimer.sdPlugin",
    "pack": "streamdeck pack com.example.focustimer.sdPlugin --output dist",
    "check": "npm run typecheck && npm run test && npm run build && npm run validate"
  },
  "dependencies": {
    "@elgato/streamdeck": "^3.0.7"
  },
  "devDependencies": {
    "@elgato/cli": "^1.10.6",
    "@rollup/plugin-commonjs": "^29.0.3",
    "@rollup/plugin-node-resolve": "^16.0.3",
    "@rollup/plugin-terser": "^1.0.2",
    "@rollup/plugin-typescript": "^12.3.1",
    "@types/node": "^24.19.4",
    "rollup": "^4.69.2",
    "tslib": "^2.9.1",
    "typescript": "^6.0.3",
    "vitest": "^5.1.2"
  }
}
```

The SDK is a runtime **dependency** (bundled into `plugin.js`); everything else is dev-only. Node 26 was used to run the tooling; the shipped plugin runs on whatever Node the manifest's `Nodejs.Version` selects inside Stream Deck.

### tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022"],
    "types": ["node"],
    "strict": true,
    "noImplicitOverride": true,
    "noUncheckedIndexedAccess": true,
    "verbatimModuleSyntax": true,
    "experimentalDecorators": false,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src/**/*.ts", "tests/**/*.ts"]
}
```

`@action({...})` type-checks as a **standard (TC39) decorator** with `experimentalDecorators: false` on TypeScript 6 and SDK 3.0.7. No `DOM` lib: the plugin is Node, not a browser (the property inspector is a separate HTML page).

### rollup.config.mjs

Build-checked on 2026-12-01.

```js
import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";
import path from "node:path";
import url from "node:url";

const isWatching = !!process.env.ROLLUP_WATCH;
const sdPlugin = "com.example.focustimer.sdPlugin";

/** @type {import("rollup").RollupOptions} */
export default {
  input: "src/plugin.ts",
  onwarn(warning, warn) {
    // Third-party noise (zod inside the SDK): misplaced /*@__PURE__*/ comments and circular imports.
    const fromDeps = (warning.id ?? warning.ids?.[0] ?? "").includes("node_modules");
    if (fromDeps && (warning.code === "INVALID_ANNOTATION" || warning.code === "CIRCULAR_DEPENDENCY")) return;
    warn(warning);
  },
  output: {
    file: `${sdPlugin}/bin/plugin.js`,
    format: "es",
    sourcemap: isWatching,
    sourcemapPathTransform: (relativeSourcePath, sourcemapPath) =>
      url.pathToFileURL(path.resolve(path.dirname(sourcemapPath), relativeSourcePath)).href,
  },
  plugins: [
    {
      name: "watch-externals",
      buildStart() {
        this.addWatchFile(`${sdPlugin}/manifest.json`);
      },
    },
    typescript({ noEmit: false, outDir: undefined, include: ["src/**/*.ts"] }),
    nodeResolve({ browser: false, exportConditions: ["node"], preferBuiltins: true }),
    commonjs(),
    !isWatching && terser(),
    {
      name: "emit-module-package-file",
      generateBundle() {
        // bin/plugin.js is an ES module; tell Node so via a package.json next to it.
        this.emitFile({ fileName: "package.json", source: `{ "type": "module" }`, type: "asset" });
      },
    },
  ],
};
```

Without the `onwarn` filter, the 2026-12-01 build printed several "contains an annotation that Rollup cannot interpret" and "Circular dependency" warnings from `zod` (a dependency of the SDK). They're harmless; the filter keeps your own warnings visible. The tsconfig has `noEmit: true` for `tsc`, so the Rollup plugin overrides it with `noEmit: false`.

### com.example.focustimer.sdPlugin/manifest.json

Passed `streamdeck validate` (CLI 1.10.6) on 2026-12-01.

```json
{
  "$schema": "https://schemas.elgato.com/streamdeck/plugins/manifest.json",
  "Name": "Focus Timer",
  "Version": "1.0.0.0",
  "Author": "Your Name",
  "Description": "A focus timer key: press to start or pause, hold to reset.",
  "UUID": "com.example.focustimer",
  "Icon": "imgs/plugin/marketplace",
  "Category": "Focus Timer",
  "CategoryIcon": "imgs/plugin/category-icon",
  "CodePath": "bin/plugin.js",
  "SDKVersion": 3,
  "Software": { "MinimumVersion": "7.1" },
  "OS": [
    { "Platform": "windows", "MinimumVersion": "10" },
    { "Platform": "mac", "MinimumVersion": "13" }
  ],
  "Nodejs": { "Version": "24", "Debug": "enabled" },
  "Actions": [
    {
      "Name": "Focus timer",
      "UUID": "com.example.focustimer.timer",
      "Icon": "imgs/actions/timer/icon",
      "Tooltip": "Press to start or pause. Hold for 1 second to reset.",
      "PropertyInspectorPath": "ui/timer.html",
      "Controllers": ["Keypad"],
      "States": [
        { "Image": "imgs/actions/timer/key", "TitleAlignment": "middle", "FontSize": 16 }
      ]
    }
  ]
}
```

What validation checked: the schema (the schema is conditional on `Software.MinimumVersion`, so fields allowed for 6.4 differ from 7.1), that `CodePath` exists (it failed until the build ran) and that `PropertyInspectorPath` is an existing `.htm`/`.html`. Image paths have **no extension**; supply `.png` and `@2x.png` (or `.svg`). Placeholder icons were generated as solid squares for the check: draw real ones before release (the guide lists sizes). `"Debug": "enabled"` lets you attach a debugger during development; set it to `"disabled"` for release builds (**unverified** whether Maker Console requires it).

### src/timer-logic.ts (pure, tested)

```ts
/** Pure timer state machine: no Stream Deck imports, unit-tested with Vitest. */

export type TimerState =
  | { phase: "idle"; durationMs: number }
  | { phase: "running"; durationMs: number; endsAt: number }
  | { phase: "paused"; durationMs: number; remainingMs: number }
  | { phase: "done"; durationMs: number };

export const idle = (minutes: number): TimerState => ({ phase: "idle", durationMs: clampMinutes(minutes) * 60_000 });

export function clampMinutes(m: unknown): number {
  const n = typeof m === "number" ? m : Number(m);
  return Number.isFinite(n) ? Math.min(180, Math.max(1, Math.round(n))) : 25;
}

/** Short press: start, pause or resume. */
export function toggle(s: TimerState, now: number): TimerState {
  switch (s.phase) {
    case "idle":
    case "done":
      return { phase: "running", durationMs: s.durationMs, endsAt: now + s.durationMs };
    case "running":
      return { phase: "paused", durationMs: s.durationMs, remainingMs: Math.max(0, s.endsAt - now) };
    case "paused":
      return { phase: "running", durationMs: s.durationMs, endsAt: now + s.remainingMs };
  }
}

/** Called every second; turns a finished run into "done". */
export function tick(s: TimerState, now: number): TimerState {
  return s.phase === "running" && now >= s.endsAt ? { phase: "done", durationMs: s.durationMs } : s;
}

export function remainingMs(s: TimerState, now: number): number {
  switch (s.phase) {
    case "idle":
      return s.durationMs;
    case "running":
      return Math.max(0, s.endsAt - now);
    case "paused":
      return s.remainingMs;
    case "done":
      return 0;
  }
}

export function formatTitle(s: TimerState, now: number): string {
  if (s.phase === "done") return "Done!";
  const total = Math.ceil(remainingMs(s, now) / 1000);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return s.phase === "paused" ? `${mm}:${ss}\nPaused` : `${mm}:${ss}`;
}

export const LONG_PRESS_MS = 1000;
export const isLongPress = (downAt: number, upAt: number): boolean => upAt - downAt >= LONG_PRESS_MS;
```

Time is passed in (`now`) instead of read inside, so tests are deterministic and a sleep/resume of the PC can't corrupt state: the timer stores an absolute `endsAt`, not a decrementing counter that drifts when `setInterval` is throttled.

### src/actions/focus-timer.ts

Type-checked and bundled on 2026-12-01; not run in the Stream Deck app.

```ts
import streamDeck, {
  action,
  type DidReceiveSettingsEvent,
  type KeyAction,
  type KeyDownEvent,
  type KeyUpEvent,
  SingletonAction,
  type WillAppearEvent,
  type WillDisappearEvent,
} from "@elgato/streamdeck";
import { clampMinutes, formatTitle, idle, isLongPress, tick, toggle, type TimerState } from "../timer-logic";

type Settings = { minutes?: number };

type Instance = { state: TimerState; downAt: number; interval?: ReturnType<typeof setInterval> };

@action({ UUID: "com.example.focustimer.timer" })
export class FocusTimer extends SingletonAction<Settings> {
  /** One entry per visible key (the same action can sit on several keys and pages). */
  private readonly keys = new Map<string, Instance>();

  override async onWillAppear(ev: WillAppearEvent<Settings>): Promise<void> {
    if (!ev.action.isKey()) return;
    const inst: Instance = { state: idle(clampMinutes(ev.payload.settings.minutes ?? 25)), downAt: 0 };
    this.keys.set(ev.action.id, inst);
    await this.render(ev.action, inst);
  }

  override onWillDisappear(ev: WillDisappearEvent<Settings>): void {
    const inst = this.keys.get(ev.action.id);
    if (inst?.interval) clearInterval(inst.interval);
    this.keys.delete(ev.action.id); // page switched or key removed: stop timers, free memory
  }

  override onKeyDown(ev: KeyDownEvent<Settings>): void {
    const inst = this.keys.get(ev.action.id);
    if (inst) inst.downAt = Date.now();
  }

  override async onKeyUp(ev: KeyUpEvent<Settings>): Promise<void> {
    const inst = this.keys.get(ev.action.id);
    if (!inst) return;
    const now = Date.now();
    if (isLongPress(inst.downAt, now)) {
      inst.state = idle(clampMinutes(ev.payload.settings.minutes ?? 25));
      await ev.action.showOk();
    } else {
      inst.state = toggle(inst.state, now);
    }
    this.schedule(ev.action, inst);
    await this.render(ev.action, inst);
  }

  override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<Settings>): Promise<void> {
    // SDK 3: fires when the property inspector changes settings.
    const inst = this.keys.get(ev.action.id);
    if (!inst || !ev.action.isKey() || inst.state.phase === "running") return;
    inst.state = idle(clampMinutes(ev.payload.settings.minutes ?? 25));
    await this.render(ev.action, inst);
  }

  private schedule(key: KeyAction<Settings>, inst: Instance): void {
    if (inst.interval) clearInterval(inst.interval);
    inst.interval = undefined;
    if (inst.state.phase !== "running") return;
    inst.interval = setInterval(() => {
      const next = tick(inst.state, Date.now());
      const finished = inst.state.phase === "running" && next.phase === "done";
      inst.state = next;
      if (finished) {
        clearInterval(inst.interval);
        inst.interval = undefined;
        streamDeck.logger.info(`timer finished on ${key.id}`);
        void key.showAlert();
      }
      void this.render(key, inst);
    }, 1000);
  }

  private async render(key: KeyAction<Settings>, inst: Instance): Promise<void> {
    await key.setTitle(formatTitle(inst.state, Date.now()));
  }
}
```

Design notes:
- **Long press is measured between `onKeyDown` and `onKeyUp`** because Stream Deck has no built-in long-press event for keys.
- **Timer state is in memory**, so it resets when the plugin restarts (app update, PC sleep on some systems). If that matters, persist `endsAt` with `setSettings` and restore it in `onWillAppear`.
- **A TypeScript narrowing gotcha found during the build check:** after `if (inst.state.phase !== "running") return;`, TS 6 kept `inst.state.phase` narrowed to `"running"` inside the interval callback, so `before === "running" && inst.state.phase === "done"` was a compile error (TS2367). Computing `next` first and comparing it fixed it.

### src/plugin.ts

```ts
import streamDeck from "@elgato/streamdeck";
import { FocusTimer } from "./actions/focus-timer";

streamDeck.logger.setLevel("info");
streamDeck.actions.registerAction(new FocusTimer());
await streamDeck.connect();
```

Top-level `await` works because the bundle is an ES module (`bin/package.json` says `"type": "module"`). Logs go to the plugin's `logs/` folder; read them when a key "does nothing".

### com.example.focustimer.sdPlugin/ui/timer.html (property inspector)

Not run — check before use. The script URL and component names are from memory of Elgato's `sdpi-components` and are **unverified**; check the SDK docs for the current release.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Focus timer settings</title>
    <!-- Elgato's property-inspector web components; check the current release URL in the SDK docs. -->
    <script src="https://sdpi-components.dev/releases/v4/sdpi-components.js"></script>
  </head>
  <body>
    <sdpi-item label="Minutes">
      <sdpi-range setting="minutes" min="1" max="120" step="1" default="25" showlabels></sdpi-range>
    </sdpi-item>
    <sdpi-item label="Tip">
      <p>Press to start or pause. Hold for one second to reset.</p>
    </sdpi-item>
  </body>
</html>
```

The `setting="minutes"` attribute binds to the action's per-instance settings, which arrive in `onDidReceiveSettings` and in `ev.payload.settings` on later events. Consider bundling the script file into `ui/` instead of loading it from the internet, so the inspector works offline.

### tests/timer-logic.test.ts

Ran on 2026-12-01: 3 passed.

```ts
import { describe, expect, it } from "vitest";
import { clampMinutes, formatTitle, idle, isLongPress, remainingMs, tick, toggle } from "../src/timer-logic";

describe("focus timer", () => {
  it("runs, pauses, resumes and finishes", () => {
    let s = idle(25);
    expect(formatTitle(s, 0)).toBe("25:00");
    s = toggle(s, 0); // start
    expect(formatTitle(s, 61_000)).toBe("23:59");
    s = toggle(s, 60_000); // pause with 24:00 left
    expect(formatTitle(s, 999_999)).toBe("24:00\nPaused");
    s = toggle(s, 100_000); // resume
    expect(remainingMs(s, 100_000)).toBe(24 * 60_000);
    s = tick(s, 100_000 + 24 * 60_000);
    expect(s.phase).toBe("done");
    expect(formatTitle(s, 0)).toBe("Done!");
  });

  it("clamps bad settings", () => {
    expect(clampMinutes("abc")).toBe(25);
    expect(clampMinutes(0)).toBe(1);
    expect(clampMinutes(999)).toBe(180);
    expect(clampMinutes("10")).toBe(10);
  });

  it("detects a long press", () => {
    expect(isLongPress(0, 999)).toBe(false);
    expect(isLongPress(0, 1000)).toBe(true);
  });
});
```

## Extending it

### Dynamic key images (progress ring)

Titles are fine for numbers; a picture reads faster at arm's length. `setImage` accepts a data URL, so an SVG drawn in code works without image files. Type-checked and covered by 1 Vitest test on 2026-12-01 (the image itself was not viewed on a device).

```ts
// src/key-image.ts
/** Draws a 144x144 progress ring as an SVG data URL for `setImage` (pure, testable). */
export function progressRing(fraction: number, color = "#4CAF50"): string {
  const f = Math.min(1, Math.max(0, Number.isFinite(fraction) ? fraction : 0));
  const r = 60;
  const c = 2 * Math.PI * r;
  const dash = (c * f).toFixed(2);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">` +
    `<rect width="144" height="144" fill="#111"/>` +
    `<circle cx="72" cy="72" r="${r}" fill="none" stroke="#333" stroke-width="12"/>` +
    `<circle cx="72" cy="72" r="${r}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" ` +
    `stroke-dasharray="${dash} ${c.toFixed(2)}" transform="rotate(-90 72 72)"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
```

```ts
// tests/key-image.test.ts (ran 2026-12-01: passed)
import { describe, expect, it } from "vitest";
import { progressRing } from "../src/key-image";

describe("progressRing", () => {
  it("returns an SVG data URL and clamps the fraction", () => {
    const full = decodeURIComponent(progressRing(2).replace("data:image/svg+xml,", ""));
    const empty = decodeURIComponent(progressRing(-1).replace("data:image/svg+xml,", ""));
    expect(full.startsWith("<svg")).toBe(true);
    expect(full).toContain('stroke-dasharray="376.99 376.99"');
    expect(empty).toContain('stroke-dasharray="0.00 376.99"');
    expect(progressRing(Number.NaN)).toBe(progressRing(0));
  });
});
```

Wire it into `render()` (not run — check before use):

```ts
private async render(key: KeyAction<Settings>, inst: Instance): Promise<void> {
  const now = Date.now();
  const left = remainingMs(inst.state, now);
  const done = 1 - left / inst.state.durationMs;
  await key.setImage(progressRing(done, inst.state.phase === "paused" ? "#FFB300" : "#4CAF50"));
  await key.setTitle(formatTitle(inst.state, now));
}
```

Keep updates to about once per second: every `setImage` is a message to the Stream Deck app and a USB transfer to the device, and many keys updating at 30 fps make the whole deck sluggish. Use 144×144 for crisp keys on high-resolution models (72×72 is the base size). Colours as hex strings in code, never relying on a theme.

### Surviving plugin restarts

In-memory state is lost when Stream Deck restarts the plugin (updates, crashes, some sleep/resume cycles). Persist just enough to rebuild (not run — check before use):

```ts
type Settings = { minutes?: number; endsAt?: number; pausedRemainingMs?: number };

// after every state change:
await ev.action.setSettings({
  minutes: ev.payload.settings.minutes,
  endsAt: inst.state.phase === "running" ? inst.state.endsAt : undefined,
  pausedRemainingMs: inst.state.phase === "paused" ? inst.state.remainingMs : undefined,
});

// in onWillAppear, before the first render:
const s = ev.payload.settings;
const durationMs = clampMinutes(s.minutes ?? 25) * 60_000;
inst.state =
  s.endsAt !== undefined ? tick({ phase: "running", durationMs, endsAt: s.endsAt }, Date.now())
  : s.pausedRemainingMs !== undefined ? { phase: "paused", durationMs, remainingMs: s.pausedRemainingMs }
  : idle(clampMinutes(s.minutes ?? 25));
this.schedule(ev.action, inst);
```

Because the state stores an absolute `endsAt`, a timer that finished while the plugin was down shows "Done!" on return instead of resuming from a stale count. Note that `setSettings` from the plugin does **not** trigger `onDidReceiveSettings` in SDK 3 (only the property inspector does), so there's no feedback loop.

### Global settings and secrets

Plugin-wide values (an API token for a streaming service, a server URL) belong in global settings: `streamDeck.settings.getGlobalSettings<T>()` / `setGlobalSettings(...)`, edited from a property inspector field. Never log them, and validate them before use (a bad URL should show `showAlert()` plus a log line, not crash the plugin). SDK 3 removed `streamDeck.system.getSecrets`; if you need stronger protection than global settings, keep the secret in your companion app and let the plugin ask it to act.

### Multiple actions in one plugin

Add a second class with its own `@action({ UUID: "com.example.focustimer.break" })`, register it in `plugin.ts`, and add a matching entry to `manifest.json` `Actions`. Shared services (a WebSocket connection, an API client) live in a module both actions import, created once and reference-counted by visible keys.

### CLAUDE.md

Not run — check before use. Adapt from [[CLAUDE.md and AGENTS.md Templates per Project Type]].

```markdown
# Focus Timer — Stream Deck plugin (SDK 3)

## Commands
- Install: `npm ci`
- Check everything: `npm run check` (tsc, vitest, rollup build, streamdeck validate)
- Package: `npm run pack` -> dist/*.streamDeckPlugin
- Dev (needs the Stream Deck app): `npx streamdeck link com.example.focustimer.sdPlugin` then `npm run watch`

## Rules
- @elgato/streamdeck 3.x. Action references are unions: call `ev.action.isKey()` / `isDial()` before key- or dial-only methods.
- State per key instance in a Map keyed by `ev.action.id`. Never store per-key state in class fields directly.
- Every interval/timeout/socket opened in onWillAppear is closed in onWillDisappear.
- Logic that can be pure (state machines, formatting, parsing) lives outside `actions/` and has Vitest tests.
- Manifest: UUIDs are reverse-DNS and permanent; action UUIDs start with the plugin UUID; image paths have no extension; bump the 4-part Version every release.
- Secrets (API keys) in global settings entered by the user; never hard-coded or logged.
- No input automation into games unless the user's game allows it.
```

## Release to the Elgato Marketplace

1. Real icons (plugin, category, action, key; `@2x` versions), Marketplace gallery images and a description. Sizes: see [[Stream Deck and OBS Plugins Build Guide]] (docs disagree; follow Maker Console's upload prompts).
2. Bump `"Version": "1.0.1.0"` (four parts), `npm run check`, `npm run pack`.
3. Upload the `.streamDeckPlugin` in **Maker Console** (maker.elgato.com). Per the guide's 2026-01 rules: new plugins need DRM compatibility, Stream Deck 6.9+ and manifest SDK version 3+ (this template uses 3 and 7.1).
4. Installs update through the Stream Deck app when you publish a new version.
5. Keep a `CHANGELOG.md`; users see release notes in the Marketplace.

## What great looks like
- [ ] `npm run check` passes: types, tests, build and `streamdeck validate`.
- [ ] The action works when placed on **several keys at once**, on different pages and profiles, without timers interfering.
- [ ] Switching pages and back doesn't leak intervals (log count stays flat) and restores a sensible title.
- [ ] Keys show clear state at a glance (title + state image), readable on the 72 px key at arm's length.
- [ ] Long-running work never blocks the event loop; network calls have timeouts and show `showAlert()` on failure.
- [ ] Settings changes in the property inspector take effect immediately and survive app restart.
- [ ] Logs are useful (`logger.info` on key events, `logger.error` with context) and contain no secrets.
- [ ] Release build has real icons, `Version` bumped, and the pack file installed on a clean machine.
- [ ] Works on Windows and macOS (or the manifest's `OS` list says otherwise).

## Worked example 1: a "go live" key for a streaming tool

**Plugin:** one key toggles a stream on and off through a desktop streaming app's local WebSocket API (for OBS, obs-websocket v5; see the guide).

1. Global settings hold host, port and password (entered in the property inspector, stored via `setGlobalSettings`; never logged).
2. One shared connection object per plugin (not per key), reconnecting with backoff; key instances subscribe to its state.
3. Key states: `0 = offline` (grey image), `1 = live` (red image); `setState` follows the real stream status from events, not just the last press.
4. Press → send "toggle stream" → `showOk()` on success, `showAlert()` + log on failure or timeout (3 s).
5. Tests: the reconnect/backoff policy and the event→state mapping are pure and unit-tested.
6. **Done when:** pulling the network cable shows the alert state within 5 s, reconnects on its own, and two keys on different pages always show the same status.

## Worked example 2: a key that controls your own Windows tray app

**Setup:** a WPF tray utility ([[Template - WPF Tray Utility]]) that switches audio output devices; the Stream Deck key should cycle profiles and show the current device name.

1. The tray app exposes a **named pipe** or `localhost` WebSocket with a tiny JSON protocol (`{"cmd":"cycle"}`, events `{"device":"Headphones"}`), bound to loopback only and protected by a per-install token stored in the user's profile ([[IPC and Background Workers]]).
2. The plugin connects on `onWillAppear` of the first key, shows `"App not running"` as the title when the pipe is missing, and retries every 5 s.
3. Pressing the key sends `cycle`; titles update from the app's events (the app is the source of truth).
4. Long press opens the app's settings window (`{"cmd":"show"}`).
5. The manifest's `ApplicationsToMonitor` lists the tray app's process so the plugin reacts to launch/exit events (`streamDeck.system.onApplicationDidLaunch`).
6. **Done when:** the key works whether the tray app starts before or after Stream Deck, and closing the app turns the key into "App not running" within 2 s.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Per-key state in class fields (`this.count`) | All keys with this action share one value | `Map` keyed by `ev.action.id` |
| Calling `setTitle` on `ev.action` without narrowing (SDK 3) | Type error; dial/Neo actions differ | `if (ev.action.isKey())` |
| `setInterval` with no `onWillDisappear` cleanup | Leaks timers every page switch | Clear and delete in `onWillDisappear` |
| Counting down with `remaining -= 1000` | Drifts when the PC sleeps or intervals throttle | Store absolute `endsAt`, compute remaining from `Date.now()` |
| SDK 1/2 snippets (`getSettings<T>()`, relying on `onDidReceiveSettings` after `getSettings`) | Changed in SDK 3 | `SingletonAction<Settings>` types; settings events come from the property inspector |
| `"SDKVersion": 2` and `"MinimumVersion": "6.4"` copied from old examples | Maker Console's 2026 rules ask for SDK 3+; fields differ by version | `3` and `"7.1"` (validated here) |
| Image paths with `.png` in the manifest | Stream Deck appends the extension and picks `@2x` | Paths without extension |
| Changing the plugin or action UUID after release | Users' keys break | UUIDs are permanent |
| Hard-coding API keys in `plugin.ts` | Anyone can unzip the `.streamDeckPlugin` | User-entered global settings |
| Doing native work (audio, windows) inside the plugin | Fragile, platform-specific | Companion app + IPC |

## Pitfalls
- **Node version mismatch:** your machine runs Node 26 for tooling; Stream Deck runs the manifest's Node 24. Don't use APIs newer than Node 24 in plugin code.
- **Plugin restarts:** Stream Deck restarts plugins on updates and crashes; design for losing in-memory state.
- **`streamdeck validate` needs a build first** (it checks `CodePath` exists) — run `build` before `validate`, as `npm run check` does.
- **Logs folder growth:** keep `info` logs short; don't log every tick.
- **Property inspector is a web page** in a different process; it can't import your plugin code. Communicate with settings or `sendToPlugin`.
- **Games and automation:** keys that send input to competitive games can break terms of service; see [[Anti-Cheat Compatibility Checklist]].

## FAQ
**Can I use plain JavaScript?** Yes, but the SDK's types catch most SDK-3 union mistakes; keep TypeScript.

**esbuild instead of Rollup?** Possible (bundle to `bin/plugin.js` as ESM and emit the `package.json`), but Elgato's generator and docs use Rollup; stay with it unless build time hurts.

**How do I debug?** With `"Debug": "enabled"`, attach VS Code's Node debugger to the plugin process; `npm run watch` restarts the plugin on each build. Check `logs/` first.

**Dials and the touch strip?** Add `"Encoder"` to `Controllers`, handle `onDialRotate`/`onDialDown`/`onTouchTap`, and use `setFeedback` layouts (guide note).

## Unverified / changes fast
- `sdpi-components` script URL and element names; Marketplace icon sizes and Maker Console rules.
- Whether `"Debug": "enabled"` is accepted in Marketplace submissions.
- Stream Deck app versions that ship Node 24, and future SDK 3.x minor changes.
- Runtime behaviour in the Stream Deck app (not loaded here).

## Real-world references
- `elgatosf/streamdeck` (SDK) and `elgatosf/cli` repos and their samples; open-source plugins for OBS, Discord and smart-home control — see [[Reference Repos - Developer Tools, Editors and AI Apps]].
- Elgato Stream Deck SDK docs (manifest, actions, property inspector) — see [[Official Documentation Directory]].

## Sources
- Build check 2026-12-01 (Windows 11, Node 26.13.1, npm 11.20): installs of the versions above; `tsc --noEmit` clean; Vitest 3 passed (4 with the key-image test added afterwards); Rollup build 78 KB; `streamdeck validate` passed; `streamdeck pack` produced a 28 KB `.streamDeckPlugin`; CLI command list from `streamdeck --help`.
- `npm view` on 2026-12-01: `@elgato/streamdeck` 3.0.7 (engines node ≥ 20.5.1; depends on `ws`, `@elgato/utils`, `@streamdeck/core`), `@elgato/cli` 1.10.6.
- `@elgato/schemas` manifest schema (installed with the CLI): conditional on `Software.MinimumVersion`.
- [[Stream Deck and OBS Plugins Build Guide]] for SDK 3 behaviour changes and Maker Console rules.

## Related
- [[Stream Deck and OBS Plugins Build Guide]] · [[Template - Obsidian Plugin]] · [[Template - VS Code Extension]] · [[AI Build Kit MOC]]
- [[Template - WPF Tray Utility]] · [[IPC and Background Workers]] · [[Gaming Utility Apps MOC]]
- [[Cookbook - TypeScript and Node Everyday Tasks]] · [[Release Readiness Checklist - Any App]]
