---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, game-ui, menus, onboarding]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "Buildable specs for game front-end screens: Hodent's usability pillars, main/pause/settings menu structure, a standard settings category list, inventory grids and comparison panels, shop tile and purchase-confirmation anatomy, honest monetisation rules, and teach-by-doing onboarding with hint timings, plus a Luau menu stack."
use-when: ["building a main menu, pause menu or settings screen for a game", "designing an inventory, backpack or pet index", "building a shop, daily reward or premium currency screen", "planning a tutorial or first-time user experience in a game", "making Roblox simulator menus"]
stack: [roblox, luau, unity, godot, unreal]
level: intermediate
verified: 2026-11-28
---

# Game Menus, Inventory, Shop and Onboarding

The non-HUD screens players spend a surprising amount of time in, and how to teach the game without walls of text. HUD rules: [[Game UI Types and HUD Design]]. Controller focus and glyphs: [[Game Input and Readability]]. States for buttons and tiles: [[Component State Matrix]].

> [!summary] TL;DR
> - **Get to play fast:** ≤ 2 inputs from launch to gameplay for returning players ("Continue" first, focused by default).
> - **Menus:** shallow (≤ 3 levels), instant pause that truly stops the game, B/Esc always backs out one level, focus remembered per screen, settings saved and applied immediately with previews.
> - **Inventory:** grid of 64–96 px slots (1080p) + detail/compare panel, sort/filter, rarity by **colour + border/shape + label**, stat deltas with arrows, capacity counter, bulk actions.
> - **Shop:** item preview, real price or "cost + your balance", one-tap confirm dialog for real-money or big purchases, owned state, no fake urgency; disclose odds for paid random items.
> - **Onboarding:** teach one thing at a time by doing it, just-in-time, with visual pointers; timed hints after playtested delays (e.g. 10–15 s stuck); skippable for veterans.

## Use this note when
- You are building front-end game screens (menus, settings, inventory, shop, rewards, tutorial).
- Read instead: [[First-Time User Experience]] and [[Onboarding Patterns That Work]] for app onboarding, [[Dark Patterns and Ethical Monetization]] and [[Monetisation Policy, Safety and Age Rules]] for monetisation rules, [[Game Menus Shops and Inventory References]] for examples.

## Game UX framing (Celia Hodent)

Hodent (*The Gamer's Brain*, former Epic Games UX director) splits game UX into **usability** (can players play it?) and **engage-ability** (is it fun and compelling?).
- **7 usability pillars:**
  1. Signs and feedback
  2. Clarity
  3. Form follows function
  4. Consistency
  5. Minimum workload
  6. Error prevention and recovery
  7. Flexibility (sometimes listed as "flexibility and accessibility")
- **Engage-ability pillars:** motivation, emotion, game flow.
- The pillar names come from secondary summaries and her GDC Europe 2014 slides, not checked against the book itself.

## Menus (main, pause, settings)

- **Get to play fast.** The game shouldn't need to go through multiple levels of menus before play starts (Game Accessibility Guidelines). Apple suggests a first download of 30 minutes or less, with good defaults detected from the device.
- **Pause opens instantly and actually stops the action** (Unity). In online games where pause is impossible, say so ("Game continues") and keep the menu translucent so players can see danger.
- Use menus for occasional options. Keep constantly changing info on the HUD.
- Keep menu structure shallow, use consistent back behaviour (B/Esc/back gesture) and remember the last selected item when returning.
- Grey out unavailable options instead of hiding them, and say why ("Requires level 10").
- **Settings must save** and apply immediately where possible, with previews for graphics, audio and subtitles (GAG: "Ensure that all settings are saved/remembered").
- Offer settings presets for accessibility, and show accessibility options early, ideally at first launch.
- Every menu must be fully usable with the **same input as gameplay** (controller-only, touch-only, keyboard-only). See [[Game Input and Readability]].
- Confirm destructive actions such as deleting a save or quitting without saving, but don't confirm routine ones.

### Main menu order

`Continue` (default focus, shows save name/time) → `New game` / `Play` → `Load` → `Settings` → `Extras` (credits, codex) → `Quit` (PC only; consoles and mobile don't need it). Online games: `Play` → `Modes` → `Store` → `Battle pass` → `Settings`. Keep the list ≤ 6–7 items; put news/events in a side panel, not the list.

### Pause menu

`Resume` (default focus; also bound to the pause button again) → `Settings` → `Controls` → `Restart checkpoint` → `Quit to menu` (confirm if progress would be lost). Show objective/map and a "controls" reminder on the pause screen.

### Settings categories (standard set players look for)

| Category | Typical items |
|---|---|
| Gameplay | Difficulty, camera shake, auto-aim/assist, HUD toggles, language, subtitles |
| Graphics | Preset (Low/Medium/High/Ultra/Custom), resolution, display mode, V-sync, frame cap, upscaler (DLSS/FSR/XeSS), FOV, brightness/gamma calibration screen, HDR |
| Audio | Master, music, effects, voice, UI sounds (separate sliders 0–100), output device, mono audio, dynamic range (night mode) |
| Controls | Remapping per device, sensitivity X/Y, invert Y, toggle vs hold (aim, sprint, crouch), dead zones, vibration intensity |
| Accessibility | Text size, subtitle size/background/speaker names, colour-blind modes, high-contrast outlines, reduce motion/flashing, screen reader for menus, game speed, QTE alternatives |
| Account / online | Crossplay, voice chat, privacy, parental controls |

Rules: each setting shows a short description; graphics changes preview live with "Apply / Revert in 15 s" for resolution changes; "Reset to defaults" per category.

## Inventory

- Sort and filter by **type**, plus rarity, recent, value and equipped. Give each item a clear icon **and** name (Unity).
- Use the grid for scanning and a detail panel for comparison. Show **stat deltas** (green ↑ / red ↓ **plus** arrows or signs, not colour alone).
- Code rarity with colour **and** border shape, label or pattern (colour-blind safety).
- Chunk items into categories or tabs (Miller/chunking). Show capacity ("42/60").
- Provide **bulk actions** (sell all junk, auto-sort) and a **"new" badge** that clears when the item is viewed.
- For controllers, make sure the cursor never gets lost: wrap or clamp navigation and remember focus per tab.
- For immersion, a diegetic inventory such as a backpack or Pip-Boy works, but keep it fast to use.

### Inventory layout spec (1080p)

| Part | Spec |
|---|---|
| Slot | 64–96 px square, 8–12 px gap, 4–8 px radius, rarity border 2–3 px |
| Slot content | Icon 70–80 % of slot, stack count bottom-right 16–20 px bold with outline, "NEW" dot top-right, equipped check top-left |
| Grid | 5–8 columns on PC/console, 4–5 on phones (slots ≥ 64 pt touch) |
| Detail panel | 30–40 % of width on the right: big icon, name (24–28 px), rarity label, stats list, compare deltas vs equipped, actions (Equip, Use, Sell, Drop) with device glyphs |
| Tabs | Top tabs by category, LB/RB (or Q/E) to switch |
| Empty slot | Faint outline, still focusable only if items can be placed |
| Tooltip (mouse) | Appears after 200–400 ms hover; same content as the detail panel |

**Rarity palette example** (OKLCH-picked to read on a dark `#161A22` panel, contrast computed 2026-11-27): common `#AEAEAE` (7.9:1), uncommon `#61D46A` (9.2:1), rare `#52A9FE` (7.0:1), epic `#B671F9` (5.6:1), legendary `#FC9F30` (8.4:1), mythic `#FE4F6D` (5.4:1). Pair each with a border style (none, single, double, notched, glow, animated) and the written rarity name.

## Shop / store

Research gap: no dedicated, authoritative source was found on game shop UI. The points below combine general UX heuristics with Hodent's "error prevention" pillar. Treat specific claims as practice, not research (unverified).
- **Price clarity:** show the real-money price as provided by the platform store, in local currency. If you use premium currency, show what the item costs **and** how much the player has.
- **Confirm purchases.** Hodent's example of error prevention is a confirmation before a significant purchase. Make it easy to back out.
- Show exactly what's included: preview items on the character, list bundle contents and show duplicates already owned.
- Show time-limited offers honestly. Avoid manipulative patterns such as fake urgency, confusing currency ratios, pre-selected expensive options and buttons that make "no" hard to find. Hodent also teaches game UX ethics.
- Keep the store layout consistent: featured row, categories, then item grid, with a clear "owned" state.
- Platform rules for paid random items vary by storefront and region. Apple and Google require odds disclosure for loot boxes, and Roblox has its own paid random item rules — check the current policy before shipping (see [[Monetisation Policy, Safety and Age Rules]]; details **unverified** here).

### Shop tile anatomy

```
┌──────────────────────┐
│ [LIMITED · 2d 4h]    │  ← honest timer only if the offer really ends
│                      │
│      (item art)      │  ← 60–70 % of tile, consistent lighting/angle
│                      │
│ Neon Racer Skin      │  ← name 18–22 px
│ Epic · Vehicle skin  │  ← rarity + type, muted
│ [ 💎 1,200 ]  Owned ✓│  ← price button OR owned state, never both
└──────────────────────┘
```
- Tile 220–280 px wide on PC (2–4 per row on phones), price button full width at the bottom.
- Not affordable: price still shown, button says "Need 300 more 💎" and links to the currency page — no silent failure.
- Discount: show the old price struck through **and** the percentage; only if the item was really sold at the old price.

### Purchase confirmation dialog

| Part | Spec |
|---|---|
| Title | "Buy Neon Racer Skin?" |
| Content | Item preview, what's included, price, balance before → after ("1,500 → 300 💎"), for real money the platform price and the platform's own sheet |
| Buttons | Confirm (primary, right/bottom) and Cancel (equal size, clearly labelled); **default focus on Cancel for real-money or > ~10 % of balance** (convention, unverified) |
| Input | Controller: A = confirm, B = cancel; hold-to-confirm (0.5–1 s ring) for big premium purchases prevents accidental buys |
| After | Success animation + "Equip now" / "Back to shop"; failure shows a reason and keeps the player's place |

### Rewards screens (daily rewards, level up, chests)

- Calendar strip of 7 days with today highlighted, claimed days checked, future rewards visible (goal-gradient).
- Claim button large and centred; reward fly-to-counter animation 400–700 ms; **skip/speed-up** on repeat (see [[Game Feel and Juice]]).
- Missing a day should not wipe all progress without warning; show the rule up front (streak ethics in [[Dark Patterns and Ethical Monetization]]).
- Retention loops and their psychology: [[Core Loops, Progression and Rewards]] and [[Retention Mechanics That Work]].

## Onboarding and tutorials

- **Teach through play.** Integrate onboarding into a playable tutorial so players feel successful quickly. A written tutorial should be a reference, not a gate (Apple "Designing for games"). "Include interactive tutorials" is a GAG basic guideline.
- **Just-in-time, contextual tutorials:** trigger a lesson the first time it's relevant (first pickup, new area). Move non-essential lessons out of the first session (Roblox onboarding docs).
- **Visual guidance over text:** arrows, highlights, glowing trails, in-world signs and highlighting the exact button or object (Roblox).
- **Timed hints for stuck players:** pick the delay from playtests. Roblox's example: most players found the button within 10 s, so a highlight appeared at 11 s. Show each hint only once.
- **One concept at a time:** introduce it, let the player practise safely, then mix it into real play. Working memory is small (see [[Laws of UX]]).
- **Let players control the pace:** advance text prompts at their own speed (GAG), make tutorials skippable for returning players and keep a re-playable reference such as a codex or controls screen.
- **Defer permission prompts and rating requests** until the moment they're needed and the player has had real playtime (Apple).
- **Button prompts must show the current device's glyphs** (see [[Game Input and Readability]]).
- **Validate by watching:** see whether a newcomer can figure it out without help, and A/B test hint timings (Unity, Roblox).

### First-session timeline (target)

| Time | Player should have… |
|---|---|
| 0–30 s | Control of the character / first meaningful input |
| 30 s–2 min | Done the core action once and got a reward (core loop seen) |
| 2–5 min | Seen the main progression (upgrade, level, first purchase with earned currency) |
| 5–15 min | A goal for next session (unlock teaser, daily reward, friend invite) |

(Targets are common practice for mobile and Roblox games, **unverified** as a standard; Roblox audience specifics in [[Roblox Audience and Virality]].)

### Tutorial pointer spec
- Dim the rest of the screen to 50–70 % (scrim) with a cut-out around the target, or a pulsing ring (1–1.5 s period) + arrow.
- Instruction text ≤ 8–10 words, with the device glyph ("Tap **Sell**" / "Press Ⓧ to sell").
- Never block the target with the instruction bubble; place it opposite the arrow.
- Always allow the action itself to dismiss the pointer.

## Code

Not run — check before use.
```lua
--!strict
-- Roblox: a simple menu stack so B / Esc / back button always closes the top menu,
-- and gamepad focus returns to where the player was.
local GuiService = game:GetService("GuiService")
local ContextActionService = game:GetService("ContextActionService")
local UserInputService = game:GetService("UserInputService")

type Entry = { frame: GuiObject, lastFocus: GuiObject? }
local stack: { Entry } = {}

local MenuStack = {}

function MenuStack.push(frame: GuiObject, firstFocus: GuiObject?)
	local top = stack[#stack]
	if top then top.lastFocus = GuiService.SelectedObject; top.frame.Visible = false end
	frame.Visible = true
	table.insert(stack, { frame = frame, lastFocus = nil })
	if firstFocus and UserInputService.GamepadEnabled then
		GuiService.SelectedObject = firstFocus -- only force focus for gamepad players
	end
end

function MenuStack.pop()
	local top = table.remove(stack)
	if not top then return end
	top.frame.Visible = false
	local prev = stack[#stack]
	if prev then
		prev.frame.Visible = true
		if prev.lastFocus then GuiService.SelectedObject = prev.lastFocus end
	else
		GuiService.SelectedObject = nil
	end
end

ContextActionService:BindAction("MenuBack", function(_, state)
	if state == Enum.UserInputState.Begin and #stack > 0 then
		MenuStack.pop()
		return Enum.ContextActionResult.Sink
	end
	return Enum.ContextActionResult.Pass
end, false, Enum.KeyCode.ButtonB, Enum.KeyCode.Backspace)

return MenuStack
```
(Esc is reserved by Roblox for its own menu, so Backspace / ButtonB are used here. Backspace also deletes text in TextBoxes — skip the action while a TextBox has focus via `UserInputService:GetFocusedTextBox()`.)

## Roblox purchase flows (what the platform owns)

| Purchase | Who shows the confirm | Your UI's job |
|---|---|---|
| Developer product (consumable Robux) | Roblox purchase prompt (`MarketplaceService:PromptProductPurchase`) | Tile with price in Robux (read `GetProductInfo` → `PriceInRobux`, never hard-code), "Buying…" state until `PromptProductPurchaseFinished`; grant **only** in server `ProcessReceipt` |
| Game pass (permanent) | Roblox prompt (`PromptGamePassPurchase`) | Owned state from `UserOwnsGamePassAsync` (cache, re-check on `PromptGamePassPurchaseFinished`) |
| Soft currency item (coins/gems) | **Your** confirm dialog | Balance before → after, Cancel focused for big spends, server validates price and balance |
| Paid random item (egg bought with Robux) | Roblox prompt | Show odds on the tile/detail before purchase; follow current Roblox paid random item policy ([[Monetisation Policy, Safety and Age Rules]]) |

Don't add your own confirm in front of the Roblox Robux prompt — that is a double confirm and users learn to click through it. Server-side receipt handling is in [[In-app Purchases and Subscriptions]] and [[Remotes and Networking Patterns]].

## Worked example

**Roblox shop + daily reward (galaxy-neon), 1080p reference, phone-safe.**

Shop modal: `UDim2.fromOffset(960, 600)` centred (`AnchorPoint` 0.5, 0.5), `#0F1217`, `UICorner` 16, `UIStroke` 2 px `#23272C`; backdrop `#0A0D13` at 0.4 transparency in its own full-bleed `ScreenGui`. Header 64 px: title "Shop" 32 px bold `#FAFAFB`, coin balance pill right, close button 48 × 48. Tabs 44 px tall: Pets · Boosts · Passes, selected tab text `#FAFAFB` + 3 px `#03EDF7` underline that slides 0.2 s; unselected `#9498A0`.

Tile `UDim2.fromOffset(280, 240)` in a `UIGridLayout` (`CellPadding` 16), 3 columns (2 on phones):

| Tile state | Visual | Text |
|---|---|---|
| Default | `#15181E`, stroke 2 px `#23272C`, art 160 px | Name 22 px `#FAFAFB`, rarity label 16 px in rarity colour + border style |
| Hover / gamepad focus | Scale 1.04 (mouse) / 1.06 + stroke 4 px `#03EDF7` (gamepad) | — |
| Affordable | Buy button lime `#8CF834`, `#0A0D13` text, 48 px tall full width | "🪙 1,200" as coin **icon image** + number (don't rely on emoji in Roblox fonts) |
| Not affordable | Button `#23272C`, text `#B4B7BE` "Need 300 more" | Still focusable; A/click opens "Get coins" |
| Owned | Button replaced by "Owned" + check, `#9498A0` | Not focusable as a buy target |
| Limited (real) | Top ribbon magenta `#FF40D0`, `#0A0D13` text "2d 4h left" | Only if the offer really ends |
| Robux item | Button violet `#9C6BFF` with `#0A0D13` text (≈ 5.5:1; white on this violet is ≈ 3.5:1 and fails, computed 2026-12-01) | Robux icon + price from `GetProductInfo` |

Soft-currency confirm dialog `UDim2.fromOffset(480, 300)`: "Buy Neon Dragon?", preview 96 px, "1,500 → 300 coins", buttons 200 × 48 each with 16 px gap — Cancel left (`#23272C`), Buy right (lime). Default focus on Cancel when the price is over 25 % of balance; otherwise Buy.

Daily reward: 7 cards 112 × 140 in a row (phones: 4 + 3 two-row layout), claimed = check stamp + 40 % opacity, today = 4 px cyan stroke + idle pulse 1.2 s (off under reduce motion), future = visible rewards (goal-gradient), day 7 bigger reward with orange `#FF8A3F` stroke. Claim button 240 × 56 centred. Missing a day: rule printed under the strip ("Miss a day and the streak pauses — it doesn't reset", if that is your rule).

Not run — check before use.
```lua
--!strict
-- Shop tile state renderer: one function sets every visual from data, so no state is forgotten
type TileState = "Affordable" | "TooExpensive" | "Owned"
local Theme = {
	Surface2 = Color3.fromHex("15181E"), Border = Color3.fromHex("23272C"),
	Text = Color3.fromHex("FAFAFB"), Muted = Color3.fromHex("9498A0"), Secondary = Color3.fromHex("B4B7BE"),
	Lime = Color3.fromHex("8CF834"), Ink = Color3.fromHex("0A0D13"),
}

local function renderTile(tile: Frame, state: TileState, price: number, balance: number)
	local buy = tile:FindFirstChild("Buy") :: TextButton
	local stroke = tile:FindFirstChildOfClass("UIStroke") :: UIStroke
	tile.BackgroundColor3 = Theme.Surface2
	stroke.Color = Theme.Border
	if state == "Affordable" then
		buy.Visible, buy.Selectable = true, true
		buy.BackgroundColor3, buy.TextColor3 = Theme.Lime, Theme.Ink
		buy.Text = string.format("%d", price)
	elseif state == "TooExpensive" then
		buy.Visible, buy.Selectable = true, true
		buy.BackgroundColor3, buy.TextColor3 = Theme.Border, Theme.Secondary
		buy.Text = string.format("Need %d more", price - balance)
	else -- Owned
		buy.Visible, buy.Selectable = true, false
		buy.BackgroundColor3, buy.TextColor3 = Theme.Border, Theme.Muted
		buy.Text = "Owned" -- pair with a check ImageLabel; don't rely on glyphs in the font
	end
end

return renderTile
```

## What great looks like (front-end screens acceptance)

- [ ] **Launch to play ≤ 2 inputs** for returning players; Continue focused by default; intro logos skippable after the first launch.
- [ ] **Every screen has all states:** loading (skeleton tiles), empty ("No pets yet — hatch your first egg"), error (store unavailable + Retry), offline, owned, locked-with-reason, not-affordable.
- [ ] **Controller, touch and mouse each complete** "buy an item, equip it, change a setting, back out to gameplay" without help.
- [ ] **Back always works one level** (B / Esc / Backspace on Roblox / Android back), and focus returns to the opener.
- [ ] **Prices are honest:** platform price strings, balance before → after, no fake timers or fake discounts, odds shown for paid random items.
- [ ] **One visual system across menus:** same panel, tile, button, tab and dialog styles; 2–3 radii; one primary button per dialog.
- [ ] **Motion within budget:** menu open 200–300 ms, close faster (150–200 ms), tile hover 100 ms; reward moments skippable.
- [ ] **Text readable** at the platform minimum (see [[Game Input and Readability]]); no information only in icon colour.
- [ ] **Settings persist** and apply immediately, with Reset per category.
- [ ] Visual quality compared with [[Sleek Game and Roblox UI References]] and [[Game Menus Shops and Inventory References]].

## Two menu styles that look premium (and their rules)

| Rule | Clean premium (Pokémon TCG Pocket, Balatro-tidy, Marathon-like) | Cartoon simulator (top Roblox simulators) |
|---|---|---|
| Panel | Flat or subtle gradient, 1–2 px border, radius 12–20 | Solid bright or dark panel, **3–5 px dark outline**, radius 16–24, inner gradient top-light |
| Type | One clean sans (e.g. Builder Sans/Inter-like), bold numbers | Heavy rounded display font for titles + bold sans for numbers, 2–3 px dark text stroke |
| Colour | Neutral base + one accent + rarity colours | Saturated per-menu colour (shop green, rebirth purple) on a consistent neutral frame |
| Buttons | 44–56 px, radius 10–14, subtle press scale 0.97 | 56–72 px, chunky bottom "lip" (darker 4–6 px band), press moves down 3–4 px |
| Icons | One flat or line set | Painted/3D-ish icons with dark outline, one consistent render style |
| Motion | 150–250 ms ease-out, small overshoot only on rewards | Pop-in scale 0.8 → 1.05 → 1 (Back ease, 0.25 s), spinning rays behind rewards |
| Where it fits | Card, puzzle, strategy, premium mobile, PC indie | Roblox simulators, tycoons, kid/teen casual |

Do not mix the two in one game. The cartoon style still obeys contrast, safe areas and focus rules.

## Screen specs that are often missing

### Codes / redeem screen (Roblox, mobile)
- Text box 360 × 56 at 1080p reference, placeholder "Enter code", `ClearTextOnFocus = false`, auto-uppercase on submit, trim spaces.
- Redeem button disabled until text is non-empty; result inline under the box: success "+500 coins" (green + check icon), "Code expired" / "Already used" / "Not a code" (red + icon). Server validates and rate-limits (5 tries/minute is a sensible cap).
- Never show a list of valid codes in the UI unless intended (they leak).

### Battle pass / progression track
- Horizontal track, tiers 120–160 px wide, free row and premium row clearly labelled, current tier centred on open, claimable rewards glow + red dot, locked premium tiers show a lock icon and the reward (goal-gradient).
- Header: season name, days left (real), tier "12 / 50", XP bar to next tier with numbers "340 / 1,000 XP".
- "Claim all" button when ≥ 2 rewards are claimable.

### Collection / pet index
- Grid with discovered items in full colour, undiscovered as silhouettes `rgb(255 255 255/.08)` with "?" — never show hidden rare items as fully visible if discovery is the point.
- Per-world counters "12/48", filter by rarity, sort by newest.

### Rebirth / prestige confirm
- Show exactly what resets and what you keep in two columns, the multiplier gained ("×1.5 → ×2.0 coins"), and hold-to-confirm 1 s. Celebrate after, not before.

## Unity UI Toolkit inventory slot (USS + C#)

Not run — check before use.
```css
/* Inventory.uss */
.slot { width: 80px; height: 80px; margin: 6px; border-radius: 8px;
        background-color: #15181E; border-width: 2px; border-color: #23272C; }
.slot:hover { border-color: #9498A0; }
.slot:focus { border-color: #03EDF7; border-width: 4px; scale: 1.06 1.06; }
.slot--epic { border-color: #B671F9; }
.slot--legendary { border-color: #FC9F30; }
.slot__icon { flex-grow: 1; margin: 8px; -unity-background-scale-mode: scale-to-fit; }
.slot__count { position: absolute; right: 6px; bottom: 4px; font-size: 16px; -unity-font-style: bold;
               color: #FAFAFB; -unity-text-outline-width: 1px; -unity-text-outline-color: #0A0D13; }
.slot__new { position: absolute; right: 6px; top: 6px; width: 10px; height: 10px; border-radius: 5px; background-color: #FF40D0; }
```
```csharp
using UnityEngine.UIElements;

public static class SlotFactory
{
    public static VisualElement Create(Item item)
    {
        var slot = new Button { focusable = true, name = item.Id };
        slot.AddToClassList("slot");
        slot.AddToClassList($"slot--{item.Rarity.ToString().ToLowerInvariant()}");
        var icon = new VisualElement(); icon.AddToClassList("slot__icon");
        icon.style.backgroundImage = new StyleBackground(item.Icon);
        slot.Add(icon);
        if (item.Count > 1) { var c = new Label(item.Count.ToString()); c.AddToClassList("slot__count"); slot.Add(c); }
        if (item.IsNew) { var n = new VisualElement(); n.AddToClassList("slot__new"); slot.Add(n); }
        slot.tooltip = $"{item.Name} · {item.Rarity}";          // mouse; detail panel handles focus
        slot.RegisterCallback<FocusInEvent>(_ => DetailPanel.Show(item));
        return slot;
    }
}
```
Rarity also appears as a text label in the detail panel and as a border *style* (e.g. legendary gets a corner notch image), not only colour.

## Menu transition timings

| Transition | Duration | Easing | Reduced motion |
|---|---|---|---|
| Open modal / panel | 200–300 ms (cartoon pop 250 ms) | ease-out / Back out | 150 ms fade |
| Close modal | 150–200 ms | ease-in | instant or fade |
| Tab switch | 150–200 ms content cross-fade + underline slide | ease-out | instant |
| Tile hover / focus | 80–120 ms | ease-out | border change only |
| Toast | in 200 ms, stay 3–5 s, out 150 ms | ease-out / ease-in | fade |
| Reward reveal | 0.6–1.5 s (skippable after 0.5 s) | custom | static card |

## Second worked example: PC/console RPG inventory (Unity UI Toolkit, 1080p)

| Region | Spec |
|---|---|
| Layout | Left: category tabs vertical 220 px (Weapons, Armour, Consumables, Materials, Key items); centre: 7-column grid of 80 px slots; right: detail panel 520 px |
| Tabs | LB/RB or Q/E; selected tab = accent bar 4 × 32 px + text `#FAFAFB`; unselected `#9498A0` |
| Grid | Focus starts on the first *new* item, else last focused; D-pad moves; LT/RT pages by 4 rows; capacity "87 / 120" top-right of grid |
| Detail | Icon 160 px, name 28 px, rarity label + border notch, item level, stats list with deltas vs equipped: "+12 ▲" `#61D46A` / "−4 ▼" `#FE4F6D` (sign + arrow + colour) |
| Actions | Prompt bar: Ⓐ Equip · Ⓧ Compare · Ⓨ Sort · Ⓑ Back; mouse: buttons in the detail panel + right-click context menu |
| Sorting | Y cycles Newest → Rarity → Level → Name; current sort shown "Sort: Rarity" |
| Bulk | "Sell junk" button with a preview dialog listing what will be sold and total gold, Cancel focused |
| Empty tab | Silhouette icon + "No consumables yet. Merchants in Lowtown sell potions." |

Acceptance: at 1280×800 the grid drops to 5 columns, detail panel 400 px, text ≥ 18 px effective; focus never lands on empty slots unless a move/drag mode is active; selling an item moves focus to the next slot.

## Common AI mistakes with game menus

| AI tends to… | Fix |
|---|---|
| Build a 10-button main menu | ≤ 6–7 items, Continue first |
| Confirm every action | Confirm only destructive or big spends |
| Show prices as hard-coded Robux numbers | `GetProductInfo` → `PriceInRobux`; platform price strings elsewhere |
| Grant purchases from a client remote | Server `ProcessReceipt` only |
| Use emoji as currency icons in Roblox text | `ImageLabel` icons |
| Hide locked content | Show locked + reason |
| Forget focus restoration after closing a dialog | Menu stack with remembered focus (code above) |
| Make Cancel small and grey and Buy huge | Equal-size buttons; Buy primary but Cancel clear |
| Animate every tile on open (2 s stagger) | Stagger ≤ 30 ms per tile, cap total 300 ms |

## Pitfalls

| Mistake | Fix |
|---|---|
| Logo screens + 4 menus before play | Continue focused; skip intros on repeat launches |
| Settings that don't persist | Save on change; load before first frame |
| Hidden locked options | Show locked with the reason |
| Inventory rarity by colour only | Colour + border + label |
| Focus lost after selling an item | Move focus to the next slot |
| Shop "No" button tiny or hidden | Equal-sized, clearly labelled Cancel |
| Fake timers / fake discounts | Only real limits and real old prices |
| Wall-of-text tutorial at start | Just-in-time, one concept at a time |
| Hints that repeat forever | Show once, then move to a codex |

## Key takeaways

- Hodent's model: usability (7 pillars) plus engage-ability (motivation, emotion, flow).
- Menus should be shallow, instant to pause, fully navigable with the gameplay input, and settings should always persist.
- Inventories need sort and filter, icon plus name, colour-plus-shape rarity and clear stat comparisons.
- Shops: clear prices, confirmations and no dark patterns.
- Teach by doing: use contextual, just-in-time lessons, visual pointers and timed hints tuned by playtesting.

## FAQ

**How many tabs should a Roblox shop have?**
Three or four (for example Pets, Boosts, Passes, Coins). More than that and players stop exploring; use filters inside a tab instead.

**Do I need my own confirm dialog for Robux purchases?**
No — Roblox shows its own prompt. Add your own confirm only for soft-currency spends, especially big ones.

**Where does the purchase actually get granted?**
On the server in `ProcessReceipt` for developer products, never from a client remote. The UI only shows "Buying…" and then the result. See [[In-app Purchases and Subscriptions]].

**Should the daily reward reset the streak on a missed day?**
Pausing is kinder and less manipulative; if you reset, show the rule before the player commits. See [[Dark Patterns and Ethical Monetization]].

**How long should the first-session tutorial be?**
Players should do the core action within 30 s–2 min and see progression by 5 minutes. Teach one thing at a time, just in time, and let the action itself dismiss the pointer.

**Can I hide locked items to keep the shop tidy?**
Show them locked with the reason ("Rebirth 3"): visible goals drive progression. Hide only items that are truly unavailable.

**How do I make the inventory work with a controller?**
Remember focus per tab, move focus to the next slot after selling, page with LB/RB and show a prompt bar. See [[Game Input and Readability]].

**What should a pet index look like?**
Grid of every pet with undiscovered ones as dark silhouettes, a "12/48 found" counter per world (goal-gradient) and rarity shown by colour + border + label.
**Which Roblox fonts look clean for menus?**
Builder Sans (Roblox's current UI family) for body and numbers; a heavier rounded face for titles in cartoon styles. Check the current `Font` / `FontFace` list in Creator Docs, since legacy fonts are being phased out over time (**check** current status).

**How should a premium-currency balance appear in the shop?**
Top-right pill with icon and number, tappable to open the currency page, updating with a count animation after purchases.

**Do I need a separate shop for console players?**
No. Same shop, with focus states, prompt bar and larger tiles; avoid hover-only details.

## Unverified / changes fast
- The "Cancel focused above 25 % of balance" rule in the worked example is a convention, **unverified**.
- Shop/confirmation conventions (default focus on Cancel, hold-to-confirm) are practice, not research.
- Loot box / paid random item rules per store and region change often.
- First-session timeline targets are industry rules of thumb.
- **Corrected 2026-12-01:** the worked example's violet Robux button `#9C6BFF` was computed: white text ≈ 3.5:1 (fails 4.5:1 for normal text), `#0A0D13` text ≈ 5.5:1 (passes). Use dark text on that violet, or darken the violet (e.g. `#7A45F0` with white ≈ 5.3:1).
- Roblox font availability (Builder Sans, legacy Gotham) changes; check Creator Docs.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — Roblox main menu, shop, inventory and settings blueprints.
- [[Game Menus Shops and Inventory References]] — 24 PC/console shops, passes and inventories with written specs.
- [[Roblox UI References]] — 38 simulator shops, rebirth, codes and daily-reward screens.
- [[Mobile Game UI References]] — F2P shop and reward reveals.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — tabs, dialogs and grids behaviour.
- Roblox Creator Docs, Onboarding techniques — https://create.roblox.com/docs/production/game-design/onboarding-techniques
- Game Accessibility Guidelines — https://gameaccessibilityguidelines.com/
- Xbox Accessibility Guidelines — https://learn.microsoft.com/en-us/gaming/accessibility/guidelines
- [[Sleek Game and Roblox UI References]] — 58 clean game menus, shops, collections and Roblox UIs (Laser Tag sample, Jailbreak) with rebuild specs.
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — restraint rules that apply to game menus.

## Sources
- Creative Bloq – How neuroscience and UX impacts video game design (Hodent): https://www.creativebloq.com/features/how-neuroscience-and-ux-impacts-video-game-design
- Medium (Bootcamp) – Key takeaways from Hodent's *The Gamer's Brain*: https://medium.com/design-bootcamp/finding-a-framework-for-ux-in-gaming-key-takeaways-for-understanding-usability-in-celia-hodents-9c0fcfee85f7
- Celia Hodent – Developing UX Practices at Epic Games (GDC Europe 2014 slides): https://media.gdcvault.com/gdceurope2014/Presentations/828961_Celia_Hodent.pdf
- Routledge – *The Gamer's Brain* (2nd ed.): https://www.routledge.com/The-Gamers-Brain-How-Neuroscience-and-UX-Can-Impact-Video-Game-Design/Hodent/p/book/9780367638184
- Unity – Video game UX and UI basics: https://unity.com/blog/video-game-ui-ux-basics
- Roblox Creator Docs – Onboarding techniques: https://create.roblox.com/docs/production/game-design/onboarding-techniques
- Apple HIG – Designing for games: https://developer.apple.com/design/human-interface-guidelines/designing-for-games
- Apple – App Store Review Guidelines (3.1.1 loot box odds): https://developer.apple.com/app-store/review/guidelines/
- Game Accessibility Guidelines – Basic: https://gameaccessibilityguidelines.com/basic/
- Roblox Creator Docs – GuiService / ContextActionService: https://create.roblox.com/docs/reference/engine/classes/GuiService
- Rarity colour contrast values: computed locally 2026-11-27.
- Unity – UI Toolkit USS properties reference: https://docs.unity3d.com/Manual/UIE-USS-SupportedProperties.html
- Roblox Creator Docs – MarketplaceService:GetProductInfo: https://create.roblox.com/docs/reference/engine/classes/MarketplaceService

## Related
- [[Game UI Types and HUD Design]] · [[Game Input and Readability]] · [[Game Feel and Juice]] · [[Component State Matrix]]
- [[Core Loops, Progression and Rewards]] · [[Retention Mechanics That Work]] · [[Dark Patterns and Ethical Monetization]]
- [[Monetisation Policy, Safety and Age Rules]] · [[Monetisation]] · [[UI Development]]
- [[Game Menus Shops and Inventory References]] · [[Roblox UI References]]
- [[Laws of UX]] · [[UI Review Checklist]] · [[UI Design MOC]]
- [[Sleek Game and Roblox UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
