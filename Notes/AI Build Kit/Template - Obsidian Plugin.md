---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [buildkit, template, obsidian, plugin, typescript, esbuild, vitest, eslint]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete, build-checked Obsidian community plugin skeleton (obsidian 1.14.4 typings, TypeScript 6.0.3, esbuild 0.28.2, Vitest 5, ESLint 10 + eslint-plugin-obsidianmd 0.6): status bar, ribbon, commands with checkCallback, debounced editor events, rename handling, the 1.13+ declarative settings API, pure tested logic, version bump script, release workflow, community submission steps, CLAUDE.md and review-guideline rules."
use-when: ["starting a new Obsidian plugin", "an AI needs the exact file layout and APIs for an Obsidian plugin before adding features", "adding settings, commands, status bar items or editor events to an Obsidian plugin", "preparing an Obsidian plugin for community submission and releases", "making a plugin work on Obsidian mobile"]
stack: [obsidian, typescript, esbuild, vitest, eslint, npm, github-actions]
level: beginner
---

# Template - Obsidian Plugin

> [!summary] TL;DR
> - **Versions (npm, 2026-12-01):** `obsidian` `1.14.4` (typings; the app provides the runtime), `typescript` **`6.0.3`** (not 7: `typescript-eslint` 8.74 requires `<6.1.0`), `esbuild` `0.28.2`, `vitest` `5.1.2`, `eslint` `10.16.0`, `typescript-eslint` `8.74.0`, `eslint-plugin-obsidianmd` `0.6.0`, `@types/node` `26.x`. Node 26.13.1, npm 11.20.
> - **Build check (2026-12-01, Windows 11):** `tsc --noEmit` clean, `eslint .` clean, `vitest run` **6 passed**, production esbuild produced a 4.3 KB `main.js`. **Not loaded into Obsidian** (no app in the build environment).
> - **Four fixes found while checking:** TypeScript 6 rejects `baseUrl` (deprecated: remove it); `Plugin.settings` now exists on the base class (since 1.13.0), so declare `override settings`; the Obsidian ESLint plugin bans the `builtin-modules` package (use `builtinModules` from `node:module`); npm 11 blocks esbuild's install script until you run `npm install-scripts approve esbuild` (writes `"allowScripts"` to `package.json`).
> - **Settings:** Obsidian 1.13 added a **declarative settings API** (`getSettingDefinitions()`), which makes your settings appear in Obsidian's settings search. This template uses it and sets `minAppVersion` to `1.13.0`. For older apps, use the classic `display()` + `new Setting(...)` (shown below).
> - **Ship:** a GitHub release whose tag equals `manifest.json` `version` (no `v` prefix) with `main.js`, `manifest.json`, `styles.css` attached; first release then a PR to `obsidianmd/obsidian-releases`.
> - Siblings: [[Template - VS Code Extension]] (same esbuild pattern), [[Template - Chrome MV3 Extension]]. Product and review guidance: [[VS Code and Obsidian Plugins Build Guide]].

## Use this note when
- You're writing an Obsidian plugin (commands, status bar, editor features, views, Markdown processors).
- An AI is about to "make an Obsidian plugin": give it this tree, the CLAUDE.md and the rules below so it doesn't use Node `fs`, `innerHTML` or the global `app`.
- Read instead: deciding whether a plugin is the right product → [[VS Code and Obsidian Plugins Build Guide]]; other editor extensions → [[Template - VS Code Extension]]; browser extensions → [[Template - Chrome MV3 Extension]]; TS recipes → [[Cookbook - TypeScript and Node Everyday Tasks]].

## Decision guide

| If… | Then |
|---|---|
| Plugin must work on phones and tablets | `isDesktopOnly: false`; no Node/Electron APIs (`fs`, `path`, `child_process`); use `app.vault` and `requestUrl`; no status bar on mobile |
| Needs Node or Electron (local processes, native files outside the vault) | `isDesktopOnly: true`; import Node modules only inside desktop code paths |
| Changes how notes render in reading view | `registerMarkdownPostProcessor` / `registerMarkdownCodeBlockProcessor` |
| Changes the live editor | CodeMirror 6 extension via `registerEditorExtension` (`@codemirror/*` are provided by Obsidian: mark them external) |
| A side panel | `registerView` + an `ItemView` subclass |
| Edits note contents | `app.vault.process(file, fn)` (atomic read-modify-write), or `app.fileManager.processFrontMatter` for YAML |
| Calls a web API | `requestUrl` from `obsidian` (no CORS problems, works on mobile); disclose network use in the README |
| Stores an API key | Obsidian `SecretStorage` via a `type: "secret"` setting (1.13.2+), not plain `data.json` |
| Target users on Obsidian < 1.13 | Classic settings tab (`display()`), `minAppVersion` lower, and no `override settings` reliance at runtime (it's type-only) |

## File tree

Build-checked on 2026-12-01.

```text
word-goal/
├── manifest.json          # id, name, version, minAppVersion, isDesktopOnly
├── versions.json          # plugin version -> minimum Obsidian version
├── package.json
├── package-lock.json
├── tsconfig.json
├── esbuild.config.mjs
├── eslint.config.mjs
├── version-bump.mjs
├── styles.css
├── CLAUDE.md                          # agent rules (below)
├── .github/workflows/release.yml      # not run
├── src/
│   ├── main.ts            # Plugin subclass: wiring only
│   ├── settings.ts        # settings type, defaults, declarative settings tab
│   └── words.ts           # pure logic, no Obsidian imports
└── tests/
    └── words.test.ts
```

Example plugin: **Word Goal** shows words written today against a daily goal in the status bar, with a ribbon icon, two commands and three settings. Replace `words.ts` with your own logic and keep the shape.

## Create, build, test, try it

Ran on 2026-12-01 (except the "load into Obsidian" steps).

```bash
mkdir word-goal && cd word-goal
# create package.json (below), then:
npm install --save-dev obsidian@1.14.4 typescript@6.0.3 esbuild@0.28.2 vitest@5.1.2 \
  @types/node@26 eslint@10 typescript-eslint@8.74 eslint-plugin-obsidianmd@0.6.0 globals
npm install-scripts approve esbuild     # npm 11: allow esbuild's postinstall
npx tsc --noEmit                         # 0 errors
npx eslint .                             # 0 problems
npx vitest run                           # 6 passed
npm run build                            # main.js (production, minified)
npm run dev                              # watch mode with inline source maps
```

Load it into a **test vault** (never your real vault while developing):

1. Create `<test-vault>/.obsidian/plugins/word-goal/`.
2. Copy or symlink `main.js`, `manifest.json`, `styles.css` into it (symlink the whole repo folder there to develop in place).
3. Obsidian → Settings → Community plugins → turn off Restricted mode → enable **Word Goal**.
4. Install the community "Hot Reload" plugin in the test vault to reload on rebuild (**unverified** that it supports 1.14).
5. Open the developer console (Ctrl+Shift+I / Cmd+Option+I) for errors.

## Files

### manifest.json

```json
{
  "id": "word-goal",
  "name": "Word Goal",
  "version": "1.0.0",
  "minAppVersion": "1.13.0",
  "description": "Shows today's words written against a daily goal in the status bar.",
  "author": "Your Name",
  "authorUrl": "https://github.com/your-name",
  "isDesktopOnly": false
}
```

Rules for submission (Obsidian's guidelines, summarised): the `id` can't contain "obsidian", must match the folder name and is permanent; the description is one sentence ending with a full stop, without "This plugin…"; `version` uses `x.y.z` semver.

### versions.json

```json
{
  "1.0.0": "1.13.0"
}
```

Obsidian uses this to offer older plugin versions to users on older app versions.

### package.json

Build-checked on 2026-12-01.

```json
{
  "name": "word-goal",
  "version": "1.0.0",
  "description": "Daily word-count goal in the status bar.",
  "private": true,
  "type": "module",
  "main": "main.js",
  "scripts": {
    "dev": "node esbuild.config.mjs",
    "build": "tsc --noEmit && node esbuild.config.mjs production",
    "lint": "eslint .",
    "test": "vitest run",
    "check": "npm run lint && npm run test && npm run build",
    "version": "node version-bump.mjs && git add manifest.json versions.json"
  },
  "keywords": ["obsidian", "plugin"],
  "license": "MIT",
  "devDependencies": {
    "@types/node": "^26.6.11",
    "esbuild": "^0.28.2",
    "eslint": "^10.16.0",
    "eslint-plugin-obsidianmd": "^0.6.0",
    "globals": "^17.15.0",
    "obsidian": "^1.14.4",
    "typescript": "^6.0.3",
    "typescript-eslint": "8.74",
    "vitest": "^5.1.2"
  },
  "allowScripts": {
    "esbuild@0.28.2": true
  }
}
```

- `obsidian` is a **dev** dependency: it only provides types; the running app supplies the module.
- `allowScripts` was written by `npm install-scripts approve esbuild` (npm 11.20). Re-approve after bumping esbuild (the entry names the exact version). With pnpm 12 the equivalent is `allowBuilds` in `pnpm-workspace.yaml` (see [[AI Build Kit MOC]] common fixes).

### tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["DOM", "ES2022"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "types": ["node"],
    "noEmit": true
  },
  "include": ["src/**/*.ts", "tests/**/*.ts"]
}
```

The official sample plugin's `"baseUrl": "."` fails on TypeScript 6 with TS5101 (deprecated, removed in 7); it isn't needed with `moduleResolution: "Bundler"`. `noImplicitOverride` is what surfaced the new `Plugin.settings` base member.

### esbuild.config.mjs

```js
import esbuild from "esbuild";
import process from "node:process";
import { builtinModules } from "node:module";

const prod = process.argv[2] === "production";

const context = await esbuild.context({
  banner: { js: "/* Word Goal - bundled with esbuild. Source: https://github.com/your-name/word-goal */" },
  entryPoints: ["src/main.ts"],
  bundle: true,
  // Provided by Obsidian at runtime; never bundle them.
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/common",
    "@lezer/highlight",
    "@lezer/lr",
    ...builtinModules,
  ],
  format: "cjs",
  target: "es2022",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  minify: prod,
  outfile: "main.js",
});

if (prod) {
  await context.rebuild();
  await context.dispose();
} else {
  await context.watch();
}
```

Obsidian loads `main.js` as CommonJS, so `format: "cjs"` is required. Bundling your own copy of `@codemirror/*` breaks editor extensions ("Unrecognized extension value" errors) because two copies of CodeMirror can't share state.

### eslint.config.mjs

```js
import tseslint from "typescript-eslint";
import obsidianmd from "eslint-plugin-obsidianmd";
import globals from "globals";

export default tseslint.config(
  { ignores: ["main.js", "node_modules/**", "esbuild.config.mjs", "version-bump.mjs", "eslint.config.mjs"] },
  ...obsidianmd.configs.recommended,
  {
    files: ["src/**/*.ts", "tests/**/*.ts"],
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
);
```

`eslint-plugin-obsidianmd` encodes many review guidelines (it flagged `builtin-modules` as a banned dependency and warned when the settings tab didn't implement `getSettingDefinitions()`). Run it before submitting.

### version-bump.mjs

```js
import { readFileSync, writeFileSync } from "node:fs";

// Run by `npm version patch|minor|major`: copies the new version into manifest.json
// and records which minimum Obsidian version it needs in versions.json.
const targetVersion = process.env.npm_package_version;
const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const { minAppVersion } = manifest;
manifest.version = targetVersion;
writeFileSync("manifest.json", JSON.stringify(manifest, null, 2) + "\n");

const versions = JSON.parse(readFileSync("versions.json", "utf8"));
versions[targetVersion] = minAppVersion;
writeFileSync("versions.json", JSON.stringify(versions, null, 2) + "\n");
```

`npm version patch` then bumps `package.json`, runs this script, commits and creates a tag. Configure `npm config set tag-version-prefix ""` so tags are `1.0.1`, not `v1.0.1` (Obsidian requires the tag to equal the manifest version).

### styles.css

```css
/* Scope every rule to the plugin and use Obsidian's CSS variables so themes work. */
.word-goal-status.is-done {
  color: var(--text-success);
}
.word-goal-status {
  cursor: pointer;
  font-variant-numeric: tabular-nums;
}
```

No hard-coded colours, no global selectors, no `!important`; themes and snippets must still work.

### src/words.ts (pure logic)

```ts
/** Pure helpers: no Obsidian imports, so they run in Vitest without the app. */

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
const FENCED_CODE = /^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;
const COMMENT = /%%[\s\S]*?%%/g;
const WIKILINK_ALIAS = /\[\[[^\]|]*\|([^\]]*)\]\]/g;
const WIKILINK = /\[\[([^\]]*)\]\]/g;
const MD_LINK = /!?\[([^\]]*)\]\([^)]*\)/g;
const URL = /\bhttps?:\/\/\S+/g;

export function countWords(markdown: string): number {
  const text = markdown
    .replace(FRONTMATTER, "")
    .replace(FENCED_CODE, "")
    .replace(COMMENT, "")
    .replace(WIKILINK_ALIAS, "$1")
    .replace(WIKILINK, "$1")
    .replace(MD_LINK, "$1")
    .replace(URL, "");
  // Intl.Segmenter counts words correctly for languages without spaces (Japanese, Chinese, Thai).
  const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
  let n = 0;
  for (const s of segmenter.segment(text)) if (s.isWordLike) n++;
  return n;
}

export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export interface DayTally {
  date: string;
  /** Word count per file path when first seen today. */
  baselines: Record<string, number>;
  /** Latest word count per file path today. */
  latest: Record<string, number>;
}

export function newDay(date: string): DayTally {
  return { date, baselines: {}, latest: {} };
}

/** Record a file's current count; returns the updated tally (pure). */
export function record(tally: DayTally, path: string, words: number, today: string): DayTally {
  const t = tally.date === today ? tally : newDay(today);
  return {
    date: t.date,
    baselines: path in t.baselines ? t.baselines : { ...t.baselines, [path]: words },
    latest: { ...t.latest, [path]: words },
  };
}

/** Net words written today across files; deletions below the baseline don't go negative. */
export function writtenToday(tally: DayTally): number {
  let total = 0;
  for (const [path, latest] of Object.entries(tally.latest)) {
    total += Math.max(0, latest - (tally.baselines[path] ?? latest));
  }
  return total;
}

export function progressLabel(written: number, goal: number): string {
  const pct = goal > 0 ? Math.min(100, Math.floor((written / goal) * 100)) : 0;
  return `${written.toLocaleString()} / ${goal.toLocaleString()} words (${pct}%)`;
}
```

`Intl.Segmenter` is available in Obsidian's Electron and in modern mobile WebViews; it is far better than `split(/\s+/)` for CJK text. Local date keys (not `toISOString()`, which is UTC) make "today" match the user's clock.

### src/settings.ts (declarative settings, Obsidian 1.13+)

```ts
import { App, PluginSettingTab, type SettingDefinitionItem } from "obsidian";
import type WordGoalPlugin from "./main";
import { newDay, localDateKey, type DayTally } from "./words";

export interface WordGoalSettings {
  dailyGoal: number;
  showInStatusBar: boolean;
  tally: DayTally;
}

export const DEFAULT_SETTINGS: WordGoalSettings = {
  dailyGoal: 500,
  showInStatusBar: true,
  tally: newDay(localDateKey()),
};

/**
 * Declarative settings (Obsidian 1.13+): Obsidian renders the rows, indexes them for
 * settings search, and reads/writes `plugin.settings[key]` through get/setControlValue.
 */
export class WordGoalSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: WordGoalPlugin,
  ) {
    super(app, plugin);
  }

  override getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: "Daily goal",
        desc: "Words to write each day, across all notes.",
        aliases: ["target", "word count"],
        control: {
          type: "number",
          key: "dailyGoal",
          defaultValue: DEFAULT_SETTINGS.dailyGoal,
          min: 1,
          max: 100_000,
          step: 50,
          validate: (v) => (Number.isInteger(v) && v > 0 ? undefined : "Enter a whole number above 0"),
        },
      },
      {
        name: "Show in status bar",
        desc: "Desktop only: mobile has no status bar.",
        control: { type: "toggle", key: "showInStatusBar", defaultValue: true },
      },
      {
        name: "Reset today",
        desc: "Start today's count from zero.",
        action: () => {
          this.plugin.settings.tally = newDay(localDateKey());
          void this.plugin.saveSettings();
        },
      },
    ];
  }

  override async setControlValue(key: string, value: unknown): Promise<void> {
    await super.setControlValue(key, value); // updates plugin.settings and persists
    this.plugin.refreshStatus();
  }
}
```

Control types in the 1.14.4 typings: `toggle`, `dropdown`, `text`, `textarea`, `number`, `file`, `folder`, `slider`, `color`, `secret` (1.13.2+, stores only a reference; the value lives in `app.secretStorage`). Rows can also be `action`, `render` (custom DOM), groups, lists and pages. Runtime behaviour (persistence timing, validation display) was **not observed in the app**; check in a test vault.

Classic alternative for apps older than 1.13 (not run — check before use):

```ts
import { PluginSettingTab, Setting } from "obsidian";

export class LegacySettingTab extends PluginSettingTab {
  // constructor as above
  override display(): void {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl)
      .setName("Daily goal")
      .setDesc("Words to write each day, across all notes.")
      .addText((text) =>
        text.setValue(String(this.plugin.settings.dailyGoal)).onChange(async (value) => {
          const n = Number.parseInt(value, 10);
          if (Number.isFinite(n) && n > 0) {
            this.plugin.settings.dailyGoal = n;
            await this.plugin.saveSettings();
          }
        }),
      );
  }
}
```

### src/main.ts (wiring)

```ts
import { MarkdownView, Notice, Plugin, TFile, debounce } from "obsidian";
import { DEFAULT_SETTINGS, WordGoalSettingTab, type WordGoalSettings } from "./settings";
import { countWords, localDateKey, progressLabel, record, writtenToday } from "./words";

export default class WordGoalPlugin extends Plugin {
  override settings: WordGoalSettings = structuredClone(DEFAULT_SETTINGS);
  private statusEl: HTMLElement | null = null;

  override async onload(): Promise<void> {
    await this.loadSettings();

    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass("word-goal-status");
    this.registerDomEvent(this.statusEl, "click", () => this.showProgress());

    this.addRibbonIcon("target", "Word goal: show today's progress", () => this.showProgress());

    this.addCommand({
      id: "show-progress",
      name: "Show today's progress",
      callback: () => this.showProgress(),
    });

    this.addCommand({
      id: "count-current-note",
      name: "Count words in current note",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view) return false;
        if (!checking) new Notice(`${countWords(view.editor.getValue()).toLocaleString()} words`);
        return true;
      },
    });

    // Debounced: editor-change fires on every keystroke.
    const onEdit = debounce(
      (text: string, file: TFile) => {
        this.settings.tally = record(this.settings.tally, file.path, countWords(text), localDateKey());
        this.refreshStatus();
        void this.saveSettings();
      },
      750,
      true,
    );

    this.registerEvent(
      this.app.workspace.on("editor-change", (editor, info) => {
        if (info.file) onEdit(editor.getValue(), info.file);
      }),
    );

    // Keep counts right when files are renamed or deleted.
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        const t = this.settings.tally;
        if (oldPath in t.latest) {
          t.latest[file.path] = t.latest[oldPath] ?? 0;
          t.baselines[file.path] = t.baselines[oldPath] ?? 0;
          delete t.latest[oldPath];
          delete t.baselines[oldPath];
          void this.saveSettings();
        }
      }),
    );

    this.addSettingTab(new WordGoalSettingTab(this.app, this));

    // A new day while Obsidian stays open: re-check every minute.
    this.registerInterval(window.setInterval(() => this.refreshStatus(), 60_000));
    this.app.workspace.onLayoutReady(() => this.refreshStatus());
  }

  override onunload(): void {
    // Everything added with register*/add* is cleaned up automatically.
  }

  private written(): number {
    if (this.settings.tally.date !== localDateKey()) return 0;
    return writtenToday(this.settings.tally);
  }

  refreshStatus(): void {
    if (!this.statusEl) return;
    this.statusEl.toggle(this.settings.showInStatusBar);
    const written = this.written();
    this.statusEl.setText(progressLabel(written, this.settings.dailyGoal));
    this.statusEl.toggleClass("is-done", written >= this.settings.dailyGoal);
  }

  private showProgress(): void {
    new Notice(`Today: ${progressLabel(this.written(), this.settings.dailyGoal)}`);
  }

  async loadSettings(): Promise<void> {
    const saved = (await this.loadData()) as Partial<WordGoalSettings> | null;
    this.settings = { ...structuredClone(DEFAULT_SETTINGS), ...saved };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.refreshStatus();
  }
}
```

Why it's shaped this way:
- **Everything goes through `register*`/`add*`** (events, DOM events, intervals, commands, status bar) so disabling the plugin cleans up with no leaks; `onunload` stays empty.
- **`checkCallback`** hides the command when it can't run (no Markdown view open).
- **Debounce with `resetTimer = true`** (third argument) waits until typing pauses; saving `data.json` on every keystroke would hammer disk and sync services.
- **`this.app`**, never the global `app` (deprecated, and breaks with multiple windows).
- **No default hotkeys** on commands: they collide with users' own; let users assign them.
- `setText`/`createEl`, never `innerHTML` with dynamic content (XSS in notes is real; reviewers reject it).

### tests/words.test.ts

Ran on 2026-12-01: 6 passed.

```ts
import { describe, expect, it } from "vitest";
import { countWords, localDateKey, newDay, progressLabel, record, writtenToday } from "../src/words";

describe("countWords", () => {
  it("ignores frontmatter, code blocks, comments and URLs", () => {
    const md = [
      "---",
      "tags: [a, b]",
      "---",
      "Hello brave new world.",
      "```ts",
      "const notCounted = 1;",
      "```",
      "%% hidden comment %%",
      "See https://example.com/page now.",
    ].join("\n");
    expect(countWords(md)).toBe(6); // Hello brave new world See now
  });

  it("counts link text, not targets", () => {
    expect(countWords("Read [[Some Note|this note]] and [the docs](https://x.y/z).")).toBe(6); // Read this note and the docs
  });

  it("counts words in languages without spaces", () => {
    expect(countWords("今日は良い天気です")).toBeGreaterThan(1);
  });
});

describe("daily tally", () => {
  it("measures net words per file and never goes negative", () => {
    const today = "2026-12-01";
    let t = newDay(today);
    t = record(t, "a.md", 100, today); // baseline 100
    t = record(t, "a.md", 160, today); // +60
    t = record(t, "b.md", 10, today); // baseline 10
    t = record(t, "b.md", 0, today); // deleted text: 0, not -10
    expect(writtenToday(t)).toBe(60);
  });

  it("starts a new day when the date changes", () => {
    let t = record(newDay("2026-11-30"), "a.md", 50, "2026-11-30");
    t = record(t, "a.md", 80, "2026-12-01");
    expect(t.date).toBe("2026-12-01");
    expect(writtenToday(t)).toBe(0); // 80 becomes the new baseline
  });

  it("formats progress and date keys", () => {
    expect(progressLabel(250, 500)).toBe("250 / 500 words (50%)");
    expect(localDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
```

Only pure modules are unit-tested; code that touches `obsidian` is checked by type-checking and by hand in a test vault (the `obsidian` package has types but no runtime to import in Node). Keep `main.ts` thin so this split stays honest.

### CLAUDE.md

Not run — check before use. Adapt from [[CLAUDE.md and AGENTS.md Templates per Project Type]].

```markdown
# word-goal — Obsidian plugin

## Commands
- Install: `npm ci`
- Check everything: `npm run check` (eslint, vitest, tsc, production build)
- Dev: `npm run dev` (watch), plugin folder symlinked into a TEST vault only

## Rules
- TypeScript 6.0.x (typescript-eslint doesn't support 6.1+/7 yet). Strict mode, noImplicitOverride.
- Only `src/main.ts` and UI files import from "obsidian". Logic lives in pure modules with Vitest tests.
- Use `this.app`, never the global `app`. Register everything (`registerEvent`, `registerDomEvent`, `registerInterval`, `addCommand`) so unload cleans up.
- No `innerHTML`/`outerHTML` with dynamic content; use `createEl`, `setText`.
- No Node or Electron imports unless manifest says isDesktopOnly: true.
- Edit notes with `app.vault.process` / `app.fileManager.processFrontMatter`, never read-then-modify.
- Network calls only via `requestUrl`, disclosed in README. Secrets via SecretStorage, never data.json.
- No default hotkeys. Command names in sentence case without the plugin name.
- CSS scoped to plugin classes, Obsidian CSS variables only.
- Bump versions with `npm version patch|minor|major` (tags without a "v").
```

### .github/workflows/release.yml

Not run — check before use.

```yaml
name: release
on:
  push:
    tags: ["*.*.*"]          # e.g. 1.0.1, no "v" prefix
permissions:
  contents: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v6
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run check
      - name: Check tag matches manifest
        run: test "$(node -p "require('./manifest.json').version")" = "${GITHUB_REF_NAME}"
      - name: Create draft release
        env:
          GH_TOKEN: ${{ github.token }}
        run: gh release create "$GITHUB_REF_NAME" main.js manifest.json styles.css --draft --title "$GITHUB_REF_NAME" --generate-notes
```

Draft first, check the assets, then publish. Obsidian reads `manifest.json` from the repository's default branch to learn the latest version, and downloads assets from the release with that tag.

## Submitting to the community list

1. Repo public, README with what it does, screenshots, network/data disclosure, and a licence.
2. First release published (tag `1.0.0`, three assets).
3. Fork `obsidianmd/obsidian-releases`, add an entry to `community-plugins.json` (`id`, `name`, `author`, `description`, `repo`), open a PR using the template checklist.
4. An automated bot validates the manifest and release; a human review follows (often weeks; **unverified** current queue times).
5. After acceptance, updates are just new releases plus the `manifest.json` bump on the default branch.

Review rejections are commonly about: `innerHTML`, global `app`, missing cleanup, default hotkeys, plugin name in command names, unnecessary `console.log`, hard-coded styles, telemetry or network calls without disclosure, using `vault.modify` where `process` is required, and obfuscated or minified-only source.

## What great looks like
- [ ] `npm run check` passes: ESLint with `eslint-plugin-obsidianmd`, Vitest, `tsc --noEmit`, production build.
- [ ] Works with the plugin disabled and re-enabled ten times without duplicate status items, listeners or intervals.
- [ ] Mobile: tested on iOS or Android (or `isDesktopOnly: true` stated honestly).
- [ ] Settings appear in Obsidian's settings search (declarative API) and survive restart.
- [ ] No `innerHTML`, no global `app`, no default hotkeys, no Node APIs on mobile paths.
- [ ] Note edits use `vault.process` / `processFrontMatter`; large vaults (10,000+ notes) stay responsive (no full-vault scans on every keystroke).
- [ ] Network use and data handling disclosed; keys in SecretStorage.
- [ ] Theme-friendly CSS (light, dark, a community theme) checked visually.
- [ ] Release tag equals manifest version; `versions.json` updated; assets attached.

## Worked example 1: an "AI summary" command with your own key

**Plugin:** "Summarise note" — a command that sends the current note to Claude and inserts a summary callout at the top. Bring-your-own-key, desktop and mobile.

1. **Settings:** a `type: "secret"` control for the API key (1.13.2+), a dropdown for model (`claude-haiku-5-5` default, `claude-sonnet-5-5`), a max-note-size number.
2. **Network:** `requestUrl({ url: "https://api.anthropic.com/v1/messages", method: "POST", headers: {...}, body: JSON.stringify(...) })` because `fetch` hits CORS in Obsidian and the official SDK targets Node/browsers (**unverified** whether `@anthropic-ai/sdk` works inside Obsidian's renderer; `requestUrl` is the safe route). Send API version and auth headers per [[Claude API from TypeScript]]; no `temperature` (removed in API 2026-10-21).
3. **Edit:** `app.vault.process(file, (data) => insertAfterFrontmatter(data, callout))` — pure `insertAfterFrontmatter` unit-tested.
4. **UX:** a Notice "Summarising…", the command hidden via `checkCallback` when no Markdown view is active, an error Notice with the HTTP status on failure, and an Undo hint (Ctrl+Z works because the change is a normal edit).
5. **Disclosure:** README states the note text is sent to Anthropic when the command runs, nothing is sent otherwise, and the key is stored in Obsidian's secret storage.
6. **Done when:** a 3,000-word note gets a correct summary on desktop and mobile, a missing key shows "Add your API key in settings", and the plugin passes ESLint.

## Worked example 2: a code-block renderer for a game design vault

**Plugin:** a Roblox or indie-game team keeps item tables in notes as YAML code blocks; the plugin renders them as a sortable table in reading view.

````markdown
```item-table
- id: sword_basic
  name: Basic Sword
  damage: 12
  price: 150
- id: sword_fire
  name: Fire Sword
  damage: 20
  price: 900
```
````

1. `this.registerMarkdownCodeBlockProcessor("item-table", (source, el) => render(parseItems(source), el))`.
2. `parseItems` uses Obsidian's `parseYaml` and validates each row (required `id`, numeric `damage`/`price`); bad rows render as a visible warning row, never a thrown error.
3. `render` builds the table with `el.createEl("table")` / `createEl("td", { text })`; column headers are buttons that sort in place.
4. A command "Copy item table as JSON" uses `checkCallback` to find the block under the cursor and copies JSON for the game's data pipeline ([[Template - Roblox Rojo Project]] reads it at build time).
5. Tests: `parseItems` and sorting in Vitest; rendering checked by hand in a test vault in light and dark themes.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `"typescript": "^7"` or latest | `typescript-eslint` 8.74 requires `<6.1.0`; lint breaks | Pin `typescript@6.0.x` until typescript-eslint supports 7 |
| Keeping `"baseUrl": "."` from old samples | TS5101 error on TypeScript 6 | Remove it |
| `settings: MySettings` without `override` | Error with `noImplicitOverride` since obsidian 1.13 typings | `override settings: MySettings` |
| `import builtins from "builtin-modules"` | Banned by `eslint-plugin-obsidianmd` | `builtinModules` from `node:module` |
| Bundling `@codemirror/*` | Duplicate CodeMirror instances break the editor | Mark them external |
| Global `app` | Deprecated; breaks pop-out windows | `this.app` |
| `element.innerHTML = userText` | XSS; review rejection | `createEl`, `setText` |
| `vault.read` then `vault.modify` | Lost edits if the file changed between | `vault.process` |
| `fetch()` to third-party APIs | CORS errors in the app | `requestUrl` |
| `import fs from "fs"` in a mobile-compatible plugin | Crashes on mobile | Vault API, or `isDesktopOnly: true` |
| Saving settings on every keystroke | Disk churn, sync conflicts | Debounce |
| Default hotkeys | Conflicts with user shortcuts | Leave hotkeys to users |
| Tag `v1.0.0` | Obsidian can't match the release to the manifest | Tag `1.0.0` |

## Pitfalls
- **`data.json` syncs** across devices with Obsidian Sync or third-party sync; two devices writing it can conflict. Keep it small and merge-friendly; don't store large caches there.
- **Workspace not ready in `onload`:** files and views may not be available yet; do initial UI work in `app.workspace.onLayoutReady`.
- **Large vaults:** `app.vault.getMarkdownFiles()` on 50,000 notes is fine once; reading all of them on every event is not. Use `metadataCache` for links, tags and frontmatter.
- **Mobile status bar:** doesn't exist; offer a command or ribbon alternative (the template does).
- **Electron version drift:** Obsidian ships its own Electron/Chromium; very new web APIs may be missing. Check `navigator.userAgent` in the console.
- **Minified-only releases:** reviewers want readable source in the repo; the release `main.js` may be minified.

## FAQ
**npm or pnpm?** Either. The kit's web templates use pnpm 12 (`allowBuilds` in `pnpm-workspace.yaml`); this template uses npm because the official sample does, with npm 11's `allowScripts`.

**Can I use React or Svelte?** Yes, bundled by esbuild; mount into a view's `contentEl` and unmount in `onClose`. It adds size; plain DOM helpers are enough for most plugins.

**How do I test against a real vault in CI?** There is no official headless Obsidian. Keep logic pure and tested; do manual checks against a test vault before each release (a short script list in the PR template).

**Is the declarative settings API required?** No. The classic `display()` still works; the linter only warns. Use the declarative API when `minAppVersion ≥ 1.13.0` so settings are searchable.

## Unverified / changes fast
- Runtime behaviour of the declarative settings API (`getSettingDefinitions`, `setControlValue` persistence) — typings read on 2026-12-01, not run in the app.
- Obsidian review guidelines and queue times; the community "Hot Reload" plugin's compatibility.
- `typescript-eslint` support for TypeScript 6.1+/7 (check before upgrading).
- GitHub Action majors (`checkout@v7`, `setup-node@v6`).

## Real-world references
- `obsidianmd/obsidian-sample-plugin` and `obsidianmd/obsidian-api` (typings with `@since` tags) — the base this template updates.
- Popular open-source plugins (Dataview, Templater, Excalidraw) for patterns at scale — see [[Reference Repos - Developer Tools, Editors and AI Apps]].
- Obsidian developer docs (plugin guidelines, submission requirements) — see [[Official Documentation Directory]].

## Sources
- Build check 2026-12-01 (Node 26.13.1, npm 11.20.0): npm installs of the versions above; `tsc --noEmit`, `eslint .`, `vitest run` (6 passed) and the production esbuild ran; four fixes recorded in the TL;DR.
- `node_modules/obsidian/obsidian.d.ts` 1.14.4 read on 2026-12-01: `Plugin.settings` (since 1.13.0), `PluginSettingTab.getSettingDefinitions/getControlValue/setControlValue` (1.13.0), `SettingSecretControl` (1.13.2), `SecretStorage` (1.11.4), `requestUrl`, `Vault.process`.
- `npm view` on 2026-12-01: `typescript-eslint` peer range `typescript >=4.8.4 <6.1.0`; `obsidian` peer pins `@codemirror/view` 6.43.13 and `@codemirror/state` 6.7.6.

## Related
- [[VS Code and Obsidian Plugins Build Guide]] · [[Template - VS Code Extension]] · [[Template - Chrome MV3 Extension]] · [[AI Build Kit MOC]]
- [[Cookbook - TypeScript and Node Everyday Tasks]] · [[Errors and Fixes - TypeScript, Node and Web Builds]] · [[Coding Conventions - CSharp, TypeScript and Luau]]
- [[Definition of Done Checklists per App Type]] · [[Release Readiness Checklist - Any App]] · [[Claude API from TypeScript]]
