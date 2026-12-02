import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { afterEach, describe, expect, it } from "vitest";
import { ipc } from "../lib/ipc";

describe("ipc wrappers", () => {
  afterEach(() => clearMocks());

  it("passes camelCase args and returns the note", async () => {
    mockIPC((cmd, args) => {
      if (cmd === "add_note") {
        const { text } = args as { text: string };
        return { id: 1, text, createdAt: 0 };
      }
      throw new Error(`unexpected command ${cmd}`);
    });
    await expect(ipc.addNote("hello")).resolves.toEqual({ id: 1, text: "hello", createdAt: 0 });
  });

  it("surfaces Rust errors as rejections", async () => {
    mockIPC(() => {
      throw "Note is empty";
    });
    await expect(ipc.addNote("")).rejects.toBe("Note is empty");
  });
});
