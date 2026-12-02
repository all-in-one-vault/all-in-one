import { beforeEach, describe, expect, it } from "vitest";
import { useUiStore } from "@/stores/ui-store";

describe("ui store", () => {
  beforeEach(() => useUiStore.setState({ theme: "system", sidebarOpen: true }));

  it("sets the theme", () => {
    useUiStore.getState().setTheme("dark");
    expect(useUiStore.getState().theme).toBe("dark");
  });

  it("toggles the sidebar", () => {
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(false);
  });
});
