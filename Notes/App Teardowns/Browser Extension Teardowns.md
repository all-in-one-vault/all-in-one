---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, teardown, browser-extension, chrome, firefox]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of the browser extensions people keep installed (uBlock Origin and uBO Lite, Dark Reader, Grammarly/Superhuman, Tampermonkey and Violentmonkey, SponsorBlock and Return YouTube Dislike, Momentum, Raindrop.io, OneTab) plus Honey as the cautionary tale, with business models, permission footprints, MV3 survival lessons, hook features, a quality bar, and MV3 recipes for per-site toggles, a toolbar badge and an honest affiliate disclosure, applied to a reading-time extension and a Discord companion extension."
use-when: ["building or monetising a Chrome, Edge or Firefox extension", "deciding which permissions an extension really needs", "designing a toolbar popup, per-site toggle or new-tab extension", "planning an extension business model without affiliate or data tricks", "porting a Manifest V2 idea to Manifest V3"]
stack: [chrome-extension, mv3, firefox, typescript, javascript]
level: intermediate
---

# Browser Extension Teardowns

> [!summary] TL;DR
> - **Extensions that last do one job with zero setup** (uBlock Origin, Dark Reader) and give a **one-click "off on this site"** control in the toolbar.
> - **Permissions are the product's trust budget.** "Read and change all your data on all websites" is accepted only when the value is obvious (ad blocking, dark mode, password managers). Everything else should use `activeTab` and optional permissions.
> - **Manifest V3 reshaped the category.** Chrome disabled MV2 extensions in 2024–2025; uBlock Origin was removed from Chrome and replaced by the more limited uBlock Origin Lite. Design for `declarativeNetRequest`, short-lived service workers and no remote code.
> - **Business models that age well:** donations/one-time for utilities, paid sync or cloud (Raindrop Pro, Momentum Plus), freemium with a real backend (Grammarly). **Business models that blow up:** hidden affiliate swaps and selling browsing data (Honey, many acquired extensions).
> - Chrome Web Store policy since 2025: affiliate links, codes or cookies may only be applied with **clear disclosure and a user action**; enforcement started 2025-06-10.
> - The extension is often the **front door to a bigger product** (Grammarly, password managers, Raindrop): the popup is small, the account and backend are the business.

## Use this note when

- You are about to build a Chrome/Edge/Firefox extension and want to know which successful extensions to copy and which to avoid.
- You need a permission plan, a popup layout or a monetisation model for an extension.
- You are building a companion extension for another product (a SaaS, a game tool, a Discord bot dashboard).
- **Read instead:** how to build one → [[Browser Extensions Build Guide]] and [[Template - Chrome MV3 Extension]]; testing → [[Browser Extension End-to-End Testing]]; password-manager autofill security → [[Browser Extension Autofill and Pitfalls]]; plugin architectures in general → [[Plugin and Extension Architectures]]; extension retention measurement → [[Measuring Retention for Desktop Utilities]].

**Block order:** What it is · Who uses it · Business model & price · Core loop · Hook features (with psychology) · Permissions footprint · Onboarding · UI look · Tech stack · What to steal · What to avoid. Marks: (v) verified on an official page, (3p) third-party source, (gk) general knowledge, **unverified**. Checked 2026-12-01.

---

## Comparison table

| Extension | Job | Business model | Permission footprint | Top hook | Psychology |
|---|---|---|---|---|---|
| uBlock Origin / uBO Lite | Block ads and trackers | Free, donations declined; open source (gk) | Broad (all sites) — accepted because value is obvious | Works instantly, fast, low memory | Relief; competence |
| Dark Reader | Dark mode for every site | Free on Firefox; paid/donation prompts on some stores (gk, **unverified**) | All sites | Per-site toggle in the popup | Comfort; autonomy |
| Grammarly (Superhuman suite) | Writing suggestions | Freemium; Pro ~$12/mo billed yearly (3p, 2025-10) | All sites + account | Inline underline where you type | Competence; social image |
| Tampermonkey / Violentmonkey | Run user scripts | Free (Tampermonkey closed source; Violentmonkey open source) (gk) | All sites, user scripts | Infinite customisation by community scripts | IKEA effect; autonomy |
| SponsorBlock | Skip sponsor segments on YouTube | Free, open source, crowdsourced (gk) | YouTube only | Auto-skip + community submissions | Reciprocity; contribution |
| Return YouTube Dislike | Restore dislike counts | Free, crowdsourced estimates (gk) | YouTube only | Shows a number users missed | Curiosity; fairness |
| Momentum | New-tab dashboard | Freemium; Plus subscription (gk, price **unverified**) | New tab override | Daily photo + focus + to-do | Habit cue; aesthetics |
| Raindrop.io | Bookmarks | Freemium; Pro yearly (gk, price **unverified**) | `activeTab` + optional | Save in one click, find later with search | Endowment; reduced effort |
| OneTab | Collapse tabs into a list | Free (gk) | Tabs | One click frees memory | Relief; control |
| Honey (PayPal) | Coupons | Affiliate commissions | All shopping sites | Auto-apply coupons at checkout | Loss aversion ("don't overpay") — and the cautionary tale |

---

## uBlock Origin and uBlock Origin Lite

**What it is.** Wide-spectrum content blocker by Raymond Hill (gorhill). uBlock Origin (uBO) uses filter lists and dynamic filtering; uBlock Origin Lite (uBOL) is the MV3 version built on `declarativeNetRequest` (DNR).

**Who uses it.** Tens of millions of users before Chrome's MV2 shutdown (gk); privacy-minded users; Firefox users who kept full uBO.

**Business model & price.** Free, open source (GPLv3), and famously declines donations (gk). No business; this is a craft project. The lesson for paid products is the **performance and trust bar** it sets.

**MV3 status (3p, checked 2026-12-01).** Chrome's move to Manifest V3 led to uBO being disabled and removed from the Chrome Web Store during 2024–2025, with early-March 2025 updates disabling remaining installs. uBOL is the MV3 successor; it works but drops features (for example dynamic filtering and some cosmetic filtering depth). Firefox supports both MV2 and MV3, and full uBO remains available there.

**Core loop.** *Install* → ads vanish on the next page load → *Reward:* faster, cleaner pages, a blocked-count badge → *Investment:* custom filters, per-site rules.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Zero-config default lists | Value in the first page load | Immediate reward |
| Big power button in the popup, per site | Fix breakage instantly | Control; trust |
| Blocked count on the toolbar badge | Visible proof of work | Competence; "it's doing something" |
| Element picker ("block this element") | Users fix annoyances themselves | Autonomy; IKEA effect |
| Logger for advanced users | Experts can debug | Mastery |
| uBOL's "basic / optimal / complete" filtering modes per site | Users choose how much access to grant | Autonomy; permission honesty |

**Permissions footprint.** Full uBO needs broad host access. uBOL ships with the ability to work with no broad host permission in its basic mode and asks for more per site for stronger filtering (gk). That is the MV3-era pattern: **start narrow, escalate with consent**.

**Onboarding.** None needed; an optional dashboard for lists.

**UI look.** Dense, utilitarian popup; big power icon; numbers. Nobody minds because it works.

**Tech stack (gk).** JavaScript; static filter lists compiled to DNR rulesets in uBOL; WebAssembly in parts of uBO historically.

**What to steal.**
- **Per-site on/off** as the main popup control. **S**.
- **Badge count** for an always-running extension. **S**.
- **Tiered permission modes** in MV3: work with `activeTab` first; request host permissions per site via `chrome.permissions.request`. **M**.
- **Performance pride:** publish memory/CPU numbers.

**What to avoid.** Copying uBO's dense advanced UI for a mainstream audience; hide experts' tools behind "Advanced".

---

## Dark Reader

**What it is.** Generates a dark theme for any website by analysing and inverting styles. Open source (MIT, gk).

**Who uses it.** People who work at night, people with light sensitivity, developers.

**Business model & price.** Free and open source; the project has asked for payment or donations on some stores (gk, **unverified** — check the current store listing). Corporate use licensing has been mentioned on its site (gk, **unverified**).

**Core loop.** Toggle on → every site turns dark → occasional broken site → per-site toggle or "site list" fix.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Global on/off + "this site" toggle | Instant control | Autonomy |
| Brightness, contrast, sepia sliders | Personalisation | Ownership |
| Auto by system theme or time | Set and forget | Default effect |
| Community-maintained fixes for specific sites | Broken sites get fixed for everyone | Collective effort |

**Permissions footprint.** All sites (it must read and change pages). Accepted because the value is visible on every page.

**UI look.** Compact dark popup, big toggle, sliders, a site switch at the top (gk).

**Tech stack (gk).** TypeScript; content scripts that compute and inject CSS; dynamic theme engine that watches style changes.

**What to steal.**
- **"Automation" presets** (system theme, time of day, location). **S**.
- **Shipping a fixes file** (site-specific overrides) that updates with the extension, not from remote code (MV3 bans remote code). **M**.
- **Explaining the permission in the store description** in one plain sentence.

**What to avoid.** Heavy DOM observation on every page with no throttling; it can slow complex web apps. Provide a per-site "static" mode.

---

## Grammarly (Superhuman suite)

**What it is.** AI writing assistant that underlines issues and suggests rewrites in text fields across the web. In October 2025 the parent company rebranded as **Superhuman**, bundling Grammarly, Superhuman Mail and Coda; the Grammarly product keeps its name (3p, checked 2026-12-01).

**Who uses it.** Students, professionals, non-native English writers, teams.

**Business model & price (3p, 2025-10).** Freemium. Pro reported at **$12/month billed annually**; Business at **$33/month billed annually** including Superhuman Mail. Check current prices; bundles changed with the rebrand.

**Core loop.** Type anywhere → underline appears → click → accept suggestion → *reward:* better text, a score → *investment:* personal dictionary, style settings, account.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Inline underline where you type | Zero context switch | Reduced effort; Fitts's law |
| Free tier catches basics; premium suggestions shown but locked | The free product demonstrates premium value constantly | Loss aversion; curiosity |
| Weekly writing stats email | Progress and comparison ("more productive than 80% of users") | Competence; social comparison |
| Tone detector | Social anxiety relief | Social image |
| Works in Docs, email, Slack, etc. | Habit across contexts | Ubiquity |

**Permissions footprint.** All sites + sends text to servers for analysis. That's a big ask; Grammarly leans on enterprise security pages, SOC reports and admin controls (gk). Many companies block it by policy anyway.

**Onboarding (gk).** Account first (required for the service), quick goals questionnaire (audience, formality), then a demo document.

**UI look.** Green brand circle in the corner of text fields; card popovers with the suggestion and an accept button; sidebar for full documents.

**Tech stack (gk).** TypeScript extension; content scripts with careful text-field integration (contenteditable, textarea, rich editors); server-side NLP/LLM.

**What to steal.**
- **Meet users where they type**: a small anchored icon near the focused field, not a popup they must open. **M–L** (rich editors are hard).
- **Locked premium suggestions visible in context** — honest when the free tier still works. **M**.
- **Weekly value email** with real stats. **S**.

**What to avoid.** Asking for broad access *and* sending page text to servers without a crisp data story; injecting UI into password fields or banking pages (exclude sensitive fields and domains).

---

## Tampermonkey and Violentmonkey

**What they are.** User script managers: install small community scripts that change websites. Tampermonkey is closed source and the most installed (gk); Violentmonkey is open source.

**Who uses them.** Power users, people fixing annoying sites, gamers using web tools, people automating workflows.

**Business model.** Free; Tampermonkey accepts donations (gk).

**MV3 note.** MV3's ban on remotely hosted code collides with user scripts. Chrome added a `chrome.userScripts` API that requires users to enable developer mode or a specific toggle for the extension (gk, details changed during 2024–2025 — check Chrome docs). Lesson: **platform policy can change your onboarding overnight**.

**Hook features.** One-click install of scripts from community sites (Greasy Fork, OpenUserJS); per-script enable; auto-updates; script editor.

**What to steal.** If your product has a "power user" audience, a **script or snippet layer** (with clear warnings) creates a community that builds features for you — compare Raycast and Obsidian plugins in [[Productivity and Launcher Teardowns]].

**What to avoid.** Letting users run arbitrary code with your extension's privileges without a warning; malicious scripts are a real vector.

---

## SponsorBlock and Return YouTube Dislike

**What they are.** Crowdsourced YouTube extensions. SponsorBlock lets users mark sponsor segments that are then auto-skipped for everyone; Return YouTube Dislike shows estimated dislike counts after YouTube hid them in 2021 (gk).

**Business model.** Free, open source, donation-supported (gk). Both have public APIs and databases others build on.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Auto-skip with a small "skipped sponsor" toast + undo | Benefit is felt and controllable | Control; relief |
| Submitting segments, voting, leaderboards of contributors | Users become contributors | Reciprocity; status |
| Shows a number YouTube removed | Restores a missing signal | Curiosity; fairness |
| Public API | Other apps integrate it | Network effect |

**Permissions footprint.** YouTube domains only — **narrow scope builds trust**.

**What to steal.**
- **Undo toasts** after automatic actions. **S**.
- **Crowdsourced data with voting** to keep quality up. **M–L** (needs a backend and anti-abuse; see [[Community and Moderation Psychology]]).
- **Scope to one site** if your job is about one site.

**What to avoid.** Presenting estimates as facts — Return YouTube Dislike labels its numbers as estimates (gk).

---

## Momentum

**What it is.** A new-tab page with a daily photo, greeting, focus question, to-do list and links (gk).

**Business model.** Freemium; Momentum Plus subscription adds integrations, themes and more (gk, price **unverified**).

**Core loop.** Open a new tab (dozens of times a day) → see focus and to-dos → *reward:* beautiful photo, calm → *investment:* to-dos, links, settings.

**Hook features.** The **new tab is a built-in habit cue** (every new tab is a trigger); daily focus question; quotes; weather; Plus integrations with task apps.

**Permissions footprint.** New tab override; optional permissions for integrations.

**What to steal.** If your product benefits from a daily glance, a **new-tab companion** is a strong cue — but Chrome shows a warning when an extension overrides the new tab, and users are sensitive about it. Make it opt-in or provide a lightweight "dashboard" page instead. **M**.

**What to avoid.** Hijacking the new tab silently or changing search engines — Chrome Web Store policy forbids unexpected settings changes (gk).

---

## Raindrop.io

**What it is.** A bookmark manager with collections, tags, full-text search (Pro) and apps on all platforms (gk).

**Business model.** Freemium; Pro yearly subscription for full-text search, permanent copies, backups (gk, price **unverified**).

**Hook features.** One-click save from the toolbar with automatic title/cover; collections; search; highlights; cross-device apps.

**Permissions footprint.** `activeTab` for the current page when you click; broader permissions optional.

**What to steal.**
- **Extension as capture, web app as library**: the popup saves in under a second; organisation happens elsewhere. **M**.
- **Paid features that cost money to run** (full-text indexing, permanent copies), not artificial limits.

**What to avoid.** Making the popup do everything; keep it to save + tag.

---

## OneTab

**What it is.** Collapses all open tabs into a list page to free memory (gk).

**Hook.** One click gives instant relief (memory drops, tab bar clears). The list page doubles as a "read later".

**What to steal.** A **single-click, visible-relief action** with a summary ("Saved 37 tabs, freed ~1.2 GB" — only if you can measure it honestly).

**What to avoid.** No sync and lost lists are the classic complaint (gk); if you store user data locally only, give export and warn on uninstall.

---

## Cautionary tale: Honey and the affiliate swap

**What it is.** A coupon extension acquired by PayPal (2020, ~$4 billion, gk). It finds and applies coupon codes at checkout.

**What happened (3p, checked 2026-12-01).** In December 2024 a widely viewed video investigation alleged that Honey replaced creators' affiliate cookies with its own at checkout (claiming commission even when it found no coupon) and that partner merchants could limit which coupons it showed. Class actions followed in early 2025, including one on behalf of creators. In March 2025 Google updated Chrome Web Store affiliate rules: extensions must not add, modify or replace affiliate links unless the programme is clearly disclosed on the listing, in the UI and before installation, and **a user action is required** before any affiliate link, code or cookie is applied; enforcement began **2025-06-10**. Reported user counts fell from about 18 million to about 17 million in early 2025 (3p). Lawsuit outcomes are **unverified** as of 2026-12-01.

**Why it worked before.** Loss aversion ("you might be overpaying"), automatic action, a satisfying "we tried 12 codes" animation (labour illusion).

**Lessons.**
1. **Hidden monetisation is a time bomb.** Influencers and journalists inspect network traffic.
2. **Automatic actions that benefit you, not the user, will be found.**
3. **Policies follow scandals.** Build to the stricter standard now.
4. Acquisitions of popular free extensions by unknown buyers who add tracking are a known pattern (several cases in 2023–2025 reported by security researchers, gk). If you ever sell an extension, users and stores will judge the buyer's changes.

---

## Cross-cutting patterns

| Pattern | Seen in | How to build (MV3) |
|---|---|---|
| Value on install with zero config | uBO, Dark Reader, SponsorBlock | Sensible defaults; no required account |
| Per-site toggle in popup | uBO, Dark Reader, Grammarly | `chrome.storage.sync` map of hostnames; content script checks on load |
| Badge as status | uBO counts, many "on/off" extensions | `chrome.action.setBadgeText({ tabId, text })` |
| Narrow permissions + optional escalation | uBOL, Raindrop | `activeTab`, `optional_host_permissions`, `chrome.permissions.request` on a user gesture |
| Inline UI where the user works | Grammarly, password managers | Shadow-DOM-isolated widgets anchored to focused fields |
| Undo after automatic actions | SponsorBlock | Toast in a shadow root with an Undo button for ~5 s |
| Account optional, sync paid | Raindrop, Momentum | Local-first storage; paid cloud sync |
| Crowdsourced data | SponsorBlock, RYD | Backend with voting, rate limits and abuse checks |
| Uninstall feedback | Many | `chrome.runtime.setUninstallURL` with a one-question survey |

## What great looks like (extension quality bar)

1. Works on the first page after install with no setup.
2. Requests the **minimum permissions**; anything broad is explained in one sentence in the listing and in the UI.
3. Has a **visible on/off and per-site off** control.
4. Never changes the search engine, new tab or homepage without explicit opt-in.
5. Never applies affiliate links, codes or cookies without disclosure and a user action.
6. Sends no page content to servers unless that is the declared feature; says what is sent and why.
7. Uses no remote code; updates go through the store.
8. Popup opens in under ~100 ms and the content script adds no visible lag on heavy sites.
9. Has a privacy policy written in plain words, and the store's data disclosure form matches it.
10. Provides export of user data and an uninstall survey that is optional.

## Build recipe: per-site toggle + badge (MV3, TypeScript)

Not run — check before use. Works in Chrome/Edge; Firefox MV3 is similar (use `browser.*` or the polyfill).

```json
{
  "manifest_version": 3,
  "name": "Example Reader Helper",
  "version": "1.0.0",
  "action": { "default_popup": "popup.html" },
  "background": { "service_worker": "background.js", "type": "module" },
  "permissions": ["storage", "activeTab", "scripting"],
  "optional_host_permissions": ["https://*/*"],
  "content_scripts": []
}
```

```ts
// background.ts — service worker
type SiteMap = Record<string, boolean>; // hostname -> enabled

async function getSites(): Promise<SiteMap> {
  const { sites } = await chrome.storage.sync.get({ sites: {} as SiteMap });
  return sites;
}

function hostOf(url?: string): string | null {
  try { return url ? new URL(url).hostname : null; } catch { return null; }
}

async function updateBadge(tabId: number, url?: string) {
  const host = hostOf(url);
  if (!host) return;
  const sites = await getSites();
  const on = sites[host] ?? false;
  await chrome.action.setBadgeText({ tabId, text: on ? "ON" : "" });
  await chrome.action.setBadgeBackgroundColor({ tabId, color: "#2563eb" });
}

chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.status === "complete") void updateBadge(tabId, tab.url);
});
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId);
  void updateBadge(tabId, tab.url);
});

// Popup asks us to toggle the current site. Permission must be requested from the popup (user gesture).
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== "toggle-site") return;
  (async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const host = hostOf(tab?.url);
    if (!tab?.id || !host) return sendResponse({ ok: false });
    const sites = await getSites();
    const next = !(sites[host] ?? false);
    sites[host] = next;
    await chrome.storage.sync.set({ sites });
    if (next) {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    }
    await updateBadge(tab.id, tab.url);
    sendResponse({ ok: true, enabled: next });
  })();
  return true; // async response
});

chrome.runtime.setUninstallURL("https://example.com/uninstall-survey");
```

```ts
// popup.ts — request host permission on a click, then toggle
document.getElementById("toggle")!.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const origin = tab?.url ? new URL(tab.url).origin + "/*" : null;
  if (origin) {
    // Persistent access to this site only, so the content script can auto-run next time.
    await chrome.permissions.request({ origins: [origin] });
  }
  const res = await chrome.runtime.sendMessage({ type: "toggle-site" });
  (document.getElementById("state") as HTMLElement).textContent = res?.enabled ? "On for this site" : "Off for this site";
});
```

For auto-running on enabled sites on later visits, register a content script dynamically with `chrome.scripting.registerContentScripts` for the granted origins.

## Build recipe: honest affiliate disclosure (if you must)

Not run — check before use. The pattern that matches the 2025 Chrome Web Store rule: **disclose in the listing, disclose in the UI, apply only on a user click**.

```ts
// content-checkout.ts (runs only on supported merchant checkout pages you have permission for)
function showOffer(merchant: string, onApply: () => void) {
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      .card{position:fixed;right:16px;bottom:16px;max-width:320px;background:#fff;color:#111;
            border:1px solid #ddd;border-radius:12px;padding:12px;font:14px system-ui;z-index:2147483647}
      button{margin-right:8px}
    </style>
    <div class="card" role="dialog" aria-label="Coupon available">
      <strong>Coupon found for ${merchant}</strong>
      <p>If you apply it, we may earn a commission from ${merchant}. This doesn't change your price.</p>
      <button id="apply">Apply coupon</button><button id="dismiss">No thanks</button>
    </div>`;
  root.getElementById("apply")!.addEventListener("click", () => { onApply(); host.remove(); });
  root.getElementById("dismiss")!.addEventListener("click", () => host.remove());
  document.documentElement.appendChild(host);
}
```

Never replace an existing affiliate parameter or cookie that the user arrived with.

## Worked example: a "reading time and focus" extension

**Idea:** show estimated reading time on articles and offer a distraction-free reader mode; free core, paid sync of reading history.

| Hook stolen | From | Spec |
|---|---|---|
| Zero-config value | Dark Reader, uBO | Reading the page needs host access, so value starts on the **first click**: clicking the toolbar icon (activeTab) shows reading time and a reader-mode button at once; the popup then offers "Show this automatically on article sites" (optional host permission) |
| Per-site toggle | uBO | Popup: big toggle "Reader mode on this site", list of enabled sites |
| Undo after automatic action | SponsorBlock | When auto-reader mode triggers, a toast "Reader mode on · Undo" for 5 s |
| Capture fast, organise elsewhere | Raindrop | "Save to read later" in the popup; library on a web page |
| Paid feature with real cost | Raindrop | Sync of history and highlights across devices: one-time $9 or $2/month (test both; see [[Pricing Experiments and A-B Tests for a Solo Product]]) |

**Permissions plan:** `storage`, `activeTab`, `scripting`; `optional_host_permissions: ["https://*/*"]` requested only when the user enables auto mode. Store listing explains: "We read the article text on your device to count words. Nothing is sent to our servers unless you turn on sync."

**Retention:** weekly "you read 3 h 20 m this week" summary in the popup (not email by default); see [[Habit and Streak Design]] for streak-free habit options.

## Worked example 2: a companion extension for a Discord bot's web dashboard

**Idea:** a moderation bot has a web dashboard; moderators want a quick way to look up a user from any page (for example, when a user ID appears in a support ticket) and to see bot alerts.

| Hook | From | Spec |
|---|---|---|
| Inline UI where you work | Grammarly | Context menu "Look up in ModBot" on selected text that looks like a Discord user ID (17–20 digits) |
| Badge as status | uBO | Badge shows count of open alerts across the moderator's servers; polled every 5 min via `chrome.alarms` |
| Narrow permissions | uBOL | No host permissions; only `contextMenus`, `storage`, `alarms`; the extension talks to the bot's own API with an OAuth token stored in `chrome.storage.session` |
| Account required only for the feature that needs it | Raindrop | Sign in with Discord (OAuth2) inside the extension popup |

**Security:** OAuth tokens in `chrome.storage.session` (cleared on browser close) and refresh via the bot backend; never store bot tokens in the extension. See [[Discord Bot Security, Permissions and Abuse Prevention]].

## Common AI mistakes when building extensions

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| `"host_permissions": ["<all_urls>"]` by default | Scary install warning; slower review | `activeTab` + optional host permissions |
| Fetching and `eval`-ing remote code | Banned in MV3; review rejection | Bundle code; ship data (JSON rules) only |
| Keeping state in service-worker globals | Service workers are terminated when idle | `chrome.storage` |
| Using `webRequestBlocking` for blocking in Chrome | Not available to normal MV3 extensions | `declarativeNetRequest` rules |
| Injecting UI without Shadow DOM | Page CSS breaks your UI and vice versa | Closed shadow root |
| Hidden affiliate or data collection | Policy violation; scandal | Disclose + user action; or don't |
| Asking for an account before showing value | Uninstalls | Local-first; account for sync |
| Popup that does everything | Slow, confusing | One primary action; settings page for the rest |

## Pitfalls

- **Store review delays** after adding broad permissions; plan releases around them.
- **Firefox and Safari differences** (Safari needs an Xcode wrapper; Firefox has different MV3 details).
- **Silent breakage** when sites change their DOM; add per-site health checks and an easy "report broken site" button.
- **Selling the extension**: buyers sometimes add tracking; your users and reputation pay for it.
- **Enterprise blocks**: companies often block extensions that read all sites; offer an admin policy page.

## FAQ

**Can I still build an ad blocker in Chrome?** Yes, with `declarativeNetRequest` and its rule limits; uBlock Origin Lite is the reference. Full uBO-style dynamic filtering isn't possible in Chrome MV3.

**What's the best monetisation for a small extension?** A paid cloud feature (sync, backups, AI that costs you money) or a one-time unlock. Avoid ads injected into pages and data selling.

**How do I reduce install friction from the permission warning?** Request fewer permissions at install, explain the rest, and request them in context.

**Should my extension require an account?** Only for features that need a server. Local-first core keeps installs high.

**How do I find out why people uninstall?** `chrome.runtime.setUninstallURL` with a one-question survey; see [[Churn, Lapsed Users and Win-back Psychology]].

**Is the new-tab override worth it?** It's a strong habit cue but triggers user suspicion; make it opt-in or provide a dashboard page.

**What does Chrome's affiliate policy require?** Disclosure in the listing, in the UI and before installation, and a user action before applying any affiliate link, code or cookie (enforced from 2025-06-10).

## Unverified / changes fast

- uBO/uBOL status on Chrome is from 2024–2025 press coverage (checked 2026-12-01); uBOL feature details are gk.
- Grammarly/Superhuman prices are from October 2025 press coverage; check current pricing.
- Dark Reader, Momentum and Raindrop prices and payment models are **unverified**.
- Honey lawsuit outcomes are **unverified**; user counts are third-party.
- `chrome.userScripts` enablement steps changed during 2024–2025; check Chrome docs.
- Install counts and open-source licences are gk.

## Real-world references

- [[Browser Extensions Build Guide]] — the build side, including reference extensions.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — source code to read.
- uBlock Origin source: https://github.com/gorhill/uBlock
- uBlock Origin Lite source: https://github.com/uBlockOrigin/uBOL-home
- Dark Reader source: https://github.com/darkreader/darkreader
- SponsorBlock source: https://github.com/ajayyy/SponsorBlock

## Sources

- https://www.techradar.com/pro/google-chrome-manifest-v2-support-has-officially-ended-adios-ublock-origin and https://www.pcworld.com/article/2595287/ublock-origin-is-dead-for-chrome-but-its-successor-still-lives-on.html — uBO removal, uBOL (3p, checked 2026-12-01).
- https://9to5google.com/2025/03/11/google-chrome-affiliate-extension-policy-honey/ and https://www.androidauthority.com/chrome-honey-policies-3534359/ — Chrome affiliate policy, enforcement 2025-06-10, Honey user counts (3p, checked 2026-12-01).
- https://www.androidauthority.com/paypal-lawsuit-honey-extension-3513286 and https://law360.com/articles/2279858 — Honey class actions (3p, checked 2026-12-01).
- https://techcrunch.com/2025/10/29/grammarly-rebrands-to-superhuman-launches-a-new-ai-assistant/ and https://www.business-standard.com/technology/tech-news/grammarly-rebrand-superhuman-new-ai-tools-plans-price-125103000847_1.html — Superhuman rebrand and prices (3p, checked 2026-12-01).
- Chrome extension API names (`declarativeNetRequest`, `activeTab`, `permissions.request`, `setUninstallURL`, `registerContentScripts`) — from knowledge; check developer.chrome.com.

## Related

- [[App Teardowns MOC]] · [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]] · [[Onboarding Patterns That Work]]
- [[Browser Extensions Build Guide]] · [[Template - Chrome MV3 Extension]] · [[Browser Extension End-to-End Testing]] · [[Browser Extension Autofill and Pitfalls]]
- [[Paid Utility Teardowns]] · [[Productivity and Launcher Teardowns]] · [[Developer Platform and SaaS Teardowns]]
- [[Dark Patterns and Ethical Monetization]] · [[Churn, Lapsed Users and Win-back Psychology]]
