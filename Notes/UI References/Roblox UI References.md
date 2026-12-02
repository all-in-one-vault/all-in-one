---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-27
tags: [ui-reference, roblox]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "38 Roblox simulator, tycoon, shop, rebirth, codes, daily-reward, HUD and menu references, each with a written spec (layout, hex palette, fonts, components, Roblox UI rebuild hints) so an AI can rebuild them without seeing the image."
use-when: ["designing a Roblox simulator or tycoon shop, gamepass store or rebirth menu", "building HUD side buttons, currency bars or a codes menu in Roblox Studio", "picking a frame style, palette and font for a cartoon Roblox UI", "rebuilding a Roblox reference screen with UICorner, UIStroke, UIGradient and layouts", "reviewing a Roblox UI against common DevForum critiques"]
stack: [roblox, luau]
level: intermediate
---

# Roblox UI References

Roblox simulator, tycoon and obby UI: shops, gamepass stores, rebirth, codes, daily rewards, HUD buttons and inventories. Most images come from public Roblox DevForum showcase and feedback threads. The notes draw on what the posters and repliers said in those threads. Part of [[UI References MOC]].

> [!summary] TL;DR
> - The winning cartoon recipe is: saturated frame colour + 3–4px dark outline (a darker shade of the frame hue, or near-black) + 12–24px corner radius + a title tab that overlaps the top edge + a red circle/square close button overlapping the top-right corner.
> - Plain flat frames get criticised. Add a texture (diagonal stripes, halftone dots, checkerboard, glossy shine strips) or a vertical light-to-dark gradient.
> - Simulator HUDs put a column or 2-column grid of round/octagon icon buttons on the left edge, currency pills top or bottom, and keep the centre clear.
> - Prices always sit in the same spot on every card (bottom pill with Robux or coin icon), usually green for "buy".
> - Fonts carry the style: Fredoka One / Luckiest Guy / Gotham Black with a dark text stroke for cartoon; Gotham or Montserrat medium for "modern" dark UIs; Source Sans Light looks unfinished.
> - Build in Roblox with Frame + UICorner + UIStroke + UIGradient, UIGridLayout/UIListLayout for content, UIAspectRatioConstraint on main frames and UIScale for phones.

## Use this note when
- You are designing or reviewing a Roblox simulator, tycoon, obby, roleplay or FPS menu and need a concrete look to copy.
- You need a written spec (hex values, proportions, fonts, Roblox instances) for a reference image you cannot see.
- You want to know which DevForum critiques to fix before posting your own UI.
- Read instead: [[Mobile Game UI References]] for Supercell-style mobile F2P, [[Game Menus Shops and Inventory References]] for non-Roblox shops, [[Game HUD References]] for in-play HUDs, [[Game UI Implementation in Engines]] for the build side, [[Dark Patterns and Ethical Monetization]] before adding paid offers.

> [!tip] Recurring lessons from the DevForum feedback
> - **Outline everything.** Cartoon frames without strokes look unfinished (the poster in the "shop UI for an upcoming simulator" thread admits this).
> - **Give the main frame a background or texture.** A plain flat panel is the most common critique. Patterns, halftone or gradients lift it.
> - **The HUD buttons sell the style.** Replies praise distinctive HUD buttons, while generic frames get "looks like every other simulator".
> - **Design for mobile from day one.** "Please add mobile support" is a typical reply.
> - **Pick a palette on purpose.** Tycoon feedback keeps coming back to colour harmony and font choice.
> - Mobile F2P games are the closest outside reference; see [[Mobile Game UI References]].

## Shops and gamepass stores

*(Screenshot `roblox-ui-references-01-cartoony-shop-ui-for-a-simulator.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/4X/8/3/8/838b2a41d5951cbd27a82b0de62abef92caaad1f.jpeg -->
Source: [Shop UI for an upcoming simulator](https://devforum.roblox.com/t/shop-ui-for-an-upcoming-simulator/712849)
- A classic cartoon simulator shop. The thread's main fix was adding outlines to every element and making the purchase prompt bigger.

> [!example]- Spec: Cartoony orange simulator shop
> **What:** Roblox simulator shop mockup, landscape 4:3, over a blurred beach world.
> **Layout:** Main frame right of centre, ~65% width x 70% height. 3x2 grid of empty item slots (~18% frame width each, square). 3 square category tabs (pets, boosts, coins) stacked on the frame's left edge, ~10% width. Cart HUD button far left. Buy-confirm prompt small, top-left (~20% width) with YES / NO pills.
> **Palette:** `#FE8C0F` frame orange, `#B16925` slot brown (semi-transparent dark over orange), `#FFFFFF` 5–6px border, `#E8343C` close button red, `#3DD44A` YES green, `#1E90E8` pets tab blue, `#E8341C` boosts tab red, `#2EE85A` coins tab green.
> **Type:** Chunky all-caps (est. Luckiest Guy), white, 14–18px on the prompt.
> **Components:** Thick white border, ~20px radius frame, faint diagonal watermark stripes, slots 14px radius, red circle close button overlapping the top-right corner with white X and white ring.
> **Why it works:** One strong hue, white outlines separate every element, tabs read as icons first. Weak spot: prompt is tiny and far from the item.
> **Rebuild:** Roblox: Frame `#FE8C0F` + UICorner(0,20) + UIStroke 6px white; slots in UIGridLayout CellSize fromScale(0.28,0.4), BackgroundTransparency 0.5 brown; tabs in UIListLayout vertical; close ImageButton with UICorner(1,0). Put the prompt centred over the frame instead.

*(Screenshot `roblox-ui-references-02-gamepass-shop-ui-for-a-simulator.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/b/3/6/1/b361ae7376a3cd1969ed71b65fa215b14de9a443_2_690x470.png -->
Source: [Simulator UI Feedback](https://devforum.roblox.com/t/simulator-ui-feedback/2584174)
- A gamepass store grid. Check whether each pass card says what it gives in a few words, with the price in the same spot every time.

> [!example]- Spec: Yellow gamepass store (lifting simulator)
> **What:** Roblox simulator gamepass store, landscape ~3:2, over sky.
> **Layout:** Yellow main frame ~75% width. "Store" title pill centred on the top edge. 3 vertical category tabs on the left edge (Boosts, Shop, Coins), ~12% width each. 3-column scrolling grid of pass cards (~30% width, ~4:3), each a different saturated colour. Red warning line above and below the frame.
> **Palette:** `#F2C81E` frame yellow (measured `#D39F1F` shaded), `#1193DB` active tab blue, `#7A2FD8` / `#2ED84A` / `#1C2FB8` / `#E8261C` / `#F0A020` / `#37C8BF` card colours, `#E81C1C` close and warning red, `#7CFF5A` price text green.
> **Type:** Bold sans (est. Source Sans Bold / Arial Bold) white, 14–16px titles, black stroke; "Store" 28px.
> **Components:** Cards ~10px radius with radial burst behind a round character render; price pill dark translucent at card bottom "399 R$"; red rounded-square close with white X; scrollbar on right.
> **Why it works:** Colour-coded cards and a big "x2" glyph explain the pass at a glance; price in the same spot. Weak spot: "you must rejoin" warning twice; apply passes live instead.
> **Rebuild:** Roblox: ScrollingFrame + UIGridLayout (CellSize fromScale(0.31,0.55)), AutomaticCanvasSize Y; each card UICorner(0,10) + UIGradient radial-ish (2 colour stops) + UIStroke 2px darker hue; listen to MarketplaceService.PromptGamePassPurchaseFinished to grant without rejoin.

*(Screenshot `roblox-ui-references-03-bridge-of-doom-gamepass-shop.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/4X/7/a/9/7a94638e60339cda9d645953d1554b53ec1c6cd4_2_500x500.png -->
Source: [Feedback on GamePass shop UI](https://devforum.roblox.com/t/feedback-on-gamepass-shop-ui/2081946)

> [!example]- Spec: Bridge of Doom shop frame (empty)
> **What:** Roblox obby gamepass shop frame, square 1:1, empty content area.
> **Layout:** Single square frame, title "Shop!" centred near the top (~10% from top), slightly rotated (est. -3 degrees).
> **Palette:** `#FBFBFB` top to `#CDCDCD` bottom gradient, `#1A1A1A` outline, `#5BE01E` title green, `#2E7A12` title extrusion, `#6E6E6E` drop layer.
> **Type:** Very rounded heavy display (est. Fredoka One / custom bubble font), ~48px, green with dark green 3D extrusion and black outline.
> **Components:** ~24px radius, 3px black outline, a second darker copy offset ~6px down for a "card shadow".
> **Why it works:** Neutral grey lets the green brand pop. Thread critique: the font and cartoon style split opinion, and mobile support was requested.
> **Rebuild:** Roblox: Frame + UIGradient Rotation 90 (white to `#CDCDCD`) + UICorner(0,24) + UIStroke 3px black; shadow = duplicate Frame ZIndex-1, Position offset (0,6); title TextLabel FontFace FredokaOne + UIStroke 3px + Rotation -3.
> **Detail from the image (2026-11-28):** 500 x 500 source; frame inset ~12px from the canvas, radius ~28px, outline 2px near-black; the shadow layer shows only along the bottom edge (~5px) as a mid-grey `#6E6E6E` band. Title "Shop!" ~185 x 70px, centred at ~13% from the top, bright lime `#5BE01E` fill with a darker green `#2E7A12` extrusion offset ~3px down-right and a thin black outline; letters bounce slightly (each glyph at its own baseline), which reads as playful.
> **What is missing (as posted):** no content, no close button and no tabs yet; when building from it, add a red close square overlapping the top-right corner and keep the title clear of it. The neutral grey also needs a texture or the "flat frame" critique applies (see the cosmetic shop before/after above).

*(Screenshot `roblox-ui-references-04-bridge-of-doom-gamepass-banner.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/4X/a/1/9/a19cbcf47d46f4786119202c151a32df13370d8d_2_690x230.png -->
Source: [Feedback on GamePass shop UI](https://devforum.roblox.com/t/feedback-on-gamepass-shop-ui/2081946)
- A heated thread about fonts and cartoon style, plus a request for mobile support. Read it to see how much fonts change perceived quality.

> [!example]- Spec: Bridge of Doom "Shop" HUD button
> **What:** HUD button for the same shop, 3:1 pill-rectangle.
> **Layout:** Cart icon left (~35% width), "Shop" label right, both vertically centred.
> **Palette:** `#FAFAFA` to `#BFBFBF` gradient, `#1A1A1A` outline, `#76D655` icon/text green, `#437642` green shading, `#3D573B` dark outline on text.
> **Type:** Rounded heavy sans (est. Fredoka One), ~60% of button height, with 3D extrusion.
> **Components:** ~20px radius, 3px black outline, offset dark layer under the button (~6px) for a pressable look.
> **Why it works:** Icon + word means it reads on both phone and PC; the offset base makes it feel tappable.
> **Rebuild:** Roblox: ImageButton/TextButton + UIGradient + UICorner(0,20) + UIStroke 3px; shadow Frame below; on press tween Position down 4px and shadow height to 2px (TweenService, 0.08s).

*(Screenshot `roblox-ui-references-05-shop-gui-feedback.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/e/8/2/7/e8271e9fd1b337c62da43934e9b1f83672a0c0bc_2_690x418.png -->
Source: [Shop GUI - Feedback](https://devforum.roblox.com/t/shop-gui-feedback/4809265)

> [!example]- Spec: Yellow cosmetic shop (flat, before)
> **What:** Roblox cosmetic shop (platforms, trails, effects, titles, Robux), landscape ~5:3.
> **Layout:** Top row of 5 green tabs (~18% width each) sitting on the frame's top edge, red X square at the right end. Left sidebar ~20% width: "CATEGORIES" label, 5 category buttons (All, Popular, New, Owned, Limited) with icons, VIP Benefits promo card. Content panel ~70% width (empty). Bottom bar full width: coins + plus button, level with XP bar, second currency + plus.
> **Palette:** `#FED78F` frame, `#FEE1A7` content panel, `#F7B733` frame edge (est.), `#2FC77A` tab green, `#E8343C` close red, `#FFF2D6` category buttons, `#7B3FD8` VIP purple, `#2E8BEA` XP bar blue.
> **Type:** Geometric heavy sans (est. Montserrat ExtraBold / Builder Sans Bold), 14–16px; tabs white, categories dark brown.
> **Components:** Tabs 12px radius with white outline; category buttons 8px radius with brown icon; XP bar pill with "1,256 / 2,500 XP".
> **Why it works:** Clear three-level hierarchy (tab, category, item). Critique: the main frame is flat; see the next image for the fix. "Limted" typo in the mockup.
> **Rebuild:** Roblox: tabs in UIListLayout Horizontal Padding 0.01; sidebar UIListLayout vertical; content ScrollingFrame + UIGridLayout; bottom bar Frame with UIListLayout Horizontal; FontFace Montserrat Bold/Black.

*(Screenshot `roblox-ui-references-06-shop-mockup-with-background-added.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/0/c/c/4/0cc4aa349ad743f67cd3fe8bc6161a1406a46a85_2_690x418.jpeg -->
Source: [Shop GUI - Feedback (reply mockup)](https://devforum.roblox.com/t/shop-gui-feedback/4809265)
- A useful before/after: a replier mocked up the same shop with a background on the main frame.

> [!example]- Spec: Yellow cosmetic shop (with background, after)
> **What:** Same shop as above, reply mockup with a textured frame.
> **Layout:** Identical to the previous image.
> **Palette:** `#FCCF8B` frame base, `#FDDDA2` lighter stripe, `#FEE1A7` content panel, `#2FC77A` tabs, `#E8343C` close.
> **Type:** Same as above.
> **Components:** Main frame gets 45-degree diagonal stripes (~24px wide, light-on-base, ~10% contrast). Everything else unchanged.
> **Why it works:** A low-contrast pattern alone removes the "unfinished" flat look without changing layout.
> **Rebuild:** Roblox: ImageLabel inside the frame, ScaleType Tile, TileSize UDim2.fromOffset(64,64), ImageTransparency 0.85, ClipsDescendants true; or two-stop UIGradient. CSS: `background: repeating-linear-gradient(45deg,#FCCF8B 0 24px,#FDDDA2 24px 48px)`.
> **Detail from the image (2026-11-28):** frame ~690 x 420 with a ~16px radius and a 2–3px lighter gold rim (`#F7B733` est.); tabs ~110 x 36px each, 4px gaps, white 2px outline; red X square (~44px, 8px radius, white outline) sits level with the tab row at the far right. Category buttons ~115 x 34px on cream `#FFF2D6` with a 1px tan border and a 20px dark-brown glyph; "✦ — CATEGORIES — ✦" label with sparkle ornaments. VIP card is a pale pink-lilac (`#F6E3F2` est.) with a crown, purple title and a full-width purple "Learn More >" pill. Content panel has a ~14px radius and a 2px white inner outline. Bottom bar is one cream pill strip: coin icon + "2,760" + small square "+", "Lv. 24" + blue pill XP bar with a dark track and "1,256 / 2,500 XP" in 9px text, second currency "25" + "+".
> **Why the after works better (measured):** the stripes are only ~5% lighter than the base, so they add texture without competing with tabs; contrast between the frame and the content panel stays the same.

*(Screenshot `roblox-ui-references-07-shop-menu-design-crates-and-more.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/2/4/7/8/2478dbcc5612824a74403d7bce53c11affe08ff8.jpeg -->
Source: [Show off your UI designs – shop menu post](https://devforum.roblox.com/t/show-off-your-ui-designs/311776)

> [!example]- Spec: Dark crate shop with odds panel
> **What:** Roblox medieval/RPG crate shop, in-game, landscape 2:1.
> **Layout:** Dark translucent panel centred (~58% width). Left ~60%: 3x3 scroll grid of crate cards (title, crate image, coin icon + price). Right ~40%: detail pane (large preview, name, description, rarity odds list, Buy row with quantity stepper 1 / + / -, total price). Player name, level and two currencies top-right HUD.
> **Palette:** `#1E1E1E` panel at ~0.25 transparency, `#2B2B2B` card, `#F5C518` coin/price yellow, `#5BD8D0` second currency teal, `#FFFFFF` text, `#5AE85A` Uncommon, `#3C8CFF` Rare, `#FF8A1C` Epic.
> **Type:** Default Roblox Source Sans (regular), 14–16px white; price yellow.
> **Components:** Square cards, thin 1px separators, colour-coded rarity text, numeric stepper.
> **Why it works:** Grid + detail pane is the clearest crate pattern; showing odds matches Roblox's paid random item disclosure policy. Weak spot: default font and no radius look dated.
> **Rebuild:** Roblox: two Frames in UIListLayout Horizontal; left ScrollingFrame + UIGridLayout 3 cols; right UIListLayout vertical; swap font to Builder Sans / Gotham Medium and add UICorner(0,6).

*(Screenshot `roblox-ui-references-08-simple-shop-gui.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/a/2/4/c/a24c7ac1170f6fae5216a32d3886c310f351f8b4.png -->
Source: [Show off your UI designs – shop and rebirth post #2267](https://devforum.roblox.com/t/show-off-your-ui-designs/311776/2267)
- Mocked up in Figma first and then built in Studio. This is a good workflow to copy.

> [!example]- Spec: Red/green tycoon gamepass + cash shop
> **What:** Roblox tycoon shop, near-square (~5:4), Figma then Studio.
> **Layout:** Two trapezoid tabs on top (GAMEPASS active red, CASH green checkered). White "SHOP" title bar full width. 2x2 grid of pass cards: round icon left (~35% card width) with label, description top-right, green price pill bottom-right. Bottom row: black Premium card + white note card.
> **Palette:** `#C53231` frame red, `#252423` outer outline, `#2E9E3E` cash tab green, `#EAEAEA` cards, `#33D14F` price pill, `#F5C542` Robux coin gold, `#FFFFFF` title bar, `#111111` text.
> **Type:** Geometric black weight (est. Gotham Black / Montserrat Black), all-caps tabs ~28px, descriptions 14px black, icon labels white with black stroke.
> **Components:** 4px near-black outline on everything, 10px radius cards, round icon badges in distinct colours (green, orange-red, blue, red), price pill with gold Robux icon.
> **Why it works:** Every card is "what it does in 3 words + price", Premium perk advertised. Figma-first gives consistent spacing.
> **Rebuild:** Roblox: UIGridLayout 2 cols, UIPadding 0.03; UIStroke 4px `#252423`; tab texture via tiled ImageLabel checker; FontFace GothamBlack; UIAspectRatioConstraint 1.27 on main frame.

## Rebirth, codes and store sets

*(Screenshot `roblox-ui-references-09-rebirth-gui-figma.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/9/0/1/2/9012844c55724a125663ae47c215fa61dae78cf2_2_628x499.png -->
Source: [Show off your UI designs – post #2267](https://devforum.roblox.com/t/show-off-your-ui-designs/311776/2267)
- A rebirth menu planned as a scrolling list of rebirth tiers. Each row shows the cost and the multiplier you get.

> [!example]- Spec: Factory rebirth path (blue checkerboard)
> **What:** Roblox tycoon rebirth menu (Figma), ~5:4. The thumbnail shows a progression path of factories rather than cost/multiplier rows (those may be in the full design; not visible).
> **Layout:** Zig-zag path of 4 white pill nodes alternating left/right (Ice Cream 1, Pizza 2, Donut 3, Coming Soon 4), each ~50% width with a round icon at one end. Big faded tier numbers on the opposite side. Status chips between nodes. White title bar top, white footer bar with instruction.
> **Palette:** `#005EB6` / `#0A6DC8` checkerboard, `#FFFFFF` pills, `#00478A` tier numbers, `#3DCB4A` "Rebirth!" chip, `#F04848` "You're Here!" chip, `#555555` locked node, `#111111` text.
> **Type:** Rounded bold (est. Fredoka One), node names ~28px black, chips 14px white.
> **Components:** Pill nodes with 4px dark bottom shadow, circular icon 1:1, checkerboard 2-tone background.
> **Why it works:** Shows where you are, what is next and what is locked, like a level map; "Coming Soon" teases updates.
> **Rebuild:** Roblox: ScrollingFrame (vertical) with nodes placed manually or UIListLayout + alternating HorizontalAlignment; checker via tiled ImageLabel; UICorner(1,0) on pills; chips TextLabel + UICorner(1,0).

*(Screenshot `roblox-ui-references-10-codes-menu-sketch.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/a/5/6/1/a561c02c8dc765e264ff9d4c12ba828aab6af26a.jpeg -->
Source: [Show off your UI designs – Codes / Rebirth / Store post #2825](https://devforum.roblox.com/t/show-off-your-ui-designs/311776/2825)

> [!example]- Spec: Glass codes menu
> **What:** Roblox codes menu, glassmorphism style, over a blurred tropical world (Studio viewport).
> **Layout:** Wide pill container (~58% width, ~12% height) with text input (~60%) and Redeem button (~35%) side by side. Title tab "Verify codes" (~20% width) centred above.
> **Palette:** `#FFFFFF` glass at ~0.6 transparency, `#5AD0F0` cyan button/title, `#B6ECFB` light cyan, `#E8FBFF` inner glow, `#FFFFFF` text.
> **Type:** Rounded bold (est. Fredoka One / Gotham Bold), white 16–18px with soft shadow; placeholder "summer2026" white at 0.3.
> **Components:** Full-pill radius, 2px white inner stroke, outer white glow, diagonal shine streaks on buttons, raised button with 4px darker base.
> **Why it works:** Minimal, one action, very readable; glass ties to the beach theme. Watch contrast: white text on light glass is weak.
> **Rebuild:** Roblox: Frame BackgroundTransparency 0.4 + UICorner(1,0) + UIStroke 2px white Transparency 0.3; glow = ImageLabel 9-slice soft circle behind; shine = rotated white Frames Transparency 0.8; Lighting BlurEffect Size 12 while open.

*(Screenshot `roblox-ui-references-11-rebirth-menu-sketch.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/c/d/3/f/cd3fabc9e65b865d9b6f45efe96fe72d567f5717.jpeg -->
Source: [Show off your UI designs – post #2825](https://devforum.roblox.com/t/show-off-your-ui-designs/311776/2825)

> [!example]- Spec: Glass rebirth confirm
> **What:** Matching glass rebirth menu, same designer, same backdrop.
> **Layout:** Title tab "Rebirthing..." top centre. Two wide pill rows (~54% width): current value pill, white arrow, new value pill (200,000,000 to 400,000,000 green row; 300,000,000 to 600,000,000 orange row). "Rebirth!" button tab bottom centre.
> **Palette:** `#6BE36B` green pills, `#FFB347` orange pills, `#FFF4D6` orange glass, `#E6FFE6` green glass, `#FFFFFF` text and arrows.
> **Type:** Rounded bold (est. Fredoka One), numbers 16–18px white with comma separators.
> **Components:** Glass rows with 2px white stroke and glow, inner value pills raised with darker base, shine streaks.
> **Why it works:** Before/after numbers make the rebirth payoff obvious; one colour per stat.
> **Rebuild:** Roblox: UIListLayout vertical Padding 0.03; each row UIListLayout Horizontal centre; format numbers with string.format and commas (or K/M/B abbreviations on small screens).

*(Screenshot `roblox-ui-references-12-store-menu-sketch.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/b/7/2/b/b72ba3accfea8e88725c623e9dad42e7d6fa7340.jpeg -->
Source: [Show off your UI designs – post #2825](https://devforum.roblox.com/t/show-off-your-ui-designs/311776/2825)
- A matching Codes, Rebirth and Store set from one designer, marked as a rough draft. Good for seeing one frame style reused across the three standard simulator menus.

> [!example]- Spec: Glass store (Purchases / Donations)
> **What:** Matching glass store, mint/green, same set.
> **Layout:** Lime title tab "Purchases" top. Sub-tab row: Perks, Donations (active, wider), Passes, with small spacer pills. Hero card full width (~54%): "Donations" title, subtitle, two price buttons right ("x2 - 500", 12,000). Two half-width cards below, each with a price button (34).
> **Palette:** `#B8F55A` lime title, `#CAFDEC` mint glass, `#98F0D5` mint mid, `#5FD9A8` price buttons, `#FFFFFF` text, `#27FFFF` water backdrop (measured).
> **Type:** Rounded bold (est. Fredoka One), card titles ~22px white with soft shadow, prices 14px.
> **Components:** Large 24px radius cards with blurred art inside, raised price pills with currency glyph, glow edges.
> **Why it works:** One hero offer + two smaller ones is a clean price ladder; the set proves one frame style can cover Codes, Rebirth and Store.
> **Rebuild:** Roblox: hero Frame + two-cell UIGridLayout; art ImageLabel with ImageTransparency 0.5 clipped by UICorner parent (CanvasGroup for clean rounded clipping); price TextButtons UICorner(1,0).

*(Screenshot `roblox-ui-references-13-wip-ui-pack-frames-1.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/e/9/7/9/e97917061346b3860e4dfb9e4abe608e1256db6a_2_690x495.jpeg -->
Source: [Which of these UI frames is your favorite? (WIP UI Pack)](https://devforum.roblox.com/t/feedback-which-of-these-ui-frames-is-your-favorite-wip-ui-pack/4966865)

> [!example]- Spec: Angular glossy codes frame + octagon HUD
> **What:** Roblox UI pack (WIP), codes menu in game, ~7:5.
> **Layout:** Codes frame centred (~45% width), slightly skewed/tilted shape. Title "Codes" in a tab top-left with a small flag icon. Input field fills ~85% width. Green "Verify" button overlaps the bottom edge. HUD: 4 octagon buttons in a left column (~10% width each); 2 slanted currency bars top (coin orange, cash green).
> **Palette:** `#2F6FE0` frame blue, `#1C3D85` dark blue inset, `#2FB84A` verify green, `#F5A623` coin bar orange, `#22A447` cash bar green, `#D8344A` red HUD button, `#8CC6E0` light blue HUD, `#9B4FD8` purple HUD, `#0E1430` outline.
> **Type:** Rounded heavy (est. Fredoka One / Luckiest Guy), dark navy text 18–24px; title with white outline.
> **Components:** Thick 3–4px near-black outline, angled corners, diagonal white shine stripes, bubble dots, red circle close, beveled buttons with lighter top edge.
> **Why it works:** Distinctive silhouette (not a plain rounded rectangle) and gloss make it feel premium and "not every other simulator".
> **Rebuild:** Roblox: angled frames need ImageLabel with 9-slice (SliceCenter) art; gloss via UIGradient with Transparency sequence; octagon buttons as images + UIScale tween on hover (1.08).

*(Screenshot `roblox-ui-references-14-wip-ui-pack-frames-2.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/e/4/8/f/e48f9b45043a06034602f8881fd04d2a91fd09db_2_690x499.jpeg -->
Source: [Which of these UI frames is your favorite? (WIP UI Pack)](https://devforum.roblox.com/t/feedback-which-of-these-ui-frames-is-your-favorite-wip-ui-pack/4966865)
- Several frame styles from the same designer side by side. Handy for picking a frame look before building every menu.

> [!example]- Spec: Purple worlds selector, same pack
> **What:** Same pack, "Worlds" teleport menu.
> **Layout:** Purple frame (~45% width, near-square) with title "Worlds" tab top-left and red X top-right. Two portrait world cards side by side (~40% frame width each, ~1:2): name top, item art centre, button bottom (Enter / Locked).
> **Palette:** `#954B91` frame purple, `#AD68A1` light purple, `#F5A020` Carrot Bay card orange, `#6A4FD8` Berry Bay card violet, `#2FB84A` Enter green, `#BDBDBD` Locked grey, `#0E1430` outline.
> **Type:** Rounded heavy (est. Fredoka One), card names ~22px white with dark stroke.
> **Components:** Glossy cards with vertical light stripes, beveled buttons, grey state for locked.
> **Why it works:** Each world has its own colour; the locked state is visible, not hidden, so players see what to unlock next.
> **Rebuild:** Roblox: UIListLayout Horizontal, cards with UIAspectRatioConstraint 0.55; locked = Saturation via UIGradient grey or desaturated image + Active false.

## Daily rewards and welcome screens

*(Screenshot `roblox-ui-references-15-clean-daily-login-reward-ui.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/4X/3/f/a/3fa24d8fbc8b420f24f3d425660cbdd99400872d.jpeg -->
Source: [Clean UI: Daily Reward and Welcome Rules Screen](https://devforum.roblox.com/t/clean-ui-daily-reward-and-welcome-rules-screen/1146091)
- A "clean" daily reward grid instead of a cartoon one. Shows that day tiles plus a claim state can work in a flat style.

> [!example]- Spec: Clean dark daily login reward
> **What:** Roblox daily login reward, flat dark style, ~5:4 frame over sky.
> **Layout:** Frame ~88% width. Title bar full width (~6% height). Left column ~25%: round avatar headshot, "Daily Streak: 2", "Time until next Claim: 24:00:00", big CLAIM button. Right ~70%: welcome bar, then reward panel with Day 1–4 in a row and a large Day 5 below.
> **Palette:** `#3A3A39` frame, `#4B4B4B` title bar and panels, `#5A5A5A` chips, `#2F4A35` claim green (muted), `#2EC24A` claimed check green, `#000000` lock, `#FFFFFF` text, `#5AA2CF` sky.
> **Type:** Light humanist sans (Source Sans Light), title 22px, CLAIM ~48px; day labels Source Sans Bold.
> **Components:** 6px radius everywhere, no outlines, cash-stack icons with green check (claimed) or black padlock (locked).
> **Why it works:** Clear streak and timer. Weak spots: CLAIM button low contrast, heavy black locks, light font looks thin.
> **Rebuild:** Roblox: UIListLayout Horizontal for days, Day 5 separate Frame scaled 2x; use FontFace Builder Sans Bold and a brighter `#2EC24A` claim button; drive the timer from os.time() on the server.

*(Screenshot `roblox-ui-references-16-welcome-rules-screen.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/4X/c/7/1/c7145fff4e0b93af46ea2dd16c24539f1931da5e.png -->
Source: [Clean UI: Daily Reward and Welcome Rules Screen](https://devforum.roblox.com/t/clean-ui-daily-reward-and-welcome-rules-screen/1146091)
- A first-join welcome and rules panel. Keep it short, with one "Got it" button.

> [!example]- Spec: Welcome / rules panel
> **What:** Same set, first-join rules panel, ~4:3 frame.
> **Layout:** Centred column: "RULES" title, round avatar (~12% width), "Welcome, <name>!" chip (~37% width), rules paragraph box (~85% width), AGREE button (~52% width) at the bottom.
> **Palette:** `#353535` frame, `#5A5A5A` chips and text box, `#43604A` agree green, `#FFFFFF` text, `#96B6C7` sky.
> **Type:** Source Sans Light; paragraph 16px centred, AGREE ~30px.
> **Components:** 6px radius, flat, no outlines, avatar headshot via Players:GetUserThumbnailAsync.
> **Why it works:** Personal greeting plus one action. Keep rules to 3–5 short bullets, not a lorem-length paragraph.
> **Rebuild:** Roblox: UIListLayout vertical centre, Padding 0.03; TextLabel TextWrapped + AutomaticSize Y; show once via a saved flag in the player's data.

## Full simulator kits and HUDs

*(Screenshot `roblox-ui-references-17-free-cartoon-themed-guis-sample.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/a/c/7/4/ac74de3c1c87d61e9b20e454888f59fce91553f1.png -->
Source: [Free Cartoon themed GUIs](https://devforum.roblox.com/t/free-cartoon-themed-guis/1754465)

> [!example]- Spec: Round HUD button column (free cartoon pack)
> **What:** Roblox HUD side buttons, vertical strip.
> **Layout:** 5 circular buttons stacked, ~70px each, ~10px gap: Shop (cart), Inventory (backpack), Achievements (trophy), Settings (gear), Rebirth (arrows).
> **Palette:** `#2D9CF0` blue, `#22B14C` green, `#E8C41A` yellow, `#E04646` red, `#F08C1A` orange, each with a 4px outline in a darker shade of its own hue (e.g. `#1A5E90` on blue); `#FFFFFF` glyphs.
> **Type:** None (icon only).
> **Components:** Circle with lighter top half highlight, white flat glyph ~55% of diameter.
> **Why it works:** One hue per function, so players learn "green = backpack" fast.
> **Rebuild:** Roblox: Frame + UIListLayout vertical Padding UDim.new(0.02,0); each ImageButton UICorner(1,0) + UIStroke 4px darker hue + UIGradient (white Transparency 0.7 top to 1 bottom); UIAspectRatioConstraint 1; add a TextLabel under each for mobile clarity.

*(Screenshot `roblox-ui-references-18-free-cartoon-guis-main-buttons-frames.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/4/8/c/4/48c40edc4ab37a3cd3ac886b667f892ab0d170b9_2_641x500.png -->
Source: [Free Cartoon themed GUIs](https://devforum.roblox.com/t/free-cartoon-themed-guis/1754465)

> [!example]- Spec: Yellow achievements frame (free cartoon pack)
> **What:** Same pack. Despite the file name, this image shows the Achievements frame.
> **Layout:** Frame ~85% width, ~5:4. Title pill "Achievements" centred on the top edge. Red circle close overlapping top-right. One achievement row card near the top: "Hunter I → Hunter II", progress bar, "24%".
> **Palette:** `#F0E13D` top to `#AEA00A` bottom gradient, `#5E5208` outline (est.), `#22C55E` progress fill, `#FFFFFF` track and text, `#E53935` close.
> **Type:** Rounded bold (est. Fredoka One), white 20–24px with dark olive stroke.
> **Components:** 20px radius frame, 4px dark outline, row card same yellow with outline, pill progress bar.
> **Why it works:** Progress-to-next-tier is a strong retention hook. Reply note: its ScrollingFrames don't use AutomaticCanvasSize.
> **Rebuild:** Roblox: UIGradient Rotation 90; progress bar = Frame + child fill Frame Size fromScale(pct,1) + UICorner(1,0); ScrollingFrame AutomaticCanvasSize Y and CanvasSize 0.

*(Screenshot `roblox-ui-references-19-free-cartoon-guis-achievements.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/9/8/a/9/98a94ff4b2299084ff2f0d464e3b117750df5f54_2_690x478.png -->
Source: [Free Cartoon themed GUIs](https://devforum.roblox.com/t/free-cartoon-themed-guis/1754465)
- A popular free pack (main buttons, frames, achievements). One replier noted that its ScrollingFrames don't use AutomaticCanvasSize. Fix that if you reuse it.

> [!example]- Spec: Blue gamepass shop (free cartoon pack)
> **What:** Same pack. Despite the file name, this image shows the Shop frame with gamepass cards.
> **Layout:** Frame ~85% width. "Shop" title pill top centre, red close top-right. 2-column scrolling grid of cards (~40% width, ~3:2): white bag icon left, description right, Robux price bottom-right, name tag pill overlapping bottom-left.
> **Palette:** `#31BEFC` frame blue, `#29ACF1` card blue, `#1B5E85` outline (est.), `#FFFFFF` icons and text, `#E8262C` "NEW!" red, `#E53935` close.
> **Type:** Rounded bold (est. Fredoka One), card text 14px white, price 26px, name tag 20px.
> **Components:** 16px radius, 3px navy outline, overlapping name tag, slanted red "NEW!" sticker with white stroke, "Owned" pill with check replacing the price.
> **Why it works:** Owned state and NEW badge answer "do I have it?" and "what changed?" without reading.
> **Rebuild:** Roblox: UIGridLayout CellSize fromScale(0.46,0.42); name tag positioned with AnchorPoint (0,1) and negative offset to overlap; NEW sticker Rotation -12; swap price for Owned via UserOwnsGamePassAsync.

*(Screenshot `roblox-ui-references-20-modern-matte-simulator-ui-pack.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/0/3/c/b/03cbaa0d0c624f5106b1f1821a5b0178d7ab1d2e.png -->
Source: [Roblox Simulator Asset UI Pack – Clean, Modern, Matte](https://devforum.roblox.com/t/roblox-simulator-asset-ui-pack-clean-modern-matte-look-for-roblox-simulator-games/4884711)
- A matte, low-gloss alternative to the usual glossy simulator look.

> [!example]- Spec: Matte simulator asset pack (collage)
> **What:** Pack cover collage: Accept Trade, Shop, Trade Requests, Codes frames and a side HUD list, 16:9.
> **Layout:** Several tilted frames scattered; each frame has a grey title bar and a small red square X at its top-left. Shop: 1 wide purple offer card + 2 half cards (yellow 2x Cash, blue OP Pet) with green Buy buttons. Trade Requests: name row with green Trade / red Block. Codes: text + input + green Enter.
> **Palette:** `#F5F4E7` panel off-white, `#D9E7D9` light grey-green, `#0C0603` backdrop, `#2FB84A` buy/yes green, `#D32F2F` no/close red, `#C24BE8` offer purple, `#F5D20A` offer yellow, `#2A55D8` offer blue.
> **Type:** Rounded bold (est. Fredoka One / Cartoon) with thin black outline; cover title white with black stroke.
> **Components:** Thin 2px black outlines, low gloss, light checkered fill pattern in lists, square red close buttons.
> **Why it works:** Lighter, calmer than glossy packs; reads well on busy worlds. Covers the trade flow many simulators need.
> **Rebuild:** Roblox: flat BackgroundColor3 with no UIGradient; UIStroke 2px black; checker via tiled ImageLabel at 0.9 transparency; confirm dialogs for irreversible trades.

*(Screenshot `roblox-ui-references-21-general-ui-kit-rblx-essentials.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/8/4/0/e/840ea7f37a0aa205f29e73f0ebd4ffde345bf648.jpeg -->
Source: [General UI Kit – Complete UI Framework for Roblox Games](https://devforum.roblox.com/t/general-ui-kit-%E2%80%93-complete-ui-framework-for-roblox-games-rblx-essentials/4375261)

> [!example]- Spec: General UI Kit pets inventory + HUD
> **What:** Roblox simulator UI framework, Pets menu open, 16:9.
> **Layout:** Pets frame centred (~50% width): orange header bar with "PETS" and X; grey grid panel (~70%) with pet slots in 4 columns; detail pane right (~25%) with preview, multiplier, name, Equip / Delete / Merge. Footer: Equip Best, Merge All, "Equip: 0/3", "Own: 6/50". HUD: 2-column grid of 10 sticker icons top-left (shop, potion, 15:00 boost timer, pets, codes, settings, gift, upgrades), bottom-left avatar + small icon row, bottom-centre gem pill, big green cash pill "$0", level + XP bar.
> **Palette:** `#E0533A` header orange-red, `#FFFFFF` frame, `#8C8C8C` grid panel, `#3A3A3A` slots, `#5CD43A` cash/equip green, `#2E86DE` merge blue, `#9B2335` delete red, `#55ACD2` XP cyan; rarity outlines `#7CFC00` / `#3C9CFF` / `#A855F7` / `#F5C518`.
> **Type:** Rounded bold (est. Fredoka One / Gotham Black), white with dark stroke, 12–16px; cash 28px.
> **Components:** Rarity-coloured slot outlines, pill buttons with dark outline, sticker-style HUD icons (no button background).
> **Why it works:** Covers equip limits, merge and storage cap in one screen; HUD icons are recognisable without labels.
> **Rebuild:** Roblox: ScrollingFrame + UIGridLayout 4 cols + UIAspectRatioConstraint 1 per slot; UIStroke colour per rarity; HUD icons ImageButtons in UIGridLayout 2 cols anchored (0,0.5) left.

*(Screenshot `roblox-ui-references-22-general-ui-kit-screen.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/c/4/6/a/c46aa077eb1337715bd4f86b6397135e74f21d0f_2_690x388.png -->
Source: [General UI Kit – Complete UI Framework for Roblox Games](https://devforum.roblox.com/t/general-ui-kit-%E2%80%93-complete-ui-framework-for-roblox-games-rblx-essentials/4375261)
- A full framework (the post mentions 14 menus and 12 HUD buttons). Good for checking which menus a simulator usually needs.

> [!example]- Spec: General UI Kit HUD only
> **What:** Same kit, HUD with no menu open, on a grey baseplate, 16:9.
> **Layout:** Left-centre 2x5 icon grid (~12% screen width). Bottom-left avatar button + 6 small icons. Bottom-centre: gem pill above a large green cash pill (~14% width), XP bar under it (~22% width). Help "?" bottom-right.
> **Palette:** `#5CD43A` cash green, `#3A3F4A` gem pill dark, `#8BD9F4` XP fill, `#E8344A` red icons, `#F5A020` orange icons, `#2E86DE` blue gear, `#FFFFFF` text.
> **Type:** Rounded bold (est. Fredoka One), cash 24px white with dark stroke.
> **Components:** Icons with 2–3px dark outline baked into the image; timer text overlaid on the boost icon.
> **Why it works:** Centre of screen stays empty for gameplay; money and level sit where the thumb is not.
> **Rebuild:** Roblox: ScreenGui IgnoreGuiInset false, ScreenInsets CoreUISafeInsets; UIScale driven by viewport size (e.g. 1 at 1080p, 0.75 on phone); bottom group AnchorPoint (0.5,1).

*(Screenshot `roblox-ui-references-23-simulator-ui-with-standout-hud-buttons.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/4/b/b/b/4bbbd5692d1bf7321aa58dd8068d23c4b91c650f.jpeg -->
Source: [New Ui that i made](https://devforum.roblox.com/t/new-ui-that-i-made/3064537)
- Repliers praised the HUD buttons but called the frame generic. They suggested halftone or other texture to make it stand out.

> [!example]- Spec: Settings panel with labelled HUD buttons
> **What:** Roblox simulator in-game UI, Settings open, 2:1.
> **Layout:** Left 2x3 HUD grid of round icon buttons with labels underneath (Shop, Settings, Quest, Inventory, FREE, Invite), ~9% width each. Top centre: "60:00" timer + "PROGRESS" rainbow bar (~30% width, 6 segments). Settings panel centred (~25% width): title with gear icon, red X, 5 toggle rows (Music, SFX, Shadows, Show Pets, Show Others Pets) and a Codes input. Bottom centre: heart, plus, refresh icons. Bottom-left: 4 boost icons with "12%".
> **Palette:** `#FFFFFF` panel, `#2E86DE` panel outline, `#22C55E` On, `#E53935` Off, `#1E2A4A` title text, `#BDBDBD` code input, rainbow `#E8453C` `#F59E0B` `#FACC15` `#22C55E` `#38BDF8` `#A855F7`.
> **Type:** Rounded bold (est. Fredoka One), HUD labels white 16px with dark stroke; settings labels 14px navy.
> **Components:** Toggle buttons pill-rect 8px radius with dark outline; HUD buttons with bright icon art and dark outline.
> **Why it works:** Labelled HUD buttons are clearer than icons alone; toggles are big tap targets. Critique: plain white panel; add halftone or texture.
> **Rebuild:** Roblox: settings rows UIListLayout vertical; toggle TextButton swapping BackgroundColor3 and Text; halftone = tiled dot ImageLabel ImageTransparency 0.9; save toggles to player data.

*(Screenshot `roblox-ui-references-24-modern-simulator-ui-trade-tower-2.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/original/5X/c/3/4/8/c34828e25a4b2def6efbe4612b2cdba5f953056d.png -->
Source: [Modern Simulator UI [Trade Tower 2]](https://devforum.roblox.com/t/modern-simulator-ui-trade-tower-2/3522750)

> [!example]- Spec: Trade Tower 2 main menu (modern dark)
> **What:** Roblox simulator main menu in a dark "web app" style, 16:9.
> **Layout:** Menu window ~56% width centred. Header bar full width with title "Trade Tower 2 Menu", profile icon button and pink X button on the right. Three columns below: sidebar nav ~18% (Trade, Inventory, Store, Upgrades, Promo-Codes, Settings, Statistics with colour icons), news column ~54% (banner image 16:5, "Update 1.3.1" title, bullet list), promo card ~17% ("LIMITED DEAL!" tag, crate image, name, description, crossed-out price, Purchase button).
> **Palette:** `#2D334B` backdrop, `#343C57` panels, `#272A3E` header, `#535973` lighter surface, `#F0506E` close/CTA pink-red, `#F5A623` deal tag orange, `#34D399` sale price green, `#C9CED9` body text.
> **Type:** Geometric sans (est. Gotham / Montserrat), 12–14px body, 16px titles, medium weight.
> **Components:** 6px radius panels, no outlines, subtle 1px lighter borders, gradient pink CTA, strikethrough anchor price.
> **Why it works:** Feels like a polished desktop app; anchor pricing and a limited tag drive the deal. Text is small for phones.
> **Rebuild:** Roblox: Frame `#343C57` + UICorner(0,6) + UIStroke 1px `#4D526A`; sidebar UIListLayout with icon+label rows; FontFace GothamMedium/Montserrat; add UITextSizeConstraint MinTextSize 12 and UIScale up on touch devices.

*(Screenshot `roblox-ui-references-25-trade-tower-2-ui-screen-2.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/c/5/f/4/c5f4cd2c2967f367c2b883672e2f2e44af2edfe0_2_690x384.png -->
Source: [Modern Simulator UI [Trade Tower 2]](https://devforum.roblox.com/t/modern-simulator-ui-trade-tower-2/3522750)
- A "modern" take on simulator UI from an unreleased sequel. Compare it with the cartoon packs.

> [!example]- Spec: Trade Tower 2 store page
> **What:** Same menu, Store page open.
> **Layout:** Sidebar as before. Store header with back arrow, "Store" title and 3 currency tabs (TradeBucks, TradeBucks active pink, Auction Tokens). Top row: 2 wide banner cards (~48% each, art right, title, text, "R$ 450" pill bottom-left), cut off at the right edge. Second row: 3 smaller text cards with icon, description and "R$ 150" pill.
> **Palette:** `#343C58` panels, `#2E334B` backdrop, `#232538` card dark, `#F0506E` price/active tab pink, `#A855F7` "TRADE+" title purple, `#22D3EE` offline-earnings title cyan, `#C9CED9` body text.
> **Type:** Same geometric sans; card titles 14–16px bold with coloured highlights.
> **Components:** Horizontally scrolling card rows (partially visible card signals scroll), pill price buttons, segmented tab control.
> **Why it works:** Banner cards sell the big passes; cut-off card invites scrolling.
> **Rebuild:** Roblox: ScrollingFrame ScrollingDirection X + UIListLayout Horizontal + AutomaticCanvasSize X; tabs as TextButtons with active BackgroundColor3 `#F0506E`.

*(Screenshot `roblox-ui-references-26-bee-swarm-inspired-game-gui.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/0/e/c/0/0ec0fd843716ed645e7d51333e6a89fe445e9265_2_690x347.png -->
Source: [GUI for bee swarm inspired game](https://devforum.roblox.com/t/gui-for-bee-swarm-inspired-game/4995241)
- A darker palette for a collector simulator. The poster asks whether it fits the game's art. Always test UI over real gameplay.

> [!example]- Spec: Bee-collector HUD
> **What:** Roblox collector simulator HUD over a grass field, 2:1.
> **Layout:** Top centre row of 5 labelled pill buttons (Sell, My Plot, Shop, Store, Map), ~11% width each. Left middle: currency stack (honeycomb 4,444; honey 770/1,500 with bar; "+9/s"). Right: Quests card (~20% width) with orange header, quest name, green TELEPORT button; Admin purple button; tool slot. Bottom centre: 3-slot hotbar + ALL. Bottom-left: boost icons (Group, Premium, Invite).
> **Palette:** `#F5A623` sell orange, `#4CC24A` plot green, `#3D8CE8` shop blue, `#9B59D0` store purple, `#2D2B24` dark translucent pills, `#F5C518` honey yellow, `#2EC27E` teleport green, `#569A38` grass (measured).
> **Type:** Rounded bold (est. Fredoka One / Gotham Black), white with dark stroke, 14–20px.
> **Components:** Pills with icon + label, 3px dark outline; dark translucent currency pills (BackgroundTransparency ~0.3); capacity bar.
> **Why it works:** Dark pills read on bright grass; capacity bar (770/1,500) drives the "go sell" loop.
> **Rebuild:** Roblox: top bar UIListLayout Horizontal centre; currency pills Frame `#2D2B24` Transparency 0.3 + UICorner(1,0); capacity bar fill tween on change; hotbar UIListLayout bottom centre.

*(Screenshot `roblox-ui-references-27-cafe-simulator-ui.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/4X/b/c/b/bcb09b26af15760ae9fb978dfb96277fd0107d52_2_690x388.jpeg -->
Source: [Feedback on a Cafe theme UI I made!](https://devforum.roblox.com/t/feedback-on-a-cafe-theme-ui-i-made/1418110)
- A theme-led UI where cafe colours and motifs run through every panel.

> [!example]- Spec: Cafe theme title screen
> **What:** Roblox cafe game title/intro screen, 16:9 full screen.
> **Layout:** Full orange background. Top-left white banner pill (~60% width) "WELCOME TO (GAMENAME)" with a coffee cup icon overlapping its left end. Centre small logo. Bottom centre wide Play button (~36% width, ~16% height).
> **Palette:** `#F8A346` background, `#E68C2D` pattern shade, `#F9C990` light orange, `#FFFFFF` banner and Play text, `#C0601A` banner text orange-brown, `#F5D33A` logo yellow.
> **Type:** Chunky display (est. Luckiest Guy) on the banner ~22px, orange with brown outline; Play in Source Sans Bold ~44px white.
> **Components:** Tiled coffee-cup motif at low opacity in the background; translucent glass Play button with white 2px border and 8px radius.
> **Why it works:** The theme motif in the background makes a plain screen feel branded.
> **Rebuild:** Roblox: full-screen Frame + tiled ImageLabel motif ImageTransparency 0.9; Play TextButton BackgroundTransparency 0.4 + UIStroke white 2px + UICorner(0,8); hover tween UIScale 1.05.

*(Screenshot `roblox-ui-references-28-pickaxe-legends-mining-simulator.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/d/a/8/a/da8a463e218aa6c66381ec5d141edba264132470_2_690x375.jpeg -->
Source: [Pickaxe Legends: a mining simulator](https://devforum.roblox.com/t/pickaxe-legends-a-mining-simulator-with-forging-and-rare-pickaxes-looking-for-feedback/4917897)

> [!example]- Spec: Pickaxe Legends HUD
> **What:** Live Roblox mining simulator, in-world HUD, ~1.85:1.
> **Layout:** Top-left currency card (~20% width) with gems 900 and stars 88, backpack button to its right. Bottom-left 2x2 square buttons (shop, sound, rebirth, chests). Bottom-right equipped pickaxe slot with "Lv. 1". Centre empty.
> **Palette:** `#3B2A55` panel dark purple (est.), `#8A6BC9` outline light purple (est.), `#5AB8F0` gem blue, `#F5C518` star gold, `#FFFFFF` text, `#C6944F` ground (measured).
> **Type:** Bold sans (est. Builder Sans Bold / Gotham Bold), 14–16px white.
> **Components:** Rounded squares 8px radius, 2px light-purple outline, translucent dark fill, colourful icon art.
> **Why it works:** Compact corner HUD keeps the world visible. Playtester feedback: add a guiding arrow to the rocks (wayfinding is UI too).
> **Rebuild:** Roblox: corner Frames anchored to screen corners with UIPadding; UIStroke 2px `#8A6BC9`; guidance arrow via Beam between player and target or a BillboardGui.

*(Screenshot `roblox-ui-references-29-pickaxe-legends-screen-2.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/c/2/5/3/c25342839cdfe424a3fbeeaab08ddac0008bd464_2_690x376.jpeg -->
Source: [Pickaxe Legends: a mining simulator](https://devforum.roblox.com/t/pickaxe-legends-a-mining-simulator-with-forging-and-rare-pickaxes-looking-for-feedback/4917897)
- A live simulator's in-game screens. A playtester asked for a guiding arrow to the rocks, a reminder that HUD wayfinding is part of UI.

> [!example]- Spec: Forge result reveal
> **What:** Same game, forge result popup, centre screen.
> **Layout:** Portrait item card (~15% width, 2:3) centred: header text "Duplicate: +5 coins", item art, item name with rarity "(Common)". Button bar under it (~30% width): "Forge Again 25 coins" and "Details".
> **Palette:** `#2B2440` card purple-black, `#EBC467` header gold, `#F5C542` forge-again yellow, `#3B82F6` details blue, `#8A6BC9` bar outline, `#FFE27A` sparkle burst.
> **Type:** Bold sans, header 14px gold, name 12px white, rarity grey.
> **Components:** Golden sunburst and star sparkle ring behind the card, two pill buttons in a dark purple tray.
> **Why it works:** Reveal VFX make even a duplicate feel rewarding; "Forge Again" keeps the loop one tap away.
> **Rebuild:** Roblox: rotating ImageLabel rays (RenderStepped Rotation += 30 per second), sparkle ImageLabels tweened in scale/transparency; card pops in with UIScale 0 to 1, EasingStyle Back.

## Tycoon and other genres

*(Screenshot `roblox-ui-references-30-sandbox-tycoon-ui-1.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/e/0/2/c/e02c65c2416ca0d1db91996a63e33ef7479aab26_2_690x318.png -->
Source: [Looking for feedback/criticism for UI (sandbox tycoon)](https://devforum.roblox.com/t/looking-for-feedbackcriticism-for-ui/4967057)

> [!example]- Spec: Sandbox tycoon cash shop
> **What:** Roblox tycoon cash shop on mobile, ~2.2:1.
> **Layout:** Frame ~40% width centred. Title tab "SHOP" top-left on the edge, red X top-right. Inner white list card (~70% frame width): "Buy $" header, 3 rows each with a yellow amount label (+$5,000 / +$25,000 / +$50,000) and a gold Robux button (4 / 24 / 46). Top HUD money $2,809,393. Round green jump button bottom-right.
> **Palette:** `#98986D` frame olive-gold, `#D9A0A8` pink lower gradient (est.), `#EFF542` amount yellow, `#F5C542` price gold, `#5B6EE1` header blue, `#6A5ACD` title tab purple, `#D9465A` close red, `#FFFFFF` list card.
> **Type:** Geometric bold (est. Gotham Bold / Montserrat), 16px black amounts, 22px prices.
> **Components:** Halftone dot texture on the frame, gradient title tab, 8px radius.
> **Why it works:** Bigger packs give better value per Robux, shown side by side. Feedback: palette clashes (olive, pink, yellow, purple); a colour-wheel tool was suggested.
> **Rebuild:** Roblox: UIListLayout vertical rows; pick 1 base + 1 accent from a colour wheel; dot texture tiled ImageLabel 0.85 transparency; MarketplaceService:PromptProductPurchase for each row.

*(Screenshot `roblox-ui-references-31-sandbox-tycoon-ui-2.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/3/9/8/f/398f7e57987fb346023b079aeeb714e8cc80b95a_2_690x318.png -->
Source: [Looking for feedback/criticism for UI (sandbox tycoon)](https://devforum.roblox.com/t/looking-for-feedbackcriticism-for-ui/4967057)
- A tycoon in the style of Restaurant or Retail Tycoon. Feedback centred on the colour palette, with a colour-wheel tool suggested. The settings menu got praise.

> [!example]- Spec: Sandbox tycoon workers menu
> **What:** Same game, staff management menu.
> **Layout:** Same frame (~40% width), title "YOUR WORKERS". Two segmented tabs (Workers / Packagers). Left ~65%: 4-column grid of avatar tiles with names + a "HIRE + $5000" tile first. Right ~30%: selected worker info ("none", "Status: Moving").
> **Palette:** `#979774` frame, `#444F72` active tab navy, `#5A5A5A` inactive tab grey, `#F3B6D0` pink tiles, `#A8D8F0` blue tiles, `#D9465A` close, `#FFFFFF` text.
> **Type:** Geometric sans (est. Gotham), tabs 20px, names 10px (too small on phones).
> **Components:** Rounded square avatar tiles (headshots), hire tile with plus icon, halftone frame.
> **Why it works:** Hire-first tile makes the next action obvious. Names need a bigger size for mobile.
> **Rebuild:** Roblox: UIGridLayout 4 cols + UIAspectRatioConstraint 1; Players:GetUserThumbnailAsync for headshots or ViewportFrame for NPCs; UITextSizeConstraint MinTextSize 12.

*(Screenshot `roblox-ui-references-32-top-driving-menu-ui.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/4X/d/c/6/dc6f0aee500d70f90c81ed5681b1289b451188d1_2_690x410.jpeg -->
Source: [Feedback on UI on my game (Top Driving)](https://devforum.roblox.com/t/feedback-on-ui-on-my-game/1923649)
- A driving game menu. One reply caught a slightly different green on one button. Keep your colour tokens consistent.

> [!example]- Spec: Top Driving "What's New" menu
> **What:** Roblox driving game intro/update panel over a car showroom, ~5:3.
> **Layout:** Big game title centred top third (~38% width). Panel ~40% width below: left column ~35% (note text + green CONTINUE button), right column ~65% ("WHAT'S NEW ?" heading + 5 bullets).
> **Palette:** `#232323` left column, `#2B2C30` right column, `#1EE05A` continue green, `#F5D90A` heading yellow, `#FFFFFF` text, `#122C51` scene navy (measured).
> **Type:** Geometric black (est. Gotham Black), title ~56px white; heading italic yellow 20px; bullets 11px white all-caps.
> **Components:** Square corners, flat, single CTA.
> **Why it works:** Changelog on join tells players why to come back. Reply caught a mismatched green; define colours once.
> **Rebuild:** Roblox: put colours in a shared ModuleScript (Theme.Green = Color3.fromHex("1EE05A")) and read them everywhere; UIListLayout Horizontal for the 2 columns.

*(Screenshot `roblox-ui-references-33-fps-main-menu-built-in-studio.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/6/4/7/6/6476cf9c7e02f19282f7db204856322a78bd4b8c_2_690x360.jpeg -->
Source: [Show off your UI designs – FPS main menu post #2271](https://devforum.roblox.com/t/show-off-your-ui-designs/311776/2271)
- Built only with Roblox Studio and one of the most-liked posts on that page. Proof that native UI objects are enough.

> [!example]- Spec: FPS loadout main menu (black/red)
> **What:** Roblox FPS main menu / weapon select, ~1.9:1, built only with Studio objects.
> **Layout:** Top-left game title; top nav tabs (Play active, Weapons, Operators, Teams, Store, Settings). Top-right player name, credits, rank circle. Left column ~25%: Primary/Secondary/Melee filter + 7 weapon cards (silhouette, name, rarity, rank). Centre: class tabs (Assault active, Scout, Support, Recon), large 3D weapon render, huge letter-spaced weapon name, type/rarity line, red price button. Right ~18%: 4 stat bars + damage-falloff line chart.
> **Palette:** `#000000` background, `#1E0A0C` dark red topography lines, `#D0202E` accent red, `#444041` inactive grey, `#FFFFFF` text, `#8A8A8A` secondary text.
> **Type:** Wide-tracked condensed sans (est. Titillium Web / Oswald), weapon name ~48px with ~8px letter spacing; labels 10–12px caps.
> **Components:** Active card with red left-to-right gradient, slanted active tab, thin white stat bars, line chart built from Frames.
> **Why it works:** Strong hierarchy (one big item, one accent colour), very AAA. Native Frames, gradients and ViewportFrame are enough.
> **Rebuild:** Roblox: ViewportFrame for the weapon; UIGradient on active card (red to transparent); FontFace TitilliumWeb Bold + manual spacing or a tracked font; chart = rotated thin Frames between points.

## Portfolios

*(Screenshot `roblox-ui-references-34-koda-ui-portfolio-1.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/2/f/3/e/2f3e535f12133f6da13fe7c17fd6ed44c2b1f529_2_690x388.jpeg -->
Source: [Koda | General Portfolio (UI / Programming)](https://devforum.roblox.com/t/koda-general-portfolio-ui-programming/3087395)

> [!example]- Spec: SCP-style lobby screen (Site-14)
> **What:** Roblox SCP roleplay lobby / intro screen, monochrome, 16:9.
> **Layout:** Left ~35%: metal title plate "SITE-14", description paragraph, "Update Log v.1.2.1" with bullets and bold highlights. Right ~35%: player card (rank, level 212 + XP bar, avatar), three stat groups each a 2x2 grid of cells with a centre emblem (team counts with skull, purchases with Robux icon, playtime with eye). Centre bottom "[Press anywhere to enter]". Footer "SECURE CONTAIN PROTECT".
> **Palette:** `#090908` near-black, `#131313` cell fill (translucent), `#232323` panels, `#4B4B4B` title plate, `#FFFFFF` text, `#8A8A8A` muted text.
> **Type:** Clean sans (est. Builder Sans / Gotham), title ~40px bold, body 11–12px, footer letter-spaced caps.
> **Components:** Angled-corner plates, translucent cells over a blurred dark scene, round emblems bridging four cells.
> **Why it works:** Monochrome fits the horror-lore theme; stats give long-time players status.
> **Rebuild:** Roblox: Lighting BlurEffect + ColorCorrection Saturation -1 behind the menu; cells UIGridLayout 2x2 with emblem ImageLabel ZIndex above at the centre; 9-slice angled plate image.

*(Screenshot `roblox-ui-references-35-koda-ui-portfolio-2.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/e/2/c/7/e2c70f8a7c8884a1af353ce581ad469a66843032_2_540x500.jpeg -->
Source: [Koda | General Portfolio (UI / Programming)](https://devforum.roblox.com/t/koda-general-portfolio-ui-programming/3087395)

> [!example]- Spec: Glass notification toasts
> **What:** Roblox notification toast set (Obtained, Success, Warning, Error), stacked, ~1:1 crop.
> **Layout:** 4 cards ~36% width, ~10% height each, ~2% gap. Title + 2-line body left, status icon right (~15% of card width).
> **Palette:** `#201D1C` glass dark (translucent), `#E5E5E5` Obtained, `#7EE787` Success green, `#F5E663` Warning yellow, `#F25C5C` Error red, `#FFFFFF` body text.
> **Type:** Clean sans (est. Builder Sans Bold for titles 16px, Regular 12px body).
> **Components:** 10px radius, 1px outline tinted in the status colour, inner gradient tinted from bottom, status icon (inbox, check, shield, shield-x).
> **Why it works:** Colour + icon + word triple-codes status (also helps colour-blind players).
> **Rebuild:** Roblox: one template Frame BackgroundTransparency 0.3 + UICorner(0,10) + UIStroke 1px status colour + UIGradient tint; UIListLayout vertical in a corner holder; tween in from the side and auto-dismiss after 3–4 s.

*(Screenshot `roblox-ui-references-36-rate-feedback-ui-set.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://devforum-uploads.s3.dualstack.us-east-2.amazonaws.com/uploads/optimized/5X/8/c/6/4/8c649d01584aa1cf86bf58e21f09e861627b94f6_2_690x388.png -->
Source: [Rate & Feedback on my UI](https://devforum.roblox.com/t/rate-feedback-on-my-ui/4702783)
- Portfolio threads show complete, consistent sets across many menus. This is the level to aim for.

> [!example]- Spec: Dark fantasy roleplay HUD set
> **What:** Roblox roleplay HUD set (party frames, player list, hotbar), watermarked, 16:9.
> **Layout:** Left middle: 4 party cards (round portrait ~7% width + name + red health and blue mana bars). Top-right: player list ~18% width with ~10 rows and an ornate scrollbar. Bottom centre: 5 numbered hotbar slots (~8% width each, square).
> **Palette:** `#3C3C3C` backdrop (watermark), `#1A1A1A` slot fill, `#C0C0C0` silver ornament, `#C62828` health red, `#1E5BD8` mana blue, `#FFFFFF` text.
> **Type:** Serif (est. Merriweather / Fondamento), names 12px white.
> **Components:** Ornate gothic 9-slice borders on portraits and slots, gradient list rows fading to transparent, thin bars with percent labels.
> **Why it works:** One ornament language across every element makes it read as a set; serif type sells the fantasy theme.
> **Rebuild:** Roblox: ImageLabel ScaleType Slice for ornate borders (SliceCenter on the corner art); bars Frame + fill; FontFace Merriweather or Fondamento; hotbar UIListLayout Horizontal bottom centre.

## Outside Roblox: Roblox-styled concepts

*(Screenshot `roblox-ui-references-37-cone-rush-roblox-game-ui-design.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/49563028/file/dc933c2f146cbae15572e5fb861ce6e5.jpg -->
Source: [CONE RUSH — Roblox Game UI Design (Dribbble)](https://dribbble.com/shots/27873963-CONE-RUSH-Roblox-Game-UI-Design)

> [!example]- Spec: Cone Rush loading screen
> **What:** Roblox-styled game loading screen concept (Dribbble), 16:9.
> **Layout:** Logo centred top third (~40% width). Progress bar ~42% width at ~68% height. "72%" and "Loading map assets..." under it. Tip pill (~40% width) near the bottom with a lightbulb icon.
> **Palette:** `#FFD23F` to `#F59E0B` logo "CONE" gradient, `#A9C8F5` "RUSH" light blue, `#1E3A8A` navy outline and text, `#FFFFFF` bar track and outer logo stroke, `#F5B700` / `#C98A00` bar stripes, `#5BAAD6` sky (measured).
> **Type:** Rounded heavy (est. Fredoka One), logo ~90px with white then navy double outline; status text 18px navy bold.
> **Components:** Pill progress bar with 3px navy outline and animated diagonal stripes, tip pill with light-blue outline, blurred world backdrop.
> **Why it works:** Real progress text plus a gameplay tip makes waiting useful.
> **Rebuild:** Roblox: ReplicatedFirst loading script, ContentProvider:PreloadAsync with callback to update fill; stripes = tiled ImageLabel moving TileSize offset; logo text UIStroke twice via nested TextLabels.

*(Screenshot `roblox-ui-references-38-a-roblox-game-ui-tool-kit.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://s3-figma-hubfile-images-production-cdn-cgi.figma.com/cdn-cgi/image/format=auto,quality=auto,width=800,height=480/hub/file/carousel/img/66651a9edde51225625e2d8d1b77f32d7810f18e -->
Source: [A Roblox Game - UI Tool Kit (Figma Community)](https://www.figma.com/community/file/1232790416599833779/a-roblox-game-ui-tool-kit)
- An editable Figma kit. The thumbnail is saved locally; open the link for the editable kit.

> [!example]- Spec: Roblox Game UI Tool Kit (Figma cover)
> **What:** Figma Community kit cover, 2:1; phone mockups of a Roblox-themed companion/menu app (light and dark variants).
> **Layout:** Left ~55%: headline 2 lines, 4 bullets (100% auto-layout, prototype, component-ready, customizable), yellow CTA bar. Right: phone mockup with 2-column grid of square icon cards (Collections, Create Character, Shop, Favourites, Quiz); dark variant behind.
> **Palette:** `#EFF6FF` background, `#A7F3D0` mint waves, `#34C759` "A ROBLOX GAME" green, `#E5484D` "UI TOOL KIT" red, `#FACC15` CTA yellow, `#374151` bullet text, `#FFFFFF` cards.
> **Type:** Geometric heavy (est. Poppins / Nunito Black), headline ~48px all-caps; card labels 10px green.
> **Components:** 16px radius cards with mint bottom shadow (0 4px 0), large illustrated icons.
> **Why it works:** Mobile-app card grid suits menu hubs; auto-layout makes it quick to adapt.
> **Rebuild:** Roblox: UIGridLayout 2 cols + UIAspectRatioConstraint 1, UICorner(0,16), shadow Frame offset 4px `#A7F3D0`; CSS: `border-radius:16px; box-shadow:0 4px 0 #A7F3D0`.

## Where to find more
- [Show off your UI designs](https://devforum.roblox.com/t/show-off-your-ui-designs/311776) (2,700+ posts; newer pages have the most simulator work)
- [Dribbble: roblox-ui](https://dribbble.com/search/roblox-ui) (mostly Roblox trading websites, not in-game UI)
- [Pinterest boards: roblox ui](https://www.pinterest.com/search/boards/?q=roblox%20ui)

## Patterns across these references

| Pattern | Seen in | When to use |
|---|---|---|
| Dark outline on every element (3–4px, darker hue or near-black) | 01, 03, 04, 08, 13, 14, 17, 18, 19, 21 | Any cartoon simulator/obby UI; skip for modern dark or clean styles |
| Title tab overlapping the frame's top edge + close button overlapping top-right corner | 01, 02, 13, 14, 18, 19, 30 | Every modal menu, so all menus feel like one set |
| Textured main frame (stripes, halftone, checker, gloss streaks) | 06, 09, 13, 30, 31, 27 | Fix for the "plain flat frame" critique |
| Left-edge HUD column/grid of round or octagon icon buttons | 13, 17, 21, 22, 23, 28 | Simulators; add labels under icons for new players and mobile |
| Price pill in the same spot on every card, green or currency-coloured | 02, 07, 08, 19, 24, 25, 30 | Gamepass, dev product and crate shops |
| Grid + detail pane (select on left, info and action on right) | 07, 21, 31 | Crates, pets, inventory, workers |
| Locked / owned / you-are-here states shown, not hidden | 09, 14, 15, 19 | Rebirth paths, worlds, daily rewards, passes |
| Modern dark "app" style (slate panels, 6px radius, small text, pink CTA) | 24, 25, 34, 35 | Trading, roleplay, older-audience games; scale text up for phones |
| Glassmorphism (translucent white, glow, shine streaks) | 10, 11, 12, 35 | Light, airy themes; check text contrast |
| One accent colour + huge item render | 33 | FPS, racing, loadout screens |

## Worked example
**Rebuild one reference: the blue gamepass shop from the free cartoon pack (reference 19), restyled in a galaxy/neon look for an example simulator.** Chosen because it already has every element a Roblox gamepass store needs (title pill on the top edge, overlapping close button, 2-column scrolling card grid, price in a fixed spot, NEW sticker, Owned state) and it fixes the pack's known bug (fixed `CanvasSize`).

**Layout (ScreenGui `Shop`, `ScreenInsets = CoreUISafeInsets`):**
- Main frame: `AnchorPoint (0.5,0.5)`, `Position (0.5,0.5)`, `Size fromScale(0.55, 0.65)`, `UIAspectRatioConstraint` 1.45, `UISizeConstraint` max 960 x 660. `UIScale` from viewport height (0.8–1.25).
- Title pill: `AnchorPoint (0.5,0.5)` at `(0.5, 0)` so it straddles the top edge, 36% of frame width x 56px.
- Close button: 56 x 56 circle, `AnchorPoint (0.5,0.5)` at `(1, 0)` so it overlaps the top-right corner.
- Body: `ScrollingFrame` at 4% padding, `UIGridLayout` 2 columns, `CellSize fromScale(0.48, 0)` + `UIAspectRatioConstraint` 1.5 per card, `CellPadding` 12px, `AutomaticCanvasSize = Y`, `CanvasSize = 0`.
- Card: icon left 38% width, name + 2-line description right, price pill bottom-right (fixed spot), NEW sticker top-left rotated -12°, Owned pill replaces the price.

**Tokens (galaxy/neon, replacing the pack's sky blue):**

| Token | Value | Use |
|---|---|---|
| Frame | `#1A1440` | Main frame base (top of gradient) |
| FrameBottom | `#0D0A26` | Gradient bottom |
| Outline | `#05030F` | 4px outline on frame, pills, cards |
| Card | `#2A1F66` | Card fill |
| CardStroke | `#6C4CFF` | 3px card outline |
| Title | `#B26BFF` | Title pill |
| Price | `#00E5FF` | Price pill (Robux) |
| Owned | `#3DDC84` | Owned pill |
| New | `#FF3D7F` | NEW sticker |
| Close | `#FF4D5E` | Close button |
| Text | `#FFFFFF` | Labels, with 2px `#05030F` stroke |
| Stars | `#FFFFFF` | Tiled star texture at 0.9 transparency (fixes the "flat frame" critique) |

**Components:** frame + `UIGradient` (Rotation 90) + `UICorner(0,20)` + `UIStroke` 4; star-texture `ImageLabel` (Tile); title pill; close `ImageButton`; scrolling grid; card template; price/Owned pill; NEW sticker. Font: `Enum.Font.FredokaOne` for everything, `TextScaled` with `UITextSizeConstraint` MaxTextSize 28 / MinTextSize 12.

Not run — check before use.
```lua
-- StarterPlayerScripts/GamepassShop.client.lua
local Players = game:GetService("Players")
local MarketplaceService = game:GetService("MarketplaceService")

local player = Players.LocalPlayer
local C = {
	frame = Color3.fromHex("1A1440"), frameBottom = Color3.fromHex("0D0A26"),
	outline = Color3.fromHex("05030F"), card = Color3.fromHex("2A1F66"),
	cardStroke = Color3.fromHex("6C4CFF"), title = Color3.fromHex("B26BFF"),
	price = Color3.fromHex("00E5FF"), owned = Color3.fromHex("3DDC84"),
	new = Color3.fromHex("FF3D7F"), close = Color3.fromHex("FF4D5E"),
}
local PASSES = { -- replace with your real pass ids
	{ id = 0, name = "2x Coins", desc = "Double every coin you collect.", icon = "rbxassetid://0", new = true },
	{ id = 0, name = "VIP",      desc = "VIP chat tag and lounge.",       icon = "rbxassetid://0" },
	{ id = 0, name = "+2 Pets",  desc = "Equip two more pets.",          icon = "rbxassetid://0" },
	{ id = 0, name = "Fast Hatch", desc = "Open eggs 3x faster.",        icon = "rbxassetid://0" },
}

local function corner(p, r) local c = Instance.new("UICorner"); c.CornerRadius = r; c.Parent = p end
local function stroke(p, t, col)
	local s = Instance.new("UIStroke"); s.Thickness = t; s.Color = col
	s.ApplyStrokeMode = if p:IsA("TextLabel") or p:IsA("TextButton")
		then Enum.ApplyStrokeMode.Contextual else Enum.ApplyStrokeMode.Border
	s.Parent = p; return s
end
local function text(p, str, maxSize)
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1; l.Text = str; l.Font = Enum.Font.FredokaOne
	l.TextScaled = true; l.TextColor3 = Color3.new(1, 1, 1); l.Parent = p
	local k = Instance.new("UITextSizeConstraint"); k.MaxTextSize = maxSize; k.MinTextSize = 12; k.Parent = l
	stroke(l, 2, C.outline)
	return l
end

local gui = Instance.new("ScreenGui")
gui.Name = "Shop"; gui.ResetOnSpawn = false; gui.Enabled = false
gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
gui.Parent = player:WaitForChild("PlayerGui")

local frame = Instance.new("Frame")
frame.AnchorPoint = Vector2.new(0.5, 0.5); frame.Position = UDim2.fromScale(0.5, 0.5)
frame.Size = UDim2.fromScale(0.55, 0.65); frame.BackgroundColor3 = Color3.new(1, 1, 1)
frame.Parent = gui
corner(frame, UDim.new(0, 20)); stroke(frame, 4, C.outline)
local grad = Instance.new("UIGradient"); grad.Rotation = 90
grad.Color = ColorSequence.new(C.frame, C.frameBottom); grad.Parent = frame
local ar = Instance.new("UIAspectRatioConstraint"); ar.AspectRatio = 1.45; ar.Parent = frame
local sc = Instance.new("UISizeConstraint"); sc.MaxSize = Vector2.new(960, 660); sc.Parent = frame

local stars = Instance.new("ImageLabel")
stars.BackgroundTransparency = 1; stars.Size = UDim2.fromScale(1, 1)
stars.Image = "rbxassetid://0" -- tiled star texture
stars.ScaleType = Enum.ScaleType.Tile; stars.TileSize = UDim2.fromOffset(96, 96)
stars.ImageTransparency = 0.9; stars.Parent = frame
corner(stars, UDim.new(0, 20))

local title = Instance.new("Frame")
title.AnchorPoint = Vector2.new(0.5, 0.5); title.Position = UDim2.fromScale(0.5, 0)
title.Size = UDim2.new(0.36, 0, 0, 56); title.BackgroundColor3 = C.title; title.ZIndex = 3
title.Parent = frame
corner(title, UDim.new(1, 0)); stroke(title, 4, C.outline)
local tl = text(title, "SHOP", 32); tl.Size = UDim2.fromScale(1, 0.8); tl.Position = UDim2.fromScale(0, 0.1); tl.ZIndex = 4

local close = Instance.new("TextButton")
close.AnchorPoint = Vector2.new(0.5, 0.5); close.Position = UDim2.fromScale(1, 0)
close.Size = UDim2.fromOffset(56, 56); close.BackgroundColor3 = C.close
close.Text = "X"; close.Font = Enum.Font.FredokaOne; close.TextSize = 30
close.TextColor3 = Color3.new(1, 1, 1); close.ZIndex = 3; close.Parent = frame
corner(close, UDim.new(1, 0)); stroke(close, 4, C.outline)
close.Activated:Connect(function() gui.Enabled = false end)

local list = Instance.new("ScrollingFrame")
list.BackgroundTransparency = 1; list.BorderSizePixel = 0
list.Position = UDim2.fromScale(0.04, 0.12); list.Size = UDim2.fromScale(0.92, 0.84)
list.AutomaticCanvasSize = Enum.AutomaticSize.Y; list.CanvasSize = UDim2.new()
list.ScrollBarThickness = 6; list.ScrollBarImageColor3 = C.cardStroke
list.Parent = frame
local gridLayout = Instance.new("UIGridLayout")
gridLayout.CellSize = UDim2.new(0.48, 0, 0, 150); gridLayout.CellPadding = UDim2.fromOffset(12, 12)
gridLayout.SortOrder = Enum.SortOrder.LayoutOrder; gridLayout.Parent = list

local function setOwned(pill: TextButton)
	pill.Text = "OWNED"; pill.BackgroundColor3 = C.owned; pill.Active = false; pill.AutoButtonColor = false
end

for i, pass in PASSES do
	local card = Instance.new("Frame")
	card.LayoutOrder = i; card.BackgroundColor3 = C.card; card.Parent = list
	corner(card, UDim.new(0, 16)); stroke(card, 3, C.cardStroke)

	local icon = Instance.new("ImageLabel")
	icon.BackgroundTransparency = 1; icon.Image = pass.icon
	icon.Position = UDim2.fromScale(0.04, 0.1); icon.Size = UDim2.fromScale(0.34, 0.8)
	icon.ScaleType = Enum.ScaleType.Fit; icon.Parent = card

	local name = text(card, pass.name, 24)
	name.Position = UDim2.fromScale(0.42, 0.08); name.Size = UDim2.fromScale(0.55, 0.22)
	name.TextXAlignment = Enum.TextXAlignment.Left
	local desc = text(card, pass.desc, 16)
	desc.Position = UDim2.fromScale(0.42, 0.32); desc.Size = UDim2.fromScale(0.55, 0.3)
	desc.TextXAlignment = Enum.TextXAlignment.Left; desc.TextWrapped = true

	local pill = Instance.new("TextButton")
	pill.AnchorPoint = Vector2.new(1, 1); pill.Position = UDim2.new(1, -10, 1, -10)
	pill.Size = UDim2.fromScale(0.4, 0.26); pill.BackgroundColor3 = C.price
	pill.Font = Enum.Font.FredokaOne; pill.TextScaled = true; pill.TextColor3 = C.outline
	pill.Text = "..."; pill.Parent = card
	corner(pill, UDim.new(1, 0)); stroke(pill, 3, C.outline)

	if pass.new then
		local sticker = text(card, "NEW!", 18)
		sticker.BackgroundTransparency = 0; sticker.BackgroundColor3 = C.new
		sticker.AnchorPoint = Vector2.new(0.5, 0.5); sticker.Position = UDim2.fromScale(0.06, 0.06)
		sticker.Size = UDim2.fromOffset(64, 28); sticker.Rotation = -12; sticker.ZIndex = 3
		corner(sticker, UDim.new(0, 8))
	end

	task.spawn(function()
		local okInfo, info = pcall(MarketplaceService.GetProductInfo, MarketplaceService, pass.id, Enum.InfoType.GamePass)
		if okInfo and info.PriceInRobux then pill.Text = ("R$ %d"):format(info.PriceInRobux) end
		local okOwn, owns = pcall(MarketplaceService.UserOwnsGamePassAsync, MarketplaceService, player.UserId, pass.id)
		if okOwn and owns then setOwned(pill) end
	end)
	pill.Activated:Connect(function()
		if pill.Active then MarketplaceService:PromptGamePassPurchase(player, pass.id) end
	end)
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(who, passId, purchased)
		if who == player and passId == pass.id and purchased then setOwned(pill) end
	end)
end
```

**Adapting it:** the server must grant the pass effect on `PromptGamePassPurchaseFinished` and re-check `UserOwnsGamePassAsync` on join (never trust the client); the client code above only updates the display. Use `rbxassetid://` placeholders until you upload icons. For the classic cartoon look, swap the tokens back to the pack's `#31BEFC` frame / `#29ACF1` cards / `#1B5E85` outline. The generic Roblox shop screen spec is blueprint 16 in [[Screen Blueprints - Common App and Web Screens]].

## Pitfalls
- **Flat untextured frames** read as unfinished. Fix: tiled stripe/dot ImageLabel at 0.85–0.9 transparency or a 2-stop UIGradient.
- **No outlines on cartoon UI.** Fix: UIStroke 3–4px on frames, buttons and text (ApplyStrokeMode Contextual for text).
- **Palette clash** (olive + pink + yellow + purple in one frame). Fix: one base hue, one accent, neutrals; pick with a colour wheel; see [[Colour & Palette Tools]].
- **Inconsistent greens/reds** between buttons. Fix: a Theme ModuleScript with Color3 tokens used everywhere; see [[Design Systems and Tokens]].
- **Tiny text on phones** (10–11px names, modern dark UIs). Fix: TextScaled + UITextSizeConstraint MinTextSize 12–14, UIScale by viewport, test in the Studio device emulator.
- **ScrollingFrames with fixed CanvasSize** (free cartoon pack). Fix: AutomaticCanvasSize = Y (or X) and CanvasSize = 0.
- **"Rejoin to apply" gamepasses.** Fix: grant on PromptGamePassPurchaseFinished and check UserOwnsGamePassAsync on join.
- **Thin default fonts** (Source Sans Light). Fix: Fredoka One / Gotham Black for cartoon, Builder Sans / Montserrat for modern; see [[Fonts & Typography]].
- **Paid random crates without odds.** Fix: show odds per rarity like reference 07; read [[Dark Patterns and Ethical Monetization]].
- **UI tested only on an empty baseplate.** Fix: check every menu over real gameplay and bright/dark areas of the map.

## FAQ
**Which style should a new simulator start from?**
The cartoon recipe: saturated frame, 3–4px dark outline, 12–24px radius, title tab on the top edge, close button on the top-right corner, plus a texture. Use the modern dark "app" style (Trade Tower 2) only for trading or older-audience games.

**Which fonts are safe in Roblox?**
`FredokaOne`, `LuckiestGuy` or `GothamBlack` with a dark text stroke for cartoon; `BuilderSans`/`Gotham` medium or `Montserrat` for modern. Avoid Source Sans Light; it reads as unfinished.

**How do I make UI work on phones?**
Scale-based sizes, `UIAspectRatioConstraint` on main frames, `UIScale` driven by viewport height, `UITextSizeConstraint` MinTextSize 12–14, `ScreenInsets = CoreUISafeInsets`, and test in the Studio device emulator. Labels under HUD icons help new players on small screens.

**Where do HUD buttons go?**
A column or 2-column grid on the left edge, currency pills top or bottom-centre, the centre kept clear. Keep the bottom-right free on mobile for the jump button.

**How do I avoid "looks like every other simulator"?**
Give the HUD buttons a distinctive shape or icon set, add a texture or pattern to frames, and keep one consistent palette from a Theme ModuleScript. A unique frame silhouette (angled, glossy, see reference 13) also helps.

**Do I need to show odds on crates and eggs?**
Yes for paid random items: Roblox requires odds disclosure for items bought with Robux. Show a rarity odds list like reference 07 and read [[Dark Patterns and Ethical Monetization]].

**Should gamepasses need a rejoin?**
No. Grant on `PromptGamePassPurchaseFinished` on the server and check `UserOwnsGamePassAsync` on join, as the worked example's display code assumes.

**Figma first or straight into Studio?**
Figma first for spacing and consistency (reference 08 did this), then build in Studio with native `Frame`, `UICorner`, `UIStroke` and `UIGradient`; reference 33 shows native objects are enough for an AAA look.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — blueprints 15 (game main menu), 16 (game shop), 17 (game inventory) and 18 (game settings), all for Roblox.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — dialog, toast, tabs and empty-state rules behind shop and notification menus.
- [[UI Component Behaviour Specs - Inputs and Selection]] — switch (settings toggles), text field (codes input) and button rules.
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — section 10 has a Luau theme table for colour tokens.
- [[Game Menus Inventory Shop and Onboarding]] — design theory for shops, inventories and onboarding.
- Roblox Creator Docs, user interface: https://create.roblox.com/docs/ui (checked 2026-11-28).
- Roblox `UIStroke` class reference: https://create.roblox.com/docs/reference/engine/classes/UIStroke (checked 2026-11-28).
- DevForum "Show off your UI designs" thread: https://devforum.roblox.com/t/show-off-your-ui-designs/311776 (checked 2026-11).

## Sources
Checked 2026-11 (thumbnails viewed; thread summaries from the earlier capture).
- https://devforum.roblox.com/t/show-off-your-ui-designs/311776
- https://devforum.roblox.com/t/shop-ui-for-an-upcoming-simulator/712849
- https://devforum.roblox.com/t/simulator-ui-feedback/2584174
- https://devforum.roblox.com/t/feedback-on-gamepass-shop-ui/2081946
- https://devforum.roblox.com/t/shop-gui-feedback/4809265
- https://devforum.roblox.com/t/feedback-which-of-these-ui-frames-is-your-favorite-wip-ui-pack/4966865
- https://devforum.roblox.com/t/clean-ui-daily-reward-and-welcome-rules-screen/1146091
- https://devforum.roblox.com/t/free-cartoon-themed-guis/1754465
- https://devforum.roblox.com/t/roblox-simulator-asset-ui-pack-clean-modern-matte-look-for-roblox-simulator-games/4884711
- https://devforum.roblox.com/t/general-ui-kit-%E2%80%93-complete-ui-framework-for-roblox-games-rblx-essentials/4375261
- https://devforum.roblox.com/t/new-ui-that-i-made/3064537
- https://devforum.roblox.com/t/modern-simulator-ui-trade-tower-2/3522750
- https://devforum.roblox.com/t/gui-for-bee-swarm-inspired-game/4995241
- https://devforum.roblox.com/t/feedback-on-a-cafe-theme-ui-i-made/1418110
- https://devforum.roblox.com/t/pickaxe-legends-a-mining-simulator-with-forging-and-rare-pickaxes-looking-for-feedback/4917897
- https://devforum.roblox.com/t/looking-for-feedbackcriticism-for-ui/4967057
- https://devforum.roblox.com/t/feedback-on-ui-on-my-game/1923649
- https://devforum.roblox.com/t/koda-general-portfolio-ui-programming/3087395
- https://devforum.roblox.com/t/rate-feedback-on-my-ui/4702783
- https://dribbble.com/shots/27873963-CONE-RUSH-Roblox-Game-UI-Design
- https://www.figma.com/community/file/1232790416599833779/a-roblox-game-ui-tool-kit

## Related
- [[UI References MOC]] · [[Roblox Development MOC]] · [[UI Inspiration Galleries]]
- [[Mobile Game UI References]] · [[Game Menus Shops and Inventory References]] · [[Game HUD References]]
- [[Game UI Types and HUD Design]] · [[Game Menus Inventory Shop and Onboarding]] · [[Game UI Implementation in Engines]]
- [[Game Feel and Juice]] · [[Motion and Micro-interactions]] · [[Mobile Layout and Navigation]]
- [[Visual Design Fundamentals]] · [[Design Systems and Tokens]] · [[Colour & Palette Tools]] · [[Fonts & Typography]]
- [[Accessibility Checklist]] · [[UI Review Checklist]] · [[UI Patterns That Keep Users]] · [[Dark Patterns and Ethical Monetization]]
