import * as vscode from "vscode";
import { getConfig } from "./config";
import { computeStats } from "./lib/text";

type FromWebview = { type: "refresh" } | { type: "ready" };

function isFromWebview(msg: unknown): msg is FromWebview {
  const t = (msg as { type?: unknown } | null)?.type;
  return t === "refresh" || t === "ready";
}

function nonce(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from({ length: 32 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export class StatsPanel {
  static readonly viewType = "wordTools.stats";
  private static current: StatsPanel | undefined;

  private readonly disposables: vscode.Disposable[] = [];

  static show(extensionUri: vscode.Uri): void {
    if (StatsPanel.current) {
      StatsPanel.current.panel.reveal(vscode.ViewColumn.Beside);
      StatsPanel.current.postStats();
      return;
    }
    const panel = vscode.window.createWebviewPanel(
      StatsPanel.viewType,
      "Word Stats",
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        localResourceRoots: [vscode.Uri.joinPath(extensionUri, "media")],
        retainContextWhenHidden: false,
      },
    );
    StatsPanel.current = new StatsPanel(panel, extensionUri);
  }

  private constructor(
    private readonly panel: vscode.WebviewPanel,
    private readonly extensionUri: vscode.Uri,
  ) {
    this.panel.webview.html = this.html();
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    this.panel.webview.onDidReceiveMessage(
      (msg: unknown) => {
        if (isFromWebview(msg)) this.postStats(); // both messages mean "send me fresh stats"
      },
      null,
      this.disposables,
    );
    vscode.window.onDidChangeActiveTextEditor(() => this.postStats(), null, this.disposables);
  }

  private postStats(): void {
    const editor = vscode.window.activeTextEditor;
    const stats = computeStats(editor?.document.getText() ?? "", getConfig().wordsPerMinute);
    void this.panel.webview.postMessage({
      type: "stats",
      file: editor ? vscode.workspace.asRelativePath(editor.document.uri) : null,
      ...stats,
    });
  }

  private html(): string {
    const webview = this.panel.webview;
    const media = (file: string) =>
      webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "media", file));
    const n = nonce();
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy"
        content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${n}'; img-src ${webview.cspSource} data:;">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${media("stats.css")}">
  <title>Word Stats</title>
</head>
<body>
  <h1>Word stats</h1>
  <p id="file" class="muted">No file</p>
  <dl>
    <dt>Words</dt><dd id="words">–</dd>
    <dt>Characters</dt><dd id="characters">–</dd>
    <dt>Lines</dt><dd id="lines">–</dd>
    <dt>Reading time</dt><dd id="minutes">–</dd>
  </dl>
  <button id="refresh" type="button">Refresh</button>
  <script nonce="${n}" src="${media("stats.js")}"></script>
</body>
</html>`;
  }

  private dispose(): void {
    StatsPanel.current = undefined;
    while (this.disposables.length) this.disposables.pop()?.dispose();
  }
}
