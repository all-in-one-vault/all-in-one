---
created: 2026-12-01
updated: 2026-12-01
tags: [ui, tables, data-grid, density, sorting, filtering, bulk-actions, accessibility, leaderboard]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "The visual and interaction design of data tables and grids: anatomy, row density tokens, alignment and number formatting, column types, sort/filter/search UI, selection and bulk actions, inline editing, pagination vs infinite vs virtual scroll, responsive strategies, empty/loading/error states, table vs grid accessibility, plus code for React/Tailwind, WPF/WinUI, SwiftUI Table, Compose, Roblox leaderboards and CLI tables."
use-when: ["designing an admin table, data grid, log viewer, file list or leaderboard", "choosing row density, column alignment and number formats", "designing sort, filter, column chooser and bulk-action UI", "making a table work on phones", "deciding between pagination, infinite scroll and virtualisation from a UX point of view", "making a table or grid accessible"]
stack: [html, css, tailwind, react, wpf, winui, xaml, csharp, swiftui, kotlin, compose, luau, roblox]
level: intermediate
verified: 2026-12-01
---

# Data Tables and Data Grid Design

Tables are where users do real work: compare, scan, sort, find the odd one out, act on many things at once. A good table is mostly **typography and alignment** plus a handful of interaction conventions; a bad one is a wall of grey text with buttons scattered through it. This note covers the design side. The engineering side (TanStack Table, URL state, keyset paging, virtualisation) is in [[Data Tables, Filters and Dashboards in React]] and [[Large Lists, Virtualisation and Data Grids in Desktop Apps]]; per-component keyboard behaviour is in [[UI Component Behaviour Specs - Navigation, Overlays and Data]].

> [!summary] TL;DR
> - **Text left, numbers right, with tabular figures** (`font-variant-numeric: tabular-nums`); align headers with their data; units in the header ("Size (MB)"), not every cell.
> - **Three densities:** compact 32 px rows, default 40–44 px, comfortable 52–56 px (with avatars or two-line cells). Offer a toggle in data-heavy tools; default to 40–44 px.
> - **Few lines, not many:** horizontal row dividers *or* zebra stripes, not both; no vertical grid lines except in spreadsheet-like grids. Hover highlight every row; selected rows get a tinted background + checkbox.
> - **Table chrome order:** title + count → toolbar (search, filters as chips, view options, primary action) → header row (sortable with ▲▼ and `aria-sort`) → rows → footer (pagination or "Showing 1–50 of 1,240").
> - **Bulk actions appear when rows are selected** in a bar that replaces the toolbar ("3 selected · Archive · Delete · Clear"); destructive bulk actions confirm with a count and offer Undo where possible.
> - **Mobile:** don't shrink a 10-column table — prioritise 2–3 columns, turn rows into cards, or allow horizontal scroll with a sticky first column.
> - **Accessibility:** use a real `<table>` for read-only data (with `<th scope>` and `<caption>`); use `role="grid"` only when cells are interactive and you implement arrow-key navigation.

## Use this note when
- You are designing a table or grid: admin users list, orders, logs, files, analytics, inventory, leaderboards, settings matrices, comparison tables.
- You need numbers for row height, padding, column widths and alignment.
- You are deciding how sorting, filtering, selection, editing and paging should look and behave.
- Read instead: [[Data Tables, Filters and Dashboards in React]] (React implementation, server state); [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] (WPF/WinUI/Avalonia performance); [[Search UX - Search Boxes, Results and Filters]] (search and filter panels in depth); [[Data Visualisation and Chart Design]] (when a chart beats a table); [[Game Menus Inventory Shop and Onboarding]] (grid inventories in games).

## 1. Table or something else?

| Data / task | Best form | Why |
|---|---|---|
| Compare many items across the same attributes | **Table** | Columns let the eye compare vertically |
| Browse visual items (products, photos, games) | Card grid | Images carry the information |
| Read a few key–value pairs about one item | Description list | Tables of 2 columns × 6 rows are just forms |
| Trend over time | Chart (+ table on demand) | Shapes beat numbers for trends |
| Edit many cells like a spreadsheet | **Data grid** (cell navigation, editing, copy/paste) | Keyboard-first editing |
| A ranked list (leaderboard, top 10) | Simple table or list with rank emphasis | Rank and the user's own row matter most |
| Logs and events | Dense table with monospace timestamps, live tail | Scanning and filtering by level/time |

**Table vs data grid:** a *table* displays data and may have sortable headers and row actions. A *data grid* lets users move between cells with the keyboard, edit in place, select ranges and copy/paste. Most admin screens need a table; only build a grid when editing in place is the core task.

## 2. Anatomy and spacing

```
┌ Title  (count)                                        [Primary action] ┐
│ [Search…]  [Status: Active ✕] [+ Filter]          [Columns] [Density] │  ← toolbar
├──────────────────────────────────────────────────────────────────────┤
│ ☐ │ Name ▲            │ Email               │ Plan   │  MRR ($) │ ⋯ │  ← header (sticky)
├──────────────────────────────────────────────────────────────────────┤
│ ☐ │ (avatar) Ada Park │ ada@example.com     │ Pro    │   49.00  │ ⋯ │  ← row
│ ☑ │ …                                                               │  ← selected row (tinted)
├──────────────────────────────────────────────────────────────────────┤
│ Showing 1–50 of 1,240          Rows per page [50▾]   ‹ 1 2 3 … 25 ›  │  ← footer
└──────────────────────────────────────────────────────────────────────┘
```

### Density tokens

| Token | Compact | Default | Comfortable |
|---|---|---|---|
| Row height | 32 px | 40–44 px | 52–56 px |
| Cell padding (x) | 8 px | 12–16 px | 16 px |
| Font size | 12–13 px | 13–14 px | 14–15 px |
| Header height | 32 px | 40 px | 44 px |
| Checkbox / icon | 16 px | 16–18 px | 20 px |
| Use for | Logs, trading, dev tools, power users | Admin and SaaS | Mobile-ish, avatars, two-line cells |

Touch interfaces need 44 pt / 48 dp targets; on touch, use comfortable density or larger hit areas than the visual row.

### Visual rules
- **Header:** 11–12 px semibold, often uppercase with 0.02–0.05 em letter-spacing, or sentence case semibold in the body colour's secondary tone. Sticky on scroll.
- **Dividers:** 1 px horizontal lines at low contrast (`#E5E7EB` light / `#27272A` dark). Zebra striping helps very wide or dense tables; don't combine it with dividers.
- **Hover:** subtle row tint (`bg-black/3` light, `bg-white/4` dark). Row actions (⋯, edit) can appear on hover **and** on focus; never only on hover (touch and keyboard users).
- **Selection:** checkbox column at the far left (40 px), selected rows tinted with the accent at ~8–12 % opacity, plus `aria-selected`.
- **Text truncation:** single-line cells truncate with ellipsis and a tooltip/`title` with the full value; never truncate numbers, IDs users copy, or the primary name without a way to see it.
- **Column widths:** fixed for checkboxes, icons, status, dates and numbers; flexible (`minmax`) for names and descriptions; let users resize in data-heavy tools.
- **Empty cells:** show an en dash (–) in secondary colour, not blank (blank looks like a bug) and not "null".

## 3. Alignment and formatting

| Column type | Align | Format | Notes |
|---|---|---|---|
| Text (names, titles) | Left | Sentence case | Primary column first, often bold or with avatar/icon |
| Numbers (amounts, counts) | **Right** | Tabular figures, consistent decimals, thousands separators via `Intl.NumberFormat` | Units in the header; negative values with a minus sign (and colour as a secondary cue) |
| Currency | Right | Currency code or symbol in header if single-currency; per cell if mixed | Same decimals per column |
| Percentages | Right | 1 decimal max unless precision matters | Pair with a mini bar for scanning |
| Dates/times | Left or right (be consistent) | Relative for recent ("3 min ago") with absolute in tooltip; absolute for logs (ISO-like, monospace) | Sort by the real timestamp |
| Status | Left | Badge with icon + text | Never colour alone |
| IDs, hashes | Left | Monospace, truncated middle (`a1b2…f9e0`) with copy button | |
| Booleans | Centre | ✓ / – or a switch if editable | Avoid "true/false" text |
| Actions | Right (last column) | ⋯ menu, or 1–2 icon buttons with labels | Primary row action can be the row click itself |

Header alignment matches the column (right-aligned header above right-aligned numbers). Sort icons sit on the side nearest the text.

## 4. Sorting, filtering, searching, columns

- **Sort:** clicking a header toggles ascending → descending (→ none, optional). Show the active sort with an arrow and `aria-sort="ascending|descending"` on the `<th>`; inactive sortable headers show a faint double arrow on hover/focus. Default sort is meaningful (newest first, or by name).
- **Multi-sort:** Shift-click for power users only; show sort priority numbers.
- **Search:** one search box over the main text columns, debounced 200–300 ms, with the result count updating ("12 of 1,240").
- **Filters:** show active filters as removable chips under or beside the search ("Status: Active ✕"), plus "Clear all". Filter controls open as popovers per field or a side panel for many fields (see [[Search UX - Search Boxes, Results and Filters]]).
- **Column chooser:** "Columns" menu with checkboxes, drag to reorder, "Reset". Persist per user.
- **Saved views:** tabs or a dropdown ("All", "Active", "Churn risk") for common filter + sort combinations.
- **URL state:** filters, sort and page in the URL so views are shareable and the Back button works.

## 5. Selection and bulk actions

| Rule | Detail |
|---|---|
| Checkbox column | 40 px wide; header checkbox = select page (tri-state: none/some/all) |
| "Select all N" | After selecting a full page, offer "Select all 1,240 results" in the bulk bar |
| Bulk bar | Replaces the toolbar or floats at the bottom: "3 selected · [Export] [Archive] [Delete] · Clear" |
| Range select | Shift-click selects a range; Ctrl/⌘-click toggles single rows (desktop tools) |
| Destructive bulk | Confirm with the exact count and object type ("Delete 37 users?"); type-to-confirm for very large or irreversible actions; Undo toast if soft delete |
| Selection persistence | Keep selection across pages only if you show it clearly ("5 selected across 2 pages") |
| Row click vs checkbox | Row click opens details; checkbox selects. Don't make row click select in admin tables (surprising) |

## 6. Editing

| Pattern | Use when | Notes |
|---|---|---|
| Edit in a side panel / dialog | Default for admin tables | Keeps validation and multi-field edits clean |
| Inline single cell (click or Enter to edit) | Quick edits of one field (status, owner, price) | Show edit affordance on hover/focus; Enter saves, Esc cancels; optimistic update with rollback |
| Full grid editing | Spreadsheet-like tools, bulk data entry | Arrow-key navigation, F2/Enter to edit, Tab to next cell, copy/paste ranges, undo |
| Row-level edit mode | Few rows, several fields | "Edit" turns the row into inputs + Save/Cancel |

Validation errors appear in the cell (red border + icon) with the message in a tooltip and announced via `aria-describedby`/live region; never lose the user's input.

## 7. Paging, infinite scroll, virtualisation

| Approach | Good for | Bad for | UX notes |
|---|---|---|---|
| Pagination | Admin tables, results users return to, "page 3 of results" references | Feeds | Show range + total; rows-per-page (25/50/100); keep sort/filter across pages; keyset paging for big data |
| "Load more" button | Mobile lists, moderate sizes | Huge datasets | Keeps the footer reachable; preserves scroll position |
| Infinite scroll | Feeds, browsing | Tables with footers or tasks needing "where was I" | Needs a loading row and an end marker; restore position on Back |
| Virtualised scroll | Large datasets loaded locally (logs, files, 10k+ rows) | Content with variable heights (harder) | Sticky header; scrollbar represents the full list; jump-to (Ctrl+G / search) |

Loading states for tables: skeleton rows for first load; keep old rows while refreshing (see [[Loading, Progress and Perceived Performance]]).

## 8. Responsive strategies

| Strategy | When | How |
|---|---|---|
| Priority columns | 4–8 columns | Hide low-priority columns below breakpoints; show them in the row's detail view |
| Horizontal scroll + sticky first column | Comparison tables, many numeric columns | `overflow-x: auto` on a wrapper; `position: sticky; left: 0` on the first column with a shadow when scrolled |
| Rows → cards | Lists of entities on phones | Each row becomes a card: primary text, secondary line, 2–3 key values, status badge, ⋯ |
| Master → detail | Wide records | Phone shows a list; tap opens a detail page |
| Container queries | Tables inside resizable panels | `@container (width < 640px)` switches layout by panel width, not viewport |

Never shrink font below 12 px to "fit"; don't wrap numbers.

## 9. States

| State | Design |
|---|---|
| First load | Header real; 5–8 skeleton rows at real height |
| Empty (no data yet) | Illustration or icon, one sentence, primary action ("Invite your first teammate") |
| Empty (filters exclude all) | "No results for 'xyz' with Status: Active" + "Clear filters" |
| Error | Inline in the table area: what failed + Retry; keep toolbar usable |
| Partial / stale | "Showing cached data from 10:42" chip with Refresh |
| Permission-limited | Row or column hidden with a note, or values masked ("••••") with a reason |

See [[Illustration and Empty-State Art Direction]] for empty-state art.

## 10. Accessibility

| Topic | Read-only table | Interactive grid |
|---|---|---|
| Element | `<table>`, `<caption>`, `<thead>`, `<th scope="col">`, `<th scope="row">` for the primary cell | `role="grid"` (or `treegrid`), `role="row"`, `role="gridcell"`, `role="columnheader"` |
| Keyboard | Tab to interactive controls inside cells; table itself not a tab stop | One tab stop; arrow keys move between cells (roving `tabindex`); Home/End, PageUp/PageDown, Ctrl+Home/End |
| Sorting | `<button>` inside `<th>`; `aria-sort` on the `<th>` | Same |
| Selection | Checkboxes with labels ("Select Ada Park") | `aria-selected` on rows/cells; Space toggles |
| Row count in virtualised lists | `aria-rowcount` on table, `aria-rowindex` on rows | Same |
| Announcements | Results count in a polite live region after filtering | Same; announce edit errors |
| Responsive | Cards must keep labels ("Plan: Pro") | — |

Use `role="grid"` only if you implement its keyboard model; a "grid" role on a read-only table makes it harder to use with a screen reader than a plain table.

## 11. Special cases

- **Leaderboards (games, Discord bots):** rank column bold and wide enough for 4 digits; top 3 with medal icons (plus text "1st"), the viewer's own row pinned or highlighted even when off-page ("You · #1,482"); show the time window ("This week"); numbers right-aligned with abbreviations at large magnitudes (1.2M) and full values in a tooltip.
- **Logs:** monospace timestamps, level badges (DEBUG grey, INFO blue, WARN amber, ERROR red — with text), wrap toggle, live-tail toggle that pauses when the user scrolls up, "jump to latest" button, copy row.
- **Comparison tables (pricing, specs):** sticky header with the item names, row headers sticky left, ✓/– in centre, highlight differences toggle.
- **CLI tables:** left-align text, right-align numbers, two-space column gaps, header in bold or dim, no box borders by default, `--json` for scripts (see [[Terminal and TUI Interface Design]]).
- **In-game inventories as tables:** sort by rarity/value/recent with the current sort visible, rarity as colour **and** label/icon.

## 12. Code

### React + Tailwind v4: accessible sortable table with density, selection and bulk bar

Not run — check before use. For server data, use the patterns in [[Data Tables, Filters and Dashboards in React]] (TanStack Table v9.3.1 on npm, 2026-12-01).

```tsx
import { useMemo, useState } from "react";

type User = { id: string; name: string; email: string; plan: "Free" | "Pro" | "Team"; mrr: number; status: "Active" | "Past due" | "Cancelled"; lastSeen: string };
type SortKey = "name" | "mrr" | "lastSeen";
const money = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" });
const DENSITY = { compact: "h-8 text-[13px]", default: "h-11 text-sm", comfortable: "h-14 text-[15px]" } as const;
const STATUS_STYLE: Record<User["status"], string> = {
  Active: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  "Past due": "bg-amber-50 text-amber-900 ring-amber-600/20",
  Cancelled: "bg-zinc-100 text-zinc-700 ring-zinc-500/20",
};

export function UsersTable({ rows }: { rows: User[] }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "ascending" | "descending" }>({ key: "name", dir: "ascending" });
  const [density, setDensity] = useState<keyof typeof DENSITY>("default");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");

  const view = useMemo(() => {
    const f = rows.filter(r => (r.name + r.email).toLowerCase().includes(q.toLowerCase()));
    const m = sort.dir === "ascending" ? 1 : -1;
    return [...f].sort((a, b) => (a[sort.key] < b[sort.key] ? -m : a[sort.key] > b[sort.key] ? m : 0));
  }, [rows, q, sort]);

  const allOnPage = view.length > 0 && view.every(r => selected.has(r.id));
  const someOnPage = view.some(r => selected.has(r.id));
  const toggleAll = () => setSelected(s => { const n = new Set(s); view.forEach(r => allOnPage ? n.delete(r.id) : n.add(r.id)); return n; });
  const toggle = (id: string) => setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const SortHeader = ({ k, label, align = "left" }: { k: SortKey; label: string; align?: "left" | "right" }) => {
    const active = sort.key === k;
    return (
      <th scope="col" aria-sort={active ? sort.dir : "none"} className={`px-3 font-semibold ${align === "right" ? "text-right" : "text-left"}`}>
        <button onClick={() => setSort(s => ({ key: k, dir: s.key === k && s.dir === "ascending" ? "descending" : "ascending" }))}
          className={`group inline-flex items-center gap-1 ${align === "right" ? "flex-row-reverse" : ""}`}>
          {label}
          <span aria-hidden="true" className={active ? "text-zinc-900 dark:text-zinc-100" : "text-transparent group-hover:text-zinc-400 group-focus-visible:text-zinc-400"}>
            {active && sort.dir === "descending" ? "▼" : "▲"}
          </span>
        </button>
      </th>
    );
  };

  return (
    <section aria-labelledby="users-title" className="rounded-xl border border-zinc-200 dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-3 border-b border-zinc-200 p-3 dark:border-zinc-800">
        {selected.size > 0 ? (
          <>
            <span className="text-sm font-medium">{selected.size} selected</span>
            <button className="h-8 rounded-md border px-3 text-sm">Export</button>
            <button className="h-8 rounded-md border border-red-300 px-3 text-sm text-red-700">Cancel subscriptions…</button>
            <button onClick={() => setSelected(new Set())} className="ml-auto text-sm text-zinc-600 underline">Clear selection</button>
          </>
        ) : (
          <>
            <h2 id="users-title" className="text-base font-semibold">Users <span className="font-normal text-zinc-500">({view.length})</span></h2>
            <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search name or email" aria-label="Search users"
              className="ml-auto h-8 w-56 rounded-md border border-zinc-300 px-2 text-sm dark:border-zinc-700 dark:bg-zinc-900" />
            <label className="text-sm text-zinc-600">Density{" "}
              <select value={density} onChange={e => setDensity(e.target.value as any)} className="h-8 rounded-md border px-1 dark:bg-zinc-900">
                <option value="compact">Compact</option><option value="default">Default</option><option value="comfortable">Comfortable</option>
              </select>
            </label>
          </>
        )}
      </div>
      <p role="status" className="sr-only">{view.length} users shown</p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <caption className="sr-only">Users, sortable by name, MRR and last seen</caption>
          <thead className="sticky top-0 bg-zinc-50 text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
            <tr className="h-10 border-b border-zinc-200 dark:border-zinc-800">
              <th scope="col" className="w-10 px-3">
                <input type="checkbox" aria-label="Select all users on this page" checked={allOnPage}
                  ref={el => { if (el) el.indeterminate = !allOnPage && someOnPage; }} onChange={toggleAll} />
              </th>
              <SortHeader k="name" label="Name" />
              <th scope="col" className="px-3 text-left font-semibold">Plan</th>
              <th scope="col" className="px-3 text-left font-semibold">Status</th>
              <SortHeader k="mrr" label="MRR" align="right" />
              <SortHeader k="lastSeen" label="Last seen" />
              <th scope="col" className="w-12 px-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {view.map(r => {
              const isSel = selected.has(r.id);
              return (
                <tr key={r.id} aria-selected={isSel}
                  className={`${DENSITY[density]} border-b border-zinc-100 hover:bg-zinc-50 aria-selected:bg-indigo-50 dark:border-zinc-800/60 dark:hover:bg-white/5 dark:aria-selected:bg-indigo-500/10`}>
                  <td className="px-3"><input type="checkbox" aria-label={`Select ${r.name}`} checked={isSel} onChange={() => toggle(r.id)} /></td>
                  <th scope="row" className="max-w-[260px] px-3 text-left font-medium">
                    <a href={`/users/${r.id}`} className="block truncate hover:underline" title={`${r.name} — ${r.email}`}>{r.name}</a>
                    {density === "comfortable" && <span className="block truncate text-xs font-normal text-zinc-500">{r.email}</span>}
                  </th>
                  <td className="px-3">{r.plan}</td>
                  <td className="px-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ring-1 ring-inset ${STATUS_STYLE[r.status]}`}>
                      <span aria-hidden="true">{r.status === "Active" ? "●" : r.status === "Past due" ? "▲" : "○"}</span>{r.status}
                    </span>
                  </td>
                  <td className="px-3 text-right tabular-nums">{r.mrr ? money.format(r.mrr) : <span className="text-zinc-400">–</span>}</td>
                  <td className="px-3 text-zinc-600 dark:text-zinc-400"><time dateTime={r.lastSeen} title={new Date(r.lastSeen).toLocaleString()}>{relative(r.lastSeen)}</time></td>
                  <td className="px-3 text-right"><button aria-label={`Actions for ${r.name}`} className="size-8 rounded-md hover:bg-zinc-100 dark:hover:bg-white/10">⋯</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {view.length === 0 && (
        <div className="p-10 text-center">
          <p className="font-medium">No users match “{q}”.</p>
          <button onClick={() => setQ("")} className="mt-2 text-sm text-indigo-700 underline">Clear search</button>
        </div>
      )}
      <footer className="flex items-center justify-between p-3 text-sm text-zinc-600">
        <span>Showing {view.length} of {rows.length}</span>
      </footer>
    </section>
  );
}

function relative(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  if (s < 3600) return rtf.format(-Math.round(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  return rtf.format(-Math.round(s / 86400), "day");
}
```

Responsive card fallback (same data) using a container query:

```css
.users-wrap { container-type: inline-size; }
@container (width < 640px) {
  .users-table thead { display: none; }
  .users-table tr { display: grid; grid-template-columns: 24px 1fr auto; gap: 4px 12px; padding: 12px; height: auto; }
  .users-table td[data-label]::before { content: attr(data-label) ": "; color: #71717A; }
}
```

### WPF: a dense, readable DataGrid style

Not run — check before use.

```xml
<DataGrid x:Name="Grid" AutoGenerateColumns="False" HeadersVisibility="Column" GridLinesVisibility="Horizontal"
          HorizontalGridLinesBrush="#E5E7EB" RowHeight="36" CanUserResizeColumns="True" CanUserReorderColumns="True"
          SelectionMode="Extended" SelectionUnit="FullRow" EnableRowVirtualization="True" EnableColumnVirtualization="True"
          VirtualizingPanel.VirtualizationMode="Recycling" IsReadOnly="True" AlternationCount="0"
          AutomationProperties.Name="Downloads">
  <DataGrid.ColumnHeaderStyle>
    <Style TargetType="DataGridColumnHeader">
      <Setter Property="Height" Value="36"/>
      <Setter Property="Padding" Value="12,0"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="Foreground" Value="#52525B"/>
      <Setter Property="Background" Value="#FAFAFA"/>
    </Style>
  </DataGrid.ColumnHeaderStyle>
  <DataGrid.CellStyle>
    <Style TargetType="DataGridCell">
      <Setter Property="Padding" Value="12,0"/>
      <Setter Property="BorderThickness" Value="0"/>
      <Setter Property="FocusVisualStyle" Value="{x:Null}"/>
    </Style>
  </DataGrid.CellStyle>
  <DataGrid.Columns>
    <DataGridTextColumn Header="Name" Binding="{Binding Name}" Width="*" SortMemberPath="Name"/>
    <DataGridTextColumn Header="Size (MB)" Binding="{Binding SizeMb, StringFormat={}{0:N1}}" Width="110">
      <DataGridTextColumn.ElementStyle>
        <Style TargetType="TextBlock">
          <Setter Property="HorizontalAlignment" Value="Right"/>
          <Setter Property="Typography.NumeralAlignment" Value="Tabular"/>
        </Style>
      </DataGridTextColumn.ElementStyle>
    </DataGridTextColumn>
    <DataGridTextColumn Header="Modified" Binding="{Binding Modified, StringFormat={}{0:yyyy-MM-dd HH:mm}}" Width="150"/>
  </DataGrid.Columns>
</DataGrid>
```

`Typography.NumeralAlignment="Tabular"` requires a font with tabular figures (Segoe UI has them). For WinUI 3, the Windows Community Toolkit DataGrid is no longer developed; see [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] for current options (ItemsRepeater/ListView with a header grid, or third-party grids).

### SwiftUI: `Table` on macOS/iPadOS with sorting and selection

Not run — check before use.

```swift
struct Download: Identifiable { let id = UUID(); var name: String; var sizeMB: Double; var modified: Date }

struct DownloadsTable: View {
    @State private var rows: [Download] = Download.sample
    @State private var sortOrder = [KeyPathComparator(\Download.modified, order: .reverse)]
    @State private var selection = Set<Download.ID>()

    var body: some View {
        Table(rows, selection: $selection, sortOrder: $sortOrder) {
            TableColumn("Name", value: \.name)
            TableColumn("Size", value: \.sizeMB) { d in
                Text(d.sizeMB, format: .number.precision(.fractionLength(1))).monospacedDigit()
                    .frame(maxWidth: .infinity, alignment: .trailing)
            }
            .width(90)
            TableColumn("Modified", value: \.modified) { d in
                Text(d.modified, format: .dateTime.year().month().day().hour().minute())
            }
            .width(150)
        }
        .onChange(of: sortOrder) { _, new in rows.sort(using: new) }
        .contextMenu(forSelectionType: Download.ID.self) { ids in
            Button("Show in Finder") { reveal(ids) }
            Button("Delete \(ids.count) item\(ids.count == 1 ? "" : "s")", role: .destructive) { delete(ids) }
        }
    }
}
```

On compact iPhone widths `Table` shows only the first column; provide a list layout with the key values for phones.

### Jetpack Compose: sticky header + right-aligned numbers

Not run — check before use.

```kotlin
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun LeaderboardList(rows: List<Entry>, me: String) {
    val fmt = remember { java.text.NumberFormat.getIntegerInstance() }
    LazyColumn {
        stickyHeader {
            Row(Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surfaceContainer).padding(horizontal = 16.dp, vertical = 10.dp)) {
                Text("Rank", Modifier.width(56.dp), style = MaterialTheme.typography.labelMedium)
                Text("Player", Modifier.weight(1f), style = MaterialTheme.typography.labelMedium)
                Text("Score", Modifier.width(96.dp), textAlign = TextAlign.End, style = MaterialTheme.typography.labelMedium)
            }
        }
        items(rows, key = { it.id }) { e ->
            val isMe = e.id == me
            Row(Modifier.fillMaxWidth().heightIn(min = 48.dp)
                .background(if (isMe) MaterialTheme.colorScheme.primaryContainer else Color.Transparent)
                .padding(horizontal = 16.dp).semantics(mergeDescendants = true) {},
                verticalAlignment = Alignment.CenterVertically) {
                Text("#${e.rank}", Modifier.width(56.dp), fontWeight = if (e.rank <= 3) FontWeight.Bold else FontWeight.Normal)
                Text(if (isMe) "${e.name} (you)" else e.name, Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(fmt.format(e.score), Modifier.width(96.dp), textAlign = TextAlign.End,
                    style = LocalTextStyle.current.copy(fontFeatureSettings = "tnum"))
            }
        }
    }
}
```

## Worked example — an admin "Customers" table for a SaaS (web)

**Context:** an example invoicing SaaS ("Ledgerly") admin screen: 8,000 customers; support staff search, filter by plan/status, open a customer, and bulk-export or pause dunning emails.

**Spec:**

| Part | Decision |
|---|---|
| Columns (desktop) | ☐ · Customer (avatar + name, email on second line in comfortable mode) · Plan · Status badge · MRR (right, tabular) · Invoices (right) · Country (flag + code) · Last payment (relative, absolute tooltip) · ⋯ |
| Priority on narrow screens | Customer, Status, MRR; others in the detail page |
| Density | Default 44 px; toggle Compact 32 px (remembered per user) |
| Default sort | Last payment, newest first |
| Toolbar | Title + count; search (name, email, ID); filter chips Plan / Status / Country; "Columns"; "Export" |
| Saved views | All · Past due · High value (MRR > $500) · Churned this month |
| Selection | Checkbox; "Select all 8,012" link after selecting a page; bulk: Export CSV, Pause dunning, Add tag |
| Destructive | "Pause dunning for 37 customers?" dialog with a reason field; Undo toast for 10 s |
| Row click | Opens a side panel (keeps the list position); Enter on a focused row does the same |
| Paging | 50 per page, keyset paging, "Showing 51–100 of 8,012" |
| States | Skeleton 8 rows; empty search with "Clear filters"; error with Retry inside the table area |
| Accessibility | `<table>` with `aria-sort`; status badges with icon + text; counts announced after filtering |
| Tokens | Header `#FAFAFA` / text `#52525B`; divider `#F1F1F3`; selected `#EEF2FF`; MRR in `#18181B`; negative values `#B42318` with minus sign |

**Why:** support staff scan by status and money; right-aligned tabular MRR makes outliers jump out; saved views cover 80 % of daily queries without touching filters.

## Second worked example — a desktop log viewer (WPF)

**Context:** an example Windows game-server manager needs a log viewer for 200k+ lines: filter by level, search, live tail.

**Spec:**
- Columns: Time (monospace `HH:mm:ss.fff`, 120 px) · Level badge (70 px: DEBUG `#71717A`, INFO `#2563EB`, WARN `#B45309`, ERROR `#B91C1C`, each with text) · Source (140 px, truncate) · Message (fill, single line, wrap toggle).
- Density compact 26–28 px; Cascadia Mono 12 px for Time and Message; Segoe UI for the rest.
- Toolbar: search box (Ctrl+F) with match count and ↑/↓; level toggle buttons with counts ("ERROR 12"); "Wrap"; "Live tail" toggle; "Clear"; "Export…".
- Live tail: auto-scroll only while the user is at the bottom; scrolling up pauses and shows a "▼ 128 new lines — Jump to latest" pill.
- Selection: Extended; Ctrl+C copies selected lines as text (time, level, message tab-separated).
- Performance: `VirtualizingStackPanel` recycling; append lines in batches every 100 ms (not per line); keep the last N (e.g. 100,000) in memory with "Older lines are in the log file" note.
- Accessibility: level column has text, not just colour; search results announced ("3 of 41 matches").

Not run — check before use.

```csharp
// Batch appends from a background reader into the bound collection every 100 ms.
private readonly ConcurrentQueue<LogLine> _pending = new();
private readonly DispatcherTimer _flush = new() { Interval = TimeSpan.FromMilliseconds(100) };

public LogViewModel()
{
    _flush.Tick += (_, _) =>
    {
        if (_pending.IsEmpty) return;
        var batch = new List<LogLine>();
        while (batch.Count < 5000 && _pending.TryDequeue(out var l)) batch.Add(l);
        Lines.AddRange(batch);                       // ObservableRangeCollection or similar: one Reset/Add notification
        while (Lines.Count > 100_000) Lines.RemoveAt(0);
        if (IsAtBottom) ScrollToEndRequested?.Invoke(); else NewSinceScroll += batch.Count;
    };
    _flush.Start();
}
```

## What great looks like (acceptance checklist)
- [ ] Numbers right-aligned with tabular figures; units in headers; consistent decimals.
- [ ] Header row sticky; sort state visible and announced (`aria-sort`).
- [ ] Row height matches a density token; touch targets ≥ 44 pt / 48 dp on touch devices.
- [ ] Hover and focus states for rows; row actions reachable by keyboard.
- [ ] Filters shown as removable chips with "Clear all"; result count updates and is announced.
- [ ] Bulk bar appears on selection with count; destructive bulk actions confirm with the count and offer Undo where possible.
- [ ] Empty, no-results, loading and error states designed and distinct.
- [ ] Narrow screens use priority columns, cards or horizontal scroll with a sticky first column — never microscopic text.
- [ ] Table state (sort, filters, page, columns, density) persists or lives in the URL.
- [ ] Real `<table>` semantics for read-only data; full grid keyboard model only when cells are interactive.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| Centring everything | Ragged numbers and text are hard to scan | Text left, numbers right |
| Proportional digits in number columns | Columns wobble | `tabular-nums` / `tnum` |
| Vertical + horizontal lines + zebra | Visual noise | One separator system |
| Action buttons in every row ("Edit", "Delete", "View") | Clutter; risky | Row click for view, ⋯ menu for the rest |
| Hover-only row actions | Invisible on touch and keyboard | Show on focus; always-visible ⋯ |
| `div` grids pretending to be tables | Screen readers lose structure | `<table>` or a complete ARIA grid |
| Sorting dates as strings | Wrong order | Sort by timestamp values |
| Squeezing 10 columns on a phone | Unreadable | Priority columns or cards |
| Truncating IDs users copy | Copy errors | Middle truncation + copy button |
| Infinite scroll on an admin table | Users lose their place; no footer | Pagination with totals |
| "Select all" selecting only the visible page silently | Surprising bulk actions | Say "50 on this page selected — Select all 1,240" |

## FAQ

**What's the best default row height?** 40–44 px on desktop web; 48 px+ on touch. Offer compact (32 px) for power users.

**Zebra stripes or lines?** Lines for most admin tables; stripes for very wide tables where the eye must track across many columns. Not both.

**Should the whole row be clickable?** Yes, to open details — but keep checkboxes and inline controls as separate targets, and make the primary cell a real link for middle-click/new tab.

**How many rows per page?** 25–50 default with options up to 100; more only with virtualisation.

**Where do totals go?** A sticky footer row (bold, same alignment) or a summary bar above the table; label it "Total (filtered)" when filters apply.

**Can I use colour for status?** Yes, as a secondary cue: always icon + text too.

**Should I let users resize and reorder columns?** In data-heavy tools, yes, persisted per user; in simple admin pages, a column chooser is enough.

**How do I show changes in real time?** Briefly highlight changed cells (1–2 s fade), never re-sort under the user's cursor; show "3 new rows — Show" instead of inserting while they read.

## Pitfalls
- **Sorting the current page only** when data is paginated server-side — sort on the server.
- **Sticky header inside a horizontally scrolling wrapper** needs the wrapper to be the scroll container for both axes, or the header won't stick.
- **Frozen columns without a shadow** — users don't see that content scrolls under them.
- **Bulk actions on stale selections** after filters change — clear or re-validate the selection.
- **Exporting only the visible page** when the user expects all results — say which.
- **Localisation:** decimal and thousands separators differ; date order differs; RTL tables mirror column order ([[Localisation Layout - RTL and Text Expansion]]).
- **Performance:** 1,000+ DOM rows with complex cells are slow; virtualise or page.

## Unverified / changes fast
- `@tanstack/react-table` 9.3.1 and `ag-grid-community` 36.3.0 (npm, 2026-12-01); APIs change between majors.
- SwiftUI `Table` behaviour on compact iPhone widths (shows the first column only) — from Apple docs as remembered; check for your iOS version.
- WinUI 3 DataGrid situation (Community Toolkit DataGrid not developed further) — see the linked desktop note for the current state.
- Compose `stickyHeader` may move out of experimental; check the Foundation version.

## Real-world references
- [[Data Tables, Filters and Dashboards in React]] · [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] · [[UI Component Behaviour Specs - Navigation, Overlays and Data]].
- [[Sleek SaaS and Web App UI References]] (Linear, Attio, Supabase tables) · [[Dashboard and Settings Screen References]] · [[E-commerce Storefront, Product Page and Checkout UI References]] (admin order tables).
- WAI-ARIA Authoring Practices: Table, Grid and Sortable Table patterns; Material Design data tables; Carbon and Atlassian data table guidelines.

## Sources
- npm registry — `@tanstack/react-table` 9.3.1, `@tanstack/react-virtual` 3.14.31, `ag-grid-community` 36.3.0 (checked 2026-12-01).
- WAI-ARIA APG grid and table patterns (W3C) — roles and keyboard model (long-stable; not re-checked 2026-12-01).
- MDN `font-variant-numeric` and CSS container queries (Baseline) — not re-checked 2026-12-01.

## Related
- [[UI Design MOC]] · [[Visual Design Fundamentals]] · [[Component State Matrix]] · [[Accessibility Checklist]] · [[Search UX - Search Boxes, Results and Filters]]
- [[Loading, Progress and Perceived Performance]] · [[Data Visualisation and Chart Design]] · [[Navigation and Information Architecture]] · [[Terminal and TUI Interface Design]]
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] · [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] · [[Localisation Layout - RTL and Text Expansion]]
