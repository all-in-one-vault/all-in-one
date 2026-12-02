---
created: 2026-11-28
updated: 2026-12-02
verified: 2026-11-28
tags: [buildkit, template, electron, electron-vite, electron-builder, react, desktop, security, auto-update]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete copy-paste Electron 45 app built with electron-vite and packaged with electron-builder: secure defaults (contextIsolation, sandbox, no nodeIntegration, CSP, navigation and permission lockdown, IPC sender checks, fuses), a typed preload bridge shared by main and renderer, Zod-validated IPC, JSON storage, electron-updater auto-update via GitHub Releases, Vitest and Playwright tests."
use-when: ["building a desktop app that needs Node APIs or Chromium features Tauri lacks", "an AI needs every file for a secure electron-vite + React project", "adding typed IPC between main, preload and renderer", "setting up electron-builder NSIS packaging and electron-updater", "auditing an Electron app's security settings"]
stack: [electron, electron-vite, electron-builder, electron-updater, react, typescript, vite, zod, vitest, playwright, pnpm]
level: intermediate
---

# Template - Electron App

> [!summary] TL;DR
> - **Versions (npm, 2026-11-28):** Electron `45.5.0` (Node `>=22.12`), electron-vite `6.0.0`, electron-builder `26.18.0`, electron-updater `6.8.11`, React `19.3.1`, Vite `8.4.0`. Forge alternative: `@electron-forge/cli` `8.0.1`.
> - **Three processes, three folders:** `src/main` (Node, full power), `src/preload` (tiny bridge, sandboxed), `src/renderer` (React, no Node). `src/shared/ipc.ts` holds the **one** type map all three use.
> - **Secure defaults are on:** `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, `webSecurity: true`, strict CSP, `setWindowOpenHandler` → deny + open `https:` in the browser, `will-navigate` blocked, permission requests denied, every `ipcMain.handle` checks the sender and validates args with Zod. Fuses turn off `RunAsNode` and Node CLI flags.
> - **Never** expose `ipcRenderer` itself to the page. Expose named functions only.
> - **Updates:** electron-builder `publish: github` + `electron-updater` in main. Windows auto-update needs the **NSIS** target. Sign the installer for SmartScreen.

## Use this note when
- You need Node APIs, native modules, or exact Chromium behaviour on every OS, and a 90–150 MB install is acceptable.
- An AI is generating an Electron app: give it this note so it starts from secure settings instead of the old `nodeIntegration: true` tutorials.

Read instead:
- Smaller installs, Rust core → [[Template - Tauri 2 Desktop App]]; the trade-off is in [[Cross-Platform Desktop Frameworks Compared]].
- Update strategy and servers → [[Auto-Update Options]]; signing → [[Code Signing and SmartScreen]]; installer choices → [[Packaging and Installers]].
- Process/worker design → [[IPC and Background Workers]].
- Front-end structure (router, query, store) → [[Template - Vite React SPA]].
- Shipping steps → [[Desktop App Release Checklist]].

## File tree

Not run — check before use.

```text
my-electron-app/
├─ .gitignore
├─ electron-builder.yml
├─ electron.vite.config.ts
├─ package.json
├─ playwright.config.ts
├─ tsconfig.json
├─ tsconfig.node.json
├─ tsconfig.web.json
├─ vitest.config.ts
├─ build/
│  ├─ icon.ico              (256×256 multi-size)
│  └─ icon.png              (512×512, Linux/mac)
├─ e2e/
│  └─ app.spec.ts
└─ src/
   ├─ shared/
   │  └─ ipc.ts
   ├─ main/
   │  ├─ index.ts
   │  ├─ security.ts
   │  ├─ ipc-handlers.ts
   │  ├─ notes-store.ts
   │  ├─ notes-store.test.ts
   │  └─ updater.ts
   ├─ preload/
   │  └─ index.ts
   └─ renderer/
      ├─ index.html
      └─ src/
         ├─ env.d.ts
         ├─ main.tsx
         ├─ App.tsx
         └─ index.css
```

## Create, run, test, deploy

Not run — check before use.

```powershell
# Scaffold (choose react-ts), or create the files below by hand
pnpm create @quick-start/electron@latest my-electron-app -- --template react-ts
cd my-electron-app

pnpm add electron-updater@^6.8.11 zod@^4.6.7
pnpm add -D electron@45.5.0 electron-vite@^6.0.0 electron-builder@^26.18.0 vite@^8.4.0 @vitejs/plugin-react@^6.3.0 react@^19.3.1 react-dom@^19.3.1 @types/react @types/react-dom @types/node@^24 typescript@^6.0.3 vitest@^5.1.2 @playwright/test@^1.65.1 tailwindcss@^4.3.5 @tailwindcss/vite@^4.3.5

# Electron 45 has no install script: it downloads its binary on first run
# (or run `npx install-electron` ahead of time). Vite 8 needs no esbuild approval.

pnpm dev                     # electron-vite dev with HMR for the renderer
pnpm test                    # Vitest (main-process logic)
pnpm build                   # typecheck + bundle to out/
pnpm test:e2e                # Playwright drives the built app
pnpm dist                    # installer in release/<version>/

# Release with auto-update (needs GH_TOKEN with repo scope in env)
$env:GH_TOKEN = "YOUR_GITHUB_TOKEN"
pnpm release                 # builds + uploads to a draft GitHub release; publish it to ship
```

**pnpm 11+ (checked 2026-12-02 with pnpm 12.23.0):** `pnpm install` installs everything, then stops with `ERR_PNPM_IGNORED_BUILDS` for `electron-winstaller` (its install script is blocked by default). Allow it in a `pnpm-workspace.yaml` at the repo root (this file also works for a single package; `pnpm approve-builds` writes it for you):

```yaml
# pnpm 11+ blocks dependency install scripts unless allowed (`pnpm approve-builds` writes this).
allowBuilds:
  electron-winstaller: true
```

With it, `pnpm install` finished cleanly. pnpm 12 also appended `minimumReleaseAgeExclude: [playwright-core@1.65.2]` to the file because that release was newer than its default minimum release age; keep or remove it as you like. npm needs none of this.

## Config files

### package.json

No `"type": "module"`: the sandboxed preload must be CommonJS, and electron-vite picks CJS output when the package is not ESM.

Built with Node 26 on 2026-11-28 (installed; the `build` script ran; `dist` and `release` not run).

```json
{
  "name": "my-electron-app",
  "productName": "My Electron App",
  "version": "0.1.0",
  "description": "Quick notes, the Electron way",
  "author": "Your Name",
  "license": "UNLICENSED",
  "private": true,
  "main": "./out/main/index.js",
  "engines": { "node": ">=22.12.0" },
  "scripts": {
    "dev": "electron-vite dev",
    "preview": "electron-vite preview",
    "typecheck:node": "tsc --noEmit -p tsconfig.node.json",
    "typecheck:web": "tsc --noEmit -p tsconfig.web.json",
    "typecheck": "pnpm typecheck:node && pnpm typecheck:web",
    "build": "pnpm typecheck && electron-vite build",
    "test": "vitest run",
    "test:e2e": "pnpm build && playwright test",
    "dist": "pnpm build && electron-builder --win --publish never",
    "release": "pnpm build && electron-builder --win --publish always",
    "postinstall": "electron-builder install-app-deps"
  },
  "dependencies": {
    "electron-updater": "^6.8.11",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@playwright/test": "^1.65.1",
    "@tailwindcss/vite": "^4.3.5",
    "@types/node": "^24.19.4",
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.3.0",
    "electron": "45.5.0",
    "electron-builder": "^26.18.0",
    "electron-vite": "^6.0.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "tailwindcss": "^4.3.5",
    "typescript": "^6.0.3",
    "vite": "^8.4.0",
    "vitest": "^5.1.2"
  }
}
```

React lives in `devDependencies` because Vite bundles it into the renderer; only runtime deps the **main** process `require`s at run time belong in `dependencies` (they get copied into the app). Pin `electron` exactly. `@types/node` should match Electron's bundled Node major: Electron 45.5.0 ships Node `24.22.3` (Chromium 156, checked with `process.versions` on 2026-11-28), so use `@types/node@^24`.

### electron.vite.config.ts

Built with Node 26 on 2026-11-28 (type-checked and built).

```ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";
import { resolve } from "node:path";

export default defineConfig({
  main: {
    resolve: { alias: { "@shared": resolve("src/shared") } },
    build: { outDir: "out/main" },
  },
  preload: {
    resolve: { alias: { "@shared": resolve("src/shared") } },
    build: { outDir: "out/preload" },
  },
  renderer: {
    root: "src/renderer",
    resolve: { alias: { "@shared": resolve("src/shared"), "@renderer": resolve("src/renderer/src") } },
    plugins: [react(), tailwindcss()],
    build: { outDir: "out/renderer" },
  },
});
```

electron-vite 5+ externalises `dependencies` for main/preload by default, so the old `externalizeDepsPlugin()` is not needed. Checked with electron-vite 6.0.0 (Rolldown): `out/main/index.js` is CommonJS and keeps `require("zod")` / `require("electron-updater")`; the preload is CJS too. electron-vite 6 leaves the renderer bundle unminified (~570 kB); add `build: { minify: true }` under `renderer` if you want it smaller.

### tsconfig.json

Built with Node 26 on 2026-11-28 (`tsc -b` passes).

```json
{
  "files": [],
  "references": [{ "path": "./tsconfig.node.json" }, { "path": "./tsconfig.web.json" }]
}
```

### tsconfig.node.json (main + preload + shared)

Built with Node 26 on 2026-11-28 (type-checked, 0 errors).

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "types": ["node", "electron-vite/node"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "skipLibCheck": true,
    "composite": true,
    "verbatimModuleSyntax": true,
    "paths": { "@shared/*": ["./src/shared/*"] }
  },
  "include": ["electron.vite.config.ts", "vitest.config.ts", "playwright.config.ts", "src/main/**/*", "src/preload/**/*", "src/shared/**/*", "e2e/**/*"]
}
```

### tsconfig.web.json (renderer)

Built with Node 26 on 2026-11-28 (type-checked, 0 errors).

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "types": ["vite/client"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "skipLibCheck": true,
    "composite": true,
    "verbatimModuleSyntax": true,
    "paths": {
      "@shared/*": ["./src/shared/*"],
      "@renderer/*": ["./src/renderer/src/*"]
    }
  },
  "include": ["src/renderer/src/**/*", "src/shared/**/*"]
}
```

The renderer config has **no** `node` types, so accidental `fs`/`path` imports fail type-checking.

### electron-builder.yml

Built with Node 26 on 2026-11-28 (unpacked `--dir` build only; NSIS installer, signing and publish not run).

```yaml
appId: uk.example.myelectronapp
productName: My Electron App
copyright: © 2026 Your Name
directories:
  buildResources: build
  output: release/${version}
files:
  - out/**/*
  - package.json
  - "!**/*.map"
asar: true
electronFuses:
  runAsNode: false
  enableCookieEncryption: true
  enableNodeOptionsEnvironmentVariable: false
  enableNodeCliInspectArguments: false
  enableEmbeddedAsarIntegrityValidation: true
  onlyLoadAppFromAsar: true
win:
  target:
    - target: nsis
      arch: [x64, arm64]
  icon: build/icon.ico
  artifactName: ${productName}-Setup-${version}-${arch}.${ext}
  # Signing (pick one), see the Code Signing note:
  # azureSignOptions:
  #   publisherName: Your Name
  #   endpoint: https://weu.codesigning.azure.net
  #   certificateProfileName: YOUR_PROFILE
  #   codeSigningAccountName: YOUR_ACCOUNT
nsis:
  oneClick: true
  perMachine: false
  deleteAppDataOnUninstall: false
  shortcutName: My Electron App
mac:
  target: [dmg, zip]
  category: public.app-category.productivity
  hardenedRuntime: true
linux:
  target: [AppImage]
  category: Utility
publish:
  provider: github
  owner: OWNER
  repo: REPO
  releaseType: draft
```

`electronFuses` is a real electron-builder 26 option (in its config schema; an unpacked `--dir` build applied all six fuses, read back with `@electron/fuses read`). The `azureSignOptions` field names match the schema too. Without `build/icon.ico` the build still works but uses the default Electron icon.

### vitest.config.ts

Built with Node 26 on 2026-11-28 (used by `vitest run`, 2/2 tests pass).

```ts
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@shared": resolve("src/shared") } },
  test: { environment: "node", include: ["src/main/**/*.test.ts"] },
});
```

### playwright.config.ts

Built with Node 26 on 2026-11-28 (used by the e2e run, 1/1 test passes).

```ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  use: { trace: "retain-on-failure" },
});
```

### .gitignore

Not run — check before use.

```text
node_modules/
out/
release/
*.log
.env
test-results/
playwright-report/
```

## Source files

### src/shared/ipc.ts

The single source of truth for channel names, arguments and results. No Electron or Node imports here; the renderer reads it too.

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```ts
export type Note = { id: string; text: string; createdAt: number };

export type UpdateStatus =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "available"; version: string }
  | { state: "downloaded"; version: string }
  | { state: "error"; message: string };

/** invoke channels: renderer → main, with a result. */
export interface InvokeChannels {
  "app:version": { args: []; result: string };
  "notes:list": { args: []; result: Note[] };
  "notes:add": { args: [text: string]; result: Note };
  "notes:remove": { args: [id: string]; result: void };
  "shell:open-external": { args: [url: string]; result: void };
  "update:install": { args: []; result: void };
}

/** event channels: main → renderer, fire and forget. */
export interface EventChannels {
  "update:status": UpdateStatus;
}

/** What the preload exposes as window.api. */
export interface Api {
  invoke<K extends keyof InvokeChannels>(channel: K, ...args: InvokeChannels[K]["args"]): Promise<InvokeChannels[K]["result"]>;
  on<K extends keyof EventChannels>(channel: K, listener: (payload: EventChannels[K]) => void): () => void;
}

export const INVOKE_CHANNELS = [
  "app:version",
  "notes:list",
  "notes:add",
  "notes:remove",
  "shell:open-external",
  "update:install",
] as const satisfies readonly (keyof InvokeChannels)[];

export const EVENT_CHANNELS = ["update:status"] as const satisfies readonly (keyof EventChannels)[];
```

### src/preload/index.ts

Only allow-listed channels pass. The page never sees `ipcRenderer` or the `event` object.

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```ts
import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import { type Api, EVENT_CHANNELS, INVOKE_CHANNELS } from "@shared/ipc";

const invokeAllowed = new Set<string>(INVOKE_CHANNELS);
const eventAllowed = new Set<string>(EVENT_CHANNELS);

const api: Api = {
  invoke: (channel, ...args) => {
    if (!invokeAllowed.has(channel)) return Promise.reject(new Error(`Blocked channel ${channel}`));
    return ipcRenderer.invoke(channel, ...args);
  },
  on: (channel, listener) => {
    if (!eventAllowed.has(channel)) throw new Error(`Blocked channel ${channel}`);
    const wrapped = (_event: IpcRendererEvent, payload: unknown) => listener(payload as never);
    ipcRenderer.on(channel, wrapped);
    return () => {
      ipcRenderer.removeListener(channel, wrapped);
    };
  },
};

contextBridge.exposeInMainWorld("api", api);
```

### src/main/security.ts

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```ts
import { app, type IpcMainInvokeEvent, session, shell, type WebContents } from "electron";

const DEV_URL = process.env.ELECTRON_RENDERER_URL; // set by electron-vite in dev

/** Is this URL our own UI (dev server or packaged file)? */
export function isAppUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (DEV_URL && url.origin === new URL(DEV_URL).origin) return true;
    return url.protocol === "file:";
  } catch {
    return false;
  }
}

export function isSafeExternalUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "mailto:";
  } catch {
    return false;
  }
}

/** Throw if an IPC message did not come from our own top-level frame. */
export function assertTrustedSender(event: IpcMainInvokeEvent): void {
  const frame = event.senderFrame;
  if (!frame || frame.parent !== null || !isAppUrl(frame.url)) {
    throw new Error("Untrusted IPC sender");
  }
}

/** Apply to every webContents the app creates. */
export function hardenWebContents(contents: WebContents): void {
  contents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  contents.on("will-navigate", (event, url) => {
    if (!isAppUrl(url)) event.preventDefault();
  });
  contents.on("will-attach-webview", (event) => event.preventDefault());
}

export function hardenSession(): void {
  // Deny camera, mic, notifications, geolocation, etc. unless you add an explicit allow-list.
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
}

export function hardenApp(): void {
  app.on("web-contents-created", (_e, contents) => hardenWebContents(contents));
}
```

### src/main/notes-store.ts

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```ts
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { z } from "zod";
import type { Note } from "@shared/ipc";

const NoteSchema = z.object({ id: z.string(), text: z.string(), createdAt: z.number() });
export const NoteText = z.string().trim().min(1, "Note is empty").max(500, "Note is longer than 500 characters");

export class NotesStore {
  private notes: Note[] = [];

  constructor(private readonly file: string) {}

  async load(): Promise<void> {
    try {
      this.notes = z.array(NoteSchema).parse(JSON.parse(await readFile(this.file, "utf8")));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") console.error("notes file unreadable, starting empty", e);
      this.notes = [];
    }
  }

  list(): Note[] {
    return [...this.notes].sort((a, b) => b.createdAt - a.createdAt);
  }

  async add(rawText: unknown): Promise<Note> {
    const text = NoteText.parse(rawText);
    const note: Note = { id: randomUUID(), text, createdAt: Date.now() };
    this.notes.push(note);
    await this.save();
    return note;
  }

  async remove(rawId: unknown): Promise<void> {
    const id = z.uuid().parse(rawId);
    this.notes = this.notes.filter((n) => n.id !== id);
    await this.save();
  }

  private async save(): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    await writeFile(tmp, JSON.stringify(this.notes, null, 2), "utf8");
    await rename(tmp, this.file); // atomic replace
  }
}
```

### src/main/notes-store.test.ts

Built with Node 26 on 2026-11-28 (type-checked and run: 2/2 Vitest tests pass).

```ts
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NotesStore } from "./notes-store";

describe("NotesStore", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "notes-"));
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("adds, persists and reloads notes", async () => {
    const file = join(dir, "notes.json");
    const a = new NotesStore(file);
    await a.load();
    const note = await a.add("  hello  ");
    expect(note.text).toBe("hello");

    const b = new NotesStore(file);
    await b.load();
    expect(b.list()).toEqual([note]);
  });

  it("rejects empty text and bad ids", async () => {
    const s = new NotesStore(join(dir, "n.json"));
    await s.load();
    await expect(s.add("   ")).rejects.toThrow();
    await expect(s.remove("not-a-uuid")).rejects.toThrow();
  });
});
```

### src/main/updater.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run: updates are skipped when the app is not packaged).

```ts
import type { BrowserWindow } from "electron";
import { app } from "electron";
import electronUpdater from "electron-updater";
import type { UpdateStatus } from "@shared/ipc";

const { autoUpdater } = electronUpdater; // CJS package: default import then destructure

export function setupAutoUpdate(win: BrowserWindow): void {
  if (!app.isPackaged) return; // no updates in dev

  const send = (status: UpdateStatus) => {
    if (!win.isDestroyed()) win.webContents.send("update:status", status);
  };

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => send({ state: "checking" }));
  autoUpdater.on("update-available", (info) => send({ state: "available", version: info.version }));
  autoUpdater.on("update-not-available", () => send({ state: "idle" }));
  autoUpdater.on("update-downloaded", (info) => send({ state: "downloaded", version: info.version }));
  autoUpdater.on("error", (err) => send({ state: "error", message: err.message }));

  void autoUpdater.checkForUpdates();
  setInterval(() => void autoUpdater.checkForUpdates(), 6 * 60 * 60 * 1000); // every 6 h
}

export function installUpdateNow(): void {
  autoUpdater.quitAndInstall(false, true);
}
```

### src/main/ipc-handlers.ts

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```ts
import { app, ipcMain, shell } from "electron";
import { z } from "zod";
import type { InvokeChannels } from "@shared/ipc";
import type { NotesStore } from "./notes-store";
import { assertTrustedSender, isSafeExternalUrl } from "./security";
import { installUpdateNow } from "./updater";

type Handler<K extends keyof InvokeChannels> = (
  ...args: InvokeChannels[K]["args"]
) => InvokeChannels[K]["result"] | Promise<InvokeChannels[K]["result"]>;

/** Typed ipcMain.handle with a sender check on every call. */
function handle<K extends keyof InvokeChannels>(channel: K, fn: Handler<K>): void {
  ipcMain.handle(channel, (event, ...args: unknown[]) => {
    assertTrustedSender(event);
    return fn(...(args as InvokeChannels[K]["args"]));
  });
}

export function registerIpc(notes: NotesStore): void {
  handle("app:version", () => app.getVersion());
  handle("notes:list", () => notes.list());
  handle("notes:add", (text) => notes.add(text)); // Zod validates inside the store
  handle("notes:remove", (id) => notes.remove(id));
  handle("shell:open-external", async (url) => {
    const parsed = z.url().parse(url);
    if (!isSafeExternalUrl(parsed)) throw new Error("Only https and mailto links can be opened");
    await shell.openExternal(parsed);
  });
  handle("update:install", () => installUpdateNow());
}
```

Types are a promise from the renderer, not a guarantee: anything crossing IPC is validated in main (`NoteText`, `z.uuid()`, URL check).

### src/main/index.ts

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```ts
import { app, BrowserWindow } from "electron";
import { join } from "node:path";
import { registerIpc } from "./ipc-handlers";
import { NotesStore } from "./notes-store";
import { hardenApp, hardenSession } from "./security";
import { setupAutoUpdate } from "./updater";

// One instance only; a second launch focuses the first window.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 960,
    height: 680,
    minWidth: 480,
    minHeight: 360,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#111827",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: true,
    },
  });

  win.once("ready-to-show", () => win.show());

  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void win.loadFile(join(__dirname, "../renderer/index.html"));
  }
  return win;
}

app.on("second-instance", () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

hardenApp();

app.whenReady().then(async () => {
  app.setAppUserModelId("uk.example.myelectronapp"); // must match appId for Windows notifications
  hardenSession();

  const notes = new NotesStore(join(app.getPath("userData"), "notes.json"));
  await notes.load();
  registerIpc(notes);

  mainWindow = createWindow();
  setupAutoUpdate(mainWindow);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) mainWindow = createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
```

`__dirname` works because main is bundled as CommonJS (no `"type": "module"`).

### src/renderer/index.html

The CSP blocks inline scripts, `eval` and remote code. In dev, electron-vite's HMR needs `ws:` and the dev origin; the meta below allows `localhost` only.

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```html
<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws://localhost:*; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
    />
    <title>My Electron App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### src/renderer/src/env.d.ts

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```ts
/// <reference types="vite/client" />
import type { Api } from "@shared/ipc";

declare global {
  interface Window {
    api: Api;
  }
}
```

### src/renderer/src/index.css

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```css
@import "tailwindcss";

@layer base {
  html,
  body,
  #root {
    height: 100%;
  }
  body {
    @apply bg-gray-900 text-gray-100 antialiased;
    font-family: "Segoe UI Variable", "Segoe UI", system-ui, sans-serif;
  }
}
```

### src/renderer/src/main.tsx

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root missing");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

### src/renderer/src/App.tsx (sample feature: notes + update banner)

Built with Node 26 on 2026-11-28 (type-checked, built and run in the Playwright e2e test).

```tsx
import { useEffect, useState } from "react";
import type { Note, UpdateStatus } from "@shared/ipc";

const message = (e: unknown) => (e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']+': /, "") : String(e));

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [version, setVersion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [update, setUpdate] = useState<UpdateStatus>({ state: "idle" });

  useEffect(() => {
    window.api.invoke("notes:list").then(setNotes).catch((e) => setError(message(e)));
    window.api.invoke("app:version").then(setVersion).catch(() => {});
    return window.api.on("update:status", setUpdate);
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const note = await window.api.invoke("notes:add", text);
      setNotes((n) => [note, ...n]);
      setText("");
    } catch (err) {
      setError(message(err));
    }
  }

  async function remove(id: string) {
    await window.api.invoke("notes:remove", id);
    setNotes((n) => n.filter((x) => x.id !== id));
  }

  return (
    <div className="flex h-full flex-col">
      {update.state === "downloaded" && (
        <div className="flex items-center justify-between bg-indigo-600 px-4 py-2 text-sm">
          <span>Version {update.version} is ready.</span>
          <button type="button" className="rounded bg-white/20 px-3 py-1" onClick={() => window.api.invoke("update:install")}>
            Restart now
          </button>
        </div>
      )}
      <main className="flex-1 space-y-4 overflow-auto p-6">
        <h1 className="text-2xl font-semibold">Quick notes</h1>
        <form onSubmit={add} className="flex gap-2">
          <input
            aria-label="Note text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="Write a note and press Enter"
            className="flex-1 rounded border border-gray-700 bg-transparent px-3 py-2"
          />
          <button type="submit" className="rounded bg-indigo-600 px-4 py-2">
            Add
          </button>
        </form>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <ul className="space-y-2" aria-label="Notes">
          {notes.map((n) => (
            <li key={n.id} className="flex justify-between gap-3 rounded border border-gray-800 p-3">
              <span className="whitespace-pre-wrap">{n.text}</span>
              <button type="button" className="text-sm text-gray-400 hover:text-red-400" onClick={() => remove(n.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </main>
      <footer className="flex justify-between border-t border-gray-800 px-6 py-2 text-xs text-gray-400">
        <span>v{version}</span>
        <button type="button" className="underline" onClick={() => window.api.invoke("shell:open-external", "https://example.com/help")}>
          Help
        </button>
      </footer>
    </div>
  );
}
```

### e2e/app.spec.ts

Built with Node 26 on 2026-11-28 (type-checked and run: 1/1 Playwright test passes against the built app).

```ts
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";

test("adds a note in the real app", async () => {
  // Fresh profile per run, so the test never touches your real %APPDATA% folder
  const userDataDir = await mkdtemp(join(tmpdir(), "e2e-userdata-"));
  const app = await electron.launch({
    args: [".", `--user-data-dir=${userDataDir}`],
    env: { ...process.env, NODE_ENV: "production" },
  });
  const page = await app.firstWindow();

  await page.getByLabel("Note text").fill("from playwright");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByRole("list", { name: "Notes" }).getByText("from playwright")).toBeVisible();

  // Security smoke checks
  expect(await page.evaluate(() => typeof (globalThis as { require?: unknown }).require)).toBe("undefined");
  expect(await page.evaluate(() => typeof (globalThis as { process?: unknown }).process)).toBe("undefined");

  await app.close();
  await rm(userDataDir, { recursive: true, force: true });
});
```

Without `--user-data-dir` the test writes to the real `%APPDATA%\My Electron App` folder (setting the `APPDATA` env var does **not** redirect it; the switch does, checked 2026-11-28).

## Electron Forge instead of electron-vite + electron-builder
Forge (`@electron-forge/cli` 8.0.1, Node `>=22.13`) is the Electron team's tool: `npx create-electron-app@latest my-app --template=vite-typescript`, makers for Squirrel.Windows/MSIX/DMG, `@electron-forge/plugin-fuses`, and `update-electron-app` for free updates via update.electronjs.org (public GitHub repos only). Keep **every file in `src/`** from this template; only the build config changes. Pick Forge if you want MSIX or Squirrel; pick electron-builder (this template) for NSIS, delta updates and private update hosting.

## How to extend

1. **New IPC call:** add it to `InvokeChannels` and `INVOKE_CHANNELS` in `src/shared/ipc.ts` → `handle("x:y", ...)` in `ipc-handlers.ts` with Zod validation → call `window.api.invoke("x:y", ...)`. TypeScript errors until all three agree.
2. **Main → renderer push:** add to `EventChannels`/`EVENT_CHANNELS`, send with `win.webContents.send(...)`, subscribe with `window.api.on(...)` (returns an unsubscribe for `useEffect`).
3. **Tray icon:** `new Tray(join(__dirname, "../../build/icon.png"))` with `Menu.buildFromTemplate`, and hide on close instead of quitting. Patterns in [[Tray Utilities and Background Helpers Build Guide]].
4. **Native module** (e.g. `better-sqlite3`): put it in `dependencies`; `postinstall` rebuilds it for Electron's ABI; add it to `asarUnpack` if it loads `.node` files.
5. **Heavy CPU work:** `utilityProcess.fork()` from main, never in the renderer ([[IPC and Background Workers]]).
6. **Settings:** a second store like `NotesStore`, or `electron-store`. Secrets → `safeStorage.encryptString` ([[Local Data Storage and Encryption]]).
7. **Deep links** (`myapp://`): `app.setAsDefaultProtocolClient("myapp")` + handle `second-instance` argv on Windows ([[Windows Paths Registry and Protocol Handlers Reference]]).
8. **Router/data layer:** copy `src/` patterns from [[Template - Vite React SPA]] into `src/renderer/src`.

## Checklist
- [ ] `contextIsolation`, `sandbox`, `nodeIntegration: false`, `webSecurity` set on **every** `BrowserWindow`
- [ ] CSP meta present; no remote scripts; no `eval`
- [ ] Every `ipcMain.handle` checks the sender and validates input
- [ ] `setWindowOpenHandler` denies; `will-navigate` blocks non-app URLs; permission handler denies
- [ ] Fuses applied (check with `npx @electron/fuses read --app "release/.../win-unpacked/My Electron App.exe"`)
- [ ] `electron` pinned and updated at least every major (security fixes land only in supported majors)
- [ ] NSIS target + `publish` config; tested an update from the previous version
- [ ] Installer signed ([[Code Signing and SmartScreen]]); checked for false positives ([[Antivirus False Positives]])
- [ ] `pnpm test`, `pnpm build`, `pnpm test:e2e` green; [[Desktop App Release Checklist]] done

## Build check (2026-11-28)
Every file above was recreated exactly from this note in a scratch folder and checked on Windows 11.

- **Tools:** Node 26.13.1, npm 11.20.0 (pnpm 10.34.9 via `npx` only to run the `build` script). Packages installed at the pinned versions: electron 45.5.0, electron-vite 6.0.0, electron-builder 26.18.0, electron-updater 6.8.11, vite 8.4.0, typescript 6.0.3, vitest 5.1.2, @playwright/test 1.65.1, zod 4.6.7, react 19.3.1, tailwindcss 4.3.5. All exist on npm.
- **Commands and results:**
  - `npm install` → OK (postinstall `electron-builder install-app-deps` ran).
  - `tsc --noEmit -p tsconfig.node.json` and `-p tsconfig.web.json` → 0 errors (strict, `noUncheckedIndexedAccess`).
  - `vitest run` → 2/2 tests pass.
  - `pnpm build` (typecheck + `electron-vite build`) → OK; main and preload come out as CommonJS.
  - `electron-builder --win --dir --x64 --publish never` → `release/0.1.0/win-unpacked/` (~365 MB), fuses applied, signing skipped (no certificate).
  - `playwright test` → 1/1 pass: the built app launched, added a note, `require`/`process` are undefined in the page, app closed.
  - Lint: the template has no lint script or ESLint config, so nothing was linted.
- **Changes and why:**
  - `@types/node` `^22.12.0` → `^24.19.4`: Electron 45.5.0 bundles Node 24.22.3.
  - `e2e/app.spec.ts` now uses a temp `--user-data-dir`. The old version wrote `notes.json` and a Chromium profile into the real `%APPDATA%\My Electron App`.
  - The `pnpm approve-builds` step was removed: Electron 45 has no install script (it downloads on first run) and Vite 8 does not use esbuild.
- **Seen but not changed:** Vitest warns that `vitest.config.ts` is ESM loaded as CommonJS (harmless; rename it to `vitest.config.mts` to silence it). npm 11 holds back `electron-winstaller`'s install script, which only matters for Squirrel targets.
- **Still unverified:** NSIS installer, code signing, publishing and auto-update, `pnpm dev` with HMR, the `pnpm create` scaffold, Forge, macOS/Linux targets.

## Worked example
**Extend this template with a real feature: a Settings page with validated settings, an encrypted API token and close-to-tray.** Three things almost every paid Electron utility needs: settings saved atomically and validated in main, a secret (licence or API token) stored with the OS's encryption via `safeStorage` and **never sent back** to the renderer, and a tray icon so closing the window can hide instead of quit. It uses the template's three-agree IPC pattern (`shared/ipc.ts` → `ipc-handlers.ts` → `window.api`).

Files touched:

| File | Change |
|---|---|
| `src/shared/ipc.ts` | `Settings` type, four new channels |
| `src/main/settings-store.ts` | new: Zod-validated JSON store + `safeStorage` secret |
| `src/main/settings-store.test.ts` | new |
| `src/main/tray.ts` | new |
| `src/main/ipc-handlers.ts`, `src/main/index.ts` | register channels; close-to-tray |
| `src/renderer/src/Settings.tsx` | new UI |

**Step 1 — shared types and channels.** Add to `src/shared/ipc.ts`:

Not run — check before use.
```ts
export type Settings = { closeToTray: boolean; launchMinimised: boolean; theme: "system" | "light" | "dark" };

// add inside InvokeChannels:
//   "settings:get": { args: []; result: Settings };
//   "settings:update": { args: [patch: Partial<Settings>]; result: Settings };
//   "secret:set": { args: [token: string | null]; result: void };   // null = remove
//   "secret:status": { args: []; result: { stored: boolean; encryptionAvailable: boolean } };
// and add the four names to INVOKE_CHANNELS — the `satisfies` check fails until you do.
```
Note there's no `secret:get`: the renderer can set or clear the token and ask whether one exists, but only main ever reads it (for calls to your API). A compromised renderer then can't exfiltrate it through IPC.

**Step 2 — the store in main.**

Not run — check before use.
```ts
// src/main/settings-store.ts
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { z } from "zod";
import type { Settings } from "@shared/ipc";

const SettingsSchema = z.object({
  closeToTray: z.boolean().default(true),
  launchMinimised: z.boolean().default(false),
  theme: z.enum(["system", "light", "dark"]).default("system"),
});
export const SettingsPatch = SettingsSchema.partial().strict();   // unknown keys from the renderer are rejected

/** The bit of Electron's safeStorage we use, injectable for tests. */
export type Crypto = {
  isEncryptionAvailable(): boolean;
  encryptString(plain: string): Buffer;
  decryptString(data: Buffer): string;
};

export class SettingsStore {
  private current: Settings = SettingsSchema.parse({});
  constructor(private readonly dir: string, private readonly crypto: Crypto) {}

  private get file() { return join(this.dir, "settings.json"); }
  private get secretFile() { return join(this.dir, "token.bin"); }

  async load(): Promise<Settings> {
    try {
      this.current = SettingsSchema.parse(JSON.parse(await readFile(this.file, "utf8")));
    } catch {
      this.current = SettingsSchema.parse({});   // missing or corrupt: defaults
    }
    return this.get();
  }

  get(): Settings { return { ...this.current }; }

  async update(rawPatch: unknown): Promise<Settings> {
    const patch = SettingsPatch.parse(rawPatch);
    this.current = SettingsSchema.parse({ ...this.current, ...patch });
    await atomicWrite(this.file, JSON.stringify(this.current, null, 2));
    return this.get();
  }

  async setToken(raw: unknown): Promise<void> {
    if (raw === null) { await rm(this.secretFile, { force: true }); return; }
    const token = z.string().trim().min(10).max(4096).parse(raw);
    if (!this.crypto.isEncryptionAvailable()) throw new Error("This PC can't encrypt secrets right now.");
    await atomicWrite(this.secretFile, this.crypto.encryptString(token));
  }

  /** Main-process only. Never expose through IPC. */
  async getToken(): Promise<string | null> {
    try { return this.crypto.decryptString(await readFile(this.secretFile)); }
    catch { return null; }   // missing, or encrypted by another Windows user / machine
  }

  async tokenStatus() {
    return { stored: (await this.getToken()) !== null, encryptionAvailable: this.crypto.isEncryptionAvailable() };
  }
}

async function atomicWrite(file: string, data: string | Buffer): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(`${file}.tmp`, data);
  await rename(`${file}.tmp`, file);
}
```
On Windows `safeStorage` uses DPAPI, so the file only decrypts for the same Windows user; on Linux it depends on a secret service being present (`isEncryptionAvailable()` can be false — the UI must say so). Background: [[Local Data Storage and Encryption]].

**Step 3 — tray and close-to-tray.**

Not run — check before use.
```ts
// src/main/tray.ts
import { app, type BrowserWindow, Menu, nativeImage, Tray } from "electron";
import { join } from "node:path";

let tray: Tray | null = null;   // module-level: a Tray that is garbage-collected disappears

export function createTray(getWindow: () => BrowserWindow | null): Tray {
  const icon = nativeImage.createFromPath(join(__dirname, "../../build/icon.png")).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  const show = () => { const w = getWindow(); if (w) { w.show(); w.focus(); } };
  tray.setToolTip(app.getName());
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Open", click: show },
    { type: "separator" },
    { label: "Quit", click: () => { (app as typeof app & { isQuitting?: boolean }).isQuitting = true; app.quit(); } },
  ]));
  tray.on("click", show);   // Windows: left click opens
  return tray;
}
```

Not run — check before use.
```ts
// src/main/index.ts — changes
import { safeStorage } from "electron";
import { SettingsStore } from "./settings-store";
import { createTray } from "./tray";

// in whenReady(), after notes.load():
const settings = new SettingsStore(app.getPath("userData"), safeStorage);
const prefs = await settings.load();
registerIpc(notes, settings);                    // registerIpc gains a second parameter
mainWindow = createWindow();
createTray(() => mainWindow);
if (prefs.launchMinimised) mainWindow.once("ready-to-show", () => mainWindow?.hide());

mainWindow.on("close", (e) => {
  const quitting = (app as typeof app & { isQuitting?: boolean }).isQuitting;
  if (!quitting && settings.get().closeToTray) { e.preventDefault(); mainWindow?.hide(); }
});
app.on("before-quit", () => { (app as typeof app & { isQuitting?: boolean }).isQuitting = true; });

// and change window-all-closed so a hidden-to-tray app keeps running:
//   app.on("window-all-closed", () => { if (process.platform !== "darwin" && !settings.get().closeToTray) app.quit(); });
```
The template's `ready-to-show` handler calls `win.show()`; with `launchMinimised` the extra `once` handler hides it again straight after — simpler is to pass a `startHidden` flag into `createWindow` and skip the `show()` call.

**Step 4 — IPC handlers.** Same `handle()` helper, so every call still gets the sender check.

Not run — check before use.
```ts
// src/main/ipc-handlers.ts — registerIpc(notes: NotesStore, settings: SettingsStore)
handle("settings:get", () => settings.get());
handle("settings:update", (patch) => settings.update(patch));   // Zod .strict() inside
handle("secret:set", (token) => settings.setToken(token));
handle("secret:status", () => settings.tokenStatus());
```

**Step 5 — the page.**

Not run — check before use.
```tsx
// src/renderer/src/Settings.tsx
import { useEffect, useState } from "react";
import type { Settings as S } from "@shared/ipc";

export function Settings() {
  const [s, setS] = useState<S | null>(null);
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<{ stored: boolean; encryptionAvailable: boolean } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void window.api.invoke("settings:get").then(setS);
    void window.api.invoke("secret:status").then(setStatus);
  }, []);

  const patch = async (p: Partial<S>) => setS(await window.api.invoke("settings:update", p));

  async function saveToken(e: React.FormEvent) {
    e.preventDefault();
    try {
      await window.api.invoke("secret:set", token);
      setToken("");                                   // never keep it in renderer state
      setStatus(await window.api.invoke("secret:status"));
      setMsg("Saved and encrypted on this PC.");
    } catch (err) {
      setMsg(String(err).replace(/^Error invoking remote method '[^']+': /, ""));
    }
  }

  if (!s) return <p>Loading…</p>;
  return (
    <section className="space-y-4">
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={s.closeToTray} onChange={(e) => patch({ closeToTray: e.target.checked })} />
        Keep running in the tray when I close the window
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={s.launchMinimised} onChange={(e) => patch({ launchMinimised: e.target.checked })} />
        Start hidden in the tray
      </label>
      <form onSubmit={saveToken} className="space-y-2">
        <label className="block">
          API token {status?.stored && <span className="text-sm text-emerald-500">(one is saved)</span>}
          <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)}
            className="mt-1 block w-full rounded border px-2 py-1" />
        </label>
        <div className="flex gap-2">
          <button type="submit" disabled={!status?.encryptionAvailable || token.length < 10}>Save token</button>
          {status?.stored && (
            <button type="button" onClick={async () => { await window.api.invoke("secret:set", null); setStatus(await window.api.invoke("secret:status")); }}>
              Remove
            </button>
          )}
        </div>
        {status && !status.encryptionAvailable && <p role="alert">Secure storage isn't available on this system.</p>}
        {msg && <p role="status">{msg}</p>}
      </form>
    </section>
  );
}
```

**Step 6 — tests** (Vitest, no Electron needed thanks to the injected `Crypto`).

Not run — check before use.
```ts
// src/main/settings-store.test.ts
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Crypto, SettingsStore } from "./settings-store";

const fakeCrypto: Crypto = {
  isEncryptionAvailable: () => true,
  encryptString: (s) => Buffer.from(s, "utf8").reverse(),   // not real crypto: just "not plain text"
  decryptString: (b) => Buffer.from(b).reverse().toString("utf8"),
};

describe("SettingsStore", () => {
  let dir: string;
  beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), "settings-")); });
  afterEach(async () => { await rm(dir, { recursive: true, force: true }); });

  it("defaults, updates and reloads", async () => {
    const a = new SettingsStore(dir, fakeCrypto);
    expect((await a.load()).closeToTray).toBe(true);
    await a.update({ closeToTray: false });
    expect((await new SettingsStore(dir, fakeCrypto).load()).closeToTray).toBe(false);
  });

  it("rejects unknown keys and wrong types from the renderer", async () => {
    const s = new SettingsStore(dir, fakeCrypto);
    await s.load();
    await expect(s.update({ isAdmin: true })).rejects.toThrow();
    await expect(s.update({ theme: "neon" })).rejects.toThrow();
  });

  it("stores the token encrypted and can remove it", async () => {
    const s = new SettingsStore(dir, fakeCrypto);
    await s.setToken("tok_0123456789");
    expect((await readFile(join(dir, "token.bin"))).toString()).not.toContain("tok_0123456789");
    expect(await s.getToken()).toBe("tok_0123456789");
    await s.setToken(null);
    expect((await s.tokenStatus()).stored).toBe(false);
  });
});
```
Extend `e2e/app.spec.ts`: open Settings, untick "Keep running in the tray", close the window and assert the app exits (`electronApp.process().exitCode`).

**Watch for:** `__dirname`-relative tray icon paths differ between dev and packaged builds — ship the icon via `extraResources` and use `process.resourcesPath` when `app.isPackaged`; and tell users once that the app is still running in the tray the first time they close it.

## What great looks like
Added 2026-12-01.

- [ ] `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, a CSP, navigation/new-window lockdown and permission handler on every window (Electron's security checklist passes).
- [ ] The preload exposes a minimal typed API; every IPC message is validated with Zod in main and checks `event.senderFrame`.
- [ ] Fuses set at package time (RunAsNode off, cookie encryption on, ASAR integrity on).
- [ ] App starts to an interactive window in < 2 s on a mid-range laptop; idle CPU ≈ 0%; RAM measured and recorded.
- [ ] Auto-update tested end to end from the previous release, signed on Windows and notarised on macOS.
- [ ] Window state restored; single-instance lock; deep links/protocol handler routed to the existing window.
- [ ] Vitest for main/shared logic, Playwright `_electron` smoke test in CI on each OS you ship.
- [ ] Crash reporting and logs written to the user data folder, with a "copy diagnostics" action.
- [ ] Polish pass done ([[Premium UI Polish Pass - Checklist per Platform]], desktop section).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `nodeIntegration: true` / `contextIsolation: false` to "make require work" | Any XSS becomes remote code execution | Preload + `contextBridge` |
| Exposing `ipcRenderer` itself through the bridge | Renderer can call any channel | Expose named functions only |
| `remote` module | Removed; insecure | Explicit IPC handlers |
| `shell.openExternal(url)` with unchecked URLs | Can launch local files or protocols | Allow only `https:` (and `mailto:` if needed) |
| Loading remote URLs in the main window | Remote content with app privileges | Local bundle; remote content in a sandboxed view with no preload |
| Native modules without rebuild steps | Crashes on other Electron ABIs | electron-builder `install-app-deps` / prebuilt binaries |
| Shipping unsigned builds | SmartScreen and Gatekeeper warnings, broken updates | Sign and notarise in the release pipeline |
| Polling timers in the renderer for updates | Battery drain | Push from main via IPC events |

## Pitfalls
| Problem | Fix |
|---|---|
| `window.api` is undefined | Preload path wrong (`../preload/index.js` relative to `out/main`), or preload crashed: sandboxed preloads can only import `electron` (and a few polyfilled modules). Check DevTools console. |
| `require is not defined` / `Cannot use import statement` in preload | Preload output became ESM. Remove `"type": "module"` from package.json or force CJS output for the preload build. |
| `Error invoking remote method 'x': Error: ...` text in UI | That prefix is added by Electron; strip it (see `message()` in `App.tsx`) or return `{ ok, error }` objects instead of throwing. |
| HMR fails / blank window in dev due to CSP | Allow `ws://localhost:*` in `connect-src` in dev only; never `unsafe-eval`. |
| Auto-update does nothing | App not packaged, release still a draft, `publish` config missing in the build, or target is not NSIS on Windows. Check `%LOCALAPPDATA%\<app>-updater` logs. |
| `GH_TOKEN` errors when running `pnpm dist` | Use `--publish never` locally (done in the `dist` script). |
| Native module "was compiled against a different Node.js version" | Run `pnpm postinstall` (`electron-builder install-app-deps`) after every Electron upgrade. |
| Electron binary missing after `pnpm install` | Normal since Electron 45: there is no install script, the binary downloads on first `electron .` / Playwright launch ("Downloading Electron binary..."). Pre-fetch with `npx install-electron`. |
| Installer is 300 MB | Front-end libs in `dependencies` get copied into the app. Move bundled libs to `devDependencies`. |
| SmartScreen "Windows protected your PC" | Unsigned or new certificate reputation. Sign; reputation builds over time. |
| Notifications show "electron.app.Electron" | `app.setAppUserModelId(appId)` missing or not matching `appId`. |

## FAQ
**Electron or Tauri?**
Electron when you need Node APIs in-process, native Node modules or identical Chromium everywhere; Tauri when install size (3–10 MB vs ~90–150 MB) and memory matter more. See [[Cross-Platform Desktop Frameworks Compared]].

**Why can't the renderer just use `require("fs")`?**
Because any XSS in the page would then own the user's PC. With `contextIsolation`, `sandbox` and no `nodeIntegration`, the page can only call the named functions the preload exposes, and main validates every argument.

**How do I add a new feature that needs Node?**
Add a channel in `src/shared/ipc.ts`, a handler with Zod validation in `ipc-handlers.ts`, and call `window.api.invoke` — the three must agree or TypeScript fails. The [[#Worked example]] adds four channels this way.

**Where should secrets go?**
`safeStorage` (DPAPI on Windows, Keychain on macOS) in main, never `localStorage` or a plain JSON file, and never returned to the renderer.

**How do auto-updates work here?**
electron-builder publishes to GitHub Releases with `latest.yml`; `electron-updater` in main checks every 6 hours and installs on quit. Windows needs the NSIS target, and the installer should be signed ([[Auto-Update Options]], [[Code Signing and SmartScreen]]).

**Why is the install so big?**
Each Electron app ships its own Chromium and Node (~365 MB unpacked here, ~90–110 MB installer). Keep front-end libraries in `devDependencies` so they're bundled, not copied.

**How often must I update Electron?**
At least once per major: only the latest three majors get security fixes, and a new major ships roughly every 8 weeks. Check https://releases.electronjs.org.

**Electron Forge or electron-builder?**
electron-builder (this template) for NSIS, delta updates and private hosting; Forge for MSIX/Squirrel and the official `update-electron-app` service.

## Unverified / changes fast
- `pnpm create @quick-start/electron` template flags: **unverified** this month (the project was recreated by hand, not scaffolded).
- NSIS installer, Azure signing, `--publish always` and a real auto-update round trip: not run.
- `pnpm dev` (HMR under the dev CSP): not run.
- Electron supports the latest three majors; check https://releases.electronjs.org for end-of-life dates.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — Electron apps (and alternatives) to compare IPC, settings and tray code with.
- [[Reference Repos - Security and Password Apps]] — password managers built on Electron: how they protect secrets in main vs renderer.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — multi-process desktop designs like VS Code's.
- [[Postmortems - Supply Chain and Update Failures]] — update-channel compromises and why signing plus fuses matter.
- https://www.electronjs.org/docs/latest/tutorial/security — Electron's security checklist (the defaults in this template).
- https://www.electronjs.org/docs/latest/api/safe-storage — `safeStorage` used in the worked example.
- https://www.electronjs.org/docs/latest/api/tray — Tray API and platform differences.
- https://github.com/electron/fiddle — the official Electron Fiddle for trying API snippets quickly.

## Sources
- `npm view` on 2026-11-28 — electron 45.5.0 (Node `>=22.12.0`), electron-vite 6.0.0 (peer `vite ^6 || ^7 || ^8`), electron-builder 26.18.0, electron-updater 6.8.11, @electron-forge/cli 8.0.1 (Node `>=22.13.0`)
- https://www.electronjs.org/docs/latest/tutorial/security — the security checklist: context isolation, sandbox, CSP, navigation, permission handlers, sender validation (from knowledge, **unverified** this month)
- https://www.electronjs.org/docs/latest/tutorial/fuses — fuse names (from knowledge)
- https://electron-vite.org/guide/ — `main`/`preload`/`renderer` config and `ELECTRON_RENDERER_URL` (from knowledge)
- https://www.electron.build/auto-update — electron-updater events and NSIS requirement (from knowledge)

## Related
- [[Cross-Platform Desktop Frameworks Compared]] · [[Windows Desktop Stack Picks]] · [[Web and Desktop Frameworks]]
- [[Auto-Update Options]] · [[Code Signing and SmartScreen]] · [[Packaging and Installers]] · [[Antivirus False Positives]]
- [[IPC and Background Workers]] · [[Local Data Storage and Encryption]] · [[Windows Paths Registry and Protocol Handlers Reference]]
- [[Desktop App Release Checklist]] · [[From Zero to Shipped Walkthrough]] · [[Secure Coding Quick Checks by Stack]]
- [[Template - Tauri 2 Desktop App]] · [[Template - Vite React SPA]] · [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]
