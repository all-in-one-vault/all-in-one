---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, open-source, ai, llm, rag, agents, evals, vector-database, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "34 checked open-source AI and LLM application repos to learn from beyond Open WebUI, LibreChat and the coding agents: chat app templates (Vercel Chatbot, Hugging Face chat-ui, assistant-ui, CopilotKit), RAG platforms (RAGFlow, AnythingLLM, Dify, Vane/Perplexica, khoj), agent frameworks (LangGraph, OpenAI Agents SDK, Pydantic AI, Mastra, CrewAI, DSPy), memory (mem0, Graphiti), document ingestion (Docling, Marker, Unstructured), vector stores (pgvector, Qdrant, Chroma), observability and evals (Langfuse, promptfoo) and Anthropic's quickstarts, with licences, activity on 2026-12-01, folders to read and the licence traps (Dify, LobeHub, n8n, Mastra and Langfuse ee folders, archived Flowise and AutoGen)."
use-when: ["building a chat, RAG, agent or AI-assisted feature and wanting a real codebase to copy structure from", "checking whether an open-source AI platform can be rebranded or hosted as a paid product", "choosing an agent framework, vector store, document parser or eval tool", "studying streaming chat UIs, tool calling, citations, memory or prompt management in production code", "reviewing an AI feature against how mature open-source apps handle cost, limits and evaluation"]
stack: [python, typescript, nextjs, react, fastapi, postgres, pgvector, llm, rag]
level: intermediate
---

# Reference Repos - AI and LLM Applications

> [!summary] TL;DR
> - **Already covered elsewhere:** Open WebUI and LibreChat (chat apps), Continue, Cline, Codex CLI, Aider (coding agents), MCP SDKs, Claude cookbooks, Ollama and llama.cpp → [[Reference Repos - Developer Tools, Editors and AI Apps]].
> - **Copy freely (keep the notice):** Vercel Chatbot and AI SDK (**Apache-2.0**), Hugging Face chat-ui (Apache-2.0), assistant-ui, CopilotKit, LangChain.js, LangGraph, LlamaIndex, Pydantic AI, OpenAI Agents SDK, CrewAI, DSPy, Instructor, promptfoo, AnythingLLM, Docling, Vane (MIT); RAGFlow, mem0, Graphiti, Qdrant, Chroma, Marker code, Unstructured, sentence-transformers, Jan (Apache-2.0); pgvector (PostgreSQL licence); claude-quickstarts (MIT).
> - **Look closely before building a product on them:** **Dify** (modified Apache-2.0: no multi-tenant service without a licence, keep the logo in `web/`), **LobeHub** (formerly lobe-chat; LobeHub Community License: a derivative product needs a commercial licence), **n8n** (Sustainable Use License, `.ee.` files need an enterprise licence), **Mastra** and **Langfuse** (open core: `ee/` folders are under separate licences), **khoj** (**AGPL-3.0**).
> - **Archived on 2026-12-01:** **Flowise** (`FlowiseAI/Flowise`) and **Microsoft AutoGen** (`microsoft/autogen`). Renamed: Perplexica → **`ItzCrazyKns/Vane`**, `lobehub/lobe-chat` → **`lobehub/lobehub`**, `vercel/ai-chatbot` → **`vercel/chatbot`**, sentence-transformers → **`huggingface/sentence-transformers`**.
> - **Best single repo per question:** streaming chat app with auth, history and artifacts → **`vercel/chatbot`**; RAG with document parsing and citations → **RAGFlow** (`deepdoc/`) or **AnythingLLM** (`server/utils/`); agent graph with persistence and human-in-the-loop → **LangGraph**; typed Python agents → **Pydantic AI** `examples/`; evals in CI → **promptfoo** `examples/`; tracing and cost → **Langfuse** (MIT outside `ee/`); vector search in the database you already run → **pgvector**.

## Use this note when
- You are about to build an AI feature (chat, RAG, agent, extraction) and want a shipped codebase to copy patterns from.
- An AI agent needs "how does a real app do streaming, citations, memory, tool calls or evals" with a folder to open.
- You need to know whether a platform can be self-hosted, rebranded or sold.

Read something else when:
- Concepts and how-to → [[RAG - Embeddings, Chunking and Vector Stores]], [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]], [[Evaluating AI Features - Evals and Golden Sets]], [[Structured Outputs and Tool Use]], [[Chat Memory and Long Conversations]].
- API code for Claude → [[Claude API from TypeScript]], [[Claude API from Python]].
- Costs and abuse → [[Keys, Cost Control and Abuse Prevention for Paid Apps]], [[Observability and Usage-Cost Reporting for AI Calls]].
- UI → [[AI Chat and Assistant Interface References]], [[UX Patterns for AI Features]].
- Picking a model → [[Choosing Models and Providers]].

## How an AI should use this note
- **Pick one repo per question** from the TL;DR and open the folder named below.
- **Licence first, and per folder.** Several AI projects are "open core": the root licence is MIT or Apache, but `ee/` or `.ee.` files are commercial. Copying from those is not allowed without a licence.
- **Version drift is fast.** The Vercel AI SDK was at npm `ai` 7.0.187 on 2026-12-01; code from tutorials written for v3–v5 uses older function names. Check the installed version's docs before copying calls.
- **Don't copy model IDs or prices from repos**; they go stale within months. Read the provider's current model list ([[Choosing Models and Providers]]).
- **Cite** as `owner/repo` + path + date checked (2026-12-01).

## Quick-pick table

| Need | Repo | Licence | Last commit |
|---|---|---|---|
| Full Next.js chat app template | `vercel/chatbot` (was `vercel/ai-chatbot`) | Apache-2.0 | 2026-11-03 |
| TypeScript AI toolkit and provider adapters | `vercel/ai` (npm `ai` 7.0.187) | Apache-2.0 | 2026-12-01 |
| SvelteKit chat app at scale (HuggingChat) | `huggingface/chat-ui` | Apache-2.0 | 2026-11-30 |
| React chat UI components | `assistant-ui/assistant-ui` | MIT | 2026-12-01 |
| In-app copilots, generative UI, AG-UI protocol | `CopilotKit/CopilotKit` | MIT | 2026-12-01 |
| RAG engine with deep document parsing | `infiniflow/ragflow` | Apache-2.0 | 2026-12-01 |
| All-in-one local-first RAG + agents app | `Mintplex-Labs/anything-llm` | MIT | 2026-11-24 |
| Visual LLM app/workflow platform (study licence) | `langgenius/dify` | **Modified Apache-2.0** | 2026-12-01 |
| AI answer engine (search + citations) | `ItzCrazyKns/Vane` (was Perplexica) | MIT | 2026-12-01 |
| Personal AI "second brain" (study) | `khoj-ai/khoj` | **AGPL-3.0** | 2026-08-02 |
| Chat platform (study licence) | `lobehub/lobehub` (was lobe-chat) | **LobeHub Community License** | 2026-12-01 |
| Offline desktop chat app | `janhq/jan` | Apache-2.0 | 2026-11-18 |
| Agent graphs, checkpoints, human-in-the-loop | `langchain-ai/langgraph`, `langchain-ai/langgraphjs` | MIT | 2026-12-01 |
| LangChain for TypeScript | `langchain-ai/langchainjs` | MIT | 2026-12-01 |
| Data framework for RAG | `run-llama/llama_index` | MIT | 2026-12-01 |
| Typed Python agents and evals | `pydantic/pydantic-ai` (PyPI 2.77.0) | MIT | 2026-12-01 |
| Lightweight multi-agent SDK | `openai/openai-agents-python`, `openai/openai-agents-js` | MIT | 2026-12-01 |
| TypeScript agent framework (open core) | `mastra-ai/mastra` | Apache-2.0 outside `ee/` | 2026-12-01 |
| Role-based multi-agent | `crewAIInc/crewAI` | MIT | 2026-12-01 |
| Programmatic prompt optimisation | `stanfordnlp/dspy` | MIT | 2026-12-01 |
| Structured outputs with Pydantic | `567-labs/instructor` | MIT | 2026-11-26 |
| Agent memory layer | `mem0ai/mem0` | Apache-2.0 | 2026-11-27 |
| Temporal knowledge graph memory | `getzep/graphiti` | Apache-2.0 | 2026-12-01 |
| GraphRAG reference | `microsoft/graphrag` | MIT | 2026-11-30 |
| Document → Markdown/JSON | `docling-project/docling` | MIT | 2026-12-01 |
| PDF → Markdown (code Apache; model weights separate) | `datalab-to/marker` | Apache-2.0 (code) | 2026-12-01 |
| Document ETL | `Unstructured-IO/unstructured` | Apache-2.0 | 2026-12-01 |
| Embeddings and rerankers | `huggingface/sentence-transformers` | Apache-2.0 | 2026-12-01 |
| Vector search in Postgres | `pgvector/pgvector` | PostgreSQL licence | 2026-11-29 |
| Vector database | `qdrant/qdrant` | Apache-2.0 | 2026-12-01 |
| Embedded vector database | `chroma-core/chroma` | Apache-2.0 | 2026-11-28 |
| Tracing, prompt management, evals (open core) | `langfuse/langfuse` | MIT outside `ee/` folders | 2026-12-01 |
| Prompt/agent tests and red teaming | `promptfoo/promptfoo` | MIT | 2026-12-01 |
| Browser automation agent | `browser-use/browser-use` | MIT | 2026-11-30 |
| Anthropic's deployable starter projects | `anthropics/claude-quickstarts` | MIT | 2026-11-06 |
| Workflow automation (study licence) | `n8n-io/n8n` | **Sustainable Use License** + EE | 2026-12-01 |
| **Archived** | `FlowiseAI/Flowise` (Apache-2.0 outside `enterprise/`), `microsoft/autogen` | | archived |

## Licence key for a paid, closed-source AI product

| Licence | Copy code into a closed product? | Host it for customers? | Notes |
|---|---|---|---|
| MIT, Apache-2.0, PostgreSQL | Yes, with notice | Yes | Apache: keep NOTICE, mark changes |
| Modified Apache (Dify) | Code use allowed with conditions | **Not multi-tenant** without written permission; logo/copyright in `web/` must stay | Read `LICENSE` in full |
| LobeHub Community License | **No** for a derivative product without a commercial licence | Using unmodified is allowed commercially per the licence text | Based on Apache-2.0 plus conditions |
| Sustainable Use License (n8n) | **No** for a competing or embedded commercial product | Internal business use only | `.ee.` files need an enterprise licence |
| Open core `ee/` folders (Langfuse, Mastra, Flowise) | **No** from `ee/` | Not those features | Rest of repo is MIT/Apache |
| AGPL-3.0 (khoj) | **No** | Must offer source to network users | Study only |
| Model weights licences (Marker's models, many on Hugging Face) | Separate question | Read the model card | Code licence ≠ weights licence |

Background: [[Open Source, Closed Source and Licences]].

## 1. Chat apps and UI

### Vercel Chatbot — `vercel/chatbot`
- **Licence:** Apache-2.0 · **Last commit:** 2026-11-03 · Next.js, Drizzle (`drizzle.config.ts`), Playwright tests, Biome.
- **Layout (checked):** `app/` (routes, including the chat API route), `artifacts/` (document/code/sheet "artifacts" shown beside the chat), `components/`, `hooks/`, `lib/ai/` (model list, providers, tools, prompts), `lib/db/` (schema, queries, migrations), `lib/artifacts/`, `lib/editor/`, `lib/ratelimit.ts`, `lib/errors.ts`, `tests/`, `proxy.ts`, `instrumentation.ts`, `.cursor/rules/`.
- **What to study:** **message persistence with resumable streams**, per-user **rate limiting** (`lib/ratelimit.ts`), tool calls that create and update artifacts, typed errors mapped to UI messages, Playwright tests for a streaming UI.
- **Use:** the closest open model of a "ChatGPT-like" product in Next.js. Pair with [[Template - Next.js SaaS App]].

### Vercel AI SDK — `vercel/ai`
- **Licence:** Apache-2.0 · **Last commit:** 2026-12-01 · npm `ai` 7.0.187, `@ai-sdk/anthropic` 4.0.113, `@ai-sdk/react` 4.0.192.
- **Layout:** `packages/` has the core `ai`, `provider/` and `provider-utils/` (the adapter contract), one package per provider (`anthropic/`, `openai/`, `google/`, `mistral/`, `amazon-bedrock/`, `azure/`, `groq/`...), UI bindings (`react/`, `svelte/`, `angular/`), `mcp/`, `otel/`, `devtools/`, `codemod/` (automated upgrades between majors), and many `harness-*` packages. `examples/` covers `next/`, `next-agent/`, `express/`, `fastify/`, `hono/`, `nest/`, `nuxt-openai/`, `sveltekit-openai/`, `mcp/`, `next-openai-upstash-rate-limits/`, `next-openai-telemetry/`.
- **What to study:** the **provider adapter interface** (how one API covers many vendors), streaming protocol between server and UI hooks, and the `codemod/` package: shipping codemods with breaking changes is good practice for any library.
- **Watch out:** majors change names; use `codemod` and the migration guides when upgrading.

### Hugging Face chat-ui — `huggingface/chat-ui`
- **Licence:** Apache-2.0 · **Last commit:** 2026-11-30 · SvelteKit, MongoDB.
- **`src/lib/server/` (checked):** `endpoints/` (model backends), `textGeneration/`, `mcp/`, `router/`, `auth.ts` + `sessionOauth.ts`, `apiToken.ts`, `billing.ts`, `providerLimits.ts`, `reasoningPolicy.ts`, `abortRegistry.ts` + `abortedGenerations.ts` (stop buttons that actually stop server work), `isURLLocal.ts` (SSRF guard for URL fetching), `conversationTrace.ts`, `metrics.ts`, `exitHandler.ts`; many `.spec.ts` tests.
- **What to study:** **cancellation** end to end, **SSRF protection** when users paste URLs, provider limits and billing logic in a production chat used by many people.

### assistant-ui — `assistant-ui/assistant-ui`
- **Licence:** MIT · **Last commit:** 2026-12-01.
- **Layout:** `packages/react/` (primitives: thread, composer, message, action bar), adapters `react-ai-sdk/`, `react-langgraph/`, `react-langchain/`, `react-ag-ui/`, `react-mcp/`, `react-markdown/`, `react-streamdown/`, `react-native/`, `react-ink/` (terminal), `vue/`, `svelte/`, `solid/`, `create-assistant-ui/` scaffolder.
- **Use:** headless, Radix-style chat components so the UI matches your design system. See [[AI Chat and Assistant Interface References]].

### CopilotKit — `CopilotKit/CopilotKit`
- **Licence:** MIT · **Last commit:** 2026-12-01.
- **Study:** in-app copilots that read app state and call frontend actions, generative UI, and the **AG-UI** protocol for agent-to-frontend events. Useful when the AI acts inside an existing app rather than in a chat page.

## 2. RAG platforms and answer engines

### RAGFlow — `infiniflow/ragflow`
- **Licence:** Apache-2.0 · **Last commit:** 2026-12-01.
- **Study:** `deepdoc/` (layout-aware parsing of PDFs, tables, slides), chunking templates per document type, citation display that points to the source region, the API and the agent canvas. **Unverified:** exact folder names below the root were not listed on 2026-12-01 (the `rag` path returned 404); browse the root first.
- **Lesson:** most RAG quality problems are parsing problems; RAGFlow invests there. Read with [[Document Extraction Pipelines - PDFs, Receipts and Forms]].

### AnythingLLM — `Mintplex-Labs/anything-llm`
- **Licence:** MIT · **Last commit:** 2026-11-24 · Node (Express), Prisma, React front end, desktop builds.
- **Layout (checked):** `server/`, `collector/` (document ingestion service), `frontend/`, `embed/` (website chat widget), `browser-extension`, `docker/`, `cloud-deployments/`. `server/utils/` has `AiProviders/`, `EmbeddingEngines/`, `EmbeddingRerankers/`, `vectorDbProviders/`, `TextSplitter/`, `agents/`, `agentFlows/`, `MCP/`, `memories/`, `chats/`, `EncryptionManager/`, `BackgroundWorkers/`, `SpeechToText/`, `TextToSpeech/`, `telegramBot/`, `middleware/`.
- **What to study:** pluggable providers for LLM, embedder, reranker and vector DB behind one interface each; ingestion as a separate process; a **embeddable chat widget** for websites.
- **Use:** MIT makes it the most copyable "full RAG product" reference.

### Dify — `langgenius/dify` (read the licence)
- **Licence:** **modified Apache-2.0**: commercial use allowed, but no **multi-tenant** service (one tenant = one workspace) without written authorisation, and the logo/copyright in the `web/` front end must not be removed. **Last commit:** 2026-12-01.
- **Layout (`api/core/`, checked):** `workflow/`, `rag/`, `agent/`, `tools/`, `plugin/`, `mcp/`, `memory/`, `moderation/`, `prompt/`, `evaluation/`, `rbac/`, `telemetry/`, `llm_generator/`, `human_input/`, `model_manager.py`, `provider_manager.py`, `credit_usage.py`. Celery workers (`celery_entrypoint.py`), `migrations/`, `AGENTS.md`.
- **Lessons:** how a workflow engine, plugin system, credits and RBAC fit together in a mature Python backend. Study the structure; don't base a hosted multi-tenant SaaS on it without a licence.

### Vane (formerly Perplexica) — `ItzCrazyKns/Vane`
- **Licence:** MIT · **Last commit:** 2026-12-01 · Next.js, Drizzle, SearxNG.
- **`src/lib/` (checked):** `agents/`, `prompts/`, `models/`, `searxng.ts` (self-hosted meta-search), `scraper.ts`, `uploads/`, `db/`, `session.ts`.
- **Lesson:** an answer engine = search → fetch → rank → answer with citations. Small enough to read in an afternoon.

### khoj — `khoj-ai/khoj` (study only)
- **Licence:** AGPL-3.0 · **Last commit:** 2026-08-02.
- **Lesson:** indexing personal notes (including Obsidian), scheduled automations, multi-client (web, desktop, Obsidian, Emacs). AGPL: study only for closed products.

### LobeHub (formerly lobe-chat) and Jan
- **LobeHub** (`lobehub/lobehub`, LobeHub Community License, 2026-12-01): polished chat UI and plugin market; derivative products need a commercial licence. Study the UI, don't fork for a product.
- **Jan** (`janhq/jan`, Apache-2.0, 2026-11-18): offline desktop chat running local models; a reference for [[Local and On-Device Models on Windows]].

## 3. Agent frameworks

| Framework | Language | Licence | Study first | Use when |
|---|---|---|---|---|
| **LangGraph** | Python, JS | MIT | graph state, checkpointers, interrupts (human approval) | Long-running agents that pause, resume and need persistence |
| **OpenAI Agents SDK** | Python, JS | MIT | agents, handoffs, guardrails, tracing | Simple multi-agent with handoffs; provider support beyond OpenAI varies (check) |
| **Pydantic AI** | Python | MIT | `examples/pydantic_ai_examples/`: `bank_support.py`, `rag.py`, `sql_gen.py`, `weather_agent.py`, `flight_booking.py`, `chat_app.py`, `evals/`, `realtime_*` | Typed tools and outputs, dependency injection, built-in evals (`pydantic_evals/`), graph (`pydantic_graph/`) |
| **Mastra** | TypeScript | Apache-2.0 outside `ee/` | agents, workflows, memory | TS teams wanting a full framework |
| **CrewAI** | Python | MIT | crews, tasks, flows | Role-based pipelines |
| **DSPy** | Python | MIT | signatures, optimisers | Optimising prompts against a metric instead of hand-tuning |
| **Instructor** | Python (+ ports) | MIT | response models, retries on validation | Structured extraction with Pydantic |
| **LlamaIndex** | Python | MIT | ingestion pipelines, query engines | Data-heavy RAG |
| **browser-use** | Python | MIT | browser actions | Browser agents ([[Computer Use and Browser Agents]]) |
| **claude-quickstarts** | Python/TS | MIT | `customer-support-agent/`, `financial-data-analyst/`, `computer-use-demo/`, `browser-use-demo/`, `autonomous-coding/`, `agents/`, `managed-agents/` | Starting a Claude-based app from Anthropic's own examples |

**Archived:** Microsoft AutoGen (`microsoft/autogen`) was archived by 2026-12-01; don't start new projects on it. Its README is the place to find any successor Microsoft names.

Decision rule: start with **plain tool-calling code** ([[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]). Reach for LangGraph when you need persistence and human approval mid-run; Pydantic AI when you want typed Python with evals; a framework is a dependency with its own churn.

## 4. Memory, ingestion and retrieval

- **mem0** (`mem0ai/mem0`, Apache-2.0): `mem0/` has `memory/`, `embeddings/`, `llms/`, `vector_stores/`, `reranker/`, `proxy/`, `client/`; a TypeScript port in `mem0-ts/`; `evaluation/`. Study how facts are extracted, deduplicated and updated, then compare with [[Chat Memory and Long Conversations]].
- **Graphiti** (`getzep/graphiti`, Apache-2.0): time-aware knowledge graph memory (facts with validity periods). Useful when "what was true when" matters.
- **GraphRAG** (`microsoft/graphrag`, MIT): community summaries over an entity graph for "global" questions; expensive to index, so measure before adopting.
- **Docling** (MIT), **Marker** (Apache-2.0 code; its models have their own licences, **unverified** on 2026-12-01), **Unstructured** (Apache-2.0): document → Markdown/JSON. Benchmark on your own documents.
- **sentence-transformers** (now `huggingface/sentence-transformers`, Apache-2.0): local embeddings and cross-encoder rerankers.
- **Vector stores:** **pgvector** if you already run Postgres (fewest moving parts), **Qdrant** for a dedicated engine with filtering, **Chroma** for embedded/local prototypes.

## 5. Observability and evals

### Langfuse — `langfuse/langfuse`
- **Licence:** MIT for everything outside `ee/`, `web/src/ee/`, `worker/src/ee/` and `packages/shared/src/server/ee/` (those are under the enterprise licence). Copyright line names ClickHouse, Inc. (2023–2026). **Last commit:** 2026-12-01.
- **Layout:** `web/`, `worker/`, `packages/shared/src/` (`domain/`, `encryption/`, `query-ast/`, `tableDefinitions/`, `server/`, `features/`), `packages/shared/clickhouse/` and `prisma/` (ClickHouse for traces, Postgres for config), `ai-gateway/`, `specs/`, `fern/` (API definitions).
- **Study:** trace/observation data model, cost calculation per model, prompt versioning and labels, datasets and experiments. Self-host or copy the data model into [[Observability and Usage-Cost Reporting for AI Calls]].

### promptfoo — `promptfoo/promptfoo`
- **Licence:** MIT · **Last commit:** 2026-12-01.
- **`examples/` (checked, partial):** `anthropic/`, `claude-agent-sdk/`, `compare-claude-vs-gpt/`, `config-structured-outputs/`, `config-multi-turn/`, `config-python-test-cases/`, `config-jsonl-test-cases/`, `config-retry-testing/`, `config-stateful-session-management/`, `eval-assertion-scoring-override/`, `eval-assertions-generate/` and many more.
- **Use:** golden-set evals in CI and red-team scans for prompt injection; pairs with [[Evaluating AI Features - Evals and Golden Sets]] and [[Privacy, Safety and Prompt Injection Defences]].

## Pattern index: where to look for X

| You want to build… | Look at | Folder / file | Licence of that code |
|---|---|---|---|
| Streaming chat with saved history | Vercel Chatbot | `app/`, `lib/db/`, `lib/ai/` | Apache-2.0 |
| Per-user chat rate limits | Vercel Chatbot; chat-ui | `lib/ratelimit.ts`; `providerLimits.ts` | Apache-2.0 |
| Stop button that stops the server | chat-ui | `abortRegistry.ts`, `abortedGenerations.ts` | Apache-2.0 |
| SSRF guard for URL fetch tools | chat-ui | `isURLLocal.ts` | Apache-2.0 |
| Side-panel artifacts (docs, code) | Vercel Chatbot | `artifacts/`, `lib/artifacts/` | Apache-2.0 |
| Provider-agnostic model layer | AI SDK; AnythingLLM | `packages/provider/`; `server/utils/AiProviders/` | Apache-2.0 / MIT |
| Pluggable vector DBs | AnythingLLM | `server/utils/vectorDbProviders/` | MIT |
| Website chat widget | AnythingLLM | `embed/` | MIT |
| Layout-aware PDF parsing | RAGFlow; Docling | `deepdoc/`; library | Apache-2.0 / MIT |
| Search + cited answers | Vane | `src/lib/agents/`, `searxng.ts` | MIT |
| Agent pause for human approval | LangGraph | interrupts + checkpointers | MIT |
| Typed tools and evals in Python | Pydantic AI | `examples/`, `pydantic_evals/` | MIT |
| Memory extraction and update | mem0 | `mem0/memory/` | Apache-2.0 |
| Trace data model and costs | Langfuse | `packages/shared/src/` (non-`ee`) | MIT |
| Eval configs for CI | promptfoo | `examples/config-*` | MIT |
| Workflow engine + credits + RBAC (study) | Dify | `api/core/workflow`, `credit_usage.py`, `rbac/` | Modified Apache |
| Claude starter apps | claude-quickstarts | `customer-support-agent/`, `financial-data-analyst/` | MIT |

## How to use these references (quality bar)
- [ ] Licence checked per folder (`ee/`, `.ee.`, `enterprise/`), not only at the root.
- [ ] Model IDs, prices and context sizes come from the provider's current docs, not the repo.
- [ ] Library major version matches the code you copy (AI SDK, LangChain, Pydantic AI move fast).
- [ ] API keys stay server-side; the browser never sees a provider key ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
- [ ] Every tool that fetches URLs or runs code has SSRF, timeout and sandbox limits.
- [ ] An eval set exists before prompt changes ship.
- [ ] Costs per user are measured and capped.

## What great looks like (for an AI feature built from these references)
- [ ] Streaming responses that can be cancelled and resumed; partial output saved.
- [ ] Answers cite sources, and citations link to the exact chunk or page.
- [ ] Retrieval uses hybrid search (keyword + vector) with a reranker when quality matters.
- [ ] Every call is traced with tokens, cost, latency and user ID; dashboards show cost per user per day.
- [ ] Golden-set evals run in CI; red-team prompts for injection run before release.
- [ ] Rate limits and quotas by plan; abuse detection on free tiers.
- [ ] Users can delete their data, including embeddings and memories ([[GDPR and Data Protection for Small Apps]]).

## Worked example: a help-centre assistant for a SaaS product (Next.js)
**Goal:** answer customer questions from docs and past tickets with citations; paid plans get more messages.

1. **Base:** `vercel/chatbot` (Apache-2.0) structure for chat routes, persistence and rate limits; NOTICE file kept.
2. **UI:** assistant-ui (MIT) primitives styled to the product's design system.
3. **Ingestion:** Docling (MIT) converts PDFs and HTML to Markdown; chunks of ~500–800 tokens with headings kept ([[RAG - Embeddings, Chunking and Vector Stores]]).
4. **Retrieval:** pgvector in the existing Postgres with the hybrid SQL below; reranking added only after evals show it helps.
5. **Model calls:** server-side only via [[Claude API from TypeScript]]; model ID from config.
6. **Tracing:** Langfuse (self-hosted, MIT features only) for traces and cost; no `ee/` features used.
7. **Evals:** promptfoo config with 60 real questions and expected cited pages, run in CI on prompt or retrieval changes.
8. **Not used:** Dify (multi-tenant restriction) and LobeHub (derivative licence), despite good UIs.

## Code: hybrid search in Postgres with pgvector and reciprocal rank fusion

Not run — check before use. PostgreSQL 16+ with the `vector` extension (pgvector); embedding dimension `1024` is an example, match your embedding model. Keyword search uses built-in full-text search.

```sql
-- schema.sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE doc_chunks (
  id          bigserial PRIMARY KEY,
  tenant_id   uuid        NOT NULL,
  document_id uuid        NOT NULL,
  heading     text,
  content     text        NOT NULL,
  source_url  text,
  page        int,
  embedding   vector(1024) NOT NULL,
  tsv         tsvector GENERATED ALWAYS AS (
                setweight(to_tsvector('english', coalesce(heading, '')), 'A') ||
                setweight(to_tsvector('english', content), 'B')
              ) STORED,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX doc_chunks_embedding_hnsw ON doc_chunks
  USING hnsw (embedding vector_cosine_ops);
CREATE INDEX doc_chunks_tsv_gin ON doc_chunks USING gin (tsv);
CREATE INDEX doc_chunks_tenant ON doc_chunks (tenant_id);
```

```sql
-- hybrid_search.sql
-- $1 tenant_id uuid, $2 query text, $3 query embedding vector(1024), $4 final limit int
WITH semantic AS (
  SELECT id, row_number() OVER (ORDER BY embedding <=> $3) AS rank
  FROM doc_chunks
  WHERE tenant_id = $1
  ORDER BY embedding <=> $3
  LIMIT 40
),
keyword AS (
  SELECT id, row_number() OVER (ORDER BY ts_rank_cd(tsv, q) DESC) AS rank
  FROM doc_chunks, websearch_to_tsquery('english', $2) AS q
  WHERE tenant_id = $1 AND tsv @@ q
  ORDER BY ts_rank_cd(tsv, q) DESC
  LIMIT 40
),
fused AS (
  SELECT id, sum(1.0 / (60 + rank)) AS score   -- reciprocal rank fusion, k = 60
  FROM (SELECT * FROM semantic UNION ALL SELECT * FROM keyword) r
  GROUP BY id
)
SELECT c.id, c.heading, c.content, c.source_url, c.page, f.score
FROM fused f
JOIN doc_chunks c ON c.id = f.id
ORDER BY f.score DESC
LIMIT $4;
```

Notes:
- Filter by `tenant_id` **inside** both CTEs, never after; otherwise one tenant's chunks can appear in another's results.
- With HNSW and a selective `WHERE`, recall can drop; pgvector's docs describe iterative index scans and `hnsw.ef_search` for filtered queries; check the version you run.
- Return `source_url` and `page` so the answer can cite them; tell the model to answer only from the provided chunks and to say when it can't.
- RRF needs no score normalisation, which is why it's a good first fusion method ([[Algorithms for App Developers - Search, Text and Diff]]).

## Second worked example: an AI quest-writer tool for a Roblox studio (Python, internal)
**Goal:** designers describe a quest; the tool drafts dialogue and quest data as JSON that a Luau loader reads ([[AI Inside Roblox Games]]).

1. **Framework:** Pydantic AI (MIT) with a Pydantic output model mirroring the game's quest schema; `examples/pydantic_model.py` and `sql_gen.py` show the typed-output pattern.
2. **Grounding:** past quests and lore indexed in Chroma (Apache-2.0) locally; no server needed for a 5-person team.
3. **Evals:** `pydantic_evals` cases check that generated quests reference only existing NPC IDs and item IDs.
4. **Human approval:** drafts go to a review queue; nothing reaches the live game without a designer accepting it, and the Roblox client never calls the model ([[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]]).
5. **Licences:** all MIT/Apache; khoj (AGPL) was considered for the lore search and dropped because the tool may be shared with contractors.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Forking Dify or LobeHub as the base of a hosted SaaS | Read the licence: multi-tenant (Dify) and derivatives (LobeHub) need commercial licences |
| Copying from `ee/` folders in Langfuse, Mastra, Flowise or `.ee.` files in n8n | Those are not MIT/Apache |
| Building on Flowise or AutoGen in 2026-12 | Both archived; pick a maintained framework |
| Copying AI SDK v3/v4 tutorial code into v7 | Use the installed version's docs and its codemods |
| Hard-coding model IDs and prices from a repo | Config + provider docs |
| Putting provider keys in the browser bundle | Server-only; per-user tokens to your backend |
| Vector search without tenant filtering inside the query | Filter in every retrieval CTE/call |
| Assuming code licence covers model weights (Marker, many HF models) | Read the model card licence |
| Adding an agent framework for a single tool loop | Plain tool calling first |
| No evals: "it looked good on five questions" | Golden set + CI before shipping |

## FAQ
**Which chat template should a Next.js SaaS start from?** `vercel/chatbot` (Apache-2.0). Swap in your auth and billing from [[Template - Next.js SaaS App]].

**Is Open WebUI a better base?** See [[Reference Repos - Developer Tools, Editors and AI Apps]]: its licence requires keeping branding above 50 users unless licensed, so it is not a white-label base.

**pgvector or a vector database?** pgvector until you have millions of chunks or need features it lacks; one database is easier to back up and secure ([[Backups and Disaster Recovery]]).

**LangGraph or plain code?** Plain code for one model and a handful of tools; LangGraph when runs must persist, branch and wait for human approval.

**Are these repos safe to run as-is?** They run powerful tools (code execution, URL fetching, plugins). Self-host behind auth, update often, and read their security docs.

## Pitfalls
- **Renames and archives are frequent in AI repos** (four renames and two archives in this list alone on 2026-12-01).
- **Benchmarks in READMEs** are the authors'; test on your own data.
- **Open core drift:** features move between MIT and `ee/` over time; re-check before upgrading.
- **Telemetry defaults:** several platforms send anonymous telemetry unless disabled; check before deploying for customers ([[Privacy, Safety and Prompt Injection Defences]]).

## Unverified / changes fast
- Activity dates are newest commit on the default branch on 2026-12-01.
- RAGFlow's internal folder names (`deepdoc/` and others) were not listed on 2026-12-01.
- Marker's model-weight licence terms.
- Whether OpenAI Agents SDK supports non-OpenAI providers out of the box in its current version.
- The pgvector filtered-HNSW settings named above vary by version; check its README.
- Langfuse's copyright line naming ClickHouse, Inc. suggests a change of ownership; not separately confirmed.

## Real-world references
- [[AI App Teardowns]] — product lessons from commercial AI apps.
- [[AI Chat and Assistant Interface References]] — UI screenshots to match.
- [[Architecture Case Studies - Web, Backend and SaaS]] — how bigger systems scaled similar pieces.
- pgvector README: https://github.com/pgvector/pgvector · promptfoo docs: https://www.promptfoo.dev · Langfuse docs: https://langfuse.com/docs

## Sources
- GitHub repo pages and `commits.atom` feeds for all 41 repos checked (34 listed), fetched 2026-12-01: licence sidebar, archived banner, redirects (`vercel/ai-chatbot` → `vercel/chatbot`, `lobehub/lobe-chat` → `lobehub/lobehub`, `ItzCrazyKns/Perplexica` → `ItzCrazyKns/Vane`, `UKPLab/sentence-transformers` → `huggingface/sentence-transformers`).
- Licence files read 2026-12-01: `langgenius/dify/LICENSE`, `FlowiseAI/Flowise/LICENSE.md`, `vercel/ai/LICENSE`, `vercel/chatbot/LICENSE`, `lobehub/lobehub/LICENSE`, `janhq/jan/LICENSE`, `langfuse/langfuse/LICENSE`, `pgvector/pgvector/LICENSE`, `n8n-io/n8n/LICENSE.md`, `datalab-to/marker/LICENSE`, `microsoft/autogen/LICENSE` (CC-BY-4.0 for docs), `mastra-ai/mastra/LICENSE.md` (Apache-2.0 outside `ee/`).
- Folder listings from GitHub tree pages 2026-12-01: `vercel/chatbot` root and `lib/`, `vercel/ai` `packages/` and `examples/`, Dify `api/` and `api/core/`, AnythingLLM root and `server/utils/`, Langfuse `packages/shared/src/`, promptfoo `examples/`, claude-quickstarts root, assistant-ui `packages/`, Vane `src/lib/`, chat-ui `src/lib/server/`, mem0 `mem0/`, Pydantic AI `examples/pydantic_ai_examples/`.
- Registry versions 2026-12-01: npm `ai` 7.0.187, `@ai-sdk/anthropic` 4.0.113, `@ai-sdk/react` 4.0.192, `zod` 4.6.7; PyPI `pydantic-ai` 2.77.0, `anthropic` 2.16.0.

## Related
- [[Reference Repos - Developer Tools, Editors and AI Apps]] · [[RAG - Embeddings, Chunking and Vector Stores]] · [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] · [[Evaluating AI Features - Evals and Golden Sets]]
- [[Observability and Usage-Cost Reporting for AI Calls]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[AI Agents and MCP Servers as an App Type Build Guide]]
- [[Reference Repos - SaaS Starters and Boilerplates]] · [[Open Source, Closed Source and Licences]] · [[Reference Library MOC]]
