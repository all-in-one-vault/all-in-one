---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, office-addins, excel, outlook, word]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build Office Add-ins for Excel, Word, Outlook and PowerPoint with Office.js: unified JSON vs add-in-only XML manifest, task panes, ribbon commands, Excel custom functions, Outlook event-based activation and Smart Alerts, SSO with nested app authentication, Microsoft Marketplace listing and selling, plus the Google Workspace add-on equivalent."
use-when: ["building an Excel, Word, Outlook or PowerPoint add-in", "replacing a VSTO or COM add-in that the new Outlook for Windows will not load", "adding custom functions (formulas) to Excel", "connecting a SaaS product to Office documents or mail", "deciding between an Office add-in and a Google Workspace add-on"]
stack: [typescript, office-js, html, nodejs, msal]
level: intermediate
verified: 2026-12-01
---

# Office Add-ins Build Guide - Excel, Word and Outlook

> [!summary] TL;DR
> - A modern **Office Add-in is a web app** (HTML + JS/TS over HTTPS) that Office loads in a webview, talking to the document through **Office.js**. One code base runs in Office on Windows, Mac, the web and (partly) iPad. VSTO and COM add-ins are the old desktop-only model: they **cannot be listed in Microsoft Marketplace** and the **new Outlook for Windows does not load them**.
> - The **unified manifest for Microsoft 365** (JSON, shared with Teams apps and Copilot agents) reached **general availability for Word, Excel and PowerPoint on 2026-07-16**, after Outlook. The **add-in-only XML manifest** still works and is still needed for OneNote and Project. Pick JSON for new Outlook/Excel/Word/PowerPoint work unless an old Office version must be supported.
> - The four shapes: **task pane** (side panel UI), **commands** (ribbon buttons that run code), **Excel custom functions** (`=CONTOSO.CONVERT(A1,"USD","EUR")`), and **Outlook event-based activation** (code runs on compose/send with no UI).
> - Always do work in batches: queue operations on proxy objects, then **one `await context.sync()`**. Sync inside a loop is the number one performance bug.
> - Selling: listing in **Microsoft Marketplace (formerly AppSource)** through Partner Center is free; you charge through **your own SaaS licence** and check it in the add-in. Policies require the add-in to work on every platform its requirement sets claim.

## Use this note when
- You want a tool that lives **inside** Excel, Word, Outlook or PowerPoint: data import, formula packs, template insertion, email triage, compliance checks on send, CRM sidebars.
- A customer has a VSTO/COM add-in and is moving to the new Outlook or Office on the web.
- Wrong note? A sidebar for a website belongs in [[Browser Extensions Build Guide]]. A Teams chat bot is in [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]]. An AI connector that Copilot or Claude drives is closer to [[AI Agents and MCP Servers as an App Type Build Guide]]. General plugin architecture is in [[Plugin and Extension Architectures]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| If you need... | Build | Why |
|---|---|---|
| A panel next to the document (forms, search, AI chat, CRM lookup) | Task pane add-in | Full HTML UI, persistent while open |
| One-click actions on the ribbon (clean data, insert signature) | Add-in commands (`ExecuteFunction`) | No UI needed, runs a function |
| New worksheet formulas, live-updating values | Excel custom functions | Users type them like `SUM`; can stream |
| Code that runs when an email is composed or sent | Outlook event-based activation / Smart Alerts | Runs headless on `OnNewMessageCompose`, `OnMessageSend` and others |
| Deep Windows-only automation (COM objects, local files, other apps) | VSTO/COM add-in or a desktop app that drives Office | Office.js has no file-system access; but no Marketplace, no new Outlook, no Mac/web |
| Users on Google Sheets/Docs/Gmail too | Google Workspace add-on (Apps Script) as a second shell | Different API, card-based UI; share the backend |
| A data pipeline that never needs a document open | Microsoft Graph API from a backend | Add-ins only run while Office is open |

**Rule of thumb:** keep the logic in a **backend API** (your SaaS) and make the add-in a thin client. Then Word, Excel, Outlook and the Google Workspace add-on are four cheap shells over one engine, the same pattern as the rest of this playbook.

---

## How an add-in runs

```mermaid
flowchart LR
  M[Manifest JSON or XML] --> O[Office host<br/>Excel, Word, Outlook]
  O -->|loads HTTPS page| W[Webview<br/>WebView2 / WKWebView / iframe]
  W -->|Office.js| D[Document, mailbox, workbook]
  W -->|fetch with token| B[Your backend API]
  O -->|runs function| R[Shared or event runtime]
```

| Platform | Webview (as of 2026-12) | Notes |
|---|---|---|
| Office on Windows (Microsoft 365) | WebView2 (Edge Chromium) | Older perpetual builds used IE11/EdgeHTML; drop them unless a customer insists |
| New Outlook for Windows | Web-based, same as Outlook on the web | **No COM/VSTO**; only web add-ins |
| Office on Mac | WKWebView (Safari engine) | Test Safari quirks: date parsing, `Intl`, clipboard |
| Office on the web | Browser iframe | Third-party cookie and storage partitioning apply |
| iPad | WKWebView, limited hosts and features | Check requirement sets per host |

**Hosting:** the manifest points at URLs on **your HTTPS server**. Nothing is installed on the PC except the manifest. That means you can ship fixes without re-submitting (unless the manifest changes), and it also means **your server being down breaks the add-in** for everyone.

---

## Scaffold

Two official starting points (from Microsoft Learn, checked 2026-12):

| Tool | Command | Produces |
|---|---|---|
| Yeoman Office generator | `npx --package yo --package generator-office -- yo office` | Task pane / custom functions project with webpack, dev certs, sideload scripts; choose XML or JSON manifest |
| Microsoft 365 Agents Toolkit (formerly Teams Toolkit) in VS Code | "Create a New App → Office Add-in" | Unified-manifest project, also used for Teams apps and Copilot agents |

Folder layout worth keeping:

```text
contoso-addin/
  manifest.json            # unified manifest (or manifest.xml)
  src/
    taskpane/taskpane.html
    taskpane/taskpane.ts   # UI + Office.js calls
    commands/commands.ts   # ribbon button functions
    functions/functions.ts # Excel custom functions (JSDoc-tagged)
    shared/api.ts          # calls to your backend
    shared/auth.ts         # MSAL nested app auth
  assets/icon-16.png ... icon-128.png
  webpack.config.js
```

Useful scripts the generator adds: `npm start` (build, start the dev server on `https://localhost:3000`, sideload into desktop Office), `npm run start -- web --document <url>` (sideload into Office on the web), `npm run validate` (manifest check). Dev HTTPS certificates come from `office-addin-dev-certs`.

---

## The manifest

### Unified manifest (JSON) — trimmed example

Not run — check before use. Generate the real file with the tools above and edit it; field names below follow the Microsoft 365 app manifest schema as documented for add-ins, but `manifestVersion` and some property names change between schema versions (**unverified** exact current version).

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/teams/v1.24/MicrosoftTeams.schema.json",
  "manifestVersion": "1.24",
  "id": "00000000-0000-0000-0000-000000000000",
  "version": "1.0.0",
  "name": { "short": "Contoso Rates", "full": "Contoso Rates for Excel" },
  "description": {
    "short": "Live currency rates as Excel formulas.",
    "full": "Adds CONTOSO.RATE and CONTOSO.CONVERT functions and a task pane to refresh rates."
  },
  "developer": {
    "name": "Contoso Ltd",
    "websiteUrl": "https://contoso.example",
    "privacyUrl": "https://contoso.example/privacy",
    "termsOfUseUrl": "https://contoso.example/terms"
  },
  "icons": { "color": "assets/color.png", "outline": "assets/outline.png" },
  "accentColor": "#217346",
  "validDomains": ["contoso.example"],
  "authorization": {
    "permissions": { "resourceSpecific": [{ "name": "Document.ReadWrite.User", "type": "Delegated" }] }
  },
  "extensions": [
    {
      "requirements": {
        "scopes": ["workbook"],
        "capabilities": [{ "name": "SharedRuntime", "minVersion": "1.1" }]
      },
      "runtimes": [
        {
          "id": "SharedRuntime",
          "type": "general",
          "code": { "page": "https://contoso.example/addin/taskpane.html" },
          "lifetime": "long",
          "actions": [
            { "id": "ShowTaskpane", "type": "openPage", "pinnable": true },
            { "id": "refreshAll", "type": "executeFunction" }
          ]
        }
      ],
      "ribbons": [
        {
          "contexts": ["default"],
          "tabs": [
            {
              "builtInTabId": "TabHome",
              "groups": [
                {
                  "id": "ContosoGroup",
                  "label": "Contoso",
                  "icons": [{ "size": 16, "url": "https://contoso.example/addin/icon-16.png" }],
                  "controls": [
                    {
                      "id": "OpenPane",
                      "type": "button",
                      "label": "Rates",
                      "icons": [{ "size": 16, "url": "https://contoso.example/addin/icon-16.png" }],
                      "supertip": { "title": "Open Contoso Rates", "description": "Show the rates pane." },
                      "actionId": "ShowTaskpane"
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

### XML vs JSON

| Point | Add-in-only XML manifest | Unified JSON manifest |
|---|---|---|
| Hosts | All, incl. OneNote and Project | Outlook, Word, Excel, PowerPoint (GA for Word/Excel/PowerPoint 2026-07-16) |
| Old Office (2016/2019 perpetual) | Supported | Not supported by older builds (**unverified** exact minimum build per host) |
| Same package as Teams app / Copilot agent | No | Yes, one app package |
| Tooling | Yeoman, Visual Studio | Agents Toolkit, Yeoman |
| Convert | `npx office-addin-manifest-converter convert manifest.xml` (from memory; check the tool name on Learn) | — |

**Never change the add-in `id` after publishing.** Marketplace treats a new ID as a new product, and centrally deployed tenants lose the add-in.

---

## Minimal working example 1: Excel task pane that writes a table

Not run — check before use. TypeScript, Office.js loaded from `https://appsforoffice.microsoft.com/lib/1/hosted/office.js` in the HTML page.

```html
<!-- src/taskpane/taskpane.html -->
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Contoso Rates</title>
  <script src="https://appsforoffice.microsoft.com/lib/1/hosted/office.js"></script>
  <link rel="stylesheet" href="taskpane.css" />
</head>
<body>
  <main>
    <h1>Contoso Rates</h1>
    <label for="base">Base currency</label>
    <select id="base"><option>USD</option><option>EUR</option><option>GBP</option></select>
    <button id="insert" type="button">Insert rates table</button>
    <p id="status" role="status" aria-live="polite"></p>
  </main>
  <script src="taskpane.js"></script>
</body>
</html>
```

```ts
// src/taskpane/taskpane.ts
type Rate = { code: string; rate: number };

Office.onReady((info) => {
  if (info.host !== Office.HostType.Excel) return;
  if (!Office.context.requirements.isSetSupported("ExcelApi", "1.4")) {
    setStatus("This version of Excel is too old for Contoso Rates.");
    return;
  }
  document.getElementById("insert")!.addEventListener("click", () => void insertTable());
});

function setStatus(text: string) {
  document.getElementById("status")!.textContent = text;
}

async function fetchRates(base: string): Promise<Rate[]> {
  const res = await fetch(`https://contoso.example/api/rates?base=${encodeURIComponent(base)}`);
  if (!res.ok) throw new Error(`Rates service returned ${res.status}`);
  return (await res.json()) as Rate[];
}

async function insertTable() {
  const base = (document.getElementById("base") as HTMLSelectElement).value;
  setStatus("Loading rates…");
  try {
    const rates = await fetchRates(base);
    await Excel.run(async (context) => {
      const sheet = context.workbook.worksheets.getActiveWorksheet();
      const start = sheet.getRange("A1");
      const rows = rates.map((r) => [r.code, r.rate]);
      const range = start.getResizedRange(rows.length, 1); // header + rows, 2 columns
      range.values = [["Currency", `Rate per 1 ${base}`], ...rows];

      const table = sheet.tables.add(range, true /* hasHeaders */);
      table.name = `Rates_${base}_${Date.now()}`;
      table.getRange().format.autofitColumns();
      table.columns.getItemAt(1).getDataBodyRange().numberFormat = [["0.0000"]];

      await context.sync(); // ONE round trip for everything above
    });
    setStatus(`Inserted ${rates.length} rates.`);
  } catch (err) {
    // Office errors carry .code (e.g. "InvalidArgument", "ItemAlreadyExists")
    const code = (err as { code?: string }).code;
    setStatus(code ? `Excel error: ${code}` : `Could not insert rates: ${(err as Error).message}`);
  }
}
```

Points that matter:
- `Office.onReady` before any Office call. Check the **host** and the **requirement set** you need, and show a clear message instead of failing silently.
- Proxy objects (`range`, `table`) do nothing until `context.sync()`. To **read** a value, call `range.load("values")`, then `await context.sync()`, then read `range.values`.
- Table names must be unique per workbook, hence the suffix.

## Minimal working example 2: Excel custom functions

Not run — check before use. Custom functions are plain functions tagged with JSDoc; the build step generates `functions.json` metadata from the comments.

```ts
// src/functions/functions.ts
/**
 * Converts an amount between currencies using Contoso rates.
 * @customfunction CONVERT
 * @param amount Amount to convert.
 * @param from ISO code, e.g. "USD".
 * @param to ISO code, e.g. "EUR".
 * @returns The converted amount.
 */
export async function convert(amount: number, from: string, to: string): Promise<number> {
  const res = await fetch(
    `https://contoso.example/api/convert?amount=${amount}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
  );
  if (res.status === 404) {
    throw new CustomFunctions.Error(CustomFunctions.ErrorCode.notAvailable, "Unknown currency");
  }
  if (!res.ok) {
    throw new CustomFunctions.Error(CustomFunctions.ErrorCode.notAvailable, "Rates service unavailable");
  }
  const body = (await res.json()) as { value: number };
  return body.value;
}

/**
 * Live rate that updates every 30 seconds.
 * @customfunction RATE
 * @param from ISO code.
 * @param to ISO code.
 * @param invocation Streaming handle.
 */
export function rate(from: string, to: string, invocation: CustomFunctions.StreamingInvocation<number>): void {
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try {
      const res = await fetch(`https://contoso.example/api/rate?from=${from}&to=${to}`);
      const body = (await res.json()) as { rate: number };
      invocation.setResult(body.rate);
    } catch {
      invocation.setResult(new CustomFunctions.Error(CustomFunctions.ErrorCode.notAvailable));
    }
  };
  void tick();
  const handle = setInterval(() => void tick(), 30_000);
  invocation.onCanceled = () => {
    stopped = true;
    clearInterval(handle);
  };
}
```

Users type `=CONTOSO.CONVERT(100,"USD","EUR")`; the namespace (`CONTOSO`) comes from the manifest. Rules:
- **Batch server calls.** A sheet with 5,000 `CONVERT` cells calls the function 5,000 times. Cache rates in memory for a minute, or collect calls for 50 ms and send one batch request.
- Streaming functions **must** clear timers in `onCanceled` or they keep polling after the cell is deleted.
- Use a **shared runtime** if functions need the same login state as the task pane; otherwise they run in a separate JavaScript-only runtime with no DOM.

## Minimal working example 3: Outlook Smart Alerts on send

Not run — check before use. Blocks sending when the body mentions an attachment but none is attached. Requires event-based activation in the manifest (`OnMessageSend` mapped to `onMessageSendHandler`) and the Mailbox requirement set that supports Smart Alerts (1.12 or later, from memory).

```ts
// src/commands/launchevent.ts
function onMessageSendHandler(event: Office.AddinCommands.Event) {
  const item = Office.context.mailbox.item as Office.MessageCompose;
  item.body.getAsync(Office.CoercionType.Text, (bodyResult) => {
    if (bodyResult.status !== Office.AsyncResultStatus.Succeeded) {
      event.completed({ allowEvent: true }); // fail open: never trap the user's mail
      return;
    }
    const mentionsAttachment = /\b(attached|attachment|enclosed)\b/i.test(bodyResult.value);
    item.getAttachmentsAsync((attResult) => {
      const count = attResult.status === Office.AsyncResultStatus.Succeeded ? attResult.value.length : 1;
      if (mentionsAttachment && count === 0) {
        event.completed({
          allowEvent: false,
          errorMessage: "The message mentions an attachment, but nothing is attached.",
        } as Office.SmartAlertsEventCompletedOptions);
      } else {
        event.completed({ allowEvent: true });
      }
    });
  });
}

Office.actions.associate("onMessageSendHandler", onMessageSendHandler);
```

- Event handlers run in a **JavaScript-only runtime** on Windows classic Outlook (no DOM, no `localStorage` on some builds), so keep them tiny and dependency-free.
- **Always call `event.completed`.** A handler that throws or times out leaves the user staring at a spinner, then Outlook applies the send-mode default (`SoftBlock`, `Block` or `PromptUser`, chosen in the manifest).
- Fail **open** on your own errors, except in compliance products where the admin explicitly wants `Block`.

---

## Key APIs and where they live

| Host | Entry point | Common jobs |
|---|---|---|
| Excel | `Excel.run(ctx => …)` | Ranges, tables, charts, conditional formats, `onChanged` events, custom functions |
| Word | `Word.run(ctx => …)` | Paragraphs, content controls, `insertHtml`/`insertOoxml`, search, tracked changes |
| PowerPoint | `PowerPoint.run(ctx => …)` | Slides, shapes, insert slides from Base64 `.pptx` |
| Outlook | `Office.context.mailbox.item` | Read/compose body, recipients, attachments, categories, event-based activation |
| All | `Office.context.document.settings` | Small per-document key/value settings (saved with the file) |
| Outlook | `Office.context.roamingSettings` | Per-user settings that roam with the mailbox (about 32 KB, from memory) |
| All | `Office.context.ui.displayDialogAsync` | Pop-up dialog, used for third-party OAuth sign-in |
| All | `Office.auth` / MSAL nested app auth | Microsoft identity SSO |

**Requirement sets** are the version system: `ExcelApi 1.x`, `WordApi 1.x`, `Mailbox 1.x`. Declare the minimum in the manifest (Office will not offer the add-in to older clients), and test newer ones at runtime with `isSetSupported`. Check the per-platform support tables on Learn before using anything above the baseline, as Mac and web often lag Windows by a few versions.

## Authentication

| Need | Route (2026-12) |
|---|---|
| Call Microsoft Graph or your own Entra-protected API as the signed-in Office user | **Nested app authentication (NAA)** with MSAL.js `createNestablePublicClientApplication` — Microsoft's recommended path since 2024; replaces most uses of the older `getAccessToken` SSO (**verify** host support table) |
| Sign in to your own SaaS (not Entra) | OAuth 2.0 authorisation code + PKCE in `displayDialogAsync`, then `messageParent` the result back |
| Store the session | In memory, or `sessionStorage`; on the web, storage is **partitioned** per top-level site, so do not rely on cookies set on your main site |

Not run — check before use. NAA sketch:

```ts
// src/shared/auth.ts
import { createNestablePublicClientApplication, type IPublicClientApplication } from "@azure/msal-browser";

let pca: IPublicClientApplication | undefined;

export async function getGraphToken(): Promise<string> {
  pca ??= await createNestablePublicClientApplication({
    auth: { clientId: "YOUR_ENTRA_APP_CLIENT_ID", authority: "https://login.microsoftonline.com/common" },
  });
  const request = { scopes: ["User.Read", "Files.Read"] };
  try {
    const result = await pca.acquireTokenSilent(request);
    return result.accessToken;
  } catch {
    const result = await pca.acquireTokenPopup(request); // shows consent if needed
    return result.accessToken;
  }
}
```

The Entra app registration needs a **brokered redirect URI** of the form `brk-multihub://your-addin-domain` for NAA (from memory; **verify** on Learn's NAA page).

---

## Package, publish and deploy

| Route | Who | How | Review |
|---|---|---|---|
| Sideload | Developer | `npm start`, or upload the manifest in Office ("My Add-ins → Upload") | None |
| Centralised / Integrated Apps deployment | A company's Microsoft 365 admin | Admin centre → Integrated apps → upload manifest or pick from Marketplace | Admin's own |
| Microsoft Marketplace (formerly AppSource) | Everyone | Partner Center submission (free) → certification | Policy + functional testing; days to a couple of weeks |
| Network share catalogue | Old on-prem Windows Office | Shared folder trusted catalogue | None; legacy |

**Certification gotchas** (from the Commercial Marketplace certification policies section 1100 for Office add-ins; read the live text before submitting):
- The add-in must work on **every platform** its manifest and requirement sets allow. If it fails on Mac, either fix it or raise the requirement set so Mac is excluded.
- Provide **test credentials** and a test script for anything behind sign-in. Never put real customer data in them.
- The first-run experience must explain what the add-in does; a blank pane that only says "Sign in" fails.
- Icons at the sizes requested, privacy policy and terms URLs that load, support URL that works.
- No ads in Outlook add-ins' compose surfaces; no misleading names using "Microsoft" or "Office" as if official.

## Updates
- Web files: deploy to your server; users get them on the next load. Use **cache-busting file names** (webpack `[contenthash]`) or Office's webview may serve a stale bundle for hours.
- Manifest changes (new buttons, new permissions, new hosts): bump `version` and **resubmit**. Marketplace users get the new manifest after certification; centrally deployed users after the admin's next sync (can take up to 24–72 hours, **unverified**).
- Keep old API versions working for a while: some users keep a task pane open for days.

## Monetise
- Marketplace listings for add-ins are free; there is no built-in Microsoft billing for Office add-ins (as stated in the Learn FAQ, checked 2026-12). Charge through **your own subscription** (Stripe, Paddle, a merchant of record) and check the licence via your API — see [[Payments Backend Deep Dive - Stripe Paddle and Polar]] and [[Licence Server and Activation Backend]].
- Common models: free tier with N formula calls a day; per-seat business subscription; tenant-wide licence sold to the admin who deploys centrally.
- Mark the listing "Additional purchase may be required" honestly.
- Tax and consumer rules differ: VAT/GST on digital services in the UK and EU (charge at the buyer's rate, or use a merchant of record), US sales tax by state economic nexus. See [[Monetisation and Payments]].

---

## Feature ideas for this type
1. Excel: **live data formulas** (rates, stock of your SaaS, game stats from a public API) with batching and caching.
2. Excel: **"Clean this table"** command — trim, split, dedupe, detect dates — with a preview before writing.
3. Excel: **import from your SaaS** into a refreshable table with a "last refreshed" cell.
4. Word: **template and clause library** inserted as content controls, so fields can be updated later.
5. Word: **style checker** (passive voice, banned words, reading age) that marks issues with comments, never silent edits.
6. Outlook: **CRM sidebar** — sender's account, open tickets, last order.
7. Outlook: **Smart Alerts** — external recipients warning, missing attachment, sensitive keyword check.
8. Outlook: **"Save to project"** — send the message and attachments to your app with one click.
9. PowerPoint: **insert branded slides** from a central library, always the latest version.
10. Any host: **AI assistant pane** that reads the selection and proposes edits, applying them only after the user clicks Apply.

## What great looks like (acceptance bar)
- [ ] Loads to useful UI in under 2 seconds on a warm cache; a skeleton, not a blank pane.
- [ ] Works on Windows, Mac and the web for every host declared, or the manifest/requirement sets exclude what it does not support.
- [ ] Every document change is one batch with one `sync`, and is **undoable** where the host allows it (Excel/Word undo stack support varies; say so if not).
- [ ] Clear messages for: no network, signed out, licence expired, unsupported Office version.
- [ ] Respects the Office theme (`Office.context.officeTheme`) or uses Fluent UI so light, dark and high-contrast all read well.
- [ ] Keyboard reachable and screen-reader labelled ([[Accessibility for Desktop Apps]] rules apply inside the pane).
- [ ] Event-based handlers always call `completed`, finish in under 5 seconds, and fail open.
- [ ] No secrets in the bundle; all paid features checked server-side.

## What the best add-ins do (feature benchmark)

| Add-in kind | What the good ones do |
|---|---|
| Grammar and style (Grammarly-style) | Inline cards next to the issue, one-click accept, never rewrite without consent |
| E-signature (DocuSign-style) | Send the current document from Word/Outlook in three clicks, status shown in the pane |
| CRM in Outlook (HubSpot/Salesforce-style) | Recognise the sender instantly, log the email with one button, work in read and compose |
| Data connectors in Excel | Refreshable tables, clear "last refreshed", credentials stored server-side |
| Diagram tools (Lucid-style) | Insert as an image with a link back to edit, refresh the image later |
| Meeting tools (Zoom/Teams-style) | Add a join link to a calendar item with one button, update it if the meeting changes |

---

## Worked example: Excel formula pack for a web/SaaS product

Goal: a project-tracking SaaS wants `=TRACKR.TASKS("project-id","open")` to spill a live list into Excel, plus a pane to sign in.

1. **Scaffold** with `yo office`, choose "Excel Custom Functions using a Shared Runtime", TypeScript, JSON manifest.
2. **Auth:** the SaaS has its own accounts, so the pane opens `displayDialogAsync("https://trackr.example/addin/login")`. The dialog runs OAuth code + PKCE against the SaaS, then calls `Office.context.ui.messageParent(JSON.stringify({ token }))`. The pane keeps the token in memory and in `OfficeRuntime.storage` (shared-runtime storage, about 10 MB, from memory) so functions can read it.
3. **Function returns an array** — Excel spills it (dynamic arrays):

Not run — check before use.

```ts
/**
 * Lists tasks in a Trackr project.
 * @customfunction TASKS
 * @param projectId Project ID from Trackr.
 * @param [status] "open", "done" or "all". Defaults to "open".
 * @returns {string[][]} Rows of [title, assignee, due].
 */
export async function tasks(projectId: string, status?: string): Promise<string[][]> {
  const token = await OfficeRuntime.storage.getItem("trackr_token");
  if (!token) throw new CustomFunctions.Error(CustomFunctions.ErrorCode.notAvailable, "Sign in from the Trackr pane");
  const res = await fetch(
    `https://api.trackr.example/v1/projects/${encodeURIComponent(projectId)}/tasks?status=${status ?? "open"}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (res.status === 401) throw new CustomFunctions.Error(CustomFunctions.ErrorCode.notAvailable, "Session expired");
  if (res.status === 402) throw new CustomFunctions.Error(CustomFunctions.ErrorCode.notAvailable, "Upgrade required");
  const items = (await res.json()) as { title: string; assignee: string | null; due: string | null }[];
  if (items.length === 0) return [["(no tasks)", "", ""]];
  return items.map((t) => [t.title, t.assignee ?? "", t.due ?? ""]);
}
```

4. **Rate limits:** the API counts formula calls per tenant; the free plan allows 500 a day. The function returns `#N/A` with "Upgrade required" on 402 instead of failing silently.
5. **Test matrix:** Excel for Windows (Microsoft 365 current channel), Excel for Mac, Excel on the web in Edge and Safari; spill into a range with data in the way (`#SPILL!` is expected, document it).
6. **Ship:** Marketplace listing with a 2-minute video, test account credentials in the submission notes, privacy policy that names what is sent (project IDs and the token, never workbook contents).

## Second worked example: Outlook add-in for a Discord community's support team

Goal: a game studio runs support through email and a Discord server. Agents want a button in Outlook: **"Post to #support-escalations"** with the email's subject, sender domain and a summary.

1. **Shape:** Outlook task pane (read mode) + a backend endpoint. The **Discord webhook URL stays on the backend** — never in the add-in bundle, because anyone can read the bundle.
2. **Read the message** in the pane:

Not run — check before use.

```ts
async function readCurrentMessage(): Promise<{ subject: string; fromDomain: string; body: string }> {
  const item = Office.context.mailbox.item as Office.MessageRead;
  const body = await new Promise<string>((resolve, reject) =>
    item.body.getAsync(Office.CoercionType.Text, (r) =>
      r.status === Office.AsyncResultStatus.Succeeded ? resolve(r.value) : reject(r.error)
    )
  );
  const fromDomain = item.from.emailAddress.split("@")[1] ?? "unknown";
  return { subject: item.subject, fromDomain, body: body.slice(0, 4000) };
}

async function escalate() {
  const msg = await readCurrentMessage();
  const token = await getGraphToken(); // NAA; backend validates the Entra token and the tenant
  const res = await fetch("https://support-bridge.example/api/escalate", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ subject: msg.subject, fromDomain: msg.fromDomain, excerpt: msg.body.slice(0, 500) }),
  });
  setStatus(res.ok ? "Posted to #support-escalations." : `Failed (${res.status}).`);
}
```

3. **Backend** checks the Entra token's `tid` (tenant) is the studio's, strips personal data the policy forbids (full email address of the player), and posts an embed to Discord through the webhook with `allowed_mentions: { parse: [] }` so nobody gets pinged by text in the email. Discord rules for webhooks and embeds are in [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].
4. **Privacy:** an email may contain personal data of players in the UK, EU or US; the posting is a new processing purpose. Document it, keep only an excerpt, and let agents edit before posting (show a preview). See [[GDPR and Data Protection for Small Apps]].
5. **Deploy** centrally to the support team only (Integrated apps, assigned to one group) — no Marketplace listing needed for an internal tool.

---

## Google Workspace add-ons (the other half of the market)

| Point | Office Add-in | Google Workspace add-on |
|---|---|---|
| Language | Any web stack (TS/JS) | Apps Script (JS) or any HTTP backend ("alternate runtimes") |
| UI | Full HTML task pane | **Card service** (structured cards); editor add-ons can also use HTML sidebars |
| Hosts | Excel, Word, PowerPoint, Outlook | Sheets, Docs, Slides, Gmail, Calendar, Drive |
| Custom formulas | Custom functions (`@customfunction`) | Apps Script custom functions in Sheets (`=MYFUNC()`), 30 s limit (from memory) |
| Store | Microsoft Marketplace (free listing) | Google Workspace Marketplace (OAuth verification, possibly a security assessment for restricted scopes) |
| Auth | NAA/MSAL or own OAuth | Google OAuth scopes declared in the manifest |

Build both on one backend; do not try to share UI code beyond your API client.

## LibreOffice and other suites
LibreOffice extensions (`.oxt`, UNO API in Python/Java/Basic) remain the route for LibreOffice/Collabora. Small market; only build one for a public-sector or education customer who asks.

---

## Common AI mistakes on Office add-ins

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Generating a VSTO/C# COM add-in for "an Outlook add-in" | New Outlook for Windows, Mac and web cannot load it; no Marketplace | Office.js web add-in unless the brief needs Windows-only COM |
| `await context.sync()` inside a `for` loop over rows | One network/process round trip per row; seconds become minutes | Queue all writes, one `sync`; for reads, `load` then one `sync` |
| Reading `range.values` without `load` | Throws `PropertyNotLoaded` | `range.load("values"); await context.sync();` |
| Calling Office.js before `Office.onReady` | Undefined host, random failures | Gate everything on `onReady` |
| Putting an API key or Discord webhook in the bundle | The bundle is public | Backend holds secrets; add-in sends a user token |
| Using `localStorage` for auth on Office on the web | Partitioned and may be cleared; cross-site cookies blocked | In-memory + `OfficeRuntime.storage` or re-auth with NAA |
| Unbatched custom functions hitting the API per cell | Rate limits and slow sheets | Cache + batch requests |
| Event handler that forgets `event.completed` on an error path | Outlook hangs then applies the send-mode default | `try/finally` that always completes |
| Changing the manifest `id` for "v2" | New product; tenants lose the old one | Keep the ID, bump `version` |
| Declaring a high requirement set "to be safe" | Hides the add-in from many users | Declare the true minimum, test higher sets at runtime |

## Pitfalls
- **Webview caches.** A stale `taskpane.js` after deploy. Fix: content-hashed file names and `Cache-Control: no-cache` on the HTML.
- **Mac Safari differences.** `new Date("2026-12-01 10:00")` is `Invalid Date` in Safari. Fix: ISO strings with `T`, or a date library.
- **Large writes.** Writing 100,000 cells in one sync can hit payload limits (about 5 MB per request on the web, from memory). Fix: chunk into blocks of ~5,000 rows with a sync per block and progress UI.
- **Dialogs blocked.** `displayDialogAsync` fails with error 12007 if a dialog is already open, and pop-up blockers on the web interfere. Fix: one dialog at a time, call it directly from a click handler.
- **Shared runtime surprises.** Global state lives as long as the workbook; memory leaks accumulate. Fix: clear caches on a timer.
- **Tenant admins block consent.** Users cannot consent to Graph scopes in many companies. Fix: document admin consent, keep scopes minimal.
- **Assuming Office is always open.** Scheduled jobs belong in a backend using Microsoft Graph, not in the add-in.

## Checklist
- [ ] Manifest validated (`npm run validate`), ID fixed, version bumped.
- [ ] Requirement sets match what was tested; runtime checks for anything higher.
- [ ] Tested on Windows, Mac and web (and iPad if declared).
- [ ] HTTPS everywhere, valid certificate, CSP that allows only your domains plus `appsforoffice.microsoft.com`.
- [ ] Secrets only on the backend; licence checks server-side.
- [ ] Privacy policy lists exactly what document/mail data leaves the client.
- [ ] Marketplace submission includes test credentials and steps.
- [ ] Hashed bundle names; rollback plan for the web files.

## Quick reference

| Task | Code / command |
|---|---|
| Scaffold | `npx --package yo --package generator-office -- yo office` |
| Start + sideload desktop | `npm start` |
| Sideload in web | `npm run start -- web --document <workbook URL>` |
| Check API support | `Office.context.requirements.isSetSupported("ExcelApi", "1.12")` |
| Read a range | `const r = sheet.getRange("A1:B10"); r.load("values"); await context.sync();` |
| Selected range | `context.workbook.getSelectedRange()` |
| Word insert at cursor | `context.document.getSelection().insertText("Hi", Word.InsertLocation.replace)` |
| Outlook item subject (read) | `Office.context.mailbox.item.subject` |
| Dialog | `Office.context.ui.displayDialogAsync(url, { height: 60, width: 30 }, cb)` |
| Per-document setting | `Office.context.document.settings.set("k", v); settings.saveAsync()` |

## FAQ
**Can an add-in read files on the user's disk?** No. Only what the user picks in a file input, or the current document through Office.js.

**Can I sell through Microsoft and let them bill?** Not for Office add-ins as of 2026-12; listings are free and billing is yours. SaaS offers in the commercial marketplace are a separate, heavier route (**verify** if you want transactable offers).

**Will my add-in work in the new Outlook?** Yes if it is a web add-in with a supported manifest; COM/VSTO no.

**XML or JSON manifest for a new Excel add-in?** JSON (GA since 2026-07-16) unless you must support older perpetual Office versions; then XML.

**Can custom functions run when Excel is closed?** No. Calculation happens in the client.

**How do I debug?** Desktop Windows: Edge DevTools attached to the WebView2 (F12 in the pane, or "Attach debugger" from the add-in menu). Web: browser DevTools. Mac: Safari Web Inspector with developer extras enabled.

**Can I use React/Vue?** Yes. Fluent UI React v9 matches Office visually.

**How do I support many tenants?** Treat each Entra tenant ID as a customer account in your backend; see [[Multi-Tenant and Team Accounts]].

## Unverified / changes fast
- Exact `manifestVersion`/schema URL for the unified manifest and minimum Office builds per host (GA date 2026-07-16 confirmed from the Microsoft 365 Developer blog; the field details are from memory).
- NAA brokered redirect URI format and host support list.
- Requirement-set numbers quoted (ExcelApi, Mailbox 1.12 for Smart Alerts), `roamingSettings` and `OfficeRuntime.storage` size limits, web payload limit.
- Marketplace certification section numbers and turnaround times.
- Google Apps Script custom-function time limit.
- Name of the manifest converter package.

## Real-world references
- Repos: OfficeDev/Office-Add-in-samples (official samples incl. Smart Alerts and NAA), OfficeDev/generator-office, OfficeDev/office-js-docs-pr (the docs source). Check licences (MIT for samples, from memory). See [[Reference Repos - Developer Tools, Editors and AI Apps]].
- Policies: [[Platform Policies and Guidelines Directory]] (Microsoft commercial marketplace certification policies, section 1100).
- Docs index: [[Official Documentation Directory]].

## Sources
- Microsoft 365 Developer blog, "Unified manifest for Office Add-ins now GA" (2026-07-16): GA for Word, Excel, PowerPoint after Outlook; one manifest for add-ins, Teams apps and Copilot — https://devblogs.microsoft.com/microsoft365dev/unified-manifest-for-office-add-ins-now-ga/ (checked 2026-12-01 via search summary).
- Microsoft Learn, unified manifest overview: OneNote and Project not supported — https://learn.microsoft.com/en-us/office/dev/add-ins/develop/unified-manifest-overview (2026-12).
- Microsoft Learn, "Publish your Office Add-in to Microsoft Marketplace": Partner Center submission, in-product availability — https://learn.microsoft.com/en-us/office/dev/add-ins/publish/publish-office-add-ins-to-appsource (2026-12).
- Microsoft Learn, AppSource submission FAQ: VSTO/COM cannot be submitted; listings free; do not change the app ID — https://learn.microsoft.com/office/dev/store/appsource-submission-faq (2026-12).
- Office.js API reference (Excel.run, custom functions, Smart Alerts) — https://learn.microsoft.com/en-us/javascript/api/overview (from memory of structure; check pages before use).

## Related
- [[App Types Playbook MOC]] · [[Browser Extensions Build Guide]] · [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]]
- [[AI Agents and MCP Servers as an App Type Build Guide]] · [[Web Apps and PWAs Build Guide]] · [[Plugin and Extension Architectures]]
- [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Multi-Tenant and Team Accounts]] · [[Licence Server and Activation Backend]]
- [[Template - Vite React SPA]] · [[Definition of Done Checklists per App Type]]
