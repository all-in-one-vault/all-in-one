import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { __resetMock } from "@/api/todos";
import { TodoList } from "@/components/TodoList";
import { renderWithQuery } from "./render";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, className }: { children: ReactNode; className?: string }) => (
    <a href="/" className={className}>
      {children}
    </a>
  ),
}));

describe("TodoList", () => {
  beforeEach(() =>
    __resetMock([
      { id: "a", title: "Open task", done: false, createdAt: "2026-11-28T00:00:00.000Z" },
      { id: "b", title: "Done task", done: true, createdAt: "2026-11-28T00:00:00.000Z" },
    ]),
  );

  it("filters to open todos", async () => {
    renderWithQuery(<TodoList filter="open" />);
    expect(await screen.findByText("Open task")).toBeInTheDocument();
    expect(screen.queryByText("Done task")).not.toBeInTheDocument();
  });

  it("toggles a todo optimistically", async () => {
    renderWithQuery(<TodoList filter="all" />);
    const box = await screen.findByRole("checkbox", { name: /Open task/ });
    await userEvent.click(box);
    await waitFor(() => expect(box).toBeChecked());
  });
});
