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
