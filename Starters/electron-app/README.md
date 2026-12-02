# Electron App starter

Secure Electron desktop app with electron-vite, React renderer, typed IPC through a preload bridge, auto-update and Playwright e2e.

- **Template note:** [[Template - Electron App]] (source of truth; the files here are its code blocks extracted as-is)
- **Stack:** electron, electron-vite, electron-builder, electron-updater, react, typescript, vite, zod, vitest, playwright, pnpm
- **Check status:** Build-checked (2026-12-02)
- **Index:** [[Starters Index]]

## Prerequisites

- Node 24+
- pnpm 12 (or npm)
- Windows for the `dist` installer target

## Setup, run and test (from the note)

Copied from the template note. Where the note says to scaffold a project and paste files, this folder already holds those files.

### Create, run, test, deploy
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

## Build status

**This folder:** Build-checked 2026-12-02 (with `ELECTRON_SKIP_BINARY_DOWNLOAD=1`): `pnpm typecheck`, `pnpm test` (2/2 passed) and `electron-vite build` passed. pnpm 12.23.0 first stopped `pnpm install` with `ERR_PNPM_IGNORED_BUILDS` for `electron-winstaller`; with the `pnpm-workspace.yaml` below (`allowBuilds: electron-winstaller: true`) the install finished cleanly. npm needs no such file. App not launched, e2e and installer not run.

**The note's own check:** Build check 2026-11-28 (with `npm install`): both type-checks, 2 tests, build, an unpacked electron-builder build and Playwright e2e 1/1 passed.

Details of the note's build check (dates, versions, what changed) are in [[Template - Electron App]]; read its "Unverified / changes fast" section before relying on versions.

## Added or changed when making this folder

- `.env.example` with empty placeholders (copy to `.env`, never commit `.env`).
- `pnpm-workspace.yaml` with `allowBuilds: { electron-winstaller: true }`: pnpm 11+ blocks that package's install script and stops the install otherwise. Added to [[Template - Electron App]] on 2026-12-02 too. (pnpm 12 may also append a `minimumReleaseAgeExclude` entry for a very new `playwright-core`.)

## Not included

- `build/icon.ico` and `build/icon.png` (binary; make your own)

## Files

```text
.env.example
.gitignore
README.md
e2e/app.spec.ts
electron-builder.yml
electron.vite.config.ts
package.json
playwright.config.ts
pnpm-workspace.yaml
src/main/index.ts
src/main/ipc-handlers.ts
src/main/notes-store.test.ts
src/main/notes-store.ts
src/main/security.ts
src/main/updater.ts
src/preload/index.ts
src/renderer/index.html
src/renderer/src/App.tsx
src/renderer/src/env.d.ts
src/renderer/src/index.css
src/renderer/src/main.tsx
src/shared/ipc.ts
tsconfig.json
tsconfig.node.json
tsconfig.web.json
vitest.config.ts
```
