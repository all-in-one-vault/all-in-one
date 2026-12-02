---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, browser-extensions]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build, package and publish a Manifest V3 browser extension for Chrome, Edge and Firefox: scaffold, full working example, native messaging to a C# desktop app, store fees and review rules as of 2026-11."
use-when: ["building a Chrome, Edge or Firefox extension", "connecting an extension to a desktop app with native messaging", "publishing to the Chrome Web Store, Edge Add-ons or AMO", "choosing permissions so review and install go smoothly", "planning a freemium extension"]
stack: [javascript, typescript, manifest-v3, chrome, firefox, edge, csharp]
level: intermediate
---

# Browser Extensions Build Guide

> [!summary] TL;DR
> - Use **Manifest V3** everywhere. The background is a **service worker** in Chrome/Edge (it is killed when idle, so keep no state in globals) and an event page (`background.scripts`) in Firefox.
> - **No remotely hosted code.** Every script ships in the zip. Fetching JSON or images is fine. Chrome reviewers flag violations as "Blue Argon".
> - Fees: Chrome Web Store **US$5 one-time** (per Google's 2020 post and 2026 third-party guides), Edge Add-ons **free**, Firefox AMO **free**. All three review every upload.
> - Since **2025-11-03**, every **new** Firefox extension must declare `browser_specific_settings.gecko.data_collection_permissions` in its manifest (use `"required": ["none"]` if you collect nothing).
> - To talk to your C# desktop app, use **native messaging** (4-byte length-prefixed JSON over stdin/stdout). It is the safest bridge, and the one password managers and download managers use.
> - Ask for the fewest permissions (`activeTab` over `<all_urls>`). It speeds review and avoids scary install prompts.

## Use this note when
- You want a toolbar button, a page tweak, a context-menu action, or a "send to my desktop app" bridge.
- You are building a **form-filling or autofill extension** (password managers, address and form fillers). Read [[Browser Extension Autofill and Pitfalls]] too, because autofill has its own security traps.
- Wrong note? A full web app with accounts is [[Web Apps and PWAs Build Guide]]. A keyboard launcher command is [[Raycast and PowerToys Command Palette Extensions]].

Part of [[App Types Playbook MOC]].

---

## What it is
A browser extension is a zip of HTML, JS, CSS, icons and a `manifest.json` that the browser loads into itself. It can:
- add a **toolbar button** (`action`) with a popup and a badge,
- run **content scripts** on pages (they see the DOM but run in an isolated JS world),
- react to browser events in a **background service worker** (tabs, alarms, context menus, downloads, web requests),
- show an **options page**, a **side panel** (Chrome 114+, from memory) or a **new tab page**,
- store settings in `chrome.storage`,
- talk to a native app through **native messaging**.

One codebase ships to Chrome, Edge, Brave, Opera and Vivaldi unchanged, and to Firefox with small manifest changes. Safari needs an Xcode wrapper and an Apple Developer account (US$99/year, from memory, **unverified** for 2026).

Good fits for a solo dev: tab and session tools, page tweakers, "send this to my desktop app" buttons, reading-list and note clippers, price trackers, game-wiki or Steam store helpers.

---

## Decision guide

| If you need... | Do this |
|---|---|
| Something tiny, today | Vanilla JS + one `manifest.json`, no build step |
| Real UI in popup/options | TypeScript + Vite, with React, Svelte or Preact |
| One codebase, per-browser manifests generated for you | A framework such as **WXT** or **Plasmo** (both actively maintained: last commits 2026-12-01 and 2026-11-30, checked on GitHub) |
| The `browser.*` promise API in Chrome too | Use `chrome.*` directly (it returns promises in MV3) or WXT's built-in `browser` wrapper; `webextension-polyfill` is archived (checked 2026-12-01) |
| To talk to your desktop app | **Native messaging** (preferred) or a localhost HTTP/WebSocket port with a pairing token |
| To change network requests | `declarativeNetRequest` rules (MV3 removed blocking `webRequest` for normal extensions) |
| DOM parsing, audio or clipboard work in the background | An **offscreen document** (`chrome.offscreen`), because the service worker has no DOM |
| To run user-written scripts (Tampermonkey-style) | The `chrome.userScripts` API, the only allowed route for arbitrary code besides the Debugger API |

---

## Scaffold and folder layout

Plain folder (no build):
```text
tab-tally/
  manifest.json
  background.js        # service worker
  popup.html
  popup.js
  options.html         # optional
  content.js           # optional content script
  icons/icon16.png icon48.png icon128.png
```

With Vite + TypeScript (one option; frameworks like WXT do this for you):
```powershell
npm create vite@latest tab-tally -- --template vanilla-ts
cd tab-tally
npm i -D @types/chrome
# Put manifest.json and icons in /public so Vite copies them to /dist
npm run build      # load /dist as the unpacked extension
```
Firefox tooling: `npm i -D web-ext`, then `npx web-ext run --source-dir dist` (auto-reloads) and `npx web-ext lint`.

---

## Minimal working example: "Tab Tally"

Shows the number of open tabs on the badge, has a popup that closes duplicate tabs, and adds a right-click "Send link to desktop" item that uses native messaging.

Not run — check before use.
```json
{
  "manifest_version": 3,
  "name": "Tab Tally",
  "version": "1.0.0",
  "description": "Shows how many tabs are open and closes duplicates.",
  "action": { "default_popup": "popup.html", "default_title": "Tab Tally" },
  "background": { "service_worker": "background.js" },
  "permissions": ["tabs", "storage", "contextMenus", "nativeMessaging"],
  "icons": { "16": "icons/icon16.png", "48": "icons/icon48.png", "128": "icons/icon128.png" }
}
```

**`background.js`**: keeps no state in globals, because the worker can be killed at any time. Listeners are registered at the top level so they exist when the worker wakes up.

Not run — check before use.
```js
async function refreshBadge() {
  const tabs = await chrome.tabs.query({});
  await chrome.action.setBadgeText({ text: String(tabs.length) });
  await chrome.action.setBadgeBackgroundColor({ color: "#3b82f6" });
}

chrome.runtime.onInstalled.addListener(() => {
  refreshBadge();
  chrome.contextMenus.create({ id: "send-link", title: "Send link to desktop", contexts: ["link"] });
});
chrome.runtime.onStartup.addListener(refreshBadge);
chrome.tabs.onCreated.addListener(refreshBadge);
chrome.tabs.onRemoved.addListener(refreshBadge);

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== "send-link" || !info.linkUrl) return;
  try {
    const reply = await chrome.runtime.sendNativeMessage("com.you.sendtodesktop", { url: info.linkUrl });
    console.log("Desktop replied", reply);
  } catch (err) {
    console.warn("Desktop app not installed or not running", err);
  }
});
```

**`popup.html`**

Not run — check before use.
```html
<!doctype html>
<html>
  <body style="min-width:220px;font-family:system-ui">
    <p id="count">...</p>
    <button id="dedupe">Close duplicate tabs</button>
    <script src="popup.js"></script>
  </body>
</html>
```

**`popup.js`**

Not run — check before use.
```js
const countEl = document.getElementById("count");

async function render() {
  const tabs = await chrome.tabs.query({});
  countEl.textContent = `${tabs.length} tabs open`;
}

document.getElementById("dedupe").addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({});
  const seen = new Set();
  const dupes = [];
  for (const t of tabs) {
    if (!t.url) continue;
    if (seen.has(t.url)) dupes.push(t.id);
    else seen.add(t.url);
  }
  if (dupes.length) await chrome.tabs.remove(dupes);
  const { closedTotal = 0 } = await chrome.storage.local.get("closedTotal");
  await chrome.storage.local.set({ closedTotal: closedTotal + dupes.length });
  render();
});

render();
```

**To run it:** go to `chrome://extensions` (or `edge://extensions`), turn on Developer mode, click **Load unpacked** and pick the folder. For Firefox, open `about:debugging`, choose This Firefox, then Load Temporary Add-on, or run `npx web-ext run`.

### Native messaging host (C#, the desktop side)
The browser starts your exe and talks to it over stdin/stdout. Each message is a **4-byte length (native byte order) followed by UTF-8 JSON**. From memory: a single message from the host to the extension may be at most 1 MB, and messages to the host up to 64 MiB (**unverified** for 2026).

Not run — check before use.
```csharp
// host.exe: dotnet new console -n SendToDesktopHost
using System.Text.Json;

using var stdin = Console.OpenStandardInput();
using var stdout = Console.OpenStandardOutput();
var lenBuf = new byte[4];

while (true)
{
    try { await stdin.ReadExactlyAsync(lenBuf); }
    catch (EndOfStreamException) { break; }          // browser closed the port
    int len = BitConverter.ToInt32(lenBuf);          // little-endian on Windows x64/ARM64
    var body = new byte[len];
    await stdin.ReadExactlyAsync(body);

    using var doc = JsonDocument.Parse(body);
    string url = doc.RootElement.GetProperty("url").GetString() ?? "";
    // Hand the URL to your running desktop app here (named pipe, see IPC note).

    byte[] reply = JsonSerializer.SerializeToUtf8Bytes(new { ok = true, received = url });
    await stdout.WriteAsync(BitConverter.GetBytes(reply.Length));
    await stdout.WriteAsync(reply);
    await stdout.FlushAsync();
}
// Never Console.WriteLine in a host: anything else on stdout corrupts the stream. Log to a file.
```

Host manifest `com.you.sendtodesktop.json`, installed by your desktop installer:

Not run — check before use.
```json
{
  "name": "com.you.sendtodesktop",
  "description": "Send to Desktop bridge",
  "path": "C:\\Program Files\\SendToDesktop\\host.exe",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://YOUR_EXTENSION_ID/"]
}
```
Register it per browser (default value of the key = full path to the JSON file):
- Chrome: `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.you.sendtodesktop`
- Edge: `HKCU\Software\Microsoft\Edge\NativeMessagingHosts\com.you.sendtodesktop`
- Firefox: `HKCU\Software\Mozilla\NativeMessagingHosts\com.you.sendtodesktop`, and the JSON uses `"allowed_extensions": ["tabtally@yourdomain"]` instead of `allowed_origins`.

Pin the extension ID in development with a `key` in the manifest (from memory), so `allowed_origins` stays valid. The host exe should forward to the real app over a named pipe ([[IPC and Background Workers]]) rather than doing the work itself.

### Firefox differences
- Add `"browser_specific_settings": { "gecko": { "id": "tabtally@yourdomain" } }`.
- **Data consent key (required for new add-ons since 2025-11-03):**
  ```json
  "browser_specific_settings": {
    "gecko": {
      "id": "tabtally@yourdomain",
      "data_collection_permissions": { "required": ["none"] }
    }
  }
  ```
  The key arrived in Firefox 139/140. Forum reports say very old Firefox versions error on it, so set `strict_min_version` with care (exact AMO requirement **unverified**).
- Firefox MV3 runs the background as an **event page** (`"background": { "scripts": ["background.js"] }`). From memory, recent Chrome ignores `scripts` when `service_worker` is present and Firefox prefers `scripts`, so one manifest with both keys may work. Test it, or generate a manifest per browser in your build (**unverified**).
- `chrome.*` mostly works in Firefox; `browser.*` is the native namespace there.

---

## Key APIs and permissions

| API | Permission | Use |
|---|---|---|
| `chrome.action` | none | Badge, title, popup, icon |
| `chrome.tabs` | `tabs` (for URLs/titles) | Query, create, remove, move tabs |
| `chrome.storage.local / .sync / .session` | `storage` | Settings. `sync` is small and quota-limited; `session` is memory-only |
| `chrome.scripting.executeScript` | `scripting` + host access | Inject a script on demand (pairs with `activeTab`) |
| `chrome.contextMenus` | `contextMenus` | Right-click items |
| `chrome.alarms` | `alarms` | Timers that survive worker shutdown. Per Chrome's docs (checked 2026-12-01) alarms fire at most once per second; missed alarms fire once on wake; `persistAcrossSessions` (Chrome 150+) keeps them across browser restarts. See [[Background Scheduling and Timers in Client Apps]] |
| `chrome.declarativeNetRequest` | `declarativeNetRequest` | Block or redirect requests with rules |
| `chrome.offscreen` | `offscreen` | Hidden DOM page for parsing, audio, clipboard |
| `chrome.sidePanel` | `sidePanel` | Persistent side UI (Chromium only) |
| `chrome.runtime.sendNativeMessage` / `connectNative` | `nativeMessaging` | Talk to your desktop app |
| `chrome.userScripts` | `userScripts` | Run user-supplied scripts (user must enable it, **unverified** details) |

**Permission rules of thumb**
- Prefer **`activeTab`**: temporary access to the current tab after the user clicks your button, with no install warning.
- Put broad host access in **`optional_host_permissions`** and request it at the moment of need with `chrome.permissions.request`.
- Adding a permission in an update can **disable the extension** until the user re-approves.

---

## Package and publish

| Store | Account and fee | Review and notes |
|---|---|---|
| **Chrome Web Store** | One-time registration fee, **US$5** (Google 2020 blog; third-party 2026 guides agree; the official page doesn't show the amount). The account email **cannot be changed** later, so use a dedicated publishing address | Upload a zip. Every submission is reviewed; paying doesn't skip review. Community reports: hours to a few days, no SLA. Remote-code violations come back as **Blue Argon** |
| **Microsoft Edge Add-ons** | **Free.** Partner Center with a personal Microsoft account or GitHub (work/school accounts not supported). Individual accounts verify faster | Same zip as Chrome. **Create new extension**, upload, submit |
| **Firefox (AMO)** | Free Mozilla account | `web-ext sign` signs listed and unlisted (self-distributed) versions. Release Firefox only installs signed add-ons. Signing can take minutes; listed add-ons can get human review later |
| **Safari** | Apple Developer Program (from memory US$99/year, **unverified**) | Convert with Xcode's Safari web extension converter, ship through the Mac App Store |

**Release steps**
1. Bump `version` in the manifest. Every store rejects a version it has seen.
2. `npm run build`, then zip the **contents** of `dist/`, not the folder.
3. Search the built output for `http://` and `https://` strings that load scripts (a bundled library pulling remote code is the usual cause of Blue Argon).
4. Write a one-line justification per permission for the store form.
5. Listing: 128x128 icon, screenshots (Chrome wants 1280x800 or 640x400, from memory), a single clear purpose, a privacy policy URL if you touch any user data, and the data-use disclosure form.
6. Firefox: `npx web-ext sign --channel=listed` with API keys from environment variables (`WEB_EXT_API_KEY`, `WEB_EXT_API_SECRET`).
7. Automate later: Chrome and Edge have publish APIs (not checked this session), and `web-ext sign` works in CI.

**Policy lines that get extensions removed:** remote code, obfuscated code (minification is fine), undisclosed data collection, ad injection, affiliate-link rewriting, selling browsing data, functionality that doesn't match the description, and "keyword spam" in listings.

## Updates
- Store-installed extensions **update automatically** (Chrome checks every few hours, from memory). You just publish a new version.
- Firefox self-distributed (unlisted) add-ons can point `browser_specific_settings.gecko.update_url` at a JSON file you host.
- Chrome on Windows and macOS blocks off-store installs except via enterprise policy, so plan on the store.
- Handle `chrome.runtime.onInstalled` with `reason === "update"` to migrate stored settings.

---

## Monetise
- **Freemium with a licence key.** Free extension, Pro unlocked by a key your server checks. Do the check server-side, because anything in the package can be read. See [[Licensing and Anti-Piracy]] and [[Free vs Pro Feature Splits]].
- **Subscription to a backend.** Sync, cloud history or AI features justify recurring money. A purely local extension rarely does.
- **Companion upsell.** A free extension is the funnel for a paid desktop app, with native messaging as the bridge.
- The Chrome Web Store has no native payments (its own payments were retired; the 2020 developer dashboard already dropped paid items, per the Chromium blog, 2020-03; exact shutdown date **unverified**). Firefox Add-ons and Edge Add-ons don't sell either. Take payment on your site: a merchant of record (Paddle, Polar, Creem, Dodo, Stripe Managed Payments) with a licence or account, or **ExtensionPay** (5% on top of your own Stripe fees; Chrome, Firefox, Edge and other Chromium browsers; one-time and subscriptions; you are the seller of record, so VAT/sales tax is your job; extensionpay.com, checked 2026-12-01). Not Lemon Squeezy: closed to new stores 2026-11-16. Full comparison, tax table and entitlement code: [[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]].
- Avoid ad injection, affiliate rewriting and selling browsing data.

---

## Feature ideas for this type
1. **Steam price watch**: badge on store pages with the historic low, from your own backend.
2. **Tab parking**: a hotkey sends all tabs in a window to a named list you can restore, with optional sync.
3. **"Send to desktop"**: right-click a link to queue it in your desktop app (a variant of the worked example below).
4. **Focus guard**: blocks chosen sites during a timer with `declarativeNetRequest`, stats in the popup. Pairs with [[Tray Utilities and Background Helpers Build Guide]].
5. **Page-to-note clipper**: saves a selection as Markdown into an Obsidian vault via `obsidian://` URIs ([[VS Code and Obsidian Plugins Build Guide]]).
6. **Download handoff**: send large downloads to a desktop download manager over native messaging, with resume and a speed limit.
7. **Twitch/YouTube chat tidy-up**: hides spam, highlights mentions (content script only).
8. **Game-wiki quick search**: a side panel that searches the wiki for the game named in the current tab.
9. **Screenshot-to-clipboard of an element** using `chrome.tabs.captureVisibleTab` plus cropping.
10. **Download router**: rename and route downloads by site with `chrome.downloads.onDeterminingFilename`.

## Good existing examples to study
- **Bitwarden browser extension** (open source): native messaging, autofill, MV3 migration.
- **uBlock Origin Lite**: how a big extension lives with `declarativeNetRequest`.
- **Dark Reader**: content-script styling at scale.
- **Refined GitHub**: many small DOM features in one codebase.
- **Augmented Steam**: Steam store enhancements (the price-watch pattern).

## Worked example
**Build a small real one end to end: "Save to Desktop Notes", a click-to-save extension for your own C# notes / reading-list app.** The user clicks the toolbar button (or presses a shortcut) on any page. The extension reads the page title, URL and current text selection, and sends them over native messaging to the desktop app, which files them in a "Read later" list. No content script on page load, no broad host permissions, and the desktop app decides what to accept.

1. **Extension:** `activeTab` + `scripting` + `nativeMessaging` only. No content script runs until the click.
2. **Host exe:** a thin console app that checks the message shape and forwards it over a named pipe to the running notes app.
3. **Notes app:** validates the URL and sizes, de-duplicates, stores the clip and shows a small "Saved" toast.
4. **Installer:** writes the host manifest and registry keys for Chrome, Edge and Firefox; uninstaller removes them.
5. **Test:** load unpacked, copy the extension ID into `allowed_origins`, click on a test page you control.

Not run — check before use.
```json
{
  "manifest_version": 3,
  "name": "Save to Desktop Notes",
  "version": "0.1.0",
  "description": "Saves this page and your selection to your desktop notes app when you click.",
  "action": { "default_title": "Save to Desktop Notes" },
  "background": { "service_worker": "background.js" },
  "permissions": ["activeTab", "scripting", "nativeMessaging"],
  "commands": { "_execute_action": { "suggested_key": { "default": "Ctrl+Shift+S" } } },
  "browser_specific_settings": { "gecko": { "id": "clip@yourdomain", "data_collection_permissions": { "required": ["none"] } } }
}
```
(`commands._execute_action` gives a keyboard shortcut that also grants `activeTab`.)

Not run — check before use.
```js
// background.js
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url) return;
  const url = new URL(tab.url);
  if (url.protocol !== "https:" && url.protocol !== "http:") return badge(tab.id, "!");
  const [{ result: selection = "" } = {}] = await chrome.scripting.executeScript({
    target: { tabId: tab.id, allFrames: false },     // top frame only
    func: () => String(window.getSelection() ?? "").slice(0, 4000),
  });
  let reply;
  try {
    reply = await chrome.runtime.sendNativeMessage("com.you.notes", {
      type: "saveClip", url: url.href, title: (tab.title ?? "").slice(0, 300), selection,
    });
  } catch {
    return badge(tab.id, "off");                     // host missing or notes app not running
  }
  badge(tab.id, reply?.ok ? "✓" : "x");
});

async function badge(tabId, text) {
  await chrome.action.setBadgeText({ tabId, text });
  setTimeout(() => chrome.action.setBadgeText({ tabId, text: "" }), 3000);
}
```

Not run — check before use.
```csharp
// NotesHost/Program.cs - native messaging host. Forwards to the notes app over a named pipe.
using System.IO.Pipes;
using System.Text.Json;

var stdin = Console.OpenStandardInput();
var stdout = Console.OpenStandardOutput();
var len = new byte[4];
while (true)
{
    try { await stdin.ReadExactlyAsync(len); } catch (EndOfStreamException) { return; }
    int n = BitConverter.ToInt32(len);
    if (n <= 0 || n > 64 * 1024) return;                 // refuse silly sizes
    var body = new byte[n];
    await stdin.ReadExactlyAsync(body);

    byte[] reply;
    try
    {
        using var pipe = new NamedPipeClientStream(".", "YourNotes.Clip", PipeDirection.InOut,
            PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
        await pipe.ConnectAsync(2000);
        await pipe.WriteAsync(BitConverter.GetBytes(n)); await pipe.WriteAsync(body);
        await pipe.ReadExactlyAsync(len);
        reply = new byte[BitConverter.ToInt32(len)];
        await pipe.ReadExactlyAsync(reply);
    }
    catch { reply = JsonSerializer.SerializeToUtf8Bytes(new { ok = false, error = "notes-offline" }); }

    await stdout.WriteAsync(BitConverter.GetBytes(reply.Length));
    await stdout.WriteAsync(reply);
    await stdout.FlushAsync();
}
```
The notes app owns the decisions: it accepts only `http`/`https` URLs, caps title and selection length, treats the selection as plain text (never HTML it will render), de-duplicates by URL, and rate-limits requests so a misbehaving page can't flood the list. The pipe uses `PipeOptions.CurrentUserOnly` so other users on the PC cannot connect ([[IPC and Background Workers]]).

Not run — check before use.
```powershell
# Installer step (per-user). The JSON path is the default value of each key.
$json = "$env:LOCALAPPDATA\YourNotes\com.you.notes.json"
foreach ($k in 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.you.notes',
               'HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\com.you.notes',
               'HKCU:\Software\Mozilla\NativeMessagingHosts\com.you.notes') {
  New-Item -Path $k -Force | Out-Null
  Set-Item -Path $k -Value $json
}
# Firefox needs its own JSON with "allowed_extensions": ["clip@yourdomain"]; point the Mozilla key at that file.
```
**What to check before publishing:** the store listing says "requires the YourNotes desktop app"; the privacy policy says clips go only to the local app; reviewers can test it, so give them a demo build or a video. The same native-messaging pattern powers autofill extensions; if you ever fill forms, read [[Browser Extension Autofill and Pitfalls]] first for iframe, subdomain and clickjacking traps.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Permissions | Minimum set; broad host access only as `optional_host_permissions` requested at the moment of need; every permission has a one-line justification in the listing |
| Performance | Content scripts only where needed (`matches` narrow, or injected on click); no measurable page-load cost (check with the Performance panel); service worker wakes briefly and sleeps |
| UI isolation | Injected UI lives in a **shadow root** so page CSS cannot break it and it cannot break the page; z-index and focus handling tested on heavy sites |
| State | Nothing important in service-worker globals; settings in `storage.sync` (small) or `storage.local`; transient state in `storage.session` |
| Cross-browser | Same codebase builds for Chrome, Edge and Firefox (and Safari if relevant); feature-detects `sidePanel`, `offscreen` and other Chromium-only APIs |
| Onboarding | `onInstalled` opens a welcome page that shows the one thing to do first; pin-the-icon hint |
| Accessibility | Popup and side panel keyboard-navigable, labelled controls, visible focus, respects dark mode (`prefers-color-scheme`) |
| Privacy | Data-use disclosure accurate; Firefox `data_collection_permissions` set; privacy policy URL; no analytics without consent |
| Reliability | Survives service-worker restarts, browser restarts and extension updates (settings migration in `onInstalled` with `reason === "update"`) |
| Tests | Unit tests for logic; Playwright end-to-end test that loads the unpacked extension |

## What the best extensions do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Zero-config value on install | uBlock Origin Lite, Dark Reader | The best extensions work before the user opens settings |
| Inline UI exactly where the user types | Grammarly, password managers | Meet users in the page, not in a popup |
| One-click capture to a service | Notion Web Clipper, Raindrop, Pocket | Capture is the hook; the service is the product |
| Side panel workspace | Chromium side-panel AI assistants, reading tools | A persistent panel beats a popup that closes on blur |
| Per-site controls from the toolbar | uBlock Origin, Dark Reader | Users want "off on this site" in one click |
| Keyboard shortcuts (`commands`) | Vimium, Video Speed Controller | Power users stay for shortcuts |
| Developer insight overlays | React DevTools, Wappalyzer | DevTools panels are a niche with loyal users |
| Native app handoff | Bitwarden, 1Password, download managers | Native messaging unlocks features the browser cannot |
| Transparent monetisation | Raindrop (Pro sync), Grammarly (premium) | Paid backend features; never affiliate hijacking |

## Cross-browser builds with WXT (recommended scaffold)
**WXT** (Vite-based) generates MV3 manifests per browser, handles hot reload and zips for each store. **Plasmo** is an alternative. Framework names and commands from memory (**unverified** current versions).

Not run — check before use.
```bash
npx wxt@latest init my-ext      # pick React, Vue, Svelte or vanilla
cd my-ext && npm install
npm run dev                     # launches Chrome with the extension loaded and hot reload
npm run dev:firefox
npm run zip && npm run zip:firefox   # store-ready zips (Firefox also gets a sources zip for review)
```
```ts
// entrypoints/background.ts  (WXT: file-based entrypoints)
export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(({ reason }) => {
    if (reason === "install") browser.tabs.create({ url: browser.runtime.getURL("/welcome.html") });
  });
});
```
WXT exposes a `browser` global that works in Chrome and Firefox, so code stays promise-based on both.

## Content-script UI in a shadow root
Not run — check before use.
```ts
// content.ts — injected on click with chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] })
(() => {
  if (document.getElementById("my-ext-host")) return;             // already injected
  const host = document.createElement("div");
  host.id = "my-ext-host";
  host.style.cssText = "all: initial; position: fixed; z-index: 2147483647; right: 16px; bottom: 16px;";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      .card { font: 14px/1.4 system-ui, sans-serif; color: #111827; background: #fff; border-radius: 12px;
              box-shadow: 0 8px 30px rgba(0,0,0,.18); padding: 12px 14px; width: 280px; }
      @media (prefers-color-scheme: dark) { .card { background: #1f2937; color: #f9fafb; } }
      button { font: inherit; border: 0; border-radius: 8px; padding: 6px 10px; cursor: pointer; background: #2563eb; color: #fff; }
      button:focus-visible { outline: 2px solid #93c5fd; outline-offset: 2px; }
    </style>
    <div class="card" role="dialog" aria-label="Saved">
      <div class="msg"></div>
      <button class="close" aria-label="Close">Close</button>
    </div>`;
  root.querySelector(".msg")!.textContent = `Saved: ${document.title}`;   // textContent: page data is untrusted
  root.querySelector(".close")!.addEventListener("click", () => host.remove());
  document.documentElement.appendChild(host);
  setTimeout(() => host.remove(), 4000);
})();
```
The static `innerHTML` contains no page data; all page-derived strings go through `textContent`. Closed shadow roots stop page scripts from reaching into your UI easily (not a security boundary against a hostile page, but good isolation).

## Side panel (Chromium) with a typed message bus
Not run — check before use.
```json
// manifest excerpt
{ "permissions": ["sidePanel", "storage", "activeTab", "scripting"],
  "side_panel": { "default_path": "sidepanel.html" },
  "action": { "default_title": "Open panel" } }
```
```ts
// background.ts
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);

type Msg = { type: "getSelection" } | { type: "summarise"; text: string };
chrome.runtime.onMessage.addListener((msg: Msg, sender, sendResponse) => {
  if (msg.type === "getSelection") {
    chrome.tabs.query({ active: true, currentWindow: true }).then(async ([tab]) => {
      if (!tab?.id) return sendResponse({ text: "" });
      const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => getSelection()?.toString() ?? "" });
      sendResponse({ text: (res?.result as string).slice(0, 20_000) });
    });
    return true;                                     // keep the channel open for the async response
  }
});
```
Firefox has `sidebar_action` instead of `side_panel`; feature-detect `chrome.sidePanel` and fall back to a popup.

## End-to-end test with Playwright
Not run — check before use.
```ts
// e2e/extension.spec.ts — npm i -D @playwright/test
import { test, expect, chromium } from "@playwright/test";
import path from "node:path";

test("popup saves the page", async () => {
  const ext = path.resolve("dist/chrome-mv3");
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",                            // new headless mode supports extensions (from memory)
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  });
  let [sw] = ctx.serviceWorkers();
  if (!sw) sw = await ctx.waitForEvent("serviceworker");
  const extId = new URL(sw.url()).host;
  const page = await ctx.newPage();
  await page.goto(`chrome-extension://${extId}/popup.html`);
  await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
  await ctx.close();
});
```

## Second worked example: SaaS side panel with OAuth sign-in (web/SaaS companion)
A different kind of project: the browser companion for a SaaS product (a CRM, research tool or AI assistant). The side panel shows the user's workspace, saves the current page to their account, and signs in with **OAuth PKCE via `chrome.identity.launchWebAuthFlow`** (no passwords typed into the extension, no client secret shipped).

Not run — check before use.
```ts
// auth.ts (background/service worker)
const CLIENT_ID = "acme-extension";                      // public client registered with your auth server
const AUTH = "https://auth.acme.example";
const REDIRECT = chrome.identity.getRedirectURL("cb");    // https://<extension-id>.chromiumapp.org/cb — register it server-side

function b64url(bytes: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function signIn() {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const state = crypto.randomUUID();
  const url = `${AUTH}/authorize?` + new URLSearchParams({
    response_type: "code", client_id: CLIENT_ID, redirect_uri: REDIRECT, scope: "clips:write profile",
    code_challenge: challenge, code_challenge_method: "S256", state,
  });
  const result = await chrome.identity.launchWebAuthFlow({ url, interactive: true });
  const back = new URL(result!);
  if (back.searchParams.get("state") !== state) throw new Error("state mismatch");
  const code = back.searchParams.get("code")!;
  const tokenRes = await fetch(`${AUTH}/token`, { method: "POST", body: new URLSearchParams({
    grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: CLIENT_ID, code_verifier: verifier }) });
  if (!tokenRes.ok) throw new Error(`token ${tokenRes.status}`);
  const tokens = await tokenRes.json();
  await chrome.storage.session.set({ access: tokens.access_token });          // memory-only, cleared on browser exit
  await chrome.storage.local.set({ refresh: tokens.refresh_token });          // or keep refresh server-side (cookie) if you can
}

export async function saveCurrentPage() {
  const { access } = await chrome.storage.session.get("access");
  if (!access) return signIn().then(saveCurrentPage);
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const r = await fetch("https://api.acme.example/v1/clips", {
    method: "POST",
    headers: { authorization: `Bearer ${access}`, "content-type": "application/json" },
    body: JSON.stringify({ url: tab.url, title: tab.title }),
  });
  if (r.status === 401) { await chrome.storage.session.remove("access"); return signIn().then(saveCurrentPage); }
}
```
Needs the `identity` permission and `host_permissions` for `https://api.acme.example/*` and `https://auth.acme.example/*` only. `chrome.identity.launchWebAuthFlow` exists in Chrome and Edge; Firefox supports `browser.identity.launchWebAuthFlow` with its own redirect domain (from memory, **unverified** details). Treat the refresh token as sensitive: short lifetimes, rotation and server-side revocation ([[Auth Protocols OAuth OIDC JWT and Passkeys]]). Listing must disclose that page URLs are sent to your service.

## Common AI mistakes on browser extensions
1. **Writing Manifest V2** (`background.persistent`, `browser_action`, blocking `webRequest`) for Chrome; MV2 is gone from Chrome stable.
2. **Keeping state in service-worker globals**, lost when Chrome kills the worker after ~30 s idle.
3. **`<all_urls>` host permissions** for a feature that works with `activeTab`.
4. **Loading scripts from a CDN** (remote code) in popups or content scripts.
5. **`innerHTML` with page or user data** in injected UI.
6. **Not returning `true`** from `onMessage` listeners that respond asynchronously.
7. **`setInterval` in the service worker** instead of `chrome.alarms`.
8. **Injecting styles into the page globally** instead of a shadow root, breaking site layouts.
9. **Forgetting the Firefox `data_collection_permissions` key** for new AMO submissions.
10. **Adding a permission in an update** without planning for the extension being disabled until users re-approve.

---

## Pitfalls
- **The service worker dies** after about 30 s idle (timing from memory). Globals vanish. Put state in `chrome.storage` and register listeners at the top level, not inside async callbacks.
- **`setTimeout` in the worker is unreliable** for long waits. Use `chrome.alarms`.
- **No remote code in MV3.** No `eval`, no script tags pointing at your CDN. Fetching data is fine.
- **Content scripts run in an isolated world.** They see the page DOM, not the page's JS variables. Use `world: "MAIN"` injection only when you must, and never trust page data.
- **Native host prints to stdout** and breaks the protocol. Log to a file.
- **Permission creep** forces re-consent and disables the extension for users who don't notice.
- **Store review is opaque.** Keep code readable. Obfuscation gets rejected.
- **Edge and Chrome listings drift.** Ship both from the same CI job.
- **Firefox data-consent key missing** blocks new AMO uploads since 2025-11-03.
- **Injected UI without a shadow root** gets restyled by the page and leaks your styles into it.
- **Async `onMessage` responses** need `return true` (or a promise-returning listener in browsers that support it).
- **Auth tokens in `storage.local`** persist on disk; prefer `storage.session` for access tokens.
- **Chromium-only APIs** (`sidePanel`, `offscreen`) need fallbacks for Firefox.

## Checklist
- [ ] MV3 manifest, version bumped, icons 16/48/128
- [ ] No globals relied on in the service worker; alarms instead of long timers
- [ ] Minimum permissions; broad host access optional
- [ ] Built output scanned for remote script URLs
- [ ] Firefox `gecko.id` and `data_collection_permissions` set
- [ ] Privacy policy and data disclosure match what the code does
- [ ] Native host manifest and registry keys written by the desktop installer, removed on uninstall
- [ ] Tested in Chrome, Edge and Firefox release builds
- [ ] Injected UI in a shadow root; page data rendered with `textContent`
- [ ] Builds for Chrome, Edge and Firefox from one codebase (WXT or equivalent)
- [ ] Playwright test loads the unpacked extension
- [ ] Welcome page on install; settings migration on update
- [ ] OAuth via `launchWebAuthFlow` (if accounts); no client secret in the package

## Quick reference
| Task | Command or place |
|---|---|
| Load unpacked | `chrome://extensions` > Developer mode > Load unpacked |
| Firefox dev run | `npx web-ext run` |
| Firefox lint | `npx web-ext lint` |
| Firefox sign | `npx web-ext sign --channel=listed` |
| Inspect service worker | `chrome://extensions` > "service worker" link on the card |
| Native host logs | Start Chrome with `--enable-logging --v=1` (from memory) |

## FAQ
**How much does publishing cost?**
Chrome Web Store: a one-time US$5 developer registration. Edge Add-ons and Firefox AMO: free. Safari needs the Apple Developer Program (US$99/year, **unverified** for 2026).

**How long does Chrome review take?**
Usually hours to a few days with no guaranteed time. Broad host permissions, `<all_urls>`, `nativeMessaging` or new permissions in an update tend to slow it; trimming permissions is the fastest fix.

**Can the extension download and run code from my server?**
No. MV3 bans remotely hosted code; you can fetch data (JSON, images) but every script must be in the package. The only routes for arbitrary code are `chrome.userScripts` (user-enabled) and the Debugger API.

**Why did my extension get disabled after an update?**
You added a permission that shows a new warning, so Chrome disables it until the user re-approves. Ask for new access with `optional_permissions` and `chrome.permissions.request` instead.

**Can users install it from my website instead of the store?**
Not on Chrome or Edge for Windows/macOS outside enterprise policy. Firefox allows signed self-hosted (unlisted) add-ons with an `update_url`.

**How do I sell a Pro tier?**
Take payment on your site (a merchant of record such as Paddle or Polar, or ExtensionPay on your own Stripe account), issue a licence or account entitlement, check it on your server ([[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]]). Anything inside the extension can be read, so never trust a client-only check ([[Licensing and Anti-Piracy]]).

**Do I need a privacy policy?**
Yes if you handle any user data (including URLs or page content), and the Chrome data-use form must match the code. Any extension that reads page content or handles logins always needs one.

**How do I test on all three browsers in CI?**
Build once, run `web-ext lint` for Firefox, and use Playwright with a persistent Chromium context loading the unpacked extension (`--load-extension`) for smoke tests.
**Which framework should I start with?**
WXT for most new extensions (cross-browser builds, hot reload, zips per store). Plain Vite or no bundler is fine for tiny extensions.

**How do users sign in to my service from the extension?**
`chrome.identity.launchWebAuthFlow` with OAuth PKCE and a public client ID. Never collect passwords in the popup.

**Can I test extensions in CI?**
Yes: Playwright's persistent Chromium context with `--load-extension`, plus unit tests for logic. Firefox can be driven with `web-ext run` for manual checks.

---

## Unverified / changes fast
- Chrome Web Store fee amount (US$5 per 2020 blog and 2026 third-party guide; not shown on the official page as fetched).
- Firefox `data_collection_permissions` minimum version AMO enforces.
- Whether one manifest with both `service_worker` and `scripts` loads cleanly in current Chrome and Firefox.
- Native messaging size limits, service-worker idle timeout, alarm minimum period.
- Safari developer fee.
- WXT commands and current major version; Playwright headless extension support details.
- Firefox `identity.launchWebAuthFlow` redirect handling; service-worker idle timeout length.

## Real-world references
- [[Template - Chrome MV3 Extension]] — the AI Build Kit starter for this guide.
- [[Reference Repos - Security and Password Apps]] — Bitwarden's open-source browser client and other autofill code to study.
- [[Reference Repos - Websites and Web Apps]] — front-end repos with good extension-style tooling.
- [[Platform Policies and Guidelines Directory]] — Chrome Web Store, Edge and AMO policy links.
- [[Postmortems - Supply Chain and Update Failures]] — hijacked-extension incidents and what they teach.
- Chrome extensions docs: https://developer.chrome.com/docs/extensions
- Native messaging (Chrome): https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging
- Firefox Extension Workshop: https://extensionworkshop.com/

## Sources
- https://developer.chrome.com/docs/webstore/register — registration needs a one-time payment; email can't be changed (checked 2026-11).
- https://blog.chromium.org/2020/03/new-developer-dashboard-and.html?m=0 — US$5 fee amount (2020).
- https://extensionbooster.net/blog/chrome-web-store-developer-registration-fee-2026-guide/ — third-party, says still US$5 in 2026 (checked 2026-11).
- https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements — remote code ban, Debugger and User Scripts API exceptions (checked 2026-11).
- https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code — Blue Argon violations, check built output (checked 2026-11).
- https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/ — Firefox data consent key (checked 2026-11).
- https://blog.mozilla.org/addons/2025/05/09/new-extension-data-consent-experience-now-available-in-firefox-nightly/ — requirement from 2025-11-03 for new extensions.
- https://discourse.mozilla.org/t/do-older-firefox-versions-ignore-data-collection-permissions/145985 — version compatibility questions.
- https://flaviocopes.com/chrome-web-store-publish/ and https://dev.to/uncle_drew/how-to-publish-your-browser-extension-on-the-chrome-web-store-2kge — publishing walkthroughs.
- https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account and https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/publish-extension — Edge account and submission.
- https://support.mozilla.org/kb/add-on-signing-in-firefox, https://github.com/mozilla/web-ext/, https://wiki.mozilla.org/Add-ons/Extension_Signing — Firefox signing.
- https://wxt.dev/ — WXT framework (from memory, not re-fetched 2026-12-01).
- https://developer.chrome.com/docs/extensions/reference/api/sidePanel — side panel API (from memory).
- https://developer.chrome.com/docs/extensions/reference/api/identity — `launchWebAuthFlow` (from memory).
- https://playwright.dev/docs/chrome-extensions — testing extensions with Playwright (from memory).

## Related
- [[Browser Extension Autofill and Pitfalls]] — autofill security
- [[IPC and Background Workers]] — the named pipe between the native host and the desktop app
- [[IPC and Background Workers]] — host exe to desktop app
- [[Licensing and Anti-Piracy]] · [[Free vs Pro Feature Splits]] · [[Monetisation and Payments]] · [[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]]
- [[Web Apps and PWAs Build Guide]] · [[VS Code and Obsidian Plugins Build Guide]]
- [[App Types Playbook MOC]]
