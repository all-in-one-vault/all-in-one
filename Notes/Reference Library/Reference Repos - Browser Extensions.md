---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, open-source, browser-extensions, chrome, firefox, mv3, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "22 checked open-source browser extension repos and frameworks to learn from (Chrome and MDN samples, WXT, Plasmo, CRXJS, extension.js, web-ext, uBlock Origin and uBO Lite, Dark Reader, Bitwarden, Refined GitHub, Vimium, Violentmonkey, Obsidian Web Clipper, DuckDuckGo, Privacy Badger, Ghostery, Stylus, SponsorBlock, NoScript), with licences, activity on 2026-12-01, the exact folders to study, the archived webextension-polyfill, and a CI check for MV3 remote-code violations."
use-when: ["starting a Chrome, Edge or Firefox extension and wanting a real codebase to copy structure from", "checking whether code from an open-source extension can go into a paid closed-source extension", "studying MV3 service workers, content scripts, side panels, offscreen documents or declarativeNetRequest in production code", "choosing an extension framework (WXT, Plasmo, CRXJS, extension.js)", "learning how privacy, autofill or ad-blocking extensions are built"]
stack: [typescript, javascript, chrome-extensions, webextensions, mv3, vite, react, svelte, vue]
level: intermediate
---

# Reference Repos - Browser Extensions

> [!summary] TL;DR
> - **Copy freely (keep the notice):** Chrome samples (**Apache-2.0**), DuckDuckGo Privacy Essentials (**Apache-2.0**), Dark Reader, Refined GitHub, Vimium, Violentmonkey, Obsidian Web Clipper, WXT, Plasmo, extension.js, CRXJS plugin, webext-options-sync (all **MIT**).
> - **File-level copyleft:** MDN `webextensions-examples`, `web-ext` and the archived `webextension-polyfill` are **MPL-2.0**: you can use them in a closed product, but changes to MPL files must stay open.
> - **Study only — never paste into a closed-source paid extension:** uBlock Origin, Privacy Badger, Ghostery, Stylus, SponsorBlock, NoScript (**GPL-3.0**), and Bitwarden clients (**GPL-3.0** plus a proprietary Bitwarden License for `bitwarden_license/`).
> - **Best single repo per question:** "what does an API look like in MV3" → `GoogleChrome/chrome-extensions-samples` (`api-samples/`, `functional-samples/cookbook.*`); framework → **WXT** (MIT, active 2026-12-01); one-feature-per-file architecture → **Refined GitHub** `source/features/`; theming engine → **Dark Reader** `src/generators/`; cross-browser manifests (Chrome/Firefox/Safari) → **Obsidian Web Clipper**; MV3 content blocking → **uBO Lite** in `gorhill/uBlock/platform/mv3/` (read only); autofill → Bitwarden `apps/browser/src/autofill/` (read only).
> - **Deprecated:** `mozilla/webextension-polyfill` is **archived** (2026). Use the `browser` namespace natively in Firefox, `chrome.*` promises in Chromium, or WXT's `browser` export.

## Use this note when
- You are about to build a browser extension and want a real, shipped codebase to copy patterns from.
- An AI agent needs "how does a real extension do X" with a folder to open.
- You need to know whether a file from an open-source extension may go into a paid extension.

Read something else when:
- Step-by-step build and store submission → [[Browser Extensions Build Guide]] and [[Template - Chrome MV3 Extension]].
- Testing → [[Browser Extension End-to-End Testing]]. Autofill risks → [[Browser Extension Autofill and Pitfalls]].
- UI patterns for popups and side panels → [[Browser Extension UI References]].
- Store rules (Chrome Web Store, AMO, Edge) → [[Platform Policies and Guidelines Directory]].

## How an AI should use this note
- **Open it before** creating an extension, adding a service worker, content script, side panel, offscreen document, `declarativeNetRequest` rules, options sync or cross-browser builds.
- **Pick one repo per question** from the TL;DR, then open the exact folder listed below; don't read whole repos.
- **Licence first.** Apache/MIT: copy with the licence notice. MPL: copy whole files, keep them MPL. GPL: read to understand, then write your own code.
- **MV3 only.** Several famous extensions still carry MV2 code paths (`platform/chromium` in uBlock, Firefox MV2 builds). Check the manifest version of the file you copy.
- **Cite** as `owner/repo` + path + date checked (2026-12-01) in comments or the PR.

## Quick-pick table

| Need | Repo | Licence | Activity (last push) |
|---|---|---|---|
| Official API examples | `GoogleChrome/chrome-extensions-samples` | Apache-2.0 | 2026-12-01 |
| Firefox examples | `mdn/webextensions-examples` | MPL-2.0 | 2026-12-01 |
| Framework (Vite, multi-browser, HMR) | `wxt-dev/wxt` | MIT | 2026-12-01 |
| Framework (React-first) | `PlasmoHQ/plasmo` | MIT | 2026-11-30 |
| Vite plugin | `crxjs/chrome-extension-tools` (`@crxjs/vite-plugin` 3.0.0) | MIT (package.json; no repo-level licence detected by GitHub) | 2026-11-24 |
| Zero-config cross-browser CLI | `extension-js/extension.js` | MIT | 2026-11-30 |
| Firefox run/lint/sign CLI | `mozilla/web-ext` (10.8.0) | MPL-2.0 | 2026-11-30 |
| Options page that syncs | `fregante/webext-options-sync` | MIT | 2026-10-23 |
| Feature-flag architecture | `refined-github/refined-github` | MIT | 2026-11-30 |
| Page theming / CSS generation | `darkreader/darkreader` | MIT | 2026-11-30 |
| Keyboard-driven UI in content scripts | `philc/vimium` | MIT | 2026-11-28 |
| Userscript injection, sandboxing | `violentmonkey/violentmonkey` | MIT | 2026-12-01 |
| Clipper, side panel, Safari build | `obsidianmd/obsidian-clipper` | MIT | 2026-11-29 |
| Tracker blocking, Playwright tests | `duckduckgo/duckduckgo-privacy-extension` | Apache-2.0 | 2026-12-01 |
| Content blocking (study) | `gorhill/uBlock` | GPL-3.0 | 2026-11-30 |
| Heuristic tracker learning (study) | `EFForg/privacybadger` | GPL-3.0-or-later | 2026-11-25 |
| Ad/tracker blocking product (study) | `ghostery/ghostery-extension` | GPL-3.0 | 2026-12-01 |
| User styles manager (study) | `openstyles/stylus` | GPL-3.0 | 2026-11-29 |
| Crowd-sourced data + video UI (study) | `ajayyy/SponsorBlock` | GPL-3.0 | 2026-12-01 |
| Script blocking security (study) | `hackademix/noscript` | GPL-3.0 | 2026-11-23 |
| Password manager extension (study) | `bitwarden/clients` | GPL-3.0 + Bitwarden License | 2026-12-01 |
| Archived | `mozilla/webextension-polyfill` | MPL-2.0 | archived (last push 2026-07-30) |

## Licences for a paid closed-source extension

| Licence | Can I copy code into a paid, closed extension? | What I must do |
|---|---|---|
| MIT | Yes | Keep copyright + licence text (e.g. `THIRD_PARTY_NOTICES.txt` in the package) |
| Apache-2.0 | Yes | Keep licence + NOTICE file; state changes to copied files |
| MPL-2.0 | Yes, file by file | Keep copied/modified MPL files under MPL and publish their source (your other files can stay closed) |
| GPL-3.0 | **No** (distributing a combined work requires GPL for the whole extension) | Study only; or release your extension under GPL |
| Bitwarden License (in `bitwarden_license/`) | **No** | Proprietary; read only |
| No licence | **No** | All rights reserved |

Extensions are distributed to users as source (JS in the `.crx`/`.xpi`), so "it's only the client" is never a loophole: shipping it is distribution.

## Official samples and tools

### Chrome Extensions Samples — `GoogleChrome/chrome-extensions-samples`
- **URL:** https://github.com/GoogleChrome/chrome-extensions-samples
- **Licence:** Apache-2.0. **Activity:** 2026-12-01. 17.9k stars.
- **What to study** (folders checked 2026-12-01):
  - `api-samples/` — one folder per API: `action`, `alarms`, `contextMenus`, `cookies`, `declarativeNetRequest`, `devtools`, `downloads`, `identity`, `nativeMessaging`, `omnibox`, `scripting`, `storage`, `tabCapture`, `userScripts`, `webNavigation`, `windows`, `readingList` and more.
  - `functional-samples/` — complete mini-extensions: `cookbook.offscreen-clipboard-write`, `cookbook.offscreen-dom`, `cookbook.offscreen-user-media` (offscreen documents for DOM/clipboard/mic in MV3), `cookbook.sidepanel-*` (global, per-site, open on click), `cookbook.push`, `cookbook.permissions-addhostaccessrequest`, `cookbook.wasm-helloworld-print`, `libraries-xhr-in-sw`, `sample.dnr-rule-manager`, and `ai.gemini-on-device*` (Chrome built-in AI APIs).
  - `_archive/` — old MV2 samples; do not copy.
- **Pattern:** minimal, current MV3 code per feature. Best first stop for "how do I do X in MV3".

### MDN WebExtensions examples — `mdn/webextensions-examples`
- **URL:** https://github.com/mdn/webextensions-examples
- **Licence:** MPL-2.0. **Activity:** 2026-12-01.
- **What to study:** `dnr-block-only`, `dnr-dynamic-with-options`, `dnr-redirect-url` (declarativeNetRequest in Firefox), `contextual-identities` (containers), `devtools-panels`, `native-messaging`, `proxy-blocker`, `menu-*` (context menus), `mocha-client-tests`, `dynamic-theme`, `private-browsing-theme`.
- **Watch out:** many examples are MV2 (`background.scripts`); check `manifest_version`.

### web-ext — `mozilla/web-ext`
- **URL:** https://github.com/mozilla/web-ext · **Licence:** MPL-2.0 · **Activity:** 2026-11-30 · npm 10.8.0.
- **Use:** `web-ext run` (temporary install with auto-reload), `web-ext lint` (AMO linter), `web-ext sign` (AMO signing in CI). WXT and others wrap it for Firefox.

### webextension-polyfill — `mozilla/webextension-polyfill` (archived)
- **Licence:** MPL-2.0. **Status:** **archived** (last push 2026-07-30). npm 0.12.0.
- **Lesson:** older tutorials say "always add the polyfill". Chromium MV3 APIs now return promises, and frameworks (WXT) ship their own `browser` wrapper. Don't add an archived dependency to a new project.

## Frameworks and build tools

### WXT — `wxt-dev/wxt`
- **URL:** https://github.com/wxt-dev/wxt · docs https://wxt.dev
- **Licence:** MIT. **Activity:** 2026-12-01. npm `wxt` 0.21.5. 10.8k stars.
- **What to study** (`packages/`, checked): `wxt/` (core: entrypoint discovery, manifest generation, multi-browser builds), `browser/` (typed `browser` API wrapper), `storage/` (typed storage items with versioned migrations), `i18n/`, `analytics/`, `auto-icons/`, `module-react|vue|svelte|solid/`, `runner/` (launches browsers), `wxt-demo/` (a sample extension). `templates/` holds starter projects.
- **Pattern:** file-based entrypoints (`entrypoints/background.ts`, `entrypoints/content.ts`, `entrypoints/popup/`), so the manifest is generated and cross-browser differences live in config. The repo also has `AGENTS.md`.
- **Vault use:** [[Template - Chrome MV3 Extension]] is built on WXT.

### Plasmo — `PlasmoHQ/plasmo`
- **URL:** https://github.com/PlasmoHQ/plasmo · **Licence:** MIT · **Activity:** 2026-11-30 · npm 0.90.5.
- **Study:** CSUI (content script UI in shadow DOM with React), messaging and storage packages. **Watch out:** check release cadence before betting a product on it; compare with WXT.

### CRXJS — `crxjs/chrome-extension-tools`
- **URL:** https://github.com/crxjs/chrome-extension-tools · **Licence:** MIT per `packages/vite-plugin/package.json` (GitHub didn't detect a repo-level licence) · **Activity:** 2026-11-24 · `@crxjs/vite-plugin` 3.0.0.
- **Use:** a Vite plugin with HMR for content scripts when you want plain Vite rather than a framework.

### extension.js — `extension-js/extension.js`
- **URL:** https://github.com/extension-js/extension.js · **Licence:** MIT · **Activity:** 2026-11-30.
- **Use:** zero-config cross-browser builds (`npx extension create`, `dev`, `build`). Compare its output manifest with WXT's before choosing.

### webext-options-sync — `fregante/webext-options-sync`
- **URL:** https://github.com/fregante/webext-options-sync · **Licence:** MIT · **Activity:** 2026-10-23.
- **Use:** auto-saving options pages backed by `storage.sync` with migrations. The same author maintains many small `webext-*` helpers used by Refined GitHub.

## Production extensions to learn from (permissive)

### Refined GitHub — `refined-github/refined-github`
- **Licence:** MIT. **Activity:** 2026-11-30. 32.5k stars.
- **What to study** (`source/`, checked): `features/` (one file per feature, each registered with the `feature-manager.tsx`), `github-helpers/` (selectors and page detection), `options-storage.ts` (typed options), `feature-renames.json` (keeping user settings when features are renamed), `helpers/`, `test/`. `safari/` shows a Safari wrapper.
- **Pattern:** hundreds of tiny independent features, each toggleable, each with its own selector checks. The best model for "extension that augments a site whose DOM changes often". Selectors live in one place so breakage is easy to fix.

### Dark Reader — `darkreader/darkreader`
- **Licence:** MIT. **Activity:** 2026-11-30. 22.6k stars.
- **What to study** (`src/`, checked): `generators/` (dynamic theme, CSS filter, static theme generators), `inject/` (content-side style injection and mutation observing), `background/`, `ui/`, `config/` (site fix lists), separate manifests `manifest-chrome-mv3.json`, `manifest-firefox.json`, `manifest-thunderbird.json`. Has an `api/` for use as a library.
- **Pattern:** performance-sensitive DOM/CSS rewriting with per-site fixes kept as data.

### Vimium — `philc/vimium`
- **Licence:** MIT (`MIT-LICENSE.txt`). **Activity:** 2026-11-28. 27.1k stars.
- **What to study:** `content_scripts/` (link hints, key handling, mode stack), `background_scripts/`, `pages/` (options, help), `tests/`, `make.js` (builds without a bundler; uses Deno for tooling).
- **Pattern:** keyboard handling that coexists with page shortcuts; a "mode" stack for nested key contexts — useful for any command palette or hotkey extension.

### Violentmonkey — `violentmonkey/violentmonkey`
- **Licence:** MIT. **Activity:** 2026-12-01.
- **What to study** (`src/`): `injected/` (how scripts are injected into page vs isolated worlds), `background/`, `offscreen/`, `popup/`, `options/`, `manifest.yml` (manifest generated from YAML).
- **Pattern:** careful separation of page world and extension world; MV3 `userScripts` API usage.

### Obsidian Web Clipper — `obsidianmd/obsidian-clipper`
- **Licence:** MIT. **Activity:** 2026-11-29.
- **What to study** (`src/`): `manifest.chrome.json`, `manifest.firefox.json`, `manifest.safari.json` (three manifests, one codebase), `side-panel.html`, `reader.html`/`reader-script.ts` (reader view), `highlighter.scss`/`highlights.html`, `managers/`, `core/`, `_locales/`, `api.ts` with tests; `xcode/` for the Safari app wrapper.
- **Pattern:** clean TypeScript + webpack project that ships to Chrome, Firefox and Safari; templating and content extraction to Markdown.

### DuckDuckGo Privacy Essentials — `duckduckgo/duckduckgo-privacy-extension`
- **Licence:** Apache-2.0. **Activity:** 2026-12-01.
- **What to study:** `shared/js/background/` (tracker blocking, HTTPS, settings), `shared/js/content-scripts/`, `shared/js/ui/`, `browsers/` (per-browser manifests), `integration-test/` and `playwright.config.js` / `playwright.firefox.config.js` (Playwright E2E for extensions; see [[Browser Extension End-to-End Testing]]), `pixel-definitions/` (documented telemetry events).
- **Pattern:** a large privacy product under a permissive licence, with documented telemetry. Rare and valuable.

## Production extensions to study only (copyleft or proprietary)

### uBlock Origin and uBO Lite — `gorhill/uBlock`
- **Licence:** GPL-3.0. **Activity:** 2026-11-30. 69.9k stars.
- **What to study:** `src/js/` (`static-net-filtering`, `cosmetic-filtering.js`, `scriptlets/`, `hntrie.js`/`biditrie.js` (compact tries for filter matching), `wasm/`), `platform/mv3/` (**uBO Lite**, the MV3 version built on `declarativeNetRequest`), `platform/firefox/`, `platform/chromium/`.
- **Lesson:** how a top-tier blocker adapted to MV3 limits (static rulesets, rule count caps), and data-structure tricks for fast matching ([[Algorithms for App Developers - Search, Text and Diff]]).

### Bitwarden browser extension — `bitwarden/clients` (`apps/browser/`)
- **Licence:** GPL-3.0 for most code; `bitwarden_license/` is under the proprietary Bitwarden License. **Activity:** 2026-12-01.
- **What to study** (`apps/browser/src/`): `autofill/` (field detection, inline menu, iframe isolation), `background/`, `popup/`, `platform/`, `key-management/`, `vault/`, `safari/`, `manifest.json` and `manifest.v3.json`. The repo includes `CLAUDE.md` and `.claude/` guidance for agents.
- **Lesson:** autofill security (cross-origin iframe checks, user-gesture requirements). Read with [[Browser Extension Autofill and Pitfalls]] and [[Password Manager Architecture]].

### Privacy Badger — `EFForg/privacybadger`
- **Licence:** GPL-3.0-or-later (some portions dual-licensed). **Activity:** 2026-11-25.
- **Lesson:** heuristic tracker learning rather than block lists; how to explain blocking decisions in the popup.

### Ghostery — `ghostery/ghostery-extension`
- **Licence:** GPL-3.0. **Activity:** 2026-12-01.
- **Lesson:** a commercial company shipping a GPL extension across Firefox, Chrome, Edge, Opera and Safari.

### Stylus — `openstyles/stylus`
- **Licence:** GPL-3.0. **Activity:** 2026-11-29.
- **Lesson:** CSS injection per site, a code editor in an extension page, sync of user styles.

### SponsorBlock — `ajayyy/SponsorBlock`
- **Licence:** GPL-3.0. **Activity:** 2026-12-01.
- **Lesson:** crowd-sourced data with voting and abuse controls, video-player UI integration that survives YouTube DOM changes.

### NoScript — `hackademix/noscript`
- **Licence:** GPL-3.0. **Activity:** 2026-11-23.
- **Lesson:** per-site permission models and the security trade-offs of script blocking.

## Pattern index: where to look for X

| You want to build… | Look at | Folder / file | Licence of that code |
|---|---|---|---|
| Side panel opened from the toolbar | Chrome samples | `functional-samples/cookbook.sidepanel-open`, `cookbook.sidepanel-global` | Apache-2.0 |
| Per-site side panel | Chrome samples | `functional-samples/cookbook.sidepanel-site-specific` | Apache-2.0 |
| Clipboard write or DOM parsing from the background | Chrome samples | `functional-samples/cookbook.offscreen-clipboard-write`, `cookbook.offscreen-dom` | Apache-2.0 |
| Microphone/camera in MV3 | Chrome samples | `functional-samples/cookbook.offscreen-user-media` | Apache-2.0 |
| Ask for host access at runtime | Chrome samples | `functional-samples/cookbook.permissions-addhostaccessrequest` | Apache-2.0 |
| Blocking/redirecting requests | Chrome samples, MDN | `api-samples/declarativeNetRequest`, `sample.dnr-rule-manager`; MDN `dnr-*` | Apache-2.0 / MPL-2.0 |
| Content blocking at scale | uBO Lite | `gorhill/uBlock/platform/mv3/` | GPL-3.0 (study) |
| Typed, migrated settings | WXT, webext-options-sync | `packages/storage/`; `webext-options-sync` | MIT |
| Many toggleable features on one site | Refined GitHub | `source/features/`, `feature-manager.tsx` | MIT |
| Inject UI without page CSS leaking | Plasmo CSUI, WXT shadow-root UI | Plasmo docs; WXT `createShadowRootUi` | MIT |
| Keyboard command layer over pages | Vimium | `content_scripts/` | MIT |
| User scripts (MV3 `userScripts` API) | Violentmonkey, Chrome samples | `src/injected/`; `api-samples/userScripts` | MIT / Apache-2.0 |
| Reader view / clip to Markdown | Obsidian Web Clipper | `src/reader-script.ts`, `src/core/` | MIT |
| Dark mode for any site | Dark Reader | `src/generators/`, `src/inject/` | MIT |
| One codebase for Chrome, Firefox, Safari | Obsidian Clipper, Dark Reader, Refined GitHub | per-browser manifests, `xcode/`, `safari/` | MIT |
| E2E tests for an extension | DuckDuckGo | `playwright*.config.js`, `integration-test/` | Apache-2.0 |
| Documented telemetry | DuckDuckGo | `pixel-definitions/` | Apache-2.0 |
| Autofill with iframe isolation | Bitwarden | `apps/browser/src/autofill/` | GPL-3.0 (study) |
| Native messaging to a desktop app | Chrome samples, MDN | `api-samples/nativeMessaging`; MDN `native-messaging` | Apache-2.0 / MPL-2.0 |
| Built-in AI in Chrome | Chrome samples | `functional-samples/ai.gemini-on-device*` | Apache-2.0 |

## Manifest snippets by feature (MV3)

Not run — check before use. Keys from Chrome's MV3 manifest reference as known up to 2026; Firefox uses `sidebar_action` instead of `side_panel` and `background.scripts` where service workers aren't supported in a given version.

```json
{
  "manifest_version": 3,
  "name": "__MSG_appName__",
  "version": "1.0.0",
  "default_locale": "en",
  "action": { "default_title": "Open" },
  "background": { "service_worker": "background.js", "type": "module" },
  "side_panel": { "default_path": "sidepanel.html" },
  "permissions": ["storage", "sidePanel", "activeTab", "scripting", "offscreen", "declarativeNetRequest"],
  "optional_host_permissions": ["https://*/*"],
  "declarative_net_request": {
    "rule_resources": [{ "id": "base", "enabled": true, "path": "rules/base.json" }]
  },
  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'self'"
  },
  "browser_specific_settings": {
    "gecko": { "id": "your-extension@example.com" }
  }
}
```

Only request what the shipped features use; store reviewers ask for justification of each permission ([[Platform Policies and Guidelines Directory]]). Firefox also expects a data-collection declaration key for new add-ons (see that note for the confirmed key name).

## How to use these references (quality bar)
- [ ] The repo's licence was checked today, and the copied file's own header agrees.
- [ ] The file is MV3 (or the browser-specific variant you need).
- [ ] Permissions in your manifest are the minimum: copy the *pattern*, not their broad `host_permissions`.
- [ ] No remotely hosted code: the copied code doesn't load scripts from a CDN at runtime (Chrome Web Store rejects this).
- [ ] Message handlers validate `sender` and message shape (content scripts are reachable by the page's influence).
- [ ] Tests or a manual test plan exist for the copied behaviour in each target browser.
- [ ] `THIRD_PARTY_NOTICES.txt` updated for MIT/Apache code.

## What great looks like (for an extension built from these references)
- [ ] Builds for Chrome, Edge and Firefox from one codebase (WXT or equivalent), with per-browser manifest differences in config.
- [ ] Service worker is stateless between events (state in `storage.session`/`storage.local`).
- [ ] Content scripts are scoped by `matches` and inject UI in a shadow root.
- [ ] Options are typed, versioned and migrated (WXT storage or webext-options-sync).
- [ ] E2E tests run in CI against real browsers (DuckDuckGo's Playwright setup is the model).
- [ ] Privacy policy matches actual data use; telemetry events documented (DuckDuckGo's `pixel-definitions/` is the model).

## Worked example: a tab manager for Chrome and Firefox
**Project:** a paid (one-time) tab manager with saved sessions, search across tabs and a side panel.

1. **Framework:** WXT (MIT) from [[Template - Chrome MV3 Extension]]; entrypoints: `background.ts`, `sidepanel/`, `popup/`, `options/`.
2. **Side panel:** pattern from Chrome `functional-samples/cookbook.sidepanel-global` (Apache-2.0, copied with notice); Firefox uses `sidebar_action` via WXT's per-browser manifest config.
3. **Search:** fuzzy matching written in-house following [[Algorithms for App Developers - Search, Text and Diff]]; Vimium's link-hint/keyboard mode stack studied (MIT) and a simplified version adapted with notice.
4. **Options:** WXT storage items with versioned migrations (inspired by Refined GitHub's `feature-renames.json` idea for keeping settings across renames).
5. **No GPL code:** uBlock's tries were read for ideas only; nothing copied.
6. **Testing:** Playwright with a persistent context loading the unpacked build, modelled on DuckDuckGo's configs ([[Browser Extension End-to-End Testing]]).
7. **Notices:** `THIRD_PARTY_NOTICES.txt` lists the Chrome sample (Apache-2.0) and Vimium snippet (MIT).

## Code: CI check for MV3 remote code and risky APIs

Not run — check before use (Node 20+, ES module). Run against the built `dist/` (or `.output/chrome-mv3/` for WXT).

```js
// tools/check-mv3.mjs — usage: node tools/check-mv3.mjs .output/chrome-mv3
import { readdir, readFile } from "node:fs/promises";
import { join, extname } from "node:path";

const root = process.argv[2] ?? "dist";
const problems = [];

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) await walk(p);
    else if ([".js", ".mjs", ".html"].includes(extname(p))) await scan(p);
  }
}

const rules = [
  { re: /<script[^>]+src=["']https?:\/\//i, msg: "remote <script src> (MV3 forbids remotely hosted code)" },
  { re: /import\(\s*["']https?:\/\//, msg: "dynamic import from a URL" },
  { re: /\beval\s*\(/, msg: "eval()" },
  { re: /new\s+Function\s*\(/, msg: "new Function()" },
  { re: /setTimeout\s*\(\s*["'`]/, msg: "setTimeout with a string" },
];

async function scan(file) {
  const text = await readFile(file, "utf8");
  for (const { re, msg } of rules) if (re.test(text)) problems.push(`${file}: ${msg}`);
}

const manifest = JSON.parse(await readFile(join(root, "manifest.json"), "utf8"));
if (manifest.manifest_version !== 3) problems.push("manifest_version is not 3");
const hosts = manifest.host_permissions ?? [];
if (hosts.includes("<all_urls>") || hosts.includes("*://*/*"))
  problems.push("host_permissions requests all sites; narrow it or use activeTab / optional_host_permissions");
if ((manifest.permissions ?? []).includes("webRequestBlocking"))
  problems.push("webRequestBlocking is MV2-only in Chrome; use declarativeNetRequest");

await walk(root);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("MV3 check passed");
```

Bundled libraries sometimes contain `new Function` in dead code paths; review each hit rather than blindly suppressing.

## Second worked example: an AI page summariser with a backend
**Project:** a freemium extension that summarises the current page via the developer's own API (see [[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

1. **Text extraction:** Obsidian Web Clipper's reader approach studied (MIT); a smaller extraction step written in-house.
2. **Offscreen document** only if DOM parsing is needed in the background (`cookbook.offscreen-dom`, Apache-2.0).
3. **No API keys in the extension:** the service worker calls the developer's backend with a per-user token in `storage.session`; the backend holds the model key. The sequence diagram lives in `docs/diagrams/` ([[Diagram and Whiteboard Tools - Mermaid, Excalidraw, draw.io, D2 and tldraw]]).
4. **Permissions:** `activeTab` + `scripting` instead of all-sites host permissions; `optional_host_permissions` for an "auto-summarise on these sites" feature.
5. **Telemetry:** event list documented like DuckDuckGo's `pixel-definitions/`, disclosed in the privacy policy, opt-in in the EU/UK ([[GDPR and Data Protection for Small Apps]]).
6. **Store review:** the `check-mv3.mjs` script runs in CI before every upload.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Copying uBlock/Stylus/Bitwarden code into a paid closed extension | GPL: study only. Re-implement from understanding |
| Copying MV2 examples (`background.scripts`, `webRequestBlocking`, `browser_action`) | Use MV3 equivalents (service worker, `declarativeNetRequest`, `action`) |
| Adding `webextension-polyfill` to a new project | Archived; use promise-based `chrome.*`, Firefox `browser.*`, or WXT's wrapper |
| Keeping state in service-worker globals | The worker is killed when idle; use `storage.session` |
| Requesting `<all_urls>` because the sample did | Narrow to needed hosts, `activeTab`, or optional permissions |
| Injecting UI without a shadow root | Page CSS leaks into your UI; use shadow DOM (Plasmo CSUI / WXT `createShadowRootUi`) |
| Trusting messages from content scripts | Validate `sender.id`, `sender.tab`, and the message schema |
| Loading a model, analytics or UI library from a CDN at runtime | Bundle it; remote code is rejected by the Chrome Web Store |

## Pitfalls
- **Selectors rot.** Site-augmenting extensions break when the site ships a redesign; centralise selectors (Refined GitHub `github-helpers/`) and add smoke tests.
- **Per-browser manifest drift.** Keep one source of truth and generate the rest (WXT config, Dark Reader's per-browser manifests).
- **Safari** needs an Xcode app wrapper (Obsidian Clipper's `xcode/`, Refined GitHub's `safari/`), and its WebExtension support differs.
- **declarativeNetRequest limits** (static and dynamic rule counts) shape blocker design; see uBO Lite's approach.
- **Licence headers inside files** may differ from the repo licence (Privacy Badger's dual-licensed portions); check per file.

## FAQ
**Which framework should a new extension use?** WXT is the most active MIT option on 2026-12-01 and is what [[Template - Chrome MV3 Extension]] uses. Plasmo if the team wants its React CSUI model. Plain Vite + CRXJS for minimal setups.

**Can I learn from uBlock Origin and still sell my blocker?** Yes, learning is fine; copying code is not, unless you release your extension under GPL-3.0.

**MPL code in a closed extension — really OK?** Yes, MPL-2.0 is file-level: the MPL files (and your changes to them) stay MPL and their source must be available; the rest of your code can stay closed.

**Is DuckDuckGo's extension really Apache-2.0?** GitHub reports Apache-2.0 for the repo (2026-12-01). Logos and trademarks are not licensed; check individual files for different headers.

**Where are Firefox and Chrome differences documented?** MDN's browser-compatibility tables per API, and the Chrome docs' "Chrome incompatibilities" page; samples in this note show both.

## Unverified / changes fast
- Activity dates are GitHub `pushed_at` values on 2026-12-01; a push may be a bot or CI commit, not a release.
- Plasmo release cadence and long-term maintenance: check the releases page before adopting.
- Whether WXT 0.21 still bundles a `webextension-polyfill` module for compatibility: a `packages/webextension-polyfill/` folder exists; check docs.
- Bitwarden's split between GPL and Bitwarden License folders: read `LICENSE.txt` and `LICENSE_FAQ.md` in the repo before studying.
- Obsidian Web Clipper's content-extraction library and its licence: **unverified**.

## Real-world references
- [[Browser Extension UI References]] — screenshots and UI patterns from shipped extensions (several of the repos above).
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — 1Password and Bitwarden architecture, relevant to autofill extensions.
- [[Postmortems - Supply Chain and Update Failures]] — extension and package takeovers: why auto-updating extensions need hardened publishing accounts.
- Chrome extensions docs: https://developer.chrome.com/docs/extensions · MDN WebExtensions: https://developer.mozilla.org/docs/Mozilla/Add-ons/WebExtensions · WXT: https://wxt.dev

## Sources
- GitHub REST API `GET /repos/{owner}/{repo}` for all 22 repos (licence SPDX, archived flag, `pushed_at`, stars), queried 2026-12-01.
- Licence files fetched 2026-12-01: `EFForg/privacybadger/LICENSE` (GPL-3.0-or-later with dual-licensed portions), `crxjs/chrome-extension-tools/packages/vite-plugin/package.json` (MIT).
- Folder listings scraped from GitHub repo pages on 2026-12-01 (Chrome samples `api-samples/` and `functional-samples/`, Dark Reader `src/`, Bitwarden `apps/browser/src/`, Refined GitHub `source/`, uBlock `src/js/` and `platform/`, WXT `packages/`, Obsidian Clipper `src/`, Vimium, Violentmonkey `src/`, DuckDuckGo `shared/js/`, MDN examples).
- npm registry versions on 2026-12-01: `wxt` 0.21.5, `plasmo` 0.90.5, `@crxjs/vite-plugin` 3.0.0, `web-ext` 10.8.0, `webextension-polyfill` 0.12.0.
- MV3 remote-code policy, `userScripts`, `declarativeNetRequest`, offscreen documents: Chrome developer documentation known up to 2026 (see [[Official Documentation Directory]]).

## Related
- [[Browser Extensions Build Guide]] · [[Template - Chrome MV3 Extension]] · [[Browser Extension End-to-End Testing]] · [[Browser Extension Autofill and Pitfalls]] · [[Browser Extension UI References]]
- [[Reference Repos - Websites and Web Apps]] · [[Reference Repos - Security and Password Apps]] · [[Reference Repos - Developer Tools, Editors and AI Apps]]
- [[Platform Policies and Guidelines Directory]] · [[Open Source, Closed Source and Licences]] · [[Reference Library MOC]]
