---
created: 2026-11-27
updated: 2026-12-01
tags: [software, ai, product]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "Which AI features earn their place in Windows utilities, gaming tools, security apps, bots and productivity apps (with model tier and cost per use), which ones drive uninstalls, 2026 attitude data, a scoring rubric and a step-by-step way to pick and validate the first AI feature."
use-when: ["deciding whether and where to add AI to an app", "picking the first AI feature for a utility", "avoiding AI patterns that cost reviews", "planning AI for a security app, gaming tool or bot", "pitching AI features in a Pro tier"]
stack: [product, claude-api]
level: beginner
verified: 2026-11-28
---

# AI Feature Ideas Users Love and Hate

> [!summary] TL;DR
> - People like AI they **go to** for a specific job, with output they can check in seconds; they dislike AI that **comes to them** uninvited.
> - ~Half of users want to customise or limit AI, ~a third don't want it on their devices at all: always ship an **off switch** and a **non-AI path**.
> - Best first features: natural-language settings search, explain-this-error, summarise/extract, rewrite with undo, screenshot-to-answer, tagging.
> - Apps that hold secrets (authenticators, encryptors, password managers): AI touches **metadata only** in the cloud; anything near secrets stays local or doesn't exist.
> - AI helps you sell but doesn't retain users by itself; tie it to the app's core loop and measure undo rates.

## Use this note when
- You're deciding what AI feature (if any) to add, or reviewing one that's getting bad reviews.
- Read instead: [[AI Features for Gaming Utilities]] for game-tool specifics, [[UX Patterns for AI Features]] for how to present them, [[Feature Ideas Bank]] and [[App Idea Evaluator]] for non-AI product ideas.

## What the 2026 data says about attitudes

- **Shift Browser's 2026 AI Consumer Insights Survey** (about 1,400 respondents): 51% want AI features they can customise or limit, 48% name privacy as their top worry, 44% fear autonomous actions they did not approve, 26% struggle to switch AI features off, and only 16% fully trust AI answers.
- **Circana (reported by PC Gamer):** roughly a third of consumers do not want AI on their devices at all, mainly because they do not see a need, not because they misunderstand it.
- **PYMNTS (2026):** consumers want AI help for some tasks and control for others; the hand-off point matters more than the technology.
- **RevenueCat (see [[Building with AI]]):** AI apps earn more per payer in year one but retain worse. AI helps you sell; it does not keep users on its own.

The pattern: people like AI they **go to** for a job, and dislike AI that **comes to them** uninvited.

## The love list: features that pay their way

A good AI feature removes a chore the user already does, works on their own data, and is easy to check.

| Feature | Fits which apps | Why users like it | Model tier | Rough cost per use |
|---|---|---|---|---|
| **Natural-language settings search**: "mute notifications during calls", "start with Windows" | Gaming utilities, any settings-heavy app | Finds buried options; output is a click target, easy to verify | Haiku 5.5 + [[Structured Outputs and Tool Use\|structured output]] | ~$0.0002 |
| **Explain this error / log** with a "copy fix" button | Desktop tools, dev utilities | Turns a scary stack trace into a next step | Sonnet 5.5 or Opus 5.5 at low effort | $0.005–0.02 |
| **Summarise and extract** (meeting notes to action items, receipts to rows) | Productivity | Saves typing; result is structured and editable | Haiku 5.5 for extraction, Opus 5.5 for long docs | $0.0005–0.05 |
| **Rewrite in place** with diff and undo | Notes, email, docs | User stays in control; one keystroke to revert | Sonnet 5.5 | ~$0.005 |
| **Screenshot to answer** ("what is this setting?", "why is my FPS low in this overlay?") | Gaming utilities, support | No typing; vision does the context gathering | Opus 5.5 vision ([[Voice and Vision Features]]) | ~$0.01–0.02 |
| **Smart categorisation / tagging** of files, clips, bookmarks, recipes | File tools, clipboard managers, browser extensions, recipe apps | Silent, reversible, saves organising time | Haiku 5.5 (batched), or a local model ([[Local and On-Device Models on Windows]]) | <$0.0002 |
| **Ask your own data** (search notes or docs by meaning, with citations) | Productivity | Better than keyword search, sources shown | RAG ([[RAG - Embeddings, Chunking and Vector Stores]]) | $0.005–0.03 |
| **Per-game settings suggestions** from detected hardware and game | Gaming utilities | Tailored, explains why, one-click apply and revert | Sonnet 5.5 with tools | ~$0.01 |
| **Automation from a sentence** ("every Friday, zip my screenshots folder") compiled into a rule the user reviews | Productivity | The AI writes a rule; deterministic code runs it | Opus 5.5 + strict tool schema | ~$0.01 |
| **Voice dictation** into any field | Accessibility, productivity | Faster input; local option keeps it private | Whisper.net locally | $0 |
| **"Works with Claude"** MCP server | Any utility with power users | Their AI assistant can drive your app | None on your bill ([[Building an MCP Server for Your App]]) | $0 |
| **Changelog / patch-note summaries** | Launchers, game tools, dev tools | Short "what changed for me" | Haiku 5.5 via Batch | <$0.001 |

Costs are list-price arithmetic for typical inputs ([[Choosing Models and Providers]]), not measurements.

### Security-app specific (authenticators, encryptors, password managers)

Treat AI as a dangerous neighbour to secrets ([[Privacy, Safety and Prompt Injection Defences]]):
- Good: explaining a breach report, a health summary over **metadata only** (counts, ages, backup or reuse flags), import-format detection from column headers, phishing-domain lookalike warnings.
- Never: sending stored secrets, keys, TOTP seeds, decrypted contents or full URLs with tokens to any cloud model. If you want semantic features over secret data, run them locally or not at all.

### Gaming-utility specific

- Good: "why is my game stuttering?" with a screenshot of the overlay plus system specs; a natural-language settings builder; patch-note summaries; mod-conflict explainers.
- Careful: anything that reads game memory or injects is an anti-cheat risk (see [[Anti-Cheat Compatibility Checklist]]); AI does not change that. Full list in [[AI Features for Gaming Utilities]].

### Productivity / launcher specific
- Good: command palette that understands intent ("open last week's invoice"), clipboard history search by meaning, "turn this into a checklist".
- Careful: anything that reads every window or keystroke; keep it user-triggered ([[Raycast and PowerToys Command Palette Extensions]]).

## The hate list: features that cost you reviews

| Anti-pattern | Why it backfires | Do instead |
|---|---|---|
| **AI popping up uninvited** (sparkle buttons everywhere, auto-open chat panes) | Feels like an ad; breaks flow | One entry point, keyboard shortcut, a global off switch |
| **A generic chatbot** as "the AI feature" | Users don't know what to ask; answers are unchecked | Task-shaped buttons with a clear output |
| **Silent autonomous actions** (deletes, sends, changes settings) | The 44% autonomy fear above is real | Preview, confirm, undo; see [[UX Patterns for AI Features]] |
| **Sending private data without saying so** | Breaks trust and store policy | Show what leaves the device; local mode; see [[Privacy, Safety and Prompt Injection Defences]] |
| **AI that is confidently wrong with no source** | One bad answer poisons the feature | Citations, "I'm not sure" states, evals ([[Evaluating AI Features - Evals and Golden Sets]]) |
| **Paywalling basic features behind "AI credits"** with surprise limits | Feels like a meter running | Clear quotas shown in the UI; see [[Keys, Cost Control and Abuse Prevention for Paid Apps]] |
| **Slow spinners** for 20 seconds | Feels broken | Stream tokens, show progress, use a smaller model or lower effort |
| **AI-generated filler** (marketing copy, padded summaries) | Users skim and resent it | Short output, bullet structure, length limits in the prompt |
| **No way to turn it off** | 26% already struggle with this | A visible setting, respected everywhere |
| **"AI" in the name of a simple utility** | Signals bloat to the third who don't want AI | Lead with the job; AI is how, not what ([[Marketing a PC Utility]]) |

## Scoring rubric for a candidate feature

| Question | 0 | 1 | 2 |
|---|---|---|---|
| Is the job already done manually and often? | Rarely | Sometimes | Daily/weekly |
| Can the user check the output in seconds? | No | With effort | Yes (click target, diff, list) |
| Is the input already in the app? | User must gather it | Partly | Yes |
| Can it fail safely (non-AI path, undo)? | No | Partly | Yes |
| Cost per use vs price | Unclear | Fits Pro only | Fits Free |
| Privacy risk | Secrets nearby | Personal data | Low |

Build features scoring 9+; prototype 6–8; skip below 6.

## How to pick your first AI feature

1. List the 3 most repeated manual steps in your app (from support tickets or [[Analytics and Metrics for a Paid Desktop App]]).
2. Keep only steps where the output is **checkable in seconds** (a setting, a list, a diff).
3. Prefer features where the input is **already in the app** (logs, settings, the user's own text).
4. Prototype with Opus 5.5, measure cost per use ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]), then try Haiku 5.5 or a lower effort.
5. Write 30 golden test cases before you ship ([[Evaluating AI Features - Evals and Golden Sets]]).
6. Decide the Free vs Pro line early ([[Free vs Pro Feature Splits]]): a small free quota sells the Pro tier better than a hard wall.
7. Ship behind a setting to beta users; watch Accept vs Undo rates for two weeks ([[Beta Testing and Manual QA]]).

## Metrics that tell you a feature is loved, not tolerated

Clicks on an AI button prove curiosity, not value. Track these per feature, per week, with no prompt or output text in the event (counts only):

| Metric | How to compute | Healthy | Warning sign |
|---|---|---|---|
| **Accept rate** | accepted results ÷ results shown | > 60% for settings search, > 40% for rewrite | < 30%: output is wrong or unhelpful |
| **Undo-within-60s rate** | undos ÷ accepts | < 10% | > 20%: users trusted it, then regretted it |
| **Repeat use** | users who used it in 2+ separate weeks ÷ users who tried it | > 35% | < 15%: novelty only |
| **Time saved** | median manual-flow time − median AI-flow time | Positive and > 5 s | Negative: the AI path is slower than clicking |
| **Off-switch rate** | users who turned AI off ÷ users who saw it | < 10% | > 25%: it feels intrusive |
| **Cost per accepted result** | API spend ÷ accepts | Well under 1% of monthly Pro price | Rising week on week |

Set the thresholds before the beta so you can't move the goalposts afterwards. The numbers above are starting guesses, not industry benchmarks; replace them with your own baseline after two weeks.

## Worked example

**Goal:** add natural-language settings search to an example Windows audio-switcher tray tool ("turn Spotify down to 30% but keep games at full volume"). It scores high on the rubric: the job is done often (2), the output is a settings change the user can see instantly (2), the input is already in the app (2), it can fail safely because the existing settings page stays (2), Haiku-tier cost fits Free (2), and no secrets are nearby (2) = **12**.

**Step 1 — define the output as a closed set.** The model never writes free text into the app. It picks from a list you generate from your real settings model:

```json
{ "actions": [ { "setting": "app_volume", "scope": "per_app", "app": "Spotify.exe", "value": 30 } ],
  "explanation": "Sets Spotify to 30% volume; other apps keep their current levels." }
```

**Step 2 — call the model with structured output.** Not run — check before use.

```csharp
using System.Text.Json;
using Anthropic;
using Anthropic.Models.Messages;

AnthropicClient client = new(); // reads ANTHROPIC_API_KEY from the environment (server side only)

string settingsCatalog = File.ReadAllText("settings-catalog.json"); // names, ranges, scopes; stable -> cacheable

var response = await client.Messages.Create(new MessageCreateParams
{
    Model = "claude-haiku-5-5",
    MaxTokens = 512,
    System = new List<TextBlockParam> {
        new() {
            Text = "You map a user's request to settings from this catalog. Only use settings, scopes and ranges in it. " +
                   "If nothing fits, return an empty actions list and say why in explanation.\n" + settingsCatalog,
            CacheControl = new CacheControlEphemeral(),
        },
    },
    OutputConfig = new OutputConfig {
        Format = new JsonOutputFormat {
            Schema = new Dictionary<string, JsonElement> {
                ["type"] = JsonSerializer.SerializeToElement("object"),
                ["properties"] = JsonSerializer.SerializeToElement(new {
                    actions = new { type = "array", items = new {
                        type = "object",
                        properties = new {
                            setting = new { type = "string" }, scope = new { type = "string", @enum = new[] { "global", "per_app" } },
                            app = new { type = "string" }, value = new { type = "integer" } },
                        required = new[] { "setting", "scope", "value" }, additionalProperties = false } },
                    explanation = new { type = "string" } }),
                ["required"] = JsonSerializer.SerializeToElement(new[] { "actions", "explanation" }),
                ["additionalProperties"] = JsonSerializer.SerializeToElement(false),
            },
        },
    },
    Messages = [new UserMessageParam { Content = userQuery }],
});
```

**Step 3 — validate in code, then preview.** Reject any setting not in the catalog and clamp values to their range even though the schema "guarantees" shape — the schema checks types, not meaning. Show a preview card ("Spotify volume 30% — Apply / Cancel") and keep a one-click revert in the tray menu for 10 minutes.

**Step 4 — cost check.** A 1,400-token cached catalog plus a 30-token query and ~100 output tokens on Haiku 5.5 ($0.10 / $0.50 per million) is about **$0.0002 per search** before caching discounts. At 20 searches per user per month that is $0.004 per user — safe to leave in the Free tier with a soft cap of 50 per day.

**Step 5 — golden set.** Write 40 real phrasings from support emails and Discord ("why is Discord so quiet", "mute Chrome when I'm in a game", "make it like it was yesterday"), each with the expected action list. Include 8 that should return **no** action (e.g. "make my headset louder than 100%") so you catch the model inventing settings ([[Evaluating AI Features - Evals and Golden Sets]]).

**Step 6 — ship behind a flag** with the metrics above. If accept rate is under 40% after two weeks, read the failed cases (with consent) before changing the model — it is usually the catalog descriptions, not the model tier.

The same pattern works for a Discord bot's config command ("delete invite links everywhere except #promo"), an authenticator's "find setting" box (catalog of settings only, never secrets) and for a Roblox game's admin panel, where the server validates every action exactly like a remote call ([[AI Inside Roblox Games]]).

## Love and hate by project type

The desktop lists above generalise. These are the features that tend to earn their place, and the ones that tend to backfire, in other kinds of projects. Model tiers assume the 2026-11 Claude line-up ([[Choosing Models and Providers]]).

| Project type | Usually loved | Usually hated | Watch-outs |
|---|---|---|---|
| **Roblox experience** | NPCs that react to what the player did (quest hints, shopkeeper banter), a "what do I do next?" helper, build-mode prompts for decoration ideas | NPCs that ramble, break character or "promise" items; AI chat that lets players say unfiltered things through the NPC | Text filtering, AI-conversation disclosure, Extended AI 18+ rules and cost per million plays ([[AI Inside Roblox Games]]) |
| **Discord bot** | `/ask` over the server's own FAQ with citations, thread summaries for late joiners, moderation **flags** for humans, translation on request | Bot that replies to every message, auto-bans from AI judgement, pings in AI text, generic "chat with AI" that costs the owner money | Per-guild budgets, mentions disabled, opt-in per channel ([[Discord Bot Features That Make a Great Bot]], [[Discord Bot Monetisation and Growth]]) |
| **Mobile app** | Photo-to-data (receipts, labels, plant ID), voice notes to tasks, smart search in the user's own content | Full-screen AI chat as the home tab, push notifications written by AI, features that silently upload the camera roll | Store AI-disclosure and data-safety forms; on-device options for private data ([[Voice and Vision Features]]) |
| **Web / SaaS** | "Ask the docs" with sources, draft-a-reply in support tools, natural-language filters ("invoices over 500 from last quarter") compiled into a visible query | AI that edits records without review, upsell-only AI tiers with poor results, chat widgets that can't escalate to a human | Per-workspace quotas, audit log of AI actions, tenant isolation in RAG |
| **Browser extension** | Summarise this page on click, explain this selected text, form-fill suggestions the user confirms | Reading every page in the background, injecting "AI" buttons into other sites, sending browsing history to a server | Store policies on remote code and data use; page content is untrusted (prompt injection) |
| **Indie game (PC/console)** | Optional companion banter, procedural flavour text reviewed at build time, accessibility (describe the scene, read the menu) | Generated art and voice presented as hand-made, live AI that breaks lore, always-online AI in a single-player game | Store AI disclosure rules (e.g. Steam's content survey), voice-actor consent, offline fallbacks ([[Game Engines & Gamedev MOC]]) |
| **CLI / dev tool** | Explain this error, write the commit message from the diff, generate a config from a sentence then show it | Tools that run generated shell commands without confirmation, tools that need an account for basic use | Print what will be sent; `--dry-run`; never send `.env` |
| **Security / privacy app** | Metadata-only health summaries, breach-report explanations, phishing look-alike warnings | Anything that sends secrets, vault contents or TOTP seeds to a cloud model | Local or nothing near secrets ([[Privacy, Safety and Prompt Injection Defences]]) |

## The one-page AI feature spec

Before any code, an AI assistant (or a person) should fill this in. If a row can't be filled, the feature isn't ready to build.

| Field | Example (Discord `/catchup` thread summary) |
|---|---|
| Job the user already does | Scrolling 200 messages to catch up after being away |
| Trigger | User runs `/catchup` in a thread (never automatic) |
| Input and where it comes from | Last ≤ 300 messages in that thread, author names replaced with short ids, attachments excluded |
| Output shape | 3–7 bullets, each with a jump link to the source message; "Decisions" and "Open questions" sections |
| How the user checks it | Jump links next to every bullet |
| Model, effort, max tokens | Haiku 5.5, `low`, 600 |
| Cost per use and budget | ~$0.002; 50 per guild per day on Free, 500 on Premium |
| Failure states | Too few messages ("Nothing much to catch up on"), quota, busy, refusal |
| Non-AI path | "Jump to the first unread message" button |
| Privacy | Messages processed, not stored; disclosed in `/privacy` and the bot's listing |
| Eval | 40 real threads with hand-written reference bullets; judge checks "no claim without a source link" |
| Success metric | Repeat use > 35% of servers that tried it within 4 weeks; thumbs-down < 10% |

## What great looks like

An AI feature proposal (or a shipped feature) meets the bar when:

- [ ] It scores 9+ on the rubric above, and the score is written down with reasons.
- [ ] It is user-triggered, or its automatic part is silent, reversible and cheap (tagging), with an off switch.
- [ ] The output is checkable in seconds: a click target, a diff, a list with sources.
- [ ] Cost per use × expected uses fits inside the price tier it lives in, with a hard cap on the server side ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
- [ ] A non-AI path exists and is one click away from every failure state ([[UX Patterns for AI Features]]).
- [ ] A golden set of ≥ 30 cases exists before launch, with thresholds set in advance ([[Evaluating AI Features - Evals and Golden Sets]]).
- [ ] What leaves the device is listed in the UI and the privacy policy, in plain words.
- [ ] Success metrics (accept, undo, repeat use, off-switch rate) are instrumented with counts only, no content.
- [ ] The store listing describes the job, not "AI-powered".

## Second worked example — a receipt-scanning mobile app

**App:** a budgeting app (iOS and Android) where users log spending by hand. Candidate AI features from a brainstorm: (a) "AI financial coach" chat, (b) receipt photo → line items, (c) auto-categorise transactions, (d) weekly AI spending story push notification.

| Rubric question | (a) Coach chat | (b) Receipt → items | (c) Auto-categorise | (d) AI push story |
|---|---|---|---|---|
| Job done often | 0 | 2 | 2 | 0 |
| Checkable in seconds | 0 | 2 (editable rows) | 2 (category chip) | 1 |
| Input already in app | 1 | 2 (camera) | 2 | 2 |
| Fails safely | 1 | 2 (manual entry stays) | 2 (user can change) | 1 |
| Cost vs price | 0 (open-ended chat) | 2 | 2 (batch, Haiku) | 2 |
| Privacy risk | 0 (personal finance advice) | 1 | 1 | 1 |
| **Total** | **2** | **11** | **11** | **7** |

**Decision.** Build (b) and (c); prototype (d) only as an opt-in in-app card, not a push; skip (a). A finance coach also raises regulated-advice questions in the US, UK and EU that the app doesn't want to take on.

**Build notes.**
1. **(b) Receipt → items.** Photo is downscaled on device to ≤ 1,568 px on the long side, sent to the app's proxy, which calls Sonnet 5.5 at `low` effort with a strict schema (`merchant`, `date`, `currency`, `items[]`, `total`, `confidence`) ([[Structured Outputs and Tool Use]], [[Voice and Vision Features]]). The app shows editable rows with the photo beside them; nothing saves until the user taps Save.
2. **Check against the total.** Code sums the items; if the sum differs from `total` by more than 1%, the total row is highlighted "Check this" instead of silently fixing it.
3. **(c) Auto-categorise.** New transactions are categorised nightly in a Message Batch on Haiku 5.5 at 50% off; the category chip shows a small "AI" marker until the user confirms or changes it. User corrections are stored and sent as few-shot examples for that user (their own data only).
4. **Privacy.** Receipt photos are deleted from the server after extraction; the privacy screen says so. A "process on this device only" toggle uses on-device OCR plus rules and skips the model (lower accuracy, stated plainly).
5. **Cost.** Receipt: ~1,600 image tokens + 300 prompt + 250 out on Sonnet 5.5 ≈ $0.006. Categorising 60 transactions a month per user in batches on Haiku 5.5 ≈ $0.0003. Fits a free tier of 20 receipts a month; Premium unlimited with a soft cap.
6. **Metrics after 4 weeks of beta.** Receipt accept-without-edit 71%, edit-then-save 22%, abandon 7%; category change rate 9%; off-switch 3%. Ship.

## Common AI mistakes with this topic

| What an AI assistant tends to propose | Better proposal |
|---|---|
| "Add an AI chat assistant" as the first feature for any app | One task-shaped feature with checkable output |
| AI that acts automatically to "save the user time" | Propose, confirm, apply, undo |
| Calling the feature "AI-powered X" in the UI and store listing | Name the job; mention AI in the description |
| Opus-tier model for tagging or classification | Haiku 5.5 or a local model, batched |
| Ignoring the cost of free users | Cost per use × free quota × free users, capped server-side |
| Sending everything "for context" | Minimum data needed; metadata-only near secrets |
| Skipping the non-AI fallback because "the AI handles it" | Every failure lands on a working manual path |
| Measuring success by clicks on the AI button | Accept, undo, repeat use, off-switch rate |
| Generating game art or voices without disclosure | Follow store disclosure rules; prefer AI for prototypes and internal tooling |

## Pitfalls

| Mistake | Fix |
|---|---|
| Starting from "add AI" instead of a chore | Start from support tickets and repeated steps |
| Building chat first | Task buttons first |
| No baseline | Measure the manual flow's time and error rate first |
| Measuring clicks on the AI button | Measure accepted results and undo rate |
| Letting the model write values straight into settings | Closed catalog + code validation + preview |
| Shipping the same feature to every tier at once | Beta flag first, then Free with a cap, then decide Pro |
| Logging prompts to debug | Log counts and error codes only unless the user opts in ([[Observability and Usage-Cost Reporting for AI Calls]]) |
| Hiding the AI behind a vague "Magic" label | Name the job: "Describe what you want" beats "AI Assist" |

## Checklist
- [ ] Feature scores 9+ on the rubric.
- [ ] Off switch, non-AI path, privacy badge.
- [ ] Cost per use measured; quota decided.
- [ ] 30+ golden cases; beta with Accept/Undo tracking.
- [ ] Output is a closed set (catalog, enum, diff) validated in code.
- [ ] Success thresholds written down before the beta starts.
- [ ] Store listing and privacy policy say which features call a cloud model ([[Platform Policies and Guidelines Directory]]).

## FAQ

**Should my first AI feature be a chat window?**
No. A chat box makes users guess what to ask and gives you nothing measurable. Start with one task-shaped button whose output is a click target, list or diff; add chat later only if support tickets show open-ended questions ([[UX Patterns for AI Features]]).

**Which model tier should a utility start on?**
Prototype on Opus 5.5 to learn what "good" looks like, then try Haiku 5.5 against your golden set. Mapping text to a fixed catalog usually holds up on Haiku; explaining logs often needs Sonnet 5.5 ([[Choosing Models and Providers]]).

**Is it worth putting AI in the Free tier?**
Yes, if cost per use is fractions of a cent and you cap it. A small free quota shows the value and sells Pro better than a locked button ([[Free vs Pro Feature Splits]]).

**Can any AI feature touch stored secrets (passwords, keys, 2FA seeds)?**
Only metadata (counts, ages, reuse or backup flags, domain names for phishing checks), and only with the user's knowledge. Secrets, TOTP seeds and private notes never go to a cloud model ([[Privacy, Safety and Prompt Injection Defences]]).

**How do I know users hate a feature before the reviews arrive?**
Watch the off-switch rate and the undo-within-60s rate in the first two weeks of beta. Both move long before star ratings do.

**Should I put "AI" in the app name or headline?**
Usually not for a utility. Lead with the job ("Per-app volume, set up in one sentence"); mention AI as how it works, which keeps the third of users who don't want AI from bouncing ([[Marketing a PC Utility]]).

**What if users can't run cloud AI at all (offline, company policy)?**
Keep the non-AI path complete and consider a local model for simple classification ([[Local and On-Device Models on Windows]]). The AI feature must never be the only way to reach a setting.

**Do I need to tell EU users they are talking to AI?**
For chat-like features, yes: the EU AI Act Article 50 transparency duties have applied since 2026-08-02. A short "AI-generated" label and an explanation in the privacy policy cover most utility cases; check the legal text for anything more ([[Privacy, Safety and Prompt Injection Defences]]).

**What's a good first AI feature for a Discord bot?**
A user-triggered `/ask` or `/catchup` over the server's own content, with sources or jump links, a per-guild daily cap and mentions disabled. Avoid bots that reply to every message.

**What's a good first AI feature for a Roblox game?**
A shopkeeper or quest-giver NPC whose lines react to game state, with scripted fallbacks, filtering and a hard per-server budget. See [[AI Inside Roblox Games]].

**Should a mobile app use on-device AI or the cloud?**
On-device for private or offline-critical features and simple classification; cloud for vision extraction, long text and anything needing strong reasoning. Offer the choice when the data is sensitive.

**Do AI features help an app's store ranking or sales?**
They can help conversion and marketing, but retention depends on the core loop. Treat AI as a way to do the app's main job faster, and measure repeat use.

**How do I explain AI data use in the store listing?**
List what is sent (for example "receipt photos you scan"), to whom (your server and the AI provider), whether it is stored, and how to turn it off. Match the platform's data-safety or privacy-label form.

## Unverified / changes fast
- Survey figures are as reported by secondary sources in 2026; methodology not reviewed.
- Cost-per-use column is arithmetic from list prices.
- Metric thresholds in "Metrics that tell you a feature is loved" are starting guesses, **unverified** against any published benchmark.
- EU AI Act Article 50 date (2026-08-02) is from law-firm summaries checked 2026-11-28, not the Official Journal text.

- Steam's AI content disclosure process and other store AI rules change; check each store's current policy page before launch.
- The mobile worked example's costs are list-price arithmetic (Sonnet 5.5 $2/$10, Haiku 5.5 $0.10/$0.50 per MTok, batch 50% off), not measured invoices.
- Whether a "spending coach" counts as regulated financial advice depends on wording and jurisdiction; get advice before shipping one.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Raycast extensions, Continue and Open WebUI show task-shaped AI entry points versus chat-first designs.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how desktop and security apps keep sensitive data local.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — why anything near stored secrets must stay off cloud models.
- [[Platform Policies and Guidelines Directory]] — store rules on disclosing data use and AI features.
- Microsoft, "Guidelines for Human-AI Interaction" (18 guidelines on invocation, correction and dismissal): https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/
- Google PAIR, "People + AI Guidebook": https://pair.withgoogle.com/guidebook/
- Anthropic structured outputs docs (closed-set output pattern): https://platform.claude.com/docs/en/build-with-claude/structured-outputs

## Sources
- https://letsdatascience.com/news/consumers-demand-control-over-ai-features-and-data-c11fbbfb — Shift Browser survey figures (checked 2026-11)
- https://www.pcgamer.com/software/ai/one-third-of-consumers-dont-want-ai-on-their-devices-report-finds-and-its-not-because-they-dont-understand-it-they-just-dont-need-it — Circana (checked 2026-11)
- https://www.pymnts.com/study_posts/the-new-ai-handshake-data-shows-when-consumers-want-help-and-when-they-want-control/ (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/models/overview.md (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/pricing.md — cost column (checked 2026-11)

- https://platform.claude.com/docs/en/about-claude/models/overview.md — model positioning and prices used in the cost rows (checked 2026-12-01)

## Related
- [[AI Features for Gaming Utilities]] · [[UX Patterns for AI Features]] · [[Choosing Models and Providers]]
- [[Privacy, Safety and Prompt Injection Defences]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]]
- [[Feature Ideas Bank]] · [[Free vs Pro Feature Splits]] · [[Building with AI]] · [[Image Generation for App Assets and User Features]] · [[AI-Powered Apps MOC]]

- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot Monetisation and Growth]] · [[Sleek Mobile App UI References]]

