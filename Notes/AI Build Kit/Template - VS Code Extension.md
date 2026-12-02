---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, vscode, extension, typescript, webview, esbuild, vsce]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete copy-paste VS Code extension in strict TypeScript, the shape `yo code` generates with the esbuild option: commands, a status bar item, user settings, a webview panel with a nonce CSP and two-way messaging, unit + integration tests with @vscode/test-cli, F5 debug configs, and packaging/publishing with vsce 4 to the Marketplace and ovsx to Open VSX."
use-when: ["building a VS Code (or Cursor/VSCodium) extension", "an AI needs every file for a TypeScript extension with commands, settings and a webview", "writing integration tests that run inside VS Code", "packaging a .vsix and publishing to the Marketplace and Open VSX", "fixing activation, webview CSP or engine-version errors"]
stack: [vscode-extension-api, typescript, esbuild, mocha, vscode-test-cli, vsce, ovsx, pnpm]
level: intermediate
---

# Template - VS Code Extension

> [!summary] TL;DR
> - **Versions (npm, 2026-11-28):** `@types/vscode` up to `1.146.0` (pin it to your **minimum** engine, here `1.100.0`), `@vscode/vsce` `4.1.1` (Node `>=22`), `@vscode/test-cli` `0.0.15`, `@vscode/test-electron` `3.1.0`, `esbuild` `0.28.2`, `ovsx` `1.4.0`, `generator-code` `1.12.0` + `yo` `7.0.1`.
> - **Two builds:** esbuild bundles `src/extension.ts` → `dist/extension.js` (what ships); `tsc` compiles tests to `out/` (what `vscode-test` runs).
> - **Rule:** `engines.vscode` ≥ the `@types/vscode` version, or `vsce package` refuses. Commands you contribute activate the extension automatically (since VS Code 1.74); add `onStartupFinished` only for things like a status bar item.
> - **Webviews:** `enableScripts` + `localResourceRoots`, a per-load nonce in a strict CSP, assets via `webview.asWebviewUri`, and treat every incoming message as untrusted.
> - **Publish:** `vsce package` → test the `.vsix` → `vsce publish` (Marketplace) and `ovsx publish` (Open VSX, used by VSCodium, Cursor, Gitpod).
> - **Build check 2026-11-28:** install, type-check, lint, esbuild and `vsce package` pass (6.53 KB `.vsix`) after 4 small fixes; integration tests not run.

## Use this note when
- You are writing a VS Code extension (also runs in Cursor, Windsurf and VSCodium).
- An AI is generating one: give it this note and the commands you want.

Read instead:
- Which editor plugin platforms are worth it, Obsidian plugins, marketplace economics → [[VS Code and Obsidian Plugins Build Guide]].
- Raycast/PowerToys palettes → [[Raycast and PowerToys Command Palette Extensions]].
- Editor setup for your own work → [[Editors and IDE Setup]].
- An extension that drives an AI model → [[Claude API from TypeScript]] and [[AI Agents and MCP Servers as an App Type Build Guide]].

## Sample feature: Word Tools
- Status bar shows word count of the active file (setting `wordTools.showInStatusBar`).
- Command **Word Tools: Insert Date** inserts today's date in the format set by `wordTools.dateFormat`.
- Command **Word Tools: Show Stats** (or click the status bar) opens a webview with words, characters, lines and reading time, with a Refresh button that talks back to the extension.

## File tree

Built with Node 26 on 2026-11-28 (type-checked, built and packaged, not run).

```text
word-tools/
├─ .gitignore
├─ .vscodeignore
├─ .vscode-test.mjs
├─ .vscode/
│  ├─ extensions.json
│  ├─ launch.json
│  └─ tasks.json
├─ biome.json
├─ CHANGELOG.md
├─ esbuild.mjs
├─ icon.png                 (128×128, required for the Marketplace)
├─ LICENSE
├─ package.json
├─ pnpm-workspace.yaml      (pnpm 11+: lets esbuild and vsce-sign run install scripts)
├─ README.md                (becomes the Marketplace page)
├─ tsconfig.json
├─ media/
│  ├─ stats.css
│  └─ stats.js
└─ src/
   ├─ extension.ts
   ├─ config.ts
   ├─ stats-panel.ts
   ├─ lib/
   │  └─ text.ts
   └─ test/
      ├─ text.test.ts
      └─ extension.test.ts
```

## Create, run, test, deploy

Partly run with Node 26 on 2026-11-28: `pnpm install` and `pnpm package` passed; `yo code`, `watch`, `test` (needs a VS Code download), `code --install-extension` and publishing not run.

```powershell
# Option A: generator (choose New Extension (TypeScript), bundler: esbuild, package manager: pnpm)
pnpm dlx --package yo --package generator-code -- yo code

# Option B: create the files below by hand, then
pnpm install

# Develop: open the folder in VS Code and press F5 ("Run Extension").
# A second VS Code window (Extension Development Host) loads your extension.
pnpm watch                 # esbuild + tsc in watch mode (F5 starts this for you)

# Test (downloads a VS Code build into .vscode-test/ the first time)
pnpm test

# Package and install locally
pnpm package               # → word-tools-0.1.0.vsix
code --install-extension word-tools-0.1.0.vsix

# Publish (once: create a publisher at https://marketplace.visualstudio.com/manage
# and a token with Marketplace → Manage scope; Open VSX: token from open-vsx.org)
pnpm exec vsce login your-publisher
pnpm exec vsce publish                 # or: vsce publish minor  (bumps version)
pnpm exec ovsx publish word-tools-0.1.0.vsix -p $env:OVSX_TOKEN
```

## Config files

### package.json (the extension manifest)

Built with Node 26 on 2026-11-28 (type-checked, built and packaged, not run).

```json
{
  "name": "word-tools",
  "displayName": "Word Tools",
  "description": "Word count in the status bar, date insert and a stats panel.",
  "version": "0.1.0",
  "publisher": "your-publisher",
  "license": "MIT",
  "icon": "icon.png",
  "repository": { "type": "git", "url": "https://github.com/OWNER/word-tools" },
  "engines": { "vscode": "^1.100.0" },
  "categories": ["Other"],
  "keywords": ["word count", "writing", "markdown"],
  "main": "./dist/extension.js",
  "activationEvents": ["onStartupFinished"],
  "capabilities": {
    "untrustedWorkspaces": { "supported": true },
    "virtualWorkspaces": true
  },
  "contributes": {
    "commands": [
      { "command": "wordTools.insertDate", "title": "Insert Date", "category": "Word Tools" },
      { "command": "wordTools.showStats", "title": "Show Stats", "category": "Word Tools", "icon": "$(graph)" }
    ],
    "menus": {
      "editor/title": [{ "command": "wordTools.showStats", "when": "editorLangId == markdown", "group": "navigation" }],
      "commandPalette": [{ "command": "wordTools.insertDate", "when": "editorIsOpen && !editorReadonly" }]
    },
    "keybindings": [{ "command": "wordTools.insertDate", "key": "ctrl+alt+d", "mac": "cmd+alt+d", "when": "editorTextFocus" }],
    "configuration": {
      "title": "Word Tools",
      "properties": {
        "wordTools.showInStatusBar": {
          "type": "boolean",
          "default": true,
          "description": "Show the word count of the active editor in the status bar."
        },
        "wordTools.dateFormat": {
          "type": "string",
          "enum": ["iso", "uk", "long"],
          "enumDescriptions": ["2026-11-28", "28/11/2026", "28 November 2026"],
          "default": "iso",
          "description": "Format used by Insert Date."
        },
        "wordTools.wordsPerMinute": {
          "type": "number",
          "default": 230,
          "minimum": 50,
          "maximum": 1000,
          "description": "Reading speed used for the reading-time estimate."
        }
      }
    }
  },
  "scripts": {
    "vscode:prepublish": "pnpm run package:build",
    "compile": "pnpm run check-types && node esbuild.mjs",
    "package:build": "pnpm run check-types && node esbuild.mjs --production",
    "watch": "node esbuild.mjs --watch",
    "watch-tests": "tsc -p . -w --outDir out",
    "compile-tests": "tsc -p . --outDir out",
    "check-types": "tsc --noEmit",
    "lint": "biome check src",
    "pretest": "pnpm run compile-tests && pnpm run compile && pnpm run lint",
    "test": "vscode-test",
    "package": "vsce package --no-dependencies"
  },
  "devDependencies": {
    "@biomejs/biome": "^2.6.9",
    "@types/mocha": "^10.0.10",
    "@types/node": "^20.0.0",
    "@types/vscode": "1.100.0",
    "@vscode/test-cli": "^0.0.15",
    "@vscode/test-electron": "^3.1.0",
    "@vscode/vsce": "^4.1.1",
    "esbuild": "^0.28.2",
    "ovsx": "^1.4.0",
    "typescript": "^6.0.3"
  }
}
```

- `--no-dependencies` is right because esbuild bundles everything; it stops vsce trying to resolve `node_modules` (pnpm's layout confuses it).
- `@types/node` `^20` roughly matches the Node inside VS Code 1.100 (Electron 34/35 era). Raise both together.
- `activationEvents: ["onStartupFinished"]` is only for the status bar; drop it if your extension only has commands.
- `publisher` must be a publisher **ID** (letters, digits, hyphens), not a display name: `vsce package` rejects `YOUR_PUBLISHER`.

### pnpm-workspace.yaml

Built with Node 26 on 2026-11-28 (`pnpm install` passed, not run).

```yaml
allowBuilds:
  '@vscode/vsce-sign': true
  esbuild: true
```

pnpm 11+ blocks dependency install scripts and fails `pnpm install` with `ERR_PNPM_IGNORED_BUILDS` until they are allowed. `pnpm approve-builds esbuild @vscode/vsce-sign` writes this file for you.

### tsconfig.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "compilerOptions": {
    "module": "Node16",
    "moduleResolution": "Node16",
    "target": "ES2022",
    "lib": ["ES2022"],
    "types": ["node", "mocha", "vscode"],
    "outDir": "out",
    "rootDir": "src",
    "sourceMap": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedParameters": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

`"vscode"` in `types` resolves with `@types/vscode` `1.100.0` (checked 2026-11-28); if an older version errors on it, remove it (imports of `"vscode"` still resolve).

### esbuild.mjs

Built with Node 26 on 2026-11-28 (dev and `--production` builds ran, extension not run).

```js
import * as esbuild from "esbuild";

const production = process.argv.includes("--production");
const watch = process.argv.includes("--watch");

/** Print errors in a format VS Code's problem matcher understands. */
const problemMatcher = {
  name: "esbuild-problem-matcher",
  setup(build) {
    build.onStart(() => console.log("[watch] build started"));
    build.onEnd((result) => {
      for (const { text, location } of result.errors) {
        console.error(`✘ [ERROR] ${text}`);
        if (location) console.error(`    ${location.file}:${location.line}:${location.column}:`);
      }
      console.log("[watch] build finished");
    });
  },
};

const ctx = await esbuild.context({
  entryPoints: ["src/extension.ts"],
  bundle: true,
  format: "cjs",
  platform: "node",
  target: "node20",
  outfile: "dist/extension.js",
  external: ["vscode"],
  minify: production,
  sourcemap: !production,
  sourcesContent: false,
  logLevel: "silent",
  plugins: [problemMatcher],
});

if (watch) {
  await ctx.watch();
} else {
  await ctx.rebuild();
  await ctx.dispose();
}
```

### .vscode-test.mjs

Not run — check before use.

```js
import { defineConfig } from "@vscode/test-cli";

export default defineConfig({
  files: "out/test/**/*.test.js",
  version: "stable",
  workspaceFolder: ".",
  mocha: { ui: "tdd", timeout: 20_000 },
});
```

### .vscode/launch.json

Not run — check before use.

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Run Extension",
      "type": "extensionHost",
      "request": "launch",
      "args": ["--extensionDevelopmentPath=${workspaceFolder}"],
      "outFiles": ["${workspaceFolder}/dist/**/*.js"],
      "preLaunchTask": "${defaultBuildTask}"
    }
  ]
}
```

### .vscode/tasks.json

Not run — check before use.

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "watch",
      "dependsOn": ["npm: watch", "npm: watch-tests"],
      "presentation": { "reveal": "never" },
      "group": { "kind": "build", "isDefault": true }
    },
    {
      "type": "npm",
      "script": "watch",
      "group": "build",
      "problemMatcher": "$esbuild-watch",
      "isBackground": true,
      "label": "npm: watch",
      "presentation": { "group": "watch", "reveal": "never" }
    },
    {
      "type": "npm",
      "script": "watch-tests",
      "group": "build",
      "problemMatcher": "$tsc-watch",
      "isBackground": true,
      "label": "npm: watch-tests",
      "presentation": { "group": "watch", "reveal": "never" }
    }
  ]
}
```

`$esbuild-watch` comes from the "esbuild Problem Matchers" extension (`connor4312.esbuild-problem-matchers`), recommended below. Without it F5 waits forever for the task to "finish".

### .vscode/extensions.json

Not run — check before use.

```json
{
  "recommendations": ["connor4312.esbuild-problem-matchers", "ms-vscode.extension-test-runner", "biomejs.biome"]
}
```

### .vscodeignore

Keeps the `.vsix` small: only `dist/`, `media/`, `package.json`, README, CHANGELOG, LICENSE and the icon ship.

Built with Node 26 on 2026-11-28 (packaged; `.vsix` contents checked with `vsce ls`).

```text
.vscode/**
.vscode-test/**
.vscode-test.mjs
src/**
out/**
node_modules/**
**/*.map
**/*.ts
esbuild.mjs
tsconfig.json
biome.json
.gitignore
pnpm-lock.yaml
pnpm-workspace.yaml
```

### .gitignore

Not run — check before use.

```text
node_modules/
dist/
out/
.vscode-test/
*.vsix
```

### biome.json

Built with Node 26 on 2026-11-28 (lint passed, not run).

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.9/schema.json",
  "formatter": { "enabled": true, "indentStyle": "space", "lineWidth": 110 },
  "linter": { "enabled": true, "rules": { "preset": "recommended" } },
  "assist": { "actions": { "source": { "organizeImports": "on" } } }
}
```

### CHANGELOG.md

Built with Node 26 on 2026-11-28 (packaged into the `.vsix`).

```markdown
# Changelog

## 0.1.0 - 2026-11-28
- First release: status bar word count, Insert Date, Stats panel.
```

## Source files

### src/lib/text.ts

Pure functions with no `vscode` import, so they unit-test fast.

Built with Node 26 on 2026-11-28 (type-checked, built and unit-tested with Mocha outside VS Code).

```ts
export type DateFormat = "iso" | "uk" | "long";

export function countWords(text: string): number {
  const m = text.match(/[\p{L}\p{N}'’-]+/gu);
  return m ? m.length : 0;
}

export function readingMinutes(words: number, wpm: number): number {
  if (words === 0) return 0;
  return Math.max(1, Math.round(words / Math.max(1, wpm)));
}

export function formatDate(d: Date, format: DateFormat): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  switch (format) {
    case "uk":
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    case "long":
      return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    default:
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
}

export type Stats = { words: number; characters: number; lines: number; minutes: number };

export function computeStats(text: string, wpm: number): Stats {
  const words = countWords(text);
  return {
    words,
    characters: text.length,
    lines: text.length === 0 ? 0 : text.split(/\r?\n/).length,
    minutes: readingMinutes(words, wpm),
  };
}
```

### src/config.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import * as vscode from "vscode";
import type { DateFormat } from "./lib/text";

export const SECTION = "wordTools";

export function getConfig() {
  const c = vscode.workspace.getConfiguration(SECTION);
  return {
    showInStatusBar: c.get<boolean>("showInStatusBar", true),
    dateFormat: c.get<DateFormat>("dateFormat", "iso"),
    wordsPerMinute: c.get<number>("wordsPerMinute", 230),
  };
}
```

### src/stats-panel.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import * as vscode from "vscode";
import { getConfig } from "./config";
import { computeStats } from "./lib/text";

type FromWebview = { type: "refresh" } | { type: "ready" };

function isFromWebview(msg: unknown): msg is FromWebview {
  const t = (msg as { type?: unknown } | null)?.type;
  return t === "refresh" || t === "ready";
}

function nonce(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from({ length: 32 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export class StatsPanel {
  static readonly viewType = "wordTools.stats";
  private static current: StatsPanel | undefined;

  private readonly disposables: vscode.Disposable[] = [];

  static show(extensionUri: vscode.Uri): void {
    if (StatsPanel.current) {
      StatsPanel.current.panel.reveal(vscode.ViewColumn.Beside);
      StatsPanel.current.postStats();
      return;
    }
    const panel = vscode.window.createWebviewPanel(
      StatsPanel.viewType,
      "Word Stats",
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        localResourceRoots: [vscode.Uri.joinPath(extensionUri, "media")],
        retainContextWhenHidden: false,
      },
    );
    StatsPanel.current = new StatsPanel(panel, extensionUri);
  }

  private constructor(
    private readonly panel: vscode.WebviewPanel,
    private readonly extensionUri: vscode.Uri,
  ) {
    this.panel.webview.html = this.html();
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    this.panel.webview.onDidReceiveMessage(
      (msg: unknown) => {
        if (isFromWebview(msg)) this.postStats(); // both messages mean "send me fresh stats"
      },
      null,
      this.disposables,
    );
    vscode.window.onDidChangeActiveTextEditor(() => this.postStats(), null, this.disposables);
  }

  private postStats(): void {
    const editor = vscode.window.activeTextEditor;
    const stats = computeStats(editor?.document.getText() ?? "", getConfig().wordsPerMinute);
    void this.panel.webview.postMessage({
      type: "stats",
      file: editor ? vscode.workspace.asRelativePath(editor.document.uri) : null,
      ...stats,
    });
  }

  private html(): string {
    const webview = this.panel.webview;
    const media = (file: string) =>
      webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "media", file));
    const n = nonce();
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy"
        content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${n}'; img-src ${webview.cspSource} data:;">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${media("stats.css")}">
  <title>Word Stats</title>
</head>
<body>
  <h1>Word stats</h1>
  <p id="file" class="muted">No file</p>
  <dl>
    <dt>Words</dt><dd id="words">–</dd>
    <dt>Characters</dt><dd id="characters">–</dd>
    <dt>Lines</dt><dd id="lines">–</dd>
    <dt>Reading time</dt><dd id="minutes">–</dd>
  </dl>
  <button id="refresh" type="button">Refresh</button>
  <script nonce="${n}" src="${media("stats.js")}"></script>
</body>
</html>`;
  }

  private dispose(): void {
    StatsPanel.current = undefined;
    while (this.disposables.length) this.disposables.pop()?.dispose();
  }
}
```

### src/extension.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import * as vscode from "vscode";
import { getConfig, SECTION } from "./config";
import { countWords, formatDate } from "./lib/text";
import { StatsPanel } from "./stats-panel";

export function activate(context: vscode.ExtensionContext): void {
  const status = vscode.window.createStatusBarItem("wordTools.count", vscode.StatusBarAlignment.Right, 100);
  status.name = "Word Tools: word count";
  status.command = "wordTools.showStats";
  context.subscriptions.push(status);

  let timer: NodeJS.Timeout | undefined;
  const updateStatus = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || !getConfig().showInStatusBar) {
        status.hide();
        return;
      }
      const words = countWords(editor.document.getText());
      status.text = `$(book) ${words.toLocaleString("en-GB")} words`;
      status.tooltip = "Click for word stats";
      status.show();
    }, 150); // debounce: large files + fast typing
  };

  context.subscriptions.push(
    vscode.commands.registerTextEditorCommand("wordTools.insertDate", (editor, edit) => {
      const text = formatDate(new Date(), getConfig().dateFormat);
      for (const sel of editor.selections) edit.replace(sel, text);
    }),
    vscode.commands.registerCommand("wordTools.showStats", () => StatsPanel.show(context.extensionUri)),
    vscode.window.onDidChangeActiveTextEditor(updateStatus),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document === vscode.window.activeTextEditor?.document) updateStatus();
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(SECTION)) updateStatus();
    }),
    { dispose: () => clearTimeout(timer) },
  );

  updateStatus();
}

export function deactivate(): void {
  // Everything is in context.subscriptions; nothing else to clean up.
}
```

### media/stats.js

Plain JS loaded by the webview. `acquireVsCodeApi()` can only be called once.

Built with Node 26 on 2026-11-28 (packaged into the `.vsix`; not type-checked, linted or run).

```js
// @ts-check
(() => {
  // @ts-ignore provided by VS Code inside webviews
  const vscode = acquireVsCodeApi();
  const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

  window.addEventListener("message", (event) => {
    const msg = event.data;
    if (!msg || msg.type !== "stats") return;
    $("file").textContent = msg.file ?? "No file open";
    $("words").textContent = Number(msg.words).toLocaleString("en-GB");
    $("characters").textContent = Number(msg.characters).toLocaleString("en-GB");
    $("lines").textContent = Number(msg.lines).toLocaleString("en-GB");
    $("minutes").textContent = `${Number(msg.minutes)} min`;
  });

  $("refresh").addEventListener("click", () => vscode.postMessage({ type: "refresh" }));
  vscode.postMessage({ type: "ready" });
})();
```

### media/stats.css

Uses VS Code's theme variables so it matches light, dark and high-contrast themes.

Built with Node 26 on 2026-11-28 (packaged into the `.vsix`, not run).

```css
body {
  color: var(--vscode-foreground);
  background: var(--vscode-editor-background);
  font-family: var(--vscode-font-family);
  font-size: var(--vscode-font-size);
  padding: 12px 16px;
}
.muted {
  color: var(--vscode-descriptionForeground);
}
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 6px 16px;
}
dt {
  color: var(--vscode-descriptionForeground);
}
dd {
  margin: 0;
  font-weight: 600;
}
button {
  margin-top: 12px;
  color: var(--vscode-button-foreground);
  background: var(--vscode-button-background);
  border: none;
  padding: 6px 14px;
  cursor: pointer;
}
button:hover {
  background: var(--vscode-button-hoverBackground);
}
button:focus-visible {
  outline: 1px solid var(--vscode-focusBorder);
}
```

## Tests

### src/test/text.test.ts

Built with Node 26 on 2026-11-28 (type-checked; 4 tests passed with Mocha 11.8 outside VS Code).

```ts
import * as assert from "node:assert/strict";
import { computeStats, countWords, formatDate, readingMinutes } from "../lib/text";

suite("text utils", () => {
  test("counts words", () => {
    assert.equal(countWords("Hello, world! It's 2026."), 4);
    assert.equal(countWords(""), 0);
  });

  test("reading time is at least one minute for non-empty text", () => {
    assert.equal(readingMinutes(0, 230), 0);
    assert.equal(readingMinutes(10, 230), 1);
    assert.equal(readingMinutes(460, 230), 2);
  });

  test("formats dates", () => {
    const d = new Date(2026, 10, 28);
    assert.equal(formatDate(d, "iso"), "2026-11-28");
    assert.equal(formatDate(d, "uk"), "28/11/2026");
    assert.equal(formatDate(d, "long"), "28 November 2026");
  });

  test("computes stats", () => {
    assert.deepEqual(computeStats("a b\nc", 230), { words: 3, characters: 5, lines: 2, minutes: 1 });
  });
});
```

### src/test/extension.test.ts (runs inside VS Code)

Built with Node 26 on 2026-11-28 (type-checked and compiled, not run: needs a VS Code download).

```ts
import * as assert from "node:assert/strict";
import * as vscode from "vscode";

suite("Word Tools extension", () => {
  suiteSetup(async () => {
    const ext = vscode.extensions.getExtension("your-publisher.word-tools");
    await ext?.activate();
  });

  test("registers its commands", async () => {
    const all = await vscode.commands.getCommands(true);
    assert.ok(all.includes("wordTools.insertDate"));
    assert.ok(all.includes("wordTools.showStats"));
  });

  test("Insert Date writes an ISO date into the editor", async () => {
    await vscode.workspace
      .getConfiguration("wordTools")
      .update("dateFormat", "iso", vscode.ConfigurationTarget.Global);
    const doc = await vscode.workspace.openTextDocument({ content: "", language: "plaintext" });
    await vscode.window.showTextDocument(doc);
    await vscode.commands.executeCommand("wordTools.insertDate");
    assert.match(doc.getText(), /^\d{4}-\d{2}-\d{2}$/);
  });
});
```

The extension ID is `<publisher>.<name>`; update it when you set `publisher`.

## How to extend

1. **New command:** add to `contributes.commands` (and `menus`/`keybindings` if wanted) → `registerCommand` in `activate` → push into `context.subscriptions`.
2. **New setting:** add under `contributes.configuration.properties` → read via `getConfig()` → react in `onDidChangeConfiguration`.
3. **Sidebar view instead of a panel:** contribute `viewsContainers` + `views` with `"type": "webview"` and implement `vscode.WebviewViewProvider`; same HTML/CSP code.
4. **Tree view:** `vscode.window.createTreeView` with a `TreeDataProvider`.
5. **Language features** (hover, completions, diagnostics): `vscode.languages.registerHoverProvider(...)`, `createDiagnosticCollection(...)`; for big languages use a Language Server (`vscode-languageclient`).
6. **Secrets** (API keys for a service): `context.secrets.store/get`, never settings.
7. **Webview built with React:** build the webview with Vite into `media/webview/` and load the built JS with the nonce; keep the CSP.
8. **Calling a model:** VS Code's Language Model API (`vscode.lm`) or your own provider; see [[Claude API from TypeScript]].
9. **CI publish:** on tag, run `pnpm test` (on Linux use `xvfb-run -a pnpm test`), then `vsce publish -p $VSCE_PAT` and `ovsx publish -p $OVSX_TOKEN` from secrets.

## More building blocks (added 2026-12-01)

These were added after the 2026-11-28 build check and were **not** part of it.

### Diagnostics from a linter-style check

Not run — check before use. Shows warnings in the Problems panel for an open document and updates as the user types (debounced).

```ts
import * as vscode from "vscode";

export function registerDiagnostics(context: vscode.ExtensionContext): void {
  const collection = vscode.languages.createDiagnosticCollection("wordTools");
  context.subscriptions.push(collection);

  let timer: NodeJS.Timeout | undefined;
  const refresh = (doc: vscode.TextDocument) => {
    if (doc.languageId !== "markdown") return;
    const diagnostics: vscode.Diagnostic[] = [];
    const re = /\b(very|really|just)\b/gi;
    for (let line = 0; line < doc.lineCount; line++) {
      const text = doc.lineAt(line).text;
      for (const m of text.matchAll(re)) {
        const range = new vscode.Range(line, m.index ?? 0, line, (m.index ?? 0) + m[0].length);
        const d = new vscode.Diagnostic(range, `Consider removing "${m[0]}".`, vscode.DiagnosticSeverity.Information);
        d.source = "Word Tools";
        diagnostics.push(d);
      }
    }
    collection.set(doc.uri, diagnostics);
  };

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(refresh),
    vscode.workspace.onDidChangeTextDocument((e) => {
      clearTimeout(timer);
      timer = setTimeout(() => refresh(e.document), 300);
    }),
    vscode.workspace.onDidCloseTextDocument((doc) => collection.delete(doc.uri)),
  );
  vscode.workspace.textDocuments.forEach(refresh);
}
```

### Quick fix (code action) for the diagnostic

Not run — check before use.

```ts
export class RemoveWordFix implements vscode.CodeActionProvider {
  static readonly kinds = [vscode.CodeActionKind.QuickFix];

  provideCodeActions(doc: vscode.TextDocument, _range: vscode.Range, ctx: vscode.CodeActionContext) {
    return ctx.diagnostics
      .filter((d) => d.source === "Word Tools")
      .map((d) => {
        const fix = new vscode.CodeAction(`Remove "${doc.getText(d.range)}"`, vscode.CodeActionKind.QuickFix);
        fix.edit = new vscode.WorkspaceEdit();
        fix.edit.delete(doc.uri, d.range);
        fix.diagnostics = [d];
        fix.isPreferred = true;
        return fix;
      });
  }
}

// in activate():
// context.subscriptions.push(vscode.languages.registerCodeActionsProvider(
//   { language: "markdown" }, new RemoveWordFix(), { providedCodeActionKinds: RemoveWordFix.kinds }));
```

### Reacting to settings changes

Not run — check before use.

```ts
context.subscriptions.push(
  vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration("wordTools.showStatusBar")) {
      updateStatusBarVisibility(); // re-read config; never cache it at activation only
    }
  }),
);
```

### Workspace trust and virtual workspaces (package.json)

Not run — check before use. Declare what works in Restricted Mode and on virtual file systems (github.dev, remote repositories).

```json
{
  "capabilities": {
    "untrustedWorkspaces": {
      "supported": "limited",
      "description": "Word counting works; running external tools is disabled until the workspace is trusted."
    },
    "virtualWorkspaces": true
  }
}
```

### Localisation with `vscode.l10n`

Not run — check before use. Strings in code use `vscode.l10n.t("Words: {0}", count)`; manifest strings use `%key%` placeholders in `package.json` with `package.nls.json` (English) and `package.nls.de.json` etc. Generate the bundle with `npx @vscode/l10n-dev export -o ./l10n ./src` and set `"l10n": "./l10n"` in `package.json` (tool name and flags **unverified** for 2026-12).

### Telemetry, if you add any

Respect `vscode.env.isTelemetryEnabled` and `onDidChangeTelemetryEnabled`; prefer `@vscode/extension-telemetry`, which honours the user's setting. Document what is collected in the README. Many successful extensions collect nothing.

### Publish from CI

Not run — check before use. Uses a protected environment so the tokens are only available on tags.

```yaml
# .github/workflows/publish.yml
name: publish
on:
  push:
    tags: ["v*"]
permissions:
  contents: read
jobs:
  publish:
    runs-on: ubuntu-latest
    environment: marketplace
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm run check-types && pnpm run lint && pnpm run package
      - run: xvfb-run -a pnpm test
      - run: pnpm exec vsce publish --no-dependencies --packagePath *.vsix
        env:
          VSCE_PAT: ${{ secrets.VSCE_PAT }}
      - run: pnpm exec ovsx publish *.vsix
        env:
          OVSX_PAT: ${{ secrets.OVSX_PAT }}
```

Script names (`check-types`, `lint`, `package`, `test`) match this template's `package.json`; `pretest` compiles before the integration tests. `xvfb-run` gives the integration tests a display on Linux runners.

## Checklist
- [ ] `publisher`, `icon`, `repository`, `license`, `README.md`, `CHANGELOG.md` filled in
- [ ] `engines.vscode` ≥ `@types/vscode`; tested on that minimum VS Code version
- [ ] All disposables pushed to `context.subscriptions`
- [ ] Webview: strict CSP with nonce, `localResourceRoots` set, messages validated, no `innerHTML` with document text
- [ ] `capabilities.untrustedWorkspaces` declared honestly (set `"limited"` if you run workspace code)
- [ ] `.vscodeignore` keeps the `.vsix` small (`vsce ls` lists contents)
- [ ] `pnpm test` green; installed the `.vsix` in a clean profile and tried every command
- [ ] Published to both Marketplace and Open VSX

## Build check (2026-11-28)
Every file above recreated exactly as written, plus a placeholder 128×128 `icon.png`, a one-line `README.md` and an MIT `LICENSE`, on Windows 11.

**Tool versions:** Node `26.13.1`, pnpm `12.23.0` (`npx pnpm@latest`), TypeScript `6.0.3`, esbuild `0.28.2`, Biome `2.6.9`, `@vscode/vsce` `4.1.1`, `@types/vscode` `1.100.0`, `@types/node` `20.19.43`, `@vscode/test-cli` `0.0.15` (bundles Mocha `11.8.0`). Every pinned version exists; none changed.

| Command | Result |
|---|---|
| `pnpm install` | **Failed** first: `ERR_PNPM_IGNORED_BUILDS` (esbuild, @vscode/vsce-sign). Pass after adding `pnpm-workspace.yaml`; clean reinstall also passes |
| `pnpm check-types` (strict) | Pass, 0 errors |
| `pnpm lint` (`biome check src`) | **Failed** first: 2 format errors (lines over 110 chars) and a deprecation for `"recommended": true`. Pass after the fixes below |
| `pnpm compile` / `pnpm compile-tests` | Pass: `dist/extension.js` and `out/**` |
| `out/test/text.test.js` with Mocha `--ui tdd` (outside VS Code) | Pass, 4 tests |
| `pnpm test` (`vscode-test`) | **Not run**: `version: "stable"` downloads VS Code |
| `pnpm package` (`vsce package --no-dependencies`) | **Failed** first: invalid publisher `YOUR_PUBLISHER`. Pass after the fix: `word-tools-0.1.0.vsix`, 10 files, 6.53 KB (`dist/extension.js` 4.51 KB minified) |

**Changes and why:**
- `publisher` `YOUR_PUBLISHER` → `your-publisher` (also the test's extension ID and `vsce login`): vsce 4 wants an ID, not a display name.
- New `pnpm-workspace.yaml` with `allowBuilds`: pnpm 11+ stops installs on unapproved install scripts.
- `biome.json`: `"recommended": true` → `"preset": "recommended"` (Biome 2.6 deprecates the old key; `biome migrate` suggests `"preset": "none"`, which turns the rules **off**, so don't accept it blindly).
- `stats-panel.ts` and `extension.test.ts`: reformatted to Biome's output so `pnpm lint` (part of `pretest`) passes.
- `.vscodeignore`: added `pnpm-workspace.yaml` so it doesn't ship in the `.vsix`.

**Still unverified:** the integration tests in VS Code; F5 debugging and the tasks; the webview at runtime; installing the `.vsix`; publishing; `yo code`.

## Worked example
**Extend this template with a real feature: a "Sections" tree view showing word counts per Markdown heading.** Writers of docs, READMEs and store listings want to see which section is too long. The tree appears in the Explorer sidebar for Markdown files, lists every heading with its word count (nested by level), flags sections over a configurable limit, and clicking a row jumps to that heading. It follows the template's rules: pure logic in `src/lib/`, a new setting read through `getConfig()`, everything disposed via `context.subscriptions`.

Files touched:

| File | Change |
|---|---|
| `package.json` | contribute a view, a refresh command and one setting |
| `src/lib/sections.ts` | new: pure heading parser + counts |
| `src/sections-tree.ts` | new: `TreeDataProvider` |
| `src/config.ts` | read `wordTools.sectionWarnAt` |
| `src/extension.ts` | register the tree and keep it in sync |
| `src/test/sections.test.ts` | new unit tests |

**Step 1 — contributions.** Add these keys under `contributes` (merge with the existing `commands`, `menus` and `configuration.properties`).

Not run — check before use.
```json
{
  "views": {
    "explorer": [
      { "id": "wordTools.sections", "name": "Sections", "when": "editorLangId == markdown", "icon": "$(list-tree)" }
    ]
  },
  "commands": [
    { "command": "wordTools.refreshSections", "title": "Refresh Sections", "category": "Word Tools", "icon": "$(refresh)" }
  ],
  "menus": {
    "view/title": [{ "command": "wordTools.refreshSections", "when": "view == wordTools.sections", "group": "navigation" }]
  },
  "configuration": {
    "properties": {
      "wordTools.sectionWarnAt": {
        "type": "number",
        "default": 400,
        "minimum": 0,
        "description": "Flag sections longer than this many words (0 = never)."
      }
    }
  }
}
```
Views you contribute activate the extension when they open (VS Code 1.74+), so no new `activationEvents` entry is needed.

**Step 2 — the parser (no `vscode` import).** It skips fenced code blocks so `# comment` lines in a bash sample aren't treated as headings, and counts a section's own words (not its children's) plus a total.

Not run — check before use.
```ts
// src/lib/sections.ts
import { countWords } from "./text";

export type Section = { title: string; level: number; line: number; ownWords: number; totalWords: number; children: Section[] };

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s*(```|~~~)/;

export function sectionsOf(text: string): Section[] {
  const lines = text.split(/\r?\n/);
  const flat: Section[] = [];
  let current: Section | undefined;
  let inFence = false;
  const preamble: string[] = [];

  lines.forEach((raw, i) => {
    if (FENCE.test(raw)) inFence = !inFence;
    const m = inFence ? null : HEADING.exec(raw);
    if (m) {
      current = { title: m[2] ?? "", level: (m[1] ?? "#").length, line: i, ownWords: 0, totalWords: 0, children: [] };
      flat.push(current);
      return;
    }
    if (current) current.ownWords += countWords(raw);
    else preamble.push(raw);
  });

  // Nest by level with a stack: an H3 belongs to the nearest H2/H1 above it.
  const roots: Section[] = [];
  const stack: Section[] = [];
  for (const s of flat) {
    while (stack.length && (stack.at(-1)?.level ?? 0) >= s.level) stack.pop();
    (stack.at(-1)?.children ?? roots).push(s);
    stack.push(s);
  }
  const total = (s: Section): number => (s.totalWords = s.ownWords + s.children.reduce((n, c) => n + total(c), 0));
  roots.forEach(total);
  void preamble;   // words before the first heading are ignored in the tree
  return roots;
}
```

**Step 3 — the tree provider.**

Not run — check before use.
```ts
// src/sections-tree.ts
import * as vscode from "vscode";
import { getConfig } from "./config";
import { type Section, sectionsOf } from "./lib/sections";

export class SectionsTree implements vscode.TreeDataProvider<Section> {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  private roots: Section[] = [];

  refresh(editor = vscode.window.activeTextEditor): void {
    this.roots = editor?.document.languageId === "markdown" ? sectionsOf(editor.document.getText()) : [];
    this.changed.fire();
  }

  getChildren(element?: Section): Section[] {
    return element ? element.children : this.roots;
  }

  getTreeItem(s: Section): vscode.TreeItem {
    const warnAt = getConfig().sectionWarnAt;
    const tooLong = warnAt > 0 && s.ownWords > warnAt;
    const item = new vscode.TreeItem(
      s.title,
      s.children.length ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.None,
    );
    item.description = s.children.length
      ? `${s.ownWords.toLocaleString("en-GB")} · ${s.totalWords.toLocaleString("en-GB")} total`
      : `${s.ownWords.toLocaleString("en-GB")} words`;
    item.iconPath = tooLong
      ? new vscode.ThemeIcon("warning", new vscode.ThemeColor("problemsWarningIcon.foreground"))
      : new vscode.ThemeIcon("symbol-text");
    item.tooltip = tooLong ? `Longer than ${warnAt} words — consider splitting.` : undefined;
    item.command = { command: "wordTools.revealLine", title: "Go to heading", arguments: [s.line] };
    return item;
  }

  dispose(): void {
    this.changed.dispose();
  }
}
```
Add `sectionWarnAt: c.get<number>("sectionWarnAt", 400),` to the object `getConfig()` returns in `src/config.ts`.

**Step 4 — wiring in `activate`.** Reuse the existing debounce idea: a 300 ms timer so typing in a 10,000-word file doesn't re-parse on every key.

Not run — check before use.
```ts
// src/extension.ts — add inside activate(), after the status bar code
import { SectionsTree } from "./sections-tree";

const tree = new SectionsTree();
let treeTimer: NodeJS.Timeout | undefined;
const refreshTreeSoon = () => {
  clearTimeout(treeTimer);
  treeTimer = setTimeout(() => tree.refresh(), 300);
};

context.subscriptions.push(
  tree,
  vscode.window.createTreeView("wordTools.sections", { treeDataProvider: tree, showCollapseAll: true }),
  vscode.commands.registerCommand("wordTools.refreshSections", () => tree.refresh()),
  // Internal command (not in contributes.commands, so not in the palette): jump to a line.
  vscode.commands.registerCommand("wordTools.revealLine", (line: number) => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || !Number.isInteger(line)) return;
    const pos = new vscode.Position(line, 0);
    editor.selection = new vscode.Selection(pos, pos);
    editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.AtTop);
  }),
  vscode.window.onDidChangeActiveTextEditor(() => tree.refresh()),
  vscode.workspace.onDidChangeTextDocument((e) => {
    if (e.document === vscode.window.activeTextEditor?.document) refreshTreeSoon();
  }),
  vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration("wordTools.sectionWarnAt")) tree.refresh();
  }),
  { dispose: () => clearTimeout(treeTimer) },
);
tree.refresh();
```
Clicking a tree item while the tree has focus keeps the editor as `activeTextEditor`, so `revealLine` works; if you later show the tree for non-active files, pass the document URI in `arguments` too.

**Step 5 — tests.**

Not run — check before use.
```ts
// src/test/sections.test.ts
import * as assert from "node:assert/strict";
import { sectionsOf } from "../lib/sections";

suite("sections", () => {
  test("nests headings and counts own and total words", () => {
    const md = ["# Guide", "one two", "## Install", "three four five", "## Use", "six", "# FAQ", "seven"].join("\n");
    const [guide, faq] = sectionsOf(md);
    assert.equal(guide?.title, "Guide");
    assert.equal(guide?.ownWords, 2);
    assert.equal(guide?.totalWords, 6);
    assert.deepEqual(guide?.children.map((c) => c.title), ["Install", "Use"]);
    assert.equal(faq?.line, 6);
  });

  test("ignores # lines inside fenced code", () => {
    const md = ["# Real", "```bash", "# not a heading", "echo hi", "```"].join("\n");
    const sections = sectionsOf(md);
    assert.equal(sections.length, 1);
    assert.equal(sections[0]?.children.length, 0);
  });

  test("handles closing hashes and empty documents", () => {
    assert.equal(sectionsOf("## Title ##")[0]?.title, "Title");
    assert.deepEqual(sectionsOf(""), []);
  });
});
```
These run with the same Mocha `--ui tdd` command the Build check used for `text.test.ts`, without downloading VS Code. Add one integration test to `extension.test.ts` asserting `wordTools.refreshSections` is in `getCommands(true)`.

**Watch for:** Setext headings (`Title` underlined with `===`) aren't parsed — fine for most docs, document it in the README; and very large files (5 MB+ logs opened as Markdown) — skip parsing above a size limit, as the Pitfalls row on the status bar suggests.

## Second worked example: a Luau helper extension for Roblox developers

**Situation:** a small extension that flags deprecated Roblox globals (`wait`, `spawn`, `delay`) in `.luau` files and offers `task.*` replacements, for teams using Rojo ([[Template - Roblox Rojo Project]]).

1. **Activation:** `onLanguage:luau` (plus the command); nothing runs for other languages.
2. **Diagnostics:** the diagnostics block above with a regex for `\b(wait|spawn|delay)\s*\(` that skips comments and strings (a tiny tokenizer: track `--` comments and quote states per line). Severity Warning, source "Luau Modernise".
3. **Quick fix:** replace `wait(` with `task.wait(` (and the others) via a `WorkspaceEdit`; "Fix all in file" as a second code action using the same edit for every diagnostic.
4. **Settings:** `luauModernise.ignoreFolders` (default `["Packages", "DevPackages"]`) so Wally packages are not flagged; reacts to setting changes without reload.
5. **Coexistence:** works alongside luau-lsp; diagnostics use a distinct source so users can filter them.
6. **Tests:** unit tests for the tokenizer (comments, long strings `[[...]]`, `task.wait` not flagged); one integration test opening a fixture file and asserting 3 diagnostics.
7. **Publish:** Marketplace and Open VSX; README shows a GIF of the quick fix; no telemetry.
8. **Done when:** the Problems panel lists the deprecated calls in a 2,000-line file within 300 ms of opening, and "Fix all" leaves the file passing `selene`.

## What great looks like
- [ ] Activates only when needed; the Extension Host's "Running Extensions" view shows a small activation time.
- [ ] Every command has a title and category; appears in the Command Palette; keybindings do not clash with defaults.
- [ ] Settings documented in `contributes.configuration` with descriptions and defaults; changes apply live.
- [ ] Every disposable pushed to `context.subscriptions`; no timers or watchers left after deactivate.
- [ ] Webviews use a nonce CSP, `localResourceRoots`, theme CSS variables, and validate every message.
- [ ] Works in light, dark and high-contrast themes, in Restricted Mode (declared) and, if claimed, virtual workspaces.
- [ ] Secrets in `context.secrets`; telemetry respects the user's setting.
- [ ] Unit and integration tests run in CI; `.vsix` installs cleanly into a fresh profile.
- [ ] Published to both Marketplace and Open VSX with icon, GIF, changelog and repository link.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `"activationEvents": ["*"]` | Slows every VS Code start | Implicit activation from contributions, or specific events |
| `@types/vscode` newer than `engines.vscode` | `vsce package` refuses; users on older versions break | Pin types to the minimum engine |
| Webview with `enableScripts` and no CSP | XSS inside VS Code | Nonce CSP as in this template |
| Loading webview assets with `file://` paths | Blocked | `webview.asWebviewUri` and `localResourceRoots` |
| Storing tokens in settings | Synced in plain text | `context.secrets` |
| Reading config once at activation | Settings changes ignored | `onDidChangeConfiguration` |
| Not disposing listeners | Leaks, duplicate handlers after reload | `context.subscriptions.push(...)` |
| Bundling `vscode` into the esbuild output | Runtime failure | Mark `vscode` external (as `esbuild.mjs` does) |
| Running heavy work on every keystroke | Typing lag | Debounce (300 ms) and limit to visible/open documents |

## Pitfalls
| Problem | Fix |
|---|---|
| `command 'wordTools.x' not found` | Command missing from `contributes.commands`, `registerCommand` never ran (activation failed: check **Help → Toggle Developer Tools** and the "Extension Host" output), or `main` points at the wrong file. |
| `vsce package`: "@types/vscode ^1.146.0 greater than engines.vscode ^1.100.0" | Pin `@types/vscode` to the engine version (done). |
| `vsce` errors about `node_modules` / missing dependencies with pnpm | Package with `--no-dependencies` (bundled) (done). |
| `vsce package`: `Invalid extension "publisher"` | Use the publisher ID (lowercase, hyphens), not its display name or a `YOUR_X` placeholder. |
| `pnpm install`: `ERR_PNPM_IGNORED_BUILDS` | Allow esbuild and `@vscode/vsce-sign` in `pnpm-workspace.yaml` `allowBuilds` (done), or run `pnpm approve-builds`. |
| F5 hangs on "Waiting for preLaunchTask" | Install the esbuild problem-matchers extension, or remove `preLaunchTask` and run `pnpm watch` yourself. |
| Webview is blank | CSP blocks the script: nonce mismatch, or `asWebviewUri` path outside `localResourceRoots`. Open **Developer: Open Webview Developer Tools**. |
| Webview loses state when hidden | Expected with `retainContextWhenHidden: false`; re-send state on `ready` (done) or use `vscode.setState`. |
| Status bar updates lag on huge files | Debounce (done) and skip files above a size limit. |
| Integration tests fail on CI Linux | Need a display: `xvfb-run -a pnpm test`. |
| Marketplace rejects SVG icon | Use a PNG icon (128×128). |
| Extension slows startup | Remove `onStartupFinished` if you don't need it; keep `activate` cheap; lazy-import heavy modules. |

## FAQ
**Does it work in Cursor, Windsurf and VSCodium?**
Yes — they run VS Code extensions, but they install from **Open VSX**, not the Microsoft Marketplace. Publish to both (`vsce publish` and `ovsx publish`).

**Which `engines.vscode` should I target?**
The oldest version you're willing to test on; `^1.100.0` here. Pin `@types/vscode` to the same version, or `vsce package` refuses. Forks of VS Code often lag a few versions behind, so don't chase the newest API.

**Why esbuild instead of `tsc` for the shipped code?**
One small bundled file (4.5 KB here) loads faster and avoids shipping `node_modules`; `tsc` is still used for type-checking and to compile tests.

**When do I need `activationEvents`?**
Commands, views and other contributions activate the extension automatically since VS Code 1.74. Add `onStartupFinished` only for always-on UI like the status bar item.

**Can I charge for an extension?**
The Marketplace has no paid listings. Common models: free extension + paid service (an API key stored with `context.secrets`), sponsorships, or a licence key checked against your server ([[VS Code and Obsidian Plugins Build Guide]]).

**How do I debug it?**
Press F5 ("Run Extension"): a second VS Code window (Extension Development Host) loads your build; breakpoints work in `src/`. Webviews have their own devtools: **Developer: Open Webview Developer Tools**.

**Webview or tree view?**
Tree views (as in the [[#Worked example]]) for lists and outlines — native look, keyboard support and theming for free. Webviews only when you need custom layout or charts; they cost more memory and need a strict CSP.

**How do I store an API key?**
`context.secrets` (OS keychain-backed), never in settings, which sync in plain text and show up in screenshots.
**How do I show problems in the Problems panel?**
A `DiagnosticCollection` (see "More building blocks"); pair it with a `CodeActionProvider` for quick fixes.

**Does my extension work in Restricted Mode or on github.dev?**
Only if you declare it: `capabilities.untrustedWorkspaces` and `virtualWorkspaces` in `package.json`, and avoid Node-only APIs for the web.

## Unverified / changes fast
- `@vscode/vsce` 4.1.1 `publish` still has `-p/--pat` (default `VSCE_PAT`) and adds `--azure-credential` (Microsoft Entra ID), per `vsce publish --help` on 2026-11-28. Whether the Marketplace still accepts new PATs: **unverified**.
- `yo code` prompts and the exact files it generates in generator-code 1.12: **unverified** this month; this template mirrors the long-standing esbuild variant.
- VS Code 1.100's bundled Node version (used for `target` and `@types/node`): **unverified**.
- `@vscode/l10n-dev` command names, and whether `xvfb-run` is still needed on current Ubuntu runners for `@vscode/test-cli`, were not re-checked on 2026-12-01.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — well-built open-source VS Code extensions to read for activation, views and webview patterns.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how editors isolate extensions (extension host, language servers).
- [[Postmortems - Supply Chain and Update Failures]] — malicious or hijacked editor extensions; keep publisher tokens safe.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — tree and list behaviour expectations.
- https://github.com/microsoft/vscode-extension-samples — official samples, including `tree-view-sample` and `webview-sample`.
- https://code.visualstudio.com/api/extension-guides/tree-view — Tree View API used in the worked example.
- https://code.visualstudio.com/api/references/contribution-points — every `contributes` key (views, menus, configuration).
- https://open-vsx.org/ — the Open VSX registry used by VSCodium, Cursor and others.

## Sources
- `npm view` on 2026-11-28 — @types/vscode 1.146.0 (and 1.100.0 exists), @vscode/vsce 4.1.1 (Node `>=22`, 4.0.0 on 2026-09-14), @vscode/test-cli 0.0.15 (bundles mocha 11 and @types/mocha), @vscode/test-electron 3.1.0, esbuild 0.28.2, ovsx 1.4.0, generator-code 1.12.0, yo 7.0.1
- Local build check on 2026-11-28 (see Build check) — install, lint, esbuild and `vsce package` output, `vsce publish --help`
- https://code.visualstudio.com/api/working-with-extensions/bundling-extension — esbuild setup (from knowledge, **unverified** this month)
- https://code.visualstudio.com/api/extension-guides/webview — CSP, nonce, `asWebviewUri`, `localResourceRoots` (from knowledge)
- https://code.visualstudio.com/api/working-with-extensions/testing-extension — `@vscode/test-cli` and `.vscode-test.mjs` (from knowledge)
- https://code.visualstudio.com/api/working-with-extensions/publishing-extension — vsce, publisher, token scope (from knowledge)
- https://code.visualstudio.com/api/references/vscode-api - `languages.createDiagnosticCollection`, `CodeActionProvider`, `workspace.onDidChangeConfiguration` (knowledge, not fetched 2026-12).
- https://code.visualstudio.com/api/extension-guides/workspace-trust - `capabilities.untrustedWorkspaces` (knowledge).

## Related
- [[VS Code and Obsidian Plugins Build Guide]] · [[Raycast and PowerToys Command Palette Extensions]] · [[Editors and IDE Setup]]
- [[TypeScript Essentials for Apps]] · [[Testing TypeScript, Python and Rust Code]] · [[Cookbook - TypeScript and Node Everyday Tasks]]
- [[Claude API from TypeScript]] · [[AI Agents and MCP Servers as an App Type Build Guide]]
- [[Template - Chrome MV3 Extension]] · [[Template - TypeScript Monorepo]] · [[Git Conventions and Templates]]
- [[Template - Obsidian Plugin]] · [[Template - Stream Deck Plugin]] — other build-checked plugin templates with the same TypeScript setup
