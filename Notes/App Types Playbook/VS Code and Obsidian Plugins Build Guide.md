---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, editor-plugins]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build and publish VS Code extensions (vsce to the Marketplace, ovsx to Open VSX, PAT retirement on 2026-12-01 and Entra/OIDC publishing) and Obsidian plugins (sample plugin, settings tab, Vault API, GitHub releases, the May 2026 community directory with automated review)."
use-when: ["building a VS Code extension", "building an Obsidian plugin", "publishing to the VS Code Marketplace or Open VSX", "submitting a plugin to the Obsidian community directory", "setting up CI publishing after Azure DevOps global PATs retire"]
stack: [typescript, vscode-api, obsidian-api, esbuild, nodejs]
level: intermediate
---

# VS Code and Obsidian Plugins Build Guide

> [!summary] TL;DR
> - Both hosts load **TypeScript** packages bundled with **esbuild**. The host gives you UI, distribution and an audience; you write the feature.
> - **VS Code:** scaffold with `yo code`, package with `@vscode/vsce`, publish to the **Marketplace** and to **Open VSX** (`ovsx`) so Cursor, VSCodium and other forks get it.
> - **Azure DevOps global PATs retire on 2026-12-01** (per VS Code docs). Move CI to **Microsoft Entra ID** (`vsce publish --azure-credential`, vsce 2.26.1+) or **trusted publishing from GitHub Actions** (`vsce publish --oidc`, announced 2026-10-28).
> - **Obsidian:** start from `obsidianmd/obsidian-sample-plugin`, release `main.js` + `manifest.json` (+ `styles.css`) on a GitHub release whose tag equals the version, submit once through the **Obsidian Community directory** (launched May 2026). **Automated review runs on every version**, usually in minutes.
> - Money comes from a **service or a paid desktop app** behind the plugin, not from the listing.

## Use this note when
- You want a feature inside VS Code (commands, views, language help) or Obsidian (commands, views, note processing).
- Your app needs a "send to MyApp" bridge from the editor or the vault.
- Wrong note? Keyboard launchers are [[Raycast and PowerToys Command Palette Extensions]]; stream hardware plugins are [[Stream Deck and OBS Plugins Build Guide]]; general plugin architecture for your own app is [[Plugin and Extension Architectures]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| If your users... | Build |
|---|---|
| Write code all day | VS Code extension (+ Open VSX) |
| Keep notes, journals, research | Obsidian plugin |
| Need it on phones too | Obsidian plugin with `isDesktopOnly: false` and only Obsidian APIs (no Node) |
| Need heavy native work | Keep it in your desktop app; the plugin calls it via URI, HTTP on localhost or a CLI |

---

## VS Code extensions

### Scaffold and layout
```powershell
npx --package yo --package generator-code -- yo code   # choose "New Extension (TypeScript)", esbuild bundler
cd quick-wordcount
code .
```
```text
quick-wordcount/
  src/extension.ts      # activate / deactivate
  package.json          # manifest: contributes, engines, activationEvents
  esbuild.js            # bundler script (generated)
  .vscodeignore         # keep src/, node_modules out of the .vsix
  CHANGELOG.md  README.md  icon.png (128x128)
```

### Minimal working example: word count with status bar and setting
**`package.json`** (the important parts)

Not run — check before use.
```json
{
  "name": "quick-wordcount",
  "displayName": "Quick Word Count",
  "publisher": "your-publisher-id",
  "version": "0.0.1",
  "engines": { "vscode": "^1.90.0" },
  "main": "./dist/extension.js",
  "activationEvents": ["onStartupFinished"],
  "contributes": {
    "commands": [{ "command": "quickWordcount.count", "title": "Count Words" }],
    "configuration": {
      "title": "Quick Word Count",
      "properties": {
        "quickWordcount.showInStatusBar": { "type": "boolean", "default": true, "description": "Show the live count in the status bar." }
      }
    }
  }
}
```

**`src/extension.ts`**

Not run — check before use.
```ts
import * as vscode from "vscode";

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function activate(context: vscode.ExtensionContext) {
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  context.subscriptions.push(status);

  const refresh = () => {
    const enabled = vscode.workspace.getConfiguration("quickWordcount").get<boolean>("showInStatusBar", true);
    const editor = vscode.window.activeTextEditor;
    if (!enabled || !editor) { status.hide(); return; }
    const range = editor.selection.isEmpty ? undefined : editor.selection;
    status.text = `$(pencil) ${countWords(editor.document.getText(range))} words`;
    status.show();
  };

  context.subscriptions.push(
    vscode.commands.registerCommand("quickWordcount.count", () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;
      const range = editor.selection.isEmpty ? undefined : editor.selection;
      vscode.window.showInformationMessage(`${countWords(editor.document.getText(range))} words`);
    }),
    vscode.window.onDidChangeActiveTextEditor(refresh),
    vscode.window.onDidChangeTextEditorSelection(refresh),
    vscode.workspace.onDidChangeTextDocument(e => {
      if (e.document === vscode.window.activeTextEditor?.document) refresh();
    }),
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration("quickWordcount")) refresh();
    }),
  );
  refresh();
}

export function deactivate() {}
```
Press **F5** to open an Extension Development Host, then run "Count Words" from the Command Palette. Recent VS Code versions activate an extension automatically when a contributed command runs (from memory), so `activationEvents` can stay empty if you only need the command. `onStartupFinished` is used here because the status bar should appear without a command. Counting the whole document on every keystroke is fine for prose files; debounce it for huge files.

### Key VS Code APIs
| Area | API |
|---|---|
| Commands | `vscode.commands.registerCommand`, `contributes.commands`, `contributes.keybindings`, `contributes.menus` |
| UI | `window.showInformationMessage`, `showQuickPick`, `showInputBox`, `createStatusBarItem`, `withProgress` |
| Views | `window.registerTreeDataProvider` (sidebar trees), `window.createWebviewPanel` (custom HTML) |
| Files | `workspace.fs`, `workspace.findFiles`, `workspace.openTextDocument`, `FileSystemWatcher` |
| Editing | `TextEditor.edit`, `WorkspaceEdit`, `languages.registerCompletionItemProvider`, `registerHoverProvider` |
| Settings | `workspace.getConfiguration`, `contributes.configuration` |
| Secrets | `context.secrets` (SecretStorage, backed by the OS keychain) — never store tokens in settings |
| State | `context.globalState`, `context.workspaceState` |
| Tasks/terminals | `tasks.registerTaskProvider`, `window.createTerminal` |
| Language servers | `vscode-languageclient` for LSP-based language support |

### Package and publish (VS Code)
- `npx @vscode/vsce package` builds a `.vsix` you can install locally (`code --install-extension x.vsix`) or share.
- **Visual Studio Marketplace:** create a publisher at marketplace.visualstudio.com/manage, then `vsce publish`.
- **Auth, changing now:**
  - Traditional: an **Azure DevOps Personal Access Token** (Marketplace > Manage scope), kept in `VSCE_PAT`.
  - **Global PATs in Azure DevOps are retired on 2026-12-01** (VS Code publishing docs). Organisation-scoped PATs may still work; check.
  - Recommended: **Microsoft Entra ID**. In a pipeline, sign in with the Azure CLI and run `vsce publish --azure-credential` (needs vsce 2.26.1+). A third-party report says federated service principals can fail with "corporate credentials required" (vscode-vsce issue 1023, closed "not planned").
  - New: **trusted publishing** from GitHub Actions with `npx @vscode/vsce publish --oidc`; the credential lasts about 15 minutes (Microsoft blog, 2026-10-28).
- **Open VSX** (VSCodium, Cursor, Gitpod, other forks): Eclipse Foundation account, signed publisher agreement, create a namespace, then `npx ovsx publish -p $env:OVSX_PAT`. `semantic-release-vsce` can publish to both (`VSCE_PAT` and `OVSX_PAT`).
- Listing quality: 128x128 icon, README with a GIF, categories, `repository` field, a `CHANGELOG.md`. A **verified publisher** badge needs a domain you own (from memory).

### Updates (VS Code)
Installed extensions auto-update from the Marketplace or Open VSX by default. Bump `version`, publish, done. Use pre-release versions (`vsce publish --pre-release`) for beta testers.

---

## Obsidian plugins

### Scaffold and layout
```powershell
# Use the template on GitHub ("Use this template") from obsidianmd/obsidian-sample-plugin, then:
git clone https://github.com/you/word-goal "<vault>\.obsidian\plugins\word-goal"
cd "<vault>\.obsidian\plugins\word-goal"
npm install
npm run dev        # esbuild watch -> main.js
```
```text
word-goal/
  main.ts  manifest.json  styles.css (optional)
  versions.json        # plugin version -> minAppVersion
  esbuild.config.mjs  package.json  tsconfig.json
```
Enable it under Settings > Community plugins, and reload after changes (the community **Hot-Reload** plugin helps). **Remove all the sample code before submitting.**

### Minimal working example: word goal in the status bar, with settings
**`main.ts`**

Not run — check before use.
```ts
import { App, Notice, Plugin, PluginSettingTab, Setting } from "obsidian";

interface WordGoalSettings { goal: number }
const DEFAULTS: WordGoalSettings = { goal: 500 };

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

export default class WordGoalPlugin extends Plugin {
  settings!: WordGoalSettings;
  private statusEl!: HTMLElement;

  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.statusEl = this.addStatusBarItem();
    this.statusEl.setText("Words: -");
    this.addSettingTab(new WordGoalSettingTab(this.app, this));

    // registerEvent removes the listener automatically when the plugin is disabled
    this.registerEvent(this.app.workspace.on("editor-change", (editor) => this.show(countWords(editor.getValue()))));

    this.addCommand({
      id: "count-words", // don't prefix with the plugin id; Obsidian adds it
      name: "Count words in current note",
      editorCallback: (editor) => {
        const n = countWords(editor.getValue());
        this.show(n);
        new Notice(`${n} words`);
      },
    });
  }

  show(n: number) {
    this.statusEl.setText(`Words: ${n}/${this.settings.goal}`);
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  onunload() {}
}

class WordGoalSettingTab extends PluginSettingTab {
  constructor(app: App, private plugin: WordGoalPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl)
      .setName("Word goal")
      .setDesc("Target words per note.")
      .addText((t) =>
        t.setValue(String(this.plugin.settings.goal)).onChange(async (v) => {
          const n = Number(v);
          if (!Number.isFinite(n) || n <= 0) return;
          this.plugin.settings.goal = n;
          await this.plugin.saveSettings();
        }),
      );
  }
}
```

**`manifest.json`**

Not run — check before use.
```json
{
  "id": "word-goal",
  "name": "Word Goal",
  "version": "1.0.0",
  "minAppVersion": "1.5.0",
  "description": "Shows the word count of the current note against a goal in the status bar.",
  "author": "You",
  "isDesktopOnly": false
}
```

### Key Obsidian APIs
| Area | API |
|---|---|
| Lifecycle | `onload`, `onunload`, `loadData` / `saveData` (stored in the plugin folder's `data.json`) |
| Commands | `addCommand` with `callback`, `editorCallback` or `checkCallback` |
| UI | `addRibbonIcon`, `addStatusBarItem`, `Notice`, `Modal`, `SuggestModal`, `PluginSettingTab` + `Setting` |
| Views | `registerView` + `ItemView` for custom panes |
| Files | `app.vault.read/modify/create/process`, `app.fileManager.processFrontMatter` |
| Metadata | `app.metadataCache.getFileCache(file)` (links, tags, frontmatter, headings) |
| Events | `registerEvent(app.workspace.on(...))`, `registerEvent(app.vault.on("modify", ...))` |
| Network | `requestUrl` (avoids CORS; works on mobile) |
| Markdown | `registerMarkdownPostProcessor`, `registerMarkdownCodeBlockProcessor` |
| URIs | `registerObsidianProtocolHandler("my-action", params => ...)` for `obsidian://my-action?...` |
| Cleanup | `register`, `registerInterval`, `registerDomEvent` |

### Submission (Obsidian)
- A release = **`main.js`, `manifest.json` and optional `styles.css` attached to a GitHub release** whose **tag equals the version** (no `v` prefix). Keep `versions.json` in the repo.
- **Route:** the old process was a PR adding an entry to `community-plugins.json` in `obsidianmd/obsidian-releases`. Current docs point to the **Obsidian Community directory (community.obsidian.md)**, launched May 2026. You submit only the first version; updates come from your releases.
- **Automated review on every version:** checks policy compliance, code quality and known vulnerabilities. Results usually arrive within minutes; passing projects appear in search within 24 hours. A plugin that fails is removed from search within 24 hours; previously approved plugins stay available for now. Each project gets a **scorecard** (Obsidian warns of false positives and negatives).
- **Check locally first** with Obsidian's ESLint plugin for its guidelines (named in the May 2026 blog). A community `obsidian-plugin-validator` npm package also exists (unofficial).
- Rules from the docs: description starts with an action, no "This is a plugin" opening, 250 characters max, ends with a period, no emoji. Set `isDesktopOnly: true` if you use Node or Electron APIs (`fs`, `crypto`, `os`). `fundingUrl` only for donation links. Command IDs must not include the plugin ID.
- **Dynamic ads are not allowed** in listed plugins.

Release workflow sketch:

Not run — check before use.
```yaml
# .github/workflows/release.yml - push a tag like 1.0.1
name: release
on:
  push:
    tags: ["*"]
jobs:
  build:
    runs-on: ubuntu-latest
    permissions: { contents: write }
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22 }
      - run: npm ci && npm run build
      - run: gh release create "$GITHUB_REF_NAME" main.js manifest.json styles.css --title "$GITHUB_REF_NAME" --notes "See CHANGELOG"
        env: { GH_TOKEN: "${{ secrets.GITHUB_TOKEN }}" }
```
Drop `styles.css` from the command if you don't ship one.

### Updates (Obsidian)
Users get updates from your GitHub releases through Obsidian's plugin updater. For beta testers, the community **BRAT** plugin installs pre-release versions from a repo.

---

## Monetise (both)
- **Donations** (`fundingUrl`, GitHub Sponsors). The norm; modest income.
- **Freemium with a hosted service.** Plugin free, sync/AI/publishing backend paid. Obsidian's developer policies (docs.obsidian.md/Developer+policies, checked 2026-12-01 via search summary) apply to directory plugins: no obfuscated code, no dynamic ads loaded from the internet, no static ads outside the plugin's own UI, **no client-side telemetry**, no self-updating mechanism, and **network use must be explained** (which remote services and why). The 2026 Community directory shows **labels for paid plugins**, and developers set pricing tags in the developer dashboard; payment itself happens outside Obsidian. An "Access Disclosure" system (network, file system, clipboard) is announced but planned, not live. Say in the README and listing which features need payment or an account. Selling options and tax: [[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]].
- **VS Code:** the Marketplace has no built-in paid listings as last checked (**unverified**). Paid extensions use licence keys with your own checkout ([[Licensing and Anti-Piracy]]).
- **Plugins as a funnel** for your paid desktop app ("Send to MyApp").

---

## Feature ideas for this type
1. **Obsidian "App idea capture"**: a command creates a note from a [[Feature Ideas Bank]]-style template with frontmatter filled in.
2. **VS Code "Release notes from commits"**: drafts a CHANGELOG section from git log since the last tag.
3. **Obsidian dashboard of your apps**: pulls GitHub release download counts into a note via `requestUrl` (disclose network use).
4. **VS Code Luau/Roblox helper**: snippets and a status-bar check for your Roblox projects ([[Roblox Dev Tooling]]).
5. **Obsidian clipper target**: receives pages from your browser extension via an `obsidian://` handler ([[Browser Extensions Build Guide]]).
6. **VS Code "AI commit message"** using your own API key from SecretStorage ([[Claude API from TypeScript]]).
7. **Obsidian frontmatter linter** that enforces the vault's note standard ([[Note Standard - AI Reference Format]]).
8. **VS Code colour-token previewer** for your design tokens ([[Design Systems and Tokens]]).
9. **Obsidian "Daily log from chat"**: appends a dated entry to `Daily/YYYY-MM-DD.md`.
10. **VS Code tray-app bridge**: a status-bar item showing your focus-timer tray app's current session over a local HTTP endpoint.

## Good existing examples to study
- **VS Code:** GitLens (big UX), Error Lens (editor decorations), Todo Tree (tree views), Prettier (formatting provider), the official `vscode-extension-samples` repo.
- **Obsidian:** Dataview, Templater, Excalidraw, Calendar, Tasks; the official sample plugin.

## Worked example
**Build a small real one end to end: "Note Standard Check", an Obsidian plugin that checks the open note against this vault's [[Note Standard - AI Reference Format]].** One command lists missing frontmatter fields and required sections, flags bare `#word` tags outside code, and offers to set `updated:` to today. It uses only the `Vault`, `MetadataCache` and `FileManager` APIs, so it works on mobile too.

1. "Use this template" on `obsidianmd/obsidian-sample-plugin`, clone into `<vault>/.obsidian/plugins/note-standard-check`, `npm install`, `npm run dev`.
2. Delete the sample code; paste `main.ts` below; set `manifest.json` `id` to `note-standard-check`, `isDesktopOnly: false`.
3. Enable under Community plugins; run "Check note against standard" on a note with something missing.
4. Run Obsidian's ESLint guideline plugin locally, tag `1.0.0` (no `v`), let the release workflow attach the files.
5. Submit once through the Community directory; later versions are reviewed automatically on release.

Not run — check before use.
```ts
// main.ts
import { App, MarkdownView, Modal, Notice, Plugin, TFile, moment } from "obsidian";

const REQUIRED_FM = ["created", "updated", "tags", "source", "type", "summary", "use-when"];
const REQUIRED_HEADINGS = ["Use this note when", "Pitfalls", "Sources", "Related"];

type Finding = { level: "error" | "warn"; text: string };

export default class NoteStandardCheck extends Plugin {
  async onload() {
    this.addCommand({
      id: "check-current-note",
      name: "Check note against standard",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveViewOfType(MarkdownView)?.file;
        if (!file) return false;
        if (!checking) this.check(file);
        return true;
      },
    });
  }

  async check(file: TFile) {
    const cache = this.app.metadataCache.getFileCache(file);
    const text = await this.app.vault.cachedRead(file);
    const findings: Finding[] = [];
    const fm = cache?.frontmatter ?? {};

    for (const key of REQUIRED_FM) if (!(key in fm)) findings.push({ level: "error", text: `Frontmatter is missing \`${key}\`` });
    if (fm.type !== "moc" && typeof fm.summary === "string" && fm.summary.length < 30)
      findings.push({ level: "warn", text: "Summary is very short: say what the note gives you" });

    const headings = (cache?.headings ?? []).map((h) => h.heading.trim());
    for (const h of REQUIRED_HEADINGS) if (!headings.includes(h)) findings.push({ level: "error", text: `Missing section: ${h}` });
    if (!/^> \[!summary\]/m.test(text)) findings.push({ level: "error", text: "Missing TL;DR summary callout" });

    // Bare #word tags outside code: strip fenced and inline code, then look for #word not in frontmatter
    const body = text.replace(/^---[\s\S]*?\n---\n/, "").replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
    const bare = [...body.matchAll(/(^|\s)#([A-Za-z][\w/-]*)/g)].map((m) => m[2]).filter((t) => !/^[0-9a-f]{3,8}$/i.test(t));
    const hexy = [...body.matchAll(/(^|\s)#([0-9A-Fa-f]{6})\b/g)].map((m) => m[2]);
    if (bare.length) findings.push({ level: "warn", text: `Bare tags in the body: ${[...new Set(bare)].slice(0, 5).join(", ")}` });
    if (hexy.length) findings.push({ level: "error", text: `Colour codes outside backticks: ${hexy.slice(0, 3).map((h) => "`#" + h + "`").join(", ")}` });

    new ResultModal(this.app, file, findings).open();
  }
}

class ResultModal extends Modal {
  constructor(app: App, private file: TFile, private findings: Finding[]) { super(app); }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h3", { text: this.findings.length ? `${this.findings.length} issue(s)` : "Meets the standard" });
    const list = contentEl.createEl("ul");
    for (const f of this.findings) list.createEl("li", { text: `${f.level === "error" ? "✗" : "!"} ${f.text}` });

    const btn = contentEl.createEl("button", { text: "Set updated to today" });
    btn.onclick = async () => {
      await this.app.fileManager.processFrontMatter(this.file, (fm) => { fm.updated = moment().format("YYYY-MM-DD"); });
      new Notice("updated: set to today");
      this.close();
    };
  }

  onClose() { this.contentEl.empty(); }
}
```
Why these APIs: `metadataCache` gives headings and frontmatter already parsed (no YAML library), `cachedRead` avoids disk reads, and `processFrontMatter` edits YAML safely without touching the body. `checkCallback` hides the command when no Markdown note is open. `moment` is re-exported by the `obsidian` module, so no extra dependency. The hex-colour rule matches the vault rule that colour codes go in backticks.

Same idea in VS Code: register a `DiagnosticCollection` and run the checks on `onDidSaveTextDocument` for `*.md` files, so problems appear in the Problems panel ([[Template - VS Code Extension]]).

## What great looks like (acceptance bar)
| Area | VS Code | Obsidian |
|---|---|---|
| Start-up cost | Activation under ~50 ms (check "Developer: Show Running Extensions"); narrow activation events; bundle under ~1 MB unless it ships a language server | `onload` does no vault-wide scans; heavy work waits for `app.workspace.onLayoutReady` |
| Cleanup | Everything in `context.subscriptions`; `deactivate` returns a promise if it must flush | Every listener via `registerEvent`/`registerDomEvent`/`registerInterval`; views detached in `onunload` |
| UI fit | Uses codicons, theme colour tokens (`var(--vscode-*)`), no hard-coded colours in webviews | Uses Obsidian CSS variables (`--background-primary`, `--text-normal`), works in light/dark and with popular themes |
| Commands | Clear titles with a category (`"category": "Quick Word Count"`); keybindings only where expected | Command names without the plugin name; `checkCallback` hides irrelevant commands |
| Settings | Typed `contributes.configuration` with descriptions and enums; reacts live to changes | Setting tab with headings (`new Setting(...).setHeading()`), sensible defaults |
| Platform reach | Works in remote (SSH/WSL/Dev Containers) and, if possible, as a web extension on vscode.dev | `isDesktopOnly: false` where possible; tested on Android/iOS |
| Security | Webviews with strict CSP and nonces; secrets in `SecretStorage`; no `eval` | No `innerHTML` with note content; `requestUrl` only to disclosed hosts |
| Privacy | Respects `vscode.env.isTelemetryEnabled`; telemetry documented | No network calls without disclosure in README |
| Tests | `@vscode/test-cli` integration tests in CI | Pure functions unit-tested; manual test vault checked in |
| Listing | 128×128 icon, GIF in README, categories, keywords, changelog, `galleryBanner` | Screenshot/GIF in README, clear description following the directory rules |

## What the best extensions and plugins do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Inline information where the eye already is | GitLens (blame), Error Lens (inline diagnostics) | Decorations beat panels |
| Zero-config defaults that work on install | Prettier, ESLint, Dataview | Value in the first 30 seconds |
| Getting-started walkthrough | Many Microsoft extensions (`contributes.walkthroughs`) | Onboarding inside the editor |
| Rich custom views (webview / ItemView) | Excalidraw (Obsidian), Thunder Client | When text is not enough, a full view earns its place |
| Query language over the user's data | Dataview, Tasks (Obsidian) | Turn notes into a database |
| Templates with logic | Templater (Obsidian), snippets (VS Code) | Automation is the most requested category |
| AI chat participant / tools | GitHub Copilot Chat, extensions contributing `@participants` and language-model tools | In 2026 users expect AI entry points inside the editor |
| Works offline, syncs via the host | Obsidian plugins storing data in the vault | Users trust plugins that keep data in their files |
| Command palette first, mouse second | Every top extension | Power users live in `Ctrl+Shift+P` / `Ctrl+P` |

## VS Code webview with a strict CSP (copy this, do not improvise)
Not run — check before use.
```ts
import * as vscode from "vscode";

export function openPanel(context: vscode.ExtensionContext) {
  const panel = vscode.window.createWebviewPanel("stats", "Stats", vscode.ViewColumn.Beside, {
    enableScripts: true,
    localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "media")],
    retainContextWhenHidden: false,               // cheaper; restore state with getState/setState
  });
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const script = panel.webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, "media", "main.js"));
  const style = panel.webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, "media", "main.css"));
  panel.webview.html = `<!doctype html><html><head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${panel.webview.cspSource} https: data:; style-src ${panel.webview.cspSource}; script-src 'nonce-${nonce}';">
    <link rel="stylesheet" href="${style}">
  </head><body><div id="app"></div><script nonce="${nonce}" src="${script}"></script></body></html>`;

  panel.webview.onDidReceiveMessage((msg) => {
    if (msg?.type === "open" && typeof msg.path === "string") {
      void vscode.window.showTextDocument(vscode.Uri.file(msg.path));   // validate inputs: messages are untrusted
    }
  }, undefined, context.subscriptions);
  void panel.webview.postMessage({ type: "data", items: [] });
}
// media/main.js: const vscode = acquireVsCodeApi(); window.addEventListener("message", e => render(e.data));
// CSS: use var(--vscode-editor-foreground), var(--vscode-button-background) so every theme works.
```

## VS Code: AI chat participant using the user's chosen model
VS Code exposes a Language Model API (`vscode.lm`) and chat participants, so an extension can add `@yourname` to the chat view and use whatever model the user has access to (Copilot or other providers). API shape from memory of 2024–2025 docs; **unverified** for current VS Code, check the "Chat extensions" guide.

Not run — check before use.
```json
// package.json excerpt
"contributes": {
  "chatParticipants": [{
    "id": "luau-helper.luau",
    "name": "luau",
    "fullName": "Luau Helper",
    "description": "Review Roblox Luau code for remote and DataStore safety",
    "isSticky": true,
    "commands": [{ "name": "review", "description": "Review the current file" }]
  }]
}
```
```ts
export function activate(context: vscode.ExtensionContext) {
  const participant = vscode.chat.createChatParticipant("luau-helper.luau", async (request, _ctx, stream, token) => {
    const editor = vscode.window.activeTextEditor;
    const code = request.command === "review" && editor ? editor.document.getText() : "";
    if (request.command === "review" && !code) { stream.markdown("Open a `.luau` file first."); return; }

    const messages = [
      vscode.LanguageModelChatMessage.User(
        "You review Roblox Luau. Check: server validates every RemoteEvent argument (type, range, rate), " +
        "DataStore calls are wrapped in pcall with retries, no client-trusted currency. Answer with a short list."),
      vscode.LanguageModelChatMessage.User(code ? `File:\n\`\`\`lua\n${code.slice(0, 20_000)}\n\`\`\`` : request.prompt),
    ];
    try {
      const response = await request.model.sendRequest(messages, {}, token);   // the model the user picked in the chat view
      for await (const chunk of response.text) stream.markdown(chunk);
    } catch (e) {
      if (e instanceof vscode.LanguageModelError) stream.markdown(`Model error: ${e.message}`);
      else throw e;
    }
  });
  participant.iconPath = vscode.Uri.joinPath(context.extensionUri, "icon.png");
  context.subscriptions.push(participant);
}
```
This is the second worked example's core: a **Roblox game team** gets a `@luau /review` command in VS Code with no API key handling in the extension, because the host provides the model. Pair it with Luau LSP and Rojo ([[Roblox Dev Tooling]]) and the security rules in the Roblox notes. Cap the code sent (here 20,000 characters) and tell users the file goes to their chosen model provider.

## VS Code: integration tests in CI
Not run — check before use.
```js
// .vscode-test.mjs  — npm i -D @vscode/test-cli @vscode/test-electron mocha @types/mocha
import { defineConfig } from "@vscode/test-cli";
export default defineConfig({
  files: "out/test/**/*.test.js",
  version: "stable",            // also run "insiders" and your engines minimum, e.g. "1.90.0"
  workspaceFolder: "./test-fixtures",
  mocha: { timeout: 20000 },
});
```
```ts
// src/test/count.test.ts
import * as assert from "node:assert";
import * as vscode from "vscode";
suite("Quick Word Count", () => {
  test("command counts words", async () => {
    const doc = await vscode.workspace.openTextDocument({ content: "one two three" });
    await vscode.window.showTextDocument(doc);
    await vscode.commands.executeCommand("quickWordcount.count");
    assert.ok(true); // assert on status bar text via an exported getter in real tests
  });
});
```
Run `npx vscode-test`; on Linux CI wrap with `xvfb-run -a`.

## VS Code web extensions (vscode.dev, github.dev)
Add `"browser": "./dist/web/extension.js"` to `package.json` and bundle a second target for the browser (no Node built-ins: use `vscode.workspace.fs`, `fetch`, no `child_process`). Test with `npx @vscode/test-web --extensionDevelopmentPath=.`. Extensions with only a `browser` entry also run on desktop.

## Obsidian: a custom view (side pane) done properly
Not run — check before use.
```ts
import { ItemView, Plugin, WorkspaceLeaf } from "obsidian";
export const VIEW_TYPE = "word-goal-view";

class GoalView extends ItemView {
  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return "Word goals"; }
  getIcon() { return "target"; }                      // Lucide icon name
  async onOpen() {
    const el = this.contentEl; el.empty();
    el.createEl("h4", { text: "Today" });
    const list = el.createEl("ul");
    for (const f of this.app.vault.getMarkdownFiles().filter((f) => f.stat.mtime > Date.now() - 86_400_000).slice(0, 50))
      list.createEl("li", { text: f.basename });      // createEl/setText escape text: no innerHTML
  }
  async onClose() { this.contentEl.empty(); }
}

export default class WordGoalPlugin extends Plugin {
  async onload() {
    this.registerView(VIEW_TYPE, (leaf: WorkspaceLeaf) => new GoalView(leaf));
    this.addRibbonIcon("target", "Open word goals", () => this.activateView());
    this.addCommand({ id: "open-view", name: "Open word goals", callback: () => this.activateView() });
  }
  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) { leaf = workspace.getRightLeaf(false)!; await leaf.setViewState({ type: VIEW_TYPE, active: true }); }
    workspace.revealLeaf(leaf);
  }
  // Do not detach leaves in onunload (Obsidian guidelines changed to keep user layout, from memory)
}
```
Obsidian's plugin guidelines (as remembered) also ask: use `this.app` not the global `app`, avoid `vault.modify` on the active file (use `Editor` or `vault.process`), prefer `normalizePath()` for user paths, and avoid default hotkeys.

## Obsidian: Bases
Obsidian 1.9 (2025) added **Bases**, database-like views over notes' properties (`.base` files). Plugins that previously built table views (Dataview-style) should check whether the Bases API lets them register custom views or functions before building their own (an API for custom Bases views was reported for 1.10, **unverified**). Keep using `metadataCache` and `processFrontMatter` for property reads/writes.

## Common AI mistakes on editor plugins
1. **`"activationEvents": ["*"]`** (activate on start-up for everything). Slows every VS Code launch.
2. **Webviews without CSP**, inline scripts, or `localResourceRoots` left wide open.
3. **Storing tokens in settings** (`settings.json` syncs and is plain text) instead of `SecretStorage`.
4. **Using Node `fs` in an Obsidian plugin** marked `isDesktopOnly: false`; it crashes on mobile.
5. **Global `app` in Obsidian** instead of `this.app`; flagged by review.
6. **Prefixing Obsidian command IDs/names with the plugin name**; the host already does.
7. **Leaving sample-plugin code** (the ribbon dice, sample modal) in a submission.
8. **Forgetting Open VSX**, so Cursor/VSCodium users cannot install.
9. **Publishing with a global Azure DevOps PAT after 2026-12-01.**
10. **Assuming the Language Model API is always available**; handle no-model and consent errors.

---

## Pitfalls
- **API churn:** pin `engines.vscode` / `minAppVersion` honestly and test on the oldest version you claim.
- **Activation cost (VS Code):** heavy work at activation slows every user's start-up. Use specific activation events and lazy imports.
- **Mobile Obsidian has no Node.** Anything using `fs` must be desktop-only; prefer the `Vault` API.
- **Leaks on disable:** use `this.register*` helpers in Obsidian and `context.subscriptions` in VS Code.
- **Touching files outside the vault** or phoning home without saying so: reviewers and users notice.
- **Forks install from Open VSX.** Publish there too.
- **CI breaks on 2026-12-01** if it still uses a global Azure DevOps PAT.
- **Obsidian tag with a `v` prefix** doesn't match the version and the release isn't found.
- **Remote development**: VS Code extensions run on the remote side by default; UI-only extensions need `"extensionKind": ["ui"]`.
- **Webview message trust**: messages from a webview are untrusted input; validate before acting.
- **Obsidian layout-ready**: scanning the vault in `onload` before `onLayoutReady` slows start-up for big vaults.
- **Language Model API quotas and consent**: requests can fail or be rate-limited; show a clear message.

## Checklist
- [ ] VS Code: `.vscodeignore` excludes sources; bundle built with esbuild; icon, README, CHANGELOG
- [ ] VS Code: publishing auth moved off global PATs; Open VSX publish in the same job
- [ ] Obsidian: sample code removed; description rules met; `isDesktopOnly` correct
- [ ] Obsidian: ESLint guideline check passes locally before tagging
- [ ] Both: network use and data storage disclosed in README
- [ ] Both: tested on the minimum host version
- [ ] VS Code: activation time measured; webview CSP with nonce; `@vscode/test-cli` tests in CI
- [ ] VS Code: works in Remote-SSH/WSL; `extensionKind` set correctly
- [ ] Obsidian: no work in `onload` that can wait for `onLayoutReady`; tested on mobile if not desktop-only
- [ ] Obsidian: uses `this.app`, `normalizePath`, `createEl` (no `innerHTML`)

## Quick reference
| Task | Command |
|---|---|
| Scaffold VS Code ext | `npx --package yo --package generator-code -- yo code` |
| Package .vsix | `npx @vscode/vsce package` |
| Publish (Entra) | `npx @vscode/vsce publish --azure-credential` |
| Publish (GitHub OIDC) | `npx @vscode/vsce publish --oidc` |
| Publish Open VSX | `npx ovsx publish -p $env:OVSX_PAT` |
| Obsidian dev build | `npm run dev` inside `<vault>/.obsidian/plugins/<id>/` |
| Obsidian release | GitHub release tag = `manifest.json` version, assets `main.js`, `manifest.json`, `styles.css` |

## FAQ
**What does publishing cost?**
Nothing: the VS Code Marketplace, Open VSX and the Obsidian Community directory are free. You need an Azure DevOps/Entra identity for the Marketplace and an Eclipse account for Open VSX.

**What breaks on 2026-12-01?**
Global Azure DevOps PATs retire. CI that publishes with `VSCE_PAT` from a global PAT must move to `--azure-credential` (Entra) or `--oidc` trusted publishing from GitHub Actions.

**Why publish to Open VSX as well?**
Cursor, VSCodium, Gitpod and other forks install from Open VSX, not the Microsoft Marketplace.

**How long does Obsidian review take now?**
Automated review runs on every version and usually finishes in minutes; passing plugins appear in search within about 24 hours (as of the May 2026 directory launch).

**Can an Obsidian plugin use Node APIs?**
Only on desktop: set `isDesktopOnly: true` if you use `fs`, `crypto` or Electron. Mobile has no Node; use the Vault API and `requestUrl`.

**Can I charge for a plugin?**
Neither host has paid listings. Use donations, a paid hosted service with clear disclosure, or a licence key from your own checkout (VS Code). Obsidian bans dynamic ads in listed plugins.

**Where should an extension keep API keys?**
VS Code: `context.secrets` (SecretStorage). Obsidian: plugin `data.json` is plain text in the vault, so warn users or keep keys in your desktop app instead.

**How do I test against old host versions?**
VS Code: `@vscode/test-electron` can download a specific version. Obsidian: keep an older installer or test with the `minAppVersion` you claim.
**Can my VS Code extension use AI without its own API key?**
Yes, through the Language Model API: a chat participant or language-model tool uses the model the user already has in VS Code. The user must consent, and availability depends on their setup.

**How do I support vscode.dev?**
Add a `browser` entry bundled without Node APIs and test with `@vscode/test-web`. Many simple extensions can ship one browser bundle for both.

**Should my Obsidian plugin store data in `data.json` or in notes?**
Settings in `data.json`; user content in notes (Markdown + frontmatter) so it survives without the plugin and syncs with the vault.

---

## Unverified / changes fast
- Whether organisation-scoped Azure DevOps PATs keep working for vsce after 2026-12-01.
- `--oidc` trusted-publishing setup details (Marketplace side configuration).
- Obsidian: exact wording on paid features beyond the paid labels and network-use disclosure (confirmed 2026-12-01); launch date of the planned Access Disclosure system; exact name of Obsidian's ESLint plugin package.
- Marketplace paid listings (believed not to exist). Verified publisher requirements.
- Chat participant / `vscode.lm` API shape and contribution point names; Language Model tool API.
- Obsidian Bases plugin API (custom views) and the "do not detach leaves" guideline wording.
- `@vscode/test-cli` config options.

## Real-world references
- [[Template - VS Code Extension]] — the AI Build Kit starter for VS Code extensions.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — GitLens, Dataview and editor-extension repos to study.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how editors structure extension hosts.
- [[Platform Policies and Guidelines Directory]] — Marketplace and Obsidian developer policies.
- VS Code extension API: https://code.visualstudio.com/api
- Obsidian developer docs: https://docs.obsidian.md/
- Obsidian sample plugin: https://github.com/obsidianmd/obsidian-sample-plugin

## Sources
- https://docs.obsidian.md/Developer+policies and https://obsidian.md/blog/future-of-plugins/ — prohibited practices (obfuscation, dynamic ads, client-side telemetry, self-updating), network-use disclosure, paid-plugin labels and pricing tags in the 2026 directory, planned Access Disclosure (search summary, checked 2026-12-01).
- https://code.visualstudio.com/api/working-with-extensions/publishing-extension — vsce, PAT retirement 2026-12-01, Entra `--azure-credential`, vsce 2.26.1+ (checked 2026-11).
- https://developer.microsoft.com/blog/trusted-publishing-visual-studio-marketplace/ — trusted publishing with `--oidc`, 15-minute credential (2026-10-28).
- https://devblogs.microsoft.com/devops/retirement-of-global-personal-access-tokens-in-azure-devops — global PAT retirement announcement (2025-12-12).
- https://dev.classmethod.jp/en/articles/publish-vscode-extension-ci-marketplace-openvsx-npm/ — federated service principal caveat (vscode-vsce 1023).
- https://code.visualstudio.com/api/working-with-extensions/continuous-integration — CI publishing.
- https://npmjs.com/package/semantic-release-vsce — dual publishing.
- https://dev.to/diana_tang/complete-guide-publishing-vs-code-extensions-to-both-marketplaces-4d58 — Open VSX walkthrough.
- https://obsidian.md/blog/future-of-plugins/ — community directory, automated review every version, scorecards, ESLint plugin (May 2026, checked 2026-11).
- https://alternativeto.net/news/2026/5/obsidian-launches-community-hub-with-automated-plugin-reviews-and-enhanced-safety/ — third-party summary of the launch.
- https://forum.obsidian.md/t/please-publish-automated-review-lint-rules-or-a-local-check-script-and-a-first-class-mobile-save-share-api-for-export-plugins/116376 — community validator package.
- https://docs.obsidian.md/Plugins/Releasing/Submit+your+plugin — release assets and submission.
- https://docs.obsidian.md/community-directory/submission-requirements-for-plugins — description and manifest rules.
- https://docs.obsidian.md/community-directory/faq — directory FAQ.
- https://code.visualstudio.com/api/extension-guides/webview — webview CSP and `asWebviewUri` (from memory, not re-fetched 2026-12-01).
- https://code.visualstudio.com/api/extension-guides/chat — chat participants and Language Model API (from memory).
- https://code.visualstudio.com/api/working-with-extensions/testing-extension — `@vscode/test-cli` (from memory).
- https://docs.obsidian.md/Plugins/Releasing/Plugin+guidelines — Obsidian plugin guidelines (from memory).

## Related
- [[Figma, Blender and Roblox Studio Plugins Build Guide]] — plugins for creative tools
- [[Plugin and Extension Architectures]] — designing plugin systems for your own apps
- [[Raycast and PowerToys Command Palette Extensions]] · [[Stream Deck and OBS Plugins Build Guide]]
- [[Browser Extensions Build Guide]] — clipper source
- [[TypeScript Essentials for Apps]] · [[Editors and IDE Setup]]
- [[App Types Playbook MOC]]
