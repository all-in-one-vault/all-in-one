import * as vscode from "vscode";
import type { DateFormat } from "./lib/text";

export const SECTION = "wordTools";

export function getConfig() {
  const c = vscode.workspace.getConfiguration(SECTION);
  return {
    showInStatusBar: c.get<boolean>("showInStatusBar", true),
    dateFormat: c.get<DateFormat>("dateFormat", "iso"),
    wordsPerMinute: c.get<number>("wordsPerMinute", 230),
  };
}
