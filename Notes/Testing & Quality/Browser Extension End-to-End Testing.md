---
created: 2026-11-28
updated: 2026-12-01
tags: [software, testing, e2e, playwright, browser-extension, mv3, firefox]
source: claude-chat
cssclasses: [sec-testing]
type: walkthrough
summary: "Test a Manifest V3 browser extension end to end: Playwright persistent contexts with the unpacked build in bundled Chromium, extension ID from the service worker, popup/options/side-panel pages, content scripts on routed fixture pages, service-worker state and restarts, plus Vitest unit tests with a fake chrome API and Firefox checks via web-ext and WebdriverIO."
use-when: ["adding automated tests to a Chrome/Edge/Firefox MV3 extension", "testing a popup, options page or content script in a real browser", "checking extension state survives the service worker being killed", "running extension tests headless in GitHub Actions", "testing the Firefox build of an extension"]
stack: [typescript, playwright, chromium, vitest, web-ext, firefox, webdriverio, github-actions]
level: intermediate
verified: 2026-11-28
---

# Browser Extension End-to-End Testing

> [!summary] TL;DR
> - Playwright loads extensions **only in Chromium with a persistent context**: `chromium.launchPersistentContext('', { channel: 'chromium', args: ['--disable-extensions-except=…', '--load-extension=…'] })`. Branded **Chrome and Edge removed the side-loading flags**, so use Playwright's bundled Chromium. The `chromium` channel also lets it run **headless**.
> - Get the **extension ID** from the MV3 service worker URL (`context.serviceWorkers()` or `waitForEvent('serviceworker')`), then open `chrome-extension://<id>/popup.html` and `options.html` as normal pages.
> - Drive the background with **`serviceWorker.evaluate(...)`** (read `chrome.storage`, fire handlers). MV3 workers suspend after ~30 s idle; in-flight `evaluate` calls then throw "Service worker restarted". Test that your state survives it.
> - Test content scripts on **fixture pages served via `context.route`** on a fake domain that matches your `matches` pattern; never on real third-party sites in CI.
> - Most logic goes in **Vitest unit tests** with a fake `chrome`/`browser` API. Firefox: `web-ext lint` in CI and a small WebdriverIO + geckodriver suite (Playwright can't load Firefox extensions).

## Use this note when

- You have a browser extension (Chrome, Edge, Brave, Firefox) and want tests beyond clicking around by hand.
- Your popup, options page, content script or background worker broke after a refactor or a browser update.
- **Read instead:** building the extension → [[Browser Extensions Build Guide]]; autofill risks for form-filling extensions → [[Browser Extension Autofill and Pitfalls]]; general Playwright config, traces, CI sharding → [[End-to-End Web Testing with Playwright]]; TypeScript unit testing basics → [[Testing TypeScript, Python and Rust Code]]; extension architecture inside your own app → [[Plugin and Extension Architectures]].

## What to test where

| Part | Test level | Tool |
|---|---|---|
| URL matching, parsing, message schemas, storage migrations, badge text maths | Unit | Vitest (no browser) |
| Background handlers (`onMessage`, `onInstalled`, alarms, context menus) | Unit with fake `chrome` + 1–2 E2E | Vitest + fake browser; Playwright `serviceWorker.evaluate` |
| Popup UI (React/Svelte/vanilla) | Component + E2E | Vitest + Testing Library; Playwright on `popup.html` |
| Options page save/load | E2E | Playwright on `options.html` + read storage |
| Content script injects and modifies a page | E2E | Playwright on a routed fixture page |
| Popup ↔ background ↔ content messaging | E2E | Playwright |
| State after the service worker is killed | E2E | Playwright + forced restart |
| Native messaging to your C# desktop app | Unit on both sides + contract test | Vitest, xUnit; fake host in E2E |
| Firefox-only manifest/event-page differences | Lint + small E2E | `web-ext lint`, WebdriverIO |
| Store listing, install prompt wording, permissions warning | Manual | Load unpacked, read the prompt |

Aim for 5–10 Playwright tests. Each one launches a whole browser profile, so they cost 2–5 s apiece.

## Unit tests with a fake `chrome` API

Keep `chrome.*` calls in thin wrappers or pass the API in, so logic can run in Vitest. If you use **WXT**, it ships a fake browser for tests (`fakeBrowser` from `wxt/testing`, built on `@webext-core/fake-browser`; **unverified** current import path). Otherwise a hand-written fake for the few APIs you use is fine.

Not run — check before use.
```ts
// src/background/counter.ts
export interface Store {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

export async function recordVisit(store: Store, url: string): Promise<number> {
  const host = new URL(url).hostname;
  const { visits = {} } = (await store.get("visits")) as { visits?: Record<string, number> };
  visits[host] = (visits[host] ?? 0) + 1;
  await store.set({ visits });
  return visits[host];
}
```

Not run — check before use.
```ts
// src/background/counter.test.ts
import { describe, expect, it } from "vitest";
import { recordVisit, type Store } from "./counter";

function memoryStore(): Store {
  const data: Record<string, unknown> = {};
  return {
    async get(key) { return key in data ? { [key]: structuredClone(data[key]) } : {}; },
    async set(items) { Object.assign(data, structuredClone(items)); },
  };
}

describe("recordVisit", () => {
  it("counts per hostname and persists", async () => {
    const store = memoryStore();
    await recordVisit(store, "https://www.example.com/a");
    expect(await recordVisit(store, "https://www.example.com/b?x=1")).toBe(2);
    expect(await recordVisit(store, "https://other.example/")).toBe(1);
  });

  it("rejects non-URLs instead of storing junk", async () => {
    await expect(recordVisit(memoryStore(), "not a url")).rejects.toThrow();
  });
});
```

In the real worker, pass `chrome.storage.local` (it already matches that shape in MV3 because the methods return promises).

## Playwright setup

### Build first, test the build

Always test the **built** `dist/` folder (what you'd zip and upload), not the source. Add a test build flag for hooks you only want in tests.

Not run — check before use.
```json
// package.json (fragment)
{
  "scripts": {
    "build": "vite build",
    "build:e2e": "vite build --mode e2e",
    "test": "vitest run",
    "test:e2e": "npm run build:e2e && playwright test"
  },
  "devDependencies": {
    "@playwright/test": "^1.65.0",
    "vitest": "^4.0.0",
    "web-ext": "^10.2.0",
    "@types/chrome": "^0.1.0"
  }
}
```

### Fixtures

This follows the official Playwright pattern, extended with a `background` fixture and a helper to open extension pages.

Not run — check before use.
```ts
// e2e/fixtures.ts
import { test as base, chromium, type BrowserContext, type Page, type Worker } from "@playwright/test";
import path from "node:path";

const EXT_PATH = path.resolve(__dirname, "../dist");

type Fixtures = {
  context: BrowserContext;
  background: Worker;
  extensionId: string;
  openExtPage: (file: string) => Promise<Page>;
};

export const test = base.extend<Fixtures>({
  // A fresh profile per test: '' = temporary user data dir
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext("", {
      channel: "chromium",                 // bundled Chromium; allows headless with extensions
      args: [
        `--disable-extensions-except=${EXT_PATH}`,
        `--load-extension=${EXT_PATH}`,
      ],
    });
    await use(context);
    await context.close();
  },

  background: async ({ context }, use) => {
    let [sw] = context.serviceWorkers();
    if (!sw) sw = await context.waitForEvent("serviceworker");
    await use(sw);
  },

  extensionId: async ({ background }, use) => {
    // chrome-extension://<id>/background.js
    await use(new URL(background.url()).host);
  },

  openExtPage: async ({ context, extensionId }, use) => {
    await use(async (file: string) => {
      const page = await context.newPage();
      await page.goto(`chrome-extension://${extensionId}/${file}`);
      return page;
    });
  },
});

export const expect = test.expect;
```

Not run — check before use.
```ts
// playwright.config.ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,            // each test has its own profile, so parallel is safe
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["html", { open: "never" }], ["github"]] : "list",
  use: { trace: "on-first-retry", screenshot: "only-on-failure" },
  // no "projects" with devices: extensions only work in Chromium here
});
```

## Tests

### Popup

Not run — check before use.
```ts
// e2e/popup.spec.ts
import { test, expect } from "./fixtures";

test("popup shows the tab count and updates the badge", async ({ context, openExtPage, background }) => {
  await context.newPage().then((p) => p.goto("about:blank"));
  await context.newPage().then((p) => p.goto("about:blank"));

  const popup = await openExtPage("popup.html");
  // the popup page itself is also a tab when opened this way: 3 tabs total
  await expect(popup.getByRole("heading", { name: /3 tabs open/i })).toBeVisible();

  const badge = await background.evaluate(() => chrome.action.getBadgeText({}));
  expect(badge).toBe("3");
});

test("close duplicates button removes duplicate tabs", async ({ context, openExtPage }) => {
  for (let i = 0; i < 3; i++) await (await context.newPage()).goto("https://docs.fixture.test/page");
  await context.route("https://docs.fixture.test/**", (r) => r.fulfill({ body: "<h1>Docs</h1>", contentType: "text/html" }));

  const popup = await openExtPage("popup.html");
  await popup.getByRole("button", { name: "Close duplicates" }).click();

  await expect.poll(() => context.pages().filter((p) => p.url().includes("fixture.test")).length).toBe(1);
});
```

**Popup gotcha:** opened as a tab, `popup.html` is the active tab, so code like `chrome.tabs.query({ active: true, currentWindow: true })` returns the popup instead of the page the user was on. Fixes: in the e2e build, accept a `?targetTab=<id>` query parameter; or move "act on current tab" logic into the background and test it via `background.evaluate`. `chrome.action.openPopup()` can open the real popup from the worker in newer Chrome versions, but whether Playwright exposes that popup as a `Page` is **unverified**; don't depend on it.

### Options page and storage

Not run — check before use.
```ts
// e2e/options.spec.ts
import { test, expect } from "./fixtures";

test("options persist to chrome.storage.sync and reload", async ({ openExtPage, background }) => {
  const options = await openExtPage("options.html");
  await options.getByLabel("Highlight colour").fill("#ffcc00");
  await options.getByRole("checkbox", { name: "Show badge" }).uncheck();
  await options.getByRole("button", { name: "Save" }).click();
  await expect(options.getByRole("status")).toHaveText("Saved");

  const stored = await background.evaluate(() => chrome.storage.sync.get(["highlight", "showBadge"]));
  expect(stored).toEqual({ highlight: "#ffcc00", showBadge: false });

  await options.reload();
  await expect(options.getByLabel("Highlight colour")).toHaveValue("#ffcc00");
});
```

### Content script on a fixture page

Content scripts inject by URL match, so give your manifest a match the tests can hit. Add the fixture host only in the e2e build (e.g. `https://*.fixture.test/*`), and serve fixture HTML with `context.route`.

Not run — check before use.
```ts
// e2e/content.spec.ts
import { test, expect } from "./fixtures";
import fs from "node:fs";
import path from "node:path";

const html = fs.readFileSync(path.join(__dirname, "fixtures/article.html"), "utf8");

test.beforeEach(async ({ context }) => {
  await context.route("https://news.fixture.test/**", (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: html }));
});

test("content script highlights keywords set in options", async ({ context, background }) => {
  await background.evaluate(() => chrome.storage.sync.set({ keywords: ["recipe"], highlight: "#ffcc00" }));

  const page = await context.newPage();
  await page.goto("https://news.fixture.test/article");

  const mark = page.locator("mark[data-tt-highlight]").first();
  await expect(mark).toHaveText(/recipe/i);
  await expect(mark).toHaveCSS("background-color", "rgb(255, 204, 0)");
});

test("content script does nothing on pages outside its match pattern", async ({ context }) => {
  await context.route("https://other.example.test/**", (r) => r.fulfill({ body: html, contentType: "text/html" }));
  const page = await context.newPage();
  await page.goto("https://other.example.test/article");
  await expect(page.locator("mark[data-tt-highlight]")).toHaveCount(0);
});
```

Content scripts run in an **isolated world**: `page.evaluate` sees the page's JS world, not your content script's variables. Assert on DOM changes, or have the content script set a `data-` attribute when it has initialised.

### Service worker: messages, alarms and restarts

MV3 background state in globals is lost whenever Chrome stops the worker (about 30 s idle, or 5 minutes for a single long event). Test that state lives in `chrome.storage` (or `chrome.storage.session`).

Not run — check before use.
```ts
// e2e/background.spec.ts
import { test, expect } from "./fixtures";

test("counter survives a service worker restart", async ({ context, background, openExtPage }) => {
  const popup = await openExtPage("popup.html");
  await popup.getByRole("button", { name: "Add one" }).click();
  await popup.getByRole("button", { name: "Add one" }).click();

  // Force a restart via CDP (method name per the Chrome DevTools Protocol ServiceWorker domain; unverified with Playwright)
  const cdp = await context.newCDPSession(popup);
  await cdp.send("ServiceWorker.enable");
  await cdp.send("ServiceWorker.stopAllWorkers");

  // Any extension event wakes it again; reopening the popup sends a message
  const popup2 = await openExtPage("popup.html");
  await expect(popup2.getByTestId("count")).toHaveText("2");
});

test("onInstalled seeds default settings", async ({ background }) => {
  const settings = await background.evaluate(() => chrome.storage.sync.get(null));
  expect(settings).toMatchObject({ showBadge: true, keywords: [] });
});

test("alarm handler cleans old entries", async ({ background }) => {
  // In the e2e build, expose handlers on globalThis so tests can call them directly
  await background.evaluate(async () => {
    await chrome.storage.local.set({ visits: { "old.test": { n: 1, last: 0 } } });
    await (globalThis as any).__e2e.onAlarm({ name: "cleanup" });
  });
  const { visits } = await background.evaluate(() => chrome.storage.local.get("visits"));
  expect(visits).toEqual({});
});
```

Expose `globalThis.__e2e` only when `import.meta.env.MODE === "e2e"`, and add a release-build check (`grep -r "__e2e" dist && exit 1`) so test hooks never ship.

If `background` was captured before a restart, Playwright keeps the same `Worker` handle, but calls that were in flight during suspension throw "Service worker restarted". Retry the call or re-read `context.serviceWorkers()`.

### Native messaging to your desktop app

E2E with a real native host is fragile (registry keys, host manifest paths per browser and per profile). Instead:

1. Wrap `chrome.runtime.connectNative` in a `NativePort` module.
2. In the e2e build, swap it for a fake that answers like your C# host (driven by a JSON script).
3. Test the C# host on its own with xUnit: feed length-prefixed JSON to its stdin, assert stdout ([[IPC and Background Workers]], [[Test Doubles Mocking and OS Seams]]).
4. Keep both sides honest with a shared message schema and a contract test ([[Contract Testing Between App and Your Own API]]).

Do one manual end-to-end check per release with the real host installed.

## Firefox

Playwright's Firefox can't load extensions (the docs say extensions work only in Chromium). Cover Firefox with:

1. **`web-ext lint`** on every build: catches manifest keys Firefox rejects, missing `browser_specific_settings.gecko.id`, and the `data_collection_permissions` field new Firefox extensions need since 2025-11-03 ([[Browser Extensions Build Guide]]).
2. **Manual run:** `npx web-ext run --source-dir dist-firefox --start-url https://example.com`.
3. **A small automated suite** with WebdriverIO + geckodriver, installing the unpacked add-on as a temporary add-on.

Not run — check before use.
```ts
// e2e-firefox/smoke.e2e.ts  (WebdriverIO, Mocha framework)
import { browser, $, expect } from "@wdio/globals";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

describe("firefox build", () => {
  before(async () => {
    // web-ext build makes a zip; installAddOn wants base64 of an xpi/zip
    execSync("npx web-ext build --source-dir dist-firefox --artifacts-dir .tmp --overwrite-dest --filename ext.zip");
    const b64 = fs.readFileSync(path.resolve(".tmp/ext.zip")).toString("base64");
    await browser.installAddOn(b64, true);   // true = temporary, no signing needed
  });

  it("content script highlights on a local fixture page", async () => {
    await browser.url("http://localhost:4173/article.html"); // serve fixtures with `npx vite preview` or similar
    await expect($("mark[data-tt-highlight]")).toBeExisting();
  });
});
```

The extension's internal URL in Firefox is `moz-extension://<random-uuid>/` and differs per profile, so test popup/options pages in Chromium and keep Firefox tests to content scripts and background behaviour. Firefox's WebDriver BiDi has a `webExtension.install` command in recent versions (**unverified** which version and whether WebdriverIO uses it).

## CI

Not run — check before use.
```yaml
# .github/workflows/extension-tests.yml
name: extension-tests
on: [push, pull_request]
jobs:
  chromium:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm test                          # Vitest units
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e                  # headless works with channel: "chromium"
      - name: No test hooks in release build
        run: |
          npm run build
          if grep -r "__e2e" dist; then echo "test hooks leaked into release build"; exit 1; fi
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: playwright-report, path: playwright-report/ }

  firefox:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run build:firefox
      - run: npx web-ext lint --source-dir dist-firefox --self-hosted=false
      - run: npx wdio run wdio.firefox.conf.ts  # optional small suite
```

If headless gives you trouble (some APIs such as side panels may behave differently), run headed under `xvfb-run npx playwright test`.

## Tests that protect store listings and updates

Browser extensions fail in ways other apps don't: a widened permission disables the extension for every user until they accept a new warning, a store rejects the build, or an update loses settings. Three cheap tests cover most of it.

### 1. Pin the manifest's permissions

Not run — check before use.
```ts
// test/manifest.test.ts (Vitest) — fails when permissions or host access change by accident
import { describe, it, expect } from "vitest";
import manifest from "../dist/manifest.json" with { type: "json" };

describe("release manifest", () => {
  it("asks only for the permissions we have justified in the store listing", () => {
    expect([...(manifest.permissions ?? [])].sort()).toEqual(["alarms", "declarativeNetRequest", "storage"]);
    expect(manifest.host_permissions ?? []).toEqual([]);
    expect(manifest.optional_host_permissions ?? []).toEqual(["https://*/*"]);
  });

  it("loads no remote code", () => {
    const csp = manifest.content_security_policy?.extension_pages ?? "";
    expect(csp).not.toMatch(/https?:\/\//);
  });

  it("contains no e2e hooks or source maps in the release build", async () => {
    const { readFile } = await import("node:fs/promises");
    const bg = await readFile("dist/background.js", "utf8");
    expect(bg).not.toContain("__e2e");
    expect(bg).not.toContain("sourceMappingURL");
  });
});
```

When the permission list really must change, the test change in the PR is the reviewer's cue to check the store's permission justification and the user-facing warning ([[Code Review for a Solo Developer]]). JSON import attributes (`with { type: "json" }`) need a recent Node and TypeScript `module` setting (**unverified** for every config; read the file with `fs` if it fails).

### 2. Test the update path, not only fresh installs

Settings written by the previous version must survive. Keep a `test/fixtures/storage-v1.4.json` captured from the last release, load it into `chrome.storage.local` with `background.evaluate`, then trigger the migration (call the exported `onInstalled` handler with `{ reason: "update", previousVersion: "1.4.0" }` in the e2e build) and assert on the new shape. Add a fixture per shipped schema version, like the desktop migration tests in [[Integration Tests with SQLite and Testcontainers]].

### 3. Accessibility of the popup and options page

They're ordinary pages once opened by URL: run `@axe-core/playwright` on them, and a keyboard test that the popup's first control receives focus ([[Accessibility Testing for Windows Apps]] has the axe baseline pattern).

## Safari

Safari runs web extensions inside a native app wrapper built with Xcode (`xcrun safari-web-extension-converter` creates the project). There's no Playwright route for it; test the shared JavaScript with Vitest, and do a manual pass in Safari on macOS for each release (**unverified** whether any automation driver supports Safari extensions in 2026-12).

## Decision guide

| If… | Then… |
|---|---|
| Logic bug (parsing, rules, storage shape) | Vitest unit test with a fake store/API |
| Popup or options UI | Playwright on `chrome-extension://<id>/…html` |
| Popup acts on "current tab" | Move logic to background, or pass `targetTab` in e2e builds |
| Content script | Playwright + `context.route` fixture host in the e2e manifest |
| Background state | `background.evaluate` + forced restart test |
| Need Edge-specific check | Same Chromium tests cover it; a manual check in real Edge before release |
| Firefox | `web-ext lint` always; WebdriverIO smoke for content scripts |
| Native messaging | Fake port in E2E; real host tested in C#; one manual check |
| Using WXT/Plasmo | Same Playwright fixtures pointed at the framework's output folder (`.output/chrome-mv3` for WXT, **unverified**) |

## Checklist

- [ ] Logic lives in modules with no direct `chrome.*` calls, unit tested
- [ ] E2E tests load the **built** extension from `dist/`
- [ ] Popup, options, one content-script flow and one background flow covered
- [ ] Service-worker restart test passes (no state in globals)
- [ ] Fixture pages served via `context.route`; no real third-party sites in CI
- [ ] Test-only manifest matches and `__e2e` hooks absent from release build (CI check)
- [ ] `web-ext lint` passes for the Firefox build
- [ ] Manual pass in real Chrome, Edge and Firefox before store upload; install prompt permissions read aloud

- [ ] Manifest permissions pinned by a test; release build free of e2e hooks and source maps
- [ ] Update path tested from each shipped storage version
- [ ] Popup and options pages scanned with axe

### What great looks like

- Logic lives in plain modules with Vitest coverage; 5–10 Playwright flows cover popup, options, content script and worker restart.
- Every permission in the manifest is justified in the store listing and pinned by a test.
- Updates from every shipped version keep settings, proven by fixtures.
- Chrome and Firefox builds both pass lint and their own small E2E suites before submission.

## Quick reference

| Need | Code |
|---|---|
| Launch with extension | `chromium.launchPersistentContext('', { channel: 'chromium', args: [...] })` |
| Service worker | `context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')` |
| Extension ID | `new URL(sw.url()).host` |
| Open popup | `page.goto("chrome-extension://" + id + "/popup.html")` |
| Read storage | `sw.evaluate(() => chrome.storage.local.get(null))` |
| Badge text | `sw.evaluate(() => chrome.action.getBadgeText({}))` |
| Fixture site | `context.route('https://x.fixture.test/**', r => r.fulfill({ body }))` |
| Firefox lint | `npx web-ext lint --source-dir dist-firefox` |
| Firefox run | `npx web-ext run --source-dir dist-firefox` |

## Worked example

**Target: a "focus session" site-blocker extension (MV3).** The popup starts a 25-minute session; during it, sites on the user's block list redirect to a "Back to work" page; an alarm ends the session; the badge shows minutes left. Classic MV3 failure modes all appear here: state kept in a worker global (lost after ~30 s idle), an alarm that never fires in tests because nobody wants to wait 25 minutes, and blocking rules that leak past the session.

**Step 1 — pure logic first.** `sessionState(now, startedAt, lengthMin)` → `{ active, minutesLeft }` and `rulesFor(blockList)` → `declarativeNetRequest` rule objects. Unit-test both in Vitest; they're where most bugs live (minute rounding, duplicate hosts, `www.` handling).

Not run — check before use.
```ts
// src/core/session.ts
export function sessionState(now: number, startedAt: number | undefined, lengthMin: number) {
  if (startedAt === undefined) return { active: false, minutesLeft: 0 };
  const leftMs = startedAt + lengthMin * 60_000 - now;
  return leftMs > 0 ? { active: true, minutesLeft: Math.ceil(leftMs / 60_000) } : { active: false, minutesLeft: 0 };
}

export function rulesFor(hosts: string[]) {
  const unique = [...new Set(hosts.map((h) => h.trim().toLowerCase().replace(/^www\./, "")).filter(Boolean))];
  return unique.map((host, i) => ({
    id: i + 1,
    priority: 1,
    action: { type: "redirect" as const, redirect: { extensionPath: "/blocked.html" } },
    condition: { requestDomains: [host], resourceTypes: ["main_frame" as const] },
  }));
}
```

Not run — check before use.
```ts
// src/core/session.test.ts
import { describe, expect, it } from "vitest";
import { rulesFor, sessionState } from "./session";

describe("sessionState", () => {
  const t0 = Date.UTC(2026, 10, 28, 9, 0, 0);
  it.each([
    [0, true, 25], [60_000, true, 24], [24 * 60_000 + 1, true, 1], [25 * 60_000, false, 0],
  ])("after %i ms", (elapsed, active, left) => {
    expect(sessionState(t0 + elapsed, t0, 25)).toEqual({ active, minutesLeft: left });
  });
  it("no session", () => expect(sessionState(t0, undefined, 25).active).toBe(false));
});

describe("rulesFor", () => {
  it("dedupes and normalises hosts", () => {
    const rules = rulesFor(["www.Reddit.com", "reddit.com ", "", "news.ycombinator.com"]);
    expect(rules.map((r) => r.condition.requestDomains[0])).toEqual(["reddit.com", "news.ycombinator.com"]);
    expect(rules.map((r) => r.id)).toEqual([1, 2]);
  });
});
```

**Step 2 — keep state in storage, not globals.** The worker writes `startedAt` to `chrome.storage.session` and recomputes everything from it on every wake-up. The e2e build exposes `globalThis.__e2e = { onAlarm, now }` with an overridable clock so tests can fast-forward.

**Step 3 — E2E with the fixtures above.** Fixture sites are routed, so "reddit.com" is never contacted — but `declarativeNetRequest` acts before routing, so the test sees the redirect to `blocked.html`.

Not run — check before use.
```ts
// e2e/focus.spec.ts
import { test, expect } from "./fixtures";

test("blocks listed sites during a session and unblocks when the alarm fires", async ({ context, background, openExtPage, extensionId }) => {
  await context.route("https://**.fixture.test/**", (r) => r.fulfill({ body: "<h1>Feed</h1>", contentType: "text/html" }));
  await background.evaluate(() => chrome.storage.sync.set({ blockList: ["feed.fixture.test"] }));

  const popup = await openExtPage("popup.html");
  await popup.getByRole("button", { name: "Start 25-minute focus" }).click();
  await expect(popup.getByRole("status")).toHaveText(/25 min left/);

  const tab = await context.newPage();
  await tab.goto("https://feed.fixture.test/");
  await expect(tab).toHaveURL(`chrome-extension://${extensionId}/blocked.html`);

  // fast-forward: fire the end-of-session alarm handler directly (e2e build hook)
  await background.evaluate(async () => {
    (globalThis as any).__e2e.now = () => Date.now() + 26 * 60_000;
    await (globalThis as any).__e2e.onAlarm({ name: "focus-end" });
  });

  await tab.goto("https://feed.fixture.test/");
  await expect(tab.getByRole("heading", { name: "Feed" })).toBeVisible();
  const rules = await background.evaluate(() => chrome.declarativeNetRequest.getDynamicRules());
  expect(rules).toEqual([]);                     // no leftover blocking rules
});

test("session survives a worker restart", async ({ context, openExtPage }) => {
  const popup = await openExtPage("popup.html");
  await popup.getByRole("button", { name: "Start 25-minute focus" }).click();

  const cdp = await context.newCDPSession(popup);   // unverified method, see the restart section
  await cdp.send("ServiceWorker.enable");
  await cdp.send("ServiceWorker.stopAllWorkers");

  const again = await openExtPage("popup.html");
  await expect(again.getByRole("status")).toHaveText(/2[45] min left/);
});
```

**Step 4 — what to check by hand once per release:** the real 25-minute alarm on a real profile (alarms have a minimum period and Chrome may delay them; **unverified** exact minimum in 2026), the permission prompt wording for `declarativeNetRequest` and `storage`, and Firefox via `web-ext run` (Firefox's DNR support differs; lint catches manifest issues, not behaviour).

**Step 5 — CI:** the workflow above already runs Vitest, the Playwright suite and the `__e2e` leak check. Note the dev-dependency pin in the `package.json` fragment above says `vitest ^4.0.0`; a fresh install on 2026-11-28 gives **Vitest 5.1.2**, which needs Node 22.12+ ([[Testing TypeScript, Python and Rust Code]]).

### Second worked example: a VS Code extension

**Target:** a VS Code extension that adds a "Insert wikilink" command and a completion provider for `[[` in Markdown files. Same shape as a browser extension: most logic is pure, and a small suite runs inside the real host.

**Layers:**

| Layer | What | Tool |
|---|---|---|
| Unit | Link-target matching, fuzzy ranking, escaping of `|` and `#` | Vitest, no VS Code API |
| Integration in the host | Command is registered, completion appears after `[[`, edit inserts the right text | `@vscode/test-cli` + `@vscode/test-electron` running Mocha tests inside a real VS Code instance |
| Manual | Look and feel in light/dark themes, keyboard flow | Release checklist |

Not run — check before use.
```js
// .vscode-test.mjs — config for @vscode/test-cli (run with: npx vscode-test)
import { defineConfig } from "@vscode/test-cli";

export default defineConfig({
  files: "out/test/**/*.test.js",
  workspaceFolder: "./test-fixtures/vault",      // a tiny folder with three .md files
  mocha: { timeout: 20000 },
});
```

Not run — check before use.
```ts
// src/test/completion.test.ts — runs inside VS Code's extension host
import * as assert from "node:assert";
import * as vscode from "vscode";

suite("wikilink completion", () => {
  test("offers note titles after [[", async () => {
    const doc = await vscode.workspace.openTextDocument({ language: "markdown", content: "See [[" });
    await vscode.window.showTextDocument(doc);
    const pos = new vscode.Position(0, 6);

    const list = await vscode.commands.executeCommand<vscode.CompletionList>(
      "vscode.executeCompletionItemProvider", doc.uri, pos, "[",
    );

    const labels = list.items.map(i => (typeof i.label === "string" ? i.label : i.label.label));
    assert.ok(labels.includes("Getting Started"), `got: ${labels.join(", ")}`);
  });

  test("command is registered", async () => {
    const all = await vscode.commands.getCommands(true);
    assert.ok(all.includes("wikilinks.insert"));
  });
});
```

On Linux CI, VS Code needs a display: run `xvfb-run -a npx vscode-test`; on Windows and macOS runners it runs directly. The host downloads a VS Code build on first run, so cache `.vscode-test/` between CI runs. Package names and config shape are from the VS Code extension testing docs as last read (**unverified** for 2026-12). Template: [[Template - VS Code Extension]]; build guide: [[VS Code and Obsidian Plugins Build Guide]].

**Evidence for "done":** Vitest summary, the `vscode-test` Mocha summary from CI on all three OSes, and `vsce package` succeeding with no warnings about missing `repository` or `license`.

## Pitfalls

| Mistake | Fix |
|---|---|
| `channel: 'chrome'` or `'msedge'` to load the extension | Branded browsers dropped the flags; use `channel: 'chromium'` |
| Using `browser.newContext()` | Extensions need `launchPersistentContext` |
| Hard-coding the extension ID | Read it from the worker URL (or pin with a `key` in the e2e manifest) |
| State in background globals | `chrome.storage.session` / `local`; restart test |
| Testing on live sites | Routed fixtures; live sites change and rate-limit you |
| `page.evaluate` to read content-script variables | Isolated world; assert DOM or data attributes |
| Shared user data dir across parallel tests | `''` (temporary dir) per test |
| Forgetting to rebuild before `playwright test` | `test:e2e` script builds first |
| E2E manifest permissions shipped to the store | Separate e2e manifest/mode and a CI grep |
| Assuming Firefox behaves like Chrome | Event page background, different IDs and APIs; lint + smoke |
| Waiting for real alarms in tests | Expose the alarm handler and a clock in the e2e build; fire it directly |
| Leftover dynamic DNR rules between sessions | Assert `getDynamicRules()` is empty after the session ends |

- **A permission added "temporarily" for debugging ships to users.** Fix: the manifest permissions test.
- **Only testing fresh installs.** Fix: storage fixtures from each shipped version and an update-path test.
- **VS Code integration tests without a display on Linux.** Fix: `xvfb-run -a`.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Adding `<all_urls>` or `tabs` "to make it work" | Narrow `host_permissions` or `activeTab`; justify every permission |
| Testing on real third-party websites in CI | Fixture pages via `context.route` |
| Mocking the whole `chrome` API with `vi.fn()` and asserting calls | A small stateful fake (`storage` that stores), assertions on outcomes |
| Waiting real minutes for alarms | Call the alarm handler with a fake clock in the e2e build |
| Writing MV2 background-page code (`chrome.extension.getBackgroundPage`) | MV3 service worker patterns; state in `chrome.storage` |

## FAQ

**Can Playwright test my extension in real Chrome or Edge?** No — branded Chrome and Edge removed the side-loading flags. Use Playwright's bundled Chromium with `channel: "chromium"` and a persistent context.

**How do I get the extension ID in tests?** From the MV3 service worker URL: `new URL(worker.url()).host`. Or pin it with a `key` in the e2e manifest.

**How do I test the popup acting on the "current tab"?** Opened as a tab, the popup *is* the current tab. Move the logic to the background, or accept a `targetTab` parameter in e2e builds.

**How do I test something that happens after 25 minutes?** Don't wait. Expose the alarm handler and a clock in the e2e build and call it from `background.evaluate`, as in the worked example.

**Can I test Firefox with Playwright?** Not with extensions. Use `web-ext lint` on every build and a small WebdriverIO + geckodriver suite.

**How many E2E tests should an extension have?** 5–10; each launches a browser profile. Logic belongs in Vitest.

**How do I stop test hooks shipping to the store?** Only define `__e2e` in the e2e build mode and fail CI if the release `dist/` contains it.

**Where does an autofill extension need extra tests?** Autofill matching, iframe and origin checks; see [[Browser Extension Autofill and Pitfalls]].

**What starter layout fits this?** [[Template - Chrome MV3 Extension]] already separates `core/` logic from `chrome.*` wrappers.

**How do I stop accidentally adding a permission?** A unit test that reads the built `manifest.json` and compares `permissions` and `host_permissions` with an approved list.

**How do I test a VS Code extension?** Pure logic with Vitest; a small Mocha suite inside a real VS Code via `@vscode/test-cli` / `@vscode/test-electron` (`xvfb-run` on Linux CI).

**Can Safari extensions be tested automatically?** Shared JS logic yes, with Vitest; the Safari-hosted extension needs a manual pass (no automation route confirmed).

## Unverified / changes fast

- Playwright 1.65 as current; whether `chrome.action.openPopup()` popups appear as Playwright pages; `ServiceWorker.stopAllWorkers` via `newCDPSession`.
- web-ext 10.2.0 (2026-05-21) as newest; `--self-hosted` flag name for lint.
- WebdriverIO `installAddOn` signature; Firefox WebDriver BiDi `webExtension.install` version.
- WXT `fakeBrowser` import path and output folder names; `@types/chrome` version.
- MV3 idle timeout figures (~30 s idle, 5 min per event) from Chrome docs and Playwright's note.
- Chrome alarm minimum period and `declarativeNetRequest` behaviour with Playwright-routed requests (worked example not run 2026-11-28).

- `@vscode/test-cli` config shape; Safari extension automation options; JSON import attribute support in every toolchain.

## Real-world references

- [[Template - Chrome MV3 Extension]] — MV3 starter whose layout these fixtures assume.
- [[Template - VS Code Extension]] — the other extension host with its own test runner, for comparison.
- [[Errors and Fixes - TypeScript, Node and Web Builds]] — build and test-runner errors.
- [[Reference Repos - Websites and Web Apps]] and [[Reference Repos - Security and Password Apps]] — open-source extensions (including autofill extensions) with test suites.
- [[Platform Policies and Guidelines Directory]] — Chrome Web Store and AMO policy links for permission reviews.
- Playwright Chrome extensions guide — https://playwright.dev/docs/chrome-extensions
- `declarativeNetRequest` reference — https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest
- web-ext — https://github.com/mozilla/web-ext

## Sources

- https://playwright.dev/docs/chrome-extensions — persistent context, `channel: 'chromium'` for headless, Chrome/Edge removed side-loading flags, MV3 ID from service worker, suspension and "Service worker restarted" (fetched 2026-11-28)
- https://github.com/mozilla/web-ext — web-ext CLI; 10.2.0 release (2026-05-21) via newreleases.io (searched 2026-11)
- https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle — worker idle termination (from knowledge)
- https://chromedevtools.github.io/devtools-protocol/tot/ServiceWorker/ — `stopAllWorkers` (from knowledge, **unverified**)
- https://webdriver.io/docs/api/gecko — Firefox add-on install (from knowledge)

- https://code.visualstudio.com/api/working-with-extensions/testing-extension — `@vscode/test-cli`, `@vscode/test-electron`, xvfb on Linux (from memory, not re-fetched 2026-12-01)
- https://developer.chrome.com/docs/extensions/develop/concepts/permission-warnings — permission warnings and updates (from memory, not re-fetched 2026-12-01)
- https://developer.apple.com/documentation/safariservices/converting-a-web-extension-for-safari — Safari converter (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[End-to-End Web Testing with Playwright]] · [[Testing TypeScript, Python and Rust Code]]
- [[Browser Extensions Build Guide]] · [[Browser Extension Autofill and Pitfalls]] · [[Plugin and Extension Architectures]]
- [[IPC and Background Workers]] · [[Contract Testing Between App and Your Own API]] · [[UI Automation for Desktop and Web]]

- [[Template - VS Code Extension]] · [[VS Code and Obsidian Plugins Build Guide]] · [[Browser Extensions Build Guide]]
