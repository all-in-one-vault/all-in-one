---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [psychology, ai, trust, ux, privacy]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "The psychology of trusting AI features: trust calibration (Lee and See), misuse and disuse (Parasuraman and Riley), automation bias, algorithm aversion and how letting users edit fixes it (Dietvorst), when explanations backfire, undo and perceived control, anthropomorphism (CASA, ELIZA effect), privacy fears (Microsoft Recall, Adobe terms), and a design recipe for trustworthy AI in a desktop utility, web app and Roblox game."
use-when: ["adding an AI feature and deciding how much it should do on its own", "designing explanations, confidence displays or citations for AI output", "deciding whether an AI assistant should have a name, face or personality", "handling user fears about AI and their data", "measuring whether users over-trust or under-trust an AI feature"]
stack: [ai, llm, ux, desktop, web, roblox]
level: intermediate
---

# AI Features and User Trust Psychology

> [!summary] TL;DR
> - The goal is **calibrated trust**, not maximum trust: people should rely on the AI exactly as much as it deserves, case by case (Lee and See, 2004). Over-trust causes **misuse and automation bias**; under-trust causes **disuse**.
> - People forgive humans faster than algorithms (**algorithm aversion**, Dietvorst 2015), but they will use an imperfect algorithm **if they can modify its output even slightly** (Dietvorst 2018). So: suggest, let them edit, make undo instant.
> - Explanations can **raise over-reliance** instead of fixing it (Bansal et al., 2021). Prefer verifiable evidence (show the source, preview the change) over persuasive prose, and use light "cognitive forcing" for high-stakes steps (Buçinca et al., 2021).
> - Perceived control is the big lever: **preview, confirm, undo, an off switch, and a clear statement of what data leaves the device**. Microsoft Recall (2024) shows what happens when an AI feature looks like surveillance.
> - Don't give a utility's AI a cute persona. Human-like cues raise expectations and blame when it fails (CASA research; Air Canada's chatbot ruling, 2024).
> - Context: Pew (June 2025, 5,023 US adults): **50% more concerned than excited** about AI in daily life, 10% more excited, 38% both. Default to cautious users.

## Use this note when

- You are adding any AI feature (suggestions, auto-settings, chat, summarising, NPC dialogue) and need to get trust right.
- You are choosing how autonomous a feature should be.
- **Read instead:** concrete UI patterns (streaming, citations, failure states, code) → [[UX Patterns for AI Features]]; which AI features users like or hate → [[AI Feature Ideas Users Love and Hate]]; gaming-utility AI ideas → [[AI Features for Gaming Utilities]]; data and prompt-injection risks → [[Privacy, Safety and Prompt Injection Defences]]; testing quality → [[Evaluating AI Features - Evals and Golden Sets]]; implementing undo → [[Undo Redo and Command History]].

## Core models

### 1. Trust calibration (Lee and See, 2004)

Lee and See's review "Trust in Automation: Designing for Appropriate Reliance" (Human Factors, 2004) is the base text.

- **Calibration**: does the user's trust match the system's real capability?
- **Resolution**: can the user tell the cases where it is reliable from the cases where it isn't?
- **Specificity**: is trust tied to a particular function ("good at summarising, bad at maths") rather than the whole product?

Trust rests on three bases: **performance** (what it does), **process** (how it works, understandably), **purpose** (whose interests it serves). Users judge purpose fast: an AI feature that seems to exist to upsell or harvest data loses trust even when it performs well.

**Design implication:** help users learn **where** the AI is good. Narrow, well-named features ("Suggest a profile for this game") calibrate better than a general "AI assistant".

### 2. Use, misuse, disuse, abuse (Parasuraman and Riley, 1997)

| Term | Meaning | Example |
|---|---|---|
| **Use** | Relying on automation appropriately | Accepting a good auto-profile |
| **Misuse** | Over-relying, failing to monitor | Accepting an AI summary of a security alert without reading it |
| **Disuse** | Rejecting useful automation, often after a visible failure | Turning off auto-detect after one wrong game match |
| **Abuse** | Designers automating without regard to the human's role | Silent AI changes with no record |

A single early failure drives disuse. First impressions matter more for AI features than for normal ones, so ship the narrow case that works reliably first.

### 3. Levels of automation (Parasuraman, Sheridan and Wickens, 2000)

Automation can apply to four stages: **information acquisition, analysis, decision, action**. Each can be automated to a different level. A practical ladder for apps:

1. **Inform**: highlight something ("this game looks washed out").
2. **Suggest**: propose an action, user applies it.
3. **Draft**: prepare the change, user reviews and confirms.
4. **Act and report**: do it, show what changed, one-click undo.
5. **Act silently**: do it without telling. Only for trivial, reversible, well-proven actions.

Move a feature up the ladder only when your data shows high acceptance and low undo rates.

### 4. Automation bias and complacency

Mosier and Skitka (1996) described **automation bias**: people follow automated advice even when other information contradicts it (commission errors) and miss problems the automation didn't flag (omission errors). It is well documented in aviation, medicine and, more recently, with LLM outputs and code assistants.

It gets worse when:
- the system is usually right (people stop checking),
- the user is busy or tired,
- the output looks polished and confident.

LLM output is fluent and confident by nature, so automation bias is the default risk.

### 5. Algorithm aversion and algorithm appreciation

- **Algorithm aversion** (Dietvorst, Simmons and Massey, 2015): after seeing an algorithm make a mistake, people prefer a human forecaster even when the algorithm is more accurate. Algorithms are judged against perfection; humans against other humans.
- **The fix** (Dietvorst, Simmons and Massey, 2018, "Overcoming Algorithm Aversion"): people were much more willing to use an imperfect algorithm when they could **adjust its output, even by a small, restricted amount**. Control, not accuracy, unlocked use.
- **Algorithm appreciation** (Logg, Minson and Moore, 2019): lay people often prefer algorithmic advice to human advice in the abstract, before they see errors. Expertise and seeing failures flip this.

**Design implication:** make AI output **editable**, not take-it-or-leave-it. A suggested profile with sliders the user can nudge beats a "magic" button. This also triggers the **IKEA effect** (Norton, Mochon and Ariely, 2012): people value what they helped make.

### 6. Explanations: helpful, but they can backfire

- Bansal et al. (CHI 2021, "Does the Whole Exceed its Parts?") found AI explanations increased the chance that people accepted the AI's recommendation **whether or not it was right**. Explanations acted as persuasion, not calibration.
- Buçinca, Malaya and Gajos (CSCW 2021) showed **cognitive forcing functions** (make the person think first, delay the AI answer, or ask them to confirm a key fact) reduced over-reliance, though users liked them less.
- **Design implication:** prefer **verifiable** evidence (the source text, the before/after preview, the detected game name) over a paragraph of reasoning. Reserve forcing functions for high-stakes actions (deleting data, security decisions).

### 7. Perceived control and reversibility

- Langer's **illusion of control** (1975) shows people feel better and engage more when they feel in control, even when they aren't. Ethical use: give **real** control and make it visible.
- Reversibility lowers the cost of trying. An undo button turns "trust the AI" into "try the AI". This is the single cheapest trust feature.
- Microsoft's **Guidelines for Human-AI Interaction** (Amershi et al., CHI 2019, 18 guidelines) bake this in: make clear what the system can do (G1) and how well (G2), support efficient invocation, dismissal and correction (G7–G9), scope services when in doubt (G10), make clear why it did what it did (G11), give global controls (G17), notify users about changes (G18).
- Google's **People + AI Guidebook** (PAIR) covers the same ground: set expectations, explain what data is used, design for graceful failure, let users give feedback and override.

### 8. Anthropomorphism

- **CASA** (Computers Are Social Actors; Nass, Reeves and colleagues, 1990s, "The Media Equation", 1996): people apply social rules (politeness, reciprocity, gender stereotypes) to computers that show even small social cues.
- **ELIZA effect**: users attribute understanding to a simple chatbot (Weizenbaum's ELIZA, 1966).
- Human-like cues (name, face, "I think", emotions) raise **expected competence** and make failures feel like betrayal. They also make users disclose more personal information, which is a privacy hazard.
- **Legal reality**: in Moffatt v. Air Canada (British Columbia Civil Resolution Tribunal, February 2024), Air Canada was held responsible for wrong refund information its website chatbot gave. The company could not treat the bot as a separate entity. Whatever your AI says, you said.

**Design implication:** for utilities and security apps, present AI as a **tool**, not a character: "Suggested settings", "Summary", not "Hi, I'm Vibey!". Characters can work for games (NPCs) where the fiction is clear.

### 9. Privacy fears and the "creepy line"

- Pew (2025): 50% of US adults more concerned than excited about AI; 57% rate societal risks as high vs 25% who rate benefits high.
- **Microsoft Recall** (announced May 2024): periodic screenshots of everything on screen, made searchable by AI. Security researchers showed the first build stored data in a readable local database. Backlash led Microsoft to delay it, make it **opt-in**, require Windows Hello, and encrypt it in a virtualisation-based security enclave before shipping to Windows Insiders and Copilot+ PCs (2024–2025, from knowledge).
- **Adobe** (June 2024) and **Zoom** (August 2023) faced backlash when terms-of-service changes were read as permission to use customer content for AI training. Both clarified the terms.
- Lesson: users judge AI features on **what they could do with my data**, not just what they do. Silence or vague terms read as the worst case.

**Design implication:** state exactly what is sent, where, and whether it is used for training, in the UI next to the feature (not only in the policy). Prefer on-device models for sensitive data ([[Local and On-Device Models on Windows]]).

## Design recipe for trustworthy AI features

1. **Narrow scope with an honest name.** "Suggest areas to blur in this screenshot" calibrates better than "AI mode".
2. **Say what it is good and bad at** in one sentence near the button (HAX G1, G2).
3. **Start at "suggest" or "draft"** on the automation ladder.
4. **Show verifiable evidence**: before/after preview, source snippet, the detected item (an email address, a face), the exact text that will be pasted.
5. **Make output editable** (Dietvorst's fix) and **undo instant**.
6. **Give a global off switch** and per-feature toggles; remember the choice.
7. **Data statement in the UI**: "Runs on this PC. Nothing is uploaded." or "Sends the selected text to Anthropic's API; not used for training under our API terms." Keep it true.
8. **Fail honestly**: "Not sure this is an email address" beats a confident wrong guess. Uncertainty shown as words ("likely", "not sure") is usually better understood than fake-precise percentages.
9. **No persona for tools**; clear fiction for game characters.
10. **Ask for feedback at the moment of use** (thumbs on the suggestion), and act on it visibly ("You've rejected 3 suggestions for this game; turn off suggestions here?").
11. **High stakes get friction**: confirmation that names the consequence, or a short delay. Low stakes get speed.
12. **Log AI actions** in a visible history the user can review and revert.

## Apply it

### Desktop utility: screenshot tool

- Feature: "Suggest areas to blur" after a capture (email addresses, phone numbers, faces). Shows the screenshot with proposed blur boxes outlined, each removable, plus **Apply**, **Edit**, **Not now**.
- Runs on-device (local OCR plus simple pattern rules, or a small local model); the UI says so.
- After applying: a toast "Blurred 3 areas. Undo" for 10 seconds, plus history in the capture's edit panel.
- Never blur silently before sharing: the user sees the result before anything leaves the PC.
- Move to "act and report" automatically only after the user ticks "Blur detected emails and phone numbers automatically".

### Security tool: 2FA app or file encryptor

- Highest trust bar of any app type. **No secrets, keys, file names or file contents to cloud AI**, ever. Allowed AI: local passphrase-strength explanations, look-alike domain warnings, import-format detection.
- Automation bias cuts both ways: users rely on a browser-extension authenticator refusing to offer a code on a look-alike domain, which is good automation. Don't add an AI that "helpfully" overrides domain matching.
- Security warnings must be specific and verifiable ("This site is `paypa1.com`, your code is for `paypal.com`"), not "AI detected risk".
- See [[Security Mistakes, Incidents and Threat Model]].

### Web app

- Inline suggestions with accept/edit/dismiss; citations for anything factual; a visible "AI" marker on generated content.
- Settings page: AI features on/off, data retention, model provider named.
- Stream output so users can stop it early ([[UX Patterns for AI Features]]).

### Roblox game

- AI NPC dialogue: keep the fiction clear ("the Shopkeeper"), keep responses short, and **filter all generated text shown to players** through Roblox's text filtering before display, as with any user-influenced text (see [[Community and Moderation Psychology]] for `TextService` filtering code). Roblox's in-experience text generation API details are **unverified** here; check the Creator Hub.
- Players are young: never ask for or store personal info in AI chats; prompt the model to refuse personal questions.
- AI-generated items or quests: label them in-world (a "mystery" tag) so wrong or odd outputs read as part of the game rather than a bug.
- Don't let AI make economy decisions (prices, drop rates) live without caps; players read sudden changes as unfair.

## Measuring trust

| Signal | What it shows | Healthy direction |
|---|---|---|
| **Acceptance rate** | Suggestions applied ÷ shown | Rising, but not near 100% on hard cases (that suggests rubber-stamping) |
| **Edit-before-accept rate** | Accepted after changes ÷ accepted | Some editing is good: it means users engage |
| **Undo / revert rate** | Reverted within 5 min ÷ applied | Falling over time |
| **Override rate on known-bad cases** | Users rejecting deliberately wrong test suggestions (in testing only) | High = calibrated users |
| **Opt-out rate** | Feature turned off ÷ users who saw it | Low; spikes after a bad release |
| **Complaints mentioning "AI"** | Reviews and tickets | Low; read them for privacy fears |

Pair this with offline quality tests ([[Evaluating AI Features - Evals and Golden Sets]]): calibration needs the system to be reliable where users think it is.

## Disclosure rules for AI features (2026-11)

| Rule | What it asks | Status |
|---|---|---|
| **EU AI Act, Article 50** (transparency) | Tell people when they're interacting with an AI system (unless obvious); mark AI-generated or manipulated content in a machine-readable way; label deepfakes | **Applies from 2026-08-02.** The Digital Omnibus on AI (provisional agreement 2026-05-07; Parliament 2026-06-16; Council 2026-06-29) left Art. 50(1), (3) and (4) on that date; only the Art. 50(2) machine-readable marking duty got a grace period to **2026-12-02** for generative systems already on the market before 2026-08-02. Commission transparency guidelines reported final on 2026-07-20. (Re-checked via law-firm summaries 2026-12-01; one firm reported a 2027 date, treated as an error) |
| **EU AI Act, Article 5** (prohibited practices) | Bans manipulative or exploitative AI that causes significant harm, including exploiting age | Applies since 2025-02-02 |
| **UK** | No AI-specific consumer law; the CMA applies consumer law (misleading claims about AI), and the ICO applies UK GDPR to personal data in AI features | Ongoing guidance |
| **US FTC** | Deceptive AI claims ("AI-powered" when it isn't) are treated as deception; "Operation AI Comply" cases from September 2024 (from knowledge) | Active enforcement |
| **Roblox** | Generated text shown to players must be filtered like user text | Platform rule ([[Monetisation Policy, Safety and Age Rules]]) |

### AI chat with children and teens (companion-style features)

Conversational AI aimed at or reachable by minors is the fastest-moving area in 2025–2026 (all items below from knowledge unless marked; check before relying on them):

- **US:** the FTC opened a 6(b) inquiry into AI companion chatbots and children (September 2025). California's SB 243 (signed October 2025, effective 2026-01-01) requires companion-chatbot operators to disclose that the user is talking to an AI, remind known minors periodically, and have protocols for self-harm content. New York added safeguards for AI companions in 2025. COPPA applies to any personal data from under-13s.
- **EU:** AI Act Art. 50 disclosure (above) and Art. 5's ban on AI that exploits age-related vulnerabilities; DSA Art. 28 guidelines for platforms accessible to minors.
- **UK:** the Online Safety Act applies to user-to-user and search services; Ofcom has said generative AI chat that lets users share content can fall in scope (from knowledge).
- **Design response:** for any AI character reachable by minors: say it is an AI at the start and periodically, no romantic or emotional-dependency framing, refuse personal-information questions, route self-harm mentions to help resources, rate-limit session length, and keep logs only as long as needed for safety.

**For the example projects:** label AI suggestions as AI ("Suggested by on-device analysis"), never claim "AI" for a fixed rule, and make game NPC fiction obvious. These also match the trust research above: disclosure and narrow claims calibrate trust.

## Worked example

**Rolling out "Suggest areas to blur" in an example screenshot tool, and deciding with data when it may act on its own.**

**Stage 1 — Suggest (weeks 1–4).** After each capture that contains likely personal data, the editor shows the proposed blur boxes, a one-line list of what was found ("2 email addresses, 1 phone number"), and buttons **Apply**, **Edit**, **Not now**. Copy under the button: "Found by on-device text recognition. Works best on clear text; may miss handwriting or small fonts."

**Stage 2 — Act and report (opt-in only).** A setting: "Blur detected emails and phone numbers automatically". When on, the app blurs and shows "Blurred 3 areas before copying. Undo" for 10 seconds.

**Promotion rule (written before launch so the data decides, not hope):**

| Metric (stage 1, 4 weeks) | Threshold to offer stage 2 | Why |
|---|---|---|
| Acceptance rate (Apply ÷ shown) | ≥ 55% | Users find it useful |
| Edit-before-accept | 15–40% | Users engage; not rubber-stamping, not rejecting |
| Undo within 5 min after Apply | ≤ 8% | Suggestions hold up |
| "Not now" three times for the same user | Offer to turn suggestions off | Respect disuse; avoid nagging |
| Opt-out rate | ≤ 10% of users who saw it | Feature isn't annoying |

**Events to track:**

| Event | Properties |
|---|---|
| `ai_suggest_shown` | content type bucket (chat, code, web page, document), number of boxes |
| `ai_suggest_applied` / `_edited` / `_dismissed` | boxes the user added and removed before applying |
| `ai_suggest_undone` | seconds after apply |
| `ai_auto_enabled` / `_disabled` | — |
| `ai_feature_off` | where turned off (prompt / settings) |

**Learning from edits:** the boxes users add and remove per content type tell you where detection is biased. If users of chat screenshots remove a third of the suggested boxes (usernames that are fine to show), change the rule, then say so in the changelog ("Chat screenshots now suggest fewer blurs").

**Failure handling:** if detection is unsure, outline the area with a dashed box and say "Might be an email address — blur it?" rather than guessing. One confident miss on an obvious email address creates disuse (Dietvorst's algorithm aversion).

## Code: an AI action log with undo and a data statement (TypeScript)

Not run — check before use. The pattern: every AI action is a reversible command with a label, evidence and where the data went; the UI reads from this log for "Undo" and "AI history".

```ts
export type DataDestination = "on-device" | "provider-api" | "own-server";

export interface AiAction<TState> {
  id: string;
  feature: string;            // "suggest-blur", "summarise-thread"
  createdAt: number;
  label: string;              // shown to the user: "Blurred 3 areas"
  evidence: string[];         // verifiable items: "email: a***@example.com", "source: message 1234"
  dataSentTo: DataDestination;
  apply(state: TState): TState;
  revert(state: TState): TState;
}

export class AiHistory<TState> {
  private log: AiAction<TState>[] = [];
  constructor(private state: TState, private maxEntries = 100) {}

  run(action: AiAction<TState>): TState {
    this.state = action.apply(this.state);
    this.log.push(action);
    if (this.log.length > this.maxEntries) this.log.shift();
    return this.state;
  }

  undoLast(feature?: string): TState {
    const idx = feature ? this.log.map((a) => a.feature).lastIndexOf(feature) : this.log.length - 1;
    if (idx < 0) return this.state;
    const [action] = this.log.splice(idx, 1);
    this.state = action.revert(this.state);
    return this.state;
  }

  entries() { return [...this.log].reverse(); } // newest first, for an "AI history" panel
}

// One-line data statements, kept next to the feature's button. Keep them true.
export const DATA_STATEMENT: Record<DataDestination, string> = {
  "on-device": "Runs on this device. Nothing is uploaded.",
  "provider-api": "Sends the selected text to our AI provider to generate the result. Not used to train models under our provider terms.",
  "own-server": "Sends the selected text to our server, deleted after 30 days.",
};
```

Undo that works only for the most recent action is fine for a first version; undoing older actions needs commands that don't depend on later state ([[Undo Redo and Command History]]).

## Second worked example: an AI thread summariser in a Discord bot

**Feature:** `/summarise` produces a short summary of the last N messages in a busy channel for members who missed a discussion.

1. **Narrow claim:** command description "Summarise the last 50 messages in this channel (AI, may miss details)".
2. **Consent and scope:** server owners enable it per channel; it never reads channels it isn't enabled in, never DMs, and excludes messages from members who opted out (`/ai-optout`). The data statement is in the command reply footer.
3. **Evidence:** each bullet links to the message it came from (jump links), so readers can verify (verifiable evidence beats explanations, Bansal et al.).
4. **Edit and feedback:** the reply is ephemeral to the requester by default with "Post to channel", "Regenerate" and 👍/👎 buttons; posting publicly marks it "AI summary requested by @user".
5. **Safety:** summaries skip messages already removed by moderators; the bot refuses to summarise age-restricted channels for members without access; prompt injection in messages ("ignore previous instructions") is treated as content, not instructions ([[Privacy, Safety and Prompt Injection Defences]]).
6. **Disclosure:** labelled as AI output, matching EU AI Act Art. 50 and Discord users' expectations.
7. **Metrics:** requests per active channel per week, 👎 rate (target under 15%), jump-link clicks per summary (shows verification), owner disable rate after first week (target under 20%).

## What great looks like (AI feature acceptance checklist)

| # | Check | Pass condition |
|---|---|---|
| 1 | Narrow, honest name | Button or command names the job and one known limitation |
| 2 | Automation level | Starts at suggest/draft; promotion rule to act-and-report written with thresholds |
| 3 | Evidence | Every output shows something checkable (preview, source link, detected item) |
| 4 | Control | Editable output, one-click undo, AI history, global and per-feature off switch |
| 5 | Data statement | One true sentence next to the feature; opt-in for uploads; nothing sensitive to cloud models |
| 6 | Disclosure | AI interaction and AI-generated content labelled (EU AI Act Art. 50 from 2026-08-02) |
| 7 | Minors | If minors can reach it: AI disclosure, no companion framing, self-harm routing, data minimised |
| 8 | Quality | Offline eval set passes before launch ([[Evaluating AI Features - Evals and Golden Sets]]) |
| 9 | Metrics | Acceptance, edit-before-accept, undo, opt-out and complaint rates tracked |

## Common AI mistakes when building AI features

- **Shipping a general "AI assistant" first.** Narrow features calibrate trust; general ones don't.
- **Long reasoning text as "explanation".** It persuades rather than informs; show sources and previews.
- **LLM-generated confidence percentages.** They aren't calibrated.
- **Personas for tools.** Raise expectations and disclosure of personal data.
- **Silent uploads of user content** to a model provider, or vague terms about training.
- **Unfiltered AI text in Roblox experiences** or AI chat reachable by children without safeguards.

## Pitfalls

- **Maximising trust instead of calibrating it.** Users then miss its errors. Fix: show evidence, add friction for high stakes.
- **Take-it-or-leave-it output.** Drives algorithm aversion after the first miss. Fix: editable output.
- **Long explanations as reassurance.** They persuade, not inform. Fix: verifiable previews and sources.
- **Fake precision** ("93% confident") from an LLM that cannot produce calibrated numbers. Fix: plain words, or real model scores only if you've checked their calibration.
- **Persona on a utility.** Raises expectations and disclosure. Fix: tool framing.
- **Silent data flows.** Fix: one-line data statement next to the feature; opt-in for anything uploaded.
- **Autonomy too early.** One public failure creates disuse. Fix: climb the ladder with data.
- **AI everywhere at once.** Users can't learn where it is reliable. Fix: one or two narrow features.
- **No record of what the AI did.** Fix: an action history with revert.

## Checklist

- [ ] Feature named for its narrow job; one-line "good at / not good at"
- [ ] Starts at suggest or draft level; autonomy only by explicit user choice
- [ ] Output editable; undo within one click; action history kept
- [ ] Evidence shown (preview, source, detected input), not just prose
- [ ] Global off switch and per-feature toggle, remembered
- [ ] Data statement in the UI; on-device where data is sensitive; opt-in for uploads
- [ ] Uncertain cases say so; no fake percentages
- [ ] No human persona for tools; game NPC fiction clear
- [ ] High-stakes actions have confirmation naming the consequence
- [ ] Generated text in Roblox filtered before display
- [ ] Acceptance, edit, undo and opt-out rates tracked
- [ ] Promotion rule to more autonomy written down before launch
- [ ] AI interaction and AI-generated content disclosed (EU AI Act Article 50 direction)

## FAQ

**Should my AI feature act automatically?**
Start at "suggest". Offer automatic action only as an opt-in after the data shows high acceptance and low undo rates.

**Do confidence percentages help users?**
Only if they're real, calibrated scores. LLM-written percentages aren't. Plain words ("likely", "not sure") plus verifiable evidence work better.

**Why do users stop using an AI feature after one mistake?**
Algorithm aversion: people forgive humans more than algorithms. Letting them edit the output (Dietvorst, Simmons and Massey, 2018) keeps them using it.

**Should a utility's AI have a name and personality?**
No. A persona raises expectations and makes errors feel like betrayal. Keep personas for game characters, with clear fiction.

**Can a security tool (2FA app, file encryptor, password manager) use cloud AI?**
Never on secrets or stored contents. Local features (strength explanations, look-alike domain warnings, import detection) are fine and should say they run locally.

**Do I have to label AI on Roblox?**
Filter all generated text before showing it. Clear in-world framing (a "mystery" tag, an NPC role) helps players read odd output as part of the game.

**What's the best single trust metric?**
Undo or revert rate after acceptance, alongside acceptance. High acceptance with high undo means users trust it more than they should.

**How do I calm privacy fears?**
A one-line data statement next to the feature, on-device processing where possible, opt-in uploads, and an off switch. Microsoft Recall's 2024 backlash shows what happens when this is missing.

**Does the EU AI Act require me to label AI chat and AI images now?**
Yes for Art. 50(1) (tell people they're interacting with AI unless obvious) and deepfake labelling, from 2026-08-02. The machine-readable marking duty for generated content (Art. 50(2)) had a grace period to 2026-12-02 for systems already on the market before August 2026.

**What extra care does an AI character need if teens or children can use it?**
Clear "this is an AI" disclosure (repeated in long chats), no companion or romantic framing, refusal of personal-data questions, routing of self-harm mentions to help, and minimal logs.

## Unverified / changes fast

- Microsoft Recall's current shipping state, regions and defaults change with Windows updates.
- Roblox's text-generation API for experiences (name, limits, filtering requirements) not checked for this note.
- Pew figures are US-only; attitudes in the UK, EU and elsewhere may differ (UK DSIT public attitude trackers exist but were not checked).
- Research citations are from knowledge; years and venues are believed correct but were not re-checked against the papers.
- EU AI Act Article 50: application date 2026-08-02 and the Omnibus grace period for Art. 50(2) to 2026-12-02 re-checked via law-firm summaries on 2026-12-01 (Official Journal text not read); FTC "Operation AI Comply" from knowledge.
- AI companion rules (FTC 6(b) inquiry, California SB 243, New York safeguards, Ofcom's view on generative AI chat) are from knowledge, not re-checked 2026-12-01.
- Worked example thresholds are suggestions to tune, not research values.

## Real-world references

- [[UX Patterns for AI Features]] and [[Evaluating AI Features - Evals and Golden Sets]]: the build side.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: open-source AI apps to study.
- [[Platform Policies and Guidelines Directory]]: Anthropic usage policy and platform rules.
- Amershi, S. et al. (2019), "Guidelines for Human-AI Interaction", CHI 2019 (Microsoft HAX): https://doi.org/10.1145/3290605.3300233 (DOI from knowledge)
- Lee, J. and See, K. (2004), "Trust in Automation: Designing for Appropriate Reliance", *Human Factors* 46(1): https://doi.org/10.1518/hfes.46.1.50_30392 (DOI from knowledge)
- Dietvorst, B., Simmons, J. and Massey, C. (2018), "Overcoming Algorithm Aversion", *Management Science* 64(3): https://doi.org/10.1287/mnsc.2016.2643 (DOI from knowledge)
- EU AI Act (Regulation (EU) 2024/1689): https://eur-lex.europa.eu/eli/reg/2024/1689/oj (URL from knowledge)
- Google PAIR, People + AI Guidebook: https://pair.withgoogle.com/guidebook/ (URL from knowledge)

## Sources

- https://www.pewresearch.org/science/2025/09/17/how-americans-view-ai-and-its-impact-on-people-and-society/: 50% / 10% / 38%, 57% vs 25%, survey of 5,023 adults, 2025-06-09 to 06-15 (seen 2026-11-28).
- https://www.pewresearch.org/short-reads/2026/03/12/key-findings-about-how-americans-view-artificial-intelligence/: 2026 summary, 37% concerned in 2021 (seen in search 2026-11-28).
- Lee, J. D. and See, K. A. (2004). Trust in Automation: Designing for Appropriate Reliance. Human Factors 46(1) (from knowledge).
- Parasuraman, R. and Riley, V. (1997). Humans and Automation: Use, Misuse, Disuse, Abuse. Human Factors 39(2) (from knowledge).
- Parasuraman, R., Sheridan, T. B. and Wickens, C. D. (2000). A Model for Types and Levels of Human Interaction with Automation. IEEE SMC-A (from knowledge).
- Mosier, K. L. and Skitka, L. J. (1996). Human decision makers and automated decision aids (from knowledge).
- Dietvorst, Simmons and Massey (2015), Algorithm Aversion, JEP: General; (2018), Overcoming Algorithm Aversion, Management Science (from knowledge).
- Logg, Minson and Moore (2019), Algorithm Appreciation, OBHDP (from knowledge).
- Bansal et al. (2021), Does the Whole Exceed its Parts?, CHI; Buçinca, Malaya and Gajos (2021), To Trust or to Think, CSCW (from knowledge).
- https://www.microsoft.com/en-us/research/project/guidelines-for-human-ai-interaction/: Amershi et al. 2019, 18 guidelines (from knowledge).
- https://pair.withgoogle.com/guidebook/: People + AI Guidebook (from knowledge).
- Reeves and Nass (1996), The Media Equation (from knowledge).
- Moffatt v. Air Canada, 2024 BCCRT 149 (from knowledge).
- Microsoft Recall delay and redesign, Microsoft Windows blog 2024-06 and 2024-09 (from knowledge, not re-checked).
- https://cms.law/en/esp/legal-updates/eu-ai-act-developments-key-political-agreement-on-the-digital-omnibus-on-ai-implementation-timeline-and-transparency-consultation and https://www.ropesgray.com/en/insights/viewpoints/2026/08/102nfqm/you-talkin-to-me-operationalising-the-eu-ai-acts-transparency-obligations (Art. 50 timing after the Omnibus; checked 2026-12-01)

## Related

- [[UX Patterns for AI Features]] · [[AI Feature Ideas Users Love and Hate]] · [[AI Features for Gaming Utilities]]
- [[Privacy, Safety and Prompt Injection Defences]] · [[Evaluating AI Features - Evals and Golden Sets]] · [[Local and On-Device Models on Windows]]
- [[Undo Redo and Command History]] · [[Behavioural Science Cheat Sheet for Product Design]] · [[Player Motivation Models]]
- [[Dark Patterns and Ethical Monetization]] · [[Player & User Psychology MOC]]
- [[AI Inside Roblox Games]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Privacy, Safety and Prompt Injection Defences]]
