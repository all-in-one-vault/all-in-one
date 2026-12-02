---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [software, architecture, search, indexing, fts5, ranking, command-palette, local-first]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Designing search that lives inside an app (notes, clipboard history, file and photo tools, browser extensions, launchers, mobile apps, Discord bots, game item browsers): who owns the index, how documents flow into it and stay fresh, query parsing, ranking that blends text relevance with recency and usage, permissions in results, and when to use SQLite FTS5, MiniSearch/FlexSearch/Orama, Lucene.NET, Tantivy or a server engine, with C#, TypeScript, Python and Luau code."
use-when: ["adding a search box, filter bar or command palette to an app or extension", "search results are stale, slow, wrong or show items the user should not see", "choosing between SQLite FTS5, an in-memory JS index, Lucene.NET or a hosted search engine", "indexing thousands to millions of local items (notes, clips, files, messages) without freezing the UI", "ranking results by more than text match (recency, frequency, pinned, type)"]
stack: [csharp, dotnet, sqlite, fts5, typescript, minisearch, flexsearch, python, luau, roblox]
level: intermediate
---

# In-App Search Architecture - Indexing, Ranking and Freshness

> [!summary] TL;DR
> - Treat search as a **read model**: a separate, rebuildable index fed from the source of truth through one **indexing pipeline**. Never search by scanning domain objects in the UI thread, and never treat the index as the source of truth.
> - **Default engines:** SQLite **FTS5** for desktop/mobile apps that already use SQLite (millions of rows, BM25, prefix and phrase queries, zero extra dependency); **MiniSearch/FlexSearch/Orama** for browser extensions and web apps under ~100k small documents; a plain **fuzzy scorer** over an in-memory list for command palettes under ~5k items; **Lucene.NET/Tantivy** only when you need analyzers, facets and scale beyond FTS5; a **server engine** (Postgres FTS, Meilisearch, Typesense) for multi-user data ([[Search and Analytics at Scale]]).
> - **Freshness is a pipeline problem:** change events (or an outbox table) → debounce/batch → index update off the UI thread → a stored **index version + high-water mark** so a crash resumes instead of rebuilding. Keep a "rebuild index" command for when the schema or tokenizer changes.
> - **Ranking = text score × field boosts + recency/usage/pinned signals**, combined in one documented function. Tune it with a small set of saved "query → expected top result" tests.
> - **Permissions and deletion belong in the query path:** filter by owner/visibility in the same query, and remove deleted or locked items from the index immediately (secrets apps: do not index secrets at all, or index only titles).

## Use this note when

- Building search for a notes app, clipboard manager, file organiser, launcher, password manager's item list, browser bookmarks/tabs extension, chat or message history, or a game's item/codex browser.
- Results are slow while typing, miss obvious matches ("colour" vs "color", accents, prefixes), show deleted items, or rank old junk above the thing the user opened yesterday.
- **Read instead:** [[Search UX - Search Boxes, Results and Filters]] for the UI (where the box goes, highlighting, empty states), [[Algorithms for App Developers - Search, Text and Diff]] for fuzzy scoring and BM25 maths, [[Search and Analytics at Scale]] for server-side search across users, [[RAG - Embeddings, Chunking and Vector Stores]] for semantic/vector search, [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] for rendering long result lists.

## The architecture in one picture

```mermaid
flowchart LR
  S[(Source of truth<br/>SQLite / files / IndexedDB / DataStore)] -->|change events or outbox rows| Q[Index queue<br/>debounce + batch]
  Q --> W[Indexer worker<br/>off UI thread]
  W --> I[(Search index<br/>FTS5 / MiniSearch / Lucene)]
  W --> M[(Index meta<br/>schema version, high-water mark)]
  U[Search box] -->|query text + filters| P[Query parser]
  P --> R[Search service<br/>index query + permission filter + ranking]
  I --> R
  S -->|hydrate top N by ID| R
  R --> V[Results view<br/>virtualised, highlighted]
```

Five components, each with one job:

| Component | Job | Lives in |
|---|---|---|
| **Document mapper** | Turns a domain object into a search document (ID, fields, filters, signals) | Core (pure) |
| **Index queue** | Collects "doc X changed/deleted", coalesces duplicates, batches | Application |
| **Indexer** | Applies batches to the index, records progress | Infrastructure, background |
| **Query parser** | Turns `tag:work "exact phrase" -draft colour` into a structured query | Core (pure, testable) |
| **Search service** | Runs the query, filters by permission, ranks, hydrates top N | Application |

The **search document** is a projection, not the entity: it carries only what search needs.

```text
SearchDoc {
  id:        "note:01J...",        // stable, typed ID
  kind:      "note",               // for type filters and per-kind boosts
  title:     "Trip packing list",
  body:      "passport, charger, ...",   // possibly truncated / stripped of markup
  tags:      ["travel", "lists"],
  ownerId:   "user:42",            // permission filter
  updatedAt: 2026-11-30T18:02Z,    // recency signal
  openCount: 17, pinned: false,    // usage signals
}
```

## Decision guide: which engine

| Situation | Engine | Why | Limits to know |
|---|---|---|---|
| Command palette, < ~5k items (commands, files in a project, settings) | In-memory list + fuzzy scorer (fzf-style) | Instant, no index, typo-friendly prefix matching | Recompute per keystroke is fine at this size |
| Desktop/mobile app already on SQLite, up to millions of docs | **SQLite FTS5** | BM25 built in, prefix indexes, phrase/NEAR, external-content tables, transactional with your data | Tokenizers are basic (`unicode61`, `porter`, `trigram`); no fuzzy/typo tolerance except via `trigram` or your own expansion |
| Browser extension, PWA, Electron renderer, < ~100k small docs | **MiniSearch** (simple, fuzzy + prefix + BM25-like), **FlexSearch** (fastest, persistent indexes in 0.8), **Orama** (typed schema, facets, vectors) | No server; serialise index to IndexedDB/`chrome.storage` | Memory: whole index in RAM; serialise/deserialise cost on startup |
| .NET desktop app needing stemming per language, facets, highlighting, 1M+ docs | **Lucene.NET 4.8** | Mature analyzers, facets, highlighter | 4.8 has been in beta/RC for years (**check status**); heavier |
| Rust/Tauri app or Python tool needing a fast embedded engine | **Tantivy** (Rust; `tantivy-py` bindings) | Lucene-like, fast, BM25, facets | Bindings maturity varies |
| Python script/CLI over local files | SQLite FTS5 via `sqlite3` | In the standard library | Check that the bundled SQLite has FTS5 enabled (most do) |
| Multi-user web app / SaaS | Postgres FTS + `pg_trgm`, then Meilisearch/Typesense | Server-side permissions, shared index | See [[Search and Analytics at Scale]] |
| "Find by meaning", not by words | Embeddings + vector index (sqlite-vec, pgvector) | Semantic recall | Combine with keyword search (hybrid); see [[RAG - Embeddings, Chunking and Vector Stores]] |
| Roblox item/codex browser | Precomputed lowercase token table in a ModuleScript + prefix match | Data is static and small | Do search on the client for UI only; never trust it for gameplay |
| Discord bot autocomplete | In-memory prefix/fuzzy over a cached list, ≤ 25 choices returned | Autocomplete must answer within 3 s (**check current limit**) | Cache per guild; refresh on change |

**Size heuristics** (rough, measure on your data): fuzzy-scan an array up to ~5k items per keystroke; in-memory JS indexes are comfortable to ~100k short docs or ~50 MB of text; FTS5 handles millions of rows and multi-GB databases on a laptop.

## Freshness: keeping the index in sync

### Three ways documents reach the index

| Approach | How | Pros | Cons |
|---|---|---|---|
| **Same transaction** | FTS5 triggers or explicit insert in the write transaction | Never stale; crash-safe | Slows writes; heavy text processing on the write path |
| **Change log / outbox** | Writes append `(doc_id, op)` to an `index_queue` table in the same transaction; a worker drains it | Crash-safe, batchable, off the hot path | Slight lag (ms–s); needs a worker |
| **In-memory events** | Domain events → debounced indexer | Simple for in-memory indexes | Lost on crash; needs a startup reconcile |

**Default:** outbox/queue table for SQLite apps; in-memory events plus a **startup reconcile** (compare `updatedAt` high-water mark) for JS indexes persisted to IndexedDB.

### Index metadata that makes rebuilds rare

```sql
-- Not run — check before use.
CREATE TABLE search_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- rows: ('schema_version','3'), ('tokenizer','unicode61 remove_diacritics 2'),
--       ('high_water_mark','2026-11-30T18:02:11.123Z'), ('doc_count','48211')
```

On startup:

1. If `schema_version` or `tokenizer` differs from the code's constants → **full rebuild** in the background (show "Search is updating…", keep the old index answering if possible: build into a new table and swap).
2. Else → **catch-up**: index everything with `updatedAt > high_water_mark`, process deletions from the tombstone/queue table.
3. Then drain the live queue continuously.

### Debounce and batch

- Typing in a note editor fires dozens of saves per minute. Coalesce: keep a `Dictionary<docId, op>`; flush every 500 ms–2 s or every 200 items.
- Apply a batch in **one transaction** (FTS5) or one `addAll/discard` call (MiniSearch) — 100× faster than per-doc commits.
- Run the indexer at lower priority; pause it while the user is actively searching if CPU is contended.

### Deletions, locks and permissions

- Deleting an item must remove it from the index **in the same flow**, not "eventually". A deleted item in search results is a privacy bug.
- Secrets apps (password managers, 2FA, encrypted notes): index only **non-secret fields** (title, URL host, username if acceptable), keep the index inside the encrypted container, and **drop or close the index on lock**. See [[Local Data Storage and Encryption]].
- Multi-account or shared data: put `ownerId`/`workspaceId`/`visibility` into the search document and **filter in the same query**, never by post-filtering a top-10 (you will return 3 results when 10 exist).

## Query parsing

Give users a tiny, forgiving query language and parse it into a structure before touching the engine.

| Input | Meaning |
|---|---|
| `colour pencil` | Both terms (AND), prefix on the last term while typing |
| `"exact phrase"` | Phrase |
| `-draft` | Exclude term |
| `tag:work` / `#work` | Field filter |
| `in:archive`, `is:pinned`, `type:image` | Facet filters |
| `before:2026-01-01`, `after:7d` | Date filters |

Rules:

- **Never pass raw user text to FTS5 `MATCH`.** Quotes, `*`, `-`, `NEAR`, `:` and unbalanced parentheses throw syntax errors. Tokenise yourself and emit escaped tokens (`"term"*`).
- **Normalise** consistently on both index and query sides: Unicode NFKC, case fold, strip diacritics if the tokenizer does (`remove_diacritics 2` in FTS5), collapse whitespace.
- **Last-token prefix only.** `pen` → `pen*` while typing; earlier tokens are whole words. Prefix on every token explodes result counts.
- **Empty query** shows recent/pinned items, not "no results".

### Code: TypeScript query parser (shared by web, extension and Node)

Not run — check before use.

```ts
// Not run — check before use. TypeScript 7.
export interface ParsedQuery {
  terms: string[];          // normalised words, AND-ed
  prefix?: string;          // last word while typing
  phrases: string[];
  exclude: string[];
  filters: Record<string, string[]>; // tag, type, in, is
  before?: Date; after?: Date;
}

const FILTER_KEYS = new Set(["tag", "type", "in", "is", "from"]);

export function normalise(s: string): string {
  return s.normalize("NFKD").replace(/\p{M}+/gu, "").toLowerCase().normalize("NFC");
}

function parseDate(v: string, now: Date): Date | undefined {
  const rel = /^(\d+)([dwmy])$/.exec(v);
  if (rel) {
    const n = Number(rel[1]); const d = new Date(now);
    if (rel[2] === "d") d.setDate(d.getDate() - n);
    if (rel[2] === "w") d.setDate(d.getDate() - 7 * n);
    if (rel[2] === "m") d.setMonth(d.getMonth() - n);
    if (rel[2] === "y") d.setFullYear(d.getFullYear() - n);
    return d;
  }
  const t = Date.parse(v);
  return Number.isNaN(t) ? undefined : new Date(t);
}

export function parseQuery(input: string, opts: { typing: boolean; now?: Date } = { typing: true }): ParsedQuery {
  const now = opts.now ?? new Date();
  const q: ParsedQuery = { terms: [], phrases: [], exclude: [], filters: {} };
  // Tokens: quoted phrases, key:value, -word, #tag, word
  const re = /"([^"]*)"?|(\S+)/g;
  const raw: string[] = [];
  for (const m of input.matchAll(re)) {
    if (m[1] !== undefined) { const p = normalise(m[1]).trim(); if (p) q.phrases.push(p); continue; }
    const tok = m[2]!;
    if (tok.startsWith("#") && tok.length > 1) { (q.filters.tag ??= []).push(normalise(tok.slice(1))); continue; }
    const kv = /^([a-z]+):(.+)$/i.exec(tok);
    if (kv && FILTER_KEYS.has(kv[1].toLowerCase())) { (q.filters[kv[1].toLowerCase()] ??= []).push(normalise(kv[2])); continue; }
    if (kv && kv[1].toLowerCase() === "before") { q.before = parseDate(kv[2], now); continue; }
    if (kv && kv[1].toLowerCase() === "after") { q.after = parseDate(kv[2], now); continue; }
    if (tok.startsWith("-") && tok.length > 1) { q.exclude.push(normalise(tok.slice(1))); continue; }
    raw.push(normalise(tok));
  }
  const words = raw.flatMap(w => w.split(/[^\p{L}\p{N}]+/u)).filter(Boolean);
  const endsWithSpace = /\s$/.test(input);
  if (opts.typing && !endsWithSpace && words.length > 0 && !/"$/.test(input)) q.prefix = words.pop();
  q.terms = words;
  return q;
}

/** Build a safe FTS5 MATCH expression: every token quoted, so user text can never be FTS syntax. */
export function toFts5(q: ParsedQuery): string | null {
  const quote = (s: string) => `"${s.replaceAll('"', '""')}"`;
  const parts = [
    ...q.terms.map(quote),
    ...q.phrases.map(quote),
    ...(q.prefix ? [`${quote(q.prefix)}*`] : []),
  ];
  if (parts.length === 0) return null;
  let expr = parts.join(" AND ");
  for (const ex of q.exclude) expr += ` NOT ${quote(ex)}`;
  return expr;
}
```

Unit-test the parser with a table of inputs → expected structures; it is pure and cheap to test ([[Test Runners per Language Compared]]).

## Ranking

### One explicit scoring function

```text
score = textScore                       // BM25 from the engine, already field-weighted
      × kindBoost[kind]                 // e.g. commands 1.5, notes 1.0, archived 0.3
      × (1 + 0.5 × recency)             // recency = exp(-ageDays / 30)
      × (1 + 0.3 × log1p(openCount))    // frecency-style usage
      × (pinned ? 1.5 : 1)
      × (exactTitleMatch ? 2 : 1)
```

- **Get text score from the engine**, then re-rank only the top ~200 candidates in code. Re-ranking the whole corpus per keystroke is the classic slow path.
- **Field weights**: title ≫ tags > body. FTS5 `bm25(table, 10.0, 5.0, 1.0)` takes per-column weights; MiniSearch has `boost: { title: 3, tags: 2 }`.
- **Frecency** (frequency + recency), as used by browser address bars and launchers, is the single biggest quality win for "things I open a lot".
- **Exact and prefix title matches** should beat body matches; users type the start of titles.
- **Determinism**: break ties by `updatedAt desc, id` so results do not shuffle between keystrokes.

### Relevance tests ("golden queries")

Keep 20–50 real queries with the expected top result:

```json
[
  { "query": "pass", "expect_top": "note:packing-list-passport" },
  { "query": "inv q4", "expect_top_any": ["file:invoice-2026-q4.pdf"] },
  { "query": "dark", "expect_top": "command:toggle-dark-mode" }
]
```

Run them in CI against a fixture corpus. When ranking changes, the diff shows what moved. This is how you stop "fixing one query broke five others".

## Code: C# SQLite FTS5 index with an outbox queue (.NET 10, Microsoft.Data.Sqlite)

Not run — check before use. External-content FTS5 table over a `notes` table, a queue table written in the same transaction as note changes, and a background indexer.

```sql
-- Not run — check before use. Schema (migration v7 in the app's migration chain).
CREATE TABLE notes (
  rowid      INTEGER PRIMARY KEY,
  id         TEXT NOT NULL UNIQUE,
  owner_id   TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  tags       TEXT NOT NULL DEFAULT '',   -- space-separated, normalised
  updated_at TEXT NOT NULL,
  open_count INTEGER NOT NULL DEFAULT 0,
  pinned     INTEGER NOT NULL DEFAULT 0,
  deleted    INTEGER NOT NULL DEFAULT 0
);

-- External content: FTS stores only the index; text is read from notes via rowid.
CREATE VIRTUAL TABLE notes_fts USING fts5(
  title, body, tags,
  content='notes', content_rowid='rowid',
  tokenize='unicode61 remove_diacritics 2',
  prefix='2 3'
);

CREATE TABLE index_queue (
  seq    INTEGER PRIMARY KEY AUTOINCREMENT,
  rowid  INTEGER NOT NULL,
  op     TEXT NOT NULL CHECK (op IN ('upsert','delete')),
  -- old values are needed to delete from an external-content FTS table
  old_title TEXT, old_body TEXT, old_tags TEXT
);
```

```csharp
// Not run — check before use. .NET 10, Microsoft.Data.Sqlite 10.x.
using Microsoft.Data.Sqlite;
using System.Threading.Channels;

public sealed class NoteWriter(SqliteConnection db, Channel<bool> indexSignal)
{
    public void Save(string id, string ownerId, string title, string body, string tags)
    {
        using var tx = db.BeginTransaction();
        // Capture old values for the FTS delete command before overwriting.
        var old = db.CreateCommand();
        old.Transaction = tx;
        old.CommandText = "SELECT rowid, title, body, tags FROM notes WHERE id = $id";
        old.Parameters.AddWithValue("$id", id);
        long? rowid = null; string? ot = null, ob = null, otg = null;
        using (var r = old.ExecuteReader())
            if (r.Read()) { rowid = r.GetInt64(0); ot = r.GetString(1); ob = r.GetString(2); otg = r.GetString(3); }

        var up = db.CreateCommand();
        up.Transaction = tx;
        up.CommandText = """
            INSERT INTO notes (id, owner_id, title, body, tags, updated_at)
            VALUES ($id, $owner, $title, $body, $tags, $now)
            ON CONFLICT(id) DO UPDATE SET title=excluded.title, body=excluded.body,
              tags=excluded.tags, updated_at=excluded.updated_at
            RETURNING rowid
            """;
        up.Parameters.AddWithValue("$id", id);
        up.Parameters.AddWithValue("$owner", ownerId);
        up.Parameters.AddWithValue("$title", title);
        up.Parameters.AddWithValue("$body", body);
        up.Parameters.AddWithValue("$tags", tags);
        up.Parameters.AddWithValue("$now", DateTimeOffset.UtcNow.ToString("O"));
        var newRowid = (long)up.ExecuteScalar()!;

        var q = db.CreateCommand();
        q.Transaction = tx;
        q.CommandText = """
            INSERT INTO index_queue (rowid, op, old_title, old_body, old_tags)
            VALUES ($rowid, 'upsert', $ot, $ob, $otg)
            """;
        q.Parameters.AddWithValue("$rowid", newRowid);
        q.Parameters.AddWithValue("$ot", (object?)ot ?? DBNull.Value);
        q.Parameters.AddWithValue("$ob", (object?)ob ?? DBNull.Value);
        q.Parameters.AddWithValue("$otg", (object?)otg ?? DBNull.Value);
        q.ExecuteNonQuery();
        tx.Commit();

        indexSignal.Writer.TryWrite(true); // wake the indexer; losing this signal is harmless
    }
}

public sealed class SearchIndexer(string connectionString, Channel<bool> signal, ILogger<SearchIndexer> log)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        await using var db = new SqliteConnection(connectionString);
        await db.OpenAsync(ct);
        while (!ct.IsCancellationRequested)
        {
            var drained = DrainBatch(db, max: 500);
            if (drained == 0)
            {
                // Wait for a signal or 5 s (catches signals lost across restarts).
                using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
                timeout.CancelAfter(TimeSpan.FromSeconds(5));
                try { await signal.Reader.ReadAsync(timeout.Token); } catch (OperationCanceledException) when (!ct.IsCancellationRequested) { }
                await Task.Delay(300, ct); // debounce bursts of saves
            }
        }
    }

    private int DrainBatch(SqliteConnection db, int max)
    {
        using var tx = db.BeginTransaction();
        var sel = db.CreateCommand();
        sel.Transaction = tx;
        sel.CommandText = "SELECT seq, rowid, op, old_title, old_body, old_tags FROM index_queue ORDER BY seq LIMIT $max";
        sel.Parameters.AddWithValue("$max", max);
        var items = new List<(long seq, long rowid, string op, string? t, string? b, string? g)>();
        using (var r = sel.ExecuteReader())
            while (r.Read())
                items.Add((r.GetInt64(0), r.GetInt64(1), r.GetString(2),
                           r.IsDBNull(3) ? null : r.GetString(3), r.IsDBNull(4) ? null : r.GetString(4), r.IsDBNull(5) ? null : r.GetString(5)));
        if (items.Count == 0) return 0;

        foreach (var it in items)
        {
            if (it.t is not null) // remove old version: external-content delete needs the OLD values
                Exec(db, tx, "INSERT INTO notes_fts(notes_fts, rowid, title, body, tags) VALUES ('delete', $r, $t, $b, $g)",
                     ("$r", it.rowid), ("$t", it.t), ("$b", it.b!), ("$g", it.g!));
            if (it.op == "upsert")
                Exec(db, tx, """
                    INSERT INTO notes_fts(rowid, title, body, tags)
                    SELECT rowid, title, body, tags FROM notes WHERE rowid = $r AND deleted = 0
                    """, ("$r", it.rowid));
        }
        Exec(db, tx, "DELETE FROM index_queue WHERE seq <= $s", ("$s", items[^1].seq));
        tx.Commit();
        log.LogDebug("Indexed {Count} queued changes", items.Count);
        return items.Count;
    }

    private static void Exec(SqliteConnection db, SqliteTransaction tx, string sql, params (string, object)[] ps)
    {
        using var c = db.CreateCommand();
        c.Transaction = tx; c.CommandText = sql;
        foreach (var (k, v) in ps) c.Parameters.AddWithValue(k, v);
        c.ExecuteNonQuery();
    }
}
```

The search query: text score from FTS5, permission filter and signals in the same SQL, re-rank top 200 in SQL.

```sql
-- Not run — check before use. $match is built by a parser like toFts5() above, never raw user text.
WITH hits AS (
  SELECT n.id, n.title, n.updated_at, n.open_count, n.pinned,
         bm25(notes_fts, 10.0, 1.0, 5.0) AS bm      -- lower is better in FTS5
  FROM notes_fts
  JOIN notes n ON n.rowid = notes_fts.rowid
  WHERE notes_fts MATCH $match
    AND n.owner_id = $owner AND n.deleted = 0
  ORDER BY bm
  LIMIT 200
)
SELECT id, title,
       highlight(notes_fts, 0, '[', ']') AS title_hl  -- needs the FTS table in scope; see note below
FROM hits
ORDER BY (-bm)
         * (1 + 0.5 * exp(-(julianday('now') - julianday(updated_at)) / 30.0))
         * (1 + 0.3 * ln(1 + open_count))
         * (CASE pinned WHEN 1 THEN 1.5 ELSE 1 END) DESC,
         updated_at DESC, id
LIMIT 50;
```

> [!note] `highlight()` and `snippet()` only work in a query that selects directly from the FTS table. Compute highlights in the inner query (`hits`) or highlight in app code from the parsed terms. `exp`/`ln` need SQLite built with math functions (default since 3.35 when compiled with `SQLITE_ENABLE_MATH_FUNCTIONS`; **check your bundled build**) — otherwise compute the multiplier in C#.

## Code: TypeScript, MiniSearch index persisted in a browser extension

Not run — check before use. Bookmarks/reading-list extension: index lives in the service worker, persisted to IndexedDB, updated from `chrome.bookmarks` events, queried from the popup via messaging.

```ts
// Not run — check before use. MV3 service worker, minisearch 7.x, idb-keyval 6.x.
import MiniSearch, { type SearchResult } from "minisearch";
import { get, set } from "idb-keyval";

const INDEX_KEY = "search-index-v3";       // bump when fields/tokenizer change => rebuild
interface Doc { id: string; title: string; url: string; host: string; folder: string; addedAt: number; visits: number }

const options = {
  fields: ["title", "host", "folder"],
  storeFields: ["title", "url", "addedAt", "visits"],
  searchOptions: { boost: { title: 3, host: 2 }, prefix: true, fuzzy: 0.2, combineWith: "AND" as const },
  processTerm: (t: string) => t.normalize("NFKD").replace(/\p{M}+/gu, "").toLowerCase(),
};

let index: MiniSearch<Doc> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

async function load(): Promise<MiniSearch<Doc>> {
  if (index) return index;
  const saved = await get<string>(INDEX_KEY);
  index = saved ? MiniSearch.loadJSON<Doc>(saved, options) : await rebuild();
  return index;
}

async function rebuild(): Promise<MiniSearch<Doc>> {
  const fresh = new MiniSearch<Doc>(options);
  const tree = await chrome.bookmarks.getTree();
  const docs: Doc[] = [];
  const walk = (nodes: chrome.bookmarks.BookmarkTreeNode[], folder: string) => {
    for (const n of nodes) {
      if (n.url) docs.push({ id: n.id, title: n.title, url: n.url, host: new URL(n.url).host, folder, addedAt: n.dateAdded ?? 0, visits: 0 });
      if (n.children) walk(n.children, n.title || folder);
    }
  };
  walk(tree, "");
  await fresh.addAllAsync(docs, { chunkSize: 500 }); // yields between chunks
  index = fresh;
  scheduleSave();
  return fresh;
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (index) void set(INDEX_KEY, JSON.stringify(index)); }, 2000);
}

// Freshness: react to changes, coalesced by the debounced save.
chrome.bookmarks.onCreated.addListener(async (id, n) => {
  if (!n.url) return;
  const ix = await load();
  ix.add({ id, title: n.title, url: n.url, host: new URL(n.url).host, folder: "", addedAt: n.dateAdded ?? Date.now(), visits: 0 });
  scheduleSave();
});
chrome.bookmarks.onRemoved.addListener(async (id) => {
  const ix = await load();
  if (ix.has(id)) ix.discard(id);   // discard is cheap; vacuum happens automatically
  scheduleSave();
});
chrome.bookmarks.onChanged.addListener(async (id, change) => {
  const ix = await load();
  if (!ix.has(id)) return;
  const old = ix.getStoredFields(id) as Partial<Doc>;
  ix.replace({ id, title: change.title, url: change.url ?? old.url!, host: new URL(change.url ?? old.url!).host,
               folder: "", addedAt: old.addedAt ?? 0, visits: old.visits ?? 0 });
  scheduleSave();
});

export async function search(query: string): Promise<Array<SearchResult & Partial<Doc>>> {
  const ix = await load();
  if (!query.trim()) return [];
  const now = Date.now();
  return ix.search(query)
    .slice(0, 200)
    .map(r => {
      const ageDays = (now - (r.addedAt as number)) / 86_400_000;
      const boosted = r.score * (1 + 0.3 * Math.exp(-ageDays / 60)) * (1 + 0.3 * Math.log1p((r.visits as number) ?? 0));
      return { ...r, score: boosted };
    })
    .sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)))
    .slice(0, 30);
}
```

MV3 service workers stop when idle, so the in-memory `index` disappears; `load()` restores it from IndexedDB on demand. Keep the persisted index small (store only fields needed to render results). See [[Browser Extensions Build Guide]].

## Code: Python FTS5 for a CLI over local files

Not run — check before use. A `notes search` CLI that indexes Markdown files incrementally using file mtimes as the high-water mark.

```python
# Not run — check before use. Python 3.14, stdlib sqlite3.
from __future__ import annotations
import sqlite3, sys, unicodedata
from pathlib import Path

SCHEMA_VERSION = 2

def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    return "".join(c for c in s if not unicodedata.combining(c)).casefold()

def open_index(db_path: Path) -> sqlite3.Connection:
    db = sqlite3.connect(db_path)
    db.execute("create table if not exists meta(key text primary key, value text)")
    v = db.execute("select value from meta where key='schema'").fetchone()
    if not v or int(v[0]) != SCHEMA_VERSION:
        db.executescript("""
          drop table if exists docs; drop table if exists docs_fts;
          create table docs(path text primary key, mtime real not null);
          create virtual table docs_fts using fts5(path unindexed, title, body,
             tokenize='unicode61 remove_diacritics 2', prefix='2 3');
        """)
        db.execute("insert or replace into meta values('schema', ?)", (str(SCHEMA_VERSION),))
        db.commit()
    return db

def sync(db: sqlite3.Connection, root: Path) -> tuple[int, int]:
    known = dict(db.execute("select path, mtime from docs"))
    seen: set[str] = set(); changed = 0
    with db:  # one transaction for the whole sync
        for p in root.rglob("*.md"):
            key = str(p.relative_to(root)); seen.add(key)
            mtime = p.stat().st_mtime
            if known.get(key) == mtime:
                continue
            text = p.read_text(encoding="utf-8", errors="replace")
            title = text.splitlines()[0].lstrip("# ").strip() if text else p.stem
            db.execute("delete from docs_fts where path = ?", (key,))
            db.execute("insert into docs_fts(path, title, body) values (?,?,?)", (key, title, text))
            db.execute("insert or replace into docs(path, mtime) values (?,?)", (key, mtime))
            changed += 1
        removed = [k for k in known if k not in seen]
        for k in removed:
            db.execute("delete from docs_fts where path = ?", (k,))
            db.execute("delete from docs where path = ?", (k,))
    return changed, len(removed)

def to_match(query: str) -> str | None:
    words = [w for w in norm(query).replace('"', " ").split() if w]
    if not words:
        return None
    *full, last = words
    return " AND ".join([*(f'"{w}"' for w in full), f'"{last}"*'])

def search(db: sqlite3.Connection, query: str, limit: int = 20):
    m = to_match(query)
    if m is None:
        return []
    return db.execute(
        """select path, snippet(docs_fts, 2, '[', ']', '…', 12), bm25(docs_fts, 0.0, 8.0, 1.0) as s
           from docs_fts where docs_fts match ? order by s limit ?""", (m, limit)).fetchall()

if __name__ == "__main__":
    root = Path(sys.argv[1]); q = " ".join(sys.argv[2:])
    db = open_index(root / ".search.sqlite")
    c, r = sync(db, root)
    for path, snip, score in search(db, q):
        print(f"{path}\n    {snip}")
```

Here the FTS table stores its own content (not external content), which is simpler and fine for a CLI. FTS5 `delete from ... where path = ?` on an `unindexed` column scans; for very large corpora, keep a rowid mapping instead.

## Code: Luau, item codex search on a Roblox client

Not run — check before use. Static item definitions are small; precompute tokens once and prefix-match. UI-only: the server never trusts client search results.

```lua
--!strict
-- Not run — check before use. ModuleScript in ReplicatedStorage. ItemDefs is a table of { id, name, rarity, tags }.
local ItemDefs = require(script.Parent.ItemDefs)

type Entry = { id: string, name: string, tokens: { string }, rarity: number }
local entries: { Entry } = {}

local function normalise(s: string): string
	return string.lower((string.gsub(s, "[^%w%s]", " ")))
end

for _, def in ItemDefs do
	local tokens = {}
	for word in string.gmatch(normalise(def.name .. " " .. table.concat(def.tags, " ")), "%S+") do
		table.insert(tokens, word)
	end
	table.insert(entries, { id = def.id, name = def.name, tokens = tokens, rarity = def.rarity })
end

local function score(e: Entry, words: { string }): number
	local total = 0
	for i, w in words do
		local best = 0
		for j, t in e.tokens do
			if t == w then
				best = math.max(best, j == 1 and 4 or 3)       -- exact word; first word of the name counts more
			elseif string.sub(t, 1, #w) == w and i == #words then
				best = math.max(best, j == 1 and 2.5 or 1.5)   -- prefix only for the last typed word
			end
		end
		if best == 0 then return 0 end                         -- AND semantics
		total += best
	end
	return total + e.rarity * 0.01                             -- tiny tie-breaker
end

local Search = {}

function Search.query(text: string, limit: number?): { Entry }
	local words = {}
	for w in string.gmatch(normalise(text), "%S+") do table.insert(words, w) end
	if #words == 0 then return {} end
	local hits: { { e: Entry, s: number } } = {}
	for _, e in entries do
		local s = score(e, words)
		if s > 0 then table.insert(hits, { e = e, s = s }) end
	end
	table.sort(hits, function(a, b)
		if a.s ~= b.s then return a.s > b.s end
		return a.e.name < b.e.name
	end)
	local out = {}
	for i = 1, math.min(limit or 30, #hits) do out[i] = hits[i].e end
	return out
end

return Search
```

Debounce the TextBox's `GetPropertyChangedSignal("Text")` by ~150 ms on low-end phones. See [[Game Menus Inventory Shop and Onboarding]] for the surrounding menu.

## Performance budget

| Operation | Target | How |
|---|---|---|
| Keystroke → results painted | < 50 ms (p95) | Index query < 15 ms, re-rank top 200, virtualised list |
| Index one changed doc | < 5 ms amortised | Batched transactions |
| Cold start to first search | < 300 ms | Lazy-load index; for JS indexes, load serialised JSON off the critical path |
| Full rebuild 100k docs | Background, cancellable, with progress | Chunked, yield between chunks |

Cancel stale queries: when the user types the next character, abort the previous query (`AbortController`, `CancellationToken`) and ignore late results by tagging each request with a sequence number. See [[Concurrency Models - .NET, TypeScript, Python and Luau]] (search-as-you-type).

## What great looks like

- [ ] The index is a rebuildable read model with a schema version, a high-water mark and a "Rebuild search index" command.
- [ ] Every write path that changes searchable data enqueues an index update in the same transaction (or the reconcile catches it on startup).
- [ ] User text never reaches the engine's query syntax unescaped; a pure parser is unit-tested.
- [ ] Ranking is one documented function with field boosts and usage/recency signals, guarded by golden-query tests.
- [ ] Permission and deletion filters are in the query, not post-filters; locked or deleted items vanish immediately.
- [ ] Search runs off the UI thread with cancellation of stale queries; p95 keystroke-to-paint is measured.
- [ ] Empty query shows recents/pinned; no-results suggests removing filters ([[Search UX - Search Boxes, Results and Filters]]).
- [ ] Normalisation (case, diacritics, Unicode form) is identical on index and query paths.

## Worked example

### Clipboard history tool: from `LIKE '%x%'` to FTS5 with frecency

**Before.** A tray clipboard manager stored 60,000 clips in SQLite and searched with `WHERE text LIKE '%' || $q || '%' ORDER BY created_at DESC` on the UI thread. Each keystroke took 180–400 ms; typing "pass" matched "compass" and "passport" equally; deleted clips stayed visible until restart because a cached list was filtered.

**After.**

- A `clips_fts` external-content FTS5 table over `text` and `source_app`, with `prefix='2 3'` and `remove_diacritics 2`.
- An `index_queue` written in the same transaction as each new clip; the indexer drains it every 500 ms. "Clear history" and "delete clip" remove FTS rows in the same transaction (privacy).
- Clips marked sensitive by the source app (password managers set clipboard exclusion formats) are **never stored or indexed**. See [[Secure Clipboard and Auto-Clear]] and [[Clipboard Managers Build Guide]].
- Ranking: `bm25` × recency (half-life 2 days, clips are ephemeral) × `log1p(paste_count)` × pinned.
- Query runs on a background task with a sequence number; results render in a virtualised list.
- Golden queries from real usage ("pass" → the last copied passport number note, "ssh" → the SSH config snippet) run in CI.

**Result.** p95 keystroke-to-paint dropped to about 25 ms on a mid-range laptop (illustrative, not a published benchmark); "frequently pasted" snippets float to the top.

### Discord bot: `/item` autocomplete for a game wiki bot

**Before.** Autocomplete loaded all 4,000 items from Postgres on every keystroke and filtered with `includes()`; it often missed the response deadline and returned items in alphabetical order.

**After.**

- On startup and on an admin `/reload-items` command, the bot loads items into memory and builds a prefix-token map (`token → item IDs`) plus an fzf-style scorer for typos.
- Autocomplete handler: parse, score top candidates, return 25 choices within a few milliseconds; never touch the DB in the handler.
- Per-guild usage counts (from `/item` invocations) feed a frecency boost so each community's popular items surface first.
- The full `/item` command does the authoritative DB lookup by ID.

See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bots Build Guide]].

### Also applies to: a mobile notes app

Expo or Flutter apps on SQLite (expo-sqlite, sqflite/drift) get FTS5 the same way; check the platform's bundled SQLite build includes FTS5 (Android's system SQLite historically did; **verify** per library, or ship your own SQLite). Index on a background isolate/worker for large imports.

## Telling an AI agent

```markdown
## Search rules
- Search uses a separate index (FTS5 / MiniSearch) fed by an index queue; never LIKE '%q%' scans on the UI thread.
- Build engine queries from a parsed structure; quote every user token. Never pass raw text to MATCH.
- Same normalisation (NFKD, strip marks, casefold) on index and query.
- Filter by owner/visibility/deleted inside the query. Remove deleted or locked items from the index in the same transaction.
- Ranking lives in one function: engine score × field boosts × recency × usage × pinned. Update golden-query tests when it changes.
- Cancel stale queries; tag requests with a sequence number and drop late results.
- Do not index secret fields (passwords, TOTP seeds, private keys).
```

### Common AI mistakes

| Mistake | Why it hurts | Fix |
|---|---|---|
| `LIKE '%term%'` on every keystroke | Full scans; no ranking; matches inside words | FTS5 / in-memory index |
| Passing user input straight into `MATCH` | `"`, `-`, `:` and `NEAR` throw syntax errors or change meaning | Parse and quote tokens |
| Post-filtering permissions after `LIMIT 10` | Missing results; leaks counts | Filter in the query |
| Rebuilding the whole index on every change | CPU spikes, battery drain | Incremental queue + batching |
| Forgetting deletes in external-content FTS5 tables | Ghost results, "database disk image is malformed"-style FTS errors on mismatch | Issue the `'delete'` command with the old values, or use triggers |
| Prefix on every token | Result explosion, slow | Prefix only the last token while typing |
| Ranking only by text score | Old junk outranks what the user opens daily | Add recency/frecency/pinned |
| Indexing passwords or tokens in a secrets app | Search index becomes a plaintext copy | Index non-secret fields only, inside the encrypted store |
| Searching on the UI thread | Typing lag | Background task + cancellation |
| Different lowercasing on index vs query (`ToLower` vs `ToLowerInvariant`, Turkish i) | Missed matches | One `normalise` function, invariant culture |

## FAQ

**FTS5 or a JS index in an Electron/Tauri app?**
If data already lives in SQLite in the main/backend process, use FTS5 there and expose a `search(query)` IPC verb. Use a JS index only when the data lives in the renderer (IndexedDB) or is small.

**How do I get typo tolerance in FTS5?**
Options: a second FTS5 table with `tokenize='trigram'` (substring and fuzzy-ish matching, larger index), a spelling-suggestion step using the FTS5 `vocab` table and edit distance, or fall back to a fuzzy scorer over titles only. MiniSearch/FlexSearch offer fuzzy matching built in.

**Should I add vector/semantic search?**
Only after keyword search is good. Hybrid (keyword + vector, merged with reciprocal rank fusion) beats either alone for "find the note about…" queries. Costs: embedding model, storage, re-embedding on model change. See [[RAG - Embeddings, Chunking and Vector Stores]].

**How do I search encrypted data?**
Decrypt into an index that is itself inside the encrypted container (for example SQLCipher with FTS5) and only while unlocked. Do not store a plaintext index next to an encrypted database.

**What about CJK and languages without spaces?**
`unicode61` tokenises CJK poorly. Use `trigram`, an ICU tokenizer build, or an engine with language analyzers (Lucene.NET, Orama with a tokenizer plugin). Test with real user text.

**How do I show "why" a result matched?**
Use `highlight()`/`snippet()` in FTS5, `match` info in MiniSearch results, or highlight parsed terms in the UI. Users trust search more when they see the match.

## Pitfalls

- **Index and source drift after crashes.** Without a queue or reconcile, a crash between "save note" and "update index" leaves stale results forever. Queue in the same transaction.
- **External-content FTS5 delete with wrong old values** corrupts the index for that row. Prefer triggers or the queue-with-old-values approach above; run `INSERT INTO t(t) VALUES('integrity-check')` in tests.
- **Huge bodies.** Indexing 50 MB logs or base64 images bloats the index. Cap body length, skip binary.
- **Rebuild on the UI thread at startup.** Show the app first; rebuild in the background; answer from the old index or a "search is updating" state.
- **Locale-sensitive comparisons.** Turkish dotless i, German ß. Use invariant normalisation and test.
- **MV3 service worker restarts** lose in-memory indexes; persist and lazy-load.
- **Ranking changes without tests** silently break muscle memory. Golden queries.

## Checklist

- [ ] Search document type defined; mapper unit-tested
- [ ] Index queue in the write transaction; deletes handled
- [ ] Schema version + rebuild command + background rebuild
- [ ] Query parser with escaping; tests
- [ ] Ranking function + golden queries in CI
- [ ] Permission/deleted filters in query
- [ ] Stale-query cancellation; p95 latency measured
- [ ] Secrets excluded from the index

## Quick reference

| Need | SQLite FTS5 | MiniSearch | Lucene.NET |
|---|---|---|---|
| Create | `CREATE VIRTUAL TABLE t USING fts5(cols, tokenize=..., prefix=...)` | `new MiniSearch({ fields, storeFields })` | `IndexWriter` + `Analyzer` |
| Add/update | `INSERT` / `'delete'` + `INSERT` | `add`, `replace` | `UpdateDocument(term, doc)` |
| Delete | `DELETE` or `'delete'` command (external content) | `discard` / `remove` | `DeleteDocuments(term)` |
| Query | `WHERE t MATCH '"a" AND "b"*'` | `search(q, { prefix, fuzzy, boost })` | `QueryParser` / `BooleanQuery` |
| Score | `bm25(t, w1, w2, ...)` (lower = better) | `result.score` | `ScoreDoc.Score` |
| Snippets | `snippet()`, `highlight()` | `match` terms | `Highlighter` |
| Persist | It is the DB | `JSON.stringify(index)` / `loadJSON` | Directory on disk |
| Maintenance | `INSERT INTO t(t) VALUES('optimize')` | `vacuum()` (auto) | `ForceMerge` (rarely) |

## Unverified / changes fast

- MiniSearch 7.x, FlexSearch 0.8 (persistent indexes), Orama 3.x versions from secondary sources (2026-12-01 search); check npm.
- Lucene.NET 4.8 release status (long-running beta/RC) from memory.
- SQLite math functions availability in bundled builds; FTS5 availability on each mobile SQLite library.
- Discord autocomplete response deadline (3 s) and 25-choice limit from memory.
- Clipboard example latency numbers are illustrative.
- MiniSearch API names (`addAllAsync`, `discard`, `replace`, `loadJSON`) from memory of v6/v7 docs.

## Real-world references

- [[Algorithms for App Developers - Search, Text and Diff]]: fzf scoring, BM25, tries.
- [[Search and Analytics at Scale]]: Postgres FTS, Meilisearch, Typesense for server search.
- [[Search UX - Search Boxes, Results and Filters]]: the UI side.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]]: how editors and password managers structure local search.
- SQLite FTS5 documentation: https://www.sqlite.org/fts5.html
- MiniSearch: https://github.com/lucaong/minisearch
- FlexSearch: https://github.com/nextapps-de/flexsearch
- Tantivy: https://github.com/quickwit-oss/tantivy

## Sources

- https://www.sqlite.org/fts5.html: external content tables, `bm25()` column weights, `prefix=`, `trigram` tokenizer, `'delete'` command, from memory (not re-fetched 2026-12-01).
- https://www.pkgpulse.com/guides/fusejs-vs-flexsearch-vs-orama-client-side-search-2026: client-side engine comparison, checked 2026-12-01 (secondary).
- https://npmjs.com/package/flexsearch: v0.8 persistent indexes, checked via search 2026-12-01.
- https://raw.githubusercontent.com/lucaong/minisearch/HEAD/README.md: MiniSearch features (prefix, fuzzy, BM25-style scoring), checked via search 2026-12-01.

## Related

- [[Caching Architecture for Desktop Apps]]: the index is a cache-like read model
- [[Event-Driven Design Inside an App]]: outbox feeding the index queue
- [[Local Data Migration and Versioned Formats]]: index schema versions and rebuilds
- [[Authorization Architecture - Roles, Permissions and Policies]]: query-level filtering
- [[Concurrency Models - .NET, TypeScript, Python and Luau]]: cancellation of stale queries
- [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] · [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]] (command palettes)
- [[Software Architecture MOC]]
