import { app, type IpcMainInvokeEvent, session, shell, type WebContents } from "electron";

const DEV_URL = process.env.ELECTRON_RENDERER_URL; // set by electron-vite in dev

/** Is this URL our own UI (dev server or packaged file)? */
export function isAppUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (DEV_URL && url.origin === new URL(DEV_URL).origin) return true;
    return url.protocol === "file:";
  } catch {
    return false;
  }
}

export function isSafeExternalUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "mailto:";
  } catch {
    return false;
  }
}

/** Throw if an IPC message did not come from our own top-level frame. */
export function assertTrustedSender(event: IpcMainInvokeEvent): void {
  const frame = event.senderFrame;
  if (!frame || frame.parent !== null || !isAppUrl(frame.url)) {
    throw new Error("Untrusted IPC sender");
  }
}

/** Apply to every webContents the app creates. */
export function hardenWebContents(contents: WebContents): void {
  contents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  contents.on("will-navigate", (event, url) => {
    if (!isAppUrl(url)) event.preventDefault();
  });
  contents.on("will-attach-webview", (event) => event.preventDefault());
}

export function hardenSession(): void {
  // Deny camera, mic, notifications, geolocation, etc. unless you add an explicit allow-list.
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
}

export function hardenApp(): void {
  app.on("web-contents-created", (_e, contents) => hardenWebContents(contents));
}
