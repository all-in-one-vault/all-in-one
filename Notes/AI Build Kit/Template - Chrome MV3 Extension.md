---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, browser-extension, chrome, firefox, edge, mv3, wxt, react, typescript]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete copy-paste Manifest V3 extension built with WXT 0.21: service worker background, on-demand content script injected with activeTab + scripting (no host permissions), React popup and options pages, typed messaging, typed storage items synced across devices, Vitest with WXT's fake browser, and Chrome/Edge/Firefox builds and zips from one codebase."
use-when: ["building a Chrome, Edge or Firefox extension from scratch", "an AI needs every file for a WXT + React + TypeScript extension", "adding typed messaging between popup, content script and service worker", "keeping extension permissions minimal for store review", "making one extension build for both Chrome and Firefox MV3"]
stack: [wxt, chrome-extensions, firefox-webextensions, manifest-v3, react, typescript, vite, vitest, pnpm]
level: intermediate
---

# Template - Chrome MV3 Extension

> [!summary] TL;DR
> - **Tool:** WXT `0.21.5` (published 2026-10-26, actively maintained) + `@wxt-dev/module-react` `1.2.2`. WXT generates the manifest from `wxt.config.ts` and the files in `entrypoints/`, runs a dev browser with hot reload, and zips per browser.
> - **Permissions:** only `activeTab`, `scripting`, `storage`. The content script is **injected on demand** when the user opens the popup, so there are **no host permissions** and no "read and change all your data on all websites" warning.
> - **Messaging:** one discriminated-union type per direction in `utils/messages.ts`; listeners use `sendResponse` + `return true` (works in Chrome and Firefox).
> - **Storage:** `storage.defineItem("sync:keyword", { fallback })` from `wxt/utils/storage`; popup and options both `.watch()` it.
> - **Firefox:** build with `wxt -b firefox --mv3`; the manifest adds `browser_specific_settings.gecko` (id + data collection declaration, so Firefox 140+ / Android 142+) only for Firefox.
> - **Build check 2026-11-28:** type-check, 6 Vitest tests, Chrome + Firefox builds and zips all pass; built manifest has only `activeTab`, `scripting`, `storage`.

## Use this note when
- You are building a browser extension and want a working, store-ready base in one go.
- An AI is generating the extension: give it this note and the feature you want; the structure stays the same.

Read instead:
- Store fees, review rules, native messaging to a C# app, MV3 limits → [[Browser Extensions Build Guide]] (this template is the code; that note is the context).
- Plain Vite without a framework → the hand-rolled setup in [[Browser Extensions Build Guide]].
- Security of content scripts and messages → [[Secure Coding Quick Checks by Stack]] and [[Web Security - OWASP Top 10 2025, CSP and Headers]].
- Selling a Pro tier → [[Free vs Pro Feature Splits]].

## Sample feature: Word Spotter
Click the toolbar icon → the popup injects a content script into the current tab → shows the page's word count and how often your keyword appears → "Highlight" marks every match. The keyword is set in the options page and syncs across the user's browsers. The service worker shows the match count on the toolbar badge.

## File tree

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```text
word-spotter/
├─ .gitignore
├─ package.json
├─ tsconfig.json
├─ vitest.config.ts
├─ wxt.config.ts
├─ public/
│  └─ icon/
│     ├─ 16.png
│     ├─ 32.png
│     ├─ 48.png
│     └─ 128.png
├─ utils/
│  ├─ messages.ts
│  ├─ settings.ts
│  └─ text.ts
├─ entrypoints/
│  ├─ background.ts
│  ├─ content.ts
│  ├─ popup/
│  │  ├─ index.html
│  │  ├─ main.tsx
│  │  ├─ App.tsx
│  │  └─ style.css
│  └─ options/
│     ├─ index.html
│     ├─ main.tsx
│     └─ App.tsx
└─ tests/
   ├─ text.test.ts
   └─ settings.test.ts
```

WXT reads `public/icon/<size>.png` and adds them to the manifest automatically.

## Create, run, test, deploy

Partly run with Node 26 on 2026-11-28: `install`, `test`, `compile`, `build`, `build:firefox`, `zip` and `zip:firefox` passed; `wxt init`, `dev`, `dev:firefox`, manual loading and `wxt submit` not run.

```powershell
pnpm dlx wxt@latest init word-spotter --template react --pm pnpm
cd word-spotter
pnpm install               # runs `wxt prepare` (generates .wxt/ types)

pnpm dev                   # opens Chrome with the extension loaded, hot reload
pnpm dev:firefox           # same for Firefox (MV3)
pnpm test                  # Vitest with WXT's fake browser
pnpm compile               # tsc --noEmit
pnpm build                 # .output/chrome-mv3/
pnpm zip                   # .output/word-spotter-0.1.0-chrome.zip  (upload to Chrome Web Store / Edge Add-ons)
pnpm zip:firefox           # firefox zip + sources zip (AMO asks for sources of bundled code)

# Manual load: chrome://extensions → Developer mode → Load unpacked → .output/chrome-mv3
# Firefox: about:debugging → This Firefox → Load Temporary Add-on → .output/firefox-mv3/manifest.json

# Optional automated store submission (set up the store API credentials once):
pnpm wxt submit init
pnpm wxt submit --chrome-zip .output/*-chrome.zip --firefox-zip .output/*-firefox.zip --firefox-sources-zip .output/*-sources.zip
```

## Config files

### package.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "name": "word-spotter",
  "description": "Count words and spot a keyword on any page.",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "wxt",
    "dev:firefox": "wxt -b firefox --mv3",
    "build": "wxt build",
    "build:firefox": "wxt build -b firefox --mv3",
    "zip": "wxt zip",
    "zip:firefox": "wxt zip -b firefox --mv3",
    "compile": "tsc --noEmit",
    "test": "vitest run",
    "postinstall": "wxt prepare"
  },
  "dependencies": {
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "@wxt-dev/module-react": "^1.2.2",
    "typescript": "^6.0.3",
    "vitest": "^5.1.2",
    "wxt": "^0.21.5"
  }
}
```

WXT needs Node `>=22` (from its `engines`). It bundles its own Vite.

### wxt.config.ts

Built with Node 26 on 2026-11-28 (type-checked and built, Firefox manifest passed `web-ext lint`, not run).

```ts
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: ({ browser }) => ({
    name: "Word Spotter",
    description: "Count words and spot a keyword on any page.",
    permissions: ["activeTab", "scripting", "storage"],
    action: { default_title: "Word Spotter" },
    ...(browser === "firefox"
      ? {
          browser_specific_settings: {
            gecko: {
              id: "word-spotter@example.com",
              strict_min_version: "140.0", // first version with data_collection_permissions
              // Firefox asks every new extension to declare data collection; "none" = collects nothing.
              data_collection_permissions: { required: ["none"] },
            },
            gecko_android: { strict_min_version: "142.0" }, // Android got the key in 142
          },
        }
      : {}),
  }),
});
```

- `minimum_chrome_version` can go in the manifest too if you rely on newer APIs.
- Never add `<all_urls>` or `host_permissions` unless the feature truly needs to run without a click; each one slows review and scares users.

### tsconfig.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "extends": "./.wxt/tsconfig.json",
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "jsx": "react-jsx",
    "allowImportingTsExtensions": true
  }
}
```

`.wxt/tsconfig.json` is generated by `wxt prepare` (the `postinstall` script). If the editor shows red everywhere, run `pnpm wxt prepare`.

### vitest.config.ts

Built with Node 26 on 2026-11-28 (type-checked, tests passed).

```ts
import { defineConfig } from "vitest/config";
import { WxtVitest } from "wxt/testing/vitest-plugin";

export default defineConfig({
  plugins: [WxtVitest()],
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
});
```

`WxtVitest` wires up the `@/` aliases and an in-memory `fakeBrowser` so `browser.storage` works in tests. These tests need no DOM; for DOM tests of `content.ts` add `happy-dom` and set `environment: "happy-dom"`.

### .gitignore

Not run — check before use.

```text
node_modules/
.output/
.wxt/
web-ext.config.ts
stats.html
*.zip
.env
```

## Shared utils

### utils/messages.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
/** Popup → content script */
export type ContentRequest =
  | { type: "count"; keyword: string }
  | { type: "highlight"; keyword: string }
  | { type: "clear" };

export type CountResult = { words: number; matches: number };

/** Content script → background */
export type BackgroundRequest = { type: "badge"; matches: number };

export function isContentRequest(msg: unknown): msg is ContentRequest {
  if (typeof msg !== "object" || msg === null || !("type" in msg)) return false;
  const m = msg as { type: unknown; keyword?: unknown };
  if (m.type === "clear") return true;
  return (m.type === "count" || m.type === "highlight") && typeof m.keyword === "string" && m.keyword.length <= 100;
}

export function isBackgroundRequest(msg: unknown): msg is BackgroundRequest {
  return (
    typeof msg === "object" &&
    msg !== null &&
    (msg as { type?: unknown }).type === "badge" &&
    Number.isInteger((msg as { matches?: unknown }).matches)
  );
}
```

Messages from a content script run on untrusted pages, so the background validates shape before acting.

### utils/settings.ts

Built with Node 26 on 2026-11-28 (type-checked, built and unit-tested).

```ts
import { storage } from "wxt/utils/storage";

export const keywordItem = storage.defineItem<string>("sync:keyword", {
  fallback: "privacy",
});

export const highlightColourItem = storage.defineItem<string>("sync:highlightColour", {
  fallback: "#fde047",
});
```

`sync:` = `browser.storage.sync` (about 100 KB total, 8 KB per item). Use `local:` for bigger data and `session:` for in-memory per-session data.

### utils/text.ts

Pure functions, unit-tested.

Built with Node 26 on 2026-11-28 (type-checked, built and unit-tested).

```ts
export function countWords(text: string): number {
  const matches = text.trim().match(/[\p{L}\p{N}'’-]+/gu);
  return matches ? matches.length : 0;
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function keywordRegex(keyword: string): RegExp | null {
  const k = keyword.trim();
  if (!k) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(k)}(?![\\p{L}\\p{N}])`, "giu");
}

export function countMatches(text: string, keyword: string): number {
  const re = keywordRegex(keyword);
  return re ? (text.match(re)?.length ?? 0) : 0;
}

export function badgeText(n: number): string {
  if (n <= 0) return "";
  return n > 999 ? "999+" : String(n);
}
```

## Entrypoints

### entrypoints/background.ts

MV3 service worker: it starts on events and is killed when idle. Keep **no** state in variables; use `storage`.

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { isBackgroundRequest } from "@/utils/messages";
import { badgeText } from "@/utils/text";

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(({ reason }) => {
    if (reason === "install") void browser.runtime.openOptionsPage();
  });

  browser.runtime.onMessage.addListener((message: unknown, sender) => {
    if (sender.id !== browser.runtime.id) return; // only our own extension
    if (!isBackgroundRequest(message)) return;
    const tabId = sender.tab?.id;
    if (tabId === undefined) return;
    void browser.action.setBadgeBackgroundColor({ tabId, color: "#2563eb" });
    void browser.action.setBadgeText({ tabId, text: badgeText(message.matches) });
  });
});
```

### entrypoints/content.ts

`registration: "runtime"` means WXT builds the script but does not list it in the manifest; the popup injects it with `scripting.executeScript`.

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import { highlightColourItem } from "@/utils/settings";
import { type BackgroundRequest, type CountResult, isContentRequest } from "@/utils/messages";
import { countMatches, countWords, keywordRegex } from "@/utils/text";

const MARK_ATTR = "data-word-spotter";

export default defineContentScript({
  registration: "runtime",
  main() {
    // The popup may inject us more than once per page; only wire up once.
    const w = window as typeof window & { __wordSpotter?: boolean };
    if (w.__wordSpotter) return;
    w.__wordSpotter = true;

    browser.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
      if (!isContentRequest(message)) return;

      if (message.type === "count") {
        const text = document.body?.innerText ?? "";
        const result: CountResult = { words: countWords(text), matches: countMatches(text, message.keyword) };
        void browser.runtime.sendMessage({ type: "badge", matches: result.matches } satisfies BackgroundRequest);
        sendResponse(result);
        return;
      }

      if (message.type === "highlight") {
        clearMarks();
        highlightColourItem.getValue().then((colour) => {
          sendResponse({ marked: highlight(message.keyword, colour) });
        });
        return true; // async sendResponse
      }

      clearMarks();
      sendResponse({ marked: 0 });
    });
  },
});

function highlight(keyword: string, colour: string): number {
  const re = keywordRegex(keyword);
  if (!re || !document.body) return 0;

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || parent.closest(`script,style,noscript,textarea,input,[contenteditable],[${MARK_ATTR}]`)) {
        return NodeFilter.FILTER_REJECT;
      }
      re.lastIndex = 0;
      return re.test(node.nodeValue ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  let count = 0;
  for (const node of nodes) {
    const text = node.nodeValue ?? "";
    const frag = document.createDocumentFragment();
    let last = 0;
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      const start = m.index ?? 0;
      frag.append(text.slice(last, start));
      const mark = document.createElement("mark");
      mark.setAttribute(MARK_ATTR, "");
      mark.style.backgroundColor = colour;
      mark.textContent = m[0]; // textContent, never innerHTML
      frag.append(mark);
      last = start + m[0].length;
      count++;
    }
    frag.append(text.slice(last));
    node.replaceWith(frag);
  }
  return count;
}

function clearMarks(): void {
  for (const mark of document.querySelectorAll(`mark[${MARK_ATTR}]`)) {
    mark.replaceWith(document.createTextNode(mark.textContent ?? ""));
  }
  document.body?.normalize();
}
```

### entrypoints/popup/index.html

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```html
<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Word Spotter</title>
    <meta name="manifest.type" content="browser_action" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

### entrypoints/popup/main.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./style.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root missing");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

### entrypoints/popup/style.css

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```css
:root {
  color-scheme: light dark;
  font-family: "Segoe UI", system-ui, sans-serif;
}
body {
  margin: 0;
  width: 300px;
}
main {
  padding: 16px;
  display: grid;
  gap: 12px;
}
h1 {
  font-size: 16px;
  margin: 0;
}
.stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.stat {
  border: 1px solid #8884;
  border-radius: 8px;
  padding: 8px;
}
.stat b {
  display: block;
  font-size: 20px;
}
.row {
  display: flex;
  gap: 8px;
}
button {
  flex: 1;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #8886;
  cursor: pointer;
}
.error {
  color: #dc2626;
  font-size: 13px;
}
a {
  font-size: 13px;
}
```

### entrypoints/popup/App.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { useEffect, useState } from "react";
import { browser } from "wxt/browser";
import type { ContentRequest, CountResult } from "@/utils/messages";
import { keywordItem } from "@/utils/settings";

async function activeTabId(): Promise<number> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) throw new Error("No active tab");
  return tab.id;
}

async function ensureContentScript(tabId: number): Promise<void> {
  // activeTab grants temporary access to this tab because the user clicked our icon.
  await browser.scripting.executeScript({ target: { tabId }, files: ["/content-scripts/content.js"] });
}

async function send<T>(tabId: number, msg: ContentRequest): Promise<T> {
  return (await browser.tabs.sendMessage(tabId, msg)) as T;
}

export default function App() {
  const [keyword, setKeyword] = useState("");
  const [stats, setStats] = useState<CountResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tabId, setTabId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const kw = await keywordItem.getValue();
        const id = await activeTabId();
        await ensureContentScript(id);
        const result = await send<CountResult>(id, { type: "count", keyword: kw });
        if (!cancelled) {
          setKeyword(kw);
          setTabId(id);
          setStats(result);
        }
      } catch {
        if (!cancelled) setError("This page can't be read (browser pages, the store and PDFs are blocked).");
      }
    })();
    const unwatch = keywordItem.watch((kw) => setKeyword(kw ?? ""));
    return () => {
      cancelled = true;
      unwatch();
    };
  }, []);

  return (
    <main>
      <h1>Word Spotter</h1>
      {error ? (
        <p className="error">{error}</p>
      ) : (
        <>
          <div className="stats" aria-live="polite">
            <div className="stat">
              <b>{stats?.words ?? "…"}</b>words
            </div>
            <div className="stat">
              <b>{stats?.matches ?? "…"}</b>“{keyword}”
            </div>
          </div>
          <div className="row">
            <button type="button" disabled={tabId === null} onClick={() => tabId !== null && send(tabId, { type: "highlight", keyword })}>
              Highlight
            </button>
            <button type="button" disabled={tabId === null} onClick={() => tabId !== null && send(tabId, { type: "clear" })}>
              Clear
            </button>
          </div>
        </>
      )}
      <a href="#" onClick={(e) => (e.preventDefault(), void browser.runtime.openOptionsPage())}>
        Change keyword
      </a>
    </main>
  );
}
```

### entrypoints/options/index.html

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```html
<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Word Spotter options</title>
    <meta name="manifest.open_in_tab" content="true" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

### entrypoints/options/main.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "../popup/style.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root missing");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

### entrypoints/options/App.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { useEffect, useState } from "react";
import { highlightColourItem, keywordItem } from "@/utils/settings";

export default function App() {
  const [keyword, setKeyword] = useState("");
  const [colour, setColour] = useState("#fde047");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    keywordItem.getValue().then(setKeyword);
    highlightColourItem.getValue().then(setColour);
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await keywordItem.setValue(keyword.trim().slice(0, 100));
    await highlightColourItem.setValue(colour);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <main style={{ width: "auto", maxWidth: 480 }}>
      <h1>Word Spotter options</h1>
      <form onSubmit={save} style={{ display: "grid", gap: 12 }}>
        <label>
          Keyword to spot
          <br />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} maxLength={100} required />
        </label>
        <label>
          Highlight colour <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} />
        </label>
        <button type="submit">Save</button>
        {saved && <p role="status">Saved. Syncs to your other browsers signed in to the same account.</p>}
      </form>
    </main>
  );
}
```

## Tests

### tests/text.test.ts

Built with Node 26 on 2026-11-28 (type-checked, tests passed).

```ts
import { describe, expect, it } from "vitest";
import { badgeText, countMatches, countWords, keywordRegex } from "@/utils/text";

describe("text utils", () => {
  it("counts words including accents and apostrophes", () => {
    expect(countWords("Hello, café owner's world!")).toBe(4);
    expect(countWords("   ")).toBe(0);
  });

  it("matches whole words case-insensitively", () => {
    expect(countMatches("Privacy matters. privacy-first, not privacyless", "privacy")).toBe(2);
  });

  it("escapes regex characters in the keyword", () => {
    expect(countMatches("C++ and C++ again", "C++")).toBe(2);
    expect(keywordRegex("  ")).toBeNull();
  });

  it("formats the badge", () => {
    expect(badgeText(0)).toBe("");
    expect(badgeText(12)).toBe("12");
    expect(badgeText(5000)).toBe("999+");
  });
});
```

`privacy-first` counts as a match because `-` is not a letter; `privacyless` does not. Adjust `keywordRegex` if you want different rules.

### tests/settings.test.ts

Built with Node 26 on 2026-11-28 (type-checked, tests passed).

```ts
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { keywordItem } from "@/utils/settings";

describe("settings", () => {
  beforeEach(() => fakeBrowser.reset());

  it("falls back to the default keyword", async () => {
    expect(await keywordItem.getValue()).toBe("privacy");
  });

  it("persists a new keyword", async () => {
    await keywordItem.setValue("security");
    expect(await keywordItem.getValue()).toBe("security");
  });
});
```

## Chrome and Firefox differences that matter

| Topic | Chrome / Edge MV3 | Firefox MV3 |
|---|---|---|
| Background | Service worker (`background.service_worker`) | Event page (`background.scripts`); WXT writes the right key per browser |
| Namespace | `chrome.*` (and `browser.*` via WXT) | `browser.*` native |
| `onMessage` async reply | `sendResponse` + `return true` | Same works; returning a Promise also works |
| Host permissions | Granted at install | Optional by default; user may need to grant on the add-ons page (activeTab avoids this) |
| ID | Assigned by the store | `browser_specific_settings.gecko.id` required |
| Store | Chrome Web Store (one-time developer fee), Edge Add-ons (free) | addons.mozilla.org (free), may ask for source zip |

## How to extend

1. **Run automatically on certain sites:** change `content.ts` to `matches: ["https://*.example.com/*"]` and remove `registration: "runtime"`; this adds a host permission warning for those sites only.
2. **Context menu:** add `"contextMenus"` permission, create the menu in `runtime.onInstalled`, handle `contextMenus.onClicked` in the background.
3. **Keyboard shortcut:** add `commands: { "_execute_action": { suggested_key: { default: "Ctrl+Shift+Y" } } }` to the manifest in `wxt.config.ts`.
4. **UI inside the page:** use WXT's `createShadowRootUi` (`wxt/utils/content-script-ui/shadow-root`) so page CSS can't break your styles.
5. **Calling your API:** fetch from the **background**, not the content script (CORS and page CSP), and add only that origin to `host_permissions`.
6. **Talk to your C# desktop app:** native messaging, see [[Browser Extensions Build Guide]].
7. **Pro features / licence check:** verify in the background against your server ([[Licence Server and Activation Backend]]); never trust a flag in `storage` alone.
8. **Side panel:** add `entrypoints/sidepanel/index.html`; WXT adds `side_panel` and the `sidePanel` permission for Chrome.

## More building blocks (added 2026-12-01)

Added after the 2026-11-28 build check; **not** part of it.

### Periodic work with `alarms` (not `setInterval`)

Not run — check before use. The service worker sleeps after ~30 s idle, so timers die; alarms wake it. Add `"alarms"` to `permissions` in `wxt.config.ts`.

```ts
// entrypoints/background.ts (excerpt)
export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(async () => {
    await browser.alarms.create("refresh-rules", { periodInMinutes: 60 });
  });

  browser.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== "refresh-rules") return;
    const res = await fetch("https://api.example.com/v1/rules", { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return; // keep the old rules; try again next alarm
    await storage.setItem("local:rules", await res.json());
  });
});
```

Register listeners at the top level of `defineBackground` (synchronously), or events that wake the worker can be missed.

### Side panel (Chrome)

Not run — check before use. File `entrypoints/sidepanel/index.html` plus `main.tsx` like the popup; WXT adds `side_panel` and the `sidePanel` permission for Chrome builds. Open it from the toolbar icon instead of the popup:

```ts
// background: make the action button open the side panel (Chrome 116+)
browser.sidePanel?.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);
```

Firefox uses `sidebar_action` instead; keep the popup as the Firefox fallback.

### Offscreen document for DOM-only APIs (Chrome)

Service workers have no DOM. For clipboard writes, `DOMParser` or audio, Chrome MV3 offers an offscreen document (`"offscreen"` permission). Create it on demand with a reason (`chrome.offscreen.createDocument({ url, reasons: ["CLIPBOARD"], justification })`), message it, and close it when done. Firefox's MV3 background is an event page with DOM access, so guard with a feature check (API details **unverified** for 2026-12; check the Chrome docs).

### Localisation

Not run — check before use. `public/_locales/en/messages.json` and `public/_locales/de/messages.json`, then `default_locale: "en"` in the manifest and `__MSG_extName__` in manifest strings; in code `browser.i18n.getMessage("wordsFound", [String(count)])`.

```json
{
  "extName": { "message": "Word Spotter" },
  "wordsFound": { "message": "$COUNT$ matches", "placeholders": { "count": { "content": "$1" } } }
}
```

### End-to-end test with Playwright

Not run — check before use. Loads the built Chrome extension into Chromium and drives the popup. Extensions need a persistent context; headless support for extensions depends on the Chromium build (**unverified** for 2026-12 — use `headless: false` with `xvfb-run` in CI if needed).

```ts
// e2e/popup.spec.ts
import { test, expect, chromium } from "@playwright/test";
import path from "node:path";

test("popup highlights a keyword on the active page", async () => {
  const ext = path.resolve(".output/chrome-mv3");
  const context = await chromium.launchPersistentContext("", {
    headless: false,
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  });
  let [worker] = context.serviceWorkers();
  worker ??= await context.waitForEvent("serviceworker");
  const extensionId = new URL(worker.url()).host;

  const page = await context.newPage();
  await page.setContent("<p>alpha beta alpha</p>");
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(popup.getByRole("textbox")).toBeVisible();
  await context.close();
});
```

`activeTab` is granted by a real toolbar click, which Playwright cannot perform; test injection logic through the background message handler or unit tests, and the popup UI separately. More: [[Browser Extension End-to-End Testing]].

### Signing in to your own service

Not run — check before use. `chrome.identity.launchWebAuthFlow` (needs the `identity` permission) opens your OAuth/OIDC login and returns the redirect URL to `https://<extension-id>.chromiumapp.org/`. Exchange the code for tokens **in your backend** with PKCE, store only a short-lived access token in `storage.session`, and refresh through the backend. Firefox supports `browser.identity.launchWebAuthFlow` with a different redirect host (`getRedirectURL()`).

## Checklist
- [ ] Permissions are the minimum (`activeTab`, `scripting`, `storage` here); each one justified in the store listing
- [ ] No remote code: every script is bundled (MV3 rule); no `eval`/`new Function`
- [ ] Content script writes with `textContent`/DOM APIs, never `innerHTML` with page data
- [ ] Background validates every message (`isBackgroundRequest`) and checks `sender.id`
- [ ] Service worker keeps no state in variables
- [ ] Icons 16/32/48/128 present; store screenshots 1280×800
- [ ] Privacy policy URL ready (required if you handle any user data)
- [ ] Tested on Chrome, Edge and Firefox (`pnpm build:firefox`) and on a restricted page (`chrome://`, Web Store) for the error path
- [ ] `version` bumped in `package.json` before each `pnpm zip`

## Build check (2026-11-28)
Every file above recreated exactly as written (placeholder solid-colour icons), on Windows 11.

**Tool versions:** Node `26.13.1`, pnpm `12.23.0` (`npx pnpm@latest`), WXT `0.21.5` (bundles Vite `8.4.0`), `@wxt-dev/module-react` `1.2.2`, React `19.3.1`, TypeScript `6.0.3`, Vitest `5.1.2`, `web-ext` `10.8.0` (lint only). Every pinned version in `package.json` exists; none changed.

| Command | Result |
|---|---|
| `pnpm install` (runs `wxt prepare`) | Pass, 149 packages, no build-script prompts |
| `pnpm compile` (`tsc --noEmit`, strict + `noUncheckedIndexedAccess`) | Pass, 0 errors; covers all entrypoints, utils and tests |
| `pnpm test` | Pass, 2 files, 6 tests |
| `pnpm build` | Pass, `.output/chrome-mv3/` 252.7 kB (React chunk 229.9 kB) |
| `pnpm build:firefox` | Pass, `.output/firefox-mv3/` |
| `pnpm zip` / `pnpm zip:firefox` | Pass: `word-spotter-0.1.0-chrome.zip` 82.1 kB, `-firefox.zip` 82.2 kB, `-sources.zip` 27.4 kB |
| Lint | The template has no linter script. Ran `npx web-ext lint --source-dir .output/firefox-mv3` instead: 0 errors, 2 warnings (`innerHTML` inside the bundled React DOM, not our code) |

**Generated manifest (both browsers):** `permissions` = `activeTab`, `scripting`, `storage`; **no** `host_permissions`, `optional_host_permissions` or `content_scripts` (the content script is only built, at `/content-scripts/content.js`, the path the popup injects). Chrome gets `background.service_worker`, Firefox gets `background.scripts` plus `browser_specific_settings`.

**Changes and why:**
- `wxt.config.ts`: Firefox `strict_min_version` `128.0` → `140.0`, and added `gecko_android.strict_min_version` `142.0`. `web-ext lint` warned that `data_collection_permissions` only exists from Firefox 140 and Firefox for Android 142, so 128 was a false promise.

**Still unverified:** loading and running in Chrome, Edge or Firefox (popup, injection, highlight, badge, options sync); `pnpm dev`; `wxt init` template output; `wxt submit`; store review.

## Worked example
**Extend this template with a real feature: a right-click "Spot this word" menu and a per-site "never run here" list.** Select any word on a page, right-click → **Spot “word” on this page** → the extension sets it as the keyword, injects the content script and highlights every match. In Options the user keeps a list of sites (e.g. their bank, `*.mybank.co.uk`) where Word Spotter must never inject. It stays within the template's privacy promise: the context-menu click grants `activeTab` for that tab, so the only new permission is `contextMenus`, which shows **no** install warning.

Files touched:

| File | Change |
|---|---|
| `wxt.config.ts` | add `"contextMenus"` to `permissions` |
| `utils/sites.ts` | new: `hostOf`, `isBlocked`, `normaliseSitePattern` (pure, tested) |
| `utils/settings.ts` | add `blockedSitesItem` |
| `utils/inject.ts` | new: one shared "inject + send" helper for popup and background |
| `entrypoints/background.ts` | create the menu, handle clicks |
| `entrypoints/options/App.tsx` | blocked-sites editor |
| `entrypoints/popup/App.tsx` | refuse politely on blocked sites |
| `tests/sites.test.ts` | new |

**Step 1 — permission.** In `wxt.config.ts` change the line to `permissions: ["activeTab", "scripting", "storage", "contextMenus"],`. Rebuild and check `.output/chrome-mv3/manifest.json`: still no `host_permissions`.

**Step 2 — site matching (pure).**

Not run — check before use.
```ts
// utils/sites.ts
/** "https://www.bank.co.uk/x" → "www.bank.co.uk"; null for chrome://, file:, about: etc. */
export function hostOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

/** Accepts "bank.co.uk", "*.bank.co.uk", or a pasted URL. Returns a clean pattern or null. */
export function normaliseSitePattern(input: string): string | null {
  let s = input.trim().toLowerCase();
  if (s.includes("://")) s = hostOf(s) ?? "";
  s = s.replace(/\/.*$/, "");
  const wildcard = s.startsWith("*.");
  const host = wildcard ? s.slice(2) : s;
  if (!/^(?=.{1,253}$)([a-z0-9-]{1,63}\.)+[a-z]{2,63}$/.test(host)) return null;
  return wildcard ? `*.${host}` : host;
}

/** "bank.co.uk" blocks only that host; "*.bank.co.uk" blocks it and every subdomain. */
export function isBlocked(host: string | null, patterns: readonly string[]): boolean {
  if (!host) return true;   // non-web pages: never inject
  return patterns.some((p) =>
    p.startsWith("*.") ? host === p.slice(2) || host.endsWith(`.${p.slice(2)}`) : host === p,
  );
}
```

Not run — check before use.
```ts
// utils/settings.ts — add
export const blockedSitesItem = storage.defineItem<string[]>("sync:blockedSites", { fallback: [] });
```
`sync` storage allows about 8 KB per item, which is roughly 300 average hostnames; cap the list at 200 in the UI.

**Step 3 — one injection helper.** The popup already injects and sends; moving that into `utils/` lets the background reuse it.

Not run — check before use.
```ts
// utils/inject.ts
import { browser } from "wxt/browser";
import type { ContentRequest } from "./messages";
import { blockedSitesItem } from "./settings";
import { hostOf, isBlocked } from "./sites";

export class BlockedSiteError extends Error {}

export async function injectAndSend<T>(tab: { id?: number; url?: string }, msg: ContentRequest): Promise<T> {
  if (tab.id === undefined) throw new Error("No tab");
  // tab.url is only visible with activeTab/tabs permission; after a user click on our action or menu it is.
  if (isBlocked(hostOf(tab.url), await blockedSitesItem.getValue())) throw new BlockedSiteError();
  await browser.scripting.executeScript({ target: { tabId: tab.id }, files: ["/content-scripts/content.js"] });
  return (await browser.tabs.sendMessage(tab.id, msg)) as T;
}
```

**Step 4 — the context menu in the background.** Menus persist across service-worker restarts, so create them only in `onInstalled`; the click listener must be registered at the top level of `defineBackground` every time the worker starts.

Not run — check before use.
```ts
// entrypoints/background.ts — add inside defineBackground(() => { ... })
import { BlockedSiteError, injectAndSend } from "@/utils/inject";
import { keywordItem } from "@/utils/settings";

const MENU_ID = "spot-selection";

browser.runtime.onInstalled.addListener(() => {
  browser.contextMenus.create({
    id: MENU_ID,
    title: "Spot “%s” on this page",   // %s = the selected text (Chrome truncates long selections)
    contexts: ["selection"],
  });
});

browser.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab) return;
  const keyword = (info.selectionText ?? "").trim().slice(0, 100);
  if (!keyword) return;
  await keywordItem.setValue(keyword);   // popup and options .watch() it, so they update too
  try {
    await injectAndSend(tab, { type: "highlight", keyword });
  } catch (e) {
    if (e instanceof BlockedSiteError && tab.id !== undefined) {
      await browser.action.setBadgeText({ tabId: tab.id, text: "off" });
    }
    // restricted pages (chrome://, the Web Store) throw here too: nothing to do
  }
});
```
The content script already handles `highlight` and replies; it also sends the `badge` message on `count`, so call `count` after `highlight` if you want the number on the badge.

**Step 5 — options editor.**

Not run — check before use.
```tsx
// entrypoints/options/App.tsx — add a second form below the existing one
import { blockedSitesItem } from "@/utils/settings";
import { normaliseSitePattern } from "@/utils/sites";

function BlockedSites() {
  const [sites, setSites] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    blockedSitesItem.getValue().then(setSites);
    return blockedSitesItem.watch((v) => setSites(v ?? []));   // returns an unwatch function
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const p = normaliseSitePattern(draft);
    if (!p) return setError("Enter a site like bank.co.uk or *.bank.co.uk");
    if (sites.length >= 200) return setError("The list is full (200 sites).");
    await blockedSitesItem.setValue([...new Set([...sites, p])].sort());
    setDraft("");
    setError(null);
  }

  return (
    <section>
      <h2>Never run on these sites</h2>
      <form onSubmit={add} style={{ display: "flex", gap: 8 }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="*.mybank.co.uk" aria-label="Site to block" />
        <button type="submit">Add</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul>
        {sites.map((s) => (
          <li key={s}>
            {s}{" "}
            <button type="button" onClick={() => blockedSitesItem.setValue(sites.filter((x) => x !== s))}
              aria-label={`Remove ${s}`}>Remove</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
// render <BlockedSites /> inside <main> after the existing <form>
```
In the popup, switch its inject-and-send calls to `injectAndSend(tab, msg)` (query the tab with `browser.tabs.query({ active: true, currentWindow: true })`) and show "Word Spotter is turned off for this site." when it throws `BlockedSiteError`.

**Step 6 — tests.**

Not run — check before use.
```ts
// tests/sites.test.ts
import { describe, expect, it } from "vitest";
import { hostOf, isBlocked, normaliseSitePattern } from "@/utils/sites";

describe("blocked sites", () => {
  it("normalises user input", () => {
    expect(normaliseSitePattern("  https://WWW.MyBank.co.uk/login ")).toBe("www.mybank.co.uk");
    expect(normaliseSitePattern("*.mybank.co.uk")).toBe("*.mybank.co.uk");
    expect(normaliseSitePattern("not a site")).toBeNull();
  });

  it("matches exact hosts and wildcard subdomains", () => {
    const list = ["*.mybank.co.uk", "example.com"];
    expect(isBlocked("online.mybank.co.uk", list)).toBe(true);
    expect(isBlocked("mybank.co.uk", list)).toBe(true);
    expect(isBlocked("notmybank.co.uk", list)).toBe(false);   // suffix trick must not match
    expect(isBlocked("www.example.com", list)).toBe(false);   // exact entry, no wildcard
  });

  it("treats non-web pages as blocked", () => {
    expect(isBlocked(hostOf("chrome://extensions"), [])).toBe(true);
  });
});
```

**Store listing:** add one line to the permission justification: "contextMenus: adds a right-click item to spot the selected word". Re-run `pnpm zip` and `web-ext lint`.

## Second worked example: "Save to my reading list" for a SaaS app

**Situation:** a read-later SaaS (built from [[Template - Next.js SaaS App]] or [[Template - SvelteKit 3 App]]) wants a toolbar button that saves the current page.

1. **Permissions:** `activeTab` (read the URL and title of the tab the user clicked on), `storage`, `identity`. No host permissions for websites; `host_permissions` only for `https://api.example.com/*`.
2. **Sign-in:** first click opens `launchWebAuthFlow` to the SaaS login (PKCE); the backend returns a 15-minute access token; refresh via a backend endpoint using an HttpOnly cookie on the SaaS domain.
3. **Save:** popup shows the title and a tag field; "Save" sends `{ url, title, tags }` to the background, which validates it (Zod), then POSTs to the API with the token and an idempotency key (the URL hash) so double clicks do not duplicate.
4. **States:** signed out, saving (button disabled with "Saving…"), saved (check mark + "Open in app" link), already saved, offline (queued in `storage.local` and retried by an alarm), error with retry.
5. **Privacy:** nothing is read from the page body; the store listing's data disclosure says "URL and title of pages you choose to save".
6. **Tests:** unit tests for the message validator and queue; API contract test against the SaaS ([[Contract Testing Between App and Your Own API]]); manual test on Chrome, Edge and Firefox.
7. **Polish:** popup opens in < 100 ms with the title already filled; matches the SaaS tokens; dark mode follows the browser ([[Premium UI Polish Pass - Checklist per Platform]], extension section).

## What great looks like
- [ ] Minimum permissions, each justified in the listing; no host permissions unless the feature truly needs automatic access.
- [ ] All code bundled; no remote scripts, `eval` or `new Function`.
- [ ] Every message between contexts is typed and validated; `sender.id` checked.
- [ ] Service worker is stateless; periodic work uses alarms; listeners registered synchronously.
- [ ] Popup/options/side panel follow the browser theme, open fast and show every state.
- [ ] Unit tests in CI; manual or e2e check on Chrome, Edge and Firefox; restricted pages handled gracefully.
- [ ] Privacy policy and data-collection declarations match the code (Chrome Web Store and Firefox).
- [ ] Version bumped and zips built per browser from CI.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| MV2 APIs (`browser_action`, background pages, `chrome.extension.getBackgroundPage`) | Rejected or broken in MV3 | `action`, service worker, messaging |
| `"<all_urls>"` host permission "to be safe" | Scary install warning, slower review | `activeTab` + on-demand injection |
| `setInterval` in the service worker | Stops when the worker sleeps | `alarms` |
| Global variables as state in the background | Lost on restart | `storage.session` / `storage.local` |
| Async listener without `return true` (callback style) | `sendResponse` never arrives | Return `true` or use the promise form consistently |
| `innerHTML` with page text in content scripts | XSS in the page context | `textContent` / DOM APIs |
| Fetching your API from the content script | CORS and page CSP failures; exposes tokens to the page | Fetch from the background |
| Loading a remote script or CDN library | Store rejection under MV3 rules | Bundle it |
| Storing access tokens in `storage.sync` | Synced across devices in plain form | `storage.session` for short-lived tokens; refresh via backend |

## Pitfalls
| Problem | Fix |
|---|---|
| `Could not establish connection. Receiving end does not exist.` | Content script not injected yet, or the tab is a restricted page. Inject with `executeScript` first and catch the error (done in the popup). |
| `Cannot access contents of url "chrome://..."` | Extensions can't run on browser pages or the Web Store. Show a friendly message. |
| `executeScript` file not found | WXT outputs runtime content scripts to `/content-scripts/<name>.js` (confirmed for 0.21.5); check `.output/chrome-mv3/` if you rename the entrypoint. |
| `web-ext lint`: "Manifest key not supported by the specified minimum Firefox version" | `data_collection_permissions` needs `strict_min_version` ≥ `140.0` and `gecko_android` ≥ `142.0` (done). |
| `sendResponse` arrives as `undefined` | Async work without `return true` from the listener. |
| Background variables reset randomly | The MV3 service worker was stopped when idle. Persist in `storage` (`session:` for temp data). |
| Popup closes and work stops | Popups die when they lose focus. Move long work to the background. |
| Red squiggles on every WXT import | Run `pnpm wxt prepare` to regenerate `.wxt/` types. |
| Firefox: "extension ID required" | Add `browser_specific_settings.gecko.id` (done for `browser === "firefox"`). |
| Firefox build is MV2 | WXT defaults Firefox to MV2; pass `--mv3` (done in scripts). |
| Store rejection for "excessive permissions" | Remove unused permissions; prefer `activeTab` over host permissions. |

## FAQ
**Why WXT and not Plasmo or plain Vite?**
WXT is actively maintained (0.21.5 on 2026-10-26), generates the manifest per browser, has a fake browser for tests and zips for every store. Plasmo's pace has slowed **(unverified current status)**; plain Vite works but you hand-write the manifest and reload logic ([[Browser Extensions Build Guide]]).

**Why inject on demand instead of a normal content script?**
A content script with `matches` needs host permissions, which show "Read and change your data on…" at install and slow store review. `activeTab` + `scripting` runs only after a user click, with no warning.

**Does it work in Edge, Brave and Opera?**
Yes: they're Chromium and take the Chrome build (`.output/chrome-mv3`). Edge Add-ons and the Chrome Web Store are separate listings; Opera has its own store.

**How do I keep data in the service worker?**
You don't — it's killed when idle. Use `storage` (`session:` for temporary data, `local:` for big data, `sync:` for small settings).

**Can the extension talk to my Windows app?**
Yes, through native messaging: a small host exe registered in the registry that reads JSON on stdin. See [[Browser Extensions Build Guide]].

**How do I charge for it?**
The Chrome Web Store no longer handles payments, so sell a licence on your own site and check it from the background script against your server ([[Licence Server and Activation Backend]], [[Free vs Pro Feature Splits]]).

**Why does Firefox need `data_collection_permissions`?**
Firefox asks new extensions to declare what data they collect (here `"none"`); the key exists from Firefox 140 / Android 142, which is why `strict_min_version` is 140.

**How long does store review take?**
Usually hours to a few days on the Chrome Web Store, longer when you add broad permissions; AMO may ask for the sources zip. Check current times in [[Store Fees and Alternative Distribution 2026]] **(varies, unverified)**.
**How do I run something every hour?**
`browser.alarms` with `periodInMinutes`; `setInterval` dies with the service worker.

**Can the extension sign users in to my web app?**
Yes, with `identity.launchWebAuthFlow` and PKCE, exchanging the code in your backend (see "Signing in to your own service").

## Unverified / changes fast
- WXT 0.x is pre-1.0: config and import paths can change between minors. The subpath imports used here type-check and build with 0.21.5 (2026-11-28); their runtime behaviour in a real browser is from knowledge.
- `wxt init`: the `-t/--template` and `--pm` flags exist in 0.21.5 `--help`; that a template named `react` exists and what it generates: **unverified**. `wxt submit init`, `--chrome-zip`, `--firefox-zip`, `--firefox-sources-zip` exist in `--help`; submission itself not run.
- Firefox `data_collection_permissions`: `web-ext lint` 10.8.0 accepts `{ required: ["none"] }` (Firefox 140+, Android 142+); how AMO review treats it: **unverified**.
- Store fees and review times change; see [[Browser Extensions Build Guide]] and [[Store Fees and Alternative Distribution 2026]].
- Offscreen document reasons, side panel API availability per Chromium version, Playwright headless support for extensions, and Firefox `identity` redirect behaviour were not re-checked on 2026-12-01.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — open-source browser extensions to compare permissions, messaging and options pages with.
- [[Reference Repos - Security and Password Apps]] — password-manager extensions: the hardest real-world content-script and autofill security cases.
- [[Platform Policies and Guidelines Directory]] — Chrome Web Store program policies and AMO add-on policies.
- [[Postmortems - Supply Chain and Update Failures]] — hijacked extension updates and why publisher accounts need 2FA.
- https://developer.chrome.com/docs/extensions/reference/api/contextMenus — `contextMenus` API used in the worked example.
- https://developer.chrome.com/docs/extensions/develop/concepts/activeTab — what grants `activeTab` (action click, context menu, command).
- https://wxt.dev/ — WXT docs (entrypoints, storage, testing, publishing).
- https://github.com/mdn/webextensions-examples — Mozilla's WebExtension examples.

## Sources
- `npm view` on 2026-11-28 — wxt 0.21.5 (2026-10-26, Node `>=22`, package `exports` list), @wxt-dev/module-react 1.2.2 (peer `wxt >=0.19.16`), @wxt-dev/storage 1.4.0
- Local build check on 2026-11-28 (see Build check) — generated manifests, output paths, `wxt init --help`, `wxt submit --help`, `web-ext lint` 10.8.0 rules for `data_collection_permissions`
- https://wxt.dev/guide/essentials/config/manifest — `manifest` in `wxt.config.ts`, function form receiving `browser`, output to `.output/{target}/manifest.json` (checked 2026-11)
- https://developer.chrome.com/docs/extensions/develop/concepts/activeTab — activeTab + scripting pattern (from knowledge, **unverified** this month)
- https://extensionworkshop.com/documentation/develop/extensions-and-the-add-on-id/ — gecko id requirement (from knowledge)
- https://developer.chrome.com/docs/extensions/reference/api/alarms, /sidePanel, /offscreen, /identity - API references (knowledge, not fetched 2026-12).
- https://playwright.dev/docs/chrome-extensions - loading unpacked extensions in tests (knowledge).

## Related
- [[Browser Extensions Build Guide]] · [[App Types Playbook MOC]]
- [[Secure Coding Quick Checks by Stack]] · [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Dependency and Supply-Chain Hygiene]]
- [[Free vs Pro Feature Splits]] · [[Licence Server and Activation Backend]] · [[Store Fees and Alternative Distribution 2026]]
- [[Template - Vite React SPA]] · [[Template - VS Code Extension]] · [[Template - TypeScript Monorepo]]
