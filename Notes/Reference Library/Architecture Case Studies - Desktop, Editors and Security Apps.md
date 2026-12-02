---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [reference-library, architecture, case-study, desktop, editors, security]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "How VS Code, Obsidian, Figma, Linear, Zed, Slack, Raycast, Windows Terminal, Arc, 1Password, Bitwarden and Signal are actually built, from their own engineering posts and whitepapers, with what a solo C#/.NET or TypeScript dev should copy at small scale."
use-when: ["designing a desktop app's process model or plugin system", "choosing how an editor or canvas app should sync and resolve conflicts", "deciding whether to render UI on the GPU or use a UI framework", "designing the key hierarchy of a password manager or encrypted notes app", "planning an incremental rewrite of an old desktop client", "looking for a real, citable source before making an architecture decision"]
stack: [electron, typescript, csharp, dotnet, rust, webassembly, cryptography]
level: intermediate
---

# Architecture Case Studies - Desktop, Editors and Security Apps

> [!summary] TL;DR
> - **Isolate untrusted or heavy code in its own process.** VS Code moved extensions into a separate Electron utility process; Raycast runs every extension in one child Node process. Obsidian does *not* isolate plugins and says so plainly. Pick deliberately and tell users.
> - **A central server makes collaboration simple.** Figma rejected OT and pure CRDTs because it has a server: per-property last-writer-wins plus fractional indexing was enough. Linear keeps a full local copy of the workspace and syncs deltas. Both are copyable at solo scale.
> - **Rewrite incrementally, never big-bang.** Slack rebuilt its desktop client piece by piece over two years with legacy and modern code in one app. Arc for Windows reused most of its Mac Swift code via interop.
> - **Frame budget drives GPU UI.** Zed renders like a video game because 120 Hz leaves 8.33 ms per frame. Windows Terminal's AtlasEngine rasterises glyphs once and places them with Direct3D. Only go this far if your UI is the product.
> - **Security apps publish their key hierarchy.** 1Password (Secret Key + password, SRP), Bitwarden (PBKDF2 600,000 or Argon2id, zero-knowledge) and Signal (X3DH/PQXDH, Double Ratchet, SPQR) all document their design. Copy the shape, use vetted libraries, never invent crypto.
> - **Lesson for a solo developer:** start with one process plus one worker, a single local database, a documented key hierarchy and a plain sync log. Add the big-company pieces only when a measured problem appears.

## Use this note when
- You are about to pick a process model, plugin model, sync model or key hierarchy for a desktop tool, editor-like app or security app, and want a real product to point at.
- You need a source link (blog post, talk, whitepaper) to back an architecture decision record. See [[Architecture Decision Records]].
- You are tempted to copy a big product's architecture and want to see what problem it was solving first.

Read something else when:
- You need the server side of a sync engine in detail: [[Sync Engines for Local-First Apps - Server Side]].
- You need step-by-step plugin code: [[VS Code and Obsidian Plugins Build Guide]] or [[Plugin and Extension Architectures]].
- You are building web back ends or SaaS: [[Architecture Case Studies - Web, Backend and SaaS]].
- You are building games or Roblox experiences: [[Architecture Case Studies - Games and Roblox]].

## How an AI should use this note

- **Open it when making a structural decision in a desktop app:** process model, plugin/extension isolation, rendering approach, sync engine, cross-platform code sharing, or the crypto design of a security app.
- **Use the Summary table to pick one or two cases,** then the Decision guide. Read the "what a solo dev should take" part of each case before the details.
- **For any app that encrypts user data (an encrypted notes app, a file encryptor, a 2FA authenticator), sections 10–12 (1Password, Bitwarden, Signal) are design input, not code.** Check any crypto choice against [[Standards, RFCs and Specs Every App Developer Meets]] and [[Crypto Libraries - Don't Roll Your Own]].
- **Date every claim.** Zed, Arc and Raycast change fast; say "per their 2024 post" and check the source in Sources before telling the user how a product works today.
- **Scale the idea to one developer.** VS Code's extension host or Zed's GPU renderer exist because of their size; a tray utility usually needs a much smaller version.
- **Cite like this:** "1Password Two-Secret Key Derivation (Architecture Case Studies - Desktop, section 10; 1Password white paper)".

## Summary table

| Product | Key idea | Lesson for a small team | Source (year) |
|---|---|---|---|
| VS Code | Extensions run in a separate extension host process; renderer sandboxed; IPC via MessagePort | Keep plugin and heavy work out of the UI process | VS Code blog, "Migrating VS Code to Process Sandboxing" (2022) |
| Obsidian | Plugins run with full app access; Restricted mode on by default; automated scans plus manual review | If you can't sandbox plugins, say so and default them off | Obsidian Help, "Plugin security" (checked 2026-11) |
| Figma (multiplayer) | Server-authoritative, per-property last-writer-wins, fractional indexing, no OT | You probably don't need OT or a CRDT library if you have a server | Figma blog, Evan Wallace (2019) |
| Figma (renderer) | C++ engine compiled to WebAssembly, custom WebGL (later WebGPU) renderer | Port the hot core, keep the shell in web tech | Figma blog, "WebAssembly cut Figma's load time by 3x" (2017) |
| Linear | Full local object graph, server-ordered sync IDs, delta updates over WebSocket | Local-first feels instant; a monotonic sync ID is the core primitive | Linear, "Scaling the Linear Sync Engine" (2023, video) |
| Zed | GPU-rendered UI framework (GPUI) in Rust; 8.33 ms frame budget at 120 Hz | Measure frame time; only build a renderer if UI speed is the product | Zed blog, "Leveraging Rust and the GPU..." (2023) |
| Slack desktop | Incremental rewrite: React + Redux replaced jQuery over ~2 years inside one app | Strangle old code behind an interop boundary; ship each piece | Slack Engineering, "When a rewrite isn't" (2019) |
| Raycast | One child Node.js process for all extensions; custom React reconciler renders native AppKit views | Let plugin authors use React/TS while you keep native UI | Raycast blog + developer docs (2022, docs checked 2026-11) |
| Windows Terminal | AtlasEngine: DirectWrite rasterises glyphs into an atlas, Direct3D + HLSL places them | Cache expensive work (glyphs) once and reuse it every frame | microsoft/terminal PR 11623 (2021) |
| Arc for Windows | Swift on Windows with C++/COM/WinRT interop to reuse the Mac codebase | Shared core plus native shell beats two separate apps | Swift.org blog / Speaking in Swift (2023) |
| 1Password | Two-Secret Key Derivation (password + 128-bit Secret Key), SRP for auth | Make server data useless to an attacker; design the key hierarchy first | 1Password Security Design whitepaper (current PDF 2026) |
| Bitwarden | Zero-knowledge, PBKDF2-SHA256 600,000 iterations or Argon2id, public whitepaper | Publish your design; make KDF settings upgradeable | Bitwarden Security Whitepaper (checked 2026-11) |
| Signal | X3DH then PQXDH handshake, Double Ratchet, then SPQR "Triple Ratchet" | Use libsignal-style protocols, never roll your own E2E | Signal blog, PQXDH (2023), SPQR (2025) |

---

## 1. VS Code - process sandboxing and the extension host

**What it is.** Microsoft's Electron-based code editor, with tens of thousands of third-party extensions written in TypeScript/JavaScript.

**The problem.** Early VS Code let renderer processes (the windows) use Node.js directly. That is convenient, but any bug or malicious code in the UI layer could reach the file system and spawn processes. Extensions are third-party code, and a slow extension in the wrong place freezes typing.

**What they chose and why.** The VS Code team spent from early 2020 to early 2023 moving to Electron's process sandbox (blog post by Benjamin Pasero, 2022-11-28):
- The **extension host** runs in its own process. It moved into a new Electron **utility process**, an API the VS Code team contributed to Electron itself. The utility process has full Node.js and can spawn child processes, but the window does not.
- **File watching and integrated terminals** became children of a shared background process. Search, debugging and task execution moved to the extension host.
- Communication switched from Node socket IPC to **MessagePort** channels. Sandboxed renderers can use MessagePort as a normal web API, and the main process does not have to relay the traffic.
- The post says almost every VS Code component needed architectural or code changes. The post does not give performance or stability numbers.

The older, still current docs describe the same idea from the extension author's side: extensions never touch the DOM, they talk to the editor through a typed API, and a crashing extension host can be restarted without losing the window.

**Trade-offs and what went wrong.** The migration took about three years of incremental work. Everything that used to be a direct function call became an asynchronous message. Extensions cannot draw arbitrary UI, which is a deliberate limit, but authors often ask for more. Code caching had to be reworked (the post mentions Electron's `bypassHeatCheck` option) so the sandboxed windows did not start slower.

**What a solo dev should take from it.**
- If your app accepts plugins, scripts or any untrusted input that does heavy work, run it outside the UI process from day one. Retrofitting took Microsoft three years.
- In .NET: host plugins in a separate worker process and talk over named pipes or gRPC. In Electron: use `utilityProcess` and `MessageChannelMain`, keep `sandbox: true` and `contextIsolation: true` on windows. See [[Multi-Process Desktop Architecture]] and [[IPC and Background Workers]].
- Give plugins a narrow typed API rather than access to internals. See [[Plugin and Extension Architectures]] and [[Template - VS Code Extension]].
- Scaled down: one UI process plus one worker process is enough. You do not need a separate shared process, pty host and extension host until you have those features.

**Sources.** VS Code blog, "Migrating VS Code to Process Sandboxing", 2022-11-28. VS Code API docs, "Extension Host".

---

## 2. Obsidian - plugins with full access, made honest

**What it is.** A local-first Markdown notes app built on Electron (this vault runs in it). Community plugins are a major reason people use it.

**The problem.** Obsidian wanted a rich plugin ecosystem without building a full sandbox. Plugins need the vault files, the editor and often the network.

**What they chose and why.** Obsidian's own help page "Plugin security" states the trade-off openly:
- Obsidian **cannot reliably restrict plugins to specific permissions**. Plugins inherit the app's access: they can read files on the computer, connect to the internet and even install other programs.
- **Restricted mode is on by default**, so no third-party code runs until the user turns it off. The page advises turning it off only if you trust the plugin authors.
- Every plugin version is **scanned automatically** for vulnerabilities, code quality issues and malware, with results shown as a safety scorecard. Manual reviews continue for popular, featured and flagged plugins.
- For sensitive data the page recommends an independent security audit before using a community plugin.

**Trade-offs.** This keeps the plugin API simple and powerful (plugins can do almost anything) but puts the risk on the user. It is the opposite end of the scale from VS Code's process isolation and Raycast's single extension process with a store review.

**What a solo dev should take from it.**
- Full-trust plugins are a legitimate choice for a small team, **as long as you are honest about it**, default third-party code off, and review or scan what you list in your own catalogue.
- For a security product (for example an encrypted notes app or a 2FA authenticator), full-trust plugins are not acceptable; see [[Security Mistakes, Incidents and Threat Model]].
- If you build Obsidian plugins yourself, the practical guide is [[VS Code and Obsidian Plugins Build Guide]].

**Sources.** Obsidian Help, "Plugin security" (obsidian.md/help/plugin-security), checked 2026-11-28.

---

## 3. Figma - multiplayer without OT, and a C++/WebAssembly core

**What it is.** A browser-based design tool where many people edit the same file live. Also has a desktop app (a wrapper around the same web app).

### 3a. Multiplayer

**The problem.** Real-time co-editing of a document tree (frames, shapes, text layers) by many users, with offline edits, reparenting, undo and no flicker.

**What they chose and why** (Evan Wallace, "How Figma's multiplayer technology works", Figma blog, 2019-10-16):
- Clients connect over **WebSockets**. The server starts **one process per multiplayer document**, and everyone editing that document connects to it.
- The **server is the authority** and defines the order of events. It rejects changes that would create a cycle in the tree.
- Conflict resolution is **last-writer-wins per property per object**. Changes to different properties, or the same property on different objects, never conflict. Two people changing the same property end up with one value, which is fine for a design tool.
- Clients apply their own edits immediately and **ignore incoming server values that conflict with their own unacknowledged edits**, which stops values flickering back.
- **Fractional indexing** orders children: each child has a position between 0 and 1; inserting between two siblings uses the average. Parent link and position are stored as one property so moves are atomic.
- Object IDs include a **per-client ID**, so clients can create objects offline without asking the server.
- Deleted objects' data lives in the deleting client's **undo buffer**, not on the server, which keeps documents from growing forever.
- **Offline**: on reconnect, the client downloads a fresh copy, re-applies its offline edits on top, and opens a new socket.
- Why not OT: too complex and error-prone for a non-text editor. Why not a "true" CRDT: CRDTs are designed for systems without a central server; Figma has one, so it dropped that overhead while borrowing CRDT ideas.
- The post gives no scale numbers. It notes multiplayer work began about four years earlier, and that the prototype simulated three clients.
- Non-document data (comments, users, projects) is in Postgres with a separate sync system. Figma later wrote about that system, LiveGraph (search result, not read in detail).

**Trade-offs.** Concurrent text edits to the same text property cannot merge character by character. The design accepts this because text is a small part of a design file. Undo in multiplayer is genuinely hard; the post's rule is that undo, copy, redo back to the present should leave the document unchanged.

### 3b. The renderer and WebAssembly

**What they chose.** Figma's editor core is C++ compiled to the web, with its own rendering instead of the DOM. In "WebAssembly cut Figma's load time by 3x" (2017), Figma reports load time improved **more than 3x regardless of document size** after switching from asm.js to WebAssembly, measured as time to initialise the app, download the file and render it for the first time. At the time Chrome did not cache translated WebAssembly, so Figma only shipped Wasm to Firefox at first. A later post, "Figma, faster", describes reducing a large document's load time from 29 seconds to under 8 seconds through Wasm optimisations and other changes. Figma has since published "Figma rendering: Powered by WebGPU" (found in search; details not read for this note).

**What a solo dev should take from it.**
- **If you have a server, you probably do not need OT or Yjs.** For a collaborative list, board or canvas: store per-field values, let the server order changes, resolve per field with last-writer-wins, and use fractional indexes for ordering. See [[Sync and Conflict Resolution as Architecture]] and [[Sync Engines for Local-First Apps - Server Side]].
- One room/actor per document is a clean model: in .NET this maps to one SignalR group plus an in-memory document actor; in TypeScript, a Durable Object or a single Node process per room.
- Client-generated IDs (UUIDv7 or client-prefixed IDs) make offline creation easy.
- Design undo with collaboration in mind from the start: [[Undo Redo and Command History]].
- Port only the hot, compute-heavy core to native or Wasm. Keep the shell in normal web or XAML tech. See [[Native Interop - P-Invoke, C++ and Native AOT]] and [[Rust for App Developers]].

**Sources.** Figma blog, Evan Wallace, "How Figma's multiplayer technology works", 2019-10-16. Figma blog, "WebAssembly cut Figma's load time by 3x", 2017. Figma blog, "Figma, faster". Figma blog, "Building a professional design tool on the web" (Evan Wallace, 2015).

---

## 4. Linear - the local-first sync engine

**What it is.** An issue tracker known for feeling instant. Every view loads without spinners and edits apply immediately.

**The problem.** Make a networked SaaS app feel like a local app, with real-time updates from teammates, while workspaces grow large.

**What they chose and why.** Linear's CTO Tuomas Artman described the engine in a React Helsinki talk and then in "Scaling the Linear Sync Engine" (video, posted 2023-06-29), covering the scaling problems and how they shaped the engine's API. The architecture, as described in those talks (the write-up page itself is only a summary of the video):
- The client keeps a **local copy of the workspace's object graph** in IndexedDB and loads it into memory as observable models (MobX in the talks), so the UI reads from memory, not the network.
- Edits are applied locally first, then sent to the server as **transactions**.
- The server gives every change a **monotonically increasing sync ID** and pushes **delta packets** to clients over a WebSocket. A client that reconnects asks for everything after its last sync ID.
- As workspaces grew, Linear moved from loading everything up front to **partial and lazy loading** of less-used data. This is the main subject of the 2023 talk.

A community reverse-engineering study on GitHub ("reverse-linear-sync-engine") documents the same ideas in more detail; it is not an official source.

**Trade-offs.** Full local copies make first load heavier and raise questions about memory, permissions (what may a client hold locally?) and schema migrations on the client. The scaling talk exists because "load everything" stopped working for large customers.

**What a solo dev should take from it.**
- The **sync ID log** is the single most useful idea: one table of changes with an auto-incrementing ID, and an endpoint "give me changes after N". That gives you catch-up, live updates and offline support with very little code. See [[Sync Engines for Local-First Apps - Server Side]] and [[Offline-first and Sync]].
- Optimistic local apply plus server ordering is the same shape as Figma. Both avoid OT.
- For a .NET desktop app: SQLite locally, an `Changes` table on the server, SignalR to push "new sync ID available". For a web app: IndexedDB (or a library such as Dexie) plus a WebSocket.
- Start with "load everything", because it is simple, and plan the lazy-loading escape hatch for when one customer gets big. See [[App State Management and Unidirectional Data Flow]].

**Sources.** Linear, "Scaling the Linear Sync Engine", 2023-06-29 (linear.app/now/scaling-the-linear-sync-engine). Tuomas Artman, React Helsinki talk on Linear's realtime sync (date **unverified**). GitHub, wzhudev/reverse-linear-sync-engine (community study).

---

## 5. Zed - an editor rendered like a video game

**What it is.** A code editor written in Rust by the team that built Atom, with built-in collaboration.

**The problem.** At 60 to 120 Hz a frame has 16.6 to 8.33 ms. Electron and DOM-based editors (including Atom, the team's previous product) struggled to stay inside that budget for large files and complex UI.

**What they chose and why** (Antonio Scandurra, "Leveraging Rust and the GPU to render user interfaces at 120 FPS", Zed blog, 2023-03-07):
- Zed built its own UI framework, **GPUI**, and renders the whole interface on the GPU "like a videogame", with each frame drawn from a small set of primitives (rectangles, shadows, glyphs, paths) using shaders.
- The post walks through drawing rounded rectangles and drop shadows in shaders; for shadows they adopted a technique published by Figma's Evan Wallace.
- A follow-up, "Optimizing the Metal pipeline to maintain 120 FPS in GPUI" (2024-02), covers further frame-time work on macOS.
- Another post, "Ownership and data flow in GPUI", explains how the framework manages state under Rust's ownership rules.

**Trade-offs.** Building a UI framework means rebuilding text input, accessibility, IME, layout and platform integration yourself. Zed shipped macOS first and other platforms later because each needs its own GPU backend. This is years of work for a dedicated team.

**What a solo dev should take from it.**
- **Measure frame time before blaming your framework.** Most slow desktop UIs are slow because of work on the UI thread, not the rendering tech. See [[Performance and Startup Time for Desktop Apps]] and [[Profiling CPU and Memory]].
- Use GPU rendering for the one surface that needs it (a canvas, graph, timeline, game overlay) and a normal UI framework for the rest. In WPF/WinUI that is a Win2D or Direct2D surface; in web tech, a canvas or WebGL/WebGPU layer. See [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]].
- Do not build your own UI framework unless the UI itself is what you sell.

**Sources.** Zed blog, "Leveraging Rust and the GPU to render user interfaces at 120 FPS", 2023-03-07 (zed.dev/blog/videogame). Zed blog, "Optimizing the Metal pipeline to maintain 120 FPS in GPUI", 2024-02 (zed.dev/blog/120fps). Zed blog, "Ownership and data flow in GPUI".

---

## 6. Slack desktop - the rewrite that wasn't a rewrite

**What it is.** Slack's Electron desktop client, its oldest client, grown out of rapid early development.

**The problem.** The old client was jQuery-era code. Each signed-in workspace ran as a **separate Electron process**, a standalone copy of the web client, so memory grew with every workspace. The code was hard to change.

**What they chose and why** (Mark Christian and Johnny Rodgers, "When a rewrite isn't: rebuilding Slack on the desktop", Slack Engineering, 2019-07-22, updated 2020-06-23):
- An **incremental rewrite**: new "modern" code and "legacy" code lived in the same app and shipped continuously. The first modern piece was the emoji picker, released more than two years before the post, then the channel sidebar and message pane.
- Strict **interop rules**: no direct imports in either direction. Modern code was exposed to legacy code through a `TS.interop` namespace, and legacy code was reached from modern code through an adapter that fell back to a no-op.
- **React** for all UI components and **Redux** (with redux-thunk) for the data model, with **one store per workspace**, so a single client could hold many workspaces instead of one Electron process each.
- Memory was a primary metric; the post shows the new client using less memory in a chart but gives no exact percentage.

**Trade-offs.** Running two architectures at once is messy for a while, and the interop layer is extra code. In return there was never a "freeze features for a year" moment. Slack later wrote a separate post about growing pains migrating to `BrowserView`.

**What a solo dev should take from it.**
- **Strangler pattern beats a rewrite.** Put a hard boundary (an interface or a message bus) between old and new code, move one feature at a time, and ship each one. See [[Refactoring Legacy Code Safely]] and [[Modularity and Dependency Management]].
- Multi-account support is an architecture decision, not a feature: model "workspace/account" as a first-class container (one store per account) early.
- Keep one Electron process tree no matter how many accounts the user signs into. See [[Template - Electron App]] and [[Cross-Platform Desktop Frameworks Compared]].

**Sources.** Slack Engineering, "When a rewrite isn't: rebuilding Slack on the desktop", 2019-07-22 (slack.engineering/rebuilding-slack-on-the-desktop/). Slack Engineering, "Growing pains: migrating Slack's desktop app to BrowserView".

---

## 7. Raycast - React extensions rendered as native UI

**What it is.** A macOS launcher (now also on Windows) with an extension store. Extensions are written in TypeScript and React.

**The problem.** Let thousands of third-party developers write extensions in a popular language, without shipping a browser engine inside a fast native launcher, and without letting one extension slow down the app.

**What they chose and why.** From Raycast's developer FAQ and security docs, and the blog post "How the Raycast API and extensions work":
- Raycast launches **a single child Node.js process** where extensions are loaded and unloaded as needed. It talks to the main app over standard file handles with a thin RPC protocol.
- Extensions write React components, but there is **no DOM**. Raycast wrote a **custom React reconciler** that converts the component tree into a render tree the app understands, and on macOS that render tree builds a native **AppKit** view hierarchy.
- The API is deliberately limited to Raycast's own components (List, Grid, Detail, Form, Action panels), which keeps every extension looking native.
- Extensions are reviewed and published through a public GitHub repository (raycast/extensions).

**Trade-offs.** Extension authors cannot draw arbitrary UI. One shared Node process is lighter than one per extension, but extensions share fate within it. Raycast's later "A Technical Deep Dive Into the New Raycast" post (found in search, not read) describes a newer architecture for the cross-platform version.

**What a solo dev should take from it.**
- **Constrained component APIs are a feature.** A small set of declarative components lets plugin authors build fast and keeps your app consistent.
- In .NET, the same shape is: plugins return a view model or a small JSON tree (list items, actions), and your host renders it in WPF/WinUI. That is exactly how PowerToys Command Palette extensions work; see [[Raycast and PowerToys Command Palette Extensions]].
- One shared plugin worker process is a good middle ground between "in-process" and "process per plugin". See [[Plugin and Extension Architectures]].

**Sources.** Raycast blog, "How the Raycast API and extensions work" (raycast.com/blog/how-raycast-api-extensions-work), year **unverified** (2022 era). Raycast developer docs, FAQ and Security pages (developers.raycast.com), checked 2026-11-28.

---

## 8. Windows Terminal - AtlasEngine and glyph atlases

**What it is.** Microsoft's open-source terminal for Windows (C++), shipped in Windows 11 as the default terminal.

**The problem.** Terminals redraw large grids of text very often. Drawing every glyph with DirectWrite/Direct2D each frame costs CPU, especially with many colours, ligatures and fast output.

**What they chose and why.** PR 11623 in the microsoft/terminal repository, "Introduce AtlasEngine - A new text rendering prototype" (2021-10), describes a renderer derived from the older DxEngine:
- **DirectWrite and Direct2D only rasterise glyphs** into a texture atlas, once per unique glyph.
- **Direct3D with a simple HLSL shader** blends and places those cached glyphs into the target view every frame.
- The first version assumed monospace text to simplify the implementation.
- A later near-complete rewrite (PR 14959) moved to a quad-based approach, which the commit message describes as less code and faster because the CPU side is simpler.
- AtlasEngine shipped as a preview in Windows Terminal 1.13 (2022) and later became the default (default status per secondary sources, **unverified** against release notes).

**Trade-offs.** GPU text rendering is hard to get right: subpixel antialiasing, colour fonts, font fallback and overhanging glyphs all needed later fixes. A software fallback is still needed for machines without suitable GPUs.

**What a solo dev should take from it.**
- **Cache expensive results and reuse them every frame.** The same idea helps any .NET app: cache measured text, pre-rendered icons and computed layouts instead of recalculating them on every update. See [[Caching Architecture for Desktop Apps]].
- Reading the terminal repo is a good way to learn production DirectX/HLSL in a Windows desktop app. See [[Reading Other People's Code]].

**Sources.** GitHub, microsoft/terminal PR 11623 "Introduce AtlasEngine - A new text rendering prototype", 2021-10. Visual Studio Magazine, "Windows Terminal 1.13" coverage, 2022-02-07 (secondary).

---

## 9. Arc for Windows - Swift on Windows to share one codebase

**What it is.** The Browser Company's Chromium-based browser, first on macOS (Swift/SwiftUI), then on Windows (released 2024-04). The company has since moved focus to its newer browser, Dia; no architecture write-up for Dia was found.

**The problem.** Ship a Windows version without writing and maintaining a second app from scratch.

**What they chose and why.** The Browser Company's engineering blog "Speaking in Swift", cross-posted to Swift.org as "Swift Everywhere: Using Interoperability to Build on Windows" (2023):
- They kept **Swift** for Windows, so most of the Mac code (reports put it around 80%, **unverified**) could be shared.
- They relied on Swift's evolving **C++ interop** to bridge to **COM** and built a tool to generate **Swift bindings for WinRT**, which they open-sourced.
- Their engineers upstreamed many Swift toolchain patches for Windows.

**Trade-offs.** Swift on Windows was immature, so the company had to invest in the toolchain itself. That is a big bet for a startup and would be unwise for a solo developer.

**What a solo dev should take from it.**
- **Shared core plus native shell** is the right shape for a cross-platform desktop tool. For you that means a .NET class library for the core (works on Windows, macOS and Linux) with WPF/WinUI on Windows and Avalonia or a small native shell elsewhere. See [[Mac and Linux Versions of Desktop Tools]] and [[Cross-Platform Desktop Frameworks Compared]].
- Pick the language that already runs well on every target. Investing in a toolchain is a company-sized job.

**Sources.** Swift.org blog, "Swift Everywhere: Using Interoperability to Build on Windows", 2023. Speaking in Swift (The Browser Company Substack), "Interoperability: Swift's Super Power", 2023. TechCrunch, "The Browser Company releases Arc for Windows", 2024-04-30 (secondary).

---

## 10. 1Password - Two-Secret Key Derivation and SRP

**What it is.** A commercial password manager with cloud sync, teams and a public security design whitepaper.

**The problem.** Store users' vaults on 1Password's servers so they sync everywhere, while making a full server breach useless to attackers, including offline guessing of weak account passwords.

**What they chose and why** (1Password Security Design whitepaper, current release 0.5.2 dated 2026-01-22, plus the developer blog post "How we use SRP, and you can too"):
- **Two-Secret Key Derivation (2SKD):** the user's account password is combined with a randomly generated **Secret Key** (128 bits of entropy, created on the user's device and never sent to 1Password). The derived key is useless to crack without the Secret Key, which the server never sees. The whitepaper describes this as making server-side verifiers uncrackable.
- **Secure Remote Password (SRP)** for login: the client proves it knows the password-derived secret without sending it. 1Password uses PBKDF2 as the KDF in the SRP setup and the 4096-bit group. SRP also yields a session key layered on top of TLS, so data stays protected even if TLS were broken.
- Vault data is encrypted on the device with per-vault keys, which are themselves encrypted to each user's key pair, so sharing a vault means encrypting a vault key to another user's public key.
- **Recovery trade-off:** 1Password cannot recover data if a user loses both the password and Secret Key. Team recovery works because administrators hold encrypted recovery keys, not because 1Password can decrypt anything.
- The whitepaper is long and includes a section on what a malicious server could and could not do. 1Password also published a response to an ETH Zurich review of malicious-server attacks (blog post found in search).

**Trade-offs.** The Secret Key adds friction (an Emergency Kit to keep, a key to enter on new devices). In exchange, the server holds nothing worth stealing for offline cracking.

**What a solo dev should take from it.**
- **Design the key hierarchy on paper before writing code**: what key encrypts what, where each key lives, what the server learns. Copy 1Password's shape (password-derived key wraps an account key pair; account key wraps vault keys; vault keys wrap items). See [[Password Manager Architecture]] and [[Server Sync Design for End-to-End Encrypted Apps]].
- Use vetted primitives and libraries only: [[Crypto Libraries - Don't Roll Your Own]].
- Publish a short security design document for your own product. It forces clarity and builds trust; see [[Password Manager Teardowns]].

**Sources.** 1Password Security Design whitepaper (agilebits.github.io/security-design/1Password_Security_Design.pdf), release 0.5.2, 2026-01-22. 1Password blog, "Developers: How we use SRP, and you can too". 1Password Support, "About the 1Password security model" and "Secure Remote Password".

---

## 11. Bitwarden - zero-knowledge and a public whitepaper

**What it is.** An open-source password manager with a hosted service and a self-host option.

**The problem.** Same as 1Password, but with open-source clients and server, and self-hosting, so the design must be fully public and auditable.

**What they chose and why** (Bitwarden Security Whitepaper and help pages, checked 2026-11-28):
- **Zero-knowledge encryption**: Bitwarden staff cannot see vault contents; data is end-to-end encrypted with keys derived from the user's master password, salted with the email address.
- **Key derivation**: default **PBKDF2-SHA256 with 600,000 iterations** on the client (one help page says 600,001), plus additional server-side iterations on the derived hash. **Argon2id** has been offered since client version 2023.2.0, with defaults of 64 MB memory, 3 iterations and 4 parallelism per older docs, or 32 MB / 6 / 4 per the current KDF page snippet. The figures differ between pages, so treat the exact defaults as **check before quoting**.
- The derived master key is stretched and used to decrypt a randomly generated symmetric key that actually encrypts the vault, so changing the master password does not require re-encrypting every item.
- KDF settings are **per-account and upgradeable**, so old accounts can be moved to stronger settings.

**Trade-offs.** Without a 1Password-style Secret Key, a weak master password is the weak point if the server data leaks. Bitwarden chose easier onboarding and relies on stronger KDF defaults and user education.

**What a solo dev should take from it.**
- **Store KDF parameters alongside the data** and make them upgradeable. You will need to raise them later. See [[Local Data Storage and Encryption]].
- Encrypt with a random data key and wrap that key with the password-derived key, so a password change is cheap.
- Argon2id with sensible memory settings is the modern default; see [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].

**Sources.** Bitwarden Security Whitepaper (bitwarden.com/help/bitwarden-security-white-paper/), checked 2026-11-28. Bitwarden Help, "Encryption key derivation" / "KDF algorithms", checked 2026-11-28.

---

## 12. Signal - X3DH, Double Ratchet and post-quantum upgrades

**What it is.** The end-to-end encrypted messenger whose protocol is also used by WhatsApp and others.

**The problem.** Asynchronous E2E messaging (the recipient may be offline), with **forward secrecy** (old messages safe if a key leaks later) and **post-compromise security** (future messages safe again after a compromise heals), and now resistance to future quantum computers.

**What they chose and why.** Signal publishes specifications at signal.org/docs:
- **X3DH** (Extended Triple Diffie-Hellman): an asynchronous handshake using identity keys, signed prekeys and one-time prekeys uploaded to the server.
- **Double Ratchet**: every message advances a symmetric ratchet, and every reply advances a Diffie-Hellman ratchet, giving per-message keys.
- **PQXDH** (Signal blog, 2023-09): upgrades X3DH so the shared secret combines X25519 with a post-quantum KEM, protecting against "harvest now, decrypt later".
- **SPQR, the Sparse Post-Quantum Ratchet** (Signal blog, 2025): adds quantum resistance to the ongoing ratchet, running alongside the Double Ratchet as a "Triple Ratchet". Coverage describes the KEM as ML-KEM 768. Older clients can still fall back to the classic Double Ratchet during rollout. The design was presented at Eurocrypt 2025 and USENIX Security 2025, developed with outside researchers.

**Trade-offs.** Prekeys require server storage and replenishment. Multi-device makes everything harder (each device is its own session). Post-quantum KEMs add bandwidth, which is why SPQR is "sparse".

**What a solo dev should take from it.**
- **Never design your own E2E protocol.** If your app needs E2E messaging or sharing, use libsignal or a well-reviewed library implementing these specs, or MLS for groups. See [[Crypto Libraries - Don't Roll Your Own]].
- Plan for crypto agility: version every encrypted blob and handshake so you can add a post-quantum step later, as Signal did twice. See [[Post-Quantum Crypto for App Developers]].
- For sharing items in an encrypted notes or file app, public-key wrapping of item keys is enough; you do not need a ratchet.

**Sources.** Signal Specifications (signal.org/docs): X3DH and Double Ratchet (2016). Signal blog, "Quantum Resistance and the Signal Protocol" (PQXDH), 2023-09 (signal.org/blog/pqxdh/). Signal blog, "Signal Protocol and Post-Quantum Ratchets" (SPQR), 2025 (signal.org/blog/spqr/).

---

## Cross-cutting patterns

| Pattern | Who does it | Small-scale version |
|---|---|---|
| Untrusted code out of the UI process | VS Code, Raycast | One plugin worker process; typed RPC over pipes or MessagePort |
| Constrained declarative plugin UI | Raycast, VS Code | Plugins return view models or JSON; host renders them |
| Server orders changes, client applies optimistically | Figma, Linear | Changes table with auto-increment ID; SignalR/WebSocket "new changes" ping |
| Per-field last-writer-wins + fractional index | Figma | Store `updatedAt` per field; use a fractional-index library for ordering |
| Incremental rewrite behind an interop wall | Slack, Arc | Interface boundary, one feature at a time, ship every step |
| Cache expensive render work | Windows Terminal, Zed | Cache text measurement, icons, layouts |
| Documented key hierarchy | 1Password, Bitwarden, Signal | One-page security design doc with a diagram, versioned blobs |
| Upgradeable crypto parameters | Bitwarden, Signal | Store KDF params and algorithm version with every vault |

## Decision guide

| If you are building... | Copy this | Not this (yet) |
|---|---|---|
| A desktop utility with plugins | Raycast's single worker + declarative UI | VS Code's full multi-process layout |
| A notes or editor app with optional sync | Linear's sync ID log; Figma's per-field LWW | Yjs/Automerge CRDTs, unless you need peer-to-peer or rich text merging |
| A collaborative canvas or board | Figma's per-document room on the server | OT |
| A fast list/grid UI in WPF/WinUI | Virtualisation and caching first | A custom GPU UI framework like GPUI |
| An app that stores secrets or encrypted user data | 1Password/Bitwarden key hierarchy, Argon2id, public design doc | A custom protocol or homemade crypto |
| A messenger or E2E sharing | libsignal / MLS | Your own ratchet |
| An old app you want to modernise | Slack's strangler rewrite | A big-bang rewrite |

## Worked example

**Task:** decide three architecture questions for v1 of an end-to-end encrypted notes app (WPF desktop client with optional cloud sync): how keys are derived, whether to allow plugins, and how sync should feel.

1. **Key derivation (sections 10 and 11):** compare 1Password's Two-Secret Key Derivation (account password plus a device-generated Secret Key, so a stolen server copy cannot be brute-forced from the password alone) with Bitwarden's approach (password through a KDF, a public whitepaper describing every key). Decision for v1: Argon2id from the account password plus an optional device-held secret, with a notebook key per notebook, written up in a public security page in the style of Bitwarden's whitepaper. Recorded in an architecture decision record ([[Architecture Decision Records]]).
2. **Plugins (sections 1 and 2):** VS Code runs extensions in a separate extension-host process talking over RPC; Obsidian gives plugins full access and is honest about it. An app whose selling point is "nobody else can read your notes" cannot accept Obsidian's model. Decision: no third-party plugins in v1; if ever added, they run out of process with a narrow API, as in VS Code ([[Plugin and Extension Architectures]]).
3. **Sync feel (section 4 Linear):** Linear keeps a local copy and syncs changes in the background, so the UI never waits on the network. Decision: notes always open from the local encrypted database; sync runs in the background and merges per note ([[Sync Engines for Local-First Apps - Server Side]], [[Sync and Conflict Resolution as Architecture]]).
4. **Sharing later (section 12 Signal):** if sharing notebooks between users is added, read Signal's X3DH and Double Ratchet section for the shape of key exchange, then use a vetted library ([[Crypto Libraries - Don't Roll Your Own]]).
5. **Not taken:** Zed's GPU renderer and Arc's Swift-on-Windows approach. WPF is enough for this app.

## Pitfalls

- **Copying big-company architecture too early.** VS Code has a main process, shared process, pty host, extension host and sandboxed renderers because it has millions of users and thousands of extensions. A solo tool with one worker process is fine. Fix: write down the actual problem (crash isolation? CPU on UI thread?) and add one process for that problem only.
- **Picking a CRDT library because Figma "does multiplayer".** Figma explicitly avoided full CRDTs because it has a server. Fix: if you have a server, start with server ordering plus per-field last-writer-wins.
- **Building a GPU UI framework for a CRUD app.** Zed and Windows Terminal render text all day; your settings dialog does not. Fix: profile first; fix UI-thread work and virtualisation before touching rendering.
- **Full-trust plugins without telling users.** Obsidian gets away with it by being explicit and defaulting to Restricted mode. Fix: default third-party code off and document what plugins can access.
- **Big-bang rewrites.** Slack avoided one deliberately. Fix: interop boundary plus incremental replacement.
- **Inventing crypto because a whitepaper made it look simple.** The whitepapers describe compositions of standard, reviewed primitives. Fix: use libsodium, .NET's `System.Security.Cryptography`, or libsignal; never your own ciphers or protocols.
- **Hard-coding KDF parameters.** Bitwarden raised its default to 600,000 iterations after earlier lower defaults. Fix: store parameters with the data and support re-keying.
- **Trusting secondary summaries for numbers.** Several blog summaries of these posts add figures the originals do not contain. Fix: cite the primary post and re-check numbers before publishing them.

## FAQ

**Why does VS Code run extensions in a separate process?**
So a slow or crashing extension cannot freeze or crash the editor UI, and so extensions only reach the editor through a defined API. The same idea fits any app that runs third-party code.

**Is Obsidian's "plugins can do anything" model acceptable?**
For a notes app with clear warnings, it is a trade-off Obsidian chose openly. For a security app, no.

**What is special about 1Password's Secret Key?**
A random key created on the device is mixed with the master password, so a stolen server copy cannot be attacked by guessing the password alone. The cost is that users must keep the Secret Key safe.

**Should I copy Bitwarden's architecture?**
Copy its transparency: a public whitepaper and audits. Its code is GPL/AGPL, so design your own implementation.

**How does Linear feel so fast?**
A local-first sync engine: the app reads and writes a local copy and syncs in the background. Section 4 has the details.

**Is Electron a mistake for a desktop app?**
Slack (section 6) shows Electron can be made fast with careful work. For a Windows-only utility, native WPF or WinUI is usually lighter; see [[Windows Desktop Stack Picks]].

**What can a solo dev learn from Windows Terminal's renderer?**
Cache what is expensive to draw (glyphs) and redraw only what changed. The same idea helps any custom-drawn control.

## Unverified / changes fast

- Linear's internal details (IndexedDB, MobX, sync IDs, lazy loading) come from Tuomas Artman's talks; the 2023 web page is only a summary of the video. Not re-watched for this note.
- Raycast blog post year and the newer cross-platform architecture ("A Technical Deep Dive Into the New Raycast") were not read.
- Windows Terminal: AtlasEngine being the default renderer is from secondary sources.
- Arc: the ~80% shared-code figure is from press coverage. Dia architecture: no published engineering write-up found.
- Bitwarden Argon2id default values differ between help pages; check the current KDF page before quoting.
- 1Password whitepaper version (0.5.2, 2026-01-22) changes over time; always link the latest PDF.
- Figma WebGPU renderer post: found in search, not read.
- **Dropped:** Discord desktop/Electron architecture. No primary Discord engineering post about the desktop client was found within the research budget, so it is not covered here.

## Sources

| Source | What it confirmed | Checked |
|---|---|---|
| code.visualstudio.com/blogs/2022/11/28/vscode-sandbox | Extension host in utility process, MessagePort, timeline 2020 to 2023 | 2026-11 |
| obsidian.md/help/plugin-security | Restricted mode default, plugins inherit full access, automated scans + manual review | 2026-11 |
| figma.com/blog/how-figmas-multiplayer-technology-works/ (2019-10-16) | Per-document server process, LWW per property, fractional indexing, offline, no OT/CRDT | 2026-11 |
| figma.com/blog/webassembly-cut-figmas-load-time-by-3x/ (2017) | 3x load-time gain, Firefox-only at first | 2026-11 (search) |
| figma.com/blog/figma-faster/ | 29 s to under 8 s for a large document | 2026-11 (search) |
| linear.app/now/scaling-the-linear-sync-engine (2023-06-29) | Talk exists, topics covered | 2026-11 |
| github.com/wzhudev/reverse-linear-sync-engine | Community study of Linear's sync engine | 2026-11 (search) |
| zed.dev/blog/videogame (2023-03-07) | 8.33 ms frame budget, GPU rendering, Evan Wallace shadow technique | 2026-11 (search) |
| zed.dev/blog/120fps (2024-02) | Metal pipeline optimisation follow-up | 2026-11 (search) |
| slack.engineering/rebuilding-slack-on-the-desktop/ (2019-07-22) | Incremental rewrite, interop rules, React/Redux, one Electron process per workspace before | 2026-11 |
| raycast.com/blog/how-raycast-api-extensions-work; developers.raycast.com (FAQ, Security) | Single child Node process, custom React reconciler, AppKit views | 2026-11 (search) |
| github.com/microsoft/terminal/pull/11623 (2021-10) | AtlasEngine design: DirectWrite rasterises, Direct3D + HLSL places | 2026-11 (search) |
| swift.org/blog/swift-everywhere-windows-interop/ (2023) | Swift on Windows, COM/WinRT interop for Arc | 2026-11 (search) |
| agilebits.github.io/security-design/1Password_Security_Design.pdf (0.5.2, 2026-01-22) | 2SKD, SRP, recovery trade-off | 2026-11 (search) |
| 1password.com/blog/developers-how-we-use-srp-and-you-can-too | SRP with PBKDF2 and 4096-bit group | 2026-11 (search) |
| bitwarden.com/help/bitwarden-security-white-paper/ | Zero-knowledge, PBKDF2 600,000, Argon2id since 2023.2.0 | 2026-11 (search) |
| signal.org/blog/pqxdh/ (2023-09); signal.org/blog/spqr/ (2025); signal.org/docs | PQXDH, SPQR Triple Ratchet, X3DH/Double Ratchet specs | 2026-11 (search) |

## Related
- [[Architecture Case Studies - Web, Backend and SaaS]]
- [[Architecture Case Studies - Games and Roblox]]
- [[Plugin and Extension Architectures]]
- [[Multi-Process Desktop Architecture]]
- [[Sync Engines for Local-First Apps - Server Side]]
- [[Sync and Conflict Resolution as Architecture]]
- [[Password Manager Architecture]]
- [[Crypto Libraries - Don't Roll Your Own]]
- [[Refactoring Legacy Code Safely]]
- [[Performance and Startup Time for Desktop Apps]]
- [[Architecture Styles for Small Apps]]
