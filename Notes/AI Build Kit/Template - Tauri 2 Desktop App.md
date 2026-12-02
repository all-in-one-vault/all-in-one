---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, tauri, rust, react, desktop, tray, updater]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete copy-paste Tauri 2 desktop app: Rust core with typed commands, shared state, a custom error type and JSON file storage; React + Vite front end with typed invoke wrappers; system tray with close-to-tray; single-instance; signed auto-updates via the updater plugin; capabilities/permissions; NSIS/MSI bundling and a GitHub Actions release."
use-when: ["building a small, fast Windows desktop utility with a web UI", "an AI needs every file for a Tauri 2 + React project", "adding a tray icon, single-instance or auto-updates to a Tauri app", "fixing 'not allowed' permission errors from Tauri commands", "setting up Tauri signing keys and latest.json releases"]
stack: [tauri, rust, react, vite, typescript, nsis, github-actions, pnpm]
level: intermediate
---

# Template - Tauri 2 Desktop App

> [!summary] TL;DR
> - **Versions (2026-11-28):** `@tauri-apps/cli` `2.12.6`, `@tauri-apps/api` `2.12.5`, `@tauri-apps/plugin-updater` `2.14.1`, `@tauri-apps/plugin-process` `2.4.0`, `@tauri-apps/plugin-opener` `2.7.3`; Rust crates on `"2"` semver. Front end is the [[Template - Vite React SPA]] stack trimmed down.
> - **Rust side:** `lib.rs` builds the app; `commands.rs` holds `#[tauri::command]` functions that return `Result<T, AppError>`; `AppError` serialises to a string so JS gets a readable rejection. Shared state goes in `app.manage(...)` behind a `Mutex`.
> - **Security model:** the webview can only call **plugin** commands listed in `src-tauri/capabilities/*.json`. Your own commands are callable from every window unless you restrict them with an app manifest. Keep a strict CSP in `tauri.conf.json`.
> - **Tray + close-to-tray + single instance** are wired in. Closing the window hides it; "Quit" in the tray exits.
> - **Updates:** `tauri signer generate` → public key in `plugins.updater.pubkey` → `bundle.createUpdaterArtifacts: true` → CI signs with `TAURI_SIGNING_PRIVATE_KEY` → `latest.json` on GitHub Releases. This signature is **not** Windows code signing; you still want Authenticode for SmartScreen.

## Use this note when
- You want a small, fast desktop tool (installer ~3–10 MB) with a web UI and Rust for the heavy lifting.
- An AI is generating the project: hand it this note and say which commands the app needs.

Read instead:
- Tauri vs Electron vs WinUI/WPF vs Avalonia → [[Cross-Platform Desktop Frameworks Compared]] and [[Windows Desktop Stack Picks]].
- Electron instead → [[Template - Electron App]].
- Update strategy in general → [[Auto-Update Options]]; signing → [[Code Signing and SmartScreen]]; installers → [[Packaging and Installers]].
- Rust basics → [[Rust for App Developers]]. Tray UX → [[Tray Utilities and Background Helpers Build Guide]].
- Before shipping → [[Desktop App Release Checklist]].

## File tree

Not run — check before use.

```text
my-tauri-app/
├─ .github/workflows/release.yml
├─ .gitignore
├─ index.html
├─ package.json
├─ tsconfig.json
├─ tsconfig.node.json
├─ vite.config.ts
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx
│  ├─ index.css
│  ├─ lib/
│  │  ├─ ipc.ts
│  │  └─ updater.ts
│  └─ test/
│     └─ ipc.test.ts
└─ src-tauri/
   ├─ Cargo.toml
   ├─ build.rs
   ├─ tauri.conf.json
   ├─ capabilities/
   │  └─ default.json
   ├─ icons/                 (generated: pnpm tauri icon app-icon.png)
   └─ src/
      ├─ main.rs
      ├─ lib.rs
      ├─ commands.rs
      ├─ error.rs
      ├─ notes.rs
      ├─ state.rs
      └─ tray.rs
```

## Create, run, test, deploy

Not run — check before use.

```powershell
# Prereqs on Windows: Rust (rustup, MSVC toolchain), "Desktop development with C++" build tools, WebView2 (built into Win 11)
winget install Rustlang.Rustup
rustup default stable-msvc

# 1. Scaffold (pick: TypeScript, pnpm, React, TypeScript)
pnpm create tauri-app@latest my-tauri-app
cd my-tauri-app

# 2. Plugins (adds JS package + Rust crate + default permission in one go)
pnpm tauri add updater
pnpm tauri add process
pnpm tauri add single-instance
pnpm tauri add opener          # usually already present

# 3. Icons from one 1024×1024 PNG
pnpm tauri icon app-icon.png

# 4. Updater signing key (keep the private key OUT of the repo)
pnpm tauri signer generate -- -w $HOME/.tauri/my-tauri-app.key
# paste the printed PUBLIC key into tauri.conf.json → plugins.updater.pubkey

# 5. Run
pnpm tauri dev

# 6. Test
pnpm test:run                                   # front end (Vitest, IPC mocked)
cargo test --manifest-path src-tauri/Cargo.toml # Rust unit tests

# 7. Build installers locally (unsigned updater artifacts need the key in env)
$env:TAURI_SIGNING_PRIVATE_KEY = Get-Content $HOME/.tauri/my-tauri-app.key -Raw
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ""
pnpm tauri build                                # → src-tauri/target/release/bundle/{nsis,msi}/

# 8. Release: bump version in tauri.conf.json + package.json, then
git tag v0.1.0; git push --tags                 # GitHub Actions builds, signs, drafts the release
```

## Front-end files

### package.json

Built with Node 26 on 2026-11-28 (installed; `build` and `test:run` scripts ran; `tauri` and `test:rust` scripts not run).

```json
{
  "name": "my-tauri-app",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b tsconfig.json tsconfig.node.json && vite build",
    "preview": "vite preview",
    "tauri": "tauri",
    "app:dev": "tauri dev",
    "app:build": "tauri build",
    "test": "vitest",
    "test:run": "vitest run",
    "test:rust": "cargo test --manifest-path src-tauri/Cargo.toml"
  },
  "dependencies": {
    "@tauri-apps/api": "^2.12.5",
    "@tauri-apps/plugin-opener": "^2.7.3",
    "@tauri-apps/plugin-process": "^2.4.0",
    "@tauri-apps/plugin-updater": "^2.14.1",
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.3.5",
    "@tauri-apps/cli": "^2.12.6",
    "@types/node": "^24.19.4",
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.3.0",
    "jsdom": "^31.0.1",
    "tailwindcss": "^4.3.5",
    "typescript": "^6.0.3",
    "vite": "^8.4.0",
    "vitest": "^5.1.2"
  }
}
```

`@tauri-apps/plugin-single-instance` has no JS API you need; only the Rust crate matters.

### vite.config.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false, // keep Rust errors visible
  envPrefix: ["VITE_", "TAURI_ENV_"],
  server: {
    port: 1420,
    strictPort: true, // must match build.devUrl in tauri.conf.json
    host: host || false,
    hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  build: {
    target: "es2022", // WebView2 is evergreen Chromium on Windows
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
    minify: process.env.TAURI_ENV_DEBUG ? false : "oxc",
  },
  test: { environment: "jsdom", include: ["src/**/*.test.ts"] },
});
```

Vite 8 minifies with Oxc by default; `minify: "oxc"` type-checks against Vite 8.4.0 and produced a minified bundle (checked 2026-11-28).

### tsconfig.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "types": ["vite/client"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noEmit": true,
    "skipLibCheck": true,
    "verbatimModuleSyntax": true,
    "allowImportingTsExtensions": true
  },
  "include": ["src"]
}
```

### tsconfig.node.json (vite.config.ts only)

`vite.config.ts` reads `process.env`, so it needs Node types. They live in this separate config so `process`, `fs` and friends stay a type error inside `src/` (the webview has no Node). `pnpm build` checks both with `tsc -b tsconfig.json tsconfig.node.json`.

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "types": ["node"],
    "strict": true,
    "noUnusedLocals": true,
    "noEmit": true,
    "skipLibCheck": true,
    "verbatimModuleSyntax": true
  },
  "include": ["vite.config.ts"]
}
```

### index.html

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```html
<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <title>My Tauri App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### src/index.css

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```css
@import "tailwindcss";

@layer base {
  html,
  body,
  #root {
    height: 100%;
  }
  body {
    @apply bg-white text-slate-900 antialiased select-none dark:bg-neutral-900 dark:text-neutral-100;
    font-family: "Segoe UI Variable", "Segoe UI", system-ui, sans-serif;
  }
  input,
  textarea {
    @apply select-text;
  }
}
```

### src/lib/ipc.ts

One typed wrapper per Rust command. Command names are snake_case; argument keys are camelCase on the JS side (Tauri converts).

Built with Node 26 on 2026-11-28 (type-checked, built and unit-tested with mocked IPC, not run in Tauri).

```ts
import { invoke } from "@tauri-apps/api/core";

export type Note = { id: number; text: string; createdAt: number };

export const ipc = {
  listNotes: () => invoke<Note[]>("list_notes"),
  addNote: (text: string) => invoke<Note>("add_note", { text }),
  deleteNote: (id: number) => invoke<void>("delete_note", { id }),
  appVersion: () => invoke<string>("app_version"),
};

/** Rust AppError serialises to a string; normalise whatever comes back. */
export function errorMessage(e: unknown): string {
  return typeof e === "string" ? e : e instanceof Error ? e.message : "Unknown error";
}
```

### src/lib/updater.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";

export type UpdateStatus =
  | { kind: "none" }
  | { kind: "available"; version: string; notes?: string; install: () => Promise<void> }
  | { kind: "error"; message: string };

export async function checkForUpdate(): Promise<UpdateStatus> {
  try {
    const update = await check();
    if (!update) return { kind: "none" };
    return {
      kind: "available",
      version: update.version,
      notes: update.body,
      install: async () => {
        await update.downloadAndInstall();
        await relaunch(); // on Windows the NSIS/MSI installer usually exits the app itself
      },
    };
  } catch (e) {
    return { kind: "error", message: e instanceof Error ? e.message : String(e) };
  }
}
```

### src/main.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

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

### src/App.tsx (sample feature: notes)

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { openUrl } from "@tauri-apps/plugin-opener";
import { useEffect, useState } from "react";
import { errorMessage, ipc, type Note } from "./lib/ipc";
import { checkForUpdate, type UpdateStatus } from "./lib/updater";

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState("");
  const [update, setUpdate] = useState<UpdateStatus>({ kind: "none" });

  useEffect(() => {
    ipc.listNotes().then(setNotes).catch((e) => setError(errorMessage(e)));
    ipc.appVersion().then(setVersion).catch(() => {});
    if (import.meta.env.PROD) checkForUpdate().then(setUpdate);
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const note = await ipc.addNote(text);
      setNotes((n) => [note, ...n]);
      setText("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function remove(id: number) {
    try {
      await ipc.deleteNote(id);
      setNotes((n) => n.filter((x) => x.id !== id));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="flex h-full flex-col">
      {update.kind === "available" && (
        <div className="flex items-center justify-between bg-sky-600 px-4 py-2 text-sm text-white">
          <span>Version {update.version} is ready.</span>
          <button type="button" className="rounded bg-white/20 px-3 py-1" onClick={() => update.install()}>
            Restart to update
          </button>
        </div>
      )}
      <main className="flex-1 space-y-4 overflow-auto p-6">
        <h1 className="text-2xl font-semibold">Quick notes</h1>
        <form onSubmit={add} className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="Write a note and press Enter"
            aria-label="Note text"
            className="flex-1 rounded border border-slate-300 bg-transparent px-3 py-2 dark:border-neutral-700"
          />
          <button type="submit" className="rounded bg-sky-600 px-4 py-2 text-white">
            Add
          </button>
        </form>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-3 rounded border border-slate-200 p-3 dark:border-neutral-800">
              <span className="whitespace-pre-wrap select-text">{n.text}</span>
              <button type="button" className="text-sm text-slate-500 hover:text-red-600" onClick={() => remove(n.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </main>
      <footer className="flex justify-between border-t border-slate-200 px-6 py-2 text-xs text-slate-500 dark:border-neutral-800">
        <span>v{version}</span>
        <button type="button" className="underline" onClick={() => openUrl("https://example.com/help")}>
          Help
        </button>
      </footer>
    </div>
  );
}
```

### src/test/ipc.test.ts

Built with Node 26 on 2026-11-28 (type-checked and run: 2/2 Vitest tests pass).

```ts
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { afterEach, describe, expect, it } from "vitest";
import { ipc } from "../lib/ipc";

describe("ipc wrappers", () => {
  afterEach(() => clearMocks());

  it("passes camelCase args and returns the note", async () => {
    mockIPC((cmd, args) => {
      if (cmd === "add_note") {
        const { text } = args as { text: string };
        return { id: 1, text, createdAt: 0 };
      }
      throw new Error(`unexpected command ${cmd}`);
    });
    await expect(ipc.addNote("hello")).resolves.toEqual({ id: 1, text: "hello", createdAt: 0 });
  });

  it("surfaces Rust errors as rejections", async () => {
    mockIPC(() => {
      throw "Note is empty";
    });
    await expect(ipc.addNote("")).rejects.toBe("Note is empty");
  });
});
```

### .gitignore

Not run — check before use.

```text
node_modules/
dist/
src-tauri/target/
src-tauri/gen/schemas/
*.key
.env
*.tsbuildinfo
```

## Rust files

### src-tauri/Cargo.toml

Not run — check before use.

```toml
[package]
name = "my-tauri-app"
version = "0.1.0"
description = "Quick notes in the tray"
authors = ["Your Name"]
edition = "2021"
rust-version = "1.80"

[lib]
# The _lib suffix avoids a name clash with the binary on Windows (cargo issue 8519)
name = "my_tauri_app_lib"
crate-type = ["staticlib", "cdylib", "rlib"]

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = ["tray-icon"] }
tauri-plugin-opener = "2"
serde = { version = "1", features = ["derive"] }
serde_json = "1"
thiserror = "2"

[target.'cfg(any(target_os = "macos", windows, target_os = "linux"))'.dependencies]
tauri-plugin-updater = "2"
tauri-plugin-process = "2"
tauri-plugin-single-instance = "2"

[profile.release]
codegen-units = 1
lto = true
opt-level = "s"
panic = "abort"
strip = true
```

### src-tauri/build.rs

Not run — check before use.

```rust
fn main() {
    tauri_build::build()
}
```

To make your own commands permission-gated too, replace with `tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(&["list_notes", "add_note", "delete_note", "app_version"]))).unwrap()` and add `"allow-list-notes"` etc. to the capability (**unverified** exact generated permission names; check `src-tauri/gen/schemas` after a build).

### src-tauri/tauri.conf.json

Checked on 2026-11-28: valid against the @tauri-apps/cli 2.12.6 config schema and parsed by `tauri info`; not built (no Rust).

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "My Tauri App",
  "version": "0.1.0",
  "identifier": "uk.example.mytauriapp",
  "build": {
    "beforeDevCommand": "pnpm dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "pnpm build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "My Tauri App",
        "width": 900,
        "height": 640,
        "minWidth": 480,
        "minHeight": 360,
        "center": true
      }
    ],
    "security": {
      "csp": "default-src 'self'; img-src 'self' asset: data:; style-src 'self' 'unsafe-inline'; connect-src ipc: http://ipc.localhost"
    }
  },
  "bundle": {
    "active": true,
    "targets": ["nsis", "msi"],
    "createUpdaterArtifacts": true,
    "publisher": "Your Name",
    "copyright": "© 2026 Your Name",
    "category": "Utility",
    "shortDescription": "Quick notes in the tray",
    "icon": ["icons/32x32.png", "icons/128x128.png", "icons/128x128@2x.png", "icons/icon.icns", "icons/icon.ico"],
    "windows": {
      "webviewInstallMode": { "type": "downloadBootstrapper" },
      "nsis": { "installMode": "currentUser", "languages": ["English"] }
    }
  },
  "plugins": {
    "updater": {
      "pubkey": "REPLACE_WITH_PUBLIC_KEY_CONTENT",
      "endpoints": ["https://github.com/OWNER/REPO/releases/latest/download/latest.json"],
      "windows": { "installMode": "passive" }
    }
  }
}
```

- `identifier` must be unique reverse-DNS and **never change** after release (it is the app data folder and the updater identity).
- Windows code signing: add `"signCommand"` under `bundle.windows` (for example Azure Artifact/Trusted Signing CLI) or `certificateThumbprint`. See [[Code Signing and SmartScreen]].
- On non-Windows, `targets` can be `"all"`.

### src-tauri/capabilities/default.json

Checked on 2026-11-28: valid against the schema's `Capability` definition, permission names confirmed in the plugin docs; not built (no Rust).

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "What the main window may call",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "opener:default",
    "updater:default",
    "process:allow-restart"
  ]
}
```

`opener:default` allows opening `http(s)`, `mailto:` and `tel:` URLs (plus reveal-in-folder); to open files or other schemes, add a scoped `opener:allow-open-url` / `opener:allow-open-path` entry. Never add `fs` permissions with `**` scopes.

### src-tauri/src/main.rs

Not run — check before use.

```rust
// Hide the console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    my_tauri_app_lib::run()
}
```

### src-tauri/src/error.rs

Not run — check before use.

```rust
use serde::{Serialize, Serializer};

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("file error: {0}")]
    Io(#[from] std::io::Error),
    #[error("data error: {0}")]
    Json(#[from] serde_json::Error),
    #[error("{0}")]
    Invalid(String),
    #[error("internal state is unavailable")]
    Poisoned,
    #[error(transparent)]
    Tauri(#[from] tauri::Error),
}

// Commands return Result<T, AppError>; Tauri needs the error to be Serialize.
impl Serialize for AppError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}
```

### src-tauri/src/notes.rs

Pure logic, unit-tested without starting Tauri.

Not run — check before use.

```rust
use crate::error::AppError;
use serde::{Deserialize, Serialize};
use std::{fs, io::ErrorKind, path::Path};

pub const MAX_LEN: usize = 500;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    pub id: u64,
    pub text: String,
    pub created_at: u64,
}

pub fn validate_text(text: &str) -> Result<String, AppError> {
    let t = text.trim();
    if t.is_empty() {
        return Err(AppError::Invalid("Note is empty".into()));
    }
    if t.chars().count() > MAX_LEN {
        return Err(AppError::Invalid(format!("Note is longer than {MAX_LEN} characters")));
    }
    Ok(t.to_owned())
}

pub fn next_id(notes: &[Note]) -> u64 {
    notes.iter().map(|n| n.id).max().unwrap_or(0) + 1
}

pub fn load(path: &Path) -> Result<Vec<Note>, AppError> {
    match fs::read_to_string(path) {
        Ok(s) => Ok(serde_json::from_str(&s)?),
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(Vec::new()),
        Err(e) => Err(e.into()),
    }
}

/// Write to a temp file then rename, so a crash never leaves half a file.
pub fn save(path: &Path, notes: &[Note]) -> Result<(), AppError> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, serde_json::to_vec_pretty(notes)?)?;
    fs::rename(&tmp, path)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_empty_and_long_text() {
        assert!(validate_text("   ").is_err());
        assert!(validate_text(&"x".repeat(MAX_LEN + 1)).is_err());
        assert_eq!(validate_text("  hi  ").unwrap(), "hi");
    }

    #[test]
    fn next_id_increments() {
        assert_eq!(next_id(&[]), 1);
        let n = Note { id: 7, text: "a".into(), created_at: 0 };
        assert_eq!(next_id(&[n]), 8);
    }

    #[test]
    fn save_then_load_round_trips() {
        let dir = std::env::temp_dir().join(format!("notes-test-{}", std::process::id()));
        let file = dir.join("notes.json");
        let notes = vec![Note { id: 1, text: "hello".into(), created_at: 1 }];
        save(&file, &notes).unwrap();
        assert_eq!(load(&file).unwrap(), notes);
        let _ = fs::remove_dir_all(dir);
    }
}
```

### src-tauri/src/state.rs

Not run — check before use.

```rust
use crate::notes::Note;
use std::{path::PathBuf, sync::Mutex};

pub struct AppState {
    pub notes: Mutex<Vec<Note>>,
    pub file: PathBuf,
}
```

### src-tauri/src/commands.rs

Not run — check before use.

```rust
use crate::{
    error::AppError,
    notes::{self, Note},
    state::AppState,
};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, State};

#[tauri::command]
pub fn list_notes(state: State<'_, AppState>) -> Result<Vec<Note>, AppError> {
    let notes = state.notes.lock().map_err(|_| AppError::Poisoned)?;
    let mut out = notes.clone();
    out.sort_by(|a, b| b.id.cmp(&a.id));
    Ok(out)
}

#[tauri::command]
pub fn add_note(state: State<'_, AppState>, text: String) -> Result<Note, AppError> {
    let text = notes::validate_text(&text)?;
    let mut list = state.notes.lock().map_err(|_| AppError::Poisoned)?;
    let created_at = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    let note = Note { id: notes::next_id(&list), text, created_at };
    list.push(note.clone());
    notes::save(&state.file, &list)?;
    Ok(note)
}

#[tauri::command]
pub fn delete_note(state: State<'_, AppState>, id: u64) -> Result<(), AppError> {
    let mut list = state.notes.lock().map_err(|_| AppError::Poisoned)?;
    let before = list.len();
    list.retain(|n| n.id != id);
    if list.len() == before {
        return Err(AppError::Invalid(format!("Note {id} not found")));
    }
    notes::save(&state.file, &list)?;
    Ok(())
}

#[tauri::command]
pub fn app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}
```

Long-running work (hashing, network, big files): make the command `async`, return `Result`, and don't hold the `Mutex` across an `.await` (use `tokio::sync::Mutex` or copy data out first).

### src-tauri/src/tray.rs

Not run — check before use.

```rust
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager,
};

pub fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Open My Tauri App", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &separator, &quit])?;

    let mut builder = TrayIconBuilder::with_id("main-tray")
        .tooltip("My Tauri App")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => show_main(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(())
}
```

### src-tauri/src/lib.rs

Not run — check before use.

```rust
mod commands;
mod error;
mod notes;
mod state;
#[cfg(desktop)]
mod tray;

use std::sync::Mutex;
use tauri::{Manager, WindowEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    // Single instance must be the first plugin registered.
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            tray::show_main(app);
        }));
    }

    builder
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            #[cfg(desktop)]
            {
                app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
                app.handle().plugin(tauri_plugin_process::init())?;
                tray::create(app.handle())?;
            }

            let file = app.path().app_data_dir()?.join("notes.json");
            let loaded = notes::load(&file).unwrap_or_else(|e| {
                eprintln!("could not load notes, starting empty: {e}");
                Vec::new()
            });
            app.manage(state::AppState { notes: Mutex::new(loaded), file });
            Ok(())
        })
        .on_window_event(|window, event| {
            // Close button hides to tray; "Quit" in the tray menu really exits.
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_notes,
            commands::add_note,
            commands::delete_note,
            commands::app_version
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

## Release workflow

### .github/workflows/release.yml

`tauri-action` builds, signs the updater artifacts and uploads `latest.json` to the release, which the `endpoints` URL above points at.

Not run — check before use.

```yaml
name: release
on:
  push:
    tags: ["v*"]

jobs:
  build:
    permissions:
      contents: write
    strategy:
      fail-fast: false
      matrix:
        include:
          - platform: windows-latest
            args: ""
    runs-on: ${{ matrix.platform }}
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: pnpm
      - uses: dtolnay/rust-toolchain@stable
      - uses: swatinem/rust-cache@v2
        with:
          workspaces: "./src-tauri -> target"
      - run: pnpm install --frozen-lockfile
      - run: pnpm test:run
      - run: cargo test --manifest-path src-tauri/Cargo.toml
      - uses: tauri-apps/tauri-action@v0
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          TAURI_SIGNING_PRIVATE_KEY: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY }}
          TAURI_SIGNING_PRIVATE_KEY_PASSWORD: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY_PASSWORD }}
        with:
          tagName: v__VERSION__
          releaseName: "v__VERSION__"
          releaseBody: "See the changelog."
          releaseDraft: true
          prerelease: false
          args: ${{ matrix.args }}
```

Publish the draft release when you are happy; the updater only sees **published** releases at `/releases/latest/`. Add `macos-latest` (`args: --target universal-apple-darwin`) and `ubuntu-22.04` rows for other platforms ([[macOS and Linux Packaging Basics]]).

## How to extend

1. **New command:** write `#[tauri::command] pub fn x(...) -> Result<T, AppError>` in `commands.rs` → add to `generate_handler![...]` → add a typed wrapper in `src/lib/ipc.ts`. Arguments must be `Deserialize`, return types `Serialize`.
2. **Push events Rust → UI:** `use tauri::Emitter; app.emit("notes-changed", &payload)?;` and in JS `listen<Payload>("notes-changed", cb)` from `@tauri-apps/api/event` (allowed by `core:default`). For streams, use `tauri::ipc::Channel<T>` as a command argument.
3. **Global hotkey:** `pnpm tauri add global-shortcut`, register in `setup`, add `global-shortcut:allow-register` only if JS registers it.
4. **Autostart at login:** `pnpm tauri add autostart` and expose a toggle in settings.
5. **Settings storage:** `pnpm tauri add store` for small key/value settings; SQLite via `tauri-plugin-sql` or `rusqlite` in Rust for real data ([[Local Data Storage and Encryption]]).
6. **Heavy background work:** spawn with `tauri::async_runtime::spawn` and report progress through a `Channel`. See [[IPC and Background Workers]].
7. **More windows:** add to `app.windows` with a new `label`, and give it its **own** capability file with fewer permissions.
8. **Licensing:** call your licence server from Rust, not JS, and cache the result ([[Licence Server and Activation Backend]], [[Licensing and Anti-Piracy]]).

## More building blocks (added 2026-12-01)

Added after the 2026-11-28 build check (which did not cover the Rust core); **none of these were compiled**.

### Progress events from a long-running command

Not run — check before use. Rust emits events; the front end listens. Use this for scans, imports and exports instead of one command that blocks for minutes.

```rust
// src-tauri/src/scan.rs
use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, State};

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanProgress {
    pub done: usize,
    pub total: usize,
}

#[derive(Default)]
pub struct ScanControl(pub Arc<AtomicBool>);

#[tauri::command]
pub async fn scan_folder(
    app: AppHandle,
    control: State<'_, ScanControl>,
    path: String,
) -> Result<usize, crate::error::AppError> {
    control.0.store(false, Ordering::SeqCst);
    let cancel = control.0.clone();
    let files: Vec<_> = std::fs::read_dir(&path)?.filter_map(Result::ok).collect();
    let total = files.len();
    let handle = tauri::async_runtime::spawn_blocking(move || {
        for (i, _entry) in files.iter().enumerate() {
            if cancel.load(Ordering::SeqCst) {
                break;
            }
            // ... hash / read metadata here ...
            if i % 25 == 0 || i + 1 == total {
                let _ = app.emit("scan-progress", ScanProgress { done: i + 1, total });
            }
        }
        total
    });
    Ok(handle.await.map_err(|e| crate::error::AppError::Other(e.to_string()))?)
}

#[tauri::command]
pub fn cancel_scan(control: State<'_, ScanControl>) {
    control.0.store(true, Ordering::SeqCst);
}
```

Register with `.manage(ScanControl::default())` and add both commands to `generate_handler!`. The `AppError::Other` variant and `From<std::io::Error>` must exist in `error.rs` (adapt to the template's error type).

```ts
// front end
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

const unlisten = await listen<{ done: number; total: number }>("scan-progress", (e) => {
  setProgress(e.payload.done / Math.max(1, e.payload.total));
});
try {
  const count = await invoke<number>("scan_folder", { path });
} finally {
  unlisten();
}
```

Throttle emits (every 25 items here); thousands of events per second flood the webview.

### Rust unit test for a command's logic

Not run — check before use. Keep logic in plain functions that take paths and data, so tests need no Tauri runtime.

```rust
// src-tauri/src/notes.rs (test module)
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn save_then_load_round_trips() {
        let dir = std::env::temp_dir().join(format!("notes-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join("notes.json");
        let notes = vec![Note { id: "1".into(), text: "hello".into() }];
        save_to(&file, &notes).unwrap();
        assert_eq!(load_from(&file).unwrap(), notes);
        std::fs::remove_dir_all(&dir).ok();
    }
}
```

Function and type names (`save_to`, `load_from`, `Note`) must match your `notes.rs`; if the template's functions take an `AppHandle`, split out path-based helpers first.

### Useful official plugins and the capability each needs

| Need | Plugin | Capability permission (check generated names) |
|---|---|---|
| Open/save file dialogs | `tauri-plugin-dialog` | `dialog:default` / `dialog:allow-open` |
| Read/write user-chosen files from JS | `tauri-plugin-fs` with scopes | `fs:allow-read-text-file` scoped to `$APPDATA/**` etc. (prefer doing file I/O in Rust) |
| Global hotkey | `tauri-plugin-global-shortcut` | `global-shortcut:allow-register` |
| Launch at login | `tauri-plugin-autostart` | `autostart:allow-enable` |
| Logs to file | `tauri-plugin-log` | `log:default` |
| Deep links (`myapp://`) | `tauri-plugin-deep-link` | `deep-link:default`; register the scheme in config |
| Store small settings | `tauri-plugin-store` | `store:default` |

Install each with `npm run tauri add <name>` (adds the crate, JS package and default permission); then narrow the permission in `capabilities/default.json`. Permission names above are from knowledge and **unverified** for the current plugin versions.

## Checklist
- [ ] `identifier` final (reverse-DNS you own) and never changing
- [ ] Updater `pubkey` set; private key stored only in a password manager + CI secret
- [ ] `bundle.createUpdaterArtifacts: true`; release workflow produces `latest.json`
- [ ] Capabilities list only what the UI needs; no broad `fs`/`shell` permissions
- [ ] CSP set; no remote scripts loaded into the webview
- [ ] Authenticode signing configured (`signCommand`), or you accept SmartScreen warnings for now
- [ ] Tested: close-to-tray, second launch focuses the first window, update from previous version installs
- [ ] `cargo test` and `pnpm test:run` green in CI
- [ ] Walk through [[Desktop App Release Checklist]]

## Build check (2026-11-28)
The front end and JSON files were recreated exactly from this note in a scratch folder on Windows 11. Rust is not installed there, so **nothing under `src-tauri/src`, `Cargo.toml` or `build.rs` was compiled**.

- **Tools:** Node 26.13.1, npm 11.20.0. Packages at the pinned ranges: vite 8.4.0, typescript 6.0.3, vitest 5.1.2, jsdom 31.0.1, @tauri-apps/cli 2.12.6, plugin-updater 2.14.1, plugin-process 2.4.0, plugin-opener 2.7.3. `@tauri-apps/api` `^2.12.5` resolved to 2.13.0. All pinned versions exist on npm.
- **Commands and results:**
  - `npm install` → OK.
  - `tsc -b` (as first written) → **failed**: `vite.config.ts` uses `process` but the config only had `vite/client` types (TS2591).
  - After the fix, `pnpm build` (`tsc -b tsconfig.json tsconfig.node.json && vite build`) → 0 errors, `dist/` built (JS 225 kB, 71 kB gzip). A throwaway file using `process` inside `src/` still failed type-checking, as it should.
  - `vitest run` → 2/2 tests pass (jsdom, `mockIPC`).
  - `tauri.conf.json` → valid against the JSON schema shipped in `@tauri-apps/cli` 2.12.6 (`config.schema.json`, schema id 2.12.7, checked with Ajv). `tauri info` also parsed it (CSP, `frontendDist`, `devUrl`).
  - `capabilities/default.json` → valid against the `Capability` definition in the same schema. That check covers structure only, so the permission names were checked in the plugin docs: `core:default`, `opener:default`, `updater:default` and `process:allow-restart` all exist.
  - `cargo build` / `cargo test` / `tauri build` → **not run** (no Rust). `tauri inspect` also needs `cargo`.
- **Changes and why:**
  - Added `tsconfig.node.json` and `@types/node` `^24.19.4`, removed `vite.config.ts` from `tsconfig.json`, and changed the `build` script to type-check both configs. This is the smallest fix that keeps Node types out of the webview code.
  - Added `*.tsbuildinfo` to `.gitignore`, because `tsc -b` writes these files even with `noEmit`.
- **Still unverified:** all Rust code and `Cargo.toml` crate resolution, `generate_context!` icon paths (the `icons/` folder is not generated), the release workflow, the updater flow and signing, the `pnpm tauri add` / `pnpm create tauri-app` steps.

## Worked example
**Extend this template with a real feature: a rebindable global "quick note" hotkey with saved settings.** Press `Ctrl+Shift+N` anywhere in Windows and the notes window pops up with the text box focused; the user can change the hotkey in a small settings panel, and the choice survives restarts. It's the common tray-utility pattern from C# desktop apps ([[Tray Startup Single Instance and Hotkeys]]) done the Tauri way: the hotkey is registered **in Rust**, so the webview needs no extra permission.

Files touched:

| File | Change |
|---|---|
| `src-tauri/Cargo.toml` | `tauri-plugin-global-shortcut = "2"` (added by `pnpm tauri add global-shortcut`) |
| `src-tauri/src/settings.rs` | new: `Settings`, load/save, hotkey validation + tests |
| `src-tauri/src/state.rs` | add settings to `AppState` |
| `src-tauri/src/hotkey.rs` | new: register/replace the shortcut |
| `src-tauri/src/commands.rs`, `lib.rs` | two commands, plugin + setup wiring |
| `src/lib/ipc.ts`, `src/App.tsx` | wrappers, settings panel, focus on event |

**Step 1 — add the plugin.** `pnpm tauri add global-shortcut`. It adds the crate and the JS package and may add `global-shortcut:default` to the capability; **remove that permission** again — JS never registers shortcuts in this design, so the webview shouldn't be able to.

**Step 2 — settings in Rust (pure, tested).**

Not run — check before use.
```rust
// src-tauri/src/settings.rs
use crate::error::AppError;
use serde::{Deserialize, Serialize};
use std::{fs, io::ErrorKind, path::Path, str::FromStr};
use tauri_plugin_global_shortcut::Shortcut;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub hotkey: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self { hotkey: "CommandOrControl+Shift+N".into() }
    }
}

/// Parses "Ctrl+Shift+N"-style text. Refuses bare keys so typing never triggers it.
pub fn parse_hotkey(text: &str) -> Result<Shortcut, AppError> {
    let t = text.trim();
    if !t.contains('+') {
        return Err(AppError::Invalid("Add a modifier, e.g. Ctrl+Shift+N".into()));
    }
    Shortcut::from_str(t).map_err(|e| AppError::Invalid(format!("Can't read hotkey '{t}': {e}")))
}

pub fn load(path: &Path) -> Settings {
    match fs::read_to_string(path) {
        Ok(s) => serde_json::from_str(&s).unwrap_or_default(),   // corrupt file → defaults
        Err(e) if e.kind() == ErrorKind::NotFound => Settings::default(),
        Err(_) => Settings::default(),
    }
}

pub fn save(path: &Path, settings: &Settings) -> Result<(), AppError> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, serde_json::to_vec_pretty(settings)?)?;
    fs::rename(&tmp, path)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_hotkey_parses() {
        assert!(parse_hotkey(&Settings::default().hotkey).is_ok());
    }

    #[test]
    fn rejects_bare_and_junk_keys() {
        assert!(parse_hotkey("N").is_err());
        assert!(parse_hotkey("Ctrl+Banana").is_err());
    }

    #[test]
    fn missing_fields_use_defaults() {
        let s: Settings = serde_json::from_str("{}").unwrap();
        assert_eq!(s, Settings::default());
    }
}
```

**Step 3 — state and the registration helper.** The plugin is built with **one** handler for every shortcut; the helper swaps which shortcut is registered.

Not run — check before use.
```rust
// src-tauri/src/state.rs (new version)
use crate::{notes::Note, settings::Settings};
use std::{path::PathBuf, sync::Mutex};

pub struct AppState {
    pub notes: Mutex<Vec<Note>>,
    pub file: PathBuf,
    pub settings: Mutex<Settings>,
    pub settings_file: PathBuf,
}

// src-tauri/src/hotkey.rs
use crate::{error::AppError, settings};
use tauri::{AppHandle, Emitter};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

pub fn plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, _shortcut, event| {
            if event.state() == ShortcutState::Pressed {
                crate::tray::show_main(app);
                let _ = app.emit("quick-note", ());   // UI focuses the text box
            }
        })
        .build()
}

/// Registers `new`, then drops `old`. If `new` is taken by another app, `old` stays active.
pub fn replace(app: &AppHandle, old: Option<&str>, new: &str) -> Result<(), AppError> {
    let shortcut = settings::parse_hotkey(new)?;
    let gs = app.global_shortcut();
    gs.register(shortcut)
        .map_err(|e| AppError::Invalid(format!("{new} is already used by another app ({e})")))?;
    if let Some(old) = old.filter(|o| !o.eq_ignore_ascii_case(new)) {
        if let Ok(s) = settings::parse_hotkey(old) {
            let _ = gs.unregister(s);
        }
    }
    Ok(())
}
```

**Step 4 — commands and wiring.**

Not run — check before use.
```rust
// commands.rs: add
use crate::{hotkey, settings::{self, Settings}};

#[tauri::command]
pub fn get_settings(state: State<'_, AppState>) -> Result<Settings, AppError> {
    Ok(state.settings.lock().map_err(|_| AppError::Poisoned)?.clone())
}

#[tauri::command]
pub fn set_hotkey(app: AppHandle, state: State<'_, AppState>, hotkey: String) -> Result<Settings, AppError> {
    let mut s = state.settings.lock().map_err(|_| AppError::Poisoned)?;
    hotkey::replace(&app, Some(&s.hotkey), &hotkey)?;
    s.hotkey = hotkey.trim().to_owned();
    settings::save(&state.settings_file, &s)?;
    Ok(s.clone())
}

// lib.rs: add `mod hotkey; mod settings;`, then inside the #[cfg(desktop)] block in setup:
//     app.handle().plugin(hotkey::plugin())?;
// replace the app.manage(...) line with:
//     let settings_file = app.path().app_config_dir()?.join("settings.json");
//     let loaded_settings = settings::load(&settings_file);
//     #[cfg(desktop)]
//     if let Err(e) = hotkey::replace(app.handle(), None, &loaded_settings.hotkey) {
//         eprintln!("hotkey not registered: {e}");   // app still starts; settings panel shows the problem
//     }
//     app.manage(state::AppState { notes: Mutex::new(loaded), file,
//                                  settings: Mutex::new(loaded_settings), settings_file });
// and add commands::get_settings, commands::set_hotkey to generate_handler![...]
```

**Step 5 — front end.**

Not run — check before use.
```ts
// src/lib/ipc.ts: add to the ipc object
export type Settings = { hotkey: string };
//   getSettings: () => invoke<Settings>("get_settings"),
//   setHotkey: (hotkey: string) => invoke<Settings>("set_hotkey", { hotkey }),
```

Not run — check before use.
```tsx
// src/App.tsx additions
import { listen } from "@tauri-apps/api/event";
import { useRef } from "react";

// inside App():
const inputRef = useRef<HTMLInputElement>(null);
const [hotkey, setHotkey] = useState("");
const [hotkeyMsg, setHotkeyMsg] = useState<string | null>(null);

useEffect(() => {
  ipc.getSettings().then((s) => setHotkey(s.hotkey)).catch(() => {});
  const off = listen("quick-note", () => inputRef.current?.focus());
  return () => { off.then((f) => f()); };
}, []);

async function saveHotkey(e: React.FormEvent) {
  e.preventDefault();
  try {
    const s = await ipc.setHotkey(hotkey);
    setHotkey(s.hotkey);
    setHotkeyMsg(`Saved. Press ${s.hotkey} anywhere to add a note.`);
  } catch (err) {
    setHotkeyMsg(errorMessage(err));   // e.g. "Ctrl+Shift+N is already used by another app"
  }
}

// JSX: give the note <input> ref={inputRef}, and add
// <form onSubmit={saveHotkey}><label>Quick-note hotkey <input value={hotkey}
//   onChange={(e) => setHotkey(e.target.value)} /></label><button>Save</button>{hotkeyMsg && <p role="status">{hotkeyMsg}</p>}</form>
```

**Step 6 — test.** `cargo test --manifest-path src-tauri/Cargo.toml` runs the three settings tests. For the UI, extend `ipc.test.ts` with `mockIPC((cmd, args) => cmd === "set_hotkey" ? { hotkey: (args as { hotkey: string }).hotkey } : ...)`. By hand: run `pnpm tauri dev`, hide the window, press the hotkey from another app; set the hotkey to one another app owns (e.g. a game overlay's) and confirm the error appears and the old hotkey still works.

**Watch for:** `CommandOrControl` maps to Ctrl on Windows; hotkeys don't fire while an elevated app has focus (UIPI) — expected, not a bug; and on Windows the plugin uses `RegisterHotKey` (not a keyboard hook), which anti-cheat tools generally tolerate — still test with the games your users play ([[Anti-Cheat Compatibility Checklist]]). The plugin's exact method names (`with_handler`, `event.state()`, `Shortcut: FromStr`) are from the 2.x docs, **unverified** against the current crate.

## Second worked example: game screenshot organiser

**Situation:** a small tool that watches a game's screenshot folder (Steam, Roblox or any game), sorts new screenshots into per-day folders and shows a gallery. Built on this template.

1. **Rust owns the file system:** a `notify`-crate watcher on the folder chosen with the dialog plugin; files are moved in Rust, never from JS. The chosen folder is stored in app config, not hard-coded.
2. **Scanning existing files:** the progress-event command above, cancellable from the UI.
3. **Thumbnails:** generated in Rust (`image` crate) into `app_cache_dir`, served to the webview via the asset protocol with a narrow scope (only the cache dir), so the CSP stays strict (`img-src 'self' asset: http://asset.localhost`; exact CSP host **unverified** per platform).
4. **Tray:** "Open gallery", "Pause sorting", "Quit"; close-to-tray from the template. Idle CPU ~0% (watcher, not polling).
5. **Settings:** sort pattern (`YYYY/MM-DD`), launch at login (autostart plugin), dark mode follows the OS.
6. **Safety:** moves use rename within the same volume; across volumes copy → verify size/hash → delete. Never delete originals on error. A dry-run mode previews moves.
7. **Tests:** Rust unit tests for the date-folder function (time zones: file times are local, see [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]) and for the cross-volume move; Vitest for the gallery's grouping.
8. **Release:** the tag pipeline variant for Tauri in [[Template - GitHub Actions Release Pipeline for a Windows App]]; Authenticode signing plus the updater key.

## What great looks like
- [ ] `npm run build`, Vitest, `cargo clippy -- -D warnings` and `cargo test` pass in CI on every OS you ship.
- [ ] Capabilities grant only the plugin permissions the app uses, scoped to the paths it needs; app commands restricted where windows differ.
- [ ] Strict CSP in `tauri.conf.json`; no remote content in privileged windows.
- [ ] File-system and system work happens in Rust commands with typed inputs and `Result` errors that the UI shows clearly.
- [ ] Long work runs off the main thread with progress events and cancellation.
- [ ] Installer 3–10 MB, window visible < 1 s, idle CPU ≈ 0%.
- [ ] Updates signed with the updater key **and** binaries Authenticode-signed (macOS notarised if shipped).
- [ ] Polish pass done ([[Premium UI Polish Pass - Checklist per Platform]], desktop section).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Tauri 1 APIs (`allowlist` in config, `@tauri-apps/api/tauri`, `window.__TAURI__` everywhere) | Do not exist in Tauri 2 | Capabilities, `@tauri-apps/api/core` `invoke` |
| Giving the fs plugin broad scopes (`$HOME/**`) to make JS file code work | Any XSS can read the user's files | Do file work in Rust; narrow scopes |
| Blocking work inside a sync `#[tauri::command]` | Freezes the UI | `async` command + `spawn_blocking` for CPU/IO-heavy work |
| `unwrap()` in commands | Panics crash the app | `Result<T, AppError>` |
| Emitting an event per item in tight loops | Webview floods and lags | Throttle emits |
| Loosening the CSP (`unsafe-inline`, remote scripts) to fix a blank screen | XSS exposure | Fix the asset paths; keep CSP strict |
| Treating the updater signature as code signing | SmartScreen still warns | Authenticode-sign too |
| Hard-coding Windows paths (`C:\Users\...`) | Breaks on other machines and OSes | `app.path()` resolvers |

## Pitfalls
| Problem | Fix |
|---|---|
| `command xyz not allowed` / `not allowed by ACL` | Plugin permission missing in `capabilities/default.json`, or the window `label` isn't listed in `windows`. Rebuild after editing (`gen/schemas` regenerates). |
| `invoke` arg is `undefined` in Rust | JS keys must be camelCase of the Rust parameter (`user_id` ↔ `userId`), or add `#[tauri::command(rename_all = "snake_case")]`. |
| Error shows as `{}` in JS | The error type doesn't serialise to a string. Implement `Serialize` like `AppError`. |
| `tauri dev` opens a blank window | Vite port ≠ `build.devUrl`. Keep `strictPort: true` on 1420. |
| White flash / wrong assets in release | `frontendDist` must point at Vite's `dist` (`../dist`). |
| Updater: "signature verification failed" | Public key in config doesn't match the private key used in CI, or `pubkey` contains a file path instead of the key text. |
| Updater finds nothing | Release is still a draft, endpoint URL wrong, or the new version isn't higher semver. |
| `TAURI_SIGNING_PRIVATE_KEY` ignored | It is not read from `.env` files; set it in the shell or CI secrets. |
| Link error `LNK1104` / name clash on Windows | Keep the `_lib` suffix on `[lib] name`. |
| Tray icon missing | `tray-icon` feature not enabled on the `tauri` crate, or no icon (`tauri icon` not run). |
| App can't be closed at all | Close-to-tray needs a working "Quit" menu item calling `app.exit(0)`. |
| `show_menu_on_left_click` not found | Older 2.x used `menu_on_left_click`; update the `tauri` crate (`cargo update -p tauri`). |
| Defender/SmartScreen flags the installer | Expected for new unsigned apps; sign it and see [[Antivirus False Positives]]. |

## FAQ
**Tauri or Electron for my next utility?**
Tauri for small installers (3–10 MB vs 80+ MB), low memory and Rust for system work; Electron if you need Node APIs in-process, identical Chromium on every OS, or a team that only knows JS. See [[Cross-Platform Desktop Frameworks Compared]].

**Do I need to know Rust?**
A little: commands, `Result`, `serde` structs and `Mutex` cover most apps; the template's `notes.rs` is the pattern. Start with [[Rust for App Developers]].

**Does the updater signature replace Windows code signing?**
No. The updater key proves an update came from you; Authenticode (`bundle.windows.signCommand`) is what SmartScreen and antivirus look at. You want both ([[Code Signing and SmartScreen]]).

**Why can JS call my own commands without a permission?**
In Tauri 2, app commands are allowed for every window by default; capabilities gate **plugin** commands. Restrict your own commands with an app manifest in `build.rs` (see the note under `build.rs`) once you have more than one window.

**What if the user doesn't have WebView2?**
Windows 11 ships it; on Windows 10 the NSIS installer can download or embed the bootstrapper (`bundle.windows.webviewInstallMode`). Leave the default (download bootstrapper) unless you ship offline **(unverified default name)**.

**Where does my data go?**
`app.path().app_data_dir()` → `%APPDATA%\<identifier>\` on Windows (the notes file here). Config can go in `app_config_dir()` as in the [[#Worked example]]. Both survive updates; uninstall leaves them unless the NSIS "delete app data" box is ticked.

**Can I hide a "real" licence check in the front end?**
No: the front end is plain JS anyone can read. Do licence checks in Rust and cache the result ([[In-App Licensing Engineering]]).

**NSIS or MSI?**
NSIS for direct downloads (per-user install, no admin, smaller, works with the updater); MSI when a business deploys it with Group Policy or Intune.
**How do I show progress for a long Rust task?**
Emit throttled events from a background thread and `listen` in the front end; add a cancel command (see "Progress events").

**Which plugins need capabilities?**
All plugin commands: add each plugin's permission to `capabilities/default.json`, scoped as tightly as possible.

## Unverified / changes fast
- Exact Rust crate patch versions were not checked (no `cargo` query); `"2"` semver picks the latest 2.x.
- `TrayIconBuilder::show_menu_on_left_click` name (replaced `menu_on_left_click` in a 2.x minor): from knowledge, **unverified** this month.
- App-command permissions via `AppManifest::commands` and the generated permission names: **unverified**.
- The whole Rust core (`cargo build`, `cargo test`, `tauri dev`, `tauri build`, tray, single-instance, updater): never compiled or run.
- `tauri-apps/tauri-action@v0` inputs and `actions/checkout@v7` / `setup-node@v5` tags: from knowledge, **unverified** this month.
- The Rust snippets added on 2026-12-01 (events, `spawn_blocking`, tests) were not compiled; `Emitter` trait import path and plugin permission identifiers should be checked against the current Tauri 2 docs.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — Tauri and other desktop apps to compare tray, settings and update flows with.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — small utilities (some in Tauri/Rust) that use global hotkeys and tray menus.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how desktop apps split UI and a native core, as Tauri does.
- [[Postmortems - Supply Chain and Update Failures]] — why updater keys stay out of the repo.
- https://github.com/tauri-apps/tauri — Tauri source, examples folder and discussions.
- https://github.com/tauri-apps/plugins-workspace — official plugins (global-shortcut, updater, single-instance, store) with examples.
- https://v2.tauri.app/plugin/global-shortcut/ — the plugin used in the worked example.
- https://v2.tauri.app/security/ — security model: capabilities, CSP, isolation pattern.

## Sources
- https://v2.tauri.app/plugin/updater/ — `createUpdaterArtifacts`, `plugins.updater` (`pubkey` content, `endpoints`, `windows.installMode`), `updater:default`, `check()` + `downloadAndInstall()` + `relaunch()`, `tauri signer generate`, `TAURI_SIGNING_PRIVATE_KEY` not read from `.env` (checked 2026-11)
- `npm view` on 2026-11-28 — @tauri-apps/cli 2.12.6, @tauri-apps/api 2.12.5, plugin-updater 2.14.1, plugin-process 2.4.0, plugin-opener 2.7.3
- https://v2.tauri.app/security/capabilities/ — capability file shape (from knowledge, **unverified** this month)
- https://v2.tauri.app/learn/system-tray/ — `TrayIconBuilder`, menu events (from knowledge)
- https://v2.tauri.app/plugin/single-instance/ — register first (from knowledge)
- https://v2.tauri.app/develop/calling-frontend/ - emitting events from Rust (knowledge, not fetched 2026-12).
- https://v2.tauri.app/plugin/ - official plugin list and permissions (knowledge).

## Related
- [[Cross-Platform Desktop Frameworks Compared]] · [[Windows Desktop Stack Picks]] · [[Web and Desktop Frameworks]]
- [[Auto-Update Options]] · [[Code Signing and SmartScreen]] · [[Packaging and Installers]] · [[Antivirus False Positives]]
- [[Tray Utilities and Background Helpers Build Guide]] · [[IPC and Background Workers]] · [[Local Data Storage and Encryption]]
- [[Rust for App Developers]] · [[Testing TypeScript, Python and Rust Code]] · [[Desktop App Release Checklist]]
- [[Template - Vite React SPA]] · [[Template - Electron App]] · [[Secure Coding Quick Checks by Stack]]
- [[Template - Avalonia App]] — the C#/XAML cross-platform option
