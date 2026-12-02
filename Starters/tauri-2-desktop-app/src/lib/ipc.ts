import { invoke } from "@tauri-apps/api/core";

export type Note = { id: number; text: string; createdAt: number };

export const ipc = {
  listNotes: () => invoke<Note[]>("list_notes"),
  addNote: (text: string) => invoke<Note>("add_note", { text }),
  deleteNote: (id: number) => invoke<void>("delete_note", { id }),
  appVersion: () => invoke<string>("app_version"),
};

/** Rust AppError serialises to a string; normalise whatever comes back. */
export function errorMessage(e: unknown): string {
  return typeof e === "string" ? e : e instanceof Error ? e.message : "Unknown error";
}
