---
created: 2026-12-01
updated: 2026-11-30
tags: [ui-reference, ai, chat, llm, assistant, agents, streaming]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "32 AI chat and assistant interface references with images and written specs (Open WebUI, LobeHub, Chatbot UI, NextChat, text-generation-webui, Chatbox, Morphic, Scira, DocsGPT, bolt.new, Open Canvas, llama.cpp web UI, Ollama clients, macOS native clients, multi-model compare, RAG chunk viewers, Stable Diffusion/ComfyUI/Invoke), with hex palettes and React/Tailwind, SwiftUI and Discord rebuild hints."
use-when: ["designing a chat UI for an LLM feature or AI assistant", "laying out sidebar history, model picker, composer, tool calls, citations or artifacts panels", "building an answer-engine (search + sources) page", "designing a local-model desktop client or an image-generation UI", "choosing a look for an AI coding or agent app"]
stack: [react, tailwind, nextjs, swiftui, electron, tauri, discord-js]
level: intermediate
verified: 2026-12-01
---

# AI Chat and Assistant Interface References

Images of AI chat, answer-engine, agent and generation interfaces, mostly from open-source projects (so the code behind each screen can be studied), each with a written spec. The behaviour rules — streaming, stop, retry, citations, confidence, undo for agent actions — are in [[UX Patterns for AI Features]]; prompts and API code in [[Prompt Engineering for App Features]] and [[Claude API from TypeScript]]. Terminal coding agents (Crush, opencode) are in [[Terminal and TUI App UI References]]. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **The standard layout is settled:** collapsible left sidebar (new chat, search, history grouped by date, settings at the bottom) · centred conversation column 640–800 px wide · composer pinned to the bottom with attach, model/tool pickers and a send button that turns into **Stop** while streaming.
> - **User messages are bubbles (right-aligned, tinted); assistant messages are plain prose** on the page background, full column width, with a small action row (copy, retry, thumbs, read aloud) on hover.
> - **Empty state = greeting + composer in the vertical centre + 3–4 starter chips**; the composer moves to the bottom after the first message.
> - **Show the work, quietly:** tool calls / reasoning / search steps as collapsible, dim one-line rows ("Explored 5 files", "Searched 12 sources") above the answer.
> - **Answer engines** (Morphic, Scira, Perplexica-style) put **sources first or beside** the answer, with numbered inline citations.
> - **Artifacts / canvas panes** (Open WebUI, Open Canvas, bolt.new, DocsGPT) split the screen: chat left 35–40 %, generated document/app/code right.

## Use this note when
- You are designing any LLM-powered chat or assistant surface: web, desktop, mobile, extension or Discord.
- You need a reference for a specific part: history sidebar, empty state, composer, model picker, tool-call rows, citations, artifact pane, settings for API keys/models.
- Read instead: [[UX Patterns for AI Features]] (behaviour and trust rules); [[AI Feature Ideas Users Love and Hate]] (what to build); [[Chat Memory and Long Conversations]] (history and context limits); [[Sleek SaaS and Web App UI References]] for non-AI SaaS screens.

Images come from each project's GitHub README or its linked assets (confirmed to load on 2026-12-01). Hex values: dominant colours measured from the image; accents estimated ("est.").

## Full chat apps (web)

*(Screenshot `ai-chat-and-assistant-interface-references-01-open-webui-demo-with-sidebar-chat-and-a-generated-.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.openwebui.com/open-webui-demo.gif -->

> [!example]- Spec: Open WebUI — chat with live artifact preview
> **What:** Open WebUI (self-hosted ChatGPT-style UI for Ollama/OpenAI-compatible models) running a coding task that builds a "Revenue Dashboard" page, previewed in a right pane.
> **Layout:** Left sidebar ~200 px: logo + "New Chat", Search, Notes, Workspace; sections "Models" (Writing Coach, Code Reviewer, Study Buddy), "Notes", "Channels" (#general, #design-review with unread counts), "Folders", "Chats" (Pinned, dated), user avatar at the bottom. Centre: user message bubble (right, grey), assistant row with model name ("qwen3.6:27b"), a collapsible tool summary ("Explored search_files, match_files, 5 run_command…"), streamed answer. Right ~40 %: file/preview tabs with a browser-style URL bar and the generated dashboard (KPI cards per region). Composer at bottom: "Send a Message", attach, model chip, send.
> **Palette:** `#000000` / `#0B0B0B` app background, `#3C3C3C` borders/bubbles (measured), white text, `#2563EB` (est.) KPI number accent in the preview.
> **Type:** Inter-like sans, 14 px UI, 15–16 px messages.
> **Components:** History sidebar with sections, model-as-assistant presets, tool-call summary row, artifact/preview pane, composer with model chip.
> **Why it works:** Dark neutral chrome makes the generated artifact the brightest thing on screen; tool calls are one collapsible line.
> **Rebuild:** Tailwind: `grid grid-cols-[220px_1fr_minmax(360px,40%)]`; sidebar `bg-neutral-950 text-sm`; tool row `<details class="text-neutral-400 text-sm">`; preview in a sandboxed `<iframe sandbox="allow-scripts">`.

Source: [GitHub: open-webui/open-webui](https://github.com/open-webui/open-webui)

*(Screenshot `ai-chat-and-assistant-interface-references-02-chatbot-ui-empty-state-with-workspace-selector-new.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/mckaywrigley/chatbot-ui/HEAD/public/readme/screenshot.png -->

> [!example]- Spec: Chatbot UI — empty state
> **What:** Chatbot UI (Next.js + Supabase) before any message.
> **Layout:** Far-left icon rail (chats, presets, prompts, files, collections, assistants, tools); sidebar ~200 px with "Select workspace…" dropdown, "+ New Chat" button, search field, "No chats."; main area: "Quick Settings ▾" top-left, model name "GPT-4 Turbo" + settings icon top-right, centred logo mark + "Chatbot UI" wordmark, composer at the bottom with "+" and send, help "?" bottom-right.
> **Palette:** `#181818` main, `#0A0A0A` sidebar, `#212121` inputs, `#A4A4A4` secondary text (measured), white primary button.
> **Type:** Sans 14 px; wordmark 28–32 px semibold.
> **Components:** Icon rail + sidebar (two-level nav), workspace switcher, quick settings menu.
> **Why it works:** Two-level navigation (rail for object types, sidebar for items) scales to prompts, files and assistants without crowding.
> **Rebuild:** shadcn/ui `Sidebar` with an icon rail; empty state `flex h-full flex-col items-center justify-center`.

Source: [GitHub: mckaywrigley/chatbot-ui](https://github.com/mckaywrigley/chatbot-ui)

*(Screenshot `ai-chat-and-assistant-interface-references-03-nextchat-ios-app-screens-with-model-badges-floatin.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/e0aa334f-4c13-4dc9-8310-e3b09fa4b9f3 -->

> [!example]- Spec: NextChat — iOS promo
> **What:** Promo image for the NextChat iOS app with three phone screens and floating model chips (4o-mini, DeepSeek R1, Gemini 2.5 Pro, Llama 3 70B, Claude 3.7).
> **Layout:** Left phone: home with "Desktop Coming Soon" card and settings tiles (Account, Chat Settings, AI Provider). Middle: a dark chat with bubbles. Right: sign-in ("Continue with Apple / Google") with a "Next Chat" wordmark. Model chips as white rounded pills with logos.
> **Palette:** `#010102` phones, `#ECF5F9` / `#F5FAFC` pale-blue backdrop, `#1D1C21` cards (measured), `#2F6BFF` (est.) brand blue.
> **Type:** Handwritten-style headline; SF Pro in-app.
> **Components:** Settings tile grid, provider picker, social sign-in.
> **Why it works:** "Bring your own model" is the selling point, so model logos are the decoration.
> **Rebuild:** Store/landing visual: phones as `<img>` mockups, chips `rounded-full bg-white shadow-md px-3 py-1.5 gap-2`.

Source: [GitHub: ChatGPTNextWeb/NextChat](https://github.com/ChatGPTNextWeb/NextChat)

*(Screenshot `ai-chat-and-assistant-interface-references-04-nextchat-settings-page-and-prompt-list-modal-in-li.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/ChatGPTNextWeb/NextChat/HEAD/docs/images/settings.png -->

> [!example]- Spec: NextChat — settings and prompt library
> **What:** Two windows: the Settings page and a "Prompt List" modal.
> **Layout:** Settings: rows with label + description on the left and control on the right (Avatar, Version + "Check Update", Send Key, Theme, Language, Font Size slider, Auto Generate Title toggle, Send Preview Bubble, Enable Artifacts, Enable CodeFold). Modal: search field, list of prompts each with title, preview text and actions (view, copy, delete), "Add One" at the bottom.
> **Palette:** `#FFFFFF` cards, `#F9FBFC` page, `#797B7C` secondary text, `#080909` dark frame (measured), `#1D93AB` (est.) accent.
> **Type:** Sans 12–14 px.
> **Components:** Settings list rows, toggles, slider, modal list with search.
> **Why it works:** Every AI-specific option (title generation, artifacts, code folding) is one row with a one-line explanation.
> **Rebuild:** Settings row pattern from [[App Layout Patterns - Dashboards, Settings and Tray Popups]]: `flex justify-between gap-6 py-3 border-b`, description `text-xs text-muted`.

Source: [GitHub: ChatGPTNextWeb/NextChat](https://github.com/ChatGPTNextWeb/NextChat)

*(Screenshot `ai-chat-and-assistant-interface-references-05-nextchat-prompt-templates-mask-picker-and-mobile-l.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Yidadaa/ChatGPT-Next-Web/HEAD/docs/images/more.png -->

> [!example]- Spec: NextChat — masks (persona templates) on desktop and mobile
> **What:** Prompt-template ("mask") library and "Pick a Mask" onboarding across desktop and mobile widths.
> **Layout:** Desktop list of templates with emoji avatar, name, count of prompts and Chat/View actions; mobile column with "Pick a Mask" centred, emoji cluster, "Skip"/"Just Start" buttons; grid of template chips.
> **Palette:** `#FFFFFF`, `#DAE3E7` (measured), `#040404` frame, `#1D93AB` (est.) primary buttons.
> **Type:** Sans, small.
> **Components:** Template cards, onboarding chooser with skip, language filter.
> **Why it works:** Lets new users start from a persona instead of a blank box, and keeps "Skip" equally visible.
> **Rebuild:** Starter templates as cards `grid sm:grid-cols-2 gap-3`; store as JSON with system prompt + example.

Source: [GitHub: Yidadaa/ChatGPT-Next-Web](https://github.com/Yidadaa/ChatGPT-Next-Web)

*(Screenshot `ai-chat-and-assistant-interface-references-06-text-generation-webui-chat-with-thought-blocks-web.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/oobabooga/screenshots/refs/heads/main/CHAT-4.8.png -->

> [!example]- Spec: text-generation-webui — power-user chat
> **What:** oobabooga's text-generation-webui chat tab with tool use (web_search, fetch_webpage) and a "Thought" block.
> **Layout:** Narrow left tab rail (Chat, Notebook, Parameters, Character, Model, Session); history list with Branch/Rename/New chat buttons; centre conversation: user question, collapsible "Thought" rows, tool-call rows with the call text in monospace, then a long answer with bold key phrases; composer "Send a message" with a round blue send; right panel: "Start reply with", "Enable thinking", "Activate web search", Tools checklist (calculate, fetch_webpage, get_datetime, roll_dice, web_search), "MCP servers", approval toggle "Confirm tool calls", Mode segmented (instruct / chat-instruct / chat), "Count tokens".
> **Palette:** `#212125` / `#1C1C1E` surfaces, `#8686B8` lavender accents and window gradient (measured), `#3E394F` selected, `#2F6BFF` (est.) send button.
> **Type:** Sans 13–14 px; monospace for tool calls.
> **Components:** Per-tool checkboxes, tool-approval toggle, branchable history, collapsible reasoning.
> **Why it works:** Power users see and control every tool; the approval toggle is next to the tools it governs.
> **Rebuild:** Right panel as a `w-72` aside with grouped checkboxes; tool rows `font-mono text-xs bg-neutral-800/60 rounded px-2 py-1`.

Source: [GitHub: oobabooga/text-generation-webui](https://github.com/oobabooga/text-generation-webui)

*(Screenshot `ai-chat-and-assistant-interface-references-07-ollama-web-ui-with-model-selector-history-length-d.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/ollama-ui/ollama-ui/HEAD/screenshot1.jpg?raw=true -->

> [!example]- Spec: ollama-ui — minimal local chat
> **What:** A minimal single-page chat for a local Ollama server.
> **Layout:** Top bar: "Chat with Ollama" title, Model select ("llama2:13b"), History select ("Long"), red "Delete Chat", grey "Save Chat". Conversation with teal user bubbles on the right and dark grey assistant bubbles on the left (with a copy icon). Full-width input with a blue "Send" button.
> **Palette:** `#1F262C` background, `#353639` assistant bubble, `#5A8EA0`-ish (est.) user bubble, `#DC3545` delete, `#0D6EFD` send (Bootstrap-like, est.).
> **Type:** System sans 14 px.
> **Components:** Selects in the header, bubbles both sides, auto-growing textarea.
> **Why it works:** Everything needed for a local model on one row; good baseline for a tiny internal tool.
> **Rebuild:** Plain HTML + fetch streaming; `<textarea>` that grows with `field-sizing: content` (Chromium) or JS height sync.

Source: [GitHub: ollama-ui/ollama-ui](https://github.com/ollama-ui/ollama-ui)

*(Screenshot `ai-chat-and-assistant-interface-references-08-next-js-ollama-ui-pull-model-dialog-over-a-chat-co.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/jakobhoeg/nextjs-ollama-llm-ui/HEAD/ollama-nextjs-ui.gif -->

> [!example]- Spec: nextjs-ollama-llm-ui — pull model dialog
> **What:** A Next.js/shadcn chat for Ollama with a dialog to download ("pull") a model.
> **Layout:** Dialog "Pull Model": label "Model name", input ("llava"), helper text with a link to the library, full-width light "Pull model" button, note "Pressing the button will download the specified model to your device." Behind: dimmed chat with a code block.
> **Palette:** `#131413` / `#161716` dark surfaces, `#424242` borders (measured), `#F4F4F5` (est.) button.
> **Type:** Geist/Inter 14 px.
> **Components:** shadcn Dialog, Input, Button; overlay dim.
> **Why it works:** Explains the side effect (a large download) before the user clicks.
> **Rebuild:** shadcn `<Dialog>`; show download progress inline after click; disable while pulling.

Source: [GitHub: jakobhoeg/nextjs-ollama-llm-ui](https://github.com/jakobhoeg/nextjs-ollama-llm-ui)

*(Screenshot `ai-chat-and-assistant-interface-references-09-gpt-academic-dark-chat-with-formula-answers-and-a-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/96192199/230598842-1d7fcddd-815d-40ee-af60-baf488a199df.png -->

> [!example]- Spec: gpt_academic — task buttons beside chat
> **What:** GPT Academic (Gradio) with academic task shortcuts.
> **Layout:** Left: chat with LaTeX-rendered formulas in answers. Right column of panels: "基础功能区" (basic functions) as a 2-column grid of blue buttons (polish English, polish Chinese, find grammar errors, translate…), a "SysPrompt & interaction" panel with sliders (Top-p, Temperature) and checkboxes, an input box with a big orange "提交" (Submit) and Reset/Stop buttons.
> **Palette:** `#1F2937` / `#111827` (Tailwind gray-800/900, measured), `#2563EB` (est.) task buttons, `#F97316` (est.) submit.
> **Type:** Sans 13–14 px; KaTeX for maths.
> **Components:** One-click task buttons (preset prompts), parameter sliders, maths rendering.
> **Why it works:** Turns common prompts into buttons for non-prompt-engineers; good pattern for domain tools.
> **Rebuild:** Preset actions as buttons that fill and send a templated prompt; `rehype-katex` for formulas.

Source: [GitHub: binary-husky/gpt_academic](https://github.com/binary-husky/gpt_academic)

## Workplace and agent surfaces

*(Screenshot `ai-chat-and-assistant-interface-references-10-lobehub-agent-chatting-in-a-slack-like-channel-wit.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://hub-apac-1.lobeobjects.space/blog/assets/ed6fc1ef1e21e4add545c1e83c32fcb4.webp -->

> [!example]- Spec: LobeHub — agent as a channel member
> **What:** Marketing screenshot: an AI agent ("Lobe AI", APP badge) introduced in a Slack-style #general channel.
> **Layout:** Left lavender panel with headline "Before it starts, it reads up" and body copy. Right: a Slack-like window: aubergine sidebar (Activity, Mentions, Channels #general/#design/#feedback/#growth/#random, Apps), channel header with member avatars, messages (user intro, agent reply with chips "2,340 messages", "128 docs", "lobehub/lobehub", reaction pills), composer.
> **Palette:** `#624369` aubergine sidebar, `#DAD6F3` / `#E4E0F9` lavender backdrop, `#FFFFFF` window, `#FEF6E6` highlighted message (measured), `#1264A3` (est.) selected channel.
> **Type:** Sans; 14 px messages, 24 px headline.
> **Components:** APP badge on bot name, context-source chips, reactions.
> **Why it works:** The chips show what the agent read (messages, docs, repo), which builds trust before it answers.
> **Rebuild:** Context chips `inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs`; same pattern in Discord with Components V2 text displays ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).

Source: [GitHub: lobehub/lobe-chat](https://github.com/lobehub/lobehub)

*(Screenshot `ai-chat-and-assistant-interface-references-11-lobehub-agent-profile-card-with-connected-im-bots-.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://hub-apac-1.lobeobjects.space/blog/assets/a1c721a3cbe9cb8ec0f515217322b514.webp -->

> [!example]- Spec: LobeHub — agent profile and onboarding checklist
> **What:** An agent's profile (as an ID badge) beside its settings and a "Day 1 checklist".
> **Layout:** Left card: agent settings with tabs (Profile, IM Bots, Statistics), connection rows (Slack · Connected, Discord · Connected) and preference rows ("Speak up on its own: On", "How often it joins: Balanced", "Where to Reply: Let the bot decide", "Who can use your devices: Only me"). Centre: purple lanyard ID badge with avatar, "Lobe AI · Super-agent", fields ID/Start/Manager/Buddy, barcode. Right: checklist "4 of 5 done" with green ticks (IM bots connected, Permissions set by You, Caught up on history, Met the team) and one pending "First assignment".
> **Palette:** `#F4EDDD` warm backdrop, `#B5AACE` lavender, `#FFFFFF` cards (measured), `#7C5CFF` (est.) badge purple, `#22C55E` (est.) ticks.
> **Type:** Sans; small caps labels on the badge.
> **Components:** Connection status rows, preference rows with values, progress checklist.
> **Why it works:** Personifies the agent like a new hire; permissions and "who can use it" are explicit settings.
> **Rebuild:** Checklist with a thin progress bar (`h-1 rounded-full bg-green-500 w-[80%]`); permissions as explicit rows, never hidden defaults.

Source: [GitHub: lobehub/lobe-chat](https://github.com/lobehub/lobehub)

*(Screenshot `ai-chat-and-assistant-interface-references-12-docsgpt-answer-with-numbered-source-chips-beside-a.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://pub.arc53.com/readme-reel.webp -->

> [!example]- Spec: DocsGPT — reports and artifacts
> **What:** DocsGPT producing a "Quarterly Business Review" report artifact from documents.
> **Layout:** Left: answer column with bullet points containing small numbered citation chips (2, 3, 6…), an artifact attachment row ("Halvorsen-QBR-Q2.html", "Halvorsen-QBR-Q2.pdf") and action icons (copy, speak, like, dislike); composer "How can DocsGPT help you?". Right: the generated document — title, metadata line, a section "On-time performance by lane" with a red/green bar chart and a table.
> **Palette:** `#FFFFFF` / `#F9F8FB` (measured), `#7D54D1` (est.) citation chips and brand, `#2F6D4F` / `#C0392B` (est.) chart bars.
> **Type:** Sans 14 px; document title 20–24 px serif-like.
> **Components:** Inline numbered citations, artifact file chips, document preview with charts.
> **Why it works:** Every claim links to a numbered source, and the deliverable is a real file, not just chat text.
> **Rebuild:** Citation chip `<sup><a class="rounded bg-violet-100 px-1 text-[11px] text-violet-700">3</a></sup>`; artifact preview in a side panel with Download.

Source: [GitHub: arc53/DocsGPT](https://github.com/arc53/DocsGPT)

*(Screenshot `ai-chat-and-assistant-interface-references-13-docsgpt-new-agent-form-with-basics-knowledge-and-b.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/arc53/DocsGPT/HEAD/docs/public/create-agent-poster.png -->

> [!example]- Spec: DocsGPT — create agent form
> **What:** "New Agent" configuration page.
> **Layout:** Left nav (Back to app, Agents: All/Templates/My agents/Team/Discovery, Help and social at the bottom). Header "New Agent" with "Set up the agent, then publish it to chat with it." and actions Cancel / Save Draft / **Publish** (purple). Sections in cards: Basics (avatar, name, description), Knowledge and behaviour (Knowledge source, Tools, Prompt select), Model (Agent type, Models, Default model).
> **Palette:** `#FDFDFD` page, `#F3F3F3` card borders (measured), `#7D54D1` (est.) publish button.
> **Type:** Sans 14 px; section titles 15 px semibold.
> **Components:** Draft vs publish, sectioned form, selects.
> **Why it works:** Draft/Publish separation lets people experiment without exposing a half-configured agent.
> **Rebuild:** Follow [[Forms and Validation UX]]; `Save Draft` secondary, `Publish` primary right-aligned.

Source: [GitHub: arc53/DocsGPT](https://github.com/arc53/DocsGPT)

*(Screenshot `ai-chat-and-assistant-interface-references-14-open-canvas-with-chat-on-the-left-and-an-editable-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/langchain-ai/open-canvas/HEAD/static/screenshot.png -->

> [!example]- Spec: Open Canvas — chat + document canvas
> **What:** LangChain's Open Canvas: a chat that writes into an editable document.
> **Layout:** Browser window. Left ~28 %: chat with the user's request and a "Web Search Results" chip, assistant reply, composer at the bottom with model chip ("o3 mini", "New!"). Centre: document "Recent U.S. Events Summary" with H1/H2 headings and bullet paragraphs, undo/redo and version arrows at the top. Right: "Search Results" panel listing sources (title, author, date, snippet).
> **Palette:** `#FFFFFF`, `#FBFCFC`, `#E3E6EB` borders, `#404144` text (measured), `#2563EB` (est.) links.
> **Type:** Sans; document H1 ~28 px bold.
> **Components:** Editable artifact with version history, sources panel, model chip.
> **Why it works:** The document is the product; chat is a tool for editing it. Versions make AI edits reversible.
> **Rebuild:** Editor: TipTap/Lexical/BlockNote; keep an array of versions and diff on undo; sources aside `w-80 border-l`.

Source: [GitHub: langchain-ai/open-canvas](https://github.com/langchain-ai/open-canvas)

*(Screenshot `ai-chat-and-assistant-interface-references-15-bolt-new-social-preview-with-a-glassy-prompt-box-a.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/stackblitz/bolt.new/HEAD/public/social_preview_index.jpg -->

> [!example]- Spec: bolt.new — prompt-first hero
> **What:** bolt.new's social/OG image echoing its home screen: a single prompt box.
> **Layout:** Left: "bolt.new" wordmark and "Prompt, run, edit and deploy web apps." Right: stacked glass cards with a top light streak; the front card holds "What do you want to build ?" placeholder plus paperclip and sparkle icons.
> **Palette:** `#080B0D` / `#040B11` near-black, `#263A47` card edge (measured), white light streak, `#9CA3AF` (est.) placeholder.
> **Type:** Bold italic wordmark; 20–24 px placeholder.
> **Components:** Hero prompt box with attach and enhance-prompt buttons.
> **Why it works:** The whole product is the prompt; the hero shows nothing else.
> **Rebuild:** `rounded-2xl border border-white/10 bg-white/5 backdrop-blur` with a gradient top border `before:bg-gradient-to-r from-transparent via-white/60 to-transparent before:h-px`.

Source: [GitHub: stackblitz/bolt.new](https://github.com/stackblitz/bolt.new)

## Answer engines (search + sources)

*(Screenshot `ai-chat-and-assistant-interface-references-16-morphic-answer-with-comparison-table-image-results.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/miurla/morphic/HEAD/public/screenshot-2026-06-10.png -->

> [!example]- Spec: Morphic — research answer with sources
> **What:** Morphic, an open answer engine, comparing two cars.
> **Layout:** Centre column: question title, "Research Process (7 steps)" collapsible, answer paragraph, "Quick Comparison Overview" table (Feature | Tesla Model Y | Rivian R1S), two images, numbered section heading, reply composer at the bottom with attach/search/model icons. Right panel: "Search" with the query, image thumbnails grid, "Sources" list with favicons, titles and snippets.
> **Palette:** `#000000`, `#202020` cards, `#7A7876` secondary text (measured), white text.
> **Type:** Sans 14 px; table 13 px.
> **Components:** Research-steps disclosure, comparison table, image results, sources list.
> **Why it works:** The steps disclosure answers "how did it get this?" and sources are always visible beside the answer.
> **Rebuild:** Two columns `lg:grid-cols-[1fr_360px]`; on mobile, sources become a horizontal scroller above the answer.

Source: [GitHub: miurla/morphic](https://github.com/miurla/morphic)

*(Screenshot `ai-chat-and-assistant-interface-references-17-scira-open-graph-image-with-centred-search-box-on-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/zaidmukaddam/scira/HEAD/app/opengraph-image.png -->

> [!example]- Spec: Scira — minimal AI search home
> **What:** Scira's OG image showing its home: logo, tagline and one search box in a laptop frame.
> **Layout:** Top: sparkle-moon logo + "Scira AI", tagline "A minimalistic open-source AI search engine". Laptop screen: thin left icon rail, centred "scira" wordmark with "pro" chip, search box "Ask a question, type @ for sources or / for modes" with a model chip and send.
> **Palette:** `#111111` background, `#5D483D` / `#958B84` warm brown glow (measured), white text.
> **Type:** Light sans display 48–56 px; 14 px input.
> **Components:** Search box with `@` (source filter) and `/` (mode) shortcuts.
> **Why it works:** Typed shortcuts expose power features without extra buttons.
> **Rebuild:** Parse leading `@source` and `/mode` tokens into chips inside the input (like Slack mentions).

Source: [GitHub: zaidmukaddam/scira](https://github.com/zaidmukaddam/scira)

## Desktop and native clients

*(Screenshot `ai-chat-and-assistant-interface-references-18-chatbox-light-theme-with-assistant-list-markdown-t.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/chatboxai/chatbox/HEAD/doc/statics/snapshot_light.png -->

> [!example]- Spec: Chatbox — desktop light
> **What:** Chatbox, a cross-platform desktop AI client (Electron), light theme.
> **Layout:** macOS window. Sidebar: app logo, list of example "copilots" (Translator, Software Developer, Social Media Influencer, Travel Guide, Markdown 101 selected, Just chat), bottom New Chat / My Copilots / Settings / About. Main: title "Markdown 101 (Example)", messages with round avatars (system orange, user grey, assistant blue), a rendered table and a KaTeX formula, word/token counts under each message; composer bottom with blue send.
> **Palette:** `#FFFFFF`, `#EFF0F1` sidebar, `#2C76AA` (measured) send/accents over a `#99BCCA` wallpaper.
> **Type:** System sans 13 px; message meta 10–11 px.
> **Components:** Copilot presets, token count per message, Markdown + maths rendering.
> **Why it works:** Token counts per message teach cost; presets give quick starts.
> **Rebuild:** Electron/Tauri; `react-markdown` + `remark-gfm` + `rehype-katex`; token counts from the provider's usage field.

Source: [GitHub: chatboxai/chatbox](https://github.com/chatboxai/chatbox)

*(Screenshot `ai-chat-and-assistant-interface-references-19-chatbox-dark-theme-with-code-blocks-and-copy-butto.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/chatboxai/chatbox/HEAD/doc/statics/snapshot_dark.png -->

> [!example]- Spec: Chatbox — desktop dark with code
> **What:** The same app in dark mode answering with Python code.
> **Layout:** As above; code blocks with a language label and a copy icon top-right; output block below.
> **Palette:** `#242424` window, `#2E2E2E` (est.) code blocks, `#789AB1` (measured) accents over a red-rock wallpaper.
> **Type:** Monospace 12–13 px in code.
> **Components:** Code block header with language + copy.
> **Why it works:** Copy is per block, not per message, which is what developers need.
> **Rebuild:** `<pre>` wrapper with a header bar `flex justify-between text-xs` and a copy button that flips to "Copied" for 1.5 s ([[Notifications, Toasts and Alerts - Designing a Feedback System]]).

Source: [GitHub: chatboxai/chatbox](https://github.com/chatboxai/chatbox)

*(Screenshot `ai-chat-and-assistant-interface-references-20-ollamac-native-macos-chat-explaining-async-await-i.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/kevinhermawan/Ollamac/HEAD/assets/screenshot.png -->

> [!example]- Spec: Ollamac — native macOS
> **What:** Ollamac, a SwiftUI client for Ollama.
> **Layout:** Standard macOS `NavigationSplitView`: sidebar with one selected chat (purple highlight), detail with "You" and "Ollamac" labels in purple, prose answer and grey code blocks, a pill composer "Message" with a send arrow at the bottom; window over a purple wallpaper.
> **Palette:** `#F3F3F3` / `#FFFFFF`, `#5B4DBA` purple accent (measured), `#DFDBE3` tint.
> **Type:** SF Pro 13 px; SF Mono in code.
> **Components:** System sidebar, sender labels instead of bubbles, rounded composer.
> **Why it works:** Uses platform components, so it feels native with almost no custom styling.
> **Rebuild:** SwiftUI `NavigationSplitView`, `List(selection:)`, `TextField(axis: .vertical)` with `.lineLimit(1...6)`.

Source: [GitHub: kevinhermawan/Ollamac](https://github.com/kevinhermawan/Ollamac)

*(Screenshot `ai-chat-and-assistant-interface-references-21-enchanted-light-theme-with-history-sidebar-and-pyt.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/AugustDev/enchanted/assets/5672094/32a6a203-19a2-4cc1-adc9-cfac8445dd42 -->

> [!example]- Spec: Enchanted — iOS/macOS client (light)
> **What:** Enchanted, a SwiftUI client for local models, on macOS.
> **Layout:** Sidebar with chats grouped "Today", "1 day ago"; bottom Completions / Shortcuts / Settings. Main: model picker top-right ("dolphin-mistral:latest"), "User" and "Assistant" labels with small avatars, code block with a language header; composer "Message" at the bottom.
> **Palette:** `#F7F7F9`, `#F1F1EE`, `#D6D6D5` (measured) over an abstract teal/orange wallpaper.
> **Type:** SF Pro; SF Mono.
> **Components:** Date-grouped history, model picker in the toolbar, "Completions" (saved prompt actions).
> **Why it works:** Date grouping is the expected mental model for chat history.
> **Rebuild:** Group by `Calendar.isDateInToday`, yesterday, previous 7 days, older.

Source: [GitHub: AugustDev/enchanted](https://github.com/AugustDev/enchanted)

*(Screenshot `ai-chat-and-assistant-interface-references-22-enchanted-dark-theme-rendering-a-rust-vs-go-compar.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/AugustDev/enchanted/assets/5672094/6202d235-6c34-4f79-b08a-a372fca0439e -->

> [!example]- Spec: Enchanted — dark, table answer
> **What:** Same app, dark mode, answering with a Markdown table.
> **Layout:** Heading "Differences Between Rust and Go", a 3-column table (Category | Rust | Go) with row dividers, then paragraphs.
> **Palette:** `#30302B`, `#212224`, `#3C3D3A` (measured), white text.
> **Type:** SF Pro 13 px; bold first column.
> **Components:** Rendered Markdown tables.
> **Why it works:** Tables in answers need real table styling (borders, padding), not monospace pipes.
> **Rebuild:** SwiftUI: `swift-markdown-ui` or a custom `Grid`; web: Tailwind Typography `prose prose-invert` with `prose-table:text-sm`.

Source: [GitHub: AugustDev/enchanted](https://github.com/AugustDev/enchanted)

*(Screenshot `ai-chat-and-assistant-interface-references-23-macai-macos-client-with-chat-list-generated-image-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/734afb2c-9b77-4076-9f5d-d3d4c94f3f23 -->

> [!example]- Spec: macai — personas and image generation
> **What:** macai, a native macOS client with multiple assistants and image generation ("Nano Banana (Gemini 2.5 Flash)").
> **Layout:** Sidebar of chats each showing persona label (Default Assistant, DevOps Master, Software Engineer) above the title and preview; main: generated images inline, user bubble right; row of persona chips above the composer (Software Engineer, AI Expert, Natural Sciences Expert, History Buff, Fitness Trainer…); composer "Ask anything or describe an image to generate" with an image icon.
> **Palette:** `#FFFFFF` / `#FAFAF9`, `#A7ABB4` (measured), `#0A84FF` (est.) selected chat, pastel chip fills (est.).
> **Type:** SF Pro 12–13 px.
> **Components:** Persona chips, model chip in the toolbar, inline image results.
> **Why it works:** Switching persona is one click above the composer, not buried in settings.
> **Rebuild:** Horizontal chip scroller `flex gap-2 overflow-x-auto` above the composer; selected chip filled.

Source: [GitHub: Renset/macai](https://github.com/Renset/macai)

*(Screenshot `ai-chat-and-assistant-interface-references-24-chatgpt-desktop-wrapper-in-dark-mode-with-a-simple.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/lencx/ChatGPT/HEAD/docs/static/chatgpt-v2.gif -->

> [!example]- Spec: Desktop wrapper (lencx/ChatGPT) — dark
> **What:** An unofficial Tauri wrapper around the ChatGPT web UI, with an extra input bar.
> **Layout:** Top bar: sidebar toggle, new-chat icon, model name "ChatGPT 4o ▾", share icon, avatar. User bubble right ("hello"), assistant answer left with a small logo avatar and a streaming dot. Composer: pill with paperclip, "Message ChatGPT", round stop/send button; disclaimer "ChatGPT can make mistakes. Check important info." below. An extra "Type your message here…" bar from the wrapper underneath.
> **Palette:** `#212121` background (measured), `#2F2F2F` (est.) composer and user bubble, white send button.
> **Type:** Söhne-like sans 15–16 px.
> **Components:** Model dropdown in the title, pill composer, disclaimer line, streaming indicator dot.
> **Why it works:** This is the layout most users already know; copying its structure (not its brand) lowers learning cost.
> **Rebuild:** Composer `rounded-3xl bg-neutral-800 px-4 py-3 flex items-end gap-2`; disclaimer `text-xs text-neutral-500 text-center`.

Source: [GitHub: lencx/ChatGPT](https://github.com/lencx/ChatGPT)

## Developer and local-model UIs

*(Screenshot `ai-chat-and-assistant-interface-references-25-llama-cpp-cli-showing-loaded-model-info-and-slash-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/88726b48-1713-48aa-a525-95a02e78afc4 -->

> [!example]- Spec: llama.cpp — CLI chat
> **What:** `llama cli` interactive chat after loading a model from Hugging Face.
> **Layout:** Command line, "Loading model…", big pixel "llama.cpp" banner, build/model/modalities info block, a list of available slash commands (/exit, /regen, /clear, /read, /glob, /image, /video) with descriptions, then a conversation where user turns start with a green `>`.
> **Palette:** `#1C1C1C` background, `#000000` frame, `#474845` dim (measured), green `#7CC36E` (est.) prompts.
> **Type:** Monospace.
> **Components:** Slash-command help on start, model info header.
> **Why it works:** Lists commands once at start, so the user never needs `--help`.
> **Rebuild:** See [[Terminal and TUI App UI References]] for terminal patterns.

Source: [GitHub: ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp)

*(Screenshot `ai-chat-and-assistant-interface-references-26-llama-cpp-web-ui-empty-state-with-tools-menu-listi.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/b402f972-2e32-4def-8771-8d849f08cf2e -->

> [!example]- Spec: llama.cpp server web UI — tools menu
> **What:** The built-in web UI of `llama-server`, empty state with the "+" menu open.
> **Layout:** Sidebar: New chat, Search, MCP Servers, Settings, "Recent conversations" list. Centre: "Hello there" + "Type a message or upload files to get started", composer with "+" and a model chip ("qwen3.6 27B · think · mtp"). "+" menu: Reasoning (Default ›), Add files, System Message, Tools ›, MCP Servers ›, MCP Resources; Tools submenu "Built-in 7/7" with checkboxes (read_file, file_glob_search, grep_search, exec_shell_command, write_file, edit_file, get_datetime) and "Hugging Face 4/4".
> **Palette:** `#FFFFFF`, `#F9F9F9`, `#EDECEC` borders, `#000000` frame (measured).
> **Type:** Sans 13–14 px; monospace tool names.
> **Components:** Composer "+" menu with cascading submenus, tool checklists with counts.
> **Why it works:** All per-message options live behind one "+" so the composer stays clean; counts show what is enabled.
> **Rebuild:** Radix/shadcn `DropdownMenu` with `DropdownMenuSub` and `DropdownMenuCheckboxItem`.

Source: [GitHub: ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp)

*(Screenshot `ai-chat-and-assistant-interface-references-27-ragflow-chat-with-a-blue-user-bubble-and-an-answer.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/infiniflow/ragflow-docs/refs/heads/image/image/chunking.gif -->

> [!example]- Spec: RAGFlow — chat with document citations
> **What:** RAGFlow's chat answering from an uploaded document, with a cited chunk.
> **Layout:** Narrow left list of conversations; main chat: assistant greeting in a blue bubble with avatar, user question bubble (grey, right), answer bubble in blue with a citation marker that opens a document preview (file chip with page reference); dark composer at the bottom.
> **Palette:** `#1D1E1F` background, `#424242` panels (measured), `#2F6BFF` (est.) answer bubbles.
> **Type:** Sans 12–13 px.
> **Components:** Citation markers linked to source chunks, document chip.
> **Why it works:** Clicking a citation shows the exact chunk used, which is how users verify RAG answers.
> **Rebuild:** Store chunk ids with each citation; hover card shows chunk text; click opens the document at that position ([[RAG - Embeddings, Chunking and Vector Stores]]).

Source: [GitHub: infiniflow/ragflow](https://github.com/infiniflow/ragflow)

## Multi-model comparison (extension and desktop)

*(Screenshot `ai-chat-and-assistant-interface-references-28-chathub-browser-extension-comparing-four-chatbots-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/chathub-dev/chathub/HEAD/screenshots/extension.png?raw=true -->

> [!example]- Spec: ChatHub — 2×2 comparison
> **What:** ChatHub, a browser extension that sends one prompt to several chatbots.
> **Layout:** Left sidebar: logo, "All-in-One" selected, bot list (ChatGPT, Claude, Bard, Bing, Perplexity, Llama 2, Gemini Pro, Mixtral), "Premium" button, icons at the bottom. Main: 2×2 grid of chat cards, each with bot name dropdown, web-access toggle, share/clear icons, its own transcript and "Send to …" input. Bottom: layout switcher (1/2/3/4/6 panes) and a shared composer "Use / to select prompts, Shift+Enter to add new line" with "Send".
> **Palette:** `#FFFFFF` cards, `#CCE1ED` / `#A8C8E1` blue sidebar (measured), `#4A90E2` (est.) Send and user bubbles.
> **Type:** Sans 13 px.
> **Components:** Pane-count switcher, per-pane model selector, shared composer.
> **Why it works:** Side-by-side answers make model choice an observable comparison.
> **Rebuild:** CSS grid `grid-cols-2 grid-rows-2 gap-2`; one `AbortController` per pane so each can stop separately.

Source: [GitHub: chathub-dev/chathub](https://github.com/chathub-dev/chathub)

*(Screenshot `ai-chat-and-assistant-interface-references-29-chatall-desktop-app-with-answers-in-columns-and-a-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/sunner/ChatALL/HEAD/screenshots/screenshot-1.png?raw=true -->

> [!example]- Spec: ChatALL — bot picker
> **What:** ChatALL desktop app: same prompt to many bots, with a large bot-selection popover.
> **Layout:** Left: chat list (New Chat, Coding, Learning, Cooking). Main: user prompt chip (green), answer cards per bot in columns with code blocks; right popover "Choose your favorite AI bots" with a 3-column checkbox grid of ~45 bots and filters (Free, Paid, Open Source, API, Made in China).
> **Palette:** `#FFFFFF`, `#E9EFE8`, `#A7ABB2` (measured), `#22C55E` (est.) user prompt chip, `#2563EB` (est.) checks.
> **Type:** Sans 12–13 px.
> **Components:** Filterable multi-select grid, column answers.
> **Why it works:** Filters on the picker (free/paid/API) answer the practical question of which bots can be used.
> **Rebuild:** Popover with `grid grid-cols-3 gap-1` checkboxes and filter chips on top.

Source: [GitHub: sunner/ChatALL](https://github.com/sunner/ChatALL)

## Image-generation and node UIs

*(Screenshot `ai-chat-and-assistant-interface-references-30-stable-diffusion-web-ui-txt2img-tab-with-prompt-bo.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/AUTOMATIC1111/stable-diffusion-webui/HEAD/screenshot.png -->

> [!example]- Spec: AUTOMATIC1111 — txt2img
> **What:** The classic Gradio UI for Stable Diffusion.
> **Layout:** Checkpoint dropdown top-left; tabs (txt2img, img2img, Extras, PNG Info, Checkpoint Merger, Train, Settings, Extensions). Prompt and negative-prompt textareas with a big orange "Generate" button and style selects at the right. Below-left: sampling method, steps, width/height, batch, CFG scale sliders, seed with dice/recycle buttons, script select. Below-right: output image with thumbnails, buttons (folder, Save, Zip, Send to img2img/inpaint/extras), generation info text.
> **Palette:** `#FFFFFF` / `#F6F7F6` (measured), `#F97316` (est.) Generate, `#BEB8A6` image tones.
> **Type:** System sans 13 px.
> **Components:** Sliders with numeric inputs, seed controls, send-to buttons, parameter text block.
> **Why it works:** Every parameter visible at once suits experts; the generation info text makes results reproducible.
> **Rebuild:** Pair each slider with a number field; always store and show the full parameter set with each output.

Source: [GitHub: AUTOMATIC1111/stable-diffusion-webui](https://github.com/AUTOMATIC1111/stable-diffusion-webui)

*(Screenshot `ai-chat-and-assistant-interface-references-31-comfyui-node-graph-with-prompt-sampler-and-preview.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/59232d56-277e-4144-9a77-9fc972925874 -->

> [!example]- Spec: ComfyUI — node workflow
> **What:** ComfyUI's node editor running a workflow ("Job completed").
> **Layout:** Infinite dark canvas with grey node cards (title bar, inputs left, outputs right, widgets inside), coloured bezier wires by data type, an image preview node; top bar with Run (blue), queue count, "Extensions"; minimap bottom-right; zoom controls.
> **Palette:** `#151515` canvas, `#212222` nodes, `#7B7572` (measured) text; wire colours per type (purple, yellow, pink, est.); `#3B82F6` (est.) Run.
> **Type:** Sans 11–12 px in nodes.
> **Components:** Node cards, typed wires, minimap, job toast.
> **Why it works:** Colour-coded wires make type compatibility visible; the minimap keeps large graphs navigable.
> **Rebuild:** React Flow (xyflow) with custom node components; edge colours from a type map.

Source: [GitHub: comfyanonymous/ComfyUI](https://github.com/comfyanonymous/ComfyUI)

*(Screenshot `ai-chat-and-assistant-interface-references-32-invokeai-canvas-and-workflows-screens-with-neon-ye.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/invoke-ai/InvokeAI/assets/31807370/708f7a82-084f-4860-bfbe-e2588c53548d -->

> [!example]- Spec: InvokeAI — canvas and workflows
> **What:** InvokeAI promo showing its Canvas (layered image editing) and Workflows (node) views.
> **Layout:** Two dark app windows: Canvas with a central image and bounding box, left parameter panel, right layers; Workflows with nodes and an image gallery. Neon yellow label tabs "Canvas" and "Workflows" overlay the corners.
> **Palette:** `#FFFFFF` page, `#24262B` / `#191B1F` app surfaces, `#E2F728` neon yellow (measured), `#96854E` image tones.
> **Type:** Sans; labels 16 px.
> **Components:** Canvas with layers, node workflows, gallery.
> **Why it works:** A single neon accent against dark UI reads as "creative tool" and marks the two modes.
> **Rebuild:** Accent token `--accent: #E2F728` with dark text on it (yellow needs dark foreground for contrast).

Source: [GitHub: invoke-ai/InvokeAI](https://github.com/invoke-ai/InvokeAI)

## Patterns across these references

| Part | Pattern seen | Spec to copy |
|---|---|---|
| Sidebar | Open WebUI, Chatbot UI, Enchanted, llama.cpp | 240–280 px, New chat at top, search, history grouped Today / Yesterday / Previous 7 days / Older, settings + account at the bottom; collapsible to a rail |
| Empty state | Chatbot UI, llama.cpp, bolt.new, Scira | Greeting or logo + composer centred vertically, 3–4 starter chips; move composer to bottom after first message |
| Messages | Most | User = tinted bubble right, max-width 75 %; assistant = full-width prose, no bubble, actions on hover |
| Composer | All | Rounded 16–24 px, auto-grow to ~8 lines, attach, model chip, send ↔ stop, Enter sends / Shift+Enter newline (configurable) |
| Tool calls / reasoning | Open WebUI, text-generation-webui, opencode | One dim collapsible row per step or one summary line; expand for detail |
| Citations | DocsGPT, Morphic, RAGFlow | Numbered superscript chips, hover card with snippet, sources list beside or under the answer |
| Artifacts | Open WebUI, Open Canvas, DocsGPT | Right pane 40–60 % with tabs (preview/code), versions, download |
| Model choice | Nearly all | Chip in the composer or title; show capability tags (vision, tools, reasoning) |
| Personas/presets | NextChat, Chatbox, macai, gpt_academic | Starter templates as cards or chips; never hide the blank option |
| Settings | NextChat, text-generation-webui | Label + one-line explanation + control per row |

## What great looks like (acceptance checklist)
- [ ] Streaming text with a visible **Stop**; partial answers kept after stopping; **Regenerate** and **Edit last prompt** available.
- [ ] Conversation column ≤ 800 px; code blocks with language label and per-block copy; tables and maths render properly.
- [ ] Tool calls and reasoning visible but collapsed by default; agent actions that change things need approval or undo ([[UX Patterns for AI Features]]).
- [ ] Citations clickable to the exact source; "no sources found" stated honestly.
- [ ] Errors (rate limit, network, content filter) shown inline in the message with Retry, not as a lost toast.
- [ ] History searchable and grouped by date; chats can be renamed, pinned, deleted (with undo) and exported.
- [ ] Keyboard: focus lands in the composer, `Esc` stops generation, `↑` edits last message, `Ctrl/⌘+K` searches chats.
- [ ] Accessible: messages in a `role="log"` region with polite announcements of completed answers, not every token.
- [ ] Disclaimer line under the composer and clear model/provider labels.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Bubbles for both sides with equal width | Assistant answers need full width for code and tables; keep bubbles for the user |
| Auto-scroll that fights the reader | Stick to bottom only if the user is already at the bottom; show a "Jump to latest" button otherwise |
| Announcing every streamed token to screen readers | Announce "Answer ready" once, keep the log region polite |
| Send button stays "Send" while streaming | Swap to Stop (square icon) and support `Esc` |
| Hiding the model and cost | Show model chip; show token/cost when users pay per use (Chatbox, opencode) |
| Raw tool-call JSON in the transcript | Summarise as a human line ("Searched the web for …"), JSON behind an expander |
| Citations as plain URLs at the end | Numbered inline markers + source cards |
| Empty state with only a blank box | Starter chips tied to real capabilities |

## Worked example — chat surface for a recipe web app's assistant (React 19 + Tailwind v4)

**Brief:** a "Cook with AI" panel inside an example recipe SaaS: ask for substitutions, scale recipes, generate a shopping list (an artifact). References: Open WebUI (artifact pane), DocsGPT (citations to the user's own recipes), Chatbot UI (empty state).

- **Layout:** `lg:grid-cols-[260px_1fr_420px]`; artifact pane only appears when a shopping list exists; on mobile it becomes a bottom sheet.
- **Tokens:** neutral zinc ladder, accent `#E8590C` (orange, food brand) used only for send and selected chips; user bubble `bg-orange-50 text-zinc-900` (light) / `bg-orange-950/40 text-zinc-50` (dark).
- **States:** idle → streaming (Stop, pulsing caret) → done (actions row) → error (inline card with Retry).

Not run — check before use.

```tsx
// ChatPanel.tsx — streaming chat UI shell (provider-agnostic)
import { useEffect, useRef, useState } from "react";

type Msg = { id: string; role: "user" | "assistant"; text: string; sources?: { n: number; title: string; href: string }[]; error?: string };

export function ChatPanel({ send }: { send: (prompt: string, signal: AbortSignal, onDelta: (t: string) => void) => Promise<{ sources?: Msg["sources"] }> }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const ctrl = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);

  useEffect(() => { if (atBottom.current) logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [msgs]);

  async function submit(text = input) {
    if (!text.trim() || busy) return;
    const a: Msg = { id: crypto.randomUUID(), role: "assistant", text: "" };
    setMsgs(m => [...m, { id: crypto.randomUUID(), role: "user", text }, a]);
    setInput(""); setBusy(true);
    ctrl.current = new AbortController();
    try {
      const { sources } = await send(text, ctrl.current.signal, d => setMsgs(m => m.map(x => x.id === a.id ? { ...x, text: x.text + d } : x)));
      setMsgs(m => m.map(x => x.id === a.id ? { ...x, sources } : x));
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setMsgs(m => m.map(x => x.id === a.id ? { ...x, error: "Couldn't finish the answer. Check your connection and retry." } : x));
    } finally { setBusy(false); }
  }

  const starters = ["Swap butter for something dairy-free", "Scale this to 6 servings", "Make a shopping list for the week"];

  return (
    <section className="flex h-full flex-col">
      <div ref={logRef} role="log" aria-live="polite" aria-relevant="additions"
        onScroll={e => { const el = e.currentTarget; atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}
        className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
          {msgs.length === 0 && (
            <div className="mt-[18vh] text-center">
              <h2 className="text-2xl font-semibold tracking-tight">What are we cooking?</h2>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {starters.map(s => (
                  <button key={s} onClick={() => submit(s)} className="rounded-full border border-zinc-200 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900">{s}</button>
                ))}
              </div>
            </div>
          )}
          {msgs.map(m => m.role === "user" ? (
            <p key={m.id} className="ml-auto max-w-[75%] whitespace-pre-wrap rounded-2xl bg-orange-50 px-4 py-2.5 text-[15px] dark:bg-orange-950/40">{m.text}</p>
          ) : (
            <article key={m.id} className="group text-[15px] leading-7">
              <div className="whitespace-pre-wrap">{m.text}{busy && m === msgs.at(-1) && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-zinc-400 align-middle" />}</div>
              {m.sources?.length ? (
                <ol className="mt-3 flex flex-wrap gap-2 text-xs">
                  {m.sources.map(s => <li key={s.n}><a href={s.href} className="rounded-md border px-2 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-900"><span className="font-semibold">{s.n}</span> {s.title}</a></li>)}
                </ol>
              ) : null}
              {m.error && (
                <div role="alert" className="mt-3 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
                  {m.error}<button className="ml-auto font-medium underline" onClick={() => submit(msgs[msgs.indexOf(m) - 1]?.text)}>Retry</button>
                </div>
              )}
              <div className="mt-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                <button className="rounded px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" onClick={() => navigator.clipboard.writeText(m.text)}>Copy</button>
              </div>
            </article>
          ))}
        </div>
      </div>
      <form onSubmit={e => { e.preventDefault(); submit(); }} className="mx-auto w-full max-w-3xl px-4 pb-4">
        <div className="flex items-end gap-2 rounded-3xl border border-zinc-200 bg-white px-4 py-2 shadow-sm focus-within:ring-2 focus-within:ring-orange-500/40 dark:border-zinc-800 dark:bg-zinc-900">
          <textarea value={input} onChange={e => setInput(e.target.value)} rows={1} placeholder="Ask about this recipe…"
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } if (e.key === "Escape") ctrl.current?.abort(); }}
            className="max-h-48 flex-1 resize-none bg-transparent py-1.5 text-[15px] outline-none [field-sizing:content]" aria-label="Message" />
          {busy ? (
            <button type="button" onClick={() => ctrl.current?.abort()} aria-label="Stop generating" className="grid size-9 place-items-center rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">■</button>
          ) : (
            <button type="submit" aria-label="Send" disabled={!input.trim()} className="grid size-9 place-items-center rounded-full bg-orange-600 text-white disabled:opacity-40">↑</button>
          )}
        </div>
        <p className="mt-2 text-center text-xs text-zinc-500">AI can make mistakes. Check allergens and quantities.</p>
      </form>
    </section>
  );
}
```

Markdown rendering is left out for brevity: wrap `m.text` with `react-markdown` + `remark-gfm` and a code-block component with copy, as in the Chatbox reference.

## Second worked example — an AI helper in a Discord bot

**Brief:** `/ask` command for a community server's bot (discord.js v14). References: LobeHub (context chips), DocsGPT (citations), Chatbox (copy-friendly code).

- **Flow:** `/ask question:` → `deferReply()` (shows "Bot is thinking…") → edit the reply as chunks arrive, at most once per ~1.5 s to respect rate limits → final message with sources and buttons **Regenerate** / **Show sources** / **Delete**.
- **Visibility:** answers public by default in help channels; `/ask private:true` makes them ephemeral.
- **Limits:** messages cap at 2,000 characters (content) — split long answers or attach a `.md` file; show "(continued)" markers.

Not run — check before use.

```js
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from "discord.js";

export async function handleAsk(interaction, llm) {
  const q = interaction.options.getString("question", true);
  const priv = interaction.options.getBoolean("private") ?? false;
  await interaction.deferReply(priv ? { flags: MessageFlags.Ephemeral } : {});

  let text = "", last = 0;
  const { sources } = await llm.stream(q, async delta => {
    text += delta;
    if (Date.now() - last > 1500) { last = Date.now(); await interaction.editReply(text.slice(0, 1900) + " ▌"); }
  });

  const cites = (sources ?? []).slice(0, 5).map((s, i) => `[${i + 1}] [${s.title}](<${s.url}>)`).join("\n");
  const body = text.length > 1800 ? text.slice(0, 1800) + "\n…(full answer attached)" : text;
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("ask:regen").setLabel("Regenerate").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("ask:delete").setLabel("Delete").setStyle(ButtonStyle.Danger),
  );
  await interaction.editReply({
    content: `${body}${cites ? `\n\n**Sources**\n${cites}` : ""}\n-# AI answer, may be wrong.`,
    components: [row],
    files: text.length > 1800 ? [{ attachment: Buffer.from(text, "utf8"), name: "answer.md" }] : [],
  });
}
```

## FAQ

**Bubbles or no bubbles for the assistant?** No bubble, full width, is the current norm (ChatGPT, Claude, Open WebUI, Ollamac): long answers with code and tables need the width. Bubbles both sides suit short, conversational bots (support widgets, games).

**Where should the model picker go?** In the composer (llama.cpp, Open WebUI) when users switch often; in the title bar (ChatGPT, Enchanted) when it is a session setting.

**Should reasoning ("thinking") be shown?** Collapsed by default with a label and duration ("Thought for 12 s"); expandable for curious users. Never show it as the answer.

**How do I show agent actions safely?** Each action as a row with status (pending, running, done, failed), destructive ones requiring approval (text-generation-webui's "Confirm tool calls"), and an undo or "revert all" where possible. See [[UX Patterns for AI Features]].

**What about mobile?** Sidebar becomes a drawer; composer stays above the keyboard (`interactive-widget=resizes-content` viewport hint on Android Chrome; `visualViewport` handling on iOS Safari); artifacts open as full-screen sheets.

**Is copying ChatGPT's look a problem?** Copy structure (it's a widely shared convention), not branding, logo, colours or exact copy text.

## Pitfalls
- **Concept images vs shipped apps:** most references here are shipped open-source apps; marketing composites (NextChat iOS, LobeHub, InvokeAI) mix real UI and illustration.
- **Screenshot dates:** AI UIs change monthly; model names in screenshots (GPT-4 Turbo, Claude 3.7, qwen3.6) date them.
- **Licences:** before reusing code from these repos, check each licence (several are AGPL or custom); see [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].
- **Dark-only designs:** many references are dark; check your light theme separately.

## Unverified / changes fast
- Model names, prices and features shown in screenshots are historical; do not treat them as current offerings.
- `field-sizing: content` for auto-growing textareas: Chromium-based browsers; check Firefox/Safari support before relying on it.
- Discord 2,000-character message content limit and edit rate limits: re-check the Discord developer docs before shipping.
- `role="log"` announcement behaviour differs across screen readers; test with NVDA, JAWS and VoiceOver.

## Real-world references
- [[UX Patterns for AI Features]] · [[AI Feature Ideas Users Love and Hate]] · [[Chat Memory and Long Conversations]] · [[RAG - Embeddings, Chunking and Vector Stores]]
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — more repos to study.
- [[AI App Teardowns]] — teardown notes for AI products.
- Vercel AI SDK UI and assistant-ui (React primitives for chat), shadcn/ui blocks — component sources commonly used by the apps above.

## Sources
- Each image's GitHub repository README (linked under each image); images confirmed to download on 2026-12-01.

## Related
- [[UI References MOC]] · [[Terminal and TUI App UI References]] · [[Browser Extension UI References]]
- [[Sleek SaaS and Web App UI References]] · [[Sleek Desktop App UI References]] · [[Discord Bot Dashboard and Website UI References]]
- [[UX Patterns for AI Features]] · [[Notifications, Toasts and Alerts - Designing a Feedback System]] · [[Search UX - Search Boxes, Results and Filters]]
