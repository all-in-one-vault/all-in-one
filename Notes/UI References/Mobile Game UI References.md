---
created: 2026-11-27
updated: 2026-11-28
tags: [ui-reference, mobile-game]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "28 casual and F2P mobile game screens (Clash Royale, Brawl Stars, Genshin Impact, Playrix, Dribbble and Behance concepts, Figma kits), each with a written layout, palette, type and Roblox/CSS rebuild spec for lobbies, shops, passes and reward reveals."
use-when: ["building a Roblox simulator lobby, HUD or shop in the cartoon F2P style", "designing a chest, egg or crate reward reveal", "laying out a battle pass or season reward track", "designing a currency shop with bundle tiers and value badges", "choosing a palette, outline and button style for a casual mobile game"]
stack: [roblox, luau, css, unity]
level: intermediate
verified: 2026-11-27
---

# Mobile Game UI References

> [!summary] TL;DR
> - **Thick outlines, bevels and drop shadows** (2–4px dark stroke, 4–6px darker bottom edge) keep buttons readable on any background. Soft games use a navy or blue outline instead of black.
> - **One giant primary button** (Battle / Play / Roll) in the thumb zone, bottom-centre in portrait and bottom-right in landscape, with secondary tiles in side rails around it.
> - **Currency bar fixed at the top**, each currency a dark pill with an icon and a green "+" shortcut to the shop.
> - **Reward moments are animated events**: the chest shakes, bursts, and items fly to the counter; a summary grid follows. Level-ups show old value big plus the gain small.
> - **Shops are value ladders**: growing icons, a price button per row, "Best" / "50%" / "x3 value" stickers on the edge, crossed-out prices and refresh timers. Red dots and number badges pull players to new content.
> - **Premium can be quiet**: Genshin shows that low saturation, thin gold lines and pill buttons read as expensive, while Supercell-style loud colour reads as fun.

## Use this note when
- You are building a Roblox simulator or tycoon screen (lobby, shop, pass, daily reward, rebirth, egg opening). This is the closest style family to Roblox simulators. Then also read [[Roblox UI References]].
- You need concrete numbers (proportions, radii, hexes) for a casual mobile game UI an AI can rebuild without seeing the images.
- Read instead: [[Game HUD References]] for in-match HUDs, [[Game Menus Shops and Inventory References]] for PC/console menus, [[Mobile App UI References]] for non-game apps, [[Game UI Implementation in Engines]] for engine how-to.
- Part of [[UI References MOC]].

## Clash Royale (Supercell)

*(Screenshot `mobile-game-ui-references-01-clash-royale-main-menu.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/clash-royale/clash-royale-main-menu-500x281.png -->
Source: [Clash Royale – Interface In Game](https://interfaceingame.com/games/clash-royale/)
- The lobby: arena art in the middle, a big Battle button, chest slots along the bottom and a tab bar. Everything is reachable with a thumb.

> [!example]- Spec: Clash Royale main menu
> **What:** Supercell mobile game, Battle tab lobby, portrait about 9:16 (saved letterboxed on black; the black is about 69% of the measured palette, ignore it).
> **Layout:** Resource bar 5% height (level badge + XP bar left, gold and gem pills with green "+" right). Profile row 6% (name, trophies, chat, menu square). Pass Royale banner full width 10%. Arena art centred, 35%. Two buttons side by side at 62% down, each 45% width, 3:2 (Battle yellow, Party cyan). 4 chest slots in a row, 16% height. Bottom tab bar 5 icons, 8%, active tab raised and wider with arrows.
> **Palette:** `#246E97` bg diamond tile, `#15456B` darker tile/panels, `#1E2A38` top bar (est.), `#FFB300` Battle (est.), `#2FA4E7` Party (est.), `#B65BD6` locked chest slot (est.), `#4CC23A` "+" and open-now (est.), `#FFFFFF` text.
> **Type:** Supercell-Magic style heavy rounded display, white with 2px dark stroke and 2px drop shadow; button labels largest on screen; slot labels 12–14px.
> **Components:** Chunky buttons, radius about 8px, 4–6px darker bottom edge, light top band. Chest slot card with timer header ("3h 45min") and arena label. Red count dot on tabs and chat. Tiled diamond background.
> **Why it works:** The primary action is the biggest, brightest object in the thumb zone; chest timers create return visits; every currency links to the shop.
> **Rebuild:** Roblox: top Frame + UIListLayout (horizontal) for currency pills; Battle ImageButton with UICorner 0.15, UIStroke 3px `#7A4A00`, UIGradient yellow to orange, a darker Frame offset 5px underneath for the bevel; chest slots in UIGridLayout (4 cols) + UIAspectRatioConstraint 0.8; labels FontFace LuckiestGuy or FredokaOne + UIStroke. CSS: `border-radius:10px; box-shadow:0 6px 0 #B26A00`.

*(Screenshot `mobile-game-ui-references-02-clash-royale-chest-reward.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/clash-royale/clash-royale-chest-reward-500x281.png -->
Source: [Clash Royale – Interface In Game](https://interfaceingame.com/games/clash-royale/)
- The chest-opening reveal: one item at a time with a count and rarity. This is the template for egg and crate openings. This frame is the final summary after the one-by-one reveal.

> [!example]- Spec: Clash Royale chest reward summary
> **What:** Chest-opening result screen, portrait, letterboxed.
> **Layout:** Opened chest art centred in the upper third, 30% width. Small "You Got:" label. Reward grid 3 cols x 2 rows, square tiles about 15% of screen width, 8px gap, centred. No button (tap anywhere to continue, est.).
> **Palette:** `#0D2F4C` bg, `#09233A` vignette edges, `#1B4F78` diamond tile highlight (est.), `#F2C230` gold chest (est.), `#5BB8E8` chest accent and label (est.), `#FFFFFF` counts.
> **Type:** Label 14px cyan; counts ("x1", "+120") bold white with dark stroke, bottom-centre of each tile.
> **Components:** Square tiles, radius 6px, 2px light border; rarer items get an orange border; count sits inside the tile.
> **Why it works:** Dark, low-saturation backdrop so loot pops; the reveal is one by one, then a calm summary.
> **Rebuild:** Roblox: Frame + UIGridLayout, tiles UIAspectRatioConstraint 1; TweenService scale 0 to 1 with Enum.EasingStyle.Back, stagger 0.08s per tile; chest shake = Rotation tween ±6 degrees x3 before burst. CSS: `display:grid; grid-template-columns:repeat(3,64px); gap:8px`.

*(Screenshot `mobile-game-ui-references-03-clash-royale-daily-deals.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/clash-royale/clash-royale-daily-deals-500x281.png -->
Source: [Clash Royale – Interface In Game](https://interfaceingame.com/games/clash-royale/)
- A shop of daily deals with a refresh timer. Each deal shows a coin price under the card (no separate buy button), and a bought deal stays in place as "Collected!".

> [!example]- Spec: Clash Royale daily deals
> **What:** Shop tab, portrait, letterboxed.
> **Layout:** Resource bar on top. Pass Royale offer banner 30% height: big price left, reward art right. Pink ribbon header "Daily Deals" with an "i" button, then a one-line refresh timer. 3 deal cards in a row on a wooden shelf, each 30% width, about 3:5: name, rarity word, card art with "x6", upgrade progress bar, coin price. Bottom tab bar with Shop active.
> **Palette:** `#3E7FA9` bg, `#1D476B` panel, `#F70051` ribbon header, `#B9D4EA` deal card (est.), `#8A5A3C` wood shelf (est.), `#F5C542` pass banner gold (est.), `#4CC23A` collected check, `#FFFFFF` text.
> **Type:** Ribbon title about 22px white with stroke; rarity coloured ("Rare" orange, "Common" blue), 12px.
> **Components:** Ribbon banner with folded ends; light-blue card with inset art frame; blue progress bar with an up-arrow; coin icon after price.
> **Why it works:** Refresh timer brings players back daily; the owned state stays in the row so the layout never jumps; upgrade progress beside the price shows why to buy.
> **Rebuild:** Roblox: UIListLayout horizontal, Padding UDim.new(0.02,0); card Frame UICorner 0.06, UIStroke 2px `#2B4C6B`; ribbon as ImageLabel with ScaleType Slice; timer from a server-provided reset time, updated each second on the client.

*(Screenshot `mobile-game-ui-references-04-clash-royale-battle-deck.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/clash-royale/clash-royale-battle-deck-500x281.png -->
Source: [Clash Royale – Interface In Game](https://interfaceingame.com/games/clash-royale/)
- A card collection screen: the equipped deck on top, the collection grid below, and level/upgrade bars on the cards.

> [!example]- Spec: Clash Royale battle deck
> **What:** Cards tab, portrait, letterboxed.
> **Layout:** Tabs "Battle Deck" / "Personalize" on top. Deck selector 1/2/3. Deck grid 4 x 2 on a wood panel, cards 22% width, 3:4. Tapping a card opens an inline popover on it ("Upgrade 50" green, "Remove" red). "Average Elixir cost" bar. Then "Card Collection, Found 12/101" header with a purple "By Level" sort button and a 4-column collection grid with red "New!" tags.
> **Palette:** `#584139` wood panel, `#8D624F` wood light, `#3F6382` bg, `#2A3848` header strip, `#9B4DDB` elixir purple (est.), `#4CC23A` upgrade green, `#E23B3B` remove red (est.), `#F5C542` selected deck tab (est.).
> **Type:** Rounded heavy display; "Level N" 12px white on card foot; counts on bar 10–12px.
> **Components:** Cost drop badge top-left of each card; progress bar under each card (green = can upgrade, blue = not yet); rarity by card frame colour (orange, purple).
> **Why it works:** Clear split of equipped vs owned; actions open on the card instead of a modal; bars show upgrade readiness at a glance.
> **Rebuild:** Roblox pet inventory: equipped Frame on top + ScrollingFrame below, both UIGridLayout 4 cols; popover Frame with higher ZIndex positioned over the tapped tile; progress = child Frame Size UDim2.fromScale(p,1).

*(Screenshot `mobile-game-ui-references-05-clash-royale-level-up.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/clash-royale/clash-royale-level-up-500x281.png -->
Source: [Clash Royale – Interface In Game](https://interfaceingame.com/games/clash-royale/)
- A celebratory level-up screen with large numbers. Reuse it for rebirth or level milestones.

> [!example]- Spec: Clash Royale level up
> **What:** Full-screen level-up modal, portrait, letterboxed.
> **Layout:** "LEVEL UP" title at 18% down; 12-point star badge with the level number below it, 12% width, with a soft radial glow. Two stat panels side by side, 45% width each, at 55–75% down: gold title, rows of icon + label + value + small delta ("+168"). Small Close button bottom centre, 20% width.
> **Palette:** `#1B5B93` centre glow, `#092C4A` edges, `#0E4471` tiles, `#F5C542` panel titles (est.), `#7FD3FF` deltas (est.), `#2A8BE0` Close button (est.), `#FFFFFF` values.
> **Type:** Title about 40px white with dark stroke; values 22px bold; deltas 12px cyan.
> **Components:** Panels nearly transparent with 2px light-blue border, radius 4px; star badge; single exit button.
> **Why it works:** Old value is big, the gain is small and coloured, so the improvement is concrete; nothing else competes.
> **Rebuild:** Roblox rebirth screen: glow ImageLabel behind badge, badge Rotation tween slow loop; stat rows UIListLayout; delta numbers count up with a NumberValue tween. CSS: `text-shadow:0 3px 0 #0A2540`.

## Brawl Stars (Supercell)

*(Screenshot `mobile-game-ui-references-06-brawl-stars-lobby.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/brawl-stars/brawl-stars-lobby-500x281.png -->
Source: [Brawl Stars – Interface In Game](https://interfaceingame.com/games/brawl-stars/)
- A landscape lobby: the character in the centre, the Play button bottom-right, the mode picker next to it and events on the left. (This capture is the French UI, in a team of two.)

> [!example]- Spec: Brawl Stars lobby
> **What:** Supercell mobile game lobby, landscape 16:9.
> **Layout:** Top-left profile block (avatar, trophies) 30% width; top-centre 3 currency pills; top-right chat and menu squares. Left rail of 4 buttons (Shop, Brawlers, Social, News) 9% width with number badges. Centre: brawlers on a patterned bg. Bottom-left two box buttons with progress (3/10, 5/100). Bottom-centre event card (mode + map + "new event in" timer). Bottom-right Play 22% width x 18% height, with a red team button above.
> **Palette:** `#FBA35A` bg orange, `#D1713E` bg pattern, `#BD5435` deep orange, `#2B1C2B` dark pills and outlines, `#504F61` grey panels, `#FFD33D` Play yellow (est.), `#E8413B` red buttons and badges (est.), `#FFFFFF` text.
> **Type:** Lilita One style heavy caps, white with 2–3px black stroke; Play label about 36px black on yellow.
> **Components:** Slightly skewed parallelogram buttons, thick black outline, flat fill with a lighter top band; event card dark with a purple gem icon.
> **Why it works:** Left rail = navigation, bottom = actions, bottom-right = Play under the right thumb; badges on every rail button.
> **Rebuild:** Roblox: left rail UIListLayout vertical, Padding UDim.new(0.015,0); Play ImageButton AnchorPoint (1,1), Position (0.98,0.97), UIStroke 4px black, UIGradient; skew is not possible on Frames, so use a 9-slice image. CSS: `transform:skewX(-8deg)`.

*(Screenshot `mobile-game-ui-references-07-brawl-stars-shop.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/brawl-stars/brawl-stars-shop-500x281.png -->
Source: [Brawl Stars – Interface In Game](https://interfaceingame.com/games/brawl-stars/)
- Scrolling shop sections (daily deals, offers, currency) with tilted, high-energy cards.

> [!example]- Spec: Brawl Stars shop
> **What:** Shop, landscape 16:9.
> **Layout:** Top bar 10%: back square left, "SHOP" title, 3 currency pills, home square right. Horizontal scroll of tall offer cards, each 20% width x 75% height, with a dark tab above showing a timer ("3d 23h") and a "NEW" flag. Daily deals pack smaller cards in 2 rows. Section tabs as bottom text bar (Offers active in yellow).
> **Palette:** `#0361E4` bg blue, `#0342A5` bg dark, `#021532` top and bottom bars, `#F7BB4B` pack card, `#6B2A8F` purple card, `#16327F` special offer card, `#3DDC4A` quantity pills (est.), `#E8413B` value badge (est.).
> **Type:** Heavy caps white with black stroke; prices 22px; old price crossed out in red.
> **Components:** Cards with 3px black outline and inner gradient; huge reward icons with green quantity pills; red starburst "4x value"; yellow CONNECT button.
> **Why it works:** Price anchoring (170 to 89 gems), value multipliers and timers on every offer; rewards are the biggest thing on each card.
> **Rebuild:** Roblox: ScrollingFrame ScrollingDirection X, AutomaticCanvasSize X, UIListLayout horizontal; card UIAspectRatioConstraint 0.55; badge ImageLabel Rotation -12. CSS: `display:flex; overflow-x:auto; scroll-snap-type:x mandatory`.

*(Screenshot `mobile-game-ui-references-08-brawl-stars-brawl-pass.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/brawl-stars/brawl-stars-brawl-pass-500x281.png -->
Source: [Brawl Stars – Interface In Game](https://interfaceingame.com/games/brawl-stars/)
- A horizontal pass track with free and premium lanes. The locked premium rewards are shown on purpose.

> [!example]- Spec: Brawl Stars Brawl Pass
> **What:** Season pass, landscape 16:9.
> **Layout:** Top-left season art banner 40% width; Rewards / Quests tabs; progress bar (5/75) with tier circle; "season ends in" timer. Left column 18%: gold Brawl Pass ticket + Activate button above, white Free ticket below. Track scrolls horizontally: premium tiles on top (padlock corner), a rail in the middle with numbered tier circles and a gem "30" skip pill, free tiles below.
> **Palette:** `#3D0FA9` bg, `#670FDA` premium lane, `#A70CF2` highlight, `#1E1056` dark, `#F5B400` rail and ticket gold (est.), `#61B4DB` reward tile blue, `#FFFFFF` text.
> **Type:** Heavy caps white with black stroke; tier numbers in dark circles 18px.
> **Components:** Square reward tiles with 3px outline, padlock badge; tier circles; gold pill for buying a tier.
> **Why it works:** Locked premium rewards sit right above the free ones, so the upsell is constant but honest; skip-tier price sits on the rail.
> **Rebuild:** Roblox: ScrollingFrame X; one Frame per tier holding premium tile, rail node and free tile (UIListLayout vertical inside, horizontal outside); padlock ImageLabel overlay toggled by ownership.

*(Screenshot `mobile-game-ui-references-09-brawl-stars-collect-the-rewards.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/brawl-stars/brawl-stars-collect-the-rewards-500x281.png -->
Source: [Brawl Stars – Interface In Game](https://interfaceingame.com/games/brawl-stars/)
- A reward-claim prompt in the lobby: a tooltip and a pointing hand lead to the Brawl Pass button. Compare it with the Roblox daily reward designs.

> [!example]- Spec: Brawl Stars collect-rewards prompt
> **What:** Lobby with a tutorial tooltip, landscape 16:9.
> **Layout:** Same lobby frame: left rail (Shop, Brawlers, News), right rail (Friends, Club, Chat), bottom-left Brawl Pass widget with progress 5/75 and a red "2" badge, bottom-centre event card, bottom-right PLAY. White tooltip box (30% width) next to the pass widget; a cartoon hand points down at it.
> **Palette:** `#018BFB` bg, `#05B4FD` bg light, `#4DEDFC` highlight, `#17293E` dark pills, `#FFD33D` Play and pass yellow (est.), `#E8413B` badge red (est.), `#FFFFFF` tooltip.
> **Type:** Tooltip 16px bold dark text with "COLLECT" in caps; rail labels 12px white with stroke.
> **Components:** Speech-bubble tooltip, radius 6px, 2px black outline; animated hand pointer; red number badge.
> **Why it works:** The claim prompt points at the exact button in context instead of opening a blocking modal.
> **Rebuild:** Roblox: tooltip Frame white, UICorner 0.1, UIStroke 2px black, small rotated Frame as tail; hand ImageLabel with a 0.6s up-down Position tween loop; stop it after the first tap.

## Genshin Impact (mobile)

*(Screenshot `mobile-game-ui-references-10-genshin-impact-mobile-shop.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/genshin-impact-mobile/genshin-impact-mobile-shop-500x281.png -->
Source: [Genshin Impact Mobile – Interface In Game](https://interfaceingame.com/games/genshin-impact-mobile/)
- An elegant, low-noise F2P shop. It shows that gacha UI can look premium instead of loud.

> [!example]- Spec: Genshin Impact shop
> **What:** HoYoverse gacha game shop (monthly pass offer), landscape 16:9.
> **Layout:** Left sidebar 20% width, dark slate, "Shop" title and 4 tabs (active tab = cream pill with gold edge). Close circle top-right. Main panel 70% width, split by a curve: left half navy illustration with a card and a big price bottom-left; right half cream with title, "Instantly get 300" and "Daily gift 90" value pills, one line of description, dark Purchase pill bottom-right.
> **Palette:** `#F8F4EB` cream panel, `#E8E2D9` cream alt, `#3C4253` sidebar slate, `#2F303D` dark, `#4A536B` navy art, `#A6A7B5` muted pills, `#D3BC8E` gold trim (est.), `#495366` Purchase button (est.).
> **Type:** Humanist serif-like (HYWenHei), title 26px dark slate, price 44px white; no outlines anywhere.
> **Components:** Fully rounded pills, 1px gold hairlines, small diamond ornaments, lots of whitespace.
> **Why it works:** Restraint: low saturation, no strokes, one offer per page with exact value listed reads as premium.
> **Rebuild:** Roblox: pills UICorner UDim.new(1,0), UIStroke 1px `#D3BC8E` Transparency 0.3, a serif FontFace (Merriweather, est.); blur world behind with a BlurEffect Size 12. CSS: `border-radius:999px; backdrop-filter:blur(8px)`.

*(Screenshot `mobile-game-ui-references-11-genshin-impact-mobile-wish.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/genshin-impact-mobile/genshin-impact-mobile-wish-500x281.png -->
Source: [Genshin Impact Mobile – Interface In Game](https://interfaceingame.com/games/genshin-impact-mobile/)
- The "Wish feature unlocked" moment: the scene dims, a glowing star icon and a short flavour text introduce the gacha feature. (The banner and pull buttons are not in this capture.)

> [!example]- Spec: Genshin Impact Wish unlock
> **What:** Feature-unlock overlay over a 3D cutscene, landscape 16:9.
> **Layout:** Full-screen scene dimmed. Centred: diamond-shaped icon with a 4-point star, 12% height, sitting on a thin horizontal rule that spans 50% width; "Wish" title under it; 3-line description, 55% width, centred. Small chevron at the bottom to continue; UID bottom-right.
> **Palette:** `#1C1C21` dimmed bg, `#2E3234` bg mid, `#23292F` shadow, `#3D4F57` cool tint, `#7FE3FF` cyan glow and description (est.), `#FFFFFF` title.
> **Type:** Title 28px white; description 16px cyan, centred, line-height 1.3.
> **Components:** Glowing rotated-square icon, hairline rule with fade-out ends, no panel behind text.
> **Why it works:** A new feature gets a ceremony and one sentence of meaning before the player ever sees its menu.
> **Rebuild:** Roblox: full-screen Frame black, BackgroundTransparency 0.45; icon Frame Rotation 45 with UIStroke glow; text fades in with TweenService 0.4s; use for "Rebirth unlocked" or "Pets unlocked".

*(Screenshot `mobile-game-ui-references-12-genshin-impact-adventure-rank-rewards.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/genshin-impact-mobile/genshin-impact-mobile-adventure-rank-rewards-500x281.png -->
Source: [Genshin Impact Mobile – Interface In Game](https://interfaceingame.com/games/genshin-impact-mobile/)
- A rank-milestone reward list. Claimed, claimable and locked states all appear side by side.

> [!example]- Spec: Genshin Impact Adventure Rank rewards
> **What:** Milestone rewards panel, landscape 16:9.
> **Layout:** Right half is a dark translucent panel over the live world (left half stays visible). Title top; rank stepper of 5 circles joined by a line: past ranks with green checks, current rank large and filled with a red dot, future rank faded. "Rewards" label, 4 square tiles (12% width) with icon on a rarity-coloured bg and a cream count strip. Cream "Claim Rewards" pill bottom centre, 30% width. Close circle top-right.
> **Palette:** `#292F3A` panel (translucent), `#3D3E44` panel light, `#CDC7B2` tile count strip, `#C9853A` 5-star tile (est.), `#3E7F6E` 3-star tile (est.), `#2D4A8A` current rank circle (est.), `#F2EEE2` Claim button (est.).
> **Type:** Title 22px warm cream; rank numbers 28px (current 40px); counts 14px dark.
> **Components:** Stepper nodes with state colours; tiles radius 4px; pill button with a small gift icon.
> **Why it works:** All three states are visible at once, and rewards are previewed before the claim tap.
> **Rebuild:** Roblox: stepper UIListLayout horizontal with a connector Frame behind; a state enum (Claimed, Claimable, Locked) sets colour, check icon and Transparency; tiles UIAspectRatioConstraint 0.85.

## Studio work: Playrix (ArtStation)

*(Screenshot `mobile-game-ui-references-13-playrix-game-ui-1.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdna.artstation.com/p/assets/images/images/075/687/838/large/playrix-games-1.jpg?1715181750 -->
Source: [Game UI – Playrix Games (ArtStation)](https://www.artstation.com/artwork/Ooqw5w)

> [!example]- Spec: Playrix Lightning Duel popup
> **What:** Playrix casual game PvP event popup, landscape, shown in a phone mockup.
> **Layout:** Modal 65% width x 80% height over the dimmed map. Tab-shaped title "Lightning Duel" on the top edge; round "?" and "x" buttons on the top corners. One-line goal text. Versus row: player avatar (gold frame + crown) left, opponent right, a blue-vs-red tug bar between with scores and a lightning icon; timer chip "59:59" under it. Two character arts, a prize shield in the middle. Green "Let's go!" pill (35% width) overlapping the bottom edge.
> **Palette:** `#2A6BDA` frame blue (est.), `#6A3FB5` inner purple gradient (est.), `#2E8BFF` player blue, `#E8323C` opponent red (est.), `#F5C542` gold frames and prize, `#4CC23A` CTA green, `#FFFFFF` text.
> **Type:** Rounded heavy sans (Fredoka-like, est.), title 28px white with dark-blue stroke; CTA 24px white with dark-green stroke.
> **Components:** Modal radius about 24px with a 6px lighter rim and inner shadow; 40px circle corner buttons; CTA with a 4px dark-green bottom edge.
> **Why it works:** "You vs opponent" framing, one goal sentence, a timer and a visible prize, then one button.
> **Rebuild:** Roblox: modal Frame UICorner 0.08, UIStroke 6px `#7FC4FF`, UIGradient purple to pink; CTA AnchorPoint (0.5,0.5) placed on the bottom edge; Lighting BlurEffect Size 12 while open.

*(Screenshot `mobile-game-ui-references-14-playrix-game-ui-2.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdnb.artstation.com/p/assets/images/images/032/572/143/large/playrix-games-2.jpg?1606837753 -->
Source: [Game UI – Playrix Games (ArtStation)](https://www.artstation.com/artwork/VgoNYP)

> [!example]- Spec: Playrix World Cup leaderboard
> **What:** Event leaderboard popup, landscape 2:1.
> **Layout:** Centre panel 38% width, nearly full height, terracotta frame with gold scroll ornaments on the top corners; "i" and "x" circle buttons. Title "World Cup!", timer chip, subtitle. Rows (12% of panel height each): rank badge (gold, silver, bronze star for top 3, number after), name, trophy score pill, prize (gems or boosters). Player row "You" in cyan. Cyan "Level 837" pill overlaps the bottom edge. Trophy art left, mascot right, red curtains behind.
> **Palette:** `#BD6843` bg warm, `#AA263A` curtains, `#A65240` panel frame, `#FBE1A6` cream rows, `#F5B731` gold ornament (est.), `#2EC4D6` player row and CTA (est.), `#8E3FD6` gem prize (est.), `#7A3B2E` row text brown (est.).
> **Type:** Rounded bold; names 18px brown; title gold with brown stroke.
> **Components:** Row pills radius 12px; score pills; star rank badges; overlapping CTA.
> **Why it works:** Your own row is the only cyan thing; top prizes are visible to motivate; the CTA sends you straight to the next level.
> **Rebuild:** Roblox: ScrollingFrame + UIListLayout Padding UDim.new(0,6); row UICorner 0.25; own row BackgroundColor3 `#2EC4D6`; scroll to own row on open. CSS: `.row.me{background:#2EC4D6;color:#fff}`.

*(Screenshot `mobile-game-ui-references-15-playrix-game-ui-3.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdna.artstation.com/p/assets/images/images/075/674/300/large/playrix-games-1.jpg?1715155866 -->
Source: [Game ui – Playrix Games (ArtStation)](https://www.artstation.com/artwork/Ya5AgX)
- Official UI art from the studio behind the Homescapes and Gardenscapes style. Polished casual work: soft gradients, glossy buttons, warm palette.

> [!example]- Spec: Gardenscapes season sheet
> **What:** Multi-screen sheet (portrait board): title screen, "Fuzzy Season" pass popup, "Fuzzy Sale" popup, "Season's End" offer.
> **Layout:** Title screen: logo top-centre, orange "Play" pill (30% width) and blue "Save Progress" pill under it, centred. Popups share one frame: an orange shingled roof as header with the title, purple body, cream pillars at the sides. Pass: progress 4/10, Golden Ticket "Activate" box, Premium lane (padlocks) over Free lane (green check, green "Claim" tab), numbered diamond nodes between, timer "10d 23h" chip at the bottom. Sale: two cream cards with "40% sale" stickers and crossed-out prices. Season's End: 2x2 rewards + "$4.99" green button.
> **Palette:** `#F28A2E` roof orange (est.), `#7B4FC8` purple body (est.), `#A05D7A` mauve shade, `#74D8B1` mint, `#4E9778` leaf green, `#FFB423` Play orange (est.), `#2F6FE0` Save Progress blue (est.), `#DEE0AE` cream.
> **Type:** Rounded heavy display (Fredoka One-like, est.); roof titles cream with orange-brown stroke.
> **Components:** Glossy pill buttons (top highlight, darker bottom edge), roof header, rounded tiles with check and padlock overlays.
> **Why it works:** The frame shape (a garden house) ties every popup to the game world; free vs premium is spelled out.
> **Rebuild:** Roblox: roof ImageLabel 9-slice above the body Frame; Play button UICorner UDim.new(0.5,0), UIGradient `#FFD24A` to `#FF9A1F`, UIStroke 3px `#B5560F`; pass layout as in the Brawl Pass spec.

*(Screenshot `mobile-game-ui-references-16-2d-game-art-gui-dump-rafa-urba-ski.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdnb.artstation.com/p/assets/images/images/037/974/129/large/rafal-urbanski-rafal-urbanski-guib.jpg?1621841921 -->
Source: [2D Game Art – GUI / Icons – Rafał Urbański (ArtStation)](https://www.artstation.com/artwork/PorK98)
- From a GUI and icon dump; good for studying how bevels and highlights are drawn. The saved image is one panel: a dark-fantasy "Choose your abilities" picker.

> [!example]- Spec: Rafał Urbański ability picker
> **What:** Painted fantasy GUI panel, 4:3 (casual RPG / hidden-object style).
> **Layout:** Panel 85% width with gilded branch-like corner ornaments; teal title plaque centred on the top edge, 55% width. Dark textured body. 4 circular ability slots on a thin ring (top, left, right, bottom), 13% width each; the selected top slot glows blue with a green "+" badge. Thin left and right chevrons for paging.
> **Palette:** `#314146` bg teal-grey, `#3E3430` panel brown, `#483932` panel light, `#2A393F` vignette, `#5A7F70` plaque teal, `#C8A060` gilded trim (est.), `#3FA9F5` active glow (est.), `#E9DDB0` title text (est.).
> **Type:** Light classic serif (Cinzel-like, est.), title 28px cream, no stroke.
> **Components:** Bronze-rimmed round slots with embossed sepia icons; only the active slot is in colour.
> **Why it works:** Painterly texture fits RPG themes; selection shown by colour vs desaturated siblings.
> **Rebuild:** Roblox: textured ImageLabel ScaleType Slice with SliceCenter; slots ImageButton UICorner UDim.new(1,0), UIStroke 3px `#C8A060`; inactive icons ImageColor3 grey. Unity: Image Type Sliced sprite.

## Concepts (Dribbble / Behance)

*(Screenshot `mobile-game-ui-references-17-slice-ninja-casual-game-ui.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/48563232/file/7d77b6461e3732de0ebe916dcd08fcff.png -->
Source: [Slice Ninja – Fun & Addictive Casual Game UI](https://dribbble.com/shots/27607853-Slice-Ninja-Fun-Addictive-Casual-Game-UI)

> [!example]- Spec: Slice Ninja start screen
> **What:** Hyper-casual game concept, portrait phone mockups on a dark presentation bg.
> **Layout:** Title as two teal ribbons ("SLICE" / "NINJA") in the upper third; round red Play button centred, 25% width; round gear top-left; 2x2 levels icon on the right; ninja on a rock over a flat landscape. Side screens: level view with stone walls and a round red home button.
> **Palette:** `#3A3A3C` presentation bg, `#B5E1D2` sky, `#5F9790` mountains, `#2F6E6A` ribbon teal (est.), `#E8524A` red buttons (est.), `#6CC24A` grass (est.), `#FFFFFF` text.
> **Type:** Angular brush-style display caps (Japanese-inspired), white.
> **Components:** Flat vector, no gradients; circle buttons with a slightly darker ring; ribbon banners.
> **Why it works:** One play button, settings and levels only; flat art is cheap to produce and scales to any size.
> **Rebuild:** Roblox: ImageButton UICorner UDim.new(1,0) + UIAspectRatioConstraint 1. CSS: `border-radius:50%; background:#E8524A; box-shadow:0 4px 0 #B33A33`.

*(Screenshot `mobile-game-ui-references-18-pirate-game-app.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/48640863/file/38b7dcc4f85439843cfc79986b9e58fe.png -->
Source: [Pirate game app](https://dribbble.com/shots/27628209-Pirate-game-app)

> [!example]- Spec: Pirate board-game event
> **What:** Dice-roll board event (Monopoly GO style), landscape 16:9.
> **Layout:** Top-left wood plaque "Token balance 1250". Top-centre tier progress with 5 slots ("Tier 2/5 – Map Progress"). Top-right metal X. Board path of stone and wood tiles snaking across the beach, with special tiles (spin wheel, dice, gumball machine, chest). "YOU HERE" tag over the pirate, "FINAL PRIZE!" over the chest. Bottom-right gold ROLL button with a dice icon, 20% width; under it "Cost: 10 tokens, Rolls remaining: 3".
> **Palette:** `#F3DCAD` sand, `#EABF84` warm sand, `#B98261` wood, `#5D3831` dark wood frames, `#8AA494` stone and sea, `#F2B632` ROLL gold (est.), `#3A2A20` label bg (est.).
> **Type:** Heavy rounded slab (est.), dark brown on gold; small labels 12px white on dark chips.
> **Components:** Wood plaques with metal corners; segmented progress bar; tag chips with pointers.
> **Why it works:** Cost per roll, rolls left and the final prize are always visible.
> **Rebuild:** Roblox: ROLL ImageButton UICorner 0.15, UIStroke 4px `#5D3831`, UIGradient gold; path tiles as Frames placed by a points table, token hop tweened tile to tile. Dice and loot mechanics need care: see [[Dark Patterns and Ethical Monetization]].

*(Screenshot `mobile-game-ui-references-19-casual-game-coins.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/11925201/file/original-4555a16b09ed8fb477549e944a588ec3.png -->
Source: [Casual game coins](https://dribbble.com/shots/23244769-Casual-game-coins)
- Currency icon studies. Coins need to read clearly at 24px in a top bar.

> [!example]- Spec: Casual coin icon set
> **What:** Currency icon sheet, square 1:1.
> **Layout:** One hero pile centred in the upper half; below, 4 tier icons in a row growing in size: single coin, small stack, taller stack, pile.
> **Palette:** `#1C2736` bg (93%), `#F4C022` coin face, `#B76313` coin edge and shadow, `#FFE27A` highlight (est.), `#E89A1C` mid tone (est.).
> **Type:** None.
> **Components:** Coins with an embossed star, two-tone rim, bright top-left highlight, warm darker bottom edge, no outline.
> **Why it works:** The silhouette grows with value, so shop pack sizes read at a glance.
> **Rebuild:** Export at 128, 64, 32 and 24px and check the 24px one in the top bar; Roblox ImageLabel ScaleType Fit; use the 4 tiers for the 4 cheapest shop packs.

*(Screenshot `mobile-game-ui-references-20-game-ui-shop-bundles-and-gems.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/41514829/file/original-2cf244a1fe8c6bb7ddfdf078dc83836e.png -->
Source: [Game UI Shop Bundles & Gems](https://dribbble.com/shots/25745630-Game-UI-Shop-Bundles-Gems)
- A gem shop with bundle sizes that grow visually from small to large, plus "best value" style tags ("x3 value").

> [!example]- Spec: Bundles and gems shop
> **What:** Idle-game shop concept, portrait phone on a 4:3 board with 6 reward icon tiles around it.
> **Layout:** Top: cash balance and income per second; red close circle top-right. "BUNDLES" section header. Vertical list of bundle cards (95% width, 20% height): title strip, ribbon ("One time offer!"), art left, contents list right in a dark inset, green price button under it, pink "x3 VALUE" corner tag. Bottom tab bar, 6 tabs (Special, Bundles active in pink, Items, Chests, Missions, Free).
> **Palette:** `#240BCA` bg deep, `#5D43CF` bg mid, `#766BE4` bg light, `#1A30A1` card dark, `#4564C5` card, `#3DD13D` price button (est.), `#E8287A` value tag and active tab (est.), `#5FE0FF` gems (est.).
> **Type:** Bold caps sans, card titles 16px white; contents 12px with yellow numbers.
> **Components:** Cards radius 12px with a 2px light-blue border; icon tiles radius 16px, translucent purple.
> **Why it works:** The contents list makes value explicit; multiplier tags; a clear price ladder top to bottom.
> **Rebuild:** Roblox: ScrollingFrame + UIListLayout Padding UDim.new(0.02,0); card UICorner 0.05, UIStroke 2px `#7FA2FF`; tab bar UIListLayout horizontal, each tab Size UDim2.fromScale(1/6,1).

*(Screenshot `mobile-game-ui-references-21-mobile-game-coin-shop.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/47035420/file/cbe33e1412076450a0ecf3c09782761b.jpg -->
Source: [Mobile Game Coin Shop UI – Currency Store Screen](https://dribbble.com/shots/27175607-Mobile-Game-Coin-Shop-UI-Currency-Store-Screen)

> [!example]- Spec: Leather coin shop
> **What:** Currency store screen, about 1:1 board: the full panel on the left, the rows and badges on their own on the right.
> **Layout:** Brown leather panel with a stitched dashed border and arched top; title "Shop" in gold. 6 rows stacked: cream pill (90% width), coin icon (grows each row), amount on a muted inset, green price button on the right (25% width). Red "50%" starburst on row 4 and orange "Best" starburst on row 6, overhanging the left edge. Green Close pill at the bottom.
> **Palette:** `#7F3A39` leather, `#F6D39C` row cream, `#CF9269` amount inset, `#192353` bg navy, `#2DBE3C` price button (est.), `#E8343B` 50% badge (est.), `#F08A1C` Best badge (est.), `#F5C542` title gold (est.).
> **Type:** Rounded heavy, white with dark stroke on buttons and amounts; title gold with brown stroke.
> **Components:** Rows radius 14px with a 3px darker bottom edge; starburst stickers.
> **Why it works:** A clean value ladder; stickers on the edge catch the eye without breaking the row grid.
> **Rebuild:** Roblox: UIListLayout vertical, Padding UDim.new(0,10); row UICorner 0.3; badge ImageLabel AnchorPoint (0.5,0.5) on the row's left edge, Rotation -10. CSS: `.row{display:grid; grid-template-columns:48px 1fr 96px; border-radius:14px}`.

*(Screenshot `mobile-game-ui-references-22-wood-nuts-bolts-mobile-game.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/16669754/file/original-8cfe580f0c614f3ba6b660c687413d6f.png -->
Source: [Wood Nuts & Bolts Mobile Game](https://dribbble.com/shots/24890331-Wood-Nuts-Bolts-Mobile-Game)
- A material-themed UI (wood) carried across every panel. Shows how a theme can drive the whole kit.

> [!example]- Spec: Wood Nuts and Bolts VIP shop
> **What:** Puzzle game shop, two portrait screens (list + detail modal) on a dark board.
> **Layout:** Top: 3 currency pills with gold "+". Wooden "SHOP" plaque; green "x20 CLAIM" free strip. Stacked pass cards: orange 30-Day VIP Pass, purple 7-Day VIP Pass; each has title, "Not purchased" tag, ticket art left, 3 benefit pills right (No forced ads, Daily reward, +30% play time), bonus box and green price button. Bottom nav of 3 wooden tabs with a red "!" badge, then an ad slot marked 144px high. Detail modal: green ribbon title, orange sunburst body, benefits, Total Prize, green buy button.
> **Palette:** `#A86835` wood, `#784134` dark wood, `#0C0F17` board bg, `#F07A1A` orange pass (est.), `#9B3FD0` purple pass (est.), `#49203E` benefit pills, `#3BB54A` CTA green (est.), `#F3E2B8` cream tabs (est.).
> **Type:** Rounded heavy; card titles 18px white with dark stroke; benefit text 13px.
> **Components:** Wood-grain frames, 2px dark outlines, ribbon header, sunburst bg.
> **Why it works:** One material theme on every surface; benefits are a short list; the ad area is reserved so it never covers buttons.
> **Rebuild:** Roblox: wood texture ImageLabel 9-slice; benefits UIListLayout; reserve a bottom Frame with a fixed offset height for any banner; sunburst ImageLabel with a slow Rotation loop.

*(Screenshot `mobile-game-ui-references-23-brawl-stars-ui-ux-2024.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mir-s3-cdn-cf.behance.net/projects/max_808_webp/1cc2b6214472531.Y3JvcCwxODI1LDE0MjcsNDgzLDIyNQ.jpg -->
Source: [Brawl Stars UI/UX 2024 (Behance)](https://www.behance.net/gallery/214472531/Brawl-Stars-UIUX-2024)

> [!example]- Spec: Brawl Stars UI/UX 2024 cover
> **What:** Behance case-study cover (logo only; open the page for the screens), about 5:4.
> **Layout:** Stacked logo lines centred ("BRAWL" / "STARS" / "UI/UX" / "2024"), filling 70% width, over a stormy blue scene with lightning and glowing-eyed enemies at the bottom.
> **Palette:** `#F11818` logo red, `#FCE8B8` cream-white letters, `#FFB627` "UI/UX" yellow (est.), `#175A99` blue bg, `#101741` navy, `#95CAE2` lightning, `#000000` outline.
> **Type:** Brawl-style heavy display (Lilita One is the closest free font), black 6–8px outline plus a thin white outer stroke, each line slightly rotated.
> **Components:** Double-stroke lettering; drop shadow offset down.
> **Why it works:** The double stroke keeps type readable on any busy art.
> **Rebuild:** Roblox: TextLabel FontFace LuckiestGuy + UIStroke 4px black; duplicate label behind with a thicker white UIStroke for the outer stroke. CSS: `-webkit-text-stroke:6px #000; paint-order:stroke fill`.

*(Screenshot `mobile-game-ui-references-24-miracle-farm.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mir-s3-cdn-cf.behance.net/projects/max_808_webp/b15e2d236072113.Y3JvcCwxMDA3LDc4OCwxOTcsMA.png -->
Source: [Miracle Farm (Behance)](https://www.behance.net/gallery/236072113/Miracle-Farm)

> [!example]- Spec: Miracle Farm cover
> **What:** Behance case-study cover, about 5:4 (screens are on the page).
> **Layout:** Two wooden sign boards ("MIRACLE" / "FARM") with metal brackets, centred in the upper half, over a night pine forest; small glowing ghost creatures across the ground.
> **Palette:** `#2B2F3A` night sky, `#315263` pine teal, `#5A7283` snowy ground, `#273E46` deep shadow, `#6B4A3E` sign wood (est.), `#7FE8FF` ghost glow (est.), `#FFFFFF` lettering.
> **Type:** Hand-drawn distressed caps, white with snow drips.
> **Components:** Comic-style dark 3px ink outlines; one glowing accent colour on a muted scene.
> **Why it works:** A muted palette with a single glow colour gives a cozy-spooky mood and makes interactables obvious.
> **Rebuild:** Roblox: sign as ImageLabel; glow with a soft PNG behind each creature; UIStroke `#1D262D` 3px on text for an ink look.

*(Screenshot `mobile-game-ui-references-25-bunbun-dungeon.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mir-s3-cdn-cf.behance.net/projects/max_808_webp/5b1019253153815.Y3JvcCwxMTAyLDg2MiwxNTAsMA.png -->
Source: [BunBun Dungeon (Behance)](https://www.behance.net/gallery/253153815/BunBun-Dungeon)

> [!example]- Spec: BunBun Dungeon cover
> **What:** Behance case-study cover, about 5:4.
> **Layout:** Logo centred at 35% down ("Bun-Bun" white, "dungeon" magenta); cute bunny hero and friends on a round grassy hill; blurred jelly creatures in the foreground corners.
> **Palette:** `#15B4C3` sky, `#8BEFE8` light aqua, `#4CEDCA` mint, `#D6F4EF` clouds, `#091F44` outlines navy, `#903CAD` purple, `#E24BD8` logo magenta (est.).
> **Type:** Chunky bubbly rounded display with a thick navy outline, sparkle accents.
> **Components:** Navy (not black) outlines, halftone dot texture, glossy highlights.
> **Why it works:** Navy outlines keep the cartoon look soft and friendly while still reading on bright bgs.
> **Rebuild:** Roblox: UIStroke Color `#091F44`, Thickness 3; FontFace FredokaOne. CSS: `-webkit-text-stroke:4px #091F44`.

*(Screenshot `mobile-game-ui-references-26-sakumon-game-ui-ux.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mir-s3-cdn-cf.behance.net/projects/max_808_webp/a0ce33254897781.Y3JvcCw4MDgsNjMyLDAsMA.png -->
Source: [Sakumon: Game UI/UX #1 (Behance)](https://www.behance.net/gallery/254897781/Sakumon-Game-UIUX-1)
- Behance case studies show whole screen sets (lobby, shop, results), so you can see one style held across a whole game.

> [!example]- Spec: Sakumon cover
> **What:** Behance case-study cover (part No. 1), about 5:4, monster-collecting game.
> **Layout:** Logo "SAKU / MON" centred top, "UI/UX DESIGN" under it at 55% down, 80% width; 3 soft 3D creatures in shallow water along the bottom.
> **Palette:** `#24B6EB` primary blue, `#EFFFFD` white, `#73E3ED` aqua, `#C0F4E6` mint, `#589CC1` deep blue, `#B5764F` creature brown.
> **Type:** Rounded heavy display (Baloo or Fredoka-like), white fill with a 6px blue outline (no black anywhere).
> **Components:** Monochrome-blue outlines, soft clouds, bubble highlights.
> **Why it works:** A single-hue outline system feels gentle and kid-friendly; good fit for pet simulators.
> **Rebuild:** Roblox: TextLabel FredokaOne, TextColor3 white, UIStroke 4px `#24B6EB`; panels UIStroke same blue.

## Editable kits (Figma Community)
Figma thumbnails are saved locally; the kit pages hold the editable files.

*(Screenshot `mobile-game-ui-references-27-brawl-stars-game-ui-kit.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://s3-figma-hubfile-images-production-cdn-cgi.figma.com/cdn-cgi/image/format=auto,quality=auto,width=800,height=480/hub/file/carousel/img/a3d7da38d5293057b949725016e6a308b6a6acec/cd2821ec783d2b182a9c6423e2544f770ee8bb77 -->
Source: [Brawl Stars Game UI Kit (Figma Community)](https://www.figma.com/community/file/1428466274537701442/brawl-stars-game-ui-kit)

> [!example]- Spec: Brawl Stars Figma kit thumbnail
> **What:** Figma Community cover, 16:9; states "55+ editable screens", "300+ components", last updated 2024-10-15.
> **Layout:** Left 55%: key art (brawlers, explosion). Right: blue panel with logo and star badge, two dark stat chips. Bottom: "Mobile Game UI Kit" in white across the full width.
> **Palette:** `#1A6AED` blue panel, `#3374DA` blue alt, `#A51546` logo red, `#E8E7C9` cream, `#1A2638` stat chips, `#F5C542` badge gold (est.).
> **Type:** Heavy rounded display, white with 4px black stroke; stat chips 14px bold.
> **Components:** Dark chips radius 8px with a light 1px border.
> **Why it works:** Ready-made Supercell-style component set; start here before drawing buttons from scratch.
> **Rebuild:** Copy the kit's button and card styles into Roblox as 9-slice PNGs (export at 2x).

*(Screenshot `mobile-game-ui-references-28-raid-rush-mobile-game-ui-kit.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://s3-figma-hubfile-images-production-cdn-cgi.figma.com/cdn-cgi/image/format=auto,quality=auto,width=800,height=480/hub/file/carousel/img/ac525cda4b838ecd833fd4262eafb838e0e3030c -->
Source: [Raid Rush - Mobile Game UI Kit (Figma Community)](https://www.figma.com/community/file/1362136473827003845/raid-rush-mobile-game-ui-kit)

> [!example]- Spec: Raid Rush Figma kit thumbnail
> **What:** Fan-made tower-defense UI kit cover, 16:9, showing a component sheet behind the logo.
> **Layout:** Component sheet across the whole bg: gold packs (green cards), gem packs (orange cards, 3x2), tower cards in grey rarity frames, locked mode rows, reward tiles, buttons. Gold "RAID RUSH" logo with lightning centred; title banner top; "MOBILE GAME UI KIT" bottom.
> **Palette:** `#421052` bg purple, `#271437` dark, `#292D57` navy panels, `#646870` grey cards, `#F0A23A` gem cards (est.), `#7CC04A` gold pack cards (est.), `#2FD3E8` cyan accent (est.).
> **Type:** Heavy condensed caps, white with dark stroke; logo gold bevel.
> **Components:** Price-tier cards in a grid, rarity frames, padlock rows, square icon buttons.
> **Why it works:** Shows a complete kit (packs, cards, locks, rewards) in one consistent colour system.
> **Rebuild:** Use as a checklist of components a shop and collection need before you build them in Roblox.

Other kits (links only):
- [free game ui kit](https://www.figma.com/community/file/1065913909118984412/free-game-ui-kit)
- [Game UI Wireframe Kit](https://www.figma.com/community/file/1387093843913812299/game-ui-wireframe-kit): grey-box layouts to plan screens before styling
- [Mobile game ui-kit](https://www.figma.com/community/file/1441544279070693348/mobile-game-ui-kit)
- [Wood Screw Mobile Game UI Kit](https://www.figma.com/community/file/1667179341493433187/wood-screw-mobile-game-ui-kit-wooden-buttons-frames-puzzle-game-assets)
- [Genshin-style mobile game UI kit](https://www.figma.com/community/file/1704504992738112968/mobile-game-ui-kit-genshin-impact-game-ui-style-game-assets-ui-elements-fantasy-gacha-game)

## Patterns across these references

| Pattern | Seen in | When to use |
|---|---|---|
| Thick dark outline + darker bottom edge (3D bevel) on every button | Clash Royale, Brawl Stars, Playrix, coin shop, Wood Nuts | Any cartoon or simulator UI that sits over busy 3D scenes |
| Biggest, brightest Play/Battle button in the thumb zone | Clash Royale lobby, Brawl Stars lobby, Pirate ROLL, Gardenscapes title | Every lobby or main HUD: one primary action |
| Currency pills at the top with a "+" to the shop | Clash Royale, Brawl Stars, Wood Nuts, Bundles shop | Any game with soft or premium currency |
| Value ladder: growing icons, price per row, "Best" / "50%" / "x3" stickers | Coin shop, Bundles and gems, coin icon set, Raid Rush | Currency and bundle shops |
| Free lane under premium lane, locked rewards visible | Brawl Pass, Gardenscapes Fuzzy Season | Battle pass or season track |
| Claimed / claimable / locked shown side by side | Genshin Adventure Rank, Clash daily deals, Gardenscapes pass | Daily rewards, milestones, quests, playtime gifts |
| Timers on offers and events | Clash daily deals, Brawl shop, Playrix duel and World Cup, Gardenscapes | Rotating shops, limited events (keep them honest) |
| Reveal one by one, then a summary grid | Clash chest reward | Egg, crate and chest openings |
| Themed frame shape or material (house roof, wood, leather) | Gardenscapes, Wood Nuts, coin shop, Pirate | Giving a whole kit identity cheaply |
| Coloured, non-black outlines for a soft look | Sakumon, BunBun Dungeon, Genshin | Pet sims, kids' games, cozy games |
| In-context pointer instead of a blocking modal | Brawl Stars collect rewards, Genshin Wish unlock | Onboarding and "new reward" prompts |

## Worked example
**Rebuild one reference: the Clash Royale chest reward summary (image 02) as the egg-hatch results screen for one of the example Roblox pet simulators**, including the shake → burst → staggered tile pop-in sequence from the spec. Chosen because egg/crate openings are the single most-watched moment in a simulator and this reference gives the cleanest structure: dark calm backdrop, one hero object, a small "You got" label and a grid of rarity-bordered tiles.

**Layout (ScreenGui, `IgnoreGuiInset = true`, full screen):**
- Backdrop `Frame` full screen `#0D2F4C` with a radial vignette `ImageLabel` (`#09233A` edges), plus `BlurEffect` Size 12 on `Lighting` while open.
- Egg/hero `ImageLabel` centred at `Position (0.5, 0.3)`, `Size` 0.3 of screen width, `UIAspectRatioConstraint` 1.
- "YOU GOT:" label at y 0.48, 18px, cyan `#5BB8E8`.
- Reward grid `Frame` at y 0.55, width 0.6 (0.9 on phones), `UIGridLayout` 3 columns, `CellSize` 0.3 x auto, `CellPadding` 8px, each tile `UIAspectRatioConstraint` 1.
- "Tap to continue" 14px at y 0.92, fades in after the last tile.
- Big shared rule: one primary action only (tap anywhere); an "Equip best" button may appear bottom-centre for multi-hatch.

**Tokens:**

| Token | Value | Use |
|---|---|---|
| Backdrop | `#0D2F4C` | Full-screen background |
| Vignette | `#09233A` | Edge darkening |
| Tile | `#1B4F78` | Tile fill |
| TileStroke | `#E8F4FF` | Common tile 2px border |
| Rare | `#3B8BF0` | Rare border |
| Epic | `#9D4DDB` | Epic border |
| Legendary | `#F2C230` | Legendary border + glow |
| Label | `#5BB8E8` | "YOU GOT" text |
| Count | `#FFFFFF` | Count text, 2px `#0A2540` stroke |

**Components:** backdrop, vignette, egg image, label, reward grid with tile template (icon, count `TextLabel`, rarity `UIStroke`, optional "NEW" tag), continue hint. Sequence: shake 3 x ±6° (0.06s each) → egg scale up + fade (0.2s) → tiles pop with `Back` easing, 0.08s stagger → legendary tiles get a looping glow.

Not run — check before use.
```lua
-- StarterPlayerScripts/HatchResults.client.lua
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")

local RARITY = {
	Common    = Color3.fromHex("E8F4FF"),
	Rare      = Color3.fromHex("3B8BF0"),
	Epic      = Color3.fromHex("9D4DDB"),
	Legendary = Color3.fromHex("F2C230"),
}

local gui = Instance.new("ScreenGui")
gui.Name = "HatchResults"
gui.IgnoreGuiInset = true
gui.ResetOnSpawn = false
gui.Enabled = false
gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")

local backdrop = Instance.new("TextButton") -- tap anywhere to close
backdrop.Text = ""
backdrop.AutoButtonColor = false
backdrop.Size = UDim2.fromScale(1, 1)
backdrop.BackgroundColor3 = Color3.fromHex("0D2F4C")
backdrop.Parent = gui

local egg = Instance.new("ImageLabel")
egg.BackgroundTransparency = 1
egg.AnchorPoint = Vector2.new(0.5, 0.5)
egg.Position = UDim2.fromScale(0.5, 0.3)
egg.Size = UDim2.fromScale(0.3, 0.3)
egg.Parent = backdrop
Instance.new("UIAspectRatioConstraint", egg)

local youGot = Instance.new("TextLabel")
youGot.BackgroundTransparency = 1
youGot.AnchorPoint = Vector2.new(0.5, 0)
youGot.Position = UDim2.fromScale(0.5, 0.48)
youGot.Size = UDim2.new(0.6, 0, 0, 24)
youGot.Font = Enum.Font.GothamBlack
youGot.TextSize = 18
youGot.TextColor3 = Color3.fromHex("5BB8E8")
youGot.Text = "YOU GOT:"
youGot.Parent = backdrop

local grid = Instance.new("Frame")
grid.BackgroundTransparency = 1
grid.AnchorPoint = Vector2.new(0.5, 0)
grid.Position = UDim2.fromScale(0.5, 0.55)
grid.Size = UDim2.fromScale(0.6, 0.32)
grid.Parent = backdrop
local layout = Instance.new("UIGridLayout", grid)
layout.CellSize = UDim2.new(0.3, 0, 0.3, 0)
layout.CellPadding = UDim2.fromOffset(8, 8)
layout.HorizontalAlignment = Enum.HorizontalAlignment.Center
layout.SortOrder = Enum.SortOrder.LayoutOrder

local blur = Instance.new("BlurEffect")
blur.Size = 0
blur.Parent = Lighting

local function makeTile(reward: {icon: string, count: number, rarity: string}, order: number)
	local tile = Instance.new("Frame")
	tile.LayoutOrder = order
	tile.BackgroundColor3 = Color3.fromHex("1B4F78")
	tile.Parent = grid
	Instance.new("UICorner", tile).CornerRadius = UDim.new(0, 6)
	Instance.new("UIAspectRatioConstraint", tile)
	local stroke = Instance.new("UIStroke", tile)
	stroke.Thickness = 2
	stroke.Color = RARITY[reward.rarity] or RARITY.Common
	stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border

	local icon = Instance.new("ImageLabel")
	icon.BackgroundTransparency = 1
	icon.Size = UDim2.fromScale(0.8, 0.8)
	icon.Position = UDim2.fromScale(0.1, 0.05)
	icon.Image = reward.icon
	icon.Parent = tile

	local count = Instance.new("TextLabel")
	count.BackgroundTransparency = 1
	count.AnchorPoint = Vector2.new(0.5, 1)
	count.Position = UDim2.fromScale(0.5, 0.98)
	count.Size = UDim2.fromScale(1, 0.28)
	count.Font = Enum.Font.GothamBlack
	count.TextScaled = true
	count.TextColor3 = Color3.new(1, 1, 1)
	count.Text = "x" .. reward.count
	count.Parent = tile
	local cs = Instance.new("UIStroke", count)
	cs.Thickness = 2
	cs.Color = Color3.fromHex("0A2540")

	local scale = Instance.new("UIScale", tile)
	scale.Scale = 0
	return tile, scale, stroke
end

local function play(eggImage: string, rewards: {any})
	for _, c in grid:GetChildren() do if c:IsA("Frame") then c:Destroy() end end
	egg.Image = eggImage
	egg.ImageTransparency = 0
	egg.Size = UDim2.fromScale(0.3, 0.3)
	youGot.TextTransparency = 1
	gui.Enabled = true
	TweenService:Create(blur, TweenInfo.new(0.2), { Size = 12 }):Play()

	-- 1. shake
	for _ = 1, 3 do
		for _, r in { 6, -6 } do
			local t = TweenService:Create(egg, TweenInfo.new(0.06), { Rotation = r })
			t:Play(); t.Completed:Wait()
		end
	end
	egg.Rotation = 0
	-- 2. burst
	local burst = TweenService:Create(egg, TweenInfo.new(0.2, Enum.EasingStyle.Quad),
		{ Size = UDim2.fromScale(0.42, 0.42), ImageTransparency = 1 })
	burst:Play(); burst.Completed:Wait()
	TweenService:Create(youGot, TweenInfo.new(0.2), { TextTransparency = 0 }):Play()
	-- 3. staggered pop-in
	local pop = TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
	for i, reward in rewards do
		local _, scale, stroke = makeTile(reward, i)
		TweenService:Create(scale, pop, { Scale = 1 }):Play()
		if reward.rarity == "Legendary" then
			TweenService:Create(stroke, TweenInfo.new(0.8, Enum.EasingStyle.Sine,
				Enum.EasingDirection.InOut, -1, true), { Thickness = 4 }):Play()
		end
		task.wait(0.08)
	end
end

backdrop.Activated:Connect(function()
	gui.Enabled = false
	TweenService:Create(blur, TweenInfo.new(0.2), { Size = 0 }):Play()
end)

-- The server decides the rewards; fire a RemoteEvent to the client with the result, e.g.:
-- HatchResult.OnClientEvent:Connect(play)
return play
```

**Adapting it:** keep the hatch roll on the server and only send the result; if eggs are bought with Robux, show odds before purchase (see the pitfall below and [[Dark Patterns and Ethical Monetization]]). For a galaxy/neon look, swap the backdrop to `#07080F` and add a slow-rotating sunburst `ImageLabel` behind the egg, as in the Gardenscapes and Wood Nuts specs.

## Pitfalls
- **Reading the Clash Royale palette numbers literally.** The saved files are letterboxed, so black dominates the measured palette. Fix: use the blue and gold values in the specs.
- **Skewed buttons in Roblox.** Frames cannot skew. Fix: draw the skew into a 9-slice PNG, or use straight buttons with Rotation of 2 to 4 degrees.
- **Every element shouting.** Thick outlines on everything flatten the hierarchy. Fix: one primary yellow/green CTA per screen, secondary buttons in a muted colour.
- **Badges and timers everywhere.** Too many red dots train players to ignore them, and fake urgency is a dark pattern. Fix: badge only real new content; see [[Dark Patterns and Ethical Monetization]].
- **Currency icons drawn only at large size.** A coin pile turns into a blob at 24px. Fix: test each icon at its smallest real size and simplify (see the coin set spec).
- **Ad banners covering buttons.** Fix: reserve the banner height in the layout, as the Wood Nuts design does.
- **Popups without a clear exit.** Fix: always an "x" on the top-right corner (40px minimum touch target) plus tap-outside to close for non-purchase popups; see [[Accessibility Checklist]].
- **Paid random rewards in Roblox.** Dice rolls and loot boxes bought with Robux must show odds and follow Roblox policy. Fix: check [[Dark Patterns and Ethical Monetization]] before shipping.

## FAQ
**Is this style the right one for a Roblox simulator?**
Yes, Supercell and Playrix are the closest family to Roblox simulators: thick outlines, bevelled buttons, currency pills, one giant primary button. For Roblox-specific kits and sizes read [[Roblox UI References]] next.

**How thick should outlines and bevels be?**
2–4px dark stroke and a 4–6px darker bottom edge at 1080p-equivalent size. In Roblox use `UIStroke` 2–4 and a darker `Frame` offset 4–6px under the button.

**Black outlines or coloured outlines?**
Black for loud, competitive looks (Brawl Stars); navy or the panel's own darker hue for soft, kid-friendly or pet games (BunBun Dungeon `#091F44`, Sakumon `#24B6EB`).

**Where should the main button go on phones?**
Bottom-centre in portrait, bottom-right in landscape, inside the thumb zone and above the bottom safe area. It should be the biggest, brightest object on the screen.

**How do I make a shop feel generous without dark patterns?**
Show exact contents and a value ladder (growing icons, honest "x3 value" only if true), real refresh timers, and no fake countdowns. Keep the buy button the same colour across rows.

**What is the right sequence for an egg or chest reveal?**
Shake (about 0.3s), burst (0.2s), items one by one or a staggered grid pop (0.08s apart, Back easing), then a calm summary with one exit. The worked example above implements it in Luau.

**Can I reuse the Figma kits in my game?**
Check each kit's licence on its Figma Community page; most allow personal/commercial use of the components but not the game's trademarks or characters. Fan kits of Brawl Stars or Raid Rush contain IP you must not ship.

**Do skewed buttons work in Roblox?**
No, `Frame` cannot skew. Bake the skew into a 9-slice PNG or use a small `Rotation` (2–4°) on straight buttons.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — blueprints 15 (game main menu), 16 (game shop), 17 (inventory) and 18 (settings) for Roblox.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — dialog, toast, tabs, carousel and progress rules behind popups, passes and reward toasts.
- [[Game Menus Inventory Shop and Onboarding]] — design theory for shops, passes and onboarding.
- [[Game Feel and Juice]] — timing and easing for reveals, level-ups and button presses.
- [[Mobile Layout and Navigation]] — thumb zones and safe areas.
- Roblox Creator Docs, user interface: https://create.roblox.com/docs/ui (checked 2026-11-28).
- Roblox `UIStroke` reference: https://create.roblox.com/docs/reference/engine/classes/UIStroke (checked 2026-11-28).
- Interface In Game, mobile game screen sets: https://interfaceingame.com/games/clash-royale/ (checked 2026-11).

## Sources
- https://interfaceingame.com/games/clash-royale/ (screens 01–05, checked 2026-11)
- https://interfaceingame.com/games/brawl-stars/ (screens 06–09, checked 2026-11)
- https://interfaceingame.com/games/genshin-impact-mobile/ (screens 10–12, checked 2026-11)
- https://www.artstation.com/search?sort_by=relevance&query=game%20ui
- https://dribbble.com/search/casual-game-ui
- https://dribbble.com/search/game-shop-ui
- https://dribbble.com/search/mobile-game-ui
- https://www.behance.net/search/projects/mobile%20game%20ui
- https://www.figma.com/community/search?resource_type=mixed&sort_by=relevancy&query=game%20ui%20kit
- Palette hexes for backgrounds and surfaces were measured from the saved images (median-cut, 2026-11-27); accent hexes marked "est." were judged by eye.

## Related
- [[Roblox UI References]] · [[Game Menus Shops and Inventory References]] · [[Game HUD References]] · [[UI Inspiration Galleries]]
- [[UI References MOC]] · [[Mobile App UI References]] · [[Web and SaaS UI References]]
- [[Game UI Types and HUD Design]] · [[Game Menus Inventory Shop and Onboarding]] · [[Game UI Implementation in Engines]]
- [[Game Feel and Juice]] · [[Motion and Micro-interactions]] · [[UI Patterns That Keep Users]]
- [[Visual Design Fundamentals]] · [[Design Systems and Tokens]] · [[Fonts & Typography]] · [[Colour & Palette Tools]]
- [[Dark Patterns and Ethical Monetization]] · [[Accessibility Checklist]] · [[Roblox Development MOC]]
