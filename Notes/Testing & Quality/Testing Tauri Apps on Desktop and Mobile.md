---
created: 2026-12-01
updated: 2026-12-01
tags: [testing, tauri, rust, typescript, webdriverio, vitest, mobile, android, ios, desktop]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "A layered test plan for Tauri 2 apps on Windows, macOS, Linux, Android and iOS: Rust unit tests for command logic, tauri::test mock runtime for IPC, Vitest with mockIPC for the frontend, capability/permission tests, WebdriverIO end-to-end (embedded WebDriver plugin on all desktop OSes, tauri-driver on Windows/Linux), mobile builds tested with Rust on host plus Maestro/Appium on devices, updater and CI matrix."
use-when: ["adding tests to a Tauri 2 desktop app", "testing Tauri commands and IPC without launching a window", "running end-to-end tests of a Tauri app on macOS, Windows and Linux", "testing a Tauri app built for Android or iOS", "checking Tauri capabilities do not over-grant permissions"]
stack: [tauri, rust, typescript, vitest, webdriverio, maestro, github-actions]
level: intermediate
verified: 2026-12-01
---

# Testing Tauri Apps on Desktop and Mobile

A Tauri 2 app is three programs pretending to be one: a Rust core, a web frontend in the OS webview (WebView2 on Windows, WKWebView on macOS/iOS, WebKitGTK on Linux, Android System WebView), and the IPC bridge plus capability system between them. Each needs its own tests, and the webview differences mean one platform passing proves little about the others. This note gives a test plan from fast Rust tests to device runs, using versions current on 2026-12-01: **Tauri 2.13.0** (crate and `@tauri-apps/api`), **WebdriverIO 10.2.0** with **`@wdio/tauri-service` 1.5.1**, **tauri-driver 2.2.0**.

> [!summary] TL;DR
> - **Most tests are Rust and TypeScript unit tests.** Keep command bodies thin: `#[tauri::command] fn save_note(state, input) -> Result<..>` calls a plain Rust function you test with `cargo test`. Test the frontend with Vitest and `mockIPC` from `@tauri-apps/api/mocks`.
> - **Test IPC wiring once** with Tauri's mock runtime (`tauri::test::mock_builder`, `mock_context`, `noop_assets`, `get_ipc_response`; enable the `test` feature), so command names, argument casing (camelCase in JS ↔ snake_case in Rust) and error serialisation are covered.
> - **Test capabilities as data.** Parse `src-tauri/capabilities/*.json` in a test and fail if a window gets `fs:default` with broad scopes, `shell:allow-execute`, or remote URLs — security regressions are config changes.
> - **E2E:** Tauri's docs (checked 2026-12-01) recommend the **WebdriverIO service**; its embedded provider (`tauri-plugin-wdio-webdriver`) works on **Windows, Linux and macOS**. The classic **tauri-driver** route covers **Windows and Linux only** (macOS has no WKWebView driver; CrabNebula's fork covers macOS with a paid key). Keep E2E to 5-15 critical flows.
> - **Mobile:** test Rust and frontend on the host; run a few device flows on the built APK/IPA with **Maestro** or Appium (webview content via accessibility or WebView debugging). There is no official Tauri mobile WebDriver path documented (as of 2026-12-01).
> - **CI matrix** of `windows-latest`, `macos-latest`, `ubuntu-latest` (+ `xvfb` and WebKitGTK 4.1 packages) for unit + E2E; mobile builds nightly.

## Use this note when

- You are adding tests to a Tauri 2 app (desktop, or desktop + mobile).
- You need to know what can run headless in CI and what needs a real window or device.
- You want end-to-end tests that also run on macOS.
- **Read instead:** generic Rust and TypeScript test tooling in [[Testing TypeScript, Python and Rust Code]]; desktop UI automation across stacks in [[UI Automation for Desktop and Web]]; the Tauri starter template in [[Template - Tauri 2 Desktop App]]; signing and the updater in [[Secure Auto-Update and Supply-Chain Safety]]; mobile app testing in general in [[Testing Mobile Companion Apps]].

## 1. The test pyramid for a Tauri app

| Layer | Tool | Runs where | Speed | Catches |
|---|---|---|---|---|
| Rust domain logic | `cargo test` (+ `proptest`, `insta`) | Any OS, headless | ms | Business rules, parsing, file formats, migrations |
| Rust commands + IPC wiring | `tauri::test` mock runtime | Any OS, headless | ms-s | Command registration, argument names, error shape, state access |
| Frontend units/components | Vitest + Testing Library + `mockIPC` | Node (jsdom/happy-dom) or Vitest browser mode | ms | UI logic, loading/error states, invoke calls |
| Capabilities and config | Rust or TS test over JSON files | Any | ms | Over-broad permissions, CSP regressions, remote domains |
| Frontend in a real browser | Playwright against the Vite dev server with mocked IPC ("browser mode") | Any | s | Layout, routing, keyboard, accessibility |
| Full app E2E | WebdriverIO + `@wdio/tauri-service` | Windows, Linux (Xvfb), macOS | 10s of s | Real webview quirks, real IPC, real file system, windows/menus/tray |
| Mobile device flows | Maestro / Appium on emulator or device | Android emulator (Linux/macOS/Windows), iOS simulator (macOS) | minutes | Mobile webview, permissions, lifecycle, plugins |
| Manual | Smoke checklist per OS | Humans | — | Installers, signing prompts, auto-update, tray behaviour, OS integrations |

## 2. Rust: thin commands, testable functions

Not run — check before use. Tauri 2.13.

```rust
// src-tauri/src/notes.rs
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    pub id: String,
    pub title: String,
    pub body: String,
    pub updated_at_ms: i64,
}

#[derive(Debug, thiserror::Error, Serialize)]
#[serde(tag = "kind", content = "message", rename_all = "camelCase")]
pub enum NoteError {
    #[error("title must not be empty")]
    EmptyTitle,
    #[error("note too large ({0} bytes)")]
    TooLarge(usize),
    #[error("io: {0}")]
    Io(String),
}

pub const MAX_NOTE_BYTES: usize = 1_000_000;

pub fn validate(note: &Note) -> Result<(), NoteError> {
    if note.title.trim().is_empty() {
        return Err(NoteError::EmptyTitle);
    }
    let size = note.title.len() + note.body.len();
    if size > MAX_NOTE_BYTES {
        return Err(NoteError::TooLarge(size));
    }
    Ok(())
}

/// Atomic save: write temp file then rename.
pub fn save_to(dir: &Path, note: &Note) -> Result<PathBuf, NoteError> {
    validate(note)?;
    let path = dir.join(format!("{}.json", note.id));
    let tmp = dir.join(format!("{}.json.tmp", note.id));
    let json = serde_json::to_vec_pretty(note).map_err(|e| NoteError::Io(e.to_string()))?;
    std::fs::write(&tmp, json).map_err(|e| NoteError::Io(e.to_string()))?;
    std::fs::rename(&tmp, &path).map_err(|e| NoteError::Io(e.to_string()))?;
    Ok(path)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn note(title: &str) -> Note {
        Note { id: "n1".into(), title: title.into(), body: "hello".into(), updated_at_ms: 1_764_547_200_000 }
    }

    #[test]
    fn rejects_blank_titles() {
        assert!(matches!(validate(&note("   ")), Err(NoteError::EmptyTitle)));
    }

    #[test]
    fn saves_atomically_and_round_trips() {
        let dir = tempfile::tempdir().unwrap();
        let n = note("Groceries");
        let path = save_to(dir.path(), &n).unwrap();
        let back: Note = serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap();
        assert_eq!(back, n);
        assert!(!dir.path().join("n1.json.tmp").exists());
    }

    #[test]
    fn error_serialises_for_the_frontend() {
        let json = serde_json::to_string(&NoteError::TooLarge(5)).unwrap();
        assert_eq!(json, r#"{"kind":"tooLarge","message":5}"#);
    }
}
```

```rust
// src-tauri/src/commands.rs
use crate::notes::{self, Note, NoteError};
use std::path::PathBuf;
use tauri::State;

pub struct NotesDir(pub PathBuf);

#[tauri::command]
pub fn save_note(dir: State<'_, NotesDir>, note: Note) -> Result<String, NoteError> {
    notes::save_to(&dir.0, &note).map(|p| p.display().to_string())
}
```

The error serialisation test matters: the frontend switches on `kind`, and a renamed variant silently breaks error messages.

## 3. IPC wiring with the mock runtime

Tauri provides a mock runtime behind the `test` feature so you can invoke commands as the webview would, without a real window.

```toml
# src-tauri/Cargo.toml
[dev-dependencies]
tauri = { version = "2.13", features = ["test"] }
tempfile = "3"
```

Not run — check before use. The `InvokeRequest` field list and helper names follow Tauri 2 docs as known; **verify against the `tauri::test` module docs for 2.13**.

```rust
// src-tauri/src/ipc_tests.rs
#[cfg(test)]
mod ipc {
    use crate::commands::{save_note, NotesDir};
    use tauri::ipc::{CallbackFn, InvokeBody};
    use tauri::test::{get_ipc_response, mock_builder, mock_context, noop_assets, INVOKE_KEY};
    use tauri::webview::InvokeRequest;

    fn app_with_dir(dir: std::path::PathBuf) -> tauri::App<tauri::test::MockRuntime> {
        mock_builder()
            .manage(NotesDir(dir))
            .invoke_handler(tauri::generate_handler![save_note])
            .build(mock_context(noop_assets()))
            .expect("build mock app")
    }

    fn invoke(cmd: &str, body: serde_json::Value) -> InvokeRequest {
        InvokeRequest {
            cmd: cmd.into(),
            callback: CallbackFn(0),
            error: CallbackFn(1),
            url: "tauri://localhost".parse().unwrap(),
            body: InvokeBody::Json(body),
            headers: Default::default(),
            invoke_key: INVOKE_KEY.to_string(),
        }
    }

    #[test]
    fn save_note_uses_camel_case_args_and_returns_path() {
        let dir = tempfile::tempdir().unwrap();
        let app = app_with_dir(dir.path().to_path_buf());
        let webview = tauri::WebviewWindowBuilder::new(&app, "main", Default::default()).build().unwrap();

        let res = get_ipc_response(&webview, invoke("save_note", serde_json::json!({
            "note": { "id": "n1", "title": "T", "body": "B", "updatedAtMs": 1 }
        })));

        let path: String = res.expect("command ok").deserialize().unwrap();
        assert!(path.ends_with("n1.json"));
    }

    #[test]
    fn validation_error_reaches_the_frontend_as_tagged_json() {
        let dir = tempfile::tempdir().unwrap();
        let app = app_with_dir(dir.path().to_path_buf());
        let webview = tauri::WebviewWindowBuilder::new(&app, "main", Default::default()).build().unwrap();

        let err = get_ipc_response(&webview, invoke("save_note", serde_json::json!({
            "note": { "id": "n1", "title": " ", "body": "", "updatedAtMs": 1 }
        }))).unwrap_err();

        assert_eq!(err, serde_json::json!({ "kind": "emptyTitle" }));
    }
}
```

The mock runtime does **not** enforce capabilities the same way a real app does (**unverified** for 2.13); test capabilities separately (§5).

## 4. Frontend: Vitest with `mockIPC`

`@tauri-apps/api/mocks` replaces the IPC bridge in tests. Not run — check before use. Vitest 5.1.2, `@tauri-apps/api` 2.13.0, jsdom.

```typescript
// src/notes/api.ts
import { invoke } from "@tauri-apps/api/core";

export type Note = { id: string; title: string; body: string; updatedAtMs: number };
export type NoteError = { kind: "emptyTitle" } | { kind: "tooLarge"; message: number } | { kind: "io"; message: string };

export async function saveNote(note: Note): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  try {
    const path = await invoke<string>("save_note", { note });
    return { ok: true, path };
  } catch (e) {
    const err = e as NoteError;
    switch (err.kind) {
      case "emptyTitle": return { ok: false, error: "Give your note a title." };
      case "tooLarge": return { ok: false, error: "This note is too large to save." };
      default: return { ok: false, error: "Couldn't save. Check disk space and try again." };
    }
  }
}
```

```typescript
// src/notes/api.test.ts
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { randomFillSync } from "node:crypto";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { saveNote } from "./api";

beforeAll(() => {
  // The IPC layer uses crypto.getRandomValues; make sure jsdom has it.
  Object.defineProperty(window, "crypto", {
    value: { getRandomValues: (buf: Uint8Array) => randomFillSync(buf) },
    configurable: true,
  });
});
afterEach(() => clearMocks());

const note = { id: "n1", title: "T", body: "B", updatedAtMs: 1 };

describe("saveNote", () => {
  it("passes the note under the 'note' key and returns the path", async () => {
    const calls: Array<{ cmd: string; args: unknown }> = [];
    mockIPC((cmd, args) => {
      calls.push({ cmd, args });
      if (cmd === "save_note") return "C:/notes/n1.json";
    });
    await expect(saveNote(note)).resolves.toEqual({ ok: true, path: "C:/notes/n1.json" });
    expect(calls).toEqual([{ cmd: "save_note", args: { note } }]);
  });

  it("maps typed errors to friendly messages", async () => {
    mockIPC(() => { throw { kind: "emptyTitle" }; });
    await expect(saveNote({ ...note, title: "" })).resolves.toEqual({ ok: false, error: "Give your note a title." });
  });

  it("falls back for unknown errors", async () => {
    mockIPC(() => { throw { kind: "io", message: "EACCES" }; });
    const r = await saveNote(note);
    expect(r).toEqual({ ok: false, error: "Couldn't save. Check disk space and try again." });
  });
});
```

Other mocks in the same module: `mockWindows("main", "settings")` for code that calls `getCurrentWindow()`, and event mocking (`mockIPC(handler, { shouldMockEvents: true })` in newer 2.x versions; **unverified** option name). Keep a shared contract: the Rust test in §2 asserts the JSON error shape and the TS test uses the same shape, so a change on one side fails a test on the other (see "fake the port, not the SDK" in [[Test Doubles Mocking and OS Seams]]).

### Browser mode

Run the frontend in Chrome via the Vite dev server with `mockIPC` installed at startup when `import.meta.env.VITE_BROWSER_MODE === "1"`. Then Playwright tests layout, routing and accessibility quickly on every OS — but in Chromium, not the real webview. Tauri's WebDriver page (2026-12-01) lists this "browser mode" as a supported option.

## 5. Capabilities and CSP as tests

Tauri 2's security model is the capability files in `src-tauri/capabilities/`. A one-line change can grant the frontend full file-system or shell access. Test them.

Not run — check before use.

```typescript
// tests/capabilities.test.ts
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Capability = {
  identifier: string;
  windows?: string[];
  remote?: { urls: string[] };
  permissions: Array<string | { identifier: string; allow?: unknown[]; deny?: unknown[] }>;
};

const dir = join(__dirname, "..", "src-tauri", "capabilities");
const caps: Capability[] = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));

const ids = (c: Capability) => c.permissions.map((p) => (typeof p === "string" ? p : p.identifier));

const FORBIDDEN = [
  "shell:allow-execute",          // arbitrary process execution from JS
  "shell:allow-spawn",
  "fs:allow-write-all",           // write anywhere (name pattern; verify for your plugin version)
  "fs:allow-read-all",
];

describe("capabilities", () => {
  it("never grants forbidden permissions", () => {
    for (const c of caps) for (const id of ids(c)) expect(FORBIDDEN, `${c.identifier}: ${id}`).not.toContain(id);
  });

  it("does not expose IPC to remote origins", () => {
    for (const c of caps) expect(c.remote?.urls ?? [], c.identifier).toEqual([]);
  });

  it("scopes fs permissions to app data only", () => {
    for (const c of caps)
      for (const p of c.permissions)
        if (typeof p !== "string" && p.identifier.startsWith("fs:"))
          for (const rule of (p.allow ?? []) as Array<{ path: string }>)
            expect(rule.path, `${c.identifier}`).toMatch(/^\$APP(DATA|LOCALDATA|CONFIG)\//);
  });

  it("only the main window gets the updater", () => {
    const withUpdater = caps.filter((c) => ids(c).some((i) => i.startsWith("updater:")));
    for (const c of withUpdater) expect(c.windows).toEqual(["main"]);
  });
});
```

Add a CSP check: parse `tauri.conf.json` → `app.security.csp` and fail if it contains `'unsafe-eval'`, `*` sources, or `http:`. Security guidance for Tauri apps is in [[Secure Auto-Update and Supply-Chain Safety]] and [[Security Code Review Checklist - Apps That Hold Secrets]].

## 6. End-to-end with WebdriverIO

Two routes (Tauri docs, checked 2026-12-01):

| Route | Desktop OSes | How it works | Notes |
|---|---|---|---|
| **WebdriverIO service, embedded provider** (recommended) | Windows, Linux, macOS | `@wdio/tauri-service` 1.5.1 + Rust plugin `tauri-plugin-wdio-webdriver` 1.5.1 runs a WebDriver server inside a test build of your app; `tauri-plugin-wdio` adds `browser.tauri.execute()`, command mocking and log capture | Only add the plugins in test builds (Cargo feature) |
| **tauri-driver** (2.2.0) | Windows, Linux | Proxy to `msedgedriver` (WebView2) or `WebKitWebDriver` (WebKitGTK) | macOS unsupported (no WKWebView driver); CrabNebula's fork supports macOS with a paid API key |

Gate the plugins behind a feature so release builds never contain a WebDriver server:

```toml
# src-tauri/Cargo.toml
[features]
e2e = ["dep:tauri-plugin-wdio-webdriver", "dep:tauri-plugin-wdio"]

[dependencies]
tauri-plugin-wdio-webdriver = { version = "1.5", optional = true }
tauri-plugin-wdio = { version = "1.5", optional = true }
```

```rust
// src-tauri/src/lib.rs (excerpt) — not run, plugin init names unverified
pub fn run() {
    let mut builder = tauri::Builder::default();
    #[cfg(feature = "e2e")]
    {
        builder = builder
            .plugin(tauri_plugin_wdio_webdriver::init())
            .plugin(tauri_plugin_wdio::init());
    }
    builder
        .manage(commands::NotesDir(default_notes_dir()))
        .invoke_handler(tauri::generate_handler![commands::save_note])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

A spec (not run — check before use; service option names **unverified**, read the `@wdio/tauri-service` README):

```typescript
// e2e/specs/notes.e2e.ts
import { browser, $, expect } from "@wdio/globals";

describe("notes", () => {
  it("creates a note and shows it in the list after restart", async () => {
    await $("button=New note").click();
    await $("input[aria-label='Title']").setValue("Groceries");
    await $("textarea[aria-label='Body']").setValue("Milk, eggs");
    await browser.keys(["Control", "s"]);
    await expect($("[role='status']")).toHaveText("Saved");

    await browser.reloadSession();                 // restarts the app with the same data dir
    await expect($("li=Groceries")).toBeDisplayed();
  });

  it("shows a friendly error for an empty title", async () => {
    await $("button=New note").click();
    await browser.keys(["Control", "s"]);
    await expect($("[role='alert']")).toHaveText("Give your note a title.");
  });
});
```

```typescript
// e2e/wdio.conf.ts (shape)
export const config = {
  runner: "local",
  specs: ["./specs/**/*.e2e.ts"],
  maxInstances: 1,
  services: [["@wdio/tauri-service", { /* appBinaryPath / provider options: see README */ }]],
  capabilities: [{ browserName: "tauri" /* tauri:options with the built app path */ }],
  framework: "mocha",
  reporters: ["spec", ["junit", { outputDir: "./e2e/results" }]],
  mochaOpts: { timeout: 60_000 },
};
```

E2E rules:

- Build the app once per job (`npm run tauri build -- --debug --features e2e` or the service's build hook) and point tests at the binary.
- Give each run a fresh app-data directory (env var read by the app in `e2e` builds) so tests are independent.
- Prefer accessible selectors (labels, roles, text); they double as an accessibility check.
- Keep native dialogs (file pickers) out of E2E: in `e2e` builds, inject a fake dialog through a command or the plugin's command mocking.

## 7. Mobile (Android and iOS)

Tauri 2 builds Android (`tauri android build`) and iOS (`tauri ios build`) apps where the frontend runs in the system webview and Rust runs as a native library.

| What | How to test | Notes |
|---|---|---|
| Rust core | `cargo test` on the host | Same code; add tests for mobile-specific paths (app-data dirs, no filesystem beyond sandbox) |
| Frontend | Vitest + `mockIPC`, viewport and touch tests in Playwright (mobile emulation) | Emulation ≠ Android WebView/WKWebView |
| Mobile plugins (Kotlin/Swift) | Native unit tests (JUnit/XCTest) in the plugin's Android/iOS projects | Plugins bridge to OS APIs (camera, biometrics, notifications) |
| Device flows | **Maestro** flows on the built APK/IPA; Appium (UiAutomator2/XCUITest, switch to WEBVIEW context when WebView debugging is enabled) | Enable WebView debugging only in debug/test builds |
| Permissions and lifecycle | Maestro: grant/deny permissions, background/foreground, kill and restart | Android permission prompts are native UI, not webview |

Maestro flow example (not run — check before use):

```yaml
# .maestro/notes-create.yaml
appId: com.example.notes
---
- launchApp:
    clearState: true
- tapOn: "New note"
- tapOn:
    id: "title"            # web element ids/labels are exposed via accessibility in many WebViews; verify on device
- inputText: "Groceries"
- tapOn: "Save"
- assertVisible: "Saved"
- stopApp
- launchApp
- assertVisible: "Groceries"
```

Webview content visibility to Maestro/UiAutomator depends on the WebView's accessibility tree; give important elements visible text or `aria-label`s. If a flow can't see an element, fall back to Appium with the WEBVIEW context (requires `WebView.setWebContentsDebuggingEnabled(true)` in debug builds; Tauri's Android project setting for this is **unverified**).

Mobile-specific checks worth automating: app resumes with unsaved text preserved; deep links open the right note; offline save then sync; back button behaviour on Android; safe-area insets (notches) in screenshots (see [[Visual Regression Testing Across Web, Desktop and Games]]).

## 8. CI matrix

Not run — check before use. Package names for Ubuntu (WebKitGTK 4.1) as in Tauri's prerequisites; action versions **unverified**.

```yaml
name: test
on: [pull_request]

jobs:
  unit:
    strategy:
      matrix: { os: [ubuntu-latest, windows-latest, macos-latest] }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with: { node-version: 24 }
      - uses: dtolnay/rust-toolchain@stable
      - if: runner.os == 'Linux'
        run: |
          sudo apt-get update
          sudo apt-get install -y libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev
      - run: npm ci
      - run: npx vitest run
      - run: cargo test --manifest-path src-tauri/Cargo.toml --all-features

  e2e:
    needs: unit
    strategy:
      matrix: { os: [ubuntu-latest, windows-latest, macos-latest] }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with: { node-version: 24 }
      - uses: dtolnay/rust-toolchain@stable
      - if: runner.os == 'Linux'
        run: |
          sudo apt-get update
          sudo apt-get install -y libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev xvfb
      - run: npm ci
      - run: npm run tauri build -- --debug --no-bundle --features e2e
      - name: E2E (Linux needs a display)
        if: runner.os == 'Linux'
        run: xvfb-run -a npx wdio run e2e/wdio.conf.ts
      - name: E2E
        if: runner.os != 'Linux'
        run: npx wdio run e2e/wdio.conf.ts
      - if: always()
        uses: actions/upload-artifact@v5
        with: { name: e2e-${{ matrix.os }}, path: e2e/results }
```

Nightly: Android build + Maestro on an emulator (Linux runner with KVM), iOS simulator build + Maestro on macOS (Maestro iOS support and Windows host support **unverified**; see [[Testing Mobile Companion Apps]]).

## 9. Updater and installers

- **Updater:** unit-test the version comparison and "should prompt" logic; in a staging channel, serve a `latest.json` from a test server with a higher version and a signed artefact, and verify the app downloads, verifies the signature and installs. A wrong-signature artefact must be refused — test that too. Details of signing in [[Secure Auto-Update and Supply-Chain Safety]].
- **Installers:** manual checklist per OS (MSI/NSIS on Windows, DMG on macOS, AppImage/deb/rpm on Linux): install, first launch, upgrade over the previous version keeping data, uninstall leaves (or removes, per your policy) app data. Automate one clean-VM install on Windows if you sell the app ([[Desktop App Release Checklist]]).

## What great looks like

- [ ] Commands are thin; domain logic has `cargo test` coverage including error serialisation.
- [ ] One mock-runtime test per command checks name, argument casing and error shape.
- [ ] Frontend tests use `mockIPC` and share error-shape fixtures with Rust tests.
- [ ] Capability and CSP tests fail on over-broad permissions, remote IPC and unsafe CSP.
- [ ] 5-15 E2E flows run on Windows, Linux (Xvfb) and macOS; WebDriver plugins only in `e2e` builds.
- [ ] Mobile: Rust and frontend tests on host; a few Maestro flows on emulator/device nightly; WebView debugging only in debug builds.
- [ ] Updater signature rejection is tested; installers have a manual checklist.
- [ ] CI uploads E2E logs/screenshots on failure.

## Worked example A: a cross-platform clipboard and snippet manager (desktop)

**Situation:** A Tauri 2 tray app stores text snippets, has a global hotkey to open a quick picker, and syncs snippets to a folder the user chooses. Bugs from beta: on Linux the picker opened blank; on macOS, saving failed silently for folders with non-ASCII names; a pull request once added `fs:allow-write-all` "to fix" a permission error.

1. **Rust:** snippet search ranking and file naming are plain functions with `proptest` cases including Unicode names (NFC vs NFD on macOS). The non-ASCII bug reproduced in a unit test: filenames were built from the title with byte slicing that split a multi-byte character. Fixed with char-boundary-safe truncation.
2. **Mock runtime:** each of the 9 commands has one IPC test; the `save_snippet` error shape is asserted.
3. **Frontend:** Vitest tests for the picker's keyboard navigation and empty state, with `mockIPC` returning fixtures.
4. **Capabilities test** (§5) is added; the earlier `fs:allow-write-all` would have failed it. The user-chosen sync folder is handled by the dialog plugin + a scoped permission added at runtime, not a global grant.
5. **E2E:** 6 WebdriverIO flows (create, search, edit, delete, sync to temp folder, restart persistence) on all three OSes. The Linux "blank picker" reproduced only under Xvfb with WebKitGTK: the picker window was created hidden and shown before its content loaded. Fix: show on the frontend's `ready` event. The E2E test asserts the picker's first item is visible within 2 s of the hotkey command (global hotkeys themselves are not E2E-tested; the test calls the same command the hotkey triggers).
6. **Manual checklist:** global hotkey on each OS, tray icon menu, autostart, upgrade from the previous release.

## Worked example B: a field-inspection app on Android and iOS (Tauri mobile)

**Situation:** A small company ships a Tauri 2 app for inspectors: offline forms, photos, GPS tags, sync when online. Built for Android tablets and iPads from one codebase, plus a Windows desktop build for office staff.

1. **Rust core:** form validation, offline outbox (SQLite via `rusqlite`), sync conflict rules. Tests with an in-memory SQLite and a fake clock; property tests for the outbox ("every saved form is eventually sent exactly once despite random failures"). See [[Fault Injection and Resilience Testing]].
2. **Frontend:** Vitest for form logic and the "pending uploads" badge with `mockIPC` simulating offline (`invoke("sync_now")` rejects with `{ kind: "offline" }`).
3. **Plugins:** camera and geolocation come from Tauri plugins; tests mock them at the IPC level in the frontend and test the Rust-side metadata handling (EXIF stripping before upload — see [[Metadata Stripping and Privacy Scrubber Build Guide]]).
4. **Device flows (nightly):** Maestro on an Android emulator: fill a form, attach a photo (emulator camera), toggle airplane mode, save, restore network, assert "Synced". On iPad simulator: the same flow without camera (photo from library fixture). Location permission denied path: the form saves without GPS and shows a notice.
5. **Desktop:** the same WebdriverIO suite runs against the Windows build for the office features.
6. **Evidence:** the PR template asks for the Maestro run's screenshots and the `cargo test`/Vitest summaries; agents attach them.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Testing everything through E2E | Slow, flaky, platform-specific | Rust and Vitest first; E2E for a few flows |
| `invoke("save_note", { note_id })` with snake_case keys | Tauri converts camelCase JS args to snake_case Rust params; snake_case in JS usually fails | camelCase in JS, assert in an IPC test |
| Adding broad `fs`/`shell` permissions to fix an error | Opens the app to XSS-to-RCE | Scoped permissions + capability tests |
| Shipping the WebDriver plugin in release builds | Remote-controllable app | Cargo feature `e2e` only |
| Assuming tauri-driver works on macOS | No WKWebView driver | WebdriverIO embedded provider (or CrabNebula's paid fork) |
| Running Linux E2E without a display | Webview fails to start | `xvfb-run -a` |
| Using Playwright browser tests as proof the app works | Chromium ≠ WebKitGTK/WKWebView/WebView2 | Real-webview E2E on each OS |
| Mobile tests only in desktop browser emulation | Misses WebView, permissions, lifecycle | Maestro/Appium on emulator/device |

## FAQ

**Can Playwright drive the real Tauri window?** On Windows, WebView2 exposes CDP when started with a remote-debugging port, so Playwright `connectOverCDP` can work for the Windows build (see [[UI Automation for Desktop and Web]]). It doesn't help on macOS/Linux webviews. WebdriverIO is the cross-platform route.

**Should I mock IPC in E2E tests?** Mostly no: E2E exists to test the real bridge. Mock only OS-level things you cannot automate (native file dialogs, payment sheets), via the WebdriverIO plugin's command mocking or test-only commands.

**How do I test the system tray and global shortcuts?** Unit-test the handlers they call; keep a manual checklist for the OS integration. Some menu items can be triggered through test-only commands in `e2e` builds.

**What about Tauri v1 apps?** v1 used different IPC internals and allowlist config; the mocks module exists there too, but upgrade to v2 for current tooling.

## Pitfalls

- **WebKitGTK version drift** on Linux distros changes rendering and behaviour; test on the oldest distro you support.
- **WebView2 runtime version** on Windows updates with Edge; a flaky failure that appears one week may be a runtime change — log the version (`navigator.userAgent`) in E2E output.
- **App-data directories** differ per OS and per identifier; E2E must isolate them or tests contaminate each other and the developer's real data.
- **Single-instance plugin** blocks a second app instance; E2E sessions must close the previous instance cleanly.
- **Long first build** in CI (Rust compile); cache `~/.cargo` and `src-tauri/target` keyed on `Cargo.lock`.

## Unverified / changes fast

- `tauri::test` `InvokeRequest` field list and helper signatures in 2.13; whether the mock runtime enforces capabilities.
- `@wdio/tauri-service` configuration option names and plugin init function names; `mockIPC` `shouldMockEvents` option.
- Maestro's ability to see webview elements in Tauri apps on each OS version; Tauri Android WebView debugging setting.
- Permission identifier names (`fs:allow-write-all`, etc.) for current plugin versions.
- All code in this note was not run.
- Versions seen 2026-12-01: `tauri` crate 2.13.0, `@tauri-apps/api` 2.13.0, `@tauri-apps/cli` 2.13.0, tauri-driver 2.2.0, `tauri-plugin-wdio` / `tauri-plugin-wdio-webdriver` 1.5.1, `@wdio/tauri-service` 1.5.1, WebdriverIO 10.2.0, `@crabnebula/tauri-driver` 2.0.9, Vitest 5.1.2.

## Real-world references

- Tauri's own examples and the WebdriverIO `desktop-mobile` repository (source of the Tauri plugins) show complete setups.
- Template: [[Template - Tauri 2 Desktop App]]; errors: [[Errors and Fixes - TypeScript, Node and Web Builds]], [[Errors and Fixes - Git, CI and Windows Packaging]].
- Desktop repos to study: [[Reference Repos - Windows Desktop Apps]]; mobile: [[Reference Repos - Mobile Apps]].

## Sources

- Tauri docs "WebDriver" testing page (WebdriverIO service recommended; embedded provider on Windows/Linux/macOS; tauri-driver Windows/Linux only; CrabNebula fork; browser mode; command mocking), checked 2026-12-01: https://v2.tauri.app/develop/tests/webdriver/
- crates.io: `tauri` 2.13.0, `tauri-driver` 2.2.0, `tauri-plugin-wdio` 1.5.1 and `tauri-plugin-wdio-webdriver` 1.5.1 (repo webdriverio/desktop-mobile), checked 2026-12-01.
- npm: `@tauri-apps/api` 2.13.0, `@wdio/tauri-service` 1.5.1, `@wdio/cli` 10.2.0, `@crabnebula/tauri-driver` 2.0.9, `vitest` 5.1.2, checked 2026-12-01.
- Tauri docs "Mock Tauri APIs" (`mockIPC`, `mockWindows`, `clearMocks`) and `tauri::test` module docs, as known; not re-fetched: https://v2.tauri.app/develop/tests/mocking/

## Related

- [[Testing TypeScript, Python and Rust Code]] · [[UI Automation for Desktop and Web]] · [[Template - Tauri 2 Desktop App]]
- [[Testing Mobile Companion Apps]] · [[Mobile Testing in Depth]] · [[Fault Injection and Resilience Testing]]
- [[Visual Regression Testing Across Web, Desktop and Games]] · [[Secure Auto-Update and Supply-Chain Safety]] · [[Test Doubles Mocking and OS Seams]]
- [[Testing & Quality MOC]]
