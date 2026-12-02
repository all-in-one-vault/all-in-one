---
created: 2026-12-01
updated: 2026-12-01
tags: [ui, search, filters, autocomplete, faceted-search, ux, accessibility]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "Design rules for search in apps, sites, desktop tools and games: where the search box goes and how big it is, instant results vs submit, autocomplete and suggestions, typo tolerance, result layout and highlighting, filters and facets, sort, empty and no-results states, scoped and in-page search, keyboard and screen-reader behaviour, plus React/Tailwind, WinUI, SwiftUI, Compose and Roblox code and an engine decision table."
use-when: ["adding a search box to an app, website, docs site, store or game", "designing autocomplete, suggestions or instant results", "laying out search results, filters and facets", "writing no-results and empty-search states", "choosing a search engine (client-side fuzzy, SQLite FTS, Postgres, Meilisearch, Typesense, Algolia, Pagefind)", "making search accessible with the combobox pattern"]
stack: [html, react, tailwind, winui, swiftui, compose, luau, roblox, postgres, sqlite]
level: intermediate
verified: 2026-12-01
---

# Search UX — Search Boxes, Results and Filters

Search is the second way to find things after navigation ([[Navigation and Information Architecture]]). Good search feels instant, forgives typos, explains what it found and never leaves the user at a dead end. This note is the **design** side: box, suggestions, results, filters, states and wording. The algorithms (tokenising, ranking, fuzzy matching) are in [[Algorithms for App Developers - Search, Text and Diff]]; backend scale in [[Search and Analytics at Scale]]; table filters in React in [[Data Tables, Filters and Dashboards in React]]; command palettes in [[UI Component Behaviour Specs - Navigation, Overlays and Data]].

> [!summary] TL;DR
> - **Make the box visible and wide enough:** a real input (not just an icon) where search matters, ~27+ characters wide on desktop, with a magnifier icon, placeholder that says what can be searched ("Search invoices, clients…"), a clear (×) button and a `/` or `Ctrl/⌘+K` shortcut.
> - **Instant results for small/fast data** (debounce 150–250 ms, show results as you type); **submit-to-search** for expensive queries or full-text over large corpora — but still show suggestions while typing.
> - **Forgive:** case, accents, plurals, typos (1 edit for 4–7 letters, 2 for 8+), synonyms, and searching across title + description + tags.
> - **Results explain themselves:** matched terms highlighted, type/category labels, count ("128 results"), sort control, and the query echoed in the field.
> - **Filters = facets with counts**, applied instantly on desktop (or with "Show 42 results" on mobile sheets), shown as removable chips, preserved in the URL.
> - **No dead ends:** no-results page suggests spelling fixes, broader filters ("Remove 'In stock'"), popular items and a way to ask/request; log zero-result queries and fix them weekly.

## Use this note when
- You are adding or redesigning search anywhere: a SaaS list, docs site, store, settings page, file tool, Discord bot, or a game shop/inventory.
- You need wording for empty, loading, no-results and error states.
- You are picking a search engine and want the UX consequences.
- Read instead: [[Algorithms for App Developers - Search, Text and Diff]] (ranking and fuzzy algorithms); [[Search and Analytics at Scale]] (Elasticsearch/OpenSearch operations); [[Data Tables, Filters and Dashboards in React]] (table filter code); [[UI Component Behaviour Specs - Inputs and Selection]] (combobox details).

## 1. Kinds of search

| Kind | Example | Pattern |
|---|---|---|
| **Global search** | Search the whole app/site | Box in the top bar, results page or large overlay |
| **Scoped search / filter-as-you-type** | Filter a list of 200 projects | Box above the list; list filters live |
| **Command palette** | ⌘K: jump to page or run action | Overlay with mixed results (pages, actions, recent) |
| **Faceted search** | Store, mod browser, job board | Box + facet sidebar + sortable results |
| **Known-item lookup** | Find invoice #1042, a user by email | Exact match first, with typed prefixes (`#1042`, `@name`) |
| **In-page find** | Ctrl+F in a document viewer or log | Highlight all, "3 of 17", next/previous |
| **Settings search** | "dark mode" | Matches labels, descriptions and synonyms; deep links to the setting and highlights it |
| **Conversational / AI search** | "Which invoices are overdue for Acme?" | Answer + cited results ([[AI Chat and Assistant Interface References]]) |
| **Game search** | Search pets/items in a big inventory, server browser | Small box above the grid, controller-friendly on-screen keyboard |

## 2. The search box

| Property | Spec |
|---|---|
| Visibility | Visible input where search is primary (stores, docs, file managers, big lists); icon button that expands is acceptable in tight top bars on mobile |
| Width | Desktop 240–480 px (fits ~27–40 characters, so typical queries aren't cut off); mobile full width |
| Height | Matches controls: 32 px dense, 36–40 px default, 44–48 px touch |
| Icon | Magnifier at the leading edge (decorative, `aria-hidden`), or as the submit button at the trailing edge |
| Placeholder | Say the scope: "Search invoices, clients and products"; mute colour must still pass 4.5:1 or be supplemental only |
| Label | Visible label or `aria-label="Search invoices"`; wrap in `<search>` / `role="search"` landmark |
| Clear button | × appears when non-empty; Esc also clears (second Esc closes overlay) |
| Shortcut | `/` (docs, GitHub-style) or `Ctrl/⌘+K`; show the hint as a keycap inside the box (`⌘K`) on desktop |
| Mobile keyboard | `type="search"`, `enterkeyhint="search"`, `autocapitalize="off"`, `autocorrect="off"` (for codes/names), `spellcheck="false"` |
| Focus | On search pages, autofocus the box; elsewhere don't steal focus on load |
| Scope switch | If several scopes exist, a small select or chips: "All · Invoices · Clients" |
| Recent searches | Shown on focus when empty (max 5–8), each removable, "Clear history" |

## 3. Instant vs submitted search

| Data / engine | Pattern | Debounce |
|---|---|---|
| < 5,000 items already in memory | Filter instantly, no debounce needed (or 50 ms) | 0–50 ms |
| Local DB (SQLite FTS5) / fast API (< 100 ms p95) | Instant results | 150–250 ms |
| Hosted search engine (Algolia, Meilisearch, Typesense) | Instant results ("search as you type") | 0–150 ms (these are built for per-keystroke queries) |
| Slow full-text or AI search (> 500 ms) | Suggestions while typing, full results on Enter | 250–300 ms for suggestions |

Rules:
- Show a loading indicator only after ~300 ms ([[Laws of UX]], Doherty threshold) to avoid flicker.
- **Cancel stale requests** (AbortController) and ignore out-of-order responses.
- Keep previous results visible (dimmed) while new ones load; don't flash an empty state.
- Minimum characters: 1 for in-memory filters; 2–3 for server queries (except exact IDs).
- Put the query in the URL (`?q=`) so results are shareable and Back works.

## 4. Autocomplete and suggestions

Three different things — don't mix them up:

| Type | What it shows | When |
|---|---|---|
| **Query suggestions** | Completed queries ("invoice overdue", "invoice template") | Large catalogues, sites; from popular queries |
| **Instant results** | Actual items (projects, products, pages) with type labels | Apps and stores; the most useful for known-item search |
| **Filters/scopes as suggestions** | "in: Invoices", "status: overdue", "@priya" | Power users; Slack/GitHub/Linear-style tokens |

**Dropdown spec:**
- 5–10 rows; group by type with small headings ("Clients", "Invoices", "Actions"); max ~3 per group with "See all 24 invoices".
- Highlight the **matched** part in bold (or highlight the *completion* part, Google-style — pick one convention).
- Each row: icon or thumbnail (24–40 px), primary text, secondary text (type, path, date).
- Keyboard: ↓/↑ moves the active option, Enter opens it (or searches the typed text if none active), Esc closes; Tab leaves the field. Use the ARIA **combobox** pattern with `aria-activedescendant` so focus stays in the input.
- Mouse: hover highlights; click opens. Touch: rows ≥ 44 px.
- "Search for '…'" row at the top or bottom to run a full search.

## 5. Matching: be forgiving

| Feature | Rule of thumb |
|---|---|
| Case and accents | Ignore ("cafe" finds "Café") |
| Plurals/stemming | "invoice" finds "invoices" |
| Typo tolerance | 0 typos for ≤ 3 letters, 1 for 4–7, 2 for 8+ (Meilisearch/Typesense defaults are similar) |
| Prefix | Last word as prefix while typing ("inv" → "invoice") |
| Word order | "acme invoice" = "invoice acme" |
| Synonyms | Maintain a list from zero-result logs ("bin" → "trash", "tee" → "t-shirt") |
| Fields | Search title, then tags, then description; rank title matches higher |
| Exact IDs | Detect patterns (`#1042`, emails, order numbers) and return the exact match first |
| Stop words | Keep them for short titles ("The Last of Us" vs "Last of Us") |
| Numbers/units | "16gb" = "16 GB" |
| Languages | Use language-aware tokenisers for CJK (no spaces between words) and diacritics |

**Ranking defaults:** exact match > prefix match on title > word match on title > tags > description; then popularity/recency; then alphabetical. Let users sort explicitly when they care (price, date).

## 6. Results page / list

| Element | Spec |
|---|---|
| Query echo | The query stays in the box; heading "Results for 'oak table'" optional |
| Count | "128 results" (or "100+"); helps judge whether to refine |
| Sort | "Relevance" default; plus Newest, Price, Name as needed |
| Result row | Title (link) with highlighted terms · type/category label · 1–2 line snippet with highlights · key metadata (date, owner, price, status) |
| Snippet | Show text around the match, not the first sentence; ellipsis on both sides |
| Grouping | By type for mixed results (Pages · People · Files) with "See all" per group |
| Layout | List for text-heavy results; grid for visual items (products, games, images) |
| Pagination | Infinite scroll for browsing (feeds, images); numbered pages or "Load more" for goal-driven lists where position matters; keep scroll position on Back |
| Did you mean | Above results when confidence is high; or auto-correct with "Showing results for 'invoice'. Search instead for 'invioce'" |
| Speed | Display time only for power tools; otherwise just be fast |

## 7. Filters and facets

| Rule | Detail |
|---|---|
| Show counts | "Status: Paid (84) · Overdue (12) · Draft (5)" — counts update with the query |
| Hide or disable zero-count options | Or show them disabled with (0) so users learn they exist |
| Apply mode | Desktop: apply instantly (each change refetches). Mobile: filters in a full-height sheet with "Show 42 results" button and "Clear all" |
| Active filters | Chips above results with × to remove; "Clear all" link |
| Order facets by usefulness | Category/type first, then price/date ranges, then rarer attributes; collapse long facet lists with "Show 12 more" and a mini-search inside the facet |
| Multi-select logic | Within a facet: OR (Red OR Blue). Between facets: AND (Red AND Size M). Make this obvious with checkboxes vs radio |
| Ranges | Two inputs + slider; validate min ≤ max; presets ("Under £20", "$20–50") |
| Dates | Presets (Today, Last 7 days, This month) + custom range |
| URL state | Every filter in the query string (`?q=table&material=oak&price=100-300`) |
| Saved searches | For power users: save a query + filters, optionally notify on new results |
| Don't reset | Changing the query keeps filters unless they would give zero results (then offer to remove them) |

## 8. States and wording

| State | Show | Copy example |
|---|---|---|
| Empty box, focused | Recent searches, popular searches, shortcuts | "Recent" · "Try: overdue invoices, Acme" |
| Typing (loading) | Previous results dimmed; spinner only after 300 ms | — |
| Results | List/grid + count + filters | "128 results" |
| **No results** | Never a blank page | "No results for 'oak tabel'. Did you mean **oak table**?" + "Remove filter: In stock" + popular items + "Can't find it? Request it / Ask support" |
| No results with filters | Offer to remove the most restrictive filter, with the count it would give | "No oak tables under £100. **Show 14 oak tables of any price**" |
| Error | Keep the query; explain; retry | "Search isn't available right now. Try again in a moment." + Retry |
| Offline | Search local cache if possible, label it | "Offline — showing results saved on this device" |
| Too short | For server search, explain minimum | "Type at least 2 characters" |
| Permission-limited | Say results may be hidden | "Some results are hidden because you don't have access" |

Never say "0 results found." alone; never clear the query on no results.

## 9. In-page find and settings search

**In-page find (document viewers, logs, code views):** `Ctrl/⌘+F` opens a compact bar at the top-right (Find · "3 of 17" · ↑ ↓ · options Aa/whole word/regex · ×); all matches highlighted in a soft colour, current match in a strong colour and scrolled into view; Enter = next, Shift+Enter = previous; Esc closes and returns focus. On the web, prefer the browser's own find unless content is virtualised (then you must implement it).

**Settings search:** index labels, descriptions and synonyms; results show the path ("Appearance › Theme"); selecting navigates to the section and briefly highlights the setting (1–2 s background pulse). Windows 11 and macOS System Settings work this way.

## 10. Accessibility

| Requirement | How |
|---|---|
| Landmark | `<search>` element (or `role="search"` on a wrapper) |
| Label | Visible label or `aria-label`; placeholder isn't a label |
| Combobox | Input `role="combobox"`, `aria-expanded`, `aria-controls` (listbox id), `aria-activedescendant`; listbox `role="listbox"`, options `role="option"` with `aria-selected` |
| Result count announcement | Polite live region: "128 results" after results update (debounced, not per keystroke) |
| Highlighting | Use `<mark>`; don't rely on colour alone for the current match (add outline) |
| Filters | Real checkboxes/radios with `<fieldset>`/`<legend>` per facet; announce count changes politely |
| Keyboard | Everything reachable; shortcut keys documented and not hijacking typing in other fields |
| Touch | Rows ≥ 44 px; filter sheet with focus trap and close button |

## 11. Choosing an engine (UX consequences)

| Option | Best for | Instant? | Typos | Facets | Notes |
|---|---|---|---|---|---|
| In-memory filter (array + `includes` / Fuse.js / match-sorter) | ≤ a few thousand items already loaded | Yes | Fuse.js yes | Manual | Zero infrastructure; desktop apps and settings search |
| SQLite FTS5 | Desktop/mobile local data | Yes | No built-in fuzzy (add trigram or spellfix) | Via SQL | Offline-friendly |
| Postgres full-text + `pg_trgm` | SaaS with Postgres, moderate scale | Usually | Trigram similarity | Via SQL | One less service |
| Meilisearch / Typesense | Product search, docs, stores | Yes (built for it) | Yes | Yes, with counts | Self-host or cloud |
| Algolia | Hosted, large catalogues, InstantSearch UI kits | Yes | Yes | Yes | Usage-based pricing |
| Pagefind | Static sites and docs | Yes | Limited | Basic filters | Index built at deploy time, runs in the browser |
| Elasticsearch / OpenSearch | Large/complex, logs, analytics | Depends on tuning | Yes | Yes | Heavier ops ([[Search and Analytics at Scale]]) |
| Vector / hybrid (embeddings) | Natural-language queries, "find similar" | Usually | Semantic | Combine with keyword | Pair with keyword search for exact IDs ([[RAG - Embeddings, Chunking and Vector Stores]]) |

## 12. Code

### React + Tailwind v4: accessible instant search combobox
Not run — check before use.

```tsx
// SearchBox.tsx — React 19, Tailwind v4. `search(q, signal)` returns grouped results.
import { useEffect, useId, useMemo, useRef, useState } from "react";

type Hit = { id: string; type: "Client" | "Invoice" | "Action"; title: string; subtitle?: string; href: string };

function highlight(text: string, q: string) {
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark className="rounded bg-yellow-200/70 px-0.5 text-inherit dark:bg-yellow-500/30">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

export function SearchBox({ search }: { search: (q: string, s: AbortSignal) => Promise<Hit[]> }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("");
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  // "/" focuses the box unless typing in another field
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(t.tagName) && !t.isContentEditable) { e.preventDefault(); inputRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); setStatus(""); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await search(q.trim(), ctrl.signal);
        setHits(r); setActive(r.length ? 0 : -1);
        setStatus(r.length ? `${r.length} results` : `No results for ${q}`);
      } catch (e) { if ((e as Error).name !== "AbortError") setStatus("Search isn't available right now"); }
    }, 180);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, search]);

  const groups = useMemo(() => Object.groupBy?.(hits, h => h.type) ?? { Results: hits }, [hits]);
  const go = (h?: Hit) => { if (h) location.assign(h.href); else location.assign(`/search?q=${encodeURIComponent(q)}`); };

  return (
    <search className="relative w-full max-w-md">
      <label htmlFor="global-search" className="sr-only">Search clients, invoices and actions</label>
      <div className="flex h-9 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 focus-within:ring-2 focus-within:ring-indigo-500/50 dark:border-zinc-700 dark:bg-zinc-900">
        <span aria-hidden className="text-zinc-400">⌕</span>
        <input id="global-search" ref={inputRef} value={q} type="search" enterKeyHint="search" autoComplete="off" spellCheck={false}
          placeholder="Search clients, invoices…" role="combobox" aria-expanded={open && hits.length > 0} aria-controls={listId}
          aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={e => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => Math.min(a + 1, hits.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
            else if (e.key === "Enter") { e.preventDefault(); go(hits[active]); }
            else if (e.key === "Escape") { if (q) setQ(""); else (e.target as HTMLInputElement).blur(); }
          }}
          className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-500" />
        <kbd className="hidden rounded border border-zinc-300 px-1.5 text-[11px] text-zinc-500 sm:block dark:border-zinc-700">/</kbd>
      </div>
      <p role="status" aria-live="polite" className="sr-only">{status}</p>
      {open && q.trim().length >= 2 && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-96 w-full overflow-auto rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
          {hits.length === 0 && <li className="px-3 py-6 text-center text-sm text-zinc-500">No results for “{q}”. Try fewer words or check the spelling.</li>}
          {Object.entries(groups).map(([type, items]) => (
            <li key={type} role="presentation">
              <p className="px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">{type}</p>
              <ul role="presentation">
                {items!.map(h => { const i = hits.indexOf(h); return (
                  <li key={h.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}
                    onMouseEnter={() => setActive(i)} onMouseDown={e => { e.preventDefault(); go(h); }}
                    className={`cursor-pointer rounded-md px-2 py-1.5 text-sm ${i === active ? "bg-zinc-100 dark:bg-zinc-800" : ""}`}>
                    <div className="truncate">{highlight(h.title, q.trim())}</div>
                    {h.subtitle && <div className="truncate text-xs text-zinc-500">{h.subtitle}</div>}
                  </li>); })}
              </ul>
            </li>
          ))}
          <li role="presentation" className="border-t border-zinc-100 dark:border-zinc-800">
            <button onMouseDown={e => { e.preventDefault(); go(); }} className="w-full rounded-md px-2 py-1.5 text-left text-sm text-indigo-600 hover:bg-zinc-50 dark:text-indigo-400 dark:hover:bg-zinc-800">Search all for “{q}”</button>
          </li>
        </ul>
      )}
    </search>
  );
}
```

### Facet filter with counts and URL state (React)
Not run — check before use.

```tsx
import { useSearchParams } from "react-router";

export function Facet({ name, label, options }: { name: string; label: string; options: { value: string; label: string; count: number }[] }) {
  const [params, setParams] = useSearchParams();
  const selected = new Set(params.getAll(name));
  const toggle = (v: string) => {
    const next = new URLSearchParams(params);
    next.delete(name);
    const s = new Set(selected); s.has(v) ? s.delete(v) : s.add(v);
    s.forEach(x => next.append(name, x));
    next.delete("page");               // reset pagination when filters change
    setParams(next, { replace: false });
  };
  return (
    <fieldset className="border-b border-zinc-200 py-3 dark:border-zinc-800">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {options.map(o => (
        <label key={o.value} className={`flex items-center gap-2 py-1 text-sm ${o.count === 0 && !selected.has(o.value) ? "opacity-50" : ""}`}>
          <input type="checkbox" checked={selected.has(o.value)} disabled={o.count === 0 && !selected.has(o.value)} onChange={() => toggle(o.value)}
            className="size-4 rounded border-zinc-300 accent-indigo-600" />
          <span className="flex-1">{o.label}</span>
          <span className="tabular-nums text-xs text-zinc-500">{o.count}</span>
        </label>
      ))}
    </fieldset>
  );
}
```

### SQLite FTS5 with prefix search (desktop/mobile local data)
Not run — check before use.

```sql
CREATE VIRTUAL TABLE notes_fts USING fts5(title, body, tags, content='notes', content_rowid='id',
  tokenize = 'unicode61 remove_diacritics 2');
-- keep in sync with triggers on notes (insert/update/delete) — see the SQLite FTS5 docs "external content tables"

-- user typed: acme inv   →  'acme* inv*'
SELECT n.id, n.title,
       snippet(notes_fts, 1, '<mark>', '</mark>', '…', 12) AS snippet,
       bm25(notes_fts, 10.0, 1.0, 4.0) AS score          -- weight title 10x, tags 4x
FROM notes_fts JOIN notes n ON n.id = notes_fts.rowid
WHERE notes_fts MATCH ?1
ORDER BY score LIMIT 20;
```

Build the MATCH string by splitting on whitespace, escaping double quotes, and appending `*` to each token (prefix).

### WinUI 3: AutoSuggestBox
Not run — check before use.

```xml
<AutoSuggestBox x:Name="Search" PlaceholderText="Search recordings" QueryIcon="Find" Width="360"
                TextChanged="Search_TextChanged" SuggestionChosen="Search_SuggestionChosen"
                QuerySubmitted="Search_QuerySubmitted" AutomationProperties.Name="Search recordings"
                DisplayMemberPath="Title" TextMemberPath="Title"/>
```

```csharp
private CancellationTokenSource? _cts;
private async void Search_TextChanged(AutoSuggestBox sender, AutoSuggestBoxTextChangedEventArgs args)
{
    if (args.Reason != AutoSuggestionBoxTextChangeReason.UserInput) return;
    _cts?.Cancel(); _cts = new CancellationTokenSource();
    var token = _cts.Token;
    try
    {
        await Task.Delay(180, token);                     // debounce
        var q = sender.Text.Trim();
        sender.ItemsSource = q.Length < 2 ? null : await _index.SuggestAsync(q, 8, token);
    }
    catch (TaskCanceledException) { }
}
private void Search_SuggestionChosen(AutoSuggestBox s, AutoSuggestBoxSuggestionChosenEventArgs a) => OpenItem((Recording)a.SelectedItem);
private void Search_QuerySubmitted(AutoSuggestBox s, AutoSuggestBoxQuerySubmittedEventArgs a)
{
    if (a.ChosenSuggestion is Recording r) OpenItem(r); else ShowResultsPage(a.QueryText);
}
```

### SwiftUI: `.searchable` with scopes and suggestions
Not run — check before use.

```swift
struct LibraryView: View {
    enum Scope: String, CaseIterable { case all = "All", recipes = "Recipes", ingredients = "Ingredients" }
    @State private var query = ""
    @State private var scope: Scope = .all
    @Environment(RecipeStore.self) private var store

    var results: [Recipe] { store.search(query, scope: scope) }

    var body: some View {
        NavigationStack {
            List(results) { RecipeRow(recipe: $0, highlight: query) }
                .overlay {
                    if !query.isEmpty && results.isEmpty {
                        ContentUnavailableView.search(text: query)   // standard no-results view
                    }
                }
                .navigationTitle("Recipes")
        }
        .searchable(text: $query, prompt: "Recipes, ingredients, tags")
        .searchScopes($scope) { ForEach(Scope.allCases, id: \.self) { Text($0.rawValue).tag($0) } }
        .searchSuggestions {
            if query.isEmpty { ForEach(store.recentSearches, id: \.self) { Text($0).searchCompletion($0) } }
        }
    }
}
```

### Jetpack Compose: SearchBar with results
Not run — check before use.

```kotlin
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProductSearch(vm: SearchViewModel) {
    val query by vm.query.collectAsStateWithLifecycle()
    val results by vm.results.collectAsStateWithLifecycle()   // debounced 200 ms in the VM with flow.debounce
    var expanded by rememberSaveable { mutableStateOf(false) }
    SearchBar(
        inputField = {
            SearchBarDefaults.InputField(
                query = query, onQueryChange = vm::onQuery, onSearch = { expanded = false; vm.submit() },
                expanded = expanded, onExpandedChange = { expanded = it },
                placeholder = { Text("Search products") }, leadingIcon = { Icon(Icons.Default.Search, null) },
                trailingIcon = { if (query.isNotEmpty()) IconButton(onClick = { vm.onQuery("") }) { Icon(Icons.Default.Close, "Clear search") } }
            )
        },
        expanded = expanded, onExpandedChange = { expanded = it }
    ) {
        if (results.isEmpty() && query.length >= 2) Text("No results for “$query”", Modifier.padding(16.dp))
        LazyColumn { items(results, key = { it.id }) { p -> ListItem(headlineContent = { Text(p.name) }, supportingContent = { Text(p.category) }, modifier = Modifier.clickable { vm.open(p) }) } }
    }
}
```

### Roblox (Luau): filter a large inventory grid as you type
Not run — check before use.

```lua
-- Inventory frame contains: SearchBox (TextBox) and Grid (ScrollingFrame with UIGridLayout); each item frame has attributes Name, Rarity
local box: TextBox = script.Parent:WaitForChild("SearchBox")
local grid: ScrollingFrame = script.Parent:WaitForChild("Grid")
local empty: TextLabel = script.Parent:WaitForChild("EmptyLabel")

box.PlaceholderText = "Search pets"
box.ClearTextOnFocus = false

local function normalise(s: string): string
	return string.lower((s:gsub("%s+", " ")))
end

local pending = 0
local function apply()
	local q = normalise(box.Text)
	local shown = 0
	for _, item in ipairs(grid:GetChildren()) do
		if item:IsA("GuiObject") then
			local name = normalise(item:GetAttribute("Name") or item.Name)
			local rarity = normalise(item:GetAttribute("Rarity") or "")
			local match = q == "" or string.find(name, q, 1, true) ~= nil or string.find(rarity, q, 1, true) ~= nil
			item.Visible = match
			if match then shown += 1 end
		end
	end
	empty.Visible = shown == 0
	empty.Text = shown == 0 and ('No pets match "%s"'):format(box.Text) or ""
end

box:GetPropertyChangedSignal("Text"):Connect(function()
	pending += 1
	local my = pending
	task.delay(0.12, function() if my == pending then apply() end end) -- small debounce for big grids
end)
```

`UIGridLayout` skips invisible children, so hidden items collapse automatically. For controller players, put the search box at the top of the panel's selection order and support the on-screen keyboard (TextBox focus opens it).

### Discord (discord.js v14): slash command option autocomplete
Not run — check before use.

```js
// In the command definition: .addStringOption(o => o.setName("item").setDescription("Item to buy").setAutocomplete(true).setRequired(true))
client.on("interactionCreate", async (i) => {
  if (!i.isAutocomplete() || i.commandName !== "shop") return;
  const focused = i.options.getFocused().toLowerCase();
  const matches = catalogue
    .filter(x => x.name.toLowerCase().includes(focused) || x.tags.some(t => t.startsWith(focused)))
    .slice(0, 25)                                    // Discord shows at most 25 choices
    .map(x => ({ name: `${x.name} — ${x.price} coins`.slice(0, 100), value: x.id }));
  await i.respond(matches);
});
```

## Worked example — search for a desktop notes app (WPF/WinUI + SQLite FTS5)

**Brief:** an example local-first notes app with ~20,000 notes. Users search titles, bodies and tags; they also jump to commands.

- **Box:** in the title bar (WinUI `AutoSuggestBox` in a `TitleBar` content area), `Ctrl+K` / `Ctrl+F` focus; placeholder "Search notes and commands".
- **Suggestions (instant, 150 ms debounce):** groups "Notes" (top 5 by bm25, title bold-highlighted, snippet with `<mark>` converted to `Run`s), "Tags" (`#recipes`), "Commands" (`New note`, `Toggle dark mode`), then "Search all notes for '…'".
- **Results page:** list with title, snippet, folder path, modified date; facets: Folder, Tag, Modified (Today / 7 days / 30 days / Custom), Has attachments; sort Relevance / Modified / Title.
- **Typos:** FTS5 has no fuzzy matching, so add a trigram table (`fts5vocab` + edit distance on the vocabulary) to suggest "Did you mean" when there are zero hits.
- **No results:** "No notes match 'recipie'. Did you mean **recipe**? · Search in trash · Create a note titled 'recipie'".
- **Accessibility:** results count announced via `AutomationNotificationEvent`; highlight uses bold + background, not colour only.

## Second worked example — mod/asset browser for a game community website

**Brief:** a web catalogue of 40,000 community mods with Meilisearch. References: GDLauncher's modpack browser and r2modman ([[Game Launcher, Library and Mod Manager UI References]]).

- **Top:** wide search box (480 px) with game scope select ("All games ▾"), instant results.
- **Left facets (desktop) / filter sheet (mobile):** Game version (multi), Loader (Forge/Fabric/Quilt), Category (with counts), Updated (presets), "Show NSFW" off by default and age-gated.
- **Results:** cards with icon, name (highlighted), author, downloads (abbreviated 1.2M), updated "3 d ago", tags; sort Relevance / Downloads / Updated / Newest.
- **URL:** `/mods?q=shader&game=minecraft&loader=fabric&version=1.21&sort=downloads&page=2`.
- **Zero results:** show results ignoring the most restrictive filter: "No Fabric shaders for 1.21. **14 for 1.20.6** · **32 for Forge**".
- **Analytics:** log queries with zero results and queries followed by no click; review weekly; add synonyms ("shaders" ↔ "shaderpacks", "jei" ↔ "just enough items").

## What great looks like (acceptance checklist)
- [ ] Search box visible where search is primary; labelled; shortcut available and shown.
- [ ] Results appear fast (< 200 ms perceived) with stale requests cancelled; spinner only after 300 ms.
- [ ] Typos, accents, plurals and word order handled; exact IDs short-circuit to the item.
- [ ] Suggestions grouped by type with highlighted matches; full keyboard support (combobox pattern).
- [ ] Results show count, highlights, type labels and a sort control; query and filters in the URL.
- [ ] Facets show counts, active filters appear as removable chips, mobile uses a sheet with "Show N results".
- [ ] No-results state offers corrections, filter removal, popular items and a next step.
- [ ] Zero-result and no-click queries are logged and reviewed.
- [ ] Screen readers hear result counts once per update; highlights use `<mark>`.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Search icon only, with the input hidden behind it on desktop | Show the input where search is important |
| Firing a request per keystroke with no cancellation | Debounce + AbortController; ignore stale responses |
| Exact substring matching only | Tokenise, normalise case/accents, allow prefix and typo tolerance |
| Clearing filters when the query changes | Keep filters; offer to relax them if zero results |
| "0 results" dead end | Spelling suggestion, filter relaxation, popular items, contact path |
| Building the dropdown with `div`s and no ARIA | Combobox pattern with listbox/options and `aria-activedescendant` |
| Results with no snippet or with the first sentence instead of the match | Snippet around the match with highlights |
| Losing search state on Back | Put `q`, filters, sort and page in the URL; restore scroll position |
| Discord autocomplete returning > 25 choices or long names | Slice to 25, names ≤ 100 chars |

## FAQ

**Instant search or a search button?** Instant when the engine answers in ~100 ms; otherwise suggestions while typing and full results on Enter. Keep a submit path (Enter) either way.

**Where should the search box go?** Top bar for global search (centre or left of the account menu), above the list for scoped search, top of the sidebar for docs. Keep the same place across the product.

**Should I show recent searches?** Yes on focus with an empty box, removable individually; don't sync them across devices without saying so, and never show another user's recent searches.

**Infinite scroll or pagination?** Infinite scroll or "Load more" for browsing; numbered pages when people compare or return to positions (stores with many filters, admin lists). Always preserve position on Back.

**How do I search inside a virtualised list?** Search the data, not the DOM; scroll the virtual list to the match index; for Ctrl+F on virtualised documents, implement your own find bar.

**Is semantic (AI) search worth it?** For natural-language queries and "find similar", yes, combined with keyword search (hybrid) so exact names, codes and IDs still match first.

## Pitfalls
- **Placeholder text as the only label**, and low-contrast placeholders.
- **Autocomplete that changes under the cursor** while the user is about to click (stabilise results; don't re-sort the active row).
- **Highlighting by injecting HTML from user input** — escape first, then wrap matches.
- **Facet counts that ignore the query** — counts must reflect the current results.
- **Search engines with stale indexes** — show freshness or reindex on change; new items not appearing is a top complaint.
- **Mobile keyboards covering results** — results above the keyboard, scrollable; Enter key labelled "Search".

## Unverified / changes fast
- `<search>` element support: Baseline since late 2023 in current Chrome, Edge, Firefox and Safari (as remembered); check before relying on it without `role="search"` fallback.
- `Object.groupBy` (used in the React example) is newer JavaScript (ES2024); provide a fallback for older targets.
- Default typo-tolerance thresholds of Meilisearch and Typesense, and Discord's 25-choice autocomplete limit — check current docs.
- Compose `SearchBar` signature (inputField/expanded) changed across Material3 versions; SwiftUI `ContentUnavailableView.search` needs iOS 17+.

## Real-world references
- [[Algorithms for App Developers - Search, Text and Diff]] · [[Search and Analytics at Scale]] · [[Data Tables, Filters and Dashboards in React]]
- [[UI Component Behaviour Specs - Inputs and Selection]] · [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — combobox and command palette.
- [[Navigation and Information Architecture]] — what search complements.
- Baymard Institute's e-commerce search and filtering research; NN/g articles on search and facets; WAI-ARIA APG combobox pattern.

## Sources
- W3C WAI-ARIA Authoring Practices Guide — Combobox pattern, checked 2026-12.
- MDN — `<search>` element, `enterkeyhint`, `input type="search"`, checked 2026-12.
- SQLite documentation — FTS5 (`bm25`, `snippet`, external content tables, `unicode61 remove_diacritics`), checked 2026-12.
- Microsoft Learn — WinUI `AutoSuggestBox`; Apple Developer — `searchable`, `searchScopes`, `ContentUnavailableView`; Android Developers — Material3 `SearchBar`, checked 2026-12.
- discord.js guide — autocomplete interactions, checked 2026-12.

## Related
- [[UI Design MOC]] · [[Forms and Validation UX]] · [[Component State Matrix]] · [[Illustration and Empty-State Art Direction]]
- [[Navigation and Information Architecture]] · [[Notifications, Toasts and Alerts - Designing a Feedback System]] · [[Localisation Layout - RTL and Text Expansion]]
- [[Game Launcher, Library and Mod Manager UI References]] · [[AI Chat and Assistant Interface References]] · [[Sleek SaaS and Web App UI References]]
- [[Data Tables and Data Grid Design]] — sort, filter chips and bulk actions inside tables
