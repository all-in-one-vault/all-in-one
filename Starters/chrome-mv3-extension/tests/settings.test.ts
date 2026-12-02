import { beforeEach, describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { keywordItem } from "@/utils/settings";

describe("settings", () => {
  beforeEach(() => fakeBrowser.reset());

  it("falls back to the default keyword", async () => {
    expect(await keywordItem.getValue()).toBe("privacy");
  });

  it("persists a new keyword", async () => {
    await keywordItem.setValue("security");
    expect(await keywordItem.getValue()).toBe("security");
  });
});
