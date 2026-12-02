---
created: 2026-12-01
updated: 2026-12-01
tags: [web-development, react, tables, dashboards, tanstack, filtering, pagination]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Build the data-heavy screens of a SaaS or admin dashboard: when to use a plain table vs TanStack Table v9 vs a data grid, server-side sorting/filtering/pagination with URL state (nuqs), keyset pagination in Postgres, row selection and bulk actions, virtualised 100k-row lists, column visibility persistence, accessible sortable headers, KPI cards and charts, and empty/loading/error states."
use-when: ["building a users, orders, licences or logs table in a web dashboard", "adding sort, filter, search and pagination that survive refresh and sharing", "choosing between TanStack Table, AG Grid, MUI Data Grid or a plain table", "rendering tens of thousands of rows without jank", "adding bulk actions and CSV export to an admin screen", "laying out KPI cards and charts on a dashboard home"]
stack: [react, typescript, nextjs, tanstack-table, tanstack-virtual, tanstack-query, nuqs, postgres, tailwindcss, shadcn-ui]
level: intermediate
verified: 2026-12-01
---

# Data Tables, Filters and Dashboards in React

> [!summary] TL;DR
> - **Under ~200 rows, static columns, no editing → a plain semantic `<table>`.** Headless **TanStack Table v9** (stable August 2026, `useTable` + explicit `tableFeatures`) when you need sort/filter/select/visibility. A commercial **data grid** (AG Grid, MUI X) only for spreadsheet-like editing, pivoting or Excel export.
> - **Server owns sorting, filtering and paging once data exceeds a few thousand rows.** The table runs in `manual*` mode; the browser only renders one page.
> - **URL is the state.** Page, sort, filters and search live in the query string (nuqs or `useSearchParams`), so refresh, back button and shared links work. Debounce search 250–300 ms.
> - **Keyset (cursor) pagination for big or live tables**, offset for small admin lists that need "page 7 of 40". Always a deterministic sort with a unique tiebreaker (`created_at desc, id desc`).
> - **Virtualise** lists above ~500 visible rows (TanStack Virtual); don't paginate a log viewer that people scroll.
> - Every table ships **loading skeleton, empty state, no-results state, error state with retry**, `aria-sort` on sortable headers, and keyboard-reachable row actions.

## Use this note when
- Building any list screen in a dashboard: customers, orders, licences, audit logs, moderation queues, leaderboards, telemetry.
- Filters, sorting or pagination keep resetting on refresh or can't be shared as a link.
- A table freezes with large data.
- Wrong note? Dashboard page layout and nav: [[App Layout Patterns - Dashboards, Settings and Tray Popups]]. Chart design rules: [[Data Visualisation and Chart Design]]. Data fetching patterns in general: [[Data Fetching and State on the Web]]. Back-office features and permissions: [[Admin Back-Office]]. Search engines for full-text: [[Search and Analytics at Scale]]. Table behaviour spec: [[UI Component Behaviour Specs - Navigation, Overlays and Data]]. Bulk CSV import/export on the server: [[CSV Import, Export and Bulk Data Operations]].

## Decision guide: which table tool

| Need | Pick | Why |
|---|---|---|
| < 200 rows, read-only, few columns | Plain `<table>` + CSS | Zero JS, accessible by default, fastest |
| Sort, filter, select, column visibility, pagination; your own design system | **TanStack Table v9** (headless) + shadcn/ui table styles | You own markup and styling; tree-shaken features |
| 10k–1M rows scrolling (logs, events) | TanStack Table + **TanStack Virtual** (or virtualise a plain list) | Only ~30 DOM rows exist at once |
| Inline cell editing, copy/paste ranges, fill handle, pivot, Excel export | **AG Grid** (Community free, Enterprise paid) or **MUI X Data Grid** (Pro/Premium paid tiers) | Spreadsheet features take months to build yourself |
| Kanban/board instead of rows | Not a table — use a board with dnd-kit | Different interaction model |
| Mobile-first list | Card list with the same filter/URL logic | Wide tables don't fit 375 px; see "Responsive tables" |

AG Grid and MUI X licensing and prices change; check their pricing pages before committing (marked unverified below).

## Architecture of a good table screen

```text
URL (?q=&status=&sort=-createdAt&cursor=)  ◄──► useQueryStates (nuqs)
        │                                              │
        ▼                                              ▼
Server Component / loader fetches page ──► TanStack Query cache (client navigation)
        │
        ▼
<DataTable> (TanStack Table, manual sort/filter/paging)
   ├─ Toolbar: search, facet filters, view options, bulk actions
   ├─ Table: sticky header, aria-sort, row selection, row actions menu
   └─ Footer: count, page size, prev/next (or infinite scroll sentinel)
```

Principles:
1. **One source of truth**: the URL. Table state derives from it; table events write to it.
2. **Server validates** every query parameter with Zod and **whitelists** sortable/filterable columns. Never interpolate a column name from the URL into SQL.
3. **The API returns** `{ rows, nextCursor, prevCursor, totalEstimate? }`. Exact `count(*)` on big tables is slow; show "1,000+" or an estimate.
4. **Authorisation is per row** on the server (tenant filter), not hidden by the UI. See [[Multi-Tenant and Team Accounts]].

## The query contract (shared Zod schema)

Not run — check before use. Zod 4.

```ts
// lib/table-query.ts — shared by client and server
import { z } from "zod";

export const SORTABLE = ["createdAt", "email", "plan", "mrr"] as const;
export const STATUSES = ["active", "trialing", "past_due", "canceled"] as const;

export const customersQuery = z.object({
  q: z.string().trim().max(100).optional().default(""),
  status: z.array(z.enum(STATUSES)).optional().default([]),
  plan: z.array(z.string().max(32)).max(10).optional().default([]),
  sort: z
    .string()
    .regex(/^-?(createdAt|email|plan|mrr)$/)
    .optional()
    .default("-createdAt"),
  cursor: z.string().max(200).optional(),
  pageSize: z.coerce.number().int().min(10).max(100).optional().default(25),
});
export type CustomersQuery = z.infer<typeof customersQuery>;

export function parseSort(sort: string) {
  const desc = sort.startsWith("-");
  const id = (desc ? sort.slice(1) : sort) as (typeof SORTABLE)[number];
  return { id, desc };
}
```

## URL state with nuqs

nuqs (type-safe search params for Next.js, React Router, Remix, plain React) keeps state in the URL with shallow updates and batching. Not run — check before use.

```tsx
// app/(dashboard)/customers/search-params.ts
import {
  createSearchParamsCache,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import { STATUSES } from "@/lib/table-query";

export const customersParsers = {
  q: parseAsString.withDefault(""),
  status: parseAsArrayOf(parseAsStringLiteral(STATUSES)).withDefault([]),
  plan: parseAsArrayOf(parseAsString).withDefault([]),
  sort: parseAsString.withDefault("-createdAt"),
  cursor: parseAsString,
  pageSize: parseAsInteger.withDefault(25),
};
export const customersCache = createSearchParamsCache(customersParsers);
```

```tsx
// components/customers/use-customer-filters.ts
"use client";
import { useQueryStates } from "nuqs";
import { customersParsers } from "@/app/(dashboard)/customers/search-params";

export function useCustomerFilters() {
  return useQueryStates(customersParsers, {
    shallow: false,      // re-run the Server Component so data refreshes
    history: "replace",  // typing in search doesn't spam history; use "push" for page changes
    throttleMs: 300,     // debounce URL writes while typing (check current nuqs option name)
  });
}
```

Rules:
- Any filter change **resets the cursor/page** (`setFilters({ status, cursor: null })`). Otherwise users land on page 6 of a 2-page result.
- Use `history: "push"` for page changes so Back goes to the previous page; `"replace"` for keystrokes.
- Defaults are not written to the URL (`?sort=-createdAt` disappears when default), keeping links short.

## Server: keyset pagination in Postgres

Offset pagination (`LIMIT 25 OFFSET 5000`) reads and throws away 5,000 rows and shifts when rows are inserted. Keyset uses the last row's sort values. Not run — check before use (Postgres 16–18, `postgres`/`pg` driver; shown as raw SQL to stay ORM-neutral).

```sql
-- Index matching the default sort, scoped by tenant
create index customers_org_created_idx on customers (org_id, created_at desc, id desc);

-- First page
select id, email, plan, status, mrr_cents, created_at
from customers
where org_id = $1
  and ($2 = '' or email ilike '%' || $2 || '%')
  and (cardinality($3::text[]) = 0 or status = any($3))
order by created_at desc, id desc
limit $4 + 1;  -- fetch one extra to know if there is a next page

-- Next page: row-value comparison with the cursor (created_at, id)
select id, email, plan, status, mrr_cents, created_at
from customers
where org_id = $1
  and (created_at, id) < ($5::timestamptz, $6::uuid)
  and ($2 = '' or email ilike '%' || $2 || '%')
  and (cardinality($3::text[]) = 0 or status = any($3))
order by created_at desc, id desc
limit $4 + 1;
```

```ts
// server/customers.ts — Not run — check before use.
import "server-only";
import { sql } from "@/server/db"; // e.g. postgres.js tagged template
import { customersQuery, parseSort, type CustomersQuery } from "@/lib/table-query";

const SORT_SQL = {
  createdAt: "created_at",
  email: "lower(email)",
  plan: "plan",
  mrr: "mrr_cents",
} as const;

type Cursor = { v: string | number; id: string };
const enc = (c: Cursor) => Buffer.from(JSON.stringify(c)).toString("base64url");
const dec = (s: string): Cursor => JSON.parse(Buffer.from(s, "base64url").toString());

export async function listCustomers(orgId: string, raw: unknown) {
  const q: CustomersQuery = customersQuery.parse(raw);
  const { id: sortId, desc } = parseSort(q.sort);
  const col = SORT_SQL[sortId];               // whitelisted, safe to inline
  const dir = desc ? "desc" : "asc";
  const cmp = desc ? "<" : ">";
  const cursor = q.cursor ? dec(q.cursor) : null;

  const params: unknown[] = [orgId, q.q, q.status, q.plan];
  let cursorSql = "";
  if (cursor) {
    params.push(cursor.v, cursor.id);
    cursorSql = `and (${col}, id) ${cmp} ($${params.length - 1}, $${params.length}::uuid)`;
  }
  params.push(q.pageSize + 1);
  const limitParam = `$${params.length}`;

  const rows = await sql.unsafe(
    `select id, email, plan, status, mrr_cents, created_at, ${col} as sort_value
       from customers
      where org_id = $1
        and ($2 = '' or email ilike '%' || $2 || '%')
        and (cardinality($3::text[]) = 0 or status = any($3))
        and (cardinality($4::text[]) = 0 or plan = any($4))
        ${cursorSql}
      order by ${col} ${dir}, id ${dir}
      limit ${limitParam}`,
    params as never[],
  );

  const hasMore = rows.length > q.pageSize;
  const page = rows.slice(0, q.pageSize);
  const last = page.at(-1);
  return {
    rows: page.map(({ sort_value, ...r }) => r),
    nextCursor: hasMore && last ? enc({ v: last.sort_value, id: last.id }) : null,
  };
}
```

> Positional parameters are numbered as they are pushed, so the limit is `$5` without a cursor and `$7` with one. In real code build the query with your ORM's query builder (Drizzle `and()`, `lt()`, `sql` helpers; Kysely) instead of string assembly; the shape above shows the logic. Validate that `cursor.v` matches the sort column's type before using it.

Notes:
- `ilike '%term%'` cannot use a B-tree index. For more than ~100k rows add `pg_trgm` with a GIN index (`create index on customers using gin (email gin_trgm_ops)`) or move search to Postgres full-text / Meilisearch. See [[Search and Analytics at Scale]] and [[Schema Design Indexes and Migrations]].
- "Previous page" with keyset: either keep a stack of cursors in the URL history (Back button works naturally) or run the reversed query (`>` with flipped order) and reverse the result.
- Need "page 7 of 40"? Use offset for small, admin-only tables (< 50k rows), with the same deterministic sort.

## Client: the DataTable component (TanStack Table v9)

v9 replaced `useReactTable` with `useTable` and requires you to declare features and row models in `tableFeatures()`. Not run — check before use; API names from the official v9 migration guide (checked 2026-12-01). If you are on v8, the concepts are the same but the hook is `useReactTable` with `getCoreRowModel()` etc.

```tsx
// components/data-table/data-table.tsx
"use client";
import * as React from "react";
import {
  useTable,
  tableFeatures,
  rowSortingFeature,
  rowSelectionFeature,
  columnVisibilityFeature, // check exact export name in v9
  FlexRender,
  type SortingState,
} from "@tanstack/react-table";

export const features = tableFeatures({
  rowSortingFeature,
  rowSelectionFeature,
  columnVisibilityFeature,
});

type Props<TData> = {
  columns: any; // built with createColumnHelper<typeof features, TData>()
  data: TData[];
  sorting: SortingState;
  onSortingChange: (s: SortingState) => void;
  rowSelection: Record<string, boolean>;
  onRowSelectionChange: (s: Record<string, boolean>) => void;
  columnVisibility: Record<string, boolean>;
  onColumnVisibilityChange: (v: Record<string, boolean>) => void;
  getRowId: (row: TData) => string;
  isLoading?: boolean;
  emptyState?: React.ReactNode;
  caption: string;
};

export function DataTable<TData>(p: Props<TData>) {
  const table = useTable({
    features,
    columns: p.columns,
    data: p.data,
    getRowId: p.getRowId, // stable ids so selection survives refetch
    state: { sorting: p.sorting, rowSelection: p.rowSelection, columnVisibility: p.columnVisibility },
    onSortingChange: (u) => p.onSortingChange(typeof u === "function" ? u(p.sorting) : u),
    onRowSelectionChange: (u) => p.onRowSelectionChange(typeof u === "function" ? u(p.rowSelection) : u),
    onColumnVisibilityChange: (u) =>
      p.onColumnVisibilityChange(typeof u === "function" ? u(p.columnVisibility) : u),
    manualSorting: true,
    manualFiltering: true,
    manualPagination: true,
    enableMultiSort: false,
  });

  const rows = table.getRowModel().rows;
  const colCount = table.getVisibleLeafColumns().length;

  return (
    <div className="relative overflow-x-auto rounded-lg border" aria-busy={p.isLoading}>
      <table className="w-full text-sm">
        <caption className="sr-only">{p.caption}</caption>
        <thead className="sticky top-0 z-10 bg-background">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b">
              {hg.headers.map((h) => {
                const sorted = h.column.getIsSorted();
                const canSort = h.column.getCanSort();
                return (
                  <th
                    key={h.id}
                    scope="col"
                    aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : canSort ? "none" : undefined}
                    className="h-10 px-3 text-start font-medium text-muted-foreground"
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={h.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        <FlexRender header={h} />
                        <span aria-hidden>{sorted === "asc" ? "▲" : sorted === "desc" ? "▼" : "↕"}</span>
                      </button>
                    ) : (
                      <FlexRender header={h} />
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {p.isLoading && rows.length === 0
            ? Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b">
                  <td colSpan={colCount} className="h-11 px-3">
                    <div className="h-4 w-full animate-pulse rounded bg-muted" />
                  </td>
                </tr>
              ))
            : rows.length === 0
              ? (
                <tr>
                  <td colSpan={colCount} className="h-40 text-center text-muted-foreground">
                    {p.emptyState ?? "No results."}
                  </td>
                </tr>
              )
              : rows.map((row) => (
                  <tr
                    key={row.id}
                    data-state={row.getIsSelected() ? "selected" : undefined}
                    className="border-b hover:bg-muted/50 data-[state=selected]:bg-muted"
                  >
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id} className="h-11 px-3 align-middle">
                        <FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
        </tbody>
      </table>
    </div>
  );
}
```

### Columns

```tsx
// components/customers/columns.tsx — Not run — check before use.
"use client";
import { createColumnHelper } from "@tanstack/react-table";
import { features } from "@/components/data-table/data-table";

export type CustomerRow = {
  id: string; email: string; plan: string;
  status: "active" | "trialing" | "past_due" | "canceled";
  mrr_cents: number; created_at: string;
};

const ch = createColumnHelper<typeof features, CustomerRow>();
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

export const customerColumns = ch.columns([
  ch.display({
    id: "select",
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => (
      <input
        type="checkbox"
        aria-label="Select all rows on this page"
        checked={table.getIsAllPageRowsSelected()}
        ref={(el) => { if (el) el.indeterminate = table.getIsSomePageRowsSelected(); }}
        onChange={table.getToggleAllPageRowsSelectedHandler()}
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        aria-label={`Select ${row.original.email}`}
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
      />
    ),
  }),
  ch.accessor("email", { id: "email", header: "Email", cell: (i) => <span className="font-medium">{i.getValue()}</span> }),
  ch.accessor("plan", { id: "plan", header: "Plan" }),
  ch.accessor("status", {
    id: "status",
    header: "Status",
    enableSorting: false,
    cell: (i) => <StatusBadge status={i.getValue()} />,
  }),
  ch.accessor("mrr_cents", {
    id: "mrr",
    header: () => <span className="block text-end">MRR</span>,
    cell: (i) => <span className="block text-end tabular-nums">{money.format(i.getValue() / 100)}</span>,
  }),
  ch.accessor("created_at", {
    id: "createdAt",
    header: "Created",
    cell: (i) => <time dateTime={i.getValue()}>{date.format(new Date(i.getValue()))}</time>,
  }),
  ch.display({ id: "actions", enableHiding: false, cell: ({ row }) => <RowActions id={row.original.id} /> }),
]);

function StatusBadge({ status }: { status: CustomerRow["status"] }) {
  const tone = {
    active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    trialing: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    past_due: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    canceled: "bg-muted text-muted-foreground",
  }[status];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>{status.replace("_", " ")}</span>;
}

function RowActions({ id }: { id: string }) {
  return <a className="underline-offset-2 hover:underline" href={`/customers/${id}`}>Open</a>;
}
```

Column ids (`createdAt`, `mrr`) match the server's sort whitelist, so mapping sort state ↔ URL is one line: `sort = (desc ? "-" : "") + id`.

### Wiring URL ↔ table

```tsx
// components/customers/customers-table.tsx — Not run — check before use.
"use client";
import * as React from "react";
import { DataTable } from "@/components/data-table/data-table";
import { customerColumns, type CustomerRow } from "./columns";
import { useCustomerFilters } from "./use-customer-filters";
import { parseSort } from "@/lib/table-query";
import { useLocalStorageState } from "@/lib/use-local-storage-state";

export function CustomersTable({ rows, nextCursor }: { rows: CustomerRow[]; nextCursor: string | null }) {
  const [f, setF] = useCustomerFilters();
  const [selection, setSelection] = React.useState<Record<string, boolean>>({});
  const [visibility, setVisibility] = useLocalStorageState<Record<string, boolean>>("customers.columns", {});
  const s = parseSort(f.sort);

  React.useEffect(() => setSelection({}), [f.q, f.status, f.plan, f.sort]); // clear selection when the result set changes

  return (
    <>
      <Toolbar
        q={f.q}
        onSearch={(q) => setF({ q, cursor: null })}
        status={f.status}
        onStatus={(status) => setF({ status, cursor: null })}
        selectedIds={Object.keys(selection).filter((k) => selection[k])}
      />
      <DataTable
        caption="Customers"
        columns={customerColumns}
        data={rows}
        getRowId={(r) => r.id}
        sorting={[{ id: s.id, desc: s.desc }]}
        onSortingChange={(next) => {
          const first = next[0];
          setF({ sort: first ? (first.desc ? "-" : "") + first.id : null, cursor: null }, { history: "push" });
        }}
        rowSelection={selection}
        onRowSelectionChange={setSelection}
        columnVisibility={visibility}
        onColumnVisibilityChange={setVisibility}
        emptyState={f.q || f.status.length ? <NoResults onClear={() => setF({ q: "", status: [], plan: [] })} /> : <FirstRunEmpty />}
      />
      <Pager
        hasNext={!!nextCursor}
        onNext={() => setF({ cursor: nextCursor }, { history: "push" })}
        onPrev={() => history.back()}
        canPrev={!!f.cursor}
      />
    </>
  );
}
```

`Toolbar`, `Pager`, `NoResults`, `FirstRunEmpty` and `useLocalStorageState` are small components left out for length. `useLocalStorageState` must wrap reads/writes in try/catch and render defaults on the server (no `localStorage` during SSR).

### Page (Next.js 16 Server Component)

```tsx
// app/(dashboard)/customers/page.tsx — Not run — check before use.
import { customersCache } from "./search-params";
import { listCustomers } from "@/server/customers";
import { requireOrg } from "@/server/auth";
import { CustomersTable } from "@/components/customers/customers-table";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const org = await requireOrg();                       // auth + tenant
  const params = customersCache.parse(await searchParams);
  const { rows, nextCursor } = await listCustomers(org.id, params);
  return (
    <section aria-labelledby="customers-h">
      <h1 id="customers-h" className="text-xl font-semibold">Customers</h1>
      <CustomersTable rows={rows} nextCursor={nextCursor} />
    </section>
  );
}
```

For a Vite SPA or SvelteKit, the same contract applies: fetch with TanStack Query keyed by the parsed params (`queryKey: ["customers", params]`, `placeholderData: keepPreviousData` so the old page stays visible while the next loads). See [[Data Fetching and State on the Web]].

## Filters UX

| Filter type | Control | URL shape | Server |
|---|---|---|---|
| Free-text search | Input, debounced 250–300 ms, `type="search"`, clear button | `?q=acme` | `ilike` / trigram / FTS |
| Enum (status, plan) | Faceted multi-select popover with counts | `?status=active,trialing` | `= any($1)` |
| Date range | Presets (Today, 7 days, 30 days, This month) + custom range | `?from=2026-11-01&to=2026-11-30` | half-open `[from, to)` in UTC or org zone |
| Numeric range | Min/max inputs | `?mrrMin=1000` | `>=` |
| Boolean | Toggle chip | `?hasDiscord=1` | `is true` |
| Owner / assignee | Combobox with async search | `?owner=u_123` | FK filter |
| Saved views | Named sets of filters | `?view=churn-risk` or store server-side | load filter set |

Rules:
- Show **active filters as removable chips** with a "Clear all" link.
- Facet counts (`Active (124)`) are nice; compute them with one `group by status` query using the other filters. Skip on very large tables or cache them.
- Date filters: define whose midnight. For a team dashboard, use the **org time zone**; label it ("Times in Europe/Berlin").
- Don't filter on the client when the server pages. Client-side filtering of page 1 only is a classic bug.

## Bulk actions

- The selection model is **ids on the current page** by default. "Select all 3,412 matching" is a separate mode: send the **filter**, not 3,412 ids, to the server, and let it run as a background job. See [[Background Jobs and Queues]].
- Destructive bulk actions: confirm dialog stating the count and effect, typed confirmation for > 100 rows or irreversible ones, and an undo window or soft delete where possible.
- Server re-checks permission and tenant for every id; never trust that the ids came from your own UI.
- After the action: toast with result ("38 updated, 2 skipped — view details"), refetch, clear selection.

```ts
// app/(dashboard)/customers/actions.ts — Not run — check before use.
"use server";
import { z } from "zod";
import { requireOrgRole } from "@/server/auth";
import { sql } from "@/server/db";
import { customersQuery } from "@/lib/table-query";
import { enqueue } from "@/server/jobs";
import { revalidatePath } from "next/cache";

const BulkInput = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("ids"), ids: z.array(z.uuid()).min(1).max(500), action: z.enum(["tag", "archive"]) }),
  z.object({ mode: z.literal("query"), query: customersQuery, action: z.enum(["tag", "archive"]) }),
]);

export async function bulkCustomers(raw: unknown) {
  const org = await requireOrgRole("admin");
  const input = BulkInput.parse(raw);
  if (input.mode === "ids") {
    const res = await sql`
      update customers set archived_at = now()
      where org_id = ${org.id} and id = any(${input.ids}) and archived_at is null`;
    revalidatePath("/customers");
    return { updated: res.count, skipped: input.ids.length - res.count };
  }
  const jobId = await enqueue("customers.bulk", { orgId: org.id, query: input.query, action: input.action });
  return { jobId };
}
```

## Big lists: virtualisation

Virtualise when the user scrolls a long list (logs, events, chat history) instead of paging. TanStack Virtual renders only visible rows. Not run — check before use.

```tsx
"use client";
import * as React from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

export function LogList({ rows }: { rows: { id: string; at: string; level: string; msg: string }[] }) {
  const parentRef = React.useRef<HTMLDivElement>(null);
  const v = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 32,
    overscan: 12,
  });
  return (
    <div ref={parentRef} className="h-[70vh] overflow-auto font-mono text-xs" role="log" aria-live="off">
      <div style={{ height: v.getTotalSize(), position: "relative" }}>
        {v.getVirtualItems().map((item) => {
          const r = rows[item.index];
          return (
            <div
              key={r.id}
              data-index={item.index}
              ref={v.measureElement}
              className="absolute inset-x-0 flex gap-3 border-b px-3 py-1.5"
              style={{ transform: `translateY(${item.start}px)` }}
            >
              <time className="text-muted-foreground">{r.at}</time>
              <span className={r.level === "error" ? "text-red-600" : ""}>{r.level}</span>
              <span className="truncate">{r.msg}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

Combine with `useInfiniteQuery` and a sentinel: when `v.getVirtualItems().at(-1)?.index >= rows.length - 20`, call `fetchNextPage()`.

Virtualisation trade-offs: Ctrl+F can't find off-screen rows (add your own search), screen readers see only rendered rows (announce totals, provide paging alternative for accessibility-critical tables), and sticky headers need a `<table>`-less grid layout or careful CSS. CSS `content-visibility: auto` on rows is a cheaper middle ground for 500–2,000 rows. See [[Web Performance and Core Web Vitals]].

## Responsive tables

| Approach | When |
|---|---|
| Horizontal scroll container with sticky first column | Data people compare across columns (finance, analytics) |
| Hide low-priority columns below `md` (column visibility by breakpoint) | Admin lists |
| Card list on mobile (same data, stacked label/value) | Consumer-facing lists, ≤ 6 fields |
| Row → detail page on tap | Anything with many fields |

Don't use `display: block` on `<table>` elements to stack them: it removes table semantics for screen readers. Render a separate card list for small screens if you need stacking.

## Accessibility checklist for tables
- Real `<table>`, `<thead>`, `<th scope="col">`, `<caption>` (can be visually hidden).
- Sort control is a `<button>` inside the `<th>`; the `<th>` carries `aria-sort`. Only one column has `aria-sort` other than `none`.
- Checkboxes have specific labels ("Select acme@example.com"), header checkbox has `indeterminate`.
- Row actions menu reachable by Tab, opens with Enter/Space, closes with Escape, returns focus.
- Loading: `aria-busy="true"` on the region; announce result counts in a polite live region after filtering ("124 results").
- Don't make the whole row a click target only; include a real link in the primary cell.
- Colour isn't the only status signal (badge text included). See [[Web Accessibility WCAG 2.2 AA]].

## Dashboard home: KPI cards and charts

| Element | Rule |
|---|---|
| KPI card | Value, label, period, delta vs previous period with direction and colour **plus** an arrow/sign; link to the filtered table behind it |
| Sparkline | No axes, same period as the KPI, tooltip on hover/focus |
| Time-series chart | One metric per chart unless comparing; consistent colours per series across the app |
| Number formatting | `Intl.NumberFormat` compact for big values (`12.4K`), full value in tooltip |
| Period picker | Global for the page; stored in URL |
| Empty data | Explain why ("No sales yet — connect Stripe") with an action |

Chart libraries: Recharts (simple, SVG), visx (low-level), ECharts (big datasets, canvas), Tremor-style component kits built on Recharts, uPlot (very fast time series). Keep chart JS out of the initial bundle with `next/dynamic` or a lazy island. Chart design rules: [[Data Visualisation and Chart Design]].

KPI queries: precompute daily rollups (`daily_metrics(org_id, day, signups, mrr_cents, ...)`) with a scheduled job instead of aggregating raw events on every page view. See [[Search and Analytics at Scale]].

## Export

- "Export CSV" exports **the current filter**, not the current page. Small results (< 10k rows): stream from a route handler with `Content-Disposition: attachment`. Larger: enqueue a job, email or notify a signed download link.
- Protect against CSV/formula injection: prefix cells starting with `=`, `+`, `-`, `@`, tab or CR with `'`. Details and code: [[CSV Import, Export and Bulk Data Operations]].
- Include a header row with human labels and ISO 8601 dates; money as decimal with a currency column.

## What great looks like
- [ ] Sort, filters, search and page are in the URL; refresh and Back work; links are shareable.
- [ ] Any filter change resets pagination and selection.
- [ ] Server validates params with a whitelist; no column names from input reach SQL unescaped.
- [ ] Deterministic sort with unique tiebreaker; keyset pagination on tables that grow.
- [ ] Indexes exist for the default sort and the common filters (checked with `EXPLAIN ANALYZE`).
- [ ] Skeleton on first load, previous data kept during refetch (no flash to empty).
- [ ] Distinct empty states: "nothing yet" (onboarding action) vs "no results" (clear filters).
- [ ] Error state with retry and the request id; network errors don't wipe the table.
- [ ] `aria-sort`, labelled checkboxes, caption, keyboard-operable actions.
- [ ] Bulk actions confirm counts, run server-side permission checks and report partial failures.
- [ ] Lists > 500 rows virtualised or paged; INP under 200 ms when sorting/filtering.
- [ ] Column visibility persisted per user (localStorage or profile), with a reset.
- [ ] Numbers right-aligned with `tabular-nums`; dates and money via `Intl`.

## Worked example: licence keys admin for a desktop app (Next.js 16 + Postgres)

A paid Windows utility sells licences; support needs a "Licences" screen.

- **Columns**: key (masked, copy button), customer email, product, status (active/revoked/expired), activations used/limit, created, last seen.
- **Filters**: search by key prefix or email (`pg_trgm` index on email; exact prefix match on key using `key text_pattern_ops` B-tree), status multi-select, product, "has hit activation limit" boolean.
- **Sort**: created (default, desc), last seen, activations.
- **Pagination**: keyset on `(created_at, id)`; the table has 300k rows, so no `count(*)` — footer shows "Showing 25 · Next".
- **Row actions**: "Reset activations", "Revoke", "Extend 30 days", each calling admin API endpoints that write to the audit table with a required reason. See [[Licence Server and Activation Backend]] and [[Admin Back-Office]].
- **Bulk**: "Revoke selected" limited to 100 ids with typed confirmation `REVOKE 12`; "Export filtered" enqueues a job.
- **Performance**: Server Component renders the first page (no client fetch waterfall); client navigation uses nuqs with `shallow: false`. Measured INP for sort change on a mid-range laptop is dominated by the server round trip; `useTransition` keeps the old rows visible with a subtle progress bar.

## Worked example 2: Roblox game live-ops dashboard (Vite SPA + TanStack Query)

A Roblox studio exports player events (purchases, sessions) to its own backend through `HttpService` and wants a dashboard for live ops. See [[Game Backends beyond Roblox]].

- **Home**: KPI cards (DAU, revenue in Robux today, average session length, new players) from a `daily_metrics` rollup; a 30-day line chart; a "top developer products today" small table (plain `<table>`, 10 rows, no library).
- **Player lookup table**: search by UserId or username, filters for "spent > 0", "joined in last 7 days", "flagged by anti-exploit"; sort by spend, last seen. Server pages with keyset; URL state via nuqs's React adapter (`nuqs/adapters/react`) since this is a plain Vite SPA.
- **Event stream**: virtualised log of the last 50k events with level filter chips; new events arrive over SSE and are prepended only when the user is scrolled to the top (otherwise a "23 new events" pill appears), so the list doesn't jump.
- **Privacy**: Roblox usernames and UserIds are personal data for UK/EU players; the dashboard is behind SSO, exports are logged, and the event table has a retention job. See [[GDPR and Data Protection for Small Apps]].

## Common AI mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| Fetch all rows then filter/sort on the client | Slow, memory-heavy, leaks data the user shouldn't see | Server-side `manual*` mode |
| Table state in `useState` only | Lost on refresh; can't share links | URL state (nuqs/searchParams) |
| `ORDER BY ${req.query.sort}` | SQL injection | Whitelist map from id to column |
| Sort by `created_at` only | Duplicate/missing rows across pages | Add unique tiebreaker `id` |
| `OFFSET` on million-row tables | Slow deep pages, shifting results | Keyset pagination |
| `count(*)` on every request | Slow on big tables | Estimate, "1,000+", or cached counts |
| Filters don't reset the page | Empty page after filtering | Reset cursor on every filter change |
| Row index as React key / row id | Selection jumps to other rows after refetch | `getRowId` with stable id |
| Clickable `<tr onClick>` only | Keyboard and screen reader users can't open rows | Real link in the primary cell |
| Copying v8 `useReactTable` code into a v9 project | Type errors | Use `useTable` + `tableFeatures` (or pin v8) |
| No empty/no-results distinction | Users think data is lost | Two different empty states |
| Debounce missing on search | Query per keystroke, races | 250–300 ms debounce + abort previous request |

## FAQ

**v8 or v9 of TanStack Table?** New projects: v9 (stable August 2026). Existing v8 projects can stay on v8 until a planned migration; shadcn/ui data-table examples may still show v8 code, so check which version a snippet targets.

**Server Components or TanStack Query for table data?** Next.js App Router: render the first page in a Server Component and let URL changes re-run it (`shallow: false`). Highly interactive dashboards with polling, or SPAs: TanStack Query. Don't do both for the same data.

**How do I show total count without `count(*)`?** Use `pg_class.reltuples` for an unfiltered estimate, cap counts with `select count(*) from (select 1 ... limit 1001)` and show "1,000+", or maintain counters in a summary table.

**Should row clicks open a drawer or a page?** Drawer for quick look/edit while keeping list context (store `?selected=id` in the URL); full page for complex records.

**How do I persist column order and widths?** Same as visibility: per-user in localStorage for single-device users, or in a `user_preferences` JSON column if people switch devices.

## Pitfalls
- **Hydration mismatch** from formatting dates with the browser locale on the client but server locale during SSR: pass a fixed locale/time zone. See [[Internationalisation for Websites and Web Apps]].
- **Optimistic updates in sorted tables**: after editing a value in the sorted column, the row may belong on another page; refetch after mutation rather than patching positions.
- **Sticky header inside `overflow-x-auto`**: `position: sticky` sticks to the nearest scrolling ancestor; give the scroll container a fixed height or put the sticky header outside.
- **Facet counts that ignore the user's other filters** look wrong. Compute each facet with all *other* filters applied.
- **Exports with the page's 25 rows** when users expected all matching rows. Name the button "Export 3,412 rows".
- **Time-zone drift in date filters**: "Today" for a Sydney team is yesterday in UTC for half the day.

## Unverified / changes fast
- TanStack Table v9: stable announcement dated 2026-08-04; exact feature export names (`columnVisibilityFeature`) and whether `rowCount`/`pageCount` options exist in v9 for manual pagination are **unverified** — check the v9 docs.
- nuqs option names (`throttleMs` vs a newer `limitUrlUpdates`/debounce API) — **check nuqs docs** for the current major.
- AG Grid Community/Enterprise and MUI X Pro/Premium feature splits and prices — **not checked** on 2026-12-01.
- shadcn/ui's data-table guide may still target TanStack Table v8.

## Real-world references
- Linear, Stripe Dashboard, Vercel dashboard: URL-encoded filters, saved views, keyboard navigation.
- GitHub issue lists: query language in the search box mirrored in the URL (`is:open label:bug`).
- shadcn/ui "Data Table" and "Tasks" examples: headless TanStack + toolbar with faceted filters.
- Use the Index, Luke (Markus Winand): keyset ("seek method") pagination explanation.

## Sources
- TanStack Table v9 React migration guide (tanstack.com/table/latest/docs/framework/react/guide/migrating) — `useTable`, `tableFeatures`, `createColumnHelper<typeof features, T>()`, `FlexRender`, `manualPagination/Sorting/Filtering`; checked 2026-12-01.
- TanStack blog "Announcing TanStack Table v9" — stable release dated 2026-08-04; checked via search 2026-12-01.
- PostgreSQL docs: row constructor comparison, `pg_trgm` — stable features.
- WAI-ARIA Authoring Practices "Sortable Table" example — `aria-sort` usage.

## Related
- [[Drag and Drop, Sortable Lists and Kanban Boards on the Web]] · [[Dates, Times, Calendars and Booking UI on the Web]] (added 2026-12-01)
- [[Web Development MOC]] · [[Data Fetching and State on the Web]] · [[TypeScript and React Patterns for Websites]] · [[Tailwind CSS v4 and Component Libraries]]
- [[Web Accessibility WCAG 2.2 AA]] · [[Web Performance and Core Web Vitals]] · [[Forms and Validation with React Hook Form and Zod]]
- [[Admin Back-Office]] · [[Multi-Tenant and Team Accounts]] · [[Schema Design Indexes and Migrations]] · [[Search and Analytics at Scale]] · [[CSV Import, Export and Bulk Data Operations]]
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] · [[Data Visualisation and Chart Design]] · [[Dashboard and Settings Screen References]] · [[UI Component Behaviour Specs - Navigation, Overlays and Data]]
- [[Template - Next.js SaaS App]] · [[Template - Vite React SPA]]
