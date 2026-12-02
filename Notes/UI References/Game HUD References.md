---
created: 2026-11-27
updated: 2026-11-30
verified: 2026-11-27
tags: [ui-reference, game-hud]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "23 in-play game HUD screenshots and concepts (Hades, Valorant, Apex, Fortnite, LoL, Rocket League, Zelda, Cyberpunk, sci-fi FUI) each with a written layout, palette, type and rebuild spec an AI can work from without seeing the image."
use-when: ["designing an in-game HUD for a Roblox or PC game", "building an FPS counter, crosshair or stats overlay for PC gaming", "adding hit, kill or headshot feedback", "designing a ping wheel, quick-swap or radial menu", "styling a sci-fi or neon HUD panel", "picking where to place timers, health and minimap"]
level: intermediate
---

# Game HUD References

> [!summary] TL;DR
> - **Corners for status, centre for action.** Every shooter here keeps health/ammo in the bottom corners or bottom centre and keeps the middle 40% of the screen empty except for brief feedback (headshot medal, "ELIMINATED", ping wheel).
> - **Shared info goes top centre.** Score, round timer and boss bars sit in a 20–30% wide strip at the top centre (Valorant, Rocket League, LoL, Spider-Man 2, Hades boss bars).
> - **Panels are dark and translucent, never opaque.** Typical surface is a near-black navy at 55–85% opacity (`#0F1923`, `#010A13`, `#141414`) with 1px light or gold borders; text is off-white (`#ECE8E1`, `#F0E6D2`), not pure white, on large panels.
> - **One or two loud accent colours carry meaning.** Ally teal/blue vs enemy red, gold for currency, a single brand accent (lime in Doom, cyan + magenta in Spider-Man 2, coral + cyan in Cyberpunk).
> - **Temporary layers beat permanent widgets.** "30 SECONDS REMAINING", kill banners and lock-on markers appear, do their job, then fade.
> - **For PC overlays (FPS counters, session timers, clip recorders):** copy LoL's tiny top-right stat text (FPS and ping), the HUD Clock card for a session timer, and the chamfered lime-on-black Doom panel for a settings popup. See [[Overlays, FPS Counters and Anti-Cheat Safety]].

## Use this note when
- You are laying out an in-play HUD (health, ammo, abilities, timers, minimap) for a Roblox or PC game and want proven positions and sizes.
- You are designing feedback moments: kill, headshot, hit, "time running out", boss arrival.
- You are building a radial menu (ping, emote, quick chat) or a quick-swap inventory strip.
- You are building a PC gaming overlay (FPS counter, crosshair, session clock, recording indicator) and want it to look native to games.
- **Read instead:** [[Game Menus Shops and Inventory References]] for full-screen shops and inventories, [[Mobile Game UI References]] for touch layouts, [[Roblox UI References]] for Roblox-specific looks, [[Game UI Types and HUD Design]] for the theory (diegetic vs non-diegetic), [[Game UI Implementation in Engines]] for engine code.

Most screenshots come from [Interface In Game](https://interfaceingame.com/), with HUD concepts from Dribbble and ArtStation. Part of [[UI References MOC]]. Percentages below are of screen width (x) and height (y), measured on 16:9 thumbnails; px values assume 1920x1080 unless stated. "est." means estimated by eye.

> [!tip] What to look for in any HUD
> 1. **Corners for status, centre for action.** Keep the middle of the screen clear.
> 2. **Show it only when it matters.** Hide bars when they are full, show them when they change.
> 3. **Make feedback loud.** Hit markers, kill banners and damage numbers should get stronger as the moment gets bigger.
> 4. **Keep one visual language.** Use the same icon style, outline and colour meaning everywhere.

## Action / roguelike

*(Screenshot `game-hud-references-01-hades-fight-hud.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/hades/hades-fight-500x281.jpg -->
Source: [Hades – Fight screenshot](https://interfaceingame.com/screenshots/hades-fight/)
- Health and resources sit low-left and the ability slots are compact, so the busy arena stays readable. The hand-painted frame style matches the art.

> [!example]- Spec: Hades fight HUD
> **What:** PC/console isometric roguelike (Supergiant), combat HUD with boss, 16:9.
> **Layout:** Boon column on the left edge, x 1–9%, y 33–85%: 2 staggered columns of diamond icons ~90px, small "Lv.2" tags, "+8" overflow count. HP bar bottom-left x 2–19%, y 92–95% (~330x18px) with "122 / 160" to its right and a red gem "1 / 3" (death defiances). Two boss bars top centre, each ~16% wide, small caps name above ("THESEUS", "THE MINOTAUR"). Currency bottom-right "342" + coin. Grey floating damage numbers ("144").
> **Palette:** `#364E3E` / `#262F27` arena (measured), `#0C0F0F` shadow, `#C8202A` HP and boss fill (est.), `#1A1414` bar trough, `#E8B84A` gold coin (est.), `#F2E9D8` numbers, boon frames tinted per god (`#E0507A`, `#F2D33A`, `#8A4FD0` est.).
> **Type:** Small-caps serif display for names (est. Trajan/Cinzel-like), condensed serif numerals ~24px, light text with dark drop shadow.
> **Components:** Bars have a thin ornate dark frame, flat fill, no gradient; icons are diamonds with a coloured 2px rim; HUD sits on the art with no backing panel.
> **Why it works:** All persistent info hugs the left and bottom edges; the centre is pure combat. Boss bars only exist during the fight.
> **Rebuild:** Roblox: left boon column as Frame + UIGridLayout (2 cols, 45° rotated ImageLabels), HP as Frame with child fill `Size = UDim2.fromScale(hp/max,1)`, Font.Cinzel-like via FontFace (est.). CSS: `clip-path: polygon(50% 0,100% 50%,50% 100%,0 50%)` for diamond icons.

*(Screenshot `game-hud-references-02-hades-in-game-hud.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/hades/hades-in-game-500x281.jpg -->
Source: [Hades – In game screenshot](https://interfaceingame.com/screenshots/hades-in-game/)
- The calm-room version of the same HUD. Compare it with the fight shot to see what stays and what fades.

> [!example]- Spec: Hades calm-room HUD
> **What:** Same game, between fights, 16:9.
> **Layout:** Identical anchors to the fight shot: boon column left (6 diamonds, "+3" overflow), HP bar bottom-left "56 / 125" with 4 small round buff pips above it, "3 / 3" defiances, keys "1" and currency "300" bottom-right, a small resource count top-left ("2"). No boss bars, no damage numbers.
> **Palette:** `#2C452E` / `#18301F` / `#040504` room (measured), `#3A6E43` green glow, HUD colours unchanged from the fight shot (`#C8202A` HP, `#E8B84A` gold, `#F2E9D8` text).
> **Type:** Same serif numerals; nothing new.
> **Components:** Same widgets; calm state simply removes the event layer.
> **Why it works:** The persistent layer never moves, so muscle memory holds; only the event layer (boss bars, numbers) comes and goes.
> **Rebuild:** Split your HUD into two ScreenGuis or two CSS layers: `persistent` (always on) and `events` (tweened in/out). Toggle the events layer on combat start/end instead of hiding individual widgets.

*(Screenshot `game-hud-references-03-doom-eternal-combat-hud.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/doom-eternal/doom-eternal-combat-500x281.jpg -->
Source: [Doom Eternal – Interface In Game](https://interfaceingame.com/games/doom-eternal/)
- An aggressive FPS HUD. Health, armour and ammo are grouped near the bottom corners in strong colours that are read in a split second.
- Correction (2026-11-27): the saved image is the **mission summary "Combat" tab**, not the in-play HUD. The spec below describes the image.

> [!example]- Spec: Doom Eternal mission summary (Combat tab)
> **What:** PC/console FPS (id Software), post-level summary screen, 16:9.
> **Layout:** Breadcrumb tag top-left ("CAMPAIGN / MISSION" over "EXULTIA" ~40px) in an angled tab. Main panel centred x 6–94%, y 18–86%, chamfered 45° corners, title tab "COMBAT" at top. Tab row of 4 parallelogram pills with A/E bumper hints. Score "7/10" (orange numeral ~60px). Progress strip of 10 parallelogram cells in 3 groups: 5 lime, 3 orange-outlined (2 filled, 1 pale), 2 magenta; each group has a hexagon badge and caps label below. Footer key hints bottom-left in parallelogram keycaps.
> **Palette:** `#010101` bg (59%, measured), `#1A160D` panel tint, `#60632D` olive frame, `#B4E61E` lime primary (est.), `#F07A1E` orange active tab/score (est.), `#B0285E` magenta secret cells (est.), `#E8E8D8` text.
> **Type:** Squared, wide, all-caps sans (est. Eurostile Extended / Rajdhani Bold), titles ~36px, labels 12–14px.
> **Components:** Chamfered panels with 2px lime outline and inner 1px line; parallelogram tabs (skew -20°); hexagon badges; one diagonal light-streak sweep across the strip.
> **Why it works:** One loud hue per state (done, partial, locked) reads in a glance; the chamfer shape language repeats everywhere.
> **Rebuild:** CSS: `clip-path: polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px)` + `outline` via a second layer; tabs `transform: skewX(-20deg)`. Roblox: chamfers need 9-slice ImageLabels (SliceCenter). Overlay use: this lime-on-black chamfer look suits an FPS-overlay settings popup.

*(Screenshot `game-hud-references-04-hollow-knight-hit-feedback.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/hollow-knight/hollow-knight-hit-500x281.jpg -->
Source: [Hollow Knight – Interface In Game](https://interfaceingame.com/games/hollow-knight/)
- A tiny HUD (masks plus a soul vessel) leaves room for the art. Hits are sold by screen effects rather than by more UI.

> [!example]- Spec: Hollow Knight minimal HUD + hit effects
> **What:** 2D metroidvania (Team Cherry), exploration/combat, 16:9.
> **Layout:** Everything in one top-left cluster, x 6–30%, y 6–24%: soul vessel circle ~9% width (~170px) with a white swoosh frame; 5 mask icons in a row to its right (3 filled white, 2 empty grey), each ~2.2% width; geo currency "51" with a cluster icon below; "+1" gain ticker under it that fades. Rest of the screen has no UI.
> **Palette:** `#000000` (47%, measured), `#1D3153` / `#2B4665` / `#0C132B` blue cave, `#597089` mist, `#F4F4F4` masks and numbers, `#8A8F96` empty masks and vessel fill.
> **Type:** Serif numerals (est. Trajan Pro), ~28px, white, no stroke.
> **Components:** No panels or backings; icons are hand-drawn white shapes. Hit feedback = white slash streaks, particle bursts, brief screen shake and freeze-frame.
> **Why it works:** The HUD takes under 5% of the screen, so the art and the hit effects carry the feel. See [[Game Feel and Juice]].
> **Rebuild:** Roblox: one Frame top-left with UIListLayout (Horizontal) of ImageLabels for masks; swap image on damage. Overlay use: the same "one small corner cluster, no panel" rule is the right default for an FPS counter.

## Shooters / competitive

*(Screenshot `game-hud-references-05-apex-legends-ping-menu.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/apex-legends/apex-legends-ping-menu-500x281.jpg -->
Source: [Apex Legends – Interface In Game](https://interfaceingame.com/games/apex-legends/)
- The radial ping wheel is a model for quick, context-based communication without typing. The same idea works for emote or quick-chat wheels.

> [!example]- Spec: Apex Legends ping wheel
> **What:** Battle royale FPS (Respawn), radial ping menu open in-match, 16:9.
> **Layout:** Wheel centred on the crosshair, outer diameter ~54% of screen height (~580px). 8 segments at 45° with a diamond icon each; hovered segment is a lighter slice with a red icon. Inner circle ~45% of wheel diameter holding the label "SOMEONE'S BEEN HERE" (caps, ~20px) and "BACK" hint. Compass strip top centre x 33–67% with bearing "358" in a box. Bottom-left: portrait + name + shield/health bar. Bottom-right: weapon card, ammo "8 / 247", slots 1/2. Subtitle box bottom centre.
> **Palette:** `#352F2B` / `#856B60` / `#C5B195` desert world (measured), `#1E1E1E` wheel at ~60% opacity, `#F2A71B` amber ping icons (est.), `#E8402A` enemy red (est.), `#DA292A` Apex red, `#FFFFFF` text.
> **Type:** Condensed geometric sans, all caps for labels (est. DIN / Barlow Condensed), 14–20px.
> **Components:** Ring with thin white separators, translucent fill, progress arc on the inner ring; icon diamonds 28px.
> **Why it works:** Hold key, flick direction, release: 8 options reachable without looking; label confirms the choice in the centre.
> **Rebuild:** Pick the segment with `floor(((atan2(dy,dx)+2π+π/8) mod 2π)/(π/4))`. Roblox: 8 ImageLabels placed on a circle (`UDim2.fromScale(0.5+cos(a)*r,0.5+sin(a)*r)`), centre Frame with UICorner (1,0). CSS: `conic-gradient` for the highlighted slice.

*(Screenshot `game-hud-references-06-apex-legends-quick-swap.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/apex-legends/apex-legends-quick-swap-500x281.jpg -->
Source: [Apex Legends – Interface In Game](https://interfaceingame.com/games/apex-legends/)
- A quick-swap prompt: small and placed near the crosshair, so you never look away.

> [!example]- Spec: Apex Legends quick swap
> **What:** Same game, loot quick-swap over a dropped item, 16:9.
> **Layout:** Full-width translucent band y 39–61%. Left half: title "QUICK SWAP" centred, below it one item row (icon + "Shotgun Shells" + "x80" right-aligned) ~26% width. Right half: 4x2 grid of square inventory slots ~82px each with 6px gaps; the slot to be replaced has a white 2px outline; count badge bottom-right of each slot. Ammo-type pips (red squares) just under the crosshair.
> **Palette:** `#70655C` / `#342B26` / `#54504C` world (measured), `#141414` band at ~70% opacity, `#2A2A2A` slot fill, `#B8322A` shotgun-ammo red (est.), `#C98B2A` armor gold (est.), `#FFFFFF` text.
> **Type:** Same condensed caps sans; title 18px, item 14px, counts 12px.
> **Components:** Flat square slots, 1px grey border, coloured icon tile, small numeric badge; no rounded corners.
> **Why it works:** The choice appears at eye height next to the crosshair, so the player keeps aim on the world.
> **Rebuild:** Roblox: Frame band (BackgroundTransparency 0.3) + UIGridLayout (CellSize 82x82, CellPadding 6). CSS: `backdrop-filter: blur(6px); background: rgb(20 20 20 / .7)`. Overlay use: a full-width translucent band is a good pattern for a temporary "profile switched" toast.

*(Screenshot `game-hud-references-07-valorant-buy-phase.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/valorant/valorant-buy-phase-500x281.png -->
Source: [Valorant – Interface In Game](https://interfaceingame.com/games/valorant/)
- The round timer and team status sit at the top centre. That is the one place both teams look, so it works as a shared clock.

> [!example]- Spec: Valorant buy phase
> **What:** Tactical FPS (Riot), buy phase at round start, 16:9.
> **Layout:** Top-centre score band x 21–79%, y 2–7%: 5 ally portraits on a teal plate (health underline each), score "2", timer "0:13" in a hex-cut box, score "0", enemy portraits on a red plate. Centre banner x 41–59%, y 13–24%: round badge "3", "DEFENDERS", "BUY PHASE" (~40px caps), "PRESS B TO BUY". Minimap top-left circle ~22% of height. Bottom centre: HP "100" with shield "50" badge, then ability slots C/Q/E/X with teal charge pips. Credits "3,600" bottom-right.
> **Palette:** `#694B44` / `#493E45` / `#C5B0A8` map (measured), `#0F1923` panel navy at ~60% (est.), `#4BE3B0` ally teal (est.), `#FF4655` enemy red (Valorant brand), `#ECE8E1` off-white text.
> **Type:** Tall condensed display for big numbers and banners (est. Tungsten / DIN Next Condensed), labels 11–12px caps with wide tracking.
> **Components:** Hard-edged plates with angled ends, thin 1px off-white outlines, no rounding, translucent fills.
> **Why it works:** Shared info (timer, score, who is alive) is centred top where every player checks it; personal info is bottom centre under the gun.
> **Rebuild:** CSS: `clip-path: polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)` for angled plates. Roblox: plates as Frames + UIStroke 1px `#ECE8E1` transparency 0.6, timer TextLabel Font.GothamBlack (stand-in) TextScaled.

*(Screenshot `game-hud-references-08-valorant-headshot-feedback.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/valorant/valorant-headshot-500x281.png -->
Source: [Valorant – Interface In Game](https://interfaceingame.com/games/valorant/)
- Kill and headshot feedback: short, icon-led and layered by how important the event is.

> [!example]- Spec: Valorant headshot medal + combat report
> **What:** Same game, right after a headshot kill and death, 16:9.
> **Layout:** Headshot medal bottom centre x 45–55%, y 70–89%: skull in a circle ~90px with a teal tick ring and a "HEADSHOT" caps label below. Kill feed top-right (killer, weapon icon, victim on teal/red plates). Combat report panel right x 79–99%, y 27–72%: "KILLED BY" card with a banner art, then a table of 4 rows (damage dealt / taken per enemy). Bottom bar: HP "100", abilities, ammo "14 | 39". Score band top centre "5 – 7", timer "1:12".
> **Palette:** `#88655E` / `#75412C` / `#5F3C2D` map (measured), `#4BE3B0` teal medal and ally (est.), `#FF4655` enemy red, `#0F1923` panel at ~70%, `#ECE8E1` text.
> **Type:** Medal label 12px caps wide tracking; numbers condensed ~32px.
> **Components:** Medal: circular badge + segmented ring that animates in, holds ~1s, fades. Report: zebra-free table, 1px row dividers.
> **Why it works:** Feedback scales with importance: kill = small feed row, headshot = centre medal, death = full report panel.
> **Rebuild:** Tween in: scale 1.3→1.0 + transparency 1→0 over 120ms, hold 900ms, fade 250ms. Roblox: TweenService on UIScale.Scale and ImageTransparency. See [[Motion and Micro-interactions]].

*(Screenshot `game-hud-references-09-fortnite-build-mode-hud.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/fortnite/fortnite-build-500x281.jpg -->
Source: [Fortnite – Interface In Game](https://interfaceingame.com/games/fortnite/)
- Switching modes changes the bottom bar from weapons to build pieces. The layout stays the same while the content swaps.

> [!example]- Spec: Fortnite build mode
> **What:** Battle royale TPS (Epic), build mode active, 16:9.
> **Layout:** Bottom-right build bar: 4 piece slots (wall, floor, stairs, cone) ~5.5% width each with key hints X C V Y above; selected slot has a white outline. Materials column above it (wood "30", brick "0", metal "0"); pickaxe slot "F" below. Health and shield bars bottom centre x 39–62%, y 87–92% ("0 | 100", "100 | 100"). Minimap top-right ~16% width with storm timer "0:04", players "96", kills "0" under it. Compass top centre. Context prompts (EDIT G, BUILD, MATERIAL, ROTATE R) float beside the blueprint piece.
> **Palette:** `#0F5415` / `#347651` grass, `#AFCBD7` sky (measured), `#5BD43B` health green (est.), `#3EA6FF` shield blue (est.), `#4F8CFF` blueprint at 50% (est.), `#FFFFFF` text with dark shadow.
> **Type:** Burbank Big Condensed Black (Fortnite font), caps, white with 2px dark drop shadow; counts ~20px.
> **Components:** Square slots with 2px light border, slight bevel, translucent dark fill; keycap chips (white square, dark letter).
> **Why it works:** Same slot grid for weapons and build pieces means one layout to learn; prompts appear next to the thing they act on.
> **Rebuild:** Roblox: one hotbar Frame + UIListLayout; swap child icons on mode change instead of building a second bar. Font.LuckiestGuy or FredokaOne as a free Burbank stand-in (est.).

*(Screenshot `game-hud-references-10-fortnite-enemy-kill.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/fortnite/fortnite-enemy-kill-500x281.jpg -->
Source: [Fortnite – Interface In Game](https://interfaceingame.com/games/fortnite/)
- Elimination feedback in the bright, cartoon Fortnite style. A good benchmark for Roblox combat games.

> [!example]- Spec: Fortnite elimination
> **What:** Same game, team mode, moment of a kill, 16:9.
> **Layout:** "ELIMINATED <name>" just below the crosshair, centre x 40–60%, y 69%: white caps + red name. Kill feed bottom-left (3 lines, coloured names). Squad list top-left (4 names with health bars). Team score under the minimap: "GOAL: 100", blue "91" vs red "49" bars. Weapon bar bottom-right: 6 slots with rarity-coloured backgrounds and ammo counts; materials above. Ammo "3 | 30" bottom centre.
> **Palette:** `#37799F` / `#B9BFC4` / `#CFD5D8` snow scene (measured), `#E83A3A` enemy name red (est.), `#2E8BEF` team blue, `#E0442E` team red, rarity `#8A8A8A` grey / `#5CBF2A` green / `#3B8BF0` blue / `#9D4DDB` purple (est.).
> **Type:** Burbank Big Condensed, ~22px for the elimination line, 14px feed.
> **Components:** Rarity is a full-slot background gradient (light top to dark bottom); numbers overlay bottom-right of each slot.
> **Why it works:** The kill confirmation is short text at the aim point; rarity colour lets players read loadout value at a glance.
> **Rebuild:** Roblox: UIGradient on slot frames (rarity colour top to 40% darker bottom), UICorner 0.08, UIStroke 2px white at 0.4 transparency. Use the same grey/green/blue/purple/gold rarity ramp as [[Game Menus Shops and Inventory References]].

*(Screenshot `game-hud-references-11-rocket-league-30-seconds-remaining.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/rocket-league/rocket-league-30-seconds-remaining-500x281.jpg -->
Source: [Rocket League – Interface In Game](https://interfaceingame.com/games/rocket-league/)
- A big, temporary time warning layered over the normal HUD, which raises the urgency without a permanent element.
- This shot also shows the circular boost gauge (bottom-right, "33").

> [!example]- Spec: Rocket League 30-second warning + boost gauge
> **What:** Car-soccer (Psyonix), in-match, 16:9.
> **Layout:** Score bug top centre x 40–58%, y 0–8%: blue box "5", dark timer "0:29", orange box "3". Warning text "30 SECONDS REMAINING!" across x 24–76%, y 30–38%, ~70px. Boost gauge bottom-right: circle ~30% of height diameter, partly off-screen, orange arc + "33" in a segmented digital font. "BALL CAM" toggle bottom-left with a red dot and "PRESS Y TO TOGGLE". Small blue name plates above cars.
> **Palette:** `#3F3734` / `#191F1A` / `#3B5074` / `#92ACB9` arena (measured), `#2F6FE0` blue team (est.), `#F07A1E` orange team (est.), `#F5B43A` warning gold outline (est.), `#FF9A1F` boost digits, `#1A1A1A` timer box.
> **Type:** Warning: thin outlined wide caps with glow, tracking +10%. Boost: 7-segment style digits ~60px.
> **Components:** Outlined (stroke-only) text with outer glow; arc gauge with 270° sweep.
> **Why it works:** Urgency is a one-off layer, not a permanent widget; the gauge is huge but tucked in a corner the eye rarely needs.
> **Rebuild:** CSS: `-webkit-text-stroke:2px #F5B43A; color:transparent; text-shadow:0 0 12px #F5B43A88`. Arc: SVG `stroke-dasharray`. Roblox: TextLabel with TextStrokeTransparency 0 and TextTransparency 1 for outline-only text; gauge as rotated half-ring ImageLabels.

*(Screenshot `game-hud-references-12-rocket-league-boost-collected.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/rocket-league/rocket-league-rocket-boost-collected-500x281.jpg -->
Source: [Rocket League – Interface In Game](https://interfaceingame.com/games/rocket-league/)
- The boost gauge as a large circular meter in one corner. It works for any "fuel" or stamina resource.
- Correction (2026-11-27): this saved image is the **garage "Rocket Boost" cosmetic picker**, not the in-match gauge. The gauge itself is visible in the 30-second shot above.

> [!example]- Spec: Rocket League garage boost picker
> **What:** Same game, garage/customisation screen, 16:9, live 3D car preview.
> **Layout:** Left panel x 1–36%, y 2–80%: icon tab row (7 tabs, LB/RB hints, active tab white), title "ROCKET BOOST" ~32px thin wide caps, "42 COLLECTED", "SHOW FILTERS" button top-right of panel. 4-column grid of square tiles ~8.5% width with the item name under the icon; selected tile has a light-blue outline; scrollbar on the right. Tooltip card x 34–58%, y 9–28% with name, rarity line and stat. Car preview fills the right 60%.
> **Palette:** `#3B2E1F` / `#64707E` pitch (measured), `#0B1E30` panel at ~85% (est.), `#14304A` tile, `#9FD3FF` selected outline, `#4FC3F7` accent, `#FFFFFF` titles, `#A8B3BD` secondary text, `#1A1A1A` tooltip.
> **Type:** Thin wide caps for titles, regular sans 12px for tile labels.
> **Components:** Square tiles 1px border, check badge on equipped item, tooltip with title + grey subtitle + body.
> **Why it works:** Grid on one side, live preview on the other: choosing and seeing are side by side.
> **Rebuild:** Roblox: ScrollingFrame + UIGridLayout (4 cols, CellSize 0.23 scale) + UIAspectRatioConstraint 1, ViewportFrame for the preview.

*(Screenshot `game-hud-references-13-league-of-legends-scoreboard.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/league-of-legends/league-of-legends-scoreboard-500x281.jpg -->
Source: [League of Legends – Interface In Game](https://interfaceingame.com/games/league-of-legends/)
- A hold-to-view scoreboard that packs a lot of data into a table. Teams are split by colour and rows line up by role.

> [!example]- Spec: League of Legends Tab scoreboard
> **What:** MOBA (Riot), hold-Tab scoreboard over the match, 16:9.
> **Layout:** Panel centred x 20–80%, y 22–65%; header with team kills "30 vs 7" and tower counts. Two mirrored columns of 5 rows (~8% height each): round champion portrait with level badge, summoner spells, CS, K/D/A, 6 item slots, trinket. Enemy row turns red while dead. Also visible: timer bar top centre "5:41", "Enemy slain" announcer banner below it, ability bar bottom centre, minimap bottom-right ~22% height, tiny stats top-right ("FPS: 161", "28 ms", clock).
> **Palette:** `#3F4832` / `#191E1F` / `#070C0B` map (measured), `#010A13` panel navy at ~85% (est.), `#C8AA6E` gold borders (LoL brand), `#F0E6D2` cream text, `#3A8FD9` blue team (est.), `#E84057` red team/dead row (est.).
> **Type:** Beaufort for LoL (headings) and Spiegel (body), numbers 14px.
> **Components:** 1px gold frame, row dividers 1px `#1E2328`, 28px icons in a tight grid.
> **Why it works:** Data-dense but only on demand; mirrored rows let you compare lane opponents straight across.
> **Rebuild:** CSS grid `grid-template-columns: 1fr 1fr` with each row `grid-template-columns: 40px 24px 40px 60px repeat(6,28px) 28px`. Overlay use: LoL's top-right "FPS / ms" in ~11px light text is the standard, unobtrusive spot for an FPS counter.

## Open world / action-adventure

*(Screenshot `game-hud-references-14-zelda-botw-focus-on-monster.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/the-legend-of-zelda-breath-of-the-wild/the-legend-of-zelda-breath-of-the-wild-focus-monster-500x281.jpg -->
Source: [Zelda: Breath of the Wild – Interface In Game](https://interfaceingame.com/games/the-legend-of-zelda-breath-of-the-wild/)
- A minimal HUD. The enemy health bar appears only when you lock on, so the world stays clean.
- In this capture the lock-on shows as an orange arrow over the target; no enemy bar is visible yet.

> [!example]- Spec: Zelda BotW lock-on HUD
> **What:** Open-world action (Nintendo), field combat with target lock, 16:9 (1280x720 source).
> **Layout:** Top-left: row of 13 red hearts (~2.2% width each) at y 5%; below in a vertical stack: temperature snowflake gauge, equipped shield/bombs/sword icons, buff icons with "x1"/"x3". Bottom-right: circular minimap ~23% of height, Sheikah sensor and noise meter in small circles to its left, time "10:35" and weather icons in a dark pill. Target marker: orange down-arrow ~20px above the locked enemy.
> **Palette:** `#667852` / `#446734` / `#5D784C` rainy field (measured), `#E8303A` hearts (est.), `#F28C28` lock-on arrow (est.), `#3FD0F0` Sheikah cyan (est.), `#FFFFFF` icons, `#1E2A2A` pill at ~60%.
> **Type:** Simple rounded sans, small (12–14px); most info is icons, not text.
> **Components:** Icon-only status column, no panels except the time pill and minimap disc.
> **Why it works:** Almost all of the screen is world; detail appears only on lock-on.
> **Rebuild:** Roblox: hearts as UIListLayout of ImageLabels (swap full/half/empty images); lock-on arrow as BillboardGui over the target's head with a bobbing tween.

*(Screenshot `game-hud-references-15-spider-man-2-boss-hud.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/marvels-spider-man-2/marvels-spider-man-2-boss-hud-500x281.png -->
Source: [Marvel's Spider-Man 2 – Interface In Game](https://interfaceingame.com/games/marvels-spider-man-2/)
- The boss bar across the top with the name gives the fight a sense of scale. Player status stays small in its corner.

> [!example]- Spec: Spider-Man 2 boss HUD
> **What:** Action-adventure (Insomniac), Sandman boss fight, 16:9.
> **Layout:** Boss bar top centre x 35–65%, y 2–4%: thin red bar with small end caps, name plate "SANDMAN" below in a dark red box. Top-left: heart in a diamond badge, cyan health bar tapering to the right (~25% width), focus count "0". Top-right: gadget diamond + pink segmented dash bar. Objective right x 78–98%, y 16–24%: "Surface Tension" cyan title + "Damage Sandman" white sub on an angled magenta plate. Character card bottom-right ~10% width (portrait, "Spider-Man").
> **Palette:** `#A77E51` / `#5D3E26` / `#7D5430` sand haze (measured), `#2EE6E6` cyan health and titles (est.), `#FF3D7F` magenta accents (est.), `#E0303A` boss red (est.), `#5A0E1A` name plate, `#2A1030` plates at ~80%.
> **Type:** Clean semi-condensed sans, boss name caps 14px tracked, objective title 18px.
> **Components:** Angled plates, diamond badges, gradients from cyan to magenta on frames, thin 1px glow lines.
> **Why it works:** The boss bar is wide and centred (threat scale) while player info stays compact in corners.
> **Rebuild:** CSS: `background: linear-gradient(90deg,#2EE6E6,#FF3D7F)` on 2px frame lines; boss bar `height:6px`. Roblox: UIGradient with ColorSequence cyan→magenta on UIStroke parents.

*(Screenshot `game-hud-references-16-spider-man-2-hud.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/marvels-spider-man-2/marvels-spider-man-2-hud-10-500x281.png -->
Source: [Marvel's Spider-Man 2 – Interface In Game](https://interfaceingame.com/games/marvels-spider-man-2/)
- A regular traversal HUD for comparison: mostly empty, with small objective prompts.
- Correction (2026-11-27): this saved image shows a **status side-card** ("PATCH UPLOADING – 13%", "OFFLINE", "Switch to Miles") over a cutscene-style shot, not the traversal HUD.

> [!example]- Spec: Spider-Man 2 status side-card
> **What:** Same game, in-world phone/status card, 16:9.
> **Layout:** Card on the right x 75–97%, y 19–79%, ~420px wide. Top block: "PATCH UPLOADING – 13%" (white + red percent) between cyan chevrons, then a "UPDATING" band. Middle block: large Wi-Fi-off icon (red with an x) and "OFFLINE" caps. Footer: key chip "F" + "Switch to Miles" and two character toggle icons.
> **Palette:** `#998572` / `#3F3C48` / `#664F43` city (measured), `#1E1E3A` top block navy (est.), `#3A1020` lower block dark red (est.), `#FF4A3A` alert red, `#2EE6E6` cyan chevrons, `#E8E8F0` text.
> **Type:** Semi-condensed caps sans, 18px status, 12px labels.
> **Components:** Stacked blocks sharing one frame, 1px light borders, thin top accent line, status icon centred in its block.
> **Why it works:** One card, three states stacked (progress, connection, action), readable at a glance.
> **Rebuild:** Overlay use: this stacked status card is a good model for a tray popup (active profile, volume level, connection/game detected). WPF: Border with CornerRadius 4 + StackPanel of three Grids. See [[Desktop and Tray App UI References]].

*(Screenshot `game-hud-references-17-destiny-2-super-ability.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/destiny-2/destiny-2-super-ability-500x281.png -->
Source: [Destiny 2 – Interface In Game](https://interfaceingame.com/games/destiny-2/)
- The "super ready" state. A charge meter that glows when full is the pattern for ultimate or rage abilities.
- Correction (2026-11-27): this saved image is the **subclass screen** (Arcstrider, "ARC STAFF – Super Ability" tooltip), not the in-play charge meter.

> [!example]- Spec: Destiny 2 subclass / super tooltip
> **What:** Looter FPS (Bungie), subclass menu, 16:9.
> **Layout:** Header top-left: diamond emblem ~9% width + "ARCSTRIDER" (~44px caps) + "HUNTER SUBCLASS". Left-centre: diamond node tree, one big diamond (super) ~16% width, smaller ~6% diamonds around it. Tooltip x 33–60%, y 25–44%: black title bar "ARC STAFF" / "Super Ability", body text with keywords in blue, "Binds to F". Character art fills the right half. "1 UPGRADE POINT" bottom-left; key hints "Show Lore", "Dismiss" bottom-right.
> **Palette:** `#4E5456` / `#5B7482` / `#34435A` / `#212A39` blue-grey bg (measured), `#79C8FF` arc blue (est.), `#0B0B0B` tooltip header, `#1F1F1F` tooltip body at ~90%, `#FFFFFF` text, `#7FD4FF` keyword blue.
> **Type:** Neo-grotesk (est. Neue Haas Grotesk Display), title bold caps, body 14px regular.
> **Components:** Rotated-square nodes with 1px light outline, selected node filled pale; tooltip has hard corners and no radius.
> **Why it works:** Diamond nodes make the ability tree scannable; the tooltip explains in one sentence plus the key binding.
> **Rebuild:** For a glowing "super ready" meter in play: ring fills 0–100%, at 100% add a pulsing outer glow (scale 1.0↔1.06, 800ms loop). Roblox: Frame rotated 45° with UIStroke for nodes.

*(Screenshot `game-hud-references-18-cyberpunk-2077-driving-hud.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/cyberpunk-2077/cyberpunk-2077-driving-500x281.png -->
Source: [Cyberpunk 2077 – Interface In Game](https://interfaceingame.com/games/cyberpunk-2077/)
- The vehicle HUD shares the on-foot style (sharp, neon), so the game feels like one product.

> [!example]- Spec: Cyberpunk 2077 driving HUD
> **What:** Open-world RPG (CD Projekt Red), first-person driving, 16:9.
> **Layout:** Top-left: level "3" in an angled frame + thin red health bar ~18% width with HP number. Top-right: square minimap x 85–97%, y 5–27% with a yellow route, time "5:36 PM" under it, quest tracker "THE INFORMATION" + objective text. Left edge: warning icon + "35M" distance. Bottom-right: action prompt list (Quick Melee Attack, Radio R, Exit F, Switch Camera Q) right-aligned with keycap boxes, ammo "030 0363" + weapon outline.
> **Palette:** `#5E6A65` / `#111005` / `#29403F` cabin (measured), `#FF5D52` coral-red HUD (est.), `#5EF6FF` cyan accents (est.), `#F3E600` quest yellow (est.), `#0A0A0F` backings at ~50%.
> **Type:** Narrow techno sans (est. Rajdhani / Blender Pro-like), 12–16px, mixed case; digits monospaced.
> **Components:** Hairline frames, angled corners, small keycap squares with 1px red outline, numbers with leading zeros.
> **Why it works:** Same colours, line weights and keycaps on foot and in cars, so mode changes feel seamless.
> **Rebuild:** CSS: `font-variant-numeric: tabular-nums;` for counters; keycaps `border:1px solid #FF5D52; padding:0 4px`. Overlay use: coral + cyan hairline style works well for a neon-themed FPS or recording overlay; keep it to the corners.

## HUD concepts (Dribbble / ArtStation)

*(Screenshot `game-hud-references-19-hud-clock-day-night-and-mission-timer.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/49679523/file/ea564cbb49affaa249e7175a6025725a.png -->
Source: [HUD Clock: Persistent Day/Night & Mission Timer for a Roguelike](https://dribbble.com/shots/27905224-HUD-Clock-Persistent-Day-Night-Mission-Timer-for-a-Roguelike)
- Two timers (day/night cycle and mission) combined into one widget, which saves screen space.

> [!example]- Spec: HUD Clock concept
> **What:** Dribbble concept, roguelike HUD clock widget sheet, 4:3 presentation.
> **Layout:** Hero card centred (~45% width) plus a row of 3 compact variants below. Hero: 4px orange accent bar on the left edge, ring dial ~82px (arc segments for night/dusk/day, sun icon, dot marker for current time), time "18:40" (~64px mono) + "D3" muted, label "WORLD · DUSK" caps tracked. Compact variants: same structure at ~180x56 (stated on the sheet): "02:15 D4 WORLD · NIGHT" (violet), "04:12 MISSION · ESCAPE" (blue, hourglass), "9:47 PM LOCAL · REAL TIME" (white).
> **Palette:** `#0B101A` / `#090E19` bg (measured), `#121722` card (est.), `#2A303C` card border, `#F3F5F8` time, `#F2A33A` dusk orange, `#8C8CF0` night violet, `#38A8F0` mission blue, `#7A8190` muted.
> **Type:** Barlow (labels, headings) + JetBrains Mono (digits), both named on the sheet. Labels 11–12px caps, tracking +12%.
> **Components:** Card 8px radius, 1px border, coloured left accent bar keyed to mode, ring with segmented arc.
> **Why it works:** "Time first, mode second": the number is biggest, the colour tells you which clock it is.
> **Rebuild:** CSS: `border-left:4px solid #F2A33A; border-radius:8px; font-family:'JetBrains Mono'`. Roblox: Frame + UICorner 0,8 + UIStroke 1px, left bar child Frame. Overlay use: near-perfect template for a session timer / clock / FPS widget in a gaming overlay.

*(Screenshot `game-hud-references-20-game-hud-concept.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/45927534/file/7218dfad90f389abeef3164000b7e6e2.png -->
Source: [Game HUD](https://dribbble.com/shots/26842307-Game-HUD)

> [!example]- Spec: Cartoon western game HUD concept
> **What:** Dribbble concept, stylised third-person game (western town), HUD shown inside a framed 16:9 shot.
> **Layout:** Top-left: player avatar in a hexagon ~7% width with level badge "87", dark name pill with name and 2 stats (heart 1189, coins 200); 2 small round party avatars below. Bottom-left: heart icon in a white diamond + green health bar ~16% width, ~2% height. Bottom centre: XP bar "153/5000" same size with a dotted blue fill. Bottom-right: "BUILD TOOL" label + teal hexagon button with a controller glyph; small hex above with a "Y" key.
> **Palette:** `#2C8BBE` sky, `#F0DCAE` / `#E6BF82` sand, `#462924` wood (measured), `#1E2230` HUD pills at ~70% (est.), `#6BD36B` health (est.), `#6FB4E6` XP (est.), `#3C8FA8` hex button, `#FFFFFF` text.
> **Type:** Rounded bold sans (est. Nunito / Montserrat), name 12px, numbers 11px; small and quiet.
> **Components:** Hexagon frames for avatar and action, pill-shaped bars with rounded ends, white 2px outlines on icons.
> **Why it works:** Very light HUD that matches a cartoon art style; hexagon is the one repeated shape.
> **Rebuild:** Roblox (good fit for simulator games): bars as Frame + UICorner (1,0) + child fill Frame; hexagons as ImageLabels; FontFace Font.FredokaOne. CSS: `border-radius:999px` bars.

*(Screenshot `game-hud-references-21-futuristic-first-person-hud.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/42939974/file/original-9e371647b5040c6ec35d5cf90d8bce17.png -->
Source: [Futuristic first-person HUD with pointer](https://dribbble.com/shots/25906511-Dise-o-de-HUD-Futurista-con-Puntero-en-Primera-Persona)
- A sci-fi visor HUD. Good for helmet or drone views. Watch how far the readable text sits from the screen edges.

> [!example]- Spec: Futuristic first-person reticle
> **What:** Dribbble concept, sci-fi visor reticle and pointer, 4:3 presentation.
> **Layout:** Concentric reticle centred: outer ring ~70% of height, 4 broken bracket arcs at mid radius, inner green segmented ring ~14% of height with an "x" pointer in the middle, "<" and ">" chevrons left and right. Green diagonal tick lines at 45° in 4 directions; dotted arcs (~15 green dots) top and bottom. An amber info panel sits right of the reticle (x 70–83%, y 52–77%) with 5 page dots under it.
> **Palette:** `#212221` / `#181818` / `#131313` bg (measured), `#FFFFFF` primary strokes (2px), `#FFFFFF` at 30% for hairlines, `#2BD14A` glowing green (est.), `#7A5520` amber panel at ~70% (est.).
> **Type:** None shown; use a mono or narrow techno sans if adding labels.
> **Components:** Stroke-only shapes, outer glow on green parts, no fills except the amber panel.
> **Why it works:** Thin white lines plus one glow colour read as "tech" without hiding the scene.
> **Rebuild:** SVG circles with `stroke-dasharray` for broken arcs, `filter: drop-shadow(0 0 4px #2BD14A)`. Roblox: ImageLabels (no native arcs). Overlay use: a strong base for a custom crosshair overlay, but check anti-cheat rules first ([[Overlays, FPS Counters and Anti-Cheat Safety]]).

*(Screenshot `game-hud-references-22-holographic-hud-element-concept.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdnb.artstation.com/p/assets/images/images/021/335/553/large/evgeny-rodygin-scene00.jpg?1571270751 -->
Source: [Holographic HUD element concept design – Evgeny Rodygin (ArtStation)](https://www.artstation.com/artwork/A9LaeX)

> [!example]- Spec: Holographic ring HUD (Rodygin)
> **What:** ArtStation FUI concept, 3D holographic ring display, 16:9 render.
> **Layout:** 5+ concentric rings tilted in perspective (~60° from camera), centred slightly left. Data labels float on ring edges: readouts "-273.8" with an amber "UPD" tag, "-157.3", a mini line-chart panel "R2/PWR STATUS 68.2%" top-right, "SCENE D4" and "GSR/A2" labels lower, a small phase table bottom-right.
> **Palette:** `#1C2122` / `#202E38` / `#131314` / `#305164` bg and glow (measured), `#4FB8E8` primary cyan lines (est.), `#8FDBFF` highlights, `#F5A623` amber tags, `#E0443A` red ticks, `#E8F4FA` text.
> **Type:** Narrow technical caps (est. Eurostile / Rajdhani) 10–16px + monospace for numbers.
> **Components:** Hairline rings, tick marks, short dashes, small filled tags; heavy use of opacity layers (20–80%).
> **Why it works:** Lots of fine detail at low contrast with one warm accent for "live" values gives depth without clutter.
> **Rebuild:** Three.js / CSS 3D: `transform: rotateX(60deg)` on stacked SVG rings, slow rotation per ring at different speeds. Use for menus, loading screens and control rooms, not for in-play HUD text.

*(Screenshot `game-hud-references-23-topography-fui-concept.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdna.artstation.com/p/assets/images/images/011/614/858/large/evgeny-rodygin-mapscene02.jpg?1530502209 -->
Source: [Topography FUI concept – Evgeny Rodygin (ArtStation)](https://www.artstation.com/artwork/b9J2o)
- Professional film-style UI (FUI). Use it for map and scanner screens, holograms and sci-fi tycoon control rooms.

> [!example]- Spec: Topography FUI map (Rodygin)
> **What:** ArtStation FUI concept, holographic terrain scanner, 16:9 render.
> **Layout:** Large circular scope frame filling ~full height, contour lines over the whole disc, an orange great-circle arc and a straight orange path line crossing it, ring markers (orange circles in 2 sizes with white centre dots) on points of interest, hatched grid patches on some zones, tiny coordinate labels along lines.
> **Palette:** `#142F3D` / `#213E51` / `#121A1F` / `#34586D` bg (measured), `#5FC8F0` contour cyan (est.), `#9FE6FF` highlighted ridge, `#FF7A2E` orange markers/arcs, `#FFFFFF` dots.
> **Type:** Tiny mono or technical caps labels, 8–10px; decoration more than reading.
> **Components:** Hundreds of 1px contour strokes, glow on highlights, cross-hatched regions, concentric ring markers.
> **Why it works:** Cool cyan field + a few warm orange targets = instant "where to look".
> **Rebuild:** d3-contour on a noise heightmap rendered to Canvas/SVG; orange markers as separate SVG layer with a pulse animation. Roblox: pre-render as ImageLabel and animate only the markers.

## Patterns across these references

| Pattern | Seen in | When to use |
|---|---|---|
| Status in bottom corners, centre kept clear | Hades, Valorant, Apex, Fortnite, Cyberpunk | Any action game; also any overlay drawn over a game |
| Shared info strip top centre (score, timer, boss) | Valorant, Rocket League, LoL, Spider-Man 2, Hades | Anything both teams or all players need |
| Event layer separate from persistent layer | Hades fight vs calm, Rocket League warning, Valorant medal | Feedback moments: show, hold ~1s, fade |
| Translucent near-black panels, 1px light/gold border | Valorant, LoL, Apex, Rocket League garage | Panels over gameplay or a live 3D preview |
| One shape language repeated (chamfer, diamond, hexagon) | Doom, Destiny 2, Hades, western concept | Every HUD; pick one shape and use it everywhere |
| Ally teal/blue vs enemy red | Valorant, Rocket League, Fortnite, LoL | Team games, damage vs heal, good vs bad stats |
| Radial menu centred on crosshair | Apex ping wheel | 4–8 quick choices with a held key or stick |
| Tiny corner stat text (FPS, ping, clock) | LoL top-right | PC FPS counter and overlay stats |
| Compact card: big number, small coloured mode label | HUD Clock concept, Spider-Man 2 side card | Timers, session clocks, tray popups |
| Cool field + warm accent for "look here" | Topography FUI, holographic rings, Cyberpunk | Sci-fi menus, maps, scanners |

## Worked example
**Rebuild one reference: the HUD Clock concept (image 19) as an event timer for one of an example Roblox simulators**, showing "BOSS RAID · 04:12" during the countdown and switching colour by mode (world, event, boss). Chosen because it is the most reusable widget here: the same card works as a Roblox event timer, a session clock in a PC overlay, or a tray popup header.

**Layout (Roblox `ScreenGui`, 1920x1080 reference, scales by `UIScale`):**
- Anchor top-centre under the Roblox top bar: `AnchorPoint (0.5, 0)`, `Position UDim2.new(0.5, 0, 0, 12)`, inside `ScreenInsets = CoreUISafeInsets` so it never sits under the Roblox buttons.
- Card 260 x 64px (compact variant of the concept), `UICorner` 8px, 1px stroke.
- Columns: 4px accent bar | 12px gap | 40px ring icon | 12px gap | text block (time 28px mono + label 12px caps).
- Shown only during events (event layer), hidden otherwise; slides down 16px and fades in over 0.2s.
- On phones (`UIScale` from viewport height) the card shrinks to 0.8; never wider than 40% of the screen.

**Tokens (from the concept, measured/estimated in the spec above):**

| Token | Value | Use |
|---|---|---|
| Card | `#121722` | Card background, 0.1 transparency |
| Stroke | `#2A303C` | 1px `UIStroke` |
| Time | `#F3F5F8` | Big digits |
| Muted | `#7A8190` | Label text |
| World | `#F2A33A` | Accent for world/day-night mode |
| Event | `#38A8F0` | Accent for timed events |
| Boss | `#8C8CF0` | Accent for boss raid (swap to the game's own violet) |

**Components:** `Frame` card, accent bar `Frame`, ring `ImageLabel` (pre-made ring image, rotated per second), time `TextLabel` with `Font.RobotoMono`, label `TextLabel` with `Font.GothamBold`, `UIScale`, `TweenService` for show/hide.

Not run — check before use.
```lua
-- StarterPlayerScripts/EventClock.client.lua
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local COLORS = {
	card   = Color3.fromHex("121722"),
	stroke = Color3.fromHex("2A303C"),
	time   = Color3.fromHex("F3F5F8"),
	muted  = Color3.fromHex("7A8190"),
	world  = Color3.fromHex("F2A33A"),
	event  = Color3.fromHex("38A8F0"),
	boss   = Color3.fromHex("8C8CF0"),
}

local gui = Instance.new("ScreenGui")
gui.Name = "EventClock"
gui.ResetOnSpawn = false
gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
gui.Parent = player:WaitForChild("PlayerGui")

local card = Instance.new("Frame")
card.Name = "Card"
card.AnchorPoint = Vector2.new(0.5, 0)
card.Position = UDim2.new(0.5, 0, 0, -80) -- hidden above the top edge
card.Size = UDim2.fromOffset(260, 64)
card.BackgroundColor3 = COLORS.card
card.BackgroundTransparency = 0.1
card.Visible = false
card.Parent = gui
Instance.new("UICorner", card).CornerRadius = UDim.new(0, 8)
local stroke = Instance.new("UIStroke", card)
stroke.Color = COLORS.stroke
stroke.Thickness = 1
stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border

local scale = Instance.new("UIScale", card)
local function updateScale()
	local h = workspace.CurrentCamera.ViewportSize.Y
	scale.Scale = math.clamp(h / 1080, 0.8, 1.25)
end
workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(updateScale)
updateScale()

local bar = Instance.new("Frame")
bar.Name = "AccentBar"
bar.Size = UDim2.new(0, 4, 1, -16)
bar.Position = UDim2.fromOffset(8, 8)
bar.BorderSizePixel = 0
bar.Parent = card
Instance.new("UICorner", bar).CornerRadius = UDim.new(1, 0)

local ring = Instance.new("ImageLabel")
ring.Name = "Ring"
ring.BackgroundTransparency = 1
ring.Size = UDim2.fromOffset(40, 40)
ring.Position = UDim2.fromOffset(24, 12)
ring.Image = "rbxassetid://0" -- replace with your ring asset id
ring.Parent = card

local timeLabel = Instance.new("TextLabel")
timeLabel.Name = "Time"
timeLabel.BackgroundTransparency = 1
timeLabel.Position = UDim2.fromOffset(76, 6)
timeLabel.Size = UDim2.new(1, -88, 0, 32)
timeLabel.Font = Enum.Font.RobotoMono
timeLabel.TextSize = 28
timeLabel.TextColor3 = COLORS.time
timeLabel.TextXAlignment = Enum.TextXAlignment.Left
timeLabel.Parent = card

local modeLabel = Instance.new("TextLabel")
modeLabel.Name = "Mode"
modeLabel.BackgroundTransparency = 1
modeLabel.Position = UDim2.fromOffset(76, 38)
modeLabel.Size = UDim2.new(1, -88, 0, 16)
modeLabel.Font = Enum.Font.GothamBold
modeLabel.TextSize = 12
modeLabel.TextColor3 = COLORS.muted
modeLabel.TextXAlignment = Enum.TextXAlignment.Left
modeLabel.Parent = card

local SHOW = TweenInfo.new(0.2, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local function show(mode: string, label: string)
	local accent = COLORS[mode] or COLORS.event
	bar.BackgroundColor3 = accent
	ring.ImageColor3 = accent
	modeLabel.Text = string.upper(label)
	card.Visible = true
	TweenService:Create(card, SHOW, { Position = UDim2.new(0.5, 0, 0, 12) }):Play()
end
local function hide()
	local t = TweenService:Create(card, SHOW, { Position = UDim2.new(0.5, 0, 0, -80) })
	t.Completed:Once(function() card.Visible = false end)
	t:Play()
end

-- Server sets these attributes on ReplicatedStorage; the client only displays them.
local function refresh()
	local endsAt = ReplicatedStorage:GetAttribute("EventEndsAt") -- workspace:GetServerTimeNow() based
	if not endsAt then hide() return end
	show(ReplicatedStorage:GetAttribute("EventMode") or "event",
		ReplicatedStorage:GetAttribute("EventLabel") or "Event")
end
ReplicatedStorage:GetAttributeChangedSignal("EventEndsAt"):Connect(refresh)
refresh()

task.spawn(function()
	while true do
		local endsAt = ReplicatedStorage:GetAttribute("EventEndsAt")
		if endsAt then
			local left = math.max(0, math.floor(endsAt - workspace:GetServerTimeNow()))
			timeLabel.Text = string.format("%02d:%02d", left // 60, left % 60)
			ring.Rotation = (ring.Rotation + 6) % 360
		end
		task.wait(1)
	end
end)
```

**Adapting it:** for a PC overlay (FPS counter or focus timer) build the same card in WPF with `Border CornerRadius="8" BorderThickness="1"`, a 4px left `Border` for the accent and JetBrains Mono digits with `Typography.NumeralAlignment="Tabular"`; keep it in a corner, not top-centre, because games put their own timers there.

## Pitfalls
- **Putting widgets in the centre 40%.** It hides aim and enemies. Keep only brief feedback there and fade it within ~1s.
- **Opaque panels over gameplay.** Use 55–85% opacity (or blur) so the world still shows through.
- **Pure white body text on big panels.** It glares; use off-white like `#ECE8E1` or `#F0E6D2`.
- **Too many accent colours.** Assign meanings (ally, enemy, currency, warning) and never reuse a colour for another meaning.
- **FUI detail in play.** Rodygin-style hairlines are unreadable at speed; save them for menus, maps and loading screens.
- **Text too near the edge.** Keep a safe margin of at least 3–5% of width (TVs and ultrawide crop); overlays should also avoid where games put their own minimap and stats.
- **Trusting a screenshot's file name.** Several images here (Doom, Rocket League garage, Spider-Man 2 side card, Destiny 2 subclass) are menus, not in-play HUDs; check before copying a "combat HUD" layout.
- **Overlays that hook the game.** Draw in a separate topmost window instead of injecting; see [[Overlays, FPS Counters and Anti-Cheat Safety]].

## FAQ
**Where should health, ammo and currency go?**
Bottom corners or bottom centre for personal status, top centre for shared info (score, timer, boss bar), and keep the middle 40% of the screen clear except for brief feedback.

**How long should kill or headshot feedback stay on screen?**
About 120ms in, ~900ms hold, ~250ms fade (the Valorant medal timing in this note). Bigger events can hold longer, but never block aim for more than about a second.

**How transparent should HUD panels be?**
55–85% opaque near-black (`#0F1923`, `#010A13`, `#141414`), or a blur behind a lighter fill. Fully opaque panels hide the world; under ~50% the text stops reading over bright scenes.

**Which of these suits a Roblox simulator HUD?**
The cartoon western concept (rounded pill bars, one repeated shape, Fredoka-style font) and the Fortnite rarity slots; for timers, the HUD Clock rebuild above. Look-specific Roblox kits are in [[Roblox UI References]].

**Where do I put an FPS counter in a PC overlay?**
Top-right in small light text like LoL's "FPS / ms", or a user-chosen corner (Steam's 4-corner picker). Use tabular digits so the number does not jitter, and draw it in your own click-through window, never inside the game.

**How do I keep Roblox HUD elements out from under the top bar and phone notches?**
Set `ScreenGui.ScreenInsets` to `CoreUISafeInsets` (or `DeviceSafeInsets` for full-bleed backgrounds) and keep a 3–5% margin from the edges. Test on the phone and tablet emulators in Studio.

**Can I use the Burbank, Tungsten or Beaufort fonts from these games?**
No, they are licensed to those studios. Use the free stand-ins named in each spec (FredokaOne or LuckiestGuy for Burbank, Barlow Condensed for DIN/Tungsten, Cinzel for Trajan-style serifs).

**Several images are menus, not HUDs. Does that matter?**
Yes. Doom, Rocket League garage, Spider-Man 2 side card and Destiny 2 are menu screens; copy them for menus and popups, and use the true in-play shots (Hades, Valorant, Apex, Fortnite, Zelda, Cyberpunk) for HUD positions.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — blueprints 15–18 (Roblox main menu, shop, inventory, settings) for the screens around the HUD.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — toast, progress and tooltip rules that apply to HUD feedback and prompts.
- [[Game UI Types and HUD Design]] — diegetic vs non-diegetic, safe zones, information hierarchy.
- [[Game Input and Readability]] — text sizes, contrast and controller prompts for HUDs.
- [[Game Feel and Juice]] — hit-stop, shake and feedback layering behind the Hollow Knight and Valorant specs.
- Roblox Creator Docs, user interface overview (on-screen UI, layout, styling): https://create.roblox.com/docs/ui (checked 2026-11-28).
- Roblox `UIStroke` class reference (Thickness, ApplyStrokeMode, LineJoinMode, StrokeSizingMode): https://create.roblox.com/docs/reference/engine/classes/UIStroke (checked 2026-11-28).
- Game UI Database (searchable HUD screenshots by game and element): https://www.gameuidatabase.com/ (listed in [[UI Inspiration Galleries]]).

## Sources
- https://interfaceingame.com/games/hades/ (checked 2026-11)
- https://interfaceingame.com/games/doom-eternal/ (checked 2026-11)
- https://interfaceingame.com/games/hollow-knight/ (checked 2026-11)
- https://interfaceingame.com/games/apex-legends/ (checked 2026-11)
- https://interfaceingame.com/games/valorant/ (checked 2026-11)
- https://interfaceingame.com/games/fortnite/ (checked 2026-11)
- https://interfaceingame.com/games/rocket-league/ (checked 2026-11)
- https://interfaceingame.com/games/league-of-legends/ (checked 2026-11)
- https://interfaceingame.com/games/the-legend-of-zelda-breath-of-the-wild/ (checked 2026-11)
- https://interfaceingame.com/games/marvels-spider-man-2/ (checked 2026-11)
- https://interfaceingame.com/games/destiny-2/ (checked 2026-11)
- https://interfaceingame.com/games/cyberpunk-2077/ (checked 2026-11)
- https://dribbble.com/search/game-hud
- https://www.artstation.com/search?sort_by=relevance&query=game%20ui
- Palettes: background hexes measured from the images (median-cut, 2026-11-27); accent hexes estimated by eye unless they are published brand colours.

## Related
- [[UI References MOC]] · [[UI Inspiration Galleries]]
- [[Game Menus Shops and Inventory References]] · [[Mobile Game UI References]] · [[Roblox UI References]]
- [[Game UI Types and HUD Design]] · [[Game UI Implementation in Engines]] · [[Game Feel and Juice]] · [[Motion and Micro-interactions]]
- [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Overlays, Widgets and Desktop Skins Build Guide]] · [[Desktop and Tray App UI References]]
- [[Visual Design Fundamentals]] · [[Colour & Palette Tools]] · [[Fonts & Typography]] · [[Accessibility Checklist]]
