import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { env } from "@/env";
import { type Theme, useUiStore } from "@/stores/ui-store";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  notFoundComponent: () => <p className="p-8">Page not found.</p>,
  errorComponent: ({ error }) => (
    <div role="alert" className="p-8 text-red-600">
      Something went wrong: {error instanceof Error ? error.message : String(error)}
    </div>
  ),
});

function RootLayout() {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);

  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between border-b border-slate-200 px-6 py-3 dark:border-slate-800">
        <nav className="flex gap-4 text-sm font-medium">
          <Link to="/" activeProps={{ className: "text-accent" }} activeOptions={{ exact: true }}>
            {env.VITE_APP_NAME}
          </Link>
          <Link to="/todos" search={{ filter: "all" }} activeProps={{ className: "text-accent" }}>
            Todos
          </Link>
        </nav>
        <label className="text-sm">
          Theme{" "}
          <select
            className="rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-700"
            value={theme}
            onChange={(e) => setTheme(e.target.value as Theme)}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">
        <Outlet />
      </main>
      {env.DEV && (
        <>
          <TanStackRouterDevtools position="bottom-right" />
          <ReactQueryDevtools buttonPosition="bottom-left" />
        </>
      )}
    </div>
  );
}
