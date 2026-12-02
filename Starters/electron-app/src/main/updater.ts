import type { BrowserWindow } from "electron";
import { app } from "electron";
import electronUpdater from "electron-updater";
import type { UpdateStatus } from "@shared/ipc";

const { autoUpdater } = electronUpdater; // CJS package: default import then destructure

export function setupAutoUpdate(win: BrowserWindow): void {
  if (!app.isPackaged) return; // no updates in dev

  const send = (status: UpdateStatus) => {
    if (!win.isDestroyed()) win.webContents.send("update:status", status);
  };

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => send({ state: "checking" }));
  autoUpdater.on("update-available", (info) => send({ state: "available", version: info.version }));
  autoUpdater.on("update-not-available", () => send({ state: "idle" }));
  autoUpdater.on("update-downloaded", (info) => send({ state: "downloaded", version: info.version }));
  autoUpdater.on("error", (err) => send({ state: "error", message: err.message }));

  void autoUpdater.checkForUpdates();
  setInterval(() => void autoUpdater.checkForUpdates(), 6 * 60 * 60 * 1000); // every 6 h
}

export function installUpdateNow(): void {
  autoUpdater.quitAndInstall(false, true);
}
