---
created: 2026-11-27
updated: 2026-12-01
tags: [software, ai, moc]
source: claude-chat
cssclasses: [sec-ai]
type: moc
summary: "Map of the AI-Powered Apps section: every note with a one-line summary, a start-here order, build paths for common AI features (settings search, screenshot help, notes search, agents, MCP, local/private AI) and the known gaps."
use-when: ["starting any AI feature in an app, tool, website or game", "finding the right AI note fast", "planning the order to read before building", "checking what the vault doesn't cover yet about AI"]
stack: [claude-api, csharp, dotnet, typescript, windows, mcp]
level: beginner
verified: 2026-12-01
---

# AI-Powered Apps MOC

> [!summary] TL;DR
> - Adding AI to Windows apps (C#/.NET 10 and TypeScript), websites and SaaS backends, Discord bots, Roblox games, gaming utilities, security apps, mobile apps and productivity tools, and selling them without a surprise bill.
> - Every note has a **Worked example**, an **FAQ** and **Real-world references** (added 2026-11-28), and since 2026-12-01 a **"What great looks like"** quality bar, a **second worked example** in a different kind of project, Python code alongside C#/TS (Luau for Roblox), and a **Common AI mistakes** table.
> - Default model `claude-opus-5-5` with effort set per route; step down to `claude-sonnet-5-5` / `claude-haiku-5-5` only where evals hold. Claude facts were checked against Anthropic's docs and skill reference on 2026-11-27/28.
> - Never ship your API key: proxy with per-user limits and budgets, or bring-your-own-key.
> - Build AI the user goes to for a specific job, with checkable output, an off switch and a non-AI path; gate every change on evals; assume prompt injection will sometimes succeed and limit what it can do.

## Use this note when
- You're about to build anything with an AI feature and need to know which notes to read, in what order.
- The web/mobile proxy starting point is [[Building with AI]]; this section goes deeper. General building flow: [[App Building Hub]].

## Start here (read in this order)

1. [[AI Feature Ideas Users Love and Hate]] — decide what's worth building.
2. [[Choosing Models and Providers]] — model, effort, price, provider.
3. [[Claude API from .NET]] or [[Claude API from TypeScript]] — call it from your stack.
4. [[Prompt Engineering for App Features]] + [[Structured Outputs and Tool Use]] — make it reliable.
5. [[Evaluating AI Features - Evals and Golden Sets]] — prove it works.
6. [[Keys, Cost Control and Abuse Prevention for Paid Apps]] + [[Privacy, Safety and Prompt Injection Defences]] — make it safe and affordable.
7. [[UX Patterns for AI Features]] — polish every state.

## All notes

### Product
- [[AI Feature Ideas Users Love and Hate]] — which AI features earn their place (with model tier and cost per use), which drive uninstalls, 2026 attitude data, a scoring rubric, success metrics and a worked natural-language settings search. Added 2026-12-01: love/hate by project type (Roblox, Discord, mobile, SaaS, extension, indie game, CLI), a one-page AI feature spec, a quality bar and a receipt-scanning mobile example.
- [[AI Features for Gaming Utilities]] — ranked AI ideas for overlays, launchers, optimisers, mod managers, macro tools, streamer tools and Discord gaming bots, anti-cheat and frame-budget rules, refusal-safe wording, settings-suggester and screenshot-diagnosis code, a safe hardware snapshot and a per-user cost table. Added 2026-12-01: quality bar, Python cross-platform hardware snapshot, more gaming surfaces and a patch-aware Discord `/build` helper.
- [[AI Inside Roblox Games]] — Roblox `TextGenerator` vs HttpService to your own Claude proxy, generative-AI rules (filtering, AI disclosure, Extended AI = 18+), 500 req/min limit, cooldowns and caps, cost per NPC reply, strict-Luau server + TS proxy code, 2026 Text Generation API / `GenerationService` status and a quest-giver NPC worked example. Added 2026-12-01: quality bar, whitelisted-intent NPC replies, a Python (FastAPI) proxy, Studio testing and an all-ages "what next?" helper.
- [[UX Patterns for AI Features]] — streaming and thinking states, real Stop, preview/confirm/undo, citations, structured confidence, a designed message for every failure state, a microcopy library, AI disclosure (EU AI Act Article 50), WinUI/WPF code. Added 2026-12-01: quality bar with latency targets, per-platform recipes, a React streaming hook with real Stop, a discord.py streaming reply and an "Ask the docs" SaaS panel.

### Models and APIs
- [[Choosing Models and Providers]] — full Claude line-up with prices and limits, removed parameters, per-feature model picker, latency levers, provider decision guide, model-lifecycle rules and a measured model-selection grid. Added 2026-12-01: re-verified line-up, retirement dates and Bedrock IDs, Models API capability lookup (Python), picks by project type, a migration table and Discord bot routing costs.
- [[Claude API from .NET]] — official `Anthropic` NuGet SDK end to end: calls, thinking, streaming, caching, token counting, JSON output, images/PDFs, tool loops, batches, fallbacks, typed errors, `IChatClient`, ASP.NET Core SSE proxy, WPF client, the documented C# fallbacks shape and a testable-wrapper example. Added 2026-12-01: quality bar, a bounded `Channel` + `BackgroundService` AI queue and a C# Discord bot with per-guild quotas.
- [[Claude API from TypeScript]] — `@anthropic-ai/sdk` end to end: streaming with `finalMessage`, Zod outputs, Tool Runner and a manual streaming tool loop, batches, fallbacks, errors, Hono proxy, Electron IPC, local base URL, compaction/threads, and an "Ask the docs" website box with citations. Added 2026-12-01: typed route config, Next.js streaming route handler, Vitest fakes and a discord.js `/ask` command.
- [[Claude API from Python]] — the `anthropic` Python SDK 2.16 (API version 2026-10-21, `httpx2`, Bearer auth) end to end: route table with effort per feature, sync/async streaming, Pydantic `messages.parse`, Tool Runner and manual loop, caching, counting, batches, PDFs with citations, typed errors, refusal fallbacks, message threads, a FastAPI SSE proxy and offline tests through `httpx2.MockTransport`; a discord.py `/summarise` example. Added 2026-12-01; type-checked (mypy strict) and 3 tests run.
- [[Prompt Caching, Batches and Token Counting]] — prefix rules, 512-token minimum, TTL choice, silent invalidators, pre-warming, per-model cache minimums, 50%-off batches and `count_tokens`, in C# and TS, with a worked cost comparison. Added 2026-12-01: quality bar, lever-choice and cache-tier tables, Python caching/batch/count/diagnostics code, batch limits and the 300K-output beta, and a Discord `/explain` example.

### Building reliable features
- [[Prompt Engineering for App Features]] — cacheable prompt skeleton, eight ready templates, mid-conversation system messages, append-only history, prompts as versioned code, a debugging playbook and a v1-to-v3 prompt iteration. Added 2026-12-01: a tested prompt linter, Roblox NPC, Discord catch-up, tool-description and commit-message templates, Python rendering and a Roblox shopkeeper v1→v3.
- [[Structured Outputs and Tool Use]] — JSON-schema outputs and their gaps, strict and parallel tools, eager input streaming, C# and TS loops, server tools with prices, side-effect rules, and tools plus typed output combined in one feature. Added 2026-12-01: quality bar, Pydantic `messages.parse` with validators, Python Tool Runner, Luau re-validation of AI JSON and a Discord event-scheduling example.
- [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] — whether you need an agent, the four Anthropic options compared, desktop relay pattern, Managed Agents sessions/budgets/permissions, context management, 5.5-model loop rules, safety checklist and a relay-pattern worked example. Added 2026-12-01: quality bar, Python Managed Agents session with custom tools, a capped Python loop and a Discord support agent.
- [[RAG - Embeddings, Chunking and Vector Stores]] — when to skip RAG, contextual retrieval, Voyage/local embeddings, sqlite-vec/vec1/pgvector, hybrid search with RRF, citations, recall@20, Voyage 4 facts and an "Ask the wiki" Discord/web bot example. Added 2026-12-01: quality bar, Python SQLite FTS5 + sqlite-vec hybrid search with RRF, citation checking and an "ask my codebase" CLI.
- [[Evaluating AI Features - Evals and Golden Sets]] — criteria, JSONL golden sets with splits, code graders, calibrated LLM judge, C#/TS harnesses, CI gating, batch-priced full runs, small-sample statistics (Wilson intervals) and a Roblox NPC model-switch eval. Added 2026-12-01: quality bar, eval types beyond single-turn, pass@k vs pass^k, a pytest harness with a structured judge, a tested McNemar comparison and a Discord moderation eval.
- [[Chat Memory and Long Conversations]] — transcript vs working context vs long-term memory; token-budgeted window builder, rolling summaries, compaction, context editing and message threads compared; user-visible fact memory with a poisoning guard; a path-confined memory-tool backend; UK/US/EU retention rules; a mobile tutor and a Roblox NPC that remembers players. Added 2026-12-01; 4 tests run.
- [[Document Extraction Pipelines - PDFs, Receipts and Forms]] — intake, text-layer vs scan routing, schema-first extraction with Pydantic, Decimal validation, quote verification, review screens, document-type routing, field-level accuracy evals, batch backlogs, cost per document and privacy; mobile receipt capture and an invoice-folder CLI. Added 2026-12-01; 6 tests run.
- [[Fine-Tuning and Distilling Small Local Models]] — the prompt → ML.NET → LoRA ladder, base-model licences, Claude Batch API teacher labelling (and the terms question), Unsloth QLoRA, GGUF/ONNX export, student-vs-teacher evals, LLamaSharp inference, a day-by-day distillation project and 2026 runtime updates. Added 2026-12-01: a student acceptance gate, a tested dataset-audit script and an on-device mobile intent parser example.

### Platforms and modalities
- [[Local and On-Device Models on Windows]] — provider-neutral: Windows ML and its EPs, ONNX Runtime GenAI, Foundry Local, Phi Silica, LLamaSharp, Ollama, hybrid router, safe model downloads, 2026 WinML 2.0 / GGUF updates and a local semantic-search example. Added 2026-12-01: quality bar, local options on macOS/Linux/iOS/Android/browser, hardware tiers, a Python local-first backend and a self-hosted Discord pre-screen.
- [[Voice and Vision Features]] — image limits and token formula with a calculator, capture-crop-send code, local OCR, Whisper.net/Foundry Local speech, NAudio recording, TTS, web/mobile/Discord capture rules and a Discord screenshot-support bot. Added 2026-12-01: quality bar, voice latency budget, Python resize/EXIF-strip/extract and PDF citations, browser resize, faster-whisper and a CMS alt-text example.
- [[Cloud Speech-to-Text and Text-to-Speech Providers]] — Deepgram, AssemblyAI, ElevenLabs, OpenAI, Azure, Google compared on accuracy, price per hour / per million characters, latency, retention and regions; short-lived tokens; C# STT proxy, TS TTS code and a WER-based provider choice. Added 2026-12-01: quality bar, a tested WER function, TTS caching and a language-learning mobile app example.
- [[Image Generation for App Assets and User Features]] — GPT Image, Imagen/Gemini, FLUX, Ideogram, Recraft, Firefly, local SDXL; per-image cost, US/UK/EU copyright, store disclosure, moderation and quotas, asset pipeline, TS endpoint and C# batch code, a 2026-11 market update and an SVG icon plus wallpaper-feature example. Added 2026-12-01: quality bar, Claude SVG icons with a tested sanitiser, a provider-neutral Python generation endpoint and a Roblox icon pipeline.
- [[MCP for App Developers]] — what MCP is (spec 2026-07-28), C# SDK 2.x and TS v2, servers worth shipping, consuming via Claude's connector or your own client, spec 2026-07-28 changes (`server/discover`, CIMD), security rules and a remote support-server example. Added 2026-12-01: quality bar, tool-design rules, Python FastMCP server and client loop, and a remote MCP server for Discord moderators.
- [[Building an MCP Server for Your App]] — step-by-step C# and TS server for a focus-timer tray tool: tool contract, named-pipe link, resources/prompts, Inspector tests, Claude Desktop/Code config, signing, HTTP variant, spec 2026-07-28 notes and a metadata-only server for a file encryptor. Added 2026-12-01: release gate, Python server and stdio-client test, Claude Code plugin packaging and a read-only Roblox game-data server.

- [[Computer Use and Browser Agents]] — when an agent should drive a browser or desktop at all, `browser_toolset_20260801` vs `computer_toolset_20260801`, the member-tool loop (batch actions, halt-on-failure, `toolset_name`), screenshot limits (2,576 px / 4,784 visual tokens), migrating from `computer_20251124`, sandbox/allowlist/confirmation rules, cost per task; tested Python safety layer and a type-checked Playwright executor. Added 2026-12-01; 7 tests run.
- [[AI Features in Browser Extensions]] — Chrome built-in AI (Summarizer/Translator/Language Detector stable since Chrome 138, Prompt API) vs a metered Claude proxy vs BYOK, MV3 architecture with `activeTab`, page-text injection defences, store data rules, free/paid quotas; type-checked side-panel extension and Hono streaming proxy. Added 2026-12-01.
- [[Real-Time Voice Agents End to End]] — cascade (STT → Claude → TTS) vs speech-to-speech, a sub-second latency budget, VAD/endpointing/barge-in, heard-only history, transports and frameworks (LiveKit Agents, Pipecat), tools during calls, cost per minute, UK/US/EU call and recording rules; tested chunker and cancellable turn. Added 2026-12-01; 5 tests run.
- [[AI Translation and Localisation Features]] — localising your own strings (context, glossary, Claude batch translation, placeholder/ICU/glossary checks, pseudo-localisation, review tiers) and live translation as a feature (caching, token masking, labelling); engine choice and cost per language; tested QA checks, pseudo-localiser and chat masking. Added 2026-12-01; 8 tests run.

### Shipping and selling safely
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]] — proxy vs BYOK vs hybrid, DPAPI/Electron key storage, abuse checklist with budget and breaker code, cost levers, rate limits and spend caps, pricing the AI part, weighted "actions" quotas and a hybrid licence-to-session-token example. Added 2026-12-01: re-verified rate limits and spend caps for all tiers, quality bar, a Python FastAPI proxy with a usage ledger and a browser-extension free tier.
- [[Privacy, Safety and Prompt Injection Defences]] — data maps, redaction code, rules for apps that hold secrets, direct vs indirect injection defences, injection screen, excessive agency, EU AI Act / OWASP 2026 status, an output sanitiser and launch checklist. Added 2026-12-01: quality bar, a tested Python redactor, canary injection tests, UK/US/EU children's rules and a Discord bot data map.
- [[AI Content Moderation Pipelines]] — layered moderation for user content: platform filters, normalised rules, a Haiku 5.5 classifier with a cached written policy and structured verdicts, a tested decision table, review queue, appeals and audit log, precision/recall per category, cost per 1,000 messages, UK OSA / EU DSA / US duties; Discord scam-link bot and marketplace-review examples. Added 2026-12-01; 3 tests run.
- [[Observability and Usage-Cost Reporting for AI Calls]] — per-call record, SDK OpenTelemetry spans and API tracing destinations, token-counting traps, cost-per-feature dashboards, Usage and Cost Analytics API (and legacy same-day report) with TS/C# code, and a cache-invalidation incident walk-through. Added 2026-12-01: quality bar, a Python per-call record, a daily roll-up SQL query and a Roblox cost-per-1,000-DAU example.

### Your own workflow
- [[Claude Code Skills and Plugins for Your Own Workflow]] — CLAUDE.md, skills, slash commands, subagents, hooks, MCP, permissions, plugins and headless runs, with a packaged review skill and local plugin example. Added 2026-12-01: plugin and hook facts confirmed from the docs, exec-form hooks, a Python structured-deny guard, a settings placement table and a Python Discord bot repo setup.

## If you are building X, read A → B → C

| Building | Path |
|---|---|
| **Natural-language settings search** in a tray app | [[AI Feature Ideas Users Love and Hate]] → [[Structured Outputs and Tool Use]] → [[Prompt Engineering for App Features]] → [[Claude API from .NET]] → [[Evaluating AI Features - Evals and Golden Sets]] |
| **AI in a gaming utility** (settings suggestions, stutter help, mod conflicts) | [[AI Features for Gaming Utilities]] → [[Voice and Vision Features]] → [[Structured Outputs and Tool Use]] → [[UX Patterns for AI Features]] → [[Anti-Cheat Compatibility Checklist]] |
| **Paid AI feature with your own key** | [[Keys, Cost Control and Abuse Prevention for Paid Apps]] → [[Claude API from .NET]] (proxy) → [[Prompt Caching, Batches and Token Counting]] → [[Free vs Pro Feature Splits]] |
| **Electron / web app with AI** | [[Claude API from TypeScript]] → [[Building with AI]] → [[Keys, Cost Control and Abuse Prevention for Paid Apps]] → [[UX Patterns for AI Features]] |
| **"Ask my notes" search** | [[RAG - Embeddings, Chunking and Vector Stores]] → [[Prompt Caching, Batches and Token Counting]] → [[Local and On-Device Models on Windows]] → [[Evaluating AI Features - Evals and Golden Sets]] |
| **An agent that changes files or settings** | [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] → [[Structured Outputs and Tool Use]] → [[Privacy, Safety and Prompt Injection Defences]] → [[UX Patterns for AI Features]] |
| **A scheduled cloud research/report job** | [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] (Managed Agents) → [[Keys, Cost Control and Abuse Prevention for Paid Apps]] |
| **"Works with Claude" support for your app** | [[MCP for App Developers]] → [[Building an MCP Server for Your App]] → [[Privacy, Safety and Prompt Injection Defences]] |
| **Private / offline AI** (journal, health data, authenticator) | [[Privacy, Safety and Prompt Injection Defences]] → [[Local and On-Device Models on Windows]] → [[RAG - Embeddings, Chunking and Vector Stores]] |
| **Voice commands or dictation** | [[Voice and Vision Features]] → [[Local and On-Device Models on Windows]] → [[UX Patterns for AI Features]] |
| **Cutting an AI bill or latency** | [[Prompt Caching, Batches and Token Counting]] → [[Choosing Models and Providers]] → [[Evaluating AI Features - Evals and Golden Sets]] |
| **Cloud dictation or a spoken AI voice** | [[Cloud Speech-to-Text and Text-to-Speech Providers]] → [[Voice and Vision Features]] → [[Keys, Cost Control and Abuse Prevention for Paid Apps]] |
| **Icons, store art or a "generate an image" feature** | [[Image Generation for App Assets and User Features]] → [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] → [[Privacy, Safety and Prompt Injection Defences]] |
| **AI NPCs in a Roblox game** | [[AI Inside Roblox Games]] → [[Client-Server Architecture and Remote Security]] → [[Claude API from TypeScript]] → [[Evaluating AI Features - Evals and Golden Sets]] |
| **Offline model for one narrow task** | [[Fine-Tuning and Distilling Small Local Models]] → [[Local and On-Device Models on Windows]] → [[Evaluating AI Features - Evals and Golden Sets]] |
| **Discord bot with AI** (support, screenshots, wiki answers) | [[Discord Bots Build Guide]] → [[UX Patterns for AI Features]] (deferred, throttled streaming) → [[RAG - Embeddings, Chunking and Vector Stores]] → [[Structured Outputs and Tool Use]] → [[Keys, Cost Control and Abuse Prevention for Paid Apps]] (per-guild budgets) → [[Privacy, Safety and Prompt Injection Defences]] (data map) |
| **"Ask the docs" box on a website or a SaaS support chat** | [[Claude API from TypeScript]] → [[Prompt Caching, Batches and Token Counting]] → [[MCP for App Developers]] (live account data) → [[Privacy, Safety and Prompt Injection Defences]] |
| **AI in a CLI or dev tool** | [[Structured Outputs and Tool Use]] → [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] → [[Claude Code Skills and Plugins for Your Own Workflow]] |
| **Seeing AI cost and latency per feature** | [[Observability and Usage-Cost Reporting for AI Calls]] → [[Keys, Cost Control and Abuse Prevention for Paid Apps]] → [[Observability Logs Metrics Traces and Uptime]] |
| **Python backend, bot or script calling Claude** | [[Claude API from Python]] → [[Template - Python FastAPI Service]] or [[Template - discord.py Bot]] → [[Keys, Cost Control and Abuse Prevention for Paid Apps]] → [[Evaluating AI Features - Evals and Golden Sets]] |
| **AI chat, tutor or NPC that remembers people** | [[Chat Memory and Long Conversations]] → [[Prompt Caching, Batches and Token Counting]] → [[UX Patterns for AI Features]] → [[Privacy, Safety and Prompt Injection Defences]] |
| **Moderating chat, comments, reviews or usernames** | [[AI Content Moderation Pipelines]] → [[Structured Outputs and Tool Use]] → [[Evaluating AI Features - Evals and Golden Sets]] → [[Discord Bot Security, Permissions and Abuse Prevention]] |
| **Receipt, invoice or form import** | [[Document Extraction Pipelines - PDFs, Receipts and Forms]] → [[Voice and Vision Features]] → [[Structured Outputs and Tool Use]] → [[Evaluating AI Features - Evals and Golden Sets]] |
| **An agent that fills web forms or checks sites without an API** | [[Computer Use and Browser Agents]] → [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] → [[Privacy, Safety and Prompt Injection Defences]] → [[Evaluating AI Features - Evals and Golden Sets]] |
| **AI in a browser extension** (summarise, explain, translate) | [[AI Features in Browser Extensions]] → [[Template - Chrome MV3 Extension]] → [[Keys, Cost Control and Abuse Prevention for Paid Apps]] → [[Privacy, Safety and Prompt Injection Defences]] |
| **A phone line, voice assistant or talking NPC** | [[Real-Time Voice Agents End to End]] → [[Cloud Speech-to-Text and Text-to-Speech Providers]] → [[Structured Outputs and Tool Use]] → [[UX Patterns for AI Features]] |
| **Adding languages to an app or a translate button** | [[AI Translation and Localisation Features]] → [[Prompt Caching, Batches and Token Counting]] → [[Mobile Accessibility and Localisation for Expo and Flutter]] or [[Localisation for Desktop Apps]] |
| **Better Claude Code setup for your repos** | [[Claude Code Skills and Plugins for Your Own Workflow]] → [[AI Coding Assistant Workflow]] → [[Working with AI Coding Assistants]] |

## Quick reference

| Fact | Value (2026-11) |
|---|---|
| Default model | `claude-opus-5-5` ($4 / $20 per MTok, 1M context, 128K output) |
| Cheaper tiers | `claude-sonnet-5-5` ($2 / $10), `claude-haiku-5-5` ($0.10 / $0.50) |
| Most capable | `claude-fable-5-2` ($8 / $40) |
| Thinking | `{type: "adaptive"}`; always on for Opus 5.5; depth via `output_config.effort` |
| Removed | `temperature`/`top_p`/`top_k`, prefill, `budget_tokens`, forced `tool_choice` (Opus/Sonnet 5.5) |
| Cache | ≥ 512-token prefix; reads 0.05x (Opus/Sonnet 5.5); writes 1.25x / 2x |
| Batch | 50% off |
| SDKs | NuGet `Anthropic` ≥ 13, npm `@anthropic-ai/sdk` ≥ 1.0, PyPI `anthropic` ≥ 2.0 (2.16.0 on 2026-12-01) — all send API version `2026-10-21` |
| MCP | Spec 2026-07-28; C# SDK 2.4.0; TS SDK v2; Python `mcp` (FastMCP) |
| Rate limits (Start tier, each 5.5 model) | 4,000 RPM, 2M ITPM, 400K OTPM; cache reads don't count toward ITPM; spend caps $500 / $1,000 / $200,000 (Start / Build / Scale) |
| Retirement (not sooner than) | Opus 5.5 2027-09-22, Sonnet 5.5 2027-09-28, Haiku 5.5 2027-10-07, Fable 5.2 2027-11-09 |
| Default effort | Opus 5.5 `medium`, Sonnet 5.5 `high`, Haiku 5.5 `medium`, Fable 5.2 `high` |

## Remaining gaps
- 2026-12-01 (latest): 4 more notes filled the gaps listed below — [[Computer Use and Browser Agents]], [[AI Features in Browser Extensions]], [[Real-Time Voice Agents End to End]] and [[AI Translation and Localisation Features]]. 20 offline Python tests ran and `mypy --strict` was clean (anthropic 2.16.0, playwright 1.65.2); the extension and proxy TypeScript type-checked (TypeScript 7.0.2); no live API, browser or phone calls. Computer/browser toolset facts were read from Anthropic's docs on 2026-12-01. Still open: AI search/recommendations inside apps (ranking, personalisation), AI for code review bots in CI, agent memory across sessions with Managed Agents memory stores, and on-device AI on iOS/Android in depth.
- 2026-12-01 (later): 4 new notes filled the next gaps — [[Claude API from Python]] (the section had .NET and TypeScript SDK notes but no Python one), [[Chat Memory and Long Conversations]], [[AI Content Moderation Pipelines]] and [[Document Extraction Pipelines - PDFs, Receipts and Forms]]. Their Python code was type-checked with mypy strict against anthropic 2.16.0 and 16 offline tests ran; no live API calls. Still open: computer use / browser agents, AI in browser extensions, real-time voice agents end to end, and translation/localisation features.
- 2026-12-01: all 24 notes expanded again (quality bars, second worked examples across Roblox, Discord, mobile, SaaS, CLI, browser-extension and desktop projects, Python code, common AI mistakes, new FAQs). Model line-up, prices, default effort, retirement dates, rate limits, spend caps, Claude Code plugin manifest and hook facts were re-checked against official pages on 2026-12-01. Most new code is labelled "Not run"; small pure-Python helpers (prompt linter, redactor, dataset audit, WER, McNemar, SVG sanitiser) were run on toy inputs.
- Still **unverified**: Python `mcp` SDK spec-2026-07-28 support, sqlite-vec query syntax for current releases, Voyage Python client names, Apple/Android on-device model APIs, image-provider names and prices, Claude Code `/plugin marketplace` command forms.
- 2026-11-28: all 24 notes expanded with worked examples (desktop utilities, websites, SaaS support, Discord bots, Roblox games, CLIs), FAQs and real-world references; MCP 2026-07-28, Foundry Local / WinML 2.0, Voyage 4, EU AI Act Article 50 and OWASP LLM Top 10 2026 facts added from search summaries (marked where unverified).
- No major topic gaps left from the 2026-11-27 list (speech providers, image generation, Roblox AI, fine-tuning, observability and the Analytics API were filled on 2026-11-28).
- The 2026-11-28 notes lean on third-party price roundups: **speech, TTS and image prices are unverified** and should be re-checked on vendor pricing pages; Roblox `TextGenerator` limits/costs and the exact "through `TextChatService`" filtering rule are unverified; C# Analytics/OTel type names beyond the docs' samples weren't compiled.
- Several fast-moving facts are marked **unverified** in each note (SDK property names, local runtime APIs, Claude Code file layouts); re-check before relying on them.

## Related sections
- [[App Development MOC]] · [[Desktop App Engineering MOC]] · [[Security Apps MOC]] · [[Selling Apps MOC]] · [[Gaming Utility Apps MOC]] · [[UI Design MOC]]
- [[Backend & Data MOC]] · [[Testing & Quality MOC]] · [[Languages & Tooling MOC]] · [[Software Architecture MOC]]

## Real-world references
Each note ends with its own `## Real-world references`. The Reference Library notes used most across this section:
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Anthropic SDKs and cookbooks, MCP SDKs and servers, Continue, Cline, Open WebUI, LibreChat, Ollama, llama.cpp.
- [[Official Documentation Directory]] — Claude, MCP and Microsoft docs, llms.txt and docs-for-agents services.
- [[Standards, RFCs and Specs Every App Developer Meets]] — JSON Schema, OAuth, AI-agent specs and privacy-law texts (EU and UK GDPR, EU AI Act).
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — token buckets, backoff, circuit breakers, caches.
- [[Algorithms for App Developers - Search, Text and Diff]] — BM25, edit distance (WER), diffing prompts.
- [[Postmortems - Security Breaches in Password Managers and Auth]] and [[Postmortems - Supply Chain and Update Failures]] — why secrets stay local and model downloads are hash-checked.
- [[Platform Policies and Guidelines Directory]] — Steam, Roblox and store AI-disclosure rules.
- [[Reference Repos - Roblox and Luau]] — for AI inside Roblox games.

## Sources
- https://platform.claude.com/docs/en/about-claude/models/overview.md (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/pricing.md (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/models/overview.md — re-checked 2026-12-01 (line-up, default effort, retirement dates)
- https://platform.claude.com/docs/en/api/rate-limits.md — checked 2026-12-01 (tiers, spend caps, limits)
- https://code.claude.com/docs/en/plugins-reference and https://code.claude.com/docs/en/hooks — checked 2026-12-01
- Each note's own `## Sources` section lists what it confirmed.

## Related
- [[Building with AI]] · [[App Building Hub]] · [[Note Standard - AI Reference Format]] · [[Home]]
