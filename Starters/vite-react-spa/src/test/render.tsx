import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { type ReactElement, Suspense } from "react";

/** Render with a fresh QueryClient (no retries) so tests never share cache. */
export function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return {
    client,
    ...render(
      <QueryClientProvider client={client}>
        <Suspense fallback={<p>Loading…</p>}>{ui}</Suspense>
      </QueryClientProvider>,
    ),
  };
}
