---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, feature-ideas]
source: claude-chat
cssclasses: [sec-teardowns]
type: reference
summary: "Bank of ~315 reusable app features (incl. 34 from 2025–2026 launches and ~80 premium/sticky features for games, Roblox, Discord bots, security, productivity and consumer apps in section 14) taken from 50+ torn-down apps, each with why it keeps users, effort, fit, example app, data model, UI sketch and anti-patterns, plus monetisation models and starter packs per app type."
use-when: ["starting any new app, tool, website or game and picking features", "planning v1 vs v1.x vs v2 scope", "looking up the data model or UI sketch for a common feature", "choosing a monetisation model", "checking a feature for known anti-patterns before building it"]
level: intermediate
stack: [windows, csharp, dotnet, wpf, winui3, tauri, electron]
---

# Feature Ideas Bank

> [!summary] TL;DR
> - Start every app with the **power-user spine**: global hotkey → command palette → per-item actions → profiles → themes (sections 1–2). All are S–M effort and appear in nearly every loved app.
> - Add **one habit loop** (streak + freeze, or a score to clear — section 3) and **one share loop** (share card, recap, share code — section 4).
> - Long-term retention comes from **community content** (section 5): plan a versioned JSON preset format and a one-file package from v1.
> - Always-on tools need **trust features** (section 7): pause in fullscreen, disable for an hour, optional account, clean uninstall, setup diagnostics.
> - New in this pass: **AI features** (section 11) and **creator/streaming features** (section 12), plus ~45 extra rows across sections 1–10.
> - Monetise **limits, cloud, cosmetics and usage pools** (section 10); never take away a free feature users love.
> - **New 4 (2026-12-01):** section 14 adds ~80 premium and sticky features from game, Roblox and Discord-bot teardowns and premium-feel apps, tagged G/S/P/C plus **D = Discord bots**, with build notes, a streak-with-freeze snippet and a pick-by-product table.
> - **New 3 (2026-11-28):** section 13 adds 34 features from 2025–2026 apps — agent step lists, plan mode and checkpoints, ask-this-page sidebars, audio overviews, starter packs, custom feeds, performance overlays, passkey exchange — plus a worked example and FAQ.

## Use this note when
- You are starting a new app or game and want a proven feature list instead of inventing one.
- You need a data model, UI sketch or pitfall list for a common feature.
- You are scoring an idea with [[App Idea Evaluator]] (section C uses this bank).
- **Read instead:** the teardown notes for *why* an app works ([[Productivity and Launcher Teardowns]], [[Gaming and Social App Teardowns]], [[Consumer and Cool App Teardowns]], [[Paid Utility Teardowns]], [[Gaming Companion and Creator Economy Teardowns]], [[AI App Teardowns]], [[Peripheral and Hardware Suite Teardowns]], [[Creator and Streaming Tool Teardowns]]); [[UI Patterns That Keep Users]] for layout specs; [[Dark Patterns and Ethical Monetization]] before adding streaks, currencies or loot-like mechanics.

The go-to list when starting a new app. Each feature comes from a real app torn down in the notes above. For the psychology behind them see [[Retention Mechanics That Work]] and [[Core Loops, Progression and Rewards]]; for what users complain about in reviews see [[App User Preferences and Reviews]].

**Effort:** S = a day or two · M = about a week · L = several weeks / needs a backend.
**Fits:** 🎮 G = games and gaming tools (Roblox, Godot/Unity indie games, gaming utilities) · 🛡 S = security and privacy tools (2FA apps, file encryptors, password managers) · ⚙ P = productivity (desktop and tray tools, CLI tools, browser extensions, web apps/SaaS) · ✨ C = consumer and community (mobile apps, social apps, Discord bots and communities). Section 14 also uses **D = Discord bots** on its own.
Effort ratings are estimates for one solo developer, not measured. **New** = added in the first Nov 2026 deepening pass; **New 2** = added in the 2026-11-27 AI-reference pass; **New 3** = added on 2026-11-28 from 2025–2026 launches (section 13).

## Section index

| § | Section | Use it for | Psychology it leans on |
|---|---|---|---|
| 1 | Speed and control | Launchers, tools, any keyboard-first app | Doherty threshold, Hick's law, habit |
| 2 | Personalisation and identity | Every app; the cheapest retention | IKEA effect, autonomy, identity |
| 3 | Habit and progress | Consumer apps, learning, security scores | Loss aversion, goal-gradient, endowed progress |
| 4 | Social and sharing | Growth without ads | Social currency, reciprocity, social proof |
| 5 | Community and content | Long-term retention | Variable reward, status, collection |
| 6 | Onboarding and discovery | Activation in session one | Reduced friction, commitment |
| 7 | Trust, safety and data | Security tools, always-on utilities | Trust, autonomy, risk reduction |
| 8 | Ambient and system integration | Tray/overlay/widget apps | Mere exposure, reduced effort |
| 9 | Delight and polish | Everything users screenshot | Peak-end rule, delight |
| 10 | Monetisation hooks | Choosing a paid line | Anchoring, loss aversion at limits |
| 11 | AI features (New 2) | Adding AI where context already lives | Labour saved, labour illusion |
| 12 | Creator and streaming features (New 2) | Tools for streamers and clip makers | Social reward, identity |
| 13 | Features from 2025–2026 apps (New 3) | Agents, AI browsers, community feeds, handheld/gaming platform features, passkey exchange | Autonomy, trust, social proof, novelty |
| 14 | Premium and sticky features by product type (New 4) | Games and Roblox, Discord bots, security, productivity, consumer apps; premium feel | Loss aversion, scarcity, collection, social proof, competence |

**How each section works:** the first table is the feature list (what, why, effort, fit, example). The second table, **Build notes**, gives for each feature: the data model, a UI sketch in words, and pitfalls — with **⚠ Anti-pattern** where there's a known way to get it wrong. Stack hints assume a Windows desktop app in C#/.NET 8 + WPF/WinUI 3 (Raycast's Windows shell uses .NET 8/WPF) or Tauri/Electron; adapt as needed.

---

## 1. Speed and control

| Feature                              | What it is                                                             | Why it keeps users                                                             | Effort | Fits    | Example                                                                                     |
| ------------------------------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------ | ------- | ------------------------------------------------------------------------------------------- |
| Command palette                      | Ctrl/Cmd+K (or P) overlay that searches every action, setting and item | Speed; users never hunt menus, and every new feature is instantly discoverable | M      | G S P C | Raycast, Linear, Obsidian, Arc                                                              |
| Global hotkey summon                 | One system-wide shortcut opens the app instantly                       | Becomes muscle memory → habit                                                  | S      | G S P   | Raycast (⌥Space default on Mac), Flow Launcher (Alt+Space), Command Palette (Win+Alt+Space) |
| Prefix commands                      | Typed prefixes switch mode (`>` run, `??` web, `$` settings, `=` calc) | Power users get faster without new UI                                          | S      | P G     | PowerToys Command Palette                                                                   |
| Per-result action menu               | Ctrl+K on a selected item shows its actions                            | Depth without clutter                                                          | S      | P S     | Raycast, Command Palette                                                                    |
| Number shortcuts on results          | Alt+1…9 runs the nth item (Alt+Shift+1…9 selects only)                 | Fastest possible repeat actions                                                | S      | P G     | Command Palette                                                                             |
| Customisable keybindings             | Users rebind every shortcut; hint keys shown in menus                  | Personal + accessibility; switching cost rises                                 | M      | G P     | Raycast hotkeys/aliases, FancyZones                                                         |
| Type-anywhere search                 | Start typing in the main window and search opens                       | Zero-learning speed                                                            | S      | P C     | Things Type Travel                                                                          |
| Natural-language input               | "tomorrow 5pm", "Sat" parsed into dates/settings                       | Speed of capture                                                               | M      | P       | Things Jump Start, Todoist Quick Add                                                        |
| Sub-100 ms response target           | Treat latency as a feature; measure it                                 | Speed is what loyal users name first                                           | M      | All     | Superhuman (<50 ms), Everything                                                             |
| Instant search index                 | Real-time indexed search of files/items                                | Trust + speed                                                                  | L      | P S     | Everything (USN Journal)                                                                    |
| Quick-entry mini window              | Tiny floating window for capture from any app                          | Low friction entry                                                             | S      | P C     | Little Arc, Raycast Notes                                                                   |
| Run as admin shortcut                | Ctrl+Shift+Enter to elevate                                            | Power-user trust on Windows                                                    | S      | S P     | Command Palette                                                                             |
| Shareable command links / deep links | URL or `app://` link that runs a command                               | Scripts, docs and friends can trigger features                                 | S      | P G     | Command Palette "Copy command link"                                                         |
| CLI / scripting API                  | Command-line or local API to control the app                           | Streamers, power users, automation glue                                        | M      | G S P   | Lively, FancyZones CLI                                                                      |
| **New:** Bookmarks with placeholders | Saved URL/command with `{query}` filled in inline                      | Users build their own mini-tools                                               | S      | P G     | Command Palette Bookmarks                                                                   |
| **New:** Compact mode                | Search-only box that expands only when results need room               | Feels light; never blocks the screen                                           | S      | P G     | Command Palette, Raycast Compact Mode                                                       |
| **New 2:** Visual workflow builder   | Chain triggers → inputs → actions as nodes                             | Users build their own tools (IKEA effect)                                      | L      | P G     | Alfred Workflows                                                                            |
| **New 2:** Snippets / text expansion | Keyword expands into saved text                                        | Dozens of tiny daily wins                                                      | S      | P S     | Raycast Snippets, Alfred                                                                    |
| **New 2:** Clipboard history         | Searchable list of past copies with a size/time cap                    | Constant utility; free-tier time limit is a clean paid line                    | S–M    | P       | Raycast (3 months free)                                                                     |
| **New 2:** Profile hotkey slots      | Ctrl+Alt+1…5 jumps to profile N                                        | Fastest preset switching                                                       | S      | G P     | MSI Afterburner profile slots (gk)                                                          |
| **New 2:** Studio/preview mode       | Preview a change before it goes live; apply with one key               | Safe experimentation                                                           | M      | G C     | OBS Studio Mode                                                                             |
| **New 2:** Import from the incumbent | One-click import of a competitor's settings/keybinds                   | Removes switching cost                                                         | M      | All     | Cursor (VS Code import, gk), Razer Synapse profile migration                                |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Command palette | `Command{id, title, keywords[], icon, action, shortcut?, context?}` registry + `usage{command_id, count, last_used}` for ranking | Centred borderless window, search field on top, ~8 visible rows, footer of key hints, Ctrl+K opens per-item actions | Rank by fuzzy score × recency × frequency, or it feels dumb. ⚠ Registering only *some* features — every setting and action must be in it |
| Global hotkey | `settings.hotkey = {mods, vk}` | Hotkey recorder control in onboarding and settings | `RegisterHotKey` fails silently if taken — detect and offer alternatives. ⚠ Defaulting to a combo games use (Alt+Z, Ctrl+Shift+S…) |
| Prefix commands | `Provider{prefix, query(text)}` | Show a "mode chip" in the search field when a prefix is active | Document prefixes in the empty state, not just docs |
| Per-result action menu | `Action{title, shortcut, handler}` per result type | Popover anchored to the selected row | Keep Enter = primary action always; don't reshuffle |
| Number shortcuts | none (positional) | Small "Alt 1" chips on the right of the first 9 rows | Positions must be stable while typing pauses, or users hit the wrong item |
| Custom keybindings | `keymap{action_id → chord}` JSON, user overrides layered on defaults | Settings table: action, current key, "record", reset | Detect conflicts; show OS-reserved combos as unavailable |
| Type-anywhere search | none | Any printable key with no focused input → focus search with that char | Exclude when a text box or game has focus |
| Natural-language input | parse → `{date, time, recurrence, tags}` | Highlight the parsed token inline as you type | Use a library (Chrono / Microsoft.Recognizers.Text); always let users undo a parse. ⚠ Silent wrong parses |
| Sub-100 ms target | perf log: `{action, input_ts, paint_ts}` | Hidden debug overlay with last 20 timings | Measure input-to-paint, not function time; cache first, network later |
| Instant search index | names-only index in memory + persisted snapshot | Results as you type | Don't build one first — use Everything SDK / Windows Search |
| Quick-entry mini window | 
otes{id, text, created, source_app}` | 400×120-ish floating box, Enter saves, Esc discards | Save on blur too; never lose a capture |
| Run as admin | none | Ctrl+Shift+Enter + a shield icon | Elevation means a UAC prompt; explain it |
| Deep links | `app://command/<id>?args` | Right-click → "Copy link" | Validate args; a link from the web must never run something destructive without confirmation |
| CLI / API | single-instance app + named pipe | `app.exe set-profile gaming` | Version the CLI contract; scripts break silently |
| Bookmarks with placeholders | `Bookmark{name, template, placeholders[]}` | Prompt inline in the palette, not a dialog | Escape placeholder values when building URLs/commands |
| Compact mode | `settings.open_style = compact|full` | 56-px-tall box; Down/Tab expands | Animate height ≤167 ms or it feels laggy |
| Workflow builder | `Workflow{nodes[{id, type, config}], edges[{from, to}]}` JSON, exportable | Canvas with node palette; "Run" button with per-node log | Ship 10 good templates first; ⚠ a blank canvas nobody understands |
| Snippets | `Snippet{keyword, body, placeholders[]}` | List + editor; `{clipboard}`, `{date}` placeholders | Keyboard hooks can trip antivirus — use documented APIs; skip password fields |
| Clipboard history | SQLite `clips{id, ts, type, text?, blob?, source_app}` with cap | Palette-style list with previews; pin items | Respect `ExcludeClipboardContentFromMonitorProcessing`; ⚠ storing copied passwords |
| Profile hotkey slots | `slots[1..5] → profile_id` | Numbered chips in the tray menu | Show a toast on switch; detect hotkey conflicts |
| Studio/preview mode | staged settings `{pending, live}` | Split preview "before/after" + Apply / Discard | Auto-revert after N seconds if not confirmed (like Windows display changes) |
| Import from incumbent | per-competitor parser → your schema | "Import from X" in onboarding | Parse defensively; report what couldn't be imported; respect licences |

## 2. Personalisation and identity

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Themes / skins | Light, dark, accent and full theme packs | Identity; "my app looks like mine" | S–M | All | Discord colour themes, Flow Launcher, Obsidian |
| 3-variable theme generator | User picks base, accent, contrast; app generates a full palette (LCH/OKLCH) | Custom themes that never look broken; accessibility for free | M | All | Linear (98 variables → 3) |
| Backdrop effects | Mica/acrylic/glass, background images | Modern feel on Windows 11 | S | G P C | Command Palette |
| Custom app icon | Pick alternate app/taskbar icon | Cheap identity perk, good for paid tier | S | C G | Discord Nitro Basic |
| Profiles / presets | Saved bundles of settings (per game, per task, per context) | Set once, reuse forever → lock-in | M | G S P | Lossless Scaling Game Profiles, Bartender Profiles |
| Per-app / per-game rules | Settings auto-apply when a given app is focused | Feels magical, removes daily fiddling | M | G P | Wallpaper Engine, Lively, vibranceGUI |
| Context triggers | Switch profile on battery, Wi-Fi, meeting, game launch | "It knows what I need" | M | G S P | Bartender Triggers |
| Layout editor | Drag-to-design zones/panels/widgets | Users build their own setup | L | G P | FancyZones |
| Pinned / favourites home | Users pin top actions to a home screen or shelf | Personal shortcut layer | S | All | Command Palette Pin to Home + shelf |
| Profile cosmetics | Frames, banners, badges, animated avatars, nameplates | Identity; top-selling paid items in gaming | M–L | G C | Discord, Steam Points Shop, Medal Premium |
| Per-site / per-item overrides | Custom CSS/rules for a specific target | Deep ownership | M | P | Arc Boosts |
| Spaces / workspaces with colour | Separate contexts, each colour-coded | Instant orientation, organisation | M | P C | Arc Spaces |
| Supporter badge | One-time "supporter" purchase giving a badge/early access | Identity + revenue from fans | S | All | Obsidian Catalyst |
| **New:** Interface size setting | One slider scales the whole UI | Accessibility + taste on high-DPI and handheld screens | S | All | Raycast Interface Size |
| **New:** Custom notification sound | Pick the sound for your app's alerts | Tiny identity perk, good Pro item | S | G C | Medal Premium clip sound |
| **New 2:** RGB / lighting sync | App state drives keyboard/mouse/room lighting | Setup looks unified; gamer identity | M | G | Logitech LIGHTSYNC, Razer Chroma, Wallpaper Engine |
| **New 2:** Hidden second layer | Hold one key to reveal a second set of bindings/actions | Doubles value for power users | M | G P | Razer Hypershift |
| **New 2:** Page / item cosmetics | Emoji, cover image or colour per item | Cheap ownership | S | P C | Notion page icons and covers |
| **New 2:** Font and density choice | Pick font (sans/serif/mono) and compact/comfortable density | Taste + accessibility | S | P | Notion page fonts, Linear density |
| **New 2:** Interface follows OS standards | Respect Windows accent, Dynamic Lighting, dark mode, HDR | Feels native; cooperates with other apps | S–M | All | G HUB Dynamic Lighting, Command Palette |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Themes | `Theme{id, name, tokens{bg, surface1..3, text, text_muted, accent, danger…}}` JSON | Gallery with live preview tiles | Use semantic tokens, never raw colours in components. ⚠ Shipping themes that fail contrast |
| 3-variable generator | inputs `{base, accent, contrast 0–100}` → tokens computed in OKLCH | Three pickers + live preview of a real screen | Clamp chroma for neutrals; compute text colours to meet WCAG 4.5:1, scaled by contrast |
| Backdrop effects | `settings.backdrop = none|mica|acrylic|image` | Dropdown with preview | Mica only on Win 11; fall back cleanly on Win 10. Images hurt text contrast — add a scrim |
| Custom app icon | `settings.icon_id` | Grid of icons | Windows taskbar icon changes need a shortcut/AppUserModelID update; test pinned shortcuts |
| Profiles | `Profile{id, name, colour, settings{}, triggers[]}` | List with colour dot, "Duplicate", hotkey | Store as diff from defaults so new settings inherit. ⚠ Profiles that silently drift when defaults change |
| Per-app rules | `Rule{match: exe|title_regex, profile_id, priority}` | "Add from running apps" picker | Poll foreground ~500–1000 ms or use `SetWinEventHook(EVENT_SYSTEM_FOREGROUND)`; debounce. See [[Game Detection and Per-Game Profiles]] |
| Context triggers | `Trigger{type: power|wifi|process|focus|time, params, profile_id}` | "When … then …" sentence builder | Hysteresis to stop flapping; show "why this profile is active" |
| Layout editor | relative rects (0–1) per zone | Grid split/merge + canvas mode, keyboard support (arrows 10 px, Ctrl 1 px as FancyZones) | Relative coords survive resolution change; per-monitor layouts |
| Pinned home | `pins[{command_id, order}]` | Shelf with drag-reorder, Alt+1…9 | Empty shelf shows a tip on how to pin |
| Profile cosmetics | `Item{id, type, rarity, asset}`, `Entitlement{user, item, source}` | Profile preview with "try on" | Needs accounts + server for anything others see. ⚠ Selling power, not looks |
| Per-item overrides | `Override{target_pattern, css|rules}` | Editor with live preview | Sandbox user scripts |
| Spaces with colour | `Space{id, colour, items[]}` | Coloured frame/tray tint | Colour-blind safe: pair colour with name/icon |
| Supporter badge | licence flag `supporter=true` | Badge in About + profile | Deliver it instantly; fans notice |
| Interface size | `settings.ui_scale 0.8–1.5` | Slider with live preview | Test layouts at extremes; text must not clip |
| Custom notification sound | `settings.sound_id` | List with play buttons | Respect system mute and a master app-sound toggle |
| RGB sync | `LightingRule{state, colour, effect}`; device list from OpenRGB/vendor SDK | Toggle per device + colour per profile | Many SDKs; start with OpenRGB or Windows Dynamic Lighting; ⚠ firmware writes without safeguards |
| Hidden second layer | `keymap.layers[0..1]` | Hold-key indicator in the corner | Never trap users in layer 2; release always returns |
| Item cosmetics | `item.icon`, `item.cover_url`, `item.colour` | Hover "Add icon / Add cover" | Cap image size; local cache |
| Font and density | `settings.font_family`, `settings.density` | Two dropdowns with live preview | Test both densities at 150% scaling |
| OS standards | read `UISettings` accent/theme; subscribe to changes | No UI — it just matches | Re-apply on theme change without restart |

## 3. Habit and progress

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Daily streak | Count of consecutive active days | Habit + loss aversion | S | C P G | Duolingo, Todoist |
| Streak freeze / forgiveness | Token that protects one missed day | Prevents quitting after a miss (Duolingo: +0.38% DAU) | S | C P G | Duolingo |
| Milestone celebrations | Big animation at 7 / 30 / 100 / 365 days | Delight (Duolingo: +1.7% 7-day retention) | S–M | C P G | Duolingo phoenix Duo |
| Points + levels | Points for actions, named levels | Progression; reward useful behaviours | M | P C G | Todoist Karma (8 levels) |
| Daily / weekly goals | User-set target per day/week | Personal commitment | S | P C | Todoist |
| Quests / challenges | Small timed tasks with rewards | Gives a reason to open today | M | G C | Duolingo Quests, Discord Quests, Medal quests |
| Achievements / badges | Unlockables with rarity % | Collection + mastery | M | G C S | Steam, Duolingo badges |
| Leagues / weekly leaderboard | Grouped with similar users, weekly reset, promote/demote | Fresh competition every week; can be turned off | L | C G | Duolingo Leagues |
| Personal stats dashboard | Graphs of your own usage/results | Mirror effect; people love their numbers | M | All | Todoist graphs, Strava |
| Progress pies / bars | Visual completion per project/task | Small dopamine, clear next step | S | P | Things |
| Security score / issues checklist | Count of issues to fix with one-click fixes | Turns anxiety into progress | M | S | 1Password Watchtower |
| Earn-only currency | Points earned by activity, spent on cosmetics | Engagement reward without pay-to-win | L | G C | Discord Orbs, Steam Points |
| **New:** "Done" reward screen | A calm, beautiful screen when a list hits zero | Closure; a reason to finish | S | P S | Superhuman Inbox Zero (gk) |
| **New:** Savings counter | Running total of value delivered ("2 h saved", "1,240 FPS gained", "37 threats blocked") | Justifies the price every time it's seen | S | G S P | common pattern (gk) |
| **New 2:** Weekly league reset | Rankings restart every week | Fresh-start effect; losers come back | L | C G | Duolingo Leagues (Sunday reset) |
| **New 2:** Segment / personal records | "Fastest ever on this route/game/task" | Competing with your past self | M | G C | Strava segments PRs |
| **New 2:** Evolving badge | A badge that upgrades with tenure or activity | Long-term identity | S | G C | Medal Premium evolving badge |
| **New 2:** Today / This Evening split | Plan split into now and later | Matches real days; calm | S | P | Things 3 |
| **New 2:** Scheduled tasks | User schedules a job for later ("every Monday 9:00") | The app works while you're away | M | P | ChatGPT and Claude scheduled tasks |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Daily streak | `streak{count, last_active_local_date}` | Flame/number in header; tooltip with best streak | Use local date, handle DST/time-zone travel; define "active" as a meaningful action |
| Streak freeze | `freezes_available 0–2`, `freeze_used_dates[]` | Shield icon next to streak | Auto-apply; tell the user next day. ⚠ Selling freezes aggressively — guilt economy |
| Milestones | `milestones_shown[]` | Full-screen, skippable, ≤3 s, ends with Share | Show once per milestone; respect reduced motion |
| Points + levels | append-only `events{ts, type, value}`; `rules{type → points}` | Level badge + progress bar to next | Recompute from events so you can rebalance. ⚠ Points for opening the app (rewards nothing useful) |
| Goals | `goal{period, target, metric}` | Ring that fills; editable inline | Let users lower goals without shame |
| Quests | `Quest{id, criteria, reward, starts, ends}`, `progress{quest_id, value}` | Card with progress bar and countdown | Server-driven if rotating; ⚠ sponsored quests that feel like ads (Discord criticism) |
| Achievements | `Achievement{id, name, icon, criteria, hidden}`, `unlocks{id, ts}` | Grid with locked silhouettes, rarity % if telemetry exists | Rarity needs opt-in stats; never fake it |
| Leagues | server: `league{tier, week, members[]}` | Ranked list, promote/demote zones coloured | Needs ~30 similar users per group; offer opt-out |
| Stats dashboard | aggregated from `events` | 3–4 big numbers + one chart | Local-first by default; see [[Delight and Polish Details]] for empty-state charts |
| Progress pies | derived | 16–20 px ring next to item | Don't animate every repaint, only on change |
| Security score | `Issue{type, severity, item_ref, fix_action}` | Categories with counts, each opens a fix list | Compute locally; never upload secrets. ⚠ Fear-mongering scores that never reach 100 |
| Earn-only currency | signed local ledger or server ledger | Balance chip + shop | Not tradeable, not buyable, or it becomes a gambling/regulatory issue |
| Done reward | none | Full-pane illustration + one line + "undo" | Rotate imagery so it stays fresh |
| Savings counter | sum from `events` | Small number in tray tooltip / dashboard | Be honest; inflated numbers destroy trust (especially security/perf — see [[Performance Tweaks - Real vs Placebo]]) |
| Weekly league | server: `league{week, tier, members[30]}` | Ranked list with promote/demote zones | Needs a server and enough users; offer opt-out |
| Personal records | `record{metric, context_id, value, ts}` | "New record!" toast + history chart | Compare like with like (same game, same settings) |
| Evolving badge | `badge_level = f(tenure_days, events)` | Badge art with 3–5 stages | Never downgrade a badge |
| Today/Evening split | `item.when = today|evening|later` | Two sections in one list | One tap to move between them |
| Scheduled tasks | `Schedule{cron, action, last_run, next_run}` | "Run every…" sentence builder | Run missed jobs on wake, once; show last-run status |

## 4. Social and sharing

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Year-in-review recap | Story-style slides of a user's year | Identity + free viral marketing | M | All | Spotify Wrapped (200M+ engaged in 24 h in 2025), Steam Replay, Strava |
| Recap quiz slide | "Guess your top X" interactive slide | Keeps people watching to the end | S | C G | Spotify Top Song Quiz |
| Badge for viewing recap | Profile badge for completing the recap | Reason to open it | S | G C | Steam Replay badge |
| Shareable cards | Auto-generated square/story image of an achievement or stat | Users advertise you | S | All | Duolingo streak card, Spotify, Strava |
| Share privacy toggle | Public / friends / private for shared pages | Trust; more people share | S | All | Steam Replay |
| Instant share link | One click to upload and copy a link | Spreads the app with every share | M | G P | Medal, CleanShot Cloud, ShareX |
| Watermark on free exports | Small logo on free-tier output, removed on paid | Free users market you; clear upgrade reason | S | G C | Medal |
| One-tap kudos / reactions | Lightweight appreciation on shared items | Social reward loop | M | C G | Strava kudos (14B in 2025), BeReal RealMojis |
| Friend streaks / friend quests | Shared goal with a friend | Social accountability | M | C G | Duolingo |
| Blend / compare with a friend | Merge or compare two users' data | Invites a friend in | M | C G | Spotify Blend |
| Random daily prompt | One daily notification at a random time with a short window | Scarcity and a shared moment | M | C | BeReal |
| Fan / percentile rank | "You're in the top X% of users for Y" | Identity, bragging | M | C G | Spotify Fan Leaderboard, Steam achievement % |
| **New:** Invite links | Link that drops a friend straight into your shared space | Distribution through friends | S–M | G C | Discord server invites |
| **New:** Setup/config share code | Short code or link that imports someone's preset | Shares spread the app *and* the preset | S | G P | common in gaming tools (gk) |
| **New 2:** Share-screenshot button | Captures the user's setup (desktop, overlay, profile) ready to post | The setup screenshot *is* the advert | S | G C | Rainmeter culture, Wallpaper Engine (gk) |
| **New 2:** Audience-action alerts | Celebrate *the user's* followers/viewers/teammates on screen | Every social action becomes a reward | M | C G | Streamlabs Alert Box |
| **New 2:** Dual-format export | Export horizontal and vertical (9:16) at once | Reach short-video platforms for free | M | C G | Streamlabs Dual Output |
| **New 2:** Group recap / party | Recap compared with friends in one session | Social viewing of a solo feature | M | C | Spotify Wrapped Party |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Recap | `events` → yearly aggregates | 6–10 full-screen slides, tap/arrow to advance | Eligibility threshold; real stats first. ⚠ AI filler replacing stats (Wrapped 2024) |
| Quiz slide | 3–4 options incl. correct | Big buttons, reveal animation | Keep it to one quiz; more feels like homework |
| Recap badge | `badges{recap_2026}` | Badge in profile/About | — |
| Share cards | template + data → PNG | Preview with "Copy image" / "Save" | Render 1080×1080 and 1080×1920; include app name subtly. ⚠ Leaking sensitive data (paths, usernames) on cards — especially for security tools |
| Privacy toggle | `visibility enum` | Segmented control on the share sheet | Default to private or friends |
| Share link | `upload{id, owner, expires?, views}` | Toast "Link copied" with Open/Undo | Presigned uploads; rate-limit; abuse reporting |
| Watermark | flag on export | Small corner logo, 30–50% opacity | Make it tasteful; an ugly mark makes users hate you, not upgrade |
| Kudos | `reaction{user, item, type}` unique | Heart/fist button with count | Batch notifications |
| Friend streaks | `pair_streak{a, b, count}` | Two avatars + flame | Needs accounts; let either leave quietly |
| Blend/compare | two aggregates → overlap | Venn or side-by-side | Consent from both users |
| Random daily prompt | `prompt{date, time, window_min}` | Notification + countdown chip | Quiet hours; one per day max |
| Percentile rank | needs population stats | "Top 3%" pill | Only with opt-in telemetry; don't invent |
| Invite links | `invite{code, space_id, uses, expires}` | "Copy invite" button, web fallback page | Expiry + revoke; spam control |
| Share code | base64url of compressed JSON preset (+ version + checksum) | "Copy code" / "Paste code" fields | Validate and sandbox on import; version the schema |
| Share screenshot | capture + optional blur of taskbar/username | Button in tray menu → preview → Copy/Save | Blur personal info by default (taskbar clock, username, paths) |
| Audience alerts | `AlertRule{event, sound, animation, min_amount?}` | Browser-source page the user adds to OBS | Rate-limit and queue alerts; filter abusive names |
| Dual-format export | two render targets from one timeline | Checkbox "Also export vertical" | Safe-area guides for 9:16 crops |
| Group recap | aggregates from consenting friends | Shared session with turns | Consent from every participant; no hidden comparisons |

## 5. Community and content

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Community gallery / workshop | Users publish and subscribe to presets, themes, skins | Endless fresh content you didn't build | L | G P C | Steam Workshop, Wallpaper Engine |
| Extension / plugin store | Third-party extensions in-app | Ecosystem lock-in, community marketing | L | P G | Raycast Store, Obsidian, Flow, Command Palette, Decky Loader |
| Template gallery | Ready-made setups to start from | Fast time-to-value | M | P C | Notion, CapCut, Clipchamp |
| Creator editor | Built-in tool to make shareable content | Turns fans into creators | L | G C | Wallpaper Engine editor |
| Import/export JSON configs | Settings as a file users can share | Cheap community sharing without a backend | S | G S P | FancyZones custom-layouts.json |
| Paid creator marketplace | Creators sell templates; you take a cut | Revenue + creator motivation | L | P C | Notion Marketplace |
| Showcase page | Site page of user setups | Inspiration and social proof | S | G C | Rainmeter desktop showcase |
| Auto-update subscribed content | Subscribed items update silently | Trust; no maintenance chores | M | G | Steam Workshop |
| **New:** One-file package format | A validated package (zip + manifest + licence) that installs on double-click | Sharing works anywhere (Discord, DeviantArt, forums) | S–M | G P | Rainmeter `.rmskin` |
| **New:** Content rating filter | Everyone / Questionable / Mature rating with safe default | Keeps the app usable in shared spaces and on stream | S | G C | Wallpaper Engine Workshop (top complaint is NSFW content) |
| **New:** Widget SDK for overlays | Third parties build pinnable widgets for your overlay | Ecosystem without you building every widget | L | G | Xbox Game Bar widget store |
| **New 2:** Icon and profile packs | Sell or give away icon sets and ready-made profiles | Cheap content; looks great instantly | S–M | G P | Elgato Marketplace |
| **New 2:** Mods/themes for the app itself | Community CSS/themes that restyle your UI | Identity; community | M | P C | Zen Mods, Obsidian themes, Decky CSS Loader |
| **New 2:** Scripting hooks (Lua/Python) | Users script your app's events | Power users extend it for free | M | G P | OBS scripts, Rainmeter Lua |
| **New 2:** Creator stats | Subscriber/download counts and trending list for creators | Pays creators in status when there's no money | M | G C | Steam Workshop, Wallpaper Engine |
| **New 2:** Creator tip/Patreon link field | Creators link their own payment page | Motivation without you running payments | S | G C | Wallpaper Engine creators (3p) |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Gallery / workshop | `Item{id, author, version, rating, tags, downloads, file_url, preview}`, `subscription{user, item}` | Grid, filters top, preview on hover, properties panel right | Moderation and DMCA process from day one; Steam Workshop does this for you if you sell on Steam |
| Plugin store | `Plugin{id, version, min_app_version, permissions[]}` | Store tab + "installed" list with update badges | Isolate plugins (separate process, JSON-RPC); permissions shown before install. ⚠ Core features living only in plugins (Obsidian complaint) |
| Template gallery | `Template{id, name, preview, payload_json}` | Cards; "Use template" | Templates must work offline |
| Creator editor | your content format | Visual editor + "Publish" | Ship the format docs first; editors are L |
| JSON configs | `{schema_version, ...}` | Export/Import buttons | Migrate old schema versions; never crash on unknown keys |
| Paid marketplace | payouts, tax, refunds | Price field on publish | You become a merchant of record — L, legal work (see [[Legal and Ops for Indie Software]]) |
| Showcase page | static site from submissions | Masonry grid | Ask permission to feature |
| Auto-update content | `installed_version` vs remote | Silent, with "updated" badge | Let users pin a version |
| Package format | zip + `manifest.json{name, author, version, licence, min_app}` + checksum | Double-click → install dialog with preview + licence | Reject plain renamed zips (Rainmeter's rule) so broken uploads fail early; scan paths for zip-slip |
| Rating filter | `rating enum` on each item, user `max_rating` | Filter chip; Mature hidden by default | Creator self-rating + report button + review queue |
| Widget SDK | `Widget{id, size, pinnable, click_through}` | Overlay menu → widget list → pin | Stable API surface; widgets must not hurt game FPS; see [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| Icon/profile packs | `Pack{id, type: icons|profiles, items[], licence}` | Gallery tab with "Install pack" | Licence field mandatory; check icon rights |
| App mods/themes | CSS variables or theme tokens exposed as an API | "Themes" tab + "Open themes folder" | Only expose tokens, not internals, or every update breaks mods |
| Scripting hooks | `on(event, handler)` in a sandboxed Lua/JS runtime | Script manager with enable/disable and log | Sandbox file/network access; time-limit scripts |
| Creator stats | `item.subscribers`, `item.trend_score` | Creator dashboard + "Trending" sort | Count unique users; resist fake-install gaming |
| Tip link field | `item.support_url` (allow-listed domains) | Small "Support the creator" link | Allow-list domains (Patreon, Ko-fi) to stop phishing |

## 6. Onboarding and discovery

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Onboarding checklist | 3–5 starter tasks with ticks | Gets users to the "aha" fast | S | All | Common SaaS pattern (see [[Retention Onboarding and Push]]) |
| Reward learning power features | Points/badges for using reminders, hotkeys etc. | Teaches the sticky features | S | P | Todoist Karma bonuses |
| Shortcut hints in UI | Show the key next to every menu item | Users graduate to keyboard | S | P G | Raycast action bar, Linear |
| Empty-state tips | Helpful tip when a panel is empty | No dead ends | S | All | Command Palette empty shelf tip |
| Smart defaults | Works well before any setup | Value on first run | S | All | f.lux, Wallpaper Engine auto-pause |
| Free AI during beta | Remove limits while product is young | Gathers loyal early users | S | P C | Raycast Windows beta Quick AI |
| PMF survey | "How would you feel if you could no longer use this?" | Tells you what to double down on | S | All | Superhuman |
| **New:** Try before sign-up | Core action works with no account; sign-up offered to save progress | Removes the biggest drop-off step | S–M | All | Duolingo (first lesson before sign-up) |
| **New:** Land in real work | Onboarding ends inside the product doing the real task | Activation happens in session one | S | P G | Linear (blinking cursor in first issue) |
| **New:** Tutorial-as-content | A pre-filled project/note/profile whose items teach the app | Learning = using | S | P | Things "Meet Things", Notion Getting Started |
| **New:** Keyboard mini-lesson | 3–4 shortcuts taught with big keycap visuals | Fastest way to create power users | S | P G | Linear onboarding |
| **New:** In-app setup diagnostics | Checks the common setup mistakes and says how to fix them | Prevents "it does nothing" reviews | S–M | G S | gap seen in Lossless Scaling reviews |
| **New:** "What's new" on update | Short changelog card after an update | Shows momentum; re-teaches features | S | All | common (gk) |
| **New 2:** Auto-configuration wizard | Measures the machine and picks settings | Good defaults without knowledge | M | G C | OBS Auto-Configuration Wizard |
| **New 2:** Suggestion chips in empty state | 3–4 example prompts/actions to tap | Teaches what's possible | S | All | ChatGPT, Claude home screens |
| **New 2:** Auto-detect and create profiles | Scan installed games/apps and create a profile each | Instant personal value | M | G | Logitech G HUB games library |
| **New 2:** Demo scene | Built-in before/after demo when the real target isn't running | Wow without setup | S–M | G P | recommended for display, audio and screen-capture tools (spec) |
| **New 2:** Feature tour on version page | Per-module welcome page with a short animation | Discoverability for suites | S | P G | PowerToys OOBE pages (gk) |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Checklist | `onboarding{step_id: done_ts}` | Card with 3–5 ticks, dismissible, progress "2/5" | Auto-tick from real events; ⚠ 10-step checklists nobody finishes |
| Reward power features | event rules with bonus points | "+5 for your first hotkey" toast | One-time bonuses only |
| Shortcut hints | from keymap | Chips right-aligned in menus, footer bar | Update when user rebinds |
| Empty states | per-view `empty{title, tip, action}` | Illustration + one sentence + one button | Every list needs one; see [[Delight and Polish Details]] |
| Smart defaults | — | — | Pick safe defaults for games (pause in fullscreen ON) |
| Free AI in beta | feature flag + quota | Banner "free during beta" with end date | Announce the end date early or it feels like a bait-and-switch |
| PMF survey | `survey{response, ts}` | One question after ~2 weeks of use, never in first session | Ask once; act on it |
| Try before sign-up | local guest profile, migrate on sign-up | "Save your progress" prompt after first success | Migration must be lossless |
| Land in real work | — | Last onboarding step opens the main screen with focus in the primary input | — |
| Tutorial-as-content | seed data flagged `is_tutorial` | Items read like tips ("Drag me to reorder") | Easy "delete all tutorial items" |
| Keyboard mini-lesson | — | 3 large keycaps, user must press each to continue | Skippable; Mac/Win glyphs |
| Setup diagnostics | `Check{id, run(), fix_text, fix_action?}` | "Health check" page with green/amber/red rows; runs on first launch and from tray | Only real checks; link to docs. ⚠ Silent failure |
| What's new | `last_seen_version` | Card with 3 bullets + "See all" | Never block the app; once per version |
| Auto-config wizard | `Benchmark{gpu, cpu, encoder, display}` → preset | 3-step wizard with progress + "Use these settings" | Let users rerun it; explain each choice |
| Suggestion chips | `chips[{label, action}]` per empty view | Row of pill buttons | Rotate and personalise; hide once user is fluent |
| Auto-detect profiles | scan Steam/Epic/GOG library files → `Profile` per exe | "We found 14 games" list with toggles | Don't apply anything until the user agrees |
| Demo scene | bundled image/video with known colours | Split slider before/after | Clearly label as demo |
| Module tour | `modules[{id, intro_seen}]` | Welcome page per module with GIF | One page per module, skippable |

## 7. Trust, safety and data

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Local-first data | Data stays on device as plain files | Trust; users stay because they can leave | M | S P | Obsidian |
| No-telemetry statement | Clear privacy promise | Trust; key for security tools | S | S P | Obsidian |
| Local-only checks | Sensitive checks run on device | Security credibility | M | S | 1Password Watchtower (HIBP data, checked locally) |
| Cloud sync (paid) | Encrypted sync across devices | Clear paid value; lock-in | L | P S | Obsidian Sync, Raycast Pro |
| Version history / undo history | Restore earlier versions | Safety net; users experiment more | M | P S | Obsidian Sync version history |
| Travel / panic mode | Hide sensitive data temporarily | Feature that proves you take security seriously | M | S | 1Password Travel Mode |
| Pause in fullscreen / on battery | Always-on apps back off automatically | Removes performance fear | S | G C | Wallpaper Engine, Lively |
| Disable for an hour | Quick escape hatch | Prevents uninstall | S | G S P | f.lux (unverified on site) |
| Remember state across changes | Keep windows/settings correct after resolution or monitor change | "It just works" trust | M | G P | FancyZones |
| **New:** Optional account | Everything works without login; account only for cloud/rewards | Removes friction and privacy worry | S | G S P | NVIDIA App (login only to claim rewards) |
| **New:** Minimal permissions | Work without scary permissions; ask only when a feature needs it | Trust; fewer install drop-offs | S–M | All | Bartender 7 (no Screen Recording needed), Raycast (asks on first use) |
| **New:** Clean uninstall | Uninstaller removes services, startup entries, and offers to keep/delete settings | Prevents the angriest reviews | S | All | gap seen in Medal reviews |
| **New:** Opt-in diagnostics | Crash/usage data only with a clear toggle | Lets you fix bugs without losing trust | S | All | NVIDIA App opt-in data sharing |
| **New:** Recovery kit | Printable/exportable recovery info created at setup | Users who can recover don't churn after a lockout | S | S | 1Password Emergency Kit |
| **New 2:** Email aliases / masked identity | Generate a throwaway identity alongside each account | Privacy you can feel | M–L | S | Proton Pass hide-my-email |
| **New 2:** Self-host option | Run the server part yourself | Trust for power users and companies | L | S P | Bitwarden self-hosting |
| **New 2:** Published idle-performance numbers | State idle CPU/RAM/disk use on your site and in About | Pre-empts "bloat" fears | S | G | Everything FAQ numbers; opposite of vendor suites |
| **New 2:** No-install / web control path | Change basic settings from a web page or portable build | Lowest-friction trust | M | G | Razer Synapse Web |
| **New 2:** Removal tool | Standalone tool that removes every trace if the uninstaller fails | Last-resort trust | S | G S | ASUS Armoury Crate uninstall tool (gk) |
| **New 2:** Loyalty discount on price rise | Existing users get a discount at the new price | Softens backlash | S | All | Bitwarden 25% first-renewal discount (3p) |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Local-first | files/SQLite in `%APPDATA%` (or user-chosen folder) | "Open data folder" button | Document the format; atomic writes (write temp + rename) |
| No-telemetry statement | — | One plain paragraph in onboarding + About | Must be true; check your crash reporter and update checker |
| Local-only checks | — | "Checked on this device" label | k-anonymity APIs only (HIBP range) |
| Cloud sync | E2E encrypted blobs + per-item vector clocks or CRDTs | Sync status dot; conflicts view | L and ongoing support; ⚠ shipping sync before you can support it |
| Version history | `versions{item, ts, blob}` with retention | Timeline slider + diff | Cap storage; prune old |
| Panic mode | `vault.hidden_on_device` | Big toggle + confirm | Must truly remove from disk, not just hide in UI |
| Pause rules | foreground/fullscreen + power state | Toggles on the main settings page, ON by default | Check every ~1 s; resume smoothly |
| Disable for an hour | `paused_until` | Tray menu: 15 min / 1 h / until restart | Show remaining time in tooltip |
| Remember state | per-monitor-config keyed by display IDs + resolution | — | Handle monitors disconnecting mid-session |
| Optional account | guest mode default | "Sign in" only on cloud/reward screens | ⚠ Forced login for a local tool (GeForce Experience's old login wall was hated — gk) |
| Minimal permissions | permission per feature | Explain-why sheet before the OS prompt | Never ask for everything on first launch |
| Clean uninstall | list of everything you install (services, tasks, Run keys, drivers) | Uninstaller with "Keep my settings" checkbox | Test on a clean VM; ⚠ reinstalling via updater after uninstall |
| Opt-in diagnostics | `settings.diagnostics = off` default for security tools | Toggle with "what we send" link | Scrub paths/usernames |
| Recovery kit | generated secret + instructions | PDF/print view at setup, "I've saved it" confirm | Never upload it |
| Email aliases | `Alias{id, address, target, login_ref, enabled}` via a forwarding provider | "Generate alias" next to the username field | You need a mail domain and abuse handling — partner (SimpleLogin-style) rather than build |
| Self-host | Docker image + documented API | "Server URL" field at login | Support burden is real; offer it only when stable |
| Idle numbers | measured `{cpu_idle_pct, ram_mb, disk_mb}` per release | About page + website table | Measure on a clean VM each release; never round down dishonestly |
| Web control | local API with auth token, or portable exe | Minimal page: profile switch, on/off | Bind to localhost only; CSRF tokens |
| Removal tool | list of services, tasks, registry keys, folders | Single exe with a log | Sign it; test on a clean VM |
| Loyalty discount | `price_cohort`, `loyalty_coupon` | Email + in-app note explaining the rise | Announce early with the new feature list |

## 8. Ambient and system integration

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Tray / menu bar quick actions | Right-click tray menu for top actions | Value without opening the app | S | G S P | f.lux, Bartender |
| Dock / edge toolbar | Persistent bar with pinned commands and live metrics | Glanceable daily value | M | G P | Command Palette Dock |
| Desktop widgets | Small live tiles (stats, status, timers) | Ambient presence = remembered | M | G P S C | Rainmeter, Things widgets, Duolingo widget |
| Live system meters | CPU/GPU/RAM/network readouts | Gamers love numbers | S–M | G | Command Palette Dock, Rainmeter, NVIDIA overlay |
| Post-action overlay | Corner card after capture/scan with next steps | Speeds the next action | S | G S P | CleanShot X, ShareX |
| Pin-on-top window | Keep a result floating above apps | Reference while working/gaming | S | G P | CleanShot / ShareX pin to screen |
| On-screen toast for mode changes | Brief name popup when switching preset | Confirms action without a window | S | G P | FancyZones layout name indicator (1500 ms default) |
| Background capture + hotkey | Always buffering; one key saves | Zero-effort capture | L | G | Medal (F8), NVIDIA Instant Replay (Alt+Shift+F10) |
| Auto-highlights | App detects moments and saves them | Delight; value without action | L | G | Medal auto-clipping |
| Companion mobile app | Phone app that extends the desktop app | Cross-device identity | L | G C | Wallpaper Engine Android |
| Peripheral RGB sync | React with Razer Chroma / iCUE / Hue | Fits gamer setups | M | G | Wallpaper Engine, f.lux Hue |
| OS-level entry points | Copilot key, Start search, Shortcuts/Siri | Distribution | M | P | Command Palette, Clipchamp, Bartender |
| **New:** In-game overlay on one hotkey | Translucent panel over the game with your tools | Use the app without alt-tabbing | L | G | NVIDIA App (Alt+Z), Xbox Game Bar (Win+G), Steam (Shift+Tab) |
| **New:** Click-through pinned widgets | Pinned overlay widgets that don't steal clicks from the game | Always-visible info during play | M | G | Xbox Game Bar click-through |
| **New:** Handheld quick menu | A compact, controller-friendly side panel | Steam Deck/ROG Ally users live in it | M | G | Steam Deck Quick Access Menu + Decky Loader |
| **New 2:** Stream Deck / macro-pad plugin | Expose your actions as hardware buttons | Listing in a creator marketplace | S–M | G P | Elgato Stream Deck plugins |
| **New 2:** OBS integration | Switch OBS scenes or add a browser source from your app | Reaches streamers where they work | S–M | G C | OBS WebSocket, Streamlabs widgets |
| **New 2:** MCP server | Let AI assistants (Claude, ChatGPT, Cursor) call your app's actions | Your app becomes an AI tool | M | P G | Raycast MCP support |
| **New 2:** Game-event triggers | React to in-game events (match start, kill, death) | The strongest gamer hooks | L | G | Overwolf Game Events, Medal auto-clips |
| **New 2:** Onboard/persistent apply | Settings keep working when the app is closed | "Set it and forget it" trust | M | G | Logitech onboard memory (gk) |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Tray quick actions | — | Left-click = toggle/open, right-click = 5–7 items max, current profile shown | Tray icon with state (colour/badge) |
| Dock | `dock{edge, autohide, bands[]}` per monitor | 32–40 px bar, hover-reveal when auto-hidden | Reserve screen space via AppBar API (`SHAppBarMessage`) or overlay — choose deliberately |
| Desktop widgets | `Widget{id, type, pos, size, refresh_ms}` | Borderless windows parented behind/above desktop | Low refresh by default (≥1 s); pause when a game is fullscreen |
| Live meters | sampled ring buffer | Sparkline + number | Use PDH / LibreHardwareMonitor / NVML; sample ≤1 Hz to stay light |
| Post-action overlay | — | Corner card ~5 s, pauses on hover, 3–4 actions | Never steal focus from the game |
| Pin-on-top | — | Borderless topmost image window, scroll to zoom, Esc to close | Remember position |
| Mode toast | — | Centred-top label, 1.5 s, configurable | Use the FancyZones defaults as a spec (see [[UI Patterns That Keep Users]]) |
| Replay buffer | ring buffer of encoded packets | Hotkey + small "Saved" toast | GPU encode only; disk space cap |
| Auto-highlights | per-game detectors | "3 new highlights" badge | False positives annoy; let users tune |
| Companion app | pairing code + local network or cloud relay | QR pairing | L; only after desktop PMF |
| RGB sync | vendor SDKs or OpenRGB | Toggle per device | Many SDKs; start with OpenRGB |
| OS entry points | — | Start-menu search terms, Copilot key, jump lists | Jump lists are S and underused |
| In-game overlay | — | Full-screen dim layer, panels, Esc/hotkey closes | External overlay, never injection, near anti-cheat games — see [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| Click-through widgets | `widget.click_through bool` | Pin icon on each widget | `WS_EX_TRANSPARENT` toggled per widget |
| Handheld quick menu | — | 1-column, big rows, D-pad focus, A/B confirm/back | Test with gamepad only; respect Steam Input |
| Stream Deck plugin | manifest + WebSocket plugin calling your local API | Actions with live key icons | Push state changes; don't poll |
| OBS integration | OBS WebSocket client; scene map per profile | "Switch OBS scene with profile" toggle | Ask for the WebSocket password; never store it in plain text |
| MCP server | tool list `{name, description, input_schema}` over stdio | "Enable AI access" toggle + allowed-actions list | Read-only by default; confirm destructive tools; see [[MCP for App Developers]] |
| Game-event triggers | per-game detector → `GameEvent{type, ts}` | Rules "When I die → …" | Only via approved APIs/log files; never memory reading near anti-cheat |
| Persistent apply | apply via driver/OS setting, record previous value | "Keeps working when closed" note in Settings | Always offer "Restore defaults" and revert on uninstall |

## 9. Delight and polish

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Purposeful animations | Motion that shows where things went | App feels alive; keeps your place | M | All | Things |
| Loading-state delight | Fun animation + haptic while waiting | Turns waiting into a moment | S | C | Arc Search origami fold |
| Mascot | A character that celebrates/nudges | Emotional bond, brand | M | C | Duolingo Duo |
| Sounds and haptics | Subtle feedback on success | Satisfying completion | S | C P | Things, Arc Search, WinUI ElementSoundPlayer |
| Magic button | One control that does several context-aware things | Teaches itself, delightful | M | P | Things Magic Plus |
| Beautify output | One-click pretty backgrounds/frames for output | Shareable, pro-looking results | S | P C G | CleanShot backgrounds, ShareX beautify |
| Mouse-reactive visuals | Visuals respond to cursor/audio | Wow factor | M | G C | Wallpaper Engine |
| **New:** Undo toast instead of confirm dialogs | Act immediately; "Undo" for ~5 s | Fast and safe | S | All | Gmail-style (gk) |
| **New:** Seasonal/event touches | Small themed changes on holidays or app anniversaries | Surprise; screenshots get shared | S | C G | common (gk) |
| **New 2:** Streaming output | Show AI/long results as they arrive | Wait feels shorter (labour illusion) | S | All | ChatGPT, Claude |
| **New 2:** Inline accept/reject chips | Proposed changes shown as a diff with Accept/Reject | Safe, fast, feels in control | S–M | P G | Cursor inline diffs |
| **New 2:** Rotating done imagery | A new illustration each time a list hits zero | Fresh reward | S | P | Superhuman Inbox Zero (gk) |
| **New 2:** Tactile live icons | Buttons/keys whose icon changes to show state | Glanceable feedback | S | G P | Stream Deck keys |

Full specs for these live in [[Delight and Polish Details]].

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Animations | motion tokens (83/167/250 ms, Fluent curves) | Enter decelerate, exit accelerate | Respect reduced motion; ⚠ animations >400 ms on frequent actions |
| Loading delight | — | Looping Lottie/Rive ≤10 s, then progress | Stream partial results |
| Mascot | states: idle, happy, sad, celebrating | Small character in empty states/celebrations | Guilt-tripping mascots get memed — fine for Duolingo, risky for a security tool |
| Sounds/haptics | `settings.sounds on/off`, volume | 3–4 sounds max (success, error, show, hide) | Off by default for gaming overlays; never louder than system |
| Magic button | — | Drag FAB with insertion line | Must still work as a plain click |
| Beautify | presets: padding, background, shadow, radius | Side panel with presets | Export at 2× |
| Mouse-reactive | cursor pos → shader uniform | — | Pause when not visible |
| Undo toast | command pattern with `undo()` | Bottom toast 5 s with Undo button | Some actions can't be undone (sending, wiping) — confirm those |
| Seasonal touches | date-range flags | Themed icon/confetti | Opt-out; avoid sensitive holidays |
| Streaming output | async stream → append to view | Text appears progressively + "Stop" button | Keep scroll position stable; allow cancel |
| Accept/reject chips | `Proposal{target, before, after}` | Diff view with two chips + keyboard shortcuts | Never auto-apply; batch accept for many changes |
| Rotating done imagery | `images[]`, `last_index` | Full-pane image + one line | Respect reduced motion; small files |
| Live icons | state → icon map | Icon swaps instantly on state change | Use shape as well as colour (colour-blind users) |

## 10. Monetisation hooks seen in the teardowns

| Model | What it is | Example (prices checked 27 Nov 2026) |
|---|---|---|
| Gate limits, not features | Free tier is useful but capped (history length, projects, credits) | Raycast (3-month clipboard free), Todoist (5 projects), Notion AI credits, Linear (250 issues) |
| Free app + paid cloud | Charge for what costs you money | Obsidian Sync $4/mo yearly, Publish $8/site/mo |
| Cheap one-time on Steam | $5–7 utility, Steam handles payments/updates/reviews/refunds | Wallpaper Engine $4.99, Lossless Scaling $6.99 |
| One-time + 1 year of updates + optional renewal | Licence forever, updates for a year, renew to keep getting them | CleanShot Basic $35 (renewal $19/yr) |
| One-time + optional subscription | Licence for the app, sub for cloud/pro extras | CleanShot + Pro $5/user/mo, Bartender 7 + Pro |
| One-time per platform | Separate price per OS/device | Things (Mac ~$49.99 regular) |
| Cosmetics tier | Pay for looks/identity, not power | Discord Nitro Basic $2.99/mo |
| Supporter / lifetime | Fans pay once for badge + everything | Obsidian Catalyst $25, Bartender Mega Supporter |
| Watermark removal | Free exports branded | Medal Premium |
| Credit tiers | AI usage packaged as credits per tier | Raycast Pro/Plus/Max 500/3,000/7,500 credits |
| Bundle value | Your sub includes partner perks | Discord Nitro Rewards, Clipchamp in Microsoft 365 |
| Don't paywall old free features | Backlash risk | Strava Year in Sport, CapCut captions, Duolingo energy |
| **New 2:** Usage pools by tier | Same features, more usage per tier ($8/$20/$30/$100/$200 bands) | Cursor Plus/Premium/Super/Ultra; Claude Pro/Max/Ultra; ChatGPT Go/Plus/Pro (see [[AI App Teardowns]]) |
| **New 2:** Credits in plain units | Price AI or processing in a unit users can reason about | GitHub Copilot: 1 AI credit = $0.01 |
| **New 2:** Bundled API credits | Higher tiers include developer credits | Claude Max $100/mo and Ultra $200/mo API credits |
| **New 2:** Bring your own key | Power users plug in their own AI key | Raycast Pro BYOK |
| **New 2:** Quantity-gated free tier for creators | Automations, cloud GB, AI interactions capped on free | Streamlabs (5 vs 10 automations, 1 GB vs 10 GB) |
| **New 2:** Low-price emerging-market tier | Cheaper tier, sometimes with ads | ChatGPT Go $8 (ads may appear) |
| **New 2:** Free hardware companion | Software free, sells devices | Razer Synapse, G HUB, iCUE |
| **New 2:** Legacy plan grandfathering | Old plans kept for existing customers after a change | Cursor legacy Pro/Pro+ plans |
| **New 2:** First-year promo then renewal | Cheap year one, normal price after | 1Password $2.99 → $3.99/mo; Proton Pass Black Friday $23.88 first year |

Detailed prompt/paywall designs: [[Paywalls and Upgrade Prompts in Desktop Apps]]. Also [[Free vs Pro Feature Splits]] and [[Pricing Models for Desktop Utilities]].

---

## 11. AI features (New 2)

From [[AI App Teardowns]] and the AI layers of Raycast, Notion, Linear, Dia, Superhuman, Todoist and Arc Search. Rules for AI UX live in [[UX Patterns for AI Features]]; cost control in [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Context-aware AI action | One AI action that uses data your app already has ("explain this setting", "summarise this vault item's notes") | Beats a generic chatbot on context | S–M | All | Notion AI, Dia chat with tabs |
| Quick AI on a hotkey | Ask anything from the launcher/overlay | Habit via the same hotkey | S | P | Raycast Quick AI |
| Suggest-a-profile | AI proposes settings for a detected game/app, user accepts | Saves setup time | M | G | (spec, inspired by NVIDIA optimal settings) |
| AI capture | Voice or messy text turned into structured items | Fast capture | M | P | Todoist Ramble |
| Daily brief | Short AI summary of what changed | Reason to open daily | M | P S | Superhuman Daily Briefs |
| Agent / scheduled task | AI runs a multi-step job later or in the background | Work done while away | L | P | Claude Cowork and scheduled tasks, ChatGPT tasks, Cursor Cloud Agents |
| Skills / saved prompts | User-made reusable AI shortcuts | IKEA effect; personal tools | S | P | Dia Skills, Linear Skills |
| Memory | App remembers preferences across sessions | Switching cost; feels personal | M | P C | ChatGPT, Claude, Dia Memory |
| Explain-why | Show the reason for every automatic decision | Trust | S | All | Perplexity citations (as a pattern) |
| Local model mode | Private features run on-device | Security credibility | M–L | S | (spec; see [[Local and On-Device Models on Windows]]) |
| MCP / AI access | Expose your app's actions to outside assistants | Distribution via AI apps | M | P G | Raycast MCP |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Context-aware action | `AiAction{id, prompt_template, context_fields[], output_type}` | Sparkle button beside the item → result in a side panel | Send only needed fields; ⚠ sending secrets or file paths to the cloud |
| Quick AI hotkey | shares palette infra | Palette with "Ask AI" row at top | Stream output; Esc cancels and frees the request |
| Suggest-a-profile | `Suggestion{profile_diff, rationale}` | Diff with Accept/Reject chips | Never auto-apply; show rationale |
| AI capture | structured output schema (JSON) → items | Mic button + "Review 4 items" sheet | Validate with a schema; see [[Structured Outputs and Tool Use]] |
| Daily brief | `Brief{date, sections[]}` cached | Card at top of home | Cap length; skip days with nothing new |
| Agents | `Job{id, plan[], status, log[], result}` | Job list with live step log and Stop | Budget limits per job; ⚠ agents with write access and no confirmation |
| Skills | `Skill{name, prompt, inputs[]}` | Editor + palette entry | Treat skill text as untrusted when shared |
| Memory | `memories{id, text, source, ts}` user-editable | "What I remember" page with delete | Users must see and delete memories |
| Explain-why | `Decision{rule_id, inputs, ts}` | Tooltip "Why?" on any automatic change | Plain language |
| Local model | ONNX/llama.cpp runtime + model download | "Private mode" toggle with size warning | Large downloads; test on low-end GPUs |
| MCP | tools over stdio | Settings → AI access | Read-only first; allow-list tools |

## 12. Creator and streaming features (New 2)

From [[Creator and Streaming Tool Teardowns]] and Medal.tv.

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| Browser-source widget | A local web page users add to OBS (stats, now-playing, profile name) | Zero-install integration for streamers | S | G C | Streamlabs widgets |
| Scene switch on game/profile | Change OBS scene when a game or profile changes | Hands-free production | S–M | G | OBS WebSocket (spec) |
| Replay buffer + hotkey | Always buffering; one key saves | Capture habit | L | G | Medal F8, NVIDIA Instant Replay |
| Auto-clip on events | Save clips on kills/wins | Delight | L | G | Medal, Overwolf apps |
| AI shorts from long video | Auto-cut long recordings into captioned vertical clips | Saves hours | L | C G | Opus Clip |
| Text-based editing | Edit video by editing its transcript | Familiar mental model | L | C | Descript |
| Multistream | Send one stream to several platforms | Reach | L (server) | C | Streamlabs Ultra |
| Tip page | Personal page for viewer tips | Creator income | M (payments) | C | Streamlabs tip page |
| Stream-safe mode | Hides personal info and NSFW content while live | Trust on stream | S | G C | (spec, from Wallpaper Engine complaints) |

**Build notes**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Browser-source widget | local HTTP server on 127.0.0.1 + `/widget/<id>` | "Copy OBS URL" button | Transparent background; low CPU; no external CDN |
| Scene switch | `profile_id → obs_scene` | Dropdown per profile | Fail silently if OBS is closed, retry later |
| Replay buffer | encoded packet ring buffer | Hotkey + "Saved" toast | GPU encode only; disk cap |
| Auto-clip | detectors per game | Clip list with "auto" tag | Only approved signals; let users tune sensitivity |
| AI shorts | transcript + scene detection → segments | Grid of clips with captions | Never promise "viral" |
| Text editing | word-level timestamps | Transcript editor synced to timeline | Needs accurate alignment |
| Multistream | relay server | Destination list | Bandwidth cost; check platform terms |
| Tip page | payments via a provider | Public page + alert hook | You handle payouts and fraud — use a provider |
| Stream-safe mode | `stream_safe=true` toggled by OBS detection | Badge "Stream-safe on" | Default ON when OBS/Streamlabs is detected |

---

## 13. Features from apps launched or popular in 2025–2026 (New 3)

Added 2026-11-28. Sources are the apps' own launches as known to the author (gk) unless marked; dates and details are **unverified** where noted. Same columns as every other section; build notes follow.

### 13a. AI agents, browsers and research tools

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 3:** Agent step list with take-over | A live checklist of what an agent is doing, with Stop and "Take over" (user drives, agent waits) | Autonomy users can watch and interrupt → trust in delegation | M | P C | ChatGPT agent mode, ChatGPT Atlas, Perplexity Comet (gk) |
| **New 3:** Ask-this-page sidebar | Assistant docked to the window edge that already has the current page/document as context | No copy-paste; context is the moat | M | P C | Dia, ChatGPT Atlas, Gemini in Chrome (gk) |
| **New 3:** Opt-in browsing/app memories | The assistant remembers what you looked at, only if enabled; memories listed and deletable | Answers get personal; control keeps trust | M | P | ChatGPT Atlas "browser memories" (gk, **unverified** naming) |
| **New 3:** Audio overview of your content | Your documents/data turned into a short two-voice audio discussion | New format = novelty and shareability | L | C P | NotebookLM Audio Overviews (gk) |
| **New 3:** Source-grounded mode | Answers only from the user's own files, each claim cited to a source | Trust; works for study and research | M | P S | NotebookLM (gk) |
| **New 3:** Mind map from sources | Auto-generated clickable concept map of uploaded material | Overview at a glance; exploration | M | P C | NotebookLM Mind Maps (gk) |
| **New 3:** Proactive daily brief cards | Each morning a few cards based on your history, calendar and saved interests | Gives a reason to open daily (external trigger) | M–L | P C | ChatGPT Pulse (2025, gk) |
| **New 3:** Plan mode before acting | The agent proposes a step plan; user edits/approves before any change | Prevents costly wrong actions | S–M | P | Claude Code plan mode, Cursor (gk) |
| **New 3:** Checkpoints / rewind | Every agent step snapshots state; one click rewinds files and conversation | Safe experimentation | M | P G | Claude Code checkpoints (2025, gk) |
| **New 3:** Scheduled background tasks | User schedules a recurring job the AI runs while they're away, results in an inbox | Value delivered without opening the app | M–L | P | ChatGPT Tasks, Claude Cowork scheduled tasks (gk) |

### 13b. Social, community and identity

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 3:** Custom feeds anyone can publish | Users build and share algorithmic feeds (rules or code) that others subscribe to | Community owns curation; variety without your effort | L | C | Bluesky custom feeds (gk) |
| **New 3:** Starter packs | A shareable bundle of accounts/feeds (or presets) a newcomer follows in one tap | Cold-start solved by the community; viral onboarding | M | C G | Bluesky starter packs (gk) |
| **New 3:** Subscribable block/mod lists | Users publish lists others can subscribe to for moderation | Scales moderation through community | M–L | C | Bluesky moderation lists (gk) |
| **New 3:** Server/community tag on profile | Show a chosen community's tag next to your name everywhere | Identity + free advertising for the community | S–M | C G | Discord server tags (2025, gk) |
| **New 3:** Family group with shared library and controls | Up to N members share purchases with per-child limits | Household lock-in; parents become buyers | L | G C | Steam Families (2024, gk) |
| **New 3:** Camera-in-game voice chat | Voice chat with small face-cam tiles over the game, screen sharing to friends | Presence of friends while playing | L | G | Nintendo Switch 2 GameChat (2025, gk) |
| **New 3:** Lend-a-copy local play | One owner shares a game session to nearby devices without them owning it | Brings friends in, sells copies later | L | G | Switch 2 GameShare (gk) |
| **New 3:** Creator rewards for new engaged users | Platform pays creators for bringing in users who stay | Aligns creators with platform growth | L (platform) | G | Roblox Creator Rewards (2025, gk) |

### 13c. Gaming, performance and system features

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 3:** Built-in performance overlay | FPS, frametime, CPU/GPU load and temps in the platform's own overlay, with presets (minimal → detailed) | Players stop installing extra tools | M | G | Steam Performance Monitor (2025, gk) |
| **New 3:** Recording timeline with event markers | Background recording; timeline shows markers (achievements, deaths, user bookmarks) to jump to | Capture without planning; easy clip finding | L | G | Steam Game Recording (gk) |
| **New 3:** Target-result mode | User picks the outcome ("120 FPS", "70% vivid") and the tool adjusts the multiplier/intensity | Easy mental model; goal framing | M | G | Lossless Scaling adaptive frame generation (v in [[Paid Utility Teardowns]]) |
| **New 3:** Driver-level per-game override | One toggle applies a newer technique (e.g. upscaler/frame-gen model) to games that shipped older | Free performance; a reason to open the app | M | G | NVIDIA App DLSS Override, Smooth Motion (v in [[Gaming Companion and Creator Economy Teardowns]]) |
| **New 3:** Handheld full-screen shell | A controller-first launcher replaces the desktop on handheld PCs, with a quick-settings panel | PC handhelds feel like consoles | L | G | Xbox full-screen experience on ROG Xbox Ally (2025, gk) |
| **New 3:** Short-video moments feed in a game platform | Players record and browse short clips inside the platform | Discovery and social proof for games | L | G C | Roblox Moments (gk, **unverified** name/status) |
| **New 3:** Automatic price testing | Platform tests price points for items and recommends the best | More revenue without manual A/B work | M (platform) | G | Roblox price optimisation for developer products (2025, gk) |
| **New 3:** Select-on-screen actions | Hold a key/gesture, select any text or image on screen, get context actions (summarise, copy table, search) | Works across all apps | L | P | Windows 11 Click to Do on Copilot+ PCs (gk) |
| **New 3:** Smart paste formats | Paste clipboard content as plain text, Markdown, JSON or AI-transformed text | Removes a daily chore | S–M | P | PowerToys Advanced Paste (gk) |
| **New 3:** Link peek window | Open a link in a floating preview over the current page; promote to a tab or dismiss | Keeps place; less tab clutter | M | P | Zen Glance, Arc Peek (gk) |

### 13d. Trust, security and polish

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 3:** Passkey/credential import–export | Standard, encrypted transfer of passwords and passkeys between managers | Switching cost drops → users try you | M | S | FIDO Credential Exchange (CXP/CXF), supported by Apple Passwords and others from 2025 (gk, **unverified** status) |
| **New 3:** Password history per item | Every change to a password is kept and viewable/restorable | Safety net after a bad change | S | S | Apple Passwords, Bitwarden, 1Password (gk) |
| **New 3:** Adaptive translucent chrome | Toolbars/controls tint and refract based on the content beneath them | Modern look; content-first | M | C P | Apple Liquid Glass (iOS/macOS 26, gk) |
| **New 3:** AI-generated personal workout/session summary | After an activity, a short plain-language summary of what changed vs your history | Makes data meaningful; reason to open | M | C G | Strava Athlete Intelligence (gk) |
| **New 3:** AI roleplay practice call | A voice "call" with a character to practise a skill, adapted to level | High-value premium hook | L | C | Duolingo Video Call with Lily (gk) |
| **New 3:** "Works without X" trust badge | A visible statement in setup/settings of what the app does *not* need (account, admin, Screen Recording, internet) | Trust becomes a feature | S | All | Bartender 7, NVIDIA App optional login (v in teardowns) |

**Build notes (New 3)**

| Feature | Data model | UI sketch | Pitfalls / ⚠ anti-pattern |
|---|---|---|---|
| Agent step list | `Run{id, status, steps[{title, status, started, ended, detail?}]}` | Right panel; each step with spinner → tick; Stop and Take over buttons pinned at the bottom | ⚠ Agents acting on logged-in sites without per-step confirmation for purchases/sends |
| Ask-this-page | `ContextSnapshot{source, title, text_excerpt, ts}` | 360 px sidebar, "Using: <page title>" chip the user can remove | Prompt injection from page content — treat as data ([[Privacy, Safety and Prompt Injection Defences]]) |
| Opt-in memories | `memories{id, text, source_url?, ts, enabled}` | Settings → Memories list with delete and a global off switch | ⚠ Default-on memory of browsing |
| Audio overview | transcript script → TTS (2 voices) → audio file | Play bar with speed control; "Join" to ask a question (interactive) | Costly TTS; cap length; label as AI-generated |
| Source-grounded mode | `Source{id, title, chunks[]}`; answers carry `citations[{source_id, span}]` | Answer with numbered chips; click opens the passage | Refuse when sources don't contain the answer |
| Mind map | graph `{nodes[{id, label}], edges[{from, to}]}` from summarised chunks | Zoomable canvas; click a node to ask about it | Keep under ~50 nodes or it's noise |
| Daily brief cards | `Card{id, kind, title, body, source, date}`; feedback `{card_id, liked}` | 3–5 swipeable cards, thumbs up/down | ⚠ Engagement-bait cards; let users turn the feature off |
| Plan mode | `Plan{steps[{text, editable}]}` | Editable numbered list + Approve / Edit / Cancel | Re-plan if the user edits a step |
| Checkpoints | per-step snapshot (file diffs or settings JSON) | Timeline with "Rewind to here" | Snapshots must cover everything the step changed |
| Scheduled tasks | `Task{id, prompt, schedule(cron), last_run, result_ref}` | Task list with next-run time and an inbox of results | Server cost; caps per plan; failures must notify |
| Custom feeds | `Feed{id, owner, rules|endpoint, description}` | Feed directory with subscribe buttons | Rate-limit feed generators; moderation applies |
| Starter packs | `Pack{id, owner, items[], title, description}` + share URL | Card with avatars/presets and "Follow all / Install all" | Spam packs — require account age, allow reporting |
| Mod lists | `List{id, owner, members[], kind: mute|block}` | Subscribe toggle with list description | List owners gain power — show who maintains it |
| Server tag | `profile.tag = {community_id, text(4), badge}` | Tag chip after the display name | Moderate tags; let communities revoke |
| Family group | `Family{id, members[{id, role}], limits{child_id → rules}}` | Family page; per-child playtime and purchase rules | Regional child-safety law; avoid sharing payment details |
| Camera voice chat | WebRTC session + camera tiles | Tiles in a corner; push-to-talk | Child safety: camera off by default for minors |
| Lend-a-copy | host streams session to guests | "Share with nearby" button | Platform licensing; latency |
| Creator rewards | `Attribution{user_id, creator_id, first_seen, retained_days}` | Creator dashboard with payouts | Fraud (fake users) — needs anti-abuse |
| Performance overlay | sample ring buffer 2–4 Hz | Corner HUD, 4 presets | Never inject near anti-cheat — use external overlay ([[Overlays, FPS Counters and Anti-Cheat Safety]]) |
| Recording timeline | ring buffer + `markers{t, kind, label}` | Scrubber with icons; Save clip from range | GPU encode only; disk cap visible |
| Target-result mode | `Target{metric, value}` + controller loop | Single "Target" slider with live readout | Hysteresis to stop oscillation |
| Per-game override | `Override{exe, feature, value}` | Toggle per game with "Revert to game default" | Some games break; keep a blocklist |
| Handheld shell | launcher app + quick-settings panel | Controller-navigable grid; Home button opens | Must exit cleanly to desktop |
| Moments feed | `Clip{id, user, game, url, duration}` | Vertical feed in the platform | Moderation load |
| Price testing | `Experiment{item_id, prices[], allocation, results}` | Dashboard with recommended price | Respect regional pricing laws; no personalised pricing to minors |
| Select-on-screen | screen capture → OCR/vision → actions | Hold key, drag a box, action menu | Privacy — process locally; never capture password fields |
| Smart paste | clipboard formats → transformer | Ctrl+Win+V style menu of formats | Never send clipboard to AI without consent; skip `ExcludeClipboardContentFromMonitorProcessing` data |
| Link peek | overlay webview | Floating card 70% of window; Esc closes, Enter promotes | Memory per peek; close on navigation |
| Credential exchange | CXF export (encrypted) → importer | "Import from another app" with app list | Validate and show what was skipped ([[Vault Formats and Import-Export]]) |
| Password history | `ItemVersion{item_id, field, value_enc, ts}` | "History" tab with reveal and restore | Encrypt history like current values; cap count |
| Translucent chrome | material layer + content-sampled tint | Toolbars over content | Contrast failures — add scrims ([[Dark Mode, Glass and Neon Styles Done Right]]) |
| Session summary | stats diff vs history → short text | Card at top of the session detail | Don't invent insights; show numbers it used |
| Roleplay call | ASR + LLM + TTS loop | Full-screen call UI with character | Latency >1 s ruins it; cost per minute |
| "Works without X" badge | static list of facts | One line in setup + Settings → Privacy | Must stay true after updates — test it in release checks |

---

## 14. Premium and sticky features by product type (New 4)

Added 2026-12-01. Features drawn from the game, Roblox and Discord-bot teardowns ([[Gaming and Social App Teardowns]] games section, [[Discord Bot Teardowns - What the Top Bots Do Right]]) and from apps that feel premium ([[Sleek SaaS and Web App UI References]], [[Sleek Mobile App UI References]], [[Sleek Desktop App UI References]], [[Sleek Game and Roblox UI References]]). Same columns as the rest of the bank, with one extra fit tag: **D = Discord bots**. Examples are general knowledge (gk) unless marked; check the linked teardown before quoting details.

**Fit tags in this section:** G games (Roblox, indie, gaming tools) · S security · P productivity · C consumer/community · D Discord bots. A feature can carry several.

### 14a. Games and Roblox experiences

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 4:** Offline progress from timestamps | Growth/production computed from `startedAt` on return | Coming back is always rewarded; appointment mechanic | S | G C | Grow a Garden, idle games (gk) |
| **New 4:** Global rotating shop | Same stock on every server per time window; countdown visible | Shared talk ("did you see the shop?"); scarcity | S | G D | Grow a Garden, Fortnite Item Shop (gk) |
| **New 4:** Server-wide weather/events | Short random or scheduled events that boost rewards for everyone online | "Be there when it happens"; social buzz | M | G | Grow a Garden weather, Blox Fruits spawns (gk) |
| **New 4:** Scheduled live event with the devs | Weekly timed event, announced in game and community | Ritual; peaks in concurrency | M | G D | Grow a Garden events (3p) |
| **New 4:** Protectable asset + lock timer | Others can take your stuff unless you defend or lock | Loss aversion; tension | M | G | Steal a Brainrot (gk) |
| **New 4:** Nurture progression | Items/pets grow through care tasks, not purchases | Daily reasons to return; attachment | M | G C | Adopt Me! (gk) |
| **New 4:** Combine-to-upgrade | Merge several of a thing into a rarer version | Turns duplicates into progress | S–M | G | Adopt Me! neon, Pet Sim golden (gk) |
| **New 4:** Rarity ladder with colour code | 5–7 tiers, consistent colours everywhere (text, frames, beams) | Instantly readable status | S | G D | Pet Sim 99, Pokétwo, loot games (gk) |
| **New 4:** Chase item | One ultra-rare item per season or zone, shown in the index as a silhouette | Long-term goal; stories | S | G D | huge pets, shiny Pokémon (gk) |
| **New 4:** Collection index with silhouettes | Grid of everything collectable; unknown ones as silhouettes | Completion drive (Zeigarnik) | S | G C D | Vampire Survivors unlock grid, pet indexes (gk) |
| **New 4:** Server-wide rare-drop announcement | Chat line or banner when someone gets a rare item | Social proof; aspiration | S | G D | simulators, Pokétwo catches (gk) |
| **New 4:** Mini-season with free + paid track | 4–6 week season, 10–30 tiers, visible end date | Cadence; reason to return | M | G D | Fortnite Battle Pass (gk) |
| **New 4:** Short rounds with a public verdict | 2–5 minute rounds ending in a vote or ranking | Social stakes; fast "again" | M | G D | Dress to Impress, Among Us (gk) |
| **New 4:** Daily seed for everyone | One shared puzzle/run per day, shareable result | Shared conversation; scarcity | S | G C D | Wordle, daily runs (gk) |
| **New 4:** Spectacle score tally | Animate each step of the score maths with rising pitch | Peak moments; mastery feels visible | S | G | Balatro (gk) |
| **New 4:** Power ramp to absurd | Last 20% of a run deliberately overpowered | Power fantasy; memorable endings | M | G | Vampire Survivors (gk) |
| **New 4:** Rebirth / prestige with permanent multiplier | Reset progress for a lasting bonus | Extends the loop; fresh start | S | G D | Roblox simulators (gk) |
| **New 4:** Catch-up income for new players | Bonus income until a level threshold | Fairness; fewer early quits | S | G | many simulators (gk) |
| **New 4:** Friend join bonus | Small boost while playing with friends in the same server | Invites; social play | S | G | Roblox friend boosts (gk) |
| **New 4:** Trading with safety rails | Two-sided confirm, value preview, cooldown, scam warnings | End-game economy; status | L | G D | Adopt Me!, Pet Sim 99 (gk) |
| **New 4:** Props that create play | Houses, vehicles, jobs with no fixed goal | Roleplay; self-expression | M | G | Brookhaven RP (gk) |
| **New 4:** Kill-cam / replay of the moment | 3–5 s replay after a big moment, with share | Peak-end; shareable | M–L | G | shooters, Medal (gk) |

### 14b. Discord bots

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 4:** Setup wizard in one command | `/setup` walks through channels, roles and modules with selects and modals | Activation in minutes; admins stay | M | D | Ticket Tool, Carl-bot (gk) |
| **New 4:** Dashboard with live preview | Web dashboard that previews embeds and messages before saving | Confidence; fewer mistakes | L | D P | MEE6, Carl-bot dashboards (gk) |
| **New 4:** Button/select roles | Self-assign roles with buttons or menus instead of reactions | Infrastructure admins never remove | S | D C | Carl-bot (gk) |
| **New 4:** Ticket panel → private thread | One button opens a private thread or channel with a form | Essential support flow | M | D | Ticket Tool, Tickets (gk) |
| **New 4:** Levels + leaderboard + role rewards | XP from messages/voice with cooldowns; roles at levels | Server-wide habit and status | M | D C | MEE6, Arcane (gk) |
| **New 4:** Daily `/claim` with streak and freeze | Coins per day, streak bonus, one free freeze a week | Daily return with forgiveness | S | D G | Dank Memer-style economies (gk) |
| **New 4:** Spawn-and-race in chat | Random spawns that the first correct reply catches | Variable reward; chat activity | M | D G | Pokétwo (gk) |
| **New 4:** Personality in replies | A consistent voice, jokes and varied copy | Memorable; screenshots | S | D C | Dank Memer (gk) |
| **New 4:** Action log channel | Every automatic action logged with an Undo button | Admin trust | S–M | D S | Carl-bot, Dyno logs (gk) |
| **New 4:** Raid/spam shield with panic mode | Join-rate detection, one command to lock the server | Safety; security as a product | M | D S | Wick (gk) |
| **New 4:** Event sign-up slots | Events with role-limited slots, reminders and calendar links | Coordinates groups; recurring use | M | D C | Apollo, Sesh (gk) |
| **New 4:** Server stats digest | Weekly summary of growth and activity to admins | Admins come back; value made visible | M | D P | Statbot (gk) |
| **New 4:** Config templates/shares | Export server config as a code; import elsewhere | Network growth between servers | M | D | rule packs (see worked example) |
| **New 4:** User-installable app commands | Commands usable in DMs and any server when the user installs the app | Reach beyond servers | S–M | D C | Discord user apps (see [[Discord Activities, User Apps and the Embedded App SDK]]) |
| **New 4:** Premium per server with clear limits | Paid tier raises limits (tickets, reminders, custom branding) | Fair upgrade path | M | D | many bots ([[Discord Bot Monetisation and Growth]]) |

### 14c. Security and privacy tools

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 4:** Security health score with fix list | Score plus a list of issues, each with one fix button | Clear progress; competence | M | S | 1Password Watchtower (gk) |
| **New 4:** Emergency kit / recovery sheet | Printable PDF with recovery steps and codes created at setup | Prevents lock-out disasters | S | S | password managers (gk) |
| **New 4:** Copy-and-clear with visible ring | Clipboard auto-clears after N s; ring shows time left | Safety you can see | S | S P | authenticators ([[Delight and Polish Details]] example C) |
| **New 4:** Travel / hide mode | Hide chosen vaults or items until turned off | Peace of mind | M | S | 1Password Travel Mode (gk) |
| **New 4:** Breach watch | Check stored logins against breach lists using k-anonymity | Timely, real value | M | S | HIBP range API pattern (gk) |
| **New 4:** Device list with remote sign-out | All sessions with location/time; sign out any | Control; trust | M (server) | S P C | most account systems (gk) |
| **New 4:** Local-only mode badge | Visible statement and Settings proof that nothing syncs | Trust for privacy-first users | S | S | Bitwarden self-host, KeePassXC (gk) |
| **New 4:** Signed export + encrypted backup reminder | Scheduled reminder to export an encrypted backup | Avoids data-loss reviews | S | S P | (spec) |

### 14d. Productivity tools, web apps and extensions

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 4:** Optimistic UI everywhere | Changes appear instantly; failures roll back with a message | Feels instant; premium | M | P C | Linear (gk) |
| **New 4:** Undo toast instead of confirm | 5 s Undo after destructive actions | Speed with safety | S | P C S | Gmail, Linear (gk) |
| **New 4:** Keyboard shortcut chips in menus | Every menu item shows its shortcut | Teaches power use | S | P | Raycast, Linear (gk) |
| **New 4:** Natural-language quick add | "Pay rent every 1st at 9am" parsed into fields | Speed; delight | M | P | Todoist (gk) |
| **New 4:** Saved views / filters | Name and pin a filter combination | Personal workspace; investment | S–M | P | Linear, Notion (gk) |
| **New 4:** Public share link with preview card | Read-only link with OG image of the content | Growth loop; status | M | P C | Notion, Figma (gk) |
| **New 4:** Changelog in-app ("What's new" dot) | Small dot on Help; short notes with GIFs | Shows momentum; re-engages | S | P G C D | Linear, Raycast (gk) |
| **New 4:** Browser extension popup with one primary action | Popup opens on the action most used, remembers last tab | Speed in the browser | S | P | password and clip extensions (gk) |
| **New 4:** CLI with colour, progress and `--json` | Human output by default, machine output on flag | Loved by power users and scripts | S | P | modern CLIs (gk) |
| **New 4:** Offline-first with sync status pill | Works offline; pill shows "Synced · Syncing · Offline" | Trust; speed | L | P C S | Things, Obsidian Sync (gk) |

### 14e. Consumer and community apps

| Feature | What it is | Why it keeps users | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 4:** Streak with freeze and repair | Streak, one freeze, paid/earned repair within 24 h | Habit with forgiveness | S–M | C G D | Duolingo (see [[Consumer and Cool App Teardowns]]) |
| **New 4:** Friend streaks | Shared streak between two users | Social obligation; pairs return | M (server) | C D | Duolingo friend streaks, Snapchat (gk) |
| **New 4:** Kudos with one tap | Lightweight appreciation on others' activity | Reciprocity; belonging | M (server) | C D | Strava kudos (gk) |
| **New 4:** Yearly recap story | Personal stats as swipeable slides with a share card | Peak-end; free marketing | M | C G P D | Spotify Wrapped, Steam Replay (gk) |
| **New 4:** Time-boxed daily prompt | Everyone posts within the same short window | Authenticity; daily ritual | M (server) | C | BeReal (gk) |
| **New 4:** Widgets for the home screen | Glanceable streak/progress widget | Mere exposure; reminders without notifications | M | C P | iOS/Android widgets (gk) |
| **New 4:** Mascot with moods | Character reacts to progress (never guilt in serious apps) | Warmth; brand recall | M | C G | Duolingo (gk) |
| **New 4:** Templates feed | Others' creations as one-tap starting points | Lowers blank-page fear; community | L | C P | CapCut templates (gk) |

### 14f. Premium-feel features (any product)

| Feature | What it is | Why it feels premium | Effort | Fits | Example |
|---|---|---|---|---|---|
| **New 4:** Instant feedback on press | Pressed state within 100 ms on pointer-down | Responsiveness reads as quality | S | all | see [[Delight and Polish Details]] §10 |
| **New 4:** Designed empty/error/offline states | Specific copy and one action per state | Nothing feels broken | S | all | [[Component State Matrix]] |
| **New 4:** Remembered state | Last tab, filters, drafts, window size survive restarts | "It knows me" | S | P S C G | Raycast, Things (gk) |
| **New 4:** One accent colour + tokens | Consistent colour, radius, spacing scale | Coherence | S | all | [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] |
| **New 4:** Theme with system follow | Light/dark/system, with per-theme tokens | Comfort; modern feel | S | all | [[Dark Mode, Glass and Neon Styles Done Right]] |
| **New 4:** Subtle sound pack (opt-in) | 3–5 short sounds with a master toggle | Tactile feel | S | G C | WinUI sounds (see [[Delight and Polish Details]] §3) |
| **New 4:** Fast cold start | Under ~1 s to interactive on a mid-range device | First impression | M | all | Everything, Linear (gk) |

### Build notes (selected New 4 features)

| Feature | Data model | UI sketch | Pitfalls |
|---|---|---|---|
| Offline progress | `Job{id, kind, startedAt, durationS, boost}` | progress bar computed from `now - startedAt`; "Ready!" badge; claim button | ⚠ Anti-pattern: trusting client time — always use server time; cap offline gains |
| Global rotating shop | none stored; seed = `floor(now / window)` | stock cards + countdown "Restocks in 03:42" | ⚠ Anti-pattern: selling "restock now" for a timer made punishing on purpose |
| Rarity ladder | `Rarity{id, name, colour, weight}` table shared by server and UI | colour on name text, frame border and drop beam; legend in the index | same colour meaning everywhere; check colour-blind contrast (add icons or labels) |
| Mini-season | `Season{id, startsAt, endsAt, tiers[]}`, `Progress{user, season, xp, claimed[]}` | horizontal tier track; free row and paid row; end date always visible | ⚠ Anti-pattern: power in the paid row; expiring purchased currency |
| Daily `/claim` streak + freeze | `Streak{userId, guildId?, count, lastClaimDay, freezes}` | one line reply with streak and next peak; relative timestamp | day boundaries in UTC; store `lastClaimDay` as a day index, not a timestamp |
| Ticket panel | `Ticket{id, guildId, openerId, threadId, status, formAnswers}` | panel embed + button → modal → private thread; Close button with transcript | rate-limit opens per user; check bot permissions before creating threads |
| Security score | `Issue{id, kind, severity, itemId, fixedAt?}` | score ring + grouped list; each row has one Fix button | never shame; never show secrets in the list; no streak pressure |
| Optimistic UI | client mutation queue `{id, op, payload, status}` | instant change; failed items get a red dot and "Retry" | ⚠ Anti-pattern: optimistic for payments or irreversible actions |
| Yearly recap | aggregated `Stats{year, metrics{}}` computed locally or nightly | 6–10 slides, stats first then fun, share card 1080×1920 | never invent numbers; let users hide slides before sharing |
| Rare-drop announcement | event `{userId, itemId, rarity, at}` broadcast server-wide | one chat line in rarity colour; throttle to 1 per 10 s | announce only top tiers, or it becomes noise |

```ts
// Streak with freeze, day-index based (works for apps, bots and games). Not run — check before use.
export type Streak = { count: number; lastDay: number | null; freezes: number };

export const dayIndex = (ms: number, tzOffsetMin = 0) =>
  Math.floor((ms - tzOffsetMin * 60_000) / 86_400_000);

export function checkIn(s: Streak, today: number, maxFreezes = 2): Streak & { usedFreeze: boolean } {
  if (s.lastDay === today) return { ...s, usedFreeze: false };          // already counted today
  if (s.lastDay === null) return { count: 1, lastDay: today, freezes: s.freezes, usedFreeze: false };
  const gap = today - s.lastDay;
  if (gap === 1) return { count: s.count + 1, lastDay: today, freezes: s.freezes, usedFreeze: false };
  if (gap === 2 && s.freezes > 0)                                         // one missed day, freeze covers it
    return { count: s.count + 1, lastDay: today, freezes: s.freezes - 1, usedFreeze: true };
  return { count: 1, lastDay: today, freezes: Math.min(s.freezes, maxFreezes), usedFreeze: false };
}
```

### Picking from section 14 by product type

| Building | Pick these first (S–M) | Add later (M–L) |
|---|---|---|
| Roblox simulator/tycoon | offline progress, rarity ladder, collection index, rebirth, catch-up income, global shop | mini-season, trading with rails, scheduled live events |
| Roblox party/social game | short rounds with verdict, props that create play, friend join bonus | kill-cam/replay, mini-season |
| Indie premium game | spectacle score tally, power ramp, collection index, daily seed | yearly recap, replay share |
| Discord community bot | setup wizard, button roles, action log, levels + role rewards | dashboard with preview, stats digest, premium per server |
| Discord game/economy bot | daily claim + freeze, spawn-and-race, rarity ladder, rare-drop line | mini-season, trading with rails |
| Security tool | emergency kit, copy-and-clear, local-only badge, security score | breach watch, travel mode, device list |
| Productivity web app | optimistic UI, Undo toast, shortcut chips, saved views | public share links, offline-first sync |
| Browser extension / CLI | one-action popup, remembered state; colour + `--json` CLI | changelog dot, sync |
| Consumer mobile app | streak + freeze, widget, mascot moods | friend streaks, kudos, yearly recap |

## Starter packs by app type

| App type | Must-haves (ship v1) | Retention layer (v1.x) | Wow / share layer |
|---|---|---|---|
| 🎮 Gaming utility | Global hotkey, per-game profiles, pause in fullscreen, tray quick actions, overlay toast, **setup diagnostics, clean uninstall** | Achievements, live meters/dock, theme skins, import/export presets, **share codes** | Community preset gallery (with rating filter), year-in-review "Your year in games", share cards, in-game overlay |
| 🛡 Security tool | Local-first, no telemetry statement, clear issues dashboard/score, one-click fixes, **minimal permissions, recovery kit** | Weekly scan streak or "secure days", notifications for new issues, version/undo history | Shareable "security score" card (no sensitive data), travel/panic mode |
| ⚙ Productivity | Command palette, keyboard shortcuts with hints, quick-entry window, natural-language input, **onboarding that lands in real work** | Templates, streaks/goals, personal stats, cloud sync (paid) | Extension store, template gallery, yearly recap |
| ✨ Consumer / cool | Instant first-run "wow", **try before sign-up**, themes, share card | Streak + freeze, milestones with animation, quests | Recap story with quiz, friend features, mascot |
| 🎮 Gaming hardware/RGB/display tool (New 2) | No login, auto-detect games → profiles, profile hotkey slots, tray-first, published idle numbers, clean uninstall | RGB sync, import from vendor suites, onboard/persistent apply | Preset gallery, share screenshot, Decky/Game Bar version |
| 🎥 Creator / streamer tool (New 2) | Browser-source widget, OBS scene switch, hotkeys, stream-safe mode | Stream Deck plugin, replay buffer | Auto-clips, AI shorts, alerts |
| 🤖 App with an AI feature (New 2) | One context-aware AI action, streaming output, accept/reject, plain credit limits | Skills/saved prompts, memory page, BYOK | Agents/scheduled tasks, MCP server |
| 🧱 Roblox game (New 2) | Daily rewards, codes, quests (see [[Monetisation]] and the Roblox notes) | Streak + freeze equivalent, badges, leaderboards | Seasonal events, UGC-style cosmetics, share moments |
| 🕹 Indie game, Godot/Unity | Fast first minute, rebindable controls, settings that stick, Steam achievements | Unlockables, daily/seed runs, personal bests | Shareable seeds or replays, level editor, Workshop |
| 📱 Mobile habit/workout app | Try before sign-up, one-tap check-in, **local-first data**, reminders asked after the first win | Streak + freeze, milestones, widgets, personal stats | Milestone share card, friend streaks, yearly recap |
| 🌐 Web app / SaaS | Fast search, keyboard shortcuts, templates, **onboarding that lands in real work**, undo toasts | Version history, saved views, team invites | Public share links, template gallery, integrations |
| 🧩 Browser extension (New 4) | One-action popup, minimal permissions with a reason for each, remembered state, keyboard shortcut | Options page with sync, changelog dot, onboarding tab on install | Share links, templates, a companion web app |
| ⌨ CLI tool (New 4) | Clear `--help` with examples, colour that respects `NO_COLOR`, progress for long tasks, `--json` output, helpful errors with the fix | Config file + `init` command, shell completions, `doctor` command | Plugins, a hosted docs site with copy buttons |
| 💬 Discord bot | Slash-command setup wizard, minimal permissions, action log, undo for automatic actions | Per-server config, daily `/claim` streak, leaderboards | Shareable config templates, server-tag rewards, dashboard share links |

## Key takeaways

- Start every app with **command palette + hotkeys + profiles + themes** — cheap, and they appear in nearly every loved app.
- Add **one habit loop** (streak + freeze, or a score to improve) and **one share loop** (cards, recap, links).
- Long-term retention comes from **community content** (gallery/workshop/plugins) — plan the file format early (versioned JSON presets, one-file packages).
- Always-on utilities need **trust features**: pause in fullscreen, disable for an hour, local-first, optional account, clean uninstall.
- The cheapest review-savers are **setup diagnostics** and **clean uninstall** — both S effort.
- Monetise **limits, cloud and cosmetics**; never take away a free feature users love.
- **New 2:** AI belongs where context already lives (section 11); creator tools win as plugins inside OBS/Stream Deck rather than as new apps (section 12).
- **New 3:** 2025–2026's strongest new hooks are **inspectable agents** (plan mode, step lists, checkpoints), **community-made onboarding** (starter packs) and **platforms absorbing utilities** (Steam's performance overlay, NVIDIA's overrides) — check platform risk before building (section 13).

## Worked example

### Steal-and-adapt: applying 3 hooks from this bank to a Discord bot, a recipe web app and a habit-tracker mobile app

**Hook 1 — Starter packs (§13b) → "Rule template packs" for a Discord moderation bot.**
- A pack = `Pack{id, title, author, rules[{trigger, action, exemptRoles[]}], version, sha256}` exported as a JSON file or a short code. The bot ships 3 seed packs on day one ("Gaming community", "Study server", "Creator fan server") so the template gallery on its dashboard is never empty.
- UI: Dashboard → Templates, cards 280×140 with title, rule icons (up to 6), author, and `Install all` (adds missing rules, never overwrites edited ones — shows "Added 5, skipped 2 you've customised").
- Share: `Share pack` copies a code and a link; importing previews every rule before install.

**Hook 2 — Plan mode + checkpoints (§13a) → safe bulk changes in a recipe/notes web app.**
- "Retag all soups as Winter" first shows a plan list ("Change 23 recipes: Tomato soup + Winter…") with checkboxes; Apply takes a checkpoint `TagSnapshot{ts, json}`; Settings → History lists the last 20 checkpoints with `Restore`.
- Imports (e.g. "Import 120 recipes from a CSV") use the same plan → apply → checkpoint flow, and checkpoints are kept for 30 days. Ties to *Version history / undo history* (§7).

**Hook 3 — "Works without X" badge + import from the incumbent (§13d, §1) → trust and switching for a habit-tracker mobile app.**
- Setup screen 1 shows three lines with tick icons: "No account needed", "Works offline", "Nothing leaves this phone unless you turn on sync".
- Import screen lists sources: CSV export from another tracker, the app's own backup file, and *Health app steps* marked "coming soon" until it's built — never claim support you don't have.
- After import: "Imported 9 habits and 412 check-ins, 2 habits skipped (custom schedules not supported yet) — see why".

## Pitfalls
- **Building section 5 (community) before sections 1–2 work.** A gallery for an app nobody uses daily stays empty — seed content yourself.
- **Copying a feature without its guardrail.** Streaks need freezes; galleries need ratings; currencies must be non-tradeable; AI changes need accept/reject.
- **Too many L features in v1.** Aim for 4–6 S features + 1–2 M features (see [[App Idea Evaluator]] section C and [[MVP Scoping and Estimation]]).
- **Points or badges for meaningless actions** (opening the app). Reward the sticky behaviours.
- **Telemetry-based features without opt-in** (rarity %, percentile ranks). Don't invent numbers.
- **Server-dependent features in a local tool** (leagues, kudos, invites) before you can run a server reliably.
- **Ignoring anti-cheat** for anything that touches games (overlays, game events, input). Read [[Anti-Cheat Compatibility Checklist]] first.
- **Copying platform-scale features (§13b–c) as a solo dev.** Custom feeds, family groups, creator rewards and lend-a-copy need servers, moderation and legal work; borrow the *idea* (packs, presets) at local scale.

## FAQ

**How many features should v1 have?** About 4–6 S features and 1–2 M features from the starter pack for your app type; L features wait for v2. See [[MVP Scoping and Estimation]].

**Which section should I read first?** Sections 1 (speed) and 7 (trust) for any Windows utility, then the starter pack row for your app type; add section 3 or 4 for one habit or share loop.

**How do I know a feature is still current?** Check the example app's teardown note and its Sources dates; section 13 lists 2025–2026 features with **unverified** marks where details weren't re-fetched.

**Can I copy a feature exactly from the example app?** Copy the mechanism and its guardrail (freeze for streaks, ratings for galleries), not the branding or assets. Check licences before reading competitors' config formats.

**Which features are safe for a security tool (2FA app, file encryptor, password manager)?** Section 7 trust features, quick search, issues dashboard, item history, import from the incumbent and the "works without X" badge. Avoid share cards with any secret data, streak pressure and AI over stored secrets.

**Which features fit a Roblox game?** Daily rewards, quests, streak + freeze, badges, codes and seasonal events (sections 3, 5 and the Roblox starter pack); the Roblox notes cover the platform rules — start at [[Roblox Development MOC]].

**What do the effort letters assume?** One part-time solo developer in C#/.NET or TypeScript with no backend; anything marked L or "(server)" needs hosting and ongoing cost.

**Where do I record a new feature idea I find?** Add a row to the matching section with the same columns and a source/date; if it fits nowhere, add it to section 13 and mark it **unverified** until checked.

**Which section 14 features are safe for a young Roblox audience?** Offline progress, collection index, rarity ladder (with odds shown on paid rolls), catch-up income and friend bonuses. Treat protectable-asset stealing, trading and paid randomness carefully — see [[Monetisation Policy, Safety and Age Rules]] and [[Dark Patterns and Ethical Monetization]].

**What makes a Discord bot sticky rather than installed-and-forgotten?** Something admins rely on (roles, tickets, logs) plus something members return to daily (levels, `/claim`, spawns). Section 14b lists both; teardowns in [[Discord Bot Teardowns - What the Top Bots Do Right]].

**What is the cheapest way to make any product feel premium?** Section 14f: instant press feedback, designed empty/error states, remembered state and one token system. All S effort. Recipes in [[Delight and Polish Details]].

## Unverified / changes fast
- Section 14 (New 4) examples are general knowledge as of 2026-12-01 unless marked; Grow a Garden and Steal a Brainrot details are summarised in [[Gaming and Social App Teardowns]] with third-party sources.
- Prices in section 10 change often (AI plans most of all); re-check against the teardown notes, which carry the check dates.
- Examples marked (gk) — Superhuman Inbox Zero, Afterburner slots, Logitech onboard memory, PowerToys OOBE, ASUS removal tool — are general knowledge.
- Bitwarden's loyalty discount and new prices are third-party summaries.
- All effort ratings are estimates.
- Section 13 (New 3) examples are general knowledge as of 2026-11-28 and were not re-fetched: ChatGPT Atlas/Pulse/agent, Comet, NotebookLM, Claude Code plan mode and checkpoints, Bluesky feeds/starter packs/lists, Discord server tags, Steam Families/Performance Monitor/Game Recording, Switch 2 GameChat/GameShare, Roblox Creator Rewards/Moments/price optimisation, Xbox full-screen experience, Click to Do, Advanced Paste, Zen Glance, FIDO Credential Exchange, Liquid Glass, Strava Athlete Intelligence, Duolingo Video Call.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — PowerToys (Advanced Paste, Command Palette), Flow Launcher and others implementing section 1 and 8 features.
- [[Reference Repos - Security and Password Apps]] — Bitwarden, KeePassXC: import/export, password history, generators.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — open-source agents and editors with plan/checkpoint patterns.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — overlays, recorders and display tools.
- [[Reference Repos - Roblox and Luau]] — daily rewards, quests and shop systems.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — components behind most UI sketches here.
- Bluesky docs (custom feeds): https://docs.bsky.app/
- FIDO Alliance (Credential Exchange specs): https://fidoalliance.org/

## Sources

Features above are drawn from the sources listed in each teardown note. Key ones:

- https://www.raycast.com/pricing
- https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast
- https://learn.microsoft.com/en-us/windows/powertoys/command-palette/overview
- https://learn.microsoft.com/en-us/windows/powertoys/fancyzones
- https://linear.app/now/how-we-redesigned-the-linear-ui
- https://www.candu.ai/blog/linear-onboarding-teardown
- https://obsidian.md/pricing
- https://culturedcode.com/things/features/
- https://www.todoist.com/karma
- https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/
- https://blog.duolingo.com/how-duolingo-streak-builds-habit/
- https://blog.duolingo.com/duolingo-leagues-leaderboards/
- https://goodux.appcues.com/blog/duolingo-user-onboarding
- https://newsroom.spotify.com/2025-12-03/2025-wrapped-user-experience/
- https://beebom.com/how-to-get-steam-replay-2025/
- https://partner.steamgames.com/doc/features/workshop
- https://discord.com/nitro
- https://discord.com/blog/discord-orbs
- https://medal.tv/premium
- https://store.steampowered.com/app/431960/Wallpaper_Engine/
- https://store.steampowered.com/app/993090/Lossless_Scaling/
- https://docs.rainmeter.net/manual/distributing-skins/
- https://github.com/lively-community/lively
- https://github.com/SteamDeckHomebrew/decky-loader
- https://nvidia.com/en-us/geforce/news/nvidia-app-download-and-features
- https://learn.microsoft.com/en-us/gaming/game-bar/guide/widget-store
- https://www.macbartender.com/
- https://cleanshot.com/pricing
- https://getsharex.com/
- https://support.1password.com/watchtower/
- https://road.cc/content/news/strava-year-sport-now-only-subscribers-317425
- https://techcrunch.com/2024/02/23/arc-browsers-new-ai-powered-pinch-to-summarize-feature-is-clever-but-often-miss-the-mark/
- https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing
- https://cursor.com/help/account-and-billing/pricing — usage pools, legacy plans (checked 2026-11-27)
- https://claude.com/pricing — tiers, API credits (checked 2026-11-27)
- https://chatgpt.com/pricing and https://openai.com/index/introducing-chatgpt-go — Go/Plus/Pro, ads (checked 2026-11-27)
- https://github.com/features/copilot/plans — AI Credits (checked 2026-11-27)
- https://streamlabs.com/ultra — creator free/paid split (checked 2026-11-27)
- https://www.elgato.com/us/en/s/marketplace — plugins, icons, profiles (checked 2026-11-27)
- https://obsproject.com/ — Studio Mode, scripting (checked 2026-11-27)
- https://www.razer.com/synapse-4 — Hypershift, migration, Synapse Web (checked 2026-11-27)
- https://www.logitechg.com/en-us/innovation/g-hub.html — games library, LIGHTSYNC (checked 2026-11-27)
- https://zen-browser.app/ — Zen Mods, workspaces (checked 2026-11-27)
- https://proton.me/blog/proton-pass-price-change — Proton Pass price
- https://alternativeto.net/news/2026/1/bitwarden-enhances-premium-and-families-plans-with-more-security-features-and-raises-prices — Bitwarden 2026 prices (3p)

## Related
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]
- [[App Teardowns MOC]] · [[App Idea Evaluator]] · [[UI Patterns That Keep Users]] · [[Onboarding Patterns That Work]] · [[Delight and Polish Details]]
- [[Paywalls and Upgrade Prompts in Desktop Apps]] · [[Free vs Pro Feature Splits]] · [[Pricing Models for Desktop Utilities]]
- [[Retention Mechanics That Work]] · [[Dark Patterns and Ethical Monetization]] · [[Player Motivation Models]]
- [[AI App Teardowns]] · [[Creator and Streaming Tool Teardowns]] · [[Peripheral and Hardware Suite Teardowns]]
- [[App Building Hub]]
