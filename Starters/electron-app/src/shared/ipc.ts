export type Note = { id: string; text: string; createdAt: number };

export type UpdateStatus =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "available"; version: string }
  | { state: "downloaded"; version: string }
  | { state: "error"; message: string };

/** invoke channels: renderer → main, with a result. */
export interface InvokeChannels {
  "app:version": { args: []; result: string };
  "notes:list": { args: []; result: Note[] };
  "notes:add": { args: [text: string]; result: Note };
  "notes:remove": { args: [id: string]; result: void };
  "shell:open-external": { args: [url: string]; result: void };
  "update:install": { args: []; result: void };
}

/** event channels: main → renderer, fire and forget. */
export interface EventChannels {
  "update:status": UpdateStatus;
}

/** What the preload exposes as window.api. */
export interface Api {
  invoke<K extends keyof InvokeChannels>(channel: K, ...args: InvokeChannels[K]["args"]): Promise<InvokeChannels[K]["result"]>;
  on<K extends keyof EventChannels>(channel: K, listener: (payload: EventChannels[K]) => void): () => void;
}

export const INVOKE_CHANNELS = [
  "app:version",
  "notes:list",
  "notes:add",
  "notes:remove",
  "shell:open-external",
  "update:install",
] as const satisfies readonly (keyof InvokeChannels)[];

export const EVENT_CHANNELS = ["update:status"] as const satisfies readonly (keyof EventChannels)[];
