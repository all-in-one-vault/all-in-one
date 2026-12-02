---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, open-source, devtools, cli, ai, mcp, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Checked open-source repos for editors, plugin systems, AI coding agents, LLM chat apps, MCP servers and SDKs, Anthropic SDKs and cookbooks, local LLM runtimes and best-in-class CLIs (VS Code, Zed, Obsidian sample plugin, Raycast, Continue, Cline, Open WebUI, LibreChat, MCP, Claude cookbooks, llm, Ollama, llama.cpp, ripgrep, bat, fd, gh, Charm, Spectre.Console; added 2026-12-01: VS Code extension samples, Codex CLI, Gemini CLI, Aider, Helix, lazygit, uv, MCP Inspector and the split MCP TypeScript SDK v2) with licence, activity and the folders worth studying."
use-when: ["building a VS Code, Obsidian, Raycast or Zed extension and wanting a real example", "building an MCP server or client in C# or TypeScript", "adding LLM tool use, an agent loop or a chat UI to an app", "designing a CLI with great UX (colours, prompts, JSON output, plugins)", "checking if code from an AI or dev-tool repo can go into a paid closed-source product"]
stack: [typescript, csharp, dotnet, rust, go, python, electron, mcp, llm]
level: intermediate
---

# Reference Repos - Developer Tools, Editors and AI Apps

> [!summary] TL;DR
> - **C# dev, start here:** `modelcontextprotocol/csharp-sdk` `samples/` (MCP servers in ASP.NET Core, OAuth-protected servers), `anthropics/anthropic-sdk-csharp`, and `Spectre.Console` (+ the split-out `spectre.console.cli`) for CLI UX. All permissive.
> - **Best plugin-system references:** VS Code `src/vs/workbench/api/common/extHost.protocol.ts` (extension host over RPC, MIT), Zed `crates/extension_api` (WASM + WIT, Apache-2.0 crate inside a GPL repo), `simonw/llm` `hookspecs.py` (Python plugins, Apache-2.0), gh `pkg/extensions` (MIT).
> - **Best LLM tool-use references:** `anthropics/claude-cookbooks` `tool_use/` (MIT), Continue `core/tools/` and Cline `sdk/packages/` (Apache-2.0), LibreChat `packages/api/src/mcp/` (MIT).
> - **Not freely copyable:** Zed (GPL-3.0-or-later, except crates marked Apache-2.0), Open WebUI (custom licence with a branding clause over 50 users), Claude Code and the Claude Agent SDK TypeScript repo (proprietary, "All rights reserved").
> - **Licence change in progress:** MCP repos are moving from MIT to Apache-2.0; new code is Apache-2.0, older code stays MIT until authors agree. Both are fine for a paid app with notices.

## Use this note when

- You are building a dev tool, editor extension, CLI, MCP server, chat app or AI feature and want real code to learn from.
- An AI assistant needs to know which folder in which repo shows a pattern (agent loop, tool approval, extension host, TTY detection).
- You need the licence answer before copying.

Read something else when:
- You need SaaS/web-app repos → [[Reference Repos - Websites and Web Apps]].
- You need backend/API repos (eShop, Keygen, Nakama) → [[Reference Repos - Backends and APIs]].
- You want the how-to rather than examples: [[MCP for App Developers]], [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]], [[CLI Tools Build Guide]], [[VS Code and Obsidian Plugins Build Guide]].

## How an AI should use this note

- **Open it when building a plugin system, an AI feature (tool use, MCP, chat UI), a local-LLM integration or a CLI,** to find a shipped example of the pattern.
- **Use the TL;DR's "best references" lines to pick one repo per question.** For C#, start with `modelcontextprotocol/csharp-sdk` `samples/`, `anthropics/anthropic-sdk-csharp` and Spectre.Console.
- **Licence traps here are unusual:** Zed is GPL except crates marked Apache-2.0; Open WebUI has a branding clause over 50 users; the Claude Code repo and the Claude Agent SDK TypeScript repo are proprietary. Read the licence line before copying.
- **AI SDKs and MCP move monthly.** Check the SDK's latest release and the MCP spec revision (`2026-07-28` per [[Standards, RFCs and Specs Every App Developer Meets]]) before trusting sample code from this note's 2026-11-28 snapshot.
- **For Claude API details, read the official docs** via [[Official Documentation Directory]]; cookbooks show patterns, not the current parameter list.
- **Cite like this:** "Tool-loop pattern from anthropics/claude-cookbooks `tool_use/` (MIT, checked 2026-11-28)". The copy workflow is in "How an AI should use these repos" below.

## Licence key for a paid, closed-source app

General guidance, not legal advice.

| Licence | Copy code into a closed paid app? | Notes |
|---|---|---|
| MIT, 0BSD, Unlicense, BSD | Yes | Keep the notice (0BSD/Unlicense need none). |
| Apache-2.0 | Yes | Keep licence + `NOTICE`; mark changes. |
| "MIT → Apache-2.0 transition" (MCP) | Yes | Some files are MIT, some Apache; keep both notices. Docs are CC-BY-4.0. |
| GPL-3.0-or-later (Zed) | No | Except crates whose `Cargo.toml` says `Apache-2.0` (for example `gpui`). |
| Open WebUI licence | Not as a rebrand | BSD-3 style plus a clause: you may not remove "Open WebUI" branding if more than 50 end users in a rolling 30 days, without written permission or an enterprise licence. |
| Proprietary ("All rights reserved", Anthropic Commercial Terms) | No | Claude Code repo and Claude Agent SDK TS repo: read the examples, use the published product under its terms. |

Using a tool (running ripgrep, calling Ollama's API) is different from copying its code. Bundling a binary in your installer is distribution: include its licence.

## Quick pick

Activity = latest commit on the default branch from GitHub commit feeds, 2026-11-28. Stars only where the API returned them that day.

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| [microsoft/vscode](https://github.com/microsoft/vscode) | Extension host, DI services, command/keybinding system | MIT (Code - OSS) | TypeScript, Electron | 2026-11-28, ~196k |
| [obsidianmd/obsidian-sample-plugin](https://github.com/obsidianmd/obsidian-sample-plugin) | Obsidian plugin skeleton + release flow | 0BSD | TypeScript, esbuild | 2026-08-02, ~4.8k |
| [raycast/extensions](https://github.com/raycast/extensions) | Thousands of small extensions to copy from | MIT | TypeScript, React | 2026-11-28, ~7.9k |
| [zed-industries/zed](https://github.com/zed-industries/zed) | GPU UI framework, WASM extensions, agent panel | GPL-3.0-or-later + Apache-2.0 crates | Rust | 2026-11-28, ~96k |
| [continuedev/continue](https://github.com/continuedev/continue) | IDE agent: providers, tools, context, indexing | Apache-2.0 | TypeScript | 2026-11-27, ~36.6k |
| [cline/cline](https://github.com/cline/cline) | Coding agent as SDK, VS Code extension and CLI | Apache-2.0 | TypeScript | 2026-11-27, ~72k |
| [open-webui/open-webui](https://github.com/open-webui/open-webui) | Self-hosted chat UI: RAG, tools, pipelines, SSO | Open WebUI licence (branding clause) | Python FastAPI, SvelteKit | 2026-11-25 |
| [danny-avila/LibreChat](https://github.com/danny-avila/LibreChat) | Multi-provider chat app, agents, MCP client | MIT | Node/Express, React, MongoDB | 2026-11-20 |
| [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | Reference MCP servers | MIT → Apache-2.0 | TypeScript, Python | 2026-11-27 |
| [modelcontextprotocol/csharp-sdk](https://github.com/modelcontextprotocol/csharp-sdk) | MCP in .NET (servers, clients, OAuth) | MIT → Apache-2.0 | C#, ASP.NET Core | 2026-11-24 |
| [modelcontextprotocol/typescript-sdk](https://github.com/modelcontextprotocol/typescript-sdk) | MCP in TypeScript | MIT → Apache-2.0 | TypeScript | 2026-11-18 |
| [modelcontextprotocol/python-sdk](https://github.com/modelcontextprotocol/python-sdk) | MCP in Python (FastMCP style) | MIT | Python | 2026-11-05 |
| [modelcontextprotocol/inspector](https://github.com/modelcontextprotocol/inspector) | Debugging MCP servers | not checked | TypeScript | 2026-11-27 |
| [modelcontextprotocol/registry](https://github.com/modelcontextprotocol/registry) | The official MCP server registry | not checked | Go | 2026-11-28 |
| [anthropics/claude-cookbooks](https://github.com/anthropics/claude-cookbooks) | Tool use, agents, memory, caching, evals recipes | MIT | Python notebooks | 2026-11-20 |
| [anthropics/anthropic-sdk-typescript](https://github.com/anthropics/anthropic-sdk-typescript) | Official TS SDK | Apache-2.0 | TypeScript | 2026-11-24 |
| [anthropics/anthropic-sdk-python](https://github.com/anthropics/anthropic-sdk-python) | Official Python SDK | Apache-2.0 | Python | 2026-11-24 |
| [anthropics/anthropic-sdk-csharp](https://github.com/anthropics/anthropic-sdk-csharp) | Official C# SDK | Apache-2.0 | C# | 2026-11-24 |
| [anthropics/claude-code](https://github.com/anthropics/claude-code) | Hooks, settings, plugins, mods examples | Proprietary | (product repo, not source) | 2026-11-28 |
| [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | Official Claude Code plugins | not checked | Markdown, JSON, scripts | 2026-11-25 |
| [simonw/llm](https://github.com/simonw/llm) | Plugin-based LLM CLI, logging to SQLite | Apache-2.0 | Python, Click, pluggy | 2026-11-17 |
| [ollama/ollama](https://github.com/ollama/ollama) | Local model server, OpenAI/Anthropic-compatible APIs | MIT | Go | 2026-11-27 |
| [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) | Local inference engine, `llama-server` | MIT | C/C++ | 2026-11-28 |
| [BurntSushi/ripgrep](https://github.com/BurntSushi/ripgrep) | Fast search CLI, reusable crates | Unlicense OR MIT | Rust | 2026-11-24 |
| [sharkdp/bat](https://github.com/sharkdp/bat) | Pipe-aware pretty output, paging | MIT OR Apache-2.0 | Rust | 2026-11-28 |
| [sharkdp/fd](https://github.com/sharkdp/fd) | Friendly defaults for a classic tool | MIT OR Apache-2.0 | Rust | 2026-11-28 |
| [cli/cli](https://github.com/cli/cli) | Big CLI layout, auth, extensions, `--json` | MIT | Go, Cobra | 2026-11-26 |
| [charmbracelet/bubbletea](https://github.com/charmbracelet/bubbletea) (+ [gum](https://github.com/charmbracelet/gum), [lipgloss](https://github.com/charmbracelet/lipgloss)) | Terminal UIs, Elm architecture | MIT | Go | 2026-11-26 |
| [spectreconsole/spectre.console](https://github.com/spectreconsole/spectre.console) (+ [spectre.console.cli](https://github.com/spectreconsole/spectre.console.cli)) | .NET console UI and command parsing | MIT | C# | 2026-11-22 (cli: 2026-09-29) |

---

## 1. Editors and plugin systems

### VS Code (Code - OSS)
- **URL:** https://github.com/microsoft/vscode
- **Licence:** MIT for the source. The "Visual Studio Code" product you download is a Microsoft build under a separate product licence, and the Marketplace has its own terms. Copying source is fine; copying the name and logo is not.
- **Stack:** TypeScript, Electron, a custom DI system, Monaco editor.
- **Activity:** very active (2026-11-28).
- **What to study:**
  - `src/vs/base/` — the utility layer: `Emitter`/`Event`, `IDisposable` + `DisposableStore` (**lifecycle cleanup** done right), async helpers (throttlers, delayers, cancellation tokens).
  - `src/vs/platform/` — services each defined by an interface + `createDecorator` id and injected via constructors (`platform/instantiation`). A strong **DI-without-a-framework** pattern. `platform/contextkey/` is the **"when" clause engine** for enabling commands and keybindings by state; `platform/commands/`, `platform/keybinding/`, `platform/configuration/` show the command palette and settings plumbing.
  - `src/vs/workbench/api/common/extHost.protocol.ts` — the **RPC contract between the UI process and the extension host process**; `extHost.api.impl.ts` builds the public `vscode` API object from it. This is the reference for running untrusted plugins out of process.
  - `src/vs/workbench/api/common/extHostChatAgents2.ts` and neighbours — how chat/agent features are exposed to extensions.
  - `src/vs/code/` (Electron main), `src/vs/server/` (remote/web server), `src/vs/editor/` (Monaco).
  - Root `extensions/` — built-in extensions written against the public API; real examples of language features, git, markdown preview.
- **Don't copy:** the whole workbench into an Electron app; it is huge. Copy the disposable, context-key and DI ideas. For your own extension follow [[Template - VS Code Extension]].

### Zed
- **URL:** https://github.com/zed-industries/zed
- **Licence:** README says "licensed primarily under GPL-3.0-or-later, with Apache-2.0 components where marked". `crates/gpui/Cargo.toml` says `Apache-2.0`. **Check each crate's `Cargo.toml` before copying.**
- **Stack:** Rust, GPUI (own GPU-rendered UI framework), Tree-sitter, LSP, WASM extensions.
- **Activity:** very active (2026-11-28).
- **What to study** (under `crates/`):
  - `gpui/` (Apache-2.0) — a GPU-accelerated **immediate/retained hybrid UI framework**; `gpui/examples/` are small and runnable.
  - `extension_api/` with its `wit/` folder — **WASM extensions defined by WIT interfaces**: a safe, versioned plugin ABI. The best modern reference if you ever need sandboxed plugins.
  - `agent/`, `agent_ui/`, `agent_settings/`, `agent_servers/`, `acp_thread/`, `acp_tools/` — the agent panel and the **Agent Client Protocol** (editor ↔ external coding agents such as Claude Code).
  - `context_server/` — Zed's **MCP client**.
  - `command_palette/`, `auto_update/`, `collab/` + `collab_ui/` (multiplayer editing), `anthropic/` (provider client).
- **Don't copy:** GPL crates into closed apps.

### Obsidian sample plugin
- **URL:** https://github.com/obsidianmd/obsidian-sample-plugin
- **Licence:** 0BSD (no notice needed).
- **Stack:** TypeScript, esbuild, ESLint.
- **Activity:** 2026-08-02 (a template; changes rarely).
- **What to study:** `src/` (plugin class with `onload`/`onunload`, commands, ribbon icon, settings tab, `registerEvent` for automatic cleanup), `manifest.json` + `versions.json` + `version-bump.mjs` (**minimum app version mapping** for releases), `esbuild.config.mjs` (bundle to one `main.js`), `.github/workflows/` (release assets on tag), `AGENTS.md` (how Obsidian briefs AI agents for plugin work).
- Pairs with [[VS Code and Obsidian Plugins Build Guide]].

### Raycast extensions
- **URL:** https://github.com/raycast/extensions
- **Licence:** MIT (repo-level).
- **Stack:** TypeScript, React (Raycast's own renderer), `@raycast/api`.
- **Activity:** very active (2026-11-28); every store extension lives here.
- **What to study:** `extensions/` (pick any popular one: `package.json` is the **manifest** with commands, preferences and arguments; `src/` holds one React component per command), `examples/api-examples/` and `examples/todo-list/` (official minimal examples), `docs/` (API docs source), `CONTRIBUTING.md` and `.github/` (how a store reviews thousands of community PRs: automated checks, ownership).
- Pairs with [[Raycast and PowerToys Command Palette Extensions]].

---

## 2. AI coding agents

### Continue
- **URL:** https://github.com/continuedev/continue
- **Licence:** Apache-2.0.
- **Stack:** TypeScript monorepo: `core/` (shared engine), `extensions/` (VS Code, JetBrains), `gui/` (React webview), `binary/` (core packaged for JetBrains), `packages/`, `docs/`.
- **Activity:** active (2026-11-27).
- **What to study** (under `core/`):
  - `llm/` — **one interface over many model providers** (Anthropic, OpenAI, Ollama, etc.) with streaming and tool calls.
  - `tools/` — tool definitions and implementations (read file, edit, search, run terminal command) for the agent.
  - `context/` — **context providers** ("@file", "@docs", "@codebase") as plug-ins.
  - `indexing/` — local codebase indexing (embeddings + full-text) with incremental updates.
  - `autocomplete/` and `nextEdit/` — inline completion and next-edit prediction pipelines (debounce, cache, prompt templates).
  - `protocol/` — typed messages between IDE, core and webview: the **three-process messaging** pattern.
  - `config/` — YAML config with model roles; `promptFiles/` — reusable prompt files.
- **Don't copy:** wholesale; but Apache-2.0 means you can lift a provider adapter with notice.

### Cline
- **URL:** https://github.com/cline/cline
- **Licence:** Apache-2.0.
- **Stack:** TypeScript monorepo (Bun). The old top-level `src/` is gone; now `apps/` (`vscode/`, `cli/`, `examples/`, `cline-hub/`) and `sdk/packages/` (`agents/`, `core/`, `llms/`, `sdk/`, `shared/`, `ui/`).
- **Activity:** very active (2026-11-27), ~72k stars.
- **What to study:**
  - `sdk/ARCHITECTURE.md` — read first; explains the agent/core/llms split.
  - `sdk/packages/core/` and `sdk/packages/agents/` — the **agent loop**: model call → tool request → approval → execute → feed result back.
  - `sdk/packages/llms/` — provider adapters.
  - `apps/vscode/` — the same agent embedded in an editor; `apps/cli/` — headless/terminal use; `apps/examples/` — SDK usage.
  - `.clinerules/`, `AGENTS.md`, `evals/` — project rules for the agent and an eval harness for agent changes (compare [[Evaluating AI Features - Evals and Golden Sets]]).
- **Patterns to copy as ideas:** human approval per risky tool call, plan vs act modes, checkpoints you can roll back. (These are long-standing Cline features; where they live in the new SDK layout is **unverified**.)

### Claude Code (repo) and official plugins
- **URL:** https://github.com/anthropics/claude-code and https://github.com/anthropics/claude-plugins-official
- **Licence:** Claude Code repo: **proprietary** ("© Anthropic PBC. All rights reserved. Use is subject to Anthropic's Commercial Terms"). The repo is the issue tracker, changelog and examples, not the product source. Plugins repo licence: not checked.
- **Activity:** both active (2026-11-28, 2026-11-25).
- **What to study:**
  - `examples/hooks/` — hook scripts (pre/post tool use) to enforce rules; `examples/settings/` — settings files; `examples/mdm/` — managed settings for organisations; `examples/gateway/` — routing through an LLM gateway.
  - `mods/` (`agents-md/`, `diff/`, `privacy/`, `telemetry/`, `sec-default/`, `hipaa-default/`, `easel/`) — examples of the newer "mods" customisation layer.
  - `plugins/README.md` — the plugin structure (commands, agents, hooks, MCP servers); it notes that Anthropic's plugins are developed in `claude-plugins-official`.
  - `CHANGELOG.md` — the most reliable record of what changed when.
  - In `claude-plugins-official`: real plugins to copy the **layout** from for your own (see [[Claude Code Skills and Plugins for Your Own Workflow]]).
- **Also:** `anthropics/claude-agent-sdk-typescript` exists (active 2026-11-25) under the same proprietary notice; use it as a dependency under its terms (see [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]).

---

## 3. LLM chat apps

### Open WebUI
- **URL:** https://github.com/open-webui/open-webui
- **Licence:** **Open WebUI License** — BSD-3 style plus a branding clause: you must keep "Open WebUI" branding unless you have 50 or fewer end users in a rolling 30-day window, written permission, or an enterprise licence. Not suitable as a white-label base for a paid product.
- **Stack:** Python FastAPI backend (`backend/open_webui/`), SvelteKit front end (`src/`), Alembic migrations, websockets.
- **Activity:** active (2026-11-25).
- **What to study:**
  - `backend/open_webui/routers/` — one file per feature: `auths.py`, `mfa.py`, `scim.py` (enterprise user provisioning), `chats.py`, `tools.py`, `functions.py` (**admin-uploaded Python plugins**), `pipelines.py`, `retrieval.py` + `knowledge.py` (RAG), `ollama.py` and `openai.py` (**proxying model providers**), `memories.py`, `evaluations.py` (arena-style model ratings).
  - `backend/open_webui/retrieval/` — document loaders, chunking and pluggable vector DBs (pairs with [[RAG - Embeddings, Chunking and Vector Stores]]).
  - `backend/open_webui/socket/` — streaming and collaboration over websockets.
  - `src/lib/apis/` (typed client per backend router), `src/lib/stores/`, `src/lib/pyodide/` (running Python in the browser for code execution).
- **Don't copy:** branding removal; code into a rebranded product.

### LibreChat
- **URL:** https://github.com/danny-avila/LibreChat
- **Licence:** MIT.
- **Stack:** Node/Express (`api/`), React (`client/`), MongoDB via Mongoose, workspace packages under `packages/`.
- **Activity:** active (2026-11-20).
- **What to study:**
  - `packages/api/src/mcp/` — a production **MCP client** inside a multi-user app (per-user connections, OAuth for MCP servers).
  - `packages/api/src/agents/` and `tools/` — agents with tool use across providers.
  - `packages/api/src/auth/`, `oauth/`, `acl/` — auth and **access-control lists** for shared agents and prompts.
  - `packages/api/src/memory/`, `files/`, `artifacts/`, `prompts/`, `shared-links/`, `schedules/` — features most chat apps end up needing.
  - `packages/api/src/apiKeys/`, `clientlimits/`, `protection/` — per-user keys, rate and usage limits (compare [[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
  - `packages/data-provider/` — shared request/response types and endpoint definitions used by server and client; `packages/data-schemas/` — Mongoose schemas.
  - `api/strategies/` — Passport strategies (OAuth, LDAP, OpenID).
- **Good for:** copying (MIT) a provider-agnostic chat backend design.

---

## 4. MCP: servers, SDKs and tooling

### Reference servers
- **URL:** https://github.com/modelcontextprotocol/servers
- **Licence:** transition from MIT to Apache-2.0 (new code Apache-2.0; older MIT code stays MIT until relicensed; docs CC-BY-4.0).
- **Activity:** active (2026-11-27).
- **What to study** (under `src/`, now only seven servers): `everything/` (exercises **every protocol feature**: tools, resources, prompts, sampling, notifications; use it to test a client), `filesystem/` (**roots and path sandboxing**; the security model for file access), `fetch/` (HTML to Markdown for models), `git/`, `memory/` (a knowledge-graph memory store), `sequentialthinking/`, `time/`.
- The README links to the official [registry](https://github.com/modelcontextprotocol/registry) for third-party servers.

### C# SDK
- **URL:** https://github.com/modelcontextprotocol/csharp-sdk
- **Licence:** MIT → Apache-2.0 transition (as above).
- **Activity:** active (2026-11-24).
- **What to study** (under `samples/`): `QuickstartWeatherServer/` (stdio server with attribute-based tools), `AspNetCoreMcpServer/` (**HTTP MCP server in ASP.NET Core**), `AspNetCoreMcpPerSessionTools/` (different tools per session/user), `ProtectedMcpServer/` + `ProtectedMcpClient/` (**OAuth-protected MCP**), `QuickstartClient/` and `ChatWithTools/` (client side with `Microsoft.Extensions.AI`), `EverythingServer/`, `FileBasedMcpServer/`, `InMemoryTransport/` (testing without processes), `TestServerWithHosting/` (generic host), `SkillsServer/` + `SkillsClient/`, `TasksExtension/`, `WeatherAppServer/`.
- **Use with:** [[Building an MCP Server for Your App]] and [[Claude API from .NET]].

### TypeScript and Python SDKs
- **TypeScript:** https://github.com/modelcontextprotocol/typescript-sdk — MIT → Apache-2.0; a pnpm monorepo (`packages/`, `examples/`, `docs/`, `skills/`, plus `VERSIONING.md`, `ROADMAP.md`, `DEPENDENCY_POLICY.md`). Study `examples/` for server and client setups; `VERSIONING.md` for how a protocol SDK handles spec versions. Package names inside `packages/` were not checked (**unverified**).
- **Python:** https://github.com/modelcontextprotocol/python-sdk — MIT (licence file still plain MIT on 2026-11-28); decorator-style servers.
- **Inspector:** https://github.com/modelcontextprotocol/inspector — run it against your server before shipping (licence not checked).

---

## 5. Anthropic SDKs and cookbooks

### Claude cookbooks
- **URL:** https://github.com/anthropics/claude-cookbooks (the current name; older links to "anthropic-cookbook" may redirect)
- **Licence:** MIT.
- **Stack:** Python notebooks with `uv`; a `registry.yaml` index.
- **Activity:** active (2026-11-20).
- **What to study:**
  - `tool_use/` — `parallel_tools.ipynb`, `tool_choice.ipynb`, `extracting_structured_json.ipynb`, `customer_service_agent.ipynb`, `memory_cookbook.ipynb` + `memory_tool.py`, `automatic-context-compaction.ipynb`, `programmatic_tool_calling_ptc.ipynb`, `tool_search_with_embeddings.ipynb`, `tool_search_alternate_approaches.ipynb`, plus a Pydantic tool-schema notebook. This is the core reference for [[Structured Outputs and Tool Use]].
  - `patterns/agents/` — agent workflow patterns (chaining, routing, orchestrator-workers, evaluator-optimizer).
  - `claude_agent_sdk/` and `managed_agents/` — Agent SDK and Managed Agents walkthroughs.
  - `skills/` — Agent Skills examples.
  - `capabilities/`, `extended_thinking/`, `multimodal/`, `cost_optimization/`, `latency_optimization/`, `observability/`, `evals/agentic_search/`, `tool_evaluation/`, `finetuning/`, `third_party/`.
- **Port to your stack:** the notebooks are Python; translate with [[Claude API from TypeScript]] or [[Claude API from .NET]].

### Official SDKs
- **TypeScript** https://github.com/anthropics/anthropic-sdk-typescript, **Python** https://github.com/anthropics/anthropic-sdk-python, **C#** https://github.com/anthropics/anthropic-sdk-csharp — all Apache-2.0, all updated 2026-11-24.
- **What to study:** each repo's `examples/` folder (streaming, tool use, batches, files), the README sections on retries, timeouts and error types, and the `helpers` docs for tool runners and streaming accumulators. Treat the SDK source as generated client code: read it to understand types, not to copy.
- **Don't:** hard-code model IDs from old examples; check [[Choosing Models and Providers]].

---

## 6. Local LLM runtimes and LLM CLIs

### Ollama
- **URL:** https://github.com/ollama/ollama
- **Licence:** MIT.
- **Stack:** Go; bundles llama.cpp and a newer Go engine; MLX on Apple Silicon.
- **Activity:** very active (2026-11-27).
- **What to study:** `server/` (HTTP API, model **scheduler** that loads/unloads models by memory), `api/` (Go client and types), `openai/` and `anthropic/` (**compatibility layers** that translate OpenAI- and Anthropic-shaped requests to the native API; copy this adapter idea if your app must speak several APIs), `tools/` and `thinking/` (parsing tool calls and reasoning out of model text), `template/` (chat templates), `discover/` (**GPU detection** across CUDA, ROCm, Metal), `envconfig/` (all settings from env vars in one place), `app/` (desktop tray app), `cmd/` (CLI), `progress/` (terminal progress bars).
- Pairs with [[Local and On-Device Models on Windows]].

### llama.cpp
- **URL:** https://github.com/ggml-org/llama.cpp
- **Licence:** MIT.
- **Stack:** C/C++, `ggml` tensor library, GGUF model format.
- **Activity:** extremely active (2026-11-28).
- **What to study** (under `tools/`): `server/` (`llama-server`: OpenAI-compatible HTTP API with a built-in web UI; slots, batching, grammar-constrained output), `cli/`, `quantize/`, `llama-bench/` (benchmarking method), `mtmd/` (multimodal), `rpc/` (distributed inference), `tts/`, `gguf-split/`.
- **Use it** as an engine (via Ollama, LLamaSharp or `llama-server`), not as code to copy.

### simonw/llm
- **URL:** https://github.com/simonw/llm
- **Licence:** Apache-2.0.
- **Stack:** Python, Click, pluggy, SQLite.
- **Activity:** active (2026-11-17).
- **What to study** (under `llm/`): `hookspecs.py` + `plugins.py` (**pluggy plugin system**: plugins add models, commands, tools, embedding models), `models.py` (one model abstraction for many providers), `tools.py` (tool calling from the CLI), `embeddings.py`, `logs.py` + `migrations.py` (**every prompt and response logged to SQLite** with schema migrations), `templates.py`, `cli.py`, `default_plugins/`.
- **Pattern to copy:** a small core plus plugins discovered via package entry points; logging all AI calls locally (compare [[Observability and Usage-Cost Reporting for AI Calls]]).

---

## 7. CLI UX references

### ripgrep
- **URL:** https://github.com/BurntSushi/ripgrep
- **Licence:** Unlicense OR MIT (your choice).
- **Stack:** Rust workspace.
- **Activity:** 2026-11-24.
- **What to study** (under `crates/`): `ignore/` (**gitignore-aware parallel directory walker**, also used by fd and many other tools), `globset/`, `searcher/` (line-oriented search with binary detection and mmap choices), `printer/` (standard, JSON and summary output formats), `cli/` (TTY detection, decompression, process helpers), `core/` (argument parsing and the main flow), `regex/` and `pcre2/` (swappable regex engines behind one `matcher/` trait).
- **UX ideas:** smart defaults (respect `.gitignore`, skip hidden and binary), `--json` output for tools, a config file via env var.

### bat and fd
- **URLs:** https://github.com/sharkdp/bat and https://github.com/sharkdp/fd
- **Licence:** MIT OR Apache-2.0 (dual files `LICENSE-MIT` and `LICENSE-APACHE`).
- **Activity:** both 2026-11-28.
- **What to study:** **pipe-awareness** (bat behaves like `cat` when output is not a terminal), automatic paging, themes and syntax sets shipped as assets, `NO_COLOR` and `LS_COLORS` support, sane defaults over flags (fd: case-insensitive unless you type a capital, ignores `.gitignore`d files), shell completions and man pages built in CI.

### GitHub CLI (gh)
- **URL:** https://github.com/cli/cli
- **Licence:** MIT.
- **Stack:** Go, Cobra.
- **Activity:** active (2026-11-26).
- **What to study:**
  - `pkg/cmd/<noun>/<verb>/` (`pr/`, `issue/`, `repo/`, `release/`, `auth/`, `api/`, `extension/`, `skills/`, `agent-task/` and more) — a **noun-verb command tree** where each command gets an `Options` struct and a `Factory`.
  - `pkg/cmd/factory/` + `pkg/cmdutil/` — **dependency injection for commands** (HTTP client, config, IO) so each command is unit-testable.
  - `pkg/iostreams/` — TTY detection, colour on/off, pager, spinner, "is stdout a terminal?" logic. Copy this idea into any CLI.
  - `internal/prompter/` — interactive prompts that are skipped when not a TTY.
  - `internal/authflow/` + `internal/keyring/` — **OAuth device flow** and storing tokens in the OS keychain.
  - `pkg/extensions/` — `gh extension` system: any repo named `gh-*` becomes a subcommand.
  - `pkg/jsoncolor/` and the `--json`/`--jq`/`--template` flags — machine-readable output for every list command.
  - `internal/update/` — update notifier; `internal/tableprinter/` — table vs TSV output depending on TTY; `pkg/httpmock/` — HTTP stubbing for tests.
- Pairs with [[CLI Tools Build Guide]] and [[Go for Tools and CLIs]].

### Charm: Bubble Tea, Gum, Lip Gloss
- **URLs:** https://github.com/charmbracelet/bubbletea, https://github.com/charmbracelet/gum, https://github.com/charmbracelet/lipgloss
- **Licence:** MIT (all three).
- **Activity:** 2026-11-26, 2026-11-20, 2026-11-26.
- **What to study:** Bubble Tea's **Elm architecture** (`Model`, `Update(msg)`, `View()`) and its `examples/` folder (`list-fancy/`, `file-picker/`, `progress-download/`, `chat/`, `pager/`, `realtime/`, `composable-views/`, `send-msg/`, `exec/` and dozens more); Gum's one-folder-per-command layout (`choose/`, `confirm/`, `input/`, `filter/`, `spin/`, `table/`, `write/`) showing how to wrap TUI widgets for shell scripts; Lip Gloss for declarative terminal styling.

### Spectre.Console and Spectre.Console.Cli
- **URLs:** https://github.com/spectreconsole/spectre.console and https://github.com/spectreconsole/spectre.console.cli (command parsing now lives in its own repo)
- **Licence:** MIT (both).
- **Stack:** C#/.NET.
- **Activity:** 2026-11-22 and 2026-09-29.
- **What to study:**
  - `src/Spectre.Console/Widgets/` (tables, trees, panels, charts, rules, figlet text), `Live/` (progress bars, status spinners, live displays), `Prompts/` (selection, multi-selection, text, confirmation), `Rendering/` (segments and measuring for layout).
  - `src/Spectre.Console.Testing/` — a `TestConsole` to **unit-test console output**; copy this habit with [[Snapshot Testing with Verify]].
  - `src/Spectre.Console.Ansi/` (ANSI handling split into its own package) and `src/Spectre.Console.SourceGenerator/`.
  - `spectre.console.cli` `src/` — typed `CommandSettings` classes with attributes, `CommandApp` configuration, DI integration, generated help.
- The default UI layer for [[Template - .NET CLI Tool]].

---

## Study paths by topic

| I want to learn... | Open first | Then |
|---|---|---|
| Plugin system (in-process) | `simonw/llm` `hookspecs.py` | Obsidian sample `src/`, Raycast `extensions/*/package.json` |
| Plugin system (out of process / sandboxed) | VS Code `extHost.protocol.ts` | Zed `crates/extension_api/wit/` |
| Agent loop with approvals | Cline `sdk/ARCHITECTURE.md` + `sdk/packages/core/` | Continue `core/tools/` |
| Tool use basics | Cookbooks `tool_use/` | [[Structured Outputs and Tool Use]] |
| MCP server in C# | csharp-sdk `samples/AspNetCoreMcpServer/` | `samples/ProtectedMcpServer/` |
| MCP server in TS/Python | servers `src/everything/`, `src/filesystem/` | typescript-sdk `examples/` |
| MCP client in an app | LibreChat `packages/api/src/mcp/` | Zed `crates/context_server/` |
| Multi-provider LLM adapter | Continue `core/llm/` | Ollama `openai/` + `anthropic/`, `simonw/llm` `models.py` |
| RAG in a product | Open WebUI `backend/open_webui/retrieval/` | Continue `core/indexing/` |
| Chat app auth + limits | LibreChat `packages/api/src/auth/`, `clientlimits/` | Open WebUI `routers/auths.py`, `mfa.py` |
| CLI layout | gh `pkg/cmd/` + `pkg/cmd/factory/` | Spectre.Console.Cli (for .NET) |
| CLI UX (TTY, colour, JSON) | gh `pkg/iostreams/` | ripgrep `crates/printer/`, bat |
| Terminal UI | Bubble Tea `examples/` | Spectre.Console `Live/` + `Prompts/` |
| Local model hosting | Ollama `server/` | llama.cpp `tools/server/` |
| Claude Code customisation | claude-code `examples/hooks/` | `claude-plugins-official` |

## How an AI should use these repos

1. Pick the repo in the user's language first (C#: csharp-sdk, Anthropic C# SDK, Spectre; TypeScript: Continue, Cline, LibreChat, MCP TS SDK).
2. Check the licence row; for GPL, proprietary or the Open WebUI licence, summarise and re-write.
3. Open the named folder, find the entry point, follow one request (one tool call, one command) end to end.
4. Write the pattern into the user's project following [[Agentic Coding Workflow - Plan, Build, Verify]]; add notices for copied MIT/Apache code.
5. For AI features, also apply [[Privacy, Safety and Prompt Injection Defences]] — every agent repo above treats tool output as untrusted.

## Worked example

**Task:** give a Windows audio-switcher tray tool a companion CLI (`audioswitch set "Headphones" --role comms`) that also runs as a local MCP server, so Claude can switch output devices on request.

1. **CLI shape:** Spectre.Console.Cli for commands, options and help text; borrow output conventions from ripgrep/fd/gh (quiet by default, `--json` for scripts, non-zero exit codes on failure). See [[CLI Tools Build Guide]] and [[Template - .NET CLI Tool]].
2. **MCP server:** `modelcontextprotocol/csharp-sdk` `samples/` for a stdio server. Expose three tools only (`list_devices`, `get_default_device`, `set_default_device`) with strict input schemas. Read the reference servers for naming and error style.
3. **Talk to the running tray app:** the CLI and MCP server do not call the Windows audio APIs directly; they send a request over a named pipe to the tray process ([[IPC and Background Workers]]).
4. **Safety:** follow [[MCP for App Developers]] and [[Building an MCP Server for Your App]]: no tool that runs arbitrary commands, accept only device IDs from `list_devices`, log every call.
5. **Optional in-app AI later:** `anthropics/anthropic-sdk-csharp` plus the cookbook `tool_use/` loop, with docs from [[Claude API from .NET]].
6. **Licences:** csharp-sdk is MIT/Apache-2.0 (mid-change), Spectre is MIT; add both to THIRD-PARTY-NOTICES.

---

## How to use these references (quality bar)

Developer tools and AI apps change faster than any other area in this library: SDKs split, protocols get new spec dates, CLIs ship weekly. Before copying a pattern:

- [ ] **Repo and package checked today** (repo health with `repo_health.py` from [[Reference Repos - Backends and APIs]]; package version from npm, PyPI, crates.io or NuGet).
- [ ] **Protocol or API version pinned in the code**: MCP spec date, Claude model ID, VS Code `engines.vscode`, LSP version. Write it in a comment next to the integration.
- [ ] **Repo's own agent instructions read first**: `AGENTS.md`, `CLAUDE.md` or `GEMINI.md`. On 2026-12-01 lazygit, MCP Inspector, Mantine and gemini-cli (`GEMINI.md`) had them.
- [ ] **Safety behaviour copied with the feature**: approval prompts, sandboxing, path allow-lists, untrusted-output handling. An agent loop copied without its approvals is a security bug.
- [ ] **Startup time and memory measured** for any CLI or editor extension (target: CLI help under 100 ms, extension activation lazy).
- [ ] **Licence and notices** recorded.

What great looks like: a tool where every external protocol is pinned and tested against the reference implementation (for MCP: the Inspector), every dangerous action needs explicit approval, and the CLI follows the conventions of ripgrep, gh and uv (fast, quiet by default, `--json`, clear exit codes).

## More references (added 2026-12-01)

Checked on 2026-12-01 via the GitHub API (licence, archived, last push) and repo pages; versions from npm and PyPI the same day.

| Repo | Best for | Licence | Version | Last push |
|---|---|---|---|---|
| `microsoft/vscode-extension-samples` | One small sample per VS Code API (tree views, webviews, LSP, chat participants, language model tools) | MIT | — | 2026-11-28 |
| `openai/codex` | A coding-agent CLI in Rust: sandboxing, approvals, apply-patch, MCP, app-server protocol | Apache-2.0 | `@openai/codex` 0.172.0 | 2026-12-01 |
| `google-gemini/gemini-cli` | A TypeScript agent CLI: `packages/core`, `cli`, `sdk`, `a2a-server`, `vscode-ide-companion` | Apache-2.0 | `@google/gemini-cli` 0.71.1 | 2026-12-01 |
| `Aider-AI/aider` | Pair-programming CLI; repo map with tree-sitter, edit formats, git integration | Apache-2.0 | `aider-chat` 0.86.2 | 2026-05-22 (slower) |
| `helix-editor/helix` | A modal editor in Rust split into clean crates (core, view, term, tui, lsp, dap, vcs) | MPL-2.0 | — | 2026-11-30 |
| `jesseduffield/lazygit` | The reference terminal UI for Git: keybindings, panels, integration tests | MIT | — | 2026-11-30 |
| `astral-sh/uv` | Very fast Python package manager in Rust; resolver, caching, CLI UX | Apache-2.0 / MIT | `uv` 0.13.10 | 2026-12-01 |
| `modelcontextprotocol/inspector` | The official tool for testing MCP servers by hand and in CI | MIT → Apache-2.0 (transition; see below) | `@modelcontextprotocol/inspector` 2.17.0 | 2026-12-01 |
| `modelcontextprotocol/typescript-sdk` | MCP TS SDK **v2**: split into `@modelcontextprotocol/server` and `/client` | MIT → Apache-2.0 (transition) | server/client 2.4.0; v1 `@modelcontextprotocol/sdk` 1.32.2 | — |

### VS Code extension samples
- One folder per API. Start with the sample that matches the feature, copy its `package.json` contribution points and `activationEvents`, and keep its tests. Pair with [[Template - VS Code Extension]] and [[VS Code and Obsidian Plugins Build Guide]].
- Learn the lazy-activation rule: activate on a command, language or view, never on `*`.

### Codex CLI — `openai/codex`
- `codex-rs/` is a Rust workspace of many small crates: `cli`, `apply-patch` (how edits are applied safely), `bwrap` (Linux sandboxing with bubblewrap), `codex-mcp`, `app-server` and `app-server-protocol` (the JSON protocol IDE integrations use), `config`, `config-schema`.
- **Learn:** how an agent separates the model loop from a sandboxed executor and an approval policy, and how one core serves a TUI, an IDE extension and a cloud runner through a protocol.

### Gemini CLI — `google-gemini/gemini-cli`
- `packages/core` (agent loop, tools), `packages/cli` (Ink-based terminal UI), `packages/sdk`, `packages/a2a-server` (agent-to-agent protocol server), `packages/vscode-ide-companion`. Also `evals/`, `integration-tests/`, `perf-tests/`, `memory-tests/` — a good model of testing an agent beyond unit tests.

### Aider — `Aider-AI/aider`
- `aider/repomap.py` and `aider/queries/` (tree-sitter queries) build a compact map of a repository for the model — the clearest open implementation of "give the model the shape of the codebase without the whole codebase". `aider/coders/` holds the edit formats (whole file, diff, unified diff).
- **Note:** last push 2026-05-22, so slower than the other agents here; check before depending on it.

### Helix and lazygit (terminal UI craft)
- **Helix:** `helix-core` (text, selections, syntax), `helix-view` (editor state), `helix-term` (application), `helix-tui` (rendering), `helix-lsp`, `helix-dap`, `helix-vcs`. Learn how an editor separates model, view and terminal rendering. MPL-2.0 is file-level copyleft: copied files stay MPL and must stay open; your own files can be closed.
- **lazygit `pkg/`:** `gui` (panels and keybindings), `commands` (git command builders), `integration` (an integration-test framework that drives the real UI), `i18n`, `config`, `theme`. The best reference for a discoverable keyboard-first TUI and for testing one.

### uv — `astral-sh/uv`
- Read for CLI UX: progress output, error messages that say what to run next, and speed as a feature. Also the reference for modern Python packaging (`pyproject.toml`, lockfile, `uv run`) — use it instead of `pip install` + `requirements.txt` in new Python tools and bots ([[Python for Tools and Automation]]).

### MCP Inspector and SDK v2
- **Inspector:** `npx @modelcontextprotocol/inspector` launches a UI that connects to your server over stdio or HTTP, lists tools, and calls them. Use it as the acceptance test before connecting a server to Claude or any client. The repo has `clients/`, `core/`, `test-servers/`.
- **Licence:** its `LICENSE` file (read 2026-12-01) says the MCP project is moving from MIT to Apache-2.0: new contributions are Apache-2.0, older ones stay MIT until relicensed, docs are CC-BY-4.0. Both are permissive; keep both notices.
- **SDK v2:** the TypeScript SDK's README (2026-12-01) calls v2 the stable line, implementing the **2026-07-28** MCP spec, and splits the old single `@modelcontextprotocol/sdk` package into `@modelcontextprotocol/server` and `@modelcontextprotocol/client`, plus thin adapters (`/node`, `/express`, `/fastify`, `/hono`). Schemas use Standard Schema (Zod v4, Valibot, ArkType). There is a v1 → v2 migration guide.

## Code: a minimal MCP server with the v2 TypeScript SDK

Not run — check before use. Adapted from the SDK README's getting-started example (2026-12-01): `@modelcontextprotocol/server` 2.4.0, `zod` 4.x. With TypeScript 6+, add `"types": ["node"]` to `tsconfig.json`.

```ts
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

const server = new McpServer({ name: "release-notes", version: "1.0.0" });

const notes = new Map<string, string>();
notes.set("1.4.0", "Adds dark mode. Fixes tray icon on high DPI.");

server.registerTool(
  "get_release_notes",
  {
    description: "Return the release notes for one published version of the app.",
    inputSchema: z.object({ version: z.string().regex(/^\d+\.\d+\.\d+$/) }),
  },
  async ({ version }) => {
    const text = notes.get(version);
    if (!text) {
      return { isError: true, content: [{ type: "text", text: `No release ${version}. Known: ${[...notes.keys()].join(", ")}` }] };
    }
    return { content: [{ type: "text", text }] };
  },
);

await server.connect(new StdioServerTransport());
```

Then test it: `npx @modelcontextprotocol/inspector node dist/server.js`. Quality checks: every tool has a strict schema, errors are returned as `isError` results with a helpful message (not thrown stack traces), nothing is written to stdout except protocol messages (log to stderr), and no tool runs arbitrary shell commands.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Importing `@modelcontextprotocol/sdk/server/mcp.js` (v1) in a new project | v2: `@modelcontextprotocol/server` and `/stdio`; follow the migration guide for old servers |
| v1-style `inputSchema: { name: z.string() }` raw shape | v2 README passes `z.object({...})` (Standard Schema) |
| Using the old HTTP+SSE transport for remote MCP servers | Streamable HTTP via the official adapters |
| `console.log` in a stdio MCP server | Corrupts the protocol stream; log to stderr |
| VS Code `activationEvents: ["*"]`, `workspace.rootPath` | Specific activation events; `workspace.workspaceFolders` |
| Hard-coding a model ID from an old example | Read the current model list from the provider docs; keep the ID in config |
| Copying an agent loop without its approval and sandbox layer | Copy the policy too (Codex `bwrap`, Cline approvals) or require confirmation for every write |
| `pip install` + `requirements.txt` for a new Python tool | `uv init`, `pyproject.toml`, `uv.lock` |
| Treating MPL-2.0 (Helix) like MIT | MPL files you copy stay MPL and open; keep them in separate files |
| Ignoring `AGENTS.md` / `GEMINI.md` in the reference repo | Read it first; it lists the repo's build, test and style rules |

## Second worked example: a Roblox Studio helper exposed over MCP

**Task:** a local MCP server that lets an AI assistant query a Roblox project's Rojo file tree and run StyLua and selene on it, so the assistant can check its own Luau edits.

1. **Server:** the v2 TypeScript SDK example above; three tools: `list_scripts` (reads the Rojo project JSON), `format_check` (runs `stylua --check` on one path), `lint` (runs `selene` on one path). Paths must resolve inside the project folder; reject anything else.
2. **Process execution:** spawn the binaries with an argument array (no shell), a timeout and an output size cap — the same discipline Codex's sandbox crates apply.
3. **Repo map idea:** for `list_scripts`, return a compact tree with service, script type and line count, inspired by Aider's repo map, so the model can choose what to open.
4. **Testing:** MCP Inspector by hand, then a CI script that calls each tool against a fixture project.
5. **Licences:** SDK (MIT/Apache-2.0), StyLua (MPL-2.0, used as a separate binary — no copying), selene (MPL-2.0, same). See [[Reference Repos - Roblox and Luau]] for the tools themselves.

## Pitfalls

- **Assuming Claude Code is open source.** The repo is proprietary and holds examples, not the product. Fix: copy hook/settings ideas, not code; use the product under its terms.
- **Rebranding Open WebUI.** Removing the branding above 50 users breaches its licence. Fix: build your own UI, or use LibreChat (MIT) as a reference.
- **Copying Zed code.** Most crates are GPL. Fix: check `Cargo.toml` per crate; `gpui` is Apache-2.0.
- **Following old folder paths.** Cline moved from `src/` to `apps/` + `sdk/`; MCP servers trimmed to seven reference servers; Spectre.Console.Cli moved repos; the cookbook repo is now `claude-cookbooks`. Fix: open the repo root first.
- **Running agent tools without approval.** All good agents gate risky tools (shell, file writes). Fix: copy the approval step, not just the loop.
- **Pasting model IDs and parameters from examples.** They date fast. Fix: check [[Choosing Models and Providers]] and the provider docs.
- **CLI that breaks when piped.** Colour codes and prompts in pipes break scripts. Fix: detect TTY like gh `iostreams` and bat; honour `NO_COLOR`; offer `--json`.
- **Bundling binaries without licences.** Shipping ripgrep or llama.cpp inside your installer is distribution. Fix: include their licence texts.

## FAQ

**Which MCP TypeScript package should a new server use?**
`@modelcontextprotocol/server` (v2, 2.4.0 on 2026-12-01). The single `@modelcontextprotocol/sdk` package is the v1 line.

**How do I test an MCP server before connecting it to an assistant?**
Run it under the MCP Inspector (`npx @modelcontextprotocol/inspector <command>`), call every tool with good and bad input, and check stdout carries only protocol messages.

**Which open agent CLI is best to read?**
Codex (Rust, sandbox and approvals) for safety design; Gemini CLI (TypeScript) for structure and evals; Aider for the repo-map idea. All Apache-2.0.

**Which repo teaches a plugin system best?**
VS Code's extension host (`extHost.protocol.ts`, MIT) for process-isolated plugins over RPC. Zed's `crates/extension_api` shows WASM plugins, and gh `pkg/extensions` shows simple executable extensions.

**Can I copy from the Claude Code repo?**
No. It is proprietary ("All rights reserved"). Use the public docs and the MIT cookbooks instead.

**Is Open WebUI free to embed in a product?**
Not freely. Its custom licence adds a branding clause above 50 users. Read it before building on it; LibreChat (MIT) is the permissive alternative.

**MCP repos are switching from MIT to Apache-2.0. Does that matter?**
Not for a paid app: both are permissive. Keep the right notice for the files you use.

**Which C# library should a CLI use?**
Spectre.Console with Spectre.Console.Cli, which is now split out into its own package.

**Should a desktop app bundle Ollama or llama.cpp?**
Usually not. Let the user install Ollama and talk to its local API; see [[Local and On-Device Models on Windows]].

**Where do I learn agent tool loops?**
The Claude cookbooks `tool_use/` folder, then Continue `core/tools/` and Cline for how full agents structure tools.

## Unverified / changes fast

- Licences of `modelcontextprotocol/registry` and `anthropics/claude-plugins-official` were **not checked**. (`modelcontextprotocol/inspector` checked 2026-12-01: MIT → Apache-2.0 transition text.)
- The exact Cline folder for approvals, plan/act and checkpoints after the SDK restructure is **unverified**.
- MCP TypeScript SDK packages, checked 2026-12-01: `packages/` holds `server`, `client`, `core`, `core-internal`, `middleware`, `server-legacy`, `codemod`; published as `@modelcontextprotocol/server` and `/client` 2.4.0. Exact v1 → v2 API differences beyond the README example are **unverified** — read the migration guide.
- Agent CLI versions (Codex 0.172.0, Gemini CLI 0.71.1) change several times a week.
- Aider's slower activity (last push 2026-05-22) may be a pause or a wind-down; not confirmed.
- The MCP MIT → Apache-2.0 transition is ongoing; per-file licence can differ.
- Open WebUI's branding clause and thresholds are from the `LICENSE` file on 2026-11-28 and have changed before.
- Zed's licence split is from the README and `crates/gpui/Cargo.toml`; other crates were not checked one by one.
- Commit dates and stars change daily; stars are listed only where the GitHub API answered on 2026-11-28 (the rate limit cut off the rest).

## Sources

- GitHub REST API metadata (licence, stars, last push) for VS Code, Obsidian sample plugin, Raycast, Zed, Continue, Cline — 2026-11-28.
- GitHub `commits.atom` feeds for every other repo listed — 2026-11-28.
- Raw licence files: Open WebUI `LICENSE`, LibreChat, MCP servers/TS/C# (transition text), MCP Python, claude-cookbooks, Anthropic SDKs, Claude Code and Claude Agent SDK TS (`LICENSE.md` proprietary notice), simonw/llm, Ollama, llama.cpp, ripgrep `COPYING`, bat `LICENSE-MIT`, gh, Charm, Spectre.Console(.Cli) — 2026-11-28.
- Zed `README.md` licensing section and `crates/gpui/Cargo.toml` — 2026-11-28.
- `anthropics/claude-code` `README.md` and `plugins/README.md` — 2026-11-28.
- GitHub tree pages for each folder named above — 2026-11-28.

Added 2026-12-01:
- GitHub API metadata for vscode-extension-samples, codex, gemini-cli, aider, helix, lazygit, uv, inspector; tree pages for `codex-rs/`, gemini-cli `packages/`, `aider/`, helix root, lazygit `pkg/`, inspector root.
- https://github.com/modelcontextprotocol/inspector/blob/main/LICENSE — MIT → Apache-2.0 transition text.
- https://github.com/modelcontextprotocol/typescript-sdk — README (v2 stable, 2026-07-28 spec, split packages, getting-started example) and `packages/server/README.md`.
- npm (@openai/codex, @google/gemini-cli, @modelcontextprotocol/inspector, /server, /client, /sdk, zod) and PyPI (uv, aider-chat) — versions on 2026-12-01.

## Related

- [[Reference Repos - Websites and Web Apps]] · [[Reference Repos - Backends and APIs]]
- [[AI-Powered Apps MOC]] · [[MCP for App Developers]] · [[Building an MCP Server for Your App]] · [[AI Agents and MCP Servers as an App Type Build Guide]]
- [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] · [[Structured Outputs and Tool Use]] · [[Claude API from .NET]] · [[Claude API from TypeScript]]
- [[Local and On-Device Models on Windows]] · [[RAG - Embeddings, Chunking and Vector Stores]] · [[UX Patterns for AI Features]]
- [[CLI Tools Build Guide]] · [[Template - .NET CLI Tool]] · [[Go for Tools and CLIs]] · [[Python for Tools and Automation]] · [[Reference Repos - Roblox and Luau]]
- [[VS Code and Obsidian Plugins Build Guide]] · [[Template - VS Code Extension]] · [[Raycast and PowerToys Command Palette Extensions]]
- [[Claude Code Skills and Plugins for Your Own Workflow]] · [[App Types Playbook MOC]] · [[AI Build Kit MOC]]
- [[Reference Repos - AI and LLM Applications]] — chat templates, RAG platforms, agent frameworks, evals · [[Reference Repos - CLI and TUI Apps]] — parsers, TUI frameworks and more terminal apps
