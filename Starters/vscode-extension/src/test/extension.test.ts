import * as assert from "node:assert/strict";
import * as vscode from "vscode";

suite("Word Tools extension", () => {
  suiteSetup(async () => {
    const ext = vscode.extensions.getExtension("your-publisher.word-tools");
    await ext?.activate();
  });

  test("registers its commands", async () => {
    const all = await vscode.commands.getCommands(true);
    assert.ok(all.includes("wordTools.insertDate"));
    assert.ok(all.includes("wordTools.showStats"));
  });

  test("Insert Date writes an ISO date into the editor", async () => {
    await vscode.workspace
      .getConfiguration("wordTools")
      .update("dateFormat", "iso", vscode.ConfigurationTarget.Global);
    const doc = await vscode.workspace.openTextDocument({ content: "", language: "plaintext" });
    await vscode.window.showTextDocument(doc);
    await vscode.commands.executeCommand("wordTools.insertDate");
    assert.match(doc.getText(), /^\d{4}-\d{2}-\d{2}$/);
  });
});
