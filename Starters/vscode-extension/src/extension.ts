import * as vscode from "vscode";
import { getConfig, SECTION } from "./config";
import { countWords, formatDate } from "./lib/text";
import { StatsPanel } from "./stats-panel";

export function activate(context: vscode.ExtensionContext): void {
  const status = vscode.window.createStatusBarItem("wordTools.count", vscode.StatusBarAlignment.Right, 100);
  status.name = "Word Tools: word count";
  status.command = "wordTools.showStats";
  context.subscriptions.push(status);

  let timer: NodeJS.Timeout | undefined;
  const updateStatus = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || !getConfig().showInStatusBar) {
        status.hide();
        return;
      }
      const words = countWords(editor.document.getText());
      status.text = `$(book) ${words.toLocaleString("en-GB")} words`;
      status.tooltip = "Click for word stats";
      status.show();
    }, 150); // debounce: large files + fast typing
  };

  context.subscriptions.push(
    vscode.commands.registerTextEditorCommand("wordTools.insertDate", (editor, edit) => {
      const text = formatDate(new Date(), getConfig().dateFormat);
      for (const sel of editor.selections) edit.replace(sel, text);
    }),
    vscode.commands.registerCommand("wordTools.showStats", () => StatsPanel.show(context.extensionUri)),
    vscode.window.onDidChangeActiveTextEditor(updateStatus),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document === vscode.window.activeTextEditor?.document) updateStatus();
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(SECTION)) updateStatus();
    }),
    { dispose: () => clearTimeout(timer) },
  );

  updateStatus();
}

export function deactivate(): void {
  // Everything is in context.subscriptions; nothing else to clean up.
}
