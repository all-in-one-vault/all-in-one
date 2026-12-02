---
created: 2026-12-01
updated: 2026-12-01
tags: [tools, diagrams, documentation, mermaid, excalidraw, drawio, d2, tldraw, plantuml, c4]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "Which diagram and whiteboard tool to use for architecture, flows, data models and game systems (Mermaid, D2, PlantUML, Structurizr/LikeC4, Excalidraw, draw.io, tldraw, FigJam), with checked licences and versions, diagrams-as-code examples an AI can write, CI rendering to SVG, and the licence traps when embedding a whiteboard SDK in your own app."
use-when: ["documenting the architecture, data model or message flow of an app, bot, game or extension", "choosing a diagrams-as-code tool that renders on GitHub and in Obsidian", "rendering diagrams to SVG in CI for a docs site", "embedding a whiteboard or diagram editor inside your own product", "asking an AI to draw a diagram it can keep up to date"]
stack: [mermaid, d2, plantuml, excalidraw, drawio, tldraw, react, github-actions, obsidian]
level: beginner
verified: 2026-12-01
---

# Diagram and Whiteboard Tools - Mermaid, Excalidraw, draw.io, D2 and tldraw

Diagrams that live next to the code stay true; diagrams in a forgotten whiteboard rot. This note picks the tool per job, gives copy-paste diagrams-as-code an AI can generate and update, renders them in CI, and covers embedding a canvas in your own product. What to *write* around diagrams (ADRs, READMEs, specs) is in [[Architecture Decision Records]], [[Documentation for Solo Products]] and [[One-Page Spec Template]].

> [!summary] TL;DR
> - **Default for docs: Mermaid** (MIT, `mermaid` 12.4.1 on npm, 2026-12-01). It renders natively in **GitHub Markdown** and **Obsidian**, and AIs write it well. Use it for flowcharts, sequence, state, ER, class, Gantt and simple architecture.
> - **Bigger architecture diagrams as code: D2** (MPL-2.0, active 2026-12-01; free layouts dagre and ELK, TALA is the separate premium engine) or **C4 tools**: **Structurizr** (Apache-2.0) and **LikeC4** (MIT). **PlantUML** (GPL-3.0 main repo) for teams already on it.
> - **Hand-drawn whiteboard: Excalidraw** (MIT, `@excalidraw/excalidraw` 0.18.1; free at excalidraw.com, **Excalidraw+ US$6/user/month**). **Precise boxes-and-lines GUI: draw.io / diagrams.net** (Apache-2.0 core; free; files are XML you can commit).
> - **Embedding a canvas in your product:** Excalidraw (MIT) or **React Flow / xyflow** (MIT, node editors) are safe for closed-source paid apps. **tldraw SDK** (v5.6.2) uses its **own licence**: a free hobby licence or a 100-day trial; **production use needs a commercial licence** (value-based pricing).
> - **Rule:** diagrams-as-code in the repo (`docs/diagrams/*.mmd`, `*.d2`), rendered to SVG in CI, linked from the README. Whiteboard files (`.excalidraw`, `.drawio`) are committed too.

## Use this note when
- You need an architecture, flow, sequence, state or data-model diagram for an app, Discord bot, browser extension, game or SaaS.
- You want an AI to produce a diagram that you can diff and update in PRs.
- A docs site, README or Obsidian vault needs diagrams that render without screenshots.
- A product feature needs a whiteboard, flow editor or node graph.

Read something else when:
- UI mock-ups and prototypes → [[Design & Prototyping Tools]].
- Charts of data (bar, line, dashboards) → [[Data Visualisation and Chart Design]] and [[Data Tables, Filters and Dashboards in React]].
- What architecture to choose (not how to draw it) → [[Architecture Styles for Small Apps]] and [[Software Architecture MOC]].
- Docs site generators (Astro Starlight, Docusaurus, MkDocs) → [[Static Sites, Docs and Blogs]].

## Tool map (checked 2026-12-01)

### Diagrams as code

| Tool | Licence (repo) | Current version / activity | Renders in | Best for | Watch out |
|---|---|---|---|---|---|
| **Mermaid** | MIT (`mermaid-js/mermaid`) | npm `mermaid` 12.4.1, `@mermaid-js/mermaid-cli` 12.2.0; last commit 2026-12-01 | GitHub, GitLab, Obsidian, Notion, many docs generators, VS Code preview | Flowchart, sequence, class, state, ER, Gantt, journey, mindmap, C4 (experimental), architecture (beta) | Auto-layout gets messy past ~30 nodes; renderer differences between GitHub's and your docs site's Mermaid versions |
| **D2** (Terrastruct) | MPL-2.0 (`terrastruct/d2`) | Last commit 2026-12-01 | CLI → SVG/PNG/PDF; playground; plugins | Large architecture diagrams, nested containers, themes, sketch mode, animated multi-board diagrams | Not rendered natively by GitHub; layout engines: dagre (default), ELK, TALA (premium, separate licence, **unverified** price) |
| **PlantUML** | GPL-3.0 in main repo (other licence editions exist, **unverified** details) | Last commit 2026-11-30 | Server/CLI → SVG/PNG; GitLab, many IDE plugins | Full UML (sequence, activity, component, deployment), mature | Needs Java (or a server); GPL for embedding the tool |
| **Structurizr** (DSL) | Apache-2.0 (`structurizr/java`, last commit 2026-02-01) | Activity slowed in 2026 | Structurizr Lite/cloud, exporters to Mermaid/PlantUML | C4 model: one model, many views | Check the current product split (Lite, on-prem, cloud) |
| **LikeC4** | MIT (`likec4/likec4`) | Last commit 2026-11-29 | Own renderer, VS Code extension, static site export | C4-style architecture-as-code with live preview | Younger than Structurizr |
| **Graphviz** (DOT) | EPL | Stable | CLI | Dependency graphs generated by scripts | Dated look; manual styling |
| **Kroki** | MIT (**unverified**) | — | HTTP service rendering Mermaid, D2, PlantUML, Graphviz, etc. | One renderer for many syntaxes in docs pipelines | Self-host it for private diagrams; public instance sees your diagram text |

### GUI and whiteboard tools

| Tool | Licence | Price | Files | Best for | Watch out |
|---|---|---|---|---|---|
| **Excalidraw** | MIT (`excalidraw/excalidraw`, last commit 2026-12-01) | Free at excalidraw.com (one scene, unlimited collaborators, end-to-end encrypted sharing, 10 AI requests/day); **Excalidraw+** US$6/user/month (unlimited scenes, folders, PDF/PPTX export, comments, 100 AI requests/day, MCP and REST APIs in beta) | `.excalidraw` (JSON), PNG/SVG with embedded scene | Hand-drawn system sketches, brainstorming, explainers | Hand-drawn style looks informal in customer-facing docs (it can be switched to "architect" stroke style) |
| **Obsidian Excalidraw plugin** | MIT (community plugin) | Free | `.excalidraw.md` in the vault | Diagrams inside an Obsidian knowledge base | Plugin, not core |
| **draw.io / diagrams.net** (JGraph) | Core `jgraph/drawio` Apache-2.0 (last commit 2026-11-30); `drawio-desktop` repo LICENSE file is GPL-3.0 | Free (web, desktop, VS Code extension, Confluence/Jira apps paid via Atlassian) | `.drawio` / `.drawio.svg` / `.drawio.png` (XML, editable inside the SVG/PNG) | Precise network/cloud/architecture diagrams with shape libraries (AWS, Azure, GCP, Cisco) | Mouse-heavy; AI can't easily edit the XML by hand |
| **tldraw** (tldraw.com app) | App free; SDK under the tldraw licence | tldraw.com free | `.tldr` (JSON) | Fast whiteboarding, AI "make real" style experiments | SDK licence (see below) |
| **FigJam** (Figma) | Proprietary | Figma plans ([[Design & Prototyping Tools]]) | Cloud | Workshops, user flows next to designs | Not version-controlled with code |
| **Obsidian Canvas** | JSON Canvas open format (MIT spec) | Free with Obsidian | `.canvas` | Linking notes, planning boards in a vault | Not a diagram renderer for docs sites |
| **Miro / Lucidchart / Whimsical** | Proprietary | Free tiers + paid (**unverified** 2026 prices) | Cloud | Team workshops, client-facing diagrams | Vendor lock-in; export to SVG/PNG for the repo |

### Libraries for diagram features inside your own app

| Library | Licence | Use for | Notes |
|---|---|---|---|
| **@excalidraw/excalidraw** | MIT | Embedded whiteboard in a React app | 0.18.1 (2026-12-01); import its CSS; lazy-load (large bundle) |
| **React Flow / Svelte Flow (xyflow)** | MIT (**unverified** re-check 2026-12) | Node editors: automation builders, quest/dialogue graphs, pipeline UIs | Paid "Pro" examples exist; the library itself is MIT |
| **tldraw SDK** | tldraw licence (`tldraw` 5.6.2 says "SEE LICENSE IN LICENSE.md") | Infinite canvas with custom shapes, multiplayer sync | Hobby licence free; 100-day trial; **commercial licence required in production**; pricing on request |
| **Mermaid** | MIT | Render user-authored diagrams (e.g. in a notes app or AI chat) | Use `securityLevel: "strict"`; sanitise input |
| **mxGraph / maxGraph** | Apache-2.0 | draw.io-style editors | mxGraph is end-of-life; maxGraph is the community successor (**unverified** activity) |
| **JointJS** | MPL-2.0 core, paid JointJS+ | Diagram editors | Check which features are in the free core |

## Decision guide

| If… | Then… |
|---|---|
| README or PR needs a diagram that renders on GitHub | Mermaid in a fenced ` ```mermaid ` block |
| Obsidian vault documentation | Mermaid (core) or Excalidraw plugin |
| Architecture with 30+ boxes and nested groups | D2 (ELK layout) or LikeC4/Structurizr for C4 views |
| Team workshop, brainstorming | Excalidraw (free) or FigJam if the team lives in Figma |
| Cloud network diagram with vendor icons | draw.io with AWS/Azure/GCP shape libraries |
| An AI should draw and maintain diagrams | Mermaid or D2 (text, diffable); avoid GUI-only formats |
| Product feature: whiteboard in a paid closed-source app | Excalidraw (MIT) or xyflow (MIT); tldraw only with a commercial licence |
| Product feature: node editor (workflows, dialogue trees, shader graph UI) | React Flow / Svelte Flow |
| Need full UML for a course or client | PlantUML |

## Which diagram for which question

| Question | Diagram | Mermaid keyword |
|---|---|---|
| What are the big parts and who talks to whom? | Context / container (C4 levels 1–2) | `flowchart LR` (or `C4Context`, experimental) |
| What happens, in order, when X is clicked/sent? | Sequence | `sequenceDiagram` |
| What states can this thing be in? | State machine ([[State Machines for Apps and Games]]) | `stateDiagram-v2` |
| What's in the database? | Entity-relationship ([[Schema Design Indexes and Migrations]]) | `erDiagram` |
| How do classes/modules depend on each other? | Class / module | `classDiagram` |
| What happens first, next, when? | Gantt / timeline | `gantt`, `timeline` |
| How does a user move through screens? | User flow | `flowchart TD` |
| How does the game loop or economy flow? | Flowchart with sources/sinks ([[Core Loops, Progression and Rewards]]) | `flowchart LR` |

## Copy-paste diagrams (Mermaid)

Not run — check before use. Paste into GitHub Markdown or Obsidian; syntax is from Mermaid 11/12 docs.

### Context diagram for a Discord bot

```mermaid
flowchart LR
  user([Server member]) -- slash command --> discord[(Discord API)]
  discord -- interaction webhook --> bot[Bot worker<br/>Node.js / discord.js]
  bot -- read/write --> db[(Postgres)]
  bot -- enqueue --> queue>Job queue]
  queue --> worker[Background worker]
  worker -- REST --> discord
  admin([Server admin]) -- OAuth2 --> dash[Web dashboard<br/>Next.js]
  dash --> db
```

### Sequence: browser extension message passing (MV3)

```mermaid
sequenceDiagram
  autonumber
  participant P as Popup
  participant SW as Service worker
  participant CS as Content script
  participant API as Your API
  P->>SW: runtime.sendMessage({type:"summarise"})
  SW->>CS: tabs.sendMessage(tabId, {type:"getText"})
  CS-->>SW: {text}
  SW->>API: POST /summarise (token from storage.session)
  API-->>SW: {summary}
  SW-->>P: {summary}
  Note over SW: Service worker may be terminated when idle;<br/>keep state in storage, not globals
```

### State: a Roblox round system

```mermaid
stateDiagram-v2
  [*] --> Lobby
  Lobby --> Countdown: players >= 2
  Countdown --> Lobby: players < 2
  Countdown --> InRound: timer = 0
  InRound --> RoundEnd: one team left / time up
  RoundEnd --> Lobby: rewards granted
  InRound --> RoundEnd: server shutdown (save first)
```

### ER: a habit-tracker app

```mermaid
erDiagram
  USER ||--o{ HABIT : owns
  HABIT ||--o{ CHECKIN : records
  USER ||--o{ DEVICE : registers
  USER {
    uuid id PK
    text email
    timestamptz created_at
  }
  HABIT {
    uuid id PK
    uuid user_id FK
    text name
    text schedule_rrule
  }
  CHECKIN {
    uuid id PK
    uuid habit_id FK
    date day
  }
```

## D2 for larger architecture

Not run — check before use (D2 syntax known up to 2026; run `d2 fmt` and `d2 --layout=elk`).

```d2
# saas.d2 — render: d2 --layout=elk --theme=0 saas.d2 saas.svg
direction: right
users: Users {shape: person}
web: Web app (Next.js) {
  ui: UI
  api: Route handlers
}
workers: Background jobs {shape: queue}
db: Postgres {shape: cylinder}
stripe: Stripe {shape: cloud}
email: Transactional email {shape: cloud}

users -> web.ui: HTTPS
web.ui -> web.api
web.api -> db: SQL
web.api -> workers: enqueue
workers -> email: send
stripe -> web.api: webhooks (signed)
```

## Rendering diagrams in CI

### Mermaid to SVG with mermaid-cli

Not run — check before use.

```bash
# Render every docs/diagrams/*.mmd to docs/diagrams/out/*.svg
npm i -D @mermaid-js/mermaid-cli@12
for f in docs/diagrams/*.mmd; do
  npx mmdc -i "$f" -o "docs/diagrams/out/$(basename "${f%.mmd}").svg" -b transparent
done
```

### GitHub Actions: fail the build if diagrams don't render

Not run — check before use.

```yaml
# .github/workflows/diagrams.yml
name: diagrams
on:
  pull_request:
    paths: ["docs/diagrams/**"]
jobs:
  render:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm i -g @mermaid-js/mermaid-cli@12
      - name: Render Mermaid
        run: |
          mkdir -p out
          for f in docs/diagrams/*.mmd; do mmdc -i "$f" -o "out/$(basename "${f%.mmd}").svg"; done
      - name: Install D2
        run: curl -fsSL https://d2lang.com/install.sh | sh -s --
      - name: Render D2
        run: for f in docs/diagrams/*.d2; do d2 --layout=elk "$f" "out/$(basename "${f%.d2}").svg"; done
      - uses: actions/upload-artifact@v4
        with: { name: diagrams, path: out }
```

Piping an install script to `sh` runs remote code; pin a version or use the release binary with a checksum for production pipelines ([[Dependency and Supply-Chain Hygiene]]).

### draw.io desktop export

```bash
# draw.io desktop CLI (flags from draw.io desktop docs; check `drawio --help`)
drawio --export --format svg --output docs/diagrams/out/network.svg docs/diagrams/network.drawio
```

Tip: save as **`.drawio.svg`**. The file is both a valid SVG (renders on GitHub) and an editable draw.io diagram.

## Embedding a whiteboard in your app (React)

Not run — check before use (`@excalidraw/excalidraw` 0.18; Next.js needs client-only rendering).

```tsx
// Whiteboard.tsx
"use client";
import dynamic from "next/dynamic";
import { useCallback, useRef } from "react";
import "@excalidraw/excalidraw/index.css";

const Excalidraw = dynamic(
  async () => (await import("@excalidraw/excalidraw")).Excalidraw,
  { ssr: false, loading: () => <p>Loading board…</p> },
);

type Props = { initial?: unknown; onSave: (json: string) => Promise<void> };

export default function Whiteboard({ initial, onSave }: Props) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = useCallback((elements: readonly unknown[], appState: unknown) => {
    if (timer.current) clearTimeout(timer.current);
    // debounce saves; store JSON server-side per board id
    timer.current = setTimeout(() => {
      void onSave(JSON.stringify({ elements, appState: { viewBackgroundColor: (appState as any).viewBackgroundColor } }));
    }, 800);
  }, [onSave]);

  return (
    <div style={{ height: "70vh" }}>
      <Excalidraw initialData={initial as any} onChange={handleChange} />
    </div>
  );
}
```

Security for user-authored diagrams:
- Mermaid: initialise with `securityLevel: "strict"` (default) so labels can't run HTML/JS; never `"loose"` for untrusted input.
- SVG output from any tool can contain scripts if you allow raw SVG upload; sanitise (DOMPurify with SVG profile) or serve from a separate origin ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).

## Diagram style guide (one page)

Consistency matters more than beauty. Agree these once per project and put them in `docs/diagrams/README.md`.

| Element | Convention |
|---|---|
| People / external actors | Rounded or person shape, outside the system boundary |
| Your services/processes | Rectangles, named by responsibility (`Billing worker`, not `svc-3`) |
| Data stores | Cylinders, named by content (`Postgres: users, habits`) |
| Queues / streams | Asymmetric `>label]` shape in Mermaid or `shape: queue` in D2 |
| Third-party services | Cloud shape or dashed border, vendor name |
| Arrows | Direction of the **call or data flow**, labelled with protocol + purpose (`HTTPS POST /orders`) |
| Trust boundaries | Dashed containers ("Player device", "Our server", "Discord") — essential for security review ([[Security Mistakes, Incidents and Threat Model]]) |
| Colour | Max 3–4 meaning colours (e.g. ours, third-party, data, deprecated), with a legend; must work in dark mode |
| Text | Sentence case, ≤ 4 words per box label; detail goes in notes beneath |
| Size | ≤ 20 boxes per view; split into context → container → component |
| Metadata | Title, `Last updated: 2026-12-01`, owner, link to the code or ADR |

**C4 in one minute** (Simon Brown's C4 model): **Context** (your system as one box with users and external systems) → **Container** (deployable things: app, API, DB, worker) → **Component** (major modules inside one container) → **Code** (rarely worth drawing). Most small products need only the first two.

## Getting an AI to draw good diagrams

Prompt template that works with any coding assistant:

```text
Create a Mermaid flowchart (LR) for the system below.
Rules: ≤ 15 nodes; label every arrow with protocol + purpose; group nodes in subgraphs by trust boundary
("Player device", "Our backend", "Third parties"); quote labels containing punctuation; no styling.
Then list anything you had to assume.

System: <paste README section, routes list, or file tree>
```

Follow-ups that help:
- "Now produce a `sequenceDiagram` for the purchase flow, including failure paths (payment declined, webhook retry)."
- "Compare this diagram with `src/` and list arrows that no longer exist in the code."
- Keep generated diagrams in `docs/diagrams/` and ask for **diffs** to them in later PRs, not regenerated whole files, so reviews stay small.

AIs reliably write Mermaid and D2; they are unreliable at draw.io XML and Excalidraw JSON by hand. For those, generate Mermaid first and import it (draw.io: *Arrange → Insert → Advanced → Mermaid*; Excalidraw: *Mermaid to Excalidraw* in the tools menu; both **unverified** menu paths in 2026 builds).

## Obsidian specifics
- Mermaid renders in Reading view and Live Preview; Obsidian bundles its own Mermaid version, which can lag npm.
- Links inside Mermaid nodes (`click A "obsidian://..."`) are limited; link related notes below the diagram instead.
- The **Excalidraw plugin** stores drawings as `.excalidraw.md` with an embedded scene and can link to notes from shapes — good for maps of a project.
- **Canvas** (`.canvas`, JSON Canvas spec) suits planning boards that link notes, not technical diagrams for docs sites.
- For a public vault or docs export, render diagrams to SVG so readers without Obsidian see them.

## What great looks like (acceptance checklist)
- [ ] Diagram sources are in the repo next to the code they describe (`docs/diagrams/`), not only in a SaaS board.
- [ ] Each diagram answers one question and has a title, date or version, and a legend if shapes/colours carry meaning.
- [ ] ≤ ~20 nodes per view; bigger systems split into context → container → component views.
- [ ] Renders in the places people read it (GitHub, Obsidian, docs site); CI fails on syntax errors.
- [ ] Colours readable in light and dark mode; meaning not carried by colour alone.
- [ ] Alt text or a one-line caption for screen readers in docs sites.
- [ ] Embedded editors in products have a licence on file (MIT/Apache, or a paid tldraw licence).
- [ ] Diagrams updated in the same PR as the change they describe (add to the PR template checklist).

## Worked example: documenting a Discord bot for contributors
**Project:** an open-source Discord community bot (discord.js, Postgres, a Next.js dashboard).

1. **`docs/architecture.md`** with three Mermaid diagrams: the context diagram above, a sequence for "/ticket open" (interaction → defer → DB insert → thread create → follow-up), and an ER diagram of guild settings, tickets and moderation cases.
2. **State diagram** for ticket lifecycle (`open → claimed → resolved → archived`, plus `reopened`).
3. **Contributor flow:** the PR template includes "Updated diagrams if behaviour changed". The diagrams workflow renders on PRs that touch `docs/diagrams/**`.
4. **Excalidraw** for a one-off brainstorm of the reaction-roles redesign; the exported `.excalidraw.svg` is committed to `docs/design/` and linked from the issue.
5. **Result:** new contributors understand the interaction flow before reading code; reviewers spot when a PR changes the flow but not the diagram.

## Second worked example: game systems map for a Roblox simulator
**Project:** a Roblox pet simulator with eggs, trading and rebirths.

1. **Economy flow** in Mermaid: sources (clicks, quests, daily rewards, codes) → currencies → sinks (eggs, upgrades, rebirth reset), with Robux purchases marked separately to check monetisation rules ([[Pricing Robux Products and DevEx Maths]], [[Monetisation Policy, Safety and Age Rules]]).
2. **Sequence** for egg hatching: client request → server validates currency and cooldown → server rolls loot table → saves via ProfileStore → client plays animation. This makes the server-authority boundary obvious ([[Client-Server Architecture and Remote Security]]).
3. **State diagram** for a trade: `proposed → both_locked → countdown → committed | cancelled`, with "server re-validates inventory at commit" annotated (see [[Trading System Walkthrough]]).
4. **D2 board** of all ModuleScripts and remotes (ELK layout) generated from a Lune script that scans the Rojo tree and emits D2 text, so the map never goes stale.
5. **Vault:** the diagrams are embedded in the project's Obsidian notes via Mermaid code blocks and the SVG exports.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Producing Mermaid with syntax newer than the renderer (e.g. `architecture-beta` on an old docs plugin) | Check the renderer's Mermaid version; prefer `flowchart` for portability |
| Unquoted labels with parentheses or colons breaking the parse | Quote labels: `A["Save (local)"]` |
| One giant diagram with 80 boxes | Split into views; one question per diagram |
| Recommending tldraw SDK for a commercial product without mentioning the licence | Commercial licence required in production; or use Excalidraw/xyflow |
| Screenshot of a whiteboard committed instead of source | Commit `.excalidraw`/`.drawio.svg`/`.mmd` sources |
| Rendering untrusted Mermaid with `securityLevel: "loose"` | Keep `strict`; sanitise SVG |
| Arrows without labels | Label arrows with the protocol or message name |
| Using colour as the only legend | Add text labels or shapes |

## FAQ
**Does GitHub render Mermaid?** Yes, in Markdown files, issues, PRs and discussions using ` ```mermaid ` code blocks. The Mermaid version GitHub uses may lag npm.

**Mermaid or D2?** Mermaid for anything that must render on GitHub/Obsidian without a build step; D2 when layout quality and big diagrams matter and you can render in CI.

**Can I use draw.io diagrams in commercial docs?** Yes. Diagrams you create are yours; the tool's licence covers the software. Shape icon sets (e.g. cloud vendor icons) have their own usage guidelines.

**Is Excalidraw free for commercial use?** The editor and npm package are MIT. Excalidraw+ is a paid hosted service for teams.

**How do I get an AI to keep diagrams current?** Keep diagrams as text near the code, reference them in `CLAUDE.md`/`AGENTS.md` ("update `docs/diagrams/*.mmd` when changing flows"), and fail CI on render errors.

## Pitfalls
- **Layout churn:** small edits re-layout the whole Mermaid diagram, making visual diffs noisy. Review the text diff, not the picture.
- **Hidden private data:** architecture diagrams often contain internal hostnames, bucket names or IPs; scrub before publishing docs publicly.
- **Public renderers** (Kroki public instance, online playgrounds) receive your diagram text; self-host for private systems.
- **Dark mode:** SVGs with a white background look broken in dark docs; render with transparent backgrounds and theme-aware colours.
- **Fonts in exported SVG** fall back differently per machine; embed or convert text to paths for marketing images.

## Unverified / changes fast
- TALA (D2 premium layout) pricing and licence: **unverified**.
- PlantUML alternative licence editions (MIT/LGPL/Apache builds): **unverified** for 2026.
- React Flow (xyflow), Kroki, maxGraph, JointJS licences and activity: from knowledge, not re-checked on 2026-12-01.
- Miro, Lucidchart, Whimsical prices: **unverified**.
- Mermaid `architecture-beta` and C4 diagram status: experimental/beta as of Mermaid 11–12; check release notes.
- draw.io CLI flags: from draw.io desktop docs known up to 2026.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — Excalidraw and tldraw are listed with folders to study.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Obsidian sample plugin, VS Code extensions that render diagrams.
- [[Architecture Case Studies - Web, Backend and SaaS]] — examples of the diagrams real teams publish.
- Mermaid docs: https://mermaid.js.org · D2 docs: https://d2lang.com · draw.io: https://www.drawio.com · Excalidraw: https://github.com/excalidraw/excalidraw

## Sources
- Licences and last commits from repo LICENSE files and commit feeds, fetched 2026-12-01: `mermaid-js/mermaid` (MIT), `terrastruct/d2` (MPL-2.0), `plantuml/plantuml` (GPL-3.0), `excalidraw/excalidraw` (MIT), `jgraph/drawio` (Apache-2.0), `jgraph/drawio-desktop` (GPL-3.0 LICENSE file), `tldraw/tldraw` (tldraw licence), `likec4/likec4` (MIT), `structurizr/java` (Apache-2.0, last commit 2026-02-01).
- npm registry versions (2026-12-01): `mermaid` 12.4.1, `@mermaid-js/mermaid-cli` 12.2.0, `@excalidraw/excalidraw` 0.18.1, `tldraw` 5.6.2 ("SEE LICENSE IN LICENSE.md"), `@terrastruct/d2` 0.3.0.
- tldraw pricing: https://tldraw.dev/pricing — hobby licence, 100-day trial, commercial licence for production, fetched 2026-12-01.
- Excalidraw+ pricing: https://plus.excalidraw.com/pricing — US$6/user/month, free tier features, fetched 2026-12-01.
- D2 layout engines: https://d2lang.com/tour/layouts — dagre default, ELK, TALA, fetched 2026-12-01.
- GitHub Mermaid rendering, Mermaid `securityLevel`, mermaid-cli flags, draw.io CLI: documentation known up to 2026, not re-fetched.

## Related
- [[Architecture Decision Records]] · [[Documentation for Solo Products]] · [[One-Page Spec Template]] · [[Static Sites, Docs and Blogs]]
- [[State Machines for Apps and Games]] · [[Schema Design Indexes and Migrations]] · [[Architecture Styles for Small Apps]]
- [[Design & Prototyping Tools]] · [[Data Visualisation and Chart Design]] · [[Giving AI the Right Context]]
- [[Tools & Assets MOC]]
