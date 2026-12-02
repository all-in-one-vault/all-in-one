---
created: 2026-12-01
updated: 2026-12-01
tags: [web-development, editor, rich-text, markdown, tiptap, lexical, prosemirror, yjs, xss]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Add text editing to a web app safely: picking between a textarea with Markdown, CodeMirror 6, Tiptap 3, Lexical, BlockNote, Plate and Quill; storing content as ProseMirror JSON vs HTML vs Markdown; sanitising with DOMPurify and server-side allow-lists; image paste/upload, mentions, slash commands, autosave with version checks, real-time collaboration with Yjs, and rendering stored content on the server."
use-when: ["adding a comment box, notes editor, docs editor or CMS field to a web app", "choosing between Tiptap, Lexical, BlockNote, Plate, Quill or plain Markdown", "deciding how to store rich text in the database", "preventing XSS from user-written HTML or Markdown", "adding image paste, mentions or slash commands to an editor", "making an editor collaborative with Yjs"]
stack: [react, typescript, tiptap, lexical, prosemirror, codemirror, yjs, dompurify, markdown]
level: intermediate
verified: 2026-12-01
---

# Rich Text and Markdown Editors on the Web

> [!summary] TL;DR
> - **Smallest thing that works**: plain `<textarea>` + Markdown for comments and bug reports; **CodeMirror 6** when users write Markdown or code all day; **Tiptap 3** (ProseMirror-based, stable since mid-2025) for a WYSIWYG notes/docs/CMS field; **BlockNote** for a Notion-style block editor out of the box; **Lexical** (Meta, still 0.x) if you want Meta's model and plugins; **Plate** (Slate) for shadcn-styled heavy customisation.
> - **Store structured JSON** (ProseMirror/Tiptap JSON or Lexical state) as the source of truth, plus a derived **plain-text** column for search and previews. Store HTML only if you sanitise it on write *and* on render.
> - **Never trust editor output.** Sanitise on the server with an allow-list (tags, attributes, URL schemes); render JSON through a renderer that only knows your node types. DOMPurify in the browser is defence in depth, not the boundary.
> - **Images**: paste/drop → presigned upload → insert node with the final URL; never store base64 blobs in the document.
> - **Autosave** with 1–2 s debounce, a `version` column for optimistic concurrency, and a visible "Saved / Saving / Offline" state. Real-time co-editing → **Yjs** (Hocuspocus, y-websocket, Liveblocks or Tiptap Cloud).

## Use this note when
- A product needs a text box richer than plain text: comments, notes, tickets, docs, blog CMS, email templates, bot embed builder, game wiki.
- Choosing an editor library or migrating away from Quill/Draft.js.
- Rendering user-written content safely.
- Wrong note? Simple forms: [[Forms and Validation with React Hook Form and Zod]]. Static blogs written in Markdown files: [[Static Sites, Docs and Blogs]]. Sync engines and CRDTs server side: [[Sync Engines for Local-First Apps - Server Side]]. Conflict resolution theory: [[Sync and Conflict Resolution as Architecture]]. XSS and CSP in general: [[Web Security - OWASP Top 10 2025, CSP and Headers]]. Undo/redo design: [[Undo Redo and Command History]]. Uploads backend: [[File Storage and CDNs]].

## Decision guide

| Need | Pick | Why |
|---|---|---|
| Comments, reviews, support messages | `<textarea>` + Markdown (micromark/markdown-it) + preview tab | Tiny, accessible, mobile-friendly, easy to sanitise |
| Developer-facing Markdown (READMEs, docs, bot command text) | **CodeMirror 6** with `@codemirror/lang-markdown` + live preview | Real text editor: search, multiple cursors, syntax highlighting, huge docs |
| Code editing in the browser (config, scripts, Luau snippets) | **CodeMirror 6** (light) or **Monaco** (VS Code engine, heavy ~2–5 MB) | Monaco only if you need VS Code features like IntelliSense |
| WYSIWYG notes, tickets, CMS fields, email bodies | **Tiptap 3** (headless, ProseMirror) | Mature, extension system, JSON schema, Markdown extension, collaboration support |
| Notion-like blocks, drag handles, slash menu out of the box | **BlockNote** (built on Tiptap/ProseMirror) | Fastest path to a block editor UI |
| Facebook/Meta-style editor, custom node rendering in React | **Lexical** | Fast, React-friendly decorators; API still 0.x with breaking changes between minors |
| shadcn/ui look, deep customisation, AI plugins | **Plate** (Slate-based) | Large plugin set styled with Tailwind |
| Legacy simple WYSIWYG | **Quill 2** | Fine for simple formatting; Delta format; less extensible |
| Avoid for new projects | Draft.js (archived), CKEditor/TinyMCE only if licensing fits (GPL or commercial — check) | |

Default for a SaaS app: **Tiptap 3 for rich fields, textarea + Markdown for comments**.

## Storage formats

| Format | Pros | Cons | Use when |
|---|---|---|---|
| **ProseMirror/Tiptap JSON** (`jsonb`) | Structured, schema-checked, easy to migrate, safe to render with your own renderer, diffable | Editor-specific shape; needs a renderer for email/RSS | Default for WYSIWYG |
| **Lexical editor state JSON** | Same benefits for Lexical | Lexical-specific | Lexical apps |
| **HTML** (`text`) | Renders anywhere | XSS risk; hard to migrate; editors re-normalise it | Only with strict sanitisation; legacy |
| **Markdown** (`text`) | Human-readable, portable, Git-friendly, AI-friendly | Lossy for tables/colours/mentions without extensions; dialect differences | Comments, docs, developer content |
| **Yjs update binary** (`bytea`) | Needed for collaboration | Opaque; must also store a JSON snapshot for search/render | Collaborative docs |

Recommended schema:

```sql
-- Not run — check before use. Postgres 16–18.
create table documents (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references orgs(id),
  title         text not null default '',
  body_json     jsonb not null default '{"type":"doc","content":[]}',
  body_text     text not null default '',              -- derived: search, previews, AI, notifications
  body_format   smallint not null default 1,           -- schema version of body_json for migrations
  ydoc          bytea,                                 -- only if collaborative
  version       integer not null default 1,            -- optimistic concurrency
  updated_by    uuid references users(id),
  updated_at    timestamptz not null default now(),
  search        tsvector generated always as (to_tsvector('simple', title || ' ' || body_text)) stored
);
create index documents_search_idx on documents using gin (search);
create index documents_org_updated_idx on documents (org_id, updated_at desc);
```

Keep a **size limit** (e.g. 1 MB JSON, 200k characters) enforced on the server. Keep **revisions** in a separate table (`document_revisions`) written at most every N minutes or on explicit "save version", not on every autosave.

## Security: the part that matters most

User-written rich content is the most common XSS source in small apps. Threats:
- `<script>`, `<img onerror>`, `<svg onload>`, `<iframe srcdoc>` in pasted HTML.
- `javascript:` and `data:` URLs in links and images.
- CSS injection (`style="position:fixed;..."`) to overlay fake login forms.
- Markdown with raw HTML enabled.
- Mentions/links pointing to look-alike domains (phishing) — a UX problem, partly mitigated by showing the domain.

Defence layers:
1. **Editor schema**: the editor only allows known nodes/marks; pasted HTML is parsed into the schema and unknown elements are dropped. Good, but runs in the attacker's browser — they can POST anything to your API.
2. **Server validation on write**: validate JSON against your node allow-list (or sanitise HTML with an allow-list). Reject or strip unknown nodes, attributes and URL schemes.
3. **Safe rendering**: render JSON with a renderer that maps known node types to elements (React components or a static renderer), never `innerHTML` of stored HTML without sanitising.
4. **CSP**: `script-src` without `unsafe-inline`, `object-src 'none'`, `base-uri 'none'` — stops most injected script even if something slips through.
5. **Link hygiene**: `rel="noopener noreferrer nofollow ugc"` and `target="_blank"` on user links; allow `http`, `https`, `mailto` only.

### Server-side JSON validation (Tiptap/ProseMirror JSON)

Not run — check before use. Zod 4; mirrors the extensions enabled in the editor.

```ts
// lib/rich-text-schema.ts
import { z } from "zod";

const safeUrl = z
  .string()
  .max(2048)
  .refine((u) => {
    try {
      const url = new URL(u, "https://placeholder.invalid");
      return ["http:", "https:", "mailto:"].includes(url.protocol);
    } catch {
      return false;
    }
  }, "Unsafe URL");

const Mark = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bold") }),
  z.object({ type: z.literal("italic") }),
  z.object({ type: z.literal("strike") }),
  z.object({ type: z.literal("code") }),
  z.object({
    type: z.literal("link"),
    attrs: z.object({ href: safeUrl, target: z.string().nullable().optional(), rel: z.string().nullable().optional() }),
  }),
]);

type Node = { type: string; attrs?: Record<string, unknown>; content?: Node[]; text?: string; marks?: unknown[] };

const Text = z.object({ type: z.literal("text"), text: z.string().max(100_000), marks: z.array(Mark).max(10).optional() });

const Node: z.ZodType<Node> = z.lazy(() =>
  z.discriminatedUnion("type", [
    Text,
    z.object({ type: z.literal("paragraph"), attrs: z.object({ textAlign: z.enum(["left", "center", "right"]).nullable().optional() }).optional(), content: z.array(Node).optional() }),
    z.object({ type: z.literal("heading"), attrs: z.object({ level: z.union([z.literal(1), z.literal(2), z.literal(3)]) }), content: z.array(Node).optional() }),
    z.object({ type: z.literal("bulletList"), content: z.array(Node) }),
    z.object({ type: z.literal("orderedList"), attrs: z.object({ start: z.number().int().min(1).max(10_000).optional() }).optional(), content: z.array(Node) }),
    z.object({ type: z.literal("listItem"), content: z.array(Node) }),
    z.object({ type: z.literal("blockquote"), content: z.array(Node) }),
    z.object({ type: z.literal("codeBlock"), attrs: z.object({ language: z.string().max(32).regex(/^[a-z0-9+#-]*$/).nullable().optional() }).optional(), content: z.array(Text).optional() }),
    z.object({ type: z.literal("hardBreak") }),
    z.object({ type: z.literal("horizontalRule") }),
    z.object({
      type: z.literal("image"),
      attrs: z.object({
        src: z.string().url().refine((u) => u.startsWith("https://cdn.example.com/"), "Images must come from our CDN"),
        alt: z.string().max(500).nullable().optional(),
        title: z.string().max(200).nullable().optional(),
      }),
    }),
    z.object({ type: z.literal("mention"), attrs: z.object({ id: z.uuid(), label: z.string().max(100) }) }),
  ]) as z.ZodType<Node>,
);

export const RichDoc = z.object({ type: z.literal("doc"), content: z.array(Node).max(5_000) });

export function docToPlainText(doc: Node): string {
  if (doc.type === "text") return doc.text ?? "";
  if (doc.type === "mention") return "@" + String(doc.attrs?.label ?? "");
  const inner = (doc.content ?? []).map(docToPlainText).join(doc.type === "doc" ? "\n" : "");
  return ["paragraph", "heading", "listItem", "codeBlock", "blockquote"].includes(doc.type) ? inner + "\n" : inner;
}
```

Also enforce a maximum **depth** (nested lists/quotes) — recursive schemas can be abused for deep-nesting denial of service. Count depth before parsing or cap JSON body size at the HTTP layer.

### Sanitising HTML (when you must accept or output HTML)

```ts
// server/sanitize.ts — Not run — check before use. sanitize-html on Node; or isomorphic DOMPurify with jsdom.
import sanitizeHtml from "sanitize-html";

export function sanitizeUserHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags: ["p", "br", "strong", "em", "s", "code", "pre", "blockquote", "ul", "ol", "li", "h1", "h2", "h3", "a", "img", "hr"],
    allowedAttributes: { a: ["href", "title"], img: ["src", "alt", "title", "width", "height"], code: ["class"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["https"] },
    allowedClasses: { code: [/^language-[a-z0-9+#-]+$/] },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow ugc", target: "_blank" }),
    },
    disallowedTagsMode: "discard",
  });
}
```

```ts
// client: defence in depth before inserting any HTML string
import DOMPurify from "dompurify";
const clean = DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: ["style", "form"], FORBID_ATTR: ["style"] });
```

### Markdown safely
- Disable raw HTML in the Markdown renderer (`markdown-it` `html: false`; `remark-rehype` without `allowDangerousHtml`), then run `rehype-sanitize` (GitHub-like schema) on the output.
- Check link schemes; `[x](javascript:alert(1))` is valid Markdown.
- For React rendering, `react-markdown` is safe by default (no raw HTML) — keep it that way; adding `rehype-raw` requires `rehype-sanitize` after it.

## Tiptap 3 editor (React) — complete component

Not run — check before use. Tiptap 3.x packages; `immediatelyRender: false` avoids SSR hydration mismatches in Next.js. Extension names are from Tiptap 3 (`@tiptap/starter-kit` includes Link and Underline in v3 — check before adding them twice).

```bash
npm i @tiptap/react @tiptap/pm @tiptap/starter-kit @tiptap/extension-image @tiptap/extension-placeholder @tiptap/extension-character-count @tiptap/extension-mention @tiptap/suggestion
```

```tsx
// components/editor/rich-editor.tsx
"use client";
import * as React from "react";
import { useEditor, EditorContent, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { uploadImage } from "@/lib/upload-image";
import { Toolbar } from "./toolbar";

type Props = {
  initial: JSONContent;
  onChange: (doc: JSONContent, text: string) => void;
  maxChars?: number;
  label: string;
};

export function RichEditor({ initial, onChange, maxChars = 50_000, label }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true, protocols: ["http", "https", "mailto"], HTMLAttributes: { rel: "noopener noreferrer nofollow ugc" } },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder: "Write something…" }),
      CharacterCount.configure({ limit: maxChars }),
    ],
    content: initial,
    editorProps: {
      attributes: {
        class: "prose prose-sm dark:prose-invert max-w-none min-h-40 px-3 py-2 focus:outline-none",
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
      },
      handlePaste: (view, event) => handleFiles(event.clipboardData?.files, view),
      handleDrop: (view, event) => handleFiles((event as DragEvent).dataTransfer?.files, view),
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON(), editor.getText()),
  });

  function handleFiles(files: FileList | undefined | null, view: any): boolean {
    const images = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (!images.length || !editor) return false;
    for (const file of images) {
      // Insert after upload completes; show a toast/progress elsewhere
      uploadImage(file)
        .then(({ url, alt }) => editor.chain().focus().setImage({ src: url, alt }).run())
        .catch(() => alert("Image upload failed"));
    }
    return true; // we handled it; stop default (which would insert base64)
  }

  if (!editor) return <div className="min-h-40 rounded-md border" aria-busy="true" />;

  const count = editor.storage.characterCount.characters();
  return (
    <div className="rounded-md border focus-within:ring-2 focus-within:ring-ring">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
      <div className="flex justify-end px-3 py-1 text-xs text-muted-foreground" aria-live="polite">
        {count.toLocaleString()} / {maxChars.toLocaleString()}
      </div>
    </div>
  );
}
```

```tsx
// components/editor/toolbar.tsx — accessible toolbar with roving tabindex omitted for brevity
"use client";
import type { Editor } from "@tiptap/react";

export function Toolbar({ editor }: { editor: Editor }) {
  const btn = (label: string, active: boolean, run: () => void, shortcut?: string) => (
    <button
      type="button"
      aria-pressed={active}
      aria-label={shortcut ? `${label} (${shortcut})` : label}
      title={shortcut ? `${label} (${shortcut})` : label}
      onMouseDown={(e) => e.preventDefault()}   // keep selection in the editor
      onClick={run}
      className="rounded px-2 py-1 text-sm aria-pressed:bg-muted"
    >
      {label}
    </button>
  );
  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-1 border-b p-1">
      {btn("Bold", editor.isActive("bold"), () => editor.chain().focus().toggleBold().run(), "Ctrl+B")}
      {btn("Italic", editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run(), "Ctrl+I")}
      {btn("H2", editor.isActive("heading", { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run())}
      {btn("List", editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run())}
      {btn("Code", editor.isActive("codeBlock"), () => editor.chain().focus().toggleCodeBlock().run())}
      {btn("Link", editor.isActive("link"), () => {
        const prev = editor.getAttributes("link").href as string | undefined;
        const href = window.prompt("Link URL", prev ?? "https://");
        if (href === null) return;
        if (href === "") editor.chain().focus().unsetLink().run();
        else editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
      })}
    </div>
  );
}
```

Replace `window.prompt` with a proper popover in production. Keyboard shortcuts (Ctrl/Cmd+B, I, Z, Shift+Z) come from StarterKit.

### Image upload helper

```ts
// lib/upload-image.ts — Not run — check before use. Uses the presigned flow from File Storage and CDNs.
export async function uploadImage(file: File): Promise<{ url: string; alt: string }> {
  if (file.size > 10 * 1024 * 1024) throw new Error("Max 10 MB");
  const res = await fetch("/api/uploads", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: file.name, type: file.type, size: file.size, purpose: "editor-image" }),
  });
  if (!res.ok) throw new Error("Could not start upload");
  const { uploadUrl, publicUrl, uploadId } = await res.json();
  const put = await fetch(uploadUrl, { method: "PUT", headers: { "content-type": file.type }, body: file });
  if (!put.ok) throw new Error("Upload failed");
  await fetch(`/api/uploads/${uploadId}/complete`, { method: "POST" });   // server verifies size/type, re-encodes
  return { url: publicUrl, alt: file.name.replace(/\.[^.]+$/, "") };
}
```

Server side: re-encode images (strip EXIF GPS data), cap dimensions, serve from a separate CDN domain. Clean up orphaned uploads (uploaded but never referenced) with a nightly job that compares `uploads` with image URLs found in documents. See [[File Storage and CDNs]].

## Autosave with optimistic concurrency

```tsx
// hooks/use-autosave.ts — Not run — check before use.
"use client";
import * as React from "react";

type Status = "idle" | "saving" | "saved" | "offline" | "conflict" | "error";

export function useAutosave<T>(docId: string, initialVersion: number, delayMs = 1200) {
  const [status, setStatus] = React.useState<Status>("idle");
  const version = React.useRef(initialVersion);
  const pending = React.useRef<T | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const inFlight = React.useRef(false);

  const flush = React.useCallback(async () => {
    if (inFlight.current || pending.current === null) return;
    const body = pending.current;
    pending.current = null;
    inFlight.current = true;
    setStatus("saving");
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", "if-match": String(version.current) },
        body: JSON.stringify(body),
        keepalive: true,                                     // lets a final save finish during unload
      });
      if (res.status === 409 || res.status === 412) { setStatus("conflict"); return; }
      if (!res.ok) throw new Error(String(res.status));
      version.current = (await res.json()).version;
      setStatus(pending.current ? "saving" : "saved");
    } catch {
      pending.current = pending.current ?? body;             // retry later
      setStatus(navigator.onLine ? "error" : "offline");
    } finally {
      inFlight.current = false;
      if (pending.current) timer.current = setTimeout(flush, delayMs);
    }
  }, [docId, delayMs]);

  const queue = React.useCallback((value: T) => {
    pending.current = value;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, delayMs);
  }, [flush, delayMs]);

  React.useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") void flush(); };
    const onOnline = () => void flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("online", onOnline);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("online", onOnline); };
  }, [flush]);

  return { queue, status, flush };
}
```

Server: `update documents set body_json=$1, body_text=$2, version=version+1 where id=$3 and version=$4 returning version`. Zero rows → 409. On conflict, show "This document changed elsewhere — Reload / Keep mine / Compare". For documents several people edit at once, skip this and use Yjs.

`keepalive` requests are limited to ~64 KB bodies in browsers; large documents may not save on unload — save more often instead of relying on unload.

## Mentions and slash commands

Both are **suggestion** UIs: type a trigger character (`@`, `/`), show a filtered popup, insert a node.

- Tiptap: `@tiptap/extension-mention` + `@tiptap/suggestion`, render the popup with your combobox component (Floating UI positioning). Query your API with debounce; return at most 8 items; include only users the author may mention (same org/channel).
- Store mention **ids** in the node attrs; render labels from current data at display time (names change). Server extracts mention ids on save to send notifications — idempotently, only for *new* mentions. See [[Notification System Backend - Inbox, Preferences and Fan-out]].
- Slash menu commands map to editor chains (`/h2` → `toggleHeading({level:2})`, `/image` → file picker). BlockNote ships a ready slash menu.
- Accessibility: the popup is a listbox with `aria-activedescendant`; arrow keys move, Enter selects, Escape closes and leaves the typed text.

## Real-time collaboration with Yjs

```text
Browser A ─┐                         ┌─► persistence (Postgres bytea + JSON snapshot)
Browser B ─┼─ WebSocket ─► Yjs server (Hocuspocus / y-websocket / Liveblocks / Tiptap Cloud)
Browser C ─┘    awareness (cursors, names)  └─► auth hook (can this user open doc X?)
```

| Option | Hosting | Notes |
|---|---|---|
| **Hocuspocus** (by Tiptap, MIT) | Self-host Node | Hooks for auth (`onAuthenticate`), load/store (`onLoadDocument`, `onStoreDocument`), Redis extension for multiple instances |
| **y-websocket** | Self-host | Minimal reference server; add your own auth and persistence |
| **Liveblocks** | Managed | Yjs-compatible, presence, comments; paid tiers — check pricing |
| **Tiptap Cloud / Collaboration** | Managed | Tightly integrated with Tiptap; paid — check pricing |
| **PartyKit / Cloudflare Durable Objects + y-partykit** | Edge | One object per document; good fit for per-document rooms |

Rules:
- **Authorise on connect** with a short-lived token (signed, contains doc id and permission). Read-only users get a read-only connection (`connection.readOnly = true` in Hocuspocus).
- Persist the Yjs state (`Y.encodeStateAsUpdate(doc)`) **and** a JSON snapshot (for search, rendering, emails) on a debounce.
- Undo must use the collaboration-aware undo manager (Tiptap's Collaboration extension disables the default history; don't enable both).
- Large documents: Yjs keeps history of deletions (tombstones); periodically compact by re-encoding, and cap document size.
- Offline edits merge automatically when reconnecting — that's the point of a CRDT — but permission changes while offline need a server-side check on reconnect.

Deeper server-side sync patterns: [[Sync Engines for Local-First Apps - Server Side]].

## Rendering stored content

| Target | How |
|---|---|
| Web page (React/Next.js Server Component) | Map JSON nodes to components (your own small renderer or Tiptap's static renderer — check `@tiptap/static-renderer` availability), no editor JS on read-only pages |
| Email | Render JSON → simple HTML with inline styles; sanitise again; text alternative from `body_text` |
| Notifications / previews | `body_text` truncated with `Intl.Segmenter` (grapheme-safe) |
| RSS / API consumers | Sanitised HTML or Markdown export |
| Search | `body_text` into Postgres FTS or Meilisearch |
| AI features (summaries) | `body_text` or Markdown; treat output as untrusted and render as text |

Minimal safe React renderer (subset):

```tsx
// components/rich-text-view.tsx — Not run — check before use.
import type { JSONContent } from "@tiptap/react";
import Link from "next/link";

export function RichTextView({ doc }: { doc: JSONContent }) {
  return <div className="prose prose-sm dark:prose-invert max-w-none">{doc.content?.map((n, i) => <N key={i} n={n} />)}</div>;
}

function N({ n }: { n: JSONContent }): React.ReactNode {
  const kids = n.content?.map((c, i) => <N key={i} n={c} />);
  switch (n.type) {
    case "paragraph": return <p>{kids}</p>;
    case "heading": { const L = (`h${Math.min(Math.max(Number(n.attrs?.level) || 2, 2), 4)}`) as "h2"; return <L>{kids}</L>; }
    case "bulletList": return <ul>{kids}</ul>;
    case "orderedList": return <ol start={Number(n.attrs?.start) || 1}>{kids}</ol>;
    case "listItem": return <li>{kids}</li>;
    case "blockquote": return <blockquote>{kids}</blockquote>;
    case "codeBlock": return <pre><code>{n.content?.map((t) => t.text).join("")}</code></pre>;
    case "hardBreak": return <br />;
    case "horizontalRule": return <hr />;
    case "image": return <img src={String(n.attrs?.src)} alt={String(n.attrs?.alt ?? "")} loading="lazy" decoding="async" />;
    case "mention": return <Link href={`/users/${n.attrs?.id}`}>@{String(n.attrs?.label)}</Link>;
    case "text": return marks(n.text ?? "", n.marks ?? []);
    default: return null;                      // unknown node: render nothing
  }
}

function marks(text: string, ms: NonNullable<JSONContent["marks"]>): React.ReactNode {
  return ms.reduce<React.ReactNode>((acc, m) => {
    switch (m.type) {
      case "bold": return <strong>{acc}</strong>;
      case "italic": return <em>{acc}</em>;
      case "strike": return <s>{acc}</s>;
      case "code": return <code>{acc}</code>;
      case "link": {
        const href = String(m.attrs?.href ?? "");
        return /^(https?:|mailto:)/i.test(href) ? <a href={href} rel="noopener noreferrer nofollow ugc" target="_blank">{acc}</a> : acc;
      }
      default: return acc;
    }
  }, text);
}
```

Headings from users are shifted to start at `h2` so the page keeps one `h1`.

## Accessibility of editors
- The editable region needs an accessible name (`aria-label` or `aria-labelledby`), `role="textbox"` and `aria-multiline="true"` (contenteditable doesn't expose these consistently on its own).
- Toolbar: `role="toolbar"`, buttons with `aria-pressed` for toggles, shortcuts in labels; one tab stop with arrow-key navigation (roving tabindex) is the APG pattern.
- Don't trap Tab inside the editor; Tab for indentation in lists is acceptable only if Escape then Tab leaves the editor (document it), or use Ctrl+] for indent.
- Announce save status in a polite live region.
- Test with NVDA + Firefox/Chrome and VoiceOver + Safari; contenteditable support differs. See [[Web Accessibility WCAG 2.2 AA]].
- Mobile: virtual keyboards and IME composition (Japanese, Chinese, Korean) must work — test typing with an IME; ProseMirror and Lexical handle composition, custom key handlers often break it.

## What great looks like
- [ ] Simplest editor that fits the job (textarea for comments, WYSIWYG only where formatting matters).
- [ ] Stored as structured JSON with a schema version; derived plain text for search and previews.
- [ ] Server validates/sanitises every write against an allow-list; unknown nodes and unsafe URLs are dropped.
- [ ] Read-only pages render without loading the editor bundle.
- [ ] Paste of images uploads to storage; no base64 in documents; EXIF stripped.
- [ ] Pasting from Word/Google Docs produces clean content (schema-normalised).
- [ ] Autosave with visible status, optimistic concurrency and offline retry; no lost work on tab close.
- [ ] Size limits on characters, images and nesting depth.
- [ ] Keyboard shortcuts, accessible toolbar, IME typing works.
- [ ] CSP blocks inline script; user links get `rel="noopener noreferrer nofollow ugc"`.
- [ ] Mentions notify only newly added users, once.

## Worked example: support ticket descriptions in a SaaS help desk

- **Editor**: Tiptap 3 with StarterKit (no headings above H3), Image, Mention (teammates only), CharacterCount 20k.
- **Customer-facing replies**: textarea + Markdown (customers write from email clients and phones; WYSIWYG isn't worth it). Markdown rendered with `react-markdown` + `rehype-sanitize`.
- **Storage**: `tickets.description_json` + `description_text`; replies as Markdown `text`.
- **Email out**: agent replies render JSON → HTML with inline styles and a plain-text part; sanitised again. Inbound email replies are parsed to text, quoted history stripped, and stored as Markdown. See [[Transactional Email for Apps]].
- **Security test**: a Playwright test pastes a malicious HTML payload (`<img src=x onerror=alert(1)>`, `<a href="javascript:...">`) and asserts that the saved JSON contains no `onerror`, no `javascript:` and that no dialog appears on the read page.
- **Search**: Postgres FTS on `description_text`; mentions trigger notifications via the outbox.

## Worked example 2: Discord bot embed builder (Markdown, not WYSIWYG)

A Discord bot dashboard lets server admins design welcome messages and embeds.

- Discord renders its own Markdown subset (bold, italic, underline `__`, strikethrough, spoilers `||`, code, block quotes, headers `#`, masked links, lists, timestamps `<t:...>`), so a WYSIWYG editor would produce formatting Discord can't show. Use **CodeMirror 6** with a Markdown mode, a toolbar that inserts Discord syntax, and a live preview that mimics Discord's renderer.
- Placeholders (`{user}`, `{server}`, `{memberCount}`) are highlighted with a CodeMirror decoration and validated against a list on save.
- Limits enforced client and server side to match Discord's (embed title 256, description 4096, field value 1024, total 6000 characters, 25 fields — check current Discord docs).
- Preview renders untrusted Markdown with a strict renderer (no HTML); masked links show the real domain on hover, as Discord does.
- Templates stored as `text` with a `format_version`; the bot renders them at send time with the guild's locale. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## Common AI mistakes

| Mistake | Risk | Fix |
|---|---|---|
| `dangerouslySetInnerHTML={{ __html: post.body }}` | Stored XSS | Render JSON via a node renderer, or sanitise on the server and client |
| Sanitising only in the browser | Attacker POSTs directly | Server-side allow-list on write |
| Markdown renderer with `html: true` / `rehype-raw` and no sanitiser | XSS through Markdown | Disable raw HTML or add `rehype-sanitize` after it |
| Allowing `javascript:` / `data:` links | XSS on click | Scheme allow-list |
| Base64 images in documents | Huge rows, slow saves, memory blow-ups | Upload to storage, insert URL |
| Saving on every keystroke | DB load, races | Debounced autosave + version check |
| Both History and Collaboration extensions on | Broken undo | Use collaboration undo only |
| Rendering the full editor for read-only views | Large JS on every page | Static renderer |
| Storing only HTML and searching with `LIKE` over tags | Wrong matches, slow | Derived plain text + FTS |
| Custom `keydown` handlers that break IME | Japanese/Chinese users can't type | Check `event.isComposing`; let the editor handle composition |
| Copying Lexical code across 0.x minors | API breaks | Pin the version; read the changelog |
| Mentions notify on every save | Notification spam | Diff mention ids; notify new ones once |

## FAQ

**Tiptap or Lexical?** Tiptap for most apps: stable 3.x API, large extension set, ProseMirror's proven model, good collaboration story. Lexical if you're deep in React and want its decorator nodes, accepting 0.x churn.

**Can I store Markdown and still have WYSIWYG?** Yes, with Tiptap's Markdown extension or Milkdown (Markdown-first ProseMirror editor). Expect some lossiness for features Markdown can't express.

**How do I migrate from HTML storage?** Load each HTML document into a headless editor instance on the server (Tiptap's `generateJSON` with the same extensions), validate, store JSON, keep the HTML column read-only for a release, then drop it.

**Do I need collaboration?** Only if two people edit the same document at the same time regularly. Otherwise optimistic concurrency + a conflict dialog is far simpler.

**What about AI writing features?** Treat model output as untrusted user content: insert via the editor's commands (schema-checked), never as raw HTML. Show it as a suggestion the user accepts. See [[AI Features and User Trust Psychology]].

## Pitfalls
- **Paste from Word** brings `mso-` styles, fonts and empty spans; schema-based editors strip them, but `style` attributes can sneak in if you enable TextStyle/Color extensions — allow only a palette of classes.
- **SSR hydration** with Tiptap in Next.js: set `immediatelyRender: false` and render a placeholder until mounted.
- **Spellcheck and Grammarly** extensions inject DOM into contenteditable; editors usually cope, but custom DOM observers can break.
- **Very long documents** (100+ pages) get slow in any contenteditable editor; split into sections or virtualise.
- **Trailing empty paragraphs** make "empty" checks fail; use `editor.isEmpty` or check `body_text.trim()`.
- **Emoji and grapheme counts**: character limits should count graphemes or UTF-16 units consistently on client and server.

## Unverified / changes fast
- Tiptap 3 latest minor (3.22.x seen on a package tracker; release date unconfirmed) and whether StarterKit v3 bundles Link/Underline by default — **check Tiptap docs**.
- `@tiptap/static-renderer` package name and API — **unverified**.
- Lexical latest stable (v0.48.0 on 2026-07-16 in its changelog; nightlies to 0.53.x by November 2026; 1.0 not yet confirmed) — **check npm**.
- BlockNote, Plate and Quill current majors — **not checked** on 2026-12-01.
- Liveblocks and Tiptap Cloud pricing — **not checked**.
- Discord embed limits — from Discord docs at time of writing; **re-check**.

## Real-world references
- GitHub: textarea + Markdown with preview for issues and comments; sanitised HTML output.
- Notion, Linear, Confluence: block or ProseMirror-family editors with JSON storage.
- GitLab and the New York Times use ProseMirror-based editors; Tiptap powers many SaaS editors.
- Meta products (Facebook, WhatsApp web) use Lexical.

## Sources
- Tiptap "What's new in Tiptap V3" and "Tiptap 3.0 is stable" release notes (tiptap.dev) — v3 stable, initial release 3.0.1; checked via search 2026-12-01.
- Lexical CHANGELOG (github.com/facebook/lexical) — v0.48.0 (2026-07-16); checked via search 2026-12-01.
- OWASP XSS Prevention Cheat Sheet — output encoding and HTML sanitisation guidance.
- DOMPurify and sanitize-html READMEs — configuration options (general, not version-checked).
- Yjs and Hocuspocus docs — providers, persistence hooks, awareness.

## Related
- [[Web Development MOC]] · [[Forms and Validation with React Hook Form and Zod]] · [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Web Accessibility WCAG 2.2 AA]] · [[TypeScript and React Patterns for Websites]]
- [[File Storage and CDNs]] · [[Sync Engines for Local-First Apps - Server Side]] · [[Sync and Conflict Resolution as Architecture]] · [[Undo Redo and Command History]]
- [[Search and Analytics at Scale]] · [[Transactional Email for Apps]] · [[Notification System Backend - Inbox, Preferences and Fan-out]]
- [[Static Sites, Docs and Blogs]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Algorithms for App Developers - Search, Text and Diff]]
