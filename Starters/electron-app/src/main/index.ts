import { app, BrowserWindow } from "electron";
import { join } from "node:path";
import { registerIpc } from "./ipc-handlers";
import { NotesStore } from "./notes-store";
import { hardenApp, hardenSession } from "./security";
import { setupAutoUpdate } from "./updater";

// One instance only; a second launch focuses the first window.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 960,
    height: 680,
    minWidth: 480,
    minHeight: 360,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#111827",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: true,
    },
  });

  win.once("ready-to-show", () => win.show());

  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void win.loadFile(join(__dirname, "../renderer/index.html"));
  }
  return win;
}

app.on("second-instance", () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

hardenApp();

app.whenReady().then(async () => {
  app.setAppUserModelId("uk.example.myelectronapp"); // must match appId for Windows notifications
  hardenSession();

  const notes = new NotesStore(join(app.getPath("userData"), "notes.json"));
  await notes.load();
  registerIpc(notes);

  mainWindow = createWindow();
  setupAutoUpdate(mainWindow);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) mainWindow = createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
