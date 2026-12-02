---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, teardown, design-tools, creative-tools, collaboration, templates]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of design and creative tools (Figma, Canva, Affinity by Canva, Procreate, Photopea, Blender, Aseprite, CapCut cross-reference) covering business models and 2026 prices, the core loop of making things, multiplayer editing, templates and remix, non-destructive editing, plugin ecosystems, AI positioning (Canva and Figma lean in, Procreate pledges no generative AI), a creative-tool quality bar, recipes for live cursors with Yjs, template remix with attribution and a non-destructive layer stack, applied to a web thumbnail maker and a Roblox build-mode game."
use-when: ["building any editor where users make something (graphics, levels, avatars, slides, maps, pixel art)", "adding templates, remix or a community gallery to a creative app", "adding real-time collaboration or live cursors to an editor", "deciding how to price a creative tool or whether to add generative AI", "designing a build or decorate mode inside a game"]
stack: [typescript, yjs, react, postgres, luau, roblox]
level: intermediate
---

# Design and Creative Tool Teardowns

> [!summary] TL;DR
> - **Each tool wins with one structural idea:** Figma = the file lives in the browser and everyone edits it live; Canva = start from a template, never a blank page; Affinity = pro power at zero price (free since late October 2025, funded by Canva's paid AI); Procreate = one-time price, touch-first, and a public "no generative AI" pledge (2024-08); Photopea = Photoshop-compatible in a browser tab with ads; Blender = free, open source, funded by a development fund; Aseprite = cheap, source-available, does one job (pixel art) perfectly.
> - **Templates beat tutorials.** The fastest time-to-wow in creative software is "pick something nearly finished and change it". Canva's whole business is built on that. Copy it in any editor: levels, thumbnails, Discord embeds, Roblox plots.
> - **Multiplayer is a feature, not an architecture rewrite, if you choose CRDTs early.** Live cursors and presence are cheap (Yjs awareness, below); full conflict-free document editing is the expensive part.
> - **Price signals (checked 2026-12-01, mostly third-party):** Figma Professional Full seat $16/mo annual, Dev $12, Collab $3; Canva Pro US$144/yr, Business US$250/yr per person; Procreate about $12.99 one-time; Affinity free with paid Canva AI inside.
> - **AI is a positioning choice, not a default.** Canva and Figma sell AI credits; Procreate turned "no generative AI" into a reason to buy. Decide which audience you serve before adding a "Generate" button ([[AI Features and User Trust Psychology]]).
> - **Never lose work.** Autosave, version history and non-destructive edits are the trust floor for every creative tool; one lost file costs more reviews than any missing feature.

## Use this note when

- You are building an editor of any kind: graphics, thumbnails, slides, maps, levels, avatars, pixel art, Discord embeds, Roblox build modes.
- You want templates, remixing or a community gallery.
- You are adding multiplayer editing, comments or live cursors.
- You need to price a creative tool, or choose whether to add generative AI.
- **Read instead:** plugin development for Figma, Blender or Roblox Studio → [[Figma, Blender and Roblox Studio Plugins Build Guide]]; text editors → [[Rich Text and Markdown Editors on the Web]]; sync engines → [[Sync Engines for Local-First Apps - Server Side]] and [[Sync and Conflict Resolution as Architecture]]; undo design → [[Undo Redo and Command History]]; video editors (CapCut, Clipchamp, Descript) → [[Consumer and Cool App Teardowns]] and [[Creator and Streaming Tool Teardowns]]; pixel-art tooling as a user → [[Pixel Art and 2D Sprite Tools - Aseprite, Pixelorama, Spine and Sprite Sheets]].

**Block order:** What it is · Who uses it · Business model & price · Core loop · Hook features (with psychology) · Onboarding · UI look · Tech/platform · What to steal · What to avoid. Marks: (v) official page, (3p) third-party, (gk) general knowledge, **unverified**. Checked 2026-12-01.

---

## Comparison table

| Tool | Platform | Business model (2026) | Core hook | Collaboration | AI stance | Best lesson |
|---|---|---|---|---|---|---|
| Figma | Browser + desktop wrapper | Per-seat SaaS: Full/Dev/Collab seats; free Starter (3p) | Multiplayer canvas + components | Live, built in | Leans in (Figma AI, Make, credits) | Put the file in the cloud and make sharing a link |
| Canva | Browser, mobile, desktop | Freemium; Pro and Business subscriptions (3p) | Templates for every format | Live + comments | Leans in (Magic Studio) | Never show a blank page |
| Affinity by Canva | Windows, macOS (iPad later, 3p) | Free app; Canva paid plans unlock AI tools inside (3p) | Pro vector/photo/layout in one app | File-based | AI only for Canva subscribers | Free pro tool as a funnel to a paid platform |
| Procreate | iPad (Dreams for animation) | One-time purchase (~$12.99, 3p) | Brushes + touch feel | None (single user) | **Pledged no generative AI** (2024-08, 3p) | Values as a feature; one price, no subscription |
| Photopea | Browser | Free with ads; small premium removes ads (gk) | Opens PSD/XCF/Sketch files in a tab | None | Minimal | Compatibility with the incumbent's file format is a growth engine |
| Blender | Windows, macOS, Linux | Free, open source (GPL); Development Fund donations (gk) | Everything 3D in one app | File-based; add-ons | Community add-ons | A free tool can win with community and a fund |
| Aseprite | Windows, macOS, Linux | Paid on Steam/itch, source available to compile (gk) | Pixel art + animation timeline | None | None | Niche + cheap + perfect beats general |

---

## Figma

**What it is.** A browser-first interface design tool with a shared canvas, components and variants, auto layout, prototyping, Dev Mode for engineers, FigJam whiteboards, Slides, Sites and AI features (Figma Make) (gk). The desktop app is a wrapper around the same web app.

**Who uses it.** Product designers, developers in Dev Mode, PMs and marketers in FigJam and Slides, students on the free plan.

**Business model & price.** Seat-based since the 2025 billing change (v: Figma help "Updates to Figma's pricing, seats, and billing experience"). Professional (annual, per month): **Full $16, Dev $12, Collab $3**; Organization: Full $55, Dev $25, Collab $5; Enterprise: Full $90, Dev $35, Collab $5; Starter free (3p, several 2026 pricing guides agree). AI features draw on credits (3p). The seat split is the lesson: viewers and commenters pay little or nothing; makers pay most.

**Core loop.** Open file from a link → see who's here (avatars, cursors) → edit or comment → share link → others join. The share link is both the collaboration tool and the growth loop: every review invites a new user into the product.

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| Live multiplayer cursors | You see colleagues working; the file feels alive | Social presence; reduces "is this the latest version?" anxiety |
| Share = a URL | No export, no attachments | Removes friction (Fogg ability); viral loop |
| Components and variants | Change once, update everywhere | Competence; leverage |
| Auto layout | Designs behave like real UI | Feels like a superpower; lowers the gap between design and code |
| Community files and plugins | Start from someone's kit | Reciprocity; templates lower the blank-page cost |
| Dev Mode | Developers get specs and code snippets | Shrinks hand-off friction; a separate paid seat type |
| Comments pinned to the canvas | Feedback lives where the problem is | Context reduces misunderstanding |
| Version history | Named versions and restore | Safety; people experiment more when undo is unlimited |

**Onboarding.** Pick a role (designer, developer, other) → start a file or open a template → short tooltips on frame, shape, text. The real onboarding is being invited to a file by someone else: you arrive inside real work.

**UI look.** Grey-white chrome around a large canvas; layers left, properties right, toolbar at the bottom in the newer UI (UI3, 2024–2025, gk). Panels resizable and collapsible; the canvas is the hero.

**Tech/platform (gk).** C++ rendering engine compiled to WebAssembly drawing on WebGL (and a move to WebGPU reported, **unverified**), a custom multiplayer server, and a document model where the server is authoritative and clients send property changes. Figma's engineering blog describes a CRDT-inspired but server-ordered approach rather than a pure CRDT.

**What to steal**
- The **link is the product**: open-in-browser, view-only by default, "request edit access" for more.
- **Seat types by role** (maker, reviewer, developer) instead of one price.
- **Presence** (avatars, cursors, "following" a colleague's view) even if full co-editing comes later.
- **Components** as reusable "prefabs" in any editor (level pieces, UI blocks, embed snippets).

**What to avoid**
- Seat audits that surprise customers with a bill; Figma's 2025 billing change was followed by help pages explaining approval flows, which tells you it confused people (gk).
- Shipping AI features that generate output too close to existing apps; Figma paused "Make Designs" in 2024 after it produced a near-copy of Apple's Weather app (gk, widely reported).

---

## Canva

**What it is.** A template-first design tool for non-designers: social posts, presentations, documents, videos, print, websites, whiteboards, with a large asset library and Magic Studio AI tools (gk).

**Who uses it.** Small businesses, teachers, students, marketers, creators; a large education programme (free for schools, gk).

**Business model & price.** Freemium. **Canva Pro US$144/year** for one person (US$18 monthly); **Business US$250/year per person**, replacing the old Teams plan after the 2024-09 per-seat change (3p: canva.com/pricing as summarised by several 2026 guides; TechCrunch 2024-09-03 on the Teams price rise). Regional prices differ.

**Core loop.** Search for a format ("YouTube thumbnail") → pick a template → swap text and photo → download or share → come back next week for the next post. Each format is a new entry point from search engines.

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| Template for every format and size | You never start blank | Removes the hardest step; endowed progress |
| Search-first home | Type what you need | Matches intent; SEO landing pages per format |
| Brand Kit (Pro) | Logo, colours, fonts one click away | Consistency; switching cost once set up |
| Background remover (Pro) | One click result that used to need skill | Magic moment; strong upgrade trigger |
| Resize to other formats (Pro) | One design → many platforms | Leverage; saves real time |
| Premium elements with a crown badge | You see what Pro unlocks inside your work | Loss aversion when removing it; honest preview |
| Content planner and scheduling | Publish from Canva | Habit cue tied to posting schedule |

**Onboarding.** "What will you use Canva for?" (personal, small business, education…) → home filled with relevant templates. A first design can be done in under two minutes.

**UI look.** Friendly purple-teal accents, rounded cards, left rail of tabs (Templates, Elements, Uploads, Text, Apps), canvas centre, simple floating toolbars that change with the selection.

**Tech/platform (gk).** Web app with a large asset CDN, a template marketplace with contributor payouts (Canva Creators), app SDK for third-party apps inside the editor, and acquisitions (Affinity/Serif in 2024, Leonardo.ai in 2024).

**What to steal**
- **Template-first entry:** every format has a starter.
- **Premium items visible in the free editor** with a clear badge and an honest "this needs Pro" at export, never after the user has spent an hour (see [[Paywalls and Upgrade Prompts in Desktop Apps]]).
- **Brand kit** = saved preferences that make the tool personal and sticky.

**What to avoid**
- Pricing changes that hit existing teams hard; the 2024 Teams change drew public complaints (3p).
- Hiding the "premium" status of an element until download.

---

## Affinity by Canva

**What it is.** The former Serif apps (Affinity Photo, Designer, Publisher) merged into one app and made **free** in late October 2025 (3p: MacRumors 2025-10-31, PetaPixel 2025-10-30; launch date reported as 29–31 October). A free Canva account is needed; Canva AI tools (generative fill, remove background, expand) inside Affinity need a paid Canva plan (3p).

**Who uses it.** Designers and photographers who wanted a non-subscription alternative to Adobe; hobbyists who now get it for free.

**Business model.** Loss-leader: the pro app is free; the money comes from Canva subscriptions and AI usage (3p: Tedium 2025-10-30 analysis). Previous owners of paid licences were reportedly not refunded and the old apps remain usable (**unverified**).

**What to steal.** Using a free, high-quality tool to grow a paid platform; one app with switchable "studios" (photo, vector, layout) instead of three apps.

**What to avoid.** Requiring an account for a previously offline, one-time-purchase app annoyed part of the audience (3p forum coverage). If you change a business model, tell existing buyers exactly what they keep.

---

## Procreate

**What it is.** An iPad painting and illustration app with a famous brush engine, Apple Pencil feel, time-lapse replay, and a separate animation app (Procreate Dreams) (gk).

**Business model & price.** **One-time purchase** (about $12.99 in the US App Store, 3p reports from 2024; regional prices differ). No subscription.

**The AI pledge.** In **August 2024** Procreate publicly stated it will not add generative AI to its products, framing it as protecting artists' ownership and privacy (3p: MacRumors, 9to5Mac, Fast Company, 2024-08-19/20). It covers generative AI, not all machine learning. It is a company position, not a legal guarantee.

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| Brush feel and low latency | Drawing feels like paper | Competence and sensory pleasure |
| Time-lapse replay export | Every painting makes a shareable video | Share loop; pride (IKEA effect) |
| Brush imports (.brushset) | Community sells and shares brushes | Creator economy outside the app |
| Gestures (two-finger undo) | Fast, invisible UI | Flow; fewer interruptions |
| One price | No renewal anxiety | Trust; autonomy |

**What to steal.** Time-lapse/replay as a free share artefact (it works for pixel art, levels, builds); a clear values statement when your audience cares (artists and AI); one-time pricing for tools people use for years.

**What to avoid.** Being single-platform forever; Procreate's iPad-only focus is a moat but leaves Windows users to competitors.

---

## Photopea

**What it is.** A one-developer (gk) browser image editor that looks and behaves like Photoshop and opens PSD, XCF, Sketch, XD and more.

**Business model.** Free with ads; a low-cost premium account removes ads (gk; price **unverified**).

**Why it works.** Compatibility with the incumbent's file format means anyone sent a PSD can open it without installing anything; familiar layout means zero learning. Runs locally in the browser (files are not uploaded, per the site, gk).

**What to steal.** Open the files your users already have. Make "drop a file on the page" the onboarding. A small, clear ad-removal tier.

**What to avoid.** Heavy ad layouts on small screens; Photopea's ads are tolerated because the tool is excellent and free.

---

## Blender

**What it is.** Free, open-source 3D suite (modelling, sculpting, animation, rendering, video editing, scripting in Python) (gk).

**Business model.** GPL; funded by the Blender Development Fund (individual and corporate members), grants and Blender Studio subscriptions (gk). Version cadence: regular releases with LTS versions (gk; check blender.org for the current LTS).

**Hook features.** Everything in one app; Python add-ons; a huge tutorial community ("the donut tutorial" as a rite of passage, gk); Geometry Nodes for procedural work.

**What to steal.** A **rite-of-passage first project** (one famous tutorial everyone does) makes the community teach the product. Add-on markets (Blender Market/Superhive) let others earn from your platform.

**What to avoid.** Blender's pre-2.8 UI was famously hostile; the 2.8 redesign (2019) showed that a big UX overhaul can grow a tool's audience (gk).

---

## Aseprite

**What it is.** A pixel-art and sprite-animation editor: layers, frames, onion skin, tags, palettes, tilemaps, Lua scripting (gk).

**Business model.** Paid on Steam and itch.io (about $20, **unverified**), with source code available under a source-available licence for people who compile it themselves (gk).

**What to steal.** Doing **one job perfectly** for a clear niche (pixel art + animation), a low price and a Steam listing (reviews, updates and workshop-style discovery).

---

## CapCut (cross-reference)

Full teardown in [[Consumer and Cool App Teardowns]]. The relevant lesson here: **templates tied to trends**. A template is a remix of a trending video's timing; the feed of templates is the discovery engine.

---

## Cross-cutting patterns

| Pattern | Seen in | What it does | Copy it as |
|---|---|---|---|
| Template-first start | Canva, Figma Community, CapCut | Removes the blank page | A gallery of finished starting points in your editor |
| Share link with roles | Figma, Canva | Collaboration and growth in one | View / comment / edit links with expiry |
| Presence (avatars, cursors) | Figma, Canva, FigJam | Makes work feel live | Yjs awareness or a presence channel |
| Components / instances | Figma, Blender (linked data) | Edit once, update everywhere | Prefabs, symbols, blueprints |
| Non-destructive edits | Affinity live filters, Figma properties | Experiment without fear | Store edits as data, render on demand |
| Unlimited undo + version history | All of them | Safety | Command history + named snapshots |
| Replay/time-lapse | Procreate | Free share artefact | Record operations, replay as video/GIF |
| Plugin/add-on API | Figma, Blender, Canva Apps, Aseprite Lua | Community extends the tool | A sandboxed plugin API ([[Plugin and Extension Architectures]]) |
| Visible premium items | Canva | Honest upsell inside the work | Badge + "Pro" at the point of use |
| Format compatibility | Photopea | Users arrive with files | Import the competitor's format |

---

## Business model decision guide

| If your creative tool… | Model that fits | Example |
|---|---|---|
| Is used daily by teams that review each other's work | Per-seat SaaS with cheap reviewer seats | Figma |
| Serves non-designers who make many small things | Freemium + template/asset library subscription | Canva |
| Is a pro tool for individuals who keep it for years | One-time purchase, paid major upgrades | Procreate, Aseprite |
| Needs reach more than revenue, funded elsewhere | Free (funnel to a paid platform) | Affinity |
| Has heavy AI compute | Subscription with usage credits; free tier without AI | Canva, Figma AI |
| Is a hobby/open-source project | Free + donations/fund, paid hosted extras | Blender |
| Lives in a browser and earns from traffic | Free with ads + ad-free tier | Photopea |

For pricing mechanics, read [[Pricing Models for Desktop Utilities]], [[Subscriptions vs One-Time vs Lifetime Deals]] and [[Free vs Pro Feature Splits]].

---

## Build recipe 1: live cursors and presence with Yjs (TypeScript)

Not run — check before use. Uses `yjs` 13.x and `y-websocket` (client provider); check current package versions on npm. Presence lives in the awareness protocol, which is not stored in the document.

```ts
// presence.ts — live cursors and "who's here" for any canvas editor
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";

export type Presence = {
  user: { id: string; name: string; colour: string };
  cursor: { x: number; y: number } | null;   // canvas coordinates, not screen
  selection: string[];                         // ids of selected objects
  viewport?: { x: number; y: number; zoom: number };
};

export function connectPresence(docId: string, me: Presence["user"], serverUrl: string) {
  const doc = new Y.Doc();
  const provider = new WebsocketProvider(serverUrl, docId, doc);
  const awareness = provider.awareness;

  awareness.setLocalState({ user: me, cursor: null, selection: [] } satisfies Presence);

  // Throttle cursor updates to ~20 per second to keep traffic low.
  let pending: { x: number; y: number } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  function moveCursor(x: number, y: number) {
    pending = { x, y };
    if (timer) return;
    timer = setTimeout(() => {
      awareness.setLocalStateField("cursor", pending);
      timer = null;
    }, 50);
  }

  function setSelection(ids: string[]) {
    awareness.setLocalStateField("selection", ids);
  }

  function others(): Presence[] {
    const list: Presence[] = [];
    awareness.getStates().forEach((state, clientId) => {
      if (clientId !== doc.clientID && state.user) list.push(state as Presence);
    });
    return list;
  }

  function onChange(cb: (people: Presence[]) => void) {
    const handler = () => cb(others());
    awareness.on("change", handler);
    return () => awareness.off("change", handler);
  }

  // Hide my cursor when the tab is hidden, so others don't see a frozen pointer.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) awareness.setLocalStateField("cursor", null);
  });

  return { doc, provider, moveCursor, setSelection, others, onChange,
           disconnect: () => provider.destroy() };
}
```

```tsx
// Cursors.tsx — render other people's cursors over the canvas
import { useEffect, useState } from "react";
import type { Presence } from "./presence";

export function Cursors({ subscribe, toScreen }: {
  subscribe: (cb: (p: Presence[]) => void) => () => void;
  toScreen: (x: number, y: number) => { left: number; top: number };
}) {
  const [people, setPeople] = useState<Presence[]>([]);
  useEffect(() => subscribe(setPeople), [subscribe]);
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {people.filter(p => p.cursor).map(p => {
        const pos = toScreen(p.cursor!.x, p.cursor!.y);
        return (
          <div key={p.user.id} style={{ position: "absolute", ...pos, transition: "left 80ms linear, top 80ms linear" }}>
            <svg width="16" height="16" viewBox="0 0 16 16"><path d="M0 0 L0 12 L4 9 L7 15 L9 14 L6 8 L11 8 Z" fill={p.user.colour} /></svg>
            <span style={{ background: p.user.colour, color: "#fff", fontSize: 11, padding: "1px 6px", borderRadius: 4 }}>{p.user.name}</span>
          </div>
        );
      })}
    </div>
  );
}
```

Notes: store cursor positions in **canvas** coordinates so zoom and pan differ per person; pick user colours from a fixed palette with enough contrast; announce joins/leaves to screen readers in a polite live region, not each cursor move. For the server side and auth, see [[API Styles and Realtime]] and [[Sync Engines for Local-First Apps - Server Side]].

---

## Build recipe 2: template remix with attribution (PostgreSQL + TypeScript)

Not run — check before use. A "Use this template" action copies a published design into the user's workspace, keeps a link to the original, and counts remixes for the gallery.

```sql
-- Templates and remix lineage
create table designs (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null,
  title         text not null,
  body          jsonb not null,               -- the document (objects, layers)
  format        text not null,                -- 'yt-thumbnail', 'discord-banner', ...
  is_template   boolean not null default false,
  is_published  boolean not null default false,
  remixed_from  uuid references designs(id) on delete set null,
  remix_count   integer not null default 0,
  licence       text not null default 'remix-allowed', -- 'remix-allowed' | 'view-only'
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index designs_gallery on designs (format, remix_count desc) where is_template and is_published;
```

```ts
// remix.ts — copy a template into the caller's workspace
import { Pool } from "pg";
const pool = new Pool();

export async function remixTemplate(templateId: string, userId: string) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const { rows } = await client.query(
      `select id, title, body, format, licence from designs
        where id = $1 and is_template and is_published for update`, [templateId]);
    const t = rows[0];
    if (!t) throw new Error("Template not found");
    if (t.licence !== "remix-allowed") throw new Error("This template cannot be remixed");

    const copy = await client.query(
      `insert into designs (owner_id, title, body, format, remixed_from)
       values ($1, $2, $3, $4, $5) returning id`,
      [userId, `${t.title} (copy)`, t.body, t.format, t.id]);

    await client.query(`update designs set remix_count = remix_count + 1 where id = $1`, [t.id]);
    await client.query("commit");
    return copy.rows[0].id as string;
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}
```

Show "Remixed from *Title* by *creator*" in the copy's info panel. Rank the gallery by recent remixes (last 7 days) rather than all-time to keep it fresh. If templates include fonts or images, check the licences allow redistribution.

---

## Build recipe 3: non-destructive layer stack (TypeScript)

Not run — check before use. Edits are stored as data and applied at render time, so users can change or remove any step later.

```ts
// layers.ts — non-destructive adjustments rendered on demand (Canvas 2D)
export type Adjustment =
  | { kind: "brightness"; amount: number }      // -1..1
  | { kind: "blur"; radius: number }            // px
  | { kind: "tint"; colour: string; strength: number };

export type Layer = {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;                // 0..1
  source: HTMLImageElement | HTMLCanvasElement;
  x: number; y: number; scale: number;
  adjustments: Adjustment[];      // applied in order, never baked in
};

function filterString(adjs: Adjustment[]): string {
  return adjs.map(a =>
    a.kind === "brightness" ? `brightness(${1 + a.amount})` :
    a.kind === "blur" ? `blur(${a.radius}px)` : ""
  ).filter(Boolean).join(" ") || "none";
}

export function render(ctx: CanvasRenderingContext2D, layers: Layer[]) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const layer of layers) {
    if (!layer.visible) continue;
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.filter = filterString(layer.adjustments);
    const w = layer.source.width * layer.scale, h = layer.source.height * layer.scale;
    ctx.drawImage(layer.source, layer.x, layer.y, w, h);
    for (const a of layer.adjustments) {
      if (a.kind === "tint") {
        ctx.filter = "none";
        ctx.globalCompositeOperation = "source-atop";
        ctx.globalAlpha = a.strength;
        ctx.fillStyle = a.colour;
        ctx.fillRect(layer.x, layer.y, w, h);
      }
    }
    ctx.restore();
  }
}
```

Pair with a command history so each adjustment change is undoable ([[Undo Redo and Command History]]). For large images, render a downscaled preview while dragging sliders and the full size on release.

---

## What great looks like (creative-tool quality bar)

- [ ] A first result in **under 2 minutes** from a template, without an account if possible.
- [ ] **Autosave** within 2 seconds of a change, with visible "Saved" state; no work lost after a crash or tab close.
- [ ] **Unlimited undo** in the session and **version history** (at least 30 days or 50 named versions) with restore.
- [ ] Edits are **non-destructive** where it matters (filters, effects, layout), so users can change their mind.
- [ ] Sharing is a **link with roles** (view / comment / edit) and expiry; view-only by default.
- [ ] Export presets for the formats users post to (sizes, file types), with a preview of what the export will look like.
- [ ] Premium items are **labelled before use**; nothing paid is discovered only at export.
- [ ] Keyboard shortcuts for the top 20 actions; a command palette or searchable menu for the rest.
- [ ] Works at 60 fps when panning/zooming a typical document; large documents degrade gracefully.
- [ ] Clear AI policy: what is generated, what data trains what, and a way to work without AI.
- [ ] Accessibility: canvas content has an outline/layers view usable with a keyboard and screen reader.

---

## Worked example: a web thumbnail maker for YouTubers and Roblox developers

**Idea.** A browser tool that makes YouTube thumbnails, Roblox game icons and thumbnails, and Discord server banners.

**Steal and adapt**

| Stolen from | Hook | Adapted spec |
|---|---|---|
| Canva | Template-first | Home asks "What are you making?" → YouTube thumbnail (1280×720), Roblox icon (512×512), Roblox thumbnail (1920×1080), Discord banner (960×540). Each opens a gallery of 30 starters. |
| Figma | Share link + comments | "Share for feedback" link: viewers can drop pinned comments, no account needed; owner sees them on the canvas. |
| Procreate | Replay | "Make-of" replay: record operations and export a 10-second GIF of the thumbnail being built (free share artefact). |
| Photopea | Open what they have | Drop a PSD or PNG layers zip to import. |

**Feature spec (v1).**
1. Templates per format, ranked by remixes this week (recipe 2).
2. Non-destructive text effects (outline, shadow, glow) and image adjustments (recipe 3).
3. Safe-area overlays: YouTube timestamp corner, Roblox icon rounded mask, Discord banner crop.
4. Export: PNG at exact size, plus a "small preview" check showing the thumbnail at 168×94 (how it looks in a sidebar).
5. Pricing: no watermarks (a watermark on a thumbnail hurts the user's own channel). Free = full-quality export and the free template set; Pro = brand kit, background remover, unlimited premium templates and an A/B variant set (three versions of one thumbnail for YouTube's thumbnail test).

**Metrics.** Time to first export (target median under 3 minutes), export rate per new user (target 40%+ in session one), week-2 return (creators post weekly).

---

## Worked example 2: a "build and decorate" mode in a Roblox game

**Idea.** A Roblox home/plot game where players decorate a plot. Treat the build mode as a creative tool.

**Steal and adapt**

| Stolen from | Hook | Adapted spec |
|---|---|---|
| Canva templates | Never start blank | New players pick one of 6 starter layouts ("Cosy cabin", "Neon arcade"…); every item is movable. |
| Figma components | Edit once, update everywhere | "Blueprints": save a group of furniture as a blueprint and place copies; editing the blueprint offers to update all copies. |
| Figma presence | Live collaboration | Friends can be given "Build" permission on your plot; show their name tag over the item they are moving. |
| Procreate replay | Share artefact | "Build replay": the server records placement events; a viewer replays them at 10× speed in the plot (good for TikTok clips). |
| Canva visible premium | Honest upsell | Premium furniture shows a Robux badge in the catalogue; placing it in preview is allowed, buying happens in the catalogue, never mid-build. |

**Luau sketch — blueprint data and server-validated placement.** Not run — check before use.

```lua
--!strict
-- ServerScriptService/BlueprintService.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

type ItemPlacement = { itemId: string, offset: CFrame }
type Blueprint = { id: string, name: string, items: { ItemPlacement } }

local MAX_ITEMS_PER_BLUEPRINT = 40
local MAX_BLUEPRINTS = 20

local Catalog = require(ReplicatedStorage.Shared.Catalog)      -- itemId -> { model: Model, owned: (Player) -> boolean }
local Plots = require(script.Parent.PlotService)                -- returns plot bounds and permission checks

local BlueprintService = {}
local blueprintsByUser: { [number]: { Blueprint } } = {}

function BlueprintService.save(player: Player, name: string, items: { ItemPlacement }): (boolean, string?)
	local list = blueprintsByUser[player.UserId] or {}
	if #list >= MAX_BLUEPRINTS then return false, "Blueprint limit reached" end
	if #items == 0 or #items > MAX_ITEMS_PER_BLUEPRINT then return false, "Too many items" end
	for _, it in items do
		if not Catalog[it.itemId] then return false, "Unknown item" end
	end
	table.insert(list, { id = tostring(os.clock()), name = string.sub(name, 1, 30), items = items })
	blueprintsByUser[player.UserId] = list
	return true, nil
end

function BlueprintService.place(player: Player, blueprintId: string, origin: CFrame): (boolean, string?)
	if not Plots.canBuild(player, origin.Position) then return false, "No build permission here" end
	local list = blueprintsByUser[player.UserId]
	if not list then return false, "No blueprints" end
	for _, bp in list do
		if bp.id == blueprintId then
			for _, it in bp.items do
				local entry = Catalog[it.itemId]
				if not entry.owned(player) then return false, "You don't own every item in this blueprint" end
				local target = origin * it.offset
				if not Plots.insideBounds(player, target.Position) then return false, "Blueprint doesn't fit" end
			end
			for _, it in bp.items do
				Plots.spawnItem(player, it.itemId, origin * it.offset)
			end
			return true, nil
		end
	end
	return false, "Blueprint not found"
end

Players.PlayerRemoving:Connect(function(p) blueprintsByUser[p.UserId] = nil end)
return BlueprintService
```

Persist blueprints with the player's profile ([[DataStores, Session Locking and ProfileStore]]); validate everything on the server ([[Client-Server Architecture and Remote Security]]); see [[Building and Placement Systems in Roblox]] for grid snapping and collision checks.

---

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Building a full CRDT co-editing engine for v1 | Months of work for a feature few users need on day one | Ship presence + comments + autosave first; add co-editing when teams ask |
| Opening on a blank canvas | Highest-friction first screen in creative software | Template gallery or "start from an example" |
| Baking filters into pixels | Users can't change their mind; undo becomes memory-heavy | Store adjustments as data and render on demand |
| Watermarking free exports of things users post publicly | Hurts the user's own brand; drives them away | Limit premium assets or volume, not the quality of their own work |
| Adding a "Generate with AI" button by default | Some creative audiences reject it; legal and licence questions | Decide the stance; label AI output; offer a no-AI mode |
| Storing cursor positions in screen pixels | Breaks when people zoom differently | Canvas coordinates, converted per viewer |
| Template gallery sorted by all-time popularity | Same 10 templates forever | Rank by recent remixes and freshness |
| Forgetting font and asset licences in templates | Redistribution may break licences | Use OFL/commercial-safe fonts and assets; store licence per asset |

---

## Pitfalls

- **Lost work** is the one-star review that never goes away. Autosave locally (IndexedDB) before the network round-trip.
- **Export surprises:** colours shift between canvas and export (colour profiles), text renders differently; test exports on the target platform.
- **Performance cliffs:** documents with thousands of objects; virtualise the layers panel, cull off-screen objects, and use a spatial index for hit testing.
- **Seat billing confusion:** if you charge per editor, show who counts as an editor before the bill, and let admins approve upgrades.
- **Plugin security:** plugins can read documents; sandbox them and ask for scoped permissions ([[Plugin and Extension Architectures]]).
- **Children's content:** galleries and comments need moderation if minors use the tool ([[Community and Moderation Psychology]]).

## FAQ

**Do I need real-time collaboration?** Only if users regularly work on the same file at the same time. Presence and comments cover most "collaboration" needs.

**Yjs or Automerge?** Both are mature CRDT libraries; Yjs is common for editors with many small updates and has wide provider support; Automerge has a strong document-history model. Pick by ecosystem fit (**unverified** comparison; benchmark with your data).

**Should a creative tool be a subscription?** If it has ongoing costs (cloud, AI, asset library) or team features, yes. A single-user offline tool sells well as a one-time purchase.

**How many templates do I need at launch?** Enough that each format has 10–30 good starters; quality beats quantity.

**Can I import PSD files?** Libraries exist (for example `ag-psd` for JavaScript, gk); test with real-world files, which often use features libraries don't support.

**Should I let users sell templates?** Later. First prove people remix templates at all; marketplaces add payouts, tax and moderation work ([[UGC Item Creation and Selling]] shows the Roblox side).

**How do I add AI without upsetting artists?** Make it optional, label generated content, don't train on user files without opt-in, and keep a fully manual path.

## Unverified / changes fast

- Figma seat prices are from several 2026 third-party pricing guides that agree with each other; check figma.com/pricing.
- Canva prices are US prices summarised from canva.com/pricing by third parties; regional prices differ.
- Affinity's free launch date (29–31 October 2025 depending on source), iPad availability and treatment of earlier licence owners are third-party reports.
- Procreate's price (~$12.99) is from 2024 coverage; check the App Store.
- Photopea premium price, Aseprite price, Figma's rendering details and the "Make Designs" pause are general knowledge (gk).
- `yjs`/`y-websocket` API usage is from general knowledge of v13; check the current docs.

## Real-world references

- [[Reference Repos - Developer Tools, Editors and AI Apps]] — editors with open source code.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how editors structure documents and undo.
- [[Algorithms for Images, Audio and Media]] — image processing basics behind filters.
- Figma engineering blog posts on multiplayer (figma.com/blog, gk).
- Yjs documentation (docs.yjs.dev, gk).

## Sources

- Figma pricing and seats: help.figma.com "Updates to Figma's pricing, seats, and billing experience"; activepieces.com/blog/figma-pricing-2026-plans-seats-and-billing-costs; saascrmreview.com/figma-pricing (checked 2026-12-01 via search).
- Canva pricing: canva.com/pricing (via search summary); piktochart.com/blog/canva-pricing-2026-costs-raised; techcrunch.com/2024/09/03/canva-has-increased-prices-for-its-teams-product (checked 2026-12-01).
- Affinity free: macrumors.com/2025/10/31/canva-relaunches-affinity-free-app; petapixel.com/2025/10/30/…; tedium.co/2025/10/30/canva-affinity-free-loss-leader-strategy; techradar.com (checked 2026-12-01).
- Procreate pledge: macrumors.com/2024/08/19/procreate-condemns-ai; 9to5mac.com/2024/08/19/…; fastcompany.com/91175385/procreate-no-generative-ai (checked 2026-12-01).
- Everything marked (gk) is general knowledge, not checked on 2026-12-01.

## Related

- [[App Teardowns MOC]] · [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]] · [[Delight and Polish Details]] · [[Onboarding Patterns That Work]]
- [[Developer Platform and SaaS Teardowns]] · [[AI App Teardowns]] · [[Consumer and Cool App Teardowns]] · [[Creator and Streaming Tool Teardowns]]
- [[Figma, Blender and Roblox Studio Plugins Build Guide]] · [[Rich Text and Markdown Editors on the Web]] · [[Undo Redo and Command History]] · [[Plugin and Extension Architectures]]
- [[Collection, Customisation and Ownership Psychology]] · [[AI Features and User Trust Psychology]] · [[Free vs Pro Feature Splits]]
