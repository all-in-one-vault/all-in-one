import { app, ipcMain, shell } from "electron";
import { z } from "zod";
import type { InvokeChannels } from "@shared/ipc";
import type { NotesStore } from "./notes-store";
import { assertTrustedSender, isSafeExternalUrl } from "./security";
import { installUpdateNow } from "./updater";

type Handler<K extends keyof InvokeChannels> = (
  ...args: InvokeChannels[K]["args"]
) => InvokeChannels[K]["result"] | Promise<InvokeChannels[K]["result"]>;

/** Typed ipcMain.handle with a sender check on every call. */
function handle<K extends keyof InvokeChannels>(channel: K, fn: Handler<K>): void {
  ipcMain.handle(channel, (event, ...args: unknown[]) => {
    assertTrustedSender(event);
    return fn(...(args as InvokeChannels[K]["args"]));
  });
}

export function registerIpc(notes: NotesStore): void {
  handle("app:version", () => app.getVersion());
  handle("notes:list", () => notes.list());
  handle("notes:add", (text) => notes.add(text)); // Zod validates inside the store
  handle("notes:remove", (id) => notes.remove(id));
  handle("shell:open-external", async (url) => {
    const parsed = z.url().parse(url);
    if (!isSafeExternalUrl(parsed)) throw new Error("Only https and mailto links can be opened");
    await shell.openExternal(parsed);
  });
  handle("update:install", () => installUpdateNow());
}
