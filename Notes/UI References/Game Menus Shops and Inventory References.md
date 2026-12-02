---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-27
tags: [ui-reference, game-menus]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "24 PC and console game menus, shops, battle passes, skill trees and inventories, each with a written spec (layout, hex palette, type, components, rebuild hints) so an AI can rebuild them without seeing the image."
use-when: ["designing a game main menu", "building an item shop or store screen", "building a battle pass or reward track", "building an upgrade, rebirth or skill tree menu", "building an inventory, backpack or loadout screen", "picking a visual tone (sci-fi, cosy, pixel, dark fantasy) for game menus"]
level: intermediate
---

# Game Menus, Shops and Inventory References

Main menus, stores, battle passes, upgrade trees and inventories from PC and console games. For mobile F2P versions see [[Mobile Game UI References]]. For Roblox see [[Roblox UI References]]. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Shop:** a big featured row, then a grid. Price sits in the same spot (bottom strip) of every card, currency balance is always top right, and limited items carry a countdown.
> - **Inventory:** category tabs on top, a slot grid on the left, the selected item's name, stats and description on the right, button hints fixed at the bottom.
> - **Upgrade / skill tree:** every node shows locked, buyable or owned at a glance; the cost and the player's points are visible before the click.
> - **Battle pass:** a horizontal tier track with numbered columns; free and premium rows are separated by colour and a lock badge; a big 3D preview of the selected reward.
> - **Main menu:** a left-aligned vertical text list (4–6 items) over key art, one clear hero action, live-service promos as tiles on the right.
> - Dark backgrounds (`#0A0D12`–`#2A3040`) with one hot accent colour (orange, red, gold or cyan) carry almost every screen here.

> [!tip] Patterns worth stealing
> - **Shop:** a big featured item, then a grid. Price stays in the same corner of every card, and a timer shows on limited items.
> - **Inventory:** a grid on one side, the selected item's details on the other, and the action buttons fixed at the bottom.
> - **Upgrade tree:** show what is locked, what can be bought now, and the exact cost before you click.
> - **Battle pass:** a horizontal track of tiers with clear free and premium rows.

## Use this note when
- You are designing a PC/console-style menu, shop, pass, upgrade or inventory screen and want a proven layout to copy.
- You need concrete hex palettes and component sizes for a dark sci-fi, cosy, pixel-art or dark-fantasy menu style.
- You are building a Roblox rebirth, upgrade, backpack or shop window and want a non-Roblox reference for structure.
- **Read instead:** [[Mobile Game UI References]] for portrait/landscape F2P phone layouts, [[Roblox UI References]] for Roblox-native cartoon style, [[Game HUD References]] for in-play HUDs, [[Game Menus Inventory Shop and Onboarding]] for the design theory behind these screens.

## Main menus

*(Screenshot `game-menus-shops-and-inventory-references-01-doom-eternal-main-menu.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/doom-eternal/doom-eternal-main-menu-500x281.jpg -->
Source: [Doom Eternal – Interface In Game](https://interfaceingame.com/games/doom-eternal/)
- A vertical text list over moody key art. Very readable, with high contrast and a clear highlight on the selected item.

> [!example]- Spec: Doom Eternal main menu
> **What:** PC/console FPS main menu, 16:9, live 3D scene (character on a stone altar) as background.
> **Layout:** Logo top-left (~18% width). Left column at x ~6%, 5 slanted menu bars ~20% width, ~4% height each, grouped 2 + 3 with a gap. Right column ~26% width: "You got stuff" reward strip, 2 promo cards (icon + title + body + "More info" key hint), player badge card bottom-right (level ring + name + banner). Key hints bottom corners.
> **Palette:** `#1D2520` bg shadow, `#644D3E` dusty mars brown, `#9E8968` warm highlight, `#7A8F2E` (est.) olive-green bar fill/outline, `#F26A1B` (est.) selected item orange, `#C8102E` (est.) logo red, `#FFFFFF` text.
> **Type:** Condensed bold all-caps sans (Eurostile-like), menu labels ~16px at 1080p, tight tracking; body text small regular.
> **Components:** Parallelogram buttons with 1px olive outline and dark translucent fill; selected = solid orange fill + alert badge; hexagon frames on icons; level ring gauge.
> **Why it works:** Text list stays readable on a busy scene because each label sits on its own dark bar; the selected state changes fill colour, not just text colour.
> **Rebuild:** CSS `clip-path: polygon(4% 0,100% 0,96% 100%,0 100%)`, `background:#0008; border:1px solid #7A8F2E`. Roblox: Frame + UIStroke 1px + rotated/skewed ImageLabel bar, UIListLayout Padding 6px.

*(Screenshot `game-menus-shops-and-inventory-references-02-hades-main-menu.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/hades/hades-main-menu-500x281.jpg -->
Source: [Hades – Main menu screenshot](https://interfaceingame.com/screenshots/hades-main-menu/)
- The menu items sit inside the game's painted frame style. Branding and navigation are combined.

> [!example]- Spec: Hades main menu
> **What:** PC/console roguelike main menu, 16:9, full-bleed painted character art (two characters fill the right 70%).
> **Layout:** Logo block top-left with a white subtitle plate. 4 text items left-aligned at x ~6%, y 45–75% (Play, Options, Patch Notes + small date line, Quit, extra gap before Quit). Row of 5 social/store icons bottom-left. Gold-framed "Next major update" plate bottom-right. Version string top-right.
> **Palette:** `#09080C` bg, `#302C2F` dark surface, `#231A21` plum shadow, `#7B736B` muted stone, `#F2E8D0` (est.) menu text cream, `#C9A44C` (est.) gold frame, `#B3202A` (est.) accent red.
> **Type:** Serif small-caps display (Trajan-like) ~28px for menu items, white/cream with soft dark shadow; tiny caps for meta lines.
> **Components:** No button boxes; hover is text glow/colour. Gold double-line frame with dark fill for the news plate.
> **Why it works:** Zero chrome lets the art sell the game; one font and a strict left edge keep it tidy.
> **Rebuild:** CSS `font-family:"Cinzel",serif; text-shadow:0 2px 4px #000`. Roblox: TextButtons with BackgroundTransparency 1, Font.Fantasy or a Cinzel-like FontFace, UIStroke 1px dark on text.

*(Screenshot `game-menus-shops-and-inventory-references-03-overwatch-2-main-menu.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/overwatch-2/overwatch-2-main-menu-500x281.png -->
Source: [Overwatch 2 – Interface In Game](https://interfaceingame.com/games/overwatch-2/)
- A live-service hub. "Play" is the clear hero, with store, pass and challenges as secondary tiles.

> [!example]- Spec: Overwatch 2 main menu
> **What:** PC/console hero shooter hub, 16:9, bright 3D hero scene background.
> **Layout:** Logo top-left. Left text menu at x ~3%: 4 big items (Play, Heroes, Shop, Battle Pass + "New!" tag) ~32px, then 3 small items (~12px). Wide gold banner bottom-centre (~73% width, ~9% height) promoting a new hero. Player name plate + 2 square icon buttons top-right. Key hints bottom corners.
> **Palette:** `#1D1F28` dark navy, `#2A3040` panel, `#7FD2FC` sky cyan, `#C7A45E` gold, `#FFB400` (est.) banner gold, `#F06414` (est.) brand orange, `#FFFFFF` text.
> **Type:** Big Noodle Titling style (condensed italic bold caps) ~32px for primary items; small caps sans for secondary.
> **Components:** Text-only menu with size hierarchy (2 tiers); yellow "NEW!" pill tag; slanted gold banner with geometric triangle texture; square 28px orange icon button.
> **Why it works:** Two font sizes do all the hierarchy work; the one saturated banner pulls the eye to the current promo.
> **Rebuild:** CSS `font: italic 800 32px "Oswald"; text-transform:uppercase`. Roblox: UIListLayout of TextButtons, Font.GothamBlack italic-ish via FontFace, gold banner Frame + UIGradient `#FFD24A`→`#FFB400`.

## Shops / stores

*(Screenshot `game-menus-shops-and-inventory-references-04-hades-store-wretched-broker-shop.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/hades/hades-store-500x281.jpg -->
Source: [Hades – Store screenshot](https://interfaceingame.com/screenshots/hades-store/)
- An in-run shop with few items. They sit on pedestals in the room with the price floating above, and your gold total stays bottom right so you can decide fast.

> [!example]- Spec: Hades in-run shop (Charon's store)
> **What:** In-world (diegetic) shop in an isometric room, 16:9. The screenshot shows items on pedestals, not a menu panel.
> **Layout:** 3–4 glowing item pedestals in a row, each with a price label (number + coin icon) floating ~40px above. Left edge: vertical stack of 6 boon icons (diamond frames). Bottom-left: health bar + 3/3 counter. Bottom-centre: interaction prompt box ("Talk", "Gift"). Bottom-right: keys and gold totals.
> **Palette:** `#232729` floor, `#050304` deep shadow, `#3B2B48` violet fog, `#655A58` stone, `#E04BD8` (est.) magenta item glow, `#FFB020` (est.) gold item glow, `#FFFFFF` price text.
> **Type:** Small bold sans numbers (~14px) with dark outline; prompt text in small caps serif.
> **Components:** Price tag = number + coin glyph, no box; key-cap prompts (square key icon + label); diamond-framed boon icons.
> **Why it works:** Buying happens by walking up to the item, and the price and your balance are both on screen, so no extra menu is needed.
> **Rebuild:** Roblox: BillboardGui above each item part (TextLabel + ImageLabel coin, UIStroke 2px black), ProximityPrompt for buy; gold total as ScreenGui label bottom-right.

*(Screenshot `game-menus-shops-and-inventory-references-05-zelda-botw-buy-items.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/the-legend-of-zelda-breath-of-the-wild/the-legend-of-zelda-breath-of-the-wild-buy-items-500x281.jpg -->
Source: [Zelda: Breath of the Wild – Interface In Game](https://interfaceingame.com/games/the-legend-of-zelda-breath-of-the-wild/)
- Diegetic shopping: you pick items in the world, and a small panel confirms the price and quantity.

> [!example]- Spec: Zelda BotW shop list (Beedle)
> **What:** Console RPG merchant screen, 16:9, game world blurred/dimmed behind.
> **Layout:** Left list ~34% width: header row (All items | Stock | Price), 5 item rows ~9% height each (icon, name, stock, price). Right detail panel ~42% width: big item icon in a sunburst, price + "in inventory" count, name (~22px), 3-line description. Bottom: speech bubble (NPC name + question) centre, 2 pill choice buttons right ("Buy", "Never mind"). Rupee balance top-right.
> **Palette:** `#1B1C13` dark overlay, `#292418` warm shadow, `#575941` olive mid, `#747655` light olive, `#000000B3` (est.) row fill, `#2EC23A` (est.) rupee green, `#FFFFFF` text.
> **Type:** Clean rounded sans (Calamity / Rodin-like), italic bold for item names, ~16px rows, ~22px title.
> **Components:** Semi-transparent black rows with 1px light outline; selected choice pill has a white outline + arrow cursor; stock and price in right-aligned columns.
> **Why it works:** List + detail in one view, and the confirm question is phrased by the NPC, so the purchase feels like dialogue.
> **Rebuild:** CSS grid `grid-template-columns: 1fr 3rem 4rem`, rows `background:#000a; border:1px solid #fff3`. Roblox: ScrollingFrame + UIListLayout rows, UICorner 0.5 on choice pills, UIStroke 2px white on focus.

*(Screenshot `game-menus-shops-and-inventory-references-06-fortnite-item-shop.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/fortnite/fortnite-item-shop-500x281.jpg -->
Source: [Fortnite – Interface In Game](https://interfaceingame.com/games/fortnite/)
- The reference for a rotating cosmetic shop. Tiles use rarity colours and a daily-reset timer adds urgency.

> [!example]- Spec: Fortnite item shop
> **What:** PC/console battle royale cosmetic shop, 16:9.
> **Layout:** Top tab bar centred (8 tabs, active tab white with dark text). Two sections with header strips + timer right: "Featured" (3 tall cards, ~17% width, 3:5) and "Daily" (2 rows x 3 square-ish cards, ~12% width). Footer note centred. Currency pills top-left and top-right.
> **Palette:** `#17141D` bg, `#261F32` dark violet, `#293853` navy, `#6C3F8B` epic purple, `#2F7FD8` (est.) rare blue, `#4CAF2E` (est.) uncommon green, `#FFE22E` (est.) selected/legendary yellow outline, `#FF4F5A` (est.) "New!" ribbon red.
> **Type:** Burbank Big Condensed style (heavy condensed caps) ~22px item names with dark shadow; type line (Outfit/Emote) small regular; prices ~16px bold.
> **Components:** Card = rarity-coloured gradient bg + 2px rarity border, bottom strip darker with name, type and price (V-Bucks icon + number); slanted red "New!" ribbon top-left; "1 of 4" pager chip; selected card gets a thick yellow border.
> **Why it works:** Rarity is coded by colour before you read anything; price always in the same bottom strip; two timers show the reset.
> **Rebuild:** CSS card `background:linear-gradient(#8f4fd0,#5a2a8a); border:2px solid #b07aff`, bottom `background:#0008`. Roblox: UIGridLayout CellSize {0.12,0},{0.28,0}, UIGradient per rarity, UIStroke 2px, UIAspectRatioConstraint 0.8.

*(Screenshot `game-menus-shops-and-inventory-references-07-apex-legends-store.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/apex-legends/apex-legends-store-500x281.jpg -->
Source: [Apex Legends – Interface In Game](https://interfaceingame.com/games/apex-legends/)
- Featured bundles drawn large, with currency balances always shown at the top right.

> [!example]- Spec: Apex Legends store
> **What:** PC/console battle royale store, 16:9.
> **Layout:** Logo top-left, 5 main tabs as slanted plates, sub-tab row below (active red). "Featured" group: 2 tall cards + a 2x1 stack; "Exclusive" group: 2x1 stack linked by padlock connectors (exclusive item requires the featured one). Each card ~17% width. Currency balances top-right (3 currencies). "Esc Back" bottom-left, settings gear bottom-right.
> **Palette:** `#242328` bg, `#343942` panel grey, `#48494E` light grey, `#532123` card red-black, `#DA292A` (est.) brand red, `#F5B800` (est.) legendary gold text, `#FFFFFF` text.
> **Type:** Condensed sans caps (Tungsten / DIN Condensed-like) ~16px headers with wide tracking and line ornaments; item names small regular; rarity label gold.
> **Components:** Card = dark grunge red gradient bg, timer chip at top (clock + "3 Days 8 Hours"), price pill bottom (angled ends, coin icon); lock connector circles between cards; section headers with thin lines either side.
> **Why it works:** Every card shows time left at the top and price at the bottom; the lock connector visibly explains the dependency.
> **Rebuild:** CSS price pill `clip-path: polygon(8% 0,92% 0,100% 50%,92% 100%,8% 100%,0 50%)`. Roblox: Frame cards + UIGradient `#5A1E20`→`#1A1414`, timer TextLabel top, UIStroke 1px `#FFFFFF33`.

*(Screenshot `game-menus-shops-and-inventory-references-08-valorant-arsenal-store.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/valorant/valorant-arsenal-500x281.png -->
Source: [Valorant – Interface In Game](https://interfaceingame.com/games/valorant/)
- A collection screen laid out as a weapon grid. Owned and unowned items are easy to tell apart.

> [!example]- Spec: Valorant arsenal (collection)
> **What:** PC tactical shooter loadout/collection screen, 16:9, blurred landscape bg.
> **Layout:** Top nav (Home, Collection, Play centred in a notched tab, Career, Store) + currency right. Sub-tabs Arsenal/Agents. Left column ~11%: tall player card + 3 spray slots. Main area: 4 category columns (Sidearms, SMGs/Shotguns, Rifles, Snipers/Heavies/Melee) of weapon tiles ~10–20% width, 16:9-ish, ~8px gaps. Party strip far right.
> **Palette:** `#3A3D45` dark slate, `#4F5567` slate, `#737A8D` mid, `#A8A4B6` light haze, `#FFFFFF33` (est.) tile glass, `#FF4655` (est.) brand red, `#ECE8E1` (est.) text off-white.
> **Type:** Tungsten-style condensed caps for category headers ~13px; tiny caps labels under tiles.
> **Components:** Flat translucent tiles (no radius), weapon render centred, label bottom; hover = lighter tile + bottom highlight; spray slots red circles.
> **Why it works:** A strict grid by category gives one stable spatial map; flat glass tiles keep the busy art calm.
> **Rebuild:** CSS `background:rgba(255,255,255,.18); backdrop-filter:blur(6px)`. Roblox: UIGridLayout per category column, BackgroundTransparency 0.8, no UICorner.

*(Screenshot `game-menus-shops-and-inventory-references-09-animal-crossing-shop.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/animal-crossing-new-horizons/animal-crossing-new-horizons-shop-500x281.jpg -->
Source: [Animal Crossing: New Horizons – Interface In Game](https://interfaceingame.com/games/animal-crossing-new-horizons/)
- A soft, rounded and friendly shop. A great tone reference for cosy or kid-friendly Roblox games.

> [!example]- Spec: Animal Crossing shop
> **What:** Switch cosy life-sim shop, 16:9, shop interior behind.
> **Layout:** Item panel top-centre-right (~45% width): category header pill ("Miscellaneous"), 2 rows x 4 items on shelves with price under each, up/down chevrons. Speech bubble bottom-left (~60% width) with NPC name tag. Choice bubble right (3 options with hand cursor). Bell balance pill top-right. Button hints bottom-right.
> **Palette:** `#FFFBE5` cream bubble, `#463519` dark brown panel, `#7E5531` wood, `#BB8555` tan, `#94B97D` sage, `#FBE8A2` highlight yellow, `#E88A2E` (est.) name tag orange, `#2BB5C9` (est.) teal emphasis text.
> **Type:** Rounded heavy sans (FOT-Seurat / Nunito-like) ~22px dialogue, dark brown text, teal for keywords; prices ~14px bold.
> **Components:** Huge radii (bubbles ~40px, pills fully round); translucent dark shelf panel with 12px radius; yellow highlight bar on focused choice; pointing-hand cursor.
> **Why it works:** Soft shapes and warm colours remove any pressure; the NPC asks "how many" so bulk buying is a friendly choice.
> **Rebuild:** CSS `border-radius:999px; background:#FFFBE5; color:#5A4120; font-family:"Nunito"`. Roblox: UICorner 0.5, Font.FredokaOne, UIPadding 16px, TweenService bounce on open.

*(Screenshot `game-menus-shops-and-inventory-references-10-stardew-valley-store.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/stardew-valley/stardew-valley-store-500x281.png -->
Source: [Stardew Valley – Interface In Game](https://interfaceingame.com/games/stardew-valley/)
- A pixel-art shop: a shopkeeper portrait next to a simple item list. Personality with almost no UI chrome.

> [!example]- Spec: Stardew Valley shop
> **What:** PC/console pixel-art farming sim shop, 16:9, house interior dimmed behind.
> **Layout:** Portrait box (~11% width, square) top-left of the panel with a dialogue box under it. Item list ~42% width: 4 visible rows (icon, name, price + coin) with a scrollbar right. Player inventory grid under the list (3 rows x 12 slots). Gold counter under the portrait. Tooltip box on hover. Close "x" top-right.
> **Palette:** `#000000` letterbox/dim, `#371E10` dark wood outline, `#A36D3F` frame brown, `#F3C076` parchment fill, `#1B090A` text dark, `#E8A44A` (est.) row hover, `#FFD700` (est.) coin.
> **Type:** Pixel bitmap font (Stardew custom), ~18px names, prices right-aligned; tooltip title + purple category line.
> **Components:** 9-slice pixel frames (3–4px dark outline + inner bevel); rows are parchment bars with dark outline; coin icon after each price; scrollbar with arrow buttons.
> **Why it works:** The portrait and one line of dialogue add personality; the buy list and your own inventory share one panel, so selling and buying sit side by side.
> **Rebuild:** CSS `image-rendering:pixelated; border-image: url(frame.png) 4 fill`. Roblox: ImageLabel ScaleType.Slice, ResampleMode Pixelated, Font.Arcade or a pixel FontFace.

## Battle passes

*(Screenshot `game-menus-shops-and-inventory-references-11-fortnite-battle-pass.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/fortnite/fortnite-battle-pass-500x281.jpg -->
Source: [Fortnite – Interface In Game](https://interfaceingame.com/games/fortnite/)

> [!example]- Spec: Fortnite battle pass
> **What:** PC/console battle pass grid (Season 9 era), 16:9, flat blue background.
> **Layout:** Left panel ~56% width: tier badge + star progress (6/10 with segmented bar), season title centred, "Page 1/13" + prev/next arrows. Grid: 7 tier columns x 2 rows; row 1 free (light), row 2 premium (gold row header with lock). Purchase button + explainer line at bottom. Right ~35%: 3D reward model on a pedestal + rarity card (orange header "Legendary | Outfit", name, description).
> **Palette:** `#122150` deep blue, `#264278` blue, `#4066A2` mid blue, `#5F8CC7` light blue bg, `#88A1BA` free row tint, `#F2C230` (est.) premium gold, `#FFE600` (est.) purchase yellow, `#E07A2E` (est.) legendary orange.
> **Type:** Burbank-style heavy condensed caps; season title ~32px; tier numbers ~14px.
> **Components:** Square reward cells with rarity-coloured backgrounds and lock badges top-right; segmented star bar; yellow rectangular CTA with dark text; rarity info card.
> **Why it works:** Free and premium rows sit in the same columns, so the player sees exactly what paying adds at each tier.
> **Rebuild:** CSS grid `grid-template-columns:repeat(7,1fr); grid-template-rows:1fr 2fr`. Roblox: UIGridLayout 7 columns per page, UIPageLayout for pages, lock ImageLabel overlay, ViewportFrame for the 3D preview.

*(Screenshot `game-menus-shops-and-inventory-references-12-apex-legends-battle-pass.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/apex-legends/apex-legends-battle-pass-500x281.jpg -->
Source: [Apex Legends – Interface In Game](https://interfaceingame.com/games/apex-legends/)

> [!example]- Spec: Apex Legends battle pass
> **What:** PC/console battle pass, 16:9, misty landscape bg.
> **Layout:** Season card top-left (~23% width): red header with season name + time left, level diamond 1 → 2 with XP "0/29500" line, "About" button. "Buy premium battle pass" button below. Centre: large rotating reward render. Right: rarity + item type line, name, 2 requirement bars (level, premium). Bottom: horizontal track of ~14 square cells (~5.5% width) grouped by level number, "Free" tags on free cells, scrub bar + "LVL 1-8" pager.
> **Palette:** `#151525` dark navy, `#34354A` slate, `#4E5670` steel, `#CBDCE7` mist, `#DA292A` (est.) premium red, `#2B2B30` (est.) free cell dark, `#F5B800` (est.) currency gold.
> **Type:** Condensed caps sans; season name ~22px bold; cell numbers ~12px.
> **Components:** Premium cells = red bg with lock; free cells = dark with white "Free" tab on top; diamond level markers; red requirement bar with padlock icon.
> **Why it works:** Free vs premium is a single colour swap on one track, so the premium share is obvious; requirements are spelled out next to the preview.
> **Rebuild:** Roblox: horizontal ScrollingFrame + UIListLayout (Horizontal), each cell UIAspectRatioConstraint 1, premium UIGradient red, free tag TextLabel above. CSS `display:flex; overflow-x:auto; scroll-snap-type:x mandatory`.

*(Screenshot `game-menus-shops-and-inventory-references-13-overwatch-2-battle-pass.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/overwatch-2/overwatch-2-battle-pass-500x281.png -->
Source: [Overwatch 2 – Interface In Game](https://interfaceingame.com/games/overwatch-2/)
- Three versions of the tier track. Compare how each one shows the free vs premium rows and your current progress.

> [!example]- Spec: Overwatch 2 battle pass
> **What:** PC/console battle pass, 16:9, light blue-grey environment with hero model centred.
> **Layout:** Left column: big orange season emblem, title + time remaining, 3 stacked buttons (~16% width): "Upgrade" (orange), "Challenges", "New hero" (white) + info square. Right: "Tier 1 rewards" italic header, black "Reward locked" bar, list of rewards with rarity chips. Bottom: track of 10 portrait cards (~7.5% width, 3:4) with Free/Premium tab on top, tier number bar below, rarity colour underline; arrow button right; 8 page dots.
> **Palette:** `#6F86A6` steel blue, `#8CA4C3` bg blue, `#A0B7D1` light, `#46556E` dark slate, `#F06414` (est.) brand orange, `#FFFFFF` buttons, `#C34CFF` (est.) epic purple, `#E8A33A` (est.) legendary orange chip.
> **Type:** Big Noodle-style italic condensed caps; title ~28px; buttons ~14px bold caps.
> **Components:** Flat rectangular buttons (no radius); premium tabs pink-red, free tabs white; locked cards dimmed with lock icon; selected card raised with orange header + "Inspect".
> **Why it works:** One row, alternating free/premium tags, and a strong selected state make the current tier and next reward instantly readable.
> **Rebuild:** CSS `font: italic 700 14px "Oswald"; text-transform:uppercase`, buttons `background:#F06414; border-radius:0`. Roblox: UIListLayout horizontal, UIPageLayout, rarity bar Frame 4px at bottom of each card.

## Upgrades / skill trees

*(Screenshot `game-menus-shops-and-inventory-references-14-hades-mirror-of-night.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/hades/hades-mirror-of-night-500x281.jpg -->
Source: [Hades – Mirror of Night screenshot](https://interfaceingame.com/screenshots/hades-mirror-of-night/)
- A permanent upgrade list: rank pips per perk, cost shown inline, and a switch between two versions of each perk. A strong model for a Roblox rebirth or upgrade menu.

> [!example]- Spec: Hades Mirror of Night
> **What:** Permanent upgrade menu inside an ornate mirror frame, 16:9.
> **Layout:** Frame ~60% width, centred, title + italic quote at top. 10 perk rows (~4% height each): swap toggle, icon, red perk name, green effect value, cost/MAX on the right. Currency total top-right of the list (25 + gem). Refund cost under the list. Close "x" bottom-centre. Tooltip box right of the frame for the hovered perk.
> **Palette:** `#08050C` bg, `#2E242A` frame shadow, `#554448` frame mid, `#B08A4A` (est.) gold frame, `#9B4DFF` (est.) purple gem accent, `#E0503A` (est.) perk name red, `#7FE04A` (est.) value green.
> **Type:** Small-caps serif (Trajan-like) title ~24px; perk names ~14px bold caps; values bold.
> **Components:** Ornate frame image with crystal side pieces; 2-arrow swap button per row; MAX greyed when capped; tooltip with gold border.
> **Why it works:** One list shows owned effect, next cost and max state per row, so the player can plan spending without opening anything.
> **Rebuild:** Roblox: ScrollingFrame + UIListLayout rows (Icon, Name, Value, Cost), 9-slice frame ImageLabel, UIStroke on tooltip; disable buy button and show "MAX" at cap. CSS grid `grid-template-columns: 24px 24px 1fr 6rem 5rem`.

*(Screenshot `game-menus-shops-and-inventory-references-15-hades-boons-of-aphrodite.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/hades/hades-boons-of-aphrodite-500x281.jpg -->
Source: [Hades – Boons of Aphrodite screenshot](https://interfaceingame.com/screenshots/hades-boons-of-aphrodite/)
- A "pick 1 of 3" reward choice. Each option has an icon, rarity colour and a short effect line. Ideal for card or perk drafts.

> [!example]- Spec: Hades boon choice (pick 1 of 3)
> **What:** Mid-run reward draft, 16:9, god portrait overlapping the left edge.
> **Layout:** Title banner across the top (~65% width, wide-spaced caps) + subtitle. "Choose one:" label. 3 stacked option cards (~47% width, ~19% height each): diamond icon left (~10% width), name, one-line effect, stat line with green value right. Portrait of the god on the left 30%.
> **Palette:** `#151613` bg, `#1A211B` green-black, `#2C2E26` panel, `#5D5351` frame stone, `#FF5FC8` (est.) Aphrodite pink, `#C9A44C` (est.) gold diamond frame, `#7FE04A` (est.) value green, `#FFFFFF` text.
> **Type:** Wide-tracked serif caps title ~28px; option names small caps ~16px; body ~12px sans with bold keywords.
> **Components:** Dark translucent cards with thin top highlight line; gold diamond icon frame with god-colour fill; stat line with arrow bullet.
> **Why it works:** Three equal cards, each a one-line effect plus a number, make the choice quick; god colour tells you the theme at a glance.
> **Rebuild:** Roblox: 3 Frames in UIListLayout (Vertical, Padding 8px), rotated 45° ImageLabel for the diamond, UIStroke 1px gold. CSS `transform:rotate(45deg)` on the icon wrapper.

*(Screenshot `game-menus-shops-and-inventory-references-16-cyberpunk-2077-perks.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/cyberpunk-2077/cyberpunk-2077-perks-500x281.png -->
Source: [Cyberpunk 2077 – Interface In Game](https://interfaceingame.com/games/cyberpunk-2077/)
- A dense skill tree with a clear locked/unlocked state and a points counter.

> [!example]- Spec: Cyberpunk 2077 attributes / perks
> **What:** PC/console RPG character attributes screen (entry to perk trees), 16:9.
> **Layout:** Top bar: level + street cred left, 5 tabs centred, carry weight + money right. Left: attribute points and perk points counters. Centre: 5 hexagonal attribute nodes around a central "Level" hex, with small skill tags above. Right panel ~20% width: selected attribute name, "LVL 6/20", description, bullet list of effects, key hints (Hold to acquire, Open perks).
> **Palette:** `#060C12` bg, `#0F1119` navy black, `#28141B` red-black, `#362C31` panel, `#FF5A4E` (est.) neon red lines, `#5EF6FF` (est.) cyan text/active, `#F5C842` (est.) perk point yellow.
> **Type:** Rajdhani / Blender-style tech sans, caps headers ~13px, body ~12px; numbers bold.
> **Components:** Hexagon/chamfered node frames with 1px red outline; selected node cyan; tiny decorative micro-text; key-cap prompts (square + letter).
> **Why it works:** Points available sit top-left in bright colours, and every node shows its current value, so the next spend is obvious.
> **Rebuild:** CSS `clip-path` chamfered corners `polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)`, `border:1px solid #FF5A4E`. Roblox: ImageLabel chamfer slices, UIStroke 1px, TextColor3 cyan for active.

*(Screenshot `game-menus-shops-and-inventory-references-17-spider-man-2-skill-tree.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/marvels-spider-man-2/marvels-spider-man-2-skill-tree-2-500x281.png -->
Source: [Marvel's Spider-Man 2 – Interface In Game](https://interfaceingame.com/games/marvels-spider-man-2/)
- A cleaner console tree with large nodes, built for controller navigation.

> [!example]- Spec: Spider-Man 2 skill tree
> **What:** Console action game skill tree, 16:9.
> **Layout:** Top tab bar (5 tabs + Q/E bumper hints), active tab gold text. Left ~22%: character art + 3 tree selector portraits + "Shared 15%" bar. Centre ~45%: tree of ~25 square nodes (~5% width), 5 columns, 6 rows, joined by thin lines. Right ~25%: skill name in an orange header, video preview, description, "Owned" status bar. Bottom: level + skill points + XP bar, token counts.
> **Palette:** `#000E25` bg navy, `#0A182B` panel, `#35303E` locked node, `#4A1D2F` maroon strip, `#B0283E` (est.) top bar red, `#FF8A1F` (est.) highlight orange, `#2FB7FF` (est.) owned node blue, `#FFFFFF` text.
> **Type:** Bold condensed caps sans, title ~20px orange, body ~14px white.
> **Components:** Square nodes with rounded 4px corners; locked = dark grey + padlock; owned = blue glow; warning badges (yellow diamond); video preview frame; full-width status bar.
> **Why it works:** Big nodes in a strict grid are easy to move between with a stick; the video preview shows what the skill does.
> **Rebuild:** Roblox: UIGridLayout nodes + Frame lines, GuiService.SelectedObject for gamepad, NextSelection properties set per node. CSS grid with `gap:24px` and SVG lines.

## Inventories

*(Screenshot `game-menus-shops-and-inventory-references-18-zelda-botw-weapons-inventory.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/the-legend-of-zelda-breath-of-the-wild/the-legend-of-zelda-breath-of-the-wild-weapons-500x281.jpg -->
Source: [Zelda: Breath of the Wild – Interface In Game](https://interfaceingame.com/games/the-legend-of-zelda-breath-of-the-wild/)
- Category tabs across the top, an item grid, and stats for the selected item. The classic console inventory.

> [!example]- Spec: Zelda BotW weapons inventory
> **What:** Console RPG inventory, 16:9, dark green blurred overlay, character model right.
> **Layout:** Top: hearts left, "Inventory" title centred with L/R neighbours, rupees right. Category icon tabs (7) under "Weapons" label. Grid ~37% width: 5 columns x 3 rows of ~7.5% square slots, durability/power number bottom-right of each. Right: 3D Link model; item detail card bottom-right (name ~22px, stat chips, 4-line description). Button hints bottom-right.
> **Palette:** `#061508` bg, `#0F1C10` dark green, `#1D2214` panel, `#655E4E` muted khaki, `#000000A0` (est.) slot fill, `#2E8BFF` (est.) equipped slot blue, `#FFFFFF` text.
> **Type:** Rounded sans (Rodin-like), italic bold item name, small numbers bottom-right of slots.
> **Components:** Square slots with 1px light outline and dark fill; equipped = blue fill; cursor = white corner brackets; stat chips (icon + number + arrow to compare).
> **Why it works:** Grid + live model + compare chips means you see the change before equipping.
> **Rebuild:** Roblox: UIGridLayout CellSize 72x72 px, UIAspectRatioConstraint 1, corner bracket ImageLabels for focus, ViewportFrame for the model. CSS `grid-template-columns:repeat(5,72px); gap:10px`.

*(Screenshot `game-menus-shops-and-inventory-references-19-hollow-knight-charms.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/hollow-knight/hollow-knight-charms-500x281.jpg -->
Source: [Hollow Knight – Interface In Game](https://interfaceingame.com/games/hollow-knight/)
- A loadout with a slot budget (notches). It shows how many slots are used and how many are free at a glance.

> [!example]- Spec: Hollow Knight charms
> **What:** PC/console metroidvania loadout screen, 16:9, near-black.
> **Layout:** White filigree frame around the whole screen, "Charms" title top-centre, LT/RT page hints top corners. Left top: "Equipped" slots + "Notches" (3 circles). Divider line at ~45% height across the left 60%. Below: charm grid 4 rows x ~11 circles (~3% each). Right ~35%: charm name, cost pips, large icon, 2-paragraph description.
> **Palette:** `#000000` bg, `#0C0B0E` near-black, `#4C4D4E` grey slots, `#FFFFFF` frame/text, `#BFC6D0` (est.) charm silver, `#7AA0C8` (est.) selected glow.
> **Type:** Serif (Trajan / Perpetua-like) ~18px titles, ~14px body, white.
> **Components:** Circular slots; selected charm framed by 4 filigree corner pieces; cost shown as small filled circles.
> **Why it works:** The budget (notches) and the cost use the same circle symbol, so fitting charms is a visual puzzle you read without numbers.
> **Rebuild:** Roblox: UIGridLayout circles with UICorner 1, frame corners as ImageLabels, cost as a UIListLayout of small circles. CSS `border-radius:50%`.

*(Screenshot `game-menus-shops-and-inventory-references-20-cyberpunk-2077-inventory.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/cyberpunk-2077/cyberpunk-2077-inventory-500x281.png -->
Source: [Cyberpunk 2077 – Interface In Game](https://interfaceingame.com/games/cyberpunk-2077/)

> [!example]- Spec: Cyberpunk 2077 inventory (paper doll)
> **What:** PC/console RPG equipment screen, 16:9, character model centred.
> **Layout:** Same top bar as the perks screen. Left ~25%: "Weapons" 3 slots (wide 2:1 tiles with DPS badge left), "Stats" list (Armor, Health, Stamina), 2 wide buttons (Backpack, Cyberware). Centre: 3D character. Right ~25%: gear slots grouped Head / Upper body / Lower body / Special (tall 1:2 tiles), Quick access + Cyberdeck slots below.
> **Palette:** `#060D12` bg, `#0D1014` navy black, `#2C1619` red-black, `#3E3C35` panel, `#FF5A4E` (est.) neon red labels, `#5EF6FF` (est.) cyan, `#3CE07A` (est.) equipped green edge, `#F5C842` (est.) rarity yellow tag.
> **Type:** Tech condensed sans (Rajdhani-like) caps headers ~13px red; values cyan.
> **Components:** Chamfered tiles with 1px red outline; left edge colour strip shows equipped/rarity; small yellow tags top-right for rarity/mods; wide outlined buttons with icon.
> **Why it works:** Slots arranged around the character map to body parts, so the layout itself tells you where each item goes.
> **Rebuild:** Roblox: two side columns of Frames, ViewportFrame centre, UIStroke 1px `#FF5A4E`, 3px left Frame strip for state. CSS `border-left:3px solid #3CE07A`.

*(Screenshot `game-menus-shops-and-inventory-references-21-stardew-valley-inventory.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/stardew-valley/stardew-valley-inventory-500x281.png -->
Source: [Stardew Valley – Interface In Game](https://interfaceingame.com/games/stardew-valley/)
- A simple slot grid with the hotbar row on top. Easy to copy for a backpack.

> [!example]- Spec: Stardew Valley inventory
> **What:** PC/console pixel-art farming sim backpack, 16:9, game world visible around it.
> **Layout:** Panel ~33% width centred. 8 tab icons on top (inventory, skills, social, map, crafting...). Grid 12 columns x 3 rows (row 1 = hotbar, numbered 1–=). Lower half: equipment slots left, character portrait, farm name + funds + earnings text. Tooltip on hover (name, type, description). Close "x" top-right, organise buttons right.
> **Palette:** `#05342E` dark teal shadow, `#244930` grass, `#5A512F` wood, `#D69E62` panel orange-tan, `#F3C076` (est.) slot fill, `#6B3A1E` (est.) outline brown, `#3A1E10` (est.) text.
> **Type:** Pixel bitmap font ~16px; stack counts tiny bottom-right of each slot.
> **Components:** 9-slice pixel frame 4px outline; flat square slots with inset shading; tab icons as small framed squares; tooltip framed like the panel.
> **Why it works:** The hotbar is just the top row of the backpack, so moving items to it needs no extra UI.
> **Rebuild:** Roblox: UIGridLayout 12 x 3, CellSize 48x48, ImageLabel ScaleType.Slice, ResampleMode Pixelated; first row mirrors the Backpack hotbar. CSS `image-rendering:pixelated`.

*(Screenshot `game-menus-shops-and-inventory-references-22-dark-fantasy-inventory-concept.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/49245757/file/b71209a6675a4aa13d861263afd2cbe9.png -->
Source: [Dark Fantasy Inventory Game UI - 1](https://dribbble.com/shots/27790694-Dark-Fantasy-Inventory-Game-UI-1)

> [!example]- Spec: Dark fantasy inventory concept (tablet)
> **What:** Dribbble concept: RPG inventory shown on a tablet held in hands (presentation mockup), 4:3 shot on an off-white bg.
> **Layout:** On-screen: top bar (level badge + EXP 234/1720 left, LB/RB tabs Quests, Inventory, Map, Skills, Journal centred, gold + gem counts right). Left: "Potions" category with a 3 + 2 slot grid (count bottom-left, selected slot gold). Right: detail panel with yellow item title, description, stat line ("ATK +120"). Background painted dungeon doorway.
> **Palette:** `#060606` near-black, `#160E0A` dark brown, `#45382D` bronze-brown, `#F6F1E8` presentation bg, `#F2C200` (est.) gold selection/title, `#C63BD6` (est.) potion magenta, `#7ED957` (est.) gem green.
> **Type:** Condensed bold caps for titles (yellow), small caps sans for tabs, monospace for the presentation labels.
> **Components:** Thin gold grid lines between slots; selected slot gold fill; currency icons as glossy coins.
> **Why it works:** Gold is the only bright UI colour, so selection and the item title pop against the warm dark art.
> **Rebuild:** CSS `outline:1px solid #C9A44C55` slots, selected `background:#F2C200`. Roblox: UIGridLayout with 1px gold UIStroke, TextColor3 `#F2C200` for the title. (est.: on-screen details partly hidden by thumbs.)

*(Screenshot `game-menus-shops-and-inventory-references-23-game-inventory-concept.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/44501780/file/7a6e7e19b86c0775d314a5e1ab729192.png -->
Source: [Game inventory](https://dribbble.com/shots/26400524-Game-inventory)

> [!example]- Spec: Sci-fi glass inventory concept
> **What:** Dribbble concept: shooter inventory, glass panel over a blurred neon city, ~4:3 panel.
> **Layout:** Rounded panel ~78% width. Header "// Inventory" top-left, "Back →" top-right. Health bar under the title. 6 category tabs (All, Weapon, Armory, Craft, Heal, Item) with underline on active. Grid 5 columns x 5 rows of ~7% squares; first 7 filled with guns, rest locked (padlock). Right half: character render with 5 callout slots joined by lines (helmet, armour, gun, gadget, boots), each with a durability bar.
> **Palette:** `#14151C` dark, `#25262C` panel, `#25333A` teal-grey, `#383D43` glass, `#6B6E73` locked icon grey, `#E2343F` (est.) health red, `#3D7BFF` (est.) rare slot blue, `#FFFFFF` text.
> **Type:** Wide geometric caps (Orbitron / Exo-like) title ~28px; tabs ~11px caps with wide tracking.
> **Components:** Glass slots: 12px radius, 1px white 30% border, frosted fill; locked slots show a padlock at 40% opacity; callout lines with dot ends; segmented durability bars.
> **Why it works:** Locked slots show how much more space you can earn; callouts tie each equipped item to the body.
> **Rebuild:** CSS `background:rgba(255,255,255,.08); backdrop-filter:blur(12px); border:1px solid #ffffff4d; border-radius:12px`. Roblox: UICorner 0.15, UIStroke 1px Transparency 0.7, BackgroundTransparency 0.85, Frame lines for callouts.

*(Screenshot `game-menus-shops-and-inventory-references-24-dark-fantasy-ui-moon-tribe.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdna.artstation.com/p/assets/images/images/069/854/650/large/moon-tribe-0010-screenshot-2400x1600-7.jpg?1701176926 -->
Source: [Dark Fantasy UI – Moon Tribe (ArtStation)](https://www.artstation.com/artwork/JvRobd)
- Ornate frames and textured panels. A full skeuomorphic style guide you can compare against the flat styles above.

> [!example]- Spec: Moon Tribe dark fantasy character sheet
> **What:** ArtStation UI kit screen: RPG character/stat panel, 16:9, blurred blue-grey bg.
> **Layout:** Ornate icy frame ~58% width, centred, close button top-right (square, red "x"). Left half: painted character portrait (knight, moon). Right half (~45% of panel): "Knight / Lvl 6" header with arrows, 3 bars (Health red, Energy green, Experience yellow), then 2 stat tables (6 attributes, 6 combat stats) with alternating row shading.
> **Palette:** `#080A0E` deep, `#16212B` panel dark, `#26303B` panel, `#313F49` row, `#586C75` frame steel, `#C0392B` (est.) health red, `#6BAA3A` (est.) energy green, `#D9B43A` (est.) XP yellow.
> **Type:** Old-style serif (Cormorant / Garamond-like), header ~26px, rows ~14px, light grey text.
> **Components:** Textured stone/ice 9-slice frame with spikes; thin inset bars with dark troughs; striped stat rows; framed square close button.
> **Why it works:** Heavy frame sets mood, but the stat area is a plain table, so it stays readable.
> **Rebuild:** CSS `border-image:url(frame.png) 60 fill / 60px round`. Roblox: ImageLabel ScaleType.Slice SliceCenter set to the frame inset, UIListLayout stat rows with alternating BackgroundTransparency.

## More to browse
- Interface In Game (https://interfaceingame.com) has every screen of each game above; open the game page and filter by "menu", "shop" or "inventory".
- Dribbble search for game inventory UI concepts: https://dribbble.com/search/game-inventory-ui

## Patterns across these references

| Pattern | Seen in | When to use |
|---|---|---|
| Featured row + grid, price in a fixed bottom strip | Fortnite shop, Apex store | Any cosmetic or item shop with rotating stock |
| Countdown chip on limited items | Fortnite shop, Apex store, Apex pass | Daily/weekly rotations, events, limited offers |
| Currency balance always top-right | Fortnite, Apex, Zelda, Animal Crossing, Stardew | Every shop and inventory screen |
| Rarity coded by colour (bg, border or underline) | Fortnite shop, Overwatch pass, Cyberpunk, Hades boons | Collections with tiers (common to legendary) |
| List + detail panel | Zelda shop, Zelda inventory, Cyberpunk perks, Spider-Man tree, Hollow Knight | Anything with more than ~8 items needing a description |
| Free vs premium on one tier track | Fortnite, Apex, Overwatch passes | Battle passes, season rewards, daily login tracks |
| Locked / buyable / owned / MAX node states | Hades Mirror, Spider-Man, Cyberpunk, glass concept | Upgrade, rebirth and skill trees |
| Pick 1 of 3 cards | Hades boons | Perk drafts, roguelike rewards, level-up choices |
| Paper doll (slots around the character) | Cyberpunk inventory, glass concept, Zelda | Equipment and pet/loadout screens |
| Shopkeeper/NPC voice around the buy flow | Zelda, Animal Crossing, Stardew | Cosy or story games; softens purchases |
| Left text menu over key art | Doom, Hades, Overwatch main menus | Main/pause menus |

## Worked example
**Rebuild one reference: the Hades Mirror of Night (image 14) as a permanent "Upgrades" window for one of an example Roblox simulators**, in a dark galaxy/neon style instead of Hades' ornate gold. Chosen because the Mirror is the clearest model in this note for the menu every simulator needs (rebirth perks, permanent upgrades): one list where each row shows owned level, next value, cost and MAX.

**Layout (ScreenGui, centred modal):**
- Backdrop `Frame` full screen, `#05060D` at 0.4 transparency (dims the world, click closes).
- Window: `AnchorPoint (0.5,0.5)`, `Size UDim2.fromScale(0.5, 0.7)`, `UIAspectRatioConstraint` 1.25, `UISizeConstraint` max 900 x 720px; on phones `Size 0.9 x 0.85`.
- Header 64px: title "UPGRADES" left, currency pill (gem icon + balance) right, close button 44 x 44px on the top-right corner.
- Body: `ScrollingFrame` with `UIListLayout` (Padding 6px), rows 64px: icon 44px | name + effect (2 lines) | level pips (5 dots) | cost button 120 x 44px.
- Footer 40px: "Reset all (refund 80%)" text button left, tooltip hint right.
- Row states: buyable (accent button), can't afford (button greyed, cost in red text), MAX (button replaced by a "MAX" label).

**Tokens:**

| Token | Value | Use |
|---|---|---|
| Backdrop | `#05060D` | Dim layer |
| Window | `#0E1022` | Window fill |
| WindowStroke | `#6C4CFF` | 2px violet stroke with glow gradient |
| Row | `#171A33` | Row fill |
| RowHover | `#20254A` | Hover/selected row |
| Accent | `#00E5FF` | Buy button, owned pips |
| Accent2 | `#B26BFF` | Gradient end, title glow |
| PipOff | `#2C3158` | Empty level pip |
| Value | `#7CFFB2` | Effect value ("+25% coins") |
| CantAfford | `#FF5C7A` | Cost text when too poor |
| Text | `#EEF0FF` | Primary text |
| Muted | `#9097C0` | Secondary text |

**Components:** backdrop, window `Frame` + `UICorner` 16 + `UIStroke` 2 with `UIGradient` (Accent → Accent2), header bar, currency pill, close `ImageButton`, `ScrollingFrame` with `AutomaticCanvasSize = Y`, row template (`Frame` + icon `ImageLabel` + 2 `TextLabel` + pip row `UIListLayout` horizontal + buy `TextButton`), footer reset button.

**Rules:** the server owns levels, costs and currency; the client only sends `BuyUpgrade(id)` through a `RemoteFunction` and redraws from the reply. Never trust a cost sent from the client.

Not run — check before use.
```lua
-- StarterPlayerScripts/UpgradesWindow.client.lua (build the row template; window frame built the same way)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local T = {
	row = Color3.fromHex("171A33"), rowHover = Color3.fromHex("20254A"),
	accent = Color3.fromHex("00E5FF"), accent2 = Color3.fromHex("B26BFF"),
	pipOff = Color3.fromHex("2C3158"), value = Color3.fromHex("7CFFB2"),
	poor = Color3.fromHex("FF5C7A"), text = Color3.fromHex("EEF0FF"), muted = Color3.fromHex("9097C0"),
}
local MAX_PIPS = 5
local BuyUpgrade = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("BuyUpgrade") :: RemoteFunction

local function label(parent: Instance, text: string, size: number, color: Color3, font: Enum.Font)
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1
	l.Text = text
	l.TextSize = size
	l.TextColor3 = color
	l.Font = font
	l.TextXAlignment = Enum.TextXAlignment.Left
	l.Size = UDim2.new(1, 0, 0, size + 4)
	l.Parent = parent
	return l
end

local function makeRow(list: ScrollingFrame, up: {id: string, name: string, effect: string,
	level: number, cost: number?, icon: string}, balance: number)
	local row = Instance.new("Frame")
	row.Name = up.id
	row.Size = UDim2.new(1, -12, 0, 64)
	row.BackgroundColor3 = T.row
	row.Parent = list
	Instance.new("UICorner", row).CornerRadius = UDim.new(0, 10)
	local pad = Instance.new("UIPadding", row)
	pad.PaddingLeft = UDim.new(0, 10); pad.PaddingRight = UDim.new(0, 10)

	local icon = Instance.new("ImageLabel")
	icon.BackgroundTransparency = 1
	icon.Image = up.icon
	icon.Size = UDim2.fromOffset(44, 44)
	icon.Position = UDim2.new(0, 0, 0.5, -22)
	icon.Parent = row

	local textCol = Instance.new("Frame")
	textCol.BackgroundTransparency = 1
	textCol.Position = UDim2.fromOffset(56, 10)
	textCol.Size = UDim2.new(1, -56 - 120 - 110, 1, -20)
	textCol.Parent = row
	Instance.new("UIListLayout", textCol)
	label(textCol, up.name, 18, T.text, Enum.Font.GothamBlack)
	label(textCol, up.effect, 14, T.value, Enum.Font.GothamBold)

	local pips = Instance.new("Frame")
	pips.BackgroundTransparency = 1
	pips.AnchorPoint = Vector2.new(1, 0.5)
	pips.Position = UDim2.new(1, -130, 0.5, 0)
	pips.Size = UDim2.fromOffset(100, 12)
	pips.Parent = row
	local pl = Instance.new("UIListLayout", pips)
	pl.FillDirection = Enum.FillDirection.Horizontal
	pl.Padding = UDim.new(0, 6)
	for i = 1, MAX_PIPS do
		local p = Instance.new("Frame")
		p.Size = UDim2.fromOffset(12, 12)
		p.BackgroundColor3 = if i <= up.level then T.accent else T.pipOff
		p.Parent = pips
		Instance.new("UICorner", p).CornerRadius = UDim.new(1, 0)
	end

	local buy = Instance.new("TextButton")
	buy.AnchorPoint = Vector2.new(1, 0.5)
	buy.Position = UDim2.new(1, 0, 0.5, 0)
	buy.Size = UDim2.fromOffset(120, 44)
	buy.Font = Enum.Font.GothamBlack
	buy.TextSize = 16
	buy.Parent = row
	Instance.new("UICorner", buy).CornerRadius = UDim.new(0, 10)

	if up.cost == nil then -- MAX
		buy.Text = "MAX"
		buy.AutoButtonColor = false
		buy.BackgroundColor3 = T.pipOff
		buy.TextColor3 = T.muted
		buy.Active = false
	else
		local canAfford = balance >= up.cost
		buy.Text = ("%d GEMS"):format(up.cost) -- or add a gem ImageLabel inside the button
		buy.BackgroundColor3 = if canAfford then T.accent else T.pipOff
		buy.TextColor3 = if canAfford then Color3.fromHex("001318") else T.poor
		local grad = Instance.new("UIGradient", buy)
		grad.Color = ColorSequence.new(T.accent, T.accent2)
		grad.Enabled = canAfford
		buy.Activated:Connect(function()
			if not canAfford then return end
			buy.Active = false
			local ok, result = pcall(BuyUpgrade.InvokeServer, BuyUpgrade, up.id)
			buy.Active = true
			if ok and result then
				-- server replies with fresh state; caller redraws the list from it
				list:SetAttribute("Dirty", true)
			end
		end)
	end

	row.MouseEnter:Connect(function()
		TweenService:Create(row, TweenInfo.new(0.12), { BackgroundColor3 = T.rowHover }):Play()
	end)
	row.MouseLeave:Connect(function()
		TweenService:Create(row, TweenInfo.new(0.12), { BackgroundColor3 = T.row }):Play()
	end)
	return row
end

return makeRow
```

**Adapting it:** for gamepad, set `buy.Selectable = true` and point each row's `NextSelectionDown` at the next row's button; for a cosy game swap to the Animal Crossing tokens (`#FFFBE5` bubble, `#463519` panel, `Font.FredokaOne`). The full Roblox shop/inventory screen specs are blueprints 16–17 in [[Screen Blueprints - Common App and Web Screens]].

## Pitfalls
- **Price moves between cards.** Players scan for it; keep price, timer and rarity in the same position on every card (Fortnite, Apex).
- **Locked state is only grey.** Add a padlock icon and say what unlocks it ("Requires level 4", "Requires premium") as Apex and Overwatch do; colour alone fails for colour-blind players (see [[Accessibility Checklist]]).
- **No compare before equip.** Show the stat delta (Zelda's `24 → 22` chips) next to the selected item.
- **Ornate frames swallow content.** If you use a skeuomorphic frame (Hades Mirror, Moon Tribe), keep the inner content a plain list/table with high contrast.
- **Hidden currency.** If the balance is not on the shop screen, players leave to check it. Pin it top-right.
- **Fake urgency everywhere.** Timers on every item or confusing premium currency undermine trust; see [[Dark Patterns and Ethical Monetization]], especially for younger Roblox audiences.
- **Mouse-only trees.** Skill trees need a gamepad focus path; in Roblox set NextSelection and use GuiService.SelectedObject (Spider-Man pattern).
- **Copying exact art or logos.** These are reference shots from shipped games; copy the structure and spacing, not the assets or branding.

## FAQ
**What is the minimum a game shop card must show?**
Item art, name, price in a fixed bottom strip, and rarity by colour plus a word or icon. Add a countdown chip only on items that really rotate.

**Grid or list for a shop?**
Grid for cosmetics where the picture sells (Fortnite, Apex); list + detail for consumables and items that need a description or stock count (Zelda, Stardew).

**How should a Roblox rebirth or upgrade menu look?**
Copy the Hades Mirror structure (one row per perk: icon, name, effect, level pips, cost or MAX), as in the worked example above, and keep the currency balance in the header.

**How do I show free vs premium on a pass or daily track?**
Same columns, two rows (Fortnite) or alternating tags on one row (Overwatch), with a lock badge and a label saying what unlocks it. Never make the free row look broken or empty.

**What rarity colours should I use?**
The common ramp is grey, green, blue, purple, gold/orange (Fortnite and [[Game HUD References]]). Keep the same ramp everywhere in the game and add the rarity name so colour-blind players can read it.

**How do I make an inventory work with a controller?**
A strict grid with visible focus (white corner brackets, as in Zelda), bumpers for category tabs, and set `NextSelection*` properties in Roblox so the stick moves predictably.

**Ornate frame or flat panel?**
Flat or glass panels for shooters and simulators; ornate 9-slice frames (Hades, Moon Tribe) only when the game's art is painterly, and even then keep the content inside a plain table.

**Are countdown timers on shop items OK for a kids' Roblox game?**
Only for real rotations, never fake urgency, and with clear prices. Read [[Dark Patterns and Ethical Monetization]] and Roblox's paid item rules before shipping.

## Unverified / changes fast
- All `(est.)` hex values are eyeballed from downscaled thumbnails; non-est. hexes are measured dominant colours of the screenshot (they include game art, not just UI).
- Font names are look-alikes, not confirmed in-game fonts.
- Live-service screens (Fortnite, Apex, Overwatch 2, Valorant) change every season; these screenshots show older seasons.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — blueprints 15 (game main menu), 16 (game shop), 17 (game inventory) and 18 (game settings), all for Roblox.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — tabs, dialog, carousel, drag and drop and empty-state rules for shops and inventories.
- [[UI Component Behaviour Specs - Inputs and Selection]] — button, spin button (quantity picker) and listbox behaviour.
- [[Game Menus Inventory Shop and Onboarding]] — the design theory behind these screens.
- [[Component State Matrix]] — locked / buyable / owned / disabled states for buttons and nodes.
- Roblox Creator Docs, user interface (layout, `UIListLayout`, `UIGridLayout`, styling): https://create.roblox.com/docs/ui (checked 2026-11-28).
- Roblox `UIStroke` reference for outlined cards and buttons: https://create.roblox.com/docs/reference/engine/classes/UIStroke (checked 2026-11-28).
- Interface In Game (full screen sets for every game above): https://interfaceingame.com/ (checked 2026-11).

## Sources
- https://interfaceingame.com/games/hades/ (checked 2026-11)
- https://interfaceingame.com/games/doom-eternal/ (checked 2026-11)
- https://interfaceingame.com/games/overwatch-2/ (checked 2026-11)
- https://interfaceingame.com/games/the-legend-of-zelda-breath-of-the-wild/ (checked 2026-11)
- https://interfaceingame.com/games/fortnite/ (checked 2026-11)
- https://interfaceingame.com/games/apex-legends/ (checked 2026-11)
- https://interfaceingame.com/games/valorant/ (checked 2026-11)
- https://interfaceingame.com/games/animal-crossing-new-horizons/ (checked 2026-11)
- https://interfaceingame.com/games/stardew-valley/ (checked 2026-11)
- https://interfaceingame.com/games/cyberpunk-2077/ (checked 2026-11)
- https://interfaceingame.com/games/marvels-spider-man-2/ (checked 2026-11)
- https://interfaceingame.com/games/hollow-knight/ (checked 2026-11)
- https://dribbble.com/search/game-inventory-ui (checked 2026-11)
- https://www.artstation.com/artwork/JvRobd (checked 2026-11)

## Related
- [[Game HUD References]] · [[Mobile Game UI References]] · [[Roblox UI References]] · [[UI Inspiration Galleries]]
- [[UI References MOC]] · [[Game Menus Inventory Shop and Onboarding]] · [[Game UI Types and HUD Design]] · [[Game UI Implementation in Engines]]
- [[Game Feel and Juice]] · [[Motion and Micro-interactions]] · [[Fonts & Typography]] · [[Colour & Palette Tools]]
- [[Dark Patterns and Ethical Monetization]] · [[Accessibility Checklist]] · [[Roblox Development MOC]]
