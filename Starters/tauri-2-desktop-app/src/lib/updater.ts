import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";

export type UpdateStatus =
  | { kind: "none" }
  | { kind: "available"; version: string; notes?: string; install: () => Promise<void> }
  | { kind: "error"; message: string };

export async function checkForUpdate(): Promise<UpdateStatus> {
  try {
    const update = await check();
    if (!update) return { kind: "none" };
    return {
      kind: "available",
      version: update.version,
      notes: update.body,
      install: async () => {
        await update.downloadAndInstall();
        await relaunch(); // on Windows the NSIS/MSI installer usually exits the app itself
      },
    };
  } catch (e) {
    return { kind: "error", message: e instanceof Error ? e.message : String(e) };
  }
}
