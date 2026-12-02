---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, onboarding]
source: claude-chat
cssclasses: [sec-teardowns]
type: guide
summary: "First-run flows of 17 apps (Duolingo, Linear, Raycast, Things, Notion, f.lux, 1Password, Discord, NVIDIA App, Obsidian, Cursor, OBS, G HUB, Claude Code, Bitwarden, Streamlabs, Medal) step by step, 19 reusable patterns, and ready-made flows for gaming, security, productivity, consumer, creator and AI apps — plus beat-by-beat first runs for Roblox games (first 60 s, Beam guide code), Discord bots (invite → setup → first value, guildCreate code), browser extensions (onInstalled code) and CLIs, a 10-point onboarding quality bar and common AI mistakes."
use-when: ["designing the first-run experience of any app", "deciding where sign-up and permissions go", "fitting a Steam utility's wow inside the 2-hour refund window", "choosing an activation event and onboarding metrics", "writing an onboarding checklist or health check"]
level: beginner
---

# Onboarding Patterns That Work

> [!summary] TL;DR
> - **Define the activation event first**, then delete every step that doesn't lead to it (Linear: first issue created and resolved, ~1 minute).
> - **Value before account**: let people use the core action as a guest; ask for sign-up as "save your progress" (Duolingo, NVIDIA App).
> - **End onboarding inside real work** — blinking cursor, palette open, game running, scene ready.
> - **Import = instant value**: import from the incumbent and show personal results right away (1Password + Watchtower, Cursor's VS Code import, Razer profile migration).
> - **Measure the machine, then set defaults** (OBS Auto-Configuration Wizard, G HUB game scan) instead of asking questions.
> - Roblox games get **60 seconds**, Discord bots **3 minutes of setup**, extensions **one welcome tab** — new beat-by-beat flows with code (2026-12-01).
> - For gaming utilities: **health check + hotkey test + demo scene** inside 3 minutes prevents "does nothing" reviews and fits Steam's 2-hour refund window.

## Use this note when
- You are designing a first run, a setup wizard or an empty first screen.
- You need to decide where sign-up, permissions and notifications go.
- **Read instead:** [[Retention Onboarding and Push]] for push theory; [[First-Time User Experience]] for psychology; [[Game Menus Inventory Shop and Onboarding]] for game tutorials; [[Feature Ideas Bank]] section 6 for build notes.

Step-by-step first-run flows from the torn-down apps, the patterns they share, and ready-to-use flows for each app type. General onboarding and push theory lives in [[Retention Onboarding and Push]]; game-style tutorials in [[Game Menus Inventory Shop and Onboarding]]. Features referenced here have build notes in [[Feature Ideas Bank]] (section 6).

**Marks:** (v) verified on an official page · (3p) third-party teardown · (gk) general knowledge.

---

## The one rule

**Get the user to the activation event in the first session, and define that event before you design anything.** Linear defines activation as creating and resolving a first issue inside the onboarding session (3p). For a Steam utility, Steam's refund rule (refund within 14 days if played under **2 hours** — v) means your "wow" must land well inside two hours, ideally inside five minutes.

| App | Activation event (what "it worked" means) | Time to it |
|---|---|---|
| Linear | first issue created and resolved | ~1 minute of onboarding (3p) |
| Duolingo | first lesson finished | a few minutes, before sign-up (3p) |
| Raycast | first command run from the hotkey | under a minute (gk) |
| f.lux | screen warms at sunset | automatic after one screen (gk) |
| 1Password | first autofill / Watchtower shows issues after import | minutes (gk) |
| Lossless Scaling | FPS visibly doubles in a game | depends on setup — reviews show many never get there (v, Steam reviews) |

---

## Step-by-step examples

### Duolingo — try before sign-up (3p: Appcues GoodUX, Taplytics, teardowns)
1. Mascot welcome.
2. Choose a language.
3. "Why are you learning?" (motivation → personalised copy).
4. Self-segment: beginner, or take a placement test.
5. Set a daily goal (commitment device).
6. **First lesson, with progress bar, sounds and celebration — no account yet.**
7. "Create a profile to save your progress"; leaderboards locked for guests.
8. Later: reminders and streak framing.
Reported effect: moving sign-up later lifted DAU ~20% (secondhand, unverified). Trade-off: fewer emails from people who leave.

### Linear — no tour, land in real work (3p: Candu, uxdesign.cc)
1. Google sign-in.
2. Create workspace; teammates with your email domain can auto-join.
3. Pick a theme (light/dark).
4. **Keyboard mini-lesson**: big keycap visuals for C (create), Cmd+K (command menu), X (select), M (assign to me).
5. Land on a **blinking cursor in your first issue**.
About seven screens, about a minute, no tooltips or progress bars, no "what's your role?". In 2026 the first screen became "Ask Linear…" with Linear Agent as the default home — the onboarding now teaches the AI front door instead.

### Raycast — hotkey first (manual + walkthroughs)
1. "Begin setup".
2. Toggle built-in extensions on/off.
3. **Choose the global hotkey** (⌥Space default on Mac; manual recommends taking ⌘Space from Spotlight).
4. Optional email sign-up.
5. "Launch Raycast" — the window opens; you're already using it.
6. OS permissions requested **only when a feature first needs them** (Accessibility, Calendar…).

### Things — the tutorial is a project (gk)
1. Install, open.
2. A pre-filled "Meet Things" project whose to-dos are tips ("Drag me", "Swipe me").
3. Completing the tips *is* learning the app; delete the project when done.

### Notion — the checklist is a page (gk)
1. Sign up; choose personal/team/school use.
2. Workspace with a "Getting Started" page of checkboxes inside the product.
3. Templates gallery offered as the next step.

### f.lux — one screen (gk)
1. Enter location.
2. Pick your lighting type.
3. Done — value arrives at sunset without another click. Tray icon carries the escape hatch ("disable for an hour").

### 1Password — the serious moment (gk)
1. Create account.
2. **Emergency Kit** with the Secret Key — save/print it (a deliberate "this is important" moment).
3. Install browser extension.
4. Import from browser or another manager.
5. Watchtower immediately shows "N issues" from imported data — instant, personal value.

### Discord — invite-first (gk)
1. Click a friend's invite link.
2. Join the server (as guest/claim account flow).
3. The server's own welcome/rules channel onboards you; Discord just gets you into voice.

### NVIDIA App — no login wall (v)
1. Installs with the driver.
2. Everything works without an account; login only appears when you try to **claim rewards**.
Contrast: GeForce Experience required login for basic features and was widely disliked (gk).

### Obsidian — trust first, nothing else (gk)
1. "Create new vault" or "Open folder as vault".
2. A Welcome note.
3. Community plugins stay off ("Restricted mode") until you choose to enable them.
No account, no tour. Great for trust, hard for beginners — the learning-curve complaints in [[Productivity and Launcher Teardowns]] come from here.

### Cursor — import the incumbent (gk)
1. Sign in.
2. **Import VS Code settings, keybindings and extensions in one click.**
3. Open a folder; the codebase is indexed.
4. First Tab suggestion appears within seconds of typing.
Switching cost is removed before the user has to think about it.

### Claude Code — one command in your own project (gk)
1. Install the CLI.
2. Run it in a project folder; sign in through the browser.
3. Ask for a change; it reads the repo and proposes edits for approval.
Activation happens on the user's real code, not a sample project.

### OBS Studio — measure, then set (v features / gk flow)
1. First launch offers the **Auto-Configuration Wizard** (optimise for streaming or recording).
2. It tests bandwidth and encoders and picks resolution, FPS and bitrate.
3. You land on an empty scene — the weak point for beginners (Streamlabs fills it with themes instead).

### Logitech G HUB — detect everything (v games library / gk flow)
1. Install; connected devices appear as images.
2. Installed games are scanned and listed in the **Games** library.
3. Profiles per game are ready to customise; lighting syncs across devices.

### Bitwarden — free and fast (gk)
1. Create account + master password (with a strength meter and a warning that it can't be recovered).
2. Install the browser extension.
3. Import from browser/CSV; a short getting-started checklist in the web vault.

### Streamlabs Desktop — look good on day one (gk)
1. Sign in with your streaming platform.
2. Pick a free overlay theme.
3. Widgets (Alert Box, Chat Box) are pre-placed; press Go Live.
The theme gives an instant "I look like a real streamer" wow.

### Medal.tv — teach the one key (gk)
1. Sign in (Google/Discord).
2. Pick your games.
3. Recording runs in the background; on first game launch a toast teaches **F8 to clip**.

---

## Patterns (with when to use them)

| # | Pattern | What it is | Use when | Example |
|---|---|---|---|---|
| 1 | **Value before account** | Core action works as a guest; sign-up offered to save progress | Almost always, unless the core value is cloud/social | Duolingo, NVIDIA App |
| 2 | **Land in real work** | Last step drops the user into the main task with focus in the primary input | Tools with one obvious first action | Linear |
| 3 | **Tutorial as content** | Seed data that teaches by being used | Lists, notes, presets | Things, Notion |
| 4 | **Keyboard mini-lesson** | 2–4 key presses the user performs to continue | Keyboard-first apps | Linear |
| 5 | **Hotkey picker in onboarding** | Choose (and test) the summon hotkey | Launchers, overlays, capture tools | Raycast |
| 6 | **Just-in-time permissions** | Ask for OS permission when the feature is first used, with a one-line "why" | Any app needing admin, accessibility, screen capture | Raycast, Bartender 7 (works without Screen Recording) |
| 7 | **Self-segmentation** | One question that changes the path (beginner/expert, personal/team) | Mixed audiences | Duolingo placement, Notion use case |
| 8 | **Commitment step** | User sets a goal | Habit apps | Duolingo daily goal |
| 9 | **Import = instant value** | Import from browser/competitor and show results immediately | Security, launchers, managers | 1Password + Watchtower |
| 10 | **Smart defaults + one screen** | Ask only what can't be detected | Set-and-forget utilities | f.lux |
| 11 | **Invite-first** | The first experience is someone else's space | Social/community apps | Discord |
| 12 | **First-run diagnostics** | Check setup prerequisites and fix them before the first try | Anything that depends on game/OS settings | gap seen in Lossless Scaling reviews |
| 13 | **"Serious moment"** | One deliberate step that signals importance (recovery kit) | Security tools | 1Password Emergency Kit |
| 14 | **Coaching for premium** | Human or guided setup sold with the plan | Premium-priced tools | Superhuman (1:1 onboarding historically — gk; "productivity coaching" on plans — v) |
| 15 | **Import the incumbent** | One-click import of a competitor's settings | Any app replacing an established tool | Cursor (VS Code), Razer Synapse 4 profile migration (v) |
| 16 | **Measure the machine** | Benchmark/scan, then choose defaults | Performance, capture, display tools | OBS Auto-Configuration Wizard, G HUB game scan |
| 17 | **Look-good-instantly template** | A theme or template that makes output impressive on day one | Creator and visual tools | Streamlabs themes, CapCut templates |
| 18 | **Teach the one key in context** | Toast teaches the hotkey the first time it's useful | Background tools with one core hotkey | Medal F8 toast |
| 19 | **Work on the user's real data** | First run acts on their own files/repo/games, not a sample | Tools whose value depends on personal data | Claude Code, 1Password import, Cursor |

---

## Ready-made flows by app type

### 🎮 Gaming utility (e.g., per-game display/performance tool)
1. **Welcome** — one sentence of what it does + "Works without an account".
2. **Detect** — scan installed games (Steam/Epic/GOG libraries) and GPU; show what was found.
3. **Health check** — admin rights if needed, conflicting overlays, game display mode; green ticks or one-click fixes.
4. **Hotkey** — pick and *test* the toggle hotkey; warn about clashes (Alt+Z NVIDIA, Win+G Game Bar, Shift+Tab Steam, F8 Medal).
5. **Try it now** — "Launch a game and press the hotkey", or a built-in **demo scene** that shows the before/after effect without a game.
6. **Safety defaults shown** — "Pauses automatically in [anti-cheat game list]" / "Pause in fullscreen: ON".
7. **Done** — tray icon pulses once; a small checklist card stays on the dashboard (profile created, hotkey used, first game run).
Time budget: under 3 minutes to step 5.

### 🛡 Security tool
1. Welcome + a one-paragraph **local-only / no-telemetry** promise.
2. Set master secret / create vault → **recovery kit** (save or print; confirm).
3. **Import** or **scan** → show the issues dashboard with real results.
4. **Fix one issue together** (guided), so the score moves in session one.
5. Optional: enable auto-lock, browser extension.

### ⚙ Productivity tool
1. Sign-in optional (or local profile).
2. Pick the global hotkey (test it).
3. Keyboard mini-lesson (3 keys).
4. **Land in real work** — cursor in the first item, or the palette open with "Try typing…".
5. Seed a tutorial project/list that can be deleted in one click.

### ✨ Consumer / cool app
1. Instant visual wow on the first screen (animation, personal data).
2. One personalisation question.
3. Core action as a guest.
4. Celebration + **"Save your progress"** sign-up.
5. Ask for notifications **after** the first win, framed around the user's goal.

### 🎥 Creator / streamer tool
1. Detect OBS/Streamlabs; offer "Copy browser-source URL" or connect via OBS WebSocket.
2. Pick a look (theme/template) — instant on-stream preview.
3. Bind one hotkey or Stream Deck key; test it live in a preview scene.
4. Turn on **stream-safe mode** by default (hides personal info).
5. Done — a small card shows "Add to your next stream".

### 🤖 App with an AI feature
1. The app works fully without AI; AI is introduced at the first moment it helps ("Want me to suggest tags for these notes?").
2. Show what data will be sent, and offer local/BYOK options where relevant.
3. Result appears as a preview with Accept/Reject.
4. Show the usage meter only after the first use, with the reset date.

### 🧱 Roblox game (cross-reference)
Spawn into play within seconds, teach the core loop by doing, give the first reward in under a minute, and offer daily rewards only after the first session ends well — see [[Roblox Audience and Virality]] and [[Game Menus Inventory Shop and Onboarding]].

---

### 🧱 Roblox game — the first 60 seconds, beat by beat (new, 2026-12-01)

Roblox players decide fast and leave with one tap, so the first minute is the whole onboarding. Targets below are recommendations (spec); check your own day-1 retention against [[Engagement Metrics and Benchmarks]].

| Time | Beat | Spec |
|---|---|---|
| 0–5 s | Spawn into play | no menu, no loading wall; character already facing the first objective; HUD shows only currency and one action button |
| 5–15 s | Show, don't tell | a glowing path or `Beam` from the player to the first interactable; one short line ("Plant your first seed") — no paragraphs |
| 15–30 s | First action | the first action succeeds no matter what (free seed, guaranteed hit, starter pet) |
| 30–60 s | First reward | currency pops with sound and count-up; the shop button pulses once ("Buy a better seed") |
| 1–3 min | Second loop | first upgrade bought; the next goal appears (quest tracker top-left) |
| End of session 1 | Return hook | "Your crops finish growing in 10 min" / daily reward preview — the reason to come back, shown before they leave |

**Rules.** Never block play with a modal in the first minute; tutorial steps disappear once done and never repeat for returning players (store a `tutorialStep` in player data); support touch, controller and keyboard prompts from the start ([[Game Input and Readability]]); the server grants every reward ([[Client-Server Architecture and Remote Security]]).

```lua
--!strict
-- Client: point a Beam from the player to the current tutorial target. Not run — check before use.
local Players = game:GetService("Players")
local player = Players.LocalPlayer

local function guideTo(target: BasePart): () -> ()
	local character = player.Character or player.CharacterAdded:Wait()
	local root = character:WaitForChild("HumanoidRootPart") :: BasePart

	local a0 = Instance.new("Attachment"); a0.Parent = root
	local a1 = Instance.new("Attachment"); a1.Parent = target
	local beam = Instance.new("Beam")
	beam.Attachment0, beam.Attachment1 = a0, a1
	beam.Width0, beam.Width1 = 0.6, 0.6
	beam.FaceCamera = true
	beam.TextureSpeed = 1.5                       -- set beam.Texture to an arrow/chevron image asset
	beam.Color = ColorSequence.new(Color3.fromRGB(255, 221, 87))
	beam.Parent = root

	return function()                              -- call when the step completes
		beam:Destroy(); a0:Destroy(); a1:Destroy()
	end
end
```

### 💬 Discord bot — from invite to first value in 3 minutes (new)

| Step | Spec |
|---|---|
| 1. Invite page | request only the permissions the default modules need; explain each in the bot's website or directory listing ([[Discord Bot Security, Permissions and Abuse Prevention]]) |
| 2. Join message | on `guildCreate`, post once in the system channel (or DM the inviter if the bot can't post): what it does in one line, and **one** button: "Run setup" |
| 3. `/setup` | selects and modals choose channels/roles; every step has a sensible default and "Skip"; finish in under 3 minutes |
| 4. First value | the setup ends by *doing* the core job once — posts the ticket panel, the role menu, or a test log entry |
| 5. Proof it works | an ephemeral summary: "Ticket panel posted in #support. Try it yourself." |
| 6. Later | a `/help` that lists only enabled modules; a weekly digest is opt-in |

```js
// discord.js v14 — welcome on join. Not run — check before use.
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, Events, PermissionFlagsBits } from 'discord.js';

client.on(Events.GuildCreate, async guild => {
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('setup:start').setLabel('Run setup').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setLabel('Docs').setStyle(ButtonStyle.Link).setURL('https://example.com/docs'),
  );
  const text = 'Thanks for adding me. I handle support tickets. Setup takes about 2 minutes.';
  const channel = guild.systemChannel;
  const me = guild.members.me;
  if (channel && me && channel.permissionsFor(me).has(PermissionFlagsBits.SendMessages)) {
    await channel.send({ content: text, components: [row] });
  } else {
    const owner = await guild.fetchOwner().catch(() => null);
    await owner?.send({ content: `${text} (in ${guild.name})`, components: [row] }).catch(() => {});
  }
});
```

Full walkthrough: [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]; UX rules: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

### 🧩 Browser extension — install to "aha" on the current tab (new)

1. On install, open one welcome tab (not more) that shows the extension working on a demo page.
2. Ask for optional host permissions only when a feature needs them, with the reason in one line.
3. Pin prompt: a small arrow pointing at the puzzle-piece menu ("Pin me for one-click access").
4. Done when the user has used the main action once on a real page.

```js
// Manifest V3 service worker — open a welcome page once. Not run — check before use.
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === chrome.runtime.OnInstalledReason.INSTALL) {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  }
  // On UPDATE, show a small "What's new" badge instead of opening a tab.
  if (reason === chrome.runtime.OnInstalledReason.UPDATE) {
    chrome.action.setBadgeText({ text: 'new' });
  }
});
```

### ⌨ CLI tool — first run that teaches itself (new)

- `tool` with no arguments prints a 5-line summary and the three most useful commands, not the full help.
- `tool init` asks at most three questions with defaults in brackets, writes a commented config, then runs the main command once.
- Errors include the fix: "No config found. Run `tool init` or pass `--config path`."
- Respect `NO_COLOR`, detect non-interactive terminals, and offer `--yes` for scripts.

---

## What great looks like — onboarding quality bar (new)

| # | Check | Pass |
|---|---|---|
| 1 | Activation event defined and measured | one named event, e.g. "first ticket opened", logged (opt-in) |
| 2 | Time to first value | under 5 min for apps and tools; under 60 s for games; under 3 min for bot setup |
| 3 | No account before value | guest use or local mode for the core action, unless the product cannot work without one |
| 4 | Every step skippable or defaulted | a skip never breaks the product |
| 5 | Permissions in context | asked at the moment of need with a one-line reason |
| 6 | Ends inside real work | cursor in a field, game in play, panel posted |
| 7 | Returning users never see it again | progress stored; "Replay tutorial" in Settings/Help |
| 8 | Works on every input | keyboard, touch and controller prompts where relevant |
| 9 | Copy is short | one line per step; no walls of text |
| 10 | Failure paths designed | what happens if detection, permission or import fails |

## Common AI mistakes when building onboarding

| Mistake | Fix |
|---|---|
| A 5-screen carousel before anything works | delete it; teach by doing in the product |
| Asking for notifications on first launch | ask after the first win, framed around the user's goal |
| Tutorial state kept only in memory | persist the step; returning users skip it |
| One onboarding for every user | branch once on a single question (goal or experience level) |
| Bot posts setup instructions in every channel | one message, in the system channel or a DM to the inviter |
| Extension opens several tabs on install and on every update | one welcome tab on install; a badge on update |
| Treating "account created" as activation | activation is the product's core job done once |

## Metrics to track (opt-in, local where possible)

| Metric | Definition | Why |
|---|---|---|
| Time to activation | install → activation event | The number to shrink |
| Step drop-off | % reaching each onboarding step | Finds the wall |
| Day-1 / Day-7 return | opened again on day 1 / day 7 | Onboarding quality shows here |
| Health-check failures | which checks fail most | Turn top failures into automatic fixes |
| Refund/uninstall within 2 h | Steam refunds, uninstall survey | Steam-specific early warning |

Ask the Superhuman PMF question ("How would you feel if you could no longer use this?") after ~2 weeks of use, never during onboarding.

---

## Anti-patterns

- **The long theatrical tour** before the first useful action (Arc's first run was criticised as long — gk).
- **Login walls for local features** (GeForce Experience — gk).
- **Asking every permission up front.**
- **10-step checklists** nobody finishes; keep 3–5 and auto-tick from real events.
- **Tooltips pointing at everything** — Linear ships none.
- **No path when setup fails** — the "it does nothing" review (Lossless Scaling sample).
- **Notification prompt on first launch** before any value.

## Key takeaways

- Define the activation event, then remove every step that doesn't lead to it.
- Let people **use the product before creating an account**; ask for sign-up as "save your progress".
- **End onboarding inside real work** (blinking cursor, palette open, game running).
- For gaming utilities, a **health check + hotkey test + demo scene** prevents the most common bad reviews and fits inside Steam's 2-hour refund window.
- Ask for permissions and notifications **just in time**, with a reason.
- **Import the incumbent** and **measure the machine** are the two cheapest ways to make first-run feel personal.

## Worked example

### Screen-by-screen first run for a screenshot-and-annotate tray tool (patterns 1, 5, 10, 12, 15, 16, 18)

Window: 640×480 fixed onboarding window, centred on the primary monitor, Mica backdrop, `Skip setup` link top-right on every screen (reruns from Settings → General → *Run setup again*). Activation event: **"first real capture saved or pasted via the hotkey"**. Target time to step 5: under 3 minutes.

| Step | Screen title | Content and controls | Pattern | Data written |
|---|---|---|---|---|
| 1 | "Capture anything in one key" | One sentence, a short looping clip of region-select → arrow → copy at 560×200; line "No account. Nothing leaves this PC unless you share it." Button [Get started] | 1 Value before account | `onboarding.startedUtc` |
| 2 | "We found your setup" | Auto-detected: monitors (name, resolution, scaling %, HDR on/off), GPU encoder for recordings, default save folder. Each row has a green tick or amber warning | 16 Measure the machine | `machine.monitors[]`, `machine.encoder`, `paths.saveDir` |
| 3 | "Bring your old settings?" (only if another capture tool's settings are found) | "Import hotkeys and 2 upload destinations" [Import] [Skip]. After import: "Imported 3, skipped 1 (destination needs sign-in)" | 15 Import the incumbent | `hotkeys[]`, `destinations[]` with `source: "import"` |
| 4 | "Quick check" | Rows: *Print Screen opens Snipping Tool* [Let this app use Print Screen] (opens the Windows setting), *Another capture tool holds Ctrl+Shift+S* [Choose another key], *HDR is on — screenshots may look washed out* (info). Never blocks — "Continue anyway" is always present | 12 First-run diagnostics | `health.lastRun`, `health.issues[]` |
| 5 | "Pick your hotkey" | Hotkey box (focus on load) pre-filled `Ctrl+Shift+S`; "Press it now to test" — when pressed, the region overlay opens over this window. Clash list warns for Win+Shift+S, Win+G, Alt+Z, F8 | 5 Hotkey picker | `hotkeys.capture` |
| 6 | "Try it now" | Two cards: [Capture something real] (closes the window and waits for the hotkey) and [Show me a demo] (5 s clip of annotate → copy) | 2 Land in real work | — |
| 7 | "You're set" | "Copies to clipboard and saves to Pictures\Screenshots" (change link), "Starts with Windows" toggle (default on, explained). [Finish] closes to tray; tray icon pulses once (167 ms × 2) | 10 Smart defaults shown | `startup.enabled` |

**After setup:** the first time the user presses Win+Shift+S or Print Screen instead, a toast (no focus steal, 6 s) appears: "Tip — Ctrl+Shift+S captures with arrows and blur built in" (pattern 18). When the user captures with the app's hotkey, log the activation locally (`activation.atUtc`) and tick the dashboard checklist card: ☐ First capture · ☐ First annotation · ☐ Starts with Windows — the card disappears once all three are ticked.

**Security tool equivalent — a 2FA authenticator (pattern 13 + 9):** Welcome with a local-only promise → set a backup password with a live strength meter (zxcvbn score ≥ 3 required) → **Recovery kit** screen (encrypted backup file plus printable instructions; "I've saved it" checkbox must be ticked) → Import (Aegis JSON, Google Authenticator export QR) → first live code shown with its countdown ring → "3 accounts have no backup codes saved" list → fix one together.

## Pitfalls
- **No activation event defined** → you can't tell if onboarding works. Write it down before designing screens.
- **Empty first screen** (OBS's blank scene) → beginners leave; seed a template or tutorial content.
- **Importing silently** → users don't trust what changed; show "Imported 12 profiles, 2 skipped (why)".
- **Wizard with no "skip"** → power users resent it; always allow skip and rerun from Settings.
- **Hotkey chosen for the user without testing** → clashes with overlays; make them press it once.
- **AI introduced before the app proves itself** → feels like a gimmick; introduce it at the first useful moment.
- **Sign-up required to see the price** → distrust.

## FAQ

**How many onboarding screens is too many?** For a utility, more than 5–7 short screens or more than 3 minutes before the first real use. Every screen must either detect, decide or teach something the user needs in session one.

**Should onboarding be a separate window or inside the main window?** A small separate window works for tray apps (the main window may never open); inside the main window works for full apps. Either way, keep it skippable and rerunnable.

**What is an "activation event" for a background utility?** The first time the app's effect happens in real use — a game profile applied, a real screenshot captured, a clipboard item pasted from history. Measure time to it locally and, if the user opts in, send only the duration.

**Do I ask for admin rights during onboarding?** Only if the core feature needs it, and then just in time with one sentence of why. Hotkeys, tray icons, screen capture and most display or audio APIs don't need elevation; see [[Tray Utilities and Background Helpers Build Guide]].

**How do I onboard users who never open the window?** Teach through a toast at the moment of use (Medal's F8 toast) and through the tray menu's first item. See [[Tray Startup Single Instance and Hotkeys]].

**What's different for a security tool (password manager, 2FA app, file encryptor)?** Add the "serious moment" (recovery kit) and make import the main path; never let users finish setup without understanding that a lost master secret can't be recovered.

**When should I ask for notifications or reviews?** After the first win, never on first launch. Ask for a review only after repeated value (e.g. the 10th game session) — see [[First-Time User Experience]].

**Can onboarding be A/B tested as a solo dev?** Only crudely: compare time to activation and day-7 return between builds. See [[Pricing Experiments and A-B Tests for a Solo Product]].

**How short should a Roblox tutorial be?** Short enough that play never stops: first action in 15–30 s, first reward inside a minute, no modal in the first minute. The guide arrow (Beam) does the teaching.

**Where should a Discord bot put its welcome message?** Once, in the system channel if it can post there; otherwise a DM to the server owner or inviter. Never in every channel.

**Should onboarding be skippable?** Every step, yes — with sensible defaults so skipping never breaks the product. Offer "Replay tutorial" in Settings.

## Unverified / changes fast
- Roblox first-60-seconds timings and the Discord 3-minute setup target are recommendations (spec), not measured benchmarks.
- Code in the new Roblox, Discord, extension and CLI flows was not run.
- Flows marked (gk) — Obsidian, Cursor, Claude Code, Bitwarden, Streamlabs, Medal, G HUB first-run order — are from general knowledge and change with releases.
- Duolingo's "+20% DAU from later sign-up" is secondhand.
- Linear's 2026 onboarding (Linear Agent home) comes from a third-party teardown.
- The worked example's timings, window size and checklist are recommendations (spec), not measured.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — onboarding, welcome and setup-wizard layouts.
- [[UI Component Behaviour Specs - Inputs and Selection]] — hotkey boxes, toggles and pickers used in setup.
- [[Reference Repos - Windows Desktop Apps]] — open-source Windows apps with first-run flows to read (PowerToys OOBE).
- [[Reference Repos - Security and Password Apps]] — Bitwarden and KeePassXC first-run and import code.
- PowerToys OOBE source: https://github.com/microsoft/PowerToys — first-run "Welcome to PowerToys" window per module.
- Raycast Windows getting started: https://manual.raycast.com/windows/getting-started
- Appcues GoodUX onboarding library: https://goodux.appcues.com/

## Sources
- https://create.roblox.com/docs/reference/engine/classes/Beam — Beam properties (not re-checked 2026-12-01)
- https://developer.chrome.com/docs/extensions/reference/api/runtime#event-onInstalled — onInstalled reasons
- https://discord.js.org/docs — Events.GuildCreate, permissions
- https://no-color.org/ — NO_COLOR convention

- https://goodux.appcues.com/blog/duolingo-user-onboarding
- https://taplytics.com/blog/duolingo-ab-test-onboarding
- https://growth.design/case-studies/duolingo-user-retention
- https://www.candu.ai/blog/linear-onboarding-teardown
- https://uxdesign.cc/the-onboarding-linear-built-without-any-ab-testing-b035572ced72
- https://releaselens.pages.dev/blog/saas-onboarding-teardown
- https://manual.raycast.com/windows/getting-started
- https://dev.to/leonwong282/the-beginners-guide-to-raycast-replace-spotlight-in-15-minutes-83g
- https://manual.raycast.com/the-basics
- https://www.macbartender.com/
- https://nvidia.com/en-us/geforce/news/nvidia-app-download-and-features
- https://store.steampowered.com/steam_refunds/
- https://steamcommunity.com/app/993090/negativereviews/
- https://superhuman.com/plans/mail
- https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/
- https://obsproject.com/ — OBS features (checked 2026-11-27)
- https://www.logitechg.com/en-us/innovation/g-hub.html — G HUB games library (checked 2026-11-27)
- https://www.razer.com/synapse-4 — Synapse 3 profile migration (checked 2026-11-27)
- https://streamlabs.com/ultra — free overlays and widgets (checked 2026-11-27)

## Related
- [[App Teardowns MOC]] · [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]] · [[Delight and Polish Details]]
- [[Retention Onboarding and Push]] · [[First-Time User Experience]] · [[Game Menus Inventory Shop and Onboarding]]
- [[Paywalls and Upgrade Prompts in Desktop Apps]] · [[App Idea Evaluator]]
- [[AI App Teardowns]] · [[Creator and Streaming Tool Teardowns]] · [[Peripheral and Hardware Suite Teardowns]]
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Your First Roblox Game in a Weekend]] · [[Sleek Mobile App UI References]]
