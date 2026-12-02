---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, teardown, ai]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of the AI apps people pay for in 2026 — ChatGPT, Claude, Cursor, GitHub Copilot and Perplexity — with November 2026 plan prices, usage-credit models, desktop features, UI looks and what to copy for AI features in your own apps — plus a 10-point AI-feature quality bar, AI features by product type (Discord bot, Roblox, mobile, security, web, indie game), streaming-with-Stop and discord.js AI-command recipes, and common AI mistakes."
use-when: ["adding an AI feature or assistant to an app", "pricing AI usage with credits or tiers", "designing a chat, agent or code-completion UI", "deciding between flat price and usage pools", "comparing AI desktop apps on Windows"]
level: intermediate
stack: [llm, electron, vscode, webview]
---

# AI App Teardowns

> [!summary] TL;DR
> - **Everyone has moved to tiered usage pools.** ChatGPT Go/Plus/Pro ($8/$20/$200), Claude Pro/Max/Ultra ($20/$100/$200), Cursor Plus/Premium/Super/Ultra ($8/$30/$100/$200), GitHub Copilot Pro/Pro+/Max ($10/$39/$100). The paid line is **how much**, not **what**.
> - **The $20 tier is the anchor** and **$200 is the "power user" ceiling** across the market; a $100 middle tier now exists almost everywhere.
> - **Agents are the new hook** — Claude Code and Cowork, ChatGPT's Codex and scheduled tasks, Cursor Cloud Agents, Copilot cloud agents. Users pay for work done while they're away.
> - **Credits must be legible.** GitHub states 1 AI credit = $0.01; Raycast lists credits per tier. Vague limits ("5x more usage") breed distrust.
> - For a solo dev, **don't build a chat app — embed one AI action where your app already has the context** (Raycast Quick AI, Notion AI over your pages, Dia chatting with tabs).
> - Ads have arrived in AI: ChatGPT Free and Go "may include ads"; paid tiers stay ad-free.

## Use this note when
- You are adding AI to a tool (summarise, generate, explain, automate) and need a pricing and UX reference.
- You are designing a chat panel, an agent that runs tasks, or inline code/text completion.
- You want to know what users already expect from AI apps in late 2026.
- **Read instead:** [[UX Patterns for AI Features]] for the UI rules; [[Keys, Cost Control and Abuse Prevention for Paid Apps]] for credit metering; [[Choosing Models and Providers]] to pick a model; [[AI Feature Ideas Users Love and Hate]] for feature ideas; [[Working with AI Coding Assistants]] for using these tools yourself.

**Block order:** What it is · Who uses it · Business model & price (2026-11) · Core loop · Hook features (with psychology) · Onboarding · UI look · Tech stack · What to steal · What to avoid. Marks: (v) verified on the vendor page on 2026-11-27, (gk) general knowledge, (3p) third-party, **unverified**. AI plans change monthly — re-check before quoting.

---

## Comparison table

| App | Category | Plans (USD/mo, 2026-11) | Unit of usage | Top hook | Main psychology | Ads |
|---|---|---|---|---|---|---|
| ChatGPT | General assistant | Free, Go $8, Plus $20, Pro $200 (v launch post; Pro tiers **unverified**) | Message/feature limits | Answers anything; memory; agents | Variable reward; reciprocity | Free and Go may include ads (v) |
| Claude | General assistant + coding agent | Free, Pro $20 ($17 yearly), Max $100, Ultra $200 (v) | Usage limits (5-hour + weekly) + API credits on Max/Ultra | Claude Code, Artifacts, Cowork | Competence amplification | None stated |
| Cursor | AI code editor | Free, Plus $8, Premium $30, Super $100, Ultra $200 (v) | Weekly model pool | Tab completion + agents | Flow; competence | — |
| GitHub Copilot | Coding assistant in IDEs | Free, Pro $10, Pro+ $39, Max $100 (v) | AI Credits (1 = $0.01) | Completions where you already code | Default effect | — |
| Perplexity | AI search | Pro ~$20, Max ~$200 (**unverified**) | Searches / model access | Cited answers; Comet browser | Trust via sources | — |

---

## ChatGPT (OpenAI)

**What it is.** The default general-purpose AI assistant: chat, voice, image generation, file analysis, memory, scheduled tasks, Codex coding agent and a desktop app branded **ChatGPT Work** on the pricing page (v).

**Who uses it.** Everyone — students, office workers, developers, small businesses. The largest consumer AI app (gk).

**Business model & price (2026-11).** OpenAI's Jan 2026 announcement lists **Go $8/month, Plus $20/month, Pro $200/month** (v, launch post; Go priced differently in some markets). The live pricing page (v, 2026-11-27) shows: **Go "may include ads"**; Free and Go get limited desktop access ("desktop only"); Plus gets desktop, web and mobile with expanded Codex; **Pro shows "From"** with a choice of usage tiers and **Dot, an always-on agent** (exact Pro tier prices **unverified**). Ads apply to Free and Go; Plus, Pro, Business and Enterprise stay ad-free (v/3p).

**Core loop.** *Trigger:* any question or task ("how do I…", "write me…") → *Action:* type or speak → *Reward:* a useful, sometimes surprising answer, streamed live → *Investment:* chat history, memory, custom GPTs, projects, scheduled tasks.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Streaming answers | You see work happening; wait feels shorter | Labour illusion; Doherty threshold |
| Memory across chats | It "knows you"; switching loses that | Endowment; switching cost |
| Voice mode | Natural, always available | Social presence |
| Scheduled tasks and agents (Codex, Dot) | Work done while away | Delegation; reciprocity |
| Image generation | Shareable wow moments | Social currency; variable reward |
| Cheap Go tier | Price-sensitive markets convert | Anchoring (vs $20) |

**Onboarding (gk).** Sign in → empty composer with suggestion chips → first answer in seconds. No setup; memory builds over time.

**UI look (gk).** Centred single-column chat, wide composer pinned to the bottom with attach/voice buttons, collapsible left sidebar of chats and projects. Mostly black-and-white with subtle greys; system sans. Minimal motion besides the streaming cursor and a "thinking" shimmer.

**Tech stack (gk).** Web app (React/Next.js); Electron-style desktop apps on macOS and Windows (Windows availability of every feature **unverified**).

**What to steal.** **Suggestion chips in the empty state** (teach what to ask). **Show progress during long tasks** (streaming, step lists). A **low-price tier for emerging markets**.

**What to avoid.** Opaque limits; ads in a productivity tool your users pay attention to (risky for a utility — inference).

---

## Claude (Anthropic)

**What it is.** A general assistant with strong writing and coding, **Artifacts** (live documents, code and apps beside the chat), Projects, memory, web search, **Claude Code** (agentic coding in the terminal/IDE/desktop), **Claude in Chrome**, Microsoft 365 integration and **Cowork** in the desktop app for multi-step tasks (v, pricing page and help centre).

**Who uses it.** Developers (Claude Code), writers, analysts, teams; desktop app on macOS and Windows (gk).

**Business model & price (2026-11, claude.com/pricing — v).**

| Plan | Monthly | Notes |
|---|---|---|
| Free | $0 | Chat on web, desktop and mobile; web search, memory, Artifacts; Claude Design, Slides and Docs |
| Pro | $20 ($17/mo billed $200 yearly) | More usage, **Claude Code**, Claude in Chrome, Microsoft 365, Projects, Opus access, task handoff and scheduling; "Fable" via usage credits |
| Max | $100 | 5× Pro usage, Fable up to half the weekly limit, **$100/month API credits**, priority at peak times |
| Ultra | $200 | **No 5-hour limit** for verified accounts, 10× Pro weekly usage, **$200/month API credits** |

Conflict: the help centre still describes **Max 5x $100 and Max 20x $200** (3p/help article) — the pricing page's Max/Ultra split is newer; check before quoting. Mobile prices may differ by app store. Cowork appears in the Team plan's feature list on the pricing page; whether individual plans include it is **unverified**.

**Core loop.** *Trigger:* a writing, analysis or coding task → *Action:* prompt, attach files, or hand a task to Claude Code/Cowork → *Reward:* a finished artifact (doc, app, diff) you can use immediately → *Investment:* Projects with knowledge, memory, skills, scheduled tasks, codebases Claude Code knows.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Artifacts** — output appears as a live doc/app beside chat | The result is a thing, not text | Endowed progress; IKEA effect (you iterate it) |
| **Claude Code** agentic coding | Real work done in your repo | Competence amplification; delegation |
| Projects + memory | Context accumulates | Switching cost |
| Cowork / task handoff and scheduling | Work continues without you | Reciprocity; relief |
| API credits bundled in Max/Ultra | Builders get double value | Perceived value (bundling) |

**Onboarding (gk).** Sign in → greeting with suggestion chips → first chat. Claude Code: install, sign in from the terminal, run in a project folder.

**UI look (gk — unverified hexes).** Warm off-white/cream background, terracotta/coral accent (commonly cited around `#D97757`), serif type for responses and sans for UI, a sparkle-burst mark; left sidebar for chats and projects; artifacts open in a right-hand pane.

**Tech stack (gk).** Web app wrapped for desktop (Electron); Claude Code is a TypeScript/Node CLI; MCP (Model Context Protocol) for tool integrations — see [[MCP for App Developers]].

**What to steal.** **Output as an object** (artifact, preset, file) beside the conversation, not buried in it. **Bundle API credits for builders** if your users are developers. **MCP support** lets other AI apps drive your tool.

**What to avoid.** Two places (help centre vs pricing page) describing tiers differently — keep one source of truth for plans.

---

## Cursor

**What it is.** An AI-first code editor (a VS Code fork — gk) with Tab completion, chat, agents, Cloud Agents, Automations and **Bugbot** code review (v).

**Who uses it.** Professional developers and "vibe coders"; teams standardising on an AI editor.

**Business model & price (2026-11, cursor.com help "Pricing and plans" — v).**

| Plan | Monthly | Annual | Usage |
|---|---|---|---|
| Free | $0 | — | Limited |
| Plus | $8 | $80 | Base weekly pool |
| Premium | $30 | $300 | 4× Plus |
| Super | $100 | $1,000 | 15× Plus |
| Ultra | $200 | $2,000 | 50× Plus |
| Teams | $30 / $100 / $200 per seat | — | Matches tier |

Every paid plan has a **weekly pool** for Cursor models (Grok 4.7/4.6/4.5 and Composer 2.5) **shared across Cursor and Grok**; Plus runs them at fixed settings and **excludes Auto, Cloud Agents, Automations, Bugbot and third-party models**; Premium+ adds them, with third-party models billed at API list price from prepaid credit. "Cost mode" (the former Auto) draws from the weekly pool. An **X Subscription** bundles Grok, Cursor and X (v). **Legacy plans** (Hobby, Pro $20, Pro+ $60, Ultra $200, Teams $40/$120) are closed to new customers but kept by existing subscribers (v). A third-party Oct 2026 guide says the change followed an acquisition by SpaceX/xAI (**unverified** — the official page mentions X and Grok but not SpaceX).

**Core loop.** *Trigger:* writing code → *Action:* press Tab, or describe a change to the agent → *Reward:* code appears that fits your codebase → *Investment:* rules files, indexed codebase, agent history, muscle memory for Tab.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Tab completion that predicts the next edit | Constant tiny rewards keep you in flow | Variable reward; flow |
| Agent mode / Cloud Agents | Multi-file changes while you watch or leave | Delegation; competence |
| Bugbot PR review | Catches errors before merge | Loss aversion |
| Familiar VS Code base | Zero switching cost from VS Code | Default effect; familiarity |
| Usage pools by tier | Heavy users self-select upward | Price discrimination |

**Onboarding (gk).** Import VS Code settings and extensions in one click → open a folder → codebase indexed → first Tab suggestion within seconds.

**UI look (gk).** VS Code layout with a chat/agent side panel; dark default; inline diffs in green/red with Accept/Reject chips; keyboard shortcuts (Ctrl+K inline edit, Ctrl+L chat).

**Tech stack (gk).** Electron (VS Code fork), TypeScript; own models (Composer) plus partner models.

**What to steal.** **Import from the incumbent in one click** (settings, keybindings, extensions) — the cheapest way to remove switching cost. **Inline accept/reject** for any AI change.

**What to avoid.** Repeated plan overhauls; each one generated "what am I paying for?" posts (3p). Grandfather existing users, as Cursor did with legacy plans.

---

## GitHub Copilot

**What it is.** AI coding assistant inside VS Code, Visual Studio, JetBrains, GitHub.com and the CLI: completions, next-edit suggestions, chat, cloud agents, code review and third-party agents (Claude Code, Codex) (v).

**Who uses it.** Developers everywhere, especially in companies already on GitHub; students (free via education — gk).

**Business model & price (2026-11, github.com/features/copilot/plans — v).**

| Plan | Price | Monthly AI Credits | Highlights |
|---|---|---|---|
| Free | $0 | Limited | 2,000 completions/month; Haiku 4.5 and GPT-5 mini |
| Pro | $10/user | $15 ($10 base + $5 flex) | Unlimited completions and next-edit suggestions, cloud agents, code review, model choice |
| Pro+ | $39/user | $70 ($39 + $31 flex) | Premium models incl. Opus, audit logs, "4x+" Pro usage |
| Max | $100/user | $200 ($100 + $100 flex) | Priority access, "2.9x+" Pro+ usage |

**1 AI credit = $0.01** (v). Completions and next-edit suggestions don't use credits on paid plans (v). The page is inconsistent on whether Pro includes third-party agent delegation.

**Core loop.** *Trigger:* coding in your usual IDE → *Action:* accept a suggestion or ask chat → *Reward:* less typing, fewer lookups → *Investment:* repo context, custom instructions, agent tasks on GitHub.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Lives in the IDE you already use | No new app to learn | Default effect |
| Credits priced in cents | Users can reason about cost | Transparency → trust |
| Free tier with 2,000 completions | Habit forms before payment | Endowed progress |
| Cloud agents assigned from issues | Work starts from where tasks live | Reduced effort |

**UI look (gk).** Grey "ghost text" inline suggestions; chat panel in the IDE sidebar; GitHub's Primer design system on the web.

**What to steal.** **Price AI usage in a unit users understand** (cents, or "N summaries"). **Unlimited cheap actions, metered expensive ones** (completions free on paid; agents metered).

**What to avoid.** Contradictions between plan cards and comparison tables.

---

## Perplexity

**What it is.** AI search with cited sources, Spaces, and the **Comet** AI browser (Comet mentioned on the Pro page — v; details gk).

**Who uses it.** Researchers, students, people replacing web search.

**Business model & price (2026-11).** Free; Pro about $20/month and Max about $200/month (gk — the fetched page showed no prices, **unverified**).

**Core loop.** *Trigger:* a question you'd Google → *Action:* ask → *Reward:* an answer with numbered sources → *Investment:* threads, Spaces, browser history in Comet.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Inline numbered citations (gk) | You can check it | Authority; trust |
| Follow-up suggestions (gk) | One more question | Curiosity gap (Zeigarnik) |
| Comet browser (gk) | AI where browsing happens | Default effect |

**UI look (gk).** Search-box-first home; answer with source cards on top; teal/dark palette.

**What to steal.** **Cite where an answer came from** — in a utility, show *why* a recommendation was made ("Profile switched because Valorant started").

**What to avoid.** Answers that cite sources but misread them — users stop trusting the whole product.

---

## AI features inside non-AI apps (cross-reference)

| App | AI feature | Why it works | Note |
|---|---|---|---|
| Raycast | Quick AI on a hotkey, AI Extensions using your tools, credits by tier | AI is one keystroke from anything | [[Productivity and Launcher Teardowns]] |
| Notion | AI over your pages; Agents | Context already there | [[Productivity and Launcher Teardowns]] |
| Linear | Linear Agent as home ("Ask Linear…") | AI as the front door | [[Productivity and Launcher Teardowns]] |
| Dia | Chat with tabs, Skills, Memory | Uses context you already have | [[Productivity and Launcher Teardowns]] |
| Superhuman | Auto Labels, Auto Drafts, Daily Briefs | Removes chores | [[Productivity and Launcher Teardowns]] |
| Todoist | "Ramble" voice capture | Faster capture | [[Productivity and Launcher Teardowns]] |
| Arc Search | Browse for Me, Pinch to Summarize | Delightful waiting | [[Consumer and Cool App Teardowns]] |
| Descript / Opus Clip | Text-based editing, AI clipping | Removes editing chores | [[Creator and Streaming Tool Teardowns]] |

## Other 2025–2026 AI products worth knowing (new, gk unless marked)

| Product | What it does | Hook | Lesson for a solo dev |
|---|---|---|---|
| **ChatGPT Atlas** (OpenAI, launched Oct 2025 on macOS — gk) | Browser with ChatGPT in a sidebar, memory of browsing and an agent mode that clicks through sites | "Ask about this page" without copy-paste | Context beats a blank chat box; agent actions need visible step lists and a stop button |
| **Perplexity Comet** (made free to all in Oct 2025 — gk) | AI browser with an assistant that can act across tabs | Research and errands in one place | Free distribution of a once-paid product to win share — a race solo devs shouldn't join |
| **NotebookLM** (Google) | Upload sources; get grounded answers, mind maps and **Audio Overviews** (two AI hosts discuss your documents) | Turns your files into a podcast | A new *output format* can be the viral hook, not a better answer |
| **Gemini in Chrome / Gemini Live** (gk) | Assistant built into the browser and phone, with camera/screen sharing | Ambient, always one gesture away | Platform owners will bundle general assistants — compete on niche context |
| **Microsoft Copilot on Windows** (gk) | "Hey Copilot" voice, Copilot Vision over the screen, Click to Do actions on Copilot+ PCs | OS-level presence | Expect Windows to ship generic "explain my screen" features; your AI must know your app's domain |
| **Claude Code** / **Codex CLI** / **Gemini CLI** (gk) | Terminal coding agents working on the user's real repo | Work done while you're away | MCP servers and CLIs let agents drive *your* app — see [[MCP for App Developers]] |

**Pattern across them:** the 2025–2026 hooks are **context** (your tabs, files, screen), **action** (agents that click and edit) and **new output formats** (audio overviews, artifacts). Plain Q&A is a commodity.

## What to copy for your own apps

| Idea | How | Effort |
|---|---|---|
| One AI action where context lives | e.g. "Explain this setting", "Suggest a profile for this game" | S–M |
| Credits in a plain unit | "50 AI actions/month on Free, 1,000 on Pro" | S |
| Bring-your-own-key option | Power users paste their own key; you pay nothing | S (see [[Keys, Cost Control and Abuse Prevention for Paid Apps]]) |
| Streaming + step list for long tasks | Show what the AI is doing | S |
| Accept/reject chips for AI changes | Never apply silently | S |
| Local model for private features | On-device for a security tool | M–L (see [[Local and On-Device Models on Windows]]) |
| MCP server for your app | Let Claude/ChatGPT/Cursor drive your tool | M (see [[MCP for App Developers]]) |

## What great looks like for an AI feature (quality bar, new 2026-12-01)

The AI apps above set user expectations. Any AI feature in any product is now judged against them, so check these before shipping.

| # | Check | Pass looks like | Seen in (gk) |
|---|---|---|---|
| 1 | First token fast | visible output or a step list within ~1 s; shimmer placeholder until then | ChatGPT, Claude streaming |
| 2 | Stop always works | Send turns into Stop; Esc stops; partial output kept | all major chat apps |
| 3 | Changes are proposals | diffs or previews with Accept / Reject; nothing applied silently | Cursor, Copilot edits |
| 4 | Sources shown when facts matter | inline citations that open the source | Perplexity, NotebookLM |
| 5 | Limits in plain units | "37 of 50 AI actions left this month · resets 1 Jan"; warning at 80% | Cursor, Copilot credits |
| 6 | Context is visible | chips showing what the AI can see (this file, this page, 3 notes) with remove buttons | Claude, Cursor |
| 7 | Memory is controllable | a page listing remembered facts with delete; off switch | ChatGPT memory |
| 8 | Failure is graceful | "The AI service is busy. Your text is saved — try again." with Retry | — |
| 9 | Works without AI | the product's core still works when AI is off or unavailable | good AI-inside apps |
| 10 | Abuse and cost controls | per-user rate limits, max tokens, server-side keys only | [[Keys, Cost Control and Abuse Prevention for Paid Apps]] |

## AI features in other product types (new)

| Product | Good AI feature | Polish details | Watch-outs |
|---|---|---|---|
| **Discord bot** | `/ask` or `/summarise` for a thread; image generation queued like Midjourney's bot | `deferReply` then edit with progress ("Thinking… 2/3"); result with Regenerate / Keep buttons; per-user daily quota shown in the reply footer | content filters on output; never let the model ping roles (`allowedMentions: { parse: [] }`); cost per server |
| **Roblox game** | NPC dialogue or hint system generated from game state | short replies (1–2 lines), typed-out text effect, voice-free | all player-visible text must pass Roblox's text filtering rules; calls go server → your backend via HttpService with rate limits; never send personal info (check current Roblox policy — unverified) |
| **Mobile consumer app** | "Explain my week" summary of the user's own data | streamed card on the stats screen; tap to see the numbers it used | on-device or minimal data; no health/finance advice beyond facts |
| **Security tool** | explain a security issue in plain words | local model or no secrets sent; label "Explanation only — no data leaves this device" | never send vault contents to a cloud model |
| **Productivity web app** | rewrite/expand selected text; generate a first draft from a template | inline diff with Accept/Reject; undo restores | quota shown before use, not after failure |
| **Indie game** | procedural flavour text, playtest log summaries for the developer | developer-side tooling first; ship generated text after review | licensing of model outputs and store disclosure rules (check Steam's AI disclosure policy) |

## Build recipe: streaming responses with Stop (web)

Not run — check before use. Works with any backend that streams text (server-sent chunks); keep API keys on the server.

```js
let controller = null;

export async function ask(prompt, { onToken, onDone, onError }) {
  controller?.abort();
  controller = new AbortController();
  try {
    const res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
      signal: controller.signal,
    });
    if (res.status === 429) throw new Error('limit');            // show the quota message, not a crash
    if (!res.ok || !res.body) throw new Error(`http ${res.status}`);
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      onToken(value);                                             // append to the visible answer
    }
    onDone();
  } catch (e) {
    if (e.name === 'AbortError') return onDone({ stopped: true }); // keep partial text
    onError(e.message === 'limit'
      ? "You've used today's AI actions. They reset at midnight UTC."
      : 'The AI service is busy. Your text is saved — try again.');
  } finally {
    controller = null;
  }
}

export const stop = () => controller?.abort();                    // bind to the Stop button and Esc
```

## Build recipe: an AI command in a Discord bot (discord.js v14)

Not run — check before use. `generate()` is your server-side call to whichever model provider you use.

```js
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

export async function handleSummarise(interaction, { quota, generate }) {
  await interaction.deferReply();                                   // AI takes longer than 3 s
  const left = await quota.take(interaction.user.id);               // returns remaining or -1
  if (left < 0) return interaction.editReply('Daily limit reached. It resets <t:' + quota.resetUnix() + ':R>.');

  const messages = await interaction.channel.messages.fetch({ limit: 50 });
  const text = [...messages.values()].reverse().map(m => `${m.author.username}: ${m.content}`).join('\n');

  await interaction.editReply('Summarising the last 50 messages…');
  const summary = await generate({ task: 'summarise', text, maxTokens: 400 });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ai:regen').setLabel('Regenerate').setStyle(ButtonStyle.Secondary),
  );
  return interaction.editReply({
    content: `${summary.slice(0, 1900)}\n-# ${left} summaries left today`,  // small footer text
    components: [row],
    allowedMentions: { parse: [] },                                  // the model must never ping anyone
  });
}
```

Reading channel history needs the Message Content intent and the right permissions — see [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Discord Bot Architecture and Scaling]].

## Common AI mistakes when adding AI to a product

| Mistake | Fix |
|---|---|
| API key in the client (web, mobile, Roblox client, bot repo) | keys on the server only; rotate any key that was ever committed |
| No per-user limit | daily quota + max tokens + rate limit per user and per server |
| Applying AI output directly | preview + Accept/Reject; undo |
| Spinner for 20 s | stream, or show steps with elapsed time |
| AI as the whole product with no fallback | the core works without AI |
| Letting model output mention or link anything | strip mentions, sanitise markdown/HTML, filter text where the platform requires it |
| Claiming accuracy you can't prove | label outputs, cite sources, let users report bad answers |

## Worked example

### Steal-and-adapt: applying 3 hooks from this note to a recipe web app and a file encryptor

**Hook 1 — Raycast Quick AI / "one AI action where context lives" → "Plan my week from my recipes" (recipe web app / SaaS).**
- Entry: the weekly planner page, a secondary button `Suggest a plan` above the empty week (never a chat box).
- Context sent (shown to the user before sending, in a collapsible "What gets sent" line): recipe titles, tags and cook times from the user's own library, the household size and any "avoid" tags. **No names, emails or notes fields.**
- Result: a preview card with seven slots (e.g. "Mon — Lentil soup (25 min) · uses the spinach from Sunday") and the *reason* in one sentence; buttons `Add to week` / `Discard`. Adding is one undoable change (Undo toast for 8 s).
- Cost control: **20 plans/month on Pro**, unlimited with BYOK (key stored encrypted server-side, never shown again). Free tier gets a built-in rule-based plan instead — no API call. Meter in Settings → Plan: "AI plans: 7 of 20 · resets 1 Dec".
- Fallback: a rule-based planner (rotate tags, respect cook-time limits), so the feature works offline and the AI only adds the "why".

**Hook 2 — GitHub Copilot's "1 credit = $0.01" legibility → plain-unit meter.**
- Any AI usage display shows the unit, the count and the reset date: "7 of 20 plans used · resets 1 Dec 2026". The bar turns amber at 80% and red at 100%; at 100% the button text changes to "Monthly plans used — add your own key" (link to BYOK setup), never a surprise charge.

**Hook 3 — Local model for private features → file encryptor "Explain this warning" without the cloud.**
- File-encryptor rule: **no file names, contents or keys ever go to a cloud model.** The only AI feature is an offline explainer for warnings ("Why is a short passphrase risky?", "What does 'header damaged' mean?") using fixed, reviewed text — or an optional on-device small model via ONNX Runtime/Windows ML for phrasing, with no network access. See [[Local and On-Device Models on Windows]].
- Settings → Privacy shows: "AI features: Off by default. Nothing about your files is ever sent anywhere." This *absence* is the marketing hook against AI-everywhere competitors.

## Pitfalls
- **AI as the product when it should be a feature** — a solo dev can't out-chat ChatGPT; win on context.
- **Unmetered AI on a fixed price** → one heavy user costs more than they pay. Meter or cap.
- **Vague limits** ("5x more") → support tickets and distrust. Publish the unit.
- **Silent AI edits** → users lose trust after one bad change. Always preview.
- **Sending private data to a cloud model in a security tool** → brand damage. Run locally or ask explicitly ([[Privacy, Safety and Prompt Injection Defences]]).
- **Plan churn** → angry existing users. Grandfather (Cursor legacy plans).
- **Prompt injection** from web pages or files your AI reads — treat all content as data.

## FAQ

**Should I build my own AI chat app?** No — the general assistants are cheap, bundled into browsers and OSes, and improving monthly. Add one AI action where your app already has unique context.

**What should I charge for an AI feature?** Include a small monthly allowance in Pro, show it in a plain unit, and offer BYOK for heavy users. See [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

**Which model provider should a solo dev use?** Pick on price per task, latency and data terms for your use case; keep a provider abstraction so you can switch. See [[Choosing Models and Providers]].

**How do I make AI output trustworthy?** Preview with Accept/Reject, show the reason or sources, and never apply silently. Perplexity's citations and Cursor's diffs are the models.

**Is it safe to use AI in a security tool (password manager, 2FA app, file encryptor)?** Only with zero secret data leaving the device. Prefer fixed explanatory text or an on-device model, and make it opt-in.

**Should my app expose an MCP server?** If users already drive their work through Claude, ChatGPT or Cursor, an MCP server makes your app scriptable by those agents — useful for productivity tools, risky for security tools unless read-only and local. See [[MCP for App Developers]].

**How do I avoid surprise AI bills?** Hard caps per user per month, server-side metering, rate limits and a kill switch. Never sell "unlimited" at a flat price.

**What did 2025–2026 change for AI UX?** Agents that act (with step lists and stop buttons), AI inside browsers, and usage pools with $20/$100/$200 tiers became the norm.

**How do I add AI to a Discord bot without runaway costs?** Defer the reply, enforce a per-user daily quota and max tokens, show the remaining quota in the reply, and block mentions in model output (recipe above).

**Can a Roblox game use an AI model?** Only through your own backend called from the server with HttpService, with rate limits, and with every player-visible line passed through Roblox's text filtering. Check current Roblox policy before shipping.

## Unverified / changes fast
- Roblox text-filtering requirements for AI output and Steam's AI-content disclosure rules are general knowledge as of 2026-12-01 — check the current platform policies.
- Recipe code in the new sections was not run.
- ChatGPT Pro tier prices (page shows "From"); Windows availability of every desktop feature.
- Claude Max vs help-centre "Max 20x" wording; Cowork availability on individual plans; meaning of "Fable" on the pricing page.
- Cursor ownership change (SpaceX/xAI) is third-party only.
- Perplexity prices and Comet details.
- UI hexes and stacks marked (gk).
- All AI prices: re-check monthly.
- The "Other 2025–2026 AI products" table (Atlas, Comet, NotebookLM, Gemini, Copilot on Windows, CLI agents) is general knowledge, not re-fetched on 2026-11-28.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — open-source AI clients, editors and agents to study.
- [[Architecture Case Studies - Web, Backend and SaaS]] — metering, rate limiting and SaaS backends behind usage pools.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — token buckets and quota resets for AI credits.
- Claude pricing: https://claude.com/pricing · ChatGPT pricing: https://chatgpt.com/pricing
- GitHub Copilot plans: https://github.com/features/copilot/plans
- Model Context Protocol: https://modelcontextprotocol.io/
- NotebookLM: https://notebooklm.google/

## Sources
- https://openai.com/index/introducing-chatgpt-go — Go $8, Plus $20, Pro $200 (v)
- https://chatgpt.com/pricing — tiers, ads on Go, ChatGPT Work, Dot (checked 2026-11-27)
- https://www.macrumors.com/2026/01/16/chatgpt-go-now-available-worldwide/ — Go worldwide, ads (3p)
- https://claude.com/pricing — Free/Pro/Max/Ultra, features (checked 2026-11-27)
- https://support.claude.com/en/articles/11049744-how-much-does-the-max-plan-cost — Max 5x/20x wording (2026-11)
- https://support.claude.com/en/articles/11049741-choosing-a-claude-plan — plan guide, Cowork mention (2026-11)
- https://cursor.com/help/account-and-billing/pricing — plans, pools, legacy plans, X Subscription (checked 2026-11-27)
- https://codersera.com/blog/cursor-pricing-plans-spacex-grok-2026/amp/ — SpaceX claim (3p, unverified)
- https://github.com/features/copilot/plans — plans, AI Credits (checked 2026-11-27)
- https://www.perplexity.ai/pro — Pro page mentions Comet (2026-11-27; no prices returned)

## Related
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Sleek SaaS and Web App UI References]] · [[Delight and Polish Details]]
- [[App Teardowns MOC]]
- [[UX Patterns for AI Features]] · [[AI Feature Ideas Users Love and Hate]] · [[AI-Powered Apps MOC]]
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[Choosing Models and Providers]] · [[MCP for App Developers]]
- [[Local and On-Device Models on Windows]] · [[Privacy, Safety and Prompt Injection Defences]]
- [[Working with AI Coding Assistants]] · [[AI Coding Assistant Workflow]]
- [[Productivity and Launcher Teardowns]] · [[Feature Ideas Bank]]
