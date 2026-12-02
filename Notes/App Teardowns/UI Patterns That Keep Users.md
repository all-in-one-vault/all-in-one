---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, ui-patterns]
source: claude-chat
cssclasses: [sec-teardowns]
type: reference
summary: "72 recurring UI patterns from the teardowns (command window, compact shelf, mode toast, zone preview, corner card, overlay widgets, recap story, issues dashboard, AI side panel, diff chips…) with baseline Fluent/NN/g specs, build recipes and brand colours — including 16 game, Roblox and Discord-bot patterns (left-rail HUD, currency pill, restock card, rarity cards, collection index, reward pop, season track, panel messages, paginated lists, rank cards) with state specs, number-abbreviation and paginated-leaderboard recipes."
use-when: ["laying out a launcher, tray app, overlay or dashboard", "picking animation timings, radii and toast durations on Windows", "building a recap, celebration, issues dashboard or health-check page", "designing an AI panel or accept/reject flow", "checking brand colour rules for Discord, Spotify, Strava integrations"]
level: intermediate
stack: [windows, wpf, winui3, webview2, css]
---

# UI Patterns That Keep Users

> [!summary] TL;DR
> - The dominant power-user pattern is the **floating command window + Ctrl/Cmd+K action panel + bottom action bar with key hints** (Raycast, Command Palette, Linear).
> - On Windows use **Fluent's 83 / 167 / 250 ms** with `cubic-bezier(0,0,0,1)` in and `cubic-bezier(1,0,1,1)` out; **8 px** radius for windows and flyouts, **4 px** for controls.
> - **Neutral chrome, colour for meaning**; generate themes from 3 inputs (Linear: 98 variables → 3) instead of hand-picking.
> - **Show the result before committing** (zone overlays, Studio Mode preview, AI diffs) and **confirm invisible changes** with a toast (FancyZones' 1500 ms default is a proven start).
> - **Emotional peaks** (celebrations, recaps, loading moments) are what people remember; **ambient surfaces** (tray, dock, pinned widgets) keep utilities present.
> - **New (2026-12-01):** patterns 57–72 for games, Roblox and Discord bots (left-rail HUD, currency pill, restock card, rarity cards, reward pop, season track, panel messages, paginated lists) with state specs and recipes.
> - Earlier pass: patterns 38–50 (AI side panel, diff chips, suggestion chips, device stage, key grid, Studio Mode, docks, live key icons, theme-per-workspace and more).

## Use this note when
- You are laying out any app screen and want a proven pattern with numbers.
- You need Windows timing, radius and sound specs.
- **Read instead:** [[Motion and Micro-interactions]] for motion theory; [[Delight and Polish Details]] for micro-interaction and sound specs; [[Platform Design Languages]] and [[Modern Windows Look and Fluent Design]] for platform rules; [[Web and SaaS UI References]] and [[Game HUD References]] for visual references; [[UX Patterns for AI Features]] for AI-specific rules.

Recurring UI patterns from the teardowns ([[Productivity and Launcher Teardowns]], [[Gaming and Social App Teardowns]], [[Consumer and Cool App Teardowns]], [[Paid Utility Teardowns]], [[Gaming Companion and Creator Economy Teardowns]]). Each pattern: what it looks like, why it works, how to build it, and who does it. Pair with [[Feature Ideas Bank]]. Motion theory lives in [[Motion and Micro-interactions]]; micro-interaction and sound specs in [[Delight and Polish Details]]; platform rules in [[Platform Design Languages]].

**Marks:** **(v)** = verified on an official page (design docs, brand guidelines, vendor blog). **(gk)** = from general knowledge of the app, not confirmed on a fetched page. **(3p)** = third-party source only. **(spec)** = my recommended starting value for building, not measured from the app.

---

## Baseline specs (use these unless you have a reason not to)

| Spec | Value | Source |
|---|---|---|
| Fast / normal animation (Windows) | **83 ms** (faster), **167 ms** (fast), **250 ms** (normal) — WinUI `ControlFasterAnimationDuration`, `ControlFastAnimationDuration`, `ControlNormalAnimationDuration` | Microsoft Learn (v) |
| Easing — entering | **Fast Out, Slow In: `cubic-bezier(0, 0, 0, 1)`** | Microsoft Learn (v) |
| Easing — exiting | **Slow Out, Fast In: `cubic-bezier(1, 0, 1, 1)`** | Microsoft Learn (v) |
| Easing — Material 3 | emphasized decelerate `0.05, 0.7, 0.1, 1`; standard `0.2, 0, 0, 1` | [[Motion and Micro-interactions]] |
| Corner radius (Windows 11) | **8 px** windows, flyouts, dialogs, teaching tips; **4 px** buttons, list backplates, tooltips, bars/sliders; **0 px** when snapped/maximised or where two straight edges meet | Microsoft Learn (v) |
| Response limits | **0.1 s** feels instant (no feedback needed) · **1 s** flow unbroken (show a busy cursor beyond) · **10 s** attention lost (needs % progress + cancel) | NN/g (v) |
| Toast on screen | **1500 ms** default, range 300–10,000 ms | FancyZones (v) |
| Overlay opacity | **50%** default for zone overlays | FancyZones (v) |
| Minimum click target | 32×32 px desktop, 40×40 px for touch/handheld (spec); Apple's 44 pt rule for touch (gk) | — |
| App sounds | WinUI `ElementSoundPlayer` kinds: Invoke, Show, Hide, MoveNext, MovePrevious, GoBack, Focus (focus cycles 4 variants so it isn't monotonous); volume is relative to and never above system volume | Microsoft Learn (v) |

---

## Pattern table

| # | Pattern | What it looks like | Why it keeps users | Seen in |
|---|---|---|---|---|
| 1 | **Floating command window** | Centred, borderless window; search field on top; result list with icons; footer showing the active key hints | One place for everything; gets faster with use | Raycast (v), Flow Launcher, Command Palette (v), Arc Command Bar |
| 2 | **Action panel on Ctrl/Cmd+K** | Second-level menu of actions for the selected result | Depth without cluttering the main list | Raycast (v), Command Palette (v) |
| 3 | **Compact-until-needed** | Small search box that grows when results appear; optional "shelf" of pinned items with Alt+1…9 | Feels light; doesn't block the screen | Command Palette compact mode (v), Raycast Compact Mode (v) |
| 4 | **Keyboard hints everywhere** | Shortcut chips beside menu items and in a bottom action bar | Teaches mastery passively | Raycast action bar (v), Linear onboarding keycaps (3p) |
| 5 | **Three-pane layout** | Left nav rail/sidebar · list · detail/chat | Familiar, dense, scannable | Discord, Linear, Obsidian, 1Password (gk) |
| 6 | **Hideable sidebar with vertical tabs** | Sidebar holds tabs, search, bookmarks; content gets full width when hidden | Calm focus mode on demand | Arc |
| 7 | **Colour = context** | Each workspace/space/project has a colour shown in a frame or dot | Instant orientation | Arc Spaces, Todoist project colours |
| 8 | **Generated themes** | Theme from base + accent + contrast in a perceptual colour space | Custom themes always look right; high-contrast built-in | Linear (LCH, 98 → 3 variables) (v) |
| 9 | **Neutral chrome, colourful content** | Grey/neutral UI; colour reserved for status, accents and user content | Timeless, content stands out | Linear ("blue limited") (v), Spotify (artwork carries colour; never overlay or blur it) (v) |
| 10 | **Display-type pairing** | Display cut of the font for headings, text cut for body (e.g., Inter Display + Inter) | Expressive but readable | Linear (v) |
| 11 | **Glass / translucent backdrops** | Mica/acrylic/blur behind panels; glass styles | Modern native feel on Win 11/macOS | Command Palette backdrops (v), Raycast for Windows acrylic blur (v), Bartender 7 Liquid Glass (v) |
| 12 | **Clean page that hides details** | Item opens to a white page; extra fields tucked behind icons | Calm; complexity appears only when needed | Things (v), Notion |
| 13 | **Slash menu** | Typing `/` opens an insert menu inline | Fast creation without toolbars | Notion (gk) |
| 14 | **Drag-to-place add button** | A "+" you drag to where the new item should go | Self-teaching, delightful | Things Magic Plus (v) |
| 15 | **Corner thumbnail after action** | Small floating card bottom-corner with quick actions after capture | Next step is one click; easy to dismiss | CleanShot X, ShareX task menu |
| 16 | **On-screen toast for mode change** | Large text label briefly shown centre/top (e.g., layout name), configurable position/duration | Confirms invisible changes | FancyZones layout indicator (v) |
| 17 | **Overlay zones / previews while dragging** | Semi-transparent numbered zones appear during a drag | Shows the outcome before committing | FancyZones (v) |
| 18 | **Edge dock with live bands** | Thin persistent bar with pinned commands and live CPU/GPU/RAM meters | Ambient value; app stays visible | Command Palette Dock (v), Rainmeter |
| 19 | **Grid gallery with hover preview + properties panel** | Thumbnails grid, filters/tags on top, settings sliders on the right | Browsing is fun; tweaking is immediate | Wallpaper Engine, Lively (gk) |
| 20 | **Story-slide recap** | Full-screen vertical slides, huge numbers, bold colour, motion, final share card | People watch to the end and post the last slide | Spotify Wrapped, Steam Replay |
| 21 | **Celebration screen** | Full-screen animation on milestone; mascot transforms; share button | Emotional peak that sticks in memory | Duolingo streak milestone (v) |
| 22 | **Chunky tactile buttons** | Rounded buttons with a darker bottom edge that "press down" | Playful, tappable, game-like | Duolingo (colours 3p, mechanic gk) |
| 23 | **Mascot as messenger** | Character delivers reminders, celebrations, errors | Personality; guilt/joy nudges | Duolingo Duo (v), Duolingo widget (v) |
| 24 | **Activity feed cards** | Card per activity with map/image, big stats, one-tap reaction | Social reward per post | Strava, Medal clip wall |
| 25 | **Profile as trophy case** | Showcases, badges, animated avatar frames, backgrounds | Identity; reasons to collect | Steam, Discord |
| 26 | **Issues dashboard** | Categories with counts (weak, reused, breached…) each opening a fix list | Converts anxiety into a to-do list | 1Password Watchtower (v) |
| 27 | **Progress pies/rings** | Small circular progress beside projects | Quiet motivation | Things (v) |
| 28 | **Loading as a moment** | Content folds/animates while AI works, with haptics | Waiting feels intentional | Arc Search Pinch to Summarize (v) |
| 29 | **Desktop *is* the UI** | No main window; skins/widgets live on the desktop; tray icon to manage | Constant presence | Rainmeter (v) |
| 30 | **Tray-first utility** | App lives in tray/menu bar; left-click toggles, right-click quick actions | Out of the way but one click away | f.lux, Bartender/Ice (gk) |
| 31 | **Bottom action bar** (new) | Footer strip: current command title + toast on the left, context actions with shortcuts on the right; ⌘K opens all actions | Keeps status, feedback and shortcuts in one predictable place | Raycast (v) |
| 32 | **Hotkey overlay with pinnable widgets** (new) | One hotkey dims the game and shows panels; widgets can be pinned and made click-through | Use tools mid-game without alt-tab | NVIDIA App Alt+Z (v), Xbox Game Bar Win+G (v) |
| 33 | **Health-check page** (new) | List of checks with green/amber/red status and a "Fix" button each | Self-serve support; prevents "doesn't work" reviews | Common in system tools (gk); gap seen in Lossless Scaling reviews |
| 34 | **Undo toast instead of confirm** (new) | Action happens immediately; toast with Undo for a few seconds | Fast and forgiving | Gmail-style (gk) |
| 35 | **Empty state that teaches** (new) | Illustration + one sentence + one action, specific to that empty view | No dead ends; teaches the next step | Command Palette empty shelf tip (v) |
| 36 | **Keycap mini-lesson** (new) | 2–4 large keycap graphics the user presses to continue | Builds keyboard habit in the first minute | Linear onboarding (3p) |
| 37 | **Handheld side panel** (new) | Right-side, single-column, controller-navigable quick menu with plugin tabs | Fits the Steam Deck/handheld way of working | Steam Deck Quick Access Menu + Decky Loader (v for Decky) |
| 38 | **AI side panel / artifact pane** (new 2) | Chat on one side, the produced object (doc, app, diff) on the other | The result is a thing you keep, not text in a scroll | Claude Artifacts, Cursor agent panel, Dia (gk) |
| 39 | **Inline diff with accept/reject chips** (new 2) | Green/red changes in place, Accept / Reject buttons with shortcuts | Users stay in control of AI or bulk changes | Cursor (gk) |
| 40 | **Suggestion chips in an empty composer** (new 2) | 3–4 pill buttons with example requests under an empty input | Teaches what's possible without docs | ChatGPT, Claude (gk) |
| 41 | **Streaming text with a Stop button** (new 2) | Output appears word by word; Stop replaces Send while running | Wait feels shorter; user can cancel | ChatGPT, Claude (gk) |
| 42 | **Device stage** (new 2) | Large render of the connected device; click a part to configure it | Spatial mapping — "this button does that" | Razer Synapse, Logitech G HUB (gk) |
| 43 | **Virtual key grid** (new 2) | Grid mirroring physical keys; drag actions from a list onto keys | Direct manipulation | Stream Deck app (gk) |
| 44 | **Preview/Program split (Studio Mode)** (new 2) | Two panes: what you're editing and what's live; Transition button between | Safe changes during live use | OBS Studio Mode (v) |
| 45 | **Dockable, pop-out panels** (new 2) | Panels can be rearranged or torn out into windows | Each user builds their own cockpit | OBS docks (v) |
| 46 | **Live key/button icons** (new 2) | Icons change to show state (muted, live, recording) | Glanceable status | Stream Deck (gk) |
| 47 | **Theme per workspace** (new 2) | Each workspace/space has its own colour or gradient frame | Context at a glance | Arc Spaces, Zen workspaces |
| 48 | **Credits / usage meter** (new 2) | Small bar showing usage left this period, with reset date | Honest limits reduce anxiety and tickets | Raycast AI credits, Cursor weekly pool (gk for UI) |
| 49 | **Sticky go-live control** (new 2) | One large Start/Go Live button always in the same place, with status colour | Fitts's law for the most important action | OBS, Streamlabs (gk) |
| 50 | **Citation chips** (new 2) | Numbered source chips inline with an answer | Trust via checkability | Perplexity, Arc Search Browse for Me |
| 51 | **Agent step list** (new 3) | Live checklist of what an agent is doing ("Opened 3 tabs… Filling form…") with Stop and Take over buttons | Makes autonomous work inspectable and interruptible | ChatGPT agent/Atlas, Claude Code, Comet (gk) |
| 52 | **Translucent layered chrome ("Liquid Glass")** (new 3) | Controls float on refractive, translucent layers that adapt tint to content beneath | Content-first look; feels current on Apple platforms | Apple iOS/macOS 26 Liquid Glass, Bartender 7 styling (gk; Bartender v) |
| 53 | **Ask-this-page sidebar** (new 3) | Assistant pinned to the window edge that already knows the current page/document | No copy-paste; context is free | Dia, Atlas, Gemini in Chrome (gk) |
| 54 | **Audio/format switcher for outputs** (new 3) | Same content offered as text, mind map or a two-voice audio overview | A new format is shareable and novel | NotebookLM Audio Overviews (gk) |
| 55 | **Toast → action bridge** (new 3) | A confirmation toast that, when hovered or hot-keyed (e.g. Ctrl+Alt+Z within 5 s), offers Undo or Edit | Turns an invisible auto-change into a correctable one | Gmail undo + FancyZones toast combined (spec) |
| 56 | **Permission-free mode banner** (new 3) | A line stating "Works without Screen Recording / admin / account" in setup and settings | Trust becomes a visible feature | Bartender 7 (v), NVIDIA App optional login (v) |

---

## Pattern state specs for the five most-built patterns (new)

| Pattern | States to design | Spec (starting values) |
|---|---|---|
| 1 Floating command window | Closed · Opening · Empty query (recents) · Results · No results · Loading (async source) · Error (source failed) | Open ≤100 ms; fade+scale 0.98→1 over 83 ms; empty query shows 5 recents + 3 suggestions; no-results row offers web/alt search; async sources show a 2 px indeterminate bar under the field, never a spinner |
| Mode/profile toast | Hidden · Showing · Stacked (2nd change within 1.5 s replaces text, not a new toast) · Hover-paused | 1500 ms on screen, 167 ms in/83 ms out, bottom-centre of the active monitor, 48 px tall, `WS_EX_NOACTIVATE` |
| Issues dashboard (Watchtower-style) | Never checked · Checking · All clear · Issues (by severity) · Offline (last result + date) | Score 0–100 at 40 px; chips per category with counts; "Last checked 10:42" always visible; all-clear state is a calm illustration, not confetti |
| Usage meter | Under 80% · 80–99% (amber) · 100% (red + fallback action) · Reset day | 6 px bar, label "7 of 20 · resets 1 Dec"; never block existing work at 100% |
| Preview/apply (Studio Mode) | Live · Preview dirty · Applying · Reverted (timeout) | Amber 4 px strip while dirty; auto-revert 15 s in fullscreen games; Enter applies, Esc reverts |

---

## Patterns 57–72: games, Roblox and Discord bots (new, 2026-12-01)

The first 56 patterns lean towards desktop and web tools. These come from the game, Roblox and Discord-bot teardowns ([[Gaming and Social App Teardowns]] games section, [[Discord Bot Teardowns - What the Top Bots Do Right]]) and the premium references in [[Sleek Game and Roblox UI References]]. Specs are starting values (spec) unless marked.

| # | Pattern | What it looks like | Why it keeps users | Seen in |
|---|---|---|---|---|
| 57 | **Left-rail HUD buttons** | 4–7 square icon buttons stacked on the left edge (Shop, Pets, Quests, Settings), each with a notification dot | Everything one tap away; dots pull players to new content | Roblox simulators (gk) |
| 58 | **Currency pill with "+"** | top-centre or top-left pill: icon, abbreviated number (12.4K), a "+" that opens the shop | Constant progress feedback; one path to buying | most Roblox and mobile games (gk) |
| 59 | **Restock countdown card** | shop header "Restocks in 03:42" with the stock grid below; sold-out items greyed with a stamp | Scarcity and a reason to check back | Grow a Garden-style shops (gk) |
| 60 | **Rarity-coloured item card** | card border, name colour and background glow by rarity; odds line for paid rolls | Status readable at a glance | pet/loot games, Pokétwo (gk) |
| 61 | **Collection index grid** | grid of all items, unknown ones as dark silhouettes, "37 / 120" progress | Completion drive | Pet Sim-style indexes, Vampire Survivors unlocks (gk) |
| 62 | **Reward pop with sunburst** | centred item scales in with overshoot, rotating light rays behind, "Claim" button | Peak moment; screenshot bait | Roblox reward screens (gk) |
| 63 | **Quest tracker strip** | top-left list of 1–3 active goals with progress bars; tick and slide-out on completion | Always a next goal | most games (gk) |
| 64 | **Season/tier track** | horizontal scroll of tiers, free row and premium row, end date pinned | Cadence; visible future rewards | Fortnite Battle Pass (gk) |
| 65 | **Server-wide announcement banner** | slim banner at top: "X hatched a Legendary!" in rarity colour, 3 s | Social proof; aspiration | simulators (gk) |
| 66 | **Short-round results podium** | top 3 on a podium with votes or scores, everyone else in a list, "Next round in 10" | Social stakes; fast replay | Dress to Impress-style games (gk) |
| 67 | **Discord: panel message** | embed with title, short description and 1–3 buttons that stays pinned in a channel | A permanent entry point to a bot feature | Ticket Tool, role menus (gk) |
| 68 | **Discord: ephemeral result + action row** | private reply with the result and buttons (Retry, Undo, Settings) | Personal, uncluttered, actionable | well-built bots (gk) |
| 69 | **Discord: paginated list** | embed list of 10 items with ◀ ▶ buttons and "Page 2/7"; buttons disable after timeout | Large data without spam | leaderboards, inventories (gk) |
| 70 | **Discord: setup wizard in components** | select menus and modals in sequence, progress "Step 2 of 4", Skip and Back | Fast, guided activation | modern bots (gk) |
| 71 | **Discord: rank/profile card image** | generated image with avatar, level bar and stats | Identity; shared in chat | MEE6, Arcane-style level bots (gk) |
| 72 | **Streamer/privacy mode toggle** | one toggle hides names, codes and personal info on screen | Trust; creators can play on stream | games, desktop tools (gk) |

### State specs for the most-built new patterns

| Pattern | States to design | Spec (starting values) |
|---|---|---|
| 58 Currency pill | Idle · Gain (count-up + pop) · Spend (quick count-down) · Not enough (shake + red flash) · Huge number | count-up 300–600 ms ease-out; abbreviate ≥1,000 with one decimal (1.2K, 3.4M, 5.6B); shake 3 × 4 px in 250 ms when unaffordable |
| 59 Restock card | Counting down · Restocking (shimmer 1 s) · Fresh stock (new badge 10 s) · Sold out item | countdown in mm:ss, monospace digits; never shows negative time |
| 62 Reward pop | Hidden · Popping (Back easing 350 ms) · Idle (rays rotate 20°/s) · Claimed (shrink to the currency pill, 250 ms) | darken the background to 50%; tapping anywhere claims; skip with Esc/B |
| 67 Panel message | Active · Module disabled (buttons disabled + note) · Bot missing permission (admin-only ephemeral warning on click) | short title, 1–2 line description, buttons with emoji + label |
| 69 Paginated list | Page n · First page (◀ disabled) · Last page (▶ disabled) · Timed out (all disabled) · Empty ("No entries yet — be the first") | timeout 2–5 minutes; only the invoking user can page, others get an ephemeral "Run the command yourself" |

### Recipe: number abbreviation (any language)

Not run — check before use.

```lua
--!strict
local SUFFIXES = { "", "K", "M", "B", "T", "Qa", "Qi" }
local function abbreviate(n: number): string
	local i = 1
	local x = math.abs(n)
	while x >= 1000 and i < #SUFFIXES do
		x /= 1000
		i += 1
	end
	local s = if i == 1 then string.format("%d", math.floor(x)) else string.format("%.1f", math.floor(x * 10) / 10)
	s = s:gsub("%.0$", "")                 -- 2.0K -> 2K
	return (if n < 0 then "-" else "") .. s .. SUFFIXES[i]
end
-- abbreviate(1234) -> "1.2K", abbreviate(5600000) -> "5.6M", abbreviate(999) -> "999"
```

```js
// Web/Node: Intl does this for you, locale-aware.
const fmt = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });
fmt.format(1234);     // "1.2K" in English locales
```

### Recipe: paginated leaderboard in a Discord bot (discord.js v14)

Not run — check before use.

```js
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, EmbedBuilder } from 'discord.js';

export async function sendLeaderboard(interaction, rows, pageSize = 10) {
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  let page = 0;
  const render = () => {
    const slice = rows.slice(page * pageSize, page * pageSize + pageSize);
    const embed = new EmbedBuilder()
      .setTitle('Leaderboard')
      .setColor(0x5865f2)
      .setDescription(slice.length
        ? slice.map((r, i) => `**${page * pageSize + i + 1}.** <@${r.userId}> · ${r.score.toLocaleString()}`).join('\n')
        : 'No entries yet — be the first.')
      .setFooter({ text: `Page ${page + 1}/${pages}` });
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('lb:prev').setEmoji('◀').setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
      new ButtonBuilder().setCustomId('lb:next').setEmoji('▶').setStyle(ButtonStyle.Secondary).setDisabled(page >= pages - 1),
    );
    return { embeds: [embed], components: [row], allowedMentions: { parse: [] } };
  };

  const msg = await interaction.reply({ ...render(), fetchReply: true });
  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 3 * 60_000 });
  collector.on('collect', async i => {
    if (i.user.id !== interaction.user.id) {
      return i.reply({ content: 'Run /leaderboard to browse it yourself.', ephemeral: true });
    }
    page += i.customId === 'lb:next' ? 1 : -1;
    await i.update(render());
  });
  collector.on('end', () => {
    const disabled = render();
    disabled.components[0].components.forEach(b => b.setDisabled(true));
    msg.edit(disabled).catch(() => {});
  });
}
```

Newer discord.js versions prefer `withResponse` over `fetchReply` and `flags: MessageFlags.Ephemeral` over `ephemeral: true` — check the version you install (**unverified** exact versions). Components V2 layouts are covered in [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## What great looks like — pattern quality bar (new)

- [ ] Every pattern used has all its states designed (tables above and [[Component State Matrix]]).
- [ ] Touch targets ≥44 px on mobile and Roblox touch; controller focus visible on every button.
- [ ] Notification dots clear when the content is seen, not only when it's used.
- [ ] Colour meaning is consistent (rarity, danger, success) and never colour-only — add icons or text.
- [ ] Numbers abbreviate consistently and count smoothly; no layout jumps when digits change (tabular figures).
- [ ] Discord components disable on timeout; only the invoking user can drive personal controls.
- [ ] Premium look checked against a reference note: [[Sleek Game and Roblox UI References]], [[Sleek SaaS and Web App UI References]], [[Sleek Mobile App UI References]], [[Sleek Desktop App UI References]].

## Common AI mistakes with these patterns

| Mistake | Fix |
|---|---|
| Notification dots that never clear | clear on view; cap at one dot per rail button |
| Too many HUD buttons (10+) on mobile | 4–7 on the rail; the rest inside a "More" menu |
| Rarity shown only by colour | add a label or icon for colour-blind players |
| Discord buttons that anyone can press on someone's personal panel | check `interaction.user.id` against the owner |
| Countdown computed on the client clock | compute from server time; clients only display it |
| Embeds with walls of text | 1–2 lines plus fields; move detail behind a button |

## Pattern recipes (for building)

### Command palette (patterns 1–4, 31)
- **Window (spec):** 640–720 px wide, search field 52–56 px tall with 18–20 px text, rows 40–44 px with 20–24 px icons, max 8–9 visible rows, bottom action bar 36–40 px. 8 px outer radius on Windows 11 (v), 4 px row highlight radius (v). Raycast's real dimensions weren't published — measure if you want to match it.
- **Open:** fade + 4–8 px upward slide over **167 ms** with `cubic-bezier(0,0,0,1)`; **close** in 83 ms with `cubic-bezier(1,0,1,1)` (Fluent v). Hide on focus loss.
- **Behaviour:** fuzzy search across commands, settings, recent items; show recents/pinned when empty. Enter = primary action, Ctrl+Enter = secondary, Ctrl+K = action menu, Esc = back/close, Alt+1…9 = run nth, Alt+Shift+1…9 = select nth (v, Command Palette).
- **Action bar (Raycast v):** left = current command name or toast text; right = primary action label + its shortcut, then "Actions ⌘K".
- **Prefix modes** (`>`, `??`, `$`, `=`) shown as a chip inside the field when active.
- **Compact mode:** collapsed height = search field only; Down/Tab expands (v). Animate height in 167 ms.
- **Stack:** WPF/WinUI 3 window with `WindowStyle=None`, `Topmost`, acrylic/Mica via `DwmSetWindowAttribute`; Raycast for Windows uses .NET 8 + WPF hosting WebView2 if you prefer a web UI (v).

### Profiles + toast (patterns 16, 7)
- Number hotkeys apply a profile; show a toast with the profile name. **Copy FancyZones' defaults (v): top-centre, text `#FFFFFF` on `#262626`, text size 36, padding 12, 1500 ms, user-configurable 300–10,000 ms and 7 positions.**
- Toast motion (spec): fade in 83–167 ms, hold, fade out 167 ms; no slide for a mode toast (it should feel like a status, not a notification).
- Give each profile a colour shown in the tray icon/frame and as a 3–4 px stripe at the toast's left edge (spec).
- Toast window must be click-through and never take focus (`WS_EX_NOACTIVATE | WS_EX_TRANSPARENT`).

### Zone / drop preview (pattern 17)
- Layered full-monitor window; zones drawn at **50% opacity** (v) with a 2 px border; highlighted zone uses accent colour; zone number centred at 48–64 px (spec).
- Show on drag start (Shift held), update on mouse move at display refresh, hide on drop. Optional "make dragged window transparent" (v) helps users see the layout.

### Corner card after an action (pattern 15)
- **Spec:** 280–320 px wide, bottom-right with 16–24 px margin, 8 px radius, shadow; thumbnail + 3–4 icon buttons (Copy, Save, Edit, Share) + close.
- Slide in from the edge over 167–250 ms decelerate; **auto-dismiss after ~5 s, paused while hovered**; drag the thumbnail out to drop the file into another app.
- Never steal focus (critical during games).

### Overlay with pinnable widgets (pattern 32)
- One hotkey toggles a full-screen dim layer (40–60% black, spec) with a top bar of tools; widgets are separate windows that can be **pinned** (stay visible when the overlay closes) and set **click-through** so the game receives clicks (Xbox Game Bar v). NVIDIA lets users choose which stats appear and their **position, colour and size** (v).
- Default hotkeys to avoid clashing with: Alt+Z (NVIDIA overlay), Alt+Shift+F10 (NVIDIA Instant Replay), Win+G (Game Bar), Shift+Tab (Steam), F8 (Medal) — (v for NVIDIA overlay/replay and Game Bar; Medal F8 from Medal's site; Steam gk).
- Use an external overlay window, not injection — see [[Overlays, FPS Counters and Anti-Cheat Safety]].

### Recap story (pattern 20)
- 6–10 slides: big number → top item → comparison/percentile → playful "personality/club" → quiz → share card.
- Add eligibility threshold so it feels earned (Spotify: 30+ songs, 5+ artists).
- **Export sizes (spec):** 1080×1920 story and 1080×1080 square PNG; safe margin 120 px top/bottom for story UI.
- Slide transitions 250–350 ms; numbers count up over 600–900 ms with ease-out (spec).
- Share card: privacy toggle (public/friends/private, as Steam Replay), badge for finishing. Keep stats real — Wrapped 2024's AI-heavy version flopped and 2025's stats-first version drew 200M+ engaged users in 24 h (TechCrunch).

### Celebration (patterns 21–23)
- Trigger at milestones (7, 30, 100, 365). Keep it short (≤3 s, spec) and skippable; always end with a share button. Duolingo's milestone animations lifted new-learner 7-day retention by 1.7% (v).
- Pair one sound + (on devices that have it) one success haptic; see [[Delight and Polish Details]].

### Chunky tactile button (pattern 22)
- **Spec:** 48–56 px tall, 12–16 px radius, bold uppercase or title-case label; a solid bottom "lip" 4 px tall in a darker shade of the fill. On press: translate down 4 px and remove the lip over **~80 ms**; release springs back.
- Duolingo's Feather Green is **`#58CC02`** and its button shadow is listed as **`#46A302`** — both third-party sources (3p); Duolingo's own design site names Feather Green as the core colour but the hex wasn't readable.
- For a gaming app: works for primary CTAs (Boost, Scale, Start), not for dense settings.

### Issues dashboard (pattern 26)
- Header: big number of open issues + "last checked" time. Rows: category icon, name, count, chevron; severity colour on a 4 px left stripe (spec).
- Each row opens a list with one-click Fix per item, and a "Fix all safe issues" button.
- Show "checked on this device" for trust (1Password computes Watchtower locally — v).

### Health-check page (pattern 33)
- Rows: check name · status pill (OK / Warning / Problem) · one-line explanation · Fix button or "How to fix" link.
- Run on first launch, after updates, and from the tray ("Run health check"). Export results as text for support emails.
- Example checks for a gaming utility: running as admin when needed, game in borderless/windowed mode, conflicting overlays detected, GPU driver version, power plan.

### Empty state (pattern 35)
- 64–96 px illustration or icon, one headline (≤6 words), one sentence, **one** primary button. Command Palette's empty-shelf tip explains how to pin a command (v) — copy that specificity.

### AI side panel and diff chips (patterns 38–41)
- **Layout (spec):** conversation column 360–420 px; artifact/result pane takes the rest; on narrow windows the result opens as a full-width sheet with a back arrow.
- **Composer:** pinned to the bottom, 48–56 px min height, grows to ~8 lines; Enter sends, Shift+Enter new line; Send button becomes **Stop** while streaming.
- **Empty state:** 3–4 suggestion chips (pill buttons, 32–36 px tall) built from the user's real context ("Summarise this week's meeting notes").
- **Diffs:** changed lines tinted green/red at ~15% opacity on the surface colour; **Accept** (Ctrl+Enter) and **Reject** (Esc) chips at the top-right of each change; "Accept all" only when there are >3 changes.
- **Streaming:** append text without moving the scroll position if the user has scrolled up; show a "Jump to latest" chip instead.
- **Rules:** never apply AI changes silently; always show which data was sent ([[UX Patterns for AI Features]]).

### Device stage and key grid (patterns 42–43, 46)
- **Device stage (spec):** device render centred, 50–60% of the content width; hotspots as 24–32 px circles with numbers; clicking one opens a right-side panel (320–380 px) with the binding.
- **Key grid:** cells 72–96 px square with 8 px gaps, matching the physical layout; drag from an action list on the right; live icons swap instantly on state change; pair colour with a shape for colour-blind users.
- Good fit for multi-monitor tools (wallpapers, window layouts, display settings): a **monitor stage** — click a monitor to edit its settings, drag an app onto a monitor to bind it.

### Studio Mode preview (pattern 44)
- Two equal panes: **Preview** (editing) left, **Program** (live) right, a **Transition** button between (OBS v).
- For a settings or theme editor (a game's graphics menu, an app's theme): Preview = proposed settings on a demo panel; Program = current; **Apply** with a 15-second "Keep these settings?" auto-revert, the same safety net as Windows display changes (spec).

### Credits / usage meter (pattern 48)
- Thin 4–6 px bar under the AI or cloud feature header, label "312 of 500 left · resets 1 Dec"; amber at 80% used, red at 95% (spec).
- Click opens a sheet explaining what one unit buys and the upgrade option — the honest version of a paywall ([[Paywalls and Upgrade Prompts in Desktop Apps]]).

### Brand-colour quick reference (for integrations and share targets)
| Brand | Value | Source |
|---|---|---|
| Discord Blurple | **`#5865F2`** (Light Blurple `#E0E3FF`) | discord.com/branding (v) |
| Spotify artwork | corner radius 4 px small/medium, 8 px large; fallback bg `#191414`; logo ≥70 px, icon ≥21 px | Spotify design guidelines (v) |
| Strava | link colour **`#FC5200`**; "Connect with Strava" button 48 px tall (96 @2x) | Strava API guidelines (v) |
| Duolingo Feather Green | `#58CC02` | third-party palettes (3p) |
| Steam store background | `#1b2838`-ish | (gk) |
| NVIDIA green | `#76B900` | brand colour (gk) |
| Razer green | `#44D62C` | brand colour (gk) |
| Proton purple | `#6D4AFF` | brand colour (gk, **unverified**) |

---

## Key takeaways

- The **floating command window + action panel + key hints (bottom action bar)** is the dominant pattern in modern power-user apps.
- Use **Fluent's 83/167/250 ms and `cubic-bezier(0,0,0,1)` in / `(1,0,1,1)` out** on Windows; 8 px radius for windows and flyouts, 4 px for controls.
- **Neutral chrome with colour for meaning** (status, context, user content) ages well; generate themes instead of hand-picking 98 colours.
- **Show the result before committing** (zone overlays, previews) and **confirm invisible changes** (toasts — 1.5 s is a proven default).
- **Emotional peaks** — celebrations, recaps, loading moments — are what people remember and share.
- **Ambient surfaces** (tray, dock, widgets, pinned overlay widgets) keep utilities present without demanding attention.
- **AI and bulk changes need preview + accept/reject** (patterns 38–41, 44); hardware-style apps benefit from spatial UIs (device stage, key grid).

## Worked example

### Steal-and-adapt: applying 3 patterns from this note to a focus-timer tray tool (and one to a clipboard-history tool)

**Pattern 16 mode toast (FancyZones) → session-change toast.**
- Trigger: a focus or break session starts, by schedule or hotkey.
- Window: 300×48 px, 8 px radius, Mica-alt or solid `#202124` at 92% opacity, bottom-centre of the monitor with the foreground window, 64 px above the taskbar; `WS_EX_NOACTIVATE | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW` so it never takes focus or clicks.
- Content: 20 px colour swatch (preset colour) + "Deep work · 50 min" in 14 px Segoe UI Variable Semibold. Shown 1500 ms; 167 ms fade/slide-up in, 83 ms fade out. A second change within 1.5 s replaces the text.
- Setting: Settings → Notifications → `Show session toast` (on), `Position` (bottom-centre / top-right), `Duration` (0.5–5 s). Hidden in exclusive fullscreen and during screen sharing.

**Pattern 44 Studio Mode → preview/apply in the theme editor.** See the state spec above: amber strip while dirty, Enter applies, Esc reverts; theme changes preview on a demo timer card before they touch the real one.

**Pattern 3 compact-until-needed + 37 handheld side panel → tray flyout that grows.**
- Left-click tray icon: 320×180 flyout above the tray (Windows 11 flyout style, 8 px radius) with the running session, a large remaining-time ring and three preset buttons.
- `Show more` expands it to 320×420 with today's sessions and the schedule; state is remembered. On handheld or touch devices (screen < 9" or `Touch` setting on), controls are 48 px tall and the flyout docks to the right edge full-height.

**Clipboard-history tool — pattern 1 + 2 + 4:** the quick-search window (680 px wide, 44 px rows, Ctrl+K actions, bottom key-hint bar) specified in [[Productivity and Launcher Teardowns]] worked example; plus pattern 56 — the setup screen states "Works offline. No account needed."

## Pitfalls
- **Animations longer than 250 ms on frequent actions** — the app feels slow. Keep long motion for rare peaks.
- **Overlay or toast windows that take focus** — breaks games. Use `WS_EX_NOACTIVATE | WS_EX_TRANSPARENT`.
- **Colour as the only signal** (profile colour, status pill, key icon) — fails colour-blind users; add a name, icon or shape ([[Accessibility Checklist]]).
- **Copying Raycast's pixel sizes from screenshots** — they aren't published; use the spec ranges and measure.
- **Using brand colours you don't own** in your own chrome — only use them for "Connect with…" and share targets, following each brand's guidelines.
- **Hover-only controls** — unusable on handhelds and touch screens.
- **Glass/acrylic behind text with no scrim** — contrast fails on busy wallpapers.
- **Mascot and chunky buttons in a security tool** — playful patterns can undercut trust.
- **Copying Liquid Glass onto Windows** — translucent layers clash with Fluent's Mica; use Mica/acrylic per [[Modern Windows Look and Fluent Design]].

## FAQ

**Which pattern should every utility have?** A confirmation toast for invisible changes (pattern 16) and an escape hatch in the tray. Both are S effort and prevent "did it work?" confusion.

**Mica, acrylic or solid backgrounds on Windows 11?** Mica for long-lived main windows, acrylic for transient flyouts and menus, solid for overlays drawn over games (translucency over game content hurts readability). See [[Modern Windows Look and Fluent Design]].

**How big should the command window be?** About 640–720 px wide, a 48–56 px search field and 40–48 px rows, showing 6–8 results; measure against Command Palette rather than copying Raycast screenshots.

**How long should toasts stay?** 1.5 s for confirmations (FancyZones default), 4–6 s for toasts with an action (Undo), and never auto-dismiss errors that need a decision.

**Do these patterns work for gamepad/handheld users?** Use pattern 37 (handheld side panel), 40–48 px targets, focus visuals and focus sounds; avoid hover-only controls. See [[Game Input and Readability]].

**Can I use brand colours (Discord blurple, Spotify green) in my app?** Only on "Connect with…" buttons and share targets, following each brand's guidelines; never as your own accent.

**How do I make AI patterns (38–41, 51) safe in a utility?** Preview + accept/reject, a visible step list for multi-step actions, Stop always available, and nothing applied silently. See [[UX Patterns for AI Features]].

**Where are fully specified component behaviours?** In the Reference Library's component specs — see Real-world references below.

**Which patterns should a Roblox simulator start with?** 57 left-rail HUD, 58 currency pill, 62 reward pop, 63 quest tracker and 61 collection index — then 59 restock card if the game has a shop rotation.

**Which patterns make a Discord bot feel polished?** 67 panel messages, 68 ephemeral results with an action row, 69 paginated lists that disable on timeout, and 70 setup wizards.

## Unverified / changes fast
- Patterns 57–72 are general knowledge from the game and bot teardowns as of 2026-12-01; recipe code was not run; discord.js option names (`fetchReply`/`withResponse`, `ephemeral`/`flags`) changed across v14 releases.
- Pixel sizes marked (spec) are recommendations, not measurements.
- Duolingo, NVIDIA, Razer, Proton and Steam colours are third-party or general knowledge.
- Patterns 38–43 and 46–49 are described from general knowledge of the apps (gk); only OBS docks/Studio Mode were checked on a vendor page (2026-11-27).
- Fluent timing tokens are stable but check WinUI release notes when upgrading.
- Patterns 51–56 (new 3) and the state specs are from general knowledge plus my recommended values (spec), not measured on 2026-11-28.

## Real-world references
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — palettes, toasts, flyouts, tables: states and keyboard behaviour.
- [[UI Component Behaviour Specs - Inputs and Selection]] — sliders, toggles, hotkey boxes, pickers.
- [[Screen Blueprints - Common App and Web Screens]] — settings, dashboards, onboarding and pricing screen layouts.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys, Flow Launcher and WinUI Gallery-style apps implementing these patterns.
- WinUI 3 Gallery source: https://github.com/microsoft/WinUI-Gallery — every Fluent control with code.
- Fluent 2 design system: https://fluent2.microsoft.design/
- Apple Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines/

## Sources

- https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing
- https://learn.microsoft.com/en-us/windows/apps/design/style/rounded-corner
- https://learn.microsoft.com/en-us/windows/apps/design/style/sound
- https://www.nngroup.com/articles/response-times-3-important-limits/
- https://linear.app/now/how-we-redesigned-the-linear-ui
- https://learn.microsoft.com/en-us/windows/powertoys/command-palette/overview
- https://learn.microsoft.com/en-us/windows/powertoys/fancyzones
- https://www.raycast.com/
- https://raycast.com/blog/a-fresh-look-and-feel
- https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast
- https://www.candu.ai/blog/linear-onboarding-teardown
- https://culturedcode.com/things/features/
- https://www.howtogeek.com/888738/ways-arc-transforms-your-web-browser-experience/
- https://cleanshot.com/
- https://getsharex.com/
- https://www.macbartender.com/
- https://blog.duolingo.com/streak-milestone-design-animation/
- https://blog.duolingo.com/widget-feature/
- https://brandpalettes.com/duolingo-colors/
- https://www.webdesignhot.com/design.md/duolingo/
- https://newsroom.spotify.com/2025-12-03/2025-wrapped-user-experience/
- https://developer.spotify.com/documentation/design
- https://discord.com/branding
- https://developers.strava.com/guidelines/
- https://nvidia.com/en-us/geforce/news/nvidia-app-download-and-features
- https://learn.microsoft.com/en-us/gaming/game-bar/guide/widget-store
- https://github.com/SteamDeckHomebrew/decky-loader
- https://techcrunch.com/2024/02/23/arc-browsers-new-ai-powered-pinch-to-summarize-feature-is-clever-but-often-miss-the-mark/
- https://support.1password.com/watchtower/
- https://partner.steamgames.com/doc/marketing/pointsshopitems
- https://www.rainmeter.net/
- https://obsproject.com/ — Studio Mode, Multiview, docks (checked 2026-11-27)
- https://zen-browser.app/ — workspaces, compact mode (checked 2026-11-27)
- https://www.razer.com/synapse-4 — floating tips, redesigned navigation (checked 2026-11-27)

## Related
- [[Sleek Game and Roblox UI References]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Mobile App UI References]] · [[Sleek Desktop App UI References]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
- [[App Teardowns MOC]] · [[Feature Ideas Bank]] · [[Delight and Polish Details]] · [[Onboarding Patterns That Work]]
- [[Motion and Micro-interactions]] · [[Platform Design Languages]] · [[Modern Windows Look and Fluent Design]] · [[Design Systems and Tokens]]
- [[Laws of UX]] · [[Accessibility Checklist]] · [[UI Review Checklist]]
- [[UX Patterns for AI Features]] · [[Web and SaaS UI References]] · [[Game HUD References]]
- [[AI App Teardowns]] · [[Peripheral and Hardware Suite Teardowns]] · [[Creator and Streaming Tool Teardowns]]
