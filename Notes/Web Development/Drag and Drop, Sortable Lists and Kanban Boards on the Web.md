---
created: 2026-12-01
updated: 2026-12-01
tags: [web-development, drag-and-drop, sortable, kanban, react, accessibility, dnd-kit, pragmatic-drag-and-drop]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Build drag-and-drop that works for mouse, touch, keyboard and screen readers: library picker (dnd-kit new API, Pragmatic drag and drop, SortableJS, native HTML DnD), sortable lists, multi-column Kanban, file drop zones, fractional-index ordering in Postgres, optimistic moves with server reconciliation, auto-scroll, WCAG 2.2 dragging alternatives, and tests — with copy-paste React, vanilla and server code."
use-when: ["adding reorderable lists, Kanban boards or drag-to-sort to a web app", "choosing between dnd-kit, Pragmatic drag and drop, SortableJS and native HTML drag and drop", "storing a user-defined order in a database without renumbering every row", "making drag and drop pass WCAG 2.2 (2.5.7 Dragging Movements) and work on touch", "building a file drop zone or dragging items between lists"]
stack: [react, typescript, dnd-kit, pragmatic-drag-and-drop, sortablejs, postgres, nextjs, svelte]
level: intermediate
verified: 2026-12-01
---

# Drag and Drop, Sortable Lists and Kanban Boards on the Web

> [!summary] TL;DR
> - **Pick by job:** React app with sortable lists/Kanban → **dnd-kit new API** (`@dnd-kit/react` 0.5.x, framework adapters for React/Vue/Svelte/Solid/vanilla). Huge boards, cross-window or "Trello-scale" → **Pragmatic drag and drop** (`@atlaskit/pragmatic-drag-and-drop` 4.x, built on native DnD, tiny core). Quick vanilla/HTMX list → **SortableJS** 1.15. Files from the desktop → **native HTML drag and drop** (no library). Legacy `@dnd-kit/core` 6.3.1 still works but has not had a release since 2024-12.
> - **Store order with fractional keys** (`position text`, "a0" < "a0V" < "a1") so a move updates **one row**, not the whole list. Rebalance rarely, in a job.
> - **Move optimistically, confirm on the server, roll back on failure.** Send `{id, beforeId, afterId, columnId, expectedVersion}` — never "the whole new array".
> - **WCAG 2.2 SC 2.5.7 (AA)**: every drag needs a **single-pointer alternative** (a "Move to…" menu or up/down buttons). Keyboard drag + live announcements are the minimum, not the whole answer.
> - Touch: use a **drag handle** or a short **press delay** so scrolling still works; set `touch-action: none` only on the handle.
> - Test with Playwright using real pointer moves (`mouse.down` → several `mouse.move` steps → `mouse.up`) and with the keyboard path.

## Use this note when
- A list, board, playlist, form builder, dashboard grid, file tree or inventory needs reordering or moving between containers.
- Choosing a drag-and-drop library for React, Svelte, Vue or plain JS.
- Persisting a user-chosen order on the server and keeping it correct with several tabs or teammates.
- Wrong note? Tables with sortable *columns* (click to sort, not drag): [[Data Tables, Filters and Dashboards in React]]. File upload pipeline after the drop: [[Forms and Validation with React Hook Form and Zod]] (presigned uploads) and [[File Storage and CDNs]]. Realtime sync of boards between users: [[Data Fetching and State on the Web]] and [[API Styles and Realtime]]. Component behaviour specs for lists and trees: [[UI Component Behaviour Specs - Navigation, Overlays and Data]]. Drag in a native desktop app: [[Desktop App Engineering MOC]].

## The four ways to do drag and drop

| Approach | How it works | Good at | Weak at |
|---|---|---|---|
| **Native HTML DnD** (`draggable="true"`, `dragstart`, `dragover`, `drop`, `DataTransfer`) | Browser's built-in drag, with OS drag image | Files from the desktop, dragging between windows/tabs/apps, links and text | Styling the drag preview, touch on phones is inconsistent, no keyboard support, `dragover` must `preventDefault()` on every event |
| **Pointer-events libraries** (dnd-kit, SortableJS in fallback mode) | Listen to `pointerdown/move/up`, move a DOM node or overlay with transforms | Smooth animated sortables, touch, keyboard sensors, custom previews | Cannot receive files from the OS; cannot drag between browser windows |
| **Native-DnD libraries** (Pragmatic drag and drop) | Wrap native DnD with a clean API and add-ons | Very large lists, cross-iframe/window, files + elements in one system, small bundle | You build the visuals (drop indicators, animations) yourself; previews limited by native drag image rules |
| **Hand-rolled pointer code** | Your own `pointermove` + `elementFromPoint` | One-off sliders, canvas editors, game inventories in `<canvas>` | Everything else: auto-scroll, keyboard, collisions, screen readers |

## Library picker (checked 2026-12-01)

| Library | Version (npm, 2026-12-01) | Frameworks | Size feel | Pick when |
|---|---|---|---|---|
| **dnd-kit (new)** `@dnd-kit/react`, `@dnd-kit/dom`, `@dnd-kit/helpers` | 0.5.3 (React peer `^18 \|\| ^19`) | React, Vue, Svelte, Solid, vanilla | Medium | Default for React apps: sortable lists, multiple containers, keyboard sensor, overlays, plugins. Pre-1.0: pin exact versions, keep all `@dnd-kit/*` on the same minor |
| **dnd-kit (legacy)** `@dnd-kit/core` + `@dnd-kit/sortable` | 6.3.1 (last publish 2024-12-05) | React | Medium | Existing code; huge number of tutorials. New code should start on the new API |
| **Pragmatic drag and drop** `@atlaskit/pragmatic-drag-and-drop` (+ `-hitbox`, `-auto-scroll`, `-react-drop-indicator`) | 4.0.0 core, hitbox 3.0.0, drop indicator 4.3.0 | Any (framework-agnostic) | Small core (a few kB) | Trello/Jira-style boards, thousands of cards, virtualised lists, file + element drops, cross-window drags |
| **SortableJS** `sortablejs` | 1.15.7 | Vanilla (wrappers exist for Vue, Svelte, Angular) | Small | Server-rendered pages, HTMX, Alpine, Rails/Laravel; quick reorder of a `<ul>` |
| **@hello-pangea/dnd** | community fork of react-beautiful-dnd | React | Medium | Existing react-beautiful-dnd code (original is archived) |
| **svelte-dnd-action** | — | Svelte | Small | Svelte apps wanting an action-based API (or use `@dnd-kit/svelte`) |
| **Native only** | — | Any | 0 kB | File drop zones, "drag this link to the desktop", simple reorders with up/down buttons as the main path |

Decision guide:

| If… | Then |
|---|---|
| React, a sortable list or Kanban with < ~1,000 visible items | dnd-kit new API |
| Board with thousands of cards, virtualised columns, or drags between iframes/windows | Pragmatic drag and drop + `@tanstack/react-virtual` |
| Plain HTML or HTMX page | SortableJS, `onEnd` posts the move |
| Users drop files from their desktop | Native DnD drop zone + `<input type="file">` fallback |
| Mobile-first list (phone) | dnd-kit with a drag handle, or **no drag at all**: a "Reorder" mode with up/down arrows is often better UX on phones |
| Game inventory in a `<canvas>` | Hand-rolled pointer events inside the game loop ([[Browser Games with Phaser 4 and HTML5 Canvas]]) |
| Grid dashboard with resizable widgets | `react-grid-layout` or `gridstack` (drag + resize built in); **unverified** current majors |

## UX rules that make drag feel good

| Rule | Why | How |
|---|---|---|
| **Show a grab affordance** | Users do not discover drag on their own | A handle icon (`⋮⋮`) with `cursor: grab`; `cursor: grabbing` while dragging |
| **Activation threshold** | Clicks and scrolls should not start drags | Start after 5–8 px movement (mouse) or a 150–250 ms press (touch) |
| **Clear drop indicator** | People need to know where it will land | A 2 px line between items, or the gap opening up (sortable animation) |
| **Keep the source visible** | Losing the original position is disorienting | Ghost the original at 40 % opacity, drag a copy in an overlay |
| **Auto-scroll near edges** | Long lists are otherwise impossible | Library auto-scroll, or a scroll zone 48–80 px from edges |
| **Escape cancels** | Undo the mistake mid-drag | All good libraries support Escape; test it |
| **Animate the settle** | Teleporting items look broken | 150–200 ms transform transition; honour `prefers-reduced-motion` |
| **Undo after drop** | Misdrops happen, especially on touch | Toast "Moved to Done · Undo" for 5–8 s |
| **Single-pointer alternative** | WCAG 2.2 SC 2.5.7, motor impairments, trackpads | "Move to…" menu on each item, or up/down buttons in a reorder mode |
| **Do not drag-scroll the page on touch** | Users cannot scroll the list | `touch-action: none` on the **handle only**, never on the whole card |

## Storing order: fractional indexing

Integer positions (`1, 2, 3…`) force you to renumber every item after the insert point. Fractional keys let you insert **between any two keys** by generating a new key that sorts between them.

| Strategy | Move cost | Problems | Use when |
|---|---|---|---|
| Integer `position` with renumber | O(n) rows updated | Write amplification, conflicts in multi-user boards | Lists < 50 items, single user |
| Gapped integers (1000, 2000…) | 1 row until a gap closes, then renumber | Gaps run out in hot spots | Simple, acceptable |
| Float `position` (midpoint) | 1 row | Precision runs out after ~50 repeated inserts in the same spot | Avoid |
| **Fractional string keys** (`fractional-indexing` 3.x, Figma-style) | 1 row | Keys grow with repeated inserts in one spot → occasional rebalance | **Default** |
| Linked list (`prev_id`) | 2–3 rows | Hard to query in order, cycles on bugs | Avoid in SQL |
| LexoRank (Jira) | 1 row, buckets for rebalance | More complex | Very large multi-user boards |

Not run — check before use. Postgres 16–19.

```sql
-- Cards on a board. position sorts byte-wise, so force the C collation.
create table cards (
  id          uuid primary key default gen_random_uuid(),
  board_id    uuid not null references boards(id) on delete cascade,
  column_id   uuid not null references board_columns(id) on delete cascade,
  title       text not null check (length(title) between 1 and 500),
  position    text collate "C" not null,
  version     int  not null default 1,          -- optimistic concurrency
  updated_at  timestamptz not null default now(),
  unique (column_id, position)                   -- two cards can't share a slot
);
create index cards_column_order on cards (column_id, position);
```

Not run — check before use. TypeScript, `fractional-indexing` 3.x (ESM).

```ts
// lib/order.ts
import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";

/** Key for an item placed between `before` and `after` (either may be null = start/end). */
export function keyBetween(before: string | null, after: string | null): string {
  return generateKeyBetween(before, after);
}

/** Initial keys for n items (seeding, imports, rebalance). */
export function initialKeys(n: number): string[] {
  return generateNKeysBetween(null, null, n);
}

/** Keys longer than this mean a hot spot: schedule a rebalance job for that column. */
export const REBALANCE_THRESHOLD = 48;
```

Rules:
- **The server generates keys**, from the neighbours it reads inside the transaction. The client sends `beforeId`/`afterId`, not a key. Two users dropping into the same gap then get different keys instead of a unique-violation.
- Use `collate "C"` (or `bytea`) so Postgres sorts keys byte-wise. Locale collations (`en_US.UTF-8`) sort `a`/`A` differently from JavaScript and break ordering.
- Rebalance a column (rewrite keys with `generateNKeysBetween`) in a background job when any key passes the threshold. See [[Background Jobs and Queues]].

## The move endpoint (server is the source of truth)

Not run — check before use. Hono 4 + Drizzle-style SQL via `postgres` (porsager) driver; the same shape works in Next.js Server Actions or FastAPI.

```ts
// routes/cards.ts
import { Hono } from "hono";
import { z } from "zod";
import postgres from "postgres";
import { keyBetween } from "../lib/order";

const sql = postgres(process.env.DATABASE_URL!);
export const cards = new Hono<{ Variables: { userId: string } }>();

const MoveBody = z.object({
  columnId: z.uuid(),
  beforeId: z.uuid().nullable(),   // card that will be ABOVE the moved card
  afterId: z.uuid().nullable(),    // card that will be BELOW the moved card
  expectedVersion: z.int().positive(),
});

cards.post("/cards/:id/move", async (c) => {
  const id = z.uuid().parse(c.req.param("id"));
  const body = MoveBody.parse(await c.req.json());
  const userId = c.get("userId");

  const result = await sql.begin(async (tx) => {
    // 1. Lock the card and check access (BOLA: the user must be a board member).
    const [card] = await tx`
      select c.id, c.board_id, c.version from cards c
      join board_members m on m.board_id = c.board_id and m.user_id = ${userId}
      where c.id = ${id} for update`;
    if (!card) return { status: 404 as const };
    if (card.version !== body.expectedVersion) return { status: 409 as const };

    // 2. Target column must be on the same board.
    const [col] = await tx`select id from board_columns where id = ${body.columnId} and board_id = ${card.board_id}`;
    if (!col) return { status: 422 as const };

    // 3. Read neighbour keys under lock; they must be in the target column.
    const neighbours = await tx`
      select id, position from cards
      where id in ${tx([body.beforeId, body.afterId].filter(Boolean) as string[])}
        and column_id = ${body.columnId}
      for update`;
    const before = neighbours.find((n) => n.id === body.beforeId)?.position ?? null;
    const after = neighbours.find((n) => n.id === body.afterId)?.position ?? null;
    if ((body.beforeId && !before) || (body.afterId && !after)) return { status: 409 as const }; // neighbours moved
    if (before && after && before >= after) return { status: 409 as const };                     // stale view

    // 4. One-row update.
    const position = keyBetween(before, after);
    const [moved] = await tx`
      update cards set column_id = ${body.columnId}, position = ${position},
             version = version + 1, updated_at = now()
      where id = ${id}
      returning id, column_id, position, version`;
    await tx`insert into board_events (board_id, card_id, actor_id, kind, data)
             values (${card.board_id}, ${id}, ${userId}, 'card.moved', ${tx.json(body)})`;
    return { status: 200 as const, moved };
  });

  if (result.status !== 200) return c.json({ error: result.status === 409 ? "stale" : "not_found_or_invalid" }, result.status);
  return c.json(result.moved);
});
```

Why neighbour IDs and not indexes: indexes change the moment someone else adds a card; IDs plus a `409` on mismatch make conflicts visible, and the client simply refetches the column.

## React: sortable list with the new dnd-kit API

Not run — check before use. `@dnd-kit/react` 0.5.x, `@dnd-kit/helpers` 0.5.x, React 19.

```tsx
// components/SortableList.tsx
"use client";
import { useState } from "react";
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { move } from "@dnd-kit/helpers";

type Item = { id: string; label: string };

function Row({ item, index, onMoveBy }: { item: Item; index: number; onMoveBy: (id: string, delta: number) => void }) {
  const { ref, handleRef, isDragging } = useSortable({ id: item.id, index });
  return (
    <li ref={ref} className={`row ${isDragging ? "row--dragging" : ""}`}>
      <button ref={handleRef} className="handle" aria-label={`Reorder ${item.label}`}>⋮⋮</button>
      <span>{item.label}</span>
      {/* Single-pointer alternative for WCAG 2.2 SC 2.5.7 */}
      <button onClick={() => onMoveBy(item.id, -1)} aria-label={`Move ${item.label} up`}>↑</button>
      <button onClick={() => onMoveBy(item.id, +1)} aria-label={`Move ${item.label} down`}>↓</button>
    </li>
  );
}

export function SortableList({ initial, onCommit }: {
  initial: Item[];
  onCommit: (id: string, beforeId: string | null, afterId: string | null) => Promise<void>;
}) {
  const [items, setItems] = useState(initial);

  async function commit(next: Item[], movedId: string, previous: Item[]) {
    const i = next.findIndex((x) => x.id === movedId);
    setItems(next);                                      // optimistic
    try {
      await onCommit(movedId, next[i - 1]?.id ?? null, next[i + 1]?.id ?? null);
    } catch {
      setItems(previous);                                // roll back
      // show a toast: "Couldn't save the new order. Refreshing…" then refetch
    }
  }

  function moveBy(id: string, delta: number) {
    const from = items.findIndex((x) => x.id === id);
    const to = Math.min(items.length - 1, Math.max(0, from + delta));
    if (from === to) return;
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    void commit(next, id, items);
  }

  return (
    <DragDropProvider
      onDragEnd={(event) => {
        if (event.canceled) return;
        const movedId = String(event.operation.source?.id);
        const next = move(items, event);                 // returns a new reordered array
        if (next !== items) void commit(next, movedId, items);
      }}
    >
      <ul className="sortable">
        {items.map((item, index) => (
          <Row key={item.id} item={item} index={index} onMoveBy={moveBy} />
        ))}
      </ul>
    </DragDropProvider>
  );
}
```

```css
/* Only the handle blocks touch scrolling */
.handle { cursor: grab; touch-action: none; }
.row--dragging { opacity: .4; }
@media (prefers-reduced-motion: reduce) { .sortable * { transition: none !important; } }
```

## React: Kanban with multiple columns

The new dnd-kit `move()` helper also accepts a **record of arrays** (`{ todo: [...], doing: [...], done: [...] }`) and moves items across groups during `onDragOver`, so the card visibly jumps columns before you drop.

Not run — check before use. `@dnd-kit/react` 0.5.x.

```tsx
// components/Kanban.tsx
"use client";
import { useRef, useState } from "react";
import { DragDropProvider, useDroppable } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { move } from "@dnd-kit/helpers";
import { CollisionPriority } from "@dnd-kit/abstract";

type Card = { id: string; title: string };
type Board = Record<string, Card[]>; // columnId -> cards

function CardView({ card, index, column }: { card: Card; index: number; column: string }) {
  const { ref, isDragging } = useSortable({ id: card.id, index, group: column, type: "card", accept: "card" });
  return <li ref={ref} className="card" data-dragging={isDragging || undefined}>{card.title}</li>;
}

function Column({ id, title, cards }: { id: string; title: string; cards: Card[] }) {
  const { ref, isDropTarget } = useDroppable({ id, type: "column", accept: "card", collisionPriority: CollisionPriority.Low });
  return (
    <section ref={ref} className="column" data-over={isDropTarget || undefined} aria-labelledby={`col-${id}`}>
      <h2 id={`col-${id}`}>{title} <span className="count">{cards.length}</span></h2>
      <ul>{cards.map((c, i) => <CardView key={c.id} card={c} index={i} column={id} />)}</ul>
      {cards.length === 0 && <p className="empty">Drop cards here</p>}
    </section>
  );
}

export function Kanban({ initial, titles, save }: {
  initial: Board;
  titles: Record<string, string>;
  save: (cardId: string, columnId: string, beforeId: string | null, afterId: string | null) => Promise<void>;
}) {
  const [board, setBoard] = useState(initial);
  const snapshot = useRef(board);

  return (
    <DragDropProvider
      onDragStart={() => { snapshot.current = board; }}
      onDragOver={(event) => setBoard((b) => move(b, event))}
      onDragEnd={async (event) => {
        if (event.canceled) { setBoard(snapshot.current); return; }
        const id = String(event.operation.source?.id);
        const columnId = Object.keys(board).find((k) => board[k].some((c) => c.id === id))!;
        const list = board[columnId];
        const i = list.findIndex((c) => c.id === id);
        try {
          await save(id, columnId, list[i - 1]?.id ?? null, list[i + 1]?.id ?? null);
        } catch {
          setBoard(snapshot.current);   // server said 409/422: restore and refetch
        }
      }}
    >
      <div className="board">
        {Object.entries(board).map(([id, cards]) => <Column key={id} id={id} title={titles[id]} cards={cards} />)}
      </div>
    </DragDropProvider>
  );
}
```

Notes:
- Empty columns must still be droppable — that is why each column is a `useDroppable` target with low collision priority (cards win when both are under the pointer).
- Use a `DragOverlay` (dnd-kit) when cards live inside scroll containers with `overflow: hidden`, so the dragged copy is not clipped.
- For WIP limits ("Doing" max 3), reject in `onDragOver` by not calling `move`, and enforce again on the server.

## Pragmatic drag and drop: big boards

Pragmatic drag and drop (Atlassian, used in Trello and Jira) gives you **adapters** (`element`, `external` for files/text, `text-selection`) and leaves visuals to you. It is the better fit when a column is virtualised, because nothing needs to keep every item mounted to compute collisions.

Not run — check before use. `@atlaskit/pragmatic-drag-and-drop` 4.x, `-hitbox` 3.x; check the 4.0 changelog for renamed imports (**unverified** whether any of the names below changed in 4.0).

```tsx
// components/PddCard.tsx
import { useEffect, useRef, useState } from "react";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import { draggable, dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { attachClosestEdge, extractClosestEdge, type Edge } from "@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge";

export function PddCard({ id, columnId, title }: { id: string; columnId: string; title: string }) {
  const ref = useRef<HTMLLIElement>(null);
  const [edge, setEdge] = useState<Edge | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const el = ref.current!;
    return combine(
      draggable({
        element: el,
        getInitialData: () => ({ type: "card", id, columnId }),
        onDragStart: () => setDragging(true),
        onDrop: () => setDragging(false),
      }),
      dropTargetForElements({
        element: el,
        canDrop: ({ source }) => source.data.type === "card" && source.data.id !== id,
        getData: ({ input, element }) =>
          attachClosestEdge({ type: "card", id, columnId }, { input, element, allowedEdges: ["top", "bottom"] }),
        onDrag: ({ self }) => setEdge(extractClosestEdge(self.data)),
        onDragLeave: () => setEdge(null),
        onDrop: () => setEdge(null),
      }),
    );
  }, [id, columnId]);

  return (
    <li ref={ref} className="card" style={{ opacity: dragging ? 0.4 : 1, position: "relative" }}>
      {title}
      {edge && <span className={`drop-line drop-line--${edge}`} aria-hidden />}
    </li>
  );
}
```

```tsx
// Board-level monitor decides the move once, in one place.
import { monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { extractClosestEdge } from "@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge";

useEffect(() => monitorForElements({
  canMonitor: ({ source }) => source.data.type === "card",
  onDrop: ({ source, location }) => {
    const target = location.current.dropTargets[0];
    if (!target) return;
    const edge = extractClosestEdge(target.data);           // "top" | "bottom" | null
    const targetId = target.data.id as string;
    // Compute beforeId/afterId from targetId + edge, update state optimistically, call the move endpoint.
  },
}), []);
```

Add `@atlaskit/pragmatic-drag-and-drop-auto-scroll` for scroll containers and `@atlaskit/pragmatic-drag-and-drop-live-region` (or your own `aria-live` region) for announcements. Atlassian's docs recommend a **"Move" menu on every card** as the accessible path — follow that.

## Vanilla JS: SortableJS for server-rendered pages

Not run — check before use. SortableJS 1.15.x, works with HTMX/Alpine/Rails/Django templates.

```html
<ul id="links">
  <li data-id="1"><span class="handle" aria-hidden="true">⋮⋮</span> Docs <button class="move-up">↑</button><button class="move-down">↓</button></li>
  <li data-id="2"><span class="handle" aria-hidden="true">⋮⋮</span> Pricing <button class="move-up">↑</button><button class="move-down">↓</button></li>
</ul>
<div id="announce" class="sr-only" aria-live="polite"></div>

<script type="module">
  import Sortable from "https://cdn.jsdelivr.net/npm/sortablejs@1.15.7/modular/sortable.esm.js";
  const list = document.getElementById("links");
  const say = (msg) => { document.getElementById("announce").textContent = msg; };

  async function save(li) {
    const res = await fetch(`/links/${li.dataset.id}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": document.querySelector("meta[name=csrf]").content },
      body: JSON.stringify({ beforeId: li.previousElementSibling?.dataset.id ?? null, afterId: li.nextElementSibling?.dataset.id ?? null }),
    });
    if (!res.ok) location.reload();          // simplest safe rollback for a server-rendered page
  }

  Sortable.create(list, {
    handle: ".handle",
    animation: 150,
    delayOnTouchOnly: true, delay: 200,      // touch needs a press; mouse starts immediately
    onEnd: (e) => { if (e.oldIndex !== e.newIndex) { save(e.item); say(`Moved to position ${e.newIndex + 1} of ${list.children.length}`); } },
  });

  list.addEventListener("click", (e) => {
    const li = e.target.closest("li"); if (!li) return;
    if (e.target.matches(".move-up") && li.previousElementSibling) { li.previousElementSibling.before(li); save(li); }
    if (e.target.matches(".move-down") && li.nextElementSibling) { li.nextElementSibling.after(li); save(li); }
    say(`${li.textContent.trim().split("\n")[0]} moved to position ${[...list.children].indexOf(li) + 1}`);
    e.target.focus();
  });
</script>
```

Pin a versioned CDN URL with Subresource Integrity, or better, bundle it — see [[Web Security - OWASP Top 10 2025, CSP and Headers]].

## File drop zones (native, no library)

Not run — check before use. TypeScript, React 19.

```tsx
"use client";
import { useRef, useState } from "react";

const MAX = 20 * 1024 * 1024;
const ACCEPT = ["image/png", "image/jpeg", "image/webp", "application/pdf"];

export function DropZone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const depth = useRef(0);                    // dragenter/leave fire for child elements too

  function accept(list: FileList | null) {
    const files = [...(list ?? [])];
    const bad = files.find((f) => !ACCEPT.includes(f.type) || f.size > MAX);
    if (bad) { setError(`${bad.name}: only PNG, JPEG, WebP or PDF up to 20 MB`); return; }
    setError(null);
    onFiles(files);
  }

  return (
    <div
      className={`dropzone ${over ? "dropzone--over" : ""}`}
      onDragEnter={(e) => { e.preventDefault(); depth.current++; setOver(true); }}
      onDragLeave={() => { if (--depth.current === 0) setOver(false); }}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }}  // required, or drop never fires
      onDrop={(e) => { e.preventDefault(); depth.current = 0; setOver(false); accept(e.dataTransfer.files); }}
    >
      <p>Drag files here, or</p>
      <button type="button" onClick={() => input.current?.click()}>Choose files</button>
      <input ref={input} type="file" multiple hidden accept={ACCEPT.join(",")} onChange={(e) => accept(e.target.files)} />
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
```

- The **button + file input is the accessible path**; drop is the shortcut.
- Client checks are for UX only. The server re-checks type (magic bytes), size and scans as in [[File Storage and CDNs]].
- Stop the browser from opening a file dropped *outside* the zone: add `window.addEventListener("dragover", e => e.preventDefault())` and the same for `drop` on pages with drop zones.
- Folder drops: `DataTransferItem.webkitGetAsEntry()` (widely supported despite the prefix) walks directories; cap the file count.

## Accessibility: what "accessible drag and drop" actually means

| Requirement | Source | Implementation |
|---|---|---|
| Every drag operation has a **single-pointer alternative** | WCAG 2.2 SC 2.5.7 Dragging Movements (AA) | "Move to…" menu, up/down buttons, or a select of target columns |
| Keyboard operable | WCAG 2.1.1 | Handle is a `<button>`; Space/Enter picks up, arrows move, Space drops, Escape cancels (dnd-kit keyboard sensor does this) |
| State changes announced | WCAG 4.1.3 Status Messages | `aria-live="polite"` region: "Picked up Fix login bug. Position 2 of 7 in Doing." → "Dropped in Done, position 1 of 4." |
| Visible focus that survives the move | WCAG 2.4.7 / 2.4.11 | Restore focus to the moved item's handle after reordering |
| Targets large enough | WCAG 2.5.8 (24×24 CSS px minimum) | Handle and arrow buttons ≥ 24 px, ideally 44 px on touch |
| No meaning by colour alone | WCAG 1.4.1 | Drop indicator line plus text in the live region |

Do **not** put `aria-grabbed` / `aria-dropeffect` on new code — both are deprecated in ARIA 1.1 and ignored by screen readers. Describe the instructions with `aria-describedby` on the handle instead ("Press Space to pick up, arrow keys to move, Space to drop, Escape to cancel."). More patterns: [[Web Accessibility WCAG 2.2 AA]].

## Performance

| Problem | Fix |
|---|---|
| Every card re-renders on each pointer move | Memoise card components; keep drag state in the library, not in a parent `useState` that re-renders the board |
| Layout thrash during drag | Move with `transform`, never `top/left`; avoid reading layout in `onDragOver` handlers |
| Thousands of cards | Virtualise columns (`@tanstack/react-virtual`) and use Pragmatic drag and drop, which does not need off-screen items mounted |
| Heavy cards (images, charts) | Drag a light overlay preview, not the real card |
| Janky on low-end Android | Shorter animations, `will-change: transform` only on the dragged item |
| INP spikes on drop | Do the state update first, run the network call and analytics after paint (`startTransition`, `requestIdleCallback`). See [[Web Performance and Core Web Vitals]] |

## Testing drag and drop

Not run — check before use. Playwright 1.5x.

```ts
// tests/kanban.spec.ts
import { test, expect } from "@playwright/test";

test("drag a card from To do to Done and keep it after reload", async ({ page }) => {
  await page.goto("/boards/demo");
  const card = page.getByRole("listitem").filter({ hasText: "Write release notes" });
  const done = page.getByRole("region", { name: /Done/ });

  const from = (await card.boundingBox())!;
  const to = (await done.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  // Several small steps: activation thresholds ignore one big jump.
  await page.mouse.move(from.x + 20, from.y + 20, { steps: 5 });
  await page.mouse.move(to.x + to.width / 2, to.y + 40, { steps: 15 });
  await page.mouse.up();

  await expect(done.getByText("Write release notes")).toBeVisible();
  await page.reload();
  await expect(done.getByText("Write release notes")).toBeVisible();
});

test("keyboard alternative moves a card", async ({ page }) => {
  await page.goto("/boards/demo");
  await page.getByRole("button", { name: "Actions for Write release notes" }).click();
  await page.getByRole("menuitem", { name: "Move to Done" }).click();
  await expect(page.getByRole("region", { name: /Done/ }).getByText("Write release notes")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Moved to Done");
});
```

`locator.dragTo()` works for native HTML DnD and many pointer libraries, but stepwise `mouse.move` is more reliable for libraries with activation constraints. Server-side: unit-test the move endpoint for 409 on stale versions, 404 for non-members (BOLA), and ordering after 200 random inserts in the same gap. More: [[Solo Developer Testing Strategy]].

## What great looks like
- [ ] Library chosen from the decision table, versions pinned, all `@dnd-kit/*` on the same minor.
- [ ] Drag starts only after a threshold; clicks on card content still work; page scroll works on touch.
- [ ] A visible drop indicator, a ghosted source, an animated settle that respects reduced motion.
- [ ] Escape cancels; drop outside any target returns the item to where it was.
- [ ] Every item has a single-pointer "Move to…" or up/down path, plus keyboard drag and live announcements.
- [ ] Order stored with fractional keys (`collate "C"`), generated on the server from neighbour IDs; one row updated per move.
- [ ] Optimistic update, rollback on error, 409 on stale versions, refetch after conflict.
- [ ] Authorisation checked on the card **and** the target column/board.
- [ ] Rebalance job for long keys; an index on `(column_id, position)`.
- [ ] Playwright tests for pointer drag, keyboard path and reload persistence.
- [ ] File drop zones have a button + `<input type="file">`, and server-side validation.

## Worked example: Kanban board for a team task SaaS

A small project-management SaaS (Next.js 16 App Router, Postgres, Better Auth) needs boards with columns, cards and WIP limits; up to ~300 cards per board; several teammates editing at once.

1. **Schema**: `boards`, `board_columns (position text collate "C")`, `cards` as above, `board_members`, `board_events` (append-only; feeds activity and realtime).
2. **Read path**: Server Component loads columns + cards ordered by `(column_id, position)`; passes a `Record<columnId, Card[]>` to the client `Kanban`.
3. **Client**: dnd-kit new API, `Kanban` component above. Each card has an actions menu ("Move to → To do / Doing / Done", "Move to top", "Move to bottom") which calls the same `save()`.
4. **Write path**: a Server Action `moveCard(cardId, columnId, beforeId, afterId, expectedVersion)` wraps the SQL from the move endpoint; it returns the new version. The client keeps `version` per card.
5. **WIP limit**: client blocks `onDragOver` into a full column and shows "Doing is full (3/3)"; server re-checks `count(*)` inside the transaction with the column row locked (`select … for update` on `board_columns`).
6. **Realtime**: after commit, `pg_notify('board:'||board_id, json)`; an SSE route streams `card.moved` events; other clients apply them unless a local drag is in progress (queue and apply after drop). Pattern: [[API Styles and Realtime]].
7. **Conflict**: two people drag the same card → second gets 409 → toast "This card was just moved by Sam" → refetch column.
8. **Undo**: toast with Undo calls `moveCard` back to the previous neighbours captured at drag start.
9. **Tests**: Playwright drag, keyboard menu path, two-browser-context conflict test, and a property test that 500 random moves keep `position` strictly increasing per column.

Result: one-row writes, no renumbering storms, a fully keyboard and single-pointer accessible board.

## Worked example 2: reorderable shortcuts in a browser extension new-tab page

A Chrome/Firefox extension (WXT, MV3) replaces the new-tab page with a grid of the user's shortcuts. No server: order lives in `chrome.storage.sync` (per-item quota 8 KB, total ~100 KB — **check current limits**).

1. **Library**: vanilla `@dnd-kit/dom` (no React needed on a tiny page) or SortableJS. Grid layout via CSS Grid.
2. **Order storage**: store an ordered array of IDs (`order: string[]`) plus a map of items — fine for < 100 items synced as one value. Fractional keys are unnecessary here because there is a single writer per profile.
3. **Sync conflicts**: two devices reorder offline → `chrome.storage.onChanged` delivers the other device's array; last write wins at the array level, which is acceptable for shortcuts. Merge new IDs that are missing from the incoming order by appending them.
4. **Accessibility**: each tile has a menu button with "Move left / Move right / Move to start"; arrow-key drag via the library's keyboard sensor.
5. **CSP**: extension pages forbid remote scripts, so the library is bundled, not loaded from a CDN. See [[Browser Extensions Build Guide]] and [[Template - Chrome MV3 Extension]].

Not run — check before use. `@dnd-kit/dom` 0.5.x vanilla API (**unverified** exact event payload shape; check dndkit.com).

```ts
// entrypoints/newtab/grid.ts
import { DragDropManager } from "@dnd-kit/dom";
import { Sortable } from "@dnd-kit/dom/sortable";

export async function mountGrid(root: HTMLElement) {
  const { order = [] } = await chrome.storage.sync.get("order");
  const manager = new DragDropManager();

  order.forEach((id: string, index: number) => {
    const el = root.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
    if (el) new Sortable({ id, index, element: el, handle: el.querySelector<HTMLElement>(".handle")! }, manager);
  });

  manager.monitor.addEventListener("dragend", async (event) => {
    if (event.canceled) return;
    const next = [...root.querySelectorAll<HTMLElement>("[data-id]")].map((el) => el.dataset.id!);
    await chrome.storage.sync.set({ order: next });
  });
}
```

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Uses `react-beautiful-dnd` | Archived by Atlassian; React 18 strict mode issues | dnd-kit, Pragmatic drag and drop, or `@hello-pangea/dnd` for legacy code |
| Mixes legacy `@dnd-kit/core` hooks with the new `@dnd-kit/react` API | Different packages, different event shapes | Pick one; new code uses `@dnd-kit/react` |
| Saves the whole reordered array (`PUT /items/order` with 500 IDs) | Races between users, huge writes, overwrites others' moves | Send one move with neighbour IDs and a version |
| Integer positions renumbered on every move | O(n) writes, deadlocks under concurrency | Fractional keys, one-row update |
| Sorting fractional keys with a locale collation | Wrong order in Postgres vs JS | `collate "C"` or `bytea` |
| Client generates the position key | Two clients produce the same key → unique violation, or forged order | Server generates from locked neighbours |
| `touch-action: none` on the whole card or list | Users cannot scroll on phones | Only on the handle; or press-delay activation |
| No keyboard or single-pointer path | Fails WCAG 2.2 SC 2.5.7 and 2.1.1 | Move menu + keyboard sensor + live region |
| Forgets `preventDefault()` in `dragover` | `drop` never fires for native DnD | Always prevent default in `dragenter` and `dragover` |
| Uses `aria-grabbed` | Deprecated, no AT support | Live region announcements and instructions via `aria-describedby` |
| No authorisation on the target column | User moves a card into another tenant's board | Check membership for card **and** destination |
| Testing with one big `mouse.move` | Activation constraints ignore it, test flakes | Use `steps` and an initial small move |

## FAQ

**Should mobile users drag at all?** Often a "Reorder" mode with large up/down buttons or a "Move to…" sheet is faster and less error-prone on phones. Offer drag with a handle as a bonus.

**dnd-kit is pre-1.0 — is it safe for production?** Many apps ship it; treat it like any 0.x dependency: pin exact versions, read release notes before bumping, keep all `@dnd-kit/*` packages on the same version.

**How do I drag between two separate React trees (e.g. a sidebar portal and the main board)?** One `DragDropProvider` must wrap both; portals are fine because React context crosses them.

**Can I drag items into a different browser tab or window?** Only with native DnD (Pragmatic drag and drop's `element` adapter supports it; pass data via `getInitialDataForExternal` for other apps — **check API name**).

**How do I reorder a nested tree (folders)?** Treat it as `parent_id + position` per parent. Use a horizontal offset during drag to choose depth (indent/outdent). dnd-kit has a sortable tree example; Pragmatic drag and drop ships a tree-item hitbox (`tree-item` in `-hitbox`).

**What about virtualised lists with dnd-kit?** It works for moderate sizes if the dragged item stays mounted (overlay). For thousands of rows, Pragmatic drag and drop is simpler.

**How do I sync order changes live between teammates?** Broadcast `{id, columnId, position, version}` after commit; clients insert by `position` (string compare) — no index math needed.

**Do I need fractional keys for a single-user list of 20 items?** No. Integers with a renumber in one transaction are fine; switch when lists grow or multiple users edit.

### More FAQ

**Svelte 5 or Vue?** Use `@dnd-kit/svelte` / `@dnd-kit/vue` (same concepts: sortable + helpers) or SortableJS wrappers. The server side in this note is identical.

**How do I make the drag preview look like the card but smaller?** dnd-kit: render a custom overlay. Native DnD: `event.dataTransfer.setDragImage(el, x, y)` with an off-screen element that is in the DOM.

**Analytics?** Track `card_moved` with `{from_column, to_column, method: "drag"|"menu"|"keyboard"}` — the method split tells you whether the accessible paths are used. See [[Web Analytics, Privacy and Cookie Consent]].

## Pitfalls
- **Click vs drag confusion**: a card that opens on click must not open after a drag ends. Libraries suppress the click when a drag happened; hand-rolled code must too.
- **Text selection during drag**: add `user-select: none` on the handle, not on the whole card (users still copy text).
- **Nested scroll containers**: auto-scroll only scrolls the nearest container in some setups; test long columns inside a horizontally scrolling board.
- **Drop outside the window**: native DnD fires `dragend` with `dropEffect === "none"` — reset state.
- **iframes swallow pointer events** while dragging over them; add `pointer-events: none` to iframes during a drag.
- **Stale optimistic state** after a realtime event arrives mid-drag: queue remote updates until drop.
- **Undo after another user moved the card**: undo becomes a normal move with a version check, and may 409.
- **Long fractional keys**: thousands of inserts at the top of a list grow keys; the rebalance job fixes it.
- **Firefox and `setDragImage`** need the element attached to the DOM and visible at call time.

## Unverified / changes fast
- `@dnd-kit/react` 0.5.3, `@dnd-kit/helpers` 0.5.3 (npm, 2026-12-01). Pre-1.0: hook option names (`group`, `type`, `accept`, `collisionPriority`) and event shapes (`event.operation.source`, `event.canceled`) may change — **check dndkit.com before use**.
- `@atlaskit/pragmatic-drag-and-drop` 4.0.0 (published around 2026-11-19), `-hitbox` 3.0.0, `-react-drop-indicator` 4.3.0 — import paths shown follow the 1.x–3.x docs; **unverified** for 4.0.
- `sortablejs` 1.15.7 (npm, 2026-12-01).
- `fractional-indexing` 3.x API (`generateKeyBetween`, `generateNKeysBetween`) — believed stable.
- `chrome.storage.sync` quotas — **check** Chrome extension docs.
- `react-grid-layout` / `gridstack` current majors — not checked.

## Real-world references
- **Trello and Jira** use Pragmatic drag and drop (Atlassian's own write-up on why they built it: native DnD performance, cross-window support).
- **Figma** popularised fractional indexing for ordering in multiplayer documents (Figma engineering blog on realtime editing).
- **Linear** boards: drag plus keyboard shortcuts and a command menu to move issues — the single-pointer path is the default for power users.
- **GitHub Projects**: drag between columns, with a "Move to column" option in the item menu.
- **Notion**: block handles (`⋮⋮`) that double as menus — drag and "Move to" in one affordance.

## Sources
- dnd-kit README and docs (github.com/clauderic/dnd-kit, dndkit.com) — new architecture `@dnd-kit/abstract` → `@dnd-kit/dom` → adapters for React, Vue, Svelte, Solid; checked 2026-12-01.
- npm registry (`npm view`) for every version in this note — 2026-12-01.
- Atlassian Design System: Pragmatic drag and drop docs (atlassian.design/components/pragmatic-drag-and-drop) — adapters, hitbox, accessibility guidelines; checked from prior knowledge, 4.0 changes **not** reviewed.
- W3C WCAG 2.2, Understanding SC 2.5.7 Dragging Movements and 2.5.8 Target Size (Minimum) — stable.
- MDN: HTML Drag and Drop API, `DataTransfer`, `touch-action` — stable.
- `fractional-indexing` package README (rocicorp) — algorithm by David Greenspan, based on Figma's approach.
- Playwright docs: `mouse.move` with `steps`, `locator.dragTo` — stable.

## Related
- [[Web Development MOC]] · [[Data Tables, Filters and Dashboards in React]] · [[Data Fetching and State on the Web]] · [[TypeScript and React Patterns for Websites]]
- [[Web Accessibility WCAG 2.2 AA]] · [[Web Performance and Core Web Vitals]] · [[Animation and Cool Effects on the Web]] · [[Forms and Validation with React Hook Form and Zod]]
- [[Rich Text and Markdown Editors on the Web]] (block editors with drag handles) · [[Browser Games with Phaser 4 and HTML5 Canvas]] (in-game inventories)
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] · [[Sync and Conflict Resolution as Architecture]] · [[API Styles and Realtime]] · [[Background Jobs and Queues]]
- [[Browser Extensions Build Guide]] · [[Solo Developer Testing Strategy]]
